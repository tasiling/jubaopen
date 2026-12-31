// 娛樂聚寶盆伺服器（Cloudflare Workers）
//   /            網頁和圖片：直接由 Cloudflare 送出，不經過這支程式
//   /api/room    開新房間
//   /ws?room=    進房間（WebSocket），裁判在 room.js
//   /hall/av/u/<房號>/<代號>  玩家自己上傳的頭像（photo.js、room.js 的 takePic）
//   /db/…        歌曲資料（library.js）：玩家只能讀歌名歌手；曲庫管理頁登入後才能改
//   /api/feedback  玩家的問題回報和遊戲回饋（feedback.js）：誰都能送，管理員登入後才能看
import { GameRoom } from "./room.js";
import { Library, dbRequest } from "./library.js";
import { pidOf, goodKey, say } from "./util.js";
import { CODE } from "./photo.js";
import { feedbackRequest } from "./feedback.js";
export { GameRoom, Library };

// 同一個網址來源的次數限制：Durable Object 只有一個，全世界共用同一份計數
async function gate(env, req, what, limit, sec) {
  if (env.TEST && !JSON.parse(env.TEST).gate) return true;
  const ip = req.headers.get("cf-connecting-ip") || "local";
  return env.LIB.get(env.LIB.idFromName("gate-" + (await pidOf(ip)).slice(0, 3))).hit(what + "|" + ip, limit, sec);
}
// 只接受自己網站開的頁面（別的網站不能借用這個伺服器）
function sameSite(req, u) {
  const o = req.headers.get("origin");
  return !!o && o === u.origin;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    try {
      if (env.TEST) { const t = await (await import("./test.js")).handle(req, env, u); if (t) return t; }
      if (u.pathname === "/ws") {
        const code = u.searchParams.get("room") || "";
        if (req.headers.get("upgrade") !== "websocket") return say({ error: "只接受連線" }, 426);
        if (!sameSite(req, u)) return say({ error: "來源不符" }, 403);
        if (!/^\d{6}$/.test(code)) return say({ error: "房號是六位數字" }, 400);
        if (!(await gate(env, req, "ws", 60, 60))) return say({ error: "連線太頻繁，請稍後再試" }, 429);
        return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req);
      }
      if (u.pathname === "/api/room") {
        if (req.method !== "POST" || !sameSite(req, u)) return say({ error: "來源不符" }, 403);
        if (Number(req.headers.get("content-length") || 0) > 4000) return say({ error: "資料太大" }, 413);
        const b = await req.json().catch(() => null);
        if (!b || !goodKey(b.k)) return say({ error: "資料不完整" }, 400);
        if (!(await gate(env, req, "new", 8, 60)) || !(await gate(env, req, "day", 120, 86400))) return say({ error: "開房間太頻繁，請稍後再試" }, 429);
        const pid = await pidOf(b.k);
        for (let i = 0; i < 6; i++) {
          const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
          const r = await env.ROOM.get(env.ROOM.idFromName(code)).create({ code, pid, name: String(b.name || ""), mode: String(b.mode || ""), demo: b.demo === true, av: String(b.av || "").slice(0, 20), pace: String(b.pace || "").slice(0, 10) });
          if (r.ok) return say({ code, pid });
          if (r.error) return say({ error: r.error }, 400);
        }
        return say({ error: "目前房間太多，請稍後再試" }, 503);
      }
      if (u.pathname === "/api/feedback" || u.pathname.startsWith("/api/feedback/")) return feedbackRequest(req, env, u, gate, sameSite);
      const ph = CODE.exec(u.pathname);
      if (ph) {
        if (req.method !== "GET") return say({ error: "不支援" }, 405);
        if (!(await gate(env, req, "pic", 300, 60))) return say({ error: "查詢太頻繁，請稍後再試" }, 429);
        const p = await env.ROOM.get(env.ROOM.idFromName(ph[1])).pic(ph[2]);
        if (!p) return new Response("沒有這張照片", { status: 404, headers: { "cache-control": "no-store" } });
        // 同一個代號永遠是同一張圖，瀏覽器可以留著；private：只留在看過的那台裝置，不留在 Cloudflare
        return new Response(p.b, { headers: { "content-type": p.type, "cache-control": "private, max-age=86400, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "cross-origin-resource-policy": "same-origin", "x-robots-tag": "noindex" } });
      }
      if (u.pathname.startsWith("/db/")) {
        if (!(await gate(env, req, "db", 600, 60))) return say({ error: "查詢太頻繁，請稍後再試" }, 429);
        return dbRequest(req, env, u);
      }
      return env.ASSETS.fetch(req);
    } catch (e) {
      console.error(e && e.stack || e);
      return say({ error: "伺服器發生錯誤" }, 500);
    }
  },
};
