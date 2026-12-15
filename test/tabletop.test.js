// 用法：bun test/tabletop.test.js
const { Room } = require("../src/engine.js");
const TT = require("../src/tabletop.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(mode, n, settings) {
  timers = [];
  const r = new Room("1234", opts(mode));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const act = (r, id, a, d) => Room.modes[r.mode].act(r, id, a, d || {});

// ── 出包魔法師 ──
{
  const r = room("abraca", 3), ms = r.ms;
  const total = ms.order.reduce((t, id) => t + ms.stones[id].length, 0) + ms.secret.length + ms.pile.length;
  ok(total === 36 && ms.secret.length === 4 && ms.order.every((id) => ms.stones[id].length === 5 && ms.life[id] === 6), "出包：36 顆石頭、每人 5 顆、4 顆秘密石、6 點生命");
  const me = ms.turn, v = Room.modes.abraca.view(r, me), other = ms.order.find((x) => x !== me);
  ok(v.racks[me].every((x) => x === 0) && v.racks[other].every((x) => x > 0), "出包：看不到自己的石頭，看得到別人的");
  // 施放成功
  ms.stones[me] = [3, 5, 6, 8, 8];
  const L = ms.order[(ms.order.indexOf(me) + 1) % 3], R = ms.order[(ms.order.indexOf(me) + 2) % 3];
  act(r, me, "cast", { n: 5 });
  ok(ms.life[L] === 5 && ms.life[R] === 5 && ms.stones[me].length === 4 && ms.used[5] === 1, "出包：閃電暴風雨，左右各扣 1");
  expectErr(() => act(r, me, "cast", { n: 3 }), "連續施法號碼不能變小");
  act(r, me, "cast", { n: 6 });
  ok(ms.life[L] === 4, "出包：暴風雪打左邊（下一位）");
  // 失敗：扣 1、換人、補滿
  ms.life[me] = 5;
  act(r, me, "cast", { n: 7 });
  ok(ms.life[me] === 4 && ms.turn === L && ms.stones[me].length === 5, "出包：喊錯扣 1、補回 5 顆、換下一位");
  expectErr(() => act(r, L, "stop", {}), "至少要施一次法");
}
{
  // 打倒別人：+3，其他存活者 +1
  const r = room("abraca", 3), ms = r.ms, me = ms.turn;
  const L = ms.order[(ms.order.indexOf(me) + 1) % 3], R = ms.order[(ms.order.indexOf(me) + 2) % 3];
  ms.stones[me] = [6, 6, 6, 8, 8]; ms.life[L] = 1;
  act(r, me, "cast", { n: 6 });
  ok(ms.step === "roundEnd" && ms.pts[me] === 3 && ms.pts[R] === 1 && ms.pts[L] === 0, "出包：打倒左邊的人得 3 分，存活的人 1 分");
  fire();
  ok(ms.step === "turn" && ms.roundNo === 2 && ms.order.every((id) => ms.life[id] === 6), "出包：下一輪重新開始");
}
{
  // 貓頭鷹加分、出完石頭得 3 分、反噬倒下
  const r = room("abraca", 2), ms = r.ms, me = ms.turn, o = ms.order.find((x) => x !== me);
  ms.stones[me] = [4, 8];
  act(r, me, "cast", { n: 4 });
  ok(ms.owls[me].length === 1 && ms.secret.length === 3, "出包：貓頭鷹拿一顆秘密石");
  act(r, me, "cast", { n: 8 });
  ok(ms.step === "roundEnd" && ms.pts[me] === 3 && ms.pts[o] === 0, "出包：出完石頭得 3 分（最多 3 分）");
  fire();
  const me2 = ms.turn, o2 = ms.order.find((x) => x !== me2);
  ms.life[me2] = 1; ms.stones[me2] = [2, 2, 3, 3, 3];
  act(r, me2, "cast", { n: 8 });
  ok(ms.step === "roundEnd" && ms.pts[o2] >= 1 && ms.result.why === "self", "出包：反噬倒下，其他人得 1 分");
}
{
  const r = room("abraca", 4);
  for (let i = 0; i < 5000 && r.status === "playing"; i++) {
    const ms = r.ms;
    if (ms.step === "turn") { try { act(r, ms.turn, "cast", { n: Math.max(ms.chain, 1 + Math.floor(Math.random() * 8)) }); } catch (e) { act(r, ms.turn, "stop"); } }
    else fire();
  }
  ok(r.status === "ended" && r.ms.final && Math.max(...Object.values(r.ms.pts)) >= 8, "出包：亂打也能打到 8 分結束");
}

// ── 13道線索 ──
{
  const r = room("clues13", 4, { c13Acts: "glass" }), ms = r.ms;
  ok(ms.colors === 8 && ms.informant.length === 4 && ms.order.every((id) => ms.deal[id].length === 5), "13線索：4 人用 8 色、每人 5 張、線人 4 張");
  ok(ms.order.every((id) => ["P", "L", "W"].every((t) => ms.deal[id].some((x) => x[0] === t))), "13線索：每人至少有人物、地點、武器各一");
  const [a, b, c, d] = ms.order;
  const pickA = ["P", "L", "W"].map((t) => ms.deal[a].find((x) => x[0] === t));
  expectErr(() => act(r, a, "pick", { cards: ms.deal[a].slice(0, 2).join(",") }), "要挑三張");
  act(r, a, "pick", { cards: pickA.join(",") });
  fire();
  ok(ms.step === "turn" && ms.case[b].join() === pickA.join() && ms.hand[a].length === 2, "13線索：挑好的三張變成下一位的案件");
  const v = Room.modes.clues13.view(r, b);
  ok(v.cases[b] === null && v.cases[c].length === 3 && v.hand.length === 2, "13線索：看不到自己的案件");
  // 問問題：答案 = 對方看得到的牌裡符合的張數
  const turn = ms.turn, to = ms.order.find((x) => x !== turn);
  const seen = Room.modes.clues13.seen(ms, to, null);
  ok(seen.length === 3 * 3 + 2, "13線索：4 人時看得到 11 張");
  const want = seen.filter((x) => TT.c13match(x, "0")).length;
  act(r, turn, "ask", { to, q: "0" });
  ok(ms.log[0].ans === want && ms.glass[to] === 2 && ms.turn !== turn, "13線索：問紅色，答案正確，放大鏡交給被問的人，回合結束");
  // 被問的人下一次輪到時有兩個行動
  while (ms.turn !== to) act(r, ms.turn, "pass");
  ok(ms.acts === 2, "13線索：拿到兩個放大鏡，有兩次行動");
  act(r, to, "inform", { i: 0 });
  ok(ms.known[to].includes(0) && ms.turn === to, "13線索：看線人牌，還有一次行動");
  // 不能指控看得到的牌
  const vis = Room.modes.clues13.seen(ms, to, null);
  const visP = vis.find((x) => x[0] === "P");
  expectErr(() => act(r, to, "accuse", { cards: [visP, "L0", "W0"].join(",") }), "不能指控看得到的牌");
  // 正確指控
  act(r, to, "accuse", { cards: ms.case[to].join(",") });
  ok(r.status === "ended" && ms.solved === to, "13線索：指控正確就獲勝");
}
{
  // 預設輪流制：每人每回合 1 次行動，不會有人一直問
  const r = room("clues13", 3), ms = r.ms;
  fire();
  ok(ms.noGlass && ms.acts === 1 && Room.modes.clues13.view(r, ms.turn).noGlass, "13線索：預設輪流制，每回合 1 次行動");
  const seenTurns = [];
  for (let k = 0; k < 6; k++) {
    const t = ms.turn, to = ms.order.find((x) => x !== t);
    seenTurns.push(t);
    act(r, t, "ask", { to, q: "M" });
    ok(ms.turn !== t && ms.acts === 1, "13線索：輪流制問完一題就換人（第 " + (k + 1) + " 題）");
  }
  ok(seenTurns.join() === ms.order.concat(ms.order).join(), "13線索：輪流制照順序輪，每個人問一樣多");
  const t2 = ms.turn;
  act(r, t2, "inform", { i: 0 });
  ok(ms.turn !== t2 && ms.known[t2].includes(0), "13線索：輪流制看線人牌也算一次行動，看完就換人");
}
{
  // 原版放大鏡：看線人牌時，放大鏡交給放大鏡最少的人
  const r = room("clues13", 4, { c13Acts: "glass" }), ms = r.ms;
  fire();
  const t = ms.turn, others = ms.order.filter((x) => x !== t);
  ms.glass[t] = 2; ms.glass[others[0]] = 3; ms.glass[others[1]] = 0; ms.glass[others[2]] = 1; ms.acts = 2;
  act(r, t, "inform", { i: 0 });
  ok(ms.glass[others[1]] === 1 && ms.turn === t && ms.acts === 1, "13線索：看線人牌，放大鏡給最少的人");
}
{
  // 錯誤指控：回合結束
  const r = room("clues13", 3), ms = r.ms;
  fire();
  const me = ms.turn, vis = Room.modes.clues13.seen(ms, me, null);
  const unseen = (t) => ["0","1","2","3","4","5","6"].map((c) => t + c).filter((x) => vis.indexOf(x) < 0 && ms.case[me].indexOf(x) < 0)[0];
  const acc = [unseen("P") || ms.case[me][0], ms.case[me][1], ms.case[me][2]];
  if (acc[0] !== ms.case[me][0]) {
    act(r, me, "accuse", { cards: acc.join(",") });
    ok(ms.wrong.length === 1 && ms.turn !== me && r.status === "playing", "13線索：指控錯誤，換下一位");
  } else ok(true, "13線索：（略過）");
}
{
  // 兩人局：沒有放大鏡，問題要指定左邊或右邊的手牌
  const r = room("clues13", 2), ms = r.ms;
  fire();
  ok(ms.colors === 6 && ms.informant.length === 8, "13線索：兩人用 6 色、線人 8 張");
  const me = ms.turn, o = ms.order.find((x) => x !== me);
  act(r, me, "ask", { to: o, q: "M", side: "L" });
  const want = ms.case[me].concat([ms.hand[o][0]]).filter((x) => TT.c13match(x, "M")).length;
  ok(ms.log[0].ans === want && ms.turn === o, "13線索：兩人局只算指定的手牌，一回合一個行動");
}

// ── 詐賭巫師 ──
const cardOf = (ms, k) => ms.cards.indexOf(k);
function giveCard(ms, id, k) {
  let c = ms.cards.findIndex((x, i) => x === k && !Object.values(ms.hand).some((h) => h.includes(i)));
  if (c < 0) { c = ms.cards.findIndex((x) => x === k); Object.values(ms.hand).forEach((h) => { const i = h.indexOf(c); if (i >= 0) h.splice(i, 1); }); }
  ms.deck = ms.deck.filter((x) => x !== c); ms.discard = ms.discard.filter((x) => x !== c);
  ms.on.forEach((arr) => { for (let i = arr.length - 1; i >= 0; i--) if (arr[i].c === c) arr.splice(i, 1); });
  ms.hand[id].push(c); return c;
}
{
  const r = room("cheaty", 3), ms = r.ms;
  ok(ms.order.every((id) => ms.hand[id].length === 8 && ms.coins[id] === 2) && ms.fighters.length === 5 && ms.step === "bet", "詐賭：3 人每人 8 張牌、2 金幣、5 隻鬥士");
  const [a, b, c] = ms.order;
  expectErr(() => act(r, a, "bet", { fighters: "0,1,2,3" }), "最多押 3 隻");
  act(r, a, "bet", { fighters: "0" }); act(r, b, "bet", { fighters: "0,1" }); act(r, c, "bet", { fighters: "2,3,4" });
  ok(ms.step === "cast" && ms.turn === ms.first, "詐賭：押完開始施法");
  ok(Room.modes.cheaty.view(r, b).bets === null, "詐賭：押注要到最後才公開");
  ms.judge = 2; ms.fighters = [0, 1, 2, 3, 4]; // 一般裁判：上限 7、驅散；鬥士力量 2～6
  // 讓 0 號鬥士變超強
  const t = ms.turn, card = giveCard(ms, t, "b5");
  act(r, t, "cast", { card, f: 0 });
  const vOther = Room.modes.cheaty.view(r, ms.order.find((x) => x !== t));
  ok(vOther.fighters[0].spells.length === 1 && vOther.fighters[0].spells[0].k === null, "詐賭：蓋著的法術別人看不到內容");
  // 偵測魔法
  const t2 = ms.turn, junk = ms.hand[t2][0];
  act(r, t2, "detect", { card: junk, f: 0 });
  ok(Room.modes.cheaty.view(r, t2).fighters[0].spells[0].k === "b5", "詐賭：偵測魔法看得到蓋著的法術");
  while (ms.step === "cast") act(r, ms.turn, "pass");
  const R = ms.result, F0 = Room.modes.cheaty.power(ms, 0);
  ok(R && R.winner === 0, "詐賭：+5 的鬥士贏了（力量 " + R.rows[0].power + "）");
  const prize = TT.CM_FIGHTERS[ms.fighters[0]].prize;
  ok(ms.coins[a] === 2 + prize * 2 && ms.coins[b] === 2 + prize && ms.coins[c] === 2, "詐賭：押 1 隻拿 2 倍、押 2 隻拿 1 倍、沒押到拿 0");
  ok(ms.order.every((id) => ms.hand[id].length <= 8), "詐賭：補牌不超過手牌上限");
  fire();
  ok(ms.roundNo === 2 && ms.step === "bet", "詐賭：進入第 2 輪");
}
{
  // 裁判：超過魔力上限 → 判出場
  const r = room("cheaty", 3), ms = r.ms;
  ms.order.forEach((id) => act(r, id, "bet", { fighters: "1" }));
  ms.judge = 1; // 風紀委員長：上限 4、判出場
  const t = ms.turn, c1 = giveCard(ms, t, "b5");
  act(r, t, "cast", { card: c1, f: 1 });
  const t2 = ms.turn, c2 = giveCard(ms, t2, "b2");
  act(r, t2, "cast", { card: c2, f: 1 });
  while (ms.step === "cast") act(r, ms.turn, "pass");
  ok(ms.result.rows[1].act === "eject" && ms.result.winner !== 1, "詐賭：魔力 5 超過上限 4，鬥士被判出場");
  ok(ms.order.every((id) => ms.coins[id] === 2), "詐賭：押被判出場的鬥士拿不到錢");
}
{
  // 不死鬥士加減相反、幽靈擋直接法術、裁判禁止的法術不能用
  const r = room("cheaty", 3), ms = r.ms;
  ms.fighters = [2, 3, 4, 5, 6];
  ms.order.forEach((id) => act(r, id, "bet", { fighters: "0" }));
  ms.judge = 4;
  const t = ms.turn, cc = giveCard(ms, t, "c5");
  act(r, t, "cast", { card: cc, f: 0 });
  ok(Room.modes.cheaty.power(ms, 0) === 4 + 5, "詐賭：骷髏兵被 -5 反而 +5");
  const t2 = ms.turn, dd = giveCard(ms, t2, "d2");
  expectErr(() => act(r, t2, "cast", { card: dd, f: 1 }), "幽靈不受直接法術");
  ms.judge = 3;
  const ff = giveCard(ms, t2, "fb");
  expectErr(() => act(r, t2, "cast", { card: ff, f: 2 }), "正直騎士禁止禁忌法術");
}
{
  const r = room("cheaty", 4);
  for (let i = 0; i < 3000 && r.status === "playing"; i++) {
    const ms = r.ms;
    if (ms.step === "bet") ms.order.forEach((id) => { if (!ms.bets[id]) act(r, id, "bet", { fighters: String(Math.floor(Math.random() * 5)) }); });
    else if (ms.step === "cast") {
      const id = ms.turn, h = ms.hand[id];
      const c = h.find((x) => TT.CM_SPELLS[ms.cards[x]].t !== "support" && Room.modes.cheaty.allowed(ms, ms.cards[x]));
      try { if (c !== undefined && Math.random() < 0.7) act(r, id, "cast", { card: c, f: Math.floor(Math.random() * 5) }); else act(r, id, "pass"); } catch (e) { act(r, id, "pass"); }
    } else fire();
  }
  ok(r.status === "ended" && r.ms.final && r.ms.roundNo === 3, "詐賭：三輪打完");
  ok(r.ms.cards.length === 72, "詐賭：72 張法術牌");
}

// ── 郎中闖江湖 ──
{
  const r = room("quacks", 3), ms = r.ms;
  const [a, b, c] = ms.order;
  const extra = ms.fortune.k === "pumpkin" ? 1 : 0;
  ok(ms.order.every((id) => ms.P[id].bag.length === 9 + extra && ms.P[id].inBag.length === 9 + extra) && ms.step === "brew", "郎中：起始袋子 9 顆（算命卡送南瓜就是 10 顆）");
  // 固定袋子順序來測
  const P = ms.P[a];
  ms.fortune = { k: "none", t: "" }; P.safeUsed = true; P.start = 0; ms.P[b].start = 0;
  P.inBag = ["o1", "r1", "w3", "w2", "w1", "w2", "w1"];
  act(r, a, "draw"); act(r, a, "draw");
  ok(P.pot[0].at === 1 && P.pot[1].at === 3, "郎中：南瓜放第 1 格，毒蘑菇遇到 1 顆南瓜多走 1 格（第 3 格）");
  act(r, a, "draw");
  ok(P.white === 3 && P.lastWhite, "郎中：櫻桃炸彈累計 3");
  act(r, a, "flask");
  ok(P.white === 0 && !P.flask && P.inBag.length === 5, "郎中：用藥瓶把最後一顆櫻桃炸彈放回袋子");
  expectErr(() => act(r, a, "flask"), "藥瓶一回合只能用一次");
  P.inBag = ["w3", "w3", "w2"];
  act(r, a, "draw"); act(r, a, "draw");
  ok(!P.boom && P.white === 6, "郎中：6 還沒爆");
  act(r, a, "draw");
  ok(P.boom && P.done && P.white === 8, "郎中：超過 7 就爆鍋");
  expectErr(() => act(r, a, "draw"), "爆鍋後不能再抽");
  // 烏鴉頭骨：挑一顆
  const Q = ms.P[b];
  Q.safeUsed = true; Q.inBag = ["b2", "g1", "w3", "o1"];
  act(r, b, "draw");
  ok(Q.blue && Q.blue.length === 2 && Q.blue.join() === "g1,w3", "郎中：烏鴉頭骨 2 看 2 顆");
  expectErr(() => act(r, b, "draw"), "要先決定烏鴉頭骨");
  act(r, b, "blue", { i: 0 });
  ok(Q.pot.length === 2 && Q.pot[1].chip === "g1" && Q.inBag.includes("w3") && !Q.blue, "郎中：挑了毒蜘蛛，櫻桃炸彈放回袋子");
  // 曼德拉草：把前一顆白色放回去
  Q.inBag = ["w2", "y1"];
  act(r, b, "draw"); act(r, b, "draw");
  ok(Q.white === 0 && Q.pot[Q.pot.length - 1].chip === "y1" && Q.inBag.includes("w2"), "郎中：曼德拉草把前一顆櫻桃炸彈趕回袋子");
  act(r, b, "stop");
  act(r, c, "stop");
  ok(ms.step === "buy", "郎中：大家都停了就結算，進入買材料");
  const ev = Q.eval;
  ok(ev.space === Q.pot[Q.pot.length - 1].at + 1, "郎中：得分格是最後一顆的下一格");
  ok(Q.eval.events.some((e) => e.includes("毒蜘蛛")), "郎中：毒蜘蛛是倒數第二顆，拿紅寶石");
  // 爆鍋的人要二選一
  expectErr(() => act(r, a, "buy", { chips: "o1" }), "爆鍋要先選");
  act(r, a, "choose", { c: "buy" });
  const coins = P.eval.coins;
  if (coins >= 3) { const before = P.bag.length; act(r, a, "buy", { chips: "o1" }); ok(P.bag.length === before + 1, "郎中：買一顆南瓜"); }
  expectErr(() => act(r, b, "buy", { chips: "y1" }), "第 1 回合還不能買曼德拉草");
  expectErr(() => act(r, b, "buy", { chips: "g1,g2" }), "兩顆要不同顏色");
  ms.order.forEach((id) => act(r, id, "done"));
  ok(ms.roundNo === 2 && ms.step === "brew", "郎中：進入第 2 回合");
}
{
  // 整場跑完
  const r = room("quacks", 4);
  for (let i = 0; i < 20000 && r.status === "playing"; i++) {
    const ms = r.ms;
    if (ms.step === "brew") {
      for (const id of ms.order) { const P = ms.P[id]; if (P.done) continue; if (P.blue) act(r, id, "blue", { i: 0 }); else if (P.white >= 5 && Math.random() < 0.6) act(r, id, "stop"); else act(r, id, "draw"); }
    } else if (ms.step === "buy") {
      for (const id of ms.order) { const P = ms.P[id]; if (P.ready) continue; if (P.boom && !P.choice) act(r, id, "choose", { c: Math.random() < 0.5 ? "vp" : "buy" }); if (!P.boom || P.choice === "buy") { const c = P.eval.coins; const opt = ["b4", "r4", "g4", "r2", "b2", "g2", "r1", "b1", "g1", "o1"].find((x) => TT.QK_PRICE[x] <= c); if (opt && !P.bought) act(r, id, "buy", { chips: opt }); } if (P.ruby >= 2) act(r, id, "ruby", { what: "drop" }); act(r, id, "done"); }
    } else fire();
  }
  ok(r.status === "ended" && r.ms.roundNo === 9 && r.ms.final, "郎中：9 回合打完");
  ok(r.ms.order.every((id) => r.ms.P[id].bag.filter((x) => x === "w1").length === 5), "郎中：第 6 回合多一顆櫻桃炸彈");
  console.log("  郎中分數：" + r.ms.final.rank.map((x) => x.score).join("、"));
}

// ── 幽靈筆跡 ──
{
  const r = room("phantom", 4), ms = r.ms, S = ms.teams.sun, M = ms.teams.moon;
  ok(!ms.coop && S.mediums.length === 1 && M.mediums.length === 1 && S.hand.length === 7 && M.hand.length === 7, "幽靈：4 人分兩隊，各 7 張題目卡");
  const vS = Room.modes.phantom.view(r, S.spirit), vM = Room.modes.phantom.view(r, S.mediums[0]);
  ok(vS.card && vS.card.length === 6 && vM.card === null, "幽靈：只有幽靈看得到物品卡");
  expectErr(() => act(r, M.spirit, "choose", { i: 0 }), "由日隊幽靈來選");
  ms.card = ["雨傘", "鏡子", "牙刷", "鬧鐘", "枕頭", "蠟燭"];
  act(r, S.spirit, "choose", { i: 0 });
  ok(ms.object === "雨傘" && ms.step === "turn" && ms.active === "sun", "幽靈：選好物品，日隊先");
  ok(Room.modes.phantom.view(r, M.mediums[0]).object === null && Room.modes.phantom.view(r, M.spirit).object === "雨傘", "幽靈：兩隊幽靈都知道物品，靈媒不知道");
  const sm = S.mediums[0], h = S.hand.slice(0, 2);
  expectErr(() => act(r, M.mediums[0], "ask", { qs: h.join(",") }), "還沒輪到月隊");
  act(r, sm, "ask", { qs: h.join(",") });
  ok(ms.step === "answer" && S.hand.length === 5, "幽靈：交出 2 張題目卡");
  expectErr(() => act(r, S.spirit, "answer", { q: h[0], text: "下雨" }), "答案不能用到物品的字");
  act(r, S.spirit, "answer", { q: h[0], text: "黑色長柄" });
  ok(ms.step === "reveal" && ms.pad[0].shown === 1, "幽靈：開始一個字一個字寫");
  const vOther = Room.modes.phantom.view(r, M.mediums[0]);
  ok(vOther.pad[0].text === "黑" && vOther.pad[0].q === null && vOther.pad[0].discardQ, "幽靈：對手看得到寫出的字和丟掉的題目，看不到回答的題目");
  ok(Room.modes.phantom.view(r, sm).pad[0].q, "幽靈：自己隊看得到回答的題目");
  fire();
  ok(ms.pad[0].shown === 2, "幽靈：過一下再多一個字");
  expectErr(() => act(r, M.mediums[0], "stop"), "只有自己隊的靈媒能喊停");
  act(r, sm, "stop");
  ok(ms.pad[0].done && ms.pad[0].stopped && S.hand.length === 7, "幽靈：喊停後補回 2 張");
  fire();
  ok(ms.active === "moon" && ms.step === "turn", "幽靈：換月隊");
  act(r, M.mediums[0], "guess", { text: "雨衣" });
  ok(ms.pad[1].type === "guess" && ms.pad[1].ok === 1 && ms.pad[1].text === "雨衣" && ms.step === "pause", "幽靈：猜「雨衣」，第 2 個字錯");
  fire();
  ok(ms.active === "sun" && ms.round === 2, "幽靈：第 2 回合");
  act(r, sm, "guess", { text: "雨傘" });
  ok(r.status === "ended" && ms.winTeam === "sun" && r.scores[sm] === 1 && r.scores[S.spirit] === 1, "幽靈：猜對了，日隊獲勝");
}
{
  // 合作模式：3 人，字數有上限
  const r = room("phantom", 3), ms = r.ms, S = ms.teams.sun;
  ok(ms.coop && !ms.teams.moon && S.mediums.length === 2, "幽靈：3 人是合作模式");
  ms.card = ["腳踏車|自行車|單車", "飛機", "火車", "潛水艇", "熱氣球", "機車|摩托車"];
  act(r, S.spirit, "choose", { i: 0 });
  act(r, S.mediums[0], "ask", { qs: S.hand.slice(0, 2).join(",") });
  act(r, S.spirit, "answer", { q: ms.ask.qs[1], text: "兩個輪子" });
  ok(ms.pad[0].done && ms.pad[0].capped && ms.pad[0].shown === 1, "幽靈：合作模式第 1 回合只顯示 1 個字");
  fire();
  ok(ms.round === 2 && ms.active === "sun", "幽靈：合作模式每回合都是同一隊");
  act(r, S.mediums[1], "guess", { text: "單車" });
  ok(r.status === "ended" && ms.winTeam === "sun", "幽靈：別名也算對（單車＝腳踏車）");
}
{
  // 8 回合都沒猜到：大家都輸
  const r = room("phantom", 4), ms = r.ms;
  act(r, ms.teams.sun.spirit, "choose", { i: 2 });
  for (let i = 0; i < 200 && r.status === "playing"; i++) {
    if (ms.step === "turn") act(r, ms.teams[ms.active].mediums[0], "guess", { text: "ㄅㄆㄇ" });
    else fire();
  }
  ok(r.status === "ended" && !ms.winTeam && ms.round === 9 && ms.final.none, "幽靈：8 回合沒猜到，大家都輸");
}
console.log("全部通過：" + passed + " 項檢查");
