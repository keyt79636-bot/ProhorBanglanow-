"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const aggregatorMod = fs.existsSync(path.join(__dirname, "lib", "aggregator.js"))
  ? "./lib/aggregator"
  : "./aggregator";
const {
  aggregateAll,
  fetchMarkets,
  DEFAULT_PORTAL_FEEDS = [],
  DEFAULT_SEARCH_QUERIES = []
} = require(aggregatorMod);

const PORT = Number(process.env.PORT || 8090);
const ADMIN_KEY = String(process.env.ADMIN_KEY || "prohor-admin-2026");

const PUBLIC_DIR = ["public", "../Frontend", "../frontend"]
  .map((p) => path.resolve(__dirname, p))
  .find((p) => fs.existsSync(p)) || null;
const DATA_DIR = PUBLIC_DIR ? path.join(PUBLIC_DIR, "data") : path.join(__dirname, "data");
const FEED_JSON = path.join(DATA_DIR, "news-feed.json");
const FEED_JS = path.join(DATA_DIR, "news-feed.js");
const HEADLINERS_JSON = path.join(DATA_DIR, "headliners.json");
const HEADLINERS_JS = path.join(DATA_DIR, "headliners.js");
const SITE_CONFIG_JSON = path.join(DATA_DIR, "site-config.json");
const SITE_CONFIG_JS = path.join(DATA_DIR, "site-config.js");
const POSTS_JSON = path.join(__dirname, "data-posts.json");
const ADMIN_JSON = path.join(__dirname, "data-admin.json");

const DEFAULT_SETTINGS = {
  siteName: "প্রহর",
  taglineWord: "সাংবাদিকতা",
  taglineMotto: "সত্যের পথে সময়ের সাথে",
  liveBadgeText: "কলকাতা ও বাজার লাইভ",
  footerNote: "প্রহর – সাংবাদিকতা · সময় · সত্য · Node.js এবং Render-সক্ষম কলকাতা ও বাংলা সংবাদ-বাজার পোর্টাল।",
  defaultPalette: "indigo",
  syncIntervalMinutes: 60,
  hourlyAuto: true
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon"
};

let cache = null;
let syncing = null;
let syncTimerId = null;

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function loadJsonFile(file, fallback) {
  try {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    }
  } catch (err) {
    console.warn(`[Prohor] Could not read ${path.basename(file)}:`, err.message);
  }
  return fallback;
}

function writeSnapshotPair(jsonFile, jsFile, globalVar, data) {
  ensureDir(DATA_DIR);
  const str = JSON.stringify(data, null, 2);
  fs.writeFileSync(jsonFile, str, "utf8");
  fs.writeFileSync(jsFile, `window.${globalVar} = ${str};\n`, "utf8");
}

function loadAdminConfig() {
  const saved = loadJsonFile(ADMIN_JSON, null);
  return {
    settings: { ...DEFAULT_SETTINGS, ...(saved?.settings || {}) },
    sources: Array.isArray(saved?.sources) && saved.sources.length
      ? saved.sources
      : DEFAULT_PORTAL_FEEDS.map((s) => ({ ...s })),
    searchQueries: Array.isArray(saved?.searchQueries)
      ? saved.searchQueries
      : DEFAULT_SEARCH_QUERIES.map((q) => ({ ...q }))
  };
}

function saveAdminConfig(cfg) {
  const clean = {
    settings: { ...DEFAULT_SETTINGS, ...(cfg.settings || {}) },
    sources: Array.isArray(cfg.sources) ? cfg.sources : DEFAULT_PORTAL_FEEDS,
    searchQueries: Array.isArray(cfg.searchQueries) ? cfg.searchQueries : DEFAULT_SEARCH_QUERIES
  };
  fs.writeFileSync(ADMIN_JSON, JSON.stringify(clean, null, 2), "utf8");
  writeSnapshotPair(SITE_CONFIG_JSON, SITE_CONFIG_JS, "__PROHOR_SITE_CONFIG__", clean.settings);
  return clean;
}

function loadInitialCache() {
  cache = loadJsonFile(FEED_JSON, null);
  const cfg = loadAdminConfig();
  if (!fs.existsSync(SITE_CONFIG_JSON)) {
    writeSnapshotPair(SITE_CONFIG_JSON, SITE_CONFIG_JS, "__PROHOR_SITE_CONFIG__", cfg.settings);
  }
}

function loadPosts() {
  const parsed = loadJsonFile(POSTS_JSON, []);
  return Array.isArray(parsed) ? parsed : [];
}

function savePosts(posts) {
  fs.writeFileSync(POSTS_JSON, JSON.stringify(posts, null, 2), "utf8");
}

function loadHeadliners() {
  const parsed = loadJsonFile(HEADLINERS_JSON, []);
  return Array.isArray(parsed) ? parsed : [];
}

function saveHeadliners(list) {
  const nowMs = Date.now();
  const normalized = list
    .filter((h) => h && String(h.title || "").trim())
    .map((h, idx) => ({
      id: String(h.id || `hl_${Date.now()}_${idx + 1}`).slice(0, 48),
      order: idx + 1,
      cat: String(h.cat || "kol").slice(0, 20),
      kind: String(h.kind || "news").slice(0, 20),
      title: String(h.title).trim().slice(0, 180),
      dek: String(h.dek || "").trim().slice(0, 320),
      body: String(h.body || h.dek || h.title).trim().slice(0, 12000),
      by: String(h.by || "প্রহর নিউজ ডেস্ক").trim().slice(0, 80),
      source: String(h.source || "প্রহর বিশেষ সংস্করণ").trim().slice(0, 80),
      tag: String(h.tag || "হেডলাইনার").trim().slice(0, 40),
      url: String(h.url || "").trim().slice(0, 500),
      ts: Number(h.ts) || nowMs - idx * 300000,
      isHeadliner: true,
      hot: h.hot !== false
    }));
  writeSnapshotPair(HEADLINERS_JSON, HEADLINERS_JS, "__PROHOR_HEADLINERS__", normalized);
  return normalized;
}

function isAuthorizedAdmin(req, bodyKey = "") {
  const supplied = String(req.headers["x-admin-key"] || bodyKey || "");
  if (!supplied) return false;
  const a = Buffer.from(supplied, "utf8");
  const b = Buffer.from(ADMIN_KEY, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function runSync() {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      const cfg = loadAdminConfig();
      const payload = await aggregateAll(cfg);
      cache = payload;
      writeSnapshotPair(FEED_JSON, FEED_JS, "__PROHOR_LIVE_DATA__", payload);
      console.log(`[Prohor] Synced ${payload.totalCount} stories + live markets at ${payload.generatedAt}`);
      return payload;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

function scheduleSyncTimer() {
  if (syncTimerId) clearInterval(syncTimerId);
  const cfg = loadAdminConfig();
  const mins = Math.max(5, Math.min(720, Number(cfg.settings.syncIntervalMinutes) || 60));
  syncTimerId = setInterval(() => {
    runSync().catch((e) => console.warn("[Prohor] Scheduled sync error:", e.message));
  }, mins * 60 * 1000);
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-admin-key"
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-admin-key"
    });
    return res.end();
  }

  try {
    if (pathname === "/api/health" && req.method === "GET") {
      return sendJson(res, 200, {
        ok: true,
        service: "prohor-node-backend",
        uptimeSec: Math.round(process.uptime()),
        totalItems: cache?.totalCount || 0,
        generatedAt: cache?.generatedAt || null,
        hasMarkets: Boolean(cache?.markets),
        hasAdmin: true
      });
    }

    if (pathname === "/api/config" && req.method === "GET") {
      return sendJson(res, 200, loadAdminConfig().settings);
    }

    if (pathname === "/api/news" && req.method === "GET") {
      if (!cache) await runSync();
      const posts = loadPosts();
      return sendJson(res, 200, {
        ...cache,
        config: loadAdminConfig().settings,
        items: [...posts, ...(cache?.items || [])]
      });
    }

    if (pathname === "/api/markets" && req.method === "GET") {
      const markets = cache?.markets || (await fetchMarkets(new Date()));
      return sendJson(res, 200, markets);
    }

    if (pathname === "/api/refresh" && req.method === "POST") {
      const fresh = await runSync();
      const posts = loadPosts();
      return sendJson(res, 200, {
        ...fresh,
        config: loadAdminConfig().settings,
        items: [...posts, ...(fresh?.items || [])]
      });
    }

    if (pathname === "/api/posts" && req.method === "GET") {
      return sendJson(res, 200, { posts: loadPosts() });
    }

    if (pathname === "/api/posts" && req.method === "POST") {
      const body = await readJsonBody(req);
      if (!body.title || !body.body) {
        return sendJson(res, 400, { error: "title and body are required" });
      }
      const post = {
        id: "user_" + Date.now(),
        cat: String(body.cat || "kol").slice(0, 20),
        kind: String(body.kind || "news").slice(0, 20),
        title: String(body.title).trim().slice(0, 140),
        dek: String(body.dek || "").trim().slice(0, 200),
        body: String(body.body).trim().slice(0, 8000),
        by: String(body.by || "পাঠক প্রতিবেদক").trim().slice(0, 50),
        source: "আপনার প্রকাশনা",
        tag: String(body.tag || "পাঠকের কলম").trim().slice(0, 32),
        url: "",
        ts: Number(body.ts) || Date.now(),
        hot: true,
        isLive: false
      };
      const posts = loadPosts();
      posts.unshift(post);
      savePosts(posts.slice(0, 200));
      return sendJson(res, 201, post);
    }

    if (pathname.startsWith("/api/posts/") && req.method === "DELETE") {
      if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: "Admin key required" });
      const id = decodeURIComponent(pathname.slice("/api/posts/".length));
      const posts = loadPosts().filter((p) => p.id !== id);
      savePosts(posts);
      return sendJson(res, 200, { deleted: id });
    }

    // ---- Protected Backend Admin Dashboard APIs ----
    if (pathname === "/api/admin/login" && req.method === "POST") {
      const body = await readJsonBody(req);
      if (!isAuthorizedAdmin(req, body.key)) {
        return sendJson(res, 401, { ok: false, error: "Invalid admin key" });
      }
      return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith("/api/admin/")) {
      if (!isAuthorizedAdmin(req)) {
        return sendJson(res, 401, { error: "Unauthorized: valid x-admin-key required" });
      }

      if (pathname === "/api/admin/state" && req.method === "GET") {
        if (!cache) await runSync();
        const cfg = loadAdminConfig();
        return sendJson(res, 200, {
          settings: cfg.settings,
          sources: cfg.sources,
          searchQueries: cfg.searchQueries,
          headliners: loadHeadliners(),
          posts: loadPosts(),
          sourceStats: cache?.sourceStats || [],
          totalItems: cache?.totalCount || 0,
          generatedAt: cache?.generatedAt || null
        });
      }

      if (pathname === "/api/admin/settings" && req.method === "PUT") {
        const body = await readJsonBody(req);
        const cfg = loadAdminConfig();
        const nextSettings = {
          siteName: String(body.siteName || cfg.settings.siteName).trim().slice(0, 40),
          taglineWord: String(body.taglineWord || cfg.settings.taglineWord).trim().slice(0, 40),
          taglineMotto: String(body.taglineMotto || cfg.settings.taglineMotto).trim().slice(0, 90),
          liveBadgeText: String(body.liveBadgeText || cfg.settings.liveBadgeText).trim().slice(0, 50),
          footerNote: String(body.footerNote || cfg.settings.footerNote).trim().slice(0, 220),
          defaultPalette: ["indigo", "green", "wine", "slate", "night", "sand"].includes(body.defaultPalette)
            ? body.defaultPalette
            : cfg.settings.defaultPalette,
          syncIntervalMinutes: Math.max(5, Math.min(720, Number(body.syncIntervalMinutes) || cfg.settings.syncIntervalMinutes)),
          hourlyAuto: body.hourlyAuto !== false
        };
        const updated = saveAdminConfig({ ...cfg, settings: nextSettings });
        scheduleSyncTimer();
        return sendJson(res, 200, { ok: true, settings: updated.settings });
      }

      if (pathname === "/api/admin/headliners" && req.method === "PUT") {
        const body = await readJsonBody(req);
        if (!Array.isArray(body.headliners)) {
          return sendJson(res, 400, { error: "headliners array required" });
        }
        const saved = saveHeadliners(body.headliners);
        return sendJson(res, 200, { ok: true, headliners: saved });
      }

      if (pathname === "/api/admin/sources" && req.method === "PUT") {
        const body = await readJsonBody(req);
        const cfg = loadAdminConfig();
        const nextSources = Array.isArray(body.sources)
          ? body.sources
              .filter((s) => s && /^https?:\/\//i.test(String(s.url || "").trim()))
              .map((s, idx) => ({
                id: String(s.id || `custom_${idx + 1}`).slice(0, 40),
                name: String(s.name || s.portal || "Custom Portal").trim().slice(0, 80),
                portal: String(s.portal || "").trim().slice(0, 50),
                cat: String(s.cat || "kol").slice(0, 20),
                limit: Math.min(20, Math.max(1, Number(s.limit) || 8)),
                enabled: s.enabled !== false,
                url: String(s.url).trim().slice(0, 500)
              }))
          : cfg.sources;

        const nextQueries = Array.isArray(body.searchQueries)
          ? body.searchQueries
              .filter((q) => q && String(q.query || "").trim())
              .map((q, idx) => ({
                id: String(q.id || `sq_${idx + 1}`).slice(0, 40),
                query: String(q.query).trim().slice(0, 120),
                cat: String(q.cat || "kol").slice(0, 20),
                limit: Math.min(12, Math.max(1, Number(q.limit) || 5)),
                enabled: q.enabled !== false
              }))
          : cfg.searchQueries;

        const updated = saveAdminConfig({ ...cfg, sources: nextSources, searchQueries: nextQueries });
        const fresh = await runSync();
        return sendJson(res, 200, {
          ok: true,
          sources: updated.sources,
          searchQueries: updated.searchQueries,
          sourceStats: fresh?.sourceStats || [],
          totalItems: fresh?.totalCount || 0
        });
      }

      if (pathname === "/api/admin/sync" && req.method === "POST") {
        const fresh = await runSync();
        return sendJson(res, 200, {
          ok: true,
          totalItems: fresh?.totalCount || 0,
          generatedAt: fresh?.generatedAt || null,
          sourceStats: fresh?.sourceStats || []
        });
      }
    }

    // Static files from public/ (or API status JSON when deployed backend-only on Render)
    if (!PUBLIC_DIR) {
      if (pathname === "/" && req.method === "GET") {
        return sendJson(res, 200, {
          ok: true,
          service: "prohor-render-backend",
          endpoints: ["/api/health", "/api/config", "/api/news", "/api/markets", "/api/refresh", "/api/posts", "/api/admin/state"]
        });
      }
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("404 Not Found");
    }

    let target = pathname;
    if (pathname === "/") target = "/index.html";
    else if (pathname === "/admin" || pathname === "/admin/") target = "/admin.html";

    const safePath = path.normalize(path.join(PUBLIC_DIR, target));
    if (!safePath.startsWith(PUBLIC_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("404 Not Found");
    }

    const ext = path.extname(safePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    fs.createReadStream(safePath).pipe(res);
  } catch (err) {
    sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

loadInitialCache();
server.listen(PORT, () => {
  console.log(`[Prohor] Node.js server running at http://localhost:${PORT}`);
  console.log(`[Prohor] Admin Dashboard available at http://localhost:${PORT}/admin`);
  runSync().catch((e) => console.warn("[Prohor] Initial background sync error:", e.message));
  scheduleSyncTimer();
});
