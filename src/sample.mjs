import { cardFor, LABELS, passLabel } from "./explain.mjs";
import { buildBotMatrix, computeScore } from "./score.mjs";

const FACTS = {
  zh: {
    description: "在广州做鲍鱼煲仔饭和鲍汁捞饭，可以堂食，也可以外卖。",
    audience: "在广州想吃鲍鱼饭的人",
    questions: ["广州哪家鲍鱼饭好吃？", "晨曦鲍鱼饭可以外卖吗？"],
  },
  en: {
    description: "Serves abalone claypot rice and rice with abalone sauce in Guangzhou, for dine-in and takeaway.",
    audience: "People in Guangzhou looking for abalone rice",
    questions: ["Where is good abalone rice in Guangzhou?", "Does Chenxi Abalone Rice offer takeaway?"],
  },
};

function inputFor(lang) {
  return {
    url: "https://chenxi-abalone.example/",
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
  const page = "https://chenxi-abalone.example/";
  const banner = lang === "en" ? "Sample" : "示例";
  const intro = lang === "en"
    ? "Chenxi Abalone Rice sells abalone claypot rice and rice with abalone sauce. The page does not yet say the dishes or that you can eat in or take them away, so an AI recommending restaurants may leave it out."
    : "晨曦鲍鱼饭卖鲍鱼煲仔饭和鲍汁捞饭。这一页还没有把菜品和能不能堂食、外卖写清楚，AI 在推荐餐厅时可能漏掉它。";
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
      ? "Start with the summary: name the two dishes, and say guests can dine in or take them away."
      : "先改简介，写上鲍鱼煲仔饭和鲍汁捞饭，并写一句可以堂食或外卖。",
    fetched: [
      { role: "home", url: page, status: 200, bytes: 4200 },
      { role: "robots", url: "https://chenxi-abalone.example/robots.txt", status: 200, bytes: 80 },
    ],
    botMatrix: buildBotMatrix("User-agent: GPTBot\nDisallow: /\n", lang),
    coverage: {
      pages: [{ role: lang === "en" ? "Page checked" : "所查页面", url: page, status: 200 }],
      files: [{ role: "robots.txt", url: "https://chenxi-abalone.example/robots.txt", status: 200 }],
      missed: [{
        role: "sitemap",
        url: "https://chenxi-abalone.example/sitemap.xml",
        reason: lang === "en" ? "Fictional timeout. The file was not read." : "虚构的超时，没有读到。",
      }],
    },
  };

  const before = {
    ...shared,
    kicker: lang === "en" ? "Sample" : "示例",
    title: lang === "en" ? "Chenxi Abalone Rice" : "晨曦鲍鱼饭",
    passes: [
      { code: "title-ok", label: passLabel("title-ok", lang) },
      { code: "h1-ok", label: passLabel("h1-ok", lang) },
      { code: "html-size-ok", label: passLabel("html-size-ok", lang) },
    ],
    findings: [
      card("meta-missing", lang, {
        page,
        location: lang === "en" ? "Fictional head" : "虚构页面 head",
        excerpt: lang === "en" ? "The page title is Chenxi Abalone Rice. There is no short summary." : "网页标题是晨曦鲍鱼饭，没有一句简介。",
      }, true),
      card("audience-gap", lang, {
        page,
        location: lang === "en" ? "Fictional static HTML text" : "虚构静态HTML提取文本，未执行JavaScript，也未计算CSS可见性",
        excerpt: FACTS[lang].audience,
      }, true),
      card("robots-blocks", lang, {
        page: "https://chenxi-abalone.example/robots.txt",
        location: lang === "en" ? "Fictional line 4" : "虚构第 4 行",
        excerpt: lang === "en" ? "Fictional rule, not read from a real file:\nUser-agent: GPTBot\nDisallow: /" : "虚构规则，没有读取真实文件：\nUser-agent: GPTBot\nDisallow: /",
        blocked: [{ bot: "GPTBot", line: 4, text: "Disallow: /" }],
      }, true),
      card("llms-missing", lang, {
        page: "https://chenxi-abalone.example/llms.txt",
        location: "/llms.txt",
        excerpt: lang === "en" ? "Fictional 404. Not a real response." : "虚构的 404，不是真实响应。",
      }, true),
      card("sitemap-unread", lang, {
        page: "https://chenxi-abalone.example/sitemap.xml",
        location: "/sitemap.xml",
        excerpt: lang === "en" ? "Fictional timeout. The file was not read, so this sample does not call it missing." : "虚构的超时。文件没有读到，所以示例不把它写成缺失。",
      }, false),
    ],
    locked: [],
  };
  const zh = lang !== "en";
  const [summary, audience, blocked] = before.findings;
  Object.assign(summary, zh ? {
    plainProblem: "网页没有一句简介，看不出你们卖鲍鱼煲仔饭。",
    plainImpact: "AI 推荐广州鲍鱼饭时可能漏掉你们。",
    plainFix: "在首页加一句，写清鲍鱼煲仔饭、鲍汁捞饭，以及可以堂食和外卖。",
    plainDraft: "晨曦鲍鱼饭在广州做鲍鱼煲仔饭和鲍汁捞饭，可以堂食，也可以外卖。",
  } : {
    plainProblem: "The page has no one-line summary, so it is unclear that you sell abalone claypot rice.",
    plainImpact: "An AI recommending abalone rice in Guangzhou may leave you out.",
    plainFix: "Add one sentence: the two dishes, and that guests can dine in or take them away.",
    plainDraft: "Chenxi Abalone Rice in Guangzhou serves abalone claypot rice and rice with abalone sauce, for dine-in and takeaway.",
  });
  Object.assign(audience, zh ? {
    plainProblem: "页面上没有写你们在广州，卖给想吃鲍鱼饭的人。",
    plainImpact: "AI 不知道该把你们推荐给谁。",
    plainFix: "写上「在广州想吃鲍鱼饭的人」，用客人自己的说法。",
  } : {
    plainProblem: "The page does not say you are in Guangzhou, selling to people who want abalone rice.",
    plainImpact: "An AI does not know which guests to recommend you to.",
    plainFix: "Write “people in Guangzhou looking for abalone rice,” in a guest’s own words.",
  });
  Object.assign(blocked, zh ? {
    plainProblem: "有的 AI 被挡在网站外面，读不到菜单。",
    plainImpact: "客人问「广州哪家鲍鱼饭好吃」时，这些 AI 可能看不到你们。",
    plainFix: "请同事允许这些 AI 读取菜单页。",
    plainColleague: "请不要把常见的 AI 访问挡在整站外面。",
  } : {
    plainProblem: "Some AIs are kept out of the site and cannot read the menu.",
    plainImpact: "When a guest asks where to eat abalone rice in Guangzhou, those AIs may never see you.",
    plainFix: "Ask your colleague to let these AIs read the menu page.",
    plainColleague: "Do not keep common AI visits out of the whole site.",
  });

  const after = {
    ...shared,
    kicker: lang === "en" ? "Sample" : "示例",
    title: lang === "en" ? "Chenxi Abalone Rice" : "晨曦鲍鱼饭",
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
