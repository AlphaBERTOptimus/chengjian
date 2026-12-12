import { copy } from "./copy.mjs";
import { pricingBoard, reportView } from "./components.mjs";
import { jsonLd, origin } from "../seo.mjs";
import { PLATFORM_TILES } from "../platforms.mjs";

const ICON_ART = {
  geo: {
    bg: ["#e5f6f1", "#c7ebe3"],
    fg: ["#3d9a86", "#14685a"],
    mark: (g) => `<rect x="8" y="22" width="5.2" height="8" rx="1.6" fill="#8fd0c2"/><rect x="15.2" y="16" width="5.2" height="14" rx="1.6" fill="url(#${g})"/><rect x="22.4" y="11" width="5.2" height="19" rx="1.6" fill="#14685a"/><path d="M27 9.2h3.2V7l3.6 3.6-3.6 3.6v-2.2H27z" fill="#e0b15a"/>`,
  },
  brand: {
    bg: ["#e7f1fb", "#d3e4f7"],
    fg: ["#6aa0e4", "#2d62b0"],
    mark: (g) => `<path d="M8 12.5h15.5a3.5 3.5 0 0 1 3.5 3.5v6.2a3.5 3.5 0 0 1-3.5 3.5H16l-3.6 3.3v-3.3H8a3.5 3.5 0 0 1-3.5-3.5v-6.2a3.5 3.5 0 0 1 3.5-3.5z" fill="url(#${g})"/><path d="M24.5 18.5l7.2-.6.8 6.4-5.2 1.8-2.8-5z" fill="#e0b15a"/><circle cx="28.6" cy="21.2" r="1.15" fill="#fff"/>`,
  },
  cite: {
    bg: ["#f1ecfb", "#e1d7f6"],
    fg: ["#8d78d4", "#5b4aab"],
    mark: (g) => `<rect x="9" y="8" width="14" height="18" rx="2.4" fill="#fff"/><rect x="12" y="12" width="8" height="2" rx="1" fill="url(#${g})"/><rect x="12" y="16" width="6" height="2" rx="1" fill="#c4b4ee"/><rect x="18.5" y="20.5" width="12" height="5.2" rx="2.6" transform="rotate(-28 24.5 23)" fill="#2f8f9a"/><rect x="16" y="23" width="10" height="4.4" rx="2.2" transform="rotate(24 21 25)" fill="#173b32"/>`,
  },
  fakebot: {
    bg: ["#e7f6ec", "#d0eadb"],
    fg: ["#4ea36e", "#1f6b40"],
    mark: (g) => `<path d="M20 7.5l10.5 4.1v7.2c0 6.2-4.3 9.4-10.5 12.2-6.2-2.8-10.5-6-10.5-12.2v-7.2z" fill="url(#${g})"/><path d="M14.6 20.2l2.5 2.6 1.1-1.1 5.4-6.4 2.2 1.8-7.5 8.6-4.2-3.9z" fill="#f6edd4"/>`,
  },
  prompts: {
    bg: ["#fbf4e6", "#f4e2c2"],
    fg: ["#f0c56a", "#d0922e"],
    mark: (g) => `<path d="M20 8.2a6.6 6.6 0 0 1 3.4 12.2c-.7.5-1.1 1.1-1.2 1.8h-4.4c-.1-.7-.5-1.3-1.2-1.8A6.6 6.6 0 0 1 20 8.2z" fill="url(#${g})"/><ellipse cx="17.6" cy="12.4" rx="2" ry="2.6" fill="#fff" opacity="0.55"/><rect x="16.6" y="22.2" width="6.8" height="2.6" rx="1" fill="#c4923a"/><rect x="17.6" y="25.2" width="4.8" height="2.2" rx="1" fill="#8a6230"/>`,
  },
  intent: {
    bg: ["#fbecea", "#f6d6d0"],
    fg: ["#e08978", "#c45c4a"],
    mark: (g) => `<circle cx="20" cy="20" r="10" fill="#e7a296"/><circle cx="20" cy="20" r="6.4" fill="#f8ece8"/><circle cx="20" cy="20" r="3.3" fill="url(#${g})"/><circle cx="20" cy="20" r="1.25" fill="#fff"/>`,
  },
  sentiment: {
    bg: ["#fbeaf1", "#f6d5e2"],
    fg: ["#ee9bb4", "#d26586"],
    mark: (g) => `<circle cx="18" cy="20" r="9.2" fill="url(#${g})"/><circle cx="14.8" cy="17.4" r="1.25" fill="#fff"/><circle cx="21.2" cy="17.4" r="1.25" fill="#fff"/><path d="M14.2 21.6c1.2 2.5 6.6 2.5 7.8 0  .2.9-1.4 2.6-3.9 2.6s-3.7-1.7-3.9-2.6z" fill="#fff"/><path d="M26.2 12.2c1.6-2.6 5.2-2.2 5.6.6.3 2.2-2.6 4.4-2.8 4.6-.2-.2-3.1-2.4-2.8-5.2z" fill="#e07a96"/>`,
  },
  score: {
    bg: ["#e7f3ef", "#d2e7df"],
    fg: ["#3d6b5c", "#173b32"],
    mark: (g) => `<circle cx="20" cy="21" r="10" fill="#b7d4c8"/><path d="M20 21 L11.2 25.2 A10 10 0 0 1 27.2 13.6 Z" fill="url(#${g})"/><circle cx="20" cy="21" r="5" fill="#f7fbf9"/><path d="M20 21l6.2-3.4 1.1 2.1-7.3 1.3z" fill="#c9a45c"/>`,
  },
  structure: {
    bg: ["#e7f3fb", "#d4e7f6"],
    fg: ["#6eadd8", "#2f6f9e"],
    mark: (g) => `<rect x="9" y="9" width="22" height="5.2" rx="1.6" fill="url(#${g})"/><rect x="9" y="16.4" width="10" height="13" rx="1.6" fill="#8ec0e4"/><rect x="21" y="16.4" width="10" height="13" rx="1.6" fill="#2f6f9e"/>`,
  },
  tech: {
    bg: ["#f3eef8", "#e5dbf3"],
    fg: ["#9a7dcc", "#6b4ea3"],
    mark: (g) => `<circle cx="20" cy="11" r="3.3" fill="url(#${g})"/><circle cx="12" cy="27" r="3.3" fill="#b79adf"/><circle cx="28" cy="27" r="3.3" fill="#c9a45c"/><path d="M18.6 13.6 13.6 23.8h2.2L19.2 16z" fill="#6b4ea3"/><path d="M21.4 13.6 26.4 23.8h-2.2L20.8 16z" fill="#8a6bb8"/>`,
  },
  export: {
    bg: ["#e7f6f4", "#d3eeea"],
    fg: ["#3aa398", "#1f7a72"],
    mark: (g) => `<path d="M20 8.2l4.8 5.4h-3v6.2h-3.6v-6.2h-3z" fill="url(#${g})"/><rect x="11" y="24.2" width="14" height="3.6" rx="1.2" fill="#1f7a72"/><path d="M29.5 12.2a5.2 5.2 0 1 1-1.6 3.4l1.8-.2a3.4 3.4 0 1 0 1 2.2h2.1a5.2 5.2 0 0 1-3.3-1.2z" fill="#c9a45c"/><path d="M31.2 10.4l2.4 2.6-3.2.6z" fill="#c9a45c"/>`,
  },
  crawlers: {
    bg: ["#eef3f6", "#dde7ee"],
    fg: ["#8aa4b8", "#5d7588"],
    mark: (g) => `<rect x="11" y="13" width="18" height="13" rx="3" fill="url(#${g})"/><circle cx="16.5" cy="19" r="1.6" fill="#fff"/><circle cx="23.5" cy="19" r="1.6" fill="#fff"/><rect x="18.2" y="9" width="3.6" height="4" rx="1.2" fill="#8aa0b2"/>`,
  },
};

let iconSeq = 0;

function featureIcon(id) {
  const art = ICON_ART[id] || ICON_ART.structure;
  const n = ++iconSeq;
  const bg = `fi${n}bg`;
  const fg = `fi${n}fg`;
  return `<svg class="feature-icon" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="${bg}" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${art.bg[0]}"/><stop offset="1" stop-color="${art.bg[1]}"/></linearGradient><linearGradient id="${fg}" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${art.fg[0]}"/><stop offset="1" stop-color="${art.fg[1]}"/></linearGradient></defs><rect x="1" y="1" width="38" height="38" rx="12" fill="url(#${bg})"/><ellipse cx="15" cy="10" rx="12" ry="7" fill="#fff" opacity="0.42"/>${art.mark(fg)}</svg>`;
}

function platformWall(text, lang) {
  const tiles = PLATFORM_TILES.map((tile) => {
    const name = tile.name[lang] || tile.name.en;
    const label = tile.wordmark ? "" : `<span class="platform-name">${escapeText(name)}</span>`;
    return `
    <li class="platform-tile${tile.wordmark ? " platform-tile--wordmark" : ""}">
      <img class="platform-logo" src="/assets/logos/${tile.file}" alt="${escapeText(tile.wordmark ? name : "")}" width="28" height="28">
      ${label}
    </li>`;
  }).join("");
  return `<aside class="platform-wall" data-component="platform-wall">
    <h2>${escapeText(text.wallTitle)}</h2>
    <ul class="platform-grid">${tiles}</ul>
  </aside>`;
}

function demoRows(rows) {
  return rows.map(([name, value, meter]) => `<div class="demo-row"><span>${escapeText(name)}</span><span class="demo-value">${escapeText(value)}</span>${meter ? `<span class="meter" aria-hidden="true"><span class="${meter}"></span></span>` : ""}</div>`).join("");
}

function demoCard(lang, id) {
  const zh = lang !== "en";
  const tag = zh ? "示例" : "Sample";
  const brand = zh ? "甲乙灯具" : "Jia-Yi Lighting";
  let body = "";
  if (id === "geo") {
    body = `<p class="demo-kicker">${escapeText(zh ? "买家问：LED 工矿灯哪家工厂靠谱" : "Buyer asks: which factory makes reliable LED high-bay lights")}</p>${demoRows([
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
      ["jiayi-lighting.example/high-bay", zh ? "你的网站" : "Your site"],
      ["north-trade.example/led-guide", zh ? "别人的网站" : "Someone else's site"],
      ["warehouse-weekly.example/buyers", zh ? "别人的网站" : "Someone else's site"],
    ])}`;
  } else if (id === "fakebot") {
    body = demoRows([
      ["203.0.113.10", zh ? "真 · Google 爬虫" : "Real · Google crawler"],
      ["198.51.100.8", zh ? "假 · 不是这些公司的爬虫" : "Not that company's crawler"],
    ]);
  } else if (id === "prompts") {
    const questions = zh
      ? ["工矿灯工厂怎么验厂", "LED 高棚灯交货期一般多久", "北美仓库要不要 UL", "甲乙灯具和乙丙灯具差在哪", "工矿灯坏一盏怎么换"]
      : ["How do buyers audit a high-bay factory", "How long does an LED high-bay order take", "Does a North American warehouse need UL", "Jia-Yi versus Yi-Bing lights", "How to replace one failed high-bay"];
    body = `<ol class="demo-questions">${questions.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ol>`;
  } else if (id === "intent") {
    body = demoRows(zh
      ? [["工矿灯多少钱一台", "想下单"], ["甲乙和乙丙哪家更亮", "在比较"], ["甲乙灯具官网", "找官网"]]
      : [["How much is one high-bay", "Ready to buy"], ["Jia-Yi or Yi-Bing, which is brighter", "Comparing"], ["Jia-Yi Lighting site", "Looking for the site"]]);
  } else if (id === "sentiment") {
    body = `<p class="demo-kicker">${escapeText(brand)}</p><div class="mix" aria-hidden="true"><span class="pos"></span><span class="mid"></span><span class="neg"></span></div><p class="demo-mix-label">${escapeText(zh ? "夸奖 62% · 平平带过 28% · 批评 10%" : "Praise 62% · passing note 28% · criticism 10%")}</p><p class="demo-quote">${escapeText(zh ? "「交货准时，色温稳定。」夸奖" : "“Delivered on time, color stayed steady.” Praise")}</p>`;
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

function featureShowcases(text, lang, crawlerTool, providers, citationProviders) {
  const needsKey = new Set(["geo", "brand", "prompts", "intent", "sentiment"]);
  const rows = (text.features || []).filter((item) => (crawlerTool || item.id !== "crawlers") && item.id !== "crawlers").map((item) => {
    const planned = item.id === "cite" ? citationProviders.length === 0 : needsKey.has(item.id) && providers.length === 0;
    return `<article class="feature-row reveal">
      <div class="feature-row__copy">
        ${featureIcon(item.id)}
        <h2>${escapeText(item.title)}</h2>
        <p>${escapeText(item.detail)}</p>
        <p><a class="feature-cta" href="${escapeText(item.href || "#diagnose")}">${escapeText(planned ? text.toolClosed : text.featureTry)}</a></p>
      </div>
      ${demoCard(lang, item.id)}
    </article>`;
  }).join("");
  return `<div class="showcases" data-component="showcases">${rows}</div>`;
}

function featureGrid(text, crawlerTool) {
  const cards = (text.features || []).filter((item) => crawlerTool || item.id !== "crawlers").map((item) => {
    const cta = item.live
      ? `<a class="feature-cta" href="${escapeText(item.href || "#diagnose")}">${escapeText(text.featureTry)}</a>`
      : `<span class="feature-cta is-disabled" aria-disabled="true">${escapeText(text.featurePlanned)}</span>`;
    return `<li class="feature-card${item.live ? "" : " feature-card--planned"}" data-feature="${escapeText(item.id)}">
      ${featureIcon(item.id)}
      <h3>${escapeText(item.title)}</h3>
      <p>${escapeText(item.detail)}</p>
      ${cta}
    </li>`;
  }).join("");
  return `<ul class="feature-grid" data-component="feature-grid">${cards}</ul>`;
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

export function renderPage({ lang, nonce, report = null, error = "", sample = null, providers = [], citationProviders = [], crawlerTool = false }) {
  const text = copy(lang);
  const site = origin();
  const home = lang === "en" ? "/en/" : "/";
  const other = lang === "en" ? "/" : "/en/";
  const sampleHref = lang === "en" ? "/en/sample" : "/sample";
  const otherSample = lang === "en" ? "/sample" : "/en/sample";
  const here = sample ? (lang === "en" ? "/en/sample" : "/sample") : home;
  const onSample = Boolean(sample);
  const link = (hash) => (onSample ? `${home}${hash}` : hash);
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

  const pageTitle = onSample
    ? (lang === "en" ? "Fictional sample report · Chengjian" : "虚构示例报告 · 澄见")
    : text.meta.title;
  const pageDescription = onSample
    ? (lang === "en"
      ? "A fictional report for an invented lighting shop. Nothing was fetched and nothing was measured."
      : "一份编出来的灯具店报告。没有抓取，也没有测量。")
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
  <link rel="alternate" hreflang="zh-Hans" href="${site}${onSample ? "/sample" : "/"}">
  <link rel="alternate" hreflang="en" href="${site}${onSample ? "/en/sample" : "/en/"}">
  <link rel="alternate" hreflang="x-default" href="${site}${onSample ? "/sample" : "/"}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#173b32">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeText(pageTitle)}">
  <meta property="og:description" content="${escapeText(pageDescription)}">
  <meta property="og:url" content="${site}${here}">
  ${ogImage}
  <meta property="og:locale" content="${lang === "en" ? "en_US" : "zh_CN"}">
  <meta property="og:locale:alternate" content="${lang === "en" ? "zh_CN" : "en_US"}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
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
        <img class="brand-mark" src="/favicon.svg" width="32" height="32" alt="">
        <span class="brand-name">澄见</span>
        <span class="brand-sub">${lang === "en" ? "Check" : "诊断"}</span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
      <nav class="nav" id="site-nav" aria-label="${lang === "en" ? "Sections" : "页内"}">
        ${text.nav.map((item) => `<a href="${link(item.href)}">${escapeText(item.label)}</a>`).join("")}
      </nav>
      <a class="lang" href="${onSample ? otherSample : other}">${lang === "en" ? "中文" : "EN"}</a>
    </div>
  </header>
  <main id="main">
    <section class="hero wrap" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="kicker">${escapeText(text.hero.eyebrow)}</p>
        <h1 id="hero-title">${escapeText(text.hero.title)}</h1>
        <p class="lede promise">${escapeText(text.hero.promise)}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#diagnose">${escapeText(text.form.submit)}</a>
          <a class="btn btn-secondary" href="${link("#contact")}">${escapeText(text.contactTitle)}</a>
        </div>
      </div>
      <figure class="hero-shot">
        <div class="shot-frame"><img src="/assets/shots/diagnosis-score.png" alt="" width="960" height="540"></div>
      </figure>
    </section>
    <div class="logo-band wrap">
      ${platformWall(text, lang === "en" ? "en" : "zh")}
    </div>
    <form id="diagnose" class="check-form check-form--lead wrap" method="post" action="/api/check" accept-charset="utf-8">
      <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
      <label>${escapeText(text.form.url)}
        <input name="url" type="url" required inputmode="url" autocomplete="url" placeholder="${escapeText(text.form.urlHint)}" maxlength="2000">
      </label>
      <button class="btn btn-primary" type="submit">${escapeText(text.form.submit)}</button>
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
      <p class="quota">${escapeText(text.quota)}</p>
      <p class="hero-links"><a href="${sampleHref}">${escapeText(text.form.sample)}</a></p>
      ${errorHtml}
    </form>
    <div id="result" class="wrap result" aria-live="polite">${report ? present(report, text) : ""}</div>
    ${sampleHtml ? `<section id="sample" class="wrap section">${sampleHtml}</section>` : ""}
    <section id="can-do" class="section">
      <div class="wrap">
        <h2>${escapeText(text.featuresTitle)}</h2>
        <p>${escapeText(text.featuresLead)}</p>
      </div>
      <div class="wrap showcases band">
        ${featureShowcases(text, lang, crawlerTool, providers, citationProviders)}
      </div>
      <div class="wrap">
        ${featureGrid(text, crawlerTool)}
      </div>
    </section>
    <section id="monitor" class="wrap section">
      <h2>${escapeText(text.monitorTitle)}</h2>
      <p>${escapeText(text.monitorLead)}</p>
      <h3 id="sentiment">${escapeText(text.features.find((item) => item.id === "sentiment").title)}</h3>
      ${closedNote(providers.length, text)}
      <form id="monitor-form" class="check-form" method="post" action="/api/monitor" accept-charset="utf-8">
        ${fields(providers.length, `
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
            <fieldset class="provider-picks">
              <legend>${escapeText(text.monitor.providers)}</legend>
              ${providerChecks(providers, lang)}
            </fieldset>
            <label class="check-line"><input type="checkbox" name="sentiment" value="1"> ${escapeText(text.monitor.sentiment)}</label>
            <button class="btn btn-primary" type="submit">${escapeText(text.monitor.submit)}</button>
            <p class="quota">${escapeText(text.monitor.privacy)}</p>`)}
      </form>
    </section>
    <section id="geo" class="wrap section">
      <h2>${escapeText(text.tools.geoTitle)}</h2>
      <p>${escapeText(text.tools.geoLead)}</p>
      ${closedNote(providers.length, text)}
      <form id="geo-form" class="check-form" data-tool="geo" method="post" action="/api/geo" accept-charset="utf-8">
        ${fields(providers.length, `
            <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
            <label>${escapeText(text.monitor.brand)}<input name="brand" required maxlength="40"></label>
            <label>${escapeText(text.monitor.aliases)}<input name="aliases" maxlength="200"></label>
            <label>${escapeText(text.monitor.competitors)}<input name="competitors" maxlength="160"></label>
            <label>${escapeText(text.monitor.questions)}<textarea name="questions" required rows="3" maxlength="400"></textarea></label>
            <label>${escapeText(text.tools.repeats)}<input name="repeats" type="number" min="1" max="5" value="3" required></label>
            <fieldset class="provider-picks"><legend>${escapeText(text.monitor.providers)}</legend>${providerChecks(providers, lang)}</fieldset>
            <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>`)}
      </form>
      <div data-tool-out></div>
    </section>
    <section id="citations" class="wrap section">
      <h2>${escapeText(text.tools.citeTitle)}</h2>
      <p>${escapeText(text.tools.citeLead)}</p>
      ${closedNote(citationProviders.length, text)}
      <form id="cite-form" class="check-form" data-tool="citations" method="post" action="/api/citations" accept-charset="utf-8">
        ${fields(citationProviders.length, `
            <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
            <label>${escapeText(text.monitor.domain)}<input name="domain" required maxlength="200" placeholder="example.com"></label>
            <label>${escapeText(text.monitor.questions)}<textarea name="questions" required rows="3" maxlength="400"></textarea></label>
            <fieldset class="provider-picks"><legend>${escapeText(text.monitor.providers)}</legend>${providerChecks(citationProviders, lang)}</fieldset>
            <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>`)}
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
      ${closedNote(providers.length, text)}
      <form id="prompt-form" class="check-form" data-tool="prompts" method="post" action="/api/prompts" accept-charset="utf-8">
        ${fields(providers.length, `
            <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
            <label>${escapeText(text.tools.topic)}<input name="topic" required maxlength="80"></label>
            ${providerSelect(providers, lang)}
            <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>`)}
      </form>
      <div data-tool-out></div>
    </section>
    <section id="intent" class="wrap section">
      <h2>${escapeText(text.tools.intentTitle)}</h2>
      <p>${escapeText(text.tools.intentLead)}</p>
      ${closedNote(providers.length, text)}
      <form id="intent-form" class="check-form" data-tool="intent" method="post" action="/api/intent" accept-charset="utf-8">
        ${fields(providers.length, `
            <input type="hidden" name="lang" value="${lang === "en" ? "en" : "zh"}">
            <label>${escapeText(text.monitor.questions)}<textarea name="questions" required rows="4" maxlength="700"></textarea></label>
            ${providerSelect(providers, lang)}
            <button class="btn btn-primary" type="submit">${escapeText(text.tools.run)}</button>`)}
      </form>
      <div data-tool-out></div>
    </section>
    <section id="scope" class="wrap section">
      <h2>${escapeText(text.scopeTitle)}</h2>
      <p>${escapeText(text.scopeBody)}</p>
      <ul class="legend">${(text.scopeItems || []).map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul>
      <p>${escapeText(text.scopeNote)}</p>
      <h3>${escapeText(text.checksTitle)}</h3>
      <ul class="legend">${text.checkItems.map(([name, detail]) => `<li><strong>${escapeText(name)}</strong> ${escapeText(detail)}</li>`).join("")}</ul>
      <aside class="scope-block" data-component="out-of-scope">
        <h3>${escapeText(text.refuseTitle)}</h3>
        ${text.refuseGloss ? `<p>${escapeText(text.refuseGloss)}</p>` : ""}
        <ul>${text.refuseItems.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul>
      </aside>
    </section>
    <section id="pricing" class="wrap section">
      <h2>${escapeText(text.pricingTitle)}</h2>
      ${pricingBoard(text.plans.map((plan) => ({
        ...plan,
        buyLabel: text.buyLabel,
        buyHint: text.buy.hint,
        emailLabel: text.buy.emailLabel,
        copyEmail: text.buy.copyEmail,
        copyBody: text.buy.copyBody,
        openMail: text.buy.openMail,
        copied: text.buy.copied,
      })))}
      <p class="quota">${escapeText(text.pricingNote)}</p>
    </section>
    <section id="faq" class="wrap section">
      <h2>${escapeText(text.faqTitle)}</h2>
      ${text.faq.map((item) => `<details><summary>${escapeText(item.q)}</summary><p>${escapeText(item.a)}</p></details>`).join("")}
    </section>
    <section id="honesty" class="wrap section">
      <h2>${escapeText(text.honestyTitle)}</h2>
      ${text.honesty.map((paragraph) => `<p>${escapeText(paragraph)}</p>`).join("")}
    </section>
    <section id="coming-soon" class="wrap section">
      <h2>${escapeText(text.comingTitle)}</h2>
      <p>${escapeText(text.comingBody)}</p>
    </section>
    <section id="contact" class="wrap section">
      <h2>${escapeText(text.contactTitle)}</h2>
      <p>${escapeText(text.contactBody)}</p>
      <p><a class="btn btn-secondary" href="${escapeText(text.contactMail)}">${escapeText(text.contactTitle)}</a></p>
    </section>
  </main>
  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <p class="brand-name">澄见</p>
        <p>${escapeText(text.footer.product)}</p>
        <p>${escapeText(text.footer.privacy)}</p>
      </div>
      <ul class="footer-links">
        <li><a href="${home}">${lang === "en" ? "English home" : "中文首页"}</a></li>
        <li><a href="${other}">${lang === "en" ? "中文" : "English"}</a></li>
        <li><a href="${sampleHref}">${escapeText(text.sampleLink)}</a></li>
        <li><a href="/sitemap.xml">${lang === "en" ? "Site map" : "网站地图"}</a></li>
        <li><a href="/llms.txt">${lang === "en" ? "Note for AI tools" : "给 AI 的说明"}</a></li>
        <li><a href="/robots.txt">${lang === "en" ? "Crawler rules" : "抓取规则"}</a></li>
      </ul>
    </div>
  </footer>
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

function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}
