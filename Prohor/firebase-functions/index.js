"use strict";

const { onRequest } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const express = require("express");
const cors = require("cors");
const { aggregateAll, fetchMarkets } = require("./aggregator");

admin.initializeApp();
const db = admin.firestore();

const CACHE_DOC = db.collection("prohor_cache").doc("latest");
const POSTS_COL = db.collection("prohor_posts");
const CACHE_TTL_MS = 55 * 60 * 1000;

async function getOrRefreshCache(force = false) {
  if (!force) {
    try {
      const snap = await CACHE_DOC.get();
      if (snap.exists) {
        const data = snap.data();
        if (data && Date.now() - Number(data.generatedAtMs || 0) < CACHE_TTL_MS) {
          return data;
        }
      }
    } catch (err) {
      console.warn("Firestore read skipped:", err.message);
    }
  }

  const fresh = await aggregateAll();
  try {
    await CACHE_DOC.set(fresh);
  } catch (err) {
    console.warn("Firestore cache write failed:", err.message);
  }
  return fresh;
}

async function listUserPosts() {
  try {
    const snap = await POSTS_COL.orderBy("ts", "desc").limit(100).get();
    return snap.docs.map((d) => d.data());
  } catch {
    return [];
  }
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (_req, res) => {
  res.json({ ok: true, service: "prohor-firebase-functions", region: "asia-south1" });
});

app.get("/api/news", async (_req, res) => {
  try {
    const [cache, posts] = await Promise.all([getOrRefreshCache(false), listUserPosts()]);
    res.set("Cache-Control", "no-store");
    res.json({ ...cache, items: [...posts, ...(cache.items || [])] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/markets", async (_req, res) => {
  try {
    const cache = await getOrRefreshCache(false);
    res.set("Cache-Control", "no-store");
    res.json(cache.markets || (await fetchMarkets(new Date())));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/refresh", async (_req, res) => {
  try {
    const [fresh, posts] = await Promise.all([getOrRefreshCache(true), listUserPosts()]);
    res.set("Cache-Control", "no-store");
    res.json({ ...fresh, items: [...posts, ...(fresh.items || [])] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/posts", async (_req, res) => {
  res.json({ posts: await listUserPosts() });
});

app.post("/api/posts", async (req, res) => {
  const body = req.body || {};
  if (!body.title || !body.body) {
    return res.status(400).json({ error: "title and body are required" });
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
  await POSTS_COL.doc(post.id).set(post);
  res.status(201).json(post);
});

app.delete("/api/posts/:id", async (req, res) => {
  const id = String(req.params.id || "");
  if (id) await POSTS_COL.doc(id).delete();
  res.json({ deleted: id });
});

exports.api = onRequest({ region: "asia-south1", memory: "256MiB", timeoutSeconds: 60 }, app);

exports.hourlySync = onSchedule(
  { schedule: "every 60 minutes", timeZone: "Asia/Kolkata", region: "asia-south1", memory: "256MiB" },
  async () => {
    await getOrRefreshCache(true);
  }
);
