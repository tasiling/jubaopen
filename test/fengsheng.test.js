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
// 真人決定收不收之後，會等其他人確認要不要插手：一般的測試直接當作大家都確認完了
const act0 = (r, id, a, d) => M.act(r, id, a, d || {});
const act = (r, id, a, d) => { const x = act0(r, id, a, d), F = r.ms.flow; if ((a === "accept" || a === "decline") && F && F.hold) { F.botDone = F.hops; M.holdEnd(r); } return x; };
let cid = 0;
const card = (f, c, m) => ({ id: "t" + (cid++), f, c, m: m || FSX.FS_FUNC[f].m });
function pickAll(r) { const ms = r.ms; ms.order.forEach((p) => { if (!ms.char[p]) act(r, p, "pickChar", { c: ms.opts[p][0] }); }); }
// 牌組
{
  const d = FSX.fsDeck();
  const N = (c) => d.filter((x) => x.c === c).length, dual = N("RB") + N("RK") + N("BK");
  ok(N("R") === N("B") && N("RK") === N("BK") && N("RB") > 0 && N("RK") > 0, "紅藍兩方的牌數一樣多，三種雙色牌都有");
  ok(d.length === N("R") + N("B") + N("K") + dual && dual / d.length > 0.1 && dual / d.length < 0.2, "雙色牌佔一到兩成（" + dual + "/" + d.length + "）");
  ok(d.filter((c) => c.c.includes("K")).length / d.length > 0.35 && d.filter((c) => c.c.includes("K")).length / d.length < 0.45, "含假情報的牌大約四成");
  ok(["aid", "file", "swap"].every((f) => d.some((c) => c.f === f)), "牌組裡有增援、機密文件、掉包");
  ok(Object.keys(FSX.FS_CHARS).length >= 14, "至少 14 個原創角色");
}
{
  const r = room(5), ms = r.ms;
  const ids = ms.order.map((p) => ms.id[p]).sort().join("");
  ok(ids === "BBGRR" && ms.order.every((p) => ms.hand[p].length === 3 && ms.opts[p].length === 2), "5 人：紅 2、藍 2、神秘人 1；每人 3 張牌、2 個角色可挑");
  ok(Object.keys(FSX.FS_CHARS).every((c) => FSX.FS_MISSIONS[c]) && Object.keys(FSX.FS_MISSIONS).length === Object.keys(FSX.FS_CHARS).length, "每個角色都有自己的任務");
  pickAll(r);
  ok(ms.order.filter((p) => M.view(r, p).me.missionInfo).length === 1 && ms.order.every((p) => !M.view(r, p).me.missionInfo || M.view(r, p).me.missionInfo.n === FSX.FS_MISSIONS[ms.char[p]].n), "神秘人的任務跟著自己的角色走，只有他看得到進度");
  ok(ms.step === "play" && ms.hand[ms.turn].length === 5 + (ms.char[ms.turn] === "nightingale" ? 1 : 0), "挑好角色開始，第一位抽 2 張");
}
{
  // 角色輪流出現：同一個房間連玩，每個角色都被拿出來挑過，才會再輪一圈
  const r = room(3), seen = [];
  r.settings.fsBag = []; for (let i = 0; i < 3; i++) seen.push(...M.dealChars(r, 6));
  ok(new Set(seen).size === 18, "連發三場 3 人局（18 個位置），18 個角色剛好都出現一次");
  const two = M.dealChars(r, 14).concat(M.dealChars(r, 14)); ok(new Set(two.slice(0, 14)).size === 14 && new Set(two.slice(14)).size === 14 && new Set(two).size === 18, "7 人局：同一場不重複，連兩場每個角色都會出現");
  r.ms.opts.x = ["butler", "postman"]; r.settings.fsPlayed = { butler: 4, postman: 1 }; ok(M.botPick(r, "x") === "postman", "電腦挑這個房間比較少人玩的角色");
  r.settings.fsPlayed = { butler: 2, postman: 2 }; const got = new Set(); for (let i = 0; i < 60; i++) got.add(M.botPick(r, "x")); ok(got.size === 2, "一樣多時隨便挑");
  const q = room(1, { bots: 4 }), h = q.players[0].id; let dup = 0;
  for (let g = 0; g < 36; g++) {
    if (g) { q.status = "lobby"; q.start(h, []); }
    const qs = q.ms, all = qs.order.flatMap((p) => qs.opts[p]); if (new Set(all).size !== all.length) dup++;
    act(q, h, "ready"); act(q, h, "pickChar", { c: qs.opts[h][0] }); for (let i = 0; i < 6 && qs.step === "pick"; i++) { T += 10000; fire(); }
  }
  const v = Object.values(q.settings.fsPlayed); ok(dup === 0 && v.length === 18 && Math.max(...v) - Math.min(...v) <= 3, "連玩 36 場：每個角色被玩的次數差不多（" + Math.min(...v) + "～" + Math.max(...v) + " 次）");
}
{
  // 等待區：真人都按「準備好了」才開始挑角色
  const r = room(3), ms = r.ms, [a, b, c] = ms.order;
  ok(ms.step === "pick" && ms.go === false && r.timerKind === "p_ready", "開局先停在等待區，有倒數");
  ok(M.view(r, a).ready.length === 0, "一開始沒有人準備好");
  act(r, a, "ready"); act(r, a, "ready"); act(r, b, "ready");
  ok(ms.go === false && M.view(r, c).ready.join() === [a, b].join(), "還差一個人：繼續等，看得到誰好了");
  act(r, c, "ready");
  ok(ms.go === true && M.view(r, a).ready === null && r.timerKind === "p_pick" && ms.step === "pick", "全部準備好：開始挑角色，重新倒數");
  act(r, a, "ready"); ok(r.timerKind === "p_pick", "開始後再按準備不會有影響");
  pickAll(r); ok(ms.step === "play", "挑完就開始第一回合"); act(r, a, "ready"); ok(ms.step === "play", "遊戲中按準備不會有影響");
}
{
  // 等待區時間到、有人離開
  const r = room(3), ms = r.ms; act(r, ms.order[0], "ready");
  M.timer(r, "p_ready"); ok(ms.go === true && r.timerKind === "p_pick", "有人一直沒按：時間到自動開始");
  const q = room(3), qs = q.ms, [a, b, c] = qs.order; act(q, a, "ready"); act(q, b, "ready");
  q.leaveMid(c); ok(qs.go === true, "最後一個還沒準備的人離開，不用再等他");
  act(q, a, "pickChar", { c: qs.opts[a][0] }); act(q, b, "pickChar", { c: qs.opts[b][0] }); for (let i = 0; i < 6 && qs.step === "pick"; i++) { T += 9000; fire(); }
  ok(qs.step !== "pick" && qs.char[c] && q.timerKind !== "p_pick", "離開的人由電腦代挑角色，其他人不用等");
  const w = room(3), ws = w.ms; ws.order.forEach((p) => act(w, p, "ready")); w.leaveMid(ws.order[2]); act(w, ws.order[0], "pickChar", { c: ws.opts[ws.order[0]][1] }); act(w, ws.order[1], "pickChar", { c: ws.opts[ws.order[1]][0] });
  for (let i = 0; i < 6 && ws.step === "pick"; i++) { T += 9000; fire(); } ok(ws.step !== "pick" && ws.char[ws.order[0]] === ws.opts[ws.order[0]][1], "挑角色時離開也一樣，其他人挑的不受影響");
}
{
  // 有電腦：電腦不用準備，等真人都好了才開始挑
  const r = room(2, { bots: 2 }), ms = r.ms, real = r.players.map((p) => p.id), bots = ms.order.filter((p) => real.indexOf(p) < 0);
  ok(bots.length === 2 && M.view(r, real[0]).ready.length === 2 && bots.every((p) => !ms.char[p]), "電腦一開始就算準備好，但還沒挑角色");
  act(r, real[0], "ready"); ok(ms.go === false, "還有真人沒按就不開始"); act(r, real[1], "ready"); ok(ms.go === true, "真人都按了就開始");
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
  ok(r.log.some((x) => /被試探，棄置 1 張牌/.test(x.text)), "大家看得到他摸還是棄");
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
  ok(ms.hand[b].length === nb2 + 1 && ms.secret[a][ms.secret[a].length - 1].b === 1, "管家守口：被試探一律摸 1 張");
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
  m2.char[z] = "doctor"; m2.nerve[z] = 3; m2.id[x] = "R"; m2.id[y] = "B"; m2.id[z] = "G"; m2.mission[z] = "hoard";
  m2.intel[y] = [card("lock", "K"), card("lock", "K")];
  m2.hand[x] = [card("burn", "K", "zhi")];
  act(r2, x, "send", { card: m2.hand[x][0].id, target: y });
  act(r2, y, "accept");
  if (z.startsWith("bot")) fire(); else { ok(m2.step === "rescue", "醫生可以選擇急救"); act(r2, z, "rescue", { yes: 1 }); }
  ok(m2.alive[y] && M.count(m2, y, "K") === 2 && m2.nerve[z] <= 1, "醫生急救：花 3 點膽量，燒掉假情報，不會死");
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
  // 角色技能：黑貓夜襲、郵差快遞、飛車手繞路、真偽莫辨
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
    ok(ms.flow.at === M.next(ms, t, -1), "飛車手：往上家方向傳");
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
  for (let i = 0; i < 12 && ms.turn === gonePid && ms.step === "play"; i++) fire(); // 可能先用絕招或技能
  ok(ms.turn !== gonePid || ms.step !== "play", "電腦幫離開的人出完牌");
}
{
  // 電腦：差一張就贏，情報又不會傳到自己面前時，打出截獲
  const r = room(1, { bots: 3, fsBotLv: "hard" }), ms = r.ms; pickAll(r);
  const h = r.players[0].id, [b1, b2, b3] = ms.order.filter((p) => p !== h);
  ms.order = [h, b1, b2, b3]; ms.order.forEach((p) => { ms.char[p] = "nightingale"; ms.id[p] = "G"; ms.mission[p] = "hoard"; }); ms.id[b1] = "R"; ms.mission[b1] = null;
  M.startTurn(r, h);
  const red = card("lock", "R", "wen"), g = card("grab", "B");
  ms.order.forEach((p) => { ms.hand[p] = []; }); ms.hand[h] = [red]; ms.hand[b1] = [g]; ms.intel[b1] = [card("lock", "R"), card("lock", "R")];
  act(r, h, "send", { card: red.id }); ms.flow.at = b2;
  M.botsInterrupt(r);
  ok(ms.step === "counter" && ms.pend.f === "grab" && ms.pend.by === b1, "電腦差一張就贏：打出截獲");
  for (let i = 0; i < 3 && r.status === "playing"; i++) fire();
  ok(r.status === "ended" && ms.winners.includes(b1), "截獲成功，收齊 3 張獲勝");
}
{
  // 電腦：別人快湊齊另一個顏色時，用調虎離山擋下
  const r = room(1, { bots: 2, fsBotLv: "hard" }), ms = r.ms; pickAll(r);
  const h = r.players[0].id, [b1, b2] = ms.order.filter((p) => p !== h);
  ms.order = [h, b2, b1]; ms.id[h] = "G"; ms.mission[h] = "hoard"; ms.id[b2] = "R"; ms.id[b1] = "B"; ms.mission[b1] = ms.mission[b2] = null;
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
// ═════ 膽量和絕招 ═════
const cnt = (ms) => ms.deck.length + ms.dis.length + ms.order.reduce((t, p) => t + ms.hand[p].length + ms.intel[p].length, 0) + (ms.flow ? 1 : 0) + (ms.rumor ? ms.rumor.cards.length : 0);
// 準備一局：第一位是 ch，大家都是黑市商人、沒有人會剛好獲勝
function setup(n, ch, nerve, o) {
  const r = room(n), ms = r.ms; pickAll(r);
  const L = [ms.turn]; while (L.length < n) L.push(M.next(ms, L[L.length - 1], 1));
  ms.order.forEach((p) => { ms.char[p] = "postman"; ms.id[p] = "G"; ms.mission[p] = "hoard"; ms.nerve[p] = 0; ms.intel[p] = []; ms.hand[p] = [card("peek", "R"), card("peek", "B")]; });
  const me = L[(o && o.at) || 0]; ms.char[me] = ch; ms.nerve[me] = nerve;
  return { r, ms, L, me };
}
{
  const { r, ms, L } = setup(3, "student", 1);
  M.startTurn(r, L[1]);
  ok(ms.nerve[L[1]] === 1, "輪到自己：膽量 +1");
  ms.hand[L[1]] = [card("burn", "K")];
  act(r, L[1], "send", { card: ms.hand[L[1]][0].id, target: L[2] }); act(r, L[2], "accept");
  ok(ms.nerve[L[2]] === 2, "收到假情報 +1，接著輪到自己再 +1");
  ms.nerve[L[0]] = 9; M.addNerve(ms, L[0], 1);
  ok(ms.nerve[L[0]] === FSX.FS_NERVE.max, "膽量有上限");
}
{
  const { r, ms, L, me } = setup(4, "student", 1);
  expectErr(() => act(r, me, "ult"), "膽量不夠不能用絕招");
  ms.nerve[me] = 4; act(r, me, "ult");
  ok(ms.nerve[me] === 2 && L.slice(1).every((p) => ms.hand[p].length === 1) && ms.hand[me].length === 3, "學生遊行：其他人各棄 1 張，自己摸 1 張");
  expectErr(() => act(r, me, "ult"), "一回合只能用一次絕招");
  expectErr(() => act(r, L[1], "ult"), "還沒輪到的人不能用出牌階段的絕招");
}
{
  const { r, ms, L, me } = setup(3, "gardener", 3);
  ms.intel[L[1]] = [card("lock", "R"), card("lock", "K")];
  expectErr(() => act(r, me, "ult", { intel: ms.intel[L[1]][1].id }), "連根拔起不能燒假情報");
  act(r, me, "ult", { intel: ms.intel[L[1]][0].id });
  ok(ms.intel[L[1]].length === 1 && ms.intel[L[1]][0].c === "K", "花匠連根拔起：燒掉紅色情報");
}
{
  const { r, ms, L, me } = setup(3, "blackcat", 3);
  ms.id[me] = "R"; ms.intel[me] = [card("lock", "R"), card("lock", "R")];
  ms.intel[L[1]] = [card("lock", "R"), card("lock", "B"), card("lock", "K")];
  const I = M.ultInfo(ms, me);
  ok(I.ok && I.intel.length === 1 && I.intel[0].c === "B", "黑貓順手牽羊：不能拿會湊滿 3 張的顏色");
  expectErr(() => act(r, me, "ult", { intel: ms.intel[L[1]][0].id }), "不能靠技能湊滿 3 張獲勝");
  act(r, me, "ult", { intel: ms.intel[L[1]][1].id });
  ok(ms.intel[me].length === 3 && r.status === "playing", "拿到藍色情報，還沒結束");
  const t2 = setup(3, "blackcat", 4); t2.ms.intel[t2.L[1]] = [card("lock", "B")]; t2.ms.intel[t2.me] = [card("lock", "R")];
  ok(!M.ultInfo(t2.ms, t2.me).ok, "只能從情報比自己多的人面前拿");
}
{
  for (const ch of ["tailor", "chief"]) {
    const { r, ms, L, me } = setup(3, ch, 3);
    ms.intel[me] = [card("lock", "K")]; ms.intel[L[1]] = [card("lock", "K"), card("lock", "K")];
    ms.hand[me] = [card("grab", "K"), card("peek", "R")];
    const d = (t) => ch === "chief" ? { card: ms.hand[me][0].id, target: t } : { target: t };
    expectErr(() => act(r, me, "ult", d(L[1])), FSX.FS_CHARS[ch].n + "：不能讓人直接湊滿第三張假情報");
    if (ch === "chief") expectErr(() => act(r, me, "ult", { card: ms.hand[me][1].id, target: L[2] }), "栽贓只能用黑色手牌");
    act(r, me, "ult", d(L[2]));
    ok(M.count(ms, L[2], "K") === 1 && ms.nerve[L[2]] === 1 && ms.alive[L[1]], FSX.FS_CHARS[ch].n + "：假情報放到別人面前，對方得到 1 點膽量");
    ok(ch === "chief" ? ms.hand[me].length === 2 : ms.intel[me].length === 0, FSX.FS_CHARS[ch].n + "：自己的牌數正確");
  }
}
{
  const { r, ms, me } = setup(3, "actress", 3);
  ms.intel[me] = [card("lock", "K"), card("lock", "R")];
  act(r, me, "ult"); ok(ms.intel[me].length === 1 && ms.intel[me][0].c === "R", "女伶卸妝：燒掉自己的假情報");
  const n = ms.hand[me].length; M.gain(r, me, card("burn", "K")); ok(ms.hand[me].length === n + 1, "女伶入戲：收到假情報摸 1 張");
}
{
  const { r, ms, L, me } = setup(3, "priest", 2);
  ms.id[L[1]] = "B";
  act(r, me, "ult", { target: L[1] });
  ok(M.view(r, me).me.secret[0].know === "B" && !JSON.stringify(M.view(r, L[2])).includes('"know"'), "神父懺悔：只有自己知道結果");
  ok(M.view(r, L[2]).players[L[1]].id === null, "別人還是看不到他的身分");
  ms.hand[L[2]] = [card("peek", "R")];
  expectErr(() => act(r, me, "priest", { target: L[2] }), "告解：手牌沒有比自己多的人不能選");
  ok(ms.hand[me].length === 3, "懺悔後摸 1 張"); ms.hand[L[1]].push(card("burn", "R"), card("burn", "B")); act(r, me, "priest", { target: L[1] }); ok(ms.hand[me].length === 4 && ms.hand[L[1]].length === 3, "告解：拿走 1 張");
}
{
  const { r, ms, L, me } = setup(3, "reporter", 4);
  ms.id[L[1]] = "B";
  const n = ms.hand[me].length;
  act(r, me, "ult", { target: L[1], fac: "B" });
  ok(ms.open[L[1]] && M.view(r, L[2]).players[L[1]].id === "B" && ms.hand[L[1]].length === 0 && ms.hand[me].length === n + 2, "記者頭條猜中：身分公開、棄 2 張，自己摸 2 張");
  ms.used[me].ult = null;
  ok(M.ultInfo(ms, me).targets.length === 1, "已經公開的人不能再猜");
  act(r, me, "ult", { target: L[2], fac: "R" });
  ok(!ms.open[L[2]] && ms.hand[me].length === n + 1, "猜錯：自己棄 1 張，對方身分不公開");
}
{
  const { r, ms, L, me } = setup(3, "shopkeeper", 3);
  const want = card("burn", "K"); ms.hand[L[1]] = [card("peek", "R"), want];
  act(r, me, "ult", { target: L[1] });
  ok(ms.step === "look" && M.view(r, me).look.hand.length === 2 && !M.view(r, L[2]).look.hand, "黑市商人盤點：只有自己看得到對方手牌");
  expectErr(() => act(r, me, "send", { card: ms.hand[me][0].id }), "挑完之前不能傳情報");
  act(r, me, "lookTake", { card: want.id });
  ok(ms.step === "play" && ms.hand[me].some((x) => x.id === want.id) && ms.hand[L[1]].length === 1, "挑一張拿走，回到出牌階段");
  ms.used[me].ult = null; ms.nerve[me] = 3; act(r, me, "ult", { target: L[1] }); fire(); ok(ms.step === "play" && ms.hand[L[1]].length === 0, "時間到自動拿一張，不會卡住");
}
{
  const { r, ms, L, me } = setup(4, "driver", 2);
  act(r, me, "ult", { target: L[1] });
  expectErr(() => act(r, me, "lock", { card: (ms.hand[me].push(card("lock", "R")), ms.hand[me][ms.hand[me].length - 1].id), target: L[1] }), "不能鎖定被拒載的人");
  const z = card("burn", "R"); ms.hand[me].push(z); expectErr(() => act(r, me, "send", { card: z.id, target: L[1] }), "直達不能傳給被拒載的人");
  act(r, me, "send", { card: ms.hand[me][0].id });
  ok(ms.flow.at === L[2], "飛車手拒載：情報跳過那個人");
  ms.hand[L[1]].push(card("grab", "K")); expectErr(() => act(r, L[1], "grab", { card: ms.hand[L[1]][2].id }), "被拒載的人不能截獲");
  act(r, L[2], "decline"); act(r, L[3], "decline"); ok(ms.flow.at === me, "繞完回到自己");
}
{
  const { r, ms, L, me } = setup(4, "postman", 1);
  act(r, me, "ult"); act(r, me, "send", { card: ms.hand[me][0].id });
  ok(ms.flow.seal, "郵差掛號信");
  ms.hand[L[1]] = [card("back", "R")]; ms.hand[L[2]] = [card("grab", "K"), card("skip", "K")];
  expectErr(() => act(r, L[1], "back", { card: ms.hand[L[1]][0].id }), "掛號信不能退回");
  expectErr(() => act(r, L[2], "grab", { card: ms.hand[L[2]][0].id }), "掛號信不能截獲");
  expectErr(() => act(r, L[2], "skip", { card: ms.hand[L[2]][1].id }), "掛號信不能調虎離山");
  ms.char[L[1]] = "butler"; ms.nerve[L[1]] = 4; expectErr(() => act(r, L[1], "ult"), "掛號信不能送客");
}
{
  const { r, ms, L, me } = setup(3, "nightingale", 2);
  act(r, me, "ult");
  act(r, me, "send", { card: ms.hand[me][0].id }); act(r, L[1], "accept");
  ok(ms.turn === me && ms.step === "play", "夜鶯安可：第一份收下後，再傳一份");
  act(r, me, "send", { card: ms.hand[me][0].id }); act(r, L[1], "accept");
  ok(ms.turn === L[1], "第二份傳完才換人");
}
{
  // 情報傳遞中的絕招
  const a = setup(4, "captain", 2, { at: 3 }); let { r, ms, L, me } = a;
  act(r, L[0], "send", { card: ms.hand[L[0]][0].id });
  expectErr(() => act(r, me, "ult", { target: L[0] }), "改航不能移給傳出的人");
  act(r, me, "ult", { target: me }); ok(ms.flow.at === me, "船長改航：移到自己面前"); act(r, me, "accept"); ok(ms.intel[me].length === 1, "自己收下");
}
{
  const { r, ms, L, me } = setup(4, "butler", 1, { at: 1 });
  ms.lockT = me; const z = card("burn", "K"); ms.hand[L[0]].push(z);
  act(r, L[0], "send", { card: z.id, target: me });
  act(r, me, "ult"); ok(ms.flow.at === L[0] && M.forced(ms), "管家送客：被鎖定也能退給傳出的人");
  act(r, L[0], "accept"); ok(M.count(ms, L[0], "K") === 1, "傳出的人自己收下");
}
{
  const { r, ms, L, me } = setup(4, "pianist", 2, { at: 1 });
  const z = card("burn", "K");
  const sent = ms.hand[L[0]][0];
  act(r, L[0], "send", { card: sent.id });
  act(r, me, "listen"); ok(M.view(r, me).flow.card.id === sent.id, "琴師辨音：偷看密電"); ok(ms.hand[me].length === 1, "辨音要棄 1 張"); ms.hand[me] = [z];
  act(r, me, "ult", { card: z.id });
  ok(ms.flow.at === L[2] && ms.flow.card.id === z.id && ms.hand[me][0].id === sent.id, "琴師變調：換掉情報再往下傳");
  ok(!M.view(r, L[0]).flow.card && M.view(r, me).flow.card, "傳出的人不知道換成什麼");
}
{
  const { r, ms, L, me } = setup(4, "decoder", 2, { at: 2 });
  act(r, L[0], "send", { card: ms.hand[L[0]][0].id });
  const n = ms.hand[me].length; act(r, me, "ult");
  ok(M.view(r, L[3]).flow.card && ms.hand[me].length === n + 1, "譯電員破解：大家都看到內容，自己摸 1 張");
}
{
  const { r, ms, L, me } = setup(4, "dancer", 2, { at: 2 });
  act(r, L[0], "send", { card: ms.hand[L[0]][0].id });
  act(r, me, "ult"); expectErr(() => act(r, L[1], "decline"), "舞女迷魂：一定要收"); act(r, L[1], "accept"); ok(ms.intel[L[1]].length === 1, "收下了");
}
{
  const { r, ms, L, me } = setup(3, "doctor", 3);
  ms.intel[L[1]] = [card("lock", "K"), card("lock", "R")];
  act(r, me, "ult", { intel: ms.intel[L[1]][0].id }); ok(M.count(ms, L[1], "K") === 0 && ms.intel[L[1]].length === 1, "醫生急救：出牌階段也能燒掉假情報");
}
{
  // 神秘人任務：門檻依人數，說明文字會寫出數字
  for (const mk in FSX.FS_MISSIONS) for (let n = 3; n <= 7; n++) { const m = FSX.fsMission(mk, n); ok(m.d.indexOf(String(FSX.fsNeed(mk, n))) >= 0 && m.d.indexOf("{") < 0, m.n + " " + n + " 人說明有寫數字"); }
  const K = () => card("lock", "K"), R = () => card("lock", "R"), B = () => card("lock", "B"), need = (q, ch) => FSX.fsNeed(ch, q.ms.order.length);
  // 差一點不算、剛好達到就贏
  const chk = (ch, n, prep) => { const q = setup(n, ch, 0); q.ms.order.forEach((p) => { q.ms.id[p] = p === q.me ? "G" : p === q.L[1] ? "R" : "B"; }); q.st = M.stOf(q.ms, q.me); q.x = need(q, ch); prep(q); q.ms.endCheck = q.me; return M.checkEnd(q.r) && q.ms.winners.join() === q.me; };
  const good = (q, n) => { q.ms.intel[q.me] = []; for (let i = 0; i < n; i++) q.ms.intel[q.me].push(i % 2 ? B() : R()); };
  // 把每個任務的次數填成 k（故意全部算在同一個人身上：不需要湊幾個不同的人）
  const fill = { nightingale: (q, k) => { q.st.sent = k; }, pianist: (q, k) => { q.st.mi = k; }, blackcat: (q, k) => { q.st.steal = k; }, captain: (q, k) => { q.st.move[q.L[2]] = k; }, tailor: (q, k) => { q.st.sew = k; }, postman: (q, k) => { q.st.zhi = k; }, driver: (q, k) => { q.st.loop = k; }, reporter: (q, k) => { q.st.probe = k - 1; q.st.scoop = 1; }, doctor: (q, k) => { q.st.mend[q.L[2]] = k; q.st.mend[q.me] = 9; }, dancer: (q, k) => { q.st.run = k; }, student: (q, k) => { q.st.wen = k; }, decoder: (q, k) => { q.st.seen = k; }, priest: (q, k) => { q.st.hear = k; }, chief: (q, k) => { q.st.fake = k; }, actress: (q, k) => { q.st.edge = k; } };
  for (const ch in fill) for (const n of [3, 5, 7]) ok(chk(ch, n, (q) => fill[ch](q, q.x)) && !chk(ch, n, (q) => fill[ch](q, q.x - 1)), FSX.FS_CHARS[ch].n + "（" + n + " 人）：只看一個數字，達到門檻才贏");
  for (const ch in fill) ok(chk(ch, 3, (q) => { q.ms.alive[q.L[1]] = false; q.ms.intel[q.L[1]] = []; fill[ch](q, q.x); }), FSX.FS_CHARS[ch].n + "（3 人）：有人死亡之後，任務一樣做得到");
  ok(Object.values(FSX.FS_MISSIONS).every((m) => !m.own && !m.d2 && (m.d.match(/\{x\}/g) || []).length === 1 && !/不同的人/.test(m.d)), "每個任務只有一個數字，也不用湊幾個不同的人");
  ok(chk("shopkeeper", 5, (q) => { q.ms.hand[q.me] = Array.from({ length: q.x }, () => R()); }) && !chk("shopkeeper", 5, (q) => { q.ms.hand[q.me] = Array.from({ length: q.x - 1 }, () => R()); }), "黑市商人：回合結束時手牌夠多");
  ok(chk("gardener", 5, (q) => { q.ms.turns[q.me] = q.x; q.ms.intel[q.L[1]] = [R(), B(), K(), K()]; }) && !chk("gardener", 5, (q) => { q.ms.turns[q.me] = q.x; q.ms.intel[q.L[1]] = [R(), card("lock", "RK")]; }) && !chk("gardener", 5, (q) => { q.ms.turns[q.me] = q.x - 1; }), "花匠：沒有人有 2 張同色真情報（雙色也算），而且回合數要到");
  ok(chk("butler", 3, (q) => { q.ms.turns[q.me] = q.x; q.ms.intel[q.me] = [R()]; }) && !chk("butler", 3, (q) => { q.ms.turns[q.me] = q.x - 1; }) && !chk("butler", 3, (q) => { q.ms.turns[q.me] = q.x; q.ms.intel[q.me] = [R(), B()]; }), "管家：到了指定回合，情報不到 2 張");
  { const q = setup(3, "actress", 0); q.ms.intel[q.me] = [K(), card("lock", "RK")]; M.endTurn(q.r); const e1 = M.stOf(q.ms, q.me).edge; q.ms.intel[q.me].pop(); q.ms.turn = q.me; M.endTurn(q.r); ok(e1 === 1 && M.stOf(q.ms, q.me).edge === 0, "女伶：中間斷掉就重新算"); }
  ok(chk("postman", 5, (q) => good(q, FSX.fsTrue(5))) && !chk("postman", 5, (q) => good(q, FSX.fsTrue(5) - 1)) && !chk("postman", 5, (q) => { q.ms.intel[q.me] = Array.from({ length: FSX.fsTrue(5) - 1 }, () => card("lock", "RB")); }), "備用勝法：收集真情報，一張雙色只算 1 張");
  ok(chk("postman", 5, (q) => { good(q, FSX.fsTrue(5)); q.ms.intel[q.me].push(K()); }), "備用勝法：只看真情報幾張，有假情報也沒關係");
  { const q = setup(4, "postman", 0); q.ms.order.forEach((p) => { q.ms.id[p] = "G"; q.ms.intel[p] = []; }); M.stOf(q.ms, q.me).zhi = 99; q.ms.char[q.L[1]] = "driver"; M.stOf(q.ms, q.L[1]).loop = 99; ok(M.checkEnd(q.r) && q.ms.winners.length === 2, "兩位神秘人同時完成任務：一起獲勝"); }
}
{
  // 亂按的玩家：任何時候做任何動作，都不能當掉、卡住、多牌或少牌，也不能靠技能直接獲勝
  const DECK = FSX.fsDeck().length, rnd = (a) => a[Math.floor(Math.random() * a.length)], used = {}; let maxSteps = 0, maxTurn = 0;
  for (let g = 0; g < 400; g++) {
    const n = 3 + (g % 5), humans = 1 + (g % n), r = room(humans, { bots: n - humans, fsSplit: g % 2 ? "teams" : "mystery" }), ms = r.ms, hs = r.players.map((p) => p.id);
    let steps = 0;
    while (r.status === "playing" && steps++ < 60000) {
      const p = rnd(hs), H = ms.hand[p], I = ms.char[p] ? M.ultInfo(ms, p) : { ok: false }, all = ms.order.concat(["x"]);
      const anyIntel = ms.order.flatMap((q) => ms.intel[q]).map((x) => x.id);
      const a = rnd(["pickChar", "deny", "burn", "rescue", "rumorPick", "probe", "lock", "rumor", "tailor", "priest", "send", "send", "accept", "decline", "listen", "grab", "skip", "back", "peek", "swap", "swap", "aid", "file", "noreact", "ult", "ult", "ult", "lookTake", "wait"]);
      const d = { c: rnd(ms.opts[p]), card: H.length ? rnd(H).id : "zz", target: I.targets && I.targets.length && Math.random() < 0.8 ? rnd(I.targets) : rnd(all), intel: I.intel && I.intel.length && Math.random() < 0.8 ? rnd(I.intel).id : anyIntel.length ? rnd(anyIntel) : "zz", fac: rnd(["R", "B", "G", "Q"]), yes: Math.random() < 0.5 ? 1 : 0, zhi: Math.random() < 0.3 ? 1 : 0, dir: rnd([1, -1]), cards: H.slice(0, 2).map((x) => x.id).join(",") };
      if (a === "ult" && ms.char[p] === "chief" && H.some((x) => x.c.includes("K"))) d.card = rnd(H.filter((x) => x.c.includes("K"))).id;
      if (a === "rumorPick" && ms.rumor) d.card = rnd(ms.rumor.cards).id;
      if (a === "lookTake" && ms.look && ms.hand[ms.look.t].length) d.card = rnd(ms.hand[ms.look.t]).id;
      if (a === "wait") fire();
      else try { const nb = ms.nerve[p]; act(r, p, a, d); if (a === "ult") { used[ms.char[p]] = (used[ms.char[p]] || 0) + 1; ok(r.status === "playing" || ms.winners[0] !== undefined && (ms.id[ms.winners[0]] === "G" || /陣亡|只剩/.test(ms.last.text)), "絕招不會直接讓紅方或藍方湊滿 3 張獲勝"); } } catch (e) { if (e.name === "TypeError" || e.name === "ReferenceError" || e.name === "RangeError") throw e; }
      const c = cnt(ms); if (c !== DECK) throw new Error("牌數不對：" + c + "（" + a + "，" + ms.char[p] + "，" + ms.step + "）");
      ms.order.forEach((q) => { if (ms.nerve[q] < 0 || ms.nerve[q] > 4) throw new Error("膽量超出範圍"); });
      if (steps % 40 === 0) JSON.parse(JSON.stringify(M.view(r, p)));
    }
    if (r.status !== "ended") throw new Error("亂按的局沒有結束：" + ms.step + "，第 " + ms.turnNo + " 回合"); maxSteps = Math.max(maxSteps, steps); maxTurn = Math.max(maxTurn, ms.turnNo);
    passed++;
  }
  if (process.env.SHOW) console.log("最多步數", maxSteps, "最多回合", maxTurn);
  ok(Object.keys(used).length === Object.keys(FSX.FS_CHARS).length, "18 個角色的絕招在亂按測試裡都用過");
}
{
  // 更新前開到一半的局：沒有膽量資料、還留著舊任務，也不會卡住
  for (let g = 0; g < 60; g++) {
    const r = room(1, { bots: 3 }), ms = r.ms; pickAll(r);
    delete ms.nerve; delete ms.open; delete ms.turns; delete ms.lv; delete ms.temper; delete ms.obs; delete ms.grudge;
    ms.order.forEach((p, k) => { if (ms.mission[p]) ms.mission[p] = k % 2 ? "survivor" : "reaper"; if (g % 3 === 0) ms.char[p] = "reporter"; });
    M.view(r, r.players[0].id);
    for (let i = 0; i < 3000 && r.status === "playing"; i++) fire();
    if (r.status !== "ended") throw new Error("舊版存下來的局卡住了：" + ms.step);
  }
  ok(true, "舊版存下來的局可以接著玩完");
}
// ═════ 電腦：騙人、讀人、個性、難度 ═════
{
  const r = room(1, { bots: 6 }), ms = r.ms, T = FSX.FS_TEMPER;
  ok(ms.lv === "easy" && M.lvOf(ms, "bot1").n === "新手", "沒選就是新手");
  ok(new Set(ms.order.filter((p) => p.startsWith("bot")).map((p) => ms.temper[p])).size === 6, "六個電腦，六種個性");
  const v = M.view(r, r.players[0].id);
  ok(ms.order.every((p) => (p.startsWith("bot") ? v.players[p].tp.n === T[ms.temper[p]].n : v.players[p].tp === null)), "座位上看得到電腦的個性，真人沒有");
  const r2 = room(1, { bots: 4, fsBotLv: "hard" }); ok(M.view(r2, r2.players[0].id).botLv === "高手", "房主可以選高手");
  const w1 = Object.entries(ms.botNames).map(([id, n]) => n + ms.temper[id]).sort().join(), r3 = room(1, { bots: 6 }), w2 = Object.entries(r3.ms.botNames).map(([id, n]) => n + r3.ms.temper[id]).sort().join();
  ok(w1 === w2, "同一個電腦每局都是同樣的個性");
}
{
  // 不會偷看：把看不到的牌換顏色、把沒公開的身分對調，電腦的判斷都不能變
  for (let g = 0; g < 60; g++) {
    const r = room(1, { bots: 4, fsBotLv: g % 2 ? "hard" : "easy" }), ms = r.ms; pickAll(r);
    for (let i = 0; i < 25 && r.status === "playing"; i++) {
      fire();
      const F = ms.flow;
      for (const b of ms.order) {
        if (!ms.alive[b]) continue;
        if (F && !M.known(F, b)) { const c0 = F.card, a = JSON.stringify(M.odds(ms, b, F)); F.card = Object.assign({}, c0, { c: c0.c === "K" ? "R" : "K" }); ok(JSON.stringify(M.odds(ms, b, F)) === a, "看不到內容時，判斷和真正的顏色無關"); F.card = c0; }
        const hid = ms.order.filter((q) => q !== b && !M.isOpen(ms, q)); if (hid.length < 2) continue;
        const [x, y] = hid, a = JSON.stringify(hid.map((q) => M.botGuess(ms, b, q))), ix = ms.id[x]; ms.id[x] = ms.id[y]; ms.id[y] = ix;
        ok(JSON.stringify(hid.map((q) => M.botGuess(ms, b, q))) === a, "猜身分時沒有偷看真正的身分"); ms.id[y] = ms.id[x]; ms.id[x] = ix;
      }
    }
  }
}
{
  // 讀人：看得到內容卻拒收，會被記住
  const r = room(1, { bots: 3, fsBotLv: "hard", fsSplit: "teams" }), ms = r.ms; pickAll(r);
  const h = r.players[0].id, [b1, b2, b3] = ms.order.filter((p) => p !== h); ms.order = [h, b1, b2, b3]; ms.order.forEach((p) => { ms.char[p] = "postman"; });
  M.startTurn(r, h); ms.id[b3] = "R"; ms.id[b2] = "B"; ms.secret[b3] = [];
  const red = card("lock", "R", "wen"); ms.hand[h].push(red);
  const before = M.botGuess(ms, b3, b1).R; act(r, h, "send", { card: red.id }); ms.flow.at = b1; M.moveOn(r, false);
  ok(M.botGuess(ms, b3, b1).R < before, "拒收紅色文本的人，看起來比較不像紅方");
  M.accept(r, b2); const mid = M.botGuess(ms, b3, b2).R; ok(mid > M.botGuess(ms, b3, b1).R, "收下紅色文本的人，看起來比較像紅方");
  ms.botLv = { [b3]: "easy" }; ms.obs[b1].L.R = -9; const e1 = M.botGuess(ms, b3, b1).R; ms.obs[b1].L.R = 0; ok(e1 === M.botGuess(ms, b3, b1).R, "新手不會記得大家拒收過什麼");
}
{
  // 幫隊友識破：高手會、新手不會，講義氣的新手會
  const tryIt = (lv, tp) => {
    const r = room(1, { bots: 3, fsBotLv: lv, fsSplit: "teams" }), ms = r.ms; pickAll(r);
    const h = r.players[0].id, [b1, b2, b3] = ms.order.filter((p) => p !== h); ms.order = [h, b1, b2, b3]; ms.order.forEach((p) => { ms.char[p] = "postman"; ms.hand[p] = []; ms.temper[p] = "careful"; });
    ms.id[h] = "B"; ms.id[b1] = "R"; ms.id[b2] = "R"; ms.id[b3] = "B"; ms.open = { [h]: 1, [b1]: 1 }; ms.temper[b2] = tp;
    M.startTurn(r, h); ms.hand[h] = [card("lock", "K"), card("burn", "K", "zhi")]; ms.hand[b2] = [card("deny", "B")]; ms.hand[b1] = []; ms.hand[b3] = [];
    act(r, h, "lock", { card: ms.hand[h][0].id, target: b1 }); let d = 0; for (let i = 0; i < 40 && !d; i++) { M.botsDeny(r); d = ms.pend && ms.pend.denies.length; } return !!d;
  };
  ok(tryIt("hard", "loyal"), "高手會幫隊友識破鎖定"); ok(!tryIt("easy", "careful"), "新手不會幫隊友識破"); ok(tryIt("easy", "loyal"), "講義氣的新手會幫隊友識破");
}
{
  // 傳法看不出顏色：直達和密電的假情報比例都接近牌組本身
  for (const lv of ["easy", "hard"]) {
    const c = { mi: [0, 0], zhi: [0, 0] }, os = M.send;
    M.send = function (r, p, d) { const x = r.ms.hand[p].find((y) => y.id === String(d.card)), m = d.zhi ? "zhi" : x.m; if (c[m]) { c[m][0]++; if (x.c.includes("K")) c[m][1]++; } return os.call(this, r, p, d); };
    for (let g = 0; g < 250; g++) { const r = room(1, { bots: 4, fsBotLv: lv }), ms = r.ms; pickAll(r); r.players[0].left = true; for (let i = 0; i < 3000 && r.status === "playing"; i++) fire(); if (r.status !== "ended") throw new Error("電腦對局沒有結束"); }
    M.send = os;
    const mi = c.mi[1] / c.mi[0], zhi = c.zhi[1] / c.zhi[0];
    ok(mi > 0.34 && mi < 0.6 && zhi > 0.24 && zhi < 0.48, (lv === "hard" ? "高手" : "新手") + "：密電假情報 " + Math.round(mi * 100) + "%、直達 " + Math.round(zhi * 100) + "%，沒有固定習慣");
  }
}
{
  // 節奏：手上有牌能插手的人，要按過或時間到才往下走
  const r = room(2, { bots: 2 }), ms = r.ms, W = FSX.FS_PACE.slow; pickAll(r);
  const [h, h2] = r.players.map((p) => p.id), [b1, b2] = ms.order.filter((p) => p !== h && p !== h2);
  ms.order = [h2, b1, b2, h]; ms.order.forEach((p) => { ms.char[p] = "postman"; ms.hand[p] = []; ms.nerve[p] = 0; }); ms.temper = {}; // 個性會讓電腦想久一點，這裡不算
  const left = () => r.timerEndsAt - T, send = (hand, from) => { const f = from || h2; M.startTurn(r, f); [b1, b2].forEach((b) => { ms.hand[b] = []; }); ms.hand[h2] = []; ms.hand[h] = hand || []; ms.nerve[f] = 0; ms.hand[f].push(card("lock", "K", "mi")); act(r, f, "send", { card: ms.hand[f][ms.hand[f].length - 1].id }); };
  const cut = () => [card("grab", "R", "mi"), card("skip", "B", "wen")];
  send(cut()); ok(ms.flow.at === b1 && M.canCut(r) && left() === 20000, "手上有截獲：電腦等他 20 秒");
  T += 1000; act(r, h, "letgo"); ok(!M.canCut(r) && left() >= 1500 && left() < 12000 && M.view(r, h).flow.let && !M.view(r, h2).flow.let, "按「不插手」後馬上繼續"); ok(act(r, h, "letgo") === undefined, "重複按沒關係");
  M.moveOn(r, false); ok(ms.flow.at === b2 && M.canCut(r) && left() === 20000 && !M.view(r, h).flow.let, "傳到下一位，再問一次要不要插手");
  act(r, h, "letgo", { all: 1 }); ms.flow.hops++; ok(!M.canCut(r), "「整份不管」就不再問"); 
  act(r, h, "grab", { card: ms.hand[h][0].id }); ok(ms.step === "counter", "說了不插手，反悔還是可以截獲");
  let slow = 0; for (let i = 0; i < 300; i++) { send([card("probe", "R", "mi")]); ok(!M.canCut(r) && left() >= 3500 && left() <= 12000, "沒有能插手的牌也會停一下，讓大家看清楚"); if (left() > 7000) slow++; }
  ok(slow > 40 && slow < 115, "偶爾多等，看不出誰有截獲（300 次裡 " + slow + " 次）");
  send([]); ms.flow.at = h; expectErr(() => act(r, h, "letgo"), "情報在自己面前不能說不插手");

  // 真人一下子就決定：其他能插手的人還是有時間想
  send(cut(), b1); ms.flow.at = h2; ms.flow.let = null; M.timerFor(r, h2, "pass", "p_pass"); T += 500;
  act0(r, h2, "accept"); ok(ms.step === "pass" && ms.flow.hold === "accept" && left() === 19500, "弟弟按了接收，先等全零確認要不要插手");
  ok(M.view(r, h).flow.held && M.view(r, h).flow.hold === null && M.view(r, h2).flow.hold === "accept", "別人只知道他決定了，不知道決定什麼");
  act0(r, h2, "decline"); ok(ms.flow.hold === "decline" && left() === 19500, "等的時候可以改"); act0(r, h2, "accept");
  act0(r, h, "letgo"); ok(left() < 12000, "全零說不插手，時間縮短"); T += 12000; r.fireTimer("p_hold"); ok(ms.intel[h2].length === 1, "確認完才真的收下");
  // 電腦在時間快到時用了絕招、情報還在原地：要再停一下，不能同一瞬間就往下走
  const askBots = M.botsInterrupt; M.botsInterrupt = function (room) { const D = room.ms; if (D.char[b1] === "dancer" && D.flow.at !== b1) this.ult(room, b1, {}); };
  for (const who of [h2, b2]) {
    ms.intel[h2] = []; ms.intel[b2] = []; send([], h); ms.char[b1] = "dancer"; ms.nerve[b1] = 4; ms.flow.at = who; ms.flow.botDone = null; M.timerFor(r, who, "pass", "p_pass");
    if (who === h2) act0(r, h2, "decline");
    T += 12000; r.fireTimer(r.timerKind); ok(ms.step === "pass" && ms.flow.at === who && M.forced(ms) && left() >= 3000 && !ms.intel[who].length, (who === h2 ? "真人按了不收" : "電腦") + "：最後一刻被迷魂，會重新停一下，而且一定要收（" + ms.step + "，" + left() + "）");
    if (who === h2) act0(r, h2, "accept"); T += 40000; if (ms.step === "pass") r.fireTimer(r.timerKind); ok(ms.intel[who].length === 1, "被迷魂的人真的收下");
  }
  M.botsInterrupt = askBots; ms.char[b1] = "postman"; ms.nerve[b1] = 0;
  ms.intel[h2] = []; send(cut(), b1); ms.flow.at = h2; M.timerFor(r, h2, "pass", "p_pass"); act0(r, h2, "accept"); act0(r, h, "grab", { card: ms.hand[h][0].id });
  ok(ms.step === "counter" && left() >= 4500, "他決定之後，全零還來得及截獲"); r.fireTimer("p_counter"); ok(ms.intel[h].length === 1 && !ms.intel[h2].length, "截獲成功"); ms.intel[h] = [];

  // 識破：有人能識破就等他
  send([]); M.startTurn(r, b1); ms.hand[h] = [card("deny", "R", "zhi")]; ms.hand[h2] = []; ms.hand[b2] = []; ms.hand[b1].push(card("lock", "K", "zhi"));
  act(r, b1, "lock", { card: ms.hand[b1][ms.hand[b1].length - 1].id, target: h }); ok(M.canDeny(r) && left() === 20000, "手上有識破：等他 20 秒");
  expectErr(() => act(r, h2, "deny", { card: "x" }), "沒有識破不能打"); act(r, h2, "nodeny"); ok(left() === 20000, "沒有識破的人按了不影響");
  act(r, h, "nodeny"); ok(left() < 5000 && M.view(r, h).pend.no, "按「不識破」就馬上繼續"); r.fireTimer("p_counter"); ok(ms.lockT === h, "鎖定生效");
  const rf = room(2, { bots: 1, fsPace: "fast" }); ok(rf.ms.pace === "fast" && M.paceOf(rf).cut === 8, "房主可以選快一點"); ok(M.paceOf(r) === W, "預設是慢慢來");
  ms.id[h] = "G"; Object.keys(FSX.FS_MISSIONS).forEach((k) => { ms.char[h] = k; const g = M.view(r, h).me.prog; ok(g && !/undefined|NaN/.test(g), "祕密任務看得到進度：" + k + " " + g); });
}
{
  // 雙色牌：兩種顏色各算一張
  const { r, ms, L, me } = setup(3, "postman", 0); ms.id[L[1]] = "R"; ms.id[L[2]] = "B";
  ms.intel[L[1]] = [card("lock", "RB"), card("lock", "RK")];
  ok(M.count(ms, L[1], "R") === 2 && M.count(ms, L[1], "B") === 1 && M.count(ms, L[1], "K") === 1 && M.trueN(ms, L[1]) === 2, "紅藍＋紅黑：紅 2、藍 1、假 1，真情報 2 張");
  const z = card("burn", "RK"); ms.hand[me] = [z, card("peek", "R")]; ms.intel[L[1]].push(card("lock", "K"));
  act(r, me, "send", { card: z.id, target: L[1] }); act(r, L[1], "accept");
  ok(r.status === "ended" && ms.winners.includes(L[1]), "同時湊滿三張紅色和三張假情報：算獲勝，不會死");
}
{
  const { r, ms, L, me } = setup(3, "postman", 0); ms.id[L[1]] = "B";
  ms.intel[L[1]] = [card("lock", "K"), card("lock", "RK")]; const z = card("burn", "RK"), bk = card("lock", "BK"); ms.hand[me] = [z, card("burn", "R")];
  ms.intel[L[2]] = [bk, card("lock", "R")];
  expectErr(() => act(r, me, "burn", { card: ms.hand[me][1].id, target: L[2], intel: ms.intel[L[2]][1].id }), "燒毀不能燒純紅的情報");
  act(r, me, "burn", { card: ms.hand[me][1].id, target: L[2], intel: bk.id }); fire(); ok(ms.intel[L[2]].length === 1 && M.sumOf(M.stOf(ms, me).mend, me) === 1, "燒毀可以燒藍黑雙色");
  act(r, me, "send", { card: z.id, target: L[1] }); act(r, L[1], "accept"); ok(!ms.alive[L[1]], "第三張假情報是雙色：一樣會死亡"); 
}
{
  // 增援、機密文件
  const { r, ms, L, me } = setup(3, "postman", 0); ms.intel[me] = [card("lock", "K"), card("lock", "BK")];
  const a1 = card("aid", "R"), f1 = card("file", "B"), f2 = card("file", "K"); ms.hand[me] = [a1, f1, f2];
  act(r, me, "aid", { card: a1.id }); fire(); ok(ms.hand[me].length === 2 + 3, "增援：1 張加上自己的假情報 2 張，共摸 3 張");
  act(r, me, "file", { card: f1.id }); fire(); ok(ms.hand[me].length === 4 + 1, "機密文件：全場真情報只有 1 張，摸 1 張");
  ms.intel[L[1]] = [card("lock", "R"), card("lock", "RB")]; act(r, me, "file", { card: f2.id }); fire(); ok(ms.hand[me].length === 4 + 2, "機密文件：全場真情報 3 張，摸 2 張");
  ms.intel[L[2]] = [card("lock", "R"), card("lock", "B"), card("lock", "B")]; ok(M.fileN(ms) === 3, "全場真情報 6 張以上：摸 3 張");
  ms.hand[L[1]].push(card("aid", "R")); expectErr(() => act(r, L[1], "aid", { card: ms.hand[L[1]][2].id }), "別人的回合不能用增援");
}
{
  // 掉包
  const { r, ms, L, me } = setup(4, "postman", 0); const sent = card("peek", "B"), sw = card("swap", "RK"), sw2 = card("swap", "R"); ms.hand[me] = [sent, sw2]; ms.hand[L[2]] = [sw];
  act(r, me, "send", { card: sent.id }); expectErr(() => act(r, me, "swap", { card: sw2.id }), "自己的回合不能掉包");
  act(r, L[2], "swap", { card: sw.id }); ok(ms.step === "counter", "掉包可以被識破"); fire();
  ok(ms.step === "pass" && ms.flow.card.id === sw.id && ms.flow.at === L[1] && M.view(r, L[3]).flow.card.c === "RK" && ms.dis.some((x) => x.id === sent.id) && !ms.dis.some((x) => x.id === sw.id), "掉包：換成自己的牌、大家都看得到，原本的進棄牌堆");
  ok(/原本是藍色/.test(r.log.map((x) => x.text).join()), "原本那份會翻開給大家看");
  act(r, L[1], "accept"); ok(M.stOf(ms, me).sent === 0 && M.stOf(ms, L[2]).fake === 1, "換過的情報不算傳出的人的功勞，假情報算換的人放的");
  const q = setup(3, "postman", 1); act(q.r, q.me, "ult"); q.ms.hand[q.L[1]] = [card("swap", "R")]; act(q.r, q.me, "send", { card: q.ms.hand[q.me][0].id }); expectErr(() => act(q.r, q.L[1], "swap", { card: q.ms.hand[q.L[1]][0].id }), "掛號信不能掉包");
  const d = setup(3, "postman", 0), dw = card("swap", "R"); d.ms.hand[d.L[1]] = [dw]; d.ms.hand[d.L[2]] = [card("deny", "R")]; act(d.r, d.me, "send", { card: d.ms.hand[d.me][0].id }); act(d.r, d.L[1], "swap", { card: dw.id }); act(d.r, d.L[2], "deny", { card: d.ms.hand[d.L[2]][0].id }); fire(); ok(d.ms.flow.card.id !== dw.id && d.ms.dis.some((x) => x.id === dw.id), "掉包被識破：內容不變，掉包的牌用掉了");
}
{
  // 收下的那一刻：花匠燒掉、黑貓偷走、特務長栽贓、女伶和老裁縫救自己
  const go = (ch, nerve, prep, c) => { const q = setup(4, ch, nerve, { at: 2 }); q.ms.intel[q.L[1]] = [card("lock", "B"), card("lock", "B")]; if (prep) prep(q); q.z = card("burn", c || "R"); q.ms.hand[q.L[0]].push(q.z); act(q.r, q.L[0], "send", { card: q.z.id, target: q.L[1] }); act(q.r, q.L[1], "accept"); return q; };
  let q = go("gardener", 2); ok(q.ms.step === "react" && M.view(q.r, q.me).react.me && !M.view(q.r, q.L[3]).react.me && q.r.timerKind === "p_react", "別人剛收下真情報：花匠可以決定要不要燒");
  expectErr(() => act(q.r, q.L[1], "send", { card: "x" }), "等他決定的時候，其他人不能先動"); act(q.r, q.me, "ult", M.ultInfo(q.ms, q.me).fix); ok(q.ms.intel[q.L[1]].length === 2 && q.ms.turn === q.L[1] && q.ms.step === "play", "花匠燒掉剛收下的那一張，接著換下一位");
  q = go("gardener", 2); act(q.r, q.me, "noreact"); ok(q.ms.intel[q.L[1]].length === 3 && q.ms.step === "play" && q.ms.nerve[q.me] >= 2, "按「不用」：馬上繼續，膽量留著");
  q = go("gardener", 2); fire(); ok(q.ms.step === "play" && q.ms.intel[q.L[1]].length === 3, "時間到沒按：當作不用，不會卡住");
  ok(go("gardener", 1).ms.step === "play" && go("gardener", 2, null, "K").ms.step === "play", "膽量不夠、或收下的是假情報：不用停下來");
  q = go("blackcat", 3); act(q.r, q.me, "ult", M.ultInfo(q.ms, q.me).fix); ok(q.ms.intel[q.me].length === 1 && q.ms.intel[q.me][0].id === q.z.id && M.stOf(q.ms, q.me).steal === 1, "黑貓拿走剛收下的那一張");
  q = go("chief", 3, (x) => { x.ms.hand[x.me] = [card("lock", "BK"), card("lock", "RK"), card("peek", "R")]; }); expectErr(() => act(q.r, q.me, "ult", { card: q.ms.hand[q.me][0].id, target: q.L[1] }), "特務長不能用會讓他湊滿 3 張藍色的牌"); act(q.r, q.me, "ult", { card: q.ms.hand[q.me][1].id, target: q.L[1] }); ok(M.count(q.ms, q.L[1], "K") === 1, "特務長馬上栽贓給他");
  for (const ch of ["actress", "tailor"]) {
    const mk = () => { const t = setup(4, ch, 2, { at: 1 }); t.ms.intel[t.me] = [card("lock", "K"), card("lock", "K")]; t.z = card("burn", "K"); t.ms.hand[t.L[0]].push(t.z); act(t.r, t.L[0], "send", { card: t.z.id, target: t.me }); act(t.r, t.me, "accept"); return t; };
    let t = mk(); ok(t.ms.step === "react" && t.ms.alive[t.me], FSX.FS_CHARS[ch].n + "收到第三張假情報：先給他救自己的機會"); act(t.r, t.me, "ult", { target: t.L[2] }); ok(t.ms.alive[t.me] && M.count(t.ms, t.me, "K") === 2, FSX.FS_CHARS[ch].n + "用絕招活下來");
    t = mk(); act(t.r, t.me, "noreact"); ok(!t.ms.alive[t.me], FSX.FS_CHARS[ch].n + "不用就會死亡");
  }
  q = go("gardener", 2, (x) => { x.ms.id[x.L[1]] = "R"; x.ms.intel[x.L[1]] = [card("lock", "R"), card("lock", "R")]; }); ok(q.r.status === "ended" && q.ms.winners.includes(q.L[1]), "第三張自己的顏色：馬上獲勝，來不及燒");
}
{
  // 舞女：連續被收下，中間斷掉就重新算；記者：試探和頭條加起來；醫生：救活別人也算
  const q = setup(3, "dancer", 0), send = (c, to) => { q.ms.hand[q.me].push(c); act(q.r, q.me, "send", { card: c.id, target: to }); };
  send(card("burn", "R"), q.L[1]); act(q.r, q.L[1], "accept"); const r1 = M.stOf(q.ms, q.me).run; q.ms.turn = q.me; q.ms.step = "play"; send(card("burn", "R"), q.L[1]); act(q.r, q.L[1], "decline"); act(q.r, q.me, "accept"); ok(r1 === 1 && M.stOf(q.ms, q.me).run === 0, "舞女：被收下加一，沒人收就歸零");
  const d = setup(3, "doctor", 4, { at: 1 }); d.ms.intel[d.L[2]] = [card("lock", "K"), card("lock", "K")]; const z = card("burn", "K"); d.ms.hand[d.L[0]].push(z); act(d.r, d.L[0], "send", { card: z.id, target: d.L[2] }); act(d.r, d.L[2], "accept"); ok(d.ms.step === "rescue", "第三張假情報：問醫生要不要急救"); act(d.r, d.me, "rescue", { yes: true, v: "1" }); ok(d.ms.alive[d.L[2]] ? M.misNow(d.ms, d.me) === 1 : true, "醫生救活別人：任務算一次");
  // 舊的房間存檔沒有新的欄位，也能繼續
  const o = setup(3, "priest", 0); delete M.stOf(o.ms, o.me).hear; ok(M.misNow(o.ms, o.me) === 0 && /0\//.test(M.progOf(o.ms, o.me)), "更新前開的局：進度從 0 開始，不會出錯");
}
{
  // 記仇：確定是隊友就不計較；幾回合後會消氣
  const r = room(1, { bots: 4, fsBotLv: "hard" }), ms = r.ms; pickAll(r); const h = r.players[0].id, b = ms.order.find((p) => p !== h), o = ms.order.filter((p) => p !== h && p !== b);
  ms.order.forEach((p) => { ms.char[p] = "postman"; ms.intel[p] = []; }); ms.id[b] = "B"; ms.id[h] = "B"; ["R", "R", "G"].forEach((f, i) => { ms.id[o[i]] = f; }); ms.temper[b] = "grudge"; ms.grudge = { [b]: { [h]: 3 } };
  const before = M.grudgeOf(ms, b, h); ms.open = { [h]: 1 }; ok(before > 0 && M.grudgeOf(ms, b, h) === 0, "還不確定是誰會記仇，知道是隊友就不計較");
  M.startTurn(r, b); ms.hand[b] = [card("burn", "R", "zhi"), card("burn", "B", "zhi"), card("burn", "K", "zhi"), card("lock", "K", "zhi")]; let bad = 0; for (let i = 0; i < 300; i++) { const p = M.choosePlan(ms, b); if ((p.t === h || (p.lock && p.lock.t === h)) && p.card.c === "K") bad++; } ok(bad === 0, "得罪過三次的隊友，也不會再被他塞假情報");
  ms.id[h] = "R"; ms.id[o[0]] = "B"; let gift = 0; for (let i = 0; i < 300; i++) { const p = M.choosePlan(ms, b); if ((p.t === h || (p.lock && p.lock.t === h)) && p.card.c === "R") gift++; } ok(gift === 0, "知道他是敵人，就不會送他要的顏色");
  ms.grudge[b][h] = 3; for (let i = 0; i < 6; i++) M.coolDown(ms, b); ok(!ms.grudge[b][h], "幾回合後就消氣了");
  const e = room(1, { bots: 3 }).ms; ok(e, "");
}
console.log("全部通過：" + passed + " 項檢查");
