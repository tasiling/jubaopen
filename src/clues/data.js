// 13道線索：線索牌對照表。牌面、筆記、問題、指控、紀錄都只讀這一份（內容和交接包的 clues.csv 一致）
// 排列順序＝遊戲引擎的牌號（tabletop.js 的 P0～P9、L0～L9、W0～W9），不能調換
(function () {
  // n 色名、c 原色（色點、邊框用）、p 名牌底色（和文字對比至少 4.5:1）、t 名牌字色、bg 人物牌底、wb 兇器牌底與下緣
  var D = "#082D38", W = "#FFFAEC";
  window.MK_CLUES = {
    colors: [
      { n: "紅", c: "#C62B30", p: "#C62B30", t: W, bg: "#A3101D", wb: "#8C1018" },
      { n: "黃", c: "#F6C632", p: "#F6C632", t: D, bg: "#B98008", wb: "#6B4A08" },
      { n: "綠", c: "#208849", p: "#1B7A40", t: W, bg: "#00694A", wb: "#0C4A30" },
      { n: "藍", c: "#087FB7", p: "#0A73A6", t: W, bg: "#004F8F", wb: "#083A5E" },
      { n: "紫", c: "#80518E", p: "#80518E", t: W, bg: "#642A78", wb: "#4A1C5A" },
      { n: "粉", c: "#EF6796", p: "#F07BA4", t: D, bg: "#CF3F7B", wb: "#962052" },
      { n: "橙", c: "#E88722", p: "#EC9235", t: D, bg: "#E2650A", wb: "#8A4208" },
      { n: "白", c: "#FAFAF7", p: "#FAFAF7", t: D, bg: "#FBF3E8", wb: "#FBF3E8", light: true },
      { n: "棕", c: "#804323", p: "#804323", t: W, bg: "#6B2C17", wb: "#4E1F10" },
      { n: "灰", c: "#858993", p: "#62676F", t: W, bg: "#4B5059", wb: "#3C4654" },
    ],
    // [牌名, 分類代號, 圖檔]
    cards: {
      P: [["屠夫", "M", "butcher"], ["女伯爵", "F", "countess"], ["船長", "M", "captain"], ["女僕", "F", "maid"], ["警官", "M", "officer"], ["歌手", "F", "singer"], ["園丁", "M", "gardener"], ["護士", "F", "nurse"], ["醫生", "M", "doctor"], ["女管家", "F", "housekeeper"]],
      L: [["公園", "O", "park"], ["圖書館", "I", "library"], ["碼頭", "O", "harbor"], ["地窖", "I", "cellar"], ["市場", "O", "market"], ["劇院", "I", "theater"], ["墓園", "O", "cemetery"], ["酒館", "I", "tavern"], ["火車站", "O", "station"], ["博物館", "I", "museum"]],
      W: [["匕首", "C", "dagger"], ["左輪手槍", "R", "revolver"], ["斧頭", "C", "axe"], ["步槍", "R", "rifle"], ["燭台", "C", "candelabrum"], ["弓箭", "R", "bow"], ["繩索", "C", "rope"], ["毒鏢", "R", "dart"], ["劍", "C", "sword"], ["弩", "R", "crossbow"]],
    },
    types: ["P", "L", "W"], type: { P: "人物", L: "地點", W: "兇器" },
    cats: ["M", "F", "I", "O", "C", "R"], cat: { M: "男性", F: "女性", I: "室內", O: "室外", C: "近戰", R: "遠程" },
    get: function (id) { var t = id.charAt(0), i = Number(id.slice(1)), d = this.cards[t][i]; return { id: id, t: t, i: i, n: d[0], k: d[1], art: d[2], col: this.colors[i], full: this.colors[i].n + " " + d[0] }; },
  };
})();
