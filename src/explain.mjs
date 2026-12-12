/** Turns a rule code plus evidence into one SOP card. Drafts keep the visitor's full text. */

import { buildSitemapXml } from "./sitemap.mjs";

export const LABELS = {
  zh: {
    verified: "已验证发现",
    inferred: "推测性建议",
    unverified: "待验证",
    finding: "问题与证据",
    where: "页面与位置",
    why: "为什么",
    problem: "问题是什么",
    impact: "对生意的影响",
    fix: "怎么改",
    colleague: "给网站同事的说明",
    handOff: "把这条转给做网站的同事",
    topThree: "先改这三处",
    evidence: "本次证据",
    task: "修改步骤",
    draft: "可复制片段",
    role: "执行角色",
    acceptance: "验收方式",
    retest: "复测",
    worked: "完整修改示例",
    unlock: "解锁完整报告",
    comingSoon: "即将开放",
    page: "页面",
    location: "位置",
    roleText: "能改这个网站的人自己做就行。不必交给别人代做。人工服务不是必需步骤。",
    retestText: "改完后对同一网址再测一次。对照只留在这台浏览器里，服务器不保存上一次的结果。",
    draftOnlyOne: "免费结果里只有一条完整草稿，避免把你没写过的事实写进页面。",
    noInvent: "不要补上你没写过的电话、地址、资质、年限或客户名。",
    draftLong: "草稿较长，请先编辑再用。你填写的全文都保留着，没有在词中间截断。",
    jsLimit: "待验证：有些内容要等页面打开后才出现，这次没看清。",
  },
  en: {
    verified: "Verified finding",
    inferred: "Inferred suggestion",
    unverified: "Not yet verified",
    finding: "Problem and evidence",
    where: "Page and location",
    why: "Why",
    problem: "What is wrong",
    impact: "What it means for the business",
    fix: "What to change",
    colleague: "Note for the person who builds the site",
    handOff: "Pass this to the person who builds the site",
    topThree: "Fix these three first",
    evidence: "Evidence from this check",
    task: "Edit steps",
    draft: "Text you can copy",
    role: "Who does it",
    acceptance: "How to check it",
    retest: "Re-check",
    worked: "Fully worked example",
    unlock: "Unlock the full report",
    comingSoon: "Coming later",
    page: "Page",
    location: "Location",
    roleText: "Someone who can edit the site can do this. You do not need to hire anyone. A person is not a required step.",
    retestText: "Run the same URL again after the edit. The comparison stays in this browser. The server does not keep the previous result.",
    draftOnlyOne: "The free result includes one full draft, so this card does not invent more copy.",
    noInvent: "Do not add a phone number, address, credential, tenure, or customer name you did not type.",
    draftLong: "This draft is long. Edit it before use. The full text you typed is kept, and it was not cut off mid-word.",
    jsLimit: "Not yet verified: some words appear only after the page opens, so this check could not read them.",
  },
};

const PASS = {
  zh: {
    "title-ok": "网页标题写了",
    "meta-ok": "网页简介写了",
    "h1-ok": "有一个最显眼的大标题",
    "canonical-ok": "正本网址写得像一个网址；有没有打开、是否和收录一致，这次没查",
    "jsonld-ok": "给搜索引擎的补充说明能读通；内容和类型对不对，这次没核",
    "robots-open": "这些 AI 没有被挡在外面，可以读这一页",
    "sitemap-ok": "网站地图的格式能读；里面的网址能不能打开，这次没逐条打开",
    "llms-ok": "有一份给 AI 的说明文件，而且不是空的",
    "audience-ok": "页面文字里出现了你写的目标客户原话",
    "faq-ok": "页面上出现了你列的问题，或有常见问题这一节",
    "trust-ok": "看得到关于、联系或隐私的入口",
    "html-size-ok": "这一页不算太长",
  },
  en: {
    "title-ok": "The page title is present",
    "meta-ok": "The short summary is present",
    "h1-ok": "There is one main heading",
    "canonical-ok": "The official URL is written as an address; whether it opens or matches the index was not checked",
    "jsonld-ok": "The extra note for search engines can be read; its types and facts were not checked",
    "robots-open": "These AIs are not kept out, so they can read this page",
    "sitemap-ok": "The site map can be read; whether each listed URL opens was not checked",
    "llms-ok": "There is a non-empty note for AI tools",
    "audience-ok": "The page text includes the customer phrase you typed",
    "faq-ok": "The page includes a question you listed, or a questions section",
    "trust-ok": "An about, contact, or privacy link is visible",
    "html-size-ok": "This page is not too long",
  },
};

const TECHNICAL = new Set([
  "title-ok",
  "meta-ok",
  "h1-ok",
  "canonical-ok",
  "jsonld-ok",
  "robots-open",
  "sitemap-ok",
  "llms-ok",
  "html-size-ok",
]);

export function passGroup(code) {
  return TECHNICAL.has(code) ? "technical" : "content";
}

const OPTIONAL = new Set([
  "title-long",
  "meta-long",
  "h1-multiple",
  "llms-missing",
  "jsonld-absent",
  "canonical-missing",
  "sitemap-missing",
]);

export function sectionFor(card) {
  if (!card || card.severity === "unverified") return "unchecked";
  if (card.severity === "verified") return "priority";
  if (OPTIONAL.has(card.code)) return "optional";
  return "review";
}

function flat(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function lengthNote(parts, lang) {
  const long = parts.some((part) => flat(part).length > 180);
  if (!long) return "";
  return `${LABELS[lang].draftLong}\n\n`;
}

function metaSentence(input, lang) {
  const description = flat(input.description);
  const audience = flat(input.audience);
  if (!description) return "";
  return audience
    ? (lang === "en" ? `${description} For: ${audience}.` : `${description} 面向：${audience}。`)
    : description;
}

function draftMeta(input, lang) {
  const sentence = metaSentence(input, lang);
  if (!sentence) return null;
  const note = lengthNote([input.description, input.audience], lang);
  if (lang === "en") {
    return `${note}Suggested meta description using only what you typed:\n${sentence}\n${LABELS.en.noInvent}`;
  }
  return `${note}建议写入 meta description 的句子，只用你填写的内容：\n${sentence}\n${LABELS.zh.noInvent}`;
}

function draftTitle(input, lang) {
  const description = flat(input.description);
  if (!description) return null;
  const note = lengthNote([description], lang);
  if (lang === "en") return `${note}Suggested title, from your description only:\n${description}\n${LABELS.en.noInvent}`;
  return `${note}建议用作 title 的短句，只取自你的业务描述：\n${description}\n${LABELS.zh.noInvent}`;
}

function draftH1(input, lang) {
  const description = flat(input.description);
  if (!description) return null;
  const note = lengthNote([description], lang);
  if (lang === "en") return `${note}Suggested h1, from your description only:\n${description}\n${LABELS.en.noInvent}`;
  return `${note}建议用作 h1 的句子，只取自你的业务描述：\n${description}\n${LABELS.zh.noInvent}`;
}

function draftAudience(input, lang) {
  const audience = flat(input.audience);
  const description = flat(input.description);
  if (!audience && !description) return null;
  const note = lengthNote([audience, description], lang);
  if (lang === "en") {
    return `${note}Add a section in your own words. Suggested starting text, copied from what you typed:\n\nWho it is for\n${audience}\n\n${description}\n${LABELS.en.noInvent}`;
  }
  return `${note}用你自己的事实加一节。下面只复制你填写的内容：\n\n适用对象\n${audience}\n\n${description}\n${LABELS.zh.noInvent}`;
}

function draftFaq(input, lang) {
  const questions = (input.questions || []).map((item) => flat(item)).filter(Boolean).slice(0, 5);
  if (!questions.length) return null;
  const description = flat(input.description);
  const note = lengthNote([description, ...questions], lang);
  if (lang === "en") {
    const body = questions.map((question) => `Q: ${question}\nA: Answer only with facts you already know. Your description currently says: ${description}`).join("\n\n");
    return `${note}Open one block per question you listed. The questions below are yours; the tool did not invent the answers.\n\n${body}`;
  }
  const body = questions.map((question) => `问：${question}\n答：只用你已经确认的事实来写。你的业务描述目前是：${description}`).join("\n\n");
  return `${note}为你列出的每个问题留一节。问题原文来自你的输入，工具没有编造答案。\n\n${body}`;
}

function draftTrust(input, lang) {
  const description = flat(input.description);
  const audience = flat(input.audience);
  const note = lengthNote([description, audience], lang);
  if (lang === "en") {
    return `${note}On the about or contact page, publish the contact channel you already use. This draft repeats your facts and does not invent an email or phone number.\n\n${description}\nFor: ${audience}`;
  }
  return `${note}在关于或联系页写上你们已经在用的公开联系方式。下面只重复你提供的事实，没有编造邮箱或电话。\n\n${description}\n面向：${audience}`;
}

function draftLlms(input, lang) {
  const description = flat(input.description);
  const audience = flat(input.audience);
  const questions = (input.questions || []).map((item) => flat(item)).filter(Boolean).slice(0, 5);
  const note = lengthNote([description, audience], lang);
  if (lang === "en") {
    return [
      note.trimEnd(),
      "# Optional note for systems that read llms.txt",
      "# Google says Google Search does not use this file. It neither helps nor hurts visibility in Google Search.",
      "",
      description,
      audience ? `For: ${audience}` : "",
      questions.length ? `Questions to answer with confirmed facts only:\n${questions.map((item) => `- ${item}`).join("\n")}` : "",
      LABELS.en.noInvent,
    ].filter((line) => line !== "").join("\n");
  }
  return [
    note.trimEnd(),
    "# 给会读取 llms.txt 的其他系统。Google 写明 Google Search 不使用该文件，有或没有都不改变在 Google 的可见性。",
    "",
    description,
    audience ? `面向：${audience}` : "",
    questions.length ? `要用已确认事实回答的问题：\n${questions.map((item) => `- ${item}`).join("\n")}` : "",
    LABELS.zh.noInvent,
  ].filter((line) => line !== "").join("\n");
}

function draftRobots(facts, lang) {
  const bots = facts.blocked || [];
  if (!bots.length) return null;
  const path = facts.path && String(facts.path).startsWith("/") ? String(facts.path).split("?")[0] : "/";
  const lines = bots.map((item) => `User-agent: ${item.bot}\nAllow: ${path}`).join("\n\n");
  if (lang === "en") {
    return `Use this only if you want these crawlers to fetch ${path}. If the block is intentional, do nothing.\n\n${lines}`;
  }
  return `只有在你希望这些爬虫抓取 ${path} 时才使用。如果禁止是有意的，就不要改。\n\n${lines}`;
}

function draftSitemap(input, lang) {
  const built = buildSitemapXml(input.url);
  if (!built.ok && built.reason === "too-long") {
    return lang === "en"
      ? `This URL is ${built.length} characters. A sitemap loc holds at most 2048 characters. Shorten the URL first. No XML was produced.`
      : `这个网址有 ${built.length} 个字符，超过站点地图 loc 的 2048 字符上限。请先缩短网址。本次没有生成 XML。`;
  }
  if (!built.ok) {
    return lang === "en"
      ? "A well-formed sitemap could not be produced for this URL, so no XML was emitted."
      : "无法为这个网址生成通过格式自检的站点地图，因此没有输出 XML。";
  }
  if (lang === "en") {
    return `A minimal sitemap that lists only the URL you submitted. The URL is XML-escaped, and the file was parsed again after it was built.\n\n${built.xml}`;
  }
  return `一份只包含你提交的这个网址的站点地图，没有添加别的页面。网址已做 XML 转义，生成后又做了格式自检。\n\n${built.xml}`;
}

const JS_ABSENCE = new Set([
  "title-missing",
  "meta-missing",
  "h1-missing",
  "trust-missing",
  "audience-gap",
  "faq-gap",
  "canonical-missing",
  "jsonld-absent",
]);

const SPECS = {
  "title-missing": {
    severity: "verified",
    draft: draftTitle,
    zh: ["网页标题没写（title）", "title 是这份 HTML 文档自己声明的名称。没有它，标签页和摘录就缺少作者给出的名字。这不判断排名。", "在 head 里写一个 title，只描述你提交的业务，不写排名承诺。", "再测时能读到 title，且文字来自你的业务描述。"],
    en: ["The page title is missing", "The title is the name this HTML document gives itself. Without it, the tab and snippets lack that name. This is not a ranking judgment.", "Add one title in head. Describe the business you submitted. Do not promise a ranking.", "A re-check can read a title taken from your description."],
  },
  "title-long": {
    severity: "inferred",
    draft: draftTitle,
    zh: ["网页标题偏长，搜索结果里可能显示不全", "这不是扣分项。搜索结果里长标题可能显示不全。可改短，只保留你描述里的那句事实。", "用你已写的事实改短，不要另编宣传语。", "再测时 title 更短，且没有新增你没写过的宣传语。"],
    en: ["The page title is long and may be cut off in search results", "This is not a penalty. Long titles may be cut in search results.", "Shorten it using only your description.", "A re-check shows a shorter title and no new slogan you did not write."],
  },
  "meta-missing": {
    severity: "verified",
    draft: draftMeta,
    zh: ["网页简介没写（简介）", "meta description 是页面作者准备的摘要。没有这个元素，就没有这段作者摘要。它不是排名开关。", "在 head 里加上 meta name=\"description\"。内容只用你填写的业务描述和目标客户。", "再测时能看到该标签，且句子里含有你业务描述中的原话。"],
    en: ["The short page summary is missing", "A meta description is the summary the page author prepared. Its absence means that summary is not in the HTML. It is not a ranking switch.", "Add meta name=\"description\". Use only the description and audience you typed.", "A re-check shows the tag, and the sentence contains your own wording."],
  },
  "meta-long": {
    severity: "inferred",
    draft: draftMeta,
    zh: ["网页简介偏长，搜索结果里可能被截掉", "这不是排名扣分。过长的描述可能在搜索结果里被截断。", "用你已写的事实改短。", "再测时描述更短，且没有新编的资质。"],
    en: ["The short page summary is long and may be cut off", "This is not a ranking penalty. A long description may be truncated.", "Shorten it with facts you already wrote.", "A re-check shows a shorter description and no new credentials."],
  },
  "h1-missing": {
    severity: "verified",
    draft: draftH1,
    zh: ["页面上没有一个最显眼的大标题", "h1 是这份静态 HTML 里的正文标题。没有它，只说明这次读到的标记里没有这个元素，不说明脚本运行后的页面。", "在页面正文放一个 h1，写清这页是什么。不要为了关键词堆几个 h1。", "再测时恰好能看到一个 h1，文字来自你的描述。"],
    en: ["The page has no single main heading", "The h1 is the body heading in this static HTML. Its absence describes the markup that was read, not the page after scripts run.", "Put one h1 in the page body that says what the page is. Do not add several h1s for keywords.", "A re-check shows exactly one h1 taken from your description."],
  },
  "h1-multiple": {
    severity: "inferred",
    draft: null,
    zh: ["页面上有好几个大标题，主题容易看不清", "HTML 允许多个 h1。若读者分不清页面主题，保留一个主 h1 更清楚。这不是排名扣分。", "保留一个主 h1，其余改为 h2。", "再测时你能指出哪一个是页面主题。"],
    en: ["The page has several main headings, so the topic is unclear", "HTML allows multiple h1 elements. One main heading is easier to follow. This is not a ranking penalty.", "Keep one main h1 and change the others to h2.", "A re-check lets you point to the one topic heading."],
  },
  "canonical-missing": {
    severity: "inferred",
    draft: null,
    zh: ["没有标明哪个网址才是这一页的正本", "没有这个元素只说明文档里没有声明首选网址。不是每页都必须有，也不是排名开关。", "若这个网址就是你要被收录的地址，可以加 link rel=\"canonical\" 指向它。", "再测时能看到 canonical，且指向你确认的网址。"],
    en: ["The page does not say which URL is the official one", "A missing element only means the document does not name a preferred URL. It is not required on every page and it is not a ranking switch.", "If this URL is the one you want indexed, add link rel=\"canonical\" pointing at it.", "A re-check shows a canonical pointing at the URL you confirm."],
  },
  "canonical-invalid": {
    severity: "verified",
    draft: null,
    zh: ["标明的正本网址写得不像一个网址", "这里只检查语法能不能解析成 http(s) 网址。不检查目标能不能打开，也不检查它是否与索引一致。", "把 href 改成你确认的页面地址。不要指向你不拥有的页面。", "再测时 canonical 能被解析成一个 http(s) 网址。"],
    en: ["The official URL is not written as a usable address", "This check only asks whether the href parses as an http(s) URL. It does not fetch the target or compare indexes.", "Point href at the page URL you confirm. Do not point it at a page you do not control.", "A re-check can resolve the canonical to an http(s) URL."],
  },
  "jsonld-invalid": {
    severity: "verified",
    draft: null,
    zh: ["给搜索引擎的补充说明写坏了，读不出来", "解析失败只说明这段文本不是合法 JSON。不说明类型对不对，也不说明内容是否属实。", "修掉语法错误，或先删掉这段。不要为了 AI 另造一种标记。", "再测时要么没有 JSON-LD，要么现有 JSON-LD 的 JSON 能被解析。"],
    en: ["The extra note for search engines is broken and cannot be read", "A parse failure only means the text is not valid JSON. It does not judge types or whether the facts are true.", "Fix the syntax or remove the block. Do not invent a special AI markup.", "A re-check either finds no JSON-LD or parses the JSON."],
  },
  "jsonld-absent": {
    severity: "inferred",
    draft: null,
    zh: ["没有给搜索引擎的补充说明。这不是必须项", "结构化数据不是生成式搜索的必需项。没有它不等于页面不合格。", "只有当你本来就要争取富媒体结果时，才按对应文档去写。不要编造评分或评价。", "如果你决定不加，这一项可以保持为空。如果加了，再测时 JSON 应能解析。"],
    en: ["There is no extra note for search engines. It is not required", "Structured data is not required for generative search. Absence is not a failing grade.", "Add it only if you already want a rich result, using the docs for that result. Do not invent ratings or reviews.", "If you leave it out, that is acceptable. If you add some, a re-check should parse the JSON."],
  },
  "robots-blocks": {
    severity: "verified",
    draft: draftRobots,
    zh: ["网站挡住了一部分 AI 来读这一页", "证据里的规则匹配的是这次提交的路径。另一条路径上的规则，只有在它也匹配该路径时才会出现。本工具没有向这些产品提问。", "只有想让它们抓取该路径时，才调整对应的 Disallow。有意禁止的可以保留。", "再测时，你希望放行的令牌在该路径上不再被禁止；你有意保留的可以仍在。"],
    en: ["The site blocks some AI crawlers from reading this page", "The quoted rule matches the path you submitted. A homepage rule is not described as this page's rule unless it matches this path. This tool did not query those products.", "Change the Disallow only for tokens you want fetching this path. Keep a block that is intentional.", "On re-check, tokens you chose to allow are no longer blocked on this path."],
  },
  "robots-unread": {
    severity: "unverified",
    draft: null,
    zh: ["没能看清搜索引擎和 AI 的抓取规则", "规则未知时不能判断某个路径是否允许抓取，所以没有把正文缺失写成结论。", "请稍后重试。若文件过大或返回错误，需要先让 /robots.txt 在体积上限内可读取。", "再测时 robots.txt 能被读到，或确认站点没有该文件。"],
    en: ["The rules for search and AI crawlers could not be read", "Without the rules, this check cannot say whether a path is allowed, so it does not turn unread HTML into a missing-content finding.", "Try again later. If the file is huge or errors, make /robots.txt readable within the size cap.", "A re-check can read robots.txt, or confirm the file is absent."],
  },
  "sitemap-missing": {
    severity: "inferred",
    draft: draftSitemap,
    zh: ["没找到网站地图，搜索引擎可能漏掉一些页面", "没找到文件只说明这次请求没有拿到站点地图。这不保证收录，也不说明网站没有别的地图。", "如果还没有站点地图，可以放一个 /sitemap.xml，先只列出你确认存在的网址。", "再测时同一主机上能读到可解析的 urlset 或 sitemapindex。"],
    en: ["No site map was found, so search engines may miss pages", "A missing file only means this request did not receive a sitemap. It does not guarantee indexing, and it does not prove no other map exists.", "If you do not have one, publish /sitemap.xml listing only URLs you know exist.", "A re-check reads a parseable urlset or sitemapindex on the same host."],
  },
  "sitemap-invalid": {
    severity: "verified",
    draft: null,
    zh: ["网站地图这个地址打开了，但内容不像一份地图", "响应正文里既没有可解析的 urlset 或 sitemapindex，也没有这些根标签。", "让该地址返回站点地图 XML，或从 robots.txt 里去掉错误的 Sitemap 行。", "再测时正文能被解析为 urlset 或 sitemapindex。"],
    en: ["The site-map address opened, but the contents are not a map", "The body neither parses as urlset or sitemapindex nor contains those root tags.", "Return sitemap XML, or remove the bad Sitemap line from robots.txt.", "A re-check parses the body as urlset or sitemapindex."],
  },
  "sitemap-unvalidated": {
    severity: "unverified",
    draft: null,
    zh: ["看到了网站地图的样子，但是否完整还要再核", "能看到 urlset 或 sitemapindex 根标签，但这份正文没有通过 XML 格式校验。不能把它当成一份有效站点地图。", "按 XML 规则修好标记，或确认这个地址本来就不是要公开的地图。", "再测时要么 XML 能解析，要么确认不使用这个地址。"],
    en: ["This looks like a site map, but whether it is complete still needs a check", "A urlset or sitemapindex root tag is present, but the body did not pass XML validation. That is not a valid sitemap.", "Fix the markup so it is well-formed XML, or stop publishing this address as a sitemap.", "A re-check either parses the XML or you drop this address."],
  },
  "sitemap-offsite": {
    severity: "unverified",
    draft: null,
    zh: ["网站地图放在别的网站上，这次没有打开", "本工具不跨站抓取，所以没有下载它，也不能判断那个文件是否有效。", "若地图就在你自己的主机上，把它改到同一主机后再测。", "再测时应能在同一主机读到。"],
    en: ["The site map is on another website, so it was not opened", "This tool does not fetch across sites, so it did not download that file and cannot say if it is valid.", "If the map is yours, publish it on the same host and check again.", "A re-check should read it on the same host."],
  },
  "sitemap-unread": {
    severity: "unverified",
    draft: null,
    zh: ["网站地图没读完，不能说它没有", "可能是超时、体积上限或非 200。本次不把它算成“没有站点地图”。", "稍后重试，或先让文件在体积上限内返回。", "再测时能读到，或确认就是没有。"],
    en: ["The site map was not fully read, so it is not treated as missing", "It may have timed out, exceeded the size cap, or returned a non-200. This is not counted as “no sitemap”.", "Try again, or serve the file within the size cap.", "A re-check can read it, or confirm it is absent."],
  },
  "llms-missing": {
    severity: "inferred",
    draft: draftLlms,
    zh: ["没有单独给 AI 的说明文件。搜索不靠它排名", "Google 写明 Google Search（含生成式功能）不使用 LLMs.txt。没有这个文件不是缺陷。", "只有当你想给其他会读取该文件的系统一份说明时才需要加。这不是排名任务。", "如果你决定不加，再测时仍可以没有该文件。如果加了，再测时应返回非空正文。"],
    en: ["There is no separate note for AI tools. Search ranking does not depend on it", "Google says Google Search, including generative features, does not use LLMs.txt. Absence is not a defect.", "Add one only for some other system that reads it. This is not a ranking task.", "If you skip it, a re-check may still show it absent. If you add it, a re-check should return a non-empty body."],
  },
  "llms-unread": {
    severity: "unverified",
    draft: null,
    zh: ["没能确认有没有给 AI 的说明文件", "请求超时或返回了无法判断的状态。不要据此认为文件不存在。", "稍后重试。", "再测时得到 200 加非空正文，或明确的 404。"],
    en: ["Could not confirm whether a note for AI tools exists", "The request timed out or returned an unclear status. Do not treat that as proof the file is missing.", "Try again later.", "A re-check returns 200 with a body, or a clear 404."],
  },
  "audience-gap": {
    severity: "verified",
    draft: draftAudience,
    zh: ["页面文字里没有你写的目标客户原话", "这是字符串核对，不是语义理解，也没有执行 JavaScript 或计算 CSS 可见性。页面也许用了别的说法，或把这句话放在脚本里。", "若你希望这句话能被直接引用，就把你填写的适用对象原文写进静态 HTML。", "再测时静态 HTML 提取文本包含你填写的那一串原文。"],
    en: ["The page text does not include the customer phrase you typed", "This is a string check. JavaScript was not run, and CSS visibility was not calculated. The page may say it another way, or only inside a script.", "If you want that phrase to be quotable from the HTML, put your own audience sentence in the static HTML.", "A re-check finds the exact phrase you typed."],
  },
  "audience-unread": {
    severity: "unverified",
    draft: null,
    zh: ["页面文字太少，没能核对目标客户", "静态 HTML 提取文本太少、页面没读到，或编码不是 UTF-8。不能据此说页面没写清客户。", "提供 UTF-8 正文后再测。", "再测时能读到足够的 UTF-8 文本。"],
    en: ["There was too little page text to check the customer phrase", "There was too little static text, the page was not read, or the encoding was not UTF-8. That is not proof the page fails to name a customer.", "Serve enough UTF-8 text and check again.", "A re-check can read enough UTF-8 text."],
  },
  "faq-gap": {
    severity: "verified",
    draft: draftFaq,
    zh: ["页面上没看到你列的问题，也没有常见问题这一节", "这是原文核对。脚本里的问题和运行后才出现的段落，这次都看不到。", "用你列出的问题做一节问答。答案只写你能确认的事实。", "再测时能看到这些问题的原文，或一个明确的 FAQ 标题。"],
    en: ["The page does not show your questions or a questions section", "This compares strings. Questions that exist only in scripts, or only after scripts run, were not seen.", "Add a question section using the questions you listed. Answer only with facts you can confirm.", "A re-check shows those question strings, or a clear FAQ heading."],
  },
  "faq-unread": {
    severity: "unverified",
    draft: null,
    zh: ["页面文字太少，没能核对常见问题", "正文不足或页面没有完整读到。不能判断你的问题是否已经写在页面上。", "让页面在读取上限内返回正文后再测。", "再测时能读到正文。"],
    en: ["There was too little page text to check the questions", "There was not enough text, or the page was not fully read. That does not show whether your questions are already on the page.", "Serve the text within the read cap and check again.", "A re-check can read the text."],
  },
  "trust-missing": {
    severity: "verified",
    draft: draftTrust,
    zh: ["页面上看不到关于、联系或隐私的入口", "核对的是链接和静态文本，不是脚本渲染之后的导航。", "加上你们已经在用的关于或联系页，并放上现有的公开联系方式。不要新编一个电话或地址。", "再测时能看到关于、联系、隐私链接，或 mailto/tel。"],
    en: ["The page has no about, contact, or privacy link", "The check looks at links and static text, not navigation that appears only after scripts run.", "Add the about or contact page you already use, with the public contact channel you already have. Do not invent a phone number or address.", "A re-check finds an about, contact, or privacy link, or a mailto/tel."],
  },
  "html-heavy": {
    severity: "verified",
    draft: null,
    zh: ["这一页的文件偏大", "证据里的数字是本次读到的 HTML 字节数。没有测量 LCP，也不是实验室速度分数。", "把超大的内联脚本或重复标记移出文档后再测。", "再测时 HTML 字节数低于阈值。"],
    en: ["This page file is large", "The number is the HTML byte size read here. LCP was not measured, and this is not a lab speed score.", "Move huge inline scripts or repeated markup out of the document and check again.", "A re-check shows an HTML byte size under the threshold."],
  },
  "html-truncated": {
    severity: "unverified",
    draft: null,
    zh: ["这一页太长，后面的内容这次没看完", "文件被截断了，所以不能对“缺少某个标签”下结论。", "先把文档缩小到上限以内。", "再测时页面能在上限内读完。"],
    en: ["This page is so long that the rest was not read", "Missing-tag claims are withheld because the file was cut off.", "Shrink the document under the cap first.", "A re-check reads the page within the cap."],
  },
  "page-blocked": {
    severity: "unverified",
    draft: null,
    zh: ["网站不允许这次检查读取该页", "所以没有正文证据。这不是该页内容的结论。", "若你希望做页面核对，需要允许本工具的 User-Agent（ChengjianSiteCheck）抓取该路径。", "再测时该路径允许抓取，或你改测一个允许抓取的网址。"],
    en: ["The site does not allow this check to read that page", "There is no on-page evidence because of that. This is not a conclusion about the page's content.", "To run the page checks, allow the User-Agent ChengjianSiteCheck on that path.", "A re-check is allowed to fetch the path, or you submit a URL that is allowed."],
  },
  "http-status": {
    severity: "verified",
    draft: null,
    zh: ["这个网址没有正常打开", "状态码是这次请求的结果。工具不会猜另一个地址。", "先确认这个网址是不是你要诊断的公开页面。", "再测时该网址返回 200，且内容是你要检查的页面。"],
    en: ["This address did not open normally", "The status is the result of this request. The tool will not guess a different address.", "Confirm this is the public URL you meant.", "A re-check returns 200 and the page you meant."],
  },
  "encoding-unread": {
    severity: "unverified",
    draft: null,
    zh: ["页面文字编码这次没能读", "因此不对正文措辞下结论。", "请提供 UTF-8 页面后再测文字类项目。", "再测时页面为 UTF-8，或未声明其他编码。"],
    en: ["The page text encoding could not be read this time", "Wording checks were skipped.", "Serve UTF-8 and run the text checks again.", "A re-check sees UTF-8, or no other charset."],
  },
};

export function passLabel(code, lang) {
  return PASS[lang]?.[code] || PASS.zh[code] || code;
}

function blankCard(code, labels, facts) {
  return {
    code,
    severity: "unverified",
    severityLabel: labels.unverified,
    worked: false,
    workedLabel: "",
    title: code,
    why: "",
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

export function cardFor(code, lang, facts, input, worked) {
  const spec = SPECS[code];
  const labels = LABELS[lang] || LABELS.zh;
  const safeFacts = facts || {};
  if (!spec) return blankCard(code, labels, safeFacts);
  const text = spec[lang] || spec.zh;
  let draft = "";
  if (worked && spec.draft && !safeFacts.jsRendered) {
    draft = code === "robots-blocks" ? spec.draft(safeFacts, lang) : spec.draft(input, lang);
  }
  const card = {
    code,
    severity: spec.severity,
    severityLabel: labels[spec.severity],
    worked: Boolean(worked && draft),
    workedLabel: worked && draft ? labels.worked : "",
    title: text[0],
    why: text[1],
    evidencePage: safeFacts.page || "",
    evidenceLocation: safeFacts.location || "",
    evidenceExcerpt: safeFacts.excerpt || "",
    task: text[2],
    draft: draft || "",
    draftNote: worked && draft ? "" : labels.draftOnlyOne,
    role: labels.roleText,
    acceptance: text[3],
    retest: labels.retestText,
  };
  if (safeFacts.jsRendered && JS_ABSENCE.has(code)) {
    card.severity = "unverified";
    card.severityLabel = labels.unverified;
    card.why = labels.jsLimit;
    card.worked = false;
    card.workedLabel = "";
    card.draft = "";
    card.draftNote = labels.jsLimit;
    card.task = lang === "en"
      ? "Open the page yourself and see whether the words are really missing."
      : "请你自己打开页面，看这句话是不是真的没有。";
  }
  return card;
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
