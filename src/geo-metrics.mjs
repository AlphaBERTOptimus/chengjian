/**
 * P2 report metrics: buyer-funnel intent, brand-perception attributes and
 * fact-card checking. Pure functions over stored answers; the model channel
 * (shared with sentiment judging) only enriches attribute extraction during
 * a run, the lexicon below is the always-available fallback and is labeled
 * as such in the report.
 */

// Foreign-trade buyer funnel: one primary intent per question.
export const INTENTS = [
  { id: "discovery", zh: "品类发现", en: "Category discovery" },
  { id: "selection", zh: "选型推荐", en: "Selection & recommendation" },
  { id: "specs", zh: "规格认证", en: "Specs & certification" },
  { id: "terms", zh: "交易条件", en: "Trade terms" },
  { id: "trust", zh: "品牌信任", en: "Brand trust" },
  { id: "comparison", zh: "竞品对比", en: "Competitor comparison" },
];
export const INTENT_IDS = INTENTS.map((item) => item.id);

export function intentLabel(id, lang = "zh") {
  const found = INTENTS.find((item) => item.id === id);
  if (!found) return lang === "en" ? "Unclassified" : "未分类";
  return lang === "en" ? found.en : found.zh;
}

// Rule order matters: comparison and brand-trust questions often also name
// specs or prices, but the buyer's job in those questions is different.
const INTENT_RULES = [
  ["comparison", /vs\.?|versus|对比|比较|差在哪|区别|哪个好|哪家好|替代|alternative|compare|difference between/i],
  ["trust", /靠谱吗|靠不靠谱|可信吗|实力|工厂|出口经验|口碑|评价|靠不靠谱|reliable|trustworthy|reputation|review|legit|factory|export experience/i],
  ["terms", /起订|moq|minimum order|价格|多少钱|报价|交期|付款|账期|运费|price|cost|quote|lead time|payment terms|shipping cost/i],
  ["specs", /认证|certif|ce\b|rohs|fcc|ul\b|iso|参数|规格|功率|电压|合规|standard|specification|watt|voltage/i],
  ["selection", /推荐|哪家|哪个品牌|选哪|best|recommend|top \d|which (supplier|manufacturer|brand)/i],
  ["discovery", /供应商|厂家|制造商|哪里买|找|supplier|manufacturer|wholesale|sourcing|where to buy/i],
];

export function classifyIntent(text, tag = "") {
  const hay = `${tag || ""} ${text || ""}`;
  for (const [id, pattern] of INTENT_RULES) {
    if (pattern.test(hay)) return id;
  }
  return "discovery";
}

// Manual intent on the prompt wins; otherwise the stored row intent, then
// auto-classification of the question text (old questions included).
export function promptIntent(prompt, project) {
  const text = typeof prompt === "string" ? prompt : prompt?.prompt || prompt?.text || ""; // answer rows carry the answer in .text
  const saved = (project?.prompts || []).find((item) => item.text === text);
  if (saved && INTENT_IDS.includes(saved.intent)) return { intent: saved.intent, intentSource: saved.intentSource || "auto" };
  if (prompt && typeof prompt === "object" && INTENT_IDS.includes(prompt.intent)) {
    return { intent: prompt.intent, intentSource: prompt.intentSource || "auto" };
  }
  return { intent: classifyIntent(text, saved?.tag || prompt?.tag || ""), intentSource: "auto" };
}

// Brand-perception attributes buyers repeat back. Each attribute carries
// its own positive/negative phrases so polarity does not depend on the
// sentence-level sentiment alone.
export const ATTRIBUTES = [
  { id: "value", zh: "性价比", en: "Value for money",
    pos: ["性价比高", "价格有竞争力", "价格实惠", "good value", "competitive price", "affordable"],
    neg: ["价格高", "太贵", "overpriced", "too expensive", "pricey"] },
  { id: "certification", zh: "认证", en: "Certification",
    pos: ["认证齐全", "有认证", "certified", "ce certified", "rohs"],
    neg: ["没有认证", "认证缺失", "no certification", "not certified", "uncertified"] },
  { id: "leadtime", zh: "交期", en: "Lead time",
    pos: ["交期短", "交货快", "出货快", "fast delivery", "short lead time", "quick turnaround"],
    neg: ["交期久", "交期长", "交货慢", "late delivery", "slow delivery", "long lead time"] },
  { id: "quality", zh: "质量", en: "Quality",
    pos: ["质量稳定", "质量好", "灯很稳", "good quality", "high quality", "reliable quality"],
    neg: ["质量差", "容易坏", "poor quality", "quality issues", "defective"] },
  { id: "service", zh: "服务响应", en: "Service & response",
    pos: ["响应快", "售后好", "服务好", "responsive", "good support", "fast response"],
    neg: ["响应慢", "售后差", "slow response", "poor support", "投诉", "complaints"] },
  { id: "moq", zh: "起订灵活", en: "MOQ flexibility",
    pos: ["小批量", "起订量低", "low moq", "small orders", "sample orders"],
    neg: ["起订量高", "high moq", "large minimum"] },
  { id: "scale", zh: "工厂实力", en: "Factory scale",
    pos: ["源头工厂", "实力强", "大厂", "own factory", "large factory", "manufacturer"],
    neg: ["没实力", "贸易商", "trading company", "no factory"] },
  { id: "export", zh: "出口经验", en: "Export experience",
    pos: ["出口多年", "出口经验", "export experience", "exports to", "出口到"],
    neg: ["没出口过", "no export"] },
];
export const ATTRIBUTE_IDS = ATTRIBUTES.map((item) => item.id);

export function attributeLabel(id, lang = "zh") {
  const found = ATTRIBUTES.find((item) => item.id === id);
  return found ? (lang === "en" ? found.en : found.zh) : id;
}

// Lexicon extraction over sentences that name one brand. Returns counts
// with example sentences so the report can show its evidence.
export function extractAttributes(sentences) {
  const out = new Map();
  for (const sentence of sentences || []) {
    const lower = String(sentence || "").toLowerCase();
    if (!lower) continue;
    for (const attr of ATTRIBUTES) {
      const neg = attr.neg.some((word) => lower.includes(word));
      const pos = !neg && attr.pos.some((word) => lower.includes(word));
      if (!pos && !neg) continue;
      const item = out.get(attr.id) || { id: attr.id, positive: 0, negative: 0, examples: [] };
      if (neg) item.negative += 1;
      else item.positive += 1;
      if (item.examples.length < 3 && !item.examples.includes(sentence)) item.examples.push(sentence);
      out.set(attr.id, item);
    }
  }
  return [...out.values()]
    .map((item) => ({ ...item, total: item.positive + item.negative }))
    .sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
}

// ---- Brand fact card -----------------------------------------------------
// User-maintained ground truth. Without a card the accuracy metric is
// reported as not enabled; nothing is inferred or invented.
export const FACT_FIELDS = ["certifications", "moq", "foundedYear", "factoryCity", "leadTimeDays", "exportMarkets", "sellingPoints"];

export function normalizeFactCard(raw = {}) {
  const list = (value) => (Array.isArray(value) ? value : String(value || "").split(/[\n,，]/))
    .map((item) => String(item || "").trim()).filter(Boolean).slice(0, 20);
  const num = (value) => {
    const n = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  return {
    certifications: list(raw.certifications).map((item) => item.toUpperCase()),
    moq: num(raw.moq),
    foundedYear: num(raw.foundedYear),
    factoryCity: String(raw.factoryCity || "").trim().slice(0, 60),
    leadTimeDays: num(raw.leadTimeDays),
    exportMarkets: list(raw.exportMarkets),
    sellingPoints: list(raw.sellingPoints),
  };
}

export function factCardEnabled(card) {
  if (!card) return false;
  const c = normalizeFactCard(card);
  return Boolean(c.certifications.length || c.moq || c.foundedYear || c.factoryCity || c.leadTimeDays || c.exportMarkets.length);
}

const KNOWN_CERTS = ["CE", "ROHS", "FCC", "UL", "ETL", "ISO9001", "ISO 9001", "FDA", "SGS", "TUV", "TÜV", "CB", "PSE", "KC", "BSCI", "REACH"];

// Check statements AI made about the brand against the fact card. Only
// sentences naming the brand are checked, and only claims that can be
// extracted mechanically (certification names, MOQ / year / lead-time
// numbers, factory city). Everything else is left unchecked, not assumed.
export function checkFacts(project, answers) {
  const card = normalizeFactCard(project?.factCard || {});
  if (!factCardEnabled(card)) {
    return { enabled: false, accuracy: null, checked: 0, correct: 0, claims: [], misstatements: [] };
  }
  const names = [project.brand, ...(project.aliases || [])].map((item) => String(item || "").trim()).filter(Boolean);
  const claims = [];
  const seen = new Set();
  const add = (claim) => {
    const key = `${claim.fact}|${claim.stated}|${claim.sentence}`;
    if (seen.has(key)) return;
    seen.add(key);
    claims.push(claim);
  };
  for (const row of answers || []) {
    const sentences = String(row.text || row.sentence || "")
      .split(/(?<=[。！？.!?])/)
      .map((item) => item.trim())
      .filter((item) => item && names.some((name) => item.toLowerCase().includes(name.toLowerCase())));
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      if (card.certifications.length) {
        for (const cert of KNOWN_CERTS) {
          const pattern = new RegExp(`(^|[^a-z0-9])${cert.replace(/ /g, "\\s?")}([^a-z0-9]|$)`, "i");
          if (!pattern.test(sentence)) continue;
          const normalized = cert.replace(/\s/g, "").toUpperCase();
          const held = card.certifications.some((item) => item.replace(/\s/g, "") === normalized);
          add({ fact: "certifications", stated: cert, correct: card.certifications.join(", "), ok: held, sentence, engineName: row.engineName || row.engine || "", at: row.at || "" });
        }
      }
      if (card.moq) {
        const match = sentence.match(/(?:moq|minimum order|起订量|最小起订)[^0-9]{0,16}([0-9][0-9,]*)/i)
          || sentence.match(/([0-9][0-9,]*)\s*(?:pcs|件|个|units?)[^。！？.!?]{0,12}(?:moq|起订)/i);
        if (match) {
          const stated = Number(match[1].replace(/,/g, ""));
          add({ fact: "moq", stated: String(stated), correct: String(card.moq), ok: stated === card.moq, sentence, engineName: row.engineName || row.engine || "", at: row.at || "" });
        }
      }
      if (card.foundedYear) {
        const match = sentence.match(/(?:成立于|创立于|founded in|established in|since)\s*(19|20)\d{2}/i);
        if (match) {
          const stated = Number(match[0].match(/(19|20)\d{2}/)[0]);
          add({ fact: "foundedYear", stated: String(stated), correct: String(card.foundedYear), ok: stated === card.foundedYear, sentence, engineName: row.engineName || row.engine || "", at: row.at || "" });
        }
      }
      if (card.leadTimeDays) {
        const match = sentence.match(/(?:交期|lead time)[^0-9]{0,16}([0-9]+)\s*(?:[-–~到]\s*([0-9]+))?\s*(?:天|days?)/i);
        if (match) {
          const low = Number(match[1]);
          const high = match[2] ? Number(match[2]) : low;
          add({ fact: "leadTimeDays", stated: high === low ? `${low}` : `${low}-${high}`, correct: String(card.leadTimeDays), ok: card.leadTimeDays >= low && card.leadTimeDays <= high, sentence, engineName: row.engineName || row.engine || "", at: row.at || "" });
        }
      }
      if (card.factoryCity) {
        const match = sentence.match(/(?:工厂在|工厂位于|位于|based in|factory in|located in)\s*([A-Za-z\u4e00-\u9fff]{2,20})/i);
        if (match) {
          const stated = match[1].replace(/[，。,.].*$/, "");
          const ok = stated.toLowerCase().includes(card.factoryCity.toLowerCase())
            || card.factoryCity.toLowerCase().includes(stated.toLowerCase());
          add({ fact: "factoryCity", stated, correct: card.factoryCity, ok, sentence, engineName: row.engineName || row.engine || "", at: row.at || "" });
        }
      }
      if (card.exportMarkets.length && /(出口|exports? to|exporting to)/i.test(sentence)) {
        for (const market of card.exportMarkets) {
          if (lower.includes(market.toLowerCase())) {
            add({ fact: "exportMarkets", stated: market, correct: card.exportMarkets.join(", "), ok: true, sentence, engineName: row.engineName || row.engine || "", at: row.at || "" });
          }
        }
      }
    }
  }
  const correct = claims.filter((item) => item.ok).length;
  return {
    enabled: true,
    card,
    accuracy: claims.length ? Math.round((correct / claims.length) * 100) : null,
    checked: claims.length,
    correct,
    claims,
    misstatements: claims.filter((item) => !item.ok),
  };
}
