// 用法：bun test/mystery.test.js
// 霧港宅邸：開局、購買、指控、結算、權限隔離、房主交接，以及打包檔和引擎原始碼一致
const fs = require("fs"), path = require("path");
const { Room, GameError } = require("../src/engine.js"); require("../src/mystery/mode.js");
const PME = require("../src/mystery/engine.js");
let passed = 0;
function ok(c, m) { if (!c) throw new Error("失敗：" + m); passed++; }
function expectErr(fn, m) { let e = null; try { fn(); } catch (x) { e = x; } ok(e instanceof GameError, m + "（應該要擋下來）" + (e ? "：" + e.message : "")); }
let clock = 1e6; // 不能連續指控的等待時間要用：測試裡可以把時間往後撥
const opts = { mode: "mystery", now: () => clock, schedule: () => ({}), cancel: () => {} };
function room(n, level, scene, talk) { const r = new Room("1234", opts); if (scene) r.settings.caseScene = scene; r.settings.caseTalk = !!talk; if (level) r.settings.caseLevel = level; for (let i = 0; i < n; i++) r.addPlayer("玩家" + i); r.start(r.players[0].id, []); return r; }
const M = Room.modes.mystery, act = (r, id, a, d) => r.act(id, a, d || {}), view = (r, id) => r.view(id).party;
const truth = (r) => { const t = r.ms.file.truth; return { who: t.culpritId, why: t.motiveId, what: t.weaponId, where: t.crimeRoomId }; };
const wrong = (r) => { const t = truth(r); t.what = t.what === "O1" ? "O2" : "O1"; return t; };

// 三種難度都開得起來，每局案件不同
const ids = new Set();
for (const lv of ["easy", "normal", "hard"]) for (let i = 0; i < 20; i++) {
  const r = room(1, lv), P = view(r, r.players[0].id), c = r.ms.file;
  ok(r.status === "playing" && c.difficulty === lv && c.report.passed && c.report.finalAnswerCount === 1, lv + "：案件通過唯一解驗證");
  ok(P.offers.length === c.deck.length && P.mine.got.length === 0 && P.rules.length >= 10 && P.people.length === 4, lv + "：畫面資料齊全");
  ids.add(c.id);
}
ok(ids.size === 60, "60 局都是不同案件");
// 四種組合：場景 × 證詞
for (const [scene, talk, rooms, name] of [["manor", false, 4, "霧港宅邸"], ["manor", true, 4, "霧港宅邸・證詞"], ["train", false, 5, "夜行列車"], ["train", true, 5, "夜行列車・證詞"]]) for (const lv of ["easy", "normal", "hard"]) {
  const r = room(1, lv, scene, talk), me = r.players[0].id, P = view(r, me), c = r.ms.file;
  ok(P.rooms.length === rooms && P.weapons.length === 4 && P.scene === name && P.spare === (rooms === 5) && P.place.n === (rooms === 5 ? "車廂" : "房間"), name + "／" + lv + "：場景正確");
  ok(c.report.passed && P.offers.filter((o) => o.topic === "testimony").length === (talk ? 4 : 0), name + "／" + lv + "：證詞每人一句");
  ok(P.rules.join("").includes("兇手說的一定是假話") === talk && !/culpritId|predicate|"positions"/.test(JSON.stringify(P)), name + "／" + lv + "：規則完整、沒有答案");
  P.offers.forEach((o) => act(r, me, "buy", { offer: o.offerId })); act(r, me, "accuse", truth(r));
  const A = view(r, me).answer; ok(r.status === "ended" && A.steps.length > 2 && A.all.length === c.deck.length && A.steps.every((s) => s.c && s.b.length), name + "／" + lv + "：可以破案，有解說");
}
// 試開用的分身產生的案件，正式開局只會用一次，不會重複
{
  const seen = new Set(); let t = 1e6;
  for (let i = 0; i < 6; i++) {
    const r = new Room("1234", { mode: "mystery", now: () => t, schedule: () => ({}), cancel: () => {} }); r.introMs = () => 5000; r.settings.caseTalk = i % 2 === 0; r.addPlayer("甲");
    r.start(r.players[0].id, []); ok(r.status === "intro" && !r.ms, "先跑開場標題"); r.introEnd(); ok(r.status === "playing", "標題跑完後開局"); seen.add(r.ms.file.id);
    ok((r.ms.file.packId === "mist-harbor-testimony") === (i % 2 === 0), "試開之後改設定，不會用到舊的案件");
  }
  ok(seen.size === 6, "每局都是不同案件");
}
ok(room(1).ms.level === "easy", "預設是簡單");

// 一個人：買齊、猜錯、破案
{
  const r = room(1, "hard"), me = r.players[0].id, ms = r.ms, total = ms.file.budget;
  const o = view(r, me).offers;
  act(r, me, "buy", { offer: o[0].offerId });
  ok(view(r, me).mine.clues.length === 1 && view(r, me).mine.left === total - o[0].cost, "取得線索會扣費用");
  expectErr(() => act(r, me, "buy", { offer: o[0].offerId }), "重複取得");
  expectErr(() => act(r, me, "buy", { offer: "offer-99" }), "不存在的線索");
  ok(view(r, me).mine.left === total - o[0].cost, "被擋下的動作不扣費用");
  for (const x of o.slice(1)) act(r, me, "buy", { offer: x.offerId });
  ok(view(r, me).mine.left === 0 && view(r, me).mine.clues.length === o.length, "可以全部取得");
  expectErr(() => act(r, me, "accuse", { who: "A", why: "rivalry", what: "O1", where: "L" }), "不合法的動機");
  expectErr(() => act(r, me, "accuse", {}), "沒有填完的指控");
  act(r, me, "accuse", wrong(r));
  ok(r.status === "playing" && view(r, me).mine.wrong === 1 && !view(r, me).answer, "指控錯誤：繼續玩、不給解答");
  ok(!/羅盤|燭台|紙鎮|手杖/.test(JSON.stringify(view(r, me).last)), "指控錯誤的訊息不透露內容");
  const lk = view(r, me).mine.lock; ok(lk && !lk.clue && lk.until === clock + 60000, "線索都拿完了：指控錯誤後要等 1 分鐘");
  expectErr(() => act(r, me, "accuse", truth(r)), "不能連續指控（線索都拿完了）"); ok(view(r, me).mine.wrong === 1, "被擋下的指控不算次數");
  clock += 30000; expectErr(() => act(r, me, "accuse", truth(r)), "等不到 1 分鐘還是不能指控");
  clock += 30000; ok(view(r, me).mine.lock === null, "1 分鐘後解除");
  act(r, me, "accuse", truth(r));
  const grade = ms.file.targetCost < total ? "C" : "A"; // 目標費用剛好等於全部費用時，全部取得不算超支
  ok(r.status === "ended" && ms.done[me].grade === grade && view(r, me).final.big === "評級 " + grade, "全部取得又猜錯一次，評級 " + grade);
  ok(view(r, me).answer.steps.length > 0 && view(r, me).answer.all.length === o.length, "結案後看得到推理過程與全部線索");
  expectErr(() => act(r, me, "buy", { offer: "offer-01" }), "結束後不能再動作");
}
// 多人：各自調查、權限隔離、排名、看解答、離開
{
  const r = room(3, "normal"), [a, b, c] = r.players.map((p) => p.id), ms = r.ms, deck = ms.file.deck;
  act(r, a, "buy", { offer: "offer-02" });
  ok(view(r, b).mine.clues.length === 0 && view(r, b).prog[a].n === 1, "別人只看得到張數");
  const text = PME.renderClue(deck[1], PME.DEFAULT_PACK);
  ok(JSON.stringify(r.view(a)).includes(text) && !JSON.stringify(r.view(b)).includes(text), "線索內容只發給取得的人");
  for (const id of [a, b, c]) {
    const s = JSON.stringify(r.view(id)), own = new Set(view(r, id).mine.got);
    for (const bad of [ms.file.seed, '"truth"', '"culpritId"', '"predicate"', '"deck"', '"proof"', '"signatures"', '"file"']) ok(!s.includes(bad), "畫面資料沒有 " + bad.slice(0, 14));
    ms.file.offers.forEach((o, i) => { if (!own.has(o.offerId)) ok(!s.includes(PME.renderClue(deck[i], PME.DEFAULT_PACK)), "沒取得的線索不會發出去"); });
  }
  act(r, a, "accuse", truth(r));
  ok(r.status === "playing" && view(r, a).answer && !view(r, b).answer, "先破案的人看得到解答，其他人看不到");
  ok(view(r, b).prog[a].done === "S" && view(r, b).last.text.includes("破案"), "其他人知道他破案了");
  expectErr(() => act(r, b, "wrap"), "不是房主不能直接結算");
  act(r, b, "accuse", wrong(r)); ok(view(r, b).mine.lock && view(r, b).mine.lock.clue, "還拿得到線索：指控錯誤後要先取得新線索");
  expectErr(() => act(r, b, "accuse", truth(r)), "不能連續指控"); clock += 3600000; expectErr(() => act(r, b, "accuse", truth(r)), "還拿得到線索時，等再久也不行");
  ok(!view(r, a).mine.lock && !view(r, c).mine.lock, "只擋指控錯的人");
  act(r, b, "buy", { offer: "offer-01" }); ok(view(r, b).mine.lock === null, "取得新線索就解除"); act(r, b, "accuse", truth(r));
  r.leaveMid(c);
  ok(r.status === "playing", "離開的當下還沒有人動作，局還在");
  act(r, b === r.hostId ? b : a, "wrap");
  const f = view(r, a).final;
  ok(r.status === "ended" && f.winners.join() === "玩家0" && f.rank[0].score === "評級 S" && f.rank[1].score === "評級 A" && f.rank[2].score === "未破案", "排名：評級高的在前，沒破案的在最後");
}
{
  const r = room(2, "easy"), [a, b] = r.players.map((p) => p.id);
  r.leaveMid(b); act(r, a, "accuse", truth(r));
  ok(r.status === "ended", "其他人都離開時，查完就結束，不會卡住");
  const q = room(2, "easy"), [x, y] = q.players.map((p) => p.id);
  expectErr(() => act(q, x, "wrap"), "沒有人查完不能結算");
  act(q, x, "giveup"); act(q, y, "giveup");
  ok(q.status === "ended" && view(q, x).final.winners.length === 0 && view(q, x).win === false, "都看解答：沒有贏家");
  q.restart(q.players[0].id); q.start(q.players[0].id, []);
  ok(q.status === "playing" && Object.keys(q.ms.done).length === 0, "可以再玩一次");
}
// 房主交接：存成 JSON 再還原，案件和進度都一樣
{
  const r = room(2, "hard"), [a, b] = r.players.map((p) => p.id);
  act(r, a, "buy", { offer: "offer-01" }); act(r, b, "accuse", wrong(r));
  const s = JSON.parse(JSON.stringify(r.snapshot())), n = new Room("1234", opts); n.restore(s, []);
  ok(JSON.stringify(n.view(a).party) === JSON.stringify(r.view(a).party) && JSON.stringify(n.view(b).party) === JSON.stringify(r.view(b).party), "換房主後畫面不變");
  expectErr(() => act(n, b, "accuse", truth(n)), "換房主後，不能連續指控的限制還在"); act(n, b, "buy", { offer: "offer-02" }); act(n, b, "accuse", truth(n)); act(n, a, "accuse", truth(n));
  ok(n.status === "ended", "換房主後可以玩完");
  ok(JSON.stringify(s).length < 30000, "存檔大小合理：" + JSON.stringify(s).length);
}
// 共犯：指控多一項；線索標示提到的對象；限時到了就結算
{
  for (let i = 0; i < 12; i++) {
    const r = new Room("1234", opts); Object.assign(r.settings, { caseHelper: true, caseTalk: i % 2 === 1, caseScene: i % 4 > 1 ? "train" : "manor", caseLevel: ["easy", "normal", "hard"][i % 3] }); r.addPlayer("甲"); r.start(r.players[0].id, []);
    const me = r.players[0].id, P = r.view(me).party, t = r.ms.file.truth, T = { who: t.culpritId, why: t.motiveId, what: t.weaponId, where: t.crimeRoomId, helper: t.accompliceId };
    ok(P.helper && P.rules.join("").includes("共犯") && !JSON.stringify(r.view(me)).includes("accompliceId"), "共犯規則有寫、答案沒有洩漏");
    expectErr(() => r.act(me, "accuse", Object.assign({}, T, { helper: "" })), "沒填共犯不能指控");
    P.offers.forEach((o) => r.act(me, "buy", { offer: o.offerId })); const C = r.view(me).party.mine.clues, names = Object.fromEntries([["person", P.people], ["room", P.rooms], ["object", P.weapons]].flatMap(([k, l]) => l.map((x) => [k + ":" + x.id, x.n])).concat([["accomplice:any", "共犯"]]));
    ok(C.every((c) => c.cost > 0 && Object.keys(names).every((k) => c.text.includes(names[k]) === c.subjects.includes(k))), "每條線索標示的對象和文字一致");
    const w = Object.assign({}, T, { helper: t.accompliceId === "none" ? P.people.filter((p) => p.id !== t.culpritId && p.m.includes(t.motiveId))[0].id : "none" });
    r.act(me, "accuse", w); ok(r.view(me).party.mine.wrong === 1 && r.status === "playing", "只錯共犯也算指控失敗"); clock += 60000; r.act(me, "accuse", T); ok(r.status === "ended" && r.ms.final.big, "五項都對才破案");
  }
  let now = 1e6, job = null; const r = new Room("1234", { mode: "mystery", now: () => now, schedule: (ms, f) => (job = { at: now + ms, f }), cancel: () => { job = null; } }); r.settings.caseLimit = 10; r.addPlayer("甲"); r.addPlayer("乙"); r.start(r.players[0].id, []);
  ok(r.view(r.players[0].id).party.limit === 10 && job && job.at === 1e6 + 600000 && r.timerEndsAt === job.at, "限時 10 分鐘有開始倒數"); const t = r.ms.file.truth;
  r.act(r.players[1].id, "accuse", { who: t.culpritId, why: t.motiveId, what: t.weaponId, where: t.crimeRoomId }); ok(r.status === "playing" && job, "有人先破案，其他人繼續查到時間結束"); now = job.at; job.f(); ok(r.status === "ended" && r.ms.final.winners[0] === "乙" && r.ms.final.rank[1].score === "未破案", "時間到：沒破案的人算沒有破案");
  const z = room(2); ok(!z.timerEndsAt && z.view(z.players[0].id).party.limit === 0, "沒設限時就沒有倒數");
}
// 這個規則加上去之前開的局：存檔裡沒有 lock，照樣可以指控
{
  const r = room(1, "easy"), me = r.players[0].id; delete r.ms.lock;
  act(r, me, "accuse", wrong(r)); expectErr(() => act(r, me, "accuse", truth(r)), "舊局也不能連續指控"); act(r, me, "buy", { offer: "offer-01" }); act(r, me, "accuse", truth(r)); ok(r.status === "ended", "舊局可以玩完");
}
// 打包檔和原始碼是同一版
{
  const g = PME.generateCase({ packId: "mist-harbor", packVersion: "2.0.0", seed: "golden", difficulty: "hard", maxAttempts: 500 });
  const src = fs.readFileSync(path.join(__dirname, "../pme/engine/versions.ts"), "utf8");
  ok(g.ok && src.includes("ENGINE_VERSION = '" + PME.ENGINE_VERSION + "'"), "打包檔的引擎版本和原始碼相同");
  ok(!/\?\.|\?\?|structuredClone|hasOwn\(/.test(fs.readFileSync(path.join(__dirname, "../src/mystery/engine.js"), "utf8").replace(/hasOwnProperty/g, "")), "打包檔沒有舊版 Safari 不支援的寫法");
}
console.log("霧港宅邸：" + passed + " 項通過");
