"use strict";

const { aggregateAll } = require("../lib/aggregator");

module.exports = async (_req, res) => {
  try {
    const data = await aggregateAll();
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message || "Refresh failed" });
  }
};
