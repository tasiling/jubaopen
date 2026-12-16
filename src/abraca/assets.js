// 出包魔法師：美術素材登記表。換圖只要換 src/abraca/img/ 裡同檔名的圖，或改這裡的檔名。
// 角色大圖 450×600（直式 3:4、透明背景），檔名加 -s 的是玩家列用的頭肩小圖（平常 228×202、倒下 228×228；成功、出包要放下魔杖和煙，264×224，頭的大小一樣）；
// 咒語石大圖 300×330、-s 是玩家列用的小圖 120×132（淡淡壓印簡化圖騰）。數字由網頁疊上去。
(function () {
  var BASE = "abraca/img/", V = "@@ABRACA_V@@";
  var SPELL = [null, "01-dragon", "02-ghost", "03-dream", "04-owl", "05-lightning", "06-blizzard", "07-fireball", "08-potion"];
  // 座位 → 角色：照這一局的座位順序固定，重新整理、斷線重連都不會換人
  var ROLES = [
    { f: "avatar-01", n: "炸髮男孩" }, { f: "avatar-02", n: "瞌睡女孩" }, { f: "avatar-03", n: "小書呆" },
    { f: "avatar-04", n: "自信大個子" }, { f: "avatar-05", n: "老留級生" },
  ];
  var MOODS = ["idle", "success", "fail", "down"];
  function url(f) { return BASE + f + ".webp?v=" + V; }
  var loaded = {};
  function load(list) { list.forEach(function (f) { if (loaded[f]) return; var im = loaded[f] = new Image(); im.src = url(f); }); }
  window.MK_ABRACA_ASSETS = {
    url: url, roles: ROLES,
    stone: function (k, small) { return url((k ? SPELL[k] : "stone-back") + (small ? "-s" : "")); },
    secret: function (small) { return url("stone-secret" + (small ? "-s" : "")); },
    glyph: function (k) { return url("glyph-" + SPELL[k]); },
    avatar: function (i, mood, small) { return url(ROLES[((i % 5) + 5) % 5].f + "-" + (MOODS.indexOf(mood) < 0 ? "idle" : mood) + (small ? "-s" : "")); },
    dice: function (n) { return url("dice-" + n); },
    // 先載好會突然出現的圖，換表情、翻石頭時才不會閃白
    preload: function () {
      var l = ["stone-back-s", "stone-secret-s", "heart-full", "heart-empty", "eye-secret", "burst", "dice-1", "dice-2", "dice-3"];
      for (var k = 1; k <= 8; k++) l.push(SPELL[k], SPELL[k] + "-s", "glyph-" + SPELL[k]);
      ROLES.forEach(function (r) { MOODS.forEach(function (m) { l.push(r.f + "-" + m + "-s"); }); });
      load(l);
    },
    preloadBig: function () { load(["rosette", "stone-back"].concat(ROLES.map(function (r) { return r.f + "-success"; }))); },
  };
})();
