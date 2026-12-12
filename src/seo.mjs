import { LIMITS } from "./limits.mjs";

export const GOOGLE_AI_GUIDE = "https://developers.google.com/search/docs/fundamentals/ai-optimization-guide";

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

> 自助工具：提交公开网址、业务描述、目标客户和希望被找到的问题，得到带证据的修改步骤。不提供排名承诺，不监测 AI 回答。

创始人 Flora Huang。某国有大行 AI 产品经理，前程序员。人工服务不是使用本工具的必经步骤。

本工具不接入搜索数据，因此不判断真实搜索表现。当前版本也不会向 ChatGPT、豆包、DeepSeek、Kimi、Perplexity 或 Google AI Overviews 提问。

Google 说明生成式搜索建立在核心搜索排名和质量系统上；结构化数据不是生成式搜索的必需项，也没有专门的 schema.org 标记。Google Search 不使用 LLMs.txt，有或没有都不改变在 Google 搜索中的可见性。
来源：${GOOGLE_AI_GUIDE}

## 页面

- [中文](${site}/): 诊断表单、范围、价格和问答
- [English](${site}/en/): English version
- [虚构示例](${site}/sample): 甲乙灯具，不是客户，没有真实抓取

## 免费额度

每次最多读取 ${LIMITS.maxPages} 个公开地址。每个 IP 每 ${LIMITS.windowMs / 60000} 分钟最多 ${LIMITS.maxChecksPerWindow} 次。展开最多 ${LIMITS.maxUnlocked} 条，其中 1 条带完整草稿。不保存网址、正文或报告。

## 价格

免费已开放（示例 + 有限诊断）。按次与订阅的价格为待定，解锁完整报告即将开放，没有结账。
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
        alternateName: ["Chengjian", "澄见工作室"],
        url: `${site}/`,
        founder: {
          "@type": "Person",
          name: "Flora Huang",
          description: "某国有大行 AI 产品经理，前程序员",
        },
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
            name: lang === "en" ? "Free" : "免费",
            price: "0",
            priceCurrency: "CNY",
            description: lang === "en"
              ? "Fictional sample plus a limited public-page check."
              : "虚构示例，以及一次有限的公开页面诊断。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Per check" : "按次",
            description: lang === "en"
              ? "Price not set. Full diagnosis, action cards, and one re-check. Not open."
              : "价格待定。完整诊断、行动计划和一次复测。尚未开放。",
          },
          {
            "@type": "Offer",
            name: lang === "en" ? "Subscription" : "订阅",
            description: lang === "en"
              ? "Price not set. Periodic monitoring, batch, and history. Not open, and this version does not monitor."
              : "价格待定。定期监测、批量和历史。尚未开放，当前版本也不做监测。",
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
