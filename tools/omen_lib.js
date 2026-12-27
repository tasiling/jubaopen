// 異變奇談：模擬對局的共用程式（tools/omen_sim.js、tools/omen_gen.js、test/omen.test.js 都用它）
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "../src");
const OM = require(path.join(SRC, "omen.js"));
require(path.join(SRC, "omen/parts.js"));
require(path.join(SRC, "omen/bot.js"));
// 主題包：src/omen/<主題>.js，另外有 .scn.js（劇本）和 .text.js（文字）就一起載入
for (const f of fs.readdirSync(path.join(SRC, "omen")).sort()) {
  if (!/^[a-z0-9]+\.js$/.test(f) || f === "parts.js" || f === "bot.js" || f === "view.js") continue; // view.js 是畫面，只在瀏覽器裡用
  require(path.join(SRC, "omen", f));
  for (const ext of [".scn.js", ".text.js"]) { const p = path.join(SRC, "omen", f.replace(/\.js$/, ext)); if (fs.existsSync(p)) require(p); }
}

function seatsOf(n) { return Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "玩家" + (i + 1) })); }
// 電腦打完一局。回傳 { g, hauntRound（第幾輪發生轉折）, stuck }
function play(theme, n, opts) {
  const g = OM.create(theme, seatsOf(n), opts || {});
  let steps = 0, hauntRound = null;
  while (g.phase !== "over") {
    if (steps++ > 30000) return { g, hauntRound, stuck: true };
    if (hauntRound === null && g.phase === "haunt") hauntRound = g.round;
    const who = g.pending ? g.pending.pid : g.order[g.turn];
    OM.apply(g, who, OM.bot(g, who) || { a: "end" });
  }
  return { g, hauntRound, stuck: false };
}
// 同一個劇本、同樣人數打很多局，回傳統計
function batch(theme, scn, n, N, seed0) {
  const all = OM.scn[theme]; let saved = null;
  if (scn && typeof scn === "object") { saved = all.slice(); OM.scenarios(theme, [scn]); }
  const S = { N: 0, stuck: 0, win: {}, hr: 0, er: 0, dead: 0, limit: 0 };
  try {
    for (let i = 0; i < N; i++) {
      const r = play(theme, n, { seed: (seed0 || 1) * 100003 + i * 7919 + n, force: scn ? (typeof scn === "object" ? scn.id : scn) : null });
      if (r.stuck) { S.stuck++; continue; }
      const g = r.g, side = g.result.side || "none";
      S.N++; S.win[side] = (S.win[side] || 0) + 1; S.hr += g.hr; S.er += r.hauntRound || 0;
      S.dead += g.order.filter((id) => !g.P[id].alive).length;
      if (/仍未分出勝負/.test(g.result.why || "")) S.limit++;
    }
  } finally { if (saved) OM.scenarios(theme, saved); }
  const d = Math.max(1, S.N);
  return { N: S.N, stuck: S.stuck, rate: (side) => (S.win[side] || 0) / d, win: S.win, hr: S.hr / d, er: S.er / d, dead: S.dead / d, limit: S.limit / d };
}
module.exports = { OM, play, batch, seatsOf, SRC };
