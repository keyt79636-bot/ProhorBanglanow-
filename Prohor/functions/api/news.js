import { aggregateAll } from "../_lib/aggregator.js";

export async function onRequestGet() {
  try {
    const data = await aggregateAll();
    return Response.json(data, {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=600" }
    });
  } catch (err) {
    return Response.json({ error: err.message || "Aggregation failed" }, { status: 500 });
  }
}
