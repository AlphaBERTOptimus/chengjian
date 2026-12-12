import { LIMITS } from "./limits.mjs";

/**
 * In-memory only: IP string to timestamps. No URLs and no page content. Lost on restart.
 *
 * Render sits behind Cloudflare and does not document a single X-Forwarded-For
 * rule that is safe to trust. A 2021 Render note says the first address is the
 * client (https://feedback.render.com/features/p/send-the-correct-x-forwarded-for),
 * while the platform also forwards Cloudflare's CF-Connecting-IP
 * (https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip)
 * and, on Enterprise, True-Client-IP. Those two are set by the edge and are not
 * the left-hand value a visitor can invent. When neither is present, the
 * rightmost X-Forwarded-For entry is used: that is the address the last proxy
 * appended, not the one the client put first.
 */
const buckets = new Map();

function firstHeader(req, name) {
  const value = req.headers?.[name];
  if (typeof value !== "string") return "";
  return value.split(",")[0].trim().slice(0, 80);
}

export function clientIp(req) {
  const connecting = firstHeader(req, "cf-connecting-ip") || firstHeader(req, "true-client-ip");
  if (connecting) return connecting;
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    const parts = forwarded.split(",").map((item) => item.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.slice(0, 80);
  }
  return req.socket?.remoteAddress || "unknown";
}

function sweep(now) {
  if (buckets.size <= 5000) return;
  const windowStart = now - LIMITS.windowMs;
  for (const [key, stamps] of buckets) {
    const live = stamps.filter((stamp) => stamp > windowStart);
    if (live.length) buckets.set(key, live);
    else buckets.delete(key);
  }
}

export function slotCount() {
  return buckets.size;
}

export function takeSlot(ip, now = Date.now()) {
  sweep(now);
  const key = String(ip || "unknown");
  const windowStart = now - LIMITS.windowMs;
  const prev = (buckets.get(key) || []).filter((stamp) => stamp > windowStart);
  if (prev.length >= LIMITS.maxChecksPerWindow) {
    const retryAfterSeconds = Math.max(1, Math.ceil((prev[0] + LIMITS.windowMs - now) / 1000));
    buckets.set(key, prev);
    return { ok: false, retryAfterSeconds };
  }
  prev.push(now);
  buckets.set(key, prev);
  return { ok: true, retryAfterSeconds: 0 };
}

export function resetSlots() {
  buckets.clear();
}
