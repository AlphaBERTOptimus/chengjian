// Shared metric glossary: one plain-language explanation per metric.
// Single source for the case report (homepage + /case/bank) and the
// methodology page so definitions and case numbers never drift.
// Case values are the measured state-bank run (2026-12-17): memory
// sampling 138 valid answers; browsing run 72 answers / 671 citations.

function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

// Each row: [name, what it is, formula, how to read it, this case] in zh/en pairs.
const ROWS = [
  [
    ["综合提及率", "Overall mention rate"],
    ["AI 回答这类问题时，有多大机会提到你。相当于导购愿不愿意把你放进短名单。", "How likely an AI is to name you when answering questions like these — whether the guide puts you on the shortlist."],
    ["提到你的回答数 ÷ 有效回答总数", "Answers naming you ÷ all valid answers"],
    ["越高越好。和同场竞品比，也和自己上一期比。", "Higher is better. Compare with rivals on the same field and with your own last period."],
    ["70.3%（97/138）", "70.3% (97/138)"],
  ],
  [
    ["声量份额", "Share of voice"],
    ["所有被提到的品牌里，你占了多大一块。提及率看进没进名单，声量看名单里你的分量。", "Your slice of all brand mentions. Mention rate asks if you are on the list; share of voice asks how much of the list is you."],
    ["你的提及次数 ÷ 同场全部品牌提及次数", "Your mentions ÷ all brand mentions on the field"],
    ["越高越好。几家平分时每家约等于 100% ÷ 家数，高于平分线才算领先。", "Higher is better. An even split is 100% ÷ number of brands; above that line means leading."],
    ["30.3%，同场最高", "30.3%, highest on the field"],
  ],
  [
    ["平均提及位置", "Average mention position"],
    ["AI 提到你时，你平均排在第几个。排得越靠前，客人越先看到你。", "When an AI names you, where you sit on average. Earlier means customers see you first."],
    ["每条提及回答里你的名次相加 ÷ 提及回答数（没提到的回答不算）", "Sum of your rank in each mentioning answer ÷ mentioning answers (absences excluded)"],
    ["越低越好，1 是第一个被提到。注意它只算被提到的回答，要和提及率一起看。", "Lower is better; 1 means named first. It only covers answers that mention you, so read it with mention rate."],
    ["1.48", "1.48"],
  ],
  [
    ["首位提及率", "Named-first rate"],
    ["AI 一开口第一个推荐的就是你的机会。第一个被说出来的，往往就是客人记住的那个。", "How often you are the very first name out of the AI's mouth — usually the one customers remember."],
    ["你排第一的回答数 ÷ 有效回答总数", "Answers naming you first ÷ all valid answers"],
    ["越高越好。分母含没提到你的回答，所以它同时考进名单和排第一。", "Higher is better. The denominator includes absences, so it tests both making the list and leading it."],
    ["41.3%（57/138）", "41.3% (57/138)"],
  ],
  [
    ["前三提及率", "Top-three rate"],
    ["你进入 AI 推荐前三名的机会。客人通常只在前三个里挑。", "How often you make the AI's top three — the range customers actually choose from."],
    ["你排进前三的回答数 ÷ 有效回答总数", "Answers placing you in the top three ÷ all valid answers"],
    ["越高越好。和首位率一起看：前三高、首位低，说明进了名单但总被别人压一头。", "Higher is better. Read with named-first: high top-three but low first means you make the list yet get edged out."],
    ["69.6%（96/138）", "69.6% (96/138)"],
  ],
  [
    ["被替代率", "Substitution rate"],
    ["竞品被推荐、你却没出现的回答占比。就是客人被导购领去别人家的比例。", "Answers where a competitor is recommended and you are absent — customers being led to someone else."],
    ["竞品出现且你缺席的回答数 ÷ 有效回答总数", "Answers with a competitor present and you absent ÷ all valid answers"],
    ["越低越好。它和提及率不是一回事：没人被提到的回答不算被替代。", "Lower is better. It is not the mirror of mention rate: answers naming nobody do not count."],
    ["10.9%", "10.9%"],
  ],
  [
    ["引用份额（自有）", "Citation share (own site)"],
    ["AI 联网回答时引用的页面里，来自你官网的占多少。看解释权在不在你自己手里。", "Of the pages browsing AIs cite, how many come from your own site — whether you hold the right to explain yourself."],
    ["引用你官网的条数 ÷ 全部引用条数（只算联网型 AI）", "Citations of your site ÷ all citations (browsing AIs only)"],
    ["越高越好。0 不是没测，是测出来 AI 引的全是别人。记忆型 AI 没有引用，不进这个分母。", "Higher is better. Zero is not unmeasured; it means every citation went to someone else. Memory AIs have no citations and stay out of the denominator."],
    ["0%（0/671，GLM 联网 0/360、千问联网 0/311）", "0% (0/671; GLM search 0/360, Qwen search 0/311)"],
  ],
  [
    ["引用覆盖率（自有）", "Citation coverage (own site)"],
    ["联网回答里，有多少条真正用了你官网的页面。份额看页面占比，覆盖率看客人看到的回答。", "How many browsing answers actually used a page from your site. Share splits pages; coverage counts answers customers saw."],
    ["至少引用一次你官网的回答数 ÷ 联网回答总数", "Answers citing your site at least once ÷ all browsing answers"],
    ["越高越好。和引用份额一起看：覆盖高说明很多回答都用了你，份额高说明用的页面多。", "Higher is better. Read with citation share: high coverage means many answers used you; high share means many pages."],
    ["0%（0/72）", "0% (0/72)"],
  ],
  [
    ["情感拆分", "Sentiment split"],
    ["AI 提到你时，说的是好话、平话还是坏话。", "When AIs mention you, whether they praise you, stay neutral, or criticize."],
    ["正/中/负的提及回答数 ÷ 提及回答总数（对提及句判定）", "Positive/neutral/negative mentioning answers ÷ all mentioning answers (judged on the mentioning sentence)"],
    ["正向越高、负向越低越好。负向要逐条看原句，分清是真问题还是旧说法。", "More positive and less negative is better. Read negative sentences one by one: real problems or stale claims?"],
    ["正 57%（55/97）、中 37%（36/97）、负 6%（6/97）", "Positive 57% (55/97), neutral 37% (36/97), negative 6% (6/97)"],
  ],
  [
    ["事实准确率", "Fact accuracy"],
    ["AI 说你的价格、权益、条件时，说对了多少。说错比不提更伤信任。", "How often the AI gets your prices, benefits and terms right. Wrong beats absent for damaging trust."],
    ["核对正确的说法数 ÷ 可核对的说法总数（对官方口径）", "Claims verified correct ÷ checkable claims (against official wording)"],
    ["越高越好。样本小的要看抽查了几条；带星号就是只作信号、下不了结论。", "Higher is better. Check how many claims were sampled; an asterisk means signal only, no verdict."],
    ["2/3*（抽查 3 条：网点多、种类多对，额度稳待核）", "2/3* (3 claims checked: branches and range correct, stable limits to verify)"],
  ],
  [
    ["五维评分 · AI 可见度", "Five dimensions · AI visibility"],
    ["AI 看不看得见你，由提及率等实测推导的综合分。", "Whether AIs can see you at all, derived from measured mention data."],
    ["按综合提及率与最弱问题表现折算，满分 100", "Scaled from overall mention rate and weakest-question performance, out of 100"],
    ["越高越好。五维里先补最低的那一维，短板决定上限。", "Higher is better. Fix the lowest dimension first; the weak leg sets the ceiling."],
    ["70 分（提及率 70.3%，房贷题 3/11、信用卡题 4/11 最弱）", "70 (mention 70.3%; mortgage 3/11 and card 4/11 weakest)"],
  ],
  [
    ["五维评分 · 内容完整度", "Five dimensions · Content completeness"],
    ["官网有没有把产品口径和常见问题写全，AI 想引的时候有没有东西可引。", "Whether your site spells out product wording and common questions, so AIs have something to cite."],
    ["按产品口径页、问答层等内容检查项折算，满分 100", "Scaled from content checks such as product wording pages and the Q&A layer, out of 100"],
    ["越高越好。内容缺失时 AI 只能引用第三方拼凑。", "Higher is better. Missing content forces AIs to cite third-party assembly."],
    ["45 分（产品口径与问答层缺失）", "45 (product wording and Q&A layer missing)"],
  ],
  [
    ["五维评分 · 技术可读性", "Five dimensions · Technical readability"],
    ["AI 爬虫抓不抓得到、读不读得懂你的官网。地基文件和结构化名片都在这一维。", "Whether AI crawlers can reach and read your site. Foundation files and structured identity cards live here."],
    ["按爬虫可达性、结构化数据、页面标识等技术检查项折算，满分 100", "Scaled from technical checks: crawler access, structured data, page identity, out of 100"],
    ["越高越好。这一维低，后面的内容和口径都无处落地，通常最先补。", "Higher is better. When this is low, content and wording have nowhere to land; usually fix it first."],
    ["30 分（地基三样 404、结构化 0）", "30 (three foundation files 404, zero structured data)"],
  ],
  [
    ["五维评分 · 信任信号", "Five dimensions · Trust signals"],
    ["AI 记不记得你、愿不愿意为你背书。品牌记忆和正面说法都在这一维。", "Whether AIs remember you and will vouch for you. Brand memory and positive wording live here."],
    ["按品牌记忆强度、情感与首位表现折算，满分 100", "Scaled from brand-memory strength, sentiment and named-first performance, out of 100"],
    ["越高越好。但靠记忆撑的分不稳，官网口径补上才算自己的。", "Higher is better. But a score resting on memory is fragile until official wording backs it."],
    ["80 分（品牌记忆强，GLM 首位）", "80 (strong brand memory, named first on GLM)"],
  ],
  [
    ["五维评分 · 转化路径", "Five dimensions · Conversion path"],
    ["AI 推荐之后，客人能不能顺着走到你这里办业务、订房、下单。", "After an AI recommends you, whether customers can follow the path to transact with you."],
    ["按交易问题表现、被替代情况与入口完整度折算，满分 100", "Scaled from transaction-question performance, substitution and entry completeness, out of 100"],
    ["越高越好。离成交最近的问题缺席，这一维就上不去。", "Higher is better. Absence on questions closest to a deal caps this dimension."],
    ["55 分（工资卡题被一家股份行替代）", "55 (substituted by a joint-stock bank on the salary-card question)"],
  ],
  [
    ["分引擎提及率", "Mention rate by engine"],
    ["每家 AI 单独看，提到你的机会。哪家记得你、哪家忘了你，一眼分清。", "Mention rate per AI engine: which ones remember you and which forget you."],
    ["该引擎提到你的回答数 ÷ 该引擎有效回答数", "Answers naming you on that engine ÷ that engine's valid answers"],
    ["越高越好。低的那几家就是补地基和口径后先看的对象。", "Higher is better. The low engines are the ones to watch after foundation and wording fixes."],
    ["GLM 97%（35/36）、DeepSeek 75%（27/36）、豆包 53%（16/30）、千问 53%（19/36）", "GLM 97% (35/36), DeepSeek 75% (27/36), Doubao 53% (16/30), Qwen 53% (19/36)"],
  ],
  [
    ["分意图提及率", "Mention rate by intent"],
    ["把问题按客人想干什么分类后，每类提到你的机会。找你输在哪类问题上。", "Questions grouped by what the customer wants; mention rate per group shows where you lose."],
    ["该类问题提到你的回答数 ÷ 该类有效回答数（每题一个主意图）", "Answers naming you in that intent ÷ valid answers in that intent (one primary intent per question)"],
    ["越高越好。最低的那类就是补内容的优先顺序；没题目的类别标待测，不算 0。", "Higher is better. The lowest class sets content priorities; a class with no questions is not measured, not zero."],
    ["品类发现 86.1%（31/36）最高，交易条件 58.8%（20/34）最低，竞品对比待测", "Category discovery 86.1% (31/36) highest, transaction terms 58.8% (20/34) lowest, comparison not measured"],
  ],
  [
    ["属性词频", "Attribute frequency"],
    ["AI 形容你时最常说的词。看它记住的是你的什么。", "The words AIs use most when describing you — what they remember about you."],
    ["出现该属性的提及回答数 ÷ 提及回答总数", "Mentioning answers containing the attribute ÷ all mentioning answers"],
    ["没有绝对高低。想被记住的词排前面是好事，负面词排前面要处理。", "No absolute direction. Words you want remembered should lead; negative words leading need action."],
    ["服务 29/97、网点 23/97、境外 21/97、手机银行 20/97、费率 16/97、安全 12/97", "Service 29/97, branches 23/97, overseas 21/97, mobile banking 20/97, fees 16/97, safety 12/97"],
  ],
  [
    ["推荐理由", "Recommendation reasons"],
    ["AI 推荐你时给的理由，和推荐竞品时给的理由对照。看客人被什么说服。", "The reasons AIs give for recommending you, set against reasons for rivals — what persuades customers."],
    ["各类正面理由出现次数 ÷ 提及回答总数（你与竞品同口径）", "Mentions of each positive reason ÷ mentioning answers (same basis for you and rivals)"],
    ["具体理由（价格、权益、条件）越多越好；只有大而空的理由，说明官网没给口径。", "Concrete reasons (price, benefits, terms) are better; only big empty reasons means your site gave AIs no wording."],
    ["服务与网点居首，其次境外与手机银行；额度、积分很少被说", "Service and branches lead, then overseas and mobile banking; limits and points rarely voiced"],
  ],
  [
    ["卖点传达率", "Selling-point delivery"],
    ["你想让 AI 重复的卖点，它到底说出来没有。", "Whether the selling points you want repeated actually get said."],
    ["被 AI 说到过的卖点数 ÷ 你列的卖点总数，并逐个给出现次数", "Selling points said at least once ÷ points you listed, with per-point counts"],
    ["越高越好。没传达的卖点先查官网有没有写、写得够不够直白。", "Higher is better. For undelivered points, first check whether your site states them plainly."],
    ["6 个卖点在 97 条摘录中：网点多 14、安全 8、境外 3、种类 2、积分 2、额度 1", "6 points across 97 excerpts: branches 14, safety 8, overseas 3, range 2, points 2, limits 1"],
  ],
  [
    ["对比胜出率", "Head-to-head win rate"],
    ["你和某个竞品同框出现时，谁排在前面。逐个竞品算。", "When you and one rival appear together, who is named first. Computed per rival."],
    ["你排在该竞品之前的回答数 ÷ 你与该竞品同框的回答数", "Answers naming you before that rival ÷ answers naming both"],
    ["越高越好，50% 是平分。低于 50% 的竞品就是正面打不过的对象。", "Higher is better; 50% is even. Below 50% against a rival means losing head-to-head."],
    ["对同业 A 90%（72/80）、同业 B 100%（60/60）、同业 C 73%（54/74）、股份行 68%（41/60）", "Vs Peer A 90% (72/80), Peer B 100% (60/60), Peer C 73% (54/74), joint-stock bank 68% (41/60)"],
  ],
  [
    ["未知竞品", "Untracked competitors"],
    ["回答里冒出来、但不在你监测名单上的对手。名单外的才是真对手的常见情况。", "Rivals appearing in answers but missing from your tracking list — often the real competition."],
    ["出现该品牌的回答数 ÷ 有效回答总数，并列出现频次", "Answers naming that brand ÷ all valid answers, with frequencies listed"],
    ["出现越频繁越要加入名单。没入列的对手不进声量份额分母，声量会被高估。", "Frequent names belong on the list. Untracked rivals stay outside the voice denominator, inflating your share."],
    ["一家股份行 58/138（42%），是头号对手；另一家股份行 26 条", "One joint-stock bank in 58/138 (42%), the top rival; another in 26"],
  ],
  [
    ["机会问题", "Opportunity questions"],
    ["你缺席、竞品胜出的具体问题清单。被替代率是总占比，这个是逐题作业表。", "The specific questions where you are absent and rivals win. Substitution rate is the total; this is the per-question worklist."],
    ["逐题数：该题你缺席的回答数 ÷ 该题有效回答数，按缺席数排序", "Per question: your absences ÷ that question's valid answers, ranked by absences"],
    ["缺席越多的题越先补。离成交近的题（价格、条件）权重更高。", "Fix the most-absent questions first, weighting those closest to a deal (price, terms)."],
    ["缺席共 41/138；房贷 8/11、信用卡 7/11、理财 5/12 最重", "41 absences of 138; mortgage 8/11, card 7/11, wealth products 5/12 heaviest"],
  ],
  [
    ["样本波动与一致率", "Sample volatility and consistency"],
    ["同一道题多问几次，答案稳不稳。防止拿一次波动当结论。", "Ask the same question repeatedly: how stable is the answer? Guards against reading noise as a verdict."],
    ["一致率 = 三次说法一致的题组数 ÷ 全部题组数；波动看各轮提及率的最高减最低", "Consistency = groups agreeing across 3 samples ÷ all groups; volatility = highest minus lowest round mention rate"],
    ["一致率越高、波动越小，结论越可信。变化小于波动范围，先当没变。", "Higher consistency and smaller swing mean firmer conclusions. Moves inside the swing count as no change."],
    ["三轮 74.5%/65.2%/71.1%，波动约 9 个百分点；一致率 67%（29/43 组）", "Rounds 74.5%/65.2%/71.1%, about 9 points of swing; consistency 67% (29/43 groups)"],
  ],
  [
    ["信源权威分级", "Source authority tiers"],
    ["AI 引用的页面都是什么来头：媒体、目录营销站、问答站，还是你的官网。", "What kind of pages AIs cite: media, directory/marketing sites, Q&A sites, or your own site."],
    ["每类被引条数 ÷ 全部引用条数", "Citations in each tier ÷ all citations"],
    ["官网和权威来源占比越高越好；目录营销和问答占比高，说明口径被二手内容定义。", "More official and authoritative share is better; heavy directory/Q&A share means second-hand content defines you."],
    ["媒体 290/671（43%）、目录营销 221/671（33%）、问答 160/671（24%）、官网 0", "Media 290/671 (43%), directory/marketing 221/671 (33%), Q&A 160/671 (24%), official sites 0"],
  ],
  [
    ["高风险信源", "High-risk sources"],
    ["被引很多、又容易过期或编造的页面。它们在替你说话，而且可能说错。", "Pages cited often that go stale or invent easily. They speak for you, possibly wrongly."],
    ["高风险类被引条数 ÷ 全部引用条数，并逐源列处理顺序", "High-risk-tier citations ÷ all citations, with a per-source handling order"],
    ["占比越低越好。先治理被引最多的源，纠错要有官网标准答案可引。", "Lower share is better. Govern the most-cited sources first; corrections need official answer pages to cite."],
    ["目录营销 221 + 问答 160 = 381/671（57%）", "Directory/marketing 221 + Q&A 160 = 381/671 (57%)"],
  ],
  [
    ["AI 引荐流量", "AI referral traffic"],
    ["客人被 AI 推荐之后，真的点进你官网的有多少。推荐有没有变成访问。", "After an AI recommends you, how many customers actually arrive at your site."],
    ["来源是 AI 的访问数 ÷ 全部访问数（官网装采集后按来源域名识别，爬虫单独计数）", "AI-referred visits ÷ all visits (referrer-domain recognition after installing collection; crawlers counted separately)"],
    ["越高越好。部分 AI 会剥离来源标记，数字是下限；没装采集时标待测，不编数。", "Higher is better. Some AIs strip referrer markers, so figures are a floor; without collection it is not measured."],
    ["待测（公开诊断未在该行官网装采集）", "Not measured (public diagnosis; no collection on the bank's site)"],
  ],
  [
    ["环比变化", "Period-over-period change"],
    ["这一期和上一期比，提及、声量、位置涨了还是跌了。看改动有没有效果。", "This period versus the last: mention, voice and position up or down. Shows whether fixes worked."],
    ["近 7 天指标 − 前 7 天同口径指标，并标注两期样本量", "Last-7-days metric minus prior-7-days metric on the same basis, with both sample sizes"],
    ["提及、声量、首位涨是好事，平均位置降是好事。没有上一期就标待测，同轮波动不能冒充环比。", "Mention, voice and named-first rising is good; average position falling is good. No prior period means not measured; within-run swing is not period change."],
    ["待测（本轮是基线：提及 70.3%、声量 30.3%、位置 1.48、首位 41.3%、引用 0/671）", "Not measured (this run is the baseline: mention 70.3%, voice 30.3%, position 1.48, named-first 41.3%, citations 0/671)"],
  ],
];

export function renderMetricGlossary(lang = "zh", { id = "metric-glossary" } = {}) {
  const zh = lang !== "en";
  const i = zh ? 0 : 1;
  const head = zh
    ? ["指标", "这是什么", "怎么算", "怎么读", "本案例（某国有大行）"]
    : ["Metric", "What it is", "How it is computed", "How to read it", "This case (major state-owned bank)"];
  const rows = ROWS.map((row) => `<tr>${row.map((cell, j) => (j === 0
    ? `<th scope="row">${escapeText(cell[i])}</th>`
    : `<td>${escapeText(cell[i])}</td>`)).join("")}</tr>`).join("");
  return `<div class="home-monitor metric-glossary" id="${id}">
<h3>${zh ? "每个指标是什么意思" : "What each metric means"}</h3>
<p>${zh
    ? "每个指标五件事：叫什么、这是什么、怎么算、怎么读、本案例是多少。公式的分子分母都写清；标待测的是本轮算不出并写明原因，不是漏测。"
    : "Five things per metric: its name, what it is, how it is computed, how to read it, and this case's value. Numerators and denominators are spelled out; not-measured items say why instead of hiding."}</p>
<p class="table-scroll-hint">${zh ? "左右滑动看全表 →" : "Swipe sideways for the full table →"}</p><div class="home-table-wrap"><table class="home-table metric-glossary__table">
<thead><tr>${head.map((h) => `<th scope="col">${escapeText(h)}</th>`).join("")}</tr></thead>
<tbody>${rows}</tbody>
</table></div>
</div>`;
}
