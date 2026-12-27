// 異變奇談：規則、保密、每個劇本整局跑完、房間流程
// 用法：node test/omen.test.js（或 bun test/omen.test.js）
const { OM, play, seatsOf } = require("../tools/omen_lib.js");
const { Room, GameError } = require("../src/engine.js");
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && (e.name === "GameError" || e instanceof GameError), msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
const THEMES = Object.keys(OM.packs);
let P = OM.packs.tomb, SCN = OM.scn.tomb;
const step = (g) => { const who = g.pending ? g.pending.pid : g.order[g.turn]; OM.apply(g, who, OM.bot(g, who) || { a: "end" }); };
function toHaunt(n, id, seed, theme) {
  for (let s = seed || 1; s < (seed || 1) + 30; s++) {
    const g = OM.create(theme || "tomb", seatsOf(n), { seed: s, force: id });
    let k = 0; while (g.phase === "explore" && k++ < 6000) step(g);
    if (g.phase === "haunt") return g;
  }
  throw new Error("開不到轉折：" + id);
}

// ── 資料檢查（每個主題） ──
for (const theme of THEMES) {
  P = OM.packs[theme]; SCN = OM.scn[theme];
  ok(SCN.length === 50, P.name + "有 50 個劇本（現在 " + SCN.length + "）");
  const per = {}; SCN.forEach((s) => { per[s.th] = (per[s.th] || 0) + 1; });
  ok(Object.keys(P.threads).every((t) => per[t] === P.gen.plan[t].length), P.name + "每條故事線的劇本數和計畫一致：" + JSON.stringify(per));
  const sig = {}; SCN.forEach((s) => { const k = JSON.stringify([s.kind, s.parts, s.win, s.buff]); ok(!sig[k], s.id + " 和 " + sig[k] + " 的規則不能完全相同"); sig[k] = s.id; });
  SCN.forEach((s) => {
    s.parts.forEach((p) => { ok(OM.PARTS[p.part], s.id + " 用到的零件存在：" + p.part); if (p.after) ok(s.parts.some((q) => q.id === p.after), s.id + " 的 after 指到存在的零件"); });
    Object.keys(s.skin).forEach((k) => ok(P.skins[s.skin[k]], s.id + " 的名稱代號存在：" + s.skin[k]));
    (function walk(e) { if (typeof e === "string") ok(s.parts.some((q) => q.id === e), s.id + " 的勝利條件指到存在的零件 " + e); else (e.all || e.any).forEach(walk); })({ all: Object.keys(s.win).map((k) => s.win[k]) });
    ok(P.text["scn." + s.id + ".title"] && P.text["scn." + s.id + ".premise"], s.id + " 有標題和前提文字");
  });
  // 每個人數都有劇本可以玩，而且每條故事線都有
  for (let n = P.seats[0]; n <= P.seats[1]; n++) Object.keys(P.threads).forEach((t) => ok(SCN.some((s) => s.th === t && n >= s.seats[0] && n <= s.seats[1]), P.name + " " + n + " 人、故事線 " + t + " 有劇本"));
  Object.keys(P.gen.plan).forEach((t) => ok(P.threads[t] && P.gen.stat[t] && P.gen.harm[t], P.name + "的故事線 " + t + " 設定齊全"));
  // 文字代號都有內容
  Object.keys(P.events).forEach((k) => ok(P.text["ev." + k], "事件 " + k + " 有內文"));
  Object.keys(P.tiles).forEach((k) => ok(P.text["tile." + k], "板塊 " + k + " 有說明"));
  Object.keys(P.chars).forEach((k) => { ok(P.text["ch." + k], "角色 " + k + " 有介紹"); P.chars[k].sec.forEach((s) => ok(P.text["sec." + s.id] && P.text["sec." + s.id + ".yes"] && P.text["sec." + s.id + ".no"], "私人目標 " + s.id + " 有說明和兩種結局")); });
}

// ── 開局與探索 ──
P = OM.packs.tomb; SCN = OM.scn.tomb;
{
  const g = OM.create("tomb", seatsOf(4), { seed: 7 });
  ok(Object.keys(g.tiles).length === 5 && g.order.length === 4, "開局 5 塊固定板塊、4 個人");
  ok(new Set(g.order.map((id) => g.P[id].ch)).size === 4, "角色不重複");
  ok(g.order.every((id) => g.P[id].sec && g.P[id].pos === g.order.map((x) => g.P[x].pos)[0]), "每個人有私人目標，從入口出發");
  expectErr(() => OM.create("tomb", seatsOf(2)), "2 人不能開");
  expectErr(() => OM.create("tomb", seatsOf(7)), "7 人不能開");
  const a = g.order[0], b = g.order[1];
  expectErr(() => OM.apply(g, b, { a: "end" }), "還沒輪到的人不能結束回合");
  expectErr(() => OM.apply(g, a, { a: "move", dir: "S" }), "入口沒有往南的門");
  expectErr(() => OM.apply(g, a, { a: "attack", t: b }), "轉折前不能攻擊");
  OM.apply(g, a, { a: "move", dir: "N" });
  ok(g.tiles[g.P[a].pos].k === "ante", "往北走到前室");
  const left = g.P[a].left; OM.apply(g, a, { a: "end" });
  ok(g.order[g.turn] === b && left === g.P[a].st.s + 0 - 1, "結束回合換下一位；移動一格花 1 點");
}
{
  // 探索到轉折：地圖一致、屬性不會低於 1（每個主題都跑）
  for (const theme of THEMES) for (let seed = 1; seed <= 25; seed++) {
    P = OM.packs[theme];
    const n = 3 + (seed % 4), g = OM.create(theme, seatsOf(n), { seed });
    let k = 0;
    while (g.phase === "explore" && k++ < 6000) {
      step(g);
      g.order.forEach((id) => ["m", "s", "k", "w"].forEach((s) => ok(g.P[id].st[s] >= 1 && g.P[id].st[s] <= P.statMax, "轉折前屬性在 1～" + P.statMax)));
    }
    ok(g.phase !== "explore", "探索會走到轉折");
    ok(g.omens <= P.trigger.max, "最多第 " + P.trigger.max + " 件陪葬品一定轉折");
    const seen = {};
    Object.keys(g.tiles).forEach((u) => {
      const t = g.tiles[u]; ok(!seen[t.k], "板塊不重複：" + t.k); seen[t.k] = 1;
      ok(P.tiles[t.k].z.indexOf(t.z) >= 0, t.k + " 放在允許的樓層");
      OM._.exits(g, t).forEach((e) => { if (e.dir && e.to) ok(OM._.exits(g, g.tiles[e.to]).some((x) => x.to === u), "門是雙向相通的"); });
    });
    const d = OM._.paths(g, OM._.tileByKey(g, P.spawn).u).dist;
    ok(Object.keys(g.tiles).every((u) => d[u] !== undefined), "每塊翻開的板塊都走得到");
  }
}
{
  // 同一個種子會得到同一局
  const a = play("tomb", 5, { seed: 4242 }).g, b = play("tomb", 5, { seed: 4242 }).g;
  ok(JSON.stringify(a.result) === JSON.stringify(b.result) && a.log.length === b.log.length, "同種子同結果");
}

// ── 每個主題、每個劇本、每種人數：開得起來、電腦打得完、資料不外流 ──
for (const theme of THEMES) {
  let games = 0;
  P = OM.packs[theme]; SCN = OM.scn[theme];
  SCN.forEach((s) => {
    for (let n = s.seats[0]; n <= s.seats[1]; n++) {
      const g = toHaunt(n, s.id, n * 10, theme);
      ok(g.scn.id === s.id, s.id + " 可以指定");
      const T = g.scn.traitor;
      if (s.kind === "traitor" || s.kind === "hidden") ok(T && g.P[T].side === "T" && g.order.filter((id) => g.P[id].side === "H").length === n - 1, s.id + "：1 個背叛者，其他是探險隊");
      if (s.kind === "coop") ok(g.order.every((id) => g.P[id].side === "H"), s.id + "：合作劇本全員同一方");
      if (s.kind === "ffa") ok(g.order.every((id) => g.P[id].side === "S"), s.id + "：各自為政");
      g.order.forEach((id) => {
        const v = OM.view(g, id), txt = JSON.stringify(v);
        ok(Object.keys(v.scn.goals).length > 0 && Object.keys(v.scn.goals).every((k) => v.scn.goals[k].length > 4), s.id + "：看得到目標的規則文字");
        g.order.forEach((o) => { if (o !== id) ok(v.P[o].sec === null && (g.P[o].sec === g.P[id].sec || txt.indexOf('"' + g.P[o].sec + '"') < 0), s.id + "：看不到別人的私人目標"); });
        if (s.kind === "hidden" && id !== T) {
          ok(v.scn.traitor === null && v.scn.goals.T === undefined, s.id + "：隱藏身分時，其他人看不到背叛者是誰和他的目標");
          ok(g.order.every((o) => o === id || v.P[o].side === null), s.id + "：隱藏身分時看不到別人的陣營");
          ok(!v.scn.parts.some((p) => p.part === "hidden"), s.id + "：暗中破壞的進度只有背叛者看得到");
        }
        if (s.kind === "hidden" && id === T) ok(v.scn.traitor === T && v.scn.goals.T, s.id + "：背叛者看得到自己的目標");
        v.scn.parts.forEach((p) => { if (p.part === "seal") ok(p.order === null, s.id + "：還沒解讀的人看不到機關順序"); });
      });
      let k = 0; while (g.phase !== "over" && k++ < 30000) step(g);
      ok(g.phase === "over", s.id + " " + n + " 人：電腦打得完");
      ok(g.result.ends && g.order.every((id) => g.result.ends[id] && g.result.ends[id].text), s.id + "：每個人都有個人結局");
      const v2 = OM.view(g, g.order[0]); ok(g.order.every((id) => v2.P[id].sec && v2.P[id].side), s.id + "：結束後公開所有人的陣營和私人目標");
      games++;
    }
  });
  ok(games > 150, P.name + "跑了 " + games + " 局");
}
P = OM.packs.tomb; SCN = OM.scn.tomb;

// ── 規則零件 ──
function scn(over) { return Object.assign({ id: "zz", th: "curse", kind: "traitor", pick: "rev", seats: [3, 6], x0: 0, parts: [], win: {}, skin: {} }, over); }
function withScn(s, n, fn) { const saved = OM.scn.tomb.slice(); OM.scenarios("tomb", [s]); try { fn(toHaunt(n, s.id, 3)); } finally { OM.scenarios("tomb", saved); } }
{
  // 隱藏身分：獨處才能破壞、過半數指認才翻開、指認錯要付代價
  withScn(scn({ kind: "hidden", pick: "rand", parts: [{ id: "t1", part: "hidden", side: "T", stat: "k", tn: 0, k: 3 }, { id: "h1", part: "task", side: "H", stat: "k", tn: 9, k: 99 }], win: { H: { all: ["h1"] }, T: { any: ["t1"] } } }), 5, (g) => {
    const T = g.scn.traitor, hs = g.order.filter((id) => id !== T), pt = g.scn.parts[0];
    g.order.forEach((id) => { g.P[id].pos = g.P[T].pos; });
    while (g.order[g.turn] !== T) { OM.apply(g, g.order[g.turn], { a: "end" }); if (g.pending) step(g); }
    ok(!OM.actions(g, T).some((a) => a.op === "sab"), "有人在旁邊時不能暗中破壞");
    const other = Object.keys(g.tiles).find((u) => u !== g.P[T].pos); hs.forEach((id) => { g.P[id].pos = other; });
    ok(OM.actions(g, T).some((a) => a.op === "sab"), "獨處時可以暗中破壞");
    const w0 = hs.map((id) => g.P[id].st.w);
    OM.apply(g, T, { a: "part", id: "t1", op: "sab" });
    ok(pt.n === 1 && JSON.stringify(OM.view(g, hs[0]).feed).indexOf('"noise"') > 0, "破壞成功，所有人知道異響來自哪一層");
    ok(!OM.view(g, hs[0]).feed.some((f) => f.t === "roll" && f.pid === T && f.why === "t1"), "破壞的擲骰別人看不到");
    // 三個人指認無辜的人：過半 → 指認的人各扣 1 膽識
    [hs[1], hs[2], hs[3]].forEach((id) => OM.apply(g, id, { a: "part", id: "t1", op: "accuse", t: hs[0] }));
    let guard = 0; const r0 = g.round; while (g.round === r0 && guard++ < 50) { const c = g.order[g.turn]; OM.apply(g, c, { a: "end" }); }
    ok(!g.scn.open && pt.cleared[hs[0]] && g.P[hs[1]].st.w === w0[1] - 1, "指認錯誤：身分沒翻開，指認的人各失去 1 點膽識");
    hs.forEach((id) => OM.apply(g, id, { a: "part", id: "t1", op: "accuse", t: T }));
    const m0 = g.P[T].st.m, r1 = g.round; guard = 0; while (g.round === r1 && guard++ < 50) { const c = g.order[g.turn]; OM.apply(g, c, { a: "end" }); }
    ok(g.scn.open && g.P[T].st.m === m0 - 1 && OM.view(g, hs[0]).scn.traitor === T, "指認正確：翻開身分，背叛者力量減 1");
  });
}
{
  // 蒐集＋逃脫（各自為政）：沒拿夠不能離開；拿夠了離開就獲勝
  withScn(scn({ kind: "ffa", parts: [{ id: "s0", part: "collect", side: "S", count: 6, need: 2, open: true }, { id: "s1", part: "escape", side: "S", req: "s0" }], win: { S: { all: ["s0", "s1"] } } }), 3, (g) => {
    const a = g.order[g.turn], exit = g.scn.parts[1].exit;
    g.P[a].pos = exit;
    ok(!OM.actions(g, a).some((x) => x.op === "leave"), "沒拿夠不能離開");
    g.P[a].toks.s0 = 2;
    OM.apply(g, a, { a: "part", id: "s1", op: "leave" });
    ok(g.phase === "over" && g.result.winners.length === 1 && g.result.winners[0] === a, "拿夠並離開的人獲勝");
  });
}
{
  // 戰鬥與倒下：屬性歸零倒下、東西掉在原地、變成亡靈還能行動
  withScn(scn({ parts: [{ id: "h1", part: "task", side: "H", stat: "k", tn: 9, k: 99 }, { id: "t1", part: "hunt", side: "T", target: "H" }], win: { H: { all: ["h1"] }, T: { any: ["t1"] } } }), 3, (g) => {
    const T = g.scn.traitor, hs = g.order.filter((id) => id !== T), v = hs[0];
    g.P[v].st.m = 1; g.P[v].st.s = 1; g.P[v].items = ["rope"]; g.P[v].toks.x = 1;
    g.P[T].st.m = 8; g.order.forEach((id) => { g.P[id].pos = g.P[T].pos; });
    while (g.order[g.turn] !== T) OM.apply(g, g.order[g.turn], { a: "end" });
    for (let i = 0; i < 6 && g.P[v].alive; i++) { g.P[T].did = {}; OM.apply(g, T, { a: "attack", t: v }); while (g.pending) step(g); }
    ok(!g.P[v].alive && g.tiles[g.P[v].pos].loot.indexOf("rope") >= 0 && g.tiles[g.P[v].pos].tok.x === 1, "倒下後工具和標記留在原地");
    OM.apply(g, T, { a: "end" });
    let guard = 0; while (g.order[g.turn] !== v && g.phase !== "over" && guard++ < 20) OM.apply(g, g.order[g.turn], { a: "end" });
    if (g.phase !== "over") ok(OM.actions(g, v).some((a) => a.a === "ghost" || a.a === "move"), "倒下的人變成亡靈，輪到他時還能行動");
  });
}
{
  // 劇本裡的數字照人數和旋鈕換算
  withScn(scn({ x0: 4, parts: [{ id: "h1", part: "task", side: "H", stat: "k", tn: 4, k: { b: 1, n: 1, x: 0.5 } }, { id: "t1", part: "timer", side: "T", rounds: { b: 14, x: -1, min: 5 } }], win: { H: { all: ["h1"] }, T: { any: ["t1"] } } }), 5, (g) => {
    ok(g.scn.parts[0].k === 1 + 4 + 2 && g.scn.parts[1].rounds === 10, "5 人（4 名隊員）、旋鈕 4：儀式 7 次、倒數 10 輪");
  });
}

{
  // 搜查（結果不公開）：別人看不到我搜過哪裡，也看不到東西在哪；找到之後才公開
  withScn(scn({ kind: "coop", parts: [{ id: "h0", part: "search", side: "H", priv: true, count: 4, stat: "k", tn: 0 }, { id: "h1", part: "task", side: "H", from: "h0", after: "h0", stat: "k", tn: 9, k: 9 }], win: { H: { all: ["h1"] } } }), 3, (g) => {
    const pt = g.scn.parts[0], a = g.order[g.turn], b = g.order.find((id) => id !== a), miss = pt.sites.find((u) => u !== pt.at);
    g.P[a].pos = miss; OM.apply(g, a, { a: "part", id: "h0", op: "search" });
    const va = OM.view(g, a).scn.parts.find((p) => p.id === "h0"), vb = OM.view(g, b).scn.parts.find((p) => p.id === "h0");
    ok(va.no.indexOf(miss) >= 0 && vb.no.length === 0 && va.at === null && vb.at === null, "不公開的搜查：只有搜的人知道結果，沒有人看得到答案");
    ok(JSON.stringify(OM.view(g, b)).indexOf("不在「") < 0, "不公開的搜查結果不會出現在別人的紀錄裡");
    g.P[a].did = {}; g.P[a].pos = pt.at; OM.apply(g, a, { a: "part", id: "h0", op: "search" });
    ok(pt.found === a && OM.view(g, b).scn.parts.find((p) => p.id === "h0").at === pt.at, "找到之後公開位置");
    ok(OM.view(g, b).scn.parts.find((p) => p.id === "h1").sites[0].u === pt.at, "後續的工作地點就是找到的地方");
  });
}

// ── 接上房間：電腦補位、時間到自動處理、存檔還原 ──
{
  let timers = [], T0 = 1e6;
  const opts = { mode: "omen", now: () => T0, schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; }, cancel: (h) => { h.done = true; } };
  const fire = () => { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } };
  const r = new Room("123456", opts);
  r.settings.bots = 3; r.settings.omenTheme = "tomb";
  r.addPlayer("真人"); r.start(r.players[0].id, []);
  const me = r.players[0].id, M = Room.modes.omen;
  ok(r.status === "playing" && r.ms.g.order.length === 4 && Object.keys(r.ms.botNames).length === 3, "1 個真人加 3 個電腦可以開局");
  // 開局先選角色：真人挑，電腦玩家等真人挑好再拿剩下的
  let v = M.view(r, me);
  ok(r.ms.g.phase === "pick" && v.step === "pick" && v.acts.length === Object.keys(OM.packs.tomb.chars).length && v.acts.every((a) => a.a === "choose"), "開局先進選角色，每個角色都可以選");
  const chA = v.acts[0].ch, chB = v.acts[1].ch;
  expectErr(() => r.act(me, "move", { t: "act", a: "move", dir: "N" }), "選角色的時候不能做別的動作");
  // 兩個真人的房間：先挑的人占住角色，另一個人不能挑同一個；沒挑的人時間到由系統分配
  {
    let tm = []; const o2 = { mode: "omen", now: () => T0, schedule: (ms, fn) => { const h = { ms, fn, done: false }; tm.push(h); return h; }, cancel: (h) => { h.done = true; } };
    const r2 = new Room("222222", o2); r2.settings.bots = 2; r2.settings.omenTheme = "tomb"; r2.addPlayer("甲"); r2.addPlayer("乙"); r2.start(r2.players[0].id, []);
    const [a, b] = r2.players.map((p) => p.id);
    r2.act(a, "choose", { t: "act", a: "choose", ch: chA });
    ok(r2.ms.g.phase === "pick" && M.view(r2, b).P[a].ch === chA && !M.view(r2, b).acts.some((x) => x.ch === chA), "別人挑走的角色，其他人不能再挑");
    expectErr(() => r2.act(b, "choose", { t: "act", a: "choose", ch: chA }), "挑別人已經選的角色會被擋下");
    r2.act(a, "choose", { t: "act", a: "choose", ch: chB });
    ok(M.view(r2, b).P[a].ch === chB && M.view(r2, b).acts.some((x) => x.ch === chA), "其他人還沒挑完之前可以改選，原本的角色會放出來");
    const live = tm.filter((t) => !t.done); ok(live.length === 1 && live[0].ms === M.PICK_SEC * 1000, "選角色只計時一次"); live[0].done = true; live[0].fn();
    const g2 = r2.ms.g, chs = g2.order.map((id) => g2.P[id].ch);
    ok(g2.phase === "explore" && g2.P[a].ch === chB && new Set(chs).size === 4, "時間到：沒挑的人由系統分配，角色不重複，遊戲開始");
  }
  r.act(me, "choose", { t: "act", a: "choose", ch: chA, cid: "c1", n: 0 });
  v = M.view(r, me);
  ok(r.ms.g.phase === "explore" && r.ms.g.P[me].ch === chA && new Set(r.ms.g.order.map((id) => r.ms.g.P[id].ch)).size === 4, "真人挑好之後電腦拿剩下的角色，遊戲開始");
  ok(v.me.id === me && v.me.sec && v.bots.bot1, "畫面資料有自己的私人目標和電腦名單");
  let n = 0, snapped = false;
  while (r.status === "playing" && n++ < 20000) {
    const g = r.ms.g, who = g.pending ? g.pending.pid : g.order[g.turn];
    // 照畫面實際送出的樣子：整包訊息（t 是訊息種類、還有傳送用的欄位），動作的對象改叫 tg
    if (who === me && n % 3) { const a = OM.bot(g, me) || { a: "end" }, d = { t: "act", a: a.a, cid: "c1", n: n }; for (const k in a) if (k !== "a") d[k === "t" ? "tg" : k] = a[k]; r.act(me, a.a, d); }
    else fire(); // 電腦的思考時間到；真人逾時也走這裡
    if (!snapped && r.ms.g.phase === "haunt") { snapped = true; r.ms = JSON.parse(JSON.stringify(r.ms)); } // 換房主時整局存成 JSON 再還原
  }
  // 各自爭勝的劇本沒有「某一方獲勝」的大字（big 是空的），結算畫面改列獲勝的人
  ok(r.status === "ended" && r.ms.final && (r.ms.final.big || Array.isArray(r.ms.final.winners)), "房間裡整局跑完，有結算資料");
  expectErr(() => { const r2 = new Room("1", opts); r2.addPlayer("甲"); r2.start(r2.players[0].id, []); r2.act(r2.players[0].id, "move", { dir: "S" }); }, "不合法的動作會回報錯誤，不會弄壞房間");
  // 直接用核心：不帶 pick 的 OM.create 照舊直接開局（模擬和產生器用這條路）
  ok(OM.create("tomb", seatsOf(3), {}).phase === "explore", "不帶 pick 時直接開局");
}
// 畫面檔在 node 裡不能執行，至少確認語法沒有錯（遊戲包裡一個語法錯誤，整包主題資料都載不進來）
{
  const fs = require("fs"), path = require("path");
  let err = null; try { new Function("window", fs.readFileSync(path.join(__dirname, "../src/omen/view.js"), "utf8")); } catch (e) { err = e; }
  ok(!err, "src/omen/view.js 語法正確" + (err ? "：" + err.message : ""));
}
console.log("omen 測試通過：" + passed + " 項");
