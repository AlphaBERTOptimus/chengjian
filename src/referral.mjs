/**
 * AI referral attribution for the visit tag: classify where a visit came
 * from (AI answer engines vs search / social / direct / other) and count
 * AI crawler user-agents separately. Privacy: only the referrer HOST and
 * counters are stored on the project — never the full referrer URL, its
 * parameters, or any IP address.
 */

export const AI_SOURCES = [
  { id: "chatgpt", zh: "ChatGPT", en: "ChatGPT", hosts: [/(^|\.)chatgpt\.com$/, /(^|\.)chat\.openai\.com$/] },
  { id: "perplexity", zh: "Perplexity", en: "Perplexity", hosts: [/(^|\.)perplexity\.ai$/] },
  { id: "gemini", zh: "Gemini", en: "Gemini", hosts: [/(^|\.)gemini\.google\.com$/, /(^|\.)bard\.google\.com$/] },
  { id: "copilot", zh: "Copilot", en: "Copilot", hosts: [/(^|\.)copilot\.microsoft\.com$/, /(^|\.)bing\.com$/] },
  { id: "claude", zh: "Claude", en: "Claude", hosts: [/(^|\.)claude\.ai$/] },
  { id: "deepseek", zh: "DeepSeek", en: "DeepSeek", hosts: [/(^|\.)deepseek\.com$/] },
  { id: "doubao", zh: "豆包", en: "Doubao", hosts: [/(^|\.)doubao\.com$/] },
  { id: "kimi", zh: "Kimi", en: "Kimi", hosts: [/(^|\.)kimi\.com$/, /(^|\.)kimi\.moonshot\.cn$/] },
  { id: "qwen", zh: "通义千问", en: "Qwen", hosts: [/(^|\.)qianwen\.com$/, /(^|\.)tongyi\.aliyun\.com$/, /(^|\.)chat\.qwen\.ai$/] },
  { id: "yuanbao", zh: "腾讯元宝", en: "Tencent Yuanbao", hosts: [/(^|\.)yuanbao\.tencent\.com$/] },
  { id: "wenxin", zh: "文心一言", en: "ERNIE Bot", hosts: [/(^|\.)yiyan\.baidu\.com$/] },
  { id: "zhipu", zh: "智谱清言", en: "Zhipu ChatGLM", hosts: [/(^|\.)chatglm\.cn$/] },
  { id: "you", zh: "You.com", en: "You.com", hosts: [/(^|\.)you\.com$/] },
  { id: "poe", zh: "Poe", en: "Poe", hosts: [/(^|\.)poe\.com$/] },
];

const SEARCH_HOSTS = /(^|\.)(google\.[a-z.]+|baidu\.com|sogou\.com|so\.com|duckduckgo\.com|yahoo\.[a-z.]+|ecosia\.org|search\.brave\.com)$/;
const SOCIAL_HOSTS = /(^|\.)(facebook\.com|instagram\.com|linkedin\.com|twitter\.com|x\.com|youtube\.com|zhihu\.com|xiaohongshu\.com|weibo\.com|reddit\.com|tiktok\.com|douyin\.com|bilibili\.com)$/;

export function referrerHost(from) {
  try {
    return new URL(String(from || "")).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

// kind: ai | search | social | direct | other. Bing counts as Copilot/AI
// only when the referrer is the Copilot surface; plain bing.com search is
// search — handled by checking the AI list first with copilot host only.
export function classifyReferrer(from) {
  const host = referrerHost(from);
  if (!host) return { kind: "direct", source: "", host: "" };
  for (const source of AI_SOURCES) {
    if (source.id === "copilot" && host === "bing.com") continue;
    if (source.hosts.some((pattern) => pattern.test(host))) {
      return { kind: "ai", source: source.id, host };
    }
  }
  if (host === "bing.com" || SEARCH_HOSTS.test(host)) return { kind: "search", source: "", host };
  if (SOCIAL_HOSTS.test(host)) return { kind: "social", source: "", host };
  return { kind: "other", source: "", host };
}

export const AI_CRAWLERS = [
  ["GPTBot", /GPTBot/i],
  ["OAI-SearchBot", /OAI-SearchBot/i],
  ["ChatGPT-User", /ChatGPT-User/i],
  ["ClaudeBot", /ClaudeBot|anthropic-ai/i],
  ["Claude-User", /Claude-User/i],
  ["PerplexityBot", /PerplexityBot/i],
  ["Perplexity-User", /Perplexity-User/i],
  ["Bytespider", /Bytespider/i],
  ["Google-Extended", /Google-Extended/i],
  ["CCBot", /CCBot/i],
  ["Amazonbot", /Amazonbot/i],
  ["Applebot-Extended", /Applebot-Extended/i],
  ["Meta-ExternalAgent", /Meta-ExternalAgent|FacebookBot/i],
  ["cohere-ai", /cohere-ai/i],
  ["Diffbot", /Diffbot/i],
  ["YouBot", /YouBot/i],
  ["DeepSeekBot", /DeepSeekBot/i],
  ["Baiduspider", /Baiduspider/i],
];

export function classifyCrawler(userAgent) {
  const ua = String(userAgent || "");
  for (const [name, pattern] of AI_CRAWLERS) if (pattern.test(ua)) return name;
  return "";
}

function blankReferrals() {
  return { total: 0, ai: 0, search: 0, social: 0, direct: 0, other: 0, bySource: {}, byHost: {}, byDay: {}, crawlers: {}, crawlerTotal: 0, firstAt: "", lastAt: "" };
}

// Record one tag hit on the project. Crawler user-agents are counted
// separately and never as visits. Returns the classification so the
// caller can decide quota handling.
export function recordVisit(project, { from = "", userAgent = "", at = new Date() } = {}) {
  const refs = project.referrals && typeof project.referrals === "object" ? project.referrals : blankReferrals();
  project.referrals = refs;
  const stamp = at instanceof Date ? at.toISOString() : String(at || new Date().toISOString());
  const day = stamp.slice(0, 10);
  if (!refs.firstAt) refs.firstAt = stamp;
  refs.lastAt = stamp;
  const crawler = classifyCrawler(userAgent);
  if (crawler) {
    refs.crawlers[crawler] = (refs.crawlers[crawler] || 0) + 1;
    refs.crawlerTotal = (refs.crawlerTotal || 0) + 1;
    return { kind: "crawler", crawler, host: "" };
  }
  const { kind, source, host } = classifyReferrer(from);
  refs.total += 1;
  refs[kind] = (refs[kind] || 0) + 1;
  if (kind === "ai" && source) refs.bySource[source] = (refs.bySource[source] || 0) + 1;
  if (host && Object.keys(refs.byHost).length < 200) refs.byHost[host] = (refs.byHost[host] || 0) + 1;
  const point = refs.byDay[day] || { day, total: 0, ai: 0 };
  point.total += 1;
  if (kind === "ai") point.ai += 1;
  refs.byDay[day] = point;
  const days = Object.keys(refs.byDay).sort();
  while (days.length > 90) delete refs.byDay[days.shift()];
  return { kind, source, host };
}

export function referralSummary(project) {
  const refs = project?.referrals;
  if (!refs || (!refs.total && !refs.crawlerTotal)) {
    return { measured: false, total: 0, ai: 0, aiShare: null, sources: [], days: [], crawlers: [], crawlerTotal: 0, kinds: {} };
  }
  const labelOf = (id) => AI_SOURCES.find((item) => item.id === id) || { id, zh: id, en: id };
  return {
    measured: true,
    total: refs.total || 0,
    ai: refs.ai || 0,
    aiShare: refs.total ? Math.round(((refs.ai || 0) / refs.total) * 100) : null,
    kinds: { search: refs.search || 0, social: refs.social || 0, direct: refs.direct || 0, other: refs.other || 0 },
    sources: Object.entries(refs.bySource || {})
      .map(([id, count]) => ({ id, label: labelOf(id), count, share: refs.ai ? Math.round((count / refs.ai) * 100) : 0 }))
      .sort((a, b) => b.count - a.count),
    days: Object.values(refs.byDay || {}).sort((a, b) => a.day.localeCompare(b.day)),
    crawlers: Object.entries(refs.crawlers || {})
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    crawlerTotal: refs.crawlerTotal || 0,
    firstAt: refs.firstAt || "",
    lastAt: refs.lastAt || "",
  };
}
