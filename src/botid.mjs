/**
 * Match an IP to a vendor's published prefix list, then reverse DNS with a
 * forward confirmation where that vendor documents it.
 * OpenAI and Perplexity document the JSON ranges and do not document a
 * reverse-DNS name, so a prefix hit is "real" and the DNS result is still shown.
 * Google and Bing require the forward-confirmed reverse name.
 * Lists are cached in memory. Nothing the user pastes is stored.
 */

const SIX_HOURS = 6 * 60 * 60 * 1000;

export const RANGE_SOURCES = [
  { id: "gptbot", vendor: "OpenAI", name: "GPTBot", url: "https://openai.com/gptbot.json", rdns: [] },
  { id: "searchbot", vendor: "OpenAI", name: "OAI-SearchBot", url: "https://openai.com/searchbot.json", rdns: [] },
  { id: "chatgpt-user", vendor: "OpenAI", name: "ChatGPT-User", url: "https://openai.com/chatgpt-user.json", rdns: [] },
  { id: "googlebot", vendor: "Google", name: "Googlebot", url: "https://developers.google.com/static/search/apis/ipranges/googlebot.json", rdns: [".googlebot.com"] },
  { id: "google-special", vendor: "Google", name: "Google special crawlers", url: "https://developers.google.com/static/search/apis/ipranges/special-crawlers.json", rdns: [".google.com"] },
  { id: "bingbot", vendor: "Bing", name: "Bingbot", url: "https://www.bing.com/toolbox/bingbot.json", rdns: [".search.msn.com"] },
  { id: "perplexitybot", vendor: "Perplexity", name: "PerplexityBot", url: "https://www.perplexity.ai/perplexitybot.json", rdns: [] },
  { id: "perplexity-user", vendor: "Perplexity", name: "Perplexity-User", url: "https://www.perplexity.ai/perplexity-user.json", rdns: [] },
];

const rangeCache = new Map();

async function defaultDns(ip) {
  const dns = await import("node:dns/promises");
  let names = [];
  try {
    names = await dns.reverse(ip);
  } catch (err) {
    if (err?.code !== "ENOTFOUND" && err?.code !== "ENODATA" && err?.code !== "ENOTIMP") throw err;
    names = [];
  }
  const forwards = [];
  for (const name of names.slice(0, 4)) {
    const addresses = [];
    try { addresses.push(...await dns.resolve4(name)); } catch { /* no A record */ }
    try { addresses.push(...await dns.resolve6(name)); } catch { /* no AAAA record */ }
    forwards.push({ name, addresses });
  }
  return { names, forwards };
}

export function resetBotCache() {
  rangeCache.clear();
}

function ipv4ToInt(ip) {
  const parts = String(ip || "").split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n > 255) return null;
    value = value * 256 + n;
  }
  return value >>> 0;
}

function inCidr4(ip, cidr) {
  const [base, bitsRaw] = String(cidr).split("/");
  const bits = Number(bitsRaw);
  const left = ipv4ToInt(ip);
  const right = ipv4ToInt(base);
  if (left == null || right == null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  if (bits === 0) return true;
  const mask = bits === 32 ? 0xffffffff : (0xffffffff << (32 - bits)) >>> 0;
  return (left & mask) === (right & mask);
}

function expandIpv6(ip) {
  const lower = String(ip || "").toLowerCase();
  if (!lower || lower.includes(".")) return null;
  const halves = lower.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  if (halves.length === 1 && left.length !== 8) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 0) return null;
  const groups = [...left, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...right];
  if (groups.length !== 8) return null;
  const nums = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    nums.push(parseInt(group, 16));
  }
  return nums;
}

function inCidr6(ip, cidr) {
  const [base, bitsRaw] = String(cidr).split("/");
  const bits = Number(bitsRaw);
  const left = expandIpv6(ip);
  const right = expandIpv6(base);
  if (!left || !right || !Number.isInteger(bits) || bits < 0 || bits > 128) return false;
  let remain = bits;
  for (let i = 0; i < 8; i += 1) {
    const take = Math.min(16, remain);
    if (take <= 0) return true;
    const mask = take === 16 ? 0xffff : ((0xffff << (16 - take)) & 0xffff);
    if ((left[i] & mask) !== (right[i] & mask)) return false;
    remain -= take;
  }
  return true;
}

export function inPrefix(ip, cidr) {
  return String(cidr).includes(":") ? inCidr6(ip, cidr) : inCidr4(ip, cidr);
}

function hostMatches(name, suffixes) {
  const host = String(name || "").toLowerCase().replace(/\.$/, "");
  return suffixes.some((suffix) => host === suffix.slice(1) || host.endsWith(suffix));
}

const IP_RE = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b|(?:[0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{0,4}\b/g;

export function extractIps(text) {
  const lines = String(text || "").split(/\r?\n/);
  if (lines.length > 200) return { error: "bad-input", ips: [] };
  const found = [];
  for (const line of lines.slice(0, 200)) {
    const matches = line.slice(0, 500).match(IP_RE) || [];
    for (const ip of matches) {
      if (!found.includes(ip) && found.length < 20) found.push(ip);
    }
  }
  if (!found.length) return { error: "bad-input", ips: [] };
  return { error: null, ips: found };
}

async function loadPrefixes(source, fetchImpl, now) {
  const cached = rangeCache.get(source.url);
  if (cached && now - cached.at < SIX_HOURS) return cached.prefixes;
  const response = await fetchImpl(source.url, { signal: AbortSignal.timeout(8000) });
  const text = await response.text();
  if (!response.ok) throw new Error("range");
  const json = JSON.parse(text || "{}");
  const prefixes = (Array.isArray(json.prefixes) ? json.prefixes : [])
    .map((item) => item?.ipv4Prefix || item?.ipv6Prefix)
    .filter(Boolean);
  if (!prefixes.length) throw new Error("range");
  rangeCache.set(source.url, { at: now, prefixes });
  return prefixes;
}

function dnsConfirmed(dns, suffixes, ip) {
  if (!suffixes.length || !dns || dns.error) return false;
  return (dns.forwards || []).some((row) => hostMatches(row.name, suffixes) && (row.addresses || []).includes(ip));
}

export async function classifyIp(ip, { fetchImpl = fetch, dnsImpl = defaultDns, now = Date.now(), sources = RANGE_SOURCES } = {}) {
  const loaded = [];
  let failed = false;
  for (const source of sources) {
    try {
      const prefixes = await loadPrefixes(source, fetchImpl, now);
      loaded.push({ source, prefixes });
    } catch {
      failed = true;
    }
  }
  let dns = { names: [], forwards: [], error: false };
  try {
    dns = await dnsImpl(ip);
    dns.error = false;
  } catch {
    dns = { names: [], forwards: [], error: true };
  }
  const prefixHits = loaded.filter((item) => item.prefixes.some((cidr) => inPrefix(ip, cidr)));
  const dnsHits = sources.filter((source) => dnsConfirmed(dns, source.rdns, ip));
  const names = (dns.names || []).slice(0, 4);
  const base = { ip, names, listsFailed: failed };

  const confirmed = prefixHits.find((item) => item.source.rdns.length && dnsHits.some((hit) => hit.id === item.source.id));
  if (confirmed) {
    return { ...base, verdict: "real", source: confirmed.source.name, vendor: confirmed.source.vendor, reason: "prefix-and-dns" };
  }
  const listed = prefixHits.find((item) => item.source.rdns.length === 0);
  if (listed) {
    return { ...base, verdict: "real", source: listed.source.name, vendor: listed.source.vendor, reason: "prefix-only" };
  }
  const byDns = dnsHits[0];
  if (byDns && failed) {
    return { ...base, verdict: "real", source: byDns.name, vendor: byDns.vendor, reason: "dns" };
  }
  if (prefixHits.length) {
    const hit = prefixHits[0].source;
    return { ...base, verdict: "unverified", source: hit.name, vendor: hit.vendor, reason: dns.error ? "dns-failed" : "dns-mismatch" };
  }
  if (failed || dns.error) return { ...base, verdict: "unverified", source: "", vendor: "", reason: "incomplete" };
  return { ...base, verdict: "fake", source: "", vendor: "", reason: "no-match" };
}

export async function checkBotText(text, options = {}) {
  const extracted = extractIps(text);
  if (extracted.error) return { ok: false, error: "bad-input" };
  const results = [];
  for (const ip of extracted.ips) results.push(await classifyIp(ip, options));
  return { ok: true, results, stored: false };
}
