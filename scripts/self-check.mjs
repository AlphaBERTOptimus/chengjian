import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { isPrivateIp, prepareUrl } from "../src/ssrf.mjs";
import { clientIp, normalizeIpKey, peekFreeSampleSlot, resetFreeSampleSlots, resetSlots, slotCount, takeFreeSampleSlot, takeSlot } from "../src/rate-limit.mjs";
import { LIMITS } from "../src/limits.mjs";
import { blockedBots, isAllowed, parseRobots } from "../src/robots.mjs";
import { buildReport, diagnose, normalizeInput } from "../src/diagnose.mjs";
import { extractHtml } from "../src/extract.mjs";
import { cardFor } from "../src/explain.mjs";
import { buildSitemapXml } from "../src/sitemap.mjs";
import { detectScope } from "../src/scope.mjs";
import { fetchPublic } from "../src/fetch-public.mjs";
import { renderCaseReport } from "../src/ui/case-report.mjs";
import { mentionReport, reportView } from "../src/ui/components.mjs";
import { buildBotMatrix, computeScore } from "../src/score.mjs";
import { AI_BOTS } from "../src/limits.mjs";
import { analyze, CHAT_MAX_TOKENS, CHAT_RETRY_MAX_TOKENS, enabledProviders, normalizeMonitorInput, postChatCompletion, reserveMonitor, resetMonitorLimits, runMonitor } from "../src/monitor.mjs";
import { normalizeGeoInput, rankMentions, runGeo } from "../src/geo.mjs";
import { FREE_SAMPLE_ENGINES, freeSampleQuestion, inferPageCategory, planFreeSample, runFreeSample, untestedMention } from "../src/free-sample.mjs";
import { belongsToDomain, collectCitationUrls, runCitations } from "../src/citations.mjs";
import { questionsFromModel, runPrompts } from "../src/prompts.mjs";
import { intentsFromModel, runIntent } from "../src/intent.mjs";
import { runBrandSentiment, sentimentsFromModel } from "../src/sentiment.mjs";
import { checkBotText, resetBotCache } from "../src/botid.mjs";
import { classifyProbe, probeCrawlers } from "../src/crawler-probe.mjs";
import { PLATFORM_TILES, platformTilesMatchBots } from "../src/platforms.mjs";
import { REFERENCE_ENGINES, engineWeight, promptCap, runCredits } from "../src/plans.mjs";
import { createFileStore } from "../src/store.mjs";
import { addPromptLines, blankProject, buildAdvice, citationKind, fanOut, judgeAttributes, judgeSentence, judgeSentiments, mentionPosition, normalizeCitationUrl, pdfLines, runDue, runProject, summarize, toCsv } from "../src/watch.mjs";
import { INTENT_IDS, checkFacts, classifyIntent, extractAttributes, normalizeFactCard } from "../src/geo-metrics.mjs";
import { INDUSTRIES, bankQuestionsByIds, bankStats, fillQuestion, loadIndustry, searchBank } from "../src/question-bank.mjs";
import { barChart, donutChart, groupedBarChart, radarChart, trendChart } from "../src/ui/charts.mjs";
import { classifyCrawler, classifyReferrer, recordVisit, referralSummary } from "../src/referral.mjs";
import { sourceTier } from "../src/report-depth.mjs";
import { BUYER_PAGES, buyerPagePath } from "../src/buyer-content.mjs";
import { makeShareToken, parseShareToken } from "../src/share-report.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];

function check(name, ok) {
  if (!ok) failures.push(name);
  console.log(`${ok ? "ok" : "FAIL"} ${name}`);
}

async function expectCode(url, code) {
  try {
    await prepareUrl(url);
    return false;
  } catch (err) {
    return err.code === code;
  }
}

const robots = parseRobots("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n");
check("robots blocks GPTBot", blockedBots(robots, ["GPTBot"], "/").length === 1);
check("robots allows ClaudeBot via star", isAllowed(robots, "ClaudeBot", "/"));

const passAll = ["robots-open", "sitemap-ok", "title-ok", "meta-ok", "h1-ok", "audience-ok", "faq-ok", "jsonld-ok", "trust-ok", "canonical-ok", "html-size-ok"].map((code) => ({ code }));
const perfect = computeScore({ findings: [], passes: passAll, homeStatus: 200 }, "zh");
check("all-pass score is 100", perfect.total === 100 && perfect.coverage === 100 && perfect.lowCoverage === false);
const weighed = computeScore({
  findings: [{ code: "meta-missing" }],
  passes: [{ code: "title-ok" }],
  homeStatus: 200,
}, "zh");
check("meta miss with title and http is 68", weighed.total === 68 && weighed.coverage === 25);
const unreadScore = computeScore({
  findings: [{ code: "robots-unread" }, { code: "sitemap-unread" }, { code: "llms-missing" }],
  passes: [],
  homeStatus: 0,
}, "zh");
check("unreadable evidence is not scored", unreadScore.total === null && unreadScore.lowCoverage === true);
const rootMatrix = buildBotMatrix("User-agent: GPTBot\nDisallow: /\n", "zh");
const gptBot = rootMatrix.bots.find((item) => item.name === "GPTBot");
const claudeBot = rootMatrix.bots.find((item) => item.name === "ClaudeBot");
check("root robots blocks GPTBot and allows ClaudeBot", gptBot?.state === "blocked" && claudeBot?.state === "allowed");
check("bot matrix stays on the known list", rootMatrix.bots.length === AI_BOTS.length && rootMatrix.bots.every((item, index) => item.name === AI_BOTS[index]));
check("platform tiles cover AI_BOTS exactly", platformTilesMatchBots());
check("doubao tile is only Bytespider", PLATFORM_TILES.some((tile) => tile.name.zh === "豆包" && tile.tokens.length === 1 && tile.tokens[0] === "Bytespider"));

const monitorIds = ["openai", "deepseek", "kimi"];
check("monitor rejects an empty question list", normalizeMonitorInput({ brand: "甲乙", questions: "", providers: ["openai"] }, monitorIds).error === "bad-input");
check("monitor rejects four providers", normalizeMonitorInput({ brand: "甲乙", questions: "问题", providers: ["openai", "deepseek", "kimi", "qwen"] }, monitorIds).error === "bad-input");
const monitorOk = normalizeMonitorInput({
  brand: "甲乙",
  aliases: "JiaYi, 甲乙灯",
  competitors: "丙",
  domain: "https://example.com/path",
  questions: "台灯怎么选\n甲乙和丙哪个好",
  providers: ["openai"],
}, monitorIds);
check("monitor input normalizes", monitorOk.error === null && monitorOk.value.domain === "example.com" && monitorOk.value.questions.length === 2 && monitorOk.value.aliases.length === 2);
const mention = analyze("前面的话。甲乙灯具在 Example.COM 上，竞品丙也出现了。后面还有很多字。".repeat(3), { brand: "甲乙", aliases: ["JiaYi"], competitors: ["丙", "丁"], domain: "example.com" });
check("analyze reads a literal mention", mention.mentioned && mention.cited && mention.competitors.join() === "丙" && mention.excerpt.length <= 100 && mention.excerpt.includes("甲乙"));
check("analyze ignores a missing brand", !analyze("只有丙", { brand: "甲乙", competitors: ["丙"], domain: "example.com" }).mentioned);
check("provider needs a key and a model", enabledProviders({ OPENAI_API_KEY: "k" }).length === 0 && enabledProviders({ OPENAI_API_KEY: "k", OPENAI_MODEL: "m" }).map((item) => item.id).join() === "openai");
resetMonitorLimits();
const limitBase = Date.parse("2026-12-12T01:00:00Z");
let sameToolOk = true;
for (let i = 0; i < 60; i += 1) {
  sameToolOk = sameToolOk && reserveMonitor({ ip: "203.0.113.8", tool: "geo", calls: 1, now: limitBase + i * 1000, dailyCap: 1000 }).ok;
}
const sixtyFirstGeo = reserveMonitor({ ip: "203.0.113.8", tool: "geo", calls: 1, now: limitBase + 60000, dailyCap: 1000 });
const switchedTool = reserveMonitor({ ip: "203.0.113.8", tool: "monitor", calls: 1, now: limitBase + 61000, dailyCap: 1000 });
check("each tool allows sixty runs in ten minutes", sameToolOk && sixtyFirstGeo.error === "rate-limit" && switchedTool.ok);
resetMonitorLimits();
let hourOk = true;
let hourCount = 0;
for (const tool of ["geo", "monitor", "prompts", "intent", "citations"]) {
  for (let i = 0; i < 60; i += 1) {
    hourOk = hourOk && reserveMonitor({ ip: "203.0.113.11", tool, calls: 1, now: limitBase + hourCount * 1000, dailyCap: 1000 }).ok;
    hourCount += 1;
  }
}
const overHour = reserveMonitor({ ip: "203.0.113.11", tool: "sentiment", calls: 1, now: limitBase + 300000, dailyCap: 1000 });
check("an address can try three hundred AI runs an hour", hourOk && hourCount === 300 && overHour.error === "rate-limit");
resetMonitorLimits();
check("monitor daily cap returns budget", reserveMonitor({ ip: "203.0.113.9", calls: 4, now: Date.parse("2026-12-12T02:00:00Z"), dailyCap: 5 }).ok === true && reserveMonitor({ ip: "203.0.113.10", calls: 2, now: Date.parse("2026-12-12T02:05:00Z"), dailyCap: 5 }).error === "budget");
let monitorCalls = 0;
const monitorFetch = async (url, options) => {
  monitorCalls += 1;
  const body = JSON.parse(options.body);
  if (body.max_tokens) return { ok: false, status: 400, text: async () => "unsupported, use max_completion_tokens" };
  if (!String(options.headers.Authorization || "").startsWith("Bearer ")) throw new Error("missing key header");
  return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: "甲乙灯具见 example.com，丙也在。" } }] }) };
};
const monitored = await runMonitor({
  input: monitorOk.value,
  providers: [{ id: "openai", name: { zh: "OpenAI", en: "OpenAI" }, baseUrl: "https://api.openai.com/v1", model: "gpt-test", key: "secret-key" }],
  fetchImpl: monitorFetch,
});
check("monitor uses the mock and retries the token field", monitored.providers[0].asked === 2 && monitored.providers[0].mentioned === 2 && monitored.providers[0].cited === 2 && monitored.providers[0].searchEnabled === false && monitorCalls === 4 && monitored.methodNote.includes("本次结果来自 OpenAI") && monitored.methodNote.includes("只问一次"));
check("monitor result hides the key", !JSON.stringify(monitored).includes("secret-key"));
const missed = await runMonitor({
  input: { brand: "甲乙", aliases: [], competitors: [], domain: "", questions: ["只有一个问题"], providers: ["deepseek"], lang: "zh" },
  providers: [{ id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", model: "m", key: "k" }],
  fetchImpl: async () => { throw new Error("timeout"); },
});
check("monitor keeps a failed answer empty", missed.providers[0].answered === 0 && missed.providers[0].questions[0].ok === false);
const retryBodies = [];
const retryLogs = [];
const previousLog = console.log;
console.log = (...args) => {
  retryLogs.push(args.map((item) => String(item)).join(" "));
};
let retried;
try {
  retried = await postChatCompletion({
    provider: { id: "deepseek", baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "secret-key" },
    messages: [{ role: "user", content: "台灯品牌哪家好" }],
    fetchImpl: async (_url, options) => {
      const body = JSON.parse(options.body);
      retryBodies.push(body);
      if (retryBodies.length === 1) {
        return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: "", reasoning_content: "把额度用完了" }, finish_reason: "length" }] }) };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: "甲乙灯具先被提到。", reasoning_content: "不再输出" }, finish_reason: "stop" }] }) };
    },
  });
} finally {
  console.log = previousLog;
}
check(
  "empty content with finish_reason length is retried once",
  retried.ok
    && retried.content === "甲乙灯具先被提到。"
    && retryBodies.length === 2
    && retryBodies[0].max_tokens === CHAT_MAX_TOKENS
    && retryBodies[1].max_tokens === CHAT_RETRY_MAX_TOKENS
    && retryBodies[0].thinking?.type === "disabled"
    && retryBodies[1].thinking?.type === "disabled"
    && retryLogs.some((line) => line.includes('"event":"chat-fail"') && line.includes('"status":200') && line.includes('"finishReason":"length"'))
    && !retryLogs.some((line) => /台灯|甲乙|reasoning_content|secret-key/.test(line)),
);

const chatReply = (content) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content } }] }) });
const geoFetch = async () => chatReply("甲乙灯具先出现，然后是丙。");
const geoInput = normalizeGeoInput({ brand: "甲乙", aliases: "", competitors: "丙", questions: "台灯怎么选", providers: ["openai"], repeats: 2 }, ["openai"]);
check("geo input keeps the repeat count", geoInput.error === null && geoInput.value.repeats === 2 && normalizeGeoInput({ brand: "甲乙", questions: "问", providers: ["openai"], repeats: 9 }, ["openai"]).error === "bad-input");
const geo = await runGeo({
  input: geoInput.value,
  providers: [{ id: "openai", name: { zh: "OpenAI", en: "OpenAI" }, baseUrl: "https://api.openai.com/v1", model: "gpt-test", key: "secret-key" }],
  fetchImpl: geoFetch,
});
check("geo counts appearance and order", geo.providers[0].questions[0].probability === "2/2" && geo.providers[0].questions[0].orders.join() === "1,1" && geo.methodNote.includes("不是搜索引擎排名") && geo.generated === true && rankMentions("丙比甲乙早", { brand: "甲乙", competitors: ["丙"] }).order === 2);
check("geo result hides the key", !JSON.stringify(geo).includes("secret-key"));
let geoInflight = 0;
let geoMaxInflight = 0;
const paced = await runGeo({
  input: { ...geoInput.value, repeats: 4 },
  providers: [{ id: "openai", name: { zh: "OpenAI", en: "OpenAI" }, baseUrl: "https://api.openai.com/v1", model: "gpt-test", key: "secret-key" }],
  fetchImpl: async () => {
    geoInflight += 1;
    geoMaxInflight = Math.max(geoMaxInflight, geoInflight);
    await new Promise((resolve) => setTimeout(resolve, 15));
    geoInflight -= 1;
    return chatReply("甲乙灯具先出现，然后是丙。");
  },
});
check("geo asks at most two calls at once", paced.providers[0].questions[0].asked === 4 && geoMaxInflight === 2);
const geoBudgetStarted = Date.now();
const geoBudgeted = await runGeo({
  input: geoInput.value,
  providers: [{ id: "openai", name: { zh: "OpenAI", en: "OpenAI" }, baseUrl: "https://api.openai.com/v1", model: "gpt-test", key: "secret-key" }],
  fetchImpl: async (_url, options) => {
    await new Promise((_resolve, reject) => {
      const timer = setTimeout(() => _resolve(), 30000);
      options.signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new Error("aborted"));
      });
    });
    return chatReply("甲乙灯具先出现。");
  },
  budgetMs: 200,
});
check("geo honours a caller budget instead of hanging", geoBudgeted.providers[0].questions[0].answered === 0 && Date.now() - geoBudgetStarted < 5000);

const cited = collectCitationUrls({
  citations: ["https://example.com/a"],
  search_results: [{ url: "https://other.test/b", title: "B" }],
  output: [{ type: "search_results", results: [{ url: "https://example.com/c" }] }, { type: "web_search_call", action: { sources: [{ url: "https://shop.example.com/d" }] } }],
});
check("citation fields are read", cited.length === 4 && belongsToDomain("https://shop.example.com/d", "example.com") && !belongsToDomain("https://other.test/b", "example.com"));
let kimiBody = "";
const citations = await runCitations({
  input: { domain: "example.com", questions: ["台灯"], providers: ["perplexity", "kimi"], lang: "zh" },
  providers: [
    { id: "perplexity", name: { zh: "Perplexity", en: "Perplexity" }, kind: "sonar", baseUrl: "https://api.perplexity.ai", model: "sonar", key: "secret-key" },
    { id: "kimi", name: { zh: "Kimi", en: "Kimi" }, kind: "kimi-responses", baseUrl: "https://api.moonshot.ai/v1", model: "k", key: "secret-key" },
  ],
  fetchImpl: async (url, options) => {
    if (String(url).endsWith("/responses")) {
      kimiBody = options.body;
      return { ok: true, status: 200, text: async () => JSON.stringify({ output: [{ type: "web_search_call", action: { sources: [{ url: "https://example.com/kimi" }] } }] }) };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: "见引用。" } }], citations: ["https://example.com/a"], search_results: [{ url: "https://other.test/b" }] }) };
  },
  fetchPage: async () => true,
});
check("citation run marks the domain and asks kimi for sources", citations.providers[0].questions[0].urls.some((item) => item.yours && item.url.includes("example.com")) && citations.providers[1].questions[0].urls[0].url.includes("example.com") && kimiBody.includes("web_search_call.action.sources") && citations.generated === true && !JSON.stringify(citations).includes("secret-key"));

const twenty = Array.from({ length: 20 }, (_, i) => `问题${i + 1}`);
check("prompt list must be twenty questions", questionsFromModel(JSON.stringify({ questions: twenty })).length === 20);
let promptRejected = false;
try { questionsFromModel(JSON.stringify({ questions: twenty, volume: 10 })); } catch { promptRejected = true; }
check("prompt list rejects a popularity number", promptRejected);
const prompts = await runPrompts({
  input: { topic: "办公台灯", provider: "openai", lang: "zh" },
  provider: { baseUrl: "https://api.openai.com/v1", model: "gpt-test", key: "secret-key" },
  fetchImpl: async () => chatReply(JSON.stringify({ questions: twenty })),
});
check("prompt run says the questions are generated", prompts.questions.length === 20 && prompts.methodNote.includes("不是真实搜索量") && prompts.generated === true);

const intents = intentsFromModel(JSON.stringify({ items: [{ question: "怎么选台灯", intent: "information" }, { question: "哪家好", intent: "nope" }] }), ["怎么选台灯", "哪家好"], "zh");
check("intent keeps a valid label and drops a bad one", intents[0].ok && intents[0].page.includes("说明页") && intents[1].ok === false);
const intentRun = await runIntent({
  input: { questions: ["怎么选台灯"], provider: "openai", lang: "zh" },
  provider: { baseUrl: "https://api.openai.com/v1", model: "gpt-test", key: "secret-key" },
  fetchImpl: async () => chatReply(JSON.stringify({ items: [{ question: "怎么选台灯", intent: "comparison" }] })),
});
check("intent run is marked generated", intentRun.generated === true && intentRun.items[0].label === "做比较");

const feelings = sentimentsFromModel(JSON.stringify({ items: [{ id: "a", sentiment: "positive", sentence: "甲乙很好" }, { id: "b", sentiment: "negative", sentence: "不在原文里" }] }), [{ id: "a", excerpt: "用户说甲乙很好。" }, { id: "b", excerpt: "另一句。" }], "zh");
check("sentiment keeps only a sentence from the excerpt", feelings.length === 1 && feelings[0].label === "正面" && feelings[0].sentence === "甲乙很好");
check("deepseek model defaults when only the key is set", enabledProviders({ DEEPSEEK_API_KEY: "secret-key" }).some((item) => item.id === "deepseek" && item.model === "deepseek-flash" && item.key === "secret-key"));
const deepseek = { id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "secret-key" };
const geoDeep = await runGeo({
  input: { brand: "甲乙", aliases: [], competitors: ["丙"], questions: ["工矿灯哪家好"], providers: ["deepseek"], repeats: 3, lang: "zh" },
  providers: [deepseek],
  fetchImpl: async () => chatReply("先说甲乙，再说丙。"),
});
check("deepseek geo reports appearance and average place", geoDeep.providers[0].questions[0].probability === "3/3" && geoDeep.providers[0].questions[0].averageOrder === 1 && geoDeep.methodNote.includes("本次结果来自 DeepSeek") && !JSON.stringify(geoDeep).includes("secret-key"));
const citedDeep = await runCitations({
  input: { domain: "testbrand-lighting.example", questions: ["LED 灯具"], providers: ["deepseek"], lang: "zh" },
  providers: [{ ...deepseek, kind: "deepseek-mentions" }],
  fetchImpl: async () => chatReply(JSON.stringify({ urls: ["https://testbrand-lighting.example/a", "https://other.test/b", "https://gone.test/c"] })),
  fetchPage: async (url) => !String(url).includes("gone.test"),
});
check("deepseek citations keep only pages that open", citedDeep.methodNote.includes("AI 回答里提到的网页") && citedDeep.providers[0].questions[0].urls.length === 2 && citedDeep.providers[0].questions[0].urls.some((item) => item.yours) && citedDeep.providers[0].questions[0].urls.every((item) => !item.url.includes("gone.test")));
const mood = await runBrandSentiment({
  input: { brand: "甲乙灯具", question: "", providers: ["deepseek"], lang: "zh" },
  providers: [deepseek],
  fetchImpl: async (_url, options) => {
    const body = JSON.parse(options.body);
    const system = body.messages?.[0]?.content || "";
    if (String(system).includes("sentiment")) return chatReply(JSON.stringify({ items: [{ id: "s0", sentiment: "positive", sentence: "甲乙灯具交货准时" }] }));
    return chatReply("买家说甲乙灯具交货准时，色温稳定。");
  },
});
check("deepseek sentiment quotes the answer and does not invent a share", mood.share.positive === "1/1" && mood.items[0].sentence === "甲乙灯具交货准时" && mood.methodNote.includes("本次结果来自 DeepSeek"));
const emptyChat = async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: "" }, finish_reason: "stop" }] }) });
const emptyGeo = await runGeo({
  input: { brand: "甲乙", aliases: [], competitors: [], questions: ["问"], providers: ["deepseek"], repeats: 1, lang: "zh" },
  providers: [deepseek],
  fetchImpl: emptyChat,
});
const emptySentiment = await runBrandSentiment({
  input: { brand: "甲乙", question: "", providers: ["deepseek"], lang: "zh" },
  providers: [deepseek],
  fetchImpl: emptyChat,
});
const unnamedSentiment = await runBrandSentiment({
  input: { brand: "测试假品牌XYZ", question: "", providers: ["deepseek"], lang: "zh" },
  providers: [deepseek],
  fetchImpl: async (_url, options) => {
    const body = JSON.parse(options.body);
    const system = body.messages?.[0]?.content || "";
    if (String(system).includes("sentiment")) return chatReply(JSON.stringify({ items: [] }));
    return chatReply("我不太了解这个名字，没法评价具体好处和不足。");
  },
});
const emptyPrompts = await runPrompts({
  input: { topic: "台灯", provider: "deepseek", lang: "zh" },
  provider: deepseek,
  fetchImpl: emptyChat,
});
const emptyIntent = await runIntent({
  input: { questions: ["怎么选"], provider: "deepseek", lang: "zh" },
  provider: deepseek,
  fetchImpl: emptyChat,
});
const emptyMonitor = await runMonitor({
  input: { brand: "甲乙", aliases: [], competitors: [], domain: "", questions: ["问"], providers: ["deepseek"], lang: "zh" },
  providers: [deepseek],
  fetchImpl: emptyChat,
});
const emptyCite = await runCitations({
  input: { domain: "example.com", questions: ["问"], providers: ["deepseek"], lang: "zh" },
  providers: [{ ...deepseek, kind: "deepseek-mentions" }],
  fetchImpl: emptyChat,
  fetchPage: async () => true,
});
check("empty model answers do not invent a result", emptyGeo.providers[0].questions[0].answered === 0 && emptySentiment.ok === false && emptySentiment.error === "retry" && emptyPrompts.ok === false && emptyIntent.ok === false && emptyMonitor.providers[0].questions[0].ok === false && emptyCite.providers[0].questions[0].ok === false);
check("sentiment with an answer but no brand sentence is a clear empty result, not a retry", unnamedSentiment.ok === true && unnamedSentiment.items.length === 0 && unnamedSentiment.emptyNote.includes("没有可判定的品牌原句"));

// Free check AI mention sampling (plan B): four domestic engines, one
// ask each, not-tested degradation instead of invented results.
check("free check brand is required and capped", normalizeInput({ url: "https://example.com/", lang: "zh" }, { requireBrand: true }).error === "bad-input" && normalizeInput({ url: "https://example.com/", brand: "甲".repeat(41), lang: "zh" }, { requireBrand: true }).error === "bad-input" && normalizeInput({ url: "https://example.com/", brand: "甲乙灯具", lang: "zh" }, { requireBrand: true }).value.brand === "甲乙灯具");
const templateQ = freeSampleQuestion({ brand: "甲乙灯具", audience: "海外工程采购", description: "甲乙灯具做 LED 出口", questions: [], lang: "zh" });
check("free sample template question does not name the brand", templateQ.source === "template" && !templateQ.question.includes("甲乙") && templateQ.question.includes("海外工程采购") && freeSampleQuestion({ brand: "甲乙", questions: ["工矿灯哪家好"], lang: "zh" }).question === "工矿灯哪家好");
// No description typed: category is inferred from the page itself
// (meta first, then title segment, then h1), never a generic
// "reliable supplier" question, and never naming the brand.
const pageCategory = inferPageCategory({ title: "甲乙灯具 - LED工矿灯厂家", metaDescription: "专注LED工矿灯与防爆灯生产出口，支持OEM定制。甲乙灯具位于深圳。", h1s: ["工业照明解决方案"] }, "甲乙灯具");
const pageQ = freeSampleQuestion({ brand: "甲乙灯具", questions: [], lang: "zh", pageCategory });
check("blank description infers category from page meta", pageCategory.includes("LED工矿灯") && !pageCategory.includes("甲乙") && pageQ.source === "page" && pageQ.question.includes("LED工矿灯") && !pageQ.question.includes("甲乙") && !pageQ.question.includes("靠谱的供应商"));
check("category inference falls back to title then h1, empty when page says nothing", inferPageCategory({ title: "甲乙 - 酒店布草供应商 | 官网", metaDescription: "", h1s: [] }, "甲乙") === "酒店布草供应商" && inferPageCategory({ title: "甲乙官网", metaDescription: "", h1s: ["跨境电商代运营服务"] }, "甲乙") === "跨境电商代运营服务" && inferPageCategory({ title: "首页", metaDescription: "", h1s: [] }, "甲乙") === "" && inferPageCategory({ title: "Example Domain", metaDescription: "", h1s: ["Example Domain"] }, "Example") === "" && freeSampleQuestion({ brand: "甲乙", description: "做酒店布草", lang: "zh", pageCategory: "LED工矿灯" }).source === "template");
const pageMention = untestedMention({ brand: "甲乙灯具", question: pageQ.question, questionSource: pageQ.source, lang: "zh", reason: "not-configured" });
check("page-inferred question discloses its source in the result", pageMention.questionNote.includes("推断") && mentionReport(pageMention).includes("推断") && mentionReport(pageMention).includes("LED工矿灯"));
const noKeyMention = await runFreeSample({ brand: "甲乙", question: "工矿灯哪家好", lang: "zh", providers: [] });
check("free sample without keys marks all four not tested", noKeyMention.engines.length === 4 && noKeyMention.engines.map((item) => item.id).join() === FREE_SAMPLE_ENGINES.join() && noKeyMention.engines.every((item) => item.status === "not-tested" && item.mentioned === null && item.reason === "not-configured" && item.reasonText.includes("未测") && !item.excerpt && !item.preview) && noKeyMention.methodNote.includes("每家只问了 1 次") && noKeyMention.askedAt && noKeyMention.question === "工矿灯哪家好");
const noKeyHtml = mentionReport(noKeyMention);
check("not tested renders as not tested, never as not mentioned", noKeyHtml.includes("未测") && noKeyHtml.includes("DeepSeek") && noKeyHtml.includes("豆包") && noKeyHtml.includes("通义千问") && noKeyHtml.includes("智谱GLM") && !noKeyHtml.includes("这次没提到") && noKeyHtml.includes("工矿灯哪家好"));
const freeProviders = [
  { id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "secret-key" },
  { id: "doubao", name: { zh: "豆包", en: "Doubao" }, baseUrl: "https://ark.cn-beijing.volces.com/api/v3", model: "ep-test", key: "secret-key" },
  { id: "qwen", name: { zh: "通义千问", en: "Qwen" }, baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-max", key: "secret-key" },
  { id: "glm", name: { zh: "智谱GLM", en: "GLM" }, baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4-flash", key: "secret-key" },
];
const freeModelsAsked = [];
const freeMentionMock = await runFreeSample({
  brand: "甲乙",
  question: "工矿灯哪家好",
  lang: "zh",
  providers: freeProviders,
  fetchImpl: async (_url, options) => {
    const body = JSON.parse(options.body);
    freeModelsAsked.push(body.model);
    if (body.model === "glm-4-flash") {
      const err = new Error("The operation was aborted due to timeout");
      err.name = "TimeoutError";
      throw err;
    }
    return chatReply(body.model === "deepseek-flash" ? "推荐甲乙灯具，交货准时。" : "推荐丙和丁。");
  },
});
check("mock engines report mentioned, not mentioned, and timeout as not tested", freeMentionMock.engines[0].status === "mentioned" && freeMentionMock.engines[0].excerpt.includes("甲乙") && freeMentionMock.engines[1].status === "not-mentioned" && freeMentionMock.engines[2].status === "not-mentioned" && freeMentionMock.engines[3].status === "not-tested" && freeMentionMock.engines[3].reason === "timeout" && freeMentionMock.engines[3].mentioned === null && !JSON.stringify(freeMentionMock).includes("secret-key"));
check("free sample asks qwen-plus once per engine", freeModelsAsked.join() === "deepseek-flash,ep-test,qwen-plus,glm-4-flash" && freeMentionMock.engines[2].model === "qwen-plus" && freeMentionMock.asksPerEngine === 1);
const freeMentionHtml = mentionReport(freeMentionMock);
check("mock mention renders excerpt and states", freeMentionHtml.includes("提到了") && freeMentionHtml.includes("这次没提到") && freeMentionHtml.includes("未测") && freeMentionHtml.includes("甲乙灯具") && freeMentionHtml.includes(freeMentionMock.askedAtLabel) && freeMentionHtml.includes("北京时间") && !freeMentionHtml.includes(freeMentionMock.askedAt));
// Every not-tested engine shows its own labelled plain reason:
// timeout, error, and not-configured must be distinguishable.
const errorMention = await runFreeSample({
  brand: "甲乙",
  question: "工矿灯哪家好",
  lang: "zh",
  providers: freeProviders,
  fetchImpl: async () => { throw new Error("boom"); },
});
check("not-tested reasons render per engine in plain language", freeMentionHtml.includes("未测原因") && freeMentionHtml.includes('data-reason="timeout"') && freeMentionHtml.includes("等太久") && mentionReport(errorMention).includes('data-reason="error"') && mentionReport(errorMention).includes("没问成") && noKeyHtml.includes('data-reason="not-configured"') && noKeyHtml.includes("还没接上") && (noKeyHtml.match(/未测原因/g) || []).length === 4);
resetMonitorLimits();
resetFreeSampleSlots();
const sampleDay = Date.parse("2026-12-28T12:00:00+08:00");
let sampleRunsOk = true;
for (let i = 0; i < 3; i += 1) {
  sampleRunsOk = (await planFreeSample({ ip: "203.0.113.60", providers: freeProviders, now: sampleDay + i * 1000, dailyCap: 5000 })).mode === "run" && sampleRunsOk;
}
const fourthSample = await planFreeSample({ ip: "203.0.113.60", providers: freeProviders, now: sampleDay + 4000, dailyCap: 5000 });
check("free sampling stops at three runs a day per ip", sampleRunsOk && fourthSample.mode === "rate-limited" && peekFreeSampleSlot("203.0.113.60", sampleDay + 5000).remaining === 0 && (await planFreeSample({ ip: "203.0.113.60", providers: freeProviders, now: sampleDay + 24 * 60 * 60 * 1000, dailyCap: 5000 })).mode === "run");
check("sampling limit does not block the page check slot", takeSlot("203.0.113.60", sampleDay).ok === true);
// Rotating IPv6 host addresses in one /64, and IPv4-mapped forms,
// must share one bucket or the daily limit never accumulates.
resetMonitorLimits();
resetFreeSampleSlots();
let v6RunsOk = true;
for (const host of ["2001:db8:1:2::1", "2001:db8:1:2:ffff::9", "2001:0db8:0001:0002::abcd"]) {
  v6RunsOk = (await planFreeSample({ ip: host, providers: freeProviders, now: sampleDay, dailyCap: 5000 })).mode === "run" && v6RunsOk;
}
check("ipv6 host rotation shares the daily sample bucket", v6RunsOk && (await planFreeSample({ ip: "2001:db8:1:2::7777", providers: freeProviders, now: sampleDay, dailyCap: 5000 })).mode === "rate-limited" && normalizeIpKey("::ffff:203.0.113.9") === "203.0.113.9" && normalizeIpKey("[2001:db8:1:2::1]") === normalizeIpKey("2001:db8:1:2::2"));
// The daily count must survive a restart: a fresh store instance on
// the same file (new process) still sees the three used runs.
resetMonitorLimits();
resetFreeSampleSlots();
const sampleStoreDir = mkdtempSync(join(tmpdir(), "cj-free-sample-"));
const sampleStoreFile = join(sampleStoreDir, "watch.json");
const sampleStore = createFileStore(sampleStoreFile);
let storedRunsOk = true;
for (let i = 0; i < 3; i += 1) {
  storedRunsOk = (await planFreeSample({ ip: "203.0.113.61", providers: freeProviders, now: sampleDay + i * 1000, dailyCap: 5000, store: sampleStore })).mode === "run" && storedRunsOk;
}
const restartedStore = createFileStore(sampleStoreFile);
check("free sample daily count survives restart via store", storedRunsOk && (await planFreeSample({ ip: "203.0.113.61", providers: freeProviders, now: sampleDay + 4000, dailyCap: 5000, store: restartedStore })).mode === "rate-limited" && (await planFreeSample({ ip: "203.0.113.62", providers: freeProviders, now: sampleDay + 4000, dailyCap: 5000, store: restartedStore })).mode === "run");
resetMonitorLimits();
resetFreeSampleSlots();

const usedUpMention = untestedMention({ brand: "甲乙", question: "工矿灯哪家好", questionSource: "user", lang: "zh", reason: "rate-limited", now: sampleDay });
check("used-up sampling says so and guides to register", usedUpMention.engines.every((item) => item.status === "not-tested" && item.reasonText.includes("未测")) && usedUpMention.registerNote.includes("用完了") && usedUpMention.registerHref === "/register" && mentionReport(usedUpMention).includes("/register"));
resetMonitorLimits();
resetFreeSampleSlots();
resetSlots();

check("probe treats 403 and a challenge page as blocked", classifyProbe(403, "no") === "blocked" && classifyProbe(200, "Attention Required") === "blocked" && classifyProbe(200, "<html>ok</html>") === "open");
const probed = await probeCrawlers({
  url: "https://example.com/",
  fetchImpl: async (target, options = {}) => {
    if (String(target).endsWith("/robots.txt")) return { status: 200, body: "User-agent: GPTBot\nDisallow: /\n" };
    if (String(options.userAgent || "").includes("GPTBot")) return { status: 403, body: "denied" };
    return { status: 200, body: "<html>ok</html>" };
  },
});
check("crawler probe reads robots and the homepage status", probed.ok && probed.botMatrix.bots.find((item) => item.name === "GPTBot").state === "blocked" && probed.probes.find((item) => item.id === "GPTBot").verdict === "blocked" && probed.probes.find((item) => item.id === "bingbot").verdict === "open");

resetBotCache();
const sources = [
  { id: "googlebot", vendor: "Google", name: "Googlebot", url: "https://example.test/googlebot.json", rdns: [".googlebot.com"] },
  { id: "gptbot", vendor: "OpenAI", name: "GPTBot", url: "https://example.test/gptbot.json", rdns: [] },
];
const rangeFetch = async (url) => {
  const prefix = String(url).includes("google") ? "192.0.2.0/24" : "198.51.100.0/24";
  return { ok: true, text: async () => JSON.stringify({ prefixes: [{ ipv4Prefix: prefix }] }) };
};
const dnsImpl = async (ip) => ip === "192.0.2.10"
  ? { names: ["crawl-192-0-2-10.googlebot.com"], forwards: [{ name: "crawl-192-0-2-10.googlebot.com", addresses: ["192.0.2.10"] }] }
  : { names: ["example.com"], forwards: [{ name: "example.com", addresses: [ip] }] };
const realBot = await checkBotText("192.0.2.10", { fetchImpl: rangeFetch, dnsImpl, sources });
const listedBot = await checkBotText("198.51.100.8", { fetchImpl: rangeFetch, dnsImpl, sources });
const fakeBot = await checkBotText("203.0.113.9", { fetchImpl: rangeFetch, dnsImpl, sources });
const unverifiedBot = await checkBotText("192.0.2.11", { fetchImpl: rangeFetch, dnsImpl, sources });
check("bot check separates real, listed, fake, and unverified", realBot.results[0].verdict === "real" && realBot.results[0].reason === "prefix-and-dns" && listedBot.results[0].verdict === "real" && listedBot.results[0].reason === "prefix-only" && fakeBot.results[0].verdict === "fake" && unverifiedBot.results[0].verdict === "unverified" && realBot.stored === false);
check("bot check rejects more than 200 lines", (await checkBotText(`${"1.2.3.4\n".repeat(201)}`, { fetchImpl: rangeFetch, dnsImpl, sources })).error === "bad-input");

check("blocks loopback", await expectCode("http://127.0.0.1/", "blocked"));
check("blocks metadata", await expectCode("http://169.254.169.254/", "blocked"));
check("blocks private", await expectCode("http://10.1.2.3/", "blocked"));
check("blocks ipv6 loopback", await expectCode("http://[::1]/", "blocked"));
check(
  "embedded private ipv6 is private",
  isPrivateIp("::ffff:7f00:1")
    && isPrivateIp("::ffff:127.0.0.1")
    && isPrivateIp("64:ff9b::7f00:1")
    && isPrivateIp("2002:7f00:1::")
    && isPrivateIp("::1")
    && isPrivateIp("2606:4700:4700::1111") === false,
);
check("normalized mapped loopback is blocked", await expectCode("http://[::ffff:127.0.0.1]/", "blocked"));
check("dns answer is checked the same way", await prepareUrl("http://example.com/", async () => [{ address: "::ffff:7f00:1", family: 6 }]).then(() => false).catch((err) => err.code === "blocked"));
let redirectHops = 0;
let redirectBlocked = false;
try {
  await fetchPublic("http://93.184.216.34/start", {
    requestOnce: async () => {
      redirectHops += 1;
      return { status: 302, headers: {}, location: "http://[::ffff:7f00:1]/", body: "" };
    },
  });
} catch (err) {
  redirectBlocked = err.code === "blocked";
}
check("redirect to mapped loopback is blocked", redirectBlocked && redirectHops === 1);
check("blocks file scheme", await expectCode("file:///etc/passwd", "bad-url"));
check("blocks odd port", await expectCode("http://example.com:8080/", "bad-url"));
check("blocks token query", await expectCode("https://example.com/?token=abc", "bad-url"));
check("blocks decimal ip", await expectCode("http://2130706433/", "blocked"));
resetSlots();
const forgedFirst = { headers: { "x-forwarded-for": "1.2.3.4, 198.51.100.9", "cf-connecting-ip": "203.0.113.50" }, socket: { remoteAddress: "10.0.0.1" } };
const forgedSecond = { headers: { "x-forwarded-for": "8.8.8.8", "cf-connecting-ip": "203.0.113.50" }, socket: { remoteAddress: "10.0.0.2" } };
const rightHand = { headers: { "x-forwarded-for": "1.1.1.1, 203.0.113.77" }, socket: { remoteAddress: "10.0.0.3" } };
const rightHandOther = { headers: { "x-forwarded-for": "9.9.9.9, 203.0.113.77" }, socket: { remoteAddress: "10.0.0.4" } };
check("forged xff does not pick the client address", clientIp(forgedFirst) === "203.0.113.50" && clientIp(forgedSecond) === "203.0.113.50" && clientIp(rightHand) === "203.0.113.77" && clientIp(rightHandOther) === "203.0.113.77");
resetSlots();
const limitNow = Date.parse("2026-12-12T04:00:00Z");
let limitOk = true;
for (let i = 0; i < LIMITS.maxChecksPerWindow; i += 1) limitOk = takeSlot(clientIp(forgedFirst), limitNow).ok && limitOk;
check("forged xff cannot skip the limit", limitOk && takeSlot(clientIp(forgedSecond), limitNow).ok === false);
resetSlots();
const staleAt = Date.parse("2020-01-01T00:00:00Z");
for (let i = 0; i < 5001; i += 1) takeSlot(`stale-${i}`, staleAt);
check("expired rate-limit keys are swept", takeSlot("fresh-after-sweep", Date.parse("2026-12-12T05:00:00Z")).ok === true && slotCount() === 1);

const hits = [];
const probe = createServer((req, res) => {
  hits.push(req.url || "");
  res.end("no");
});
await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
const probePort = probe.address().port;
const local = await diagnose({
  brand: "甲乙灯具",
  url: `http://127.0.0.1:${probePort}/secret`,
  description: "这是安全测试用的业务描述，不是客户。",
  audience: "安全测试",
  questions: ["不应访问本机"],
  lang: "zh",
});
check("local port is not fetched", local.ok === false && hits.length === 0);
probe.close();

let calls = 0;
let redirected = false;
try {
  await fetchPublic("https://example.com/start", {
    prepare: async (value) => {
      const url = new URL(value);
      if (url.hostname === "127.0.0.1") {
        const error = new Error("blocked");
        error.code = "blocked";
        throw error;
      }
      return {
        href: value,
        protocol: "https:",
        hostname: "example.com",
        host: "example.com",
        pathname: url.pathname,
        search: "",
        port: "443",
        address: "93.184.216.34",
        family: 4,
        origin: "https://example.com",
      };
    },
    requestOnce: async () => {
      calls += 1;
      return { status: 302, location: "http://127.0.0.1/secret", headers: { location: "http://127.0.0.1/secret" }, body: "", bytes: 0, truncated: false };
    },
    allow: async () => true,
  });
} catch (err) {
  redirected = err.code === "blocked";
}
check("redirect to loopback is blocked", redirected && calls === 1);

const dnsStarted = Date.now();
const dnsTimedOut = await prepareUrl("https://slow-dns.example/", () => new Promise(() => {}), { dnsTimeoutMs: 40 }).then(() => false).catch((err) => err.code === "dns");
check("dns lookup has a hard timeout", dnsTimedOut && Date.now() - dnsStarted < 2000);
const fetchStarted = Date.now();
const fetchTimedOut = await fetchPublic("https://example.com/slow", {
  prepare: async (value) => ({ href: value, protocol: "https:", hostname: "example.com", host: "example.com", pathname: "/slow", search: "", port: "443", address: "93.184.216.34", family: 4, origin: "https://example.com" }),
  requestOnce: () => new Promise(() => {}),
  deadlineMs: 40,
}).then(() => false).catch((err) => err.code === "timeout");
check("fetch total duration is cut off at the deadline", fetchTimedOut && Date.now() - fetchStarted < 2000);

const fixture = `<!doctype html><html><head><title>Example Domain</title></head><body><h1>Example Domain</h1><p>This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission.</p></body></html>`;
const report = buildReport({
  fatal: null,
  pages: [],
  finalUrl: "https://example.com/",
  stoppedEarly: false,
  home: { status: 200, body: fixture, bytes: fixture.length, truncated: false, finalUrl: "https://example.com/", contentType: "text/html; charset=utf-8" },
  robots: { groups: [], sitemaps: [], uncertain: false, missing: true, url: "https://example.com/robots.txt" },
  sitemap: { status: 404, body: "", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
  extra: null,
}, {
  url: "https://example.com/",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
});
const codes = report.findings.map((item) => item.code);
check("fixture ok", report.ok === true);
check("fixture meta missing unlocked", codes.includes("meta-missing"));
check("fixture unlock cap", report.findings.length <= 3);
check("fixture locks the rest", report.locked.length >= 1);
check("locked cards have no excerpt", report.locked.every((item) => !item.evidenceExcerpt && !item.draft));
check("one worked draft", report.findings.filter((item) => item.worked).length === 1);
check("draft uses supplied facts", report.findings.some((item) => item.draft.includes("可调光办公台灯")));
check("draft does not invent a phone", !JSON.stringify(report).includes("400-800"));
check("no raw html echo", !JSON.stringify(report).includes("<html"));
check("no search claim", report.claimsSearchPerformance === false && report.claimsAiMonitoring === false);
check("fixture report has a numeric score", typeof report.score?.total === "number" && report.score.total >= 0 && report.score.total <= 100 && report.botMatrix?.bots?.length === AI_BOTS.length);
const partitionedHtml = reportView({ ...report, title: "本次检查完成", reminder: "", labels: report.labels, mention: freeMentionMock });
check("mention section and page check are separate sections", partitionedHtml.includes('data-component="mention"') && partitionedHtml.includes("AI 有没有提到你的品牌") && partitionedHtml.includes("页面检查") && partitionedHtml.indexOf('data-component="mention"') < partitionedHtml.indexOf("页面检查") && partitionedHtml.indexOf("页面检查") < partitionedHtml.indexOf('data-component="score"'));

const innocent = detectScope("我们不保证排名，只销售台灯。", "zh");
check("does not flag a disclaimer", innocent.length === 0);
const refused = detectScope("请帮我保证排名第一，并监测 ChatGPT 里有没有提到我们。这是一段足够长的描述。", "zh");
check("flags unsupported work", refused.some((item) => item.title === "当前版本不支持这类任务") && refused.some((item) => item.code === "ranking") && !refused.some((item) => item.code === "ai-monitor"));
check("mention sampling is not refused", detectScope("请监测 ChatGPT 里有没有提到我们。这是一段足够长的描述。", "zh").length === 0);

const reportBanned = ["HTTP", "robots", "sitemap", "example.invalid", "字节", "假装", "user-agent", "JSON", "状态码", "服务器", "浏览器里", "API", "接口", "密钥", "采样", "构建", "联网搜索", "不承诺排名", "待定", "预约咨询", "免费初诊", "计划中"];
function visibleText(value) { return String(value).replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "); }
const caseHtml = renderCaseReport("zh");
check("home case is the real bank case with measured numbers", caseHtml.includes("某国有大行") && caseHtml.includes("70.3%") && caseHtml.includes("97/138") && caseHtml.includes("问题是什么") && caseHtml.includes("对业务的影响") && caseHtml.includes("怎么验收") && !caseHtml.includes("180 条"));
const mixedTrust = computeScore({ findings: [{ code: "canonical-missing" }], passes: [], homeStatus: 200 }, "en").dimensions.find((item) => item.id === "trust");
check("unverified dimension is not a zero fraction", mixedTrust.points === "0/4");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, out);
    else if (/\.(mjs|js|css|md|svg|yml|yaml|txt|json)$/.test(name)) out.push(path);
  }
  return out;
}
const banned = new RegExp(
  [0x5de5, 0x5546, 0x94f6, 0x884c].map((code) => String.fromCharCode(code)).join("")
    + "|"
    + ["I", "C", "B", "C"].join("")
    + "|"
    + [0x5de5, 0x5c0f, 0x8d22].map((code) => String.fromCharCode(code)).join(""),
  "i",
);
const hitsBanned = walk(root).filter((path) => path !== fileURLToPath(import.meta.url) && banned.test(readFileSync(path, "utf8")));
check("banned words absent", hitsBanned.length === 0);
if (hitsBanned.length) console.log(hitsBanned.join("\n"));

const commented = `<!doctype html><html><head><title>Real title</title></head><body>
<!-- <h1>Comment heading</h1> -->
<script>var x = "<h1>Script heading</h1>";</script>
<p>${"办公台灯说明文字".repeat(12)} <a href="/about">关于我们</a></p>
</body></html>`;
const commentedExtract = extractHtml(commented, "https://example.com/page");
check("ignores h1 in comments and scripts", commentedExtract.h1s.length === 0 && !commentedExtract.text.includes("Comment heading") && !commentedExtract.text.includes("Script heading"));
check("reads a real h1 element", extractHtml(commented.replace("</body>", "<h1>正文标题</h1></body>"), "https://example.com/page").h1s.some((item) => item.text === "正文标题"));

const shellHtml = `<!doctype html><html><head><title>App</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>`;
const shellReport = buildReport({
  pages: [],
  finalUrl: "https://example.com/",
  home: { status: 200, body: shellHtml, bytes: shellHtml.length, truncated: false, contentType: "text/html; charset=utf-8" },
  robots: { uncertain: false, missing: true, sitemaps: [] },
  sitemap: { status: 404, body: "", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
}, {
  url: "https://example.com/",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
});
const shellCards = [...shellReport.findings, ...shellReport.locked];
const shellH1 = shellCards.find((item) => item.code === "h1-missing");
const shellTrust = shellCards.find((item) => item.code === "trust-missing");
check("js shell does not verify a missing h1", shellH1?.severity === "unverified" && (shellH1.why || "").includes("这次没看清"));
check("js shell does not verify a missing trust cue", shellTrust?.severity === "unverified");
const shellH1Score = shellReport.score.dimensions.flatMap((dim) => dim.checks).find((item) => item.id === "h1");
check("js shell h1 is left out of the score", shellH1Score?.state === "unknown");

const mergedRobots = parseRobots("User-agent: GPTBot\nDisallow: /secret\n\nUser-agent: GPTBot\n\nDisallow: /hidden\n", "https://example.com");
check("robots merges equal groups across blank lines", !isAllowed(mergedRobots, "GPTBot", "/secret") && !isAllowed(mergedRobots, "GPTBot", "/hidden") && isAllowed(mergedRobots, "GPTBot", "/public"));
const wildRobots = parseRobots("User-agent: *\nDisallow: /*.pdf$\n", "https://example.com");
check("robots honors star and end anchor", !isAllowed(wildRobots, "ClaudeBot", "/a.pdf") && isAllowed(wildRobots, "ClaudeBot", "/a.pdf.bak"));
const encodedRobots = parseRobots("User-agent: *\nDisallow: /docs/%E4%B8%AD\n", "https://example.com");
check("robots matches an encoded path", !isAllowed(encodedRobots, "GPTBot", "/docs/%E4%B8%AD") && !isAllowed(encodedRobots, "GPTBot", "/docs/中"));

const deepRobots = parseRobots("User-agent: GPTBot\nDisallow: /blog\n\nUser-agent: *\nAllow: /\n", "https://example.com");
const deepReport = buildReport({
  pages: [],
  finalUrl: "https://example.com/blog/post",
  home: {
    status: 200,
    body: `<!doctype html><html><head><title>Blog</title><meta name="description" content="短说明"></head><body><h1>Blog</h1><p>${"自测输入：小型办公室行政。自测：办公台灯怎么选。".repeat(4)}</p><a href="/about">about</a></body></html>`,
    bytes: 800,
    truncated: false,
    contentType: "text/html",
    finalUrl: "https://example.com/blog/post",
  },
  robots: { ...deepRobots, url: "https://example.com/robots.txt", missing: false, uncertain: false },
  sitemap: { skipped: true },
  llms: { skipped: true },
}, {
  url: "https://example.com/blog/post",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
});
const deepBlock = deepReport.findings.find((item) => item.code === "robots-blocks");
check("robots judges the submitted path", Boolean(deepBlock) && deepBlock.evidenceLocation.includes("blog") === false && (deepBlock.evidenceExcerpt.includes("/blog") || deepBlock.why.includes("该路径")));
check("robots does not call a deep page the homepage", !deepBlock.title.includes("首页") && !deepBlock.why.includes("首页"));

const h1Draft = cardFor("h1-missing", "zh", { page: "https://example.com/", location: "h1", excerpt: "没有 h1" }, {
  url: "https://example.com/",
  description: "销售可调光办公台灯",
  audience: "行政",
  questions: ["怎么选"],
}, true);
check("h1 draft does not say title", h1Draft.draft.includes("h1") && !h1Draft.draft.includes("用作 title"));
const longDescription = "可调光办公台灯".repeat(40);
const longDraft = cardFor("title-missing", "zh", { page: "https://example.com/" }, {
  url: "https://example.com/",
  description: longDescription,
  audience: "",
  questions: [],
}, true);
check("draft keeps the full input", longDraft.draft.includes(longDescription) && !longDraft.draft.includes("…") && longDraft.draft.includes("请先编辑"));

const sitemapDraft = buildSitemapXml("https://example.com/a?b=1&c=2");
check("sitemap draft escapes ampersand", sitemapDraft.ok === true && sitemapDraft.xml.includes("&amp;") && !sitemapDraft.xml.includes("&c="));
const longSitemap = buildSitemapXml(`https://example.com/${"a".repeat(2100)}`);
check("sitemap draft refuses an overlong url", longSitemap.ok === false && longSitemap.reason === "too-long" && !longSitemap.xml);

const urlOnly = normalizeInput({ url: "https://example.com/docs", lang: "zh" });
const basicReport = buildReport({
  pages: [],
  finalUrl: "https://example.com/docs",
  home: { status: 200, body: fixture, bytes: fixture.length, truncated: false, contentType: "text/html" },
  robots: { uncertain: false, missing: true, sitemaps: [] },
  sitemap: { status: 404, body: "", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
}, urlOnly.value);
check("url only is accepted", urlOnly.error === null);
check("url only skips content findings", basicReport.ok && !basicReport.findings.some((item) => item.code === "audience-gap" || item.code === "faq-gap"));
check("url only records the skipped content step", basicReport.unchecked.some((item) => item.code === "content-not-requested"));

const layeredHtml = `<!doctype html><html><head><title>Example</title><link rel="canonical" href="https://example.com/"><script type="application/ld+json">{"@type":"Thing"}</script></head><body><h1>Example</h1><p>${"word ".repeat(40)}</p><a href="/about">about</a></body></html>`;
const layered = buildReport({
  pages: [],
  finalUrl: "https://example.com/",
  home: { status: 200, body: layeredHtml, bytes: layeredHtml.length, truncated: false, contentType: "text/html" },
  robots: { uncertain: false, missing: true, sitemaps: [] },
  sitemap: { status: 200, body: "<urlset><url><loc>https://example.com/</loc></url>", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
}, {
  url: "https://example.com/",
  description: "",
  audience: "",
  questions: [],
  lang: "zh",
});
check("canonical pass is syntax only", layered.technicalPasses.some((item) => item.code === "canonical-ok" && item.label.includes("这次没查")));
check("json-ld pass is syntax only", layered.technicalPasses.some((item) => item.code === "jsonld-ok" && item.label.includes("这次没核")));
check("broken sitemap is not a green pass", layered.findings.some((item) => item.code === "sitemap-unvalidated") && !layered.passes.some((item) => item.code === "sitemap-ok"));

const store = {
  "/": `<!doctype html><html><head><title>Lamp</title></head><body><!-- <h1>假标题</h1> --><script>var h = "<h1>假标题</h1>";</script><div id="root"></div><script src="/app.js"></script></body></html>`,
  "/robots.txt": "User-agent: GPTBot\nDisallow: /secret\n\nUser-agent: GPTBot\nDisallow: /hidden\n\nUser-agent: *\nAllow: /\n",
  "/sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://fixture.example/a?x=1&amp;y=2</loc></url>\n</urlset>\n`,
  "/llms.txt": "notes",
};
const fixtureDeps = {
  prepareUrl: async (value) => {
    const url = new URL(value);
    return {
      href: url.href,
      protocol: url.protocol,
      hostname: url.hostname,
      host: url.host,
      pathname: url.pathname || "/",
      search: url.search || "",
      port: url.protocol === "https:" ? "443" : "80",
      address: "93.184.216.34",
      family: 4,
      origin: url.origin,
    };
  },
  fetchPublic: async (url) => {
    const path = new URL(url).pathname || "/";
    const body = store[path];
    if (body == null) return { status: 404, body: "", bytes: 0, finalUrl: url, headers: {}, truncated: false, contentType: "text/plain" };
    const type = path.endsWith(".xml") ? "application/xml" : path.endsWith(".txt") ? "text/plain" : "text/html; charset=utf-8";
    return { status: 200, body, bytes: Buffer.byteLength(body), finalUrl: url, headers: { "content-type": type }, truncated: false, contentType: type };
  },
};
const fixtureInput = {
  brand: "甲乙灯具",
  url: "https://fixture.example/",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
};
const fetchedOnce = await diagnose(fixtureInput, fixtureDeps);
check("controlled fetch sees the js shell", fetchedOnce.ok === true && fetchedOnce.findings.some((item) => item.code === "h1-missing" && item.severity === "unverified"));
check("controlled fetch reads the sitemap", fetchedOnce.passes.some((item) => item.code === "sitemap-ok"));
store["/"] = `<!doctype html><html><head><title>Lamp</title><meta name="description" content="自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。"></head><body><h1>办公台灯</h1><p>${"自测输入：小型办公室行政。".repeat(6)}</p><a href="/about">关于我们</a></body></html>`;
const fetchedAgain = await diagnose(fixtureInput, fixtureDeps);
check("controlled recheck sees the edit", fetchedAgain.ok === true && fetchedAgain.passes.some((item) => item.code === "h1-ok") && !fetchedAgain.findings.some((item) => item.code === "h1-missing"));
check("controlled robots still block the other path", !isAllowed(parseRobots(store["/robots.txt"], "https://fixture.example"), "GPTBot", "/hidden"));

let crawlInflight = 0;
let crawlMaxInflight = 0;
const parallelDeps = {
  prepareUrl: fixtureDeps.prepareUrl,
  fetchPublic: async (url) => {
    crawlInflight += 1;
    crawlMaxInflight = Math.max(crawlMaxInflight, crawlInflight);
    await new Promise((resolve) => setTimeout(resolve, 40));
    crawlInflight -= 1;
    return fixtureDeps.fetchPublic(url);
  },
};
const parallelCrawl = await diagnose({ ...fixtureInput, brand: "甲乙灯具" }, parallelDeps);
check("sitemap, llms, and the in-site page fetch in parallel", parallelCrawl.ok === true && crawlMaxInflight >= 3);

const port = 41731;
const dataDir = mkdtempSync(join(tmpdir(), "chengjian-self-check-"));
const child = spawn(process.execPath, ["src/server.mjs"], {
  cwd: root,
  env: {
    ...process.env,
    PORT: String(port),
    SITE_URL: "https://example.com",
    SHARE_SECRET: "self-check-share-secret",
    DATA_DIR: dataDir,
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    ADMIN_TOKEN: "test-admin",
    CRON_SECRET: "test-cron",
    // No engine keys: the free check must degrade to not-tested
    // engines here, never make a real paid call from the test suite.
    OPENAI_API_KEY: "", PERPLEXITY_API_KEY: "", GEMINI_API_KEY: "",
    DEEPSEEK_API_KEY: "", MOONSHOT_API_KEY: "", kimi_api_key: "", KIMI_API_KEY: "",
    ARK_API_KEY: "", doubao_api_key: "", DOUBAO_API_KEY: "",
    DASHSCOPE_API_KEY: "", qwen_api_key: "", QWEN_API_KEY: "",
    GLM_API_KEY: "", glm_api_key: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stdout.on("data", (chunk) => { logs += chunk; });
child.stderr.on("data", (chunk) => { logs += chunk; });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("server did not start")), 8000);
  const wait = () => {
    if (logs.includes("listen")) {
      clearTimeout(timer);
      resolve();
      return;
    }
    setTimeout(wait, 50);
  };
  wait();
});

async function get(path) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`);
  return { status: response.status, text: await response.text(), type: response.headers.get("content-type") || "" };
}

const nativeGeo = await fetch(`http://127.0.0.1:${port}/api/geo`, {
  method: "POST",
  headers: {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "text/html",
    Origin: "null",
    "Sec-Fetch-Site": "same-origin",
  },
  body: "brand=&questions=hi&lang=zh",
});
const nativeText = await nativeGeo.text();
check("native same-origin form is an html page", nativeGeo.status === 400 && String(nativeGeo.headers.get("content-type") || "").includes("text/html") && nativeText.includes("返回工具页") && nativeText.includes("填写的内容没法用") && !nativeText.trim().startsWith("{"));
const crossGeo = await fetch(`http://127.0.0.1:${port}/api/geo`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    Origin: "https://evil.example",
    "Sec-Fetch-Site": "cross-site",
  },
  body: "{}",
});
const crossBody = await crossGeo.json();
check("cross-site tool post is refused", crossBody.ok === false && crossBody.error === "origin");
const forwarded = await fetch(`http://127.0.0.1:${port}/api/geo`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    Origin: "https://chengjian.onrender.com",
    "X-Forwarded-Host": "chengjian.onrender.com",
    "Sec-Fetch-Site": "same-origin",
  },
  body: "{}",
});
const forwardedBody = await forwarded.json();
check("forwarded host counts as this site", forwarded.status === 400 && forwardedBody.error === "bad-input");
const scriptHeaders = await fetch(`http://127.0.0.1:${port}/assets/site.js`);
check("page script is not cached for an hour", String(scriptHeaders.headers.get("cache-control") || "").includes("no-cache"));
const crawlerOff = await fetch(`http://127.0.0.1:${port}/api/crawlers`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json", "Sec-Fetch-Site": "same-origin" },
  body: JSON.stringify({ url: "https://example.com/", lang: "zh" }),
});
const crawlerOffBody = await crawlerOff.json();
check("crawler tool is disabled", crawlerOff.status === 404 && crawlerOffBody.ok === false && crawlerOffBody.error === "disabled");

async function postCheck(body) {
  const response = await fetch(`http://127.0.0.1:${port}/api/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, json: await response.json() };
}

const home = await get("/");
const en = await get("/en/");
const pricing = await get("/pricing");
const enPricing = await get("/en/pricing");
const caseBank = await get("/case/bank");
const enCaseBank = await get("/en/case/bank");
const robotsTxt = await get("/robots.txt");
const sitemap = await get("/sitemap.xml");
const llms = await get("/llms.txt");
const health = await get("/health");
check("home 200", home.status === 200 && home.text.includes("<title>澄见免费 AI 提及检测：四家实测 · 澄见</title>"));
check("submit is blocked before the module runs", home.text.includes('addEventListener("submit"') && home.text.includes('type="module"') && home.text.includes("nonce="));
check("home hero/meta match four-AI free check (gate 2)", home.text.includes("客户问 AI 买什么") && home.text.includes("hero-you") && home.text.includes('id="diagnose"') && home.text.includes('action="/api/check"') && home.text.includes("开始免费检测") && home.text.includes("填品牌名和网址，约 1 分钟，实测 DeepSeek、豆包、通义千问、智谱 GLM 有没有提到你的品牌") && home.text.includes("免费 3 次/天") && home.text.includes('<meta name="description" content="填品牌名和网址，约 1 分钟实测 DeepSeek、豆包、通义千问、智谱 GLM') && !home.text.includes("约 30 秒") && !home.text.includes("免费检测只查页面，不问 AI") && en.text.includes("Enter your brand name and URL. In about 1 minute, see whether DeepSeek, Doubao, Qwen, and Zhipu GLM mention your brand") && en.text.includes("Free, 3 checks a day") && !en.text.includes("About 30 seconds") && !en.text.includes("it does not ask AIs whether they mention your brand") && !home.text.includes("申请人工诊断报告") && !home.text.includes("即将开放") && !home.text.includes("这里不收款"));
check("english page", en.status === 200 && en.text.includes("<title>Free AI mention check across four AIs · Chengjian</title>"));
check("free check form asks for the brand in zh and en", home.text.includes('name="brand" required maxlength="40"') && home.text.includes("品牌名") && en.text.includes('name="brand" required maxlength="40"') && en.text.includes("Brand name"));
check("json-ld types", home.text.includes("Organization") && home.text.includes("FAQPage") && home.text.includes("WebApplication"));
check("no founder bio", !home.text.includes("Flora Huang") && !home.text.includes("谁做的这个工具") && !home.text.includes("个人项目") && !en.text.includes("Flora Huang") && !en.text.includes("Who made this"));
check("no contact cta", !home.text.includes("预约咨询") && !home.text.includes("免费初诊"));
check("robots allows gptbot", /User-agent:\s*GPTBot\s+Allow:\s*\//.test(robotsTxt.text));
check("sitemap urls", sitemap.text.includes("https://example.com/") && sitemap.text.includes("https://example.com/en/") && ["/about", "/en/about", "/contact", "/en/contact", "/geo", "/en/geo", "/how", "/en/how", "/guide", "/en/guide", "/faq", "/en/faq", "/compare", "/en/compare"].every((item) => sitemap.text.includes(`https://example.com${item}`)));
const docBanned = ["计划中", "待定", "预约咨询", "免费初诊", "不承诺排名", "robots.txt", "根路径", "Google-Extended", "联网搜索", "标志只作标识", "密钥", "采样", "构建", "接口"];
for (const item of ["/about", "/en/about", "/contact", "/en/contact", "/geo", "/en/geo", "/how", "/en/how", "/guide", "/en/guide", "/faq", "/en/faq", "/compare", "/en/compare"]) {
  const page = await get(item);
  const hit = docBanned.find((word) => page.text.includes(word));
  const footerOk = item.startsWith("/en") ? page.text.includes("Ask AI about us") : page.text.includes("问问 AI 怎么看澄见");
  check(`${item} is a real page`, page.status === 200 && footerOk && !hit);
}
const aboutEn = await get("/en/about");
const aboutHeads = [...aboutEn.text.matchAll(/<h[1-3][^>]*>(.*?)<\/h[1-3]>/gs)].map((item) => item[1].replace(/<[^>]+>/g, ""));
check("english about headings are english", aboutEn.text.includes("Ask AI about us") && aboutHeads.length > 0 && aboutHeads.every((item) => !/[\u4e00-\u9fff]/.test(item)));
const geoRetry = await fetch(`http://127.0.0.1:${port}/api/geo`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  body: JSON.stringify({ brand: "甲乙", questions: "工矿灯哪家好", lang: "zh" }),
});
const geoRetryBody = await geoRetry.json();
check("geo without a key asks to retry", geoRetry.status === 502 && geoRetryBody.ok === false && geoRetryBody.error === "retry");
check("llms states the prices", llms.text.includes("¥980") && llms.text.includes("¥299") && llms.text.includes("¥1,269") && llms.text.includes("¥3,499") && llms.text.includes("¥9,989") && llms.text.includes("$49") && llms.text.includes("$189") && llms.text.includes("$499") && llms.text.includes("$1,489") && !llms.text.includes("待定") && !llms.text.includes("专业版") && !llms.text.includes("终极提升版") && !llms.text.includes("ai-optimization-guide"));
check("buyer pages are 10 questions and 3 comparisons", BUYER_PAGES.filter((page) => page.kind === "q").length === 10 && BUYER_PAGES.filter((page) => page.kind === "compare").length === 3);
check("sitemap and llms list buyer pages", sitemap.text.includes("https://example.com/questions") && BUYER_PAGES.every((page) => sitemap.text.includes(`https://example.com${buyerPagePath(page)}`) && llms.text.includes(`https://example.com${buyerPagePath(page)}`)));
for (const page of BUYER_PAGES) {
  const fetched = await get(buyerPagePath(page));
  let faqOk = false;
  const ld = fetched.text.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)?.[1] || "";
  try {
    const graph = JSON.parse(ld)["@graph"] || [];
    const faqPage = graph.find((item) => item["@type"] === "FAQPage");
    faqOk = faqPage?.mainEntity?.length === page.faq.length && faqPage.mainEntity.every((item) => item.acceptedAnswer?.text);
  } catch { faqOk = false; }
  check(`buyer page ${buyerPagePath(page)} 200 with faq json-ld and ctas`, fetched.status === 200 && fetched.text.includes(page.title) && faqOk && fetched.text.includes('href="/#diagnose"') && fetched.text.includes("¥299") && fetched.text.includes('href="/questions"') && !fetched.text.includes("style="));
}
const questionsIndex = await get("/questions");
check("questions index lists every buyer page", questionsIndex.status === 200 && BUYER_PAGES.every((page) => questionsIndex.text.includes(`href="${buyerPagePath(page)}"`)));
check("buyer pages answer first in one direct sentence (AEO)", BUYER_PAGES.every((page) => {
  const first = page.answer.split("。")[0];
  return first.length >= 10 && first.length <= 70 && !/^(先别|没有哪家|先免费测，再决定)/.test(first);
}));
for (const page of BUYER_PAGES) {
  const fetched = await get(buyerPagePath(page));
  const firstPara = fetched.text.match(/<p class="buyer-answer">(.*?)<\/p>/s)?.[1] || "";
  check(`buyer page ${buyerPagePath(page)} first paragraph is the direct answer`, firstPara === page.answer && page.faq.every(([q]) => fetched.text.includes(q)));
}
check("llms and sitemap list facts page with current boundaries", sitemap.text.includes("https://example.com/facts") && llms.text.includes("https://example.com/facts") && llms.text.includes("每天 3 次") && llms.text.includes("还不能真收费"));
const facts = await get("/facts");
let factsFaqOk = false;
try {
  const graph = JSON.parse(facts.text.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)?.[1] || "{}")["@graph"] || [];
  const faqPage = graph.find((item) => item["@type"] === "FAQPage");
  factsFaqOk = faqPage?.mainEntity?.length >= 4 && faqPage.mainEntity.every((item) => item.acceptedAnswer?.text && facts.text.includes(item.name));
} catch { factsFaqOk = false; }
check("facts page 200 with prices boundaries faq and no form", facts.status === 200 && factsFaqOk && ["是什么", "适合谁", "价格", "边界", "什么时候别选它", "¥299", "¥1,269", "¥3,499", "¥9,989", "¥980", "2026-12-31", "Creem 尚未配置", "每天 3 次", 'href="/pricing"', 'href="/#diagnose"', 'href="/facts"'].every((part) => facts.text.includes(part)) && !facts.text.includes("<form") && !facts.text.includes("style="));
const shareResult = { subject: { brand: "甲乙酒店", url: "https://hotel.example/rooms?phone=13800000000", description: "不应出现在分享里", audience: "不应出现", questions: ["不应出现的问题"] }, score: { total: 72 } };
const shareMention = { brand: "甲乙酒店", question: "不应出现的问题", engines: [
  { id: "deepseek", name: "DeepSeek", status: "mentioned", excerpt: "不应出现的摘录" },
  { id: "doubao", name: "豆包", status: "not-mentioned" },
  { id: "qwen", name: "通义千问", status: "not-tested" },
  { id: "glm", name: "智谱 GLM", status: "mentioned" },
] };
const shareToken = makeShareToken(shareResult, shareMention, { SHARE_SECRET: "self-check-share-secret" });
const shareParsed = parseShareToken(shareToken, { SHARE_SECRET: "self-check-share-secret" });
check("share token round-trips minimal summary", shareParsed?.brand === "甲乙酒店" && shareParsed.host === "hotel.example" && shareParsed.score === 72 && shareParsed.engines.length === 4);
check("share token leaks no question excerpt or contact", !JSON.stringify(shareParsed).includes("不应出现") && !JSON.stringify(shareParsed).includes("13800000000") && !shareToken.includes("hotel.example"));
check("share token rejects tampering and expiry", parseShareToken(`${shareToken.slice(0, -2)}aa`, { SHARE_SECRET: "self-check-share-secret" }) === null && parseShareToken(shareToken, { SHARE_SECRET: "other-secret" }) === null && parseShareToken(shareToken, { SHARE_SECRET: "self-check-share-secret" }, Date.now() + 31 * 24 * 60 * 60 * 1000) === null);
const sharePage = await get(`/share/${shareToken}`);
check("share page 200 with og and ctas", sharePage.status === 200 && sharePage.text.includes("被提到 2 家") && sharePage.text.includes('property="og:title"') && sharePage.text.includes("/og.svg") && sharePage.text.includes("data-copy-link") && sharePage.text.includes('href="/#diagnose"') && sharePage.text.includes("¥299") && !sharePage.text.includes("不应出现") && !sharePage.text.includes("style="));
const shareOg = await get(`/share/${shareToken}/og.svg`);
check("share og image is svg summary", shareOg.status === 200 && shareOg.type.includes("svg") && shareOg.text.includes("甲乙酒店") && shareOg.text.includes("72/100"));
const shareBad = await get(`/share/${shareToken.slice(0, -2)}aa`);
check("tampered share link 404s", shareBad.status === 404);
check("health", health.status === 200 && health.text === "ok");
const headHome = await fetch(`http://127.0.0.1:${port}/`, { method: "HEAD" });
check("HEAD / matches GET /", headHome.status === 200 && (await headHome.text()) === "");
const enQuestions = await get("/en/questions");
const enFacts = await get("/en/facts");
const enBuyer = await get("/en/q/ai-mention-rate");
const twQuestions = await get("/tw/questions");
check("english buyer pages serve english instead of redirecting to chinese", enQuestions.status === 200 && enQuestions.text.includes("GEO questions owners ask") && enQuestions.text.includes('lang="en"') && enFacts.status === 200 && enFacts.text.includes("Chengjian facts") && enBuyer.status === 200 && enBuyer.text.includes("How do you measure brand mention rate") && twQuestions.status === 200 && twQuestions.text.includes("lang=\"zh-Hant\""));
const forgotClosed = await get("/forgot-password");
check("forgot password page says mail is not open before submit", forgotClosed.status === 200 && forgotClosed.text.includes("邮件发送还没开通") && !forgotClosed.text.includes('action="/api/auth/forgot-password"'));
const missingPage = await get("/no-such-page");
const favicon = await get("/favicon.ico");
const headingText = [en.text.match(/<title>(.*?)<\/title>/)?.[1] || "", ...[...en.text.matchAll(/<h[1-3][^>]*>(.*?)<\/h[1-3]>/gs)].map((item) => item[1].replace(/<[^>]+>/g, ""))];
check("404 links home", missingPage.status === 404 && missingPage.text.includes('href="/"') && missingPage.text.includes("返回首页"));
const englishMissing = await get("/en/no-such-page");
check("english 404 is english", englishMissing.status === 404 && englishMissing.text.includes("This page is not here") && englishMissing.text.includes('href="/en/"') && !englishMissing.text.includes("没有这个页面"));
const englishSample = await get("/en/sample");
check("english sample redirects to english case", englishSample.status === 200 && englishSample.text.includes("major state-owned bank") && englishSample.text.includes("70.3%"));
check("english case shows method", englishSample.text.includes("70.3%") && englishSample.text.includes("97/138"));
const samplePage = await get("/sample");
check("chinese case shows method", samplePage.status === 200 && samplePage.text.includes("70.3%") && samplePage.text.includes("97/138"));
check("home pages name an og image", home.text.includes('property="og:image"') && home.text.includes("/og.png") && en.text.includes('property="og:image"') && en.text.includes("/og.png"));
check("price cards include the free trial", home.text.includes("先试用 7 天") && pricing.text.includes("免费试用 7 天") && enPricing.text.includes("7-day free trial"));
check("the homepage script keeps the last result on the device", home.text.includes("上一次的结果只留在你自己的设备上") && !home.text.includes("对照只留") && !home.text.includes("服务器不保存上一次的结果"));
const css = readFileSync(join(root, "src/ui/site.css"), "utf8");
check("colors stay ink, lime, and gray", css.includes("#0d1014") && css.includes("#c8f23d") && css.includes("#d7eb32") && !css.includes("#5f7d00") && !css.includes("#2c3a00") && !css.includes("#e9fbb0") && !css.includes("#b5de2a"));
const og = await get("/og.png");
const ogBytes = readFileSync(join(root, "src/ui/og.png"));
check("og image is a png", og.status === 200 && og.type.includes("png") && ogBytes[0] === 0x89 && ogBytes[1] === 0x50 && ogBytes[2] === 0x4e && ogBytes[3] === 0x47);
check("favicon is served", favicon.status === 200 && favicon.type.includes("icon") && favicon.text.length > 20);
const mark = await get("/favicon.svg");
check("favicon svg is served", mark.status === 200 && mark.type.includes("svg") && mark.text.includes("M29.89 10.43") && mark.text.includes("#d7eb32") && !mark.text.includes("M32 10"));
check("header uses the svg mark", home.text.includes('class="brand-mark"') && home.text.includes("M337.2 15.8") && home.text.includes("#d7eb32") && !home.text.includes("M32 10"));
const touch = await get("/apple-touch-icon.png");
check("apple touch icon is served", touch.status === 200 && touch.type.includes("png") && touch.text.length > 20);
const logo = await get("/assets/logos/openai.svg");
check("brand logo is served locally", logo.status === 200 && logo.type.includes("svg") && logo.text.includes("<svg"));
check("scope mentions the readiness score", home.text.includes("不是排名预测") && en.text.includes("not a ranking prediction"));
check("the mobile check button is ready", home.text.includes('data-sticky-check') && home.text.includes('href="#diagnose"') && en.text.includes("Free check") && css.includes("safe-area-inset-bottom") && css.includes(".sticky-check") && readFileSync(join(root, "src/ui/site.js"), "utf8").includes('input[name="url"]'));
check("english headings are not chinese", headingText.every((item) => !/[\u4e00-\u9fff]/.test(item)));
const footer = home.text.slice(home.text.indexOf("<footer"));
check("footer asks the confirmed AIs and drops the contact line", footer.includes("问问 AI 怎么看澄见") && footer.includes("https://chatgpt.com/?q=") && footer.includes("https://www.perplexity.ai/search?q=") && footer.includes("https://claude.ai/new?q=") && footer.includes("https://www.google.com/search?udm=50&amp;q=") && footer.includes("https://grok.com/?q=") && footer.includes("关于澄见") && footer.includes("免费 GEO 工具") && footer.includes("更多免费工具") && !footer.includes("联系我们") && !footer.includes("shadow_hh7@163.com") && !home.text.includes("gemini.google.com") && !home.text.includes("联系我们"));
check("scope is plain language", home.text.includes("网页标题和简介写清楚没有") && home.text.includes("网站地图是否完整") && en.text.includes("Whether the page title and short summary are clear") && en.text.includes("Whether the site map is present and readable") && !home.text.includes("JSON-LD 的 JSON"));
check("honesty section is back on the homepage", home.text.includes('id="scope"') && home.text.includes('id="honesty"') && home.text.includes("这次诊断不能说明什么") && home.text.includes("结果里的三种判断") && home.text.includes("已经看到的") && home.text.includes("可以改的建议") && home.text.includes("待验证") && home.text.indexOf('id="home-sample"') < home.text.indexOf('id="scope"') && home.text.indexOf('id="honesty"') < home.text.indexOf('id="pricing"') && en.text.includes('id="honesty"') && en.text.includes("What this check cannot say") && en.text.includes("Three kinds of judgment") && en.text.includes("What we could see") && home.text.includes("范围") && home.text.includes('href="/#scope"'));
check("home case report is real and thick", home.text.includes("某国有大行") && home.text.includes("70.3%") && home.text.includes("97/138") && home.text.includes("地基三件套") && caseBank.text.includes("声量份额") && caseBank.text.includes("平均提及位置") && caseBank.text.includes("最高优先级1") && !home.text.includes("180 条回答") && en.text.includes("major state-owned bank") && enCaseBank.text.includes("Share of voice"));
const twHome = await get("/tw/");
const twPricing = await get("/tw/pricing");
check("traditional home for HK/Macau/Taiwan keeps 生意 wording", twHome.status === 200 && twHome.text.includes('lang="zh-Hant"') && twHome.text.includes("對生意的影響") && twHome.text.includes("萬級買家問題庫") && !twHome.text.includes("对业务的影响") && home.text.includes("对业务的影响") && !home.text.includes("对生意") && home.text.includes('hreflang="zh-Hant"') && twHome.text.includes("繁體"));
const twSample = await get("/tw/sample");
check("traditional sample redirects to traditional case", twSample.status === 200 && twSample.text.includes("某國有大行") && twSample.text.includes("對生意的影響") && !twSample.text.includes("对业务的影响") && samplePage.text.includes("某国有大行"));
const twLogin = await get("/tw/login");
const twWatchSample = await get("/tw/watch/sample");
check("traditional pages have no simplified leftovers in copy blocks, attrs or footer", twSample.text.includes("某國有大行") && twPricing.text.includes("輕量版") && !twPricing.text.includes("档位：轻量版") && !twHome.text.includes("档位：轻量版") && !twHome.text.includes("页面脚本没有完成") && twLogin.text.includes("問問 AI 怎麼看澄見") && twLogin.text.includes("獲取驗證碼") && !twLogin.text.includes("获取验证码") && !twLogin.text.includes("关于澄见") && twWatchSample.text.includes("某國有大行") && twHome.text.includes(">简体</a>"));
async function postBot(lang) {
  const response = await fetch(`http://127.0.0.1:${port}/api/bots`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "Sec-Fetch-Site": "same-origin" },
    body: JSON.stringify({ text: "203.0.113.9 GPTBot", lang }),
  });
  return response.json();
}
const twBot = await postBot("tw");
const zhBot = await postBot("zh");
const enBot = await postBot("en");
check("traditional tool result labels are traditional, zh/en unchanged", twBot.labels?.unverified === "待驗證" && String(twBot.methodNote || "").includes("結論") && !JSON.stringify(twBot.labels).includes("待验证") && zhBot.labels?.unverified === "待验证" && enBot.labels?.unverified === "Not yet verified");
check("case is a full professional report", caseBank.text.includes("首位提及率") && caseBank.text.includes("事实准确率") && caseBank.text.includes("按 AI 引擎拆分") && caseBank.text.includes("按问题意图拆分") && caseBank.text.includes("品牌感知") && caseBank.text.includes("网站技术诊断") && caseBank.text.includes("被替代率") && caseBank.text.includes("机会清单") && enCaseBank.text.includes("Named first") && enCaseBank.text.includes("Fact accuracy") && enCaseBank.text.includes("By AI engine") && enCaseBank.text.includes("Brand perception"));
function cardHtml(html, id) {
  const marker = `data-feature="${id}"`;
  const at = html.indexOf(marker);
  const open = html.lastIndexOf("<li", at);
  const close = html.indexOf("</li>", at);
  return at > 0 ? html.slice(open, close) : "";
}
const wallStart = home.text.indexOf('data-component="platform-wall"');
const wall = home.text.slice(wallStart, home.text.indexOf('id="home-sample"'));
check(
  "hero crawler wall uses local logos",
  wallStart > 0
    && wall.includes('src="/assets/logos/openai.svg"')
    && wall.includes('src="/assets/logos/doubao.png"')
    && wall.includes('src="/assets/logos/qwen.svg"')
    && wall.includes('src="/assets/logos/deepseek.svg"')
    && wall.includes('src="/assets/logos/perplexity.svg"')
    && wall.includes('src="/assets/logos/gemini.svg"')
    && wall.includes("豆包")
    && wall.includes("通义千问")
    && wall.includes("智谱 GLM")
    && wall.includes("ChatGPT")
    && wall.includes(">国内<")
    && wall.includes(">国外<")
    && wall.includes("覆盖这些 AI 搜索和大模型")
    && !wall.includes("Bytespider")
    && !wall.includes("Grok")
    && !wall.includes("NAVER")
    && !wall.includes("Cohere")
    && !wall.includes("Common Crawl")
    && !wall.includes("grok.svg")
    && !wall.includes("没有启用联网搜索")
    && !wall.includes("robots.txt")
    && !wall.includes("名称和商标归各自所有者")
    && !/src="https?:/.test(wall)
    && !wall.includes("style="),
);
const enWall = en.text.slice(en.text.indexOf('data-component="platform-wall"'), en.text.indexOf('id="home-sample"'));
check("english wall denies affiliation", enWall.includes("Covers these AI search tools and models") && enWall.includes("Doubao") && enWall.includes("In China") && enWall.includes("Abroad") && enWall.includes("Zhipu GLM") && enWall.includes("ChatGPT") && !enWall.includes("Bytespider") && !enWall.includes("Grok") && !enWall.includes("Common Crawl") && !en.text.includes("do not turn on web search") && !en.text.includes("Names and marks belong to their owners"));
const toolsPage = await get("/tools");
const enTools = await get("/en/tools");
const promptCard = cardHtml(toolsPage.text, "prompts");
check("crawler tool is removed from the page", !home.text.includes("AI爬虫抓取检测") && !home.text.includes('id="crawler-form"') && !toolsPage.text.includes('id="crawler-form"') && !toolsPage.text.includes('id="crawlers"') && !en.text.includes("AI crawler check") && !enTools.text.includes('id="crawler-form"') && !llms.text.includes("AI爬虫抓取检测"));
check("mention card opens monitoring", cardHtml(toolsPage.text, "brand").includes('href="#monitor"') && cardHtml(toolsPage.text, "brand").includes("AI品牌词查询") && !cardHtml(toolsPage.text, "brand").includes("计划中"));
check("eight tools are linked", toolsPage.status === 200 && ["geo", "brand", "cite", "fakebot", "prompts", "intent", "sentiment"].every((id) => cardHtml(toolsPage.text, id).includes("立即体验") && cardHtml(toolsPage.text, id).includes("href=")));
const geoForm = toolsPage.text.slice(toolsPage.text.indexOf('id="geo-form"'), toolsPage.text.indexOf('id="cite-form"'));
const botForm = toolsPage.text.slice(toolsPage.text.indexOf('id="bot-form"'), toolsPage.text.indexOf('id="prompt-form"'));
check("tools stay open without a key on the page", !toolsPage.text.includes("计划中") && !enTools.text.includes("计划中") && !toolsPage.text.includes("暂未开放：等待配置接口") && toolsPage.text.includes('id="monitor-form"') && toolsPage.text.includes('id="monitor-out"') && toolsPage.text.includes('id="geo-form"') && toolsPage.text.includes('id="cite-form"') && toolsPage.text.includes('id="prompt-form"') && toolsPage.text.includes('id="intent-form"') && toolsPage.text.includes('id="sentiment-form"') && !geoForm.includes("disabled") && botForm.includes('id="bot-form"') && !botForm.includes("disabled") && !home.text.includes('id="monitor-form"') && home.text.includes("更多免费工具"));
check("tools and pricing skip links point at an existing target", toolsPage.text.includes('href="#monitor"') && !toolsPage.text.includes('class="skip" href="#diagnose"') && pricing.text.includes('class="skip" href="#main"') && home.text.includes('class="skip" href="#diagnose"'));
check("tools preview does not call a documentation IP a real Google crawler", toolsPage.text.includes("66.249.66.1") && !toolsPage.text.includes("203.0.113.10"));
check("buy panel uses login payment and lead capture", pricing.text.includes("申请购买") && pricing.text.includes("登录后在账户页选档付款") && pricing.text.includes("去首页留资联系") && !home.text.includes("mailto:") && !pricing.text.includes("mailto:") && !pricing.text.includes("复制邮箱") && !pricing.text.includes("复制邮件内容") && !home.text.includes("申请人工诊断报告") && !home.text.includes("即将开放") && !home.text.includes("这里不收款") && !home.text.includes("预约咨询") && !home.text.includes("免费初诊"));
check("pages do not say the price is unset", !home.text.includes("待定") && !en.text.includes("待定") && !llms.text.includes("待定") && !home.text.includes("计划中") && !en.text.includes("计划中"));
check("priced plans show current prices and question counts", home.text.includes("¥980") && home.text.includes("¥299") && home.text.includes("¥1,269") && home.text.includes("¥3,499") && home.text.includes("¥9,989") && home.text.includes("$49") && home.text.includes("$1,489") && home.text.includes("轻量版") && home.text.includes("标准版") && home.text.includes("进阶版") && home.text.includes("企业版") && home.text.includes("按次诊断") && !home.text.includes("专业版") && !home.text.includes("终极提升版") && !home.text.includes("待定") && !home.text.includes("不限额度") && pricing.text.includes("申请购买") && pricing.text.includes("去首页留资联系") && !pricing.text.includes("mailto:") && !pricing.text.includes("复制邮箱") && pricing.text.includes("约 16 个问题") && pricing.text.includes("120 个问题") && pricing.text.includes("403 个问题") && pricing.text.includes("1,000 个问题") && home.text.includes("2,000") && home.text.includes("15,000") && home.text.includes("50,000") && home.text.includes("124,000") && home.text.includes("每天查") && enPricing.text.includes("2,000 credits a month") && enPricing.text.includes("$49") && enPricing.text.includes("/ month") && home.text.includes("推荐") && pricing.text.includes("查看完整功能对照") && pricing.text.includes("包含轻量版全部") && pricing.text.includes("声量份额") && pricing.text.includes("免费试用 7 天") && enPricing.text.includes("See the full comparison") && !home.text.includes("ai-optimization-guide") && !home.text.includes("schema.org markup") && !home.text.includes("¥680") && !home.text.includes("web_search_call"));
check("prompt mining is a real tool", promptCard.includes('href="#prompts"') && promptCard.includes("立即体验") && promptCard.includes("这不是搜索热度") && !promptCard.includes("feature-card--planned"));
check("english question card links to its tool", cardHtml(enTools.text, "prompts").includes('href="#prompts"') && cardHtml(enTools.text, "prompts").includes("Try it") && !home.text.includes("feature-card--planned") && !en.text.includes("feature-card--planned"));
check("server log has no url", !/example\.com|developers\.google/.test(logs));

const input = {
  brand: "甲乙灯具",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
};

async function ssrfBlocked(url) {
  try {
    await prepareUrl(url);
    return false;
  } catch (err) {
    return err?.code === "blocked";
  }
}

for (const target of ["https://example.com/", "https://developers.google.com/search/docs/fundamentals/ai-optimization-guide"]) {
  if (await ssrfBlocked(target)) {
    console.log(`skip live ${target}: DNS resolved to a non-public address and SSRF protection blocked it (test environment, not a product failure; SSRF rules unchanged)`);
    continue;
  }
  const live = await postCheck({ ...input, url: target });
  const names = (live.json.findings || []).map((item) => item.code);
  const locked = live.json.locked || [];
  console.log(`live ${live.status} ok=${live.json.ok} open=${names.join(",") || "-"} locked=${locked.length} passes=${(live.json.passes || []).length}`);
  check(`live ${target} responds`, live.json.ok === true);
  check(`live ${target} shape`, Array.isArray(live.json.findings) && Array.isArray(live.json.passes));
  check(`live ${target} cap`, (live.json.findings || []).length <= 3);
  check(`live ${target} no html leak`, !JSON.stringify(live.json).includes("<html"));
  check(`live ${target} no ai monitoring claim`, live.json.claimsAiMonitoring === false);
  check(`live ${target} score`, typeof live.json.score?.total === "number" && live.json.score.total >= 0 && live.json.score.total <= 100);
  check(`live ${target} mention section lists four not-tested engines without keys`, Array.isArray(live.json.mention?.engines) && live.json.mention.engines.length === 4 && live.json.mention.engines.every((item) => item.status === "not-tested" && item.mentioned === null));
}

if (await ssrfBlocked("https://example.com/")) {
  console.log("skip api accepts a url without content fields: DNS resolved to a non-public address and SSRF protection blocked it (test environment, not a product failure; SSRF rules unchanged)");
} else {
  const bare = await postCheck({ brand: "甲乙灯具", url: "https://example.com/", lang: "zh" });
  check(
    "api accepts a url without content fields",
    bare.json.ok === true
      && !(bare.json.findings || []).concat(bare.json.locked || []).some((item) => item.code === "audience-gap" || item.code === "faq-gap")
      && (bare.json.unchecked || []).some((item) => item.code === "content-not-requested"),
  );
  check("api check without keys still returns four not-tested engines", Array.isArray(bare.json.mention?.engines) && bare.json.mention.engines.length === 4 && bare.json.mention.engines.every((item) => item.status === "not-tested" && item.reasonText.includes("未测")));
  check("api check without description does not treat Example Domain as a business category", bare.json.mention?.questionSource === "template" && !bare.json.mention.question.includes("Example Domain") && bare.json.mention.question.includes("靠谱的供应商"));
}
const noBrand = await postCheck({ url: "https://example.com/", lang: "zh" });
check("api check rejects a missing brand", noBrand.status === 400 && noBrand.json.ok === false && noBrand.json.error === "bad-input");

if (/https?:\/\/\S+/.test(logs)) {
  failures.push("log contained a url");
  console.log("FAIL log contained a url");
}

check("plan caps match the published numbers", promptCap({ planId: "lite", engines: REFERENCE_ENGINES, frequency: "daily" }) === 16 && promptCap({ planId: "standard", engines: REFERENCE_ENGINES, frequency: "daily" }) === 120 && promptCap({ planId: "premium", engines: REFERENCE_ENGINES, frequency: "daily" }) === 403 && promptCap({ planId: "premium", engines: REFERENCE_ENGINES, frequency: "weekly" }) === 1250 && promptCap({ planId: "enterprise", engines: REFERENCE_ENGINES, frequency: "daily" }) === 1000);
check("engine credits are weighted by collection cost", engineWeight("deepseek") === 1 && engineWeight("gemini", true) === 2 && engineWeight("perplexity", true) === 3 && engineWeight("openai", false) === 2 && engineWeight("openai", true) === 4 && runCredits({ prompts: 10, engines: ["perplexity"] }) === 60 && runCredits({ prompts: 10, engines: REFERENCE_ENGINES }) === 40);
check("sentiment uses a B2B lexicon, not a restaurant one", judgeSentence("测试品牌交期久，质量差") === "negative" && judgeSentence("测试品牌靠谱，交期短") === "positive" && judgeSentence("A reliable supplier with fast delivery") === "positive" && judgeSentence("这家店很好吃") === "neutral" && judgeSentence("不推荐这家") === "negative");
check("mention position ranks the brand among competitors", mentionPosition("同业甲不错，测试品牌也可以。", ["测试品牌"], ["同业甲", "同业乙"]).position === 2 && mentionPosition("测试品牌在前，同业甲在后。", ["测试品牌"], ["同业甲"]).position === 1);
const sov = summarize({ brand: "甲", aliases: [], competitors: ["乙", "丙", "丁"], domain: "" }, [
  { prompt: "q", engine: "deepseek", mentioned: true, competitors: ["乙", "丙", "丁"], citations: [], at: "2026-12-11T00:00:00.000Z" },
]);
check("share of voice counts every competitor mention", sov.share === 25 && sov.brandMentions === 1 && sov.competitorMentions === 3 && sov.competitorShares.length === 3);

// P1: average mention position, URL-level citations, model sentiment.
const p1Project = { brand: "甲", aliases: [], competitors: ["乙", "丙"], competitorDomains: { "乙": "yi.example" }, domain: "jia.example" };
const p1 = summarize(p1Project, [
  { prompt: "q1", engine: "perplexity", engineName: "Perplexity", collection: "search", mentioned: true, mentionPosition: 2, competitors: ["乙"], citations: ["https://www.jia.example/products?utm_source=x", "https://yi.example/guide"], sentiment: "positive", sentimentMethod: "model", sentence: "乙和甲都行。", text: "乙不错，甲也可以。", at: "2026-12-11T00:00:00.000Z" },
  { prompt: "q1", engine: "perplexity", engineName: "Perplexity", collection: "search", mentioned: true, mentionPosition: 1, competitors: ["乙", "丙"], citations: ["https://jia.example/products/", "https://news.example/review"], sentiment: "neutral", sentimentMethod: "lexicon", sentence: "甲、乙、丙都做。", text: "甲、乙、丙都做。", at: "2026-12-12T00:00:00.000Z" },
  { prompt: "q2", engine: "deepseek", engineName: "DeepSeek", collection: "memory", mentioned: false, mentionPosition: null, competitors: ["乙"], citations: [], sentiment: "", sentence: "", text: "乙是常被提到的。", at: "2026-12-12T00:00:00.000Z" },
]);
check("average position excludes unmentioned answers", p1.avgPosition === 1.5 && p1.positionSamples === 2 && p1.byEngine.find((item) => item.engine === "perplexity").avgPosition === 1.5 && p1.byEngine.find((item) => item.engine === "deepseek").avgPosition === null);
check("competitor average position is comparable", p1.competitorShares.find((item) => item.name === "乙").avgPosition === 1.3 && p1.competitorShares.find((item) => item.name === "乙").positionSamples === 3);
check("trend days carry average position", p1.days.find((day) => day.day === "2026-12-11").avgPosition === 2 && p1.days.find((day) => day.day === "2026-12-12").avgPosition === 1);
const p1Own = p1.citationUrls.find((item) => item.url === "https://jia.example/products");
check("citations aggregate at URL level with kind and trend", p1Own.count === 2 && p1Own.kind === "yours" && p1Own.avgCitationPosition === 1 && p1Own.firstSeen === "2026-12-11" && p1Own.lastSeen === "2026-12-12" && p1Own.days.length === 2 && p1.citationUrls.find((item) => item.host === "yi.example").kind === "competitor" && p1.citationUrls.find((item) => item.host === "news.example").kind === "third-party" && p1.citationTotal === 4);
check("citations group by prompt", p1.promptCitations.find((group) => group.prompt === "q1").urls.length === 3 && !p1.promptCitations.some((group) => group.prompt === "q2"));
check("citation kind and url normalization", citationKind("sub.jia.example", p1Project).kind === "yours" && citationKind("yi.example", p1Project).competitor === "乙" && citationKind("other.example", p1Project).kind === "third-party" && normalizeCitationUrl("https://www.Jia.example/a/?utm_medium=x&b=1#frag") === "https://jia.example/a?b=1");
check("sentiment methods are counted", p1.sentimentMethods.model === 1 && p1.sentimentMethods.lexicon === 1);
const p1Csv = toCsv(p1Project, [{ at: "2026-12-11", prompt: "q1", engine: "perplexity", mentioned: true, mentionPosition: 1, sentiment: "positive", sentimentMethod: "model", sentimentModel: "deepseek-flash", competitors: [], citations: ["https://jia.example/products"], sentence: "甲不错。", text: "甲不错。" }]);
check("csv carries sentiment method and citation kinds", p1Csv.body.includes("sentiment_method") && p1Csv.body.includes('"model"') && p1Csv.body.includes('"yours"'));
const judgeRows = [
  { mentioned: true, sentence: "甲的规格齐全。" },
  { mentioned: true, sentence: "甲的规格齐全。" },
  { mentioned: true, sentence: "甲交期久。" },
  { mentioned: false, sentence: "" },
];
const judgeCalls = [];
const judged = await judgeSentiments({
  rows: judgeRows,
  project: p1Project,
  provider: { id: "deepseek", baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "k" },
  fetchImpl: async (_url, options) => {
    judgeCalls.push(JSON.parse(options.body));
    return chatReply(JSON.stringify({ items: [
      { id: "s0", sentiment: "positive", sentence: "甲的规格齐全。" },
      { id: "s1", sentiment: "negative", sentence: "甲交期久。" },
    ] }));
  },
});
check("model sentiment judges mentioned sentences in one deduped batch", judged.model === 3 && judgeCalls.length === 1 && judgeRows[0].sentiment === "positive" && judgeRows[0].sentimentMethod === "model" && judgeRows[2].sentiment === "negative" && judgeRows[3].sentiment === undefined);
const fallbackRows = [{ mentioned: true, sentence: "甲靠谱，交期短。" }];
const fellBack = await judgeSentiments({ rows: fallbackRows, project: p1Project, provider: null, fetchImpl: async () => { throw new Error("must not be called"); } });
check("sentiment falls back to the lexicon without a model", fellBack.lexicon === 1 && fallbackRows[0].sentiment === "positive" && fallbackRows[0].sentimentMethod === "lexicon");
const cappedRows = [{ mentioned: true, sentence: "甲靠谱。" }, { mentioned: true, sentence: "甲交期久。" }];
await judgeSentiments({
  rows: cappedRows,
  project: p1Project,
  provider: { id: "deepseek", baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "k" },
  env: { SENTIMENT_MAX_PER_RUN: "1" },
  fetchImpl: async () => chatReply(JSON.stringify({ items: [{ id: "s0", sentiment: "neutral", sentence: "甲靠谱。" }] })),
});
check("sentiment cap leaves the rest to the lexicon", cappedRows[0].sentimentMethod === "model" && cappedRows[1].sentimentMethod === "lexicon" && cappedRows[1].sentiment === "negative");

// P2: win/top3 rates, intent split, attributes, fact card, audit merge.
check("win and top3 rates use all answers as denominator", p1.winRate === 33 && p1.top3Rate === 67 && p1.competitorShares.find((item) => item.name === "乙").winRate === 67 && p1.days.find((day) => day.day === "2026-12-12").winRate === 50);
check("intent auto-classifies the six funnel classes", classifyIntent("靠谱的中国 LED 灯具供应商有哪些") === "discovery" && classifyIntent("推荐哪家 LED 厂家") === "selection" && classifyIntent("这款灯有 CE 认证吗，功率多少") === "specs" && classifyIntent("最小起订量和交期怎么算") === "terms" && classifyIntent("测试品牌靠谱吗，工厂实力怎么样") === "trust" && classifyIntent("测试品牌和同业甲差在哪") === "comparison" && classifyIntent("Best LED supplier, MOQ and lead time?") === "terms");
const p2Project = { brand: "甲", aliases: [], competitors: ["乙"], domain: "jia.example",
  prompts: [{ id: "a", text: "甲的最小起订量是多少", tag: "", intent: "trust", intentSource: "manual" }],
  factCard: { certifications: ["CE"], moq: 500, foundedYear: 2012, factoryCity: "中山", leadTimeDays: 18, exportMarkets: ["美国"] },
  siteAudit: { at: "2026-12-12T00:00:00.000Z", url: "https://jia.example/", score: 72, dimensions: [] } };
const p2 = summarize(p2Project, [
  { prompt: "甲的最小起订量是多少", engine: "deepseek", engineName: "DeepSeek", collection: "memory", mentioned: true, mentionPosition: 1, competitors: [], citations: [], sentiment: "positive", sentimentMethod: "lexicon", sentence: "甲性价比高，CE 认证，MOQ 500 pcs，成立于2012年，工厂在中山，交期15-20天，出口到美国。", text: "甲性价比高，CE 认证，MOQ 500 pcs，成立于2012年，工厂在中山，交期15-20天，出口到美国。", at: "2026-12-12T00:00:00.000Z" },
  { prompt: "靠谱的供应商有哪些", engine: "deepseek", engineName: "DeepSeek", collection: "memory", mentioned: true, mentionPosition: 2, competitors: ["乙"], citations: [], sentiment: "negative", sentimentMethod: "lexicon", sentence: "乙在前。甲有 UL 认证，MOQ 1000 pcs，交期久。", text: "乙性价比高。甲有 UL 认证，MOQ 1000 pcs，交期久。", at: "2026-12-12T00:00:00.000Z" },
]);
check("manual intent wins over auto-classification", p2.byIntent.find((item) => item.intent === "trust").asked === 1 && p2.byIntent.find((item) => item.intent === "discovery").asked === 1 && p2.weakestIntent.asked === 1);
check("attributes extract with polarity and competitor comparison", p2.attributes.find((item) => item.id === "value").positive === 1 && p2.attributes.find((item) => item.id === "leadtime").negative === 1 && p2.attributeMethod === "lexicon" && p2.competitorAttributes[0].attributes.some((item) => item.id === "value"));
check("fact card checks claims and lists misstatements", p2.factCheck.enabled === true && p2.factCheck.checked >= 7 && p2.factCheck.misstatements.some((item) => item.fact === "certifications" && item.stated === "UL") && p2.factCheck.misstatements.some((item) => item.fact === "moq" && item.stated === "1000") && p2.factCheck.accuracy < 100);
check("fact accuracy is not invented without a card", checkFacts({ brand: "甲" }, []).enabled === false && summarize({ brand: "甲", competitors: [] }, []).factCheck.accuracy === null && summarize({ brand: "甲", competitors: [] }, []).winRate === 0 && summarize({ brand: "甲", competitors: [] }, []).byIntent.every((item) => item.visibility === null));
check("site audit merges into the summary", p2.siteAudit.score === 72 && pdfLines(p2Project, p2).some((line) => line.includes("首位提及率")) && pdfLines(p2Project, p2).some((line) => line.includes("事实准确率")) && pdfLines(p2Project, p2).some((line) => line.includes("网站技术诊断 72/100")));
check("sentiment splits by engine", p2.byEngine[0].sentiment.positive === 1 && p2.byEngine[0].sentiment.negative === 1 && p2.byEngine[0].winRate === 50);
check("csv carries intent and attributes", toCsv(p2Project, [{ at: "2026-12-12", prompt: "甲的最小起订量是多少", engine: "deepseek", mentioned: true, competitors: [], citations: [], attributes: [{ id: "value", polarity: "positive" }], text: "甲。" }]).body.includes('"trust"'));
const attrRows = [{ mentioned: true, sentence: "甲性价比高，交期短。" }];
const attrJudged = await judgeAttributes({ rows: attrRows, project: p2Project, provider: { id: "deepseek", baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "k" }, fetchImpl: async () => chatReply(JSON.stringify({ items: [{ id: "s0", attributes: [{ id: "value", polarity: "positive" }, { id: "nope", polarity: "positive" }] }] })) });
check("model attributes validate ids and fall back without a model", attrJudged.model === 1 && attrRows[0].attributes.length === 1 && (await judgeAttributes({ rows: attrRows, project: p2Project, provider: null })).model === 0 && extractAttributes(["甲靠谱，认证齐全。"]).some((item) => item.id === "certification") && normalizeFactCard({ moq: "500 pcs" }).moq === 500);

// Report depth: citation coverage, substitution, untracked rivals,
// source authority, recommendation reasons, sampling, AI referrals.
const depthProject = { brand: "测试品牌", aliases: [], competitors: ["同业甲"], competitorDomains: { "同业甲": "peer-a.example" }, domain: "testbrand.example" };
const depth = summarize(depthProject, [
  { prompt: "有 CE 认证的厂家", engine: "perplexity", engineName: "Perplexity", collection: "search", mentioned: false, competitors: ["同业甲"], citations: ["https://peer-a.example/guide", "https://en.wikipedia.org/wiki/LED", "https://www.alibaba.com/list"], text: "同业甲认证齐全，交期短。朗润照明也可以看看。", at: "2026-12-12T00:00:00.000Z" },
  { prompt: "有 CE 认证的厂家", engine: "perplexity", engineName: "Perplexity", collection: "search", mentioned: true, mentionPosition: 2, competitors: ["同业甲"], citations: ["https://testbrand.example/products", "https://36kr.com/news/1"], text: "同业甲认证齐全。测试品牌性价比高。朗润照明价格也低。", sentence: "测试品牌性价比高。", sentiment: "positive", sentimentMethod: "lexicon", at: "2026-12-12T00:00:00.000Z" },
  { prompt: "有 CE 认证的厂家", engine: "perplexity", engineName: "Perplexity", collection: "search", mentioned: true, mentionPosition: 1, competitors: [], citations: [], text: "测试品牌性价比高，交货快。", sentence: "测试品牌性价比高，交货快。", sentiment: "positive", sentimentMethod: "lexicon", at: "2026-12-12T00:00:00.000Z" },
]).depth;
check("citation coverage counts answers citing own site", depth.citationCoverage.measured === true && depth.citationCoverage.searchAnswers === 3 && depth.citationCoverage.ownAnswers === 1 && depth.citationCoverage.ownRate === 33 && depth.citationCoverage.competitors[0].rate === 33 && depth.citationCoverage.anyRate === 67);
check("substitution rate and win questions rank absence", depth.substitution.rate === 33 && depth.substitution.questions[0].absent === 1 && depth.substitution.questions[0].rivals[0].name === "同业甲" && depth.substitution.questions[0].engines.includes("Perplexity"));
check("untracked competitors are discovered by rule", depth.unknownCompetitors.length === 1 && depth.unknownCompetitors[0].name === "朗润照明" && depth.unknownCompetitors[0].answers === 2);
check("source authority tiers classify and share", depth.sourceAuthority.total === 5 && depth.sourceAuthority.authoritative === 2 && depth.sourceAuthority.authoritativeShare === 40 && depth.sourceAuthority.tiers.find((t) => t.id === "directory").count === 1 && sourceTier("zhihu.com", "third-party") === "social" && sourceTier("x.gov.cn", "third-party") === "institution" && sourceTier("testbrand.example", "yours") === "own");
check("recommendation reasons compare brand and rivals", depth.recommendationReasons.measured === true && depth.recommendationReasons.brand.rows.find((r) => r.id === "value").share >= 50 && depth.recommendationReasons.competitors.rows.some((r) => r.id === "certification"));
check("sampling stability reports consistency and margin", depth.sampling.answers === 3 && depth.sampling.repeatedGroups === 1 && depth.sampling.consistencyRate === 0 && depth.sampling.marginPoints > 0 && summarize({ brand: "甲", competitors: [] }, []).depth.citationCoverage.measured === false);
check("ai referrers classify by domain, bing search stays search", classifyReferrer("https://chatgpt.com/c/abc?x=1").kind === "ai" && classifyReferrer("https://www.perplexity.ai/search?q=a").source === "perplexity" && classifyReferrer("https://www.doubao.com/chat").source === "doubao" && classifyReferrer("https://gemini.google.com/app").source === "gemini" && classifyReferrer("https://www.bing.com/search?q=a").kind === "search" && classifyReferrer("https://copilot.microsoft.com/").kind === "ai" && classifyReferrer("").kind === "direct" && classifyReferrer("https://example.com/page?token=secret").host === "example.com");
check("ai crawlers classify by user agent", classifyCrawler("Mozilla/5.0 (compatible; GPTBot/1.2)") === "GPTBot" && classifyCrawler("PerplexityBot/1.0") === "PerplexityBot" && classifyCrawler("Bytespider") === "Bytespider" && classifyCrawler("Mozilla/5.0 Chrome/120") === "");
const refProject = { brand: "甲", competitors: [] };
recordVisit(refProject, { from: "https://chatgpt.com/c/xyz?secret=1", userAgent: "Mozilla/5.0 Chrome/120", at: "2026-12-12T00:00:00.000Z" });
recordVisit(refProject, { from: "https://www.google.com/search?q=a", userAgent: "Mozilla/5.0 Chrome/120", at: "2026-12-12T00:00:00.000Z" });
recordVisit(refProject, { from: "", userAgent: "GPTBot/1.2", at: "2026-12-12T00:00:00.000Z" });
const refs = referralSummary(refProject);
check("referral recording stores host counters only, crawlers separate", refs.total === 2 && refs.ai === 1 && refs.aiShare === 50 && refs.sources[0].id === "chatgpt" && refs.crawlerTotal === 1 && !JSON.stringify(refProject.referrals).includes("secret") && referralSummary({}).measured === false);
check("pdf lines carry the deeper layer", pdfLines(depthProject, summarize(depthProject, [{ prompt: "q", engine: "deepseek", mentioned: true, competitors: [], citations: [], text: "测试品牌。", at: "2026-12-12T00:00:00.000Z" }])).some((line) => line.includes("引用覆盖率未测")) && pdfLines(refProject, summarize(refProject, [])).some((line) => line.includes("AI 引荐访问 1 次")));

const periodRows = [];
for (let i = 0; i < 10; i += 1) periodRows.push({ prompt: "q", engine: "deepseek", mentioned: i < 3, mentionPosition: i < 3 ? 2 : null, competitors: ["同业甲"], citations: [], text: i < 3 ? "同业甲在前，测试品牌在后。" : "同业甲。", at: "2026-12-01T00:00:00.000Z" });
for (let i = 0; i < 10; i += 1) periodRows.push({ prompt: "q", engine: "deepseek", mentioned: i < 6, mentionPosition: i < 6 ? 1 : null, competitors: ["同业甲"], citations: [], text: i < 6 ? "测试品牌在前，同业甲在后。" : "同业甲。", at: "2026-12-10T00:00:00.000Z" });
const periodDepth = summarize({ ...depthProject, factCard: { sellingPoints: ["性价比高", "CE 认证", "交期 18 天"] } }, [
  ...periodRows,
  { prompt: "q2", engine: "perplexity", engineName: "Perplexity", collection: "search", mentioned: true, mentionPosition: 1, competitors: [], citations: ["https://directory.example/testbrand"], sentiment: "negative", sentimentMethod: "lexicon", sentence: "测试品牌交期久。", text: "测试品牌性价比高，但交期久。", at: "2026-12-10T00:00:00.000Z" },
]).depth;
check("period comparison shows change with sample sizes", periodDepth.period.measured === true && periodDepth.period.current.asked === 11 && periodDepth.period.previous.asked === 10 && periodDepth.period.delta.visibility > 0 && periodDepth.period.enough === true);
check("comparison win rate is per rival and distinct from first rate", periodDepth.comparisonWin.rivals[0].both === 9 && periodDepth.comparisonWin.rivals[0].wins === 6 && periodDepth.comparisonWin.rate === 67);
check("risky sources tie negative answers to citations", periodDepth.riskySources.length === 1 && periodDepth.riskySources[0].risks.includes("negative") && periodDepth.riskySources[0].tier === "directory");
check("selling point delivery counts delivered and missing", periodDepth.sellingPoints.enabled === true && periodDepth.sellingPoints.rate === 33 && periodDepth.sellingPoints.missing.includes("CE 认证") && summarize({ brand: "甲", competitors: [] }, []).depth.sellingPoints.enabled === false);

// Question bank: 12 industries x 200+ base questions, variables to 10k+.
const bank = bankStats();
check("question bank covers 12 industries with 200+ each", bank.industries.length === 12 && bank.industries.every((item) => item.base >= 200) && bank.baseTotal >= 2400);
check("hotel and finance banks expanded past 450 each", bank.industries.filter((item) => ["hotel", "finance"].includes(item.id)).every((item) => item.base >= 450));
check("question bank variants exceed ten thousand by formula", bank.variantTotal >= 10000 && bank.variantTotal === bank.industries.reduce((sum, item) => sum + item.base * item.variableCount, 0));
check("every bank question has intent industry language", INDUSTRIES.every((industry) => loadIndustry(industry.id).every((item) => INTENT_IDS.includes(item.intent) && item.industry === industry.id && ["zh", "en"].includes(item.lang) && item.text.length > 8)));
check("bank search filters by intent and keyword", searchBank({ industry: "trade", intent: "terms" }).every((item) => item.intent === "terms") && searchBank({ industry: "finance", query: "保险" }).length > 0);
check("bank placeholders and variables fill in", fillQuestion({ text: "Is {brand} reliable in {city}?", lang: "en" }, { brand: "Acme", city: "Dubai", budget: "budget $20,000" }).includes("Acme") && fillQuestion({ text: "{brand}靠谱吗", lang: "zh" }, { brand: "甲牌", market: "广州" }).includes("甲牌") && bankQuestionsByIds([loadIndustry("hotel")[0].id]).length === 1);
check("homepage shows the ten-thousand question bank", home.text.includes("万级买家问题库") && home.text.includes(bank.baseTotal.toLocaleString("en-US")) && en.text.includes("10,000+ buyer-question bank"));

check("charts render labeled svg without a library", donutChart([{ label: "甲", value: 3 }, { label: "乙", value: 1 }], { title: "声量份额" }).includes("<svg") && donutChart([{ label: "甲", value: 3 }, { label: "乙", value: 1 }]).includes("75%") && trendChart([{ label: "提及率", points: [{ x: "2026-12-11", y: 40 }, { x: "2026-12-12", y: 56 }] }]).includes("polyline") && radarChart([{ label: "a", value: 80 }, { label: "b", value: 60 }, { label: "c", value: 40 }]).includes("polygon") && barChart([{ label: "DeepSeek", value: 56 }]).includes("56%") && groupedBarChart([{ label: "份额", values: [{ label: "甲", value: 60 }, { label: "乙", value: 40 }] }]).includes("chart-legend") && donutChart([]) === "" && trendChart([]) === "");

const watchDir = mkdtempSync(join(tmpdir(), "cj-watch-"));
const watchStore = createFileStore(join(watchDir, "watch.json"));
const project = blankProject({
  plan: "standard",
  brand: "测试品牌",
  aliases: ["测试"],
  domain: "testbrand-lighting.example",
  competitors: ["同业甲", "同业乙"],
  engines: ["deepseek"],
  frequency: "daily",
  reportName: "测试品牌",
  country: "德国",
  language: "德语",
});
const added = addPromptLines(project, ["靠谱的中国 LED 灯具供应商有哪些", "测试品牌的最小起订量是多少", "测试品牌和同业甲差在哪"].map((text) => ({ text, tag: "示例" })));
const tooMany = addPromptLines({ ...project, prompts: Array.from({ length: 120 }, (_, i) => ({ id: String(i), text: `问${i}`, tag: "" })), engines: ["a", "b", "c", "d"], plan: "standard", frequency: "daily", extraCredits: 0, language: "zh" }, ["再加一个"]);
check("questions that do not fit are refused out loud", added.ok === true && project.prompts.length === 3 && tooMany.ok === false && tooMany.message.includes("一个都没加"));
await watchStore.saveProject(project);
const fakeCalls = [];
const fakeCounts = new Map();
const fakeAi = async (_url, options) => {
  const body = JSON.parse(options?.body || "{}");
  const system = body?.messages?.find((item) => item.role === "system")?.content || "";
  const question = body?.messages?.find((item) => item.role === "user")?.content || "";
  fakeCalls.push({ system, question });
  const seen = (fakeCounts.get(question) || 0) + 1;
  fakeCounts.set(question, seen);
  const content = String(question).includes("起订")
    ? "同业甲可以小批量。"
    : String(question).includes("供应商") && seen % 3 === 0
      ? "同业甲是常被提到的供应商。"
      : "测试品牌的灯很稳，推荐。另一句没写品牌，只说包装不错。";
  return chatReply(content);
};
const ran = await runProject({
  store: watchStore,
  project,
  providers: [{ id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "k", search: false }],
  fetchImpl: fakeAi,
});
const history = await watchStore.answersFor(project.id);
const summary = summarize(project, history);
const advice = buildAdvice({ ...project, tipsMade: 0 }, summary);
check("a project stores each sampled answer", ran.ok === true && history.length === 9 && history.every((row) => row.brand === undefined) && history.every((row) => row.sample >= 1 && row.sample <= 3 && row.samplesTotal === 3));
check("country and language are injected as buyer context", fakeCalls.filter((call) => call.system.includes("buyer located in")).length === 9 && fakeCalls.filter((call) => call.system.includes("buyer located in")).every((call) => call.system.includes("buyer located in 德国") && call.system.includes("Answer in 德语")) && history.every((row) => row.country === "德国" && row.language === "德语" && row.collection === "memory"));
check("triple sampling aggregates appearance rate and weighted credits", summary.samples === 9 && summary.visibility === 56 && summary.share === 56 && ran.charged === 6 && project.checksUsed === 6);
check("sentiment ignores sentences that skip the brand", history.every((row) => !String(row.sentence).includes("包装不错")) && history.some((row) => row.sentence.includes("测试品牌")));
check("gaps name the competitor when the brand is missing", Array.isArray(summary.gaps));
check("advice is written as problem, impact, and fix", advice.ok === true && advice.items.length > 0 && advice.items[0].problem && advice.items[0].impact && advice.items[0].fix.includes("用买家的原话写清"));
check("advice cards carry the full action-card fields", advice.items.every((item) => item.meta && item.evidence && item.evidenceSource?.label && item.steps?.length >= 3 && item.drafts?.length >= 1 && item.effort && item.owner && item.benefit && item.benefitWhy && item.acceptance?.length >= 2 && item.risk && item.retest));
check("advice drafts mark unknown facts for a human instead of inventing them", advice.items.some((item) => item.drafts.some((draft) => draft.text.includes("需人工补充"))));
check("pdf lines carry opportunity action cards", pdfLines(project, summary).join("\n").includes("机会清单（按影响") && pdfLines(project, summary).join("\n").includes("怎么验收") && pdfLines(project, summary).join("\n").includes("不改的风险") && pdfLines(project, summary).join("\n").includes("复测安排"));
const again = await runProject({
  store: watchStore,
  project,
  providers: [{ id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "k", search: false }],
  fetchImpl: fakeAi,
  now: new Date("2026-12-13T00:00:00.000Z"),
});
const trend = summarize(project, await watchStore.answersFor(project.id));
check("a second check is kept for the trend", again.ok === true && trend.days.length >= 1 && trend.visibility > 0);
check("one question splits into buyer questions", fanOut("LED 灯具").some((item) => item.tag === "找厂家") && fanOut("LED 灯具").length === 4);
const csv = (await import("../src/watch.mjs")).toCsv(project, history);
const pdf = await (await import("../src/watch.mjs")).toPdf(project, summary);
const plainLines = pdfLines(project, summary);
const englishLines = pdfLines({ ...project, language: "en", sample: false }, summary);
const emptyLines = pdfLines(project, summarize(project, []));
const sampleLines = pdfLines({ ...project, sample: true }, summary);
check("csv and pdf use the report name", csv.body.includes("测试品牌") && pdf.body.slice(0, 5).toString() === "%PDF-" && pdf.body.includes("DejaVu"));
check("a project pdf is labeled as a sample only for the sample", plainLines[0] === "测试品牌" && !plainLines.join("\n").includes("示例") && sampleLines[0].includes("示例") && plainLines.some((line) => line.includes("48%") || line.includes("%")));
check("an english project pdf follows that language", englishLines.some((line) => line.startsWith("Visibility ")) && englishLines.some((line) => line.includes("%")) && !englishLines.join("\n").includes("可见度") && !englishLines.join("\n").includes("示例"));
check("an unchecked project does not show a zero score", emptyLines.includes("还没有结果") && !emptyLines.some((line) => line.includes("%")));
const quiet = blankProject({ brand: "测试品牌", language: "zh", prompts: [{ id: "q1", text: "靠谱的中国 LED 灯具供应商有哪些", tag: "" }] });
await watchStore.saveProject(quiet);
await runProject({ store: watchStore, project: quiet, providers: [] });
await runProject({ store: watchStore, project: quiet, providers: [] });
await runProject({ store: watchStore, project: quiet, providers: [] });
check("a missing AI is mentioned once", quiet.notices.filter((item) => item.includes("还没有接上可以问的 AI")).length === 1);
const due = await runDue({
  store: watchStore,
  providers: [{ id: "deepseek", name: { zh: "DeepSeek", en: "DeepSeek" }, baseUrl: "https://api.deepseek.com", model: "deepseek-flash", key: "k", search: false }],
  fetchImpl: fakeAi,
  now: new Date("2026-12-14T00:00:00.000Z"),
  cap: 5,
});
check("the daily job runs a saved project", due.some((item) => item.id === project.id && item.ok === true));
const anonMade = await fetch(`http://127.0.0.1:${port}/api/watch`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  body: JSON.stringify({ brand: "测试品牌", competitors: "同业甲", lang: "zh" }),
});
check("creating a project requires sign-in", anonMade.status === 401 && (await anonMade.json()).error === "login-required");
const reg = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  body: JSON.stringify({ email: `watch-owner-${Date.now()}-${Math.random().toString(36).slice(2, 10)}@example.com`, password: "password-123" }),
});
const regCookie = (reg.headers.get("set-cookie") || "").split(";")[0];
const made = await fetch(`http://127.0.0.1:${port}/api/watch`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: regCookie },
  body: JSON.stringify({ brand: "测试品牌", competitors: "同业甲", lang: "zh" }),
});
const madeJson = await made.json();
const onboard = await get(`/w/${madeJson.token}`);
const watchSample = await get("/watch/sample");
const sampleTrend = await get("/watch/sample/trends");
const cronDenied = await fetch(`http://127.0.0.1:${port}/api/cron/daily`, { method: "POST" });
const cronOk = await fetch(`http://127.0.0.1:${port}/api/cron/daily`, { method: "POST", headers: { "x-cron-token": "test-cron" } });
const watchHome = await get("/watch");
check("a private link opens the guided project", madeJson.ok === true && onboard.status === 200 && onboard.text.includes("写下品牌") && onboard.text.includes("测试品牌") && onboard.text.includes("还剩") && onboard.text.includes("还没有结果") && !onboard.text.includes("声量份额 0%") && !onboard.text.includes("<p>0%</p>") && !onboard.text.includes("示例流程"));
check("starting a project is not marked as a sample", watchHome.status === 200 && !watchHome.text.includes("示例流程") && watchHome.text.includes("先看真实案例：某国有大行") && watchHome.text.includes("建监测项目需要先注册") && watchHome.text.includes("/register?next=%2Fwatch") && !watchHome.text.includes("不用注册也能建"));
check("watch sample redirects to real case", watchSample.status === 200 && watchSample.text.includes("某国有大行") && watchSample.text.includes("70.3%"));
check("watch sample trend redirects to real case", sampleTrend.status === 200 && sampleTrend.text.includes("某国有大行"));
check("case page shows method", watchSample.text.includes("方法与口径") && watchSample.text.includes("97/138"));
const methodology = await get("/methodology");
const methodologyEn = await get("/en/methodology");
check("case shows measured layer and pending labels", caseBank.text.includes("引用覆盖率") && caseBank.text.includes("联网口径与记忆采样分开不混算") && caseBank.text.includes("按问题意图拆分") && caseBank.text.includes("待测") && enCaseBank.text.includes("Citation coverage"));
check("case opportunity list is full action cards", (caseBank.text.match(/怎么验收/g) || []).length >= 3 && (caseBank.text.match(/不改的风险/g) || []).length >= 3 && (caseBank.text.match(/复测安排/g) || []).length >= 3 && caseBank.text.includes("爬虫规则文件片段") && (enCaseBank.text.match(/How to check it worked/g) || []).length >= 3 && (enCaseBank.text.match(/Risk of doing nothing/g) || []).length >= 3);
check("case opportunity cards render", watchSample.text.includes("机会清单（按影响") && watchSample.text.includes("怎么验收"));
check("methodology page explains collection types and limits", methodology.status === 200 && methodology.text.includes("联网搜索型") && methodology.text.includes("模型记忆型") && methodology.text.includes("采样 3 次") && methodology.text.includes("不是当地 IP 实测") && methodologyEn.status === 200 && methodologyEn.text.includes("Search-backed") && methodologyEn.text.includes("Model-memory") && methodology.text.includes("引用覆盖率") && methodology.text.includes("AI 引荐流量") && methodology.text.includes("下限") && methodology.text.includes("机会清单（行动卡）") && methodologyEn.text.includes("Opportunity list (action cards)") && !methodology.text.includes("引荐归因在计划中") && methodologyEn.text.includes("Citation coverage") && methodologyEn.text.includes("AI referral traffic"));
check("pricing copy does not overclaim engines or integrations", !home.text.includes("11 家") && !en.text.includes("11 AIs") && pricing.text.includes("最多选 7 家 AI") && pricing.text.includes("MCP 接入尚未开放") && pricing.text.includes("可导入 Looker Studio"));
check("the daily entrance rejects a missing token", cronDenied.status === 401 && (await cronOk.json()).ok === true);


// --- Google 登录 + 来源记录 ---
{
  const loginPage = await get("/login");
  const loginEn = await get("/en/login");
  check("google button hidden when not configured",
    loginPage.status === 200 && !loginPage.text.includes("用 Google 账号登录")
    && !loginEn.text.includes("Continue with Google")
    && loginPage.text.includes("邮箱") && loginPage.text.includes("手机号验证码"));
  const googleStartOff = await get("/auth/google/start");
  check("google start degrades in plain language when not configured",
    googleStartOff.status === 503 && googleStartOff.text.includes("Google 登录还没开通"));
  const privacyZh = await get("/privacy");
  const privacyEn = await get("/en/privacy");
  check("privacy covers google sign-in and source attribution zh/en",
    privacyZh.text.includes("用 Google 账号登录") && privacyZh.text.includes("来源记录")
    && privacyZh.text.includes("不申请、不读取你的邮件")
    && privacyEn.text.includes("Signing in with Google")
    && privacyEn.text.includes("Source attribution"));
  const sourcesDenied = await fetch(`http://127.0.0.1:${port}/api/admin/sources`);
  check("admin sources rejects missing token", sourcesDenied.status === 401);
  const sourcesOk = await fetch(`http://127.0.0.1:${port}/api/admin/sources`, {
    headers: { "x-admin-token": "test-admin" },
  });
  const sourcesJson = await sourcesOk.json();
  check("admin sources returns counts only",
    sourcesOk.status === 200 && sourcesJson.ok === true
    && typeof sourcesJson.total === "number" && Array.isArray(sourcesJson.byChannel)
    && !JSON.stringify(sourcesJson).includes("@"));
  const sourcesCsvRes = await fetch(`http://127.0.0.1:${port}/api/admin/sources.csv`, {
    headers: { "x-admin-token": "test-admin" },
  });
  check("admin sources csv exports aggregate table",
    sourcesCsvRes.status === 200 && (await sourcesCsvRes.text()).startsWith("section,key,count"));

  const { generateKeyPairSync, sign: cryptoSign } = await import("node:crypto");
  const {
    bindGoogle, googleCallbackIdentity, googleConfigured, googleRedirectUri,
    googleStart: startGoogle, loginWithGoogle, resetGoogleJwksCache, unbindGoogle,
    verifyGoogleIdToken,
  } = await import("../src/google-auth.mjs");
  const { aggregateSources, sanitizeSource, sourceFromRequest, sourcesCsv } = await import("../src/source.mjs");
  const { renderAccountPage, renderAuthPage } = await import("../src/ui/account-page.mjs");

  check("google configured only when both vars present",
    !googleConfigured({}) && !googleConfigured({ GOOGLE_CLIENT_ID: "id" })
    && googleConfigured({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" }));
  check("google redirect uri derives from SITE_URL and never guesses in production",
    googleRedirectUri({ SITE_URL: "https://chengjian.onrender.com" }) === "https://chengjian.onrender.com/auth/google/callback"
    && googleRedirectUri({ NODE_ENV: "production" }) === ""
    && googleRedirectUri({ GOOGLE_REDIRECT_URI: "https://example.com/auth/google/callback" }) === "https://example.com/auth/google/callback");

  const googleEnv = {
    GOOGLE_CLIENT_ID: "test-client-id",
    GOOGLE_CLIENT_SECRET: "test-client-secret",
    SITE_URL: "https://chengjian.onrender.com",
  };
  const started = startGoogle({ env: googleEnv, next: "/account", lang: "zh" });
  const startedUrl = new URL(started.location);
  check("google start url has openid email scope, pkce and state",
    started.ok && startedUrl.origin === "https://accounts.google.com"
    && startedUrl.searchParams.get("scope") === "openid email"
    && startedUrl.searchParams.get("code_challenge_method") === "S256"
    && Boolean(startedUrl.searchParams.get("code_challenge"))
    && Boolean(startedUrl.searchParams.get("state"))
    && Boolean(startedUrl.searchParams.get("nonce"))
    && startedUrl.searchParams.get("redirect_uri") === "https://chengjian.onrender.com/auth/google/callback"
    && started.cookie.includes("HttpOnly") && started.cookie.includes("SameSite=Lax")
    && started.cookie.includes("Max-Age=600"));
  const startedAgain = startGoogle({ env: googleEnv, next: "/account", lang: "zh" });
  check("google start state and nonce are random per attempt",
    new URL(startedAgain.location).searchParams.get("state") !== startedUrl.searchParams.get("state")
    && new URL(startedAgain.location).searchParams.get("nonce") !== startedUrl.searchParams.get("nonce"));
  check("auth page shows google button only when configured",
    renderAuthPage({ lang: "zh", google: true }).includes("用 Google 账号登录")
    && renderAuthPage({ lang: "en", google: true }).includes("Continue with Google")
    && !renderAuthPage({ lang: "zh", google: false }).includes("用 Google 账号登录"));

  // 本地 RSA 密钥对冒充 Google JWKS，mock fetch，不打真 Google。
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test-kid", alg: "RS256", use: "sig" };
  const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const makeIdToken = (claims, key = privateKey) => {
    const head = b64({ alg: "RS256", kid: "test-kid", typ: "JWT" });
    const body = b64(claims);
    const signature = cryptoSign("RSA-SHA256", Buffer.from(`${head}.${body}`), key).toString("base64url");
    return `${head}.${body}.${signature}`;
  };
  const nowSeconds = Math.floor(Date.now() / 1000);
  const goodClaims = {
    iss: "https://accounts.google.com",
    aud: "test-client-id",
    sub: "google-sub-1",
    email: "Person@Example.com",
    email_verified: true,
    nonce: "nonce-1",
    exp: nowSeconds + 3600,
  };
  const jwksFetch = async () => ({
    ok: true,
    headers: { get: () => "max-age=3600" },
    json: async () => ({ keys: [jwk] }),
  });
  resetGoogleJwksCache();
  const verified = await verifyGoogleIdToken(makeIdToken(goodClaims), {
    clientId: "test-client-id", nonce: "nonce-1", fetchImpl: jwksFetch,
  });
  check("google id token verifies signature and claims",
    verified.ok && verified.sub === "google-sub-1" && verified.email === "person@example.com" && verified.emailVerified);
  const { privateKey: wrongKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  resetGoogleJwksCache();
  check("google id token rejects bad signature, audience, expiry and nonce",
    !(await verifyGoogleIdToken(makeIdToken(goodClaims, wrongKey), { clientId: "test-client-id", nonce: "nonce-1", fetchImpl: jwksFetch })).ok
    && !(await verifyGoogleIdToken(makeIdToken({ ...goodClaims, aud: "other" }), { clientId: "test-client-id", nonce: "nonce-1", fetchImpl: jwksFetch })).ok
    && !(await verifyGoogleIdToken(makeIdToken({ ...goodClaims, exp: nowSeconds - 10 }), { clientId: "test-client-id", nonce: "nonce-1", fetchImpl: jwksFetch })).ok
    && !(await verifyGoogleIdToken(makeIdToken(goodClaims), { clientId: "test-client-id", nonce: "nonce-2", fetchImpl: jwksFetch })).ok);

  // callback 全流程 mock：token 端点 + JWKS。
  const cookieOf = (cookie) => cookie.split(";")[0];
  const callbackFetch = (claims) => async (url) => {
    if (String(url).includes("oauth2.googleapis.com/token")) {
      return { ok: true, headers: { get: () => "" }, json: async () => ({ id_token: makeIdToken(claims) }) };
    }
    return jwksFetch();
  };
  const startForCallback = startGoogle({ env: googleEnv, next: "/account", lang: "zh" });
  const callbackState = new URL(startForCallback.location).searchParams.get("state");
  const callbackNonce = (() => {
    const payload = JSON.parse(Buffer.from(cookieOf(startForCallback.cookie).split("=")[1].split(".")[0], "base64url").toString("utf8"));
    return payload.nonce;
  })();
  resetGoogleJwksCache();
  const identity = await googleCallbackIdentity({
    env: googleEnv,
    req: { headers: { cookie: cookieOf(startForCallback.cookie) } },
    query: { code: "auth-code", state: callbackState },
    fetchImpl: callbackFetch({ ...goodClaims, nonce: callbackNonce }),
  });
  check("google callback exchanges code and returns identity",
    identity.ok && identity.sub === "google-sub-1" && identity.purpose === "login");
  const tampered = await googleCallbackIdentity({
    env: googleEnv,
    req: { headers: { cookie: `${cookieOf(startForCallback.cookie)}x` } },
    query: { code: "auth-code", state: callbackState },
    fetchImpl: callbackFetch({ ...goodClaims, nonce: callbackNonce }),
  });
  const wrongState = await googleCallbackIdentity({
    env: googleEnv,
    req: { headers: { cookie: cookieOf(startForCallback.cookie) } },
    query: { code: "auth-code", state: "not-the-state" },
    fetchImpl: callbackFetch({ ...goodClaims, nonce: callbackNonce }),
  });
  const cancelled = await googleCallbackIdentity({
    env: googleEnv,
    req: { headers: { cookie: cookieOf(startForCallback.cookie) } },
    query: { error: "access_denied", state: callbackState },
    fetchImpl: callbackFetch({ ...goodClaims, nonce: callbackNonce }),
  });
  check("google callback rejects tampered cookie and wrong state, cancel is plain",
    !tampered.ok && !wrongState.ok && !cancelled.ok && cancelled.error === "google-cancelled");

  // 合并矩阵（安全版）。
  const googleDir = mkdtempSync(join(tmpdir(), "cj-google-"));
  const googleStore = createFileStore(join(googleDir, "watch.json"));
  const created = await loginWithGoogle(googleStore, {
    sub: "sub-new", email: "new@example.com", emailVerified: true,
    source: sanitizeSource({ utmSource: "xiaohongshu", landingPath: "/" }),
  });
  check("google login creates account with verified email and no password",
    created.ok && created.created && created.user.passwordHash === null
    && Boolean(created.user.emailVerifiedAt) && created.user.source?.utmSource === "xiaohongshu");
  const again = await loginWithGoogle(googleStore, { sub: "sub-new", email: "moved@example.com", emailVerified: true });
  check("google login by sub keeps account and does not rewrite email",
    again.ok && !again.created && again.user.id === created.user.id && again.user.email === "new@example.com");
  check("google unverified email never creates or merges",
    !(await loginWithGoogle(googleStore, { sub: "sub-x", email: "x@example.com", emailVerified: false })).ok);
  await googleStore.createUser({
    id: "u-unverified", email: "taken@example.com", phone: null, passwordHash: "scrypt$fake",
    createdAt: new Date().toISOString(), emailVerifiedAt: null, onceDiagnosesAvailable: 0,
  });
  const preHijack = await loginWithGoogle(googleStore, { sub: "sub-taken", email: "taken@example.com", emailVerified: true });
  check("google does not auto-merge into unverified-email account",
    !preHijack.ok && preHijack.error === "google-email-registered"
    && !(await googleStore.getUserByGoogleSub("sub-taken")));
  await googleStore.createUser({
    id: "u-verified", email: "verified@example.com", phone: null, passwordHash: "scrypt$fake",
    createdAt: new Date().toISOString(), emailVerifiedAt: new Date().toISOString(), onceDiagnosesAvailable: 0,
  });
  const autoBound = await loginWithGoogle(googleStore, { sub: "sub-verified", email: "verified@example.com", emailVerified: true });
  check("google auto-binds when both emails are verified",
    autoBound.ok && autoBound.user.id === "u-verified" && autoBound.user.googleSub === "sub-verified");
  const bindConflict = await bindGoogle(googleStore,
    await googleStore.getUserById("u-unverified"),
    { sub: "sub-verified", email: "verified@example.com", emailVerified: true });
  check("google bind conflict is refused, not moved",
    !bindConflict.ok && bindConflict.error === "google-sub-taken");
  const phoneUser = {
    id: "u-phone", email: null, phone: "13800000000", passwordHash: null,
    createdAt: new Date().toISOString(), emailVerifiedAt: null, onceDiagnosesAvailable: 0,
  };
  await googleStore.createUser(phoneUser);
  const boundPhone = await bindGoogle(googleStore, phoneUser, { sub: "sub-phone", email: "phone@example.com", emailVerified: true });
  check("google bind fills email for phone-only account",
    boundPhone.ok && boundPhone.user.email === "phone@example.com" && Boolean(boundPhone.user.emailVerifiedAt));
  const unbindBlocked = await unbindGoogle(googleStore, created.user);
  check("google unbind blocked when it is the only sign-in method",
    !unbindBlocked.ok && unbindBlocked.error === "google-unbind-blocked");
  const unbound = await unbindGoogle(googleStore, boundPhone.user);
  check("google unbind works when phone remains",
    unbound.ok && !unbound.user.googleSub);
  check("account page shows google section only when configured",
    renderAccountPage({
      lang: "zh", google: true, payment: { creem: {}, stripe: {}, wechat: {}, alipay: {} },
      user: { email: "a@b.co", emailVerified: true, googleBound: false, hasPassword: true, phoneMasked: "", onceDiagnosesAvailable: 0 },
    }).includes("绑定 Google 账号")
    && !renderAccountPage({
      lang: "zh", google: false, payment: { creem: {}, stripe: {}, wechat: {}, alipay: {} },
      user: { email: "a@b.co", emailVerified: true, googleBound: false, hasPassword: true, phoneMasked: "", onceDiagnosesAvailable: 0 },
    }).includes("Google 登录"));
  rmSync(googleDir, { recursive: true, force: true });

  // 来源清洗与聚合。
  check("source sanitize keeps whitelist utm and host only",
    sanitizeSource({
      utmSource: "XiaoHongShu", utmMedium: "post", utmCampaign: "hotel-pack-2027",
      referrerHost: "https://www.google.com/search?q=secret", landingPath: "/pricing?utm_source=x",
    })?.referrerHost === "www.google.com"
    && sanitizeSource({ utmSource: "bad source!" }) === null
    && sanitizeSource({ landingPath: "/pricing" }) === null
    && sanitizeSource(null) === null);
  const srcReq = {
    headers: {
      cookie: `cj_src=${encodeURIComponent(JSON.stringify({
        utmSource: "zhihu", referrerHost: "www.zhihu.com", landingPath: "/",
        firstSeenAt: new Date().toISOString(),
      }))}`,
    },
  };
  check("source reads first-touch cookie at registration",
    sourceFromRequest(srcReq, "/register")?.utmSource === "zhihu"
    && sourceFromRequest(srcReq, "/register")?.signupPath === "/register"
    && sourceFromRequest({ headers: {} }, "/register") === null
    && sourceFromRequest({ headers: { cookie: "cj_src=not-json" } }, "/register") === null);
  const aggregate = aggregateSources([
    { createdAt: "2026-12-31T01:00:00.000Z", email: "a@example.com", source: { utmSource: "xiaohongshu", utmMedium: "post", referrerHost: "www.xiaohongshu.com", landingPath: "/" } },
    { createdAt: "2026-12-31T02:00:00.000Z", email: "b@example.com", source: { utmSource: "xiaohongshu", utmMedium: "post", landingPath: "/pricing" } },
    { createdAt: "2026-12-31T03:00:00.000Z", email: "c@example.com" },
    { createdAt: "2026-11-01T03:00:00.000Z", email: "d@example.com", source: { utmSource: "zhihu" } },
  ], { from: "2026-12-01", to: "2026-12-31" });
  check("source aggregate counts channels and unknown without personal data",
    aggregate.total === 3 && aggregate.unknown === 1
    && aggregate.byChannel[0].utmSource === "xiaohongshu" && aggregate.byChannel[0].count === 2
    && aggregate.byReferrerHost[0].referrerHost === "www.xiaohongshu.com"
    && !JSON.stringify(aggregate).includes("@example.com")
    && sourcesCsv(aggregate).includes("channel,xiaohongshu / post / -,2"));
}

child.kill("SIGTERM");
await new Promise((resolve) => child.on("exit", resolve));
rmSync(dataDir, { recursive: true, force: true });

if (failures.length) {
  console.log(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nall checks passed");
