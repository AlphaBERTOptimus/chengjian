/**
 * Every price and quota lives in this file.
 * Prices confirmed 2026-12-15: Lite ¥299/$49, Standard ¥1,269/$189,
 * Premium ¥3,499/$499, Enterprise ¥9,989/$1,489, one-time ¥980/$139.
 * Annual billing is 15% off (monthly x 12 x 0.85).
 * A paid one-time diagnosis can be credited toward a subscription bought
 * within 7 days (same currency, capped at the first period price, once).
 * Credits are weighted by engine (see ENGINE_CREDITS): Chinese engines cost 1,
 * search-backed engines cost 2-4. Each question/engine pair is sampled
 * SAMPLING.samplesPerCheck times per run and charged SAMPLING.creditFactor
 * times the engine weight for the whole sample group (deep-sampling discount),
 * so triple sampling does not triple the user's bill.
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

export const SAMPLING = {
  samplesPerCheck: 3,
  creditFactor: 2,
};

// Per-sample-group credit weight by engine. Search-backed engines cost more
// to run, so they cost more credits; this keeps Lite profitable even if a
// user picks only the most expensive engines.
export const ENGINE_CREDITS = {
  openai: 2,
  openaiSearch: 4,
  perplexity: 3,
  gemini: 2,
  deepseek: 1,
  kimi: 1,
  doubao: 1,
  qwen: 1,
};

// Reference basket used for the published question numbers (16 / 120 / 403 /
// 1,000): two Chinese engines (weights 1 + 1 = 2), checked daily, each
// question sampled 3 times and charged at 2x, so one question costs
// 2 x 2 x 31 = 124 credits a month. Pricier or more engines mean fewer
// questions for the same credits.
export const REFERENCE_ENGINES = ["deepseek", "qwen"];

export function engineWeight(id, search = false) {
  if (id === "openai" && search) return ENGINE_CREDITS.openaiSearch;
  return ENGINE_CREDITS[id] || 1;
}

export function engineWeightSum(engines) {
  if (Array.isArray(engines)) {
    return engines.reduce((sum, item) => {
      if (item && typeof item === "object") return sum + engineWeight(item.id, item.search);
      return sum + engineWeight(String(item || ""));
    }, 0);
  }
  return Math.max(1, Number(engines) || 1);
}

export const TRIAL = {
  id: "trial",
  credits: 1680,
  maxEngines: 7,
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
    priceUsd: 49,
    priceCny: 299,
    credits: 2000,
    maxEngines: 7,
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
    maxEngines: 7,
    frequencies: ["daily"],
    workspaces: Infinity,
    tipsPerWeek: Infinity,
    apiPerMonth: 2000,
    mcpPerMonth: 2000,
    analyticsPerMonth: 200_000,
    looker: true,
    extraCredits: 5000,
    featured: true,
  },
  {
    id: "premium",
    tier: "进阶版",
    name: { zh: "进阶版", en: "Premium" },
    priceUsd: 499,
    priceCny: 3499,
    credits: 50000,
    maxEngines: 7,
    frequencies: ["daily", "weekly"],
    workspaces: Infinity,
    tipsPerWeek: Infinity,
    apiPerMonth: 5000,
    mcpPerMonth: 5000,
    analyticsPerMonth: 1_000_000,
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
    maxEngines: 7,
    frequencies: ["daily", "weekly"],
    workspaces: Infinity,
    tipsPerWeek: Infinity,
    apiPerMonth: 20000,
    mcpPerMonth: 20000,
    analyticsPerMonth: 5_000_000,
    looker: true,
    extraCredits: 50000,
    featured: false,
  },
];

// Enterprise 自助优先支持口径：不承诺人工工时。
export const ENTERPRISE_SUPPORT = {
  reportReviewsPerMonth: 2,
  responseHoursWorkdays: 24,
};

export const EXPIRED = {
  id: "expired",
  credits: 0,
  maxEngines: 0,
  frequencies: [],
  workspaces: 0,
  tipsPerWeek: 0,
  apiPerMonth: 0,
  mcpPerMonth: 0,
  analyticsPerMonth: 0,
  looker: false,
  extraCredits: 0,
};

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
  if (id === "expired") {
    return {
      ...EXPIRED,
      tier: "已到期",
      name: { zh: "已到期", en: "Expired" },
      priceCny: 0,
      priceUsd: 0,
      featured: false,
    };
  }
  return PLANS.find((item) => item.id === id) || PLANS[0];
}

export function trialEndsAt(project) {
  const explicit = Date.parse(project?.trialEndsAt || "");
  if (Number.isFinite(explicit)) return new Date(explicit);
  const created = Date.parse(project?.createdAt || "");
  if (!Number.isFinite(created)) return null;
  return new Date(created + BILLING.trialDays * 24 * 60 * 60 * 1000);
}

/**
 * 有效档位只认权益字段，不认 project.plan 本身：
 * - 付费档要有 billing.currentPeriodEnd 且未到期（支付回调 / 人工确认写入）；
 * - 试用档按 createdAt + 7 天判断；
 * - 其余情况（包括只有 plan 字段、没有权益记录的旧数据）降级，
 *   先按试用窗口判断，窗口也过了就到期。示例项目不受影响。
 */
export function entitlementState(project, now = new Date()) {
  if (!project) return { planId: "expired", status: "expired", currentPeriodEnd: null, trialEndsAt: null };
  if (project.sample) {
    return { planId: project.plan || "trial", status: "sample", currentPeriodEnd: null, trialEndsAt: null };
  }
  const billing = project.billing || {};
  const periodEnd = Date.parse(billing.currentPeriodEnd || "");
  const trialEnd = trialEndsAt(project);
  const paidPlan = PLANS.some((item) => item.id === project.plan);
  if (paidPlan && Number.isFinite(periodEnd) && periodEnd > now.getTime()
    && ["active", "trialing", "past_due", "canceled", "manual"].includes(billing.status || "active")) {
    return {
      planId: project.plan,
      status: billing.status || "active",
      currentPeriodEnd: new Date(periodEnd).toISOString(),
      trialEndsAt: trialEnd?.toISOString() || null,
    };
  }
  if (trialEnd && trialEnd.getTime() > now.getTime()) {
    return { planId: "trial", status: "trialing", currentPeriodEnd: null, trialEndsAt: trialEnd.toISOString() };
  }
  return {
    planId: "expired",
    status: paidPlan && Number.isFinite(periodEnd) ? "expired" : "trial-expired",
    currentPeriodEnd: Number.isFinite(periodEnd) ? new Date(periodEnd).toISOString() : null,
    trialEndsAt: trialEnd?.toISOString() || null,
  };
}

export function effectivePlanId(project, now = new Date()) {
  return entitlementState(project, now).planId;
}

export function expiredMessage(project, lang = "zh", now = new Date()) {
  const state = entitlementState(project, now);
  if (state.planId !== "expired") return "";
  if (lang === "en") {
    return state.status === "trial-expired"
      ? "The 7-day trial has ended, so nothing was checked. Sign in and pick a plan to keep going."
      : "This plan has expired, so nothing was checked. Sign in and renew to keep going.";
  }
  return state.status === "trial-expired"
    ? "7 天试用已经结束，这次没有开始查。登录后选一档付款，就能继续。"
    : "这一档已经到期，这次没有开始查。登录后续费，就能继续。";
}

export function checksInPeriod(frequency, planId) {
  if (planId === "trial") return BILLING.trialDays;
  return frequency === "weekly" ? BILLING.weeklyChecks : BILLING.daysInMonth;
}

export function money(value) {
  return Number(value || 0).toLocaleString("en-US");
}

export function promptCap({ planId, engines, frequency, extra = 0 }) {
  const plan = planById(planId);
  const weights = Math.max(1, engineWeightSum(engines));
  const credits = plan.credits + (planId === "trial" ? 0 : Number(extra) || 0);
  return Math.floor(credits / (weights * SAMPLING.creditFactor * checksInPeriod(frequency, planId)));
}

// Monthly credits a setup reserves: prompts x engine weights x sample-group
// factor x runs in the period. `engines` may be ids, provider objects, or a
// plain count (treated as weight-1 engines).
export function creditsNeeded({ prompts, engines, frequency, planId }) {
  return Math.max(0, prompts) * Math.max(1, engineWeightSum(engines)) * SAMPLING.creditFactor * checksInPeriod(frequency, planId);
}

// Credits charged for one run (one day or one week) of a project.
export function runCredits({ prompts, engines }) {
  return Math.max(0, prompts) * Math.max(1, engineWeightSum(engines)) * SAMPLING.creditFactor;
}

export function quotaView(project, now = new Date()) {
  const planId = effectivePlanId(project, now);
  const plan = planById(planId);
  const engineIds = project.engines || [];
  const extra = planId === "trial" || planId === "expired" ? 0 : Number(project.extraCredits) || 0;
  const credits = plan.credits + extra;
  const reserved = engineIds.length
    ? creditsNeeded({
      prompts: (project.prompts || []).length,
      engines: engineIds,
      frequency: project.frequency || "daily",
      planId,
    })
    : 0;
  const cap = promptCap({
    planId,
    engines: engineIds.length ? engineIds : REFERENCE_ENGINES,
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

function line(title, text) {
  return { title, text };
}

function visitsLabel(count, lang) {
  const zh = lang !== "en";
  if (!count) return zh ? "—" : "—";
  if (count >= 100_000_000) return zh ? "1 亿次" : "100 million";
  if (zh && count % 10_000 === 0) return `${money(count / 10_000)} 万次`;
  if (!zh && count % 1_000_000 === 0) return `${money(count / 1_000_000)} million`;
  return money(count);
}

export function planCard(plan, lang = "zh") {
  const zh = lang !== "en";
  const cap = promptCap({ planId: plan.id, engines: REFERENCE_ENGINES, frequency: "daily" });
  const pitch = {
    lite: zh ? "先看品牌有没有被提到。" : "See if an AI names your brand.",
    standard: zh ? "建议和项目都不限。" : "No cap on tips or projects.",
    premium: zh ? "问题更多，每天或每周都能查。" : "More questions, daily or weekly.",
    enterprise: zh ? "问题最多，额度也最大。" : "The largest allowance.",
  }[plan.id] || "";
  const heading = {
    lite: zh ? "包含" : "Includes",
    standard: zh ? "包含轻量版全部，另加" : "Includes everything in Lite, plus",
    premium: zh ? "包含标准版全部，另加" : "Includes everything in Standard, plus",
    enterprise: zh ? "包含进阶版全部，另加" : "Includes everything in Premium, plus",
  }[plan.id] || "";
  const items = {
    lite: zh
      ? [
        line("每天自动查", `约 ${money(cap)} 个问题（按 2 家中文 AI 估算），每天每题问 3 次`),
        line("最多选 7 家 AI", "含 DeepSeek、豆包、通义、智谱 GLM 等中文 AI"),
        line(`每月 ${money(plan.credits)} 个额度`, "按 AI 加权：中文 AI 1 个、联网 AI 2–4 个；每题问 3 次按 2 倍计"),
        line("可见度和情感", "AI 怎么说你，是夸还是批评"),
        line(`每周 ${plan.tipsPerWeek} 条建议`, "告诉你先改哪里"),
        line("报告可导出", "可以换成你的名字，表格和 PDF"),
      ]
      : [
        line("Checked every day", `About ${money(cap)} questions (estimated on 2 Chinese AIs), each sampled 3 times a day`),
        line("Up to 7 AIs", "Including DeepSeek, Doubao, Qwen, and Zhipu GLM"),
        line(`${money(plan.credits)} credits a month`, "Weighted by AI: Chinese AIs 1, search-backed AIs 2-4; 3 samples count as 2x"),
        line("Visibility and sentiment", "How an AI talks about you: praise or criticism"),
        line(`${plan.tipsPerWeek} suggestions a week`, "What to change first"),
        line("Export the report", "Use your own name, as a table or a PDF"),
      ],
    standard: zh
      ? [
        line(`${money(cap)} 个问题`, `每天查（按 2 家中文 AI 估算），每月 ${money(plan.credits)} 个额度`),
        line("建议不限条数", "不再卡在每周 3 条"),
        line("监测项目不限个数", "几个品牌都能盯"),
        line("竞品对比", "列出竞品出现了、你没出现的问题"),
        line("引用来源", "标出是不是你的网站，并按次数排列"),
        line("可以加购额度", `一次加 ${money(plan.extraCredits)} 个`),
        line("访客埋点计数", `每月最多记录 ${visitsLabel(plan.analyticsPerMonth, lang)}访问，含 AI 引荐识别与 AI 爬虫分类`),
        line("CSV 表格", "可导入 Looker Studio 等看板工具"),
        line("报告数据文件", `每月可取 ${money(plan.apiPerMonth)} 次；MCP 接入尚未开放`),
      ]
      : [
        line(`${money(cap)} questions`, `Checked daily (estimated on 2 Chinese AIs), ${money(plan.credits)} credits a month`),
        line("Suggestions are not capped", "No longer limited to 3 a week"),
        line("Projects are not capped", "Watch more than one brand"),
        line("Competitor gaps", "Lists questions where a competitor showed up and you did not"),
        line("Cited pages", "Marked as yours or not, ranked by how often they appear"),
        line("Add more credits", `${money(plan.extraCredits)} at a time`),
        line("Visit counting (tag)", `Records up to ${visitsLabel(plan.analyticsPerMonth, lang)} visits a month, with AI-referral recognition and AI-crawler classification`),
        line("CSV table", "Import it into Looker Studio or another board"),
        line("Report data file", `${money(plan.apiPerMonth)} fetches a month; an MCP connection is not open yet`),
      ],
    premium: zh
      ? [
        line(`${money(cap)} 个问题`, `按 2 家中文 AI、每天查估算，每月 ${money(plan.credits)} 个额度`),
        line("可以每天查，也可以每周查", "按你想盯的节奏来"),
        line("建议不限条数", "查完就给，不卡在每周 3 条"),
        line("竞品对比", "列出竞品出现了、你没出现的问题"),
        line("引用来源", "标出是不是你的网站，并按次数排列"),
        line("声量份额和品牌画像", "你和竞品谁被提到更多，以及夸你和批你的话"),
        line("报告换成你的品牌", "表格和 PDF 都可以用你的名字"),
        line("可以加购额度", `一次加 ${money(plan.extraCredits)} 个`),
        line("报告数据文件", `每月可取 ${money(plan.apiPerMonth)} 次；MCP 接入尚未开放`),
        line("访客埋点计数", `每月最多记录 ${visitsLabel(plan.analyticsPerMonth, lang)}访问，并可导出 CSV`),
      ]
      : [
        line(`${money(cap)} questions`, `Estimated on 2 Chinese AIs checked daily, ${money(plan.credits)} credits a month`),
        line("Daily or weekly", "Pick the pace you want to watch"),
        line("Suggestions are not capped", "They are not held to 3 a week"),
        line("Competitor gaps", "Lists questions where a competitor showed up and you did not"),
        line("Cited pages", "Marked as yours or not, ranked by how often they appear"),
        line("Share of voice and brand profile", "Who is mentioned more, and which sentences praise or criticise you"),
        line("Put your name on the report", "The table and the PDF can use your name"),
        line("Add more credits", `${money(plan.extraCredits)} at a time`),
        line("Report data file", `${money(plan.apiPerMonth)} fetches a month; an MCP connection is not open yet`),
        line("Visit counting (tag)", `Up to ${visitsLabel(plan.analyticsPerMonth, lang)} visits a month, plus a CSV export`),
      ],
    enterprise: zh
      ? [
        line(`${money(cap)} 个问题`, `按 2 家中文 AI、每天查估算，每月 ${money(plan.credits)} 个额度`),
        line("可以每天查，也可以每周查", "问题多的时候可以改成每周"),
        line("建议不限条数", "不卡每周条数"),
        line("竞品对比和引用来源", "竞品出现了你没有，并标出是不是你的网站"),
        line("声量份额和品牌画像", "谁被提到更多，以及夸和批"),
        line("报告换成你的品牌", "表格和 PDF 用你的名字"),
        line("可以加购额度", `一次加 ${money(plan.extraCredits)} 个`),
        line("报告数据文件", `每月可取 ${money(plan.apiPerMonth)} 次；MCP 接入尚未开放`),
        line("访客埋点计数", `每月最多记录 ${visitsLabel(plan.analyticsPerMonth, lang)}访问，并可导出 CSV`),
        line("问题整理和网站检查", "问题可以打标签、批量放入或拆成一组，也可以检查网站能不能被 AI 读到"),
        line("优先支持", `自助使用优先响应，工作日 ${ENTERPRISE_SUPPORT.responseHoursWorkdays} 小时内回复；每月报告解读 ${ENTERPRISE_SUPPORT.reportReviewsPerMonth} 次`),
      ]
      : [
        line(`${money(cap)} questions`, `Estimated on 2 Chinese AIs checked daily, ${money(plan.credits)} credits a month`),
        line("Daily or weekly", "Switch to weekly when the question list is long"),
        line("Suggestions are not capped", "There is no weekly cap"),
        line("Competitor gaps and cited pages", "Where a competitor showed up and you did not, and whether a cited page is yours"),
        line("Share of voice and brand profile", "Who is mentioned more, and the praise or criticism"),
        line("Put your name on the report", "The table and the PDF use your name"),
        line("Add more credits", `${money(plan.extraCredits)} at a time`),
        line("Report data file", `${money(plan.apiPerMonth)} fetches a month; an MCP connection is not open yet`),
        line("Visit counting (tag)", `Up to ${visitsLabel(plan.analyticsPerMonth, lang)} visits a month, plus a CSV export`),
        line("Question lists and the site check", "Tag questions, paste a list, or split them, and check whether an AI can read the site"),
        line("Priority support", `Self-serve with priority replies within ${ENTERPRISE_SUPPORT.responseHoursWorkdays} hours on workdays; ${ENTERPRISE_SUPPORT.reportReviewsPerMonth} report reviews a month`),
      ],
  }[plan.id] || [];
  return {
    pitch,
    heading,
    items,
    amount: zh ? `¥${money(plan.priceCny)}` : `$${money(plan.priceUsd)}`,
    unit: zh ? "/ 月" : "/ month",
    annualAmount: zh ? `¥${money(Math.round(plan.priceCny * 12 * (1 - BILLING.annualOff)))}` : `$${money(Math.round(plan.priceUsd * 12 * (1 - BILLING.annualOff)))}`,
    annualUnit: zh ? "/ 年" : "/ year",
    sub: zh
      ? [`$${money(plan.priceUsd)} / 月 · 年付省 15% · 免费试用 ${BILLING.trialDays} 天`]
      : [`¥${money(plan.priceCny)} / month`, `15% off yearly · ${BILLING.trialDays}-day free trial`],
    annualSub: zh
      ? [`$${money(Math.round(plan.priceUsd * 12 * (1 - BILLING.annualOff)))} / 年 · 已省 15% · 免费试用 ${BILLING.trialDays} 天`]
      : [`¥${money(Math.round(plan.priceCny * 12 * (1 - BILLING.annualOff)))} / year`, `15% saved · ${BILLING.trialDays}-day free trial`],
    badge: plan.featured ? (zh ? "推荐" : "Recommended") : "",
  };
}

export function onceCard(lang = "zh") {
  const zh = lang !== "en";
  return {
    pitch: zh ? "只查一次公开页面。" : "One check of a public page.",
    items: zh
      ? [
        line("只查一次", "一次完整诊断"),
        line("怎么改", "每一条都写成能照着做的步骤"),
        line("不按月开通", "查完这一次就结束"),
        line("7 天内订阅可抵扣", "付款后 7 天内买订阅，首期抵扣本次按次金额（同币种、只抵一次）"),
      ]
      : [
        line("One check", "A full diagnosis of a public page"),
        line("What to change", "Each point is written as a step you can follow"),
        line("Not a monthly plan", "It does not repeat on its own"),
        line("Credited if you subscribe within 7 days", "Buy a subscription within 7 days and the one-time fee comes off the first period (same currency, once only)"),
      ],
    amount: zh ? `¥${money(ONCE.priceCny)}` : `$${money(ONCE.priceUsd)}`,
    unit: zh ? "/ 次" : "once",
    sub: zh ? `$${money(ONCE.priceUsd)}` : `¥${money(ONCE.priceCny)}`,
  };
}

export function planComparison(lang = "zh") {
  const zh = lang !== "en";
  const plans = PLANS;
  const cap = (plan) => money(promptCap({ planId: plan.id, engines: REFERENCE_ENGINES, frequency: "daily" }));
  const yes = "✓";
  const no = "—";
  const tips = (plan) => (Number.isFinite(plan.tipsPerWeek) ? (zh ? `${plan.tipsPerWeek} 条` : String(plan.tipsPerWeek)) : (zh ? "不限" : "Not capped"));
  const row = (name, cells) => ({ name, cells });
  return {
    title: zh ? "完整功能对照表" : "Full comparison",
    link: zh ? "查看完整功能对照" : "See the full comparison",
    headers: zh
      ? ["功能", "轻量版", "标准版", "进阶版", "企业版", "按次诊断"]
      : ["Feature", "Lite", "Standard", "Premium", "Enterprise", "One-time"],
    rows: [
      row(zh ? "免费试用 7 天" : "7-day free trial", [yes, yes, yes, yes, no]),
      row(zh ? "年付省 15%" : "15% off when paid yearly", [yes, yes, yes, yes, no]),
      row(zh ? "每天自动再查" : "Checks again every day", [yes, yes, yes, yes, no]),
      row(zh ? "每天可放的问题（按 2 家中文 AI、每天查、每题问 3 次估算）" : "Questions a day (estimated on 2 Chinese AIs, checked daily, 3 samples each)", plans.map(cap).concat(no)),
      row(zh ? "每月额度" : "Credits a month", plans.map((plan) => money(plan.credits)).concat(no)),
      row(zh ? "额度按 AI 加权（中文 1、联网 2–4），每题问 3 次按 2 倍计" : "Credits weighted by AI (Chinese 1, search-backed 2-4); 3 samples count as 2x", [yes, yes, yes, yes, no]),
      row(zh ? "可选 AI（共 7 家，含 4 家中文 AI）" : "AIs to choose from (7 total, 4 of them Chinese)", plans.map(() => (zh ? "最多 7 家" : "Up to 7")).concat(no)),
      row(zh ? "可以改成每周查" : "Can switch to weekly", plans.map((plan) => (plan.frequencies.includes("weekly") ? yes : no)).concat(no)),
      row(zh ? "每周建议" : "Suggestions a week", plans.map(tips).concat(no)),
      row(zh ? "可见度指数" : "Visibility index", [yes, yes, yes, yes, no]),
      row(zh ? "情感：是夸还是批评" : "Praise or criticism", [yes, yes, yes, yes, no]),
      row(zh ? "声量份额" : "Share of voice", [no, no, yes, yes, no]),
      row(zh ? "品牌画像" : "Brand profile", [no, no, yes, yes, no]),
      row(zh ? "竞品出现了、你没有" : "A competitor showed up and you did not", [no, yes, yes, yes, no]),
      row(zh ? "引用来源，并标出是不是你的网站" : "Cited pages, marked as yours or not", [no, yes, yes, yes, no]),
      row(zh ? "问题打标签、批量放入" : "Tag questions, or paste a list", [no, no, no, yes, no]),
      row(zh ? "从一个词拆出问题" : "Turn a keyword into questions", [no, no, no, yes, no]),
      row(zh ? "把一个问题再拆开" : "Split one question further", [no, no, no, yes, no]),
      row(zh ? "检查网站能不能被 AI 读到" : "Check whether an AI can read the site", [yes, yes, yes, yes, yes]),
      row(zh ? "报告换成自己的名字" : "Put your own name on the report", [yes, yes, yes, yes, no]),
      row(zh ? "导出表格和 PDF" : "Export a table or a PDF", [yes, yes, yes, yes, yes]),
      row(zh ? "品牌、竞品、人数、国家和语言不限" : "No cap on brands, competitors, people, countries, or languages", [yes, yes, yes, yes, no]),
      row(zh ? "监测项目" : "Monitoring projects", plans.map((plan) => (plan.workspaces === 1 ? (zh ? "1 个" : "1") : (zh ? "不限" : "Not capped"))).concat(no)),
      row(zh ? "加购额度" : "Extra credits", plans.map((plan) => (plan.extraCredits ? money(plan.extraCredits) : no)).concat(no)),
      row(zh ? "报告数据文件，每月可取次数" : "Report data file, fetches a month", plans.map((plan) => (plan.apiPerMonth ? money(plan.apiPerMonth) : no)).concat(no)),
      row(zh ? "MCP 接入（尚未开放）" : "MCP connection (not open yet)", [no, no, no, no, no]),
      row(zh ? "访客埋点计数，每月上限（含 AI 引荐与爬虫分类）" : "Visit counting by tag, monthly cap (with AI referral and crawler classification)", plans.map((plan) => (plan.analyticsPerMonth ? visitsLabel(plan.analyticsPerMonth, lang) : no)).concat(no)),
      row(zh ? "CSV 表格（可导入 Looker Studio）" : "CSV table (import into Looker Studio)", plans.map((plan) => (plan.looker ? yes : no)).concat(no)),
      row(zh ? "只查一次公开页面" : "One check of a public page", [no, no, no, no, yes]),
      row(zh ? "写出每一条该怎么改" : "Writes what to change, point by point", [no, no, no, no, yes]),
      row(zh ? "不会自己再查" : "Does not repeat on its own", [no, no, no, no, yes]),
      row(zh ? "7 天内订阅抵扣按次费" : "One-time fee credited within 7 days", [no, no, no, no, yes]),
      row(zh ? "优先支持" : "Priority support", [no, no, no, zh ? `优先响应 / 每月解读 ${ENTERPRISE_SUPPORT.reportReviewsPerMonth} 次` : `Priority replies / ${ENTERPRISE_SUPPORT.reportReviewsPerMonth} reviews a month`, no]),
    ],
  };
}
