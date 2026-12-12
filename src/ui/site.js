import { reportView, taskProgress } from "./components.mjs";

const ui = JSON.parse(document.getElementById("ui-strings").textContent);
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

function paint(report, rows) {
  const model = {
    ...report,
    title: report.title || ui.resultTitle,
    reminder: report.reminder || ui.reminder,
    partialNote: report.partial ? ui.partial : "",
    labels: { ...ui.labels, ...(report.labels || {}) },
    progress: liveProgress(rows.length ? "recheck" : "ready"),
    recheckTitle: ui.recheck,
    recheckNote: rows.length ? ui.recheckNote : "",
    recheckRows: rows,
  };
  result.innerHTML = `${reportView(model)}<p class="recheck-action"><button type="button" class="btn btn-secondary" id="recheck">${ui.recheck}</button></p>`;
  document.getElementById("recheck")?.addEventListener("click", () => {
    if (lastInput) run(lastInput, true);
  });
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
      return;
    }
    let rows = [];
    if (isRecheck && lastReport) {
      const nextCodes = new Set([...(data.findings || []), ...(data.locked || [])].map((item) => item.code));
      rows = [...(lastReport.findings || []), ...(lastReport.locked || [])].map((item) => ({
        title: item.title,
        stateLabel: nextCodes.has(item.code) ? ui.still : ui.gone,
      }));
    }
    lastReport = data;
    lastInput = input;
    paint(data, rows);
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
  const copyBtn = event.target.closest("[data-copy]");
  if (!copyBtn) return;
  const value = copyBtn.closest(".copy-block")?.querySelector("pre")?.textContent || "";
  const finish = () => { copyBtn.textContent = copyBtn.dataset.copied || "已复制"; };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(value).then(finish).catch(() => copyFallback(value, finish));
  else copyFallback(value, finish);
});

enhance(document);

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const input = {
    url: String(data.get("url") || "").trim(),
    description: String(data.get("description") || "").trim(),
    audience: String(data.get("audience") || "").trim(),
    questions: String(data.get("questions") || "").split(/\n/).map((item) => item.trim()).filter(Boolean),
    lang: data.get("lang") === "en" ? "en" : "zh",
  };
  run(input, false);
});
