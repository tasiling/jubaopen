// 用法：bun test/splendor.test.js
const { Room } = require("../src/engine.js");
const SPX = require("../src/splendor.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("splendor"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.splendor;
const act = (r, id, a, d) => M.act(r, id, a, d || {});

{
  const all = SPX.spCards();
  ok(all.length === 90 && all.filter((c) => c.lv === 1).length === 40 && all.filter((c) => c.lv === 2).length === 30 && all.filter((c) => c.lv === 3).length === 20, "發展卡 90 張：40／30／20");
  ok(SPX.SP_COL.every((c) => all.filter((x) => x.c === c).length === 18), "每種顏色 18 張");
  ok(SPX.SP_NOBLES.length === 10, "貴族 10 位");
}
{
  const r = room(3), ms = r.ms;
  ok(ms.bank.w === 5 && ms.bank.y === 5 && ms.nobles.length === 4, "3 人：每色 5 個、黃金 5 個、貴族 4 位");
  ok([1, 2, 3].every((lv) => ms.row[lv].length === 4), "每一級翻開 4 張");
  const p = ms.turn, P = ms.P[p];
  expectErr(() => act(r, ms.order[1], "take", { gems: "w,u,g" }), "還沒輪到不能拿");
  expectErr(() => act(r, p, "take", { gems: "w,w,u" }), "3 個要不同顏色");
  expectErr(() => act(r, p, "take", { gems: "w,u" }), "還有寶石時要拿 3 個");
  expectErr(() => act(r, p, "take", { gems: "y,w,u" }), "不能直接拿黃金");
  act(r, p, "take", { gems: "w,u,g" });
  ok(P.tok.w === 1 && P.tok.u === 1 && P.tok.g === 1 && ms.bank.w === 4 && ms.turn === ms.order[1], "拿 3 個不同顏色，換下一位");
  const q = ms.turn;
  act(r, q, "take", { gems: "r,r" });
  ok(ms.P[q].tok.r === 2 && ms.bank.r === 3, "拿 2 個同顏色");
  const s = ms.turn;
  expectErr(() => act(r, s, "take", { gems: "r,r" }), "少於 4 個不能拿 2 個同顏色");
  // 保留：拿黃金、補牌
  const c0 = ms.row[2][0];
  act(r, s, "reserve", { card: c0.id });
  ok(ms.P[s].res[0] === c0 && ms.P[s].tok.y === 1 && ms.row[2][0] !== c0 && ms.row[2][0], "保留桌上的卡：拿 1 個黃金、補一張新的");
  act(r, ms.turn, "reserve", { card: "deck3" });
  ok(ms.P[ms.order[0]].res[0].lv === 3 && M.view(r, ms.order[1]).players[ms.order[0]].res[0].hidden, "保留牌堆的卡：別人看不到是哪張");
}
{
  // 買卡：折扣、黃金補不足
  const r = room(2), ms = r.ms, p = ms.turn, P = ms.P[p];
  const card = { id: "zz", lv: 1, pt: 1, c: "k", cost: { u: 4 } };
  ms.row[1][0] = card;
  P.cards = [{ id: "b1", lv: 1, pt: 0, c: "u", cost: {} }];
  P.tok.u = 2; P.tok.y = 1;
  act(r, p, "buy", { card: "zz" });
  ok(P.cards.length === 2 && P.tok.u === 0 && P.tok.y === 0 && ms.bank.y === 6, "藍色卡折 1 個、2 個藍寶石加 1 個黃金付清");
  ok(M.points(P) === 1, "拿到分數");
  const q = ms.turn, Q = ms.P[q];
  ms.row[1][1] = { id: "yy", lv: 1, pt: 0, c: "w", cost: { r: 3 } };
  expectErr(() => act(r, q, "buy", { card: "yy" }), "寶石不夠不能買");
}
{
  // 超過 10 個要還；貴族來訪
  const r = room(2), ms = r.ms, p = ms.turn, P = ms.P[p];
  P.tok = { w: 3, u: 3, g: 2, r: 0, k: 0, y: 0 };
  act(r, p, "take", { gems: "r,k,w" });
  ok(ms.step === "discard" && ms.turn === p, "超過 10 個要還");
  expectErr(() => act(r, p, "discard", { gems: "w,w" }), "還的數量要剛好");
  expectErr(() => act(r, p, "discard", { gems: "y" }), "不能還沒有的寶石");
  act(r, p, "discard", { gems: "w" });
  ok(M.tokCount(P) === 10 && ms.turn !== p, "還完換下一位");
  const q = ms.turn, Q = ms.P[q];
  ms.nobles = [{ id: "nx", n: "測試貴族", need: { w: 1 } }];
  Q.cards = [{ id: "c1", lv: 1, pt: 0, c: "w", cost: {} }];
  act(r, q, "take", { gems: "u,g,r" });
  ok(Q.nobles.length === 1 && M.points(Q) === 3, "湊齊條件，貴族來訪 +3 分");
}
{
  // 到 15 分：這一輪打完才結束
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.P[b].cards = [{ id: "big", lv: 3, pt: 15, c: "k", cost: {} }];
  act(r, a, "take", { gems: "w,u,g" });
  act(r, b, "take", { gems: "w,u,g" });
  ok(ms.lastRound && r.status === "playing", "到 15 分：最後一輪");
  act(r, c, "take", { gems: "w,u,g" });
  ok(r.status === "ended" && ms.final.winners[0] === ms.names[b], "一輪打完才結束，最高分獲勝");
}
{
  // 電腦能把整局玩完
  for (let g = 0; g < 4; g++) {
    const r = room(1, { bots: 3 }), ms = r.ms;
    let steps = 0;
    while (r.status === "playing" && steps < 3000) {
      if (!String(ms.turn).startsWith("bot")) M.botTurn(r, ms.turn); else fire();
      steps++;
    }
    ok(r.status === "ended", "電腦和真人（自動）能把整局玩完（" + steps + " 步、第 " + ms.turnNo + " 輪）");
    ok(ms.final.rank[0].score >= 15, "有人到 15 分");
  }
}
console.log("全部通過：" + passed + " 項檢查");
