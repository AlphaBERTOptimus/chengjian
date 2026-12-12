import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareUrl } from "../src/ssrf.mjs";
import { blockedBots, isAllowed, parseRobots } from "../src/robots.mjs";
import { buildReport, diagnose, normalizeInput } from "../src/diagnose.mjs";
import { extractHtml } from "../src/extract.mjs";
import { cardFor } from "../src/explain.mjs";
import { buildSitemapXml } from "../src/sitemap.mjs";
import { detectScope } from "../src/scope.mjs";
import { fetchPublic } from "../src/fetch-public.mjs";
import { sampleModels } from "../src/sample.mjs";
import { reportView } from "../src/ui/components.mjs";
import { buildBotMatrix, computeScore } from "../src/score.mjs";
import { AI_BOTS } from "../src/limits.mjs";
import { PLATFORM_TILES, platformTilesMatchBots } from "../src/platforms.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];

function check(name, ok) {
  if (!ok) failures.push(name);
  console.log(`${ok ? "ok" : "FAIL"} ${name}`);
}

async function expectCode(url, code) {
  try {
    await prepareUrl(url);
    return false;
  } catch (err) {
    return err.code === code;
  }
}

const robots = parseRobots("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n");
check("robots blocks GPTBot", blockedBots(robots, ["GPTBot"], "/").length === 1);
check("robots allows ClaudeBot via star", isAllowed(robots, "ClaudeBot", "/"));

const passAll = ["robots-open", "sitemap-ok", "title-ok", "meta-ok", "h1-ok", "audience-ok", "faq-ok", "jsonld-ok", "trust-ok", "canonical-ok", "html-size-ok"].map((code) => ({ code }));
const perfect = computeScore({ findings: [], passes: passAll, homeStatus: 200 }, "zh");
check("all-pass score is 100", perfect.total === 100 && perfect.coverage === 100 && perfect.lowCoverage === false);
const weighed = computeScore({
  findings: [{ code: "meta-missing" }],
  passes: [{ code: "title-ok" }],
  homeStatus: 200,
}, "zh");
check("meta miss with title and http is 68", weighed.total === 68 && weighed.coverage === 25);
const unreadScore = computeScore({
  findings: [{ code: "robots-unread" }, { code: "sitemap-unread" }, { code: "llms-missing" }],
  passes: [],
  homeStatus: 0,
}, "zh");
check("unreadable evidence is not scored", unreadScore.total === null && unreadScore.lowCoverage === true);
const rootMatrix = buildBotMatrix("User-agent: GPTBot\nDisallow: /\n", "zh");
const gptBot = rootMatrix.bots.find((item) => item.name === "GPTBot");
const claudeBot = rootMatrix.bots.find((item) => item.name === "ClaudeBot");
check("root robots blocks GPTBot and allows ClaudeBot", gptBot?.state === "blocked" && claudeBot?.state === "allowed");
check("bot matrix stays on the known list", rootMatrix.bots.length === AI_BOTS.length && rootMatrix.bots.every((item, index) => item.name === AI_BOTS[index]));
check("platform tiles cover AI_BOTS exactly", platformTilesMatchBots());
check("doubao tile is only Bytespider", PLATFORM_TILES.some((tile) => tile.name.zh === "豆包" && tile.tokens.length === 1 && tile.tokens[0] === "Bytespider"));

check("blocks loopback", await expectCode("http://127.0.0.1/", "blocked"));
check("blocks metadata", await expectCode("http://169.254.169.254/", "blocked"));
check("blocks private", await expectCode("http://10.1.2.3/", "blocked"));
check("blocks ipv6 loopback", await expectCode("http://[::1]/", "blocked"));
check("blocks file scheme", await expectCode("file:///etc/passwd", "bad-url"));
check("blocks odd port", await expectCode("http://example.com:8080/", "bad-url"));
check("blocks token query", await expectCode("https://example.com/?token=abc", "bad-url"));
check("blocks decimal ip", await expectCode("http://2130706433/", "blocked"));

const hits = [];
const probe = createServer((req, res) => {
  hits.push(req.url || "");
  res.end("no");
});
await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
const probePort = probe.address().port;
const local = await diagnose({
  url: `http://127.0.0.1:${probePort}/secret`,
  description: "这是安全测试用的业务描述，不是客户。",
  audience: "安全测试",
  questions: ["不应访问本机"],
  lang: "zh",
});
check("local port is not fetched", local.ok === false && hits.length === 0);
probe.close();

let calls = 0;
let redirected = false;
try {
  await fetchPublic("https://example.com/start", {
    prepare: async (value) => {
      const url = new URL(value);
      if (url.hostname === "127.0.0.1") {
        const error = new Error("blocked");
        error.code = "blocked";
        throw error;
      }
      return {
        href: value,
        protocol: "https:",
        hostname: "example.com",
        host: "example.com",
        pathname: url.pathname,
        search: "",
        port: "443",
        address: "93.184.216.34",
        family: 4,
        origin: "https://example.com",
      };
    },
    requestOnce: async () => {
      calls += 1;
      return { status: 302, location: "http://127.0.0.1/secret", headers: { location: "http://127.0.0.1/secret" }, body: "", bytes: 0, truncated: false };
    },
    allow: async () => true,
  });
} catch (err) {
  redirected = err.code === "blocked";
}
check("redirect to loopback is blocked", redirected && calls === 1);

const fixture = `<!doctype html><html><head><title>Example Domain</title></head><body><h1>Example Domain</h1><p>This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission.</p></body></html>`;
const report = buildReport({
  fatal: null,
  pages: [],
  finalUrl: "https://example.com/",
  stoppedEarly: false,
  home: { status: 200, body: fixture, bytes: fixture.length, truncated: false, finalUrl: "https://example.com/", contentType: "text/html; charset=utf-8" },
  robots: { groups: [], sitemaps: [], uncertain: false, missing: true, url: "https://example.com/robots.txt" },
  sitemap: { status: 404, body: "", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
  extra: null,
}, {
  url: "https://example.com/",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
});
const codes = report.findings.map((item) => item.code);
check("fixture ok", report.ok === true);
check("fixture meta missing unlocked", codes.includes("meta-missing"));
check("fixture unlock cap", report.findings.length <= 3);
check("fixture locks the rest", report.locked.length >= 1);
check("locked cards have no excerpt", report.locked.every((item) => !item.evidenceExcerpt && !item.draft));
check("one worked draft", report.findings.filter((item) => item.worked).length === 1);
check("draft uses supplied facts", report.findings.some((item) => item.draft.includes("可调光办公台灯")));
check("draft does not invent a phone", !JSON.stringify(report).includes("400-800"));
check("no raw html echo", !JSON.stringify(report).includes("<html"));
check("no search claim", report.claimsSearchPerformance === false && report.claimsAiMonitoring === false);
check("fixture report has a numeric score", typeof report.score?.total === "number" && report.score.total >= 0 && report.score.total <= 100 && report.botMatrix?.bots?.length === AI_BOTS.length);

const innocent = detectScope("我们不保证排名，只销售台灯。", "zh");
check("does not flag a disclaimer", innocent.length === 0);
const refused = detectScope("请帮我保证排名第一，并监测 ChatGPT 里有没有提到我们。这是一段足够长的描述。", "zh");
check("flags unsupported work", refused.some((item) => item.title === "当前版本不支持这类任务"));

const sample = sampleModels("zh");
const html = reportView(sample.before);
check("sample is labeled fictional", html.includes("虚构示例") && html.includes("不是客户"));
check("sample includes an unverified item", html.includes("待验证"));
check("sample leads with scope", html.includes("本次检查完成") && html.includes("优先处理") && html.includes('data-component="finding-board"') && html.includes("没有取得") && html.includes("取得的内容页"));
check("sample has sop card", html.includes('data-component="sop-card"'));
check("sample recheck exists", (sample.after.recheckRows || []).length >= 2);
const scoreHtml = html.slice(html.indexOf('data-component="score"'), html.indexOf('data-component="task-progress"'));
const matrixHtml = html.slice(html.indexOf('data-component="bot-matrix"'), html.indexOf('data-component="finding-board"'));
check("sample score ring renders", scoreHtml.includes('data-component="score"') && scoreHtml.includes("ring-fill") && !scoreHtml.includes("style="));
check("sample bot matrix renders", matrixHtml.includes("GPTBot") && matrixHtml.includes("已禁止") && matrixHtml.includes("未禁止") && !matrixHtml.includes("style="));
check("sample after keeps the previous score", sample.after.score.previous?.total === sample.before.score.total && typeof sample.before.score.total === "number");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, out);
    else if (/\.(mjs|js|css|md|svg|yml|yaml|txt|json)$/.test(name)) out.push(path);
  }
  return out;
}
const banned = new RegExp(
  [0x5de5, 0x5546, 0x94f6, 0x884c].map((code) => String.fromCharCode(code)).join("")
    + "|"
    + ["I", "C", "B", "C"].join("")
    + "|"
    + [0x5de5, 0x5c0f, 0x8d22].map((code) => String.fromCharCode(code)).join(""),
  "i",
);
const hitsBanned = walk(root).filter((path) => path !== fileURLToPath(import.meta.url) && banned.test(readFileSync(path, "utf8")));
check("banned words absent", hitsBanned.length === 0);
if (hitsBanned.length) console.log(hitsBanned.join("\n"));

const commented = `<!doctype html><html><head><title>Real title</title></head><body>
<!-- <h1>Comment heading</h1> -->
<script>var x = "<h1>Script heading</h1>";</script>
<p>${"办公台灯说明文字".repeat(12)} <a href="/about">关于我们</a></p>
</body></html>`;
const commentedExtract = extractHtml(commented, "https://example.com/page");
check("ignores h1 in comments and scripts", commentedExtract.h1s.length === 0 && !commentedExtract.text.includes("Comment heading") && !commentedExtract.text.includes("Script heading"));
check("reads a real h1 element", extractHtml(commented.replace("</body>", "<h1>正文标题</h1></body>"), "https://example.com/page").h1s.some((item) => item.text === "正文标题"));

const shellHtml = `<!doctype html><html><head><title>App</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>`;
const shellReport = buildReport({
  pages: [],
  finalUrl: "https://example.com/",
  home: { status: 200, body: shellHtml, bytes: shellHtml.length, truncated: false, contentType: "text/html; charset=utf-8" },
  robots: { uncertain: false, missing: true, sitemaps: [] },
  sitemap: { status: 404, body: "", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
}, {
  url: "https://example.com/",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
});
const shellCards = [...shellReport.findings, ...shellReport.locked];
const shellH1 = shellCards.find((item) => item.code === "h1-missing");
const shellTrust = shellCards.find((item) => item.code === "trust-missing");
check("js shell does not verify a missing h1", shellH1?.severity === "unverified" && (shellH1.why || "").includes("本次未执行脚本"));
check("js shell does not verify a missing trust cue", shellTrust?.severity === "unverified");
const shellH1Score = shellReport.score.dimensions.flatMap((dim) => dim.checks).find((item) => item.id === "h1");
check("js shell h1 is left out of the score", shellH1Score?.state === "unknown");

const mergedRobots = parseRobots("User-agent: GPTBot\nDisallow: /secret\n\nUser-agent: GPTBot\n\nDisallow: /hidden\n", "https://example.com");
check("robots merges equal groups across blank lines", !isAllowed(mergedRobots, "GPTBot", "/secret") && !isAllowed(mergedRobots, "GPTBot", "/hidden") && isAllowed(mergedRobots, "GPTBot", "/public"));
const wildRobots = parseRobots("User-agent: *\nDisallow: /*.pdf$\n", "https://example.com");
check("robots honors star and end anchor", !isAllowed(wildRobots, "ClaudeBot", "/a.pdf") && isAllowed(wildRobots, "ClaudeBot", "/a.pdf.bak"));
const encodedRobots = parseRobots("User-agent: *\nDisallow: /docs/%E4%B8%AD\n", "https://example.com");
check("robots matches an encoded path", !isAllowed(encodedRobots, "GPTBot", "/docs/%E4%B8%AD") && !isAllowed(encodedRobots, "GPTBot", "/docs/中"));

const deepRobots = parseRobots("User-agent: GPTBot\nDisallow: /blog\n\nUser-agent: *\nAllow: /\n", "https://example.com");
const deepReport = buildReport({
  pages: [],
  finalUrl: "https://example.com/blog/post",
  home: {
    status: 200,
    body: `<!doctype html><html><head><title>Blog</title><meta name="description" content="短说明"></head><body><h1>Blog</h1><p>${"自测输入：小型办公室行政。自测：办公台灯怎么选。".repeat(4)}</p><a href="/about">about</a></body></html>`,
    bytes: 800,
    truncated: false,
    contentType: "text/html",
    finalUrl: "https://example.com/blog/post",
  },
  robots: { ...deepRobots, url: "https://example.com/robots.txt", missing: false, uncertain: false },
  sitemap: { skipped: true },
  llms: { skipped: true },
}, {
  url: "https://example.com/blog/post",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
});
const deepBlock = deepReport.findings.find((item) => item.code === "robots-blocks");
check("robots judges the submitted path", Boolean(deepBlock) && deepBlock.evidenceLocation.includes("blog") === false && (deepBlock.evidenceExcerpt.includes("/blog") || deepBlock.why.includes("该路径")));
check("robots does not call a deep page the homepage", !deepBlock.title.includes("首页") && !deepBlock.why.includes("首页"));

const h1Draft = cardFor("h1-missing", "zh", { page: "https://example.com/", location: "h1", excerpt: "没有 h1" }, {
  url: "https://example.com/",
  description: "销售可调光办公台灯",
  audience: "行政",
  questions: ["怎么选"],
}, true);
check("h1 draft does not say title", h1Draft.draft.includes("h1") && !h1Draft.draft.includes("用作 title"));
const longDescription = "可调光办公台灯".repeat(40);
const longDraft = cardFor("title-missing", "zh", { page: "https://example.com/" }, {
  url: "https://example.com/",
  description: longDescription,
  audience: "",
  questions: [],
}, true);
check("draft keeps the full input", longDraft.draft.includes(longDescription) && !longDraft.draft.includes("…") && longDraft.draft.includes("请先编辑"));

const sitemapDraft = buildSitemapXml("https://example.com/a?b=1&c=2");
check("sitemap draft escapes ampersand", sitemapDraft.ok === true && sitemapDraft.xml.includes("&amp;") && !sitemapDraft.xml.includes("&c="));
const longSitemap = buildSitemapXml(`https://example.com/${"a".repeat(2100)}`);
check("sitemap draft refuses an overlong url", longSitemap.ok === false && longSitemap.reason === "too-long" && !longSitemap.xml);

const urlOnly = normalizeInput({ url: "https://example.com/docs", lang: "zh" });
const basicReport = buildReport({
  pages: [],
  finalUrl: "https://example.com/docs",
  home: { status: 200, body: fixture, bytes: fixture.length, truncated: false, contentType: "text/html" },
  robots: { uncertain: false, missing: true, sitemaps: [] },
  sitemap: { status: 404, body: "", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
}, urlOnly.value);
check("url only is accepted", urlOnly.error === null);
check("url only skips content findings", basicReport.ok && !basicReport.findings.some((item) => item.code === "audience-gap" || item.code === "faq-gap"));
check("url only records the skipped content step", basicReport.unchecked.some((item) => item.code === "content-not-requested"));

const layeredHtml = `<!doctype html><html><head><title>Example</title><link rel="canonical" href="https://example.com/"><script type="application/ld+json">{"@type":"Thing"}</script></head><body><h1>Example</h1><p>${"word ".repeat(40)}</p><a href="/about">about</a></body></html>`;
const layered = buildReport({
  pages: [],
  finalUrl: "https://example.com/",
  home: { status: 200, body: layeredHtml, bytes: layeredHtml.length, truncated: false, contentType: "text/html" },
  robots: { uncertain: false, missing: true, sitemaps: [] },
  sitemap: { status: 200, body: "<urlset><url><loc>https://example.com/</loc></url>", url: "https://example.com/sitemap.xml" },
  llms: { status: 404, body: "", url: "https://example.com/llms.txt" },
}, {
  url: "https://example.com/",
  description: "",
  audience: "",
  questions: [],
  lang: "zh",
});
check("canonical pass is syntax only", layered.technicalPasses.some((item) => item.code === "canonical-ok" && item.label.includes("这次没查")));
check("json-ld pass is syntax only", layered.technicalPasses.some((item) => item.code === "jsonld-ok" && item.label.includes("这次没核")));
check("broken sitemap is not a green pass", layered.findings.some((item) => item.code === "sitemap-unvalidated") && !layered.passes.some((item) => item.code === "sitemap-ok"));

const store = {
  "/": `<!doctype html><html><head><title>Lamp</title></head><body><!-- <h1>假标题</h1> --><script>var h = "<h1>假标题</h1>";</script><div id="root"></div><script src="/app.js"></script></body></html>`,
  "/robots.txt": "User-agent: GPTBot\nDisallow: /secret\n\nUser-agent: GPTBot\nDisallow: /hidden\n\nUser-agent: *\nAllow: /\n",
  "/sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://fixture.example/a?x=1&amp;y=2</loc></url>\n</urlset>\n`,
  "/llms.txt": "notes",
};
const fixtureDeps = {
  prepareUrl: async (value) => {
    const url = new URL(value);
    return {
      href: url.href,
      protocol: url.protocol,
      hostname: url.hostname,
      host: url.host,
      pathname: url.pathname || "/",
      search: url.search || "",
      port: url.protocol === "https:" ? "443" : "80",
      address: "93.184.216.34",
      family: 4,
      origin: url.origin,
    };
  },
  fetchPublic: async (url) => {
    const path = new URL(url).pathname || "/";
    const body = store[path];
    if (body == null) return { status: 404, body: "", bytes: 0, finalUrl: url, headers: {}, truncated: false, contentType: "text/plain" };
    const type = path.endsWith(".xml") ? "application/xml" : path.endsWith(".txt") ? "text/plain" : "text/html; charset=utf-8";
    return { status: 200, body, bytes: Buffer.byteLength(body), finalUrl: url, headers: { "content-type": type }, truncated: false, contentType: type };
  },
};
const fixtureInput = {
  url: "https://fixture.example/",
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
};
const fetchedOnce = await diagnose(fixtureInput, fixtureDeps);
check("controlled fetch sees the js shell", fetchedOnce.ok === true && fetchedOnce.findings.some((item) => item.code === "h1-missing" && item.severity === "unverified"));
check("controlled fetch reads the sitemap", fetchedOnce.passes.some((item) => item.code === "sitemap-ok"));
store["/"] = `<!doctype html><html><head><title>Lamp</title><meta name="description" content="自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。"></head><body><h1>办公台灯</h1><p>${"自测输入：小型办公室行政。".repeat(6)}</p><a href="/about">关于我们</a></body></html>`;
const fetchedAgain = await diagnose(fixtureInput, fixtureDeps);
check("controlled recheck sees the edit", fetchedAgain.ok === true && fetchedAgain.passes.some((item) => item.code === "h1-ok") && !fetchedAgain.findings.some((item) => item.code === "h1-missing"));
check("controlled robots still block the other path", !isAllowed(parseRobots(store["/robots.txt"], "https://fixture.example"), "GPTBot", "/hidden"));

const port = 41731;
const child = spawn(process.execPath, ["src/server.mjs"], {
  cwd: root,
  env: { ...process.env, PORT: String(port), SITE_URL: "https://example.com" },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stdout.on("data", (chunk) => { logs += chunk; });
child.stderr.on("data", (chunk) => { logs += chunk; });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("server did not start")), 8000);
  const wait = () => {
    if (logs.includes("listen")) {
      clearTimeout(timer);
      resolve();
      return;
    }
    setTimeout(wait, 50);
  };
  wait();
});

async function get(path) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`);
  return { status: response.status, text: await response.text(), type: response.headers.get("content-type") || "" };
}

async function postCheck(body) {
  const response = await fetch(`http://127.0.0.1:${port}/api/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, json: await response.json() };
}

const home = await get("/");
const en = await get("/en/");
const robotsTxt = await get("/robots.txt");
const sitemap = await get("/sitemap.xml");
const llms = await get("/llms.txt");
const health = await get("/health");
check("home 200", home.status === 200 && home.text.includes("网站诊断与行动计划"));
check("home asks for a url first", home.text.includes("看清网站问题，把修改落到页面。") && home.text.includes("开始基础检查") && home.text.includes("只检查公开页面，不查询AI回答，不承诺排名。"));
check("english page", en.status === 200 && en.text.includes("Site diagnosis and action plan"));
check("json-ld types", home.text.includes("Organization") && home.text.includes("FAQPage") && home.text.includes("WebApplication"));
check("no founder bio", !home.text.includes("Flora Huang") && !home.text.includes("谁做的这个工具") && !home.text.includes("个人项目") && !en.text.includes("Flora Huang") && !en.text.includes("Who made this"));
check("no contact cta", !home.text.includes("预约咨询") && !home.text.includes("免费初诊"));
check("robots allows gptbot", /User-agent:\s*GPTBot\s+Allow:\s*\//.test(robotsTxt.text));
check("sitemap urls", sitemap.text.includes("https://example.com/") && sitemap.text.includes("https://example.com/en/"));
check("llms cites google", llms.text.includes("https://developers.google.com/search/docs/fundamentals/ai-optimization-guide"));
check("health", health.status === 200 && health.text === "ok");
const missingPage = await get("/no-such-page");
const favicon = await get("/favicon.ico");
const headingText = [en.text.match(/<title>(.*?)<\/title>/)?.[1] || "", ...[...en.text.matchAll(/<h[1-3][^>]*>(.*?)<\/h[1-3]>/gs)].map((item) => item[1].replace(/<[^>]+>/g, ""))];
check("404 links home", missingPage.status === 404 && missingPage.text.includes('href="/"') && missingPage.text.includes("返回首页"));
check("favicon is served", favicon.status === 200 && favicon.type.includes("icon") && favicon.text.length > 20);
const mark = await get("/favicon.svg");
check("favicon svg is served", mark.status === 200 && mark.type.includes("svg") && mark.text.includes("M16 8A8 8 0 1 1 8.5 18.7"));
check("header uses the svg mark", home.text.includes('class="brand-mark" src="/favicon.svg"'));
const logo = await get("/assets/logos/openai.svg");
check("brand logo is served locally", logo.status === 200 && logo.type.includes("svg") && logo.text.includes("<svg"));
check("scope mentions the readiness score", home.text.includes("不是排名预测") && en.text.includes("not a ranking prediction"));
check("english headings are not chinese", headingText.every((item) => !/[\u4e00-\u9fff]/.test(item)));
check("footer keeps links and privacy", home.text.includes("中文首页") && home.text.includes("不保存你提交的网址") && home.text.includes("网站地图"));
check("scope is plain language", home.text.includes("网页标题和简介写清楚没有") && home.text.includes("网站地图是否完整") && !home.text.includes("JSON-LD 的 JSON"));
const canAt = home.text.indexOf('id="can-do"');
const limitAt = home.text.indexOf('id="honesty"');
check("can-do section before limits", canAt > 0 && limitAt > canAt && home.text.includes("能做什么") && home.text.includes("这次诊断不能说明什么"));
check("english can-do before limits", en.text.indexOf('id="can-do"') > 0 && en.text.indexOf('id="can-do"') < en.text.indexOf('id="honesty"') && en.text.includes("What this check can do") && en.text.includes("What this check cannot say"));
function cardHtml(html, id) {
  const marker = `data-feature="${id}"`;
  const at = html.indexOf(marker);
  const open = html.lastIndexOf("<li", at);
  const close = html.indexOf("</li>", at);
  return at > 0 ? html.slice(open, close) : "";
}
const wallStart = home.text.indexOf('data-component="platform-wall"');
const wall = home.text.slice(wallStart, home.text.indexOf('id="result"'));
check(
  "hero crawler wall uses local logos",
  wallStart > 0
    && wall.includes('src="/assets/logos/openai.svg"')
    && wall.includes('src="/assets/logos/doubao.png"')
    && wall.includes("豆包")
    && wall.includes("Bytespider")
    && wall.includes("不是向这些产品提问")
    && wall.includes("名称和商标归各自所有者")
    && wall.includes("Kimi、DeepSeek、文心一言、通义千问")
    && !/src="https?:/.test(wall)
    && !wall.includes("style="),
);
check("english wall denies affiliation", en.text.includes("does not query these products") && en.text.includes("Names and marks belong to their owners") && en.text.includes("Doubao") && en.text.includes("Bytespider"));
const crawlerCard = cardHtml(home.text, "crawlers");
const rankCard = cardHtml(home.text, "rank");
const promptCard = cardHtml(home.text, "prompts");
check("crawler card starts the check", crawlerCard.includes('href="#diagnose"') && crawlerCard.includes("立即体验") && !crawlerCard.includes("feature-card--planned"));
check("rank card stays planned", rankCard.includes("feature-card--planned") && rankCard.includes("计划中") && !rankCard.includes("立即体验") && !rankCard.includes("href="));
check("prompt mining stays planned", promptCard.includes("feature-card--planned") && promptCard.includes("不会根据描述生成提问词"));
check("english planned card has no trial link", cardHtml(en.text, "rank").includes(">Planned<") && !cardHtml(en.text, "rank").includes("href="));
check("server log has no url", !/example\.com|developers\.google/.test(logs));

const input = {
  description: "自测输入：销售可调光办公台灯，仅此一句，不是该网站的官方介绍。",
  audience: "自测输入：小型办公室行政",
  questions: ["自测：办公台灯怎么选"],
  lang: "zh",
};

for (const target of ["https://example.com/", "https://developers.google.com/search/docs/fundamentals/ai-optimization-guide"]) {
  const live = await postCheck({ ...input, url: target });
  const names = (live.json.findings || []).map((item) => item.code);
  const locked = live.json.locked || [];
  console.log(`live ${live.status} ok=${live.json.ok} open=${names.join(",") || "-"} locked=${locked.length} passes=${(live.json.passes || []).length}`);
  check(`live ${target} responds`, live.json.ok === true);
  check(`live ${target} shape`, Array.isArray(live.json.findings) && Array.isArray(live.json.passes));
  check(`live ${target} cap`, (live.json.findings || []).length <= 3);
  check(`live ${target} no html leak`, !JSON.stringify(live.json).includes("<html"));
  check(`live ${target} no ai monitoring claim`, live.json.claimsAiMonitoring === false);
  check(`live ${target} score`, typeof live.json.score?.total === "number" && live.json.score.total >= 0 && live.json.score.total <= 100);
}

const bare = await postCheck({ url: "https://example.com/", lang: "zh" });
check(
  "api accepts a url without content fields",
  bare.json.ok === true
    && !(bare.json.findings || []).concat(bare.json.locked || []).some((item) => item.code === "audience-gap" || item.code === "faq-gap")
    && (bare.json.unchecked || []).some((item) => item.code === "content-not-requested"),
);

if (/https?:\/\/\S+/.test(logs)) {
  failures.push("log contained a url");
  console.log("FAIL log contained a url");
}

child.kill("SIGTERM");
await new Promise((resolve) => child.on("exit", resolve));

if (failures.length) {
  console.log(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nall checks passed");
