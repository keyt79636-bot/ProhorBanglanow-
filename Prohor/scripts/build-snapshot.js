"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { aggregateAll } = require("../lib/aggregator");

(async () => {
  const dataDir = path.join(__dirname, "..", "public", "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const payload = await aggregateAll();
  const json = JSON.stringify(payload, null, 2);
  fs.writeFileSync(path.join(dataDir, "news-feed.json"), json, "utf8");
  fs.writeFileSync(path.join(dataDir, "news-feed.js"), `window.__PROHOR_LIVE_DATA__ = ${json};\n`, "utf8");
  console.log(`[Prohor] Built snapshot: ${payload.totalCount} stories, EFX=$${payload.markets?.equifax?.price}`);
})().catch((err) => {
  console.warn("[Prohor] Build snapshot skipped (keeping existing snapshot):", err.message);
});
