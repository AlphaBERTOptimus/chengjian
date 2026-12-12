import { copy } from "./copy.mjs";
import { pricingBoard, reportView } from "./components.mjs";
import { jsonLd, origin } from "../seo.mjs";
import { PLATFORM_TILES } from "../platforms.mjs";

const ICONS = {
  crawlers: '<circle cx="14" cy="14" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M18 18l6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  score: '<circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 7a9 9 0 0 1 7 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  structure: '<path d="M7 9h18M7 16h12M7 23h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  tech: '<rect x="6" y="6" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="18" y="6" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="12" y="18" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  export: '<path d="M16 6v12M11 13l5 5 5-5M8 26h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  geo: '<path d="M6 22h20M10 22V10M16 22V6M22 22v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  brand: '<rect x="7" y="10" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  cite: '<path d="M13 18l-3 3a4 4 0 0 1-6-6l3-3M19 14l3-3a4 4 0 0 1 6 6l-3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  fakebot: '<path d="M16 6l8 3v7c0 5-3.5 8-8 10-4.5-2-8-5-8-10V9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  prompts: '<path d="M8 8h16M8 16h16M8 24h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  intent: '<circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16" cy="16" r="1.6" fill="currentColor"/>',
  sentiment: '<circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 18c1.4 2 8.6 2 10 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
};

function featureIcon(id) {
  return `<svg class="feature-icon" viewBox="0 0 32 32" aria-hidden="true">${ICONS[id] || ICONS.structure}</svg>`;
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
    <p>${escapeText(text.wallCaption)}</p>
    <ul class="platform-grid">${tiles}</ul>
    <p class="platform-gap">${escapeText(text.wallGap)}</p>
  </aside>`;
}

const SHOWCASES = {
  score: { file: "diagnosis-score.png", sample: false },
  structure: { file: "diagnosis.png", sample: false },
  tech: { file: "diagnosis-matrix.png", sample: false },
  export: { file: "diagnosis.png", sample: false },
  geo: { file: "sample-score.png", sample: true },
  brand: { file: "sample-report.png", sample: true },
  cite: { file: "sample-report.png", sample: true },
  fakebot: { file: "bot-check.png", sample: false },
  prompts: { file: "sample-report.png", sample: true },
  intent: { file: "sample-score.png", sample: true },
  sentiment: { file: "sample-report.png", sample: true },
};

function featureShowcases(text, lang, crawlerTool, providers, citationProviders) {
  const needsKey = new Set(["geo", "brand", "prompts", "intent", "sentiment"]);
  const rows = (text.features || []).filter((item) => (crawlerTool || item.id !== "crawlers") && SHOWCASES[item.id]).map((item) => {
    const shot = SHOWCASES[item.id];
    const planned = item.id === "cite" ? citationProviders.length === 0 : needsKey.has(item.id) && providers.length === 0;
    const caption = shot.sample
      ? (lang === "en" ? "Sample. An invented report. Nothing was fetched." : "示例。虚构报告，没有抓取。")
      : (lang === "en" ? "A result from this build, not a client." : "这次构建里跑出来的结果，不是客户。");
    return `<article class="feature-row reveal">
      <div class="feature-row__copy">
        ${featureIcon(item.id)}
        <h2>${escapeText(item.title)}</h2>
        <p>${escapeText(item.detail)}</p>
        ${planned ? `<p class="reminder">${escapeText(text.toolClosed)}</p>` : ""}
        <p><a class="feature-cta" href="${escapeText(item.href || "#diagnose")}">${escapeText(planned ? text.toolClosed : text.featureTry)}</a></p>
      </div>
      <figure class="hero-shot">
        <div class="shot-frame"><img src="/assets/shots/${shot.file}" alt="" width="960" height="540"></div>
        <figcaption class="shot-caption">${escapeText(caption)}</figcaption>
      </figure>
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
  return `<label>${escapeText(lang === "en" ? "API" : "接口")}<select name="provider" required>${options}</select></label>`;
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
        <figcaption class="shot-caption">${escapeText(lang === "en" ? "A result from this build, not a client." : "这次构建里跑出来的结果，不是客户。")}</figcaption>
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
