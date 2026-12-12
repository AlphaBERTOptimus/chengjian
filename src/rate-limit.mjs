import { LIMITS } from "./limits.mjs";

/** In-memory only: IP string to timestamps. No URLs and no page content. Lost on restart. */
const buckets = new Map();

export function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length) {
    const first = forwarded.split(",")[0].trim();
    if (first) return first.slice(0, 80);
  }
  return req.socket?.remoteAddress || "unknown";
}

export function takeSlot(ip, now = Date.now()) {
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
