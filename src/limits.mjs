/** Quotas for the free check. The page copy reads these numbers so the UI cannot drift. */
export const LIMITS = {
  maxPages: 5,
  maxQuestions: 5,
  maxUnlocked: 3,
  maxChecksPerWindow: 6,
  windowMs: 10 * 60 * 1000,
  fetchTimeoutMs: 8000,
  deadlineMs: 18000,
  maxHtmlBytes: 1_000_000,
  htmlHeavyBytes: 800_000,
  maxRobotsBytes: 512_000,
  maxRedirects: 3,
  requestBodyBytes: 80_000,
  descriptionMin: 10,
  descriptionMax: 600,
  audienceMin: 2,
  audienceMax: 200,
  questionMax: 120,
  brandMax: 40,
  dnsTimeoutMs: 3000,
  // Free check AI mention sampling: the four domestic engines are each
  // asked once, in parallel with the page crawl. Live check on
  // 2026-12-31: at a 14s per-engine cap only DeepSeek answered and
  // Doubao/Qwen/GLM all timed out (qwen-plus alone is known to take
  // ~26s, see monitor.mjs), so the cap is 35s and the whole sampling
  // step is cut off at 40s; copy promises about a minute.
  freeSamplePerDay: 3,
  freeSampleEngineTimeoutMs: 35_000,
  freeSampleDeadlineMs: 40_000,
};

export const USER_AGENT = "ChengjianSiteCheck/1.0";

/** AI crawler tokens recorded from robots.txt. This is not a query to those products. */
export const AI_BOTS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Bytespider",
  "CCBot",
  "Applebot-Extended",
  "Amazonbot",
  "meta-externalagent",
  "cohere-ai",
];
