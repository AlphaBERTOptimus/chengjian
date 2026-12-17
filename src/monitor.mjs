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
      id: item.id, name: item.name, baseUrl: String(env[`${item.id.toUpperCase()}_BASE_URL`] || env.DASHSCOPE_BASE_URL && item.id === "qwen" ? (env[`${item.id.toUpperCase()}_BASE_URL`] || env.DASHSCOPE_BASE_URL) : item.baseUrl), model, key, search,
      collection: search ? "search" : "memory",
      creditWeight: engineWeight(item.id, search),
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
  return body;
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

function readChoice(response) {
  let json = {};
  try {
    json = JSON.parse(response.text || "{}");
  } catch {
    json = {};
  }
  const choice = json.choices?.[0] || {};
  const raw = choice.message?.content;
  return {
    json,
    content: typeof raw === "string" ? raw : "",
    finishReason: choice.finish_reason == null ? "" : String(choice.finish_reason),
  };
}

export const TOOL_BUDGET_MS = 90_000;

export async function postChatCompletion({ provider, messages, fetchImpl = fetch, maxTokens = CHAT_MAX_TOKENS, timeoutMs = CHAT_TIMEOUT_MS, deadline = 0 }) {
  const url = `${provider.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const base = { model: provider.model, messages };
  const firstLimit = Math.max(1, Number(maxTokens) || CHAT_MAX_TOKENS);
  const left = () => (deadline ? Math.max(0, deadline - Date.now()) : timeoutMs);
  const attempt = async (limit) => {
    const budget = Math.min(timeoutMs, left());
    if (budget < 1000) return { ok: false, status: 0, content: "", finishReason: "deadline", json: {} };
    let tokenField = "max_tokens";
    let response = await postChat(url, provider.key, requestBody(provider, base, tokenField, limit), fetchImpl, budget);
    if (response.status === 400 && /max_completion_tokens/i.test(response.text || "")) {
      tokenField = "max_completion_tokens";
      response = await postChat(url, provider.key, requestBody(provider, base, tokenField, limit), fetchImpl, budget);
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
      timeoutMs: 60_000,
      deadline,
    });
  } catch (err) {
    logChatFail(0, "exception", provider.id, String(err && err.message || err));
    return "";
  }
  if (!result.ok) return "";
  return result.content;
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
      if (!result || result.status !== "fulfilled" || !result.value) {
        return { question, ok: false, mentioned: false, excerpt: "", competitors: [], cited: false, preview: "" };
      }
      const read = analyze(result.value, input);
      return {
        question,
        ok: true,
        mentioned: read.mentioned,
        excerpt: read.excerpt,
        competitors: read.competitors,
        cited: read.cited,
        preview: result.value.slice(0, 400),
      };
    });
    const answered = questions.filter((item) => item.ok);
    return {
      id: provider.id,
      name: provider.name[lang] || provider.name.en,
      model: provider.model,
      searchEnabled: Boolean(provider.search),
      collection: provider.collection || (provider.search ? "search" : "memory"),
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
    methodNote: `${sourceNote(selected.map((item) => item.name[lang] || item.name.en), lang)} ${METHOD_NOTE[lang]}`.trim(),
    claimsSearchPerformance: false,
    claimsAiMonitoring: true,
    providers: rows,
  };
}
