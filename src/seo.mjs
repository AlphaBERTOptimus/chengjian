import { LIMITS } from "./limits.mjs";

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
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc></url>
  <url><loc>${site}/en/</loc></url>
  <url><loc>${site}/sample</loc></url>
  <url><loc>${site}/en/sample</loc></url>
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
</urlset>
`;
}

export function llmsTxt(site) {
  return `# 网站诊断与行动计划

> 自助工具：提交公开网址，查看标题、简介和大标题是否写清楚，以及页面能不能被读到。接上之后，可以按问题清单做持续监测。

自助检查可以直接做，不需要等人帮忙。

诊断看的是公开页面。监测会按项目里的问题，向已经接上的 AI 每天或每周再查，并把结果留下来。

## 页面

- [中文](${site}/): 诊断表单、范围、价格和问答
- [English](${site}/en/): English version
- [虚构示例](${site}/sample): 晨曦鲍鱼饭，不是客户，没有真实抓取
- [关于澄见](${site}/about): 给外贸公司看品牌会不会被提到，以及网页该改哪一句
- [联系](${site}/contact): 邮箱和复制按钮
- [什么是 GEO](${site}/geo)
- [怎么用](${site}/how)
- [外贸入门](${site}/guide)
- [常见问题](${site}/faq)
- [一次报告和数字盘](${site}/compare)

## 免费额度

每次最多读取 ${LIMITS.maxPages} 个公开地址。每个 IP 每 ${LIMITS.windowMs / 60000} 分钟最多 ${LIMITS.maxChecksPerWindow} 次。展开最多 ${LIMITS.maxUnlocked} 条，其中 1 条带完整草稿。不保存网址、正文或报告。

## 价格

免费检查已开放，有次数限制。入门监测 ¥980 / 月（海外 $139），16 个问题、每月 2,000 个额度、每天查。专业版 ¥2,480 / 月（海外 $349），120 个问题、每月 15,000 个额度。终极提升版 ¥4,980 / 月（海外 $699），403 个问题、每月 50,000 个额度，可以每天或每周查。年付省 15%。没有在线支付。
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
        name: lang === "en" ? "Site diagnosis and action plan" : "网站诊断与行动计划",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: pageUrl,
        description,
        inLanguage: lang === "en" ? "en" : "zh-Hans",
        provider: { "@id": `${site}/#org` },
        offers: [
          {
            "@type": "Offer",
            name: lang === "en" ? "Lite" : "入门监测",
            price: "980",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥980 a month, or $139 outside China. 16 questions, 2,000 credits, up to 4 AIs, checked daily."
              : "¥980 / 月，海外 $139。16 个问题、每月 2,000 个额度、最多 4 家 AI、每天查。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Professional" : "专业版",
            price: "2480",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥2,480 a month, or $349 outside China. 120 questions, 15,000 credits, checked daily."
              : "¥2,480 / 月，海外 $349。120 个问题、每月 15,000 个额度、每天查。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Full improvement" : "终极提升版",
            price: "4980",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥4,980 a month, or $699 outside China. 403 questions, 50,000 credits, daily or weekly."
              : "¥4,980 / 月，海外 $699。403 个问题、每月 50,000 个额度，可以每天查或每周查。",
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
