/**
 * Deeper report layer, benchmarked against leading GEO tools
 * (Profound citation coverage, Otterly gap analysis, domestic
 * source-authority tiers): citation coverage, substitution rate and
 * competitor-win questions, untracked competitor discovery, source
 * authority tiers, recommendation reasons, and sampling stability.
 * Pure functions over stored answers. Anything that cannot be computed
 * from the stored data returns null / empty and is labeled 未测 in the
 * report — no number is invented.
 */

import { ATTRIBUTES, extractAttributes } from "./geo-metrics.mjs";

const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);

// ---- 1. Citation coverage ------------------------------------------------
// Share of search-backed answers that cite the brand's own site at least
// once (Profound-style coverage), distinct from citation share (own pages
// among all cited pages). Competitors use the same denominator.
export function citationCoverage(project, answers, helpers) {
  const search = (answers || []).filter((row) => row.collection === "search");
  const pool = search.length ? search : (answers || []).filter((row) => (row.citations || []).length);
  if (!pool.length) {
    return { measured: false, searchAnswers: 0, ownAnswers: 0, ownRate: null, anyRate: null, competitors: [] };
  }
  let ownAnswers = 0;
  let anyAnswers = 0;
  const rivalAnswers = new Map();
  for (const row of pool) {
    const kinds = new Set();
    for (const raw of row.citations || []) {
      const url = helpers.normalizeCitationUrl(raw);
      if (!url) continue;
      const { kind, competitor } = helpers.citationKind(new URL(url).hostname, project);
      kinds.add(kind);
      if (kind === "competitor" && competitor) kinds.add(`rival:${competitor}`);
    }
    if (kinds.size) anyAnswers += 1;
    if (kinds.has("yours")) ownAnswers += 1;
    for (const key of kinds) {
      if (key.startsWith("rival:")) {
        const name = key.slice(6);
        rivalAnswers.set(name, (rivalAnswers.get(name) || 0) + 1);
      }
    }
  }
  return {
    measured: true,
    searchAnswers: pool.length,
    ownAnswers,
    ownRate: pct(ownAnswers, pool.length),
    anyRate: pct(anyAnswers, pool.length),
    competitors: (project.competitors || []).map((name) => ({
      name,
      answers: rivalAnswers.get(name) || 0,
      rate: pct(rivalAnswers.get(name) || 0, pool.length),
    })),
  };
}

// ---- 2. Substitution rate / competitor-win questions ---------------------
// Answers where a tracked competitor appears and the brand does not,
// overall and per question (ranked by how often the brand is absent).
export function substitution(project, answers) {
  const total = (answers || []).length;
  let substituted = 0;
  const byPrompt = new Map();
  for (const row of answers || []) {
    const rivals = row.competitors || [];
    const item = byPrompt.get(row.prompt) || {
      prompt: row.prompt, asked: 0, absent: 0, rivals: new Map(), engines: new Set(),
    };
    item.asked += 1;
    if (!row.mentioned && rivals.length) {
      substituted += 1;
      item.absent += 1;
      item.engines.add(row.engineName || row.engine || "");
      for (const rival of rivals) item.rivals.set(rival, (item.rivals.get(rival) || 0) + 1);
    }
    byPrompt.set(row.prompt, item);
  }
  const questions = [...byPrompt.values()]
    .filter((item) => item.absent > 0)
    .map((item) => ({
      prompt: item.prompt,
      asked: item.asked,
      absent: item.absent,
      absentRate: pct(item.absent, item.asked),
      rivals: [...item.rivals.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      engines: [...item.engines].filter(Boolean),
    }))
    .sort((a, b) => b.absent - a.absent || b.absentRate - a.absentRate || a.prompt.localeCompare(b.prompt));
  return { total, substituted, rate: pct(substituted, total), questions };
}

// ---- 3. Untracked competitor discovery -----------------------------------
// Rule-based extraction of company-like names in answers that are not the
// brand and not on the tracked competitor list. Conservative on purpose:
// a name must look like a company (industry suffix) and appear in at
// least two answers. Labeled as rule-extracted candidates in the report.
const ZH_SUFFIX = "(?:照明|灯饰|灯具|科技|电子|集团|公司|银行|保险|酒店|宾馆|汽车|教育|培训|地产|家居|家具|医疗|健康|食品|服装|品牌)";
const ZH_NAME = new RegExp(`([\\u4e00-\\u9fff]{2,5}${ZH_SUFFIX})`, "g");
const EN_NAME = /\b([A-Z][A-Za-z0-9&.-]+(?: [A-Z][A-Za-z0-9&.-]+){0,2} (?:Lighting|Tech|Technologies|Group|Bank|Insurance|Hotels?|Motors|Education|Electronics))\b/g;
const GENERIC = ["中国", "国内", "知名", "其他", "推荐", "比如", "例如", "包括", "还有", "以及", "可以", "选择", "考虑", "供应商", "厂家", "制造商", "品牌方", "这家", "一家", "多家", "各家", "行业", "市场", "客户", "用户", "产品", "服务", "业务", "公司介绍"];

function cleanCandidate(name, tracked) {
  let value = String(name || "").trim();
  for (const word of GENERIC) {
    if (value.startsWith(word) && value.length > word.length + 2) value = value.slice(word.length);
  }
  if (value.length < 4) return "";
  const lower = value.toLowerCase();
  if (tracked.some((item) => item && (lower.includes(item.toLowerCase()) || item.toLowerCase().includes(lower)))) return "";
  if (GENERIC.some((word) => value === word)) return "";
  return value;
}

export function unknownCompetitors(project, answers, helpers) {
  const tracked = [...helpers.brandNames(project), ...(project.competitors || [])];
  const found = new Map();
  for (const row of answers || []) {
    const text = String(row.text || "");
    if (!text) continue;
    const inAnswer = new Set();
    for (const pattern of [ZH_NAME, EN_NAME]) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const name = cleanCandidate(match[1], tracked);
        if (name) inAnswer.add(name);
      }
    }
    for (const name of inAnswer) {
      const item = found.get(name) || { name, answers: 0, engines: new Set(), example: "" };
      item.answers += 1;
      item.engines.add(row.engineName || row.engine || "");
      if (!item.example) {
        const sentence = text.split(/(?<=[。！？.!?])/).map((s) => s.trim()).find((s) => s.includes(name));
        item.example = (sentence || "").slice(0, 160);
      }
      found.set(name, item);
    }
  }
  return [...found.values()]
    .filter((item) => item.answers >= 2)
    .map((item) => ({ name: item.name, answers: item.answers, engines: [...item.engines].filter(Boolean), example: item.example }))
    .sort((a, b) => b.answers - a.answers || a.name.localeCompare(b.name))
    .slice(0, 10);
}

// ---- 4. Source authority tiers -------------------------------------------
// Cited pages classified the way domestic leaders do: encyclopedia /
// media / institution count as authoritative; own and competitor pages
// are shown separately so the authority share is not inflated by them.
export const SOURCE_TIERS = [
  { id: "encyclopedia", zh: "百科", en: "Encyclopedia" },
  { id: "media", zh: "媒体", en: "Media" },
  { id: "institution", zh: "机构", en: "Institution" },
  { id: "own", zh: "自有官网", en: "Your site" },
  { id: "competitor", zh: "竞品官网", en: "Competitor sites" },
  { id: "social", zh: "社交/问答", en: "Social / Q&A" },
  { id: "directory", zh: "行业目录/平台", en: "Directories / platforms" },
  { id: "other", zh: "其他", en: "Other" },
];

const TIER_HOSTS = [
  ["encyclopedia", /(^|\.)(wikipedia\.org|baike\.baidu\.com|baike\.com|britannica\.com|wikidata\.org)$/],
  ["social", /(^|\.)(zhihu\.com|xiaohongshu\.com|weibo\.com|reddit\.com|youtube\.com|facebook\.com|linkedin\.com|quora\.com|douyin\.com|bilibili\.com|tieba\.baidu\.com)$/],
  ["directory", /(^|\.)(alibaba\.com|made-in-china\.com|globalsources\.com|thomasnet\.com|1688\.com|hc360\.com|dhgate\.com|amazon\.[a-z.]+|ebay\.[a-z.]+|yelp\.com|tripadvisor\.[a-z.]+|booking\.com|ctrip\.com|expedia\.[a-z.]+)$/],
  ["media", /(^|\.)(xinhuanet\.com|people\.com\.cn|chinadaily\.com\.cn|caixin\.com|yicai\.com|36kr\.com|huxiu\.com|thepaper\.cn|bbc\.[a-z.]+|cnn\.com|reuters\.com|bloomberg\.com|forbes\.com|wsj\.com|nytimes\.com|ft\.com|cnbc\.com|techcrunch\.com)$/],
];

export function sourceTier(host, kind) {
  if (kind === "yours") return "own";
  if (kind === "competitor") return "competitor";
  const clean = String(host || "").toLowerCase();
  for (const [tier, pattern] of TIER_HOSTS) if (pattern.test(clean)) return tier;
  if (/\.(gov|gov\.cn|edu|edu\.cn|ac\.[a-z]+)$/.test(clean) || /(^|\.)(who\.int|imf\.org|worldbank\.org|oecd\.org|iso\.org)$/.test(clean)) return "institution";
  if (/(^|\.)(news|media|daily|times|post|journal|herald|tribune)[a-z0-9-]*\./.test(clean) || /news\./.test(clean)) return "media";
  if (/(directory|listing|supplier|wholesale|marketplace)/.test(clean)) return "directory";
  return "other";
}

export function sourceAuthority(project, answers, helpers) {
  const counts = new Map(SOURCE_TIERS.map((tier) => [tier.id, 0]));
  let total = 0;
  for (const row of answers || []) {
    for (const raw of row.citations || []) {
      const url = helpers.normalizeCitationUrl(raw);
      if (!url) continue;
      const host = new URL(url).hostname;
      const { kind } = helpers.citationKind(host, project);
      const tier = sourceTier(host, kind);
      counts.set(tier, counts.get(tier) + 1);
      total += 1;
    }
  }
  const authoritative = (counts.get("encyclopedia") || 0) + (counts.get("media") || 0) + (counts.get("institution") || 0);
  const thirdParty = total - (counts.get("own") || 0) - (counts.get("competitor") || 0);
  return {
    measured: total > 0,
    total,
    tiers: SOURCE_TIERS.map((tier) => ({ ...tier, count: counts.get(tier.id) || 0, share: pct(counts.get(tier.id) || 0, total) })),
    authoritative,
    authoritativeShare: pct(authoritative, total),
    authoritativeOfThirdParty: pct(authoritative, thirdParty),
    thirdParty,
  };
}

// ---- 5. Recommendation reasons -------------------------------------------
// Why AIs recommend the brand vs competitors: positive attribute mentions
// grouped into reason classes (reuses the brand-perception channel).
// Shares are of all positive reason mentions on each side.
const REASON_LABELS = {
  value: { zh: "价格/性价比", en: "Price / value" },
  certification: { zh: "认证齐全", en: "Certification" },
  leadtime: { zh: "交期快", en: "Fast lead time" },
  quality: { zh: "质量好", en: "Quality" },
  service: { zh: "服务响应", en: "Service" },
  moq: { zh: "起订灵活", en: "Flexible MOQ" },
  scale: { zh: "工厂实力", en: "Factory scale" },
  export: { zh: "出口经验", en: "Export experience" },
};

function reasonShares(attributeRows) {
  const positives = new Map();
  let total = 0;
  for (const item of attributeRows || []) {
    if (!REASON_LABELS[item.id] || !item.positive) continue;
    positives.set(item.id, (positives.get(item.id) || 0) + item.positive);
    total += item.positive;
  }
  return {
    total,
    rows: ATTRIBUTES.map((attr) => ({
      id: attr.id,
      label: REASON_LABELS[attr.id],
      count: positives.get(attr.id) || 0,
      share: pct(positives.get(attr.id) || 0, total),
    })).filter((row) => row.count > 0).sort((a, b) => b.count - a.count),
  };
}

export function recommendationReasons(project, answers, helpers, summaryParts = {}) {
  const brand = reasonShares(summaryParts.attributes || extractAttributes(
    (answers || []).filter((row) => row.mentioned)
      .flatMap((row) => helpers.brandSentences(row.text || row.sentence || "", helpers.brandNames(project))),
  ));
  const rivalRows = summaryParts.competitorAttributes
    ? summaryParts.competitorAttributes.flatMap((group) => group.attributes)
    : (project.competitors || []).flatMap((rival) => extractAttributes(
      (answers || []).flatMap((row) => helpers.brandSentences(row.text || "", [rival])),
    ));
  const competitors = reasonShares(rivalRows);
  return { measured: brand.total > 0 || competitors.total > 0, brand, competitors };
}

// ---- 6. Sampling stability ------------------------------------------------
// Same question on the same AI sampled repeatedly: how often the
// mentioned / not-mentioned outcome agrees, plus a plain-language margin
// around the headline visibility rate. Small samples swing — say so.
export function samplingStability(answers) {
  const total = (answers || []).length;
  const mentioned = (answers || []).filter((row) => row.mentioned).length;
  const groups = new Map();
  for (const row of answers || []) {
    const key = `${row.prompt}\u0000${row.engine || row.engineName || ""}`;
    const group = groups.get(key) || { samples: 0, mentioned: 0 };
    group.samples += 1;
    if (row.mentioned) group.mentioned += 1;
    groups.set(key, group);
  }
  const repeated = [...groups.values()].filter((group) => group.samples >= 2);
  const consistent = repeated.filter((group) => group.mentioned === 0 || group.mentioned === group.samples).length;
  const visibility = total ? mentioned / total : 0;
  const margin = total ? Math.round(1.96 * Math.sqrt((visibility * (1 - visibility)) / total) * 100) : null;
  return {
    answers: total,
    questions: new Set((answers || []).map((row) => row.prompt)).size,
    engines: new Set((answers || []).map((row) => row.engine || row.engineName || "")).size,
    groups: groups.size,
    repeatedGroups: repeated.length,
    consistentGroups: consistent,
    consistencyRate: pct(consistent, repeated.length),
    samplesPerGroup: groups.size ? Math.round((total / groups.size) * 10) / 10 : null,
    visibilityRate: pct(mentioned, total),
    marginPoints: margin,
  };
}

export function depthMetrics(project, answers, helpers, summaryParts = {}) {
  return {
    citationCoverage: citationCoverage(project, answers, helpers),
    substitution: substitution(project, answers),
    unknownCompetitors: unknownCompetitors(project, answers, helpers),
    sourceAuthority: sourceAuthority(project, answers, helpers),
    recommendationReasons: recommendationReasons(project, answers, helpers, summaryParts),
    sampling: samplingStability(answers),
    period: periodComparison(answers),
    riskySources: riskySources(project, answers, helpers, summaryParts.factCheck),
    sellingPoints: sellingPointDelivery(project, answers),
    comparisonWin: comparisonWinRate(project, answers, helpers),
  };
}

// ---- 7. Period-over-period change （环比） --------------------------------
// Latest 7 days of sampling vs the 7 days before, anchored on the most
// recent answer day. Small periods are labeled, never hidden.
function periodStats(rows) {
  const asked = rows.length;
  const mentioned = rows.filter((row) => row.mentioned).length;
  const rivalHits = rows.reduce((n, row) => n + (row.competitors || []).length, 0);
  const placed = rows.filter((row) => row.mentioned && Number.isFinite(row.mentionPosition));
  return {
    asked,
    visibility: pct(mentioned, asked),
    share: pct(mentioned, mentioned + rivalHits),
    avgPosition: placed.length ? Math.round((placed.reduce((n, row) => n + row.mentionPosition, 0) / placed.length) * 10) / 10 : null,
    winRate: pct(rows.filter((row) => row.mentioned && row.mentionPosition === 1).length, asked),
  };
}

export function periodComparison(answers) {
  const days = [...new Set((answers || []).map((row) => String(row.at || "").slice(0, 10)).filter(Boolean))].sort();
  if (!days.length) return { measured: false, current: null, previous: null, enough: false };
  const last = new Date(`${days[days.length - 1]}T00:00:00Z`).getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  const inWindow = (row, from, to) => {
    const at = new Date(`${String(row.at || "").slice(0, 10)}T00:00:00Z`).getTime();
    return Number.isFinite(at) && at >= from && at < to;
  };
  const currentRows = (answers || []).filter((row) => inWindow(row, last - 6 * dayMs, last + dayMs));
  const previousRows = (answers || []).filter((row) => inWindow(row, last - 13 * dayMs, last - 6 * dayMs));
  const current = periodStats(currentRows);
  const previous = periodStats(previousRows);
  const delta = (a, b) => (a == null || b == null ? null : Math.round((a - b) * 10) / 10);
  return {
    measured: previousRows.length > 0,
    enough: current.asked >= 10 && previous.asked >= 10,
    current: { ...current, from: new Date(last - 6 * dayMs).toISOString().slice(0, 10), to: days[days.length - 1] },
    previous: { ...previous, from: new Date(last - 13 * dayMs).toISOString().slice(0, 10), to: new Date(last - 7 * dayMs).toISOString().slice(0, 10) },
    delta: {
      visibility: delta(current.visibility, previous.visibility),
      share: delta(current.share, previous.share),
      avgPosition: delta(current.avgPosition, previous.avgPosition),
      winRate: delta(current.winRate, previous.winRate),
    },
  };
}

// ---- 8. Risky sources -----------------------------------------------------
// Cited pages tied to misstated facts or negative statements about the
// brand, ranked by citation count, each with a correction action.
export function riskySources(project, answers, helpers, factCheck) {
  const byUrl = new Map();
  const add = (row, risk, example) => {
    for (const raw of row.citations || []) {
      const url = helpers.normalizeCitationUrl(raw);
      if (!url) continue;
      const host = new URL(url).hostname;
      const { kind, competitor } = helpers.citationKind(host, project);
      const item = byUrl.get(url) || { url, host, kind, competitor, tier: sourceTier(host, kind), count: 0, risks: new Set(), examples: [] };
      item.count += 1;
      item.risks.add(risk);
      if (example && item.examples.length < 2 && !item.examples.includes(example)) item.examples.push(example);
      byUrl.set(url, item);
    }
  };
  for (const row of answers || []) {
    if (row.mentioned && row.sentiment === "negative") add(row, "negative", row.sentence || "");
  }
  for (const mis of factCheck?.misstatements || []) {
    const risk = mis.fact === "foundedYear" ? "stale" : "wrong-fact";
    for (const row of answers || []) {
      if (mis.sentence && String(row.text || "").includes(mis.sentence)) add(row, risk, mis.sentence);
    }
  }
  return [...byUrl.values()]
    .map((item) => ({ ...item, risks: [...item.risks] }))
    .sort((a, b) => b.count - a.count || a.url.localeCompare(b.url))
    .slice(0, 10);
}

// ---- 9. Selling-point delivery （卖点传达率） -------------------------------
// Of the selling points the brand wants repeated, how many actually show
// up in AI answers that mention the brand.
export function sellingPointDelivery(project, answers) {
  const points = (project.factCard?.sellingPoints || project.sellingPoints || [])
    .map((item) => String(item || "").trim()).filter(Boolean).slice(0, 20);
  if (!points.length) return { enabled: false, rate: null, delivered: 0, total: 0, rows: [], missing: [] };
  const brandAnswers = (answers || []).filter((row) => row.mentioned);
  const rows = points.map((point) => {
    // Match the point as written (spaces ignored) or a long keyword from
    // it. Short tokens like 交期 would also match 交期久 (a complaint),
    // which is the opposite of delivering the selling point.
    const squash = (value) => String(value || "").toLowerCase().replace(/\s+/g, "");
    const tokens = point.split(/[\s、，,；;：:（）()]+/).map((t) => t.trim()).filter((t) => t.length >= 3);
    const needles = [point, ...tokens].map(squash).filter(Boolean);
    const count = brandAnswers.filter((row) => {
      const text = squash(row.text || row.sentence || "");
      return needles.some((needle) => text.includes(needle));
    }).length;
    return { point, count, delivered: count > 0 };
  });
  const delivered = rows.filter((row) => row.delivered).length;
  return {
    enabled: true,
    rate: pct(delivered, rows.length),
    delivered,
    total: rows.length,
    brandAnswers: brandAnswers.length,
    rows,
    missing: rows.filter((row) => !row.delivered).map((row) => row.point),
  };
}

// ---- 10. Comparison win rate （对比胜出率） ---------------------------------
// In answers that name both the brand and a competitor (comparison
// questions especially), how often the brand is named before that
// competitor. Distinct from first-mention rate, which needs the brand
// to lead every tracked brand.
export function comparisonWinRate(project, answers, helpers) {
  const perRival = new Map((project.competitors || []).map((name) => [name, { name, both: 0, wins: 0 }]));
  for (const row of answers || []) {
    if (!row.mentioned || !row.text) continue;
    const positions = helpers.trackedPositions(row.text, project);
    const brandAt = positions.get("__brand");
    if (!Number.isFinite(brandAt)) continue;
    for (const rival of row.competitors || []) {
      const rivalAt = positions.get(rival);
      const bucket = perRival.get(rival);
      if (!bucket || !Number.isFinite(rivalAt)) continue;
      bucket.both += 1;
      if (brandAt < rivalAt) bucket.wins += 1;
    }
  }
  const rows = [...perRival.values()].map((item) => ({ ...item, rate: pct(item.wins, item.both) }));
  const both = rows.reduce((n, item) => n + item.both, 0);
  const wins = rows.reduce((n, item) => n + item.wins, 0);
  return { measured: both > 0, both, wins, rate: pct(wins, both), rivals: rows };
}
