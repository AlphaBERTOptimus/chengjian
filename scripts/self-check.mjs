import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareUrl } from "../src/ssrf.mjs";
import { blockedBots, isAllowed, parseRobots } from "../src/robots.mjs";
import { buildReport, diagnose } from "../src/diagnose.mjs";
import { detectScope } from "../src/scope.mjs";
import { fetchPublic } from "../src/fetch-public.mjs";
import { sampleModels } from "../src/sample.mjs";
import { reportView } from "../src/ui/components.mjs";
import { AI_BOTS } from "../src/limits.mjs";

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

const innocent = detectScope("我们不保证排名，只销售台灯。", "zh");
check("does not flag a disclaimer", innocent.length === 0);
const refused = detectScope("请帮我保证排名第一，并监测 ChatGPT 里有没有提到我们。这是一段足够长的描述。", "zh");
check("flags unsupported work", refused.some((item) => item.title === "当前版本不支持这类任务"));

const sample = sampleModels("zh");
const html = reportView(sample.before);
check("sample is labeled fictional", html.includes("虚构示例") && html.includes("不是客户"));
check("sample has sop card", html.includes('data-component="sop-card"'));
check("sample recheck exists", (sample.after.recheckRows || []).length >= 2);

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
check("english page", en.status === 200 && en.text.includes("Site diagnosis and action plan"));
check("json-ld types", home.text.includes("Organization") && home.text.includes("FAQPage") && home.text.includes("WebApplication"));
check("founder line", home.text.includes("Flora Huang") && home.text.includes("某国有大行 AI 产品经理，前程序员"));
check("no contact cta", !home.text.includes("预约咨询") && !home.text.includes("免费初诊"));
check("robots allows gptbot", /User-agent:\s*GPTBot\s+Allow:\s*\//.test(robotsTxt.text));
check("sitemap urls", sitemap.text.includes("https://example.com/") && sitemap.text.includes("https://example.com/en/"));
check("llms cites google", llms.text.includes("https://developers.google.com/search/docs/fundamentals/ai-optimization-guide"));
check("health", health.status === 200 && health.text === "ok");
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
}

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
