// Free GEO self-check checklist: lead magnet content, zh/en pairs.
// Traditional renders from zh through the /tw conversion layer.
// Items are things an owner can check by hand; case figures are the
// measured state-bank run (2026-12-17), never invented.
import { langPrefix, siteNav, brandMark } from "./page.mjs";
import { copy } from "./copy.mjs";

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

// [title, how to check, what counts as a problem] zh/en
export const CHECKLIST_ITEMS = [
  [
    ["AI 提不提你", "Does AI mention you at all"],
    ["想 3 个客人会问的问题（比如「哪家××靠谱」），分别问 DeepSeek、豆包、通义千问，每题问 3 次，数一数提到你的次数。", "Write 3 questions customers would ask (e.g. \"which XX is reliable\"), ask DeepSeek, Doubao and Qwen 3 times each, and count how often you are named."],
    ["9 次里提到 0–2 次，或只在你点名问时才出现，就是短名单没进。真实案例里某国有大行提及率 70.3%（97/138），仍有三成问题被别人占。", "Named 0–2 times out of 9, or only when you ask by name, means you are not on the shortlist. In our measured case a major state-owned bank scored 70.3% (97/138) — still losing three questions in ten."],
  ],
  [
    ["排第几", "Where you rank"],
    ["在提到你的回答里，记下你是第几个被说出来的，取平均。", "In answers that name you, note your position and average it."],
    ["平均排在第 3 名之后，客人基本只看前三个。案例平均位置 1.48、首位率 41.3%，这是强势位；排 3 名开外要当问题处理。", "Averaging below 3rd means customers rarely reach you — they choose from the top three. The case bank averaged 1.48 with 41.3% named first; below 3rd is a problem to fix."],
  ],
  [
    ["官网地基三件套在不在", "The three foundation files"],
    ["官网有三个给 AI 看的目录文件：在浏览器里打开「你的域名」后面分别加 /robots.txt、/sitemap.xml、/llms.txt，看是不是都能打开。", "Your site has three directory files for AIs: open your domain followed by /robots.txt, /sitemap.xml and /llms.txt in a browser and see whether each loads."],
    ["任何一个是 404（打不开），AI 就少一本目录可读。案例银行三个全是 404，是它报告里最高优先级 1。", "Any 404 means AIs lose a directory they could read. The case bank had all three returning 404 — its top-priority fix."],
  ],
  [
    ["AI 引的是不是你官网", "Whether AI cites your own site"],
    ["用会上网查资料的 AI 问你的业务问题，看回答下面的引用链接里有没有你的域名。", "Ask an AI that searches the web about your business and check whether your domain appears in the citations under the answer."],
    ["引用全是媒体、问答站、目录站、没有一条来自官网，说明解释权在别人手里。案例 671 条引用里官网 0 条。", "If every citation is media, Q&A or directory sites and none is your own, someone else holds the right to explain you. The case had 0 of 671 citations from its own site."],
  ],
  [
    ["价格和条件说得对不对", "Prices and terms stated correctly"],
    ["问 AI 你的价格、费用、办理条件，逐条和官网现行口径对。", "Ask AI for your prices, fees and terms, and compare each claim with your current official wording."],
    ["价格过期、条件说错、把竞品的条件安到你头上，都是问题——说错比不提更伤信任。", "Stale prices, wrong terms, or a competitor's terms attached to you are all problems — wrong hurts trust more than absent."],
  ],
  [
    ["交易条件类问题最弱", "Transaction questions are weakest"],
    ["单独问「多少钱、怎么收费、有什么门槛」这类问题，看 AI 提不提你、答不答得准。", "Ask transaction questions separately — price, fees, thresholds — and see whether AI names you and answers accurately."],
    ["这类问题提及明显低于「哪家好」类，就是案例里最弱的一类（交易条件 58.8%，品类发现 86.1%）。客人掏钱前问的正是这类。", "If mention here is far below \"which is best\" questions, that matches the case's weakest category (transaction terms 58.8% vs category discovery 86.1%). These are the questions asked right before paying."],
  ],
  [
    ["竞品占了你的问题", "Competitors taking your questions"],
    ["在你没被提到的回答里，记下被推荐的是谁，数谁出现最多。", "In answers where you are absent, note who gets recommended and count who appears most."],
    ["同一个竞品反复出现，就是它在吃你的单。案例里一家股份行在 42% 的回答里出现，是头号对手。", "The same rival again and again is eating your orders. In the case, one joint-stock bank appeared in 42% of answers — the top rival."],
  ],
  [
    ["AI 说你的好话还是坏话", "Praise or criticism"],
    ["把提到你的句子摘出来，分正向、中性、负向三堆数。", "Pull out the sentences that mention you and sort them into positive, neutral and negative."],
    ["负向超过一成，或负向说法是旧信息（已改的收费、已关的网点还在被说），要逐条纠源。案例负向 6%。", "Negative above roughly a tenth, or negatives repeating stale facts (old fees, closed branches), need source-by-source correction. The case ran 6% negative."],
  ],
  [
    ["卖点有没有被说出来", "Your selling points, repeated or not"],
    ["列你最想被客人知道的 3 个卖点，问 AI「这家有什么特点」，看说中几个。", "List the 3 selling points you most want known, ask AI what is distinctive about you, and count how many it repeats."],
    ["一个都没说中，或说的全是「服务好、规模大」这类谁都能说的话，说明你的差异没进 AI 的记忆。", "None repeated, or only generic praise anyone could claim, means your difference never entered the AI's memory."],
  ],
  [
    ["一周后同题复测", "Retest the same questions a week later"],
    ["把这次的 3 个问题和结果存下来，一周后原样再问一遍，对比提及次数。", "Save these 3 questions and results, ask them again unchanged a week later, and compare mention counts."],
    ["同一问题几次回答能差约 9 个百分点（案例三轮 74.5%/65.2%/71.1%），只测一次就下结论会被波动骗。持续同口径测，才看得出改动有没有用。", "The same question can swing about 9 points between rounds (case rounds: 74.5% / 65.2% / 71.1%), so one run misleads. Only same-basis retesting shows whether a fix worked."],
  ],
];

export function checklistText(lang) {
  const zh = lang !== "en";
  const lines = [
    zh ? "澄见 · 免费 GEO 自查清单（10 项）" : "Chengjian · Free GEO self-check checklist (10 items)",
    zh ? "客人先问 AI，再决定买谁。逐项查，勾出有问题的，先改最靠前的。" : "Buyers ask AI first, then decide. Work through each item, mark the problems, fix the earliest first.",
    "",
  ];
  CHECKLIST_ITEMS.forEach((item, i) => {
    const at = zh ? 0 : 1;
    lines.push(`${i + 1}. ${item[0][at]}`);
    lines.push(zh ? `怎么查：${item[1][at]}` : `How to check: ${item[1][at]}`);
    lines.push(zh ? `算问题：${item[2][at]}` : `Counts as a problem: ${item[2][at]}`);
    lines.push("");
  });
  lines.push(zh
    ? "查出问题想持续监测：澄见免费检测不用注册，建监测项目先试用 7 天。https://chengjian.onrender.com/"
    : "Found problems and want to track them? Chengjian's free check needs no account; monitoring starts with a 7-day trial. https://chengjian.onrender.com/en/");
  return lines.join("\n");
}

// Homepage hook section: form posts to /api/lead, at least one contact.
export function checklistHook(lang) {
  const zh = lang !== "en";
  return `<section id="checklist" class="wrap section checklist-hook" aria-labelledby="checklist-title">
    <div class="checklist-hook__copy">
      <p class="kicker">${zh ? "免费清单" : "Free checklist"}</p>
      <h2 id="checklist-title">${zh ? "免费领 GEO 自查清单" : "Get the free GEO self-check checklist"}</h2>
      <p>${zh ? "10 项老板能自己查的：AI 提不提你、排第几、引的是不是你官网。每项写清怎么查、查到什么算问题，案例数字全部实测。留一个联系方式，提交后直接看清单、也能下载。" : "10 checks an owner can run by hand: whether AI mentions you, where you rank, whether it cites your own site. Each item says how to check and what counts as a problem, with measured case figures. Leave one contact and read or download it right away."}</p>
      <p class="checklist-hook__note">${zh ? "联系方式仅用于发送清单与沟通试用。" : "Your contact is only used to send the checklist and discuss a trial."}</p>
    </div>
    <form class="checklist-form" method="post" action="/api/lead" accept-charset="utf-8">
      <input type="hidden" name="lang" value="${lang}">
      <input type="hidden" name="source" value="checklist">
      <label>${zh ? "手机号" : "Mobile"}<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="32" placeholder="${zh ? "选填" : "Optional"}"></label>
      <label>${zh ? "微信" : "WeChat"}<input name="wechat" maxlength="64" placeholder="${zh ? "选填" : "Optional"}"></label>
      <label>${zh ? "邮箱" : "Email"}<input name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="${zh ? "选填" : "Optional"}"></label>
      <button class="btn btn-primary" type="submit">${zh ? "免费领清单" : "Get the checklist free"}</button>
      <p class="checklist-form__hint">${zh ? "手机、微信、邮箱三选一，至少填一个。" : "Mobile, WeChat or email — at least one."}</p>
    </form>
  </section>`;
}

export function renderChecklistPage({ lang, nonce, token }) {
  const zh = lang !== "en";
  const prefix = langPrefix(lang);
  const text = copy(lang);
  const at = zh ? 0 : 1;
  const items = CHECKLIST_ITEMS.map((item, i) => `<li class="checklist-item">
      <h2><span class="step-index">${String(i + 1).padStart(2, "0")}</span> ${esc(item[0][at])}</h2>
      <p><strong>${zh ? "怎么查" : "How to check"}：</strong>${esc(item[1][at])}</p>
      <p><strong>${zh ? "算问题" : "Counts as a problem"}：</strong>${esc(item[2][at])}</p>
    </li>`).join("");
  return `<!DOCTYPE html>
<html lang="${lang === "en" ? "en" : lang === "tw" ? "zh-Hant" : "zh-Hans"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${zh ? "免费 GEO 自查清单 · 澄见" : "Free GEO self-check checklist · Chengjian"}</title>
  <meta name="description" content="${zh ? "10 项老板能自己查的 GEO 自查：AI 提不提你、排第几、引的是不是你官网。" : "10 GEO checks an owner can run: whether AI mentions you, where you rank, whether it cites your site."}">
  <meta name="theme-color" content="#0d1014">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/site.css?v=20261220c">
</head>
<body>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${prefix}/">${brandMark("brand-mark", 28)}<span class="brand-name">澄见</span><span class="brand-sub">${lang === "en" ? "Check" : "诊断"}</span></a>
      <nav class="nav" aria-label="${lang === "en" ? "Sections" : "页内"}">${siteNav(text, "home")}</nav>
      <a class="btn btn-primary header-check" href="${prefix}/#diagnose">${lang === "en" ? "Free check" : "免费检测"}</a>
    </div>
  </header>
  <main class="wrap section checklist-page">
    <p class="kicker">${zh ? "免费清单" : "Free checklist"}</p>
    <h1>${zh ? "GEO 自查清单：10 项自己查" : "GEO self-check: 10 items to run yourself"}</h1>
    <p>${zh ? "客人先问 AI，再决定买谁。逐项查，勾出有问题的，先改最靠前的。案例数字来自某国有大行 2026-12-17 真实测的，主体匿名。" : "Buyers ask AI first, then decide. Work through each item, mark the problems, fix the earliest first. Case figures come from a major state-owned bank measured 2026-12-17, anonymized."}</p>
    <p class="checklist-page__actions">
      <a class="btn btn-primary" href="${prefix}/checklist/download?t=${esc(token)}">${zh ? "下载清单（文本版）" : "Download the checklist (text)"}</a>
      <a class="btn btn-secondary" href="${prefix}/#diagnose">${zh ? "免费检测我的网站" : "Check my site free"}</a>
    </p>
    <ol class="checklist-items">${items}</ol>
    <p>${zh ? "查出问题想持续看变化：免费检测不用注册，建监测项目先试用 7 天。" : "Found problems and want to track change? The free check needs no account; monitoring starts with a 7-day trial."} <a href="${prefix}/pricing">${zh ? "看定价" : "See pricing"}</a></p>
  </main>
</body>
</html>`;
}
