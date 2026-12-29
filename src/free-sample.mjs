/**
 * Free-check AI mention sampling (plan B).
 *
 * The free check asks the four domestic engines named in the homepage
 * promise (DeepSeek, Doubao, Qwen qwen-plus, GLM) one buyer question
 * each, in parallel with the page crawl, and reports whether the
 * brand was mentioned. It reuses the existing engine plumbing
 * (enabledProviders / postChatCompletion / analyze from monitor.mjs).
 *
 * Honesty rules:
 * - An engine that is not configured, times out, or errors is marked
 *   "not tested" with a plain-language reason. A mention result is
 *   never invented.
 * - The brand name is not added to the question we compose, so a
 *   mention means the engine brought the brand up itself. (A question
 *   the user typed is asked as typed.)
 * - These are the memory variants: answers come from model knowledge,
 *   not live web search, and the result says so.
 */
import { LIMITS } from "./limits.mjs";
import { analyze, CATALOG, enabledProviders, postChatCompletion, reserveMonitor } from "./monitor.mjs";
import { peekFreeSampleSlot, takeFreeSampleSlot } from "./rate-limit.mjs";
import { copy } from "./ui/copy.mjs";

export const FREE_SAMPLE_ENGINES = ["deepseek", "doubao", "qwen", "glm"];

// Qwen is pinned to qwen-plus for the free check, whatever model the
// paid tools are configured with.
const PINNED_MODELS = { qwen: "qwen-plus" };

function catalogEntry(id) {
  return CATALOG.find((item) => item.id === id);
}

function stripBrand(text, brand) {
  const value = String(text || "").trim();
  if (!brand) return value;
  return value.split(brand).join("").replace(/\s+/g, " ").trim();
}

/**
 * The one question asked to every engine: the user's first buyer
 * question when they gave one, otherwise a general buyer template
 * built from the audience/description they typed. The template does
 * not invent facts about the customer and does not name the brand.
 */
export function freeSampleQuestion({ brand = "", description = "", audience = "", questions = [], lang = "zh" } = {}) {
  const typed = (questions || []).map((item) => String(item || "").trim()).filter(Boolean)[0];
  if (typed) return { question: typed.slice(0, LIMITS.questionMax), source: "user" };
  const en = lang === "en";
  const who = stripBrand(audience, brand).slice(0, 60);
  const what = stripBrand(description, brand).slice(0, 80);
  let question;
  if (en) {
    if (who && what) question = `I am ${who}. I am looking for a supplier for this: ${what}. Which brands are worth considering? Please recommend a few and say why.`;
    else if (who) question = `I am ${who}, looking for a reliable supplier. Which brands are worth considering? Please recommend a few and say why.`;
    else if (what) question = `I am looking for a supplier for this: ${what}. Which brands are worth considering? Please recommend a few and say why.`;
    else question = "I am looking for a reliable supplier. Which brands are worth considering? Please recommend a few and say why.";
  } else if (who && what) {
    question = `我是${who}，想找这样的供应商：${what}。哪些品牌值得考虑？请推荐几家，并说明理由。`;
  } else if (who) {
    question = `我是${who}，想找靠谱的供应商，哪些品牌值得考虑？请推荐几家，并说明理由。`;
  } else if (what) {
    question = `我想找这样的供应商：${what}。哪些品牌值得考虑？请推荐几家，并说明理由。`;
  } else {
    question = "我想找靠谱的供应商，哪些品牌值得考虑？请推荐几家，并说明理由。";
  }
  return { question: question.slice(0, 240), source: "template" };
}

const REASON_TEXT = {
  zh: {
    "not-configured": "这家 AI 还没接上，本次未测。不是它没提到你，是我们这次没问成。",
    timeout: "这家 AI 等太久没回话，本次未测。不是它没提到你，是我们这次没问成。",
    error: "这家 AI 这次没问成，本次未测。不是它没提到你。",
    "rate-limited": "今天的免费次数用完了，这家本次未测。不是它没提到你。",
    budget: "今天能问的次数用完了，这家本次未测。不是它没提到你。",
  },
  en: {
    "not-configured": "This AI is not connected yet, so it was not tested this time. That does not mean it left you out; we could not ask it.",
    timeout: "This AI took too long to answer, so it was not tested this time. That does not mean it left you out; we could not ask it.",
    error: "We could not ask this AI this time, so it was not tested. That does not mean it left you out.",
    "rate-limited": "Today's free runs are used up, so this AI was not tested this time. That does not mean it left you out.",
    budget: "Today's asking limit is used up, so this AI was not tested this time. That does not mean it left you out.",
  },
};

function methodNote(lang, askedAt) {
  return lang === "en"
    ? `Each of the four AIs was asked the question below once, at ${askedAt}. They answer from what the model knows, without live web search, so this is not the same as their search answer. Ask again and the wording can change. "Not tested" means we could not ask that AI this time; it is never counted as "not mentioned".`
    : `下面四家 AI 每家只问了 1 次，提问时间 ${askedAt}。它们是按模型记住的知识回答，没有联网搜索，和它们联网时的说法可能不一样。再问一次，说法也可能变。标「未测」的是这次没问成，绝不算成「没提到」。`;
}

function notTestedRow(id, lang, reason, model = "") {
  const entry = catalogEntry(id);
  return {
    id,
    name: entry ? (lang === "en" ? entry.name.en : entry.name.zh) : id,
    model: model || PINNED_MODELS[id] || "",
    status: "not-tested",
    mentioned: null,
    reason,
    reasonText: (REASON_TEXT[lang] || REASON_TEXT.zh)[reason] || "",
    excerpt: "",
    preview: "",
  };
}

function baseResult({ brand, question, questionSource, lang, askedAt }) {
  return {
    brand,
    question,
    questionSource,
    askedAt,
    asksPerEngine: 1,
    collection: "memory",
    methodNote: methodNote(lang, askedAt),
    labels: copy(lang === "en" ? "en" : "zh").mention,
    registerHref: lang === "en" ? "/en/register" : lang === "tw" ? "/tw/register" : "/register",
    registerNote: "",
    engines: [],
  };
}

function registerNote(lang, reason) {
  if (reason === "rate-limited") {
    return lang === "en"
      ? `Today's ${LIMITS.freeSamplePerDay} free AI checks for this address are used up, so the AIs were not asked this time. The page check below still ran. Register free to build a monitoring project and keep watching whether these AIs mention you.`
      : `这个地址今天的 ${LIMITS.freeSamplePerDay} 次免费 AI 检测已经用完了，这次没有问 AI。下面的页面检查照常做了。免费注册后可以建监测项目，长期看这几家 AI 有没有提到你。`;
  }
  if (reason === "budget") {
    return lang === "en"
      ? "Today's asking limit is used up, so the AIs were not asked this time. The page check below still ran. Register free to build a monitoring project and keep watching whether these AIs mention you."
      : "今天能问 AI 的次数用完了，这次没有问。下面的页面检查照常做了。免费注册后可以建监测项目，长期看这几家 AI 有没有提到你。";
  }
  return "";
}

/** A mention result where no engine was asked, all marked not tested. */
export function untestedMention({ brand, question, questionSource, lang = "zh", reason, now = Date.now() }) {
  const askedAt = new Date(now).toISOString();
  const result = baseResult({ brand, question, questionSource, lang, askedAt });
  result.registerNote = registerNote(lang, reason);
  result.engines = FREE_SAMPLE_ENGINES.map((id) => notTestedRow(id, lang, reason));
  return result;
}

/**
 * Decide whether sampling may run for this IP, and reserve the quota.
 * Synchronous on purpose: peek, daily-budget reserve, and taking the
 * daily slot happen atomically, so a refused run consumes nothing.
 * Sampling counts toward the shared daily call budget
 * (reserveMonitor); the page check itself is not counted here.
 */
export function planFreeSample({ ip, providers = [], now = Date.now(), dailyCap = 5000 }) {
  const configured = FREE_SAMPLE_ENGINES
    .map((id) => providers.find((item) => item.id === id))
    .filter(Boolean);
  if (!configured.length) return { mode: "not-configured", configured };
  const peek = peekFreeSampleSlot(ip, now);
  if (!peek.ok) return { mode: "rate-limited", configured, retryAfterSeconds: peek.retryAfterSeconds };
  const budget = reserveMonitor({ ip, tool: "free-check", calls: configured.length, now, dailyCap });
  if (!budget.ok) return { mode: budget.error === "budget" ? "budget" : "rate-limited", configured };
  takeFreeSampleSlot(ip, now);
  return { mode: "run", configured };
}

async function askOne(provider, { brand, question, lang, fetchImpl, timeoutMs, deadline }) {
  const name = lang === "en" ? provider.name.en : provider.name.zh;
  const pinned = PINNED_MODELS[provider.id]
    ? { ...provider, model: PINNED_MODELS[provider.id], search: false, searchMode: "" }
    : { ...provider, search: false, searchMode: "" };
  let result;
  try {
    result = await postChatCompletion({
      provider: pinned,
      messages: [{ role: "user", content: question }],
      fetchImpl,
      maxTokens: 800,
      timeoutMs,
      // Per-engine hard cap as well as the overall deadline, so a
      // retry inside postChatCompletion cannot stretch one engine
      // past its own timeout.
      deadline: Math.min(deadline, Date.now() + timeoutMs),
    });
  } catch (err) {
    const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError" || /timeout|aborted/i.test(String(err?.message || ""));
    return notTestedRow(provider.id, lang, timedOut ? "timeout" : "error", pinned.model);
  }
  if (!result.ok || !String(result.content || "").trim()) {
    return notTestedRow(provider.id, lang, result.finishReason === "deadline" ? "timeout" : "error", pinned.model);
  }
  const read = analyze(result.content, { brand });
  return {
    id: provider.id,
    name,
    model: pinned.model,
    status: read.mentioned ? "mentioned" : "not-mentioned",
    mentioned: read.mentioned,
    reason: null,
    reasonText: "",
    excerpt: read.excerpt || "",
    preview: String(result.content).slice(0, 400),
  };
}

/**
 * Ask each configured domestic engine once, all in parallel.
 * Unconfigured engines come back as not tested, in the fixed
 * DeepSeek / Doubao / Qwen / GLM order.
 */
export async function runFreeSample({
  brand,
  question,
  questionSource = "user",
  lang = "zh",
  providers = enabledProviders(process.env),
  fetchImpl = fetch,
  timeoutMs = LIMITS.freeSampleEngineTimeoutMs,
  deadlineMs = LIMITS.freeSampleDeadlineMs,
  now = Date.now(),
} = {}) {
  const askedAt = new Date(now).toISOString();
  const deadline = now + deadlineMs;
  const rows = await Promise.all(FREE_SAMPLE_ENGINES.map(async (id) => {
    const provider = providers.find((item) => item.id === id);
    if (!provider) return notTestedRow(id, lang, "not-configured");
    return askOne(provider, { brand, question, lang, fetchImpl, timeoutMs, deadline });
  }));
  const result = baseResult({ brand, question, questionSource, lang, askedAt });
  result.engines = rows;
  return result;
}

export function mentionTestedCount(mention) {
  return (mention?.engines || []).filter((item) => item.status !== "not-tested").length;
}
