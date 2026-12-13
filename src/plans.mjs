/**
 * Plan limits live here so prices and quotas can be edited in one place.
 * Amounts stay the three current prices. The shape of each plan follows
 * Otterly's self-serve tiers (Lite, Standard, Premium): prompt count, monthly
 * credits, how many AIs, and how often a check runs.
 * One credit is one question checked once on one AI.
 * A daily check counts as 31 times a month. A weekly check counts as 10.
 * Enterprise-style human account managers are not offered.
 */

export const BILLING = {
  daysInMonth: 31,
  weeklyChecks: 10,
  annualOff: 0.15,
  trialDays: 7,
};

export const TRIAL = {
  id: "trial",
  credits: 1680,
  maxEngines: 4,
  frequencies: ["daily"],
  workspaces: 1,
  tipsPerWeek: 3,
  apiPerMonth: 0,
  mcpPerMonth: 0,
  analyticsPerMonth: 0,
  looker: false,
  extraCredits: 0,
};

export const PLANS = [
  {
    id: "lite",
    tier: "入门监测",
    name: { zh: "入门监测", en: "Lite" },
    priceCny: 980,
    priceUsd: 139,
    credits: 2000,
    maxEngines: 4,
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
    tier: "专业版",
    name: { zh: "专业版", en: "Standard" },
    priceCny: 2480,
    priceUsd: 349,
    credits: 15000,
    maxEngines: 4,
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
    tier: "终极提升版",
    name: { zh: "终极提升版", en: "Premium" },
    priceCny: 4980,
    priceUsd: 699,
    credits: 50000,
    maxEngines: 4,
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
];

export function planById(id) {
  if (id === "trial") return { ...TRIAL, id: "trial", tier: "试用", name: { zh: "试用", en: "Trial" }, priceCny: 0, priceUsd: 0, featured: false };
  return PLANS.find((item) => item.id === id) || PLANS[0];
}

export function checksInPeriod(frequency, planId) {
  if (planId === "trial") return BILLING.trialDays;
  return frequency === "weekly" ? BILLING.weeklyChecks : BILLING.daysInMonth;
}

export function annualCny(priceCny) {
  return Math.round(priceCny * 12 * (1 - BILLING.annualOff));
}

export function money(value) {
  return Number(value || 0).toLocaleString("en-US");
}

/** How many questions fit, given the engines chosen and how often they run. */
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
  const cap = promptCap({ planId: project.plan || "trial", engines: counted, frequency: project.frequency || "daily", extra });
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
  const cap4 = promptCap({ planId: plan.id, engines: plan.maxEngines, frequency: "daily" });
  const year = annualCny(plan.priceCny);
  const lines = zh
    ? [
      `${cap4} 个问题（选 ${plan.maxEngines} 家 AI、每天查）`,
      `每月 ${money(plan.credits)} 个额度`,
      `1 个额度 = 1 个问题在 1 家 AI 上查 1 次`,
      plan.frequencies.includes("weekly") ? "可以每天查，也可以改成每周查" : "每天查",
      "品牌、竞品、人数、国家和语言都不限",
      Number.isFinite(plan.tipsPerWeek) ? `每周 ${plan.tipsPerWeek} 条建议` : "建议不限条数",
      "可以做内容检查，也可以把一个问题拆成一组相关问题",
      `年付 ¥${money(year)}，比按月付省 15%`,
    ]
    : [
      `${cap4} questions with ${plan.maxEngines} AIs, checked daily`,
      `${money(plan.credits)} credits a month`,
      "1 credit = 1 question checked once on 1 AI",
      plan.frequencies.includes("weekly") ? "Daily, or switch to weekly" : "Checked daily",
      "No limit on brands, competitors, people, countries, or languages",
      Number.isFinite(plan.tipsPerWeek) ? `${plan.tipsPerWeek} suggestions a week` : "Suggestions are not capped",
      "Includes a content check, and splitting one question into related questions",
      `Yearly ¥${money(year)}, 15% less than paying each month`,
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
