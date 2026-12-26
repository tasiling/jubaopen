// 測試用的假 Firebase：Realtime Database REST + 串流、帳號登入、Apple 搜尋，另外提供 dist/ 靜態檔
// 用法：bun test/fakefb.js [port] [distDir] [audioFile]
const PORT = Number(process.argv[2] || 8800);
const DIST = process.argv[3] || new URL("../dist", import.meta.url).pathname;
const AUDIO = process.argv[4] || "/tmp/mk_preview.m4a";
// 試聽音檔不見了就重新產生（30 秒的測試音）。少了它，遊戲會以為歌載不到而一直換歌，開場倒數和音樂賓果的測試就會誤報
if (!(await Bun.file(AUDIO).exists())) {
  const r = Bun.spawnSync(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=330:duration=30", "-c:a", "aac", "-movflags", "+faststart", AUDIO]);
  if (r.exitCode) { console.error("沒有試聽音檔 " + AUDIO + "，也沒辦法用 ffmpeg 產生"); process.exit(1); }
}

let root = null;
const streams = new Set();
let pushLast = 0, pushSeq = 0;
const LRC = { slow: 0, lanes: 0, cap: 0, miss: 0, down: "", fail: 0, busy: 0, line: [], n: { server: 0, device: 0 }, peak: { server: 0, device: 0 }, now: { server: 0, device: 0 }, urls: {} };
const stats = { writes: 0, reads: 0, streamsOpened: 0 };

const parts = (p) => p.split("/").filter(Boolean);
function getAt(path) {
  let o = root;
  for (const k of parts(path)) { if (o === null || typeof o !== "object") return null; o = o[k]; if (o === undefined) return null; }
  return o === undefined ? null : o;
}
function prune(v) {
  if (v === null || typeof v !== "object") return v;
  const out = {};
  for (const k of Object.keys(v)) { const c = prune(v[k]); if (c !== null && c !== undefined) out[k] = c; }
  return Object.keys(out).length ? out : null;
}
function setAt(path, value) {
  const ps = parts(path);
  if (!ps.length) { root = prune(value); return; }
  if (root === null || typeof root !== "object") root = {};
  let o = root;
  for (let i = 0; i < ps.length - 1; i++) { if (o[ps[i]] === null || typeof o[ps[i]] !== "object") o[ps[i]] = {}; o = o[ps[i]]; }
  const v = prune(value);
  if (v === null) delete o[ps[ps.length - 1]]; else o[ps[ps.length - 1]] = v;
  root = prune(root);
}
function sv(v, now) {
  if (v && typeof v === "object") {
    if (v[".sv"] === "timestamp") return now;
    if (Array.isArray(v)) { const o = {}; v.forEach((x, i) => { if (x !== null) o[i] = sv(x, now); }); return o; }
    const o = {}; for (const k of Object.keys(v)) o[k] = sv(v[k], now); return o;
  }
  return v;
}
const PUSH = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";
function pushId() {
  let now = Date.now();
  if (now === pushLast) pushSeq++; else { pushSeq = 0; pushLast = now; }
  let s = "";
  for (let i = 0; i < 8; i++) { s = PUSH[now % 64] + s; now = Math.floor(now / 64); }
  let seq = pushSeq, t = "";
  for (let i = 0; i < 12; i++) { t = PUSH[seq % 64] + t; seq = Math.floor(seq / 64); }
  return s + t;
}
const norm = (p) => "/" + parts(p).join("/");
function rel(base, p) { const b = parts(base), q = parts(p); return "/" + q.slice(b.length).join("/"); }
function under(p, base) { const b = parts(base), q = parts(p); return b.every((x, i) => q[i] === x); }

// 寫入後通知監聽者：寫在監聽路徑底下的，送局部 put；寫在上層的，送整份 put
function notify(path, value, isPatch) {
  for (const s of streams) {
    if (under(path, s.path)) {
      if (isPatch) s.send("patch", { path: rel(s.path, path), data: value });
      else s.send("put", { path: rel(s.path, path), data: value });
    } else if (under(s.path, path)) {
      s.send("put", { path: "/", data: getAt(s.path) });
    }
  }
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,PUT,PATCH,POST,DELETE,OPTIONS", "access-control-allow-headers": "content-type" };
// 有 callback 是網頁用的 JSONP，沒有就是伺服器來查的一般 JSON
const jp = (cb, d) => (cb ? new Response(cb + "(" + JSON.stringify(d) + ");", { headers: { "content-type": "text/javascript" } }) : json(d));
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "content-type": "application/json" } });

// 簡化版規則：曲庫只有管理員能寫，但空的 melody 誰都能補
function allowed(method, path, auth) {
  const ps = parts(path);
  if (method === "GET") return true;
  if (ps[0] === "kwidx") return auth === "tok-admin";
  if (ps[0] !== "songs") return true;
  if (auth === "tok-admin") return true;
  if (ps.length === 3 && ps[2] === "melody" && method === "PUT" && getAt(path) === null) return true;
  return false;
}

// 正式的資料庫規則（src/dbrules.js）：RULES=<targaryen 的資料夾> 時，每次讀寫都照規則檢查；沒設定就用上面的簡化版
// 匿名登入：GUEST=off 模擬 Firebase 還沒開啟匿名登入
const rulesLib = process.env.RULES ? require(process.env.RULES) : null;
const RULESET = rulesLib && JSON.parse(JSON.stringify(require("../src/dbrules.js")("admin-uid")).replace("https://audio-ssl.itunes.apple.com/", "http://localhost")); // 測試的試聽網址在 localhost
const guests = {}; // 憑證 → { uid, exp }
let guestN = 0, TOKEN_SEC = Number(process.env.TOKEN_SEC || 3600);
function guestToken(uid) { const tk = "tok-" + uid + "-" + ++guestN; guests[tk] = { uid, exp: Date.now() + TOKEN_SEC * 1000 }; return tk; }
const denied = [];
function ruleCheck(method, path, auth, body, now) {
  const g = guests[auth], who = auth === "tok-admin" ? { uid: "admin-uid" } : g ? { uid: g.uid, provider: "anonymous" } : null;
  if (auth && !who) return "Could not parse auth token.";
  if (g && g.exp < now) return "Auth token is expired";
  const db = rulesLib.database(RULESET, root, now).as(who).with({ debug: false });
  let res;
  if (method === "GET") res = db.read(path, { now });
  else if (method === "PATCH") res = db.update(path, body, { now });
  else res = db.write(path, method === "DELETE" ? null : body, { now });
  if (!res.allowed) { denied.push({ method, path, uid: who && who.uid }); return "Permission denied"; }
  return "";
}

const USERS = { "admin@test.dev": { pw: "secret123", uid: "admin-uid" } };
const fakeSongs = [
  { trackName: "測試歌一", artistName: "測試歌手", trackId: 101 },
  { trackName: "測試歌二", artistName: "測試歌手", trackId: 102 },
];

Bun.serve({
  port: PORT,
  idleTimeout: 0,
  async fetch(req) {
    const u = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

    // ── 帳號登入 ──
    if (u.pathname === "/auth/accounts:signInWithPassword") {
      const b = await req.json();
      const usr = USERS[b.email];
      if (!usr || usr.pw !== b.password) return json({ error: { message: "INVALID_LOGIN_CREDENTIALS" } }, 400);
      return json({ idToken: "tok-admin", localId: usr.uid, refreshToken: "ref-admin", expiresIn: "3600" });
    }
    if (u.pathname === "/auth/accounts:signUp") {
      stats.guests = (stats.guests || 0) + 1;
      if (process.env.GUEST === "off") return json({ error: { code: 400, message: "ADMIN_ONLY_OPERATION" } }, 400);
      const uid = "guest" + Math.random().toString(36).slice(2, 12).padEnd(10, "x") + "Zz" + stats.guests;
      return json({ idToken: guestToken(uid), localId: uid, refreshToken: "ref-" + uid, expiresIn: String(TOKEN_SEC) });
    }
    if (u.pathname === "/_denied") return json(denied);
    // 伺服器版測試用的簽章金鑰（?priv=1 給測試程式簽憑證用）
    if (u.pathname === "/jwks") {
      if (!globalThis.JW) { const k = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]); globalThis.JW = { pub: { ...(await crypto.subtle.exportKey("jwk", k.publicKey)), kid: "t1" }, priv: await crypto.subtle.exportKey("jwk", k.privateKey) }; }
      return json(u.searchParams.get("priv") ? { priv: JW.priv } : { keys: [JW.pub] });
    }
    if (u.pathname === "/token/token") {
      const b = new URLSearchParams(await req.text());
      const gr = /^ref-(guest\w+)$/.exec(b.get("refresh_token") || "");
      if (gr) { stats.renews = (stats.renews || 0) + 1; return json({ id_token: guestToken(gr[1]), user_id: gr[1], refresh_token: "ref-" + gr[1], expires_in: String(TOKEN_SEC) }); }
      if (b.get("refresh_token") !== "ref-admin") return json({ error: { message: "INVALID_REFRESH_TOKEN" } }, 400);
      return json({ id_token: "tok-admin", user_id: "admin-uid", refresh_token: "ref-admin", expires_in: "3600" });
    }
    // ── Apple 搜尋（JSONP）──
    // 真的 Apple 會把 iPhone 的 /search 轉去「音樂」App（musics://…），網頁拿不到資料；//search 照常回資料
    // /_apple?mode=down：兩種網址都不通；/_apple?mode=ok：恢復
    if (u.pathname === "/_apple") { stats.appleMode = u.searchParams.get("mode") || "ok"; return json(stats.appleMode); }
    if (u.pathname === "/itunes/search" || u.pathname === "/itunes//search") {
      stats.am = (stats.am || 0) + 1;
      if (stats.appleMode === "down") return new Response("Forbidden", { status: 403 });
      if (u.pathname === "/itunes/search" && /iPhone|iPod/.test(req.headers.get("user-agent") || "")) {
        stats.amRedirect = (stats.amRedirect || 0) + 1;
        return new Response(null, { status: 301, headers: { location: "musics://itunes.apple.com/search" + u.search } });
      }
      const cb = u.searchParams.get("callback");
      const term = u.searchParams.get("term") || "";
      const jsonp = (results) => jp(cb, { resultCount: results.length, results });
      // 找歌手名字
      if (u.searchParams.get("entity") === "musicArtist") {
        stats.amArtist = (stats.amArtist || 0) + 1;
        if (/[連连]不上/.test(term)) return new Response("down", { status: 500 });
        return jsonp([{ wrapperType: "artist", artistName: term + "樂團", primaryGenreName: "華語流行" }, { wrapperType: "artist", artistName: term, primaryGenreName: "華語流行" }]);
      }
      // 某位歌手的歌（Apple Music 補抓）
      if (u.searchParams.get("attribute") === "artistTerm") {
        stats.amSongs = (stats.amSongs || 0) + 1;
        stats.amTerms = (stats.amTerms || []).concat([term]);
        if (/[連连]不上/.test(term)) return new Response("down", { status: 500 });
        const mk = (i, name, extra) => ({ kind: "song", trackId: 7000 + i + term.length * 100, trackName: name, artistName: term, collectionName: term + " 專輯", releaseDate: (2001 + (i % 20)) + "-05-01T07:00:00Z", previewUrl: u.origin + "/preview/am" + i + ".m4a", artworkUrl100: u.origin + "/art/100x100bb.jpg", trackTimeMillis: 210000, primaryGenreName: "華語流行", ...(extra || {}) });
        const list = [];
        for (let i = 1; i <= 25; i++) list.push(mk(i, term + "的歌" + i));
        list.push(mk(30, term + "的歌1 (Live)"));                 // 現場版：不要
        list.push(mk(31, term + "的歌2 (伴奏版)"));               // 伴奏：不要
        list.push(mk(32, term + "的歌3 - Remastered 2011", { releaseDate: "1999-01-01T00:00:00Z" })); // 同一首，年份取最早
        list.push(mk(33, "Intro", { trackTimeMillis: 50000 }));   // 太短：不要
        list.push(mk(34, "別人的歌", { artistName: "別人" }));     // 不是這位歌手：不要
        list.push(mk(35, term + "合唱曲 (feat. 某人)", { artistName: term + " & 某人" })); // 合唱：要，拿掉 feat
        if (term === "五月天") list.push(mk(36, "倔強"));          // 歌單已經有：不重複
        if (/^薛之[谦謙]$/.test(term)) ["苏黎世的从前", "你过得好吗", "深深爱过你", "伏笔", "情书", "媚人"].forEach((t, i) => list.push(mk(60 + i, t))); // 歌單有、還沒有試聽的歌：直接補上
        return jsonp(list);
      }
      const results = fakeSongs.map((s) => ({ ...s, previewUrl: u.origin + "/preview/" + s.trackId + ".m4a", artworkUrl100: "" }))
        .filter((s) => term.split(/\s+/).some((w) => w && (s.trackName + s.artistName).includes(w)));
      // 補充歌單的歌：回一筆同名的結果（歌名和歌手都是搜尋字），讓測試能查到
      if (!results.length && !/測試/.test(term)) results.push({ trackName: term, artistName: term, collectionName: term, trackId: 900, previewUrl: u.origin + "/preview/x.m4a", artworkUrl100: "" });
      return jp(cb, { resultCount: results.length, results });
    }
    // ── 歌詞庫（LRCLIB 的搜尋）──
    // 給關鍵字接唱測試用：每首歌的歌詞都有一句含所有關鍵字
    if (u.pathname === "/lrclibkw/api/search") {
      stats.kwLyrics = (stats.kwLyrics || 0) + 1;
      const t = u.searchParams.get("track_name") || u.searchParams.get("q") || "";
      const a = u.searchParams.get("artist_name") || t;
      const KW = require("../src/kwbuild.js").WORDS;
      return json([{ id: 1, trackName: t, artistName: a, instrumental: false, plainLyrics: "作詞：某人\n" + t + "的第一句歌詞\n我們一起唱著" + KW.join("，") + "\n" + t + "的最後一句" }]);
    }
    // 調整假歌詞庫的狀況：slow 每次查詢的毫秒數、lanes 伺服器同時能查幾個（其他的排隊，和 Cloudflare 一樣）、cap 伺服器總共能查幾次（超過就失敗）、miss 沒有歌詞的歌佔幾成、down 誰連不上（server、device、all）、fail 前幾次查詢失敗、rate 一分鐘能查幾次、burst 一開始可以連續查幾次（超過就回 429 和 Retry-After，和真的歌詞庫一樣；所有裝置算同一個 IP）、cn 有幾成的歌只有簡體歌名查得到
    if (u.pathname === "/_lrc") { Object.assign(LRC, { slow: 0, lanes: 0, cap: 0, miss: 0, down: "", fail: 0, rate: 0, burst: 10, cn: 0, buck: {}, r429: 0, early: 0, busy: 0, line: [], n: { server: 0, device: 0 }, peak: { server: 0, device: 0 }, now: { server: 0, device: 0 }, urls: {} }, JSON.parse((await req.text()) || "{}")); return json({ ok: 1 }); }
    if (u.pathname === "/_lrcstat") return json({ n: LRC.n, peak: LRC.peak, r429: LRC.r429, early: LRC.early, twice: Object.keys(LRC.urls).filter((k) => LRC.urls[k] > 1).length });
    if (u.pathname === "/lrclib/api/search") {
      const t = u.searchParams.get("track_name") || u.searchParams.get("q") || "";
      const a = u.searchParams.get("artist_name") || t;
      const from = /Mozilla/.test(req.headers.get("user-agent") || "") ? "device" : "server"; // 伺服器送出的查詢沒有瀏覽器的名稱
      LRC.n[from]++; LRC.now[from]++; LRC.peak[from] = Math.max(LRC.peak[from], LRC.now[from]); LRC.urls[u.search] = (LRC.urls[u.search] || 0) + 1;
      try {
        if (LRC.down === from || LRC.down === "all" || (LRC.cap && from === "server" && LRC.n.server > LRC.cap) || LRC.n.server + LRC.n.device <= LRC.fail) return new Response("no", { status: 500, headers: CORS });
        if (LRC.rate) {
          const now = Date.now(), b = (LRC.buck[from] = LRC.buck[from] || { n: LRC.burst, at: now, until: 0 });
          b.n = Math.min(LRC.burst, b.n + ((now - b.at) * LRC.rate) / 60000); b.at = now;
          if (now < b.until) LRC.early++; // 沒等到它說的時間就又來查
          if (b.n < 1) { b.until = now + 1000; LRC.r429++; return new Response('{"message":"Too many requests"}', { status: 429, headers: { ...CORS, "content-type": "application/json", "retry-after": "1" } }); }
          b.n--;
        }
        if (LRC.lanes && from === "server") { if (LRC.busy >= LRC.lanes) await new Promise((ok) => LRC.line.push(ok)); LRC.busy++; }
        if (LRC.slow) await Bun.sleep(LRC.slow);
        if (LRC.lanes && from === "server") { LRC.busy--; const nx = LRC.line.shift(); if (nx) nx(); }
      } finally { LRC.now[from]--; }
      let h = 7; for (const c of (u.searchParams.get("track_name") ? t : t.split(" ")[0]).slice(0, 3)) h = (h * 31 + c.codePointAt(0)) % 1009;
      if (LRC.miss && h % 10 < LRC.miss) return json([]);
      if (LRC.cn && h % 10 >= 10 - LRC.cn && !/[们时说爱会这样为来过还没让谁对边张谦刘陈孙邓乐风飞]/.test(t + a)) return json([]);
      return json([{ id: 1, trackName: t, artistName: a, instrumental: false, plainLyrics: "作詞：某人\n" + t + "的第一句歌詞\n" + t + "的第二句歌詞" }]);
    }
    if (u.pathname.startsWith("/preview/")) {
      const f = Bun.file(AUDIO);
      return new Response(f, { headers: { ...CORS, "content-type": "audio/mp4", "accept-ranges": "bytes" } });
    }
    // ── Deezer（JSONP）──
    if (u.pathname.startsWith("/deezer/track/")) {
      const cb = u.searchParams.get("callback"), id = u.pathname.split("/").pop();
      stats.dzTrack = (stats.dzTrack || 0) + 1;
      const exp = Math.floor(Date.now() / 1000) + 600;
      return jp(cb, { id: Number(id), preview: u.origin + "/preview/dz" + id + ".m4a?hdnea=exp=" + exp });
    }
    if (u.pathname === "/deezer/search") {
      const cb = u.searchParams.get("callback"), q = u.searchParams.get("q") || "";
      const data = /DZ/.test(q) ? [{ id: 555, title: q.split(" ")[0], artist: { name: q.split(" ")[1] || "" }, album: { title: "", cover_medium: "" }, preview: u.origin + "/preview/x.m4a" }] : [];
      return jp(cb, { data, total: data.length });
    }
    if (u.pathname === "/_stats") return json({ ...stats, streams: streams.size, size: JSON.stringify(root || {}).length });
    if (u.pathname === "/_reset") { root = null; return json(true); }

    // ── 資料庫（dist 裡真的有的 .json 檔當成靜態檔）──
    if (u.pathname.endsWith(".json") && !(await Bun.file(DIST + u.pathname).exists())) {
      const path = norm(decodeURIComponent(u.pathname.slice(0, -5)));
      const auth = u.searchParams.get("auth");
      const now = Date.now();
      let pid0 = "", raw;
      if (/^(PUT|POST|PATCH)$/.test(req.method)) raw = await req.json();
      if (rulesLib) {
        if (req.method === "POST") pid0 = pushId();
        const no = req.method === "GET" && /^Python/.test(req.headers.get("user-agent") || "") ? "" /* 測試程式直接看資料庫：不受規則限制 */ : ruleCheck(req.method, pid0 ? path + "/" + pid0 : path, auth, raw === undefined ? undefined : sv(raw, now), now);
        if (no) return json({ error: no }, 401);
      } else if (!allowed(req.method, path, auth)) return json({ error: "Permission denied" }, 401);
      if (req.method === "GET" && (req.headers.get("accept") || "").includes("text/event-stream")) {
        stats.streamsOpened++;
        let ctrl, s;
        const body = new ReadableStream({
          start(c) {
            ctrl = c;
            s = { path, send(ev, d) { try { ctrl.enqueue("event: " + ev + "\ndata: " + JSON.stringify(d) + "\n\n"); } catch (e) { streams.delete(s); } } };
            streams.add(s);
            if (rulesLib && guests[auth]) setTimeout(() => { s.send("auth_revoked", "credential is no longer valid"); streams.delete(s); try { ctrl.close(); } catch (e) {} stats.revoked = (stats.revoked || 0) + 1; }, Math.max(0, guests[auth].exp - Date.now()));
            s.send("put", { path: "/", data: getAt(path) });
          },
          cancel() { streams.delete(s); },
        });
        return new Response(body, { headers: { ...CORS, "content-type": "text/event-stream", "cache-control": "no-cache" } });
      }
      if (req.method === "GET") { stats.reads++; return json(getAt(path)); }
      stats.writes++;
      if (req.method === "DELETE") { setAt(path, null); notify(path, null); return json(null); }
      const body = sv(raw, now);
      if (req.method === "PUT") { setAt(path, body); notify(path, getAt(path)); return json(body); }
      if (req.method === "POST") {
        const id = pid0 || pushId(), p = path + "/" + id;
        setAt(p, body); notify(p, getAt(p)); return json({ name: id });
      }
      if (req.method === "PATCH") {
        for (const k of Object.keys(body)) {
          setAt(path + "/" + k, body[k]);
          if (k === "engine") stats.maxEngine = Math.max(stats.maxEngine || 0, String(body[k]).length);
          if (k.startsWith("view/")) stats.maxView = Math.max(stats.maxView || 0, String(body[k]).length);
        }
        notify(path, body, true);
        return json(body);
      }
    }

    // ── 靜態檔 ──
    let f = u.pathname === "/" ? "/index.html" : u.pathname;
    const file = Bun.file(DIST + f);
    if (await file.exists()) return new Response(file);
    return new Response("not found", { status: 404 });
  },
});
console.log("fake firebase on http://localhost:" + PORT);
