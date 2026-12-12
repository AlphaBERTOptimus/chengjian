import { parse } from "parse5";

/** Static HTML only. Scripts are not run, and CSS visibility is not computed. */
export const STATIC_TEXT_NOTE = {
  zh: "静态HTML提取文本，未执行JavaScript，也未计算CSS可见性",
  en: "Text taken from static HTML. JavaScript was not run, and CSS visibility was not calculated.",
};

const SKIP_TEXT = new Set(["script", "style"]);
const MOUNT_ID = /^(root|app|__next|__nuxt|___gatsby|sapper)$/i;

function attr(node, name) {
  const found = (node.attrs || []).find((item) => item.name.toLowerCase() === name.toLowerCase());
  return found ? found.value : null;
}

function lineOf(node) {
  const line = node?.sourceCodeLocation?.startLine;
  return Number.isInteger(line) ? line : null;
}

function collapse(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function eachChild(node, visit) {
  for (const child of node?.childNodes || []) visit(child);
}

function walk(node, visit) {
  if (!node || SKIP_TEXT.has(node.nodeName)) return;
  visit(node);
  eachChild(node, (child) => walk(child, visit));
}

function textOf(node) {
  if (!node || SKIP_TEXT.has(node.nodeName)) return "";
  if (node.nodeName === "#text") return node.value || "";
  if (node.nodeName === "br") return "\n";
  let out = "";
  eachChild(node, (child) => {
    out += `${textOf(child)} `;
  });
  return out;
}

function rawText(node) {
  if (!node) return "";
  if (node.nodeName === "#text") return node.value || "";
  let out = "";
  eachChild(node, (child) => {
    out += rawText(child);
  });
  return out;
}

function collect(node, name, out = []) {
  if (!node) return out;
  if (node.nodeName === name) out.push(node);
  if (SKIP_TEXT.has(node.nodeName)) return out;
  eachChild(node, (child) => collect(child, name, out));
  return out;
}

function findFirst(node, name) {
  return collect(node, name)[0] || null;
}

function isMount(node) {
  if (!node || !node.attrs) return false;
  const id = attr(node, "id") || "";
  if (MOUNT_ID.test(id)) return true;
  const classes = (attr(node, "class") || "").split(/\s+/);
  if (classes.some((item) => MOUNT_ID.test(item))) return true;
  if (attr(node, "ng-app") != null) return true;
  return (node.attrs || []).some((item) => item.name === "data-reactroot");
}

function executableScripts(root) {
  return collect(root, "script").filter((node) => {
    const type = (attr(node, "type") || "").toLowerCase().replace(/\s/g, "");
    return type !== "application/ld+json";
  });
}

/**
 * A shell whose body is a mount node plus scripts, or almost no static text
 * beside scripts. Head tags can still be read; body absences cannot be verified.
 */
export function isJsRenderedShell(document) {
  const body = findFirst(document, "body");
  if (!body) return false;
  if (!executableScripts(body).length && !executableScripts(document).length) return false;
  const text = collapse(textOf(body));
  if (text.length >= 80) return false;
  if (isMount(body) || collect(body, "div").some(isMount) || collect(body, "main").some(isMount)) return true;
  return text.length < 12;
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

export function extractHtml(html, pageUrl) {
  const source = String(html || "");
  const document = parse(source, { sourceCodeLocationInfo: true });
  const titleNode = findFirst(document, "title");
  const title = titleNode ? collapse(textOf(titleNode)) : "";
  const titleLine = titleNode ? lineOf(titleNode) : null;

  let meta = null;
  for (const node of collect(document, "meta")) {
    const name = (attr(node, "name") || attr(node, "property") || "").toLowerCase();
    if (name !== "description") continue;
    meta = { content: collapse(attr(node, "content") || ""), line: lineOf(node) };
    break;
  }

  const h1s = collect(document, "h1").map((node) => ({
    text: collapse(textOf(node)),
    line: lineOf(node),
  }));

  let canonical = null;
  for (const node of collect(document, "link")) {
    const rel = (attr(node, "rel") || "").toLowerCase().split(/\s+/);
    if (!rel.includes("canonical")) continue;
    canonical = { href: (attr(node, "href") || "").trim(), line: lineOf(node) };
    break;
  }

  const jsonld = [];
  let jsonldInvalid = null;
  for (const node of collect(document, "script")) {
    const type = (attr(node, "type") || "").toLowerCase().replace(/\s/g, "");
    if (type !== "application/ld+json") continue;
    const raw = rawText(node).trim();
    try {
      jsonld.push(...collectTypes(JSON.parse(raw)));
    } catch {
      if (!jsonldInvalid) {
        jsonldInvalid = {
          line: lineOf(node),
          excerpt: raw.slice(0, 80).replace(/\s+/g, " "),
        };
      }
    }
  }

  const body = findFirst(document, "body");
  const text = collapse(textOf(body || document)).slice(0, 50_000);
  const links = [];
  for (const node of collect(document, "a")) {
    if (links.length >= 80) break;
    const href = attr(node, "href");
    if (!href) continue;
    links.push(href.trim());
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
    jsRendered: isJsRenderedShell(document),
  };
}

export function lineAt(html, index) {
  if (index < 0) return null;
  return String(html).slice(0, index).split("\n").length;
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
