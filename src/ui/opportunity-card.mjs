// Shared renderer for opportunity action cards (sample report on the
// home page and real monitoring reports). Old stored advice items with
// only problem/impact/fix still render: missing sections are skipped.

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderOpportunityCard(card, zh) {
  const t = (a, b) => (zh ? a : b);
  const section = (title, body) => body ? `<h3>${esc(title)}</h3>${body}` : "";
  const para = (text) => text ? `<p>${esc(text)}</p>` : "";
  const list = (items, ordered = false) => items?.length
    ? `<${ordered ? "ol" : "ul"} class="opp-list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`
    : "";
  const drafts = (card.drafts || []).map((draft) => `
      <div class="opp-draft">
        <p class="opp-draft__label">${esc(draft.label)}</p>
        ${draft.before ? `<p class="opp-draft__before"><span>${t("改前", "Before")}</span>${esc(draft.before)}</p>` : ""}
        <div class="copy-block"><pre data-tw-convert>${esc(draft.text)}</pre><button type="button" class="btn btn-secondary" data-copy data-copied="${t("已复制", "Copied")}">${t("复制改稿", "Copy draft")}</button></div>
      </div>`).join("");
  const source = card.evidenceSource
    ? `<p class="opp-source">${card.evidenceSource.href
      ? `<a href="${esc(card.evidenceSource.href)}">${esc(card.evidenceSource.label)}</a>`
      : esc(card.evidenceSource.label)}</p>`
    : "";
  const effortOwner = [card.effort, card.owner].filter(Boolean).join(zh ? " · " : " · ");
  return `<article class="home-finding opp-card">
      ${card.meta ? `<p class="home-finding__meta">${esc(card.meta)}</p>` : ""}
      ${section(t("问题是什么", "What is wrong"), para(card.problem))}
      ${card.evidence ? `<p class="home-finding__evidence"><span>${t("证据", "Evidence")}</span>${esc(card.evidence)}</p>${source}` : ""}
      ${section(t("对业务的影响", "What it does to the business"), para(card.impact))}
      ${section(t("怎么改", "What to change"), `${para(card.fix)}${list(card.steps, true)}`)}
      ${drafts ? section(t("可直接粘贴的改稿", "Paste-ready drafts"), drafts) : ""}
      ${effortOwner ? section(t("谁来做 · 预计工作量", "Who does it · effort"), para(effortOwner)) : ""}
      ${card.benefit ? section(t("预期收益及依据", "Expected benefit and its basis"), `${para(card.benefit)}${para(card.benefitWhy)}`) : ""}
      ${card.acceptance?.length ? section(t("怎么验收", "How to check it worked"), list(card.acceptance)) : ""}
      ${section(t("不改的风险", "Risk of doing nothing"), para(card.risk))}
      ${section(t("复测安排", "Retest plan"), para(card.retest))}
    </article>`;
}

export function renderOpportunityCards(cards, zh) {
  return (cards || []).map((card) => renderOpportunityCard(card, zh)).join("");
}
