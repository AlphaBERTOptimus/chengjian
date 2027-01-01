import { botReport, citationReport, crawlerReport, geoReport, intentReport, mentionReport, monitorReport, promptReport, reportView, sentimentReport, taskProgress } from "./components.mjs";

const ui = JSON.parse(document.getElementById("ui-strings")?.textContent || "{}");
// 注册来源记录（首次触达）：落地带 UTM 或 referrer 是外站时，把渠道标记
// 写进第一方 cookie cj_src（90 天，SameSite=Lax）；已有 cookie 不覆盖。
// 只记渠道标记、来源域名和首次落地路径，不记完整链接、不做跨站追踪。
(function recordSource() {
  try {
    if (document.cookie.split(";").some((part) => part.trim().startsWith("cj_src="))) return;
    const params = new URLSearchParams(location.search);
    const clean = (value) => {
      const text = String(value || "").trim().toLowerCase().slice(0, 40);
      return /^[a-z0-9_-]+$/.test(text) ? text : "";
    };
    let referrerHost = "";
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.toLowerCase();
      if (host && host !== location.hostname) referrerHost = host;
    }
    const source = {
      utmSource: clean(params.get("utm_source")),
      utmMedium: clean(params.get("utm_medium")),
      utmCampaign: clean(params.get("utm_campaign")),
      referrerHost,
      landingPath: location.pathname,
      firstSeenAt: new Date().toISOString(),
    };
    if (!source.utmSource && !source.utmMedium && !source.utmCampaign && !source.referrerHost) return;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `cj_src=${encodeURIComponent(JSON.stringify(source))}; Path=/; Max-Age=${90 * 24 * 60 * 60}; SameSite=Lax${secure}`;
  } catch { /* 来源记录失败不影响页面 */ }
})();

const form = document.getElementById("diagnose");
const result = document.getElementById("result");
const menu = document.querySelector(".menu-toggle");
const nav = document.getElementById("site-nav");
let lastInput = null;
let lastReport = null;

menu?.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  menu.setAttribute("aria-expanded", String(open));
});

nav?.addEventListener("click", (event) => {
  if (!event.target.closest("a")) return;
  nav.classList.remove("is-open");
  menu?.setAttribute("aria-expanded", "false");
});

document.querySelectorAll("[data-phase]").forEach((button) => {
  button.addEventListener("click", () => {
    const phase = button.dataset.phase;
    document.querySelectorAll("[data-phase]").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    document.querySelectorAll("[data-phase-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.phasePanel !== phase;
    });
  });
});

document.querySelectorAll("[data-billing]").forEach((button) => {
  button.addEventListener("click", () => {
    const mode = button.dataset.billing === "annual" ? "annual" : "monthly";
    document.querySelectorAll("[data-billing]").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    document.querySelectorAll("[data-billing-amount], [data-billing-unit], [data-billing-sub]").forEach((el) => {
      if (el.dataset[mode]) el.textContent = el.dataset[mode];
    });
  });
});

function liveProgress(mode) {
  return ui.steps.map((label, index) => {
    if (mode === "read") {
      if (index === 0) return { label, state: "done" };
      if (index === 1) return { label, state: "active" };
      return { label, state: "todo" };
    }
    if (mode === "recheck") return { label, state: "done" };
    if (index < 3) return { label, state: "done" };
    if (index === 3) return { label, state: "active" };
    return { label, state: "todo" };
  });
}

function attachPrevious(report, previousTotal) {
  if (!report?.score || typeof previousTotal !== "number" || typeof report.score.total !== "number") return report;
  return { ...report, score: { ...report.score, previous: { total: previousTotal } } };
}

function toolButton(label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn-secondary";
  button.textContent = label;
  return button;
}

function downloadReport() {
  if (!lastReport) return;
  const payload = {
    format: "chengjian-report/1",
    savedAt: new Date().toISOString(),
    report: lastReport,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "chengjian-report.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function applyImport(previous) {
  if (!lastReport || !previous || typeof previous !== "object") return;
  const prevItems = [...(previous.findings || []), ...(previous.locked || [])].filter((item) => item && item.code);
  const nextCodes = new Set([...(lastReport.findings || []), ...(lastReport.locked || [])].map((item) => item.code));
  const rows = prevItems.map((item) => ({
    title: item.title || item.code,
    stateLabel: nextCodes.has(item.code) ? ui.still : ui.gone,
  }));
  const shown = attachPrevious(lastReport, previous.score?.total);
  lastReport = shown;
  paint(shown, rows, { recheckTitle: ui.compareTitle || ui.recheck });
}

function appendTools() {
  const tools = document.createElement("div");
  tools.className = "report-tools";
  const printBtn = toolButton(ui.print);
  printBtn.addEventListener("click", () => window.print());
  const downloadBtn = toolButton(ui.downloadJson);
  downloadBtn.addEventListener("click", downloadReport);
  const importBtn = toolButton(ui.importCompare);
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "application/json,.json";
  file.hidden = true;
  const error = document.createElement("p");
  error.className = "form-error";
  error.hidden = true;
  error.setAttribute("role", "alert");
  const showBad = () => {
    error.hidden = false;
    error.textContent = ui.importBad;
  };
  importBtn.addEventListener("click", () => file.click());
  file.addEventListener("change", async () => {
    const picked = file.files && file.files[0];
    file.value = "";
    if (!picked || picked.size > 500 * 1024 || !lastReport) {
      showBad();
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(await picked.text());
    } catch {
      showBad();
      return;
    }
    if (!parsed || parsed.format !== "chengjian-report/1" || !parsed.report || typeof parsed.report !== "object" || Array.isArray(parsed.report)) {
      showBad();
      return;
    }
    error.hidden = true;
    applyImport(parsed.report);
  });
  tools.append(printBtn, downloadBtn, importBtn, file, error);
  const reportEl = result.querySelector("[data-component=report]");
  if (reportEl) reportEl.insertAdjacentElement("afterend", tools);
  else result.prepend(tools);
}

function paint(report, rows, options = {}) {
  const model = {
    ...report,
    title: report.title || ui.resultTitle,
    reminder: report.reminder || ui.reminder,
    partialNote: report.partial ? ui.partial : "",
    labels: { ...ui.labels, ...(report.labels || {}) },
    progress: liveProgress(rows.length ? "recheck" : "ready"),
    recheckTitle: options.recheckTitle || ui.recheck,
    recheckNote: rows.length ? ui.recheckNote : "",
    recheckRows: rows,
  };
  result.innerHTML = `${reportView(model)}<p class="recheck-action"><button type="button" class="btn btn-secondary" id="recheck">${ui.recheck}</button></p>`;
  document.getElementById("recheck")?.addEventListener("click", () => {
    if (lastInput) run(lastInput, true);
  });
  appendTools();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  enhance(result);
  result.scrollIntoView({ behavior: motion ? "auto" : "smooth", block: "start" });
}

async function run(input, isRecheck) {
  const button = form?.querySelector("button[type=submit]");
  if (button) {
    button.disabled = true;
    button.textContent = ui.busy;
  }
  if (!isRecheck) result.innerHTML = taskProgress(liveProgress("read"));
  try {
    const response = await fetch("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
    });
    const data = await response.json();
    if (!data.ok) {
      const message = ui.errors[data.error] || ui.errors.unreachable;
      const alert = document.createElement("p");
      alert.className = "form-error";
      alert.setAttribute("role", "alert");
      alert.textContent = message;
      result.replaceChildren(alert);
      // The page check can fail while the AI mention sampling still
      // ran; show that section instead of hiding it behind the error.
      if (data.mention) {
        const section = document.createElement("section");
        section.className = "report";
        section.dataset.component = "report";
        section.innerHTML = mentionReport(data.mention);
        result.appendChild(section);
      }
      return;
    }
    let rows = [];
    let shown = data;
    if (isRecheck && lastReport) {
      const nextCodes = new Set([...(data.findings || []), ...(data.locked || [])].map((item) => item.code));
      rows = [...(lastReport.findings || []), ...(lastReport.locked || [])].map((item) => ({
        title: item.title,
        stateLabel: nextCodes.has(item.code) ? ui.still : ui.gone,
      }));
      shown = attachPrevious(data, lastReport.score?.total);
    }
    lastReport = shown;
    lastInput = input;
    paint(shown, rows);
  } catch {
    const alert = document.createElement("p");
    alert.className = "form-error";
    alert.setAttribute("role", "alert");
    alert.textContent = ui.errors.unreachable;
    result.replaceChildren(alert);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = ui.submit;
    }
  }
}

function enhance(root) {
  (root || document).querySelectorAll("[data-component=finding-board]").forEach((board) => {
    board.classList.add("is-ready");
  });
}

function copyFallback(value, finish) {
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
  finish();
}

document.addEventListener("click", (event) => {
  const pick = event.target.closest("[data-finding]");
  if (pick) {
    const board = pick.closest("[data-component=finding-board]");
    if (!board) return;
    const id = pick.dataset.finding;
    board.querySelectorAll("[data-finding]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button === pick));
    });
    board.querySelectorAll("[data-finding-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.findingPanel !== id;
    });
    board.classList.add("is-detail");
    return;
  }
  const back = event.target.closest("[data-back]");
  if (back) {
    back.closest("[data-component=finding-board]")?.classList.remove("is-detail");
    return;
  }
  const exp = event.target.closest("[data-export]");
  if (exp) {
    const report = exp.closest("[data-component=report]");
    if (!report) return;
    const blob = new Blob([report.innerText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "chengjian-report.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return;
  }
  const shareBtn = event.target.closest("[data-copy-link]");
  if (shareBtn) {
    const value = shareBtn.getAttribute("data-copy-link") || "";
    const note = shareBtn.closest("[data-component]")?.querySelector("[data-copy-note]") || shareBtn.parentElement?.querySelector("[data-copy-note]");
    const finish = () => { if (note) note.textContent = "链接已复制，发到微信或朋友圈就能分享"; shareBtn.textContent = "已复制"; };
    if (navigator.share) {
      navigator.share({ title: document.title, url: value }).then(finish).catch(() => {
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(value).then(finish).catch(() => copyFallback(value, finish));
        else copyFallback(value, finish);
      });
    } else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(value).then(finish).catch(() => copyFallback(value, finish));
    else copyFallback(value, finish);
    return;
  }
  const copyBtn = event.target.closest("[data-copy], [data-copy-text]");
  if (!copyBtn) return;
  const value = copyBtn.getAttribute("data-copy-text") || copyBtn.closest(".copy-block")?.querySelector("pre")?.textContent || "";
  const finish = () => { copyBtn.textContent = copyBtn.dataset.copied || (document.documentElement.lang === "zh-Hant" ? "已複製" : "已复制"); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(value).then(finish).catch(() => copyFallback(value, finish));
  else copyFallback(value, finish);
});

enhance(document);

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll(".reveal").forEach((node) => node.classList.add("is-in"));
} else {
  const revealNodes = document.querySelectorAll(".reveal");
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  revealNodes.forEach((node) => {
    node.classList.add("is-pending");
    revealObserver.observe(node);
  });
}

const monitorForm = document.getElementById("monitor-form");
monitorForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  monitorForm.dataset.handled = "1";
  const data = new FormData(monitorForm);
  const providers = [...monitorForm.querySelectorAll("input[name=providers]:checked")].map((item) => item.value);
  const button = monitorForm.querySelector("button[type=submit]");
  const out = document.getElementById("monitor-out") || document.getElementById("result");
  if (button) button.disabled = true;
  try {
    const response = await fetch("/api/monitor", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        brand: String(data.get("brand") || "").trim(),
        aliases: String(data.get("aliases") || ""),
        competitors: String(data.get("competitors") || ""),
        domain: String(data.get("domain") || "").trim(),
        questions: String(data.get("questions") || ""),
        country: String(data.get("country") || "").trim(),
        language: String(data.get("language") || "").trim(),
        providers,
        sentiment: monitorForm.querySelector("input[name=sentiment]")?.checked === true,
        lang: data.get("lang") === "en" ? "en" : data.get("lang") === "tw" ? "tw" : "zh",
      }),
    });
    const payload = await response.json();
    if (!payload.ok) {
      const message = payload.error === "budget"
        ? ui.budget
        : payload.error === "rate-limit"
          ? ui.monitorLimit
          : payload.error === "retry"
            ? (ui.errors?.retry || "")
            : (ui.monitorInput || ui.errors?.["bad-input"] || "");
      const alert = document.createElement("p");
      alert.className = "form-error";
      alert.setAttribute("role", "alert");
      alert.textContent = message;
      if (out) out.replaceChildren(alert);
      return;
    }
    if (out) out.innerHTML = monitorReport({ ...payload, labels: ui.monitorLabels || payload.labels || {} });
  } catch {
    const alert = document.createElement("p");
    alert.className = "form-error";
    alert.setAttribute("role", "alert");
    alert.textContent = ui.errors?.unreachable || "";
    if (out) out.replaceChildren(alert);
  } finally {
    if (button) button.disabled = false;
  }
});

const toolView = {
  geo: geoReport,
  citations: citationReport,
  crawlers: crawlerReport,
  bots: botReport,
  prompts: promptReport,
  intent: intentReport,
  sentiment: sentimentReport,
};

document.querySelectorAll("form[data-tool]").forEach((toolForm) => {
  toolForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    toolForm.dataset.handled = "1";
    const data = new FormData(toolForm);
    const button = toolForm.querySelector("button[type=submit]");
    const out = toolForm.parentElement.querySelector("[data-tool-out]");
    if (button) button.disabled = true;
    const providers = [...toolForm.querySelectorAll("input[name=providers]:checked")].map((item) => item.value);
    const body = {
      lang: data.get("lang") === "en" ? "en" : data.get("lang") === "tw" ? "tw" : "zh",
      brand: String(data.get("brand") || "").trim(),
      aliases: String(data.get("aliases") || ""),
      competitors: String(data.get("competitors") || ""),
      domain: String(data.get("domain") || "").trim(),
      questions: String(data.get("questions") || ""),
      topic: String(data.get("topic") || "").trim(),
      text: String(data.get("text") || ""),
      url: String(data.get("url") || "").trim(),
      repeats: data.get("repeats"),
      provider: String(data.get("provider") || ""),
      providers,
    };
    try {
      const response = await fetch(toolForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!payload.ok) {
        const message = payload.error === "retry"
          ? (ui.errors?.retry || "")
          : payload.error === "budget"
            ? ui.budget
            : payload.error === "rate-limit"
              ? ui.monitorLimit
              : (ui.monitorInput || ui.errors?.["bad-input"] || "");
        const alert = document.createElement("p");
        alert.className = "form-error";
        alert.setAttribute("role", "alert");
        alert.textContent = message;
        if (out) out.replaceChildren(alert);
        return;
      }
      const view = toolView[toolForm.dataset.tool];
      if (out && view) out.innerHTML = view(payload);
    } catch {
      const alert = document.createElement("p");
      alert.className = "form-error";
      alert.setAttribute("role", "alert");
      alert.textContent = ui.errors?.unreachable || "";
      if (out) out.replaceChildren(alert);
    } finally {
      if (button) button.disabled = false;
    }
  });
});

document.addEventListener("click", (event) => {
  const fill = event.target.closest("[data-fill-monitor]");
  if (!fill) return;
  const raw = fill.closest("[data-component=prompt-report]")?.querySelector("textarea")?.value || "";
  const area = document.querySelector("#monitor-form textarea[name=questions]");
  if (!area) return;
  const lines = raw.split("\n").map((item) => item.trim()).filter(Boolean).slice(0, 3);
  area.value = lines.join("\n");
  document.getElementById("monitor")?.scrollIntoView();
});

const sticky = document.querySelector("[data-sticky-check]");
const urlField = form?.querySelector('input[name="url"]');
if (sticky && urlField) {
  const placeSticky = () => {
    const narrow = window.matchMedia("(max-width: 899px)").matches;
    const gone = urlField.getBoundingClientRect().bottom < 8;
    sticky.classList.toggle("is-on", narrow && gone);
    document.body.classList.toggle("has-sticky", narrow && gone);
  };
  window.addEventListener("scroll", placeSticky, { passive: true });
  window.addEventListener("resize", placeSticky);
  sticky.addEventListener("click", () => {
    window.setTimeout(() => urlField.focus(), 0);
  });
  placeSticky();
}

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  form.dataset.handled = "1";
  const data = new FormData(form);
  const input = {
    brand: String(data.get("brand") || "").trim(),
    url: String(data.get("url") || "").trim(),
    description: String(data.get("description") || "").trim(),
    audience: String(data.get("audience") || "").trim(),
    questions: String(data.get("questions") || "").split(/\n/).map((item) => item.trim()).filter(Boolean),
    lang: data.get("lang") === "en" ? "en" : data.get("lang") === "tw" ? "tw" : "zh",
  };
  run(input, false);
});
