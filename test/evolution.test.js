// 用法：bun test/evolution.test.js
const { Room } = require("../src/engine.js");
const EVX = require("../src/evolution.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("evolution"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.evolution;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
const sp = (o) => Object.assign({ id: "t" + Math.random(), bs: 1, pop: 1, food: 0, fat: 0, traits: [], hidden: [] }, o);
const tr = (t) => ({ id: "c" + t + Math.random(), t, f: 1 });

ok(EVX.evDeck().length === 129 && EVX.evDeck().filter((c) => c.t === "carnivore").length === 17, "牌組 129 張，肉食 17 張");
{
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ok(ms.order.every((p) => ms.P[p].hand.length === 4 && ms.P[p].sp.length === 1), "每人 1 個物種、拿 3+1 張牌");
  ok(ms.step === "food", "先選食物卡");
  ms.order.forEach((p) => act(r, p, "food", { card: ms.P[p].hand[0].id }));
  ok(ms.step === "play" && ms.turn === ms.order[ms.first], "大家都選好就開始出牌");
  const p0 = ms.turn, P = ms.P[p0], S = P.sp[0];
  act(r, p0, "trait", { card: P.hand[0].id, sp: S.id });
  ok(S.hidden.length === 1, "特性先蓋著");
  act(r, p0, "pop", { card: P.hand[0].id, sp: S.id });
  ok(S.pop === 2, "丟牌讓族群 +1");
  act(r, p0, "newsp", { card: P.hand[0].id, side: "left" });
  ok(P.sp.length === 2 && P.sp[1] === S, "新物種放在左邊");
  ok(ms.turn !== p0, "手牌出完就換下一位");
}
{
  // 進食：植物、覓食、合作、長頸、多產、脂肪
  const r = room(2), ms = r.ms, [a, b] = ms.order;
  ms.P[a].sp = [sp({ id: "A1", pop: 3, traits: [tr("foraging"), tr("cooperation")] }), sp({ id: "A2", pop: 2, traits: [tr("longneck")] })];
  ms.P[b].sp = [sp({ id: "B1", pop: 2, traits: [tr("fertile"), tr("fat")], fat: 1 })];
  ms.order.forEach((p) => { ms.P[p].food = { id: "f" + p, t: "climbing", f: 3 }; });
  ms.step = "play"; ms.k = ms.order.length - 1; ms.turn = ms.order[(ms.first + ms.k) % 2];
  M.nextPlay(r);
  ok(ms.step === "feed", "出牌結束進入進食");
  const B1 = ms.P[b].sp[0], A2 = ms.P[a].sp[1], A1 = ms.P[a].sp[0];
  ok(B1.pop === 3 && B1.food === 1 && B1.fat === 0, "多產族群 +1、脂肪存的食物先吃掉");
  ok(A2.food === 1 && ms.hole === 6, "長頸從食物庫多拿 1 個，水源區有 3+3=6");
  if (ms.turn === a) {
    act(r, a, "eat", { sp: "A1" });
    ok(A1.food === 2 && A2.food === 2 && ms.hole === 3, "覓食一次拿 2 個，合作讓右邊也拿 1 個");
  }
}
{
  // 肉食攻擊：體型、硬殼、群獵、犄角、警戒、共生、食腐、滅絕抽牌
  const r = room(2), ms = r.ms, [a, b] = ms.order;
  const C = sp({ id: "C", bs: 3, pop: 2, traits: [tr("carnivore")] });
  ms.P[a].sp = [C, sp({ id: "S", bs: 1, pop: 1, traits: [tr("scavenger")] })];
  const V = sp({ id: "V", bs: 2, pop: 2, traits: [tr("horns")] }), W = sp({ id: "W", bs: 1, pop: 1, traits: [tr("warning")] }), H = sp({ id: "H", bs: 1, pop: 1, traits: [tr("shell")] });
  ms.P[b].sp = [H, V, W];
  ok(M.canAttack(ms, a, C, b, H) === "體型不夠大", "硬殼 +4：3 打不贏 1+4");
  ok(M.canAttack(ms, a, C, b, V) === "旁邊有警戒叫聲", "旁邊有警戒叫聲就不能攻擊");
  C.traits.push(tr("ambush"));
  ok(!M.canAttack(ms, a, C, b, V), "伏擊無視警戒叫聲");
  ms.step = "feed"; ms.turn = a; ms.hole = 9;
  const hand0 = ms.P[b].hand.length;
  act(r, a, "eat", { sp: "C", owner: b, target: "V" });
  ok(C.pop === 1 && V.pop === 1 && C.food === 1, "犄角讓肉食族群 -1；獵物族群 -1；肉拿到吃飽為止");
  ok(ms.P[a].sp[1].food === 1, "食腐的物種拿到 1 塊肉");
  C.pop = 3; C.food = 0; C.done = false; ms.turn = a;
  act(r, a, "eat", { sp: "C", owner: b, target: "V" });
  ok(!ms.P[b].sp.some((x) => x.id === "V") && ms.P[b].hand.length === hand0 + 1, "獵物滅絕，主人抽回特性數量的牌");
  C.traits.push(tr("pack")); C.bs = 1; C.pop = 4; C.food = 0;
  ok(M.canAttack(ms, a, C, b, H) === "體型不夠大", "群獵：1+4 打不贏硬殼 1+4");
  C.pop = 5;
  ok(!M.canAttack(ms, a, C, b, H), "群獵：1+5 可以打贏硬殼 1+4");
}
{
  // 回合結束：沒吃飽族群下降、吃到的進袋子、餓死滅絕、最後計分
  const r = room(2), ms = r.ms, [a, b] = ms.order;
  ms.P[a].sp = [sp({ id: "X", pop: 3, food: 2, traits: [tr("climbing")] }), sp({ id: "Y", pop: 2, food: 0 })];
  ms.P[b].sp = [sp({ id: "Z", pop: 1, food: 1 })];
  ms.P[a].bag = 0;
  ms.lastRound = true;
  M.endRound(r);
  ok(ms.P[a].sp.length === 1 && ms.P[a].sp[0].pop === 2 && ms.P[a].bag === 2, "沒吃飽族群降到吃到的數量、沒吃的滅絕、食物進袋子");
  ok(r.status === "ended" && ms.final.rank.length === 2 && M.score(ms, a) === 2 + 2 + 1, "最後一回合結束計分：袋子 + 族群 + 特性");
}
{
  // 電腦玩家能把整局跑完
  const r = room(1, { bots: 3 }), ms = r.ms, me = r.players[0].id;
  ok(ms.order.length === 4 && ms.order.filter((x) => x.startsWith("bot")).length === 3, "加 3 位電腦");
  for (let i = 0; i < 3000 && r.status === "playing"; i++) {
    if (ms.step === "food" && !ms.P[me].food) act(r, me, "food", { card: ms.P[me].hand[0].id });
    else if (ms.step === "play" && ms.turn === me) act(r, me, "done");
    else if (ms.step === "feed" && ms.turn === me) M.botFeed(r, me);
    else fire();
  }
  ok(r.status === "ended" && ms.final.winners.length >= 1, "電腦和真人能把整局玩完（" + ms.round + " 回合）");
}
{
  // 智力：丟手牌忽略防禦特性
  const r = room(2), ms = r.ms, [a, b] = ms.order;
  r.clearTimer();
  const A = sp({ id: "A", bs: 3, pop: 3, traits: [tr("carnivore"), tr("intelligence")] });
  const V = sp({ id: "V", bs: 2, pop: 2, traits: [tr("shell")] });
  const W = sp({ id: "W", bs: 1, pop: 1, traits: [tr("climbing")] });
  ms.P[a].sp = [A]; ms.P[b].sp = [V, W];
  ms.P[a].hand = [tr("fat"), tr("horns"), tr("pack")];
  ms.step = "feed"; ms.turn = a; ms.k = (ms.order.indexOf(a) - ms.first + 2) % 2; ms.hole = 0;
  ok(JSON.stringify(M.needIgnore(ms, a, A, b, V)) === '["shell"]', "智力：攻擊有硬殼的物種，要忽略硬殼");
  ok(JSON.stringify(M.needIgnore(ms, a, A, b, W)) === '["climbing"]', "智力：攻擊會攀爬的物種，要忽略攀爬");
  const v = M.view(r, a);
  ok(v.targets.A.length === 2 && v.targets.A.every((x) => x.need.length === 1), "畫面列出目標和要丟幾張牌");
  expectErr(() => act(r, a, "eat", { sp: "A", owner: b, target: "V" }), "沒用智力不能攻擊硬殼");
  expectErr(() => act(r, a, "eat", { sp: "A", owner: b, target: "V", ignore: "shell", cards: "nope" }), "丟的牌要在手上");
  const pay = ms.P[a].hand[2].id;
  act(r, a, "eat", { sp: "A", owner: b, target: "V", ignore: "shell", cards: pay });
  ok(A.food === 2 && V.pop === 1 && ms.P[a].hand.length === 2 && !ms.P[a].hand.some((c) => c.id === pay), "丟指定的牌、繞過硬殼、拿到 2 塊肉");
  ok(r.log.some((x) => /智力/.test(x.text || x)), "紀錄寫出用了智力");
  // 沒手牌就不能用智力
  const A2 = sp({ id: "A2", bs: 3, pop: 1, traits: [tr("carnivore"), tr("intelligence")] });
  ms.P[a].sp = [A2]; ms.P[a].hand = []; ms.P[b].sp = [sp({ id: "V2", bs: 2, pop: 1, traits: [tr("shell")] })];
  ok(!M.canEat(ms, a, A2), "沒有手牌時，只靠智力才打得到的目標不算能吃");
}
{
  // 電腦也會用智力
  const r = room(1, { bots: 1 }), ms = r.ms, h = r.players[0].id, bot = ms.order.filter((x) => x !== h)[0];
  r.clearTimer();
  const B = sp({ id: "B", bs: 3, pop: 1, traits: [tr("carnivore"), tr("intelligence")] });
  ms.P[bot].sp = [B]; ms.P[bot].hand = [tr("fat")];
  ms.P[h].sp = [sp({ id: "H", bs: 2, pop: 2, traits: [tr("shell")] })];
  ms.step = "feed"; ms.turn = bot; ms.hole = 0;
  M.botFeed(r, bot);
  ok(r.log.some((x) => x.text.indexOf(ms.names[bot]) === 0 && /智力.*硬殼/.test(x.text)), "電腦丟牌繞過硬殼去獵捕");
}
console.log("全部通過：" + passed + " 項檢查");
