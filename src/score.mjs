/**
 * Page-readiness score from codes the diagnoser actually emits.
 * llms.txt is not scored. A check with no pass and no counted fail is
 * unknown: it leaves both the points and the denominator.
 * A JavaScript-shell absence (facts.jsRendered) is unverified, so it is
 * not counted as a failure.
 */

import { AI_BOTS } from "./limits.mjs";
import { parseRobots, ruleFor } from "./robots.mjs";

const SOFT = new Set(["title-long", "meta-long", "h1-multiple"]);

const CHECKS = [
  { id: "robots", dim: "crawl", weight: 14, pass: ["robots-open"], fail: ["robots-blocks", "page-blocked"] },
  { id: "http", dim: "crawl", weight: 8, pass: ["http-ok"], fail: ["http-status"] },
  { id: "sitemap", dim: "crawl", weight: 8, pass: ["sitemap-ok"], fail: ["sitemap-missing", "sitemap-invalid"] },
  { id: "title", dim: "structure", weight: 9, pass: ["title-ok"], fail: ["title-missing", "title-long"] },
  { id: "meta", dim: "structure", weight: 8, pass: ["meta-ok"], fail: ["meta-missing", "meta-long"] },
  { id: "h1", dim: "structure", weight: 8, pass: ["h1-ok"], fail: ["h1-missing", "h1-multiple"] },
  { id: "audience", dim: "answer", weight: 10, pass: ["audience-ok"], fail: ["audience-gap"] },
  { id: "faq", dim: "answer", weight: 10, pass: ["faq-ok"], fail: ["faq-gap"] },
  { id: "jsonld", dim: "answer", weight: 5, pass: ["jsonld-ok"], fail: ["jsonld-invalid", "jsonld-absent"] },
  { id: "trust", dim: "trust", weight: 10, pass: ["trust-ok"], fail: ["trust-missing"] },
  { id: "canonical", dim: "trust", weight: 4, pass: ["canonical-ok"], fail: ["canonical-missing", "canonical-invalid"] },
  { id: "html", dim: "tech", weight: 6, pass: ["html-size-ok"], fail: ["html-heavy"] },
];

const DIMS = ["crawl", "structure", "answer", "trust", "tech"];

const COPY = {
  zh: {
    title: "页面就绪度",
    subtitle: "满分 100。这是已验证检查项的完成度，不是排名预测，也不代表被 AI 引用的概率。",
    detailTitle: "分数的去向",
    previousWord: "上次",
    lowNote: "已验证的权重不到一半，这个分数只按读到的项目计算。",
    bands: { good: "较好", fair: "有改进空间", poor: "问题较多", none: "证据不足" },
    states: { pass: "通过", partial: "部分", fail: "未通过", unknown: "待验证" },
    dims: {
      crawl: "可抓取性",
      structure: "页面结构",
      answer: "答案就绪度",
      trust: "可信信号",
      tech: "技术健康",
    },
    checks: {
      robots: "抓取规则",
      http: "页面能否打开",
      sitemap: "网站地图",
      title: "网页标题",
      meta: "网页简介",
      h1: "主标题",
      audience: "目标客户原文",
      faq: "问题原文",
      jsonld: "结构化数据",
      trust: "关于、联系或隐私",
      canonical: "正本网址",
      html: "页面体积",
    },
    matrixTitle: "AI 爬虫在 robots.txt 里的规则",
    matrixNote: "按 robots.txt 对根路径 / 的规则判断，不是真实抓取测试，也不代表这些产品是否引用你。",
    matrixStates: { allowed: "未禁止", blocked: "已禁止", unknown: "未读到" },
  },
  en: {
    title: "Page readiness",
    subtitle: "Out of 100. This is how complete the verified checks are. It is not a ranking prediction, and it does not mean an AI product will cite you.",
    detailTitle: "Where the points went",
    previousWord: "Previous",
    lowNote: "Verified checks cover less than half the weight. The score uses only items that could be read.",
    bands: { good: "Good", fair: "Room to improve", poor: "Many issues", none: "Not enough evidence" },
    states: { pass: "Pass", partial: "Partial", fail: "Not passed", unknown: "Not yet verified" },
    dims: {
      crawl: "Crawlability",
      structure: "Page structure",
      answer: "Answer readiness",
      trust: "Trust signals",
      tech: "Technical health",
    },
    checks: {
      robots: "Crawler rules",
      http: "Page opens",
      sitemap: "Site map",
      title: "Page title",
      meta: "Short summary",
      h1: "Main heading",
      audience: "Customer phrase",
      faq: "Question text",
      jsonld: "Structured data",
      trust: "About, contact, or privacy",
      canonical: "Official URL",
      html: "Page size",
    },
    matrixTitle: "AI crawler rules in robots.txt",
    matrixNote: "Judged from the robots.txt rule for the root path /. This is not a live fetch test, and it does not mean these products cite you.",
    matrixStates: { allowed: "Not blocked", blocked: "Blocked", unknown: "Not read" },
  },
};

function text(lang) {
  return COPY[lang] || COPY.zh;
}

function codeOf(item) {
  if (typeof item === "string") return item;
  return String(item?.code || "");
}

function countedFail(item, failSet) {
  const code = codeOf(item);
  if (!failSet.has(code)) return false;
  if (item && typeof item === "object" && item.facts?.jsRendered) return false;
  return true;
}

function formatNum(value) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function bandFor(total) {
  if (total == null) return "none";
  if (total >= 85) return "good";
  if (total >= 60) return "fair";
  return "poor";
}

function coverageLine(knownCount, unknownCount, coverage, lang) {
  if (lang === "en") {
    return `${knownCount} verified, ${unknownCount} not yet verified (${coverage}% of the weight covered)`;
  }
  return `已验证 ${knownCount} 项，待验证 ${unknownCount} 项（覆盖 ${coverage}% 的权重）`;
}

export function computeScore(input, lang = "zh") {
  const copy = text(lang);
  const findings = Array.isArray(input?.findings) ? input.findings : [];
  const passSet = new Set((Array.isArray(input?.passes) ? input.passes : []).map(codeOf).filter(Boolean));
  if (input?.homeStatus === 200) passSet.add("http-ok");

  const judged = CHECKS.map((check) => {
    const failSet = new Set(check.fail);
    const failCodes = findings.filter((item) => countedFail(item, failSet)).map(codeOf);
    const hard = failCodes.some((code) => !SOFT.has(code));
    const soft = failCodes.some((code) => SOFT.has(code));
    const passed = check.pass.some((code) => passSet.has(code));
    let state = "unknown";
    let earned = null;
    if (hard) {
      state = "fail";
      earned = 0;
    } else if (soft) {
      state = "partial";
      earned = check.weight / 2;
    } else if (passed) {
      state = "pass";
      earned = check.weight;
    }
    return {
      id: check.id,
      dim: check.dim,
      label: copy.checks[check.id],
      state,
      stateLabel: copy.states[state],
      earned,
      weight: check.weight,
      points: state === "unknown" ? "—" : `${formatNum(earned)}/${check.weight}`,
    };
  });

  let earnedSum = 0;
  let knownWeight = 0;
  let knownCount = 0;
  let unknownCount = 0;
  for (const check of judged) {
    if (check.state === "unknown") {
      unknownCount += 1;
      continue;
    }
    knownCount += 1;
    knownWeight += check.weight;
    earnedSum += check.earned;
  }

  const total = knownWeight === 0 ? null : Math.round((earnedSum / knownWeight) * 100);
  const band = bandFor(total);
  const verifyLabel = lang === "en" ? "To verify" : "待验证";
  const dimensions = DIMS.map((id) => {
    const checks = judged.filter((check) => check.dim === id);
    const known = checks.filter((check) => check.state !== "unknown");
    const weight = known.reduce((sum, check) => sum + check.weight, 0);
    const earned = known.reduce((sum, check) => sum + check.earned, 0);
    const bar = weight === 0 ? 0 : Math.max(0, Math.min(100, Math.round((earned / weight) * 100)));
    return {
      id,
      label: copy.dims[id],
      earned,
      weight,
      points: known.length === 0 ? verifyLabel : `${formatNum(earned)}/${weight}`,
      bar,
      checks,
    };
  });

  return {
    total,
    band,
    bandLabel: copy.bands[band],
    coverage: knownWeight,
    knownCount,
    unknownCount,
    lowCoverage: knownWeight < 50,
    title: copy.title,
    subtitle: copy.subtitle,
    note: copy.subtitle,
    coverageLine: coverageLine(knownCount, unknownCount, knownWeight, lang === "en" ? "en" : "zh"),
    lowNote: copy.lowNote,
    detailTitle: copy.detailTitle,
    previousWord: copy.previousWord,
    dimensions,
  };
}

function matrixState(robots, bot) {
  if (!robots || robots.uncertain) return "unknown";
  if (robots.missing) return "allowed";
  const result = ruleFor(robots, bot, "/");
  if (!result || result.uncertain) return "unknown";
  return result.allowed ? "allowed" : "blocked";
}

export function botMatrixFromStates(stateOf, lang = "zh", bots = AI_BOTS) {
  const copy = text(lang);
  const list = Array.isArray(bots) && bots.length ? bots : AI_BOTS;
  return {
    title: copy.matrixTitle,
    note: copy.matrixNote,
    bots: list.map((name) => {
      const raw = stateOf(name);
      const state = raw === "allowed" || raw === "blocked" || raw === "unknown" ? raw : "unknown";
      return { name, state, stateLabel: copy.matrixStates[state] };
    }),
  };
}

export function buildBotMatrix(robots, lang = "zh", bots = AI_BOTS) {
  let doc = robots;
  if (typeof robots === "string") doc = parseRobots(robots);
  return botMatrixFromStates((bot) => matrixState(doc, bot), lang, bots);
}
