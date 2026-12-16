// 用法：bun test/island.test.js
const { Room } = require("../src/engine.js");
const FI = require("../src/island.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("island"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.island;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
const tileOf = (ms, k) => ms.tiles.findIndex((t) => t.k === k);
// 把島排成固定的樣子，方便測試：依照 FI_TILES 的順序
function fixedIsland(ms) {
  FI.FI_TILES.forEach((t, i) => { ms.tiles[i] = { k: t.k, n: t.n, t: t.t || null, x: FI.FI_CELLS[i].x, y: FI.FI_CELLS[i].y, st: "dry" }; });
  ms.flood = ms.tiles.map((t, i) => i); ms.floodDis = [];
}

{
  const r = room(1, { coopRoles: 3 }), ms = r.ms, p = r.players[0].id;
  ok(ms.tiles.length === 24 && ms.tiles.filter((t) => t.st === "flood").length === 6, "開局：24 塊地、淹 6 塊");
  ok(ms.roles.length === 3 && ms.roles.every((R) => R.owner === p && R.hand.length === 2 && R.hand.every((c) => c.k !== "rise")), "一個人可以操作 3 個角色，每個角色 2 張牌、沒有水位上升");
  ok(ms.deck.length + ms.roles.reduce((t, R) => t + R.hand.length, 0) === 28, "寶物牌組共 28 張");
  ok(ms.roles.every((R) => ms.tiles[R.pos].k === FI.FI_ROLES[R.r].start), "角色從各自的起點出發");
  ok(ms.water === 2 && M.view(r, p).draw === 2, "普通難度：水位 2，每次翻 2 張淹水卡");
}
{
  // 移動、補強、行動用完會抽牌和淹水
  const r = room(2, { coopRoles: 2 }), ms = r.ms;
  fixedIsland(ms);
  ms.roles[0].r = "engineer"; ms.roles[1].r = "explorer";
  const R = ms.roles[0], O = ms.roles[1];
  R.pos = tileOf(ms, "landing"); O.pos = tileOf(ms, "landing");
  const right = M.at(ms, ms.tiles[R.pos].x + 1, ms.tiles[R.pos].y), down = M.at(ms, ms.tiles[R.pos].x, ms.tiles[R.pos].y + 1);
  expectErr(() => act(r, O.owner === R.owner ? "nobody" : O.owner, "move", { tile: right }), "不是你的角色不能動");
  ms.tiles[right].st = "flood"; ms.tiles[down].st = "flood";
  act(r, R.owner, "shore", { tiles: right + "," + down });
  ok(ms.tiles[right].st === "dry" && ms.tiles[down].st === "dry" && ms.left === 2, "工程師一個行動補強兩塊");
  const diag = M.at(ms, ms.tiles[R.pos].x + 1, ms.tiles[R.pos].y + 1);
  expectErr(() => act(r, R.owner, "move", { tile: diag }), "工程師不能斜走");
  act(r, R.owner, "move", { tile: right });
  ok(R.pos === right && ms.left === 1, "走一格用一個行動");
  ms.deck.push({ id: "x1", k: "earth" }, { id: "x2", k: "fire" });
  const floodBefore = ms.flood.length;
  act(r, R.owner, "end");
  ok(R.hand.some((c) => c.id === "x1") && R.hand.some((c) => c.id === "x2"), "結束後抽 2 張寶物卡");
  ok(ms.flood.length === floodBefore - 2 && ms.turn === 1 && ms.left === 3 && ms.step === "act", "翻 2 張淹水卡，換下一個角色");
  // 探險家可以斜走
  const Odiag = M.at(ms, ms.tiles[O.pos].x - 1, ms.tiles[O.pos].y + 1);
  if (Odiag >= 0) { act(r, O.owner, "move", { tile: Odiag }); ok(O.pos === Odiag, "探險家可以斜走"); }
}
{
  // 水位上升、手牌上限、拿寶物、輸的條件
  const r = room(1, { coopRoles: 2 }), ms = r.ms, p = r.players[0].id;
  fixedIsland(ms);
  const R = ms.roles[0];
  R.r = "messenger"; R.pos = tileOf(ms, "moon");
  R.hand = [{ id: "e1", k: "earth" }, { id: "e2", k: "earth" }, { id: "e3", k: "earth" }, { id: "e4", k: "earth" }];
  act(r, p, "capture");
  ok(ms.captured.earth && R.hand.length === 0 && ms.left === 2, "4 張同寶物卡站在神殿上拿到寶物");
  expectErr(() => act(r, p, "capture"), "拿過的寶物不能再拿");
  R.hand = [1, 2, 3, 4, 5].map((i) => ({ id: "w" + i, k: "wind" }));
  ms.deck.push({ id: "r1", k: "rise" }, { id: "f9", k: "fire" });
  ms.floodDis = [5, 6]; ms.flood = [7, 8, 9];
  act(r, p, "end");
  ok(ms.water === 3 && ms.step === "discard" && ms.need === 0 && R.hand.length === 6, "抽到水位上升：水位 +1；手牌 6 張要先丟牌");
  ok(ms.flood.slice(-2).sort().join() === "5,6", "淹水棄牌洗回牌堆頂");
  act(r, p, "discard", { card: "w1" });
  ok(ms.step === "act" && ms.turn === 1 && R.hand.length === 5, "丟到 5 張後繼續淹水、換下一個角色");
}
{
  // 神殿都沉了就輸
  const r = room(1, { coopRoles: 2 }), ms = r.ms, p = r.players[0].id;
  fixedIsland(ms);
  ms.roles.forEach((X) => { X.pos = tileOf(ms, "landing"); });
  ms.tiles[tileOf(ms, "ember")].st = "sunk";
  ms.tiles[tileOf(ms, "shadow")].st = "flood";
  ms.flood = [tileOf(ms, "shadow"), tileOf(ms, "shadow")];
  ms.deck.push({ id: "a1", k: "earth" }, { id: "a2", k: "earth" });
  act(r, ms.roles[0].owner, "end");
  ok(r.status === "ended" && ms.win === false && /火之水晶/.test(ms.final.small), "火之水晶的兩座神殿都沉了：輸");
}
{
  // 腳下的地沉了要游走；潛水員可以穿過淹水的地
  const r = room(2, { coopRoles: 2 }), ms = r.ms;
  fixedIsland(ms);
  const A = ms.roles[0], B = ms.roles[1];
  A.r = "pilot"; B.r = "engineer";
  A.pos = tileOf(ms, "landing");
  const bTile = M.at(ms, 2, 2); B.pos = bTile;
  ms.tiles[bTile].st = "flood";
  ms.flood = [bTile, 0, 0].slice(0, 1).concat([]);
  ms.flood = [bTile];
  ms.deck.push({ id: "b1", k: "earth" }, { id: "b2", k: "earth" });
  const left0 = M.near(ms, bTile, false).length;
  act(r, A.owner, "end");
  if (left0 > 1) {
    ok(ms.step === "swim" && ms.need === 1, "工程師腳下沉了，要選一塊地游過去");
    const to = M.view(r, B.owner).swimOpts[0];
    act(r, B.owner, "swim", { tile: to });
    ok(B.pos === to && ms.step === "act", "游到旁邊的地，遊戲繼續");
  }
  // 潛水員
  const D = ms.roles[ms.turn];
  D.r = "diver"; D.pos = M.at(ms, 0, 2);
  [M.at(ms, 1, 2), M.at(ms, 2, 2)].forEach((j) => { if (j >= 0) ms.tiles[j].st = "flood"; });
  const far = M.at(ms, 3, 2);
  ok(M.moves(ms, D).indexOf(far) >= 0, "潛水員一個行動可以穿過淹水的地");
  // 飛行員每回合可以飛一次
  D.r = "pilot"; D.flew = false;
  const anywhere = M.at(ms, 5, 3);
  act(r, D.owner, "move", { tile: anywhere });
  ok(D.pos === anywhere && D.flew, "飛行員飛到任何地方");
  expectErr(() => act(r, D.owner, "move", { tile: M.at(ms, 2, 0) }), "飛行員一回合只能飛一次");
}
{
  // 領航員、信差交牌、沙包、直升機、勝利
  const r = room(1, { coopRoles: 3 }), ms = r.ms, p = r.players[0].id;
  fixedIsland(ms);
  const N = ms.roles[0], Ms = ms.roles[1], X = ms.roles[2];
  N.r = "navigator"; Ms.r = "messenger"; X.r = "diver";
  N.pos = tileOf(ms, "landing"); X.pos = M.at(ms, 3, 2); Ms.pos = M.at(ms, 0, 3);
  const two = M.at(ms, 5, 2);
  act(r, p, "nav", { role: 2, tile: two });
  ok(X.pos === two, "領航員帶隊友走 2 格");
  expectErr(() => act(r, p, "nav", { role: 2, tile: M.at(ms, 0, 2) }), "領航員最多帶 2 格");
  ms.deck = [{ id: "d1", k: "earth" }, { id: "d2", k: "wind" }, { id: "d3", k: "fire" }]; // 不要抽到水位上升，免得有地沉掉
  act(r, p, "end"); fire();
  ms.turn = 1; ms.step = "act"; ms.left = 3;
  Ms.hand = [{ id: "m1", k: "ocean" }, { id: "m2", k: "heli" }];
  act(r, p, "give", { role: 2, card: "m1" });
  ok(X.hand.some((c) => c.id === "m1"), "信差可以把寶物卡交給遠方的隊友");
  expectErr(() => act(r, p, "give", { role: 2, card: "m2" }), "特殊卡不能交");
  const fl = M.at(ms, 4, 4); ms.tiles[fl].st = "flood";
  X.hand.push({ id: "s1", k: "sand" });
  act(r, p, "sand", { role: 2, card: "s1", tile: fl });
  ok(ms.tiles[fl].st === "dry", "沙包補強任何淹水的地");
  act(r, p, "heli", { role: 1, card: "m2", who: "1", tile: tileOf(ms, "landing") });
  ok(Ms.pos === tileOf(ms, "landing"), "直升機載人到任何地方");
  // 勝利
  ms.captured = { earth: true, wind: true, fire: true, ocean: true };
  ms.roles.forEach((Y) => { Y.pos = tileOf(ms, "landing"); });
  X.hand.push({ id: "h9", k: "heli" });
  act(r, p, "heli", { role: 2, card: "h9", win: 1 });
  ok(r.status === "ended" && ms.win && ms.final.big === "成功逃離！", "四件寶物、全員在降落場、用直升機：勝利");
}
{
  // 中途離開的人：輪到他的角色時，交給還在的人操作
  const r = room(2, { coopRoles: 2 }), ms = r.ms, a = r.players[0].id, b = r.players[1].id;
  r.leaveMid(b);
  ms.turn = 0; M.nextTurn(r);
  ok(ms.roles.every((R) => R.owner === a), "中途離開的人，他的角色交給還在房裡的人");
}
console.log("全部通過：" + passed + " 項檢查");
