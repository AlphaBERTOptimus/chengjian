// Shareable free-check report links.
//
// The token carries a minimal, signed summary only: brand, site host,
// page score, the four engines' mention status, and the check date.
// It never carries the full URL path/query, the buyer question, AI
// excerpts, descriptions, audience text, or any contact detail.
// Payload is base64url JSON; integrity is HMAC-SHA256 with a
// server-side secret (SHARE_SECRET, falling back to CRON_SECRET).
// Without either, an ephemeral per-process secret is used, so links
// stop working after a restart rather than being forgeable.
// Tokens expire after 30 days. The secret itself never leaves the
// server and is never put in the link.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ENGINE_NAMES = {
  deepseek: "DeepSeek",
  doubao: "豆包",
  qwen: "通义千问",
  glm: "智谱 GLM",
};
const STATUSES = new Set(["mentioned", "not-mentioned", "not-tested"]);
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

let ephemeralSecret = "";
function secret(env = process.env) {
  const configured = String(env.SHARE_SECRET || env.CRON_SECRET || "").trim();
  if (configured) return configured;
  if (!ephemeralSecret) ephemeralSecret = randomBytes(32).toString("hex");
  return ephemeralSecret;
}

function sign(body, env) {
  return createHmac("sha256", secret(env)).update(`chengjian-share-v1.${body}`).digest("base64url").slice(0, 32);
}

// The share page shows the check date. Use the Beijing calendar day
// (fixed UTC+8), the same day the report itself shows, instead of the
// UTC day, which is one day behind between 00:00 and 08:00 Beijing time.
export function beijingDate(now = Date.now()) {
  return new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function shareSummary(result, mention, now = Date.now()) {
  let host = "";
  try {
    host = new URL(result?.subject?.url || "").hostname;
  } catch {
    host = "";
  }
  const brand = String(result?.subject?.brand || mention?.brand || "").trim().slice(0, 40);
  if (!brand || !host) return null;
  const engines = (mention?.engines || [])
    .filter((engine) => ENGINE_NAMES[engine.id] && STATUSES.has(engine.status))
    .map((engine) => [engine.id, engine.status]);
  const total = Number.isFinite(result?.score?.total) ? Math.max(0, Math.min(100, Math.round(result.score.total))) : null;
  return { v: 1, brand, host, score: total, engines, at: beijingDate(now), exp: now + MAX_AGE_MS };
}

export function makeShareToken(result, mention, env = process.env, now = Date.now()) {
  const summary = shareSummary(result, mention, now);
  if (!summary) return "";
  const body = Buffer.from(JSON.stringify(summary), "utf8").toString("base64url");
  return `${body}.${sign(body, env)}`;
}

export function parseShareToken(token, env = process.env, now = Date.now()) {
  const [body, signature, ...rest] = String(token || "").split(".");
  if (!body || !signature || rest.length || body.length > 1200) return null;
  const expected = sign(body, env);
  const given = Buffer.from(signature);
  const want = Buffer.from(expected);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  let data;
  try {
    data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!data || data.v !== 1 || typeof data.brand !== "string" || typeof data.host !== "string") return null;
  if (!data.brand || data.brand.length > 40 || !/^[a-z0-9.-]+$/i.test(data.host)) return null;
  if (!Number.isFinite(data.exp) || data.exp < now) return null;
  const engines = (Array.isArray(data.engines) ? data.engines : [])
    .filter((item) => Array.isArray(item) && ENGINE_NAMES[item[0]] && STATUSES.has(item[1]))
    .map(([id, status]) => ({ id, name: ENGINE_NAMES[id], status }));
  return {
    brand: data.brand,
    host: data.host,
    score: Number.isFinite(data.score) ? Math.max(0, Math.min(100, Math.round(data.score))) : null,
    engines,
    at: /^\d{4}-\d{2}-\d{2}$/.test(String(data.at || "")) ? data.at : "",
  };
}

export function shareHeadline(summary) {
  const tested = summary.engines.filter((engine) => engine.status !== "not-tested");
  const mentioned = summary.engines.filter((engine) => engine.status === "mentioned").length;
  if (!tested.length) return `「${summary.brand}」免费检测结果`;
  return `「${summary.brand}」在四家 AI 里被提到 ${mentioned} 家`;
}

export function shareDescription(summary) {
  const score = summary.score == null ? "" : `页面好不好被读懂 ${summary.score}/100。`;
  return `${score}DeepSeek、豆包、通义千问、智谱 GLM 实测提及结果，点开看明细，也能一键免费测你自己的品牌。`;
}
