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
