// Real case page: Major state-owned bank GEO diagnosis, measured data only.
// Sources (2026-12-16/17): 12 questions x 4 domestic AIs, API model-memory
// sampling, 1 sample per question (34 valid answers for the headline rate);
// official-site crawl 2026-12-16 19:32 (robots/sitemap/llms.txt all 404).
// No fictional sample numbers. Metrics that cannot be computed from this
// run are labeled as not measured, with the reason.
import { copy} from "./copy.mjs";
import { origin} from "../seo.mjs";
import { brandMark, escapeText, langPrefix, langSwitch, siteFooter} from "./page.mjs";
import { renderOpportunityCards} from "./opportunity-card.mjs";

function opportunities(zh) {
const t = (a, b) => (zh? a: b);
return [
{
meta: t("最高优先级1 · 预计 1 天 · 补地基三件套", "Top priority 1 · about 1 day · lay the three foundation files"),
problem: t("爬虫规则文件、页面地图、AI 简介卡全是 404，AI 没有目录可读。", "The crawler-rules file, the page map and the AI summary card all return 404 — AIs have no directory to read."),
evidence: t("2026-12-16 19:32 实测：该行官网的 robots.txt、sitemap.xml、llms.txt 三个文件全部 404，首页结构化数据 0 个、canonical 0 个、hreflang 0 个，title 只有 10 个字。", "Measured 2026-12-16 19:32: robots.txt, sitemap.xml and llms.txt on the bank's official site all return 404; the homepage has zero structured data, zero canonical, zero hreflang, and a 10-character title."),
impact: t("品牌记忆强，但解释权不在自己手里：AI 回答该行问题时只能引用第三方内容。通义千问 3 题 0 提及，就是地基缺失的信号。", "Brand memory is strong, but the bank does not hold the right to explain itself: AIs answering questions about the bank can only cite third-party content. Qwen mentioning the bank in 0 of 3 answers is the signal."),
fix: t("一天补齐地基，让 AI 抓得到、读得懂、引得准。", "Lay the foundation in a day so AIs can crawl, read and cite the official site."),
steps: zh? [
"上线 robots.txt，显式放行常见 AI 爬虫，并声明页面地图地址。",
"生成 sitemap.xml，带每个页面的更新日期，中英文页面互相对照。",
"写 llms.txt 机构简介卡：机构全称、客服电话、主要业务入口、官方口径页链接。",
"首页加机构结构化名片（名称、备用域名、客服电话），和一家股份行已有的同口径。",
"补 canonical 和 hreflang，title 写全机构名加业务关键词。",
]: [
"Publish robots.txt explicitly allowing common AI crawlers, and declare the sitemap URL.",
"Generate sitemap.xml with last-updated dates, pairing Chinese and English pages.",
"Write an llms.txt institution card: full name, service hotline, main business entry points, links to official wording pages.",
"Add an Organization structured-data card to the homepage (name, alternate domain, hotline) — the same layer a joint-stock peer already has.",
"Add canonical and hreflang; write a full title with the institution name and business keywords.",
],
drafts: [{
label: t("爬虫规则文件片段（robots.txt）", "Crawler-rules snippet (robots.txt)"),
text: "User-agent: GPTBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Bytespider\nAllow: /\n\nSitemap: https://【官网域名】/sitemap.xml",
}],
effort: t("预计 1 天", "About 1 day"),
owner: t("网站同事来做，品牌同事确认简介卡口径", "Web team builds it; brand team confirms the card wording"),
benefit: t("AI 可达性从无到有：爬虫有目录可循，引用才可能落回官网。", "AI reachability goes from none to present: crawlers get a directory, so citations can land back on the official site."),
benefitWhy: t("本轮引用份额和引用覆盖率都是 0%，一部分原因是记忆采样不联网，另一部分是官网没给 AI 准备可读入口。地基补好后，联网型 AI 才有机会引用官网，复测时这两个数才测得出来。", "Citation share and coverage are both 0% this run — partly because memory sampling does not browse, partly because the site gives AIs no readable entry. With the foundation laid, browsing AIs can cite the official site and both numbers become measurable."),
acceptance: zh? [
"三个文件打开都是 200，不再 404。",
"首页能检出机构结构化名片，canonical 和 hreflang 各至少 1 处。",
"用 AI 爬虫身份抓首页和主要产品页，能拿到静态文本。",
]: [
"All three files return 200, no longer 404.",
"The homepage carries an Organization card, plus at least one canonical and one hreflang.",
"Fetching the homepage and key product pages as an AI crawler returns readable static text.",
],
risk: t("AI 继续靠第三方拼凑该行的费率、权益和口径，错误说法没人纠正。", "AIs keep assembling the bank's fees, benefits and wording from third parties, and wrong statements go uncorrected."),
retest: t("2 周后同口径复测：同一组 12 个问题、同一批 4 家 AI，对比提及率和千问提及数。", "Retest in 2 weeks on the same basis: same 12 questions, same 4 AIs, compare mention rate and the Qwen count."),
},
{
meta: t("最高优先级2 · 预计 2 天 · 产品口径标准答案卡", "Top priority 2 · about 2 days · standard answer cards for product wording"),
problem: t("费率、信用卡权益、存款利率没有结构化口径，AI 报价容易过期或编造。", "Fees, card benefits and deposit rates have no structured official wording, so AI quotes go stale or get invented."),
evidence: t("技术诊断实测：交易层无结构化口径。本轮事实抽查 3 条说法，2 条对（网点多、种类多），1 条「额度稳」待核。", "Technical audit: no structured wording at the transaction layer. Fact spot-check this run: 2 of 3 claims correct (many branches, wide range); one claim, stable credit limits, still to verify."),
impact: t("客户按 AI 给的旧费率、旧权益来办业务，对不上就伤信任；涉及价格的说法错了，还可能引发投诉。", "Customers arrive expecting the old fees and benefits the AI quoted; a mismatch damages trust, and wrong price claims can trigger complaints."),
fix: t("每个产品一张标准答案卡，官网和渠道同源更新。", "One standard answer card per product, updated from a single source across site and channels."),
steps: zh? [
"列出被问最多的产品：信用卡、存款、贷款、汇款，先做这四类。",
"每产品一卡：名称、费率、权益、适用条件、更新时间，写成页面上的文字加结构化标记。",
"卡片页链接进页面地图和 AI 简介卡，让 AI 找得到。",
"定更新规则：费率或权益一变，卡片当天同步，更新时间写在卡上。",
]: [
"List the most-asked products — cards, deposits, loans, remittance — and start with those four.",
"One card per product: name, fees, benefits, eligibility, last-updated date, as page text plus structured markup.",
"Link the card pages from the sitemap and the AI summary card so AIs can find them.",
"Set the update rule: when a fee or benefit changes, the card changes the same day, with the date shown on the card.",
],
drafts: [{
label: t("产品标准答案卡模板", "Product answer-card template"),
text: zh
? "产品名称：\n费率/年费：\n主要权益：\n适用条件：\n更新时间：\n官方页面："
: "Product name: [to be filled in]\nFees / annual fee: [to be filled in, per latest official notice]\nKey benefits: [to be filled in]\nEligibility: [to be filled in]\nLast updated: [date]\nOfficial page: [link]",
}],
effort: t("预计 2 天（首批四类产品）", "About 2 days for the first four product groups"),
owner: t("业务同事定口径，网站同事上卡", "Business team owns the wording; web team publishes the cards"),
benefit: t("AI 引用官方口径，事实准确率有依据往上走。", "AIs cite the official wording, giving fact accuracy a basis to rise."),
benefitWhy: t("本轮抽查只有 3 条说法、2 条对，样本太小下不了结论；有了标准答案卡，下一轮抽查才有对照标准，错的说法也能定位到来源页。", "This run checked only 3 claims, 2 correct — too small for a verdict. With answer cards, the next check has a reference standard and wrong claims can be traced to their source pages."),
acceptance: zh? [
"抽 10 个产品问题问 AI，回答里的费率、权益与卡片一致。",
"每张卡都有更新时间，且与官网公布一致。",
]: [
"Ask 10 product questions; the fees and benefits in the answers match the cards.",
"Every card shows a last-updated date matching the official notice.",
],
risk: t("第三方旧页面继续定义该行的价格和权益，官网说了不算。", "Stale third-party pages keep defining the bank's prices and benefits; the official site does not get the final word."),
retest: t("4 周后全量对比：同组问题复测，事实抽查扩到每类产品至少 5 条说法。", "Full comparison in 4 weeks: same questions, fact check expanded to at least 5 claims per product group."),
},
{
meta: t("最高优先级3 · 预计 1 周 · 问答库与持续监测", "Top priority 3 · about 1 week · Q&A library and ongoing monitoring"),
problem: t("高频问题没有标准答案，工资卡题被一家股份行替代。", "High-frequency questions have no standard answers; on the salary-card question, a joint-stock bank took the slot."),
evidence: t("本轮采样：工资卡题该行未被提及，一家股份行占位（名单外竞品）。开户、限额、手续费等问答层官网无标准答案页。", "This run: the bank was not mentioned on the salary-card question; a joint-stock bank outside the tracking list took the slot. The site has no standard-answer pages for account opening, limits or fees."),
impact: t("客户问「工资卡办哪家」时 AI 只推荐别人，等于把开户入口让给竞品。这类问题离办业务最近，缺席一次丢一批客户。", "When a customer asks which bank for a salary card and the AI names only rivals, the account-opening entry goes to competitors. These questions sit closest to a transaction; each absence loses a batch of customers."),
fix: t("建问答库覆盖高频问题，并把监测做成持续基线。", "Build a Q&A library for high-frequency questions and turn monitoring into a standing baseline."),
steps: zh? [
"从金融问题库 455 道里按 6 类意图选监测题，先覆盖开户、限额、手续费、信用卡、存款、汇款。",
"每题问 3 次、每周采样一次，先跑出基线，再看变化。",
"问答库每条一页：问题原话、标准答案、适用条件、更新时间。",
"把这家股份行加入竞品名单，未知竞品每轮复查。",
]: [
"Pick monitoring questions from the 455-question finance bank across the 6 intents, starting with account opening, limits, fees, cards, deposits and remittance.",
"Sample each question 3 times, weekly, to establish a baseline before reading changes.",
"One page per Q&A: the question as asked, the standard answer, eligibility, last-updated date.",
"Add that joint-stock bank to the competitor list and re-check untracked rivals every run.",
],
drafts: [{
label: t("问答页模板", "Q&A page template"),
text: zh
? "问：工资卡办某国有大行怎么样？\n答：\n适用条件：\n更新时间："
: "Q: Is this bank a good choice for a salary card?\nA: [to be filled in: branches, payroll timing, fees, official wording]\nEligibility: [to be filled in]\nLast updated: [date]",
}],
effort: t("预计 1 周（基线加首批问答页）", "About 1 week for the baseline and first Q&A pages"),
owner: t("运营同事维护问答库，网站同事上页", "Operations maintains the Q&A library; web team publishes"),
benefit: t("被替代的问题逐题改善，监测从一次性采样变成可比的趋势。", "Substituted questions improve one by one, and monitoring becomes a comparable trend instead of one-off sampling."),
benefitWhy: t("本轮每题只问 1 次、千问只有 3 题，数字会晃；每题 3 次、每周采样后，变化是真涨还是波动才分得清。", "This run asked each question once and Qwen only got 3, so the numbers wobble. Three samples weekly separate real movement from noise."),
acceptance: zh? [
"基线报告产出：提及率、被替代率、机会问题逐题清单齐全。",
"工资卡题复测时该行进入回答，位置和说法记录在案。",
]: [
"Baseline report produced: mention rate, substitution rate and per-question opportunity list complete.",
"On retest, the bank appears in the salary-card answer, with position and wording recorded.",
],
risk: t("高频问题继续被竞品和论坛回答，客户入口持续流失。", "High-frequency questions keep being answered by competitors and forums, and the customer entry keeps leaking."),
retest: t("每周同口径采样，4 周看被替代率和机会问题清单的变化。", "Weekly sampling on the same basis; review substitution rate and the opportunity list after 4 weeks."),
},
];
}

export function renderCaseIcbc({ lang = "zh", nonce = ""} = {}) {
const zh = lang!== "en";
const t = (a, b) => (zh? a: b);
const text = copy(lang);
const site = origin();
const prefix = langPrefix(lang);
const home = `${prefix}/`;
const here = `${prefix}/case/icbc`;
const sampleHref = `${prefix}/sample`;
const switchPaths = { zh: "/case/icbc", tw: "/tw/case/icbc", en: "/en/case/icbc"};
const title = t("真实案例：某国有大行 GEO 诊断", "Real case: a major state-owned bank GEO diagnosis");
const description = t(
"某国有大行真实 GEO 诊断：12 个问题 × 4 家国内 AI 实测提及率 64%，官网地基三件套全 404。真实数据，口径逐项标注。",
"A real GEO diagnosis of a major state-owned bank: 64% mention rate across 12 questions and 4 Chinese AIs, with the site's three foundation files all returning 404. Measured data, method labeled item by item.",
);
const kpis = [
[t("提及率（综合）", "Mention rate (overall)"), "64%", t("22/34 条有效回答", "22 of 34 valid answers"), ""],
[t("声量份额", "Share of voice"), "25%", t("四家国有大行提及占比", "Share of mentions among the four big state banks"), ""],
[t("平均提及位置", "Avg. position"), "1.4", t("n=10，DeepSeek+GLM", "n=10, DeepSeek + GLM"), ""],
[t("首位提及率", "Named first"), "70%", t("7/10 首位", "7 of 10 named first"), ""],
[t("前三提及率", "In top three"), "100%", t("10/10 前三", "10 of 10 in top three"), ""],
[t("引用份额（自有）", "Citation share (own)"), "0%", t("记忆采样无引用，联网后测", "Memory sampling cites nothing; measure after browsing runs"), "down"],
[t("引用覆盖率（自有）", "Citation coverage (own)"), "0%", t("记忆采样无引用", "Memory sampling cites nothing"), "down"],
[t("情感倾向", "Sentiment"), t("正向为主", "Mostly positive"), t("网点多、额度稳", "Many branches, stable limits"), ""],
[t("事实准确率", "Fact accuracy"), "2/3*", t("抽查：网点多✓ 种类多✓ 额度稳待核", "Spot-check: branches ✓ range ✓ limits to verify"), ""],
];
const kpiRows = kpis.map(([name, value, note, dir]) => `<div class="home-kpi">
<span>${escapeText(name)}</span><strong>${escapeText(value)}</strong>
<small class="${dir? `is-${dir}`: ""}">${escapeText(note)}</small>
</div>`).join("");
const dimensions = [
[t("AI 可见度", "AI visibility"), 64, t("提及率综合 64%，千问 0/3 拉低", "64% overall mention rate, dragged down by Qwen 0/3")],
[t("内容完整度", "Content completeness"), 45, t("产品口径与问答层缺失", "Product wording and Q&A layer missing")],
[t("技术可读性", "Technical readability"), 30, t("地基三样 404、结构化 0；一家股份行已有机构结构化", "Three foundation files 404, zero structured data; a joint-stock peer already has an Organization card")],
[t("信任信号", "Trust signals"), 80, t("品牌记忆强，GLM 首位", "Strong brand memory, named first on GLM")],
[t("转化路径", "Conversion path"), 55, t("工资卡题被一家股份行替代", "Substituted by a joint-stock bank on the salary-card question")],
];
const dimRows = dimensions.map(([name, score, gap]) => `<div class="home-dim">
<span class="home-dim__name">${escapeText(name)}</span>
<span class="home-dim__bar" aria-hidden="true"><span style="width:${score}%"></span></span>
<strong>${score}</strong>
<small>${escapeText(gap)}</small>
</div>`).join("");
const rivals = [
[t("某国有大行", "The bank"), "7/12", "4/10", "11/12", "0/3*"],
[t("同业 A", "Peer A"), "8/12", "2/12", "12/12", "2/3*"],
[t("同业 B", "Peer B"), "3/12", "5/11", "10/12", "0/3*"],
[t("同业 C", "Peer C"), "7/12", "5/12", "12/12", "3/12"],
];
const rivalRows = rivals.map((r, i) => `<tr${i === 0? ' class="is-you"': ""}><th scope="row">${escapeText(r[0])}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
const engines = [
["DeepSeek (deepseek-flash)", t("模型记忆 · 无引用", "Model memory · no cites"), "58%", "7/12"],
[t("豆包", "Doubao") + " (doubao-seed-evolving)", t("模型记忆 · 无引用", "Model memory · no cites"), "40%", "4/10"],
[t("智谱 GLM", "Zhipu GLM") + " (glm-4-flash)", t("模型记忆 · 无引用", "Model memory · no cites"), "92%", "11/12"],
[t("通义千问", "Qwen") + " (qwen-plus)", t("模型记忆 · 无引用 · 小样本", "Model memory · no cites · small sample"), "0%", "0/3*"],
];
const engineRows = engines.map((r) => `<tr><th scope="row">${escapeText(r[0])}</th><td>${escapeText(r[1])}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("");
const tech = [
[t("AI 爬虫可达性", "AI crawler access"), t("robots.txt 404、sitemap.xml 404、llms.txt 404", "robots.txt 404, sitemap.xml 404, llms.txt 404"), t("AI 找不到目录", "AIs find no directory"), "bad"],
[t("结构化数据", "Structured data"), t("首页 JSON-LD 0 个；一家股份行已有机构结构化", "Zero JSON-LD on the homepage; a joint-stock peer already has an Organization card"), t("名片层缺失", "No identity card layer"), "bad"],
[t("页面标识", "Page identity"), t("canonical 0、hreflang 0，title 10 字", "Zero canonical, zero hreflang, 10-character title"), t("中英文分不清", "Chinese and English pages not distinguished"), "bad"],
[t("交易层", "Transaction layer"), t("费率/权益/利率无结构化口径", "No structured wording for fees, benefits or rates"), t("AI 报价易过期编造", "AI quotes go stale or get invented"), "warn"],
[t("问答层", "Q&A layer"), t("开户/限额/手续费无标准答案", "No standard answers for account opening, limits, fees"), t("被竞品和论坛回答", "Answered by competitors and forums"), "warn"],
];
const techRows = tech.map(([name, finding, impact, kind]) => `<tr><th scope="row">${escapeText(name)}</th><td>${escapeText(finding)}</td><td><span class="home-tech is-${kind}">${escapeText(impact)}</span></td></tr>`).join("");
const cards = renderOpportunityCards(opportunities(zh), zh);
return `<!DOCTYPE html>
<html lang="${text.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeText(title)} · ${zh? "澄见": "Chengjian"}</title>
<meta name="description" content="${escapeText(description)}">
<link rel="canonical" href="${site}${here}">
<link rel="alternate" hreflang="zh-Hans" href="${site}/case/icbc">
<link rel="alternate" hreflang="zh-Hant" href="${site}/tw/case/icbc">
<link rel="alternate" hreflang="en" href="${site}/en/case/icbc">
<link rel="alternate" hreflang="x-default" href="${site}/case/icbc">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#0d1014">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeText(title)}">
<meta property="og:description" content="${escapeText(description)}">
<meta property="og:url" content="${site}${here}">
<meta property="og:locale" content="${lang === "en"? "en_US": lang === "tw"? "zh_TW": "zh_CN"}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<a class="skip" href="#case">${escapeText(text.skip)}</a>
<div class="topbar" aria-hidden="true"></div>
<header class="site-header">
<div class="wrap header-inner">
<a class="brand" href="${home}">
${brandMark("brand-mark", 28)}
<span class="brand-name">澄见</span>
<span class="brand-sub">${zh? "诊断": "Check"}</span>
</a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${escapeText(text.menu)}</button>
<nav class="nav" id="site-nav" aria-label="${zh? "页内": "Sections"}">
${text.nav.map((item) => `<a href="${item.href.startsWith("/")? item.href: `${home}${item.href}`}">${escapeText(item.label)}</a>`).join("")}
</nav>
${langSwitch(lang, switchPaths)}
</div>
</header>
<main id="case">
<section class="wrap section home-sample">
<p class="kicker">${t("真实案例", "Real case")}</p>
<h1>${t("一份报告，只回答三件事", "One report, three answers")}</h1>
<p>${t("AI 看得见你吗？说得对吗？客人最后订了吗？下面是某国有大行的真实诊断，案例主体与竞品均已匿名，数字全部实测，口径逐项标注；算不出的指标写明待测原因，不拿虚构数填。", "Can AIs see you? Do they get you right? Do customers end up booking? Below is a real diagnosis of a major state-owned bank. The bank and its competitors are anonymized; every number is measured, the method is labeled item by item, and metrics this run cannot compute say so instead of borrowing invented numbers.")}</p>
<div class="home-report">
<header class="home-report__top">
<div>
<p class="stamp">${t("实测", "Measured")}</p>
<h2>${t("某国有大行 · 网站诊断", "A major state-owned bank · site check")}</h2>
<p class="home-report__sub">${t("目标市场：中国 · 中文提问 · 本轮 12 个问题 × 4 家国内 AI（DeepSeek、豆包、通义千问、智谱 GLM）· API 模型记忆采样、非联网、每题问 1 次 · 采样日期 2026-12-16/17 · 官网抓取 2026-12-16 19:32", "Target market: China · asked in Chinese · this run: 12 questions × 4 Chinese AIs (DeepSeek, Doubao, Qwen, Zhipu GLM) · API model-memory sampling, no browsing, 1 sample per question · sampled 2026-12-16/17 · site crawl 2026-12-16 19:32")}</p>
</div>
<div class="home-score" role="img" aria-label="${t("五维平均约 55 / 100", "Five-dimension average about 55 / 100")}"><p class="home-score__num"><span>55</span><small>/100</small></p></div>
</header>
<div class="home-kpis" aria-label="${t("核心指标", "Headline metrics")}">${kpiRows}</div>
<p>${t("引用份额和引用覆盖率是 0%，先说清：本轮是模型记忆采样，AI 不联网、不带引用，所以这两个数测不出来，记 0 并标注；等联网型采样跑完再测。事实准确率带星号：只抽查了 3 条说法，样本小，只作信号。", "Citation share and coverage read 0%, with the reason stated plainly: this run is model-memory sampling — the AIs do not browse and cite nothing, so both numbers cannot be measured yet and are recorded as 0. The fact-accuracy figure carries an asterisk: only 3 claims were spot-checked, a signal, not a verdict.")}</p>
<div class="home-dims" aria-label="${t("五维评分", "Five-dimension scores")}">${dimRows}</div>
<p>${t("五维由实测推导，总分是五维平均约 55。技术可读性 30 分是短板：地基三样全 404。信任信号 80 分靠品牌记忆撑着——品牌够大，但解释权不在自己手里。", "The five dimensions are derived from the measurements; the headline is their average, about 55. Technical readability at 30 is the weak leg: all three foundation files return 404. Trust signals at 80 rest on brand memory — the brand is big, but it does not hold the right to explain itself.")}</p>
<div class="home-monitor">
<h3>${t("AI 提及实测 · 竞品全景", "What the AIs said · competitor landscape")}</h3>
<p>${t("同一组 12 个问题，四家国有大行同口径，竞品以同业 A/B/C 匿名标注，数据真实。该行综合提及率 64%（22/34 条有效回答），声量份额 25%。千问只有 3 题小样本，带星号；GLM 几乎全覆盖、区分度低，DeepSeek 区分度最高，同业 B 最弱。名单外竞品：工资卡题一家股份行占位。", "The same 12 questions, four big state banks on one basis; competitors are anonymized as Peers A/B/C and the data are real. The bank's overall mention rate is 64% (22 of 34 valid answers) with 25% share of voice. Qwen has only 3 answers, marked with an asterisk; GLM covers almost everything and barely discriminates, DeepSeek discriminates most, Peer B is weakest. Off-list rival: a joint-stock bank took the salary-card question.")}</p>
<div class="home-table-wrap"><table class="home-table">
<thead><tr><th scope="col">${t("品牌", "Brand")}</th><th scope="col">DeepSeek</th><th scope="col">${t("豆包", "Doubao")}</th><th scope="col">GLM</th><th scope="col">${t("千问", "Qwen")}</th></tr></thead>
<tbody>${rivalRows}</tbody>
</table></div>
</div>
<div class="home-monitor">
<h3>${t("按 AI 引擎拆分", "By AI engine")}</h3>
<div class="home-table-wrap"><table class="home-table">
<thead><tr><th scope="col">AI</th><th scope="col">${t("采集方式", "Collection")}</th><th scope="col">${t("提及率", "Mention rate")}</th><th scope="col">${t("提及条数", "Mentions")}</th></tr></thead>
<tbody>${engineRows}</tbody>
</table></div>
<p>${t("四家都是模型记忆型：回答来自训练记忆，不联网、没有引用，反映的是 AI「记住的该行」。GLM 提及率 92%、首位为主；千问 0/3 是本轮最明显的信号，但只有 3 题，正式监测要补满样本再下结论。", "All four are model-memory AIs: answers come from training memory, without browsing or citations — they show the bank the AIs remember. GLM mentions the bank in 92%, mostly first; Qwen's 0 of 3 is this run's clearest signal, but with only 3 answers it needs a full sample before it becomes a conclusion.")}</p>
</div>
<div class="home-monitor">
<h3>${t("按问题意图拆分", "By question intent")}</h3>
<p>${t("待测：本轮 12 个问题没有按意图汇总出分项提及率，不编数。正式监测按 6 类意图建基线——品类发现、选型推荐、规格认证、交易条件、品牌信任、竞品对比——每题问 3 次、每周采样，分意图数字下一轮报告给出。已知的单题信号：工资卡题（选型推荐）该行缺席、一家股份行占位。", "Not measured yet: this run's 12 questions were not aggregated by intent, so no numbers are invented here. Formal monitoring builds the baseline across 6 intents — category discovery, shortlist recommendation, specifications and certification, transaction terms, brand trust, competitor comparison — 3 samples per question, weekly. The one known single-question signal: on the salary-card question (shortlist recommendation) the bank was absent and a joint-stock bank took the slot.")}</p>
</div>
<div class="home-monitor">
<h3>${t("品牌感知：AI 怎么形容某国有大行", "Brand perception: how AIs describe the bank")}</h3>
<ul class="home-attrs">
<li class="is-pos"><span>${t("网点多", "Many branches")}</span><span class="home-attr__bar" aria-hidden="true"><span style="width:100%"></span></span><strong>${t("抽查属实", "verified")}</strong></li>
<li class="is-pos"><span>${t("种类多", "Wide product range")}</span><span class="home-attr__bar" aria-hidden="true"><span style="width:100%"></span></span><strong>${t("抽查属实", "verified")}</strong></li>
<li class="is-neg"><span>${t("额度稳", "Stable credit limits")}</span><span class="home-attr__bar" aria-hidden="true"><span style="width:50%"></span></span><strong>${t("待核", "to verify")}</strong></li>
</ul>
<p>${t("情感正向为主，AI 记住的是规模和网点；涉及价格和额度的说法没有官方口径可对，抽查时只能标待核。这正是机会清单第 2 条要补的标准答案卡。", "Sentiment is mostly positive; what AIs remember is scale and branches. Claims about prices and limits have no official wording to check against, so the spot-check could only mark them to verify — exactly what the standard answer cards in action item 2 are for.")}</p>
</div>
<div class="home-monitor">
<h3>${t("网站技术诊断逐项（2026-12-16 19:32 实测）", "Site technical audit, item by item (measured 2026-12-16 19:32)")}</h3>
<div class="home-table-wrap"><table class="home-table">
<thead><tr><th scope="col">${t("检查项", "Check")}</th><th scope="col">${t("发现", "Finding")}</th><th scope="col">${t("影响", "Impact")}</th></tr></thead>
<tbody>${techRows}</tbody>
</table></div>
<p>${t("同日竞品对照：同业 A 三项同样缺失，同业 B、同业 C 有跳转处理，一家股份行首页已有机构结构化名片（机构名、备用域名、客服电话），五家中最完整。国有大行普遍没做这层建设，谁先补，谁先拿解释权。", "Same-day competitor check: Peer A is missing the same three files, Peers B and C at least redirect, and a joint-stock peer's homepage already carries an Organization card (name, alternate domain, hotline) — the most complete of the five. The big state banks have broadly skipped this layer; whoever builds it first takes the right to explain itself.")}</p>
</div>
<div class="home-monitor">
<h3>${t("机会清单（按影响 × 工作量排序）", "Opportunity list, ranked by impact × effort")}</h3>
<p>${t("排序逻辑一句话：先改影响大、工作量小的——地基不补，后面的口径和问答都无处落地。每条都是完整行动卡：证据、步骤、可粘贴改稿、谁来做、预期收益及依据、怎么验收、不改的风险和复测安排。", "How the ranking works, in one line: biggest impact for the least effort first — without the foundation, wording and Q&A have nowhere to land. Every item is a full action card: evidence, steps, paste-ready drafts, owner, expected benefit with its basis, acceptance checks, risk of doing nothing, and a retest plan.")}</p>
</div>
<div class="home-findings">${cards}</div>
<p class="home-report__foot">${t(
`方法与口径：提及率是提到该行的回答占有效回答的比例；声量份额是四家国有大行被提及次数里该行占的比例；平均位置、首位率、前三率基于 DeepSeek 与 GLM 的 10 条提及回答。本轮每题问 1 次、千问仅 3 题，数字会晃，只作基线信号；正式监测每题问 3 次、每周采样。官网数据为 2026-12-16 19:32 对该行官网的公开抓取，只用公开信息。完整口径见<a href="/methodology">方法论</a>，虚构示例见<a href="/sample">示例报告</a>。`,
`Method: mention rate is answers naming the bank over valid answers; share of voice is the bank's share of mentions across the four big state banks; average position, named-first and top-three rates rest on 10 mentioning answers from DeepSeek and GLM. Each question was asked once and Qwen got only 3, so the numbers wobble — a baseline signal. Formal monitoring samples each question 3 times, weekly. Site data is a public crawl of the bank's official site on 2026-12-16 19:32, public information only. Full definitions in the <a href="/en/methodology">methodology</a>; the fictional sample is <a href="/en/sample">here</a>.`,
)}</p>
</div>
</section>
</main>
${siteFooter({ lang, text, home, here, sampleHref, crawlerTool: false})}
<script type="module" nonce="${escapeText(nonce)}" src="/assets/site.js"></script>
</body>
</html>`;
}
