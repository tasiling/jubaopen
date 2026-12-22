// 測試用的假 Firebase：Realtime Database REST + 串流、帳號登入、Apple 搜尋，另外提供 dist/ 靜態檔
// 用法：bun test/fakefb.js [port] [distDir] [audioFile]
const PORT = Number(process.argv[2] || 8800);
const DIST = process.argv[3] || new URL("../dist", import.meta.url).pathname;
const AUDIO = process.argv[4] || "/tmp/mk_preview.m4a";

let root = null;
const streams = new Set();
let pushLast = 0, pushSeq = 0;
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
    if (u.pathname === "/token/token") {
      const b = new URLSearchParams(await req.text());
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
      const jsonp = (results) => new Response(cb + "(" + JSON.stringify({ resultCount: results.length, results }) + ");", { headers: { "content-type": "text/javascript" } });
      // 找歌手名字
      if (u.searchParams.get("entity") === "musicArtist") {
        stats.amArtist = (stats.amArtist || 0) + 1;
        if (/連不上/.test(term)) return new Response("down", { status: 500 });
        return jsonp([{ wrapperType: "artist", artistName: term + "樂團", primaryGenreName: "華語流行" }, { wrapperType: "artist", artistName: term, primaryGenreName: "華語流行" }]);
      }
      // 某位歌手的歌（Apple Music 補抓）
      if (u.searchParams.get("attribute") === "artistTerm") {
        stats.amSongs = (stats.amSongs || 0) + 1;
        stats.amTerms = (stats.amTerms || []).concat([term]);
        if (/連不上/.test(term)) return new Response("down", { status: 500 });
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
      return new Response(cb + "(" + JSON.stringify({ resultCount: results.length, results }) + ");", { headers: { "content-type": "text/javascript" } });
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
    if (u.pathname === "/lrclib/api/search") {
      const t = u.searchParams.get("track_name") || u.searchParams.get("q") || "";
      const a = u.searchParams.get("artist_name") || t;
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
      return new Response(cb + "(" + JSON.stringify({ id: Number(id), preview: u.origin + "/preview/dz" + id + ".m4a?hdnea=exp=" + exp }) + ");", { headers: { "content-type": "text/javascript" } });
    }
    if (u.pathname === "/deezer/search") {
      const cb = u.searchParams.get("callback"), q = u.searchParams.get("q") || "";
      const data = /DZ/.test(q) ? [{ id: 555, title: q.split(" ")[0], artist: { name: q.split(" ")[1] || "" }, album: { title: "", cover_medium: "" }, preview: u.origin + "/preview/x.m4a" }] : [];
      return new Response(cb + "(" + JSON.stringify({ data, total: data.length }) + ");", { headers: { "content-type": "text/javascript" } });
    }
    if (u.pathname === "/_stats") return json({ ...stats, streams: streams.size, size: JSON.stringify(root || {}).length });
    if (u.pathname === "/_reset") { root = null; return json(true); }

    // ── 資料庫（dist 裡真的有的 .json 檔當成靜態檔）──
    if (u.pathname.endsWith(".json") && !(await Bun.file(DIST + u.pathname).exists())) {
      const path = norm(decodeURIComponent(u.pathname.slice(0, -5)));
      const auth = u.searchParams.get("auth");
      if (!allowed(req.method, path, auth)) return json({ error: "Permission denied" }, 401);
      const now = Date.now();
      if (req.method === "GET" && (req.headers.get("accept") || "").includes("text/event-stream")) {
        stats.streamsOpened++;
        let ctrl, s;
        const body = new ReadableStream({
          start(c) {
            ctrl = c;
            s = { path, send(ev, d) { try { ctrl.enqueue("event: " + ev + "\ndata: " + JSON.stringify(d) + "\n\n"); } catch (e) { streams.delete(s); } } };
            streams.add(s);
            s.send("put", { path: "/", data: getAt(path) });
          },
          cancel() { streams.delete(s); },
        });
        return new Response(body, { headers: { ...CORS, "content-type": "text/event-stream", "cache-control": "no-cache" } });
      }
      if (req.method === "GET") { stats.reads++; return json(getAt(path)); }
      stats.writes++;
      if (req.method === "DELETE") { setAt(path, null); notify(path, null); return json(null); }
      const body = sv(await req.json(), now);
      if (req.method === "PUT") { setAt(path, body); notify(path, getAt(path)); return json(body); }
      if (req.method === "POST") {
        const id = pushId(), p = path + "/" + id;
        setAt(p, body); notify(p, getAt(p)); return json({ name: id });
      }
      if (req.method === "PATCH") {
        for (const k of Object.keys(body)) setAt(path + "/" + k, body[k]);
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
