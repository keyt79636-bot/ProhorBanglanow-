"use strict";

const DEFAULT_PORTAL_FEEDS = [
  { id: "gnews_kol", name: "Google News (কলকাতা ও বাংলা)", portal: "", cat: "kol", limit: 14, enabled: true, url: "https://news.google.com/rss/search?q=%E0%A6%95%E0%A6%B2%E0%A6%95%E0%A6%BE%E0%A6%A4%E0%A6%BE+OR+Kolkata&hl=bn&gl=IN&ceid=IN:bn" },
  { id: "bing_kol_bn", name: "Bing Web Search (কলকাতা খবর)", portal: "Bing ওয়েব সার্চ", cat: "kol", limit: 8, enabled: true, url: "https://www.bing.com/news/search?q=%E0%A6%95%E0%A6%B2%E0%A6%95%E0%A6%BE%E0%A6%A4%E0%A6%BE+%E0%A6%96%E0%A6%AC%E0%A6%B0&format=rss" },
  { id: "bing_kol_en", name: "Bing Web Search (Kolkata Live)", portal: "Bing Kolkata Search", cat: "kol", limit: 6, enabled: true, url: "https://www.bing.com/news/search?q=Kolkata+latest+news+West+Bengal&format=rss" },
  { id: "pratidin", name: "সংবাদ প্রতিদিন (Sangbad Pratidin)", portal: "সংবাদ প্রতিদিন", cat: "kol", limit: 10, enabled: true, url: "https://www.sangbadpratidin.in/feed/" },
  { id: "news18_wb", name: "News18 বাংলা (পশ্চিমবঙ্গ)", portal: "News18 বাংলা", cat: "rajya", limit: 12, enabled: true, url: "https://bengali.news18.com/commonfeeds/v1/ben/rss/west-bengal.xml" },
  { id: "tv9_bangla", name: "TV9 বাংলা", portal: "TV9 বাংলা", cat: "rajya", limit: 10, enabled: true, url: "https://tv9bangla.com/feed" },
  { id: "zee_bangla", name: "Zee ২৪ ঘণ্টা বাংলা", portal: "Zee ২৪ ঘণ্টা", cat: "kol", limit: 8, enabled: true, url: "https://zeenews.india.com/bengali/rss.xml" },
  { id: "bbc_bangla", name: "BBC বাংলা", portal: "BBC বাংলা", cat: "bishwa", limit: 8, enabled: true, url: "https://feeds.bbci.co.uk/bengali/rss.xml" },
  { id: "gnews_portals_kol", name: "Web Search (Anandabazar · Ei Samay · ABP)", portal: "", cat: "kol", limit: 10, enabled: true, url: "https://news.google.com/rss/search?q=(site:anandabazar.com+OR+site:eisamay.com+OR+site:abplive.com)+%E0%A6%95%E0%A6%B2%E0%A6%95%E0%A6%BE%E0%A6%A4%E0%A6%BE&hl=bn&gl=IN&ceid=IN:bn" },
  { id: "gnews_rajya", name: "Google News (পশ্চিমবঙ্গ)", portal: "", cat: "rajya", limit: 10, enabled: true, url: "https://news.google.com/rss/search?q=%E0%A6%AA%E0%A6%B6%E0%A7%8D%E0%A6%9A%E0%A6%BF%E0%A6%AE%E0%A6%AC%E0%A6%99%E0%A7%8D%E0%A6%97+OR+West+Bengal&hl=bn&gl=IN&ceid=IN:bn" },
  { id: "gnews_desh", name: "Google News (দেশ)", portal: "", cat: "desh", limit: 9, enabled: true, url: "https://news.google.com/rss/headlines/section/topic/NATION?hl=bn&gl=IN&ceid=IN:bn" },
  { id: "gnews_bishwa", name: "Google News (বিশ্ব)", portal: "", cat: "bishwa", limit: 8, enabled: true, url: "https://news.google.com/rss/headlines/section/topic/WORLD?hl=bn&gl=IN&ceid=IN:bn" },
  { id: "gnews_khela", name: "Google News (খেলা)", portal: "", cat: "khela", limit: 8, enabled: true, url: "https://news.google.com/rss/headlines/section/topic/SPORTS?hl=bn&gl=IN&ceid=IN:bn" },
  { id: "gnews_binodon", name: "Google News (বিনোদন)", portal: "", cat: "binodon", limit: 8, enabled: true, url: "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=bn&gl=IN&ceid=IN:bn" },
  { id: "gnews_byabsha", name: "Google News (ব্যবসা ও বাজার)", portal: "", cat: "byabsha", limit: 8, enabled: true, url: "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=bn&gl=IN&ceid=IN:bn" },
  { id: "gnews_projukti", name: "Google News (প্রযুক্তি)", portal: "", cat: "projukti", limit: 8, enabled: true, url: "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=bn&gl=IN&ceid=IN:bn" }
];

const DEFAULT_SEARCH_QUERIES = [
  { id: "sq_kol_metro", query: "কলকাতা মেট্রো OR হাওড়া OR শিয়ালদহ", cat: "kol", limit: 5, enabled: true },
  { id: "sq_kol_market", query: "সোনা দাম কলকাতা OR শেয়ার বাজার বাংলা", cat: "byabsha", limit: 5, enabled: true }
];

function decodeHtml(str = "") {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return code >= 32 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => {
      const code = parseInt(h, 16);
      return code >= 32 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html = "") {
  return decodeHtml(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function splitTitleSource(rawTitle, xmlSource, portalFallback = "") {
  let t = stripTags(rawTitle);
  let src = stripTags(xmlSource);
  const idx = t.lastIndexOf(" - ");
  if (idx > 12) {
    const cand = t.slice(idx + 3).trim();
    if (cand.length >= 2 && cand.length <= 48) {
      t = t.slice(0, idx).trim();
      if (!src) src = cand;
    }
  }
  return { title: t, source: src || portalFallback || "প্রহর ডেস্ক" };
}

function extractRssDetails(rawDesc, title, source) {
  const decoded = decodeHtml(rawDesc || "");
  const liMatches = [...decoded.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)];
  if (liMatches.length) {
    const lines = [];
    for (const m of liMatches) {
      const clean = stripTags(m[1]);
      if (clean && !clean.startsWith(title)) lines.push(clean);
    }
    if (lines.length) {
      const first = lines[0].length > 160 ? lines[0].slice(0, 157).trim() + "..." : lines[0];
      return { dek: `${source} — ${first}`, extra: lines.slice(0, 3).join("\n• ") };
    }
  }
  let plain = stripTags(decoded);
  if (plain.startsWith(title)) plain = plain.slice(title.length).replace(/^[\s\-–—·|]+/, "");
  if (plain.endsWith(source)) plain = plain.slice(0, plain.length - source.length).replace(/[\s\-–—·|]+$/, "");
  if (!plain || plain.length < 18) return { dek: `${source} সূত্রে প্রকাশিত সাম্প্রতিক প্রতিবেদন।`, extra: "" };
  if (plain.length > 175) plain = plain.slice(0, 172).trim() + "...";
  return { dek: plain, extra: "" };
}

function guessKolkataTag(title) {
  if (/মেট্রো|ট্রেন|যানজট|রাস্তা|সেতু|হাওড়া|শিয়ালদহ/.test(title)) return "যানবাহন ও মেট্রো";
  if (/আবহাওয়া|শীত|তাপমাত্রা|বৃষ্টি|ঘূর্ণাবর্ত|ঘূর্ণিঝড়|পারদ/.test(title)) return "আবহাওয়া";
  if (/হাইকোর্ট|সুপ্রিম কোর্ট|পুরভোট|নির্বাচন|পুলিশ|প্রশাসন|বিধানসভা/.test(title)) return "শহর ও প্রশাসন";
  if (/ইডেন|মোহনবাগান|ইস্টবেঙ্গল|ডার্বি|ক্রিকেট|ফুটবল/.test(title)) return "ময়দান ও খেলা";
  if (/বই|নন্দন|সিনেমা|নাটক|সঙ্গীত|উৎসব|কলেজ স্ট্রিট/.test(title)) return "শিল্প ও সংস্কৃতি";
  if (/স্বাস্থ্য|হাসপাতাল|স্কুল|কলেজ|বিশ্ববিদ্যালয়|শিক্ষা/.test(title)) return "শিক্ষা ও স্বাস্থ্য";
  return "কলকাতা স্পেশাল";
}

function weatherLabel(code) {
  if (code === 0) return "পরিষ্কার আকাশ";
  if (code === 1 || code === 2) return "আংশিক মেঘলা";
  if (code === 3) return "মেঘলা আকাশ";
  if (code === 45 || code === 48) return "হালকা কুয়াশা";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "বৃষ্টির সম্ভাবনা";
  if ([95, 96, 99].includes(code)) return "বজ্রবিদ্যুৎ-সহ বৃষ্টি";
  return "স্বাভাবিক আবহাওয়া";
}

function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

async function fetchText(url, timeoutMs = 9000) {
  const ac = new AbortController();
  const tid = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      headers: { "User-Agent": "Mozilla/5.0 (ProhorPortal/2.0)" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(tid);
  }
}

async function fetchJson(url, timeoutMs = 9000) {
  const txt = await fetchText(url, timeoutMs);
  return JSON.parse(txt);
}

function buildEditorials(now) {
  const hourFloor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0, 0).getTime();
  const list = [
    {
      id: "ed_kol_metro", cat: "kol", kind: "analysis", minsAgo: 25, hot: true,
      by: "সুমিত্রা দাস · নগর ডেস্ক", tag: "কলকাতা অবকাঠামো",
      title: "কলকাতা মেট্রোর নতুন রুট ও সময়সূচি: বদলে যাচ্ছে শহরের দৈনন্দিন যাতায়াতের মানচিত্র",
      dek: "এসপ্ল্যানেড থেকে সল্টলেক এবং দক্ষিণেশ্বর—শহরের পূর্ব-পশ্চিম ও উত্তর-দক্ষিণ সংযোগে বাড়ছে যাত্রী স্বাচ্ছন্দ্য।",
      body: "কলকাতার যানজট কমাতে মেট্রো রেলের সম্প্রসারিত পরিষেবা এখন শহরের অন্যতম বড় ভরসা। সকাল ও সন্ধ্যার ব্যস্ত সময়ে ট্রেনের ব্যবধান কমানোর ফলে অফিসযাত্রী ও পড়ুয়াদের যাতায়াত অনেকটাই সহজ হয়েছে।\n\nনগর পরিকল্পনাবিদদের মতে, শিয়ালদহ, হাওড়া এবং এসপ্ল্যানেড স্টেশনের সমন্বিত সংযোগ পুরো মহানগরীর অর্থনৈতিক গতি বাড়িয়ে তুলেছে।"
    },
    {
      id: "ed_kol_tea", cat: "kol", kind: "blog", minsAgo: 55, hot: true,
      by: "অনিন্দ্য বসু · নগরনামচা", tag: "কলেজ স্ট্রিট",
      title: "কলেজ স্ট্রিট ও কফি হাউসের শীতের সন্ধ্যা: পুরনো বইয়ের গন্ধে নতুন আড্ডা",
      dek: "ভাঁড়ের চা, লিটল ম্যাগাজিনের পাতা আর তরুণ লেখকদের প্রাণবন্ত তর্কে জমে উঠেছে বইপাড়া।",
      body: "ডিসেম্বরের হালকা শিরশিরানি নামতেই কলেজ স্ট্রিটের ফুটপাথে যেন নতুন প্রাণ ফিরে আসে। একদিকে নতুন সংস্করণের বইয়ের গন্ধ, অন্যদিকে কফি হাউসের দোতলায় চায়ের কাপে তুফান।\n\nসময়ের সঙ্গে শহরের অনেক কিছু বদলালেও বইপাড়ার এই আড্ডার উষ্ণতা আজও একইরকম অম্লান।"
    },
    {
      id: "ed_kol_winter", cat: "kol", kind: "blog", minsAgo: 110, hot: false,
      by: "তিয়াসা মুখার্জি · সংস্কৃতি", tag: "নন্দন ও ময়দান",
      title: "নন্দন চত্বরে চলচ্চিত্র উৎসবের আবহ ও শীতের কলকাতার মঞ্চনাটক",
      dek: "সাদা-কালো ক্লাসিক থেকে আধুনিক বাংলা নাটক—শীতের শুরুতেই জমে উঠেছে শহরের সাংস্কৃতিক ক্যালেন্ডার।",
      body: "নন্দন, রবীন্দ্র সদন এবং অ্যাকাডেমি অফ ফাইন আর্টস জুড়ে এখন সন্ধ্যা নামলেই দর্শকের দীর্ঘ সারি। তরুণ নির্মাতাদের পরীক্ষামূলক কাজ এবং প্রবীণ নাট্যব্যক্তিত্বদের উপস্থিতিতে শহরের সাংস্কৃতিক মঞ্চ ফের মুখরিত।"
    },
    {
      id: "ed_tech_ai", cat: "projukti", kind: "article", minsAgo: 145, hot: false,
      by: "ড. ইন্দ্রাণী রায় · প্রযুক্তি বিশ্লেষণ", tag: "বাংলা ও এআই",
      title: "বাংলা ভাষায় এআই ও সেক্টর ফাইভ: কতটা এগিয়ে আমাদের ডিজিটাল পরিকাঠামো",
      dek: "নিউ টাউনের বেঙ্গল সিলিকন ভ্যালি থেকে সল্টলেক—বাংলা ভাষা-প্রযুক্তিতে বাড়ছে নতুন স্টার্টআপের আগ্রহ।",
      body: "বাংলা লেখার বিশাল ঐতিহাসিক ভাণ্ডারকে আধুনিক কৃত্রিম বুদ্ধিমত্তার সঙ্গে যুক্ত করার কাজ দ্রুত এগোচ্ছে। কলকাতার তথ্যপ্রযুক্তি হাবগুলিতে নতুন অফিস সম্প্রসারণের পাশাপাশি আঞ্চলিক ভাষার ভয়েস ও টেক্সট মডেল নিয়েও কাজ হচ্ছে।"
    },
    {
      id: "ed_khela_eden", cat: "khela", kind: "analysis", minsAgo: 180, hot: false,
      by: "রাহুল ঘোষ · ক্রীড়া ভাষ্যকার", tag: "ইডেন ও ময়দান",
      title: "ইডেন গার্ডেন্স থেকে যুবভারতী: বিশ্বমানের পরিকাঠামোয় সাজছে কলকাতার ক্রীড়াঙ্গন",
      dek: "আধুনিক ডিজিটাল টিকিটিং, উন্নত পিচ এবং আন্তর্জাতিক ফুটবল একাডেমি—নতুন দিশায় বাংলার খেলাধুলা।",
      body: "কলকাতার ময়দান শুধু ঐতিহ্যের নয়, আধুনিক ক্রীড়া ব্যবস্থাপনারও কেন্দ্র হয়ে উঠছে। যুবভারতীতে আধুনিক আসন ব্যবস্থা এবং নতুন প্রশিক্ষণ কেন্দ্রের সূচনা তরুণ প্রতিভাদের জন্য বড় সুযোগ তৈরি করছে।"
    },
    {
      id: "ed_byabsha_budget", cat: "byabsha", kind: "article", minsAgo: 240, hot: false,
      by: "রুমা সাহা · অর্থনীতি", tag: "বাজার ও সঞ্চয়",
      title: "সোনা-রুপো, শেয়ার বাজার ও ক্রিপ্টো স্তর: বিনিয়োগকারীদের জন্য ঘণ্টাওয়ারি বাজার বিশ্লেষণ",
      dek: "ইকুইফ্যাক্স (EFX), ভারতীয় সূচক, মুদ্রা বিনিময় ও বুলিয়ন বাজারে অস্থিরতার মধ্যে কোন স্তরে নজর রাখবেন।",
      body: "বিশ্ববাজারে সোনার দাম এবং বৈদেশিক মুদ্রার ওঠানামা সরাসরি কলকাতার বুলিয়ন ও শেয়ার বাজারে প্রভাব ফেলছে। স্টক লিকুইডেশন চাপ এবং ক্রিপ্টো এক্সচেঞ্জের সাপোর্ট-রেজিস্ট্যান্স স্তর বিশ্লেষণ করে সিদ্ধান্ত নেওয়ার পরামর্শ দিচ্ছেন বিশেষজ্ঞরা।"
    },
    {
      id: "ed_sahitya_desh", cat: "sahitya", kind: "article", minsAgo: 300, hot: false,
      by: "অমিতাভ রায়চৌধুরী · সাহিত্য", tag: "রেল ও শহর",
      title: "হাওড়া থেকে শিয়ালদহ: রেলস্টেশনের প্ল্যাটফর্মে লুকিয়ে থাকা শহরের জীবন্ত ইতিহাস",
      dek: "প্রতিদিন লক্ষ লক্ষ মানুষের আসা-যাওয়ায় স্টেশনগুলো যেন নিজেই এক একটি চলমান মহাকাব্য।",
      body: "ভোরের প্রথম লোকাল ট্রেন থেকে গভীর রাতের দূরপাল্লার এক্সপ্রেস—কলকাতার দুই প্রান্তিক স্টেশন শহর ও মফস্বলের মধ্যে সেতুবন্ধন করে চলেছে যুগের পর যুগ।"
    }
  ];
  return list.map((ed) => ({
    id: ed.id,
    cat: ed.cat,
    kind: ed.kind,
    title: ed.title,
    dek: ed.dek,
    body: ed.body,
    by: ed.by,
    source: "প্রহর সম্পাদকীয়",
    tag: ed.tag,
    url: "",
    ts: hourFloor - ed.minsAgo * 60000,
    isLive: false,
    hot: ed.hot
  }));
}

function buildActiveFeedList(adminCfg) {
  const customSources = Array.isArray(adminCfg?.sources) && adminCfg.sources.length
    ? adminCfg.sources
    : DEFAULT_PORTAL_FEEDS;
  const searchQueries = Array.isArray(adminCfg?.searchQueries)
    ? adminCfg.searchQueries
    : DEFAULT_SEARCH_QUERIES;

  const activeFeeds = customSources
    .filter((f) => f && f.enabled !== false && f.url)
    .map((f, i) => ({
      id: f.id || `feed_${i}`,
      name: f.name || f.portal || f.url,
      portal: f.portal || "",
      cat: f.cat || "kol",
      limit: Math.min(20, Math.max(1, Number(f.limit) || 8)),
      url: f.url
    }));

  searchQueries
    .filter((sq) => sq && sq.enabled !== false && sq.query)
    .forEach((sq, i) => {
      const q = encodeURIComponent(sq.query.trim());
      activeFeeds.push({
        id: `${sq.id || "sq_" + i}_gnews`,
        name: `Google Search: ${sq.query}`,
        portal: "",
        cat: sq.cat || "kol",
        limit: Math.min(12, Math.max(1, Number(sq.limit) || 5)),
        url: `https://news.google.com/rss/search?q=${q}&hl=bn&gl=IN&ceid=IN:bn`
      });
      activeFeeds.push({
        id: `${sq.id || "sq_" + i}_bing`,
        name: `Bing Search: ${sq.query}`,
        portal: "Bing ওয়েব সার্চ",
        cat: sq.cat || "kol",
        limit: Math.min(8, Math.max(1, Number(sq.limit) || 4)),
        url: `https://www.bing.com/news/search?q=${q}&format=rss`
      });
    });

  return activeFeeds;
}

async function fetchRssNews(nowMs, adminCfg = null) {
  const seen = new Set();
  const items = [];
  const sourceStats = [];
  const feedList = buildActiveFeedList(adminCfg);

  const results = await Promise.allSettled(
    feedList.map(async (f) => {
      const xml = await fetchText(f.url, 11000);
      return { f, xml };
    })
  );

  for (let idx = 0; idx < results.length; idx++) {
    const f = feedList[idx];
    const r = results[idx];
    if (r.status !== "fulfilled") {
      sourceStats.push({ id: f.id, name: f.name, cat: f.cat, fetched: 0, ok: false, error: r.reason?.message || "timeout" });
      continue;
    }
    const { xml } = r.value;
    const rssBlocks = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)];
    const atomBlocks = rssBlocks.length ? [] : [...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)];
    const itemBlocks = rssBlocks.length ? rssBlocks : atomBlocks;
    let count = 0;
    for (const block of itemBlocks) {
      if (count >= f.limit) break;
      const bodyXml = block[1];
      const rawTitle = (bodyXml.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "";
      const rawLink = (bodyXml.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || (bodyXml.match(/<link[^>]+href=["']([^"']+)["']/i) || [])[1] || "";
      const rawPub = (bodyXml.match(/<(?:pubDate|updated|published)[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i) || [])[1] || "";
      const rawDesc = (bodyXml.match(/<(?:description|summary)[^>]*>([\s\S]*?)<\/(?:description|summary)>/i) || [])[1]
        || (bodyXml.match(/<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i) || [])[1] || "";
      const rawSrc = (bodyXml.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || "";

      const { title, source } = splitTitleSource(rawTitle, rawSrc, f.portal);
      if (!title || title.length < 10) continue;
      const norm = title.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
      if (norm.length < 6 || seen.has(norm)) continue;
      seen.add(norm);

      let ts = nowMs - count * 1800000;
      const parsedTs = Date.parse(stripTags(rawPub));
      if (!Number.isNaN(parsedTs)) ts = Math.min(parsedTs, nowMs + 60000);

      const details = extractRssDetails(rawDesc, title, source);
      const extraLine = details.extra ? `\n\nঅন্যান্য সূত্র ও আঙ্গিক:\n• ${details.extra}` : "";
      const body = `${details.dek}${extraLine}\n\nসূত্র: ${source}। কলকাতা ও সাম্প্রতিক ঘটনাবলির ঘণ্টাওয়ারি সংকলনের অংশ হিসেবে এই প্রতিবেদনটি সরাসরি সংগৃহীত হয়েছে।`;
      const tag = f.cat === "kol" ? guessKolkataTag(title) : f.cat === "rajya" ? "পশ্চিমবঙ্গ" : "তাজা খবর";

      items.push({
        id: `live_${f.cat}_${hashId(norm)}`,
        cat: f.cat,
        kind: "news",
        title,
        dek: details.dek,
        body,
        by: source,
        source,
        tag,
        url: stripTags(rawLink),
        ts,
        isLive: true,
        hot: f.cat === "kol" && count < 3
      });
      count++;
    }
    sourceStats.push({ id: f.id, name: f.name, cat: f.cat, fetched: count, ok: true });
  }
  return { items, seen, sourceStats };
}

async function fetchYahooQuote(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1h&range=1d`;
  const data = await fetchJson(url, 8000);
  const meta = data?.chart?.result?.[0]?.meta;
  if (!meta || typeof meta.regularMarketPrice !== "number") return null;
  const price = meta.regularMarketPrice;
  const prev = meta.chartPreviousClose || meta.previousClose || price;
  const high = meta.regularMarketDayHigh || price;
  const low = meta.regularMarketDayLow || price;
  const vol = meta.regularMarketVolume || 0;
  const change = price - prev;
  const changePct = prev ? (change / prev) * 100 : 0;
  return {
    symbol: meta.symbol || symbol,
    currency: meta.currency || "USD",
    price,
    prev,
    high,
    low,
    vol,
    change,
    changePct
  };
}

function stockLiquidationMetrics(q, labelBn, marketTag) {
  if (!q) return null;
  const spread = Math.max(q.high - q.low, q.price * 0.01);
  const s1 = Number((q.price - spread * 0.65).toFixed(2));
  const r1 = Number((q.price + spread * 0.65).toFixed(2));
  const liqZone = Number((q.low * 0.985).toFixed(2));
  const dropFromHighPct = q.high ? ((q.high - q.price) / q.high) * 100 : 0;
  let pressure = "স্বাভাবিক";
  let level = "normal";
  if (q.changePct <= -2.0 || dropFromHighPct >= 2.2) {
    pressure = "উচ্চ লিকুইডেশন চাপ";
    level = "high";
  } else if (q.changePct < -0.5) {
    pressure = "মাঝারি বিক্রয় চাপ";
    level = "medium";
  } else if (q.changePct > 1.0) {
    pressure = "শক্তিশালী ক্রয় প্রবণতা";
    level = "bull";
  }
  return {
    symbol: q.symbol,
    name: labelBn,
    market: marketTag,
    currency: q.currency,
    price: Number(q.price.toFixed(2)),
    changePct: Number(q.changePct.toFixed(2)),
    high: Number(q.high.toFixed(2)),
    low: Number(q.low.toFixed(2)),
    volume: q.vol,
    support: s1,
    resistance: r1,
    liquidationTrigger: liqZone,
    pressure,
    level
  };
}

async function fetchMarkets(now) {
  const [fxRes, yahooRes, binanceRes] = await Promise.all([
    fetchJson("https://open.er-api.com/v6/latest/USD", 8000).catch(() => null),
    Promise.allSettled([
      fetchYahooQuote("EFX"),
      fetchYahooQuote("GC=F"),
      fetchYahooQuote("SI=F"),
      fetchYahooQuote("CL=F"),
      fetchYahooQuote("^NSEI"),
      fetchYahooQuote("^BSESN"),
      fetchYahooQuote("ITC.NS"),
      fetchYahooQuote("RELIANCE.NS"),
      fetchYahooQuote("TCS.NS")
    ]),
    fetchJson(
      'https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT"]',
      8000
    ).catch(() => null)
  ]);

  const rates = fxRes?.rates || {};
  const usdInr = Number((rates.INR || 84.5).toFixed(2));
  const eurInr = rates.EUR ? Number((usdInr / rates.EUR).toFixed(2)) : 89.2;
  const gbpInr = rates.GBP ? Number((usdInr / rates.GBP).toFixed(2)) : 107.4;
  const aedInr = rates.AED ? Number((usdInr / rates.AED).toFixed(2)) : 23.0;
  const jpy100Inr = rates.JPY ? Number(((usdInr / rates.JPY) * 100).toFixed(2)) : 56.2;
  const inrBdt = rates.BDT ? Number((rates.BDT / usdInr).toFixed(3)) : 1.41;

  const yMap = {};
  for (const r of yahooRes) {
    if (r.status === "fulfilled" && r.value) yMap[r.value.symbol] = r.value;
  }

  const equifaxRaw = yMap["EFX"] || { symbol: "EFX", currency: "USD", price: 178.58, prev: 185.45, high: 184.18, low: 178.25, vol: 1602779, change: -6.87, changePct: -3.7 };
  const equifax = stockLiquidationMetrics(equifaxRaw, "Equifax Inc. (EFX)", "NYSE");
  equifax.priceInr = Number((equifax.price * usdInr).toFixed(0));

  const stocks = [
    equifax,
    stockLiquidationMetrics(yMap["^NSEI"], "NIFTY 50", "NSE"),
    stockLiquidationMetrics(yMap["^BSESN"], "SENSEX", "BSE"),
    stockLiquidationMetrics(yMap["ITC.NS"], "ITC Ltd (কলকাতা)", "NSE"),
    stockLiquidationMetrics(yMap["RELIANCE.NS"], "Reliance Industries", "NSE"),
    stockLiquidationMetrics(yMap["TCS.NS"], "TCS Ltd", "NSE")
  ].filter(Boolean);

  const goldQ = yMap["GC=F"] || { price: 3668.1, prev: 3665.8, changePct: 0.06, high: 3704.2, low: 3613.1 };
  const silverQ = yMap["SI=F"] || { price: 43.94, prev: 43.42, changePct: 1.2, high: 44.68, low: 42.77 };
  const oilQ = yMap["CL=F"] || { price: 85.22, prev: 82.4, changePct: 3.42, high: 85.25, low: 82.29 };

  // 1 troy oz = 31.1034768g; Indian parity factor ~1.06 (customs/GST parity estimate)
  const gold24k10gInr = Math.round((goldQ.price * usdInr / 31.1034768) * 10 * 1.06);
  const gold22k10gInr = Math.round(gold24k10gInr * 0.9167);
  const silver1kgInr = Math.round((silverQ.price * usdInr / 31.1034768) * 1000 * 1.06);

  const bullion = {
    goldSpotUsd: Number(goldQ.price.toFixed(2)),
    goldChangePct: Number((goldQ.changePct || 0).toFixed(2)),
    gold24k10gInr,
    gold22k10gInr,
    silverSpotUsd: Number(silverQ.price.toFixed(2)),
    silverChangePct: Number((silverQ.changePct || 0).toFixed(2)),
    silver1kgInr,
    crudeOilUsd: Number(oilQ.price.toFixed(2)),
    crudeOilChangePct: Number((oilQ.changePct || 0).toFixed(2)),
    crudeOilInr: Math.round(oilQ.price * usdInr)
  };

  const currencies = [
    { pair: "USD / INR", label: "মার্কিন ডলার", rate: usdInr, unit: "₹" },
    { pair: "EUR / INR", label: "ইউরো", rate: eurInr, unit: "₹" },
    { pair: "GBP / INR", label: "ব্রিটিশ পাউন্ড", rate: gbpInr, unit: "₹" },
    { pair: "AED / INR", label: "দিরহাম", rate: aedInr, unit: "₹" },
    { pair: "100 JPY / INR", label: "জাপানি ইয়েন", rate: jpy100Inr, unit: "₹" },
    { pair: "INR / BDT", label: "বাংলাদেশি টাকা", rate: inrBdt, unit: "৳" }
  ];

  const cryptoNames = {
    BTCUSDT: { sym: "BTC", name: "Bitcoin" },
    ETHUSDT: { sym: "ETH", name: "Ethereum" },
    SOLUSDT: { sym: "SOL", name: "Solana" },
    BNBUSDT: { sym: "BNB", name: "BNB" },
    XRPUSDT: { sym: "XRP", name: "XRP" }
  };

  const cryptoList = Array.isArray(binanceRes)
    ? binanceRes.map((c) => {
        const meta = cryptoNames[c.symbol] || { sym: c.symbol.replace("USDT", ""), name: c.symbol };
        const price = Number(c.lastPrice);
        const hi = Number(c.highPrice);
        const lo = Number(c.lowPrice);
        const chg = Number(c.priceChangePercent);
        const volM = Math.round(Number(c.quoteVolume) / 1e6);
        const range = Math.max(hi - lo, price * 0.02);
        const support = Number((price - range * 0.55).toFixed(price < 5 ? 4 : 2));
        const resistance = Number((price + range * 0.55).toFixed(price < 5 ? 4 : 2));
        const longLiq10x = Number((price * 0.905).toFixed(price < 5 ? 4 : 2));
        const shortLiq10x = Number((price * 1.095).toFixed(price < 5 ? 4 : 2));
        return {
          symbol: meta.sym,
          name: meta.name,
          exchange: "Binance Spot/Perp",
          priceUsd: Number(price.toFixed(price < 5 ? 4 : 2)),
          priceInr: Math.round(price * usdInr),
          changePct: Number(chg.toFixed(2)),
          highUsd: Number(hi.toFixed(price < 5 ? 4 : 2)),
          lowUsd: Number(lo.toFixed(price < 5 ? 4 : 2)),
          volumeMUsd: volM,
          support,
          resistance,
          longLiq10x,
          shortLiq10x,
          liqBias: chg >= 1.5 ? "শর্ট লিকুইডেশন সক্রিয়" : chg <= -1.5 ? "লং লিকুইডেশন ঝুঁকি" : "ভারসাম্যপূর্ণ স্তর"
        };
      })
    : [];

  return {
    updatedAt: now.toISOString(),
    usdInr,
    equifax,
    stocks,
    currencies,
    bullion,
    crypto: cryptoList
  };
}

async function fetchWeather(now) {
  const fallback = {
    city: "কলকাতা",
    tempC: 24,
    minC: 19,
    maxC: 28,
    humidity: 72,
    label: "পরিষ্কার আকাশ",
    updatedAt: now.toISOString()
  };
  try {
    const w = await fetchJson(
      "https://api.open-meteo.com/v1/forecast?latitude=22.5726&longitude=88.3639&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata",
      6000
    );
    if (w?.current) {
      return {
        city: "কলকাতা",
        tempC: Math.round(w.current.temperature_2m),
        minC: w.daily?.temperature_2m_min?.[0] != null ? Math.round(w.daily.temperature_2m_min[0]) : 19,
        maxC: w.daily?.temperature_2m_max?.[0] != null ? Math.round(w.daily.temperature_2m_max[0]) : 28,
        humidity: Math.round(w.current.relative_humidity_2m),
        label: weatherLabel(w.current.weather_code),
        updatedAt: now.toISOString()
      };
    }
  } catch {}
  return fallback;
}

async function aggregateAll(adminCfg = null) {
  const now = new Date();
  const nowMs = now.getTime();
  const [{ items: rssItems, seen, sourceStats }, weather, markets] = await Promise.all([
    fetchRssNews(nowMs, adminCfg),
    fetchWeather(now),
    fetchMarkets(now)
  ]);

  const editorials = buildEditorials(now).filter((ed) => {
    const norm = ed.title.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
    return seen.add(norm);
  });

  const allItems = [...rssItems, ...editorials].sort((a, b) => Number(b.ts) - Number(a.ts));
  return {
    generatedAt: now.toISOString(),
    generatedAtMs: nowMs,
    nextUpdateMs: nowMs + 3600000,
    editionHour: now.getHours(),
    weather,
    markets,
    sourceStats,
    totalCount: allItems.length,
    items: allItems
  };
}

module.exports = {
  aggregateAll,
  fetchMarkets,
  fetchWeather,
  DEFAULT_PORTAL_FEEDS,
  DEFAULT_SEARCH_QUERIES
};
