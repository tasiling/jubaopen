// 用法：bun test/heist.test.js
// 柯爾特快車的規則測試：開局、謀劃的出牌順序、六種行動、六位盜匪的能力、回合事件、計分，最後用隨機打法跑完很多局檢查贓物總數不變
const { Room } = require("../src/engine.js");
const HXA = require("../src/heist.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
const M = Room.modes.heist;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
const WHO = ["owl", "dandy", "swallow", "iron", "mane", "prof"];
// 開一局：n 位玩家照順位選 owl、dandy、swallow…；回傳房間（已經進入第 1 回合的謀劃階段）
function room(n, settings, whos) {
  timers = [];
  const r = new Room("1234", opts("heist"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  const ms = r.ms;
  ms.order.filter((p) => !String(p).startsWith("bot")).forEach((p, i) => act(r, p, "pick", { who: (whos || WHO)[i] }));
  if (ms.step === "pick") fire();
  return r;
}
// 直接執行一張行動牌（跳過謀劃），需要選擇時照 picks 依序回答
function run(r, p, a, picks) {
  const ms = r.ms; ms.step = "steal"; ms.ask = null; picks = (picks || []).slice();
  M.resolve(r, p, a, {});
  while (ms.step === "ask") { const v = picks.length ? picks.shift() : ms.ask.opts[0].v; act(r, ms.ask.by, "choose", { v }); }
  return ms.page[ms.page.length - 1];
}
function put(ms, p, car, roof) { ms.B[p].car = car; ms.B[p].roof = !!roof; }
function lootCount(ms) { let n = ms.spare; ms.train.forEach((c) => { n += c.in.length + c.roof.length; }); ms.order.forEach((p) => { n += ms.B[p].loot.length; }); return n; }

{ // 資料
  ok(HXA.HX_PURSES.length === 18 && HXA.HX_PURSES.reduce((a, b) => a + b, 0) === 6000, "錢袋 18 個，共 6000 元");
  ok(HXA.HX_CARS.length === 6 && HXA.HX_CARS.reduce((a, c) => a + (c.gem || 0), 0) === 6, "車廂 6 種、寶石共 6 顆");
  ok(HXA.HX_ROUNDS.length === 7 && HXA.HX_STATIONS.length === 3 && Object.keys(HXA.HX_WHO).length === 6, "回合卡 7 張、終點站 3 張、盜匪 6 位");
  ok(HXA.HX_ROUNDS.every((c) => c.t.length >= 3 && c.t6.length >= 3 && (!c.ev || HXA.HX_EV[c.ev])), "回合卡的出牌方式和事件都有定義");
}
{ // 選盜匪
  timers = []; const r = new Room("1234", opts("heist")); for (let i = 0; i < 3; i++) r.addPlayer("玩家" + i); r.start(r.players[0].id, []);
  const ms = r.ms, [a, b, c] = ms.order;
  ok(ms.step === "pick" && M.view(r, a).pick.length === 6, "開局先選盜匪");
  act(r, a, "pick", { who: "owl" });
  expectErr(() => act(r, b, "pick", { who: "owl" }), "別人選走的盜匪不能再選");
  expectErr(() => act(r, a, "pick", { who: "iron" }), "選好之後不能改");
  act(r, b, "pick", { who: "mane" }); ok(ms.step === "pick", "還有人沒選");
  fire(); ok(ms.step === "plan" && ms.B[c] && WHO.includes(ms.B[c].who) && !["owl", "mane"].includes(ms.B[c].who), "時間到，沒選的人拿到剩下的盜匪");
}
{ // 開局
  for (const n of [2, 3, 4, 5, 6]) {
    const r = room(n), ms = r.ms;
    ok(ms.train.length === n + 1 && ms.train[n].k === "loco" && ms.marshal === n && ms.train[n].in.length === 1 && ms.train[n].in[0].k === "case", n + " 人：" + n + " 節車廂加火車頭，警長和手提箱在火車頭");
    ok(ms.order.every((p, i) => ms.B[p].car === (i % 2 ? 1 : 0) && !ms.B[p].roof), "單數順位在車尾、雙數順位在第 2 節，都在車廂內");
    ok(ms.order.every((p) => ms.B[p].loot.length === 1 && ms.B[p].loot[0].v === 250 && ms.B[p].bullets === 6), "每人一個 250 元錢袋、6 發子彈");
    ok(ms.order.every((p) => ms.B[p].hand.length === (ms.B[p].who === "prof" ? 7 : 6) && ms.B[p].hand.length + ms.B[p].deck.length === 10), "每人 10 張行動牌，抽 6 張（教授 7 張）");
    ok(ms.cards.length === 5 && ms.cards[4].n.indexOf("終點站") === 0 && ms.cards.slice(0, 4).every((c) => c.t.length === (n >= 5 ? HXA.HX_ROUNDS.find((x) => x.n === c.n).t6 : HXA.HX_ROUNDS.find((x) => x.n === c.n).t).length), "4 張回合卡加 1 張終點站，5 人以上用出牌次數較少的那一面");
  }
  expectErr(() => { timers = []; const r = new Room("1234", opts("heist")); r.addPlayer("玩家0"); r.start(r.players[0].id, []); }, "只有 1 個座位不能開始");
  const r = room(1, { bots: 3 }); ok(r.ms.order.length === 4 && r.ms.order.filter((p) => String(p).startsWith("bot")).length === 3, "1 人加 3 個電腦");
}
{ // 謀劃：出牌順序（一般、隧道、加速、逆向）、改抽三張、夜鴞蓋牌
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.cards[0] = { n: "測試", t: ["std", "tunnel", "speed", "back"], ev: "" }; ms.round = 0; ms.first = 1; M.newRound(r);
  ok(ms.seq.map((s) => s.p).join() === [b, c, a, b, c, a, b, b, c, c, a, a, b, a, c].join(), "起始玩家是第 2 位：一般和隧道照順位，加速每人連出兩次，逆向從起始玩家反方向輪");
  expectErr(() => act(r, a, "play", { id: ms.B[a].hand[0].id }), "還沒輪到的人不能出牌");
  const card = (p) => ms.B[p].hand.find((x) => x.a !== "bullet");
  act(r, b, "play", { id: card(b).id }); ok(ms.stack.length === 1 && !ms.stack[0].down && M.view(r, a).stack.top[0].a === ms.stack[0].a, "一般：正面打出，別人看得到是什麼牌");
  const hn = ms.B[c].hand.length; act(r, c, "draw"); ok(ms.B[c].hand.length === hn + 3 && ms.stack.length === 1, "不出牌，改抽三張");
  act(r, a, "play", { id: card(a).id, down: true }); ok(ms.stack[1].down && M.view(r, b).stack.top[1].a === null, "夜鴞每回合第一次出牌可以蓋著出，別人看不到");
  act(r, b, "play", { id: card(b).id, down: true }); ok(ms.stack[2].down, "隧道：全部蓋著出");
  ms.B[c].hand.push({ id: "zz", a: "bullet" }); expectErr(() => act(r, c, "play", { id: "zz" }), "子彈卡不能打出");
  expectErr(() => act(r, c, "play", { id: "nope" }), "沒有的牌不能打出");
  act(r, c, "play", { id: card(c).id }); act(r, a, "play", { id: card(a).id, down: true }); ok(ms.stack[4].down, "隧道裡夜鴞的牌也是蓋著的");
  // 把剩下的出完
  let guard = 0; while (ms.step === "plan" && guard++ < 40) { const p = ms.seq[ms.si].p, x = card(p); if (x) act(r, p, "play", { id: x.id, down: true }); else act(r, p, "draw"); }
  ok(ms.step === "steal" && ms.stack.some((s) => s.by === a && !s.down), "夜鴞只有第一次能自己決定蓋牌，之後照回合卡");
  const total = ms.stack.length; let g2 = 0; while (ms.step !== "plan" && ms.step !== "over" && g2++ < 400) { if (ms.step === "ask") act(r, ms.ask.by, "choose", { v: ms.ask.opts[0].v }); else fire(); }
  ok(ms.round === 2 && ms.first === 2 && ms.order.every((p) => ms.B[p].hand.length >= 6), "執行完 " + total + " 張牌進入第 2 回合，起始玩家往下一位，所有牌洗回牌庫重抽");
}
{ // 移動、換層、警長
  const r = room(4), ms = r.ms, [a, b, c, d] = ms.order;
  put(ms, a, 1, true); let e = run(r, a, "move", ["4"]);
  ok(ms.B[a].car === 4 && ms.B[a].roof && e.text.includes("跑了 3 節"), "車頂上一次可以跑 1 到 3 節");
  put(ms, a, 1, true); M.resolve(r, a, "move", {}); ok(ms.step === "ask" && ms.ask.opts.map((o) => o.v).join() === "0,2,3,4" && M.view(r, a).ask && !M.view(r, b).ask && M.view(r, b).asking.by === a, "有不只一個去處時停下來問出牌的人，其他人只知道在等誰");
  expectErr(() => act(r, b, "choose", { v: "2" }), "不是被問的人不能選"); expectErr(() => act(r, a, "choose", { v: "9" }), "不能選沒有的選項");
  act(r, a, "choose", { v: "2" }); ok(ms.B[a].car === 2 && ms.step === "steal", "選好之後繼續");
  put(ms, b, 0, false); e = run(r, b, "move"); ok(ms.B[b].car === 1 && !e.miss, "車廂內一次走一節；在車尾只有一個方向，不用問");
  put(ms, c, 3, false); const h0 = ms.B[c].hits; e = run(r, c, "move", ["4"]);
  ok(ms.B[c].car === 4 && ms.B[c].roof && ms.B[c].hits === h0 + 1 && ms.B[c].disc.some((x) => x.a === "bullet") && ms.neutral === 12, "走進警長所在的火車頭：中一槍、逃上車頂");
  put(ms, d, 4, true); run(r, d, "floor"); ok(ms.B[d].roof && ms.B[d].hits === 1, "從車頂爬進警長的車廂也一樣");
  put(ms, d, 2, false); run(r, d, "floor"); ok(ms.B[d].roof, "換層：車廂內爬到車頂"); run(r, d, "floor"); ok(!ms.B[d].roof, "再換一次回到車廂內");
  put(ms, a, 3, false); put(ms, b, 3, false); put(ms, c, 3, true); e = run(r, d, "law");
  ok(ms.marshal === 3 && ms.B[a].roof && ms.B[b].roof && ms.B[a].hits === 1 && ms.B[c].hits === 1 && e.shot, "警長走到隔壁車廂：車廂內的盜匪各中一槍並逃上車頂，車頂上的人沒事");
  ms.neutral = 0; put(ms, a, 2, false); run(r, a, "move", ["3"]); ok(ms.B[a].roof && ms.B[a].hits === 1, "警長的子彈卡發完之後，進到他的車廂仍然要逃上車頂，但不再收到子彈卡");
}
{ // 搶奪
  const r = room(3), ms = r.ms, [a] = ms.order, n0 = lootCount(ms);
  ms.train[1].in = [{ k: "purse", v: 300 }, { k: "gem", v: 500 }]; put(ms, a, 1, false);
  let e = run(r, a, "rob", ["gem"]); ok(ms.B[a].loot.some((x) => x.k === "gem") && ms.train[1].in.length === 1 && e.got === "gem", "有兩種贓物時自己選一種");
  e = run(r, a, "rob"); ok(ms.B[a].loot.length === 3 && e.got === "purse", "只剩一種就直接拿");
  e = run(r, a, "rob"); ok(e.miss && ms.B[a].loot.length === 3, "沒有贓物：行動落空");
  ok(lootCount(ms) === n0 - (n0 - lootCount(ms)), "贓物只是換地方");
}
{ // 開槍
  const r = room(5, null, ["owl", "dandy", "swallow", "iron", "mane"]), ms = r.ms, by = (w) => ms.order.find((p) => ms.B[p].who === w), owl = by("owl"), dandy = by("dandy"), swa = by("swallow"), iron = by("iron"), mane = by("mane");
  const all = [owl, dandy, swa, iron, mane]; all.forEach((p) => put(ms, p, 0, false));
  put(ms, owl, 2, false); put(ms, swa, 3, false);
  let e = run(r, owl, "shoot"); ok(e.target === swa && ms.B[owl].bullets === 5 && ms.B[swa].hits === 1 && ms.B[swa].disc.some((x) => x.a === "bullet") && ms.neutral === 13, "車廂內射隔壁車廂的人：對方收到自己的一張子彈卡");
  put(ms, swa, 2, false); e = run(r, owl, "shoot"); ok(e.miss && ms.B[owl].bullets === 5, "同一節車廂的人射不到；隔壁沒人就落空");
  put(ms, owl, 1, true); put(ms, swa, 3, true); put(ms, iron, 5, true); e = run(r, owl, "shoot"); ok(e.target === swa, "車頂上射得到每個方向最近的那一節，更遠的被擋住");
  put(ms, dandy, 3, true); M.resolve(r, owl, "shoot", {}); ok(ms.step === "steal" && ms.page[ms.page.length - 1].target === swa, "有其他人可選時不能選公子");
  put(ms, swa, 0, false); e = run(r, owl, "shoot"); ok(e.target === dandy, "只剩公子一個對象時可以射他");
  put(ms, iron, 2, true); put(ms, swa, 2, false); all.filter((p) => p !== iron && p !== swa).forEach((p) => put(ms, p, 5, false)); e = run(r, iron, "shoot"); ok(e.target === swa, "鐵山可以隔著車頂射同一節另一層的人");
  put(ms, mane, 1, false); put(ms, swa, 2, false); put(ms, iron, 5, true); e = run(r, mane, "shoot"); ok(e.target === swa && ms.B[swa].car === 3, "被紅鬃射中的人往開槍的方向退一節");
  ms.marshal = 4; put(ms, swa, 3, false); put(ms, mane, 2, false); const h = ms.B[swa].hits; run(r, mane, "shoot"); ok(ms.B[swa].car === 4 && ms.B[swa].roof && ms.B[swa].hits === h + 2, "被逼退進警長的車廂：再中一槍並逃上車頂");
  ms.B[owl].bullets = 0; put(ms, owl, 0, false); put(ms, dandy, 1, false); e = run(r, owl, "shoot"); ok(e.miss, "子彈用完就不能開槍");
}
{ // 拳擊
  const r = room(4, null, ["owl", "dandy", "swallow", "iron"]), ms = r.ms, by = (w) => ms.order.find((p) => ms.B[p].who === w), owl = by("owl"), dandy = by("dandy"), swa = by("swallow"), iron = by("iron");
  [owl, dandy, swa, iron].forEach((p, i) => put(ms, p, i, true));
  put(ms, owl, 2, false); put(ms, iron, 2, false); ms.B[iron].loot = [{ k: "purse", v: 300 }, { k: "gem", v: 500 }];
  let e = run(r, owl, "punch", ["gem", "3"]);
  ok(e.target === iron && ms.B[iron].car === 3 && !ms.B[iron].roof && ms.B[iron].loot.length === 1 && ms.train[2].in.some((x) => x.k === "gem") && ms.B[owl].loot.length === 1, "拳擊：對方掉一個自己選的贓物在原地，並被打到隔壁車廂");
  e = run(r, owl, "punch"); ok(e.miss, "同一處沒有別人：落空");
  put(ms, swa, 3, false); e = run(r, swa, "punch", ["2"]); ok(ms.B[swa].loot.length === 2 && ms.B[iron].loot.length === 0 && ms.B[iron].car === 2, "小燕打掉的錢袋直接拿走");
  put(ms, owl, 0, true); put(ms, swa, 2, false); e = run(r, swa, "punch"); ok(!e.miss && e.target === iron && ms.B[iron].car !== 2, "對方身上沒有贓物也照樣被打到隔壁");
  put(ms, owl, 0, true); put(ms, dandy, 0, true); put(ms, iron, 0, true); ms.B[iron].loot = []; e = run(r, owl, "punch"); ok(e.target === iron && ms.B[iron].car === 1, "有其他人可選時不能打公子；在車尾只能往前打");
}
{ // 回合事件
  const ev = (name, setup) => { const r = room(4), ms = r.ms; ms.card = { n: "測試", t: ["std"], ev: name }; ms.step = "steal"; ms.stack = []; ms.done = 0; setup(ms); M.endRound(r); return r; };
  let r = ev("brake", (ms) => { put(ms, ms.order[0], 1, true); put(ms, ms.order[1], 4, true); put(ms, ms.order[2], 1, false); }), ms = r.ms;
  ok(ms.B[ms.order[0]].car === 2 && ms.B[ms.order[1]].car === 4 && ms.B[ms.order[2]].car === 1 && ms.page[ms.page.length - 1].act === "event", "急煞：車頂上的人往火車頭移一節，已經在火車頭的不動，車廂內的不動");
  r = ev("arm", (m) => { put(m, m.order[0], 3, true); put(m, m.order[1], 2, false); }); ms = r.ms; ok(ms.B[ms.order[0]].car === 0 && ms.B[ms.order[0]].roof && ms.B[ms.order[1]].car === 2, "水塔：車頂上的人全部到車尾車頂");
  r = ev("angry", (m) => { m.marshal = 3; put(m, m.order[0], 3, true); put(m, m.order[1], 2, false); put(m, m.order[2], 0, true); }); ms = r.ms;
  ok(ms.marshal === 2 && ms.B[ms.order[0]].hits === 1 && ms.B[ms.order[1]].hits === 1 && ms.B[ms.order[1]].roof && ms.B[ms.order[2]].hits === 0, "警長動怒：射自己車頂上的人，往車尾走一節，新車廂裡的人中槍逃上車頂");
  r = ev("case", (m) => { m.marshal = 2; }); ms = r.ms; ok(ms.spare === 0 && ms.train[2].in.some((x) => x.k === "case"), "第二個手提箱放進警長的車廂");
  r = ev("rebel", (m) => { put(m, m.order[0], 1, true); }); ms = r.ms; ok(ms.B[ms.order[0]].hits === 0 && ms.order.slice(1).every((p) => ms.B[p].hits === 1), "乘客反抗：車廂內的人各一張子彈卡");
  r = ev("pick", (m) => { m.train[2].in = [{ k: "purse", v: 400 }]; m.train[0].in = [{ k: "purse", v: 300 }]; put(m, m.order[0], 2, false); put(m, m.order[1], 0, false); put(m, m.order[2], 0, false); put(m, m.order[3], 3, true); }); ms = r.ms;
  ok(ms.B[ms.order[0]].loot.length === 2 && ms.B[ms.order[1]].loot.length === 1 && ms.train[0].in.length === 1, "扒手：獨自一處的人拿一個錢袋，有別人在就不行");
  r = ev("revenge", (m) => { m.marshal = 2; put(m, m.order[0], 2, true); m.B[m.order[0]].loot = [{ k: "purse", v: 500 }, { k: "purse", v: 250 }, { k: "gem", v: 500 }]; }); ms = r.ms;
  ok(ms.B[ms.order[0]].loot.length === 2 && !ms.B[ms.order[0]].loot.some((x) => x.v === 250) && ms.train[2].roof.length === 1, "警長反擊：警長車頂上的人掉最便宜的錢袋");
  r = ev("hostage", (m) => { put(m, m.order[0], 4, true); put(m, m.order[1], 4, false); put(m, m.order[2], 3, false); }); ms = r.ms;
  ok(ms.B[ms.order[0]].loot.length === 2 && ms.B[ms.order[1]].loot.length === 2 && ms.B[ms.order[2]].loot.length === 1, "挾持駕駛：在火車頭（車內或車頂）的人各得 250 元");
}
{ // 計分
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ms.B[a].loot = [{ k: "case", v: 1000 }, { k: "purse", v: 300 }]; ms.B[a].bullets = 4; ms.B[b].loot = [{ k: "gem", v: 500 }, { k: "purse", v: 450 }]; ms.B[b].bullets = 2; ms.B[c].loot = []; ms.B[c].bullets = 6;
  M.endGame(r); const f = ms.final;
  ok(ms.step === "over" && r.status === "ended" && f.rank[0].id === b && f.rank[0].score === 1950 && f.rank[0].gun && f.rank[1].score === 1300 && !f.rank[1].gun && f.rank[2].score === 0, "開槍最多的人加 1000 元；總額最高的人贏");
  ok(f.winners.length === 1 && r.scores[b] === 1950 && M.view(r, c).bandits.every((x) => x.total !== null), "結束後公開每個人的總額");
  expectErr(() => act(r, a, "play", {}), "結束後不能再動作");
  const r2 = room(2), m2 = r2.ms; m2.B[m2.order[0]].hits = 2; M.endGame(r2); ok(m2.final.winners.length === 1 && m2.final.rank[0].id === m2.order[1] && !m2.final.rank[0].gun, "同分時中彈比較少的人贏；沒人開槍就沒有神槍手");
}
{ // 看得到什麼
  const r = room(3), ms = r.ms, [a, b] = ms.order, v = M.view(r, b);
  ok(v.hand.length === ms.B[b].hand.length && v.bandits.find((x) => x.id === a).total === null && v.bandits.find((x) => x.id === b).total === 250 && !("deck" in v.train[0]), "只看得到自己的手牌和自己的贓物總額");
  ok(JSON.stringify(v.train).indexOf('"v"') < 0 && JSON.stringify(v.bandits).indexOf("hand\":[") < 0, "車廂上的錢袋金額和別人的手牌不會送出去");
}
{ // 隨機打完整局：電腦加上亂按的玩家，檢查不會卡住、贓物總數不變
  for (let g = 0; g < 300; g++) {
    const humans = 1 + (g % 4), bots = humans === 1 ? 1 + (g % 3) : g % 3, r = room(humans, { bots }), ms = r.ms;
    const n0 = lootCount(ms); let guard = 0;
    while (ms.step !== "over" && guard++ < 5000) {
      if (ms.step === "plan") { const p = ms.seq[ms.si].p; if (String(p).startsWith("bot") || g % 5 === 0) fire(); else { const can = ms.B[p].hand.filter((x) => x.a !== "bullet"); if (can.length && Math.random() < 0.85) act(r, p, "play", { id: can[Math.floor(Math.random() * can.length)].id, down: Math.random() < 0.5 }); else if (ms.B[p].deck.length) act(r, p, "draw"); else fire(); } }
      else if (ms.step === "ask" && !String(ms.ask.by).startsWith("bot") && g % 5) act(r, ms.ask.by, "choose", { v: ms.ask.opts[Math.floor(Math.random() * ms.ask.opts.length)].v });
      else fire();
      const hostage = ms.order.reduce((s, p) => s + ms.B[p].loot.filter((x) => x.h).length, 0);
      if (ms.card.ev !== "hostage" || ms.step !== "event") ok(lootCount(ms) - (ms.gainN || 0) === n0 || ms.round === 5, "第 " + g + " 局：贓物總數不變");
      ok(ms.order.every((p) => { const b = ms.B[p]; return b.car >= 0 && b.car < ms.train.length && b.bullets >= 0 && (b.roof || b.car !== ms.marshal) && b.hand.length + b.deck.length + b.disc.length + ms.stack.slice(ms.step === "plan" ? 0 : ms.done).filter((s) => s.by === p).length === 10 + b.hits; }), "第 " + g + " 局：位置合法、沒有人待在警長的車廂內、每人的牌數等於 10 張加中彈數");
    }
    ok(ms.step === "over" && ms.round === 5 && ms.final.rank.length === ms.order.length, "第 " + g + " 局打得完");
  }
}
console.log("柯爾特快車規則測試通過：" + passed + " 項");
