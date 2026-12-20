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

const CONVERT_ATTRS = new Set([
  "title", "placeholder", "aria-label", "alt", "content",
  "data-copied", "data-copy-text", "data-label",
]);
const SKIP_CONTENT = new Set(["pre", "code", "textarea"]);
// Form defaults that are display copy, not user data: convert their value.
const CONVERT_VALUE_NAMES = new Set(["country", "language"]);

function rewriteHref(value) {
  if (!value.startsWith("/") || value.startsWith("//")) return value;
  if (/^\/(assets|api|en|tw)(\/|$|\?|#)/.test(value)) return value;
  if (/^\/(favicon\.(?:svg|ico)|apple-touch-icon\.png|og\.png|robots\.txt|sitemap\.xml|llms\.txt)(\?|#|$)/.test(value)) return value;
  if (value === "/") return "/tw/";
  if (value.startsWith("/#")) return `/tw/${value.slice(1)}`;
  return `/tw${value}`;
}

function convertTag(tag) {
  if (tag.startsWith("<!") || tag.startsWith("<?")) return tag;
  const isLangSwitch = tag.includes("data-lang-switch");
  if (isLangSwitch && /^<a\b/.test(tag)) {
    // Pages rendered as zh then converted (account/watch) arrive with 简体
    // marked current; on the /tw edition the current language is 繁體.
    const href = (tag.match(/\bhref="([^"]*)"/) || [])[1] || "";
    const isTw = href === "/tw" || href.startsWith("/tw/");
    tag = tag.replace(/\s*aria-current="true"/, "");
    tag = tag.replace(/class="([^"]*)"/, (whole, cls) => {
      const kept = cls.split(/\s+/).filter((c) => c && c !== "lang--current");
      if (isTw) kept.push("lang--current");
      return `class="${kept.join(" ")}"`;
    });
    if (isTw) tag = tag.replace(/>$/, ' aria-current="true">');
    return tag;
  }
  const isAlternate = /rel="alternate"/.test(tag) || /rel="canonical"/.test(tag);
  const fieldName = (tag.match(/\bname="([^"]*)"/) || [])[1] || "";
  return tag.replace(/([a-zA-Z-]+)="([^"]*)"/g, (whole, name, value) => {
    const lower = name.toLowerCase();
    if (lower === "lang" && value === "zh-Hans") return `${name}="zh-Hant"`;
    if (lower === "href" && !isLangSwitch && !isAlternate) return `${name}="${rewriteHref(value)}"`;
    const convertAttr = CONVERT_ATTRS.has(lower) || /^data-[a-z-]*-text$/.test(lower)
      || (lower === "value" && CONVERT_VALUE_NAMES.has(fieldName));
    if (convertAttr && /[\u3400-\u9fff]/.test(value)) {
      return `${name}="${toZhHant(value)}"`;
    }
    return whole;
  });
}

// Convert an HTML document: text nodes + visible attributes; internal links
// gain the /tw prefix. Script/style raw text is tokenized as one block so a
// "<" comparison inside a script cannot swallow the markup after it.
// pre/code/textarea contents are quoted material (evidence, user input) and
// stay as-is, unless marked data-tw-convert (generated copy drafts and
// invented sample content, which must read fully Traditional).
// JSON data blocks (ui strings / JSON-LD) are static copy and convert.
// Language-switch labels stay in their own script （简体 / 繁體 / EN).
const TOKEN = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<\/?[a-zA-Z][^>]*>|<![^>]*>|[^<]+|</g;

export function convertHtmlToZhHant(html) {
  const parts = String(html).match(TOKEN) || [];
  let skipDepth = 0;
  let langSwitchDepth = 0;
  return parts.map((part) => {
    if (part.startsWith("<script")) {
      const open = part.match(/^<script\b[^>]*>/)[0];
      const body = part.slice(open.length, part.length - part.match(/<\/script\s*>$/)[0].length);
      const isJson = /type="application\/(json|ld\+json)"/.test(open);
      return convertTag(open) + (isJson && /[\u3400-\u9fff]/.test(body) ? toZhHant(body) : body) + "</script>";
    }
    if (part.startsWith("<style")) return part;
    if (part.startsWith("<")) {
      const match = part.match(/^<\/?([a-zA-Z][a-zA-Z0-9-]*)/);
      const name = match ? match[1].toLowerCase() : "";
      const closing = part.startsWith("</");
      if (SKIP_CONTENT.has(name) && !part.endsWith("/>")) {
        if (closing) skipDepth = Math.max(0, skipDepth - 1);
        else if (!part.includes("data-tw-convert")) skipDepth += 1;
      }
      if (name === "a") {
        if (closing) langSwitchDepth = Math.max(0, langSwitchDepth - 1);
        else if (part.includes("data-lang-switch")) langSwitchDepth += 1;
      }
      return convertTag(part);
    }
    if (skipDepth > 0 || langSwitchDepth > 0) return part;
    if (!/[\u3400-\u9fff]/.test(part)) return part;
    return toZhHant(part);
  }).join("");
}
