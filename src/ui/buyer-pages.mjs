// Buyer question / comparison pages and the shareable report page.
// Chinese first; English versions can be added later with the same
// slugs under /en/. No inline styles: layout comes from site.css.
import { copy } from "./copy.mjs";
import { brandMark, escapeText, langPrefix, langSwitch, siteFooter, siteNav } from "./page.mjs";
import { BUYER_PAGES, buyerPageByPath, buyerPagePath } from "../buyer-content.mjs";
import { BUYER_PAGES_EN, FACTS_EN } from "../buyer-content-en.mjs";
import { origin } from "../seo.mjs";
import { shareDescription, shareHeadline } from "../share-report.mjs";

function pageCopy(page, lang) {
  if (lang !== "en") return page;
  const en = BUYER_PAGES_EN[page.slug];
  return en ? { ...page, ...en } : page;
}

function shell({ title, description, canonical, nonce, crawlerTool, main, ogImage = "", ogType = "article", jsonLd = "", lang = "zh" }) {
  const en = lang === "en";
  const text = copy(en ? "en" : "zh");
  const site = origin();
  const prefix = langPrefix(en ? "en" : "zh");
  const home = `${prefix}/`;
  const here = canonical.replace(site, "") || "/";
  const bare = here.replace(/^\/en(?=\/|$)/, "") || "/";
  const switchPaths = { zh: bare, tw: `/tw${bare === "/" ? "/" : bare}`, en: `/en${bare === "/" ? "/" : bare}` };
  return `<!DOCTYPE html>
<html lang="${en ? "en" : "zh-Hans"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(title)} · ${en ? "Chengjian" : "澄见"}</title>
  <meta name="description" content="${escapeText(description)}">
  <link rel="canonical" href="${escapeText(canonical)}">
  <link rel="alternate" hreflang="zh-Hans" href="${site}${bare}">
  <link rel="alternate" hreflang="zh-Hant" href="${site}/tw${bare === "/" ? "/" : bare}">
  <link rel="alternate" hreflang="en" href="${site}/en${bare === "/" ? "/" : bare}">
  <meta property="og:type" content="${escapeText(ogType)}">
  <meta property="og:title" content="${escapeText(title)}">
  <meta property="og:description" content="${escapeText(description)}">
  <meta property="og:url" content="${escapeText(canonical)}">
  <meta property="og:image" content="${escapeText(ogImage || `${site}/og.png`)}">
  <meta property="og:locale" content="${en ? "en_US" : "zh_CN"}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0d1014">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
  ${jsonLd ? `<script type="application/ld+json" nonce="${escapeText(nonce)}">${jsonLd}</script>` : ""}
</head>
<body>
  <a class="skip" href="#doc">${en ? "Skip to content" : "跳到正文"}</a>
  <div class="topbar" aria-hidden="true"></div>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${home}">
        ${brandMark("brand-mark", 28)}
        <span class="brand-name">澄见</span>
        <span class="brand-sub">${en ? "Check" : "诊断"}</span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
      <nav class="nav" id="site-nav" aria-label="${en ? "Sections" : "页内"}">${siteNav(text, "")}</nav>
      ${langSwitch(en ? "en" : "zh", switchPaths)}
      <a class="btn btn-primary header-check" href="${home}#diagnose">${en ? "Free check" : "免费检测"}</a>
    </div>
  </header>
  <main id="doc" class="wrap section prose">
    ${main}
  </main>
  ${siteFooter({ lang: en ? "en" : "zh", text, home, here, sampleHref: `${prefix}/case/bank`, crawlerTool })}
  <script type="application/json" id="ui-strings">{}</script>
  <script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js?v=20261220c"></script>
</body>
</html>`;
}

function ctaBlock(lang = "zh") {
  const en = lang === "en";
  const prefix = en ? "/en" : "";
  return `<section class="buyer-cta" data-component="buyer-cta">
    <h2>${en ? "Run a free check on your own brand" : "先免费测一次你自己的"}</h2>
    <p>${en ? "Enter a brand name and URL. See whether four Chinese AIs mention you, and which sentence on the page to fix first. No account needed." : "填品牌名和网址，看四家国内 AI 提不提你、页面先改哪一句。不用注册。"}</p>
    <p><a class="btn btn-primary" href="${prefix}/#diagnose">${en ? "Start the free check" : "开始免费检测"}</a> <a class="btn btn-secondary" href="${prefix}/pricing">${en ? "Monitoring from ¥299/month" : "持续监测 ¥299/月起"}</a></p>
  </section>`;
}

function relatedLinks(page, lang = "zh") {
  const en = lang === "en";
  const prefix = en ? "/en" : "";
  const bySlug = new Map(BUYER_PAGES.map((item) => [item.slug, item]));
  const items = (page.related || []).map((slug) => bySlug.get(slug)).filter(Boolean);
  if (!items.length) return "";
  return `<nav class="buyer-related" aria-label="${en ? "Related questions" : "相关问题"}">
    <h2>${en ? "Related questions" : "相关问题"}</h2>
    <ul>${items.map((item) => `<li><a href="${buyerPagePath(item, lang)}">${escapeText(pageCopy(item, lang).title)}</a></li>`).join("")}</ul>
    <p><a href="${prefix}/questions">${en ? "All buyer questions" : "全部买家问题"}</a> · <a href="${prefix}/facts">${en ? "Chengjian facts" : "澄见事实页"}</a> · <a href="${prefix}/geo">${en ? "What is GEO" : "什么是 GEO"}</a> · <a href="${prefix}/methodology">${en ? "How we test" : "我们怎么测"}</a> · <a href="${prefix}/faq">${en ? "FAQ" : "常见问题"}</a></p>
  </nav>`;
}

export function renderBuyerPage({ path, nonce = "", crawlerTool = false, lang = "zh" }) {
  const found = buyerPageByPath(path);
  if (!found) return "";
  const page = pageCopy(found, lang);
  const site = origin();
  const canonical = `${site}${buyerPagePath(found, lang)}`;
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
        inLanguage: lang === "en" ? "en" : "zh-Hans",
        url: canonical,
        author: { "@type": "Organization", name: lang === "en" ? "Chengjian" : "澄见", url: `${site}/` },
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
  const main = `<p class="kicker">${page.kind === "compare" ? (lang === "en" ? "Comparison" : "对比") : (lang === "en" ? "Buyer question" : "买家问题")}</p>
    <h1>${escapeText(page.title)}</h1>
    <p class="buyer-answer">${escapeText(page.answer)}</p>
    ${sections}
    <h2>${lang === "en" ? "FAQ" : "常见问题"}</h2>
    ${faq}
    ${ctaBlock(lang)}
    ${relatedLinks(found, lang)}`;
  return shell({ title: page.title, description: page.description, canonical, nonce, crawlerTool, main, jsonLd, lang });
}

export function renderQuestionsIndex({ nonce = "", crawlerTool = false, lang = "zh" }) {
  const en = lang === "en";
  const site = origin();
  const questions = BUYER_PAGES.filter((page) => page.kind === "q");
  const compares = BUYER_PAGES.filter((page) => page.kind === "compare");
  const list = (pages) => `<ul class="buyer-index">${pages.map((page) => {
    const shown = pageCopy(page, lang);
    return `<li><a href="${buyerPagePath(page, lang)}">${escapeText(shown.title)}</a><p>${escapeText(shown.description)}</p></li>`;
  }).join("")}</ul>`;
  const main = `<p class="kicker">${en ? "Buyer questions" : "买家问题"}</p>
    <h1>${en ? "GEO questions owners ask" : "老板常问的 GEO 问题"}</h1>
    <p class="buyer-answer">${en ? "Whether AI mentions you, how to test it, what it costs, and how long it takes. Read the answers, then run a free check on your own brand." : "客户问 AI 时提不提你、怎么测、要花多少钱、多久见效——先看答案，再免费测你自己的品牌。"}</p>
    <h2>${en ? "Buyer questions" : "买家问题"}</h2>
    ${list(questions)}
    <h2>${en ? "Comparisons" : "对比"}</h2>
    ${list(compares)}
    ${ctaBlock(lang)}`;
  return shell({
    title: en ? "GEO questions owners ask" : "老板常问的 GEO 问题",
    description: en
      ? "How to measure mention rate, how to choose a GEO tool, how a hotel can get recommended by AI, and what GEO costs. Plain answers plus a free check."
      : "品牌提及率怎么测、GEO 工具怎么选、酒店怎么让 AI 推荐、GEO 要花多少钱：大白话答案加免费检测入口。",
    canonical: `${site}${en ? "/en/questions" : "/questions"}`,
    nonce,
    crawlerTool,
    main,
    ogType: "website",
    lang,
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

export function renderFactsPage({ nonce = "", crawlerTool = false, lang = "zh" }) {
  if (lang === "en") return renderFactsPageEn({ nonce, crawlerTool });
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

function renderFactsPageEn({ nonce = "", crawlerTool = false }) {
  const site = origin();
  const canonical = `${site}/en/facts`;
  const description = FACTS_EN.description;
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: FACTS_EN.title,
        description,
        inLanguage: "en",
        url: canonical,
        dateModified: FACTS_UPDATED,
        about: { "@type": "Organization", name: "Chengjian", url: `${site}/en/` },
      },
      {
        "@type": "FAQPage",
        url: canonical,
        mainEntity: FACTS_EN.faq.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  }).replace(/</g, "\\u003c");
  const faq = FACTS_EN.faq.map(([q, a]) => `<details><summary>${escapeText(q)}</summary><p>${escapeText(a)}</p></details>`).join("");
  const main = `<p class="kicker">${escapeText(FACTS_EN.kicker)}</p>
    <h1>${escapeText(FACTS_EN.h1)}</h1>
    <p class="buyer-answer">${escapeText(FACTS_EN.lead)}</p>
    <h2>What it is</h2>
    <p>The free check takes a brand name and URL. It checks whether the page can be read, and asks one buyer question, without the brand name, to DeepSeek, Doubao, Qwen, and Zhipu GLM once each. An AI that timed out or was not connected is marked not tested, with the reason. Monitoring asks several buyer questions daily or weekly and watches mention rate and competitors.</p>
    <h2>Who it is for</h2>
    <ul>
      <li>Brands, hotels, and agencies that want to know whether AI mentions them.</li>
      <li>Teams that want official pages to be read and cited correctly.</li>
      <li>People with a limited budget who want a free look before opening a monitoring project.</li>
    </ul>
    <h2>Prices (${FACTS_UPDATED})</h2>
    <ul>
      <li>Free check: no charge, no account. Four-AI tests are limited to 3 per IP per day.</li>
      <li>Lite: ¥299/month ($49), 2,000 credits a month.</li>
      <li>Standard: ¥1,269/month ($189), 15,000 credits a month.</li>
      <li>Premium: ¥3,499/month ($499), 50,000 credits a month.</li>
      <li>Enterprise: ¥9,989/month ($1,489), 124,000 credits a month.</li>
      <li>One-time diagnosis: ¥980 ($139), one check. Yearly billing saves 15%. See the <a href="/en/pricing">pricing page</a>.</li>
    </ul>
    <h2>Limits (${FACTS_UPDATED})</h2>
    <ul>
      <li>The free check already asks the four Chinese AIs. Rate limits apply: 3 samples per IP per day, and the page says when the day’s runs are used up.</li>
      <li>Paid checkout is not open yet: Creem is not configured. A listed price does not mean you can pay now, and the payment entry will not charge a card.</li>
      <li>One ask is only a hint. AI answers change. Mention rate needs more asks over time.</li>
      <li>No promise of mention rate, rank, or orders. No managed operations and no monthly retainer.</li>
      <li>This page collects no personal information and has no lead form.</li>
    </ul>
    <h2>When not to choose it</h2>
    <ul>
      <li>You need to pay and place an order now: checkout is not open yet.</li>
      <li>You want a guarantee of AI recommendation or first place: nobody can guarantee that.</li>
      <li>You need long-term managed operations: Chengjian does not do that.</li>
      <li>You only want overseas AIs: the free check asks the four Chinese AIs. Read the methodology page first if your customers are mainly overseas.</li>
    </ul>
    <h2>FAQ</h2>
    ${faq}
    ${ctaBlock("en")}
    <nav class="buyer-related" aria-label="Related pages">
      <h2>Related pages</h2>
      <p><a href="/en/questions">GEO questions owners ask</a> · <a href="/en/pricing">Pricing</a> · <a href="/en/methodology">How we test</a> · <a href="/en/faq">FAQ</a></p>
    </nav>`;
  return shell({ title: FACTS_EN.title, description, canonical, nonce, crawlerTool, main, jsonLd, ogType: "website", lang: "en" });
}
