import { lookup } from "node:dns/promises";
import net from "node:net";
import { LIMITS } from "./limits.mjs";

const BLOCKED_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.google",
]);

const SECRET_QUERY = /token|key|secret|password|passwd|auth|signature|sig|credential/i;

export function coded(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

function ipv4Private(ip) {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && parts[2] === 100) return true;
  if (a === 203 && b === 0 && parts[2] === 113) return true;
  if (a >= 224) return true;
  return false;
}

function expandIpv6(ip) {
  let text = String(ip || "").toLowerCase().split("%")[0];
  const embedded = text.match(/^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (embedded) {
    const parts = embedded[2].split(".").map((part) => Number(part));
    if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
    const hi = (parts[0] << 8) | parts[1];
    const lo = (parts[2] << 8) | parts[3];
    text = `${embedded[1]}${hi.toString(16)}:${lo.toString(16)}`;
  }
  const halves = text.split("::");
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

function groupsToIpv4(hi, lo) {
  return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
}

export function isPrivateIp(ip) {
  if (net.isIP(ip) === 4) return ipv4Private(ip);
  const groups = expandIpv6(ip);
  if (!groups) return true;
  if (groups.every((part) => part === 0)) return true;
  if (groups.slice(0, 7).every((part) => part === 0) && groups[7] === 1) return true;
  if (groups[0] === 0x2001 && groups[1] === 0) return true;
  if (groups[0] === 0x2002) return ipv4Private(groupsToIpv4(groups[1], groups[2]));
  if (groups[0] === 0x0064 && groups[1] === 0xff9b && groups.slice(2, 6).every((part) => part === 0)) {
    return ipv4Private(groupsToIpv4(groups[6], groups[7]));
  }
  if (groups.slice(0, 5).every((part) => part === 0) && groups[5] === 0xffff) {
    return ipv4Private(groupsToIpv4(groups[6], groups[7]));
  }
  if (groups.slice(0, 6).every((part) => part === 0)) return ipv4Private(groupsToIpv4(groups[6], groups[7]));
  if ((groups[0] & 0xfe00) === 0xfc00) return true;
  if ((groups[0] & 0xffc0) === 0xfe80) return true;
  if ((groups[0] & 0xff00) === 0xff00) return true;
  return false;
}

function hostnameBlocked(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host || BLOCKED_HOSTS.has(host)) return true;
  if (host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (host.endsWith(".lan") || host.endsWith(".home.arpa") || host.endsWith(".localdomain")) return true;
  if (/^\d+$/.test(host) || /^0x[0-9a-f.]+$/i.test(host)) return true;
  if (host.includes("%")) return true;
  return false;
}

/**
 * Validate a public http(s) URL and pin one resolved address.
 * Throws coded errors and does not open a socket.
 */
export async function prepareUrl(input, lookupImpl = lookup, options = {}) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw coded("bad-url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw coded("bad-url");
  if (url.username || url.password) throw coded("bad-url");
  const expectedPort = url.protocol === "https:" ? "443" : "80";
  if (url.port && url.port !== expectedPort) throw coded("bad-url");
  let hostname = url.hostname.replace(/\.$/, "").toLowerCase();
  if (hostname.startsWith("[") && hostname.endsWith("]")) hostname = hostname.slice(1, -1);
  if (!hostname || hostnameBlocked(hostname)) throw coded("blocked");
  for (const key of url.searchParams.keys()) {
    if (SECRET_QUERY.test(key)) throw coded("bad-url");
  }

  let address;
  let family;
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) throw coded("blocked");
    address = hostname;
    family = net.isIP(hostname);
  } else {
    if (!/^[a-z0-9.-]+$/.test(hostname) || !hostname.includes(".")) throw coded("bad-url");
    let records;
    try {
      // DNS gets its own hard timeout: a stuck resolver must not eat
      // the whole crawl deadline (it used to have no limit at all).
      const dnsTimeoutMs = Math.max(1, Number(options.dnsTimeoutMs) || LIMITS.dnsTimeoutMs);
      const pending = Promise.resolve().then(() => lookupImpl(hostname, { all: true, verbatim: true }));
      pending.catch(() => {});
      let timer;
      records = await Promise.race([
        pending,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(coded("dns")), dnsTimeoutMs);
        }),
      ]).finally(() => clearTimeout(timer));
    } catch {
      throw coded("dns");
    }
    if (!records?.length) throw coded("dns");
    if (records.some((record) => isPrivateIp(record.address))) throw coded("blocked");
    const chosen = records.find((record) => record.family === 4) || records[0];
    address = chosen.address;
    family = chosen.family;
  }

  const port = url.port || expectedPort;
  return {
    href: url.href,
    protocol: url.protocol,
    hostname,
    host: url.host,
    pathname: url.pathname || "/",
    search: url.search || "",
    port,
    address,
    family,
    origin: `${url.protocol}//${url.host}`,
  };
}
