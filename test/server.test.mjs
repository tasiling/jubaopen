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
// ── 自己上傳的頭像 ──
{
  const PIC = {"red": "UklGRgIDAABXRUJQVlA4IPYCAAAwHwCdASrwAPAAPzmczFwvLKokJRqIGeAnCWdu4XMuAILys4pjbNiAxewYm5Di3sBlBBHmQuqCHmO8T/GBv11YaOpOTtzSV2YRYRibhed6ea6sNHUwsQICd8ZNl80e82REEwK+UFc6NOBrxlkAt5UfE6ASmqzVScXj9Sx6pC7qbNGfd4Qcsv/v6hORON6IiXwddtSTh0OnVrwSea6sdLNSBiKrcC3WidSci2ycfKF7VrufMOKOlLs+hoxSHTM3VXYh7dbkuqIZI45kPmv/PMR94ojWh3lYKqklDzWOHfodnfS60Tdzhv7OUbe7+q6KKzxt9+ZUssiDNrVPlZAjK68+ssAA/sVz9rYdf8XRnGJaVAbtacPMRf+ovILrJdpiQJh0SBLIFeR8Ar5ByEeo6+EfB3iqVaWFRocxk2K08eZOFY8oEw3XRQFpkAU6e+beZql81uRYPlLgfoHuUMH7AiMs/yhMqc/a8ilpvA++srrW4vgJFyigycsfq5j0OZVM2uv7/v10uqB7agdri28Uvi/hDEaDljISYUxc6jwDbfz+4eYLnGEvgBSQNSYS8pjpySjA+Vngst8lryYPli2OmzGXsj7SdCupBct4+oeEztdKvpsXpTJHV0L080OS9HvAzT/ypYva8V8MOCZg5nLzRuy0UBRdlkHHvGDnrVnH523QfYrb0QPVnBFw5zgugxmUBjsaePF7nZZFEoCHwTcLBCAl/bGRE2XRPGbuSyJO6pdlxfGuM6Gr+SnN0yueFnj9OXt0bMzeW0Z6BtnnyO45FLAiIDTvhXtIl+T0Gw9CEMhwVRCCAKxcKH5Q4xRk/65bo1F2nqMV+DPNKyEMxMup/wIPlFEspuU6X7t8jMKJuHN087gaieogg4PJJUxwdPrR+CvNewL3V8ZByhVmXft1VxX3QcAuKqqz9TZxOKtfHk5e8Co2VEVrF2+tG6HakMo8asgqdAcxQgioOOYs8NA7o2ZpHvr9gxgoYFEiEdi4elMU3Rg7JAAAAA==", "blue": "UklGRmgDAABXRUJQVlA4IFwDAADQHwCdASrwAPAAPzmczVyvLCqko5H4eeAnCWVu3V+rNWN1LHiEg526Di5+sfAexjdgMoIIMyAlQPb1/B//ngQCI4aZ8NLK4sVlR/ceKCK7H6CK6wqP7jx8v7XBs+bRy+H3kHQHva64z11zlPK2JQYBTzRaO6Xu/lpI0gNEVGWE0RXUGihu3nRknmBb48+X6Ol55FC/JoQ7rCZaLxLQVGsqfAtBGkJcpA+iR+5cJ4yu+O03y/LD60uwF4teuNasjTIG2FJ2Om8RAPd128O3zcQl8aQbqwV/y+/btcMUtbr6rclgcssnE8Whypp9IUcBROcoVIPXfOHj5frR3UEWE0VPmFR/chgsAAD+4ub92SOtB9I7fl0gATbGKAES3vABb+JQwwab5RnwO3ejBtQpplCTwzP0B9ye4CY+TIT460E/51S7qBwO4BYDnHVxUNb9Dxqf2JGR92+3JSMB/v8Fd29vaDZz7ciGpD6c45mhDmj8I9/cJdBA3Jackwuwm3W77hWFDAUBYTUxS5LDt5/o0wb45tksOub1kV8JiTNuqeKXvchplTxLY/UeS465pYfAP3lGCW1dwrz2GA4AtCMJpGxcCuOLNBg79wbK/0Bb80O51apFg0YVzojZOwQCs+zwKkHWsCr5Gxx4uY4GcXUFo3eMdr0stM8tLd+tWCTWZAeICel5V589Whk+WBorsarqaau4cjYbihXV8V5j/69bIkIeAHkdfQtwzRbqjnftY23PXC98AokdHP08kEDRXTT1GVobZp5kvBPPh0lH7dibRzXoJ2m39msHsXbgWh+7gciIsb9zgI/dqeEfUfUJd9fsGMIAPGhUmCPn1+Dv4LEi4yPEtA+pBqxZluDywD31LE8+SknQ40Nu5OaCVmgEjTMSt2II4RKF144scG8JFTm3DnXd9Ykhi1wcdhYbDHNfHID+e7QV9WX2fCjPNCDkZAwHlJNc2hyyo2cemgGvongwkEO5lYcrh2+mxjwanfCOh+i3EB/J+oVbFZKMCMrBJo1aBOqwWRofu4G3zNdVXIGDwG4GALvcvbd60O5e271Mhfhn6pVC2IXRePeSU2OoHerLLd3bCscX2S5Y674tgMDTIbKrZaQOXQsdvWTt9fsGMH0jBUBaA5AAcJpcBmEAAA==", "jpg": "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAEMuMjoyKkM6NjpLR0NPZKZsZFxcZMySmnmm8dT++u3U6eX//////////+Xp////////////////////////////2wBDAUdLS2RXZMRsbMT//+n/////////////////////////////////////////////////////////////////////wAARCADwAPADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwBlFFFIzCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiinIjOcKKAG1IkLvzjA9TVhIUTnGT6mpKRaj3IVtkHUk08RIBjYPyp9FBVkFFFFADTGhzlRz7VG1uh6ZFTUUBZFR4HXp8w9qirQpjxI/Uc+ooJcexSop8kTRnnp2NMpkBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUU6NC7hRQAsURkPoo6mriqFGFGBQqhVAHQUtI0SsFFFFAwooooAKKKKACiiigAooooAQgEYIyKqzQ7DuX7v8qt0h5GDQJq5Qop8sfltjqD0plMzCiiigAooooAKKKKACiiigAooooAKKKKACrkCbI+ep5NV4E3yc9ByauUi4rqFFFFBQUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAyRN6FfyqkeDg1oVVuU2vuHQ/wA6CZLqQ0UUUyAooooAKKKKACiiigAooooAKKKKALVsuIycdTU1MiAES49KfSNVsFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABUc67ojxyOakpCAQQehoAoUUUUzIKKKKACiiigAooooAKKKKACiiigDQooopGoUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAFGT/WN9TTadJ/rG+pptMyCiiigAooooAKKKKACiiigAooooAvRnManOeKdUNs2Y8ehqakarYKKKKACiiigAooooAKKKKACiiigAooooAKKKKACkPAyaWo5m2xN78UAUzycmiiimZBRRRQAUUUUAFFFFABRRRQAUUUUAS277ZMHo3FW6z6uxPvjB79DSLi+g+iiigoKKKKACiiigAooooAKKKKACiiigAooooAKrXL5IQduTU7sEQse1USSSSepoJkwooopkBRRRQAUUUUAFFFFABRRRQAUUUUAFPikMb57dxTKKAL4IIBHQ0tVIZth2t93+VWhyMikaJ3FooooGFFFFABRRRQAUUUUAFFFFABRRVaebPyoeO59aAbsMml8xsD7oqOiimZBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAU+OVozxyPSmUUAXUkVx8p/Cn1njg5FTJcMvDfMP1pFqXctUVGs8bd8H3p4IIyDkUFC0UUUAFFIeBk0xpo1/iz9KAJKazqgyxxUD3JPCDHuagJJOScmglyJJZjJwOFqOiimQFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA7zH/vt+dHmP8A32/Om0UAB5OTRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQB//Z", "less": "UklGRk4BAABXRUJQVlA4TEIBAAAv78A7AA9wPfMb6h8Nef7jAY5r23aSax5Swi+F0qA0SqEEhubsf+/8Z9ZBRP8duG3jSLx+M7NXtsXzhMOf9UXaExOpBWpJWqJH8tDo6rL1StcGr8W1zmt0Tf4W1JBuDe4W1DCSUIMy9s6eqGOSUMcqp3eORANHOfKNRAMbCQ2s85auZaFFVXm9a1loUZO8lv3NUmky7B0rAa2G2rIsK1kGxypCK2lh6cqaWFqKrUCpLJn2JTW2bUm1bVlSsg0lVbb+fixs3aOY2NpHMbLpGZLD/vP1lPeUxz2qPO5R9J7PC7Fnq9izZOzZObYqCK1GYqug2OqL1nW0JoytNmkdS2vg0Oqa1u205qd5gWYNmlNoxqH5CGYrmstopqN5kGZJmkNhhqX5l2ZnmrthZqd5n84V0HkGOEdB5zfg3AieV/kzvhwA", "big": "UklGRoQDAABXRUJQVlA4IHgDAABQKgCdASosASwBP3G42WQ0ryymojC4gpAuCWdu/HyYw+ZByYvDcu497AZUUR5kBKsZ63wA/yoVkKJo4x4jRxjr4NsPYP8oGmFbKp/lA0wrYewf5Q+DbD2Dkbh0T2d8yiBBmDbD3KFA0pYeHGP/QalD89ipwd3roJDWVA1QcPXAytj4HEZXoRBL8EiPOe6lZj1zTR2wU0gaZIraoWvd8nrzVsJgTnySbo0cVKe5Qk2VmPQgrtxefpQNMIrF5tqtURP8wie/Y0ypW99zw990eFWtireJZpn+lbqus39N/YRawYLUMDUY8RlWUlqfy+cGg7IlqLZeSVlICWuDlQq/WIZYrsZTQdpFBfQXgxihYOZEq0kj2FNtAe3o3x/DI0iol4XYE8O2E0v1tMQgfS2Ib5KKP/whlrFJ/A8uUDTJI9h91ME+YP8oH0tiG8rpwbYewhV+mTag1HsH+UDIAAD++R2+pWX3+7MZzVQAAAAAL1AAgsbMU2O0xpCzgAnay0Hd5iG3Na3oAAB8YAWuxKJGyqstfjqgsqDK5KYASSduCgBwg61n/G4vIHhk+HdMONI1s7vgpd6HB1OAO4ZCu4IKOfcYvhrkOTkdanrtNj5QSNwERcoJoozmso3e5KxUC6pkdwbpcNdW1eVHCRPr4AQl35TN+/hXCV1owZJgBAQBxLS9gt7GiLMuPD5DeDSHcxDf+DryWUlYoS7/NK7KEshnHiVRe1qjkcBDIPjH0D7PY5SByR8xhqlL0Nh5+OyWqON6L6k+loFnBPUcib36KOahXnNmo4kbk1cfhh4F2UvCPa+gKzPKl6lpRbAIwYBkNy2pFd2HDqvzpmaUas+VkHWoyd+O065BAwxumoQswHfDtbwGED66YptPGhjW+nuZ0BgoSsImcBGG28l7BWh4SIFkDSE34nw7JXUNEhFgWyBd6SjoCIFPzwzBsWH2ynIbTWJPg7DsQoqY6dZ1/n77beIXwAgIA4lpewW9db8n1lTzQQLg+bXucMNAXxfYBFmMBFtT1lwfg39/2uPtQxchRiZt3Y057lYz8xde6N86ZIb7fg0Mt4k7p4/1zJLCI6I7KKr3muRYRPmN6xNjTCDQgn50mzgTaTUDIEi1jjZ2e+Bsxth2kg7hKSanoi+3MJBF7/uHX3Kk7fylwqiCGBEWAjWr/wYr7ZXbkoCAAAA=", "png": "iVBORw0KGgoAAAANSUhEUgAAAPAAAADwCAIAAACxN37FAAAE+UlEQVR4Xu3bXU4UWBCAUZzMgliHK3FJLsMn1zeZkBgiAt3Nj1XfPefdxK76UlwQv/y4v7+Din8qHwT+J2hSBE2KoEkRNCmCJkXQpAiaFEGTImhSBE2KoEkRNCmCJkXQpAiaFEGTImhSBE2KoEkRNCmCJkXQpAiaFEGTImhSBE2KoEkRNCmCJkXQpAiaFEGTImhSBE2KoEkRNCmCJkXQpAiaFEGTImhSBE2KoEkRNCmCJkXQpPyb+jQDfP35/dq/xc+v3679Izzny4/7e9O52Q35XkLiNxP01T4o4ueI+yqCvsgnRyzumwn6JUM6fsrZ9oa+ztiUH5P1Uy7071akLGsX+nXrUpa1C/1nq1OW9WOnPzkyKcv6wblBJ1OW9YlB51M+OevjfjnpqJrv7o77vGcFfVrND4761Kc8OY5a6nNO+IeYIy60ms851f2g1fxYfhrlJ0d+eW9RfX5kL7SaX1adTzPo6rbeV3JKwaCTe/ogvVnVgu5t6KPFJpYKOrabT1OaWyfo0lY+X2Z6kaAz+/iLGjMsBN3YxASBSRaChl/WBx04KqNsn+fuoLdPf6bVU10c9Oq5D7d3touDhqe2Br33hGyxdMIrg14663U2znlf0BunvNe6ae8LGl6wLOh1ByNg18yXBQ0v2xT0rlNRsmjym4KGV60JetGRSNoy/zVBwyV2BL3lPLSt2MKOoOFCC4JecRgOMX8XC4KGy00Pev5JOM3wjUwPGq4yOujhx+BYk/cyOmi4lqBJmRv05K9rjN3O3KDhBoImRdCkDA167BONX2buaGjQcBtBkyJoUiYGPfNxxlMDNzUxaLiZoEkRNCmCJkXQpIwLeuA3zrxg2r7GBQ1vIWhSBE2KoEkRNCmCJkXQpAiaFEGTImhSBE2KoEkRNCmCJkXQpAialHFB//z6LTXgumn7Ghc0vIWgSRE0KYImRdCkTAx62jfOPGfgpiYGDTcTNCmCJmVo0AMfZ/xm5o6GBg23ETQpgiZlbtAzn2g8GLuduUHDDQRNyuigx35dO9zkvYwOGq41PejJx+BMwzcyPWi4yoKgh5+Eo8zfxYKg4XI7gp5/GE6wYgs7goYLrQl6xXkI2zL/NUHDJTYFveVI9Cya/Kag4VXLgl50KjJ2zXxZ0PCyfUHvOhjbrZv2vqAn/3eJmHU1393tDFrTn2BjzYuDhj9a+eR4sPSErLB3touD1vQH2Vtz4cmxevoDbZ/n7gsNvykEvf2ozBGYZCFoj+l3Eai58Ib+pbGPvyUzvciF9oO8t8jUnLrQmr5NqeZg0N7TV4nV3Axa0xfq1ZwNWtOvStZ8d3f35cf9/asffrWvP7+v/vu/u2rKD1I/5fij9v6ulZ9GP2jPj1/yNR/x5Hjs2OfHCSmf8uR47Jy9Hvupj3hyHLvdA59b/Z9yPCf//Djzy9G5QT9IZn1myg9ODzqW9ckpC/p3q6+1lAX9Z+uylvJjnhyLs5byU4J+ydhrLeXnCPoiQ8rW8asEfbVPjlvEVxH0m3xQ3CK+maDf2Q2Jy/cdCZqU4345iTZBkyJoUgRNiqBJETQpgiZF0KQImhRBkyJoUgRNiqBJETQpgiZF0KQImhRBkyJoUgRNiqBJETQpgiZF0KQImhRBkyJoUgRNiqBJETQpgiZF0KQImhRBkyJoUgRNiqBJETQpgiZF0KQImhRBkyJoUgRNiqBJETQp/wF3mh6WfscTpgAAAABJRU5ErkJggg==", "anim": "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"};
  const ABC = "abcdefghijkmnpqrstuvwxyz23456789", id = (d) => "up-" + [...crypto.createHash("sha256").update(Buffer.from(d, "base64")).digest()].slice(0, 12).map((x) => ABC[x & 31]).join("");
  const get = (code, a, o) => fetch(B + "/hall/av/u/" + code + "/" + a, o), same = async (r, d) => r.status === 200 && Buffer.from(await r.arrayBuffer()).toString("base64") === d;
  const av = (c, name) => (c.v.players.find((p) => p.name === name) || {}).av, up = (c, d) => c.call({ t: "pic", a: id(d), d }), hi = (code, name, k, av, pic) => { const c = join(code, name, { k, quiet: true }); c.ws.on("open", () => c.send({ t: "hello", k, name, av, pic, fresh: true })); return c; };
  // 開房間的人、加入的人都帶著照片
  const k0 = key(), r = await J(B + "/api/room", { method: "POST", headers: { origin: B, "content-type": "application/json" }, body: JSON.stringify({ k: k0, name: "全零", mode: "uno", av: id(PIC.red) }) }), code = r.d.code;
  const a = hi(code, "全零", k0, id(PIC.red), PIC.red), b = hi(code, "弟弟", key(), id(PIC.jpg), PIC.jpg); await until(() => a.v && b.v && a.v.players.length === 2);
  ok(av(b, "全零") === id(PIC.red) && av(a, "弟弟") === id(PIC.jpg), "帶著照片開房間、加入房間：大家看到的都是照片");
  let g = await get(code, id(PIC.red)); ok(g.headers.get("content-type") === "image/webp" && /private/.test(g.headers.get("cache-control")) && g.headers.get("x-content-type-options") === "nosniff" && (await same(g, PIC.red)), "照片拿得到，而且和上傳的一模一樣（WebP）");
  g = await get(code, id(PIC.jpg)); ok(g.headers.get("content-type") === "image/jpeg" && (await same(g, PIC.jpg)), "iPhone 存的 JPEG 也可以");
  ok((await get("999999", id(PIC.red))).status === 404 && (await get(code, id(PIC.blue))).status === 404, "別的房號、沒有上傳過的代號：拿不到"); ok((await get(code, id(PIC.red), { method: "PUT", body: "x" })).status === 405, "不能從網址改照片");
  // 不合格的檔案
  const c = hi(code, "妹妹", key(), id(PIC.blue)); await until(() => c.v && a.v.players.length === 3); ok(/^[a-z]{2}-/.test(av(a, "妹妹")) && !/^up-/.test(av(a, "妹妹")), "說有照片但沒有傳來：先給內建頭像");
  for (const [n, d] of [["尺寸不是 240×240", PIC.big], ["PNG", PIC.png], ["會動的 WebP", PIC.anim], ["夾帶網頁程式的檔案", Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>".repeat(3)).toString("base64")], ["不是檔案的亂字", "###".repeat(60)], ["太大的檔案", Buffer.concat([Buffer.from(PIC.jpg, "base64"), Buffer.alloc(26000)]).toString("base64")]]) ok(!!((await up(c, d)) || {}).error, "不收：" + n);
  ok(!!(await c.call({ t: "pic", a: id(PIC.red), d: PIC.blue })).error, "代號和圖片對不上：不收"); ok(!!(await c.call({ t: "pic", a: "../../x", d: PIC.blue })).error && !!(await c.call({ t: "pic", a: id(PIC.blue), d: { x: 1 } })).error, "亂寫的代號和資料：不收");
  const was = av(a, "妹妹"); c.act({ t: "avatar", av: id(PIC.red) }); await nap(300); ok(av(a, "妹妹") === was && c.msgs.some((m) => m.t === "err"), "拿別人的照片代號來用：不行"); ok(/已經有人/.test((await up(c, PIC.red)).error), "傳和別人一樣的照片：請他換一張");
  // 換照片、換回內建頭像：舊的刪掉
  ok((await up(c, PIC.less)).d === 1, "無損的 WebP 也收"); c.act({ t: "avatar", av: id(PIC.less) }); ok(await until(() => av(b, "妹妹") === id(PIC.less)), "在房間裡換成照片：大家都看到");
  await J(B + "/_test/evict?room=" + code, { method: "POST", body: "" }); ok(await same(await get(code, id(PIC.less)), PIC.less), "伺服器重新啟動後，照片還在"); b.act({ t: "wish", mode: "uno" }); await nap(200);
  await nap(15200); c.act({ t: "avatar", av: "cl-1" }); ok(await until(async () => av(b, "妹妹") === "cl-1" && (await get(code, id(PIC.less))).status === 404), "換回內建頭像：伺服器上的照片刪掉");
  // 房主換掉別人的照片；一般玩家不行
  c.act({ t: "avReset", target: b.hi.pid }); await nap(300); ok(av(a, "弟弟") === id(PIC.jpg), "不是房主：不能換掉別人的照片"); a.act({ t: "avReset", target: b.hi.pid }); ok(await until(() => !/^up-/.test(av(a, "弟弟"))), "房主可以把別人的照片換成內建頭像"); ok(await until(async () => (await get(code, id(PIC.jpg))).status === 404, 2000), "換掉之後，伺服器上的照片刪掉");
  // 遊戲中不能換，斷線回來還在
  a.act({ t: "start" }); await until(() => a.v.status !== "lobby"); ok(/遊戲開始/.test(((await up(c, PIC.blue)) || {}).error), "遊戲開始後不收新照片"); ok(av(c, "全零") === id(PIC.red) && (await same(await get(code, id(PIC.red)), PIC.red)), "遊戲中照片都在");
  [a, b, c].forEach((x) => x.ws.close()); await J(B + "/_test/alarm?room=" + code, { method: "POST", body: "" }); ok((await get(code, id(PIC.red))).status === 404, "房間刪掉：照片也一起刪掉");
  // 離開房間
  const r2 = await make(B, "全零", "uno"), p = join(r2.d.code, "全零", { k: r2.k }), q = hi(r2.d.code, "弟弟", key(), id(PIC.blue), PIC.blue); await until(() => p.v && p.v.players.length === 2); ok(av(p, "弟弟") === id(PIC.blue), "弟弟帶著照片加入");
  q.act({ t: "leave" }); ok(await until(async () => (await get(r2.d.code, id(PIC.blue))).status === 404, 3000), "離開房間：照片馬上刪掉"); p.ws.close();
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
