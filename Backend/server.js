"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { aggregateAll, fetchMarkets } = require("./lib/aggregator");

const PORT = Number(process.env.PORT || 8090);
const PUBLIC_DIR = fs.existsSync(path.join(__dirname, "public"))
  ? path.join(__dirname, "public")
  : path.join(__dirname, "..", "frontend");
const DATA_DIR = path.join(PUBLIC_DIR, "data");
const FEED_JSON = path.join(DATA_DIR, "news-feed.json");
const FEED_JS = path.join(DATA_DIR, "news-feed.js");
const POSTS_JSON = path.join(__dirname, "data-posts.json");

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

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function loadInitialCache() {
  try {
    if (fs.existsSync(FEED_JSON)) {
      cache = JSON.parse(fs.readFileSync(FEED_JSON, "utf8"));
    }
  } catch (err) {
    console.warn("[Prohor] Could not read cached snapshot:", err.message);
  }
}

function loadPosts() {
  try {
    if (fs.existsSync(POSTS_JSON)) {
      const parsed = JSON.parse(fs.readFileSync(POSTS_JSON, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

function savePosts(posts) {
  fs.writeFileSync(POSTS_JSON, JSON.stringify(posts, null, 2), "utf8");
}

async function runSync() {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      const payload = await aggregateAll();
      cache = payload;
      ensureDir(DATA_DIR);
      const jsonStr = JSON.stringify(payload, null, 2);
      fs.writeFileSync(FEED_JSON, jsonStr, "utf8");
      fs.writeFileSync(FEED_JS, `window.__PROHOR_LIVE_DATA__ = ${jsonStr};\n`, "utf8");
      console.log(`[Prohor] Synced ${payload.totalCount} stories + live markets at ${payload.generatedAt}`);
      return payload;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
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
      "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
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
        hasMarkets: Boolean(cache?.markets)
      });
    }

    if (pathname === "/api/news" && req.method === "GET") {
      if (!cache) await runSync();
      const posts = loadPosts();
      const merged = {
        ...cache,
        items: [...posts, ...(cache?.items || [])]
      };
      return sendJson(res, 200, merged);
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
      const id = decodeURIComponent(pathname.slice("/api/posts/".length));
      const posts = loadPosts().filter((p) => p.id !== id);
      savePosts(posts);
      return sendJson(res, 200, { deleted: id });
    }

    // Static files from public/
    const target = pathname === "/" ? "/index.html" : pathname;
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
  runSync().catch((e) => console.warn("[Prohor] Initial background sync error:", e.message));
  setInterval(() => {
    runSync().catch((e) => console.warn("[Prohor] Hourly sync error:", e.message));
  }, 60 * 60 * 1000);
});
