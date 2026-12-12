import { LIMITS } from "../limits.mjs";
import { GOOGLE_AI_GUIDE } from "../seo.mjs";
import { LABELS } from "../explain.mjs";

const minutes = LIMITS.windowMs / 60000;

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
    googleUrl: GOOGLE_AI_GUIDE,
    meta: {
      title: zh ? "网站诊断与行动计划 · 澄见" : "Site diagnosis and action plan · Chengjian",
      description: zh
        ? "输入公开网址和你已有的事实，得到带证据的修改步骤。免费诊断有次数和页数限制。不承诺排名，不监测 AI 回答。按次和订阅价格待定。"
        : "Enter a public URL and facts you already have. Get edit steps with evidence. The free check is limited. No ranking promise and no AI-mention monitoring. Per-check and subscription prices are not set.",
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
      ? "带令牌的产品，本次只核对 robots.txt 对根路径 / 的规则：OpenAI、Claude、Perplexity、Gemini（Google-Extended）、豆包（Bytespider）、Meta、Apple、Amazon、Cohere、Common Crawl。不是向这些产品提问，也不代表它们会引用你。"
      : "For the products with a crawler token, this check only reads the robots.txt rule for /: OpenAI, Claude, Perplexity, Gemini (Google-Extended), Doubao (Bytespider), Meta, Apple, Amazon, Cohere, and Common Crawl. It does not query these products, and it does not mean they cite you.",
    wallGap: zh
      ? "Kimi、DeepSeek、文心一言、通义千问、Grok、Bing、NAVER 和 Google 的标志只作识别。这次不核对其爬虫，也不向它们提问。Google-Extended 不控制 AI Overviews。"
      : "The marks for Kimi, DeepSeek, ERNIE, Qwen, Grok, Bing, NAVER, and Google are shown for recognition only. Their crawlers are not checked, and they are not queried. Google-Extended does not control AI Overviews.",
    wallLegal: zh
      ? "名称和商标归各自所有者，与本站无合作关系。"
      : "Names and marks belong to their owners. This site is not affiliated with them.",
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
        live: false,
        title: zh ? "GEO排名查询" : "GEO rank lookup",
        detail: zh ? "需要向 AI 产品提问并统计出现次数。当前不做。" : "Would require asking AI products and counting mentions. Not done.",
      },
      {
        id: "brand",
        live: false,
        title: zh ? "AI品牌词查询" : "AI brand-term lookup",
        detail: zh ? "需要查询各平台上的提及。当前不做。" : "Would require looking up mentions on each platform. Not done.",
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
        ? "只检查公开页面，不查询AI回答，不承诺排名。"
        : "Only public pages are checked. AI answers are not queried. Rankings are not promised.",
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
          "当前版本不会向 ChatGPT、豆包、DeepSeek、Kimi、Perplexity 或 Google AI Overviews 提问，因此不监测品牌是否被这些产品提到。",
          "Google 在《Optimizing your website for generative AI features on Google Search》中说明：生成式搜索功能建立在核心搜索排名和质量系统上；结构化数据不是生成式搜索的必需项，“there's no special schema.org markup you need to add”。同一页写明 Google Search 不使用 LLMs.txt，有或没有都不改变在 Google 搜索中的可见性。这句话只针对 Google Search，不是其他 AI 产品的规则。",
        ]
      : [
          "There is no search-data connection, so this check does not judge real search performance, rankings, or traffic.",
          "This version does not query ChatGPT, Doubao, DeepSeek, Kimi, Perplexity, or Google AI Overviews, so it does not monitor whether those products mention a brand.",
          "Google’s guide, Optimizing your website for generative AI features on Google Search, says those features are rooted in core Search ranking and quality systems. Structured data is not required for generative search, and “there's no special schema.org markup you need to add.” The same page says Google Search does not use LLMs.txt, and the file neither helps nor hurts visibility in Google Search. That statement is about Google Search, not a rule for other AI products.",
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
      ? ["排名或流量承诺", "监测 AI 回答里有没有提到品牌", "虚假评价或垃圾外链"]
      : ["A promise of rankings or traffic", "Monitoring whether an AI answer mentions the brand", "Fake reviews or spam links"],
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
      ? "支持只覆盖怎么使用和故障。不包含不限次数的代改、代写或代运营。人工不是完成诊断的必经步骤。按次和订阅尚未开放，这里没有付款。"
      : "Support covers how to use the tool and faults. It does not include unlimited rewriting or ongoing operation. A person is never a required step. Per-check and subscription are not open, and nothing here takes payment.",
    plans: [
      {
        name: zh ? "免费" : "Free",
        price: zh ? "免费" : "Free",
        featured: true,
        items: zh
          ? ["虚构示例的完整报告和复测对照", `有限诊断：最多 ${LIMITS.maxPages} 个地址，${minutes} 分钟内 ${LIMITS.maxChecksPerWindow} 次`, `展开最多 ${LIMITS.maxUnlocked} 条，其中 1 条完整草稿`, "不保存结果"]
          : ["The full fictional sample, including a before/after view", `Limited check: ${LIMITS.maxPages} addresses, ${LIMITS.maxChecksPerWindow} runs per ${minutes} minutes`, `Up to ${LIMITS.maxUnlocked} open items, one of them a full draft`, "Nothing is stored"],
      },
      {
        name: zh ? "按次" : "Per check",
        price: zh ? "待定" : "Not set",
        featured: false,
        items: zh
          ? ["完整诊断和全部行动卡", "一次复测", "计划中"]
          : ["Full diagnosis and every action card", "One re-check", "Planned"],
      },
      {
        name: zh ? "订阅" : "Subscription",
        price: zh ? "待定" : "Not set",
        featured: false,
        items: zh
          ? ["定期监测、批量网址、历史记录", "当前版本没有监测，因为没有搜索数据，也没有查询 AI 平台", "计划中"]
          : ["Periodic monitoring, batch URLs, and history", "This version does not monitor: no search data, and no AI products were queried", "Planned"],
      },
    ],
    faqTitle: zh ? "问答" : "FAQ",
    faq: zh
      ? [
          ["这个工具做什么？", "你给一个公开网址。工具去看那几页公开内容，告诉你标题、简介、大标题和能不能被读到，并写成你可以自己改的步骤。改页面的是你。"],
          ["它不做什么？", "不判断你现在排第几，也不去问 AI 有没有提到你。不承诺排名。"],
          ["为什么有的结果被锁住？", `免费结果最多展开 ${LIMITS.maxUnlocked} 条，并且只给 1 条完整草稿。其余只显示问题名称。解锁完整报告尚未开放，按钮不会进入付款。`],
          ["会保存我的网址和页面吗？", "不会。抓取只在这一次请求里进行。日志不记录网址和正文。速率限制只在内存里保留 IP 和时间，重启就没有了。"],
          ["虚构示例是客户案例吗？", "不是。甲乙灯具是编来演示报告和复测对照的，没有抓取，也没有真实测量。"],
          ["免费、按次、订阅有什么区别？", "免费包含虚构示例和上面的有限诊断。按次是完整诊断、全部行动计划和一次复测，价格待定，尚未开放。订阅是定期监测、批量和历史，价格待定，尚未开放。支持只处理使用和故障，不包含不限次数的代改。"],
        ].map(([q, a]) => ({ q, a }))
      : [
          ["What does the tool do?", "You give a public URL. It reads those public pages and tells you whether the title, summary, and main heading are clear, and whether the page can be read. You make the edits."],
          ["What does it not do?", "It does not say what rank you have, and it does not ask any AI product whether you were mentioned. It does not promise rankings."],
          ["Why are some results locked?", `The free result opens at most ${LIMITS.maxUnlocked} items and includes one full draft. The rest show only the issue name. Unlocking the full report is not open, and the button does not go to a checkout.`],
          ["Do you store the URL or the page?", "No. A fetch lives only for that request. Logs do not include URLs or page text. The rate limit keeps an IP and timestamps in memory, and that disappears on restart."],
          ["Is the fictional sample a client?", "No. Jia-Yi Lighting (甲乙灯具) is invented to show the report and the before/after view. Nothing was fetched and nothing was measured."],
          ["What is the difference between free, per check, and subscription?", "Free includes the fictional sample and the limited check above. Per check is the full diagnosis, every action card, and one re-check. The price is not set and it is not open. Subscription is periodic monitoring, batch, and history. The price is not set and it is not open. Support covers usage and faults, not unlimited rewriting."],
        ].map(([q, a]) => ({ q, a })),
    comingTitle: zh ? "即将开放" : "Coming later",
    comingBody: zh
      ? "解锁完整报告、按次诊断和订阅都还没有开放。这个区域没有付款，也不会收集支付信息。"
      : "Unlocking the full report, per-check diagnosis, and subscription are not open. This section does not take payment and does not collect payment details.",
    footer: {
      product: zh ? "网站诊断与行动计划" : "Site diagnosis and action plan",
      privacy: zh
        ? "只检查公开页面。不保存你提交的网址、页面正文或报告。这里不收款。"
        : "Only public pages are checked. The URL, page text, and report are not stored. Nothing here takes payment.",
    },
    resultTitle: zh ? "本次检查完成" : "This check is complete",
    resultReminder: zh
      ? "下面不是搜索排名，也不是 AI 提及监测。"
      : "What follows is not a ranking report and not an AI-mention monitor.",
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
      "bad-input": zh
        ? `请填写一个公开网址。业务描述、目标客户和重点问题是可选的第二步；如果填写，描述至少 ${LIMITS.descriptionMin} 个字，问题最多 ${LIMITS.maxQuestions} 个。`
        : `Enter a public URL. Description, audience, and questions are an optional second step. If you include them, the description needs at least ${LIMITS.descriptionMin} characters and there can be at most ${LIMITS.maxQuestions} questions.`,
      "too-large-request": zh ? "提交的内容太长。" : "The submission is too long.",
      origin: zh ? "请求来源与本页不一致。" : "The request origin does not match this page.",
    },
    progressReading: zh ? "正在读取公开页面" : "Reading public pages",
  };
}
