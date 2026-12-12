/** Turns a rule code plus evidence into one SOP card. Drafts use only the visitor's text. */

export const LABELS = {
  zh: {
    verified: "已验证发现",
    inferred: "推测性建议",
    unverified: "待验证",
    finding: "发现",
    evidence: "证据",
    task: "修改任务",
    draft: "草稿",
    role: "执行角色",
    acceptance: "验收",
    retest: "复测",
    worked: "完整修改示例",
    unlock: "解锁完整报告",
    comingSoon: "即将开放",
    page: "页面",
    location: "位置",
    roleText: "能修改这个网站的人。不必把这项工作交给工具作者。",
    retestText: "改完后对同一网址再测一次。对照只留在这台浏览器里，服务器不保存上一次的结果。",
    draftOnlyOne: "免费结果里只有一条完整草稿，避免把你没写过的事实写进页面。",
    noInvent: "不要补上你没写过的电话、地址、资质、年限或客户名。",
  },
  en: {
    verified: "Verified finding",
    inferred: "Inferred suggestion",
    unverified: "Not yet verified",
    finding: "Finding",
    evidence: "Evidence",
    task: "Edit task",
    draft: "Draft",
    role: "Who does it",
    acceptance: "Done when",
    retest: "Re-check",
    worked: "Fully worked example",
    unlock: "Unlock the full report",
    comingSoon: "Coming later",
    page: "Page",
    location: "Location",
    roleText: "Someone who can edit this site. You do not need to hand the work to the tool's author.",
    retestText: "Run the same URL again after the edit. The comparison stays in this browser. The server does not keep the previous result.",
    draftOnlyOne: "The free result includes one full draft, so this card does not invent more copy.",
    noInvent: "Do not add a phone number, address, credential, tenure, or customer name you did not type.",
  },
};

const PASS = {
  zh: {
    "title-ok": "有 title",
    "meta-ok": "有 meta description",
    "h1-ok": "有一个 h1",
    "canonical-ok": "有 canonical",
    "jsonld-ok": "JSON-LD 可解析",
    "robots-open": "所查 AI 爬虫令牌未被 robots.txt 禁止抓取首页",
    "sitemap-ok": "有 sitemap",
    "llms-ok": "有 llms.txt",
    "audience-ok": "可见文本里出现了你填写的目标客户原文",
    "faq-ok": "可见文本里出现了你列的问题，或有 FAQ 标题",
    "trust-ok": "看到关于、联系或隐私一类入口",
    "html-size-ok": "HTML 体积未超过本次阈值",
  },
  en: {
    "title-ok": "Has a title",
    "meta-ok": "Has a meta description",
    "h1-ok": "Has one h1",
    "canonical-ok": "Has a canonical link",
    "jsonld-ok": "JSON-LD parses",
    "robots-open": "The checked AI crawler tokens are not blocked from the homepage",
    "sitemap-ok": "Has a sitemap",
    "llms-ok": "Has llms.txt",
    "audience-ok": "Visible text includes the audience phrase you typed",
    "faq-ok": "Visible text includes a question you listed, or an FAQ heading",
    "trust-ok": "Found an about, contact, or privacy cue",
    "html-size-ok": "HTML size is under this check's threshold",
  },
};

function clip(text, max) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return { text: clean, clipped: false };
  return { text: `${clean.slice(0, max)}…`, clipped: true };
}

function metaSentence(input, lang) {
  const description = clip(input.description, 140);
  const audience = clip(input.audience, 40);
  if (!description.text) return null;
  const sentence = audience.text
    ? (lang === "en" ? `${description.text} For: ${audience.text}.` : `${description.text} 面向：${audience.text}。`)
    : description.text;
  return { sentence, clipped: description.clipped || audience.clipped };
}

function draftMeta(input, lang) {
  const built = metaSentence(input, lang);
  if (!built) return null;
  const labels = LABELS[lang];
  if (lang === "en") {
    return `Suggested meta description using only what you typed${built.clipped ? " (truncated)" : ""}:\n${built.sentence}\n${labels.noInvent}`;
  }
  return `建议写入 meta description 的句子，只用你填写的内容${built.clipped ? "（已截断）" : ""}：\n${built.sentence}\n${labels.noInvent}`;
}

function draftTitle(input, lang) {
  const description = clip(input.description, lang === "en" ? 70 : 32);
  if (!description.text) return null;
  if (lang === "en") return `Suggested title, from your description only${description.clipped ? " (truncated)" : ""}:\n${description.text}\n${LABELS.en.noInvent}`;
  return `建议用作 title 的短句，只取自你的业务描述${description.clipped ? "（已截断）" : ""}：\n${description.text}\n${LABELS.zh.noInvent}`;
}

function draftAudience(input, lang) {
  const audience = clip(input.audience, 200);
  const description = clip(input.description, 300);
  if (!audience.text && !description.text) return null;
  if (lang === "en") {
    return `Add a section in your own words. Suggested starting text, copied from what you typed:\n\nWho it is for\n${audience.text}\n\n${description.text}\n${LABELS.en.noInvent}`;
  }
  return `用你自己的事实加一节。下面只复制你填写的内容：\n\n适用对象\n${audience.text}\n\n${description.text}\n${LABELS.zh.noInvent}`;
}

function draftFaq(input, lang) {
  const questions = (input.questions || []).map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
  if (!questions.length) return null;
  const description = clip(input.description, 180);
  if (lang === "en") {
    const body = questions.map((question) => `Q: ${question}\nA: Answer only with facts you already know. Your description currently says: ${description.text}`).join("\n\n");
    return `Open one block per question you listed. The questions below are yours; the tool did not invent the answers.\n\n${body}`;
  }
  const body = questions.map((question) => `问：${question}\n答：只用你已经确认的事实来写。你的业务描述目前是：${description.text}`).join("\n\n");
  return `为你列出的每个问题留一节。问题原文来自你的输入，工具没有编造答案。\n\n${body}`;
}

function draftTrust(input, lang) {
  const description = clip(input.description, 300);
  const audience = clip(input.audience, 120);
  if (lang === "en") {
    return `On the about or contact page, publish the contact channel you already use. This draft repeats your facts and does not invent an email or phone number.\n\n${description.text}\nFor: ${audience.text}`;
  }
  return `在关于或联系页写上你们已经在用的公开联系方式。下面只重复你提供的事实，没有编造邮箱或电话。\n\n${description.text}\n面向：${audience.text}`;
}

function draftLlms(input, lang) {
  const description = clip(input.description, 300);
  const audience = clip(input.audience, 120);
  const questions = (input.questions || []).map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
  if (lang === "en") {
    return [
      "# Optional note for systems that read llms.txt",
      "# Google says Google Search does not use this file. It neither helps nor hurts visibility in Google Search.",
      "",
      description.text,
      audience.text ? `For: ${audience.text}` : "",
      questions.length ? `Questions to answer with confirmed facts only:\n${questions.map((item) => `- ${item}`).join("\n")}` : "",
      LABELS.en.noInvent,
    ].filter(Boolean).join("\n");
  }
  return [
    "# 给会读取 llms.txt 的其他系统。Google 写明 Google Search 不使用该文件，有或没有都不改变在 Google 的可见性。",
    "",
    description.text,
    audience.text ? `面向：${audience.text}` : "",
    questions.length ? `要用已确认事实回答的问题：\n${questions.map((item) => `- ${item}`).join("\n")}` : "",
    LABELS.zh.noInvent,
  ].filter(Boolean).join("\n");
}

function draftRobots(facts, lang) {
  const bots = facts.blocked || [];
  if (!bots.length) return null;
  const lines = bots.map((item) => `User-agent: ${item.bot}\nAllow: /`).join("\n\n");
  if (lang === "en") {
    return `Use this only if you want these crawlers to fetch the homepage. If the block is intentional, do nothing.\n\n${lines}`;
  }
  return `只有在你希望这些爬虫抓取首页时才使用。如果禁止是有意的，就不要改。\n\n${lines}`;
}

function draftSitemap(input, lang) {
  const page = factsUrl(input);
  if (lang === "en") return `A minimal sitemap that lists only the URL you submitted:\n\n<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${page}</loc></url>\n</urlset>`;
  return `一份只包含你提交的这个网址的站点地图，没有添加别的页面：\n\n<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${page}</loc></url>\n</urlset>`;
}

function factsUrl(input) {
  return String(input.url || "").slice(0, 300);
}

const SPECS = {
  "title-missing": {
    severity: "verified",
    draft: draftTitle,
    zh: ["没有 title", "在 head 里写一个 title，只描述你提交的业务，不写排名承诺。", "再测时能读到 title，且文字来自你的业务描述。"],
    en: ["No title element", "Add one title in head. Describe the business you submitted. Do not promise a ranking.", "A re-check can read a title taken from your description."],
  },
  "title-long": {
    severity: "inferred",
    draft: draftTitle,
    zh: ["title 偏长", "这不是扣分项。搜索结果里长标题可能显示不全。可改短，只保留你描述里的那句事实。", "再测时 title 更短，且没有新增你没写过的宣传语。"],
    en: ["The title is long", "This is not a penalty. Long titles may be cut in search results. Shorten it using only your description.", "A re-check shows a shorter title and no new slogan you did not write."],
  },
  "meta-missing": {
    severity: "verified",
    draft: draftMeta,
    zh: ["没有 meta description", "在 head 里加上 meta name=\"description\"。内容只用你填写的业务描述和目标客户。", "再测时能看到该标签，且句子里含有你业务描述中的原话。"],
    en: ["No meta description", "Add meta name=\"description\". Use only the description and audience you typed.", "A re-check shows the tag, and the sentence contains your own wording."],
  },
  "meta-long": {
    severity: "inferred",
    draft: draftMeta,
    zh: ["meta description 偏长", "这不是排名扣分。过长的描述可能在搜索结果里被截断。用你已写的事实改短。", "再测时描述更短，且没有新编的资质。"],
    en: ["The meta description is long", "This is not a ranking penalty. A long description may be truncated. Shorten it with facts you already wrote.", "A re-check shows a shorter description and no new credentials."],
  },
  "h1-missing": {
    severity: "verified",
    draft: draftTitle,
    zh: ["没有 h1", "在页面正文放一个 h1，写清这页是什么。不要为了关键词堆几个 h1。", "再测时恰好能看到一个 h1，文字来自你的描述。"],
    en: ["No h1", "Put one h1 in the page body that says what the page is. Do not add several h1s for keywords.", "A re-check shows exactly one h1 taken from your description."],
  },
  "h1-multiple": {
    severity: "inferred",
    draft: null,
    zh: ["有多个 h1", "HTML 允许多个 h1。若读者分不清页面主题，保留一个主 h1，其余改为 h2。这不是排名扣分。", "再测时你能指出哪一个是页面主题。"],
    en: ["More than one h1", "HTML allows multiple h1 elements. If the topic is unclear, keep one main h1 and change the others to h2. This is not a ranking penalty.", "A re-check lets you point to the one topic heading."],
  },
  "canonical-missing": {
    severity: "inferred",
    draft: null,
    zh: ["没有 canonical", "若这个网址就是你要被收录的地址，可以加 link rel=\"canonical\" 指向它。不是每页都必须有，也不是排名开关。", "再测时能看到 canonical，且指向你确认的网址。"],
    en: ["No canonical link", "If this URL is the one you want indexed, add link rel=\"canonical\" pointing at it. It is not required on every page and it is not a ranking switch.", "A re-check shows a canonical pointing at the URL you confirm."],
  },
  "canonical-invalid": {
    severity: "verified",
    draft: null,
    zh: ["canonical 不是可用的网址", "把 href 改成你确认的页面地址，绝对地址或站内相对地址都可以。不要指向你不拥有的页面。", "再测时 canonical 能被解析成一个 http(s) 网址。"],
    en: ["The canonical href is not a usable URL", "Point href at the page URL you confirm. Absolute or same-site relative both work. Do not point it at a page you do not control.", "A re-check can resolve the canonical to an http(s) URL."],
  },
  "jsonld-invalid": {
    severity: "verified",
    draft: null,
    zh: ["有一段 JSON-LD 无法解析", "修掉语法错误，或先删掉这段。不要为了 AI 另造一种标记。Google 写明生成式搜索不需要专门的 schema.org 标记。", "再测时要么没有 JSON-LD，要么现有 JSON-LD 能被解析。"],
    en: ["A JSON-LD block does not parse", "Fix the syntax or remove the block. Do not invent a special AI markup. Google says generative search needs no special schema.org markup.", "A re-check either finds no JSON-LD or parses the block."],
  },
  "jsonld-absent": {
    severity: "inferred",
    draft: null,
    zh: ["没有可解析的 JSON-LD", "结构化数据不是生成式搜索的必需项，也没有专门要加的 schema.org 标记。只有当你本来就要争取富媒体结果时，才按 Google 的对应文档去写。不要编造评分或评价。", "如果你决定不加，这一项可以保持为空。如果加了，再测时应能解析，且内容都是你确认过的事实。"],
    en: ["No JSON-LD that parses", "Structured data is not required for generative search, and there is no special schema.org markup to add. Add it only if you already want rich-result eligibility, using Google's docs for that result type. Do not invent ratings or reviews.", "If you leave it out, that is acceptable. If you add some, a re-check should parse it and the facts should be ones you confirmed."],
  },
  "robots-blocks": {
    severity: "verified",
    draft: draftRobots,
    zh: ["robots.txt 禁止了部分 AI 爬虫令牌", "证据里的每一行都是文件中的规则。本工具没有向这些产品提问，不能说明你会不会被提到。只有想让它们抓取首页时，才把对应 Disallow 改为 Allow。Google-Extended 也只记录规则本身，不解释成搜索或 AI Overviews 的开关。", "再测时，你希望放行的令牌不再出现在禁止列表里；你有意保留的可以仍在。"],
    en: ["robots.txt blocks some AI crawler tokens", "Each quoted line is a rule from the file. This tool did not query those products, so it cannot say whether they will mention you. Change Disallow to Allow only for tokens you want fetching the homepage. A Google-Extended rule is recorded as a rule, not as a switch for Search or AI Overviews.", "On re-check, tokens you chose to allow are no longer blocked. Tokens you meant to block may remain."],
  },
  "robots-unread": {
    severity: "unverified",
    draft: null,
    zh: ["没能读完 robots.txt", "本次因此没有继续抓正文，以免在不知道规则时抓取。请稍后重试。若文件过大或返回错误，需要先让 /robots.txt 在体积上限内可读取。", "再测时 robots.txt 能被读到，或确认站点没有该文件。"],
    en: ["robots.txt could not be read", "The check then skipped the HTML, so it would not fetch while the rules were unknown. Try again later. If the file is huge or errors, make /robots.txt readable within the size cap.", "A re-check can read robots.txt, or confirm the file is absent."],
  },
  "sitemap-missing": {
    severity: "inferred",
    draft: draftSitemap,
    zh: ["没有在同一主机上找到 sitemap", "如果还没有站点地图，可以放一个 /sitemap.xml，先只列出你确认存在的网址。这不保证收录。", "再测时同一主机上能读到含 urlset 或 sitemapindex 的 XML。"],
    en: ["No same-host sitemap was found", "If you do not have one, publish /sitemap.xml listing only URLs you know exist. This does not guarantee indexing.", "A re-check reads XML on the same host with urlset or sitemapindex."],
  },
  "sitemap-invalid": {
    severity: "verified",
    draft: null,
    zh: ["sitemap 地址有响应，但看起来不是 XML 站点地图", "让该地址返回包含 urlset 或 sitemapindex 的 XML，或从 robots.txt 里去掉错误的 Sitemap 行。", "再测时正文里能看到 urlset 或 sitemapindex。"],
    en: ["A sitemap URL responded, but it does not look like sitemap XML", "Return XML containing urlset or sitemapindex, or remove the bad Sitemap line from robots.txt.", "A re-check shows urlset or sitemapindex in the body."],
  },
  "sitemap-offsite": {
    severity: "unverified",
    draft: null,
    zh: ["robots.txt 声明的站点地图不在同一主机", "本工具不跨站抓取，所以没有下载它，也不能判断那个文件是否有效。", "若地图就在你自己的主机上，再测时应能在同一主机读到。"],
    en: ["The sitemap declared in robots.txt is on another host", "This tool does not fetch across sites, so it did not download that file and cannot say if it is valid.", "If the map lives on your own host, a re-check should read it there."],
  },
  "sitemap-unread": {
    severity: "unverified",
    draft: null,
    zh: ["没能读完 sitemap", "可能是超时、体积上限或非 200。本次不把它算成“没有站点地图”。", "再测时能读到，或确认就是没有。"],
    en: ["The sitemap could not be read", "It may have timed out, exceeded the size cap, or returned a non-200. This is not counted as “no sitemap”.", "A re-check can read it, or confirm it is absent."],
  },
  "llms-missing": {
    severity: "inferred",
    draft: draftLlms,
    zh: ["没有 llms.txt", "Google 写明 Google Search（含生成式功能）不使用 LLMs.txt，有或没有都不改变在 Google 的可见性。只有当你想给其他会读取该文件的系统一份说明时才需要加。这不是排名任务。", "如果你决定不加，再测时仍可以没有该文件。如果加了，再测时应返回非空正文。"],
    en: ["No llms.txt", "Google says Google Search, including generative features, does not use LLMs.txt. Having the file neither helps nor hurts visibility in Google Search. Add one only for some other system that reads it. This is not a ranking task.", "If you skip it, a re-check may still show it absent. If you add it, a re-check should return a non-empty body."],
  },
  "llms-unread": {
    severity: "unverified",
    draft: null,
    zh: ["没能确认 llms.txt", "请求超时或返回了无法判断的状态。不要据此认为文件不存在。", "再测时得到 200 加非空正文，或明确的 404。"],
    en: ["llms.txt could not be confirmed", "The request timed out or returned an unclear status. Do not treat that as proof the file is missing.", "A re-check returns 200 with a body, or a clear 404."],
  },
  "audience-gap": {
    severity: "verified",
    draft: draftAudience,
    zh: ["可见文本里没有你填写的目标客户原文", "这是字符串核对，不是语义理解。页面也许用了别的说法。若你希望这句话能被直接引用，就把你填写的适用对象原文写进页面。", "再测时可见文本包含你填写的那一串原文。"],
    en: ["Visible text does not include the audience phrase you typed", "This is a string check, not an understanding of the page. The page may say it another way. If you want that phrase to be quotable, put your own audience sentence on the page.", "A re-check finds the exact phrase you typed."],
  },
  "audience-unread": {
    severity: "unverified",
    draft: null,
    zh: ["没能核对适用对象", "可见文本太少、页面没读到，或编码不是 UTF-8。不能据此说页面没写清客户。", "再测时能读到足够的 UTF-8 正文。"],
    en: ["The audience phrase could not be checked", "There was too little visible text, the page was not read, or the encoding was not UTF-8. That is not proof the page fails to name a customer.", "A re-check can read enough UTF-8 text."],
  },
  "faq-gap": {
    severity: "verified",
    draft: draftFaq,
    zh: ["可见文本里没有你列的问题，也没有 FAQ 标题", "用你列出的问题做一节问答。答案只写你能确认的事实，不要编数据。", "再测时能看到这些问题的原文，或一个明确的 FAQ 标题。"],
    en: ["Visible text has none of your questions and no FAQ heading", "Add a question section using the questions you listed. Answer only with facts you can confirm. Do not invent numbers.", "A re-check shows those question strings, or a clear FAQ heading."],
  },
  "faq-unread": {
    severity: "unverified",
    draft: null,
    zh: ["没能核对 FAQ", "正文不足或页面没有完整读到。不能判断你的问题是否已经写在页面上。", "再测时能读到正文。"],
    en: ["The FAQ check could not run", "There was not enough text, or the page was not fully read. That does not show whether your questions are already on the page.", "A re-check can read the text."],
  },
  "trust-missing": {
    severity: "verified",
    draft: draftTrust,
    zh: ["这次读到的页面上没有关于、联系或隐私入口", "加上你们已经在用的关于或联系页，并放上现有的公开联系方式。不要新编一个电话或地址。", "再测时能看到关于、联系、隐私链接，或 mailto/tel。"],
    en: ["The pages read this time have no about, contact, or privacy cue", "Add the about or contact page you already use, with the public contact channel you already have. Do not invent a phone number or address.", "A re-check finds an about, contact, or privacy link, or a mailto/tel."],
  },
  "html-heavy": {
    severity: "verified",
    draft: null,
    zh: ["这次读到的 HTML 超过体积阈值", "这不是实验室速度分数，没有测量 LCP。证据里的数字是本次读到的 HTML 字节数。把超大的内联脚本或重复标记移出文档后再测。", "再测时 HTML 字节数低于阈值。"],
    en: ["The HTML read this time is over the size threshold", "This is not a lab speed score and LCP was not measured. The number in the evidence is the HTML byte size read here. Move huge inline scripts or repeated markup out of the document and check again.", "A re-check shows an HTML byte size under the threshold."],
  },
  "html-truncated": {
    severity: "unverified",
    draft: null,
    zh: ["HTML 超过读取上限，后面的内容没有分析", "本次不能对“缺少某个标签”下结论，因为文件被截断了。先把文档缩小到上限以内。", "再测时页面能在上限内读完。"],
    en: ["HTML exceeded the read cap, so the rest was not analyzed", "Missing-tag claims are withheld because the file was cut off. Shrink the document under the cap first.", "A re-check reads the page within the cap."],
  },
  "page-blocked": {
    severity: "unverified",
    draft: null,
    zh: ["robots.txt 不允许本工具抓取该页", "所以没有正文证据。若你希望做页面核对，需要允许本工具的 User-Agent（ChengjianSiteCheck）抓取该路径，或自行在允许抓取的页面上重试。", "再测时该路径允许抓取，或你改测一个允许抓取的网址。"],
    en: ["robots.txt does not allow this tool to fetch that page", "There is no on-page evidence because of that. To run the page checks, allow the User-Agent ChengjianSiteCheck on that path, or retry with a URL it is allowed to fetch.", "A re-check is allowed to fetch the path, or you submit a URL that is allowed."],
  },
  "http-status": {
    severity: "verified",
    draft: null,
    zh: ["页面没有返回 200", "先确认这个网址是不是你要诊断的公开页面。工具不会猜另一个地址。", "再测时该网址返回 200，且内容是你要检查的页面。"],
    en: ["The page did not return 200", "Confirm this is the public URL you meant. The tool will not guess a different address.", "A re-check returns 200 and the page you meant."],
  },
  "encoding-unread": {
    severity: "unverified",
    draft: null,
    zh: ["页面声明了非 UTF-8 编码，本次没有转码", "因此不对正文措辞下结论。请提供 UTF-8 页面后再测文字类项目。", "再测时页面为 UTF-8，或未声明其他编码。"],
    en: ["The page declared a non-UTF-8 charset and this check did not transcode it", "Wording checks were skipped. Serve UTF-8 and run the text checks again.", "A re-check sees UTF-8, or no other charset."],
  },
};

export function passLabel(code, lang) {
  return PASS[lang]?.[code] || PASS.zh[code] || code;
}

export function cardFor(code, lang, facts, input, worked) {
  const spec = SPECS[code];
  const labels = LABELS[lang] || LABELS.zh;
  if (!spec) {
    return {
      code,
      severity: "unverified",
      severityLabel: labels.unverified,
      worked: false,
      workedLabel: "",
      title: code,
      evidencePage: facts.page || "",
      evidenceLocation: facts.location || "",
      evidenceExcerpt: facts.excerpt || "",
      task: "",
      draft: "",
      draftNote: "",
      role: labels.roleText,
      acceptance: "",
      retest: labels.retestText,
    };
  }
  const text = spec[lang] || spec.zh;
  let draft = "";
  if (worked && spec.draft) {
    draft = code === "robots-blocks" ? spec.draft(facts, lang) : spec.draft(input, lang);
  }
  return {
    code,
    severity: spec.severity,
    severityLabel: labels[spec.severity],
    worked: Boolean(worked && draft),
    workedLabel: worked && draft ? labels.worked : "",
    title: text[0],
    evidencePage: facts.page || "",
    evidenceLocation: facts.location || "",
    evidenceExcerpt: facts.excerpt || "",
    task: text[1],
    draft: draft || "",
    draftNote: worked && draft ? "" : labels.draftOnlyOne,
    role: labels.roleText,
    acceptance: text[2],
    retest: labels.retestText,
  };
}

export function lockedTeaser(code, lang) {
  const spec = SPECS[code];
  const labels = LABELS[lang] || LABELS.zh;
  const text = spec ? (spec[lang] || spec.zh) : null;
  return {
    code,
    severity: spec?.severity || "unverified",
    severityLabel: labels[spec?.severity || "unverified"],
    title: text ? text[0] : code,
  };
}

export function knownCodes() {
  return Object.keys(SPECS);
}
