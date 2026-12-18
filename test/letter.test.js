// 用法：bun test/letter.test.js — 情書普通版／豪華版的規則
const { Room } = require("../src/engine.js");
require("../src/party.js");

let timers = [];
let T = 1000000;
const opts = (mode) => ({
  mode,
  now: () => T,
  schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; },
  cancel: (h) => { h.done = true; },
});
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, set, goal) {
  timers = [];
  const r = new Room("1234", opts("letter"));
  r.settings.questions = goal || 3;
  if (set) r.settings.llSet = set;
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id);
  return r;
}
const L = Room.modes.letter;
const others = (ms, p) => ms.order.filter((id) => id !== p);
// 換成指定的手牌（被拿走的牌放回牌堆，張數不變）
// 牌不在牌堆時（在別人手上、棄牌區、蓋掉或翻開的牌），從牌堆拿一張和它對調
function take(ms, c, not) {
  let i = ms.deck.indexOf(c); if (i >= 0) { ms.deck.splice(i, 1); return; }
  const fill = ms.deck.shift();
  if (ms.burn === c) { ms.burn = fill; return; }
  i = ms.faceUp.indexOf(c); if (i >= 0) { ms.faceUp[i] = fill; return; }
  for (const id of ms.order) { for (const l of id === not ? [ms.played[id]] : [ms.hands[id], ms.played[id]]) { i = l.indexOf(c); if (i >= 0) { l[i] = fill; return; } } }
  throw new Error("找不到牌 " + c);
}
function give(ms, id, cards) { ms.deck.push(...ms.hands[id]); ms.hands[id] = []; cards.forEach((c) => { take(ms, c, id); ms.hands[id].push(c); }); }
function total(ms) { return ms.deck.length + (ms.burn != null ? 1 : 0) + ms.faceUp.length + ms.order.reduce((n, id) => n + ms.hands[id].length + ms.played[id].length, 0); }

// ── 普通版不變；豪華版 32 張、最多 8 人 ──
{
  const r = new Room("1234", opts("letter"));
  for (let i = 0; i < 5; i++) r.addPlayer("玩家" + i);
  expectErr(() => r.start(r.players[0].id), "普通版 5 個人不能開始");
  ok(r.status !== "playing", "普通版 5 個人沒有開始");
  const c = room(4);
  ok(c.ms.set === "classic" && total(c.ms) === 16 && c.view(c.players[0].id).party.set === "classic", "普通版還是 16 張");
  const p = room(8, "premium");
  ok(p.status === "playing" && p.ms.set === "premium" && total(p.ms) === 32, "豪華版 8 個人、32 張牌");
  const two = room(2, "premium");
  ok(two.ms.faceUp.length === 3 && total(two.ms) === 32, "豪華版兩個人也翻開三張");
}

// ── 衛兵：可以猜 0 和 9，不能猜 1；同一個數字兩種牌都算 ──
{
  const r = room(4, "premium"), ms = r.ms, p = ms.turn, [a, b] = others(ms, p);
  give(ms, p, [11, 4]); give(ms, a, [14]);
  expectErr(() => r.act(p, "play", { card: 11, target: a, guess: 1 }), "豪華版衛兵不能猜 1");
  r.act(p, "play", { card: 11, target: a, guess: 4 });
  ok(ms.out[a] && ms.last.outs[0] === a && ms.last.to === a, "猜 4 也猜中追隨者");
  const q = ms.turn, t = L.alive(ms).find((id) => id !== q);
  give(ms, q, [1, 4]); give(ms, t, [10]);
  r.act(q, "play", { card: 1, target: t, guess: 0 });
  ok(ms.out[t], "猜 0 猜中小丑");
}

// ── 刺客：被衛兵指定時，出衛兵的人出局，刺客丟掉重抽 ──
{
  const r = room(3, "premium"), ms = r.ms, p = ms.turn, [a] = others(ms, p);
  give(ms, p, [1, 4]); give(ms, a, [20]);
  const n0 = ms.deck.length;
  r.act(p, "play", { card: 1, target: a, guess: 5 });
  ok(ms.out[p] && !ms.out[a] && ms.played[a].includes(20) && ms.hands[a].length === (ms.turn === a ? 2 : 1) && !ms.hands[a].includes(20) && ms.deck.length === n0 - 2, "刺客反擊：猜什麼都一樣，出衛兵的人出局");
  ok(total(ms) === 32, "刺客重抽後牌數不變");
}

// ── 樞機主教：兩個人交換手牌，再偷看其中一人 ──
{
  const r = room(4, "premium"), ms = r.ms, p = ms.turn, [a, b] = others(ms, p);
  give(ms, p, [12, 4]); give(ms, a, [6]); give(ms, b, [3]);
  expectErr(() => r.act(p, "play", { card: 12, target: a, target2: a }), "樞機主教要選兩個不同的人");
  r.act(p, "play", { card: 12, target: a, target2: b, look: b });
  ok(ms.hands[a][0] === 3 && ms.hands[b][0] === 6, "樞機主教讓兩個人交換手牌");
  const v = r.view(p).party;
  ok(v.peek && v.peek.c[0][0] === b && v.peek.c[0][1] === 6 && /國王/.test(v.secret), "樞機主教看得到選的那個人的新手牌");
  ok(r.view(a).party.peek === null && r.view(b).party.secret === null, "被交換的人看不到別人的牌");
}
{
  // 選自己的話，自動偷看另一個人
  const r = room(3, "premium"), ms = r.ms, p = ms.turn, [a] = others(ms, p);
  give(ms, p, [12, 8]); give(ms, a, [2]);
  r.act(p, "play", { card: 12, target: p, target2: a });
  ok(ms.hands[p][0] === 2 && ms.hands[a][0] === 8 && r.view(p).party.peek.c[0][0] === a, "樞機主教可以選自己");
}

// ── 男爵夫人：偷看一到兩個人 ──
{
  const r = room(4, "premium"), ms = r.ms, p = ms.turn, [a, b] = others(ms, p);
  give(ms, p, [13, 4]); give(ms, a, [5]); give(ms, b, [19]);
  r.act(p, "play", { card: 13, target: a, target2: b });
  const v = r.view(p).party;
  ok(v.peek.c.length === 2 && /王子/.test(v.secret) && /主教/.test(v.secret), "男爵夫人同時看兩個人");
}

// ── 太后：比手牌，大的出局 ──
{
  const r = room(3, "premium"), ms = r.ms, p = ms.turn, [a] = others(ms, p);
  give(ms, p, [17, 2]); give(ms, a, [6]);
  r.act(p, "play", { card: 17, target: a });
  ok(ms.out[a] && !ms.out[p] && r.view(a).party.peek.k === "dow", "太后：數字大的人出局，兩個人都看得到");
}

// ── 追隨者：之後第一張要選人的牌一定要選到他；不選人的牌不算 ──
{
  const r = room(4, "premium"), ms = r.ms, p = ms.turn, [a, b, c] = others(ms, p);
  give(ms, p, [14, 2]);
  r.act(p, "play", { card: 14, target: b });
  ok(ms.syco === b && r.view(a).party.syco === b, "追隨者指定的人大家都看得到");
  const q = ms.turn;
  give(ms, q, [4, 3]);
  r.act(q, "play", { card: 4 });
  ok(ms.syco === b, "侍女不用選人，指定還在");
  const w = ms.turn;
  if (w !== b) {
    give(ms, w, [2, 3]);
    expectErr(() => r.act(w, "play", { card: 2, target: L.alive(ms).find((id) => id !== w && id !== b && !ms.safe[id]) }), "追隨者指定後一定要選他");
    r.act(w, "play", { card: 2, target: b });
    ok(ms.syco === null, "選過以後指定就用掉了");
  }
}
{
  // 指定自己，再出衛兵：衛兵不能選自己，沒有效果
  const r = room(3, "premium"), ms = r.ms, p = ms.turn;
  give(ms, p, [14, 4]);
  r.act(p, "play", { card: 14, target: p });
  while (ms.turn !== p) { const t = ms.turn; give(ms, t, [4, 4]); r.act(t, "play", { card: 4 }); }
  give(ms, p, [1, 2]);
  r.act(p, "play", { card: 1, target: "", guess: 5 });
  ok(/沒有效果/.test(ms.last.text) && ms.syco === null, "追隨者指定自己後，衛兵沒有效果");
}

// ── 主教：猜中拿信物，對方可以選擇重抽；時間到就留著 ──
{
  const r = room(4, "premium", 3), ms = r.ms, p = ms.turn, [a] = others(ms, p);
  give(ms, p, [19, 2]); give(ms, a, [3]);
  r.act(p, "play", { card: 19, target: a, guess: 3 });
  ok(ms.tokens[p] === 1 && ms.step === "redraw" && r.view(a).party.redraw.to === a, "主教猜中拿到信物，換對方決定");
  expectErr(() => r.act(p, "redraw", { yes: 1 }), "只有被猜中的人能決定重抽");
  r.act(a, "redraw", { yes: 1 });
  ok(ms.played[a].includes(3) && ms.hands[a].length === (ms.turn === a ? 2 : 1) && ms.step === "play" && ms.turn !== p, "選擇重抽：丟掉手牌再抽一張，換下一位");
  const q = ms.turn, t = L.alive(ms).find((id) => id !== q && !ms.safe[id]);
  give(ms, q, [19, 2]); give(ms, t, [8]);
  r.act(q, "play", { card: 19, target: t, guess: 8 });
  fire();
  ok(ms.step === "play" && ms.hands[t][0] === 8 && /不重抽/.test(ms.last.text), "時間到就留著手牌");
  ok(total(ms) === 32, "主教重抽後牌數不變");
}
{
  // 主教拿到最後一個信物：馬上獲勝
  const r = room(3, "premium", 2), ms = r.ms, p = ms.turn, [a] = others(ms, p);
  ms.tokens[p] = 1;
  give(ms, p, [19, 2]); give(ms, a, [5]);
  r.act(p, "play", { card: 19, target: a, guess: 5 });
  ok(r.status === "ended" && r.winnerId === p && r.view(a).party.roundWin.instant, "主教猜中湊滿信物，立刻獲勝");
}

// ── 警官：已經在棄牌區時出局，拿到信物 ──
{
  const r = room(3, "premium", 3), ms = r.ms, p = ms.turn;
  give(ms, p, [16, 2]);
  r.act(p, "play", { card: 16 });
  const q = ms.turn;
  give(ms, q, [1, 4]); give(ms, p, [6]);
  r.act(q, "play", { card: 1, target: p, guess: 6 });
  ok(ms.out[p] && ms.tokens[p] === 1 && ms.gains[0].id === p, "警官在棄牌區時出局，拿到信物");
}
{
  const r = room(3, "premium", 3), ms = r.ms, p = ms.turn, [a] = others(ms, p);
  give(ms, p, [1, 4]); give(ms, a, [16]);
  r.act(p, "play", { card: 1, target: a, guess: 6 });
  ok(ms.out[a] && ms.tokens[a] === 0, "警官拿在手上被猜中，不算");
}

// ── 牌堆抽完：伯爵加分、公主贏主教、小丑 ──
function deckOut(r) { const ms = r.ms; ms.burn = ms.burn != null ? ms.burn : 3; ms.deck.splice(0); }
{
  const r = room(3, "premium"), ms = r.ms, p = ms.turn, [a, b] = others(ms, p);
  give(ms, p, [4, 6]); give(ms, a, [5]); give(ms, b, [2]);
  ms.played[a].push(15, 15);
  deckOut(r);
  r.act(p, "play", { card: 4 });
  ok(ms.step === "roundEnd" && ms.roundWin.pids[0] === a && ms.roundWin.bonus[a] === 2, "兩張伯爵在棄牌區：5 變成 7，贏過國王");
}
{
  const r = room(3, "premium"), ms = r.ms, p = ms.turn, [a] = others(ms, p);
  give(ms, p, [4, 19]); give(ms, a, [8]);
  deckOut(r);
  r.act(p, "play", { card: 4 });
  ok(ms.roundWin.pids.length === 1 && ms.roundWin.pids[0] === a && ms.roundWin.pb, "比大小時公主贏過主教");
}
{
  const r = room(3, "premium", 3), ms = r.ms, p = ms.turn, [a, b] = others(ms, p);
  give(ms, p, [10, 4]);
  r.act(p, "play", { card: 10, target: a });
  ok(r.view(b).party.jester.to === a && r.view(a).party.jester.by === p, "小丑標記大家都看得到");
  L.eliminate(r, p, "測試");
  const q = ms.turn;
  if (q === a) { give(ms, a, [4, 7]); give(ms, b, [3]); } else { give(ms, b, [4, 2]); give(ms, a, [7]); }
  deckOut(r);
  r.act(q, "play", { card: 4 });
  ok(ms.roundWin.pids[0] === a && ms.tokens[a] === 1 && ms.tokens[p] === 1 && ms.roundWin.jester.got, "小丑猜中，出局了也拿到信物");
}
// ── 同時達到目標：並列的人加賽 ──
{
  const r = room(4, "premium", 2), ms = r.ms, p = ms.turn, [a, b, c] = others(ms, p);
  ms.tokens[a] = 1; ms.tokens[b] = 1;
  give(ms, p, [4, 2]); give(ms, a, [6]); give(ms, b, [16]); give(ms, c, [1]);
  ms.played[a].push(3); ms.played[b].push(3);
  deckOut(r);
  r.act(p, "play", { card: 4 });
  ok(r.status === "playing" && ms.roundWin.pids.length === 2 && ms.roundWin.tie.length === 2, "兩人同時湊滿：先不結束，加賽");
  fire();
  ok(ms.only.length === 2 && ms.out[p] && ms.bye[c] && !ms.out[a] && !ms.out[b] && ms.hands[p].length === 0, "加賽只有並列的人上場");
  ok(/加賽/.test(r.view(p).party.progress), "畫面寫著加賽");
}

// ── 隨機打完很多局：不會卡住、牌數不變、別人看不到手牌 ──
{
  let games = 0, rounds = 0;
  for (let g = 0; g < 400; g++) {
    const n = 2 + (g % 7), set = g % 5 === 0 ? "classic" : "premium";
    if (set === "classic" && n > 4) continue;
    const r = room(n, set, 1 + (g % 4)), ms = r.ms, size = set === "premium" ? 32 : 16;
    let steps = 0;
    while (r.status === "playing" && steps < 3000) {
      steps++;
      ok(ms.step !== "play" || total(ms) === size, "牌數不變（第 " + g + " 局）");
      if (ms.step === "roundEnd") { rounds++; fire(); continue; }
      if (ms.step === "redraw") { if (Math.random() < 0.3) fire(); else r.act(ms.redraw.to, "redraw", { yes: Math.random() < 0.5 ? 1 : 0 }); continue; }
      const p = ms.turn, v = r.view(p).party;
      ok(v.hand.length === 2 && ms.order.every((id) => id === p || r.view(id).party.hand !== v.hand), "輪到的人兩張牌");
      if (Math.random() < 0.08) { fire(); continue; }
      const hand = ms.hands[p], c = hand[Math.floor(Math.random() * 2)];
      const ch = L.choice(ms, p, c), pool = ch.pool.slice().sort(() => Math.random() - 0.5);
      let t1 = ch.F && pool.includes(ch.F) && Math.random() < 0.8 ? ch.F : pool[0], t2 = pool.find((id) => id !== t1);
      if (ch.k === "o2" && Math.random() < 0.5) t2 = "";
      const guess = [0, 2, 3, 4, 5, 6, 7, 8, 9][Math.floor(Math.random() * 9)];
      try { r.act(p, "play", { card: c, target: t1 || "", target2: t2 || "", guess, look: t2 }); } catch (e) { if (e.name === "TypeError" || e.name === "ReferenceError") throw e; }
    }
    ok(r.status === "ended", "第 " + g + " 局有打完（" + set + " " + n + " 人）");
    games++;
  }
  ok(games > 300 && rounds > 300, "隨機打了 " + games + " 局");
}

console.log("全部通過：" + passed + " 項檢查");
