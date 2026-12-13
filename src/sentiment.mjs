/**
 * Positive, neutral, or negative, only for a sentence that appears in the
 * sampled excerpt. Nothing is stored.
 */

import { postChatCompletion, sourceNote, TOOL_BUDGET_MS } from "./monitor.mjs";
import { parseModelJson } from "./json-model.mjs";

const LABELS = {
  positive: { zh: "正面", en: "Positive" },
  neutral: { zh: "中性", en: "Neutral" },
  negative: { zh: "负面", en: "Negative" },
};

export const SENTIMENT_NOTE = {
  zh: "只保留回答原文里对得上的那一句。",
  en: "Only a sentence that appears in the answer is kept.",
};

export function sentimentsFromModel(text, excerpts, lang, names = []) {
  const json = parseModelJson(text);
  const rows = Array.isArray(json.items) ? json.items : [];
  const kept = [];
  for (const row of rows) {
    const id = String(row?.id || "");
    const sentiment = String(row?.sentiment || "");
    const sentence = String(row?.sentence || "").trim();
    const source = excerpts.find((item) => item.id === id);
    const compact = (value) => String(value || "").replace(/\s+/g, "");
    const quoted = sentence && compact(source?.excerpt).includes(compact(sentence));
    const named = !names.length || names.some((name) => name && compact(sentence).includes(compact(name)));
    if (!source || !LABELS[sentiment] || !quoted || !named) continue;
    kept.push({
      id,
      sentiment,
      label: LABELS[sentiment][lang] || LABELS[sentiment].en,
      sentence,
    });
  }
  return kept;
}

export async function classifySentiment({ excerpts, provider, lang = "zh", fetchImpl = fetch, deadline = 0, names = [] }) {
  const packed = excerpts.map((item) => ({ id: item.id, excerpt: item.excerpt }));
  const result = await postChatCompletion({
    provider,
    messages: [
      {
        role: "system",
        content: "Return only JSON {\"items\":[{\"id\":\"...\",\"sentiment\":\"positive|neutral|negative\",\"sentence\":\"...\"}]}. The sentence must be copied from that excerpt. No other fields.",
      },
      { role: "user", content: JSON.stringify(packed) },
    ],
    fetchImpl,
    maxTokens: 900,
    timeoutMs: 14_000,
    deadline,
  });
  if (!result.ok) {
    return { generated: true, methodNote: SENTIMENT_NOTE[lang === "en" ? "en" : "zh"], items: [] };
  }
  return {
    generated: true,
    methodNote: SENTIMENT_NOTE[lang === "en" ? "en" : "zh"],
    items: sentimentsFromModel(result.content, excerpts, lang === "en" ? "en" : "zh", names),
  };
}

function splitProviders(value) {
  return (Array.isArray(value) ? value : String(value || "").split(/[\n,，]/))
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

export function normalizeSentimentInput(raw, enabledIds = []) {
  const lang = raw?.lang === "en" ? "en" : "zh";
  const brand = String(raw?.brand || "").trim();
  if (!brand || brand.length > 40) return { error: "bad-input" };
  const question = String(raw?.question || raw?.questions || "").trim().slice(0, 120);
  const providers = splitProviders(raw?.providers).slice(0, 3);
  if (!providers.length || providers.some((id) => !enabledIds.includes(id))) return { error: "bad-input" };
  return { error: null, value: { brand, question, providers, lang } };
}

export async function runBrandSentiment({ input, providers, fetchImpl = fetch }) {
  const lang = input.lang === "en" ? "en" : "zh";
  const selected = input.providers.map((id) => providers.find((item) => item.id === id)).filter(Boolean);
  const question = input.question || (lang === "en"
    ? `What do buyers say about ${input.brand}? Mention concrete strengths and weak points.`
    : `买家一般怎么看${input.brand}？请说出具体的好处和不足。`);
  const deadline = Date.now() + Math.min(TOOL_BUDGET_MS, 32_000);
  const jobs = selected.slice(0, 2);
  if (jobs.length === 1) jobs.push(selected[0]);
  const answers = await Promise.all(jobs.map(async (provider) => {
    const result = await postChatCompletion({
      provider,
      messages: [{ role: "user", content: question }],
      fetchImpl,
      timeoutMs: 14_000,
      deadline,
    });
    return result.ok ? result.content : "";
  }));
  const excerpts = answers.filter(Boolean).map((excerpt, index) => ({ id: `s${index}`, excerpt }));
  if (!excerpts.length || !selected[0]) return { ok: false, error: "retry" };
  const judged = await classifySentiment({
    excerpts,
    provider: selected[0],
    lang,
    fetchImpl,
    deadline,
    names: [input.brand, ...(input.aliases || [])],
  });
  if (!judged.items.length) return { ok: false, error: "retry" };
  const counts = { positive: 0, neutral: 0, negative: 0 };
  for (const item of judged.items) counts[item.sentiment] += 1;
  const total = judged.items.length;
  const share = (count) => `${count}/${total}`;
  return {
    ok: true,
    lang,
    generated: true,
    brand: input.brand,
    methodNote: `${sourceNote(selected.map((item) => item.name[lang] || item.name.en), lang)} ${SENTIMENT_NOTE[lang]}`.trim(),
    share: { positive: share(counts.positive), neutral: share(counts.neutral), negative: share(counts.negative) },
    items: judged.items,
  };
}
