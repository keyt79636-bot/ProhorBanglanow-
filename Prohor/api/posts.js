"use strict";

// Stateless serverless endpoint for reader posts on Vercel
// (Browser localStorage retains user posts; attach KV/Firestore for shared persistence)
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    return res.status(200).json({ posts: [] });
  }
  if (req.method === "POST") {
    const body = req.body || {};
    if (!body.title || !body.body) {
      return res.status(400).json({ error: "title and body are required" });
    }
    return res.status(201).json({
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
    });
  }
  if (req.method === "DELETE") {
    return res.status(200).json({ deleted: req.query?.id || null });
  }
  return res.status(405).json({ error: "Method not allowed" });
};
