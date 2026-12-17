import { copy } from "./copy.mjs";
import { brandMark, escapeText, siteFooter } from "./page.mjs";
import { SAMPLING, effectivePlanId, entitlementState, expiredMessage, money, planById, quotaView } from "../plans.mjs";
import { periodLabel, summarize } from "../watch.mjs";
import { ATTRIBUTES, INTENTS, attributeLabel, intentLabel } from "../geo-metrics.mjs";
import { INDUSTRIES, bankStats, searchBank } from "../question-bank.mjs";
import { barChart, donutChart, groupedBarChart, radarChart, trendChart } from "./charts.mjs";
import { SOURCE_TIERS, sourceTier } from "../report-depth.mjs";
import { renderOpportunityCards } from "./opportunity-card.mjs";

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
    <p>${escapeText(periodLabel(project, lang))} · ${escapeText(planById(effectivePlanId(project)).name[zh ? "zh" : "en"])}</p>
    ${(() => { const state = entitlementState(project); const until = state.currentPeriodEnd || state.trialEndsAt; const expired = expiredMessage(project, lang); return expired ? `<p class="form-error">${escapeText(expired)} <a href="/account">${zh ? "去账户付款" : "Pay on your account page"}</a></p>` : until ? `<p class="quota">${zh ? "有效期到" : "Active until"} ${escapeText(String(until).slice(0, 10))}</p>` : ""; })()}
    ${project.sample || project.ownerId ? "" : `<p class="quota">${zh ? "这个项目还没绑账户。" : "This project is not tied to an account yet."} <a href="/login">${zh ? "登录后认领" : "Sign in and claim it"}</a></p>`}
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
    competitorDomains: { "海岬照明": "haijia-lighting.example" },
    country: "美国",
    language: "zh",
    prompts: [
      { id: "p1", text: "靠谱的中国 LED 灯具供应商有哪些", tag: "找供应商", intent: "discovery", intentSource: "auto" },
      { id: "p2", text: "LED 灯具最小起订量一般是多少", tag: "下单", intent: "terms", intentSource: "auto" },
      { id: "p3", text: "远帆照明和海岬照明差在哪", tag: "比较", intent: "comparison", intentSource: "auto" },
    ],
    factCard: { certifications: ["CE", "ROHS"], moq: 500, foundedYear: 2012, factoryCity: "中山", leadTimeDays: 18, exportMarkets: ["美国", "德国"], sellingPoints: ["CE 认证", "500 件起订", "中山工厂", "交期 18 天", "出口美国德国", "灯很稳"] },
    siteAudit: { at: "2026-12-12T00:00:00.000Z", url: "https://yuanfan-lighting.example/", score: 72, dimensions: [
      { id: "crawl", label: "能不能被读到", bar: 60, points: "18/30" },
      { id: "structure", label: "标题写清楚了没有", bar: 88, points: "22/25" },
      { id: "answer", label: "能不能回答买家", bar: 64, points: "16/25" },
      { id: "trust", label: "让人放心的入口", bar: 71, points: "10/14" },
      { id: "tech", label: "页面是不是太长", bar: 100, points: "6/6" },
    ] },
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
    // Fictional visit-tag data for the sample report.
    referrals: { total: 1575, ai: 126, search: 640, social: 210, direct: 430, other: 169,
      bySource: { perplexity: 52, chatgpt: 41, gemini: 18, doubao: 9, deepseek: 6 },
      byHost: { "perplexity.ai": 52, "chatgpt.com": 41, "gemini.google.com": 18, "doubao.com": 9, "chat.deepseek.com": 6 },
      byDay: { "2026-12-08": { day: "2026-12-08", total: 210, ai: 12 }, "2026-12-09": { day: "2026-12-09", total: 240, ai: 18 }, "2026-12-10": { day: "2026-12-10", total: 265, ai: 24 }, "2026-12-11": { day: "2026-12-11", total: 410, ai: 33 }, "2026-12-12": { day: "2026-12-12", total: 450, ai: 39 } },
      crawlers: { GPTBot: 214, PerplexityBot: 96, Bytespider: 61, ClaudeBot: 38 }, crawlerTotal: 409,
      firstAt: "2026-12-08T00:00:00.000Z", lastAt: "2026-12-12T00:00:00.000Z" },
  };
  const answers = [
    { at: "2026-12-11T00:00:00.000Z", prompt: project.prompts[0].text, engine: "deepseek", engineName: "DeepSeek", collection: "memory", sample: 1, samplesTotal: 3, country: "美国", language: "英语", mentioned: true, mentionPosition: 1, competitors: [], citations: ["https://yuanfan-lighting.example/products", "https://haijia-lighting.example/led-guide"], sentiment: "positive", sentimentMethod: "model", sentimentModel: "deepseek-flash", sentence: "远帆照明的灯很稳，推荐。", text: "中国 LED 灯具供应商里，远帆照明的灯很稳，推荐。也可以看看其他厂家。" },
    { at: "2026-12-11T00:00:00.000Z", prompt: project.prompts[0].text, engine: "deepseek", engineName: "DeepSeek", collection: "memory", sample: 2, samplesTotal: 3, country: "美国", language: "英语", mentioned: false, mentionPosition: null, competitors: ["海岬照明"], citations: [], sentiment: "", sentence: "", text: "海岬照明是常被提到的中国 LED 灯具供应商，朗润照明也可以看看。" },
    { at: "2026-12-11T00:00:00.000Z", prompt: project.prompts[1].text, engine: "deepseek", engineName: "DeepSeek", collection: "memory", sample: 1, samplesTotal: 3, country: "美国", language: "英语", mentioned: false, mentionPosition: null, competitors: ["海岬照明"], citations: [], sentiment: "", sentence: "", text: "海岬照明可以小批量，起订量看型号。朗润照明的起订量也比较灵活。" },
    { at: "2026-12-12T00:00:00.000Z", prompt: project.prompts[0].text, engine: "deepseek", engineName: "DeepSeek", collection: "memory", sample: 1, samplesTotal: 3, country: "美国", language: "英语", mentioned: true, mentionPosition: 2, competitors: ["北礁照明"], citations: ["https://yuanfan-lighting.example/", "https://haijia-lighting.example/led-guide"], sentiment: "negative", sentimentMethod: "model", sentimentModel: "deepseek-flash", sentence: "远帆照明交期久。", text: "北礁照明出货快。远帆照明交期久，下单前先确认。" },
    { at: "2026-12-12T00:00:00.000Z", prompt: project.prompts[2].text, engine: "deepseek", engineName: "DeepSeek", collection: "memory", sample: 1, samplesTotal: 3, country: "美国", language: "英语", mentioned: true, mentionPosition: 1, competitors: ["海岬照明"], citations: [], sentiment: "neutral", sentimentMethod: "lexicon", sentimentModel: "", sentence: "远帆照明和海岬照明都做出口灯具。", text: "远帆照明和海岬照明都做出口灯具，规格和起订量不同。" },
  ];
  return { project, summary: summarize(project, answers), answers };
}


// Deeper report layer: citation coverage, substitution, untracked
// competitors, source authority, recommendation reasons, sampling
// stability. Every block says 未测 / not measured when the stored data
// cannot support the number.
function depthSection(summary, project, zh) {
  const d = summary?.depth;
  if (!d) return "";
  const t = (a, b) => (zh ? a : b);
  const cov = d.citationCoverage;
  const covHtml = cov.measured
    ? `<p>${t(`联网型回答 ${cov.searchAnswers} 条里，${cov.ownAnswers} 条引用了你的官网，引用覆盖率 ${cov.ownRate}%。`, `${cov.ownAnswers} of ${cov.searchAnswers} search-backed answers cite your site — citation coverage ${cov.ownRate}%.`)}${cov.competitors.length ? t(`竞品同口径：${cov.competitors.map((c) => `${c.name} ${c.rate}%（${c.answers}/${cov.searchAnswers}）`).join(" · ")}。`, ` Competitors, same denominator: ${cov.competitors.map((c) => `${c.name} ${c.rate}% (${c.answers}/${cov.searchAnswers})`).join(" · ")}.` ) : ""}${t(`带任意引用的回答占 ${cov.anyRate}%。覆盖率看「多少条回答用了你的页面」，和引用份额（被引页面里你的占比）是两个数。`, ` ${cov.anyRate}% of answers cite anything at all. Coverage counts answers that used your pages; citation share splits cited pages — two different numbers.`)}</p>
    ${barChart([{ label: project.brand || t("你", "You"), value: cov.ownRate, display: `${cov.ownRate}%` }, ...cov.competitors.map((c) => ({ label: c.name, value: c.rate, display: `${c.rate}%` }))], { title: t("引用覆盖率（联网型回答）", "Citation coverage (search-backed answers)") })}`
    : `<p>${t("未测：还没有联网型 AI 的回答。模型记忆型 AI 不带引用，这个指标对它们不适用。", "Not measured: no search-backed answers yet. Model-memory AIs do not cite, so this metric does not apply to them.")}</p>`;
  const sub = d.substitution;
  const subHtml = `<p>${t(`被替代率 ${sub.rate ?? "—"}%：${sub.total} 条回答里 ${sub.substituted} 条竞品出现了、你没出现。`, `Substitution rate ${sub.rate ?? "—"}%: in ${sub.substituted} of ${sub.total} answers a competitor appeared and you did not.`)}</p>
    ${sub.questions.length ? `<div class="home-table-wrap"><table class="home-table"><thead><tr><th scope="col">${t("竞品胜出的问题", "Questions competitors win")}</th><th scope="col">${t("你缺席", "You absent")}</th><th scope="col">${t("胜出竞品", "Winning competitors")}</th><th scope="col">AI</th><th scope="col">${t("建议动作", "Suggested action")}</th></tr></thead><tbody>${sub.questions.slice(0, 10).map((q) => `<tr><th scope="row">${escapeText(q.prompt)}</th><td>${q.absent}/${q.asked}（${q.absentRate}%）</td><td>${q.rivals.map((r) => `${escapeText(r.name)} ${r.count}`).join(" · ")}</td><td>${q.engines.map(escapeText).join(" · ")}</td><td>${t("在对应产品/介绍页用买家原话写清认证、起订量、交期，并提交到被引最多的目录", "Answer it in the buyer\u2019s own words on the matching product/about page (certification, MOQ, lead time) and list in the most-cited directories")}</td></tr>`).join("")}</tbody></table></div>` : `<p>${t("没有竞品单独出现、你缺席的问题。", "No question where a competitor appears without you.")}</p>`}`;
  const unknown = d.unknownCompetitors || [];
  const unknownHtml = unknown.length
    ? `<p>${t("回答里出现、但不在你监测名单里的公司（规则提取的候选，出现至少 2 条回答；可能是真对手，也可能只是被顺带提到，加入名单前请核对）：", "Companies named in answers but not on your tracking list (rule-extracted candidates in at least 2 answers; may be real rivals or passing mentions — check before adding):")}</p><ul>${unknown.map((item) => `<li>${escapeText(item.name)} · ${t(`出现 ${item.answers} 条回答`, `${item.answers} answers`)}${item.engines.length ? ` · ${item.engines.map(escapeText).join(" · ")}` : ""}${item.example ? `（${escapeText(item.example)}）` : ""}</li>`).join("")}</ul>`
    : `<p>${t("未发现：回答里没有出现监测名单之外的公司名（规则提取，出现至少 2 条才列出）。", "None found: no company outside your tracking list appears in at least 2 answers (rule-extracted).")}</p>`;
  const auth = d.sourceAuthority;
  const authHtml = auth.measured
    ? `<p>${t(`被引页面 ${auth.total} 个。权威信源（百科+媒体+机构）${auth.authoritative} 个，占全部被引 ${auth.authoritativeShare}%、占第三方被引 ${auth.authoritativeOfThirdParty ?? "—"}%。自有和竞品官网单独列，不算进权威占比。`, `${auth.total} cited pages. Authoritative sources (encyclopedia + media + institution): ${auth.authoritative}, ${auth.authoritativeShare}% of all citations and ${auth.authoritativeOfThirdParty ?? "—"}% of third-party citations. Your and competitor sites are listed separately and never inflate the authority share.`)}</p>
    ${donutChart(auth.tiers.filter((tier) => tier.count).map((tier) => ({ label: zh ? tier.zh : tier.en, value: tier.count })), { title: t("信源权威分级", "Source authority tiers") })}
    <ul>${auth.tiers.map((tier) => `<li>${zh ? tier.zh : tier.en}：${tier.count}（${tier.share ?? 0}%）</li>`).join("")}</ul>`
    : `<p>${t("未测：还没有被引页面。联网型 AI 才会带引用。", "Not measured: no cited pages yet. Only search-backed AIs cite.")}</p>`;
  const reasons = d.recommendationReasons;
  const reasonGroups = [...new Set([...reasons.brand.rows, ...reasons.competitors.rows].map((row) => row.id))];
  const reasonsHtml = reasons.measured
    ? `<p>${t(`AI 推荐你的理由（正面属性 ${reasons.brand.total} 次）和推荐竞品的理由（${reasons.competitors.total} 次），各按占比看。竞品靠什么赢，一眼能看出来。`, `Why AIs recommend you (${reasons.brand.total} positive attribute mentions) vs competitors (${reasons.competitors.total}), as shares on each side.`)}</p>
    ${groupedBarChart(reasonGroups.map((id) => {
      const label = (reasons.brand.rows.find((row) => row.id === id) || reasons.competitors.rows.find((row) => row.id === id)).label;
      return { label: zh ? label.zh : label.en, values: [
        { label: project.brand || t("你", "You"), value: reasons.brand.rows.find((row) => row.id === id)?.share ?? 0 },
        { label: t("竞品合计", "Competitors"), value: reasons.competitors.rows.find((row) => row.id === id)?.share ?? 0 },
      ] };
    }), { title: t("推荐理由拆分", "Recommendation reasons") })}`
    : `<p>${t("未测：提及句里还没有可归类的正面理由。", "Not measured: no classifiable positive reasons in mentioning sentences yet.")}</p>`;
  const per = d.period;
  const arrow = (v, invert = false) => v == null ? "—" : v === 0 ? t("持平", "flat") : `${(v > 0) !== invert ? "▲" : "▼"} ${v > 0 ? "+" : ""}${v}`;
  const periodHtml = per?.measured
    ? `<p>${t(`本期（${per.current.from} 至 ${per.current.to}，${per.current.asked} 条）比上期（${per.previous.from} 至 ${per.previous.to}，${per.previous.asked} 条）：提及率 ${per.current.visibility}%（${arrow(per.delta.visibility)}pt）· 声量份额 ${per.current.share}%（${arrow(per.delta.share)}pt）· 平均位置 ${per.current.avgPosition ?? "—"}（${arrow(per.delta.avgPosition, true)}，越小越靠前）· 首位率 ${per.current.winRate}%（${arrow(per.delta.winRate)}pt）。`, `This period (${per.current.from} to ${per.current.to}, ${per.current.asked} answers) vs last (${per.previous.from} to ${per.previous.to}, ${per.previous.asked}): mention rate ${per.current.visibility}% (${arrow(per.delta.visibility)}pt) · share of voice ${per.current.share}% (${arrow(per.delta.share)}pt) · avg position ${per.current.avgPosition ?? "—"} (${arrow(per.delta.avgPosition, true)}, lower is earlier) · named first ${per.current.winRate}% (${arrow(per.delta.winRate)}pt).`)}</p>${per.enough ? "" : `<p>${t("样本还少（每期不到 10 条），环比只作参考，别拿它下结论。", "Samples are still small (under 10 per period); read the change as a hint, not a verdict.")}</p>`}`
    : `<p>${t("未测：还没有上一个采样周期的数据。持续监测满两周后，这里会给出本期比上期的涨跌。", "Not measured: no previous sampling period yet. After two weeks of monitoring this shows period-over-period change.")}</p>`;
  const riskLabel = (risk) => risk === "wrong-fact" ? t("说错事实", "Wrong fact") : risk === "stale" ? t("过时信息", "Stale information") : t("负面说法", "Negative statement");
  const riskyHtml = (d.riskySources || []).length
    ? `<p>${t("被 AI 引用、又和错误事实或负面说法绑在一起的页面，按被引次数排。这些页面在替你说话，但说的是错的或难听的：", "Cited pages tied to wrong facts or negative statements about you, ranked by citation count. These pages speak for you — badly:")}</p><ul>${d.riskySources.map((item) => `<li><a href="${escapeText(item.url)}" target="_blank" rel="noopener noreferrer">${escapeText(item.url)}</a> · ${item.count} ${t("次", "x")} · ${item.risks.map(riskLabel).join(" · ")}${item.examples.length ? `（${escapeText(item.examples[0])}）` : ""} — ${t("动作：联系页面方更正，或在官网发布可核对的事实清单并让该页更新引用", "Action: ask the page owner to correct it, or publish a checkable fact list on your site and get the page updated")}</li>`).join("")}</ul>`
    : `<p>${t("未发现：没有被引页面和已核对的误述或负面说法绑在一起。填了品牌事实卡后，误述对应的引用来源会在这里列出。", "None found: no cited page is tied to a checked misstatement or negative statement. With a fact card filled in, sources behind misstatements are listed here.")}</p>`;
  const sp = d.sellingPoints;
  const sellingHtml = sp?.enabled
    ? `<p>${t(`卖点传达率 ${sp.rate}%：你想让 AI 重复的 ${sp.total} 个卖点里，${sp.delivered} 个在提到你的回答里出现过（共 ${sp.brandAnswers} 条提及回答）。`, `Selling-point delivery ${sp.rate}%: ${sp.delivered} of your ${sp.total} selling points actually appear in answers that mention you (${sp.brandAnswers} mentioning answers).`)}</p><ul>${sp.rows.map((row) => `<li>${escapeText(row.point)}：${row.count} ${t("条回答提到", "answers")}${row.delivered ? "" : t("（未传达）", " (not delivered)")}</li>`).join("")}</ul>${sp.missing.length ? `<p>${t(`没传达的卖点：${sp.missing.join("、")}。官网没写或写得不显眼，AI 就不会替你说。`, `Not delivered: ${sp.missing.join(", ")}. If the site does not say it plainly, the AI will not say it for you.`)}</p>` : ""}`
    : `<p>${t("未启用：在下面品牌事实卡里填「想让 AI 重复的卖点」（一行一个），报告会算每个卖点被 AI 说到的次数和传达率。没填之前不编造。", "Not enabled: add the selling points you want AIs to repeat in the fact card below (one per line) and the report will count how often each is actually said. Nothing is invented before that.")}</p>`;
  const cw = d.comparisonWin;
  const comparisonHtml = cw?.measured
    ? `<p>${t(`对比胜出率 ${cw.rate}%：你和竞品同框出现的 ${cw.both} 次里，你排在竞品前面的有 ${cw.wins} 次。它和首位率不同：首位率要求你在所有被监测品牌里第一个被提到，胜出率只看你和单个竞品谁先被说到。`, `Comparison win rate ${cw.rate}%: of ${cw.both} answers naming both you and a competitor, you were named first ${cw.wins} times. Unlike the first-mention rate (first among all tracked brands), this only asks who is named first against each rival.`)}</p><ul>${cw.rivals.filter((r) => r.both).map((r) => `<li>${t(`对 ${r.name}：胜出 ${r.wins}/${r.both}（${r.rate}%）`, `vs ${r.name}: won ${r.wins}/${r.both} (${r.rate}%)`)}</li>`).join("")}</ul>`
    : `<p>${t("未测：还没有你和竞品同框出现的回答。", "Not measured: no answer names both you and a competitor yet.")}</p>`;
  const refs = d.referrals;
  const refsHtml = refs?.measured
    ? `<p>${t(`埋点共记录 ${refs.total} 次访问，其中从 AI 点进来的 ${refs.ai} 次，占 ${refs.aiShare ?? "—"}%。普通访问：搜索 ${refs.kinds.search} · 社交 ${refs.kinds.social} · 直接打开 ${refs.kinds.direct} · 其他网站 ${refs.kinds.other}。`, `The tag recorded ${refs.total} visits; ${refs.ai} arrived from an AI (${refs.aiShare ?? "—"}%). The rest: search ${refs.kinds.search} · social ${refs.kinds.social} · direct ${refs.kinds.direct} · other sites ${refs.kinds.other}.`)}</p>
    ${refs.sources.length ? barChart(refs.sources.map((item) => ({ label: zh ? item.label.zh : item.label.en, value: item.share, display: `${item.count} ${t("次", "visits")} · ${item.share}%` })), { title: t("AI 引荐访问按来源", "AI-referred visits by source") }) : ""}
    ${refs.days.length > 1 ? trendChart([{ label: t("AI 引荐访问", "AI-referred visits"), points: refs.days.map((day) => ({ x: day.day, y: day.total ? Math.round((day.ai / day.total) * 100) : 0 })) }], { title: t("AI 引荐占比趋势（按天）", "AI-referred share by day") }) + `<ul>${refs.days.map((day) => `<li>${day.day}：${t(`AI 引荐 ${day.ai} / 总访问 ${day.total}`, `AI-referred ${day.ai} of ${day.total}`)}</li>`).join("")}</ul>` : ""}
    ${refs.crawlerTotal ? `<p>${t(`AI 爬虫访问 ${refs.crawlerTotal} 次（单独计数，不算访客）：${refs.crawlers.map((item) => `${item.name} ${item.count}`).join(" · ")}。爬虫来得多，说明 AI 在读你的页面；读完有没有推荐你，看上面的提及率。`, `AI crawler hits: ${refs.crawlerTotal} (counted separately, never as visitors): ${refs.crawlers.map((item) => `${item.name} ${item.count}`).join(" · ")}. Crawlers reading you is step one; whether they recommend you is the mention rate above.`)}</p>` : ""}
    <p>${t("口径：按访问来源域名识别 AI（chatgpt.com、perplexity.ai、豆包等）。有些浏览器和平台会剥掉来源，这部分算不进来，所以 AI 引荐数是下限，只会少算不会多算。我们只存来源域名和计数，不存完整链接参数，不存 IP。", "Method: AI sources are recognized by referrer domain (chatgpt.com, perplexity.ai, Doubao, and others). Some browsers and platforms strip the referrer, so the AI-referred count is a floor — it undercounts, never overcounts. We store only the source domain and counters, never full referrer URLs or IP addresses.")}</p>`
    : `<p>${t("未测：还没有埋点数据。把项目页给你的埋点代码放进官网每个页面，之后从 ChatGPT、Perplexity、Gemini、豆包等 AI 点进来的访问会在这里单独统计，和搜索、社交、直接打开的访问分开。没装之前不编造数字。", "Not measured: no visit-tag data yet. Put the tag from your project page on every page of your site, and visits arriving from ChatGPT, Perplexity, Gemini, Doubao, and other AIs will be counted here, separate from search, social, and direct visits. No number is invented before that.")}</p>`;
  const smp = d.sampling;
  const samplingHtml = `<p>${t(`本轮 ${smp.questions} 个问题 × ${smp.engines} 家 AI = ${smp.groups} 组，每组平均采样 ${smp.samplesPerGroup ?? "—"} 次，共 ${smp.answers} 条回答。`, `${smp.questions} questions × ${smp.engines} AIs = ${smp.groups} groups, averaging ${smp.samplesPerGroup ?? "—"} samples each, ${smp.answers} answers in total.`)}</p>
    <p>${smp.repeatedGroups ? t(`同题同 AI 重复采样的 ${smp.repeatedGroups} 组里，${smp.consistentGroups} 组结果一致（要么每次都提到你，要么每次都没提到），一致率 ${smp.consistencyRate}%。一致率低说明 AI 回答本身摇摆，单次结果不能当结论。`, `Of ${smp.repeatedGroups} repeated question-and-AI groups, ${smp.consistentGroups} agreed every time (always mentioned or never), a ${smp.consistencyRate}% consistency rate. Low consistency means the AI itself wavers; never decide on one answer.`) : t("还没有同题同 AI 的重复采样，稳定性未测。", "No repeated question-and-AI sampling yet; stability not measured.")}</p>
    <p>${smp.marginPoints != null ? t(`可见度 ${smp.visibilityRate}%（n=${smp.answers}），粗略波动范围约 ±${smp.marginPoints} 个百分点：样本越少晃得越厉害。变化小于这个范围时，先当作没变，结合多轮趋势看。`, `Visibility ${smp.visibilityRate}% (n=${smp.answers}) carries a rough ±${smp.marginPoints}-point swing: fewer answers, wider swings. Treat moves inside that range as no change and read them with the multi-run trend.`) : ""}</p>`;
  return `<h2>${t("报告深挖：引用覆盖 · 被替代 · 未知竞品 · 信源权威 · 推荐理由 · AI 引荐 · 样本稳定性", "Deeper cut: citation coverage · substitution · untracked rivals · source authority · reasons · sampling")}</h2>
    <h3>${t("引用覆盖率", "Citation coverage")}</h3>${covHtml}
    <h3 id="opportunity-questions">${t("被替代率与机会问题（竞品胜出的问题）", "Substitution rate and opportunity questions")}</h3>${subHtml}
    <h3>${t("未知竞品发现", "Untracked competitor discovery")}</h3>${unknownHtml}
    <h3>${t("信源权威分级", "Source authority tiers")}</h3>${authHtml}
    <h3>${t("推荐理由拆分", "Recommendation reasons")}</h3>${reasonsHtml}
    <h3>${t("环比变化（本期比上期）", "Period-over-period change")}</h3>${periodHtml}
    <h3>${t("高风险信源", "Risky sources")}</h3>${riskyHtml}
    <h3>${t("卖点传达率", "Selling-point delivery")}</h3>${sellingHtml}
    <h3>${t("对比胜出率", "Comparison win rate")}</h3>${comparisonHtml}
    <h3>${t("AI 引荐流量", "AI referral traffic")}</h3>${refsHtml}
    <h3>${t("样本量与波动", "Sample size and swing")}</h3>${samplingHtml}`;
}

export function renderWatchHome({ lang = "zh", user = null }) {
  const zh = lang !== "en";
  const body = `<section class="wrap section">
    <h1>${zh ? "建一个监测项目" : "Start a monitoring project"}</h1>
    <p>${zh ? "建监测项目需要先注册（免费），项目绑在你账户里，报告、续费、历史都在一处。新项目先试用 7 天。" : "Starting a monitoring project needs a free account: the project lives in your account, with reports, renewal, and history in one place. New projects start with a 7-day trial."}</p>
    ${steps(lang, 1)}
    ${user ? `<form class="check-form" method="post" action="/api/watch">
      <input type="hidden" name="lang" value="${zh ? "zh" : "en"}">
      <label>${zh ? "品牌" : "Brand"}<input name="brand" required maxlength="40" placeholder="${zh ? "远帆照明" : "Yuanfan Lighting"}"></label>
      <label>${zh ? "别名，用逗号分开" : "Other names, separated by commas"}<input name="aliases" maxlength="200"></label>
      <label>${zh ? "网站" : "Site"}<input name="domain" placeholder="yuanfan-lighting.example"></label>
      <label>${zh ? "竞品，用逗号分开" : "Competitors, separated by commas"}<input name="competitors" placeholder="${zh ? "海岬照明, 北礁照明" : "Haijia Lighting, Beijiao Lighting"}"></label>
      <label>${zh ? "国家" : "Country"}<input name="country" value="${zh ? "美国" : "United States"}"></label>
      <label>${zh ? "语言" : "Language"}<input name="language" value="${zh ? "英语" : "English"}"></label>
      <button class="btn btn-primary" type="submit">${zh ? "建立项目" : "Create the project"}</button>
    </form>` : `<p><a class="btn btn-primary" href="${zh ? "/register?next=%2Fwatch" : "/en/register?next=%2Fen%2Fwatch"}">${zh ? "免费注册，建监测项目" : "Create a free account to start"}</a> <a class="btn btn-secondary" href="${zh ? "/login?next=%2Fwatch" : "/en/login?next=%2Fen%2Fwatch"}">${zh ? "已经有账户？去登录" : "Already have an account? Sign in"}</a></p>
    <p>${zh ? "注册或登录后会自动回到这一页，接着填品牌就能建。免费检测不用注册，在首页贴网址就能查。" : "After signing up you come back to this page to continue. The free check needs no account: paste a URL on the homepage."}</p>`}
    <p><a href="${zh ? "/watch/sample" : "/en/watch/sample"}">${zh ? "先看远帆照明的示例项目" : "See the sample project for Yuanfan Lighting"}</a></p>
  </section>`;
  return page({ lang, title: zh ? "监测 · 澄见" : "Monitoring · Chengjian", body, here: "/watch" });
}

export function renderProject({ lang = "zh", project, providers = [], summary = null, advice = [], answers = [], bank = {} }) {
  const zh = lang !== "en";
  const sample = project.sample;
  const step = project.onboardStep || 1;
  const engineBoxes = providers.map((item) => {
    const id = item.id;
    const name = zh ? item.name.zh : item.name.en;
    const on = (project.engines || []).includes(id);
    const kind = item.collection === "search" ? (zh ? "联网型" : "search-backed") : (zh ? "模型记忆型" : "model memory");
    const weight = item.creditWeight ? (zh ? `每组 ${item.creditWeight * SAMPLING.creditFactor} 额度` : `${item.creditWeight * SAMPLING.creditFactor} credits a group`) : "";
    return `<label class="check-line"><input type="checkbox" name="engines" value="${escapeText(id)}"${on ? " checked" : ""}> ${escapeText(name)} <span class="pill">${escapeText(kind)}${weight ? ` · ${escapeText(weight)}` : ""}</span></label>`;
  }).join("");
  const action0 = sample ? "" : `/w/${encodeURIComponent(project.token)}`;
  const prompts = (project.prompts || []).map((item) => {
    const current = INTENTS.some((def) => def.id === item.intent) ? item.intent : "";
    const pill = `<span class="pill">${escapeText(current ? intentLabel(current, lang) : (zh ? "未分类" : "Unclassified"))}${item.intentSource === "manual" ? (zh ? " · 手动" : " · manual") : ""}</span>`;
    if (sample) return `<li>${escapeText(item.text)} ${pill}</li>`;
    return `<li>${escapeText(item.text)} ${pill} <form method="post" action="${action0}" style="display:inline"><input type="hidden" name="op" value="intent"><input type="hidden" name="promptId" value="${escapeText(item.id || "")}"><select name="intent">${INTENTS.map((def) => `<option value="${def.id}"${def.id === current ? " selected" : ""}>${escapeText(zh ? def.zh : def.en)}</option>`).join("")}</select><button class="btn btn-secondary" type="submit">${zh ? "改意图" : "Set intent"}</button></form></li>`;
  }).join("");
  const gaps = (summary?.gaps || []).map((gap) => `<li>${escapeText(gap.prompt)} · ${escapeText(gap.rivals.join(zh ? "、" : ", "))}</li>`).join("");
  const tips = renderOpportunityCards(advice || [], zh);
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
      ${planById(effectivePlanId(project)).frequencies.includes("weekly") ? `<label>${zh ? "多久查一次" : "How often"}<select name="frequency"><option value="daily"${project.frequency !== "weekly" ? " selected" : ""}>${zh ? "每天" : "Daily"}</option><option value="weekly"${project.frequency === "weekly" ? " selected" : ""}>${zh ? "每周" : "Weekly"}</option></select></label>` : `<p>${zh ? "这一档每天查。" : "This plan checks daily."}</p>`}
      <button class="btn btn-primary" type="submit">${zh ? "保存" : "Save"}</button>
    </form>`}
    <h2>${zh ? "可见度指数" : "Visibility index"}</h2>
    <p>${hasResults(summary) ? `${summary.visibility}%` : (zh ? "还没有结果" : "No results yet")}</p>
    <p>${zh ? "声量份额" : "Share of voice"} ${hasResults(summary) ? `${summary.share}%` : (zh ? "还没有结果" : "No results yet")}</p>
    <p>${zh ? "平均提及位置" : "Average mention position"} ${hasResults(summary) && summary.avgPosition != null ? `${summary.avgPosition}（${zh ? `只算被提到的 ${summary.positionSamples} 条，1 为最先被提到` : `over ${summary.positionSamples} mentioning answers; 1 is named first`}）` : (zh ? "还没有被提到" : "Not mentioned yet")}</p>
    <p>${zh ? "首位提及率" : "First-mention rate"} ${hasResults(summary) ? `${summary.winRate}%` : "—"} · ${zh ? "前三提及率" : "Top-3 rate"} ${hasResults(summary) ? `${summary.top3Rate}%` : "—"}${hasResults(summary) ? `（${zh ? `占全部 ${summary.asked} 条回答` : `of all ${summary.asked} answers`}）` : ""}</p>
    ${(summary?.competitorShares || []).length ? `<ul>${summary.competitorShares.map((item) => `<li>${escapeText(item.name)} · ${zh ? "份额" : "share"} ${item.share}% · ${zh ? "平均位置" : "average position"} ${item.avgPosition ?? "—"}（n=${item.positionSamples}）· ${zh ? "首位率" : "first"} ${item.winRate}% · ${zh ? "前三率" : "top-3"} ${item.top3Rate}%</li>`).join("")}</ul>` : ""}
    ${hasResults(summary) ? `<div class="chart-row">
      ${donutChart([{ label: project.brand || (zh ? "你" : "You"), value: summary.brandMentions }, ...(summary.competitorShares || []).map((item) => ({ label: item.name, value: item.mentions }))], { title: zh ? "声量份额" : "Share of voice" })}
      ${donutChart([
        { label: zh ? "你的页面" : "Your pages", value: (summary.citationUrls || []).filter((i) => i.kind === "yours").reduce((n, i) => n + i.count, 0) },
        { label: zh ? "竞品页面" : "Competitor pages", value: (summary.citationUrls || []).filter((i) => i.kind === "competitor").reduce((n, i) => n + i.count, 0) },
        { label: zh ? "第三方" : "Third party", value: (summary.citationUrls || []).filter((i) => i.kind === "third-party").reduce((n, i) => n + i.count, 0) },
      ], { title: zh ? "引用来源" : "Citation sources" })}
      ${donutChart([
        { label: zh ? "正面" : "Positive", value: summary.sentiment.positive },
        { label: zh ? "中性" : "Neutral", value: summary.sentiment.neutral },
        { label: zh ? "负面" : "Negative", value: summary.sentiment.negative },
      ], { title: zh ? "情感分布" : "Sentiment" })}
    </div>
    ${groupedBarChart([
      { label: zh ? "声量份额" : "Share of voice", values: [{ label: project.brand || (zh ? "你" : "You"), value: summary.share }, ...(summary.competitorShares || []).map((i) => ({ label: i.name, value: i.share }))] },
      { label: zh ? "首位提及率" : "First-mention rate", values: [{ label: project.brand || (zh ? "你" : "You"), value: summary.winRate }, ...(summary.competitorShares || []).map((i) => ({ label: i.name, value: i.winRate }))] },
      { label: zh ? "前三提及率" : "Top-3 rate", values: [{ label: project.brand || (zh ? "你" : "You"), value: summary.top3Rate }, ...(summary.competitorShares || []).map((i) => ({ label: i.name, value: i.top3Rate }))] },
    ], { title: zh ? "竞品对照" : "Competitor comparison" })}
    ${barChart((summary.byEngine || []).map((item) => ({ label: item.engineName, value: item.visibility })), { title: zh ? "按 AI 引擎可见度" : "Visibility by AI engine" })}
    <h2>${zh ? "按买家意图拆分" : "By buyer intent"}</h2>
    ${barChart((summary.byIntent || []).filter((i) => i.asked).map((item) => ({ label: zh ? item.label.zh : item.label.en, value: item.visibility, display: `${item.visibility}%（${item.mentioned}/${item.asked}）` })), { title: zh ? "各意图可见度" : "Visibility by intent" })}
    <ul>${(summary.byIntent || []).map((item) => `<li>${escapeText(zh ? item.label.zh : item.label.en)}：${item.asked ? `${zh ? "可见度" : "visibility"} ${item.visibility}%（${item.mentioned}/${item.asked}）· ${zh ? "平均位置" : "avg position"} ${item.avgPosition ?? "—"} · ${zh ? "首位率" : "first"} ${item.winRate}% · ${zh ? "前三率" : "top-3"} ${item.top3Rate}%` : (zh ? "还没有这类问题" : "no questions yet")}</li>`).join("")}</ul>
    ${summary.weakestIntent ? `<p>${zh ? "最弱的是" : "Weakest"}：${escapeText(intentLabel(summary.weakestIntent.intent, lang))}（${zh ? "可见度" : "visibility"} ${summary.weakestIntent.visibility}%，n=${summary.weakestIntent.asked}）</p>` : ""}
    <h2>${zh ? "品牌感知" : "Brand perception"}</h2>
    ${(summary.attributes || []).length ? `<ul>${summary.attributes.map((item) => `<li>${escapeText(attributeLabel(item.id, lang))}：<span style="color:#2e7d32">${zh ? "正面" : "positive"} ${item.positive}</span> · <span style="color:#b3261e">${zh ? "负面" : "negative"} ${item.negative}</span>${item.examples?.length ? `（${escapeText(item.examples[0])}）` : ""}</li>`).join("")}</ul>
    <p>${summary.attributeMethod === "model" ? (zh ? "属性由模型从提及句提取。" : "Attributes extracted by model from mentioning sentences.") : summary.attributeMethod === "mixed" ? (zh ? "属性由模型提取与词表匹配混合，竞品为词表匹配。" : "Attributes mix model extraction and lexicon matching; competitors are lexicon-matched.") : (zh ? "属性由词表从提及句匹配（未用模型）。" : "Attributes lexicon-matched from mentioning sentences (no model).")}</p>` : `<p>${zh ? "提及句里还没有可归类的属性词。" : "No classifiable attributes in mentioning sentences yet."}</p>`}
    ${(summary.competitorAttributes || []).map((group) => `<p>${escapeText(group.name)}：${group.attributes.map((item) => `${escapeText(attributeLabel(item.id, lang))} +${item.positive}/-${item.negative}`).join(" · ")}</p>`).join("")}
    <h2 id="fact-accuracy">${zh ? "事实准确率" : "Fact accuracy"}</h2>
    ${summary.factCheck?.enabled ? `<p>${summary.factCheck.checked ? `${summary.factCheck.accuracy}%（${zh ? `核对 ${summary.factCheck.checked} 条说法，正确 ${summary.factCheck.correct} 条` : `${summary.factCheck.correct} of ${summary.factCheck.checked} claims correct`}）` : (zh ? "已填事实卡，但回答里还没有可核对的说法。" : "Fact card saved, but no checkable claims in answers yet.")}</p>
    ${(summary.factCheck.misstatements || []).length ? `<ul>${summary.factCheck.misstatements.map((item) => `<li>${zh ? "误述" : "Misstatement"}：AI ${zh ? "说" : "said"}「${escapeText(item.stated)}」，${zh ? "事实卡为" : "fact card"}「${escapeText(item.correct)}」——${escapeText(item.sentence)}</li>`).join("")}</ul>` : ""}`
      : `<p>${zh ? "未启用：填写下面的品牌事实卡后，报告会核对 AI 说的认证、起订量、成立年份、工厂城市和交期对不对。没填之前不编造准确率。" : "Not enabled: fill in the brand fact card below and the report will check AI statements on certification, MOQ, founding year, factory city, and lead time. No accuracy number is invented before that."}</p>`}
    ${hasResults(summary) ? depthSection(summary, project, zh) : ""}
    <h2>${zh ? "网站技术诊断" : "Site technical audit"}</h2>
    ${summary.siteAudit ? `<p>${summary.siteAudit.score ?? "—"}/100 · ${escapeText(String(summary.siteAudit.at || "").slice(0, 10))} · ${escapeText(summary.siteAudit.url || "")}</p>
    ${radarChart((summary.siteAudit.dimensions || []).map((dim) => ({ label: dim.label, value: dim.bar })), { title: zh ? "技术诊断五维" : "Technical audit dimensions" })}
    <ul>${(summary.siteAudit.dimensions || []).map((dim) => `<li>${escapeText(dim.label)}：${dim.bar}%（${escapeText(dim.points)}）</li>`).join("")}</ul>`
      : `<p>${zh ? "还没有技术诊断。点下面按钮查一次，结果会和监测指标放在同一页。" : "No technical audit yet. Run one below; it will sit on this page next to the monitoring metrics."}</p>`}` : ""}
    ${sample ? "" : `<form class="check-form" method="post" action="${action}">
      <input type="hidden" name="op" value="facts">
      <h3>${zh ? "品牌事实卡" : "Brand fact card"}</h3>
      <label>${zh ? "认证，逗号分开" : "Certifications, comma-separated"}<input name="certifications" value="${escapeText((project.factCard?.certifications || []).join(", "))}" placeholder="CE, RoHS"></label>
      <label>${zh ? "最小起订量（件）" : "MOQ (units)"}<input name="moq" type="number" min="0" value="${escapeText(project.factCard?.moq ?? "")}"></label>
      <label>${zh ? "成立年份" : "Founded year"}<input name="foundedYear" type="number" min="1900" max="2100" value="${escapeText(project.factCard?.foundedYear ?? "")}"></label>
      <label>${zh ? "工厂城市" : "Factory city"}<input name="factoryCity" value="${escapeText(project.factCard?.factoryCity || "")}"></label>
      <label>${zh ? "交期（天）" : "Lead time (days)"}<input name="leadTimeDays" type="number" min="0" value="${escapeText(project.factCard?.leadTimeDays ?? "")}"></label>
      <label>${zh ? "出口市场，逗号分开" : "Export markets, comma-separated"}<input name="exportMarkets" value="${escapeText((project.factCard?.exportMarkets || []).join(", "))}"></label>
      <label>${zh ? "想让 AI 重复的卖点，一行一个" : "Selling points you want AIs to repeat, one per line"}<textarea name="sellingPoints" rows="4" placeholder="${zh ? "CE 认证齐全\n500 件起订\n交期 18 天" : "CE certified\n500-pc MOQ\n18-day lead time"}">${escapeText((project.factCard?.sellingPoints || []).join("\n"))}</textarea></label>
      <button class="btn btn-secondary" type="submit">${zh ? "保存事实卡" : "Save fact card"}</button>
    </form>
    <form method="post" action="${action}"><input type="hidden" name="op" value="audit"><button class="btn btn-secondary" type="submit">${zh ? "查一次网站技术诊断" : "Run a site technical audit"}</button></form>`}
    <h2>${zh ? "来源域名" : "Cited domains"}</h2>
    <ul>${(summary?.domainRanks || []).map((item) => `<li>${escapeText(item.host)} · ${item.count} · ${item.kind === "yours" ? (zh ? "你的网站" : "your site") : (zh ? "其他网站" : "another site")}</li>`).join("") || `<li>${zh ? "还没有。" : "None yet."}</li>`}</ul>
    <h2>${zh ? "引用信源 Top（按被引次数，带分类标注）" : "Top cited sources (by citation count, labeled)"}</h2>
    ${(summary?.citationUrls || []).length ? `<ul>${summary.citationUrls.slice(0, 30).map((item) => `<li><a href="${escapeText(item.url)}" target="_blank" rel="noopener noreferrer">${escapeText(item.url)}</a> · ${item.count} ${zh ? "次" : "x"} · ${(() => { const tier = SOURCE_TIERS.find((x) => x.id === sourceTier(item.host, item.kind)); return zh ? tier.zh : tier.en; })()}${item.competitor ? `（${escapeText(item.competitor)}）` : ""} · ${zh ? "平均引用位置" : "avg citation position"} ${item.avgCitationPosition ?? "—"} · ${escapeText(item.firstSeen)}${item.lastSeen !== item.firstSeen ? ` → ${escapeText(item.lastSeen)}` : ""}${item.days.length > 1 ? `（${item.days.map((d) => `${d.day.slice(5)}:${d.count}`).join(" · ")}）` : ""}</li>`).join("")}</ul>
    ${(summary.promptCitations || []).length ? `<details><summary>${zh ? "每个问题引用了哪些页面" : "Cited pages by question"}</summary><ul>${summary.promptCitations.map((group) => `<li>${escapeText(group.prompt)}<ul>${group.urls.map((item) => `<li>${escapeText(item.url)} · ${item.count} ${zh ? "次" : "x"} · ${item.kind === "yours" ? (zh ? "你的" : "yours") : item.kind === "competitor" ? (zh ? "竞品" : "competitor") : (zh ? "第三方" : "third party")}</li>`).join("")}</ul></li>`).join("")}</ul></details>` : ""}`
      : `<p>${zh ? "还没有引用。联网型 AI（Perplexity、Gemini、联网版 ChatGPT）才会带引用；模型记忆型 AI 没有引用，这个指标对它们不适用。" : "No citations yet. Only search-backed AIs (Perplexity, Gemini, search ChatGPT) cite pages; for model-memory AIs this metric does not apply."}</p>`}
    <p><a href="/#diagnose">${zh ? "看这个网站能不能被 AI 读到" : "See whether an AI can read this site"}</a></p>
    <h2>${zh ? "问题清单" : "Questions"}</h2>
    <ul>${prompts}</ul>
    ${sample ? "" : `<form class="check-form" method="post" action="${action}">
      <input type="hidden" name="op" value="prompts">
      <label>${zh ? "批量放入问题，一行一个" : "Add questions, one per line"}<textarea name="prompts" rows="6" placeholder="${zh ? "靠谱的中国 LED 灯具供应商有哪些" : "Best LED lighting manufacturers in China for wholesale"}"></textarea></label>
      <button class="btn btn-secondary" type="submit">${zh ? "放入问题" : "Add questions"}</button>
    </form>
    ${(() => {
      const stats = bankStats();
      const industry = INDUSTRIES.some((item) => item.id === bank.industry) ? bank.industry : "trade";
      const rows = searchBank({ industry, intent: bank.intent || "", query: bank.query || "", limit: 60 });
      const fmt = (n) => n.toLocaleString("en-US");
      return `<h3>${zh ? "从问题库勾选" : "Pick from the question bank"}</h3>
      <p>${zh ? `${stats.industries.length} 个行业、${fmt(stats.baseTotal)} 道基础问题 × 市场/预算/场景变量 = ${fmt(stats.variantTotal)} 种问法。每题已标买家意图，勾选加入时自动带上。` : `${stats.industries.length} industries, ${fmt(stats.baseTotal)} base questions × market / budget / scenario variables = ${fmt(stats.variantTotal)} variants. Every question carries a buyer-intent label.`}</p>
      <form method="get" action="${action}">
        <label>${zh ? "行业" : "Industry"}<select name="bankIndustry">${stats.industries.map((item) => `<option value="${item.id}"${item.id === industry ? " selected" : ""}>${escapeText(zh ? item.zh : item.en)}（${item.base}）</option>`).join("")}</select></label>
        <label>${zh ? "意图" : "Intent"}<select name="bankIntent"><option value="">${zh ? "全部" : "All"}</option>${INTENTS.map((def) => `<option value="${def.id}"${def.id === bank.intent ? " selected" : ""}>${escapeText(zh ? def.zh : def.en)}</option>`).join("")}</select></label>
        <label>${zh ? "搜索" : "Search"}<input name="bankQ" value="${escapeText(bank.query || "")}"></label>
        <button class="btn btn-secondary" type="submit">${zh ? "筛选" : "Filter"}</button>
      </form>
      <form class="check-form" method="post" action="${action}">
        <input type="hidden" name="op" value="bank">
        <label>${zh ? "目标市场/城市（可选，填入问题变量）" : "Target market / city (optional variable)"}<input name="bankMarket" placeholder="${zh ? "美国 / 广州" : "United States / Guangzhou"}"></label>
        <label>${zh ? "预算（可选）" : "Budget (optional)"}<input name="bankBudget" placeholder="${zh ? "首单 2 万美元" : "first order $20,000"}"></label>
        <label>${zh ? "场景/人群（可选）" : "Scenario / persona (optional)"}<input name="bankScenario" placeholder="${zh ? "亚马逊卖家" : "Amazon seller"}"></label>
        ${rows.map((item) => `<label class="check-line"><input type="checkbox" name="bankIds" value="${escapeText(item.id)}"> ${escapeText(item.text)} <span class="pill">${escapeText(item.sub)} · ${escapeText(intentLabel(item.intent, lang))}</span></label>`).join("") || `<p>${zh ? "没有符合的问题，换个筛选。" : "No matching questions; change the filter."}</p>`}
        <button class="btn btn-secondary" type="submit">${zh ? "加入勾选的问题" : "Add selected questions"}</button>
      </form>`;
    })()}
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
    ${planById(effectivePlanId(project)).looker ? `· <a href="/w/${encodeURIComponent(project.token)}/looker.csv">CSV（可导入 Looker Studio）</a>` : ""}</p>
    <form method="post" action="${action}"><input type="hidden" name="op" value="token"><button class="btn btn-secondary" type="submit">${zh ? "换一条新链接" : "Make a new link"}</button></form>`}
    <h2>${zh ? "竞品出现了、你没有" : "A competitor showed up and you did not"}</h2>
    <ul>${gaps || `<li>${zh ? "还没有。" : "None yet."}</li>`}</ul>
    <h2>${zh ? "机会清单（按影响 × 工作量排序）" : "Opportunity list, ranked by impact × effort"}</h2>
    <p>${zh ? "先改影响大、工作量小的：误述先修（信任和合规），再补竞品胜出而你缺席的问题，最后处理负面说法。每条都是完整行动卡，改稿里标「需人工补充」的事实要核对后再发布。" : "Biggest impact for the least effort first: misstatements first (trust and compliance), then competitor-win questions where you are absent, then negative statements. Every item is a full action card; facts marked as needing a human to fill in must be checked before publishing."}</p>
    <div class="home-findings">${tips}</div>
    ${tips ? "" : `<p>${zh ? "查完之后才会有建议。" : "Suggestions appear after a check."}</p>`}
    ${summary && hasResults(summary) ? `<h2>${zh ? "这份报告怎么测的" : "How this report was measured"}</h2>
      <p>${zh
        ? `样本 ${summary.samples} 条回答，${summary.prompts} 个问题；每题每家 AI 采样 ${SAMPLING.samplesPerCheck} 次。目标国家「${escapeText(project.country || "")}」、语言「${escapeText(project.language || "")}」以买家身份注入提问（不是当地 IP 实测）。声量份额 = 品牌提及 ${summary.brandMentions} 次 ÷ 全部被监测品牌提及 ${summary.brandMentions + summary.competitorMentions} 次。联网型 AI 带引用，模型记忆型 AI 按训练记忆回答。`
        : `${summary.samples} answers across ${summary.prompts} questions, ${SAMPLING.samplesPerCheck} samples per question per AI. Target country “${escapeText(project.country || "")}” and language “${escapeText(project.language || "")}” are injected as buyer context (not a local-IP measurement). Share of voice = ${summary.brandMentions} brand mentions of ${summary.brandMentions + summary.competitorMentions} tracked-brand mentions. Search-backed AIs cite sources; model-memory AIs answer from training memory.`}
      <a href="${zh ? "/methodology" : "/en/methodology"}">${zh ? "完整方法论" : "Full methodology"}</a></p>
      ${(summary.byEngine || []).length ? `<ul>${summary.byEngine.map((item) => `<li>${escapeText(item.engineName)} · ${item.collection === "search" ? (zh ? "联网型" : "search-backed") : (zh ? "模型记忆型" : "model memory")} · ${zh ? "可见度" : "visibility"} ${item.visibility}% · ${zh ? "份额" : "share"} ${item.share}% · ${zh ? "平均位置" : "avg position"} ${item.avgPosition ?? "—"}（n=${item.positionSamples}）· ${item.collection === "search" ? `${zh ? "引用" : "citations"} ${item.citations}` : (zh ? "无引用（模型记忆型，不适用）" : "no citations (model memory, n/a)")} · ${zh ? "情感" : "sentiment"} +${item.sentiment?.positive ?? 0}/=${item.sentiment?.neutral ?? 0}/-${item.sentiment?.negative ?? 0} · ${zh ? "首位率" : "first"} ${item.winRate}% · n=${item.asked}</li>`).join("")}</ul>` : ""}` : ""}
    ${answers.length ? `<h2 id="raw-answers">${zh ? "原始答案" : "Raw answers"}</h2>
      <p>${zh ? "每条指标都能点开核对：问题、AI、采样序号、是否提到、提及位置、引用和全文。" : "Every number can be checked: question, AI, sample number, mention, position, citations, and the full answer."}</p>
      ${answers.slice().reverse().slice(0, 200).map((row) => `<details>
        <summary>${escapeText(row.prompt)} · ${escapeText(row.engineName || row.engine)}${row.sample ? ` · ${zh ? "采样" : "sample"} ${row.sample}/${row.samplesTotal || SAMPLING.samplesPerCheck}` : ""} · ${row.mentioned ? (zh ? `提到（第 ${row.mentionPosition ?? "?"} 位）` : `mentioned (#${row.mentionPosition ?? "?"})`) : (zh ? "没提到" : "not mentioned")}</summary>
        <p>${escapeText(String(row.at || "").slice(0, 10))} · ${row.collection === "search" ? (zh ? "联网型" : "search-backed") : (zh ? "模型记忆型" : "model memory")}${row.model ? ` · ${escapeText(row.model)}` : ""}${row.country ? ` · ${escapeText(row.country)} / ${escapeText(row.language || "")}` : ""}</p>
        ${row.sentence ? `<p>${zh ? "判定句" : "Judged sentence"}：${escapeText(row.sentence)}${row.sentiment ? `（${escapeText(row.sentiment)}${row.sentimentMethod ? ` · ${row.sentimentMethod === "model" ? (zh ? "模型判定" : "model-judged") : (zh ? "词表判定" : "lexicon-judged")}` : ""}）` : ""}</p>` : ""}
        ${(row.citations || []).length ? `<p>${zh ? "引用" : "Citations"}：${row.citations.map((url) => `<a href="${escapeText(url)}" target="_blank" rel="noopener noreferrer">${escapeText(url)}</a>`).join(" · ")}</p>` : ""}
        <pre${project.sample ? " data-tw-convert" : ""}>${escapeText(row.text || (zh ? "（没有取得回答）" : "(no answer received)"))}</pre>
      </details>`).join("")}` : ""}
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
    return `<li class="score-dims"><span>${escapeText(day.day)}</span><span class="meter"><span class="m${width}"></span></span><span>${day.visibility}% · ${zh ? "份额" : "share"} ${day.share}% · ${zh ? "平均位置" : "avg position"} ${day.avgPosition ?? "—"}（n=${day.positionSamples ?? 0}）· ${zh ? "首位率" : "first"} ${day.winRate ?? 0}% · ${zh ? "前三率" : "top-3"} ${day.top3Rate ?? 0}%</span></li>`;
  }).join("");
  const body = `<section class="wrap section">
    ${project.sample ? `<p class="stamp">${zh ? "示例" : "Sample"}</p>` : ""}
    <h1>${escapeText(project.reportName || project.brand)} · ${zh ? "趋势" : "Trend"}</h1>
    ${hasResults(summary)
      ? `<p>${zh ? "可见度" : "Visibility"} ${summary.visibility}% · ${zh ? "声量份额" : "Share of voice"} ${summary.share}% · ${zh ? "平均提及位置" : "Average mention position"} ${summary.avgPosition ?? "—"}（n=${summary.positionSamples ?? 0}）· ${zh ? "首位提及率" : "First-mention rate"} ${summary.winRate}% · ${zh ? "前三提及率" : "Top-3 rate"} ${summary.top3Rate}%</p>
    <p>${zh ? "提到品牌的话里，夸" : "In sentences that name the brand, praise"} ${summary.sentiment.positive} · ${zh ? "平淡" : "plain"} ${summary.sentiment.neutral} · ${zh ? "批" : "criticism"} ${summary.sentiment.negative}（${zh ? "模型判定" : "model-judged"} ${summary.sentimentMethods?.model ?? 0} · ${zh ? "词表判定" : "lexicon-judged"} ${summary.sentimentMethods?.lexicon ?? 0}）</p>`
      : `<p>${zh ? "还没有结果" : "No results yet"}</p>`}
    ${hasResults(summary) ? `<p>${zh ? `样本 ${summary.samples} 条回答，每题每家 AI 采样 ${SAMPLING.samplesPerCheck} 次；声量份额按品牌提及占全部被监测品牌提及计算。` : `${summary.samples} answers, ${SAMPLING.samplesPerCheck} samples per question per AI; share of voice is brand mentions of all tracked-brand mentions.`} <a href="${zh ? "/methodology" : "/en/methodology"}">${zh ? "方法论" : "Methodology"}</a></p>` : ""}
    ${hasResults(summary) ? trendChart([
      { label: zh ? "提及率" : "Mention rate", points: (summary.days || []).map((day) => ({ x: day.day, y: day.visibility })) },
      { label: zh ? "声量份额" : "Share of voice", points: (summary.days || []).map((day) => ({ x: day.day, y: day.share })) },
      { label: zh ? "首位提及率" : "First-mention rate", points: (summary.days || []).map((day) => ({ x: day.day, y: day.winRate ?? 0 })) },
    ], { title: zh ? "提及率与声量份额趋势" : "Mention rate and share-of-voice trend" }) : ""}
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
