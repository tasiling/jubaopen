// 用法：bun test/boss.test.js
const { Room } = require("../src/engine.js");
const BX = require("../src/boss.js");
let timers = [], NOW = 1e6;
const opts = (mode) => ({ mode, now: () => NOW, schedule: (ms, fn) => { const h = { at: NOW + ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
// 照時間先後觸發一個計時器
function step() { timers = timers.filter((t) => !t.done); if (!timers.length) return false; timers.sort((x, y) => x.at - y.at); const t = timers.shift(); NOW = Math.max(NOW, t.at); t.done = true; t.fn(); return true; }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("boss"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.boss;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
let cid = 0;
const card = (k, f) => ({ id: "z" + cid++, k, f });
// 指定輪到誰、錢幣在哪一格
function setTurn(r, p, pos) { const ms = r.ms; ms.k = ms.order.indexOf(p); ms.pos = pos; M.beginTurn(r); }

{
  const d = BX.makeDeck();
  ok(d.length === 98, "98 張影響卡");
  const c = (k) => d.filter((x) => x.k === k).length;
  ok(c("travel") === 21 && c("clan") === 24 && c("recruit") === 33 && c("boss") === 10 && c("stop") === 10, "旅行 21、家族 24、招募 33、老闆 10、阻止 10");
  ok(BX.SPACES.length === 16 && BX.TILES.length === 15, "16 筆生意、15 張生意牌");
  ok(BX.SPACES.every((s) => s.must.length + s.need >= 2 && s.need <= s.opt.length), "每筆生意至少要 2 個家族");
  expectErr(() => room(2), "2 個位子不能玩");
  const r3 = room(3), m3 = r3.ms;
  ok(m3.order.every((p) => m3.inv.filter((x) => x === p).length === 2 && m3.hand[p].length === 5), "3 人：每人兩位投資人、5 張牌");
  const r4 = room(1, { bots: 3 }), m4 = r4.ms;
  ok(m4.inv.filter((x) => x == null).length === 2 && m4.order.every((p) => m4.inv.filter((x) => x === p).length === 1), "4 人：每人一位，兩位放在版圖旁邊");
}
{
  // 擲骰移動跳過已經談成的格子；抽三張；手牌超過 12 張要丟
  const r = room(3), ms = r.ms, [a, b] = ms.order;
  ms.covered[1] = ms.covered[2] = true;
  setTurn(r, a, 0);
  M.move(ms, 2);
  ok(ms.pos === 4, "走 2 步跳過蓋掉的格子");
  setTurn(r, a, 0);
  expectErr(() => act(r, a, "draw"), "要先擲骰子才能抽牌");
  act(r, a, "roll");
  expectErr(() => act(r, a, "roll"), "一回合只能擲一次");
  ms.hand[a] = Array.from({ length: 9 }, () => card("recruit"));
  ms.t.startN = 9;
  act(r, a, "draw");
  ok(ms.step === "turn" && ms.turn === b && ms.hand[a].length === 12, "抽三張，輪到下一位");
  setTurn(r, b, 0);
  ms.hand[b] = Array.from({ length: 11 }, () => card("boss"));
  act(r, b, "roll"); act(r, b, "draw");
  ok(ms.step === "discard", "超過 12 張要丟牌");
  expectErr(() => act(r, b, "discard", { ids: [ms.hand[b][0].id] }), "要剛好丟到 12 張");
  act(r, b, "discard", { ids: ms.hand[b].slice(0, 2).map((c) => c.id) });
  ok(ms.hand[b].length === 12 && ms.step === "turn", "丟到 12 張就換人");
  // 回合開始有 10 張以上一定要談
  const c = ms.turn;
  ms.hand[c] = Array.from({ length: 10 }, () => card("recruit"));
  setTurn(r, c, 0);
  act(r, c, "roll");
  expectErr(() => act(r, c, "draw"), "手上 10 張以上不能只抽牌");
}
{
  // 談生意：老闆提分配、提供家族的人同意、成交分錢
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.inv = [a, b, c, a, b, c];
  ms.order.forEach((p) => (ms.hand[p] = []));
  setTurn(r, a, 0); // 台北：龍（必要），鯨或竹選一個，4 股
  act(r, a, "deal");
  ok(ms.step === "nego" && ms.ng.boss === a && ms.ng.V === 1, "打開談判，每股 1 萬");
  expectErr(() => act(r, a, "offer", { use: { 0: a }, sh: {} }), "選填的家族要選一個");
  expectErr(() => act(r, a, "offer", { use: { 0: a, 1: c }, sh: {} }), "鯨家不是 c 的");
  expectErr(() => act(r, b, "offer", { use: { 0: a, 1: b }, sh: { [b]: 1 } }), "只有老闆能提分配");
  act(r, a, "offer", { use: { 0: a, 1: b }, sh: { [b]: 1 } });
  expectErr(() => act(r, a, "close"), "鯨家還沒同意");
  expectErr(() => act(r, c, "yes", { oseq: ms.ng.oseq }), "不需要 c 同意");
  act(r, b, "no", { oseq: ms.ng.oseq });
  act(r, b, "ask", { n: 2 });
  act(r, a, "offer", { use: { 0: a, 1: b }, sh: { [b]: 2 } });
  act(r, b, "yes", { oseq: ms.ng.oseq });
  ok(ms.ng.closeAt, "大家都同意：開始倒數自動成交");
  act(r, a, "close");
  ok(ms.money[a] === 2 && ms.money[b] === 2 && ms.covered[0] && ms.done === 1, "成交：老闆 2 股、鯨家 2 股，每股 1 萬");
  ok(ms.pos === 1 && ms.turn === b, "錢幣移到下一格，換老闆的下一位");
}
{
  // 老闆自己的投資人就湊齊：直接成交
  const r = room(3), ms = r.ms, [a] = ms.order;
  ms.inv = [a, a, null, null, null, null];
  setTurn(r, a, 0);
  act(r, a, "deal");
  ok(ms.done === 1 && ms.money[a] === 4, "自己湊齊，4 股全拿");
}
{
  // 家族卡頂替、旅行卡派走、阻止卡取消、我是大老闆搶位子、招募搶投資人
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.inv = [b, b, c, c, null, null];
  ms.order.forEach((p) => (ms.hand[p] = []));
  const clan0 = card("clan", 0), tr0 = card("travel", 0), trW = card("travel", -1), st = card("stop"), bs = card("boss");
  ms.hand[a] = [clan0]; ms.hand[c] = [tr0, trW, bs]; ms.hand[b] = [st];
  setTurn(r, a, 0);
  act(r, a, "deal");
  act(r, a, "clan", { id: clan0.id });
  ok(M.canGive(ms, 0, a) && M.canGive(ms, 0, b), "龍家：b 的投資人或 a 的家族卡都能提供");
  expectErr(() => act(r, c, "travel", { id: tr0.id, f: 1 }), "龍家的旅行卡不能派鯨家");
  act(r, c, "travel", { id: tr0.id, f: 0 });
  ok(!M.canGive(ms, 0, b) && M.canGive(ms, 0, a), "龍家投資人去旅行了，家族卡還在");
  act(r, b, "stop", { id: st.id });
  ok(M.canGive(ms, 0, b) && !ms.lp, "阻止卡取消旅行");
  expectErr(() => act(r, b, "stop", { id: st.id }), "阻止卡不能再被阻止／已經沒有可以阻止的");
  act(r, c, "travel", { id: trW.id, cid: clan0.id });
  ok(!M.canGive(ms, 0, a) && ms.ng.clans.length === 0, "萬用旅行卡把家族卡送走（兩張都丟掉）");
  act(r, a, "offer", { use: { 0: b, 1: b }, sh: { [b]: 3 } });
  act(r, c, "boss", { id: bs.id });
  ok(ms.ng.boss === c && !ms.ng.offer, "c 喊我是大老闆，提案清掉");
  NOW += 8000;
  expectErr(() => act(r, b, "stop", { id: "nope" }), "超過時間就不能阻止");
  act(r, c, "giveup");
  ok(ms.step === "turn" && ms.turn === a, "c 放棄：換老闆 c 的下一位");
  // 招募：版圖旁邊還有人時要先招募他們
  ms.hand[a] = [card("recruit"), card("recruit"), card("recruit")];
  setTurn(r, a, 5);
  expectErr(() => act(r, a, "recruit", { ids: ms.hand[a].map((x) => x.id), f: 0 }), "要先招募版圖旁邊的投資人");
  act(r, a, "recruit", { ids: ms.hand[a].map((x) => x.id), f: 4 });
  ok(ms.inv[4] === a && ms.hand[a].length === 0, "三張招募卡招募鳶家");
}
{
  // 第 10 筆生意後擲骰決定結束；第 15 筆一定結束
  const r = room(3), ms = r.ms, [a] = ms.order;
  ms.inv = [a, a, a, a, a, a];
  ms.done = 14;
  setTurn(r, a, 0);
  act(r, a, "deal");
  ok(r.status === "ended" && ms.final && ms.final.unit === "萬", "第 15 筆後遊戲結束");
}
{
  // 電腦整局：3～6 人都能結束，錢不會變負數
  let deals = 0, games = 0;
  for (const n of [3, 4, 5, 6]) {
    for (let g = 0; g < 6; g++) {
      const r = room(1, { bots: n - 1 }), ms = r.ms; let k = 0;
      r.players[0].left = true; // 真人離開：由電腦代打
      while (r.status === "playing" && k < 60000 && step()) k++;
      ok(r.status === "ended", n + " 人電腦對打能結束（第 " + g + " 局，第 " + ms.done + " 筆）");
      ok(ms.order.every((p) => ms.money[p] >= 0), "錢不會變負數");
      deals += ms.done; games++;
    }
  }
  ok(deals / games >= 9, "平均每局談成 " + (deals / games).toFixed(1) + " 筆");
}
{
  // 畫面資料：看不到別人的手牌
  const r = room(3), ms = r.ms, [a, b] = ms.order;
  const v = M.view(r, a);
  ok(v.hand.length === 5 && v.players[b].n === 5 && !v.players[b].hand, "只看得到自己的手牌");
}
console.log("全部通過：" + passed + " 項檢查");
