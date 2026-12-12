/** Detect tasks this version refuses. Runs on the visitor's text, not on our own pages. */

const RULES = [
  {
    code: "ranking",
    re: /(?:请|帮我|需要|想要|希望).{0,10}(?:保证排名|排名第一|排到第一)|保证(?:搜索)?排名第一|guaranteed?\s+(?:top\s+)?rank|rank(?:ing)?\s+guarantee/i,
    detailZh: "本工具不承诺、也不测算搜索排名或流量。",
    detailEn: "This tool does not promise or measure rankings or traffic.",
  },
  {
    code: "fake-reviews",
    re: /(?<!不)(?<!没有)(?:刷好评|虚假评价|编造评价|买好评)|fake reviews|buy reviews/i,
    detailZh: "不编造评价，也不代写好评。",
    detailEn: "It does not invent reviews.",
  },
  {
    code: "spam-links",
    re: /(?<!不)(?<!没有)(?:垃圾外链|买外链|买卖外链)|spam links|buy backlinks/i,
    detailZh: "不做垃圾外链。",
    detailEn: "It does not build spam links.",
  },
];

export function detectScope(text, lang = "zh") {
  const source = String(text || "");
  const hits = [];
  for (const rule of RULES) {
    if (!rule.re.test(source)) continue;
    hits.push({
      code: rule.code,
      title: lang === "en" ? "This version does not support that task" : "当前版本不支持这类任务",
      detail: lang === "en" ? rule.detailEn : rule.detailZh,
    });
  }
  return hits;
}
