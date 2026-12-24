// 只有測試站（env.TEST 有設定）才會用到：e2e 測試看房間資料、快轉計時、假的 Apple／歌詞服務。正式站沒有設定 TEST，這些入口都不存在
import { lib } from "./library.js";
export async function handle(req, env, u) {
  const p = u.pathname;
  const room = (c) => env.ROOM.get(env.ROOM.idFromName(c));
  if (p.startsWith("/_test/")) {
    try { return Response.json(await room(u.searchParams.get("room")).test(p.slice(7), await req.text())); } catch (e) { return new Response(String(e && e.message || e), { status: 500 }); }
  }
  const m = /^\/rooms\/(\d+)(?:\/(.*?))?(?:\.json)?$/.exec(p);
  if (m) return Response.json(await room(m[1]).test("peek", m[2] || ""));
  if (p === "/_reset") { await lib(env).write("previews", {}); await lib(env).write("melodies", {}); await lib(env).write("songs", {}); await lib(env).write("kwidx", {}); await lib(env).write("am", {}); }
  if (/^\/(songs|previews|melodies|kwidx)(\/.*)?\.json$/.test(p) && req.method === "GET") return Response.json(await lib(env).read(p.slice(1, -5)));
  if (/^\/(_|itunes|deezer|auth|token|lrclib|preview|jwks|dz)/.test(p)) {
    const r = await fetch(env.TEST_FAKE + p + u.search, { method: req.method, headers: req.headers, body: /^(GET|HEAD)$/.test(req.method) ? undefined : await req.text(), redirect: "manual" });
    if (!/json|javascript/.test(r.headers.get("content-type") || "")) return r;
    return new Response((await r.text()).replaceAll(env.TEST_FAKE, u.origin), { status: r.status, headers: { "content-type": r.headers.get("content-type") } });
  }
  return null;
}
