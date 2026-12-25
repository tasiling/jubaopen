// 麻將牌面：圖在 neon/img/mj-f.webp（一整張，9 欄 5 列），由 tools/mj_tiles.py 產生；字樣取自公眾領域的台灣麻將牌（samoheen/mahjong-tiles，CC0）
// 用法：MK_MJ("3s") 回傳牌面；赤牌（日麻的紅五）用 MK_MJ("5p", true)。牌身（厚度、背面）在 neon/mj.css
(function () {
  var BASE = { m: 0, p: 9, s: 18, z: 27, f: 34 }, RED = { m: 42, p: 43, s: 44 };
  window.MK_MJ = function (t, red) {
    var n = Number(t.charAt(0)), s = t.charAt(1), i = red ? RED[s] : BASE[s] + n - 1;
    return '<i class="mjf" style="background-position:' + (i % 9) * 12.5 + "% " + Math.floor(i / 9) * 25 + '%"></i>';
  };
})();
