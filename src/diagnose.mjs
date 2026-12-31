import { AI_BOTS, LIMITS, USER_AGENT } from "./limits.mjs";
import { prepareUrl } from "./ssrf.mjs";
import { fetchPublic } from "./fetch-public.mjs";
import { blockedBots, isAllowed, parseRobots } from "./robots.mjs";
import { extractHtml, hasFaqHeading, hasTrustSignal, pickExtraPath, sameOrigin, STATIC_TEXT_NOTE } from "./extract.mjs";
import { detectScope } from "./scope.mjs";
import { cardFor, knownCodes, LABELS, lockedTeaser, passGroup, passLabel } from "./explain.mjs";
import { inspectSitemapXml } from "./sitemap.mjs";
import { buildBotMatrix, computeScore } from "./score.mjs";

const PRIORITY = [
  "title-missing",
  "meta-missing",
  "h1-missing",
  "http-status",
  "trust-missing",
  "audience-gap",
  "faq-gap",
  "robots-blocks",
  "jsonld-invalid",
  "canonical-invalid",
  "sitemap-invalid",
  "sitemap-unvalidated",
  "html-heavy",
  "title-long",
  "meta-long",
  "h1-multiple",
  "canonical-missing",
  "page-blocked",
  "sitemap-missing",
  "jsonld-absent",
  "llms-missing",
  "encoding-unread",
  "html-truncated",
  "robots-unread",
  "sitemap-unread",
  "sitemap-offsite",
  "llms-unread",
  "audience-unread",
  "faq-unread",
];

const DRAFTABLE = new Set([
  "title-missing",
  "meta-missing",
  "h1-missing",
  "audience-gap",
  "faq-gap",
  "trust-missing",
  "llms-missing",
  "robots-blocks",
  "sitemap-missing",
  "title-long",
  "meta-long",
]);

export function normalizeInput(raw, options = {}) {
  const lang = raw?.lang === "en" ? "en" : raw?.lang === "tw" ? "tw" : "zh";
  const url = String(raw?.url || "").trim();
  const brand = String(raw?.brand || "").replace(/\u0000/g, "").trim();
  const description = String(raw?.description || "").replace(/\u0000/g, "").trim();
  const audience = String(raw?.audience || "").replace(/\u0000/g, "").trim();
  const sourceQuestions = Array.isArray(raw?.questions)
    ? raw.questions
    : String(raw?.questions || "").split(/\r?\n/);
  if (!url || url.length > 2000) return { error: "bad-input" };
  // The free-check form requires a brand (it is what the AI mention
  // sampling looks for). Internal callers that only audit a page
  // (watch project site audit) do not pass requireBrand.
  if (brand.length > LIMITS.brandMax || (options.requireBrand && !brand)) return { error: "bad-input" };
  if (description && (description.length < LIMITS.descriptionMin || description.length > LIMITS.descriptionMax)) return { error: "bad-input" };
  if (audience && (audience.length < LIMITS.audienceMin || audience.length > LIMITS.audienceMax)) return { error: "bad-input" };
  const cleanedQuestions = sourceQuestions.map((item) => String(item || "").replace(/\s+/g, " ").trim()).filter(Boolean);
  if (cleanedQuestions.length > LIMITS.maxQuestions || cleanedQuestions.some((item) => item.length > LIMITS.questionMax)) return { error: "bad-input" };
  return { error: null, value: { url, brand, description, audience, questions: cleanedQuestions.slice(0, LIMITS.maxQuestions), lang } };
}

function emptyDoc(uncertain, missing = false) {
  return { groups: [], sitemaps: [], uncertain, missing };
}

function looksLikeHtml(contentType, body) {
  const type = String(contentType || "").toLowerCase();
  if (type.includes("html") || type.includes("xml") || type.includes("text/plain")) return true;
  if (!type && /<html|<!doctype/i.test(body || "")) return true;
  return false;
}

function loc(lang, line) {
  if (!line) return lang === "en" ? "In the fetched document" : "所读文档内";
  return lang === "en" ? `Line ${line}` : `第 ${line} 行`;
}

export async function crawlSite(rawUrl, deps = {}) {
  const fetch = deps.fetchPublic || fetchPublic;
  const prepare = deps.prepareUrl || prepareUrl;
  const started = Date.now();
  const deadline = started + LIMITS.deadlineMs;
  const pages = [];
  const timings = [];
  let fetches = 0;
  const robotsCache = new Map();
  let stoppedEarly = false;

  function timeLeft() {
    return deadline - Date.now();
  }

  let homeTarget;
  try {
    homeTarget = await prepare(rawUrl, undefined, {
      dnsTimeoutMs: Math.min(LIMITS.dnsTimeoutMs, Math.max(1, timeLeft())),
    });
  } catch (err) {
    deps.onHome?.(null);
    return { fatal: err.code || "bad-url", pages, timings, crawlMs: Date.now() - started };
  }
  timings.push({ role: "dns", ms: Date.now() - started });

  async function grab(role, url, { maxBytes, allow }) {
    // The fetch slot is reserved synchronously, before any await, so
    // parallel grabs cannot overshoot maxPages.
    if (fetches >= LIMITS.maxPages || timeLeft() < 1200) {
      stoppedEarly = true;
      return { skippedBudget: true, status: 0, body: "", bytes: 0, finalUrl: url, headers: {}, truncated: false };
    }
    fetches += 1;
    const grabStarted = Date.now();
    try {
      const res = await fetch(url, {
        maxBytes,
        timeoutMs: Math.min(LIMITS.fetchTimeoutMs, timeLeft()),
        deadline,
        allow,
      });
      timings.push({ role, ms: Date.now() - grabStarted, status: res.status || 0 });
      return res;
    } catch (err) {
      timings.push({ role, ms: Date.now() - grabStarted, status: 0 });
      return { error: err.code || "unreachable", status: 0, body: "", bytes: 0, finalUrl: url, headers: {}, truncated: false };
    }
  }

  function loadRobots(origin) {
    // Cache the promise, not just the finished doc, so parallel
    // allow() checks for one origin share a single robots fetch.
    if (robotsCache.has(origin)) return robotsCache.get(origin);
    const pending = (async () => {
      const url = `${origin}/robots.txt`;
      const res = await grab("robots", url, {
        maxBytes: LIMITS.maxRobotsBytes,
        allow: async (next) => {
          try {
            return new URL(next).pathname === "/robots.txt";
          } catch {
            return false;
          }
        },
      });
      pages.push({
        role: "robots",
        url: res.finalUrl || url,
        status: res.status || 0,
        bytes: res.bytes || 0,
      });
      let doc;
      if (res.skippedBudget || res.error || res.truncated || (res.status && res.status >= 500) || res.blockedByRobots) {
        doc = emptyDoc(true);
      } else if (res.status === 404 || res.status === 410) {
        doc = emptyDoc(false, true);
      } else if (res.status === 200) {
        doc = parseRobots(res.body || "", origin);
        doc.missing = false;
        doc.uncertain = false;
      } else {
        doc = emptyDoc(true);
      }
      doc.url = url;
      return doc;
    })();
    robotsCache.set(origin, pending);
    return pending;
  }

  async function allowPage(url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return false;
    }
    const doc = await loadRobots(parsed.origin);
    if (doc.uncertain) return false;
    return isAllowed(doc, USER_AGENT, `${parsed.pathname || "/"}${parsed.search || ""}`);
  }

  // robots.txt goes first on purpose: the homepage may only be
  // fetched once robots is known to allow it. After that, the
  // remaining pages (sitemap, llms.txt, one in-site page) are
  // fetched in parallel instead of one after another.
  const homeRobots = await loadRobots(homeTarget.origin);
  let home;
  if (homeRobots.uncertain) {
    home = { skipped: true, blockedByRobots: false, status: 0, body: "", bytes: 0, finalUrl: homeTarget.href, truncated: false, headers: {} };
  } else if (!isAllowed(homeRobots, USER_AGENT, `${homeTarget.pathname || "/"}${homeTarget.search || ""}`)) {
    home = { blockedByRobots: true, status: 0, body: "", bytes: 0, finalUrl: homeTarget.href, truncated: false, headers: {} };
  } else {
    home = await grab("home", homeTarget.href, { maxBytes: LIMITS.maxHtmlBytes, allow: allowPage });
    if (home.error && !home.status) {
      deps.onHome?.(null);
      return { fatal: home.error, pages, timings, crawlMs: Date.now() - started };
    }
  }
  // Hand the homepage's own words to the caller as soon as they are
  // in, before the sitemap/llms/extra fetches: the free-check AI
  // sampling uses them to infer a category when the user left the
  // business description blank, without serializing the whole
  // crawl ahead of sampling. Null when the page could not be read.
  let homeExtracted = null;
  if (home.status === 200 && home.body && !home.truncated && !home.encodingUnsupported && looksLikeHtml(home.contentType, home.body)) {
    try {
      homeExtracted = extractHtml(home.body, home.finalUrl || homeTarget.href);
    } catch {
      homeExtracted = null;
    }
  }
  deps.onHome?.(homeExtracted ? {
    title: homeExtracted.title || "",
    metaDescription: homeExtracted.meta?.content || "",
    h1s: (homeExtracted.h1s || []).map((item) => item.text).filter(Boolean),
  } : null);
  pages.push({
    role: "home",
    url: home.finalUrl || homeTarget.href,
    status: home.status || 0,
    bytes: home.bytes || 0,
  });

  let finalUrl = home.finalUrl || homeTarget.href;
  let finalOrigin = homeTarget.origin;
  try {
    finalOrigin = new URL(finalUrl).origin;
  } catch {
    finalUrl = homeTarget.href;
  }
  const finalRobots = await loadRobots(finalOrigin);

  async function loadSitemap() {
    const declared = (finalRobots.sitemaps || []).map((item) => item.value).filter(Boolean);
    const sameHost = declared.find((value) => {
      try {
        return sameOrigin(new URL(value, finalUrl).href, finalUrl);
      } catch {
        return false;
      }
    });
    const offsiteOnly = declared.length > 0 && !sameHost;
    if (offsiteOnly) return { skipped: true, offsite: true, status: 0, body: "", url: declared[0] };
    if (finalRobots.uncertain) return { skipped: true, status: 0, body: "", url: "", offsite: false };
    const target = sameHost ? new URL(sameHost, finalUrl).href : `${finalOrigin}/sitemap.xml`;
    if (!isAllowed(finalRobots, USER_AGENT, new URL(target).pathname || "/")) {
      return { blockedByRobots: true, status: 0, body: "", url: target };
    }
    const sitemap = await grab("sitemap", target, {
      maxBytes: LIMITS.maxRobotsBytes,
      allow: async (next) => {
        try {
          return sameOrigin(next, target) && isAllowed(finalRobots, USER_AGENT, new URL(next).pathname || "/");
        } catch {
          return false;
        }
      },
    });
    sitemap.url = sitemap.finalUrl || target;
    return sitemap;
  }

  async function loadLlms() {
    if (finalRobots.uncertain) return { skipped: true, status: 0, body: "", url: `${finalOrigin}/llms.txt` };
    if (!isAllowed(finalRobots, USER_AGENT, "/llms.txt")) {
      return { skipped: false, blockedByRobots: true, status: 0, body: "", url: `${finalOrigin}/llms.txt` };
    }
    const llms = await grab("llms", `${finalOrigin}/llms.txt`, {
      maxBytes: LIMITS.maxRobotsBytes,
      allow: async (next) => {
        try {
          return new URL(next).pathname === "/llms.txt";
        } catch {
          return false;
        }
      },
    });
    llms.url = llms.finalUrl || `${finalOrigin}/llms.txt`;
    return llms;
  }

  async function loadExtra() {
    const htmlReady = home.status === 200 && home.body && !home.truncated && !home.encodingUnsupported && looksLikeHtml(home.contentType, home.body);
    if (!htmlReady || finalRobots.uncertain) return null;
    const extracted = homeExtracted || extractHtml(home.body, finalUrl);
    const extraUrl = pickExtraPath(extracted.links, finalUrl);
    if (!extraUrl || !isAllowed(finalRobots, USER_AGENT, new URL(extraUrl).pathname || "/")) return null;
    const extra = await grab("extra", extraUrl, { maxBytes: LIMITS.maxHtmlBytes, allow: allowPage });
    extra.url = extra.finalUrl || extraUrl;
    return extra;
  }

  const [sitemap, llms, extra] = await Promise.all([loadSitemap(), loadLlms(), loadExtra()]);
  // Page entries are appended in a fixed order after the parallel
  // fetch, so the report does not depend on which page landed first.
  if (sitemap && !sitemap.skipped && !sitemap.offsite && !sitemap.blockedByRobots) {
    pages.push({ role: "sitemap", url: sitemap.url, status: sitemap.status || 0, bytes: sitemap.bytes || 0 });
  }
  if (llms && !llms.skipped && !llms.blockedByRobots) {
    pages.push({ role: "llms", url: llms.url, status: llms.status || 0, bytes: llms.bytes || 0 });
  }
  if (extra) {
    pages.push({ role: "extra", url: extra.url, status: extra.status || 0, bytes: extra.bytes || 0 });
  }

  return {
    fatal: null,
    pages,
    home,
    finalUrl,
    robots: finalRobots,
    sitemap,
    llms,
    extra,
    stoppedEarly,
    timings,
    crawlMs: Date.now() - started,
  };
}

function roleName(role, lang) {
  const names = lang === "en"
    ? { home: "Page checked", extra: "Another page on the site", robots: "Crawler rules", sitemap: "Site map", llms: "Note for AI tools" }
    : { home: "所查页面", extra: "站内另一页", robots: "抓取规则", sitemap: "网站地图", llms: "给 AI 的说明" };
  return names[role] || role;
}

function missReason(res, lang) {
  const en = lang === "en";
  if (!res) return en ? "Not requested" : "这次没有请求";
  if (res.blockedByRobots) return en ? "robots.txt does not allow this tool to fetch it" : "robots.txt 不允许本工具抓取";
  if (res.offsite) return en ? "Declared on another host, so it was not fetched" : "声明在其他主机，没有抓取";
  if (res.truncated) return en ? "Larger than this run's read cap" : "超过这次的读取上限";
  if (res.error) return en ? "The request failed" : "请求失败";
  if (res.skippedBudget) return en ? "This run hit its page or time cap" : "达到这次的页数或时间上限";
  if (res.status === 404 || res.status === 410 || res.missing) return en ? "The server said it is not there" : "服务器表示没有这个地址";
  if (res.uncertain || res.skipped) return en ? "Not fetched in this run" : "这次没有抓取";
  if (res.status) return `HTTP ${res.status}`;
  return en ? "No response" : "没有响应";
}

function takeRow(bucket, missed, kind, res, lang) {
  const url = res?.url || res?.finalUrl || "";
  const status = res?.status || 0;
  const obtained = status === 200 && !res?.blockedByRobots && !res?.error && !res?.skipped && !res?.uncertain && !res?.missing;
  const row = { role: roleName(kind, lang), url, status };
  if (obtained) bucket.push(row);
  else missed.push({ ...row, reason: missReason(res, lang) });
}

function coverageReport(crawl, lang) {
  const pages = [];
  const files = [];
  const missed = [];
  takeRow(pages, missed, "home", crawl.home || {}, lang);
  if (crawl.extra) takeRow(pages, missed, "extra", crawl.extra, lang);
  const robots = crawl.robots || {};
  takeRow(files, missed, "robots", {
    ...robots,
    status: robots.missing ? 404 : robots.uncertain ? 0 : 200,
    url: robots.url || "",
  }, lang);
  takeRow(files, missed, "sitemap", crawl.sitemap || { skipped: true }, lang);
  takeRow(files, missed, "llms", crawl.llms || { skipped: true }, lang);
  return { pages, files, missed };
}

function pushFinding(findings, code, facts) {
  findings.push({ code, facts });
}

function pushPass(passes, code, detail = "") {
  passes.push({ code, detail });
}

export function buildReport(crawl, input) {
  const lang = input.lang;
  const findings = [];
  const passes = [];
  const home = crawl.home || {};
  const page = crawl.finalUrl || input.url;
  const robots = crawl.robots || emptyDoc(true);

  if (robots.uncertain) {
    pushFinding(findings, "robots-unread", {
      page: robots.url || page,
      location: lang === "en" ? "GET /robots.txt" : "请求 /robots.txt",
      excerpt: lang === "en" ? "The file was not read, so the HTML was not fetched." : "文件没有读成，因此没有抓取正文。",
    });
  } else if (home.blockedByRobots) {
    pushFinding(findings, "page-blocked", {
      page,
      location: "robots.txt",
      excerpt: lang === "en"
        ? `User-agent: ${USER_AGENT} is not allowed to fetch this path.`
        : `不允许 User-agent: ${USER_AGENT} 抓取该路径。`,
    });
  } else if (robots.missing) {
    pushPass(passes, "robots-open");
  } else {
    let checkedPath = "/";
    try {
      const parsedPage = new URL(page);
      checkedPath = `${parsedPage.pathname || "/"}${parsedPage.search || ""}`;
    } catch {
      checkedPath = "/";
    }
    const blocked = blockedBots(robots, AI_BOTS, checkedPath);
    if (blocked.length) {
      pushFinding(findings, "robots-blocks", {
        page: robots.url || `${new URL(page).origin}/robots.txt`,
        location: blocked.map((item) => (item.line ? (lang === "en" ? `Line ${item.line}` : `第 ${item.line} 行`) : checkedPath)).join(", "),
        excerpt: blocked.map((item) => item.text).filter(Boolean).join("\n").slice(0, 500),
        blocked,
        path: checkedPath,
      });
    } else {
      pushPass(passes, "robots-open", checkedPath);
    }
  }

  const fullHtml = home.status === 200
    && !home.blockedByRobots
    && !home.skipped
    && home.body
    && !home.truncated
    && !home.encodingUnsupported
    && looksLikeHtml(home.contentType, home.body);

  if (home.encodingUnsupported) {
    pushFinding(findings, "encoding-unread", {
      page,
      location: "Content-Type",
      excerpt: String(home.contentType || "").slice(0, 120),
    });
  }

  if (home.truncated || (home.bytes && home.bytes > LIMITS.maxHtmlBytes)) {
    pushFinding(findings, "html-truncated", {
      page,
      location: lang === "en" ? "Response size" : "响应体积",
      excerpt: lang === "en" ? `Stopped at ${home.bytes} bytes.` : `在 ${home.bytes} 字节处停止。`,
    });
  } else if (fullHtml && home.bytes > LIMITS.htmlHeavyBytes) {
    pushFinding(findings, "html-heavy", {
      page,
      location: lang === "en" ? "HTML byte size" : "HTML 字节数",
      excerpt: `${home.bytes}`,
    });
  } else if (fullHtml) {
    pushPass(passes, "html-size-ok");
  }

  if (home.status && home.status !== 200) {
    pushFinding(findings, "http-status", {
      page,
      location: "HTTP",
      excerpt: String(home.status),
    });
  }

  const textNote = STATIC_TEXT_NOTE[lang] || STATIC_TEXT_NOTE.zh;
  const wantAudience = Boolean(String(input.audience || "").trim());
  const wantFaq = (input.questions || []).length > 0;
  const contentRequested = Boolean(String(input.description || "").trim() || wantAudience || wantFaq);
  let jsRendered = false;

  if (fullHtml) {
    const extracted = extractHtml(home.body, page);
    jsRendered = Boolean(extracted.jsRendered);
    const shell = (facts) => (jsRendered ? { ...facts, jsRendered: true } : facts);
    if (!extracted.title) {
      pushFinding(findings, "title-missing", shell({ page, location: "head > title", excerpt: lang === "en" ? "No title element in the static HTML." : "静态 HTML 里没有 title 元素。" }));
    } else if (extracted.title.length > 60) {
      pushFinding(findings, "title-long", {
        page,
        location: loc(lang, extracted.titleLine),
        excerpt: extracted.title.slice(0, 180),
      });
    } else {
      pushPass(passes, "title-ok", extracted.title.slice(0, 120));
    }

    if (!extracted.meta) {
      pushFinding(findings, "meta-missing", shell({ page, location: "head > meta[name=description]", excerpt: lang === "en" ? "Not found in the static HTML." : "静态 HTML 里未找到。" }));
    } else if ((extracted.meta.content || "").length > 170) {
      pushFinding(findings, "meta-long", {
        page,
        location: loc(lang, extracted.meta.line),
        excerpt: extracted.meta.content.slice(0, 180),
      });
    } else if (!extracted.meta.content.trim()) {
      pushFinding(findings, "meta-missing", shell({ page, location: loc(lang, extracted.meta.line), excerpt: lang === "en" ? "The content attribute is empty." : "content 为空。" }));
    } else {
      pushPass(passes, "meta-ok");
    }

    if (extracted.h1s.length === 0) {
      pushFinding(findings, "h1-missing", shell({ page, location: "h1", excerpt: lang === "en" ? "No h1 element in the static HTML." : "静态 HTML 里没有 h1。" }));
    } else if (extracted.h1s.length > 1) {
      pushFinding(findings, "h1-multiple", {
        page,
        location: extracted.h1s.map((item) => loc(lang, item.line)).join(", "),
        excerpt: extracted.h1s.map((item) => item.text).filter(Boolean).slice(0, 4).join(" | ").slice(0, 180),
      });
    } else {
      pushPass(passes, "h1-ok", extracted.h1s[0].text.slice(0, 120));
    }

    if (!extracted.canonical) {
      pushFinding(findings, "canonical-missing", shell({ page, location: "head > link[rel=canonical]", excerpt: lang === "en" ? "Not found in the static HTML." : "静态 HTML 里未找到。" }));
    } else {
      try {
        const resolved = new URL(extracted.canonical.href, page);
        if (resolved.protocol !== "http:" && resolved.protocol !== "https:") throw new Error("bad");
        pushPass(passes, "canonical-ok", resolved.href);
      } catch {
        pushFinding(findings, "canonical-invalid", {
          page,
          location: loc(lang, extracted.canonical.line),
          excerpt: extracted.canonical.href.slice(0, 180),
        });
      }
    }

    if (extracted.jsonldInvalid) {
      pushFinding(findings, "jsonld-invalid", {
        page,
        location: loc(lang, extracted.jsonldInvalid.line),
        excerpt: extracted.jsonldInvalid.excerpt,
      });
    } else if (extracted.jsonldTypes.length) {
      const types = extracted.jsonldTypes.slice(0, 8).join(", ");
      pushPass(passes, "jsonld-ok", lang === "en"
        ? `Parsed @type values, not checked against requirements: ${types}`
        : `解析到的 @type（未核对其要求）：${types}`);
    } else {
      pushFinding(findings, "jsonld-absent", shell({
        page,
        location: "script[type=application/ld+json]",
        excerpt: lang === "en" ? "No JSON-LD block in the static HTML." : "静态 HTML 里没有 JSON-LD。",
      }));
    }

    let extraText = "";
    let extraLinks = [];
    if (crawl.extra && crawl.extra.status === 200 && crawl.extra.body && !crawl.extra.truncated && !crawl.extra.encodingUnsupported) {
      const extraHtml = extractHtml(crawl.extra.body, crawl.extra.url || page);
      extraText = extraHtml.text || "";
      extraLinks = extraHtml.links || [];
    }
    const combinedText = `${extracted.text}\n${extraText}`;
    const thick = extracted.text.trim().length >= 80;
    if (wantAudience || wantFaq) {
      if (!thick) {
        if (wantAudience) {
          pushFinding(findings, "audience-unread", { page, location: textNote, excerpt: lang === "en" ? "Fewer than 80 characters of static text." : "静态 HTML 提取文本少于 80 个字符。" });
        }
        if (wantFaq) {
          pushFinding(findings, "faq-unread", { page, location: textNote, excerpt: lang === "en" ? "Too little static text to check." : "静态 HTML 提取文本太少，无法核对。" });
        }
      } else {
        if (wantAudience) {
          const audience = input.audience.trim();
          if (combinedText.includes(audience)) pushPass(passes, "audience-ok");
          else {
            pushFinding(findings, "audience-gap", shell({
              page,
              location: textNote,
              excerpt: audience.slice(0, 180),
            }));
          }
        }
        if (wantFaq) {
          const questions = input.questions.filter((item) => item.length >= 4);
          const questionHit = questions.some((item) => combinedText.includes(item));
          if (questionHit || hasFaqHeading(combinedText)) pushPass(passes, "faq-ok");
          else {
            pushFinding(findings, "faq-gap", shell({
              page,
              location: textNote,
              excerpt: questions.join(" / ").slice(0, 180),
            }));
          }
        }
      }
    }

    const trust = hasTrustSignal(combinedText, [...extracted.links, ...extraLinks]);
    if (trust) pushPass(passes, "trust-ok");
    else {
      pushFinding(findings, "trust-missing", shell({
        page,
        location: textNote,
        excerpt: lang === "en" ? "No about, contact, privacy, mailto, or tel cue in the static HTML." : "静态 HTML 里没有关于、联系、隐私、mailto 或 tel。",
      }));
    }
  }

  const sitemap = crawl.sitemap || {};
  if (sitemap.offsite) {
    pushFinding(findings, "sitemap-offsite", {
      page: String(sitemap.url || "").slice(0, 300),
      location: "robots.txt Sitemap",
      excerpt: lang === "en" ? "Declared on another host. Not fetched." : "声明在其他主机上，没有抓取。",
    });
  } else if (sitemap.skippedBudget || crawl.stoppedEarly && !sitemap.status && sitemap.skipped) {
    // Budget notes cover this. Do not claim the file is missing.
  } else if (sitemap.error || sitemap.truncated || (sitemap.status >= 500)) {
    pushFinding(findings, "sitemap-unread", { page: sitemap.url || page, location: "/sitemap.xml", excerpt: String(sitemap.status || sitemap.error || "") });
  } else if (sitemap.status === 200) {
    const inspected = inspectSitemapXml(sitemap.body || "");
    if (inspected.wellFormed) pushPass(passes, "sitemap-ok", inspected.root);
    else if (inspected.looseRoot) {
      pushFinding(findings, "sitemap-unvalidated", {
        page: sitemap.url || page,
        location: lang === "en" ? "Response body" : "响应正文",
        excerpt: String(sitemap.body || "").replace(/\s+/g, " ").slice(0, 120),
      });
    } else {
      pushFinding(findings, "sitemap-invalid", {
        page: sitemap.url || page,
        location: lang === "en" ? "Response body" : "响应正文",
        excerpt: String(sitemap.body || "").replace(/\s+/g, " ").slice(0, 120),
      });
    }
  } else if (!sitemap.skipped && !sitemap.blockedByRobots && (sitemap.status === 404 || sitemap.status === 410 || sitemap.status === 0)) {
    if (!crawl.stoppedEarly) {
      pushFinding(findings, "sitemap-missing", { page: sitemap.url || `${page}`, location: "/sitemap.xml", excerpt: String(sitemap.status || 404) });
    }
  } else if (sitemap.blockedByRobots) {
    pushFinding(findings, "sitemap-unread", {
      page: sitemap.url || page,
      location: "robots.txt",
      excerpt: lang === "en" ? "The sitemap path is disallowed for this tool." : "该路径不允许本工具抓取。",
    });
  }

  const llms = crawl.llms || {};
  if (llms.status === 200 && String(llms.body || "").trim()) pushPass(passes, "llms-ok");
  else if (llms.status === 404 || llms.status === 410) {
    pushFinding(findings, "llms-missing", { page: llms.url || page, location: "/llms.txt", excerpt: String(llms.status) });
  } else if (llms.error || llms.truncated || (llms.status && llms.status >= 500)) {
    pushFinding(findings, "llms-unread", { page: llms.url || page, location: "/llms.txt", excerpt: String(llms.status || llms.error || "") });
  } else if (!llms.skipped && llms.blockedByRobots) {
    pushFinding(findings, "llms-unread", { page: llms.url || page, location: "robots.txt", excerpt: lang === "en" ? "Disallowed for this tool." : "不允许本工具抓取。" });
  } else if (!llms.skipped && llms.status && llms.status !== 200) {
    pushFinding(findings, "llms-missing", { page: llms.url || page, location: "/llms.txt", excerpt: String(llms.status) });
  }

  const order = new Map(PRIORITY.map((code, index) => [code, index]));
  findings.sort((a, b) => (order.get(a.code) ?? 99) - (order.get(b.code) ?? 99));
  const score = computeScore({ findings, passes, homeStatus: home.status || 0 }, lang);
  const botMatrix = buildBotMatrix(robots, lang);

  const selected = findings.slice(0, LIMITS.maxUnlocked);
  const hidden = findings.slice(LIMITS.maxUnlocked);
  let workedCode = "";
  for (const item of selected) {
    if (!DRAFTABLE.has(item.code)) continue;
    const preview = cardFor(item.code, lang, item.facts, input, true);
    if (preview.worked) {
      workedCode = item.code;
      break;
    }
  }

  const cards = selected.map((item) => cardFor(item.code, lang, item.facts, input, item.code === workedCode));
  const labels = LABELS[lang];
  const locked = hidden.map((item) => {
    const teaser = lockedTeaser(item.code, lang);
    if (item.facts?.jsRendered) {
      teaser.severity = "unverified";
      teaser.severityLabel = labels.unverified;
    }
    return teaser;
  });
  const passCards = passes.map((item) => ({
    code: item.code,
    group: passGroup(item.code),
    label: passLabel(item.code, lang),
    detail: item.detail || "",
  }));
  const unchecked = [];
  if (!contentRequested) {
    unchecked.push({
      code: "content-not-requested",
      title: lang === "en" ? "Content check not run" : "未做内容核对",
      detail: lang === "en"
        ? "No business description, audience, or questions were submitted. This run only did the basic technical check."
        : "没有提交业务描述、目标客户或重点问题。本次只做了基础技术检查。",
    });
  } else if (!fullHtml && (wantAudience || wantFaq)) {
    unchecked.push({
      code: "content-unread",
      title: lang === "en" ? "Content check not run" : "未做内容核对",
      detail: lang === "en"
        ? "The page body was not fully read, so the phrases you typed were not compared. That is not proof they are missing."
        : "页面正文没有完整读到，所以没有核对这些原文。这不是“页面没写”。",
    });
  }

  const scope = detectScope([input.description, input.audience, ...input.questions].join("\n"), lang);
  const coverage = coverageReport(crawl, lang);

  return {
    ok: true,
    fictional: false,
    lang,
    jsRendered,
    staticTextNote: textNote,
    subject: {
      url: page,
      brand: input.brand || "",
      description: input.description,
      audience: input.audience,
      questions: input.questions,
    },
    outOfScope: scope,
    passes: passCards,
    technicalPasses: passCards.filter((item) => item.group === "technical"),
    contentPasses: passCards.filter((item) => item.group === "content"),
    unchecked,
    coverage,
    findings: cards,
    locked,
    fetched: (crawl.pages || []).map((item) => ({
      role: item.role,
      url: item.url,
      status: item.status,
      bytes: item.bytes,
    })),
    partial: Boolean(crawl.stoppedEarly),
    labels,
    score,
    botMatrix,
    claimsSearchPerformance: false,
    claimsAiMonitoring: false,
  };
}

export async function diagnose(raw, deps = {}) {
  const normalized = normalizeInput(raw, { requireBrand: Boolean(deps.requireBrand) });
  if (normalized.error) return { ok: false, error: normalized.error };
  const crawl = await crawlSite(normalized.value.url, deps);
  if (crawl.fatal) {
    deps.onTiming?.({ crawlMs: crawl.crawlMs || 0, reportMs: 0, grabs: crawl.timings || [] });
    return { ok: false, error: crawl.fatal };
  }
  const reportStarted = Date.now();
  const report = buildReport(crawl, normalized.value);
  deps.onTiming?.({
    crawlMs: crawl.crawlMs || 0,
    reportMs: Date.now() - reportStarted,
    grabs: crawl.timings || [],
  });
  return report;
}

export function assertTemplates() {
  const missing = knownCodes().filter((code) => !cardFor(code, "zh", {}, { description: "x", audience: "y", questions: ["q"], url: "https://example.com/" }, false).title);
  if (missing.length) throw new Error(`missing templates: ${missing.join(",")}`);
}
