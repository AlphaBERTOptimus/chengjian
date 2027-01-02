/**
 * Presentation only. A later AI-agent-evaluation product can reuse these
 * renderers and the data-component hooks: task-progress, report, score, bot-matrix, sop-card, pricing.
 * Callers pass already-written strings. This file does not invent findings.
 * This file is also loaded in the browser, so it cannot import server modules.
 */

const OPTIONAL = new Set([
  "title-long",
  "meta-long",
  "h1-multiple",
  "llms-missing",
  "jsonld-absent",
  "canonical-missing",
  "sitemap-missing",
]);

function sectionFor(card) {
  if (!card || card.severity === "unverified") return "unchecked";
  if (card.severity === "verified") return "priority";
  if (OPTIONAL.has(card.code)) return "optional";
  return "review";
}

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function evidenceHtml(url, fictional) {
  if (!url) return "";
  if (fictional) return esc(url);
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return esc(url);
    const href = esc(parsed.href);
    return `<a href="${href}" rel="noreferrer noopener">${href}</a>`;
  } catch {
    return esc(url);
  }
}

function previousLine(score) {
  const prev = score.previous?.total;
  if (typeof prev !== "number" || typeof score.total !== "number") return "";
  const delta = score.total - prev;
  const sign = delta >= 0 ? "+" : "";
  return `${score.previousWord || "上次"} ${prev} → ${score.total} (${sign}${delta})`;
}

export function scorePanel(score) {
  if (!score || !Array.isArray(score.dimensions)) return "";
  const radius = 64;
  const circ = (2 * Math.PI * radius).toFixed(2);
  const ratio = typeof score.total === "number" ? Math.min(100, Math.max(0, score.total)) / 100 : 0;
  const offset = ((2 * Math.PI * radius) * (1 - ratio)).toFixed(2);
  const hasTotal = typeof score.total === "number";
  const number = hasTotal ? String(score.total) : "—";
  const dims = score.dimensions.map((dim) => `
    <li>
      <span class="dim-label">${esc(dim.label)}</span>
      <svg class="dim-bar" viewBox="0 0 100 8" aria-hidden="true">
        <rect class="bar-track" x="0" y="0" width="100" height="8"></rect>
        <rect class="bar-fill" x="0" y="0" width="${esc(dim.bar)}" height="8"></rect>
      </svg>
      <span class="dim-points">${esc(dim.points)}</span>
    </li>`).join("");
  const checks = score.dimensions.flatMap((dim) => dim.checks || []).map((check) => `
    <li data-state="${esc(check.state)}">
      <span>${esc(check.label)}</span>
      <span>${esc(check.stateLabel)}</span>
      <span>${esc(check.points)}</span>
    </li>`).join("");
  const previous = previousLine(score);
  return `<div class="score" data-component="score" data-band="${esc(score.band || "none")}">
    <div class="score-ring">
      <svg viewBox="0 0 160 160" role="img" aria-label="${esc(score.title)} ${esc(number)}">
        <circle class="ring-track" cx="80" cy="80" r="64" fill="none"></circle>
        <circle class="ring-fill" cx="80" cy="80" r="64" fill="none" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 80 80)"></circle>
      </svg>
      <p class="score-number"><span>${esc(number)}</span>${hasTotal ? "<small>/ 100</small>" : ""}</p>
    </div>
    <div class="score-body">
      <h3>${esc(score.title)}</h3>
      <p><span class="score-band">${esc(score.bandLabel)}</span></p>
      <p class="score-note">${esc(score.note || score.subtitle)}</p>
      <p class="score-coverage">${esc(score.coverageLine)}</p>
      ${score.lowCoverage && score.lowNote ? `<p class="score-low">${esc(score.lowNote)}</p>` : ""}
      ${previous ? `<p class="score-previous">${esc(previous)}</p>` : ""}
    </div>
    <ol class="score-dims">${dims}</ol>
    <details class="score-detail">
      <summary>${esc(score.detailTitle)}</summary>
      <ul class="score-checks">${checks}</ul>
    </details>
  </div>`;
}

const PRODUCT_NAME = {
  GPTBot: "ChatGPT",
  "ChatGPT-User": "ChatGPT",
  "OAI-SearchBot": "ChatGPT",
  "Google-Extended": "Gemini",
  PerplexityBot: "Perplexity",
  "Perplexity-User": "Perplexity",
  ClaudeBot: "Claude",
  "Claude-User": "Claude",
  "anthropic-ai": "Claude",
  "meta-externalagent": "Meta",
  "Applebot-Extended": "Apple",
  Amazonbot: "Amazon",
  "cohere-ai": "Cohere",
  CCBot: "Common Crawl",
  Bytespider: "豆包",
};

export function botMatrix(matrix) {
  if (!matrix || !Array.isArray(matrix.bots) || !matrix.bots.length) return "";
  const rank = { allowed: 0, unknown: 1, blocked: 2 };
  const grouped = new Map();
  for (const bot of matrix.bots) {
    const name = PRODUCT_NAME[bot.name];
    if (!name) continue;
    const prev = grouped.get(name);
    if (!prev || (rank[bot.state] || 0) > (rank[prev.state] || 0)) grouped.set(name, { name, state: bot.state, stateLabel: bot.stateLabel });
  }
  const items = [...grouped.values()].map((bot) => `
    <li data-state="${esc(bot.state)}">
      <span class="bot-name">${esc(bot.name)}</span>
      <span class="bot-state">${esc(bot.stateLabel)}</span>
    </li>`).join("");
  return `<section class="bot-matrix" data-component="bot-matrix">
    <h3>${esc(matrix.title)}</h3>
    <p class="bot-note">${esc(matrix.note)}</p>
    <ul class="bot-grid">${items}</ul>
  </section>`;
}

export function taskProgress(steps) {
  const items = (steps || []).map((step, index) => `
    <li data-state="${esc(step.state || "step")}">
      <span class="task-progress__index">${index + 1}</span>
      <span class="task-progress__label">${esc(step.label)}</span>
    </li>`).join("");
  return `<ol class="task-progress" data-component="task-progress">${items}</ol>`;
}

const PLAIN = {
  "title-missing": ["网页没有标题，别人不知道这是谁的网站。", "AI 推荐供应商时可能叫不出你的名字。", "给这一页写一个标题，写上品牌和你卖的产品。", ""],
  "title-long": ["标题太长，买家一眼看不完。", "摘要里可能被截断，看不清你卖什么。", "把标题收成一句，先写产品，再写品牌。", ""],
  "meta-missing": ["网页没有一句简介，看不出你卖什么。", "AI 推荐供应商时可能漏掉你。", "在首页加一句，说清楚你做什么产品、卖到哪些国家。", ""],
  "meta-long": ["简介太长，第一眼抓不住重点。", "AI 可能只截取半句，介绍就不完整。", "把简介收成一句，写清产品和卖到哪里。", ""],
  "h1-missing": ["页面上没有一句最显眼的大标题。", "买家和 AI 都要猜这页在讲什么。", "在页面最上面写一句大标题，和你卖的产品一致。", ""],
  "h1-multiple": ["页面上有好几个同样显眼的大标题。", "买家不知道该先看哪一句。", "只留一句大标题，其余改成小标题。", ""],
  "canonical-missing": ["页面没有写明哪一个网址才是正本。", "同一个产品可能被当成好几页，介绍被拆散。", "请同事标明这一页的正式网址。", "请写上这一页唯一的正式网址。"],
  "canonical-invalid": ["标明的正式网址不像一个能打开的地址。", "别人可能被带到打不开的页面。", "请同事把正式网址改成现在正在用的那一个。", "请改成一个能打开的正式网址。"],
  "jsonld-invalid": ["给搜索引擎的补充说明写乱了，读不出来。", "本可以多告诉 AI 的信息，现在用不上。", "请同事改好这段说明，或者先删掉。", "请修正这段补充说明的写法，或先去掉。"],
  "jsonld-absent": ["还没有给搜索引擎的补充说明。这不是必须的。", "不影响你先把标题和简介写清楚。", "如果暂时不需要，可以先不改。", "只有在你本来就要做更丰富的搜索结果时，再补这段说明。"],
  "robots-blocks": ["有的 AI 被挡在网站外面，读不到你的页面。", "买家向这些 AI 提问时，它们可能根本看不到你。", "请同事允许这些 AI 读取你的产品页。", "请不要把常见的 AI 访问挡在整站外面。"],
  "robots-unread": ["这次没看清网站有没有把 AI 挡在外面。", "还不能判断 AI 能不能读到你。", "过一会儿再测一次。", "请确认网站的访问说明能被正常打开。"],
  "sitemap-missing": ["没有一份网站地图，有些产品页可能不被发现。", "AI 和搜索可能只看到首页，看不到具体产品。", "请同事做一份地图，只列出真实存在的产品页。", "请提供一份能打开的网站地图，里面只放确认存在的网址。"],
  "sitemap-invalid": ["网站地图那个地址打开了，但内容不像一份地图。", "产品页可能还是不会被发现。", "请同事改成一份真正的网站地图，或先去掉这个地址。", "请让这个地址返回一份能读的网站地图。"],
  "sitemap-unvalidated": ["网站地图看起来不完整，还要再核。", "先不要把它当成全部产品都列进去了。", "请同事把这份地图改到能正常打开、内容完整。", "请把地图改成一份完整、能打开的清单。"],
  "sitemap-offsite": ["网站地图指向了别的网站。", "别人可能被带到不是你的页面。", "请同事把地图放在你自己的网站上。", "请把地图改到你们自己的网址上。"],
  "sitemap-unread": ["这次没看清网站地图。", "还不能判断产品页能不能被找到。", "过一会儿再测一次。", "请确认网站地图能被正常打开。"],
  "llms-missing": ["还没有一段专门告诉 AI 你是谁、卖什么。", "AI 只能靠普通网页猜，容易漏掉关键事实。", "用你能负责的事实，写一段给 AI 看的说明。", "请加一段简短说明，只写已经公开的事实。"],
  "llms-unread": ["这次没看清给 AI 的那段说明。", "还不能判断 AI 能不能用上你的事实。", "过一会儿再测一次。", "请确认那段说明能被正常打开。"],
  "audience-gap": ["页面上没有写你卖给谁。", "AI 不知道该把你推荐给哪一类买家。", "用买家自己的说法，写上你卖给谁。", ""],
  "audience-unread": ["这次没读完正文，还不能判断有没有写到客户。", "先不要当成页面没写。", "过一会儿再测一次。", ""],
  "faq-gap": ["买家常问的问题，页面上还没有。", "AI 回答这些问题时用不上你的页面。", "把买家常问的两三句写在页面上，并给出答案。", ""],
  "faq-unread": ["这次没读完正文，还不能判断有没有写上那些问题。", "先不要当成页面没写。", "过一会儿再测一次。", ""],
  "trust-missing": ["不容易找到关于我们、联系方式或隐私说明。", "买家和 AI 都会犹豫要不要相信这家公司。", "在页脚放上关于我们和联系方式，让人点得到。", ""],
  "html-heavy": ["这一页太长，读起来费劲。", "AI 可能读不完，就漏掉后面的产品信息。", "把最重要的产品说明放在页面前面，其余拆到别的页。", "请把页面收短，关键内容放在最前面。"],
  "html-truncated": ["这一页太长，这次没有读完。", "后面的内容有没有写清楚，还不能判断。", "先把最重要的话放在页面前面，再测一次。", "请把后面的内容分到新的页。"],
  "page-blocked": ["这一页打不开。", "买家和 AI 都进不来。", "请同事先让这一页能正常打开，然后再测。", "请检查这一页为什么打不开。"],
  "http-status": ["这一页没有正常打开。", "别人点进来看不到你的产品。", "请同事修好这一页，确认能打开后再测。", "请让这一页正常打开。"],
  "encoding-unread": ["这一页的文字读出来是乱的。", "买家和 AI 都可能看不懂。", "请同事用常见的文字方式重新保存这一页。", "请用通用的文字方式重新保存这一页。"],
  "content-not-requested": ["这次还没有对照你卖给谁、买家常问什么。", "只能先看标题和页面能不能被读到。", "想要内容建议时，再写你们是做什么的、卖给谁、买家常问什么。", ""],
  "content-unread": ["这次没读完正文，还不能对照你写的客户和问题。", "先不要当成页面没写这些话。", "过一会儿再测一次。", ""],
};

const PLAIN_EN = {
  "title-missing": ["The page has no title, so people cannot tell whose site this is.", "An AI recommending suppliers may not be able to name you.", "Write a title with your brand and the product you sell.", ""],
  "title-long": ["The title is too long to read at a glance.", "A short summary may cut it off before the product is clear.", "Make the title one sentence: product first, then the brand.", ""],
  "meta-missing": ["The page has no one-line summary, so it is unclear what you sell.", "An AI recommending suppliers may leave you out.", "Add one sentence on the home page: what you make, and which countries you sell to.", ""],
  "meta-long": ["The summary is too long to catch the point.", "An AI may keep only half a sentence.", "Cut it to one sentence: the product, and where you sell it.", ""],
  "h1-missing": ["The page has no one obvious heading.", "Buyers and AIs have to guess what the page is about.", "Put one big heading at the top that matches the product.", ""],
  "h1-multiple": ["Several headings look equally important.", "A buyer does not know which line to read first.", "Keep one main heading and make the others smaller.", ""],
  "canonical-missing": ["The page does not say which address is the official one.", "The same product can look like several pages.", "Ask your colleague to mark the official address.", "Write the one official address for this page."],
  "canonical-invalid": ["The official address does not look like a page that opens.", "People may be sent somewhere that does not open.", "Ask your colleague to use the address you use now.", "Change it to an address that opens."],
  "jsonld-invalid": ["The extra note for search tools is broken and cannot be read.", "Extra facts you could have given an AI are unused.", "Ask your colleague to fix that note, or remove it for now.", "Fix the extra note, or remove it."],
  "jsonld-absent": ["There is no extra note for search tools. It is not required.", "You can still fix the title and the summary first.", "Leave it out for now if you do not need it.", "Add it only if you already want a richer search result."],
  "robots-blocks": ["Some AIs are kept out of the site and cannot read the page.", "When a buyer asks those AIs, they may never see you.", "Ask your colleague to let these AIs read the product pages.", "Do not keep common AI visits out of the whole site."],
  "robots-unread": ["This check could not see whether AIs are kept out.", "It is not yet clear whether an AI can read you.", "Check again in a little while.", "Make sure the site's access note opens normally."],
  "sitemap-missing": ["There is no site map, so some product pages may not be found.", "Search and AI tools may see only the home page.", "Ask your colleague for a map that lists only real product pages.", "Publish a site map that lists only addresses you know exist."],
  "sitemap-invalid": ["The site-map address opened, but the contents are not a map.", "Product pages may still not be found.", "Ask your colleague to replace it with a real map, or remove the address.", "Make that address return a readable site map."],
  "sitemap-unvalidated": ["The site map does not look complete yet.", "Do not treat it as a full product list.", "Ask your colleague to make the map complete and openable.", "Turn it into a complete list that opens."],
  "sitemap-offsite": ["The site map points at another website.", "People may be sent to a page that is not yours.", "Ask your colleague to keep the map on your own site.", "Move the map to your own address."],
  "sitemap-unread": ["This check could not read the site map.", "It is not yet clear whether product pages can be found.", "Check again in a little while.", "Make sure the site map opens."],
  "llms-missing": ["There is no short note that tells an AI who you are and what you sell.", "An AI has to guess from ordinary pages and can miss a key fact.", "Write a short note from facts you can stand behind.", "Add a short note that uses only facts already public."],
  "llms-unread": ["This check could not read the note for AI tools.", "It is not yet clear whether an AI can use your facts.", "Check again in a little while.", "Make sure that note opens."],
  "audience-gap": ["The page does not say who you sell to.", "An AI does not know which buyers to recommend you to.", "Write who you sell to, in the buyer's own words.", ""],
  "audience-unread": ["The page was not fully read, so the customer line was not compared.", "Do not treat that as proof the words are missing.", "Check again in a little while.", ""],
  "faq-gap": ["Questions buyers ask are not on the page.", "An AI answering those questions cannot use your page.", "Put two or three buyer questions on the page, with answers.", ""],
  "faq-unread": ["The page was not fully read, so those questions were not compared.", "Do not treat that as proof they are missing.", "Check again in a little while.", ""],
  "trust-missing": ["About, contact, or privacy is hard to find.", "Buyers and AIs hesitate to trust the company.", "Put About and Contact in the footer, where a person can click them.", ""],
  "html-heavy": ["This page is too long to read comfortably.", "An AI may stop early and miss the product facts below.", "Put the important product facts first, and move the rest to other pages.", "Shorten the page and keep the key facts at the top."],
  "html-truncated": ["This page is so long that the check did not finish it.", "It is not yet clear whether the later facts are written.", "Put the important sentence first, then check again.", "Move the later parts onto new pages."],
  "page-blocked": ["This page does not open.", "Buyers and AIs cannot get in.", "Ask your colleague to make the page open, then check again.", "Find out why this page does not open."],
  "http-status": ["This page did not open normally.", "A visitor does not see your product.", "Ask your colleague to fix the page, then check again.", "Make this page open normally."],
  "encoding-unread": ["The words on this page come out garbled.", "Buyers and AIs may not understand them.", "Ask your colleague to save the page in a common text form.", "Save the page again in a common text form."],
  "content-not-requested": ["This check did not compare who you sell to or what buyers ask.", "It only looked at the title and whether the page can be read.", "Add what you sell, who buys it, and what buyers ask, when you want edit suggestions.", ""],
  "content-unread": ["The page was not fully read, so your customer line and questions were not compared.", "Do not treat that as proof the words are missing.", "Check again in a little while.", ""],
};

function plainVoice(card, labels) {
  const en = labels.problem === "What is wrong";
  if (labels.problem === "問題是什麼" && !card.plainProblem) {
    // 繁體版：服務端已把卡片文案轉成繁體，直接用卡片原文，
    // 不要落回下面的簡體白話表。
    return {
      problem: card.title || card.detail || "",
      impact: card.why || "",
      fix: card.task || "",
      colleague: "",
      draft: card.draft || card.plainDraft || "",
    };
  }
  if (card.plainProblem) {
    return {
      problem: card.plainProblem,
      impact: card.plainImpact || "",
      fix: card.plainFix || "",
      colleague: card.plainColleague || "",
      draft: card.plainDraft || "",
    };
  }
  const table = en ? PLAIN_EN : PLAIN;
  const row = table[card.code];
  if (row) return { problem: row[0], impact: row[1], fix: row[2], colleague: row[3], draft: card.plainDraft || "" };
  return {
    problem: card.title || card.detail || "",
    impact: en ? "Buyers and AIs may not understand this page." : "买家和 AI 可能看不懂这一页。",
    fix: en ? "Change the sentence so a buyer can see what you sell." : "把这句话改成买家能看懂你卖什么。",
    colleague: "",
    draft: card.plainDraft || "",
  };
}

export function sopCard(card, labels) {
  const voice = plainVoice(card, labels);
  if (card.locked) {
    return `<article class="sop-card sop-card--locked" data-component="sop-card" data-locked="true" data-severity="${esc(card.severity)}" data-code="${esc(card.code)}">
      <p class="pills"><span class="pill pill--${esc(card.severity)}">${esc(card.severityLabel)}</span></p>
      <h3>${esc(voice.problem)}</h3>
      <p>${esc(labels.lockedHint)}</p>
    </article>`;
  }
  const handoff = voice.colleague
    ? `<details><summary>${esc(labels.colleague || "")}</summary><p>${esc(voice.colleague)}</p></details>`
    : "";
  return `<article class="sop-card${card.worked ? " sop-card--worked" : ""}" data-component="sop-card" data-severity="${esc(card.severity)}" data-code="${esc(card.code)}">
    <p class="pills"><span class="pill pill--${esc(card.severity)}">${esc(card.severityLabel || labels.unverified || "")}</span></p>
    <h3>${esc(voice.problem)}</h3>
    <div class="sop-row"><h4>${esc(labels.problem || "")}</h4><p>${esc(voice.problem)}</p></div>
    <div class="sop-row"><h4>${esc(labels.impact || "")}</h4><p>${esc(voice.impact)}</p></div>
    <div class="sop-row"><h4>${esc(labels.fix || "")}</h4><p>${esc(voice.fix)}</p>
      ${voice.draft ? `<div class="copy-block"><pre data-tw-convert>${esc(voice.draft)}</pre><button type="button" class="btn btn-secondary" data-copy data-copied="${esc(labels.copied || "已复制")}">${esc(labels.copy || "复制")}</button></div>` : ""}
    </div>
    ${handoff}
  </article>`;
}

function coverageBlock(model, labels) {
  const coverage = model.coverage;
  if (!coverage) return "";
  const fictional = Boolean(model.fictional);
  const items = (rows) => (rows || []).map((row) => `<li>${esc(row.role)} · HTTP ${esc(row.status)} · ${evidenceHtml(row.url, fictional)}</li>`).join("");
  const missed = (coverage.missed || []).map((row) => `<li>${esc(row.role)} · ${esc(row.reason)}${row.url ? ` · ${evidenceHtml(row.url, fictional)}` : ""}</li>`).join("");
  return `<div class="coverage" data-component="coverage">
    <p>${esc(fictional ? (labels.coverageFictional || "") : (labels.coverageLead || ""))}</p>
    <h3>${esc(labels.gotPages || "取得的内容页")}</h3>
    ${(coverage.pages || []).length ? `<ul>${items(coverage.pages)}</ul>` : `<p>${esc(labels.noPages || "")}</p>`}
    <h3>${esc(labels.gotFiles || "取得的配置文件")}</h3>
    ${(coverage.files || []).length ? `<ul>${items(coverage.files)}</ul>` : `<p>${esc(labels.noFiles || "")}</p>`}
    <h3>${esc(labels.missed || "没有取得")}</h3>
    ${missed ? `<ul>${missed}</ul>` : `<p>${esc(labels.missedNone || "")}</p>`}
  </div>`;
}

function findingBoard(model, labels, fictional) {
  const cards = [
    ...(model.findings || []).map((card) => ({ ...card, locked: false })),
    ...(model.locked || []).map((card) => ({ ...card, locked: true })),
    ...(model.unchecked || []).map((item) => ({
      code: item.code,
      severity: "unverified",
      severityLabel: labels.unverified,
      title: item.title,
      why: item.detail,
      note: true,
      locked: false,
    })),
  ];
  const groups = [
    ["priority", labels.priority || "优先处理"],
    ["review", labels.review || "人工核对"],
    ["optional", labels.optional || "可选优化"],
    ["unchecked", labels.unchecked || "未检查"],
  ];
  if (!cards.length) return `<p class="reminder">${esc(labels.noActions || "")}</p>`;
  let index = 0;
  const buttons = [];
  const panels = [];
  for (const [key, heading] of groups) {
    const members = cards.filter((card) => sectionFor(card) === key);
    if (!members.length) continue;
    buttons.push(`<h3 class="finding-heading">${esc(heading)}</h3>`);
    for (const card of members) {
      const id = String(index);
      const pressed = index === 0;
      buttons.push(`<button type="button" class="finding-button" data-finding="${id}" aria-pressed="${pressed ? "true" : "false"}"><span class="pill pill--${esc(card.severity)}">${esc(card.severityLabel || "")}</span><span>${esc(card.title)}</span></button>`);
      panels.push(`<div class="finding-detail" data-finding-panel="${id}"${pressed ? "" : " hidden"}>${sopCard(card, labels)}</div>`);
      index += 1;
    }
  }
  return `<div class="finding-board" data-component="finding-board">
    <div class="finding-list">${buttons.join("")}</div>
    <div class="finding-details">
      <button type="button" class="btn btn-secondary finding-back" data-back>${esc(labels.back || "返回列表")}</button>
      ${panels.join("")}
    </div>
  </div>`;
}

/**
 * Free-check AI mention section. Kept separate from the page check:
 * "not tested" is shown as its own state with the plain reason, and
 * is never rendered as "not mentioned". Labels and reason text are
 * written by the server (free-sample.mjs); this only presents them.
 */
export function mentionReport(mention) {
  if (!mention || !Array.isArray(mention.engines) || !mention.engines.length) return "";
  const labels = mention.labels || {};
  const rows = mention.engines.map((engine) => {
    const state = engine.status === "mentioned"
      ? (labels.mentioned || "提到了")
      : engine.status === "not-mentioned"
        ? (labels.notMentioned || "这次没提到")
        : (labels.notTested || "未测");
    // Every not-tested engine shows its own plain-language reason
    // (timeout / error / not configured / limit), labelled as such
    // so it cannot be mistaken for "not mentioned".
    const detail = engine.status === "not-tested"
      ? `<p class="mention-reason" data-reason="${esc(engine.reason || "error")}">${esc(labels.notTestedReason || "未测原因")}：${esc(engine.reasonText || labels.notTested || "未测")}</p>`
      : `${engine.excerpt ? `<p>${esc(labels.excerpt || "")}：<q>${esc(engine.excerpt)}</q></p>` : ""}${engine.preview ? `<details><summary>${esc(labels.preview || "")}</summary><pre>${esc(engine.preview)}</pre></details>` : ""}`;
    return `<li data-engine="${esc(engine.id)}" data-status="${esc(engine.status)}">
      <strong>${esc(engine.name)}</strong>${engine.model ? ` <span class="mention-model">${esc(engine.model)}</span>` : ""} · <span class="mention-state">${esc(state)}</span>
      ${detail}
    </li>`;
  }).join("");
  const register = mention.registerNote
    ? `<p class="reminder">${esc(mention.registerNote)} <a href="${esc(mention.registerHref || "/register")}">${esc(labels.register || "")}</a></p>`
    : "";
  return `<section class="mention" data-component="mention">
    <h3>${esc(labels.title || "AI 有没有提到你的品牌")}</h3>
    <p class="reminder">${esc(mention.methodNote || "")}</p>
    <p>${esc(labels.question || "")}：<q>${esc(mention.question || "")}</q></p>
    ${mention.questionNote ? `<p class="reminder">${esc(mention.questionNote)}</p>` : ""}
    <p>${esc(labels.askedAt || "")}：${esc(mention.askedAtLabel || mention.askedAt || "")}</p>
    ${register}
    <ul class="mention-list">${rows}</ul>
  </section>`;
}

export function reportView(model) {
  const labels = model.labels;
  const fictional = Boolean(model.fictional);
  const progress = model.progress ? taskProgress(model.progress) : "";
  const banner = model.banner ? `<p class="stamp">${esc(model.banner)}</p>` : "";
  const intro = model.intro ? `<p class="report-intro">${esc(model.intro)}</p>` : "";
  const scope = (model.outOfScope || []).length
    ? `<aside class="scope-block" data-component="out-of-scope"><h3>${esc(model.outOfScope[0].title)}</h3><ul>${model.outOfScope.map((item) => `<li>${esc(item.detail)}</li>`).join("")}</ul></aside>`
    : "";
  const recheck = (model.recheckRows || []).length
    ? `<div class="recheck" data-component="recheck">
        <h3>${esc(model.recheckTitle || labels.retest)}</h3>
        ${model.recheckNote ? `<p>${esc(model.recheckNote)}</p>` : ""}
        <ul>${model.recheckRows.map((row) => `<li><span>${esc(row.stateLabel)}</span> ${esc(row.title)}</li>`).join("")}</ul>
      </div>`
    : "";
  const passItems = (items) => (items || []).map((item) => `<li>${esc(item.label)}</li>`).join("");
  const splitPasses = Array.isArray(model.technicalPasses) || Array.isArray(model.contentPasses);
  const passes = splitPasses
    ? `${(model.technicalPasses || []).length ? `<section class="passes"><h3>${esc(labels.technical || labels.passes)}</h3><ul>${passItems(model.technicalPasses)}</ul></section>` : ""}${(model.contentPasses || []).length ? `<section class="passes"><h3>${esc(labels.content || labels.passes)}</h3><ul>${passItems(model.contentPasses)}</ul></section>` : ""}`
    : ((model.passes || []).length
      ? `<section class="passes"><h3>${esc(labels.passes)}</h3><ul>${passItems(model.passes)}</ul></section>`
      : "");
  const board = findingBoard(model, labels, fictional);
  const top = (model.findings || []).slice(0, 3).map((card) => plainVoice(card, labels).problem);
  const topThree = top.length
    ? `<section class="top-three"><h3>${esc(labels.topThree || "")}</h3><ol>${top.map((line) => `<li>${esc(line)}</li>`).join("")}</ol></section>`
    : "";
  return `<section class="report" data-component="report" data-fictional="${fictional ? "true" : "false"}">
    ${banner}
    ${model.kicker ? `<p class="kicker">${esc(model.kicker)}</p>` : ""}
    ${model.title ? `<h2>${esc(model.title)}</h2>` : ""}
    <p class="export-row"><button type="button" class="btn btn-secondary" data-export>${esc(labels.export || "导出本页报告")}</button></p>
    ${intro}
    ${model.shareUrl ? `<p class="share-row" data-component="share-report"><button type="button" class="btn btn-secondary" data-copy-link="${esc(model.shareUrl)}">${esc(model.shareLabel || "复制分享链接")}</button> <a href="${esc(model.shareUrl)}">${esc(model.shareOpenLabel || "打开分享页")}</a> <span data-copy-note aria-live="polite"></span></p>` : ""}
    ${mentionReport(model.mention)}
    ${model.mention ? `<h3 class="page-check-title">${esc(model.mention.labels?.pageTitle || labels.pageTitle || "页面检查")}</h3>` : ""}
    ${scorePanel(model.score)}
    ${topThree}
    ${progress}
    ${scope}
    ${model.reminder ? `<p class="reminder">${esc(model.reminder)}</p>` : ""}
    ${model.partialNote ? `<p class="reminder">${esc(model.partialNote)}</p>` : ""}
    ${recheck}
    ${passes}
    ${botMatrix(model.botMatrix)}
    ${board}
  </section>`;
}

export function monitorReport(model) {
  const labels = model.labels || {};
  const missing = labels.missing || "未取得回答";
  const providers = (model.providers || []).map((provider) => {
    const rows = (provider.questions || []).map((item) => `
      <tr>
        <td>${esc(item.question)}</td>
        <td>${item.ok ? (item.mentioned ? esc(labels.mentioned || "提到") : esc(labels.notMentioned || "未提到")) : esc(missing)}</td>
        <td>${item.ok && item.cited ? esc(labels.cited || "引用了域名") : esc(labels.notCited || "未引用域名")}</td>
        <td>${esc((item.competitors || []).join("、"))}</td>
        <td>${item.ok ? (item.excerpt ? `<q>${esc(item.excerpt)}</q>` : "") : ""}${item.sentiment ? `<p>${esc(labels.sentimentCol || "情感")} ${esc(item.sentiment.label)} <q>${esc(item.sentiment.sentence)}</q></p>` : ""}</td>
        <td>${item.ok && item.preview ? `<pre>${esc(item.preview)}</pre>` : ""}</td>
      </tr>`).join("");
    return `<section class="monitor-provider" data-provider="${esc(provider.id)}">
      <h3>${esc(provider.name)}</h3>
      <p class="monitor-summary">${esc(labels.summaryMention || "提及")} ${esc(provider.mentioned)}/${esc(provider.answered)} · ${esc(labels.summaryCite || "引用域名")} ${esc(provider.cited)}/${esc(provider.answered)} · ${esc(labels.asked || "提问")} ${esc(provider.asked)} · ${esc(provider.model)}</p>
      <div class="monitor-table-wrap">
        <table class="monitor-table">
          <thead><tr>
            <th>${esc(labels.question || "问题")}</th>
            <th>${esc(labels.mention || "提及")}</th>
            <th>${esc(labels.domainCol || labels.domain || "域名")}</th>
            <th>${esc(labels.competitorsCol || labels.competitors || "竞品")}</th>
            <th>${esc(labels.excerpt || "摘录")}</th>
            <th>${esc(labels.preview || "回答预览")}</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;
  }).join("");
  return `<section class="report monitor-report" data-component="monitor-report">
    <h2>${esc(model.title || labels.monitorTitle || "AI品牌词查询")}</h2>
    <p class="reminder">${esc(model.methodNote || "")}</p>
    ${model.sentimentNote ? `<p class="reminder">${esc(model.sentimentNote)}</p>` : ""}
    ${providers}
  </section>`;
}

export function geoReport(model) {
  const labels = model.labels || {};
  const rows = (model.providers || []).map((provider) => {
    const missing = labels.missing || "未取得回答";
    const body = (provider.questions || []).map((item) => `<tr>
      <td>${esc(item.question)}</td>
      <td>${item.answered ? esc(item.probability || "") : esc(missing)}</td>
      <td>${item.answered && item.averageOrder != null ? esc(item.averageOrder) : ""}</td>
      <td>${item.answered ? `${esc(item.answered)}/${esc(item.asked)}` : `${esc(missing)} · 0/${esc(item.asked)}`}</td>
    </tr>`).join("");
    return `<section><h3>${esc(provider.name)}</h3>
      <div class="monitor-table-wrap"><table class="monitor-table"><thead><tr>
        <th>${esc(labels.question || "问题")}</th>
        <th>${esc(labels.probability || "出现次数")}</th>
        <th>${esc(labels.average || "平均位置")}</th>
        <th>${esc(labels.answered || "取得回答")}</th>
      </tr></thead><tbody>${body}</tbody></table></div></section>`;
  }).join("");
  return `<section class="report" data-component="geo-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p>${rows}</section>`;
}

export function citationReport(model) {
  const labels = model.labels || {};
  const rows = (model.providers || []).map((provider) => {
    const questions = (provider.questions || []).map((item) => {
      if (!item.ok) return `<p>${esc(item.question)} · ${esc(labels.missing || "未取得回答")}</p>`;
      const urls = (item.urls || []).map((url) => `<li>${url.yours ? esc(labels.yours || "属于你的域名") : esc(labels.other || "其他网址")} · ${esc(url.url)}</li>`).join("");
      return `<section><h3>${esc(item.question)}</h3><ul>${urls}</ul></section>`;
    }).join("");
    return `<section><h3>${esc(provider.name)}</h3>${questions}</section>`;
  }).join("");
  return `<section class="report" data-component="citation-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p>${rows}</section>`;
}

export function crawlerReport(model) {
  const labels = model.labels || {};
  const probes = (model.probes || []).map((item) => {
    const verdict = item.verdict === "blocked"
      ? (labels.blocked || "被挡住")
      : item.verdict === "open"
        ? (labels.open || "这次返回了页面")
        : item.verdict === "unreachable"
          ? (labels.unreachable || "没有连上")
          : (labels.unreachable || "没有连上");
    return `<li>${esc(verdict)}</li>`;
  }).join("");
  return `<section class="report" data-component="crawler-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p>${botMatrix(model.botMatrix)}<ul>${probes}</ul></section>`;
}

export function botReport(model) {
  const labels = model.labels || {};
  const rows = (model.results || []).map((item) => {
    const company = String(item.vendor || "").replace(/bot/ig, "").trim();
    const verdict = item.verdict === "real"
      ? (labels.real || "真")
      : item.verdict === "fake"
        ? (labels.fake || "假")
        : (labels.unverified || "待验证");
    return `<li><strong>${esc(item.ip)}</strong> ${esc(verdict)}${company ? ` · ${esc(company)}` : ""}</li>`;
  }).join("");
  return `<section class="report" data-component="bot-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p><ul>${rows}</ul></section>`;
}

export function promptReport(model) {
  const labels = model.labels || {};
  const text = (model.questions || []).join("\n");
  return `<section class="report" data-component="prompt-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p><textarea readonly rows="10">${esc(text)}</textarea><p><button type="button" class="btn btn-secondary" data-fill-monitor>${esc(labels.fill || "填进问题表")}</button></p><p class="quota">${esc(labels.fillNote || "")}</p></section>`;
}

export function sentimentReport(model) {
  const labels = model.labels || {};
  const share = model.share || {};
  const quotes = (model.items || []).map((item) => `<li>${esc(item.label)} · ${esc(item.sentence)}</li>`).join("");
  const empty = !(model.items || []).length
    ? `<p class="reminder">${esc(model.emptyNote || labels.sentimentEmpty || "这次回答里没有可判定的品牌原句。")}</p>`
    : `<p>${esc(labels.positive || "夸奖")} ${esc(share.positive || "")} · ${esc(labels.neutral || "平淡")} ${esc(share.neutral || "")} · ${esc(labels.negative || "批评")} ${esc(share.negative || "")}</p><ul>${quotes}</ul>`;
  return `<section class="report" data-component="sentiment-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p>${empty}</section>`;
}

export function intentReport(model) {
  const rows = (model.items || []).map((item) => `<li>${esc(item.question)} · ${item.ok ? `${esc(item.label)} · ${esc(item.page)}` : esc(model.labels?.unverified || "待验证")}</li>`).join("");
  return `<section class="report" data-component="intent-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p><ul>${rows}</ul></section>`;
}

function featureList(items) {
  return `<ul>${(items || []).map((item) => {
    const sep = /[\u3400-\u9fff]/.test(item.title) ? "：" : ": ";
    return `<li><span><strong>${esc(item.title)}</strong>${item.text ? `${sep}${esc(item.text)}` : ""}</span></li>`;
  }).join("")}</ul>`;
}

function buyPanel(plan) {
  if (!plan.buy) return "";
  return `<details class="buy-panel">
        <summary class="btn-buy">${esc(plan.buyLabel || "申请购买")}</summary>
        <p>${esc(plan.buyHint || "")}</p>
        <p><a class="btn btn-secondary" href="${esc(plan.buy)}">${esc(plan.openMail || "去首页留资联系")}</a></p>
      </details>`;
}

export function pricingBoard({ plans = [], once = null, compare = null, lang = "zh" } = {}) {
  const cards = plans.map((plan) => `
    <article class="price-card${plan.featured ? " price-card--featured" : ""}">
      ${plan.badge ? `<p class="price-card__badge">${esc(plan.badge)}</p>` : ""}
      <header class="price-card__head">
        <p class="tier">${esc(plan.name)}</p>
        <p class="amt">${plan.annualAmount ? `<span data-billing-amount data-monthly="${esc(plan.amount)}" data-annual="${esc(plan.annualAmount)}">${esc(plan.amount)}</span> <span data-billing-unit data-monthly="${esc(plan.unit)}" data-annual="${esc(plan.annualUnit)}">${esc(plan.unit)}</span>` : `${esc(plan.amount)} <span>${esc(plan.unit)}</span>`}</p>
        ${plan.sub ? `<p class="price-sub">${[].concat(plan.sub).map((line, i) => `<span${plan.annualSub ? ` data-billing-sub data-monthly="${esc(line)}" data-annual="${esc([].concat(plan.annualSub)[i] || line)}"` : ""}>${esc(line)}</span>`).join("")}</p>` : ""}
        ${plan.pitch ? `<p class="pitch">${esc(plan.pitch)}</p>` : ""}
      </header>
      <div class="price-card__body">
        ${plan.heading ? `<p class="include">${esc(plan.heading)}</p>` : ""}
        ${featureList(plan.items)}
        ${buyPanel(plan)}
      </div>
    </article>`).join("");
  const onceHtml = once ? `
    <article class="price-once">
      <div class="price-once__id">
        <p class="tier">${esc(once.name)}</p>
        <p class="amt">${esc(once.amount)} <span>${esc(once.unit)}</span></p>
        ${once.sub ? `<p class="price-sub">${esc(once.sub)}</p>` : ""}
        ${once.pitch ? `<p class="pitch">${esc(once.pitch)}</p>` : ""}
      </div>
      ${featureList(once.items)}
      ${buyPanel(once)}
    </article>` : "";
  const table = compare ? `
    <p class="compare-jump"><a href="#plan-compare">${esc(compare.link)}</a></p>
    <p class="table-scroll-hint">${lang === "en" ? "← Swipe →" : "← 左右滑动 / Swipe →"}</p><div class="compare-scroll" id="plan-compare">
      <table class="plan-compare">
        <caption>${esc(compare.title)}</caption>
        <thead><tr>${compare.headers.map((cell) => `<th scope="col">${esc(cell)}</th>`).join("")}</tr></thead>
        <tbody>${compare.rows.map((row) => `<tr><th scope="row">${esc(row.name)}</th>${row.cells.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>` : "";
  return `<div data-component="pricing"><div class="pricing">${cards}</div>${onceHtml}${table}</div>`;
}
