/**
 * Every price and quota lives in this file.
 * USD list prices for Lite, Standard, and Premium match Otterly's dollar prices.
 * RMB is 1 USD = 6.7088 CNY, the Bank of China middle rate published 2026-12-13
 * (100 USD = 670.88 CNY, https://www.boc.cn/sourcedb/whpj/), then rounded to
 * the nearest amount that ends in 9.
 * One credit is one question checked once on one AI.
 * Daily counts as 31 checks a month. Weekly counts as 10.
 * The four monitoring plans follow Otterly's Lite, Standard, Premium, and Enterprise.
 * The one-time diagnosis is separate and is not one of those four.
 */

export const FX = {
  usdCny: 6.7088,
  asOf: "2026-12-13",
  source: "https://www.boc.cn/sourcedb/whpj/",
};

export const BILLING = {
  daysInMonth: 31,
  weeklyChecks: 10,
  annualOff: 0.15,
  trialDays: 7,
};

function cnyFromUsd(usd) {
  const raw = usd * FX.usdCny;
  let best = Math.round(raw);
  let bestDist = Infinity;
  for (let n = Math.round(raw) - 20; n <= Math.round(raw) + 20; n += 1) {
    if (Math.abs(n % 10) !== 9) continue;
    const dist = Math.abs(n - raw);
    if (dist < bestDist) {
      best = n;
      bestDist = dist;
    }
  }
  return best;
}

export const TRIAL = {
  id: "trial",
  credits: 1680,
  maxEngines: 11,
  frequencies: ["daily"],
  workspaces: 1,
  tipsPerWeek: 3,
  apiPerMonth: 0,
  mcpPerMonth: 0,
  analyticsPerMonth: 0,
  looker: false,
  extraCredits: 0,
};

export const ONCE = {
  id: "once",
  tier: "按次诊断",
  name: { zh: "按次诊断", en: "One-time diagnosis" },
  priceCny: 980,
  priceUsd: 139,
  oneTime: true,
};

export const PLANS = [
  {
    id: "lite",
    tier: "轻量版",
    name: { zh: "轻量版", en: "Lite" },
    priceUsd: 29,
    priceCny: cnyFromUsd(29),
    credits: 2000,
    maxEngines: 11,
    frequencies: ["daily"],
    workspaces: 1,
    tipsPerWeek: 3,
    apiPerMonth: 0,
    mcpPerMonth: 0,
    analyticsPerMonth: 0,
    looker: false,
    extraCredits: 0,
    featured: false,
  },
  {
    id: "standard",
    tier: "标准版",
    name: { zh: "标准版", en: "Standard" },
    priceUsd: 189,
    priceCny: cnyFromUsd(189),
    credits: 15000,
    maxEngines: 11,
    frequencies: ["daily"],
    workspaces: Infinity,
    tipsPerWeek: Infinity,
    apiPerMonth: 2000,
    mcpPerMonth: 2000,
    analyticsPerMonth: 15_000_000,
    looker: true,
    extraCredits: 5000,
    featured: true,
  },
  {
    id: "premium",
    tier: "进阶版",
    name: { zh: "进阶版", en: "Premium" },
    priceUsd: 549,
    priceCny: 3679,
    credits: 50000,
    maxEngines: 11,
    frequencies: ["daily", "weekly"],
    workspaces: Infinity,
    tipsPerWeek: Infinity,
    apiPerMonth: 5000,
    mcpPerMonth: 5000,
    analyticsPerMonth: 30_000_000,
    looker: true,
    extraCredits: 10000,
    featured: false,
  },
  {
    id: "enterprise",
    tier: "企业版",
    name: { zh: "企业版", en: "Enterprise" },
    priceUsd: 1489,
    priceCny: cnyFromUsd(1489),
    credits: 124000,
    maxEngines: 11,
    frequencies: ["daily", "weekly"],
    workspaces: Infinity,
    tipsPerWeek: Infinity,
    apiPerMonth: 20000,
    mcpPerMonth: 20000,
    analyticsPerMonth: 100_000_000,
    looker: true,
    extraCredits: 50000,
    featured: false,
  },
];

export function planById(id) {
  if (id === "trial") {
    return {
      ...TRIAL,
      id: "trial",
      tier: "试用",
      name: { zh: "试用", en: "Trial" },
      priceCny: 0,
      priceUsd: 0,
      featured: false,
    };
  }
  return PLANS.find((item) => item.id === id) || PLANS[0];
}

export function checksInPeriod(frequency, planId) {
  if (planId === "trial") return BILLING.trialDays;
  return frequency === "weekly" ? BILLING.weeklyChecks : BILLING.daysInMonth;
}

export function annualCny(priceCny) {
  return Math.round(priceCny * 12 * (1 - BILLING.annualOff));
}

export function annualUsd(priceUsd) {
  return Math.round(priceUsd * 12 * (1 - BILLING.annualOff));
}

export function money(value) {
  return Number(value || 0).toLocaleString("en-US");
}

export function promptCap({ planId, engines, frequency, extra = 0 }) {
  const plan = planById(planId);
  const count = Math.max(1, Number(engines) || 1);
  const credits = plan.credits + (planId === "trial" ? 0 : Number(extra) || 0);
  return Math.floor(credits / (count * checksInPeriod(frequency, planId)));
}

export function creditsNeeded({ prompts, engines, frequency, planId }) {
  return Math.max(0, prompts) * Math.max(1, engines) * checksInPeriod(frequency, planId);
}

export function quotaView(project) {
  const plan = planById(project.plan || "trial");
  const engines = (project.engines || []).length;
  const extra = project.plan === "trial" ? 0 : Number(project.extraCredits) || 0;
  const credits = plan.credits + extra;
  const counted = Math.max(1, engines);
  const reserved = engines
    ? creditsNeeded({
      prompts: (project.prompts || []).length,
      engines,
      frequency: project.frequency || "daily",
      planId: project.plan || "trial",
    })
    : 0;
  const cap = promptCap({
    planId: project.plan || "trial",
    engines: counted,
    frequency: project.frequency || "daily",
    extra,
  });
  return {
    plan,
    prompts: (project.prompts || []).length,
    promptCap: cap,
    credits,
    reserved,
    remaining: credits - reserved,
    checksUsed: Number(project.checksUsed) || 0,
    engines: project.engines || [],
  };
}

export function overQuotaMessage(view, lang = "zh") {
  if (view.remaining >= 0) return "";
  const over = Math.abs(view.remaining);
  if (lang === "en") {
    return `This setup needs ${money(view.reserved)} credits. The plan has ${money(view.credits)}, which is ${money(over)} short. Nothing was checked. Remove some questions, use fewer AIs, or add credits.`;
  }
  return `这样一轮要用 ${money(view.reserved)} 个额度，这一档一共 ${money(view.credits)} 个，还差 ${money(over)} 个。这次没有开始查。请少放几个问题、少选一家 AI，或加购额度。`;
}

export function planLines(plan, lang = "zh") {
  const zh = lang !== "en";
  const cap4 = promptCap({ planId: plan.id, engines: 4, frequency: "daily" });
  const yearCny = annualCny(plan.priceCny);
  const yearUsd = annualUsd(plan.priceUsd);
  const shared = zh
    ? [
      "可见度指数、情感、声量份额、品牌画像",
      "引用来源，并标出是不是你的网站；域名按出现次数排列",
      "问题可以打标签、批量放入、从一个词拆开，或把一个问题拆成一组",
      "可以检查网站能不能被 AI 读到",
      "报告可以换成自己的名字，导出表格和 PDF",
      "品牌、竞品、人数、国家和语言都不限",
    ]
    : [
      "Visibility index, sentiment, share of voice, and a brand profile",
      "Cited pages, marked as yours or someone else's, ranked by how often they appear",
      "Tag questions, paste a list, turn a keyword into questions, or split one question",
      "Check whether an AI can read the site",
      "Put your own name on the report, and export a table or PDF",
      "No limit on brands, competitors, people, countries, or languages",
    ];
  const lines = zh
    ? [
      `免费试用 ${BILLING.trialDays} 天`,
      `选 4 家 AI、每天查：${money(cap4)} 个问题`,
      `每月 ${money(plan.credits)} 个额度`,
      "1 个额度 = 1 个问题在 1 家 AI 上查 1 次",
      plan.frequencies.includes("weekly") ? "可以每天查，也可以改成每周查" : "每天查",
      Number.isFinite(plan.tipsPerWeek) ? `每周 ${plan.tipsPerWeek} 条建议` : "建议不限条数",
      `年付 $${money(yearUsd)}（¥${money(yearCny)}），比按月付省 15%`,
      ...shared,
    ]
    : [
      `${BILLING.trialDays}-day free trial`,
      `${money(cap4)} questions with 4 AIs, checked daily`,
      `${money(plan.credits)} credits a month`,
      "1 credit = 1 question checked once on 1 AI",
      plan.frequencies.includes("weekly") ? "Daily, or switch to weekly" : "Checked daily",
      Number.isFinite(plan.tipsPerWeek) ? `${plan.tipsPerWeek} suggestions a week` : "Suggestions are not capped",
      `Yearly $${money(yearUsd)} (¥${money(yearCny)}), 15% less than paying each month`,
      ...shared,
    ];
  if (plan.extraCredits) {
    lines.push(zh ? `可以加购 ${money(plan.extraCredits)} 个额度` : `You can add ${money(plan.extraCredits)} credits`);
  }
  if (plan.mcpPerMonth) {
    lines.push(zh
      ? `给别的软件取数，MCP 每月 ${money(plan.mcpPerMonth)} 次`
      : `A data feed and MCP, ${money(plan.mcpPerMonth)} times a month`);
    lines.push(zh
      ? `AI 来访和 AI 带来的访客，每月 ${money(plan.analyticsPerMonth)} 次`
      : `AI visits and visitors sent by an AI, ${money(plan.analyticsPerMonth)} a month`);
  }
  if (plan.looker) lines.push(zh ? "可以接到 Looker Studio" : "Connects to Looker Studio");
  if (plan.workspaces === 1) lines.push(zh ? "1 个监测项目" : "1 monitoring project");
  else lines.push(zh ? "监测项目不限个数" : "Monitoring projects are not capped");
  return lines;
}

export function onceLines(lang = "zh") {
  return lang === "en"
    ? [
      "One check of a public page, not a monitoring plan",
      "The full diagnosis, and what to change",
      "Does not repeat on its own",
    ]
    : [
      "只查一次公开页面，不属于上面四档监测",
      "完整诊断，以及每一条该怎么改",
      "不会自己再查",
    ];
}
