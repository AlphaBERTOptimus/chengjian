import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { LIMITS } from "./limits.mjs";
import { diagnose, normalizeInput } from "./diagnose.mjs";
import { clientIp, takeSlot } from "./rate-limit.mjs";
import { enabledProviders, normalizeMonitorInput, publicProviders, reserveMonitor, runMonitor } from "./monitor.mjs";
import { normalizeGeoInput, runGeo } from "./geo.mjs";
import { freeSampleQuestion, inferPageCategory, mentionTestedCount, planFreeSample, runFreeSample, untestedMention } from "./free-sample.mjs";
import { enabledCitationProviders, normalizeCitationInput, publicCitationProviders, runCitations } from "./citations.mjs";
import { normalizePromptInput, runPrompts } from "./prompts.mjs";
import { normalizeIntentInput, runIntent } from "./intent.mjs";
import { classifySentiment, normalizeSentimentInput, runBrandSentiment } from "./sentiment.mjs";
import { checkBotText } from "./botid.mjs";
import { crawlerToolEnabled, probeCrawlers } from "./crawler-probe.mjs";
import { copy } from "./ui/copy.mjs";
import { brandMark, langSwitch, renderDoc, renderPage, siteFooter, siteNav } from "./ui/page.mjs";
import { renderCaseBank } from "./ui/case-page.mjs";
import { llmsTxt, origin, robotsTxt, sitemapXml } from "./seo.mjs";
import { renderBuyerPage, renderFactsPage, renderQuestionsIndex, renderSharePage, shareOgSvg } from "./ui/buyer-pages.mjs";
import { botReport, citationReport, geoReport, intentReport, monitorReport, promptReport, sentimentReport } from "./ui/components.mjs";
import { makeShareToken, parseShareToken } from "./share-report.mjs";
import { openStore, newId, newToken } from "./store.mjs";
import { checklistText, renderChecklistPage } from "./ui/checklist.mjs";
import { adminTokenOk } from "./billing.mjs";
import { createWatchRoutes } from "./watch-http.mjs";
import { createAccountRoutes, sessionUser } from "./account-http.mjs";
import { convertHtmlToZhHant, convertValueToZhHant } from "./zh-hant.mjs";

function langOfPath(path) {
  if (path === "/en" || path.startsWith("/en/")) return "en";
  if (path === "/tw" || path.startsWith("/tw/")) return "tw";
  return "zh";
}

// /tw responses render the zh copy, then convert to Traditional here so
// account/watch pages (which only know zh/en) also come out in 繁體，
// with internal links and redirects staying under /tw.
function wrapTwResponse(res) {
  const writeHead = res.writeHead.bind(res);
  const end = res.end.bind(res);
  let headers = {};
  res.writeHead = (status, hdrs = {}) => {
    headers = { ...hdrs };
    const loc = headers.Location || headers.location;
    if (typeof loc === "string" && loc.startsWith("/") && !/^\/(assets|api|en|tw)(\/|$|\?|#)/.test(loc)) {
      headers.Location = (loc === "/" ? "/tw/" : `/tw${loc}`).replace(/([?&]next=)%2F(?!tw%2F|en%2F|api%2F)/, "$1%2Ftw%2F");
      delete headers.location;
    }
    delete headers["Content-Length"];
    delete headers["content-length"];
    return writeHead(status, headers);
  };
  res.end = (body, ...rest) => {
    const type = String(headers["Content-Type"] || headers["content-type"] || "");
    if (typeof body === "string" && type.includes("text/html")) {
      return end(convertHtmlToZhHant(body), ...rest);
    }
    return end(body, ...rest);
  };
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = {
  "/assets/site.css": ["src/ui/site.css", "text/css; charset=utf-8"],
  "/assets/site.js": ["src/ui/site.js", "text/javascript; charset=utf-8"],
  "/assets/components.mjs": ["src/ui/components.mjs", "text/javascript; charset=utf-8"],
  "/favicon.svg": ["src/ui/favicon.svg", "image/svg+xml"],
  "/tw/favicon.svg": ["src/ui/favicon.svg", "image/svg+xml"],
  "/tw/favicon.ico": ["src/ui/favicon.ico", "image/x-icon"],
  "/en/favicon.svg": ["src/ui/favicon.svg", "image/svg+xml"],
  "/favicon.ico": ["src/ui/favicon.ico", "image/x-icon"],
  "/apple-touch-icon.png": ["src/ui/apple-touch-icon.png", "image/png"],
  "/og.png": ["src/ui/og.png", "image/png"],
  "/assets/fonts/noto-serif-sc-600-sc.woff2": ["src/ui/fonts/noto-serif-sc-600-sc.woff2", "font/woff2"],
  "/assets/fonts/noto-serif-sc-600-latin.woff2": ["src/ui/fonts/noto-serif-sc-600-latin.woff2", "font/woff2"],
};

function logEvent(event, fields = {}) {
  // Event name plus timing/count fields only. Never the URL, brand,
  // question, or page/answer text.
  console.log(JSON.stringify({ event, ...fields }));
}

function securityHeaders(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    ...extra,
  };
}

function csp(nonce) {
  return `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'`;
}

function send(res, status, body, headers) {
  const payload = body == null ? "" : body;
  if (res.chengjianHead) {
    const buf = Buffer.isBuffer(payload) ? payload : Buffer.from(String(payload));
    res.writeHead(status, securityHeaders({ ...headers, "Content-Length": String(buf.length) }));
    res.end();
    return;
  }
  res.writeHead(status, securityHeaders(headers));
  res.end(payload);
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
  const data = {};
  for (const [key, value] of params.entries()) {
    if (key === "providers" || key === "engines") {
      data[key] = data[key] || [];
      data[key].push(value);
      continue;
    }
    if (data[key] == null) data[key] = value;
  }
  return data;
}

function requestHosts(req) {
  const forwarded = String(req.headers["x-forwarded-host"] || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const host = String(req.headers.host || "").trim();
  return [...forwarded, host].filter(Boolean);
}

function hostMatches(hosts, originHost) {
  const target = String(originHost || "").toLowerCase();
  return hosts.some((host) => {
    const value = host.toLowerCase();
    return value === target || value.replace(/:\d+$/, "") === target.replace(/:\d+$/, "");
  });
}

function sameOrigin(req) {
  const fetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (fetchSite === "cross-site") return false;
  const originHeader = req.headers.origin;
  if (!originHeader) return true;
  if (originHeader === "null") return fetchSite === "same-origin";
  try {
    const origin = new URL(originHeader);
    if (origin.protocol !== "http:" && origin.protocol !== "https:") return false;
    return hostMatches(requestHosts(req), origin.host);
  } catch {
    return false;
  }
}

function statusFor(error) {
  if (error === "rate-limit" || error === "budget") return 429;
  if (error === "bad-input" || error === "bad-url" || error === "blocked" || error === "origin") return 400;
  return 502;
}

function wantsToolJson(req) {
  const accept = String(req.headers.accept || "");
  const type = String(req.headers["content-type"] || "");
  if (accept.includes("application/json")) return true;
  return type.includes("application/json") && !accept.includes("text/html");
}

function htmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function toolMessage(body, lang) {
  const en = lang === "en";
  if (!body?.ok) {
    const error = body?.error || "unreachable";
    const lines = {
      origin: en ? "This submit did not come from this site." : "这次提交不是从本站页面发出的。",
      "bad-input": en ? "The form could not be used. Go back and check the fields." : "填写的内容没法用。请回到页面检查后再试。",
      "bad-url": en ? "That address cannot be checked." : "这个网址不能检查。",
      blocked: en ? "That address was refused." : "这个地址被拒绝了。",
      "rate-limit": en ? "You have used the runs for this window. Try again later." : "这段时间里的次数已用完。请稍后再试。",
      budget: en ? "Today's limit is used up." : "今天的次数已用完。",
      "too-large-request": en ? "That submission is too long." : "提交的内容太长。",
      unreachable: en ? "This page does not open right now. Check it and try again." : "这个网址暂时打不开，请检查后再试。",
      retry: en ? "This question did not get an answer. Please try again." : "这次没有问到。请再试一次。",
      disabled: en ? "This tool is turned off." : "这个工具已经关掉。",
    };
    return lines[error] || lines.unreachable;
  }
  const note = body.methodNote ? String(body.methodNote) : (en ? "Done. Nothing was stored." : "已经完成。没有保存任何内容。");
  return note;
}

const TOOL_VIEWS = {
  monitor: monitorReport,
  geo: geoReport,
  citations: citationReport,
  bots: botReport,
  prompts: promptReport,
  intent: intentReport,
  sentiment: sentimentReport,
};

function toolHtml({ lang, title, message, back, chrome = false, resultHtml = "" }) {
  const prefix = lang === "en" ? "/en" : lang === "tw" ? "/tw" : "";
  const homeHref = `${prefix}/`;
  const toolsHref = `${prefix}/tools`;
  const backHref = chrome ? homeHref : back ? `${toolsHref}${back}` : toolsHref;
  const backLabel = chrome
    ? (lang === "en" ? "Back to home" : "返回首页")
    : (lang === "en" ? "Back to the tools" : "返回工具页");
  const text = copy(lang);
  const header = chrome ? `<div class="topbar" aria-hidden="true"></div>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${homeHref}">${brandMark("brand-mark", 28)}<span class="brand-name">澄见</span><span class="brand-sub">${lang === "en" ? "Check" : "诊断"}</span></a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${htmlEscape(text.menu)}</button>
      <nav class="nav" id="site-nav" aria-label="${lang === "en" ? "Sections" : "页内"}">${siteNav(text, "home")}</nav>
      ${langSwitch(lang, { zh: "/", tw: "/tw/", en: "/en/" })}
      <a class="btn btn-primary header-check" href="${homeHref}#diagnose">${lang === "en" ? "Free check" : "免费检测"}</a>
    </div>
  </header>` : "";
  const footer = chrome ? siteFooter({ lang, text, home: homeHref, here: homeHref, sampleHref: `${prefix}/case/bank`, crawlerTool: crawlerToolEnabled() }) : "";
  const scripts = chrome ? `<script type="application/json" id="ui-strings">{}</script><script type="module" src="/assets/site.js?v=20261220c"></script>` : "";
  return `<!DOCTYPE html>
<html lang="${lang === "en" ? "en" : lang === "tw" ? "zh-Hant" : "zh-Hans"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${htmlEscape(title)}</title>
  <meta name="theme-color" content="#0d1014">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
</head>
<body>
  ${header}
  <main class="wrap section">
    <p class="kicker">澄见</p>
    <h1>${htmlEscape(title)}</h1>
    <p>${htmlEscape(message)}</p>
    ${resultHtml}
    <p><a href="${htmlEscape(backHref)}">${htmlEscape(backLabel)}</a></p>
  </main>
  ${footer}
  ${scripts}
</body>
</html>`;
}

const toolBack = {
  monitor: "#monitor",
  geo: "#geo",
  citations: "#citations",
  crawlers: "#crawlers",
  bots: "#botcheck",
  prompts: "#prompts",
  intent: "#intent",
  sentiment: "#sentiment",
};

function replyNamed(req, res, name, status, body, lang) {
  replyTool(req, res, status, body, {
    lang: lang === "en" ? "en" : lang === "tw" ? "tw" : "zh",
    title: lang === "en" ? "This submit" : "这次提交",
    back: toolBack[name] || "",
    name,
  });
}

function replyTool(req, res, status, body, { lang = "zh", title, back, name = "" }) {
  const language = lang === "en" ? "en" : lang === "tw" ? "tw" : "zh";
  if (wantsToolJson(req)) {
    jsonSend(res, status, language === "tw" ? convertValueToZhHant(body) : body);
    return;
  }
  const pageTitle = title || (language === "en" ? "This submit" : "这次提交");
  const view = TOOL_VIEWS[name];
  const resultHtml = body?.ok && view ? view(language === "tw" ? convertValueToZhHant(body) : body) : "";
  const html = toolHtml({
    lang: language,
    title: pageTitle,
    message: toolMessage(body, language),
    back,
    resultHtml,
  });
  send(res, status, language === "tw" ? convertHtmlToZhHant(html) : html, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
}

const watchStore = await openStore(process.env, root);
const watchCap = Number(process.env.WATCH_DAILY_CAP || 200);
const htmlHeaders = () => ({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
const handleAccount = createAccountRoutes({
  store: watchStore,
  send,
  readBody,
  parsePayload,
  sameOrigin,
  jsonSend,
  htmlHeaders,
  clientIp,
});
const handleWatch = createWatchRoutes({
  store: watchStore,
  send,
  readBody,
  parsePayload,
  sameOrigin,
  jsonSend,
  htmlHeaders,
  cronSecret: String(process.env.CRON_SECRET || ""),
  watchCap,
  currentUser: (req) => sessionUser(watchStore, req),
});

const server = createServer(async (req, res) => {
  if (req.method === "HEAD") {
    req.method = "GET";
    res.chengjianHead = true;
  }
  const url = new URL(req.url || "/", "http://localhost");
  const path = url.pathname;
  const tw = langOfPath(path) === "tw";
  if (tw) wrapTwResponse(res);
  try {
    // Account/watch handlers only know zh/en: hand them the bare path,
    // the wrapper above converts the HTML and keeps links under /tw.
    const barePath = tw ? (path.slice(3) || "/") : path;
    if (tw) req.url = barePath + url.search;
    if (await handleAccount(req, res, barePath)) return;
    if (await handleWatch(req, res, barePath)) return;
    if (tw) req.url = path + url.search;
    if (req.method === "GET" && path === "/health") {
      send(res, 200, "ok", { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
      return;
    }
    if (req.method === "GET" && (path.startsWith("/assets/logos/") || path.startsWith("/assets/shots/"))) {
      const folder = path.startsWith("/assets/shots/") ? "shots" : "logos";
      const name = path.slice(`/assets/${folder}/`.length);
      const ext = name.endsWith(".svg") ? "image/svg+xml" : name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "";
      const file = join(root, "src/ui", folder, name);
      if (!ext || !/^[\w.-]+$/.test(name) || !existsSync(file)) {
        send(res, 404, notFoundPage("zh"), { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        return;
      }
      send(res, 200, readFileSync(file), { "Content-Type": ext, "Cache-Control": "public, max-age=3600" });
      return;
    }
    if (req.method === "GET" && files[path]) {
      const [file, type] = files[path];
      const body = readFileSync(join(root, file));
      const cache = /\.(?:js|mjs|css)$/.test(path) ? "no-cache" : "public, max-age=3600";
      send(res, 200, body, { "Content-Type": type, "Cache-Control": cache });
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
    if (req.method === "GET" && ["/pricing", "/pricing/", "/en/pricing", "/en/pricing/", "/tw/pricing", "/tw/pricing/"].includes(path)) {
      const lang = langOfPath(path);
      const nonce = randomBytes(16).toString("base64");
      const html = renderPage({
        lang,
        nonce,
        page: "pricing",
        providers: publicProviders(process.env),
        citationProviders: publicCitationProviders(process.env),
        crawlerTool: crawlerToolEnabled(),
      });
      send(res, 200, html, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && (path === "/tw/questions" || path === "/tw/questions/")) {
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderQuestionsIndex({ nonce, crawlerTool: crawlerToolEnabled() }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && (path === "/en/questions" || path === "/en/questions/")) {
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderQuestionsIndex({ nonce, crawlerTool: crawlerToolEnabled(), lang: "en" }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && (path === "/questions" || path === "/questions/")) {
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderQuestionsIndex({ nonce, crawlerTool: crawlerToolEnabled() }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && (path === "/tw/facts" || path === "/tw/facts/")) {
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderFactsPage({ nonce, crawlerTool: crawlerToolEnabled() }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && (path === "/en/facts" || path === "/en/facts/")) {
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderFactsPage({ nonce, crawlerTool: crawlerToolEnabled(), lang: "en" }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && (path === "/facts" || path === "/facts/")) {
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderFactsPage({ nonce, crawlerTool: crawlerToolEnabled() }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && /^\/tw\/(q|compare)\/[a-z0-9-]+\/?$/.test(path)) {
      const nonce = randomBytes(16).toString("base64");
      const html = renderBuyerPage({ path: path.slice(3), nonce, crawlerTool: crawlerToolEnabled() });
      if (html) {
        send(res, 200, html, {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": csp(nonce),
          "Cache-Control": "no-cache",
        });
        return;
      }
    }
    if (req.method === "GET" && /^\/en\/(q|compare)\/[a-z0-9-]+\/?$/.test(path)) {
      const nonce = randomBytes(16).toString("base64");
      const html = renderBuyerPage({ path, nonce, crawlerTool: crawlerToolEnabled(), lang: "en" });
      if (html) {
        send(res, 200, html, {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": csp(nonce),
          "Cache-Control": "no-cache",
        });
        return;
      }
    }
    if (req.method === "GET" && /^\/(q|compare)\/[a-z0-9-]+\/?$/.test(path)) {
      const nonce = randomBytes(16).toString("base64");
      const html = renderBuyerPage({ path, nonce, crawlerTool: crawlerToolEnabled() });
      if (html) {
        send(res, 200, html, {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": csp(nonce),
          "Cache-Control": "no-cache",
        });
        return;
      }
    }
    if (req.method === "GET" && path.startsWith("/share/")) {
      const rest = path.slice("/share/".length);
      const og = rest.endsWith("/og.svg");
      const token = og ? rest.slice(0, -"/og.svg".length) : rest.replace(/\/$/, "");
      const summary = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) ? parseShareToken(token, process.env) : null;
      if (!summary) {
        send(res, 404, notFoundPage("zh"), { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        return;
      }
      if (og) {
        send(res, 200, shareOgSvg(summary), { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" });
        return;
      }
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderSharePage({ summary, token, nonce, crawlerTool: crawlerToolEnabled() }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-store",
      });
      return;
    }
    if (req.method === "GET" && renderDoc({ probe: path })) {
      const lang = langOfPath(path);
      const nonce = randomBytes(16).toString("base64");
      const html = renderDoc({ lang, nonce, path, crawlerTool: crawlerToolEnabled() });
      send(res, 200, html, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && ["/case/bank", "/case/bank/", "/en/case/bank", "/en/case/bank/", "/tw/case/bank", "/tw/case/bank/"].includes(path)) {
      const lang = langOfPath(path);
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderCaseBank({ lang, nonce }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && ["/tools", "/tools/", "/en/tools", "/en/tools/", "/tw/tools", "/tw/tools/"].includes(path)) {
      const lang = langOfPath(path);
      const nonce = randomBytes(16).toString("base64");
      const html = renderPage({
        lang,
        nonce,
        page: "tools",
        providers: publicProviders(process.env),
        citationProviders: publicCitationProviders(process.env),
        crawlerTool: crawlerToolEnabled(),
      });
      send(res, 200, html, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "GET" && ["/sample", "/sample/", "/en/sample", "/en/sample/", "/tw/sample", "/tw/sample/"].includes(path)) {
      const prefix = path.startsWith("/en") ? "/en" : path.startsWith("/tw") ? "/tw" : "";
      send(res, 302, "", { Location: `${prefix}/case/bank`, "Cache-Control": "no-store" });
      return;
    }
    if (req.method === "GET" && ["/", "/en", "/en/", "/tw", "/tw/"].includes(path)) {
      const lang = langOfPath(path);
      const sample = null;
      const nonce = randomBytes(16).toString("base64");
      const html = renderPage({
        lang,
        nonce,
        sample,
        providers: publicProviders(process.env),
        citationProviders: publicCitationProviders(process.env),
        crawlerTool: crawlerToolEnabled(),
      });
      send(res, 200, html, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-cache",
      });
      return;
    }
    if (req.method === "POST" && path === "/api/lead") {
      if (!sameOrigin(req)) { jsonSend(res, 400, { ok: false, error: "origin" }); return; }
      let payload;
      try { payload = parsePayload(req, await readBody(req)); }
      catch { jsonSend(res, 400, { ok: false, error: "bad-input" }); return; }
      const lang = payload.lang === "en" ? "en" : payload.lang === "tw" ? "tw" : "zh";
      const phone = String(payload.phone || "").trim().slice(0, 32);
      const wechat = String(payload.wechat || "").trim().slice(0, 64);
      const email = String(payload.email || "").trim().slice(0, 120);
      const valid = (phone && /^[+\d][\d\s-]{5,}$/.test(phone)) || wechat.length >= 2 || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
      if (!valid || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
        const msg = lang === "en" ? "Leave at least one contact: mobile, WeChat or email." : "手机、微信、邮箱至少填一个。";
        if (wantsToolJson(req)) jsonSend(res, 400, { ok: false, error: "bad-input", message: msg });
        else { const html = toolHtml({ lang, title: lang === "en" ? "Free checklist" : "免费领清单", message: msg, back: "", chrome: true }); send(res, 400, lang === "tw" ? convertHtmlToZhHant(html) : html, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); }
        return;
      }
      const slot = takeSlot(clientIp(req));
      if (!slot.ok) { jsonSend(res, 429, { ok: false, error: "rate-limit" }); return; }
      const lead = { id: newId(), token: newToken(), phone, wechat, email, lang, source: String(payload.source || "checklist").slice(0, 40), createdAt: new Date().toISOString() };
      await watchStore.createLead(lead);
      logEvent("lead-ok");
      const prefix = lang === "en" ? "/en" : lang === "tw" ? "/tw" : "";
      const target = `${prefix}/checklist?t=${lead.token}`;
      if (wantsToolJson(req)) jsonSend(res, 200, { ok: true, url: target });
      else send(res, 303, "", { Location: target, "Cache-Control": "no-store" });
      return;
    }
    if (req.method === "GET" && ["/checklist", "/checklist/", "/en/checklist", "/en/checklist/", "/tw/checklist", "/tw/checklist/"].includes(path)) {
      const lang = langOfPath(path);
      const lead = await watchStore.getLeadByToken(String(url.searchParams.get("t") || ""));
      if (!lead) {
        const prefix = lang === "en" ? "/en" : lang === "tw" ? "/tw" : "";
        send(res, 303, "", { Location: `${prefix}/#checklist`, "Cache-Control": "no-store" });
        return;
      }
      const nonce = randomBytes(16).toString("base64");
      send(res, 200, renderChecklistPage({ lang, nonce, token: lead.token }), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(nonce),
        "Cache-Control": "no-store",
      });
      return;
    }
    if (req.method === "GET" && ["/checklist/download", "/en/checklist/download", "/tw/checklist/download"].includes(path)) {
      const lang = langOfPath(path);
      const lead = await watchStore.getLeadByToken(String(url.searchParams.get("t") || ""));
      if (!lead) { send(res, 404, notFoundPage(lang), { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); return; }
      const body = lang === "tw" ? convertValueToZhHant(checklistText("zh")) : checklistText(lang);
      send(res, 200, body, {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="chengjian-geo-checklist-${lang}.txt"`,
        "Cache-Control": "no-store",
      });
      return;
    }
    if (req.method === "GET" && path === "/api/admin/leads") {
      const given = String(req.headers["x-admin-token"] || req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
      if (!adminTokenOk(given, process.env)) { jsonSend(res, 401, { ok: false, error: "unauthorized" }); return; }
      const leads = await watchStore.listLeads();
      jsonSend(res, 200, { ok: true, count: leads.length, leads: leads.map(({ token, ...rest }) => rest) });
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
      const normalized = normalizeInput(payload, { requireBrand: true });
      if (normalized.error) {
        logEvent("check-reject");
        respondCheck(req, res, { ok: false, error: "bad-input" }, payload.lang);
        return;
      }
      const input = normalized.value;
      // A URL that cannot even be parsed is a form error; do not
      // spend an AI sampling run on it. Fetch-level failures (DNS,
      // blocked, unreachable) still return the mention section with
      // a plain-language page error.
      let urlOk = false;
      try {
        const parsed = new URL(input.url);
        urlOk = parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        urlOk = false;
      }
      if (!urlOk) {
        logEvent("check-reject");
        respondCheck(req, res, { ok: false, error: "bad-input" }, input.lang);
        return;
      }
      const slot = takeSlot(clientIp(req));
      if (!slot.ok) {
        logEvent("check-limit");
        respondCheck(req, res, { ok: false, error: "rate-limit", retryAfterSeconds: slot.retryAfterSeconds }, input.lang);
        return;
      }
      const checkStarted = Date.now();
      const providers = enabledProviders(process.env);
      const plan = await planFreeSample({ ip: clientIp(req), providers, dailyCap: dailyCap(), store: watchStore });
      let crawlTiming = { crawlMs: 0, reportMs: 0, grabs: [] };
      // No description, audience, or typed question: infer the
      // category from the fetched page instead of asking about a
      // generic supplier. Sampling then waits only for the homepage
      // words (onHome, capped), not the whole crawl; with a
      // description it starts immediately, in parallel as before.
      const needsPageCategory = !input.description && !input.audience && !(input.questions || []).length;
      let resolveHome;
      const homeWords = needsPageCategory
        ? Promise.race([
          new Promise((resolve) => { resolveHome = resolve; }),
          new Promise((resolve) => { setTimeout(() => resolve(null), LIMITS.fetchTimeoutMs); }),
        ])
        : Promise.resolve(null);
      const diagnosePromise = diagnose(input, {
        requireBrand: true,
        onTiming: (timing) => { crawlTiming = timing; },
        onHome: (words) => { resolveHome?.(words); },
      });
      const sampleStarted = Date.now();
      const samplePromise = (async () => {
        const pageCategory = needsPageCategory
          ? inferPageCategory((await homeWords) || {}, input.brand)
          : "";
        const { question, source: questionSource } = freeSampleQuestion({ ...input, pageCategory });
        try {
          return plan.mode === "run"
            ? await runFreeSample({ brand: input.brand, question, questionSource, lang: input.lang, providers })
            : untestedMention({
              brand: input.brand,
              question,
              questionSource,
              lang: input.lang,
              reason: plan.mode,
            });
        } catch {
          return untestedMention({
            brand: input.brand,
            question,
            questionSource,
            lang: input.lang,
            reason: "error",
          });
        }
      })();
      // Page crawl and AI sampling run in parallel; total time is
      // the slower of the two, not the sum.
      let sampleMs = 0;
      const timedSample = samplePromise.then((mention) => {
        sampleMs = Date.now() - sampleStarted;
        return mention;
      });
      const [result, mention] = await Promise.all([diagnosePromise, timedSample]);
      const totalMs = Date.now() - checkStarted;
      const grabMs = {};
      for (const grab of crawlTiming.grabs || []) grabMs[grab.role] = grab.ms;
      logEvent("check-timing", {
        crawlMs: crawlTiming.crawlMs,
        reportMs: crawlTiming.reportMs,
        sampleMs,
        totalMs,
        grabs: grabMs,
        pageOk: Boolean(result.ok),
        mentionTested: mentionTestedCount(mention),
        mentionNotTested: (mention.engines || []).length - mentionTestedCount(mention),
      });
      result.mention = mention;
      if (result.ok) {
        const shareToken = makeShareToken(result, mention, process.env);
        if (shareToken) {
          result.shareUrl = `${origin()}/share/${shareToken}`;
          result.shareLabel = input.lang === "en" ? "Copy share link" : "复制分享链接";
          result.shareOpenLabel = input.lang === "en" ? "Open share page" : "打开分享页";
        }
      }
      if (result.ok) result.claimsAiMonitoring = mentionTestedCount(mention) > 0;
      logEvent(result.ok ? "check-ok" : "check-error");
      respondCheck(req, res, result, input.lang);
      return;
    }
    if (req.method === "POST" && path === "/api/monitor") {
      if (!sameOrigin(req)) {
        logEvent("monitor-reject");
        replyNamed(req, res, "monitor", 400, { ok: false, error: "origin" });
        return;
      }
      let payload;
      try {
        payload = parsePayload(req, await readBody(req));
      } catch (err) {
        logEvent("monitor-reject");
        const error = err.code === "too-large-request" ? "too-large-request" : "bad-input";
        replyNamed(req, res, "monitor", statusFor(error), { ok: false, error }, payload?.lang);
        return;
      }
      const providers = enabledProviders(process.env);
      const ready = prepareAi(payload, providers, normalizeMonitorInput);
      if (ready.status !== 200) {
        logEvent(ready.status === 400 ? "monitor-reject" : "monitor-error");
        replyNamed(req, res, "monitor", ready.status, ready.body, payload.lang);
        return;
      }
      const normalized = ready.normalized;
      if (normalized.error) {
        logEvent("monitor-reject");
        replyNamed(req, res, "monitor", 400, { ok: false, error: "bad-input" }, payload.lang);
        return;
      }
      const sentiment = payload.sentiment === true || payload.sentiment === "1" || payload.sentiment === "on";
      const calls = normalized.value.questions.length * normalized.value.providers.length + (sentiment ? 1 : 0);
      const slot = reserveMonitor({ ip: clientIp(req), tool: "monitor", calls, dailyCap: dailyCap() });
      if (!slot.ok) {
        logEvent(slot.error === "budget" ? "monitor-budget" : "monitor-limit");
        replyNamed(req, res, "monitor", 429, { ok: false, error: slot.error }, payload.lang);
        return;
      }
      try {
        const result = await runMonitor({ input: normalized.value, providers });
        if (!anyModelAnswer(result, "monitor")) {
          logEvent("monitor-error");
          replyNamed(req, res, "monitor", 502, { ok: false, error: "retry" }, payload.lang);
          return;
        }
        if (sentiment) await attachSentiment(result, normalized.value, providers);
        logEvent("monitor-ok");
        replyNamed(req, res, "monitor", 200, withLabels(normalized.value.lang, withoutUpstreamDetails(result), "monitor"), payload.lang);
      } catch {
        logEvent("monitor-error");
        replyNamed(req, res, "monitor", 502, { ok: false, error: "retry" }, payload.lang);
      }
      return;
    }
    if (req.method === "POST" && path === "/api/geo") {
      await handleAi(req, res, "geo", async (payload) => {
        const providers = enabledProviders(process.env);
        const ready = prepareAi(payload, providers, normalizeGeoInput);
        if (ready.status !== 200) return ready;
        const normalized = ready.normalized;
        const calls = normalized.value.questions.length * normalized.value.providers.length * normalized.value.repeats;
        const slot = reserveMonitor({ ip: clientIp(req), tool: "geo", calls, dailyCap: dailyCap() });
        if (!slot.ok) return { status: 429, body: { ok: false, error: slot.error } };
        const result = await runGeo({ input: normalized.value, providers });
        if (!anyModelAnswer(result, "geo")) return { status: 502, body: { ok: false, error: "retry" } };
        return { status: 200, body: withLabels(normalized.value.lang, { ...result, title: copy(normalized.value.lang).tools.geoTitle }, "geo") };
      });
      return;
    }
    if (req.method === "POST" && path === "/api/citations") {
      await handleAi(req, res, "citations", async (payload) => {
        const providers = enabledCitationProviders(process.env);
        const ready = prepareAi(payload, providers, normalizeCitationInput, { max: 3 });
        if (ready.status !== 200) return ready;
        const normalized = ready.normalized;
        const calls = normalized.value.questions.length * normalized.value.providers.length;
        const slot = reserveMonitor({ ip: clientIp(req), tool: "citations", calls, dailyCap: dailyCap() });
        if (!slot.ok) return { status: 429, body: { ok: false, error: slot.error } };
        const result = await runCitations({ input: normalized.value, providers });
        if (!anyModelAnswer(result, "citations")) return { status: 502, body: { ok: false, error: "retry" } };
        return { status: 200, body: withLabels(normalized.value.lang, { ...result, title: copy(normalized.value.lang).tools.citeTitle }, "citations") };
      });
      return;
    }
    if (req.method === "POST" && path === "/api/prompts") {
      await handleAi(req, res, "prompts", async (payload) => {
        const providers = enabledProviders(process.env);
        const ready = prepareAi(payload, providers, normalizePromptInput, { single: true });
        if (ready.status !== 200) return ready;
        const normalized = ready.normalized;
        const slot = reserveMonitor({ ip: clientIp(req), tool: "prompts", calls: 1, dailyCap: dailyCap() });
        if (!slot.ok) return { status: 429, body: { ok: false, error: slot.error } };
        const provider = providers.find((item) => item.id === normalized.value.provider);
        const result = await runPrompts({ input: normalized.value, provider });
        if (!result?.ok) return { status: 502, body: { ok: false, error: "retry" } };
        return { status: 200, body: withLabels(normalized.value.lang, { ...result, title: copy(normalized.value.lang).tools.promptTitle }, "prompts") };
      });
      return;
    }
    if (req.method === "POST" && path === "/api/intent") {
      await handleAi(req, res, "intent", async (payload) => {
        const providers = enabledProviders(process.env);
        const ready = prepareAi(payload, providers, normalizeIntentInput, { single: true });
        if (ready.status !== 200) return ready;
        const normalized = ready.normalized;
        const slot = reserveMonitor({ ip: clientIp(req), tool: "intent", calls: 1, dailyCap: dailyCap() });
        if (!slot.ok) return { status: 429, body: { ok: false, error: slot.error } };
        const provider = providers.find((item) => item.id === normalized.value.provider);
        const result = await runIntent({ input: normalized.value, provider });
        if (!result?.ok) return { status: 502, body: { ok: false, error: "retry" } };
        return { status: 200, body: withLabels(normalized.value.lang, { ...result, title: copy(normalized.value.lang).tools.intentTitle }, "intent") };
      });
      return;
    }
    if (req.method === "POST" && path === "/api/sentiment") {
      await handleAi(req, res, "sentiment", async (payload) => {
        const providers = enabledProviders(process.env);
        const ready = prepareAi(payload, providers, normalizeSentimentInput);
        if (ready.status !== 200) return ready;
        const normalized = ready.normalized;
        const calls = 3;
        const slot = reserveMonitor({ ip: clientIp(req), tool: "sentiment", calls, dailyCap: dailyCap() });
        if (!slot.ok) return { status: 429, body: { ok: false, error: slot.error } };
        const result = await runBrandSentiment({ input: normalized.value, providers });
        if (!result?.ok) return { status: 502, body: { ok: false, error: "retry" } };
        const title = copy(normalized.value.lang).features.find((item) => item.id === "sentiment").title;
        return { status: 200, body: withLabels(normalized.value.lang, { ...result, title }, "sentiment") };
      });
      return;
    }
    if (req.method === "POST" && path === "/api/crawlers") {
      if (!crawlerToolEnabled()) {
        logEvent("crawlers-disabled");
        replyNamed(req, res, "crawlers", 404, { ok: false, error: "disabled" });
        return;
      }
      await handlePlain(req, res, "crawlers", async (payload) => {
        const slot = takeSlot(clientIp(req));
        if (!slot.ok) return { status: 429, body: { ok: false, error: "rate-limit", retryAfterSeconds: slot.retryAfterSeconds } };
        const result = await probeCrawlers({ url: payload.url, lang: payload.lang === "en" ? "en" : "zh" });
        if (!result.ok) return { status: statusFor(result.error), body: result };
        const lang = payload.lang === "en" ? "en" : payload.lang === "tw" ? "tw" : "zh";
        return { status: 200, body: withLabels(lang, { ...result, title: copy(lang).tools.crawlerTitle }, "crawlers") };
      });
      return;
    }
    if (req.method === "POST" && path === "/api/bots") {
      await handlePlain(req, res, "bots", async (payload) => {
        const slot = takeSlot(clientIp(req));
        if (!slot.ok) return { status: 429, body: { ok: false, error: "rate-limit", retryAfterSeconds: slot.retryAfterSeconds } };
        const lang = payload.lang === "en" ? "en" : payload.lang === "tw" ? "tw" : "zh";
        const result = await checkBotText(payload.text, {});
        if (!result.ok) return { status: 400, body: result };
        const text = copy(lang);
        return { status: 200, body: withLabels(lang, {
          ...result,
          title: text.tools.botTitle,
          methodNote: lang === "en"
            ? "The verdict uses the published ranges kept in memory, plus reverse DNS and a forward lookup. The text you pasted is not stored."
            : "结论用的是缓存在内存里的公开 IP 段，以及反向 DNS 和正向确认。你贴的内容没有保存。",
        }, "bots") };
      });
      return;
    }
    send(res, 404, notFoundPage(langOfPath(path)), { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  } catch {
    logEvent("check-error");
    send(res, 500, "error", { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
  }
});

function notFoundPage(lang = "zh") {
  const en = lang === "en";
  return `<!DOCTYPE html>
<html lang="${en ? "en" : lang === "tw" ? "zh-Hant" : "zh-Hans"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${en ? "Page not found · Chengjian" : "没有这个页面 · 澄见"}</title>
  <meta name="theme-color" content="#0d1014">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
</head>
<body>
  <main class="wrap section">
    <p class="kicker">澄见</p>
    <h1>${en ? "This page is not here" : "没有这个页面"}</h1>
    <p><a href="${en ? "/en/" : lang === "tw" ? "/tw/" : "/"}">${en ? "Back to the English home" : "返回首页"}</a></p>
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
    const rawBody = result.ok
      ? result
      : {
        ok: false,
        error: result.error || "unreachable",
        retryAfterSeconds: result.retryAfterSeconds || 0,
        ...(result.mention ? { mention: result.mention } : {}),
      };
    const body = lang === "tw" ? convertValueToZhHant(rawBody) : rawBody;
    send(res, status, JSON.stringify(body), { ...headers, "Content-Type": "application/json; charset=utf-8" });
    return;
  }
  const nonce = randomBytes(16).toString("base64");
  const html = renderPage({
    lang: lang === "en" ? "en" : lang === "tw" ? "tw" : "zh",
    nonce,
    report: result.ok ? result : null,
    error: result.ok ? "" : (result.error || "unreachable"),
    mention: result.ok ? null : (result.mention || null),
    providers: publicProviders(process.env),
    citationProviders: publicCitationProviders(process.env),
    crawlerTool: crawlerToolEnabled(),
  });
  send(res, status, lang === "tw" ? convertHtmlToZhHant(html) : html, { ...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": csp(nonce) });
}

function prepareAi(payload, providers, normalize, options) {
  const ids = providers.map((item) => item.id);
  const gate = ids.length ? ids : ["deepseek"];
  const filled = useProviders(payload, gate.map((id) => ({ id })), options);
  const normalized = normalize(filled, gate);
  if (normalized.error) return { status: 400, body: { ok: false, error: "bad-input" } };
  if (!ids.length) return { status: 502, body: { ok: false, error: "retry" } };
  return { status: 200, normalized, providers };
}

function useProviders(payload, enabled, { single = false, max = 3 } = {}) {
  const ids = enabled.map((item) => item.id);
  if (!ids.length) return null;
  if (single) {
    const requested = String(payload.provider || "").trim();
    return { ...payload, provider: ids.includes(requested) ? requested : ids[0] };
  }
  const raw = payload.providers;
  const requested = Array.isArray(raw)
    ? raw.map((item) => String(item || "").trim()).filter(Boolean)
    : String(raw || "").split(/[\n,，]/).map((item) => item.trim()).filter(Boolean);
  const providers = (requested.length ? requested : ids).filter((id) => ids.includes(id)).slice(0, max);
  if (!providers.length) return null;
  return { ...payload, providers };
}

function anyModelAnswer(result, kind) {
  const providers = result?.providers || [];
  if (kind === "geo") return providers.some((provider) => (provider.questions || []).some((item) => item.answered > 0));
  return providers.some((provider) => (provider.questions || []).some((item) => item.ok));
}

function dailyCap() {
  const cap = Number(process.env.MONITOR_DAILY_CALLS || 5000);
  return Number.isFinite(cap) && cap > 0 ? cap : 5000;
}

function withLabels(lang, body, kind) {
  const text = copy(lang === "en" ? "en" : "zh");
  return { ...body, kind, labels: { ...text.tools, ...text.monitor } };
}

function jsonSend(res, status, body) {
  send(res, status, JSON.stringify(body), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
}

async function readPayload(req) {
  try {
    return { payload: parsePayload(req, await readBody(req)) };
  } catch (err) {
    return { error: err.code === "too-large-request" ? "too-large-request" : "bad-input" };
  }
}

// Public monitor responses must not carry the model vendor's raw error.
// Moonshot's quota error, for example, includes the organisation id and a
// partial key id. The failure is still logged server-side as chat-fail.
function withoutUpstreamDetails(result) {
  if (!result || !Array.isArray(result.providers)) return result;
  const strip = (obj) => {
    if (!obj || typeof obj !== "object") return obj;
    const { upstream, ...rest } = obj;
    return rest;
  };
  return {
    ...strip(result),
    providers: result.providers.map((provider) => ({
      ...strip(provider),
      questions: Array.isArray(provider?.questions) ? provider.questions.map(strip) : provider?.questions,
    })),
  };
}

async function handleAi(req, res, name, run) {
  if (!sameOrigin(req)) {
    logEvent(`${name}-reject`);
    replyNamed(req, res, name, 400, { ok: false, error: "origin" });
    return;
  }
  const read = await readPayload(req);
  if (read.error) {
    logEvent(`${name}-reject`);
    replyNamed(req, res, name, statusFor(read.error), { ok: false, error: read.error }, read.payload?.lang);
    return;
  }
  try {
    const outcome = await run(read.payload || {});
    logEvent(outcome.status === 200 ? `${name}-ok` : `${name}-reject`);
    replyNamed(req, res, name, outcome.status, outcome.body, read.payload?.lang || outcome.body?.lang);
  } catch {
    logEvent(`${name}-error`);
    replyNamed(req, res, name, 502, { ok: false, error: "retry" }, read.payload?.lang);
  }
}

async function handlePlain(req, res, name, run) {
  return handleAi(req, res, name, run);
}

async function attachSentiment(result, input, providers) {
  const text = copy(input.lang === "en" ? "en" : "zh");
  const excerpts = [];
  for (const provider of result.providers || []) {
    for (const question of provider.questions || []) {
      if (question.mentioned && question.excerpt) excerpts.push({ id: `${provider.id}-${excerpts.length}`, excerpt: question.excerpt, ref: question });
    }
  }
  if (!excerpts.length) {
    result.sentimentNote = text.monitor.sentimentEmpty;
    return;
  }
  const provider = providers.find((item) => item.id === input.providers[0]);
  try {
    const judged = await classifySentiment({
      excerpts,
      provider,
      lang: input.lang,
      names: [input.brand, ...(input.aliases || [])],
    });
    result.sentimentNote = judged.methodNote;
    for (const item of judged.items) {
      const row = excerpts.find((entry) => entry.id === item.id);
      if (row) row.ref.sentiment = { label: item.label, sentence: item.sentence };
    }
  } catch {
    result.sentimentNote = text.monitor.sentimentFailed;
  }
}

const port = Number(process.env.PORT || 4173);
// This bounds how long the client may take to send the request, not the
// model call. Render allows one HTTP response for up to 100 minutes, and a
// GEO run keeps at most two chat calls in flight, each aborted at 45 seconds.
server.requestTimeout = 42000;
server.timeout = 0;
server.listen(port, "0.0.0.0", () => {
  logEvent("listen");
});

process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});
