import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  bindPhone,
  createSession,
  currentUser,
  hashPassword,
  hashToken,
  loginUser,
  loginWithPhone,
  logout,
  maskPhone,
  normalizePhone,
  peekEmailVerification,
  requestEmailVerification,
  requestPasswordReset,
  requestSmsCode,
  registerUser,
  resetPassword,
  sessionExpired,
  verifyEmailToken,
  verifyPassword,
} from "../src/auth.mjs";
import { createMailSender, mailOrigin, mailStatus } from "../src/mail.mjs";
import { createBilling, creemApiBase, onceCreditFor, priceFor, verifyCreemSignature, verifyStripeSignature } from "../src/billing.mjs";
import { effectivePlanId, entitlementState } from "../src/plans.mjs";
import { createFileStore } from "../src/store.mjs";
import { createSmsSender, smsStatus } from "../src/sms.mjs";
import { blankProject, runProject } from "../src/watch.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
function check(name, ok) {
  if (!ok) failures.push(name);
  console.log(`${ok ? "ok" : "FAIL"} ${name}`);
}

const dir = mkdtempSync(join(tmpdir(), "cj-account-"));
const store = createFileStore(join(dir, "watch.json"));

// --- 密码与账号 ---
const hashed = await hashPassword("correct horse battery");
check("password hash verifies and hides plaintext",
  hashed.startsWith("scrypt$") && !hashed.includes("correct horse")
  && await verifyPassword("correct horse battery", hashed)
  && !(await verifyPassword("wrong password", hashed)));

const registered = await registerUser(store, { email: "  Boss@Example.COM ", password: "password-123" });
check("register normalizes email", registered.ok && registered.user.email === "boss@example.com");
const duplicate = await registerUser(store, { email: "boss@example.com", password: "password-456" });
check("duplicate email is refused", !duplicate.ok && duplicate.error === "email-taken");
check("short password is refused", !(await registerUser(store, { email: "a@b.co", password: "short" })).ok);

const wrongPassword = await loginUser(store, { email: "boss@example.com", password: "nope-nope" });
const unknownEmail = await loginUser(store, { email: "nobody@example.com", password: "nope-nope" });
check("login failure does not reveal whether the account exists",
  !wrongPassword.ok && !unknownEmail.ok && wrongPassword.error === unknownEmail.error);

const loggedIn = await loginUser(store, { email: "boss@example.com", password: "password-123" });
check("login creates a session", loggedIn.ok && Boolean(loggedIn.token));
const storedSession = await store.getSessionByTokenHash(hashToken(loggedIn.token));
check("session token is stored hashed only",
  Boolean(storedSession) && storedSession.tokenHash !== loggedIn.token
  && !readFileSync(join(dir, "watch.json"), "utf8").includes(loggedIn.token));
const fakeReq = { headers: { cookie: `cj_session=${loggedIn.token}` } };
check("session resolves to the user", (await currentUser(store, fakeReq))?.user.id === registered.user.id);
check("expired session is rejected",
  sessionExpired({ expiresAt: new Date(Date.now() - 1000).toISOString() })
  && !sessionExpired({ expiresAt: new Date(Date.now() + 60000).toISOString() }));
await logout(store, fakeReq);
check("logout invalidates the session", (await currentUser(store, fakeReq)) === null);

// --- 服务端定价 ---
check("server pricing cny/usd monthly yearly once",
  priceFor({ planId: "standard", currency: "CNY", period: "monthly" }).amountMinor === 126900
  && priceFor({ planId: "standard", currency: "USD", period: "monthly" }).amountMinor === 18900
  && priceFor({ planId: "lite", currency: "CNY", period: "yearly" }).amountMinor === 304980
  && priceFor({ planId: "lite", currency: "USD", period: "yearly" }).amountMinor === 49980
  && priceFor({ kind: "once", currency: "CNY" }).amountMinor === 98000
  && priceFor({ kind: "once", currency: "USD" }).amountMinor === 13900);
check("credit add-on is not sold before it is priced",
  priceFor({ kind: "credits", planId: "standard", currency: "CNY" }).error === "credits-not-priced");

// --- 试用到期与付费权益 ---
const oldTrial = blankProject({ brand: "甲", createdAt: "2026-12-01T00:00:00.000Z", trialEndsAt: "2026-12-08T00:00:00.000Z" });
check("trial expires after 7 days",
  effectivePlanId(oldTrial, new Date("2026-12-07T00:00:00.000Z")) === "trial"
  && effectivePlanId(oldTrial, new Date("2026-12-09T00:00:00.000Z")) === "expired"
  && entitlementState(oldTrial, new Date("2026-12-09T00:00:00.000Z")).status === "trial-expired");
let providerCalls = 0;
const expiredRun = await runProject({
  store,
  project: { ...oldTrial, prompts: [{ id: "p1", text: "问题", tag: "" }], engines: ["deepseek"], language: "zh" },
  providers: [{ id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", model: "m", key: "k" }],
  fetchImpl: async () => { providerCalls += 1; throw new Error("should not be called"); },
  now: new Date("2026-12-09T00:00:00.000Z"),
});
check("expired trial cannot run checks", !expiredRun.ok && expiredRun.error === "expired" && providerCalls === 0);
const paidProject = blankProject({
  brand: "乙",
  plan: "standard",
  billing: { status: "active", provider: "stripe", currency: "USD", currentPeriodEnd: "2027-01-15T00:00:00.000Z" },
});
check("paid entitlement survives past the trial window",
  effectivePlanId(paidProject, new Date("2026-12-20T00:00:00.000Z")) === "standard"
  && effectivePlanId(paidProject, new Date("2027-01-16T00:00:00.000Z")) === "expired");
const planOnly = blankProject({ brand: "丙", plan: "premium", createdAt: "2026-12-01T00:00:00.000Z", trialEndsAt: "2026-12-08T00:00:00.000Z" });
check("plan field alone does not grant a paid plan",
  effectivePlanId(planOnly, new Date("2026-12-09T00:00:00.000Z")) === "expired");

// --- Stripe 结账与 webhook（mock fetch，不发真实请求）---
const user = registered.user;
const project = blankProject({ brand: "测试品牌", ownerId: user.id, language: "zh" });
await store.saveProject(project);
let stripeBody = "";
const billing = createBilling({
  store,
  env: { SITE_URL: "https://example.com", STRIPE_SECRET_KEY: "sk_test_dummy", ADMIN_TOKEN: "test-admin" },
  fetchImpl: async (_url, options) => {
    stripeBody = String(options.body);
    return { ok: true, status: 200, json: async () => ({ id: "cs_test_1", url: "https://checkout.stripe.com/test" }) };
  },
});
const checkout = await billing.createCheckout({
  user, project, kind: "subscription", planId: "standard", currency: "USD", period: "monthly", provider: "stripe",
});
check("stripe checkout uses the server amount",
  checkout.ok && checkout.order.amountMinor === 18900
  && stripeBody.includes("unit_amount%5D=18900") && stripeBody.includes("mode=subscription"));

const webhookSecret = "whsec_test_dummy";
const rawEvent = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: {} } });
const ts = Math.floor(Date.now() / 1000);
const signature = createHmac("sha256", webhookSecret).update(`${ts}.${rawEvent}`).digest("hex");
check("stripe signature verifies",
  verifyStripeSignature(rawEvent, `t=${ts},v1=${signature}`, webhookSecret)
  && !verifyStripeSignature(rawEvent, `t=${ts},v1=${"0".repeat(64)}`, webhookSecret)
  && !verifyStripeSignature(rawEvent, `t=${ts - 3600},v1=${createHmac("sha256", webhookSecret).update(`${ts - 3600}.${rawEvent}`).digest("hex")}`, webhookSecret));

const completed = {
  id: "evt_checkout_1",
  type: "checkout.session.completed",
  data: {
    object: {
      id: "cs_test_1",
      mode: "subscription",
      payment_status: "paid",
      amount_total: 18900,
      subscription: "sub_test_1",
      customer: "cus_test_1",
      metadata: { order_id: checkout.order.id },
    },
  },
};
const applied = await billing.handleStripeEvent(completed);
const afterPay = await store.getProjectById(project.id);
check("paid webhook opens the plan",
  applied.ok && afterPay.plan === "standard" && afterPay.billing.provider === "stripe"
  && Date.parse(afterPay.billing.currentPeriodEnd) > Date.now()
  && effectivePlanId(afterPay) === "standard");
const duplicateEvent = await billing.handleStripeEvent(completed);
check("duplicate webhook event is ignored", duplicateEvent.duplicate === true);

// 按次诊断重复回调只加一次
const onceCheckout = await billing.createCheckout({
  user, kind: "once", currency: "USD", provider: "stripe", idempotencyKey: "once-test-1",
});
const onceEvent = (id) => ({
  id,
  type: "checkout.session.completed",
  data: { object: { id: "cs_test_once", mode: "payment", payment_status: "paid", amount_total: 13900, metadata: { order_id: onceCheckout.order.id } } },
});
await billing.handleStripeEvent(onceEvent("evt_once_1"));
await billing.handleStripeEvent(onceEvent("evt_once_2"));
check("one-time diagnosis is credited once",
  (await store.getUserById(user.id)).onceDiagnosesAvailable === 1);

// --- Creem 美元结账与 webhook（mock fetch，不发真实请求）---
const creemEnv = {
  SITE_URL: "https://example.com",
  CREEM_API_KEY: "creem_test_dummy",
  CREEM_WEBHOOK_SECRET: "whsec_creem_dummy",
  CREEM_PRODUCT_LITE_MONTHLY: "prod_lite_m",
  CREEM_PRODUCT_LITE_YEARLY: "prod_lite_y",
  CREEM_PRODUCT_STANDARD_MONTHLY: "prod_std_m",
  CREEM_PRODUCT_STANDARD_YEARLY: "prod_std_y",
  CREEM_PRODUCT_PREMIUM_MONTHLY: "prod_prem_m",
  CREEM_PRODUCT_PREMIUM_YEARLY: "prod_prem_y",
  CREEM_PRODUCT_ENTERPRISE_MONTHLY: "prod_ent_m",
  CREEM_PRODUCT_ENTERPRISE_YEARLY: "prod_ent_y",
  CREEM_PRODUCT_ONCE: "prod_once",
};
check("creem api base follows key prefix and override",
  creemApiBase(creemEnv) === "https://test-api.creem.io/v1"
  && creemApiBase({ CREEM_API_KEY: "creem_live_dummy" }) === "https://api.creem.io/v1"
  && creemApiBase({ CREEM_API_BASE: "https://test-api.creem.io" }) === "https://test-api.creem.io/v1");

const creemProject = blankProject({ brand: "戊", ownerId: user.id, language: "zh" });
await store.saveProject(creemProject);
let creemCall = null;
const creemBilling = createBilling({
  store,
  env: creemEnv,
  fetchImpl: async (url, options) => {
    creemCall = { url, headers: options.headers, body: JSON.parse(options.body) };
    return { ok: true, status: 200, json: async () => ({ id: "ch_test_1", checkout_url: "https://creem.io/checkout/test" }) };
  },
});
// 不写 provider、币种 USD 时默认走 Creem。
const creemCheckout = await creemBilling.createCheckout({
  user, project: creemProject, kind: "subscription", planId: "lite", currency: "USD", period: "monthly",
});
check("creem is the default usd channel and checkout carries order metadata",
  creemCheckout.ok && creemCheckout.order.provider === "creem"
  && creemCheckout.order.listPriceMinor === 4900
  && creemCheckout.order.discountMinor === 4900 && creemCheckout.order.amountMinor === 0
  && creemCheckout.order.providerProductId === "prod_lite_m"
  && creemCall.url === "https://test-api.creem.io/v1/checkouts"
  && creemCall.headers["x-api-key"] === "creem_test_dummy"
  && creemCall.body.product_id === "prod_lite_m"
  && creemCall.body.request_id === creemCheckout.order.id
  && creemCall.body.customer.email === user.email
  && creemCall.body.metadata.order_id === creemCheckout.order.id
  && creemCall.body.metadata.user_id === user.id
  && creemCall.body.metadata.project_id === creemProject.id
  && creemCall.body.success_url.includes("/account?checkout=success")
  && creemCheckout.checkoutUrl === "https://creem.io/checkout/test");

const creemRaw = JSON.stringify({ id: "evt_creem_sig", eventType: "checkout.completed", object: {} });
const creemSig = createHmac("sha256", creemEnv.CREEM_WEBHOOK_SECRET).update(creemRaw).digest("hex");
check("creem signature verifies raw body only",
  verifyCreemSignature(creemRaw, creemSig, creemEnv.CREEM_WEBHOOK_SECRET)
  && !verifyCreemSignature(creemRaw, "0".repeat(64), creemEnv.CREEM_WEBHOOK_SECRET)
  && !verifyCreemSignature(`${creemRaw} `, creemSig, creemEnv.CREEM_WEBHOOK_SECRET));

const creemSubObject = (overrides = {}) => ({
  id: "sub_creem_1",
  object: "subscription",
  product: { id: "prod_lite_m", price: 4900, currency: "USD" },
  customer: { id: "cust_creem_1", email: user.email },
  status: "active",
  current_period_start_date: "2026-12-15T00:00:00.000Z",
  current_period_end_date: "2027-01-15T00:00:00.000Z",
  metadata: { order_id: creemCheckout.order.id, user_id: user.id, project_id: creemProject.id },
  ...overrides,
});
const creemCompleted = (amount) => ({
  id: `evt_creem_completed_${amount}`,
  eventType: "checkout.completed",
  created_at: 1765000000000,
  object: {
    id: "ch_test_1",
    object: "checkout",
    request_id: creemCheckout.order.id,
    order: { id: "ord_creem_1", customer: "cust_creem_1", product: "prod_lite_m", amount, currency: "USD", amount_paid: amount, status: "paid" },
    product: { id: "prod_lite_m", price: 4900, currency: "USD" },
    customer: { id: "cust_creem_1", email: user.email },
    subscription: creemSubObject(),
    metadata: { order_id: creemCheckout.order.id, user_id: user.id, project_id: creemProject.id },
    status: "completed",
  },
});
const mismatchResult = await creemBilling.handleCreemEvent(creemCompleted(100));
check("creem amount mismatch does not open the plan",
  mismatchResult.ignored === "amount-mismatch"
  && effectivePlanId(await store.getProjectById(creemProject.id)) === "trial"
  && (await store.getOrderById(creemCheckout.order.id)).status === "pending");
const creemApplied = await creemBilling.handleCreemEvent(creemCompleted(4900));
const creemAfterPay = await store.getProjectById(creemProject.id);
check("creem paid webhook opens the plan until period end",
  creemApplied.ok && creemAfterPay.plan === "lite" && creemAfterPay.billing.provider === "creem"
  && creemAfterPay.billing.currentPeriodEnd === "2027-01-15T00:00:00.000Z"
  && effectivePlanId(creemAfterPay, new Date("2026-12-20T00:00:00.000Z")) === "lite");
check("duplicate creem webhook event is ignored",
  (await creemBilling.handleCreemEvent(creemCompleted(4900))).duplicate === true);

// 续费：subscription.paid 延期并记一笔续费单，手动重发（新 event id、同 transaction）不重复记。
const renewalEvent = (id) => ({
  id,
  eventType: "subscription.paid",
  created_at: 1768000000000,
  object: creemSubObject({
    current_period_start_date: "2027-01-15T00:00:00.000Z",
    current_period_end_date: "2027-02-15T00:00:00.000Z",
    last_transaction: { id: "tran_creem_2", amount: 4900, amount_paid: 4900, currency: "USD", status: "paid", order: "ord_creem_2", subscription: "sub_creem_1", customer: null },
  }),
});
await creemBilling.handleCreemEvent(renewalEvent("evt_creem_renew_1"));
await creemBilling.handleCreemEvent(renewalEvent("evt_creem_renew_1_resent"));
const creemOrders = (await store.listOrdersByUser(user.id)).filter((order) => order.provider === "creem");
check("creem renewal extends period and records one renewal order",
  (await store.getProjectById(creemProject.id)).billing.currentPeriodEnd === "2027-02-15T00:00:00.000Z"
  && creemOrders.filter((order) => order.providerOrderId === "ord_creem_2").length === 1);

// 期末取消不立即收回；paused 暂停权益；退款只标记订单。
await creemBilling.handleCreemEvent({
  id: "evt_creem_sched_cancel", eventType: "subscription.scheduled_cancel", created_at: 1768100000000,
  object: creemSubObject({ status: "scheduled_cancel", current_period_end_date: "2027-02-15T00:00:00.000Z" }),
});
const afterSchedCancel = await store.getProjectById(creemProject.id);
check("creem scheduled cancel keeps access until period end",
  afterSchedCancel.billing.cancelAtPeriodEnd === true
  && effectivePlanId(afterSchedCancel, new Date("2027-02-01T00:00:00.000Z")) === "lite");
await creemBilling.handleCreemEvent({
  id: "evt_creem_paused", eventType: "subscription.paused", created_at: 1768200000000,
  object: creemSubObject({ status: "paused", current_period_end_date: "2027-02-15T00:00:00.000Z" }),
});
check("creem paused suspends entitlement",
  effectivePlanId(await store.getProjectById(creemProject.id), new Date("2027-02-01T00:00:00.000Z")) !== "lite");
await creemBilling.handleCreemEvent({
  id: "evt_creem_refund", eventType: "refund.created", created_at: 1768300000000,
  object: {
    id: "ref_creem_1", object: "refund", status: "succeeded", refund_amount: 4900, refund_currency: "USD",
    transaction: { id: "tran_creem_2", amount: 4900, currency: "USD", order: "ord_creem_2", subscription: "sub_creem_1" },
    subscription: creemSubObject({ status: "canceled" }),
    checkout: { id: "ch_test_1", request_id: creemCheckout.order.id, metadata: { order_id: creemCheckout.order.id } },
    order: { id: "ord_creem_2", amount: 4900, currency: "USD", status: "paid" },
    customer: { id: "cust_creem_1", email: user.email },
  },
});
check("creem refund marks the order",
  (await store.getOrderByProviderOrderId("creem", "ord_creem_2")).status === "refunded");

// 未配置 / 产品映射缺失明确 503，不建单不假装成功。
const creemOff = createBilling({ store, env: { SITE_URL: "https://example.com" } });
const creemOffResult = await creemOff.createCheckout({
  user, project: creemProject, kind: "subscription", planId: "lite", currency: "USD", period: "monthly", provider: "creem",
});
const creemNoProduct = createBilling({ store, env: { SITE_URL: "https://example.com", CREEM_API_KEY: "creem_test_dummy" } });
const creemNoProductResult = await creemNoProduct.createCheckout({
  user, project: creemProject, kind: "once", currency: "USD", provider: "creem",
});
check("creem without key or product mapping returns not-configured",
  !creemOffResult.ok && creemOffResult.status === 503 && creemOffResult.error === "payment-not-configured"
  && !creemNoProductResult.ok && creemNoProductResult.status === 503
  && creemNoProductResult.missing === "CREEM_PRODUCT_ONCE");


// --- 人民币渠道 ---
const noWechat = createBilling({ store, env: {} });
const wechatResult = await noWechat.createCheckout({
  user, project, kind: "subscription", planId: "lite", currency: "CNY", provider: "wechat",
});
check("wechat without merchant config returns not-configured",
  !wechatResult.ok && wechatResult.status === 503 && wechatResult.error === "payment-not-configured");
const fakeWechat = createBilling({
  store,
  env: {
    WECHAT_PAY_MCH_ID: "x", WECHAT_PAY_API_V3_KEY: "x",
    WECHAT_PAY_CERT_SERIAL: "x", WECHAT_PAY_PRIVATE_KEY: "x",
  },
});
const wechatSkeleton = await fakeWechat.createCheckout({
  user, project, kind: "subscription", planId: "lite", currency: "CNY", provider: "wechat",
});
check("wechat skeleton never fakes a payment",
  !wechatSkeleton.ok && wechatSkeleton.status === 501 && wechatSkeleton.error === "provider-not-implemented");

const manualProject = blankProject({ brand: "丁", ownerId: user.id, language: "zh" });
await store.saveProject(manualProject);
const manual = await billing.createCheckout({
  user, project: manualProject, kind: "subscription", planId: "lite", currency: "CNY", period: "yearly", provider: "manual",
});
check("manual cny order waits for confirmation",
  manual.ok && manual.order.status === "pending_manual" && manual.order.amountMinor === 304980
  && effectivePlanId(await store.getProjectById(manualProject.id)) === "trial");
const confirmed = await billing.confirmManualOrder(manual.order.id);
const confirmedAgain = await billing.confirmManualOrder(manual.order.id);
check("manual confirmation opens the plan once",
  confirmed.ok && !confirmedAgain.ok
  && effectivePlanId(await store.getProjectById(manualProject.id)) === "lite");


// --- 手机号验证码登录 ---
check("phone normalization and masking",
  normalizePhone("+86 138-0000-1111") === "13800001111"
  && normalizePhone("8613800001111") === "13800001111"
  && maskPhone("13800001111") === "138****1111" && maskPhone("123") === "");

check("sms unconfigured and dev code refused in production",
  smsStatus({}).configured === false
  && smsStatus({ SMS_PROVIDER: "dev", SMS_DEV_CODE_ENABLED: "1", SMS_DEV_CODE: "246810", NODE_ENV: "production" }).configured === false
  && smsStatus({ SMS_PROVIDER: "dev", SMS_DEV_CODE_ENABLED: "1", SMS_DEV_CODE: "246810", RENDER: "true" }).error === "sms-dev-code-forbidden"
  && smsStatus({ SMS_PROVIDER: "dev", SMS_DEV_CODE: "246810" }).configured === false
  && smsStatus({ SMS_PROVIDER: "dev", SMS_DEV_CODE_ENABLED: "1", SMS_DEV_CODE: "246810" }).configured === true);

const smsOff = createSmsSender({ env: {} });
const smsOffResult = await requestSmsCode(store, smsOff, { phone: "13800001111", ip: "1.1.1.1" });
check("requesting a code without sms config returns 503, never fakes sending",
  !smsOffResult.ok && smsOffResult.status === 503 && smsOffResult.error === "sms-not-configured");

const devSms = createSmsSender({ env: { SMS_PROVIDER: "dev", SMS_DEV_CODE_ENABLED: "1", SMS_DEV_CODE: "246810" } });
const t0 = new Date(); // 基准时间用当前时间，不写死日期（写死会在清理窗口外过期）
const sent1 = await requestSmsCode(store, devSms, { phone: "13800001111", ip: "1.1.1.1", now: t0 });
const codeRecord = await store.latestSmsCode("13800001111", "login");
check("dev code is stored hashed only",
  sent1.ok && codeRecord.codeHash.startsWith("scrypt$") && codeRecord.codeHash !== "246810"
  && !readFileSync(join(dir, "watch.json"), "utf8").includes('"246810"'));
const resent = await requestSmsCode(store, devSms, { phone: "13800001111", ip: "1.1.1.1", now: new Date(t0.getTime() + 30000) });
check("resend within 60 seconds is rate limited", !resent.ok && resent.status === 429);

// 试错上限：错 5 次后正确码也失效
for (let i = 0; i < 5; i += 1) {
  await loginWithPhone(store, { phone: "13800001111", code: "000000", now: new Date(t0.getTime() + 1000) });
}
const afterAttempts = await loginWithPhone(store, { phone: "13800001111", code: "246810", now: new Date(t0.getTime() + 2000) });
check("code dies after 5 wrong tries", !afterAttempts.ok && afterAttempts.error === "bad-code");

// 过期：5 分钟后正确码失效，错误提示与错码一致
await requestSmsCode(store, devSms, { phone: "13900002222", ip: "1.1.1.1", now: t0 });
const expiredCode = await loginWithPhone(store, { phone: "13900002222", code: "246810", now: new Date(t0.getTime() + 6 * 60 * 1000) });
check("expired code is refused with the generic error", !expiredCode.ok && expiredCode.error === "bad-code");

// 自动建号 + 再次登录同一账号
await requestSmsCode(store, devSms, { phone: "13700003333", ip: "1.1.1.1", now: t0 });
const phoneLogin1 = await loginWithPhone(store, { phone: "13700003333", code: "246810", now: new Date(t0.getTime() + 5000) });
await requestSmsCode(store, devSms, { phone: "13700003333", ip: "1.1.1.1", now: new Date(t0.getTime() + 61000) });
const phoneLogin2 = await loginWithPhone(store, { phone: "+8613700003333", code: "246810", now: new Date(t0.getTime() + 66000) });
check("phone login auto-creates then reuses the account",
  phoneLogin1.ok && phoneLogin1.created === true && phoneLogin1.user.email === null
  && phoneLogin2.ok && phoneLogin2.created === false && phoneLogin2.user.id === phoneLogin1.user.id
  && Boolean(phoneLogin2.token));

// 绑定与冲突：邮箱账号绑手机号；已被占用的号码不能绑到别的账号
await requestSmsCode(store, devSms, { phone: "13600004444", purpose: "bind", ip: "1.1.1.1", now: t0 });
const bound = await bindPhone(store, registered.user, { phone: "13600004444", code: "246810", now: new Date(t0.getTime() + 5000) });
const bindConflict = await bindPhone(store, phoneLogin1.user, { phone: "13600004444", code: "246810", now: new Date(t0.getTime() + 6000) });
check("binding a phone works and conflicts are refused",
  bound.ok && bound.user.phone === "13600004444"
  && (await store.getUserByPhone("13600004444")).id === registered.user.id
  && !bindConflict.ok && bindConflict.error === "phone-taken");

// 每日上限与 IP 上限（直接种记录计数）
for (let i = 0; i < 10; i += 1) {
  await store.createSmsCode({
    id: `seed-day-${i}`, phone: "13500005555", purpose: "login", codeHash: "x", attempts: 0,
    ip: "2.2.2.2", createdAt: new Date(t0.getTime() - (i + 2) * 3600000).toISOString(),
    expiresAt: t0.toISOString(), consumedAt: t0.toISOString(),
  }, t0);
}
const dailyLimited = await requestSmsCode(store, devSms, { phone: "13500005555", ip: "3.3.3.3", now: t0 });
for (let i = 0; i < 20; i += 1) {
  await store.createSmsCode({
    id: `seed-ip-${i}`, phone: `1340000${String(1000 + i)}`, purpose: "login", codeHash: "x", attempts: 0,
    ip: "9.9.9.9", createdAt: new Date(t0.getTime() - (i + 2) * 60000).toISOString(),
    expiresAt: t0.toISOString(), consumedAt: t0.toISOString(),
  }, t0);
}
const ipLimited = await requestSmsCode(store, devSms, { phone: "13300006666", ip: "9.9.9.9", now: t0 });
check("daily phone limit and hourly ip limit apply",
  !dailyLimited.ok && dailyLimited.status === 429 && !ipLimited.ok && ipLimited.status === 429);

// 阿里云 / 腾讯云签名请求（mock fetch）
let aliyunCall = null;
const aliyunSms = createSmsSender({
  env: {
    SMS_PROVIDER: "aliyun", ALIYUN_SMS_ACCESS_KEY_ID: "ak-test", ALIYUN_SMS_ACCESS_KEY_SECRET: "sk-test",
    ALIYUN_SMS_SIGN_NAME: "澄见", ALIYUN_SMS_TEMPLATE_CODE: "SMS_123",
  },
  fetchImpl: async (url, options) => {
    aliyunCall = { url, headers: options.headers };
    return { ok: true, status: 200, json: async () => ({ Code: "OK", RequestId: "req-1" }) };
  },
});
const aliyunSent = await aliyunSms.sendCode("13800001111", "123456");
check("aliyun sms request is ACS3 signed with template code param",
  aliyunSent.ok && aliyunCall.url.startsWith("https://dysmsapi.aliyuncs.com/?")
  && aliyunCall.url.includes("PhoneNumbers=13800001111")
  && decodeURIComponent(aliyunCall.url).includes('TemplateParam={"code":"123456"}')
  && aliyunCall.headers.Authorization.startsWith("ACS3-HMAC-SHA256 Credential=ak-test,")
  && aliyunCall.headers["x-acs-action"] === "SendSms");

let tencentCall = null;
const tencentSms = createSmsSender({
  env: {
    SMS_PROVIDER: "tencent", TENCENT_SMS_SECRET_ID: "sid-test", TENCENT_SMS_SECRET_KEY: "skey-test",
    TENCENT_SMS_SDK_APP_ID: "1400000000", TENCENT_SMS_SIGN_NAME: "澄见", TENCENT_SMS_TEMPLATE_ID: "1234567",
  },
  fetchImpl: async (url, options) => {
    tencentCall = { url, headers: options.headers, body: JSON.parse(options.body) };
    return { ok: true, status: 200, json: async () => ({ Response: { SendStatusSet: [{ Code: "Ok" }], RequestId: "req-2" } }) };
  },
});
const tencentSent = await tencentSms.sendCode("13800001111", "123456");
check("tencent sms request is TC3 signed with +86 number",
  tencentSent.ok && tencentCall.url === "https://sms.tencentcloudapi.com/"
  && tencentCall.body.PhoneNumberSet[0] === "+8613800001111"
  && tencentCall.body.TemplateParamSet[0] === "123456"
  && tencentCall.headers.Authorization.startsWith("TC3-HMAC-SHA256 Credential=sid-test/")
  && tencentCall.headers["X-TC-Action"] === "SendSms");


// --- 邮箱验证 / 找回密码（dev 邮件，不真发）---
check("mail unconfigured and dev mode refused in production",
  mailStatus({}).configured === false
  && mailStatus({ MAIL_PROVIDER: "dev", MAIL_DEV_ENABLED: "1", NODE_ENV: "production" }).configured === false
  && mailStatus({ MAIL_PROVIDER: "dev", MAIL_DEV_ENABLED: "1", RENDER: "true" }).error === "mail-dev-forbidden"
  && mailStatus({ MAIL_PROVIDER: "dev" }).configured === false
  && mailStatus({ MAIL_PROVIDER: "dev", MAIL_DEV_ENABLED: "1" }).configured === true
  && mailStatus({ RESEND_API_KEY: "re_test", MAIL_FROM: "澄见 <no-reply@example.com>" }).provider === "resend");

check("mail origin prefers env, refuses host fallback in production",
  mailOrigin({ APP_BASE_URL: "https://app.example.com/path", SITE_URL: "https://site.example.com" }, { headers: { host: "evil.example" } }) === "https://app.example.com"
  && mailOrigin({ SITE_URL: "https://site.example.com/" }, { headers: { host: "evil.example" } }) === "https://site.example.com"
  && mailOrigin({ NODE_ENV: "production" }, { headers: { host: "evil.example" } }) === ""
  && mailOrigin({ RENDER: "true" }, { headers: { host: "evil.example" } }) === ""
  && mailOrigin({}, { headers: { host: "127.0.0.1:4173" } }) === "http://127.0.0.1:4173"
  && mailOrigin({}, { headers: { host: "bad host/x" } }) === "");

const devMail = createMailSender({ env: { MAIL_PROVIDER: "dev", MAIL_DEV_ENABLED: "1" }, log: () => {} });
const mailOff = createMailSender({ env: {} });
const mailUser = (await registerUser(store, { email: "mail@example.com", password: "password-123" })).user;
const verifyOff = await requestEmailVerification(store, mailOff, { user: mailUser, origin: "https://example.com" });
const resetOff = await requestPasswordReset(store, mailOff, { email: "mail@example.com", origin: "https://example.com" });
check("verification and reset without mail config return 503, never fake sending",
  !verifyOff.ok && verifyOff.status === 503 && verifyOff.error === "mail-not-configured"
  && !resetOff.ok && resetOff.status === 503 && resetOff.error === "mail-not-configured"
  && !(await store.getUserById(mailUser.id)).verifyTokenHash);

const m0 = new Date(); // 同上，不写死日期
const verifySent = await requestEmailVerification(store, devMail, {
  user: mailUser, origin: "https://example.com", ip: "1.1.1.1", now: m0,
});
const verifyToken = new URL(verifySent.devLink).searchParams.get("token");
const mailUserStored = await store.getUserById(mailUser.id);
check("verify token is stored hashed only and link uses configured origin",
  verifySent.ok && verifySent.devLink.startsWith("https://example.com/verify-email?token=")
  && mailUserStored.verifyTokenHash === hashToken(verifyToken)
  && mailUserStored.verifyTokenHash !== verifyToken
  && !readFileSync(join(dir, "watch.json"), "utf8").includes(verifyToken)
  && !mailUserStored.emailVerifiedAt);
const verifyResent = await requestEmailVerification(store, devMail, {
  user: mailUserStored, origin: "https://example.com", ip: "1.1.1.1", now: new Date(m0.getTime() + 30000),
});
check("verify resend within 60 seconds is rate limited",
  !verifyResent.ok && verifyResent.status === 429 && verifyResent.error === "rate-limit");
check("verify peek does not consume the token",
  (await peekEmailVerification(store, { token: verifyToken, now: new Date(m0.getTime() + 1000) })).ok
  && (await peekEmailVerification(store, { token: verifyToken, now: new Date(m0.getTime() + 2000) })).ok
  && !(await peekEmailVerification(store, { token: "wrong-token", now: m0 })).ok);
const verified = await verifyEmailToken(store, { token: verifyToken, now: new Date(m0.getTime() + 3000) });
const verifiedAgain = await verifyEmailToken(store, { token: verifyToken, now: new Date(m0.getTime() + 4000) });
check("verify token works once and marks the email verified",
  verified.ok && Boolean(verified.user.emailVerifiedAt) && !verified.user.verifyTokenHash
  && !verifiedAgain.ok && verifiedAgain.error === "bad-token");
const verifyAfterDone = await requestEmailVerification(store, devMail, {
  user: verified.user, origin: "https://example.com", now: new Date(m0.getTime() + 120000),
});
check("resending to a verified email is refused",
  !verifyAfterDone.ok && verifyAfterDone.error === "already-verified");

// 过期：24 小时后验证链接失效
const expUser = (await registerUser(store, { email: "exp@example.com", password: "password-123" })).user;
const expSent = await requestEmailVerification(store, devMail, {
  user: expUser, origin: "https://example.com", now: m0,
});
const expToken = new URL(expSent.devLink).searchParams.get("token");
const expResult = await verifyEmailToken(store, { token: expToken, now: new Date(m0.getTime() + 25 * 3600000) });
check("expired verify token is refused", !expResult.ok && expResult.error === "bad-token");

// 每日上限：种 5 条发送记录后重发被限流（间隔已过）
for (let i = 0; i < 5; i += 1) {
  await store.createMailSend({
    id: `seed-mail-day-${i}`, email: "exp@example.com", purpose: "verify", ip: "2.2.2.2",
    createdAt: new Date(m0.getTime() - (i + 2) * 3600000).toISOString(),
  }, m0);
}
const mailDailyLimited = await requestEmailVerification(store, devMail, {
  user: await store.getUserById(expUser.id), origin: "https://example.com", ip: "3.3.3.3",
  now: new Date(m0.getTime() + 120000),
});
check("verify daily limit applies", !mailDailyLimited.ok && mailDailyLimited.status === 429);

// 纯手机号账号无邮箱：不发验证邮件
const phoneOnlyUser = await store.getUserByPhone("13700003333");
const phoneVerify = await requestEmailVerification(store, devMail, {
  user: phoneOnlyUser, origin: "https://example.com", now: m0,
});
check("phone-only account gets no verification email",
  !phoneVerify.ok && phoneVerify.error === "no-email");

// 找回密码：存在 / 不存在 / 格式不对 / 纯手机号，响应一致
const resetSent = await requestPasswordReset(store, devMail, {
  email: " Mail@Example.com ", origin: "https://example.com", ip: "1.1.1.1", now: m0,
});
const resetToken = new URL(resetSent.devLink).searchParams.get("token");
const resetUnknown = await requestPasswordReset(store, devMail, {
  email: "nobody2@example.com", origin: "https://example.com", ip: "1.1.1.1", now: m0,
});
const resetBadFormat = await requestPasswordReset(store, devMail, {
  email: "not-an-email", origin: "https://example.com", ip: "1.1.1.1", now: m0,
});
check("forgot password does not reveal whether the account exists",
  resetSent.ok === true && resetUnknown.ok === true && resetBadFormat.ok === true
  && resetSent.sent === true && resetUnknown.sent === false && resetBadFormat.sent === false
  && !resetUnknown.devLink && !resetBadFormat.devLink);
const resetStored = await store.getUserById(mailUser.id);
check("reset token is stored hashed only",
  resetStored.resetTokenHash === hashToken(resetToken)
  && !readFileSync(join(dir, "watch.json"), "utf8").includes(resetToken));
const resetResent = await requestPasswordReset(store, devMail, {
  email: "mail@example.com", origin: "https://example.com", ip: "1.1.1.1", now: new Date(m0.getTime() + 30000),
});
check("reset resend within 60 seconds sends nothing but stays generic",
  resetResent.ok === true && resetResent.sent === false && resetResent.rateLimited === true);

// 重置：弱密码不消费 token；成功后旧 session 全失效、新密码可登录、token 一次性
const sessionA = await createSession(store, mailUser.id, m0);
const sessionB = await createSession(store, mailUser.id, m0);
const weakReset = await resetPassword(store, { token: resetToken, password: "short", now: new Date(m0.getTime() + 1000) });
const resetDone = await resetPassword(store, { token: resetToken, password: "new-password-456", now: new Date(m0.getTime() + 2000) });
const resetAgain = await resetPassword(store, { token: resetToken, password: "another-password-789", now: new Date(m0.getTime() + 3000) });
check("reset works once, weak password does not consume the token",
  !weakReset.ok && weakReset.error === "bad-password"
  && resetDone.ok && !resetDone.user.resetTokenHash
  && !resetAgain.ok && resetAgain.error === "bad-token");
check("reset invalidates all existing sessions",
  (await currentUser(store, { headers: { cookie: `cj_session=${sessionA.token}` } }, new Date(m0.getTime() + 4000))) === null
  && (await currentUser(store, { headers: { cookie: `cj_session=${sessionB.token}` } }, new Date(m0.getTime() + 4000))) === null
  && !(await loginUser(store, { email: "mail@example.com", password: "password-123" })).ok
  && (await loginUser(store, { email: "mail@example.com", password: "new-password-456" })).ok);

// 重置过期：1 小时后失效
const expResetSent = await requestPasswordReset(store, devMail, {
  email: "exp@example.com", origin: "https://example.com", now: m0,
});
const expResetToken = new URL(expResetSent.devLink).searchParams.get("token");
const expReset = await resetPassword(store, {
  token: expResetToken, password: "new-password-456", now: new Date(m0.getTime() + 61 * 60000),
});
check("expired reset token is refused", !expReset.ok && expReset.error === "bad-token");

// Resend 请求形态（mock fetch）
let resendCall = null;
const resendMail = createMailSender({
  env: {
    MAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test_dummy",
    MAIL_FROM: "澄见 <no-reply@example.com>", MAIL_REPLY_TO: "support@example.com",
  },
  fetchImpl: async (url, options) => {
    resendCall = { url, headers: options.headers, body: JSON.parse(options.body) };
    return { ok: true, status: 200, json: async () => ({ id: "email_test_1" }) };
  },
});
const resendSent = await resendMail.send({
  to: "boss@example.com", subject: "验证你的澄见邮箱", text: "链接 https://example.com/verify-email?token=x",
  html: "<p>链接</p>",
});
check("resend request shape matches the official api",
  resendSent.ok && resendSent.id === "email_test_1"
  && resendCall.url === "https://api.resend.com/emails"
  && resendCall.headers.Authorization === "Bearer re_test_dummy"
  && resendCall.headers["Content-Type"] === "application/json"
  && resendCall.body.from === "澄见 <no-reply@example.com>"
  && resendCall.body.to[0] === "boss@example.com"
  && resendCall.body.subject === "验证你的澄见邮箱"
  && resendCall.body.text.includes("verify-email")
  && resendCall.body.html === "<p>链接</p>"
  && resendCall.body.reply_to === "support@example.com");
const resendFailMail = createMailSender({
  env: { MAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test_dummy", MAIL_FROM: "澄见 <no-reply@example.com>" },
  fetchImpl: async () => ({ ok: false, status: 422, json: async () => ({ name: "validation_error" }) }),
});
const resendFailed = await resendFailMail.send({ to: "boss@example.com", subject: "x", text: "y", html: "<p>y</p>" });
check("resend provider error is reported, not faked",
  !resendFailed.ok && resendFailed.status === 502 && resendFailed.error === "mail-provider-error");

// --- HTTP 集成：注册、绑定项目、堵 op=plan、人工确认鉴权 ---
const port = 44173;
const httpDir = mkdtempSync(join(tmpdir(), "cj-http-"));
const child = spawn(process.execPath, ["src/server.mjs"], {
  cwd: root,
  env: {
    ...process.env,
    PORT: String(port),
    SITE_URL: `http://127.0.0.1:${port}`,
    DATA_DIR: httpDir,
    DATABASE_URL: "",
    ADMIN_TOKEN: "test-admin",
    CREEM_API_KEY: "",
    CREEM_WEBHOOK_SECRET: "whsec_creem_dummy",
    STRIPE_SECRET_KEY: "",
    STRIPE_WEBHOOK_SECRET: webhookSecret,
    MANUAL_PAYMENT_INSTRUCTIONS: "测试转账说明",
    NODE_ENV: "development",
    SMS_PROVIDER: "dev",
    SMS_DEV_CODE_ENABLED: "1",
    SMS_DEV_CODE: "135790",
    MAIL_PROVIDER: "dev",
    MAIL_DEV_ENABLED: "1",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stdout.on("data", (chunk) => { logs += chunk; });
child.stderr.on("data", (chunk) => { logs += chunk; });
try {
  for (let i = 0; i < 50 && !logs.includes("listen"); i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const base = `http://127.0.0.1:${port}`;
  const home = await (await fetch(`${base}/`)).text();
  check("homepage links to sign in", home.includes('href="/login"'));

  const register = await fetch(`${base}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: "owner@example.com", password: "password-123" }),
  });
  const cookie = (register.headers.get("set-cookie") || "").split(";")[0];
  check("http register sets an httpOnly session cookie",
    register.status === 200 && cookie.startsWith("cj_session=")
    && (register.headers.get("set-cookie") || "").includes("HttpOnly")
    && (register.headers.get("set-cookie") || "").includes("SameSite=Lax"));

  const made = await fetch(`${base}/api/watch`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: cookie },
    body: JSON.stringify({ brand: "绑定品牌", competitors: "竞品", lang: "zh" }),
  });
  const madeJson = await made.json();
  const account = await (await fetch(`${base}/account`, { headers: { Cookie: cookie } })).text();
  check("project created while signed in is bound to the account",
    madeJson.ok === true && account.includes("绑定品牌") && account.includes("owner@example.com"));

  const planHack = await fetch(`${base}/w/${madeJson.token}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ op: "plan", plan: "premium" }),
  });
  const planHackJson = await planHack.json();
  const data = JSON.parse(readFileSync(join(httpDir, "watch.json"), "utf8"));
  const hacked = data.projects.find((item) => item.token === madeJson.token);
  check("op=plan self-upgrade is refused",
    planHack.status === 400 && planHackJson.ok === false && hacked.plan === "trial" && !hacked.billing?.currentPeriodEnd);

  const anon = await fetch(`${base}/api/watch`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ brand: "未登录品牌", lang: "zh" }),
  });
  const anonJson = await anon.json();
  check("creating a project while signed out is refused",
    anon.status === 401 && anonJson.ok === false && anonJson.error === "login-required");
  const watchHomeAnon = await (await fetch(`${base}/watch`)).text();
  check("watch home asks signed-out visitors to register first",
    watchHomeAnon.includes("建监测项目需要先注册") && watchHomeAnon.includes("/register?next=%2Fwatch")
    && !watchHomeAnon.includes("不用注册也能建"));
  // 存量 token 项目（旧规则下未绑账户的）仍可看可认领：直接往存档里塞一个。
  const legacyData = JSON.parse(readFileSync(join(httpDir, "watch.json"), "utf8"));
  const legacy = { ...legacyData.projects[0], id: "legacy-project", token: "legacy-token-123", brand: "旧项目品牌", reportName: "旧项目品牌", ownerId: null };
  legacyData.projects.push(legacy);
  writeFileSync(join(httpDir, "watch.json"), JSON.stringify(legacyData));
  const legacyPage = await fetch(`${base}/w/legacy-token-123`);
  check("legacy token project still opens", legacyPage.status === 200 && (await legacyPage.text()).includes("旧项目品牌"));
  const claim = await fetch(`${base}/api/projects/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: cookie },
    body: JSON.stringify({ token: `${base}/w/legacy-token-123` }),
  });
  check("old token project can be claimed", claim.status === 200 && (await claim.json()).ok === true);

  const manualOrder = await fetch(`${base}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: cookie },
    body: JSON.stringify({
      kind: "subscription", planId: "standard", provider: "manual", period: "monthly",
      projectId: hacked.id, amountMinor: 1,
    }),
  });
  const manualJson = await manualOrder.json();
  check("checkout amount comes from the server, not the form",
    manualOrder.status === 200 && manualJson.amountMinor === 126900 && manualJson.status === "pending_manual");

  const confirmNoToken = await fetch(`${base}/api/admin/orders/${manualJson.orderId}/confirm-manual`, { method: "POST" });
  const confirmWithToken = await fetch(`${base}/api/admin/orders/${manualJson.orderId}/confirm-manual`, {
    method: "POST",
    headers: { "x-admin-token": "test-admin" },
  });
  check("manual confirmation needs the admin token",
    confirmNoToken.status === 401 && confirmWithToken.status === 200);

  const stripeOff = await fetch(`${base}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: cookie },
    body: JSON.stringify({ kind: "subscription", planId: "lite", provider: "stripe", projectId: hacked.id }),
  });
  check("stripe without keys returns not-configured",
    stripeOff.status === 503 && (await stripeOff.json()).error === "payment-not-configured");

  const badWebhook = await fetch(`${base}/api/webhooks/stripe`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "stripe-signature": `t=${ts},v1=${"0".repeat(64)}` },
    body: rawEvent,
  });
  const nowTs = Math.floor(Date.now() / 1000);
  const goodWebhook = await fetch(`${base}/api/webhooks/stripe`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "stripe-signature": `t=${nowTs},v1=${createHmac("sha256", webhookSecret).update(`${nowTs}.${rawEvent}`).digest("hex")}` },
    body: rawEvent,
  });
  check("webhook endpoint verifies signatures", badWebhook.status === 400 && goodWebhook.status === 200);

  const creemOffHttp = await fetch(`${base}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: cookie },
    body: JSON.stringify({ kind: "subscription", planId: "lite", provider: "creem", projectId: hacked.id }),
  });
  check("creem without keys returns not-configured",
    creemOffHttp.status === 503 && (await creemOffHttp.json()).error === "payment-not-configured");
  const accountHtml = await (await fetch(`${base}/account`, { headers: { Cookie: cookie } })).text();
  check("account page defaults usd to creem and hides unconfigured stripe",
    accountHtml.includes('value="creem" selected') && !accountHtml.includes('value="stripe"'));
  const creemEventRaw = JSON.stringify({ id: "evt_http_creem", eventType: "subscription.update", created_at: 1765000000000, object: { id: "sub_unknown" } });
  const badCreemWebhook = await fetch(`${base}/api/webhooks/creem`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "creem-signature": "0".repeat(64) },
    body: creemEventRaw,
  });
  const goodCreemWebhook = await fetch(`${base}/api/webhooks/creem`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "creem-signature": createHmac("sha256", "whsec_creem_dummy").update(creemEventRaw).digest("hex"),
    },
    body: creemEventRaw,
  });
  check("creem webhook endpoint verifies signatures",
    badCreemWebhook.status === 400 && goodCreemWebhook.status === 200);

  const loginHtml = await (await fetch(`${base}/login`)).text();
  check("login page has a phone code tab", loginHtml.includes('data-auth-tab="phone"') && loginHtml.includes("/api/auth/phone/login"));
  const sendCode = await fetch(`${base}/api/auth/phone/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ phone: "13811112222", purpose: "login" }),
  });
  const phoneLogin = await fetch(`${base}/api/auth/phone/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ phone: "13811112222", code: "135790" }),
  });
  const phoneCookie = (phoneLogin.headers.get("set-cookie") || "").split(";")[0];
  const phoneMe = await (await fetch(`${base}/api/me`, { headers: { Cookie: phoneCookie } })).json();
  const phoneAccount = await (await fetch(`${base}/account`, { headers: { Cookie: phoneCookie } })).text();
  check("http phone login auto-creates an account with masked phone",
    sendCode.status === 200 && phoneLogin.status === 200 && phoneCookie.startsWith("cj_session=")
    && phoneMe.user.phoneMasked === "138****2222" && phoneAccount.includes("138****2222"));

  // 邮箱验证 HTTP 流程：注册自动发信（dev 回链接）-> 落地页不消费 -> 确认 -> 状态可见
  const mailRegister = await fetch(`${base}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: "verifyme@example.com", password: "password-123" }),
  });
  const mailRegisterJson = await mailRegister.json();
  const mailCookie = (mailRegister.headers.get("set-cookie") || "").split(";")[0];
  const verifyLink = mailRegisterJson.devVerifyLink || "";
  const accountBeforeVerify = await (await fetch(`${base}/account`, { headers: { Cookie: mailCookie } })).text();
  const resendTooSoon = await fetch(`${base}/api/auth/verify-email/resend`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: mailCookie },
    body: JSON.stringify({}),
  });
  check("http register sends verification and account shows unverified with resend limit",
    mailRegister.status === 200 && mailRegisterJson.emailVerification === "sent"
    && verifyLink.includes("/verify-email?token=")
    && accountBeforeVerify.includes("还没验证") && accountBeforeVerify.includes("/api/auth/verify-email/resend")
    && resendTooSoon.status === 429);
  const verifyLanding = await (await fetch(verifyLink)).text();
  const verifyTokenHttp = new URL(verifyLink).searchParams.get("token");
  const verifyConfirm = await fetch(`${base}/api/auth/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ token: verifyTokenHttp }),
  });
  const verifyConfirmAgain = await fetch(`${base}/api/auth/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ token: verifyTokenHttp }),
  });
  const accountAfterVerify = await (await fetch(`${base}/account`, { headers: { Cookie: mailCookie } })).text();
  const enVerifyLanding = await fetch(`${base}/en/verify-email?token=wrong`);
  check("http verify landing confirms once and account shows verified",
    verifyLanding.includes("确认验证") && verifyConfirm.status === 200
    && verifyConfirmAgain.status === 400
    && accountAfterVerify.includes("已验证") && !accountAfterVerify.includes("还没验证")
    && enVerifyLanding.status === 400 && (await enVerifyLanding.text()).includes("wrong or expired"));

  // 找回密码 HTTP：存在/不存在响应一致，dev 链接只在服务端控制台
  const forgotPage = await (await fetch(`${base}/forgot-password`)).text();
  const forgotKnown = await fetch(`${base}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: "verifyme@example.com" }),
  });
  const forgotKnownBody = await forgotKnown.text();
  const forgotUnknown = await fetch(`${base}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: "ghost@example.com" }),
  });
  const forgotUnknownBody = await forgotUnknown.text();
  await new Promise((resolve) => setTimeout(resolve, 200));
  const resetMatches = [...logs.matchAll(/\/reset-password\?token=([A-Za-z0-9_-]+)/g)];
  const resetTokenHttp = resetMatches.at(-1)?.[1] || "";
  check("http forgot password is generic and login page links to it",
    forgotPage.includes("找回密码") && loginHtml.includes('href="/forgot-password"')
    && forgotKnown.status === 200 && forgotUnknown.status === 200
    && forgotKnownBody === forgotUnknownBody && !forgotKnownBody.includes("token")
    && Boolean(resetTokenHttp));
  const resetPage = await (await fetch(`${base}/reset-password?token=${resetTokenHttp}`)).text();
  const resetSubmit = await fetch(`${base}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ token: resetTokenHttp, password: "reset-password-999", passwordConfirm: "reset-password-999" }),
  });
  const meAfterReset = await fetch(`${base}/api/me`, { headers: { Cookie: mailCookie } });
  const loginNewPassword = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: "verifyme@example.com", password: "reset-password-999" }),
  });
  const enForgotPage = await (await fetch(`${base}/en/forgot-password`)).text();
  check("http reset sets a new password and kills the old session",
    resetPage.includes("设置新密码") && resetSubmit.status === 200
    && meAfterReset.status === 401 && loginNewPassword.status === 200
    && enForgotPage.includes("Reset your password"));
} finally {
  if (child.exitCode === null) {
    child.kill("SIGTERM");
    await new Promise((resolve) => child.on("exit", resolve));
  }
}

// --- 按次抵扣（7 天内订阅抵首期）---
{
  const dir2 = mkdtempSync(join(tmpdir(), "cj-credit-"));
  const store2 = createFileStore(join(dir2, "watch.json"));
  const u2 = (await registerUser(store2, { email: "credit@example.com", password: "password-123" })).user;
  const proj2 = blankProject({ brand: "抵扣测试", ownerId: u2.id, language: "zh" });
  await store2.saveProject(proj2);
  const seedOnce = async (currency, amountMinor, daysAgo) => {
    const paidAt = new Date(Date.now() - daysAgo * 24 * 3600 * 1000).toISOString();
    const o = { id: `once-${currency}-${daysAgo}-${Math.random()}`, userId: u2.id, projectId: null, kind: "once", planId: "once",
      currency, period: "once", amountMinor, provider: currency === "CNY" ? "manual" : "creem", status: "paid",
      idempotencyKey: `k-${Math.random()}`, createdAt: paidAt, paidAt, appliedAt: paidAt };
    await store2.createOrder(o); return o;
  };
  const billing2 = createBilling({ store: store2, env: { SITE_URL: "https://example.com", ADMIN_TOKEN: "x" } });
  // 过期（8 天）不抵
  await seedOnce("CNY", 98000, 8);
  const expiredCredit = await billing2.createCheckout({ user: u2, project: proj2, planId: "standard", currency: "CNY", period: "monthly", provider: "manual" });
  check("once credit expired after 7 days", expiredCredit.ok && expiredCredit.order.discountMinor === 0 && expiredCredit.order.amountMinor === 126900);
  // 7 天内抵扣（人民币人工通道）
  const onceCny = await seedOnce("CNY", 98000, 2);
  const credited = await billing2.createCheckout({ user: u2, project: proj2, planId: "standard", currency: "CNY", period: "monthly", provider: "manual" });
  check("once credit applies within 7 days (manual CNY)",
    credited.ok && credited.order.discountMinor === 98000 && credited.order.amountMinor === 28900
    && credited.order.listPriceMinor === 126900 && credited.order.discountSourceOrderId === onceCny.id
    && credited.instructions.includes("已抵扣"));
  await billing2.confirmManualOrder(credited.order.id);
  const sourceAfter = await store2.getOrderById(onceCny.id);
  check("once credit source marked used after payment", sourceAfter.discountUsedByOrderId === credited.order.id);
  // 重复使用不抵
  const again = await billing2.createCheckout({ user: u2, project: proj2, planId: "standard", currency: "CNY", period: "monthly", provider: "manual" });
  check("once credit cannot be reused", again.ok && again.order.discountMinor === 0);
  // 封顶：抵扣不超过首期价（Lite ¥299 < ¥980）
  const u3 = (await registerUser(store2, { email: "cap@example.com", password: "password-123" })).user;
  const proj3 = blankProject({ brand: "封顶", ownerId: u3.id, language: "zh" });
  await store2.saveProject(proj3);
  const paidAt = new Date().toISOString();
  await store2.createOrder({ id: "once-cap", userId: u3.id, kind: "once", planId: "once", currency: "CNY", period: "once",
    amountMinor: 98000, provider: "manual", status: "paid", idempotencyKey: "k-cap", createdAt: paidAt, paidAt, appliedAt: paidAt });
  const capped = await billing2.createCheckout({ user: u3, project: proj3, planId: "lite", currency: "CNY", period: "monthly", provider: "manual" });
  check("once credit capped at first period price", capped.ok && capped.order.discountMinor === 29900 && capped.order.amountMinor === 0);
  // 跨币种不抵：CNY 按次不能抵 USD 订阅
  const cross = onceCreditFor(await store2.listOrdersByUser(u3.id), { currency: "USD", listPriceMinor: 4900, at: new Date() });
  check("once credit does not cross currencies", cross === null);
  // Creem：一次性折扣码 + checkout discount_code
  const u4 = (await registerUser(store2, { email: "creem-credit@example.com", password: "password-123" })).user;
  const proj4 = blankProject({ brand: "Creem抵扣", ownerId: u4.id, language: "en" });
  await store2.saveProject(proj4);
  await store2.createOrder({ id: "once-usd", userId: u4.id, kind: "once", planId: "once", currency: "USD", period: "once",
    amountMinor: 13900, provider: "creem", status: "paid", idempotencyKey: "k-usd", createdAt: paidAt, paidAt, appliedAt: paidAt });
  const creemCalls = [];
  const billingCreem = createBilling({ store: store2,
    env: { SITE_URL: "https://example.com", CREEM_API_KEY: "creem_test_x", CREEM_PRODUCT_STANDARD_MONTHLY: "prod_std_m" },
    fetchImpl: async (url, options) => { creemCalls.push({ url: String(url), body: JSON.parse(options.body) });
      return String(url).endsWith("/discounts")
        ? { ok: true, status: 200, json: async () => ({ id: "disc_1", code: creemCalls.at(-1).body.code }) }
        : { ok: true, status: 200, json: async () => ({ id: "chk_1", checkout_url: "https://creem.io/checkout/test" }) }; } });
  const creemCredit = await billingCreem.createCheckout({ user: u4, project: proj4, planId: "standard", currency: "USD", period: "monthly", provider: "creem" });
  check("creem once credit creates one-time discount code",
    creemCredit.ok && creemCredit.order.discountMinor === 13900 && creemCredit.order.amountMinor === 5000
    && creemCalls[0].url.endsWith("/discounts") && creemCalls[0].body.amount === 13900
    && creemCalls[0].body.duration === "once" && creemCalls[0].body.max_redemptions === 1
    && creemCalls[1].body.discount_code === creemCalls[0].body.code);
  // Stripe：duration=once coupon，price_data 仍全价
  const u5 = (await registerUser(store2, { email: "stripe-credit@example.com", password: "password-123" })).user;
  const proj5 = blankProject({ brand: "Stripe抵扣", ownerId: u5.id, language: "en" });
  await store2.saveProject(proj5);
  await store2.createOrder({ id: "once-usd-5", userId: u5.id, kind: "once", planId: "once", currency: "USD", period: "once",
    amountMinor: 13900, provider: "stripe", status: "paid", idempotencyKey: "k-usd5", createdAt: paidAt, paidAt, appliedAt: paidAt });
  const stripeCalls = [];
  const billingStripe = createBilling({ store: store2,
    env: { SITE_URL: "https://example.com", STRIPE_SECRET_KEY: "sk_test_x" },
    fetchImpl: async (url, options) => { stripeCalls.push({ url: String(url), body: String(options.body) });
      return String(url).endsWith("/coupons")
        ? { ok: true, status: 200, json: async () => ({ id: "coupon_1" }) }
        : { ok: true, status: 200, json: async () => ({ id: "cs_1", url: "https://checkout.stripe.com/test" }) }; } });
  const stripeCredit = await billingStripe.createCheckout({ user: u5, project: proj5, planId: "lite", currency: "USD", period: "monthly", provider: "stripe" });
  check("stripe once credit uses once coupon at full list price",
    stripeCredit.ok && stripeCredit.order.discountMinor === 4900 && stripeCredit.order.amountMinor === 0
    && stripeCalls[0].url.endsWith("/coupons") && stripeCalls[0].body.includes("duration=once")
    && stripeCalls[0].body.includes("amount_off=4900")
    && stripeCalls[1].body.includes("unit_amount%5D=4900")
    && stripeCalls[1].body.includes("discounts%5B0%5D%5Bcoupon%5D=coupon_1"));
}


if (failures.length) {
  console.log(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nall account/payment checks passed");
