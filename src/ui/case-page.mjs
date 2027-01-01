// Real case page: Major state-owned bank GEO diagnosis, measured data only.
// Sources (2026-12-16/17): 12 questions x 4 domestic AIs, API model-memory
// sampling, 3 samples per question (138 valid answers);
// official-site crawl 2026-12-16 19:32 (robots/sitemap/llms.txt all 404).
// No fictional sample numbers. Metrics that cannot be computed from this
// run are labeled as not measured, with the reason.
import { copy} from "./copy.mjs";
import { origin} from "../seo.mjs";
import { brandMark, escapeText, langPrefix, langSwitch, siteFooter, siteNav} from "./page.mjs";
import { renderCaseReport } from "./case-report.mjs";

export function renderCaseBank({ lang = "zh", nonce = ""} = {}) {
const zh = lang!== "en";
const t = (a, b) => (zh? a: b);
const text = copy(lang);
const site = origin();
const prefix = langPrefix(lang);
const home = `${prefix}/`;
const here = `${prefix}/case/bank`;
const sampleHref = `${prefix}/case/bank`;
const switchPaths = { zh: "/case/bank", tw: "/tw/case/bank", en: "/en/case/bank"};
const title = t("真实案例：某国有大行 GEO 诊断", "Real case: a major state-owned bank GEO diagnosis");
const description = t(
"某国有大行真实 GEO 诊断：12 个问题 × 4 家国内 AI 大样本实测提及率 70.3%（97/138），官网地基三件套全 404。真实数据，口径逐项标注。",
"A real GEO diagnosis of a major state-owned bank: 70.3% mention rate (97/138) across 12 questions, 4 Chinese AIs, 3 samples each, with the site's three foundation files all returning 404. Measured data, method labeled item by item.",
);
return `<!DOCTYPE html>
<html lang="${text.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeText(title)} · ${zh? "澄见": "Chengjian"}</title>
<meta name="description" content="${escapeText(description)}">
<link rel="canonical" href="${site}${here}">
<link rel="alternate" hreflang="zh-Hans" href="${site}/case/bank">
<link rel="alternate" hreflang="zh-Hant" href="${site}/tw/case/bank">
<link rel="alternate" hreflang="en" href="${site}/en/case/bank">
<link rel="alternate" hreflang="x-default" href="${site}/case/bank">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#0d1014">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeText(title)}">
<meta property="og:description" content="${escapeText(description)}">
<meta property="og:url" content="${site}${here}">
<meta property="og:locale" content="${lang === "en"? "en_US": lang === "tw"? "zh_TW": "zh_CN"}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css?v=20261220c">
</head>
<body>
<a class="skip" href="#case">${escapeText(text.skip)}</a>
<div class="topbar" aria-hidden="true"></div>
<header class="site-header">
<div class="wrap header-inner">
<a class="brand" href="${home}">
${brandMark("brand-mark", 28)}
<span class="brand-name">澄见</span>
<span class="brand-sub">${zh? "诊断": "Check"}</span>
</a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
<nav class="nav" id="site-nav" aria-label="${zh? "页内": "Sections"}">
${siteNav(text, "case")}
</nav>
${langSwitch(lang, switchPaths)}
<a class="btn btn-primary header-check" href="${home}#diagnose">${zh ? "免费检测" : "Free check"}</a>
</div>
</header>
<main id="case">
${renderCaseReport(lang)}
</main>
${siteFooter({ lang, text, home, here, sampleHref, crawlerTool: false})}
<script type="application/json" id="ui-strings">{}</script>
<script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js?v=20261220c"></script>
</body>
</html>`;
}
