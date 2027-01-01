import { copy } from "./copy.mjs";
import { brandMark, escapeText, langSwitch, siteFooter, siteNav } from "./page.mjs";
import { entitlementState, money, ONCE, PLANS, planById } from "../plans.mjs";
import { formatAmount } from "../billing.mjs";

function shell({ lang, title, body, navCurrent = "" }) {
  const zh = lang !== "en";
  const home = lang === "en" ? "/en/" : lang === "tw" ? "/tw/" : "/";
  const text = copy(lang);
  const switchPaths = { zh: "/account", tw: "/tw/account", en: "/en/account" };
  const footer = siteFooter({
    lang,
    text,
    home,
    here: lang === "en" ? "/en/account" : lang === "tw" ? "/tw/account" : "/account",
    sampleHref: lang === "en" ? "/en/case/bank" : lang === "tw" ? "/tw/case/bank" : "/case/bank",
    crawlerTool: false,
  });
  return `<!DOCTYPE html>
<html lang="${lang === "tw" ? "zh-Hant" : zh ? "zh-Hans" : "en"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeText(title)}</title>
  <meta name="theme-color" content="#0d1014">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
</head>
<body>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${home}">${brandMark("brand-mark", 28)}<span class="brand-name">澄见</span><span class="brand-sub">${zh ? "诊断" : "Check"}</span></a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
      <nav class="nav" id="site-nav" aria-label="${zh ? "Sections" : "页内"}">${siteNav(text, navCurrent)}</nav>
      ${langSwitch(lang, switchPaths)}
      <a class="btn btn-primary header-check" href="${home}#diagnose">${escapeText(zh ? "免费检测" : "Free check")}</a>
    </div>
  </header>
  <main id="main">${body}</main>
  ${footer}
  <script type="module" src="/assets/site.js?v=20261220c"></script>
</body>
</html>`;
}

const ERROR_TEXT = {
  "bad-email": ["邮箱看起来不对，请检查后再试。", "That email does not look right."],
  "bad-password": ["密码至少 8 位。", "Use at least 8 characters for the password."],
  "email-taken": ["这个邮箱已经注册过了，直接登录即可。", "That email is already registered. Sign in instead."],
  "bad-credentials": ["邮箱或密码不对。", "The email or password is not right."],
  "rate-limit": ["试得太频繁了，过一会儿再试。", "Too many tries. Wait a bit and try again."],
  origin: ["这次提交不是从本站页面发出的。", "This submit did not come from this site."],
  "bad-phone": ["手机号看起来不对，请检查后再试。", "That phone number does not look right."],
  "bad-code": ["验证码不对或已过期，请重新获取。", "That code is wrong or expired. Request a new one."],
  "sms-not-configured": ["短信登录还没开通，请先用邮箱登录。", "Text-message sign-in is not open yet. Use email for now."],
  "sms-dev-code-forbidden": ["短信登录还没开通，请先用邮箱登录。", "Text-message sign-in is not open yet. Use email for now."],
  "phone-taken": ["这个手机号已经绑在别的账户上了。", "That phone number is bound to another account."],
  "bad-token": ["这个链接不对或已过期，请重新申请。", "That link is wrong or expired. Request a new one."],
  "mail-not-configured": ["邮件发送还没开通，暂时用不了这个功能。", "Email sending is not open yet, so this is unavailable for now."],
  "mail-dev-forbidden": ["邮件发送还没开通，暂时用不了这个功能。", "Email sending is not open yet, so this is unavailable for now."],
  "mail-origin-not-configured": ["邮件发送还没配置好，暂时用不了这个功能。", "Email sending is not configured yet, so this is unavailable for now."],
  "mail-provider-error": ["邮件没发出去，请稍后再试。", "The email could not be sent. Try again later."],
  "mail-provider-unreachable": ["邮件没发出去，请稍后再试。", "The email could not be sent. Try again later."],
  "already-verified": ["这个邮箱已经验证过了。", "This email is already verified."],
  "no-email": ["这个账号还没有邮箱。", "This account has no email yet."],
  "password-mismatch": ["两次输入的密码不一样。", "The two passwords do not match."],
  "google-not-configured": ["Google 登录还没开通，请先用邮箱或手机号登录。", "Google sign-in is not open yet. Use email or phone for now."],
  "google-cancelled": ["已取消 Google 登录，可以用邮箱或手机号登录。", "Google sign-in was cancelled. You can sign in with email or phone."],
  "google-failed": ["Google 登录没有成功，请再试一次，或用邮箱、手机号登录。", "Google sign-in did not work. Try again, or use email or phone."],
  "google-email-unverified": ["这个 Google 账号的邮箱还没有验证，不能用它登录。请先用邮箱或手机号登录。", "That Google account's email is not verified, so it cannot be used to sign in. Use email or phone for now."],
  "google-email-registered": ["这个邮箱已经注册过了。先用密码或手机号登录，再到账户页绑定 Google。", "That email is already registered. Sign in with your password or phone first, then bind Google on your account page."],
  "google-sub-taken": ["这个 Google 账号已经绑在另一个澄见账号上了。", "That Google account is already bound to another Chengjian account."],
  "google-not-bound": ["这个账号还没有绑定 Google。", "This account has no Google account bound yet."],
  "google-unbind-blocked": ["先绑手机号或设密码，再解绑 Google，不然解绑后就登不进来了。", "Bind a phone number or set a password before unbinding Google, or you will not be able to sign in afterwards."],
};

function errorHtml(error, lang) {
  if (!error) return "";
  const pair = ERROR_TEXT[error] || ["这次没有成功，请再试一次。", "That did not work. Please try again."];
  return `<p class="form-error" role="alert">${escapeText(lang === "en" ? pair[1] : pair[0])}</p>`;
}

const SMS_SEND_SCRIPT = `<script>
document.querySelectorAll("[data-sms-send]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var form = btn.closest("form");
    var phone = form.querySelector("[name=phone]").value.trim();
    var note = form.querySelector("[data-sms-note]");
    btn.disabled = true;
    fetch("/api/auth/phone/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ phone: phone, purpose: btn.getAttribute("data-sms-send") }),
    }).then(function (res) { return res.json().then(function (data) { return { status: res.status, data: data }; }); })
      .then(function (r) {
        if (r.data.ok) {
          note.textContent = btn.getAttribute("data-sent-text");
          var left = 60;
          btn.textContent = left + "s";
          var timer = setInterval(function () {
            left -= 1;
            if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = btn.getAttribute("data-label"); }
            else btn.textContent = left + "s";
          }, 1000);
        } else {
          btn.disabled = false;
          note.textContent = r.data.error === "rate-limit" ? btn.getAttribute("data-rate-text")
            : r.data.error === "sms-not-configured" || r.data.error === "sms-dev-code-forbidden" ? btn.getAttribute("data-off-text")
            : btn.getAttribute("data-bad-text");
        }
      }).catch(function () { btn.disabled = false; note.textContent = btn.getAttribute("data-bad-text"); });
  });
});
document.querySelectorAll("[data-auth-tab]").forEach(function (tab) {
  tab.addEventListener("click", function () {
    document.querySelectorAll("[data-auth-tab]").forEach(function (t) { t.classList.toggle("is-active", t === tab); });
    document.querySelectorAll("[data-auth-panel]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-auth-panel") !== tab.getAttribute("data-auth-tab");
    });
  });
});
</script>`;

function phoneForm({ lang, next = "", purpose = "login", action = "/api/auth/phone/login", submitText = "" }) {
  const zh = lang !== "en";
  return `<form class="check-form" method="post" action="${action}">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      ${next ? `<input type="hidden" name="next" value="${escapeText(next)}">` : ""}
      <label>${zh ? "手机号（中国大陆）" : "Mobile number (mainland China)"}
        <input name="phone" type="tel" required autocomplete="tel" inputmode="numeric" maxlength="16" placeholder="13800000000">
      </label>
      <label>${zh ? "短信验证码" : "Texted code"}
        <input name="code" required autocomplete="one-time-code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}">
      </label>
      <button class="btn btn-secondary" type="button" data-sms-send="${purpose}"
        data-label="${zh ? "获取验证码" : "Text me a code"}"
        data-sent-text="${zh ? "验证码已发送，5 分钟内有效。" : "Code sent. It works for 5 minutes."}"
        data-rate-text="${zh ? "发得太频繁了，过一会儿再试。" : "Too many codes requested. Wait a bit."}"
        data-off-text="${zh ? "短信登录还没开通，请先用邮箱登录。" : "Text-message sign-in is not open yet. Use email for now."}"
        data-bad-text="${zh ? "手机号看起来不对，请检查后再试。" : "That phone number does not look right."}">${zh ? "获取验证码" : "Text me a code"}</button>
      <p class="quota" data-sms-note></p>
      <button class="btn btn-primary" type="submit">${escapeText(submitText || (zh ? "验证码登录" : "Sign in with code"))}</button>
    </form>`;
}

function googleButton({ lang, next = "", purpose = "login", label = "" }) {
  const zh = lang !== "en";
  const params = new URLSearchParams();
  if (next) params.set("next", next);
  if (purpose === "bind") params.set("purpose", "bind");
  const href = `${zh ? "" : "/en"}/auth/google/start${params.toString() ? `?${params}` : ""}`;
  return `<p><a class="btn btn-secondary google-btn" href="${escapeText(href)}"><img src="/assets/logos/google.svg" alt="" width="18" height="18">${escapeText(label || (zh ? "用 Google 账号登录" : "Continue with Google"))}</a></p>
    <p class="quota">${zh ? "只用 Google 确认你的邮箱，不会读取你的邮件。国内网络下 Google 可能打不开，打不开时请用邮箱或手机号登录。" : "We only use Google to confirm your email. We never read your mail."}</p>`;
}

export function renderAuthPage({ lang = "zh", mode = "login", tab = "email", error = "", next = "", google = false }) {
  const zh = lang !== "en";
  const register = mode === "register";
  const action = register ? "/api/auth/register" : "/api/auth/login";
  const phoneTab = tab === "phone";
  const body = `<section class="wrap section">
    <p class="kicker">${zh ? "账户" : "Account"}</p>
    <h1>${register ? (zh ? "注册" : "Create an account") : (zh ? "登录" : "Sign in")}</h1>
    <p>${zh
      ? "注册后可以把监测项目绑到自己名下，付款、续费和历史报告都归到一个账户里。免费检测不用注册。"
      : "An account keeps your monitoring projects, payments, and renewals in one place. The free check needs no account."}</p>
    ${errorHtml(error, lang)}
    <p>
      <button class="btn btn-secondary${phoneTab ? "" : " is-active"}" type="button" data-auth-tab="email">${zh ? "邮箱" : "Email"}</button>
      <button class="btn btn-secondary${phoneTab ? " is-active" : ""}" type="button" data-auth-tab="phone">${zh ? "手机号验证码" : "Phone code"}</button>
    </p>
    <div data-auth-panel="email"${phoneTab ? " hidden" : ""}>
    <form class="check-form" method="post" action="${action}">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      ${next ? `<input type="hidden" name="next" value="${escapeText(next)}">` : ""}
      <label>${zh ? "邮箱" : "Email"}<input name="email" type="email" required autocomplete="email" maxlength="254"></label>
      <label>${zh ? "密码" : "Password"}<input name="password" type="password" required minlength="8" maxlength="200" autocomplete="${register ? "new-password" : "current-password"}"></label>
      <button class="btn btn-primary" type="submit">${register ? (zh ? "注册并登录" : "Create account") : (zh ? "登录" : "Sign in")}</button>
    </form>
    ${register ? "" : `<p><a href="${zh ? "/forgot-password" : "/en/forgot-password"}">${zh ? "忘记密码？" : "Forgot your password?"}</a></p>`}
    </div>
    <div data-auth-panel="phone"${phoneTab ? "" : " hidden"}>
      <p>${zh ? "没注册过的手机号验证通过会自动建号，注册和登录是同一步。" : "A new number creates an account on first sign-in — registering and signing in are the same step."}</p>
      ${phoneForm({ lang, next })}
    </div>
    ${google ? googleButton({ lang, next }) : ""}
    <p>${register
      ? `<a href="${zh ? "/login" : "/en/login"}">${zh ? "已经有账户？去登录" : "Already have an account? Sign in"}</a>`
      : `<a href="${zh ? "/register" : "/en/register"}">${zh ? "还没有账户？去注册" : "No account yet? Create one"}</a>`}</p>
  </section>
  ${SMS_SEND_SCRIPT}`;
  return shell({ lang, title: `${register ? (zh ? "注册" : "Create an account") : (zh ? "登录" : "Sign in")} · 澄见`, body, navCurrent: register ? "register" : "login" });
}

function dateText(iso, zh) {
  if (!iso) return zh ? "—" : "—";
  return String(iso).slice(0, 10);
}

function projectRow(project, lang) {
  const zh = lang !== "en";
  const state = entitlementState(project);
  const planName = planById(state.planId).name[zh ? "zh" : "en"];
  const until = state.currentPeriodEnd || state.trialEndsAt;
  const status = state.planId === "expired"
    ? (zh ? "已到期，付款后继续" : "Expired — pay to continue")
    : state.planId === "trial"
      ? (zh ? `试用中，到 ${dateText(until, zh)}` : `Trial until ${dateText(until, zh)}`)
      : (zh ? `有效期到 ${dateText(until, zh)}` : `Active until ${dateText(until, zh)}`);
  return `<li>
    <a href="/w/${encodeURIComponent(project.token)}">${escapeText(project.reportName || project.brand || (zh ? "监测项目" : "Monitoring project"))}</a>
    · ${escapeText(planName)} · ${escapeText(status)}
  </li>`;
}

function checkoutForm({ lang, projects, payment }) {
  const zh = lang !== "en";
  const planOptions = PLANS.map((plan) => `<option value="${plan.id}">${escapeText(plan.name[zh ? "zh" : "en"])} · ¥${money(plan.priceCny)} / $${money(plan.priceUsd)}${zh ? " / 月" : " / month"}</option>`).join("");
  const projectOptions = projects.map((project) => `<option value="${escapeText(project.id)}">${escapeText(project.reportName || project.brand || project.id)}</option>`).join("");
  const channelNote = zh
    ? `美元默认走 Creem，由 Creem 作为销售方收款并处理海外税务${payment.creem.configured ? "" : "（尚未配置，暂时付不了）"}${payment.stripe.configured ? "，也可改选 Stripe" : ""}；人民币可走对公转账人工确认，微信支付 / 支付宝${payment.wechat.configured || payment.alipay.configured ? "待接入" : "尚未开通"}。`
    : `USD goes through Creem by default — Creem is the seller of record and handles overseas tax${payment.creem.configured ? "" : " (not configured yet)"}${payment.stripe.configured ? "; Stripe is also available" : ""}. CNY can use a bank transfer confirmed by hand; WeChat Pay / Alipay are not open yet.`;
  return `<form class="check-form" method="post" action="/api/checkout">
    <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
    <label>${zh ? "买什么" : "What to buy"}
      <select name="kind">
        <option value="subscription">${zh ? "监测档位" : "Monitoring plan"}</option>
        <option value="once">${zh ? `按次诊断 · ¥${money(ONCE.priceCny)} / $${money(ONCE.priceUsd)}` : `One-time diagnosis · ¥${money(ONCE.priceCny)} / $${money(ONCE.priceUsd)}`}</option>
      </select>
    </label>
    <label>${zh ? "档位（按次诊断不用选）" : "Plan (not needed for one-time)"}<select name="planId">${planOptions}</select></label>
    <label>${zh ? "项目（按次诊断可不选）" : "Project (optional for one-time)"}
      <select name="projectId"><option value="">${zh ? "不选" : "None"}</option>${projectOptions}</select>
    </label>
    <label>${zh ? "币种与渠道" : "Currency and channel"}
      <select name="provider">
        <option value="creem" selected>${zh ? "美元 · Creem（默认）" : "USD · Creem (default)"}</option>
        <option value="manual">${zh ? "人民币 · 对公转账" : "CNY · bank transfer"}</option>
        ${payment.stripe.configured ? `<option value="stripe">${zh ? "美元 · Stripe（可选）" : "USD · Stripe (optional)"}</option>` : ""}
        <option value="wechat">${zh ? "人民币 · 微信支付" : "CNY · WeChat Pay"}</option>
        <option value="alipay">${zh ? "人民币 · 支付宝" : "CNY · Alipay"}</option>
      </select>
    </label>
    <label>${zh ? "付多久" : "Billing period"}
      <select name="period">
        <option value="monthly">${zh ? "月付" : "Monthly"}</option>
        <option value="yearly">${zh ? "年付（省 15%）" : "Yearly (15% off)"}</option>
      </select>
    </label>
    <p class="quota">${escapeText(channelNote)}</p>
    <button class="btn btn-primary" type="submit">${zh ? "去付款" : "Go to payment"}</button>
  </form>`;
}

export function renderAccountPage({ lang = "zh", user, projects = [], orders = [], payment, mail = { configured: false }, google = false, notice = "" }) {
  const zh = lang !== "en";
  const orderRows = orders.slice(0, 10).map((order) => `<li>${escapeText(dateText(order.createdAt, zh))} · ${escapeText(order.planId)} · ${escapeText(formatAmount(order.amountMinor, order.currency))} · ${escapeText(order.provider)} · ${escapeText(order.status)} · ${zh ? "订单号" : "Order"} ${escapeText(order.id)}</li>`).join("");
  const body = `<section class="wrap section">
    <p class="kicker">${zh ? "账户" : "Account"}</p>
    <h1>${escapeText(user.email || user.phoneMasked || (zh ? "账户" : "Account"))}</h1>
    ${notice ? `<p class="form-error">${escapeText(notice)}</p>` : ""}
    <p>${zh ? "按次诊断可用次数" : "One-time diagnoses available"}：<strong>${Number(user.onceDiagnosesAvailable) || 0}</strong></p>
    <form method="post" action="/api/auth/logout">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <button class="btn btn-secondary" type="submit">${zh ? "退出登录" : "Sign out"}</button>
    </form>

    <h2>${zh ? "邮箱" : "Email"}</h2>
    ${user.email
      ? user.emailVerified
        ? `<p>${escapeText(user.email)} · ${zh ? "已验证" : "Verified"}</p>`
        : `<p>${escapeText(user.email)} · ${zh ? "还没验证。验证不影响登录和付款，但建议验证，找回密码也要靠它。" : "Not verified yet. This does not block signing in or paying, but verification is what password recovery relies on."}</p>
    ${mail.configured
      ? `<form method="post" action="/api/auth/verify-email/resend">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <button class="btn btn-secondary" type="submit">${zh ? "发送验证邮件" : "Send verification email"}</button>
    </form>`
      : `<p class="quota">${zh ? "邮件发送还没开通，验证邮件暂时发不了。" : "Email sending is not open yet, so verification mail cannot be sent for now."}</p>`}`
      : `<p>${zh ? "这个账号是手机号登录建的，还没有邮箱。找回密码需要邮箱；目前可以继续用手机号验证码登录。" : "This account was created with a phone number and has no email yet. Password recovery needs an email; phone-code sign-in keeps working."}</p>`}

    <h2>${zh ? "手机号" : "Phone number"}</h2>
    <p>${user.phoneMasked
      ? (zh ? `已绑定 ${escapeText(user.phoneMasked)}，可以用验证码登录。换绑在下面填新号码。` : `Bound: ${escapeText(user.phoneMasked)}. You can sign in with a texted code. Bind a different number below.`)
      : (zh ? "还没绑定手机号。绑定后可以用验证码登录，不用记密码。" : "No phone bound yet. Bind one to sign in with a texted code instead of a password.")}</p>
    ${phoneForm({ lang, purpose: "bind", action: "/api/auth/phone/bind", submitText: zh ? "绑定手机号" : "Bind phone number" })}

    ${google ? `<h2>${zh ? "Google 登录" : "Google sign-in"}</h2>
    ${user.googleBound
      ? `<p>${zh ? "已绑定 Google 账号，可以用它登录。" : "A Google account is bound. You can sign in with it."}</p>
    <form method="post" action="/api/auth/google/unbind">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <button class="btn btn-secondary" type="submit">${zh ? "解绑 Google" : "Unbind Google"}</button>
    </form>
    ${!user.hasPassword && !user.phoneMasked ? `<p class="quota">${zh ? "这个账号还没有密码、也没绑手机号，解绑前请先绑手机号或设密码，不然解绑后就登不进来了。" : "This account has no password and no phone bound. Bind a phone or set a password before unbinding, or you will not be able to sign in afterwards."}</p>` : ""}`
      : `<p>${zh ? "还没绑定 Google。绑定后可以用 Google 账号登录，不用记密码。" : "No Google account bound yet. Bind one to sign in with Google instead of a password."}</p>
    ${googleButton({ lang, purpose: "bind", next: zh ? "/account" : "/en/account", label: zh ? "绑定 Google 账号" : "Bind Google account" })}`}` : ""}

    <h2>${zh ? "我的项目" : "My projects"}</h2>
    ${projects.length ? `<ul>${projects.map((project) => projectRow(project, lang)).join("")}</ul>` : `<p>${zh ? "还没有绑定的项目。新建监测项目时登录着，就会自动绑到这里；以前用链接建的项目，在下面认领。" : "No projects yet. Create one while signed in, or claim an older link project below."}</p>`}
    <p><a href="${zh ? "/watch" : "/en/watch"}">${zh ? "建一个监测项目" : "Start a monitoring project"}</a></p>
    <form class="check-form" method="post" action="/api/projects/claim">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <label>${zh ? "认领旧项目：粘贴项目链接" : "Claim an older project: paste its link"}
        <input name="token" required maxlength="500" placeholder="https://…/w/…">
      </label>
      <button class="btn btn-secondary" type="submit">${zh ? "认领到我的账户" : "Claim this project"}</button>
    </form>

    <h2>${zh ? "付款" : "Payment"}</h2>
    ${checkoutForm({ lang, projects, payment })}

    <h2>${zh ? "最近订单" : "Recent orders"}</h2>
    ${orderRows ? `<ul>${orderRows}</ul>` : `<p>${zh ? "还没有订单。" : "No orders yet."}</p>`}
  </section>
  ${SMS_SEND_SCRIPT}`;
  return shell({ lang, title: `${zh ? "账户" : "Account"} · 澄见`, body });
}

export function renderCheckoutResult({ lang = "zh", ok, message, order = null, instructions = "" }) {
  const zh = lang !== "en";
  const body = `<section class="wrap section">
    <p class="kicker">${zh ? "付款" : "Payment"}</p>
    <h1>${ok ? (zh ? "订单已建好" : "Order created") : (zh ? "这次没付成" : "Payment did not go through")}</h1>
    <p>${escapeText(message)}</p>
    ${order ? `<p>${zh ? "订单号" : "Order"} <strong>${escapeText(order.id)}</strong> · ${escapeText(formatAmount(order.amountMinor, order.currency))} · ${escapeText(order.status)}</p>` : ""}
    ${instructions ? `<p class="form-error">${escapeText(instructions)}</p>` : ""}
    <p><a href="${zh ? "/account" : "/en/account"}">${zh ? "回到账户" : "Back to your account"}</a></p>
  </section>`;
  return shell({ lang, title: `${zh ? "付款" : "Payment"} · 澄见`, body });
}

export function renderAuthResult({ lang = "zh", ok, title, message, linkHref = "", linkText = "", devLink = "" }) {
  const zh = lang !== "en";
  const body = `<section class="wrap section">
    <p class="kicker">${zh ? "账户" : "Account"}</p>
    <h1>${escapeText(title)}</h1>
    <p>${escapeText(message)}</p>
    ${devLink ? `<p class="quota">${zh ? "本地开发模式，未真发邮件，链接：" : "Local dev mode — no email was sent. Link:"} <a href="${escapeText(devLink)}">${escapeText(devLink)}</a></p>` : ""}
    ${linkHref ? `<p><a href="${escapeText(linkHref)}">${escapeText(linkText)}</a></p>` : ""}
  </section>`;
  return shell({ lang, title: `${title} · 澄见`, body });
}

export function renderForgotPasswordPage({ lang = "zh", error = "", sent = false, mailReady = true }) {
  const zh = lang !== "en";
  const closed = !mailReady && !sent;
  const body = `<section class="wrap section">
    <p class="kicker">${zh ? "账户" : "Account"}</p>
    <h1>${zh ? "找回密码" : "Reset your password"}</h1>
    ${sent
      ? `<p>${zh
        ? "如果这个邮箱注册过澄见账号，我们已经把重置链接发过去了，1 小时内有效。没收到先看垃圾邮件箱；用手机号注册、没绑邮箱的账号请用手机号验证码登录。"
        : "If that email has a Chengjian account, we sent a reset link that works for 1 hour. Check spam if it does not arrive. Accounts created with a phone number and no email should sign in with a texted code."}</p>
    <p><a href="${zh ? "/login" : "/en/login"}">${zh ? "回到登录" : "Back to sign in"}</a></p>`
      : `${closed
        ? `<p class="form-error" role="status">${zh
          ? "邮件发送还没开通，暂时用不了找回密码。请先用邮箱密码或手机号验证码登录。开通需要配置邮件服务，现在提交也不会发出邮件。"
          : "Email sending is not open yet, so password reset is unavailable. Sign in with your email password or a texted code. A mail provider still needs to be configured; submitting now will not send a message."}</p>`
        : `<p>${zh
        ? "填注册邮箱，我们发一封带重置链接的邮件。用手机号注册、没绑邮箱的账号没有密码可找回，请用手机号验证码登录。"
        : "Enter your registration email and we will send a reset link. Accounts created with a phone number and no email have no password to reset — sign in with a texted code."}</p>`}
    ${errorHtml(error, lang)}
    ${closed ? "" : `<form class="check-form" method="post" action="/api/auth/forgot-password">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <label>${zh ? "邮箱" : "Email"}<input name="email" type="email" required autocomplete="email" maxlength="254"></label>
      <button class="btn btn-primary" type="submit">${zh ? "发送重置链接" : "Send reset link"}</button>
    </form>`}
    <p><a href="${zh ? "/login" : "/en/login"}">${zh ? "想起来了？去登录" : "Remembered it? Sign in"}</a></p>`}
  </section>`;
  return shell({ lang, title: `${zh ? "找回密码" : "Reset your password"} · 澄见`, body });
}

export function renderResetPasswordPage({ lang = "zh", token = "", error = "" }) {
  const zh = lang !== "en";
  const body = `<section class="wrap section">
    <p class="kicker">${zh ? "账户" : "Account"}</p>
    <h1>${zh ? "设置新密码" : "Set a new password"}</h1>
    <p>${zh ? "新密码至少 8 位。设置成功后，所有已登录的设备都会被退出，需要用新密码重新登录。" : "Use at least 8 characters. After resetting, every signed-in device is signed out and must sign in with the new password."}</p>
    ${errorHtml(error, lang)}
    <form class="check-form" method="post" action="/api/auth/reset-password">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <input type="hidden" name="token" value="${escapeText(token)}">
      <label>${zh ? "新密码" : "New password"}<input name="password" type="password" required minlength="8" maxlength="200" autocomplete="new-password"></label>
      <label>${zh ? "再输一次" : "Repeat new password"}<input name="passwordConfirm" type="password" required minlength="8" maxlength="200" autocomplete="new-password"></label>
      <button class="btn btn-primary" type="submit">${zh ? "重置密码" : "Reset password"}</button>
    </form>
    <p><a href="${zh ? "/forgot-password" : "/en/forgot-password"}">${zh ? "链接过期了？重新申请" : "Link expired? Request a new one"}</a></p>
  </section>`;
  return shell({ lang, title: `${zh ? "设置新密码" : "Set a new password"} · 澄见`, body });
}

// 验证链接落地页：GET 只展示确认按钮不消费 token，POST 才真正验证，
// 避免邮件扫描器预取链接就把一次性 token 用掉。
export function renderVerifyEmailPage({ lang = "zh", token = "", state = "confirm" }) {
  const zh = lang !== "en";
  const accountHref = zh ? "/account" : "/en/account";
  const loginHref = zh ? "/login" : "/en/login";
  let inner = "";
  if (state === "done") {
    inner = `<h1>${zh ? "邮箱已验证" : "Email verified"}</h1>
    <p>${zh ? "这个邮箱已经验证通过，找回密码时可以靠它收重置链接。" : "This email is verified. Password recovery can now use it."}</p>
    <p><a href="${accountHref}">${zh ? "去账户页" : "Go to your account"}</a> · <a href="${loginHref}">${zh ? "去登录" : "Sign in"}</a></p>`;
  } else if (state === "bad-token") {
    inner = `<h1>${zh ? "链接不对或已过期" : "This link is wrong or expired"}</h1>
    <p>${zh ? "验证链接 24 小时内有效、只能用一次，可能已经验证过了。登录后在账户页可以看验证状态，未验证时可以重新发送。" : "Verification links work for 24 hours and can be used once — this one may already have been used. Sign in and check the status on your account page; you can resend from there."}</p>
    <p><a href="${loginHref}">${zh ? "去登录" : "Sign in"}</a></p>`;
  } else {
    inner = `<h1>${zh ? "验证邮箱" : "Verify your email"}</h1>
    <p>${zh ? "点下面的按钮完成验证。" : "Press the button below to finish verifying."}</p>
    <form class="check-form" method="post" action="/api/auth/verify-email">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <input type="hidden" name="token" value="${escapeText(token)}">
      <button class="btn btn-primary" type="submit">${zh ? "确认验证" : "Confirm verification"}</button>
    </form>`;
  }
  const body = `<section class="wrap section">
    <p class="kicker">${zh ? "账户" : "Account"}</p>
    ${inner}
  </section>`;
  return shell({ lang, title: `${zh ? "验证邮箱" : "Verify your email"} · 澄见`, body });
}
