import { lookup } from "node:dns/promises";
import net from "node:net";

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

export function isPrivateIp(ip) {
  const family = net.isIP(ip);
  if (family === 4) return ipv4Private(ip);
  if (family === 6) {
    const n = ip.toLowerCase();
    if (n === "::1" || n === "::" || n === "0:0:0:0:0:0:0:1") return true;
    const mapped = n.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return ipv4Private(mapped[1]);
    if (n.startsWith("fc") || n.startsWith("fd")) return true;
    if (/^fe[89ab]/.test(n)) return true;
    if (n.startsWith("ff")) return true;
    return false;
  }
  return true;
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
export async function prepareUrl(input) {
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
      records = await lookup(hostname, { all: true, verbatim: true });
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
