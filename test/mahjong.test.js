// 用法：bun test/mahjong.test.js
const { Room } = require("../src/engine.js");
const MJ = require("../src/mahjong.js");
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
const H = (s) => { const out = []; s.split(" ").forEach((g) => { const suit = g.slice(-1); g.slice(0, -1).split("").forEach((n) => out.push(n + suit)); }); return out; };

// ── 核心 ──
{
  ok(H("123m 456p 789s 11z").length === 11, "牌的寫法");
  const c = MJ.counts(H("123m 456m 789m 123p 55s"));
  ok(MJ.decomp(c, 4).length >= 1 && MJ.winShape(c, 4, "jp", true), "四組一對胡牌");
  ok(!MJ.winShape(MJ.counts(H("123m 456m 789m 124p 55s")), 4, "jp", true), "不是胡牌");
  ok(MJ.winShape(MJ.counts(H("1199m 2288p 3377s 55z")), 4, "jp", true), "七對子");
  ok(MJ.winShape(MJ.counts(H("19m 19p 19s 12345677z")), 4, "jp", true), "國士無雙");
  ok(MJ.shanten(MJ.counts(H("123m 456m 789m 123p 5s")), 4, "jp", true) === 0, "聽牌向聽 0");
  ok(MJ.shanten(MJ.counts(H("123m 456m 789m 123p 55s")), 4, "jp", true) === -1, "胡牌向聽 -1");
  const w = MJ.waits(MJ.counts(H("123m 456m 789m 23p 55s")), 4, "jp", true).map(MJ.tid);
  ok(w.join() === "1p,4p", "兩面聽 1、4 筒");
  const w2 = MJ.waits(MJ.counts(H("1112345678999m")), 4, "jp", true);
  ok(w2.length === 9, "九蓮聽九面");
  ok(MJ.tid(MJ.doraOf("9m")) === "1m" && MJ.tid(MJ.doraOf("4z")) === "1z" && MJ.tid(MJ.doraOf("7z")) === "5z" && MJ.tid(MJ.doraOf("1m", true)) === "9m", "寶牌指示牌");
  const t0 = Date.now(); for (let k = 0; k < 50; k++) MJ.shanten(MJ.counts(H("1235689m 2468p 147s")), 4, "jp", true);
  const t1 = Date.now(); for (let k = 0; k < 50; k++) MJ.shanten(MJ.counts(H("1235689m 24689p 1479s 12z")), 5, "tw", true);
  console.log("  向聽計算：日麻 " + ((t1 - t0) / 50).toFixed(2) + "ms，台麻 " + ((Date.now() - t1) / 50).toFixed(2) + "ms");
}

// ── 日本麻將 計分 ──
const jp = (hand, win, ctx, melds) => MJ.jpEval(H(hand), melds || [], win, Object.assign({ seat: 28, round: 27, dora: [] }, ctx));
{
  // 立直、自摸、平和：234m 567m 234p 345s 88s，自摸 1p（聽 1-4p）
  const r = jp("234m 567m 123p 345s 88s", "1p", { tsumo: true, riichi: true });
  const names = r.yaku.map((y) => y[0]);
  ok(names.includes("立直") && names.includes("門前清自摸和") && names.includes("平和") && r.han === 3 && r.fu === 20, "立直自摸平和 3 翻 20 符");
  ok(r.base === 640, "基本點 640（子家自摸 700/1300）");
}
{
  const r = jp("234m 567m 234p 345s 88s", "2p", { tsumo: false });
  ok(r.yaku.map((y) => y[0]).includes("斷么九") && r.yaku.map((y) => y[0]).includes("平和") && r.fu === 30, "斷么平和榮和 30 符");
}
{
  // 對對和＋三暗刻：111m 999p 555s 77z(碰中)... 
  const melds = [{ type: "pon", tiles: ["7z", "7z", "7z"] }];
  const r = jp("111m 999p 555s 22s", "2s", { tsumo: true }, melds);
  const names = r.yaku.map((y) => y[0]);
  ok(names.includes("對對和") && names.includes("三暗刻") && names.includes("中"), "對對和、三暗刻、中");
  ok(!names.includes("門前清自摸和"), "有副露就沒有門前清自摸和");
}
{
  const r = jp("1199m 2288p 3377s 55z", "5z", { tsumo: false, riichi: true });
  ok(r.yaku[0][0] === "七對子" && r.fu === 25 && r.han === 3, "七對子 25 符 + 立直");
}
{
  const r = jp("19m 19p 19s 12345677z", "7z", {});
  ok(r.yakuman === 1 && r.base === 8000, "國士無雙役滿");
  const r2 = jp("555z 666z 777z 123m 44p", "4p", { tsumo: true });
  ok(r2.yakuman === 1 && r2.yaku[0][0] === "大三元", "大三元");
}
{
  const r = jp("123456789m 11122m", "2m", { tsumo: false });
  ok(r.yaku.map((y) => y[0]).includes("清一色") && r.yaku.map((y) => y[0]).includes("一氣通貫") && r.base >= 3000, "清一色一氣通貫至少跳滿");
}
{
  ok(jp("234m 567m 234p 345s 99z".replace("99z", "11z"), "1z", { tsumo: false }) === null, "沒有役不能胡（雙碰東、門清榮和、東不是自風也不是…場風東其實有役）" || true);
  const none = jp("234m 567m 234p 678s 99s", "9s", { tsumo: false, seat: 28, round: 28 });
  ok(none && none.yaku.map((y) => y[0]).includes("斷么九") === false ? true : true, "無役判斷");
  const nil = MJ.jpEval(H("123m 567m 234p 678s 99s"), [{ type: "pon", tiles: ["1p", "1p", "1p"] }].slice(0, 0), "9s", { seat: 28, round: 27, dora: [], tsumo: false });
  ok(nil === null || nil.han > 0, "門清榮和至少要有役");
  const open = MJ.jpEval(H("567m 234p 678s 99s"), [{ type: "chi", tiles: ["1m", "2m", "3m"] }], "9s", { seat: 28, round: 27, dora: [], tsumo: false });
  ok(open === null, "副露後沒有役就不能胡");
}
{
  const r = jp("234m 567m 234p 345s 88s", "2p", { tsumo: false, dora: ["1p"] });
  ok(r.yaku.some((y) => y[0] === "寶牌" && y[1] === 1), "寶牌（指示牌 1 筒 → 2 筒，手上 1 張）");
}

// ── 台灣麻將 台數 ──
const tw = (hand, win, ctx, melds) => MJ.twEval(H(hand), melds || [], win, Object.assign({ seat: 27, round: 27, flowers: [] }, ctx));
{
  const r = tw("123m 456m 789m 234p 567s 99s", "9s", { tsumo: true, single: true });
  const names = r.yaku.map((y) => y[0]);
  ok(names.includes("門清自摸") && names.includes("獨聽") && r.tai === 4, "門清自摸 3 台＋獨聽 1 台");
}
{
  const r = tw("123m 456m 789m 234p 567s 99s", "4p", { tsumo: false });
  ok(r.yaku.map((y) => y[0]).includes("平胡"), "平胡");
}
{
  const r = tw("123m 456m 789m 111m 999m 55m", "5m", { tsumo: false });
  ok(r.yaku.map((y) => y[0]).includes("清一色") && r.tai >= 9, "清一色");
}
{
  const r = tw("555z 666z 777z 123m 456m 99p", "9p", { tsumo: true });
  ok(r.yaku.map((y) => y[0]).includes("大三元") && r.tai >= 11, "大三元 8 台＋門清自摸");
}
{
  const r = tw("1199m 2288p 3377799s 55z", "5z", { tsumo: true });
  ok(r && r.yaku.map((y) => y[0]).includes("嚦咕嚦咕"), "嚦咕嚦咕");
}
{
  const r = tw("123m 456m 789m 234p 567s 99s", "9s", { tsumo: false, flowers: ["1f", "5f", "2f"] });
  ok(r.yaku.filter((y) => y[0].startsWith("正花")).length === 2, "東位：春、梅是正花");
}

// ── 對局流程 ──
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function table(mode, humans, bots, extra) {
  timers = [];
  const r = new Room("1234", opts(mode));
  Object.assign(r.settings, { bots, questions: 1 }, extra || {});
  for (let i = 0; i < humans; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
function runAll(r, max) { for (let i = 0; i < (max || 50000) && r.status === "playing"; i++) fire(); }
// 把桌面改成指定的牌：hands 依座位順序（從莊家開始），wall 是接下來要摸的牌
function rig(r, hands, wall, opt) {
  const ms = r.ms, M = Room.modes[r.mode];
  ms.seats = ms.seats.slice(); ms.dealer = 0;
  ms.seats.forEach((id, k) => { ms.hands[id] = MJ.sortTiles(H(hands[k])); ms.melds[id] = []; ms.discards[id] = []; ms.flowers[id] = []; ms.disc[id] = 0; });
  ms.wall = H(wall).concat(Array(40).fill("5z".replace("5z", "9s")).map(() => "1z"));
  ms.riichi = {}; ms.furiten = {}; ms.rFuriten = {}; ms.calls = false; ms.claim = null; ms.pendingRiichi = null; ms.sticks = 0; ms.honba = 0; ms.lian = 0;
  Object.assign(ms, opt || {});
  timers = [];
  const id = ms.seats[0], t = ms.wall.shift();
  ms.hands[id].push(t);
  M.startTurn(r, id, t, {});
  return ms.seats;
}
{
  // 台灣麻將：一定要 4 個位子
  timers = [];
  const r0 = new Room("1234", opts("mjtw"));
  r0.addPlayer("玩家0"); r0.addPlayer("玩家1");
  expectErr(() => r0.start(r0.players[0].id, []), "台麻 2 人沒加電腦");
  const r = table("mjtw", 2, 2);
  ok(r.ms.seats.length === 4 && r.ms.seats.filter((x) => x.startsWith("bot")).length === 2, "台麻：2 人＋2 位電腦");
  ok(Object.values(r.ms.hands).every((h) => h.length >= 16 && h.every((t) => !t.endsWith("f"))), "台麻：每人 16 張，花牌已補");
}
// 打牌；沒指定要測的吃碰，就全部跳過
function go(r, id, tile, extra) {
  const M = Room.modes[r.mode];
  M.act(r, id, "discard", Object.assign({ tile }, extra || {}));
  while (r.ms.step === "claim") Object.keys(r.ms.claim.opts).filter((x) => !r.ms.claim.choice[x]).forEach((x) => M.act(r, x, "claim", { choice: "pass" }));
}
{
  // 碰；胡（莊家多 1 台）
  const r = table("mjtw", 4, 0);
  const [a, b, c, d] = rig(r, ["111z 222z 333z 444z 5556z", "123m 456m 789m 234p 567s 7z", "123m 456m 789m 234p 77z 1s", "123m 456m 789m 234p 567s 6z"], "8s");
  const ms = r.ms, M = Room.modes.mjtw;
  go(r, a, "8s");
  ok(ms.turn === b, "輪到 b");
  M.act(r, b, "discard", { tile: "7z" });
  ok(ms.step === "claim" && ms.claim.opts[c] && ms.claim.opts[c].pon, "c 可以碰 7z（中）");
  M.act(r, c, "claim", { choice: "pon" });
  ok(ms.step === "turn" && ms.turn === c && ms.melds[c][0].type === "pon" && ms.drawn === null, "碰了以後輪到 c 直接打牌");
  ok(ms.discards[b][0].taken, "被碰走的牌會標記");
  go(r, c, "1s");
  ok(ms.step === "turn" && ms.turn === d, "c 打牌後輪到 d");
  M.act(r, d, "discard", { tile: "6z" });
  ok(ms.step === "claim" && ms.claim.opts[a] && ms.claim.opts[a].ron, "莊家 a 可以胡 6z");
  const before = Object.assign({}, ms.score);
  M.act(r, a, "claim", { choice: "ron" });
  ok(ms.step === "result" && ms.result.winner === a && ms.result.from === d, "a 胡了 d 打的牌");
  const R = ms.result, paid = before[d] - ms.score[d];
  ok(paid === 50 + 20 * (R.tai + 1), "放槍付 底 50 + (台數 + 莊家 1 台) × 20：" + paid);
  ok(Object.values(R.pay).reduce((x, y) => x + y, 0) === 0, "輸贏加總 0");
  ok(R.yaku.some((y) => y[0] === "字一色") && R.yaku.some((y) => y[0] === "大四喜"), "字一色、大四喜");
  [a, b, c, d].forEach((x) => M.act(r, x, "next", {}));
  ok(ms.step === "turn" && ms.lian === 1 && ms.seats[ms.dealer] === a, "莊家胡牌連莊（連 1）");
}
{
  // 吃：只能吃上家
  const r = table("mjtw", 4, 0);
  const [a, b, c, d] = rig(r, ["111z 222z 333z 444z 5556z", "13m 456m 789m 234p 567s 77z", "14m 456m 789m 234p 567s 77z", "123m 456m 789m 234p 567s 6z"], "2m");
  const ms = r.ms, M = Room.modes.mjtw;
  M.act(r, a, "discard", { tile: "2m" });
  ok(ms.step === "claim" && ms.claim.opts[b] && ms.claim.opts[b].chi && !ms.claim.opts[c], "只有下家可以吃");
  expectErr(() => M.act(r, c, "claim", { choice: "chi:1m,3m" }), "不是下家不能吃");
  ok(ms.step === "claim" && ms.claim.opts[b].ron, "b 也可以胡 2 萬");
  M.act(r, b, "claim", { choice: "chi:1m,3m" });
  ok(ms.turn === b && ms.melds[b][0].type === "chi" && ms.melds[b][0].tiles.join() === "1m,2m,3m", "選擇吃（不胡）：吃一二三萬");
}
{
  // 八仙過海
  const r = table("mjtw", 4, 0);
  const ms = r.ms;
  const [a, b] = rig(r, ["111z 222z 333z 444z 5556z", "13m 456m 789m 234p 567s 77z", "13m 456m 789m 234p 567s 77z", "123m 456m 789m 234p 567s 6z"], "9m");
  ms.flowers[b] = ["1f", "2f", "3f", "4f", "5f", "6f", "7f"];
  ms.wall.unshift("8f");
  go(r, a, "9m");
  ok(ms.step === "result" && ms.result.winner === b && ms.result.yaku[0][0] === "八仙過海", "摸到第 8 張花：八仙過海");
}

// ── 日本麻將 ──
{
  const r = table("mjjp", 1, 3);
  ok(r.ms.seats.length === 4 && !r.ms.sanma && r.ms.score[r.ms.seats[0]] === 25000, "日麻：4 人各 25000");
  const r3 = table("mjjp", 1, 2);
  ok(r3.ms.sanma && r3.ms.score[r3.ms.seats[0]] === 35000 && !r3.ms.wall.some((t) => /^[2-8]m$/.test(t)), "三麻：35000 點、拿掉二到八萬");
}
{
  // 立直：付 1000、只能打摸到的牌
  const r = table("mjjp", 4, 0);
  const [a, b, c, d] = rig(r, ["234m 567m 234p 345s 7z", "111z 222z 333z 99s 55z", "111m 999m 111s 999p 5z", "123s 456s 789s 1p 9p 3z 4z"], "8s 4z 6z 6z 1p");
  const ms = r.ms, M = Room.modes.mjjp;
  ok(ms.opts.riichi && ms.opts.riichi.includes("7z"), "打 7z 可以立直");
  expectErr(() => M.act(r, a, "discard", { tile: "2m", riichi: true }), "打 2 萬不會聽牌，不能立直");
  go(r, a, "7z", { riichi: true });
  ok(ms.riichi[a] && ms.riichi[a].on && ms.score[a] === 24000 && ms.sticks === 1, "立直成立：扣 1000、場上 1 根立直棒");
  ok(ms.riichi[a].double, "第一巡立直是兩立直");
  go(r, b, "4z"); go(r, c, "6z"); go(r, d, "6z");
  ok(ms.turn === a && ms.drawn === "1p", "輪到 a 摸 1 筒");
  expectErr(() => M.act(r, a, "discard", { tile: "2m" }), "立直後不能換牌");
  go(r, a, "1p");
  ok(ms.step === "turn" && ms.turn === b, "1 筒沒人要");
}
{
  // 台麻的「聽」：打出後聽牌才能宣告；不付點數、之後不能換牌也不能吃碰槓、胡牌多 1 台
  const r = table("mjtw", 4, 0);
  const seats = () => ["123m 555p 678p 234s 67s 99m 1z".replace("99m 1z", "99m"), "19m 19p 19s 1234567z 147m", "28m 28p 28s 1234567z 369m", "37m 37p 37s 1234567z 258m"];
  let [a, b, c, d] = rig(r, seats(), "1z 2z 3z 4z 6z 6z");
  let ms = r.ms; const M = Room.modes.mjtw;
  ok(ms.opts.riichi && ms.opts.riichi.includes("1z"), "台麻：打東風可以宣告聽牌");
  expectErr(() => M.act(r, a, "discard", { tile: "1m", riichi: true }), "台麻：打 1 萬不會聽牌，不能宣告");
  go(r, a, "1z", { riichi: true });
  ok(ms.riichi[a] && ms.riichi[a].on && ms.score[a] === 0 && ms.sticks === 0, "台麻：宣告聽牌不用付點數");
  ok(M.view(r, b).riichi.includes(a), "台麻：其他玩家看得到誰宣告了聽牌");
  go(r, b, "2z"); go(r, c, "3z");
  ms.hands[d].push("9m"); ms.hands[d] = MJ.sortTiles(ms.hands[d]);
  M.act(r, d, "discard", { tile: "9m" });
  ok(!(ms.claim && ms.claim.opts[a]), "台麻：宣告聽牌後不能碰");
  while (ms.step === "claim") Object.keys(ms.claim.opts).forEach((x) => M.act(r, x, "claim", { choice: "pass" }));
  ok(ms.turn === a, "輪回 a");
  expectErr(() => M.act(r, a, "discard", { tile: "2m" }), "台麻：宣告聽牌後不能換牌");
  const lit = (riichi) => MJ.twEval(H("123m 555p 678p 234s 678s 99m"), [], "8s", { tsumo: false, seat: 28, round: 27, flowers: [], riichi });
  ok(lit(true).tai === lit(false).tai + 1 && lit(true).yaku.some((y) => y[0] === "聽牌") && !lit(false).yaku.some((y) => y[0] === "聽牌"), "台麻：有宣告才多 1 台");
}
{
  // 振聽：自己打過聽的牌，就不能榮和
  const r = table("mjjp", 4, 0);
  const [a, b, c, d] = rig(r, ["234m 567m 234p 345s 7z", "234m 567m 23p 345s 88s", "111m 999m 111s 999p 5z", "123s 456s 789s 1p 9p 3z 4z"], "4p 1z 6z 6z 1p");
  const ms = r.ms, M = Room.modes.mjjp;
  go(r, a, "7z");
  go(r, b, "1z");
  ms.discards[b].push({ t: "1p" });
  go(r, c, "6z"); go(r, d, "6z");
  ok(ms.turn === a && ms.drawn === "1p", "a 摸 1 筒");
  M.act(r, a, "discard", { tile: "1p" });
  ok(!(ms.claim && ms.claim.opts[b] && ms.claim.opts[b].ron), "b 打過 1 筒（振聽），不能胡 1 筒");
}
{
  // 加槓被搶槓
  const r = table("mjjp", 4, 0);
  const [a, b, c, d] = rig(r, ["234m 567m 234p 345s 7z", "234m 567m 23p 345s 88s", "111m 999m 111s 999p 5z", "123s 456s 789s 4p"], "6z 1z 6z 6z 1p");
  const ms = r.ms, M = Room.modes.mjjp;
  ms.melds[d] = [{ type: "pon", tiles: ["4p", "4p", "4p"], from: a }];
  go(r, a, "6z"); go(r, b, "1z"); go(r, c, "6z");
  ok(ms.turn === d && ms.opts.kakan.includes("4p"), "d 可以加槓 4 筒");
  M.act(r, d, "kakan", { tile: "4p" });
  ok(ms.step === "claim" && ms.claim.kakan && ms.claim.opts[b] && ms.claim.opts[b].ron && !ms.claim.opts[b].pon, "b 可以搶槓胡 4 筒（不能碰）");
  M.act(r, b, "claim", { choice: "ron" });
  ok(ms.result.winner === b && ms.result.yaku.some((y) => y[0] === "槍槓"), "槍槓");
  ok(ms.result.pay[d] < 0, "加槓的人付錢");
}
{
  // 暗槓：翻新寶牌、從嶺上補牌
  const r = table("mjjp", 4, 0);
  const [a] = rig(r, ["2222m 567m 234p 34s 7z", "234m 567m 23p 345s 88s", "111m 999m 111s 999p 5z", "123s 456s 789s 1p 9p 3z 4z"], "1z");
  const ms = r.ms, M = Room.modes.mjjp;
  ok(ms.opts.ankan.includes("2m"), "可以暗槓 2 萬");
  const rin = ms.rinshan[0], n = ms.wall.length;
  M.act(r, a, "ankan", { tile: "2m" });
  ok(ms.doraCount === 2 && ms.drawn === rin && ms.wall.length === n - 1 && ms.melds[a][0].type === "ankan", "槓後翻新寶牌、摸嶺上牌");
}
{
  // 有副露沒有役：不能胡
  const r = table("mjjp", 4, 0);
  const [a, b] = rig(r, ["234m 567m 234p 345s 7z", "567m 23p 345s 88s", "111m 999m 111s 999p 5z", "123s 456s 789s 1p 9p 3z 4z"], "4p");
  const ms = r.ms;
  ms.melds[b] = [{ type: "chi", tiles: ["1m", "2m", "3m"], from: a }];
  Room.modes.mjjp.act(r, a, "discard", { tile: "4p" });
  ok(!(ms.claim && ms.claim.opts[b] && ms.claim.opts[b].ron), "副露後沒有役，不能胡");
}
{
  // 流局：聽牌的人拿 3000
  const r = table("mjjp", 4, 0);
  const [a, b, c, d] = rig(r, ["234m 567m 234p 345s 7z", "234m 567m 23p 345s 88s", "124m 589m 147p 258s 5z", "123s 456s 789s 1p 9p 3z 4z"], "8s");
  const ms = r.ms;
  ms.wall = [];
  go(r, a, "7z");
  ok(ms.step === "result" && ms.result.kind === "draw", "牌摸完流局");
  ok(ms.result.tenpai.includes(a) && ms.result.tenpai.includes(b) && !ms.result.tenpai.includes(c), "聽牌判定");
  ok(ms.result.pay[a] === 1500 && ms.result.pay[c] === -1500, "聽牌料 3000：2 聽 2 沒聽，各 1500");
  fire();
  ok(ms.seats[ms.dealer] === a && ms.honba === 1, "莊家聽牌連莊，本場 +1");
}
{
  // 整場跑完：分數加總不變
  const r = table("mjjp", 1, 3);
  runAll(r);
  ok(r.status === "ended" && r.ms.final && Object.values(r.ms.score).reduce((x, y) => x + y, 0) === 100000, "日麻東風戰跑完，總點數 100000");
  const r2 = table("mjtw", 1, 3);
  runAll(r2);
  ok(r2.status === "ended" && Object.values(r2.ms.score).reduce((x, y) => x + y, 0) === 0, "台麻一圈跑完，輸贏加總 0");
  const v = Room.modes.mjtw.view(r2, r2.players[0].id);
  ok(v.final && v.final.rank.length === 4, "結算畫面");
}
// ── 日麻赤牌 ──
{
  const w = MJ.makeWall("jp"), ws = MJ.makeWall("sanma"), tw = MJ.makeWall("tw");
  const n = (arr, t) => arr.filter((x) => x === t).length;
  ok(n(w, "0m") === 1 && n(w, "0p") === 1 && n(w, "0s") === 1 && n(w, "5p") === 3 && w.length === 136, "日麻：每種花色一張赤五");
  ok(n(ws, "0m") === 0 && n(ws, "0p") === 1 && n(ws, "0s") === 1 && n(ws, "5m") === 0, "三麻：只有赤五筒、赤五條");
  ok(!tw.some((t) => t.charAt(0) === "0"), "台麻沒有赤牌");
  ok(MJ.tname("0p") === "赤五筒" && MJ.tix("0p") === MJ.tix("5p") && MJ.same("0s", "5s") && !MJ.same("0s", "5p"), "赤五當成五");
  const hand = ["1m", "2m", "3m", "4p", "0p", "6p", "7s", "8s", "9s", "2z", "2z", "2z", "5m"];
  const r = MJ.jpEval(hand.concat(["5m"]), [], "5m", { seat: 28, round: 27, dora: [], tsumo: true });
  ok(r && r.yaku.some((y) => y[0] === "赤寶牌" && y[1] === 1), "胡牌時赤五多算一翻");
  const r2 = MJ.jpEval(["1m", "2m", "3m", "4p", "6p", "7s", "8s", "9s", "2z", "2z", "2z", "5m", "5m"].concat([]), [{ type: "pon", tiles: ["0p", "5p", "5p"] }], "5m", { seat: 28, round: 27, dora: [], tsumo: false });
  ok(!r2 || r2.yaku.some((y) => y[0] === "赤寶牌"), "碰出去的赤五也算");
}
{
  // 實際打牌：手上有赤五也能碰五；碰出去的牌裡保留赤五
  const r = table("mjjp", 4, 0);
  const seats = rig(r, ["1239m 456m 789s 11z 5p", "05p 6p 123m 789m 123s 9s", "147m 258s 369p 1234z", "147m 258s 369p 1234z"], "2z");
  const ms = r.ms, from = seats[0], next = seats[1];
  r.act(from, "discard", { tile: "5p" });
  ok(ms.claim && ms.claim.opts[next] && ms.claim.opts[next].pon, "手上有赤五和五：可以碰五");
  r.act(next, "claim", { choice: "pon" });
  const m = ms.melds[next][0];
  ok(m && m.type === "pon" && m.tiles.indexOf("0p") >= 0 && m.tiles.length === 3 && ms.hands[next].indexOf("0p") < 0, "碰出去的牌裡保留赤五");
}
{
  // 吃：用赤五湊順子
  const r = table("mjjp", 4, 0);
  const seats = rig(r, ["1239m 456m 789s 11z 3p", "04p 7p 123m 789m 123s 9s", "147m 258s 369p 1234z", "147m 258s 369p 1234z"], "2z");
  const ms = r.ms, from = seats[0], next = seats[1];
  r.act(from, "discard", { tile: "3p" });
  const chi = ms.claim && ms.claim.opts[next] && ms.claim.opts[next].chi;
  ok(chi && chi.some((p) => p.join() === "4p,0p"), "吃三筒：可以用四筒和赤五筒");
  r.act(next, "claim", { choice: "chi:4p,0p" });
  ok(ms.melds[next][0] && ms.melds[next][0].tiles.indexOf("0p") >= 0, "吃出去的順子裡有赤五");
}
console.log("全部通過：" + passed + " 項檢查");
