import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes } from "node:crypto";

export function newId() {
  return randomBytes(12).toString("hex");
}

export function newToken() {
  return randomBytes(24).toString("base64url");
}

// 短信/邮件限流记录只保留 2 天。清理基准可注入 now（测试传自己的
// 基准时间），不传时用真实当前时间，生产行为与原来一致。
function retentionCutoffMs(now) {
  const base = now instanceof Date ? now.getTime() : Number(now);
  return (Number.isFinite(base) ? base : Date.now()) - 2 * 24 * 60 * 60 * 1000;
}

function empty() {
  return {
    projects: [],
    answers: [],
    usage: [],
    users: [],
    sessions: [],
    orders: [],
    subscriptions: [],
    webhookEvents: [],
    smsCodes: [],
    mailSends: [],
    leads: [],
    freeSamples: [],
  };
}

function normalize(data) {
  const base = empty();
  if (!data || typeof data !== "object") return base;
  for (const key of Object.keys(base)) {
    if (!Array.isArray(data[key])) data[key] = [];
  }
  return data;
}

export function createFileStore(file) {
  mkdirSync(dirname(file), { recursive: true });
  if (!existsSync(file)) writeFileSync(file, JSON.stringify(empty()));
  let queue = Promise.resolve();

  function read() {
    try {
      return normalize(JSON.parse(readFileSync(file, "utf8")));
    } catch {
      return empty();
    }
  }

  function write(data) {
    const next = `${file}.tmp`;
    writeFileSync(next, JSON.stringify(data));
    renameSync(next, file);
  }

  function run(fn) {
    const job = queue.then(() => fn(read()));
    queue = job.then(() => {}, () => {});
    return job;
  }

  function upsert(list, item) {
    const index = list.findIndex((row) => row.id === item.id);
    if (index >= 0) list[index] = item;
    else list.push(item);
    return item;
  }

  return {
    kind: "file",
    async getProjectByToken(token) {
      const data = read();
      return data.projects.find((item) => item.token === token) || null;
    },
    async getProjectById(id) {
      return read().projects.find((item) => item.id === id) || null;
    },
    async saveProject(project) {
      return run((data) => {
        upsert(data.projects, project);
        write(data);
        return project;
      });
    },
    async listProjects() {
      return read().projects;
    },
    async listProjectsByOwner(ownerId) {
      return read().projects.filter((item) => item.ownerId === ownerId);
    },
    async addAnswers(rows) {
      return run((data) => {
        data.answers.push(...rows);
        write(data);
        return rows.length;
      });
    },
    async answersFor(projectId) {
      return read().answers.filter((item) => item.projectId === projectId);
    },
    async addUsage(row) {
      return run((data) => {
        data.usage.push(row);
        write(data);
        return row;
      });
    },
    async usageCount(projectId, kind, month) {
      return read().usage.filter((item) => item.projectId === projectId && item.kind === kind && item.month === month).length;
    },
    // --- 账号 ---
    async createUser(user) {
      return run((data) => {
        if (user.email && data.users.some((item) => item.email === user.email)) return null;
        if (user.phone && data.users.some((item) => item.phone === user.phone)) return null;
        if (user.googleSub && data.users.some((item) => item.googleSub === user.googleSub)) return null;
        data.users.push(user);
        write(data);
        return user;
      });
    },
    async getUserByEmail(email) {
      if (!email) return null;
      return read().users.find((item) => item.email === email) || null;
    },
    async getUserByPhone(phone) {
      if (!phone) return null;
      return read().users.find((item) => item.phone === phone) || null;
    },
    async getUserById(id) {
      return read().users.find((item) => item.id === id) || null;
    },
    async getUserByGoogleSub(googleSub) {
      if (!googleSub) return null;
      return read().users.find((item) => item.googleSub === googleSub) || null;
    },
    async listUsers() {
      return read().users;
    },
    async getUserByVerifyTokenHash(tokenHash) {
      if (!tokenHash) return null;
      return read().users.find((item) => item.verifyTokenHash === tokenHash) || null;
    },
    async getUserByResetTokenHash(tokenHash) {
      if (!tokenHash) return null;
      return read().users.find((item) => item.resetTokenHash === tokenHash) || null;
    },
    async saveUser(user) {
      return run((data) => {
        const clash = data.users.some((item) => item.id !== user.id
          && ((user.email && item.email === user.email) || (user.phone && item.phone === user.phone)
            || (user.googleSub && item.googleSub === user.googleSub)));
        if (clash) return null;
        upsert(data.users, user);
        write(data);
        return user;
      });
    },
    // --- 短信验证码（只存哈希；记录同时用作发码限流计数）---
    async createSmsCode(record, now) {
      return run((data) => {
        const cutoff = retentionCutoffMs(now);
        data.smsCodes = data.smsCodes.filter((item) => Date.parse(item.createdAt) > cutoff);
        data.smsCodes.push(record);
        write(data);
        return record;
      });
    },
    async latestSmsCode(phone, purpose) {
      const rows = read().smsCodes.filter((item) => item.phone === phone && item.purpose === purpose);
      return rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0] || null;
    },
    async updateSmsCode(record) {
      return run((data) => {
        upsert(data.smsCodes, record);
        write(data);
        return record;
      });
    },
    async countSmsCodes({ phone = "", ip = "", sinceMs = 0 } = {}) {
      return read().smsCodes.filter((item) => Date.parse(item.createdAt) >= sinceMs
        && (!phone || item.phone === phone) && (!ip || item.ip === ip)).length;
    },
    // --- 账号邮件发送记录（验证/重置；只记邮箱、用途、IP、时间，用作限流计数）---
    async createMailSend(record, now) {
      return run((data) => {
        const cutoff = retentionCutoffMs(now);
        data.mailSends = data.mailSends.filter((item) => Date.parse(item.createdAt) > cutoff);
        data.mailSends.push(record);
        write(data);
        return record;
      });
    },
    async latestMailSend(email, purpose) {
      const rows = read().mailSends.filter((item) => item.email === email && item.purpose === purpose);
      return rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0] || null;
    },
    async updateMailSend(record) {
      return run((data) => {
        upsert(data.mailSends, record);
        write(data);
        return record;
      });
    },
    async countMailSends({ email = "", ip = "", purpose = "", sinceMs = 0 } = {}) {
      return read().mailSends.filter((item) => Date.parse(item.createdAt) >= sinceMs
        && (!email || item.email === email) && (!ip || item.ip === ip)
        && (!purpose || item.purpose === purpose)).length;
    },
    async createSession(session) {
      return run((data) => {
        data.sessions = data.sessions.filter((item) => item.tokenHash !== session.tokenHash);
        data.sessions.push(session);
        write(data);
        return session;
      });
    },
    async getSessionByTokenHash(tokenHash) {
      return read().sessions.find((item) => item.tokenHash === tokenHash) || null;
    },
    async deleteSession(tokenHash) {
      return run((data) => {
        data.sessions = data.sessions.filter((item) => item.tokenHash !== tokenHash);
        write(data);
      });
    },
    async deleteSessionsByUser(userId) {
      return run((data) => {
        data.sessions = data.sessions.filter((item) => item.userId !== userId);
        write(data);
      });
    },
    // --- 订单 / 订阅 / webhook ---
    async createOrder(order) {
      return run((data) => {
        const existing = data.orders.find((item) => item.idempotencyKey && item.idempotencyKey === order.idempotencyKey);
        if (existing) return { order: existing, created: false };
        data.orders.push(order);
        write(data);
        return { order, created: true };
      });
    },
    async saveOrder(order) {
      return run((data) => {
        upsert(data.orders, order);
        write(data);
        return order;
      });
    },
    async getOrderById(id) {
      return read().orders.find((item) => item.id === id) || null;
    },
    async getOrderByProviderOrderId(provider, providerOrderId) {
      if (!providerOrderId) return null;
      return read().orders.find((item) => item.provider === provider && item.providerOrderId === providerOrderId) || null;
    },
    async listOrdersByUser(userId) {
      return read().orders
        .filter((item) => item.userId === userId)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    },
    async saveSubscription(subscription) {
      return run((data) => {
        upsert(data.subscriptions, subscription);
        write(data);
        return subscription;
      });
    },
    async getSubscriptionById(id) {
      return read().subscriptions.find((item) => item.id === id) || null;
    },
    async getSubscriptionByProviderId(provider, providerSubscriptionId) {
      if (!providerSubscriptionId) return null;
      return read().subscriptions.find(
        (item) => item.provider === provider && item.providerSubscriptionId === providerSubscriptionId,
      ) || null;
    },
    async listSubscriptionsByUser(userId) {
      return read().subscriptions.filter((item) => item.userId === userId);
    },
    async recordWebhookEvent(provider, eventId, body = {}) {
      return run((data) => {
        if (data.webhookEvents.some((item) => item.provider === provider && item.eventId === eventId)) return false;
        data.webhookEvents.push({ provider, eventId, at: new Date().toISOString(), ...body });
        write(data);
        return true;
      });
    },
    async createLead(lead) {
      return run((data) => {
        data.leads.push(lead);
        write(data);
        return lead;
      });
    },
    async getLeadByToken(token) {
      if (!token) return null;
      return read().leads.find((item) => item.token === token) || null;
    },
    async listLeads() {
      return [...read().leads].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    },
    // --- 免费采样每日计数（按 IP 桶+上海日；落盘，重启不清零）---
    async freeSampleUsed(key, day) {
      const row = read().freeSamples.find((item) => item.key === key && item.day === day);
      return row ? row.count : 0;
    },
    async takeFreeSample(key, day, limit) {
      return run((data) => {
        data.freeSamples = data.freeSamples.filter((item) => item.day >= day - 7);
        let row = data.freeSamples.find((item) => item.key === key && item.day === day);
        if (!row) { row = { key, day, count: 0 }; data.freeSamples.push(row); }
        if (row.count >= limit) { write(data); return { ok: false, used: row.count }; }
        row.count += 1;
        write(data);
        return { ok: true, used: row.count };
      });
    },
    async deleteWebhookEvent(provider, eventId) {
      return run((data) => {
        data.webhookEvents = data.webhookEvents.filter(
          (item) => !(item.provider === provider && item.eventId === eventId),
        );
        write(data);
      });
    },
  };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cj_projects (
  id text PRIMARY KEY,
  token text UNIQUE NOT NULL,
  body jsonb NOT NULL
);
ALTER TABLE cj_projects ADD COLUMN IF NOT EXISTS owner_id text;
CREATE INDEX IF NOT EXISTS cj_projects_owner_idx ON cj_projects (owner_id);
CREATE TABLE IF NOT EXISTS cj_answers (
  id text PRIMARY KEY,
  project_id text NOT NULL,
  body jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS cj_usage (
  id text PRIMARY KEY,
  project_id text NOT NULL,
  kind text NOT NULL,
  month text NOT NULL
);
CREATE TABLE IF NOT EXISTS cj_users (
  id text PRIMARY KEY,
  email text UNIQUE,
  body jsonb NOT NULL
);
-- 手机号登录：email 可空（纯手机号账号），phone 唯一。
ALTER TABLE cj_users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE cj_users ADD COLUMN IF NOT EXISTS phone text;
CREATE UNIQUE INDEX IF NOT EXISTS cj_users_phone_idx ON cj_users (phone) WHERE phone IS NOT NULL;
CREATE TABLE IF NOT EXISTS cj_sms_codes (
  id text PRIMARY KEY,
  phone text NOT NULL,
  purpose text NOT NULL,
  ip text,
  created_at timestamptz NOT NULL,
  body jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS cj_sms_codes_phone_idx ON cj_sms_codes (phone, purpose, created_at DESC);
CREATE INDEX IF NOT EXISTS cj_sms_codes_ip_idx ON cj_sms_codes (ip, created_at DESC);
CREATE INDEX IF NOT EXISTS cj_users_verify_token_idx
  ON cj_users ((body->>'verifyTokenHash')) WHERE body->>'verifyTokenHash' IS NOT NULL;
CREATE INDEX IF NOT EXISTS cj_users_reset_token_idx
  ON cj_users ((body->>'resetTokenHash')) WHERE body->>'resetTokenHash' IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS cj_users_google_sub_idx
  ON cj_users ((body->>'googleSub')) WHERE body->>'googleSub' IS NOT NULL;
CREATE TABLE IF NOT EXISTS cj_mail_sends (
  id text PRIMARY KEY,
  email text NOT NULL,
  purpose text NOT NULL,
  ip text,
  created_at timestamptz NOT NULL,
  body jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS cj_mail_sends_email_idx ON cj_mail_sends (email, purpose, created_at DESC);
CREATE INDEX IF NOT EXISTS cj_mail_sends_ip_idx ON cj_mail_sends (ip, created_at DESC);
CREATE TABLE IF NOT EXISTS cj_sessions (
  token_hash text PRIMARY KEY,
  user_id text NOT NULL,
  expires_at timestamptz NOT NULL,
  body jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS cj_orders (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  idempotency_key text UNIQUE,
  provider text NOT NULL,
  provider_order_id text,
  body jsonb NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS cj_orders_provider_order_idx
  ON cj_orders (provider, provider_order_id) WHERE provider_order_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS cj_subscriptions (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  project_id text,
  provider text NOT NULL,
  provider_subscription_id text,
  body jsonb NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS cj_subscriptions_provider_idx
  ON cj_subscriptions (provider, provider_subscription_id) WHERE provider_subscription_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS cj_leads (
  id text PRIMARY KEY,
  token text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL,
  body jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS cj_leads_created_idx ON cj_leads (created_at DESC);
CREATE TABLE IF NOT EXISTS cj_free_samples (
  key text NOT NULL,
  day integer NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (key, day)
);
CREATE TABLE IF NOT EXISTS cj_webhook_events (
  provider text NOT NULL,
  event_id text NOT NULL,
  body jsonb NOT NULL,
  PRIMARY KEY (provider, event_id)
);
`;

export async function createPgStore(databaseUrl) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 3 });
  await pool.query(SCHEMA);
  const body = (result) => result.rows[0]?.body || null;
  return {
    kind: "postgres",
    async getProjectByToken(token) {
      return body(await pool.query("SELECT body FROM cj_projects WHERE token = $1", [token]));
    },
    async getProjectById(id) {
      return body(await pool.query("SELECT body FROM cj_projects WHERE id = $1", [id]));
    },
    async saveProject(project) {
      await pool.query(
        `INSERT INTO cj_projects (id, token, owner_id, body) VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT (id) DO UPDATE SET token = EXCLUDED.token, owner_id = EXCLUDED.owner_id, body = EXCLUDED.body`,
        [project.id, project.token, project.ownerId || null, JSON.stringify(project)],
      );
      return project;
    },
    async listProjects() {
      const result = await pool.query("SELECT body FROM cj_projects");
      return result.rows.map((row) => row.body);
    },
    async listProjectsByOwner(ownerId) {
      const result = await pool.query("SELECT body FROM cj_projects WHERE owner_id = $1", [ownerId]);
      return result.rows.map((row) => row.body);
    },
    async addAnswers(rows) {
      for (const row of rows) {
        await pool.query(
          "INSERT INTO cj_answers (id, project_id, body) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO NOTHING",
          [row.id, row.projectId, JSON.stringify(row)],
        );
      }
      return rows.length;
    },
    async answersFor(projectId) {
      const result = await pool.query("SELECT body FROM cj_answers WHERE project_id = $1 ORDER BY body->>'at'", [projectId]);
      return result.rows.map((row) => row.body);
    },
    async addUsage(row) {
      await pool.query(
        "INSERT INTO cj_usage (id, project_id, kind, month) VALUES ($1, $2, $3, $4)",
        [row.id || newId(), row.projectId, row.kind, row.month],
      );
      return row;
    },
    async usageCount(projectId, kind, month) {
      const result = await pool.query(
        "SELECT count(*)::int AS n FROM cj_usage WHERE project_id = $1 AND kind = $2 AND month = $3",
        [projectId, kind, month],
      );
      return result.rows[0].n;
    },
    // --- 账号 ---
    async createUser(user) {
      const result = await pool.query(
        `INSERT INTO cj_users (id, email, phone, body) VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT DO NOTHING RETURNING body`,
        [user.id, user.email || null, user.phone || null, JSON.stringify(user)],
      );
      return body(result);
    },
    async getUserByEmail(email) {
      if (!email) return null;
      return body(await pool.query("SELECT body FROM cj_users WHERE email = $1", [email]));
    },
    async getUserByPhone(phone) {
      if (!phone) return null;
      return body(await pool.query("SELECT body FROM cj_users WHERE phone = $1", [phone]));
    },
    async getUserById(id) {
      return body(await pool.query("SELECT body FROM cj_users WHERE id = $1", [id]));
    },
    async getUserByGoogleSub(googleSub) {
      if (!googleSub) return null;
      return body(await pool.query("SELECT body FROM cj_users WHERE body->>'googleSub' = $1", [googleSub]));
    },
    async listUsers() {
      const result = await pool.query("SELECT body FROM cj_users");
      return result.rows.map((row) => row.body);
    },
    async getUserByVerifyTokenHash(tokenHash) {
      if (!tokenHash) return null;
      return body(await pool.query("SELECT body FROM cj_users WHERE body->>'verifyTokenHash' = $1", [tokenHash]));
    },
    async getUserByResetTokenHash(tokenHash) {
      if (!tokenHash) return null;
      return body(await pool.query("SELECT body FROM cj_users WHERE body->>'resetTokenHash' = $1", [tokenHash]));
    },
    async saveUser(user) {
      try {
        await pool.query(
          `INSERT INTO cj_users (id, email, phone, body) VALUES ($1, $2, $3, $4::jsonb)
           ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, phone = EXCLUDED.phone, body = EXCLUDED.body`,
          [user.id, user.email || null, user.phone || null, JSON.stringify(user)],
        );
      } catch (error) {
        if (error?.code === "23505") return null; // email / phone / googleSub 唯一冲突
        throw error;
      }
      return user;
    },
    // --- 短信验证码（只存哈希；记录同时用作发码限流计数）---
    async createSmsCode(record, now) {
      await pool.query(
        `INSERT INTO cj_sms_codes (id, phone, purpose, ip, created_at, body)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb) ON CONFLICT (id) DO NOTHING`,
        [record.id, record.phone, record.purpose, record.ip || null, record.createdAt, JSON.stringify(record)],
      );
      await pool.query("DELETE FROM cj_sms_codes WHERE created_at < $1",
        [new Date(retentionCutoffMs(now)).toISOString()]);
      return record;
    },
    async latestSmsCode(phone, purpose) {
      return body(await pool.query(
        "SELECT body FROM cj_sms_codes WHERE phone = $1 AND purpose = $2 ORDER BY created_at DESC LIMIT 1",
        [phone, purpose],
      ));
    },
    async updateSmsCode(record) {
      await pool.query(
        "UPDATE cj_sms_codes SET body = $2::jsonb WHERE id = $1",
        [record.id, JSON.stringify(record)],
      );
      return record;
    },
    async countSmsCodes({ phone = "", ip = "", sinceMs = 0 } = {}) {
      const result = await pool.query(
        `SELECT count(*)::int AS n FROM cj_sms_codes
         WHERE created_at >= $1 AND ($2 = '' OR phone = $2) AND ($3 = '' OR ip = $3)`,
        [new Date(sinceMs).toISOString(), phone, ip],
      );
      return result.rows[0].n;
    },
    // --- 账号邮件发送记录（验证/重置；只记邮箱、用途、IP、时间，用作限流计数）---
    async createMailSend(record, now) {
      await pool.query(
        `INSERT INTO cj_mail_sends (id, email, purpose, ip, created_at, body)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb) ON CONFLICT (id) DO NOTHING`,
        [record.id, record.email, record.purpose, record.ip || null, record.createdAt, JSON.stringify(record)],
      );
      await pool.query("DELETE FROM cj_mail_sends WHERE created_at < $1",
        [new Date(retentionCutoffMs(now)).toISOString()]);
      return record;
    },
    async latestMailSend(email, purpose) {
      return body(await pool.query(
        "SELECT body FROM cj_mail_sends WHERE email = $1 AND purpose = $2 ORDER BY created_at DESC LIMIT 1",
        [email, purpose],
      ));
    },
    async updateMailSend(record) {
      await pool.query(
        "UPDATE cj_mail_sends SET created_at = $2, body = $3::jsonb WHERE id = $1",
        [record.id, record.createdAt, JSON.stringify(record)],
      );
      return record;
    },
    async countMailSends({ email = "", ip = "", purpose = "", sinceMs = 0 } = {}) {
      const result = await pool.query(
        `SELECT count(*)::int AS n FROM cj_mail_sends
         WHERE created_at >= $1 AND ($2 = '' OR email = $2) AND ($3 = '' OR ip = $3)
           AND ($4 = '' OR purpose = $4)`,
        [new Date(sinceMs).toISOString(), email, ip, purpose],
      );
      return result.rows[0].n;
    },
    async createSession(session) {
      await pool.query(
        `INSERT INTO cj_sessions (token_hash, user_id, expires_at, body) VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT (token_hash) DO UPDATE SET user_id = EXCLUDED.user_id,
           expires_at = EXCLUDED.expires_at, body = EXCLUDED.body`,
        [session.tokenHash, session.userId, session.expiresAt, JSON.stringify(session)],
      );
      return session;
    },
    async getSessionByTokenHash(tokenHash) {
      return body(await pool.query("SELECT body FROM cj_sessions WHERE token_hash = $1", [tokenHash]));
    },
    async deleteSession(tokenHash) {
      await pool.query("DELETE FROM cj_sessions WHERE token_hash = $1", [tokenHash]);
    },
    async deleteSessionsByUser(userId) {
      await pool.query("DELETE FROM cj_sessions WHERE user_id = $1", [userId]);
    },
    // --- 订单 / 订阅 / webhook ---
    async createOrder(order) {
      const result = await pool.query(
        `INSERT INTO cj_orders (id, user_id, idempotency_key, provider, provider_order_id, body)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         ON CONFLICT (idempotency_key) DO NOTHING RETURNING body`,
        [order.id, order.userId, order.idempotencyKey || null, order.provider, order.providerOrderId || null, JSON.stringify(order)],
      );
      if (result.rows[0]) return { order: result.rows[0].body, created: true };
      const existing = body(await pool.query(
        "SELECT body FROM cj_orders WHERE idempotency_key = $1",
        [order.idempotencyKey],
      ));
      return { order: existing, created: false };
    },
    async saveOrder(order) {
      await pool.query(
        `INSERT INTO cj_orders (id, user_id, idempotency_key, provider, provider_order_id, body)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         ON CONFLICT (id) DO UPDATE SET provider_order_id = EXCLUDED.provider_order_id, body = EXCLUDED.body`,
        [order.id, order.userId, order.idempotencyKey || null, order.provider, order.providerOrderId || null, JSON.stringify(order)],
      );
      return order;
    },
    async getOrderById(id) {
      return body(await pool.query("SELECT body FROM cj_orders WHERE id = $1", [id]));
    },
    async getOrderByProviderOrderId(provider, providerOrderId) {
      if (!providerOrderId) return null;
      return body(await pool.query(
        "SELECT body FROM cj_orders WHERE provider = $1 AND provider_order_id = $2",
        [provider, providerOrderId],
      ));
    },
    async listOrdersByUser(userId) {
      const result = await pool.query("SELECT body FROM cj_orders WHERE user_id = $1", [userId]);
      return result.rows
        .map((row) => row.body)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    },
    async saveSubscription(subscription) {
      await pool.query(
        `INSERT INTO cj_subscriptions (id, user_id, project_id, provider, provider_subscription_id, body)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         ON CONFLICT (id) DO UPDATE SET project_id = EXCLUDED.project_id,
           provider_subscription_id = EXCLUDED.provider_subscription_id, body = EXCLUDED.body`,
        [
          subscription.id,
          subscription.userId,
          subscription.projectId || null,
          subscription.provider,
          subscription.providerSubscriptionId || null,
          JSON.stringify(subscription),
        ],
      );
      return subscription;
    },
    async getSubscriptionById(id) {
      return body(await pool.query("SELECT body FROM cj_subscriptions WHERE id = $1", [id]));
    },
    async getSubscriptionByProviderId(provider, providerSubscriptionId) {
      if (!providerSubscriptionId) return null;
      return body(await pool.query(
        "SELECT body FROM cj_subscriptions WHERE provider = $1 AND provider_subscription_id = $2",
        [provider, providerSubscriptionId],
      ));
    },
    async listSubscriptionsByUser(userId) {
      const result = await pool.query("SELECT body FROM cj_subscriptions WHERE user_id = $1", [userId]);
      return result.rows.map((row) => row.body);
    },
    async recordWebhookEvent(provider, eventId, eventBody = {}) {
      const result = await pool.query(
        `INSERT INTO cj_webhook_events (provider, event_id, body) VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (provider, event_id) DO NOTHING RETURNING event_id`,
        [provider, eventId, JSON.stringify({ at: new Date().toISOString(), ...eventBody })],
      );
      return Boolean(result.rows[0]);
    },
    async createLead(lead) {
      await pool.query(
        "INSERT INTO cj_leads (id, token, created_at, body) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (id) DO NOTHING",
        [lead.id, lead.token, lead.createdAt, JSON.stringify(lead)],
      );
      return lead;
    },
    async getLeadByToken(token) {
      if (!token) return null;
      return body(await pool.query("SELECT body FROM cj_leads WHERE token = $1", [token]));
    },
    async listLeads() {
      const result = await pool.query("SELECT body FROM cj_leads ORDER BY created_at DESC LIMIT 500");
      return result.rows.map((row) => row.body);
    },
    // --- 免费采样每日计数（原子自增，重启/多实例不清零不超发）---
    async freeSampleUsed(key, day) {
      const result = await pool.query(
        "SELECT count FROM cj_free_samples WHERE key = $1 AND day = $2", [key, day]);
      return result.rows[0]?.count || 0;
    },
    async takeFreeSample(key, day, limit) {
      const result = await pool.query(
        `INSERT INTO cj_free_samples (key, day, count) VALUES ($1, $2, 1)
         ON CONFLICT (key, day) DO UPDATE SET count = cj_free_samples.count + 1
         WHERE cj_free_samples.count < $3
         RETURNING count`,
        [key, day, limit],
      );
      if (result.rows[0]) return { ok: true, used: result.rows[0].count };
      return { ok: false, used: await this.freeSampleUsed(key, day) };
    },
    async deleteWebhookEvent(provider, eventId) {
      await pool.query(
        "DELETE FROM cj_webhook_events WHERE provider = $1 AND event_id = $2",
        [provider, eventId],
      );
    },
  };
}

export async function openStore(env = process.env, root = process.cwd()) {
  const url = String(env.DATABASE_URL || "").trim();
  if (url) return createPgStore(url);
  const dir = String(env.DATA_DIR || "").trim() || join(root, "data");
  return createFileStore(join(dir, "watch.json"));
}
