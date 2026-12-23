// 出包魔法師：美術素材登記表。換圖只要換 src/abraca/img/ 裡同檔名的圖，或改這裡的檔名。
// 角色大圖 450×600（直式 3:4、透明背景），檔名加 -s 的是玩家列用的頭肩小圖（平常 228×202、倒下 228×228；成功、出包要放下魔杖和煙，264×224，頭的大小一樣）；
// 咒語石大圖 300×330、-s 是玩家列用的小圖 120×132（淡淡壓印簡化圖騰）。數字由網頁疊上去。
(function () {
  var BASE = "abraca/img/", V = "@@ABRACA_V@@";
  var SPELL = [null, "01-dragon", "02-ghost", "03-dream", "04-owl", "05-lightning", "06-blizzard", "07-fireball", "08-potion"];
  // 角色：g 是男（m）或女（f），分配時用來男女交錯。要加新角色，放好四種表情的圖、在這裡加一行就好
  var ROLES = [
    { f: "avatar-01", g: "m", n: "炸髮男孩" }, { f: "avatar-02", g: "f", n: "瞌睡女孩" }, { f: "avatar-03", g: "m", n: "小書呆" },
    { f: "avatar-04", g: "m", n: "自信大個子" }, { f: "avatar-05", g: "m", n: "老留級生" },
    { f: "avatar-06", g: "f", n: "掃帚冒失鬼" }, { f: "avatar-07", g: "f", n: "魔藥點子王" },
  ];
  // 這個房間的角色順序：用房號洗牌，所以每支手機算出來都一樣，重新整理、斷線重連、再玩一次都不會換人；
  // 男女交錯排，不管幾個人玩，男女最多差一位
  var lineups = {};
  function lineup(code) {
    code = String(code || "");
    if (lineups[code]) return lineups[code];
    var h = 2166136261, i;
    for (i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 16777619) >>> 0;
    function rnd(n) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = (h + 0x9e3779b9) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % n; }
    function mix(a) { for (var j = a.length - 1; j > 0; j--) { var k = rnd(j + 1), t = a[j]; a[j] = a[k]; a[k] = t; } return a; }
    var f = [], m = [], out = [], lady = rnd(2) === 0;
    ROLES.forEach(function (r, n) { (r.g === "f" ? f : m).push(n); });
    mix(f); mix(m);
    while (f.length || m.length) { out.push((lady && f.length) || !m.length ? f.shift() : m.shift()); lady = !lady; }
    return (lineups[code] = out);
  }
  var MOODS = ["idle", "success", "fail", "down", "hit", "cast"];
  // 暗版的角色有一圈白邊紙框（檔名多 -w），亮版用原本的
  function edge() { return window.MK_ABRACA_ASSETS.dark ? "-w" : ""; }
  function url(f) { return BASE + f + ".webp?v=" + V; }
  var loaded = {};
  function load(list) { list.forEach(function (f) { if (loaded[f]) return; var im = loaded[f] = new Image(); im.src = url(f); }); }
  // 這個房間有人選的角色（主介面的頭像代號 ab-0 到 ab-6）；都還沒有頭像時，先載房間的前五位
  function cast(code) {
    var s = window.MK_UI && window.MK_UI.S(), ps = (s && s.players) || [], l = ps.map(function (p) { return p.av || ""; }).filter(function (a) { return a.indexOf("ab-") === 0; }).map(function (a) { return Number(a.slice(3)); });
    return l.length || ps.some(function (p) { return p.av; }) ? l : lineup(code).slice(0, 5);
  }
  window.MK_ABRACA_ASSETS = {
    url: url, roles: ROLES, lineup: lineup,
    stone: function (k, small) { return url((k ? SPELL[k] : "stone-back") + (small ? "-s" : "")); },
    secret: function (small) { return url("stone-secret" + (small ? "-s" : "")); },
    glyph: function (k) { return url("glyph-" + SPELL[k]); },
    avatar: function (i, mood, small) { return typeof i === "string" ? MK_AV.url(i) : url((ROLES[i] || ROLES[0]).f + "-" + (MOODS.indexOf(mood) < 0 ? "idle" : mood) + (small ? "-s" : "") + edge()); },
    dark: true, // 由 view.js 設定
    dice: function (n) { return url("dice-" + n); },
    // 先載好會突然出現的圖，換表情、翻石頭時才不會閃白。角色只載這個房間會用到的五位
    preload: function (code, mine) { load(this.names(code, mine)); },
    // 開場先載好的圖（src/flow.js）：preload 的那些加上得分時的大圖
    list: function (code, mine) { return this.names(code, mine).concat(this.bigNames(code)).map(url); },
    names: function (code, mine) {
      var l = ["stone-back-s", "stone-secret-s", "heart-full", "heart-empty", "eye-secret", "burst", "dice-1", "dice-2", "dice-3"];
      for (var k = 1; k <= 8; k++) l.push(SPELL[k], SPELL[k] + "-s", "glyph-" + SPELL[k]);
      cast(code).forEach(function (i) { MOODS.forEach(function (m) { l.push(ROLES[i].f + "-" + m + "-s" + edge()); }); });
      if (typeof mine === "number") ["idle", "hit", "success", "cast"].forEach(function (m) { l.push(ROLES[mine].f + "-" + m + edge()); }); // 自己的大圖：被打中、得分時登場
      return l;
    },
    bigNames: function (code) { return ["rosette", "stone-back"].concat(cast(code).map(function (i) { return ROLES[i].f + "-success" + edge(); })); },
    preloadBig: function (code) { load(this.bigNames(code)); },
  };
})();
