import { cardFor, LABELS, passLabel } from "./explain.mjs";
import { buildBotMatrix, computeScore } from "./score.mjs";

const FACTS = {
  zh: {
    description: "广东的 LED 灯具工厂，做出口。产品页还要写上认证和最小起订量。",
    audience: "海外采购商找中国 LED 灯具工厂",
    questions: ["靠谱的中国 LED 灯具供应商有哪些？", "远帆照明的最小起订量是多少？"],
  },
  en: {
    description: "An LED lighting factory in Guangdong that exports. The product page still needs the certificates and the minimum order.",
    audience: "Overseas buyers looking for an LED lighting factory in China",
    questions: ["Best LED lighting manufacturers in China for wholesale?", "What is the minimum order at Yuanfan Lighting?"],
  },
};

function inputFor(lang) {
  return {
    url: "https://yuanfan-lighting.example/",
    ...FACTS[lang],
    lang,
  };
}

function card(code, lang, facts, worked) {
  return cardFor(code, lang, facts, inputFor(lang), worked);
}

export function sampleModels(lang) {
  const labels = {
    ...LABELS[lang],
    passes: lang === "en" ? "Items checked" : "已核对的项目",
    technical: lang === "en" ? "Basic technical check" : "基础技术检查",
    content: lang === "en" ? "Content check" : "内容检查",
    unchecked: lang === "en" ? "Not checked" : "未检查",
    priority: lang === "en" ? "Do first" : "优先处理",
    review: lang === "en" ? "Please confirm" : "请你确认",
    optional: lang === "en" ? "Optional" : "可选优化",
    export: lang === "en" ? "Export this page" : "导出本页报告",
    back: lang === "en" ? "Back to the list" : "返回列表",
    copy: lang === "en" ? "Copy" : "复制",
    copied: lang === "en" ? "Copied" : "已复制",
    coverageFictional: lang === "en" ? "The addresses below are written to show the report. Nothing was fetched." : "下面的地址是为了展示报告写的，没有抓取。",
    gotPages: lang === "en" ? "Content pages obtained" : "取得的内容页",
    gotFiles: lang === "en" ? "Config files obtained" : "取得的配置文件",
    missed: lang === "en" ? "Not obtained" : "没有取得",
    missedNone: lang === "en" ? "No further addresses were left unread." : "没有额外未取得的地址。",
    noPages: lang === "en" ? "No content page was obtained." : "这次没有取得内容页。",
    noFiles: lang === "en" ? "No config file was obtained." : "这次没有取得配置文件。",
    noActions: lang === "en" ? "This run has no action items to open." : "这次没有要展开的行动项。",
    fetched: lang === "en" ? "What this sample looked at" : "这份示例看过的内容",
    lockedHint: lang === "en" ? "Evidence, the edit task, and the draft are in the full report." : "证据、修改任务和草稿在完整报告里。",
  };
  const page = "https://yuanfan-lighting.example/";
  const banner = lang === "en" ? "Sample" : "示例";
  const intro = lang === "en"
    ? "Yuanfan Lighting is an invented LED lighting factory that exports. The product page does not yet name the certificates or the minimum order, so an AI answering an overseas buyer may leave it out."
    : "远帆照明是编出来的 LED 灯具出口工厂。产品页还没写认证和最小起订量，AI 在回答海外买家时可能漏掉它。";
  const progress = [
    { label: lang === "en" ? "Write the URL and the facts" : "写下网址和事实", state: "done" },
    { label: lang === "en" ? "Read public pages" : "读取公开页面", state: "done" },
    { label: lang === "en" ? "Write the action cards" : "生成行动卡", state: "done" },
    { label: lang === "en" ? "You edit the site" : "你自己改页面", state: "done" },
    { label: lang === "en" ? "Check again" : "再测一次", state: "done" },
  ];
  const shared = {
    fictional: true,
    banner,
    intro,
    progress,
    labels,
    outOfScope: [],
    claimsSearchPerformance: false,
    claimsAiMonitoring: false,
    reminder: lang === "en"
      ? "Start with the product page: name the certificates you hold, and write the minimum order."
      : "先改产品页，写上你们有的认证，以及最小起订量。",
    fetched: [
      { role: "home", url: page, status: 200, bytes: 4200 },
      { role: "robots", url: "https://yuanfan-lighting.example/robots.txt", status: 200, bytes: 80 },
    ],
    botMatrix: buildBotMatrix("User-agent: GPTBot\nDisallow: /\n", lang),
    coverage: {
      pages: [{ role: lang === "en" ? "Page checked" : "所查页面", url: page, status: 200 }],
      files: [{ role: "robots.txt", url: "https://yuanfan-lighting.example/robots.txt", status: 200 }],
      missed: [{
        role: "sitemap",
        url: "https://yuanfan-lighting.example/sitemap.xml",
        reason: lang === "en" ? "Fictional timeout. The file was not read." : "虚构的超时，没有读到。",
      }],
    },
  };

  const before = {
    ...shared,
    kicker: lang === "en" ? "Sample" : "示例",
    title: lang === "en" ? "Yuanfan Lighting" : "远帆照明",
    passes: [
      { code: "title-ok", label: passLabel("title-ok", lang) },
      { code: "h1-ok", label: passLabel("h1-ok", lang) },
      { code: "html-size-ok", label: passLabel("html-size-ok", lang) },
    ],
    findings: [
      card("meta-missing", lang, {
        page,
        location: lang === "en" ? "Fictional head" : "虚构页面 head",
        excerpt: lang === "en" ? "The page title is Yuanfan Lighting. There is no short summary." : "网页标题是远帆照明，没有一句简介。",
      }, true),
      card("audience-gap", lang, {
        page,
        location: lang === "en" ? "Fictional static HTML text" : "虚构静态HTML提取文本，未执行JavaScript，也未计算CSS可见性",
        excerpt: FACTS[lang].audience,
      }, true),
      card("robots-blocks", lang, {
        page: "https://yuanfan-lighting.example/robots.txt",
        location: lang === "en" ? "Fictional line 4" : "虚构第 4 行",
        excerpt: lang === "en" ? "Fictional rule, not read from a real file:\nUser-agent: GPTBot\nDisallow: /" : "虚构规则，没有读取真实文件：\nUser-agent: GPTBot\nDisallow: /",
        blocked: [{ bot: "GPTBot", line: 4, text: "Disallow: /" }],
      }, true),
      card("llms-missing", lang, {
        page: "https://yuanfan-lighting.example/llms.txt",
        location: "/llms.txt",
        excerpt: lang === "en" ? "Fictional 404. Not a real response." : "虚构的 404，不是真实响应。",
      }, true),
      card("sitemap-unread", lang, {
        page: "https://yuanfan-lighting.example/sitemap.xml",
        location: "/sitemap.xml",
        excerpt: lang === "en" ? "Fictional timeout. The file was not read, so this sample does not call it missing." : "虚构的超时。文件没有读到，所以示例不把它写成缺失。",
      }, false),
    ],
    locked: [],
  };
  const zh = lang !== "en";
  const [summary, audience, blocked] = before.findings;
  Object.assign(summary, zh ? {
    plainProblem: "产品页没写认证和最小起订量。",
    plainImpact: "海外买家比的是认证和起订量。AI 答不出，询盘会去写了的工厂。",
    plainFix: "在产品页写上你们有的认证，以及最小起订量。",
    plainDraft: "远帆照明是广东的 LED 灯具工厂，做出口。产品有认证，最小起订量写在这一页。",
  } : {
    plainProblem: "The product page does not name the certificates or the minimum order.",
    plainImpact: "Overseas buyers compare certificates and the minimum order. If an AI cannot answer, the inquiry goes to a factory that wrote them down.",
    plainFix: "On the product page, name the certificates you hold and the minimum order.",
    plainDraft: "Yuanfan Lighting is an LED lighting factory in Guangdong that exports. The certificates and the minimum order are on this page.",
  });
  Object.assign(audience, zh ? {
    plainProblem: "英文页没写工厂在哪，也没写出口了多久。",
    plainImpact: "买家不知道你们是不是能出货的工厂。",
    plainFix: "写上工厂所在的城市，以及出口过哪些市场。",
  } : {
    plainProblem: "The English page does not say where the factory is, or how long you have exported.",
    plainImpact: "A buyer cannot tell whether you are a factory that can ship.",
    plainFix: "Name the city of the factory, and the markets you have exported to.",
  });
  Object.assign(blocked, zh ? {
    plainProblem: "询盘页 AI 读不到。",
    plainImpact: "买家问「靠谱的中国 LED 灯具供应商有哪些」时，这些 AI 用不上你们的询盘说明。",
    plainFix: "把这条转给做网站的同事：把询盘页里的关键句写成页面上的文字。",
    plainColleague: "请不要把常见的 AI 访问挡在整站外面。",
  } : {
    plainProblem: "An AI cannot read the inquiry page.",
    plainImpact: "When a buyer asks for LED lighting manufacturers in China, those AIs cannot use your inquiry notes.",
    plainFix: "Pass this to the person who edits the site: put the key sentences from the inquiry page into the page text.",
    plainColleague: "Do not keep common AI visits out of the whole site.",
  });

  const after = {
    ...shared,
    kicker: lang === "en" ? "Sample" : "示例",
    title: lang === "en" ? "Yuanfan Lighting" : "远帆照明",
    recheckTitle: lang === "en" ? "After another check" : "再测一次之后",
    recheckNote: lang === "en"
      ? "After you edit, check the same address again and compare what changed."
      : "改完以后，可以再测一次同一个网址，对比前后变化。",
    recheckRows: [
      { title: before.findings[0].title, stateLabel: lang === "en" ? "Gone" : "已消失" },
      { title: before.findings[3].title, stateLabel: lang === "en" ? "Gone" : "已消失" },
      { title: before.findings[1].title, stateLabel: lang === "en" ? "Still present" : "仍在" },
      { title: before.findings[2].title, stateLabel: lang === "en" ? "Still present" : "仍在" },
    ],
    passes: [
      ...before.passes,
      { code: "meta-ok", label: passLabel("meta-ok", lang) },
      { code: "llms-ok", label: passLabel("llms-ok", lang) },
    ],
    findings: [before.findings[1], before.findings[2]],
    locked: [],
  };

  before.score = computeScore({ findings: before.findings, passes: before.passes, homeStatus: 200 }, lang);
  after.score = computeScore({ findings: after.findings, passes: after.passes, homeStatus: 200 }, lang);
  after.score.previous = { total: before.score.total };

  return { before, after, input: inputFor(lang) };
}
