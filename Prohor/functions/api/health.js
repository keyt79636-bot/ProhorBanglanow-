export async function onRequestGet() {
  return Response.json(
    { ok: true, service: "prohor-cloudflare-pages", timestamp: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } }
  );
}
