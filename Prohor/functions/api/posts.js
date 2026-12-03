export async function onRequestGet() {
  return Response.json({ posts: [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function onRequestPost({ request }) {
  try {
    const body = await request.json();
    if (!body?.title || !body?.body) {
      return Response.json({ error: "title and body are required" }, { status: 400 });
    }
    return Response.json(
      {
        id: "user_" + Date.now(),
        cat: String(body.cat || "kol").slice(0, 20),
        kind: String(body.kind || "news").slice(0, 20),
        title: String(body.title).trim().slice(0, 140),
        dek: String(body.dek || "").trim().slice(0, 200),
        body: String(body.body).trim().slice(0, 8000),
        by: String(body.by || "পাঠক প্রতিবেদক").trim().slice(0, 50),
        source: "আপনার প্রকাশনা",
        tag: String(body.tag || "পাঠকের কলম").trim().slice(0, 32),
        url: "",
        ts: Number(body.ts) || Date.now(),
        hot: true,
        isLive: false
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}

export async function onRequestDelete() {
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
