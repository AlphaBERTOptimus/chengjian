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
  const cap = promptCap({ planId: plan.id, engines: 4, frequency: "daily" });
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
        line("每天自动查", `${money(cap)} 个问题，每天查一次`),
        line("4 家 AI", "看你的品牌有没有被提到"),
        line(`每月 ${money(plan.credits)} 个额度`, "1 个问题在 1 家 AI 上查 1 次算 1 个"),
        line("可见度和情感", "AI 怎么说你，是夸还是批评"),
        line(`每周 ${plan.tipsPerWeek} 条建议`, "告诉你先改哪里"),
        line("报告可导出", "可以换成你的名字，表格和 PDF"),
      ]
      : [
        line("Checked every day", `${money(cap)} questions, once a day`),
        line("4 AIs", "See whether your brand is mentioned"),
        line(`${money(plan.credits)} credits a month`, "1 credit is 1 question checked once on 1 AI"),
        line("Visibility and sentiment", "How an AI talks about you: praise or criticism"),
        line(`${plan.tipsPerWeek} suggestions a week`, "What to change first"),
        line("Export the report", "Use your own name, as a table or a PDF"),
      ],
    standard: zh
      ? [
        line(`${money(cap)} 个问题`, `每天查，每月 ${money(plan.credits)} 个额度`),
        line("建议不限条数", "不再卡在每周 3 条"),
        line("监测项目不限个数", "几个品牌都能盯"),
        line("竞品对比", "列出竞品出现了、你没出现的问题"),
        line("引用来源", "标出是不是你的网站，并按次数排列"),
        line("可以加购额度", `一次加 ${money(plan.extraCredits)} 个`),
        line("访客统计", `AI 来访和带来的访客，每月 ${visitsLabel(plan.analyticsPerMonth, lang)}`),
        line("Looker Studio", "导出一份可以拉到看板的表格"),
      ]
      : [
        line(`${money(cap)} questions`, `Checked daily, ${money(plan.credits)} credits a month`),
        line("Suggestions are not capped", "No longer limited to 3 a week"),
        line("Projects are not capped", "Watch more than one brand"),
        line("Competitor gaps", "Lists questions where a competitor showed up and you did not"),
        line("Cited pages", "Marked as yours or not, ranked by how often they appear"),
        line("Add more credits", `${money(plan.extraCredits)} at a time`),
        line("Visit counts", `AI visits and visitors an AI sends, ${visitsLabel(plan.analyticsPerMonth, lang)} a month`),
        line("Looker Studio", "Export a table you can pull into a board"),
      ],
    premium: zh
      ? [
        line(`${money(cap)} 个问题`, `每月 ${money(plan.credits)} 个额度`),
        line("可以每天查，也可以每周查", "按你想盯的节奏来"),
        line("建议不限条数", "查完就给，不卡在每周 3 条"),
        line("竞品对比", "列出竞品出现了、你没出现的问题"),
        line("引用来源", "标出是不是你的网站，并按次数排列"),
        line("声量份额和品牌画像", "你和竞品谁被提到更多，以及夸你和批你的话"),
        line("报告换成你的品牌", "表格和 PDF 都可以用你的名字"),
        line("可以加购额度", `一次加 ${money(plan.extraCredits)} 个`),
        line("给别的软件取数", `每月 ${money(plan.mcpPerMonth)} 次`),
        line("访客统计", `每月 ${visitsLabel(plan.analyticsPerMonth, lang)}，并可导出给 Looker Studio`),
      ]
      : [
        line(`${money(cap)} questions`, `${money(plan.credits)} credits a month`),
        line("Daily or weekly", "Pick the pace you want to watch"),
        line("Suggestions are not capped", "They are not held to 3 a week"),
        line("Competitor gaps", "Lists questions where a competitor showed up and you did not"),
        line("Cited pages", "Marked as yours or not, ranked by how often they appear"),
        line("Share of voice and brand profile", "Who is mentioned more, and which sentences praise or criticise you"),
        line("Put your name on the report", "The table and the PDF can use your name"),
        line("Add more credits", `${money(plan.extraCredits)} at a time`),
        line("A feed for other software", `${money(plan.mcpPerMonth)} times a month`),
        line("Visit counts", `${visitsLabel(plan.analyticsPerMonth, lang)} a month, and a table for Looker Studio`),
      ],
    enterprise: zh
      ? [
        line(`${money(cap)} 个问题`, `每月 ${money(plan.credits)} 个额度`),
        line("可以每天查，也可以每周查", "问题多的时候可以改成每周"),
        line("建议不限条数", "不卡每周条数"),
        line("竞品对比和引用来源", "竞品出现了你没有，并标出是不是你的网站"),
        line("声量份额和品牌画像", "谁被提到更多，以及夸和批"),
        line("报告换成你的品牌", "表格和 PDF 用你的名字"),
        line("可以加购额度", `一次加 ${money(plan.extraCredits)} 个`),
        line("给别的软件取数", `每月 ${money(plan.mcpPerMonth)} 次`),
        line("访客统计", `每月 ${visitsLabel(plan.analyticsPerMonth, lang)}，并可导出给 Looker Studio`),
        line("问题整理和网站检查", "问题可以打标签、批量放入或拆成一组，也可以检查网站能不能被 AI 读到"),
      ]
      : [
        line(`${money(cap)} questions`, `${money(plan.credits)} credits a month`),
        line("Daily or weekly", "Switch to weekly when the question list is long"),
        line("Suggestions are not capped", "There is no weekly cap"),
        line("Competitor gaps and cited pages", "Where a competitor showed up and you did not, and whether a cited page is yours"),
        line("Share of voice and brand profile", "Who is mentioned more, and the praise or criticism"),
        line("Put your name on the report", "The table and the PDF use your name"),
        line("Add more credits", `${money(plan.extraCredits)} at a time`),
        line("A feed for other software", `${money(plan.mcpPerMonth)} times a month`),
        line("Visit counts", `${visitsLabel(plan.analyticsPerMonth, lang)} a month, and a table for Looker Studio`),
        line("Question lists and the site check", "Tag questions, paste a list, or split them, and check whether an AI can read the site"),
      ],
  }[plan.id] || [];
  return {
    pitch,
    heading,
    items,
    amount: zh ? `¥${money(plan.priceCny)}` : `$${money(plan.priceUsd)}`,
    unit: zh ? "/ 月" : "/ month",
    sub: zh
      ? [`$${money(plan.priceUsd)} / 月 · 年付省 15% · 免费试用 ${BILLING.trialDays} 天`]
      : [`¥${money(plan.priceCny)} / month`, `15% off yearly · ${BILLING.trialDays}-day free trial`],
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
      ]
      : [
        line("One check", "A full diagnosis of a public page"),
        line("What to change", "Each point is written as a step you can follow"),
        line("Not a monthly plan", "It does not repeat on its own"),
      ],
    amount: zh ? `¥${money(ONCE.priceCny)}` : `$${money(ONCE.priceUsd)}`,
    unit: zh ? "/ 次" : "once",
    sub: zh ? `$${money(ONCE.priceUsd)}` : `¥${money(ONCE.priceCny)}`,
  };
}

export function planComparison(lang = "zh") {
  const zh = lang !== "en";
  const plans = PLANS;
  const cap = (plan) => money(promptCap({ planId: plan.id, engines: 4, frequency: "daily" }));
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
      row(zh ? "4 家 AI、每天可放的问题" : "Questions a day with 4 AIs", plans.map(cap).concat(no)),
      row(zh ? "每月额度" : "Credits a month", plans.map((plan) => money(plan.credits)).concat(no)),
      row(zh ? "1 个额度 = 1 个问题在 1 家 AI 上查 1 次" : "1 credit = 1 question, once, on 1 AI", [yes, yes, yes, yes, no]),
      row(zh ? "可以改成每周查" : "Can switch to weekly", plans.map((plan) => (plan.frequencies.includes("weekly") ? yes : no)).concat(no)),
      row(zh ? "每周建议" : "Suggestions a week", plans.map(tips).concat(no)),
      row(zh ? "可见度指数" : "Visibility index", [yes, yes, yes, yes, no]),
      row(zh ? "情感：是夸还是批评" : "Praise or criticism", [yes, yes, yes, yes, no]),
      row(zh ? "声量份额" : "Share of voice", [yes, yes, yes, yes, no]),
      row(zh ? "品牌画像" : "Brand profile", [yes, yes, yes, yes, no]),
      row(zh ? "竞品出现了、你没有" : "A competitor showed up and you did not", [yes, yes, yes, yes, no]),
      row(zh ? "引用来源，并标出是不是你的网站" : "Cited pages, marked as yours or not", [yes, yes, yes, yes, no]),
      row(zh ? "问题打标签、批量放入" : "Tag questions, or paste a list", [yes, yes, yes, yes, no]),
      row(zh ? "从一个词拆出问题" : "Turn a keyword into questions", [yes, yes, yes, yes, no]),
      row(zh ? "把一个问题再拆开" : "Split one question further", [yes, yes, yes, yes, no]),
      row(zh ? "检查网站能不能被 AI 读到" : "Check whether an AI can read the site", [yes, yes, yes, yes, yes]),
      row(zh ? "报告换成自己的名字" : "Put your own name on the report", [yes, yes, yes, yes, no]),
      row(zh ? "导出表格和 PDF" : "Export a table or a PDF", [yes, yes, yes, yes, yes]),
      row(zh ? "品牌、竞品、人数、国家和语言不限" : "No cap on brands, competitors, people, countries, or languages", [yes, yes, yes, yes, no]),
      row(zh ? "监测项目" : "Monitoring projects", plans.map((plan) => (plan.workspaces === 1 ? (zh ? "1 个" : "1") : (zh ? "不限" : "Not capped"))).concat(no)),
      row(zh ? "加购额度" : "Extra credits", plans.map((plan) => (plan.extraCredits ? money(plan.extraCredits) : no)).concat(no)),
      row(zh ? "给别的软件取数，每月次数" : "A feed for other software, times a month", plans.map((plan) => (plan.mcpPerMonth ? money(plan.mcpPerMonth) : no)).concat(no)),
      row(zh ? "AI 来访和 AI 带来的访客，每月" : "AI visits and visitors an AI sends, a month", plans.map((plan) => (plan.analyticsPerMonth ? visitsLabel(plan.analyticsPerMonth, lang) : no)).concat(no)),
      row(zh ? "可以接到 Looker Studio" : "Connects to Looker Studio", plans.map((plan) => (plan.looker ? yes : no)).concat(no)),
      row(zh ? "只查一次公开页面" : "One check of a public page", [no, no, no, no, yes]),
      row(zh ? "写出每一条该怎么改" : "Writes what to change, point by point", [no, no, no, no, yes]),
      row(zh ? "不会自己再查" : "Does not repeat on its own", [no, no, no, no, yes]),
    ],
  };
}
