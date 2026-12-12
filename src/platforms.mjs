import { AI_BOTS } from "./limits.mjs";

/**
 * Homepage marks. Tiles with tokens are the robots.txt checks and together
 * they cover AI_BOTS exactly once. Tiles with an empty token list are shown
 * only so the mark is recognizable; this check does not read a crawler rule
 * for them and does not query them.
 */
export const PLATFORM_TILES = [
  { id: "openai", file: "openai.svg", name: { zh: "OpenAI", en: "OpenAI" }, tokens: ["GPTBot", "ChatGPT-User", "OAI-SearchBot"] },
  { id: "gemini", file: "gemini.svg", name: { zh: "Gemini", en: "Gemini" }, tokens: ["Google-Extended"] },
  { id: "google", file: "google.svg", name: { zh: "Google", en: "Google" }, tokens: [] },
  { id: "perplexity", file: "perplexity.svg", name: { zh: "Perplexity", en: "Perplexity" }, tokens: ["PerplexityBot", "Perplexity-User"] },
  { id: "bing", file: "bing.svg", name: { zh: "Bing", en: "Bing" }, tokens: [] },
  { id: "claude", file: "claude.svg", name: { zh: "Claude", en: "Claude" }, tokens: ["ClaudeBot", "Claude-User", "anthropic-ai"] },
  { id: "grok", file: "grok.svg", name: { zh: "Grok", en: "Grok" }, tokens: [], wordmark: true },
  { id: "meta", file: "meta.svg", name: { zh: "Meta", en: "Meta" }, tokens: ["meta-externalagent"] },
  { id: "naver", file: "naver.svg", name: { zh: "NAVER", en: "NAVER" }, tokens: [] },
  { id: "deepseek", file: "deepseek.svg", name: { zh: "DeepSeek", en: "DeepSeek" }, tokens: [] },
  { id: "doubao", file: "doubao.png", name: { zh: "豆包", en: "Doubao" }, tokens: ["Bytespider"] },
  { id: "kimi", file: "kimi.svg", name: { zh: "Kimi", en: "Kimi" }, tokens: [] },
  { id: "wenxin", file: "wenxin.svg", name: { zh: "文心一言", en: "Baidu" }, tokens: [] },
  { id: "qwen", file: "qwen.svg", name: { zh: "通义千问", en: "Qwen" }, tokens: [] },
  { id: "apple", file: "apple.svg", name: { zh: "Apple", en: "Apple" }, tokens: ["Applebot-Extended"] },
  { id: "amazon", file: "amazon.svg", name: { zh: "Amazon", en: "Amazon" }, tokens: ["Amazonbot"] },
  { id: "cohere", file: "cohere.svg", name: { zh: "Cohere", en: "Cohere" }, tokens: ["cohere-ai"], wordmark: true },
  { id: "commoncrawl", file: "commoncrawl.svg", name: { zh: "Common Crawl", en: "Common Crawl" }, tokens: ["CCBot"], wordmark: true },
];

export function platformTilesMatchBots() {
  const covered = PLATFORM_TILES.flatMap((tile) => tile.tokens || []);
  const unique = new Set(covered);
  return unique.size === covered.length
    && covered.length === AI_BOTS.length
    && AI_BOTS.every((bot) => unique.has(bot));
}
