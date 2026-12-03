import { fetchMarkets } from "../_lib/aggregator.js";

export async function onRequestGet() {
  try {
    const markets = await fetchMarkets(new Date());
    return Response.json(markets, {
      headers: { "Cache-Control": "public, max-age=120, s-maxage=180" }
    });
  } catch (err) {
    return Response.json({ error: err.message || "Market fetch failed" }, { status: 500 });
  }
}
