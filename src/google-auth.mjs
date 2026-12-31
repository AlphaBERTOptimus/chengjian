import {
  createHash,
  createHmac,
  createPublicKey,
  randomBytes,
  timingSafeEqual,
  verify as cryptoVerify,
} from "node:crypto";
import { createSession, normalizeEmail, parseCookies, validEmail } from "./auth.mjs";
import { newId } from "./store.mjs";

/**
 * 「用 Google 账号登录」（补充入口，不替代邮箱密码 / 手机号验证码）。
 * OAuth 2.0 授权码 + PKCE + state + nonce，全部服务端完成，不引入新依赖。
 * scope 只申请 openid email：只确认邮箱，不读邮件、不取姓名头像。
 * 身份主键用 Google 的 sub，不用邮箱（改邮箱后 sub 不变）。
 *
 * 开关是环境变量：GOOGLE_CLIENT_ID 与 GOOGLE_CLIENT_SECRET 都配了才显示
 * 按钮、才开放 start 路由；缺任一则按钮不出现、start 人话降级。
 * 回滚就是删变量，不用回滚代码。回调地址登记见 .env.example。
 */

export const GOOGLE_STATE_COOKIE = "cj_google_state";
export const GOOGLE_STATE_TTL_MS = 10 * 60 * 1000;
export const GOOGLE_CALLBACK_PATH = "/auth/google/callback";

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const JWKS_ENDPOINT = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);

function clean(value) {
  return String(value || "").trim();
}

export function googleConfig(env = process.env) {
  const clientId = clean(env.GOOGLE_CLIENT_ID);
  const clientSecret = clean(env.GOOGLE_CLIENT_SECRET);
  return { clientId, clientSecret, configured: Boolean(clientId && clientSecret) };
}

export function googleConfigured(env = process.env) {
  return googleConfig(env).configured;
}

/**
 * 回调地址：GOOGLE_REDIRECT_URI 显式指定优先；否则 SITE_URL 原点 +
 * /auth/google/callback。生产没配 SITE_URL 时不猜域名，返回空 = 不可用。
 * 本地开发（非生产）可用请求 Host 拼 http://localhost:4173/...。
 */
export function googleRedirectUri(env = process.env, req = null) {
  const explicit = clean(env.GOOGLE_REDIRECT_URI);
  if (explicit) {
    try {
      const url = new URL(explicit);
      if (url.protocol === "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1") return explicit;
    } catch { /* 写错就当没配，继续推导 */ }
    return "";
  }
  for (const raw of [env.SITE_URL, env.APP_BASE_URL]) {
    try {
      const url = new URL(clean(raw));
      if (url.protocol === "http:" || url.protocol === "https:") return `${url.origin}${GOOGLE_CALLBACK_PATH}`;
    } catch { /* 没配或写错，继续看下一个 */ }
  }
  const production = clean(env.NODE_ENV) === "production" || Boolean(clean(env.RENDER));
  if (production) return "";
  const host = clean(req?.headers?.host).toLowerCase();
  if (/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host)) return `http://${host}${GOOGLE_CALLBACK_PATH}`;
  return "";
}

function base64url(buffer) {
  return Buffer.from(buffer).toString("base64url");
}

function signState(payload, secret) {
  const body = base64url(JSON.stringify(payload));
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

function readState(value, secret, now = new Date()) {
  const [body, signature] = String(value || "").split(".");
  if (!body || !signature) return null;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const given = Buffer.from(signature);
  const want = Buffer.from(expected);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload?.state || !payload?.nonce || !payload?.verifier) return null;
  if (!Number.isFinite(payload.exp) || payload.exp <= now.getTime()) return null;
  return payload;
}

function stateCookie(value, { req, env, maxAgeSeconds }) {
  const parts = [
    `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    // 回调是 Google 发起的跨站顶层 GET，Strict 下 cookie 带不上，必须 Lax。
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  const secure = clean(env.COOKIE_SECURE) === "1"
    || clean(env.SITE_URL).startsWith("https://")
    || String(req?.headers?.["x-forwarded-proto"] || "").split(",")[0].trim() === "https";
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearGoogleStateCookie({ req, env = process.env } = {}) {
  return stateCookie("", { req, env, maxAgeSeconds: 0 });
}

/**
 * 发起登录：生成 state/nonce/PKCE，签名写进 10 分钟短时 cookie，
 * 返回要 303 跳转的 Google 授权地址。未配置或回调地址拼不出时 ok:false。
 */
export function googleStart({ env = process.env, req = null, next = "/account", lang = "zh", purpose = "login", now = new Date() } = {}) {
  const { clientId, clientSecret, configured } = googleConfig(env);
  if (!configured) return { ok: false, error: "google-not-configured" };
  const redirectUri = googleRedirectUri(env, req);
  if (!redirectUri) return { ok: false, error: "google-not-configured" };
  const state = base64url(randomBytes(32));
  const nonce = base64url(randomBytes(32));
  const verifier = base64url(randomBytes(48));
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const payload = {
    state,
    nonce,
    verifier,
    next,
    lang: lang === "en" ? "en" : "zh",
    purpose: purpose === "bind" ? "bind" : "login",
    exp: now.getTime() + GOOGLE_STATE_TTL_MS,
  };
  const url = new URL(AUTH_ENDPOINT);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return {
    ok: true,
    location: url.toString(),
    cookie: stateCookie(signState(payload, clientSecret), {
      req,
      env,
      maxAgeSeconds: Math.floor(GOOGLE_STATE_TTL_MS / 1000),
    }),
  };
}

// JWKS 公钥缓存（尊重 Cache-Control，默认 1 小时）。
let jwksCache = { keys: null, expiresAt: 0 };

export function resetGoogleJwksCache() {
  jwksCache = { keys: null, expiresAt: 0 };
}

async function googleJwks(fetchImpl, now = new Date()) {
  if (jwksCache.keys && jwksCache.expiresAt > now.getTime()) return jwksCache.keys;
  const response = await fetchImpl(JWKS_ENDPOINT, { signal: AbortSignal.timeout(10000) });
  if (!response?.ok) throw new Error("jwks-unavailable");
  const body = await response.json();
  const keys = Array.isArray(body?.keys) ? body.keys : [];
  if (!keys.length) throw new Error("jwks-unavailable");
  const maxAge = /max-age=(\d+)/.exec(String(response.headers?.get?.("cache-control") || ""));
  const ttlMs = maxAge ? Number(maxAge[1]) * 1000 : 60 * 60 * 1000;
  jwksCache = { keys, expiresAt: now.getTime() + Math.min(ttlMs, 24 * 60 * 60 * 1000) };
  return keys;
}

/**
 * 校验 id_token：RS256 验签（Google JWKS）+ iss/aud/exp/nonce。
 * 只返回 sub/email/emailVerified，不落盘 token 本身。
 */
export async function verifyGoogleIdToken(idToken, { clientId, nonce, fetchImpl = fetch, now = new Date() } = {}) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) return { ok: false, error: "google-failed" };
  let header;
  let claims;
  try {
    header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return { ok: false, error: "google-failed" };
  }
  if (header.alg !== "RS256" || !header.kid) return { ok: false, error: "google-failed" };
  let keys;
  try {
    keys = await googleJwks(fetchImpl, now);
  } catch {
    return { ok: false, error: "google-failed" };
  }
  const jwk = keys.find((key) => key.kid === header.kid && key.kty === "RSA");
  if (!jwk) return { ok: false, error: "google-failed" };
  let signatureOk = false;
  try {
    signatureOk = cryptoVerify(
      "RSA-SHA256",
      Buffer.from(`${parts[0]}.${parts[1]}`),
      createPublicKey({ key: jwk, format: "jwk" }),
      Buffer.from(parts[2], "base64url"),
    );
  } catch {
    signatureOk = false;
  }
  if (!signatureOk) return { ok: false, error: "google-failed" };
  const nowSeconds = Math.floor(now.getTime() / 1000);
  if (!ISSUERS.has(claims.iss)) return { ok: false, error: "google-failed" };
  if (claims.aud !== clientId) return { ok: false, error: "google-failed" };
  if (!Number.isFinite(claims.exp) || claims.exp <= nowSeconds) return { ok: false, error: "google-failed" };
  if (nonce && claims.nonce !== nonce) return { ok: false, error: "google-failed" };
  const sub = clean(claims.sub);
  const email = normalizeEmail(claims.email);
  if (!sub || sub.length > 255 || !validEmail(email)) return { ok: false, error: "google-failed" };
  return {
    ok: true,
    sub,
    email,
    emailVerified: claims.email_verified === true || claims.email_verified === "true",
  };
}

/**
 * 回调第一步：校验短时 cookie 与 state，拿 code 换 id_token 并验签。
 * 用户取消（error=access_denied）单独返回 google-cancelled，不建号。
 */
export async function googleCallbackIdentity({ env = process.env, req = null, query = {}, fetchImpl = fetch, now = new Date() } = {}) {
  const { clientId, clientSecret, configured } = googleConfig(env);
  if (!configured) return { ok: false, error: "google-not-configured" };
  const payload = readState(parseCookies(req)[GOOGLE_STATE_COOKIE], clientSecret, now);
  if (!payload) return { ok: false, error: "google-failed", lang: "zh", next: "/account", purpose: "login" };
  const base = { lang: payload.lang, next: payload.next, purpose: payload.purpose };
  const givenState = Buffer.from(String(query.state || ""));
  const wantState = Buffer.from(payload.state);
  if (givenState.length !== wantState.length || !timingSafeEqual(givenState, wantState)) {
    return { ok: false, error: "google-failed", ...base };
  }
  if (query.error) {
    return { ok: false, error: query.error === "access_denied" ? "google-cancelled" : "google-failed", ...base };
  }
  const code = clean(query.code);
  if (!code) return { ok: false, error: "google-failed", ...base };
  const redirectUri = googleRedirectUri(env, req);
  if (!redirectUri) return { ok: false, error: "google-not-configured", ...base };
  let tokenBody;
  try {
    const response = await fetchImpl(TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: payload.verifier,
      }).toString(),
      signal: AbortSignal.timeout(10000),
    });
    if (!response?.ok) return { ok: false, error: "google-failed", ...base };
    tokenBody = await response.json();
  } catch {
    return { ok: false, error: "google-failed", ...base };
  }
  const identity = await verifyGoogleIdToken(tokenBody?.id_token, {
    clientId,
    nonce: payload.nonce,
    fetchImpl,
    now,
  });
  if (!identity.ok) return { ok: false, error: identity.error, ...base };
  return { ok: true, ...identity, ...base };
}

function blankGoogleUser({ sub, email, source, now }) {
  return {
    id: newId(),
    email,
    phone: null,
    phoneVerifiedAt: null,
    passwordHash: null,
    googleSub: sub,
    createdAt: now.toISOString(),
    // Google 已验证邮箱归属，建号即标记已验证。
    emailVerifiedAt: now.toISOString(),
    verifyTokenHash: null,
    verifyTokenExpiresAt: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    onceDiagnosesAvailable: 0,
    ...(source ? { source } : {}),
  };
}

/**
 * 合并策略（方案第 5 节，安全版）：
 * 1. googleSub 已存在 → 直接登入（不自动改站内邮箱）。
 * 2. 邮箱相同 + Google 已验证 + 现有账号邮箱已验证 → 自动绑定登入。
 * 3. 邮箱相同但现有账号邮箱未验证 → 不自动合并（防预劫持），提示先
 *    用密码/手机号登录再到账户页绑定。
 * 4. 无现有账号 → 建新号。
 * 5. Google 邮箱未验证 → 不建号不合并。
 */
export async function loginWithGoogle(store, { sub, email, emailVerified, source = null, now = new Date() } = {}) {
  if (!emailVerified) return { ok: false, error: "google-email-unverified" };
  let user = await store.getUserByGoogleSub(sub);
  let created = false;
  if (!user) {
    const byEmail = await store.getUserByEmail(email);
    if (byEmail && !byEmail.emailVerifiedAt) {
      return { ok: false, error: "google-email-registered" };
    }
    if (byEmail) {
      const updated = { ...byEmail, googleSub: sub };
      const saved = await store.saveUser(updated);
      if (!saved) {
        // 并发绑定/建号冲突：按 sub 重查，拿到已绑的账号。
        user = await store.getUserByGoogleSub(sub);
        if (!user) return { ok: false, error: "google-failed" };
      } else {
        user = updated;
      }
    } else {
      user = blankGoogleUser({ sub, email, source, now });
      const inserted = await store.createUser(user);
      if (inserted) {
        created = true;
      } else {
        // 并发建号：按 sub 或邮箱重查已建的那个。
        user = (await store.getUserByGoogleSub(sub)) || (await store.getUserByEmail(email));
        if (!user) return { ok: false, error: "google-failed" };
        if (!user.googleSub && user.emailVerifiedAt) {
          const updated = { ...user, googleSub: sub };
          if (await store.saveUser(updated)) user = updated;
        }
      }
    }
  }
  const session = await createSession(store, user.id, now);
  return { ok: true, user, created, ...session };
}

/** 已登录用户在账户页绑定 Google（purpose=bind）。冲突不自动搬移。 */
export async function bindGoogle(store, user, { sub, email, emailVerified, now = new Date() } = {}) {
  if (!emailVerified) return { ok: false, status: 400, error: "google-email-unverified" };
  const other = await store.getUserByGoogleSub(sub);
  if (other && other.id !== user.id) return { ok: false, status: 409, error: "google-sub-taken" };
  const updated = { ...user, googleSub: sub };
  // 手机号建号无邮箱时，顺带填上 Google 邮箱（未被占用才填）并标记已验证。
  if (!updated.email) {
    const byEmail = await store.getUserByEmail(email);
    if (!byEmail) {
      updated.email = email;
      updated.emailVerifiedAt = now.toISOString();
    }
  }
  const saved = await store.saveUser(updated);
  if (!saved) return { ok: false, status: 409, error: "google-sub-taken" };
  return { ok: true, user: updated };
}

/** 解绑：账号既无密码又无手机号时拦下，解绑后将无法登录。 */
export async function unbindGoogle(store, user) {
  if (!user?.googleSub) return { ok: false, status: 409, error: "google-not-bound" };
  if (!user.passwordHash && !user.phone) return { ok: false, status: 409, error: "google-unbind-blocked" };
  const updated = { ...user, googleSub: null };
  const saved = await store.saveUser(updated);
  if (!saved) return { ok: false, status: 409, error: "google-failed" };
  return { ok: true, user: updated };
}
