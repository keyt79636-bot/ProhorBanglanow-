"use strict";

const { fetchMarkets } = require("../lib/aggregator");

module.exports = async (_req, res) => {
  try {
    const markets = await fetchMarkets(new Date());
    res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=600");
    res.status(200).json(markets);
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to fetch markets" });
  }
};
