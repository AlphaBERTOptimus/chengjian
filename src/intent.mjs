/**
 * Classify questions into five intents. The page advice is fixed copy,
 * attached only after the model's JSON intent validates. Nothing is stored.
 */

import { postChatCompletion, sourceNote, TOOL_BUDGET_MS } from "./monitor.mjs";
import { parseModelJson } from "./json-model.mjs";

export const INTENTS = ["information", "comparison", "transaction", "navigation", "local"];

export const INTENT_PAGE = {
  information: {
    zh: "适合改说明页或问答页，把问题的原话写进标题和正文。",
    en: "Edit an explanation or question page, and put the question's own words in the title and the body.",
  },
  comparison: {
    zh: "适合改对比页，只写你能负责的差别。",
    en: "Edit a comparison page, and only state differences you can stand behind.",
  },
  transaction: {
    zh: "适合改产品或服务页，写清价格、规格和怎么购买。",
    en: "Edit a product or service page, and state the price, the specs, and how to buy.",
  },
  navigation: {
    zh: "适合改品牌主页或关于页，让名称和网址对得上。",
    en: "Edit the brand home or the about page so the name and the URL match.",
  },
  local: {
    zh: "适合改门店页或服务区域页，写清地点和覆盖范围。",
    en: "Edit a store page or a service-area page, and state the place and the coverage.",
  },
};

export const INTENT_LABEL = {
  information: { zh: "找资料", en: "Looking for facts" },
  comparison: { zh: "做比较", en: "Comparing" },
  transaction: { zh: "想下单", en: "Ready to buy" },
  navigation: { zh: "找官网", en: "Looking for the site" },
  local: { zh: "找官网", en: "Looking for the site" },
};

export const INTENT_NOTE = {
  zh: "每个问题对上固定的几类。该改哪一页是固定说明。",
  en: "Each question is matched to a fixed kind. The page to change is fixed wording.",
};

function splitList(value) {
  return (Array.isArray(value) ? value : String(value || "").split(/\n/))
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

export function normalizeIntentInput(raw, enabledIds = []) {
  const lang = raw?.lang === "en" ? "en" : "zh";
  const questions = splitList(raw?.questions);
  if (questions.length < 1 || questions.length > 5 || questions.some((item) => item.length > 120)) return { error: "bad-input" };
  const provider = String(raw?.provider || "").trim();
  if (!provider || !enabledIds.includes(provider)) return { error: "bad-input" };
  return { error: null, value: { questions, provider, lang } };
}

export function intentsFromModel(text, questions, lang) {
  const json = parseModelJson(text);
  const rows = Array.isArray(json.items) ? json.items : null;
  if (!rows) throw new Error("json");
  return questions.map((question) => {
    const found = rows.find((item) => String(item?.question || "").trim() === question);
    const intent = String(found?.intent || "");
    if (!INTENTS.includes(intent)) return { question, ok: false, intent: "", label: "", page: "" };
    return {
      question,
      ok: true,
      intent,
      label: INTENT_LABEL[intent][lang] || INTENT_LABEL[intent].en,
      page: INTENT_PAGE[intent][lang] || INTENT_PAGE[intent].en,
    };
  });
}

export async function runIntent({ input, provider, fetchImpl = fetch }) {
  const lang = input.lang === "en" ? "en" : "zh";
  const instruction = "Return only JSON {\"items\":[{\"question\":\"...\",\"intent\":\"information|comparison|transaction|navigation\"}]}. information means looking for facts, comparison means comparing, transaction means ready to buy, navigation means looking for the official site. Copy each question exactly. No other fields.";
  const result = await postChatCompletion({
    provider,
    messages: [
      { role: "system", content: instruction },
      { role: "user", content: input.questions.join("\n") },
    ],
    fetchImpl,
    maxTokens: 800,
    timeoutMs: 18_000,
    deadline: Date.now() + TOOL_BUDGET_MS,
  });
  if (!result.ok) return { ok: false, error: "retry" };
  return {
    ok: true,
    lang,
    generated: true,
    methodNote: `${sourceNote([provider.name?.[lang] || provider.name?.en || ""], lang)} ${INTENT_NOTE[lang]}`.trim(),
    items: intentsFromModel(result.content, input.questions, lang),
  };
}
