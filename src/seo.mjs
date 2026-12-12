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
- [虚构示例](${site}/sample): 甲乙灯具，不是客户，没有真实抓取

## 免费额度

每次最多读取 ${LIMITS.maxPages} 个公开地址。每个 IP 每 ${LIMITS.windowMs / 60000} 分钟最多 ${LIMITS.maxChecksPerWindow} 次。展开最多 ${LIMITS.maxUnlocked} 条，其中 1 条带完整草稿。不保存网址、正文或报告。

## 价格

免费检查已开放，有次数限制。按次诊断 ¥680 / 次（海外 $99）。专业版 ¥1,980 / 月（海外 $279）。终极提升版 ¥3,980 / 次（海外 $559）。没有在线支付，不承诺排名。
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
            price: "680",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥680 per check, or $99 outside China. Full diagnosis, every action card, one mention sample, and one re-check within 30 days. No ranking promise. No online payment."
              : "¥680 / 次，海外 $99。完整诊断、全部行动卡、一次提及采样、30 天内一次复测。不承诺排名。没有在线支付。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Professional" : "专业版",
            price: "1980",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥1,980 per month, or $279 outside China. 20 white-label reports a month, plus mention sampling. Batch URLs, history, and scheduled re-checks are planned. No scheduled monitoring. No ranking promise."
              : "¥1,980 / 月，海外 $279。每月 20 份可白标的报告，并含提及采样。批量网址、历史记录和定期复测是计划中。没有定时监测。不承诺排名。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Full improvement" : "终极提升版",
            price: "3980",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "¥3,980 per engagement, or $559 outside China. Adds five-API mention samples, rewrites for up to 5 pages, two re-checks within 30 days, and a written roadmap. No ranking promise. No online payment."
              : "¥3,980 / 次，海外 $559。另含五个接口的提及采样、最多 5 页改写稿、30 天内两次复测和一份书面路线图。不承诺排名。没有在线支付。",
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
