(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let adminKey = sessionStorage.getItem("prohor_admin_key") || "";
  let state = { settings: {}, sources: [], searchQueries: [], headliners: [], posts: [], sourceStats: [], totalItems: 0, generatedAt: null };

  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._tid);
    toast._tid = setTimeout(() => { t.hidden = true; }, 3000);
  }

  async function api(url, opts = {}) {
    const headers = Object.assign({ "Content-Type": "application/json", "x-admin-key": adminKey }, opts.headers || {});
    const res = await fetch(url, Object.assign({}, opts, { headers, cache: "no-store" }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function loadAdminState() {
    state = await api("/api/admin/state");
    $("#loginView").hidden = true;
    $("#dashView").hidden = false;
    $("#btnGlobalSync").hidden = false;
    $("#btnLogout").hidden = false;
    renderAll();
  }

  function renderStats() {
    const activePortals = (state.sources || []).filter((s) => s.enabled !== false).length;
    const activeQueries = (state.searchQueries || []).filter((q) => q.enabled !== false).length;
    const syncTime = state.generatedAt ? new Date(state.generatedAt).toLocaleTimeString("bn-IN", { hour: "numeric", minute: "2-digit" }) : "—";
    $("#admStats").innerHTML = `
      <div class="adm-stat"><small>মোট সংগৃহীত খবর</small><b>${state.totalItems || 0}টি</b></div>
      <div class="adm-stat"><small>হেডলাইনার স্লাইড</small><b>${(state.headliners || []).length}টি</b></div>
      <div class="adm-stat"><small>সক্রিয় নিউজ পোর্টাল</small><b>${activePortals}টি</b></div>
      <div class="adm-stat"><small>ওয়েব সার্চ কোয়েরি · সিঙ্ক</small><b>${activeQueries}টি (${syncTime})</b></div>
    `;
  }

  function renderSettings() {
    const s = state.settings || {};
    $("#cfgSiteName").value = s.siteName || "প্রহর";
    $("#cfgTaglineWord").value = s.taglineWord || "সাংবাদিকতা";
    $("#cfgTaglineMotto").value = s.taglineMotto || "সত্যের পথে সময়ের সাথে";
    $("#cfgLiveBadge").value = s.liveBadgeText || "কলকাতা ও বাজার লাইভ";
    $("#cfgPalette").value = s.defaultPalette || "indigo";
    $("#cfgInterval").value = s.syncIntervalMinutes || 60;
    $("#cfgFooter").value = s.footerNote || "";
    $("#cfgHourlyAuto").checked = s.hourlyAuto !== false;
  }

  function renderHeadliners() {
    const list = state.headliners || [];
    $("#hlList").innerHTML = list.length
      ? list.map((h, i) => `
          <div class="adm-row">
            <div class="adm-row-main">
              <div style="margin-bottom:4px">
                <span class="adm-badge">স্লাইড #${i + 1}</span>
                <span class="adm-badge">${esc(h.cat)} · ${esc(h.tag || "হেডলাইনার")}</span>
              </div>
              <strong style="display:block;font-size:15.5px">${esc(h.title)}</strong>
              <div class="meta">${esc(h.dek || "")}</div>
            </div>
            <div class="adm-row-acts">
              <button type="button" class="adm-btn" data-hl-up="${i}" ${i === 0 ? "disabled" : ""}>↑ উপরে</button>
              <button type="button" class="adm-btn" data-hl-down="${i}" ${i === list.length - 1 ? "disabled" : ""}>↓ নিচে</button>
              <button type="button" class="adm-btn" data-hl-edit="${i}">সম্পাদনা</button>
              <button type="button" class="adm-btn danger" data-hl-del="${i}">মুছুন</button>
            </div>
          </div>
        `).join("")
      : `<p class="meta">কোনো হেডলাইনার স্লাইড নেই।</p>`;
  }

  function renderSources() {
    $("#sqList").innerHTML = (state.searchQueries || []).map((q, i) => `
      <div class="adm-row">
        <div class="adm-row-main">
          <label class="inline-check">
            <input type="checkbox" data-sq-toggle="${i}" ${q.enabled !== false ? "checked" : ""}>
            <strong>${esc(q.query)}</strong>
          </label>
          <div class="meta">বিভাগ: ${esc(q.cat)} · সর্বোচ্চ ${Number(q.limit || 5)}টি খবর (Google + Bing Search)</div>
        </div>
        <div class="adm-row-acts">
          <button type="button" class="adm-btn danger" data-sq-del="${i}">সরান</button>
        </div>
      </div>
    `).join("") || `<p class="meta">কোনো কাস্টম ওয়েব সার্চ কোয়েরি নেই।</p>`;

    $("#srcList").innerHTML = (state.sources || []).map((s, i) => `
      <div class="adm-row">
        <div class="adm-row-main">
          <label class="inline-check">
            <input type="checkbox" data-src-toggle="${i}" ${s.enabled !== false ? "checked" : ""}>
            <strong>${esc(s.name || s.portal)}</strong>
          </label>
          <div class="meta" style="word-break:break-all">${esc(s.cat)} · সীমা: ${Number(s.limit || 8)} · ${esc(s.url)}</div>
        </div>
        <div class="adm-row-acts">
          <button type="button" class="adm-btn danger" data-src-del="${i}">সরান</button>
        </div>
      </div>
    `).join("");

    $("#diagList").innerHTML = (state.sourceStats || []).map((d) => `
      <div class="adm-diag-item">
        <span>${esc(d.name)}</span>
        <span class="adm-badge ${d.ok ? "ok" : "err"}">${d.ok ? `${d.fetched}টি` : "অফলাইন"}</span>
      </div>
    `).join("");
  }

  function renderPosts() {
    const posts = state.posts || [];
    $("#postsList").innerHTML = posts.length
      ? posts.map((p) => `
          <div class="adm-row">
            <div class="adm-row-main">
              <strong>${esc(p.title)}</strong>
              <div class="meta">${esc(p.cat)} · ${esc(p.by || "পাঠক")} · ${esc(p.dek || "")}</div>
            </div>
            <div class="adm-row-acts">
              <button type="button" class="adm-btn danger" data-post-del="${esc(p.id)}">মুছুন</button>
            </div>
          </div>
        `).join("")
      : `<p class="meta">এখনো পাঠকের কোনো লেখা প্রকাশিত হয়নি।</p>`;
  }

  function renderAll() {
    renderStats();
    renderSettings();
    renderHeadliners();
    renderSources();
    renderPosts();
  }

  async function saveHeadlinersAndRefresh() {
    const res = await api("/api/admin/headliners", {
      method: "PUT",
      body: JSON.stringify({ headliners: state.headliners })
    });
    state.headliners = res.headliners;
    renderStats();
    renderHeadliners();
    toast("হেডলাইনার স্লাইডার সংরক্ষিত হয়েছে!");
  }

  $("#loginForm").onsubmit = async (e) => {
    e.preventDefault();
    const key = $("#adminKeyInput").value.trim();
    $("#loginErr").textContent = "";
    try {
      await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ key })
      }).then(async (r) => {
        if (!r.ok) throw new Error("ভুল অ্যাডমিন কী");
      });
      adminKey = key;
      sessionStorage.setItem("prohor_admin_key", key);
      await loadAdminState();
      toast("অ্যাডমিন ড্যাশবোর্ডে স্বাগতম!");
    } catch (err) {
      $("#loginErr").textContent = err.message || "প্রবেশ ব্যর্থ হয়েছে";
    }
  };

  $("#btnLogout").onclick = () => {
    sessionStorage.removeItem("prohor_admin_key");
    adminKey = "";
    $("#dashView").hidden = true;
    $("#loginView").hidden = false;
    $("#btnGlobalSync").hidden = true;
    $("#btnLogout").hidden = true;
  };

  $("#admTabs").onclick = (e) => {
    const b = e.target.closest("button[data-tab]");
    if (!b) return;
    const tab = b.dataset.tab;
    document.querySelectorAll("#admTabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    ["settings", "headliners", "sources", "posts"].forEach((k) => {
      $("#tab-" + k).hidden = k !== tab;
    });
  };

  $("#settingsForm").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          siteName: $("#cfgSiteName").value,
          taglineWord: $("#cfgTaglineWord").value,
          taglineMotto: $("#cfgTaglineMotto").value,
          liveBadgeText: $("#cfgLiveBadge").value,
          defaultPalette: $("#cfgPalette").value,
          syncIntervalMinutes: Number($("#cfgInterval").value),
          footerNote: $("#cfgFooter").value,
          hourlyAuto: $("#cfgHourlyAuto").checked
        })
      });
      state.settings = res.settings;
      toast("সাইট ও মাস্টহেড সেটিংস সংরক্ষিত হয়েছে!");
    } catch (err) {
      toast("ত্রুটি: " + err.message);
    }
  };

  $("#addHlForm").onsubmit = async (e) => {
    e.preventDefault();
    const title = $("#hlTitle").value.trim();
    if (!title) return toast("শিরোনাম লিখুন");
    state.headliners.unshift({
      id: "hl_" + Date.now(),
      cat: $("#hlCat").value,
      kind: "news",
      title,
      dek: $("#hlDek").value.trim(),
      body: $("#hlBody").value.trim() || $("#hlDek").value.trim() || title,
      by: $("#hlBy").value.trim() || "প্রহর নিউজ ডেস্ক",
      tag: $("#hlTag").value.trim() || "বিশেষ প্রতিবেদন",
      source: "প্রহর বিশেষ সংস্করণ",
      ts: Date.now(),
      isHeadliner: true,
      hot: true
    });
    e.target.reset();
    await saveHeadlinersAndRefresh();
  };

  $("#hlList").onclick = async (e) => {
    const up = e.target.closest("[data-hl-up]");
    const down = e.target.closest("[data-hl-down]");
    const edit = e.target.closest("[data-hl-edit]");
    const del = e.target.closest("[data-hl-del]");
    if (up) {
      const i = Number(up.dataset.hlUp);
      if (i > 0) [state.headliners[i - 1], state.headliners[i]] = [state.headliners[i], state.headliners[i - 1]];
      await saveHeadlinersAndRefresh();
    } else if (down) {
      const i = Number(down.dataset.hlDown);
      if (i < state.headliners.length - 1) [state.headliners[i], state.headliners[i + 1]] = [state.headliners[i + 1], state.headliners[i]];
      await saveHeadlinersAndRefresh();
    } else if (edit) {
      const i = Number(edit.dataset.hlEdit);
      const item = state.headliners[i];
      if (!item) return;
      const nt = prompt("শিরোনাম সম্পাদনা করুন:", item.title);
      if (nt === null || !nt.trim()) return;
      const nd = prompt("সংক্ষিপ্ত সারমর্ম (ডেক):", item.dek || "");
      item.title = nt.trim();
      if (nd !== null) item.dek = nd.trim();
      await saveHeadlinersAndRefresh();
    } else if (del) {
      const i = Number(del.dataset.hlDel);
      state.headliners.splice(i, 1);
      await saveHeadlinersAndRefresh();
    }
  };

  $("#addQueryForm").onsubmit = (e) => {
    e.preventDefault();
    const query = $("#sqText").value.trim();
    if (!query) return;
    state.searchQueries.push({
      id: "sq_" + Date.now(),
      query,
      cat: $("#sqCat").value,
      limit: Number($("#sqLimit").value) || 5,
      enabled: true
    });
    $("#sqText").value = "";
    renderSources();
    toast("ওয়েব সার্চ যোগ হয়েছে — সংরক্ষণ ও সিঙ্ক বাটনে ক্লিক করুন");
  };

  $("#addPortalForm").onsubmit = (e) => {
    e.preventDefault();
    const url = $("#srcUrl").value.trim();
    const name = $("#srcName").value.trim() || "Custom Portal";
    if (!/^https?:\/\//i.test(url)) return toast("সঠিক https:// RSS লিংক দিন");
    state.sources.push({
      id: "custom_" + Date.now(),
      name,
      portal: name,
      cat: $("#srcCat").value,
      limit: Number($("#srcLimit").value) || 8,
      enabled: true,
      url
    });
    e.target.reset();
    renderSources();
    toast("পোর্টাল যোগ হয়েছে — সংরক্ষণ ও সিঙ্ক বাটনে ক্লিক করুন");
  };

  $("#sqList").onclick = (e) => {
    const del = e.target.closest("[data-sq-del]");
    if (del) { state.searchQueries.splice(Number(del.dataset.sqDel), 1); renderSources(); }
  };
  $("#sqList").onchange = (e) => {
    const tg = e.target.closest("[data-sq-toggle]");
    if (tg) state.searchQueries[Number(tg.dataset.sqToggle)].enabled = tg.checked;
  };
  $("#srcList").onclick = (e) => {
    const del = e.target.closest("[data-src-del]");
    if (del) { state.sources.splice(Number(del.dataset.srcDel), 1); renderSources(); }
  };
  $("#srcList").onchange = (e) => {
    const tg = e.target.closest("[data-src-toggle]");
    if (tg) state.sources[Number(tg.dataset.srcToggle)].enabled = tg.checked;
  };

  $("#btnSaveSources").onclick = async () => {
    try {
      toast("সব পোর্টাল ও ওয়েব সার্চ থেকে খবর আনা হচ্ছে...");
      const res = await api("/api/admin/sources", {
        method: "PUT",
        body: JSON.stringify({ sources: state.sources, searchQueries: state.searchQueries })
      });
      state.sources = res.sources;
      state.searchQueries = res.searchQueries;
      state.sourceStats = res.sourceStats;
      state.totalItems = res.totalItems;
      state.generatedAt = new Date().toISOString();
      renderAll();
      toast(`সিঙ্ক সম্পন্ন! মোট ${res.totalItems}টি খবর সংগৃহীত হয়েছে`);
    } catch (err) {
      toast("ত্রুটি: " + err.message);
    }
  };

  $("#btnGlobalSync").onclick = async () => {
    try {
      toast("লাইভ পোর্টাল ও ওয়েব সার্চ সিঙ্ক চলছে...");
      const res = await api("/api/admin/sync", { method: "POST" });
      state.sourceStats = res.sourceStats;
      state.totalItems = res.totalItems;
      state.generatedAt = res.generatedAt;
      renderStats();
      renderSources();
      toast(`সিঙ্ক সম্পন্ন! মোট ${res.totalItems}টি খবর আপডেট হয়েছে`);
    } catch (err) {
      toast("সিঙ্ক ব্যর্থ: " + err.message);
    }
  };

  $("#postsList").onclick = async (e) => {
    const del = e.target.closest("[data-post-del]");
    if (!del) return;
    try {
      await api("/api/posts/" + encodeURIComponent(del.dataset.postDel), { method: "DELETE" });
      state.posts = state.posts.filter((p) => p.id !== del.dataset.postDel);
      renderPosts();
      toast("লেখাটি মুছে ফেলা হয়েছে");
    } catch (err) {
      toast("ত্রুটি: " + err.message);
    }
  };

  if (adminKey) {
    loadAdminState().catch(() => {
      sessionStorage.removeItem("prohor_admin_key");
      adminKey = "";
    });
  }
})();
