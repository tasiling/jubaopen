// 用法：bun test/room.test.js
// 房間穩定度：有人離線或離開、房主換人、再玩一次、同時按鈕
const { Room } = require("../src/engine.js");
require("../src/party.js"); require("../src/tabletop.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { at: T + ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function pass(ms) {
  const end = T + ms;
  for (;;) {
    const h = timers.filter((t) => !t.done && t.at <= end).sort((a, b) => a.at - b.at)[0];
    if (!h) break;
    T = Math.max(T, h.at); h.done = true; h.fn();
  }
  T = end; timers = timers.filter((t) => !t.done);
}
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
const songs = (n) => Array.from({ length: n }, (_, i) => ({ id: "s" + i, title: "歌" + i, artist: "歌手" + (i % 6), year: 1980 + (i % 40), cat: "zh", difficulty: 1, preview: "u" + i, stopAt: 15, prompt: "", answer: "" }));
function room(mode, n, set, lib) {
  timers = [];
  const r = new Room("1234", opts(mode));
  Object.assign(r.settings, set || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i, "p" + i);
  r.start("p0", lib || []);
  return r;
}
// 房主換人：狀態存成 JSON，新房主用自己查到的歌單接手
function takeover(r, lib) {
  const snap = JSON.parse(JSON.stringify(r.snapshot()));
  r.clearTimer(); timers = [];
  const n = new Room("1234", opts(snap.mode));
  n.restore(snap, lib);
  return n;
}

// ── 音樂殺：輪到的人離線，不會永遠停住 ──
{
  const r = room("kill", 3, {}, songs(40));
  const id = r.current().id;
  ok(r.waitingFor() === id, "音樂殺：知道現在在等誰");
  ok(!r.skipOffline(15000), "音樂殺：在線上的人不會被跳過");
  r.player(id).connected = false;
  ok(!r.skipOffline(15000) && r.current().id === id, "音樂殺：剛離線先等一下");
  T += 16000;
  ok(r.skipOffline(15000) && r.current().id !== id && r.stage === "play", "音樂殺：離線太久就自動結束回合（要棄牌也會處理）");
  ok(r.player(id).hand.length <= r.player(id).hp, "音樂殺：自動棄到上限");
}
for (const dodge of [true, false]) {
  const r = room("kill", 2, {}, songs(40)), me = r.current(), foe = r.players.find((p) => p !== me);
  me.hand = [{ id: "x1", type: "music" }]; foe.hand = dodge ? [{ id: "x2", type: "dodge" }] : [];
  r.play(me.id, "x1", foe.id);
  foe.connected = false;
  r.skipOffline(15000); T += 16000; r.skipOffline(15000);
  ok(!r.pending && foe.hp === (dodge ? 3 : 2), "音樂殺：被指定的人離線" + (dodge ? "，有閃就自動出閃" : "、沒有閃就扣一滴"));
}
{
  const r = room("kill", 3, {}, songs(40)), id = r.current().id;
  r.leaveMid(id);
  ok(r.skipOffline(15000) && r.current().id !== id, "音樂殺：按了離開的人馬上跳過，不用等");
}
// ── 兩軍對決：第二首以後也播原曲 ──
{
  const r = room("kill", 2, {}, songs(40)), me = r.current(), foe = r.players.find((p) => p !== me);
  me.hand = [{ id: "x1", type: "duel" }];
  r.play(me.id, "x1", foe.id);
  const seqs = [];
  for (let k = 0; k < 3; k++) {
    const who = r.pending.turn, s = r.pending.options.find((x) => !r.pending.used.includes(x.id));
    r.act(who, "pick", { songId: s.id });
    r.act(who, "done");
    r.act(r.pending.voters[0], "vote", { ok: true });
    seqs.push(r.answerClip.sid === s.id);
  }
  ok(seqs.every(Boolean), "兩軍對決：每一首唱完都播那一首的原曲");
}
// ── 房主中途結束、有人中途離開 ──
{
  const r = room("uno", 3);
  let e = null; try { r.abort("p1"); } catch (x) { e = x; }
  ok(e && r.status === "playing", "只有房主可以中途結束");
  r.leaveMid("p2");
  ok(r.player("p2") && r.view("p0").players.find((p) => p.id === "p2").left, "中途離開：座位先留著");
  r.abort("p0");
  ok(r.status === "lobby" && r.players.length === 2 && !timers.some((t) => !t.done), "房主結束這一局：回到等待室，離開的人移出名單，倒數停掉");
  r.start("p0", []);
  ok(r.status === "playing", "可以接著開新的一局");
}
// ── 每一局有自己的代號 ──
{
  const r = room("halli", 2), g1 = r.view("p0").gid;
  r.status = "ended"; r.restart("p0");
  const g0 = r.view("p0").gid;
  r.start("p0", []);
  ok(g1 && !g0 && r.view("p0").gid && r.view("p0").gid !== g1, "再玩一次會換新的代號，畫面才知道要清掉上一局的記錄");
}
// ── 房主換人：新房主的歌單少了幾首，遊戲照樣進行 ──
for (const mode of ["bingo", "timeline", "cards", "hum", "emoji", "quiz"]) {
  for (let k = 0; k < 12; k++) {
    let r = room(mode, 3, { questions: 3 }, songs(90));
    pass(1000 * Math.floor(Math.random() * 60));
    if (r.status !== "playing") continue;
    r = takeover(r, k % 4 === 0 ? [] : songs(90).filter((s, i) => i % 3 === k % 3));
    for (let t = 0; t < 12 && r.status === "playing"; t++) {
      for (const p of r.players) JSON.stringify(r.view(p.id));
      ok(timers.some((x) => !x.done), mode + "：換房主後倒數繼續走");
      pass(20000);
    }
  }
}
// ── 房主換人：按鈴結算、提示這些小倒數也接得下去 ──
{
  let r = room("halli", 2);
  r.act(r.ms.turn, "flip");
  r.act("p1", "ring", { seq: r.ms.seq, rt: 300 });
  ok(r.ms.rings.length === 1, "德國心臟病：有人按鈴，等結算");
  r = takeover(r, []);
  pass(3000);
  ok(r.ms.rings.length === 0 && r.ms.last, "德國心臟病：剛按鈴就換房主，還是會結算");
}
{
  let r = room("emoji", 2, { questions: 1 }, songs(30));
  r.act(r.ms.giver, "pick", { i: 0 }); r.act(r.ms.giver, "clue", { text: "🌙⭐" });
  r = takeover(r, songs(30));
  pass(41000);
  ok(r.ms.step === "guess" && r.ms.rescueOpen, "Emoji 猜歌：換房主後，40 秒一樣會開放四選一");
}
// ── 傳情畫意：好幾個人同時按下一頁，只翻一頁 ──
{
  const r = room("telephone", 3);
  while (r.ms.step !== "show") pass(5000);
  const at = r.ms.showBook + ":" + r.ms.showPage;
  for (const p of r.players) r.act(p.id, "showNext", { at });
  ok(r.ms.showPage === 0, "傳情畫意：三個人同時按，只翻一頁");
  r.act("p1", "showNext", { at: "0:0" });
  ok(r.ms.showPage === 1, "傳情畫意：看到新的一頁後再按，正常往下翻");
}
// ── 幽靈筆跡：第 3、5、7 回合的眼睛真的能用 ──
{
  const r = room("phantom", 2), ms = r.ms, sp = ms.teams.sun.spirit, md = ms.teams.sun.mediums[0];
  r.act(sp, "choose", { i: 0 });
  r.act(md, "ask", { qs: ms.teams.sun.hand.slice(0, 2) });
  ms.banned = [];
  r.act(sp, "answer", { q: ms.ask.qs[0], text: "一二三" });
  ok(ms.pad[0].shown === 1 && ms.pad[0].capped, "幽靈筆跡：第一回合只寫一個字");
  while (!(ms.step === "turn" && ms.round === 3)) pass(1000);
  ok(r.view(md).party.eye, "幽靈筆跡：第 3 回合有沒寫完的線索，可以用眼睛");
  r.act(md, "eye", { clue: 0 });
  ok(ms.pad[0].shown === 2 && r.view(md).party.pad[0].text === "一二" && !r.view(md).party.eye, "幽靈筆跡：多看一個字，一回合一次");
  while (!(ms.step === "turn" && ms.round === 5)) pass(1000);
  r.act(md, "eye", { clue: 0 });
  ok(r.view(md).party.pad[0].text === "一二三" && !ms.pad[0].capped, "幽靈筆跡：全部看完就不再是沒寫完");
}
// ── 開不起來就退回等待室，不會卡在半開的狀態 ──
for (const mode of ["bingo", "cards", "timeline", "quiz", "fill"]) {
  timers = [];
  const r = new Room("1234", opts(mode));
  for (let i = 0; i < 3; i++) r.addPlayer("玩家" + i, "p" + i);
  let e = null; try { r.start("p0", songs(8).map((s) => ({ ...s, cat: "jp" }))); } catch (x) { e = x; }
  ok(e && r.status === "lobby" && !r.view("p0").party && !timers.some((t) => !t.done), mode + "：歌太少開不起來，房間留在等待室");
  r.start("p0", songs(90).map((s) => ({ ...s, lyricsAll: "" })));
  ok(r.status === "playing", mode + "：換好歌之後可以正常開始");
}
// ── 開場標題 ──
function introRoom(mode, n, lib) {
  timers = [];
  const r = new Room("1234", { ...opts(mode), introMs: () => 15000 });
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i, "p" + i);
  let e = null; try { r.start("p0", lib || []); } catch (x) { e = x; }
  return { r, e };
}
{
  const { r } = introRoom("guess", 3, songs(60));
  ok(r.status === "intro" && !r.pending && r.view("p1").intro.sub, "開場標題：先停在標題，題目還沒開始");
  pass(14000); ok(r.status === "intro", "開場標題：14 秒還在標題");
  const b = r.banner;
  pass(1500); ok(r.status === "playing" && r.pending.kind === "guess", "開場標題：15 秒後開始第一題");
  ok(r.banner === b, "開場標題：開始後不再跳一次大字蓋住畫面");
}
{
  const { r } = introRoom("guess", 3, songs(60));
  r.player("p2").connected = false;
  r.introReady("p0"); pass(4000); ok(r.status === "intro", "開場標題：還有人沒準備好，繼續等");
  r.introReady("p1"); pass(2000); ok(r.status === "intro", "開場標題：都準備好了（離線的不算），倒數 3 秒");
  pass(1500); ok(r.status === "playing", "開場標題：3 秒後開始");
}
{
  const { r } = introRoom("uno", 2);
  let e = null; try { r.introGo("p1"); } catch (x) { e = x; }
  ok(e && r.status === "intro", "開場標題：只有房主可以直接開始");
  r.introGo("p0"); pass(3500); ok(r.status === "playing", "開場標題：房主直接開始");
}
// ── 開場時先載好圖片：大家載好才開始，最多多等 20 秒，房主可以不等 ──
{
  const { r } = introRoom("uno", 3);
  r.introLoad("p0", 100); r.introLoad("p1", 30); // p2 是舊版網頁，不回報
  pass(15500); ok(r.status === "intro" && r.view("p0").intro.wait && r.view("p0").intro.load.p1 === 30, "載入：時間到了還有人沒載好，繼續等，畫面看得到進度");
  r.introLoad("p1", 100); pass(1200); ok(r.status === "playing", "載入：最後一個人載好就開始");
}
{
  const { r } = introRoom("uno", 2);
  r.introLoad("p0", 100); r.introLoad("p1", 10);
  r.introReady("p0"); r.introReady("p1"); pass(4000); ok(r.status === "intro", "載入：都按了準備好，還在載入就先等");
  r.introLoad("p1", 100); pass(3500); ok(r.status === "playing", "載入：載好了，3 秒後開始");
}
{
  const { r } = introRoom("uno", 2);
  r.introLoad("p1", 5); pass(15000 + 20000 + 1500); ok(r.status === "playing", "載入：最多多等 20 秒");
}
{
  const { r } = introRoom("uno", 2);
  r.introLoad("p1", 5); pass(16000); ok(r.status === "intro", "載入：直接開始前還在等");
  r.introGo("p0"); pass(1200); ok(r.status === "playing", "載入：房主按直接開始就不等");
}
{
  const { r } = introRoom("uno", 3);
  r.introLoad("p2", 5); r.player("p2").connected = false; pass(15500); ok(r.status === "playing", "載入：還沒載好的人離線了，就不等他");
}
{
  const { r, e } = introRoom("bingo", 2, songs(8));
  ok(e && r.status === "lobby", "開場標題：歌太少馬上告訴房主，不用等 15 秒");
}
{
  let { r } = introRoom("undercover", 3), msg = "";
  r.onFail = (m) => { msg = m; };
  r.removePlayer("p2", "p2"); pass(16000);
  ok(r.status === "lobby" && /至少需要 3/.test(msg), "開場標題：有人這時離開、人數不夠，退回等待室並說明原因");
}
{
  let { r } = introRoom("timeline", 2, songs(60));
  pass(5000); r = takeover(r, songs(60)); pass(11000);
  ok(r.status === "playing" && r.ms.step === "place", "開場標題：這時換房主，一樣會準時開始");
}
{
  const { r } = introRoom("kill", 2, songs(60));
  r.abort("p0"); pass(20000);
  ok(r.status === "lobby", "開場標題：房主可以先不玩，回到等待室");
}
console.log("全部通過：" + passed + " 項檢查");
