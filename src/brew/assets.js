// 魔女的佳釀：美術資產登記表（圖片路徑、替代文字、裁切焦點、狀態都集中在這裡）
// 換正式插畫時只要改這個檔案：把圖放進 src/brew/img/，填上檔名，status 改成 "final"。
// status："final" 正式、"temp" 從參考圖裁下的暫用圖、"missing" 還沒有圖（畫面會顯示類別紋章牌，不會假裝是插畫）
(function () {
  var BASE = "brew/img/", V = "2", AR34 = 4 / 3;
  // 遊戲規則裡的角色 ID（保留不改）→ 圖檔名稱、類別
  // focus：裁切時要留住的位置（臉），左上角起算的百分比；face：圓形頭像的中心（百分比）與倍率（圖寬是頭像直徑的幾倍）
  // ar：圖的高 ÷ 寬，頭像要靠它換算上下位置；沒寫就是女巫那張的 720 ÷ 594
  var ROLES = {
    wolf:     { art: "wolf_guard",     n: "狼血看守", fam: "green",  status: "final", hi: true, ar: AR34, alt: "披著狼頭皮帽的守衛，背後是血月", focus: [55, 41], face: [55, 41, 1.32] },
    snake:    { art: "snake_catcher",  n: "捕蛇人",   fam: "green",  status: "final", hi: true, ar: AR34, alt: "戴寬邊皮帽、白蛇纏在肩上的男子，瞇著眼笑", focus: [61, 38], face: [61, 38, 1.36] },
    herb:     { art: "herbalist",      n: "採藥人",   fam: "green",  status: "final", hi: true, ar: AR34, alt: "戴花冠、綁橘色長髮辮的女子，抱著一籃藥草", focus: [54, 29], face: [54, 29, 1.33] },
    alch:     { art: "alchemist",      n: "煉金術士", fam: "gold",   status: "final", hi: true, ar: AR34, alt: "翹鬍子的老人戴著護目鏡大笑，手裡拿著金色燒瓶", focus: [56, 32], face: [56, 32, 1.24] },
    fort:     { art: "fortune_teller", n: "占卜師",   fam: "gold",   status: "final", hi: true, ar: AR34, alt: "包著金邊頭巾、戴面紗的女子，面前是水晶球", focus: [50, 32], face: [50, 32, 1.3] },
    assist:   { art: "assistant",      n: "助手",     fam: "gold",   status: "final", hi: true, ar: AR34, alt: "戴軟帽的年輕人，慌張地抱著一箱藥瓶", focus: [53, 32], face: [53, 32, 1.33] },
    wizard:   { art: "wizard",         n: "巫師",     fam: "blue",   status: "final", hi: true, ar: AR34, alt: "戴星星尖帽、留白色長鬍子的老人，拿著銅杖", focus: [58, 34], face: [58, 34, 1.27] },
    witch:    { art: "witch",          n: "女巫",     fam: "blue",   status: "temp", hi: true, alt: "戴歪尖帽的紅髮女巫狡猾地笑，身旁有一隻不屑的黑貓，背後是滿月", focus: [52, 42], face: [60, 46, 2.3] },
    druid:    { art: "druid",          n: "德魯伊",   fam: "blue",   status: "final", hi: true, ar: AR34, alt: "頭戴鹿角、披青苔斗篷的人，拿著銀鐮刀", focus: [54, 34], face: [54, 34, 1.31] },
    cutpurse: { art: "pickpocket",     n: "扒手",     fam: "red",    status: "final", hi: true, ar: AR34, alt: "戴兜帽和紅面罩的女子，手裡抓著金塊錢袋", focus: [56, 34], face: [56, 34, 1.28] },
    monk:     { art: "beggar_monk",    n: "乞丐修士", fam: "red",    status: "final", hi: true, ar: AR34, alt: "穿棕色修士袍、戴木念珠的修士，捧著木缽", focus: [53, 26], face: [53, 26, 1.22] },
    warlock:  { art: "warlock",        n: "術士",     fam: "purple", status: "final", hi: true, ar: AR34, alt: "戴尖角冠、穿高領黑袍的男子仰著下巴，手上燃著紫色火焰", focus: [53, 30], face: [53, 30, 1.3] },
  };
  var FAM = {
    green:  { n: "取得材料", c: "#64866A" }, gold: { n: "交換資源", c: "#C28B45" }, blue: { n: "購買鍋子", c: "#386B80" },
    red:    { n: "收取資源", c: "#984B48" }, purple: { n: "施放魔咒", c: "#795784" },
  };
  // 五種資源：形狀都不同（水滴、三角瓶、圓瓶、金條、試管），不靠顏色也分得出來
  var RES = { r: ["res-r", "狼血"], w: ["res-w", "蛇毒"], g: ["res-g", "藥草汁"], gold: ["res-gold", "金塊"], vial: ["res-vial", "試管"] };
  function url(f) { return BASE + f + ".webp?v=" + V; }
  window.MK_BREW_ASSETS = {
    base: function (b, v) { BASE = b; if (v) V = v; }, url: url, roles: ROLES, fam: FAM, res: RES,
    // size："s" 小卡與頭像、"l" 大牌。只有一種尺寸的圖，兩邊都用同一張
    role: function (k, size) { var r = ROLES[k]; return !r || r.status === "missing" ? "" : url("role-" + r.art + (r.hi && size !== "l" ? "-s" : "")); },
    missing: function () { return Object.keys(ROLES).filter(function (k) { return ROLES[k].status !== "final"; }); },
    // 進遊戲時先載小圖；大圖等角色被打出來才載
    preload: function (list) { list.forEach(function (f) { var i = new Image(); i.src = url(f); }); },
  };
})();
