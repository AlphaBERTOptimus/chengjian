import { cardFor, LABELS, passLabel } from "./explain.mjs";
import { buildBotMatrix, computeScore } from "./score.mjs";

const FACTS = {
  zh: {
    description: "做可调光的办公台灯，只通过自己的网站销售。",
    audience: "十人左右的小型办公室行政",
    questions: ["小型办公室用什么台灯？", "甲乙灯具的台灯能不能调光？"],
  },
  en: {
    description: "Makes dimmable office lamps and sells them only on its own website.",
    audience: "Office managers at companies of about ten people",
    questions: ["Which lamp fits a small office?", "Can Jia-Yi lamps dim?"],
  },
};

function inputFor(lang) {
  return {
    url: "https://example.invalid/jiayi",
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
    fetched: lang === "en" ? "Pages this sample pretends to have read" : "本示例假装读过的页面",
    lockedHint: lang === "en" ? "Evidence, the edit task, and the draft are in the full report." : "证据、修改任务和草稿在完整报告里。",
  };
  const page = "https://example.invalid/jiayi";
  const banner = "虚构示例";
  const intro = lang === "en"
    ? "Jia-Yi Lighting (甲乙灯具) is not a client and is not a real company. The evidence and the re-check are written to show the report UI. Nothing was fetched."
    : "甲乙灯具不是客户，也不是真实公司。证据和复测都是为了展示报告界面而编写的，没有抓取任何网站。";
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
      ? "This sample does not show search performance or AI mentions. Those were not measured."
      : "这个示例不代表搜索表现，也不代表 AI 是否提到该品牌。那些都没有测量。",
    fetched: [
      { role: "home", url: page, status: 200, bytes: 4200 },
      { role: "robots", url: "https://example.invalid/robots.txt", status: 200, bytes: 80 },
    ],
    botMatrix: buildBotMatrix("User-agent: GPTBot\nDisallow: /\n", lang),
    coverage: {
      pages: [{ role: lang === "en" ? "Page checked" : "所查页面", url: page, status: 200 }],
      files: [{ role: "robots.txt", url: "https://example.invalid/robots.txt", status: 200 }],
      missed: [{
        role: "sitemap",
        url: "https://example.invalid/sitemap.xml",
        reason: lang === "en" ? "Fictional timeout. The file was not read." : "虚构的超时，没有读到。",
      }],
    },
  };

  const before = {
    ...shared,
    kicker: lang === "en" ? "Sample, first check" : "示例 · 诊断时",
    title: lang === "en" ? "This check is complete" : "本次检查完成",
    passes: [
      { code: "title-ok", label: passLabel("title-ok", lang), detail: lang === "en" ? "Fictional title: Jia-Yi Lighting" : "虚构 title：甲乙灯具" },
      { code: "h1-ok", label: passLabel("h1-ok", lang), detail: lang === "en" ? "Fictional h1: Office lamps" : "虚构 h1：办公台灯" },
      { code: "html-size-ok", label: passLabel("html-size-ok", lang), detail: "4200" },
    ],
    findings: [
      card("meta-missing", lang, {
        page,
        location: lang === "en" ? "Fictional head" : "虚构页面 head",
        excerpt: lang === "en" ? "Fictional page text: title is Jia-Yi Lighting. No meta description." : "虚构页面文本：title 为「甲乙灯具」，没有 meta description。",
      }, true),
      card("audience-gap", lang, {
        page,
        location: lang === "en" ? "Fictional static HTML text" : "虚构静态HTML提取文本，未执行JavaScript，也未计算CSS可见性",
        excerpt: FACTS[lang].audience,
      }, true),
      card("robots-blocks", lang, {
        page: "https://example.invalid/robots.txt",
        location: lang === "en" ? "Fictional line 4" : "虚构第 4 行",
        excerpt: lang === "en" ? "Fictional rule, not read from a real file:\nUser-agent: GPTBot\nDisallow: /" : "虚构规则，没有读取真实文件：\nUser-agent: GPTBot\nDisallow: /",
        blocked: [{ bot: "GPTBot", line: 4, text: "Disallow: /" }],
      }, true),
      card("llms-missing", lang, {
        page: "https://example.invalid/llms.txt",
        location: "/llms.txt",
        excerpt: lang === "en" ? "Fictional 404. Not a real response." : "虚构的 404，不是真实响应。",
      }, true),
      card("sitemap-unread", lang, {
        page: "https://example.invalid/sitemap.xml",
        location: "/sitemap.xml",
        excerpt: lang === "en" ? "Fictional timeout. The file was not read, so this sample does not call it missing." : "虚构的超时。文件没有读到，所以示例不把它写成缺失。",
      }, false),
    ],
    locked: [],
  };

  const after = {
    ...shared,
    kicker: lang === "en" ? "Sample, after the fictional re-check" : "示例 · 复测后",
    title: lang === "en" ? "This check is complete" : "本次检查完成",
    recheckTitle: lang === "en" ? "Before / after" : "复测对照",
    recheckNote: lang === "en"
      ? "The “after” column is fictional. It was not fetched."
      : "「复测后」一列是虚构的，不是抓取结果。",
    recheckRows: [
      { title: before.findings[0].title, stateLabel: lang === "en" ? "Gone" : "已消失" },
      { title: before.findings[3].title, stateLabel: lang === "en" ? "Gone" : "已消失" },
      { title: before.findings[1].title, stateLabel: lang === "en" ? "Still present" : "仍在" },
      { title: before.findings[2].title, stateLabel: lang === "en" ? "Still present" : "仍在" },
    ],
    passes: [
      ...before.passes,
      { code: "meta-ok", label: passLabel("meta-ok", lang), detail: lang === "en" ? "Fictional: the description is now the sentence you supplied." : "虚构：描述已换成你提供的那句。" },
      { code: "llms-ok", label: passLabel("llms-ok", lang), detail: lang === "en" ? "Fictional file, using only the supplied facts." : "虚构文件，只用了已提供的事实。" },
    ],
    findings: [before.findings[1], before.findings[2]],
    locked: [],
  };

  before.score = computeScore({ findings: before.findings, passes: before.passes, homeStatus: 200 }, lang);
  after.score = computeScore({ findings: after.findings, passes: after.passes, homeStatus: 200 }, lang);
  after.score.previous = { total: before.score.total };

  return { before, after, input: inputFor(lang) };
}
