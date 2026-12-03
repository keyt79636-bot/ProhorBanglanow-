import { aggregateAll } from "../_lib/aggregator.js";

export async function onRequestPost() {
  try {
    const data = await aggregateAll();
    return Response.json(data, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (err) {
    return Response.json({ error: err.message || "Refresh failed" }, { status: 500 });
  }
}

export async function onRequestGet() {
  return onRequestPost();
}
