// 麻將牌面（SVG）：筒子畫圓、條子畫竹子（一條是小鳥）、萬子是數字＋紅色「萬」、字牌、花牌
// 用法：MK_MJ("3s") 回傳牌面的 <svg>；赤牌（日麻）用 MK_MJ("5p", true)
(function () {
  var BLUE = "#1f5fd0", GREEN = "#12894a", RED = "#d8203f", NAVY = "#1d2350";
  var FONT = 'font-family="&quot;Noto Serif CJK TC&quot;, &quot;Noto Sans CJK TC&quot;, &quot;PingFang TC&quot;, &quot;Songti TC&quot;, serif" font-weight="900" text-anchor="middle"';
  var NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
  var HON = ["東", "南", "西", "北", "白", "發", "中"];
  var FL = ["春", "夏", "秋", "冬", "梅", "蘭", "竹", "菊"];

  // 筒子的一個圓：外圈、內圈、中心點
  function dot(x, y, r, c) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" stroke="' + c + '" stroke-width="' + (r * 0.32).toFixed(2) + '"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.52).toFixed(2) + '" fill="' + c + '"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.18).toFixed(2) + '" fill="#fff"/>';
  }
  function pin(n, red) {
    var C = function (c) { return red ? RED : c; };
    switch (n) {
      case 1: return '<circle cx="30" cy="40" r="25" fill="#fff" stroke="' + C(GREEN) + '" stroke-width="3"/>' +
        Array.from({ length: 16 }, function (_, i) { var a = i * Math.PI / 8; return '<circle cx="' + (30 + 19.5 * Math.cos(a)).toFixed(1) + '" cy="' + (40 + 19.5 * Math.sin(a)).toFixed(1) + '" r="2.6" fill="' + C(i % 2 ? BLUE : GREEN) + '"/>'; }).join("") +
        dot(30, 40, 13, C(RED));
      case 2: return dot(30, 21, 12, C(GREEN)) + dot(30, 59, 12, C(BLUE));
      case 3: return dot(15, 16, 10, C(BLUE)) + dot(30, 40, 10, RED) + dot(45, 64, 10, C(GREEN));
      case 4: return dot(17, 22, 10.5, C(BLUE)) + dot(43, 22, 10.5, C(GREEN)) + dot(17, 58, 10.5, C(GREEN)) + dot(43, 58, 10.5, C(BLUE));
      case 5: return dot(16, 17, 9.5, C(BLUE)) + dot(44, 17, 9.5, C(GREEN)) + dot(30, 40, 9.5, RED) + dot(16, 63, 9.5, C(GREEN)) + dot(44, 63, 9.5, C(BLUE));
      case 6: return dot(17, 14, 9, C(GREEN)) + dot(43, 14, 9, C(GREEN)) + [42, 66].map(function (y) { return dot(17, y, 9, RED) + dot(43, y, 9, RED); }).join("");
      case 7: return dot(13, 10, 7.5, C(GREEN)) + dot(30, 18, 7.5, C(GREEN)) + dot(47, 26, 7.5, C(GREEN)) + [48, 68].map(function (y) { return dot(18, y, 8.5, RED) + dot(42, y, 8.5, RED); }).join("");
      case 8: return [11, 30, 50, 69].map(function (y) { return dot(18, y, 8.3, C(BLUE)) + dot(42, y, 8.3, C(BLUE)); }).join("");
      default: return [[14, BLUE], [40, RED], [66, GREEN]].map(function (r) { return [12, 30, 48].map(function (x) { return dot(x, r[0], 8, C(r[1])); }).join(""); }).join("");
    }
  }

  // 條子的一根竹子
  function stick(x, y, h, c, rot) {
    var w = 7, s = '<g' + (rot ? ' transform="rotate(' + rot + " " + x + " " + (y + h / 2) + ')"' : "") + ">" +
      '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3.5" fill="' + c + '"/>' +
      '<rect x="' + (x - w / 2 + 1.6) + '" y="' + (y + 2) + '" width="1.6" height="' + (h - 4) + '" rx=".8" fill="#fff" opacity=".45"/>' +
      '<rect x="' + (x - w / 2 - 0.8) + '" y="' + (y + h / 2 - 1.4) + '" width="' + (w + 1.6) + '" height="2.8" rx="1.4" fill="' + c + '" stroke="#fff" stroke-width=".8"/>' +
      '<rect x="' + (x - w / 2 - 0.6) + '" y="' + (y - 0.6) + '" width="' + (w + 1.2) + '" height="2.6" rx="1.3" fill="' + c + '"/>' +
      '<rect x="' + (x - w / 2 - 0.6) + '" y="' + (y + h - 2) + '" width="' + (w + 1.2) + '" height="2.6" rx="1.3" fill="' + c + '"/></g>';
    return s;
  }
  // 一條：小鳥
  function bird(red) {
    var b = red ? RED : GREEN;
    return '<path d="M22 44 Q10 30 16 14 Q24 26 30 34 Z" fill="' + BLUE + '"/><path d="M24 46 Q12 40 6 26 Q20 30 30 38 Z" fill="' + b + '"/>' +
      '<ellipse cx="34" cy="46" rx="13" ry="10" fill="' + b + '"/><ellipse cx="36" cy="49" rx="8" ry="5" fill="#9be7b4" opacity=".7"/>' +
      '<circle cx="44" cy="33" r="7.5" fill="' + b + '"/><path d="M50 32 L58 34 L50 37 Z" fill="#f2a516"/><circle cx="46" cy="31.5" r="1.8" fill="#1b1530"/>' +
      '<path d="M42 26 Q44 19 48 22 Q45 23 45 27 Z" fill="' + RED + '"/>' +
      '<path d="M30 56 L28 66 M38 56 L40 66" stroke="#b87400" stroke-width="2.4" stroke-linecap="round"/>';
  }
  function sou(n, red) {
    var G = red ? RED : GREEN, R = RED, B = red ? RED : BLUE;
    switch (n) {
      case 1: return bird(red);
      case 2: return stick(30, 8, 28, G) + stick(30, 44, 28, B);
      case 3: return stick(30, 8, 28, G) + stick(18, 44, 28, B) + stick(42, 44, 28, B);
      case 4: return stick(19, 8, 28, G) + stick(41, 8, 28, B) + stick(19, 44, 28, B) + stick(41, 44, 28, G);
      case 5: return stick(15, 6, 28, G) + stick(45, 6, 28, B) + stick(30, 26, 28, R) + stick(15, 46, 28, B) + stick(45, 46, 28, G);
      case 6: return [14, 30, 46].map(function (x) { return stick(x, 8, 28, G) + stick(x, 44, 28, B); }).join("");
      case 7: return stick(30, 3, 21, R) + [14, 30, 46].map(function (x) { return stick(x, 29, 21, G) + stick(x, 55, 21, B); }).join("");
      case 8: return stick(11, 8, 28, G, 18) + stick(23, 8, 28, G, -18) + stick(37, 8, 28, G, 18) + stick(49, 8, 28, G, -18) +
        stick(11, 44, 28, B, -18) + stick(23, 44, 28, B, 18) + stick(37, 44, 28, B, -18) + stick(49, 44, 28, B, 18);
      default: return [3, 29, 55].map(function (y) { return stick(14, y, 21, G) + stick(30, y, 21, R) + stick(46, y, 21, B); }).join("");
    }
  }
  function man(n, red) {
    return "<text x=\"30\" y=\"35\" font-size=\"29\" fill=\"" + (red ? RED : NAVY) + "\" " + FONT + ">" + NUM[n - 1] + "</text>" +
      "<text x=\"30\" y=\"72\" font-size=\"31\" fill=\"" + RED + "\" " + FONT + ">萬</text>";
  }
  function hon(n) {
    if (n === 5) return '<rect x="12" y="14" width="36" height="52" rx="3" fill="none" stroke="' + BLUE + '" stroke-width="3.5"/><rect x="17" y="19" width="26" height="42" rx="2" fill="none" stroke="' + BLUE + '" stroke-width="1.4"/>';
    var c = n === 6 ? GREEN : n === 7 ? RED : NAVY;
    return "<text x=\"30\" y=\"57\" font-size=\"44\" fill=\"" + c + "\" " + FONT + ">" + HON[n - 1] + "</text>";
  }
  function flower(n) {
    var c = n <= 4 ? "#d23a86" : GREEN, petal = n <= 4 ? "#ff8cc0" : "#7fd89c";
    var fl = [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="11" cy="9" rx="3.2" ry="5.2" fill="' + petal + '" transform="rotate(' + a + ' 11 14)"/>'; }).join("") + '<circle cx="11" cy="14" r="2.4" fill="#f5c518"/>';
    return '<g transform="translate(36 0)">' + fl + "</g>" +
      "<text x=\"12\" y=\"22\" font-size=\"17\" fill=\"" + c + "\" " + FONT + ">" + ((n - 1) % 4 + 1) + "</text>" +
      "<text x=\"30\" y=\"66\" font-size=\"38\" fill=\"" + c + "\" " + FONT + ">" + FL[n - 1] + "</text>";
  }
  function face(t, red) {
    var n = Number(t.charAt(0)), s = t.charAt(1);
    if (s === "p") return pin(n, red);
    if (s === "s") return sou(n, red);
    if (s === "m") return man(n, red);
    if (s === "z") return hon(n);
    return flower(n);
  }
  var syms = [], done = {};
  function add(id, body) { if (!done[id]) { done[id] = 1; syms.push('<symbol id="' + id + '" viewBox="0 0 60 80">' + body + "</symbol>"); } }
  ["m", "p", "s"].forEach(function (s) { for (var n = 1; n <= 9; n++) add("mjt-" + n + s, face(n + s)); add("mjt-5" + s + "r", face("5" + s, true)); });
  for (var z = 1; z <= 7; z++) add("mjt-" + z + "z", face(z + "z"));
  for (var f = 1; f <= 8; f++) add("mjt-" + f + "f", face(f + "f"));
  var sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">' + syms.join("") + "</svg>";
  function inject() { if (!document.getElementById("mjt-1p")) document.body.insertAdjacentHTML("afterbegin", sprite); }
  if (document.body) inject(); else document.addEventListener("DOMContentLoaded", inject);
  window.MK_MJ = function (t, red) { return '<svg class="mjf" viewBox="0 0 60 80" aria-hidden="true"><use href="#mjt-' + t + (red ? "r" : "") + '"/></svg>'; };
})();
