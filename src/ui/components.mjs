/**
 * Presentation only. A later AI-agent-evaluation product can reuse these
 * renderers and the data-component hooks: task-progress, report, sop-card, pricing.
 * Callers pass already-written strings. This file does not invent findings.
 */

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
    return `<article class="sop-card sop-card--locked" data-component="sop-card" data-locked="true" data-severity="${esc(card.severity)}">
      <p class="pills"><span class="pill pill--${esc(card.severity)}">${esc(card.severityLabel)}</span></p>
      <h3>${esc(card.title)}</h3>
      <p>${esc(labels.lockedHint)}</p>
      <p><a class="btn btn-secondary" href="#coming-soon">${esc(labels.unlock)}</a></p>
    </article>`;
  }
  const compare = card.compare
    ? `<div class="compare" data-component="recheck">
        <p><span>${esc(card.compare.beforeLabel)}</span> ${esc(card.compare.before)}</p>
        <p><span>${esc(card.compare.afterLabel)}</span> ${esc(card.compare.after)}</p>
      </div>`
    : "";
  return `<article class="sop-card${card.worked ? " sop-card--worked" : ""}" data-component="sop-card" data-severity="${esc(card.severity)}" data-code="${esc(card.code)}">
    <p class="pills">
      <span class="pill pill--${esc(card.severity)}">${esc(card.severityLabel)}</span>
      ${card.worked ? `<span class="pill pill--worked">${esc(card.workedLabel)}</span>` : ""}
    </p>
    <div class="sop-row"><h3>${esc(labels.finding)}</h3>
      <p>${esc(card.title)}</p>
      <p class="evidence-page">${esc(labels.page)} ${evidenceHtml(card.evidencePage, fictional)}</p>
      <p class="evidence-loc">${esc(labels.location)} ${esc(card.evidenceLocation)}</p>
      ${card.evidenceExcerpt ? `<pre>${esc(card.evidenceExcerpt)}</pre>` : ""}
    </div>
    <div class="sop-row"><h4>${esc(labels.why || "为什么")}</h4><p>${esc(card.why || "")}</p></div>
    <div class="sop-row"><h4>${esc(labels.task)}</h4><p>${esc(card.task)}</p></div>
    <div class="sop-row"><h4>${esc(labels.draft)}</h4>${card.draft ? `<pre>${esc(card.draft)}</pre>` : `<p>${esc(card.draftNote)}</p>`}</div>
    <div class="sop-row"><h4>${esc(labels.role)}</h4><p>${esc(card.role)}</p></div>
    <div class="sop-row"><h4>${esc(labels.acceptance)}</h4><p>${esc(card.acceptance)}</p></div>
    <div class="sop-row"><h4>${esc(labels.retest)}</h4><p>${esc(card.retest)}</p></div>
    ${compare}
  </article>`;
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
  const unchecked = (model.unchecked || []).length
    ? `<section class="passes"><h3>${esc(labels.unchecked || "未检查")}</h3><ul>${model.unchecked.map((item) => `<li>${esc(item.title)}${item.detail ? ` <span>${esc(item.detail)}</span>` : ""}</li>`).join("")}</ul></section>`
    : "";
  const findings = (model.findings || []).map((card) => sopCard(card, labels, fictional)).join("");
  const locked = (model.locked || []).map((card) => sopCard({ ...card, locked: true }, labels, fictional)).join("");
  const fetched = (model.fetched || []).length
    ? `<section class="fetched"><h3>${esc(labels.fetched)}</h3><ul>${model.fetched.map((item) => `<li>${esc(item.role)} · HTTP ${esc(item.status)} · ${esc(item.bytes)} B · ${evidenceHtml(item.url, fictional)}</li>`).join("")}</ul></section>`
    : "";
  return `<section class="report" data-component="report" data-fictional="${fictional ? "true" : "false"}">
    ${banner}
    ${model.kicker ? `<p class="kicker">${esc(model.kicker)}</p>` : ""}
    ${model.title ? `<h2>${esc(model.title)}</h2>` : ""}
    ${intro}
    ${progress}
    ${scope}
    ${model.reminder ? `<p class="reminder">${esc(model.reminder)}</p>` : ""}
    ${model.partialNote ? `<p class="reminder">${esc(model.partialNote)}</p>` : ""}
    ${recheck}
    ${passes}
    ${unchecked}
    <div class="sop-list">${findings}${locked}</div>
    ${fetched}
  </section>`;
}

export function pricingBoard(plans) {
  const cards = plans.map((plan) => `
    <article class="price-card${plan.featured ? " price-card--featured" : ""}">
      <h3>${esc(plan.name)}</h3>
      <p class="price">${esc(plan.price)}</p>
      <ul>${plan.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </article>`).join("");
  return `<div class="pricing" data-component="pricing">${cards}</div>`;
}
