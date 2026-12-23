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
const M = Room.modes.evolution, TR = EVX.EV_TRAITS;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
const sp = (o) => Object.assign({ id: "t" + Math.random(), bs: 1, pop: 1, food: 0, fat: 0, traits: [], hidden: [] }, o);
let cid = 0;
const tr = (t, f) => ({ id: "c" + t + cid++, t, f: f == null ? 1 : f });
const card = (t, f) => tr(t, f);
// 直接擺出進食中的場面：A、B 兩家的物種
function feed(A, B, o) {
  const r = room(2), ms = r.ms, [a, b] = ms.order; r.clearTimer();
  ms.P[a].sp = A; ms.P[b].sp = B; ms.P[a].hand = []; ms.P[b].hand = []; ms.P[a].bag = ms.P[b].bag = 0;
  ms.P[a].start = { bag: 0, hunt: 0, hurt: 0, starve: 0, dead: 0 }; ms.P[b].start = { bag: 0, hunt: 0, hurt: 0, starve: 0, dead: 0 };
  ms.step = "feed"; ms.snap = null; ms.hole = 0; ms.scrap = 0; ms.first = 0; ms.k = 0; ms.turn = a; Object.assign(ms, o || {});
  return { r, ms, a, b, again: () => { ms.turn = a; ms.k = 0; } };
}
const can = (x, A, V) => { const q = M.needIgnore(x.ms, x.a, A, x.ms.P[x.b].sp.includes(V) ? x.b : x.a, V); return q ? q.need.join(",") + (q.pay ? "/" + q.pay : "") : null; };

// ── 牌組 ──
{
  for (const n of [2, 3, 4, 5, 6]) {
    const d = EVX.evDeck(n), c = d.filter((x) => x.t === "carnivore").length;
    ok(new Set(d.map((x) => x.id)).size === d.length && d.every((x) => TR[x.t] && Number.isInteger(x.f)), n + " 人牌組：代號不重複、每張都有數字（" + d.length + " 張，肉食 " + c + "）");
    ok(Object.keys(TR).every((t) => d.some((x) => x.t === t)), n + " 人牌組：20 種特性都有");
  }
  ok(Object.keys(TR).length === 20 && Object.values(TR).every((t) => t.n && t.d && t.c && t.k), "20 種特性都有名稱、效果、剋星和類別");
  const avg = (k) => { const L = Object.values(TR).filter((t) => t.k === k).flatMap((t) => t.f); return L.reduce((a, b) => a + b, 0) / L.length; };
  ok(avg("eat") < avg("def"), "強的覓食特性，食物數字比防禦特性小");
}
// ── 選食物卡、一起出牌 ──
{
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ok(ms.order.every((p) => ms.P[p].hand.length === 4 && ms.P[p].sp.length === 1), "每人 1 個物種、拿 3+1 張牌");
  ok(ms.step === "food", "先選食物卡");
  const c0 = ms.P[a].hand[0].id, c1 = ms.P[a].hand[1].id;
  act(r, a, "food", { card: c0 }); act(r, a, "food", { card: c1 });
  ok(ms.P[a].food.id === c1 && ms.P[a].hand.some((x) => x.id === c0) && ms.P[a].hand.length === 3, "其他人選好之前可以換一張");
  act(r, b, "food", { card: ms.P[b].hand[0].id }); act(r, c, "food", { card: ms.P[c].hand[0].id });
  ok(ms.step === "play" && ms.turn === null && !ms.turns, "大家都選好就一起出牌");
  ms.P[a].hand = [card("shell"), card("fat"), card("fat"), card("tail")];
  ms.back[a] = JSON.stringify({ hand: ms.P[a].hand, sp: ms.P[a].sp });
  const S = ms.P[a].sp[0], n0 = r.log.length;
  act(r, a, "trait", { card: ms.P[a].hand[0].id, sp: S.id });
  act(r, a, "pop", { card: ms.P[a].hand[0].id, sp: S.id });
  act(r, a, "newsp", { card: ms.P[a].hand[0].id, side: "left" });
  ok(S.hidden.length === 1 && S.pop === 2 && ms.P[a].sp.length === 2 && ms.P[a].sp[1] === S, "蓋特性、族群 +1、新物種放左邊");
  ok(r.log.length === n0, "一起出牌時不會把別人做了什麼寫進紀錄");
  const vb = M.view(r, b), va = M.view(r, a);
  ok(vb.players[a].sp.length === 1 && vb.players[a].sp[0].pop === 1 && vb.players[a].sp[0].hidden.length === 0 && vb.players[a].hand === null, "還沒一起翻開前，別人看不到我出了什麼");
  ok(va.players[a].sp.length === 2 && va.players[a].sp[1].hidden[0].t === "shell", "自己看得到自己的");
  act(r, a, "done"); ok(ms.P[a].done && ms.step === "play", "先出完的人等別人");
  expectErr(() => act(r, a, "pop", { card: ms.P[a].hand[0].id, sp: S.id }), "出完之後不能再出");
  act(r, a, "undone"); act(r, a, "reset");
  ok(ms.P[a].hand.length === 4 && ms.P[a].sp.length === 1 && ms.P[a].sp[0].pop === 1 && !ms.P[a].sp[0].hidden.length, "再想一下、全部重來：牌和物種回到原樣");
  act(r, a, "trait", { card: ms.P[a].hand[1].id, sp: ms.P[a].sp[0].id });
  expectErr(() => act(r, a, "trait", { card: ms.P[a].hand[1].id, sp: ms.P[a].sp[0].id }), "同一個物種不能有重複的特性");
  ok(ms.P[a].hand.length === 3, "出錯時牌會回到手上");
  const all = () => ms.deck.length + ms.dis.length + ms.order.reduce((n, p) => n + ms.P[p].hand.length + (ms.P[p].food ? 1 : 0) + (ms.P[p].trash || []).length + ms.P[p].sp.reduce((k, s) => k + s.traits.length + s.hidden.length, 0), 0);
  const total = all();
  act(r, b, "bs", { card: ms.P[b].hand[0].id, sp: ms.P[b].sp[0].id });
  act(r, a, "done"); act(r, b, "done"); act(r, c, "done");
  ok(ms.step !== "play" && ms.P[a].sp[0].traits.some((t) => t.t === "fat"), "都好了就同時翻開");
  ok(all() === total, "牌的總數不變，沒有弄丟或多出牌");
  ok(M.view(r, b).players[a].sp[0].traits.length === 1, "翻開後大家都看得到");
}
{
  // 換掉特性、輪流出牌
  const r = room(2, { evPlay: "turns" }), ms = r.ms, [a, b] = ms.order;
  ms.order.forEach((p) => act(r, p, "food", { card: ms.P[p].hand[0].id }));
  ok(ms.step === "play" && ms.turn === a && ms.turns, "輪流出牌：照順序");
  expectErr(() => act(r, b, "done"), "還沒輪到不能動");
  const S = ms.P[a].sp[0]; S.traits = [tr("fat"), tr("tail"), tr("shell")]; ms.P[a].hand = [card("camo"), card("hardy")];
  expectErr(() => act(r, a, "trait", { card: ms.P[a].hand[0].id, sp: S.id }), "特性滿了要選一個換掉");
  act(r, a, "trait", { card: ms.P[a].hand.find((c) => c.t === "camo").id, sp: S.id, replace: S.traits[0].id });
  ok(S.traits.length === 2 && S.hidden[0].t === "camo" && ms.dis.some((x) => x.t === "fat"), "換掉舊特性");
  act(r, a, "bs", { card: ms.P[a].hand[0].id, sp: S.id });
  ok(ms.turn === b, "手牌出完就換下一位");
  ok(M.view(r, b).players[a].sp[0].bs === 2 && M.view(r, b).players[a].sp[0].hidden[0].t === "?", "輪流出牌時看得到長大，但看不到蓋著的特性");
}
// ── 進食：每個覓食特性 ──
{
  const r = room(2), ms = r.ms, [a, b] = ms.order; r.clearTimer();
  ms.P[a].sp = [sp({ id: "A1", pop: 3, hidden: [tr("foraging"), tr("cooperation")] }), sp({ id: "A2", pop: 3, bs: 2, hidden: [tr("longneck")] }), sp({ id: "A3", pop: 4, bs: 4, hidden: [tr("longneck")] })];
  ms.P[b].sp = [sp({ id: "B1", pop: 2, traits: [tr("fat")], fat: 2 }), sp({ id: "B2", bs: 1, traits: [tr("longneck")] })];
  ms.order.forEach((p) => { ms.P[p].food = card("climbing", 3); });
  ms.step = "play"; ms.hole = 1; ms.first = 0;
  M.toFeed(r);
  const [A1, A2, A3] = ms.P[a].sp, [B1, B2] = ms.P[b].sp;
  ok(ms.hole === 7 && ms.foodCards.length === 2, "水源區＝上回合剩下的 1 ＋ 食物卡 3＋3");
  ok(B1.food === 2 && B1.fat === 0, "儲糧：上回合存的先拿來吃");
  ok(A2.food === 1 && A3.food === 2 && B2.food === 0, "長頸：體型 2 拿 1 個、體型 4 拿 2 個、體型 1 搆不到");
  ok(ms.turn === a, "先手先吃");
  act(r, a, "eat", { sp: "A1" });
  ok(A1.food === 2 && A2.food === 2 && ms.hole === 4, "搶食第一口拿 2 個，分食讓右邊比較餓的鄰居也拿 1 個");
  ms.turn = a; ms.k = 0; act(r, a, "eat", { sp: "A1" });
  ok(A1.food === 3 && A2.food === 2 && ms.hole === 3, "第二口只拿 1 個，分食一回合一次");
  ms.turn = b; ms.k = 1; act(r, b, "eat", { sp: "B1" });
  ok(B1.fat === 1 && B1.food === 2, "儲糧：吃飽後再存");
  ms.turn = b; ms.k = 1; ms.hole = 5; act(r, b, "eat", { sp: "B1" });
  ok(B1.fat === 2 && !M.canEat(ms, b, B1), "儲糧：最多存 2 份");
}
{
  // 雜食：殘骸、自己找食物；智力換植物
  const O = sp({ id: "O", pop: 3, traits: [tr("omnivore")] }), I = sp({ id: "I", pop: 3, traits: [tr("intelligence")] });
  const x = feed([O, I], [sp({ id: "Z", pop: 5 })], { scrap: 1 }); x.ms.P[x.a].hand = [card("fat"), card("tail")];
  act(x.r, x.a, "eat", { sp: "O", scrap: 1 }); ok(O.food === 1 && x.ms.scrap === 0, "雜食可以吃殘骸");
  x.again(); act(x.r, x.a, "eat", { sp: "O", dig: 1 }); ok(O.food === 2, "都吃光時自己找到 1 份");
  x.again(); expectErr(() => act(x.r, x.a, "eat", { sp: "O", dig: 1 }), "一回合只能找一次");
  const keep = x.ms.P[x.a].hand[1].id; act(x.r, x.a, "eat", { sp: "I", smart: 1, card: x.ms.P[x.a].hand[0].id });
  ok(I.food === 2 && x.ms.P[x.a].hand.length === 1 && x.ms.P[x.a].hand[0].id === keep, "智力：丟 1 張手牌多拿 2 個植物");
  ok(M.canEat(x.ms, x.a, I), "還有手牌就能再丟");
  x.again(); act(x.r, x.a, "stop", { sp: "I" }); ok(x.ms.P[x.a].hand.length >= 1 && I.pop === 2, "可以選擇不丟牌，這回合不吃了");
}
// ── 獵捕：體型和每一種防禦 ──
{
  const C = (o, ...t) => sp(Object.assign({ id: "C", bs: 4, pop: 2, traits: [tr("carnivore"), ...t.map((q) => tr(q))] }, o));
  const V = (o, ...t) => sp(Object.assign({ id: "V", bs: 1, pop: 1, traits: t.map((q) => tr(q)) }, o));
  const chk = (c, v, want, msg, left, right) => { const x = feed([c], [left, v, right].filter(Boolean)); const got = can(x, c, v); ok(got === want, msg + "（得到 " + JSON.stringify(got) + "）"); };
  chk(C({ bs: 1 }), V(), null, "一樣大抓不到"); chk(C({ bs: 2 }), V(), "", "大一點就抓得到");
  chk(C(), V({}, "shell"), null, "硬殼：4 打不贏 1+3"); chk(C({ bs: 5 }), V({}, "shell"), "", "硬殼：5 打得贏 1+3");
  chk(C({ bs: 3 }), V({}, "climbing"), null, "攀爬：體型 3 的抓不到"); chk(C({ bs: 2 }), V({}, "climbing"), "", "攀爬：體型 2 的爬得上去"); chk(C({ bs: 5 }, "climbing"), V({}, "climbing"), "", "攀爬：也會攀爬就抓得到");
  chk(C(), V({ pop: 4, food: 1 }, "burrowing"), "", "穴居：還沒吃到一半抓得到"); chk(C(), V({ pop: 4, food: 2 }, "burrowing"), null, "穴居：吃到一半就躲進洞裡");
  chk(C(), V({ bs: 2 }, "camo"), null, "保護色：體型 2 抓不到"); chk(C(), V({ bs: 3 }, "camo"), "", "保護色：體型 3 藏不住");
  chk(C(), V({ pop: 3 }, "herding"), null, "群居：族群 3 抓不到"); chk(C(), V({ pop: 2 }, "herding"), "", "群居：族群 2 抓得到");
  chk(C({ bs: 3 }), V(), null, "哨兵：鄰居體型 +2", V({ id: "L" }, "sentinel")); chk(C({ bs: 4 }), V(), "", "哨兵：4 打得贏 1+2", V({ id: "L" }, "sentinel")); chk(C({ bs: 5 }), V(), null, "兩邊都有哨兵：5 打不贏 1+4", V({ id: "L" }, "sentinel"), V({ id: "R" }, "sentinel"));
  chk(C(), V({ bs: 2 }, "mimic"), null, "擬態：學到左邊的保護色", V({ id: "L", bs: 1 }, "camo")); chk(C(), V({ bs: 3 }, "mimic"), "", "擬態：自己太大就不算保護色", V({ id: "L", bs: 1 }, "camo")); chk(C({ bs: 2 }), V({}, "mimic"), "", "擬態：沒有防禦的鄰居學不到東西", null, V({ id: "R" }, "fat"));
  chk(C({ bs: 2, pop: 3 }, "pack"), V({ bs: 3 }), "", "群獵：族群 3，2+2 打得贏 3"); chk(C({ bs: 2, pop: 2 }, "pack"), V({ bs: 3 }), null, "群獵：族群 2 不算");
  chk(C({ bs: 2, pop: 3 }, "pack"), V({ bs: 3 }, "climbing"), "", "群獵的小獵人能抓攀爬的物種");
  chk(C({}, "ambush"), V({}, "camo"), "camo", "夜襲：無視 1 項防禦"); chk(C({}, "ambush"), V({ pop: 3 }, "camo", "herding"), null, "夜襲：兩項防禦就抓不到");
  { const c = C({}, "ambush", "intelligence"), v = V({ pop: 3 }, "camo", "herding"), x = feed([c], [v]); x.ms.P[x.a].hand = [card("fat")]; ok(can(x, c, v) === "camo,herding/1", "夜襲加智力：兩項防禦只要丟 1 張牌"); }
  chk(C({ id: "H", traits: [] }), V(), null, "不是肉食動物不能獵捕");
}
{
  // 獵捕的結果：拿肉、殘骸、抽牌補償、一回合一次
  const C = sp({ id: "C", bs: 4, pop: 5, traits: [tr("carnivore")] }), V = sp({ id: "V", bs: 2, pop: 3, food: 3 }), W = sp({ id: "W", bs: 1, pop: 1, traits: [tr("fat"), tr("mimic")] });
  const x = feed([C], [V, W]), B = x.ms.P[x.b];
  act(x.r, x.a, "eat", { sp: "C", owner: x.b, target: "V" });
  ok(C.food === 2 && V.pop === 2 && V.food === 2 && B.bag === 1, "拿到和獵物體型一樣多的肉；多吃的食物還是算分");
  ok(x.ms.scrap === 1 && B.hand.length === 1, "留下 1 塊殘骸，被獵捕的人抽 1 張牌");
  ok(can(x, C, V) === null && /已躲藏/.test(M.whyNot(x.ms, x.a, C, x.b, V)), "同一個物種一回合只會被獵捕一次");
  x.again(); act(x.r, x.a, "eat", { sp: "C", scrap: 1 }); ok(C.food === 3 && x.ms.scrap === 0, "肉食動物也能吃殘骸");
  x.again(); const h0 = B.hand.length; act(x.r, x.a, "eat", { sp: "C", owner: x.b, target: "W" });
  ok(!B.sp.some((s) => s.id === "W") && B.hand.length >= h0 + 3, "獵物滅絕：補償 1 張，加上 2 個特性抽 2 張");
}
{
  const C = sp({ id: "C", bs: 4, pop: 5, traits: [tr("carnivore")] }), V = sp({ id: "V", bs: 3, pop: 2, traits: [tr("venom")] }), W = sp({ id: "W", bs: 3, pop: 2, traits: [tr("tail")] });
  const x = feed([C, sp({ id: "C2", pop: 1, food: 1 })], [W, V]);
  const v = M.view(x.r, x.a); ok(v.targets.C.length === 3 && v.targets.C.some((t) => t.t === "C2" && t.o === x.a), "畫面列出目標，自己的物種也算");
  act(x.r, x.a, "eat", { sp: "C", owner: x.b, target: "W" }); ok(C.food === 1 && W.pop === 2 && x.ms.scrap === 0 && x.ms.P[x.b].hand.length === 0, "斷尾：族群不變，對方只拿到 1 塊肉");
  x.again(); act(x.r, x.a, "eat", { sp: "C", owner: x.b, target: "V" }); ok(x.ms.report ? true : V.pop === 1, "毒腺：族群還是 -1");
  ok(x.r.log.some((l) => /中毒/.test(l.text)), "毒腺：寫出中毒");
}
{
  // 中毒後不能再獵捕，但雜食的還能吃植物；丟牌繞過防禦
  const C = sp({ id: "C", bs: 4, pop: 5, traits: [tr("carnivore"), tr("omnivore")] }), V = sp({ id: "V", bs: 3, pop: 4, traits: [tr("venom")] }), Z = sp({ id: "Z", bs: 1, pop: 4 });
  const x = feed([C], [V, Z], { hole: 9 });
  act(x.r, x.a, "eat", { sp: "C", owner: x.b, target: "V" });
  ok(C.food === 0 && C.done && V.pop === 3, "毒腺：拿不到肉，這回合不能再獵捕");
  x.again(); expectErr(() => act(x.r, x.a, "eat", { sp: "C", owner: x.b, target: "Z" }), "中毒後不能再獵捕");
  act(x.r, x.a, "eat", { sp: "C" }); ok(C.food === 1 && x.ms.hole === 8, "雜食的肉食動物還是能吃植物");
}
{
  const A = sp({ id: "A", bs: 3, pop: 3, traits: [tr("carnivore"), tr("intelligence")] }), V = sp({ id: "V", bs: 2, pop: 2, traits: [tr("shell")] });
  const x = feed([A], [V]), P = x.ms.P[x.a]; P.hand = [card("fat"), card("tail"), card("pack")];
  const v = M.view(x.r, x.a); ok(v.targets.A.length === 1 && v.targets.A[0].pay === 1 && v.targets.A[0].need[0] === "shell", "畫面列出要繞過硬殼、丟 1 張牌");
  expectErr(() => act(x.r, x.a, "eat", { sp: "A", owner: x.b, target: "V" }), "沒丟牌不能繞過硬殼");
  expectErr(() => act(x.r, x.a, "eat", { sp: "A", owner: x.b, target: "V", cards: "nope" }), "丟的牌要在手上");
  const pay = P.hand[2].id; act(x.r, x.a, "eat", { sp: "A", owner: x.b, target: "V", cards: pay });
  ok(A.food === 2 && !P.hand.some((c) => c.id === pay) && x.r.log.some((l) => /智力/.test(l.text)), "丟指定的牌、繞過硬殼、拿到 2 塊肉");
  const q = feed([sp({ id: "A2", bs: 3, traits: [tr("carnivore"), tr("intelligence")] })], [sp({ id: "V2", bs: 2, traits: [tr("shell")] })]);
  ok(!M.canEat(q.ms, q.a, q.ms.P[q.a].sp[0]), "沒有手牌時，只靠智力才抓得到的不算能吃");
}
// ── 回合結束、先手、計分、最後一回合 ──
{
  const x = feed([sp({ id: "X", pop: 3, food: 2, traits: [tr("tail")] }), sp({ id: "Y", pop: 2 }), sp({ id: "H", pop: 3, food: 1, traits: [tr("hardy")] }), sp({ id: "F", pop: 2, food: 2, traits: [tr("fertile")] })], [sp({ id: "Z", pop: 1, food: 1, fat: 2, traits: [tr("fat")] })]);
  x.ms.lastRound = true; M.endRound(x.r);
  const A = x.ms.P[x.a].sp;
  ok(A.length === 3 && A[0].pop === 2, "沒吃飽族群降到吃到的數量，一份都沒吃到就滅絕");
  ok(A[1].pop === 3, "耐餓：沒吃飽也不會減少"); ok(A[2].pop === 3, "多產：吃飽族群 +1");
  ok(M.score(x.ms, x.a) === 5 + 8 + 3 && M.score(x.ms, x.b) === 3 + 1 + 1, "計分：食物（含儲糧）＋族群＋特性");
  ok(x.r.status === "ended" && /食物 5・族群 8・特性 3/.test(x.ms.final.rank[0].note), "結算寫出分數怎麼來的");
  ok(x.ms.report[0].starve === 1 + 2 && x.ms.report[0].dead === 1, "回合結果：餓死幾個、滅絕幾個");
}
{
  const x = feed([sp({ pop: 4, food: 4 })], [sp({ pop: 1, food: 1 })]); M.endRound(x.r);
  ok(x.ms.order[x.ms.first] === x.b, "族群最少的人下回合先吃");
}
{
  // 回合中途洗牌，會再多玩完整的一回合；開始抽牌時洗牌，這回合就是最後一回合
  const x = feed([sp({ id: "Q", pop: 1, traits: [tr("fat")] })], [sp({ pop: 1, food: 1 })]);
  x.ms.deck = []; x.ms.dis = Array.from({ length: 60 }, () => card("tail"));
  M.endRound(x.r);
  ok(x.r.status === "playing" && x.ms.lastRound && x.ms.step === "food", "滅絕抽牌時牌堆用完：不會突然結束，再玩一回合");
  const y = feed([sp({ pop: 1, food: 1 })], [sp({ pop: 1, food: 1 })]);
  y.ms.deck = [card("tail")]; y.ms.dis = Array.from({ length: 60 }, () => card("tail")); M.endRound(y.r);
  ok(y.ms.lastRound && y.ms.step === "food" && M.view(y.r, y.a).left === 1, "回合開始抽牌時用完：這回合就是最後一回合");
}
// ── 保密：每個人拿到的資料裡，不能有別人的手牌、蓋著的特性、食物卡、牌堆、分數 ──
function secretCheck(r) {
  const ms = r.ms, bad = [];
  for (const v of ms.order) {
    const P = M.view(r, v), txt = JSON.stringify(P), over = ms.step === "over";
    if (over) continue; // 結束後全部公開
    const hide = ms.deck.map((c) => c.id); if (P.deck) bad.push("牌堆");
    for (const o of ms.order) {
      const X = ms.P[o], Y = P.players[o]; if (o === v) continue;
      hide.push(...X.hand.map((c) => c.id), ...(X.food ? [X.food.id] : []), ...X.sp.flatMap((s) => s.hidden.map((c) => c.id)));
      if (Y.score !== null || Y.bag !== null) bad.push("別人的分數或食物");
      if (ms.step === "play" && !ms.turns ? Y.hand !== null : Y.hand !== X.hand.length) bad.push("手牌張數");
      if (Y.sp.some((s) => s.hidden.some((h) => h.t !== "?" || h.id !== "?" || Object.keys(h).length !== 2))) bad.push("蓋著的特性");
      if (P.report && P.report.some((q) => q.pid !== v && q.ate !== null)) bad.push("上回合別人吃到幾份");
    }
    if (ms.step !== "feed" && P.foodCards) bad.push("食物卡");
    for (const id of hide) if (txt.includes('"' + id + '"')) bad.push("牌 " + id);
  }
  return bad;
}
for (const evPlay of ["together", "turns"]) for (const n of [2, 4, 6]) {
  const r = room(n, { evPlay }), ms = r.ms, bad = []; let steps = 0;
  for (; steps < 5000 && r.status === "playing"; steps++) {
    bad.push(...secretCheck(r));
    const who = ms.order.find((p) => ms.step === "food" ? !ms.P[p].food : ms.step === "play" ? (ms.turns ? ms.turn === p : !ms.P[p].done) : ms.turn === p);
    if (ms.step === "food") act(r, who, "food", { card: ms.P[who].hand[0].id });
    else if (ms.step === "play") { if (ms.turns) M.botPlay(r, who); else { M.botPlay(r, who); bad.push(...secretCheck(r)); act(r, who, "done"); } }
    else M.botFeed(r, who);
  }
  ok(!bad.length && r.status === "ended", "保密（" + n + " 人、" + (evPlay === "turns" ? "輪流" : "一起") + "出牌，" + steps + " 步都檢查）：" + [...new Set(bad)].slice(0, 5).join("、"));
}
{
  // 一起出牌時，別人出了什麼牌，我拿到的資料一個字都不會變（包括天敵提醒、大約還有幾回合）
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.P[a].sp = [sp({ id: "h1", bs: 4, pop: 2, traits: [tr("carnivore"), tr("intelligence")] }), sp({ id: "h2" }), sp({ id: "h3" })]; ms.P[b].sp = [sp({ id: "p1", bs: 1, traits: [tr("shell"), tr("camo")] })];
  ms.order.forEach((p) => act(r, p, "food", { card: ms.P[p].hand[0].id }));
  ms.P[a].hand = [card("fat"), card("tail"), card("hardy"), card("fat"), card("tail")]; ms.back[a] = JSON.stringify({ hand: ms.P[a].hand, sp: ms.P[a].sp });
  const v0 = JSON.stringify(M.view(r, b)); ok(M.view(r, b).risk.p1, "棄置手牌就抓得到的，也算天敵");
  act(r, a, "newsp", { card: ms.P[a].hand[0].id }); act(r, a, "newsp", { card: ms.P[a].hand[0].id }); act(r, a, "bs", { card: ms.P[a].hand[0].id, sp: "h1" }); act(r, a, "trait", { card: ms.P[a].hand[0].id, sp: "h2" }); act(r, a, "pop", { card: ms.P[a].hand[0].id, sp: "h2" });
  ok(!ms.P[a].hand.length && JSON.stringify(M.view(r, b)) === v0, "一起出牌：別人出完整手牌，我拿到的資料完全不變");
}
// ── 電腦、離開的人、存檔 ──
function playOut(r, me, label) {
  const ms = r.ms; let i = 0;
  for (; i < 6000 && r.status === "playing"; i++) {
    const s = M.view(r, me); JSON.stringify(s);
    if (me && ms.step === "food" && !ms.P[me].food) act(r, me, "food", { card: ms.P[me].hand[0].id });
    else if (me && ms.step === "play" && (ms.turns ? ms.turn === me : !ms.P[me].done)) act(r, me, "done");
    else if (me && ms.step === "feed" && ms.turn === me) M.botFeed(r, me);
    else fire();
  }
  ok(r.status === "ended" && ms.final.winners.length >= 1, label + "（" + ms.round + " 回合）");
}
for (const evPlay of ["together", "turns"]) for (const bots of [1, 3, 5]) for (const evBot of ["easy", "hard"]) {
  const r = room(1, { bots, evPlay, evBot }); ok(r.ms.order.length === bots + 1, "加 " + bots + " 位電腦"); playOut(r, r.players[0].id, "和 " + bots + " 位電腦玩完一局・" + evPlay + "・" + evBot);
}
{
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  r.player(b).left = true; r.player(c).left = true;
  playOut(r, a, "兩個人中途離開，由電腦代打到結束");
}
{
  // 全部都沒有動作：時間到會自動往下走
  const r = room(2); for (let i = 0; i < 3000 && r.status === "playing"; i++) fire();
  ok(r.status === "ended", "大家都沒有動作，時間到自動往下走到結束");
}
{
  // 房主換人：存檔再讀回來，可以接著玩
  const r = room(2, { bots: 1 }), ms = r.ms, [p] = r.players.map((x) => x.id);
  ms.order.forEach((q) => { if (!ms.P[q].food) act(r, q, "food", { card: ms.P[q].hand[0].id }); });
  ok(ms.step === "play", "存檔測試：出牌中");
  const snap = JSON.parse(JSON.stringify(r.snapshot())); timers = [];
  const r2 = Room.restore ? Room.restore(snap, [], opts("evolution")) : new Room("1234", opts("evolution")); if (!Room.restore) r2.restore(snap, []);
  ok(r2.ms.step === "play" && r2.ms.P[p].hand.length === ms.P[p].hand.length, "讀回來還在同一步");
  act(r2, p, "pop", { card: r2.ms.P[p].hand[0].id, sp: r2.ms.P[p].sp[0].id }); act(r2, p, "reset");
  r2.players.forEach((x) => act(r2, x.id, "done")); ok(r2.ms.step === "play", "電腦還在想，先等他"); timers.filter((t) => !t.done && t.ms < 60000).forEach((t) => { t.done = true; t.fn(); }); ok(r2.ms.step === "feed" || r2.ms.round > 1, "接著出牌、翻開");
}
{
  // 更新前就開始的牌局：舊的特性代號不會讓畫面壞掉
  const r = room(2), ms = r.ms, [a, b] = ms.order; delete ms.v; delete ms.scrap; delete ms.turns;
  ms.P[a].sp[0].traits = [{ id: "o1", t: "horns", f: 1 }]; ms.P[b].hand.push({ id: "o2", t: "scavenger", f: 2 }); ms.deck.push({ id: "o3", t: "warning", f: 2 });
  const v = M.view(r, b); ok(v.players[a].sp[0].traits[0].t === "venom" && v.hand.some((c) => c.t === "omnivore") && ms.deck.some((c) => c.id === "o3" && c.t === "sentinel"), "舊牌局的特性換成新的");
  ok(ms.turns === true, "舊牌局照原本的輪流出牌走完"); for (let i = 0; i < 3000 && r.status === "playing"; i++) fire(); ok(r.status === "ended", "舊牌局可以玩到結束");
}
{
  // 自動餵
  const r = room(1, { bots: 1 }), ms = r.ms, me = r.players[0].id, bot = ms.order.find((x) => x !== me); r.clearTimer();
  ms.P[me].sp = [sp({ id: "M", pop: 3 })]; ms.P[bot].sp = [sp({ id: "N", pop: 1, food: 1 })]; ms.step = "feed"; ms.snap = null; ms.hole = 5; ms.first = ms.order.indexOf(me); ms.k = 0; ms.turn = me;
  act(r, me, "auto"); ok(ms.P[me].auto && M.view(r, me).players[me].auto, "打開自動餵"); fire(); fire();
  ok(ms.P[me].sp[0].food === 2, "自動餵食中，輪到就自己吃"); act(r, me, "auto"); ok(!ms.P[me].auto, "可以改回自己餵");
}
console.log("全部通過：" + passed + " 項檢查");
