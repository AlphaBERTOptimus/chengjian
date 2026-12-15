import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { askEngine } from "./ask-engine.mjs";
import { buyerContext } from "./monitor.mjs";
import { classifySentiment } from "./sentiment.mjs";
import { BILLING, SAMPLING, checksInPeriod, effectivePlanId, engineWeight, expiredMessage, overQuotaMessage, planById, promptCap, quotaView, runCredits } from "./plans.mjs";
import { newId, newToken } from "./store.mjs";

const BUNDLED_LATIN = fileURLToPath(new URL("./ui/fonts/DejaVuSans.ttf", import.meta.url));
const BUNDLED_CJK = fileURLToPath(new URL("./ui/fonts/DroidSansFallbackFull.ttf", import.meta.url));

// B2B / foreign-trade sentiment lexicon. Deliberately simple keyword matching
// (the methodology page says so); negative phrases are checked first so
// "不推荐" / "not recommended" never count as praise.
const GOOD = [
  "靠谱", "值得推荐", "推荐", "口碑好", "质量稳定", "质量好", "交期短", "交货快", "响应快",
  "性价比高", "价格有竞争力", "源头工厂", "实力强", "专业", "认证齐全", "售后好",
  "reliable", "trusted", "recommended", "good quality", "high quality", "fast delivery",
  "short lead time", "responsive", "competitive price", "good value", "well-known", "certified",
];
const BAD = [
  "不靠谱", "不推荐", "质量差", "交期久", "交期长", "交货慢", "响应慢", "投诉", "避雷",
  "售后差", "价格高", "太贵", "没实力", "不专业", "骗子",
  "unreliable", "not recommended", "poor quality", "late delivery", "slow delivery",
  "slow response", "complaints", "avoid", "overpriced", "too expensive", "scam",
];

export function monthOf(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

export function weekOf(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000);
  return `${date.getUTCFullYear()}-W${String(Math.ceil((day + start.getUTCDay() + 1) / 7)).padStart(2, "0")}`;
}

export function brandNames(project) {
  return [project.brand, ...(project.aliases || [])].map((item) => String(item || "").trim()).filter(Boolean);
}

export function mentionsAny(text, names) {
  const lower = String(text || "").toLowerCase();
  return (names || []).map((item) => String(item || "").trim()).filter((name) => name && lower.includes(name.toLowerCase()));
}

export function brandSentences(text, names) {
  return String(text || "")
    .split(/(?<=[。！？.!?])/)
    .map((item) => item.trim())
    .filter((item) => item && mentionsAny(item, names).length);
}

export function judgeSentence(sentence) {
  const text = String(sentence || "").toLowerCase();
  if (BAD.some((word) => text.includes(word))) return "negative";
  if (GOOD.some((word) => text.includes(word))) return "positive";
  return "neutral";
}

// Where the brand first appears relative to the tracked competitors:
// rank 1 means the brand is named before every competitor in the answer.
export function mentionPosition(text, names, competitors = []) {
  const lower = String(text || "").toLowerCase();
  const firstAt = (list) => {
    let best = -1;
    for (const name of list || []) {
      const at = lower.indexOf(String(name || "").trim().toLowerCase());
      if (at >= 0 && (best < 0 || at < best)) best = at;
    }
    return best;
  };
  const brandAt = firstAt(names);
  if (brandAt < 0) return { position: null, offset: null };
  let position = 1;
  for (const rival of competitors || []) {
    const at = firstAt([rival]);
    if (at >= 0 && at < brandAt) position += 1;
  }
  return { position, offset: brandAt };
}

// Rank of every tracked brand (own brand first key) by first mention in one
// answer. Brands not named are absent from the map, so averages over the
// map values only ever cover answers where the brand actually appeared.
export function trackedPositions(text, project) {
  const lower = String(text || "").toLowerCase();
  const firstAt = (list) => {
    let best = -1;
    for (const name of list || []) {
      const needle = String(name || "").trim().toLowerCase();
      if (!needle) continue;
      const at = lower.indexOf(needle);
      if (at >= 0 && (best < 0 || at < best)) best = at;
    }
    return best;
  };
  const entries = [];
  const brandAt = firstAt(brandNames(project));
  if (brandAt >= 0) entries.push({ key: "__brand", at: brandAt });
  for (const rival of project.competitors || []) {
    const at = firstAt([rival]);
    if (at >= 0) entries.push({ key: rival, at });
  }
  entries.sort((a, b) => a.at - b.at);
  const out = new Map();
  entries.forEach((item, index) => out.set(item.key, index + 1));
  return out;
}

function averagePosition(sum, count) {
  return count ? Math.round((sum / count) * 10) / 10 : null;
}

function cleanDomain(value) {
  return String(value || "").replace(/^https?:\/\//i, "").replace(/\/.*$/, "").replace(/^www\./i, "").toLowerCase();
}

// Classify a cited host as the user's own site, a tracked competitor's site,
// or a third party. Competitor domains come from project.competitorDomains
// ({ competitorName: domain }) when set; otherwise a Latin competitor name
// appearing in the host is the only signal we claim.
export function citationKind(host, project) {
  const clean = cleanDomain(host);
  const own = cleanDomain(project.domain);
  if (own && (clean === own || clean.endsWith(`.${own}`))) return { kind: "yours", competitor: "" };
  const mapped = project.competitorDomains || {};
  for (const rival of project.competitors || []) {
    const rivalDomain = cleanDomain(mapped[rival]);
    if (rivalDomain && (clean === rivalDomain || clean.endsWith(`.${rivalDomain}`))) {
      return { kind: "competitor", competitor: rival };
    }
    const token = String(rival || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (token.length >= 3 && clean.replace(/[^a-z0-9]/g, "").includes(token)) {
      return { kind: "competitor", competitor: rival };
    }
  }
  return { kind: "third-party", competitor: "" };
}

// Normalize a cited URL for aggregation: lowercase host, drop tracking
// parameters and fragments, keep the path that identifies the page.
export function normalizeCitationUrl(raw) {
  try {
    const url = new URL(String(raw || "").trim());
    if (!/^https?:$/.test(url.protocol)) return "";
    url.hostname = url.hostname.replace(/^www\./i, "").toLowerCase();
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|ref$|source$)/i.test(key)) url.searchParams.delete(key);
    }
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
    return url.toString();
  } catch {
    return "";
  }
}

export function blankProject(fields = {}) {
  const now = new Date();
  return {
    id: newId(),
    token: newToken(),
    ownerId: null,
    createdAt: now.toISOString(),
    trialEndsAt: new Date(now.getTime() + BILLING.trialDays * 24 * 60 * 60 * 1000).toISOString(),
    plan: "trial",
    billing: { status: "trialing", provider: null, currency: null, currentPeriodEnd: null },
    brand: "",
    aliases: [],
    domain: "",
    competitors: [],
    country: "美国",
    language: "英语",
    prompts: [],
    engines: [],
    frequency: "daily",
    reportName: "",
    onboardStep: 1,
    notices: [],
    month: monthOf(now),
    tipWeek: weekOf(now),
    checksUsed: 0,
    tipsMade: 0,
    mcpUsed: 0,
    apiUsed: 0,
    analyticsUsed: 0,
    extraCredits: 0,
    run: null,
    ...fields,
  };
}

export function rollCounters(project, now = new Date()) {
  const month = monthOf(now);
  const week = weekOf(now);
  if (project.month !== month) {
    project.month = month;
    project.checksUsed = 0;
    project.mcpUsed = 0;
    project.apiUsed = 0;
    project.analyticsUsed = 0;
  }
  if (project.tipWeek !== week) {
    project.tipWeek = week;
    project.tipsMade = 0;
  }
  return project;
}

export function fanOut(question) {
  const text = String(question || "").trim();
  if (!text) return [];
  return [
    { tag: "找供应商", text: `${text}，哪家可以供货` },
    { tag: "找厂家", text: `做${text}的厂家怎么挑` },
    { tag: "比较", text: `${text}，几家牌子差在哪` },
    { tag: "下单", text: `${text}，起订量和交期怎么问` },
  ];
}

export function brandPrompts(brand) {
  const name = String(brand || "").trim();
  if (!name) return [];
  return promptsFromKeyword(name).map((item) => ({ ...item, tag: `品牌·${item.tag}` }));
}

export function promptsFromKeyword(keyword) {
  const word = String(keyword || "").trim();
  if (!word) return [];
  return fanOut(`海外买家找${word}`);
}

export function addPromptLines(project, lines, tag = "导入") {
  rollCounters(project);
  const incoming = [];
  const seen = new Set();
  for (const line of lines) {
    const text = String(line?.text || line || "").trim();
    const lineTag = String(line?.tag || tag || "").trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    incoming.push({ text, tag: lineTag });
  }
  const have = new Set(project.prompts.map((item) => item.text));
  const fresh = incoming.filter((item) => !have.has(item.text));
  const view = quotaView({ ...project, extraCredits: project.extraCredits });
  const room = Math.max(0, view.promptCap - project.prompts.length);
  if (!fresh.length) return { ok: false, message: "这些问题已经在清单里了。", project };
  if (fresh.length > room) {
    const zh = project.language !== "en";
    const message = zh
      ? `这 ${fresh.length} 个问题放不进去。这一档还能再放 ${room} 个。一个都没加。`
      : `These ${fresh.length} questions do not fit. This plan can take ${room} more. None were added.`;
    return { ok: false, message, project };
  }
  for (const item of fresh) project.prompts.push({ id: newId(), text: item.text, tag: item.tag || "导入" });
  if (project.brand && project.competitors.length && project.prompts.length) project.onboardStep = Math.max(project.onboardStep || 1, 3);
  return { ok: true, message: "", project };
}

export function setEngines(project, engines, connectedIds) {
  const plan = planById(effectivePlanId(project));
  const picked = [...new Set(engines.map((item) => String(item || "").trim()).filter(Boolean))];
  const zh = project.language !== "en";
  if (picked.some((id) => !connectedIds.includes(id))) {
    return { ok: false, message: zh ? "有一家 AI 还没接上，选择里不会出现它。" : "One of those AIs is not connected, so it is not in the list.", project };
  }
  if (picked.length > plan.maxEngines) {
    return { ok: false, message: zh ? `这一档最多选 ${plan.maxEngines} 家 AI。` : `This plan can use ${plan.maxEngines} AIs.`, project };
  }
  const next = { ...project, engines: picked };
  const message = overQuotaMessage(quotaView(next), zh ? "zh" : "en");
  if (message) return { ok: false, message, project };
  project.engines = picked;
  return { ok: true, message: "", project };
}

export function setFrequency(project, frequency) {
  const plan = planById(effectivePlanId(project));
  const zh = project.language !== "en";
  if (!plan.frequencies.includes(frequency)) {
    return { ok: false, message: zh ? "这一档只能每天查。每周查要更高一档。" : "This plan checks daily. Weekly checks start on the higher plan.", project };
  }
  const next = { ...project, frequency };
  const message = overQuotaMessage(quotaView(next), zh ? "zh" : "en");
  if (message) return { ok: false, message, project };
  project.frequency = frequency;
  return { ok: true, message: "", project };
}

export function summarize(project, answers) {
  const names = brandNames(project);
  const competitors = project.competitors || [];
  const total = answers.length;
  const mentioned = answers.filter((item) => item.mentioned).length;
  let brandHits = 0;
  let rivalHits = 0;
  const rivalMentions = new Map();
  const rivalPositions = new Map();
  let positionSum = 0;
  let positionSamples = 0;
  const byEngine = new Map();
  const sentiment = { positive: 0, neutral: 0, negative: 0 };
  const sentimentMethods = { model: 0, lexicon: 0, unknown: 0 };
  const praise = [];
  const worry = [];
  const rivalNotes = [];
  const byPrompt = new Map();
  const byDay = new Map();
  for (const row of answers) {
    if (row.mentioned) brandHits += 1;
    // Share of voice (industry definition): brand mentions divided by all
    // tracked-brand mentions. Each competitor named in an answer counts once
    // for that answer, so three rivals in one answer add three.
    rivalHits += (row.competitors || []).length;
    for (const rival of row.competitors || []) rivalMentions.set(rival, (rivalMentions.get(rival) || 0) + 1);
    // Average mention position only covers answers where the brand appears;
    // unmentioned answers are excluded, never counted as last place.
    const positions = row.text ? trackedPositions(row.text, project) : new Map();
    const brandPosition = positions.get("__brand") ?? (row.mentioned ? row.mentionPosition : null);
    if (row.mentioned && Number.isFinite(brandPosition)) {
      positionSum += brandPosition;
      positionSamples += 1;
    }
    for (const rival of row.competitors || []) {
      const rivalPosition = positions.get(rival);
      if (!Number.isFinite(rivalPosition)) continue;
      const bucket = rivalPositions.get(rival) || { sum: 0, samples: 0 };
      bucket.sum += rivalPosition;
      bucket.samples += 1;
      rivalPositions.set(rival, bucket);
    }
    const engineKey = row.engine || "";
    const engineBucket = byEngine.get(engineKey) || { engine: engineKey, engineName: row.engineName || engineKey, collection: row.collection || "", asked: 0, mentioned: 0, rivalHits: 0, positionSum: 0, positionSamples: 0, citations: 0 };
    engineBucket.asked += 1;
    if (row.mentioned) engineBucket.mentioned += 1;
    if (row.mentioned && Number.isFinite(brandPosition)) {
      engineBucket.positionSum += brandPosition;
      engineBucket.positionSamples += 1;
    }
    engineBucket.citations += (row.citations || []).length;
    engineBucket.rivalHits += (row.competitors || []).length;
    byEngine.set(engineKey, engineBucket);
    if (row.mentioned && row.sentiment) {
      sentiment[row.sentiment] += 1;
      sentimentMethods[row.sentimentMethod === "model" ? "model" : row.sentimentMethod === "lexicon" ? "lexicon" : "unknown"] += 1;
    }
    if (row.mentioned && row.sentence && row.sentiment === "positive") praise.push(row.sentence);
    if (row.mentioned && row.sentence && row.sentiment === "negative") worry.push(row.sentence);
    if ((row.competitors || []).length && row.sentence) rivalNotes.push(row.sentence);
    const bucket = byPrompt.get(row.prompt) || { brand: false, rivals: new Set(), rivalAnswers: 0, asked: 0 };
    if (row.mentioned) bucket.brand = true;
    bucket.asked += 1;
    if ((row.competitors || []).length) bucket.rivalAnswers += 1;
    for (const name of row.competitors || []) bucket.rivals.add(name);
    byPrompt.set(row.prompt, bucket);
    const day = String(row.at || "").slice(0, 10);
    const point = byDay.get(day) || { day, asked: 0, mentioned: 0, positive: 0, negative: 0, brandHits: 0, rivalHits: 0, positionSum: 0, positionSamples: 0 };
    point.asked += 1;
    if (row.mentioned) {
      point.mentioned += 1;
      point.brandHits += 1;
      if (Number.isFinite(brandPosition)) {
        point.positionSum += brandPosition;
        point.positionSamples += 1;
      }
      if (row.sentiment === "positive") point.positive += 1;
      if (row.sentiment === "negative") point.negative += 1;
    }
    point.rivalHits += (row.competitors || []).length;
    byDay.set(day, point);
  }
  const gaps = [];
  for (const [prompt, bucket] of byPrompt) {
    if (!bucket.brand && bucket.rivals.size) {
      gaps.push({ prompt, rivals: [...bucket.rivals], rivalAnswers: bucket.rivalAnswers, asked: bucket.asked });
    }
  }
  gaps.sort((a, b) => b.rivalAnswers - a.rivalAnswers || a.prompt.localeCompare(b.prompt));
  // URL-level citation analysis: which exact pages get cited, whose they
  // are, for which prompts, at what citation position, and how that moves
  // over time. Model-memory engines return no citations; that is reported
  // as not applicable, never as zero performance.
  const hosts = new Map();
  const citedUrls = new Map();
  const citationsByPrompt = new Map();
  let citationTotal = 0;
  for (const row of answers) {
    const day = String(row.at || "").slice(0, 10);
    (row.citations || []).forEach((raw, index) => {
      const url = normalizeCitationUrl(raw);
      if (!url) return;
      const host = new URL(url).hostname;
      const { kind, competitor } = citationKind(host, project);
      citationTotal += 1;
      const hostItem = hosts.get(host) || { host, count: 0, kind, competitor };
      hostItem.count += 1;
      hosts.set(host, hostItem);
      const item = citedUrls.get(url) || {
        url, host, kind, competitor, count: 0, positionSum: 0,
        prompts: new Set(), engines: new Set(), firstSeen: day, lastSeen: day, byDay: new Map(),
      };
      item.count += 1;
      item.positionSum += index + 1;
      item.prompts.add(row.prompt);
      item.engines.add(row.engineName || row.engine || "");
      if (day && day < item.firstSeen) item.firstSeen = day;
      if (day && day > item.lastSeen) item.lastSeen = day;
      if (day) item.byDay.set(day, (item.byDay.get(day) || 0) + 1);
      citedUrls.set(url, item);
      const promptBucket = citationsByPrompt.get(row.prompt) || new Map();
      const promptItem = promptBucket.get(url) || { url, host, kind, competitor, count: 0, positionSum: 0 };
      promptItem.count += 1;
      promptItem.positionSum += index + 1;
      promptBucket.set(url, promptItem);
      citationsByPrompt.set(row.prompt, promptBucket);
    });
  }
  const domainRanks = [...hosts.values()].sort((a, b) => b.count - a.count || a.host.localeCompare(b.host));
  const citationUrls = [...citedUrls.values()]
    .map((item) => ({
      url: item.url,
      host: item.host,
      kind: item.kind,
      competitor: item.competitor,
      count: item.count,
      avgCitationPosition: averagePosition(item.positionSum, item.count),
      prompts: [...item.prompts],
      engines: [...item.engines].filter(Boolean),
      firstSeen: item.firstSeen,
      lastSeen: item.lastSeen,
      days: [...item.byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([day, count]) => ({ day, count })),
    }))
    .sort((a, b) => b.count - a.count || a.url.localeCompare(b.url));
  const promptCitations = [...citationsByPrompt.entries()]
    .map(([prompt, urls]) => ({
      prompt,
      urls: [...urls.values()]
        .map((item) => ({ ...item, avgCitationPosition: averagePosition(item.positionSum, item.count), positionSum: undefined }))
        .sort((a, b) => b.count - a.count || a.url.localeCompare(b.url)),
    }))
    .sort((a, b) => a.prompt.localeCompare(b.prompt));
  const days = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)).map((point) => ({
    ...point,
    visibility: point.asked ? Math.round((point.mentioned / point.asked) * 100) : 0,
    share: (point.brandHits + point.rivalHits) ? Math.round((point.brandHits / (point.brandHits + point.rivalHits)) * 100) : 0,
    avgPosition: averagePosition(point.positionSum, point.positionSamples),
  }));
  const allMentions = brandHits + rivalHits;
  return {
    asked: total,
    samples: total,
    prompts: byPrompt.size,
    brandMentions: brandHits,
    competitorMentions: rivalHits,
    competitorShares: [...rivalMentions.entries()]
      .map(([name, mentions]) => {
        const placed = rivalPositions.get(name) || { sum: 0, samples: 0 };
        return {
          name, mentions,
          share: allMentions ? Math.round((mentions / allMentions) * 100) : 0,
          avgPosition: averagePosition(placed.sum, placed.samples),
          positionSamples: placed.samples,
        };
      })
      .sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name)),
    byEngine: [...byEngine.values()]
      .map((item) => ({
        ...item,
        visibility: item.asked ? Math.round((item.mentioned / item.asked) * 100) : 0,
        share: (item.mentioned + item.rivalHits) ? Math.round((item.mentioned / (item.mentioned + item.rivalHits)) * 100) : 0,
        avgPosition: averagePosition(item.positionSum, item.positionSamples),
      }))
      .sort((a, b) => a.engineName.localeCompare(b.engineName)),
    visibility: total ? Math.round((mentioned / total) * 100) : 0,
    share: allMentions ? Math.round((brandHits / allMentions) * 100) : 0,
    avgPosition: averagePosition(positionSum, positionSamples),
    positionSamples,
    citationTotal,
    citationUrls,
    promptCitations,
    sentiment,
    sentimentMethods,
    gaps,
    praise: [...new Set(praise)].slice(0, 6),
    worry: [...new Set(worry)].slice(0, 6),
    rivalNotes: [...new Set(rivalNotes)].slice(0, 6),
    days,
    competitors,
    domainRanks,
  };
}

export function buildAdvice(project, summary) {
  const plan = planById(effectivePlanId(project));
  const zh = project.language !== "en";
  const room = Number.isFinite(plan.tipsPerWeek) ? plan.tipsPerWeek - (project.tipsMade || 0) : summary.gaps.length + summary.worry.length;
  if (room <= 0) {
    return {
      ok: false,
      message: zh ? "这一档本周的 3 条建议已经给过了。下周会再给。" : "This plan already gave its 3 suggestions this week. More come next week.",
      items: [],
    };
  }
  const domain = String(project.domain || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const page = domain ? `https://${domain}/` : "";
  const items = [];
  for (const gap of summary.gaps) {
    items.push({
      problem: zh
        ? `问「${gap.prompt}」时，${gap.rivals.join("、")}出现了，${project.brand || "你的品牌"}没有。`
        : `For “${gap.prompt}”, ${gap.rivals.join(", ")} showed up and ${project.brand || "your brand"} did not.`,
      impact: zh ? "买家先看见别人，询盘会落到别人那里。" : "Buyers see someone else first, so the inquiry goes to them.",
      fix: zh
        ? `把这条转给做网站的同事：在${page || "对应的页面"}用买家的原话写清产品、城市和怎么买。`
        : `Pass this to the person who edits the site: on ${page || "the matching page"}, use the buyer's own words for the product, the city, and how to buy.`,
    });
  }
  for (const sentence of summary.worry) {
    items.push({
      problem: zh ? `有一句提到品牌的话是在挑毛病：${sentence}` : `A sentence that names the brand complains: ${sentence}`,
      impact: zh ? "买家会拿这句话决定要不要继续问。" : "A buyer can use that sentence to decide not to ask.",
      fix: zh ? "在页面上把这件事讲清楚，比如交期、起订量、认证或售后，别等买家自己猜。" : "Explain that point on the page, such as lead time, minimum order, certification, or after-sales support.",
    });
  }
  const kept = items.slice(0, Math.max(0, room));
  return { ok: true, message: "", items: kept };
}

export function toCsv(project, answers) {
  const header = ["date", "question", "ai", "collection", "model", "sample", "country", "language", "mentioned", "mention_position", "sentiment", "sentiment_method", "sentiment_model", "competitors", "citations", "citation_kinds", "sentence", "answer"];
  const lines = [header.join(",")];
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  for (const row of answers) {
    const cited = (row.citations || []).map((raw) => normalizeCitationUrl(raw)).filter(Boolean);
    lines.push([
      row.at, row.prompt, row.engine, row.collection || "", row.model || "",
      row.sample ? `${row.sample}/${row.samplesTotal || SAMPLING.samplesPerCheck}` : "",
      row.country || "", row.language || "",
      row.mentioned ? "yes" : "no", row.mentionPosition ?? "", row.sentiment || "",
      row.sentimentMethod || "", row.sentimentModel || "",
      (row.competitors || []).join("|"), cited.join("|"),
      cited.map((url) => citationKind(new URL(url).hostname, project).kind).join("|"),
      row.sentence || "",
      row.text || "",
    ].map(cell).join(","));
  }
  const name = project.reportName || project.brand || "report";
  return { filename: `${name}.csv`, body: `\uFEFF${lines.join("\n")}\n` };
}

export function pushNotice(project, message) {
  const text = String(message || "").trim();
  if (!text) return;
  project.notices = [text, ...(project.notices || []).filter((item) => item !== text)].slice(0, 6);
}

export function reportLanguage(project) {
  const value = String(project?.language || "").trim().toLowerCase();
  return value === "en" || value === "english" ? "en" : "zh";
}

function firstExisting(paths) {
  return paths.find((item) => item && existsSync(item)) || "";
}

export function pdfFonts() {
  const latin = firstExisting([
    process.env.PDF_FONT_LATIN,
    BUNDLED_LATIN,
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
  ]);
  const cjk = firstExisting([
    process.env.PDF_FONT_CJK,
    BUNDLED_CJK,
    "/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf",
  ]);
  return { latin, cjk };
}

export function pdfLines(project, summary) {
  const zh = reportLanguage(project) !== "en";
  const name = project.reportName || project.brand || (zh ? "澄见" : "Chengjian");
  const lines = [project.sample ? `${name}  ${zh ? "示例" : "Sample"}` : name];
  if (!summary?.asked) {
    lines.push(zh ? "还没有结果" : "No results yet");
    return lines;
  }
  lines.push(
    zh ? `可见度 ${summary.visibility}%` : `Visibility ${summary.visibility}%`,
    zh ? `声量份额 ${summary.share}%（品牌提及占全部被监测品牌提及）` : `Share of voice ${summary.share}% (brand mentions of all tracked-brand mentions)`,
    zh
      ? `样本 ${summary.samples ?? summary.asked} 条回答（每题每家 AI 采样 ${SAMPLING.samplesPerCheck} 次）；联网型 AI 带引用，其余按模型记忆回答。方法见澄见方法论页。`
      : `${summary.samples ?? summary.asked} answers sampled (${SAMPLING.samplesPerCheck} per question per AI); search-backed AIs cite sources, others answer from model memory. See the methodology page.`,
    zh
      ? `平均提及位置 ${summary.avgPosition ?? "—"}（只算被提到的 ${summary.positionSamples ?? 0} 条回答，1 为最先被提到）`
      : `Average mention position ${summary.avgPosition ?? "—"} (over the ${summary.positionSamples ?? 0} answers that mention the brand; 1 is named first)`,
    zh
      ? `夸奖 ${summary.sentiment.positive}  平淡 ${summary.sentiment.neutral}  批评 ${summary.sentiment.negative}（模型判定 ${summary.sentimentMethods?.model ?? 0} 条，词表判定 ${summary.sentimentMethods?.lexicon ?? 0} 条）`
      : `Praise ${summary.sentiment.positive}  Plain ${summary.sentiment.neutral}  Criticism ${summary.sentiment.negative} (${summary.sentimentMethods?.model ?? 0} judged by model, ${summary.sentimentMethods?.lexicon ?? 0} by lexicon)`,
    ...((summary.citationUrls || []).slice(0, 5).map((item) => (
      zh
        ? `被引页面 ${item.url} · ${item.count} 次 · ${item.kind === "yours" ? "你的网站" : item.kind === "competitor" ? `竞品${item.competitor ? `（${item.competitor}）` : ""}` : "第三方"}`
        : `Cited page ${item.url} · ${item.count}x · ${item.kind === "yours" ? "your site" : item.kind === "competitor" ? `competitor${item.competitor ? ` (${item.competitor})` : ""}` : "third party"}`
    ))),
    ...(summary.gaps || []).slice(0, 8).map((gap) => (
      zh ? `竞品出现了、你没有：${gap.prompt}` : `A competitor showed up and you did not: ${gap.prompt}`
    )),
  );
  return lines;
}

function isCjk(ch) {
  const code = ch.codePointAt(0);
  return (code >= 0x2e80 && code <= 0x9fff)
    || (code >= 0x3000 && code <= 0x303f)
    || (code >= 0xf900 && code <= 0xfaff)
    || (code >= 0xff00 && code <= 0xffef)
    || (code >= 0x20000 && code <= 0x2fa1f);
}

function splitRuns(text) {
  const runs = [];
  for (const ch of String(text)) {
    const cjk = isCjk(ch);
    const last = runs.at(-1);
    if (last && last.cjk === cjk) last.text += ch;
    else runs.push({ cjk, text: ch });
  }
  return runs;
}

function bindFonts(doc, fonts) {
  const names = { latin: "", cjk: "" };
  if (fonts.latin) {
    doc.registerFont("pdf-latin", fonts.latin);
    names.latin = "pdf-latin";
  }
  if (fonts.cjk) {
    doc.registerFont("pdf-cjk", fonts.cjk);
    names.cjk = "pdf-cjk";
  }
  if (!names.latin) names.latin = names.cjk;
  if (!names.cjk) names.cjk = names.latin;
  return names;
}

function writeLine(doc, line, faces) {
  const runs = splitRuns(line);
  if (!runs.length) {
    doc.text("");
    return;
  }
  runs.forEach((run, index) => {
    const face = run.cjk ? faces.cjk : faces.latin;
    if (face) doc.font(face);
    doc.text(run.text, { continued: index < runs.length - 1 });
  });
}

export async function toPdf(project, summary) {
  const { default: PDFDocument } = await import("pdfkit");
  const fonts = pdfFonts();
  const lines = pdfLines(project, summary);
  const name = project.reportName || project.brand || "chengjian";
  const chunks = [];
  const doc = new PDFDocument({ margin: 50 });
  const faces = bindFonts(doc, fonts);
  doc.on("data", (chunk) => chunks.push(chunk));
  const done = new Promise((resolve) => doc.on("end", resolve));
  doc.fontSize(18);
  writeLine(doc, lines[0], faces);
  doc.moveDown();
  doc.fontSize(12);
  for (const line of lines.slice(1)) {
    writeLine(doc, line, faces);
    doc.moveDown(0.4);
  }
  doc.end();
  await done;
  return { filename: `${name}.pdf`, body: Buffer.concat(chunks) };
}

// Sentiment judging: a cheap configured model judges only the sentence that
// names the brand, batched and deduplicated, capped per run. The B2B lexicon
// is the fallback when no model is configured, the call fails, the model
// answer does not quote the sentence, or the cap is hit. Every row records
// which method judged it. No extra credits: at most SENTIMENT_MAX_PER_RUN
// short sentences in a few batched calls on the cheapest configured engine
// costs a fraction of one monitoring group, so it is absorbed.
export const SENTIMENT_MAX_PER_RUN = 60;
const SENTIMENT_BATCH = 20;

export function pickSentimentProvider(providers, env = process.env) {
  const wanted = String(env.SENTIMENT_PROVIDER || "").trim();
  const pool = (providers || []).filter((item) => item && item.key && item.model);
  if (!pool.length) return null;
  const base = (wanted && pool.find((item) => item.id === wanted))
    || [...pool].sort((a, b) => (a.creditWeight || engineWeight(a.id, a.search)) - (b.creditWeight || engineWeight(b.id, b.search)))[0];
  const model = String(env.SENTIMENT_MODEL || "").trim();
  return model ? { ...base, model } : base;
}

export async function judgeSentiments({ rows, project, provider, fetchImpl, env = process.env }) {
  const names = brandNames(project);
  const targets = rows.filter((row) => row.mentioned && row.sentence);
  for (const row of targets) {
    row.sentiment = judgeSentence(row.sentence);
    row.sentimentMethod = "lexicon";
    row.sentimentModel = "";
  }
  if (!provider || !targets.length) return { model: 0, lexicon: targets.length };
  const cap = Math.max(0, Number(env.SENTIMENT_MAX_PER_RUN) || SENTIMENT_MAX_PER_RUN);
  const unique = [...new Map(targets.map((row) => [row.sentence, row.sentence])).keys()].slice(0, cap);
  const judged = new Map();
  for (let start = 0; start < unique.length; start += SENTIMENT_BATCH) {
    const batch = unique.slice(start, start + SENTIMENT_BATCH);
    const excerpts = batch.map((sentence, index) => ({ id: `s${start + index}`, excerpt: sentence }));
    let result = null;
    try {
      result = await classifySentiment({
        excerpts,
        provider,
        lang: reportLanguage(project),
        fetchImpl,
        names,
      });
    } catch {
      result = null;
    }
    for (const item of result?.items || []) {
      const sentence = batch[Number(String(item.id).slice(1)) - start];
      if (sentence) judged.set(sentence, item.sentiment);
    }
  }
  let modelCount = 0;
  for (const row of targets) {
    const sentiment = judged.get(row.sentence);
    if (!sentiment) continue;
    row.sentiment = sentiment;
    row.sentimentMethod = "model";
    row.sentimentModel = provider.model || "";
    modelCount += 1;
  }
  return { model: modelCount, lexicon: targets.length - modelCount };
}

export async function runProject({ store, project, providers, fetchImpl, now = new Date(), sentimentProvider }) {
  rollCounters(project, now);
  const zh = project.language !== "en";
  const expired = expiredMessage(project, zh ? "zh" : "en", now);
  if (expired) {
    pushNotice(project, expired);
    await store.saveProject(project);
    return { ok: false, error: "expired", message: expired, project };
  }
  const view = quotaView(project, now);
  const blocked = overQuotaMessage(view, zh ? "zh" : "en");
  if (blocked) {
    pushNotice(project, blocked);
    await store.saveProject(project);
    return { ok: false, error: "quota", message: blocked, project };
  }
  if (!project.prompts.length) {
    const message = zh ? "还没有问题，所以没有开始查。" : "There are no questions yet, so nothing was checked.";
    pushNotice(project, message);
    await store.saveProject(project);
    return { ok: false, error: "empty", message, project };
  }
  const selected = (project.engines || []).map((id) => providers.find((item) => item.id === id)).filter(Boolean);
  if (!selected.length) {
    const message = zh ? "还没有接上可以问的 AI。接上之后，选择里才会出现。" : "No AI is connected yet. It shows up in the list after it is connected.";
    pushNotice(project, message);
    await store.saveProject(project);
    return { ok: false, error: "no-engine", message, project };
  }
  // Each question x engine is sampled SAMPLING.samplesPerCheck times and
  // charged SAMPLING.creditFactor x the engine weight for the group, so the
  // report can show an appearance rate instead of one noisy answer without
  // tripling the user's bill.
  const need = runCredits({ prompts: project.prompts.length, engines: selected });
  const left = view.credits - (project.checksUsed || 0);
  if (need > left) {
    const message = zh
      ? `这个月还剩 ${left} 个额度，这一轮要 ${need} 个（每题采样 ${SAMPLING.samplesPerCheck} 次、按 AI 加权），不够，所以没有开始。`
      : `${left} credits are left this month. This round needs ${need} (${SAMPLING.samplesPerCheck} samples per question, weighted by AI), so it did not start.`;
    pushNotice(project, message);
    await store.saveProject(project);
    return { ok: false, error: "quota", message, project };
  }
  const runId = newId();
  const total = project.prompts.length * selected.length * SAMPLING.samplesPerCheck;
  project.run = { id: runId, total, done: 0, status: "running" };
  await store.saveProject(project);
  const names = brandNames(project);
  const context = buyerContext({ country: project.country, language: project.language });
  const rows = [];
  let charged = 0;
  for (const prompt of project.prompts) {
    for (const provider of selected) {
      const weight = provider.creditWeight || engineWeight(provider.id, provider.search);
      const groupCredits = weight * SAMPLING.creditFactor;
      let groupAnswered = false;
      for (let sample = 1; sample <= SAMPLING.samplesPerCheck; sample += 1) {
        const asked = await askEngine({ provider, question: prompt.text, context, fetchImpl });
        if (asked.ok && String(asked.content || "").trim()) groupAnswered = true;
        const sentences = brandSentences(asked.content, names);
        const sentence = sentences[0] || "";
        const place = mentionPosition(asked.content, names, project.competitors || []);
        rows.push({
          id: newId(),
          projectId: project.id,
          runId,
          at: now.toISOString(),
          prompt: prompt.text,
          askedQuestion: prompt.text,
          buyerContext: context,
          country: project.country || "",
          language: project.language || "",
          tag: prompt.tag || "",
          engine: provider.id,
          engineName: provider.name?.zh || provider.name?.en || provider.id,
          model: provider.model || "",
          collection: provider.collection || (provider.search ? "search" : "memory"),
          sample,
          samplesTotal: SAMPLING.samplesPerCheck,
          credits: sample === 1 ? groupCredits : 0,
          text: asked.content || "",
          mentioned: mentionsAny(asked.content, names).length > 0,
          mentionPosition: place.position,
          mentionOffset: place.offset,
          competitors: mentionsAny(asked.content, project.competitors || []),
          citations: provider.id === "deepseek" ? [] : (asked.citations || []),
          sentiment: sentence ? judgeSentence(sentence) : "",
          sentimentMethod: sentence ? "lexicon" : "",
          sentimentModel: "",
          sentence,
        });
        project.run.done = rows.length;
        if (rows.length % 4 === 0) await store.saveProject(project);
      }
      // Only charge for a sample group that produced at least one answer.
      if (groupAnswered) charged += groupCredits;
    }
  }
  // Model sentiment judging after sampling; sentimentProvider === null
  // forces the lexicon, undefined auto-picks the cheapest configured engine.
  const judge = sentimentProvider === undefined ? pickSentimentProvider(providers) : sentimentProvider;
  await judgeSentiments({ rows, project, provider: judge, fetchImpl });
  await store.addAnswers(rows);
  project.checksUsed = (project.checksUsed || 0) + charged;
  project.run = { id: runId, total, done: rows.length, status: "done" };
  project.onboardStep = 4;
  await store.saveProject(project);
  return { ok: true, project, rows, charged };
}

export async function runDue({ store, providers, fetchImpl, now = new Date(), cap = 200 }) {
  const projects = await store.listProjects();
  const results = [];
  let started = 0;
  for (const project of projects) {
    rollCounters(project, now);
    if (project.frequency === "weekly" && now.getUTCDay() !== 1) {
      results.push({ id: project.id, ok: true, skipped: "weekly" });
      continue;
    }
    if (started >= cap) {
      const message = project.language === "en"
        ? "Today's monitoring limit is full, so this project was not checked."
        : "今天的监测次数已经到顶，这个项目这次没有查。";
      pushNotice(project, message);
      await store.saveProject(project);
      results.push({ id: project.id, ok: false, message });
      continue;
    }
    const result = await runProject({ store, project, providers, fetchImpl, now });
    if (result.ok) started += 1;
    results.push({ id: project.id, ok: result.ok, message: result.message || "" });
  }
  return results;
}

export function periodLabel(project, lang = "zh") {
  const planId = effectivePlanId(project);
  const plan = planById(planId);
  const times = checksInPeriod(project.frequency || "daily", planId);
  if (lang === "en") return planId === "trial" ? `${times}-day trial` : planId === "expired" ? "expired" : project.frequency === "weekly" ? "weekly" : "daily";
  if (planId === "trial") return `试用 ${times} 天`;
  if (planId === "expired") return "已到期";
  return project.frequency === "weekly" ? "每周查" : "每天查";
}
