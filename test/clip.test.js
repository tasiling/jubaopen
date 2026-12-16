// 原曲同步：大家的手機都載好才開始播、載不到就換一首。用法：bun test/clip.test.js
const { Room } = require("../src/engine.js");
require("../src/party.js");
let n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log("✘ " + m); } }
function songs(k, dz) {
  return Array.from({ length: k }, (_, i) => ({ id: "s" + i, title: "歌" + String.fromCharCode(0x4e00 + i * 7), artist: "歌手" + (i % 9), cat: "zh", year: 1980 + (i % 40), difficulty: (i % 3) + 1, stopAt: 15, preview: dz && i % 3 === 0 ? "dz:" + i : "http://x/" + i + ".m4a", prompt: "p", answer: "a" }));
}
function make(mode, people = 3, opt = {}) {
  let t = 1e6, q = [];
  const r = new Room("1234", { mode, clipSync: opt.sync !== false, now: () => t, schedule: (ms, fn) => { const it = { at: t + ms, fn }; q.push(it); return it; }, cancel: (h) => { q = q.filter((x) => x !== h); } });
  const ids = []; for (let i = 0; i < people; i++) ids.push(r.addPlayer("P" + i).id);
  Object.assign(r.settings, { questions: 10 }, opt.set || {});
  r.start(ids[0], songs(opt.songs || 60, opt.dz));
  const run = (ms) => { const end = t + ms; for (;;) { q.sort((a, b) => a.at - b.at); if (!q.length || q[0].at > end) break; const it = q.shift(); t = Math.max(t, it.at); it.fn(); } t = end; };
  const rep = (i, good, why) => r.clipReport(ids[i], { id: r.gate && r.gate.id, ok: good, why });
  return { r, ids, run, rep, now: () => t };
}
const clip = (r) => r.clipStep().clip;

for (const mode of ["bingo", "guess", "relay", "quiz", "timeline"]) {
  const setup = () => { let g; for (let k = 0; k < 60; k++) { g = make(mode); if (g.r.clipStep()) return g; } throw new Error("出不了聽歌題 " + mode); };
  // 都載好：準時開始
  let g = setup(), at = clip(g.r).at, end = g.r.timerEndsAt;
  g.ids.forEach((_, i) => g.rep(i, true)); g.run(at - g.now());
  ok(clip(g.r).at === at && g.r.timerEndsAt === end, mode + "：大家都載好就準時播");
  // 有人還沒好：往後等，倒數一起往後；他好了就馬上開始
  g = setup(); at = clip(g.r).at; end = g.r.timerEndsAt; const span = end - at;
  g.rep(0, true); g.rep(1, true); g.run(4000);
  ok(clip(g.r).at > g.now() && g.r.gateView().wait.join() === g.ids[2], mode + "：還有人沒載好就先等他");
  ok(g.r.timerEndsAt - clip(g.r).at === span, mode + "：作答時間不會被等待吃掉");
  g.rep(2, true);
  ok(clip(g.r).at - g.now() === 900 && g.r.timerEndsAt - clip(g.r).at === span, mode + "：等到了就馬上開始，作答時間一樣長");
  ok(!g.r.gateView().wait.length, mode + "：不再顯示等待");
  // 一直沒回報：最多等 9 秒左右就開始
  g = setup(); g.rep(0, true); g.rep(1, true); g.run(12500);
  ok(clip(g.r).at <= g.now() && g.r.clipStep(), mode + "：等太久就照常開始，不會卡住");
  // 有人載不到：換一首，而且題號、輪到誰不變
  g = setup(); const sid = g.r.clipStep().sid, qi = g.r.qIdx, turn = g.r.ms && g.r.ms.turn;
  ok(g.rep(1, false, "gone") === true, mode + "：有人載不到就通知大家");
  if (g.r.clipStep()) ok(g.r.clipStep().sid !== sid, mode + "：換成別首");
  ok(g.r.qIdx === qi && (g.r.ms && g.r.ms.turn) === turn, mode + "：題號和輪到誰都不變");
  ok(g.r.deadSongs[sid] === "gone", mode + "：記下放不出來的歌");
  // 離線、離開的人不用等
  g = setup(); at = clip(g.r).at; g.r.player(g.ids[2]).connected = false; g.rep(0, true); g.rep(1, true); g.run(at - g.now());
  ok(clip(g.r).at === at, mode + "：離線的人不用等");
}

// 同一個人一直載不到：換三首之後就不再為他換
{
  const g = make("bingo"); let swaps = 0;
  for (let k = 0; k < 6; k++) { for (let w = 0; w < 400 && (!g.r.gate || g.r.gate.done || !g.r.clipStep()); w++) g.run(100); g.rep(0, true); g.rep(1, true); g.rep(2, false, "net"); g.ids.forEach((_, i) => g.rep(i, i < 2)); g.run(15000); }
  swaps = Object.keys(g.r.deadSongs).length;
  ok(swaps === 3, "同一個人連續三首載不到，之後不再換歌（換了 " + swaps + " 首）");
}
// 大家都載不到：連續換四首還不行就照常開始，不會無限換
{
  const g = make("bingo"); let k = 0; while (k < 20 && (g.rep(0, false, "net"))) k++;
  ok(k <= 4, "全部載不到時不會無限換歌（" + k + "）");
  g.run(30000); ok(g.r.status === "playing", "還是可以繼續玩");
}
// 賓果：換歌後卡片還是 16 格、沒有重複、沒有放不出來的歌，後面都放得到
for (let z = 0; z < 60; z++) {
  const g = make("bingo", 4, { songs: 32 }), ms = g.r.ms;
  for (let k = 0; k < 12 && g.r.status === "playing"; k++) {
    const b = ms.cards[g.ids[0]].indexOf(ms.cur.id); if (b >= 0 && k % 2 && ms.step === "listen") g.r.act(g.ids[0], "mark", { i: b });
    if (g.r.status !== "playing") break;
    if (k % 3 === 0) { g.r.swapRow = 0; g.r.deaf = {}; g.rep(k % 4, false, "gone"); }
    if (k % 4 === 1) { g.r.deaf = {}; g.r.clipReport(g.ids[1], { nx: g.r.nextSid(), ok: false, why: "gone" }); }
    g.run(19000);
  }
  for (const id of g.ids) {
    const c = ms.cards[id];
    ok(c.length === 16 && new Set(c).size === 16, "賓果卡 16 格不重複");
    const left = c.filter((x, i) => g.r.deadSongs[x] && !ms.marks[id][i]);
    ok(!left.length, "卡上沒有放不出來又還沒圈的歌 " + left);
    ok(c.every((x, i) => ms.marks[id][i] || ms.calls.includes(x)), "卡上沒圈的歌都在歌單裡");
  }
  ok(new Set(ms.calls).size === ms.calls.length, "歌單沒有重複");
}
// 賓果：點錯被鎖住後，這首放不出來就取消鎖定
{
  const g = make("bingo", 2), ms = g.r.ms, i = ms.cards[g.ids[0]].findIndex((x) => x !== ms.cur.id);
  g.r.act(g.ids[0], "mark", { i }); ok(g.r.view(g.ids[0]).party.card[i].lock, "點錯會鎖住");
  g.rep(1, false, "gone"); const v = g.r.view(g.ids[0]).party;
  ok(!v.card[i].lock && !v.wrongNow && v.swapped, "換歌後取消鎖定，並說明換了一首");
}
// 沒聽到：重播一次，再不行就投票換歌
{
  const g = make("bingo", 3), ms = g.r.ms; g.ids.forEach((_, i) => g.rep(i, true)); g.run(6000);
  g.r.act(g.ids[1], "again"); ok(ms.cur.clip.at === g.now() + 1200 && g.r.timerEndsAt === g.now() + 16200, "重播：從頭播、倒數重新算");
  let e = ""; try { g.r.act(g.ids[1], "again"); } catch (x) { e = x.message; } ok(/重播過/.test(e), "每首只能重播一次");
  const s = ms.cur.id; g.r.act(g.ids[1], "nosound"); ok(ms.cur.id === s, "一個人說沒聲音還不會換"); g.r.act(g.ids[2], "nosound"); ok(ms.cur.id !== s && ms.step === "listen", "一半的人說沒聲音就換一首");
}
// Deezer 地區限制：這個房間之後都不用 Deezer 的歌
{
  const g = make("bingo", 3, { dz: true }), ms = g.r.ms; let k = 0;
  while (k++ < 40 && String(g.r.songs.find((s) => s.id === g.r.nextSid()).preview).indexOf("dz:")) g.run(18000);
  g.r.clipReport(g.ids[2], { nx: g.r.nextSid(), ok: false, why: "gone" });
  ok(g.r.noDz && ms.calls.slice(ms.ci + 1).every((id) => id[0] === "s" && Number(id.slice(1)) % 3), "有人不能聽 Deezer：後面都不再出 Deezer 的歌");
}
// 下一首先下載：看得到下一首的網址；換房主接得下去
{
  const g = make("bingo", 3); ok(g.r.view(g.ids[0]).gate.nx === g.r.ms.calls[1], "先告訴手機下一首要下載哪個檔");
  const h = make("guess", 3); h.run(40000); let seen = false; for (let i = 0; i < 40 && !seen; i++) { h.run(1000); seen = !!h.r.preSid; }
  const want = h.r.preSid; ok(seen, "猜歌：公布答案時就選好下一首"); for (let i = 0; i < 20 && h.r.preSid; i++) h.run(1000); ok(h.r.pending.song.id === want, "猜歌：下一題就是先下載的那首");
  const snap = JSON.parse(JSON.stringify(g.r.snapshot())), r2 = new Room("1234", { mode: "bingo", clipSync: true, now: g.now, schedule: () => 0, cancel: () => {} });
  r2.restore(snap, songs(60)); ok(r2.view(g.ids[1]).party.card.length === 16 && r2.clipReport(g.ids[1], { id: "舊的", ok: true }) === false, "換房主後畫面正常，舊的回報不會出錯");
}
// 沒開同步時（單機測試）行為和以前一樣
{ const g = make("bingo", 2, { sync: false }); ok(!g.r.gate && !g.r.view(g.ids[0]).gate, "沒開同步就不等"); g.run(17100); ok(g.r.ms.step === "reveal", "照原本的時間公布"); }

console.log(bad ? "失敗 " + bad + " 項" : "全部通過：" + n + " 項檢查");
process.exit(bad ? 1 : 0);
