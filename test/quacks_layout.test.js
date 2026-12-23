// 用法：node test/quacks_layout.test.js
// 用實際 view 模組測試各版面及遊戲階段，不需要 Firebase。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.join(__dirname, "..");
const ctx = vm.createContext({
  window: { addEventListener() {} },
  document: { getElementById: () => ({}), addEventListener() {}, activeElement: null },
  Image: function () {}, setInterval() {}, setTimeout() {}, clearTimeout() {},
  innerWidth: 1280, innerHeight: 720,
});
ctx.localStorage = { getItem: () => null, setItem() {} };
vm.runInContext(fs.readFileSync(path.join(root, "src/hall/avatars.js"), "utf8") + ";var MK_AV = window.MK_AV;", ctx); // 玩家頭像
for (const file of ["data.js", "view.js"]) vm.runInContext(fs.readFileSync(path.join(root, "src/quacks", file), "utf8"), ctx);
const K = ctx.window.MK_QUACKS, view = ctx.window.MK_VIEWS.quacks;
assert.deepEqual(Object.keys(K.lay), ["p"]);
assert.deepEqual(Object.keys(K.link), ["p"]);
assert.deepEqual(Object.keys(K.fl), ["p"]);
assert.equal(K.lay.p.length, 54); // 第 0 格水滴和 53 格路徑
const player = { start: 1, drop: 1, rats: 0, white: 3, ruby: 1, vp: 10, flask: true, pot: [{ chip: "o1", at: 2 }, { chip: "w3", at: 5 }], bagN: 7 };
const result = { space: 6, coins: 6, vp: 1, events: [] };
const state = { me: "a", hostId: "a", gid: "test", code: "8518", status: "playing", players: [{ id: "a", name: "小琪" }, { id: "b", name: "阿福" }], intro: {ready: []} };
const P = { me: { flask: true, lastWhite: true, ruby: 1, eval: result }, order: ["a", "b"], players: { a: player, b: {...player, pot: [{chip: "g1", at: 3}], vp: 5} }, roundNo: 5, rounds: 9, boom: 7, fortune: "風平浪靜", col: {o:"南瓜", w:"櫻桃炸彈", g:"蜘蛛", b:"烏鴉頭骨", r:"毒蘑菇", y:"曼德拉草", p:"紫色", k:"黑色"}, price: {}, unlock: {}, result: { a: result, b: result }, pot: Array.from({ length: 54 }, (_, i) => ({ coin: i, vp: 0, ruby: i % 4 === 1 })) };
state.party = P;
ctx.window.MK_UI = { S: () => state, N: id => id === "a" ? "小琪" : "阿福", esc: String, volPct: () => 70, now: Date.now, render() {} };
const pots = html => [...html.matchAll(/<div class="qk-pot [\s\S]*?<\/svg>/g)].map(m => m[0]);
function verify(html, count, label) {
  const actual = pots(html);
  assert.equal(actual.length, count, label);
  for (const pot of actual) {
    assert.match(pot, /data-l="p"/, label);
    assert.ok(pot.includes('d="' + K.link.p + '"'), label + "：連線");
    assert.ok(pot.includes('href="#qkfl" x="' + K.fl.p[0][0] + '" y="' + K.fl.p[0][1] + '"'), label + "：藍花");
  }
  return actual;
}
for (const [w, h] of [[1280, 720], [844, 390], [390, 844], [768, 1024]]) {
  ctx.innerWidth = w; ctx.innerHeight = h;
  const sideBySide = w > h * 1.15;
  view.reset(); state.status = "playing"; P.step = "brew"; player.boom = false; player.done = false;
  verify(view.intro(), sideBySide ? 1 : 0, "開場");
  const [live] = verify(view.view(P), 1, "煮藥");
  for (const c of player.pot) assert.ok(live.includes('transform="translate(' + K.lay.p[c.at].join(" ") + ')"'), "材料格位");
  assert.ok(live.includes('transform="translate(' + K.lay.p[6].join(" ") + ') scale(1.16)"'), "結算格位");
  view.click("sheet", "pot:b"); const inspected = verify(view.view(P), 2, "觀看別人");
  assert.ok(inspected[1].includes('transform="translate(' + K.lay.p[3].join(" ") + ')"'), "別人的材料格位");
  view.click("sheet", "");
  player.boom = player.done = true; assert.match(verify(view.view(P), 1, "爆鍋")[0], /k-p boom/);
  P.step = "buy"; verify(view.view(P), sideBySide ? 1 : 0, "進貨");
  state.status = "ended"; P.step = "over"; verify(view.view(P), sideBySide ? 1 : 0, "排名");
  view.click("sheet", "pot:b"); verify(view.view(P), sideBySide ? 2 : 1, "排名查看鍋");
  console.log(w + "×" + h + " 開場、煮藥、爆鍋、進貨、排名、查看鍋一致");
}
