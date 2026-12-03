"use strict";

module.exports = async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ ok: true, service: "prohor-vercel-api", timestamp: new Date().toISOString() });
};
