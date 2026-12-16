import { copy } from "./copy.mjs";
import { bankStats } from "../question-bank.mjs";
import { pricingBoard, reportView } from "./components.mjs";
import { jsonLd, origin } from "../seo.mjs";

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
  return `${escapeText(title.slice(0, at))}<span class="hero-you">${escapeText(mark)}</span>${escapeText(title.slice(at + mark.length))}`;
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
  const groups = HOME_AI_GROUPS.map((group) => `<div class="platform-group">
      <h3>${escapeText(group.label[lang] || group.label.en)}</h3>
      <ul class="platform-grid">${group.items.map((item) => platformTile(item, lang)).join("")}</ul>
    </div>`).join("");
  return `<aside class="platform-wall" data-component="platform-wall">
    <h2>${escapeText(text.wallTitle)}</h2>
    <div class="platform-groups">${groups}</div>
  </aside>`;
}

function demoRows(rows) {
  return rows.map(([name, value, meter]) => `<div class="demo-row"><span>${escapeText(name)}</span><span class="demo-value">${escapeText(value)}</span>${meter ? `<span class="meter" aria-hidden="true"><span class="${meter}"></span></span>` : ""}</div>`).join("");
}

function demoCard(lang, id) {
  const zh = lang !== "en";
  const tag = zh ? "示例" : "Sample";
  const brand = zh ? "远帆照明" : "Yuanfan Lighting";
  let body = "";
  if (id === "geo") {
    body = `<p class="demo-kicker">${escapeText(zh ? "买家问：靠谱的中国 LED 灯具供应商有哪些" : "A buyer asks: Best LED lighting manufacturers in China for wholesale")}</p>${demoRows([
      ["ChatGPT", zh ? "出现 4/5 · 第 1 个提到" : "Shown 4/5 · mentioned 1st", "m80"],
      ["DeepSeek", zh ? "出现 3/5 · 第 2 个提到" : "Shown 3/5 · mentioned 2nd", "m60"],
      [zh ? "豆包" : "Doubao", zh ? "出现 2/5 · 第 3 个提到" : "Shown 2/5 · mentioned 3rd", "m40"],
      ["Kimi", zh ? "出现 5/5 · 第 1 个提到" : "Shown 5/5 · mentioned 1st", "m100"],
    ])}`;
  } else if (id === "brand") {
    body = `<p class="demo-kicker">${escapeText(brand)}</p>${demoRows([
      ["ChatGPT", zh ? "提到了" : "Mentioned"],
      ["DeepSeek", zh ? "没提到" : "Not mentioned"],
      [zh ? "豆包" : "Doubao", zh ? "提到了" : "Mentioned"],
      ["Kimi", zh ? "提到了，排在竞品前面" : "Mentioned, ahead of the competitor"],
    ])}`;
  } else if (id === "cite") {
    body = `<p class="demo-kicker">${escapeText(zh ? "回答里引用的网页" : "Pages cited in the answer")}</p>${demoRows([
      ["yuanfan-lighting.example/products", zh ? "你的网站" : "Your site"],
      ["trade-notes.example/led-factories", zh ? "别人的网站" : "Someone else's site"],
      ["haijia-lighting.example", zh ? "别人的网站" : "Someone else's site"],
    ])}`;
  } else if (id === "fakebot") {
    body = demoRows([
      ["203.0.113.10", zh ? "真 · Google 爬虫" : "Real · Google crawler"],
      ["198.51.100.8", zh ? "假 · 不是这些公司的爬虫" : "Not that company's crawler"],
    ]);
  } else if (id === "prompts") {
    const questions = zh
      ? ["靠谱的中国 LED 灯具供应商有哪些", "LED 灯具最小起订量一般是多少", "远帆照明有哪些认证", "远帆照明和海岬照明差在哪", "LED 灯具交期怎么问"]
      : ["Best LED lighting manufacturers in China for wholesale", "What is a typical minimum order for LED lighting", "Which certificates does Yuanfan Lighting hold", "Yuanfan Lighting versus Haijia Lighting", "How to ask about the lead time"];
    body = `<ol class="demo-questions">${questions.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ol>`;
  } else if (id === "intent") {
    body = demoRows(zh
      ? [["LED 灯具最小起订量是多少", "想下单"], ["远帆照明和海岬照明怎么选", "在比较"], ["远帆照明官网", "找官网"]]
      : [["What is the minimum order for LED lighting", "Ready to order"], ["Yuanfan Lighting or Haijia Lighting", "Comparing"], ["Yuanfan Lighting site", "Looking for the site"]]);
  } else if (id === "sentiment") {
    body = `<p class="demo-kicker">${escapeText(brand)}</p><div class="mix" aria-hidden="true"><span class="pos"></span><span class="mid"></span><span class="neg"></span></div><p class="demo-mix-label">${escapeText(zh ? "夸奖 62% · 平平带过 28% · 批评 10%" : "Praise 62% · passing note 28% · criticism 10%")}</p><p class="demo-quote">${escapeText(zh ? "「灯很稳，就是交期久。」夸奖" : "“The lamps are steady, but the lead time is long.” Praise")}</p>`;
  } else if (id === "score") {
    body = `<div class="demo-score"><div class="demo-ring"><span>72</span></div><div><p class="demo-kicker">${escapeText(zh ? "先改简介，再补买家常问的那几个问题" : "Rewrite the summary first, then add the questions buyers ask")}</p>${demoRows([[zh ? "标题" : "Title", "80", "m80"], [zh ? "简介" : "Summary", "45", "m45 gold"], [zh ? "能不能被读到" : "Can it be read", "90", "m90"]])}</div></div>`;
  } else if (id === "structure") {
    body = demoRows(zh
      ? [["标题", "写清楚了"], ["简介", "太短，买家看不出你卖什么"], ["大标题", "有"], ["买家常问的问题", "页面上还没有"]]
      : [["Title", "Clear"], ["Summary", "Too short to see what you sell"], ["Main heading", "Present"], ["Questions buyers ask", "Not on the page yet"]]);
  } else if (id === "tech") {
    body = demoRows(zh
      ? [["网站地图", "能打开"], ["正本网址", "已经写成一个网址"], ["关于和联系", "页脚里有"]]
      : [["Site map", "Opens"], ["The page's own address", "Written as one address"], ["About and contact", "In the footer"]]);
  } else if (id === "export") {
    body = `<p class="demo-kicker">${escapeText(zh ? "和上次对照" : "Compared with last time")}</p>${demoRows(zh
      ? [["简介改清楚了", "已改好"], ["补上买家常问的问题", "还没改"], ["联系方式放到页脚", "已改好"]]
      : [["Summary is clearer", "Done"], ["Add the questions buyers ask", "Not yet"], ["Contact details in the footer", "Done"]])}`;
  }
  return `<figure class="demo-card" data-demo="${escapeText(id)}"><span class="demo-tag">${escapeText(tag)}</span>${body}</figure>`;
}

function featureHref(item, lang) {
  const home = `${langPrefix(lang)}/`;
  if (!item.href || item.href === "#diagnose") return `${home}#diagnose`;
  return item.href;
}

function featureShowcases(text, lang, crawlerTool) {
  const rows = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers").map((item) => `<article class="feature-row reveal">
      <div class="feature-row__copy">
        ${featureIcon(item.id)}
        <h2>${escapeText(item.title)}</h2>
        <p>${escapeText(item.detail)}</p>
        <p><a class="feature-cta" href="${escapeText(featureHref(item, lang))}">${escapeText(text.featureTry)}</a></p>
      </div>
      ${demoCard(lang, item.id)}
    </article>`).join("");
  return `<div class="showcases" data-component="showcases">${rows}</div>`;
}

function featureGrid(text, lang, crawlerTool) {
  const cards = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers").map((item) => {
    const cta = `<a class="feature-cta" href="${escapeText(featureHref(item, lang))}">${escapeText(text.featureTry)}</a>`;
    return `<li class="feature-card" data-feature="${escapeText(item.id)}">
      ${featureIcon(item.id)}
      <h3>${escapeText(item.title)}</h3>
      <p>${escapeText(item.detail)}</p>
      ${cta}
    </li>`;
  }).join("");
  return `<ul class="feature-grid" data-component="feature-grid">${cards}</ul>`;
}

function heroPreview(lang) {
  const zh = lang !== "en";
  const rows = zh
    ? [["ChatGPT", "第 2 提到"], ["Perplexity", "第 1 提到"], ["Gemini", "没提到"], ["DeepSeek", "第 1 提到"]]
    : [["ChatGPT", "Mentioned 2nd"], ["Perplexity", "Mentioned 1st"], ["Gemini", "Not mentioned"], ["DeepSeek", "Mentioned 1st"]];
  return `<aside class="hero-preview">
    <p class="hero-preview__tag"><span class="stamp">${zh ? "示例" : "Sample"}</span> ${escapeText(zh ? "远帆照明" : "Yuanfan Lighting")}</p>
    <p class="hero-preview__ask">${escapeText(zh ? "买家问：靠谱的中国 LED 灯具供应商有哪些" : "A buyer asks: Best LED lighting manufacturers in China for wholesale")}</p>
    <ul>${rows.map(([name, value]) => `<li><span>${escapeText(name)}</span><strong>${escapeText(value)}</strong></li>`).join("")}</ul>
    <p class="hero-preview__fix"><span>${zh ? "先改这一条" : "Change this first"}</span> ${escapeText(zh ? "产品页没写认证和最小起订量。" : "The product page does not name the certificates or the minimum order.")}</p>
  </aside>`;
}

function homeSample(lang) {
  const zh = lang !== "en";
  const t = (a, b) => (zh ? a : b);
  // Fictional sample, internally consistent: 12 questions x 5 AIs x 3 samples
  // = 180 answers; mentions 74/113/68 sum to 255 (SOV 29/44/27); engine and
  // funnel splits each sum to 74; 96 citations split 18/47/35; five
  // dimensions average to the 72 headline.
  const dimensions = [
    [t("AI 可见度", "AI visibility"), 58, t("海岬 82 · 差 24", "Haijia 82 · 24 behind")],
    [t("内容完整度", "Content completeness"), 64, t("海岬 82 · 差 18", "Haijia 82 · 18 behind")],
    [t("技术可读性", "Technical readability"), 88, t("海岬 84 · 领先 4", "Haijia 84 · 4 ahead")],
    [t("信任信号", "Trust signals"), 71, t("海岬 80 · 差 9", "Haijia 80 · 9 behind")],
    [t("转化路径", "Inquiry path"), 79, t("海岬 85 · 差 6", "Haijia 85 · 6 behind")],
  ];
  const dimRows = dimensions.map(([name, score, gap]) => `<div class="home-dim">
        <span class="home-dim__name">${escapeText(name)}</span>
        <span class="home-dim__bar" aria-hidden="true"><span style="width:${score}%"></span></span>
        <strong>${score}</strong>
        <small>${escapeText(gap)}</small>
      </div>`).join("");
  const kpis = [
    [t("提及率", "Mention rate"), "41%", t("▲ 较上期 +3pt", "▲ +3pt vs last run"), "up"],
    [t("声量份额", "Share of voice"), "29%", t("▼ 较上期 −2pt · 海岬 44%", "▼ −2pt · Haijia 44%"), "down"],
    [t("平均提及位置", "Avg. position"), "2.6", t("▲ 上期 2.8 · 海岬 1.8", "▲ was 2.8 · Haijia 1.8"), "up"],
    [t("首位提及率", "Named first"), "12%", t("22/180 条 · 海岬 31%", "22 of 180 · Haijia 31%"), ""],
    [t("前三提及率", "In top three"), "31%", t("56/180 条 · 海岬 54%", "56 of 180 · Haijia 54%"), ""],
    [t("引用份额（自有）", "Citation share (own)"), "18%", t("17/96 个被引页面", "17 of 96 cited pages"), "down"],
    [t("引用覆盖率（自有）", "Citation coverage (own)"), "14%", t("联网回答 15/108 条 · 海岬 35%", "15 of 108 browsing answers · Haijia 35%"), "down"],
    [t("情感倾向", "Sentiment"), t("正 46%", "46% positive"), t("中 38% · 负 16%（n=74）", "38% neutral · 16% negative (n=74)"), ""],
    [t("事实准确率", "Fact accuracy"), "82%", t("核对 61 条说法，11 条错/过时", "61 claims checked, 11 wrong or stale"), "down"],
  ];
  const kpiRows = kpis.map(([name, value, note, dir]) => `<div class="home-kpi">
        <span>${escapeText(name)}</span><strong>${escapeText(value)}</strong>
        <small class="${dir ? `is-${dir}` : ""}">${escapeText(note)}</small>
      </div>`).join("");
  const rivals = [
    [t("远帆照明（你）", "Yuanfan Lighting (you)"), "41%", "2.6", "29%", "12%", "18%"],
    [t("海岬照明", "Haijia Lighting"), "63%", "1.8", "44%", "31%", "47%"],
    [t("北礁照明", "Beijiao Lighting"), "38%", "2.9", "27%", "9%", "—"],
  ];
  const rivalRows = rivals.map((r, i) => `<tr${i === 0 ? ' class="is-you"' : ""}><th scope="row">${escapeText(r[0])}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
  const engines = [
    ["Perplexity", t("联网 · 带引用", "Browsing · cites"), "53%", "2.1", t("正 58%", "58% pos."), "7"],
    ["ChatGPT", t("联网 · 带引用", "Browsing · cites"), "44%", "2.4", t("正 50%", "50% pos."), "6"],
    ["Gemini", t("联网 · 带引用", "Browsing · cites"), "36%", "2.9", t("正 38%", "38% pos."), "4"],
    ["DeepSeek", t("模型记忆 · 无引用", "Model memory · no cites"), "42%", "2.7", t("正 47%", "47% pos."), "—"],
    [t("豆包", "Doubao"), t("模型记忆 · 无引用", "Model memory · no cites"), "31%", "3.0", t("正 36%", "36% pos."), "—"],
  ];
  const engineRows = engines.map((r) => `<tr><th scope="row">${escapeText(r[0])}</th><td>${escapeText(r[1])}</td><td>${r[2]}</td><td>${r[3]}</td><td>${escapeText(r[4])}</td><td>${r[5]}</td></tr>`).join("");
  const funnel = [
    [t("找供应商（认知）", "Finding suppliers"), "3", "56%", t("还行", "Holding up")],
    [t("选型比较", "Comparing makers"), "3", "49%", t("海岬常排第一", "Haijia usually first")],
    [t("认证 / 起订量 / 交期（下单前）", "Certificates / MOQ / lead time"), "4", "20%", t("最弱 · 离询盘最近", "Weakest · closest to inquiry")],
    [t("品牌信任（靠谱吗）", "Brand trust"), "2", "50%", t("位置靠后 3.1", "Position lags at 3.1")],
  ];
  const funnelRows = funnel.map((r, i) => `<tr${i === 2 ? ' class="is-weak"' : ""}><th scope="row">${escapeText(r[0])}</th><td>${r[1]}</td><td>${r[2]}</td><td>${escapeText(r[3])}</td></tr>`).join("");
  const attrs = [
    [t("性价比高", "Good value"), "18", "pos"], [t("品类齐全", "Wide range"), "14", "pos"],
    [t("交期不明确", "Lead time unclear"), "11", "neg"], [t("认证信息缺失", "Certificates not stated"), "9", "neg"],
    [t("工厂实力不明", "Factory unclear"), "7", "neg"],
  ];
  const attrRows = attrs.map(([name, n, kind]) => `<li class="is-${kind}"><span>${escapeText(name)}</span><span class="home-attr__bar" aria-hidden="true"><span style="width:${Math.round(Number(n) / 18 * 100)}%"></span></span><strong>${n}${zh ? " 次" : ""}</strong></li>`).join("");
  const tech = [
    [t("AI 爬虫可达性", "AI crawler access"), t("询盘页对 GPTBot 关闭", "Inquiry page blocks GPTBot"), "42", "bad"],
    [t("结构化数据", "Structured data"), t("无 Product / Organization 标记", "No Product / Organization markup"), "35", "bad"],
    [t("内容完整度", "Content completeness"), t("认证、MOQ、交期字段缺失", "Certificate, MOQ, lead-time fields missing"), "64", "warn"],
    [t("实体信息一致性", "Entity consistency"), t("公司名/地址三处写法不一", "Name and address differ in 3 places"), "58", "warn"],
    [t("页面新鲜度", "Page freshness"), t("产品页 14 个月未更新", "Product pages untouched for 14 months"), "47", "warn"],
    [t("静态可读性", "Static readability"), t("正文服务端渲染，AI 可直接读", "Server-rendered text, AI-readable"), "88", "good"],
  ];
  const techRows = tech.map(([name, note, score, kind]) => `<tr><th scope="row">${escapeText(name)}</th><td>${escapeText(note)}</td><td><span class="home-tech is-${kind}">${score}</span></td></tr>`).join("");
  const findings = zh
    ? [
      { problem: "产品页没写认证和最小起订量。", evidence: "查了 6 个产品页，CE、RoHS、最小起订量三个字段出现 0 次；规格表只有功率和色温。", impact: "海外买家比的是认证和起订量。4 个下单前问题远帆提及率只有 20%，不到整体 41% 的一半，询盘会去海岬照明、北礁照明。", fix: "在产品页写上你们有的认证，以及最小起订量。改稿可以直接粘贴：", meta: "最高优先级1 · 预计半天 · 预期下单前问题提及率 20%→35%+", draft: ["改前", "LED panel light, 40W, 4000K. Welcome to inquire.", "改后", "LED panel light, 40W, 4000K. CE and RoHS certified. MOQ 500 pcs per model; sample orders accepted. Lead time 15–20 days after deposit."], hand: "" },
      { problem: "AI 把你们说错了三处。", evidence: "核对 61 条关于远帆的说法，11 条错误或过时：成立年份说成 2012（实际 2009）、称有 UL 认证（实际没有）、最小起订量编成 100 件。", impact: "买家按错误信息询盘，谈到一半发现对不上，信任直接打折；UL 那条还可能引发合规纠纷。", fix: "在 About 页写一份可核对的事实清单（成立年份、认证、MOQ、交期），并给 AI 引用最多的两个第三方页面发更正。", meta: "最高优先级2 · 预计 2 小时 · 预期事实准确率 82%→95%", draft: null, hand: "" },
      { problem: "询盘页 AI 读不到。", evidence: "爬虫规则文件对 GPTBot 写了 Disallow: /；询盘说明在脚本里渲染，静态文本里只有表单，没有交期、付款方式这些关键句。", impact: "买家问供应商时，AI 用不上你们的询盘说明。180 条回答引用的 96 个页面里，远帆自己的只占 18%，竞品页面占 47%——AI 在拿竞品的页面回答买家。", fix: "把询盘页里的关键句写成页面上的文字，并放开常见 AI 爬虫。", meta: "最高优先级3 · 预计半天 · 预期自有引用份额 18%→30%", draft: null, hand: "" },
      { problem: "英文页没写工厂在哪，也没写出口了多久。", evidence: "About 页只有一句 “professional manufacturer”，没有城市、成立年份、出口市场；联系页也没有工厂地址。", impact: "买家不知道你们是不是能出货的工厂。问「远帆照明靠谱吗」时，AI 只能复述官网原话，给不出可核对的事实，这类品牌问题的平均提及位置是 3.1，比整体 2.6 还靠后。", fix: "写上工厂所在的城市、成立年份，以及出口过哪些市场，一句话就够。", meta: "优先级4 · 预计 1 小时 · 预期品牌问题位置 3.1→2.5", draft: null, hand: "" },
      { problem: "竞品在行业目录里，你们不在。", evidence: "第三方被引页面里行业目录占 14%，被引最多的三页都列了海岬、没列远帆；这三页合计被引 21 次。", impact: "AI 回答「有哪些供应商」时先翻目录，目录里没有你，等于候选名单里没有你——选型问题海岬首位率 31%、远帆只有 12%。", fix: "把公司资料（认证、MOQ、出口市场）提交到这三个目录，资料与官网事实清单保持一致。", meta: "优先级5 · 预计 1 天 · 预期选型问题提及率 49%→60%", draft: null, hand: "" },
    ]
    : [
      { problem: "The product page does not name the certificates or the minimum order.", evidence: "Six product pages checked: CE, RoHS and minimum order appear 0 times. The spec table lists only wattage and colour temperature.", impact: "Overseas buyers compare certificates and the minimum order. On the 4 pre-order questions Yuanfan is mentioned in only 20% of answers — under half its 41% overall rate. The inquiry goes to Haijia Lighting or Beijiao Lighting.", fix: "On the product page, name the certificates you hold and the minimum order. Paste-ready draft:", meta: "Top priority 1 · about half a day · pre-order mention rate 20% → 35%+", draft: ["Before", "LED panel light, 40W, 4000K. Welcome to inquire.", "After", "LED panel light, 40W, 4000K. CE and RoHS certified. MOQ 500 pcs per model; sample orders accepted. Lead time 15–20 days after deposit."], hand: "" },
      { problem: "AIs state three facts about you wrongly.", evidence: "Of 61 claims about Yuanfan checked, 11 are wrong or stale: founding year given as 2012 (actually 2009), UL certification claimed (not held), minimum order invented as 100 pcs.", impact: "Buyers inquire on wrong facts and trust drops mid-negotiation; the UL claim can become a compliance dispute.", fix: "Publish a checkable fact list on the About page (founding year, certificates, MOQ, lead time) and send corrections to the two most-cited third-party pages.", meta: "Top priority 2 · about 2 hours · fact accuracy 82% → 95%", draft: null, hand: "" },
      { problem: "An AI cannot read the inquiry page.", evidence: "The crawler-rules file tells GPTBot Disallow: /; the inquiry notes render in script, so the static text holds only the form — no lead time, no payment terms.", impact: "When a buyer asks for a supplier, an AI cannot use your inquiry notes. Of the 96 pages cited across 180 answers, only 18% are Yuanfan's own; 47% are competitors' pages — AIs answer buyers from competitor pages.", fix: "Put the key sentences from the inquiry page into the page text, and let common AI crawlers in.", meta: "Top priority 3 · about half a day · own citation share 18% → 30%", draft: null, hand: "" },
      { problem: "The English page does not say where the factory is, or how long you have exported.", evidence: "The About page says only “professional manufacturer” — no city, no founding year, no export markets; the contact page has no factory address either.", impact: "A buyer cannot tell whether you are a factory that can ship. Asked “Is Yuanfan Lighting reliable?”, an AI can only repeat the site's own words, with nothing checkable; on brand questions the average mention position is 3.1, behind the 2.6 overall.", fix: "Name the factory city, the founding year, and the markets you have exported to. One sentence is enough.", meta: "Priority 4 · about 1 hour · brand-question position 3.1 → 2.5", draft: null, hand: "" },
      { problem: "Competitors are in the trade directories. You are not.", evidence: "Trade directories are 14% of third-party cited pages; the three most-cited pages list Haijia, not Yuanfan, and were cited 21 times between them.", impact: "Asked “which suppliers”, an AI reads the directories first. Not listed means not on the shortlist — on comparison questions Haijia is named first in 31% of answers, Yuanfan in 12%.", fix: "Submit your company profile (certificates, MOQ, export markets) to those three directories, matching the fact list on your site.", meta: "Priority 5 · about 1 day · comparison mention rate 49% → 60%", draft: null, hand: "" },
    ];
  const cards = findings.map((f) => `<article class="home-finding">
      <p class="home-finding__meta">${escapeText(f.meta)}</p>
      <h3>${zh ? "问题是什么" : "What is wrong"}</h3>
      <p>${escapeText(f.problem)}</p>
      <p class="home-finding__evidence"><span>${zh ? "证据" : "Evidence"}</span>${escapeText(f.evidence)}</p>
      <h3>${zh ? "对业务的影响" : "What it does to the business"}</h3>
      <p>${escapeText(f.impact)}</p>
      <h3>${zh ? "怎么改" : "What to change"}</h3>
      <p>${escapeText(f.fix)}</p>
      ${f.draft ? `<div class="home-draft"><p><span>${escapeText(f.draft[0])}</span>${escapeText(f.draft[1])}</p><p class="is-after"><span>${escapeText(f.draft[2])}</span>${escapeText(f.draft[3])}</p></div>` : ""}
      ${f.hand ? `<p class="home-finding__hand">${escapeText(f.hand)}</p>` : ""}
    </article>`).join("");
  // Four-week trend, fictional: mention rate 34/37/39/41, SOV 26/27/28/29.
  const trend = `<svg class="home-trend" viewBox="0 0 320 110" role="img" aria-label="${zh ? "近 4 周提及率 34% 升到 41%，声量份额 26% 升到 29%" : "Mention rate up from 34% to 41% over 4 weeks, share of voice 26% to 29%"}">
      <polyline points="20,78 113,66 207,58 300,50" fill="none" stroke="var(--lime)" stroke-width="3"/>
      <polyline points="20,92 113,88 207,84 300,80" fill="none" stroke="#b9c0c7" stroke-width="3"/>
      ${[["20", "78", "34%"], ["300", "50", "41%"], ["300", "80", "29%"]].map(([x, y, v]) => `<text x="${x}" y="${Number(y) - 8}" text-anchor="middle" font-size="12" fill="currentColor">${v}</text>`).join("")}
    </svg>`;
  return `<section id="home-sample" class="wrap section home-sample">
    <p class="kicker">${zh ? "示例报告" : "Sample report"}</p>
    <h2>${zh ? "一份报告，只回答三件事" : "One report, three answers"}</h2>
    <p>${zh ? "远帆照明是编出来的，不是真实客户。海岬照明、北礁照明也是编的。下面是付费报告的缩略版，数字为虚构示例。" : "Yuanfan Lighting is invented. Haijia Lighting and Beijiao Lighting are invented too. Below is a shortened paid report; the numbers are fictional."}</p>
    <div class="home-report">
      <header class="home-report__top">
        <div>
          <p class="stamp">${zh ? "示例" : "Sample"}</p>
          <h3>${escapeText(zh ? "远帆照明 · 网站诊断" : "Yuanfan Lighting · site check")}</h3>
          <p class="home-report__sub">${zh ? "目标市场：美国 · 英文提问 · 本轮 12 个买家问题 × 5 家 AI × 每题问 3 次 = 180 条回答" : "Target market: United States · asked in English · this run: 12 buyer questions × 5 AIs × 3 samples each = 180 answers"}</p>
        </div>
        <div class="home-score" role="img" aria-label="72 / 100"><p class="home-score__num"><span>72</span><small>/100</small></p></div>
      </header>
      <div class="home-kpis" aria-label="${zh ? "核心指标" : "Headline metrics"}">${kpiRows}</div>
      <div class="home-dims" aria-label="${zh ? "总分拆解" : "Score breakdown"}">${dimRows}</div>
      <div class="home-monitor">
        <h3>${zh ? "AI 提及实测 · 竞品全景" : "What the AIs said · competitor landscape"}</h3>
        <p>${zh ? "180 条回答里，远帆被提到 74 次（41%），海岬 113 次（63%），北礁 68 次（38%）。声量份额是三家被提及次数的占比，引用份额是被引页面里各家官网的占比。" : "Across 180 answers Yuanfan was mentioned 74 times (41%), Haijia 113 (63%), Beijiao 68 (38%). Share of voice splits all mentions; citation share splits cited pages by whose site they are on."}</p>
        <div class="home-table-wrap"><table class="home-table">
          <thead><tr><th scope="col">${zh ? "品牌" : "Brand"}</th><th scope="col">${zh ? "提及率" : "Mention rate"}</th><th scope="col">${zh ? "平均位置" : "Avg. position"}</th><th scope="col">${zh ? "声量份额" : "Share of voice"}</th><th scope="col">${zh ? "首位率" : "Named first"}</th><th scope="col">${zh ? "引用份额" : "Citation share"}</th></tr></thead>
          <tbody>${rivalRows}</tbody>
        </table></div>
        <p class="home-gap">${zh ? "竞品胜出的问题（海岬被提、远帆缺席最多）：「有 CE 认证的 LED 面板灯厂家」缺席 13/15 条；「500 件起订的灯具工厂」缺席 11/15 条；「美国仓库现货的 LED 供应商」缺席 9/15 条。" : "Where competitors win (Haijia named, Yuanfan absent): “CE-certified LED panel makers” absent in 13 of 15 answers; “lighting factories with 500-pc MOQ” 11 of 15; “LED suppliers with US warehouse stock” 9 of 15."}</p>
      </div>
      <details class="home-more">
        <summary>${zh ? "展开完整示例：分引擎 · 分问题 · 品牌感知 · 引用深挖 · 被替代 · 未知竞品 · 信源权威 · 推荐理由 · AI 引荐 · 技术诊断 · 趋势" : "Expand the full sample: by engine · by question type · brand perception · citations · substitution · untracked rivals · source authority · reasons · AI referrals · technical audit · trend"}</summary>
        <div class="home-monitor">
          <h3>${zh ? "按 AI 引擎拆分（每家 36 条回答）" : "By AI engine (36 answers each)"}</h3>
          <div class="home-table-wrap"><table class="home-table">
            <thead><tr><th scope="col">AI</th><th scope="col">${zh ? "采集方式" : "Collection"}</th><th scope="col">${zh ? "提及率" : "Mention rate"}</th><th scope="col">${zh ? "平均位置" : "Avg. position"}</th><th scope="col">${zh ? "情感" : "Sentiment"}</th><th scope="col">${zh ? "引用自有页" : "Own pages cited"}</th></tr></thead>
            <tbody>${engineRows}</tbody>
          </table></div>
          <p>${zh ? "联网型 AI 能引用你的页面，改网站立刻见效；模型记忆型靠长期语料，见效慢但更稳定。报告逐家标注，不混算。" : "Browsing AIs can cite your pages, so site fixes show up fast; model-memory AIs rely on long-run corpora — slower, steadier. The report labels each and never blends them silently."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "按问题意图拆分（买家漏斗）" : "By question intent (buyer funnel)"}</h3>
          <div class="home-table-wrap"><table class="home-table">
            <thead><tr><th scope="col">${zh ? "问题类型" : "Question type"}</th><th scope="col">${zh ? "问题数" : "Questions"}</th><th scope="col">${zh ? "提及率" : "Mention rate"}</th><th scope="col">${zh ? "判读" : "Reading"}</th></tr></thead>
            <tbody>${funnelRows}</tbody>
          </table></div>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "品牌感知：AI 怎么形容远帆" : "Brand perception: how AIs describe Yuanfan"}</h3>
          <ul class="home-attrs">${attrRows}</ul>
          <p>${zh ? "正面词靠价格和品类，负面全是「信息缺失」——不是口碑差，是官网没写。被误述三处见下方行动清单第 2 条。" : "Positives are price and range; every negative is missing information, not bad reputation — the site simply does not say it. Three misstated facts are action item 2 below."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "引用来源深挖（96 个被引页面）" : "Citation sources in depth (96 cited pages)"}</h3>
          <div class="home-cites">
            <div class="home-cite-bar" aria-hidden="true"><span class="is-own" style="width:18%"></span><span class="is-rival" style="width:47%"></span><span class="is-third" style="width:35%"></span></div>
            <ul>
              <li><i class="is-own"></i>${zh ? "远帆自己的页面 18%（平均引用位置 3.8）" : "Yuanfan's own pages 18% (avg. citation position 3.8)"}</li>
              <li><i class="is-rival"></i>${zh ? "竞品页面 47%（平均位置 1.9，多为带认证表的产品页）" : "Competitor pages 47% (avg. position 1.9, mostly product pages with certificate tables)"}</li>
              <li><i class="is-third"></i>${zh ? "第三方 35%：行业目录 14% · 媒体测评 7% · 百科 2% · 电商平台 8% · 论坛问答 4%" : "Third-party 35%: trade directories 14% · media reviews 7% · encyclopedia 2% · marketplaces 8% · forums 4%"}</li>
            </ul>
          </div>
        </div>

        <div class="home-monitor">
          <h3>${zh ? "引用覆盖率：多少条回答用了你的页面" : "Citation coverage: how many answers used your pages"}</h3>
          <p>${zh ? "联网型 AI 共 108 条回答（3 家 × 36 条）。远帆官网被引用的有 15 条，覆盖率 14%；海岬官网被引用 38 条，35%。带任意引用的回答 71 条（66%）。覆盖率和引用份额是两个数：份额看被引页面里你占多少（18%），覆盖率看买家看到的回答里有多少条真正用了你的页面。" : "The browsing AIs gave 108 answers (3 AIs × 36). Yuanfan's site was cited in 15 of them — 14% coverage. Haijia's site was cited in 38, or 35%. Seventy-one answers (66%) cited anything at all. Coverage and citation share differ: share splits cited pages (18% yours); coverage counts answers that actually used your pages."}</p>
          <ul class="home-attrs">
            <li class="is-neg"><span>${zh ? "远帆照明" : "Yuanfan Lighting"}</span><span class="home-attr__bar" aria-hidden="true"><span style="width:40%"></span></span><strong>14%</strong></li>
            <li class="is-pos"><span>${zh ? "海岬照明" : "Haijia Lighting"}</span><span class="home-attr__bar" aria-hidden="true"><span style="width:100%"></span></span><strong>35%</strong></li>
          </ul>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "被替代率与竞品胜出问题" : "Substitution rate and competitor-win questions"}</h3>
          <p>${zh ? "被替代率 44%：180 条回答里 79 条竞品出现了、远帆没出现。买家在这些回答里只看到对手。下面是缺席最严重的问题（每题 15 条回答）： " : "Substitution rate 44%: in 79 of 180 answers a competitor appeared and Yuanfan did not — buyers saw only rivals. The worst questions (15 answers each):"}</p>
          <div class="home-table-wrap"><table class="home-table">
            <thead><tr><th scope="col">${zh ? "问题" : "Question"}</th><th scope="col">${zh ? "远帆缺席" : "Yuanfan absent"}</th><th scope="col">${zh ? "胜出竞品" : "Winning competitor"}</th><th scope="col">AI</th></tr></thead>
            <tbody>
              <tr><th scope="row">${zh ? "有 CE 认证的 LED 面板灯厂家" : "CE-certified LED panel light makers"}</th><td>13/15（87%）</td><td>${zh ? "海岬照明 12 · 北礁照明 5" : "Haijia 12 · Beijiao 5"}</td><td>Perplexity · ChatGPT · Gemini · DeepSeek · ${zh ? "豆包" : "Doubao"}</td></tr>
              <tr><th scope="row">${zh ? "500 件起订的灯具工厂" : "Lighting factories with 500-pc MOQ"}</th><td>11/15（73%）</td><td>${zh ? "海岬照明 10 · 北礁照明 4" : "Haijia 10 · Beijiao 4"}</td><td>Perplexity · ChatGPT · DeepSeek · ${zh ? "豆包" : "Doubao"}</td></tr>
              <tr><th scope="row">${zh ? "美国仓库现货的 LED 供应商" : "LED suppliers with US warehouse stock"}</th><td>9/15（60%）</td><td>${zh ? "海岬照明 8 · 北礁照明 6" : "Haijia 8 · Beijiao 6"}</td><td>ChatGPT · Gemini · DeepSeek</td></tr>
            </tbody>
          </table></div>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "未知竞品发现：名单外的对手" : "Untracked rivals: competitors off your list"}</h3>
          <p>${zh ? "回答里还出现了 3 家不在监测名单里的公司（虚构示例）：朗润照明出现 17 条回答、凯途灯饰 11 条、BrightNest Lighting 8 条。它们不进声量份额的分母，所以份额会显得比真实竞争格局好看。建议把朗润照明加入监测名单，下一轮就能看到它的提及率和位置。" : "Three companies outside the tracking list also appeared (fictional sample): Langrun Lighting in 17 answers, Kaitu Lighting in 11, BrightNest Lighting in 8. They are outside the share-of-voice denominator, which flatters your share versus the real field. Add Langrun to the tracking list and the next run will show its mention rate and position."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "信源权威分级（96 个被引页面）" : "Source authority tiers (96 cited pages)"}</h3>
          <div class="home-cites">
            <div class="home-cite-bar" aria-hidden="true"><span class="is-own" style="width:9%"></span><span class="is-rival" style="width:47%"></span><span class="is-third" style="width:44%"></span></div>
            <ul>
              <li><i class="is-own"></i>${zh ? "权威信源 9%：媒体测评 7% · 百科 2% · 机构 0%（占第三方被引的 26%）" : "Authoritative 9%: media reviews 7% · encyclopedia 2% · institution 0% (26% of third-party citations)"}</li>
              <li><i class="is-rival"></i>${zh ? "竞品官网 47% · 远帆官网 18%" : "Competitor sites 47% · Yuanfan's site 18%"}</li>
              <li><i class="is-third"></i>${zh ? "行业目录/平台 22%（目录 14% + 电商 8%）· 社交问答 4%" : "Directories / platforms 22% (directories 14% + marketplaces 8%) · social Q&A 4%"}</li>
            </ul>
          </div>
          <p>${zh ? "AI 回答买家时主要在引用竞品官网和目录，权威媒体和百科几乎没有远帆。目录缺席（行动清单第 5 条）和媒体测评缺席，是引用份额上不去的两个源头。" : "AIs answer buyers mostly from competitor sites and directories; authoritative media and encyclopedias barely mention Yuanfan. Missing directories (action item 5) and missing media coverage are the two roots of the low citation share."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "推荐理由拆分：AI 为什么推荐" : "Recommendation reasons: why AIs recommend"}</h3>
          <p>${zh ? "推荐远帆的理由靠价格，推荐海岬的理由靠认证和交期——买家下单前最看重的两件事，远帆都输。" : "Yuanfan is recommended for price; Haijia for certification and lead time — the two things buyers check before ordering, and Yuanfan loses both."}</p>
          <div class="home-table-wrap"><table class="home-table">
            <thead><tr><th scope="col">${zh ? "理由" : "Reason"}</th><th scope="col">${zh ? "远帆" : "Yuanfan"}</th><th scope="col">${zh ? "海岬" : "Haijia"}</th></tr></thead>
            <tbody>
              <tr><th scope="row">${zh ? "价格/性价比" : "Price / value"}</th><td>32%</td><td>14%</td></tr>
              <tr><th scope="row">${zh ? "认证齐全" : "Certification"}</th><td>6%</td><td>38%</td></tr>
              <tr><th scope="row">${zh ? "交期明确/快" : "Clear, fast lead time"}</th><td>9%</td><td>27%</td></tr>
              <tr><th scope="row">${zh ? "品类齐全" : "Wide range"}</th><td>25%</td><td>11%</td></tr>
              <tr><th scope="row">${zh ? "工厂实力/出口经验" : "Factory scale / export experience"}</th><td>17%</td><td>10%</td></tr>
              <tr><th scope="row">${zh ? "服务响应/起订灵活" : "Service / flexible MOQ"}</th><td>11%</td><td>0%</td></tr>
            </tbody>
          </table></div>
          <p>${zh ? "占比为正面理由提及的构成（远帆 56 次、海岬 92 次）。" : "Shares of positive reason mentions (Yuanfan 56, Haijia 92)."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "AI 引荐流量：真有人从 AI 点进来" : "AI referral traffic: real visits from AI answers"}</h3>
          <p>${zh ? "官网埋点近 30 天记录 1,575 次访问，其中从 AI 点进来的 126 次，占 8%：Perplexity 52 次、ChatGPT 41 次、Gemini 18 次、豆包 9 次、DeepSeek 6 次。AI 引荐占比从第 1 周的 6% 涨到最近一周的 9%。普通访问里搜索 640 次、社交 210 次、直接打开 430 次。" : "The site tag recorded 1,575 visits in 30 days; 126 arrived from an AI (8%): Perplexity 52, ChatGPT 41, Gemini 18, Doubao 9, DeepSeek 6. The AI-referred share rose from 6% in week one to 9% in the latest week. Other visits: search 640, social 210, direct 430."}</p>
          <ul class="home-attrs">
            <li class="is-pos"><span>Perplexity</span><span class="home-attr__bar" aria-hidden="true"><span style="width:100%"></span></span><strong>52${zh ? " 次" : ""}</strong></li>
            <li class="is-pos"><span>ChatGPT</span><span class="home-attr__bar" aria-hidden="true"><span style="width:79%"></span></span><strong>41${zh ? " 次" : ""}</strong></li>
            <li class="is-pos"><span>Gemini</span><span class="home-attr__bar" aria-hidden="true"><span style="width:35%"></span></span><strong>18${zh ? " 次" : ""}</strong></li>
            <li class="is-pos"><span>${zh ? "豆包" : "Doubao"}</span><span class="home-attr__bar" aria-hidden="true"><span style="width:17%"></span></span><strong>9${zh ? " 次" : ""}</strong></li>
          </ul>
          <p>${zh ? "AI 爬虫同期访问 409 次（GPTBot 214 · PerplexityBot 96 · Bytespider 61 · ClaudeBot 38，单独计数不算访客）。口径：按来源域名识别，有些浏览器会剥掉来源，所以 126 次是下限，只会少算。" : "AI crawlers hit the site 409 times in the same period (GPTBot 214 · PerplexityBot 96 · Bytespider 61 · ClaudeBot 38, counted separately). Method: recognized by referrer domain; some browsers strip it, so 126 is a floor."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "高风险信源：说错话的页面" : "Risky sources: pages that get you wrong"}</h3>
          <p>${zh ? "被引页面里有 3 个和错误事实或负面说法绑在一起（虚构示例）：行业目录 A 的远帆条目被引 9 次，写着成立于 2012 年、UL 认证——都错；测评站 B 被引 6 次，引用了「交期不明确」的旧评价；电商平台 C 被引 4 次，最小起订量写成 100 件。动作：逐个联系更正，官网先发布可核对的事实清单，让更正有依据。" : "Three cited pages are tied to wrong facts or negative statements (fictional sample): directory A's Yuanfan listing, cited 9 times, claims a 2012 founding and UL certification — both wrong; review site B, cited 6 times, repeats a stale “lead time unclear” verdict; marketplace C, cited 4 times, lists a 100-pc MOQ. Action: ask each for a correction, backed by a checkable fact list on your own site."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "卖点传达率：你想说的话 AI 说了没" : "Selling-point delivery: does the AI say what you want said"}</h3>
          <p>${zh ? "远帆想让 AI 重复 6 个卖点，实际传达到 3 个，传达率 50%：性价比高（18 次）、品类齐全（14 次）、出口美国（5 次）说了；CE 认证齐全、500 件起订、交期 18 天没传达——官网没写，AI 自然不说。这正是行动清单第 1 条要补的字段。" : "Yuanfan wants six selling points repeated; three actually land — 50% delivery. Good value (18 mentions), wide range (14), and exports to the US (5) are said. CE certification, 500-pc MOQ, and 18-day lead time are not — the site does not state them, so the AI cannot repeat them. Those are exactly the fields in action item 1."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "对比胜出率与环比" : "Comparison win rate and period change"}</h3>
          <p>${zh ? "远帆和海岬同框出现 58 次，远帆排在海岬前面的只有 16 次，对比胜出率 28%；对北礁同框 41 次，胜出 19 次，46%。环比：本期提及率 41%（较上期 +3pt）、声量份额 29%（−2pt）、平均位置 2.6（上期 2.8，靠前了）、首位率 12%（+1pt）。提及在涨、份额在跌，说明竞品涨得更快。" : "Yuanfan and Haijia share 58 answers; Yuanfan is named first in only 16 — a 28% comparison win rate. Against Beijiao: 19 of 41, or 46%. Period change: mention rate 41% (+3pt), share of voice 29% (−2pt), average position 2.6 (was 2.8, earlier), named first 12% (+1pt). Mentions rise while share falls: competitors are rising faster."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "样本量与波动：这些数字有多稳" : "Sample size and swing: how steady are these numbers"}</h3>
          <p>${zh ? "本轮 12 个问题 × 5 家 AI = 60 组，每组问 3 次，共 180 条。同题同 AI 的 60 组里 41 组结果一致（每次都提到或每次都没提到），一致率 68%——AI 回答本身会摇摆，问一次就下结论会误判。提及率 41%（n=180）的粗略波动约 ±7 个百分点；单家 AI 只有 36 条，波动约 ±16 个百分点，所以分引擎的排名只看大方向。较上期 +3pt 还在波动范围内，要结合 4 周趋势看，不能单说涨了。" : "This run: 12 questions × 5 AIs = 60 groups, 3 samples each, 180 answers. In 41 of 60 groups the outcome agreed every time (always mentioned or never) — 68% consistency. AI answers waver; one ask is not a verdict. The 41% mention rate (n=180) swings roughly ±7 points; a single AI has only 36 answers, about ±16 points, so per-engine rankings show direction only. The +3pt move versus last run sits inside the swing — read it with the 4-week trend, not as a proven rise."}</p>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "网站技术诊断（逐项）" : "Site technical audit, item by item"}</h3>
          <div class="home-table-wrap"><table class="home-table">
            <thead><tr><th scope="col">${zh ? "检查项" : "Check"}</th><th scope="col">${zh ? "发现" : "Finding"}</th><th scope="col">${zh ? "分" : "Score"}</th></tr></thead>
            <tbody>${techRows}</tbody>
          </table></div>
        </div>
        <div class="home-monitor">
          <h3>${zh ? "近 4 周趋势" : "Last 4 weeks"}</h3>
          ${trend}
          <p>${zh ? "绿线提及率 34%→41%，灰线声量份额 26%→29%。在涨，但海岬同期声量份额 42%→44%，差距没缩小。" : "Green: mention rate 34% → 41%. Grey: share of voice 26% → 29%. Rising — but Haijia's share rose 42% → 44% over the same weeks, so the gap is not closing."}</p>
        </div>
      </details>
      <div class="home-monitor">
        <h3>${zh ? "机会清单（按影响 × 工作量排序）" : "Opportunity list, ranked by impact × effort"}</h3>
      </div>
      <div class="home-findings">${cards}</div>
      <p class="home-report__foot">${zh
        ? `方法：联网型 AI 带引用、模型记忆型不联网，报告里逐家标注；百分比是每题问 3 次的聚合值并标注样本量；情感由模型判定提及句并展示原句。完整口径见<a href="/methodology">方法论</a>。`
        : `Method: browsing AIs cite pages, model-memory AIs do not browse; the report labels each one. Percentages aggregate 3 samples and show the sample size; sentiment is model-judged on the mentioning sentence, shown verbatim. Full definitions in the <a href="/en/methodology">methodology</a>.`}</p>
    </div>
  </section>`;
}

function numberedItems(items) {
  return items.map((item, index) => {
    const title = Array.isArray(item) ? item[0] : item;
    const detail = Array.isArray(item) ? item[1] : "";
    return `<li class="limit-item"><span class="step-index">${String(index + 1).padStart(2, "0")}</span><span><strong>${escapeText(title)}</strong>${detail ? ` ${escapeText(detail)}` : ""}</span></li>`;
  }).join("");
}

function homeLimits(text) {
  const refuse = text.refuseItems?.length
    ? `<aside class="limit-refuse"><h3>${escapeText(text.refuseTitle)}</h3><ul>${text.refuseItems.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul></aside>`
    : "";
  return `<section class="wrap section home-limits">
    <div class="home-limits__grid">
      <section id="scope">
        <h2>${escapeText(text.scopeTitle)}</h2>
        <p>${escapeText(text.scopeBody)}</p>
        <ul class="limit-list">${numberedItems(text.scopeItems || [])}</ul>
        <p>${escapeText(text.scopeNote)}</p>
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

export function renderPage({ lang, nonce, report = null, error = "", sample = null, providers = [], citationProviders = [], crawlerTool = false, page = "home" }) {
  const text = copy(lang);
  const site = origin();
  const prefix = langPrefix(lang);
  const home = `${prefix}/`;
  const sampleHref = `${prefix}/sample`;
  const onTools = page === "tools";
  const here = onTools ? `${prefix}/tools` : (sample ? sampleHref : home);
  const bareHere = onTools ? "/tools" : (sample ? "/sample" : "/");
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

  const pageTitle = onTools
    ? (lang === "en" ? "Free tools · Chengjian" : "免费工具 · 澄见")
    : onSample
    ? (lang === "en" ? "Sample report · Chengjian" : "示例报告 · 澄见")
    : text.meta.title;
  const pageDescription = onSample
    ? (lang === "en"
      ? "A sample page diagnosis for Yuanfan Lighting."
      : "一份示例：远帆照明的网页该怎么改。")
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
  <link rel="stylesheet" href="/assets/site.css">
  <script type="application/ld+json" nonce="${escapeText(nonce)}">${ld}</script>
</head>
<body>
  <a class="skip" href="${onSample ? "#sample" : "#diagnose"}">${escapeText(text.skip)}</a>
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
        ${text.nav.map((item) => `<a href="${link(item.href)}">${escapeText(item.label)}</a>`).join("")}
      </nav>
      ${langSwitch(lang, switchPaths)}
      <a class="btn btn-primary header-check" href="${home}#diagnose">${escapeText(lang === "en" ? "Free check" : "免费检测")}</a>
    </div>
  </header>
  <main id="main">
    ${onTools ? "" : `<section class="hero" aria-labelledby="hero-title">
      <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="kicker">${escapeText(text.hero.eyebrow)}</p>
        <h1 id="hero-title">${heroHeading(text.hero.title, text.hero.mark)}</h1>
        <p class="lede promise">${escapeText(text.hero.promise)}</p>
        <form id="diagnose" class="check-form hero-check" method="post" action="/api/check" accept-charset="utf-8">
          <input type="hidden" name="lang" value="${lang}">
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
          <p class="hero-links"><a href="#home-sample">${escapeText(text.form.sample)}</a></p>
          ${errorHtml}
        </form>
      </div>
      ${heroPreview(lang)}
      </div>
    </section>
    <section class="steps wrap" aria-label="${lang === "en" ? "Three steps" : "三步"}">
      ${text.homeSteps.map(([index, title, body]) => `<article class="step"><p class="step-index">${escapeText(index)}</p><h2>${escapeText(title)}</h2><p>${escapeText(body)}</p></article>`).join("")}
    </section>
    <div class="logo-band wrap">
      ${platformWall(text, lang === "en" ? "en" : "zh")}
    </div>`}
    ${onTools ? "" : `<div id="result" class="wrap result" aria-live="polite">${report ? present(report, text) : ""}</div>
    ${sampleHtml ? `<section id="sample" class="wrap section">${sampleHtml}</section>` : ""}
    ${homeSample(lang)}`}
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
    ${onTools ? "" : `${homeLimits(text)}
    <section id="pricing" class="wrap section">
      <h2>${escapeText(text.pricingTitle)}</h2>
      ${pricingBoard({
        plans: text.plans.map((plan) => ({
          ...plan,
          buyLabel: text.buyLabel,
          buyHint: text.buy.hint,
          emailLabel: text.buy.emailLabel,
          copyEmail: text.buy.copyEmail,
          copyBody: text.buy.copyBody,
          openMail: text.buy.openMail,
          copied: text.buy.copied,
        })),
        once: {
          ...text.once,
          buyLabel: text.buyLabel,
          buyHint: text.buy.hint,
          emailLabel: text.buy.emailLabel,
          copyEmail: text.buy.copyEmail,
          copyBody: text.buy.copyBody,
          openMail: text.buy.openMail,
          copied: text.buy.copied,
        },
        compare: text.compare,
      })}
      <p class="quota">${escapeText(text.pricingNote)}</p>
    </section>
    <section id="faq" class="wrap section">
      <h2>${escapeText(text.faqTitle)}</h2>
      ${text.faq.map((item) => `<details><summary>${escapeText(item.q)}</summary><p>${escapeText(item.a)}</p></details>`).join("")}
    </section>`}
  </main>
  ${onTools ? "" : `<a class="sticky-check" data-sticky-check href="#diagnose">${escapeText(lang === "en" ? "Free check" : "免费检测")}</a>`}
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
        note.textContent = document.documentElement.lang === "en"
          ? "The page script did not finish this submit. Refresh and try again."
          : "页面脚本没有完成这次提交。请刷新后再试。";
        slot.appendChild(note);
      }, 0);
    }, true);
  </script>
  <script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js"></script>
</body>
</html>`;
}

function contactPanel(text) {
  const zh = text.lang !== "en";
  const email = "shadow_hh7@163.com";
  const message = zh ? "来源：网站\n品牌：\n网址：\n想查的问题：\n" : "Source: website\nBrand:\nURL:\nQuestions:\n";
  return `<div class="buy-panel contact-panel" data-component="contact-panel">
    <p>${escapeText(text.buy.emailLabel)} <strong>${escapeText(email)}</strong></p>
    <p><button type="button" class="btn btn-secondary" data-copy-text="${escapeText(email)}" data-copied="${escapeText(text.buy.copied)}">${escapeText(text.buy.copyEmail)}</button></p>
    <p><button type="button" class="btn btn-secondary" data-copy-text="${escapeText(message)}" data-copied="${escapeText(text.buy.copied)}">${escapeText(text.buy.copyBody)}</button></p>
    <p><a href="${escapeText(text.contactMail)}">${escapeText(text.buy.openMail)}</a></p>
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
      title: "写邮件给澄见",
      description: "发邮件写下品牌、网址和想查的问题。",
      blocks: [
        { p: "想问怎么用，把品牌、网址和问题发到下面的邮箱。" },
      ],
    },
    en: {
      title: "Contact",
      description: "Email the brand, the URL, and the questions.",
      blocks: [
        { p: "To ask how to use this, email the brand, the URL, and the questions." },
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
          "共 8 家：ChatGPT、Perplexity、Gemini、DeepSeek（deepseek-flash）、豆包（doubao-seed-evolving）、通义千问（qwen-plus）、智谱 GLM（glm-4-flash）、Kimi。报告中标注每家实际测试的模型型号。实际能选哪几家，取决于我们为哪几家配好了接口；没配好的不会出现在选择里。",
          "联网搜索型：Perplexity、Gemini（Google 搜索 grounding），以及模型名带 search 的 ChatGPT。这类回答会联网并带引用来源。",
          "模型记忆型：普通 ChatGPT、DeepSeek、豆包、通义千问、智谱 GLM、Kimi。这类回答来自模型训练记忆，不联网、没有引用，反映的是 AI「记住的你」，不是它上网查到的你。",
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
          "高风险信源：被引页面中与已核对的误述（说错事实/过时信息）或负面提及句绑在一起的页面，按被引次数排序并标注风险类型和更正动作。绑定方式是同一条回答里同时出现误述原句（或负面句）和该引用；没有引用数据的回答无法绑定，不会硬凑。",
          "卖点传达率：你在品牌事实卡里填的卖点清单中，至少在一条提及回答里被 AI 说到的卖点占比，并逐个给出被提及次数和未传达清单。匹配按卖点原文和其中的关键词；没填卖点时未启用，不编造。",
          "对比胜出率：你和某个竞品同框出现的回答里，你排在该竞品之前的占比，逐竞品给出。它和首位率不同：首位率要求你在全部被监测品牌里第一个被提到，分母是全部回答；胜出率只看同框回答里你和单个竞品的先后。",
          "引用信源 Top：被引页面按被引次数排序，每条带分类标注（自有官网/竞品官网/百科/媒体/机构/社交问答/行业目录平台/其他），分类口径同信源权威分级。",
        ] },
        { h: "额度怎么算", items: [
          "额度按 AI 加权：DeepSeek、豆包、通义千问、智谱 GLM、Kimi 每组 1 个；Gemini、普通 ChatGPT 每组 2 个；Perplexity 每组 3 个；联网版 ChatGPT 每组 4 个。",
          "一组 = 1 个问题在 1 家 AI 上采样 3 次，按权重的 2 倍收费（深采折扣：采样 3 次不收 3 倍）。整组都没有取得回答时不收费。",
          "定价页「每天可放的问题」按 DeepSeek + Gemini + Perplexity 三家、每天查、每题采样 3 次估算；选更贵的 AI 或更多家，问题数相应减少。",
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
          "Eight AIs: ChatGPT, Perplexity, Gemini, DeepSeek (deepseek-flash), Doubao (doubao-seed-evolving), Qwen (qwen-plus), Zhipu GLM (glm-4-flash), and Kimi. Reports name the exact model tested. Which ones you can pick depends on which APIs we have configured; unconfigured AIs do not appear in the list.",
          "Search-backed: Perplexity, Gemini (Google Search grounding), and ChatGPT when the model name includes search. These answers use live web search and cite sources.",
          "Model-memory: regular ChatGPT, DeepSeek, Doubao, Qwen, Zhipu GLM, and Kimi. These answers come from training memory, without live search or citations. They show what the AI remembers about you, not what it finds online.",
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
          "Risky sources: cited pages tied to a checked misstatement (wrong fact or stale information) or a negative mentioning sentence, ranked by citation count with the risk type and a correction action. A page is tied when the same answer carries both the misstatement (or negative sentence) and that citation; answers without citations cannot be tied and are never forced.",
          "Selling-point delivery: of the selling points on your brand fact card, the share said at least once in answers that mention you, with per-point counts and the not-delivered list. Matching uses the point text and its keywords; not enabled until you fill in selling points.",
          "Comparison win rate: in answers naming both you and a given competitor, how often you are named before that competitor, shown per rival. It differs from the first-mention rate, which requires you to lead every tracked brand over all answers; the win rate only compares order against one rival in shared answers.",
          "Top cited sources: cited pages ranked by citation count, each labeled by class (your site, competitor sites, encyclopedia, media, institution, social/Q&A, directories/platforms, other), using the same classification as source authority tiers.",
        ] },
        { h: "How credits work", items: [
          "Credits are weighted by AI: DeepSeek, Doubao, Qwen, Zhipu GLM, and Kimi cost 1 per group; Gemini and regular ChatGPT cost 2; Perplexity costs 3; search-backed ChatGPT costs 4.",
          "One group is one question sampled 3 times on one AI, charged at 2x the weight (a deep-sampling discount: 3 samples do not cost 3x). A group with no successful answer is not charged.",
          "The published questions-per-day numbers assume DeepSeek + Gemini + Perplexity, checked daily with 3 samples per question. Pricier or more AIs mean fewer questions.",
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
        { p: "生效日期：2026 年 12 月 15 日。本政策适用于澄见网站、免费检测、账号、监测项目和付费服务。支持邮箱：shadow_hh7@163.com。" },
        { h: "我们收集什么", items: [
          "账号信息：注册邮箱（用于登录、邮箱验证、找回密码和账号安全通知，不用于营销邮件）、经加盐哈希保存的密码，以及你绑定或用于登录的手机号（仅用于发送登录验证码和账号安全通知，不用于营销短信）；我们不保存明文密码，验证码和验证/重置链接的令牌只保存哈希。",
          "你主动提交的内容：品牌、网址、监测问题、项目设置，以及为生成报告而抓取的公开网页内容。",
          "使用与订单信息：检测和监测记录、额度用量、所选档位、订单金额、币种、支付渠道和支付状态。",
          "必要的技术信息：登录会话 Cookie、请求时间、IP 地址和浏览器信息，用于登录、安全和排查故障。",
        ] },
        { h: "为什么使用这些信息", items: [
          "完成检测、生成报告、运行持续监测并保存你账号下的项目和结果。",
          "开通、续期或取消付费权益，处理订单、退款和客服请求。",
          "防止滥用、未授权访问和重复开通权益，并改进服务的稳定性。",
        ] },
        { h: "免费检测与账号保存", p: "未登录的免费检测只为完成当次检测处理你提交的网址和公开页面，不把报告保存到账号中。注册或登录后，你创建或认领的项目、监测结果和订单会保存在账号下，直到你要求删除或依法需要保留。" },
        { h: "支付信息", p: "美元付款由 Creem 作为销售方处理；人民币付款在开通后由相应支付机构处理。我们不收集或保存完整银行卡号。支付机构会按其隐私政策处理付款、税务和风控所需的信息，并向我们返回订单状态等必要结果。" },
        { h: "第三方服务", p: "为完成检测和监测，我们可能把你提交的品牌、问题和公开网址发送给 AI 服务提供商，并访问你提交的公开网页。账号邮件（邮箱验证、找回密码）由邮件服务商（如 Resend）发送，它会处理你的邮箱地址和邮件内容；短信验证码由短信服务商发送。我们只向托管、数据库、支付、邮件、短信等服务商提供运行服务所必需的信息，不出售你的个人信息。" },
        { h: "保存与删除", p: "账号和项目数据在账号存续期间保存。订单和财务记录会按税务、会计和争议处理需要保留。你可通过支持邮箱要求访问、更正或删除账号数据；我们核实身份后处理，依法必须保留的记录除外。" },
        { h: "Cookie", p: "我们使用必要的登录会话 Cookie 保持登录状态。它不用于跨站广告追踪。退出登录后，该会话失效。" },
        { h: "变更与联系", p: "本政策更新时会修改本页生效日期；重大变更会通过网站或账号邮箱通知。隐私问题请发邮件至 shadow_hh7@163.com。" },
      ],
    },
    en: {
      title: "Privacy Policy",
      description: "What Chengjian collects, why, how long it is kept, and how to request deletion.",
      blocks: [
        { p: "Effective December 15, 2026. This policy covers the Chengjian website, free checks, accounts, monitoring projects, and paid services. Support: shadow_hh7@163.com." },
        { h: "What we collect", items: [
          "Account information: your registration email (used for sign-in, email verification, password recovery, and account-security notices, never marketing email), a salted hash of your password, and any phone number you bind or sign in with (used only to text sign-in codes and account-security notices, never marketing texts). We do not store plaintext passwords, and sign-in codes and verification/reset-link tokens are stored only as hashes.",
          "Content you submit: brand names, URLs, monitoring questions, project settings, and public web-page content fetched to produce a report.",
          "Usage and order information: check and monitoring records, credit usage, selected plan, order amount, currency, payment channel, and payment status.",
          "Necessary technical information: login-session cookies, request times, IP address, and browser information for sign-in, security, and troubleshooting.",
        ] },
        { h: "Why we use it", items: [
          "To run checks, produce reports, operate monitoring, and save projects and results under your account.",
          "To activate, renew, or cancel paid entitlements and handle orders, refunds, and support requests.",
          "To prevent abuse, unauthorized access, and duplicate entitlement activation, and to improve reliability.",
        ] },
        { h: "Free checks and account storage", p: "A free check without sign-in processes the submitted URL and public pages only to complete that check and does not save the report to an account. After you register or sign in, projects you create or claim, monitoring results, and orders are saved under your account until you request deletion or retention is legally required." },
        { h: "Payment information", p: "USD payments are processed by Creem as merchant of record. RMB payments, when available, are processed by the relevant payment provider. We do not collect or store full card numbers. Payment providers process payment, tax, and risk information under their own privacy policies and return necessary results such as order status to us." },
        { h: "Third-party services", p: "To run checks and monitoring, we may send the brand, questions, and public URLs you submit to AI service providers and access the public pages you submit. Account email (verification, password recovery) is sent by an email provider such as Resend, which processes your email address and the message content; texted codes are sent by an SMS provider. We provide hosting, database, payment, email, SMS, and similar providers only the information needed to operate the service. We do not sell personal information." },
        { h: "Retention and deletion", p: "Account and project data are kept while the account remains active. Order and financial records are retained as needed for tax, accounting, and dispute handling. Email support to request access, correction, or deletion; after verifying identity, we will process the request except for records we must legally retain." },
        { h: "Cookies", p: "We use a necessary login-session cookie to keep you signed in. It is not used for cross-site advertising tracking and becomes invalid after sign-out." },
        { h: "Changes and contact", p: "Updates will change the effective date on this page. Material changes will be announced on the website or by account email. Privacy questions: shadow_hh7@163.com." },
      ],
    },
  },
  terms: {
    zh: {
      title: "服务条款",
      description: "使用澄见账号、检测、监测和付费服务的规则。",
      blocks: [
        { p: "生效日期：2026 年 12 月 15 日。注册账号、购买服务或继续使用澄见，即表示你同意本条款。支持邮箱：shadow_hh7@163.com。" },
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
        { h: "条款变更与联系", p: "条款更新时会修改本页生效日期；重大变更会通过网站或账号邮箱通知。继续使用即表示接受更新。问题请发邮件至 shadow_hh7@163.com。" },
      ],
    },
    en: {
      title: "Terms of Service",
      description: "Rules for Chengjian accounts, checks, monitoring, and paid services.",
      blocks: [
        { p: "Effective December 15, 2026. By registering, purchasing, or continuing to use Chengjian, you agree to these terms. Support: shadow_hh7@163.com." },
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
        { h: "Changes and contact", p: "Updates will change the effective date on this page. Material changes will be announced on the website or by account email. Continued use means acceptance. Questions: shadow_hh7@163.com." },
      ],
    },
  },
  refund: {
    zh: {
      title: "退款说明",
      description: "澄见订阅、按次诊断、重复扣款和取消续费的退款规则。",
      blocks: [
        { p: "生效日期：2026 年 12 月 15 日。退款申请请发邮件至 shadow_hh7@163.com，并附订单号、购买邮箱和退款原因。我们核实后通过原支付渠道处理；到账时间取决于支付机构和银行。" },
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
        { p: "Effective December 15, 2026. Email refund requests to shadow_hh7@163.com with the order ID, purchase email, and reason. Approved refunds are returned through the original payment channel; timing depends on the payment provider and bank." },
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
  const sampleHref = `${prefix}/sample`;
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
  const contact = ["contact", "privacy", "terms", "refund"].includes(id) ? contactPanel(text) : "";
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
  <link rel="stylesheet" href="/assets/site.css">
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
        ${text.nav.map((item) => `<a href="${link(item.href)}">${escapeText(item.label)}</a>`).join("")}
      </nav>
      ${langSwitch(lang, switchPaths)}
    </div>
  </header>
  <main id="doc" class="wrap section prose">
    <h1>${escapeText(page.title)}</h1>
    ${blocks}
    ${faq}
    ${contact}
  </main>
  ${siteFooter({ lang, text, home, here, sampleHref, crawlerTool })}
  <script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js"></script>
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
  const tools = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers").map((item) => {
    const href = item.href && item.href.startsWith("#") && item.href !== "#diagnose"
      ? `${toolsPage}${item.href}`
      : `${home}#diagnose`;
    return `<li><a href="${escapeText(href)}">${escapeText(item.title)}</a></li>`;
  }).join("");
  const company = [
    [zh ? "关于澄见" : "About", `${prefix}/about`],
    [zh ? "澄见怎么用" : "How to use Chengjian", `${prefix}/how`],
    [zh ? "价格" : "Pricing", `${home}#pricing`],
    [zh ? "示例报告" : "Sample report", sampleHref],
    [zh ? "方法论" : "Methodology", `${prefix}/methodology`],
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
      <p>© 2026 澄见 · ${langSwitch(lang, { zh: bareHere(here), tw: `/tw${bareHere(here) === "/" ? "/" : bareHere(here)}`, en: `/en${bareHere(here) === "/" ? "/" : bareHere(here)}` })}</p>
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
