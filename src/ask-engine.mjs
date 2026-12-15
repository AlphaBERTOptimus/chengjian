/**
 * One question to one connected AI.
 * Search-capable engines (OpenAI when the model name includes "search",
 * Perplexity, Gemini) may return cited URLs. DeepSeek does not.
 */

import { postChatCompletion } from "./monitor.mjs";

function urlsFromText(text) {
  return [...String(text || "").matchAll(/https?:\/\/[^\s)\]>"']+/g)].map((item) => item[0].replace(/[.,]+$/, ""));
}

export function citationsFromBody(providerId, body) {
  if (providerId === "deepseek") return [];
  const found = new Set();
  const add = (value) => {
    const url = String(value || "").trim();
    if (/^https?:\/\//i.test(url)) found.add(url);
  };
  for (const url of body?.citations || []) add(url);
  const message = body?.choices?.[0]?.message || {};
  for (const note of message.annotations || []) add(note?.url_citation?.url || note?.url);
  const chunks = body?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  for (const chunk of chunks) add(chunk?.web?.uri);
  if (providerId !== "deepseek" && !found.size) {
    for (const url of urlsFromText(message.content || body?.candidates?.[0]?.content?.parts?.[0]?.text || "")) add(url);
  }
  return [...found];
}

async function readJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export async function askEngine({ provider, question, context = "", fetchImpl = fetch, timeoutMs = 20_000 }) {
  const messages = context
    ? [{ role: "system", content: context }, { role: "user", content: question }]
    : [{ role: "user", content: question }];
  if (provider.id === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(provider.model)}:generateContent?key=${encodeURIComponent(provider.key)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: question }] }],
          ...(context ? { systemInstruction: { parts: [{ text: context }] } } : {}),
          tools: [{ google_search: {} }],
        }),
        signal: controller.signal,
      });
      const body = await readJson(response);
      const content = body?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("") || "";
      if (!response.ok || !content.trim()) return { ok: false, content: "", citations: [] };
      return { ok: true, content, citations: citationsFromBody("gemini", body) };
    } catch {
      return { ok: false, content: "", citations: [] };
    } finally {
      clearTimeout(timer);
    }
  }

  if (provider.search && provider.id !== "deepseek") {
    const url = `${provider.baseUrl.replace(/\/$/, "")}/chat/completions`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.key}`,
        },
        body: JSON.stringify({ model: provider.model, messages }),
        signal: controller.signal,
      });
      const body = await readJson(response);
      const content = body?.choices?.[0]?.message?.content || "";
      if (!response.ok || !String(content).trim()) return { ok: false, content: "", citations: [] };
      return { ok: true, content, citations: citationsFromBody(provider.id, body) };
    } catch {
      return { ok: false, content: "", citations: [] };
    } finally {
      clearTimeout(timer);
    }
  }

  const result = await postChatCompletion({
    provider,
    messages,
    fetchImpl,
    timeoutMs,
  });
  return { ok: result.ok, content: result.content || "", citations: [] };
}
