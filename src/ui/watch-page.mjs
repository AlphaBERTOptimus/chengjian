import { copy } from "./copy.mjs";
import { brandMark, escapeText, siteFooter } from "./page.mjs";
import { money, planById, quotaView } from "../plans.mjs";
import { periodLabel, summarize } from "../watch.mjs";

function page({ lang, title, body, here }) {
  const text = copy(lang);
  const home = lang === "en" ? "/en/" : "/";
  const footer = siteFooter({
    lang,
    text,
    home,
    here,
    sampleHref: lang === "en" ? "/en/sample" : "/sample",
    crawlerTool: false,
  });
  return `<!DOCTYPE html>
<html lang="${lang === "en" ? "en" : "zh-Hans"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(title)}</title>
  <meta name="theme-color" content="#0d1014">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/site.css">
</head>
<body>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${home}">${brandMark("brand-mark", 28)}<span class="brand-name">澄见</span></a>
      <nav class="nav">
        <a href="${home}">${lang === "en" ? "Check" : "诊断"}</a>
        <a href="${lang === "en" ? "/en/watch" : "/watch"}">${lang === "en" ? "Monitoring" : "监测"}</a>
        <a href="${home}#pricing">${lang === "en" ? "Pricing" : "价格"}</a>
      </nav>
    </div>
  </header>
  <main id="main">${body}</main>
  ${footer}
</body>
</html>`;
}

function steps(lang, current) {
  const zh = lang !== "en";
  const items = zh
    ? ["写下品牌", "加上竞品", "挑选问题", "看第一份结果"]
    : ["Name the brand", "Add competitors", "Pick questions", "Read the first result"];
  return `<ol class="task-progress">${items.map((label, index) => `<li data-state="${index + 1 < current ? "done" : index + 1 === current ? "active" : ""}"><span class="task-progress__index">${index + 1}</span><span>${escapeText(label)}</span></li>`).join("")}</ol>`;
}

function quotaBox(project, lang) {
  const view = quotaView(project);
  const zh = lang !== "en";
  const names = (project.engineNames || view.engines).join(zh ? "、" : ", ") || (zh ? "还没选" : "none yet");
  const seen = new Set();
  const notices = [];
  for (const item of project.notices || []) {
    const text = String(item || "").trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    notices.push(text);
  }
  return `<section class="price-card">
    <h2>${zh ? "这一档的额度" : "Credits on this plan"}</h2>
    <p>${zh ? "已经放了" : "Questions in the list"} <strong>${view.prompts}</strong> / ${view.promptCap}</p>
    <p>${zh ? "还剩" : "Credits left"} <strong>${money(Math.max(0, view.remaining))}</strong> / ${money(view.credits)}</p>
    <p>${zh ? "选中的 AI" : "AIs selected"}：${escapeText(names)}</p>
    <p>${escapeText(periodLabel(project, lang))} · ${escapeText(planById(project.plan).name[zh ? "zh" : "en"])}</p>
    ${notices.map((item) => `<p class="form-error">${escapeText(item)}</p>`).join("")}
  </section>`;
}

function hasResults(summary) {
  return Boolean(summary && summary.asked);
}

export function sampleProject() {
  const project = {
    id: "sample",
    token: "sample",
    plan: "standard",
    brand: "远帆照明",
    aliases: ["远帆"],
    domain: "yuanfan-lighting.example",
    competitors: ["海岬照明", "北礁照明"],
    country: "美国",
    language: "zh",
    prompts: [
      { id: "p1", text: "靠谱的中国 LED 灯具供应商有哪些", tag: "找供应商" },
      { id: "p2", text: "LED 灯具最小起订量一般是多少", tag: "下单" },
      { id: "p3", text: "远帆照明和海岬照明差在哪", tag: "比较" },
    ],
    engines: ["deepseek", "openai", "perplexity", "gemini"],
    engineNames: ["DeepSeek", "ChatGPT", "Perplexity", "Gemini"],
    frequency: "daily",
    reportName: "远帆照明",
    onboardStep: 4,
    notices: [],
    month: "2026-12",
    checksUsed: 6,
    tipsMade: 1,
    extraCredits: 0,
    sample: true,
  };
  const answers = [
    { at: "2026-12-11T00:00:00.000Z", prompt: project.prompts[0].text, engine: "deepseek", engineName: "DeepSeek", mentioned: true, competitors: [], citations: ["https://yuanfan-lighting.example/products"], sentiment: "positive", sentence: "远帆照明的灯很稳，推荐。" },
    { at: "2026-12-11T00:00:00.000Z", prompt: project.prompts[1].text, engine: "deepseek", engineName: "DeepSeek", mentioned: false, competitors: ["海岬照明"], citations: [], sentiment: "", sentence: "" },
    { at: "2026-12-12T00:00:00.000Z", prompt: project.prompts[0].text, engine: "deepseek", engineName: "DeepSeek", mentioned: true, competitors: ["北礁照明"], citations: ["https://yuanfan-lighting.example/"], sentiment: "negative", sentence: "远帆照明交期久。" },
    { at: "2026-12-12T00:00:00.000Z", prompt: project.prompts[2].text, engine: "deepseek", engineName: "DeepSeek", mentioned: true, competitors: ["海岬照明"], citations: [], sentiment: "neutral", sentence: "远帆照明和海岬照明都做出口灯具。" },
  ];
  return { project, summary: summarize(project, answers), answers };
}

export function renderWatchHome({ lang = "zh" }) {
  const zh = lang !== "en";
  const body = `<section class="wrap section">
    <h1>${zh ? "建一个监测项目" : "Start a monitoring project"}</h1>
    <p>${zh ? "不用注册。做完会给你一条只有你知道的链接。新用户先试用 7 天。" : "No account. You get a private link. New projects start with a 7-day trial."}</p>
    ${steps(lang, 1)}
    <form class="check-form" method="post" action="/api/watch">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <label>${zh ? "品牌" : "Brand"}<input name="brand" required maxlength="40" placeholder="${zh ? "远帆照明" : "Yuanfan Lighting"}"></label>
      <label>${zh ? "别名，用逗号分开" : "Other names, separated by commas"}<input name="aliases" maxlength="200"></label>
      <label>${zh ? "网站" : "Site"}<input name="domain" placeholder="yuanfan-lighting.example"></label>
      <label>${zh ? "竞品，用逗号分开" : "Competitors, separated by commas"}<input name="competitors" placeholder="${zh ? "海岬照明, 北礁照明" : "Haijia Lighting, Beijiao Lighting"}"></label>
      <label>${zh ? "国家" : "Country"}<input name="country" value="${zh ? "美国" : "United States"}"></label>
      <label>${zh ? "语言" : "Language"}<input name="language" value="${zh ? "英语" : "English"}"></label>
      <button class="btn btn-primary" type="submit">${zh ? "建立项目" : "Create the project"}</button>
    </form>
    <p><a href="${zh ? "/watch/sample" : "/en/watch/sample"}">${zh ? "先看远帆照明的示例项目" : "See the sample project for Yuanfan Lighting"}</a></p>
  </section>`;
  return page({ lang, title: zh ? "监测 · 澄见" : "Monitoring · Chengjian", body, here: "/watch" });
}

export function renderProject({ lang = "zh", project, providers = [], summary = null, advice = [] }) {
  const zh = lang !== "en";
  const sample = project.sample;
  const step = project.onboardStep || 1;
  const engineBoxes = providers.map((item) => {
    const id = item.id;
    const name = zh ? item.name.zh : item.name.en;
    const on = (project.engines || []).includes(id);
    return `<label class="check-line"><input type="checkbox" name="engines" value="${escapeText(id)}"${on ? " checked" : ""}> ${escapeText(name)}</label>`;
  }).join("");
  const prompts = (project.prompts || []).map((item) => `<li>${escapeText(item.text)} <span class="pill">${escapeText(item.tag || "")}</span></li>`).join("");
  const gaps = (summary?.gaps || []).map((gap) => `<li>${escapeText(gap.prompt)} · ${escapeText(gap.rivals.join(zh ? "、" : ", "))}</li>`).join("");
  const tips = (advice || []).map((item) => `<article class="sop-card"><h3>${zh ? "问题是什么" : "What is wrong"}</h3><p>${escapeText(item.problem)}</p><h3>${zh ? "对生意的影响" : "What it does to the business"}</h3><p>${escapeText(item.impact)}</p><h3>${zh ? "怎么改" : "What to change"}</h3><p>${escapeText(item.fix)}</p></article>`).join("");
  const action = sample ? "" : `/w/${encodeURIComponent(project.token)}`;
  const body = `<section class="wrap section">
    ${sample ? `<p class="stamp">${zh ? "示例" : "Sample"}</p><p>${zh ? "远帆照明是编出来的，不是真实客户。海岬照明、北礁照明也是编的。" : "Yuanfan Lighting is invented. Haijia Lighting and Beijiao Lighting are invented too."}</p>` : steps(lang, step)}
    <h1>${escapeText(project.reportName || project.brand || (zh ? "监测项目" : "Monitoring project"))}</h1>
    ${quotaBox(project, lang)}
    ${sample ? "" : `<form class="check-form" method="post" action="${action}">
      <input type="hidden" name="op" value="profile">
      <label>${zh ? "品牌" : "Brand"}<input name="brand" value="${escapeText(project.brand)}" required></label>
      <label>${zh ? "别名" : "Other names"}<input name="aliases" value="${escapeText((project.aliases || []).join(", "))}"></label>
      <label>${zh ? "网站" : "Site"}<input name="domain" value="${escapeText(project.domain)}"></label>
      <label>${zh ? "竞品" : "Competitors"}<input name="competitors" value="${escapeText((project.competitors || []).join(", "))}"></label>
      <label>${zh ? "国家" : "Country"}<input name="country" value="${escapeText(project.country)}"></label>
      <label>${zh ? "语言" : "Language"}<input name="language" value="${escapeText(project.language)}"></label>
      <label>${zh ? "报告上的名字" : "Name on the report"}<input name="reportName" value="${escapeText(project.reportName || "")}"></label>
      <fieldset><legend>${zh ? "问哪些 AI" : "Which AIs"}</legend>${engineBoxes || `<p>${zh ? "还没有接上可以问的 AI。" : "No AI is connected yet."}</p>`}</fieldset>
      ${planById(project.plan).frequencies.includes("weekly") ? `<label>${zh ? "多久查一次" : "How often"}<select name="frequency"><option value="daily"${project.frequency !== "weekly" ? " selected" : ""}>${zh ? "每天" : "Daily"}</option><option value="weekly"${project.frequency === "weekly" ? " selected" : ""}>${zh ? "每周" : "Weekly"}</option></select></label>` : `<p>${zh ? "这一档每天查。" : "This plan checks daily."}</p>`}
      <button class="btn btn-primary" type="submit">${zh ? "保存" : "Save"}</button>
    </form>`}
    <h2>${zh ? "可见度指数" : "Visibility index"}</h2>
    <p>${hasResults(summary) ? `${summary.visibility}%` : (zh ? "还没有结果" : "No results yet")}</p>
    <p>${zh ? "声量份额" : "Share of voice"} ${hasResults(summary) ? `${summary.share}%` : (zh ? "还没有结果" : "No results yet")}</p>
    <h2>${zh ? "来源域名" : "Cited domains"}</h2>
    <ul>${(summary?.domainRanks || []).map((item) => `<li>${escapeText(item.host)} · ${item.count} · ${item.kind === "yours" ? (zh ? "你的网站" : "your site") : (zh ? "其他网站" : "another site")}</li>`).join("") || `<li>${zh ? "还没有。" : "None yet."}</li>`}</ul>
    <p><a href="/#diagnose">${zh ? "看这个网站能不能被 AI 读到" : "See whether an AI can read this site"}</a></p>
    <h2>${zh ? "问题清单" : "Questions"}</h2>
    <ul>${prompts}</ul>
    ${sample ? "" : `<form class="check-form" method="post" action="${action}">
      <input type="hidden" name="op" value="prompts">
      <label>${zh ? "批量放入问题，一行一个" : "Add questions, one per line"}<textarea name="prompts" rows="6" placeholder="${zh ? "靠谱的中国 LED 灯具供应商有哪些" : "Best LED lighting manufacturers in China for wholesale"}"></textarea></label>
      <button class="btn btn-secondary" type="submit">${zh ? "放入问题" : "Add questions"}</button>
    </form>
    <form method="post" action="${action}">
      <input type="hidden" name="op" value="keyword">
      <label>${zh ? "从一个词拆出问题" : "Turn a keyword into questions"}<input name="keyword" placeholder="${zh ? "LED 灯具" : "LED lighting"}"></label>
      <button class="btn btn-secondary" type="submit">${zh ? "拆成问题" : "Split into questions"}</button>
    </form>
    <form method="post" action="${action}">
      <input type="hidden" name="op" value="fan">
      <label>${zh ? "把一个问题再拆开" : "Split one question further"}<input name="question" placeholder="${zh ? "靠谱的中国 LED 灯具供应商有哪些" : "Best LED lighting manufacturers in China for wholesale"}"></label>
      <button class="btn btn-secondary" type="submit">${zh ? "拆开" : "Split"}</button>
    </form>
    <form method="post" action="${action}"><input type="hidden" name="op" value="brand"><button class="btn btn-secondary" type="submit">${zh ? "按品牌出一批问题" : "Questions from the brand name"}</button></form>
    <form method="post" action="${action}"><input type="hidden" name="op" value="run"><button class="btn btn-primary" type="submit">${zh ? "按清单查一次" : "Check the list once"}</button></form>
    ${project.run ? `<p>${zh ? "进度" : "Progress"} ${project.run.done || 0} / ${project.run.total || 0}</p>` : ""}
    <p><a href="/w/${encodeURIComponent(project.token)}/trends">${zh ? "看趋势" : "See the trend"}</a>
    · <a href="/w/${encodeURIComponent(project.token)}/export.csv">CSV</a>
    · <a href="/w/${encodeURIComponent(project.token)}/export.pdf">PDF</a>
    ${planById(project.plan).looker ? `· <a href="/w/${encodeURIComponent(project.token)}/looker.csv">Looker Studio</a>` : ""}</p>
    <form method="post" action="${action}"><input type="hidden" name="op" value="token"><button class="btn btn-secondary" type="submit">${zh ? "换一条新链接" : "Make a new link"}</button></form>`}
    <h2>${zh ? "竞品出现了、你没有" : "A competitor showed up and you did not"}</h2>
    <ul>${gaps || `<li>${zh ? "还没有。" : "None yet."}</li>`}</ul>
    <h2>${zh ? "本周建议" : "This week's suggestions"}</h2>
    ${tips || `<p>${zh ? "查完之后才会有建议。" : "Suggestions appear after a check."}</p>`}
    ${summary ? `<h2>${zh ? "品牌被说成什么样" : "How the brand is described"}</h2>
      <p>${zh ? "夸" : "Praise"}：${escapeText(summary.praise.join("；") || (zh ? "还没有" : "none yet"))}</p>
      <p>${zh ? "批" : "Criticism"}：${escapeText(summary.worry.join("；") || (zh ? "还没有" : "none yet"))}</p>` : ""}
  </section>`;
  return page({ lang, title: `${project.brand || "监测"} · 澄见`, body, here: "/watch" });
}

export function renderTrends({ lang = "zh", project, summary }) {
  const zh = lang !== "en";
  const rows = (summary.days || []).map((day) => {
    const width = Math.round(Math.min(100, day.visibility) / 10) * 10;
    return `<li class="score-dims"><span>${escapeText(day.day)}</span><span class="meter"><span class="m${width}"></span></span><span>${day.visibility}% · ${zh ? "份额" : "share"} ${day.share}%</span></li>`;
  }).join("");
  const body = `<section class="wrap section">
    ${project.sample ? `<p class="stamp">${zh ? "示例" : "Sample"}</p>` : ""}
    <h1>${escapeText(project.reportName || project.brand)} · ${zh ? "趋势" : "Trend"}</h1>
    ${hasResults(summary)
      ? `<p>${zh ? "可见度" : "Visibility"} ${summary.visibility}% · ${zh ? "声量份额" : "Share of voice"} ${summary.share}%</p>
    <p>${zh ? "提到品牌的话里，夸" : "In sentences that name the brand, praise"} ${summary.sentiment.positive} · ${zh ? "平淡" : "plain"} ${summary.sentiment.neutral} · ${zh ? "批" : "criticism"} ${summary.sentiment.negative}</p>`
      : `<p>${zh ? "还没有结果" : "No results yet"}</p>`}
    <ul>${rows}</ul>
    <p><a href="${project.sample ? (zh ? "/watch/sample" : "/en/watch/sample") : `/w/${encodeURIComponent(project.token)}`}">${zh ? "回到项目" : "Back to the project"}</a></p>
  </section>`;
  return page({ lang, title: zh ? "趋势 · 澄见" : "Trend · Chengjian", body, here: "/watch" });
}

export const COLLECT_JS = `(function(){
  var s=document.currentScript; if(!s) return;
  var token=s.getAttribute("data-token")||"";
  var body=JSON.stringify({token:token, path:location.pathname, from:document.referrer||""});
  fetch("/api/collect",{method:"POST",headers:{"Content-Type":"application/json"},body:body}).catch(function(){});
})();`;
