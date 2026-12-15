// 娛樂聚寶盆：招牌（立體聚寶盆＋亮面字），和遊戲圖示同一套畫法：彩色漸層、高光、陰影
// 圖形與字都做成 <symbol>，畫面上用 <use> 引用，漸層只定義一次。
(function () {
  var defs = [];
  function lin(id, x1, y1, x2, y2, stops, user) {
    defs.push('<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + (user ? ' gradientUnits="userSpaceOnUse"' : "") + ">" +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : "") + "/>"; }).join("") + "</linearGradient>");
    return "url(#" + id + ")";
  }
  function rad(id, cx, cy, r, stops) {
    defs.push('<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : "") + "/>"; }).join("") + "</radialGradient>");
    return "url(#" + id + ")";
  }
  function shine(cx, cy, rx, ry, rot, op) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" opacity="' + (op || 0.6) + '"' + (rot ? ' transform="rotate(' + rot + " " + cx + " " + cy + ')"' : "") + "/>"; }
  function spark(x, y, r, fill, cls) {
    var k = r * 0.28;
    return '<path' + (cls ? ' class="' + cls + '"' : "") + ' d="M' + x + " " + (y - r) + " Q" + (x + k) + " " + (y - k) + " " + (x + r) + " " + y + " Q" + (x + k) + " " + (y + k) + " " + x + " " + (y + r) + " Q" + (x - k) + " " + (y + k) + " " + (x - r) + " " + y + " Q" + (x - k) + " " + (y - k) + " " + x + " " + (y - r) + 'Z" fill="' + fill + '"/>';
  }
  defs.push('<filter id="lg-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#14031f" flood-opacity=".55"/></filter>');
  var SH = ' filter="url(#lg-sh)"';

  // ── 色票 ──
  var gold = lin("lg-gold", 0, 0, 1, 1, [[0, "#fff6b8"], [0.45, "#ffcf3f"], [1, "#c98300"]]);
  var goldH = lin("lg-goldh", 0, 0, 1, 0, [[0, "#b87700"], [0.3, "#ffe07a"], [0.55, "#fff6c4"], [0.8, "#ffc531"], [1, "#a86a00"]]);
  var bowl = lin("lg-bowl", 0, 0, 0, 1, [[0, "#ff8fe0"], [0.4, "#e8309f"], [1, "#6e1289"]]);
  var bowlSide = rad("lg-bowls", ".5", ".15", ".9", [[0, "#ffffff", 0], [0.7, "#2a0640", 0], [1, "#2a0640", 0.55]]);
  var inside = rad("lg-in", ".5", ".35", ".75", [[0, "#7a2a9e"], [1, "#22063a"]]);
  var glow = rad("lg-glow", ".5", ".5", ".5", [[0, "#ffe27a", 0.75], [0.45, "#ff9be6", 0.25], [1, "#ff4fd8", 0]]);
  var gem = lin("lg-gem", 0, 0, 1, 1, [[0, "#e6feff"], [0.45, "#3ef2ff"], [1, "#0a7fa8"]]);
  var disco = rad("lg-disco", ".35", ".3", ".8", [[0, "#ffffff"], [0.45, "#cfd4ea"], [1, "#5d6488"]]);
  var mic = lin("lg-mic", 0, 0, 1, 0, [[0, "#a5106d"], [0.45, "#ff5cc8"], [1, "#8a0d5c"]]);
  var dieF = lin("lg-die", 0, 0, 1, 1, [[0, "#ff9aa6"], [0.5, "#ff3b55"], [1, "#b50f2a"]]);
  var cardP = lin("lg-cp", 0, 0, 1, 1, [[0, "#ffc2ec"], [1, "#ff4fbf"]]);
  var cardC = lin("lg-cc", 0, 0, 1, 1, [[0, "#d4fcff"], [1, "#2fd6ec"]]);
  var cardG = lin("lg-cg", 0, 0, 1, 1, [[0, "#c8ffe4"], [1, "#20c47d"]]);
  defs.push('<clipPath id="lg-dclip"><circle cx="0" cy="0" r="15"/></clipPath>');

  // ── 聚寶盆（200×200）──
  function card(rot, fill, suit) {
    return '<g transform="translate(58 124) rotate(' + rot + ')">' +
      '<rect x="-15" y="-50" width="30" height="42" rx="5" fill="' + fill + '"/>' +
      '<rect x="-11.5" y="-46.5" width="23" height="35" rx="3.2" fill="#fff" opacity=".9"/>' + (suit || "") +
      shine(-8, -42, 2.5, 6, 0, 0.7) + "</g>";
  }
  var heart = '<path transform="translate(0 -29) scale(1.25)" d="M0 -3 C-1.6 -7 -7.5 -5.8 -6 -0.8 L0 5.5 L6 -0.8 C7.5 -5.8 1.6 -7 0 -3Z" fill="#20c47d"/>';
  var mark =
    '<circle cx="100" cy="98" r="92" fill="' + glow + '"/>' +
    spark(26, 46, 11, "#fff3a8", "lg-tw1") + spark(176, 34, 9, "#c9fdff", "lg-tw2") + spark(160, 84, 5, "#ffd0f3", "lg-tw3") +
    // 音符
    '<g transform="translate(40 82) rotate(-12)"' + SH + '><path d="M4 0 V-22 q9 3 10 12 q-4 -4 -10 -5" fill="none" stroke="#3ef2ff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="0" cy="0" rx="6" ry="4.6" transform="rotate(-22)" fill="#3ef2ff"/></g>' +
    // 底座＋影子
    '<ellipse cx="100" cy="194" rx="58" ry="5" fill="#0d0218" opacity=".5"/>' +
    '<path d="M70 174 L64 190 Q100 198 136 190 L130 174 Z" fill="' + goldH + '"/>' +
    '<path d="M64 190 Q100 198 136 190" fill="none" stroke="#9a6200" stroke-width="2" stroke-linecap="round"/>' +
    // 盆口（後半圈）與盆內
    '<ellipse cx="100" cy="124" rx="80" ry="17" fill="none" stroke="' + goldH + '" stroke-width="8"/>' +
    '<ellipse cx="100" cy="124" rx="76" ry="13.5" fill="' + inside + '"/>' +
    // 盆裡的東西：左邊撲克牌、右邊麥克風、中間元寶、前面銅錢和骰子
    '<g' + SH + ">" + card(-40, cardP) + card(-24, cardC) + card(-8, cardG, heart) + "</g>" +
    '<g transform="translate(142 122) rotate(26)"' + SH + ">" +
      '<path d="M-9 -44 H9 L5 0 Q0 4 -5 0 Z" fill="' + mic + '"/>' +
      '<path d="M-5.5 -41 L-2.5 -4" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="-11" y="-51" width="22" height="9" rx="3" fill="' + goldH + '"/>' +
      '<g transform="translate(0 -64)"><circle r="15" fill="' + disco + '"/>' +
      '<g clip-path="url(#lg-dclip)" stroke="#4a5275" stroke-opacity=".35" stroke-width="1.2"><path d="M-16 -10h32M-16 -5h32M-16 0h32M-16 5h32M-16 10h32M-10 -16v32M-5 -16v32M0 -16v32M5 -16v32M10 -16v32"/></g>' +
      shine(-5, -6, 4, 6, -30, 0.85) + "</g></g>" +
    // 元寶
    '<g' + SH + ">" +
      '<ellipse cx="100" cy="88" rx="23" ry="21" fill="' + gold + '"/>' + shine(92, 80, 6, 9, -25, 0.75) +
      '<path d="M56 104 Q52 78 72 76 Q80 96 100 96 Q120 96 128 76 Q148 78 144 104 Q126 122 100 122 Q74 122 56 104 Z" fill="' + gold + '"/>' +
      '<path d="M72 76 Q80 96 100 96 Q120 96 128 76" fill="none" stroke="#a86a00" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>' +
      shine(63, 92, 3.5, 9, -18, 0.7) + shine(137, 91, 2.5, 7, 18, 0.45) +
    "</g>" +
    // 銅錢：左前方一小疊平放的，右邊一枚斜靠著
    '<g' + SH + ">" +
      [0, 1, 2].map(function (k) { var y = 124 - k * 4.6; return '<ellipse cx="74" cy="' + (y + 1.6) + '" rx="13" ry="5" fill="#a86a00"/><ellipse cx="74" cy="' + y + '" rx="13" ry="5" fill="' + gold + '"/>'; }).join("") +
      '<rect x="71" y="113.2" width="6" height="2.6" fill="#8a5600"/>' + shine(68, 113.5, 3, 1.4, 0, 0.8) +
      '<g transform="translate(126 117) rotate(22)"><circle r="10.5" fill="' + gold + '"/><circle r="7.6" fill="none" stroke="#b87700" stroke-width="1.4" opacity=".7"/><rect x="-3.2" y="-3.2" width="6.4" height="6.4" fill="#8a5600"/>' + shine(-4, -4.5, 2.4, 3.8, -30, 0.8) + "</g>" +
    "</g>" +
    // 骰子
    '<g transform="translate(158 114) rotate(18)"' + SH + '><rect x="-12" y="-12" width="24" height="24" rx="6" fill="' + dieF + '"/>' +
      '<circle cx="-5.5" cy="-5.5" r="2.6" fill="#fff"/><circle cx="0" cy="0" r="2.6" fill="#fff"/><circle cx="5.5" cy="5.5" r="2.6" fill="#fff"/>' + shine(-6, -8, 4, 2, -20, 0.7) + "</g>" +
    // 盆身（蓋住東西的下半部）
    '<path d="M20 124 A80 17 0 0 0 180 124 C178 160 146 180 100 182 C54 180 22 160 20 124 Z" fill="' + bowl + '"/>' +
    '<path d="M20 124 A80 17 0 0 0 180 124 C178 160 146 180 100 182 C54 180 22 160 20 124 Z" fill="' + bowlSide + '"/>' +
    '<path d="M32 148 Q100 176 168 148" fill="none" stroke="' + goldH + '" stroke-width="3.2" stroke-linecap="round"/>' +
    [[52, 160], [148, 160], [76, 168], [124, 168]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="#ffe07a"/>'; }).join("") +
    // 盆身中間的寶石
    '<g' + SH + '><path d="M100 146 L113 160 L100 174 L87 160 Z" fill="' + gem + '" stroke="#ffd84d" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M100 150 L107 159 L100 160 Z" fill="#fff" opacity=".75"/></g>' +
    shine(40, 146, 6, 15, 28, 0.45) +
    // 盆口前半圈
    '<path d="M20 124 A80 17 0 0 0 180 124" fill="none" stroke="' + goldH + '" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M34 130 A80 17 0 0 0 82 140" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>';

  // ── 字（330×96）──
  var FONT = 'font-family="&quot;Noto Sans CJK TC&quot;, &quot;PingFang TC&quot;, &quot;Noto Sans TC&quot;, &quot;Microsoft JhengHei&quot;, sans-serif" font-weight="900" font-size="66" text-anchor="middle" textLength="306" lengthAdjust="spacingAndGlyphs"';
  var wC = lin("lg-wc", 0, 22, 0, 80, [[0, "#f4ffff"], [0.38, "#9ff7ff"], [0.6, "#22cdee"], [1, "#0a7aa6"]], true);
  var wG = lin("lg-wg", 0, 22, 0, 80, [[0, "#fffbe6"], [0.38, "#ffe27a"], [0.62, "#ffad1f"], [1, "#e06a00"]], true);
  var wO = lin("lg-wo", 0, 14, 0, 86, [[0, "#ff7ad9"], [1, "#7a14b8"]], true);
  var gloss = lin("lg-wgl", 0, 18, 0, 56, [[0, "#ffffff", 0.75], [0.6, "#ffffff", 0.15], [1, "#ffffff", 0]], true);
  function txt(extra, spans) { return "<text x=\"165\" y=\"74\" " + FONT + " " + extra + ">" + spans + "</text>"; }
  var plain = "娛樂聚寶盆";
  defs.push('<clipPath id="lg-wclip">' + txt("", plain) + "</clipPath>");
  var word =
    txt('transform="translate(0 6)" fill="#1b0530" stroke="#1b0530" stroke-width="16" stroke-linejoin="round"', plain) +
    txt('fill="' + wO + '" stroke="' + wO + '" stroke-width="11" stroke-linejoin="round"', plain) +
    txt("", '<tspan fill="' + wC + '">娛樂</tspan><tspan fill="' + wG + '">聚寶盆</tspan>') +
    '<rect x="0" y="0" width="330" height="96" fill="' + gloss + '" clip-path="url(#lg-wclip)"/>' +
    spark(306, 18, 10, "#fffbe6", "lg-tw2") + spark(26, 82, 6, "#c9fdff", "lg-tw1");

  var sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>' + defs.join("") + "</defs>" +
    '<symbol id="lg-mark" viewBox="0 0 200 200" overflow="visible">' + mark + "</symbol>" +
    '<symbol id="lg-word" viewBox="0 0 330 96" overflow="visible">' + word + "</symbol></svg>";
  function inject() { if (!document.getElementById("lg-mark")) document.body.insertAdjacentHTML("afterbegin", sprite); }
  if (document.body) inject(); else document.addEventListener("DOMContentLoaded", inject);

  window.MK_LOGO = {
    big: function () {
      return '<div class="logo"><svg class="logo-mark" viewBox="0 0 200 200" aria-hidden="true"><use href="#lg-mark"/></svg>' +
        '<h1 class="logo-t"><svg class="logo-word" viewBox="0 0 330 96" aria-hidden="true"><use href="#lg-word"/></svg><span class="sr-only">娛樂聚寶盆</span></h1></div>';
    },
    mini: function () {
      return '<span class="brand-mini"><svg class="bm-mark" viewBox="0 0 200 200" aria-hidden="true"><use href="#lg-mark"/></svg><svg class="bm-word" viewBox="0 0 330 96" aria-hidden="true"><use href="#lg-word"/></svg><span class="sr-only">娛樂聚寶盆</span></span>';
    },
    // 單獨一張 SVG（做網站小圖示用）
    standalone: function (bg) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>' + defs.join("") + "</defs>" + (bg || "") + mark + "</svg>";
    },
  };
})();
