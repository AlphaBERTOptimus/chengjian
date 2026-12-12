import { XMLParser, XMLValidator } from "fast-xml-parser";

const LOC_MAX = 2048;

function rootName(doc) {
  if (!doc || typeof doc !== "object") return "";
  return Object.keys(doc).find((key) => /^(urlset|sitemapindex)$/i.test(key)) || "";
}

export function inspectSitemapXml(xml) {
  const source = String(xml || "").replace(/^\uFEFF/, "");
  const looseRoot = /<(urlset|sitemapindex)\b/i.test(source);
  if (!source.trim()) return { wellFormed: false, looseRoot, root: "", locs: [] };
  const validation = XMLValidator.validate(source);
  if (validation !== true) return { wellFormed: false, looseRoot, root: "", locs: [] };
  let doc;
  try {
    doc = new XMLParser({ ignoreAttributes: false, trimValues: true }).parse(source);
  } catch {
    return { wellFormed: false, looseRoot, root: "", locs: [] };
  }
  const root = rootName(doc);
  const locs = [];
  const bucket = root ? doc[root] : null;
  const urls = bucket?.url || bucket?.sitemap;
  const list = Array.isArray(urls) ? urls : urls ? [urls] : [];
  for (const item of list) {
    if (item && item.loc != null) locs.push(String(item.loc));
  }
  return { wellFormed: Boolean(root), looseRoot: Boolean(root) || looseRoot, root, locs };
}

function xmlText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** One URL only. Refuses rather than emitting a truncated or unchecked loc. */
export function buildSitemapXml(pageUrl) {
  const page = String(pageUrl || "").trim();
  if (!page) return { ok: false, reason: "empty" };
  if (page.length > LOC_MAX) return { ok: false, reason: "too-long", length: page.length };
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(page)) return { ok: false, reason: "control" };
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${xmlText(page)}</loc></url>\n</urlset>\n`;
  const check = inspectSitemapXml(xml);
  if (!check.wellFormed || check.root.toLowerCase() !== "urlset" || check.locs[0] !== page) {
    return { ok: false, reason: "self-check" };
  }
  return { ok: true, xml: xml.trimEnd() };
}
