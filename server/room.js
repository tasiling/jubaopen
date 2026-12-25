// 一間房一個裁判：發牌、判定、電腦玩家、計時都在這裡執行（規則和原本房主瀏覽器裡的是同一份，src/）。
// 每位玩家只會收到自己的畫面。沒有人在線上就存檔休息，不佔額度；六小時沒人回來就整間刪掉
import { DurableObject } from "cloudflare:workers";
import makeRules from "./gen/rules.js";
import BANK from "./gen/bank.js";
import * as OpenCC from "opencc-js";
import { lib } from "./library.js";
import { pidOf, goodKey } from "./util.js";
import { isUp, check } from "./photo.js";

const HOUR = 3600000, KEEP = 6 * HOUR, IDLE = 45 * 60000, MAX_MSG = 40000;
const APP = "jubaopen/1.0 (https://jubaopen.joytrove.workers.dev)"; // 歌詞庫要求程式報上名字
const OK_AUDIO = /^https:\/\/([\w-]+\.)*(itunes\.apple\.com|dzcdn\.net|mzstatic\.com)\//;

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.host = null; this.views = {}; this.pads = {}; this.finds = {}; this.findN = 0; this.seen = {}; this.actN = 0; this.appleBad = 0; this.appleSkip = 0;
    this.born = Date.now(); this.napMs = (env.TEST && JSON.parse(env.TEST).nap) || 180000;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "q"));
    ctx.blockConcurrencyWhile(async () => { this.info = (await ctx.storage.get("info")) || null; });
  }

  // ── 開房、還原 ──
  async create(o) {
    if (this.info) return { ok: false };
    this.info = { code: o.code, at: Date.now(), joined: { [o.pid]: Date.now() } };
    try {
      const h = this.makeHost(o.pid);
      const mode = o.mode === "kill" || o.mode === "relay" || o.mode === "guess" || this.rules.Room.modes[o.mode] ? o.mode : "kill";
      await h.init({ name: o.name, mode, demo: o.demo, av: o.av, pace: o.pace });
      this.host = h; h.me = "";
    } catch (e) {
      this.info = null; this.host = null;
      if (e instanceof this.rules.GameError) return { ok: false, error: e.message };
      throw e;
    }
    this.seen[o.pid] = Date.now();
    await this.ctx.storage.put("info", this.info);
    await this.save(true);
    await this.ctx.storage.setAlarm(Date.now() + KEEP);
    this.sleepSoon();
    return { ok: true };
  }
  async load() {
    if (this.host || !this.info) return this.host;
    if (this.loading) return this.loading;
    return (this.loading = (async () => {
      const s = this.ctx.storage, snap = await s.get("engine"), pads = await s.get("pads");
      if (!snap) { this.info = null; return null; }
      if (pads) this.pads = JSON.parse(pads);
      const h = this.makeHost("");
      await h.init(null, JSON.parse(snap));
      this.host = h;
      return h;
    })().finally(() => { this.loading = null; }));
  }

  makeHost(pid) {
    const env = this.env, self = this, store = {};
    const cfg = { firebaseUrl: "https://lib.internal", bankUrl: "bank.json", ownBase: "" };
    if (env.TEST) Object.assign(cfg, JSON.parse(env.TEST));
    const shim = {
      fetch: (u, o) => this.net(String(u && u.url || u), o),
      jsonp: (u, ms) => this.lookup(u, ms),
      localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); if (k.startsWith("mk_am_")) lib(env).learn("am/" + enc(k.slice(6)), String(v)).catch(() => {}); }, removeItem: (k) => { delete store[k]; }, key: (i) => Object.keys(store)[i] || null, get length() { return Object.keys(store).length; } },
    };
    const w = { MK_CONFIG: cfg, fetch: shim.fetch, OpenCC };
    this.rules = makeRules(w, shim);
    const { MKHost, FB } = this.rules, fb = new FB("", "");
    // 房間資料留在這裡，不進資料庫；共用的歌曲資料交給 library.js
    fb.now = () => Date.now();
    fb.get = async (p) => (/^(previews|melodies|songs)$/.test(p) ? JSON.parse(await lib(env).readText(p)) : null);
    fb.put = async (p, v) => { await lib(env).learn(p, v); return v; };
    fb.patch = async (p, v) => { if (p === "rooms/" + self.info.code) self.publish(v); return v; };
    fb.del = async (p) => { const m = /\/canvas(?:\/(.+))?$/.exec(p); if (m) self.wipe(m[1]); return null; };
    fb.post = async () => null;
    fb.listen = () => ({ close() {} });
    const h = new MKHost(fb, this.info.code, pid);
    h.server = true;
    const own = h.askLyrics;
    h.askLyrics = (u, want, who) => this.lyrics(u, want, who, own);
    h.lyMany = () => Date.now() < (this.lySlow || 0) ? 1 : Math.min(3, Math.max(1, this.sockets().filter((w) => tag(w).ly === 2).length)); // 一台裝置一次查一個，最多三台同時查。有裝置說被歌詞庫擋過，接下來一分鐘整間房一次只查一個（大家可能共用同一個 IP）
    h.loadArtist = async (n) => { const k = "mk_am_" + String(n).toLowerCase(); if (!store[k]) { const v = await lib(env).read("am/" + enc(k.slice(6))); if (typeof v === "string") store[k] = v; } };
    return h;
  }

  // ── 對外查資料 ──
  async net(u, o) {
    if (u.startsWith("https://lib.internal/")) { const d = await lib(this.env).read(u.slice(21).replace("?localhost/", "").replace(/\.json.*$/, "")); return Response.json(d); }
    if (u === "bank.json") return new Response(BANK);
    if (!/^https?:/.test(u)) return this.env.ASSETS.fetch("https://assets.local/" + u.replace(/^\/+/, ""));
    if (u.includes("/api/search?")) return this.words(u);
    return this.get(u, o);
  }
  async get(u, o, ms = 9000) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try { return await fetch(u, { method: (o && o.method) || "GET", signal: c.signal, headers: { accept: "application/json, */*", ...(o && o.name) } }); } finally { clearTimeout(t); }
  }
  // 歌詞庫的整份清單：先請裝置查（歌詞庫限制每個 IP 的次數，雲端主機的 IP 是很多網站共用的，常常一查就被擋），沒有再由伺服器查
  async words(u) {
    const dev = async (any) => {
      const ws = this.helper(any), s = (x) => (typeof x === "string" ? x.slice(0, 20000) : "");
      if (!ws) return null;
      try { const d = await this.ask(ws, { u }, 5000, true); return Response.json((Array.isArray(d.l) ? d.l : []).slice(0, 20).map((r) => ({ id: s(String(r && r.id)), trackName: s(r && r.trackName), artistName: s(r && r.artistName), plainLyrics: s(r && r.plainLyrics) }))); } catch (e) { return null; }
    };
    const a = await dev(); if (a) return a;
    let r = null;
    if (Date.now() >= (this.lrcUntil || 0)) {
      try { r = await this.get(u, { name: { "lrclib-client": APP, "user-agent": APP } }, 5000); } catch (e) {}
      if (r && r.ok) return r;
      if (r && r.status === 429) this.lrcUntil = Date.now() + Math.max(1, Number(r.headers.get("retry-after")) || 2) * 1000;
    }
    const b = await dev(true); if (b) return b;
    if (r) return r;
    throw new Error("連線被拒");
  }
  // 挑一台能幫忙查歌詞的裝置，大家輪流。剛才沒回應的先不找；any：都沒得挑時還是找它
  helper(any) {
    const now = Date.now(), all = this.sockets().filter((w) => tag(w).ly === 2 && now - this.sign(w) < 25000), good = all.filter((w) => !(w.mkNo > now)), list = good.length || !any ? good : all;
    if (list.length && now < (this.lySlow || 0)) return list[0]; // 要放慢的時候固定找同一台，由它自己控制間隔
    return list.length ? list[(this.lyN = (this.lyN || 0) + 1) % list.length] : null;
  }
  // 請一台裝置幫忙查。mark：它沒回應或連不上時，先停三十秒不找它
  ask(ws, m, ms, mark) {
    const i = ++this.findN;
    return new Promise((ok, no) => {
      const bad = (e) => { if (mark) ws.mkNo = Date.now() + 30000; no(e); };
      this.finds[i] = { ws, ok, no: bad, t: setTimeout(() => { delete this.finds[i]; bad(new Error("逾時")); }, ms) };
      send(ws, { t: "find", i, ...m });
    });
  }
  // 歌詞：歌詞填空一局要查幾十次。請房裡的裝置輪流查，挑出那一首的歌詞送回來；裝置連不上才走 words()
  async lyrics(u, want, who, own) {
    const ws = this.helper();
    if (ws) try { const d = await this.ask(ws, { u, w: want, a: who }, 11000, true); return typeof d.p === "string" && d.p ? { plainLyrics: d.p.slice(0, 20000) } : null; } catch (e) {}
    return own.call(this.host, u, want, who);
  }
  // Apple、Deezer 查歌：伺服器先查；雲端主機被 Apple 擋住時，請房裡一台裝置幫忙查（它本來就能查）
  async lookup(url, ms) {
    const u = String(url).replace(/([?&])output=jsonp(&|$)/, "$1").replace(/[?&]$/, ""), apple = u.includes("/search?term=") && !/deezer/.test(u);
    if (!(apple && Date.now() < this.appleSkip)) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 9000);
      try {
        const r = await fetch(u.replace("//search?", "/search?"), { signal: c.signal, headers: { accept: "application/json" } });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const d = JSON.parse(await r.text());
        if (apple) this.appleBad = 0;
        return clean(d, this.env.TEST);
      } catch (e) {
        if (apple && ++this.appleBad >= 2) { this.appleBad = 0; this.appleSkip = Date.now() + 10 * 60000; }
        if (!this.sockets().length) throw new Error("連線被拒");
      } finally { clearTimeout(t); }
    }
    const list = this.sockets();
    if (!list.length) throw new Error("連線被拒");
    const hostId = this.host && this.host.room.hostId, ws = list.find((x) => tag(x).pid === hostId) || list[0];
    return clean(await this.ask(ws, { u: url }, (ms || 9000) + 1500), this.env.TEST);
  }

  // ── 連線 ──
  sockets() { return this.ctx.getWebSockets().filter((w) => w.readyState === 1 && tag(w).pid); }
  async fetch(req) {
    const pair = new WebSocketPair(), ws = pair[1];
    if (this.ctx.getWebSockets().length >= 40) return new Response("房間連線太多", { status: 503 });
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({ pid: "", at: Date.now() });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  // 這條連線最後一次有動靜的時間
  sign(ws) { const t = this.ctx.getWebSocketAutoResponseTimestamp(ws); return Math.max(t ? t.getTime() : 0, ws.mkAt || 0, tag(ws).at || 0); }
  // 每條連線的速度限制：一秒補 25 次，最多累積 80 次；塞太多就斷線
  slow(ws, a, size) {
    const now = Date.now(), b = (ws.mkB = ws.mkB || { n: 80, at: now, over: 0 });
    b.n = Math.min(80, b.n + (now - b.at) * 0.025); b.at = now;
    b.n -= 1 + size / 8000;
    if (b.n >= 0) return false;
    b.n = 0;
    if (++b.over > 150) ws.close(4008, "太多訊息");
    return true;
  }
  async webSocketMessage(ws, msg) {
    const a = tag(ws);
    if (typeof msg !== "string") return ws.close(1003);
    ws.mkAt = Date.now();
    let m;
    const finding = a.pid && msg.startsWith('{"t":"found"');
    if (msg.length > (finding ? 300000 : MAX_MSG)) return ws.close(1009, "資料太大");
    if (!finding && this.slow(ws, a, msg.length)) return;
    try { m = JSON.parse(msg); } catch (e) { return ws.close(1007); }
    if (!m || typeof m !== "object") return;
    if (m.t === "hello") return this.hello(ws, a, m);
    if (!a.pid) return ws.close(1008);
    if (m.t === "clock") return send(ws, { t: "r", i: m.i, d: Date.now() });
    // 這台裝置量到的連線來回時間（毫秒）：搶快的遊戲用它決定要等多久（少報只會讓自己的訊號來不及，多報最多等到原本的上限）
    if (m.t === "lag") { const n = Number(m.ms); if (n >= 0 && n < 60000) { a.lag = Math.round(n); ws.serializeAttachment(a); } return; }
    if (m.t === "found") { const f = this.finds[m.i]; if (!f || f.ws !== ws) return; delete this.finds[m.i]; clearTimeout(f.t); if (m.busy) this.lySlow = Date.now() + 60000; return m.error || !m.d ? f.no(new Error("連線被拒")) : f.ok(m.d); }
    const h = await this.load();
    if (!h) return this.gone(ws);
    this.touched = Date.now();
    if (m.t === "pic") { const e = await this.takePic(a.pid, m.a, m.d); return send(ws, e ? { t: "r", i: m.i, error: e } : { t: "r", i: m.i, d: 1 }); }
    if (m.t === "act") {
      const o = m.o;
      if (!o || typeof o !== "object" || Array.isArray(o) || typeof o.t !== "string") return;
      o.pid = a.pid; o.ts = Date.now(); // 身分和時間由伺服器填，玩家送來的不算
      if (o.t === "join") return;
      if (o.t === "avatar" && isUp(o.av) && this.picOf(o.av) !== a.pid) return send(ws, { t: "err", error: "照片沒有傳成功，請再試一次" });
      this.lastAct = Date.now();
      h.room.lag = this.lag();
      h.onActions({ [String(1e9 + ++this.actN)]: o });
      if (/^(avatar|avReset|kick|leave)$/.test(o.t)) h.queue.then(() => this.sweepPics()).catch((e) => console.error(e));
      if (o.t === "leave") { delete this.seen[a.pid]; ws.serializeAttachment({ pid: "", at: 0 }); ws.close(1000); }
      this.wake();
      return;
    }
    return this.ink(ws, a.pid, m);
  }
  async hello(ws, a, m) {
    if (a.pid || !goodKey(m.k)) return ws.close(1008);
    const h = await this.load(), pid = await pidOf(m.k);
    if (!h) return this.gone(ws);
    const room = h.room, was = room.player(pid);
    let av = typeof m.av === "string" ? m.av.slice(0, 20) : "";
    if (isUp(av) && (await this.takePic(pid, av, m.pic))) av = ""; // 照片沒有跟著來：先給內建頭像
    if (!was || was.left) {
      // 斷線重連時已經不在名單上（例如被移出）：不要自動再加入
      if (!was && !m.fresh) { send(ws, { t: "no", error: h.rejected[pid] ? "房主把你移出房間了" : "你已經不在這個房間", gone: true }); return ws.close(4001); }
      await h.queue;
      await h.handle({ t: "join", pid, name: String(m.name || "").slice(0, 40), av });
      if (!room.player(pid)) { const n = h.notices[pid]; delete h.rejected[pid]; send(ws, { t: "no", error: (n && n.msg) || "無法加入房間" }); return ws.close(4001); }
      this.info.joined[pid] = this.info.joined[pid] || Date.now();
      this.ctx.storage.put("info", this.info);
    }
    const me = room.player(pid);
    if (me && isUp(me.av) && !this.picOf(me.av)) h.resetAv(pid); // 開房間的人照片沒有傳成功
    ws.serializeAttachment({ pid, at: Date.now(), ly: m.ly === 2 ? 2 : 0 }); // ly 是 2：這台裝置的網頁會照規定的速度幫忙查歌詞（舊版網頁不會，不要請它查）
    this.seen[pid] = Date.now(); this.touched = this.lastAct = Date.now();
    send(ws, { t: "hi", pid, now: Date.now() });
    if (this.views[pid] && was && !was.left) ws.send("V" + this.views[pid]);
    delete this.views[pid]; // 讓下面的更新一定會送一次最新畫面
    this.beat(true);
    this.wake();
  }
  // 線上每個人的連線延遲：all 表示每條連線都回報過了
  lag() { const L = this.sockets().map((w) => tag(w).lag); return { all: L.length > 0 && L.every((x) => x >= 0), max: Math.max(-1, ...L.filter((x) => x >= 0)) }; }
  gone(ws) { send(ws, { t: "no", error: "找不到這個房間，請確認房號", gone: true }); ws.close(4001); }
  webSocketClose(ws, code) { return this.bye(ws, code); }
  webSocketError(ws) { return this.bye(ws, 1011); }
  async bye(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {}
    const pid = tag(ws).pid;
    for (const i in this.finds) if (this.finds[i].ws === ws) { clearTimeout(this.finds[i].t); this.finds[i].no(new Error("連線被拒")); delete this.finds[i]; }
    if (!pid) return;
    if (!this.host) return; // 休息中：醒來時再算誰在線上
    this.seen[pid] = Date.now();
    clearTimeout(this.offT); this.offT = setTimeout(() => this.beat(), 26000); // 切換 App 很快會回來，二十五秒後才算離線
    this.sleepSoon();
  }

  // ── 玩家自己上傳的頭像：跟著房間存、跟著房間刪 ──
  picOf(code) { const p = this.info && this.info.pics && this.info.pics[code]; return p ? p.pid : ""; }
  async takePic(pid, code, d) { // 收下回傳空字串，不收就回傳原因
    if (!isUp(code)) return "照片的資料不完整，請再試一次";
    const own = this.picOf(code), room = this.host.room;
    if (own === pid) return "";
    if (own && room.players.some((p) => p.id === own && p.av === code)) return "房間裡已經有人用這張照片了，請換一張";
    if (room.status !== "lobby") return "遊戲開始後不能換頭像";
    const n = (this.picN = this.picN || {}), c = n[pid] && n[pid].end > Date.now() ? n[pid] : (n[pid] = { n: 0, end: Date.now() + 600000 });
    if (++c.n > 30) return "換照片太頻繁，請過幾分鐘再試";
    const p = await check(code, d);
    if (typeof p === "string") return p;
    await this.ctx.storage.put("pic/" + code, p);
    this.info.pics = this.info.pics || {}; this.info.pics[code] = { pid, at: Date.now() };
    await this.ctx.storage.put("info", this.info);
    await this.sweepPics(code);
    return "";
  }
  // 沒有人在用的照片就刪掉，離開的人的也刪掉。keep：剛收到、馬上要換上去的那一張；房裡的人剛傳的先等十五秒
  async sweepPics(keep) {
    const all = this.info && this.info.pics; if (!all || !this.host) return;
    const room = this.host.room, used = new Set(room.players.map((p) => p.av)), idle = Object.keys(all).filter((c) => !used.has(c) && c !== keep), gone = idle.filter((c) => !room.player(all[c].pid) || Date.now() - all[c].at > 15000);
    if (idle.length > gone.length) { clearTimeout(this.picT); this.picT = setTimeout(() => this.sweepPics().catch((e) => console.error(e)), 16000); }
    if (!gone.length) return;
    for (const c of gone) delete all[c];
    await this.ctx.storage.delete(gone.map((c) => "pic/" + c));
    await this.ctx.storage.put("info", this.info);
  }
  async pic(code) { return this.picOf(code) ? (await this.ctx.storage.get("pic/" + code)) || null : null; }

  // ── 畫板：只有輪到畫的人能畫，只有看得到這張圖的人能看 ──
  sees(pid, key) { const v = this.views[pid]; return typeof key === "string" && /^[\w-]{4,40}$/.test(key) && !!v && v.includes('"' + key + '"'); }
  draws(pid, key) {
    if (!this.sees(pid, key)) return false;
    const p = this.host.room.view(pid).party || {};
    return (p.canvas === key && p.drawer === pid) || !!(p.task && p.task.canvas === key && !p.task.done);
  }
  ink(ws, pid, m) {
    const re = (d, error) => { if (m.i) send(ws, error ? { t: "r", i: m.i, error } : { t: "r", i: m.i, d }); };
    const pad = this.pads[m.key];
    if (m.t === "sub") { const a = tag(ws); a.pad = m.key; ws.serializeAttachment(a); if (this.sees(pid, m.key)) send(ws, { t: "pad", key: m.key, all: pad || {} }); return; }
    if (m.t === "unsub") { const a = tag(ws); if (a.pad === m.key) { a.pad = ""; ws.serializeAttachment(a); } return; }
    if (m.t === "ink?") return this.sees(pid, m.key) ? re(pad || null) : re(null, "看不到這張圖");
    if (m.t !== "ink" && m.t !== "ink-") return;
    if (!this.draws(pid, m.key)) return re(null, "現在不能畫");
    if (m.t === "ink") {
      if (typeof m.s !== "string" || m.s.length > 8000 || !/^[a-z0-9]{1,8}\|#[0-9a-f]{3,8}\|[\d.]{1,6}\|[\d, ]+$/i.test(m.s)) return re(null, "筆畫格式不對");
      const p = pad || (this.pads[m.key] = {}), id = "k" + String(1e8 + (this.inkN = (this.inkN || Date.now() % 1e7) + 1));
      if (Object.keys(p).length >= 3000) return re(null, "這張圖的筆畫太多了，請先清除");
      p[id] = m.s; re(id); this.relay(ws, { t: "pad", key: m.key, id, s: m.s });
    } else if (m.id) { if (pad) delete pad[m.id]; re(null); this.relay(ws, { t: "pad", key: m.key, del: [String(m.id)] }); }
    else { this.pads[m.key] = {}; re(null); this.relay(ws, { t: "pad", key: m.key, clear: 1 }); }
    this.padsDirty = true; this.saveSoon();
  }
  relay(from, o) { const s = JSON.stringify(o); for (const w of this.sockets()) if (w !== from && tag(w).pad === o.key && this.sees(tag(w).pid, o.key)) try { w.send(s); } catch (e) {} }
  wipe(key) { if (key) delete this.pads[key]; else this.pads = {}; this.padsDirty = true; }

  // ── 把每個人的畫面送給他自己 ──
  publish(v) {
    if (v.engine) this.engine = v.engine;
    const by = {};
    for (const w of this.sockets()) (by[tag(w).pid] = by[tag(w).pid] || []).push(w);
    for (const k in v) {
      if (!k.startsWith("view/")) continue;
      const pid = k.slice(5), s = v[k];
      if (this.views[pid] === s) continue;
      this.views[pid] = s;
      for (const w of by[pid] || []) {
        try { w.send("V" + s); } catch (e) {}
        const a = tag(w);
        if (a.pad && a.padSent !== a.pad && this.sees(pid, a.pad)) { send(w, { t: "pad", key: a.pad, all: this.pads[a.pad] || {} }); a.padSent = a.pad; w.serializeAttachment(a); }
      }
      if (this.host && this.host.rejected[pid]) for (const w of by[pid] || []) { w.serializeAttachment({ pid: "", at: 0 }); w.close(4001); }
    }
    this.saveSoon();
  }
  // 誰在線上：有連線，或剛斷線不到二十五秒。房主離線或離開時，把房主的權限交給下一位在線上的人
  beat(force) {
    const h = this.host;
    if (!h || h.stopped) return;
    const now = Date.now(), room = h.room;
    for (const w of this.sockets()) {
      const id = tag(w).pid, s = this.sign(w);
      if (now - s < 25000) this.seen[id] = now; // 每十秒會報到一次；鎖屏的手機連線還掛著，但不會報到
      else if (now - s > 90000) w.close(4011, "很久沒有回應");
    }
    h.seen = {};
    for (const id in this.seen) h.seen[id] = { seen: this.seen[id], joined: this.info.joined[id] || 0 };
    const on = (p) => p && !p.left && now - (this.seen[p.id] || 0) < 25000;
    if (!on(room.player(room.hostId))) {
      const next = room.players.filter(on).sort((a, b) => (this.info.joined[a.id] || 0) - (this.info.joined[b.id] || 0))[0];
      if (next && next.id !== room.hostId) { room.hostId = next.id; room.addLog("房主換成 " + next.name); force = true; }
    }
    if (force) h.dirty = true;
    h.beat();
  }

  // ── 計時與休息 ──
  // 遊戲進行中每五秒檢查一次；在房間裡等人時不用計時器，伺服器可以休息，有人動作才醒
  wake() {
    const h = this.host;
    if (!h) return;
    clearTimeout(this.sleepT); this.sleepT = null;
    if (!this.pulse) this.pulse = setInterval(() => this.tick(), 5000);
  }
  tick() {
    const h = this.host;
    if (!h) return this.nap();
    this.beat();
    if (!this.sockets().length) return this.sleepSoon();
    const st = h.room.status;
    if (Date.now() - (this.lastAct || 0) > IDLE) { for (const w of this.sockets()) w.close(4010, "太久沒有動作"); return; }
    if ((st === "lobby" || st === "ended") && !h.resolving && Date.now() - (this.touched || 0) > this.napMs) this.nap();
  }
  nap() { clearInterval(this.pulse); this.pulse = null; }
  sleepSoon() {
    if (this.sleepT || this.sockets().length) return;
    this.sleepT = setTimeout(async () => {
      this.sleepT = null;
      if (this.sockets().length) return;
      await this.save(true);
      this.nap(); clearTimeout(this.offT);
      if (this.host) this.host.stop();
      this.host = null; this.views = {};
      await this.ctx.storage.setAlarm(Date.now() + KEEP);
    }, 60000);
  }
  saveSoon() {
    if (this.saveT) return;
    const st = this.host && this.host.room && this.host.room.status;
    this.saveT = setTimeout(() => { this.saveT = null; this.save().catch((e) => console.error(e)); }, st === "playing" ? 3000 : 400);
  }
  async save(now) {
    if (now) { clearTimeout(this.saveT); this.saveT = null; }
    if (!this.info) return;
    const e = this.engine;
    if (e && e !== this.saved) { this.saved = e; await this.ctx.storage.put("engine", e); }
    if (this.padsDirty) { this.padsDirty = false; const s = JSON.stringify(this.pads); if (s.length < 1900000) await this.ctx.storage.put("pads", s); }
  }
  // 測試站專用（env.TEST）
  async test(what, src) {
    if (!this.env.TEST) throw new Error("沒有這個功能");
    if (what === "born") return [this.born, !!this.pulse, !!(this.host && this.host.resolving), !!this.saveT, !!this.sleepT];
    const h = await this.load();
    if (what === "peek") {
      const all = { meta: this.info && { host: h && h.room.hostId, hb: Date.now() }, engine: this.engine || null, view: this.views, players: {}, canvas: this.pads, actions: null };
      if (h) h.room.players.forEach((p) => { all.players[p.id] = { name: p.name, joined: this.info.joined[p.id], seen: this.seen[p.id] || 0 }; });
      return src.split("/").filter(Boolean).reduce((c, k) => (c == null ? null : c[k] === undefined ? null : c[k]), all);
    }
    if (what === "alarm") { this.touched = 0; for (const w of this.ctx.getWebSockets()) w.close(1000); this.ctx.getWebSockets().forEach((w) => w.serializeAttachment({ pid: "" })); await this.alarm(); return !this.info; }
    if (!h) return null;
    const r = h.room, modes = this.rules.Room.modes;
    if (what === "evict") { await this.save(true); this.nap(); h.stop(); this.host = null; this.views = {}; return true; }
    if (what === "debug") return { host: { stopped: h.stopped, timers: h.timers.length, kind: r.timerKind, songArtists: r.songs ? r.songs.map((x) => x.artist) : null, songList: r.songs ? r.songs.map((x) => x.artist + "|" + x.title + "|" + (x.year || 0)) : null } };
    if (what === "end") { if (r.mode === "telephone" && r.ms && r.ms.step !== "show") modes.telephone.toShow(r); r.clearTimer(); r.status = "ended"; r.winnerId = r.players[0].id; r.addLog("測試：直接結束"); h.flush(); return true; }
    const res = this.env.EVAL.newFunction("return (" + src + ")(r, modes)", "test", "r", "modes")(r, modes);
    h.flush(); this.wake();
    return res === undefined ? true : res;
  }
  async alarm() {
    if (this.sockets().length || (this.host && Date.now() - (this.touched || 0) < KEEP)) return this.ctx.storage.setAlarm(Date.now() + KEEP);
    if (this.host) this.host.stop();
    this.nap(); this.host = null; this.info = null; this.views = {}; this.pads = {}; this.engine = this.saved = null;
    await this.ctx.storage.deleteAll();
  }
}

function tag(ws) { return ws.deserializeAttachment() || { pid: "" }; }
function send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
function enc(s) { return Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 78); }
// 查歌結果可能是玩家的裝置代查的：試聽和封面網址只收 Apple、Deezer 的
function clean(d, test) {
  const ok = (u) => typeof u === "string" && (OK_AUDIO.test(u) || (test && /^http:\/\/localhost/.test(u)));
  if (!d || typeof d !== "object") throw new Error("沒有回應資料");
  if (Array.isArray(d.results)) d.results = d.results.filter((r) => r && typeof r === "object").map((r) => { if (r.previewUrl && !ok(r.previewUrl)) delete r.previewUrl; if (r.artworkUrl100 && !ok(r.artworkUrl100)) delete r.artworkUrl100; return r; });
  return d;
}
