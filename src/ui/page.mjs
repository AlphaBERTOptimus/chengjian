import { copy } from "./copy.mjs";
import { bankStats } from "../question-bank.mjs";
import { mentionReport, pricingBoard, reportView } from "./components.mjs";
import { jsonLd, origin } from "../seo.mjs";
import { renderMetricGlossary } from "./metric-glossary.mjs";
import { checklistHook } from "./checklist.mjs";

export function langPrefix(lang) {
  return lang === "en" ? "/en" : lang === "tw" ? "/tw" : "";
}

// 简体 / 繁體 / EN switcher for the same page in each language.
// paths: { zh, tw, en } hrefs; data-lang-switch keeps the tw converter
// from rewriting these hrefs.
export function langSwitch(lang, paths) {
  const item = (code, href, label) =>
    `<a class="lang${lang === code ? " lang--current" : ""}" data-lang-switch href="${href}"${lang === code ? ' aria-current="true"' : ""}>${label}</a>`;
  return `<span class="lang-switch">${item("zh", paths.zh, "简体")}${item("tw", paths.tw, "繁體")}${item("en", paths.en, "EN")}</span>`;
}
const ICON_ART = {
  geo: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<rect x="8" y="22" width="5.2" height="8" rx="1.6" fill="#c8f23d"/><rect x="15.2" y="16" width="5.2" height="14" rx="1.6" fill="url(#${g})"/><rect x="22.4" y="11" width="5.2" height="19" rx="1.6" fill="#c8f23d"/><path d="M27 9.2h3.2V7l3.6 3.6-3.6 3.6v-2.2H27z" fill="#c8f23d"/>`,
  },
  brand: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<path d="M8 12.5h15.5a3.5 3.5 0 0 1 3.5 3.5v6.2a3.5 3.5 0 0 1-3.5 3.5H16l-3.6 3.3v-3.3H8a3.5 3.5 0 0 1-3.5-3.5v-6.2a3.5 3.5 0 0 1 3.5-3.5z" fill="url(#${g})"/><path d="M24.5 18.5l7.2-.6.8 6.4-5.2 1.8-2.8-5z" fill="#c8f23d"/><circle cx="28.6" cy="21.2" r="1.15" fill="#fff"/>`,
  },
  cite: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<rect x="9" y="8" width="14" height="18" rx="2.4" fill="#fff"/><rect x="12" y="12" width="8" height="2" rx="1" fill="url(#${g})"/><rect x="12" y="16" width="6" height="2" rx="1" fill="#c8f23d"/><rect x="18.5" y="20.5" width="12" height="5.2" rx="2.6" transform="rotate(-28 24.5 23)" fill="#c8f23d"/><rect x="16" y="23" width="10" height="4.4" rx="2.2" transform="rotate(24 21 25)" fill="#c8f23d"/>`,
  },
  fakebot: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<path d="M20 7.5l10.5 4.1v7.2c0 6.2-4.3 9.4-10.5 12.2-6.2-2.8-10.5-6-10.5-12.2v-7.2z" fill="url(#${g})"/><path d="M14.6 20.2l2.5 2.6 1.1-1.1 5.4-6.4 2.2 1.8-7.5 8.6-4.2-3.9z" fill="#c8f23d"/>`,
  },
  prompts: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<path d="M20 8.2a6.6 6.6 0 0 1 3.4 12.2c-.7.5-1.1 1.1-1.2 1.8h-4.4c-.1-.7-.5-1.3-1.2-1.8A6.6 6.6 0 0 1 20 8.2z" fill="url(#${g})"/><ellipse cx="17.6" cy="12.4" rx="2" ry="2.6" fill="#fff" opacity="0.55"/><rect x="16.6" y="22.2" width="6.8" height="2.6" rx="1" fill="#c8f23d"/><rect x="17.6" y="25.2" width="4.8" height="2.2" rx="1" fill="#c8f23d"/>`,
  },
  intent: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<circle cx="20" cy="20" r="10" fill="#c8f23d"/><circle cx="20" cy="20" r="6.4" fill="#c8f23d"/><circle cx="20" cy="20" r="3.3" fill="url(#${g})"/><circle cx="20" cy="20" r="1.25" fill="#fff"/>`,
  },
  sentiment: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<circle cx="18" cy="20" r="9.2" fill="url(#${g})"/><circle cx="14.8" cy="17.4" r="1.25" fill="#fff"/><circle cx="21.2" cy="17.4" r="1.25" fill="#fff"/><path d="M14.2 21.6c1.2 2.5 6.6 2.5 7.8 0  .2.9-1.4 2.6-3.9 2.6s-3.7-1.7-3.9-2.6z" fill="#fff"/><path d="M26.2 12.2c1.6-2.6 5.2-2.2 5.6.6.3 2.2-2.6 4.4-2.8 4.6-.2-.2-3.1-2.4-2.8-5.2z" fill="#c8f23d"/>`,
  },
  score: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<circle cx="20" cy="21" r="10" fill="#c8f23d"/><path d="M20 21 L11.2 25.2 A10 10 0 0 1 27.2 13.6 Z" fill="url(#${g})"/><circle cx="20" cy="21" r="5" fill="#c8f23d"/><path d="M20 21l6.2-3.4 1.1 2.1-7.3 1.3z" fill="#c8f23d"/>`,
  },
  structure: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<rect x="9" y="9" width="22" height="5.2" rx="1.6" fill="url(#${g})"/><rect x="9" y="16.4" width="10" height="13" rx="1.6" fill="#c8f23d"/><rect x="21" y="16.4" width="10" height="13" rx="1.6" fill="#c8f23d"/>`,
  },
  tech: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<circle cx="20" cy="11" r="3.3" fill="url(#${g})"/><circle cx="12" cy="27" r="3.3" fill="#c8f23d"/><circle cx="28" cy="27" r="3.3" fill="#c8f23d"/><path d="M18.6 13.6 13.6 23.8h2.2L19.2 16z" fill="#c8f23d"/><path d="M21.4 13.6 26.4 23.8h-2.2L20.8 16z" fill="#c8f23d"/>`,
  },
  export: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<path d="M20 8.2l4.8 5.4h-3v6.2h-3.6v-6.2h-3z" fill="url(#${g})"/><rect x="11" y="24.2" width="14" height="3.6" rx="1.2" fill="#c8f23d"/><path d="M29.5 12.2a5.2 5.2 0 1 1-1.6 3.4l1.8-.2a3.4 3.4 0 1 0 1 2.2h2.1a5.2 5.2 0 0 1-3.3-1.2z" fill="#c8f23d"/><path d="M31.2 10.4l2.4 2.6-3.2.6z" fill="#c8f23d"/>`,
  },
  crawlers: {
    bg: ["#c8f23d", "#c8f23d"],
    fg: ["#c8f23d", "#c8f23d"],
    mark: (g) => `<rect x="11" y="13" width="18" height="13" rx="3" fill="url(#${g})"/><circle cx="16.5" cy="19" r="1.6" fill="#fff"/><circle cx="23.5" cy="19" r="1.6" fill="#fff"/><rect x="18.2" y="9" width="3.6" height="4" rx="1.2" fill="#c8f23d"/>`,
  },
};


export function siteNav(text, current = "") {
  return text.nav.map((item) => {
    const active = item.id && item.id === current;
    return `<a href="${escapeText(item.href)}"${active ? ' class="is-active" aria-current="page"' : ""}>${escapeText(item.label)}</a>`;
  }).join("");
}

function featureIcon(id) {
  const art = ICON_ART[id] || ICON_ART.structure;
  const glyph = art.mark("lime")
    .replace(/url\(#lime\)/g, "#c8f23d")
    .replace(/fill="(?!#fff(?:fff)?")[^"]+"/gi, 'fill="#c8f23d"')
    .replace(/stroke="(?!#fff(?:fff)?")[^"]+"/gi, 'stroke="#c8f23d"');
  return `<svg class="feature-icon" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="12" fill="#0d1014"/>${glyph}</svg>`;
}

const MARK_PATH = "M337.2 15.8c-126.7 8.1-240.7 85.6-292.2 198.9c-37.9 83.5-39 181.5-2.7 265c66.7 153.7 244.5 234.8 409.9 187c24-6.9 60.6-22.7 80.1-34.5c4-2.5 7.5-4.5 7.7-4.5c0.2 0 40.3 39.8 89 88.5c48.7 48.6 90.5 89.5 92.9 90.9c24.2 14.2 56.7-1.7 64.3-31.6c3.5-13.7-0.4-24.8-13.1-37.3c-40.8-40.2-156.3-152-164.5-159.2l-3.4-3.1l6.8-7.3c38.5-41.5 67-97.7 78.6-154.9c4.7-23.2 3.8-30.8-4.9-38.1c-7-6.1-3.9-5.9-101.2-5.9c-99.3 0-93.6-0.3-100.1 6.6c-5.3 5.7-5.8 8.4-5.8 32.9c0 24.1 0.5 27.2 5.3 32.4c5.6 6.1 5.4 6.1 61 6.1c27.9 0 50.7 0.3 50.7 0.8c0 0.4-2.6 5.9-5.8 12.2c-42.8 84.5-135.1 140.2-232.2 140.3c-132.3 0-241.1-92.6-258.6-220.3c-2.6-18.4-2.3-49.2 0.5-67.5c8.6-56.4 31.7-102.1 72.1-142.6c64.8-64.9 159.6-91.8 247.8-70.3c50.1 12.2 91.8 35.7 128.2 72.3c28.2 28.3 47.8 58.4 60.5 92.6c4.7 12.8 5.8 14.7 9.5 17.9c5.8 4.8 9.7 5.3 20.8 2.3c46.7-12.8 46.6-12.7 50.1-20c3-6.3 2.6-10.3-2.3-24c-51.9-143.1-194.8-235.4-349-225.6zM337.1 174.2c-52.6 8.2-89.6 42.9-97.6 91.5c-2.2 12.9 0.3 15.2 19.8 17.5c7 0.9 17.2 2.3 22.5 3c20.2 3 21.5 2.4 25.3-12.9c2.9-11.9 6.4-18.4 13.5-25.6c23.4-23.7 66.6-18.4 79.8 9.8c2.4 5.1 2.7 6.9 2.7 16.3c0 18.6-5.5 26.6-35.6 51.7c-33.4 27.8-41.6 41-44.1 70.9c-1.2 14.9-0.4 20.4 3.5 22.5c1.6 0.9 9.4 1.1 28.7 0.9c32.2-0.3 30.6 0.4 32-13.7c1.9-19.8 7.9-27.9 38.5-51.9c37.4-29.4 49.9-50.6 49.9-84c-0.1-50.6-35.7-87.4-92.9-96c-11.9-1.8-34.8-1.8-46 0zM342.1 448.5c-36.4 12.6-39.3 59.1-4.7 75.5c9.9 4.7 25.4 4.8 35.2 0.1c34.1-16.2 31.8-63.3-3.8-75.5c-7.1-2.5-19.8-2.5-26.7-0.1z";

export function brandMark(className, height, fill = "#d7eb32") {
  return `<svg class="${className}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 796 827" height="${height}" aria-hidden="true"><path fill="${fill}" d="${MARK_PATH}"/></svg>`;
}

const ICON_LINKS = `<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">`;

function heroHeading(title, mark) {
  const at = mark ? String(title).indexOf(mark) : -1;
  if (at < 0) return escapeText(title);
  return `${escapeText(title.slice(0, at))}<span class="hero-tail"><span class="hero-you">${escapeText(mark)}</span>${escapeText(title.slice(at + mark.length))}</span>`;
}

const HOME_AI_GROUPS = [
  {
    label: { zh: "国内", en: "In China" },
    items: [
      { file: "deepseek.svg", name: { zh: "DeepSeek", en: "DeepSeek" } },
      { file: "doubao.png", name: { zh: "豆包", en: "Doubao" } },
      { file: "qwen.svg", name: { zh: "通义千问", en: "Qwen" } },
      { name: { zh: "智谱 GLM", en: "Zhipu GLM" } },
    ],
  },
  {
    label: { zh: "国外", en: "Abroad" },
    items: [
      { file: "openai.svg", name: { zh: "ChatGPT", en: "ChatGPT" } },
      { file: "perplexity.svg", name: { zh: "Perplexity", en: "Perplexity" } },
      { file: "gemini.svg", name: { zh: "Gemini", en: "Gemini" } },
    ],
  },
];

function platformTile(item, lang) {
  const name = item.name[lang] || item.name.en;
  const mark = item.file
    ? `<img class="platform-logo" src="/assets/logos/${item.file}" alt="" width="28" height="28">`
    : `<span class="platform-badge">${escapeText(lang === "en" ? "GLM" : "智谱")}</span>`;
  return `<li class="platform-tile">${mark}<span class="platform-name">${escapeText(name)}</span></li>`;
}

function platformWall(text, lang) {
  const zh = lang !== "en";
  const groups = HOME_AI_GROUPS.map((group) => `<div class="platform-group">
      <h3>${escapeText(group.label[lang] || group.label.en)}</h3>
      <ul class="platform-grid">${group.items.map((item) => platformTile(item, lang)).join("")}</ul>
    </div>`).join("");
  return `<aside class="platform-wall" data-component="platform-wall">
    <div class="platform-wall__copy">
      <h2>${escapeText(text.wallTitle)}</h2>
      <div class="platform-groups">${groups}</div>
    </div>
    <figure class="platform-photo">
      <img src="/assets/shots/engine-iphone-deepseek-v2.webp" alt="${zh ? "手持 iPhone 打开 DeepSeek 应用提问的真实照片" : "Photograph of a hand holding an iPhone with the DeepSeek app open"}" width="1600" height="1067" loading="lazy">
      <figcaption><span>${zh ? "照片来源：" : "Photo: "}<a href="https://www.pexels.com/photo/hand-holding-smartphone-with-ai-chat-application-30530422/" rel="noopener">Matheus Bertelli / Pexels</a></span></figcaption>
    </figure>
  </aside>`;
}

function demoRows(rows) {
  return rows.map(([name, value, meter]) => `<div class="demo-row"><span>${escapeText(name)}</span><span class="demo-value">${escapeText(value)}</span>${meter ? `<span class="meter" aria-hidden="true"><span class="${meter}"></span></span>` : ""}</div>`).join("");
}

function demoCard(lang, id) {
  const zh = lang !== "en";
  const tag = zh ? "真实案例" : "Real case";
  const brand = zh ? "某国有大行" : "A major state-owned bank";
  let body = "";
  if (id === "geo") {
    body = `<p class="demo-kicker">${escapeText(zh ? "12 个银行问题 × 4 家国内 AI 实测提及" : "12 banking questions x 4 Chinese AIs, measured mentions")}</p>${demoRows([
      ["DeepSeek", zh ? "提到 27/36" : "Mentioned 27/36", "m60"],
      [zh ? "豆包" : "Doubao", zh ? "提到 16/30" : "Mentioned 16/30", "m40"],
      [zh ? "智谱 GLM" : "Zhipu GLM", zh ? "提到 35/36" : "Mentioned 35/36", "m90"],
      [zh ? "通义千问" : "Qwen", zh ? "提到 19/36" : "Mentioned 19/36", ""],
    ])}`;
  } else if (id === "brand") {
    body = `<p class="demo-kicker">${escapeText(brand)}</p>${demoRows([
      [zh ? "综合提及率" : "Overall mention rate", "70.3%（97/138）"],
      [zh ? "首位提及率" : "Named first", "41.3%（57/138）"],
      [zh ? "前三提及率" : "In top three", "69.6%（96/138）"],
    ])}`;
  } else if (id === "cite") {
    body = `<p class="demo-kicker">${escapeText(zh ? "这一轮问的是 AI 的记忆：它没上网查，也没给出处" : "This run asks what AI remembers: no web search, no sources shown")}</p>${demoRows([
      [zh ? "引用份额（自有）" : "Citation share (own)", zh ? "0%，让 AI 上网查时再测" : "0%, measured when AI searches the web"],
      [zh ? "官网地基文件" : "Site foundation files", zh ? "三个全 404" : "All three return 404"],
    ])}`;
  } else if (id === "fakebot") {
    body = demoRows([
      ["66.249.66.1", zh ? "真 · Google 爬虫" : "Real · Google crawler"],
      ["198.51.100.8", zh ? "假 · 不是这些公司的爬虫" : "Not that company's crawler"],
    ]);
  } else if (id === "prompts") {
    const questions = zh
      ? ["工资卡办哪家银行好", "信用卡年费和权益怎么查", "存款利率在哪里看", "跨境汇款手续费多少", "手机银行转账限额是多少"]
      : ["Which bank is best for a salary card", "How to check card annual fees and benefits", "Where to see deposit rates", "Cross-border remittance fees", "Mobile banking transfer limits"];
    body = `<ol class="demo-questions">${questions.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ol>`;
  } else if (id === "intent") {
    body = demoRows(zh
      ? [["工资卡办哪家银行好", "选型推荐"], ["跨境汇款手续费多少", "交易条件"], ["这家银行靠谱吗", "品牌信任"]]
      : [["Which bank for a salary card", "Shortlist"], ["Cross-border remittance fees", "Transaction terms"], ["Is this bank reliable", "Brand trust"]]);
  } else if (id === "sentiment") {
    body = `<p class="demo-kicker">${escapeText(brand)}</p><p class="demo-mix-label">${escapeText(zh ? "情感正向为主：网点多、种类多（抽查属实），额度稳（待核）" : "Mostly positive: many branches and a wide range (verified); stable limits (to verify)")}</p>`;
  } else if (id === "score") {
    body = `<div class="demo-score"><div class="demo-ring"><span>56</span></div><div><p class="demo-kicker">${escapeText(zh ? "五维平均约 56，先补官网地基" : "Five-dimension average about 56; fix the site foundation first")}</p>${demoRows([[zh ? "AI 可见度" : "AI visibility", "70", "m80"], [zh ? "技术可读性" : "Technical readability", "30", "m40 gold"], [zh ? "信任信号" : "Trust signals", "80", "m80"]])}</div></div>`;
  } else if (id === "structure") {
    body = demoRows(zh
      ? [["结构化名片", "首页 0 个"], ["页面标识", "canonical/hreflang 0"], ["问答层", "无标准答案页"]]
      : [["Structured identity card", "None on homepage"], ["Page identity", "Zero canonical/hreflang"], ["Q&A layer", "No standard-answer pages"]]);
  } else if (id === "tech") {
    body = demoRows(zh
      ? [["爬虫规则文件", "404"], ["页面地图", "404"], ["AI 简介卡", "404"]]
      : [["Crawler-rules file", "404"], ["Page map", "404"], ["AI summary card", "404"]]);
  } else if (id === "export") {
    body = `<p class="demo-kicker">${escapeText(zh ? "复测安排" : "Retest plan")}</p>${demoRows(zh
      ? [["地基补齐后 2 周", "用同样的问题再测"], ["每题问 3 次", "每周测一次，先摸清底数"]]
      : [["2 weeks after the foundation", "Retest on the same basis"], ["3 samples per question", "Weekly baseline"]])}`;
  }
  return `<figure class="demo-card" data-demo="${escapeText(id)}"><span class="demo-tag">${escapeText(tag)}</span>${body}</figure>`;
}

function featureHref(item, lang) {
  const home = `${langPrefix(lang)}/`;
  if (!item.href || item.href === "#diagnose") return `${home}#diagnose`;
  return item.href;
}

function featureShowcases(text, lang, crawlerTool) {
  const items = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers");
  const groups = [
    { title: text.featureGroupAsk, items: items.filter((item) => item.group !== "page") },
    { title: text.featureGroupPage, items: items.filter((item) => item.group === "page") },
  ];
  const rows = (list) => list.map((item) => `<article class="feature-row reveal">
      <div class="feature-row__copy">
        ${featureIcon(item.id)}
        <h2>${escapeText(item.title)}</h2>
        <p>${escapeText(item.detail)}</p>
        <p><a class="feature-cta" href="${escapeText(featureHref(item, lang))}">${escapeText(text.featureTry)}</a></p>
      </div>
      ${demoCard(lang, item.id)}
    </article>`).join("");
  return `<div class="showcases" data-component="showcases">${groups.filter((group) => group.items.length).map((group) => `<h3 class="feature-group-title">${escapeText(group.title)}</h3>${rows(group.items)}`).join("")}</div>`;
}

function featureGrid(text, lang, crawlerTool) {
  const items = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers");
  const groups = [
    { title: text.featureGroupAsk, items: items.filter((item) => item.group !== "page") },
    { title: text.featureGroupPage, items: items.filter((item) => item.group === "page") },
  ];
  const cards = (list) => list.map((item) => {
    const cta = `<a class="feature-cta" href="${escapeText(featureHref(item, lang))}">${escapeText(text.featureTry)}</a>`;
    return `<li class="feature-card" data-feature="${escapeText(item.id)}">
      ${featureIcon(item.id)}
      <h3>${escapeText(item.title)}</h3>
      <p>${escapeText(item.detail)}</p>
      ${cta}
    </li>`;
  }).join("");
  return groups.filter((group) => group.items.length).map((group) => `<h3 class="feature-group-title">${escapeText(group.title)}</h3><ul class="feature-grid" data-component="feature-grid">${cards(group.items)}</ul>`).join("");
}

function heroPreview(lang) {
  const zh = lang !== "en";
  const rows = zh
    ? [["DeepSeek", "27/36", 75], ["豆包", "16/30", 53], ["智谱 GLM", "35/36", 97], ["通义千问", "19/36", 53]]
    : [["DeepSeek", "27/36", 75], ["Doubao", "16/30", 53], ["Zhipu GLM", "35/36", 97], ["Qwen", "19/36", 53]];
  return `<figure class="hero-preview" aria-label="${zh ? "真实案例报告界面预览" : "Real case report interface preview"}">
    <div class="browser-bar" aria-hidden="true"><i></i><i></i><i></i><span>chengjian.onrender.com/case/bank</span></div>
    <div class="hero-preview__body">
    <p class="hero-preview__tag"><span class="stamp">${zh ? "真实案例" : "Real case"}</span> ${escapeText(zh ? "某国有大行 GEO 诊断" : "GEO diagnosis: a major state-owned bank")}</p>
    <div class="hero-kpis">
      <div><strong>70.3%</strong><span>${zh ? "综合提及率 · 97/138" : "Mention rate · 97/138"}</span></div>
      <div><strong>1.48</strong><span>${zh ? "平均位置" : "Average position"}</span></div>
      <div class="is-alert"><strong>0/671</strong><span>${zh ? "官网被引条数" : "Citations from own site"}</span></div>
    </div>
    <p class="hero-preview__ask">${escapeText(zh ? "12 个银行问题 × 4 家国内 AI，每题采 3 次" : "12 banking questions x 4 Chinese AIs, 3 samples each")}</p>
    <ul>${rows.map(([name, value, pct]) => `<li><span>${escapeText(name)}</span><span class="hero-bar"><i class="w-${pct}"></i></span><strong>${escapeText(value)}</strong></li>`).join("")}</ul>
    <p class="hero-preview__fix"><span>${zh ? "先改这一条" : "Change this first"}</span> ${escapeText(zh ? "官网地基三件套全是 404，AI 没有目录可读。" : "The site's three foundation files all return 404; AIs have no directory to read.")}</p>
    </div>
    <figcaption>${zh ? "报告界面预览，数字是 2026-12-17 真实测出来的。" : "Report interface preview. Figures measured 2026-12-17."}</figcaption>
  </figure>`;
}

function visualStory(lang) {
  const zh = lang !== "en";
  const bank = bankStats();
  const engines = ["ChatGPT", "Perplexity", "Gemini", "DeepSeek", zh ? "豆包" : "Doubao", zh ? "通义千问" : "Qwen", zh ? "智谱 GLM" : "Zhipu GLM"];
  const flow = zh
    ? [["01", "逐题问", "买家问题逐题问 7 家 AI，每题 3 次"], ["02", "算清楚", "提没提、排第几、引谁、说好说坏、说得对不对"], ["03", "机会清单", "哪道题在丢人，先改哪一页"], ["04", "再测一次", "改完用同样的问题再测，变化算得清"]]
    : [["01", "Sample", "Buyer questions put to 7 AIs, 3 samples each"], ["02", "Metrics", "Mentions, position, citations, sentiment, facts"], ["03", "Action list", "Which question is losing, which page to fix first"], ["04", "Retest", "Same basis after changes, change you can prove"]];
  return `<section class="wrap section visual-story" aria-labelledby="visual-title">
    <div class="visual-layout">
    <div class="visual-head">
      <p class="kicker">${zh ? "客人先问 AI，再决定买谁" : "Buyers ask AI first, then decide"}</p>
      <h2 id="visual-title">${zh ? "短名单在点击之前，已经排好了" : "The shortlist is set before the click"}</h2>
      <p>${zh ? "外贸买家问「哪家工厂靠谱」，客户问「哪家银行的信用卡值得办」。AI 给出的三五个名字，就是这一单的候选名单。澄见把这张名单逐题测出来。" : "A buyer asks which factory can be trusted; a customer asks which bank credit card is worth getting. The three to five names AI returns are the shortlist for that order. Chengjian measures that list question by question."}</p>
    </div>
    <div class="scene-grid">
      <figure class="scene-card">
        <img src="/assets/shots/scene-desk-hd-v2.webp" alt="${zh ? "窗边办公桌上笔记本电脑的真实照片，自然光" : "Photograph of a laptop on a desk by a window in natural light"}" width="1920" height="1280" loading="lazy">
        <figcaption><span>${zh ? "照片来源：" : "Photo: "}<a href="https://www.pexels.com/photo/laptop-on-wooden-desk-beside-window-pane-912388/" rel="noopener">Maurício Mascaro / Pexels</a></span></figcaption>
      </figure>
    </div>
    </div>
    <ul class="industry-strip" aria-label="${zh ? "12 个行业" : "12 industries"}">${bank.industries.map((item) => `<li>${escapeText(zh ? item.zh : item.en)}<span>${item.base}</span></li>`).join("")}</ul>
    <p class="visual-note">${zh ? "12 个行业、3,020 道手写基础问题 × 市场/预算/场景变量 = 55,155 种问法。数字后为该行业基础题数。" : "12 industries, 3,020 hand-written base questions x market / budget / scenario variables = 55,155 variants. Numbers show base questions per industry."}</p>
    <div class="demo-anim" role="img" aria-label="${zh ? "演示动画：一个问题问向 7 家 AI，算清楚后生成机会清单" : "Demo animation: one question goes to 7 AIs, metrics are computed, then an action list appears"}">
      <div class="demo-anim__top"><span class="stamp">${zh ? "演示动画" : "Demo animation"}</span><label class="demo-pause"><input type="checkbox" class="demo-pause__box"> ${zh ? "暂停" : "Pause"}</label></div>
      <p class="demo-q">${zh ? "「中国哪家银行的信用卡值得办？」" : "\"Which bank credit card is worth getting?\""}</p>
      <ul class="demo-engines">${engines.map((name, i) => `<li class="d-${i}">${escapeText(name)}</li>`).join("")}</ul>
      <div class="demo-metrics">
        <div><strong>70.3%</strong><span>${zh ? "提及率 97/138" : "Mention rate 97/138"}</span></div>
        <div><strong>41.3%</strong><span>${zh ? "首位率" : "First-place rate"}</span></div>
        <div class="is-alert"><strong>0/671</strong><span>${zh ? "官网被引" : "Own-site citations"}</span></div>
      </div>
      <p class="demo-action"><strong>${zh ? "机会清单 · 最高优先级 1" : "Action list · Top priority 1"}</strong> ${zh ? "补官网地基三件套，让 AI 有目录可读，2 周后用同样的问题再测。" : "Fix the three foundation files so AIs have a directory to read; retest in 2 weeks."}</p>
    </div>
    <ol class="method-flow">${flow.map(([n, t, b]) => `<li><span>${n}</span><strong>${escapeText(t)}</strong><p>${escapeText(b)}</p></li>`).join("")}</ol>
    <blockquote class="big-quote">
      <p>${zh ? "AI 在讲这家银行，但 671 条引用里，没有一句来自它自己官网。" : "AI talks about this bank, yet none of its 671 citations comes from the bank's own website."}</p>
      <cite>${zh ? "某国有大行真实诊断，2026-12-17 让 AI 上网查的 72 条回答" : "Real diagnosis of a major state-owned bank, 72 answers with AI searching the web, 2026-12-17"}</cite>
    </blockquote>
  </section>`;
}

function dataStrip(lang) {
  const zh = lang !== "en";
  const items = zh
    ? [["7 家", "AI 逐题实测"], ["3,020 道", "手写基础问题"], ["55,155 种", "买家问法"], ["12 个", "行业问题库"], ["70.3%", "真实案例提及率 · 97/138"]]
    : [["7", "AI engines sampled"], ["3,020", "hand-written base questions"], ["55,155", "buyer question variants"], ["12", "industry question banks"], ["70.3%", "real-case mention rate · 97/138"]];
  return `<section class="data-strip wrap" aria-label="${zh ? "真实数据" : "Measured data"}"><ul>${items.map(([v, l]) => `<li><strong>${escapeText(v)}</strong><span>${escapeText(l)}</span></li>`).join("")}</ul></section>`;
}

function finalCta(lang, prefix = "") {
  const zh = lang !== "en";
  return `<section class="final-cta"><div class="wrap final-cta__inner">
    <h2>${zh ? "先免费测一次，四家 AI 有没有提到你" : "Check free first: do four AIs mention you?"}</h2>
    <p>${zh ? "填品牌名和网址，免费 3 次/天、不用注册，约 1 分钟实测 DeepSeek、豆包、通义千问、智谱 GLM 有没有提到你的品牌，并检查页面先改哪一句。想持续看提及变化，再建监测项目。" : "Enter your brand name and URL. Free, 3 checks a day, no account, about 1 minute: DeepSeek, Doubao, Qwen, and Zhipu GLM are asked whether they mention your brand, plus a page check. Set up monitoring to track mentions over time."}</p>
    <p class="final-cta__actions"><a class="btn btn-primary" href="${prefix}/#diagnose">${zh ? "免费检测我的网站" : "Check my site free"}</a><a class="btn btn-secondary" href="${prefix}/case/bank">${zh ? "先看真实案例" : "See the real case first"}</a></p>
  </div></section>`;
}

function homeSample(lang) {
  const zh = lang !== "en";
  const prefix = langPrefix(lang);
  const kpis = zh
    ? [["70.3%", "综合提及率 · 97/138"], ["1.48", "平均位置"], ["41.3%", "首位率"], ["0/671", "官网被引条数"]]
    : [["70.3%", "Mention rate · 97/138"], ["1.48", "Average position"], ["41.3%", "First-place rate"], ["0/671", "Citations from own site"]];
  return `<section id="home-sample" class="wrap section case-summary">
    <p class="kicker">${zh ? "真实案例" : "Real case"}</p>
    <h2>${zh ? "某国有大行 GEO 诊断" : "GEO diagnosis: a major state-owned bank"}</h2>
    <p>${zh ? "12 个银行问题 × 4 家国内 AI，每题问 3 次，138 条有效回答；另让 AI 上网查了 72 条回答、671 条引用。主体与竞品匿名，数字全部实测。" : "12 banking questions x 4 Chinese AIs, asked 3 times each, 138 valid answers; plus 72 answers where AI searched the web, with 671 citations. Bank and competitors anonymized, all figures measured."}</p>
    <div class="case-summary__kpis">${kpis.map(([v, l]) => `<div><strong>${escapeText(v)}</strong><span>${escapeText(l)}</span></div>`).join("")}</div>
    <p>${zh ? "AI 很愿意推荐它，但 671 条引用里官网占 0 条：推荐在，解释权不在。完整报告有分 AI、分问题类型、引用清单、28 个数字的解释和 5 张行动卡。" : "AI recommends it readily, yet none of the 671 citations comes from its own site: the recommendation is there, the sourcing is not. The full report breaks results down by AI and question type, with the citation list, 28 figures explained, and 5 action cards."}</p>
    <p><a class="btn btn-primary" href="${prefix}/case/bank">${zh ? "看完整真实案例" : "Read the full real case"}</a></p>
  </section>`;
}

function pricingSummary(text, lang) {
  const zh = lang !== "en";
  const prefix = langPrefix(lang);
  const cards = [...text.plans, text.once].map((plan) => `<article class="price-summary-card"><p class="tier">${escapeText(plan.name)}</p><p class="amt">${escapeText(plan.amount)} <span>${escapeText(plan.unit)}</span></p>${plan.pitch ? `<p>${escapeText(plan.pitch)}</p>` : ""}</article>`).join("");
  return `<section id="pricing" class="wrap section pricing-summary">
    <h2>${escapeText(text.pricingTitle)}</h2>
    <p>${zh ? "免费检测不用注册。持续监测四档，另有按次诊断；年付省 15%。" : "The free check needs no account. Four monitoring plans plus a one-time diagnosis; yearly billing saves 15%."}</p>
    <div class="pricing-summary__grid">${cards}</div>
    <p><a class="btn btn-primary" href="${prefix}/pricing">${zh ? "看定价详情" : "See pricing details"}</a></p>
  </section>`;
}

function pricingPage(text, lang) {
  const zh = lang !== "en";
  const prefix = langPrefix(lang);
  const faq = text.faq.filter((item) => /锁住|locked|区别|difference|保存|store/i.test(item.q));
  return `<section class="wrap section pricing-page">
    <p class="kicker">${zh ? "定价" : "Pricing"}</p>
    <h1>${zh ? "先免费测一次，再决定要不要持续监测" : "Check free first, then decide on monitoring"}</h1>
    <p>${zh ? "免费检测不用注册，约 1 分钟、免费 3 次/天。建监测项目需要先免费注册，新项目先试用 7 天。" : "The free check needs no account, takes about 1 minute, and allows 3 checks a day. Monitoring projects need a free account and start with a 7-day trial."}</p>
    <div class="billing-toggle" role="group" aria-label="${zh ? "付费周期" : "Billing period"}">
      <button type="button" data-billing="monthly" aria-pressed="true">${zh ? "月付" : "Monthly"}</button>
      <button type="button" data-billing="annual" aria-pressed="false">${zh ? "年付（省 15%）" : "Yearly (save 15%)"}</button>
    </div>
    ${pricingBoard({
      plans: text.plans.map((plan) => ({ ...plan, buyLabel: text.buyLabel, buyHint: text.buy.hint, openMail: text.buy.openMail })),
      once: { ...text.once, buyLabel: text.buyLabel, buyHint: text.buy.hint, openMail: text.buy.openMail },
      compare: text.compare,
      lang,
    })}
    <p class="quota">${escapeText(text.pricingNote)}</p>
    <section class="pricing-refund">
      <h2>${zh ? "退款口径" : "Refunds"}</h2>
      <p>${zh ? "首次订阅付款后 14 天内尚未使用付费额度、未运行付费监测，可申请全额退款；已使用周期不按剩余天数退。按次诊断尚未开始或因我们的原因未能交付，可全额退款；付款后 7 天内买订阅可抵扣按次金额（同币种、只抵一次、不超过首期价）。" : "First subscription: full refund within 14 days if no paid credits were used and no paid monitoring ran; used periods are not refunded by remaining days. A one-time diagnosis not yet started, or undeliverable due to us, is fully refundable; its fee credits toward a subscription bought within 7 days (same currency, once, capped at the first period)."}</p>
      <p><a href="${prefix}/refund">${zh ? "看完整退款说明" : "Read the full refund policy"}</a></p>
    </section>
    <section id="faq" class="pricing-faq">
      <h2>${escapeText(text.faqTitle)}</h2>
      ${faq.map((item) => `<details><summary>${escapeText(item.q)}</summary><p>${escapeText(item.a)}</p></details>`).join("")}
    </section>
  </section>
  ${finalCta(lang, prefix)}`;
}

function numberedItems(items) {
  return items.map((item, index) => {
    const title = Array.isArray(item) ? item[0] : item;
    const detail = Array.isArray(item) ? item[1] : "";
    return `<li class="limit-item"><span class="step-index">${String(index + 1).padStart(2, "0")}</span><span><strong>${escapeText(title)}</strong>${detail ? ` ${escapeText(detail)}` : ""}</span></li>`;
  }).join("");
}

function homeLimits(text, lang) {
  const refuse = text.refuseItems?.length
    ? `<aside class="limit-refuse"><h3>${escapeText(text.refuseTitle)}</h3><ul>${text.refuseItems.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul></aside>`
    : "";
  return `<section class="wrap section home-limits">
    <div class="home-limits__grid">
      <section id="scope">
        <h2>${escapeText(text.scopeTitle)}</h2>
        <p>${escapeText(text.scopeBody)} ${lang === "en" ? "How answers are collected, and what each metric means, is on the methodology page." : "怎么测、每个数字是什么意思，见方法论页。"}</p>
        <ul class="limit-list">${numberedItems(text.scopeItems || [])}</ul>
        <p>${escapeText(text.scopeNote)}</p>
        <p><a href="${langPrefix(lang)}/methodology">${lang === "en" ? "Read the methodology" : "看方法论"}</a></p>
        <h3>${escapeText(text.checksTitle)}</h3>
        <ul class="limit-list">${numberedItems(text.checkItems || [])}</ul>
        ${refuse}
      </section>
      <section id="honesty">
        <h2>${escapeText(text.honestyTitle)}</h2>
        <ul class="limit-list">${numberedItems(text.honesty || [])}</ul>
      </section>
    </div>
  </section>`;
}

function present(report, text) {
  if (!report) return "";
  return reportView({
    ...report,
    title: report.title || text.resultTitle,
    reminder: report.reminder || text.resultReminder,
    partialNote: report.partial ? text.partial : (report.partialNote || ""),
    labels: { ...text.labels, ...(report.labels || {}) },
  });
}

function providerChecks(providers, lang, name = "providers") {
  return providers.map((item) => `<label class="check-line"><input type="checkbox" name="${name}" value="${escapeText(item.id)}"> ${escapeText(lang === "en" ? item.name.en : item.name.zh)}</label>`).join("");
}

function providerSelect(providers, lang) {
  const options = providers.map((item) => `<option value="${escapeText(item.id)}">${escapeText(lang === "en" ? item.name.en : item.name.zh)}</option>`).join("");
  return `<label>${escapeText(lang === "en" ? "Which AI" : "问哪一家")}<select name="provider" required>${options}</select></label>`;
}

function closedNote(open, text) {
  return open ? "" : `<p class="reminder" data-component="tool-closed">${escapeText(text.toolClosed)}</p>`;
}

function fields(open, inner) {
  return open ? inner : `<fieldset class="tool-planned" disabled>${inner}</fieldset>`;
}

export function renderPage({ lang, nonce, report = null, error = "", mention = null, sample = null, providers = [], citationProviders = [], crawlerTool = false, page = "home" }) {
  const text = copy(lang);
  const site = origin();
  const prefix = langPrefix(lang);
  const home = `${prefix}/`;
  const sampleHref = `${prefix}/case/bank`;
  const onTools = page === "tools";
  const onPricing = page === "pricing";
  const here = onTools ? `${prefix}/tools` : onPricing ? `${prefix}/pricing` : (sample ? sampleHref : home);
  const bareHere = onTools ? "/tools" : onPricing ? "/pricing" : "/";
  const switchPaths = { zh: bareHere, tw: `/tw${bareHere === "/" ? "/" : bareHere}`, en: `/en${bareHere === "/" ? "/" : bareHere}` };
  const onSample = Boolean(sample);
  const link = (hash) => (hash.startsWith("/") ? hash : (onSample ? `${home}${hash}` : hash));
  const ui = {
    errors: text.errors,
    steps: text.steps,
    busy: text.form.busy,
    submit: text.form.submit,
    resultTitle: text.resultTitle,
    reminder: text.resultReminder,
    partial: text.partial,
    recheck: text.recheck,
    recheckNote: text.recheckNote,
    gone: text.gone,
    still: text.still,
    print: text.print,
    downloadJson: text.downloadJson,
    importCompare: text.importCompare,
    importBad: text.importBad,
    compareTitle: text.compareTitle,
    monitorLabels: text.monitor,
    budget: text.errors.budget,
    monitorInput: text.errors["monitor-input"],
    monitorLimit: text.monitorLimit,
    labels: text.labels,
  };
  const ld = jsonLd({
    lang,
    site,
    faq: text.faq,
    description: text.meta.description,
  });
  const errorHtml = error
    ? `<p class="form-error" role="alert">${escapeText(text.errors[error] || text.errors.unreachable)}</p>`
    : "";
  const sampleHtml = sample
    ? `<div class="phase-switch" data-component="recheck">
        <button type="button" data-phase="before" aria-pressed="true">${escapeText(text.phaseBefore)}</button>
        <button type="button" data-phase="after" aria-pressed="false">${escapeText(text.phaseAfter)}</button>
      </div>
      <div data-phase-panel="before">${present(sample.before, text)}</div>
      <div data-phase-panel="after" hidden>${present(sample.after, text)}</div>`
    : "";

  const pageTitle = onPricing
    ? (lang === "en" ? "Pricing · Chengjian" : "定价 · 澄见")
    : onTools
    ? (lang === "en" ? "Free tools · Chengjian" : "免费工具 · 澄见")
    : onSample
    ? (lang === "en" ? "Real case · Chengjian" : "真实案例 · 澄见")
    : text.meta.title;
  const pageDescription = onPricing
    ? (lang === "en" ? "Chengjian pricing: four monitoring plans, a one-time diagnosis, refunds and billing notes." : "澄见定价：四档持续监测、按次诊断、退款口径与付款说明。")
    : onSample
    ? (lang === "en"
      ? "A real GEO diagnosis of a major state-owned bank."
      : "某国有大行真实 GEO 诊断，数字实测。")
    : text.meta.description;
  const ogImage = onSample ? "" : `<meta property="og:image" content="${site}/og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="澄见">`;

  return `<!DOCTYPE html>
<html lang="${text.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(pageTitle)}</title>
  <meta name="description" content="${escapeText(pageDescription)}">
  <link rel="canonical" href="${site}${here}">
  <link rel="alternate" hreflang="zh-Hans" href="${site}${switchPaths.zh}">
  <link rel="alternate" hreflang="zh-Hant" href="${site}${switchPaths.tw}">
  <link rel="alternate" hreflang="en" href="${site}${switchPaths.en}">
  <link rel="alternate" hreflang="x-default" href="${site}${switchPaths.zh}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#0d1014">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeText(pageTitle)}">
  <meta property="og:description" content="${escapeText(pageDescription)}">
  <meta property="og:url" content="${site}${here}">
  ${ogImage}
  <meta property="og:locale" content="${lang === "en" ? "en_US" : lang === "tw" ? "zh_TW" : "zh_CN"}">
  <meta property="og:locale:alternate" content="${lang === "en" ? "zh_CN" : "en_US"}">
  ${ICON_LINKS}
  <link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
  <script type="application/ld+json" nonce="${escapeText(nonce)}">${ld}</script>
</head>
<body>
  <a class="skip" href="${onSample ? "#sample" : onTools ? "#monitor" : onPricing ? "#main" : "#diagnose"}">${escapeText(onTools || onPricing ? (lang === "en" ? "Skip to content" : "跳到正文") : text.skip)}</a>
  <div class="topbar" aria-hidden="true"></div>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${home}">
        ${brandMark("brand-mark", 28)}
        <span class="brand-name">澄见</span>
        <span class="brand-sub">${lang === "en" ? "Check" : "诊断"}</span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
      <nav class="nav" id="site-nav" aria-label="${lang === "en" ? "Sections" : "页内"}">
        ${siteNav(text, onPricing ? "pricing" : onTools ? "tools" : "home")}
      </nav>
      ${langSwitch(lang, switchPaths)}
      <a class="btn btn-primary header-check" href="${home}#diagnose">${escapeText(lang === "en" ? "Free check" : "免费检测")}</a>
    </div>
  </header>
  <main id="main">
    ${onTools || onPricing ? "" : `<section class="hero" aria-labelledby="hero-title">
      <div class="wrap hero-grid hero-grid--center">
      <div class="hero-copy">
        <p class="kicker">${escapeText(text.hero.eyebrow)}</p>
        <h1 id="hero-title">${heroHeading(text.hero.title, text.hero.mark)}</h1>
        <p class="lede promise">${escapeText(text.hero.promise)}</p>
        <form id="diagnose" class="check-form hero-check" method="post" action="/api/check" accept-charset="utf-8">
          <input type="hidden" name="lang" value="${lang}">
          <label class="hero-brand">${escapeText(text.form.brand)}
            <input name="brand" required maxlength="40" autocomplete="organization" placeholder="${escapeText(text.form.brandHint)}">
          </label>
          <div class="hero-form-row">
            <label class="hero-url">${escapeText(text.form.url)}
              <input name="url" type="url" required inputmode="url" autocomplete="url" placeholder="${escapeText(lang === "en" ? "https://your-site.com/" : "https://你的网站.com/")}" maxlength="2000">
            </label>
            <button class="btn btn-primary" type="submit">${escapeText(text.form.submit)}</button>
          </div>
          <details class="content-step">
            <summary>${lang === "en" ? "Content suggestions (optional)" : "内容建议（可选）"}</summary>
            <label>${escapeText(text.form.description)}
              <textarea name="description" maxlength="600" rows="4" placeholder="${escapeText(text.form.descriptionHint)}"></textarea>
            </label>
            <label>${escapeText(text.form.audience)}
              <input name="audience" maxlength="200" placeholder="${escapeText(text.form.audienceHint)}">
            </label>
            <label>${escapeText(text.form.questions)}
              <textarea name="questions" rows="4" placeholder="${escapeText(text.form.questionsHint)}"></textarea>
            </label>
            <p>${escapeText(text.hero.lede)}</p>
          </details>
          <p class="hero-notes">${escapeText(text.hero.notes)}</p>
          ${(() => { const bank = bankStats(); const fmt = (n) => n.toLocaleString("en-US"); return `<p class="hero-bank"><strong>${lang === "en" ? `A 10,000+ buyer-question bank` : "万级买家问题库，选行业就能开始监测"}</strong> · ${lang === "en" ? `${bank.industries.length} industries, ${fmt(bank.baseTotal)} hand-written base questions × market / budget / scenario variables = ${fmt(bank.variantTotal)} question variants` : `${bank.industries.length} 个行业、${fmt(bank.baseTotal)} 道手写基础问题 × 市场/预算/场景变量 = ${fmt(bank.variantTotal)} 种问法`}（${bank.industries.map((item) => lang === "en" ? item.en : item.zh).join(lang === "en" ? ", " : "、")}）</p>`; })()}
          <p class="hero-links"><a href="${sampleHref}">${escapeText(text.form.sample)}</a></p>
          ${errorHtml}
        </form>
      </div>
      </div>
      <div class="wrap hero-product">${heroPreview(lang)}</div>
      <p class="hero-photo-credit">${lang === "en" ? "Photo: " : "照片来源："}<a href="https://www.pexels.com/photo/modern-minimalist-home-office-setup-with-sunlight-31726553/" rel="noopener">AEN Studio / Pexels</a></p>
    </section>
    ${dataStrip(lang)}
    <div class="logo-band wrap">
      ${platformWall(text, lang === "en" ? "en" : "zh")}
    </div>
    <section class="steps wrap" aria-label="${lang === "en" ? "Three steps" : "三步"}">
      ${text.homeSteps.map(([index, title, body]) => `<article class="step"><p class="step-index">${escapeText(index)}</p><h2>${escapeText(title)}</h2><p>${escapeText(body)}</p></article>`).join("")}
    </section>`}
    ${onTools || onPricing ? "" : `<div id="result" class="wrap result" aria-live="polite">${report ? present(report, text) : mention ? `<section class="report" data-component="report">${mentionReport(mention)}</section>` : ""}</div>
    ${sampleHtml ? `<section id="sample" class="wrap section">${sampleHtml}</section>` : ""}
    ${visualStory(lang)}
    ${homeSample(lang)}
    ${checklistHook(lang)}`}
    ${onTools ? `<section id="can-do" class="section">
      <div class="wrap">
        <h2>${escapeText(text.featuresTitle)}</h2>
        <p>${escapeText(text.featuresLead)}</p>
      </div>
      <div class="wrap showcases band">
        ${featureShowcases(text, lang, crawlerTool)}
      </div>
      <div class="wrap">
        ${featureGrid(text, lang, crawlerTool)}
      </div>
    </section>
    <section id="monitor" class="wrap section">
      <h2>${escapeText(text.monitorTitle)}</h2>
      <p>${escapeText(text.monitorLead)}</p>
      <form id="monitor-form" class="check-form" method="post" action="/api/monitor" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(text.monitor.brand)}
          <input name="brand" required maxlength="40" autocomplete="organization">
        </label>
        <label>${escapeText(text.monitor.aliases)}
          <input name="aliases" maxlength="200" placeholder="${escapeText(text.monitor.aliasesHint)}">
        </label>
        <label>${escapeText(text.monitor.competitors)}
          <input name="competitors" maxlength="160" placeholder="${escapeText(text.monitor.competitorsHint)}">
        </label>
        <label>${escapeText(text.monitor.domain)}
          <input name="domain" maxlength="200" placeholder="example.com" inputmode="url">
        </label>
        <label>${escapeText(text.monitor.country)}
          <input name="country" maxlength="60" placeholder="${lang === "en" ? "Germany" : "德国"}">
        </label>
        <label>${escapeText(text.monitor.language)}
          <input name="language" maxlength="40" placeholder="${lang === "en" ? "German" : "德语"}">
        </label>
        <label>${escapeText(text.monitor.questions)}
          <textarea name="questions" required rows="3" maxlength="400" placeholder="${escapeText(text.monitor.questionsHint)}"></textarea>
        </label>
        <button class="btn btn-primary" type="submit">${escapeText(text.monitor.submit)}</button>
        <p class="quota">${escapeText(text.monitor.privacy)}</p>
      </form>
      <div id="monitor-out" class="result" data-tool-out aria-live="polite"></div>
    </section>
    <section id="geo" class="wrap section">
      <h2>${escapeText(text.tools.geoTitle)}</h2>
      <p>${escapeText(text.tools.geoLead)}</p>
      <form id="geo-form" class="check-form" data-tool="geo" method="post" action="/api/geo" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(text.monitor.brand)}<input name="brand" required maxlength="40"></label>
        <label>${escapeText(text.monitor.competitors)}<input name="competitors" maxlength="160" placeholder="${escapeText(text.monitor.competitorsHint)}"></label>
        <label>${escapeText(text.monitor.questions)}<textarea name="questions" required rows="3" maxlength="400" placeholder="${escapeText(text.monitor.questionsHint)}"></textarea></label>
        <input type="hidden" name="repeats" value="3">
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    <section id="citations" class="wrap section">
      <h2>${escapeText(text.tools.citeTitle)}</h2>
      <p>${escapeText(text.tools.citeLead)}</p>
      <form id="cite-form" class="check-form" data-tool="citations" method="post" action="/api/citations" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(text.monitor.domain)}<input name="domain" required maxlength="200" placeholder="example.com"></label>
        <label>${escapeText(text.monitor.questions)}<textarea name="questions" required rows="3" maxlength="400"></textarea></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    ${crawlerTool ? `<section id="crawlers" class="wrap section">
      <h2>${escapeText(text.tools.crawlerTitle)}</h2>
      <p>${escapeText(text.tools.crawlerLead)}</p>
      <form id="crawler-form" class="check-form" data-tool="crawlers" method="post" action="/api/crawlers" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(text.form.url)}<input name="url" type="url" required placeholder="https://example.com/" maxlength="2000"></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>` : ""}
    <section id="botcheck" class="wrap section">
      <h2>${escapeText(text.tools.botTitle)}</h2>
      <p>${escapeText(text.tools.botLead)}</p>
      <form id="bot-form" class="check-form" data-tool="bots" method="post" action="/api/bots" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(lang === "en" ? "IP or log lines" : "IP 或访问日志")}<textarea name="text" required rows="5" maxlength="60000" placeholder="${escapeText(text.tools.botHint)}"></textarea></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.botSubmit)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    <section id="prompts" class="wrap section">
      <h2>${escapeText(text.tools.promptTitle)}</h2>
      <p>${escapeText(text.tools.promptLead)}</p>
      <form id="prompt-form" class="check-form" data-tool="prompts" method="post" action="/api/prompts" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(text.tools.topic)}<input name="topic" required maxlength="80"></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    <section id="intent" class="wrap section">
      <h2>${escapeText(text.tools.intentTitle)}</h2>
      <p>${escapeText(text.tools.intentLead)}</p>
      <form id="intent-form" class="check-form" data-tool="intent" method="post" action="/api/intent" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(text.monitor.questions)}<textarea name="questions" required rows="4" maxlength="700"></textarea></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    <section id="sentiment" class="wrap section">
      <h2>${escapeText(text.features.find((item) => item.id === "sentiment").title)}</h2>
      <p>${escapeText(text.features.find((item) => item.id === "sentiment").detail)}</p>
      <form id="sentiment-form" class="check-form" data-tool="sentiment" method="post" action="/api/sentiment" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang}">
        <label>${escapeText(text.monitor.brand)}<input name="brand" required maxlength="40"></label>
        <label>${escapeText(text.monitor.questions)}<textarea name="questions" rows="3" maxlength="120" placeholder="${escapeText(text.monitor.questionsHint)}"></textarea></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>` : ""}
    ${onPricing ? pricingPage(text, lang) : ""}
    ${onTools || onPricing ? "" : `${homeLimits(text, lang)}
    ${pricingSummary(text, lang)}
    <section id="faq" class="wrap section">
      <h2>${escapeText(text.faqTitle)}</h2>
      ${text.faq.slice(0, 3).map((item) => `<details><summary>${escapeText(item.q)}</summary><p>${escapeText(item.a)}</p></details>`).join("")}
      <p><a href="${prefix}/faq">${lang === "en" ? "More questions" : "更多问答"}</a> · <a href="${prefix}/pricing#faq">${lang === "en" ? "Pricing questions" : "定价问答"}</a></p>
    </section>
    ${finalCta(lang, prefix)}`}
  </main>
  ${onTools || onPricing ? "" : `<a class="sticky-check" data-sticky-check href="#diagnose">${escapeText(lang === "en" ? "Free check" : "免费检测")}</a>`}
  ${siteFooter({ lang, text, home, here, sampleHref, crawlerTool })}
  <script type="application/json" id="ui-strings">${JSON.stringify(ui).replace(/</g, "\\u003c")}</script>
  <script nonce="${escapeText(nonce)}">
    document.addEventListener("submit", function (event) {
      var form = event.target;
      if (!form || !form.getAttribute) return;
      var id = form.id || "";
      if (id !== "diagnose" && id !== "monitor-form" && !form.hasAttribute("data-tool")) return;
      event.preventDefault();
      window.setTimeout(function () {
        if (form.getAttribute("data-handled") === "1") return;
        var slot = form.parentNode && form.parentNode.querySelector("[data-tool-out]");
        if (!slot) slot = document.getElementById("result");
        if (!slot || slot.querySelector("[data-fallback]")) return;
        var note = document.createElement("p");
        note.className = "form-error";
        note.setAttribute("data-fallback", "1");
        note.setAttribute("role", "alert");
        note.textContent = ${JSON.stringify(lang === "en" ? "The page script did not finish this submit. Refresh and try again." : lang === "tw" ? "頁面腳本沒有完成這次提交。請重新整理後再試。" : "页面脚本没有完成这次提交。请刷新后再试。")};
        slot.appendChild(note);
      }, 0);
    }, true);
  </script>
  <script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js?v=20261220c"></script>
</body>
</html>`;
}

function contactPanel(text, lang = "zh") {
  const zh = text.lang !== "en";
  const prefix = lang === "en" ? "/en" : lang === "tw" ? "/tw" : "";
  return `<div class="buy-panel contact-panel" data-component="contact-panel">
    <p>${zh ? "在首页留资（手机 / 微信 / 邮箱任填一个），我们会联系你。" : "Leave a mobile, WeChat, or email on the homepage and we will reach out."}</p>
    <p><a class="btn btn-secondary" href="${prefix}/#checklist">${zh ? "去首页留资联系" : "Leave contact details"}</a></p>
  </div>`;
}

const ASK_AIS = [
  { name: "ChatGPT", file: "openai.svg", href: (q) => `https://chatgpt.com/?q=${q}` },
  { name: "Claude", file: "claude.svg", href: (q) => `https://claude.ai/new?q=${q}` },
  { name: "Perplexity", file: "perplexity.svg", href: (q) => `https://www.perplexity.ai/search?q=${q}` },
  { name: "Google", file: "google.svg", href: (q) => `https://www.google.com/search?udm=50&q=${q}` },
  { name: "Grok", file: "grok.svg", href: (q) => `https://grok.com/?q=${q}` },
];

const DOCS = {
  about: {
    zh: {
      title: "关于澄见",
      description: "澄见帮外贸公司看买家向 AI 提问时会不会提到自己的品牌，以及网页该改哪一句。",
      blocks: [
        { p: "澄见帮外贸公司看一件事：买家向 AI 提问时，会不会提到你的品牌，以及你的网页该改哪一句。" },
        { h: "给谁用", p: "适合自己做外贸、或帮工厂做外贸的中小公司。中文买家和海外买家常用的 AI，都在这次能问到的范围里。" },
        { h: "你会拿到什么", p: "先做一次免费检测，看到该改的地方。改完网页，可以再测一次，看那些地方变了没有。" },
      ],
    },
    en: {
      title: "About Chengjian",
      description: "Chengjian shows a foreign-trade company whether AI mentions its brand, and which sentence on the page to change.",
      blocks: [
        { p: "Chengjian shows a foreign-trade company one thing: when a buyer asks an AI, does your brand come up, and which sentence on your page should change." },
        { h: "Who it is for", p: "It is for smaller companies that export, and for people who export for a factory. The AIs Chinese buyers and overseas buyers use are both in reach." },
        { h: "What you get", p: "Start with a free check and see what to change. After you edit the page, check once more and see what moved." },
      ],
    },
  },
  contact: {
    zh: {
      title: "联系澄见",
      description: "在首页留资，写下品牌、网址和想查的问题。",
      blocks: [
        { p: "想问怎么用，在首页留资入口留下手机、微信或邮箱，并写清品牌、网址和问题，我们会联系你。" },
      ],
    },
    en: {
      title: "Contact",
      description: "Leave your contact details with the brand, URL, and questions.",
      blocks: [
        { p: "To ask how to use this, leave a mobile, WeChat, or email via the homepage form with the brand, URL, and questions, and we will reach out." },
      ],
    },
  },
  geo: {
    zh: {
      title: "什么是 GEO？",
      description: "GEO 是让 AI 在回答买家问题时能提到你的品牌、用到你的网页。",
      blocks: [
        { p: "GEO 是让 AI 在回答买家问题时，能提到你的品牌，也能用到你的网页。" },
        { p: "买家现在会直接问 AI「哪家工厂做这个」。网页如果没写清你卖什么、卖给谁，AI 就很难提到你。" },
        { p: "澄见把这一次的回答，和网页上该改的句子，交给你。它不是一块一直挂着的数字盘。" },
      ],
    },
    en: {
      title: "What is GEO?",
      description: "GEO is getting an AI to mention your brand and use your page when a buyer asks a question.",
      blocks: [
        { p: "GEO means an AI mentions your brand, and can use your page, when a buyer asks a question." },
        { p: "Buyers now ask an AI which factory makes the product. If the page does not say what you sell and who you sell it to, the AI has little to go on." },
        { p: "Chengjian hands you this answer, and the sentence on the page to change. It is not a board of numbers that stays on all day." },
      ],
    },
  },
  how: {
    zh: {
      title: "澄见怎么用",
      description: "填网址，看该改哪一句，再用买家的问题问一次，改完再测。",
      blocks: [
        { h: "四步", items: [
          "在首页填你的网址，开始免费检测。",
          "看标题、简介，以及该改的那几句。",
          "用品牌词、引用页面、提示词这些工具，用买家会问的话再问一次。",
          "改完网页，过一阵再测一次。",
        ] },
      ],
    },
    en: {
      title: "How to use Chengjian",
      description: "Enter a URL, see which sentence to change, ask a buyer's question, then check again after the edit.",
      blocks: [
        { h: "Four steps", items: [
          "Enter your URL on the home page and start the free check.",
          "Read the title, the summary, and the sentences to change.",
          "Use the brand, cited-page, and question tools, and ask the question a buyer would ask.",
          "After you edit the page, wait, then check once more.",
        ] },
      ],
    },
  },
  guide: {
    zh: {
      title: "外贸公司 GEO 入门",
      description: "给外贸公司的一份短清单：英文页写清卖什么，把买家的问题写上页面。",
      blocks: [
        { p: "先改买家会打开的那一页，不必一次改完整站。" },
        { h: "可以照着做的几件事", items: [
          "英文产品页第一段就写清你卖什么、卖给谁。",
          "写上材质、认证、交期、起订量，只用你能负责的事实。",
          "把买家常问的问题写在页面上，用他们的原话。",
          "联系方式和公司介绍放在页脚，让人点得到。",
          "改完不要当天就下结论，过一阵再查一次。",
        ] },
      ],
    },
    en: {
      title: "GEO for an exporting company",
      description: "A short list for an exporting company: say what you sell, and put the buyer's questions on the page.",
      blocks: [
        { p: "Change the page a buyer would open. You do not have to redo the whole site at once." },
        { h: "A short list", items: [
          "The first paragraph of the English product page should say what you sell and who buys it.",
          "State materials, certificates, lead time, and the minimum order, and only facts you can stand behind.",
          "Put the questions buyers ask on the page, in their words.",
          "Put contact details and the company introduction in the footer, where a person can click them.",
          "Do not decide the same day you edit. Wait, then check once more.",
        ] },
      ],
    },
  },
  faq: {
    zh: { title: "常见问题", description: "免费检测、价格和保存方式。", blocks: [] },
    en: { title: "Questions", description: "The free check, the prices, and what is saved.", blocks: [] },
  },
  compare: {
    zh: {
      title: "一次报告，和一块数字盘",
      description: "澄见是一次报告加一次复测。数字盘适合想长期盯着变化的团队。",
      blocks: [
        { p: "有的工具把每天的数字做成一块仪表盘，适合想长期盯着变化的团队。" },
        { p: "澄见是一次报告：看清这一页该改什么，改完再测一次。适合想先动手改网页的外贸公司。" },
        { p: "两边解决的问题不一样。选之前，先想你要的是一份能照着改的结果，还是一块天天看的数字盘。" },
      ],
    },
    en: {
      title: "One report, or a board of numbers",
      description: "Chengjian is one report and one more check. A dashboard suits a team that wants to watch numbers over time.",
      blocks: [
        { p: "Some tools turn each day's numbers into a dashboard. That suits a team that wants to watch change over time." },
        { p: "Chengjian is one report: see what to change on this page, edit it, then check once more. It suits an exporting company that wants to change the page first." },
        { p: "They answer different needs. Decide whether you want a result you can edit from, or a board of numbers you look at every day." },
      ],
    },
  },
  methodology: {
    zh: {
      title: "方法论：我们怎么测",
      description: "澄见每个 AI 的采集方式、采样次数、国家与语言如何注入、指标定义、额度权重和局限性。",
      blocks: [
        { p: "这页讲清报告里的数字是怎么来的。测的不是你在 ChatGPT 网页里看到的原样，而是通过各家官方 API 以目标国买家身份提问得到的结果；两者会有差异，差异本身也写在下面。" },
        { h: "问哪些 AI，怎么问", items: [
          "共 7 家：ChatGPT、Perplexity、Gemini、DeepSeek（deepseek-flash）、豆包（doubao-seed-evolving）、通义千问（qwen-plus）、智谱 GLM（glm-4-flash）。报告中标注每家实际测试的模型型号。实际能选哪几家，取决于我们为哪几家配好了接口；没配好的不会出现在选择里。",
          "联网搜索型：Perplexity、Gemini（Google 搜索 grounding），以及模型名带 search 的 ChatGPT。这类回答会联网并带引用来源。",
          "模型记忆型：普通 ChatGPT、DeepSeek、豆包、通义千问、智谱 GLM。这类回答来自模型训练记忆，不联网、没有引用，反映的是 AI「记住的你」，不是它上网查到的你。",
          "我们不提供 Google AI Overviews、AI Mode、Bing、Claude、Grok 的监测。外贸买家在 Google 上看到的 AI 摘要不在本报告范围内。",
        ] },
        { h: "国家与语言如何注入", p: "项目里填的目标国家和语言会以买家身份注入提问（系统提示：你是在该国采购的买家，考虑运费、认证、起订量、交期，并用该语言回答），问题原文不改。报告会保存每次提问的国家、语言和注入文本，原始答案里可查。这是身份注入，不是当地 IP 实测：同一问题在当地真实用户界面里的答案可能不同。" },
        { h: "采样次数", p: "付费监测每个问题在每家 AI 上每轮采样 3 次，报告的百分比是这 3 次（及历史轮次）的聚合，并标注样本量。单次回答波动很大，只看一次容易误判。免费工具每个问题只问一次，结果页会标明。" },
        { h: "指标定义", items: [
          "可见度：提到品牌的回答占全部回答的比例。",
          "声量份额：品牌提及次数占全部被监测品牌（你加竞品）提及次数的比例。同一条回答里出现 3 个竞品，竞品提及记 3 次。",
          "平均提及位置：只统计提到品牌的回答，品牌第一次出现时在被监测品牌（你加竞品）中的名次取平均，1 表示最先被提到；没被提到的回答不计入，也不会算成最后一名。报告头条、按 AI 拆分、竞品对照和趋势都给这个数并标注样本量。",
          "情感：优先用一个便宜的模型对提到品牌的那句话做正/中/负判定，判定句必须能在原文里对上；没有可用模型、模型调用失败或超过每轮判定上限时，回退到外贸/B2B 词表关键词判定（靠谱、交期短、reliable 等为正面；不靠谱、交期久、poor quality 等为负面）。每条结果都标注是模型判定还是词表判定，原始句子一并展示。模型判定也会误判反讽和上下文，请结合原句看。情感判定不另收额度。",
          "首位提及率与前三提及率：品牌在被监测品牌中第一个被提到、或进入前三的回答，占全部采样回答的比例（分母含没提到你的回答），竞品同口径，趋势按天给出。",
          "按买家意图拆分：每个问题归一个主意图——品类发现、选型推荐、规格认证、交易条件、品牌信任、竞品对比。系统按关键词自动分类，你可在项目页手动改，手动优先；报告按意图拆可见度、平均位置、首位/前三率，并指出最弱的一类。自动分类会误判，样本少的类别请结合问题清单看。",
          "品牌感知属性：从提到品牌（或竞品）的句子里提取性价比、认证、交期、质量、服务响应、起订灵活、工厂实力、出口经验八类属性并分正负。优先用与情感判定相同的便宜模型通道提取（同上限、不另收额度），没有模型时用词表匹配，报告标注方式并展示例句。属性词频反映 AI 怎么描述你，不等于真实口碑。",
          "事实准确率：你填写品牌事实卡（认证、最小起订量、成立年份、工厂城市、交期、出口市场）后，系统核对 AI 提及句里可机械提取的说法（认证名称、起订量/年份/交期数字、工厂城市），给出准确率和误述清单（原句加正确值）。没填事实卡时该指标未启用，不编造数字；提取不到的说法不计入分母，所以准确率只覆盖可核对的那部分。",
          "情感按 AI 拆分与网站技术诊断：报告头条情感之外，按引擎拆分给出正/中/负计数；网站技术诊断（爬虫可达性、结构化数据、内容完整度等 12 项评分）可在项目页一键重查并与监测指标同页呈现，标注检查日期，过期结果不冒充实时。",
          "引用页面：联网型 AI 回答里引用的具体页面（URL 级），按被引次数排列，标出是你的网站、竞品网站还是第三方，并给出平均引用位置、首次/最近被引日期和每个问题引用了哪些页面。竞品网站按项目里登记的竞品域名识别，没登记的按第三方算。模型记忆型 AI 没有引用，这个指标对它们不适用，不会算成零分。",
          "引用覆盖率：联网型回答里至少引用了一次你的官网的回答占比，竞品同口径。它和引用份额不同：份额是被引页面里你的占比，覆盖率是买家看到的回答里有多少条真正用了你的页面。没有联网型回答时标注未测。",
          "被替代率与竞品胜出问题：竞品出现而你没出现的回答占全部回答的比例，并逐题列出缺席次数、胜出竞品和出现的 AI，按缺席次数排序。这是离询盘最近的缺口清单。",
          "未知竞品发现：从回答里用规则提取不在监测名单里的公司名（带行业后缀、至少在 2 条回答出现），列出频次和原句。它是候选名单，可能是真对手也可能只是被顺带提到；没加入名单的公司不进声量份额分母，报告会提醒这一点。",
          "信源权威分级：被引页面按百科、媒体、机构、自有官网、竞品官网、社交/问答、行业目录/平台、其他分类；百科+媒体+机构算权威信源，给出占全部被引和占第三方被引的比例。自有和竞品官网单独列，不算进权威占比。分类按域名规则，认不出的归其他。",
          "推荐理由拆分：把品牌感知属性里的正面提及归成价格/性价比、认证、交期、质量、服务、起订灵活、工厂实力、出口经验八类理由，你和竞品各按占比对比。理由来自提及句的属性提取（模型或词表，报告标注），反映 AI 怎么描述，不等于真实口碑。",
          "AI 引荐流量：官网埋点按访问来源域名识别从 AI 点进来的访问（chatgpt.com、perplexity.ai、gemini.google.com、copilot.microsoft.com、claude.ai、deepseek.com、豆包、Kimi、通义千问、腾讯元宝、文心一言、智谱清言等），与搜索、社交、直接打开、其他网站分开统计，给出按来源拆分和按天趋势。局限：有些浏览器和平台会剥掉来源（referrer），这部分识别不出来，所以 AI 引荐数是下限，只会少算不会多算。隐私：只存来源域名和计数，不存完整来源链接和参数，不存 IP 地址。没装埋点时标注未测，不编造。",
          "AI 爬虫计数：埋点请求里带 GPTBot、ClaudeBot、PerplexityBot、Bytespider 等已知 AI 爬虫标识的，单独计数，不算访客、不占访问额度。注意这只统计打到埋点入口的爬虫请求，你服务器日志里的全站爬虫量会比这个数大。",
          "样本稳定性：同一问题在同一家 AI 上重复采样时，结果一致（每次都提到或每次都没提到）的组占比；并给出可见度的粗略波动范围（约 ±1.96 个标准误）。一致率低或样本少时，单轮变化小于波动范围应先当作没变，结合多轮趋势判断。",
          "环比变化：以最近一次采样日为终点，本期为最近 7 天、上期为再往前 7 天，对比提及率、声量份额、平均位置和首位率的涨跌，并标注两期样本量。每期不到 10 条时标注样本少、只作参考；没有上期数据时标注未测。",
          "机会问题：竞品出现而你缺席的问题清单，按缺席次数排序，带胜出竞品、出现的 AI 和建议动作。它和被替代率是同一组数据的两种看法：被替代率是总占比，机会问题是逐题清单。",
          "机会清单（行动卡）：报告把误述、竞品胜出问题和负面说法整理成行动卡，按影响 × 工作量排序（影响大、工作量小、离询盘近的在前）。每张卡含证据及来源、编号步骤、可直接粘贴的改稿、预计工作量和执行人、预期收益及依据、验收标准、不改的风险和同口径复测安排。预期收益是按基线和竞品对照估算的目标，不是承诺；改稿里系统不知道的事实会标「需人工补充」，不会替你编造。",
          "高风险信源：被引页面中与已核对的误述（说错事实/过时信息）或负面提及句绑在一起的页面，按被引次数排序并标注风险类型和更正动作。绑定方式是同一条回答里同时出现误述原句（或负面句）和该引用；没有引用数据的回答无法绑定，不会硬凑。",
          "卖点传达率：你在品牌事实卡里填的卖点清单中，至少在一条提及回答里被 AI 说到的卖点占比，并逐个给出被提及次数和未传达清单。匹配按卖点原文和其中的关键词；没填卖点时未启用，不编造。",
          "对比胜出率：你和某个竞品同框出现的回答里，你排在该竞品之前的占比，逐竞品给出。它和首位率不同：首位率要求你在全部被监测品牌里第一个被提到，分母是全部回答；胜出率只看同框回答里你和单个竞品的先后。",
          "引用信源 Top：被引页面按被引次数排序，每条带分类标注（自有官网/竞品官网/百科/媒体/机构/社交问答/行业目录平台/其他），分类口径同信源权威分级。",
        ] },
        { h: "额度怎么算", items: [
          "额度按 AI 加权：DeepSeek、豆包、通义千问、智谱 GLM 每组 1 个；Gemini、普通 ChatGPT 每组 2 个；Perplexity 每组 3 个；联网版 ChatGPT 每组 4 个。",
          "一组 = 1 个问题在 1 家 AI 上采样 3 次，按权重的 2 倍收费（深采折扣：采样 3 次不收 3 倍）。整组都没有取得回答时不收费。",
          "定价页问题数（轻量 16、标准 120、进阶 403、企业 1,000）按 2 家中文 AI、每天查、每题采样 3 次估算：每题每月 2（权重）× 2（采样折扣）× 31 天 = 124 个额度。选更贵的 AI 或更多家，问题数相应减少；改成每周查，问题数更多。",
        ] },
        { h: "数据导出与计划中功能", items: [
          "报告可导出 CSV（含每条原始答案）和 PDF；标准版起可取报告数据 JSON，每月次数以定价页为准。",
          "CSV 可导入 Looker Studio 等看板工具；我们不提供 Looker Studio 官方连接器。",
          "MCP 接入在计划中，尚未开放，定价页会标明。访客埋点已支持 AI 引荐识别与 AI 爬虫分类计数，口径见上。",
        ] },
        { h: "局限性", items: [
          "API 回答与用户端界面回答不完全一致：模型版本、系统提示、地区和个性化都会影响结果。",
          "模型记忆型 AI 的答案更新慢，新品牌或刚改的网站可能很久不被提及，这不代表联网搜索里也找不到你。",
          "样本量有限时百分比波动大；请结合样本量看趋势，不要拿单日数字下结论。",
          "我们不保证 AI 一定提及、引用或推荐你的品牌，也不保证排名、流量或询盘结果。",
        ] },
      ],
    },
    en: {
      title: "Methodology: how we measure",
      description: "How Chengjian collects answers from each AI, sampling, country and language injection, metric definitions, credit weights, and limitations.",
      blocks: [
        { p: "This page explains where the numbers in a report come from. We do not reproduce exactly what you see in the ChatGPT web UI. We ask through each provider's official API as a buyer in your target country, and the differences are spelled out below." },
        { h: "Which AIs, and how we ask", items: [
          "Seven AIs: ChatGPT, Perplexity, Gemini, DeepSeek (deepseek-flash), Doubao (doubao-seed-evolving), Qwen (qwen-plus), and Zhipu GLM (glm-4-flash). Reports name the exact model tested. Which ones you can pick depends on which APIs we have configured; unconfigured AIs do not appear in the list.",
          "Search-backed: Perplexity, Gemini (Google Search grounding), and ChatGPT when the model name includes search. These answers use live web search and cite sources.",
          "Model-memory: regular ChatGPT, DeepSeek, Doubao, Qwen, and Zhipu GLM. These answers come from training memory, without live search or citations. They show what the AI remembers about you, not what it finds online.",
          "We do not monitor Google AI Overviews, AI Mode, Bing, Claude, or Grok. The AI summary a buyer sees on Google is outside this report.",
        ] },
        { h: "Country and language injection", p: "The target country and language in your project are injected as buyer context (a system instruction: you are a buyer sourcing in that country, consider shipping, certification, minimum order, and lead time, and answer in that language). Your question text is unchanged. Each stored answer keeps the country, language, and injected context, visible in the raw answers. This is identity injection, not a local-IP measurement: a real user in that country may see a different answer." },
        { h: "Sampling", p: "Paid monitoring samples each question 3 times per AI per run. Percentages aggregate those samples (and past runs) and show the sample size. A single answer is noisy. The free tool asks once, and says so on the result." },
        { h: "Metric definitions", items: [
          "Visibility: the share of answers that mention your brand.",
          "Share of voice: your brand mentions divided by all tracked-brand mentions (you plus competitors). Three competitors in one answer count as three competitor mentions.",
          "Average mention position: over answers that mention your brand only, the average rank of your brand's first mention among tracked brands (you plus competitors); 1 means named first. Answers that never mention you are excluded, not counted as last place. The headline, per-AI split, competitor comparison, and trend all show it with its sample size.",
          "Sentiment: a low-cost model judges the sentence that names your brand as positive, neutral, or negative, and the judged sentence must appear verbatim in the answer. When no model is configured, the call fails, or the per-run judging cap is hit, we fall back to keyword matching with a B2B / foreign-trade lexicon (reliable, short lead time, and similar count as praise; unreliable, poor quality, and similar count as criticism). Every result is labeled model-judged or lexicon-judged, with the original sentence shown. Model judging can still misread irony or context. Sentiment judging costs no extra credits.",
          "First-mention and top-3 rates: the share of ALL sampled answers (including answers that never mention you) where your brand is named first, or within the first three tracked brands. Competitors use the same denominator; the trend shows both by day.",
          "Buyer-intent split: each question gets one primary intent — category discovery, selection & recommendation, specs & certification, trade terms, brand trust, or competitor comparison. Classification is automatic by keywords and can be overridden per question on the project page (manual wins). The report splits visibility, average position, and first/top-3 rates by intent and names the weakest class. Auto-classification can mislabel; read small classes next to the question list.",
          "Brand-perception attributes: eight attribute classes (value, certification, lead time, quality, service, MOQ flexibility, factory scale, export experience) extracted from sentences naming the brand or a competitor, split positive/negative. Extraction prefers the same low-cost model channel as sentiment judging (same cap, no extra credits) and falls back to lexicon matching, labeled in the report with example sentences. Attribute frequency shows how AI describes you, not your real reputation.",
          "Fact accuracy: after you fill in a brand fact card (certifications, MOQ, founding year, factory city, lead time, export markets), mechanically extractable claims in mentioning sentences (certification names, MOQ/year/lead-time numbers, factory city) are checked against it, with an accuracy rate and a misstatement list (original sentence plus the correct value). Without a fact card the metric is not enabled and no number is invented; claims that cannot be extracted are excluded from the denominator.",
          "Sentiment by AI and site technical audit: beyond the headline sentiment, counts are split per engine. The site technical audit (12 checks including crawler access, structured data, and content completeness) can be re-run from the project page and sits next to the monitoring metrics with its check date; stale results are never presented as live.",
          "Cited pages: the exact pages (URL level) cited by search-backed AIs, ranked by citation count and marked as your site, a competitor site, or a third party, with average citation position, first/last cited dates, and which pages each question cited. Competitor sites are recognized from competitor domains registered on the project; unregistered ones count as third party. Model-memory AIs produce no citations, so this metric does not apply to them and is never scored as zero.",
          "Citation coverage: the share of search-backed answers that cite your site at least once, with competitors on the same denominator. It differs from citation share: share splits cited pages; coverage counts answers that actually used your pages. Labeled not measured when there are no search-backed answers.",
          "Substitution rate and competitor-win questions: the share of all answers where a competitor appears and you do not, listed per question with absence counts, winning competitors, and the AIs involved, ranked by absence. This is the gap list closest to inquiries.",
          "Untracked competitor discovery: company-like names extracted by rule from answers (industry suffix, in at least 2 answers) that are not on your tracking list, with frequency and the original sentence. It is a candidate list — real rivals or passing mentions. Companies off the list stay outside the share-of-voice denominator, and the report says so.",
          "Source authority tiers: cited pages classified as encyclopedia, media, institution, your site, competitor sites, social/Q&A, directories/platforms, or other. Encyclopedia + media + institution count as authoritative, shown as a share of all citations and of third-party citations. Your and competitor sites are listed separately and never inflate the authority share. Classification is by domain rules; unrecognized domains fall into other.",
          "Recommendation reasons: positive brand-perception attributes grouped into price/value, certification, lead time, quality, service, MOQ flexibility, factory scale, and export experience, compared as shares for you versus competitors. Reasons come from attribute extraction on mentioning sentences (model or lexicon, labeled in the report) and show how AI describes you, not your real reputation.",
          "AI referral traffic: the site tag recognizes visits arriving from AI answer engines by referrer domain (chatgpt.com, perplexity.ai, gemini.google.com, copilot.microsoft.com, claude.ai, deepseek.com, Doubao, Kimi, Qwen, Tencent Yuanbao, ERNIE Bot, Zhipu ChatGLM, and others), counted separately from search, social, direct, and other sites, with a per-source split and daily trend. Limitation: some browsers and platforms strip the referrer, so AI-referred visits are a floor — undercounted, never overcounted. Privacy: only the source domain and counters are stored, never full referrer URLs, parameters, or IP addresses. Labeled not measured until the tag is installed.",
          "AI crawler counting: tag requests carrying known AI crawler identifiers (GPTBot, ClaudeBot, PerplexityBot, Bytespider, and others) are counted separately, never as visitors and never against the visit quota. This only covers crawler requests that reach the tag endpoint; your server logs will show more crawler traffic site-wide.",
          "Sampling stability: among repeated samples of the same question on the same AI, the share of groups that agree every time (always mentioned or never), plus a rough swing range around visibility (about ±1.96 standard errors). When consistency is low or samples are few, treat moves inside the swing as no change and read them with the multi-run trend.",
          "Period-over-period change: anchored on the latest sampling day, the current period is the last 7 days and the previous period the 7 days before, comparing mention rate, share of voice, average position, and first-mention rate with both sample sizes shown. Under 10 answers per period it is labeled small-sample and indicative only; with no previous period it is labeled not measured.",
          "Opportunity questions: questions where a competitor appears and you are absent, ranked by absence count with winning competitors, the AIs involved, and a suggested action. Same data as the substitution rate, viewed per question instead of as one share.",
          "Opportunity list (action cards): misstatements, competitor-win questions, and negative statements are turned into action cards ranked by impact × effort (big impact, small effort, closest to an inquiry first). Each card carries evidence with its source, numbered steps, paste-ready drafts, effort and owner, expected benefit with its basis, acceptance checks, the risk of doing nothing, and a same-method retest plan. Expected benefits are targets estimated from the baseline and competitor comparison, not promises; facts the system does not know are marked as needing a human to fill in, never invented.",
          "Risky sources: cited pages tied to a checked misstatement (wrong fact or stale information) or a negative mentioning sentence, ranked by citation count with the risk type and a correction action. A page is tied when the same answer carries both the misstatement (or negative sentence) and that citation; answers without citations cannot be tied and are never forced.",
          "Selling-point delivery: of the selling points on your brand fact card, the share said at least once in answers that mention you, with per-point counts and the not-delivered list. Matching uses the point text and its keywords; not enabled until you fill in selling points.",
          "Comparison win rate: in answers naming both you and a given competitor, how often you are named before that competitor, shown per rival. It differs from the first-mention rate, which requires you to lead every tracked brand over all answers; the win rate only compares order against one rival in shared answers.",
          "Top cited sources: cited pages ranked by citation count, each labeled by class (your site, competitor sites, encyclopedia, media, institution, social/Q&A, directories/platforms, other), using the same classification as source authority tiers.",
        ] },
        { h: "How credits work", items: [
          "Credits are weighted by AI: DeepSeek, Doubao, Qwen, and Zhipu GLM cost 1 per group; Gemini and regular ChatGPT cost 2; Perplexity costs 3; search-backed ChatGPT costs 4.",
          "One group is one question sampled 3 times on one AI, charged at 2x the weight (a deep-sampling discount: 3 samples do not cost 3x). A group with no successful answer is not charged.",
          "The published question counts (Lite 16, Standard 120, Premium 403, Enterprise 1,000) assume 2 Chinese AIs checked daily with 3 samples per question: 2 (weights) x 2 (sampling factor) x 31 days = 124 credits per question a month. Pricier or more AIs mean fewer questions; weekly checks allow more.",
        ] },
        { h: "Exports and planned features", items: [
          "Reports export as CSV (including every raw answer) and PDF. Standard and above can fetch report data as JSON, up to the monthly count on the pricing page.",
          "The CSV can be imported into Looker Studio or another board. We do not provide an official Looker Studio connector.",
          "An MCP connection is planned and not open yet; the pricing page labels it as such. The visit tag already supports AI-referral recognition and AI-crawler classification, as defined above.",
        ] },
        { h: "Limitations", items: [
          "API answers differ from consumer-UI answers: model version, system prompts, region, and personalization all matter.",
          "Model-memory AIs update slowly. A new brand or a recently edited site may go unmentioned for a long time, which does not mean live search cannot find you.",
          "With small samples, percentages swing. Read trends together with the sample size; do not decide on one day's number.",
          "We do not guarantee that an AI will mention, cite, or recommend your brand, or guarantee rankings, traffic, or inquiries.",
        ] },
      ],
    },
  },
  privacy: {
    zh: {
      title: "隐私政策",
      description: "澄见收集哪些信息、为什么收集、保存多久，以及如何联系我们删除。",
      blocks: [
        { p: "生效日期：2026 年 12 月 31 日。本政策适用于澄见网站、免费检测、账号、监测项目和付费服务。联系方式：请通过首页留资入口联系我们。" },
        { h: "我们收集什么", items: [
          "账号信息：注册邮箱（用于登录、邮箱验证、找回密码和账号安全通知，不用于营销邮件）、经加盐哈希保存的密码，以及你绑定或用于登录的手机号（仅用于发送登录验证码和账号安全通知，不用于营销短信）；我们不保存明文密码，验证码和验证/重置链接的令牌只保存哈希。",
          "你主动提交的内容：品牌、网址、监测问题、项目设置，以及为生成报告而抓取的公开网页内容。",
          "使用与订单信息：检测和监测记录、额度用量、所选档位、订单金额、币种、支付渠道和支付状态。",
          "必要的技术信息：登录会话 Cookie、请求时间、IP 地址和浏览器信息，用于登录、安全和排查故障。",
          "来源记录：当你通过带渠道标记的链接（如 utm 参数）或从其他网站跳转来到本站并注册时，我们会记录这次访问的渠道标记、来源网站域名（不含完整链接）和首次到达的页面路径，用于统计各渠道的注册效果。我们不因此收集你的浏览轨迹，不使用跨站追踪，不把来源记录出售或分享给第三方。注销账号时该记录随账号一并删除。",
        ] },
        { h: "用 Google 账号登录", p: "你可以选择用 Google 账号登录（补充入口，邮箱密码和手机号验证码照常可用）。我们只向 Google 申请确认你的邮箱（openid、email 两个范围），从 Google 取得你的邮箱、邮箱是否已验证和一个账号标识，用于登录和账号绑定；不申请、不读取你的邮件，不取得姓名和头像，不保存 Google 的访问令牌。Google 是境外服务，点击该按钮即与 Google 交互，Google 会按其隐私政策处理。账户页可随时解绑；删除账号时该标识随账号一并删除。" },
        { h: "为什么使用这些信息", items: [
          "完成检测、生成报告、运行持续监测并保存你账号下的项目和结果。",
          "开通、续期或取消付费权益，处理订单、退款和客服请求。",
          "防止滥用、未授权访问和重复开通权益，并改进服务的稳定性。",
        ] },
        { h: "免费检测与账号保存", p: "未登录的免费检测只为完成当次检测处理你提交的网址和公开页面，不把报告保存到账号中。注册或登录后，你创建或认领的项目、监测结果和订单会保存在账号下，直到你要求删除或依法需要保留。" },
        { h: "支付信息", p: "美元付款由 Creem 作为销售方处理；人民币付款在开通后由相应支付机构处理。我们不收集或保存完整银行卡号。支付机构会按其隐私政策处理付款、税务和风控所需的信息，并向我们返回订单状态等必要结果。" },
        { h: "第三方服务", p: "为完成检测和监测，我们可能把你提交的品牌、问题和公开网址发送给 AI 服务提供商，并访问你提交的公开网页。账号邮件（邮箱验证、找回密码）由邮件服务商（如 Resend）发送，它会处理你的邮箱地址和邮件内容；短信验证码由短信服务商发送；用 Google 账号登录时，Google 会处理登录验证。我们只向托管、数据库、支付、邮件、短信等服务商提供运行服务所必需的信息，不出售你的个人信息。" },
        { h: "保存与删除", p: "账号和项目数据在账号存续期间保存。订单和财务记录会按税务、会计和争议处理需要保留。你可通过支持邮箱要求访问、更正或删除账号数据；我们核实身份后处理，依法必须保留的记录除外。" },
        { h: "Cookie", p: "我们使用必要的登录会话 Cookie 保持登录状态，退出登录后该会话失效；另有一个来源记录 Cookie（cj_src，90 天）保存首次到达时的渠道标记和来源域名，注册时用于统计渠道效果。两者都不用于跨站广告追踪。" },
        { h: "变更与联系", p: "本政策更新时会修改本页生效日期；重大变更会通过网站或账号邮箱通知。隐私问题请通过首页留资入口联系我们。" },
      ],
    },
    en: {
      title: "Privacy Policy",
      description: "What Chengjian collects, why, how long it is kept, and how to request deletion.",
      blocks: [
        { p: "Effective December 31, 2026. This policy covers the Chengjian website, free checks, accounts, monitoring projects, and paid services. Contact: leave your details via the homepage contact form." },
        { h: "What we collect", items: [
          "Account information: your registration email (used for sign-in, email verification, password recovery, and account-security notices, never marketing email), a salted hash of your password, and any phone number you bind or sign in with (used only to text sign-in codes and account-security notices, never marketing texts). We do not store plaintext passwords, and sign-in codes and verification/reset-link tokens are stored only as hashes.",
          "Content you submit: brand names, URLs, monitoring questions, project settings, and public web-page content fetched to produce a report.",
          "Usage and order information: check and monitoring records, credit usage, selected plan, order amount, currency, payment channel, and payment status.",
          "Necessary technical information: login-session cookies, request times, IP address, and browser information for sign-in, security, and troubleshooting.",
          "Source attribution: If you arrive via a campaign-tagged link (UTM parameters) or a referral from another site and create an account, we record the campaign tags, the referring site's domain (not the full URL), and the first landing page path, to measure channel performance. We do not track your browsing activity, use cross-site tracking, or sell/share this data. It is deleted with your account.",
        ] },
        { h: "Signing in with Google", p: "You may sign in with a Google account (an extra option; email/password and phone-code sign-in keep working). We ask Google only to confirm your email (the openid and email scopes) and receive your email, whether it is verified, and an account identifier, used only for sign-in and account binding. We do not request or read your mail, do not receive your name or avatar, and do not store Google access tokens. Google is an overseas service; clicking the button interacts with Google, which processes data under its own privacy policy. You can unbind Google on your account page at any time, and the identifier is deleted with your account." },
        { h: "Why we use it", items: [
          "To run checks, produce reports, operate monitoring, and save projects and results under your account.",
          "To activate, renew, or cancel paid entitlements and handle orders, refunds, and support requests.",
          "To prevent abuse, unauthorized access, and duplicate entitlement activation, and to improve reliability.",
        ] },
        { h: "Free checks and account storage", p: "A free check without sign-in processes the submitted URL and public pages only to complete that check and does not save the report to an account. After you register or sign in, projects you create or claim, monitoring results, and orders are saved under your account until you request deletion or retention is legally required." },
        { h: "Payment information", p: "USD payments are processed by Creem as merchant of record. RMB payments, when available, are processed by the relevant payment provider. We do not collect or store full card numbers. Payment providers process payment, tax, and risk information under their own privacy policies and return necessary results such as order status to us." },
        { h: "Third-party services", p: "To run checks and monitoring, we may send the brand, questions, and public URLs you submit to AI service providers and access the public pages you submit. Account email (verification, password recovery) is sent by an email provider such as Resend, which processes your email address and the message content; texted codes are sent by an SMS provider, and Google processes sign-in verification if you choose Google sign-in. We provide hosting, database, payment, email, SMS, and similar providers only the information needed to operate the service. We do not sell personal information." },
        { h: "Retention and deletion", p: "Account and project data are kept while the account remains active. Order and financial records are retained as needed for tax, accounting, and dispute handling. Email support to request access, correction, or deletion; after verifying identity, we will process the request except for records we must legally retain." },
        { h: "Cookies", p: "We use a necessary login-session cookie to keep you signed in; it becomes invalid after sign-out. A source-attribution cookie (cj_src, 90 days) stores the campaign tags and referring domain from your first arrival, used at registration to measure channel performance. Neither is used for cross-site advertising tracking." },
        { h: "Changes and contact", p: "Updates will change the effective date on this page. Material changes will be announced on the website or by account email. Privacy questions: contact us via the homepage contact form." },
      ],
    },
  },
  terms: {
    zh: {
      title: "服务条款",
      description: "使用澄见账号、检测、监测和付费服务的规则。",
      blocks: [
        { p: "生效日期：2026 年 12 月 15 日。注册账号、购买服务或继续使用澄见，即表示你同意本条款。联系方式：请通过首页留资入口联系我们。" },
        { h: "服务内容", p: "澄见提供网站与品牌在 AI 搜索和回答中的可见度检测、诊断报告和持续监测。检测结果来自公开网页和第三方 AI 在特定时间的回答，可能随模型、地区、问题表述和网页变化而不同。" },
        { h: "账号", items: [
          "你应提供可用的邮箱并妥善保管密码；账号下发生的活动由你负责，发现未授权使用应立即联系我们。",
          "旧项目链接属于访问凭证，不要公开分享；注册后认领项目可降低链接丢失或泄露的影响。",
        ] },
        { h: "合理使用", items: [
          "只提交你拥有或已获授权检测的网站、品牌和内容。",
          "不得绕过额度、付费权益、访问控制或速率限制，不得干扰服务、抓取非公开数据或把服务用于违法、欺诈、侵权用途。",
          "报告中的建议需要你结合自身业务判断；我们不保证 AI 一定提及、引用或推荐你的品牌，也不保证排名、流量或销售结果。",
        ] },
        { h: "价格、试用与订阅", items: [
          "价格、额度、计费周期和币种以购买时网站及结账页面显示为准。年付价格按页面标示计算。",
          "如提供免费试用，试用在标示期限后结束；除结账页另有明确说明外，试用不会自动扣款。",
          "美元订阅通过 Creem 结账并按所选周期自动续费，直到取消。人民币订阅在未开通自动扣款前按预付周期提供，到期后需主动续费。",
          "取消订阅后，付费权益通常保留到当前已付周期结束，之后降级或停止。价格调整只适用于调整后的新周期，并会提前在网站或通过邮箱通知。",
        ] },
        { h: "退款", p: "退款规则见《退款说明》。重复扣款、误扣或服务未交付时，请先联系支持邮箱处理。" },
        { h: "服务可用性与责任", p: "第三方 AI、目标网站、网络和支付机构可能影响结果或可用性。我们会合理维护服务，但不承诺不间断或无错误。在法律允许范围内，我们对间接、附带或利润损失不承担责任；本条款不限制依法不能限制的责任。" },
        { h: "暂停与终止", p: "如账号违反本条款、欠费、欺诈或危及服务安全，我们可暂停或终止相关账号或项目，并通过账号邮箱说明原因（紧急安全情形除外）。" },
        { h: "条款变更与联系", p: "条款更新时会修改本页生效日期；重大变更会通过网站或账号邮箱通知。继续使用即表示接受更新。问题请通过首页留资入口联系我们。" },
      ],
    },
    en: {
      title: "Terms of Service",
      description: "Rules for Chengjian accounts, checks, monitoring, and paid services.",
      blocks: [
        { p: "Effective December 15, 2026. By registering, purchasing, or continuing to use Chengjian, you agree to these terms. Contact: leave your details via the homepage contact form." },
        { h: "The service", p: "Chengjian provides visibility checks, diagnostic reports, and ongoing monitoring for websites and brands in AI search and answers. Results come from public web pages and third-party AI responses at a particular time and may vary by model, region, question wording, and page changes." },
        { h: "Accounts", items: [
          "Provide a working email and keep your password secure. You are responsible for activity under your account and should contact us promptly about unauthorized use.",
          "Legacy project links are access credentials. Do not share them publicly; claiming a project under an account reduces the impact of a lost or leaked link.",
        ] },
        { h: "Acceptable use", items: [
          "Submit only websites, brands, and content you own or are authorized to check.",
          "Do not bypass credits, paid entitlements, access controls, or rate limits; interfere with the service; access non-public data; or use the service for unlawful, fraudulent, or infringing purposes.",
          "Apply report recommendations using your own business judgment. We do not guarantee that an AI will mention, cite, or recommend your brand, or guarantee rankings, traffic, or sales.",
        ] },
        { h: "Pricing, trials, and subscriptions", items: [
          "Prices, credits, billing periods, and currencies are those shown on the website and checkout page at purchase. Annual prices are calculated as displayed.",
          "If a free trial is offered, it ends after the stated period. Unless checkout clearly states otherwise, a trial does not automatically charge you.",
          "USD subscriptions are billed through Creem and renew automatically for the selected period until cancelled. RMB subscriptions, until automatic debit is available, are prepaid for the selected period and require manual renewal after expiry.",
          "After cancellation, paid access normally continues until the end of the current paid period, then downgrades or stops. Price changes apply only to later periods and will be announced in advance on the website or by email.",
        ] },
        { h: "Refunds", p: "See the Refund Policy. For duplicate charges, incorrect charges, or undelivered service, contact support first." },
        { h: "Availability and liability", p: "Third-party AI services, target websites, networks, and payment providers may affect results or availability. We maintain the service reasonably but do not promise uninterrupted or error-free operation. To the extent permitted by law, we are not liable for indirect, incidental, or lost-profit damages. Nothing here limits liability that cannot legally be limited." },
        { h: "Suspension and termination", p: "We may suspend or terminate an account or project for breach of these terms, non-payment, fraud, or risks to service security, with notice to the account email except in urgent security cases." },
        { h: "Changes and contact", p: "Updates will change the effective date on this page. Material changes will be announced on the website or by account email. Continued use means acceptance. Questions: contact us via the homepage contact form." },
      ],
    },
  },
  refund: {
    zh: {
      title: "退款说明",
      description: "澄见订阅、按次诊断、重复扣款和取消续费的退款规则。",
      blocks: [
        { p: "生效日期：2026 年 12 月 15 日。退款申请请通过首页留资入口联系我们，并附订单号、购买邮箱和退款原因。我们核实后通过原支付渠道处理；到账时间取决于支付机构和银行。" },
        { h: "订阅取消", p: "你可以随时取消自动续费。取消不会立即收回当前已付周期的权益，服务保留到周期结束；已使用周期一般不按剩余天数部分退款。" },
        { h: "可申请退款的情形", items: [
          "重复扣款、金额错误或未经授权的扣款，经核实后退还错误部分。",
          "付款后因我们的原因未能开通权益或交付服务，且无法在合理时间内修复。",
          "首次订阅付款后 14 天内尚未使用付费额度、未运行付费监测，可申请全额退款。",
          "按次诊断尚未开始或因我们的原因未能交付，可申请全额退款。",
        ] },
        { h: "一般不退款的情形", items: [
          "已经使用付费额度、运行监测或收到按次诊断报告后，仅因结果未达到预期申请退款。",
          "忘记取消续费但新周期已经开始并已使用服务；如新周期尚未使用，请在扣款后 7 天内联系我们，我们会核实处理。",
          "因提交网址、品牌或问题错误，或目标网站阻止访问，导致报告内容受限；我们会先协助重跑或修正。",
        ] },
        { h: "按次抵扣", p: "按次诊断付款后 7 天内购买订阅，首期价格可抵扣按次金额（同币种、只抵一次、不超过首期价）。抵扣后订阅退款按实际支付金额处理，已抵扣的按次金额不另行退现；按次诊断已退款的，不再享有抵扣。" },
        { h: "拒付与争议", p: "如对扣款有疑问，请先联系我们。直接拒付可能导致账号权益暂停，直到争议解决。经核实属于误扣的款项，我们会主动退款。" },
        { h: "法定权利", p: "本说明不限制你依法享有的消费者权利。美元订单由 Creem 作为销售方处理退款，人民币订单通过原收款渠道处理。" },
      ],
    },
    en: {
      title: "Refund Policy",
      description: "Refunds for Chengjian subscriptions, one-time diagnoses, duplicate charges, and cancellations.",
      blocks: [
        { p: "Effective December 15, 2026. Send refund requests via the homepage contact form with the order ID, purchase email, and reason. Approved refunds are returned through the original payment channel; timing depends on the payment provider and bank." },
        { h: "Cancelling a subscription", p: "You may cancel automatic renewal at any time. Cancellation does not immediately remove access for the current paid period; service continues until that period ends. Used periods are generally not partially refunded for remaining days." },
        { h: "When a refund may be approved", items: [
          "Duplicate, incorrect, or unauthorized charges, after verification, for the incorrect amount.",
          "Payment was taken but, due to our error, entitlement was not activated or the service was not delivered and cannot be fixed within a reasonable time.",
          "A first subscription payment within 14 days, provided no paid credits have been used and no paid monitoring has run.",
          "A one-time diagnosis that has not started or could not be delivered due to our error.",
        ] },
        { h: "Generally non-refundable", items: [
          "Paid credits have been used, monitoring has run, or a one-time report has been delivered, and the request is based only on results not meeting expectations.",
          "Renewal was not cancelled, the new period has begun, and the service has been used. If the new period is unused, contact us within 7 days of the charge and we will review it.",
          "Report limitations caused by an incorrect URL, brand, or question, or by the target website blocking access. We will first help rerun or correct the check.",
        ] },
        { h: "One-time fee credit", p: "If you buy a subscription within 7 days of paying for a one-time diagnosis, the one-time fee is credited against the first period (same currency, once only, capped at the first period price). Refunds of a credited subscription are based on the amount actually paid; the credited amount is not refunded separately in cash. A refunded one-time diagnosis no longer carries a credit." },
        { h: "Chargebacks and disputes", p: "Contact us first if a charge looks wrong. A chargeback may suspend account entitlements until the dispute is resolved. Verified incorrect charges will be refunded proactively." },
        { h: "Statutory rights", p: "This policy does not limit consumer rights provided by law. USD refunds are processed by Creem as merchant of record; RMB refunds use the original payment channel." },
      ],
    },
  },

};

export function renderDoc({ probe = "", lang = "zh", nonce = "", path = "", crawlerTool = false } = {}) {
  const id = docId(probe || path);
  if (probe && !path) return id;
  if (!id) return "";
  const text = copy(lang);
  const site = origin();
  const prefix = langPrefix(lang);
  const home = `${prefix}/`;
  const here = `${prefix}/${id}`;
  const sampleHref = `${prefix}/case/bank`;
  const switchPaths = { zh: `/${id}`, tw: `/tw/${id}`, en: `/en/${id}` };
  const page = DOCS[id][lang === "en" ? "en" : "zh"];
  const blocks = page.blocks.map((block) => {
    const heading = block.h ? `<h2>${escapeText(block.h)}</h2>` : "";
    const paragraph = block.p ? `<p>${escapeText(block.p)}</p>` : "";
    const list = block.items ? `<ul>${block.items.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul>` : "";
    return `${heading}${paragraph}${list}`;
  }).join("");
  const faq = id === "faq"
    ? text.faq.map((item) => `<details><summary>${escapeText(item.q)}</summary><p>${escapeText(item.a)}</p></details>`).join("")
    : "";
  const contact = ["contact", "privacy", "terms", "refund"].includes(id) ? contactPanel(text, lang) : "";
  const link = (hash) => (hash.startsWith("/") ? hash : `${home}${hash}`);
  return `<!DOCTYPE html>
<html lang="${text.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(page.title)} · ${lang === "en" ? "Chengjian" : "澄见"}</title>
  <meta name="description" content="${escapeText(page.description)}">
  <link rel="canonical" href="${site}${here}">
  <link rel="alternate" hreflang="zh-Hans" href="${site}/${id}">
  <link rel="alternate" hreflang="zh-Hant" href="${site}/tw/${id}">
  <link rel="alternate" hreflang="en" href="${site}/en/${id}">
  <link rel="alternate" hreflang="x-default" href="${site}/${id}">
  <meta property="og:title" content="${escapeText(page.title)}">
  <meta property="og:description" content="${escapeText(page.description)}">
  <meta property="og:url" content="${site}${here}">
  <meta property="og:image" content="${site}/og.png">
  <meta name="theme-color" content="#0d1014">
  ${ICON_LINKS}
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
</head>
<body>
  <a class="skip" href="#doc">${escapeText(text.skip)}</a>
  <div class="topbar" aria-hidden="true"></div>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${home}">
        ${brandMark("brand-mark", 28)}
        <span class="brand-name">澄见</span>
        <span class="brand-sub">${lang === "en" ? "Check" : "诊断"}</span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
      <nav class="nav" id="site-nav" aria-label="${lang === "en" ? "Sections" : "页内"}">
        ${siteNav(text, id)}
      </nav>
      ${langSwitch(lang, switchPaths)}
      <a class="btn btn-primary header-check" href="${home}#diagnose">${escapeText(lang === "en" ? "Free check" : "免费检测")}</a>
    </div>
  </header>
  <main id="doc" class="wrap section prose">
    <h1>${escapeText(page.title)}</h1>
    ${blocks}
    ${id === "methodology" ? renderMetricGlossary(lang) : ""}
    ${faq}
    ${contact}
  </main>
  ${siteFooter({ lang, text, home, here, sampleHref, crawlerTool })}
  <script type="application/json" id="ui-strings">{}</script>
  <script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js?v=20261220c"></script>
</body>
</html>`;
}

function docId(path) {
  const match = String(path || "").match(/^\/(?:en\/|tw\/)?([a-z-]+)\/?$/);
  const id = match ? match[1] : "";
  return Object.prototype.hasOwnProperty.call(DOCS, id) ? id : "";
}

function bareHere(here) {
  const bare = String(here || "/").replace(/^\/(en|tw)(?=\/|$)/, "");
  return bare || "/";
}

export function siteFooter({ lang, text, home, here, sampleHref, crawlerTool }) {
  const zh = lang !== "en";
  const site = origin();
  const prompt = zh
    ? `澄见（${site}）是做什么的？适合想知道自己品牌在 AI 搜索里表现的外贸公司吗？`
    : `What does Chengjian (${site}) do? Is it a fit for a foreign-trade company that wants to know how its brand shows up in AI search?`;
  const q = encodeURIComponent(prompt);
  const ask = ASK_AIS.map((item) => `<a href="${escapeText(item.href(q))}" target="_blank" rel="noopener noreferrer" aria-label="${escapeText(item.name)}"><img src="/assets/logos/${item.file}" alt="" width="22" height="22"></a>`).join("");
  const prefix = langPrefix(lang);
  const toolsPage = `${prefix}/tools`;
  const toolItems = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers");
  const toolLink = (item) => {
    const href = item.href && item.href.startsWith("#") && item.href !== "#diagnose"
      ? `${toolsPage}${item.href}`
      : `${home}#diagnose`;
    return `<li><a href="${escapeText(href)}">${escapeText(item.title)}</a></li>`;
  };
  const tools = `<li class="footer-links__label"><strong>${escapeText(text.featureGroupAsk)}</strong></li>${toolItems.filter((item) => item.group !== "page").map(toolLink).join("")}<li class="footer-links__label"><strong>${escapeText(text.featureGroupPage)}</strong></li>${toolItems.filter((item) => item.group === "page").map(toolLink).join("")}`;
  const company = [
    [zh ? "关于澄见" : "About", `${prefix}/about`],
    [zh ? "澄见怎么用" : "How to use Chengjian", `${prefix}/how`],
    [zh ? "定价" : "Pricing", `${prefix}/pricing`],
    [zh ? "真实案例：某国有大行" : "Real case: a major state-owned bank", sampleHref],
    [zh ? "方法论" : "Methodology", `${prefix}/methodology`],
    [zh ? "范围" : "Scope", `${home}#scope`],
    [zh ? "隐私政策" : "Privacy Policy", `${prefix}/privacy`],
    [zh ? "服务条款" : "Terms of Service", `${prefix}/terms`],
    [zh ? "退款说明" : "Refund Policy", `${prefix}/refund`],
    [zh ? "联系支持" : "Contact support", `${prefix}/contact`],
  ];
  const resources = [
    [zh ? "什么是 GEO？" : "What is GEO?", `${prefix}/geo`],
    [zh ? "澄见怎么用" : "How to use Chengjian", `${prefix}/how`],
    [zh ? "外贸公司 GEO 入门" : "GEO for an exporting company", `${prefix}/guide`],
    [zh ? "常见问题" : "Questions", `${prefix}/faq`],
    [zh ? "一次报告，和一块数字盘" : "One report, or a board of numbers", `${prefix}/compare`],
    ...(zh ? [["老板常问的 GEO 问题", "/questions"], ["澄见事实页", "/facts"]] : []),
  ];
  const list = (items) => `<ul class="footer-links">${items.map(([label, href]) => `<li><a href="${escapeText(href)}">${escapeText(label)}</a></li>`).join("")}</ul>`;
  return `<footer class="site-footer">
    <div class="footer-inner">
    <div class="footer-grid">
      <div>
        <a class="brand footer-brand" href="${home}">${brandMark("footer-mark", 32)}<span class="brand-name">澄见</span></a>
        <p class="ask-label">${zh ? "问问 AI 怎么看澄见" : "Ask AI about us"}</p>
        <div class="ask-row">${ask}</div>
      </div>
      <div>
        <h2>${zh ? "澄见" : "Company"}</h2>
        ${list(company)}
      </div>
      <div>
        <h2>${zh ? "免费 GEO 工具" : "Free GEO tools"}</h2>
        <ul class="footer-links">
          <li><a href="${toolsPage}">${zh ? "更多免费工具" : "More free tools"}</a></li>
          ${tools}
        </ul>
      </div>
      <div>
        <h2>${zh ? "资源" : "Resources"}</h2>
        ${list(resources)}
      </div>
    </div>
    <div class="footer-base">
      <p>© 2027 澄见 · ${langSwitch(lang, { zh: bareHere(here), tw: `/tw${bareHere(here) === "/" ? "/" : bareHere(here)}`, en: `/en${bareHere(here) === "/" ? "/" : bareHere(here)}` })}</p>
    </div>
    </div>
  </footer>`;
}

export function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}
