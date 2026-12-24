// 歌曲資料：自己加的歌（songs）、查到的試聽（previews）、學到的旋律（melodies）、歌詞索引（kwidx）、歌手快取（am）
// 一筆一列存在 SQLite。寫入只有兩種來源：遊戲房間（伺服器自己查到的），和登入後的曲庫管理員
import { DurableObject } from "cloudflare:workers";
import { verifyAdmin } from "./auth.js";
import { say } from "./util.js";

// 一筆資料放在第幾層：songs/<id> 是一筆，kwidx/w/<檔名> 是一筆，kwidx/meta 是一筆
function split(path) {
  const p = String(path || "").split("/").filter(Boolean);
  if (p.some((x) => x.length > 80 || !/^[\w\-~.]+$/.test(x))) return null;
  if (!["songs", "previews", "melodies", "kwidx", "am"].includes(p[0])) return null;
  const n = p[0] === "kwidx" && (p[1] === "w" || p[1] === "work") ? 3 : 2;
  return { parts: p, row: p.length >= n ? p.slice(0, n).join("/") : null, rest: p.slice(n) };
}
const put = (o, ks, v) => { let c = o; for (let i = 0; i < ks.length - 1; i++) c = c[ks[i]] && typeof c[ks[i]] === "object" ? c[ks[i]] : (c[ks[i]] = {}); if (v === null) delete c[ks[ks.length - 1]]; else c[ks[ks.length - 1]] = v; };
const dig = (o, ks) => ks.reduce((c, k) => (c && typeof c === "object" ? c[k] : undefined), o);

export class Library extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.hits = new Map();
    this.ready = false;
  }
  init() {
    if (this.ready) return;
    this.sql = this.ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID");
    this.ready = true;
  }
  // 次數限制用（另外幾個實例，不碰資料庫）
  hit(key, limit, sec) {
    const now = Date.now(), h = this.hits.get(key);
    if (this.hits.size > 5000) for (const [k, x] of this.hits) if (x.end < now) this.hits.delete(k);
    if (!h || h.end < now) { this.hits.set(key, { n: 1, end: now + sec * 1000 }); return true; }
    return ++h.n <= limit;
  }
  // 第一次使用：把 Firebase 上原本的自訂歌曲、試聽、旋律搬過來（那邊本來就是公開可讀的）
  async import() {
    this.init();
    if (this.importing) return this.importing;
    if (this.sql.exec("SELECT 1 FROM kv WHERE k = '_imported'").toArray().length) return;
    const base = this.env.IMPORT_FROM;
    if (!base) return;
    return (this.importing = (async () => {
      try {
        const got = await Promise.all(["songs", "previews", "melodies", "kwidx"].map(async (n) => {
          const r = await fetch(base.replace(/\/+$/, "") + "/" + n + ".json");
          if (!r.ok) throw new Error(n + " " + r.status);
          return [n, await r.json()];
        }));
        let c = 0;
        const add = (k, v) => { if (!split(k)) return; this.sql.exec("INSERT OR IGNORE INTO kv VALUES (?, ?)", k, JSON.stringify(v)); c++; };
        for (const [n, d] of got) for (const id in d || {}) {
          if (n === "kwidx" && (id === "w" || id === "work")) for (const f in d[id]) add(n + "/" + id + "/" + f, d[id][f]); // 歌詞索引一個檔案一列
          else add(n + "/" + id, d[id]);
        }
        this.sql.exec("INSERT OR REPLACE INTO kv VALUES ('_imported', ?)", JSON.stringify({ at: Date.now(), n: c }));
      } catch (e) { console.error("匯入失敗，下次再試", e.message); }
      this.importing = null;
    })());
  }
  async read(path) {
    const s = split(path);
    if (!s) return null;
    await this.import();
    if (s.row) {
      const r = this.sql.exec("SELECT v FROM kv WHERE k = ?", s.row).toArray()[0];
      const v = r ? JSON.parse(r.v) : null, d = s.rest.length ? dig(v, s.rest) : v;
      return d === undefined ? null : d;
    }
    const pre = s.parts.join("/") + "/", out = {};
    for (const r of this.sql.exec("SELECT k, v FROM kv WHERE k >= ? AND k < ?", pre, pre + "\uffff")) put(out, r.k.slice(pre.length).split("/"), JSON.parse(r.v));
    return Object.keys(out).length ? out : null;
  }
  // 以 JSON 字串回傳，房間那邊再解析（資料大，省一次複製）
  async readText(path) { return JSON.stringify(await this.read(path)); }
  async write(path, v) {
    const s = split(path);
    if (!s) throw new Error("路徑不對");
    await this.import();
    if (!s.row) {
      const pre = s.parts.join("/") + "/";
      this.sql.exec("DELETE FROM kv WHERE k >= ? AND k < ?", pre, pre + "\uffff");
      for (const id in v || {}) await this.write(pre + id, v[id]);
      return v;
    }
    let d = v;
    if (s.rest.length) { d = (await this.read(s.row)) || {}; if (typeof d !== "object") d = {}; put(d, s.rest, v); }
    if (d === null || (typeof d === "object" && !Object.keys(d).length)) this.sql.exec("DELETE FROM kv WHERE k = ?", s.row);
    else {
      const t = JSON.stringify(d);
      if (t.length > 1800000) throw new Error("資料太大");
      this.sql.exec("INSERT OR REPLACE INTO kv VALUES (?, ?)", s.row, t);
    }
    return v;
  }
  async merge(path, o) { for (const k in o || {}) await this.write(path + "/" + k, o[k]); return o; }
  // 房間寫入：已經有的不蓋掉，內容也要對
  async learn(path, v) {
    const s = split(path);
    if (!s || !s.row || typeof v !== "string" || v.length > 20000) return false;
    if (s.parts[0] === "songs") { if (s.rest.join() !== "melody" || !(await this.read(s.row))) return false; }
    else if (s.rest.length || !["previews", "melodies", "am"].includes(s.parts[0])) return false;
    if (s.parts[0] !== "am" && (await this.read(path)) !== null) return false;
    if (s.parts[0] === "am" && this.sql.exec("SELECT COUNT(*) n FROM kv WHERE k >= 'am/' AND k < 'am/\uffff'").one().n > 1500) this.sql.exec("DELETE FROM kv WHERE k >= 'am/' AND k < 'am/\uffff'");
    await this.write(path, v);
    return true;
  }
}

export const lib = (env) => env.LIB.get(env.LIB.idFromName("songs"));

// 曲庫管理頁用的讀寫，網址和格式與 Firebase 的 REST 相同（net.js 不用改）
export async function dbRequest(req, env, u) {
  const path = decodeURIComponent(u.pathname.slice(4)).replace(/\.json$/, ""), s = split(path), L = lib(env);
  if (!s || s.parts[0] === "am") return say({ error: "Permission denied" }, 401);
  const auth = u.searchParams.get("auth"), admin = auth ? await verifyAdmin(auth, env) : { ok: false };
  if (req.method === "GET") {
    if (admin.ok) return say(await L.read(path));
    if (path !== "songs") return say({ error: "Permission denied" }, 401);
    // 沒登入：只給歌名和歌手（房主挑歌手用），不給歌詞答案
    const d = (await L.read("songs")) || {}, out = {};
    for (const id in d) out[id] = { title: d[id].title || "", artist: d[id].artist || "", preview: d[id].preview ? "1" : "" };
    return say(out);
  }
  if (!admin.ok) return say({ error: admin.why || "Permission denied" }, 401);
  if (Number(req.headers.get("content-length") || 0) > 4000000) return say({ error: "資料太大" }, 413);
  const body = req.method === "DELETE" ? null : await req.json();
  if (req.method === "PUT") return say(await L.write(path, body));
  if (req.method === "PATCH") return say(await L.merge(path, body));
  if (req.method === "DELETE") { await L.write(path, null); return say(null); }
  if (req.method === "POST") { const id = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await L.write(path + "/" + id, body); return say({ name: id }); }
  return say({ error: "不支援" }, 405);
}
