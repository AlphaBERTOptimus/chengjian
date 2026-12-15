import { isProductionEnv } from "./sms.mjs";

/**
 * 邮件发送抽象层。只负责把一封邮件发出去，验证/重置 token 的生成、限流、
 * 校验在 auth.mjs。用途仅限账号邮件：邮箱验证、找回密码、账号安全通知，
 * 不发营销邮件。
 *
 * provider 由 MAIL_PROVIDER 选择：resend（Resend API）/ dev。
 * 没选但 RESEND_API_KEY 与 MAIL_FROM 配齐时自动用 resend。都没配时
 * configured=false，调用方明确返回 503，绝不假装发送成功。
 *
 * Resend 按官方文档用 fetch 调用（不引 SDK）：
 * POST https://api.resend.com/emails，Authorization: Bearer <key>，
 * JSON body { from, to, subject, text, html, reply_to? }，成功返回 { id }。
 * https://resend.com/docs/api-reference/emails/send-email
 * 未用真实密钥联调过，请求形态用 mock fetch 测过。
 *
 * dev 模式：MAIL_PROVIDER=dev 且 MAIL_DEV_ENABLED=1 时不真发邮件，
 * 把收件人、主题和正文（含链接）打印到服务端控制台，send() 返回
 * dev:true 供调用方在本地展示链接。生产环境（NODE_ENV=production
 * 或 Render 上）一律拒绝，哪怕 env 填了也当未配置处理，参照 sms dev 逻辑。
 *
 * 链接 origin：优先 APP_BASE_URL，其次 SITE_URL（都只取 origin 部分）。
 * 两者都没配时，生产环境拒绝生成链接（返回空，调用方 503），避免攻击者
 * 用伪造 Host 头把验证/重置链接指向自己的域名；非生产才退回请求 Host，
 * 方便本地联调。Host 必须长得像主机名才接受。
 */

function clean(value) {
  return String(value || "").trim();
}

function resendConfig(env) {
  return {
    apiKey: clean(env.RESEND_API_KEY),
    from: clean(env.MAIL_FROM),
    replyTo: clean(env.MAIL_REPLY_TO),
    apiBase: (clean(env.RESEND_API_BASE) || "https://api.resend.com").replace(/\/+$/, ""),
  };
}

export function mailStatus(env = process.env) {
  const wanted = clean(env.MAIL_PROVIDER).toLowerCase();
  const resend = resendConfig(env);
  const resendReady = Boolean(resend.apiKey && resend.from);
  const devWanted = wanted === "dev" || (!wanted && clean(env.MAIL_DEV_ENABLED) === "1");
  if (devWanted) {
    if (isProductionEnv(env)) return { provider: "dev", configured: false, dev: false, error: "mail-dev-forbidden" };
    if (clean(env.MAIL_DEV_ENABLED) === "1") return { provider: "dev", configured: true, dev: true };
    return { provider: "dev", configured: false, dev: false, error: "mail-not-configured" };
  }
  if (wanted === "resend" || (!wanted && resendReady)) {
    return { provider: "resend", configured: resendReady, dev: false };
  }
  return { provider: wanted || "", configured: false, dev: false, error: "mail-not-configured" };
}

export function mailOrigin(env = process.env, req = null) {
  for (const raw of [env.APP_BASE_URL, env.SITE_URL]) {
    try {
      const url = new URL(clean(raw));
      if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
    } catch { /* 没配或写错，继续看下一个 */ }
  }
  if (isProductionEnv(env)) return "";
  const host = clean(req?.headers?.host).toLowerCase();
  if (/^[a-z0-9.-]+(:\d{1,5})?$/.test(host)) return `http://${host}`;
  return "";
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

// 邮件正文只放链接和有效期，不含密码、订单等敏感信息。
export function buildVerifyEmail({ lang = "zh", link, ttlHours = 24 } = {}) {
  if (lang === "en") {
    return {
      subject: "Verify your Chengjian email",
      text: `Welcome to Chengjian. Open this link to verify your email address:\n\n${link}\n\nThe link works for ${ttlHours} hours and can be used once. If you did not create this account, ignore this email.`,
      html: `<p>Welcome to Chengjian. Verify your email address:</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p><p>The link works for ${ttlHours} hours and can be used once. If you did not create this account, ignore this email.</p>`,
    };
  }
  return {
    subject: "验证你的澄见邮箱",
    text: `欢迎使用澄见。打开下面的链接验证你的邮箱：\n\n${link}\n\n链接 ${ttlHours} 小时内有效，只能用一次。如果不是你注册的账号，忽略这封邮件即可。`,
    html: `<p>欢迎使用澄见。打开下面的链接验证你的邮箱：</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p><p>链接 ${ttlHours} 小时内有效，只能用一次。如果不是你注册的账号，忽略这封邮件即可。</p>`,
  };
}

export function buildResetEmail({ lang = "zh", link, ttlMinutes = 60 } = {}) {
  if (lang === "en") {
    return {
      subject: "Reset your Chengjian password",
      text: `Someone asked to reset the password for this Chengjian account. Open this link to set a new password:\n\n${link}\n\nThe link works for ${ttlMinutes} minutes and can be used once. After resetting, all existing sign-ins are signed out. If this was not you, ignore this email — your password stays unchanged.`,
      html: `<p>Someone asked to reset the password for this Chengjian account. Set a new password:</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p><p>The link works for ${ttlMinutes} minutes and can be used once. After resetting, all existing sign-ins are signed out. If this was not you, ignore this email — your password stays unchanged.</p>`,
    };
  }
  return {
    subject: "重置你的澄见密码",
    text: `有人申请重置这个澄见账号的密码。打开下面的链接设置新密码：\n\n${link}\n\n链接 ${ttlMinutes} 分钟内有效，只能用一次。重置后，所有已登录的设备都会被退出。如果不是你本人操作，忽略这封邮件即可，密码不会改变。`,
    html: `<p>有人申请重置这个澄见账号的密码。打开下面的链接设置新密码：</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p><p>链接 ${ttlMinutes} 分钟内有效，只能用一次。重置后，所有已登录的设备都会被退出。如果不是你本人操作，忽略这封邮件即可，密码不会改变。</p>`,
  };
}

export function createMailSender({ env = process.env, fetchImpl = fetch, log = console.log } = {}) {
  const status = mailStatus(env);
  return {
    ...status,
    async send({ to, subject, text, html } = {}) {
      if (!status.configured) {
        return { ok: false, status: 503, error: status.error || "mail-not-configured", provider: status.provider };
      }
      if (status.provider === "dev") {
        log(`[mail:dev] to=${to} subject=${subject}\n${text}`);
        return { ok: true, provider: "dev", dev: true };
      }
      const cfg = resendConfig(env);
      const body = { from: cfg.from, to: [to], subject, text, html };
      if (cfg.replyTo) body.reply_to = cfg.replyTo;
      let response;
      try {
        response = await fetchImpl(`${cfg.apiBase}/emails`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cfg.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        });
      } catch {
        return { ok: false, status: 502, error: "mail-provider-unreachable", provider: "resend" };
      }
      const data = await response.json().catch(() => null);
      if (response.ok && data?.id) return { ok: true, provider: "resend", id: data.id };
      return {
        ok: false,
        status: 502,
        error: "mail-provider-error",
        provider: "resend",
        providerCode: data?.name || data?.statusCode || response.status || "",
      };
    },
  };
}
