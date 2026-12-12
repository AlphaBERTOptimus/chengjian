/**
 * Cited URLs from a search-capable API.
 * Perplexity Sonar: top-level citations (URL strings) and search_results[].url.
 * The Agent API shape, output[].type === "search_results", is read too.
 * Kimi Responses API: output web_search_call.action.sources[].url, which the
 * docs return only when include contains web_search_call.action.sources.
 * Nothing is stored.
 */

import { postChatCompletion } from "./monitor.mjs";

export const CITATION_CATALOG = [
  {
    id: "perplexity",
    name: { zh: "Perplexity", en: "Perplexity" },
    kind: "sonar",
    baseUrl: "https://api.perplexity.ai",
    keyEnv: "PERPLEXITY_API_KEY",
    modelEnv: "PERPLEXITY_MODEL",
  },
  {
    id: "kimi",
    name: { zh: "Kimi", en: "Kimi" },
    kind: "kimi-responses",
    baseUrl: "https://api.moonshot.ai/v1",
    keyEnv: "MOONSHOT_API_KEY",
    modelEnv: "MOONSHOT_MODEL",
  },
];

export const CITE_NOTE = {
  zh: "列出的网址来自接口返回的 citations、search_results，或 Kimi 的 web_search_call.action.sources。这是 AI 生成的回答附带的引用，不是搜索引擎排名，也不承诺排名。",
  en: "The URLs come from citations, search_results, or Kimi's web_search_call.action.sources. They are sources attached to an AI-generated answer. This is not a search-engine ranking, and it does not promise one.",
};

export function enabledCitationProviders(env = process.env) {
  return CITATION_CATALOG.filter((item) => String(env[item.keyEnv] || "").trim() && String(env[item.modelEnv] || "").trim())
    .map((item) => ({
      id: item.id,
      name: item.name,
      kind: item.kind,
      baseUrl: item.baseUrl,
      model: String(env[item.modelEnv]).trim(),
      key: String(env[item.keyEnv]).trim(),
    }));
}

export function publicCitationProviders(env = process.env) {
  return enabledCitationProviders(env).map((item) => ({ id: item.id, name: item.name }));
}

function splitList(value) {
  return (Array.isArray(value) ? value : String(value || "").split(/[\n,，]/))
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

export function normalizeCitationInput(raw, enabledIds = []) {
  const lang = raw?.lang === "en" ? "en" : "zh";
  const domain = String(raw?.domain || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "").replace(/^www\./i, "").toLowerCase();
  if (!domain || domain.length > 200 || !/^[a-z0-9.-]+$/.test(domain)) return { error: "bad-input" };
  const questions = splitList(raw?.questions);
  if (questions.length < 1 || questions.length > 3 || questions.some((item) => item.length > 120)) return { error: "bad-input" };
  const providers = splitList(raw?.providers);
  if (providers.length < 1 || providers.length > 2 || providers.some((id) => !enabledIds.includes(id))) return { error: "bad-input" };
  return { error: null, value: { domain, questions, providers, lang } };
}

export function collectCitationUrls(json) {
  const urls = [];
  const push = (value) => {
    const url = String(value || "").trim();
    if (/^https?:\/\//i.test(url)) urls.push(url);
  };
  for (const item of json?.citations || []) push(typeof item === "string" ? item : item?.url);
  for (const item of json?.search_results || []) push(item?.url);
  for (const item of json?.output || []) {
    if (item?.type === "search_results") {
      for (const result of item.results || []) push(result?.url);
    }
    if (item?.type === "web_search_call") {
      for (const source of item.action?.sources || []) push(source?.url);
    }
  }
  return [...new Set(urls)].slice(0, 20);
}

export function belongsToDomain(url, domain) {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return false;
  }
  const root = String(domain || "").toLowerCase().replace(/^www\./, "");
  if (!host || !root) return false;
  return host === root || host.endsWith(`.${root}`);
}

async function askKimi(provider, question, fetchImpl) {
  const response = await fetchImpl(`${provider.baseUrl.replace(/\/$/, "")}/responses`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${provider.key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      model: provider.model,
      input: question,
      tools: [{ type: "web_search" }],
      include: ["web_search_call.action.sources"],
    }),
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error("upstream");
  return JSON.parse(text || "{}");
}

export async function runCitations({ input, providers, fetchImpl = fetch }) {
  const selected = input.providers.map((id) => providers.find((item) => item.id === id)).filter(Boolean);
  const jobs = [];
  for (const provider of selected) {
    for (const question of input.questions) jobs.push({ provider, question });
  }
  const settled = await Promise.allSettled(jobs.map(async (job) => {
    if (job.provider.kind === "kimi-responses") return askKimi(job.provider, job.question, fetchImpl);
    const result = await postChatCompletion({
      provider: job.provider,
      messages: [{ role: "user", content: job.question }],
      fetchImpl,
      maxTokens: 800,
    });
    if (!result.json || typeof result.json !== "object") throw new Error("upstream");
    return result.json;
  }));
  const lang = input.lang === "en" ? "en" : "zh";
  let cursor = 0;
  const rows = selected.map((provider) => {
    const questions = input.questions.map((question) => {
      const result = settled[cursor];
      cursor += 1;
      if (!result || result.status !== "fulfilled") return { question, ok: false, urls: [] };
      const urls = collectCitationUrls(result.value).map((url) => ({
        url,
        yours: belongsToDomain(url, input.domain),
      }));
      return { question, ok: true, urls };
    });
    return {
      id: provider.id,
      name: provider.name[lang] || provider.name.en,
      model: provider.model,
      questions,
    };
  });
  return {
    ok: true,
    lang,
    generated: true,
    domain: input.domain,
    claimsSearchPerformance: false,
    methodNote: CITE_NOTE[lang],
    providers: rows,
  };
}
