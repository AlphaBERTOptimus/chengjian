import robotsParser from "robots-parser";

/**
 * Path matching, wildcard rules, and equal user-agent group merging are
 * delegated to robots-parser (RFC 9309). This file only adapts that result
 * to the check: same-origin URL, the visitor's path, and a line of evidence.
 */

function sitemapEntries(text) {
  return String(text || "").split(/\r?\n/).flatMap((line, index) => {
    const match = line.match(/^\s*sitemap\s*:\s*(\S+)/i);
    return match ? [{ value: match[1], line: index + 1 }] : [];
  });
}

export function parseRobots(text, origin = "https://robots.local") {
  const source = String(text || "");
  let base = "https://robots.local";
  try {
    base = new URL(origin).origin;
  } catch {
    base = "https://robots.local";
  }
  const parser = robotsParser(`${base}/robots.txt`, source);
  const fromLib = parser.getSitemaps() || [];
  const scanned = sitemapEntries(source);
  const sitemaps = fromLib.map((value) => {
    const found = scanned.find((item) => item.value === value);
    return { value, line: found?.line || 0 };
  });
  return { parser, origin: base, text: source, sitemaps, uncertain: false, missing: false };
}

function absolute(robots, path) {
  const raw = String(path || "/");
  if (/^https?:\/\//i.test(raw)) return raw;
  const suffix = raw.startsWith("/") ? raw : `/${raw}`;
  return `${robots.origin}${suffix}`;
}

export function ruleFor(robots, ua, path) {
  if (!robots || robots.uncertain) return { allowed: false, uncertain: true, rule: null };
  if (!robots.parser) return { allowed: true, uncertain: false, rule: null };
  const url = absolute(robots, path);
  const allowed = robots.parser.isAllowed(url, ua);
  if (allowed === undefined) return { allowed: false, uncertain: true, rule: null };
  const line = robots.parser.getMatchingLineNumber(url, ua);
  const text = line > 0 ? String(robots.text || "").split(/\r?\n/)[line - 1]?.trim() || "" : "";
  return {
    allowed: Boolean(allowed),
    uncertain: false,
    rule: allowed ? (line > 0 ? { line, text, path: String(path || "/") } : null) : { line: line > 0 ? line : 0, text, path: String(path || "/") },
  };
}

export function isAllowed(robots, ua, path) {
  const result = ruleFor(robots, ua, path);
  return result.allowed && !result.uncertain;
}

export function blockedBots(robots, bots, path = "/") {
  if (!robots || robots.uncertain) return [];
  const hits = [];
  for (const bot of bots) {
    const result = ruleFor(robots, bot, path);
    if (!result.allowed && !result.uncertain) {
      hits.push({
        bot,
        line: result.rule?.line || 0,
        text: String(result.rule?.text || "").slice(0, 180),
        path: String(path || "/"),
      });
    }
  }
  return hits;
}
