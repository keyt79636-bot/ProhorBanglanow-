(() => {
  "use strict";

  const CATS = [
    ["kol", "কলকাতা", "#1d4ed8"],
    ["rajya", "রাজ্য", "#0f766e"],
    ["desh", "দেশ", "#b45309"],
    ["bishwa", "বিশ্ব", "#4338ca"],
    ["khela", "খেলা", "#15803d"],
    ["binodon", "বিনোদন", "#be185d"],
    ["byabsha", "ব্যবসা", "#0e7490"],
    ["projukti", "প্রযুক্তি", "#6d28d9"],
    ["sahitya", "সাহিত্য ও সংস্কৃতি", "#9a3412"]
  ];

  const KINDS = [
    ["all", "সব"],
    ["news", "খবর"],
    ["blog", "ব্লগ"],
    ["article", "প্রবন্ধ"],
    ["analysis", "বিশ্লেষণ"]
  ];

  const KN = { news: "খবর", blog: "ব্লগ", article: "প্রবন্ধ", analysis: "বিশ্লেষণ" };

  const PAL = {
    indigo: {
      n: "নেভি ও সোনালি",
      v: { "--paper": "#e2dfd2", "--card": "#f2efe5", "--ink": "#0e1c36", "--mute": "#585c63", "--accent": "#0f2447", "--onacc": "#ffffff", "--brass": "#b8932a", "--rule": "#c8c3b2", "--live": "#c92a2a" }
    },
    green: {
      n: "বোতল সবুজ",
      v: { "--paper": "#eaece6", "--card": "#f6f8f3", "--ink": "#12261c", "--mute": "#55695c", "--accent": "#155e45", "--onacc": "#ffffff", "--brass": "#a8741a", "--rule": "#c6d6cb", "--live": "#b91c1c" }
    },
    wine: {
      n: "গাঢ় লাল",
      v: { "--paper": "#efe9e8", "--card": "#faf6f5", "--ink": "#241316", "--mute": "#6e5a5e", "--accent": "#8c1d2c", "--onacc": "#ffffff", "--brass": "#b8892b", "--rule": "#dccaca", "--live": "#b91c1c" }
    },
    slate: {
      n: "ইস্পাত ও তামা",
      v: { "--paper": "#e7eaee", "--card": "#f5f7f9", "--ink": "#1c2229", "--mute": "#5f6a75", "--accent": "#35495e", "--onacc": "#ffffff", "--brass": "#c47a1c", "--rule": "#cfd5db", "--live": "#dc2626" }
    },
    night: {
      n: "মধ্যরাত",
      dark: 1,
      v: { "--paper": "#0f1422", "--card": "#171e33", "--ink": "#e9ecf5", "--mute": "#98a2bf", "--accent": "#7aa2ff", "--onacc": "#0f1422", "--brass": "#e3b45c", "--rule": "#28314d", "--live": "#ff6b6b" }
    },
    sand: {
      n: "বালুঘড়ি",
      v: { "--paper": "#ede8de", "--card": "#f9f6ef", "--ink": "#26221c", "--mute": "#6c655a", "--accent": "#2b6f77", "--onacc": "#ffffff", "--brass": "#9a5b2e", "--rule": "#d9d3c8", "--live": "#c2410c" }
    }
  };

  const PRO = [
    ["ভোর", 6 * 60],
    ["দুপুর", 12 * 60 + 30],
    ["বিকেল", 17 * 60],
    ["রাত", 21 * 60 + 30]
  ];

  const KOL_TAGS = [
    { label: "#কলকাতা", cat: "kol", q: "" },
    { label: "#মেট্রো", cat: "all", q: "মেট্রো" },
    { label: "#আবহাওয়া", cat: "all", q: "তাপমাত্রা" },
    { label: "#পুরভোট", cat: "all", q: "পুরভোট" },
    { label: "#ইডেন", cat: "all", q: "ইডেন" },
    { label: "#বইপাড়া", cat: "all", q: "কলেজ স্ট্রিট" },
    { label: "#নন্দন", cat: "all", q: "নন্দন" },
    { label: "#বাংলাএআই", cat: "all", q: "এআই" }
  ];

  const DEF = { pal: "indigo", accent: null, fs: 1, view: "grid", grain: true, hourlyAuto: true };

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bn = (n) => Number(n).toLocaleString("bn-IN");
  const enNum = (n, d = 2) => Number(n).toLocaleString("en-IN", { maximumFractionDigits: d });
  const catObj = (k) => CATS.find((c) => c[0] === k) || ["kol", "কলকাতা", "#1d4ed8"];
  const catName = (k) => (k === "saved" ? "সংরক্ষিত" : catObj(k)[1]);
  const catColor = (k) => catObj(k)[2];
  const clk = (ts) => new Date(ts).toLocaleTimeString("bn-IN", { hour: "numeric", minute: "2-digit" });

  let headliners = Array.isArray(window.__PROHOR_HEADLINERS__) ? window.__PROHOR_HEADLINERS__ : [];

  let feedData = window.__PROHOR_LIVE_DATA__ || {
    generatedAtMs: Date.now(),
    nextUpdateMs: Date.now() + 3600000,
    weather: { city: "কলকাতা", tempC: 24, minC: 19, maxC: 28, humidity: 72, label: "পরিষ্কার আকাশ" },
    markets: null,
    items: []
  };

  let st = Object.assign(
    { cat: "all", kind: "all", q: "", now: new Date(), liveClock: true, limit: 18, openId: null, mtab: "all", hlIdx: 0, hlRev: false, hlPaused: false },
    DEF
  );

  let mine = [];
  let bookmarks = new Set();
  let likes = {};

  function loadStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem("prohor_v2_prefs") || "null");
      if (saved) Object.assign(st, saved);
      else if (window.matchMedia && window.matchMedia("(prefers-color-scheme:dark)").matches) st.pal = "night";
    } catch {}
    try {
      const p = JSON.parse(localStorage.getItem("prohor_v2_posts") || "[]");
      if (Array.isArray(p)) mine = p;
    } catch {}
    try {
      const b = JSON.parse(localStorage.getItem("prohor_v2_bookmarks") || "[]");
      if (Array.isArray(b)) bookmarks = new Set(b);
    } catch {}
    try {
      const l = JSON.parse(localStorage.getItem("prohor_v2_likes") || "{}");
      if (l && typeof l === "object") likes = l;
    } catch {}
  }

  function savePrefs() {
    try {
      localStorage.setItem("prohor_v2_prefs", JSON.stringify({ pal: st.pal, accent: st.accent, fs: st.fs, view: st.view, grain: st.grain, hourlyAuto: st.hourlyAuto }));
    } catch {}
  }

  function saveUserLists() {
    try {
      localStorage.setItem("prohor_v2_posts", JSON.stringify(mine));
      localStorage.setItem("prohor_v2_bookmarks", JSON.stringify([...bookmarks]));
      localStorage.setItem("prohor_v2_likes", JSON.stringify(likes));
    } catch {}
  }

  function showToast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => { t.hidden = true; }, 2800);
  }

  function prohorOf(h) { return h < 5 ? 3 : h < 11 ? 0 : h < 16 ? 1 : h < 20 ? 2 : 3; }

  function rel(ts) {
    const m = Math.round((st.now.getTime() - ts) / 60000);
    if (m < 1) return "এইমাত্র";
    if (m < 60) return bn(m) + " মিনিট আগে";
    const h = Math.floor(m / 60);
    if (h < 24) return bn(h) + " ঘণ্টা আগে";
    const dd = Math.floor(h / 24);
    return dd === 1 ? "গতকাল" : bn(dd) + " দিন আগে";
  }

  function readTime(s) {
    const words = ((s.title || "") + " " + (s.dek || "") + " " + (s.body || "")).trim().split(/\s+/).length;
    return bn(Math.max(1, Math.round(words / 85))) + " মিনিট পাঠ";
  }

  function allItems() {
    const nowMs = st.now.getTime();
    const combined = [...mine, ...headliners, ...(feedData.items || [])];
    const seen = new Set();
    const out = [];
    for (const it of combined) {
      if (!it || !it.id || seen.has(it.id)) continue;
      seen.add(it.id);
      if (it.isHeadliner || Number(it.ts) <= nowMs + 60000) out.push(it);
    }
    return out.sort((a, b) => Number(b.ts) - Number(a.ts));
  }

  function applyTheme() {
    const p = PAL[st.pal] || PAL.indigo;
    const r = document.documentElement;
    Object.entries(p.v).forEach(([k, v]) => r.style.setProperty(k, v));
    if (p.dark) r.setAttribute("data-dark", "");
    else r.removeAttribute("data-dark");

    if (st.accent) {
      r.style.setProperty("--accent", st.accent);
      const n = parseInt(st.accent.slice(1), 16);
      const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
      r.style.setProperty("--onacc", lum > 150 ? "#101010" : "#ffffff");
    }

    r.style.setProperty("--fs", st.fs);
    document.body.classList.toggle("list", st.view === "list");
    document.body.classList.toggle("matte-grain", !!st.grain);

    $("#ac").value = st.accent || p.v["--accent"];
    $("#fs").value = st.fs;
    $("#fsVal").textContent = bn(Math.round(st.fs * 100)) + "%";
    $("#tgGrain").checked = !!st.grain;
    $("#tgHourly").checked = !!st.hourlyAuto;

    document.querySelectorAll("#sw button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === st.pal)));
    document.querySelectorAll("#vw button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === st.view)));
  }

  function chgSpan(pct) {
    const n = Number(pct || 0);
    const cls = n >= 0 ? "chg-up" : "chg-down";
    const arrow = n >= 0 ? "▲" : "▼";
    return `<span class="${cls}">${arrow} ${Math.abs(n).toFixed(2)}%</span>`;
  }

  function renderMarkets() {
    const m = feedData.markets;
    const ribbon = $("#mktRibbon");
    const grid = $("#mktGrid");
    if (!m) {
      ribbon.innerHTML = `<span class="mr-chip">বাজার ডেটা লোড হচ্ছে...</span>`;
      grid.innerHTML = "";
      return;
    }

    const efx = m.equifax || {};
    const bul = m.bullion || {};
    const btc = (m.crypto || []).find((c) => c.symbol === "BTC");
    const eth = (m.crypto || []).find((c) => c.symbol === "ETH");
    const nifty = (m.stocks || []).find((s) => s.symbol === "^NSEI");

    ribbon.innerHTML = `
      <span class="mr-chip"><b>Equifax (EFX):</b> $${enNum(efx.price || 0)} ${chgSpan(efx.changePct)}</span>
      ${nifty ? `<span class="mr-chip"><b>NIFTY 50:</b> ${enNum(nifty.price, 2)} ${chgSpan(nifty.changePct)}</span>` : ""}
      <span class="mr-chip"><b>সোনা ২৪K (১০g):</b> ₹${enNum(bul.gold24k10gInr || 0, 0)} ($${enNum(bul.goldSpotUsd || 0)}/oz) ${chgSpan(bul.goldChangePct)}</span>
      <span class="mr-chip"><b>রুপো (১kg):</b> ₹${enNum(bul.silver1kgInr || 0, 0)} ($${enNum(bul.silverSpotUsd || 0)}/oz) ${chgSpan(bul.silverChangePct)}</span>
      <span class="mr-chip"><b>USD/INR:</b> ₹${enNum(m.usdInr || 84.5)}</span>
      ${btc ? `<span class="mr-chip"><b>BTC:</b> $${enNum(btc.priceUsd, 0)} ${chgSpan(btc.changePct)}</span>` : ""}
      ${eth ? `<span class="mr-chip"><b>ETH:</b> $${enNum(eth.priceUsd, 0)} ${chgSpan(eth.changePct)}</span>` : ""}
    `;

    $("#mktUpdatedTxt").textContent = `লাইভ বাজার আপডেট: ${clk(Date.parse(m.updatedAt || Date.now()))} · ১ USD = ₹${enNum(m.usdInr || 84.5)}`;

    const tab = st.mtab;
    const spanStocks = tab === "stocks" ? "span-12" : "span-7";
    const spanBullion = tab === "bullion" ? "span-12" : "span-5";
    const spanCrypto = "span-12";

    const stockRows = (m.stocks || [])
      .map((s) => {
        const cur = s.currency === "INR" ? "₹" : "$";
        const volTxt = s.volume ? (s.volume >= 1e6 ? (s.volume / 1e6).toFixed(2) + "M" : Math.round(s.volume / 1e3) + "K") : "—";
        const liqCls = `liq-${s.level || "normal"}`;
        return `
          <tr>
            <td><strong>${esc(s.name)}</strong><div class="meta" style="font-size:11.5px">${esc(s.symbol)} · ${esc(s.market)}</div></td>
            <td><strong>${cur}${enNum(s.price)}</strong><div>${chgSpan(s.changePct)}</div></td>
            <td>${cur}${enNum(s.support)} / ${cur}${enNum(s.resistance)}</td>
            <td><strong style="color:var(--down)">${cur}${enNum(s.liquidationTrigger)}</strong><div class="meta" style="font-size:11px">ভলিউম: ${volTxt}</div></td>
            <td><span class="liq-pill ${liqCls}">${esc(s.pressure)}</span></td>
          </tr>`;
      })
      .join("");

    const stocksCard = `
      <article class="mkt-card ${spanStocks}">
        <div class="mkt-card-head">
          <h3>Equifax (EFX) ও স্টক লিকুইডেশন প্রেশার</h3>
          <span class="tag-pill">স্টক ও ইনডেক্স</span>
        </div>
        <div class="efx-hero">
          <div>
            <div class="efx-sub">EQUIFAX INC. (NYSE: EFX)</div>
            <div class="efx-price">$${enNum(efx.price || 0)} <span style="font-size:15px">(${chgSpan(efx.changePct)})</span></div>
            <div class="efx-sub">ভারতীয় মূল্যে: ₹${enNum(efx.priceInr || 0, 0)} · দিনের রেঞ্জ: $${enNum(efx.low || 0)} – $${enNum(efx.high || 0)}</div>
          </div>
          <div class="efx-pills">
            <span class="efx-pill">সাপোর্ট: $${enNum(efx.support || 0)}</span>
            <span class="efx-pill">রেজিস্ট্যান্স: $${enNum(efx.resistance || 0)}</span>
            <span class="efx-pill">লিকুইডেশন জোন: $${enNum(efx.liquidationTrigger || 0)}</span>
            <span class="efx-pill">${esc(efx.pressure || "স্বাভাবিক")}</span>
          </div>
        </div>
        <div style="overflow-x:auto">
          <table class="mkt-table">
            <thead>
              <tr><th>শেয়ার / সূচক</th><th>দাম ও পরিবর্তন</th><th>সাপোর্ট / রেজিস্ট্যান্স</th><th>স্টপ-লস / লিকুইডেশন</th><th>লিকুইডেশন অবস্থা</th></tr>
            </thead>
            <tbody>${stockRows}</tbody>
          </table>
        </div>
      </article>
    `;

    const fxHtml = (m.currencies || [])
      .map((c) => `<div class="fx-tile"><div><strong>${esc(c.pair)}</strong><div class="meta" style="font-size:11px">${esc(c.label)}</div></div><b>${esc(c.unit)}${enNum(c.rate, c.rate < 5 ? 3 : 2)}</b></div>`)
      .join("");

    const bullionCard = `
      <article class="mkt-card brass-top ${spanBullion}">
        <div class="mkt-card-head">
          <h3>সোনা, রুপো, তেল ও মুদ্রা বিনিময়</h3>
          <span class="tag-pill">বুলিয়ন ও ফরেক্স</span>
        </div>
        <div class="bullion-grid">
          <div class="bull-tile">
            <small>সোনা ২৪K (১০ গ্রাম)</small>
            <b>₹${enNum(bul.gold24k10gInr || 0, 0)}</b>
            <span>২২K: ₹${enNum(bul.gold22k10gInr || 0, 0)}</span>
            <div>$${enNum(bul.goldSpotUsd || 0)}/oz ${chgSpan(bul.goldChangePct)}</div>
          </div>
          <div class="bull-tile">
            <small>রুপো (১ কেজি)</small>
            <b>₹${enNum(bul.silver1kgInr || 0, 0)}</b>
            <span>স্পট: $${enNum(bul.silverSpotUsd || 0)}/oz</span>
            <div>${chgSpan(bul.silverChangePct)}</div>
          </div>
          <div class="bull-tile">
            <small>ক্রুড অয়েল (WTI)</small>
            <b>$${enNum(bul.crudeOilUsd || 0)}/bbl</b>
            <span>≈ ₹${enNum(bul.crudeOilInr || 0, 0)}</span>
            <div>${chgSpan(bul.crudeOilChangePct)}</div>
          </div>
        </div>
        <div class="kol-tags-label" style="margin-top:6px">মুদ্রা বিনিময় হার (কলকাতা / ভারত)</div>
        <div class="fx-grid">${fxHtml}</div>
      </article>
    `;

    const cryptoHtml = (m.crypto || [])
      .map((c) => {
        const dec = c.priceUsd < 5 ? 4 : 2;
        return `
          <div class="cr-card">
            <div class="cr-top">
              <div><b>${esc(c.symbol)}</b> <span class="meta">${esc(c.name)}</span></div>
              ${chgSpan(c.changePct)}
            </div>
            <div class="cr-price">$${enNum(c.priceUsd, dec)} <span class="meta" style="font-size:12.5px">(₹${enNum(c.priceInr, 0)})</span></div>
            <div class="meta" style="font-size:11.5px">${esc(c.exchange)} · ভলিউম: $${enNum(c.volumeMUsd, 0)}M</div>
            <div class="cr-levels">
              <div><span>সাপোর্ট:</span><strong>$${enNum(c.support, dec)}</strong></div>
              <div><span>রেজিস্ট্যান্স:</span><strong>$${enNum(c.resistance, dec)}</strong></div>
              <div><span>লং লিক:</span><strong style="color:var(--down)">$${enNum(c.longLiq10x, dec)}</strong></div>
              <div><span>শর্ট লিক:</span><strong style="color:var(--up)">$${enNum(c.shortLiq10x, dec)}</strong></div>
            </div>
            <span class="liq-pill ${c.changePct >= 1.5 ? "liq-bull" : c.changePct <= -1.5 ? "liq-high" : "liq-normal"}" style="align-self:flex-start">${esc(c.liqBias)}</span>
          </div>`;
      })
      .join("");

    const cryptoCard = `
      <article class="mkt-card ${spanCrypto}">
        <div class="mkt-card-head">
          <h3>ক্রিপ্টো এক্সচেঞ্জ দর ও লিকুইডেশন স্তর (Support · Resistance · 10x Liq Levels)</h3>
          <span class="tag-pill">Binance লাইভ স্তর</span>
        </div>
        <div class="crypto-cards">${cryptoHtml}</div>
      </article>
    `;

    let html = "";
    if (tab === "all") html = stocksCard + bullionCard + cryptoCard;
    else if (tab === "stocks") html = stocksCard;
    else if (tab === "bullion") html = bullionCard;
    else html = cryptoCard;

    grid.innerHTML = html;
    document.querySelectorAll("#mktTabs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mtab === tab)));
  }

  function renderTicker(base) {
    const kol = base.filter((s) => s.cat === "kol").slice(0, 5);
    const others = base.filter((s) => s.cat !== "kol").slice(0, 6);
    const picks = [...kol, ...others].slice(0, 10);
    if (!picks.length) {
      $("#tickerTrack").innerHTML = `<span class="ticker-item">এই প্রহরের সংস্করণের জন্য কোনো শিরোনাম নেই।</span>`;
      return;
    }
    const html = picks
      .map((s) => `<button type="button" class="ticker-item" data-id="${esc(s.id)}"><strong>[${esc(catName(s.cat))}]</strong> ${esc(s.title)} <span class="ticker-sep">✦</span></button>`)
      .join("");
    $("#tickerTrack").innerHTML = html + html;
  }

  function renderWeatherAndPulse(base) {
    const w = feedData.weather || { city: "কলকাতা", tempC: 24, minC: 19, maxC: 28, humidity: 72, label: "পরিষ্কার আকাশ" };
    $("#wxTemp").textContent = `${bn(w.tempC)}°সে`;
    $("#wxDesc").textContent = `${w.city} · ${w.label}`;
    const kolCount = base.filter((s) => s.cat === "kol").length;
    $("#kolMetrics").innerHTML = `
      <div class="kol-metric"><small>তাপমাত্রা (কলকাতা)</small><b>${bn(w.tempC)}°সে (${bn(w.minC)}°–${bn(w.maxC)}°)</b></div>
      <div class="kol-metric"><small>আবহাওয়া ও আর্দ্রতা</small><b>${esc(w.label)} · ${bn(w.humidity)}%</b></div>
      <div class="kol-metric"><small>কলকাতা মেট্রো</small><b>ব্লু ও গ্রিন সচল</b></div>
      <div class="kol-metric"><small>কলকাতা খবর</small><b>${bn(kolCount)}টি সক্রিয়</b></div>
    `;
    $("#kolTags").innerHTML = KOL_TAGS.map((t) => `<button type="button" class="kol-tag" data-tagcat="${t.cat}" data-tagq="${esc(t.q)}">${esc(t.label)}</button>`).join("");
  }

  function cardMarkup(s, idx) {
    const saved = bookmarks.has(s.id);
    const likeCount = likes[s.id] || 0;
    const isFresh = st.now.getTime() - s.ts < 3 * 3600000;
    const badgeText = s.hot ? "তাজা কলকাতা" : isFresh ? "নতুন" : s.tag || catName(s.cat);
    return `
      <article class="card" tabindex="0" role="button" data-id="${esc(s.id)}" style="--c:${catColor(s.cat)}">
        <div class="card-top">
          <span class="kind">${esc(catName(s.cat))} · ${esc(KN[s.kind] || "খবর")}</span>
          <span class="tag-pill">${esc(badgeText)}</span>
        </div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.dek || (s.body || "").slice(0, 110))}</p>
        <div class="card-foot">
          <span class="meta">${esc(s.by || s.source || "প্রহর ডেস্ক")} · ${rel(s.ts)}</span>
          <div class="card-actions">
            <button type="button" class="mini-act" data-like="${esc(s.id)}" aria-pressed="${likeCount > 0}" title="পছন্দ করুন">♥ ${likeCount ? bn(likeCount) : ""}</button>
            <button type="button" class="mini-act" data-save="${esc(s.id)}" aria-pressed="${saved}" title="সংরক্ষণ করুন">${saved ? "✓" : "🔖"}</button>
          </div>
        </div>
      </article>
    `;
  }

  function updateClockAndCountdown() {
    const dnow = st.now;
    $("#dl").textContent = dnow.toLocaleDateString("bn-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    $("#liveClk").textContent = clk(dnow.getTime());
    const pi = prohorOf(dnow.getHours());
    const hrLabel = bn(dnow.getHours() % 12 || 12);
    const suffix = st.liveClock ? "লাইভ সংস্করণ" : "নির্বাচিত সময়";
    $("#ed").textContent = `${PRO[pi][0]}ের প্রহর · ${hrLabel}টার ঘণ্টাওয়ারি ${suffix} · ${clk(dnow.getTime())} পর্যন্ত`;
    $("#pro").innerHTML = PRO.map((p, i) => `<button type="button" aria-pressed="${i === pi}" data-m="${p[1]}">${p[0]}</button>`).join("");

    const nextMs = feedData.nextUpdateMs || (feedData.generatedAtMs || Date.now()) + 3600000;
    const total = 3600000;
    const remMs = Math.max(0, nextMs - Date.now());
    const elapsedPct = Math.min(100, Math.max(4, Math.round(((total - remMs) / total) * 100)));
    const remMins = Math.max(1, Math.ceil(remMs / 60000));
    $("#hourBarFill").style.width = `${elapsedPct}%`;
    $("#nextUpdateTxt").textContent = st.hourlyAuto ? `পরবর্তী ঘণ্টাওয়ারি আপডেট: ${bn(remMins)} মিনিট বাকি` : "স্বয়ংক্রিয় ঘণ্টাওয়ারি আপডেট বন্ধ";

    const p2 = (n) => String(n).padStart(2, "0");
    $("#dt").value = `${dnow.getFullYear()}-${p2(dnow.getMonth() + 1)}-${p2(dnow.getDate())}T${p2(dnow.getHours())}:${p2(dnow.getMinutes())}`;
  }

  let hlTimerId = null;

  function renderLeadBox(lead, hlPool) {
    const box = $("#lead");
    if (!lead) {
      box.innerHTML = "";
      clearInterval(hlTimerId);
      return;
    }
    const isCarousel = Array.isArray(hlPool) && hlPool.length > 1;
    const revCls = st.hlRev ? " rev" : "";
    const orderLabel = isCarousel
      ? `হেডলাইনার · ${bn(st.hlIdx + 1)} / ${bn(hlPool.length)}`
      : (lead.hot || lead.cat === "kol" ? "প্রচ্ছদ ও কলকাতা" : "প্রচ্ছদ প্রতিবেদন");

    const dotsHtml = isCarousel
      ? `<div class="hl-bar">
          <div class="hl-dots" role="tablist" aria-label="হেডলাইনার স্লাইড">${hlPool
            .map((h, i) => `<button type="button" class="hl-dot" data-hldot="${i}" aria-current="${i === st.hlIdx}" title="${esc(h.title)}">${bn(i + 1)}</button>`)
            .join("")}</div>
          <div class="hl-nav">
            <button type="button" class="hl-nav-btn" data-hlprev="1" aria-label="আগের হেডলাইনার">‹</button>
            <button type="button" class="hl-nav-btn" data-hlnext="1" aria-label="পরের হেডলাইনার">›</button>
          </div>
        </div>`
      : "";

    box.innerHTML = `
      <div class="lead${st.hlPaused ? " hl-paused" : ""}" tabindex="0" role="button" data-id="${esc(lead.id)}" data-g="${esc(catName(lead.cat)[0] || "প")}">
        <div class="hl-slide-stage${revCls}">
          <div class="lead-top">
            <span class="tag">${esc(catName(lead.cat))} · ${esc(KN[lead.kind] || "খবর")}${lead.tag ? ` · ${esc(lead.tag)}` : ""}</span>
            <span class="hot-badge"><i class="pulse-dot" style="background:#fff"></i> ${orderLabel}</span>
          </div>
          <h2>${esc(lead.title)}</h2>
          <p>${esc(lead.dek || "")}</p>
          <div class="lead-foot">
            <span class="meta">${esc(lead.by || lead.source)} · ${rel(lead.ts)} · ${readTime(lead)}</span>
            <div class="card-actions">
              <button type="button" class="mini-act" data-like="${esc(lead.id)}" aria-pressed="${(likes[lead.id] || 0) > 0}">♥ ${likes[lead.id] ? bn(likes[lead.id]) : "পছন্দ"}</button>
              <button type="button" class="mini-act" data-save="${esc(lead.id)}" aria-pressed="${bookmarks.has(lead.id)}">${bookmarks.has(lead.id) ? "✓ সংরক্ষিত" : "🔖 সংরক্ষণ"}</button>
            </div>
          </div>
        </div>
        ${dotsHtml}
        ${isCarousel ? `<div class="hl-progress" aria-hidden="true"><i></i></div>` : ""}
      </div>
    `;

    const leadCard = box.querySelector(".lead");
    if (leadCard && isCarousel) {
      leadCard.onmouseenter = () => { st.hlPaused = true; leadCard.classList.add("hl-paused"); };
      leadCard.onmouseleave = () => { st.hlPaused = false; leadCard.classList.remove("hl-paused"); };
    }
    st.hlRev = false;
  }

  function stepHeadliner(delta, explicitIdx = null) {
    if (!headliners.length) return;
    if (st.cat !== "all" || st.kind !== "all" || st.q.trim()) return;
    if (explicitIdx !== null) {
      st.hlRev = explicitIdx < st.hlIdx;
      st.hlIdx = (explicitIdx + headliners.length) % headliners.length;
    } else {
      st.hlRev = delta < 0;
      st.hlIdx = (st.hlIdx + delta + headliners.length) % headliners.length;
    }
    renderLeadBox(headliners[st.hlIdx], headliners);
  }

  function startHeadlinerAutoplay() {
    clearInterval(hlTimerId);
    hlTimerId = setInterval(() => {
      if (st.hlPaused || document.hidden) return;
      if ($("#rd")?.open || $("#wd")?.open) return;
      stepHeadliner(1);
    }, 5500);
  }

  function render() {
    updateClockAndCountdown();
    renderMarkets();
    const q = st.q.trim().toLowerCase();
    const base = allItems();
    renderTicker(base);
    renderWeatherAndPulse(base);

    const filtered = base.filter((s) => {
      const catOk = st.cat === "all" ? true : st.cat === "saved" ? bookmarks.has(s.id) : s.cat === st.cat;
      const kindOk = st.kind === "all" || s.kind === st.kind;
      const qOk = !q || `${s.title} ${s.dek} ${s.body} ${s.by} ${s.tag || ""}`.toLowerCase().includes(q);
      return catOk && kindOk && qOk;
    });

    $("#savedCount").textContent = `সংরক্ষিত (${bn(bookmarks.size)})`;

    const filterBar = $("#activeFilterBar");
    if (st.cat !== "all" || st.kind !== "all" || q) {
      const parts = [];
      if (st.cat !== "all") parts.push(`বিভাগ: ${catName(st.cat)}`);
      if (st.kind !== "all") parts.push(`ধরন: ${KN[st.kind]}`);
      if (q) parts.push(`অনুসন্ধান: "${st.q}"`);
      filterBar.innerHTML = `<span>ফিল্টার চালু — <strong>${esc(parts.join(" · "))}</strong> (${bn(filtered.length)}টি ফলাফল)</span> <button type="button" class="chip-btn" id="clearFiltersBtn">সব দেখুন ×</button>`;
      filterBar.hidden = false;
      $("#clearFiltersBtn").onclick = () => { st.cat = "all"; st.kind = "all"; st.q = ""; $("#q").value = ""; render(); };
    } else {
      filterBar.hidden = true;
    }

    const useCarousel = st.cat === "all" && st.kind === "all" && !q && headliners.length > 0;
    const hlPool = useCarousel ? headliners : [];
    if (useCarousel && st.hlIdx >= hlPool.length) st.hlIdx = 0;

    let lead = useCarousel ? hlPool[st.hlIdx] : filtered[0];
    if (!useCarousel && st.cat === "kol" && !q) {
      const kolHot = filtered.find((s) => s.hot) || filtered[0];
      if (kolHot) lead = kolHot;
    }

    const hlIds = new Set(hlPool.map((x) => x.id));
    const restAll = filtered.filter((s) => (!lead || s.id !== lead.id) && !hlIds.has(s.id));

    let spotItems = [];
    if (st.cat === "all" && st.kind === "all" && !q) spotItems = restAll.filter((s) => s.cat === "kol").slice(0, 2);
    const spotIds = new Set(spotItems.map((x) => x.id));
    const feedPool = restAll.filter((s) => !spotIds.has(s.id));
    const visibleFeed = feedPool.slice(0, st.limit);

    renderLeadBox(lead, hlPool);

    $("#spotlight").innerHTML = spotItems.length
      ? `<div class="spot-head"><h4 class="sec" style="margin:0;border:0;padding:0">কলকাতা স্পটলাইট · এই ঘণ্টার বিশেষ</h4><button type="button" class="chip-btn ui" id="seeAllKolBtn">সব কলকাতা খবর →</button></div>
         <div class="spot-grid">${spotItems.map((s) => `<article class="spot-card" tabindex="0" role="button" data-id="${esc(s.id)}"><div class="card-top"><span class="kind" style="color:${catColor(s.cat)}">${esc(s.tag || "কলকাতা স্পেশাল")} · ${esc(KN[s.kind] || "খবর")}</span><span class="meta">${rel(s.ts)}</span></div><h3>${esc(s.title)}</h3><p class="meta" style="margin:0">${esc(s.dek || "")}</p><div class="card-foot"><span class="meta">${esc(s.by || s.source)}</span><span class="meta">${readTime(s)}</span></div></article>`).join("")}</div>`
      : "";
    if ($("#seeAllKolBtn")) $("#seeAllKolBtn").onclick = () => { st.cat = "kol"; render(); };

    $("#feed").innerHTML = filtered.length
      ? `<div class="sec-bar"><h4>${st.cat === "all" ? "সব বিভাগের তাজা সংকলন" : catName(st.cat)}</h4><span class="meta ui">দেখানো হচ্ছে ${bn(Math.min(filtered.length, visibleFeed.length + (lead ? 1 : 0) + spotItems.length))} / ${bn(filtered.length)}টি</span></div><div class="grid">${visibleFeed.map((s, idx) => cardMarkup(s, idx)).join("")}</div>`
      : `<div class="empty">এই সময়ে বা ফিল্টারে কোনো লেখা পাওয়া যায়নি।</div>`;

    $("#loadMoreWrap").hidden = feedPool.length <= st.limit;

    const latestList = base.slice(0, 7);
    $("#lateCount").textContent = `${bn(latestList.length)}টি আপডেট`;
    $("#late").innerHTML = latestList.map((s) => `<li tabindex="0" role="button" data-id="${esc(s.id)}"><time>${clk(s.ts)}</time><span>${esc(s.title)}</span></li>`).join("");

    const countKind = (k) => base.filter((s) => s.kind === k).length;
    const kolTotal = base.filter((s) => s.cat === "kol").length;
    $("#stat").innerHTML = `
      <div class="stat-tile"><b>${bn(base.length)}</b><span>মোট লেখা</span></div>
      <div class="stat-tile"><b>${bn(kolTotal)}</b><span>কলকাতা</span></div>
      <div class="stat-tile"><b>${bn(countKind("news"))}</b><span>তাজা খবর</span></div>
      <div class="stat-tile"><b>${bn(countKind("blog") + countKind("article") + countKind("analysis"))}</b><span>ব্লগ ও প্রবন্ধ</span></div>
    `;

    const genTime = feedData.generatedAtMs ? clk(feedData.generatedAtMs) : clk(Date.now());
    $("#syncNote").textContent = `সর্বশেষ ফিড সিঙ্ক: ${genTime} · স্বয়ংক্রিয় ঘণ্টাওয়ারি মোড ${st.hourlyAuto ? "চালু" : "বন্ধ"}`;
    $("#footerSync").innerHTML = `<span>সর্বশেষ হালনাগাদ: ${genTime} · প্রতি ঘণ্টায় সংবাদ ও বাজার দর সংগৃহীত হয়</span> · <a href="/admin" style="text-decoration:underline;font-weight:600">অ্যাডমিন প্যানেল</a>`;

    $("#cats").innerHTML = [["all", "সব খবর"], ...CATS.map((c) => [c[0], c[1]]), ["saved", "সংরক্ষিত"]]
      .map((c) => `<button type="button" aria-pressed="${st.cat === c[0]}" data-k="${c[0]}">${c[1]}</button>`)
      .join("");
    $("#kinds").innerHTML = KINDS.map((k) => `<button type="button" aria-pressed="${st.kind === k[0]}" data-k="${k[0]}">${k[1]}</button>`).join("");
  }

  function openStory(id) {
    const base = allItems();
    const s = base.find((x) => x.id === id);
    if (!s) return;
    st.openId = id;
    const saved = bookmarks.has(s.id);
    const isMine = String(s.id).startsWith("user_");
    $("#rdTopMeta").textContent = `${catName(s.cat)} · ${readTime(s)}`;
    $("#rdSaveBtn").textContent = saved ? "✓ সংরক্ষিত" : "🔖 সংরক্ষণ";

    const bodyHtml = (s.body || "").split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");
    const linkBox = s.url
      ? `<div class="source-link-box ui"><div><strong>মূল সূত্র:</strong> ${esc(s.source || s.by)}<div class="meta">সম্পূর্ণ প্রতিবেদন মূল সংবাদমাধ্যমে পড়ুন</div></div><a class="btn fill" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">মূল প্রতিবেদন পড়ুন ↗</a></div>`
      : "";
    const deleteBtn = isMine ? `<p style="margin-top:14px"><button type="button" class="chip-btn ui" id="delMineBtn">🗑 আমার এই লেখাটি মুছুন</button></p>` : "";

    $("#rb").innerHTML = `
      <span class="tag">${esc(catName(s.cat))} · ${esc(KN[s.kind] || "খবর")}</span>
      <h2 id="rdTitle">${esc(s.title)}</h2>
      <p class="meta">${esc(s.by || s.source || "প্রহর ডেস্ক")} – ${new Date(s.ts).toLocaleDateString("bn-IN", { day: "numeric", month: "long", year: "numeric" })}, ${clk(s.ts)}</p>
      <div class="body">${s.dek ? `<p><strong>${esc(s.dek)}</strong></p>` : ""}${bodyHtml}</div>
      ${linkBox}
      ${deleteBtn}
    `;

    if (isMine && $("#delMineBtn")) {
      $("#delMineBtn").onclick = async () => {
        mine = mine.filter((m) => m.id !== s.id);
        saveUserLists();
        if (location.protocol.startsWith("http")) {
          fetch(`/api/posts/${encodeURIComponent(s.id)}`, { method: "DELETE" }).catch(() => {});
        }
        $("#rd").close();
        render();
        showToast("লেখাটি মুছে ফেলা হয়েছে");
      };
    }

    const related = base.filter((x) => x.id !== s.id && x.cat === s.cat).slice(0, 3);
    $("#rdRelated").innerHTML = related.length
      ? `<h4 class="sec" style="font-size:17px">এই বিভাগের আরও খবর</h4><div class="related-grid">${related.map((r) => `<div class="rel-card" data-relid="${esc(r.id)}" tabindex="0" role="button"><b>${esc(r.title)}</b><span class="meta">${esc(r.by || r.source)} · ${rel(r.ts)}</span></div>`).join("")}</div>`
      : "";

    $("#readProgBar").style.width = "0%";
    $("#rdScroll").scrollTop = 0;
    $("#rd").showModal();
  }

  function setNow(d, isLive = false) { st.now = d; st.liveClock = isLive; render(); }

  function weatherLabel(code) {
    if (code === 0) return "পরিষ্কার আকাশ";
    if (code === 1 || code === 2) return "আংশিক মেঘলা";
    if (code === 3) return "মেঘলা আকাশ";
    if (code === 45 || code === 48) return "হালকা কুয়াশা";
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "বৃষ্টির সম্ভাবনা";
    if ([95, 96, 99].includes(code)) return "বজ্রবিদ্যুৎ-সহ বৃষ্টি";
    return "স্বাভাবিক আবহাওয়া";
  }

  async function fetchBrowserLiveNews() {
    const feeds = [
      { cat: "kol", src: "", url: "https://news.google.com/rss/search?q=%E0%A6%95%E0%A6%B2%E0%A6%95%E0%A6%BE%E0%A6%A4%E0%A6%BE+OR+Kolkata&hl=bn&gl=IN&ceid=IN:bn" },
      { cat: "kol", src: "সংবাদ প্রতিদিন", url: "https://www.sangbadpratidin.in/feed/" },
      { cat: "rajya", src: "News18 বাংলা", url: "https://bengali.news18.com/commonfeeds/v1/ben/rss/west-bengal.xml" },
      { cat: "rajya", src: "TV9 বাংলা", url: "https://tv9bangla.com/feed" },
      { cat: "bishwa", src: "BBC বাংলা", url: "https://feeds.bbci.co.uk/bengali/rss.xml" }
    ];
    const strip = (s) => {
      const d = document.createElement("div");
      d.innerHTML = String(s || "");
      return (d.textContent || d.innerText || "").replace(/\s+/g, " ").trim();
    };
    const results = await Promise.allSettled(
      feeds.map((f) =>
        fetch("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(f.url))
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => ({ f, items: Array.isArray(j?.items) ? j.items : [] }))
      )
    );
    const seen = new Set();
    const fresh = [];
    for (const r of results) {
      if (r.status !== "fulfilled") continue;
      const { f, items } = r.value;
      items.slice(0, 8).forEach((it, idx) => {
        let title = strip(it.title || "");
        let src = f.src || strip(it.author) || "লাইভ নিউজ ডেস্ক";
        const dash = title.lastIndexOf(" - ");
        if (!f.src && dash > 12) {
          src = title.slice(dash + 3).trim() || src;
          title = title.slice(0, dash).trim();
        }
        const norm = title.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
        if (norm.length < 8 || seen.has(norm)) return;
        seen.add(norm);
        const rawDek = strip(it.description || it.content || "");
        const dek = rawDek && rawDek.length > 18 ? rawDek.slice(0, 175) : `${src} সূত্রে প্রকাশিত সাম্প্রতিক প্রতিবেদন।`;
        const tsParsed = Date.parse(String(it.pubDate || "").replace(" ", "T") + "Z");
        fresh.push({
          id: `web_${f.cat}_${norm.slice(0, 14)}_${idx}`,
          cat: f.cat,
          kind: "news",
          title,
          dek,
          body: `${dek}\n\nসূত্র: ${src}। লাইভ ওয়েব ফিড থেকে সরাসরি সংগৃহীত।`,
          by: src,
          source: src,
          tag: f.cat === "kol" ? "তাজা কলকাতা" : "লাইভ খবর",
          url: it.link || "",
          ts: !Number.isNaN(tsParsed) ? Math.min(tsParsed, Date.now()) : Date.now() - idx * 600000,
          isLive: true,
          hot: f.cat === "kol" && idx < 2
        });
      });
    }
    return fresh;
  }

  async function refreshNews(manual = false) {
    const btn = $("#bRefresh");
    btn.classList.add("is-syncing");
    let updated = false;
    let apiAvailable = false;

    if (location.protocol.startsWith("http")) {
      try {
        const endpoint = manual ? "/api/refresh" : "/api/news";
        const r = await fetch(endpoint, { method: manual ? "POST" : "GET", cache: "no-store" });
        if (r.ok) {
          const json = await r.json();
          if (json && Array.isArray(json.items)) {
            feedData = json;
            if (json.config) applySiteConfig(json.config);
            updated = true;
            apiAvailable = true;
          }
        }
      } catch {}

      try {
        const hr = await fetch("data/headliners.json?t=" + Date.now(), { cache: "no-store" });
        if (hr.ok) {
          const hJson = await hr.json();
          if (Array.isArray(hJson)) headliners = hJson;
        }
      } catch {}

      if (!apiAvailable) {
        try {
          const r = await fetch("data/news-feed.json?t=" + Date.now(), { cache: "no-store" });
          if (r.ok) {
            const json = await r.json();
            if (json && Array.isArray(json.items)) { feedData = json; updated = true; }
          }
        } catch {}
      }
    }

    // Browser CORS-safe live fallback for weather + FX + Binance crypto + RSS live news if static/Vercel/GitHub Pages mode
    if (!apiAvailable) {
      try {
        const liveItems = await fetchBrowserLiveNews();
        if (liveItems.length) {
          const map = new Map();
          [...liveItems, ...(feedData.items || [])].forEach((it) => {
            if (!it || !it.title) return;
            const norm = String(it.title).replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
            if (!map.has(norm)) map.set(norm, it);
          });
          feedData.items = [...map.values()].sort((a, b) => Number(b.ts) - Number(a.ts));
          feedData.generatedAtMs = Date.now();
          updated = true;
        }
      } catch {}
    }

    if (!apiAvailable || !feedData.markets) {
      try {
        const [wr, fxr, br] = await Promise.all([
          fetch("https://api.open-meteo.com/v1/forecast?latitude=22.5726&longitude=88.3639&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata").then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch("https://open.er-api.com/v6/latest/USD").then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch('https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT"]').then((r) => (r.ok ? r.json() : null)).catch(() => null)
        ]);
        if (wr?.current) {
          feedData.weather = {
            city: "কলকাতা",
            tempC: Math.round(wr.current.temperature_2m),
            minC: wr.daily?.temperature_2m_min?.[0] ? Math.round(wr.daily.temperature_2m_min[0]) : 19,
            maxC: wr.daily?.temperature_2m_max?.[0] ? Math.round(wr.daily.temperature_2m_max[0]) : 28,
            humidity: Math.round(wr.current.relative_humidity_2m),
            label: weatherLabel(wr.current.weather_code)
          };
          updated = true;
        }
        if (fxr?.rates && feedData.markets) {
          const r = fxr.rates;
          const usdInr = Number((r.INR || 92.38).toFixed(2));
          feedData.markets.usdInr = usdInr;
          feedData.markets.currencies = [
            { pair: "USD / INR", label: "মার্কিন ডলার", rate: usdInr, unit: "₹" },
            { pair: "EUR / INR", label: "ইউরো", rate: r.EUR ? Number((usdInr / r.EUR).toFixed(2)) : 100.6, unit: "₹" },
            { pair: "GBP / INR", label: "ব্রিটিশ পাউন্ড", rate: r.GBP ? Number((usdInr / r.GBP).toFixed(2)) : 120.49, unit: "₹" },
            { pair: "AED / INR", label: "দিরহাম", rate: r.AED ? Number((usdInr / r.AED).toFixed(2)) : 25.15, unit: "₹" },
            { pair: "100 JPY / INR", label: "জাপানি ইয়েন", rate: r.JPY ? Number(((usdInr / r.JPY) * 100).toFixed(2)) : 57.87, unit: "₹" },
            { pair: "INR / BDT", label: "বাংলাদেশি টাকা", rate: r.BDT ? Number((r.BDT / usdInr).toFixed(3)) : 1.359, unit: "৳" }
          ];
          feedData.markets.updatedAt = new Date().toISOString();
          updated = true;
        }
        if (Array.isArray(br) && feedData.markets) {
          const usdInr = feedData.markets.usdInr || 92.38;
          const map = { BTCUSDT: ["BTC", "Bitcoin"], ETHUSDT: ["ETH", "Ethereum"], SOLUSDT: ["SOL", "Solana"], BNBUSDT: ["BNB", "BNB"], XRPUSDT: ["XRP", "XRP"] };
          feedData.markets.crypto = br.map((c) => {
            const [sym, name] = map[c.symbol] || [c.symbol, c.symbol];
            const p = Number(c.lastPrice), hi = Number(c.highPrice), lo = Number(c.lowPrice), chg = Number(c.priceChangePercent);
            const range = Math.max(hi - lo, p * 0.02);
            const dec = p < 5 ? 4 : 2;
            return {
              symbol: sym,
              name,
              exchange: "Binance Spot/Perp",
              priceUsd: Number(p.toFixed(dec)),
              priceInr: Math.round(p * usdInr),
              changePct: Number(chg.toFixed(2)),
              highUsd: Number(hi.toFixed(dec)),
              lowUsd: Number(lo.toFixed(dec)),
              volumeMUsd: Math.round(Number(c.quoteVolume) / 1e6),
              support: Number((p - range * 0.55).toFixed(dec)),
              resistance: Number((p + range * 0.55).toFixed(dec)),
              longLiq10x: Number((p * 0.905).toFixed(dec)),
              shortLiq10x: Number((p * 1.095).toFixed(dec)),
              liqBias: chg >= 1.5 ? "শর্ট লিকুইডেশন সক্রিয়" : chg <= -1.5 ? "লং লিকুইডেশন ঝুঁকি" : "ভারসাম্যপূর্ণ স্তর"
            };
          });
          feedData.markets.updatedAt = new Date().toISOString();
          updated = true;
        }
      } catch {}
    }

    feedData.nextUpdateMs = Date.now() + 3600000;
    if (st.liveClock) st.now = new Date();
    render();
    btn.classList.remove("is-syncing");
    if (manual) showToast(updated ? "সংবাদ ও লাইভ বাজার দর হালনাগাদ হয়েছে!" : "বর্তমান ঘণ্টাওয়ারি সংস্করণ সক্রিয় রয়েছে");
  }

  function bindEvents() {
    document.body.addEventListener("click", (e) => {
      const hlPrev = e.target.closest("[data-hlprev]");
      if (hlPrev) { e.stopPropagation(); stepHeadliner(-1); startHeadlinerAutoplay(); return; }
      const hlNext = e.target.closest("[data-hlnext]");
      if (hlNext) { e.stopPropagation(); stepHeadliner(1); startHeadlinerAutoplay(); return; }
      const hlDot = e.target.closest("[data-hldot]");
      if (hlDot) { e.stopPropagation(); stepHeadliner(0, Number(hlDot.dataset.hldot)); startHeadlinerAutoplay(); return; }
      const likeBtn = e.target.closest("[data-like]");
      if (likeBtn) { e.stopPropagation(); const id = likeBtn.dataset.like; likes[id] = (likes[id] || 0) + 1; saveUserLists(); render(); return; }
      const saveBtn = e.target.closest("[data-save]");
      if (saveBtn) {
        e.stopPropagation();
        const id = saveBtn.dataset.save;
        if (bookmarks.has(id)) { bookmarks.delete(id); showToast("সংরক্ষিত তালিকা থেকে সরানো হয়েছে"); }
        else { bookmarks.add(id); showToast("সংরক্ষিত তালিকায় যোগ হয়েছে"); }
        saveUserLists(); render(); return;
      }
      const tagBtn = e.target.closest("[data-tagcat]");
      if (tagBtn) {
        st.cat = tagBtn.dataset.tagcat; st.q = tagBtn.dataset.tagq || ""; $("#q").value = st.q; st.limit = 18; render();
        window.scrollTo({ top: 320, behavior: "smooth" }); return;
      }
      const relCard = e.target.closest("[data-relid]");
      if (relCard) { openStory(relCard.dataset.relid); return; }
      const storyEl = e.target.closest("[data-id]");
      if (storyEl && (storyEl.closest("#app") || storyEl.closest("#tickerTrack"))) openStory(storyEl.dataset.id);
    });

    document.body.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const el = e.target.closest("[data-id], [data-relid]");
        if (el) { e.preventDefault(); openStory(el.dataset.relid || el.dataset.id); }
      }
    });

    $("#mktTabs").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.mtab = b.dataset.mtab; renderMarkets(); } };
    $("#brandHome").onclick = () => { st.cat = "all"; st.kind = "all"; st.q = ""; $("#q").value = ""; st.limit = 18; setNow(new Date(), true); };
    $("#tickerKolBtn").onclick = () => { st.cat = "kol"; st.kind = "all"; render(); };
    $("#cats").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.cat = b.dataset.k; st.limit = 18; render(); } };
    $("#kinds").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.kind = b.dataset.k; st.limit = 18; render(); } };
    $("#pro").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const d = new Date(st.now); const m = Number(b.dataset.m); d.setHours(Math.floor(m / 60), m % 60, 0, 0); setNow(d, false); };
    $("#hPrev").onclick = () => setNow(new Date(st.now.getTime() - 3600000), false);
    $("#hNext").onclick = () => setNow(new Date(st.now.getTime() + 3600000), false);
    $("#hNow").onclick = () => { setNow(new Date(), true); showToast("বর্তমান সময়ের লাইভ সংস্করণে ফিরে এসেছেন"); };
    $("#dt").onchange = (e) => { const d = new Date(e.target.value); if (!isNaN(d)) setNow(d, false); };
    $("#q").oninput = (e) => { st.q = e.target.value; st.limit = 18; render(); };
    $("#bLoadMore").onclick = () => { st.limit += 18; render(); };
    $("#bRefresh").onclick = () => refreshNews(true);
    $("#bSaved").onclick = () => { st.cat = st.cat === "saved" ? "all" : "saved"; render(); };
    $("#rx").onclick = () => $("#rd").close();
    $("#wx").onclick = () => $("#wd").close();
    $("#bPost").onclick = () => $("#wd").showModal();

    $("#rdScroll").addEventListener("scroll", () => {
      const el = $("#rdScroll"); const max = el.scrollHeight - el.clientHeight;
      $("#readProgBar").style.width = `${max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 0}%`;
    });

    $("#rdSaveBtn").onclick = () => {
      if (!st.openId) return;
      if (bookmarks.has(st.openId)) bookmarks.delete(st.openId); else bookmarks.add(st.openId);
      saveUserLists();
      $("#rdSaveBtn").textContent = bookmarks.has(st.openId) ? "✓ সংরক্ষিত" : "🔖 সংরক্ষণ";
      render();
    };

    $("#rdCopyBtn").onclick = async () => {
      const s = allItems().find((x) => x.id === st.openId);
      if (!s) return;
      try { await navigator.clipboard.writeText(`${s.title} — প্রহর (${s.url || location.href})`); showToast("শিরোনাম ও লিংক কপি করা হয়েছে"); }
      catch { showToast("কপি করা যায়নি"); }
    };

    $("#wc").innerHTML = CATS.map((c) => `<option value="${c[0]}">${c[1]}</option>`).join("");

    $("#wf").onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        cat: $("#wc").value,
        kind: $("#wk").value,
        title: $("#wt").value.trim(),
        dek: $("#wdek").value.trim(),
        body: $("#wb").value.trim(),
        by: $("#wa").value.trim() || "পাঠক প্রতিবেদক",
        tag: $("#wtag").value.trim() || "পাঠকের কলম",
        ts: st.now.getTime()
      };
      let savedPost = { id: "user_" + Date.now(), source: "আপনার প্রকাশনা", url: "", hot: true, ...payload };
      if (location.protocol.startsWith("http")) {
        try {
          const r = await fetch("/api/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          if (r.ok) savedPost = await r.json();
        } catch {}
      }
      mine.unshift(savedPost);
      saveUserLists();
      e.target.reset();
      $("#wd").close();
      st.cat = "all"; st.kind = "all";
      render();
      showToast("আপনার লেখাটি সফলভাবে প্রকাশিত হয়েছে!");
    };

    $("#bTheme").onclick = () => $("#panel").classList.toggle("on");
    $("#px").onclick = () => $("#panel").classList.remove("on");
    $("#sw").innerHTML = Object.entries(PAL).map(([k, p]) => `<button type="button" data-k="${k}" aria-pressed="false"><span class="dots">${[p.v["--paper"], p.v["--accent"], p.v["--brass"]].map((c) => `<i style="background:${c}"></i>`).join("")}</span>${p.n}</button>`).join("");
    $("#sw").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.pal = b.dataset.k; st.accent = null; savePrefs(); applyTheme(); } };
    $("#ac").oninput = (e) => { st.accent = e.target.value; savePrefs(); applyTheme(); };
    $("#acReset").onclick = () => { st.accent = null; savePrefs(); applyTheme(); };
    $("#tgGrain").onchange = (e) => { st.grain = e.target.checked; savePrefs(); applyTheme(); };
    $("#tgHourly").onchange = (e) => { st.hourlyAuto = e.target.checked; savePrefs(); render(); };
    $("#fs").oninput = (e) => { st.fs = Number(e.target.value); savePrefs(); applyTheme(); };
    $("#vw").innerHTML = `<button type="button" data-k="grid" aria-pressed="false">কার্ড</button><button type="button" data-k="list" aria-pressed="false">তালিকা</button>`;
    $("#vw").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.view = b.dataset.k; savePrefs(); applyTheme(); } };
    $("#rs").onclick = () => { Object.assign(st, DEF); savePrefs(); applyTheme(); render(); showToast("ডিফল্ট ভিন্টেজ সাজ ফিরে এসেছে"); };
  }

  function applySiteConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    if (cfg.siteName && $(".bt h1")) $(".bt h1").textContent = cfg.siteName;
    if (cfg.taglineWord && $(".bt-word")) $(".bt-word").textContent = cfg.taglineWord;
    if (cfg.taglineMotto && $(".bt-motto")) $(".bt-motto").textContent = cfg.taglineMotto;
    if (cfg.liveBadgeText && $("#liveBadge span:last-child")) $("#liveBadge span:last-child").textContent = cfg.liveBadgeText;
    if (cfg.footerNote && $("#footerDesc")) $("#footerDesc").textContent = cfg.footerNote;
    if (cfg.defaultPalette && PAL[cfg.defaultPalette] && !localStorage.getItem("prohor_v2_prefs")) {
      st.pal = cfg.defaultPalette;
      applyTheme();
    }
  }

  let lastAutoHour = new Date().getHours();
  setInterval(() => {
    const now = new Date();
    if (st.liveClock) st.now = now;
    updateClockAndCountdown();
    if (st.hourlyAuto && now.getHours() !== lastAutoHour) {
      lastAutoHour = now.getHours();
      refreshNews(false);
    }
  }, 20000);

  loadStorage();
  if (window.__PROHOR_SITE_CONFIG__) applySiteConfig(window.__PROHOR_SITE_CONFIG__);
  applyTheme();
  bindEvents();
  render();
  startHeadlinerAutoplay();
  if (location.protocol.startsWith("http")) refreshNews(false);
})();
