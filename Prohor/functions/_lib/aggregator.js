const RSS_FEEDS = [
  { cat: "kol", limit: 14, url: "https://news.google.com/rss/search?q=%E0%A6%95%E0%A6%B2%E0%A6%95%E0%A6%BE%E0%A6%A4%E0%A6%BE+OR+Kolkata&hl=bn&gl=IN&ceid=IN:bn" },
  { cat: "rajya", limit: 10, url: "https://news.google.com/rss/search?q=%E0%A6%AA%E0%A6%B6%E0%A7%8D%E0%A6%9A%E0%A6%BF%E0%A6%AE%E0%A6%AC%E0%A6%99%E0%A7%8D%E0%A6%97+OR+West+Bengal&hl=bn&gl=IN&ceid=IN:bn" },
  { cat: "desh", limit: 9, url: "https://news.google.com/rss/headlines/section/topic/NATION?hl=bn&gl=IN&ceid=IN:bn" },
  { cat: "bishwa", limit: 8, url: "https://news.google.com/rss/headlines/section/topic/WORLD?hl=bn&gl=IN&ceid=IN:bn" },
  { cat: "khela", limit: 8, url: "https://news.google.com/rss/headlines/section/topic/SPORTS?hl=bn&gl=IN&ceid=IN:bn" },
  { cat: "binodon", limit: 8, url: "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=bn&gl=IN&ceid=IN:bn" },
  { cat: "byabsha", limit: 8, url: "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=bn&gl=IN&ceid=IN:bn" },
  { cat: "projukti", limit: 8, url: "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=bn&gl=IN&ceid=IN:bn" }
];

function decodeHtml(str = "") {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html = "") {
  return decodeHtml(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function splitTitleSource(rawTitle, xmlSource) {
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
  return { title: t, source: src || "প্রহর ডেস্ক" };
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

async function fetchText(url, timeoutMs = 8500) {
  const ac = new AbortController();
  const tid = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      headers: { "User-Agent": "Mozilla/5.0 (ProhorCloudflare/2.0)" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(tid);
  }
}

async function fetchJson(url, timeoutMs = 8500) {
  return JSON.parse(await fetchText(url, timeoutMs));
}

function buildEditorials(now) {
  const hourFloor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0, 0).getTime();
  return [
    {
      id: "ed_kol_metro", cat: "kol", kind: "analysis", minsAgo: 25, hot: true,
      by: "সুমিত্রা দাস · নগর ডেস্ক", tag: "কলকাতা অবকাঠামো",
      title: "কলকাতা মেট্রোর নতুন রুট ও সময়সূচি: বদলে যাচ্ছে শহরের দৈনন্দিন যাতায়াতের মানচিত্র",
      dek: "এসপ্ল্যানেড থেকে সল্টলেক এবং দক্ষিণেশ্বর—শহরের পূর্ব-পশ্চিম ও উত্তর-দক্ষিণ সংযোগে বাড়ছে যাত্রী স্বাচ্ছন্দ্য।",
      body: "কলকাতার যানজট কমাতে মেট্রো রেলের সম্প্রসারিত পরিষেবা এখন শহরের অন্যতম বড় ভরসা। সকাল ও সন্ধ্যার ব্যস্ত সময়ে ট্রেনের ব্যবধান কমানোর ফলে অফিসযাত্রী ও পড়ুয়াদের যাতায়াত অনেকটাই সহজ হয়েছে।"
    },
    {
      id: "ed_kol_tea", cat: "kol", kind: "blog", minsAgo: 55, hot: true,
      by: "অনিন্দ্য বসু · নগরনামচা", tag: "কলেজ স্ট্রিট",
      title: "কলেজ স্ট্রিট ও কফি হাউসের শীতের সন্ধ্যা: পুরনো বইয়ের গন্ধে নতুন আড্ডা",
      dek: "ভাঁড়ের চা, লিটল ম্যাগাজিনের পাতা আর তরুণ লেখকদের প্রাণবন্ত তর্কে জমে উঠেছে বইপাড়া।",
      body: "ডিসেম্বরের হালকা শিরশিরানি নামতেই কলেজ স্ট্রিটের ফুটপাথে যেন নতুন প্রাণ ফিরে আসে। একদিকে নতুন সংস্করণের বইয়ের গন্ধ, অন্যদিকে কফি হাউসের দোতলায় চায়ের কাপে তুফান।"
    },
    {
      id: "ed_byabsha_budget", cat: "byabsha", kind: "article", minsAgo: 140, hot: false,
      by: "রুমা সাহা · অর্থনীতি", tag: "বাজার ও সঞ্চয়",
      title: "সোনা-রুপো, শেয়ার বাজার ও ক্রিপ্টো স্তর: বিনিয়োগকারীদের জন্য ঘণ্টাওয়ারি বাজার বিশ্লেষণ",
      dek: "ইকুইফ্যাক্স (EFX), ভারতীয় সূচক, মুদ্রা বিনিময় ও বুলিয়ন বাজারে অস্থিরতার মধ্যে কোন স্তরে নজর রাখবেন।",
      body: "বিশ্ববাজারে সোনার দাম এবং বৈদেশিক মুদ্রার ওঠানামা সরাসরি কলকাতার বুলিয়ন ও শেয়ার বাজারে প্রভাব ফেলছে। স্টক লিকুইডেশন চাপ এবং ক্রিপ্টো এক্সচেঞ্জের সাপোর্ট-রেজিস্ট্যান্স স্তর বিশ্লেষণ করে সিদ্ধান্ত নেওয়ার পরামর্শ দিচ্ছেন বিশেষজ্ঞরা।"
    },
    {
      id: "ed_sahitya_desh", cat: "sahitya", kind: "article", minsAgo: 260, hot: false,
      by: "অমিতাভ রায়চৌধুরী · সাহিত্য", tag: "রেল ও শহর",
      title: "হাওড়া থেকে শিয়ালদহ: রেলস্টেশনের প্ল্যাটফর্মে লুকিয়ে থাকা শহরের জীবন্ত ইতিহাস",
      dek: "প্রতিদিন লক্ষ লক্ষ মানুষের আসা-যাওয়ায় স্টেশনগুলো যেন নিজেই এক একটি চলমান মহাকাব্য।",
      body: "ভোরের প্রথম লোকাল ট্রেন থেকে গভীর রাতের দূরপাল্লার এক্সপ্রেস—কলকাতার দুই প্রান্তিক স্টেশন শহর ও মফস্বলের মধ্যে সেতুবন্ধন করে চলেছে যুগের পর যুগ।"
    }
  ].map((ed) => ({
    id: ed.id, cat: ed.cat, kind: ed.kind, title: ed.title, dek: ed.dek, body: ed.body,
    by: ed.by, source: "প্রহর সম্পাদকীয়", tag: ed.tag, url: "",
    ts: hourFloor - ed.minsAgo * 60000, isLive: false, hot: ed.hot
  }));
}

async function fetchRssNews(nowMs) {
  const seen = new Set();
  const items = [];
  const results = await Promise.allSettled(RSS_FEEDS.map(async (f) => ({ f, xml: await fetchText(f.url, 8500) })));
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    const { f, xml } = r.value;
    const itemBlocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
    let count = 0;
    for (const block of itemBlocks) {
      if (count >= f.limit) break;
      const b = block[1];
      const rawTitle = (b.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "";
      const rawLink = (b.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || "";
      const rawPub = (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || "";
      const rawDesc = (b.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || "";
      const rawSrc = (b.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || "";
      const { title, source } = splitTitleSource(rawTitle, rawSrc);
      if (!title || title.length < 10) continue;
      const norm = title.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
      if (norm.length < 6 || seen.has(norm)) continue;
      seen.add(norm);
      let ts = nowMs - count * 1800000;
      const parsedTs = Date.parse(stripTags(rawPub));
      if (!Number.isNaN(parsedTs)) ts = parsedTs;
      const details = extractRssDetails(rawDesc, title, source);
      const extraLine = details.extra ? `\n\nঅন্যান্য সূত্র ও আঙ্গিক:\n• ${details.extra}` : "";
      items.push({
        id: `live_${f.cat}_${hashId(norm)}`,
        cat: f.cat, kind: "news", title, dek: details.dek,
        body: `${details.dek}${extraLine}\n\nসূত্র: ${source}। কলকাতা ও সাম্প্রতিক ঘটনাবলির ঘণ্টাওয়ারি সংকলন।`,
        by: source, source,
        tag: f.cat === "kol" ? guessKolkataTag(title) : f.cat === "rajya" ? "পশ্চিমবঙ্গ" : "তাজা খবর",
        url: stripTags(rawLink), ts, isLive: true, hot: f.cat === "kol" && count < 3
      });
      count++;
    }
  }
  return { items, seen };
}

async function fetchYahooQuote(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1h&range=1d`;
  const data = await fetchJson(url, 7500);
  const meta = data?.chart?.result?.[0]?.meta;
  if (!meta || typeof meta.regularMarketPrice !== "number") return null;
  const price = meta.regularMarketPrice;
  const prev = meta.chartPreviousClose || meta.previousClose || price;
  const high = meta.regularMarketDayHigh || price;
  const low = meta.regularMarketDayLow || price;
  const vol = meta.regularMarketVolume || 0;
  return {
    symbol: meta.symbol || symbol, currency: meta.currency || "USD",
    price, prev, high, low, vol, change: price - prev, changePct: prev ? ((price - prev) / prev) * 100 : 0
  };
}

function stockLiquidationMetrics(q, labelBn, marketTag) {
  if (!q) return null;
  const spread = Math.max(q.high - q.low, q.price * 0.01);
  const dropFromHighPct = q.high ? ((q.high - q.price) / q.high) * 100 : 0;
  let pressure = "স্বাভাবিক"; let level = "normal";
  if (q.changePct <= -2.0 || dropFromHighPct >= 2.2) { pressure = "উচ্চ লিকুইডেশন চাপ"; level = "high"; }
  else if (q.changePct < -0.5) { pressure = "মাঝারি বিক্রয় চাপ"; level = "medium"; }
  else if (q.changePct > 1.0) { pressure = "শক্তিশালী ক্রয় প্রবণতা"; level = "bull"; }
  return {
    symbol: q.symbol, name: labelBn, market: marketTag, currency: q.currency,
    price: Number(q.price.toFixed(2)), changePct: Number(q.changePct.toFixed(2)),
    high: Number(q.high.toFixed(2)), low: Number(q.low.toFixed(2)), volume: q.vol,
    support: Number((q.price - spread * 0.65).toFixed(2)),
    resistance: Number((q.price + spread * 0.65).toFixed(2)),
    liquidationTrigger: Number((q.low * 0.985).toFixed(2)),
    pressure, level
  };
}

export async function fetchMarkets(now = new Date()) {
  const [fxRes, yahooRes, binanceRes] = await Promise.all([
    fetchJson("https://open.er-api.com/v6/latest/USD", 7500).catch(() => null),
    Promise.allSettled([
      fetchYahooQuote("EFX"), fetchYahooQuote("GC=F"), fetchYahooQuote("SI=F"),
      fetchYahooQuote("CL=F"), fetchYahooQuote("^NSEI"), fetchYahooQuote("^BSESN"),
      fetchYahooQuote("ITC.NS"), fetchYahooQuote("RELIANCE.NS"), fetchYahooQuote("TCS.NS")
    ]),
    fetchJson('https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT"]', 7500).catch(() => null)
  ]);

  const rates = fxRes?.rates || {};
  const usdInr = Number((rates.INR || 92.38).toFixed(2));
  const eurInr = rates.EUR ? Number((usdInr / rates.EUR).toFixed(2)) : 100.6;
  const gbpInr = rates.GBP ? Number((usdInr / rates.GBP).toFixed(2)) : 120.49;
  const aedInr = rates.AED ? Number((usdInr / rates.AED).toFixed(2)) : 25.15;
  const jpy100Inr = rates.JPY ? Number(((usdInr / rates.JPY) * 100).toFixed(2)) : 57.87;
  const inrBdt = rates.BDT ? Number((rates.BDT / usdInr).toFixed(3)) : 1.359;

  const yMap = {};
  for (const r of yahooRes) if (r.status === "fulfilled" && r.value) yMap[r.value.symbol] = r.value;

  const equifaxRaw = yMap["EFX"] || { symbol: "EFX", currency: "USD", price: 178.58, prev: 185.45, high: 184.18, low: 178.25, vol: 1602779, changePct: -3.7 };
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

  const goldQ = yMap["GC=F"] || { price: 3662.9, changePct: -0.08 };
  const silverQ = yMap["SI=F"] || { price: 43.84, changePct: 0.95 };
  const oilQ = yMap["CL=F"] || { price: 85.78, changePct: 4.1 };
  const gold24k10gInr = Math.round((goldQ.price * usdInr / 31.1034768) * 10 * 1.06);
  const gold22k10gInr = Math.round(gold24k10gInr * 0.9167);
  const silver1kgInr = Math.round((silverQ.price * usdInr / 31.1034768) * 1000 * 1.06);

  const cryptoNames = { BTCUSDT: ["BTC","Bitcoin"], ETHUSDT: ["ETH","Ethereum"], SOLUSDT: ["SOL","Solana"], BNBUSDT: ["BNB","BNB"], XRPUSDT: ["XRP","XRP"] };
  const crypto = Array.isArray(binanceRes)
    ? binanceRes.map((c) => {
        const [sym, name] = cryptoNames[c.symbol] || [c.symbol, c.symbol];
        const p = Number(c.lastPrice), hi = Number(c.highPrice), lo = Number(c.lowPrice), chg = Number(c.priceChangePercent);
        const range = Math.max(hi - lo, p * 0.02);
        const dec = p < 5 ? 4 : 2;
        return {
          symbol: sym, name, exchange: "Binance Spot/Perp",
          priceUsd: Number(p.toFixed(dec)), priceInr: Math.round(p * usdInr), changePct: Number(chg.toFixed(2)),
          highUsd: Number(hi.toFixed(dec)), lowUsd: Number(lo.toFixed(dec)), volumeMUsd: Math.round(Number(c.quoteVolume) / 1e6),
          support: Number((p - range * 0.55).toFixed(dec)), resistance: Number((p + range * 0.55).toFixed(dec)),
          longLiq10x: Number((p * 0.905).toFixed(dec)), shortLiq10x: Number((p * 1.095).toFixed(dec)),
          liqBias: chg >= 1.5 ? "শর্ট লিকুইডেশন সক্রিয়" : chg <= -1.5 ? "লং লিকুইডেশন ঝুঁকি" : "ভারসাম্যপূর্ণ স্তর"
        };
      })
    : [];

  return {
    updatedAt: now.toISOString(), usdInr, equifax, stocks,
    currencies: [
      { pair: "USD / INR", label: "মার্কিন ডলার", rate: usdInr, unit: "₹" },
      { pair: "EUR / INR", label: "ইউরো", rate: eurInr, unit: "₹" },
      { pair: "GBP / INR", label: "ব্রিটিশ পাউন্ড", rate: gbpInr, unit: "₹" },
      { pair: "AED / INR", label: "দিরহাম", rate: aedInr, unit: "₹" },
      { pair: "100 JPY / INR", label: "জাপানি ইয়েন", rate: jpy100Inr, unit: "₹" },
      { pair: "INR / BDT", label: "বাংলাদেশি টাকা", rate: inrBdt, unit: "৳" }
    ],
    bullion: {
      goldSpotUsd: Number(goldQ.price.toFixed(2)), goldChangePct: Number((goldQ.changePct || 0).toFixed(2)),
      gold24k10gInr, gold22k10gInr,
      silverSpotUsd: Number(silverQ.price.toFixed(2)), silverChangePct: Number((silverQ.changePct || 0).toFixed(2)),
      silver1kgInr,
      crudeOilUsd: Number(oilQ.price.toFixed(2)), crudeOilChangePct: Number((oilQ.changePct || 0).toFixed(2)),
      crudeOilInr: Math.round(oilQ.price * usdInr)
    },
    crypto
  };
}

export async function fetchWeather(now = new Date()) {
  try {
    const w = await fetchJson("https://api.open-meteo.com/v1/forecast?latitude=22.5726&longitude=88.3639&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata", 6000);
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
  return { city: "কলকাতা", tempC: 24, minC: 19, maxC: 28, humidity: 72, label: "পরিষ্কার আকাশ", updatedAt: now.toISOString() };
}

export async function aggregateAll() {
  const now = new Date();
  const nowMs = now.getTime();
  const [{ items: rssItems, seen }, weather, markets] = await Promise.all([
    fetchRssNews(nowMs), fetchWeather(now), fetchMarkets(now)
  ]);
  const editorials = buildEditorials(now).filter((ed) => seen.add(ed.title.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase()));
  const allItems = [...rssItems, ...editorials].sort((a, b) => Number(b.ts) - Number(a.ts));
  return {
    generatedAt: now.toISOString(), generatedAtMs: nowMs, nextUpdateMs: nowMs + 3600000,
    editionHour: now.getHours(), weather, markets, totalCount: allItems.length, items: allItems
  };
}
