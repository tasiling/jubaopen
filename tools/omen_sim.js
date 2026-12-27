// 異變探險：模擬對局，看劇本的勝率和節奏；也可以印出一整局的對局紀錄
// 用法：
//   node tools/omen_sim.js tomb                    每個劇本、每種人數各打 100 局，列出勝率
//   node tools/omen_sim.js tomb tomb-05 4 300      指定劇本、人數、局數
//   node tools/omen_sim.js tomb tomb-05 4 log 7    印出一局完整的對局紀錄（最後一個數字是種子）
const { OM, batch, play } = require("./omen_lib.js");
const [theme = "tomb", id, n, N, seed] = process.argv.slice(2);
const P = OM.packs[theme], list = (OM.scn[theme] || []).filter((s) => !id || s.id === id);
if (!P || !list.length) { console.error("找不到主題或劇本"); process.exit(1); }
if (N === "log") {
  const r = play(theme, Number(n) || 4, { seed: Number(seed) || 1, force: id }), g = r.g, v = OM.view(g, g.order[0]);
  console.log("主題：" + P.name + "｜劇本：" + id + "「" + (P.text["scn." + id + ".title"] || "") + "」｜" + g.order.length + " 人");
  console.log("角色：" + g.order.map((p) => g.P[p].name + "＝" + P.chars[g.P[p].ch].n + "（" + P.chars[g.P[p].ch].job + "）").join("、"));
  console.log("");
  g.log.forEach((l) => console.log((l.to ? "〔只有 " + l.to.map((p) => g.P[p].name).join("、") + " 看得到〕" : "") + l.x));
  console.log("\n各方目標：");
  Object.keys(v.scn.goals).forEach((s) => console.log("・" + P.sides[s] + "：" + v.scn.goals[s]));
  console.log("\n個人結局：");
  g.order.forEach((p) => { const e = g.result.ends[p]; console.log("・" + g.P[p].name + "（" + P.chars[e.ch].n + "）" + (e.alive ? "" : "〔倒下〕") + (e.out ? "〔已離開〕" : "") + "：" + P.text[e.text]); });
} else {
  list.forEach((s) => {
    const row = [];
    for (let k = s.seats[0]; k <= s.seats[1]; k++) { if (n && Number(n) !== k) continue; const r = batch(theme, s.id, k, Number(N) || 100, 9), side = s.kind === "ffa" ? "S" : "H"; row.push(k + " 人 " + Math.round(r.rate(side) * 100) + "%（" + r.hr.toFixed(1) + " 輪" + (r.stuck ? "，卡住 " + r.stuck : "") + "）"); }
    console.log(s.id + " " + (P.text["scn." + s.id + ".title"] || "") + "：" + row.join("  "));
  });
}
