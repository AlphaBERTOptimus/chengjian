/**
 * Buyer question bank: hand-written base questions per industry, each with
 * one of the six funnel intents, plus market / budget / scenario variables
 * that combine with every base question. The combination count shown on
 * the site is computed from the actual data below, never hard-coded:
 *   variants = sum over industries of base x (markets + budgets + scenarios)
 * A variant is a base question asked with one variable context filled in
 * (a target market, a budget tier, or a buyer scenario), which is exactly
 * what the picker generates when the user fills those fields.
 */
import { readFileSync } from "node:fs";
import { INTENT_IDS } from "./geo-metrics.mjs";

export const INDUSTRIES = [
  { id: "trade", zh: "外贸制造", en: "Export manufacturing" },
  { id: "hotel", zh: "酒店旅游", en: "Hotels & travel" },
  { id: "luxury", zh: "奢侈品零售", en: "Luxury retail" },
  { id: "finance", zh: "金融服务", en: "Financial services" },
  { id: "medical", zh: "医疗健康/医美", en: "Healthcare & aesthetics" },
  { id: "education", zh: "教育培训", en: "Education & training" },
  { id: "realestate", zh: "房地产", en: "Real estate" },
  { id: "auto", zh: "汽车", en: "Automotive" },
  { id: "dining", zh: "餐饮连锁", en: "Restaurant chains" },
  { id: "saas", zh: "SaaS/软件", en: "SaaS & software" },
  { id: "b2b", zh: "B2B 企业服务", en: "B2B services" },
  { id: "home", zh: "家居装修", en: "Home & renovation" },
];

// Variable contexts per industry. Markets are where the buyer sits,
// budgets are tiers the buyer states, scenarios are who is asking.
export const BANK_VARIABLES = {
  trade: {
    markets: ["the United States", "Germany", "the United Kingdom", "Australia", "Canada", "the UAE", "Saudi Arabia", "France", "the Netherlands", "Japan", "Brazil", "South Africa"],
    budgets: ["a first order under $5,000", "a $20,000 trial order", "a $100,000+ annual contract", "container-load volume"],
    scenarios: ["an Amazon seller", "a wholesale distributor", "a retail chain buyer", "a construction project contractor", "a dropshipping store owner", "a private-label brand"],
  },
  hotel: {
    markets: ["Shanghai", "Beijing", "Guangzhou", "Shenzhen", "Chengdu", "Hangzhou", "Sanya", "Tokyo", "Bangkok", "Singapore", "Dubai", "London"],
    budgets: ["under ¥500 a night", "¥800–1,200 a night", "¥2,000+ a night", "a corporate rate"],
    scenarios: ["a business trip", "a family holiday with two kids", "a honeymoon", "a wedding banquet", "a 200-person conference", "a long stay over a month"],
  },
  luxury: {
    markets: ["Shanghai", "Beijing", "Hong Kong", "Macau", "Tokyo", "Paris", "Dubai", "Singapore", "London", "New York"],
    budgets: ["under ¥10,000", "¥30,000–50,000", "¥100,000+", "a gift budget of ¥20,000"],
    scenarios: ["a gift for my mother", "a wedding purchase", "a first luxury purchase", "a collector looking at resale value", "a business client gift"],
  },
  finance: {
    markets: ["广州", "深圳", "上海", "北京", "杭州", "成都", "香港", "新加坡"],
    budgets: ["每月结余 5,000 元", "闲置资金 50 万元", "家庭年收入 60 万元", "首付预算 100 万元"],
    scenarios: ["30 岁双职工有娃家庭", "刚毕业的年轻人", "小微企业主", "临近退休人群", "跨境电商卖家", "自由职业者"],
  },
  medical: {
    markets: ["广州", "深圳", "上海", "北京", "成都", "杭州", "武汉", "西安"],
    budgets: ["预算 1 万元以内", "预算 3–5 万元", "预算 10 万元以上", "想走医保"],
    scenarios: ["第一次做医美", "备孕人群", "中老年父母", "上班族想周末做完周一上班", "给孩子看"],
  },
  education: {
    markets: ["广州", "深圳", "上海", "北京", "成都", "杭州", "南京", "武汉"],
    budgets: ["年预算 2 万元以内", "年预算 5 万元", "年预算 15 万元以上", "想分期付"],
    scenarios: ["孩子 5 岁", "孩子初二成绩中游", "高中生准备留学", "在职转行", "宝妈重返职场"],
  },
  realestate: {
    markets: ["广州", "深圳", "上海", "北京", "杭州", "成都", "苏州", "南京"],
    budgets: ["总价 200 万以内", "总价 400–600 万", "总价 1,000 万以上", "首付 80 万"],
    scenarios: ["刚需首套", "改善置换", "为孩子上学", "给父母养老", "投资出租"],
  },
  auto: {
    markets: ["广州", "深圳", "上海", "北京", "成都", "杭州", "重庆", "西安"],
    budgets: ["预算 10 万以内", "预算 15–20 万", "预算 30 万以上", "月供 3,000 以内"],
    scenarios: ["一家五口出行", "每天通勤 60 公里", "跑网约车", "新手第一辆车", "公司采购"],
  },
  dining: {
    markets: ["广州", "深圳", "上海", "北京", "成都", "长沙", "杭州", "武汉"],
    budgets: ["人均 50 元以内", "人均 100–150 元", "加盟预算 30 万", "加盟预算 80 万以上"],
    scenarios: ["朋友聚餐", "公司团建", "第一次创业加盟", "带老人孩子吃饭", "商务宴请"],
  },
  saas: {
    markets: ["China", "Southeast Asia", "the United States", "Europe", "the Middle East", "Latin America"],
    budgets: ["under ¥10,000 a year", "¥50,000 a year", "¥200,000+ a year", "per-seat pricing"],
    scenarios: ["a 20-person startup", "a 200-person company", "a factory with 3 plants", "a cross-border e-commerce team", "a company needing private deployment"],
  },
  b2b: {
    markets: ["广州", "深圳", "上海", "北京", "杭州", "成都", "苏州", "东莞"],
    budgets: ["年预算 5 万元以内", "年预算 20 万元", "按项目付费", "想先试一个月"],
    scenarios: ["初创公司", "年营收 5,000 万的工厂", "跨境电商公司", "连锁门店企业", "外资企业中国分公司"],
  },
  home: {
    markets: ["广州", "深圳", "上海", "北京", "成都", "杭州", "南京", "重庆"],
    budgets: ["装修预算 15 万", "装修预算 30–50 万", "装修预算 80 万以上", "只想局部翻新"],
    scenarios: ["90 平三房刚需", "140 平改善房", "老房翻新", "有老人和小孩", "婚房"],
  },
};

const cache = new Map();

export function loadIndustry(id) {
  if (cache.has(id)) return cache.get(id);
  let rows = [];
  try {
    rows = JSON.parse(readFileSync(new URL(`./question-bank/${id}.json`, import.meta.url), "utf8"));
  } catch {
    rows = [];
  }
  const clean = (Array.isArray(rows) ? rows : [])
    .filter((item) => item && String(item.text || "").trim() && INTENT_IDS.includes(item.intent))
    .map((item, index) => ({
      id: `${id}-${index + 1}`,
      industry: id,
      text: String(item.text).trim(),
      intent: item.intent,
      sub: String(item.sub || "").trim(),
      lang: item.lang === "en" ? "en" : "zh",
    }));
  cache.set(id, clean);
  return clean;
}

export function bankStats() {
  const industries = INDUSTRIES.map((industry) => {
    const base = loadIndustry(industry.id).length;
    const vars = BANK_VARIABLES[industry.id] || { markets: [], budgets: [], scenarios: [] };
    const variableCount = vars.markets.length + vars.budgets.length + vars.scenarios.length;
    return { ...industry, base, variableCount, variants: base * variableCount };
  });
  return {
    industries,
    baseTotal: industries.reduce((sum, item) => sum + item.base, 0),
    variantTotal: industries.reduce((sum, item) => sum + item.variants, 0),
  };
}

export function searchBank({ industry = "trade", intent = "", query = "", limit = 60 } = {}) {
  const needle = String(query || "").trim().toLowerCase();
  return loadIndustry(industry)
    .filter((item) => !intent || item.intent === intent)
    .filter((item) => !needle || item.text.toLowerCase().includes(needle) || item.sub.toLowerCase().includes(needle))
    .slice(0, limit);
}

// Fill {brand}/{city} placeholders and append one variable context when
// the user supplied market / budget / scenario values.
export function fillQuestion(item, { brand = "", city = "", market = "", budget = "", scenario = "" } = {}) {
  let text = String(item.text || "")
    .replaceAll("{brand}", brand || "{brand}")
    .replaceAll("{city}", city || market || "{city}");
  const context = [market, budget, scenario].map((value) => String(value || "").trim()).filter(Boolean);
  if (context.length) {
    text = item.lang === "en"
      ? `${text.replace(/[?.。]+$/, "")} (${context.join(", ")})?`
      : `${text.replace(/[？?。]+$/, "")}（${context.join("，")}）？`;
  }
  return text;
}

export function bankQuestionsByIds(ids) {
  const wanted = new Set(ids || []);
  const out = [];
  for (const industry of INDUSTRIES) {
    for (const item of loadIndustry(industry.id)) {
      if (wanted.has(item.id)) out.push(item);
    }
  }
  return out;
}
