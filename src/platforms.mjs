import { AI_BOTS } from "./limits.mjs";

/**
 * Display names for the homepage wall. Every token is one entry in AI_BOTS,
 * and every AI_BOTS entry appears once. This is a robots.txt checklist, not
 * a claim that those products are queried or affiliated.
 */
export const PLATFORM_TILES = [
  { id: "openai", name: { zh: "OpenAI", en: "OpenAI" }, token: "GPTBot", tokens: ["GPTBot", "ChatGPT-User", "OAI-SearchBot"] },
  { id: "claude", name: { zh: "Claude", en: "Claude" }, token: "ClaudeBot", tokens: ["ClaudeBot", "Claude-User", "anthropic-ai"] },
  { id: "perplexity", name: { zh: "Perplexity", en: "Perplexity" }, token: "PerplexityBot", tokens: ["PerplexityBot", "Perplexity-User"] },
  { id: "google", name: { zh: "Google", en: "Google" }, token: "Google-Extended", tokens: ["Google-Extended"] },
  { id: "doubao", name: { zh: "豆包", en: "Doubao" }, token: "Bytespider", tokens: ["Bytespider"] },
  { id: "meta", name: { zh: "Meta", en: "Meta" }, token: "meta-externalagent", tokens: ["meta-externalagent"] },
  { id: "apple", name: { zh: "Apple", en: "Apple" }, token: "Applebot-Extended", tokens: ["Applebot-Extended"] },
  { id: "amazon", name: { zh: "Amazon", en: "Amazon" }, token: "Amazonbot", tokens: ["Amazonbot"] },
  { id: "cohere", name: { zh: "Cohere", en: "Cohere" }, token: "cohere-ai", tokens: ["cohere-ai"] },
  { id: "commoncrawl", name: { zh: "Common Crawl", en: "Common Crawl" }, token: "CCBot", tokens: ["CCBot"] },
];

export function platformTilesMatchBots() {
  const covered = PLATFORM_TILES.flatMap((tile) => tile.tokens);
  return covered.length === AI_BOTS.length
    && AI_BOTS.every((bot) => covered.includes(bot))
    && covered.every((bot) => AI_BOTS.includes(bot));
}
