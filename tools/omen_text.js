// 異變奇談：劇情文字的匯出與匯入（方便整批交給別的 AI 或自己修改）
// 用法：
//   node tools/omen_text.js export tomb [輸出檔]        匯出成純文字，預設 dev/omen-tomb-text.txt
//   node tools/omen_text.js export tomb 輸出檔 scn.     只匯出代號開頭是 scn. 的（劇本文字）
//   node tools/omen_text.js import tomb 改好的檔案       寫回 src/omen/tomb.text.js
//   node tools/omen_text.js check tomb                  檢查有沒有缺文字的代號
//   node tools/omen_text.js exportall 輸出檔            全部主題匯出成一個檔
//   node tools/omen_text.js importall 改好的檔案        全部主題的檔案一次匯入（也可以只留其中幾個主題）
// 匯出的內容包含名稱（代號是 n. 開頭：地點、角色、職業、物品、事件、劇本零件的名稱等）和敘述。名稱原本寫在主題包裡，
// 匯入時改過的名稱會寫進文字檔最後面的「名稱」那一段，遊戲載入時用它蓋掉主題包裡原本的名稱。
// 純文字檔的格式：一行「### 代號」，下面接這個代號的文字（可以多行），空一行再接下一個。
// 改文字時不要動「### 代號」那一行；匯入時代號對不上的會列出來、不會寫進去。
const fs = require("fs"), path = require("path");
const { OM, SRC } = require("./omen_lib.js");
const [cmd, theme, file, prefix] = process.argv.slice(2);
// 全部主題一次處理：exportall 輸出檔（每個主題一大段，中間用「======== 主題：名稱（代號） ========」隔開）、importall 改好的檔案（照分隔線拆開，逐個主題匯入）
if (cmd === "exportall" || cmd === "importall") {
  const { execFileSync } = require("child_process"), os = require("os"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "omen-text-"));
  const run = (args) => execFileSync(process.execPath, [__filename].concat(args), { encoding: "utf8" }).trim();
  if (cmd === "exportall") {
    const parts = OM.THEMES.map((t) => { const p = path.join(tmp, t[0] + ".txt"); run(["export", t[0], p]); return "======== 主題：" + t[1] + "（" + t[0] + "） ========\n\n" + fs.readFileSync(p, "utf8"); });
    fs.writeFileSync(theme, parts.join("\n\n"));
    console.log("匯出 " + OM.THEMES.length + " 個主題到 " + theme);
  } else {
    const src = fs.readFileSync(theme, "utf8"), re = /^======== 主題：.*（([a-z]+)） ========\s*$/gm, cuts = []; let m;
    while ((m = re.exec(src))) cuts.push({ id: m[1], at: m.index, end: re.lastIndex });
    if (!cuts.length) { console.error("找不到主題的分隔線"); process.exit(1); }
    cuts.forEach((c, i) => {
      if (!OM.packs[c.id]) { console.log(c.id + "：沒有這個主題，略過"); return; }
      const p = path.join(tmp, c.id + ".txt"); fs.writeFileSync(p, src.slice(c.end, i + 1 < cuts.length ? cuts[i + 1].at : src.length));
      console.log(c.id + "：" + run(["import", c.id, p]));
    });
  }
  process.exit(0);
}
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
  // 名稱（n. 開頭）排前面，敘述排後面；最上面是給修稿的人（或 AI）看的說明，匯入時第一個「### 」之前的內容都不會讀
  const all = Object.assign({}, OM.names(P), P.text);
  const keys = Object.keys(all).filter((k) => !prefix || k.indexOf(prefix) === 0);
  const head = ["異變奇談・" + P.name + "：全部文字", "",
    "修稿規則：",
    "1. 每一段的第一行是「### 代號」。這一行不要改、不要刪、不要調換順序，只改它下面的文字。不要增加新的代號，也不要把兩段合併。",
    "2. 「### n.」開頭的是名稱（地點、角色、職業、物品、事件、劇本裡各種東西的名字），後面的是敘述文字。改了名稱，敘述裡提到同一個名稱的地方要一起改。",
    "3. 名稱會直接放進遊戲的規則句子裡，例如「在「地點」進行＋名稱」「取得 3 個「名稱」」「擊倒「名稱」」，所以「### n.skin.」開頭的名稱要維持原本的詞性：原本是一件要做的事就還是一件事，原本是一樣東西就還是一樣東西，原本用「……的人」「……的地方」「……的順序」結尾的維持同樣的結尾。",
    "4. 「### sec.」開頭的私人目標裡，「條件：……」那一句是遊戲規則，數字和地點名稱要和原本一致（地點改了名稱就跟著改）。",
    "5. 「### scn.…premise」是劇本的前提說明。裡面講的玩法（誰是背叛者、各方要做什麼、有沒有時間限制、特殊規則）是照遊戲規則寫的，可以改寫法，不能改內容。",
    "6. 「### ev.….a」「### ev.….b」是事件的兩個選項，會顯示在按鈕上，要簡短。", "", ""].join("\n");
  fs.writeFileSync(out, head + keys.map((k) => "### " + k + "\n" + all[k]).join("\n\n") + "\n");
  console.log("匯出 " + keys.length + " 段文字到 " + out);
}
if (cmd === "import") {
  const blocks = fs.readFileSync(file, "utf8").split(/^### /m).slice(1), next = {}, bad = [];
  const names = OM.names(P), now = Object.assign({}, names, P.text), add = [];
  blocks.forEach((b) => { const i = b.indexOf("\n"), k = (i < 0 ? b : b.slice(0, i)).trim(), v = i < 0 ? "" : b.slice(i + 1).trim(); if (now[k] === undefined) bad.push(k); else if (v) next[k] = v; });
  let src = fs.readFileSync(textFile, "utf8"), n = 0;
  Object.keys(next).forEach((k) => {
    if (next[k] === now[k]) return;
    const line = new RegExp('^(\\s*)' + JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ': ".*",?$', "m");
    if (line.test(src)) src = src.replace(line, (m, sp) => sp + JSON.stringify(k) + ": " + JSON.stringify(next[k]) + ",");
    else if (names[k] !== undefined) add.push("    " + JSON.stringify(k) + ": " + JSON.stringify(next[k]) + ","); // 改過的名稱：文字檔裡還沒有這一行，加到最後面
    else { bad.push(k); return; }
    n++;
  });
  if (add.length) {
    const end = src.lastIndexOf("\n  });");
    if (end < 0) throw new Error("找不到文字表的結尾");
    const mark = "    // ── 名稱（改過的才列在這裡，會蓋掉主題包裡原本的名稱） ──";
    src = src.slice(0, end) + "\n" + (src.indexOf(mark) < 0 ? mark + "\n" : "") + add.join("\n") + src.slice(end);
  }
  fs.writeFileSync(textFile, src);
  console.log("更新 " + n + " 段文字" + (bad.length ? "；這些代號對不上，沒有寫入：" + bad.join("、") : ""));
}
