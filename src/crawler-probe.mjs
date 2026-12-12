/**
 * robots.txt matrix for the known tokens, plus one homepage request per
 * documented crawler User-Agent. A 403, 401, 429, or a short challenge page
 * is reported as blocked. Nothing is stored.
 */

import { fetchPublic } from "./fetch-public.mjs";
import { parseRobots } from "./robots.mjs";
import { buildBotMatrix } from "./score.mjs";

export function crawlerToolEnabled(env = process.env) {
  return String(env.ENABLE_CRAWLER_TOOL || "").trim() === "1";
}

export const CRAWLER_PROBES = [
  { id: "GPTBot", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.4; +https://openai.com/gptbot" },
  { id: "OAI-SearchBot", ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot" },
  { id: "ChatGPT-User", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot" },
  { id: "PerplexityBot", ua: "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)" },
  { id: "Perplexity-User", ua: "Mozilla/5.0 (compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)" },
  { id: "Googlebot", ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
  { id: "bingbot", ua: "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" },
];

export const PROBE_NOTE = {
  zh: "robots.txt 只说明根路径的规则。下面是用各家公布的 User-Agent 请求首页的这一次结果：403、401、429 或拦截页记为被挡住。这不是排名。",
  en: "robots.txt is only the rule for /. Below is this run's homepage request with each published User-Agent. 403, 401, 429, or a block page counts as blocked. This is not a ranking.",
};

export function classifyProbe(status, body) {
  const text = String(body || "").slice(0, 4000);
  const challenge = /cf-browser-verification|cf-challenge|Attention Required|Just a moment|access denied|captcha/i.test(text);
  if (status === 401 || status === 403 || status === 429 || challenge) return "blocked";
  if (status >= 200 && status < 400) return "open";
  return "other";
}

function pageUrl(value) {
  let url;
  try {
    url = new URL(String(value || ""));
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  return url;
}

export async function probeCrawlers({ url, lang = "zh", fetchImpl, fetchPublicImpl = fetchPublic }) {
  const page = pageUrl(url);
  if (!page) return { ok: false, error: "bad-url" };
  const load = fetchImpl
    ? async (target, options = {}) => {
      const res = await fetchImpl(target, options);
      return { status: res.status ?? 0, body: res.body || "" };
    }
    : async (target, options = {}) => {
      const res = await fetchPublicImpl(target, {
        userAgent: options.userAgent,
        maxBytes: options.robots ? 512000 : 20000,
        timeoutMs: 8000,
      });
      return { status: res.status ?? 0, body: res.body || "" };
    };
  const language = lang === "en" ? "en" : "zh";
  let robotsDoc = { uncertain: true };
  try {
    const robots = await load(`${page.origin}/robots.txt`, { robots: true });
    robotsDoc = robots.status === 200 ? parseRobots(robots.body, page.origin) : { uncertain: true };
  } catch {
    robotsDoc = { uncertain: true };
  }
  const probes = await Promise.all(CRAWLER_PROBES.map(async (probe) => {
    try {
      const res = await load(page.href, { userAgent: probe.ua });
      return { id: probe.id, status: res.status, verdict: classifyProbe(res.status, res.body) };
    } catch {
      return { id: probe.id, status: 0, verdict: "unreachable" };
    }
  }));
  return {
    ok: true,
    url: page.origin,
    methodNote: PROBE_NOTE[language],
    botMatrix: buildBotMatrix(robotsDoc, language),
    probes,
  };
}
