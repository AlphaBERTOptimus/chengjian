// Shared real-case report: a major state-owned bank, measured data only.
// Single source for the homepage case section and /case/bank so numbers
// never drift. Sources: 12 questions x 4 domestic AIs (DeepSeek/Doubao/
// Qwen/Zhipu GLM) x 3 samples, API model-memory sampling 2026-12-17,
// 138 valid answers; official-site crawl 2026-12-16 19:32. Metrics this run cannot
// compute are labeled not measured with the reason; nothing is invented.
import { renderOpportunityCards } from "./opportunity-card.mjs";
import { barChart, donutChart, groupedBarChart, radarChart, trendChart } from "./charts.mjs";
import { renderMetricGlossary } from "./metric-glossary.mjs";

function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function opportunities(zh) {
const t = (a, b) => (zh? a: b);
return [
{
meta: t("最高优先级1 · 预计 1 天 · 补地基三件套", "Top priority 1 · about 1 day · lay the three foundation files"),
problem: t("爬虫规则文件、页面地图、AI 简介卡全是 404，AI 没有目录可读。", "The crawler-rules file, the page map and the AI summary card all return 404 — AIs have no directory to read."),
evidence: t("2026-12-16 19:32 实测：该行官网的 robots.txt、sitemap.xml、llms.txt 三个文件全部 404，首页结构化数据 0 个、canonical 0 个、hreflang 0 个，title 只有 10 个字。", "Measured 2026-12-16 19:32: robots.txt, sitemap.xml and llms.txt on the bank's official site all return 404; the homepage has zero structured data, zero canonical, zero hreflang, and a 10-character title."),
impact: t("品牌记忆强，但解释权不在自己手里：AI 回答该行问题时只能引用第三方内容。大样本下千问提及 19/36、豆包 16/30，明显低于 GLM 35/36。", "Brand memory is strong, but the bank does not hold the right to explain itself: AIs answering questions about the bank can only cite third-party content. Qwen at 19/36 and Doubao at 16/30 trail GLM at 35/36 in the large sample."),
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
text: t("User-agent: GPTBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Bytespider\nAllow: /\n\nSitemap: https://【官网域名】/sitemap.xml", "User-agent: GPTBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Bytespider\nAllow: /\n\nSitemap: https://[your-domain]/sitemap.xml"),
}],
effort: t("预计 1 天", "About 1 day"),
owner: t("网站同事来做，品牌同事确认简介卡口径", "Web team builds it; brand team confirms the card wording"),
benefit: t("AI 可达性从无到有：爬虫有目录可循，引用才可能落回官网。", "AI reachability goes from none to present: crawlers get a directory, so citations can land back on the official site."),
benefitWhy: t("联网补测实测：智谱 GLM 联网 + 通义千问联网，同 12 题 × 每题 3 次共 72 条回答、671 条引用，自有官网 0 条，同业 A/B/C 与股份行官网也都是 0 条——AI 联网时引的全是第三方站。地基补好后，联网型 AI 才有机会引用官网。", "Browsing run measured: Zhipu GLM search plus Qwen search, same 12 questions x 3 samples, 72 answers and 671 citations — zero from the bank's own site, and zero from Peers A/B/C or the joint-stock peer either. Every citation went to third-party sites. Laying the foundation is what gives browsing AIs a chance to cite the official site."),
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
retest: t("2 周后同口径复测：同一组 12 个问题、同一批 4 家 AI、每题 3 次，对比提及率 70.3% 基线和豆包、千问提及数。", "Retest in 2 weeks on the same basis: same 12 questions, same 4 AIs, 3 samples each, against the 70.3% baseline and the Doubao/Qwen counts."),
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
benefitWhy: t("大样本每题问 3 次已跑出基线；每周同口径采样后，变化是真涨还是波动才分得清。", "The large sample asked each question 3 times for a baseline; weekly sampling on the same basis separates real movement from noise."),
acceptance: zh? [
"基线报告产出：提及率、被替代率、机会问题逐题清单齐全。",
"工资卡题复测时该行进入回答，位置和说法记录在案。",
]: [
"Baseline report produced: mention rate, substitution rate and per-question opportunity list complete.",
"On retest, the bank appears in the salary-card answer, with position and wording recorded.",
],
risk: t("高频问题继续被竞品和论坛回答，客户入口持续流失。", "High-frequency questions keep being answered by competitors and forums, and the customer entry keeps leaking."),
retest: t("每周同口径采样，4 周看被替代率和机会问题清单的变化。", "Weekly sampling on the same basis; review substitution rate and the opportunity list after 4 weeks."),
},,
{
meta: t("优先级4 · 预计 2 周 · 引用源纠错与第三方口径治理", "Priority 4 · about 2 weeks · correct the cited sources"),
problem: t("联网引用 671 条全来自第三方，目录营销站和问答站定义着该行的价格与权益。", "All 671 browsing citations come from third parties; directory/marketing and Q&A sites define the bank's prices and benefits."),
evidence: t("联网补测：媒体/内容平台 290 条（43%）、目录/营销/其他 221 条（33%）、问答/经验站 160 条（24%），官网 0 条。被引前三：今日头条 65、百度知道 50、某理财资讯站 40；GLM 引目录营销站 204/360。", "Browsing run: media/content platforms 290 (43%), directory/marketing/other 221 (33%), Q&A/experience sites 160 (24%), official site 0. Top cited: a news-feed platform 65, a Q&A site 50, a wealth-info site 40; GLM cites directory/marketing sites 204/360."),
impact: t("AI 联网时读到的全是二手拼凑，旧费率、旧权益、营销话术被当成事实复述，官网说了不算。", "Browsing AIs read only second-hand assembly; stale fees, stale benefits and marketing copy get repeated as fact, and the official site does not get the final word."),
fix: t("逐个治理高频被引源：能纠错的纠错，能供稿的供官方口径，不能改的用官网标准答案对冲。", "Govern the most-cited sources one by one: correct what can be corrected, supply official wording where possible, and offset the rest with official answer pages."),
steps: zh? [
"导出被引域名 Top 20 清单，按引用条数排序，先处理前 10 个。",
"逐页核对费率、权益、限额说法与官方口径的差异，记录错误类型。",
"给可联系的站点发纠错邮件，附官方口径页链接和更新时间。",
"对问答站和内容平台，用官方账号发布标准答案，标题对齐用户原问题。",
"复测时对比被引构成，看目录营销站占比是否下降、官网是否开始被引。",
]: [
"Export the top-20 cited domains ranked by citation count; handle the top 10 first.",
"Check each page's fees, benefits and limits against official wording; log the error types.",
"Send correction emails to contactable sites with the official wording page and its update date.",
"On Q&A and content platforms, publish standard answers from the official account, titled as users ask.",
"On retest, compare the citation mix: directory/marketing share down, official site appearing.",
],
drafts: [{
label: t("纠错邮件模板", "Correction email template"),
text: zh
? "主题：贵站页面中关于我行【产品/费率】的说法已过期，附官方口径\n正文：贵站【页面链接】中【具体说法】与我行现行口径不符，现行口径为【需人工补充】，官方页面【链接】，更新时间【日期】。请协助更正，谢谢。"
: "Subject: Outdated wording about our [product/fees] on your page — official wording attached\nBody: The statement [quote] on [page link] no longer matches our current wording: [to be filled in]. Official page: [link], updated [date]. Please help correct it. Thank you.",
}],
effort: t("预计 2 周（首批 Top 10 源）", "About 2 weeks for the first top-10 sources"),
owner: t("品牌/公关同事对外联系，业务同事确认口径", "Brand/PR owns outreach; business confirms wording"),
benefit: t("高风险信源逐个收敛，AI 复述的说法先变对，官网被引才有机会从 0 破冰。", "High-risk sources converge one by one; what AIs repeat gets correct first, then official citations can break from zero."),
benefitWhy: t("依据是被引构成实测：目录营销加问答占 57%（381/671），这两类最容易过期和编造；先治理它们，事实准确率抽查才有改善空间。预期为估计，不是承诺。", "Basis is the measured mix: directory/marketing plus Q&A is 57% (381/671), the two tiers most prone to staleness and invention. Governing them first is what gives fact accuracy room to improve. An estimate, not a promise."),
acceptance: zh? [
"Top 10 被引源逐个有处理记录：已纠错/已供稿/无法联系。",
"复测引用构成里目录营销站占比下降，或官网引用从 0 出现。",
]: [
"Each top-10 source has a handling record: corrected, supplied, or unreachable.",
"Retest shows directory/marketing share falling, or official-site citations appearing from zero.",
],
risk: t("第三方继续定义该行，价格和权益说法越传越旧，投诉时官网无据可查。", "Third parties keep defining the bank; price and benefit claims age further, and complaints find no official record to check."),
retest: t("4 周后同口径联网复测：同 12 题 × GLM/千问联网 × 每题 3 次，对比 0/671 基线和信源构成。", "Browsing retest in 4 weeks on the same basis: 12 questions x GLM/Qwen search x 3 samples, against the 0/671 baseline and source mix."),
},
{
meta: t("优先级5 · 预计 2 周 · 交易条件与场景内容补强", "Priority 5 · about 2 weeks · transaction-terms and scenario content"),
problem: t("交易条件意图提及率最低（58.8%），房贷、信用卡、分期这些离成交最近的问题最容易缺席。", "Transaction-terms intent has the lowest mention rate (58.8%); mortgage, card and instalment questions — closest to a deal — are where the bank goes missing."),
evidence: t("分意图：交易条件 58.8%（20/34），逐题缺席房贷 8/11、信用卡值得办 7/11、分期 4/12；品类发现却有 86.1%。AI 知道这家银行，但一问价格条件就推荐别人。", "By intent: transaction terms 58.8% (20/34); absences mortgage 8/11, card worth it 7/11, instalments 4/12; category discovery is 86.1%. AIs know the bank, but ask about price and terms and they recommend rivals."),
impact: t("缺席的正是要办业务的人：问房贷划算、问分期便宜的客户被直接导向竞品，品牌记忆换不来成交。", "The absences hit people about to transact: customers asking about mortgage value or cheap instalments get routed to competitors; brand memory does not convert."),
fix: t("按场景补交易页：房贷、信用卡、分期、汇款各一页，价格条件写全、带更新时间。", "Add transaction pages by scenario — mortgage, cards, instalments, remittance — with full price terms and update dates."),
steps: zh? [
"先做房贷、信用卡、分期三页，对齐机会问题缺席最重的三道题。",
"每页写清：利率/年费/手续费、适用条件、办理入口、更新时间，文字加结构化标记。",
"页面标题对齐用户问法，如「房贷选哪家划算」类问题在页内有直接回答段。",
"链入页面地图和 AI 简介卡，渠道口径与官网同源。",
"复测逐题看缺席数变化，房贷题先从 8/11 往下打。",
]: [
"Start with mortgage, card and instalment pages, matching the three heaviest absence questions.",
"Each page states rates/fees, eligibility, application entry and update date, as text plus structured markup.",
"Page titles mirror how users ask, with a direct answer paragraph for questions like which mortgage is better value.",
"Link pages into the sitemap and AI summary card; channel wording from the same source.",
"Retest per question; drive mortgage absences down from 8/11 first.",
],
drafts: [{
label: t("交易页关键句模板", "Transaction-page key-sentence template"),
text: zh
? "【产品】现行【利率/年费/手续费】为【需人工补充】，适用于【需人工补充】，更新时间【日期】，以官网公布为准。办理入口：【链接】。"
: "[Product] current [rate/fee] is [to be filled in], applicable to [to be filled in], updated [date]; official notice prevails. Apply: [link].",
}],
effort: t("预计 2 周（首批三页）", "About 2 weeks for the first three pages"),
owner: t("业务同事定价格口径，网站同事上页", "Business owns price wording; web team publishes"),
benefit: t("交易条件意图从 58.8% 往品类发现的 86.1% 靠，缺席题逐题减少。", "Transaction-terms intent moves from 58.8% toward category discovery's 86.1%, absence by absence."),
benefitWhy: t("依据是意图差距实测：同一品牌品类发现 86.1%、交易条件 58.8%，差 27 个百分点，说明问题不在品牌认知而在价格条件内容缺失。预期为估计，不是承诺。", "Basis is the measured intent gap: same brand, 86.1% discovery vs 58.8% transaction terms — 27 points — so the problem is missing price-terms content, not brand awareness. An estimate, not a promise."),
acceptance: zh? [
"三页上线且带更新时间，价格口径与官方公布一致。",
"复测房贷/信用卡/分期三题缺席数下降，交易条件意图提及率上升。",
]: [
"Three pages live with update dates; price wording matches official notices.",
"Retest shows fewer absences on mortgage/card/instalment questions and a higher transaction-terms rate.",
],
risk: t("价格题继续缺席，成交入口持续被股份行和第三方站截走。", "Price questions keep going unanswered by the bank; the transaction entry keeps being intercepted by joint-stock rivals and third-party sites."),
retest: t("4 周后同口径复测：同组 12 题对比交易条件 58.8% 基线和逐题缺席数。", "Retest in 4 weeks on the same basis: same 12 questions against the 58.8% transaction-terms baseline and per-question absences."),
},

];
}

export function renderCaseReport(lang = "zh", { id = "" } = {}) {
const zh = lang !== "en";
const t = (a, b) => (zh ? a : b);
const kpis = [
[t("提及率（综合）", "Mention rate (overall)"), "70.3%", t("97/138 条有效回答", "97 of 138 valid answers"), ""],
[t("声量份额", "Share of voice"), "30.3%", t("同场品牌提及占比", "Share of all brand mentions"), ""],
[t("平均提及位置", "Avg. position"), "1.48", t("被提到时平均排第几", "Average rank when mentioned"), ""],
[t("首位提及率", "Named first"), "41.3%", t("57/138 首位", "57 of 138 named first"), ""],
[t("前三提及率", "In top three"), "69.6%", t("96/138 前三", "96 of 138 in top three"), ""],
[t("被替代率", "Substitution rate"), "10.9%", t("竞品出现、该行缺席", "Competitor present, bank absent"), ""],
[t("引用份额（自有）", "Citation share (own)"), "0%", t("联网补测 0/671 条引用", "0 of 671 citations in browsing run"), "down"],
[t("引用覆盖率（自有）", "Citation coverage (own)"), "0%", t("联网补测 0/72 条回答", "0 of 72 browsing answers"), "down"],
[t("情感倾向", "Sentiment"), t("正向为主", "Mostly positive"), t("网点多、额度稳", "Many branches, stable limits"), ""],
[t("事实准确率", "Fact accuracy"), "2/3*", t("抽查：网点多✓ 种类多✓ 额度稳待核", "Spot-check: branches ✓ range ✓ limits to verify"), ""],
];
const kpiRows = kpis.map(([name, value, note, dir]) => `<div class="home-kpi">
<span>${escapeText(name)}</span><strong>${escapeText(value)}</strong>
<small class="${dir? `is-${dir}`: ""}">${escapeText(note)}</small>
</div>`).join("");
const dimensions = [
[t("AI 可见度", "AI visibility"), 70, t("提及率综合 70.3%，房贷题 3/11、信用卡题 4/11 最弱", "70.3% overall mention rate; mortgage 3/11 and card 4/11 are weakest")],
[t("内容完整度", "Content completeness"), 45, t("产品口径与问答层缺失", "Product wording and Q&A layer missing")],
[t("技术可读性", "Technical readability"), 30, t("地基三样 404、结构化 0；一家股份行已有机构结构化", "Three foundation files 404, zero structured data; a joint-stock peer already has an Organization card")],
[t("信任信号", "Trust signals"), 80, t("品牌记忆强，GLM 首位", "Strong brand memory, named first on GLM")],
[t("转化路径", "Conversion path"), 55, t("工资卡题被一家股份行替代", "Substituted by a joint-stock bank on the salary-card question")],
];
const dimRows = dimensions.map(([name, score, gap]) => `<div class="home-dim">
<span class="home-dim__name">${escapeText(name)}</span>
<span class="home-dim__bar" aria-hidden="true"><span class="w-${score}"></span></span>
<strong>${score}</strong>
<small>${escapeText(gap)}</small>
</div>`).join("");
const rivals = [
[t("某国有大行", "The bank"), "70.3%", "97/138"],
[t("同业 A", "Peer A"), "59%", ""],
[t("同业 C", "Peer C"), "59%", ""],
[t("一家股份行", "A joint-stock bank"), "54%", ""],
[t("同业 B", "Peer B"), "43%", ""],
];
const rivalRows = rivals.map((r, i) => `<tr${i === 0? ' class="is-you"': ""}><th scope="row">${escapeText(r[0])}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
const engines = [
["DeepSeek (deepseek-flash)", t("模型记忆 · 无引用", "Model memory · no cites"), "75%", "27/36"],
[t("豆包", "Doubao") + " (doubao-seed-evolving)", t("模型记忆 · 无引用", "Model memory · no cites"), "53%", "16/30"],
[t("智谱 GLM", "Zhipu GLM") + " (glm-4-flash)", t("模型记忆 · 无引用", "Model memory · no cites"), "97%", "35/36"],
[t("通义千问", "Qwen") + " (qwen-plus)", t("模型记忆 · 无引用", "Model memory · no cites"), "53%", "19/36"],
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

const chartRow1 = `<div class="chart-row">
${donutChart([
{ label: t("某国有大行", "The bank"), value: 30.3 },
{ label: t("同业 A", "Peer A"), value: 20 },
{ label: t("同业 C", "Peer C"), value: 20 },
{ label: t("一家股份行", "Joint-stock bank"), value: 18 },
{ label: t("同业 B", "Peer B"), value: 12 },
], { title: t("声量份额（同场提及占比）", "Share of voice") })}
${donutChart([
{ label: t("正向", "Positive"), value: 55 },
{ label: t("中性", "Neutral"), value: 36 },
{ label: t("负向", "Negative"), value: 6 },
], { title: t("情感拆分（97 条提及摘录）", "Sentiment (97 excerpts)") })}
${radarChart(dimensions.map(([name, score]) => ({ label: name, value: score })), { title: t("五维评分雷达", "Five-dimension radar") })}
</div>`;
const chartRow2 = `<div class="chart-row">
${donutChart([
{ label: t("媒体/内容平台", "Media/content"), value: 290 },
{ label: t("目录/营销/其他", "Directory/marketing"), value: 221 },
{ label: t("问答/经验站", "Q&A/experience"), value: 160 },
], { title: t("引用信源权威分级（671 条，官网 0 条）", "Citation authority tiers (671, official 0)") })}
${trendChart([{ label: t("提及率", "Mention rate"), points: [
{ x: t("第1轮", "Round 1"), y: 74.5 }, { x: t("第2轮", "Round 2"), y: 65.2 }, { x: t("第3轮", "Round 3"), y: 71.1 },
] }], { title: t("三轮采样提及率趋势（波动约 9 个百分点）", "Mention rate by sampling round") })}
</div>
${barChart([
{ label: "GLM", value: 97, display: "97% · 35/36" },
{ label: "DeepSeek", value: 75, display: "75% · 27/36" },
{ label: t("豆包", "Doubao"), value: 53, display: "53% · 16/30" },
{ label: t("通义千问", "Qwen"), value: 53, display: "53% · 19/36" },
], { title: t("分引擎提及率", "Mention rate by engine") })}
${groupedBarChart([
{ label: t("推荐理由：该行 vs 头号股份行对手（摘录口径）", "Recommendation reasons: bank vs top joint-stock rival (excerpt basis)"), values: [
{ label: t("服务/网点", "Service/branches"), value: 30 },
{ label: t("境外/手机银行", "Overseas/mobile"), value: 22 },
{ label: t("费率/权益", "Fees/benefits"), value: 16 },
] },
], { title: t("推荐理由拆分", "Recommendation reasons") })}`;

return `<section${id ? ` id="${id}"` : ""} class="wrap section home-sample">
<p class="kicker">${t("真实案例", "Real case")}</p>
<h1>${t("一份报告，只回答三件事", "One report, three answers")}</h1>
<p>${t("AI 看得见你吗？说得对吗？客人最后订了吗？下面是某国有大行的真实诊断，案例主体与竞品均已匿名，数字全部实测，口径逐项标注；算不出的指标写明待测原因，不拿虚构数填。", "Can AIs see you? Do they get you right? Do customers end up booking? Below is a real diagnosis of a major state-owned bank. The bank and its competitors are anonymized; every number is measured, the method is labeled item by item, and metrics this run cannot compute say so instead of borrowing invented numbers.")}</p>
<div class="home-report">
<header class="home-report__top">
<div>
<p class="stamp">${t("实测", "Measured")}</p>
<h2>${t("某国有大行 · 网站诊断", "A major state-owned bank · site check")}</h2>
<p class="home-report__sub">${t("目标市场：中国 · 中文提问 · 本轮 12 个问题 × 4 家国内 AI（DeepSeek、豆包、通义千问、智谱 GLM）· API 模型记忆采样、非联网、每题问 3 次大样本 · 采样日期 2026-12-17 · 官网抓取 2026-12-16 19:32", "Target market: China · asked in Chinese · this run: 12 questions × 4 Chinese AIs (DeepSeek, Doubao, Qwen, Zhipu GLM) · API model-memory sampling, no browsing, 3 samples per question, large sample · sampled 2026-12-17 · site crawl 2026-12-16 19:32")}</p>
</div>
<div class="home-score" role="img" aria-label="${t("五维平均约 56 / 100", "Five-dimension average about 56 / 100")}"><p class="home-score__num"><span>56</span><small>/100</small></p></div>
</header>
<div class="home-kpis" aria-label="${t("核心指标", "Headline metrics")}">${kpiRows}</div>
<p><a href="#metric-glossary">${t("每个指标是什么意思：公式、怎么读、本案例数 ↓", "What each metric means: formula, how to read it, this case ↓")}</a></p>
<p>${t("引用份额和引用覆盖率都是 0%，这是联网补测的真实数：2026-12-17 用智谱 GLM 联网版和通义千问联网版同 12 题 × 每题 3 次采了 72 条回答（GLM 36 条、千问 36 条）、671 条引用（GLM 360 条、千问 311 条），自有官网被引 0 条（0/671）、引用自有官网的回答 0 条（0/72）；分引擎看 GLM 0/360、千问 0/311，同业 A/B/C 和股份行官网同样 0 条。联网口径与记忆采样分开不混算。事实准确率带星号：只抽查了 3 条说法，样本小，只作信号。", "Citation share and coverage are both 0%, measured in a browsing run: on 2026-12-17, Zhipu GLM search and Qwen search answered the same 12 questions x 3 samples — 72 answers (GLM 36, Qwen 36), 671 citations (GLM 360, Qwen 311), zero from the bank's own site (0/671) and zero answers citing it (0/72). By engine: GLM 0/360, Qwen 0/311. Peers A/B/C and the joint-stock peer also scored zero. Browsing basis is kept separate from memory sampling. Fact accuracy carries an asterisk: only 3 claims spot-checked.")}</p>
<div class="home-dims" aria-label="${t("五维评分", "Five-dimension scores")}">${dimRows}</div>
<p>${t("五维由实测推导，总分是五维平均约 56。技术可读性 30 分是短板：地基三样全 404。信任信号 80 分靠品牌记忆撑着——品牌够大，但解释权不在自己手里。", "The five dimensions are derived from the measurements; the headline is their average, about 56. Technical readability at 30 is the weak leg: all three foundation files return 404. Trust signals at 80 rest on brand memory — the brand is big, but it does not hold the right to explain itself.")}</p>
${chartRow1}
<div class="home-monitor">
<h3>${t("AI 提及实测 · 竞品全景", "What the AIs said · competitor landscape")}</h3>
<p>${t("同一组 12 个问题，四家国有大行同口径，竞品以同业 A/B/C 匿名标注，数据真实。该行综合提及率 70.3%（97/138 条有效回答），声量份额 30.3%，同场最高；同业 A 与同业 C 各 59%，一家股份行 54%，同业 B 43%。被替代率 10.9%。最弱的是房贷题 3/11、信用卡值得办题 4/11。", "The same 12 questions, four big state banks on one basis; competitors are anonymized as Peers A/B/C and the data are real. The bank's overall mention rate is 70.3% (97 of 138 valid answers) with 30.3% share of voice, the highest on the field; Peers A and C sit at 59%, a joint-stock bank at 54%, Peer B at 43%. Substitution rate is 10.9%. Weakest questions: mortgage 3/11 and whether the card is worth it 4/11.")}</p>
<p class="table-scroll-hint">${t("左右滑动看全表 →", "Swipe sideways for the full table →")}</p><div class="home-table-wrap"><table class="home-table">
<thead><tr><th scope="col">${t("品牌", "Brand")}</th><th scope="col">${t("综合提及率", "Overall mention rate")}</th><th scope="col">${t("提及条数", "Mentions")}</th></tr></thead>
<tbody>${rivalRows}</tbody>
</table></div>
</div>
<div class="home-monitor">
<h3>${t("按 AI 引擎拆分", "By AI engine")}</h3>
<p class="table-scroll-hint">${t("左右滑动看全表 →", "Swipe sideways for the full table →")}</p><div class="home-table-wrap"><table class="home-table">
<thead><tr><th scope="col">AI</th><th scope="col">${t("采集方式", "Collection")}</th><th scope="col">${t("提及率", "Mention rate")}</th><th scope="col">${t("提及条数", "Mentions")}</th></tr></thead>
<tbody>${engineRows}</tbody>
</table></div>
<p>${t("四家都是模型记忆型：回答来自训练记忆，不联网、没有引用，反映的是 AI「记住的该行」。GLM 提及率 97%（35/36）几乎全覆盖；DeepSeek 75%（27/36）；豆包 53%（16/30）与千问 53%（19/36）明显偏低，是补地基和口径后先看的两家。", "All four are model-memory AIs: answers come from training memory, without browsing or citations — they show the bank the AIs remember. GLM mentions the bank in 97% (35/36), near-total coverage; DeepSeek 75% (27/36); Doubao 53% (16/30) and Qwen 53% (19/36) trail clearly and are the two to watch after the foundation and wording fixes.")}</p>
</div>
<div class="home-monitor">
<h3>${t("按问题意图拆分", "By question intent")}</h3>
<p>${t("12 道题按 6 类意图归类（每题一类主意图），分项提及率基于 138 条有效回答：品类发现 86.1%（31/36，工资卡/留学汇款/小微贷款题）、选型推荐 69.6%（16/23，信用卡/手机银行题）、品牌信任 66.7%（22/33，大额存款/理财/网点服务题）、规格认证 66.7%（8/12，对公账户题）、交易条件 58.8%（20/34，房贷/分期/跨境汇款题）最低——一问价格和条件，该行就容易缺席。竞品对比类本轮 12 题里没有对比题，标待测，下一轮题库补。", "The 12 questions map to 6 intents (one primary intent each); rates rest on 138 valid answers: category discovery 86.1% (31/36), shortlist recommendation 69.6% (16/23), brand trust 66.7% (22/33), specifications 66.7% (8/12), transaction terms 58.8% (20/34) — lowest: ask about price and terms and the bank goes missing. No competitor-comparison question was in this set of 12, so that intent is marked not measured and will be added next run.")}</p>
<ul class="home-attrs">
<li class="is-pos"><span>${t("品类发现", "Category discovery")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-86"></span></span><strong>86.1% · 31/36</strong></li>
<li class="is-pos"><span>${t("选型推荐", "Shortlist")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-70"></span></span><strong>69.6% · 16/23</strong></li>
<li class="is-pos"><span>${t("品牌信任", "Brand trust")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-67"></span></span><strong>66.7% · 22/33</strong></li>
<li class="is-pos"><span>${t("规格认证", "Specifications")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-67"></span></span><strong>66.7% · 8/12</strong></li>
<li class="is-neg"><span>${t("交易条件", "Transaction terms")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-59"></span></span><strong>58.8% · 20/34</strong></li>
<li class="is-neg"><span>${t("竞品对比", "Competitor comparison")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-0"></span></span><strong>${t("待测 · 无对比题", "Not measured")}</strong></li>
</ul>
</div>
<div class="home-monitor">
<h3>${t("品牌感知：AI 怎么形容某国有大行", "Brand perception: how AIs describe the bank")}</h3>
<p>${t("情感拆分（词典法，对 97 条提及回答的摘录句判定）：正向 57%（55/97）、中性 37%（36/97）、负向 6%（6/97）。AI 记住的是规模和网点，负向主要来自费率、排队、服务体验类说法。", "Sentiment split (lexicon method on the excerpt sentences of 97 mentioning answers): positive 57% (55/97), neutral 37% (36/97), negative 6% (6/97). What AIs remember is scale and branches; negatives cluster on fees, queues and service experience.")}</p>
<ul class="home-attrs">
<li class="is-pos"><span>${t("正向", "Positive")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-57"></span></span><strong>57% · 55/97</strong></li>
<li><span>${t("中性", "Neutral")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-37"></span></span><strong>37% · 36/97</strong></li>
<li class="is-neg"><span>${t("负向", "Negative")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-6"></span></span><strong>6% · 6/97</strong></li>
</ul>
<p>${t("品牌属性词频（97 条提及回答摘录里出现的条数）：服务 29、网点覆盖 23、境外/跨境 21、手机银行/App 20、费率/利率 16、安全/国有背书 12、规模大 6、产品种类 5、额度 2、积分权益 2。推荐理由拆分同口径：AI 推荐该行时最常给的理由是服务与网点，其次境外与手机银行；额度、积分这类具体权益很少被说出来——官网没有标准答案卡，AI 就只会说大而空的理由。", "Brand attribute frequency (of 97 mentioning excerpts): service 29, branch coverage 23, overseas/cross-border 21, mobile banking/app 20, fees/rates 16, safety/state backing 12, scale 6, product range 5, credit limits 2, points/benefits 2. Recommendation reasons on the same basis: service and branches lead, then overseas and mobile banking; concrete benefits like limits and points are rarely voiced — without standard answer cards on the official site, AIs fall back on big, empty reasons.")}</p>
<ul class="home-attrs">
<li class="is-pos"><span>${t("服务", "Service")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-30"></span></span><strong>29/97</strong></li>
<li class="is-pos"><span>${t("网点覆盖", "Branches")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-24"></span></span><strong>23/97</strong></li>
<li class="is-pos"><span>${t("境外/跨境", "Overseas")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-22"></span></span><strong>21/97</strong></li>
<li class="is-pos"><span>${t("手机银行", "Mobile banking")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-21"></span></span><strong>20/97</strong></li>
<li><span>${t("费率/利率", "Fees/rates")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-16"></span></span><strong>16/97</strong></li>
<li><span>${t("安全/背书", "Safety/backing")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-12"></span></span><strong>12/97</strong></li>
</ul>
<p>${t("卖点传达（摘录口径，保守）：想让 AI 重复的 6 个卖点在 97 条提及摘录里的出现——网点多 14、安全稳健 8、境外消费优势 3、产品种类多 2、积分权益 2、额度高 1。卖点不是没人说，是说得太散、太少。涉及价格和额度的说法没有官方口径可对，事实抽查 2/3 对、1 条待核，正是机会清单第 2 条要补的标准答案卡。", "Selling-point delivery (excerpt basis, conservative): of 6 points the bank would want repeated, mentions in 97 excerpts — many branches 14, safety/stability 8, overseas spending 3, wide range 2, points/benefits 2, high limits 1. The points are not absent, just scattered and thin. Price and limit claims have no official wording to check against; the fact spot-check found 2 of 3 correct, 1 to verify — what action item 2's answer cards fix.")}</p>
</div>
<div class="home-monitor">
<h3>${t("机会问题逐题清单：哪道题在丢人", "Opportunity questions, one by one")}</h3>
<p>${t("138 条有效回答里该行缺席 41 条。逐题缺席数：房贷选哪家划算 8/11、信用卡值得办 7/11、理财稳健 5/12、信用卡分期便宜 4/12、对公账户 4/12、工资卡 3/12、大额存款安全 3/10、网点服务 3/11、跨境汇款 2/11、留学汇款 1/12、小微贷款 1/12、手机银行 0/12 全提及。价格题（房贷、分期）和权益题（信用卡）是重灾区，先补这三类的标准答案卡。", "The bank is absent in 41 of 138 valid answers. Absences by question: mortgage value 8/11, card worth it 7/11, steady wealth products 5/12, cheap card instalments 4/12, corporate account 4/12, salary card 3/12, large-deposit safety 3/10, branch service 3/11, cross-border remittance 2/11, study-abroad remittance 1/12, SME loans 1/12, mobile banking 0/12 (mentioned every time). Price questions (mortgage, instalments) and benefit questions (cards) are the disaster zone — answer cards for those three first.")}</p>
<p>${t("未知竞品发现（138 条回答正文里出现的名单外银行，匿名）：一家股份行出现 58 条（42%），是真正的头号对手；另一家股份行 26 条；其余股份行/城商行 13 条、8 条、8 条、8 条、7 条、7 条、6 条、5 条。监测名单只有同业 A/B/C 不够，这家股份行必须入列。", "Untracked competitors found in the 138 answer texts (anonymized): one joint-stock bank appears in 58 answers (42%) — the real number-one rival; another joint-stock bank in 26; other joint-stock and city banks in 13, 8, 8, 8, 7, 7, 6 and 5. A tracking list of Peers A/B/C is not enough; that joint-stock bank belongs on it.")}</p>
<p>${t("对比胜出率（同框时谁排前面，按回答正文首次出现顺序）：对同业 A 胜出 90%（72/80）、对同业 B 100%（60/60）、对同业 C 73%（54/74）、对那家股份行 68%（41/60）。国有大行同框基本稳赢，输主要输给股份行。", "Head-to-head win rate (who is named first when both appear, by first occurrence in the answer text): vs Peer A 90% (72/80), vs Peer B 100% (60/60), vs Peer C 73% (54/74), vs that joint-stock bank 68% (41/60). Against state peers the bank mostly wins; the losses are to the joint-stock rival.")}</p>
<p>${t("样本量与波动：138 条有效回答（12 题 × 4 家 AI × 每题 3 次，豆包 6 条未返回）。三轮提及率分别为 74.5%（35/47）、65.2%（30/46）、71.1%（32/45），轮间波动约 9 个百分点；同一题同一 AI 三次说法一致的占 67%（29/43 组）。单轮小样本别当结论，趋势要看同口径复测。", "Sample size and volatility: 138 valid answers (12 questions x 4 AIs x 3 samples; 6 Doubao answers missing). Mention rate by round: 74.5% (35/47), 65.2% (30/46), 71.1% (32/45) — about 9 points of round-to-round swing. Same question, same AI, same verdict across 3 samples in 67% of groups (29/43). Do not read a verdict into one small round; trends need same-basis retests.")}</p>
</div>
<div class="home-monitor">
<h3>${t("联网引用深挖：AI 联网时引谁", "Browsing citations: who gets cited")}</h3>
<p>${t("联网补测（2026-12-17，智谱 GLM 联网 + 通义千问联网，同 12 题 × 每题 3 次，72 条回答、671 条引用、111 个域名；GLM 36 条回答全部提及该行、360 条引用，千问 36 条回答提及 29 条、311 条引用）：自有官网 0 条，同业 A/B/C 与股份行官网也 0 条。信源权威分级（两引擎合计）：媒体/内容平台 290 条（43%）、目录/营销/其他站 221 条（33%）、问答/经验站 160 条（24%）、该行与同业官网 0 条。分引擎看口味完全不同：GLM 引目录营销站为主（204/360），千问引媒体和问答站为主（294/311）。被引域名前三：今日头条 65 条、百度知道 50 条、某理财资讯站 40 条。AI 联网回答银行问题，引的全是第三方拼凑内容，官方口径一条没有——这就是地基三件套和标准答案卡要解决的问题。", "Browsing run (2026-12-17, Zhipu GLM search + Qwen search, same 12 questions x 3 samples, 72 answers, 671 citations across 111 domains; GLM: all 36 answers mention the bank, 360 citations; Qwen: 29 of 36 mention it, 311 citations): zero from the bank's own site, zero from Peers A/B/C or the joint-stock peer. Source authority tiers (both engines): media/content platforms 290 (43%), directory/marketing/other 221 (33%), Q&A/experience sites 160 (24%), the bank and peer official sites 0. Engine tastes differ sharply: GLM mostly cites directory/marketing sites (204/360), Qwen mostly media and Q&A sites (294/311). Top cited domains: a news-feed platform 65, a Q&A site 50, a wealth-info site 40. When AIs browse to answer banking questions, every citation is third-party assembly and none is official wording — exactly what the foundation files and answer cards are meant to fix.")}</p>
${chartRow2}
<ul class="home-attrs">
<li><span>${t("媒体/内容平台", "Media/content platforms")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-43"></span></span><strong>290/671 · 43%</strong></li>
<li class="is-neg"><span>${t("目录/营销/其他站", "Directory/marketing/other")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-33"></span></span><strong>221/671 · 33%</strong></li>
<li><span>${t("问答/经验站", "Q&A/experience sites")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-24"></span></span><strong>160/671 · 24%</strong></li>
<li class="is-neg"><span>${t("该行与同业官网", "Bank and peer official sites")}</span><span class="home-attr__bar" aria-hidden="true"><span class="w-0"></span></span><strong>0/671 · 0%</strong></li>
</ul>
</div>
<div class="home-monitor">
<h3>${t("网站技术诊断逐项（2026-12-16 19:32 实测）", "Site technical audit, item by item (measured 2026-12-16 19:32)")}</h3>
<p class="table-scroll-hint">${t("左右滑动看全表 →", "Swipe sideways for the full table →")}</p><div class="home-table-wrap"><table class="home-table">
<thead><tr><th scope="col">${t("检查项", "Check")}</th><th scope="col">${t("发现", "Finding")}</th><th scope="col">${t("影响", "Impact")}</th></tr></thead>
<tbody>${techRows}</tbody>
</table></div>
<p>${t("同日竞品对照：同业 A 三项同样缺失，同业 B、同业 C 有跳转处理，一家股份行首页已有机构结构化名片（机构名、备用域名、客服电话），五家中最完整。国有大行普遍没做这层建设，谁先补，谁先拿解释权。", "Same-day competitor check: Peer A is missing the same three files, Peers B and C at least redirect, and a joint-stock peer's homepage already carries an Organization card (name, alternate domain, hotline) — the most complete of the five. The big state banks have broadly skipped this layer; whoever builds it first takes the right to explain itself.")}</p>
</div>

<div class="home-monitor">
<h3>${t("引用 Top 清单：被引最多的页面来自谁", "Top cited sources")}</h3>
<p>${t("671 条引用、111 个域名，逐条按域名计数（联网补测原始记录）：今日头条 65 条、百度知道 50 条、某理财资讯站 40 条、知乎专栏 38 条、知乎 29 条、好看视频 28 条、微信公众号 19 条、搜狐 16 条、某评价站 15 条、搜狐移动版 13 条、什么值得买 11 条。该行与同业官网全部 0 条。分引擎看：GLM 最爱引今日头条（45）和理财资讯站（39），千问最爱引知乎专栏（38）和好看视频（28）。这份清单就是引用源治理的作业表：前 10 个源处理完，AI 读到的口径先变对一半。", "671 citations across 111 domains, counted per domain from the browsing records: a news-feed platform 65, a Q&A site 50, a wealth-info site 40, a column platform 38, a Q&A community 29, a video platform 28, official-account posts 19, a portal 16, a review site 15, portal mobile 13, a deals community 11. The bank and peer official sites: all zero. By engine, GLM favours the news-feed platform (45) and wealth-info site (39); Qwen favours the column platform (38) and video platform (28). This list is the worklist for source governance: handle the top 10 and half of what AIs read gets corrected.")}</p>
</div>
<div class="home-monitor">
<h3>${t("高风险信源：谁在传播旧说法", "High-risk sources")}</h3>
<p>${t("高风险的定义：被引多、且内容容易过期或编造的源。本轮最危险的是目录/营销站 221 条（33%）加问答/经验站 160 条（24%），合计 381/671（57%）：这类页面写费率、权益、限额时没有更新机制，AI 联网抓到就当事实复述。事实抽查 3 条里「额度稳」无法核实，正是这类源的典型产物。处理顺序见机会清单优先级 4：Top 源逐个核对、纠错邮件附官方口径、问答站用官方账号发标准答案。纠错前先有官网标准答案卡（优先级 2），否则纠了也没处可引。", "High-risk means cited often and prone to staleness or invention. This run: directory/marketing sites 221 (33%) plus Q&A/experience sites 160 (24%) — 381 of 671 (57%). These pages state fees, benefits and limits with no update mechanism; browsing AIs repeat them as fact. The unverifiable 'stable limits' claim in the fact spot-check is their typical product. Handling order is opportunity priority 4: check top sources one by one, correction emails with official wording, standard answers from the official account on Q&A sites. Answer cards (priority 2) come first — without them there is nothing official to cite.")}</p>
</div>
<div class="home-monitor">
<h3>${t("情感分引擎与属性正负拆分", "Sentiment by engine; attribute polarity")}</h3>
<p>${t("情感总体正 57%、中 37%、负 6%（97 条提及摘录，词典法）。分引擎的情感拆分本轮摘录未逐条标注引擎，标待测：正式监测每条回答带引擎标签，情感按引擎出表，避免拿总体数冒充分引擎结论。属性正负拆分（摘录口径）：正向属性以服务 29、网点 23、境外 21、手机银行 20、安全背书 12 为主；负向说法集中在费率/利率 16 条相关语境和排队、服务体验类抱怨。也就是说 AI 夸的是规模和覆盖，挑的是价格和体验——和交易条件意图最弱是同一个问题。", "Overall sentiment: positive 57%, neutral 37%, negative 6% (97 mentioning excerpts, lexicon method). Sentiment by engine is marked not measured this run: excerpts were not tagged per engine, and formal monitoring tags every answer so sentiment reports per engine instead of passing off the total. Attribute polarity (excerpt basis): positives are service 29, branches 23, overseas 21, mobile banking 20, safety/backing 12; negatives cluster around fees/rates (16 mentions in that context), queues and service experience. AIs praise scale and coverage and pick at price and experience — the same problem as the weakest transaction-terms intent.")}</p>
</div>
<div class="home-monitor">
<h3>${t("AI 引荐流量归因（待测）", "AI referral attribution (not measured)")}</h3>
<p>${t("这一段正式报告里回答「AI 推荐之后，客人真的来了吗」：在官网装采集后，按来源域名识别 ChatGPT、Perplexity、豆包、千问等 AI 引荐访问，报引荐量、占比、来源条形和日趋势，AI 爬虫抓取单独计数不算访客。本案例是公开诊断、没有在该行官网装采集，所以标待测，不编数。正式监测开通后第一周出基线；注意部分 AI 会剥离来源标记，数字是下限不是全量。", "In a formal report this section answers whether customers actually arrived after AI recommendations: with collection installed on the official site, AI-referred visits are identified by referrer domain, reported as volume, share, source bars and daily trend, with AI crawler fetches counted separately. This case is a public diagnosis with no collection on the bank's site, so it is marked not measured — no invented numbers. Formal monitoring produces a baseline in week one; some AIs strip referrer markers, so figures are a floor, not the total.")}</p>
</div>
<div class="home-monitor">
<h3>${t("环比变化（待测）", "Period-over-period change (not measured)")}</h3>
<p>${t("环比要两期同口径数据：本轮是基线（提及率 70.3%、声量 30.3%、平均位置 1.48、首位率 41.3%、引用 0/671），还没有上一期可比，所以标待测。三轮采样 74.5%/65.2%/71.1% 是同轮波动、不是环比，不能冒充趋势。正式监测每周同口径采样后，这里出近 7 天对前 7 天的提及率、声量、位置、首位率箭头变化。", "Period change needs two same-basis periods. This run is the baseline (mention 70.3%, voice 30.3%, position 1.48, named-first 41.3%, citations 0/671) with no prior period, so it is marked not measured. The three rounds at 74.5%/65.2%/71.1% are within-run volatility, not period change, and must not pose as a trend. With weekly same-basis monitoring, this section reports last-7-days vs prior-7-days arrows for mention, voice, position and named-first.")}</p>
</div>
<details class="home-monitor">
<summary><strong>${t("展开深挖：口径、样本与原始记录", "Deep dive: method, sample and raw records")}</strong></summary>
<p>${t("记忆采样：12 题 × 4 家国内 AI × 每题 3 次，138 条有效回答（豆包 6 条未返回），2026-12-17，API 模型记忆、非联网。联网补测：同 12 题 × GLM 联网/千问联网 × 每题 3 次，72 条回答、671 条引用、111 个域名，原始记录逐条保存。官网抓取：2026-12-16 19:32 公开信息。情感与属性为词典法对提及摘录判定，口径保守；事实准确率只抽查 3 条。算不出的指标（情感分引擎、AI 引荐、环比、竞品对比意图）逐项标待测并写明原因。", "Memory sampling: 12 questions x 4 Chinese AIs x 3 samples, 138 valid answers (6 Doubao missing), 2026-12-17, API model memory, no browsing. Browsing run: same 12 questions x GLM/Qwen search x 3 samples, 72 answers, 671 citations, 111 domains, raw records kept per answer. Site crawl: public information, 2026-12-16 19:32. Sentiment and attributes use a lexicon method on mentioning excerpts, conservatively; fact accuracy spot-checked 3 claims. Metrics that cannot be computed (sentiment by engine, AI referrals, period change, comparison intent) are each marked not measured with the reason.")}</p>
</details>
${renderMetricGlossary(lang)}
<div class="home-monitor">
<h3>${t("机会清单（按影响 × 工作量排序）", "Opportunity list, ranked by impact × effort")}</h3>
<p>${t("排序逻辑一句话：先改影响大、工作量小的——地基不补，后面的口径和问答都无处落地。每条都是完整行动卡：证据、步骤、可粘贴改稿、谁来做、预期收益及依据、怎么验收、不改的风险和复测安排。", "How the ranking works, in one line: biggest impact for the least effort first — without the foundation, wording and Q&A have nowhere to land. Every item is a full action card: evidence, steps, paste-ready drafts, owner, expected benefit with its basis, acceptance checks, risk of doing nothing, and a retest plan.")}</p>
</div>
<div class="home-findings">${cards}</div>
<p class="home-report__foot">${t(
`方法与口径：提及率是提到该行的回答占有效回答的比例；声量份额是同场品牌被提及次数里该行占的比例；平均位置 1.48、首位率 41.3%（57/138）、前三率 69.6%（96/138）、被替代率 10.9% 均基于 138 条有效回答。大样本口径：12 题 × 4 家国内 AI × 每题 3 次，2026-12-17。官网数据为 2026-12-16 19:32 对该行官网的公开抓取，只用公开信息。完整口径见<a href="/methodology">方法论</a>。`,
`Method: mention rate is answers naming the bank over valid answers; share of voice is the bank's share of all brand mentions on the field; average position 1.48, named-first 41.3% (57/138), top-three 69.6% (96/138) and substitution 10.9% all rest on 138 valid answers. Large-sample basis: 12 questions x 4 Chinese AIs x 3 samples each, 2026-12-17. Site data is a public crawl of the bank's official site on 2026-12-16 19:32, public information only. Full definitions in the <a href="/en/methodology">methodology</a>.`,
)}</p>
</div>
</section>`;
}
