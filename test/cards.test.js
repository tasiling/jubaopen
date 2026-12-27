// 用法：bun test/cards.test.js
const { Room } = require("../src/engine.js");
const C = require("../src/cardgames.js");

let timers = [];
let T = 1000000;
const opts = (mode) => ({
  mode, now: () => T,
  schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; },
  cancel: (h) => { h.done = true; },
});
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(mode, humans, settings) {
  timers = [];
  const r = new Room("1234", opts(mode));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < humans; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
function runBots(r, max) { for (let i = 0; i < (max || 3000) && r.status === "playing"; i++) fire(); }

// ── 大老二 ──
{
  const t = C.b2type;
  ok(t(["S3"]).kind === "single" && t(["S3", "H3"]).kind === "pair" && !t(["S3", "H4"]), "大老二：單張、一對");
  ok(t(["S3", "H4", "D5", "C6", "S7"]).kind === "straight", "大老二：順子");
  ok(t(["S1", "H2", "D3", "C4", "S5"]).kind === "straight" && t(["S10", "HJ".replace("J", "11"), "D12", "C13", "S1"]).kind === "straight", "大老二：A2345、10JQKA 都是順子");
  ok(!t(["S11", "H12", "D13", "C1", "S2"]), "大老二：JQKA2 不是順子");
  ok(t(["S9", "H9", "D9", "C4", "S4"]).kind === "house" && t(["S9", "H9", "D9", "C9", "S4"]).kind === "quads", "大老二：葫蘆、鐵支");
  ok(t(["H3", "H4", "H5", "H6", "H7"]).kind === "sflush", "大老二：同花順");
  ok(!t(["H3", "H4", "H5", "H6", "H9"]), "大老二：同花不算牌型");
  ok(C.b2beats(t(["S2"]), t(["H2"])) && !C.b2beats(t(["C2"]), t(["D2"])), "大老二：同點數比花色，黑桃最大");
  ok(C.b2beats(t(["S9", "H9", "D9", "C9", "S4"]), t(["S2"])), "大老二：鐵支可以壓單張");
  ok(!C.b2beats(t(["S3", "H3"]), t(["S2"])), "大老二：不同張數不能壓");
  ok(C.b2beats(t(["S5", "H5", "D5", "C6", "S6"]), t(["S3", "H4", "D5", "C6", "S7"])), "大老二：葫蘆壓順子");
}
{
  const r = room("big2", 3, { bots: 1, questions: 2 });
  const ms = r.ms;
  ok(ms.seats.length === 4 && ms.seats.filter((s) => s.startsWith("bot")).length === 1, "大老二：3 人加 1 個電腦");
  ok(ms.seats.every((id) => ms.hands[id].length === 13), "大老二：每人 13 張");
  ok(ms.hands[ms.turn].includes("C3"), "大老二：拿到梅花 3 的人先出");
  if (!ms.turn.startsWith("bot")) {
    const other = ms.hands[ms.turn].find((c) => c !== "C3");
    expectErr(() => r.act(ms.turn, "play", { cards: [other] }), "大老二：第一手要包含梅花 3");
    expectErr(() => r.act(ms.turn, "pass", {}), "大老二：帶頭不能過");
  }
  runBots(r);
  ok(r.status === "ended" && ms.final && ms.final.rank.length === 4, "大老二：全部交給時間到和電腦，可以打完 2 局");
  const sum = ms.seats.reduce((t, id) => t + ms.score[id], 0);
  ok(sum === 0, "大老二：輸贏加總為 0");
}
{
  const r = room("big2", 3, { bots: 0, questions: 1 });
  const ms = r.ms;
  ok(ms.seats.length === 3 && ms.seats.reduce((t, id) => t + ms.hands[id].length, 0) === 52 && ms.hands[ms.turn].length === 18, "大老二：三人版每人 17 張，多的一張給拿梅花 3 的人");
  // 指定手牌測規則
  const [a, b, c] = ms.seats;
  ms.hands[a] = ["C3", "D3", "S5", "H9"]; ms.hands[b] = ["S4", "H4", "S2"]; ms.hands[c] = ["H6", "D6", "C6", "S6", "D7", "S13"];
  ms.turn = a; ms.first = true; ms.table = null;
  r.act(a, "play", { cards: ["C3", "D3"] });
  expectErr(() => r.act(b, "play", { cards: ["S2"] }), "大老二：桌上是一對，不能出單張");
  r.act(b, "play", { cards: ["S4", "H4"] });
  r.act(c, "play", { cards: ["H6", "D6", "C6", "S6", "D7"] });
  ok(ms.table.type.kind === "quads", "大老二：鐵支壓一對");
  r.act(a, "pass", {}); r.act(b, "pass", {});
  ok(ms.turn === c && !ms.table, "大老二：大家都過，回到出牌的人重新出");
}

// ── 牌七 ──
{
  const r = room("sevens", 3, { bots: 1, questions: 1 });
  const ms = r.ms, M = Room.modes.sevens;
  ok(ms.seats.length === 4 && ms.hands[ms.turn].includes("S7"), "牌七：拿黑桃 7 的人先出");
  const [a, b] = [ms.turn, ms.seats[(ms.seats.indexOf(ms.turn) + 1) % 4]];
  ms.hands[a] = ["S7", "S8", "H2"];
  if (!a.startsWith("bot")) {
    expectErr(() => r.act(a, "play", { card: "S8" }), "牌七：第一張要出黑桃 7");
    r.act(a, "play", { card: "S7" });
    ms.hands[b] = ["S9", "S6", "H5"];
    ok(M.legal(ms, ms.hands[b]).join() === "S6", "牌七：可以接 6（8 不在手上）");
    if (!b.startsWith("bot")) {
      expectErr(() => r.act(b, "cover", { card: "H5" }), "牌七：有能接的就一定要出");
      r.act(b, "play", { card: "S6" });
    }
  }
  runBots(r);
  ok(r.status === "ended" && ms.final, "牌七：打完一局結算");
  ok(ms.seats.every((id) => ms.score[id] === ms.roundEnd.pen[id]), "牌七：扣分是蓋牌點數加總");
}
{
  const r = room("sevens", 2, { questions: 1 });
  ok(r.ms.seats.every((id) => r.ms.hands[id].length === 26), "牌七：兩人每人 26 張");
}

// ── 撿紅點 ──
{
  ok(C.fsPts("H1") === 20 && C.fsPts("D9") === 10 && C.fsPts("H13") === 10 && C.fsPts("D8") === 8 && C.fsPts("S1") === 30 && C.fsPts("C1") === 40 && C.fsPts("S13") === 0, "撿紅點：計分（紅 A 20、紅 9～K 10、黑桃 A 30、梅花 A 40）");
  ok(C.fsMatch("H3", "S7") && C.fsMatch("H5", "D5") && C.fsMatch("H12", "S12") && !C.fsMatch("H10", "S12") && !C.fsMatch("H4", "S4"), "撿紅點：湊十點、10～K 要同點數");
  let tot = 0; C.deck52().forEach((c) => { tot += C.fsPts(c); });
  ok(tot === 280, "撿紅點：整副牌 280 分");
}
{
  const r = room("fishing", 4, { questions: 1 });
  const ms = r.ms;
  ok(ms.seats.every((id) => ms.hands[id].length === 6) && ms.table.length === 4 && ms.pile.length === 24, "撿紅點：4 人每人 6 張，海底 4 張，牌堆 24 張");
  const p = ms.turn;
  ms.hands[p] = ["H3", "S1"]; ms.table = ["S7", "D7", "C12", "H9"]; ms.pile = ["D1"].concat(ms.pile.slice(1));
  expectErr(() => r.act(p, "play", { card: "H3" }), "撿紅點：可以吃兩張時要選吃哪一張");
  r.act(p, "play", { card: "H3", target: "D7" });
  ok(ms.won[p].includes("H3") && ms.won[p].includes("D7"), "撿紅點：3 吃 7");
  ok(ms.won[p].includes("D1") && ms.won[p].includes("H9"), "撿紅點：翻到 A 吃 9");
  ok(ms.turn !== p, "撿紅點：換下一位");
  runBots(r);
  ok(r.status === "ended", "撿紅點：打完結算");
}
{
  const r = room("fishing", 3, { questions: 1, bots: 1 });
  runBots(r);
  ok(r.status === "ended" && Object.values(r.ms.roundEnd.pts).reduce((t, x) => t + x, 0) === 280, "撿紅點：一局吃下的分數加總是 280（含電腦）");
  ok(r.ms.final.rank.length === 4, "撿紅點：排名包含電腦");
}
{
  const r = room("fishing", 2, { questions: 1 });
  ok(r.ms.seats.every((id) => r.ms.hands[id].length === 12), "撿紅點：2 人每人 12 張");
  const ms = r.ms, p = ms.turn;
  ms.hands[p] = ["H4", "C2"]; ms.table = ["S13", "D12"]; ms.pile = ["S6"].concat(ms.pile.slice(1));
  r.act(p, "play", { card: "H4" });
  ok(ms.won[p].includes("S6") && ms.won[p].includes("H4") && ms.table.indexOf("H4") < 0, "撿紅點：出的牌沒吃到，翻出的牌可以吃回它");
}

// ── 牌型判斷 ──
{
  const e = C.eval5, h = (s) => s.split(" ");
  const order = ["S2 H5 D9 C11 S13", "S2 H2 D9 C11 S13", "S2 H2 D9 C9 S13", "S2 H2 D2 C9 S13", "S1 H2 D3 C4 S5", "S2 S5 S9 S11 S13", "S2 H2 D2 C9 S9", "S2 H2 D2 C2 S9", "H9 H10 H11 H12 H13"];
  for (let i = 1; i < order.length; i++) ok(C.pkcmp(e(h(order[i])), e(h(order[i - 1]))) > 0, "牌型大小：" + i);
  ok(C.pkcmp(e(h("S1 H2 D3 C4 S5")), e(h("S2 H3 D4 C5 S6"))) < 0, "A2345 是最小的順子");
  ok(C.pkcmp(e(h("S10 H11 D12 C13 S1")), e(h("S9 H10 D11 C12 S13"))) > 0, "10JQKA 是最大的順子");
  ok(C.pkcmp(e(h("S1 H1 D5 C5 S2")), e(h("S13 H13 D12 C12 S11"))) > 0, "兩對比較大的那對");
  ok(C.eval3(h("S5 H5 D5"))[0] === 3 && C.eval3(h("S5 H5 D9"))[0] === 1, "頭道三條、一對");
  ok(C.best7(h("S1 H1 D1 C13 S13 H2 D3")).e[0] === 6, "七張挑最好的五張（葫蘆）");
}

// ── 十三支 ──
{
  const hand = "S2 H3 D4 C5 S6 H7 D8 C9 S10 H11 D12 C13 S1".split(" ");
  ok(C.cpSpecial(hand, null) === "dragon", "十三支：一條龍");
  const six = "S2 H2 D4 C4 S6 H6 D8 C8 S10 H10 D12 C12 S1".split(" ");
  ok(C.cpSpecial(six, null) === "pairs6", "十三支：六對半");
  const any = "S2 H9 D4 C4 S6 H7 D13 C8 S10 H10 D12 C1 S1".split(" ");
  const t0 = Date.now(), a = C.cpAuto(any);
  ok(a && a.head.length === 3 && a.mid.length === 5 && a.tail.length === 5 && C.cpValid(a), "十三支：自動排牌合法（" + (Date.now() - t0) + "ms）");
  ok(!C.cpValid({ head: "S1 H1 D2".split(" "), mid: "S3 H5 D7 C9 S11".split(" "), tail: "S4 H6 D8 C10 S12".split(" ") }), "十三支：頭道比中道大就是倒水");
}
{
  const r = room("chinese", 2, { bots: 2, questions: 2 });
  const ms = r.ms, [p] = ms.seats.filter((id) => !id.startsWith("bot"));
  ok(ms.seats.length === 4 && ms.seats.every((id) => ms.hands[id].length === 13), "十三支：4 個位子各 13 張");
  const cpus = ms.seats.filter((id) => id.startsWith("bot"));
  ok(cpus.every((id) => !ms.arr[id]) && r.laters.filter((x) => x.kind === "cp_bot" && x.at - r.now() >= 7000).length === 2, "十三支：電腦也要花時間排（至少 7 秒），不會一發牌就排好");
  const hand = ms.hands[p];
  expectErr(() => r.act(p, "submit", { head: hand.slice(0, 3), mid: hand.slice(3, 8), tail: hand.slice(7, 12) }), "十三支：牌不對不能送出");
  r.act(p, "auto", {});
  const sg = ms.suggest[p];
  ok(sg && C.cpValid(sg), "十三支：自動排牌給建議");
  r.act(p, "submit", sg);
  ok(ms.arr[p] && ms.step === "arrange", "十三支：送出後等另一位真人");
  fire();
  ok(ms.step === "reveal" && ms.result, "十三支：時間到自動排牌並亮牌");
  ok(Object.values(ms.result.delta).reduce((t, x) => t + x, 0) === 0, "十三支：輸贏加總為 0");
  runBots(r);
  ok(r.status === "ended" && ms.final.rank.length === 4, "十三支：打完 2 局結算");
}
{
  // 打槍、全壘打
  const r = room("chinese", 3, { questions: 1 });
  const ms = r.ms, [a, b, c] = ms.seats;
  const strong = { head: "S1 H1 D1".split(" "), mid: "S13 H13 D13 C13 S2".split(" "), tail: "H9 H10 H11 H12 H13".split(" ") };
  const weak1 = { head: "S3 H4 D6".split(" "), mid: "C7 S8 H10 D11 C2".split(" "), tail: "S9 H9 D3 C4 S5".split(" ") };
  const weak2 = { head: "H3 S4 C6".split(" "), mid: "D7 C8 S10 H2 D5".split(" "), tail: "C9 D9 H5 S6 C3".split(" ") };
  ms.hands[a] = [].concat(strong.head, strong.mid, strong.tail); ms.hands[b] = [].concat(weak1.head, weak1.mid, weak1.tail); ms.hands[c] = [].concat(weak2.head, weak2.mid, weak2.tail);
  r.act(a, "submit", strong); r.act(b, "submit", weak1); r.act(c, "submit", weak2);
  const R = ms.result, pab = R.pair[a + "|" + b] || R.pair[b + "|" + a];
  ok(R.homerun === a, "十三支：打槍所有人是全壘打");
  // 頭道三條 3、中道鐵支 8、尾道同花順 5 = 16，打槍 ×2，全壘打再 ×2
  ok(Math.abs(pab.pts) === 64 && R.delta[a] === 128, "十三支：特殊道數加打槍、全壘打（每家 64）");
  const T = R.times, seen = r.constructor.modes.chinese.view(r, a).result.times;
  ok(T.lane[0] < T.lane[1] && T.lane[1] < T.lane[2] && T.lane[2] < T.back && T.back < T.gun && T.homer === T.gun + 2 * 950 && T.end > T.homer && T.all > T.end + 4000, "十三支：亮牌依序比三道、打兩槍、全壘打、結算，最後再停 4 秒以上");
  ok(JSON.stringify(seen) === JSON.stringify(T), "十三支：玩家的畫面拿到同一份亮牌時間");
}

// ── 德州撲克 ──
{
  const r = room("holdem", 2, { questions: 3 });
  const ms = r.ms, [x, y] = ms.seats;
  ok(ms.seats.every((id) => ms.hands[id].length === 2) && ms.score[ms.sbId] === 990 && ms.score[ms.bbId] === 980, "德州撲克：發兩張底牌，小盲 10、大盲 20");
  ok(ms.turn === ms.dealer && ms.dealer === ms.sbId, "德州撲克：兩人時莊家是小盲，翻牌前先說話");
  expectErr(() => r.act(ms.turn, "check", {}), "德州撲克：要跟注才能過牌");
  expectErr(() => r.act(ms.turn, "raise", { to: 30 }), "德州撲克：最少加到 40");
  r.act(ms.turn, "call", {});
  ok(ms.turn === ms.bbId && ms.step === "bet", "德州撲克：小盲跟注後，大盲還可以加注");
  r.act(ms.turn, "check", {});
  ok(ms.board.length === 3 && ms.turn === ms.bbId, "德州撲克：翻牌，大盲先說話");
  r.act(ms.turn, "raise", { to: 100 });
  r.act(ms.turn, "fold", {});
  ok(ms.step === "show" && ms.score[ms.bbId] === 1020 + 0 + (ms.bbId === ms.bbId ? 0 : 0) || ms.score[ms.bbId] === 1020, "德州撲克：對手棄牌，贏走底池");
  ok(ms.score[x] + ms.score[y] === 2000, "德州撲克：籌碼總數不變");
}
{
  // 全下與邊池
  const r = room("holdem", 3, { questions: 1 });
  const ms = r.ms, [a, b, c] = ms.seats;
  ms.score = { [a]: 0, [b]: 0, [c]: 0 };
  ms.inHand = [a, b, c]; ms.total = { [a]: 100, [b]: 300, [c]: 300 }; ms.folded = {}; ms.bet = { [a]: 0, [b]: 0, [c]: 0 };
  ms.board = "S2 H7 D9 C11 S13".split(" ");
  ms.hands = { [a]: ["S1", "H1"], [b]: ["S12", "H12"], [c]: ["D3", "C4"] };
  Room.modes.holdem.showdown(r);
  ok(ms.score[a] === 300 && ms.score[b] === 400 && ms.score[c] === 0, "德州撲克：全下的人只贏主池，邊池給下一名");
}
{
  const r = room("holdem", 1, { bots: 4, questions: 6 });
  const total = () => r.ms.seats.reduce((t, id) => t + r.ms.score[id] + (r.ms.inHand && r.ms.inHand.includes(id) ? 0 : 0), 0);
  runBots(r, 5000);
  ok(r.status === "ended" && r.ms.final.rank.length === 5, "德州撲克：1 人加 4 個電腦打完 6 手");
  ok(r.ms.seats.reduce((t, id) => t + r.ms.score[id], 0) === 5000, "德州撲克：結束時籌碼總數不變");
}

// ── 21 點 ──
{
  const v = C.bjValue;
  ok(v(["S1", "H13"]).bj && v(["S1", "H13"]).pts === 21, "21 點：A＋K 是黑傑克");
  ok(v(["S1", "H1", "D9"]).pts === 21 && v(["S1", "H5", "D9"]).pts === 15 && v(["S10", "H5", "D9"]).bust, "21 點：A 算 1 或 11，超過 21 爆");
}
{
  const r = room("blackjack", 2, { questions: 2 });
  const ms = r.ms, [a, b] = ms.players;
  ok(ms.mode === "cpu" && ms.banker === "cpu" && ms.step === "bet", "21 點：電腦莊家，先下注");
  expectErr(() => r.act(a, "bet", { amount: 7 }), "21 點：只能選固定金額");
  r.act(a, "bet", { amount: 100 }); r.act(b, "bet", { amount: 50 });
  ok(ms.step === "play" && ms.hands[a].length === 2 && ms.bankHand.length === 2, "21 點：大家下注後發兩張");
  ok(r.view(a).party.bankHand.includes("back"), "21 點：莊家有一張暗牌");
  ms.hands[a] = ["S10", "H6"]; ms.hands[b] = ["S1", "H13"]; ms.bankHand = ["D10", "C7"];
  ms.qi = -1; Room.modes.blackjack.nextPlayer(r);
  ok(ms.turn === a, "21 點：輪到第一位");
  r.act(a, "stand", {});
  ok(ms.step === "bank" && r.view(a).botTime && !r.view(a).party.bankHand.includes("back") && r.timerEndsAt - r.now() >= 1900, "21 點：電腦莊家先翻底牌，想一下才決定要不要補");
  while (ms.step === "bank") fire();
  ok(ms.step === "settle" && ms.result.res[a].delta === -100 && ms.result.res[b].delta === 75, "21 點：16 點輸給 17 點；黑傑克贏 1.5 倍（自動停牌）");
  ok(ms.score[a] === 900 && ms.score[b] === 1075, "21 點：籌碼更新");
  runBots(r);
  ok(r.status === "ended" && r.ms.final.rank.length === 2, "21 點：打完結算");
}
{
  const r = room("blackjack", 3, { questions: 3, banker: "rotate" });
  const ms = r.ms;
  ok(ms.mode === "rotate" && ms.players.length === 2 && ms.players.indexOf(ms.banker) < 0, "21 點：玩家輪流當莊，莊家不用下注");
  const first = ms.banker;
  ms.players.forEach((id) => r.act(id, "bet", { amount: 20 }));
  ms.players.forEach((id) => { if (ms.turn === id) r.act(id, "stand", {}); });
  while (ms.step === "play") r.act(ms.turn, "stand", {});
  if (ms.step === "bank") r.act(ms.banker, "stand", {});
  ok(ms.step === "settle", "21 點：真人莊家自己決定停牌");
  const total = ms.seats.reduce((t, id) => t + ms.score[id], 0);
  ok(total === 3000, "21 點：輪流當莊時籌碼總數不變");
  fire();
  ok(ms.banker !== first, "21 點：下一局換人當莊");
}

// ── 10 點半 ──
{
  const v = C.thValue;
  ok(v(["S10", "H11"]).label === "十點半" && v(["S10", "H11"]).mult === 2, "10 點半：十點半賠 2 倍");
  ok(v(["S11", "H12", "D13", "C11", "S12"]).label === "人五小" && v(["S1", "H2", "D3", "C1", "S2"]).label === "五小", "10 點半：人五小、五小");
  ok(v(["S10", "H1"]).bust && v(["S5", "H13"]).pts === 5.5, "10 點半：J/Q/K 半點，超過 10.5 爆");
}
{
  const r = room("tenhalf", 2, { questions: 1 });
  const ms = r.ms, [a, b] = ms.players;
  ok(ms.step === "bet" && ms.hands[a].length === 1, "10 點半：先發一張暗牌再下注");
  ok(r.view(b).party.hands[a][0] === "back" && r.view(a).party.hands[a][0] !== "back", "10 點半：暗牌只有自己看得到");
  r.act(a, "bet", { amount: 50 }); r.act(b, "bet", { amount: 50 });
  ms.hands[a] = ["S10"]; ms.hands[b] = ["H5"]; ms.bankHand = ["D6", "C2"];
  ms.deck.push("H12");
  r.act(a, "hit", {});
  ok(ms.done[a] && ms.turn === b, "10 點半：拿到十點半自動停牌");
  ms.deck.push("S3");
  r.act(b, "hit", {});
  r.act(b, "stand", {});
  while (ms.step === "bank") fire();
  ok(ms.step === "settle" && ms.result.res[a].delta === 100 && ms.result.res[b].delta === -50, "10 點半：十點半贏 2 倍；8 點平手算莊家贏");
}

console.log("全部通過：" + passed + " 項檢查");
