// 異變奇談：劇情文字的匯出與匯入（方便整批交給別的 AI 或自己修改）
// 用法：
//   node tools/omen_text.js export tomb [輸出檔]        匯出成純文字，預設 dev/omen-tomb-text.txt
//   node tools/omen_text.js export tomb 輸出檔 scn.     只匯出代號開頭是 scn. 的（劇本文字）
//   node tools/omen_text.js import tomb 改好的檔案       寫回 src/omen/tomb.text.js
//   node tools/omen_text.js check tomb                  檢查有沒有缺文字的代號
// 純文字檔的格式：一行「### 代號」，下面接這個代號的文字（可以多行），空一行再接下一個。
// 改文字時不要動「### 代號」那一行；匯入時代號對不上的會列出來、不會寫進去。
const fs = require("fs"), path = require("path");
const { OM, SRC } = require("./omen_lib.js");
const [cmd, theme, file, prefix] = process.argv.slice(2);
const P = OM.packs[theme];
if (!P || ["export", "import", "check"].indexOf(cmd) < 0) { console.error("用法見檔案開頭"); process.exit(1); }
const textFile = path.join(SRC, "omen", theme + ".text.js");

// 遊戲會用到哪些代號
function wanted() {
  const ids = [];
  Object.keys(P.events).forEach((k) => { ids.push("ev." + k); (function walk(fx) { (fx || []).forEach((e) => { if (e.choice) e.choice.forEach((c) => { ids.push(c.t); walk(c.do); }); if (e.check) e.check.vs.forEach((v) => walk(v[1])); if (e.say) ids.push(e.say); }); })(P.events[k].fx); });
  Object.keys(P.tiles).forEach((k) => ids.push("tile." + k));
  Object.keys(P.chars).forEach((k) => { ids.push("ch." + k); (P.chars[k].sec || []).forEach((s) => ids.push("sec." + s.id, "sec." + s.id + ".yes", "sec." + s.id + ".no")); });
  (OM.scn[theme] || []).forEach((s) => ids.push("scn." + s.id + ".title", "scn." + s.id + ".premise"));
  return ids;
}
if (cmd === "check") {
  const miss = wanted().filter((id) => !P.text[id]);
  console.log(miss.length ? "缺文字的代號（" + miss.length + "）：\n" + miss.join("\n") : "文字齊全，共 " + Object.keys(P.text).length + " 段");
  process.exit(miss.length ? 1 : 0);
}
if (cmd === "export") {
  const out = file || path.join(__dirname, "../dev/omen-" + theme + "-text.txt");
  const keys = Object.keys(P.text).filter((k) => !prefix || k.indexOf(prefix) === 0);
  fs.writeFileSync(out, keys.map((k) => "### " + k + "\n" + P.text[k]).join("\n\n") + "\n");
  console.log("匯出 " + keys.length + " 段文字到 " + out);
}
if (cmd === "import") {
  const blocks = fs.readFileSync(file, "utf8").split(/^### /m).slice(1), next = {}, bad = [];
  blocks.forEach((b) => { const i = b.indexOf("\n"), k = b.slice(0, i).trim(), v = b.slice(i + 1).trim(); if (P.text[k] === undefined) bad.push(k); else if (v) next[k] = v; });
  let src = fs.readFileSync(textFile, "utf8"), n = 0;
  Object.keys(next).forEach((k) => {
    if (next[k] === P.text[k]) return;
    const line = new RegExp('^(\\s*)' + JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ': ".*",?$', "m");
    if (!line.test(src)) { bad.push(k); return; }
    src = src.replace(line, (m, sp) => sp + JSON.stringify(k) + ": " + JSON.stringify(next[k]) + ",");
    n++;
  });
  fs.writeFileSync(textFile, src);
  console.log("更新 " + n + " 段文字" + (bad.length ? "；這些代號對不上，沒有寫入：" + bad.join("、") : ""));
}
