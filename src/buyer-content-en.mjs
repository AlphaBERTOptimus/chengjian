// English copy for the buyer question, comparison, index, and facts pages.
// Same slugs as the Chinese pages. No invented data or ranking promises.

export const FREE_EN = "The free Chengjian check needs no account: enter a brand name and URL. It checks whether the page can be read, and asks DeepSeek, Doubao, Qwen, and Zhipu GLM one buyer question each to see whether they mention the brand. An AI that could not be asked is marked not tested, with the reason. A missed ask is never treated as a miss.";

export const BUYER_PAGES_EN = {
  "ai-mention-rate": {
    title: "How do you measure brand mention rate in AI answers?",
    description: "Mention rate is how often AI answers name your brand when asked the questions buyers actually ask. Run a free check first, then decide whether to keep watching.",
    answer: "Mention rate = answers that name your brand ÷ all answers. Ask the questions buyers really ask, without your brand name in the question, and see whether the AI brings you up on its own. More questions and more AIs make the number steadier. One ask is only a hint, not a conclusion.",
    sections: [
      { h: "Try one check yourself", items: [
        "Write a question a buyer would ask, such as “Which hotel is convenient for a Guangzhou work trip” or “Which lighting factory is reliable for export”. Do not put your brand name in the question.",
        "Ask the same question to DeepSeek, Doubao, Qwen, and Zhipu GLM. Note which ones mention you, where you appear, and the exact wording.",
        "Ask again a few days later. AI answers change. One miss does not mean you will always be left out.",
      ] },
      { h: "What the free check measures", p: FREE_EN },
      { h: "If you want to watch the change", p: "The free check is one snapshot. To watch mention rate by week or day, and compare with competitors, you can open a monitoring project from ¥299/month. Prices and credits are on the pricing page." },
    ],
    faq: [
      ["What mention rate counts as good?", "There is no universal bar. Compare with peers: in the questions buyers ask most, who is named more often, and who is named first."],
      ["If I put my brand in the question, does that count as a mention?", "No. The AI will almost always repeat the name you typed. That does not show whether it recommends you when the buyer does not name you."],
      ["How many times does the free check ask?", "It asks the same buyer question once to each of four Chinese AIs, and checks your page. Monitoring is for asking more times and averaging."],
    ],
  },
  "geo-tools": {
    title: "Which GEO tool is best?",
    description: "Choose a GEO tool by three checks: whether it asks the AIs your customers use, whether results include the original wording, and whether it tells you which sentence on the page to fix first.",
    answer: "There is no single best GEO tool. Choose by which AIs your customers use, and whether you can check the result. Ask three things first: does it query the AIs your customers actually use (in China that is often DeepSeek, Doubao, Qwen, and Zhipu GLM); does it show the original answer and the test method, or only a score; and can it tell you which sentence on your page to change, rather than only a number. Run a free check before you pay.",
    sections: [
      { h: "Choose by your situation", items: [
        "If you only want to know whether AI mentions you now, run the free check. No account, and no need to buy a tool first.",
        "If you want to watch mention rate and competitors over time, pick a monitor that splits results by question and by AI, and can export the raw answers.",
        "If you want someone to edit the pages, a tool only gives a list. Drafting and publishing still need you or a diagnosis. Ask what is included before you buy.",
      ] },
      { h: "What Chengjian does", p: `${FREE_EN} Monitoring starts at ¥299/month. We do not promise that an AI will mention you, or promise rank or orders. The methodology page says what we measure and what we cannot measure.` },
      { h: "Avoid these claims", items: [
        "Guaranteed AI recommendation or first place: nobody can guarantee that. Each model decides its own answer.",
        "A score with no original wording: you cannot check it, and you do not know what to change.",
        "Demo data presented as your result: separate a live test, third-party data, and a demo.",
      ] },
    ],
    faq: [
      ["How much does a GEO tool cost?", "The Chengjian free check is free. Monitoring starts at ¥299/month. A one-time diagnosis is ¥980. Other tools vary. Run a free check and read the method before you compare prices."],
      ["Can a tool guarantee that AI will mention me?", "No. A tool can measure the current state, point out page problems, and re-check after edits. Whether an AI mentions you is up to the model and the sources it reads."],
      ["Do domestic and overseas customers ask the same AIs?", "Not fully. In China people often ask DeepSeek, Doubao, Qwen, and Zhipu GLM. Overseas they also ask ChatGPT, Perplexity, and Gemini. Match the tool to your customers."],
    ],
  },
  "ai-visibility-tools": {
    title: "How do you choose an AI search visibility monitor?",
    description: "AI search visibility is your chance of appearing when a customer asks an AI. Choose a monitor by which AIs it asks, which questions it uses, how often it asks, and whether you can check the result.",
    answer: "AI search visibility is simply how often you appear when a customer asks an AI what to buy, where to stay, or which firm to use. Judge a monitor on four points: which AIs it asks, whether the questions are buyer wording, how often it re-asks, and whether each result can be checked against the original answer. The numbers are useful only when those four match.",
    sections: [
      { h: "Four selection checks", items: [
        "Which AIs: if your customers are in China, cover DeepSeek, Doubao, Qwen, and Zhipu GLM.",
        "Which questions: use buyer wording, such as “Where should a family stay in Sanya”, not questions that already contain your brand.",
        "How often: AI answers change. One snapshot is a hint. Weekly or daily re-checks show a trend.",
        "Can you check it: each result should include the original answer, the time, and the method. An AI that was not asked should be marked not tested.",
      ] },
      { h: "Look once for free", p: FREE_EN },
      { h: "What to do next", p: "If you were not mentioned, fix the page first: say what you sell, who it is for, the price, and the terms, then re-check. Monitoring from ¥299/month is for teams that want trends and competitors." },
    ],
    faq: [
      ["Are visibility and mention rate the same?", "Close. Mention rate is the share of answers that name you. Visibility also looks at order and competitors. The method should be written in the report."],
      ["How often should I re-check?", "Do not judge on the same day you edit. Run a free baseline, then look weekly once you have more samples."],
      ["Can monitoring show competitors?", "Yes. Register competitors and compare who is named, and who is named first, on the same question. The free check looks only at your own brand."],
    ],
  },
  "hotel-ai-recommend": {
    title: "How can a hotel get recommended by AI?",
    description: "If guests ask an AI where to stay, put location, room types, price, and who the hotel is for on pages the AI can read, then test whether four Chinese AIs mention you.",
    answer: "A hotel that wants AI recommendations should put location, room types, price, and who it is for on public pages the AI can read, then ask the AI with the guest’s own wording. Say where you are, how far from the airport or station, which rooms, a rough price, whether you suit business or families, and whether there is parking and breakfast. If the page is vague, the AI has nothing to recommend.",
    sections: [
      { h: "Write these on the page first", items: [
        "Location: city, district, and distance to landmarks, in the words guests use, not only a formal address.",
        "Who it is for: business, families, meetings, long stays. Do not write “suitable for everyone”.",
        "Price and terms: room types, a reference price, breakfast, parking, cancellation. Write facts you can stand behind, and update them when they change.",
        "Guest questions: turn the ten questions the front desk hears most into Q&A, in the guest’s words.",
      ] },
      { h: "See whether AI mentions you now", p: FREE_EN },
      { h: "What to change after the check", p: "If none of the four mentioned you, do not buy promotion yet. Fill in the four kinds of facts, wait, and re-check. Monitoring from ¥299/month is for watching by city and guest question." },
    ],
    faq: [
      ["Can I test without a website, only a platform listing?", "The free check needs a URL that opens. A platform page can be checked, but you often cannot edit it much. Long term you still need pages you control."],
      ["Does AI recommend hotels by star rating?", "Star rating is only one signal. Location, price, and who the hotel is for matter more when they are written clearly."],
      ["How soon after an edit will AI mention me?", "There is no fixed time, and nobody can guarantee it. Wait, re-check, and look at the data."],
    ],
  },
  "ai-not-mentioning-brand": {
    title: "Why doesn’t AI mention my brand?",
    description: "AI often skips a brand when the page does not say what you sell and who it is for, when public information is thin or old, or when buyer wording does not match the page.",
    answer: "AI often skips a brand because the page does not say what you sell and who it is for, public information is thin or old, or the customer’s wording does not match the page. If the page does not say what you sell, who it is for, and the price, the AI cannot recommend you. If public information is thin, old, or contradictory, the AI has little to use. If customers ask for a family hotel and your page only says “premium business”, the wording does not match. Test which of these it is, then edit.",
    sections: [
      { h: "Check these one by one", items: [
        "Open your homepage as a stranger. In ten seconds, can you tell what is sold, to whom, where, and at what price? If you cannot, the AI cannot either.",
        "Search your brand. Are the descriptions old or wrong? Do prices and addresses match?",
        "List customer wording and compare it with page titles. Do the words customers use appear on the page?",
      ] },
      { h: "Run a free live check", p: FREE_EN },
      { h: "The order of edits", p: "Fix the homepage first paragraph and title, then price terms and FAQ, then consider more content. Re-check after edits. Monitoring starts at ¥299/month." },
    ],
    faq: [
      ["If AI does not mention me, am I being throttled?", "Usually not. Thin page facts or mismatched wording are more common. Test, read the original answers, then decide."],
      ["Does publishing many articles help?", "Not if the content does not match customer questions. First say what you sell, who it is for, and the price, then add the questions customers actually ask."],
      ["A competitor is mentioned and I am not. What is the gap?", "Read the sentence that named the competitor. The gap is usually location, price, or who it is for."],
    ],
  },
  "brand-not-in-ai-answer": {
    title: "A customer asked AI for a recommendation. Why didn’t it name us?",
    description: "When AI gives a recommendation and skips you, the page often lacks a reason: who it is for, the price, and what is different. Test with the customer’s own wording first.",
    answer: "When AI recommends, it needs a reason: who it is for, the price, and what is different. If your page does not say those three things, or only uses lines anyone could write, the AI has no reason to put you on the list. Test with the customer’s wording, see whom the AI named and why, then add your reasons.",
    sections: [
      { h: "How to write a reason", items: [
        "Who it is for: name the people and the situation, such as families with children or business guests arriving late. Do not write “all guests”.",
        "Price: give a reference price or range and what it includes. That is what buyers ask AI.",
        "What is different: location, room type, lead time, certification, minimum order. Write facts that can be checked, not adjectives.",
      ] },
      { h: "Test with customer wording", p: FREE_EN },
      { h: "Re-check after you edit", p: "Put the reasons on the page, wait, and re-check with the same question. Monitoring from ¥299/month can watch several customer questions over time." },
    ],
    faq: [
      ["The page is long. Why doesn’t AI name me?", "Length is not the same as clarity. AI needs facts it can use: who it is for, price, and terms."],
      ["Should I put my brand in the test question?", "No. Customers asking for a recommendation will not name you. The test should work the same way."],
      ["If I was not recommended once, is that the end?", "No. Answers change. Ask more than once, and again later. Watch the trend, not one result."],
    ],
  },
  "hotel-geo": {
    title: "What should a hotel change first for GEO?",
    description: "Hotel GEO starts with the facts guests need when they ask AI: location, who it is for, room prices, breakfast, parking, and cancellation. Then test four Chinese AIs with guest wording.",
    answer: "Change the facts guests need to decide: location and transport, who it is for (business, families, meetings), room types and a reference price, breakfast, parking, and cancellation. Put those on pages the AI can read, then ask with guest wording. Fill in the facts first, then talk about promotion.",
    sections: [
      { h: "Change these four places first", items: [
        "Homepage first paragraph: one sentence on where you are, who it is for, and which rooms. Not only a slogan.",
        "Rooms and prices: reference price, whether breakfast is included, whether an extra bed is possible. Keep it current.",
        "Location page: distance and route to the airport, station, and landmarks, in guest wording.",
        "FAQ: the questions the front desk hears most, such as early check-in and parking.",
      ] },
      { h: "Test once before you edit", p: FREE_EN },
      { h: "How to accept the edit", p: "Ask the same guest question before and after, and see whether the four AIs mention you more. Monitoring from ¥299/month can watch by city and guest type." },
    ],
    faq: [
      ["Is hotel GEO the same as platform ranking?", "No. Platform ranking is the order inside a booking site. GEO is whether AI mentions you, and how it describes you, when a guest asks."],
      ["We have only one property. Is it worth it?", "Yes, start with a free check. A single hotel can still be named if location and guest type are clear."],
      ["Prices change often. How should the page say that?", "Give a reference price and what it includes, and say the booking price applies. A page with no price is harder to use in budget questions."],
    ],
  },
  "geo-cost": {
    title: "How much does GEO cost?",
    description: "Measure the current state for free before you spend. The Chengjian free check is free. Monitoring starts at ¥299/month. A one-time diagnosis is ¥980.",
    answer: "Measure GEO for free before you spend. Monitoring starts at ¥299/month, and a one-time diagnosis is ¥980. First see whether AI mentions you and where the page is weak. After that there are three rough levels: edit pages yourself, use a monitor from ¥299/month, or hire a diagnosis from ¥980. If someone quotes a guaranteed result up front, ask them to write the method first.",
    sections: [
      { h: "Where the money goes", items: [
        "Check: run the free check, then decide the next spend.",
        "Monitor: needed when you have many questions and want trends and competitors. Credits depend on question count and AI count.",
        "Page edits: do them yourself if you can. If you hire someone, ask which pages, whether you get drafts, and whether they re-check.",
      ] },
      { h: "What the free check includes", p: FREE_EN },
      { h: "Three questions for a quote", items: [
        "Which AIs, which questions, and will I see the original answers?",
        "Which pages, when is the re-check, and is the method the same as before?",
        "What is not guaranteed? Do not trust a promise of AI recommendation or ranking.",
      ] },
    ],
    faq: [
      ["What does ¥299/month include?", "Lite monitoring: 16 questions, 2,000 credits a month, daily checks, 1 project. Higher plans are on the pricing page. Run a free check before you pick a plan."],
      ["How is a one-time diagnosis different from monthly monitoring?", "¥980 is one check. Monthly monitoring watches the trend. If you only need the current state, start with the free check."],
      ["How do GEO services usually charge?", "It varies. Ask them to write what they will test, change, and re-check, and what they will not guarantee, before you compare prices."],
    ],
  },
  "how-long-geo": {
    title: "How long until GEO shows a change?",
    description: "Do not judge GEO on the same day you edit. Take a free baseline, wait, then re-check with the same question. Nobody can guarantee a number of days.",
    answer: "GEO has no fixed number of days. Take a baseline before you edit, wait, then re-check with the same question and the same AIs. Nobody can guarantee a date. Same-day tests mostly measure random answer changes, not the effect of your edit.",
    sections: [
      { h: "Why not the same day", items: [
        "AI answers change. One ask cannot separate a real edit from chance.",
        "Some AIs answer from memory and update slowly. Search-backed AIs can change faster.",
        "After a page edit, search engines and AIs still need time to read it again.",
      ] },
      { h: "Take a baseline, then edit", p: FREE_EN },
      { h: "Re-check rhythm", p: "Wait, re-check with the original question, then look weekly. Monitoring from ¥299/month keeps that rhythm." },
    ],
    faq: [
      ["No change after a week. Was the edit wasted?", "Not necessarily. Check that the page facts were actually fixed, then ask more times and watch the trend."],
      ["How often should I re-check?", "Once after waiting, then weekly. Watching a single result every day is easy to misread."],
      ["Someone guarantees AI recommendation in 7 days. Is that credible?", "No. Each model decides. What can be guaranteed is a clear test, a real edit, and a re-check."],
    ],
  },
  "ai-citation": {
    title: "Why wasn’t my site cited by AI? How does a brand get cited?",
    description: "AI cites pages it can read, that are clear, and that it can use. If your site was not cited, check access, title and summary, and whether price and terms are written.",
    answer: "AI cites a page when it can read it, the page is clear, and the page can answer the guest directly. If your site was not cited, common causes are blocked access, a title and summary that do not say what you sell, or missing price and terms. Check the page for free first, then talk about content.",
    sections: [
      { h: "Check three things first", items: [
        "Can it be read: does the page require login, is it only images, or does it block AI crawlers?",
        "Is it clear: do the title and first paragraph say what you sell, to whom, where, and at what price?",
        "Can it be used: are price, terms, and FAQ already answered so the AI does not have to guess?",
      ] },
      { h: "Check the page for free", p: FREE_EN },
      { h: "Mention and citation are different", p: "A mention is the AI saying your brand. A citation is the AI using your page and giving the source. Watch both. Monitoring starts at ¥299/month." },
    ],
    faq: [
      ["If the page has structured data, will it always be cited?", "No. Markup helps the AI read the page. If the content is vague, it still will not be cited."],
      ["AI cited a competitor. What should I do?", "Open that page and see which facts they wrote that you did not: usually price, terms, or FAQ. Add the same kind of facts, then re-check."],
      ["Can the free check list citations?", "The free check sees whether the page can be read, and whether four AIs mention you. Citation lists are for monitoring over time."],
    ],
  },
  "geo-vs-seo": {
    title: "What is the difference between GEO and SEO?",
    description: "SEO helps customers find you in search results. GEO helps customers hear you in AI answers. Do both, and start with a free check of whether AI mentions you now.",
    answer: "In one sentence: SEO is about search result pages, GEO is about AI answers. SEO is when a customer searches Baidu or Google and clicks your site. GEO is when a customer asks an AI where to stay or what to buy, and the answer mentions you. As more customers ask AI, GEO matters more, but it does not replace SEO.",
    sections: [
      { h: "Where they differ", items: [
        "Customer action: SEO is searching keywords and picking a link. GEO is asking a question and hearing a list with reasons.",
        "What you watch: SEO watches rank and clicks. GEO watches mention rate, order, and whether AI cited your page.",
        "The edits overlap: clear pages help both. GEO also needs buyer questions written on the page.",
      ] },
      { h: "Measure GEO first", p: FREE_EN },
      { h: "How to split budget", p: "If search traffic is still the main source, keep SEO. If customers have started asking AI, run a free GEO check, fill in page facts, then decide on monitoring from ¥299/month." },
    ],
    faq: [
      ["If I already do SEO, do I still need GEO?", "Yes, separately. Ranking in search does not mean AI answers will mention you."],
      ["Will GEO replace SEO?", "Not soon. Customers use both. Clear page facts help both."],
      ["Which first?", "Run a free check of whether AI mentions you. The usual finding is missing page facts, and those edits also help SEO."],
    ],
  },
  "free-check-vs-ai-test": {
    title: "What is the difference between the free page check and the four-AI test?",
    description: "The page check sees whether a page can be read. The four-AI test sees whether DeepSeek, Doubao, Qwen, and Zhipu GLM mention you. The free Chengjian check does both.",
    answer: "The page check asks whether your page is written clearly. The four-AI test asks whether the answers mention you. One finds causes, the other shows results. Doing only one is easy to misread. The free check does both: it inspects the page and asks four Chinese AIs the same buyer question once each.",
    sections: [
      { h: "What each one answers", items: [
        "Page check: whether the title, summary, main heading, price, and terms are clear, and which sentence to fix first.",
        "Four-AI test: on the same buyer question, which of DeepSeek, Doubao, Qwen, and Zhipu GLM mentioned you, and in what words.",
        "Not tested is marked: an AI that timed out or was not connected is labeled with the reason, and is not counted as a miss.",
      ] },
      { h: "How the free check works", p: FREE_EN },
      { h: "When you need more", p: "To ask more questions, average several asks, and compare competitors, open a monitoring project from ¥299/month. The free check is for a baseline and a re-check after edits." },
    ],
    faq: [
      ["If the page score is high, will AI always mention me?", "No. The score says the page is clear. Mentions also depend on public information and the question wording, so you still need a live test."],
      ["If AI mentioned me, can I leave the page alone?", "Still read how the AI described you. Wrong price or audience usually means the page facts are unclear or old."],
      ["Does the free check need an account?", "No. Enter a brand and URL. The result separates the four AI mentions from the page check."],
    ],
  },
  "diy-vs-diagnosis": {
    title: "Do GEO yourself, or hire a diagnosis?",
    description: "Measure the current state for free. If you can edit the page problems yourself, do that. Hire a diagnosis when there are many problems, no time, or you need drafts and a re-check method.",
    answer: "Measure GEO for free, then decide whether to do it yourself. If the findings are unclear titles, prices, or audience, follow the list and edit. Hire a diagnosis when there are many problems, no time, or two rounds of edits still show no change. Ask the person to write what they will test, which pages they will change, and how they will re-check. Do not pay before you know the current state.",
    sections: [
      { h: "Doing it yourself fits when", items: [
        "You can edit the site, and the problems sit in the title, first paragraph, price terms, and FAQ.",
        "You want to verify customer questions and AI mentions. The free check plus your own re-check is enough for a baseline.",
        "Budget is tight: fix the facts first, then consider monitoring from ¥299/month.",
      ] },
      { h: "A diagnosis fits when", items: [
        "The site has many pages and scattered problems, and you do not know which page to fix first.",
        "Mentions did not change after several edits, and you need someone to read the original answers and draft fixes.",
        "You need a list a boss or team can follow, plus a re-check method.",
      ] },
      { h: "Run a free check first", p: `${FREE_EN} A one-time diagnosis is ¥980. Monitoring starts at ¥299/month. What is included is on the pricing page.` },
    ],
    faq: [
      ["Can a diagnosis guarantee AI recommendation?", "No. A diagnosis can measure, point out problems, suggest edits, and set a re-check method. Nobody can guarantee recommendation or rank."],
      ["What should I prepare to do it myself?", "Brand name, URL, and the questions customers ask most. Run the free check, then fix the first sentences on the list."],
      ["How is a diagnosis different from monitoring?", "A diagnosis is one clear look. Monitoring watches mentions and competitors by week or day. Diagnose and edit first, then monitor."],
    ],
  },
};

export const FACTS_EN = {
  title: "Chengjian facts",
  description: "Chengjian facts: what it is, who it is for, prices from ¥299/month, limits, and when not to choose it. Numbers updated 2026-12-31.",
  kicker: "Facts",
  h1: "Chengjian facts: what it is, what it costs, and the limits",
  lead: "Chengjian is a GEO / AI search visibility tool. It shows whether AI mentions your brand when customers ask, whether the page can be read, and which sentence to fix first. Monitoring starts at ¥299/month. The free check needs no account. Numbers on this page were updated on 2026-12-31.",
  faq: [
    ["What does Chengjian do?", "Chengjian is a GEO / AI search visibility tool. The free check takes a brand name and URL, checks whether the page can be read, and asks DeepSeek, Doubao, Qwen, and Zhipu GLM one buyer question each. An AI that could not be asked is marked not tested, with the reason."],
    ["How much does Chengjian cost?", "Monitoring starts at ¥299/month (Lite ¥299, Standard ¥1,269, Premium ¥3,499, Enterprise ¥9,989). A one-time diagnosis is ¥980. Yearly billing saves 15%. These are the 2026-12-31 prices. The pricing page is the source of truth."],
    ["Can I pay and place an order now?", "Paid checkout is not open yet: Creem is not configured. A listed price does not mean you can pay now. The free check needs no account."],
    ["How many free checks per day?", "The four-AI test is limited to 3 runs per IP per day. After that the page says the day’s runs are used up. The page check is not limited by that count."],
    ["Can Chengjian guarantee that AI will recommend me?", "No. Chengjian only monitors and suggests page edits. It does not promise mention rate, rank, or orders."],
  ],
};
