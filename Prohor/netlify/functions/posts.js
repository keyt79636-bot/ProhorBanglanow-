"use strict";

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (event.httpMethod === "GET") {
    return { statusCode: 200, headers, body: JSON.stringify({ posts: [] }) };
  }

  if (event.httpMethod === "POST") {
    try {
      const body = JSON.parse(event.body || "{}");
      if (!body.title || !body.body) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: "title and body are required" }) };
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
      return { statusCode: 201, headers, body: JSON.stringify(post) };
    } catch {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON body" }) };
    }
  }

  if (event.httpMethod === "DELETE") {
    return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
  }

  return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
};
