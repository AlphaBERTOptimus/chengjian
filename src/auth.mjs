import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { buildResetEmail, buildVerifyEmail } from "./mail.mjs";
import { newId } from "./store.mjs";

/**
 * 账号与会话。密码用 scrypt 加盐哈希，session cookie 里是随机 token，
 * 服务端只存 token 的 SHA-256 哈希，明文不落盘。
 *
 * 邮箱验证 / 找回密码：token 随机生成，user 上只存 SHA-256 哈希
 * （verifyTokenHash / resetTokenHash）与过期时间，一次性使用。发信走
 * mail.mjs（Resend / dev），没配邮件时明确 503，不假装已发送。未验证
 * 邮箱不阻断登录与付费，只在账户页显示状态。找回密码的响应不区分
 * 邮箱是否已注册；重置成功后该用户所有 session 失效。
 */

export const SESSION_COOKIE = "cj_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function validEmail(email) {
  return email.length >= 3 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validPassword(password) {
  const value = String(password || "");
  return value.length >= 8 && value.length <= 200;
}

function scryptAsync(password, salt, keylen, options) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(String(password), salt, SCRYPT.keylen, SCRYPT);
  return ["scrypt", SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, keyB64] = parts;
  const expected = Buffer.from(keyB64, "base64url");
  if (!expected.length) return false;
  try {
    const key = await scryptAsync(String(password), Buffer.from(saltB64, "base64url"), expected.length, {
      N: Number(n) || SCRYPT.N,
      r: Number(r) || SCRYPT.r,
      p: Number(p) || SCRYPT.p,
    });
    return key.length === expected.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

// 账号不存在时也走一次校验，避免用响应时间区分「邮箱未注册」。
let dummyHashPromise = null;
function dummyHash() {
  dummyHashPromise ||= hashPassword(randomBytes(18).toString("base64url"));
  return dummyHashPromise;
}

export function hashToken(token) {
  return createHash("sha256").update(String(token || "")).digest("hex");
}

export function newSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function parseCookies(req) {
  const header = String(req?.headers?.cookie || "");
  const cookies = {};
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    if (at <= 0) continue;
    const name = part.slice(0, at).trim();
    const value = part.slice(at + 1).trim();
    try {
      cookies[name] = decodeURIComponent(value);
    } catch {
      cookies[name] = value;
    }
  }
  return cookies;
}

function isSecureRequest(req, env = process.env) {
  if (String(env.COOKIE_SECURE || "").trim() === "1") return true;
  if (String(env.SITE_URL || "").startsWith("https://")) return true;
  return String(req?.headers?.["x-forwarded-proto"] || "").split(",")[0].trim() === "https";
}

export function sessionCookie(token, { req, env = process.env, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000) } = {}) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isSecureRequest(req, env)) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie({ req, env = process.env } = {}) {
  return sessionCookie("", { req, env, maxAgeSeconds: 0 });
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email || null,
    phone: user.phone || null,
    phoneMasked: maskPhone(user.phone),
    createdAt: user.createdAt,
    emailVerified: Boolean(user.emailVerifiedAt),
    googleBound: Boolean(user.googleSub),
    hasPassword: Boolean(user.passwordHash),
    onceDiagnosesAvailable: Number(user.onceDiagnosesAvailable) || 0,
  };
}

export async function registerUser(store, { email, password, source = null, now = new Date() } = {}) {
  const normalized = normalizeEmail(email);
  if (!validEmail(normalized)) return { ok: false, error: "bad-email" };
  if (!validPassword(password)) return { ok: false, error: "bad-password" };
  const user = {
    id: newId(),
    email: normalized,
    phone: null,
    phoneVerifiedAt: null,
    passwordHash: await hashPassword(password),
    createdAt: now.toISOString(),
    emailVerifiedAt: null,
    // 验证 token 只存哈希，注册后由 account-http 触发发信写入。
    verifyTokenHash: null,
    verifyTokenExpiresAt: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    onceDiagnosesAvailable: 0,
    // 注册来源（首次触达）只在建号时写一次，见 source.mjs。
    ...(source ? { source } : {}),
  };
  const created = await store.createUser(user);
  if (!created) return { ok: false, error: "email-taken" };
  return { ok: true, user };
}

export async function loginUser(store, { email, password, now = new Date() } = {}) {
  const normalized = normalizeEmail(email);
  const user = validEmail(normalized) ? await store.getUserByEmail(normalized) : null;
  const ok = await verifyPassword(password, user?.passwordHash || (await dummyHash()));
  if (!user || !ok) return { ok: false, error: "bad-credentials" };
  const session = await createSession(store, user.id, now);
  return { ok: true, user, ...session };
}

export async function createSession(store, userId, now = new Date()) {
  const token = newSessionToken();
  const session = {
    tokenHash: hashToken(token),
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
  };
  await store.createSession(session);
  return { token, session };
}

export function sessionExpired(session, now = new Date()) {
  const expires = Date.parse(session?.expiresAt || "");
  return !Number.isFinite(expires) || expires <= now.getTime();
}

export async function currentUser(store, req, now = new Date()) {
  const token = parseCookies(req)[SESSION_COOKIE] || "";
  if (!token) return null;
  const session = await store.getSessionByTokenHash(hashToken(token));
  if (!session) return null;
  if (sessionExpired(session, now)) {
    await store.deleteSession(session.tokenHash);
    return null;
  }
  const user = await store.getUserById(session.userId);
  return user ? { user, session } : null;
}

export async function logout(store, req) {
  const token = parseCookies(req)[SESSION_COOKIE] || "";
  if (token) await store.deleteSession(hashToken(token));
}

// --- 手机号验证码登录 / 绑定 ---
// 验证码 6 位、5 分钟有效、scrypt 哈希存储（不存明文）、单码最多试 5 次；
// 发码限流：同手机号 60 秒间隔、滚动 24 小时上限，同 IP 每小时上限。
// 登录与发码的错误提示不区分手机号是否已注册。

export const SMS_CODE_TTL_MS = 5 * 60 * 1000;
export const SMS_RESEND_MS = 60 * 1000;
export const SMS_MAX_ATTEMPTS = 5;
export const SMS_PHONE_DAILY_LIMIT = 10;
export const SMS_IP_HOURLY_LIMIT = 20;

export function normalizePhone(value) {
  let phone = String(value || "").replace(/[\s-]/g, "");
  if (phone.startsWith("+86")) phone = phone.slice(3);
  else if (/^86\d{11}$/.test(phone)) phone = phone.slice(2);
  return phone;
}

export function validPhone(phone) {
  return /^1[3-9]\d{9}$/.test(String(phone || ""));
}

export function maskPhone(phone) {
  const value = String(phone || "");
  return validPhone(value) ? `${value.slice(0, 3)}****${value.slice(-4)}` : "";
}

export async function requestSmsCode(store, sms, { phone, purpose = "login", ip = "", now = new Date() } = {}) {
  const normalized = normalizePhone(phone);
  if (!validPhone(normalized)) return { ok: false, status: 400, error: "bad-phone" };
  if (!sms?.configured) return { ok: false, status: 503, error: sms?.error || "sms-not-configured" };
  const last = await store.latestSmsCode(normalized, purpose);
  if (last && now.getTime() - Date.parse(last.createdAt) < SMS_RESEND_MS) {
    return { ok: false, status: 429, error: "rate-limit" };
  }
  const dayCount = await store.countSmsCodes({ phone: normalized, sinceMs: now.getTime() - 24 * 60 * 60 * 1000 });
  if (dayCount >= SMS_PHONE_DAILY_LIMIT) return { ok: false, status: 429, error: "rate-limit" };
  if (ip) {
    const ipCount = await store.countSmsCodes({ ip, sinceMs: now.getTime() - 60 * 60 * 1000 });
    if (ipCount >= SMS_IP_HOURLY_LIMIT) return { ok: false, status: 429, error: "rate-limit" };
  }
  const code = sms.dev && sms.devCode ? sms.devCode : String(randomInt(0, 1000000)).padStart(6, "0");
  const record = {
    id: newId(),
    phone: normalized,
    purpose,
    codeHash: await hashPassword(code),
    attempts: 0,
    ip: ip || "",
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SMS_CODE_TTL_MS).toISOString(),
    consumedAt: null,
  };
  await store.createSmsCode(record, now);
  const sent = await sms.sendCode(normalized, code);
  if (!sent.ok) {
    // 发送失败就作废这条码，避免用户拿不到码还占着 60 秒间隔。
    record.consumedAt = now.toISOString();
    record.createdAt = new Date(now.getTime() - SMS_RESEND_MS).toISOString();
    await store.updateSmsCode(record);
    return { ok: false, status: sent.status || 502, error: sent.error || "sms-provider-error" };
  }
  return { ok: true, phone: normalized, expiresInSeconds: Math.floor(SMS_CODE_TTL_MS / 1000) };
}

export async function verifySmsCode(store, { phone, purpose = "login", code, now = new Date() } = {}) {
  const normalized = normalizePhone(phone);
  const given = String(code || "").trim();
  if (!validPhone(normalized) || !/^\d{6}$/.test(given)) return { ok: false, error: "bad-code" };
  const record = await store.latestSmsCode(normalized, purpose);
  if (!record || record.consumedAt || Date.parse(record.expiresAt) <= now.getTime()
    || Number(record.attempts) >= SMS_MAX_ATTEMPTS) {
    return { ok: false, error: "bad-code" };
  }
  const ok = await verifyPassword(given, record.codeHash);
  if (!ok) {
    record.attempts = Number(record.attempts || 0) + 1;
    await store.updateSmsCode(record);
    return { ok: false, error: "bad-code" };
  }
  record.consumedAt = now.toISOString();
  await store.updateSmsCode(record);
  return { ok: true, phone: normalized };
}

export async function loginWithPhone(store, { phone, code, source = null, now = new Date() } = {}) {
  const verified = await verifySmsCode(store, { phone, purpose: "login", code, now });
  if (!verified.ok) return verified;
  let user = await store.getUserByPhone(verified.phone);
  let created = false;
  if (!user) {
    user = {
      id: newId(),
      email: null,
      phone: verified.phone,
      phoneVerifiedAt: now.toISOString(),
      passwordHash: null,
      createdAt: now.toISOString(),
      emailVerifiedAt: null,
      verifyTokenHash: null,
      verifyTokenExpiresAt: null,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      onceDiagnosesAvailable: 0,
      ...(source ? { source } : {}),
    };
    const inserted = await store.createUser(user);
    if (inserted) created = true;
    else user = await store.getUserByPhone(verified.phone); // 并发建号，拿已建的那个
    if (!user) return { ok: false, error: "bad-code" };
  }
  const session = await createSession(store, user.id, now);
  return { ok: true, user, created, ...session };
}

export async function bindPhone(store, user, { phone, code, now = new Date() } = {}) {
  const normalized = normalizePhone(phone);
  if (!validPhone(normalized)) return { ok: false, status: 400, error: "bad-phone" };
  const other = await store.getUserByPhone(normalized);
  if (other && other.id !== user.id) return { ok: false, status: 409, error: "phone-taken" };
  const verified = await verifySmsCode(store, { phone: normalized, purpose: "bind", code, now });
  if (!verified.ok) return { ...verified, status: 400 };
  const updated = { ...user, phone: normalized, phoneVerifiedAt: now.toISOString() };
  const saved = await store.saveUser(updated);
  if (!saved) return { ok: false, status: 409, error: "phone-taken" };
  return { ok: true, user: updated };
}

// --- 邮箱验证 / 找回密码 ---
// token 32 字节随机、只存 SHA-256 哈希、一次性；验证 24 小时、重置 1 小时。
// 发信限流（记录在 store 的 mailSends，同时用作计数）：同邮箱同用途
// 60 秒间隔、滚动 24 小时上限，同 IP 每小时上限。找回密码无论邮箱是否
// 注册都返回同样的 ok，只有邮件未配置（对所有邮箱一致）才返回 503。

export const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
export const MAIL_RESEND_MS = 60 * 1000;
export const MAIL_EMAIL_DAILY_LIMIT = 5;
export const MAIL_IP_HOURLY_LIMIT = 20;

function newEmailToken() {
  return randomBytes(32).toString("base64url");
}

function tokenHashMatches(givenHash, storedHash) {
  const given = Buffer.from(String(givenHash || ""), "utf8");
  const stored = Buffer.from(String(storedHash || ""), "utf8");
  return given.length > 0 && given.length === stored.length && timingSafeEqual(given, stored);
}

async function mailRateLimited(store, { email, purpose, ip, now }) {
  const last = await store.latestMailSend(email, purpose);
  if (last && now.getTime() - Date.parse(last.createdAt) < MAIL_RESEND_MS) return true;
  const dayCount = await store.countMailSends({
    email, purpose, sinceMs: now.getTime() - 24 * 60 * 60 * 1000,
  });
  if (dayCount >= MAIL_EMAIL_DAILY_LIMIT) return true;
  if (ip) {
    const ipCount = await store.countMailSends({ ip, sinceMs: now.getTime() - 60 * 60 * 1000 });
    if (ipCount >= MAIL_IP_HOURLY_LIMIT) return true;
  }
  return false;
}

// 生成 token、落哈希、记发送记录、发信。发送失败就作废 token 并把记录
// 时间回拨一个间隔，避免用户拿不到邮件还占着 60 秒重发间隔（同短信逻辑）。
async function issueEmailToken(store, mail, { user, purpose, origin, lang, ip, now }) {
  const token = newEmailToken();
  const ttlMs = purpose === "verify" ? VERIFY_TOKEN_TTL_MS : RESET_TOKEN_TTL_MS;
  const updated = { ...user };
  if (purpose === "verify") {
    updated.verifyTokenHash = hashToken(token);
    updated.verifyTokenExpiresAt = new Date(now.getTime() + ttlMs).toISOString();
  } else {
    updated.resetTokenHash = hashToken(token);
    updated.resetTokenExpiresAt = new Date(now.getTime() + ttlMs).toISOString();
  }
  await store.saveUser(updated);
  const record = {
    id: newId(),
    email: user.email,
    purpose,
    ip: ip || "",
    createdAt: now.toISOString(),
  };
  await store.createMailSend(record, now);
  const path = purpose === "verify" ? "/verify-email" : "/reset-password";
  const link = `${origin}${lang === "en" ? "/en" : ""}${path}?token=${encodeURIComponent(token)}`;
  const message = purpose === "verify"
    ? buildVerifyEmail({ lang, link, ttlHours: Math.floor(ttlMs / 3600000) })
    : buildResetEmail({ lang, link, ttlMinutes: Math.floor(ttlMs / 60000) });
  const sent = await mail.send({ to: user.email, ...message });
  if (!sent.ok) {
    const cleared = { ...updated };
    if (purpose === "verify") {
      cleared.verifyTokenHash = null;
      cleared.verifyTokenExpiresAt = null;
    } else {
      cleared.resetTokenHash = null;
      cleared.resetTokenExpiresAt = null;
    }
    await store.saveUser(cleared);
    record.createdAt = new Date(now.getTime() - MAIL_RESEND_MS).toISOString();
    await store.updateMailSend(record);
    return { ok: false, status: sent.status || 502, error: sent.error || "mail-provider-error", user: cleared };
  }
  // devLink 只在 dev 邮件模式（生产拒绝）时返回，调用方决定是否展示；
  // 找回密码的 HTTP 响应绝不能带它，否则会泄露邮箱是否存在。
  return { ok: true, user: updated, devLink: sent.dev ? link : "" };
}

export async function requestEmailVerification(store, mail, { user, origin, lang = "zh", ip = "", now = new Date() } = {}) {
  if (!user?.email) return { ok: false, status: 400, error: "no-email" };
  if (user.emailVerifiedAt) return { ok: false, status: 409, error: "already-verified" };
  if (!mail?.configured) return { ok: false, status: 503, error: mail?.error || "mail-not-configured" };
  if (!origin) return { ok: false, status: 503, error: "mail-origin-not-configured" };
  if (await mailRateLimited(store, { email: user.email, purpose: "verify", ip, now })) {
    return { ok: false, status: 429, error: "rate-limit" };
  }
  return issueEmailToken(store, mail, { user, purpose: "verify", origin, lang, ip, now });
}

async function findUserByEmailToken(store, purpose, token) {
  const given = String(token || "").trim();
  if (!given || given.length > 200) return null;
  const hash = hashToken(given);
  const user = purpose === "verify"
    ? await store.getUserByVerifyTokenHash(hash)
    : await store.getUserByResetTokenHash(hash);
  if (!user) return null;
  const stored = purpose === "verify" ? user.verifyTokenHash : user.resetTokenHash;
  return tokenHashMatches(hash, stored) ? user : null;
}

// 落地页先 peek 判断链接是否还有效（不消费），用户点确认后才真正验证，
// 避免邮件扫描器预取链接就把 token 用掉。
export async function peekEmailVerification(store, { token, now = new Date() } = {}) {
  const user = await findUserByEmailToken(store, "verify", token);
  if (!user || Date.parse(user.verifyTokenExpiresAt || "") <= now.getTime()) {
    return { ok: false, error: "bad-token" };
  }
  return { ok: true };
}

export async function verifyEmailToken(store, { token, now = new Date() } = {}) {
  const user = await findUserByEmailToken(store, "verify", token);
  if (!user || Date.parse(user.verifyTokenExpiresAt || "") <= now.getTime()) {
    return { ok: false, error: "bad-token" };
  }
  const updated = {
    ...user,
    emailVerifiedAt: user.emailVerifiedAt || now.toISOString(),
    verifyTokenHash: null,
    verifyTokenExpiresAt: null,
  };
  await store.saveUser(updated);
  return { ok: true, user: updated };
}

export async function requestPasswordReset(store, mail, { email, origin, lang = "zh", ip = "", now = new Date() } = {}) {
  // 邮件未配置对所有邮箱都一样，明确 503 不算泄露存在性。
  if (!mail?.configured) return { ok: false, status: 503, error: mail?.error || "mail-not-configured" };
  if (!origin) return { ok: false, status: 503, error: "mail-origin-not-configured" };
  const normalized = normalizeEmail(email);
  const user = validEmail(normalized) ? await store.getUserByEmail(normalized) : null;
  // 不存在、格式不对、纯手机号账号（无邮箱，查不到）一律同一种 ok 响应；
  // 限流命中也返回 ok 只是不发信，避免用状态码枚举邮箱。
  if (!user?.email) return { ok: true, sent: false };
  if (await mailRateLimited(store, { email: user.email, purpose: "reset", ip, now })) {
    return { ok: true, sent: false, rateLimited: true };
  }
  const result = await issueEmailToken(store, mail, { user, purpose: "reset", origin, lang, ip, now });
  // 发送失败也不改变对外响应（否则能区分存在性）；token 已作废，用户可重试。
  return { ok: true, sent: result.ok, devLink: result.devLink || "" };
}

export async function peekPasswordReset(store, { token, now = new Date() } = {}) {
  const user = await findUserByEmailToken(store, "reset", token);
  if (!user || Date.parse(user.resetTokenExpiresAt || "") <= now.getTime()) {
    return { ok: false, error: "bad-token" };
  }
  return { ok: true };
}

export async function resetPassword(store, { token, password, now = new Date() } = {}) {
  // 密码不合格不消费 token，用户改好还能用同一链接重试。
  if (!validPassword(password)) return { ok: false, status: 400, error: "bad-password" };
  const user = await findUserByEmailToken(store, "reset", token);
  if (!user || Date.parse(user.resetTokenExpiresAt || "") <= now.getTime()) {
    return { ok: false, status: 400, error: "bad-token" };
  }
  const updated = {
    ...user,
    passwordHash: await hashPassword(password),
    passwordChangedAt: now.toISOString(),
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    // 能收到重置邮件即证明邮箱归属，顺带标记已验证并作废旧验证链接。
    emailVerifiedAt: user.emailVerifiedAt || now.toISOString(),
    verifyTokenHash: null,
    verifyTokenExpiresAt: null,
  };
  await store.saveUser(updated);
  await store.deleteSessionsByUser(user.id);
  return { ok: true, user: updated };
}
