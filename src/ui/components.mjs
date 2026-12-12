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

export function botMatrix(matrix) {
  if (!matrix || !Array.isArray(matrix.bots) || !matrix.bots.length) return "";
  const items = matrix.bots.map((bot) => `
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

export function sopCard(card, labels, fictional) {
  if (card.locked) {
    return `<article class="sop-card sop-card--locked" data-component="sop-card" data-locked="true" data-severity="${esc(card.severity)}" data-code="${esc(card.code)}">
      <p class="pills"><span class="pill pill--${esc(card.severity)}">${esc(card.severityLabel)}</span></p>
      <h3>${esc(card.title)}</h3>
      <p>${esc(labels.lockedHint)}</p>
      <p><a class="btn btn-secondary" href="#coming-soon">${esc(labels.unlock)}</a> <span class="pill">${esc(labels.comingSoon)}</span></p>
    </article>`;
  }
  if (card.note) {
    return `<article class="sop-card" data-component="sop-card" data-severity="unverified" data-code="${esc(card.code)}">
      <p class="pills"><span class="pill pill--unverified">${esc(card.severityLabel || labels.unverified)}</span></p>
      <h3>${esc(card.title)}</h3>
      <p>${esc(card.why || card.detail || "")}</p>
    </article>`;
  }
  const draft = card.draft
    ? `<div class="copy-block"><pre>${esc(card.draft)}</pre><button type="button" class="btn btn-secondary" data-copy data-copied="${esc(labels.copied || "已复制")}">${esc(labels.copy || "复制")}</button></div>`
    : `<p>${esc(card.draftNote || "")}</p>`;
  return `<article class="sop-card${card.worked ? " sop-card--worked" : ""}" data-component="sop-card" data-severity="${esc(card.severity)}" data-code="${esc(card.code)}">
    <p class="pills">
      <span class="pill pill--${esc(card.severity)}">${esc(card.severityLabel)}</span>
      ${card.worked ? `<span class="pill pill--worked">${esc(card.workedLabel)}</span>` : ""}
    </p>
    <h3>${esc(card.title)}</h3>
    <div class="sop-row"><h4>${esc(labels.where || "页面与位置")}</h4>
      <p class="evidence-page">${evidenceHtml(card.evidencePage, fictional)}</p>
      <p class="evidence-loc">${esc(card.evidenceLocation)}</p>
    </div>
    <div class="sop-row"><h4>${esc(labels.evidence)}</h4>${card.evidenceExcerpt ? `<pre>${esc(card.evidenceExcerpt)}</pre>` : `<p>${esc(labels.noExcerpt || "")}</p>`}</div>
    <div class="sop-row"><h4>${esc(labels.why)}</h4><p>${esc(card.why || "")}</p></div>
    <div class="sop-row"><h4>${esc(labels.task)}</h4><p>${esc(card.task)}</p><p class="role-note">${esc(card.role || "")}</p></div>
    <div class="sop-row"><h4>${esc(labels.draft)}</h4>${draft}</div>
    <div class="sop-row"><h4>${esc(labels.acceptance)}</h4><p>${esc(card.acceptance)}</p></div>
    <div class="sop-row"><h4>${esc(labels.retest)}</h4><p>${esc(card.retest)}</p></div>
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
      panels.push(`<div class="finding-detail" data-finding-panel="${id}"${pressed ? "" : " hidden"}>${sopCard(card, labels, fictional)}</div>`);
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
  const passItems = (items) => (items || []).map((item) => `<li>${esc(item.label)}${item.detail ? ` <span>${esc(item.detail)}</span>` : ""}</li>`).join("");
  const splitPasses = Array.isArray(model.technicalPasses) || Array.isArray(model.contentPasses);
  const passes = splitPasses
    ? `${(model.technicalPasses || []).length ? `<section class="passes"><h3>${esc(labels.technical || labels.passes)}</h3><ul>${passItems(model.technicalPasses)}</ul></section>` : ""}${(model.contentPasses || []).length ? `<section class="passes"><h3>${esc(labels.content || labels.passes)}</h3><ul>${passItems(model.contentPasses)}</ul></section>` : ""}`
    : ((model.passes || []).length
      ? `<section class="passes"><h3>${esc(labels.passes)}</h3><ul>${passItems(model.passes)}</ul></section>`
      : "");
  const board = findingBoard(model, labels, fictional);
  const fetched = (model.fetched || []).length
    ? `<section class="fetched"><h3>${esc(labels.fetched)}</h3><ul>${model.fetched.map((item) => `<li>${esc(item.role)} · HTTP ${esc(item.status)} · ${esc(item.bytes)} B · ${evidenceHtml(item.url, fictional)}</li>`).join("")}</ul></section>`
    : "";
  return `<section class="report" data-component="report" data-fictional="${fictional ? "true" : "false"}">
    ${banner}
    ${model.kicker ? `<p class="kicker">${esc(model.kicker)}</p>` : ""}
    ${model.title ? `<h2>${esc(model.title)}</h2>` : ""}
    <p class="export-row"><button type="button" class="btn btn-secondary" data-export>${esc(labels.export || "导出本页报告")}</button></p>
    ${coverageBlock(model, labels)}
    ${intro}
    ${scorePanel(model.score)}
    ${progress}
    ${scope}
    ${model.reminder ? `<p class="reminder">${esc(model.reminder)}</p>` : ""}
    ${model.partialNote ? `<p class="reminder">${esc(model.partialNote)}</p>` : ""}
    ${recheck}
    ${passes}
    ${botMatrix(model.botMatrix)}
    ${board}
    ${fetched}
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
    const body = (provider.questions || []).map((item) => `<tr>
      <td>${esc(item.question)}</td>
      <td>${esc(item.probability || "")}</td>
      <td>${item.averageOrder == null ? "" : esc(item.averageOrder)}</td>
      <td>${esc(item.answered)}/${esc(item.asked)}</td>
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
          : `HTTP ${item.status}`;
    return `<li>${esc(item.id)} · HTTP ${esc(item.status)} · ${esc(verdict)}</li>`;
  }).join("");
  return `<section class="report" data-component="crawler-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p>${botMatrix(model.botMatrix)}<ul>${probes}</ul></section>`;
}

export function botReport(model) {
  const labels = model.labels || {};
  const word = { real: labels.real || "真", fake: labels.fake || "假", unverified: labels.unverified || "待验证" };
  const rows = (model.results || []).map((item) => `<li><strong>${esc(item.ip)}</strong> ${esc(word[item.verdict] || item.verdict)} ${esc(item.vendor || "")} ${esc(item.source || "")} ${esc((item.names || []).join(" "))}</li>`).join("");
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
  return `<section class="report" data-component="sentiment-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p><p>${esc(labels.positive || "夸奖")} ${esc(share.positive || "")} · ${esc(labels.neutral || "平淡")} ${esc(share.neutral || "")} · ${esc(labels.negative || "批评")} ${esc(share.negative || "")}</p><ul>${quotes}</ul></section>`;
}

export function intentReport(model) {
  const rows = (model.items || []).map((item) => `<li>${esc(item.question)} · ${item.ok ? `${esc(item.label)} · ${esc(item.page)}` : esc(model.labels?.unverified || "待验证")}</li>`).join("");
  return `<section class="report" data-component="intent-report"><h2>${esc(model.title || "")}</h2><p class="reminder">${esc(model.methodNote || "")}</p><ul>${rows}</ul></section>`;
}

export function pricingBoard(plans) {
  const cards = plans.map((plan) => `
    <article class="price-card${plan.featured ? " price-card--featured" : ""}">
      <h3>${esc(plan.name)}</h3>
      <p class="price">${esc(plan.price)}</p>
      ${plan.priceNote ? `<p class="price-note">${esc(plan.priceNote)}</p>` : ""}
      <ul>${plan.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      ${plan.buy ? `<details class="buy-panel">
        <summary class="btn btn-secondary">${esc(plan.buyLabel || "申请购买")}</summary>
        <p>${esc(plan.buyHint || "")}</p>
        <p>${esc(plan.emailLabel || "邮箱")} <strong>${esc(plan.buyEmail || "")}</strong></p>
        <p><button type="button" class="btn btn-secondary" data-copy-text="${esc(plan.buyEmail || "")}" data-copied="${esc(plan.copied || "已复制")}">${esc(plan.copyEmail || "复制邮箱")}</button></p>
        <p><button type="button" class="btn btn-secondary" data-copy-text="${esc(plan.buyBody || "")}" data-copied="${esc(plan.copied || "已复制")}">${esc(plan.copyBody || "复制邮件内容")}</button></p>
        <p><a href="${esc(plan.buy)}">${esc(plan.openMail || "用邮件客户端打开")}</a></p>
      </details>` : ""}
    </article>`).join("");
  return `<div class="pricing" data-component="pricing">${cards}</div>`;
}
