// 用法：bun test/fengsheng.test.js
const { Room } = require("../src/engine.js");
const FSX = require("../src/fengsheng.js");
let timers = [], T = 1e6;
const opts = (mode) => ({ mode, now: () => T, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } });
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
function room(n, settings) {
  timers = [];
  const r = new Room("1234", opts("fengsheng"));
  Object.assign(r.settings, settings || {});
  for (let i = 0; i < n; i++) r.addPlayer("玩家" + i);
  r.start(r.players[0].id, []);
  return r;
}
const M = Room.modes.fengsheng;
const act = (r, id, a, d) => M.act(r, id, a, d || {});
let cid = 0;
const card = (f, c, m) => ({ id: "t" + (cid++), f, c, m: m || FSX.FS_FUNC[f].m });
function pickAll(r) { const ms = r.ms; ms.order.forEach((p) => { if (!ms.char[p]) act(r, p, "pickChar", { c: ms.opts[p][0] }); }); }
// 牌組
{
  const d = FSX.fsDeck();
  ok(d.length === 81 && d.filter((c) => c.c === "K").length === 31 && d.filter((c) => c.c === "R").length === 25, "牌組 81 張：假情報 31、紅 25、藍 25");
  ok(d.filter((c) => c.m === "mi").length === 32 && d.filter((c) => c.m === "zhi").length === 32 && d.filter((c) => c.m === "wen").length === 17, "密電 32、直達 32、文本 17");
  ok(Object.keys(FSX.FS_CHARS).length >= 14, "至少 14 個原創角色");
}
{
  const r = room(5), ms = r.ms;
  const ids = ms.order.map((p) => ms.id[p]).sort().join("");
  ok(ids === "BBGRR" && ms.order.every((p) => ms.hand[p].length === 3 && ms.opts[p].length === 2), "5 人：紅 2、藍 2、神秘人 1；每人 3 張牌、2 個角色可挑");
  ok(ms.order.filter((p) => ms.mission[p]).length === 1, "神秘人有祕密任務");
  pickAll(r);
  ok(ms.step === "play" && ms.hand[ms.turn].length === 5 + (ms.char[ms.turn] === "nightingale" ? 1 : 0), "挑好角色開始，第一位抽 2 張");
}
{
  // 密電往下傳、拒收、回到傳出的人一定要收
  const r = room(3), ms = r.ms;
  pickAll(r);
  ms.order.forEach((p) => { ms.char[p] = "shopkeeper"; ms.id[p] = "G"; ms.mission[p] = "hoard"; });
  const [a, b, c] = [ms.turn, M.next(ms, ms.turn, 1), M.next(ms, M.next(ms, ms.turn, 1), 1)];
  ms.hand[a] = [card("peek", "K", "mi")];
  act(r, a, "send", { card: ms.hand[a][0].id });
  ok(ms.step === "pass" && ms.flow.at === b, "密電傳到下家");
  ok(!M.view(r, b).flow.card && M.view(r, a).flow.card, "密電：收到的人看不到內容，傳的人看得到");
  act(r, b, "decline");
  ok(ms.flow.at === c, "不收就傳給下一位");
  act(r, c, "decline");
  ok(ms.flow.at === a && M.view(r, a).flow.forced, "回到傳出的人：一定要收");
  expectErr(() => act(r, a, "decline"), "回到自己面前不能拒收");
  act(r, a, "accept");
  ok(ms.intel[a].length === 1 && ms.turn === b, "收下後換下一位的回合");
}
{
  // 直達、鎖定、識破
  const r = room(3), ms = r.ms;
  pickAll(r);
  ms.order.forEach((p) => { ms.char[p] = "shopkeeper"; });
  const a = ms.turn, b = M.next(ms, a, 1), c = M.next(ms, b, 1);
  ms.hand[a] = [card("lock", "K"), card("burn", "K", "zhi")];
  ms.hand[b] = [card("deny", "R")];
  act(r, a, "lock", { card: ms.hand[a][0].id, target: c });
  ok(ms.step === "counter" && ms.pend.f === "lock", "打出鎖定，先等大家識破");
  act(r, b, "deny", { card: ms.hand[b][0].id });
  fire();
  ok(ms.step === "play" && !ms.lockT, "被識破，鎖定失效");
  ms.hand[a].push(card("lock", "R"));
  act(r, a, "lock", { card: ms.hand[a][1].id, target: c }); fire();
  ok(ms.lockT === c, "鎖定生效");
  act(r, a, "send", { card: ms.hand[a][0].id, target: c });
  ok(ms.flow.at === c && ms.flow.m === "zhi" && M.view(r, c).flow.forced, "直達給被鎖定的人：一定要收");
  expectErr(() => act(r, c, "decline"), "被鎖定不能拒收");
  act(r, c, "accept");
  ok(ms.intel[c].length === 1, "收到直達情報");
}
{
  // 截獲、調虎離山、退回、破譯
  const r = room(4), ms = r.ms;
  pickAll(r);
  ms.order.forEach((p) => { ms.char[p] = "shopkeeper"; });
  const a = ms.turn, b = M.next(ms, a, 1), c = M.next(ms, b, 1), d = M.next(ms, c, 1);
  ms.hand[a] = [card("probe", "R", "mi")];
  ms.hand[b] = [card("peek", "B"), card("back", "B")];
  ms.hand[c] = [card("skip", "K")];
  ms.hand[d] = [card("grab", "K")];
  act(r, a, "send", { card: ms.hand[a][0].id });
  act(r, b, "peek", { card: ms.hand[b][0].id }); fire();
  ok(M.view(r, b).flow.card && M.view(r, b).flow.card.c === "R", "破譯後看得到情報內容");
  act(r, b, "back", { card: ms.hand[b][0].id }); fire();
  ok(ms.flow.at === a && ms.flow.dir === -1, "退回：改往反方向，回到傳出的人");
  ok(M.forced(ms), "退回到傳出的人一定要收");
  // 換一輪測截獲
  act(r, a, "accept");
  const t = ms.turn;
  ms.hand[t] = [card("lock", "R", "wen")];
  act(r, t, "send", { card: ms.hand[t][0].id });
  const at = ms.flow.at, other = ms.order.find((p) => p !== t && p !== at && ms.hand[p].some((x) => x.f === "grab" || x.f === "skip"));
  if (other) {
    const g = ms.hand[other].find((x) => x.f === "grab" || x.f === "skip");
    if (g.f === "grab") { act(r, other, "grab", { card: g.id }); fire(); ok(ms.intel[other].some((x) => x.f === "lock"), "截獲：情報直接收到截獲的人面前"); }
    else { act(r, other, "skip", { card: g.id }); fire(); ok(ms.flow && ms.flow.at !== at, "調虎離山：正要決定的人被跳過"); }
  }
}
{
  // 試探：牌上寫著三個陣營各要做什麼，被試探的人照自己的身分做
  const r = room(3), ms = r.ms;
  pickAll(r);
  ms.order.forEach((p) => { ms.char[p] = "shopkeeper"; });
  const a = ms.turn, b = M.next(ms, a, 1);
  ms.id[b] = "R";
  ms.order.forEach((p) => { ms.mission[p] = "hoard"; }); // 改身分時不要剛好觸發神秘人的任務
  const pc = card("probe", "K"); pc.pe = "xdd"; // 紅棄、藍摸、神秘摸
  ms.hand[a] = [pc]; ms.hand[b] = [card("burn", "R"), card("burn", "B")];
  act(r, a, "probe", { card: pc.id, target: b }); fire();
  ok(ms.hand[b].length === 1 && ms.secret[a][0].pe === "xdd" && ms.secret[a][0].res === "discard", "紅方照牌上寫的棄 1 張");
  ok(M.view(r, b).probeShow.pe === null && M.view(r, a).probeShow.pe === "xdd", "只有出牌的人知道牌上寫什麼");
  ok(r.log.some((x) => /被試探，棄了 1 張牌/.test(x.text)), "大家看得到他摸還是棄");
  // 神秘人不會每次都摸牌
  ms.id[b] = "G";
  const pg = card("probe", "K"); pg.pe = "ddx";
  ms.hand[a].push(pg);
  const nb = ms.hand[b].length;
  act(r, a, "probe", { card: pg.id, target: b }); fire();
  ok(ms.hand[b].length === nb - 1, "神秘人遇到「神秘人棄 1」的試探就要棄牌");
  ok(["R", "B", "G"].every((id, i) => FSX.FS_PROBE.filter((x) => x[i] === "d").length === FSX.FS_PROBE.length / 2), "每個陣營在試探牌上都是一半摸、一半棄");
  // 管家：要棄牌時改成摸牌
  ms.id[b] = "R"; ms.char[b] = "butler";
  const pc2 = card("probe", "K"); pc2.pe = "xdd";
  ms.hand[a].push(pc2);
  const nb2 = ms.hand[b].length;
  act(r, a, "probe", { card: pc2.id, target: b }); fire();
  ok(ms.hand[b].length === nb2 + 1 && ms.uses[b].butler === 1, "管家守口：要棄牌時改成摸 1 張");
}
{
  // 三張假情報死亡、醫生急救、勝利
  const r = room(3), ms = r.ms;
  pickAll(r);
  const a = ms.turn, b = M.next(ms, a, 1), c = M.next(ms, b, 1);
  ms.order.forEach((p) => { ms.char[p] = "shopkeeper"; });
  ms.id[a] = "R"; ms.id[b] = "B"; ms.id[c] = "G"; ms.mission[c] = "hoard";
  ms.intel[b] = [card("lock", "K"), card("lock", "K")];
  ms.hand[a] = [card("burn", "K", "zhi")];
  act(r, a, "send", { card: ms.hand[a][0].id, target: b });
  act(r, b, "accept");
  ok(!ms.alive[b] && ms.intel[b].length === 0, "第三張假情報：死亡");
  // 醫生
  const r2 = room(3), m2 = r2.ms;
  pickAll(r2);
  const x = m2.turn, y = M.next(m2, x, 1), z = M.next(m2, y, 1);
  m2.order.forEach((p) => { m2.char[p] = "shopkeeper"; });
  m2.char[z] = "doctor"; m2.id[x] = "R"; m2.id[y] = "B"; m2.id[z] = "G"; m2.mission[z] = "hoard";
  m2.intel[y] = [card("lock", "K"), card("lock", "K")];
  m2.hand[x] = [card("burn", "K", "zhi")];
  act(r2, x, "send", { card: m2.hand[x][0].id, target: y });
  act(r2, y, "accept");
  if (z.startsWith("bot")) fire(); else { ok(m2.step === "rescue", "醫生可以選擇急救"); act(r2, z, "rescue", { yes: 1 }); }
  ok(m2.alive[y] && M.count(m2, y, "K") === 2, "醫生急救：燒掉假情報，不會死");
  // 紅方勝利
  const r3 = room(3), m3 = r3.ms;
  pickAll(r3);
  const p = m3.turn, q = M.next(m3, p, 1);
  m3.order.forEach((u) => { m3.char[u] = "shopkeeper"; });
  m3.id[p] = "B"; m3.id[q] = "R";
  m3.order.forEach((u) => { if (u !== p && u !== q) { m3.id[u] = "G"; m3.mission[u] = "hoard"; } });
  m3.intel[q] = [card("lock", "R"), card("lock", "R")];
  m3.hand[p] = [card("lock", "R", "zhi")];
  act(r3, p, "send", { card: m3.hand[p][0].id, target: q });
  act(r3, q, "accept");
  ok(r3.status === "ended" && m3.winners.indexOf(q) >= 0, "收齊 3 張紅色情報：潛伏戰線獲勝");
}
{
  // 角色技能：黑貓夜襲、郵差快遞、車夫繞路、真偽莫辨
  const r = room(4), ms = r.ms;
  pickAll(r);
  ms.order.forEach((p) => { ms.char[p] = "shopkeeper"; });
  const a = ms.turn, b = M.next(ms, a, 1), c = M.next(ms, b, 1), d = M.next(ms, c, 1);
  ms.char[a] = "postman"; ms.char[d] = "blackcat";
  ms.hand[a] = [card("peek", "R", "mi")];
  ms.hand[d] = [card("deny", "K", "zhi")];
  act(r, a, "send", { card: ms.hand[a][0].id, zhi: 1, target: c });
  ok(ms.flow.m === "zhi" && ms.flow.at === c, "郵差：密電改成直達");
  act(r, d, "grab", { card: ms.hand[d][0].id }); fire();
  ok(ms.intel[d].length === 1, "黑貓：黑色手牌當截獲");
  const t = ms.turn;
  ms.char[t] = "driver";
  ms.hand[t] = [card("lock", "B", "mi"), card("rumor", "R")];
  act(r, t, "rumor", { card: ms.hand[t][1].id }); fire();
  ok(ms.step === "rumor" && ms.rumor.cards.length === M.living(ms).length, "真偽莫辨：翻開存活人數張牌");
  for (let k = 0; k < 10 && ms.step === "rumor"; k++) { const w = ms.rumor.order[ms.rumor.k]; act(r, w, "rumorPick", { card: ms.rumor.cards[0].id }); }
  ok(ms.step === "play" || r.status === "ended", "大家挑完回到出牌");
  if (ms.step === "play") {
    act(r, t, "send", { card: ms.hand[t][0].id, dir: -1 });
    ok(ms.flow.at === M.next(ms, t, -1), "車夫：往上家方向傳");
  }
}
{
  // 加電腦：整局能跑完
  for (let g = 0; g < 5; g++) {
    const r = room(1, { bots: 4 }), ms = r.ms, me = r.players[0].id;
    ok(ms.order.length === 5, "1 人 + 4 電腦");
    for (let i = 0; i < 4000 && r.status === "playing"; i++) {
      if (ms.step === "pick" && !ms.char[me]) act(r, me, "pickChar", { c: ms.opts[me][0] });
      else fire();
    }
    ok(r.status === "ended", "電腦和真人能把整局玩完（第 " + ms.turnNo + " 回合結束）：" + ms.final.small);
  }
}
{
  // 中途離開的人：輪到他時由電腦代打
  const r = room(3), ms = r.ms, gonePid = r.players[1].id;
  for (const p of ms.order) if (!ms.char[p]) M.act(r, p, "pickChar", { c: ms.opts[p][0] });
  r.leaveMid(gonePid);
  M.startTurn(r, gonePid);
  ok(r.timerKind === "p_play_bot", "離開的人輪到時，用電腦的短倒數");
  fire();
  ok(ms.turn !== gonePid || ms.step !== "play", "電腦幫離開的人出完牌");
}
{
  // 電腦：截獲自己顏色的情報
  const r = room(1, { bots: 2 }), ms = r.ms; pickAll(r);
  const h = r.players[0].id, [b1, b2] = ms.order.filter((p) => p !== h);
  ms.order = [h, b2, b1]; ms.id[h] = "B"; ms.id[b2] = "B"; ms.id[b1] = "R";
  ms.char[b1] = "nightingale"; ms.char[b2] = "nightingale";
  M.startTurn(r, h);
  const red = card("lock", "R", "wen"), g = card("grab", "B");
  ms.hand[h] = [red]; ms.hand[b1] = [g]; ms.hand[b2] = [];
  act(r, h, "send", { card: red.id });
  ok(ms.flow.at === b2, "文本傳到下家");
  M.botsInterrupt(r);
  ok(ms.step === "counter" && ms.pend.f === "grab" && ms.pend.by === b1, "電腦看到自己顏色的情報，打出截獲");
  fire();
  ok(ms.intel[b1].some((c) => c.id === red.id), "截獲成功，情報到電腦面前");
}
{
  // 電腦：別人快湊齊另一個顏色時，用調虎離山擋下
  const r = room(1, { bots: 2 }), ms = r.ms; pickAll(r);
  const h = r.players[0].id, [b1, b2] = ms.order.filter((p) => p !== h);
  ms.order = [h, b2, b1]; ms.id[h] = "R"; ms.id[b2] = "R"; ms.id[b1] = "B";
  ms.char[b1] = "nightingale"; ms.char[b2] = "nightingale";
  ms.intel[b2] = [card("lock", "R"), card("lock", "R")];
  M.startTurn(r, h);
  const red = card("burn", "R", "wen"), sk = card("skip", "K");
  ms.hand[h] = [red]; ms.hand[b1] = [sk]; ms.hand[b2] = [];
  act(r, h, "send", { card: red.id });
  M.botsInterrupt(r);
  ok(ms.step === "counter" && ms.pend.f === "skip" && ms.pend.by === b1, "電腦用調虎離山，不讓別人湊齊 3 張");
  fire();
  ok(ms.intel[b2].length === 2 && (!ms.flow || ms.flow.at !== b2), "被調虎離山的人沒收到情報");
}
{
  // 情報到了面前，稍後會讓電腦看要不要出手（不會打斷流程）
  const r = room(2, { bots: 2 }), ms = r.ms; pickAll(r);
  let rounds = 0;
  while (r.status === "playing" && rounds < 3000) { fire(); rounds++; if (ms.step === "pass" && !M.forced(ms) && !String(ms.flow.at).startsWith("bot")) act(r, ms.flow.at, "decline"); else if (ms.step === "pass" && !String(ms.flow.at).startsWith("bot")) act(r, ms.flow.at, "accept"); else if (ms.step === "play" && !String(ms.turn).startsWith("bot")) { const H = ms.hand[ms.turn]; if (!H.length) { fire(); continue; } const others = ms.order.filter((p) => p !== ms.turn && ms.alive[p]); act(r, ms.turn, "send", { card: H[0].id, target: others[0] }); } else if (ms.step === "rumor" && !String(ms.rumor.order[ms.rumor.k]).startsWith("bot")) act(r, ms.rumor.order[ms.rumor.k], "rumorPick", { card: ms.rumor.cards[0].id }); else if (ms.step === "rescue" && !String(ms.rescue.doc).startsWith("bot")) act(r, ms.rescue.doc, "rescue", { yes: 1 }); }
  ok(r.status === "ended", "加了截獲、調虎離山的電腦，整局還是能玩完（" + rounds + " 步）");
}
{
  // 4 個位子：預設 1 紅 1 藍 2 神秘人；房主可改 2 紅對 2 藍
  const r0 = room(1, { bots: 3 }), m0 = r0.ms;
  ok(m0.order.map((p) => m0.id[p]).sort().join("") === "BGGR", "4 人預設：紅 1、藍 1、神秘人 2");
  const r = room(1, { bots: 3, fsSplit: "teams" }), ms = r.ms, me = r.players[0].id;
  ok(ms.order.map((p) => ms.id[p]).sort().join("") === "BBRR" && !Object.keys(ms.mission).length, "2 紅對 2 藍：沒有神秘人、沒有祕密任務");
  const probes = ms.deck.concat(...ms.order.map((p) => ms.hand[p])).filter((c) => c.f === "probe");
  ok(probes.length && probes.every((c) => c.pe.charAt(0) !== c.pe.charAt(1)), "2 紅對 2 藍的試探牌：紅藍一定一摸一棄");
  const v = M.view(r, me);
  ok(v.teams && v.split.join(",") === "2,2,0", "畫面拿得到陣營分配");
  const r5 = room(1, { bots: 4, fsSplit: "teams" });
  ok(r5.ms.order.map((p) => r5.ms.id[p]).sort().join("") === "BBGRR", "5 人不受 2 紅對 2 藍設定影響");
  // 對方兩人都陣亡：活著的這隊獲勝
  pickAll(r);
  const reds = ms.order.filter((p) => ms.id[p] === "R"), blues = ms.order.filter((p) => ms.id[p] === "B");
  ms.alive[blues[0]] = false; ok(!M.checkEnd(r), "藍方還有一人活著，遊戲繼續");
  ms.alive[blues[1]] = false; ok(M.checkEnd(r) && r.status === "ended" && ms.winners.join() === reds.join(), "藍方全部陣亡，紅方獲勝");
}
{
  // 2 紅對 2 藍：電腦整局能玩完
  let ends = 0;
  for (let g = 0; g < 20; g++) {
    const r = room(1, { bots: 3, fsSplit: "teams" }), ms = r.ms; let k = 0;
    while (r.status === "playing" && k < 4000) { fire(); k++; }
    if (r.status === "ended") ends++;
  }
  ok(ends === 20, "2 紅對 2 藍：20 局電腦對打都能結束（" + ends + "）");
}
console.log("全部通過：" + passed + " 項檢查");
