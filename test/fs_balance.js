// 風聲平衡模擬：全部由電腦對打，列出陣營、神秘人任務、角色的勝率。改了角色或任務後跑一次，看有沒有人太強或太弱
// 用法：bun test/fs_balance.js [每種人數跑幾局] [easy|hard]
const repo = __dirname + "/..", N = Number(process.argv[2] || 3000);
const { Room } = require(repo + "/src/engine.js"); const X = require(repo + "/src/fengsheng.js"); const M = Room.modes.fengsheng;
let ults = {}; const ou = M.ult; if (ou) M.ult = function (r, p, d) { const c = r.ms.char[p]; ults[c] = (ults[c] || 0) + 1; return ou.call(this, r, p, d); };
const ore = M.rescue; M.rescue = function (r, p, y) { if (y) ults.doctor = (ults.doctor || 0) + 1; return ore.call(this, r, p, y); };
function play(n, split) {
  let q = [], T = 1e6;
  const r = new Room("1", { mode: "fengsheng", now: () => T, schedule: (ms, fn) => { const h = { t: T + ms, fn, done: false }; q.push(h); return h; }, cancel: h => { h.done = true; } });
  r.settings.bots = n - 1; r.settings.fsBotLv = process.argv[3] || "hard"; if (split) r.settings.fsSplit = split;
  r.addPlayer("A"); const me = r.players[0].id; r.start(me, []); r.players[0].left = true;
  const ms = r.ms; if (!ms.char[me]) M.act(r, me, "pickChar", { c: ms.opts[me][Math.floor(Math.random() * 2)] });
  let g = 0;
  while (ms.step !== "over" && g++ < 20000) { q = q.filter(h => !h.done); if (!q.length) break; q.sort((a, b) => a.t - b.t); const h = q.shift(); h.done = true; T = h.t; h.fn(); }
  return { ms, stuck: ms.step !== "over" };
}
const pct = (a, b) => b ? (100 * a / b).toFixed(1) : "-", C = {}, O = {}, MT = {};
const only = (process.argv[4] || "").split(",").filter(Boolean); // 第三個參數：只跑哪幾種人數
for (const [n, sp] of [[3], [4], [4, "teams"], [5], [6], [7]].filter((x) => !only.length || only.includes(x.join("")))) {
  let w3 = { R: 0, B: 0, G: 0 }, oth = 0, six = 0, stuck = 0, turns = [], dead = 0, mis = {};
  for (let i = 0; i < N; i++) {
    const { ms, stuck: s } = play(n, sp); if (s) { stuck++; continue; }
    const w = ms.winners || [], tx = ms.last.text;
    if (/收齊 3 張/.test(tx)) w3[ms.id[w[0]]]++; else if (/是神秘人，/.test(tx)) { w3.G++; if (/收集到/.test(tx)) six++; } else oth++;
    turns.push(ms.turnNo); dead += ms.order.filter(p => !ms.alive[p]).length;
    ms.order.forEach(p => { const c = ms.char[p], key = n + (sp || "") + ms.id[p], win = w.includes(p); C[c] = C[c] || { n: 0, w: 0, k: {} }; C[c].n++; C[c].w += win; O[key] = O[key] || { n: 0, w: 0 }; O[key].n++; O[key].w += win; C[c].k[key] = (C[c].k[key] || 0) + 1;
      const m = ms.id[p] === "G" && c; if (m) { mis[m] = mis[m] || [0, 0]; mis[m][0]++; mis[m][1] += win; } });
  }
  turns.sort((a, b) => a - b); const ng = N - stuck, o = f => O[n + (sp || "") + f] ? pct(O[n + (sp || "") + f].w, O[n + (sp || "") + f].n) : "-";
  console.log(`${n}人${sp || ""} 局勝 紅${pct(w3.R, ng)} 藍${pct(w3.B, ng)} 神${pct(w3.G, ng)} 他${pct(oth, ng)} | 單人 紅${o("R")} 藍${o("B")} 神${o("G")} | 卡${stuck} 回合${turns[ng >> 1]}(${turns[ng / 10 | 0]}-${turns[ng * .9 | 0]}) 死${(dead / ng).toFixed(2)} 集滿真情報${pct(six, ng)}`);
  if (Object.keys(mis).length) console.log("   " + Object.keys(X.FS_MISSIONS).map(m => X.FS_CHARS[m].n + " " + (mis[m] ? pct(mis[m][1], mis[m][0]) : "-")).join("  "));
}
console.log("角色：勝率差 / 每局絕招次數");
console.log(Object.entries(C).map(([c, v]) => { let e = 0; for (const k in v.k) e += v.k[k] * O[k].w / O[k].n; return [c, (v.w - e) / v.n * 100, (ults[c] || 0) / v.n]; }).sort((a, b) => b[1] - a[1]).map(x => X.FS_CHARS[x[0]].n + " " + (x[1] > 0 ? "+" : "") + x[1].toFixed(1) + " / " + x[2].toFixed(2)).join("\n"));
