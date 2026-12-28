// 電腦玩家的思考時間：每一款可以加電腦的遊戲，電腦都要想一下才行動，而且整局玩得完。用法：bun test/think.test.js
const { Room } = require("../src/engine.js");
const fs = require("fs"), path = require("path"), SRC = path.join(__dirname, "../src");
for (const f of ["party", "cardgames", "tabletop", "mahjong", "island", "pandemic", "evolution", "fengsheng", "splendor", "azul", "heist", "mystery/mode"]) require(path.join(SRC, f + ".js"));
let n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log("✘ " + m); } }
// 最短的是「真人已經沒事可做」時電腦彼此之間（idle）：1.1 秒；房主選「快」時 0.88 秒
const SLOW = 1900; // 其他時候至少要想這麼久
// 跟在動作後面自動發生的事，不算電腦在行動
const AUTO = /補花|死亡|獲勝|贏得|摸 \d+ 張牌|抽取 \d+ 張牌|（[^）]+・[^）]+）|流局|達到 \d+ 分|貴族|排好牌|滅絕|滿了|【識破】|胡|莊家|分給鄰居|時間到|從檔案櫃抽|完成任務/;
function play(mode, set, MIN) {
  let t = 1e6, q = [], early = [], timers = [], count = 0, last = { who: "", t };
  const r = new Room("1234", { mode, now: () => t, schedule: (ms, fn) => { const it = { at: t + ms, fn }; q.push(it); return it; }, cancel: (h) => { q = q.filter((x) => x !== h); } });
  const ids = ["甲", "乙"].map((x) => r.addPlayer(x).id);
  Object.assign(r.settings, { bots: 2, questions: 2 }, set);
  const st = r.setTimer.bind(r), al = r.addLog.bind(r);
  r.setTimer = (ms, kind, at) => { if (/bot/.test(kind)) timers.push(ms); return st(ms, kind, at); };
  r.addLog = (s) => { const m = /^(🤖\S{2})/.exec(s), who = m ? m[1] : "人"; if (m && who !== last.who) { count++; if (t - last.t < MIN && !AUTO.test(s)) early.push((t - last.t) + "ms " + s.slice(0, 40)); } last = { who, t }; return al(s); };
  r.start(ids[0], []);
  let steps = 0, bots = JSON.stringify(r.ms || {}).includes('"bot1"') || (r.ms && r.ms.banker === "cpu") || (r.ms && r.ms.mode === "cpu");
  while (q.length && steps++ < 20000 && r.status === "playing") { q.sort((a, b) => a.at - b.at); const it = q.shift(); t = Math.max(t, it.at); it.fn(); }
  return { r, early, timers, count, bots, left: q.length };
}
const modes = Object.keys(Room.modes).filter((m) => !Room.modes[m].needsSongs);
const found = [];
for (const mode of modes) for (const set of mode === "evolution" ? [{}, { evPlay: "turns" }] : [{}]) for (let g = 0; g < 4; g++) {
  const pace = ["normal", "fast", "deep", "slow"][g], MIN = pace === "fast" ? 850 : 1100; let x; try { x = play(mode, Object.assign({ botPace: pace }, set), MIN); } catch (e) { if (e.name === "GameError" || /至少|需要/.test(e.message)) break; throw e; }
  if (!x.bots) break;
  const nm = Room.modes[mode].name + (set.evPlay ? "（輪流出）" : "");
  if (!found.includes(nm)) found.push(nm);
  ok(x.r.status === "ended", nm + "：有電腦的牌局玩得完，不會卡住（" + x.r.status + "，" + (x.r.ms && x.r.ms.step) + "）");
  ok(!x.timers.length || Math.min(...x.timers) >= MIN, nm + "（" + pace + "）：電腦每次至少想 " + MIN / 1000 + " 秒（最短 " + Math.min(...x.timers) + "）");
  ok(!x.early.length, nm + "：沒有一下子就出手的電腦 " + x.early.slice(0, 3).join("／"));
}
ok(found.length >= 14, "有電腦玩家的遊戲都測到了（" + found.length + " 款：" + found.join("、") + "）");
// 不可以再有寫死在各遊戲裡的短時間
for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith(".js"))) {
  const bads = fs.readFileSync(path.join(SRC, f), "utf8").split("\n").filter((l) => /setTimer\(\s*\d+[^,]*Math\.random[^,]*,\s*"p_[a-z_]*bot/.test(l) || /AZ\.bot|SP\.bot|FS\.bot\b/.test(l));
  ok(!bads.length, f + "：電腦的思考時間要用 room.think(…)：" + (bads[0] || "").trim().slice(0, 90));
}
{ const r = new Room("1", { mode: "azul" }); for (const k of ["board", "card", "small", "hunt", "pick", "plan", "fsPlay", "fsNext", "fsPass", "fsReact", "fsDeny"]) { let lo = 1e9; for (let i = 0; i < 800; i++) lo = Math.min(lo, r.think(k)); ok(lo >= SLOW, "思考時間 " + k + " 至少 1.9 秒（" + lo + "）"); } }
// 房主選電腦的思考時間
{
  const mk = (mode, bots) => { const r = new Room("1", { mode, now: () => 1e6, schedule: () => 0, cancel: () => {} }); const a = r.addPlayer("甲").id; r.settings.bots = bots; return { r, a }; };
  const avg = (r, k) => { let s = 0; for (let i = 0; i < 3000; i++) s += r.think(k); return s / 3000; };
  const { r } = mk("fengsheng", 4), base = avg(r, "fsPlay");
  for (const [v, x] of [["fast", 0.6], ["slow", 1.6], ["deep", 2.4], ["normal", 1]]) { r.setPace(v); ok(Math.abs(avg(r, "fsPlay") / base - x) < 0.05, "思考時間 " + v + " 是普通的 " + x + " 倍"); ok(r.paceView().v === v && r.paceView().hi >= r.paceView().lo, "等待室寫得出大約幾秒 " + v); }
  let e = ""; try { r.setPace("constructor"); } catch (x) { e = x.message; } ok(/沒有這種速度/.test(e), "亂填的速度不收");
  r.setPace("deep"); const i0 = avg(r, "idle"); r.setPace("normal"); ok(Math.abs(i0 / avg(r, "idle") - 1) < 0.05, "真人沒事可做時，選很慢也不會讓大家乾等更久");
  // 風聲：不管選多快多慢、什麼個性，「要不要截獲」都比「收不收」早決定；識破不會超過 6 秒
  const M = Room.modes.fengsheng, F = fs.readFileSync(path.join(SRC, "fengsheng.js"), "utf8");
  const us = [...F.matchAll(/ u: (-?[\d.]+), g:/g)].map((m) => Number(m[1])); ok(us.length >= 6, "讀得到電腦的個性");
  for (const v of ["fast", "normal", "slow", "deep"]) { r.setPace(v); let rx = 0, ps = 1e9; for (let i = 0; i < 3000; i++) { rx = Math.max(rx, Math.min(9000, r.think("fsReact"))); ps = Math.min(ps, r.think("fsPass") * (1 - 0.2 * Math.max(...us))); } ok(rx < ps, "風聲 " + v + "：截獲先於收情報（" + rx + " < " + Math.round(ps) + "）"); }
  // 玩到一半改：正在想的那一步也跟著變
  let g; for (let i = 0; i < 80; i++) { g = mk("azul", 3); g.r.start(g.a, []); if (String(g.r.ms.turn).startsWith("bot")) break; }
  const left = g.r.timerEndsAt - 1e6; g.r.setPace("fast"); ok(Math.abs((g.r.timerEndsAt - 1e6) / left - 0.6) < 0.02 && g.r.timerKind === "p_bot", "玩到一半改快，正在想的那一步也變快"); ok(g.r.view(g.a).botPace.on, "有電腦的牌局才顯示調整");
  const h = mk("azul", 0); h.r.addPlayer("乙"); h.r.start(h.a, []); const tl = h.r.timerEndsAt; h.r.setPace("deep"); ok(!h.r.view(h.a).botPace.on && h.r.timerEndsAt === tl, "沒有電腦就不顯示，真人的倒數不受影響");
  const b = mk("blackjack", 0); b.r.start(b.a, []); ok(b.r.view(b.a).botPace.on, "電腦當莊家也可以調");
  const snap = JSON.parse(JSON.stringify(g.r.snapshot())), r2 = new Room("1", { mode: "azul", now: () => 1e6, schedule: () => 0, cancel: () => {} }); r2.restore(snap, []); ok(r2.paceView().v === "fast", "換房主後設定還在");
}
// 還有真人要餵物種時不可以用快的那種
{ const r = new Room("1", { mode: "evolution", now: () => 1e6, schedule: () => 0, cancel: () => {} }); const a = r.addPlayer("甲").id; r.settings.bots = 2; r.start(a, []); const ms = r.ms, M = Room.modes.evolution, b = ms.order.find((x) => x.startsWith("bot")); ms.step = "feed"; ms.hole = 9; ms.turn = b; let lo = 1e9, hi = 0;
  for (let i = 0; i < 200; i++) { M.turnTimer(r, 60); lo = Math.min(lo, r.timerEndsAt - 1e6); } ok(lo >= SLOW, "演化論：你的物種還餓著，電腦照常思考（" + lo + "）");
  ms.P[a].sp.forEach((s) => { s.food = s.pop; }); for (let i = 0; i < 200; i++) { M.turnTimer(r, 60); hi = Math.max(hi, r.timerEndsAt - 1e6); } ok(hi <= 1600, "演化論：你的物種都吃飽了，電腦快一點（" + hi + "）"); }
// 畫面：電腦在想的時候看得出來，換人就沒有
{ const r = new Room("1", { mode: "azul", now: () => 1e6, schedule: () => 0, cancel: () => {} }); const a = r.addPlayer("甲").id; r.settings.bots = 3; r.start(a, []); const isBot = String(r.ms.turn).startsWith("bot"); ok(r.view(a).botTime === isBot, "畫面知道現在是不是電腦在想"); }
{ const r = new Room("1", { mode: "azul", thinkScale: 0.5 }); let lo = 1e9; for (let i = 0; i < 500; i++) lo = Math.min(lo, r.think("board")); ok(lo >= 1600 && lo < 2000, "測試站可以調快"); }
console.log(bad ? "失敗 " + bad + " 項" : "全部通過：" + n + " 項檢查（" + found.length + " 款有電腦玩家）");
process.exit(bad ? 1 : 0);
