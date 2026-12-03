"use strict";

const { aggregateAll } = require("../../lib/aggregator");

exports.handler = async () => {
  try {
    const data = await aggregateAll();
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=600"
      },
      body: JSON.stringify(data)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ error: err.message || "Aggregation failed" })
    };
  }
};
