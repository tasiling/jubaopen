// 玩家的問題回報和遊戲回饋
//   POST   /api/feedback            任何玩家：送出一則（文字，可以附一張截圖）
//   GET    /api/feedback            管理員：全部回報（不含截圖）
//   GET    /api/feedback/count      管理員：還沒處理的有幾則
//   GET    /api/feedback/img/<id>   管理員：那一則附的截圖
//   POST   /api/feedback/<id>       管理員：標成處理過／改回未處理
//   DELETE /api/feedback/<id>       管理員：刪掉
// 管理員沿用曲庫管理的登入（auth.js），憑證放在 Authorization 標頭。資料存在 library.js 的另一個實例
import { verifyAdmin } from "./auth.js";
import { kind } from "./photo.js";
import { say } from "./util.js";

const box = (env) => env.LIB.get(env.LIB.idFromName("feedback"));
const TEXT = 2000, PIC = 220000, SIDE = 2000;
// 只留文字本身：去掉控制字元，截到指定長度
const clean = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, n);
// 一起送來的背景資料（哪一款、進度、裝置）：只收認得的欄位，每一欄都限制長度
const CTX = { mode: 24, status: 12, step: 40, round: 12, players: 6, bots: 6, room: 6, pid: 18, ver: 12, ua: 260, screen: 24, lag: 8, lang: 16, app: 6, where: 12 };
function context(c) {
  const o = {};
  if (!c || typeof c !== "object") return o;
  for (const k in CTX) if (c[k] != null && c[k] !== "") o[k] = clean(c[k], CTX[k]);
  if (Array.isArray(c.errs)) o.errs = c.errs.slice(0, 5).map((x) => clean(x, 220)).filter(Boolean);
  return o;
}

export async function feedbackRequest(req, env, u, gate, sameSite) {
  const rest = u.pathname.slice("/api/feedback".length).replace(/^\//, "");
  if (req.method === "POST" && !rest) {
    if (!sameSite(req, u)) return say({ error: "來源不符" }, 403);
    if (Number(req.headers.get("content-length") || 0) > 330000) return say({ error: "內容太大，截圖請換一張小一點的" }, 413);
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return say({ error: "資料不完整" }, 400);
    const text = clean(b.text, TEXT);
    if (text.length < 2) return say({ error: "請寫下發生了什麼事，或你的想法" }, 400);
    let img = null;
    if (b.img != null && b.img !== "") {
      if (typeof b.img !== "string" || b.img.length > (PIC * 4) / 3 + 8 || !/^[\w+/]+={0,2}$/.test(b.img)) return say({ error: "截圖的資料不完整，請重新選一次" }, 400);
      let bytes;
      try { bytes = Uint8Array.from(atob(b.img), (c) => c.charCodeAt(0)); } catch (e) { return say({ error: "截圖的資料不完整，請重新選一次" }, 400); }
      const k = bytes.length <= PIC && kind(bytes); // 看檔案內容判斷，不相信送來的人說的
      if (!k || !k.w || !k.h || k.w > SIDE || k.h > SIDE) return say({ error: "這張截圖的格式不對，請重新選一次" }, 400);
      img = { type: k.type, b: bytes };
    }
    if (!(await gate(env, req, "fb", 5, 600)) || !(await gate(env, req, "fbday", 40, 86400))) return say({ error: "回報得太頻繁了，請過幾分鐘再送" }, 429);
    const rec = { kind: b.kind === "idea" ? "idea" : "bug", game: /^[a-z0-9]{1,24}$/.test(b.game || "") ? b.game : "", gameName: clean(b.gameName, 30), name: clean(b.name, 20), text, ctx: context(b.ctx) };
    return say({ ok: true, id: await box(env).fbAdd(rec, img) });
  }
  // 以下都要管理員登入
  if (!(await gate(env, req, "fbadm", 240, 60))) return say({ error: "查詢太頻繁，請稍後再試" }, 429);
  const admin = await verifyAdmin((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), env);
  if (!admin.ok) return say({ error: admin.why || "請先登入管理員" }, 401);
  const B = box(env);
  if (req.method === "GET" && !rest) { const list = await B.fbList(); return say({ list, open: list.filter((x) => x.state === "open").length }); }
  if (req.method === "GET" && rest === "count") return say({ open: await B.fbOpen() });
  const pic = /^img\/(f[a-z0-9]{6,20})$/.exec(rest);
  if (req.method === "GET" && pic) {
    const p = await B.fbPic(pic[1]);
    if (!p) return new Response("沒有這張截圖", { status: 404, headers: { "cache-control": "no-store" } });
    return new Response(p.b, { headers: { "content-type": p.type, "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "cross-origin-resource-policy": "same-origin", "x-robots-tag": "noindex" } });
  }
  if (!/^f[a-z0-9]{6,20}$/.test(rest)) return say({ error: "不支援" }, 405);
  if (!sameSite(req, u)) return say({ error: "來源不符" }, 403);
  if (req.method === "POST") { const b = await req.json().catch(() => null); return say({ ok: await B.fbSet(rest, b && b.state) }); }
  if (req.method === "DELETE") return say({ ok: await B.fbDel(rest) });
  return say({ error: "不支援" }, 405);
}
