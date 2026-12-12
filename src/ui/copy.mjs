import { LIMITS } from "../limits.mjs";
import { LABELS } from "../explain.mjs";

const minutes = LIMITS.windowMs / 60000;

function buyHref(tier) {
  const subject = encodeURIComponent(`澄见购买申请：${tier}`);
  const body = encodeURIComponent(`档位：${tier}\n网址：\n品牌：\n`);
  return `mailto:shadow_hh7@163.com?subject=${subject}&body=${body}`;
}

export function copy(lang) {
  const zh = lang !== "en";
  const labels = {
    ...LABELS[zh ? "zh" : "en"],
    passes: zh ? "已核对的项目" : "Items checked",
    technical: zh ? "基础技术检查" : "Basic technical check",
    content: zh ? "内容检查" : "Content check",
    unchecked: zh ? "未检查" : "Not checked",
    priority: zh ? "优先处理" : "Do first",
    review: zh ? "请你确认" : "Please confirm",
    optional: zh ? "可选优化" : "Optional",
    export: zh ? "导出本页报告" : "Export this page",
    back: zh ? "返回列表" : "Back to the list",
    copy: zh ? "复制" : "Copy",
    copied: zh ? "已复制" : "Copied",
    coverageLead: zh ? "下面只列出这次实际读到和没读到的地址，不是全站诊断。" : "Only the addresses this run read or failed to read are listed. This is not a whole-site diagnosis.",
    coverageFictional: zh ? "下面的地址是为了展示报告写的，没有抓取。" : "The addresses below are written to show the report. Nothing was fetched.",
    gotPages: zh ? "取得的内容页" : "Content pages obtained",
    gotFiles: zh ? "取得的配置文件" : "Config files obtained",
    missed: zh ? "没有取得" : "Not obtained",
    missedNone: zh ? "没有额外未取得的地址。" : "No further addresses were left unread.",
    noPages: zh ? "这次没有取得内容页。" : "No content page was obtained.",
    noFiles: zh ? "这次没有取得配置文件。" : "No config file was obtained.",
    noActions: zh ? "这次没有要展开的行动项。这不是全站诊断。" : "This run has no action items to open. That is not a whole-site diagnosis.",
    noExcerpt: zh ? "这次没有可引用的片段。" : "This run has no excerpt to quote.",
    fetched: zh ? "这次读过的地址" : "Addresses read this time",
    lockedHint: zh ? "证据、修改任务和草稿在完整报告里。" : "Evidence, the edit task, and the draft are in the full report.",
  };
  const quota = zh
    ? `一次最多读取 ${LIMITS.maxPages} 个公开地址（所查页面、robots.txt、sitemap、llms.txt，以及一个站内页）。这不是全站诊断。每个 IP 每 ${minutes} 分钟最多 ${LIMITS.maxChecksPerWindow} 次，复测也计入。免费结果最多展开 ${LIMITS.maxUnlocked} 条，其中 1 条带完整草稿。服务器不保存网址、正文或报告。`
    : `One run reads at most ${LIMITS.maxPages} public addresses (the page you submit, robots.txt, sitemap, llms.txt, and one internal page). That is not a whole-site diagnosis. Each IP gets ${LIMITS.maxChecksPerWindow} checks every ${minutes} minutes, and a re-check counts. The free result opens at most ${LIMITS.maxUnlocked} items, with one full draft. The server does not keep the URL, the page text, or the report.`;

  return {
    lang: zh ? "zh-Hans" : "en",
    labels,
    quota,
    meta: {
      title: zh ? "网站诊断与行动计划 · 澄见" : "Site diagnosis and action plan · Chengjian",
      description: zh
        ? "输入公开网址和你已有的事实，得到带证据的修改步骤。免费诊断有次数和页数限制。不承诺排名。配置了接口时，可以按你写的问题做一次提及采样。"
        : "Enter a public URL and facts you already have. Get edit steps with evidence. The free check is limited. No ranking promise. When an API is configured, one mention sample can be run from questions you write.",
    },
    nav: [
      { href: "#diagnose", label: zh ? "诊断" : "Check" },
      { href: "#can-do", label: zh ? "能做什么" : "What it does" },
      { href: "#scope", label: zh ? "范围" : "Scope" },
      { href: "#pricing", label: zh ? "价格" : "Pricing" },
      { href: "#faq", label: zh ? "问答" : "FAQ" },
    ],
    wallTitle: zh ? "这些产品的标志" : "These product marks",
    wallCaption: zh
      ? "带令牌的产品，诊断只核对 robots.txt 对根路径 / 的规则：OpenAI、Claude、Perplexity、Gemini（Google-Extended）、豆包（Bytespider）、Meta、Apple、Amazon、Cohere、Common Crawl。这不是排名，也不代表它们会引用你。OpenAI、DeepSeek、Kimi、豆包、通义在配置了密钥时，可以按你写的问题各采样一次 API 回答，请求里没有启用联网搜索。"
      : "For products with a crawler token, the diagnosis only reads the robots.txt rule for /: OpenAI, Claude, Perplexity, Gemini (Google-Extended), Doubao (Bytespider), Meta, Apple, Amazon, Cohere, and Common Crawl. That is not a ranking, and it does not mean they cite you. When a key is configured, OpenAI, DeepSeek, Kimi, Doubao, and Qwen can each be asked once per question you write. Those requests do not turn on web search.",
    wallGap: zh
      ? "Grok、Bing、NAVER、文心一言和 Google 的标志只作识别，这次不核对其爬虫。Google-Extended 不控制 AI Overviews。文心一言没有列入这次的采样接口。"
      : "The marks for Grok, Bing, NAVER, ERNIE, and Google are shown for recognition only. Their crawlers are not checked. Google-Extended does not control AI Overviews. ERNIE is not one of the sampling APIs.",
    featuresTitle: zh ? "能做什么" : "What this check can do",
    featuresLead: zh
      ? "对一个公开网址，读页面和几个配置文件，把查得到的项目写成修改步骤，并给出页面就绪度。读不到的标成待验证，不计分。下面带「立即体验」的是这次真能做的；标成「计划中」的需要向 AI 产品提问或读取服务器日志，当前不做，也没有示例结果。"
      : "For one public URL, it reads the page and a few config files, writes edit steps for what it could see, and gives a page-readiness score. Unread items stay unverified and are left out of the score. Cards marked Try it are what this version does. Cards marked Planned would need queries to AI products or server logs. Those are not run, and there are no sample results.",
    featureTry: zh ? "立即体验 →" : "Try it →",
    featurePlanned: zh ? "计划中" : "Planned",
    features: [
      {
        id: "crawlers",
        live: true,
        title: zh ? "AI爬虫抓取检测" : "AI crawler rule check",
        detail: zh ? "看 robots.txt 对根路径 / 有没有禁止这些爬虫令牌。" : "Reads whether robots.txt blocks these crawler tokens on /.",
      },
      {
        id: "score",
        live: true,
        title: zh ? "页面就绪度评分" : "Page-readiness score",
        detail: zh ? "已验证的检查折成 0–100，读不到的不计分。" : "Verified checks become 0–100. Unread items are left out.",
      },
      {
        id: "structure",
        live: true,
        title: zh ? "页面结构检查" : "Page structure check",
        detail: zh ? "看标题、简介、主标题、问答原文和结构化数据是否写在静态 HTML 里。" : "Checks title, summary, heading, question text, and structured data in the static HTML.",
      },
      {
        id: "tech",
        live: true,
        title: zh ? "网站地图与正本网址" : "Site map and canonical URL",
        detail: zh ? "看 sitemap 能不能读，canonical 是否写成一个网址。" : "Checks that the site map can be read and the canonical is written as a URL.",
      },
      {
        id: "export",
        live: true,
        title: zh ? "报告导出与复测对比" : "Export and compare",
        detail: zh ? "在这台浏览器里打印、下载 JSON，或对照上次报告。" : "Print, download JSON, or compare with a previous report in this browser.",
      },
      {
        id: "rank",
        live: true,
        href: "#monitor",
        title: zh ? "提及采样" : "Mention sample",
        detail: zh ? "按你写的问题，向勾选的接口各问一次，看回答里有没有品牌原文。不是排名。" : "Asks each selected API once per question you wrote, and looks for the brand text. Not a ranking.",
      },
      {
        id: "brand",
        live: true,
        href: "#monitor",
        title: zh ? "品牌词查询" : "Brand-term sample",
        detail: zh ? "用你填的品牌和别名做原文核对。不是各平台的提及率排名。" : "Checks the brand and aliases you typed as literal text. Not a mention-rate ranking.",
      },
      {
        id: "cite",
        live: false,
        title: zh ? "AI引用来源查询" : "AI citation lookup",
        detail: zh ? "需要读取 AI 回答里的引用。当前不做。" : "Would require reading citations inside AI answers. Not done.",
      },
      {
        id: "fakebot",
        live: false,
        title: zh ? "真假爬虫识别" : "Real-or-fake crawler check",
        detail: zh ? "需要服务器访问日志。当前只读 robots.txt。" : "Would require server access logs. This check only reads robots.txt.",
      },
      {
        id: "prompts",
        live: false,
        title: zh ? "提示词挖掘" : "Prompt mining",
        detail: zh ? "不会根据描述生成提问词。当前不做。" : "Does not invent questions from a description. Not done.",
      },
      {
        id: "intent",
        live: false,
        title: zh ? "提问意图分析" : "Question-intent analysis",
        detail: zh ? "不做语义意图归类。当前不做。" : "Does not classify the intent behind a question. Not done.",
      },
      {
        id: "sentiment",
        live: false,
        title: zh ? "品牌情感分析" : "Brand-sentiment analysis",
        detail: zh ? "不分析 AI 回答里的情绪。当前不做。" : "Does not score emotion in AI answers. Not done.",
      },
    ],
    menu: zh ? "菜单" : "Menu",
    skip: zh ? "跳到诊断" : "Skip to the check",
    hero: {
      eyebrow: "澄见",
      title: zh ? "看清网站问题，把修改落到页面。" : "See the problem, and put the edit on the page.",
      lede: zh
        ? "先做基础技术检查。业务描述、目标客户和重点问题留到你想要内容建议时再填。"
        : "Start with the basic technical check. Add a description, audience, and questions only when you want content suggestions.",
      promise: zh
        ? "公开页面检查不承诺排名。提及采样是另一次提问，只在配置了接口时开放。"
        : "The public-page check does not promise rankings. Mention sampling is a separate ask, and only when an API is configured.",
    },
    steps: zh
      ? ["写下网址和事实", "读取公开页面", "生成行动卡", "你自己改页面", "再测一次"]
      : ["Write the URL and the facts", "Read public pages", "Write the action cards", "You edit the site", "Check again"],
    form: {
      url: zh ? "网址" : "URL",
      description: zh ? "业务描述（可选，做内容建议时才填）" : "Business description (optional, only for content suggestions)",
      audience: zh ? "目标客户（可选）" : "Target customers (optional)",
      questions: zh ? "重点问题（可选）" : "Questions to emphasize (optional)",
      urlHint: "https://example.com/",
      descriptionHint: zh ? "用你能负责的事实说明你提供什么。不要写做不到的承诺。" : "State what you offer in facts you can stand behind. Do not promise what you cannot do.",
      audienceHint: zh ? "例如：采购办公用品的行政人员" : "Example: people who buy office supplies",
      questionsHint: zh ? "每行一个问题，最多 5 个" : "One question per line, up to 5",
      submit: zh ? "开始基础检查" : "Start the basic check",
      sample: zh ? "查看虚构示例" : "View the fictional sample",
      busy: zh ? "正在读取…" : "Reading…",
    },
    honestyTitle: zh ? "这次诊断不能说明什么" : "What this check cannot say",
    honesty: zh
      ? [
          "没有接入搜索数据，所以不判断真实搜索表现、排名或流量。",
          "诊断本身不去问 AI。提及采样是另一张表：只向你勾选的、并且已经配置密钥的接口各问一次，不启用联网搜索，也不等于 App 里的回答。没有密钥时写明暂未开放。",
        ]
      : [
          "There is no search-data connection, so this check does not judge real search performance, rankings, or traffic.",
          "The diagnosis itself does not ask an AI. Mention sampling is a separate form: each API you tick, and only if a key is configured, is asked once, with web search left off. That is not the answer in the app. If no key is configured, the page says sampling is not open.",
        ],
    scopeTitle: zh ? "当前版本做什么" : "What this version does",
    scopeBody: zh
      ? "只看公开网页上已经写出来的内容。不登录后台，也不运行网页里的程序。并把这些检查项折算成 0–100 的页面就绪度分数，读不到的项目不计分。分数不是排名预测。"
      : "It only looks at what is already written on the public page. It does not log in, and it does not run the page's programs. The checks are also rolled into a 0–100 page-readiness score. Items that could not be read are left out of the score. It is not a ranking prediction.",
    scopeItems: zh
      ? [
          "网页标题和简介写清楚没有",
          "页面最显眼的大标题在不在",
          "搜索引擎和 AI 能不能顺利读到你的页面",
          "网站地图是否完整、能不能读",
          "有没有关于、联系或隐私的入口",
          "你补充的客户和问题，页面上有没有原话",
        ]
      : [
          "Whether the page title and short summary are clear",
          "Whether the page has one obvious main heading",
          "Whether search engines and AI can read the page",
          "Whether the site map is present and readable",
          "Whether there is an about, contact, or privacy link",
          "Whether the customer and questions you add appear in the page's own words",
        ],
    scopeNote: zh
      ? "专业说法会放在括号或详情里。缺证据就标成待验证，不会把猜测说成已经证实。"
      : "Technical names stay in parentheses or in the detail. If the evidence is missing, the item stays unverified.",
    refuseTitle: zh ? "当前版本不支持这类任务" : "This version does not support that task",
    refuseGloss: "",
    refuseItems: zh
      ? ["排名或流量承诺", "虚假评价或垃圾外链"]
      : ["A promise of rankings or traffic", "Fake reviews or spam links"],
    checksTitle: zh ? "结果里的三种判断" : "Three kinds of judgment",
    checkItems: zh
      ? [
          ["已验证发现", "页面或文件里能指出位置的事实。"],
          ["推测性建议", "可以改，但不是失败，也不代表影响排名。"],
          ["待验证", "这次没有读到足够证据，不能下结论。"],
        ]
      : [
          ["Verified finding", "A fact with a location in a page or file."],
          ["Inferred suggestion", "Optional. Not a failure, and not a ranking effect."],
          ["Not yet verified", "This run did not get enough evidence to conclude."],
        ],
    pricingTitle: zh ? "价格" : "Pricing",
    pricingNote: zh
      ? "目前没有在线支付。三档都不承诺排名。自助检查仍然可以直接做，有次数限制。支持只覆盖怎么使用和故障，不包含不限次数的代改。"
      : "There is no online payment. None of the three plans promises a ranking. The self-serve check is still available, with a usage limit. Support covers use and faults, not unlimited rewriting.",
    buyLabel: zh ? "申请购买" : "Request to buy",
    plans: [
      {
        name: zh ? "按次诊断" : "Per-check diagnosis",
        tier: "按次诊断",
        price: zh ? "¥680 / 次" : "¥680 per check",
        priceNote: zh ? "海外 $99" : "$99 outside China",
        featured: false,
        items: zh
          ? ["完整诊断和全部行动卡", "一次提及采样", "30 天内一次复测", "不承诺排名"]
          : ["The full diagnosis and every action card", "One mention sample", "One re-check within 30 days", "No ranking promise"],
      },
      {
        name: zh ? "专业版" : "Professional",
        tier: "专业版",
        price: zh ? "¥1,980 / 月" : "¥1,980 per month",
        priceNote: zh ? "海外 $279" : "$279 outside China",
        featured: true,
        items: zh
          ? ["面向代运营、建站公司和顾问", "给自己的客户生成带分值的诊断报告", "每月 20 份报告，可换成自己的品牌（白标）", "含提及采样", "没有定时监测，提及采样只是当场各问一次", "批量网址：计划中", "历史记录：计划中", "定期复测：计划中", "不承诺排名"]
          : ["For agencies, site builders, and consultants", "Scored diagnosis reports for your own clients", "20 reports a month, with your own brand (white label)", "Includes mention sampling", "No scheduled monitoring. A mention sample asks once, on the spot", "Batch URLs: planned", "History: planned", "Scheduled re-checks: planned", "No ranking promise"],
      },
      {
        name: zh ? "终极提升版" : "Full improvement",
        tier: "终极提升版",
        price: zh ? "¥3,980 / 次" : "¥3,980 per engagement",
        priceNote: zh ? "海外 $559" : "$559 outside China",
        featured: false,
        items: zh
          ? ["包含按次诊断的全部内容", "五个 AI 接口的提及采样", "针对重点页面的改写稿（最多 5 页）", "30 天内两次复测", "一份书面的提升路线图", "不承诺排名"]
          : ["Everything in the per-check diagnosis", "Mention samples across five AI APIs", "Rewrites for priority pages (up to 5)", "Two re-checks within 30 days", "A written improvement roadmap", "No ranking promise"],
      },
    ].map((plan) => ({ ...plan, buy: buyHref(plan.tier) })),
    faqTitle: zh ? "问答" : "FAQ",
    faq: zh
      ? [
          ["这个工具做什么？", "你给一个公开网址。工具去看那几页公开内容，告诉你标题、简介、大标题和能不能被读到，并写成你可以自己改的步骤。改页面的是你。"],
          ["它不做什么？", "不判断你现在排第几，也不承诺排名。提及采样不是排名，也没有定时任务。"],
          ["为什么有的结果被锁住？", `免费结果最多展开 ${LIMITS.maxUnlocked} 条，并且只给 1 条完整草稿。其余只显示问题名称。解锁完整报告尚未开放，按钮不会进入付款。`],
          ["会保存我的网址和页面吗？", "诊断不保存网址和正文。提及采样会把品牌名和问题发给你勾选的接口，服务器不保存。日志不记录这些内容。速率限制只在内存里保留 IP 和时间，重启就没有了。"],
          ["虚构示例是客户案例吗？", "不是。甲乙灯具是编来演示报告和复测对照的，没有抓取，也没有真实测量。"],
          ["免费、按次、订阅有什么区别？", "免费检查仍可直接用，有次数限制。按次诊断 ¥680 / 次（海外 $99），含完整诊断、全部行动卡、一次提及采样和 30 天内一次复测。专业版 ¥1,980 / 月（海外 $279），每月 20 份可换成自己品牌的报告，并含提及采样；批量网址、历史记录和定期复测是计划中。终极提升版 ¥3,980 / 次（海外 $559），另含五个接口的提及采样、最多 5 页改写稿、30 天内两次复测和一份书面路线图。三档都不承诺排名。没有在线支付，用「申请购买」发邮件。没有定时监测。"],
        ].map(([q, a]) => ({ q, a }))
      : [
          ["What does the tool do?", "You give a public URL. It reads those public pages and tells you whether the title, summary, and main heading are clear, and whether the page can be read. You make the edits."],
          ["What does it not do?", "It does not say what rank you have, and it does not promise rankings. A mention sample is not a ranking, and nothing runs on a schedule."],
          ["Why are some results locked?", `The free result opens at most ${LIMITS.maxUnlocked} items and includes one full draft. The rest show only the issue name. Unlocking the full report is not open, and the button does not go to a checkout.`],
          ["Do you store the URL or the page?", "The diagnosis does not store the URL or the page text. A mention sample sends the brand name and questions to the APIs you tick, and the server does not store them. Logs leave that text out. The rate limit keeps an IP and timestamps in memory, and that disappears on restart."],
          ["Is the fictional sample a client?", "No. Jia-Yi Lighting (甲乙灯具) is invented to show the report and the before/after view. Nothing was fetched and nothing was measured."],
          ["What is the difference between free, per check, and subscription?", "The free check is still available, with a usage limit. Per-check diagnosis is ¥680 ($99), with the full diagnosis, every action card, one mention sample, and one re-check within 30 days. Professional is ¥1,980 a month ($279): 20 white-label reports a month, plus mention sampling. Batch URLs, history, and scheduled re-checks are planned. Full improvement is ¥3,980 ($559), and adds mention samples on five AI APIs, rewrites for up to 5 pages, two re-checks within 30 days, and a written roadmap. None of the three promises a ranking. There is no online payment; use Request to buy. There is no scheduled monitoring."],
        ].map(([q, a]) => ({ q, a })),
    comingTitle: zh ? "即将开放" : "Coming later",
    comingBody: zh
      ? "在线支付还没有接通。购买请用价格区的「申请购买」发邮件。批量网址、历史记录和定期复测仍是计划中。这里不收款，也不收集支付信息。没有定时监测。"
      : "Online payment is not connected. To buy, use Request to buy in the pricing section. Batch URLs, history, and scheduled re-checks are still planned. This section does not take payment and does not collect payment details. There is no scheduled monitoring.",
    monitorTitle: zh ? "提及采样" : "Mention sample",
    monitorLead: zh
      ? "每个问题向每个勾选的接口问一次。看回答原文里有没有你写的品牌、别名、竞品和域名。不是排名，也没有联网搜索。"
      : "Each question is asked once of each API you tick. The check looks for the brand, aliases, competitors, and domain as literal text. It is not a ranking, and web search is off.",
    monitorClosed: zh ? "监测暂未开放" : "Sampling is not open yet",
    monitorLimit: zh ? "这段时间里的采样次数已用完。请稍后再试。" : "You have used the sampling runs for this window. Try again later.",
    contactTitle: zh ? "申请人工诊断报告" : "Request a human-written diagnosis",
    contactBody: zh
      ? "自助检查不用等人。如果要一份人工整理的诊断报告，用邮件写下品牌、网址和想查的问题。这里不收款。"
      : "The self-serve check does not wait on anyone. For a diagnosis written by a person, email the brand, the URL, and the questions you want checked. Nothing here takes payment.",
    contactMail: `mailto:shadow_hh7@163.com?subject=${encodeURIComponent("澄见诊断申请")}&body=${encodeURIComponent("来源：网站\n品牌：\n网址：\n想查的问题：\n")}`,
    monitor: {
      brand: zh ? "品牌" : "Brand",
      aliases: zh ? "别名（最多 4 个，用逗号或换行分开）" : "Aliases (up to 4, commas or new lines)",
      aliasesHint: zh ? "例如：品牌英文名" : "Example: an English name",
      competitors: zh ? "竞品（最多 3 个）" : "Competitors (up to 3)",
      competitorsHint: zh ? "用逗号或换行分开" : "Commas or new lines",
      domain: zh ? "域名（可选）" : "Domain (optional)",
      questions: zh ? "问题（1 到 3 个，每行一个）" : "Questions (1 to 3, one per line)",
      questionsHint: zh ? "每个问题最多 120 字" : "Each question up to 120 characters",
      providers: zh ? "接口（最多 3 个）" : "APIs (up to 3)",
      submit: zh ? "开始采样" : "Run the sample",
      privacy: zh
        ? "品牌名和问题会发给你勾选的接口。服务器不保存。每个 IP 每 10 分钟最多 2 次。"
        : "The brand name and questions are sent to the APIs you tick. The server does not store them. Each IP gets 2 runs every 10 minutes.",
      missing: zh ? "未取得回答" : "No answer received",
      mentioned: zh ? "提到" : "Mentioned",
      notMentioned: zh ? "未提到" : "Not mentioned",
      cited: zh ? "引用了域名" : "Domain cited",
      notCited: zh ? "未引用域名" : "Domain not cited",
      summaryMention: zh ? "提及" : "Mentions",
      summaryCite: zh ? "引用域名" : "Domain cited",
      asked: zh ? "提问" : "Asked",
      question: zh ? "问题" : "Question",
      mention: zh ? "提及" : "Mention",
      domainCol: zh ? "域名" : "Domain",
      competitorsCol: zh ? "竞品" : "Competitors",
      excerpt: zh ? "摘录" : "Excerpt",
      preview: zh ? "回答预览" : "Answer preview",
      searchOff: zh ? "未启用联网搜索" : "Web search off",
      monitorTitle: zh ? "提及采样" : "Mention sample",
    },
    footer: {
      product: zh ? "网站诊断与行动计划" : "Site diagnosis and action plan",
      privacy: zh
        ? "诊断不保存网址、页面正文或报告。提及采样会把品牌名和问题发给你勾选的 AI 接口，服务器不保存这些内容。这里不收款。"
        : "The diagnosis does not store the URL, page text, or report. A mention sample sends the brand name and questions to the AI APIs you tick, and the server does not store them. Nothing here takes payment.",
    },
    resultTitle: zh ? "本次检查完成" : "This check is complete",
    resultReminder: zh
      ? "下面不是搜索排名。提及采样在另一张表，只是一次 API 提问，不是排名。"
      : "What follows is not a ranking. Mention sampling is the other form: one API ask, not a ranking.",
    partial: zh
      ? "已达到本次的页数或时间上限，没有继续抓更多地址。未读到的项目不会被写成“缺失”。"
      : "This run hit the page or time cap and did not fetch more addresses. Unread items are not reported as missing.",
    sampleLink: zh ? "虚构示例" : "Fictional sample",
    phaseBefore: zh ? "诊断时" : "First check",
    phaseAfter: zh ? "复测后" : "After re-check",
    recheck: zh ? "复测（计入免费次数）" : "Re-check (counts as a free run)",
    recheckNote: zh
      ? "对照发生在这台浏览器里。服务器没有保存上一次。"
      : "The comparison happens in this browser. The server did not keep the previous run.",
    gone: zh ? "已消失" : "Gone",
    still: zh ? "仍在" : "Still present",
    print: zh ? "打印或存为 PDF" : "Print or save as PDF",
    downloadJson: zh ? "下载报告（JSON）" : "Download report (JSON)",
    importCompare: zh ? "导入上次报告对比" : "Import a previous report to compare",
    importBad: zh ? "这不是澄见导出的报告文件。" : "This is not a Chengjian report file.",
    compareTitle: zh ? "与上次报告对比" : "Compared with the previous report",
    errors: {
      "bad-url": zh
        ? "这个网址不能诊断。只接受默认端口上的公开 http(s) 地址，不能是内网、本机，也不能在查询参数里带访问令牌。"
        : "This URL cannot be checked. Only public http(s) on the default port is accepted. Private hosts, loopback, and query tokens are refused.",
      blocked: zh ? "这个地址指向内网、本机或被拒绝的主机。没有发起抓取。" : "This address points at a private, loopback, or refused host. Nothing was fetched.",
      dns: zh ? "没有解析到可用的公网地址。" : "No public address could be resolved.",
      timeout: zh ? "读取超时。没有保存任何内容。" : "The read timed out. Nothing was stored.",
      unreachable: zh ? "连接失败。没有保存任何内容。" : "The connection failed. Nothing was stored.",
      redirects: zh ? "重定向次数过多，已停止。" : "Too many redirects. The check stopped.",
      "rate-limit": zh ? "已达到这段时间里的免费次数。请稍后再试。" : "You have used the free runs for this window. Try again later.",
      budget: zh ? "今天的采样次数已用完。" : "Today's sampling budget is used up.",
      "monitor-input": zh
        ? "请填写品牌（不超过 40 字）、1 到 3 个问题（每个不超过 120 字），别名最多 4 个，竞品最多 3 个，并勾选最多 3 个已开放的接口。"
        : "Enter a brand (up to 40 characters), 1 to 3 questions (each up to 120 characters), at most 4 aliases and 3 competitors, and tick at most 3 open APIs.",
      "bad-input": zh
        ? `请填写一个公开网址。业务描述、目标客户和重点问题是可选的第二步；如果填写，描述至少 ${LIMITS.descriptionMin} 个字，问题最多 ${LIMITS.maxQuestions} 个。`
        : `Enter a public URL. Description, audience, and questions are an optional second step. If you include them, the description needs at least ${LIMITS.descriptionMin} characters and there can be at most ${LIMITS.maxQuestions} questions.`,
      "too-large-request": zh ? "提交的内容太长。" : "The submission is too long.",
      origin: zh ? "请求来源与本页不一致。" : "The request origin does not match this page.",
    },
    progressReading: zh ? "正在读取公开页面" : "Reading public pages",
  };
}
