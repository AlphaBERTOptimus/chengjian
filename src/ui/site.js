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
