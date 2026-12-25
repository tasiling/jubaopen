// 伺服器裁判的安全與連線測試。先啟動 test/serve.mjs，再執行：
//   node test/server.test.mjs http://localhost:8820 http://localhost:8821        （8821 是 test/fakefb.js，提供假的登入金鑰）
import { createRequire } from "node:module"; import crypto from "node:crypto";
const WS = createRequire(process.env.WS_FROM || import.meta.url)("ws"), B = process.argv[2], GATE = process.argv[3], PROD = process.argv[4];
let bad = 0, n = 0;
const ok = (c, t) => { n++; if (!c) bad++; console.log((c ? "✔ " : "✘ ") + t); };
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), key = () => crypto.randomBytes(24).toString("hex");
const until = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await nap(60); } return false; };
const J = async (u, o) => { const r = await fetch(u, o); return { s: r.status, d: await r.json().catch(() => null) }; };
const make = (b, name, mode, k = key(), h = {}) => J(b + "/api/room", { method: "POST", headers: { origin: b, "content-type": "application/json", ...h }, body: JSON.stringify({ k, name, mode }) }).then((r) => ({ ...r, k }));
function join(code, name, o = {}) {
  const c = { all: [], v: null, k: o.k || key(), msgs: [], closed: 0, hi: null, no: null }, base = o.b || B;
  c.ws = new WS(base.replace("http", "ws") + "/ws?room=" + code, { origin: o.origin === undefined ? base : o.origin, headers: o.h || {} });
  c.ws.on("open", () => o.quiet || c.send({ t: "hello", k: c.k, name, fresh: o.fresh !== false }));
  c.ws.on("message", (d) => { const s = String(d); c.all.push(s); if (s === "q") return; if (s[0] === "V") return (c.v = JSON.parse(s.slice(1))); const m = JSON.parse(s); c.msgs.push(m); if (m.t === "hi") c.hi = m; if (m.t === "no") c.no = m; });
  c.ws.on("close", (x) => (c.closed = x || 1)); c.ws.on("error", (e) => { c.err = e.message; }); c.ws.on("unexpected-response", (q, r) => { c.http = r.statusCode; });
  c.send = (m) => c.ws.readyState === 1 && c.ws.send(typeof m === "string" ? m : JSON.stringify(m)); c.act = (x) => c.send({ t: "act", o: x });
  let i = 0; c.call = async (m) => { m.i = ++i; c.send(m); await until(() => c.msgs.some((x) => x.t === "r" && x.i === m.i), 1500); return c.msgs.find((x) => x.t === "r" && x.i === m.i) || null; };
  return c;
}
const room = (code, f) => J(B + "/_test/room?room=" + code, { method: "POST", body: f.toString() }).then((r) => r.d);

// ── 進不了門的 ──
{
  const r = await make(B, "全零", "uno"), code = r.d.code;
  ok(/^\d{6}$/.test(code), "開房間：拿到六位數房號");
  const evil = join(code, "壞人", { origin: "https://evil.example" }); await until(() => evil.http || evil.closed); ok(evil.http === 403, "別的網站不能連進來");
  const none = join(code, "壞人", { origin: "" }); await until(() => none.http || none.closed); ok(none.http === 403, "沒有來源的連線不收");
  ok((await J(B + "/api/room", { method: "POST", headers: { origin: "https://evil.example" }, body: "{}" })).s === 403, "別的網站不能開房間");
  const q = join(code, "", { quiet: true }); await until(() => q.ws.readyState === 1); q.act({ t: "kick" }); ok(await until(() => q.closed), "沒有表明身分就送動作：斷線"); ok(!q.all.some((s) => s[0] === "V"), "沒有表明身分：收不到任何畫面");
  const gone = join("999999", "路人"); await until(() => gone.no); ok(gone.no && /找不到/.test(gone.no.error), "房號不存在：說明原因");
}
// ── 牌局：只看得到自己的牌，包括房主 ──
{
  const r = await make(B, "全零", "uno"), code = r.d.code, a = join(code, "全零", { k: r.k }), b = join(code, "弟弟"), c = join(code, "妹妹");
  await until(() => a.v && a.v.players.length === 3 && b.v && c.v);
  ok(a.hi.pid === r.d.pid && a.v.hostId === a.hi.pid, "房主用同一把鑰匙回到自己的房間");
  b.act({ t: "start" }); await nap(500); ok(a.v.status === "lobby", "不是房主：不能開始遊戲");
  b.act({ t: "start", pid: a.hi.pid }); await nap(500); ok(a.v.status === "lobby", "冒充房主開始遊戲：無效");
  b.act({ t: "kick", pid: a.hi.pid, target: c.hi.pid }); await nap(500); ok(a.v.players.length === 3 && !c.closed, "冒充房主踢人：無效");
  a.act({ t: "start" }); ok(await until(() => a.v.status === "playing"), "房主開始遊戲");
  await nap(600);
  const secret = await room(code, (r) => { const o = {}; for (const id in r.ms.hands || r.ms.hand) o[id] = (r.ms.hands || r.ms.hand)[id].map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x))); return o; });
  const ids = Object.keys(secret), others = (me) => ids.filter((x) => x !== me).flatMap((x) => secret[x]), mine = (c) => c.all.filter((s) => s[0] === "V").join("\n");
  ok(ids.length === 3 && secret[a.hi.pid].length > 3, "伺服器上有三個人的手牌");
  // 每張牌在畫面資料裡的樣子：用牌的編號比對
  const idOf = (s) => { try { const o = JSON.parse(s); return o && o.id !== undefined ? '"id":' + JSON.stringify(o.id) : null; } catch (e) { return null; } };
  const has = (c, list) => list.map(idOf).filter(Boolean).filter((x) => mine(c).includes(x + ",") || mine(c).includes(x + "}")).length;
  ok(has(a, secret[a.hi.pid]) >= 5, "房主收到自己的手牌"); ok(has(a, others(a.hi.pid)) === 0, "房主收到的資料裡，沒有別人的手牌"); ok(has(b, others(b.hi.pid)) === 0, "其他玩家收到的資料裡，也沒有別人的手牌");
  ok(!a.all.some((s) => s.includes('"deck"') && /"deck":\s*\[/.test(s)), "收到的資料裡沒有牌堆順序");
  // 斷線重連、伺服器重新啟動
  const gid = a.v.gid; await J(B + "/_test/evict?room=" + code, { method: "POST", body: "" }); b.act({ t: "act", a: "zzz" });
  const b2 = join(code, "弟弟", { k: b.k, fresh: false }); ok(await until(() => b2.v && b2.v.status === "playing" && b2.v.gid === gid) && JSON.stringify(b2.v).length > 500, "伺服器重新啟動後，牌局接著玩");
  const after = await room(code, (r) => Object.keys(r.ms.hands || r.ms.hand).length); ok(after === 3, "三個人的手牌都還在");
  // 房主離開：權限自動交給下一位
  a.act({ t: "leave" }); ok(await until(() => b2.v.hostId === b.hi.pid || b2.v.hostId === c.hi.pid), "房主離開：馬上換人當房主");
  const a2 = join(code, "全零", { k: a.k }); ok(await until(() => a2.v && a2.v.status === "playing"), "離開的人輸入房號回到原本的座位"); ok(a2.hi.pid === a.hi.pid, "回來後是同一個人");
  [a, b, b2, c, a2].forEach((x) => x.ws.close());
}
// ── 移除玩家、灌資料 ──
{
  const r = await make(B, "全零", "uno"), code = r.d.code, a = join(code, "全零", { k: r.k }), b = join(code, "弟弟"), c = join(code, "妹妹"); await until(() => a.v && a.v.players.length === 3 && c.hi);
  a.act({ t: "kick", target: c.hi.pid }); ok(await until(() => c.closed), "被移除的人馬上斷線"); const c2 = join(code, "妹妹", { k: c.k, fresh: false }); await until(() => c2.no || c2.hi); ok(!!c2.no, "被移除後自動重連：進不來");
  const t0 = Date.now(); for (let i = 0; i < 3000 && b.ws.readyState === 1; i++) b.act({ t: "wish", mode: "uno" }); ok(await until(() => b.closed, 8000), "一直灌訊息：被斷線（" + (Date.now() - t0) + " 毫秒）");
  a.act({ t: "settings", mode: "halli" }); ok(await until(() => a.v.mode === "halli"), "其他人的遊戲不受影響");
  const d = join(code, "巨人"); await until(() => d.hi); d.send({ t: "act", o: { t: "act", a: "x", p: "巨".repeat(60000) } }); ok(await until(() => d.closed), "一次送太大的資料：被斷線");
  const e = join(code, "長".repeat(300)); await until(() => e.hi || e.no); ok(e.hi && a.v.players.every((p) => p.name.length <= 12), "暱稱太長：截短");
  const f = join(code, "怪人"); await until(() => f.hi); ["[]", "null", "3", '{"t":"act"}', '{"t":"act","o":[]}', '{"t":"act","o":{"t":"__proto__"}}', '{"t":"ink","key":"__proto__","s":"a|#fff|1|1,1"}', '{"t":"sub","key":"../x"}'].forEach((s) => f.send(s)); await nap(400); a.act({ t: "settings", mode: "uno" }); ok(await until(() => a.v.mode === "uno"), "亂七八糟的訊息：伺服器不會壞掉");
}
// ── 畫板 ──
{
  const r = await make(B, "全零", "telephone"), code = r.d.code, P = [join(code, "全零", { k: r.k }), join(code, "弟弟"), join(code, "妹妹")]; await until(() => P[0].v && P[0].v.players.length === 3);
  P[0].act({ t: "start" }); const drawing = () => P.every((p) => p.v && p.v.party && p.v.party.task && p.v.party.task.canvas); ok(await until(drawing, 15000), "傳情畫意：三個人各畫各的");
  const [k0, k1] = P.map((p) => p.v.party.task.canvas), s = "ab12|#222222|12|1,1 20,20";
  ok((await P[0].call({ t: "ink", key: k0, s })).d, "畫在自己的畫板"); ok((await P[1].call({ t: "ink", key: k0, s })).error, "畫在別人的畫板：不行"); ok((await P[1].call({ t: "ink?", key: k0 })).error, "偷看別人還沒公開的畫：不行");
  P[1].send({ t: "sub", key: k0 }); await nap(300); await P[0].call({ t: "ink", key: k0, s }); await nap(300); ok(!P[1].msgs.some((m) => m.t === "pad"), "偷偷訂閱別人的畫板：收不到"); ok((await P[1].call({ t: "ink-", key: k0 })).error, "清掉別人的畫：不行");
  ok((await P[0].call({ t: "ink", key: k0, s: "<img src=x onerror=alert(1)>" })).error, "筆畫裡夾帶網頁程式：不收"); ok(k0 !== k1, "每張畫的代號都不同");
  P.forEach((p) => p.ws.close());
}
// ── 曲庫 ──
{
  const db = (p, o) => J(B + "/db/" + p, o), put = { method: "PUT", body: '{"title":"壞歌"}' };
  ok((await db("songs/x.json", put)).s === 401, "沒登入：不能改曲庫"); ok((await db("previews.json")).s === 401 && (await db("kwidx/meta.json")).s === 401, "沒登入：讀不到內部資料"); ok((await db("%2e%2e%2fkwidx.json")).s >= 400 && (await db("rooms/123456.json")).s >= 400, "奇怪的路徑：拒絕");
  const e = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), now = Math.floor(Date.now() / 1000), claim = { aud: "music-kill", iss: "https://securetoken.google.com/music-kill", sub: "admin-uid", exp: now + 3600 };
  const { priv } = await (await fetch((GATE && GATE.startsWith("http") ? GATE : B) + "/jwks?priv=1")).json(), pk = crypto.createPrivateKey({ key: priv, format: "jwk" }), other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  const sign = (c, k = pk, h = { alg: "RS256", kid: "t1" }) => { const m = e(h) + "." + e(c); return m + "." + crypto.sign("sha256", Buffer.from(m), k).toString("base64url"); };
  ok((await db("songs/x.json?auth=" + e({ alg: "none" }) + "." + e(claim) + ".", put)).s === 401, "假憑證（沒有簽名）：拒絕"); ok((await db("songs/x.json?auth=" + sign(claim, other), put)).s === 401, "假憑證（別人的鑰匙簽的）：拒絕");
  ok((await db("songs/x.json?auth=" + sign({ ...claim, sub: "someone" }), put)).s === 401, "別的帳號：拒絕"); ok((await db("songs/x.json?auth=" + sign({ ...claim, exp: now - 10 }), put)).s === 401, "過期的憑證：拒絕"); ok((await db("songs/x.json?auth=" + sign({ ...claim, aud: "other" }), put)).s === 401, "別的專案的憑證：拒絕");
  const good = sign(claim); ok((await db("songs/x.json?auth=" + good, { method: "PUT", body: JSON.stringify({ title: "自訂歌", artist: "我", answer: "歌詞答案" }) })).s === 200, "管理員：可以新增歌曲");
  const pub = (await db("songs.json")).d; ok(pub.x && pub.x.title === "自訂歌" && !JSON.stringify(pub).includes("歌詞答案"), "玩家只看得到歌名和歌手，看不到答案"); await db("songs/x.json?auth=" + good, { method: "DELETE" }); ok(!((await db("songs.json")).d || {}).x, "管理員：可以刪除歌曲");
}
// ── 德國心臟病：按鈴馬上讓大家知道；等多久照每個人回報的連線延遲 ──
{
  const go = async (lags) => {
    const r = await make(B, "全零", "halli"), code = r.d.code, P = [join(code, "全零", { k: r.k }), join(code, "弟弟"), join(code, "妹妹")];
    await until(() => P.every((p) => p.v && p.v.players.length === 3));
    if (lags) { P.forEach((p, i) => p.send({ t: "lag", ms: lags[i] })); await nap(150); }
    P[0].act({ t: "start" }); await until(() => P.every((p) => p.v.status === "intro")); P.forEach((p) => p.act({ t: "introReady" }));
    await until(() => P.every((p) => p.v.status === "playing" && p.v.party && p.v.party.seq >= 0)); await nap(300);
    const t0 = Date.now(); let cue = 0, done = 0;
    P[1].act({ t: "act", a: "ring", seq: P[0].v.party.seq, rt: 300 });
    await until(() => { const q = P[2].v.party; if (!cue && q.bell && q.bell.pid === P[1].hi.pid) cue = Date.now() - t0; if (q.step === "pause") done = Date.now() - t0; return done; }, 3000);
    P.forEach((p) => p.ws.close());
    return { cue, done };
  };
  const slow = await go(null), fast = await go([40, 60, 30]), far = await go([40, 320, 30]), bad = await go([40, -5, "x"]);
  ok(slow.cue > 0 && slow.cue < 250, "德國心臟病：有人按鈴，其他人馬上收到（" + slow.cue + " 毫秒）");
  ok(slow.done >= 650 && slow.done < 1100, "德國心臟病：沒有人回報連線延遲時，等 0.7 秒才公布（" + slow.done + " 毫秒）");
  ok(fast.done >= 250 && fast.done < 600, "德國心臟病：大家連線都快，0.3 秒就公布（" + fast.done + " 毫秒）");
  ok(far.done >= 480 && far.done < 850, "德國心臟病：有人連線慢（來回 0.32 秒），等他的訊號到（" + far.done + " 毫秒）");
  ok(bad.done >= 650, "德國心臟病：回報的延遲不是正常數字就不採用，照舊等 0.7 秒（" + bad.done + " 毫秒）");
}
// ── 查歌詞：請玩家的裝置輪流查；伺服器自己的次數用完也不會停住 ──
if (GATE) {
  const lrc = (o) => J(B + "/_lrc", { method: "POST", body: JSON.stringify(o) }), q = (m) => new URL(m.u).searchParams;
  const helper = (c, f) => { c.asked = 0; c.ws.on("message", (d) => { const s = String(d); if (s[0] !== "{") return; const m = JSON.parse(s); if (m.t !== "find" || !m.u.includes("/api/search?")) return; c.asked++; const r = f(m); if (r !== undefined) c.send({ t: "found", i: m.i, ...r }); }); return c; };
  const open = async (mode, reply, old) => {
    const r = await make(B, "全零", mode), code = r.d.code, P = reply.map((f, i) => { const c = join(code, ["全零", "弟弟", "妹妹"][i], { k: i ? key() : r.k, quiet: true }); helper(c, f || (() => undefined)); c.ws.on("open", () => c.send({ t: "hello", k: c.k, name: "玩" + i, fresh: true, ...(f ? { ly: old ? 1 : 2 } : {}) })); return c; });
    await until(() => P.every((p) => p.v && p.v.players.length === reply.length)); return { code, P };
  };
  const begin = async (P) => { P[0].act({ t: "start" }); await until(() => P[0].v.status === "intro", 15000); P.forEach((p) => p.act({ t: "introReady" })); return until(() => P[0].v.status === "playing"); };
  const info = (code) => room(code, (r) => ({ ok: r.songs.filter((s) => s.lyricsAll).length, no: r.songs.filter((s) => s.lyricsNo).length, step: r.ms.step, bad: r.songs.some((s) => s.lyricsAll && typeof s.lyricsAll !== "string") }));
  const good = (m) => ({ d: { p: "前奏的那一句歌詞\n" + m.w[0] + "愛過了就不再回來\n直到現在我還默默的等待" } });
  await lrc({ down: "server" });
  let g = await open("fill", [good, good, null]); await begin(g.P); ok(await until(() => g.P[2].v.party && g.P[2].v.party.step === "answer", 12000), "歌詞填空：伺服器不能查時，由玩家的裝置查，照樣出題");
  await nap(800); ok(g.P[0].asked > 3 && g.P[1].asked > 3 && Math.abs(g.P[0].asked - g.P[1].asked) <= 2, "查歌詞的工作由大家輪流分擔（" + g.P[0].asked + "、" + g.P[1].asked + " 次）"); ok(g.P[2].asked === 0, "舊版網頁不會被要求查歌詞"); g.P.forEach((p) => p.ws.close());
  await lrc({});
  g = await open("fill", [good], true); await begin(g.P); ok(await until(() => g.P[0].v.party && g.P[0].v.party.step === "answer", 12000) && g.P[0].asked === 0, "還開著上一版網頁的裝置：不請它查，伺服器自己查"); g.P.forEach((p) => p.ws.close());
  g = await open("fill", [() => undefined]); await begin(g.P); ok(await until(() => g.P[0].v.party && g.P[0].v.party.step === "answer", 25000), "裝置沒有回應：伺服器自己查，照樣出題"); g.P.forEach((p) => p.ws.close());
  g = await open("fill", [(m) => ({ d: [{ p: { x: 1 } }, { p: 5 }, { p: "<img src=x onerror=alert(1)>" }, "x", { p: "長".repeat(60000) }][Math.floor(Math.random() * 5)] })]); await begin(g.P); await nap(2500); const z = await info(g.code); ok(z && !z.bad, "裝置回報奇怪的內容：不會當掉，也不會存進不是文字的東西"); g.P.forEach((p) => p.ws.close());
  // 關鍵字接唱：唱完要比對歌詞，伺服器查不到就請裝置查整份清單
  await lrc({ down: "server" });
  g = await open("kwchain", [(m) => ({ d: { l: [{ id: 1, trackName: q(m).get("track_name") || q(m).get("q"), artistName: "某人", plainLyrics: "我們一起唱著" + g.word + "的那一首歌直到天亮\n第二句" }] } }), () => undefined]); await begin(g.P); await until(() => g.P[0].v.party && g.P[0].v.party.step === "turn");
  const at = await room(g.code, (r) => { r.ms.turn = r.hostId; return r.ms.word; }); g.word = at; await nap(200); g.P[1].send({ t: "ink", key: "none", s: "" });
  g.P[0].act({ t: "act", a: "sing", title: "測試歌", stt: true, transcript: "我們一起唱著" + at + "的那一首歌直到天亮" }); await until(() => !["turn", "check"].includes(g.P[0].v.party.step), 15000);
  const end = await room(g.code, (r) => ({ step: r.ms.step, used: r.ms.used, log: r.log.slice(-3).map((x) => x.text) })); ok(JSON.stringify(end.used).includes("測試歌"), "關鍵字接唱：伺服器查不到歌詞時，由裝置查，照樣認得出唱的歌（" + JSON.stringify(end) + "）"); g.P.forEach((p) => p.ws.close());
  await lrc({});
}
// ── 房間過期 ──
{
  const r = await make(B, "全零", "uno"); const d = await J(B + "/_test/alarm?room=" + r.d.code, { method: "POST", body: "" }); ok(d.d === true, "很久沒人用的房間：整間刪掉"); const a = join(r.d.code, "全零", { k: r.k }); await until(() => a.no); ok(!!a.no, "刪掉後就進不去");
}
// ── 正式站設定：次數限制、沒有測試入口 ──
if (PROD) {
  const ip = (x) => ({ "cf-connecting-ip": x }); let c200 = 0, c429 = 0; for (let i = 0; i < 14; i++) { const r = await make(PROD, "灌水" + i, "uno", key(), ip("9.9.9.9")); r.s === 200 ? c200++ : r.s === 429 && c429++; } ok(c200 === 8 && c429 === 6, "同一個地方一分鐘最多開 8 間房（成功 " + c200 + "、擋下 " + c429 + "）"); ok((await make(PROD, "別人", "uno", key(), ip("8.8.8.8"))).s === 200, "別的地方不受影響");
  const r = await make(PROD, "全零", "uno", key(), ip("7.7.7.7")); let ref = 0; for (let i = 0; i < 75; i++) { const x = join(r.d.code, "x" + i, { b: PROD, quiet: true, h: ip("6.6.6.6") }); await until(() => x.http || x.ws.readyState === 1, 1500); if (x.http === 429) ref++; x.ws.close(); } ok(ref >= 10, "一直重新連線：被擋下（" + ref + " 次）");
  for (const p of ["/_test/room?room=" + r.d.code, "/rooms/" + r.d.code + "/engine.json", "/_reset", "/_stats", "/jwks"]) ok((await fetch(PROD + p, { method: p.startsWith("/_test") ? "POST" : "GET", body: p.startsWith("/_test") ? "(r) => 1" : undefined })).status === 404 , "正式站沒有這個入口：" + p.split("?")[0].replace(r.d.code, "…"));
}
console.log(n + " 項，" + (bad ? bad + " 項沒過" : "全部通過")); process.exit(bad ? 1 : 0);
