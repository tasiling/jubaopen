// 異變奇談：把主題包裡的地點、角色、事件、物品、關鍵物排成「一張圖多格」的產圖指令，給全零貼到產圖 AI。
//   node tools/omen_art.js 輸出資料夾
// 會寫出：每個主題一個 txt（一次貼完整段）、整款遊戲的封面指令，以及 dev/omen-art/manifest.json（每張圖的每一格是哪個素材，切圖時用）。
// 畫風、配色、角色長相、物品外觀在 dev/omen-art/data.js；地點和事件的描述直接用遊戲裡的文字，所以文字改了之後重跑一次就會更新。
"use strict";
const fs = require("fs"), path = require("path"), L = require("./omen_lib.js"), D = require("../dev/omen-art/data.js"), OM = L.OM;
const out = process.argv[2]; if (!out) { console.error("用法：node tools/omen_art.js 輸出資料夾"); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const flat = (s) => String(s || "").replace(/\n+/g, "").trim(), cut = (a, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; };
const KIND = { cover: "主題封面", zone: "區域背景", char: "角色", tile: "地點", event: "事件", item: "物品" };
const manifest = {};
function sheets(t) {
  const P = OM.packs[t], d = D.T[t], T = P.text, S = [];
  const add = (kind, no, cols, rows, cells) => S.push({ file: t + "-" + kind + (no ? "-" + no : ""), kind, no, cols, rows, cells });
  add("cover", 0, 1, 1, [{ id: "cover", text: d.cover }]);
  Object.values(P.zones).forEach((n, i) => add("zone", i + 1, 1, 1, [{ id: "zone." + Object.keys(P.zones)[i], text: n + "——" + d.zones[i] }]));
  const ch = d.chars.split("\n");
  cut(Object.keys(P.chars).map((k, i) => ({ id: "ch." + k, text: P.chars[k].n + "（" + P.chars[k].job + "）——" + ch[i] })), 4).forEach((c, i) => add("char", i + 1, 2, 2, c));
  cut(Object.keys(P.tiles).map((k) => ({ id: "tile." + k, text: P.tiles[k].n + "——" + ((d.tile || {})[k] || flat(T["tile." + k])) })), 9).forEach((c, i) => add("tile", i + 1, 3, 3, c));
  const ev = Object.keys(P.events).map((k) => ({ id: "ev." + k, text: P.events[k].n + "——" + ((d.ev || {})[k] || flat(T["ev." + k])) }));
  cut(ev.slice(0, 24), 6).forEach((c, i) => add("event", i + 1, 3, 2, c));
  add("event", 5, 2, 2, ev.slice(24).concat([{ id: "back", text: "還沒探索的地方——" + d.back }, { id: "haunt", text: "轉折發生的那一刻——" + d.haunt }]));
  const it = d.items.split("｜"), om = d.omens.split("｜"), one = (o, k, pre, x) => ({ id: pre + k, text: o[k].n + (x === o[k].n ? "" : "——" + x) });
  cut(Object.keys(P.items).map((k, i) => one(P.items, k, "item.", it[i])).concat(Object.keys(P.omens).map((k, i) => one(P.omens, k, "omen.", om[i])),
    [{ id: "cardback", text: "卡片背面——一張蓋著的卡片，正面朝下，背面是和這個主題相稱的對稱花紋" }]), 9).forEach((c, i) => add("item", i + 1, 3, 3, c));
  return S;
}
const NOTE = {
  cover: "橫式圖片，寬高比 3:2，只有一個完整的畫面，不分格。重要的東西不要貼到邊緣，也不要特地留空白給標題。",
  zone: "正方形圖片，1:1，只有一個完整的畫面，不分格，畫面裡不要有人。這張會當成遊戲的背景：重要的東西放在中間，四邊可以被裁掉；整體偏暗、細節不要太搶眼。",
  char: "每格一位角色的胸像：臉朝向觀眾略偏一側，臉在格子中央偏上，頭頂留一點空間，頭髮和帽子不要被切到。背景簡單。四個人的頭要一樣大。",
  tile: "每格一個地點，從稍微俯視的角度看，主體放在中間，縮到拇指大小還看得出是什麼地方。遊戲會把地名疊在每格的最上面，所以那裡不要放重要的東西，但畫面要自然延伸上去，不要畫成空白的色帶。畫面裡不要有人，描述裡提到的人都不要畫。",
  event: "每格一個正在發生的怪事，用第一人稱畫（描述裡的「你」就是看著畫面的人，最多只露出雙手，不要畫出「你」的臉）。別人出現時畫背影、側影或看不清楚的臉。",
  item: "每格一件物品，放在正中央，大約占格子的七成，輪廓清楚，不要有手拿著。",
};
function layout(s) {
  if (s.cols * s.rows === 1) return "";
  const shape = s.cols === s.rows ? "正方形圖片，1:1" : "橫式圖片，寬高比 3:2", blank = s.cols * s.rows - s.cells.length;
  return shape + "，平均分成 " + s.cols + " 欄 " + s.rows + " 列，共 " + s.cols * s.rows + " 格。" + (blank ? "最後 " + blank + " 格留空，整格塗成和間隔一樣的深色，不要自己加東西。" : "");
}
function theme(t, idx) {
  const P = OM.packs[t], d = D.T[t], gk = Object.keys(D.GROUPS).find((g) => D.GROUPS[g].themes.indexOf(t) >= 0), G = D.GROUPS[gk], S = sheets(t), bd = G.board.split("・")[0];
  manifest[t] = { group: gk, sheets: S.map((s) => ({ file: s.file, cols: s.cols, rows: s.rows, cells: s.cells.map((c) => c.id) })) };
  const o = ["異變奇談・" + P.name + "：正式產圖指令（共 " + S.length + " 張）", "",
    "用法：", "・開一個新的對話，附上「" + G.board + "」的試畫板，再把下面兩條「====」之間的整段一次貼上。不想複製的話，也可以把這個 txt 檔和試畫板一起附上，跟它說「照檔案裡的指令，從第 1 張開始依序畫」。", "・產圖 AI 中途停下來時，回它「繼續，從還沒畫的那一張開始」。", "・畫出來還是太像 AI 圖時，回它「這張太像 AI 圖。請拿掉發光的邊緣和多餘的裝飾，簡化背景，留下手畫的筆觸，重畫一次」。", "・這個主題全部畫完後，把圖傳給 Claude。檔名對不上也沒關係，只要按照順序就認得出來。", "",
    "====", "",
    "附上的圖是遊戲《異變奇談》「" + G.n + "組」已經定案的美術基準（" + G.board + "）。請延續它的配色、筆觸、人物造型、光影和材質，不要重新設計畫風。", "",
    "請依序生成下面 " + S.length + " 張圖，一次一張，不要跳過，也不要把兩張併成一張。每張開始之前都重新看一次附圖，讓這 " + S.length + " 張看起來是同一位畫家在同一時間畫的。可以存檔的話，檔名用每張標題裡的英文檔名（例如 " + t + "-cover.png），全部完成後打包成一個 zip。", "",
    "【這個主題】" + P.name + "。" + flat(P.tagline), "【畫風】" + G.style, "【配色和時代】在附圖的配色基礎上，這個主題是：" + d.tone, "",
    "【每一張都要遵守】",
    "1. 有分格的圖：每一格一樣大，格與格之間是一條細細的深色直線間隔，間隔的粗細一致，最外圍不要加框。每格都是獨立完整的畫面，東西不要跨到隔壁格。順序是由左到右、由上到下，要和清單一致。",
    "2. 不要有任何文字、字母、數字、標籤、簽名、浮水印。描述裡提到的招牌、紙條、書、螢幕、門牌，只畫出模糊的筆畫或色塊，不能讀得出字。時鐘只畫指針和刻度。",
    "3. 氣氛是" + (gk === "fancy" ? "可愛、奇妙，帶一點神祕" : "懸疑、神祕") + "，不是恐怖。不要血、屍體、骨頭、骷髏、蟲、蜘蛛、老鼠，也不要扭曲嚇人的臉。",
    "4. 角色和路人都是年輕人或青壯年，不要畫成老人。",
    "5. 這些圖在手機上會縮得很小，明暗對比要夠，主體要大，細節不要太碎。",
    "6. 描述是遊戲裡的原文，請畫出看得見的東西和當下的氣氛；聲音、回憶、心情這類看不見的內容，用畫面裡的線索表現就好。",
    "7. 要像一位插畫家親手畫的，不要有常見 AI 圖的樣子：",
    "　・" + G.hand,
    "　・每個畫面只有一個主要光源，看得出光從哪裡來。人物和物品的邊緣不要描一圈發光的金邊，沒有寫到的話不要加光暈、光點、火花和霧氣。",
    "　・只畫清單裡寫的東西，不要自己加藤蔓、花草、月亮、拱門這類裝飾把畫面填滿。背景可以簡單，可以留暗、留白。",
    "　・細節集中在主體，其他地方簡化成大塊的顏色，不要整張圖每個角落都一樣清楚。",
    "　・地點和事件的構圖不要左右對稱，東西不要等距排成一排，主體可以偏一邊。",
    "　・角色的臉要各有特色：臉型、眉眼、鼻子、體型都不一樣，不要每個人都是同一張漂亮的臉。", ""];
  S.forEach((s, i) => {
    o.push("【第 " + (i + 1) + " 張｜" + KIND[s.kind] + (s.no ? " " + s.no : "") + "｜檔名 " + s.file + "】");
    const l = layout(s); o.push((l ? l + NOTE[s.kind] : NOTE[s.kind]) + (s.kind === "item" ? "九格都用同一種底色：" + G.itemBg + "。" : ""));
    if (s.cells.length === 1) o.push("畫面：" + s.cells[0].text);
    else s.cells.forEach((c, k) => o.push("第 " + (Math.floor(k / s.cols) + 1) + " 列第 " + (k % s.cols + 1) + " 格：" + c.text));
    o.push("");
  });
  o.push("====", "");
  const f = String(idx + 1).padStart(2, "0") + "-" + P.name + "-產圖指令.txt";
  fs.writeFileSync(path.join(out, f), o.join("\n"));
  return { f, n: S.length, len: o.join("\n").length, pics: S.reduce((a, s) => a + s.cells.length, 0) };
}
// 依畫風分組排順序：同一組的主題排在一起，試畫板不用一直換
const order = Object.values(D.GROUPS).flatMap((g) => g.themes);
let sh = 0, pics = 0;
order.forEach((t, i) => { const r = theme(t, i); sh += r.n; pics += r.pics; console.log(r.f, r.n + " 張", r.pics + " 個畫面", r.len + " 字"); });
fs.writeFileSync(path.join(out, "00-遊戲封面-產圖指令.txt"), ["異變奇談・遊戲櫃封面：產圖指令（1 張）", "", "用法：開一個新的對話，把定案的四張試畫板（A1、B3、C1、D2）一起附上，再貼上下面兩條「====」之間的整段。", "", "====", "",
  "附上的四張圖是遊戲《異變奇談》定案的四種畫風：A1 夜色動畫背景風、B3 重彩壁畫風、C1 古書蝕刻手工上色風、D2 黏土微縮定格動畫風。", "",
  "請生成 1 張遊戲封面，檔名 omen-hall-cover。橫式圖片，寬高比 3:2，只有一個完整的畫面。", "",
  "畫面：" + D.HALL, "",
  "畫風：門外的夜晚、木門和四個人的背影用 A1 的畫風。門裡的四塊景色各用一種畫風：校舍走廊用 A1、古墓石門用 B3、修道院用 C1、浮在半空的床用 D2。四塊之間用光線自然隔開，不要畫框線。", "",
  "規則：不要有任何文字、字母、數字、簽名、浮水印。氣氛是懸疑、神祕，不是恐怖：不要血、骨頭、骷髏、蟲、老鼠。四個人是年輕人，看不到臉。這張圖會縮得很小，門和光要很清楚。只有門縫一個光源，人物邊緣不要描一圈發光的金邊；不要自己加藤蔓、月亮、拱門這類裝飾；四個人的高矮、站姿和距離都不一樣，不要排成等距的一排；細節集中在門裡，其他地方簡化。", "", "====", ""].join("\n"));
manifest._hall = { sheets: [{ file: "omen-hall-cover", cols: 1, rows: 1, cells: ["hall"] }] };
fs.writeFileSync(path.join(__dirname, "../dev/omen-art/manifest.json"), JSON.stringify(manifest, null, 1));
console.log("合計", sh + 1, "張圖、", pics + 1, "個畫面");
