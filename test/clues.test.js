// 用法：bun test/clues.test.js
// 13道線索：交接包的 clues.csv、畫面資料 data.js、遊戲引擎三份內容必須一致；30 張插畫都在，而且夠小、沒有混進點陣圖或文字
const fs = require("fs"), path = require("path");
const { Room } = require("../src/engine.js"); require("../src/tabletop.js");
global.window = {}; require("../src/clues/data.js");
const K = window.MK_CLUES, art = path.join(__dirname, "../src/clues/art");
let passed = 0; function ok(c, m) { if (!c) throw new Error("失敗：" + m); passed++; }
const rows = fs.readFileSync(path.join(__dirname, "clues.csv"), "utf8").replace(/^﻿/, "").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
ok(rows.length === 30, "對照表 30 張");
const T = { 人物: "P", 地點: "L", 兇器: "W" };
const seen = new Set();
for (const [col, hex, type, name, cat, file] of rows) {
  const i = K.colors.findIndex((c) => c.n === col), id = T[type] + i, d = K.get(id);
  ok(i >= 0 && K.colors[i].c.toUpperCase() === hex.toUpperCase(), col + " 的色碼一致");
  ok(d.n === name && K.cat[d.k] === cat && d.art + ".svg" === file, id + " " + name + "：牌名、分類、圖檔一致");
  seen.add(id);
}
ok(seen.size === 30, "30 個牌號都不重複");
// 引擎下發的牌名和分類
const r = new Room("1234", { mode: "clues13", now: () => 1e6, schedule: () => ({}), cancel: () => {} });
for (let i = 0; i < 6; i++) r.addPlayer("玩家" + i);
r.start(r.players[0].id, []);
const v = Room.modes.clues13.view(r, r.players[0].id);
for (const t of "PLW") v.cards[t].forEach((c, i) => ok(c[0] === K.get(t + i).n && c[1] === K.get(t + i).k, "引擎 " + t + i + " 和畫面一致"));
v.colors.forEach((c, i) => ok(c[0] === K.colors[i].n, "引擎色名一致：" + c[0]));
// 圖檔
let total = 0; const shapes = new Set();
for (const id of seen) {
  const s = fs.readFileSync(path.join(art, K.get(id).art + ".svg"), "utf8"); total += Buffer.byteLength(s);
  ok(!/<image|<text|data:image|<script|href="http/.test(s), K.get(id).n + "：純向量、沒有文字或外部資源");
  // 人物圖同色的色塊合併在同一條路徑裡，所以數「色塊」，不是數標籤
  const blocks = (s.match(/<(rect|circle|ellipse|polygon|use)\b/g) || []).length + (s.match(/ d="[^"]*"/g) || []).join("").replace(/[^Mm]/g, "").length;
  ok(blocks >= 12, K.get(id).n + "：是完整插畫，不是簡單圖示（" + blocks + " 個色塊）"); shapes.add(s);
}
ok(shapes.size === 30, "30 張圖都不一樣");
for (const f of fs.readdirSync(art).filter((f) => /^back/.test(f))) total += fs.statSync(path.join(art, f)).size;
ok(total < 1e6, "圖檔合計小於 1,000,000 位元組");
console.log("13道線索資料與圖檔：" + passed + " 項通過，圖檔合計 " + total + " 位元組");
