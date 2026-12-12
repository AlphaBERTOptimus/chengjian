function decode(text) {
  return String(text || "")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => {
      const code = Number.parseInt(n, 16);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function attr(tag, key) {
  const re = new RegExp(`${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\`]+))`, "i");
  const match = tag.match(re);
  if (!match) return null;
  return decode(match[1] ?? match[2] ?? match[3] ?? "");
}

export function lineAt(html, index) {
  if (index < 0) return null;
  return String(html).slice(0, index).split("\n").length;
}

function stripTags(fragment) {
  return decode(String(fragment || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

export function extractHtml(html, pageUrl) {
  const source = String(html || "");
  const titleMatch = source.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : "";
  const titleLine = titleMatch ? lineAt(source, titleMatch.index) : null;

  let meta = null;
  const metaRe = /<meta\b[^>]*>/gi;
  let metaHit;
  while ((metaHit = metaRe.exec(source))) {
    const tag = metaHit[0];
    const name = (attr(tag, "name") || attr(tag, "property") || "").toLowerCase();
    if (name !== "description") continue;
    meta = {
      content: (attr(tag, "content") || "").trim(),
      line: lineAt(source, metaHit.index),
    };
    break;
  }

  const h1s = [];
  const h1Re = /<h1\b[^>]*>([\s\S]*?)<\/h1>/gi;
  let h1Hit;
  while ((h1Hit = h1Re.exec(source))) {
    h1s.push({ text: stripTags(h1Hit[1]), line: lineAt(source, h1Hit.index) });
  }

  let canonical = null;
  const linkRe = /<link\b[^>]*>/gi;
  let linkHit;
  while ((linkHit = linkRe.exec(source))) {
    const tag = linkHit[0];
    const rel = (attr(tag, "rel") || "").toLowerCase().split(/\s+/);
    if (!rel.includes("canonical")) continue;
    canonical = { href: (attr(tag, "href") || "").trim(), line: lineAt(source, linkHit.index) };
    break;
  }

  const jsonld = [];
  let jsonldInvalid = null;
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptHit;
  while ((scriptHit = scriptRe.exec(source))) {
    const type = (attr(`<script ${scriptHit[1]}>`, "type") || "").toLowerCase().replace(/\s/g, "");
    if (type !== "application/ld+json") continue;
    const raw = scriptHit[2].trim();
    try {
      const parsed = JSON.parse(raw);
      jsonld.push(...collectTypes(parsed));
    } catch {
      if (!jsonldInvalid) {
        jsonldInvalid = {
          line: lineAt(source, scriptHit.index),
          excerpt: raw.slice(0, 80).replace(/\s+/g, " "),
        };
      }
    }
  }

  const withoutNoise = source
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ");
  const text = stripTags(withoutNoise).slice(0, 50_000);

  const links = [];
  const anchorRe = /<a\b[^>]*>/gi;
  let anchor;
  while ((anchor = anchorRe.exec(source)) && links.length < 80) {
    const href = attr(anchor[0], "href");
    if (!href) continue;
    links.push(href);
  }

  return {
    pageUrl,
    title,
    titleLine,
    meta,
    h1s,
    canonical,
    jsonldTypes: [...new Set(jsonld)],
    jsonldInvalid,
    text,
    links,
    bytes: Buffer.byteLength(source),
  };
}

function collectTypes(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    node.forEach((item) => collectTypes(item, out));
    return out;
  }
  const type = node["@type"];
  if (typeof type === "string") out.push(type);
  else if (Array.isArray(type)) type.forEach((item) => typeof item === "string" && out.push(item));
  if (Array.isArray(node["@graph"])) collectTypes(node["@graph"], out);
  return out;
}

export function sameOrigin(a, b) {
  try {
    const left = new URL(a);
    const right = new URL(b);
    return left.protocol === right.protocol && left.host === right.host;
  } catch {
    return false;
  }
}

const EXTRA_KEYS = ["about", "contact", "faq", "pricing", "support", "关于", "联系", "常见问题", "问答", "帮助", "privacy", "隐私"];

export function pickExtraPath(links, pageUrl) {
  let best = null;
  let bestScore = 0;
  for (const href of links) {
    let absolute;
    try {
      absolute = new URL(href, pageUrl);
    } catch {
      continue;
    }
    if (!sameOrigin(absolute.href, pageUrl)) continue;
    if (absolute.pathname === "/" || absolute.pathname === new URL(pageUrl).pathname) continue;
    if (/\.(png|jpe?g|gif|svg|webp|css|js|pdf|zip|mp4|woff2?)$/i.test(absolute.pathname)) continue;
    const hay = `${absolute.pathname} ${href}`.toLowerCase();
    let score = 0;
    for (const key of EXTRA_KEYS) {
      if (hay.includes(key.toLowerCase())) score += key.length;
    }
    if (score > bestScore) {
      best = absolute.href;
      bestScore = score;
    }
  }
  return best;
}

const TRUST_RE = /关于我们|关于|联系我们|联系|隐私政策|隐私|about us|\babout\b|\bcontact\b|\bprivacy\b|mailto:|tel:/i;

export function hasTrustSignal(text, links) {
  if (TRUST_RE.test(text || "")) return true;
  return (links || []).some((href) => /about|contact|privacy|关于|联系|隐私/i.test(href));
}

export function hasFaqHeading(text) {
  return /常见问题|问与答|FAQ|frequently asked/i.test(text || "");
}
