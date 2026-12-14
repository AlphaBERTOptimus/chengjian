import { copy } from "./copy.mjs";
import { pricingBoard, reportView } from "./components.mjs";
import { jsonLd, origin } from "../seo.mjs";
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
  const home = lang === "en" ? "/en/" : "/";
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
  const findings = zh
    ? [
      ["产品页没写认证和最小起订量。", "海外买家比的是认证和起订量。AI 答不出，询盘会去海岬照明、北礁照明。", "在产品页写上你们有的认证，以及最小起订量。", ""],
      ["英文页没写工厂在哪，也没写出口了多久。", "买家不知道你们是不是能出货的工厂。", "写上工厂所在的城市，以及出口过哪些市场。", ""],
      ["询盘页 AI 读不到。", "买家问供应商时，AI 用不上你们的询盘说明。", "把询盘页里的关键句写成页面上的文字。", "把这条转给做网站的同事"],
    ]
    : [
      ["The product page does not name the certificates or the minimum order.", "Overseas buyers compare certificates and the minimum order. If an AI cannot answer, the inquiry goes to Haijia Lighting or Beijiao Lighting.", "On the product page, name the certificates you hold and the minimum order.", ""],
      ["The English page does not say where the factory is, or how long you have exported.", "A buyer cannot tell whether you are a factory that can ship.", "Name the city of the factory, and the markets you have exported to.", ""],
      ["An AI cannot read the inquiry page.", "When a buyer asks for a supplier, an AI cannot use your inquiry notes.", "Put the key sentences from the inquiry page into the page text.", "Pass this to the person who edits the site"],
    ];
  const cards = findings.map(([problem, impact, fix, hand]) => `<article class="home-finding">
      <h3>${zh ? "问题是什么" : "What is wrong"}</h3>
      <p>${escapeText(problem)}</p>
      <h3>${zh ? "对生意的影响" : "What it does to the business"}</h3>
      <p>${escapeText(impact)}</p>
      <h3>${zh ? "怎么改" : "What to change"}</h3>
      <p>${escapeText(fix)}</p>
      ${hand ? `<p class="home-finding__hand">${escapeText(hand)}</p>` : ""}
    </article>`).join("");
  return `<section id="home-sample" class="wrap section home-sample">
    <p class="kicker">${zh ? "示例报告" : "Sample report"}</p>
    <h2>${zh ? "一份报告，只回答三件事" : "One report, three answers"}</h2>
    <p>${zh ? "远帆照明是编出来的，不是真实客户。海岬照明、北礁照明也是编的。" : "Yuanfan Lighting is invented. Haijia Lighting and Beijiao Lighting are invented too."}</p>
    <div class="home-report">
      <header class="home-report__top">
        <div>
          <p class="stamp">${zh ? "示例" : "Sample"}</p>
          <h3>${escapeText(zh ? "远帆照明 · 网站诊断" : "Yuanfan Lighting · site check")}</h3>
        </div>
        <div class="home-score"><span>72</span><small>/ 100</small></div>
      </header>
      <div class="home-findings">${cards}</div>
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
  const home = lang === "en" ? "/en/" : "/";
  const other = lang === "en" ? "/" : "/en/";
  const sampleHref = lang === "en" ? "/en/sample" : "/sample";
  const otherSample = lang === "en" ? "/sample" : "/en/sample";
  const onTools = page === "tools";
  const here = onTools
    ? (lang === "en" ? "/en/tools" : "/tools")
    : (sample ? (lang === "en" ? "/en/sample" : "/sample") : home);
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
  <link rel="alternate" hreflang="zh-Hans" href="${site}${onTools ? "/tools" : onSample ? "/sample" : "/"}">
  <link rel="alternate" hreflang="en" href="${site}${onTools ? "/en/tools" : onSample ? "/en/sample" : "/en/"}">
  <link rel="alternate" hreflang="x-default" href="${site}${onTools ? "/tools" : onSample ? "/sample" : "/"}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#0d1014">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeText(pageTitle)}">
  <meta property="og:description" content="${escapeText(pageDescription)}">
  <meta property="og:url" content="${site}${here}">
  ${ogImage}
  <meta property="og:locale" content="${lang === "en" ? "en_US" : "zh_CN"}">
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
      <a class="lang" href="${onTools ? (lang === "en" ? "/tools" : "/en/tools") : onSample ? otherSample : other}">${lang === "en" ? "中文" : "EN"}</a>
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
          <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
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
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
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
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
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
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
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
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
        <label>${escapeText(text.form.url)}<input name="url" type="url" required placeholder="https://example.com/" maxlength="2000"></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>` : ""}
    <section id="botcheck" class="wrap section">
      <h2>${escapeText(text.tools.botTitle)}</h2>
      <p>${escapeText(text.tools.botLead)}</p>
      <form id="bot-form" class="check-form" data-tool="bots" method="post" action="/api/bots" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
        <label>${escapeText(lang === "en" ? "IP or log lines" : "IP 或访问日志")}<textarea name="text" required rows="5" maxlength="60000" placeholder="${escapeText(text.tools.botHint)}"></textarea></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.botSubmit)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    <section id="prompts" class="wrap section">
      <h2>${escapeText(text.tools.promptTitle)}</h2>
      <p>${escapeText(text.tools.promptLead)}</p>
      <form id="prompt-form" class="check-form" data-tool="prompts" method="post" action="/api/prompts" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
        <label>${escapeText(text.tools.topic)}<input name="topic" required maxlength="80"></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    <section id="intent" class="wrap section">
      <h2>${escapeText(text.tools.intentTitle)}</h2>
      <p>${escapeText(text.tools.intentLead)}</p>
      <form id="intent-form" class="check-form" data-tool="intent" method="post" action="/api/intent" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
        <label>${escapeText(text.monitor.questions)}<textarea name="questions" required rows="4" maxlength="700"></textarea></label>
        <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>
      </form>
      <div data-tool-out></div>
    </section>
    <section id="sentiment" class="wrap section">
      <h2>${escapeText(text.features.find((item) => item.id === "sentiment").title)}</h2>
      <p>${escapeText(text.features.find((item) => item.id === "sentiment").detail)}</p>
      <form id="sentiment-form" class="check-form" data-tool="sentiment" method="post" action="/api/sentiment" accept-charset="utf-8">
        <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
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
};

export function renderDoc({ probe = "", lang = "zh", nonce = "", path = "", crawlerTool = false } = {}) {
  const id = docId(probe || path);
  if (probe && !path) return id;
  if (!id) return "";
  const text = copy(lang);
  const site = origin();
  const home = lang === "en" ? "/en/" : "/";
  const here = lang === "en" ? `/en/${id}` : `/${id}`;
  const sampleHref = lang === "en" ? "/en/sample" : "/sample";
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
  const contact = id === "contact" ? contactPanel(text) : "";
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
      <a class="lang" href="${lang === "en" ? `/${id}` : `/en/${id}`}">${lang === "en" ? "中文" : "EN"}</a>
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
  const match = String(path || "").match(/^\/(?:en\/)?([a-z-]+)\/?$/);
  const id = match ? match[1] : "";
  return Object.prototype.hasOwnProperty.call(DOCS, id) ? id : "";
}

function otherHere(here, lang) {
  if (lang === "en") return here.replace(/^\/en/, "") || "/";
  if (here === "/") return "/en/";
  return `/en${here}`;
}

export function siteFooter({ lang, text, home, here, sampleHref, crawlerTool }) {
  const zh = lang !== "en";
  const site = origin();
  const prompt = zh
    ? `澄见（${site}）是做什么的？适合想知道自己品牌在 AI 搜索里表现的外贸公司吗？`
    : `What does Chengjian (${site}) do? Is it a fit for a foreign-trade company that wants to know how its brand shows up in AI search?`;
  const q = encodeURIComponent(prompt);
  const ask = ASK_AIS.map((item) => `<a href="${escapeText(item.href(q))}" target="_blank" rel="noopener noreferrer" aria-label="${escapeText(item.name)}"><img src="/assets/logos/${item.file}" alt="" width="22" height="22"></a>`).join("");
  const toolsPage = zh ? "/tools" : "/en/tools";
  const tools = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers").map((item) => {
    const href = item.href && item.href.startsWith("#") && item.href !== "#diagnose"
      ? `${toolsPage}${item.href}`
      : `${home}#diagnose`;
    return `<li><a href="${escapeText(href)}">${escapeText(item.title)}</a></li>`;
  }).join("");
  const company = [
    [zh ? "关于澄见" : "About", `${home === "/en/" ? "/en/about" : "/about"}`],
    [zh ? "澄见怎么用" : "How to use Chengjian", zh ? "/how" : "/en/how"],
    [zh ? "价格" : "Pricing", `${home}#pricing`],
    [zh ? "示例报告" : "Sample report", sampleHref],
  ];
  const resources = [
    [zh ? "什么是 GEO？" : "What is GEO?", zh ? "/geo" : "/en/geo"],
    [zh ? "澄见怎么用" : "How to use Chengjian", zh ? "/how" : "/en/how"],
    [zh ? "外贸公司 GEO 入门" : "GEO for an exporting company", zh ? "/guide" : "/en/guide"],
    [zh ? "常见问题" : "Questions", zh ? "/faq" : "/en/faq"],
    [zh ? "一次报告，和一块数字盘" : "One report, or a board of numbers", zh ? "/compare" : "/en/compare"],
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
      <p>© 2026 澄见 · <a href="${escapeText(otherHere(here, lang))}">${zh ? "English" : "中文"}</a></p>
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
