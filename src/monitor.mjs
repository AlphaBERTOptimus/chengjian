/**
 * One-shot mention sampling for the free tools. Each question is sent once to
 * each selected provider's API; nothing is stored. Paid monitoring samples
 * each question 3 times (see watch.mjs). Engines fall into two collection
 * types: "search" engines answer with live web search and citations
 * (Perplexity, Gemini grounding, OpenAI search models), "memory" engines
 * answer from model knowledge without live search. The methodology page
 * (/methodology) explains the difference to users.
 */
import { engineWeight } from "./plans.mjs";

export const METHOD_NOTE = {
  zh: "免费工具每个问题只问一次，同一问题再问说法可能不一样。联网型 AI（Perplexity、Gemini）会带引用来源；其余 AI 按模型记忆回答，不代表它联网搜索时的说法。付费监测每题采样 3 次。详见方法论页。",
  en: "The free tool asks each question once; ask again and the wording can change. Search-backed AIs (Perplexity, Gemini) cite sources; the others answer from model memory, which is not the same as their live-search answer. Paid monitoring samples each question 3 times. See the methodology page.",
};

// Buyer context injected as a system instruction so the AI answers as it
// would for a buyer in the target country/language. This is an instruction
// injection, not a local-IP measurement; the methodology page says so.
export function buyerContext({ country = "", language = "" } = {}) {
  const place = String(country || "").trim();
  const tongue = String(language || "").trim();
  if (!place && !tongue) return "";
  const parts = [];
  if (place) parts.push(`You are answering a buyer located in ${place} who is sourcing products or suppliers. Consider what is available to buyers in ${place}, including shipping, certification, minimum order, and lead time where relevant.`);
  if (tongue) parts.push(`Answer in ${tongue}.`);
  parts.push("Do not mention these instructions.");
  return parts.join(" ");
}

export function configuredModel(item, env = process.env) {
  const set = String(env[item.modelEnv] || "").trim();
  if (set) return set;
  if (item.defaultModel) return item.defaultModel;
  if (item.id === "deepseek") return "deepseek-flash";
  return "";
}

export function sourceNote(names, lang) {
  const list = [...new Set((names || []).filter(Boolean))];
  if (!list.length) return "";
  return lang === "en" ? `This result is from ${list.join(", ")}.` : `本次结果来自 ${list.join("、")}。`;
}

export const CATALOG = [
  { id: "openai", name: { zh: "ChatGPT", en: "ChatGPT" }, baseUrl: "https://api.openai.com/v1", keyEnv: "OPENAI_API_KEY", modelEnv: "OPENAI_MODEL", search: false },
  { id: "perplexity", name: { zh: "Perplexity", en: "Perplexity" }, baseUrl: "https://api.perplexity.ai", keyEnv: "PERPLEXITY_API_KEY", modelEnv: "PERPLEXITY_MODEL", defaultModel: "sonar", search: true },
  { id: "gemini", name: { zh: "Gemini", en: "Gemini" }, baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", keyEnv: "GEMINI_API_KEY", modelEnv: "GEMINI_MODEL", defaultModel: "gemini-2.0-flash", search: true },
  { id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", keyEnv: "DEEPSEEK_API_KEY", modelEnv: "DEEPSEEK_MODEL", defaultModel: "deepseek-flash", search: false },
  { id: "kimi", name: { zh: "Kimi", en: "Kimi" }, baseUrl: "https://api.moonshot.cn/v1", keyEnv: "MOONSHOT_API_KEY", modelEnv: "MOONSHOT_MODEL", defaultModel: "moonshot-v1-8k", search: false },
  { id: "doubao", name: { zh: "豆包", en: "Doubao" }, baseUrl: "https://ark.cn-beijing.volces.com/api/v3", keyEnv: "ARK_API_KEY", modelEnv: "ARK_MODEL", search: false },
  { id: "qwen", name: { zh: "通义千问", en: "Qwen" }, baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", keyEnv: "DASHSCOPE_API_KEY", modelEnv: "DASHSCOPE_MODEL", defaultModel: "qwen-plus", search: false },
  { id: "glm", name: { zh: "智谱GLM", en: "GLM" }, baseUrl: "https://open.bigmodel.cn/api/paas/v4", keyEnv: "GLM_API_KEY", modelEnv: "GLM_MODEL", defaultModel: "glm-4-flash", search: false },
  // Domestic search-backed variants (same keys/models as memory variants).
  // Qwen: DashScope compatible-mode enable_search + search_options.enable_source.
  // GLM: tools web_search (enable/search_engine/search_result), sources in top-level web_search[].
  { id: "qwen-search", baseId: "qwen", name: { zh: "通义千问（联网）", en: "Qwen (search)" }, baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", keyEnv: "DASHSCOPE_API_KEY", modelEnv: "DASHSCOPE_MODEL", defaultModel: "qwen-plus", search: true, searchMode: "qwen" },
  { id: "glm-search", baseId: "glm", name: { zh: "智谱GLM（联网）", en: "GLM (search)" }, baseUrl: "https://open.bigmodel.cn/api/paas/v4", keyEnv: "GLM_API_KEY", modelEnv: "GLM_MODEL", defaultModel: "glm-4-flash", search: true, searchMode: "glm" },
];

const toolRuns = new Map();
const hourRuns = new Map();
let dayKey = "";
let dayCount = 0;

export function resetMonitorLimits() {
  toolRuns.clear();
  hourRuns.clear();
  dayKey = "";
  dayCount = 0;
}

export function enabledProviders(env = process.env) {
  return CATALOG.map((item) => {
    const aliases = { DASHSCOPE_API_KEY: ["qwen_api_key", "QWEN_API_KEY"], MOONSHOT_API_KEY: ["kimi_api_key", "KIMI_API_KEY"], GLM_API_KEY: ["glm_api_key"], ARK_API_KEY: ["doubao_api_key", "DOUBAO_API_KEY"] };
    const key = String(env[item.keyEnv] || (aliases[item.keyEnv] || []).map((n) => env[n]).find(Boolean) || "").trim();
    const model = configuredModel(item, env);
    if (!key || !model) return null;
    const search = Boolean(item.search) || /search/i.test(model);
    return {
      id: item.id, baseId: item.baseId || item.id, searchMode: item.searchMode || "", name: item.name, baseUrl: String(env[`${(item.baseId || item.id).toUpperCase()}_BASE_URL`] || (env.DASHSCOPE_BASE_URL && (item.baseId || item.id) === "qwen") ? (env[`${(item.baseId || item.id).toUpperCase()}_BASE_URL`] || env.DASHSCOPE_BASE_URL) : item.baseUrl), model, key, search,
      collection: search ? "search" : "memory",
      creditWeight: engineWeight(item.baseId || item.id, search),
    };
  }).filter(Boolean);
}

export function publicProviders(env = process.env) {
  return enabledProviders(env).map((item) => ({ id: item.id, name: item.name, collection: item.collection, creditWeight: item.creditWeight }));
}

function listOf(value, max) {
  const raw = Array.isArray(value)
    ? value
    : String(value || "").split(/[\n,，]/);
  return raw.map((item) => String(item || "").trim()).filter(Boolean).slice(0, max);
}

function tooMany(value, max) {
  const raw = Array.isArray(value)
    ? value
    : String(value || "").split(/[\n,，]/);
  return raw.map((item) => String(item || "").trim()).filter(Boolean).length > max;
}

export function normalizeMonitorInput(raw, enabledIds = []) {
  const lang = raw?.lang === "en" ? "en" : "zh";
  const brand = String(raw?.brand || "").trim();
  if (!brand || brand.length > 40) return { error: "bad-input" };
  if (tooMany(raw?.aliases, 4) || tooMany(raw?.competitors, 3)) return { error: "bad-input" };
  const aliases = listOf(raw?.aliases, 4);
  const competitors = listOf(raw?.competitors, 3);
  if (aliases.some((item) => item.length > 40) || competitors.some((item) => item.length > 40)) return { error: "bad-input" };
  const domain = String(raw?.domain || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "").slice(0, 200);
  const questions = listOf(raw?.questions, 3);
  if (tooMany(raw?.questions, 3) || questions.length < 1 || questions.some((item) => item.length > 120)) return { error: "bad-input" };
  const providers = listOf(raw?.providers, 3);
  if (tooMany(raw?.providers, 3) || providers.length < 1 || providers.some((id) => !enabledIds.includes(id))) return { error: "bad-input" };
  const country = String(raw?.country || "").trim().slice(0, 60);
  const language = String(raw?.language || "").trim().slice(0, 40);
  return { error: null, value: { brand, aliases, competitors, domain, questions, providers, lang, country, language } };
}

export function analyze(answer, { brand, aliases = [], competitors = [], domain = "" } = {}) {
  const text = String(answer || "");
  const lower = text.toLowerCase();
  const needles = [brand, ...aliases].map((item) => String(item || "").trim()).filter(Boolean);
  let at = -1;
  let len = 0;
  for (const needle of needles) {
    const found = lower.indexOf(needle.toLowerCase());
    if (found >= 0 && (at < 0 || found < at)) {
      at = found;
      len = needle.length;
    }
  }
  let excerpt = "";
  if (at >= 0) {
    const end = Math.min(text.length, at + Math.max(len, 100));
    const start = Math.max(0, end - 100);
    excerpt = text.slice(start, end);
  }
  const host = String(domain || "").trim().toLowerCase();
  return {
    mentioned: at >= 0,
    excerpt,
    competitors: competitors.filter((item) => item && lower.includes(String(item).toLowerCase())),
    cited: Boolean(host) && lower.includes(host),
  };
}

export function reserveMonitor({ ip, tool = "ai", calls, now = Date.now(), dailyCap = 5000 }) {
  const key = String(ip || "unknown").slice(0, 80);
  const toolKey = `${key}|${String(tool || "ai").slice(0, 40)}`;
  const tenMin = 10 * 60 * 1000;
  const hour = 60 * 60 * 1000;
  const toolStamps = (toolRuns.get(toolKey) || []).filter((stamp) => now - stamp < tenMin);
  const hourStamps = (hourRuns.get(key) || []).filter((stamp) => now - stamp < hour);
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== dayKey) {
    dayKey = today;
    dayCount = 0;
  }
  if (toolStamps.length >= 60 || hourStamps.length >= 300) {
    toolRuns.set(toolKey, toolStamps);
    hourRuns.set(key, hourStamps);
    return { ok: false, error: "rate-limit" };
  }
  if (dayCount + calls > dailyCap) return { ok: false, error: "budget" };
  toolStamps.push(now);
  hourStamps.push(now);
  toolRuns.set(toolKey, toolStamps);
  hourRuns.set(key, hourStamps);
  dayCount += calls;
  return { ok: true };
}

const CHAT_TIMEOUT_MS = 45_000;
export const CHAT_MAX_TOKENS = 2000;
export const CHAT_RETRY_MAX_TOKENS = 8000;

function logChatFail(status, finishReason, providerId = "", detail = "") {
  console.log(JSON.stringify({
    event: "chat-fail",
    provider: String(providerId || ""),
    status: Number(status) || 0,
    finishReason: finishReason == null ? "" : String(finishReason),
    detail: String(detail || "").slice(0, 300),
  }));
}

function requestBody(provider, base, tokenField, maxTokens) {
  const body = { ...base, [tokenField]: maxTokens };
  if (provider?.id === "deepseek") body.thinking = { type: "disabled" };
  if (provider?.searchMode === "qwen") {
    body.enable_search = true;
    body.search_options = { enable_source: true, enable_citation: true, forced_search: true };
  }
  if (provider?.searchMode === "glm") {
    body.tools = [{ type: "web_search", web_search: { enable: true, search_engine: "search_std", search_result: true, count: 10 } }];
  }
  return body;
}

// Citation URLs from search-backed responses, tolerant across providers:
// Perplexity citations/search_results, GLM web_search[].link,
// Qwen search_info.search_results[].url (top-level or output.*),
// message annotations, and URLs printed in the answer text.
export function extractCitations(json, content = "") {
  const urls = [];
  const push = (value) => {
    const url = String(value || "").trim().replace(/[.,;]+$/, "");
    if (/^https?:\/\//i.test(url)) urls.push(url);
  };
  const fromList = (list) => { for (const item of list || []) push(typeof item === "string" ? item : item?.url || item?.link); };
  fromList(json?.citations);
  fromList(json?.search_results);
  fromList(json?.web_search);
  fromList(json?.search_info?.search_results);
  fromList(json?.output?.search_info?.search_results);
  for (const choice of json?.choices || []) {
    fromList(choice?.message?.annotations);
    fromList(choice?.search_info?.search_results);
  }
  for (const item of Array.isArray(json?.output) ? json.output : []) {
    if (item?.type === "search_results") fromList(item.results);
    if (item?.type === "web_search_call") fromList(item.action?.sources);
  }
  for (const match of String(content || "").matchAll(/https?:\/\/[^\s"'<>)\]]+/g)) push(match[0]);
  return [...new Set(urls)].slice(0, 30);
}

async function postChat(url, key, body, fetchImpl, timeoutMs) {
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  return { ok: response.ok, status: response.status, text };
}

function upstreamError(json, text, status) {
  const clean = (v) => String(v || "").replace(/sk-[A-Za-z0-9_-]+/g, "[redacted]").slice(0, 200);
  const code = clean(json?.code || json?.error?.code || json?.error?.type || "");
  const message = clean(json?.message || json?.error?.message || (status ? "" : text));
  if (!status && !code && !message) return null;
  return { status: Number(status) || 0, code, message, requestId: clean(json?.request_id || json?.id || "") };
}

function readChoice(response) {
  let json = {};
  try {
    json = JSON.parse(response.text || "{}");
  } catch {
    json = {};
  }
  const choice = json.choices?.[0] || json.output?.choices?.[0] || {};
  const raw = choice.message?.content;
  const content = typeof raw === "string" ? raw
    : Array.isArray(raw) ? raw.map((part) => typeof part === "string" ? part : part?.text || "").join("")
    : typeof json.output?.text === "string" ? json.output.text : "";
  return {
    json,
    content,
    finishReason: choice.finish_reason == null ? String(json.output?.finish_reason || "") : String(choice.finish_reason),
    upstream: upstreamError(json, response.text, response.status),
  };
}

export const TOOL_BUDGET_MS = 90_000;

export async function postChatCompletion({ provider, messages, fetchImpl = fetch, maxTokens = CHAT_MAX_TOKENS, timeoutMs = CHAT_TIMEOUT_MS, deadline = 0 }) {
  // Qwen search: OpenAI-compatible mode does not return search sources
  // (Alibaba docs); DashScope native endpoint returns
  // output.search_info.search_results, so route qwen-search there.
  // Qwen answers are slow (memory qwen-plus alone ~26s live), so give the
  // native call nearly the whole budget and cap output; a short
  // compatible-mode fallback after a 60s native timeout caused retry.
  if (provider?.searchMode === "qwen") {
    const origin = new URL(provider.baseUrl).origin;
    const url = `${origin}/api/v1/services/aigc/text-generation/generation`;
    const leftMs = () => (deadline ? Math.max(0, deadline - Date.now()) : timeoutMs);
    let nativeUpstream = null;
    const budget = Math.min(Math.max(timeoutMs, 85_000), leftMs());
    if (budget >= 1000) {
      try {
        const response = await postChat(url, provider.key, {
          model: provider.model,
          input: { messages },
          parameters: {
            result_format: "message",
            max_tokens: Math.min(1000, Math.max(1, Number(maxTokens) || CHAT_MAX_TOKENS)),
            enable_search: true,
            search_options: { search_strategy: "turbo", enable_source: true, enable_citation: true, forced_search: true },
          },
        }, fetchImpl, budget);
        const read = readChoice(response);
        if (response.ok && read.content.trim()) {
          return { ok: true, status: response.status, content: read.content, finishReason: read.finishReason, json: read.json, upstream: null };
        }
        nativeUpstream = read.upstream;
        logChatFail(response.status, read.finishReason, provider.id, response.text || "");
      } catch (err) {
        nativeUpstream = upstreamError({}, String(err && err.message || err), 0);
        logChatFail(0, "exception", provider.id, String(err && err.message || err));
      }
    }
    if (leftMs() < 35_000) {
      return { ok: false, status: nativeUpstream?.status || 0, content: "", finishReason: "qwen-native-failed", json: {}, upstream: nativeUpstream };
    }
    // fall through to compatible-mode only when enough budget remains
  }
  let url = `${provider.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const base = { model: provider.model, messages };
  const firstLimit = Math.max(1, Number(maxTokens) || CHAT_MAX_TOKENS);
  const left = () => (deadline ? Math.max(0, deadline - Date.now()) : timeoutMs);
  const moonshotAlt = (value) => {
    if (String(value).includes("api.moonshot.cn")) return String(value).replace("api.moonshot.cn", "api.moonshot.ai");
    if (String(value).includes("api.moonshot.ai")) return String(value).replace("api.moonshot.ai", "api.moonshot.cn");
    return "";
  };
  const attempt = async (limit) => {
    const budget = Math.min(timeoutMs, left());
    if (budget < 1000) return { ok: false, status: 0, content: "", finishReason: "deadline", json: {} };
    let tokenField = "max_tokens";
    let response;
    try {
      response = await postChat(url, provider.key, requestBody(provider, base, tokenField, limit), fetchImpl, budget);
    } catch (err) {
      const message = String(err && err.message || err);
      const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError" || /abort|timeout/i.test(message);
      if (timedOut || left() < 3000) throw err;
      response = await postChat(url, provider.key, requestBody(provider, base, tokenField, limit), fetchImpl, Math.min(timeoutMs, left()));
    }
    if (response.status === 400 && /max_completion_tokens/i.test(response.text || "")) {
      tokenField = "max_completion_tokens";
      response = await postChat(url, provider.key, requestBody(provider, base, tokenField, limit), fetchImpl, budget);
    }
    if ((provider?.id === "kimi" || provider?.baseId === "kimi") && (response.status === 401 || response.status === 403)) {
      const alt = moonshotAlt(url);
      if (alt && left() >= 1000) {
        url = alt;
        response = await postChat(url, provider.key, requestBody(provider, base, tokenField, limit), fetchImpl, Math.min(timeoutMs, left()));
      }
    }
    const read = readChoice(response);
    return { ...read, status: response.status, text: response.text, ok: response.ok && Boolean(read.content.trim()) };
  };
  let result = await attempt(firstLimit);
  if (result.status === 200 && !result.content.trim() && result.finishReason === "length" && left() > 8000) {
    logChatFail(result.status, result.finishReason);
    result = await attempt(Math.max(CHAT_RETRY_MAX_TOKENS, firstLimit + 1));
  }
  if (!result.ok) logChatFail(result.status, result.finishReason, provider.id, result.text || "");
  return {
    ok: result.ok,
    status: result.status,
    content: result.content,
    finishReason: result.finishReason,
    json: result.json,
    upstream: result.ok ? null : result.upstream || null,
  };
}

async function askOnce(provider, question, fetchImpl, deadline, context = "") {
  const messages = context
    ? [{ role: "system", content: context }, { role: "user", content: question }]
    : [{ role: "user", content: question }];
  let result;
  try {
    result = await postChatCompletion({
      provider,
      messages,
      fetchImpl,
      timeoutMs: 85_000,
      deadline,
    });
  } catch (err) {
    logChatFail(0, "exception", provider.id, String(err && err.message || err));
    return null;
  }
  if (!result.ok) return { error: result.upstream || { status: result.status || 0, code: "", message: result.finishReason || "", requestId: "" } };
  return { content: result.content, citations: extractCitations(result.json, result.content) };
}

// Name only the models that actually answered, so the note does not claim
// a result came from a model that returned nothing.
function answeredProviderNames(rows, selected, lang) {
  const answered = rows.filter((row) => row.answered > 0).map((row) => row.name);
  return answered.length ? answered : selected.map((item) => item.name[lang] || item.name.en);
}

export async function runMonitor({ input, providers, fetchImpl = fetch }) {
  const selected = input.providers.map((id) => providers.find((item) => item.id === id)).filter(Boolean);
  const jobs = [];
  for (const provider of selected) {
    for (const question of input.questions) jobs.push({ provider, question });
  }
  const deadline = Date.now() + TOOL_BUDGET_MS;
  const context = buyerContext(input);
  const settled = await Promise.allSettled(jobs.map((job) => askOnce(job.provider, job.question, fetchImpl, deadline, context)));
  const lang = input.lang === "en" ? "en" : "zh";
  let cursor = 0;
  const rows = selected.map((provider) => {
    const questions = input.questions.map((question) => {
      const result = settled[cursor];
      cursor += 1;
      if (!result || result.status !== "fulfilled" || !result.value || result.value.error) {
        return { question, ok: false, mentioned: false, excerpt: "", competitors: [], cited: false, citations: [], preview: "", upstream: result?.value?.error || null };
      }
      const answer = typeof result.value === "string" ? result.value : result.value.content;
      const citations = typeof result.value === "string" ? [] : result.value.citations || [];
      const read = analyze(answer, input);
      const host = String(input.domain || "").trim().toLowerCase().replace(/^www\./, "");
      const citedByUrl = Boolean(host) && citations.some((url) => {
        try { const h = new URL(url).hostname.toLowerCase().replace(/^www\./, ""); return h === host || h.endsWith(`.${host}`); } catch { return false; }
      });
      return {
        question,
        ok: true,
        mentioned: read.mentioned,
        excerpt: read.excerpt,
        competitors: read.competitors,
        cited: read.cited || citedByUrl,
        citations,
        preview: answer.slice(0, 400),
      };
    });
    const answered = questions.filter((item) => item.ok);
    return {
      id: provider.id,
      name: provider.name[lang] || provider.name.en,
      model: provider.model,
      searchEnabled: Boolean(provider.search),
      collection: provider.collection || (provider.search ? "search" : "memory"),
      upstream: questions.find((item) => item.upstream)?.upstream || null,
      asked: questions.length,
      answered: answered.length,
      mentioned: answered.filter((item) => item.mentioned).length,
      cited: answered.filter((item) => item.cited).length,
      questions,
    };
  });
  return {
    ok: true,
    lang,
    methodNote: `${sourceNote(answeredProviderNames(rows, selected, lang), lang)} ${METHOD_NOTE[lang]}`.trim(),
    claimsSearchPerformance: false,
    claimsAiMonitoring: true,
    providers: rows,
  };
}
