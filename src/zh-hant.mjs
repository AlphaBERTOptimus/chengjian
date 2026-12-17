// Simplified -> Traditional (Taiwan/HK/Macau usage) conversion layer.
// Renders the zh copy, then converts static page text with OpenCC s2twp
// phrase tables (vendored in zh-hant-map.mjs). No runtime dependency.
import { ZH_HANT_STAGES } from "./zh-hant-map.mjs";

const stages = ZH_HANT_STAGES.map((table) => {
  const map = new Map(Object.entries(table));
  let maxLen = 1;
  const firstChars = new Set();
  for (const key of map.keys()) {
    if (key.length > maxLen) maxLen = key.length;
    firstChars.add(key[0]);
  }
  return { map, maxLen, firstChars };
});

function convertStage(text, { map, maxLen, firstChars }) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (!firstChars.has(ch)) {
      out += ch;
      i += 1;
      continue;
    }
    let hit = "";
    const limit = Math.min(maxLen, text.length - i);
    for (let len = limit; len >= 1; len -= 1) {
      const slice = text.slice(i, i + len);
      if (map.has(slice)) {
        hit = slice;
        break;
      }
    }
    if (hit) {
      out += map.get(hit);
      i += hit.length;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

// 港澳台說「生意」：繁體版把「業務」換回「生意」，
// 但「業務員/業務代表/業務經理」這類職稱複合詞保留。
const KEEP_BUSINESS = ["業務員", "業務代表", "業務經理", "業務主管"];

export function toZhHant(text) {
  let out = String(text ?? "");
  for (const stage of stages) out = convertStage(out, stage);
  const kept = [];
  for (const word of KEEP_BUSINESS) {
    out = out.split(word).join(`\uE000${kept.length}\uE001`);
    kept.push(word);
  }
  out = out.split("業務").join("生意");
  kept.forEach((word, index) => {
    out = out.split(`\uE000${index}\uE001`).join(word);
  });
  return out;
}

// Convert a tool API result for the 繁體版： generated labels and copy become
// Traditional, while user input, brand/competitor names, URLs and quoted
// evidence (excerpts/previews/questions) stay exactly as submitted/returned.
const KEEP_AS_IS = new Set([
  "url", "href", "page", "evidencePage", "excerpt", "evidenceExcerpt",
  "preview", "question", "subject", "brand", "aliases", "competitors",
  "domain", "before", "ip", "model", "id", "code", "error", "kind",
  "state", "severity", "group",
]);

export function convertValueToZhHant(value, key = "", inLabels = false) {
  if (!inLabels && KEEP_AS_IS.has(key)) return value;
  if (typeof value === "string") {
    if (key === "lang") return "tw";
    return /[\u3400-\u9fff]/.test(value) ? toZhHant(value) : value;
  }
  if (Array.isArray(value)) return value.map((item) => convertValueToZhHant(item, key, inLabels));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) => [
        name,
        convertValueToZhHant(item, name, inLabels || name === "labels"),
      ]),
    );
  }
  return value;
}

const CONVERT_ATTRS = new Set(["title", "placeholder", "aria-label", "alt", "content", "data-copied"]);
const SKIP_CONTENT = new Set(["style", "pre", "code", "textarea"]);

function rewriteHref(value) {
  if (!value.startsWith("/") || value.startsWith("//")) return value;
  if (/^\/(assets|api|en|tw)(\/|$|\?|#)/.test(value)) return value;
  if (value === "/") return "/tw/";
  if (value.startsWith("/#")) return `/tw/${value.slice(1)}`;
  return `/tw${value}`;
}

function convertTag(tag) {
  if (tag.startsWith("<!") || tag.startsWith("<?")) return tag;
  const isLangSwitch = tag.includes("data-lang-switch");
  const isAlternate = /rel="alternate"/.test(tag) || /rel="canonical"/.test(tag);
  return tag.replace(/([a-zA-Z-]+)="([^"]*)"/g, (whole, name, value) => {
    const lower = name.toLowerCase();
    if (lower === "lang" && value === "zh-Hans") return `${name}="zh-Hant"`;
    if (lower === "href" && !isLangSwitch && !isAlternate) return `${name}="${rewriteHref(value)}"`;
    if (CONVERT_ATTRS.has(lower) && /[\u3400-\u9fff]/.test(value)) {
      return `${name}="${toZhHant(value)}"`;
    }
    return whole;
  });
}

// Convert an HTML document: text nodes + visible attributes; internal links
// gain the /tw prefix. Script/style/pre/code/textarea contents are left
// alone, except JSON data blocks (ui strings / JSON-LD) which are static copy.
export function convertHtmlToZhHant(html) {
  const parts = String(html).split(/(<[^>]+>)/g);
  let skipDepth = 0;
  let jsonScript = false;
  return parts.map((part) => {
    if (part.startsWith("<")) {
      const match = part.match(/^<\/?([a-zA-Z][a-zA-Z0-9-]*)/);
      const name = match ? match[1].toLowerCase() : "";
      const closing = part.startsWith("</");
      if (name === "script") {
        jsonScript = !closing && /type="application\/(json|ld\+json)"/.test(part);
        if (!jsonScript) skipDepth += closing ? -1 : 1;
        if (closing) jsonScript = false;
      } else if (SKIP_CONTENT.has(name) && !part.endsWith("/>")) {
        skipDepth += closing ? -1 : 1;
      }
      if (skipDepth < 0) skipDepth = 0;
      return convertTag(part);
    }
    if (skipDepth > 0) return part;
    if (!/[\u3400-\u9fff]/.test(part)) return part;
    return toZhHant(part);
  }).join("");
}
