"use strict";

const { fetchMarkets } = require("../../lib/aggregator");

exports.handler = async () => {
  try {
    const markets = await fetchMarkets(new Date());
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=120, s-maxage=180"
      },
      body: JSON.stringify(markets)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ error: err.message || "Market fetch failed" })
    };
  }
};
