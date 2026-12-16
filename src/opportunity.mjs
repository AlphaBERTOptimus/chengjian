// Opportunity action cards: the sample report's five cards and the
// auto-generated cards for real monitoring reports share one shape:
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

const SAMPLE_ZH = [
{
meta: "最高优先级1 · 预计半天 · 预期下单前问题提及率 20%→35%+",
problem: "产品页没写认证和最小起订量。",
evidence: "查了 6 个产品页，CE、RoHS、最小起订量三个字段出现 0 次；规格表只有功率和色温。下单前 4 个问题共 60 条回答（4 题 × 5 家 AI × 每题 3 次），远帆只被提到 12 条，提及率 20%。",
evidenceSource: { label: "证据来源：6 个产品页抓取 + 上方「按问题意图拆分」「卖点传达率」", href: "#sample-funnel"},
impact: "海外买家比的是认证和起订量。4 个下单前问题远帆提及率只有 20%，不到整体 41% 的一半；「有 CE 认证的 LED 面板灯厂家」缺席 13/15 条、「500 件起订的灯具工厂」缺席 11/15 条。AI 推荐海岬的理由里认证占 38%，推荐远帆只占 6%——离询盘最近的问题，询盘会去海岬照明、北礁照明。",
fix: "在产品页写上你们有的认证，以及最小起订量。改稿可以直接粘贴：",
steps: [
"老板先核对：手上到底有哪些认证（CE、RoHS 证书是否在有效期）、最小起订量、样品政策、交期，数字定下来再上页。",
"6 个产品页的规格表各加三行：认证、最小起订量、交期，不要只写在图片或 PDF 里。",
"每个产品页第一段换成下面的改后句式：品名 + 规格 + 认证 + 起订量 + 交期，一句话说全。",
"产品页底部加 3 条问答：起订量多少、能不能打样、交期多久，用买家提问的原话做问题。",
"同步更新品牌事实卡和目录资料（见第 5 条），三处数字必须一致。",
],
drafts: [
{ label: "改前", before: "LED panel light, 40W, 4000K. Welcome to inquire.", text: "LED panel light, 40W, 4000K. CE and RoHS certified. MOQ 500 pcs per model; sample orders accepted. Lead time 15–20 days after deposit."},
{ label: "规格表加这三行（每个产品页）", text: "Certification: CE, RoHS (test reports available on request)\nMOQ: 500 pcs per model · Samples: available, shipped in 5 days\nLead time: 15–20 days after deposit · Payment: T/T, 30% deposit"},
{ label: "产品页问答（贴在页脚上方）", text: "Q: What is the minimum order quantity?\nA: 500 pcs per model. Sample orders are accepted before bulk orders.\nQ: Which certificates do you hold?\nA: CE and RoHS. Test reports can be sent with the quotation."},
],
effort: "预计半天",
owner: "老板确认认证和起订量数字，网站同事改 6 个产品页，运营逐页核对",
benefit: "预期下单前问题提及率 20%→35%+",
benefitWhy: "依据：海岬靠认证拿到 38% 的推荐理由，说明联网型 AI 会引用写了认证的产品页；远帆卖点里 CE 认证、500 件起订、交期 18 天三个都没传达，补上字段后 AI 才有话可说。35% 是保守目标，仍低于整体提及率 41%，不承诺询盘数。",
acceptance: [
"6 个产品页的静态文本里能搜到 CE、RoHS、MOQ 三个词（不是只在图片里）。",
"规格表、首段、问答三处数字一致，并与品牌事实卡一致。",
"复测下单前 4 个问题，提及率和「CE 认证厂家」一题的缺席数（基线 13/15）有改善。",
],
risk: "不改的话，离询盘最近的 4 个问题会继续把买家送给海岬和北礁，价格优势再大也进不了候选名单。",
retest: "改完 1 周后先复测联网型 AI（Perplexity、ChatGPT、Gemini）看引用有没有带上新字段；4 周后按原口径全量复测（12 题 × 5 家 AI × 每题 3 次 = 180 条），和基线 20% 对比，变化小于波动范围（约 ±7 个百分点）时不下结论。",
},
{
meta: "最高优先级2 · 预计 2 小时 · 预期事实准确率 82%→95%",
problem: "AI 把你们说错了三处。",
evidence: "核对 61 条关于远帆的说法，50 条正确、11 条错误或过时，事实准确率 82%：成立年份说成 2012（实际 2009）、称有 UL 认证（实际没有）、最小起订量编成 100 件（实际 500 件）。",
evidenceSource: { label: "证据来源：61 条说法逐条核对 + 上方「高风险信源」", href: "#sample-risky"},
impact: "买家按错误信息询盘，谈到一半发现对不上，信任直接打折；UL 那条还可能引发合规纠纷。错误主要来自 3 个被引页面：行业目录 A 被引 9 次（写错年份和 UL）、电商平台 C 被引 4 次（起订量写成 100 件），AI 是在复述这些页面。",
fix: "在 About 页写一份可核对的事实清单（成立年份、认证、MOQ、交期），并给 AI 引用最多的两个第三方页面发更正。",
steps: [
"老板逐项确认事实：成立年份 2009、认证只有 CE 和 RoHS（没有 UL）、起订量 500 件、交期 15–20 天。",
"About 页加一节「公司事实」，把下面模板贴上，数字和事实卡一致。",
"给行业目录 A 和电商平台 C 发更正（模板在下面），附官网事实清单链接，请对方改年份、删 UL、改起订量。",
"测评站 B 的「交期不明确」旧评价，补一条带日期的交期说明请对方更新。",
"把更正发出日期记下来，2 周后查对方改没改，没改再催一次。",
],
drafts: [
{ label: "About 页事实清单（直接粘贴）", text: "Company facts\nFounded: 2009 · Factory: Zhongshan, Guangdong, China\nCertifications: CE, RoHS (we do not hold UL certification)\nMOQ: 500 pcs per model · Lead time: 15–20 days after deposit\nExport markets: United States, Germany, and 20+ countries since 2012"},
{ label: "给目录/平台的更正邮件（改公司名后发送）", text: "Subject: Correction request — Yuanfan Lighting listing\n\nHello, our listing on your site states we were founded in 2012 and hold UL certification. Both are incorrect: we were founded in 2009 and hold CE and RoHS only. Our MOQ is 500 pcs per model, not 100. Please update the listing. The checkable facts are on our About page: [paste your About page URL]. Thank you."},
],
effort: "预计 2 小时（等对方更正另算）",
owner: "老板确认事实，运营发更正邮件，网站同事把事实清单上 About 页",
benefit: "预期事实准确率 82%→95%",
benefitWhy: "依据：11 条错误里至少 8 条来自上述 3 个源头页面和官网没写清；源头改对、官网有可核对清单后，61 条里正确数从 50 条升到 58 条即 95%。模型记忆型 AI 更新慢，这部分要靠长期语料，不保证一轮到位。",
acceptance: [
"About 页静态文本里有成立年份、认证、起订量、交期四项，且写明没有 UL。",
"目录 A、平台 C 两处条目已更正（截图或链接留档）。",
"复测时误述清单里三处错误不再出现，或出现次数明显减少。",
],
risk: "不改的话，AI 会继续替你承诺没有的 UL 认证，买家按这个下单就是合规和信任双重风险。",
retest: "更正发出 2 周后复测同一组 12 个问题，逐条核对说法与基线（61 条核对、11 条错）对比；联网型 AI 先看，模型记忆型 4–8 周再看一轮。",
},
{
meta: "最高优先级3 · 预计半天 · 预期自有引用份额 18%→30%",
problem: "询盘页 AI 读不到。",
evidence: "爬虫规则文件对 GPTBot 写了 Disallow: /；询盘说明在脚本里渲染，静态文本里只有表单，没有交期、付款方式这些关键句。技术诊断里 AI 爬虫可达性只有 42 分。",
evidenceSource: { label: "证据来源：爬虫规则文件抓取 + 上方「引用来源深挖」「网站技术诊断」", href: "#sample-citations"},
impact: "买家问供应商时，AI 用不上你们的询盘说明。180 条回答引用的 96 个页面里，远帆自己的只占 18%，竞品页面占 47%——AI 在拿竞品的页面回答买家。联网型 108 条回答里只有 15 条引用了远帆官网，引用覆盖率 14%，海岬是 35%。",
fix: "把询盘页里的关键句写成页面上的文字，并放开常见 AI 爬虫。",
steps: [
"改爬虫规则文件：删掉对 GPTBot 的整站禁止，放行常见 AI 爬虫，只保留后台和购物车等不该公开的路径（片段在下面）。",
"询盘页把交期、付款方式、起订量、样品政策写成页面正文文字，不要只放在脚本渲染或图片里。",
"表单上方加一段下面的关键句，买家和 AI 一眼能读到交易条件。",
"更新站点地图文件，把产品页、About 页、询盘页都列进去并写上更新日期。",
"改完用浏览器「查看源代码」确认关键句在静态文本里，再用澄见免费检测复查爬虫可达性。",
],
drafts: [
{ label: "爬虫规则文件片段（替换现有的 GPTBot 禁止段）", text: "User-agent: GPTBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Bytespider\nAllow: /\n\nUser-agent: *\nDisallow: /admin/\nDisallow: /cart/\n\nSitemap: https://your-domain.example/[站点地图文件地址]"},
{ label: "询盘页关键句（贴在表单上方）", text: "MOQ 500 pcs per model. Samples available. Lead time 15–20 days after a 30% deposit; balance before shipment. We reply to inquiries within one business day."},
],
effort: "预计半天",
owner: "网站同事改爬虫规则文件和询盘页，运营确认交期、付款条款无误",
benefit: "预期自有引用份额 18%→30%，引用覆盖率 14% 向海岬的 35% 靠",
benefitWhy: "依据：竞品页面占被引 47%，多为带认证表的产品页，说明联网型 AI 愿意引用能读到的官网页；远帆现在是被规则挡在门外加关键句不可读，放开后先补的是「能不能被引用」，份额目标 30% 仍低于竞品 47%，是保守估计。",
acceptance: [
"爬虫规则文件里没有对 GPTBot、PerplexityBot 等 AI 爬虫的整站禁止。",
"询盘页静态文本里能搜到交期、付款、起订量关键句。",
"复测时引用覆盖率（基线 14%）和自有引用份额（基线 18%）上升，AI 爬虫访问计数有记录。",
],
risk: "不改的话，官网写得再好 AI 也读不到，回答买家时只能继续引用竞品页面。",
retest: "改完 1–2 周复测联网型 AI 的同一组问题，看引用覆盖率和自有份额；4 周后全量 180 条同口径对比基线。",
},
{
meta: "优先级4 · 预计 1 小时 · 预期品牌问题位置 3.1→2.5",
problem: "英文页没写工厂在哪，也没写出口了多久。",
evidence: "About 页只有一句 “professional manufacturer”，没有城市、成立年份、出口市场；联系页也没有工厂地址。品牌感知里「工厂实力不明」出现 7 次。",
evidenceSource: { label: "证据来源：About/联系页抓取 + 上方「品牌感知」", href: "#sample-perception"},
impact: "买家不知道你们是不是能出货的工厂。品牌信任 2 个问题共 30 条回答，提及率 50% 不算低，但平均提及位置 3.1，比整体 2.6 还靠后——AI 提到你时排在竞品后面，因为它说不出你的工厂和出口事实。",
fix: "写上工厂所在的城市、成立年份，以及出口过哪些市场，一句话就够。",
steps: [
"老板确认三个事实：工厂城市、成立年份、主要出口市场和出口年数。",
"About 页第一段换成下面的一句话模板，不要只写 professional manufacturer。",
"联系页补工厂地址（城市即可，不必写门牌）和公司全名，与 About 页写法一致。",
"页脚公司名、地址与 About、联系页三处统一，消除实体信息不一致（技术诊断该项 58 分）。",
"同步到目录资料和事实清单（第 2、5 条），同一句话到处一致。",
],
drafts: [
{ label: "About 页第一句（直接粘贴，改城市和市场）", text: "Yuanfan Lighting is an LED lighting factory in Zhongshan, Guangdong, founded in 2009. We have exported to the United States, Germany, and 20+ countries since 2012, with CE and RoHS certified panel lights and a 500-pc MOQ."},
{ label: "联系页补这三行", text: "Factory: Zhongshan, Guangdong, China\nFounded: 2009 · Exporting since 2012\nMain markets: United States, Germany, Middle East"},
],
effort: "预计 1 小时",
owner: "老板确认城市和出口市场，网站同事改 About 页和联系页",
benefit: "预期品牌问题平均位置 3.1→2.5",
benefitWhy: "依据：品牌问题提及率已有 50%，缺的不是被提到，而是被提到时没有可核对的事实支撑排名；补上城市、年份、市场后，AI 回答「靠谱吗」时有具体事实可引，位置向整体平均 2.6 靠拢，2.5 是略高于整体的保守目标。",
acceptance: [
"About 页静态文本里有城市、成立年份、出口市场三项。",
"About、联系页、页脚三处公司名和城市写法一致。",
"复测品牌信任 2 个问题，平均位置从 3.1 向 2.5 移动，「工厂实力不明」出现次数减少。",
],
risk: "不改的话，买家问「靠谱吗」时 AI 只能复述空话，位置会一直排在有具体事实的竞品后面。",
retest: "改完 2 周复测品牌信任 2 个问题（30 条口径），4 周后全量复测对比基线位置 3.1。",
},
{
meta: "优先级5 · 预计 1 天 · 预期选型问题提及率 49%→60%",
problem: "竞品在行业目录里，你们不在。",
evidence: "第三方被引页面里行业目录占 14%，被引最多的三页都列了海岬、没列远帆；这三页合计被引 21 次。信源权威分级里目录/平台占被引 22%。",
evidenceSource: { label: "证据来源：96 个被引页面分类 + 上方「信源权威分级」", href: "#sample-authority"},
impact: "AI 回答「有哪些供应商」时先翻目录，目录里没有你，等于候选名单里没有你。选型比较 3 个问题共 45 条回答，远帆提及率 49%，海岬首位率 31%、远帆只有 12%。",
fix: "把公司资料（认证、MOQ、出口市场）提交到这三个目录，资料与官网事实清单保持一致。",
steps: [
"按被引次数列出前三个目录（报告引用清单里有），逐个确认提交入口和是否收费，免费的先交。",
"准备一份统一资料包（清单在下面），所有目录用同一份，不要每个目录写一个版本。",
"逐个提交并认领已有条目：目录 A 已有远帆条目但写错，先走第 2 条的更正再补全字段。",
"每个目录条目都链回官网产品页和 About 事实清单，让 AI 能顺着引用到官网。",
"记录提交日期和条目链接，2 周后查收录，没收录的补资料或催审核。",
],
drafts: [
{ label: "目录提交资料清单（每个目录填同一份）", text: "Company: Yuanfan Lighting Co., Ltd.\nFounded: 2009 · Factory: Zhongshan, Guangdong, China\nProducts: LED panel lights, LED tube lights\nCertifications: CE, RoHS\nMOQ: 500 pcs per model · Lead time: 15–20 days after deposit\nExport markets: United States, Germany, 20+ countries\nWebsite: [your product page URL] · Contact: [sales email]"},
],
effort: "预计 1 天（等目录审核另算，通常 1–4 周）",
owner: "运营逐个目录提交和跟进，老板确认资质数字，网站同事不用参与",
benefit: "预期选型问题提及率 49%→60%",
benefitWhy: "依据：目录占第三方被引 14%、前三页被引 21 次，是 AI 列候选名单的主要来源；海岬在目录里且首位率 31%，远帆不在目录且首位率 12%。进入这三个目录后，选型问题提及率向整体水平之上靠，60% 仍低于海岬的整体提及率 63%。",
acceptance: [
"三个目录里都能搜到远帆条目，认证、起订量、城市与官网事实清单一致。",
"条目链回官网，链接能打开。",
"复测时引用清单里出现这三个目录的远帆条目，选型问题提及率从 49% 上升。",
],
risk: "不改的话，AI 列供应商名单时继续先翻有海岬没你的目录，选型阶段就被筛掉。",
retest: "目录收录慢，提交后 4–6 周再按原口径复测选型 3 个问题和全量 180 条，对比基线 49% 和首位率 12%。",
},
];

const SAMPLE_EN = [
{
meta: "Top priority 1 · about half a day · pre-order mention rate 20% → 35%+",
problem: "The product page does not name the certificates or the minimum order.",
evidence: "Six product pages checked: CE, RoHS and minimum order appear 0 times; the spec table lists only wattage and colour temperature. The 4 pre-order questions produced 60 answers (4 × 5 AIs × 3 samples); Yuanfan was mentioned in 12, a 20% mention rate.",
evidenceSource: { label: "Source: 6 product pages crawled + “By question intent” and “Selling-point delivery” above", href: "#sample-funnel"},
impact: "Overseas buyers compare certificates and the minimum order. On the 4 pre-order questions Yuanfan is mentioned in only 20% of answers — under half its 41% overall rate. It is absent from 13 of 15 answers to “CE-certified LED panel makers” and 11 of 15 to “lighting factories with 500-pc MOQ”. Certification is 38% of Haijia's recommendation reasons and only 6% of Yuanfan's, so the inquiry closest to an order goes to Haijia Lighting or Beijiao Lighting.",
fix: "On the product page, name the certificates you hold and the minimum order. Paste-ready draft:",
steps: [
"The owner confirms the facts first: which certificates are held and in date (CE, RoHS), the MOQ, sample policy, and lead time.",
"Add three rows to the spec table on all 6 product pages: certification, MOQ, lead time — as page text, not only in images or PDFs.",
"Replace each product page's first paragraph with the after-sentence below: product + spec + certification + MOQ + lead time in one line.",
"Add 3 buyer questions at the foot of each product page (MOQ, samples, lead time), worded the way buyers ask them.",
"Sync the fact card and directory listings (item 5) so the numbers match everywhere.",
],
drafts: [
{ label: "Before / after", before: "LED panel light, 40W, 4000K. Welcome to inquire.", text: "LED panel light, 40W, 4000K. CE and RoHS certified. MOQ 500 pcs per model; sample orders accepted. Lead time 15–20 days after deposit."},
{ label: "Add these three spec-table rows (every product page)", text: "Certification: CE, RoHS (test reports available on request)\nMOQ: 500 pcs per model · Samples: available, shipped in 5 days\nLead time: 15–20 days after deposit · Payment: T/T, 30% deposit"},
{ label: "Product-page Q&A (above the footer)", text: "Q: What is the minimum order quantity?\nA: 500 pcs per model. Sample orders are accepted before bulk orders.\nQ: Which certificates do you hold?\nA: CE and RoHS. Test reports can be sent with the quotation."},
],
effort: "About half a day",
owner: "Owner confirms certificate and MOQ numbers; web colleague edits the 6 product pages; operations checks each page",
benefit: "Expected pre-order mention rate 20% → 35%+",
benefitWhy: "Basis: Haijia earns 38% of its recommendation reasons from certification, showing browsing AIs cite product pages that state it; three of Yuanfan's selling points (CE, 500-pc MOQ, 18-day lead time) are never delivered because the site does not state them. 35% is conservative — still below the 41% overall mention rate — and promises no inquiry count.",
acceptance: [
"CE, RoHS, and MOQ are searchable in the static text of all 6 product pages (not only in images).",
"Spec table, first paragraph, Q&A, and the fact card all show the same numbers.",
"Retesting the 4 pre-order questions improves the mention rate and the absence count on the CE question (baseline 13/15).",
],
risk: "Left unchanged, the 4 questions closest to an order keep sending buyers to Haijia and Beijiao; a price edge never reaches the shortlist.",
retest: "One week after the edit, retest the browsing AIs (Perplexity, ChatGPT, Gemini) for citations of the new fields; at 4 weeks rerun the full baseline (12 questions × 5 AIs × 3 samples = 180 answers) against the 20% baseline, and treat moves inside the ±7-point swing as no verdict.",
},
{
meta: "Top priority 2 · about 2 hours · fact accuracy 82% → 95%",
problem: "AIs state three facts about you wrongly.",
evidence: "Of 61 claims about Yuanfan checked, 50 were correct and 11 wrong or stale — 82% fact accuracy: founding year given as 2012 (actually 2009), UL certification claimed (not held), minimum order invented as 100 pcs (actually 500).",
evidenceSource: { label: "Source: 61 claims checked one by one + “Risky sources” above", href: "#sample-risky"},
impact: "Buyers inquire on wrong facts and trust drops mid-negotiation; the UL claim can become a compliance dispute. The errors trace to 3 cited pages: directory A's listing cited 9 times (wrong year and UL) and marketplace C cited 4 times (100-pc MOQ). The AIs are repeating those pages.",
fix: "Publish a checkable fact list on the About page (founding year, certificates, MOQ, lead time) and send corrections to the two most-cited third-party pages.",
steps: [
"The owner confirms each fact: founded 2009, CE and RoHS only (no UL), MOQ 500 pcs, lead time 15–20 days.",
"Add a “Company facts” section to the About page using the template below, matching the fact card.",
"Send corrections to directory A and marketplace C (template below) with a link to the fact list: fix the year, remove UL, fix the MOQ.",
"Ask review site B to update its stale “lead time unclear” verdict with a dated lead-time statement.",
"Log the dates corrections were sent; check in 2 weeks and chase any page that has not updated.",
],
drafts: [
{ label: "About-page fact list (paste as-is)", text: "Company facts\nFounded: 2009 · Factory: Zhongshan, Guangdong, China\nCertifications: CE, RoHS (we do not hold UL certification)\nMOQ: 500 pcs per model · Lead time: 15–20 days after deposit\nExport markets: United States, Germany, and 20+ countries since 2012"},
{ label: "Correction email for directories/marketplaces", text: "Subject: Correction request — Yuanfan Lighting listing\n\nHello, our listing on your site states we were founded in 2012 and hold UL certification. Both are incorrect: we were founded in 2009 and hold CE and RoHS only. Our MOQ is 500 pcs per model, not 100. Please update the listing. The checkable facts are on our About page: [paste your About page URL]. Thank you."},
],
effort: "About 2 hours (waiting for third parties to update is extra)",
owner: "Owner confirms the facts; operations sends corrections; web colleague puts the fact list on the About page",
benefit: "Expected fact accuracy 82% → 95%",
benefitWhy: "Basis: at least 8 of the 11 wrong claims trace to those 3 source pages plus a silent About page; fixing the sources and publishing a checkable list lifts correct claims from 50 to 58 of 61, which is 95%. Model-memory AIs update slowly, so that part needs long-run corpora and is not promised in one cycle.",
acceptance: [
"The About page's static text states founding year, certificates, MOQ, and lead time, and says UL is not held.",
"Directory A and marketplace C listings are corrected (keep a screenshot or link).",
"On retest, the three misstated facts stop appearing or appear far less often.",
],
risk: "Left unchanged, AIs keep promising a UL certificate you do not hold — a compliance and trust risk the moment a buyer orders on it.",
retest: "Two weeks after corrections are sent, retest the same 12 questions and recheck claims against the baseline (61 checked, 11 wrong); browsing AIs first, model-memory AIs again at 4–8 weeks.",
},
{
meta: "Top priority 3 · about half a day · own citation share 18% → 30%",
problem: "An AI cannot read the inquiry page.",
evidence: "The crawler-rules file tells GPTBot Disallow: /; the inquiry notes render in script, so the static text holds only the form — no lead time, no payment terms. AI crawler access scores 42 in the technical audit.",
evidenceSource: { label: "Source: crawler-rules file crawl + “Citation sources in depth” and “Site technical audit” above", href: "#sample-citations"},
impact: "When a buyer asks for a supplier, an AI cannot use your inquiry notes. Of the 96 pages cited across 180 answers, only 18% are Yuanfan's own; 47% are competitors' pages — AIs answer buyers from competitor pages. Only 15 of 108 browsing answers cite Yuanfan's site (14% citation coverage); Haijia's coverage is 35%.",
fix: "Put the key sentences from the inquiry page into the page text, and let common AI crawlers in.",
steps: [
"Edit the crawler-rules file: remove the site-wide GPTBot block, allow common AI crawlers, and keep only paths that should stay private (admin, cart) — snippet below.",
"Write lead time, payment terms, MOQ, and sample policy as inquiry-page body text, not script-rendered or image-only content.",
"Add the key-sentences paragraph below the form so buyers and AIs read the trade terms at a glance.",
"Update the site-map file to list product, About, and inquiry pages with update dates.",
"View the page source to confirm the key sentences are in the static text, then recheck crawler access with the free Chengjian check.",
],
drafts: [
{ label: "Crawler-rules snippet (replaces the GPTBot block)", text: "User-agent: GPTBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Bytespider\nAllow: /\n\nUser-agent: *\nDisallow: /admin/\nDisallow: /cart/\n\nSitemap: https://your-domain.example/[站点地图文件地址]"},
{ label: "Inquiry-page key sentences (above the form)", text: "MOQ 500 pcs per model. Samples available. Lead time 15–20 days after a 30% deposit; balance before shipment. We reply to inquiries within one business day."},
],
effort: "About half a day",
owner: "Web colleague edits the crawler-rules file and the inquiry page; operations confirms lead-time and payment terms",
benefit: "Expected own citation share 18% → 30%, citation coverage 14% moving toward Haijia's 35%",
benefitWhy: "Basis: competitor pages take 47% of citations, mostly product pages with certificate tables — browsing AIs do cite readable supplier sites. Yuanfan is currently blocked by its own rules with unreadable key sentences; 30% stays below the competitors' 47%, a conservative target.",
acceptance: [
"The crawler-rules file has no site-wide block for GPTBot, PerplexityBot, or other AI crawlers.",
"Lead-time, payment, and MOQ sentences are searchable in the inquiry page's static text.",
"On retest, citation coverage (baseline 14%) and own citation share (baseline 18%) rise, with AI crawler hits recorded.",
],
risk: "Left unchanged, however good the site is, AIs cannot read it and will keep answering buyers from competitor pages.",
retest: "Retest the browsing AIs on the same questions 1–2 weeks after the edit for coverage and own share; full 180-answer baseline comparison at 4 weeks.",
},
{
meta: "Priority 4 · about 1 hour · brand-question position 3.1 → 2.5",
problem: "The English page does not say where the factory is, or how long you have exported.",
evidence: "The About page says only “professional manufacturer” — no city, no founding year, no export markets; the contact page has no factory address either. “Factory unclear” appears 7 times in brand perception.",
evidenceSource: { label: "Source: About/contact pages crawled + “Brand perception” above", href: "#sample-perception"},
impact: "A buyer cannot tell whether you are a factory that can ship. The 2 brand-trust questions produced 30 answers with a 50% mention rate, but the average mention position is 3.1, behind the 2.6 overall — you are named, then ranked behind competitors because the AI has no factory or export facts to cite.",
fix: "Name the factory city, the founding year, and the markets you have exported to. One sentence is enough.",
steps: [
"The owner confirms three facts: factory city, founding year, main export markets and years exporting.",
"Replace the About page's first paragraph with the one-sentence template below; drop the bare “professional manufacturer”.",
"Add the factory city and full company name to the contact page, worded exactly as on the About page.",
"Make the footer company name and city match the About and contact pages (entity consistency scores 58).",
"Reuse the same sentence in directory listings and the fact list (items 2 and 5) so it reads identically everywhere.",
],
drafts: [
{ label: "About-page first sentence (paste, adjust city and markets)", text: "Yuanfan Lighting is an LED lighting factory in Zhongshan, Guangdong, founded in 2009. We have exported to the United States, Germany, and 20+ countries since 2012, with CE and RoHS certified panel lights and a 500-pc MOQ."},
{ label: "Add these three lines to the contact page", text: "Factory: Zhongshan, Guangdong, China\nFounded: 2009 · Exporting since 2012\nMain markets: United States, Germany, Middle East"},
],
effort: "About 1 hour",
owner: "Owner confirms city and export markets; web colleague edits the About and contact pages",
benefit: "Expected brand-question average position 3.1 → 2.5",
benefitWhy: "Basis: brand questions already mention Yuanfan in 50% of answers; what is missing is checkable fact behind the mention. Adding city, year, and markets gives the AI something concrete to cite on “is it reliable?”, moving position toward the 2.6 overall average; 2.5 is a modest target just ahead of it.",
acceptance: [
"City, founding year, and export markets are in the About page's static text.",
"Company name and city read identically on the About page, contact page, and footer.",
"Retesting the 2 brand-trust questions moves average position from 3.1 toward 2.5 and reduces “factory unclear” mentions.",
],
risk: "Left unchanged, “is Yuanfan reliable?” keeps getting an empty answer, ranked behind competitors with concrete facts.",
retest: "Retest the 2 brand-trust questions (30-answer basis) 2 weeks after the edit; full baseline comparison at 4 weeks against position 3.1.",
},
{
meta: "Priority 5 · about 1 day · comparison mention rate 49% → 60%",
problem: "Competitors are in the trade directories. You are not.",
evidence: "Trade directories are 14% of third-party cited pages; the three most-cited pages list Haijia, not Yuanfan, and were cited 21 times between them. Directories/platforms take 22% of all cited pages in the authority tiers.",
evidenceSource: { label: "Source: 96 cited pages classified + “Source authority tiers” above", href: "#sample-authority"},
impact: "Asked “which suppliers”, an AI reads the directories first. Not listed means not on the shortlist. The 3 comparison questions produced 45 answers; Yuanfan's mention rate is 49% and its named-first rate 12%, against Haijia's 31%.",
fix: "Submit your company profile (certificates, MOQ, export markets) to those three directories, matching the fact list on your site.",
steps: [
"List the top three directories by citation count (in the report's citation list); confirm each submission route and whether it is free — free ones first.",
"Prepare one standard profile pack (checklist below) and use it for every directory; do not write a different version per site.",
"Submit to each and claim existing listings: directory A already lists Yuanfan with errors, so correct it first (item 2), then complete the fields.",
"Link every listing back to your product page and About fact list so AIs can follow citations to your site.",
"Log submission dates and listing URLs; check inclusion in 2 weeks and chase or complete any listing not yet live.",
],
drafts: [
{ label: "Directory submission checklist (same pack for every directory)", text: "Company: Yuanfan Lighting Co., Ltd.\nFounded: 2009 · Factory: Zhongshan, Guangdong, China\nProducts: LED panel lights, LED tube lights\nCertifications: CE, RoHS\nMOQ: 500 pcs per model · Lead time: 15–20 days after deposit\nExport markets: United States, Germany, 20+ countries\nWebsite: [your product page URL] · Contact: [sales email]"},
],
effort: "About 1 day (directory review is extra, usually 1–4 weeks)",
owner: "Operations submits and follows up each directory; owner confirms the credential numbers; no web work needed",
benefit: "Expected comparison mention rate 49% → 60%",
benefitWhy: "Basis: directories are 14% of third-party citations and the top three pages were cited 21 times — a main source AIs use to build the shortlist. Haijia is listed with a 31% named-first rate; Yuanfan is absent at 12%. Listing in those three directories should lift comparison mentions; 60% stays below Haijia's 63% overall mention rate.",
acceptance: [
"Yuanfan is searchable in all three directories, with certificates, MOQ, and city matching the site fact list.",
"Each listing links back to the site and the links open.",
"On retest, the citation list includes Yuanfan's directory entries and comparison mention rate rises from 49%.",
],
risk: "Left unchanged, AIs building supplier shortlists keep reading directories that list Haijia and not you — screened out at the comparison stage.",
retest: "Directories are slow to index: retest the 3 comparison questions and the full 180-answer baseline 4–6 weeks after submission, against 49% and the 12% named-first rate.",
},
];

export function sampleOpportunities(zh) {
return zh? SAMPLE_ZH: SAMPLE_EN;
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
