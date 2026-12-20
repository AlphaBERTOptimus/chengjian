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
    title: "页面好不好被读懂",
    subtitle: "满分 100。看的是这一页写清楚了没有，不是你现在排第几。",
    detailTitle: "每一项怎么算",
    previousWord: "上次",
    lowNote: "这次只测了一部分，分数只按已测项算，未检测项不计分、不算通过；不能当成整页都较好。",
    bands: { good: "较好", fair: "有改进空间", poor: "问题较多", none: "还没看清", partial: "只测了一部分" },
    states: { pass: "写清楚了", partial: "还能再短一点", fail: "要改", unknown: "未检测" },
    dims: {
      crawl: "能不能被读到",
      structure: "标题写清楚了没有",
      answer: "能不能回答买家",
      trust: "让人放心的入口",
      tech: "页面是不是太长",
    },
    checks: {
      robots: "AI 能不能进来",
      http: "页面打不打得开",
      sitemap: "有没有网站地图",
      title: "网页标题",
      meta: "网页简介",
      h1: "大标题",
      audience: "有没有写卖给谁",
      faq: "有没有买家的问题",
      jsonld: "补充说明",
      trust: "关于、联系或隐私",
      canonical: "正式网址",
      html: "页面是不是太长",
    },
    matrixTitle: "这些 AI 能不能读到你的网站",
    matrixNote: "看的是网站有没有把它们挡在外面。挡在外面，它们就读不到你的页面。",
    matrixStates: { allowed: "可以读到", blocked: "挡在外面", unknown: "还没看清" },
  },
  en: {
    title: "Can this page be understood",
    subtitle: "Out of 100. This is whether the page says what you sell. It does not say what rank you have.",
    detailTitle: "How each part is counted",
    previousWord: "Last time",
    lowNote: "Only part of the page was checked. The score uses checked items only; unchecked items earn nothing and do not count as passed.",
    bands: { good: "Good", fair: "Room to improve", poor: "Many issues", none: "Not clear yet", partial: "Only partly checked" },
    states: { pass: "Clear", partial: "Could be shorter", fail: "Change this", unknown: "Not checked" },
    dims: {
      crawl: "Can it be read",
      structure: "Are the titles clear",
      answer: "Can it answer a buyer",
      trust: "Ways to trust you",
      tech: "Is the page too long",
    },
    checks: {
      robots: "Can AI get in",
      http: "Does the page open",
      sitemap: "Is there a site map",
      title: "Page title",
      meta: "Short summary",
      h1: "Main heading",
      audience: "Who you sell to",
      faq: "Buyer questions",
      jsonld: "Extra note",
      trust: "About, contact, or privacy",
      canonical: "The official address",
      html: "Is the page too long",
    },
    matrixTitle: "Which AIs can read your site",
    matrixNote: "This shows whether the site keeps them out. If they are kept out, they cannot read the page.",
    matrixStates: { allowed: "Can read", blocked: "Kept out", unknown: "Not clear yet" },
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
  const totalCount = knownCount + unknownCount;
  if (lang === "en") {
    return `Checked ${knownCount}/${totalCount} items this run; ${unknownCount} not checked (not read in full) and not scored.`;
  }
  return `本次只测了 ${knownCount}/${totalCount} 项，${unknownCount} 项未检测（没读完），未检测不计分。`;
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
  const lowCoverage = knownWeight < 50 || knownCount < CHECKS.length / 2;
  const band = total == null ? "none" : lowCoverage ? "partial" : bandFor(total);
  const verifyLabel = lang === "en" ? "Not checked" : "未检测";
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
    lowCoverage,
    title: copy.title,
    subtitle: copy.subtitle,
    note: lowCoverage ? copy.lowNote : copy.subtitle,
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
