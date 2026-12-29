import http from "node:http";
import https from "node:https";
import { LIMITS, USER_AGENT } from "./limits.mjs";
import { coded, prepareUrl } from "./ssrf.mjs";

function isRedirect(status) {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
}

function defaultRequestOnce(prepared, { timeoutMs, maxBytes, userAgent }) {
  const isHttps = prepared.protocol === "https:";
  const lib = isHttps ? https : http;
  return new Promise((resolve, reject) => {
    // Hard total-duration cap. The socket `timeout` option below is
    // only an inactivity timeout, so a slow-drip response could drag
    // far past the nominal limit; this timer cannot be reset by data.
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      reject(err);
    };
    const done = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      resolve(value);
    };
    const hardTimer = setTimeout(() => {
      req.destroy();
      fail(coded("timeout"));
    }, Math.max(1, timeoutMs));
    const req = lib.request(
      {
        host: prepared.address,
        servername: prepared.hostname,
        port: Number(prepared.port),
        family: prepared.family,
        method: "GET",
        path: `${prepared.pathname || "/"}${prepared.search || ""}`,
        headers: {
          Host: prepared.host,
          "User-Agent": userAgent || USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.1",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.5",
        },
        timeout: timeoutMs,
        rejectUnauthorized: true,
      },
      (res) => {
        const status = res.statusCode || 0;
        const location = res.headers.location || "";
        const declared = Number(res.headers["content-length"] || 0);
        if (isRedirect(status) || (declared && declared > maxBytes)) {
          res.destroy();
          done({
            status,
            headers: res.headers,
            location,
            body: "",
            bytes: declared && declared > maxBytes ? declared : 0,
            truncated: Boolean(declared && declared > maxBytes),
          });
          return;
        }
        const chunks = [];
        let total = 0;
        let truncated = false;
        const finish = () => {
          const buf = Buffer.concat(chunks);
          done({
            status,
            headers: res.headers,
            location,
            body: buf.toString("utf8"),
            bytes: truncated ? Math.max(total, declared || 0) : buf.length,
            truncated,
          });
        };
        res.on("data", (chunk) => {
          total += chunk.length;
          if (total > maxBytes) {
            truncated = true;
            res.destroy();
            return;
          }
          chunks.push(chunk);
        });
        res.on("end", finish);
        res.on("close", finish);
        res.on("error", () => fail(coded("unreachable")));
      },
    );
    req.on("timeout", () => {
      req.destroy();
      fail(coded("timeout"));
    });
    req.on("error", () => fail(coded("unreachable")));
    req.end();
  });
}

/**
 * GET one public URL. Redirect hops are re-checked for SSRF.
 * `allow(url)` can refuse a hop before any socket (robots.txt).
 * `deadline` (epoch ms) or `deadlineMs` (from now) caps the total
 * duration across DNS, every redirect hop, and the body download;
 * each step is cut off when the deadline passes.
 */
export async function fetchPublic(urlString, options = {}) {
  const prepare = options.prepare || prepareUrl;
  const requestOnce = options.requestOnce || defaultRequestOnce;
  const timeoutMs = options.timeoutMs ?? LIMITS.fetchTimeoutMs;
  const maxBytes = options.maxBytes ?? LIMITS.maxHtmlBytes;
  const maxRedirects = options.maxRedirects ?? LIMITS.maxRedirects;
  const deadline = options.deadline || (options.deadlineMs ? Date.now() + options.deadlineMs : 0);
  const seen = new Set();
  let current = urlString;

  function leftMs() {
    return deadline ? deadline - Date.now() : timeoutMs;
  }

  async function withinDeadline(run) {
    const left = leftMs();
    if (left <= 0) throw coded("timeout");
    const pending = Promise.resolve().then(run);
    pending.catch(() => {});
    let timer;
    try {
      return await Promise.race([
        pending,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(coded("timeout")), left);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    if (seen.has(current)) throw coded("redirects");
    seen.add(current);
    if (options.allow && !(await withinDeadline(() => options.allow(current)))) {
      return {
        blockedByRobots: true,
        finalUrl: current,
        status: 0,
        headers: {},
        body: "",
        bytes: 0,
        truncated: false,
      };
    }
    const prepared = await withinDeadline(() => prepare(current, undefined, {
      dnsTimeoutMs: Math.min(LIMITS.dnsTimeoutMs, Math.max(1, leftMs())),
    }));
    const hopTimeoutMs = Math.min(timeoutMs, Math.max(1, leftMs()));
    const res = await withinDeadline(() => requestOnce(prepared, {
      timeoutMs: hopTimeoutMs,
      maxBytes,
      userAgent: options.userAgent || USER_AGENT,
    }));
    if (isRedirect(res.status) && res.location) {
      current = new URL(res.location, current).href;
      continue;
    }
    const type = String(res.headers?.["content-type"] || "");
    const charset = /charset\s*=\s*["']?([^;"'\s]+)/i.exec(type)?.[1]?.toLowerCase() || "";
    const encodingUnsupported = Boolean(charset && charset !== "utf-8" && charset !== "utf8");
    return {
      blockedByRobots: false,
      finalUrl: current,
      status: res.status,
      headers: res.headers || {},
      body: res.body || "",
      bytes: res.bytes || 0,
      truncated: Boolean(res.truncated),
      contentType: type,
      encodingUnsupported,
    };
  }
  throw coded("redirects");
}
