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

> 自助工具：提交公开网址，查看标题、简介和大标题是否写清楚，以及搜索引擎和 AI 能不能读到页面。不承诺排名。配置了接口时，可以按你写的问题做一次提及采样。

人工服务不是使用本工具的必经步骤。自助检查可以直接做。

本工具不接入搜索数据，因此不判断真实搜索表现。诊断本身不去问 AI。提及采样只向已配置密钥的接口各问一次，不启用联网搜索，也不等于 App 里的回答。没有定时监测。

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

免费检查已开放，有次数限制。按次诊断 ¥980 / 次（海外 $139）。专业版 ¥2,480 / 月（海外 $349）。终极提升版 ¥4,980 / 次（海外 $699）。没有在线支付，不承诺排名。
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
            name: lang === "en" ? "Per-check diagnosis" : "按次诊断",
            price: "980",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥980 per check, or $139 outside China. The full diagnosis, one round of the 8 tools up to 30 questions, and one more check within 30 days. No online payment."
              : "¥980 / 次，海外 $139。完整诊断、8 项工具各一轮（30 个问题以内）、30 天内再测一次。没有在线付款。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Professional" : "专业版",
            price: "2480",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥2,480 per month, or $349 outside China. 20 reports a month and 300 questions across the 8 tools."
              : "¥2,480 / 月，海外 $349。每月 20 份报告，8 项工具每月 300 个问题。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Full improvement" : "终极提升版",
            price: "4980",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥4,980 per engagement, or $699 outside China. Each question is asked several times, with rewrites for up to 5 pages, two more checks within 30 days, and a written plan."
              : "¥4,980 / 次，海外 $699。每个问题多问几次，另有最多 5 页改写、30 天内再测两次和一份书面修改路线。",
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
