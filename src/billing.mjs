import { createHmac, timingSafeEqual } from "node:crypto";
import { BILLING, ONCE, PLANS, planById } from "./plans.mjs";
import { newId } from "./store.mjs";

/**
 * 收款：人民币 + 美元双币种，金额一律以 plans.mjs 为准，不信任前端。
 *
 * 美元默认走 Creem（MoR，个人可开户、由 Creem 作为销售方收款并处理海外税务）：
 *   - 产品必须预先在 Creem dashboard 创建，价格在 dashboard 配置，
 *     必须与 plans.mjs 一致（对照表见 README / .env.example）；
 *   - CREEM_API_KEY（creem_test_ 前缀走 test-api.creem.io，否则 api.creem.io，
 *     CREEM_API_BASE 可覆盖）+ CREEM_PRODUCT_<档位>_<MONTHLY|YEARLY> / CREEM_PRODUCT_ONCE
 *     产品 ID 映射 + CREEM_WEBHOOK_SECRET 配置后真接通；
 *   - POST /v1/checkouts 建结账（request_id = 本地订单 id，metadata 带
 *     order/user/project），webhook POST /api/webhooks/creem 用
 *     creem-signature（HMAC-SHA256 原始 body）验签 + 事件幂等 +
 *     金额/币种/product 复核后才开通权益；success_url 跳转本身不开通。
 *   - 官方文档：https://docs.creem.io/features/checkout/checkout-api
 *     https://docs.creem.io/code/webhooks
 *     https://docs.creem.io/api-reference/introduction
 *
 * 美元可选渠道 Stripe Checkout（有海外主体时用，fetch 调 API，无 SDK 依赖）：
 *   - STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET 配置后真接通；
 *   - 价格默认用 price_data 动态金额，也可为每档配 STRIPE_PRICE_<档位>_<MONTHLY|YEARLY>
 *     的 Price ID（配了就用 Price ID，没配就用动态金额）；
 *   - webhook 地址 POST /api/webhooks/stripe，验签 + 事件幂等后才开通权益。
 *
 * 人民币微信支付 / 支付宝：目前是 provider 骨架。下单与回调入口都在，
 * 但没有商户资质时明确返回「未配置」，配了 env 也只返回「待接入」，
 * 绝不伪造支付成功。TODO: 拿到商户号后按各家文档补下单签名与回调验签：
 *   - 微信支付 APIv3：WECHAT_PAY_MCH_ID / WECHAT_PAY_API_V3_KEY /
 *     WECHAT_PAY_CERT_SERIAL / WECHAT_PAY_PRIVATE_KEY（商户私钥，建议走密钥管理）；
 *   - 支付宝：ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY。
 * 在那之前人民币可走对公转账：订单进入 pending_manual，管理员核对到账后
 * 用 ADMIN_TOKEN 调确认接口开通（无口令不开通）。
 */

export const PROVIDERS = ["creem", "stripe", "wechat", "alipay", "manual"];

export function providerCurrency(provider) {
  if (provider === "creem" || provider === "stripe") return "USD";
  if (provider === "wechat" || provider === "alipay" || provider === "manual") return "CNY";
  return "";
}

/** Creem 产品 ID 映射 env 名：四档月/年付 + 按次，共 9 个产品。 */
export function creemProductEnv({ kind = "subscription", planId, period = "monthly" } = {}) {
  if (kind === "once") return "CREEM_PRODUCT_ONCE";
  return `CREEM_PRODUCT_${String(planId || "").toUpperCase()}_${period === "yearly" ? "YEARLY" : "MONTHLY"}`;
}

export function creemProductId(env, selection) {
  return String(env?.[creemProductEnv(selection)] || "").trim();
}

/** test key（creem_test_ 前缀）走 test API；CREEM_API_BASE 可覆盖（带不带 /v1 都行）。 */
export function creemApiBase(env = process.env) {
  const override = String(env.CREEM_API_BASE || "").trim().replace(/\/+$/, "");
  if (override) return override.endsWith("/v1") ? override : `${override}/v1`;
  const key = String(env.CREEM_API_KEY || "").trim();
  return key.startsWith("creem_test_") ? "https://test-api.creem.io/v1" : "https://api.creem.io/v1";
}

export function providerConfigured(provider, env = process.env) {
  if (provider === "creem") return Boolean(String(env.CREEM_API_KEY || "").trim());
  if (provider === "stripe") return Boolean(String(env.STRIPE_SECRET_KEY || "").trim());
  if (provider === "wechat") {
    return Boolean(
      String(env.WECHAT_PAY_MCH_ID || "").trim()
      && String(env.WECHAT_PAY_API_V3_KEY || "").trim()
      && String(env.WECHAT_PAY_CERT_SERIAL || "").trim()
      && String(env.WECHAT_PAY_PRIVATE_KEY || "").trim(),
    );
  }
  if (provider === "alipay") {
    return Boolean(
      String(env.ALIPAY_APP_ID || "").trim()
      && String(env.ALIPAY_PRIVATE_KEY || "").trim()
      && String(env.ALIPAY_PUBLIC_KEY || "").trim(),
    );
  }
  if (provider === "manual") return true;
  return false;
}

export function paymentStatus(env = process.env) {
  return Object.fromEntries(PROVIDERS.map((provider) => [provider, {
    currency: providerCurrency(provider),
    configured: providerConfigured(provider, env),
    // creem/stripe 真接通（creem 还需对应产品 ID 映射，缺了结账时明确 503）；
    // wechat/alipay 是骨架；manual 是对公转账人工确认。
    live: provider === "creem" || provider === "stripe" || provider === "manual",
  }]));
}

/**
 * 服务端定价。返回最小货币单位整数（USD 分 / CNY 分）。
 * kind: subscription（四档，monthly|yearly）| once（按次诊断）| credits（加购额度）。
 * 加购额度在 plans.mjs 里只有数量、没有价格，定价前不开放下单。
 */
export function priceFor({ kind = "subscription", planId, currency = "CNY", period = "monthly" } = {}) {
  const cur = String(currency || "").toUpperCase();
  if (cur !== "CNY" && cur !== "USD") return { ok: false, error: "bad-currency" };
  if (kind === "once") {
    const major = cur === "CNY" ? ONCE.priceCny : ONCE.priceUsd;
    return { ok: true, kind, planId: ONCE.id, currency: cur, period: "once", amountMinor: major * 100 };
  }
  const plan = PLANS.find((item) => item.id === planId);
  if (!plan) return { ok: false, error: "bad-plan" };
  if (kind === "credits") return { ok: false, error: "credits-not-priced" };
  if (kind !== "subscription") return { ok: false, error: "bad-kind" };
  if (period !== "monthly" && period !== "yearly") return { ok: false, error: "bad-period" };
  const monthlyMinor = (cur === "CNY" ? plan.priceCny : plan.priceUsd) * 100;
  const amountMinor = period === "yearly"
    ? Math.round(monthlyMinor * 12 * (1 - BILLING.annualOff))
    : monthlyMinor;
  return { ok: true, kind, planId: plan.id, currency: cur, period, amountMinor };
}

export function periodEndFrom(start, period) {
  const end = new Date(start);
  if (period === "yearly") end.setUTCFullYear(end.getUTCFullYear() + 1);
  else end.setUTCMonth(end.getUTCMonth() + 1);
  return end;
}

export function formatAmount(amountMinor, currency) {
  const major = (Number(amountMinor) || 0) / 100;
  const text = Number.isInteger(major) ? String(major) : major.toFixed(2);
  return currency === "USD" ? `$${text}` : `¥${text}`;
}

function siteOrigin(env) {
  const raw = String(env.SITE_URL || "").trim();
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
  } catch { /* fall through */ }
  return "";
}

export const ONCE_CREDIT_DAYS = 7;

/**
 * 按次抵扣资格：已付款按次订单在付款后 7 天内、同币种、未被抵扣过，
 * 可抵订阅首期（抵扣不超过首期价）。纯函数便于测试。
 */
export function onceCreditFor(orders, { currency, listPriceMinor, at = new Date() } = {}) {
  const usedSourceIds = new Set((orders || [])
    .filter((o) => o.discountSourceOrderId && ["pending", "pending_manual", "paid"].includes(o.status))
    .map((o) => o.discountSourceOrderId));
  const candidates = (orders || []).filter((o) => o.kind === "once"
    && o.status === "paid" && o.appliedAt && !o.refundedAt && !o.disputedAt
    && o.currency === currency && !usedSourceIds.has(o.id) && !o.discountUsedByOrderId
    && Number.isFinite(Date.parse(o.paidAt || ""))
    && at.getTime() - Date.parse(o.paidAt) >= 0
    && at.getTime() - Date.parse(o.paidAt) <= ONCE_CREDIT_DAYS * 24 * 60 * 60 * 1000)
    .sort((a, b) => Date.parse(b.paidAt) - Date.parse(a.paidAt));
  const source = candidates[0];
  if (!source) return null;
  const discountMinor = Math.min(source.amountMinor, listPriceMinor);
  return discountMinor > 0 ? { sourceOrderId: source.id, discountMinor } : null;
}

export function createBilling({ store, env = process.env, fetchImpl = fetch, now = () => new Date() } = {}) {
  async function applyPaidOrder(order, { providerOrderId = "", providerCheckoutId = "", providerSubscriptionId = "", providerCustomerId = "", currentPeriodEnd = null } = {}) {
    // 已开通过的订单永不重复开通（退款后重放旧回调也不能把权益加回来）。
    if (order.appliedAt) return { order, applied: false };
    const at = now();
    order.status = "paid";
    order.paidAt = order.paidAt || at.toISOString();
    if (order.discountSourceOrderId) {
      const source = await store.getOrderById(order.discountSourceOrderId);
      if (source && !source.discountUsedByOrderId) {
        source.discountUsedByOrderId = order.id;
        source.discountUsedAt = at.toISOString();
        await store.saveOrder(source);
      }
    }
    if (providerOrderId) order.providerOrderId = providerOrderId;
    if (providerCheckoutId) order.providerCheckoutId = providerCheckoutId;
    if (providerSubscriptionId) order.providerSubscriptionId = providerSubscriptionId;
    await store.saveOrder(order);

    if (order.kind === "once") {
      const user = await store.getUserById(order.userId);
      if (user) {
        user.onceDiagnosesAvailable = (Number(user.onceDiagnosesAvailable) || 0) + 1;
        await store.saveUser(user);
      }
      order.appliedAt = at.toISOString();
      await store.saveOrder(order);
      return { order, applied: true };
    }

    const project = order.projectId ? await store.getProjectById(order.projectId) : null;
    if (!project) {
      order.appliedAt = at.toISOString();
      await store.saveOrder(order);
      return { order, applied: true };
    }

    if (order.kind === "credits") {
      const plan = planById(order.planId);
      project.extraCredits = (Number(project.extraCredits) || 0) + (Number(order.credits) || plan.extraCredits || 0);
      await store.saveProject(project);
      order.appliedAt = at.toISOString();
      await store.saveOrder(order);
      return { order, applied: true };
    }

    const end = currentPeriodEnd
      ? new Date(currentPeriodEnd)
      : periodEndFrom(at, order.period);
    let subscription = providerSubscriptionId
      ? await store.getSubscriptionByProviderId(order.provider, providerSubscriptionId)
      : null;
    if (!subscription && order.subscriptionId) subscription = await store.getSubscriptionById(order.subscriptionId);
    subscription = {
      ...(subscription || {}),
      id: subscription?.id || newId(),
      userId: order.userId,
      projectId: project.id,
      planId: order.planId,
      provider: order.provider,
      currency: order.currency,
      period: order.period,
      status: "active",
      currentPeriodEnd: end.toISOString(),
      providerSubscriptionId: providerSubscriptionId || subscription?.providerSubscriptionId || null,
      providerCustomerId: providerCustomerId || subscription?.providerCustomerId || null,
      orderId: order.id,
      createdAt: subscription?.createdAt || at.toISOString(),
      updatedAt: at.toISOString(),
    };
    await store.saveSubscription(subscription);
    order.subscriptionId = subscription.id;
    await store.saveOrder(order);

    project.plan = order.planId;
    project.ownerId = project.ownerId || order.userId;
    project.billing = {
      status: "active",
      provider: order.provider,
      currency: order.currency,
      period: order.period,
      currentPeriodEnd: end.toISOString(),
      subscriptionId: subscription.id,
      orderId: order.id,
    };
    if (!planById(order.planId).frequencies.includes(project.frequency)) project.frequency = "daily";
    await store.saveProject(project);
    order.appliedAt = at.toISOString();
    await store.saveOrder(order);
    return { order, applied: true, subscription };
  }

  async function createCheckout({ user, project = null, kind = "subscription", planId, currency, period = "monthly", provider, idempotencyKey = "" }) {
    const priced = priceFor({ kind, planId, currency, period });
    if (!priced.ok) return { ok: false, status: 400, error: priced.error };
    // 美元默认 Creem（MoR）；Stripe 是配了密钥才用的可选渠道。
    const channel = String(provider || (priced.currency === "USD" ? "creem" : "manual")).toLowerCase();
    if (!PROVIDERS.includes(channel)) return { ok: false, status: 400, error: "bad-provider" };
    if (providerCurrency(channel) !== priced.currency) return { ok: false, status: 400, error: "provider-currency-mismatch" };
    if (kind !== "once" && !project) return { ok: false, status: 400, error: "project-required" };
    if (project && project.ownerId && project.ownerId !== user.id) return { ok: false, status: 403, error: "not-your-project" };
    if (!providerConfigured(channel, env)) {
      return { ok: false, status: 503, error: "payment-not-configured", provider: channel };
    }
    // Creem 产品必须预先在 dashboard 创建并把 ID 填进 env；没映射就不建单、不假装能付。
    const creemProduct = channel === "creem" ? creemProductId(env, priced) : "";
    if (channel === "creem" && !creemProduct) {
      return { ok: false, status: 503, error: "payment-not-configured", provider: channel, missing: creemProductEnv(priced) };
    }
    if (channel === "wechat" || channel === "alipay") {
      // 骨架：资质与签名接入前不下单、不开通。
      return { ok: false, status: 501, error: "provider-not-implemented", provider: channel };
    }

    const at = now();
    // 按次抵扣：订阅首期抵扣 7 天内同币种已付按次金额（一次性）。
    const credit = kind === "subscription"
      ? onceCreditFor(await store.listOrdersByUser(user.id), { currency: priced.currency, listPriceMinor: priced.amountMinor, at })
      : null;
    const discountMinor = credit?.discountMinor || 0;
    const order = {
      id: newId(),
      userId: user.id,
      projectId: project?.id || null,
      kind: priced.kind,
      planId: priced.planId,
      currency: priced.currency,
      period: priced.period,
      listPriceMinor: priced.amountMinor,
      discountMinor,
      discountSourceOrderId: credit?.sourceOrderId || null,
      amountMinor: priced.amountMinor - discountMinor,
      provider: channel,
      status: channel === "manual" ? "pending_manual" : "pending",
      providerOrderId: null,
      providerCheckoutId: null,
      providerProductId: creemProduct || null,
      providerSubscriptionId: null,
      subscriptionId: null,
      idempotencyKey: String(idempotencyKey || "").trim().slice(0, 120) || `order-${newId()}`,
      checkoutUrl: null,
      createdAt: at.toISOString(),
      paidAt: null,
      appliedAt: null,
    };
    const { order: saved, created } = await store.createOrder(order);
    if (!created) {
      if (saved.userId !== user.id) return { ok: false, status: 409, error: "idempotency-conflict" };
      return { ok: true, order: saved, checkoutUrl: saved.checkoutUrl || null, reused: true };
    }

    if (channel === "manual") {
      return {
        ok: true,
        order: saved,
        checkoutUrl: null,
        instructions: (String(env.MANUAL_PAYMENT_INSTRUCTIONS || "").trim()
          || "对公转账信息待配置：请先联系我们确认收款账户，转账时备注订单号。到账核对后开通。")
          + (discountMinor ? ` 本单已抵扣按次诊断 ${formatAmount(discountMinor, priced.currency)}，实付 ${formatAmount(saved.amountMinor, priced.currency)}。` : ""),
      };
    }

    const origin = siteOrigin(env);
    if (!origin) {
      saved.status = "failed";
      await store.saveOrder(saved);
      return { ok: false, status: 503, error: "site-url-not-configured", provider: channel };
    }

    if (channel === "creem") {
      // 按次抵扣走 Creem 一次性固定金额折扣码（duration=once，只抵首期，
      // max_redemptions=1）；产品价在 dashboard 不变，续费按全价。
      let discountCode = "";
      if (discountMinor > 0) {
        discountCode = `ONCE-${saved.id.replace(/-/g, "").slice(0, 16).toUpperCase()}`;
        try {
          const dRes = await fetchImpl(`${creemApiBase(env)}/discounts`, {
            method: "POST",
            headers: { "x-api-key": String(env.CREEM_API_KEY || "").trim(), "Content-Type": "application/json" },
            body: JSON.stringify({
              name: "One-time diagnosis credit",
              code: discountCode,
              type: "fixed",
              amount: discountMinor,
              currency: "USD",
              duration: "once",
              max_redemptions: 1,
              applies_to_products: [creemProduct],
              expiry_date: new Date(at.getTime() + 24 * 60 * 60 * 1000).toISOString(),
            }),
          });
          if (!dRes.ok) throw new Error("discount-create-failed");
          saved.providerDiscountCode = discountCode;
          await store.saveOrder(saved);
        } catch {
          saved.status = "failed";
          await store.saveOrder(saved);
          return { ok: false, status: 502, error: "discount-create-failed", provider: channel };
        }
      }
      // Creem Checkout：POST /v1/checkouts，x-api-key 鉴权，返回 checkout_url。
      // 价格在 dashboard 的产品上，本地只选产品；webhook 再按 plans.mjs 复核金额。
      let response;
      try {
        response = await fetchImpl(`${creemApiBase(env)}/checkouts`, {
          method: "POST",
          headers: {
            "x-api-key": String(env.CREEM_API_KEY || "").trim(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            product_id: creemProduct,
            ...(discountCode ? { discount_code: discountCode } : {}),
            request_id: saved.id,
            success_url: `${origin}/account?checkout=success&order=${saved.id}`,
            ...(user.email ? { customer: { email: user.email } } : {}),
            metadata: {
              order_id: saved.id,
              user_id: user.id,
              project_id: saved.projectId || "",
              plan_id: saved.planId,
              kind: saved.kind,
              period: saved.period,
              discount_minor: String(discountMinor),
            },
          }),
        });
      } catch {
        saved.status = "failed";
        await store.saveOrder(saved);
        return { ok: false, status: 502, error: "provider-unreachable", provider: channel };
      }
      const data = await response.json().catch(() => null);
      const checkoutUrl = data?.checkout_url || data?.url || "";
      if (!response.ok || !checkoutUrl) {
        saved.status = "failed";
        await store.saveOrder(saved);
        return { ok: false, status: 502, error: "provider-error", provider: channel };
      }
      saved.providerCheckoutId = data.id || null;
      saved.checkoutUrl = checkoutUrl;
      await store.saveOrder(saved);
      return { ok: true, order: saved, checkoutUrl };
    }

    // Stripe Checkout Sessions（可选渠道）
    // 按次抵扣用 duration=once 的 coupon，只抵首期、续费全价（不能改 price_data，
    // 否则续费也变折扣价）。
    let stripeCouponId = "";
    if (discountMinor > 0) {
      try {
        const cParams = new URLSearchParams({
          amount_off: String(discountMinor), currency: "usd", duration: "once",
          name: "One-time diagnosis credit",
        });
        const cRes = await fetchImpl("https://api.stripe.com/v1/coupons", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${String(env.STRIPE_SECRET_KEY).trim()}`,
            "Content-Type": "application/x-www-form-urlencoded",
            "Idempotency-Key": `coupon-${saved.id}`,
          },
          body: cParams.toString(),
        });
        const cData = await cRes.json().catch(() => null);
        if (!cRes.ok || !cData?.id) throw new Error("coupon-create-failed");
        stripeCouponId = cData.id;
        saved.providerDiscountCode = stripeCouponId;
        await store.saveOrder(saved);
      } catch {
        saved.status = "failed";
        await store.saveOrder(saved);
        return { ok: false, status: 502, error: "discount-create-failed", provider: channel };
      }
    }
    const params = new URLSearchParams();
    params.set("mode", kind === "subscription" ? "subscription" : "payment");
    params.set("success_url", `${origin}/account?checkout=success&order=${saved.id}`);
    params.set("cancel_url", `${origin}/account?checkout=cancel&order=${saved.id}`);
    params.set("client_reference_id", saved.id);
    if (user.email) params.set("customer_email", user.email);
    for (const [key, value] of Object.entries({
      order_id: saved.id,
      user_id: user.id,
      project_id: saved.projectId || "",
      plan_id: saved.planId,
      kind: saved.kind,
      period: saved.period,
    })) {
      params.set(`metadata[${key}]`, value);
      if (kind === "subscription") params.set(`subscription_data[metadata][${key}]`, value);
    }
    const priceEnv = `STRIPE_PRICE_${String(saved.planId).toUpperCase()}_${saved.period === "yearly" ? "YEARLY" : "MONTHLY"}`;
    const priceId = kind === "subscription" ? String(env[priceEnv] || "").trim() : "";
    if (priceId) {
      params.set("line_items[0][price]", priceId);
    } else {
      params.set("line_items[0][price_data][currency]", "usd");
      params.set("line_items[0][price_data][unit_amount]", String(saved.listPriceMinor ?? saved.amountMinor));
      const planName = kind === "once" ? ONCE.name.en : planById(saved.planId).name.en;
      params.set("line_items[0][price_data][product_data][name]", `Chengjian ${planName}`);
      if (kind === "subscription") {
        params.set("line_items[0][price_data][recurring][interval]", saved.period === "yearly" ? "year" : "month");
      }
    }
    params.set("line_items[0][quantity]", "1");
    if (stripeCouponId) params.set("discounts[0][coupon]", stripeCouponId);

    let response;
    try {
      response = await fetchImpl("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${String(env.STRIPE_SECRET_KEY).trim()}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "Idempotency-Key": saved.id,
        },
        body: params.toString(),
      });
    } catch {
      saved.status = "failed";
      await store.saveOrder(saved);
      return { ok: false, status: 502, error: "provider-unreachable", provider: channel };
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.url) {
      saved.status = "failed";
      await store.saveOrder(saved);
      return { ok: false, status: 502, error: "provider-error", provider: channel };
    }
    saved.providerOrderId = data.id || null;
    saved.checkoutUrl = data.url;
    await store.saveOrder(saved);
    return { ok: true, order: saved, checkoutUrl: data.url };
  }

  async function handleStripeEvent(event) {
    const type = String(event?.type || "");
    const object = event?.data?.object || {};
    const eventId = String(event?.id || "");
    const first = await store.recordWebhookEvent("stripe", eventId, { type });
    if (!first) return { ok: true, duplicate: true };
    try {
      return await processStripeEvent(type, object);
    } catch (err) {
      // 处理失败就撤销事件记录，让 Stripe 重试时能重新处理，而不是被当成重复事件吞掉。
      await store.deleteWebhookEvent("stripe", eventId).catch(() => {});
      throw err;
    }
  }

  async function processStripeEvent(type, object) {

    if (type === "checkout.session.completed") {
      const orderId = object.metadata?.order_id || object.client_reference_id || "";
      const order = orderId ? await store.getOrderById(orderId) : await store.getOrderByProviderOrderId("stripe", object.id);
      if (!order) return { ok: true, ignored: "unknown-order" };
      const paid = object.payment_status === "paid" || object.mode === "subscription";
      if (!paid) return { ok: true, ignored: "not-paid" };
      // 金额与币种以订单为准复核，回调金额不一致不开通。
      if (Number.isFinite(object.amount_total) && object.amount_total !== order.amountMinor) {
        return { ok: true, ignored: "amount-mismatch" };
      }
      await applyPaidOrder(order, {
        providerOrderId: object.id || "",
        providerSubscriptionId: typeof object.subscription === "string" ? object.subscription : "",
        providerCustomerId: typeof object.customer === "string" ? object.customer : "",
      });
      return { ok: true };
    }

    if (type === "checkout.session.expired") {
      const order = await store.getOrderByProviderOrderId("stripe", object.id);
      if (order && order.status === "pending") {
        order.status = "expired";
        await store.saveOrder(order);
      }
      return { ok: true };
    }

    if (type === "invoice.paid") {
      const subscriptionId = typeof object.subscription === "string" ? object.subscription : "";
      const subscription = subscriptionId
        ? await store.getSubscriptionByProviderId("stripe", subscriptionId)
        : null;
      if (!subscription) return { ok: true, ignored: "unknown-subscription" };
      const lineEnd = object.lines?.data?.[0]?.period?.end;
      const end = Number.isFinite(lineEnd)
        ? new Date(lineEnd * 1000)
        : periodEndFrom(now(), subscription.period);
      subscription.status = "active";
      subscription.currentPeriodEnd = end.toISOString();
      subscription.updatedAt = now().toISOString();
      await store.saveSubscription(subscription);
      const project = subscription.projectId ? await store.getProjectById(subscription.projectId) : null;
      if (project) {
        project.plan = subscription.planId;
        project.billing = {
          ...(project.billing || {}),
          status: "active",
          provider: "stripe",
          currency: subscription.currency,
          period: subscription.period,
          currentPeriodEnd: end.toISOString(),
          subscriptionId: subscription.id,
        };
        await store.saveProject(project);
      }
      return { ok: true };
    }

    if (type === "customer.subscription.updated" || type === "customer.subscription.deleted") {
      const subscription = await store.getSubscriptionByProviderId("stripe", object.id);
      if (!subscription) return { ok: true, ignored: "unknown-subscription" };
      const statusMap = {
        active: "active",
        trialing: "trialing",
        past_due: "past_due",
        canceled: "canceled",
        unpaid: "past_due",
        incomplete_expired: "canceled",
      };
      subscription.status = type === "customer.subscription.deleted"
        ? "canceled"
        : (statusMap[object.status] || subscription.status);
      if (Number.isFinite(object.current_period_end)) {
        subscription.currentPeriodEnd = new Date(object.current_period_end * 1000).toISOString();
      }
      subscription.updatedAt = now().toISOString();
      await store.saveSubscription(subscription);
      const project = subscription.projectId ? await store.getProjectById(subscription.projectId) : null;
      if (project?.billing?.subscriptionId === subscription.id) {
        project.billing = {
          ...project.billing,
          status: subscription.status,
          currentPeriodEnd: subscription.currentPeriodEnd,
        };
        await store.saveProject(project);
      }
      return { ok: true };
    }

    return { ok: true, ignored: type || "unknown-event" };
  }

  // --- Creem webhook ---
  // 事件结构（官方文档）：{ id, eventType, created_at, object }。
  // checkout.completed 的 object 是 checkout（order/product/customer/subscription/metadata/request_id）；
  // subscription.* 的 object 是 subscription（product/customer 对象、metadata、
  // current_period_end_date，paid/canceled/scheduled_cancel/expired 带 last_transaction）；
  // refund.created / dispute.created 的 object 带 transaction/checkout/order/customer。
  // 金额复核用税前价 amount（order.amount / last_transaction.amount / product.price），
  // 不用 amount_paid——含税模式下它含税，折扣时 amount 也是折扣前价。
  const idOf = (value) => (typeof value === "string" ? value : value?.id || "");
  const productIdOf = (obj) => idOf(obj?.product) || obj?.product_id || "";
  const customerIdOf = (obj) => idOf(obj?.customer) || "";

  async function findCreemOrder({ metadata = {}, requestId = "", providerOrderIds = [] } = {}) {
    // 先按 Creem order id 找具体那笔（续费/退款时 metadata 还指向首单），再退到本地订单 id。
    for (const providerOrderId of providerOrderIds.filter(Boolean)) {
      const order = await store.getOrderByProviderOrderId("creem", providerOrderId);
      if (order) return order;
    }
    const localId = metadata.order_id || requestId || "";
    if (localId) {
      const order = await store.getOrderById(localId);
      if (order && order.provider === "creem") return order;
    }
    return null;
  }

  // 金额/币种/product 与本地订单（plans.mjs 定价）复核；字段缺失不放行金额项时由调用方决定。
  function creemChargeMismatch(order, { amount, currency, productId } = {}) {
    if (currency && String(currency).toUpperCase() !== order.currency) return "currency-mismatch";
    if (productId && order.providerProductId && productId !== order.providerProductId) return "product-mismatch";
    // Creem order.amount 是折扣前价：有抵扣时与 listPriceMinor 对照。
    const expectedAmount = order.listPriceMinor ?? order.amountMinor;
    if (Number.isFinite(amount) && amount !== expectedAmount) return "amount-mismatch";
    return "";
  }

  async function syncCreemSubscription(subObj, status, { billingStatus = "", cancelAtPeriodEnd = null } = {}) {
    const local = subObj?.id
      ? await store.getSubscriptionByProviderId("creem", subObj.id)
      : null;
    if (!local) return null;
    const periodEnd = subObj.current_period_end_date || local.currentPeriodEnd;
    local.status = status;
    if (periodEnd) local.currentPeriodEnd = new Date(periodEnd).toISOString();
    local.updatedAt = now().toISOString();
    await store.saveSubscription(local);
    const project = local.projectId ? await store.getProjectById(local.projectId) : null;
    if (project?.billing?.subscriptionId === local.id) {
      project.billing = {
        ...project.billing,
        // billingStatus 未传（subscription.update）时保持原权益状态，只同步到期日。
        status: billingStatus === undefined ? (project.billing.status || status) : (billingStatus || status),
        currentPeriodEnd: local.currentPeriodEnd,
        ...(cancelAtPeriodEnd === null ? {} : { cancelAtPeriodEnd }),
      };
      await store.saveProject(project);
    }
    return local;
  }

  async function recordCreemRenewal(subscription, subObj) {
    const txn = subObj?.last_transaction;
    if (!txn?.id) return;
    // 首笔付款的 transaction 已对应本地首单，不再重复记一笔续费单。
    if (txn.order && await store.getOrderByProviderOrderId("creem", txn.order)) return;
    const at = now();
    await store.createOrder({
      id: newId(),
      userId: subscription.userId,
      projectId: subscription.projectId,
      kind: "subscription",
      planId: subscription.planId,
      currency: subscription.currency,
      period: subscription.period,
      amountMinor: Number.isFinite(txn.amount) ? txn.amount : priceFor(subscription).amountMinor,
      provider: "creem",
      status: "paid",
      providerOrderId: txn.order || txn.id,
      providerCheckoutId: null,
      providerProductId: productIdOf(subObj) || null,
      providerSubscriptionId: subObj.id,
      subscriptionId: subscription.id,
      idempotencyKey: `creem-txn-${txn.id}`,
      checkoutUrl: null,
      createdAt: at.toISOString(),
      paidAt: at.toISOString(),
      appliedAt: at.toISOString(),
    });
  }

  async function handleCreemEvent(event) {
    const type = String(event?.eventType || event?.type || "");
    const object = event?.object || {};
    const eventId = String(event?.id || `${type}:${object.id || ""}:${event?.created_at || ""}`);
    const first = await store.recordWebhookEvent("creem", eventId, { type });
    if (!first) return { ok: true, duplicate: true };
    try {
      return await processCreemEvent(type, object);
    } catch (err) {
      await store.deleteWebhookEvent("creem", eventId).catch(() => {});
      throw err;
    }
  }

  async function processCreemEvent(type, object) {
    if (type === "checkout.completed") {
      const orderObj = object.order || {};
      const order = await findCreemOrder({
        metadata: object.metadata || {},
        requestId: object.request_id || "",
        providerOrderIds: [orderObj.id, object.id],
      });
      if (!order) return { ok: true, ignored: "unknown-order" };
      if (orderObj.status && orderObj.status !== "paid") return { ok: true, ignored: "not-paid" };
      const mismatch = creemChargeMismatch(order, {
        amount: orderObj.amount,
        currency: orderObj.currency,
        productId: productIdOf(object) || productIdOf(orderObj),
      });
      if (mismatch) return { ok: true, ignored: mismatch };
      await applyPaidOrder(order, {
        providerOrderId: orderObj.id || "",
        providerCheckoutId: object.id || "",
        providerSubscriptionId: idOf(object.subscription),
        providerCustomerId: customerIdOf(object) || customerIdOf(orderObj),
        currentPeriodEnd: object.subscription?.current_period_end_date || null,
      });
      if (object.subscription?.id) {
        await syncCreemSubscription(object.subscription, "active", { billingStatus: "active", cancelAtPeriodEnd: false });
      }
      return { ok: true };
    }

    if (type === "subscription.paid" || type === "subscription.active" || type === "subscription.trialing") {
      const status = type === "subscription.trialing" ? "trialing" : "active";
      const local = object.id
        ? await store.getSubscriptionByProviderId("creem", object.id)
        : null;
      const txn = object.last_transaction || {};
      const charge = {
        amount: Number.isFinite(txn.amount) ? txn.amount : object.product?.price,
        currency: txn.currency || object.product?.currency,
        productId: productIdOf(object),
      };
      if (local) {
        // 续费/恢复：按本地订阅的档位定价复核，再延期。
        const expected = priceFor({ kind: "subscription", planId: local.planId, currency: local.currency, period: local.period });
        const mismatch = creemChargeMismatch(
          { amountMinor: expected.amountMinor, currency: local.currency, providerProductId: creemProductId(env, { kind: "subscription", planId: local.planId, period: local.period }) },
          charge,
        );
        if (mismatch) return { ok: true, ignored: mismatch };
        const synced = await syncCreemSubscription(object, status, { billingStatus: status, cancelAtPeriodEnd: false });
        if (type === "subscription.paid") await recordCreemRenewal(synced, object);
        return { ok: true };
      }
      // 首笔：本地订阅还没建（checkout.completed 可能还没到），按首单开通。
      const order = await findCreemOrder({ metadata: object.metadata || {} });
      if (!order) return { ok: true, ignored: "unknown-order" };
      const mismatch = creemChargeMismatch(order, charge);
      if (mismatch) return { ok: true, ignored: mismatch };
      await applyPaidOrder(order, {
        providerOrderId: txn.order || "",
        providerSubscriptionId: object.id || "",
        providerCustomerId: customerIdOf(object),
        currentPeriodEnd: object.current_period_end_date || null,
      });
      await syncCreemSubscription(object, status, { billingStatus: status, cancelAtPeriodEnd: false });
      return { ok: true };
    }

    if (type === "subscription.scheduled_cancel") {
      // 期末才取消：权益保留到 current_period_end_date，不立即收回。
      const synced = await syncCreemSubscription(object, "scheduled_cancel", { billingStatus: "active", cancelAtPeriodEnd: true });
      return synced ? { ok: true } : { ok: true, ignored: "unknown-subscription" };
    }

    const statusEvents = {
      "subscription.canceled": ["canceled", "canceled"],
      "subscription.expired": ["expired", "expired"],
      "subscription.unpaid": ["unpaid", "unpaid"],
      "subscription.paused": ["paused", "paused"],
      "subscription.past_due": ["past_due", "past_due"],
      "subscription.update": [null, null],
    };
    if (type in statusEvents) {
      const [status, billingStatus] = statusEvents[type];
      const local = object.id
        ? await store.getSubscriptionByProviderId("creem", object.id)
        : null;
      if (!local) return { ok: true, ignored: "unknown-subscription" };
      await syncCreemSubscription(object, status || local.status, {
        billingStatus: billingStatus || undefined,
        cancelAtPeriodEnd: type === "subscription.canceled" ? false : null,
      });
      return { ok: true };
    }

    if (type === "refund.created" || type === "dispute.created") {
      const order = await findCreemOrder({
        metadata: object.checkout?.metadata || object.subscription?.metadata || {},
        requestId: object.checkout?.request_id || "",
        providerOrderIds: [object.order?.id, object.transaction?.order],
      });
      if (!order) return { ok: true, ignored: "unknown-order" };
      const at = now().toISOString();
      if (type === "refund.created") {
        order.status = "refunded";
        order.refundedAt = at;
        order.providerRefundId = object.id || null;
        order.refundAmountMinor = Number.isFinite(object.refund_amount) ? object.refund_amount : null;
      } else {
        order.status = "disputed";
        order.disputedAt = at;
        order.providerDisputeId = object.id || null;
      }
      await store.saveOrder(order);
      // 只标记订单与订阅，权益是否收回人工判断（全额退款/拒付通常应停用，见交付说明）。
      const subId = idOf(object.subscription) || object.transaction?.subscription || order.providerSubscriptionId;
      const local = subId ? await store.getSubscriptionByProviderId("creem", subId) : null;
      if (local) {
        if (type === "refund.created") local.lastRefundAt = at;
        else local.lastDisputeAt = at;
        local.updatedAt = at;
        await store.saveSubscription(local);
      }
      return { ok: true };
    }

    return { ok: true, ignored: type || "unknown-event" };
  }

  async function confirmManualOrder(orderId) {
    const order = await store.getOrderById(orderId);
    if (!order) return { ok: false, status: 404, error: "unknown-order" };
    if (order.provider !== "manual" || order.status !== "pending_manual") {
      return { ok: false, status: 409, error: "not-pending-manual" };
    }
    const result = await applyPaidOrder(order);
    return { ok: true, order: result.order };
  }

  return { createCheckout, handleStripeEvent, handleCreemEvent, confirmManualOrder, applyPaidOrder };
}

export function verifyStripeSignature(rawBody, signatureHeader, secret, { toleranceSeconds = 300, nowSeconds = Math.floor(Date.now() / 1000) } = {}) {
  if (!secret || !signatureHeader) return false;
  const parts = Object.fromEntries(
    String(signatureHeader).split(",").map((part) => {
      const at = part.indexOf("=");
      return at > 0 ? [part.slice(0, at).trim(), part.slice(at + 1).trim()] : [part.trim(), ""];
    }),
  );
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const given = String(parts.v1 || "");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

/** Creem webhook 验签：creem-signature = HMAC-SHA256(webhook secret, 原始 body) 的 hex。 */
export function verifyCreemSignature(rawBody, signatureHeader, secret) {
  if (!secret || !signatureHeader) return false;
  const expected = createHmac("sha256", secret).update(String(rawBody ?? "")).digest("hex");
  const given = String(signatureHeader).trim().toLowerCase();
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export function adminTokenOk(given, env = process.env) {
  const expected = String(env.ADMIN_TOKEN || "").trim();
  if (!expected || !given) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
