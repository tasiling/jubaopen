// 演化論的平衡量測：讓電腦自動對打很多局，量出每個特性的強弱和整局的節奏。
// 用法：bun tools/evolution_sim.js [人數=3] [局數=3000]
//   「特性強弱」的量法：每局隨機送一個人一個特性（第 1 回合裝在他的物種上），看他的勝率比平均高多少。
const path = require("path");
const { Room } = require(path.join(__dirname, "../src/engine.js"));
const X = require(process.env.EV_ENGINE || path.join(__dirname, "../src/evolution.js"));
const M = Room.modes.evolution, TR = X.EV_TRAITS;
const opts = { mode: "evolution", now: () => 1e6, schedule: () => ({}), cancel() {} };

function play(seats, hook) {
  const r = new Room("1", opts);
  r.addLog = () => {}; r.settings.bots = seats - 1; r.addPlayer("h"); r.start(r.players[0].id, []);
  const ms = r.ms, out = { hunts: 0, dead: 0, starve: 0, hurt: 0, left: [], used: {}, food: {}, mid: null, feeds: 0, carnHunt: 0, demand: 0, ate: 0 };
  let rd = 0, guard = 0;
  if (hook) hook(ms);
  while (r.status === "playing") {
    if (guard++ > 8000) throw new Error("卡住：" + ms.step);
    if (ms.round !== rd) {
      rd = ms.round;
      if (rd > 1) { ms.report.forEach((x) => { out.hunts += x.hunt; out.dead += x.dead; out.starve += x.starve; out.hurt += x.hurt; }); out.left.push(ms.hole); }
      if (rd === 4) out.mid = ms.order.slice().sort((a, b) => M.score(ms, b) - M.score(ms, a))[0];
    }
    if (ms.step === "food") { ms.order.forEach((p) => { if (!ms.P[p].food) M.botFood(r, p); }); if (ms.step === "food") M.toPlay(r); }
    else if (ms.step === "play") { if (ms.turns) M.botPlay(r, ms.turn); else { ms.order.forEach((p) => { if (!ms.P[p].done) M.botPlay(r, p); }); M.toFeed(r); } if (ms.step === "feed") count(ms, out); }
    else if (ms.step === "feed") { out.feeds++; M.botFeed(r, ms.turn); }
  }
  ms.report.forEach((x) => { out.hunts += x.hunt; out.dead += x.dead; out.starve += x.starve; out.hurt += x.hurt; });
  out.ms = ms; out.rounds = ms.round; out.left.push(ms.hole);
  out.sc = {}; ms.order.forEach((p) => { out.sc[p] = M.score(ms, p); });
  const top = Math.max(...ms.order.map((p) => out.sc[p])), W = ms.order.filter((p) => out.sc[p] === top);
  out.win = {}; W.forEach((p) => { out.win[p] = 1 / W.length; });
  return out;
}
function count(ms, out) {
  ms.order.forEach((p) => ms.P[p].sp.forEach((s) => {
    if (M.eatsPlant(s)) out.demand += s.pop;
    s.traits.forEach((x) => { const k = p + "|" + x.t; out.used[k] = (out.used[k] || 0) + 1; });
  }));
}
function stats(seats, N) {
  const S = { rounds: 0, avg: 0, top: 0, gap: 0, feeds: 0, hunts: 0, dead: 0, starve: 0, left: 0, sp: 0, food: 0, pop: 0, trait: 0, lead: 0, leadN: 0, species: 0, pondR: 0, demand: 0 };
  const seat = Array(seats).fill(0), use = {}, cw = [0, 0], nw = [0, 0];
  for (let i = 0; i < N; i++) {
    const o = play(seats), ms = o.ms, v = ms.order.map((p) => o.sc[p]).sort((a, b) => b - a);
    S.rounds += o.rounds; S.avg += v.reduce((a, b) => a + b, 0) / seats; S.top += v[0]; S.gap += v[0] - v[1]; S.feeds += o.feeds; S.hunts += o.hunts; S.dead += o.dead; S.starve += o.starve;
    S.left += o.left.reduce((a, b) => a + b, 0) / o.left.length; S.demand += o.demand;
    ms.order.forEach((p, k) => {
      const q = M.parts(ms, p), w = o.win[p] || 0;
      S.food += q.food; S.pop += q.pop; S.trait += q.trait; S.species += ms.P[p].sp.length; seat[k] += w;
      const c = (o.used[p + "|carnivore"] || 0) >= 2 ? cw : nw; c[0] += w; c[1]++;
      Object.keys(TR).forEach((t) => { const n = o.used[p + "|" + t]; if (n) { const u = (use[t] = use[t] || [0, 0, 0]); u[0] += w; u[1]++; u[2] += n; } });
    });
    if (o.mid) { S.leadN++; S.lead += o.win[o.mid] || 0; }
  }
  const f = (x, d) => (x / N).toFixed(d == null ? 1 : d), pc = (a, b) => Math.round((100 * a) / Math.max(1, b)) + "%";
  console.log(`── ${seats} 人，${N} 局 ──`);
  console.log(`回合 ${f(S.rounds)}｜平均 ${f(S.avg)} 分，贏家 ${f(S.top)}，領先第二名 ${f(S.gap)}｜食物 ${f(S.food / seats)}、族群 ${f(S.pop / seats)}、特性 ${f(S.trait / seats)}｜最後每人 ${f(S.species / seats)} 個物種`);
  console.log(`每回合：獵捕 ${(S.hunts / S.rounds).toFixed(2)} 次、滅絕 ${(S.dead / S.rounds).toFixed(2)} 個、餓死 ${(S.starve / S.rounds).toFixed(2)}、輪流餵 ${(S.feeds / S.rounds).toFixed(1)} 次、剩下 ${f(S.left)} 個植物`);
  console.log(`座位勝率 ${seat.map((x) => pc(x, N)).join(" ")}｜第 4 回合領先的人最後贏 ${pc(S.lead, S.leadN)}（隨便猜是 ${pc(1, seats)}）`);
  console.log(`養肉食的人（至少 2 回合）：占 ${pc(cw[1], cw[1] + nw[1])}，勝率 ${pc(cw[0], cw[1])}；沒養的 ${pc(nw[0], nw[1])}`);
  return use;
}
function power(seats, N) {
  const out = [];
  Object.keys(TR).forEach((t) => {
    let w = 0, d = 0;
    for (let i = 0; i < N; i++) {
      let who;
      const o = play(seats, (ms) => { who = ms.order[Math.floor(Math.random() * seats)]; ms.P[who].sp[0].traits.push({ id: "gift", t: t, f: 0 }); });
      w += o.win[who] || 0;
      const rest = o.ms.order.filter((p) => p !== who).reduce((a, p) => a + o.sc[p], 0) / (seats - 1);
      d += o.sc[who] - rest;
    }
    out.push([t, (100 * w) / N - 100 / seats, d / N]);
  });
  return out;
}
module.exports = { play, stats, power, M, X, Room };
if (require.main === module) {
  const seats = Number(process.argv[2]) || 3, N = Number(process.argv[3]) || 3000;
  const use = stats(seats, N), pw = power(seats, Math.ceil(N / 2)).sort((a, b) => b[1] - a[1]);
  console.log("特性（送一張之後勝率多多少、比對手多幾分；電腦用過它的人的勝率、平均幾回合在場）");
  pw.forEach(([t, w, d]) => { const u = use[t] || [0, 1, 0]; console.log(`  ${TR[t].n}\t${w >= 0 ? "+" : ""}${w.toFixed(1)}%\t${d >= 0 ? "+" : ""}${d.toFixed(1)} 分\t用過的勝率 ${Math.round((100 * u[0]) / u[1])}%\t每局 ${(u[2] / N).toFixed(1)} 回合`); });
}
