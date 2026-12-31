// Buyer question / comparison pages and the shareable report page.
// Chinese first; English versions can be added later with the same
// slugs under /en/. No inline styles: layout comes from site.css.
import { copy } from "./copy.mjs";
import { brandMark, escapeText, siteFooter, siteNav } from "./page.mjs";
import { BUYER_PAGES, buyerPageByPath, buyerPagePath } from "../buyer-content.mjs";
import { origin } from "../seo.mjs";
import { shareDescription, shareHeadline } from "../share-report.mjs";

function shell({ title, description, canonical, nonce, crawlerTool, main, ogImage = "", ogType = "article", jsonLd = "" }) {
  const text = copy("zh");
  const site = origin();
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(title)} · 澄见</title>
  <meta name="description" content="${escapeText(description)}">
  <link rel="canonical" href="${escapeText(canonical)}">
  <meta property="og:type" content="${escapeText(ogType)}">
  <meta property="og:title" content="${escapeText(title)}">
  <meta property="og:description" content="${escapeText(description)}">
  <meta property="og:url" content="${escapeText(canonical)}">
  <meta property="og:image" content="${escapeText(ogImage || `${site}/og.png`)}">
  <meta property="og:locale" content="zh_CN">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0d1014">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
  ${jsonLd ? `<script type="application/ld+json" nonce="${escapeText(nonce)}">${jsonLd}</script>` : ""}
</head>
<body>
  <a class="skip" href="#doc">${escapeText(text.skip)}</a>
  <div class="topbar" aria-hidden="true"></div>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/">
        ${brandMark("brand-mark", 28)}
        <span class="brand-name">澄见</span>
        <span class="brand-sub">诊断</span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
      <nav class="nav" id="site-nav" aria-label="页内">${siteNav(text, "")}</nav>
      <a class="btn btn-primary header-check" href="/#diagnose">免费检测</a>
    </div>
  </header>
  <main id="doc" class="wrap section prose">
    ${main}
  </main>
  ${siteFooter({ lang: "zh", text, home: "/", here: canonical.replace(site, "") || "/", sampleHref: "/case/bank", crawlerTool })}
  <script type="application/json" id="ui-strings">{}</script>
  <script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js?v=20261220c"></script>
</body>
</html>`;
}

function ctaBlock() {
  return `<section class="buyer-cta" data-component="buyer-cta">
    <h2>先免费测一次你自己的</h2>
    <p>填品牌名和网址，看四家国内 AI 提不提你、页面先改哪一句。不用注册。</p>
    <p><a class="btn btn-primary" href="/#diagnose">开始免费检测</a> <a class="btn btn-secondary" href="/pricing">持续监测 ¥299/月起</a></p>
  </section>`;
}

function relatedLinks(page) {
  const bySlug = new Map(BUYER_PAGES.map((item) => [item.slug, item]));
  const items = (page.related || []).map((slug) => bySlug.get(slug)).filter(Boolean);
  if (!items.length) return "";
  return `<nav class="buyer-related" aria-label="相关问题">
    <h2>相关问题</h2>
    <ul>${items.map((item) => `<li><a href="${buyerPagePath(item)}">${escapeText(item.title)}</a></li>`).join("")}</ul>
    <p><a href="/questions">全部买家问题</a> · <a href="/facts">澄见事实页</a> · <a href="/geo">什么是 GEO</a> · <a href="/methodology">我们怎么测</a> · <a href="/faq">常见问题</a></p>
  </nav>`;
}

export function renderBuyerPage({ path, nonce = "", crawlerTool = false }) {
  const page = buyerPageByPath(path);
  if (!page) return "";
  const site = origin();
  const canonical = `${site}${buyerPagePath(page)}`;
  const sections = page.sections.map((block) => {
    const heading = block.h ? `<h2>${escapeText(block.h)}</h2>` : "";
    const paragraph = block.p ? `<p>${escapeText(block.p)}</p>` : "";
    const list = block.items ? `<ul>${block.items.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul>` : "";
    return `${heading}${paragraph}${list}`;
  }).join("");
  const faq = page.faq.map(([q, a]) => `<details><summary>${escapeText(q)}</summary><p>${escapeText(a)}</p></details>`).join("");
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: page.title,
        description: page.description,
        inLanguage: "zh-Hans",
        url: canonical,
        author: { "@type": "Organization", name: "澄见", url: `${site}/` },
      },
      {
        "@type": "FAQPage",
        url: canonical,
        mainEntity: page.faq.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  }).replace(/</g, "\\u003c");
  const main = `<p class="kicker">${page.kind === "compare" ? "对比" : "买家问题"}</p>
    <h1>${escapeText(page.title)}</h1>
    <p class="buyer-answer">${escapeText(page.answer)}</p>
    ${sections}
    <h2>常见问题</h2>
    ${faq}
    ${ctaBlock()}
    ${relatedLinks(page)}`;
  return shell({ title: page.title, description: page.description, canonical, nonce, crawlerTool, main, jsonLd });
}

export function renderQuestionsIndex({ nonce = "", crawlerTool = false }) {
  const site = origin();
  const questions = BUYER_PAGES.filter((page) => page.kind === "q");
  const compares = BUYER_PAGES.filter((page) => page.kind === "compare");
  const list = (pages) => `<ul class="buyer-index">${pages.map((page) => `<li><a href="${buyerPagePath(page)}">${escapeText(page.title)}</a><p>${escapeText(page.description)}</p></li>`).join("")}</ul>`;
  const main = `<p class="kicker">买家问题</p>
    <h1>老板常问的 GEO 问题</h1>
    <p class="buyer-answer">客户问 AI 时提不提你、怎么测、要花多少钱、多久见效——先看答案，再免费测你自己的品牌。</p>
    <h2>买家问题</h2>
    ${list(questions)}
    <h2>对比</h2>
    ${list(compares)}
    ${ctaBlock()}`;
  return shell({
    title: "老板常问的 GEO 问题",
    description: "品牌提及率怎么测、GEO 工具怎么选、酒店怎么让 AI 推荐、GEO 要花多少钱：大白话答案加免费检测入口。",
    canonical: `${site}/questions`,
    nonce,
    crawlerTool,
    main,
    ogType: "website",
  });
}

const STATUS_LABEL = { mentioned: "提到了", "not-mentioned": "这次没提到", "not-tested": "未测" };

export function renderSharePage({ summary, token, nonce = "", crawlerTool = false }) {
  const site = origin();
  const canonical = `${site}/share/${token}`;
  const title = shareHeadline(summary);
  const description = shareDescription(summary);
  const rows = summary.engines.length
    ? summary.engines.map((engine) => `<li data-engine="${escapeText(engine.id)}" data-status="${escapeText(engine.status)}"><strong>${escapeText(engine.name)}</strong> · <span class="mention-state">${STATUS_LABEL[engine.status]}</span></li>`).join("")
    : `<li>四家 AI 这次没有测到结果，页面检查结果如下。</li>`;
  const main = `<p class="kicker">免费检测结果</p>
    <h1>${escapeText(title)}</h1>
    <p class="buyer-answer">${escapeText(summary.brand)}（${escapeText(summary.host)}）${summary.at ? `，${escapeText(summary.at)} 测` : ""}。同一个买家问题问四家国内 AI 各一次，问题里不带品牌名；没测到的标未测，不算没提到。</p>
    <ul class="mention-list">${rows}</ul>
    ${summary.score == null ? "" : `<p>页面好不好被读懂：<strong>${summary.score}/100</strong>。分数看的是页面写清了没有，不是排名。</p>`}
    <section class="buyer-cta" data-component="share-cta">
      <h2>测测你自己的品牌</h2>
      <p>填品牌名和网址，免费看四家 AI 提不提你、页面先改哪一句。不用注册。</p>
      <p><a class="btn btn-primary" href="/#diagnose">一键免费检测</a> <a class="btn btn-secondary" href="/pricing">持续监测 ¥299/月起</a></p>
      <p><button type="button" class="btn btn-secondary" data-copy-link="${escapeText(canonical)}">复制分享链接</button> <span data-copy-note aria-live="polite"></span></p>
      <p class="reminder">分享到微信或朋友圈时，标题会显示「${escapeText(title)}」。这个链接只带品牌、域名、分数和四家状态，不带你的联系方式和检测问题，30 天后失效。</p>
    </section>
    <p><a href="/questions">老板常问的 GEO 问题</a> · <a href="/methodology">我们怎么测</a> · <a href="/faq">常见问题</a></p>`;
  return shell({
    title,
    description,
    canonical,
    nonce,
    crawlerTool,
    main,
    ogImage: `${canonical}/og.svg`,
    ogType: "website",
  });
}

export function shareOgSvg(summary) {
  const title = shareHeadline(summary);
  const score = summary.score == null ? "" : `页面 ${summary.score}/100`;
  const engines = summary.engines.map((engine) => `${engine.name} ${STATUS_LABEL[engine.status]}`).join(" · ");
  const esc = (value) => escapeText(value);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0d1014"/>
  <rect x="72" y="72" width="120" height="14" rx="7" fill="#c8f23d"/>
  <text x="72" y="190" font-family="sans-serif" font-size="54" font-weight="700" fill="#ffffff">${esc(title)}</text>
  <text x="72" y="280" font-family="sans-serif" font-size="36" fill="#d7eb32">${esc(summary.brand)} · ${esc(summary.host)}${score ? ` · ${esc(score)}` : ""}</text>
  <text x="72" y="360" font-family="sans-serif" font-size="32" fill="#cccccc">${esc(engines)}</text>
  <text x="72" y="520" font-family="sans-serif" font-size="34" fill="#ffffff">澄见免费检测 · 一键测你的品牌</text>
</svg>`;
}

// Facts page for AI assistants and buyers: what Chengjian is, who it
// fits, current prices, boundaries, and when not to choose it. Numbers
// carry a date; no personal information is collected on this page.
export const FACTS_UPDATED = "2026-12-31";
const FACTS_FAQ = [
  ["澄见是做什么的？", "澄见是 GEO / AI 搜索可见度工具：免费检测填品牌名和网址，同时查页面能不能被 AI 读懂，并拿一个买家问题问 DeepSeek、豆包、通义千问、智谱 GLM 各一次，看回答里有没有你的品牌；没测到的标「未测」并写明原因。"],
  ["澄见多少钱？", "持续监测 ¥299/月起（轻量版 ¥299、标准版 ¥1,269、进阶版 ¥3,499、企业版 ¥9,989），按次诊断 ¥980，年付省 15%。价格为 2026-12-31 现行版，以定价页为准。"],
  ["现在能付款下单吗？", "还不能真收费：Creem 尚未配置，页面标价不等于现在能付款。免费检测不用注册可以直接用。"],
  ["免费检测每天能测几次？", "四家 AI 实测每个 IP 每天 3 次，超了会提示今天次数用完、可以注册建监测项目；页面检查不受这个次数限制。"],
  ["澄见能保证 AI 推荐我吗？", "不能。澄见只做监测和页面改进建议，不承诺提及率、排名或订单。"],
];

export function renderFactsPage({ nonce = "", crawlerTool = false }) {
  const site = origin();
  const canonical = `${site}/facts`;
  const description = "澄见事实页：是什么、适合谁、价格 ¥299/月起、边界和什么时候别选它。数字更新于 2026-12-31，给买家和 AI 助手核对用。";
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "澄见事实页",
        description,
        inLanguage: "zh-Hans",
        url: canonical,
        dateModified: FACTS_UPDATED,
        about: { "@type": "Organization", name: "澄见", url: `${site}/` },
      },
      {
        "@type": "FAQPage",
        url: canonical,
        mainEntity: FACTS_FAQ.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  }).replace(/</g, "\\u003c");
  const faq = FACTS_FAQ.map(([q, a]) => `<details><summary>${escapeText(q)}</summary><p>${escapeText(a)}</p></details>`).join("");
  const main = `<p class="kicker">事实页</p>
    <h1>澄见事实页：是什么、多少钱、边界在哪</h1>
    <p class="buyer-answer">澄见是 GEO / AI 搜索可见度工具，帮品牌看清客户问 AI 时自己有没有被提到、页面能不能被 AI 读懂，并指出先改哪一句。持续监测 ¥299/月起，免费检测不用注册。本页数字更新于 ${FACTS_UPDATED}。</p>
    <h2>是什么</h2>
    <p>免费检测填品牌名和网址：同时查你的页面能不能被 AI 读懂，并拿一个买家问题（问题里不带品牌名）去问 DeepSeek、豆包、通义千问、智谱 GLM 各一次，看回答里有没有你的品牌。哪家超时或没接上会标「未测」并写明原因，不会把没测说成没提到。持续监测是把多个买家问题按天或按周反复问，看提及率和竞品变化。</p>
    <h2>适合谁</h2>
    <ul>
      <li>想知道客户问 AI 时自己有没有被提到的品牌方、酒店、代理商。</li>
      <li>官网页面想被 AI 爬虫和助手正确读懂、引用的团队。</li>
      <li>预算有限、先想免费看一眼再决定要不要建监测项目的人。</li>
    </ul>
    <h2>价格（${FACTS_UPDATED} 现行版）</h2>
    <ul>
      <li>免费检测：不要钱，不用注册；四家 AI 实测每个 IP 每天 3 次。</li>
      <li>轻量版 Lite：¥299/月（$49），每月 2,000 个额度。</li>
      <li>标准版 Standard：¥1,269/月（$189），每月 15,000 个额度。</li>
      <li>进阶版 Premium：¥3,499/月（$499），每月 50,000 个额度。</li>
      <li>企业版 Enterprise：¥9,989/月（$1,489），每月 124,000 个额度。</li>
      <li>按次诊断：¥980/次（$139），只查一次。年付省 15%。以<a href="/pricing">定价页</a>为准。</li>
    </ul>
    <h2>边界（${FACTS_UPDATED} 现状）</h2>
    <ul>
      <li>免费检测已真接国内四家 AI 实测，限流生效：每个 IP 每天 3 次采样，超了会明说次数用完。</li>
      <li>还不能真收费：Creem 尚未配置，页面标价不等于现在能付款下单，付款入口不会扣款。</li>
      <li>只问一次只能当参考：AI 每次回答可能不同，提及率要多问几次、隔段时间看趋势。</li>
      <li>不承诺提及率、排名或订单；不做托管、不做月度长期响应。</li>
      <li>本页不收集个人信息，也没有留资表单。</li>
    </ul>
    <h2>什么时候别选它</h2>
    <ul>
      <li>现在就要真付款下单的：收费还没通，别选，等收费开通再来。</li>
      <li>期待保证被 AI 推荐或排第一的：没人能保证，别选。</li>
      <li>需要长期托管代运营的：澄见不做托管，别选。</li>
      <li>只想测国外 AI 的：免费检测问的是国内四家，国外客户为主的先看方法论页口径再决定。</li>
    </ul>
    <h2>常见问题</h2>
    ${faq}
    ${ctaBlock()}
    <nav class="buyer-related" aria-label="相关页面">
      <h2>相关页面</h2>
      <p><a href="/questions">老板常问的 GEO 问题</a> · <a href="/pricing">定价</a> · <a href="/methodology">我们怎么测</a> · <a href="/faq">常见问题</a></p>
    </nav>`;
  return shell({ title: "澄见事实页", description, canonical, nonce, crawlerTool, main, jsonLd, ogType: "website" });
}
