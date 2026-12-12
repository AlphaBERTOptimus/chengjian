import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { LIMITS } from "./limits.mjs";
import { diagnose, normalizeInput } from "./diagnose.mjs";
import { clientIp, takeSlot } from "./rate-limit.mjs";
import { enabledProviders, normalizeMonitorInput, publicProviders, reserveMonitor, runMonitor } from "./monitor.mjs";
import { renderPage } from "./ui/page.mjs";
import { sampleModels } from "./sample.mjs";
import { llmsTxt, origin, robotsTxt, sitemapXml } from "./seo.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = {
  "/assets/site.css": ["src/ui/site.css", "text/css; charset=utf-8"],
  "/assets/site.js": ["src/ui/site.js", "text/javascript; charset=utf-8"],
  "/assets/components.mjs": ["src/ui/components.mjs", "text/javascript; charset=utf-8"],
  "/favicon.svg": ["src/ui/favicon.svg", "image/svg+xml"],
  "/favicon.ico": ["src/ui/favicon.ico", "image/x-icon"],
};

function logEvent(event) {
  console.log(JSON.stringify({ event }));
}

function securityHeaders(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    ...extra,
  };
}

function csp(nonce) {
  return `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'`;
}

function send(res, status, body, headers) {
  res.writeHead(status, securityHeaders(headers));
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > LIMITS.requestBodyBytes) {
        reject(Object.assign(new Error("too-large-request"), { code: "too-large-request" }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function parsePayload(req, raw) {
  const type = req.headers["content-type"] || "";
  if (type.includes("application/json")) {
    const data = JSON.parse(raw || "{}");
    return data && typeof data === "object" ? data : {};
  }
  const params = new URLSearchParams(raw);
  return {
    url: params.get("url") || "",
    description: params.get("description") || "",
    audience: params.get("audience") || "",
    questions: params.get("questions") || "",
    lang: params.get("lang") || "",
  };
}

function sameOrigin(req) {
  const host = req.headers.host;
  const originHeader = req.headers.origin;
  if (!originHeader) return true;
  try {
    return new URL(originHeader).host === host;
  } catch {
    return false;
  }
}

function statusFor(error) {
  if (error === "rate-limit" || error === "budget") return 429;
  if (error === "bad-input" || error === "bad-url" || error === "blocked" || error === "origin") return 400;
  return 502;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  const path = url.pathname;
  try {
    if (req.method === "GET" && path === "/health") {
      send(res, 200, "ok", { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
      return;
    }
    if (req.method === "GET" && path.startsWith("/assets/logos/")) {
      const name = path.slice("/assets/logos/".length);
      const ext = name.endsWith(".svg") ? "image/svg+xml" : name.endsWith(".png") ? "image/png" : "";
      const file = join(root, "src/ui/logos", name);
      if (!ext || !/^[\w.-]+$/.test(name) || !existsSync(file)) {
        send(res, 404, notFoundPage(), { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        return;
      }
      send(res, 200, readFileSync(file), { "Content-Type": ext, "Cache-Control": "public, max-age=3600" });
      return;
    }
    if (req.method === "GET" && files[path]) {
      const [file, type] = files[path];
      const body = readFileSync(join(root, file));
      send(res, 200, body, { "Content-Type": type, "Cache-Control": "public, max-age=3600" });
      return;
    }
    if (req.method === "GET" && path === "/robots.txt") {
      send(res, 200, robotsTxt(origin()), { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    if (req.method === "GET" && path === "/sitemap.xml") {
      send(res, 200, sitemapXml(origin()), { "Content-Type": "application/xml; charset=utf-8" });
      return;
    }
    if (req.method === "GET" && path === "/llms.txt") {
      send(res, 200, llmsTxt(origin()), { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    if (req.method === "GET" && (path === "/" || path === "/en" || path === "/en/" || path === "/sample" || path === "/sample/" || path === "/en/sample" || path === "/en/sample/")) {
      const lang = path.startsWith("/en") ? "en" : "zh";
      const sample = path.includes("/sample") ? sampleModels(lang) : null;
      const nonce = randomBytes(16).toString("base64");
      const html = renderPage({ lang, nonce, sample, providers: publicProviders(process.env) });
      send(res, 200, html, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "POST" && path === "/api/check") {
      if (!sameOrigin(req)) {
        logEvent("check-reject");
        respondCheck(req, res, { ok: false, error: "origin" });
        return;
      }
      let payload;
      try {
        payload = parsePayload(req, await readBody(req));
      } catch (err) {
        logEvent("check-reject");
        respondCheck(req, res, { ok: false, error: err.code === "too-large-request" ? "too-large-request" : "bad-input" });
        return;
      }
      const normalized = normalizeInput(payload);
      if (normalized.error) {
        logEvent("check-reject");
        respondCheck(req, res, { ok: false, error: "bad-input" }, payload.lang);
        return;
      }
      const slot = takeSlot(clientIp(req));
      if (!slot.ok) {
        logEvent("check-limit");
        respondCheck(req, res, { ok: false, error: "rate-limit", retryAfterSeconds: slot.retryAfterSeconds }, normalized.value.lang);
        return;
      }
      const result = await diagnose(normalized.value);
      logEvent(result.ok ? "check-ok" : "check-error");
      respondCheck(req, res, result, normalized.value.lang);
      return;
    }
    if (req.method === "POST" && path === "/api/monitor") {
      if (!sameOrigin(req)) {
        logEvent("monitor-reject");
        send(res, 400, JSON.stringify({ ok: false, error: "origin" }), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        return;
      }
      let payload;
      try {
        payload = parsePayload(req, await readBody(req));
      } catch (err) {
        logEvent("monitor-reject");
        const error = err.code === "too-large-request" ? "too-large-request" : "bad-input";
        send(res, statusFor(error), JSON.stringify({ ok: false, error }), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        return;
      }
      const providers = enabledProviders(process.env);
      const normalized = normalizeMonitorInput(payload, providers.map((item) => item.id));
      if (normalized.error) {
        logEvent("monitor-reject");
        send(res, 400, JSON.stringify({ ok: false, error: "bad-input" }), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        return;
      }
      const calls = normalized.value.questions.length * normalized.value.providers.length;
      const cap = Number(process.env.MONITOR_DAILY_CALLS || 200);
      const slot = reserveMonitor({ ip: clientIp(req), calls, dailyCap: Number.isFinite(cap) && cap > 0 ? cap : 200 });
      if (!slot.ok) {
        logEvent(slot.error === "budget" ? "monitor-budget" : "monitor-limit");
        send(res, 429, JSON.stringify({ ok: false, error: slot.error }), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        return;
      }
      try {
        const result = await runMonitor({ input: normalized.value, providers });
        logEvent("monitor-ok");
        send(res, 200, JSON.stringify(result), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      } catch {
        logEvent("monitor-error");
        send(res, 502, JSON.stringify({ ok: false, error: "unreachable" }), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      }
      return;
    }
    send(res, 404, notFoundPage(), { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  } catch {
    logEvent("check-error");
    send(res, 500, "error", { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
  }
});

function notFoundPage() {
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>没有这个页面 · 澄见</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/site.css">
</head>
<body>
  <main class="wrap section">
    <p class="kicker">澄见</p>
    <h1>没有这个页面</h1>
    <p>Page not found.</p>
    <p><a href="/">返回首页</a></p>
    <p><a href="/en/">English home</a></p>
  </main>
</body>
</html>`;
}

function wantsJson(req) {
  const accept = req.headers.accept || "";
  const type = req.headers["content-type"] || "";
  return accept.includes("application/json") || type.includes("application/json");
}

function respondCheck(req, res, result, lang = "zh") {
  const status = result.ok ? 200 : statusFor(result.error);
  const headers = { "Cache-Control": "no-store" };
  if (result.error === "rate-limit" && result.retryAfterSeconds) headers["Retry-After"] = String(result.retryAfterSeconds);
  if (wantsJson(req)) {
    const body = result.ok
      ? result
      : { ok: false, error: result.error || "unreachable", retryAfterSeconds: result.retryAfterSeconds || 0 };
    send(res, status, JSON.stringify(body), { ...headers, "Content-Type": "application/json; charset=utf-8" });
    return;
  }
  const nonce = randomBytes(16).toString("base64");
  const html = renderPage({
    lang: lang === "en" ? "en" : "zh",
    nonce,
    report: result.ok ? result : null,
    error: result.ok ? "" : (result.error || "unreachable"),
    providers: publicProviders(process.env),
  });
  send(res, status, html, { ...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": csp(nonce) });
}

const port = Number(process.env.PORT || 4173);
server.requestTimeout = 30000;
server.listen(port, "0.0.0.0", () => {
  logEvent("listen");
});

process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});
