import { LIMITS } from "../limits.mjs";
import { LABELS } from "../explain.mjs";
import { money, ONCE, onceCard, planCard, planComparison, PLANS } from "../plans.mjs";

function buyHref(lang) {
  return `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/#checklist`;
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
    ? "免费 3 次/天，约 1 分钟出结果，只为当次检测用，不存到账号。"
    : "Free, 3 checks a day. About 1 minute. Used only for this check, not saved to an account.";

  return {
    lang: lang === "tw" ? "zh-Hant" : zh ? "zh-Hans" : "en",
    labels,
    quota,
    meta: {
      title: zh ? "澄见免费 AI 提及检测：四家实测 · 澄见" : "Free AI mention check across four AIs · Chengjian",
      description: zh
        ? "填品牌名和网址，约 1 分钟实测 DeepSeek、豆包、通义千问、智谱 GLM 有没有提到你的品牌，并检查页面能不能被 AI 读懂。免费 3 次/天，不用注册。"
        : "Enter your brand name and URL. In about 1 minute, see whether DeepSeek, Doubao, Qwen, and Zhipu GLM mention your brand, plus whether AI can read your page. Free, 3 checks a day, no account.",
    },
    nav: [
      { id: "home", href: `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/`, label: zh ? "首页" : "Home" },
      { id: "case", href: `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/case/bank`, label: zh ? "真实案例" : "Real case" },
      { id: "methodology", href: `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/methodology`, label: zh ? "方法论" : "Methodology" },
      { id: "pricing", href: `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/pricing`, label: zh ? "定价" : "Pricing" },
      { id: "tools", href: `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/tools`, label: zh ? "工具" : "Tools" },
      { id: "login", href: `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/login`, label: zh ? "登录" : "Sign in" },
      { id: "register", href: `${lang === "en" ? "/en" : lang === "tw" ? "/tw" : ""}/register`, label: zh ? "注册" : "Register" },
    ],
    wallTitle: zh ? "覆盖这些 AI 搜索和大模型" : "Covers these AI search tools and models",
    wallCaption: "",
    wallGap: "",
    featuresTitle: zh ? "能做什么" : "What this check can do",
    featuresLead: zh
      ? "选一项，看看 AI 怎么说你的品牌，以及页面上该改哪一句。"
      : "Pick one. See how AI talks about your brand, and which sentence on the page to change.",
    featureGroupAsk: zh ? "问 AI，看它怎么说你的品牌" : "Ask an AI how it talks about your brand",
    featureGroupPage: zh ? "查页面，看 AI 能不能读懂" : "Check the page: can AI read it",
    featureTry: zh ? "立即体验 →" : "Try it →",
    featurePlanned: zh ? "立即体验" : "Try it",
    features: [
      {
        id: "geo",
        group: "ask",
        live: true,
        href: "#geo",
        title: zh ? "GEO排名查询" : "Appearance in AI answers",
        detail: zh ? "同一个问题多问几次，看你的品牌出现几次，排在竞品前面还是后面。" : "Asks the same question a few times, and shows how often your brand appears, ahead of a competitor or behind.",
      },
      {
        id: "brand",
        group: "ask",
        live: true,
        href: "#monitor",
        title: zh ? "AI品牌词查询" : "Brand-term check",
        detail: zh ? "用买家会问的那句话问一次，看回答里有没有你的品牌。" : "Asks the question a buyer would ask, and shows whether your brand is in the answer.",
      },
      {
        id: "cite",
        group: "ask",
        live: true,
        href: "#citations",
        title: zh ? "AI引用页面查询" : "Cited pages",
        detail: zh ? "看 AI 回答时引用了哪些网页，有没有你的网站。" : "Shows which pages an AI cites, and whether any of them are yours.",
      },
      {
        id: "crawlers",
        group: "page",
        live: true,
        href: "#crawlers",
        title: zh ? "AI爬虫抓取检测" : "AI crawler check",
        detail: zh ? "看这些 AI 爬虫能不能打开你的首页，以及网站有没有把它们挡在外面。" : "Checks whether these AI crawlers can open your homepage, and whether the site blocks them.",
      },
      {
        id: "fakebot",
        group: "page",
        live: true,
        href: "#botcheck",
        title: zh ? "AI真假爬虫识别" : "Real or fake crawler",
        detail: zh ? "贴一个 IP 或几行访问记录，看是不是这些公司自己的爬虫。" : "Paste an IP or a few visit lines, and see whether it is that company's own crawler.",
      },
      {
        id: "prompts",
        group: "ask",
        live: true,
        href: "#prompts",
        title: zh ? "AI提示词挖掘" : "Question ideas",
        detail: zh ? "写出 20 个买家可能会问 AI 的问题。这不是搜索热度。" : "Writes 20 questions a buyer might ask an AI. This is not search popularity.",
      },
      {
        id: "intent",
        group: "ask",
        live: true,
        href: "#intent",
        title: zh ? "AI提问词意图分析" : "Question intent",
        detail: zh ? "看买家是在找资料、做比较、想下单，还是在找你们官网，并告诉你该改哪类页面。" : "Sees whether a buyer wants facts, a comparison, a purchase, or your site, and which page to edit.",
      },
      {
        id: "sentiment",
        group: "ask",
        live: true,
        href: "#sentiment",
        title: zh ? "AI品牌情感分析" : "Brand sentiment",
        detail: zh ? "看 AI 提到你品牌时，是在夸、平平带过，还是在批评。" : "Shows whether the mention of your brand is praise, a passing note, or criticism.",
      },
      {
        id: "score",
        group: "page",
        live: true,
        title: zh ? "页面就绪度评分" : "Page-readiness score",
        detail: zh ? "给网页打 0 到 100 分，先告诉你该改哪几处。" : "Scores the page from 0 to 100, and shows what to fix first.",
      },
      {
        id: "structure",
        group: "page",
        live: true,
        title: zh ? "页面结构检查" : "Page structure check",
        detail: zh ? "看标题、简介和大标题写清楚没有，买家能不能一眼看懂。" : "Checks whether the title, summary, and main heading are clear enough for a buyer.",
      },
      {
        id: "tech",
        group: "page",
        live: true,
        title: zh ? "网站地图与正本网址" : "Site map and canonical URL",
        detail: zh ? "看网站地图齐不齐，页面有没有指到正确的网址。" : "Checks that the site map is there, and that the page points at the right address.",
      },
      {
        id: "export",
        group: "page",
        live: true,
        title: zh ? "报告导出与复测对比" : "Export and compare",
        detail: zh ? "把报告打印下来，或和上次对照，看改了什么。" : "Print the report, or compare it with last time and see what changed.",
      },
    ],
    menu: zh ? "菜单" : "Menu",
    skip: zh ? "跳到诊断" : "Skip to the check",
    hero: {
      eyebrow: zh ? "12 个行业的 AI 搜索可见度监测" : "AI search visibility monitoring for 12 industries",
      title: zh ? "客户问 AI 买什么，AI 会说起你吗？" : "When a buyer asks an AI what to buy, does it say your name?",
      mark: zh ? "你" : "your",
      lede: zh
        ? "想要修改建议时，再写你们是做什么的、卖给谁、买家常问什么。"
        : "Add what you sell, who buys it, and what buyers ask, when you want edit suggestions.",
      promise: zh
        ? "填品牌名和网址，约 1 分钟，实测 DeepSeek、豆包、通义千问、智谱 GLM 有没有提到你的品牌，并看到页面能不能被 AI 读懂、先改哪一句。"
        : "Enter your brand name and URL. In about 1 minute, see whether DeepSeek, Doubao, Qwen, and Zhipu GLM mention your brand, and whether AI can read your page.",
      notes: zh ? "免费 3 次/天 · 不用注册 · 只为当次检测用，不存到账号" : "Free, 3 checks a day · no account · used only for this check, not saved to an account",
    },
    homeSteps: zh
      ? [
          ["01", "填品牌名和网址", "不用注册，也不用提前准备。"],
          ["02", "看四家 AI 有没有提到你", "DeepSeek、豆包、通义千问、智谱 GLM 各问一次；没测到的会明说未测。"],
          ["03", "照着改页面", "页面检查告诉你先改哪一句，每条都写清问题、影响和改法。"],
        ]
      : [
          ["01", "Enter brand name and URL", "No account, and nothing to prepare first."],
          ["02", "See whether four AIs mention you", "DeepSeek, Doubao, Qwen, and Zhipu GLM are each asked once; any not measured is labeled as such."],
          ["03", "Follow the page edit", "The page check shows which sentence to change first, with the problem, impact, and fix."],
        ],
    steps: zh
      ? ["写下网址和事实", "读取公开页面", "生成行动卡", "你自己改页面", "再测一次"]
      : ["Write the URL and the facts", "Read public pages", "Write the action cards", "You edit the site", "Check again"],
    form: {
      brand: zh ? "品牌名" : "Brand name",
      brandHint: zh ? "例如：甲乙灯具（最多 40 字，我们拿回答去核对有没有提到你）" : "Example: Acme Lighting (up to 40 characters; we check the answers for mentions of it)",
      url: zh ? "网址" : "URL",
      description: zh ? "你们是做什么的（选填）" : "What you sell (optional)",
      audience: zh ? "卖给谁（选填）" : "Who buys it (optional)",
      questions: zh ? "买家常问什么（选填）" : "What buyers ask (optional)",
      urlHint: "https://example.com/",
      descriptionHint: zh ? "用你能负责的事实写，例如：广东的 LED 灯具工厂，做出口，有认证。" : "Facts you can stand behind. Example: an LED lighting factory in Guangdong that exports and holds certificates.",
      audienceHint: zh ? "例如：海外工程采购" : "Example: overseas project buyers",
      questionsHint: zh ? "每行一个问题，最多 5 个。第一个问题会拿去问 AI；不填就用一句通用的买家问题问" : "One question per line, up to 5. The first one is asked to the AIs; leave it blank and a general buyer question is asked instead",
      submit: zh ? "开始免费检测" : "Start the free check",
      sample: zh ? "先看真实案例：某国有大行" : "See the real case first",
      busy: zh ? "正在读取…" : "Reading…",
    },
    honestyTitle: zh ? "这次诊断不能说明什么" : "What this check cannot say",
    honesty: zh
      ? [
          "看的是网页好不好被读懂，不是你现在排第几。",
          "一次回答只代表这一次。过阵子再问，可能不一样。",
          "改完页面要等一阵，再看有没有变化。",
        ]
      : [
          "It shows whether the page is easy to understand. It does not say what rank you have.",
          "One answer is only that one time. Ask again later and it can change.",
          "After you edit the page, wait, then look again.",
        ],
    scopeTitle: zh ? "免费检测看什么" : "What the free check looks at",
    scopeBody: zh
      ? "先拿一个买家问题实测 DeepSeek、豆包、通义千问、智谱 GLM 有没有提到你的品牌，再看公开网页能不能被 AI 读懂，不登录后台。页面检查打成 0 到 100 分，分数不是排名预测。"
      : "It asks DeepSeek, Doubao, Qwen, and Zhipu GLM one buyer question to see whether they mention your brand, then checks whether AI can read your public page. It does not log in. The page score is not a ranking prediction.",
    scopeItems: zh
      ? [
          "四家 AI 的回答里有没有你的品牌",
          "网页标题和简介写清楚没有",
          "页面最显眼的大标题在不在",
          "搜索引擎和 AI 能不能顺利读到你的页面",
          "网站地图是否完整、能不能读",
          "有没有关于、联系或隐私的入口",
          "你补充的客户和问题，页面上有没有原话",
        ]
      : [
          "Whether the four AIs mention your brand",
          "Whether the page title and short summary are clear",
          "Whether the page has one obvious main heading",
          "Whether search engines and AI can read the page",
          "Whether the site map is present and readable",
          "Whether there is an about, contact, or privacy link",
          "Whether the customer and questions you add appear in the page's own words",
        ],
    scopeNote: zh
      ? "这次没读到的，就标成待验证，不会把猜测说成已经看过。"
      : "If this visit could not read it, the item stays unverified. A guess is not treated as a fact.",
    refuseTitle: zh ? "当前版本不支持这类任务" : "This version does not support that task",
    refuseGloss: "",
    refuseItems: zh
      ? ["排名或流量承诺", "虚假评价或垃圾外链"]
      : ["A promise of rankings or traffic", "Fake reviews or spam links"],
    checksTitle: zh ? "结果里的三种判断" : "Three kinds of judgment",
    checkItems: zh
      ? [
          ["已经看到的", "页面上能指出来的事实。"],
          ["可以改的建议", "可以改，但不是必须改的错误。"],
          ["待验证", "这次没读到，先不下结论。"],
        ]
      : [
          ["What we could see", "A fact you can point to on the page."],
          ["A suggestion", "Worth editing, but not a mistake you must fix."],
          ["Not yet verified", "This visit could not read it, so there is no conclusion."],
        ],
    pricingTitle: zh ? "价格" : "Pricing",
    pricingNote: zh
      ? "登录后在账户页选档付款：美元默认走 Creem（由 Creem 作为销售方收款），人民币可对公转账（微信支付 / 支付宝开通后会在账户页出现）。渠道没配置好时页面会明确提示，不会扣款。也可以先在首页留资，我们会联系你。免费检测可以直接做。问题数（16 / 120 / 403 / 1,000）按 2 家中文 AI、每天查、每题问 3 次估算，每题每月约 124 个额度；选更多或更贵的 AI，问题数相应减少。额度按 AI 加权（中文 AI 1、联网 AI 2–4），每题问 3 次按 2 倍计；采集方式见方法论页。"
      : "Sign in and pay on your account page: USD through Creem by default (Creem is the seller of record), CNY by bank transfer (WeChat Pay / Alipay will appear there once open). If a channel is not configured, the page says so and nothing is charged. Or leave your contact details on the homepage and we will reach out. The free check is ready to use. Question counts (16 / 120 / 403 / 1,000) are estimated on 2 Chinese AIs checked daily, 3 samples per question, about 124 credits per question a month; more or pricier AIs mean fewer questions. Credits are weighted by AI (Chinese AIs 1, search-backed AIs 2-4); 3 samples count as 2x. See the methodology page for how we collect answers.",
    buyLabel: zh ? "申请购买" : "Request to buy",
    plans: PLANS.map((plan) => {
      const card = planCard(plan, zh ? "zh" : "en");
      return {
        name: plan.name[zh ? "zh" : "en"],
        tier: plan.tier,
        featured: plan.featured,
        ...card,
        buy: buyHref(lang),
        buyBody: zh ? `档位：${plan.name[zh ? "zh" : "en"]}\n网址：\n品牌：\n` : `Plan: ${plan.name.en}\nURL:\nBrand:\n`,
      };
    }),
    once: {
      name: ONCE.name[zh ? "zh" : "en"],
      tier: ONCE.tier,
      ...onceCard(zh ? "zh" : "en"),
      buy: buyHref(lang),
      buyBody: zh ? `档位：${ONCE.name.zh}\n网址：\n品牌：\n` : `Plan: ${ONCE.name.en}\nURL:\nBrand:\n`,
    },
    compare: planComparison(zh ? "zh" : "en"),
    faqTitle: zh ? "问答" : "FAQ",
    faq: zh
      ? [
          ["这个工具做什么？", "你给一个公开网址。它告诉你标题和简介写清楚没有、AI 能不能读到，并写成你可以自己改的步骤。改页面的是你。"],
          ["它不做什么？", "不告诉你现在排第几。分数不是排名预测。监测会按你选的频率再查，免费的那一次检查不会自己再跑。"],
          ["为什么有的结果被锁住？", `免费结果先展开 ${LIMITS.maxUnlocked} 条，其中 1 条带完整改法。其余只显示问题名称。完整报告在付费档位里看。登录后可在账户页选档付款，支付确认后开通。`],
          ["会保存我的网址和页面吗？", "免费检测只为完成当次检测处理你提交的网址和公开页面，不把报告保存到账号中。监测项目会保存品牌、问题和结果，绑在你的账户下（建项目需要先免费注册）。免费检测会把问题发给 DeepSeek、豆包、通义千问、智谱 GLM 各问一次，看回答里有没有你的品牌；我们不会把品牌名加进问题里。工具页问 AI 时，品牌名和问题会发给你选的那一家。"],
          ["首页的案例是真的吗？", "是真的。某国有大行真实诊断：12 个问题 × 4 家国内 AI 实测，主体与竞品匿名，口径逐项标注。"],
          ["免费检查和四档监测有什么区别？", `免费检测可以直接用，不用注册。建监测项目需要先免费注册，项目绑在账户里，新项目先试用 7 天。轻量版 $${money(PLANS[0].priceUsd)} / 月（¥${money(PLANS[0].priceCny)}）：16 个问题、每月 2,000 个额度、每天查、每周 3 条建议、1 个项目。标准版 $${money(PLANS[1].priceUsd)} / 月（¥${money(PLANS[1].priceCny)}）：120 个问题、每月 15,000 个额度。进阶版 $${money(PLANS[2].priceUsd)} / 月（¥${money(PLANS[2].priceCny)}）：403 个问题、每月 50,000 个额度，可以每天或每周查。企业版 $${money(PLANS[3].priceUsd)} / 月（¥${money(PLANS[3].priceCny)}）：1,000 个问题、每月 124,000 个额度。问题数按 2 家中文 AI、每天查、每题问 3 次估算（每题每月约 124 个额度）；选更多或更贵的 AI，问题数相应减少。年付都省 15%。另有按次诊断 ¥${money(ONCE.priceCny)}（$${money(ONCE.priceUsd)}），只查一次，不算在四档里。登录后在账户页付款，也可以先在首页留资。`],
        ].map(([q, a]) => ({ q, a }))
      : [
          ["What does the tool do?", "You give a public URL. It tells you whether the title and summary are clear, whether an AI can read the page, and what you can edit yourself."],
          ["What does it not do?", "It does not say what rank you have. The score is not a ranking prediction. A saved monitoring project checks again on the schedule you pick. The free one-time check does not repeat by itself."],
          ["Why are some results locked?", `The free result opens ${LIMITS.maxUnlocked} items first, and one of them includes the full edit. The rest show only the issue name. The full report is part of the paid plans. Sign in and pay on your account page; it opens once payment is confirmed.`],
          ["Do you store the URL or the page?", "The free check only handles the URL and the public page you submit to complete that one check, and does not save the report to an account. A monitoring project saves the brand, questions, and results under your account or project link. The free check sends your question once each to DeepSeek, Doubao, Qwen, and GLM and looks for your brand in the answers; we do not add the brand name to the question. In the tools, the brand and the question go to the AI you picked."],
          ["Is the homepage case real?", "Yes. A real diagnosis of a major state-owned bank: 12 questions across 4 Chinese AIs, bank and competitors anonymized, method labeled item by item."],
          ["What is the difference between the free check and the four plans?", `The free check is ready to use, no account needed. Starting a monitoring project needs a free account; the project lives in your account and starts with a 7-day trial. Lite is $${PLANS[0].priceUsd} a month (¥${money(PLANS[0].priceCny)}): 16 questions, 2,000 credits, daily, 3 suggestions a week, 1 project. Standard is $${PLANS[1].priceUsd} a month (¥${money(PLANS[1].priceCny)}): 120 questions, 15,000 credits. Premium is $${PLANS[2].priceUsd} a month (¥${money(PLANS[2].priceCny)}): 403 questions, 50,000 credits, daily or weekly. Enterprise is $${PLANS[3].priceUsd} a month (¥${money(PLANS[3].priceCny)}): 1,000 questions, 124,000 credits. Question counts are estimated on 2 Chinese AIs checked daily, 3 samples per question (about 124 credits per question a month); more or pricier AIs mean fewer questions. Yearly billing is 15% less. A one-time diagnosis is ¥${money(ONCE.priceCny)} ($${ONCE.priceUsd}) and is not one of the four plans. Sign in to pay on your account page, or leave your contact details on the homepage.`],
        ].map(([q, a]) => ({ q, a })),
    monitorTitle: zh ? "AI品牌词查询" : "Brand-term check",
    monitorLead: zh
      ? "用买家会问的话问一次，看回答里有没有你的品牌，有没有提到竞品。勾上情感，还会告诉你那句话是在夸还是在批。"
      : "Asks a buyer's question once, and shows whether the answer names your brand or a competitor. Tick sentiment and it also says whether that sentence is praise or criticism.",
    monitorClosed: "",
    toolClosed: "",
    buy: {
      openMail: zh ? "去首页留资联系" : "Leave contact details",
      copied: zh ? "已复制" : "Copied",
      hint: zh ? "登录后可在账户页付款；也可以先在首页留资（手机 / 微信 / 邮箱任填一个），写明想开通的档位，我们会联系你。" : "Sign in to pay on your account page, or leave a mobile, WeChat, or email on the homepage with the plan you want and we will reach out.",
    },
    monitorLimit: zh ? "这段时间里的查询次数已用完。请稍后再试。" : "You have used the checks for this window. Try again later.",
    monitor: {
      brand: zh ? "品牌" : "Brand",
      aliases: zh ? "别名（最多 4 个，用逗号或换行分开）" : "Aliases (up to 4, commas or new lines)",
      aliasesHint: zh ? "例如：品牌英文名" : "Example: an English name",
      competitors: zh ? "竞品（最多 3 个）" : "Competitors (up to 3)",
      competitorsHint: zh ? "用逗号或换行分开" : "Commas or new lines",
      domain: zh ? "域名（可选）" : "Domain (optional)",
      country: zh ? "目标国家（可选）" : "Target country (optional)",
      language: zh ? "回答语言（可选）" : "Answer language (optional)",
      questions: zh ? "问题（1 到 3 个，每行一个）" : "Questions (1 to 3, one per line)",
      questionsHint: zh ? "每个问题最多 120 字" : "Each question up to 120 characters",
      providers: zh ? "问哪些 AI（最多 3 个）" : "Which AIs (up to 3)",
      submit: zh ? "开始查询" : "Ask now",
      privacy: zh
        ? "品牌名和问题会发给你选的 AI，只为当次查询用，不存到账号。每个工具 10 分钟里可以查 3 次。"
        : "The brand and the questions go to the AIs you pick, only for this query, not saved to an account. Each tool can be used 3 times in 10 minutes.",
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
      searchOff: zh ? "当场问的这一次" : "Asked just this once",
      monitorTitle: zh ? "AI品牌词查询" : "Brand-term check",
      sentiment: zh ? "看提到品牌的那句话是在夸还是在批" : "See whether the sentence about your brand is praise or criticism",
      sentimentCol: zh ? "情感" : "Sentiment",
      sentimentEmpty: zh ? "这次没有提到品牌，没有做情感判断。" : "The brand was not mentioned, so no sentiment was judged.",
      sentimentFailed: zh ? "情感判断没有完成。品牌有没有被提到，这个结果仍然算数。" : "The praise-or-criticism step did not finish. Whether the brand was mentioned still stands.",
    },
    tools: {
      geoTitle: zh ? "GEO排名查询" : "Appearance in AI answers",
      geoLead: zh ? "同一个问题多问几次，看你的品牌出现几次，排在竞品前面还是后面。" : "Asks the same question a few times, and shows how often your brand appears, ahead of a competitor or behind.",
      repeats: zh ? "每个问题询问次数（1 到 5）" : "Asks per question (1 to 5)",
      citeTitle: zh ? "AI引用页面查询" : "Cited pages",
      citeLead: zh ? "看 AI 回答时引用了哪些网页，有没有你的网站。" : "Shows which pages an AI cites, and whether any of them are yours.",
      crawlerTitle: zh ? "AI爬虫抓取检测" : "AI crawler check",
      crawlerLead: zh ? "先看网站有没有把这些爬虫挡在首页外面，再用它们自己的浏览器标识去打开首页。打不开或出现拦截页，就记成被挡住。这不是排名。" : "First it checks whether the site blocks these crawlers from the homepage, then it opens the homepage the way each crawler does. A refusal or a block page counts as blocked. This is not a ranking.",
      botTitle: zh ? "AI真假爬虫识别" : "Real or fake crawler",
      botLead: zh ? "贴一个 IP，或最多 200 行访问记录。它会告诉你这是不是这些公司自己的爬虫。你贴的内容不会被保存。" : "Paste one IP, or up to 200 visit lines. It tells you whether this is that company's own crawler. What you paste is not saved.",
      botHint: "66.249.66.1",
      botSubmit: zh ? "核对" : "Check",
      promptTitle: zh ? "AI提示词挖掘" : "Question ideas",
      promptLead: zh ? "输入你的行业，写出 20 个买家可能会问 AI 的问题。这不是搜索热度。可以填进上面的问题表。" : "Enter your trade. The tool writes 20 questions a buyer might ask an AI. This is not search popularity. You can drop them into the form above.",
      topic: zh ? "行业或关键词" : "Industry or keyword",
      intentTitle: zh ? "AI提问词意图分析" : "Question intent",
      intentLead: zh ? "看这个问题是在找资料、做比较、想下单，还是在找你们官网，并告诉你该改哪类页面。" : "Sees whether the question wants facts, a comparison, a purchase, or your site, and which page to edit.",
      run: zh ? "开始" : "Run",
      fill: zh ? "填进问题表" : "Put these in the form",
      fillNote: zh ? "问题表一次最多 3 个，按钮会填入前 3 个。20 个都留在上面。" : "The form takes 3 questions at a time. The button fills the first 3. All 20 stay above.",
      yours: zh ? "属于你的域名" : "On your domain",
      other: zh ? "其他网址" : "Other URL",
      real: zh ? "真" : "Real",
      fake: zh ? "假" : "Not a published crawler",
      unverified: zh ? "待验证" : "Not yet verified",
      blocked: zh ? "被挡住" : "Blocked",
      open: zh ? "这次返回了页面" : "This request returned a page",
      unreachable: zh ? "没有连上" : "Could not connect",
      probability: zh ? "出现次数" : "Appearances",
      order: zh ? "提及顺序" : "Mention order",
      average: zh ? "平均位置" : "Average place",
      positive: zh ? "夸奖" : "Praise",
      neutral: zh ? "平淡" : "Passing note",
      negative: zh ? "批评" : "Criticism",
    },
    footer: {
      product: zh ? "澄见免费 AI 提及检测：四家实测" : "Free AI mention check across four AIs",
      privacy: zh
        ? "只为当次使用，不存到账号。问 AI 时，品牌名和问题会发给你选的 AI，服务器不保存这些内容。"
        : "Used only for this run, not saved to an account. When you ask an AI, the brand and the question go to the one you picked, and the server does not store them.",
    },
    resultTitle: zh ? "本次检查完成" : "This check is complete",
    resultReminder: zh
      ? "下面是这一页该怎么改，不是你现在排第几。"
      : "Below is what to change on this page. It does not say what rank you have.",
    partial: zh
      ? "这次只看了前面几页。没看到的，不会当成没有。"
      : "This check only read the first few pages. What it did not see is not treated as missing.",
    sampleLink: zh ? "真实案例" : "Real case",
    phaseBefore: zh ? "诊断时" : "First check",
    phaseAfter: zh ? "复测后" : "After re-check",
    recheck: zh ? "复测（计入免费次数）" : "Re-check (counts as a free run)",
    recheckNote: zh
      ? "改完以后，可以再测一次同一个网址，对比前后变化。"
      : "After you edit, check the same address again and compare what changed.",
    gone: zh ? "已消失" : "Gone",
    still: zh ? "仍在" : "Still present",
    print: zh ? "打印或存为 PDF" : "Print or save as PDF",
    downloadJson: zh ? "下载这份报告" : "Download this report",
    importCompare: zh ? "导入上次报告对比" : "Import a previous report to compare",
    importBad: zh ? "这不是澄见导出的报告文件。" : "This is not a Chengjian report file.",
    compareTitle: zh ? "与上次报告对比" : "Compared with the previous report",
    errors: {
      "bad-url": zh
        ? "这个网址暂时不能检查，请换一个公开的网址再试。"
        : "This address cannot be checked. Try another public page.",
      blocked: zh ? "这个网址打不开。请换一个公开网页再试。" : "This page does not open. Try another public page.",
      dns: zh ? "这个网址暂时打不开，请检查后再试。" : "This page does not open right now. Check it and try again.",
      timeout: zh ? "这个网址暂时打不开，请检查后再试。" : "This page does not open right now. Check it and try again.",
      unreachable: zh ? "这个网址暂时打不开，请检查后再试。" : "This page does not open right now. Check it and try again.",
      redirects: zh ? "这个网址转了太多次，请换一个再试。" : "This address jumps too many times. Try another one.",
      "rate-limit": zh ? "已达到这段时间里的免费次数。请稍后再试。" : "You have used the free runs for this window. Try again later.",
      retry: zh ? "这次没有问到。请再试一次。" : "This question did not get an answer. Please try again.",
      budget: zh ? "今天的查询次数已用完。" : "Today's checks are used up.",
      "monitor-input": zh
        ? "请填写品牌（不超过 40 字）、1 到 3 个问题（每个不超过 120 字），别名最多 4 个，竞品最多 3 个，并勾选最多 3 个 AI。"
        : "Enter a brand (up to 40 characters), 1 to 3 questions (each up to 120 characters), at most 4 aliases and 3 competitors, and pick at most 3 AIs.",
      "bad-input": zh
        ? `请填写品牌名（最多 ${LIMITS.brandMax} 字）和一个公开网址。业务描述、目标客户和重点问题是可选的第二步；如果填写，描述至少 ${LIMITS.descriptionMin} 个字，问题最多 ${LIMITS.maxQuestions} 个。`
        : `Enter your brand name (up to ${LIMITS.brandMax} characters) and a public URL. Description, audience, and questions are an optional second step. If you include them, the description needs at least ${LIMITS.descriptionMin} characters and there can be at most ${LIMITS.maxQuestions} questions.`,
      "too-large-request": zh ? "提交的内容太长。" : "The submission is too long.",
      origin: zh ? "请回到本页再提交一次。" : "Go back to this page and submit again.",
    },
    progressReading: zh ? "正在读取公开页面" : "Reading public pages",
    mention: {
      title: zh ? "AI 有没有提到你的品牌" : "Did the AIs mention your brand?",
      pageTitle: zh ? "页面检查" : "Page check",
      mentioned: zh ? "提到了" : "Mentioned",
      notMentioned: zh ? "这次没提到" : "Not mentioned this time",
      notTested: zh ? "未测" : "Not tested",
      notTestedReason: zh ? "未测原因" : "Why not tested",
      question: zh ? "问的问题" : "Question asked",
      askedAt: zh ? "提问时间" : "Asked at",
      excerpt: zh ? "提到你的那一段" : "The part that mentions you",
      preview: zh ? "回答开头" : "Start of the answer",
      register: zh ? "免费注册，长期监测" : "Register free to keep watching",
    },
  };
}
