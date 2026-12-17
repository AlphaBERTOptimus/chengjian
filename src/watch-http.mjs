import { enabledProviders } from "./monitor.mjs";
import { effectivePlanId, expiredMessage, planById } from "./plans.mjs";
import { newToken } from "./store.mjs";
import {
  addPromptLines,
  blankProject,
  buildAdvice,
  brandPrompts,
  fanOut,
  promptsFromKeyword,
  rollCounters,
  runDue,
  runProject,
  setEngines,
  setFrequency,
  pushNotice,
  summarize,
  toCsv,
  toPdf,
} from "./watch.mjs";
import { renderProject, renderTrends, renderWatchHome, sampleProject } from "./ui/watch-page.mjs";
import { INTENT_IDS, normalizeFactCard } from "./geo-metrics.mjs";
import { bankQuestionsByIds, fillQuestion } from "./question-bank.mjs";
import { diagnose } from "./diagnose.mjs";
import { classifyCrawler, recordVisit } from "./referral.mjs";

function list(value) {
  return String(value || "").split(/[\n,，]/).map((item) => item.trim()).filter(Boolean);
}

function langOf(value, path) {
  if (value === "en" || String(path || "").startsWith("/en/")) return "en";
  return "zh";
}

export function createWatchRoutes({ store, send, readBody, parsePayload, sameOrigin, jsonSend, htmlHeaders, cronSecret, watchCap, currentUser = async () => null }) {
  return async function handle(req, res, path) {
    const providers = () => enabledProviders(process.env);
    const url = new URL(req.url || "/", "http://localhost");

    if (req.method === "GET" && (path === "/watch" || path === "/en/watch")) {
      const user = await currentUser(req).catch(() => null);
      send(res, 200, renderWatchHome({ lang: path.startsWith("/en") ? "en" : "zh", user }), htmlHeaders());
      return true;
    }
    if (req.method === "GET" && (path === "/watch/sample" || path === "/en/watch/sample")) {
      const lang = path.startsWith("/en") ? "en" : "zh";
      const { project, summary, answers } = sampleProject();
      const advice = buildAdvice({ ...project, tipsMade: 0, plan: "standard" }, summary).items;
      send(res, 200, renderProject({ lang, project, providers: providers(), summary, advice, answers }), htmlHeaders());
      return true;
    }
    if (req.method === "GET" && (path === "/watch/sample/trends" || path === "/en/watch/sample/trends")) {
      const lang = path.startsWith("/en") ? "en" : "zh";
      const { project, summary } = sampleProject();
      send(res, 200, renderTrends({ lang, project, summary }), htmlHeaders());
      return true;
    }
    if (req.method === "GET" && path === "/collect.js") {
      const token = url.searchParams.get("token") || "";
      const body = `!function(){var t=${JSON.stringify(token)};fetch("/api/collect",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:t,path:location.pathname,from:document.referrer||""})}).catch(function(){})}();`;
      send(res, 200, body, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
      return true;
    }
    if (req.method === "POST" && path === "/api/collect") {
      const payload = parsePayload(req, await readBody(req));
      const project = await store.getProjectByToken(String(payload.token || ""));
      if (!project) {
        jsonSend(res, 404, { ok: false });
        return true;
      }
      const plan = planById(effectivePlanId(project));
      if (!plan.analyticsPerMonth) {
        jsonSend(res, 403, { ok: false, message: "这一档没有访客埋点计数。" });
        return true;
      }
      if (!classifyCrawler(req.headers["user-agent"] || "") && (project.analyticsUsed || 0) >= plan.analyticsPerMonth) {
        jsonSend(res, 429, { ok: false, message: "这个月的访客埋点计数次数已经用完。" });
        return true;
      }
      const hit = recordVisit(project, { from: payload.from || "", userAgent: req.headers["user-agent"] || "" });
      if (hit.kind !== "crawler") project.analyticsUsed = (project.analyticsUsed || 0) + 1;
      await store.saveProject(project);
      // Privacy: only the referrer host and classification are kept,
      // never the full referrer URL or its parameters.
      await store.addUsage({ projectId: project.id, kind: "analytics", month: project.month, path: String(payload.path || "").slice(0, 200), from: hit.host || "", sourceKind: hit.kind, source: hit.source || hit.crawler || "" });
      jsonSend(res, 200, { ok: true });
      return true;
    }
    if (req.method === "POST" && path === "/api/watch") {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const payload = parsePayload(req, await readBody(req));
      const brand = String(payload.brand || "").trim();
      if (!brand) {
        jsonSend(res, 400, { ok: false, error: "bad-input" });
        return true;
      }
      const owner = await currentUser(req).catch(() => null);
      if (!owner) {
        // 建监测项目必须先注册登录，项目绑在账户里；存量 token 项目仍可看可认领。
        const en = payload.lang === "en";
        if (String(req.headers.accept || "").includes("application/json")) {
          jsonSend(res, 401, { ok: false, error: "login-required", message: en ? "Create a free account first, then start the project." : "先免费注册，登录后再建监测项目。", loginUrl: en ? "/en/login?next=%2Fen%2Fwatch" : "/login?next=%2Fwatch" });
          return true;
        }
        res.writeHead(303, { Location: en ? "/en/login?next=%2Fen%2Fwatch" : "/login?next=%2Fwatch" });
        res.end();
        return true;
      }
      const project = blankProject({
        ownerId: owner.id,
        brand,
        aliases: list(payload.aliases).slice(0, 12),
        domain: String(payload.domain || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, ""),
        competitors: list(payload.competitors).slice(0, 12),
        country: String(payload.country || "").trim() || "美国",
        language: String(payload.language || "").trim() || (payload.lang === "en" ? "English" : "英语"),
        reportName: brand,
        onboardStep: 2,
      });
      if (project.language === "English") project.language = "en";
      await store.saveProject(project);
      const wantsJson = String(req.headers.accept || "").includes("application/json");
      if (wantsJson) {
        jsonSend(res, 200, { ok: true, token: project.token, url: `/w/${project.token}` });
        return true;
      }
      res.writeHead(303, { Location: `/w/${project.token}` });
      res.end();
      return true;
    }
    if ((req.method === "POST") && path === "/api/cron/daily") {
      const token = String(req.headers["x-cron-token"] || "");
      if (!cronSecret || token !== cronSecret) {
        jsonSend(res, 401, { ok: false, message: "这条入口需要专用口令。" });
        return true;
      }
      const results = await runDue({
        store,
        providers: providers(),
        cap: watchCap,
      });
      jsonSend(res, 200, { ok: true, results });
      return true;
    }
    if (req.method === "POST" && path === "/mcp") {
      const header = String(req.headers.authorization || "");
      const token = header.replace(/^Bearer\s+/i, "").trim();
      const project = await store.getProjectByToken(token);
      if (!project) {
        jsonSend(res, 401, { ok: false, message: "链接不对。" });
        return true;
      }
      const plan = planById(effectivePlanId(project));
      if (!plan.mcpPerMonth) {
        jsonSend(res, 403, { ok: false, message: "这一档不能取报告数据 JSON。MCP 接入计划中，尚未开放。" });
        return true;
      }
      if ((project.mcpUsed || 0) >= plan.mcpPerMonth) {
        jsonSend(res, 429, { ok: false, message: "这个月的取数次数已经用完，没有继续。" });
        return true;
      }
      project.mcpUsed = (project.mcpUsed || 0) + 1;
      await store.saveProject(project);
      const answers = await store.answersFor(project.id);
      jsonSend(res, 200, { ok: true, brand: project.brand, summary: summarize(project, answers), note: "JSON summary feed. A standard MCP connection is planned and not open yet." });
      return true;
    }

    const match = path.match(/^\/w\/([^/]+)(\/trends|\/export\.csv|\/export\.pdf|\/looker\.csv|\/data\.json)?$/);
    if (!match) return false;
    const token = decodeURIComponent(match[1]);
    const tail = match[2] || "";
    if (token === "sample") return false;
    const project = await store.getProjectByToken(token);
    if (!project) {
      send(res, 404, "没有这个项目", { "Content-Type": "text/plain; charset=utf-8" });
      return true;
    }
    const answers = await store.answersFor(project.id);
    const summary = summarize(project, answers);
    const lang = langOf(project.language, path);

    if (req.method === "GET" && tail === "/trends") {
      send(res, 200, renderTrends({ lang, project: { ...project, engineNames: engineNames(project, providers()) }, summary }), htmlHeaders());
      return true;
    }
    if (req.method === "GET" && tail === "/export.csv") {
      const file = toCsv(project, answers);
      send(res, 200, file.body, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${encodeURIComponent(file.filename)}"` });
      return true;
    }
    if (req.method === "GET" && tail === "/export.pdf") {
      const file = await toPdf(project, summary);
      send(res, 200, file.body, { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${encodeURIComponent(file.filename)}"` });
      return true;
    }
    if (req.method === "GET" && (tail === "/looker.csv" || tail === "/data.json")) {
      const plan = planById(effectivePlanId(project));
      if (!plan.looker && tail === "/looker.csv") {
        jsonSend(res, 403, { ok: false, message: "这一档不能导出可导入 Looker Studio 的 CSV。" });
        return true;
      }
      if (!plan.apiPerMonth && tail === "/data.json") {
        jsonSend(res, 403, { ok: false, message: "这一档不能取报告数据 JSON。MCP 接入计划中，尚未开放。" });
        return true;
      }
      if (tail === "/data.json") {
        if ((project.apiUsed || 0) >= plan.apiPerMonth) {
          jsonSend(res, 429, { ok: false, message: "这个月的取数次数已经用完。" });
          return true;
        }
        project.apiUsed = (project.apiUsed || 0) + 1;
        await store.saveProject(project);
        jsonSend(res, 200, { ok: true, summary });
        return true;
      }
      const file = toCsv(project, answers);
      send(res, 200, file.body, { "Content-Type": "text/csv; charset=utf-8" });
      return true;
    }
    if (req.method === "POST" && !tail) {
      if (!sameOrigin(req)) {
        jsonSend(res, 400, { ok: false, error: "origin" });
        return true;
      }
      const payload = parsePayload(req, await readBody(req));
      const op = String(payload.op || "profile");
      let message = "";
      if (op === "profile") {
        project.brand = String(payload.brand || project.brand).trim();
        project.aliases = list(payload.aliases).slice(0, 12);
        project.domain = String(payload.domain || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
        project.competitors = list(payload.competitors).slice(0, 12);
        project.country = String(payload.country || project.country).trim();
        project.language = String(payload.language || project.language).trim();
        project.reportName = String(payload.reportName || project.brand).trim();
        const rawEngines = payload.engines == null ? [] : [].concat(payload.engines);
        const engineResult = setEngines(project, rawEngines, providers().map((item) => item.id));
        message = engineResult.message;
        if (payload.frequency) {
          const freq = setFrequency(project, payload.frequency === "weekly" ? "weekly" : "daily");
          if (!freq.ok) message = freq.message;
        }
        if (project.brand && project.competitors.length) project.onboardStep = Math.max(project.onboardStep || 1, 2);
      } else if (op === "prompts") {
        const added = addPromptLines(project, list(payload.prompts));
        message = added.message;
      } else if (op === "bank") {
        const ids = payload.bankIds == null ? [] : [].concat(payload.bankIds);
        const picked = bankQuestionsByIds(ids);
        if (!picked.length) {
          message = project.language === "en" ? "No bank questions were selected." : "还没有勾选问题库里的问题。";
        } else {
          const lines = picked.map((item) => ({
            text: fillQuestion(item, {
              brand: project.brand,
              city: String(payload.bankMarket || "").trim(),
              market: String(payload.bankMarket || "").trim(),
              budget: String(payload.bankBudget || "").trim(),
              scenario: String(payload.bankScenario || "").trim(),
            }),
            tag: item.sub || "问题库",
            intent: item.intent,
          }));
          const added = addPromptLines(project, lines);
          // Bank questions keep their labeled intent, not the auto guess.
          if (added.ok) {
            for (const line of lines) {
              const saved = project.prompts.find((item) => item.text === line.text);
              if (saved) { saved.intent = line.intent; saved.intentSource = "bank"; }
            }
          }
          message = added.message;
        }
      } else if (op === "keyword") {
        const added = addPromptLines(project, promptsFromKeyword(payload.keyword));
        message = added.message;
      } else if (op === "brand") {
        const added = addPromptLines(project, brandPrompts(project.brand));
        message = added.message;
      } else if (op === "fan") {
        const added = addPromptLines(project, fanOut(payload.question));
        message = added.message;
      } else if (op === "fan") {
        const added = addPromptLines(project, fanOut(payload.question));
        message = added.message;
      } else if (op === "intent") {
        const target = (project.prompts || []).find((item) => item.id === String(payload.promptId || ""));
        if (target && INTENT_IDS.includes(String(payload.intent || ""))) {
          target.intent = String(payload.intent);
          target.intentSource = "manual";
        } else {
          message = project.language === "en" ? "That question or intent was not found." : "没找到这个问题或意图。";
        }
      } else if (op === "facts") {
        project.factCard = normalizeFactCard(payload);
      } else if (op === "audit") {
        const domain = String(project.domain || "").trim();
        if (!domain) {
          message = project.language === "en" ? "Add the site domain first, then run the audit." : "先填网站域名，再查技术诊断。";
        } else {
          const result = await diagnose({ url: domain, lang: project.language === "en" ? "en" : "zh" });
          if (result.ok && result.score) {
            project.siteAudit = {
              at: new Date().toISOString(),
              url: result.subject?.url || `https://${domain}/`,
              score: result.score.total,
              dimensions: (result.score.dimensions || []).map((dim) => ({ id: dim.id, label: dim.label, bar: dim.bar, points: dim.points })),
              botMatrix: result.botMatrix || null,
            };
          } else {
            message = project.language === "en" ? "The audit could not read the site this time; the previous result is kept." : "这次没读到网站，保留上次的技术诊断结果。";
          }
        }
      } else if (op === "run") {
        const result = await runProject({ store, project, providers: providers() });
        message = result.message || "";
      } else if (op === "token") {
        project.token = newToken();
        await store.saveProject(project);
        res.writeHead(303, { Location: `/w/${project.token}` });
        res.end();
        return true;
      } else if (op === "plan") {
        // 档位只能由支付成功回调（或对公转账人工确认）变更，不能自助切换。
        message = project.language === "en"
          ? "Plans change after payment, not here. Sign in and pick a plan on your account page."
          : "档位不能在这里改。登录后在账户页选档付款，支付确认后自动开通。";
      }
      if (message) pushNotice(project, message);
      await store.saveProject(project);
      if (String(req.headers.accept || "").includes("application/json")) {
        jsonSend(res, message && op !== "profile" ? 400 : 200, { ok: !message || op === "profile", message, token: project.token });
        return true;
      }
      res.writeHead(303, { Location: `/w/${project.token}` });
      res.end();
      return true;
    }
    if (req.method === "GET" && !tail) {
      rollCounters(project);
      let adviceItems = project.adviceItems || [];
      if (summary.asked && project.adviceWeek !== project.tipWeek) {
        const advice = buildAdvice(project, summary);
        adviceItems = advice.items || [];
        if (advice.ok && adviceItems.length) {
          project.adviceItems = adviceItems;
          project.tipsMade = (project.tipsMade || 0) + adviceItems.length;
          project.adviceWeek = project.tipWeek;
          await store.saveProject(project);
        } else if (!advice.ok) {
          pushNotice(project, advice.message);
          project.adviceWeek = project.tipWeek;
          await store.saveProject(project);
        }
      }
      send(res, 200, renderProject({
        lang,
        project: { ...project, engineNames: engineNames(project, providers()) },
        providers: providers(),
        summary,
        advice: adviceItems,
        answers,
        bank: { industry: url.searchParams.get("bankIndustry") || "", intent: url.searchParams.get("bankIntent") || "", query: url.searchParams.get("bankQ") || "" },
      }), htmlHeaders());
      return true;
    }
    return false;
  };
}

function engineNames(project, providers) {
  return (project.engines || []).map((id) => {
    const found = providers.find((item) => item.id === id);
    return found ? (found.name.zh || found.name.en) : id;
  });
}
