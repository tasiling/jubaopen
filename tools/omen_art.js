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
  const ch = d.chars.split("\n"), po = d.pose.split("\n");
  cut(Object.keys(P.chars).map((k, i) => ({ id: "ch." + k, text: P.chars[k].n + "（" + P.chars[k].job + "）——" + ch[i] + "。【姿態】" + po[i] + "。" })), 4).forEach((c, i) => add("char", i + 1, 2, 2, c));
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
  char: "每格一位角色，畫到胸口或腰部。頭的方向、眼睛看的地方、身體的角度、手的動作，都照每一位【姿態】寫的畫（「畫面左邊、右邊」是看圖的人的左右）。八位角色要一眼就看得出姿態不同，不要全部畫成同一個斜側臉、同樣直視觀眾。長相和【姿態】有出入時，以【姿態】為準；臉會縮成小頭像：臉的大小差不多，眼睛和表情看得清楚，手和道具不要擋住臉，頭髮和帽子不要被切到。",
  tile: "每格一個地點，從稍微俯視的角度看，主體放在中間，縮到拇指大小還看得出是什麼地方。九格的取景要有變化：有的靠近、有的拉遠、有的從轉角看過去，不要每格都是正對著房間深處。遊戲會把地名疊在每格的最上面，所以那裡不要放重要的東西，但畫面要自然延伸上去，不要畫成空白的色帶。畫面裡不要有人，描述裡提到的人都不要畫。",
  event: "每格一個正在發生的怪事，用第一人稱畫（描述裡的「你」就是看著畫面的人，不要畫出「你」的臉）。取景要有變化：有的拉遠看整個空間，有的靠近看一件東西。一張圖裡最多兩格出現「你」的手，兩格的手勢也不能一樣。別人出現時畫背影、側影或看不清楚的臉。",
  item: "每格一件物品，放在正中央，大約占格子的七成，輪廓清楚，不要有手拿著。",
};
function layout(s) {
  if (s.cols * s.rows === 1) return "";
  const shape = s.cols === s.rows ? "正方形圖片，1:1" : "橫式圖片，寬高比 3:2", blank = s.cols * s.rows - s.cells.length;
  return shape + "，平均分成 " + s.cols + " 欄 " + s.rows + " 列，共 " + s.cols * s.rows + " 格。" + (blank ? "最後 " + blank + " 格留空，整格塗成和間隔一樣的深色，不要自己加東西。" : "");
}
function theme(t, idx) {
  const P = OM.packs[t], d = D.T[t], gk = Object.keys(D.GROUPS).find((g) => D.GROUPS[g].themes.indexOf(t) >= 0), G = D.GROUPS[gk], S = sheets(t), bd = G.board.split("・")[0], own = G.from === P.name;
  manifest[t] = { group: gk, sheets: S.map((s) => ({ file: s.file, cols: s.cols, rows: s.rows, cells: s.cells.map((c) => c.id) })) };
  const o = ["異變奇談・" + P.name + "：正式產圖指令（共 " + S.length + " 張）", "",
    "用法：", "・開一個新的對話，把這個主題的壓縮檔直接傳給產圖 AI（裡面有這份指令和「" + G.board + "」的試畫板），跟它說「照檔案裡的指令，從第 1 張開始依序畫」。它不收壓縮檔的話，就解開來，把試畫板和這個 txt 檔一起附上。", "・產圖 AI 中途停下來時，回它「繼續，從還沒畫的那一張開始」。", "・畫出來還是太像 AI 圖時，回它「這張太像 AI 圖。請拿掉發光的邊緣和多餘的裝飾，簡化背景，" + G.fix + "，重畫一次」。", "・角色的姿態又畫得太像時，回它「這幾個人的姿態太像了。請照清單裡每一位的【姿態】重畫，頭的方向和眼睛看的地方都要不一樣」。", "・這個主題全部畫完後，把圖傳給 Claude。檔名對不上也沒關係，只要按照順序就認得出來。", "",
    "====", "",
    "附上的圖（試畫板-" + bd + ".png）是遊戲《異變奇談》「" + G.n + "組」已經定案的美術基準（" + G.board + "）。請延續它的配色、筆觸、人物造型、光影和材質，不要重新設計畫風。" + (own ? "附圖畫的就是這個主題。" + (d.board || "") : "附圖畫的是同一組的另一個主題（" + G.from + "），只參考它怎麼畫，不要把附圖裡的人物、物品和場景搬過來。"), "",
    "請依序生成下面 " + S.length + " 張圖，一次一張，不要跳過，也不要把兩張併成一張。每張開始之前都重新看一次附圖，讓這 " + S.length + " 張看起來是同一位畫家在同一時間畫的。可以存檔的話，檔名用每張標題裡的英文檔名（例如 " + t + "-cover.png），全部完成後打包成一個 zip。", "",
    "【這個主題】" + P.name + "。" + flat(P.tagline), "【畫風】" + G.style, "【配色和時代】在附圖的配色基礎上，這個主題是：" + d.tone, "",
    "【每一張都要遵守】",
    "1. 有分格的圖：每一格一樣大，格與格之間是一條細細的深色直線間隔，間隔的粗細一致，最外圍不要加框。每格都是獨立完整的畫面，東西不要跨到隔壁格。順序是由左到右、由上到下，要和清單一致。",
    "2. 不要有任何文字、字母、數字、標籤、簽名、浮水印。描述裡提到的招牌、紙條、書、螢幕、門牌，只畫出模糊的筆畫或色塊，不能讀得出字。時鐘只畫指針和刻度。",
    "3. 氣氛是" + (gk === "fancy" ? "可愛、奇妙，帶一點神祕" : "懸疑、神祕") + "，不是恐怖。不要血、屍體、骨頭、骷髏、蟲、蜘蛛、老鼠，也不要扭曲嚇人的臉。",
    "4. 角色和路人都是年輕人或青壯年，不要畫成老人。",
    "5. 這些圖在手機上會縮得很小，明暗對比要夠，主體要大，細節不要太碎。",
    "6. 描述是遊戲裡的原文，請畫出看得見的東西和當下的氣氛；聲音、回憶、心情這類看不見的內容，用畫面裡的線索表現就好。描述寫了數量、少了什麼、開著或關著、枯了或壞了，都要照著畫，玩家會拿圖和文字對照。",
    "7. " + (G.look || "要和附圖是同一套作品，不要有常見 AI 圖的樣子："),
    "　・" + G.hand,
    "　・" + (G.light || "每個畫面只有一個主要光源，看得出光從哪裡來。人物和物品的邊緣不要描一圈發光的金邊，沒有寫到的話不要加光暈、光點、火花和霧氣。"),
    "　・只畫清單裡寫的東西，不要自己加藤蔓、花草、月亮" + (gk === "modern" ? "、拱門" : "") + "這類裝飾把畫面填滿。背景可以簡單，可以留暗、留白。",
    "　・" + (G.rest || "細節集中在主體，其他地方簡化成大塊的顏色，不要整張圖每個角落都一樣清楚。"),
    "　・同樣的東西不要一直重複：一張圖裡最多一格看得到月亮，地板也不要每格都亮得像鏡子一樣反光。",
    "　・地點和事件的構圖不要左右對稱，東西不要等距排成一排，主體可以偏一邊。",
    "　・角色的臉要各有特色：臉型、眉眼、鼻子、體型都不一樣，不要每個人都是同一張漂亮的臉。頭的角度、視線和手勢也不要重複。", ""];
  S.forEach((s, i) => {
    o.push("【第 " + (i + 1) + " 張｜" + KIND[s.kind] + (s.no ? " " + s.no : "") + "｜檔名 " + s.file + "】");
    const l = layout(s); o.push((l ? l + NOTE[s.kind] : NOTE[s.kind]) + (s.kind === "item" ? "九格都用同一種底色：" + (d.itemBg || G.itemBg) + "。" : s.kind === "char" ? (own && s.no === 1 ? "參考試畫板的那一位，長相和服裝照試畫板，姿勢照【姿態】。" : "") + "八位的背景都一樣：" + (d.charBg || G.charBg) + "。" : ""));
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
// 已經有圖、只想換姿態的主題：另外寫一份「只重畫角色」的指令，長相照現有的圖
function redo(t, no) {
  const P = OM.packs[t], S = sheets(t).filter((s) => s.kind === "char"), po = D.T[t].pose.split("\n");
  const o = ["異變奇談・" + P.name + "：角色重畫指令（共 2 張）", "", "用法：開一個新的對話，附上現在的兩張角色圖（" + S.map((s) => s.file).join("、") + "），再貼上下面兩條「====」之間的整段。", "", "====", "",
    "附上的兩張圖是遊戲《異變奇談》「" + P.name + "」的八位角色。請重畫這兩張圖，只換每個人的姿態。", "",
    "【不能變的】每個人的長相、髮型、服裝、配件和道具，都要認得出是同一個人。畫風、配色、背景的顏色、一張四格的排法和順序，也和附圖一樣。", "",
    "【要換掉的】現在八個人都是同一個斜側臉，全部看著觀眾。請照下面每一位的姿態，改掉頭的方向、眼睛看的地方、身體的角度和手的動作。「畫面左邊、右邊」是看圖的人的左右。畫完要一眼就看得出八個人的姿態都不同。", "",
    "【每一張都要遵守】正方形圖片，1:1，平均分成 2 欄 2 列，共 4 格，格與格之間是一條細細的深色直線。畫到胸口或腰部，臉的大小差不多，眼睛和表情看得清楚，手和道具不要擋住臉，頭髮和帽子不要被切到。不要有任何文字。光影照附圖：光照到的那一側有暖黃色的受光面，暗的那一側是深藍色，頭髮、臉和衣服都看得出光從哪一邊來，不要整張平塗；但不要把人物整圈描上發光的邊線。輪廓線細而俐落，看不到筆刷的刷痕和顆粒。", ""];
  S.forEach((s, i) => { o.push("【第 " + (i + 1) + " 張｜檔名 " + s.file + "】"); s.cells.forEach((c, k) => { const C = P.chars[c.id.slice(3)]; o.push("第 " + (Math.floor(k / 2) + 1) + " 列第 " + (k % 2 + 1) + " 格：" + C.n + "（" + C.job + "）——" + po[i * 4 + k] + "。"); }); o.push(""); });
  o.push("====", ""); const f = no + "-" + P.name + "-角色重畫指令.txt"; fs.writeFileSync(path.join(out, f), o.join("\n")); console.log(f);
}
redo("school", "01");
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
