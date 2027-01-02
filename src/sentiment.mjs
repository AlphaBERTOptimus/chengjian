/**
 * Positive, neutral, or negative, only for a sentence that appears in the
 * sampled excerpt. Nothing is stored.
 */

import { postChatCompletion, sourceNote, TOOL_BUDGET_MS } from "./monitor.mjs";
import { parseModelJson } from "./json-model.mjs";

const GOOD = ["靠谱", "推荐", "质量好", "交期短", "交货快", "性价比高", "reliable", "recommended", "good quality", "fast delivery"];
const BAD = ["不靠谱", "不推荐", "质量差", "交期久", "交货慢", "unreliable", "not recommended", "poor quality", "late delivery"];

function judgeSentence(sentence) {
  const text = String(sentence || "").toLowerCase();
  if (BAD.some((word) => text.includes(word))) return "negative";
  if (GOOD.some((word) => text.includes(word))) return "positive";
  return "neutral";
}

const LABELS = {
  positive: { zh: "正面", en: "Positive" },
  neutral: { zh: "中性", en: "Neutral" },
  negative: { zh: "负面", en: "Negative" },
};

export const SENTIMENT_NOTE = {
  zh: "只保留回答原文里对得上的那一句。",
  en: "Only a sentence that appears in the answer is kept.",
};

export const SENTIMENT_EMPTY = {
  zh: "问到了回答，但里面没有可判定的品牌原句。这不算没问到。",
  en: "An answer came back, but it had no sentence about the brand that could be judged. That is not the same as getting no answer.",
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

function sentencesFromExcerpt(excerpt, names) {
  return String(excerpt || "")
    .split(/(?<=[。！？.!?])/)
    .map((item) => item.trim())
    .filter((item) => item && (!names.length || names.some((name) => name && item.toLowerCase().includes(String(name).toLowerCase()))));
}

function lexiconItems(excerpts, lang, names) {
  const kept = [];
  for (const source of excerpts) {
    for (const sentence of sentencesFromExcerpt(source.excerpt, names).slice(0, 3)) {
      const sentiment = judgeSentence(sentence);
      kept.push({
        id: source.id,
        sentiment,
        label: LABELS[sentiment][lang] || LABELS[sentiment].en,
        sentence,
      });
    }
  }
  return kept;
}

async function askAnswer({ provider, question, fetchImpl, deadline }) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let result;
    try {
      result = await postChatCompletion({
        provider,
        messages: [{ role: "user", content: question }],
        fetchImpl,
        timeoutMs: 22_000,
        deadline,
      });
    } catch {
      // A timeout or network error from one model counts as "no answer"
      // from that model, so the next model can still be asked.
      continue;
    }
    if (result.ok && result.content.trim()) return result.content;
  }
  return "";
}

export async function classifySentiment({ excerpts, provider, lang = "zh", fetchImpl = fetch, deadline = 0, names = [] }) {
  const packed = excerpts.map((item) => ({ id: item.id, excerpt: item.excerpt }));
  let result;
  try {
    result = await postChatCompletion({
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
    timeoutMs: 18_000,
    deadline,
    });
  } catch {
    // A timeout while judging must not fail a request that already has answers.
    return { generated: true, methodNote: SENTIMENT_NOTE[lang === "en" ? "en" : "zh"], items: [] };
  }
  const none = { generated: true, methodNote: SENTIMENT_NOTE[lang === "en" ? "en" : "zh"], items: [] };
  if (!result.ok) return none;
  let items;
  try {
    items = sentimentsFromModel(result.content, excerpts, lang === "en" ? "en" : "zh", names);
  } catch {
    // The judging reply was not usable JSON. Fall back to the word list
    // instead of failing the whole request.
    return none;
  }
  return { ...none, items };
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
  const deadline = Date.now() + Math.min(TOOL_BUDGET_MS, 55_000);
  const answers = [];
  const used = [];
  for (const provider of selected) {
    if (answers.length >= 2) break;
    const content = await askAnswer({ provider, question, fetchImpl, deadline });
    if (!content) continue;
    answers.push(content);
    used.push(provider);
  }
  if (!answers.length && selected[0]) {
    const content = await askAnswer({ provider: selected[0], question, fetchImpl, deadline });
    if (content) {
      answers.push(content);
      used.push(selected[0]);
    }
  }
  const excerpts = answers.filter(Boolean).map((excerpt, index) => ({ id: `s${index}`, excerpt }));
  if (!excerpts.length || !selected[0]) return { ok: false, error: "retry" };
  const names = [input.brand, ...(input.aliases || [])];
  const judgeProvider = used[0] || selected[0];
  let judged = await classifySentiment({
    excerpts,
    provider: judgeProvider,
    lang,
    fetchImpl,
    deadline,
    names,
  });
  if (!judged.items.length) {
    judged = { ...judged, items: lexiconItems(excerpts, lang, names) };
  }
  const counts = { positive: 0, neutral: 0, negative: 0 };
  for (const item of judged.items) counts[item.sentiment] += 1;
  const total = judged.items.length;
  const share = (count) => (total ? `${count}/${total}` : "0/0");
  const namesUsed = (used.length ? used : selected).map((item) => item.name[lang] || item.name.en);
  return {
    ok: true,
    lang,
    generated: true,
    brand: input.brand,
    methodNote: `${sourceNote(namesUsed, lang)} ${SENTIMENT_NOTE[lang]}`.trim(),
    emptyNote: judged.items.length ? "" : SENTIMENT_EMPTY[lang],
    share: { positive: share(counts.positive), neutral: share(counts.neutral), negative: share(counts.negative) },
    items: judged.items,
  };
}
