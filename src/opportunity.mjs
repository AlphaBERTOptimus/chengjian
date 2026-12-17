// Opportunity action cards for real monitoring reports:
// problem / evidence (+source) / impact / numbered steps / paste-ready
// drafts / effort+owner / expected benefit with its basis / acceptance
// checks / risk of doing nothing / retest plan. Real cards only use
// numbers from the summary; facts we do not know are marked 需人工补充
// (needs a human to fill in), never invented.

export function priorityLabel(rank, zh) {
return zh
? (rank <= 3? `最高优先级${rank}`: `优先级${rank}`)
: (rank <= 3? `Top priority ${rank}`: `Priority ${rank}`);
}

function factValue(factCard, key, zh, label) {
const card = factCard || {};
if (key === "certifications") return (card.certifications || []).length? card.certifications.join(", "): (zh? `\u3010需人工补充\uff1a${label}\u3011`: `[needs a human to fill in: ${label}]`);
if (key === "exportMarkets") return (card.exportMarkets || []).length? card.exportMarkets.join(zh? "、": ", "): (zh? `\u3010需人工补充\uff1a${label}\u3011`: `[needs a human to fill in: ${label}]`);
const value = card[key];
return value!= null && value!== ""? String(value): (zh? `\u3010需人工补充\uff1a${label}\u3011`: `[needs a human to fill in: ${label}]`);
}

// Real-report cards. rank is 1-based across the whole list.
export function gapOpportunity({ zh, project, summary, gap, rank}) {
const brand = project.brand || (zh? "你的品牌": "your brand");
const domain = String(project.domain || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
const page = domain? `https://${domain}/`: "";
const total = summary?.asked || 0;
const share = total? Math.round((gap.asked / total) * 100): null;
const card = project.factCard || {};
const certs = factValue(card, "certifications", zh, zh? "认证": "certifications");
const moq = factValue(card, "moq", zh, zh? "最小起订量": "MOQ");
const city = factValue(card, "factoryCity", zh, zh? "工厂城市": "factory city");
const lead = factValue(card, "leadTimeDays", zh, zh? "交期天数": "lead time in days");
return {
kind: "gap",
meta: zh
? `${priorityLabel(rank, true)} · 预计半天 · 这题你缺席 ${gap.asked}/${gap.asked} 条`
: `${priorityLabel(rank, false)} · about half a day · absent in ${gap.asked}/${gap.asked} answers to this question`,
problem: zh
? `问「${gap.prompt}」时，${gap.rivals.join("、")}出现了，${brand}没有。`
: `For “${gap.prompt}”, ${gap.rivals.join(", ")} showed up and ${brand} did not.`,
evidence: zh
? `这题共采样 ${gap.asked} 条回答，竞品出现 ${gap.rivalAnswers} 条，你出现 0 条。${total? `本轮共 ${total} 条回答，这题占约 ${share}%。`: ""}`
: `This question was sampled ${gap.asked} times; competitors appeared in ${gap.rivalAnswers} answers and you in 0.${total? ` It is about ${share}% of this run's ${total} answers.`: ""}`,
evidenceSource: { label: zh? "证据来源：上方「被替代率与机会问题」逐题表 + 原始答案": "Source: the opportunity-question table above + raw answers", href: "#opportunity-questions"},
impact: zh
? `买家这样问时先看见${gap.rivals.join("、")}，询盘会落到别人那里。这类问题竞品出现、你缺席，是被替代率的直接来源。`
: `Buyers asking this see ${gap.rivals.join(", ")} first, so the inquiry goes elsewhere. Questions like this are the direct source of the substitution rate.`,
fix: zh
? `在${page || "对应的页面"}用买家的原话写清产品、城市和怎么买。`
: `On ${page || "the matching page"}, use the buyer's own words for the product, the city, and how to buy.`,
steps: zh? [
`找一个最对题的页面（产品页或介绍页），标题或第一段就用买家原话回答「${gap.prompt}」。`,
"把认证、最小起订量、交期、工厂城市写成页面正文文字，不要只放在图片或 PDF 里；数字以事实卡为准，没填的先补事实卡。",
"页面底部加一条问答：问题用买家原话，答案一句话给全关键数字。",
"同步把同一份资料提交到报告引用清单里被引最多的行业目录，字段和官网一致。",
"改完检查页面静态文本能搜到品牌名和关键数字，再等下一轮监测复测。",
]: [
`Pick the page that best matches this question (product or about page) and answer “${gap.prompt}” in the buyer's own words in the heading or first paragraph.`,
"State certification, MOQ, lead time, and factory city as page body text, not only in images or PDFs; take the numbers from the fact card, and fill the card in first if they are missing.",
"Add one Q&A at the foot of the page: the buyer's question verbatim, answered in one sentence with the key numbers.",
"Submit the same profile to the most-cited trade directories in the report's citation list, matching the site fields.",
"After editing, check the brand name and key numbers are searchable in the static text, then wait for the next monitoring run.",
],
drafts: [{
label: zh? "页面首段模板（方括号处需人工核对后再发布）": "Page opening template (check the bracketed parts before publishing)",
text: zh
? `${brand}位于${city}，提供\u3010需人工补充\uff1a主营产品\u3011。认证：${certs}。最小起订量：${moq}。交期：${lead} 天。针对「${gap.prompt}」，我们的答复是：\u3010需人工补充\uff1a一句话答复，只写能负责的事实\u3011。`
: `${brand} is based in ${city} and supplies [needs a human to fill in: main products]. Certifications: ${certs}. MOQ: ${moq}. Lead time: ${lead} days. On “${gap.prompt}”, our answer: [needs a human to fill in: one-sentence answer, only facts you can stand behind].`,
}],
effort: zh? "预计半天": "About half a day",
owner: zh? "老板确认数字，网站同事改页面，运营提交目录": "Owner confirms the numbers; web colleague edits the page; operations submits directory listings",
benefit: zh
? `预期这题从缺席 ${gap.asked}/${gap.asked} 条变为开始被提到`
: `Expected: move from absent in ${gap.asked}/${gap.asked} answers to being mentioned`,
benefitWhy: zh
? `依据：竞品在这题出现 ${gap.rivalAnswers}/${gap.asked} 条，说明 AI 愿意回答这类问题并引用写清了的页面；你缺席是因为页面没用买家原话回答。具体能提到多少条要复测才知道，不预先承诺。`
: `Basis: competitors appear in ${gap.rivalAnswers}/${gap.asked} answers, so AIs do answer this question and cite pages that state the facts; you are absent because no page answers it in the buyer's words. How far mentions rise is for the retest to show — no number is promised in advance.`,
acceptance: zh? [
"对题页面的静态文本里能搜到品牌名、认证、起订量、交期。",
"页面数字与品牌事实卡一致，方括号占位全部替换成真实事实。",
`下一轮监测里这题不再是 0 提及（基线 0/${gap.asked}）。`,
]: [
"Brand name, certification, MOQ, and lead time are searchable in the matching page's static text.",
"Page numbers match the fact card, with every bracketed placeholder replaced by a real fact.",
`The next monitoring run mentions you on this question (baseline 0/${gap.asked}).`,
],
risk: zh
? "不改的话，买家每次这样问都只看到竞品，这题的询盘持续流失。"
: "Left unchanged, buyers asking this keep seeing only competitors, and its inquiries keep leaking away.",
retest: zh
? `改完后下一轮监测按同口径复测这题（每家 AI 采样 3 次），和基线 0/${gap.asked} 对比；联网型 AI 先看引用，模型记忆型多等几周。`
: `The next monitoring run retests this question the same way (3 samples per AI) against the 0/${gap.asked} baseline; check browsing-AI citations first and give model-memory AIs a few more weeks.`,
};
}

export function worryOpportunity({ zh, project, summary, sentence, rank}) {
const brand = project.brand || (zh? "你的品牌": "your brand");
const negative = summary?.sentiment?.negative?? null;
return {
kind: "worry",
meta: zh
? `${priorityLabel(rank, true)} · 预计 2 小时 · 先核实再回应`
: `${priorityLabel(rank, false)} · about 2 hours · verify before responding`,
problem: zh
? `有一句提到品牌的话是在挑毛病：${sentence}`
: `A sentence that names the brand complains: ${sentence}`,
evidence: zh
? `这句出自本轮采样回答的判定句（原文见原始答案）。${negative!= null? `本轮提到你的回答里，负面判定共 ${negative} 条。`: ""}`
: `This is the judged sentence from a sampled answer this run (full text in the raw answers).${negative!= null? ` ${negative} mentioning answers were judged negative this run.`: ""}`,
evidenceSource: { label: zh? "证据来源：原始答案判定句 + 上方情感分布": "Source: judged sentences in the raw answers + sentiment split above", href: "#raw-answers"},
impact: zh
? "买家会拿这句话决定要不要继续问。负面说法如果来自过时页面或误述，不澄清就会被 AI 反复引用。"
: "A buyer can use that sentence to decide not to ask. If it comes from a stale page or a misstatement and is never corrected, AIs keep repeating it.",
fix: zh
? "在页面上把这件事讲清楚，比如交期、起订量、认证或售后，别等买家自己猜。"
: "Explain that point on the page, such as lead time, minimum order, certification, or after-sales support.",
steps: zh? [
"先核实这句话说的是不是事实：属实就先改业务或写清边界，不属实就找来源页面。",
"在最相关的页面（产品页/介绍页/问答区）把这件事写清：现状、数字、日期，用大白话。",
"把正确说法同步进品牌事实卡，报告下一轮会按事实卡核对。",
"如果负面说法来自第三方被引页面，联系对方更正，附官网说明链接（见高风险信源清单）。",
"改完等下一轮监测，看这句负面说法还出不出现。",
]: [
"First verify whether the statement is true: if it is, fix the operation or state the boundary plainly; if not, find the source page.",
"Explain the point on the most relevant page (product, about, or Q&A): current state, numbers, and date, in plain words.",
"Sync the correct statement into the brand fact card so the next run checks against it.",
"If the negative statement comes from a cited third-party page, ask for a correction with a link to your explanation (see risky sources).",
"After editing, wait for the next monitoring run and check whether the sentence still appears.",
],
drafts: [{
label: zh? "页面说明模板（方括号处需人工核对后再发布）": "Page explanation template (check the bracketed parts before publishing)",
text: zh
? `关于\u3010需人工补充\uff1a被挑毛病的事\u3011：${brand}目前的做法是\u3010需人工补充\uff1a现状和数字\u3011，自\u3010需人工补充\uff1a日期\u3011起执行。如与旧页面说法不一致，以本页为准。`
: `On [needs a human to fill in: the criticized point]: ${brand}'s current practice is [needs a human to fill in: current state and numbers], in effect since [needs a human to fill in: date]. Where older pages say otherwise, this page governs.`,
}],
effort: zh? "预计 2 小时（核实和写说明；业务整改另算）": "About 2 hours (verify and write the explanation; operational fixes are extra)",
owner: zh? "老板核实事实，运营写说明并联系信源，网站同事上页": "Owner verifies the facts; operations writes the explanation and contacts sources; web colleague publishes it",
benefit: zh? "预期这句负面说法在复测中减少或消失": "Expected: this negative sentence fades or disappears on retest",
benefitWhy: zh
? "依据：AI 的负面说法多来自可读到的页面；官网给出带日期的明确说明、源头页面更正后，联网型 AI 有正确版本可引用。属实的问题光靠文字解决不了，需业务先改，报告不承诺情感分数。"
: "Basis: negative AI statements usually come from readable pages; a dated, explicit explanation on your site plus corrected sources gives browsing AIs the right version to cite. If the criticism is true, words alone will not fix it — the operation has to change first, and no sentiment score is promised.",
acceptance: zh? [
"页面上有一段带日期的说明，静态文本可搜到。",
"事实卡与页面说法一致。",
"下一轮监测里这句负面判定不再出现，或负面条数较基线下降。",
]: [
"A dated explanation is on the page and searchable in the static text.",
"The fact card matches the page statement.",
"The next run no longer produces this negative sentence, or negative count falls versus baseline.",
],
risk: zh
? "不改的话，这句话会被 AI 当作对你的定性，买家还没询盘就先被劝退。"
: "Left unchanged, the sentence becomes the AI's standing verdict on you, turning buyers away before they inquire.",
retest: zh
? "改完后下一轮监测按同口径复测，看判定句和负面条数与本轮基线对比；源头页面更正后 2 周再查一次引用。"
: "The next monitoring run retests the same way, comparing judged sentences and negative count with this baseline; recheck citations 2 weeks after source pages are corrected.",
};
}

export function misstatementOpportunity({ zh, project, summary, rank}) {
const items = summary?.factCheck?.misstatements || [];
if (!items.length) return null;
const checked = summary.factCheck.checked;
const accuracy = summary.factCheck.accuracy;
return {
kind: "misstatement",
meta: zh
? `${priorityLabel(rank, true)} · 预计 2 小时 · 误述 ${items.length} 条`
: `${priorityLabel(rank, false)} · about 2 hours · ${items.length} misstatements`,
problem: zh
? `AI 把你们说错了 ${items.length} 处：${items.slice(0, 3).map((item) => `说「${item.stated}」，事实卡为「${item.correct}」`).join("；")}。`
: `AIs state ${items.length} facts about you wrongly: ${items.slice(0, 3).map((item) => `said “${item.stated}”, fact card says “${item.correct}”`).join("; ")}.`,
evidence: zh
? `按品牌事实卡核对了 ${checked} 条可核对说法，事实准确率 ${accuracy?? "—"}%，误述 ${items.length} 条，逐条原句见上方事实准确率区块。`
: `${checked} checkable claims were verified against the fact card; fact accuracy is ${accuracy?? "—"}% with ${items.length} misstatements, each quoted in the fact-accuracy section above.`,
evidenceSource: { label: zh? "证据来源：上方「事实准确率」误述清单 + 高风险信源": "Source: the misstatement list under fact accuracy + risky sources above", href: "#fact-accuracy"},
impact: zh
? "买家按错误信息询盘，谈到一半发现对不上，信任直接打折；涉及认证的误述还可能引发合规纠纷。"
: "Buyers inquire on wrong facts and trust drops mid-negotiation; certification misstatements can become compliance disputes.",
fix: zh
? "在 About 页发布可核对的事实清单，并给传播误述的被引页面发更正。"
: "Publish a checkable fact list on the About page and send corrections to the cited pages spreading the errors.",
steps: zh? [
"老板逐条确认误述对应的真实事实，事实卡有错先改事实卡。",
"About 页加「公司事实」一节，把认证、起订量、成立年份、工厂城市、交期写成清单（模板在下面）。",
"按高风险信源清单逐个联系被引页面更正，附官网事实清单链接。",
"记录更正发出日期，2 周后查对方改没改，没改再催一次。",
"下一轮监测逐条核对误述是否还出现。",
]: [
"The owner confirms the true fact behind each misstatement; fix the fact card first if the card is wrong.",
"Add a “Company facts” section to the About page listing certification, MOQ, founding year, factory city, and lead time (template below).",
"Contact each cited page in the risky-sources list for a correction, linking to the fact list.",
"Log correction dates; check in 2 weeks and chase pages that have not updated.",
"Next monitoring run, recheck each misstatement one by one.",
],
drafts: [{
label: zh? "About 页事实清单模板（按事实卡填，方括号处需人工核对）": "About-page fact list template (from the fact card; check bracketed parts)",
text: zh
? `公司事实\n成立年份：${factValue(project.factCard, "foundedYear", true, "成立年份")} · 工厂城市：${factValue(project.factCard, "factoryCity", true, "工厂城市")}\n认证：${factValue(project.factCard, "certifications", true, "认证")}\n最小起订量：${factValue(project.factCard, "moq", true, "最小起订量")} · 交期：${factValue(project.factCard, "leadTimeDays", true, "交期天数")} 天\n出口市场：${factValue(project.factCard, "exportMarkets", true, "出口市场")}`
: `Company facts\nFounded: ${factValue(project.factCard, "foundedYear", false, "founding year")} · Factory city: ${factValue(project.factCard, "factoryCity", false, "factory city")}\nCertifications: ${factValue(project.factCard, "certifications", false, "certifications")}\nMOQ: ${factValue(project.factCard, "moq", false, "MOQ")} · Lead time: ${factValue(project.factCard, "leadTimeDays", false, "lead time in days")} days\nExport markets: ${factValue(project.factCard, "exportMarkets", false, "export markets")}`,
}],
effort: zh? "预计 2 小时（等对方更正另算）": "About 2 hours (waiting for third parties is extra)",
owner: zh? "老板确认事实，运营发更正，网站同事上事实清单": "Owner confirms facts; operations sends corrections; web colleague publishes the fact list",
benefit: zh? `预期事实准确率从 ${accuracy?? "—"}% 上升，误述条数下降`: `Expected: fact accuracy rises from ${accuracy?? "—"}% and misstatements fall`,
benefitWhy: zh
? "依据：误述来自可读到的源头页面和官网没写清；源头更正加官网清单后，联网型 AI 有正确版本可引用。模型记忆型更新慢，不保证一轮清零。"
: "Basis: misstatements come from readable source pages and a silent site; corrected sources plus an on-site list give browsing AIs the right version to cite. Model-memory AIs update slowly, so zero in one cycle is not promised.",
acceptance: zh? [
"About 页静态文本里有事实清单五项，与事实卡一致。",
"高风险信源逐个已联系更正并留档。",
"复测误述条数较本轮下降，事实准确率上升。",
]: [
"The five fact-list items are in the About page's static text and match the fact card.",
"Every risky source has been contacted for correction, with a record kept.",
"Retest shows fewer misstatements and higher fact accuracy than this run.",
],
risk: zh
? "不改的话，AI 继续替你承诺不存在的资质和条件，询盘越聊越对不上。"
: "Left unchanged, AIs keep promising credentials and terms you do not offer, and inquiries unravel mid-negotiation.",
retest: zh
? "更正发出 2 周后复测同一组问题逐条核对，4–8 周再看模型记忆型 AI 是否跟上。"
: "Retest the same questions 2 weeks after corrections are sent, claim by claim; check model-memory AIs again at 4–8 weeks.",
};
}

// All opportunity cards for a real project, ranked: misstatements first
// (trust/compliance), then competitor-win gaps by absence, then negative
// sentences. Quota slicing happens in buildAdvice.
export function opportunityCards(project, summary) {
const zh = project.language!== "en";
const cards = [];
const mis = misstatementOpportunity({ zh, project, summary, rank: 1});
if (mis) cards.push(mis);
for (const gap of summary?.gaps || []) {
cards.push(gapOpportunity({ zh, project, summary, gap, rank: cards.length + 1}));
}
for (const sentence of summary?.worry || []) {
cards.push(worryOpportunity({ zh, project, summary, sentence, rank: cards.length + 1}));
}
return cards;
}
