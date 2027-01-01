/**
 * Appearance count and mention order inside AI answers.
 * This is not a search-engine ranking. Nothing is stored.
 */

import { postChatCompletion, sourceNote, TOOL_BUDGET_MS } from "./monitor.mjs";

export const GEO_NOTE = {
  zh: "这是出现次数，以及平均第几个被提到。同一个问题会多问几次，因为回答每次都可能不同。这不是搜索引擎排名。",
  en: "This is how often the brand appears, and the average place it was mentioned. The same question is asked more than once, because answers change. This is not a search-engine ranking.",
};

export function normalizeGeoInput(raw, enabledIds = []) {
  const lang = raw?.lang === "en" ? "en" : "zh";
  const brand = String(raw?.brand || "").trim();
  if (!brand || brand.length > 40) return { error: "bad-input" };
  const split = (value) => String(value || "").split(/[\n,，]/).map((item) => item.trim()).filter(Boolean);
  const aliases = split(raw?.aliases).slice(0, 4);
  const competitors = split(raw?.competitors).slice(0, 3);
  if (split(raw?.aliases).length > 4 || split(raw?.competitors).length > 3) return { error: "bad-input" };
  if (aliases.some((item) => item.length > 40) || competitors.some((item) => item.length > 40)) return { error: "bad-input" };
  const questions = split(raw?.questions);
  if (questions.length < 1 || questions.length > 3 || questions.some((item) => item.length > 120)) return { error: "bad-input" };
  const providers = split(raw?.providers);
  if (providers.length < 1 || providers.length > 3 || providers.some((id) => !enabledIds.includes(id))) return { error: "bad-input" };
  const repeats = raw?.repeats == null || raw.repeats === "" ? 3 : Number(raw.repeats);
  if (!Number.isInteger(repeats) || repeats < 1 || repeats > 5) return { error: "bad-input" };
  return { error: null, value: { brand, aliases, competitors, questions, providers, repeats, lang } };
}

export function rankMentions(answer, { brand, aliases = [], competitors = [] } = {}) {
  const lower = String(answer || "").toLowerCase();
  const needles = [brand, ...aliases].map((item) => String(item || "").trim()).filter(Boolean);
  let brandAt = -1;
  for (const needle of needles) {
    const at = lower.indexOf(needle.toLowerCase());
    if (at >= 0 && (brandAt < 0 || at < brandAt)) brandAt = at;
  }
  const spots = [];
  if (brandAt >= 0) spots.push({ id: "brand", at: brandAt });
  for (const name of competitors) {
    const at = lower.indexOf(String(name || "").toLowerCase());
    if (at >= 0) spots.push({ id: String(name), at });
  }
  spots.sort((a, b) => a.at - b.at);
  const index = spots.findIndex((item) => item.id === "brand");
  return {
    mentioned: brandAt >= 0,
    order: index >= 0 ? index + 1 : null,
    of: spots.length,
  };
}

async function settleLimited(jobs, limit, run) {
  const settled = new Array(jobs.length);
  let cursor = 0;
  async function worker() {
    while (cursor < jobs.length) {
      const index = cursor;
      cursor += 1;
      try {
        settled[index] = { status: "fulfilled", value: await run(jobs[index]) };
      } catch (reason) {
        settled[index] = { status: "rejected", reason };
      }
    }
  }
  const workers = Math.min(limit, jobs.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return settled;
}

export async function runGeo({ input, providers, fetchImpl = fetch, budgetMs = Math.max(TOOL_BUDGET_MS, 120_000) }) {
  const selected = input.providers.map((id) => providers.find((item) => item.id === id)).filter(Boolean);
  const jobs = [];
  for (const provider of selected) {
    for (const question of input.questions) {
      for (let sample = 0; sample < input.repeats; sample += 1) jobs.push({ provider, question, sample });
    }
  }
  const deadline = Date.now() + budgetMs;
  const settled = await settleLimited(jobs, 2, (job) => postChatCompletion({
    provider: job.provider,
    messages: [{ role: "user", content: job.question }],
    fetchImpl,
    timeoutMs: 22_000,
    deadline,
  }));
  const lang = input.lang === "en" ? "en" : "zh";
  let cursor = 0;
  const rows = selected.map((provider) => {
    const questions = input.questions.map((question) => {
      const samples = [];
      for (let sample = 0; sample < input.repeats; sample += 1) {
        const result = settled[cursor];
        cursor += 1;
        if (!result || result.status !== "fulfilled" || !result.value?.ok) {
          samples.push({ ok: false, mentioned: false, order: null });
          continue;
        }
        const ranked = rankMentions(result.value.content, input);
        samples.push({ ok: true, mentioned: ranked.mentioned, order: ranked.order, of: ranked.of });
      }
      const answered = samples.filter((item) => item.ok);
      const mentioned = answered.filter((item) => item.mentioned);
      const orders = mentioned.map((item) => item.order).filter((item) => Number.isInteger(item));
      const averageOrder = orders.length
        ? Math.round((orders.reduce((sum, item) => sum + item, 0) / orders.length) * 10) / 10
        : null;
      return {
        question,
        asked: samples.length,
        answered: answered.length,
        mentioned: mentioned.length,
        probability: answered.length ? `${mentioned.length}/${answered.length}` : "",
        orders,
        averageOrder,
        samples,
      };
    });
    return {
      id: provider.id,
      name: provider.name[lang] || provider.name.en,
      model: provider.model,
      repeats: input.repeats,
      questions,
    };
  });
  return {
    ok: true,
    lang,
    generated: true,
    claimsSearchPerformance: false,
    methodNote: `${sourceNote(selected.map((item) => item.name[lang] || item.name.en), lang)} ${GEO_NOTE[lang]}`.trim(),
    providers: rows,
  };
}
