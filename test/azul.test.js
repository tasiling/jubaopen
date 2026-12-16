// 用法：bun test/azul.test.js
const { Room } = require("../src/engine.js");
const AZX = require("../src/azul.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("azul"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.azul;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
const emptyWall = () => [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0, 0]);

{
  const r = room(3), ms = r.ms;
  ok(ms.fac.length === 7 && ms.fac.every((f) => f.length === 4) && ms.bag.length === 100 - 28, "3 人：7 個工坊、每個 4 塊");
  ok([0, 1, 2, 3, 4].every((x) => [0, 1, 2, 3, 4].filter((r0) => AZX.wallColor(r0, AZX.wallCol(r0, x)) === x).length === 5), "牆上每列每種顏色剛好一格");
  // 從工坊拿：其他顏色進中央
  const p = ms.turn, P = ms.P[p];
  ms.fac[0] = [0, 0, 1, 2];
  act(r, p, "take", { src: "0", color: 0, line: 1 });
  ok(P.lines[1].length === 2 && ms.fac[0].length === 0 && ms.center.join() === "1,2", "拿 2 塊藍磚放第 2 行，其他的進中央");
  const q = ms.turn, Q = ms.P[q];
  expectErr(() => act(r, p, "take", { src: "c", color: 1, line: 0 }), "還沒輪到不能拿");
  // 從中央拿：拿到先手標記（扣分）
  act(r, q, "take", { src: "c", color: 1, line: 0 });
  ok(Q.lines[0].join() === "1" && Q.floor[0] === "F" && !ms.marker, "第一個從中央拿的人拿到先手標記");
  const s = ms.turn, S = ms.P[s];
  S.lines[2] = [3];
  ms.fac[1] = [4, 4, 4, 2];
  expectErr(() => act(r, s, "take", { src: "1", color: 4, line: 2 }), "已經有別的顏色的行不能放");
  S.wall[0][AZX.wallCol(0, 4)] = 1;
  expectErr(() => act(r, s, "take", { src: "1", color: 4, line: 0 }), "牆上那一列已經有這顏色就不能放");
  act(r, s, "take", { src: "1", color: 4, line: 1 });
  ok(S.lines[1].length === 2 && S.floor.length === 1, "放不下的掉到地板");
}
{
  // 計分：相鄰的橫排、直排
  const w = emptyWall();
  ok(M.placeScore(w, 2, 2) === 1, "旁邊沒有磚：1 分");
  w[2][1] = 1; w[2][3] = 1;
  ok(M.placeScore(w, 2, 2) === 3, "橫排連 3 塊：3 分");
  w[1][2] = 1;
  ok(M.placeScore(w, 2, 2) === 5, "橫 3 加直 2：5 分");
}
{
  // 一輪結束：貼磚、扣分、先手
  const r = room(2), ms = r.ms, [a, b] = ms.order, A = ms.P[a], B = ms.P[b];
  A.lines = [[2], [0, 0], [1], [], []];
  A.floor = [3, 3, 3];
  B.floor = ["F"];
  ms.fac = ms.fac.map(() => []); ms.center = [];
  M.tile(r);
  ok(A.wall[0][AZX.wallCol(0, 2)] && A.wall[1][AZX.wallCol(1, 0)] && !A.wall[2].some(Boolean), "排滿的行貼到牆上，沒排滿的留著");
  ok(A.lines[2].join() === "1" && A.lines[0].length === 0, "沒排滿的行保留到下一輪");
  ok(A.score === 0, "分數不會低於 0（+2 −4）");
  ok(ms.first === 1 && ms.turn === b && ms.round === 2, "拿先手標記的人下一輪先拿");
}
{
  // 結束：貼滿一整橫排，加上獎勵分
  const r = room(2), ms = r.ms, [a, b] = ms.order, A = ms.P[a];
  A.wall[0] = [1, 1, 1, 1, 0];
  A.lines[0] = [AZX.wallColor(0, 4)];
  for (let x = 1; x < 5; x++) A.wall[x][4] = 1;
  ms.fac = ms.fac.map(() => []); ms.center = [];
  A.score = 10;
  M.tile(r);
  ok(r.status === "ended", "有人貼滿一整橫排，這一輪結束遊戲就結束");
  ok(A.end.rows === 1 && A.end.cols === 1 && A.score === 10 + 10 + 2 + 7, "橫排 +2、直排 +7");
}
{
  // 電腦能把整局玩完
  for (let g = 0; g < 4; g++) {
    const r = room(1, { bots: g % 3 + 1 }), ms = r.ms;
    let steps = 0;
    while (r.status === "playing" && steps < 3000) {
      if (!String(ms.turn).startsWith("bot")) M.botTurn(r, ms.turn); else fire();
      steps++;
    }
    ok(r.status === "ended", "電腦和真人（自動）能把整局玩完（" + steps + " 步、" + ms.round + " 輪）");
    const tiles = ms.bag.length + ms.lid.length + ms.order.reduce((t, p) => t + ms.P[p].wall.flat().filter(Boolean).length + ms.P[p].lines.flat().length + ms.P[p].floor.filter((x) => x !== "F").length, 0) + ms.center.length + ms.fac.flat().length;
    ok(tiles === 100, "磁磚總數一直是 100 塊（" + tiles + "）");
  }
}
console.log("全部通過：" + passed + " 項檢查");
