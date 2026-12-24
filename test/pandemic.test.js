// 用法：bun test/pandemic.test.js
const { Room } = require("../src/engine.js");
const PD = require("../src/pandemic.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("pandemic"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.pandemic;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
const city = (k, id) => ({ id: id || "x" + k, t: "city", c: k });
const total = (ms) => Object.keys(ms.cubes).reduce((t, k) => t + ms.cubes[k].B + ms.cubes[k].Y + ms.cubes[k].K + ms.cubes[k].R, 0);
// 地圖的連線是雙向的
Object.keys(PD.PD_NB).forEach((k) => PD.PD_NB[k].forEach((j) => ok(PD.PD_NB[j] && PD.PD_NB[j].indexOf(k) >= 0, "連線雙向：" + k + "-" + j)));
ok(Object.keys(PD.PD_CITY).length === 48 && ["B", "Y", "K", "R"].every((c) => Object.keys(PD.PD_CITY).filter((k) => PD.PD_CITY[k][1] === c).length === 12), "48 座城市，每種顏色 12 座");
{
  const r = room(1, { coopRoles: 3 }), ms = r.ms;
  ok(ms.roles.length === 3 && ms.roles.every((R) => R.hand.length === 3 && R.pos === "atlanta"), "3 個角色各 3 張牌，從亞特蘭大出發");
  ok(ms.pdeck.filter((c) => c.t === "epi").length === 4 && ms.pdeck.length === 53 - 9 + 4, "入門：4 張疫情擴散卡混進玩家牌堆");
  const q = ms.roles.some((R) => R.r === "quarantine");
  if (!q) ok(total(ms) === 18 && ms.idis.length === 9, "開局感染 9 座城市共 18 個方塊");
}
{
  // 爆發連鎖
  const r = room(1, { coopRoles: 2 }), ms = r.ms;
  ms.roles.forEach((R) => { R.r = "scientist"; R.pos = "santiago"; });
  Object.keys(ms.cubes).forEach((k) => { ms.cubes[k] = { B: 0, Y: 0, K: 0, R: 0 }; });
  ms.supply = { B: 24, Y: 24, K: 24, R: 24 };
  ms.cubes.paris.B = 3; ms.cubes.london.B = 3;
  M.place(r, "paris", "B", 1, {});
  ok(ms.outbreaks === 2 && ms.cubes.madrid.B === 2 && ms.cubes.essen.B === 2 && ms.cubes.london.B === 3 && ms.cubes.newyork.B === 1, "巴黎爆發連鎖到倫敦，每座城市每次連鎖只爆發一次");
  // 治療、解藥、根除
  const R = ms.roles[0];
  R.pos = "atlanta";
  ms.cubes.atlanta.B = 2;
  act(r, R.owner, "treat", { color: "B" });
  ok(ms.cubes.atlanta.B === 1 && ms.left === 3, "治療拿掉 1 個方塊");
  R.hand = ["atlanta", "chicago", "paris", "london"].map((k) => city(k));
  act(r, R.owner, "cure", { cards: R.hand.map((c) => c.id).join(",") });
  ok(ms.cured.B === 1, "科學家 4 張同色城市卡就能研發解藥");
  act(r, R.owner, "treat", { color: "B" });
  ok(ms.cubes.atlanta.B === 0, "有解藥後一次治療全部");
}
{
  // 移動方式
  const r = room(1, { coopRoles: 2 }), ms = r.ms;
  const R = ms.roles[0], p = R.owner;
  R.r = "medic"; ms.roles[1].r = "scientist";
  act(r, p, "move", { to: "chicago" });
  ok(R.pos === "chicago", "開車到相鄰城市");
  expectErr(() => act(r, p, "move", { to: "tokyo" }), "不相鄰不能開車去");
  R.hand.push(city("tokyo", "t1"));
  act(r, p, "move", { to: "tokyo", how: "direct", card: "t1" });
  ok(R.pos === "tokyo" && ms.pdis.some((c) => c.id === "t1"), "丟東京卡直飛東京");
  R.hand.push(city("tokyo", "t2"));
  act(r, p, "move", { to: "lima", how: "charter", card: "t2" });
  ok(R.pos === "lima", "丟所在城市卡包機到任何地方");
  ok(ms.left === 1, "用了 3 個行動");
  ms.pdeck.push(city("cairo", "z1"), city("cairo", "z2"));
  act(r, p, "move", { to: "santiago" });
  ok(ms.turn === 1 && ms.step === "act", "4 個行動用完就換人");
}
{
  // 營運專家蓋站、研究站移動、分享知識
  const r = room(1, { coopRoles: 2 }), ms = r.ms, p = r.players[0].id;
  const A = ms.roles[0], B = ms.roles[1];
  A.r = "ops"; B.r = "researcher";
  act(r, p, "move", { to: "chicago" });
  act(r, p, "build");
  ok(ms.stations.indexOf("chicago") >= 0, "營運專家不用丟牌就能蓋研究站");
  act(r, p, "move", { to: "atlanta", how: "shuttle" });
  ok(A.pos === "atlanta", "研究站之間搭接駁機");
  B.hand.push(city("tokyo", "rt"));
  act(r, p, "share", { role: 1, card: "rt", dir: "take" });
  ok(A.hand.some((c) => c.id === "rt"), "研究員可以給任何城市卡");
}
{
  // 疫情擴散、手牌上限、輸的條件
  const r = room(1, { coopRoles: 2 }), ms = r.ms, p = r.players[0].id;
  const R = ms.roles[0];
  R.r = "scientist"; ms.roles[1].r = "medic";
  ms.roles.forEach((X) => { X.pos = "santiago"; });
  // 清空地圖：開局隨機的方塊可能讓連鎖爆發用光方塊，測試要固定
  Object.keys(ms.cubes).forEach((k) => { ms.cubes[k] = { B: 0, Y: 0, K: 0, R: 0 }; });
  ms.supply = { B: 24, Y: 24, K: 24, R: 24 }; ms.outbreaks = 0; ms.ideck = ms.ideck.concat(ms.idis); ms.idis = [];
  const bottom = ms.ideck[0];
  ms.pdeck.push({ id: "e9", t: "epi" }, city("cairo", "c9"));
  R.hand = [1, 2, 3, 4, 5, 6, 7].map((i) => city(Object.keys(PD.PD_CITY)[i], "h" + i));
  act(r, p, "end");
  ok(ms.rate === 1 && ms.cubes[bottom][PD.PD_CITY[bottom][1]] >= 3 || ms.outbreaks > 0, "疫情擴散：感染速度上升、最下面的城市放 3 個方塊");
  ok(ms.step === "discard" && R.hand.length === 8, "手牌超過 7 張要丟牌");
  act(r, p, "discard", { card: "h1" });
  ok(ms.step === "act" && ms.turn === 1, "丟完牌、感染城市、換人（" + ms.step + "/" + ms.turn + "/" + (ms.lose || "") + "/" + (ms.last && ms.last.text) + "）");
  ms.outbreaks = 7;
  ms.cubes.paris.B = 3;
  ms.ideck.push("paris");
  ms.pdeck.push(city("lima", "l1"), city("lima", "l2"));
  act(r, ms.roles[1].owner, "end");
  ok(r.status === "ended" && ms.win === false, "第 8 次爆發：輸");
}
{
  // 事件卡
  const r = room(1, { coopRoles: 2 }), ms = r.ms, p = r.players[0].id;
  const R = ms.roles[0];
  R.hand.push({ id: "ev1", t: "event", c: "airlift" }, { id: "ev2", t: "event", c: "grant" }, { id: "ev3", t: "event", c: "quiet" }, { id: "ev4", t: "event", c: "forecast" });
  act(r, p, "event", { by: 0, card: "ev1", role: 1, to: "sydney" });
  ok(ms.roles[1].pos === "sydney" && ms.left === 4, "空運不算行動");
  act(r, p, "event", { by: 0, card: "ev2", to: "sydney" });
  ok(ms.stations.indexOf("sydney") >= 0, "政府撥款蓋研究站");
  act(r, p, "event", { by: 0, card: "ev4" });
  const top = M.view(r, p).forecast;
  ok(ms.step === "forecast" && top.length === 6, "預報看最上面 6 張");
  act(r, p, "forecast", { order: top.slice().reverse().join(",") });
  ok(ms.ideck[ms.ideck.length - 1] === top[5] && ms.step === "act", "照新的順序放回去");
  act(r, p, "event", { by: 0, card: "ev3" });
  const before = ms.idis.length;
  ms.pdeck.push(city("lima", "q1"), city("lima", "q2"));
  act(r, p, "end");
  ok(ms.idis.length === before && !ms.quiet, "寧靜之夜：跳過這次感染");
}
{
  // 四種解藥 → 勝利
  const r = room(1, { coopRoles: 2 }), ms = r.ms, p = r.players[0].id;
  const R = ms.roles[0];
  R.r = "scientist";
  ms.cured = { B: 1, Y: 1, K: 1, R: 0 };
  R.hand = ["tokyo", "osaka", "seoul", "beijing"].map((k) => city(k));
  act(r, p, "cure", { cards: R.hand.map((c) => c.id).join(",") });
  ok(r.status === "ended" && ms.win === true, "四種解藥：勝利");
}
{
  // 保密：每個人收到的視角裡都沒有兩副牌堆的內容和順序；預報的 6 張只給正在排列的那個人
  const walk = (o, f, k) => { if (o && typeof o === "object") { f(o, k); Object.keys(o).forEach((x) => walk(o[x], f, x)); } };
  const leaks = (r, id) => {
    const ms = r.ms, v = r.view(id), bad = [], left = {}; ms.pdeck.forEach((c) => { left[c.id] = 1; });
    walk(v, (o, k) => {
      if (/^(pdeck|ideck|seed|rng)$/.test(k)) bad.push(k);
      if (!Array.isArray(o) && o.id && o.t && left[o.id]) bad.push("還沒抽的牌 " + o.id);
      if (Array.isArray(o) && o.length > 1 && o.every((x) => typeof x === "string" && ms.ideck.indexOf(x) >= 0) && k !== "stations" && k !== "lastInfect") bad.push(k); // 一串還在感染牌堆裡的城市（最近被感染的城市是大家都看過的）
    });
    return bad;
  };
  let steps = 0, fcs = 0;
  for (let g = 0; g < 12; g++) {
    const r = room(3, { coopRoles: 4 }), ms = r.ms;
    for (let n = 0; n < 60 && r.status === "playing"; n++) {
      const N = ms.need != null ? ms.roles[ms.need] : ms.roles[ms.turn];
      r.players.forEach((p) => {
        const bad = leaks(r, p.id), mine = ms.step === "forecast" && N.owner === p.id;
        if (bad.join() !== (mine ? "forecast" : "")) throw new Error("失敗：" + p.name + " 收到不該有的資料：" + bad.join("、")); steps++;
      });
      if (ms.step === "forecast") { fcs++; act(r, N.owner, "forecast", { order: r.view(N.owner).party.forecast.slice().reverse().join(",") }); continue; }
      const fc = ms.roles.map((X) => ({ X, c: X.hand.filter((c) => c.c === "forecast")[0] })).filter((x) => x.c)[0];
      if (fc) { act(r, fc.X.owner, "event", { by: fc.X.i, card: fc.c.id }); continue; }
      if (ms.step === "discard") { act(r, N.owner, "discard", { card: N.hand[0].id }); continue; }
      act(r, N.owner, "end");
    }
  }
  ok(steps > 300 && fcs > 0, "保密：檢查了 " + steps + " 份視角（預報 " + fcs + " 次），沒有牌堆內容");
}
console.log("全部通過：" + passed + " 項檢查");
