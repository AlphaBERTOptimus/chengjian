/**
 * Cited URLs from a search-capable API.
 * Perplexity Sonar: top-level citations (URL strings) and search_results[].url.
 * The Agent API shape, output[].type === "search_results", is read too.
 * Kimi Responses API: output web_search_call.action.sources[].url, which the
 * docs return only when include contains web_search_call.action.sources.
 * Nothing is stored.
 */

import { fetchPublic } from "./fetch-public.mjs";
import { parseModelJson } from "./json-model.mjs";
import { configuredModel, postChatCompletion, sourceNote, TOOL_BUDGET_MS } from "./monitor.mjs";

export const CITATION_CATALOG = [
  {
    id: "deepseek",
    name: { zh: "DeepSeek", en: "DeepSeek" },
    kind: "deepseek-mentions",
    baseUrl: "https://api.deepseek.com",
    keyEnv: "DEEPSEEK_API_KEY",
    modelEnv: "DEEPSEEK_MODEL",
  },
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
  zh: "AI 回答里提到的网页。只留下这次打得开的网址。",
  en: "Pages named in the AI answer. Only addresses that opened this time are listed.",
};

export function enabledCitationProviders(env = process.env) {
  return CITATION_CATALOG.map((item) => {
    const key = String(env[item.keyEnv] || "").trim();
    const model = configuredModel(item, env);
    if (!key || !model) return null;
    return { id: item.id, name: item.name, kind: item.kind, baseUrl: item.baseUrl, model, key };
  }).filter(Boolean);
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
  if (providers.length < 1 || providers.length > 3 || providers.some((id) => !enabledIds.includes(id))) return { error: "bad-input" };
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
  const bases = [provider.baseUrl];
  if (String(provider.baseUrl).includes("api.moonshot.ai")) bases.push(String(provider.baseUrl).replace("api.moonshot.ai", "api.moonshot.cn"));
  if (String(provider.baseUrl).includes("api.moonshot.cn")) bases.push(String(provider.baseUrl).replace("api.moonshot.cn", "api.moonshot.ai"));
  let lastError = new Error("upstream");
  for (const base of bases) {
    try {
      const response = await fetchImpl(`${String(base).replace(/\/$/, "")}/responses`, {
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
      if (!response.ok) {
        lastError = new Error("upstream");
        continue;
      }
      return JSON.parse(text || "{}");
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

export function urlsInText(text) {
  return [...String(text || "").matchAll(/https?:\/\/[^\s"'<>)\]]+/g)].map((item) => item[0].replace(/[.,;]+$/, ""));
}

async function defaultPageOpens(url) {
  try {
    const res = await fetchPublic(url, { timeoutMs: 8000, maxBytes: 65536 });
    return res.status >= 200 && res.status < 400 && !res.blockedByRobots;
  } catch {
    return false;
  }
}

async function askDeepseekMentions(provider, question, fetchImpl) {
  const result = await postChatCompletion({
    provider,
    messages: [
      { role: "system", content: "Answer the question in plain words. List the full https pages you are relying on. Return only JSON {\"urls\":[\"https://...\"]}. Leave urls empty when you are not sure of a real page." },
      { role: "user", content: question },
    ],
    fetchImpl,
    maxTokens: 1200,
    timeoutMs: 16_000,
    deadline: Date.now() + Math.min(TOOL_BUDGET_MS, 28_000),
  });
  if (!result.ok) throw new Error("upstream");
  const found = urlsInText(result.content);
  try {
    const json = parseModelJson(result.content);
    if (Array.isArray(json.urls)) found.push(...json.urls.map((item) => String(item || "")));
  } catch {
    /* the text may still contain addresses */
  }
  return { citations: [...new Set(found.filter((item) => /^https?:\/\//i.test(item)))] };
}

async function keepOpen(urls, domain, fetchPage) {
  const queue = urls.slice(0, 12);
  const kept = [];
  let cursor = 0;
  async function worker() {
    while (cursor < queue.length) {
      const index = cursor;
      cursor += 1;
      let open = false;
      try {
        open = await fetchPage(queue[index]);
      } catch {
        open = false;
      }
      if (open) kept.push({ url: queue[index], yours: belongsToDomain(queue[index], domain), index });
    }
  }
  const workers = Math.min(4, queue.length);
  if (workers) await Promise.all(Array.from({ length: workers }, () => worker()));
  kept.sort((a, b) => a.index - b.index);
  return kept.map(({ url, yours }) => ({ url, yours }));
}

export async function runCitations({ input, providers, fetchImpl = fetch, fetchPage = defaultPageOpens }) {
  const selected = input.providers.map((id) => providers.find((item) => item.id === id)).filter(Boolean);
  const jobs = [];
  for (const provider of selected) {
    for (const question of input.questions) jobs.push({ provider, question });
  }
  const settled = [];
  for (let index = 0; index < jobs.length; index += 2) {
    const slice = jobs.slice(index, index + 2);
    const part = await Promise.all(slice.map(async (job) => {
      try {
        if (job.provider.kind === "kimi-responses") return { status: "fulfilled", value: await askKimi(job.provider, job.question, fetchImpl) };
        if (job.provider.kind === "deepseek-mentions") return { status: "fulfilled", value: await askDeepseekMentions(job.provider, job.question, fetchImpl) };
        const result = await postChatCompletion({
          provider: job.provider,
          messages: [{ role: "user", content: job.question }],
          fetchImpl,
          maxTokens: 800,
          timeoutMs: 16_000,
          deadline: Date.now() + Math.min(TOOL_BUDGET_MS, 28_000),
        });
        if (!result.json || typeof result.json !== "object") throw new Error("upstream");
        return { status: "fulfilled", value: result.json };
      } catch (reason) {
        return { status: "rejected", reason };
      }
    }));
    settled.push(...part);
  }
  const lang = input.lang === "en" ? "en" : "zh";
  let cursor = 0;
  const rows = [];
  for (const provider of selected) {
    const questions = [];
    for (const question of input.questions) {
      const result = settled[cursor];
      cursor += 1;
      if (!result || result.status !== "fulfilled") {
        questions.push({ question, ok: false, urls: [] });
        continue;
      }
      const urls = await keepOpen(collectCitationUrls(result.value), input.domain, fetchPage);
      questions.push({ question, ok: true, urls });
    }
    rows.push({
      id: provider.id,
      name: provider.name[lang] || provider.name.en,
      model: provider.model,
      questions,
    });
  }
  return {
    ok: true,
    lang,
    generated: true,
    domain: input.domain,
    claimsSearchPerformance: false,
    methodNote: `${sourceNote(selected.map((item) => item.name[lang] || item.name.en), lang)} ${CITE_NOTE[lang]}`.trim(),
    providers: rows,
  };
}
