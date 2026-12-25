// 用法：bun test/mytrade.test.js
// 眾說紛雲・交換線索：開局人數、完整對局、逾時、離開與斷線、權限隔離、房主交接、結算
const { Room, GameError } = require("../src/engine.js"); const { TR, PACE, PREP } = require("../src/mystery/mode.js");
const PME = require("../src/mystery/engine.js");
let passed = 0;
function ok(c, m) { if (!c) throw new Error("失敗：" + m); passed++; }
function expectErr(fn, m) { let e = null; try { fn(); } catch (x) { e = x; } ok(e instanceof GameError, m + "（應該要擋下來）" + (e ? "：" + e.message : "")); }
// 假時鐘：排程照時間順序執行，不用真的等
function clock() {
  const q = []; let t = 1e6, n = 0;
  return { now: () => t, schedule: (ms, f) => { const it = { at: t + ms, n: n++, f }; q.push(it); return it; }, cancel: (it) => { const i = q.indexOf(it); if (i >= 0) q.splice(i, 1); },
    step() { if (!q.length) return false; q.sort((a, b) => a.at - b.at || a.n - b.n); const it = q.shift(); t = Math.max(t, it.at); it.f(); return true; },
    run(ms) { const end = t + ms; for (;;) { q.sort((a, b) => a.at - b.at || a.n - b.n); if (!q.length || q[0].at > end) break; this.step(); } t = end; } };
}
function room(n, o = {}) {
  const c = clock(), r = new Room("1234", { mode: "mytrade", now: c.now, schedule: c.schedule, cancel: c.cancel }); r.ck = c;
  r.settings.caseLevel = o.level || "easy"; r.settings.bots = o.bots || 0; r.settings.caseBot = o.bot || "easy"; r.settings.caseScene = o.scene || "manor"; r.settings.caseTalk = !!o.talk; r.settings.caseHelper = !!o.helper; r.settings.caseTrade = o.trade || "simple"; r.settings.casePace = o.pace || "normal";
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []); if (!o.prep) c.run(PREP * 1000); return r; // 先跑完整理線索階段；要測那一段就給 prep: true
}
const pack = PME.DEFAULT_PACK, act = (r, id, a, d) => r.act(id, a, d || {}), view = (r, id) => r.view(id).party, ex = (r) => r.ms.ex;
const truth = (r) => { const t = r.ms.file.truth; return { who: t.culpritId, why: t.motiveId, what: t.weaponId, where: t.crimeRoomId, helper: t.accompliceId }; };
const wrong = (r) => { const t = truth(r); t.what = t.what === "O1" ? "O2" : "O1"; return t; };
const deal = (from, pay) => JSON.stringify([{ from, pay }]);
const others = (r) => ex(r).order.filter((p) => p !== ex(r).turn);

// 人數
expectErr(() => room(1), "一個人沒有電腦不能開始"); expectErr(() => room(7), "七個人不能開始");
for (const [n, b, want] of [[2, 0, 2], [1, 1, 2], [1, 5, 6], [3, 7, 6], [6, 0, 6]]) for (const level of ["easy", "normal", "hard"]) {
  const r = room(n, { bots: b, level }), P = view(r, r.players[0].id);
  ok(ex(r).order.length === want && Object.keys(r.ms.botNames).length === want - n, n + " 人加 " + b + " 位電腦 → " + want + " 個位子");
  const all = [].concat(...Object.values(ex(r).hands), ex(r).archive);
  ok(new Set(all).size === all.length && all.length === r.ms.clues.length, "線索沒有重複、沒有遺漏");
  ok(P.weapons.length === 4 && P.placed && P.rules.length >= 10 && P.ex.clues.length === ex(r).hands[r.players[0].id].length, "畫面資料齊全");
}

// 整理線索階段：30 秒，看得到自己的線索，不能詢問、抽取、指控；時間到才輪到起始玩家，電腦也不會先動
for (const o of [{}, { bots: 3, bot: "hard" }, { bots: 2, pace: "fast", trade: "advanced" }]) {
  const r = room(o.bots ? 1 : 3, { ...o, prep: true }), me = r.players[0].id, P = view(r, me), first = ex(r).turn, before = JSON.stringify(r.ms.ex);
  ok(PREP === 30 && P.prep === true && P.progress === "整理線索" && r.timerKind === "my_prep", "開局先進入整理線索階段");
  ok(Math.round((r.view(me).timerEndsAt - r.now()) / 1000) === 30, "倒數 30 秒，不受節奏影響");
  ok(P.ex.clues.length === ex(r).hands[me].length && P.ex.clues.every((c) => c.text), "這段時間看得到自己的線索");
  for (const [a, d] of [["ask", { about: "person:" + pack.people[0].id }], ["draw", {}], ["offer", { clues: "" }], ["swap", { deals: "" }], ["accuse", truth(r)]]) for (const p of r.players) expectErr(() => act(r, p.id, a, d), "整理線索階段不能「" + a + "」");
  r.ck.run(29900); ok(r.ms.prep && JSON.stringify(r.ms.ex) === before, "30 秒內局面不變，電腦也不會先行動");
  r.ck.run(200); ok(!r.ms.prep && !view(r, me).prep && ex(r).turn === first && ex(r).step === "ask", "時間到，由起始玩家開始詢問");
  ok(r.timerKind === (/^bot/.test(first) ? "my_bot" : "my_turn"), "接著是詢問的倒數");
}
{ // 房主在這段時間公布解答、有人離開
  const r = room(3, { prep: true }); r.act(r.hostId, "wrap", {}); ok(r.status === "ended" && !view(r, r.players[0].id).prep, "整理線索階段房主可以公布解答"); r.ck.run(60000); ok(r.status === "ended", "結束後倒數不再作用");
  const q = room(3, { prep: true }), gone = ex(q).turn; q.player(gone).left = true; q.ck.run(30000); ok(q.timerKind === "my_bot", "起始玩家離開時，由電腦代打");
}

// 每個人的畫面只有自己看過的線索；答案、別人的手牌都不會出現
// 證詞會引用別的線索的同一句話，比對一般線索時先去掉引號裡的內容
function isolate(r, label) {
  const text = Object.fromEntries(r.ms.clues.map((c) => [c.id, PME.renderClue(c, PME.findPack(r.ms.file.packId, r.ms.file.packVersion))]));
  r.players.forEach((p) => {
    const s = JSON.stringify(r.view(p.id)), plain = s.replace(/「[^」]*」/g, ""), seen = new Set(ex(r).known[p.id].concat(ex(r).open));
    const bad = r.ms.clues.filter((c) => !seen.has(c.id) && (c.topics[0] === "testimony" ? s : plain).includes(JSON.stringify(text[c.id]).slice(1, -1)));
    if (bad.length) ok(false, label + "：看到沒拿過的線索 " + bad.map((c) => c.id));
    if (/culpritId|crimeRoomId|accompliceId|predicate|"hands"|"known"|"archive":\[|"positions"/.test(s)) ok(false, label + "：畫面資料含有內部欄位");
  });
  ok(true, label);
}

// 兩個人：一步一步走過詢問、回應、交換、抽牌
{
  let traded = 0, drew = 0;
  for (let k = 0; k < 25; k++) {
    const r = room(2, { level: "hard" }), a = ex(r).turn, b = others(r)[0], subj = ["person", "room", "object"];
    expectErr(() => act(r, b, "ask", { about: "person:" + pack.people[0].id }), "還沒輪到不能詢問"); expectErr(() => act(r, a, "ask", { about: "person:nobody" }), "不存在的對象");
    expectErr(() => act(r, a, "ask", {}), "沒有選對象"); expectErr(() => act(r, b, "offer", { clues: "" }), "還沒有人詢問不能回應"); expectErr(() => act(r, a, "hack", {}), "無效動作");
    act(r, a, "ask", { about: subj[k % 3] + ":" + [pack.people, pack.rooms, pack.weapons][k % 3][k % 4].id });
    const V = view(r, b); ok(ex(r).step === "offer" && view(r, a).ex.answered.length === 0, "詢問後等人回應");
    const bad = ex(r).hands[b].find((id) => !V.ex.canOffer.includes(id)); if (bad) expectErr(() => act(r, b, "offer", { clues: bad }), "不相關的線索不能拿出來"); expectErr(() => act(r, b, "offer", { clues: ex(r).hands[a][0] }), "別人的線索不能拿出來");
    const n0 = ex(r).archive.length;
    if (!V.ex.canOffer.length) { r.ck.run(9500); ok(ex(r).step === "ask" && ex(r).turn === b && ex(r).archive.length === n0 - 1, "沒有相關線索時自動回應，詢問的人抽一張"); drew++; continue; }
    act(r, b, "offer", { clues: V.ex.canOffer[0] }); const A = view(r, a), o = A.ex.offers[0];
    ok(ex(r).step === "choose" && o.from === b && o.cost > 0 && !A.ex.clues.some((c) => c.id === V.ex.canOffer[0]), "詢問的人只看得到點數"); isolate(r, "選擇前沒有洩漏內容");
    ok(view(r, b).ex.offers.length === 0, "其他人看不到報價");
    expectErr(() => act(r, a, "swap", { deals: deal(b, []) }), "不付線索不能交換"); expectErr(() => act(r, b, "swap", { deals: deal(a, []) }), "不是詢問的人不能選");
    const pay = o.payable.slice(), big = r.ms.clues.filter((c) => pay.includes(c.id)).sort((x, y) => y.cost - x.cost); let sum = 0; const use = []; for (const c of big) { if (sum >= o.cost) break; use.push(c.id); sum += c.cost; }
    if (sum < o.cost) { act(r, a, "swap", { deals: "" }); drew++; continue; }
    const ha = ex(r).hands[a].length, hb = ex(r).hands[b].length;
    act(r, a, "swap", { deals: deal(b, use) }); traded++;
    ok(ex(r).hands[a].length === ha - use.length + 1 && ex(r).hands[b].length === hb + use.length - 1 && ex(r).known[a].includes(V.ex.canOffer[0]) && use.every((id) => ex(r).known[b].includes(id)), "交換後持有和看過的線索都正確");
    ok(view(r, a).fresh[0] === V.ex.canOffer[0] && use.every((id) => view(r, a).ex.clues.some((c) => c.id === id && !c.held)), "新線索有標示，換出去的還看得到"); isolate(r, "交換後沒有洩漏內容");
    ok(ex(r).turn === b && ex(r).turnNo === 2, "換下一位");
  }
  ok(traded > 5, "測到足夠的成交次數：" + traded + "（抽牌 " + drew + "）");
}

// 指控錯誤：公開一張、失去下一次詢問；猜對就結束
{
  const r = room(3), [a, b, c] = ex(r).order; act(r, b, "accuse", wrong(r));
  ok(ex(r).wrong[b] === 1 && ex(r).open.length === 1 && view(r, c).ex.clues.some((x) => x.open) && ex(r).turn === a && !view(r, b).answer, "指控錯誤：公開一張，不給解答"); isolate(r, "公開線索後");
  expectErr(() => act(r, a, "accuse", { who: "A" }), "四項沒填完不能指控"); act(r, a, "draw"); ok(ex(r).turn === c && ex(r).skip[b] === 0, "指控錯誤的人失去一次詢問");
  act(r, c, "accuse", truth(r)); const V = view(r, a);
  ok(r.status === "ended" && r.winnerId === c && V.final.winners[0] === r.ms.names[c] && V.final.rank[0].score === "破案" && V.answer.steps.length > 2 && V.answer.put, "破案後公布解答");
  ok(r.scores[c] === 1 && r.scores[a] === 0, "只有破案的人得分"); expectErr(() => act(r, a, "accuse", truth(r)), "結束後不能再指控");
}
// 逾時
{
  const r = room(2), [a, b] = ex(r).order, n = ex(r).archive.length; r.ck.run(TR.ask * 1000 + 10);
  ok(ex(r).turn === b && ex(r).archive.length === n - 1, "詢問逾時：自動抽一張");
  for (let k = 0; k < 40 && ex(r).step !== "choose"; k++) { const t = ex(r).turn, o = others(r)[0]; act(r, t, "ask", { about: "person:" + pack.people[k % 4].id }); const v = view(r, o).ex.canOffer; if (v.length && k % 2) act(r, o, "offer", { clues: v[0] }); else { r.ck.run(TR.offer * 1000 + 10); ok(ex(r).step !== "offer", "回應逾時：當作不提供"); } }
  if (ex(r).step === "choose") { const t = ex(r).turn; r.ck.run(TR.choose * 1000 + 10); ok(ex(r).turn !== t, "選擇逾時：當作不換"); }
}
// 斷線的人只等一下；離開的人由電腦代打，回來接著玩
{
  const r = room(3), [a, b, c] = ex(r).order; r.player(b).connected = false; act(r, a, "draw"); r.ck.run(30010); ok(ex(r).turn === c, "斷線的人 30 秒後跳過");
  r.leaveMid(b); for (let k = 0; k < 6; k++) { if (ex(r).turn === b) r.ck.run(20000); else act(r, ex(r).turn, "draw"); } ok(ex(r).turnNo >= 6 && r.status === "playing", "離開的人由電腦代打，牌局不會停住");
  const p = r.player(b); p.left = false; p.connected = true; for (let k = 0; k < 30 && !(ex(r).turn === b && ex(r).step === "ask"); k++) { if (ex(r).step === "ask") act(r, ex(r).turn, "draw"); else r.ck.run(5000); } act(r, b, "draw"); ok(true, "回來之後可以接著玩"); // 回來時電腦可能已經替他詢問了，等到他下一次可以詢問再抽
}
// 房主公布解答
{ const r = room(2, { bots: 1 }); const g = r.players.find((p) => p.id !== r.hostId).id; expectErr(() => act(r, g, "wrap"), "只有房主能公布解答"); act(r, r.hostId, "wrap"); ok(r.status === "ended" && !r.winnerId && view(r, g).final.winners.length === 0 && view(r, g).answer, "公布解答：沒有人獲勝"); }
// 房主交接：途中存成 JSON 再還原，畫面一樣，也能玩到結束
for (const bot of ["easy", "hard"]) {
  const r = room(1, { bots: 3, bot, level: "normal" }), me = r.players[0].id; for (let k = 0; k < 9 && r.status === "playing"; k++) r.ck.step();
  const s = JSON.parse(JSON.stringify(r.snapshot())), c = clock(), n = new Room("1234", { mode: "mytrade", now: c.now, schedule: c.schedule, cancel: c.cancel }); n.ck = c; n.restore(s, []);
  ok(JSON.stringify(n.view(me).party) === JSON.stringify(r.view(me).party), "換房主後畫面不變"); ok(JSON.stringify(s).length < 40000, "存檔大小合理：" + JSON.stringify(s).length);
  n.rearm(); let k = 0; while (n.status === "playing" && k++ < 4000) if (!c.step()) break; ok(n.status === "ended", "換房主後電腦會把這一局玩完（" + k + " 步）");
}
// 整局：真人一直不動，電腦照樣玩完；每個決定都合規則；全程沒有洩漏
for (const level of ["easy", "normal", "hard"]) for (const bot of ["easy", "hard"]) for (let i = 0; i < 8; i++) {
  const r = room(2, { bots: 1 + (i % 4), bot, level, scene: i % 4 > 1 ? "train" : "manor", talk: i % 2 }); let k = 0; const errs = []; const ce = console.error; console.error = (e) => errs.push(e);
  while (r.status === "playing" && k++ < 6000) { if (!r.ck.step()) break; if (k % 7 === 0 && r.status === "playing") isolate(r, "對局中隔離"); } console.error = ce;
  ok(r.status === "ended" && !errs.length, level + "／" + bot + "：自動玩完，第 " + ex(r).turnNo + " 回合，" + k + " 步" + errs.join());
  ok(view(r, r.players[0].id).rooms.length === (i % 4 > 1 ? 5 : 4) && r.ms.clues.filter((c) => c.topics[0] === "testimony").length === (i % 2 ? 4 : 0), "場景與證詞正確");
  ok(ex(r).winner && r.winnerId === null && r.ms.final.winners[0].includes("🤖"), "電腦破案，電腦獲勝");
}
// 進階交換：一次問兩個、拿出好幾張、同時和好幾個人換；畫面不透露張數
{
  let multi = 0, several = 0;
  for (let k = 0; k < 40 && (multi < 3 || several < 3); k++) {
    const r = room(4, { level: "normal", trade: "advanced", helper: k % 2 === 1, talk: k % 4 > 1 }), a = ex(r).turn, P = view(r, a), all = P.people.map((x) => "person:" + x.id).concat(P.rooms.map((x) => "room:" + x.id));
    ok(P.asks === 2 && P.drawNone === 3 && P.ex.mode === "advanced", "進階規則的設定有傳到畫面");
    expectErr(() => act(r, a, "ask", { about: all[0] }), "進階一定要問兩個"); expectErr(() => act(r, a, "ask", { about: all[0] + "," + all[0] }), "兩個不能相同");
    act(r, a, "ask", { about: all[k % 4] + "," + all[4 + (k % 4)] });
    for (const o of others(r)) { const can = view(r, o).ex.canOffer; if (can.length > 1) several++; if (can.length) { act(r, o, "offer", { clues: can.slice(0, 2).join(",") }); ok(ex(r).step !== "offer" || view(r, o).ex.myOffer.length === Math.min(2, can.length), "自己看得到拿出了哪幾張"); } }
    r.ck.run(9500); if (ex(r).step !== "choose") continue;
    isolate(r, "進階：選擇前沒有洩漏內容"); const V = view(r, a); ok(V.ex.offers.every((o) => Object.keys(o).sort().join() === "cost,from,payable"), "只看得到總點數");
    const used = new Set(), ds = [];
    for (const o of V.ex.offers) { const pay = []; let n = 0; for (const id of o.payable) { if (n >= o.cost) break; if (used.has(id)) continue; pay.push(id); n += r.ms.clues.find((c) => c.id === id).cost; } if (n >= o.cost) { pay.forEach((id) => used.add(id)); ds.push({ from: o.from, pay }); } }
    if (ds.length < 2) continue; multi++;
    expectErr(() => act(r, a, "swap", { deals: JSON.stringify([ds[0], { from: ds[1].from, pay: ds[0].pay }]) }), "同一張不能付給兩個人");
    for (const junk of ["{", "5", "[1]", "[{}]", '[{"from":"x","pay":"t01"}]', "[null]"]) expectErr(() => act(r, a, "swap", { deals: junk }), "看不懂的交換內容：" + junk);
    const before = JSON.parse(JSON.stringify(ex(r).offers)); act(r, a, "swap", { deals: JSON.stringify(ds) });
    ok(ds.every((d) => before[d.from].every((id) => ex(r).known[a].includes(id)) && d.pay.every((id) => ex(r).known[d.from].includes(id))) && ex(r).turn !== a, "同時和 " + ds.length + " 個人換，內容正確"); isolate(r, "進階：交換後沒有洩漏內容");
  }
  ok(multi >= 3 && several >= 3, "測到多筆交換 " + multi + "、多張提供 " + several);
  const r = room(3, { trade: "advanced" }), a = ex(r).turn, n = ex(r).archive.length; act(r, a, "ask", { about: "person:A,person:B" }); others(r).forEach((o) => { if (view(r, o).ex.canOffer.length) act(r, o, "offer", { clues: "" }); }); r.ck.run(9500); ok(ex(r).archive.length === n - 3, "進階：沒有人提供，抽三張");
}
// 共犯：可以問「共犯」、指控要填共犯；少填或填不可能的人會擋下來
{
  let asked = 0;
  for (let k = 0; k < 60 && (k < 12 || asked < 4); k++) {
    const r = room(2, { helper: true, talk: k % 2, scene: k % 4 > 1 ? "train" : "manor", level: ["easy", "normal", "hard"][k % 3] }), a = ex(r).turn, b = others(r)[0], P = view(r, a), t = truth(r);
    ok(P.helper === true && P.scene.includes("共犯") && P.rules.join("").includes("可能有一名共犯") && t.helper, "畫面有共犯規則");
    expectErr(() => act(r, a, "accuse", Object.assign({}, t, { helper: "" })), "沒填共犯不能指控"); expectErr(() => act(r, a, "accuse", Object.assign({}, t, { helper: t.who })), "兇手不能是自己的共犯");
    act(r, a, "ask", { about: "accomplice:any" }); const can = view(r, b).ex.canOffer; if (can.length) { asked++; ok(view(r, b).ex.clues.filter((c) => can.includes(c.id)).every((c) => c.text.includes("共犯") && c.subjects.includes("accomplice:any")), "問共犯只能拿出共犯線索"); act(r, b, "offer", { clues: can[0] }); }
    act(r, b, "accuse", t); ok(r.status === "ended" && r.winnerId === b && view(r, a).answer.truth.accompliceId === t.helper, "說對共犯才破案");
  }
  ok(asked > 3, "測到有人回應共犯 " + asked);
  const r = room(2); expectErr(() => act(r, ex(r).turn, "ask", { about: "accomplice:any" }), "沒有共犯規則時不能問共犯"); ok(view(r, ex(r).turn).helper === false && r.ms.file.truth.accompliceId === undefined, "沒開共犯，案件就沒有共犯欄");
}
// 節奏：三種秒數都照設定走
for (const pace of ["slow", "normal", "fast"]) {
  const r = room(2, { pace }), a = ex(r).turn; r.ck.run(PACE[pace].ask * 1000 - 50); ok(ex(r).turn === a, pace + "：時間還沒到"); r.ck.run(100); ok(ex(r).turn !== a, pace + "：時間到換下一位");
}
// 所有選項的組合都能由電腦玩完
for (const scene of ["manor", "train", "five", "cruise", "island"]) for (const talk of [0, 1]) for (const helper of [0, 1]) for (const trade of ["simple", "advanced"]) {
  const r = room(1, { bots: 1 + ((talk + helper * 2) % 4), bot: "hard", level: helper ? "normal" : "hard", scene, talk, helper, trade }); let k = 0; const errs = [], ce = console.error; console.error = (e) => errs.push(e);
  while (r.status === "playing" && k++ < 6000) { if (!r.ck.step()) break; if (k % 9 === 0 && r.status === "playing") isolate(r, "對局中隔離"); } console.error = ce;
  ok(r.status === "ended" && !errs.length && ex(r).winner && view(r, r.players[0].id).answer.steps.length > 2, [scene, talk, helper, trade] + "：自動玩完，第 " + ex(r).turnNo + " 回合" + errs.join());
}
console.log("眾說紛雲・交換線索：" + passed + " 項通過");
