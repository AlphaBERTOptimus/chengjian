import {
  bindPhone,
  clearSessionCookie,
  createSession,
  currentUser,
  loginUser,
  loginWithPhone,
  logout,
  peekEmailVerification,
  peekPasswordReset,
  publicUser,
  registerUser,
  requestEmailVerification,
  requestPasswordReset,
  requestSmsCode,
  resetPassword,
  sessionCookie,
  verifyEmailToken,
} from "./auth.mjs";
import { createMailSender, mailOrigin } from "./mail.mjs";
import {
  bindGoogle,
  clearGoogleStateCookie,
  googleCallbackIdentity,
  googleConfigured,
  googleStart,
  loginWithGoogle,
  unbindGoogle,
} from "./google-auth.mjs";
import { aggregateSources, sourceFromRequest, sourcesCsv } from "./source.mjs";
import { createSmsSender } from "./sms.mjs";
import {
  adminTokenOk,
  createBilling,
  paymentStatus,
  providerConfigured,
  providerCurrency,
  verifyCreemSignature,
  verifyStripeSignature,
} from "./billing.mjs";
import {
  renderAccountPage,
  renderAuthPage,
  renderAuthResult,
  renderCheckoutResult,
  renderForgotPasswordPage,
  renderResetPasswordPage,
  renderVerifyEmailPage,
} from "./ui/account-page.mjs";

export async function sessionUser(store, req) {
  const found = await currentUser(store, req);
  return found?.user || null;
}

function safeNext(value, fallback = "/account") {
  const next = String(value || "").trim();
  if (next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) return next;
  return fallback;
}

function langOf(payload, path) {
  if (payload?.lang === "en" || String(path || "").startsWith("/en/")) return "en";
  return "zh";
}

function wantsJson(req) {
  const accept = String(req.headers.accept || "");
  const type = String(req.headers["content-type"] || "");
  return accept.includes("application/json") || (type.includes("application/json") && !accept.includes("text/html"));
}

export function createAccountRoutes({
  store,
  send,
  readBody,
  parsePayload,
  sameOrigin,
  jsonSend,
  htmlHeaders,
  clientIp = () => "unknown",
  env = process.env,
  fetchImpl = fetch,
}) {
  const billing = createBilling({ store, env, fetchImpl });
  const sms = createSmsSender({ env, fetchImpl });
  const mail = createMailSender({ env, fetchImpl });
  const attempts = new Map();

  function rateLimited(req, bucket) {
    const key = `${bucket}:${clientIp(req)}`;
    const now = Date.now();
    const windowMs = 10 * 60 * 1000;
    const prev = (attempts.get(key) || []).filter((at) => now - at < windowMs);
    if (prev.length >= 10) {
      attempts.set(key, prev);
      return true;
    }
    prev.push(now);
    attempts.set(key, prev);
    if (attempts.size > 5000) attempts.clear();
    return false;
  }

  function redirect(res, location, extraHeaders = {}) {
    send(res, 303, "", { Location: location, "Cache-Control": "no-store", ...extraHeaders });
  }

  async function readPayload(req) {
    try {
      return { payload: parsePayload(req, await readBody(req)) };
    } catch {
      return { payload: {}, error: "bad-input" };
    }
  }

  async function requireUser(req, res, lang) {
    const user = await sessionUser(store, req);
    if (user) return user;
    if (wantsJson(req)) jsonSend(res, 401, { ok: false, error: "login-required" });
    else redirect(res, `${lang === "en" ? "/en/login" : "/login"}?next=${encodeURIComponent(lang === "en" ? "/en/account" : "/account")}`);
    return null;
  }

  return async function handle(req, res, path) {
    const url = new URL(req.url || "/", "http://localhost");
    const en = path.startsWith("/en/");
    const bare = en ? path.slice(3) || "/" : path;

    if (req.method === "GET" && (bare === "/login" || bare === "/register")) {
      const lang = en ? "en" : "zh";
      if (await sessionUser(store, req)) {
        redirect(res, safeNext(url.searchParams.get("next"), lang === "en" ? "/en/account" : "/account"));
        return true;
      }
      send(res, 200, renderAuthPage({
        lang,
        mode: bare === "/register" ? "register" : "login",
        tab: url.searchParams.get("tab") === "phone" ? "phone" : "email",
        error: String(url.searchParams.get("error") || "").slice(0, 60),
        next: safeNext(url.searchParams.get("next"), ""),
        google: googleConfigured(env),
      }), htmlHeaders());
      return true;
    }

    if (req.method === "GET" && bare === "/account") {
      const lang = en ? "en" : "zh";
      const user = await requireUser(req, res, lang);
      if (!user) return true;
      const [projects, orders] = await Promise.all([
        store.listProjectsByOwner(user.id),
        store.listOrdersByUser(user.id),
      ]);
      const checkout = url.searchParams.get("checkout");
      const phoneNotice = url.searchParams.get("phone") === "bound"
        ? (lang === "en" ? "Phone number bound. You can now sign in with a texted code." : "手机号已绑定，以后可以用验证码登录。")
        : "";
      const verifyNotice = url.searchParams.get("verify") === "sent"
        ? (lang === "en" ? "Verification email sent. Open the link in it within 24 hours." : "验证邮件已发送，24 小时内打开邮件里的链接完成验证。")
        : "";
      const googleNotice = url.searchParams.get("google") === "bound"
        ? (lang === "en" ? "Google account bound. You can now sign in with Google." : "Google 账号已绑定，以后可以用它登录。")
        : url.searchParams.get("google") === "unbound"
          ? (lang === "en" ? "Google account unbound." : "Google 账号已解绑。")
          : "";
      const googleError = String(url.searchParams.get("error") || "").startsWith("google-")
        ? String(url.searchParams.get("error")).slice(0, 60)
        : "";
      const notice = checkout === "success"
        ? (lang === "en" ? "Payment submitted. The plan opens once the payment callback confirms it — refresh in a moment." : "付款已提交。支付回调确认后档位自动开通，稍等一下刷新本页。")
        : checkout === "cancel"
          ? (lang === "en" ? "Checkout was cancelled. Nothing was charged." : "已取消付款，没有扣款。")
          : "";
      send(res, 200, renderAccountPage({
        lang,
        user: publicUser(user),
        projects,
        orders,
        payment: paymentStatus(env),
        mail: { configured: mail.configured },
        google: googleConfigured(env),
        notice: notice || phoneNotice || verifyNotice || googleNotice
          || (googleError ? (lang === "en" ? "That Google action did not work. See the Google section below." : "这次 Google 操作没有成功，看下面 Google 登录一节的说明。") : ""),
      }), htmlHeaders());
      return true;
    }

    if (req.method === "POST" && (path === "/api/auth/register" || path === "/api/auth/login")) {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      const mode = path.endsWith("/register") ? "register" : "login";
      if (rateLimited(req, mode)) {
        if (wantsJson(req)) jsonSend(res, 429, { ok: false, error: "rate-limit" });
        else send(res, 429, renderAuthPage({ lang, mode, error: "rate-limit", google: googleConfigured(env) }), htmlHeaders());
        return true;
      }
      let result;
      let token = "";
      let verification = null;
      if (mode === "register") {
        result = await registerUser(store, { email: payload.email, password: payload.password, source: sourceFromRequest(req, "/register") });
        if (result.ok) {
          token = (await createSession(store, result.user.id)).token;
          // 注册后自动发一封验证邮件；没配邮件或发送失败都不阻断注册，
          // 账户页会显示未验证状态并可重发。未验证不影响登录与付费。
          verification = await requestEmailVerification(store, mail, {
            user: result.user,
            origin: mailOrigin(env, req),
            lang,
            ip: clientIp(req),
          }).catch(() => null);
        }
      } else {
        result = await loginUser(store, { email: payload.email, password: payload.password });
        if (result.ok) token = result.token;
      }
      if (!result.ok) {
        if (wantsJson(req)) jsonSend(res, mode === "register" ? 400 : 401, { ok: false, error: result.error });
        else send(res, mode === "register" ? 400 : 401, renderAuthPage({ lang, mode, error: result.error, google: googleConfigured(env) }), htmlHeaders());
        return true;
      }
      const cookie = sessionCookie(token, { req, env });
      if (wantsJson(req)) {
        send(res, 200, JSON.stringify({
          ok: true,
          user: publicUser(result.user),
          ...(mode === "register"
            ? {
              emailVerification: verification?.ok ? "sent" : "not-sent",
              // dev 邮件模式（生产拒绝）才回链接，方便本地联调。
              ...(verification?.devLink ? { devVerifyLink: verification.devLink } : {}),
            }
            : {}),
        }), {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": cookie,
        });
      } else {
        const fallback = lang === "en" ? "/en/account" : "/account";
        const target = safeNext(payload.next, fallback);
        redirect(res, mode === "register" && verification?.ok && target === fallback
          ? `${target}?verify=sent`
          : target, { "Set-Cookie": cookie });
      }
      return true;
    }

    if (req.method === "GET" && bare === "/verify-email") {
      const lang = en ? "en" : "zh";
      const token = url.searchParams.get("token") || "";
      const peek = await peekEmailVerification(store, { token });
      send(res, peek.ok ? 200 : 400, renderVerifyEmailPage({
        lang, token, state: peek.ok ? "confirm" : "bad-token",
      }), htmlHeaders());
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/verify-email") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      if (rateLimited(req, "verify-email")) {
        if (wantsJson(req)) jsonSend(res, 429, { ok: false, error: "rate-limit" });
        else send(res, 429, renderVerifyEmailPage({ lang, state: "bad-token" }), htmlHeaders());
        return true;
      }
      const result = await verifyEmailToken(store, { token: payload.token });
      if (wantsJson(req)) {
        jsonSend(res, result.ok ? 200 : 400, result.ok
          ? { ok: true, user: publicUser(result.user) }
          : { ok: false, error: result.error });
      } else {
        send(res, result.ok ? 200 : 400, renderVerifyEmailPage({
          lang, state: result.ok ? "done" : "bad-token",
        }), htmlHeaders());
      }
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/verify-email/resend") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      const user = await requireUser(req, res, lang);
      if (!user) return true;
      if (rateLimited(req, "verify-resend")) {
        if (wantsJson(req)) jsonSend(res, 429, { ok: false, error: "rate-limit" });
        else send(res, 429, renderAuthResult({
          lang, ok: false,
          title: lang === "en" ? "Verification email" : "验证邮件",
          message: lang === "en" ? "Too many tries. Wait a bit and try again." : "试得太频繁了，过一会儿再试。",
          linkHref: lang === "en" ? "/en/account" : "/account",
          linkText: lang === "en" ? "Back to your account" : "回到账户",
        }), htmlHeaders());
        return true;
      }
      const result = await requestEmailVerification(store, mail, {
        user,
        origin: mailOrigin(env, req),
        lang,
        ip: clientIp(req),
      });
      if (wantsJson(req)) {
        jsonSend(res, result.ok ? 200 : result.status || 400, result.ok
          ? { ok: true, ...(result.devLink ? { devVerifyLink: result.devLink } : {}) }
          : { ok: false, error: result.error });
      } else if (result.ok && !result.devLink) {
        redirect(res, `${lang === "en" ? "/en/account" : "/account"}?verify=sent`);
      } else {
        send(res, result.ok ? 200 : result.status || 400, renderAuthResult({
          lang, ok: result.ok,
          title: lang === "en" ? "Verification email" : "验证邮件",
          message: result.ok
            ? (lang === "en" ? "Verification email sent. Open the link in it within 24 hours." : "验证邮件已发送，24 小时内打开邮件里的链接完成验证。")
            : result.error === "rate-limit"
              ? (lang === "en" ? "A verification email was sent recently. Wait a minute, and check spam before resending." : "刚发过一封验证邮件。等一分钟，先看垃圾邮件箱，再重发。")
              : result.error === "already-verified"
                ? (lang === "en" ? "This email is already verified." : "这个邮箱已经验证过了。")
                : (lang === "en" ? "Email sending is not open yet, so verification mail cannot be sent for now." : "邮件发送还没开通，验证邮件暂时发不了。"),
          linkHref: lang === "en" ? "/en/account" : "/account",
          linkText: lang === "en" ? "Back to your account" : "回到账户",
          devLink: result.devLink || "",
        }), htmlHeaders());
      }
      return true;
    }

    if (req.method === "GET" && bare === "/forgot-password") {
      const lang = en ? "en" : "zh";
      send(res, 200, renderForgotPasswordPage({ lang, mailReady: Boolean(mail.configured) }), htmlHeaders());
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/forgot-password") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      // IP 限流命中也给同样的通用响应，不用状态码泄露邮箱是否存在；
      // 只是不再发信。邮件未配置是全局状态，明确 503。
      if (rateLimited(req, "forgot-password")) {
        if (wantsJson(req)) jsonSend(res, 200, { ok: true });
        else send(res, 200, renderForgotPasswordPage({ lang, sent: true }), htmlHeaders());
        return true;
      }
      const result = await requestPasswordReset(store, mail, {
        email: payload.email,
        origin: mailOrigin(env, req),
        lang,
        ip: clientIp(req),
      });
      if (!result.ok) {
        if (wantsJson(req)) jsonSend(res, result.status || 503, { ok: false, error: result.error });
        else send(res, result.status || 503, renderForgotPasswordPage({ lang, error: result.error, mailReady: Boolean(mail.configured) }), htmlHeaders());
        return true;
      }
      // 通用响应：注册过、没注册、纯手机号账号都一样；devLink 绝不进响应，
      // 本地 dev 模式链接只打印在服务端控制台。
      if (wantsJson(req)) jsonSend(res, 200, { ok: true });
      else send(res, 200, renderForgotPasswordPage({ lang, sent: true }), htmlHeaders());
      return true;
    }

    if (req.method === "GET" && bare === "/reset-password") {
      const lang = en ? "en" : "zh";
      const token = url.searchParams.get("token") || "";
      const peek = await peekPasswordReset(store, { token });
      if (!peek.ok) {
        send(res, 400, renderAuthResult({
          lang, ok: false,
          title: lang === "en" ? "Reset your password" : "重置密码",
          message: lang === "en"
            ? "This reset link is wrong or expired. Reset links work for 1 hour and can be used once — request a new one."
            : "这个重置链接不对或已过期。重置链接 1 小时内有效、只能用一次，请重新申请。",
          linkHref: lang === "en" ? "/en/forgot-password" : "/forgot-password",
          linkText: lang === "en" ? "Request a new reset link" : "重新申请重置链接",
        }), htmlHeaders());
        return true;
      }
      send(res, 200, renderResetPasswordPage({ lang, token }), htmlHeaders());
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/reset-password") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      if (rateLimited(req, "reset-password")) {
        if (wantsJson(req)) jsonSend(res, 429, { ok: false, error: "rate-limit" });
        else send(res, 429, renderResetPasswordPage({ lang, token: payload.token || "", error: "rate-limit" }), htmlHeaders());
        return true;
      }
      if (payload.passwordConfirm !== undefined && String(payload.passwordConfirm) !== String(payload.password || "")) {
        if (wantsJson(req)) jsonSend(res, 400, { ok: false, error: "password-mismatch" });
        else send(res, 400, renderResetPasswordPage({ lang, token: payload.token || "", error: "password-mismatch" }), htmlHeaders());
        return true;
      }
      const result = await resetPassword(store, { token: payload.token, password: payload.password });
      if (!result.ok) {
        if (wantsJson(req)) jsonSend(res, result.status || 400, { ok: false, error: result.error });
        else if (result.error === "bad-password") {
          send(res, 400, renderResetPasswordPage({ lang, token: payload.token || "", error: "bad-password" }), htmlHeaders());
        } else {
          send(res, 400, renderAuthResult({
            lang, ok: false,
            title: lang === "en" ? "Reset your password" : "重置密码",
            message: lang === "en"
              ? "This reset link is wrong or expired. Request a new one."
              : "这个重置链接不对或已过期，请重新申请。",
            linkHref: lang === "en" ? "/en/forgot-password" : "/forgot-password",
            linkText: lang === "en" ? "Request a new reset link" : "重新申请重置链接",
          }), htmlHeaders());
        }
        return true;
      }
      if (wantsJson(req)) jsonSend(res, 200, { ok: true });
      else {
        send(res, 200, renderAuthResult({
          lang, ok: true,
          title: lang === "en" ? "Password reset" : "密码已重置",
          message: lang === "en"
            ? "Your password has been reset and every signed-in device has been signed out. Sign in with the new password."
            : "密码已经重置，所有已登录的设备都已退出。用新密码重新登录即可。",
          linkHref: lang === "en" ? "/en/login" : "/login",
          linkText: lang === "en" ? "Sign in" : "去登录",
        }), htmlHeaders());
      }
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/phone/send") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const purpose = payload.purpose === "bind" ? "bind" : "login";
      if (purpose === "bind" && !(await sessionUser(store, req))) {
        jsonSend(res, 401, { ok: false, error: "login-required" });
        return true;
      }
      if (rateLimited(req, "phone-send")) {
        jsonSend(res, 429, { ok: false, error: "rate-limit" });
        return true;
      }
      const result = await requestSmsCode(store, sms, {
        phone: payload.phone,
        purpose,
        ip: clientIp(req),
      });
      jsonSend(res, result.ok ? 200 : result.status || 400, result.ok
        ? { ok: true, expiresInSeconds: result.expiresInSeconds }
        : { ok: false, error: result.error });
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/phone/login") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      if (rateLimited(req, "phone-login")) {
        if (wantsJson(req)) jsonSend(res, 429, { ok: false, error: "rate-limit" });
        else send(res, 429, renderAuthPage({ lang, mode: "login", tab: "phone", error: "rate-limit", google: googleConfigured(env) }), htmlHeaders());
        return true;
      }
      const result = await loginWithPhone(store, { phone: payload.phone, code: payload.code, source: sourceFromRequest(req, "/register") });
      if (!result.ok) {
        if (wantsJson(req)) jsonSend(res, 401, { ok: false, error: result.error });
        else send(res, 401, renderAuthPage({ lang, mode: "login", tab: "phone", error: result.error, next: safeNext(payload.next, ""), google: googleConfigured(env) }), htmlHeaders());
        return true;
      }
      const cookie = sessionCookie(result.token, { req, env });
      if (wantsJson(req)) {
        send(res, 200, JSON.stringify({ ok: true, user: publicUser(result.user), created: Boolean(result.created) }), {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": cookie,
        });
      } else {
        redirect(res, safeNext(payload.next, lang === "en" ? "/en/account" : "/account"), { "Set-Cookie": cookie });
      }
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/phone/bind") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      const user = await requireUser(req, res, lang);
      if (!user) return true;
      const result = await bindPhone(store, user, { phone: payload.phone, code: payload.code });
      if (!result.ok) {
        if (wantsJson(req)) jsonSend(res, result.status || 400, { ok: false, error: result.error });
        else redirect(res, `${lang === "en" ? "/en/account" : "/account"}?phone=error`);
        return true;
      }
      if (wantsJson(req)) jsonSend(res, 200, { ok: true, user: publicUser(result.user) });
      else redirect(res, `${lang === "en" ? "/en/account" : "/account"}?phone=bound`);
      return true;
    }


    if (req.method === "GET" && bare === "/auth/google/start") {
      const lang = en ? "en" : "zh";
      const purpose = url.searchParams.get("purpose") === "bind" ? "bind" : "login";
      if (purpose === "bind" && !(await sessionUser(store, req))) {
        redirect(res, `${lang === "en" ? "/en/login" : "/login"}?next=${encodeURIComponent(lang === "en" ? "/en/account" : "/account")}`);
        return true;
      }
      if (rateLimited(req, "google-start")) {
        send(res, 429, renderAuthPage({ lang, mode: "login", error: "rate-limit", google: googleConfigured(env) }), htmlHeaders());
        return true;
      }
      const started = googleStart({
        env,
        req,
        lang,
        purpose,
        next: safeNext(url.searchParams.get("next"), lang === "en" ? "/en/account" : "/account"),
      });
      if (!started.ok) {
        // 未配置：人话降级，不假装可用；原邮箱/手机号登录照常。
        send(res, 503, renderAuthPage({ lang, mode: "login", error: "google-not-configured", google: false }), htmlHeaders());
        return true;
      }
      redirect(res, started.location, { "Set-Cookie": started.cookie });
      return true;
    }

    if (req.method === "GET" && path === "/auth/google/callback") {
      if (rateLimited(req, "google-callback")) {
        send(res, 429, renderAuthPage({ lang: "zh", mode: "login", error: "rate-limit", google: googleConfigured(env) }), htmlHeaders());
        return true;
      }
      const identity = await googleCallbackIdentity({
        env,
        req,
        fetchImpl,
        query: {
          code: url.searchParams.get("code") || "",
          state: url.searchParams.get("state") || "",
          error: url.searchParams.get("error") || "",
        },
      });
      const lang = identity.lang === "en" ? "en" : "zh";
      const clearCookie = clearGoogleStateCookie({ req, env });
      const loginHref = `${lang === "en" ? "/en/login" : "/login"}?error=${encodeURIComponent(identity.ok ? "google-failed" : identity.error)}`;
      if (!identity.ok) {
        redirect(res, identity.purpose === "bind"
          ? `${lang === "en" ? "/en/account" : "/account"}?error=${encodeURIComponent(identity.error)}`
          : loginHref, { "Set-Cookie": clearCookie });
        return true;
      }
      if (identity.purpose === "bind") {
        const user = await sessionUser(store, req);
        if (!user) {
          redirect(res, loginHref, { "Set-Cookie": clearCookie });
          return true;
        }
        const bound = await bindGoogle(store, user, identity);
        redirect(res, bound.ok
          ? `${lang === "en" ? "/en/account" : "/account"}?google=bound`
          : `${lang === "en" ? "/en/account" : "/account"}?error=${encodeURIComponent(bound.error)}`,
        { "Set-Cookie": clearCookie });
        return true;
      }
      const result = await loginWithGoogle(store, {
        ...identity,
        source: sourceFromRequest(req, "/register"),
      });
      if (!result.ok) {
        redirect(res, `${lang === "en" ? "/en/login" : "/login"}?error=${encodeURIComponent(result.error)}`,
          { "Set-Cookie": clearCookie });
        return true;
      }
      redirect(res, safeNext(identity.next, lang === "en" ? "/en/account" : "/account"), {
        "Set-Cookie": [clearCookie, sessionCookie(result.token, { req, env })],
      });
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/google/unbind") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      const user = await requireUser(req, res, lang);
      if (!user) return true;
      const result = await unbindGoogle(store, user);
      if (wantsJson(req)) {
        jsonSend(res, result.ok ? 200 : result.status || 400, result.ok
          ? { ok: true, user: publicUser(result.user) }
          : { ok: false, error: result.error });
      } else {
        redirect(res, result.ok
          ? `${lang === "en" ? "/en/account" : "/account"}?google=unbound`
          : `${lang === "en" ? "/en/account" : "/account"}?error=${encodeURIComponent(result.error)}`);
      }
      return true;
    }

    if (req.method === "GET" && (path === "/api/admin/sources" || path === "/api/admin/sources.csv")) {
      const given = String(req.headers["x-admin-token"] || req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
      if (!adminTokenOk(given, env)) {
        jsonSend(res, 401, { ok: false, error: "unauthorized" });
        return true;
      }
      // 只出聚合计数，不返回邮箱/手机号/用户明细。
      const aggregate = aggregateSources(await store.listUsers(), {
        from: String(url.searchParams.get("from") || ""),
        to: String(url.searchParams.get("to") || ""),
      });
      if (path.endsWith(".csv")) {
        send(res, 200, sourcesCsv(aggregate), {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="chengjian-sources.csv"',
          "Cache-Control": "no-store",
        });
      } else {
        jsonSend(res, 200, { ok: true, ...aggregate });
      }
      return true;
    }

    if (req.method === "POST" && path === "/api/auth/logout") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      await logout(store, req);
      const cookie = clearSessionCookie({ req, env });
      if (wantsJson(req)) {
        send(res, 200, JSON.stringify({ ok: true }), {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": cookie,
        });
      } else {
        redirect(res, lang === "en" ? "/en/" : "/", { "Set-Cookie": cookie });
      }
      return true;
    }

    if (req.method === "GET" && path === "/api/me") {
      const user = await sessionUser(store, req);
      if (!user) jsonSend(res, 401, { ok: false, error: "login-required" });
      else jsonSend(res, 200, { ok: true, user: publicUser(user) });
      return true;
    }

    if (req.method === "POST" && path === "/api/projects/claim") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      const user = await requireUser(req, res, lang);
      if (!user) return true;
      const raw = String(payload.token || "").trim();
      const match = raw.match(/\/w\/([^/?#]+)/);
      const token = match ? decodeURIComponent(match[1]) : raw;
      const project = token ? await store.getProjectByToken(token) : null;
      if (!project) {
        if (wantsJson(req)) jsonSend(res, 404, { ok: false, error: "unknown-project" });
        else send(res, 404, renderCheckoutResult({ lang, ok: false, message: lang === "en" ? "That project link was not found." : "没有找到这个项目链接，请检查后重试。" }), htmlHeaders());
        return true;
      }
      if (project.ownerId && project.ownerId !== user.id) {
        if (wantsJson(req)) jsonSend(res, 409, { ok: false, error: "already-claimed" });
        else send(res, 409, renderCheckoutResult({ lang, ok: false, message: lang === "en" ? "This project already belongs to another account." : "这个项目已经绑在别的账户上了。" }), htmlHeaders());
        return true;
      }
      project.ownerId = user.id;
      await store.saveProject(project);
      if (wantsJson(req)) jsonSend(res, 200, { ok: true, projectId: project.id });
      else redirect(res, lang === "en" ? "/en/account" : "/account");
      return true;
    }

    if (req.method === "POST" && path === "/api/checkout") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const { payload } = await readPayload(req);
      const lang = langOf(payload, path);
      const user = await requireUser(req, res, lang);
      if (!user) return true;
      const provider = String(payload.provider || "").toLowerCase();
      const currency = String(payload.currency || providerCurrency(provider) || (lang === "en" ? "USD" : "CNY")).toUpperCase();
      let project = null;
      if (payload.projectId) {
        project = await store.getProjectById(String(payload.projectId));
        if (!project || project.ownerId !== user.id) {
          if (wantsJson(req)) jsonSend(res, 403, { ok: false, error: "not-your-project" });
          else send(res, 403, renderCheckoutResult({ lang, ok: false, message: lang === "en" ? "Pick one of your own projects first." : "请先选一个你自己的项目。" }), htmlHeaders());
          return true;
        }
      } else if (payload.kind !== "once") {
        const mine = await store.listProjectsByOwner(user.id);
        if (mine.length === 1) project = mine[0];
      }
      const result = await billing.createCheckout({
        user,
        project,
        kind: String(payload.kind || "subscription"),
        planId: String(payload.planId || ""),
        currency,
        period: String(payload.period || "monthly"),
        provider: provider || undefined,
        idempotencyKey: String(payload.idempotencyKey || ""),
      });
      if (!result.ok) {
        const message = result.error === "payment-not-configured"
          ? (lang === "en" ? "This payment channel is not configured yet, so nothing was charged. Try another channel." : "这个付款渠道还没有配置好，没有扣款。可以换一个渠道，或先用对公转账。")
          : result.error === "provider-not-implemented"
            ? (lang === "en" ? "This channel is not open yet, so nothing was charged." : "这个渠道还没开通，没有扣款。人民币可以先用对公转账。")
            : (lang === "en" ? "Checkout could not be created. Check the plan and project, then try again." : "订单没有建起来。请检查档位和项目后再试。");
        if (wantsJson(req)) jsonSend(res, result.status || 400, { ok: false, error: result.error, provider: result.provider || provider });
        else send(res, result.status || 400, renderCheckoutResult({ lang, ok: false, message }), htmlHeaders());
        return true;
      }
      if (wantsJson(req)) {
        jsonSend(res, 200, {
          ok: true,
          orderId: result.order.id,
          status: result.order.status,
          amountMinor: result.order.amountMinor,
          listPriceMinor: result.order.listPriceMinor ?? result.order.amountMinor,
          discountMinor: result.order.discountMinor || 0,
          currency: result.order.currency,
          checkoutUrl: result.checkoutUrl || null,
          instructions: result.instructions || "",
        });
      } else if (result.checkoutUrl) {
        redirect(res, result.checkoutUrl);
      } else {
        send(res, 200, renderCheckoutResult({
          lang,
          ok: true,
          message: lang === "en"
            ? "Transfer with the order number as the reference. The plan opens after we confirm the payment."
            : "转账时备注订单号。到账核对后，档位会自动开通到你的项目上。",
          order: result.order,
          instructions: result.instructions || "",
        }), htmlHeaders());
      }
      return true;
    }

    if (req.method === "POST" && path === "/api/webhooks/stripe") {
      const raw = await readBody(req).catch(() => "");
      const secret = String(env.STRIPE_WEBHOOK_SECRET || "").trim();
      if (!secret) {
        jsonSend(res, 503, { ok: false, error: "webhook-not-configured" });
        return true;
      }
      if (!verifyStripeSignature(raw, req.headers["stripe-signature"], secret)) {
        jsonSend(res, 400, { ok: false, error: "bad-signature" });
        return true;
      }
      let event;
      try {
        event = JSON.parse(raw || "{}");
      } catch {
        jsonSend(res, 400, { ok: false, error: "bad-json" });
        return true;
      }
      const result = await billing.handleStripeEvent(event);
      jsonSend(res, 200, { received: true, ...result });
      return true;
    }

    if (req.method === "POST" && path === "/api/webhooks/creem") {
      const raw = await readBody(req).catch(() => "");
      const secret = String(env.CREEM_WEBHOOK_SECRET || "").trim();
      if (!secret) {
        jsonSend(res, 503, { ok: false, error: "webhook-not-configured" });
        return true;
      }
      if (!verifyCreemSignature(raw, req.headers["creem-signature"], secret)) {
        jsonSend(res, 400, { ok: false, error: "bad-signature" });
        return true;
      }
      let event;
      try {
        event = JSON.parse(raw || "{}");
      } catch {
        jsonSend(res, 400, { ok: false, error: "bad-json" });
        return true;
      }
      const result = await billing.handleCreemEvent(event);
      jsonSend(res, 200, { received: true, ...result });
      return true;
    }

    if (req.method === "POST" && (path === "/api/webhooks/wechat" || path === "/api/webhooks/alipay")) {
      // 骨架：商户资质与验签接入前，回调一律不确认、不开通。
      await readBody(req).catch(() => "");
      const provider = path.endsWith("/wechat") ? "wechat" : "alipay";
      if (!providerConfigured(provider, env)) {
        jsonSend(res, 503, { ok: false, error: "payment-not-configured", provider });
      } else {
        jsonSend(res, 501, { ok: false, error: "provider-not-implemented", provider });
      }
      return true;
    }

    const adminMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/confirm-manual$/);
    if (req.method === "POST" && adminMatch) {
      const given = String(req.headers["x-admin-token"] || req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
      if (!adminTokenOk(given, env)) {
        jsonSend(res, 401, { ok: false, error: "unauthorized" });
        return true;
      }
      await readBody(req).catch(() => "");
      const result = await billing.confirmManualOrder(decodeURIComponent(adminMatch[1]));
      jsonSend(res, result.ok ? 200 : result.status || 400, result.ok
        ? { ok: true, orderId: result.order.id, status: result.order.status }
        : { ok: false, error: result.error });
      return true;
    }

    return false;
  };
}
