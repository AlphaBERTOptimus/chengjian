import { LIMITS } from "./limits.mjs";
import { money, ONCE, PLANS } from "./plans.mjs";
import { BUYER_PAGES, buyerPagePath } from "./buyer-content.mjs";

export function origin() {
  const raw = process.env.SITE_URL || "https://example.com";
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "https://example.com";
    return url.origin;
  } catch {
    return "https://example.com";
  }
}

export function robotsTxt(site) {
  const bots = [
    "GPTBot",
    "ChatGPT-User",
    "OAI-SearchBot",
    "ClaudeBot",
    "Claude-User",
    "anthropic-ai",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "Bytespider",
    "CCBot",
    "Applebot-Extended",
    "Amazonbot",
    "meta-externalagent",
    "cohere-ai",
    "Googlebot",
    "Baiduspider",
  ];
  const groups = bots.map((bot) => `User-agent: ${bot}\nAllow: /\n`).join("\n");
  return `${groups}\nUser-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`;
}

export function sitemapXml(site) {
  const buyer = BUYER_PAGES.map((page) => `  <url><loc>${site}${buyerPagePath(page)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc></url>
  <url><loc>${site}/en/</loc></url>
  <url><loc>${site}/case/bank</loc></url>
  <url><loc>${site}/en/case/bank</loc></url>
  <url><loc>${site}/about</loc></url>
  <url><loc>${site}/en/about</loc></url>
  <url><loc>${site}/contact</loc></url>
  <url><loc>${site}/en/contact</loc></url>
  <url><loc>${site}/geo</loc></url>
  <url><loc>${site}/en/geo</loc></url>
  <url><loc>${site}/how</loc></url>
  <url><loc>${site}/en/how</loc></url>
  <url><loc>${site}/guide</loc></url>
  <url><loc>${site}/en/guide</loc></url>
  <url><loc>${site}/faq</loc></url>
  <url><loc>${site}/en/faq</loc></url>
  <url><loc>${site}/compare</loc></url>
  <url><loc>${site}/en/compare</loc></url>
  <url><loc>${site}/methodology</loc></url>
  <url><loc>${site}/en/methodology</loc></url>
  <url><loc>${site}/privacy</loc></url>
  <url><loc>${site}/en/privacy</loc></url>
  <url><loc>${site}/terms</loc></url>
  <url><loc>${site}/en/terms</loc></url>
  <url><loc>${site}/refund</loc></url>
  <url><loc>${site}/en/refund</loc></url>
  <url><loc>${site}/pricing</loc></url>
  <url><loc>${site}/en/pricing</loc></url>
  <url><loc>${site}/tools</loc></url>
  <url><loc>${site}/en/tools</loc></url>
  <url><loc>${site}/tw/</loc></url>
  <url><loc>${site}/tw/case/bank</loc></url>
  <url><loc>${site}/tw/about</loc></url>
  <url><loc>${site}/tw/contact</loc></url>
  <url><loc>${site}/tw/geo</loc></url>
  <url><loc>${site}/tw/how</loc></url>
  <url><loc>${site}/tw/guide</loc></url>
  <url><loc>${site}/tw/faq</loc></url>
  <url><loc>${site}/tw/compare</loc></url>
  <url><loc>${site}/tw/methodology</loc></url>
  <url><loc>${site}/tw/privacy</loc></url>
  <url><loc>${site}/tw/terms</loc></url>
  <url><loc>${site}/tw/refund</loc></url>
  <url><loc>${site}/tw/pricing</loc></url>
  <url><loc>${site}/tw/tools</loc></url>
  <url><loc>${site}/questions</loc></url>
  <url><loc>${site}/en/questions</loc></url>
  <url><loc>${site}/facts</loc></url>
  <url><loc>${site}/en/facts</loc></url>
${buyer}
${BUYER_PAGES.map((page) => `  <url><loc>${site}${buyerPagePath(page, "en")}</loc></url>`).join("\n")}
</urlset>
`;
}

export function llmsTxt(site) {
  const buyer = BUYER_PAGES.map((page) => `- [${page.title}](${site}${buyerPagePath(page)}): ${page.description}`).join("\n");
  return `# 澄见免费 AI 提及检测：四家实测

> 澄见是 GEO / AI 搜索可见度工具。免费检测填品牌名和网址：查页面能不能被 AI 读懂，并拿一个买家问题问 DeepSeek、豆包、通义千问、智谱 GLM 各一次，看回答里有没有你的品牌；没测到的标「未测」并写明原因。持续监测 ¥299/月起。事实与边界见事实页（2026-12-31 更新）。

自助检查可以直接做，不需要等人帮忙。

诊断看的是公开页面。监测会按项目里的问题，向已经接上的 AI 每天或每周再查，并把结果留下来。

## 页面

- [中文](${site}/): 免费检测、数据条、场景照片、演示动画和真实案例摘要
- [定价](${site}/pricing): 四档持续监测、按次诊断、退款口径和定价问答
- [Pricing](${site}/en/pricing): four monitoring plans, one-time diagnosis, refunds
- [定價](${site}/tw/pricing): 繁體版定價
- [方法论](${site}/methodology): 采样口径和每个指标的解释
- [繁體中文](${site}/tw/): 港澳台繁體版
- [English](${site}/en/): English version
- [免费工具](${site}/tools): 品牌、引用、问题和情感这些免费工具
- [Free tools](${site}/en/tools): the same tools in English
- [真实案例](${site}/case/bank): 某国有大行 GEO 诊断，12 个问题 × 4 家国内 AI 实测，口径逐项标注
- [关于澄见](${site}/about): 给外贸公司看品牌会不会被提到，以及网页该改哪一句
- [联系](${site}/contact): 邮箱和复制按钮
- [什么是 GEO](${site}/geo)
- [怎么用](${site}/how)
- [外贸入门](${site}/guide)
- [常见问题](${site}/faq)
- [一次报告和数字盘](${site}/compare)
- [老板常问的 GEO 问题](${site}/questions): 买家问题页和对比页（中文）
- [澄见事实页](${site}/facts): 是什么、适合谁、价格 ¥299/月起、边界、什么时候别选它（2026-12-31 更新）

${buyer}

## 免费额度

每次最多读取 ${LIMITS.maxPages} 个公开地址。免费检测四家 AI 实测每个 IP 每天 3 次，超了会明说次数用完；页面检查每个 IP 每 ${LIMITS.windowMs / 60000} 分钟最多 ${LIMITS.maxChecksPerWindow} 次。展开最多 ${LIMITS.maxUnlocked} 条，其中 1 条带完整草稿。

## 价格

免费检查已开放，有次数限制。轻量版 $${money(PLANS[0].priceUsd)} / 月（¥${money(PLANS[0].priceCny)}），16 个问题（按 2 家中文 AI、每天查估算）、每月 2,000 个额度。标准版 $${money(PLANS[1].priceUsd)} / 月（¥${money(PLANS[1].priceCny)}），120 个问题（按 2 家中文 AI、每天查估算）、每月 15,000 个额度。进阶版 $${money(PLANS[2].priceUsd)} / 月（¥${money(PLANS[2].priceCny)}），403 个问题（按 2 家中文 AI、每天查估算）、每月 50,000 个额度，可以每天或每周查。企业版 $${money(PLANS[3].priceUsd)} / 月（¥${money(PLANS[3].priceCny)}），1,000 个问题（按 2 家中文 AI、每天查估算）、每月 124,000 个额度。问题数按 2 家中文 AI、每天查、每题问 3 次估算（每题每月约 124 个额度）；选更多或更贵的 AI，问题数相应减少。年付省 15%。另有按次诊断 ¥${money(ONCE.priceCny)}（$${money(ONCE.priceUsd)}），只查一次。付款现状（2026-12-31）：Creem 尚未配置，还不能真收费，页面标价不等于现在能付款下单，付款入口不会扣款。
`;
}

export function jsonLd({ lang, site, faq, description }) {
  const pageUrl = lang === "en" ? `${site}/en/` : `${site}/`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site}/#org`,
        name: "澄见",
        alternateName: ["Chengjian"],
        url: `${site}/`,
      },
      {
        "@type": "WebApplication",
        "@id": `${site}/#app`,
        name: lang === "en" ? "Free AI mention check across four AIs" : "澄见免费 AI 提及检测：四家实测",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: pageUrl,
        description,
        inLanguage: lang === "en" ? "en" : "zh-Hans",
        provider: { "@id": `${site}/#org` },
        offers: [
          {
            "@type": "Offer",
            name: lang === "en" ? "Lite" : "轻量版",
            price: String(PLANS[0].priceCny),
            priceCurrency: "CNY",
            description: lang === "en"
              ? `$${PLANS[0].priceUsd} a month, or ¥${money(PLANS[0].priceCny)}. 16 questions (estimated on 2 Chinese AIs, checked daily), 2,000 credits.`
              : `¥${money(PLANS[0].priceCny)} / 月，$${PLANS[0].priceUsd}。16 个问题（按 2 家中文 AI、每天查估算）、每月 2,000 个额度。`,
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Standard" : "标准版",
            price: String(PLANS[1].priceCny),
            priceCurrency: "CNY",
            description: lang === "en"
              ? `$${PLANS[1].priceUsd} a month, or ¥${money(PLANS[1].priceCny)}. 120 questions (estimated on 2 Chinese AIs, checked daily), 15,000 credits.`
              : `¥${money(PLANS[1].priceCny)} / 月，$${PLANS[1].priceUsd}。120 个问题（按 2 家中文 AI、每天查估算）、每月 15,000 个额度。`,
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Premium" : "进阶版",
            price: String(PLANS[2].priceCny),
            priceCurrency: "CNY",
            description: lang === "en"
              ? `$${PLANS[2].priceUsd} a month, or ¥${money(PLANS[2].priceCny)}. 403 questions (estimated on 2 Chinese AIs, checked daily), 50,000 credits, daily or weekly.`
              : `¥${money(PLANS[2].priceCny)} / 月，$${PLANS[2].priceUsd}。403 个问题（按 2 家中文 AI、每天查估算）、每月 50,000 个额度，可以每天或每周查。`,
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Enterprise" : "企业版",
            price: String(PLANS[3].priceCny),
            priceCurrency: "CNY",
            description: lang === "en"
              ? `$${PLANS[3].priceUsd} a month, or ¥${money(PLANS[3].priceCny)}. 1,000 questions (estimated on 2 Chinese AIs, checked daily), 124,000 credits, daily or weekly.`
              : `¥${money(PLANS[3].priceCny)} / 月，$${PLANS[3].priceUsd}。1,000 个问题（按 2 家中文 AI、每天查估算）、每月 124,000 个额度，可以每天或每周查。`,
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "One-time diagnosis" : "按次诊断",
            price: String(ONCE.priceCny),
            priceCurrency: "CNY",
            description: lang === "en"
              ? `$${ONCE.priceUsd} once, or ¥${money(ONCE.priceCny)}. One page check. Not one of the four monitoring plans.`
              : `¥${money(ONCE.priceCny)} / 次，$${ONCE.priceUsd}。只查一次公开页面，不算在四档监测里。`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        url: `${pageUrl}#faq`,
        isPartOf: { "@id": `${site}/#app` },
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };
  return JSON.stringify(graph).replace(/</g, "\\u003c");
}
