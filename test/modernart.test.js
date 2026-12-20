// 用法：bun test/modernart.test.js
const { Room } = require("../src/engine.js");
const MAX = require("../src/modernart.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("modernart"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.modernart;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
// 把輪到的人手上第一張換成指定的畫
function give(r, p, a, t) { const c = { id: "t" + Math.random().toString(36).slice(2, 8), a, t, v: 0 }; r.ms.hand[p].unshift(c); return c; }

{
  ok(MAX.makeDeck().length === 70, "70 幅畫");
  ok(MAX.ARTISTS.map((x) => x.c).join() === "12,13,14,15,16", "五位畫家 12～16 幅");
  ok(MAX.MIX.every((m, a) => Object.values(m).reduce((s, x) => s + x, 0) === MAX.ARTISTS[a].c), "每位畫家的拍賣方式加起來等於張數");
  expectErr(() => room(2), "2 個位子不能玩");
  const r = room(4), ms = r.ms;
  ok(ms.order.every((p) => ms.hand[p].length === 9 && ms.money[p] === 100), "4 人：每人 9 張、100 萬");
}
{
  // 公開喊價：出價、有人不跟、時間到成交，錢付給拍賣人
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.k = 0; ms.turn = a; ms.step = "play";
  const card = give(r, a, 0, "open");
  act(r, a, "play", { id: card.id });
  ok(ms.step === "auc" && ms.auc.type === "open", "開始公開喊價");
  act(r, b, "bid", { amt: 5 });
  expectErr(() => act(r, c, "bid", { amt: 5 }), "不能出一樣的價");
  expectErr(() => act(r, c, "bid", { amt: 500 }), "不能超過自己的錢");
  act(r, c, "bid", { amt: 8 });
  act(r, b, "pass"); act(r, a, "pass");
  ok(ms.step === "play" && ms.money[c] === 92 && ms.money[a] === 108 && ms.bought[c].length === 1, "其他人都不跟就成交：買家付 8 萬給拍賣人");
  ok(ms.turn === b, "下一位接著拍賣");
}
{
  // 拍賣人自己買：錢付給銀行；沒人出價：免費拿走
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.k = 0; ms.turn = a; ms.step = "play";
  let card = give(r, a, 1, "open");
  act(r, a, "play", { id: card.id });
  act(r, a, "bid", { amt: 6 }); act(r, b, "pass"); act(r, c, "pass");
  ok(ms.money[a] === 94 && ms.money[b] === 100 && ms.money[c] === 100, "拍賣人自己買，付給銀行");
  ms.k = 0; ms.turn = a; ms.step = "play";
  card = give(r, a, 1, "open");
  act(r, a, "play", { id: card.id });
  act(r, a, "pass"); act(r, b, "pass"); act(r, c, "pass");
  ok(ms.bought[a].length === 2 && ms.money[a] === 94, "沒人出價，拍賣人免費拿走");
}
{
  // 輪流出價：從左手邊開始，拍賣人最後
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.k = 0; ms.turn = a; ms.step = "play";
  const card = give(r, a, 2, "once");
  act(r, a, "play", { id: card.id });
  ok(ms.auc.q.join() === [b, c, a].join(), "順序：左手邊開始、拍賣人最後");
  expectErr(() => act(r, c, "bid", { amt: 3 }), "還沒輪到不能出價");
  act(r, b, "bid", { amt: 4 }); act(r, c, "pass");
  expectErr(() => act(r, a, "bid", { amt: 4 }), "要比目前最高價高");
  act(r, a, "bid", { amt: 7 });
  ok(ms.bought[a].length === 1 && ms.money[a] === 93, "拍賣人最後出最高價，自己買下付銀行");
}
{
  // 暗標：同價時拍賣人優先，再來是左手邊最近的人
  const r = room(4), ms = r.ms, [a, b, c, d] = ms.order;
  ms.k = 0; ms.turn = a; ms.step = "play";
  let card = give(r, a, 3, "sealed");
  act(r, a, "play", { id: card.id });
  act(r, d, "bid", { amt: 10 }); act(r, c, "bid", { amt: 10 }); act(r, b, "bid", { amt: 3 });
  ok(ms.step === "auc", "還有人沒出價就先等");
  expectErr(() => act(r, d, "bid", { amt: 12 }), "不能改價");
  act(r, a, "bid", { amt: 0 });
  ok(ms.bought[c].length === 1 && ms.money[c] === 90 && ms.money[a] === 110, "同價 10 萬：離拍賣人左手邊比較近的人得標");
  ms.k = 0; ms.turn = a; ms.step = "play";
  card = give(r, a, 3, "sealed");
  act(r, a, "play", { id: card.id });
  act(r, a, "bid", { amt: 5 }); act(r, b, "bid", { amt: 5 }); act(r, c, "bid", { amt: 1 }); act(r, d, "bid", { amt: 0 });
  ok(ms.bought[a].length === 1 && ms.money[a] === 105, "同價時拍賣人優先（付給銀行）");
}
{
  // 定價：開價不能超過自己的錢；沒人買，拍賣人自己買
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.k = 0; ms.turn = a; ms.step = "play";
  let card = give(r, a, 4, "fixed");
  act(r, a, "play", { id: card.id });
  ok(ms.step === "fixset", "先由拍賣人開價");
  expectErr(() => act(r, a, "price", { amt: 101 }), "定價不能超過自己的錢");
  act(r, a, "price", { amt: 20 });
  act(r, b, "pass"); act(r, c, "pass");
  ok(ms.bought[a].length === 1 && ms.money[a] === 80, "沒人買，拍賣人用定價買下付銀行");
  ms.k = 0; ms.turn = a; ms.step = "play";
  card = give(r, a, 4, "fixed");
  act(r, a, "play", { id: card.id });
  act(r, a, "price", { amt: 12 });
  act(r, b, "buy");
  ok(ms.bought[b].length === 1 && ms.money[b] === 88 && ms.money[a] === 92, "第一個說要買的人買下");
}
{
  // 雙拍：自己加第二幅；沒加就往下問，別人加了換他當拍賣人；都沒人加，免費拿走
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.k = 0; ms.turn = a; ms.step = "play";
  let d1 = give(r, a, 1, "double"), add = give(r, a, 1, "sealed");
  act(r, a, "play", { id: d1.id });
  ok(ms.step === "dbl" && ms.dbl.who === a, "雙拍先問拍賣人自己");
  expectErr(() => act(r, a, "add", { id: give(r, a, 2, "open").id }), "要同一位畫家");
  act(r, a, "add", { id: add.id });
  ok(ms.step === "auc" && ms.auc.type === "sealed" && ms.auc.cards.length === 2, "兩幅用第二幅的方式（暗標）一起拍賣");
  act(r, a, "bid", { amt: 0 }); act(r, b, "bid", { amt: 9 }); act(r, c, "bid", { amt: 2 });
  ok(ms.bought[b].length === 2 && ms.money[a] === 109, "兩幅一起賣");
  // 別人加
  ms.k = 0; ms.turn = a; ms.step = "play";
  d1 = give(r, a, 3, "double"); const cAdd = give(r, c, 3, "open");
  act(r, a, "play", { id: d1.id }); act(r, a, "noadd"); act(r, b, "noadd");
  ok(ms.dbl.who === c, "繞到下一位");
  act(r, c, "add", { id: cAdd.id });
  ok(ms.auc.seller === c && ms.auc.type === "open", "加畫的人當拍賣人");
  act(r, b, "bid", { amt: 4 }); act(r, a, "pass"); act(r, c, "pass");
  ok(ms.money[c] === 104 && ms.turn === a, "錢給新的拍賣人，接著從他的下一位輪");
  // 沒人加
  ms.k = 1; ms.turn = b; ms.step = "play";
  d1 = give(r, b, 0, "double");
  const nb = ms.bought[b].length;
  act(r, b, "play", { id: d1.id }); act(r, b, "noadd"); act(r, c, "noadd"); act(r, a, "noadd");
  ok(ms.bought[b].length === nb + 1 && ms.turn === c, "都沒人加，原本的人免費拿走");
}
{
  // 第五幅：回合結束、不拍賣；前三名 30／20／10；累積價值；沒進前三名不值錢
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.cnt = [4, 3, 3, 1, 0];
  ms.vals[3][0] = 30; // 翠林上回合拿過第一名
  ms.round = 2;
  ms.bought[a] = [{ id: "x1", a: 0, t: "open", v: 0 }, { id: "x2", a: 1, t: "open", v: 0 }];
  ms.bought[b] = [{ id: "x3", a: 2, t: "open", v: 0 }, { id: "x4", a: 3, t: "open", v: 0 }];
  ms.k = 2; ms.turn = c; ms.step = "play";
  const fifth = give(r, c, 0, "open");
  act(r, c, "play", { id: fifth.id });
  const L = ms.lastScore;
  ok(L.top.join() === "0,1,2", "名次：藍汐 5 幅、赤焰和金砂各 3 幅（同分時排前面的贏）");
  ok(ms.vals[0][1] === 30 && ms.vals[1][1] === 20 && ms.vals[2][1] === 10, "前三名放 30／20／10");
  ok(L.value[3] === 0, "翠林這回合沒進前三名，以前的 30 也不算");
  ok(ms.money[a] === 150 && ms.money[b] === 110, "賣給銀行：藍汐 30＋赤焰 20；金砂 10＋翠林 0");
  ok(ms.step === "score" && ms.bought[a].length === 0, "進入回合結算，買的畫都賣掉了");
  fire();
  ok(ms.round === 3 && ms.turn === a && ms.order.every((p) => ms.hand[p].length >= 6), "下一回合：每人多 6 張，從結束回合的人的下一位開始");
}
{
  // 累積價值：同一位畫家連續進前三名
  const r = room(3), ms = r.ms, [a] = ms.order;
  ms.vals[0] = [30, 20, 0, 0]; ms.round = 3; ms.cnt = [4, 2, 1, 0, 0];
  ms.bought[a] = [{ id: "y", a: 0, t: "open", v: 0 }];
  ms.k = 0; ms.turn = a; ms.step = "play";
  const before = ms.money[a], f = give(r, a, 0, "fixed");
  act(r, a, "play", { id: f.id });
  ok(ms.money[a] - before === 80, "藍汐這回合第一名：30＋20＋30＝80 萬");
}
{
  // 雙拍的第二幅是第五幅：兩幅都不拍賣
  const r = room(3), ms = r.ms, [a] = ms.order;
  ms.cnt = [3, 0, 0, 0, 0]; ms.k = 0; ms.turn = a; ms.step = "play";
  const d1 = give(r, a, 0, "double"), s2 = give(r, a, 0, "open");
  act(r, a, "play", { id: d1.id }); act(r, a, "add", { id: s2.id });
  ok(ms.step === "score" && ms.lastScore.unsold.length === 2 && ms.lastScore.cnt[0] === 5, "第二幅是第五幅：回合結束，兩幅都不拍賣");
}
{
  // 電腦整局：3、4、5 人都能打完四回合，錢不會變負數
  for (const n of [3, 4, 5]) {
    for (let g = 0; g < 8; g++) {
      const r = room(1, { bots: n - 1 }), ms = r.ms; let k = 0;
      while (r.status === "playing" && k < 6000) { fire(); k++; }
      ok(r.status === "ended" && ms.round === 4, n + " 人電腦對打打完四回合（第 " + g + " 局）");
      ok(ms.order.every((p) => ms.money[p] >= 0), "錢不會變負數");
      ok(ms.final && ms.final.rank.length === n, "有排名");
    }
  }
}
{
  // 畫面資料：別人的錢看不到，自己的看得到；暗標別人出多少看不到
  const r = room(3), ms = r.ms, [a, b] = ms.order;
  const v = M.view(r, a);
  ok(v.money === 100 && v.players[b].money === null && v.players[a].money === 100, "只看得到自己的錢");
  ok(v.hand.length === 10 && v.players[b].n === 10 && !v.players[b].hand, "看不到別人的手牌");
  ms.k = 0; ms.turn = a; ms.step = "play";
  const s = give(r, a, 0, "sealed");
  act(r, a, "play", { id: s.id }); act(r, b, "bid", { amt: 7 });
  const va = M.view(r, a), vb = M.view(r, b);
  ok(va.auc.sent.includes(b) && va.auc.myBid === null && vb.auc.myBid === 7 && !JSON.stringify(va).includes('"bids"'), "暗標只看得到誰出過價");
}
console.log("全部通過：" + passed + " 項檢查");
