// 娛樂聚寶盆：自製立體圖示（彩色漸層、高光、陰影）。
// 全部畫在一個隱藏的 SVG sprite 裡，畫面上用 <use> 引用，漸層和陰影只定義一次。
(function () {
  var defs = [];
  function lin(id, dir, stops) {
    var xy = { v: 'x1="0" y1="0" x2="0" y2="1"', h: 'x1="0" y1="0" x2="1" y2="0"', d: 'x1="0" y1="0" x2="1" y2="1"' }[dir];
    defs.push('<linearGradient id="' + id + '" ' + xy + ">" + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join("") + "</linearGradient>");
    return "url(#" + id + ")";
  }
  function rad(id, cx, cy, r, stops) {
    defs.push('<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join("") + "</radialGradient>");
    return "url(#" + id + ")";
  }
  // 常用色票
  var PINK = [[0, "#ffa6e6"], [0.55, "#ff4fbf"], [1, "#b3167a"]];
  var CYAN = [[0, "#c2fbff"], [0.5, "#2fd6ec"], [1, "#0b7d96"]];
  var GOLD = [[0, "#fff3a8"], [0.5, "#ffc93c"], [1, "#c78a00"]];
  var PURP = [[0, "#d2c2ff"], [0.5, "#8b5cff"], [1, "#4a22b8"]];
  var SILV = [[0, "#8f96b3"], [0.5, "#f4f6ff"], [1, "#7d84a3"]];
  var CREAM = [[0, "#fffaf0"], [1, "#f0d2a8"]];
  var SH = 'filter="url(#ic-sh)"';
  function shine(cx, cy, rx, ry, rot, op) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" opacity="' + (op || 0.6) + '"' + (rot ? ' transform="rotate(' + rot + " " + cx + " " + cy + ')"' : "") + "/>"; }
  function note(x, y, fill, s) { // 單個音符：x,y 是符頭中心
    s = s || 1;
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path d="M3.2 0 V-15 q6 2 7 8 q-3 -3 -7 -3.4" fill="none" stroke="' + fill + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<ellipse cx="0" cy="0" rx="4.2" ry="3.2" transform="rotate(-22)" fill="' + fill + '"/></g>';
  }
  function bolt(x, y, s, fill) {
    return '<path transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M5 0 L0 10 h5 l-3 9 9 -12 h-5 l3 -7z" fill="' + fill + '" stroke="#e08a00" stroke-width=".8" stroke-linejoin="round"/>';
  }
  function spark(x, y, r, fill) {
    return '<path d="M' + x + " " + (y - r) + " L" + (x + r * 0.28) + " " + (y - r * 0.28) + " L" + (x + r) + " " + y + " L" + (x + r * 0.28) + " " + (y + r * 0.28) + " L" + x + " " + (y + r) + " L" + (x - r * 0.28) + " " + (y + r * 0.28) + " L" + (x - r) + " " + y + " L" + (x - r * 0.28) + " " + (y - r * 0.28) + 'Z" fill="' + fill + '"/>';
  }
  function card(x, y, w, h, fill, rot, extra) {
    return '<g transform="rotate(' + rot + ' 32 58)"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4.5" fill="' + fill + '" stroke="#fff" stroke-width="2.2"/>' + (extra || "") +
      '<path d="M' + (x + 3) + " " + (y + 3) + " h" + w * 0.33 + " l-" + w * 0.33 + " " + h * 0.33 + 'z" fill="#fff" opacity=".25"/></g>';
  }

  var I = {};

  // ── 開口唱 ──
  I.kill = (function () {
    var head = rad("k-head", ".35", ".3", ".8", [[0, "#ffffff"], [0.45, "#c9cfe6"], [1, "#5d6488"]]);
    var gold = lin("k-gold", "h", [[0, "#b8860b"], [0.5, "#ffe08a"], [1, "#b07a00"]]);
    var hand = lin("k-hand", "h", [[0, "#a5106d"], [0.45, "#ff5cc8"], [1, "#8a0d5c"]]);
    var bl = lin("k-bolt", "v", [[0, "#fff38a"], [1, "#ffb300"]]);
    defs.push('<clipPath id="k-clip"><circle cx="32" cy="18" r="13.5"/></clipPath>');
    return spark(52, 8, 6, "#fff3a8") +
      '<g ' + SH + ' transform="rotate(-22 32 34)">' +
      '<path d="M23.5 35 H40.5 L36 60 Q32 63.5 28 60 Z" fill="' + hand + '"/>' +
      '<path d="M26.5 37 L29.5 59" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>' +
      '<rect x="22" y="29" width="20" height="7.5" rx="2.6" fill="' + gold + '"/>' +
      '<circle cx="32" cy="18" r="13.5" fill="' + head + '"/>' +
      '<g clip-path="url(#k-clip)" stroke="#4a5275" stroke-opacity=".35" stroke-width="1.1"><path d="M16 10h32M16 15h32M16 20h32M16 25h32M22 2v32M27 2v32M32 2v32M37 2v32M42 2v32"/></g>' +
      shine(26.5, 11.5, 5.4, 3.4, -30, 0.85) + "</g>" + bolt(6, 34, 1.15, bl);
  })();

  I.relay = (function () {
    var a = lin("r-a", "d", PINK), b = lin("r-b", "d", CYAN), y = lin("r-y", "h", [[0, "#fff08a"], [1, "#ffb000"]]);
    return '<g ' + SH + '>' +
      '<path d="M14 30 Q24 8 42 16" fill="none" stroke="' + y + '" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="1 6.5"/>' +
      '<path d="M38 10 L46 16 L37 20 Z" fill="#ffc21a"/>' +
      '<rect x="20.5" y="26" width="3.6" height="24" rx="1.8" fill="' + a + '"/><path d="M22.5 26 q9 3 9 12 q-3 -5 -9 -6 z" fill="' + a + '"/>' +
      '<ellipse cx="16" cy="50" rx="8" ry="6" transform="rotate(-22 16 50)" fill="' + a + '"/>' + shine(13.5, 47.5, 3, 1.8, -22, 0.7) +
      '<rect x="48.5" y="16" width="3.6" height="24" rx="1.8" fill="' + b + '"/><path d="M50.5 16 q9 3 9 12 q-3 -5 -9 -6 z" fill="' + b + '"/>' +
      '<ellipse cx="44" cy="40" rx="8" ry="6" transform="rotate(-22 44 40)" fill="' + b + '"/>' + shine(41.5, 37.5, 3, 1.8, -22, 0.7) +
      "</g>";
  })();

  I.keyword = (function () {
    var g = lin("kw-g", "d", GOLD), p = lin("kw-p", "d", PINK);
    return '<g ' + SH + ' transform="rotate(38 32 32)">' +
      '<rect x="30" y="27.5" width="30" height="8" rx="4" fill="' + g + '"/>' +
      '<rect x="47" y="34" width="4.5" height="9" rx="1.5" fill="' + g + '"/><rect x="54" y="34" width="4.5" height="6.5" rx="1.5" fill="' + g + '"/>' +
      '<circle cx="20" cy="31.5" r="15" fill="' + g + '"/><circle cx="20" cy="31.5" r="8.5" fill="#2a1a52"/>' +
      '<path d="M8 25 A13 13 0 0 1 20 17.5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M31 29.5 H57" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>' +
      "</g>" + note(21, 29.5, p, 0.62);
  })();

  // ── 聽歌猜歌 ──
  I.guess = (function () {
    var band = lin("g-band", "v", [[0, "#b3a6ff"], [1, "#5236e0"]]), cup = lin("g-cup", "d", PINK), pad = lin("g-pad", "v", [[0, "#4b3a86"], [1, "#1d1344"]]);
    return '<g ' + SH + '>' +
      '<path d="M12 40 V31 A20 20 0 0 1 52 31 V40" fill="none" stroke="' + band + '" stroke-width="6.5" stroke-linecap="round"/>' +
      '<path d="M14.5 29 A17.5 17.5 0 0 1 29 13.8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/>' +
      '<rect x="17" y="35" width="7" height="19" rx="3.5" fill="' + pad + '"/><rect x="40" y="35" width="7" height="19" rx="3.5" fill="' + pad + '"/>' +
      '<rect x="5" y="33" width="15" height="23" rx="6.5" fill="' + cup + '"/><rect x="44" y="33" width="15" height="23" rx="6.5" fill="' + cup + '"/>' +
      '<rect x="8" y="35.5" width="4.2" height="12" rx="2.1" fill="#fff" opacity=".55"/><rect x="47" y="35.5" width="4.2" height="12" rx="2.1" fill="#fff" opacity=".55"/>' +
      note(29, 32, "#ffd23f", 0.75) + "</g>";
  })();

  I.hum = (function () {
    var b = lin("h-b", "d", PURP), p = lin("h-p", "d", PINK);
    return '<g ' + SH + '>' +
      '<path d="M14 10 H42 A8 8 0 0 1 50 18 V32 A8 8 0 0 1 42 40 H26 L13 51 L17 40 H14 A8 8 0 0 1 6 32 V18 A8 8 0 0 1 14 10 Z" fill="' + b + '"/>' +
      '<path d="M13 13.5 H40" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M12.5 26 q4 -7 8 0 t8 0 t8 0 t7 0" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>' +
      "</g>" + note(53, 52, p, 0.8) + note(56, 22, "#ffd23f", 0.6);
  })();

  I.emoji = (function () {
    var face = rad("e-face", ".38", ".3", ".78", [[0, "#fff6b8"], [0.55, "#ffd23f"], [1, "#e08600"]]);
    return '<g ' + SH + '>' +
      '<circle cx="29" cy="35" r="23" fill="' + face + '"/>' +
      '<path d="M16.5 31 q4.5 -5 9 0" fill="none" stroke="#5b3a00" stroke-width="2.8" stroke-linecap="round"/>' +
      '<ellipse cx="38" cy="29.5" rx="3" ry="3.9" fill="#5b3a00"/><circle cx="39" cy="28.2" r="1.1" fill="#fff"/>' +
      '<path d="M17 40 Q29 54 41 40 Q29 45 17 40 Z" fill="#7a2a00"/><ellipse cx="31" cy="46" rx="5" ry="3" fill="#ff7a9c"/>' +
      '<ellipse cx="14" cy="39" rx="3.4" ry="2.2" fill="#ff7a7a" opacity=".45"/><ellipse cx="44" cy="38" rx="3.4" ry="2.2" fill="#ff7a7a" opacity=".45"/>' +
      shine(20, 20, 6.5, 3.6, -35, 0.6) + "</g>" + note(51, 18, lin("e-n", "d", PINK), 0.85);
  })();

  I.quiz = (function () {
    var dome = rad("q-dome", ".35", ".25", ".85", [[0, "#ffb3b3"], [0.5, "#ff2d4a"], [1, "#a50f26"]]);
    var side = lin("q-side", "v", [[0, "#5b48a8"], [1, "#1d1344"]]);
    return '<g ' + SH + '>' +
      '<path d="M8 41 V50 A24 7.5 0 0 0 56 50 V41 Z" fill="' + side + '"/>' +
      '<ellipse cx="32" cy="41" rx="24" ry="7.5" fill="#6d5ac0"/>' +
      '<path d="M13 41 C13 20 51 20 51 41 Q32 47 13 41 Z" fill="' + dome + '"/>' +
      shine(23.5, 29, 6, 3.4, -28, 0.75) +
      '<path d="M12 49 A24 6 0 0 0 30 56" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.6" stroke-linecap="round"/>' +
      "</g>" + bolt(48, 2, 1.15, lin("q-b", "v", [[0, "#fff38a"], [1, "#ffb300"]]));
  })();

  I.fill = (function () {
    var paper = lin("f-p", "v", [[0, "#ffffff"], [1, "#e2dcf6"]]), hl = lin("f-h", "h", [[0, "#fff08a"], [1, "#ffc21a"]]);
    var body = lin("f-pen", "h", [[0, "#ffb300"], [0.5, "#ffe066"], [1, "#e08a00"]]);
    return '<g ' + SH + '>' +
      '<path d="M12 10 Q12 7 15 7 H39 L48 16 V53 Q48 56 45 56 H15 Q12 56 12 53 Z" fill="' + paper + '"/>' +
      '<path d="M39 7 V13 Q39 16 42 16 H48 Z" fill="#c9c0ea"/>' +
      '<rect x="18" y="15" width="17" height="3" rx="1.5" fill="#b7aee0"/><rect x="18" y="22" width="24" height="3" rx="1.5" fill="#b7aee0"/>' +
      '<rect x="17" y="29" width="21" height="7" rx="3.5" fill="' + hl + '"/><text x="27.5" y="35" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="7" fill="#a35a00" text-anchor="middle">? ?</text>' +
      '<rect x="18" y="40" width="22" height="3" rx="1.5" fill="#b7aee0"/><rect x="18" y="47" width="13" height="3" rx="1.5" fill="#b7aee0"/>' +
      '<g transform="rotate(38 48 42)"><rect x="44.5" y="22" width="7" height="24" fill="' + body + '"/><rect x="44.5" y="18" width="7" height="5" rx="1.5" fill="#ff8ab8"/><rect x="44.5" y="22" width="7" height="2" fill="#c9cfe6"/>' +
      '<path d="M44.5 46 h7 l-3.5 8z" fill="#f6d7a6"/><path d="M46.8 51.3 h2.4 l-1.2 2.7z" fill="#3b2a6b"/></g>' +
      "</g>";
  })();

  I.bingo = (function () {
    var p = rad("b-p", ".35", ".3", ".8", [[0, "#ffc4ee"], [0.5, "#ff4fbf"], [1, "#a3126d"]]);
    var c = rad("b-c", ".35", ".3", ".8", [[0, "#c8fcff"], [0.5, "#20c4dc"], [1, "#0b6f86"]]);
    return '<g ' + SH + '>' +
      '<circle cx="45" cy="22" r="14" fill="' + c + '"/><circle cx="45" cy="22" r="6.4" fill="#fff"/>' +
      '<text x="45" y="25.4" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="9" fill="#0b6f86" text-anchor="middle">7</text>' + shine(39, 14, 4, 2.4, -35, 0.7) +
      '<circle cx="25" cy="39" r="19" fill="' + p + '"/><circle cx="25" cy="39" r="9.5" fill="#fff"/>' +
      note(23.5, 43, "#d6248f", 0.62) + shine(16, 28, 5.5, 3.2, -35, 0.7) +
      "</g>";
  })();

  I.timeline = (function () {
    var disc = rad("t-d", ".5", ".5", ".5", [[0, "#5a4f8f"], [0.7, "#2a2150"], [1, "#151030"]]);
    function rec(cx, cy, r, label) {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + disc + '" stroke="#9d8cf0" stroke-opacity=".7" stroke-width="1.2"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * 0.78 + '" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * 0.6 + '" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * 0.38 + '" fill="' + label + '"/><circle cx="' + cx + '" cy="' + cy + '" r="1.4" fill="#0b0818"/>' +
        '<path d="M' + (cx - r * 0.78) + " " + (cy - r * 0.2) + " A" + r * 0.8 + " " + r * 0.8 + " 0 0 1 " + (cx - r * 0.2) + " " + (cy - r * 0.78) + '" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>';
    }
    return '<g ' + SH + '>' + rec(13, 47, 11, lin("t-y", "d", GOLD)) + rec(30, 37, 14, lin("t-c", "d", CYAN)) + rec(48, 24, 16, lin("t-p", "d", PINK)) + "</g>" +
      '<path d="M4 60 H60" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="2 3" stroke-linecap="round"/>';
  })();

  I.cards = (function () {
    var a = lin("c-a", "d", PURP), b = lin("c-b", "d", PINK), r = rad("c-r", ".35", ".3", ".8", [[0, "#ffb3b3"], [0.5, "#ff2d4a"], [1, "#a50f26"]]);
    return '<g ' + SH + '>' +
      card(14, 12, 24, 36, a, -14, note(25.5, 33, "#ffd23f", 0.8)) +
      card(24, 10, 24, 36, b, 10, note(35, 31, "#ffd23f", 0.8)) +
      '<circle cx="48" cy="48" r="10" fill="' + r + '" stroke="#fff" stroke-width="2"/>' +
      '<text x="48" y="51.6" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="9.5" fill="#fff" text-anchor="middle">VS</text>' +
      "</g>";
  })();

  // ── 畫畫 ──
  I.draw = (function () {
    var pal = lin("d-pal", "d", [[0, "#ffe9c2"], [0.6, "#f2bf73"], [1, "#c98a35"]]), hd = lin("d-hd", "h", [[0, "#7a3cff"], [1, "#b98bff"]]), fe = lin("d-fe", "h", SILV);
    return '<g ' + SH + '>' +
      '<path d="M29 11 C45 11 55 20 55 31 C55 39 49 42 44 40 C39 38 35 41 37 47 C39 53 34 57 27 57 C14 57 5 47 5 34 C5 21 15 11 29 11 Z" fill="' + pal + '"/>' +
      '<path d="M11 27 C14 19 20 15 28 14.5" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>' +
      [[16, 25, "#ff4d6d"], [27, 20, "#ffcf33"], [38, 23, "#3fa9ff"], [13, 38, "#34d399"], [21, 48, "#a855f7"]].map(function (b) {
        return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="4.6" fill="' + b[2] + '"/><circle cx="' + (b[0] - 1.6) + '" cy="' + (b[1] - 1.6) + '" r="1.4" fill="#fff" opacity=".75"/>';
      }).join("") +
      '<g transform="rotate(40 50 34)"><rect x="47.5" y="10" width="5" height="20" rx="2.5" fill="' + hd + '"/><rect x="47" y="29" width="6" height="6" fill="' + fe + '"/><path d="M47 35 h6 l-1 7 q-2 4 -4 0z" fill="#ff4fbf"/></g>' +
      "</g>";
  })();

  I.telephone = (function () {
    var red = lin("tp-r", "v", [[0, "#ff9a9a"], [0.5, "#e8233f"], [1, "#9e0f26"]]), hand = lin("tp-h", "v", [[0, "#ff7a8a"], [1, "#b3112c"]]), dial = rad("tp-d", ".4", ".35", ".75", [[0, "#fffaf0"], [1, "#e6cf9f"]]);
    var holes = "";
    for (var i = 0; i < 9; i++) { var a = (-200 + i * 26) * Math.PI / 180; holes += '<circle cx="' + (32 + Math.cos(a) * 6.6).toFixed(2) + '" cy="' + (42 + Math.sin(a) * 6.6).toFixed(2) + '" r="1.55" fill="#b38a4e"/>'; }
    return '<g ' + SH + '>' +
      '<path d="M10 52 L16 31 Q17.5 27 22 27 H42 Q46.5 27 48 31 L54 52 Q55 56 51 56 H13 Q9 56 10 52 Z" fill="' + red + '"/>' +
      '<path d="M18 31 Q19 29.5 22 29.5 H42" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round" fill="none"/>' +
      '<circle cx="32" cy="42" r="10.5" fill="' + dial + '"/>' + holes + '<circle cx="32" cy="42" r="3" fill="#e8233f"/>' +
      '<path d="M7 22 Q7 11 18 11 H46 Q57 11 57 22 Q57 26.5 52.5 26.5 H47 Q44 26.5 44 23.5 V20 H20 V23.5 Q20 26.5 17 26.5 H11.5 Q7 26.5 7 22 Z" fill="' + hand + '"/>' +
      '<path d="M12 15.5 Q14 13.5 19 13.5 H45" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
      "</g>";
  })();

  // ── 推理嘴砲 ──
  I.undercover = (function () {
    var crown = lin("u-c", "v", [[0, "#a08ce8"], [1, "#3d2f7a"]]), brim = lin("u-b", "v", [[0, "#8b77d6"], [1, "#2b2060"]]), lens = lin("u-l", "d", [[0, "#5a4a9a"], [1, "#0b0618"]]);
    return '<g ' + SH + '>' +
      '<ellipse cx="32" cy="29" rx="29" ry="7.5" fill="' + brim + '"/>' +
      '<path d="M15 29 C15 13 21 8 27 10 Q32 13 37 10 C43 8 49 13 49 29 Q32 33 15 29 Z" fill="' + crown + '"/>' +
      '<path d="M15.5 23.5 Q32 27.5 48.5 23.5 L49 29 Q32 33 15 29 Z" fill="#ff4fbf"/>' +
      '<path d="M19 15 Q21 11 25 11" stroke="#fff" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
      '<path d="M10 40 Q10 36 14 36 H27 Q30 36 30 39 Q30 50 20 50 Q10 50 10 40 Z" fill="' + lens + '" stroke="#c9b8ff" stroke-width="1.4"/>' +
      '<path d="M54 40 Q54 36 50 36 H37 Q34 36 34 39 Q34 50 44 50 Q54 50 54 40 Z" fill="' + lens + '" stroke="#c9b8ff" stroke-width="1.4"/>' +
      '<path d="M30 39 Q32 37 34 39" stroke="#c9b8ff" stroke-width="2.2" fill="none"/>' +
      '<path d="M14 40 L19 37.5 M38 40 L43 37.5" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>' +
      "</g>";
  })();

  I.justone = (function () {
    var glass = rad("j-g", ".4", ".35", ".75", [[0, "#fffbe0"], [0.5, "#ffe066"], [1, "#ffae00"]]), base = lin("j-s", "h", SILV);
    return '<circle cx="32" cy="26" r="24" fill="#ffd84d" opacity=".16"/>' +
      '<g ' + SH + '>' +
      '<path d="M32 5 C20 5 12 14 12 25 C12 33 17 37 21 42 C23 45 23 47 23 49 H41 C41 47 41 45 43 42 C47 37 52 33 52 25 C52 14 44 5 32 5 Z" fill="' + glass + '"/>' +
      '<path d="M27 42 V36 M37 42 V36" stroke="#c98a35" stroke-width="1.6" stroke-linecap="round"/><path d="M27 36 c0 -5 2.5 -5 2.5 -1.5 c0 3.5 2.5 3.5 2.5 0 c0 -3.5 2.5 -3.5 2.5 0 c0 3.5 2.5 3.5 2.5 1.5" stroke="#e07b00" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      shine(23.5, 17, 4.6, 7.5, 25, 0.7) +
      '<rect x="22.5" y="48.5" width="19" height="4.6" rx="2.3" fill="' + base + '"/><rect x="23.5" y="52.6" width="17" height="4.2" rx="2.1" fill="' + base + '"/>' +
      '<path d="M27 56.5 h10 l-2 4 h-6 z" fill="#3b2a6b"/>' +
      "</g>";
  })();

  I.masq = (function () {
    var m = lin("mq-m", "d", [[0, "#e3a6ff"], [0.5, "#9b3bea"], [1, "#4a0f8a"]]), g = lin("mq-g", "d", GOLD), cd = lin("mq-c", "v", CREAM);
    return '<g ' + SH + '>' +
      '<ellipse cx="46" cy="55" rx="11" ry="4" fill="#b07a00"/><rect x="35" y="47" width="22" height="8" fill="' + g + '"/><ellipse cx="46" cy="47" rx="11" ry="4" fill="#ffe58a"/>' +
      '<ellipse cx="46" cy="47" rx="11" ry="4" fill="#fff3a8" opacity=".6"/><rect x="35" y="40" width="22" height="7" fill="' + g + '"/><ellipse cx="46" cy="40" rx="11" ry="4" fill="#ffe58a" stroke="#c78a00" stroke-width=".8"/>' +
      '<text x="46" y="42.2" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="5.5" fill="#b07a00" text-anchor="middle">$</text>' +
'<path d="M4 24 C10 16 22 16 32 24 C42 16 54 16 60 24 C60 36 50 42 42 40 C36 38 34 34 32 34 C30 34 28 38 22 40 C14 42 4 36 4 24 Z" fill="' + m + '" stroke="' + g + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<ellipse cx="19.5" cy="29" rx="7" ry="4.6" transform="rotate(10 19.5 29)" fill="#0d0820"/><ellipse cx="44.5" cy="29" rx="7" ry="4.6" transform="rotate(-10 44.5 29)" fill="#0d0820"/>' +
      '<circle cx="32" cy="22.5" r="2.6" fill="' + g + '"/>' +
      '<path d="M9 21 Q14 17.5 20 18" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
      '<path d="M52 18 C54 8 60 4 62 3 C60 8 59 13 55 19 Z" fill="#ff7ad9"/><path d="M48 18 C48 10 52 5 54 4 C53 9 53 13 51 19 Z" fill="' + g + '"/>' +
      "</g>";
  })();

  I.liarbar = (function () {
    var beer = lin("lb-b", "h", [[0, "#ffb300"], [0.5, "#ffd84d"], [1, "#e08a00"]]), glass = lin("lb-gl", "h", [[0, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,.15)"]]), cd = lin("lb-c", "v", CREAM);
    return '<g ' + SH + '>' +
      '<g transform="rotate(-14 16 44)"><rect x="5" y="30" width="20" height="28" rx="3.5" fill="' + cd + '" stroke="#d9b07a" stroke-width="1.4"/>' +
      '<text x="15" y="49.5" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#c2185b" text-anchor="middle">A</text></g>' +
      '<path d="M47 24 H52 Q60 24 60 33 V40 Q60 49 52 49 H47" fill="none" stroke="#e9e4fb" stroke-width="4.5" stroke-linecap="round"/>' +
      '<rect x="20" y="18" width="29" height="40" rx="5" fill="' + glass + '" stroke="#fff" stroke-opacity=".8" stroke-width="1.6"/>' +
      '<rect x="23" y="26" width="23" height="29" rx="3" fill="' + beer + '"/>' +
      '<circle cx="29" cy="45" r="1.3" fill="#fff" opacity=".7"/><circle cx="37" cy="38" r="1.1" fill="#fff" opacity=".7"/><circle cx="33" cy="50" r=".9" fill="#fff" opacity=".7"/>' +
      '<path d="M18 24 C16 16 24 13 27 16 C29 10 38 10 40 15 C44 12 52 16 50 23 C50 27 46 28 44 27 L22 27 C19 27 18 26 18 24 Z" fill="#fffaf0"/>' +
      '<rect x="24" y="30" width="3" height="22" rx="1.5" fill="#fff" opacity=".55"/>' +
      "</g>";
  })();

  I.dice = (function () {
    var rt = lin("di-rt", "d", [[0, "#ff8a8a"], [1, "#ff4d5e"]]);
    return '<g ' + SH + ' stroke-linejoin="round" stroke-width="2.2">' +
      '<path d="M42 10 L56 18 L42 26 L28 18 Z" fill="' + rt + '" stroke="' + rt + '"/>' +
      '<path d="M28 18 L42 26 L42 42 L28 34 Z" fill="#d6283f" stroke="#d6283f"/>' +
      '<path d="M42 26 L56 18 L56 34 L42 42 Z" fill="#a8152c" stroke="#a8152c"/>' +
      '<ellipse cx="42" cy="18" rx="2.6" ry="1.5" fill="#fff"/><ellipse cx="35" cy="30" rx="1.5" ry="2.2" fill="#fff" transform="rotate(-28 35 30)"/><ellipse cx="49" cy="26" rx="1.5" ry="2.2" fill="#fff" transform="rotate(28 49 26)"/><ellipse cx="51.5" cy="32" rx="1.5" ry="2.2" fill="#fff" transform="rotate(28 51.5 32)"/>' +
      '<path d="M24 22 L40 31 L24 40 L8 31 Z" fill="#ffffff" stroke="#ffffff"/>' +
      '<path d="M8 31 L24 40 L24 58 L8 49 Z" fill="#e3ddf7" stroke="#e3ddf7"/>' +
      '<path d="M24 40 L40 31 L40 49 L24 58 Z" fill="#b9aee6" stroke="#b9aee6"/>' +
      '<ellipse cx="24" cy="31" rx="3" ry="1.7" fill="#e0213d" stroke="none"/>' +
      '<ellipse cx="12.5" cy="38" rx="1.7" ry="2.4" fill="#3b2a6b" stroke="none" transform="rotate(-28 12.5 38)"/><ellipse cx="19.5" cy="50" rx="1.7" ry="2.4" fill="#3b2a6b" stroke="none" transform="rotate(-28 19.5 50)"/>' +
      '<ellipse cx="28.5" cy="42" rx="1.7" ry="2.4" fill="#3b2a6b" stroke="none" transform="rotate(28 28.5 42)"/><ellipse cx="32" cy="45" rx="1.7" ry="2.4" fill="#3b2a6b" stroke="none" transform="rotate(28 32 45)"/><ellipse cx="35.5" cy="48" rx="1.7" ry="2.4" fill="#3b2a6b" stroke="none" transform="rotate(28 35.5 48)"/>' +
      "</g>";
  })();

  I.roach = (function () {
    var cd = lin("ro-c", "v", CREAM), bug = rad("ro-b", ".4", ".3", ".8", [[0, "#e3a26a"], [0.55, "#8a4a1c"], [1, "#4a2207"]]);
    var legs = "";
    [[-1, 30], [-1, 37], [-1, 44], [1, 30], [1, 37], [1, 44]].forEach(function (l) { legs += '<path d="M' + (32 + l[0] * 7) + " " + l[1] + " q" + l[0] * 6 + " -1 " + l[0] * 9 + ' 4" stroke="#4a2207" stroke-width="2" fill="none" stroke-linecap="round"/>'; });
    return '<g ' + SH + '>' +
      '<rect x="13" y="7" width="38" height="50" rx="5" fill="' + cd + '" stroke="#d9b07a" stroke-width="1.6" transform="rotate(-8 32 32)"/>' +
      legs +
      '<path d="M29 19 Q24 10 18 11 M35 19 Q40 10 46 11" stroke="#4a2207" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="32" cy="38" rx="9.5" ry="12.5" fill="' + bug + '"/>' +
      '<path d="M32 27 V50" stroke="#3a1a05" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<circle cx="32" cy="23" r="5.5" fill="#5b2c0c"/><circle cx="29.8" cy="22" r="1.5" fill="#fff"/><circle cx="34.2" cy="22" r="1.5" fill="#fff"/><circle cx="30" cy="22.3" r=".7" fill="#1a0a00"/><circle cx="34.4" cy="22.3" r=".7" fill="#1a0a00"/>' +
      shine(28.5, 33, 2.6, 5, 15, 0.55) +
      "</g>";
  })();

  // ── 卡牌桌遊 ──
  I.uno = (function () {
    var r = lin("un-r", "d", [[0, "#ff8a80"], [1, "#d1192b"]]), y = lin("un-y", "d", [[0, "#ffe680"], [1, "#f0a500"]]), b = lin("un-b", "d", [[0, "#7cc4ff"], [1, "#1663d6"]]);
    var oval = '<ellipse cx="32" cy="27" rx="7.5" ry="12" fill="#fff" opacity=".92" transform="rotate(28 32 27)"/>';
    return '<g ' + SH + '>' + card(20, 9, 24, 36, y, -20, oval) + card(20, 9, 24, 36, b, 0, oval) + card(20, 9, 24, 36, r, 20, oval) +
      '<text x="32" y="31.5" transform="rotate(20 32 58)" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="11" fill="#d1192b" text-anchor="middle">+2</text></g>';
  })();

  I.halli = (function () {
    var dome = rad("ha-d", ".35", ".3", ".8", [[0, "#fff6c2"], [0.5, "#ffd34d"], [1, "#c98d00"]]), base = lin("ha-b", "v", [[0, "#5b48a8"], [1, "#1d1344"]]);
    var straw = rad("ha-s", ".35", ".3", ".8", [[0, "#ff9a9a"], [0.55, "#f0213d"], [1, "#9e0f26"]]);
    return '<g ' + SH + '>' +
      '<rect x="4" y="47" width="42" height="8" rx="4" fill="' + base + '"/>' +
      '<path d="M8 48 C8 32 16 24 25 24 C34 24 42 32 42 48 Z" fill="' + dome + '"/>' +
      '<rect x="23" y="17" width="4" height="8" rx="1.5" fill="' + lin("ha-k", "h", SILV) + '"/><circle cx="25" cy="16" r="3.8" fill="' + rad("ha-kb", ".35", ".3", ".8", [[0, "#ffffff"], [1, "#8f96b3"]]) + '"/>' +
      shine(16.5, 34, 3.4, 6, 30, 0.65) +
      '<path d="M15 12 l-4 -4 M25 7 V2 M35 12 l4 -4" stroke="#ffd84d" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M51 31 C57 31 61 36 59 43 C57 50 53 56 51 56 C49 56 45 50 43 43 C41 36 45 31 51 31 Z" fill="' + straw + '"/>' +
      [[48, 38], [54, 38], [51, 44], [47.5, 47], [54.5, 47], [51, 51]].map(function (s) { return '<ellipse cx="' + s[0] + '" cy="' + s[1] + '" rx=".9" ry="1.3" fill="#ffe680"/>'; }).join("") +
      '<path d="M51 33 L45 29 L50 30.5 L51 26 L52 30.5 L57 29 Z" fill="#2fbf6a"/>' +
      "</g>";
  })();

  I.nimmt = (function () {
    var head = rad("n-h", ".4", ".3", ".8", [[0, "#ffffff"], [0.7, "#e9e4fb"], [1, "#b9aee6"]]), horn = lin("n-hn", "v", [[0, "#fff3d6"], [1, "#d9a85a"]]), snout = rad("n-s", ".4", ".3", ".8", [[0, "#ffd3e2"], [1, "#ff6f9e"]]);
    return '<g ' + SH + '>' +
      '<path d="M18 15 C11 13 8 7 10 2 C13 7 17 9 22 10 Z" fill="' + horn + '"/><path d="M46 15 C53 13 56 7 54 2 C51 7 47 9 42 10 Z" fill="' + horn + '"/>' +
      '<ellipse cx="8.5" cy="24" rx="8" ry="4.5" transform="rotate(-22 8.5 24)" fill="#e9e4fb"/><ellipse cx="9" cy="24" rx="4.5" ry="2.2" transform="rotate(-22 9 24)" fill="#ff9dbb"/>' +
      '<ellipse cx="55.5" cy="24" rx="8" ry="4.5" transform="rotate(22 55.5 24)" fill="#e9e4fb"/><ellipse cx="55" cy="24" rx="4.5" ry="2.2" transform="rotate(22 55 24)" fill="#ff9dbb"/>' +
      '<ellipse cx="32" cy="30" rx="18" ry="19" fill="' + head + '"/>' +
      '<path d="M18 22 C17 15 24 11 29 13 C31 17 27 23 22 25 C20 26 18 25 18 22 Z" fill="#2a1f45"/><path d="M41 15 C45 14 48 17 47 20 C44 20 41 18 41 15 Z" fill="#2a1f45"/>' +
      '<circle cx="24.5" cy="30" r="3" fill="#1a1033"/><circle cx="25.4" cy="29" r="1" fill="#fff"/><circle cx="39.5" cy="30" r="3" fill="#1a1033"/><circle cx="40.4" cy="29" r="1" fill="#fff"/>' +
      '<ellipse cx="32" cy="44" rx="15" ry="10" fill="' + snout + '"/>' +
      '<ellipse cx="26.5" cy="44.5" rx="2.4" ry="3.4" fill="#c2185b"/><ellipse cx="37.5" cy="44.5" rx="2.4" ry="3.4" fill="#c2185b"/>' +
      shine(24, 18, 3, 1.8, -30, 0.5) + "</g>";
  })();

  I.letter = (function () {
    var env = lin("le-env", "v", CREAM), flap = lin("le-flap", "v", [[0, "#f7e2c3"], [1, "#e5bf8c"]]), heart = rad("le-heart", ".35", ".3", ".8", [[0, "#ff9aa8"], [0.5, "#f0294f"], [1, "#a50f2f"]]);
    return '<path d="M48 6 c2 -3 6 -1 4 2 l-4 4 -4 -4 c-2 -3 2 -5 4 -2z" fill="#ff7aa8"/><path d="M57 16 c1.4 -2 4 -.6 2.8 1.4 l-2.8 2.8 -2.8 -2.8 c-1.2 -2 1.4 -3.4 2.8 -1.4z" fill="#ffb3cc"/>' +
      '<g ' + SH + '>' +
      '<rect x="7" y="20" width="50" height="34" rx="5" fill="' + env + '"/>' +
      '<path d="M7.5 52 L27 36 M56.5 52 L37 36" stroke="#d9b07a" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M8 22 Q8 20 10 20 H54 Q56 20 56 22 L34 39 Q32 40.5 30 39 Z" fill="' + flap + '" stroke="#d9b07a" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M32 46 C24 40 23 33 28 31.5 C30.4 30.8 31.6 32.4 32 33.6 C32.4 32.4 33.6 30.8 36 31.5 C41 33 40 40 32 46 Z" fill="' + heart + '"/>' +
      shine(28.6, 34.4, 2.2, 1.4, -30, 0.75) + "</g>";
  })();

  I.muffin = (function () {
    var cup = lin("mu-c", "h", [[0, "#d63a8f"], [0.5, "#ff8fd0"], [1, "#c12a7c"]]), top = rad("mu-t", ".4", ".3", ".8", [[0, "#f7c98a"], [0.55, "#c97a2e"], [1, "#7a3e10"]]);
    var stripes = "";
    for (var i = 0; i < 5; i++) stripes += '<path d="M' + (21 + i * 5.5) + " 37 L" + (23 + i * 4.5) + ' 57" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/>';
    return '<g ' + SH + '>' +
      '<path d="M15 36 H49 L45 56 Q44 59 41 59 H23 Q20 59 19 56 Z" fill="' + cup + '"/>' + stripes +
      '<path d="M11 37 C8 27 16 17 25 19 C27 9 39 9 41 19 C50 17 57 27 53 37 C51 41 13 41 11 37 Z" fill="' + top + '"/>' +
      [[22, 27], [33, 20], [41, 29], [29, 32], [47, 33], [17, 34]].map(function (c) { return '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="2.2" ry="1.6" fill="#3a1a05"/>'; }).join("") +
      shine(22, 22, 4.5, 2.4, -25, 0.55) +
      "</g>" + spark(53, 9, 5.5, "#fff3a8");
  })();

  I.brew = (function () {
    var pot = rad("bw-p", ".4", ".3", ".85", [[0, "#6a5aa8"], [0.6, "#2a2050"], [1, "#120c26"]]), brewc = rad("bw-l", ".5", ".4", ".7", [[0, "#d8ff8a"], [0.6, "#58e05a"], [1, "#1f9e45"]]);
    var vial = lin("bw-v", "v", [[0, "#ffb3ea"], [1, "#d6248f"]]);
    return '<g ' + SH + '>' +
      '<path d="M14 54 L10 60 M50 54 L54 60" stroke="#2a2050" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M8 30 Q8 58 32 58 Q56 58 56 30 Z" fill="' + pot + '"/>' +
      '<ellipse cx="32" cy="30" rx="25" ry="7" fill="#3d2f72"/><ellipse cx="32" cy="30" rx="21" ry="5" fill="' + brewc + '"/>' +
      '<circle cx="24" cy="26" r="3.4" fill="#9dff7a" stroke="#1f9e45" stroke-width=".8"/><circle cx="36" cy="22" r="2.6" fill="#9dff7a" stroke="#1f9e45" stroke-width=".8"/><circle cx="31" cy="14" r="2" fill="#c8ff9e" opacity=".9"/><circle cx="40" cy="9" r="1.4" fill="#c8ff9e" opacity=".8"/>' +
      '<path d="M13 37 Q14 48 21 53" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>' +
      '<g transform="rotate(16 54 20)"><rect x="50.5" y="6" width="7" height="4" rx="1" fill="#c9a874"/><path d="M51 10 h6 v4 q5 4 5 10 q0 7 -8 7 q-8 0 -8 -7 q0 -6 5 -10 z" fill="' + vial + '" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>' +
      '<ellipse cx="51" cy="21" rx="1.5" ry="3" fill="#fff" opacity=".6"/></g>' +
      "</g>";
  })();

  // 撲克牌圖示用：一張白色撲克牌
  function pcard(x, y, rot, rank, suit, red, fill) {
    return '<g transform="rotate(' + rot + " " + (x + 12) + " " + (y + 17) + ')"><rect x="' + x + '" y="' + y + '" width="24" height="34" rx="3.5" fill="' + (fill || "url(#pk-w)") + '" stroke="#cfc7ea" stroke-width="1"/>' +
      '<text x="' + (x + 12) + '" y="' + (y + 15) + '" font-family="Georgia,serif" font-weight="800" font-size="12" fill="' + (red ? "#d61f3c" : "#1b1530") + '" text-anchor="middle">' + rank + '</text>' +
      '<text x="' + (x + 12) + '" y="' + (y + 29) + '" font-family="Arial,sans-serif" font-size="12" fill="' + (red ? "#d61f3c" : "#1b1530") + '" text-anchor="middle">' + suit + "</text></g>";
  }
  lin("pk-w", "v", [[0, "#ffffff"], [1, "#e6e1f5"]]);
  I.big2 = (function () {
    var crown = lin("b2-c", "v", GOLD);
    return '<g ' + SH + '>' + pcard(2, 20, -18, "A", "♥", true) + pcard(20, 16, 0, "K", "♣", false) + pcard(38, 20, 18, "2", "♠", false) +
      '<path d="M32 1 L36 9 L41 3 L43 12 L21 12 L23 3 L28 9 Z" fill="' + crown + '" stroke="#c78a00" stroke-width=".8" stroke-linejoin="round"/></g>';
  })();
  I.sevens = (function () {
    return '<g ' + SH + '>' + pcard(2, 20, 0, "6", "♦", true) + pcard(20, 14, 0, "7", "♠", false) + pcard(38, 20, 0, "8", "♦", true) +
      '<rect x="19" y="13" width="26" height="36" rx="4.5" fill="none" stroke="#ffd84d" stroke-width="2.2"/></g>';
  })();
  I.fishing = (function () {
    var badge = rad("fs-b", ".35", ".3", ".8", [[0, "#fff3a8"], [0.5, "#ffc93c"], [1, "#c78a00"]]);
    return '<g ' + SH + '>' + pcard(6, 14, -12, "3", "♥", true) + pcard(28, 16, 10, "7", "♦", true) +
      '<circle cx="47" cy="49" r="10" fill="' + badge + '" stroke="#fff" stroke-width="1.6"/><text x="47" y="53" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="10" fill="#8a5a00" text-anchor="middle">10</text></g>';
  })();
  I.chinese = (function () {
    var rows = "", colors = [["#ff7ad9", "#d6248f"], ["#7cc4ff", "#1663d6"], ["#a8ffd6", "#11b874"]];
    [[3, 8], [5, 25], [5, 42]].forEach(function (r, i) {
      var g = lin("cn-" + i, "v", [[0, colors[i][0]], [1, colors[i][1]]]);
      for (var k = 0; k < r[0]; k++) rows += '<rect x="' + (32 - r[0] * 5.5 + k * 11) + '" y="' + r[1] + '" width="10" height="14" rx="2" fill="' + g + '" stroke="#fff" stroke-width="1"/>';
    });
    return '<g ' + SH + '>' + rows + "</g>";
  })();
  I.holdem = (function () {
    var chip = function (cx, cy, c1, c2, id) {
      var g = rad(id, ".4", ".35", ".75", [[0, c1], [1, c2]]);
      return '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="12" ry="5" fill="' + c2 + '"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="12" ry="5" fill="' + g + '" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 3"/>';
    };
    return '<g ' + SH + '>' + pcard(6, 8, -14, "A", "♠", false) + pcard(22, 6, 6, "A", "♥", true) +
      chip(46, 54, "#ff8a8a", "#b3112c", "hd-c1") + chip(46, 48, "#7cc4ff", "#1663d6", "hd-c2") + chip(46, 42, "#a8ffd6", "#11b874", "hd-c3") + "</g>";
  })();
  I.blackjack = (function () {
    var badge = rad("bj-b", ".35", ".3", ".8", [[0, "#ffb3b3"], [0.5, "#ff2d4a"], [1, "#a50f26"]]);
    return '<g ' + SH + '>' + pcard(8, 10, -10, "A", "♠", false) + pcard(26, 12, 10, "K", "♥", true) +
      '<circle cx="46" cy="50" r="11" fill="' + badge + '" stroke="#fff" stroke-width="1.6"/><text x="46" y="54.5" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="12" fill="#fff" text-anchor="middle">21</text></g>';
  })();
  I.tenhalf = (function () {
    var badge = rad("th-b", ".35", ".3", ".8", [[0, "#c8fcff"], [0.5, "#20c4dc"], [1, "#0b6f86"]]);
    return '<g ' + SH + '>' + pcard(8, 10, -10, "10", "♣", false) + pcard(26, 12, 10, "Q", "♦", true) +
      '<rect x="32" y="41" width="28" height="18" rx="9" fill="' + badge + '" stroke="#fff" stroke-width="1.6"/><text x="46" y="54.5" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="11" fill="#fff" text-anchor="middle">10½</text></g>';
  })();
  I["cat-poker"] = (function () {
    return '<g ' + SH + '>' + pcard(8, 14, -14, "A", "♠", false) + pcard(22, 12, 8, "A", "♥", true) + "</g>";
  })();

  // ── 麻將 ──
  var MJF = lin("mj-f", "v", [[0, "#fffef8"], [0.75, "#f2e8cc"], [1, "#e3d3a6"]]), MJB = lin("mj-b", "v", [[0, "#4fd895"], [1, "#167244"]]);
  function mjtile(x, y, rot, glyph, color, sub, subColor) {
    return '<g transform="rotate(' + rot + " " + (x + 12) + " " + (y + 16) + ')"><rect x="' + x + '" y="' + (y + 3) + '" width="24" height="32" rx="4" fill="' + MJB + '"/>' +
      '<rect x="' + x + '" y="' + y + '" width="24" height="31" rx="4" fill="' + MJF + '" stroke="#c9bd98" stroke-width=".8"/>' +
      (sub ? '<text x="' + (x + 12) + '" y="' + (y + 14) + '" font-family="serif" font-weight="900" font-size="12" fill="' + color + '" text-anchor="middle">' + glyph + '</text><text x="' + (x + 12) + '" y="' + (y + 27) + '" font-family="serif" font-weight="900" font-size="10" fill="' + subColor + '" text-anchor="middle">' + sub + "</text>"
        : '<text x="' + (x + 12) + '" y="' + (y + 22.5) + '" font-family="serif" font-weight="900" font-size="18" fill="' + color + '" text-anchor="middle">' + glyph + "</text>") +
      '<rect x="' + (x + 2.5) + '" y="' + (y + 2) + '" width="19" height="4" rx="2" fill="#fff" opacity=".7"/></g>';
  }
  I.mjtw = (function () {
    var flower = rad("mjtw-f", ".4", ".35", ".7", [[0, "#ffd6ec"], [0.6, "#ff5cb0"], [1, "#b3167a"]]);
    return '<g ' + SH + '>' + mjtile(6, 14, -12, "發", "#138a3c") + mjtile(30, 12, 10, "一", "#1b1530", "萬", "#d61f3c") +
      '<g transform="translate(48 47)">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-5.5" rx="4" ry="6" fill="' + flower + '" transform="rotate(' + a + ')"/>'; }).join("") + '<circle r="3" fill="#ffd84d"/></g></g>';
  })();
  I.mjjp = (function () {
    return '<g ' + SH + '>' + mjtile(8, 10, -10, "中", "#d61f3c") + mjtile(30, 12, 10, "5", "#1d5fd1", "筒", "#1d5fd1") +
      '<g transform="rotate(-18 34 52)"><rect x="12" y="49" width="44" height="7" rx="3.5" fill="#fffef8" stroke="#c9bd98" stroke-width=".8"/><circle cx="34" cy="52.5" r="2.4" fill="#d61f3c"/></g></g>';
  })();
  I["cat-mahjong"] = (function () {
    return '<g ' + SH + '>' + mjtile(8, 14, -14, "中", "#d61f3c") + mjtile(30, 12, 10, "發", "#138a3c") + "</g>";
  })();

  // ── 新桌遊 ──
  I.abraca = (function () {
    var hat = lin("ab-h", "d", PURP), st = function (cx, cy, c1, c2, n) { return '<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="' + rad("ab-s" + n, ".35", ".3", ".8", [[0, c1], [1, c2]]) + '" stroke="#fff" stroke-width="1.2"/><text x="' + cx + '" y="' + (cy + 4) + '" font-family="Arial Black,Arial" font-weight="900" font-size="11" fill="#fff" text-anchor="middle">' + n + "</text>"; };
    return '<g ' + SH + '><path d="M32 4 L46 36 H18 Z" fill="' + hat + '"/><ellipse cx="32" cy="37" rx="22" ry="5" fill="' + hat + '"/><circle cx="34" cy="16" r="2" fill="#ffd84d"/><circle cx="28" cy="26" r="1.6" fill="#ffd84d"/>' +
      st(14, 50, "#ffb38a", "#e8432b", 1) + st(32, 54, "#a6ffd0", "#2fbf71", 8) + st(50, 50, "#a9c8ff", "#3d6bff", 5) + "</g>";
  })();
  I.clues13 = (function () {
    var glass = lin("c13-g", "d", GOLD), lens = rad("c13-l", ".35", ".3", ".8", [[0, "#ffffff"], [0.6, "#bff6ff"], [1, "#4fc3e8"]]);
    return '<g ' + SH + '>' + card(10, 10, 22, 30, lin("c13-c1", "d", [[0, "#ffd6d6"], [1, "#ff4d5e"]]), -12, "") + card(26, 12, 22, 30, lin("c13-c2", "d", [[0, "#d6e6ff"], [1, "#3d8bff"]]), 8, "") +
      '<circle cx="36" cy="38" r="12" fill="' + lens + '" stroke="' + glass + '" stroke-width="4"/><path d="M45 47 L56 58" stroke="' + glass + '" stroke-width="6" stroke-linecap="round"/>' + shine(32, 34, 4, 2.4, -30, 0.8) +
      '<text x="36" y="43" font-family="Arial Black,Arial" font-weight="900" font-size="12" fill="#1f2a5c" text-anchor="middle">13</text></g>';
  })();
  I.cheaty = (function () {
    var coin = rad("cm-c", ".35", ".3", ".8", GOLD), wand = lin("cm-w", "h", [[0, "#5b3a1e"], [1, "#a8743c"]]);
    return '<g ' + SH + '><rect x="10" y="10" width="26" height="36" rx="4" fill="' + lin("cm-k", "d", PURP) + '" stroke="#fff" stroke-width="1.4" transform="rotate(-10 23 28)"/>' +
      '<text x="23" y="34" font-family="serif" font-weight="900" font-size="16" fill="#fff" text-anchor="middle" transform="rotate(-10 23 28)">?</text>' +
      '<circle cx="44" cy="44" r="11" fill="' + coin + '" stroke="#c78a00" stroke-width="1.5"/><text x="44" y="48.5" font-family="Arial Black,Arial" font-weight="900" font-size="12" fill="#8a5a00" text-anchor="middle">$</text>' +
      '<path d="M30 56 L52 14" stroke="' + wand + '" stroke-width="4" stroke-linecap="round"/><path d="M52 14 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 z" fill="#fff3a8"/></g>';
  })();
  I.quacks = (function () {
    var pot = rad("qk-p", ".4", ".3", ".8", [[0, "#7a7f96"], [0.6, "#3a3d52"], [1, "#16182a"]]), brew = rad("qk-b", ".5", ".4", ".7", [[0, "#c2ffb0"], [1, "#2fbf71"]]);
    var chip = function (cx, cy, c1, c2, rot) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="6" ry="3.6" transform="rotate(' + rot + " " + cx + " " + cy + ')" fill="' + c2 + '"/><ellipse cx="' + cx + '" cy="' + (cy - 1.2) + '" rx="6" ry="3.4" transform="rotate(' + rot + " " + cx + " " + cy + ')" fill="' + c1 + '"/>'; };
    return '<g ' + SH + '><rect x="6" y="30" width="6" height="5" rx="2" fill="#3a3d52"/><rect x="52" y="30" width="6" height="5" rx="2" fill="#3a3d52"/>' +
      '<path d="M10 28 H54 V40 Q54 58 32 58 Q10 58 10 40 Z" fill="' + pot + '"/><ellipse cx="32" cy="28" rx="22" ry="7" fill="' + brew + '"/>' +
      chip(23, 28, "#ffffff", "#a9aecb", -12) + chip(36, 26, "#ff9a3d", "#c24e00", 10) + chip(44, 30, "#5aa0ff", "#163f9e", -6) +
      '<circle cx="30" cy="12" r="5" fill="#ff5a5a" stroke="#a50f26" stroke-width="1"/><path d="M30 18 V22" stroke="#cfd6ff" stroke-width="1.6" stroke-dasharray="2 2"/>' +
      '<circle cx="18" cy="31" r="1.6" fill="#fff" opacity=".8"/><circle cx="40" cy="31" r="1.3" fill="#fff" opacity=".7"/>' + shine(20, 40, 5, 3, -25, 0.3) + "</g>";
  })();
  I.phantom = (function () {
    var ghost = lin("ph-g", "v", [[0, "#ffffff"], [1, "#cfd6ff"]]), paper = lin("ph-p", "v", [[0, "#fff8e6"], [1, "#e6d6b0"]]);
    return '<g ' + SH + '><rect x="6" y="30" width="40" height="28" rx="3" fill="' + paper + '" transform="rotate(-6 26 44)"/><path d="M12 44 q4 -6 8 0 t8 0 t8 0" fill="none" stroke="#3a2a7a" stroke-width="2.2" stroke-linecap="round" transform="rotate(-6 26 44)"/>' +
      '<path d="M38 8 C50 8 56 18 56 30 V46 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 V30 C30 18 32 8 38 8 Z" fill="' + ghost + '" stroke="#a9b3ee" stroke-width="1"/>' +
      '<ellipse cx="40" cy="24" rx="2.4" ry="3.4" fill="#3a2a7a"/><ellipse cx="49" cy="24" rx="2.4" ry="3.4" fill="#3a2a7a"/><ellipse cx="44.5" cy="32" rx="2.6" ry="2" fill="#3a2a7a"/></g>';
  })();

  // ── 介面用：獎盃、再玩一次、回房間 ──
  I.trophy = (function () {
    var g = lin("tr-g", "h", [[0, "#b8860b"], [0.35, "#ffe9a0"], [0.6, "#ffc93c"], [1, "#a86f00"]]), base = lin("tr-b", "v", [[0, "#8a5a2b"], [1, "#4a2c12"]]);
    return '<g ' + SH + '><path d="M18 8 H46 V22 C46 33 40 40 32 41 C24 40 18 33 18 22 Z" fill="' + g + '"/>' +
      '<path d="M18 12 H10 C10 22 14 28 21 29" fill="none" stroke="' + g + '" stroke-width="4" stroke-linecap="round"/><path d="M46 12 H54 C54 22 50 28 43 29" fill="none" stroke="' + g + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="28.5" y="40" width="7" height="8" fill="' + g + '"/><path d="M22 48 H42 L44 54 H20 Z" fill="' + g + '"/><rect x="16" y="54" width="32" height="7" rx="2" fill="' + base + '"/>' +
      '<rect x="25" y="56" width="14" height="3" rx="1" fill="#ffe08a" opacity=".8"/>' + shine(25, 16, 3, 7, 0, 0.75) + spark(52, 6, 5, "#fff3a8") + spark(10, 40, 3.5, "#fff3a8") + "</g>";
  })();
  I.again = (function () {
    var a = lin("ag-a", "d", GOLD), b = lin("ag-b", "d", PURP);
    return '<g ' + SH + '><path d="M12 30 A20 20 0 0 1 46 16" fill="none" stroke="' + a + '" stroke-width="7" stroke-linecap="round"/><path d="M40 6 L52 17 L37 21 Z" fill="' + a + '"/>' +
      '<path d="M52 34 A20 20 0 0 1 18 48" fill="none" stroke="' + b + '" stroke-width="7" stroke-linecap="round"/><path d="M24 58 L12 47 L27 43 Z" fill="' + b + '"/>' +
      '<path d="M15 27 A17 17 0 0 1 32 13" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/></g>';
  })();
  I.tent = (function () {
    var r = lin("tn-r", "h", [[0, "#c2185b"], [0.5, "#ff4f8b"], [1, "#a0124a"]]), w = lin("tn-w", "h", [[0, "#d9d2f0"], [0.5, "#ffffff"], [1, "#c9c0e6"]]);
    var roof = '<path d="M32 8 L8 30 H56 Z" fill="' + w + '"/>' + [0, 1, 2].map(function (i) { var x = 14 + i * 14; return '<path d="M32 8 L' + (x - 4) + " 30 H" + (x + 4) + ' Z" fill="' + r + '"/>'; }).join("");
    return '<g ' + SH + '><path d="M32 2 V9" stroke="#8a5a2b" stroke-width="2"/><path d="M32 2 L41 5 L32 8 Z" fill="#ffd84d"/>' + roof +
      '<path d="M10 30 H54 V56 H10 Z" fill="' + w + '"/><path d="M10 30 h8 v26 h-8z M26 30 h4 v26 h-4z M34 30 h4 v26 h-4z M46 30 h8 v26 h-8z" fill="' + r + '"/>' +
      '<path d="M24 56 C24 44 28 38 32 38 C36 38 40 44 40 56 Z" fill="#3a1d4d"/><path d="M8 30 Q14 34 20 30 Q26 34 32 30 Q38 34 44 30 Q50 34 56 30" fill="none" stroke="#ffd84d" stroke-width="2.4"/></g>';
  })();

  // ═════════ 取代 emoji 的小圖示（e- 開頭）═════════

  // ── 禁制之島：下沉中的小島、棕櫚樹、紫水晶 ──
  I.island = (function () {
    var sea = lin("is-sea", "v", [[0, "#8ff6ff"], [0.5, "#1fb6e6"], [1, "#0a4a8a"]]);
    var sand = rad("is-sand", ".4", ".2", ".9", [[0, "#fff3c2"], [0.6, "#f0c070"], [1, "#a8742e"]]);
    var grass = lin("is-gr", "v", [[0, "#a7ffb8"], [1, "#1f9f55"]]);
    var leaf = lin("is-lf", "d", [[0, "#c2ffd6"], [0.5, "#2fd47a"], [1, "#0b6d3c"]]);
    var trunk = lin("is-tr", "h", [[0, "#8a5a2b"], [0.5, "#d9a066"], [1, "#6b4018"]]);
    var gem = lin("is-gm", "d", [[0, "#f2e0ff"], [0.5, "#b06bff"], [1, "#4a1a9e"]]);
    return '<g ' + SH + '>' +
      '<path d="M8 46 Q14 30 30 29 Q48 28 56 46 Z" fill="' + sand + '"/>' +
      '<path d="M13 38 Q20 31 30 30.5 Q44 30 51 38 Q42 34 30 35 Q20 35 13 38 Z" fill="' + grass + '" opacity=".9"/>' +
      '<path d="M40 32 Q41 21 46 13" fill="none" stroke="' + trunk + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M46 13 Q38 7 30 12 Q39 11 45 15 Z" fill="' + leaf + '"/><path d="M46 13 Q50 4 58 6 Q51 9 47 15 Z" fill="' + leaf + '"/><path d="M46 13 Q57 12 60 20 Q53 15 46 15 Z" fill="' + leaf + '"/><path d="M46 13 Q39 15 36 23 Q42 16 47 14 Z" fill="' + leaf + '"/>' +
      '<path d="M20 32 L25 19 L30 32 L25 36 Z" fill="' + gem + '" stroke="#3a0f7a" stroke-width=".8" stroke-linejoin="round"/><path d="M25 19 L25 36 L20 32 Z" fill="#fff" opacity=".35"/>' +
      '<path d="M2 44 Q8 40 14 44 T26 44 T38 44 T50 44 T62 44 V56 Q32 62 2 56 Z" fill="' + sea + '"/>' +
      '<path d="M6 48 Q11 45 16 48 M28 50 Q33 47 38 50 M46 47 Q51 44 56 47" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>' +
      "</g>" + spark(25, 13, 5, "#fff3a8") + spark(13, 24, 3, "#e6d0ff");
  })();
  // ── 瘟疫危機：地球和病毒 ──
  I.pandemic = (function () {
    var globe = rad("pd-g", ".35", ".3", ".85", [[0, "#cfe9ff"], [0.45, "#2f7fe6"], [1, "#0b2a6b"]]);
    var land = lin("pd-l", "d", [[0, "#b8ffcf"], [1, "#1f9f55"]]);
    var red = rad("pd-r", ".35", ".3", ".85", [[0, "#ffd0da"], [0.5, "#ff3355"], [1, "#8a0a22"]]);
    var yel = rad("pd-y", ".35", ".3", ".85", [[0, "#fff6c2"], [0.5, "#ffc21a"], [1, "#a36a00"]]);
    function virus(cx, cy, r, fill, stroke) {
      var s = "";
      for (var i = 0; i < 8; i++) {
        var a = (i * Math.PI) / 4, x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r, x2 = cx + Math.cos(a) * (r + 3.4), y2 = cy + Math.sin(a) * (r + 3.4);
        s += '<path d="M' + x1.toFixed(1) + " " + y1.toFixed(1) + " L" + x2.toFixed(1) + " " + y2.toFixed(1) + '" stroke="' + stroke + '" stroke-width="1.6"/><circle cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="1.7" fill="' + stroke + '"/>';
      }
      return s + ball(cx, cy, r, fill);
    }
    defs.push('<clipPath id="pd-clip"><circle cx="30" cy="34" r="22"/></clipPath>');
    return '<g ' + SH + '><circle cx="30" cy="34" r="22" fill="' + globe + '"/>' +
      '<g clip-path="url(#pd-clip)" fill="' + land + '"><path d="M10 22 Q16 14 26 17 Q30 22 24 26 Q22 32 15 31 Q9 29 10 22 Z"/><path d="M33 14 Q42 13 47 20 Q44 24 38 23 Q34 20 33 14 Z"/><path d="M30 32 Q38 29 44 35 Q46 44 39 50 Q33 47 33 41 Q28 38 30 32 Z"/><path d="M14 40 Q20 38 22 44 Q20 52 14 50 Z"/></g>' +
      '<path d="M13 25 A20 20 0 0 1 26 15" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>' +
      '<ellipse cx="30" cy="34" rx="29" ry="9" transform="rotate(-20 30 34)" fill="none" stroke="#3ef2ff" stroke-width="1.4" stroke-dasharray="3 3" opacity=".75"/>' +
      virus(50, 15, 6.5, red, "#ff5a78") + virus(52, 49, 5, yel, "#ffb300") + virus(9, 51, 4, red, "#ff5a78") + "</g>";
  })();
  // ── 演化論：DNA 雙螺旋和葉子 ──
  I.evolution = (function () {
    var a = lin("ev-a", "v", PINK), b = lin("ev-b", "v", CYAN), leaf = lin("ev-lf", "d", [[0, "#d9ffe3"], [0.5, "#2fd47a"], [1, "#0b6d3c"]]);
    var A = [], B = [], rungs = "";
    for (var i = 0; i <= 28; i++) {
      var t = i / 28, y = 6 + t * 50, ph = t * Math.PI * 2.5, x = 30 + Math.sin(ph) * 11, x2 = 30 - Math.sin(ph) * 11;
      A.push(x.toFixed(1) + " " + y.toFixed(1)); B.push(x2.toFixed(1) + " " + y.toFixed(1));
      if (i % 2 === 1) rungs += '<path d="M' + x.toFixed(1) + " " + y.toFixed(1) + " L" + x2.toFixed(1) + " " + y.toFixed(1) + '" stroke="#e6e8f5" stroke-width="1.8" stroke-linecap="round" opacity="' + (0.4 + 0.45 * Math.abs(Math.cos(ph))).toFixed(2) + '"/>';
    }
    return '<g ' + SH + ' transform="rotate(-24 32 32)">' + rungs +
      '<path d="M' + A.join(" L") + '" fill="none" stroke="' + a + '" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M' + B.join(" L") + '" fill="none" stroke="' + b + '" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<g ' + SH + '><path d="M40 59 Q39 43 57 36 Q61 53 44 59 Z" fill="' + leaf + '"/><path d="M41 58 Q47 48 56 39" fill="none" stroke="#0b6d3c" stroke-width="1.3" opacity=".7"/>' + shine(50, 45, 3, 1.4, -40, 0.55) + "</g>" + spark(12, 12, 4.5, "#fff3a8");
  })();
  // ── 風聲：蠟封的密信和風 ──
  I.fengsheng = (function () {
    var env = lin("fs-e", "d", [[0, "#fffaf0"], [0.6, "#f3e2c2"], [1, "#c9a774"]]), flap = lin("fs-f", "v", [[0, "#fff6e0"], [1, "#e0c79a"]]);
    var wax = rad("fs-w", ".35", ".3", ".85", [[0, "#ffb3b3"], [0.5, "#e0203e"], [1, "#7a0a1c"]]), wind = lin("fs-wd", "h", [[0, "#3ef2ff"], [1, "#a46bff"]]);
    return '<g fill="none" stroke="' + wind + '" stroke-width="3" stroke-linecap="round" opacity=".95"><path d="M4 17 Q16 11 26 15 Q32 18 30 23 Q27 26 24 23"/><path d="M3 29.5 Q8 27 14 28.5"/><path d="M40 54 Q52 58 60 50 Q63 45 58 43 Q54 43 55 47"/></g>' +
      '<g ' + SH + ' transform="rotate(-10 34 37)"><rect x="12" y="23" width="44" height="30" rx="4" fill="' + env + '" stroke="#a8844c" stroke-width="1"/>' +
      '<path d="M12 51 L30 37 M56 51 L38 37" stroke="#c9a774" stroke-width="1.4" fill="none"/><path d="M12 25 L34 41 L56 25 Z" fill="' + flap + '" stroke="#a8844c" stroke-width="1" stroke-linejoin="round"/>' +
      ball(34, 40, 7.5, wax) + '<path d="M34 35.5 L35.4 38.6 L38.6 38.8 L36.1 40.8 L37 44 L34 42.2 L31 44 L31.9 40.8 L29.4 38.8 L32.6 38.6 Z" fill="#ffd6d6" opacity=".9"/></g>';
  })();
  // ── 璀璨寶石：一疊寶石籌碼和一顆大寶石 ──
  I.splendor = (function () {
    var gem = lin("spl-g", "d", [[0, "#ffd6f2"], [0.45, "#ff4fbf"], [1, "#8a0a5c"]]);
    var chip = function (cx, cy, c1, c2, c3) { var id = "spl-" + cx + cy; return '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="13" ry="5.5" fill="' + c3 + '"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="13" ry="5.5" fill="' + rad(id, ".4", ".3", ".8", [[0, c1], [1, c2]]) + '"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="9.5" ry="3.6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-dasharray="3 3"/>'; };
    return '<g ' + SH + '>' + chip(16, 52, "#9cc4ff", "#1f4fd6", "#0f2a7a") + chip(16, 46, "#a7ffcf", "#1fb36a", "#0b5a33") + chip(48, 53, "#fff6c2", "#ffc21a", "#a36a00") + chip(47, 47, "#ffffff", "#bfc4dc", "#6b6f8a") +
      '<path d="M14 22 L22 10 H42 L50 22 L32 46 Z" fill="' + gem + '" stroke="#6a0845" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M14 22 H50 M22 10 L27 22 L32 10 L37 22 L42 10 M27 22 L32 46 L37 22" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<path d="M22 10 L14 22 H27 Z" fill="#fff" opacity=".35"/>' + "</g>" + spark(52, 9, 6, "#fff3a8") + spark(10, 30, 3.5, "#c2fbff");
  })();
  // ── 花磚物語：斜放的磁磚拼花 ──
  I.azul = (function () {
    var t = function (x, y, c1, c2, motif) { var id = "azi" + x + y; return '<g transform="translate(' + x + " " + y + ') rotate(45)"><rect x="-10" y="-10" width="20" height="20" rx="3" fill="' + lin(id, "d", [[0, c1], [1, c2]]) + '" stroke="rgba(0,0,0,.35)" stroke-width="1"/>' + motif + "</g>"; };
    return '<g ' + SH + '>' + t(32, 17, "#5b8cff", "#0b2266", '<circle r="4" fill="#e8f0ff"/>') + t(17, 32, "#fff1a0", "#c78a00", '<rect x="-4" y="-4" width="8" height="8" fill="#d6391e"/>') +
      t(47, 32, "#ff8a8a", "#7a0a1c", '<circle r="4.5" fill="#ffd23c"/>') + t(32, 47, "#5a5d72", "#0a0b14", '<path d="M-5 0 H5 M0 -5 V5" stroke="#2fd4c4" stroke-width="2.4"/>') +
      t(32, 32, "#ffffff", "#5ec7e6", '<path d="M-5 0 H5 M0 -5 V5 M-3.5 -3.5 L3.5 3.5 M-3.5 3.5 L3.5 -3.5" stroke="#1f6fb8" stroke-width="1.6"/>') + "</g>" + spark(54, 10, 5, "#fff3a8");
  })();
  var SKIN = [[0, "#ffe0bd"], [0.6, "#ffc48f"], [1, "#d98c52"]];
  var YEL = [[0, "#fff6b0"], [0.55, "#ffd23c"], [1, "#e09a00"]];
  var RED = [[0, "#ffb3b3"], [0.5, "#ff3b4e"], [1, "#a50f26"]];
  var GRN = [[0, "#c2ffd6"], [0.5, "#2fd47a"], [1, "#0b7d45"]];
  var BLU = [[0, "#cfe3ff"], [0.5, "#3d8bff"], [1, "#163f9e"]];
  var WHT = [[0, "#ffffff"], [0.6, "#e6e8f5"], [1, "#a9aecb"]];
  var DRK = [[0, "#6b6f8a"], [0.6, "#2d2f44"], [1, "#12131f"]];
  var BRN = [[0, "#e0b07a"], [0.6, "#a8743c"], [1, "#5b3a1e"]];
  var ORG = [[0, "#ffd0a0"], [0.5, "#ff8a2a"], [1, "#c24e00"]];
  function L(id, st, dir) { return lin("e-" + id, dir || "d", st); }
  function Rd(id, st) { return rad("e-" + id, ".35", ".3", ".85", st); }
  function ball(cx, cy, r, fill) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>' + shine(cx - r * 0.35, cy - r * 0.4, r * 0.32, r * 0.2, -30, 0.8); }
  function g(x) { return '<g ' + SH + ">" + x + "</g>"; }
  var E = {};
  E.speaker = g('<path d="M8 24 H20 L34 12 V52 L20 40 H8 Z" fill="' + L("spk", PURP) + '"/>' + '<path d="M42 22 Q48 32 42 42 M48 16 Q58 32 48 48" fill="none" stroke="' + L("spw", CYAN) + '" stroke-width="5" stroke-linecap="round"/>' + shine(14, 28, 3, 2, 0, 0.6));
  E.mic = g('<path d="M26 34 H38 L35 58 Q32 61 29 58 Z" fill="' + L("mch", PINK, "h") + '"/><rect x="24" y="30" width="16" height="6" rx="2" fill="' + L("mcg", GOLD, "h") + '"/>' + ball(32, 19, 13, Rd("mcb", WHT)));
  E.headphones = g('<path d="M12 38 V32 A20 20 0 0 1 52 32 V38" fill="none" stroke="' + L("hpb", CYAN, "h") + '" stroke-width="6" stroke-linecap="round"/>' + '<rect x="6" y="34" width="14" height="22" rx="6" fill="' + L("hpc", PINK) + '"/><rect x="44" y="34" width="14" height="22" rx="6" fill="' + L("hpc2", PINK) + '"/>' + shine(11, 40, 2.5, 4, 0, 0.6) + shine(49, 40, 2.5, 4, 0, 0.6));
  E.note = g('<path d="M22 46 V14 L50 8 V40" fill="none" stroke="' + L("nt", PINK, "v") + '" stroke-width="5" stroke-linejoin="round"/><path d="M22 14 L50 8 V18 L22 24 Z" fill="' + L("nt2", PINK) + '"/>' + '<ellipse cx="16" cy="47" rx="9" ry="7" transform="rotate(-20 16 47)" fill="' + L("nth", PINK) + '"/><ellipse cx="44" cy="41" rx="9" ry="7" transform="rotate(-20 44 41)" fill="' + L("nth2", PINK) + '"/>' + shine(13, 44, 3, 2, -20, 0.7));
  E.ticket = g('<path d="M6 18 H58 V28 A4 4 0 0 0 58 36 V46 H6 V36 A4 4 0 0 0 6 28 Z" fill="' + L("tk", PINK) + '"/><path d="M42 18 V46" stroke="#fff" stroke-dasharray="3 3" stroke-width="2" opacity=".7"/>' + spark(24, 32, 8, "#fff3a8"));
  E.key = g('<circle cx="20" cy="22" r="12" fill="none" stroke="' + L("ky", GOLD) + '" stroke-width="7"/><path d="M28 30 L54 56 M44 46 L50 40 M50 52 L56 46" stroke="' + L("ky2", GOLD) + '" stroke-width="7" stroke-linecap="round"/>' + shine(15, 15, 3, 2, -40, 0.7));
  E.crown = g('<path d="M8 50 L6 18 L20 32 L32 12 L44 32 L58 18 L56 50 Z" fill="' + L("cr", GOLD) + '"/><rect x="8" y="48" width="48" height="8" rx="2" fill="' + L("cr2", GOLD, "h") + '"/>' + ball(32, 38, 5, Rd("crg", RED)) + ball(18, 41, 3.5, Rd("crb", BLU)) + ball(46, 41, 3.5, Rd("crb2", GRN)));
  E.robot = g('<path d="M32 4 V12" stroke="#a9aecb" stroke-width="3"/>' + ball(32, 5, 4, Rd("rbt", RED)) + '<rect x="10" y="12" width="44" height="38" rx="12" fill="' + L("rb", WHT) + '"/><rect x="16" y="20" width="32" height="18" rx="8" fill="#1b2a4a"/>' + ball(25, 29, 4, Rd("rbe", CYAN)) + ball(39, 29, 4, Rd("rbe2", CYAN)) + '<rect x="24" y="42" width="16" height="3" rx="1.5" fill="#6b6f8a"/><rect x="4" y="26" width="6" height="12" rx="3" fill="' + L("rbs", PINK) + '"/><rect x="54" y="26" width="6" height="12" rx="3" fill="' + L("rbs2", PINK) + '"/>');
  E.play = g('<path d="M16 8 L56 32 L16 56 Z" fill="' + L("pl2", PINK) + '" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>' + shine(24, 22, 4, 8, -30, 0.55));
  E.letter = g('<rect x="6" y="16" width="52" height="34" rx="5" fill="' + L("lt", [[0, "#fff"], [1, "#ffd6ec"]]) + '"/><path d="M6 18 L32 36 L58 18" fill="none" stroke="#ff8ac6" stroke-width="3"/>' + '<path d="M32 46 C24 40 22 36 25 33 C28 30 31 32 32 34 C33 32 36 30 39 33 C42 36 40 40 32 46 Z" fill="' + L("lth", RED) + '"/>');
  E.cupcake = g('<path d="M14 34 H50 L44 58 H20 Z" fill="' + L("cpc", [[0, "#7ad4ff"], [1, "#2f8fd6"]], "h") + '"/><path d="M20 34 L22 58 M28 34 L29 58 M36 34 L35 58 M44 34 L42 58" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>' + '<path d="M10 36 Q10 22 22 22 Q24 10 32 12 Q42 10 42 22 Q54 22 54 36 Z" fill="' + L("cpf", PINK) + '"/>' + ball(32, 9, 5, Rd("cpr", RED)) + shine(22, 28, 5, 2.5, -20, 0.6));
  E.skull = g('<path d="M10 28 A22 22 0 0 1 54 28 V40 H46 V50 H18 V40 H10 Z" fill="' + L("sk", WHT) + '"/><circle cx="22" cy="31" r="6" fill="#1b1530"/><circle cx="42" cy="31" r="6" fill="#1b1530"/><path d="M32 36 L28 43 H36 Z" fill="#1b1530"/><path d="M24 50 V44 M32 50 V44 M40 50 V44" stroke="#1b1530" stroke-width="2"/>' + shine(20, 16, 6, 3, -20, 0.7));
  E.joker = g('<rect x="12" y="6" width="40" height="52" rx="6" fill="' + L("jk", WHT) + '" stroke="#fff" stroke-width="1.5"/><path d="M20 34 L18 18 L28 28 L32 14 L36 28 L46 18 L44 34 Z" fill="' + L("jkh", PURP) + '"/>' + ball(18, 17, 3, Rd("jk1", GOLD)) + ball(32, 13, 3, Rd("jk2", GOLD)) + ball(46, 17, 3, Rd("jk3", GOLD)) + '<circle cx="32" cy="42" r="8" fill="' + L("jkf", SKIN) + '"/><path d="M27 44 Q32 49 37 44" fill="none" stroke="#a0124a" stroke-width="2"/>');
  E.dice = g('<path d="M10 22 L32 10 L54 22 L54 46 L32 58 L10 46 Z" fill="' + L("dc", WHT) + '"/><path d="M10 22 L32 34 L54 22 M32 34 V58" stroke="#a9aecb" stroke-width="1.5" fill="none"/>' + '<ellipse cx="32" cy="22" rx="5" ry="3" fill="#d61f3c"/><circle cx="20" cy="38" r="3.4" fill="#1b1530"/><circle cx="24" cy="46" r="3.4" fill="#1b1530"/><circle cx="40" cy="38" r="3.4" fill="#1b1530"/><circle cx="46" cy="46" r="3.4" fill="#1b1530"/>');
  E.check = g('<rect x="6" y="6" width="52" height="52" rx="14" fill="' + L("ck", GRN) + '"/><path d="M18 33 L28 43 L47 22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' + shine(20, 14, 10, 3, 0, 0.6));
  E.cross = g('<path d="M14 14 L50 50 M50 14 L14 50" stroke="' + L("cx", RED) + '" stroke-width="12" stroke-linecap="round"/><path d="M14 14 L30 30" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>');
  E.question = g('<path d="M20 22 Q20 8 32 8 Q46 8 46 20 Q46 28 37 32 Q34 34 34 40 V42" fill="none" stroke="' + L("qs", RED) + '" stroke-width="9" stroke-linecap="round"/>' + ball(34, 54, 6, Rd("qsd", RED)));
  E.cardback = g('<rect x="12" y="6" width="40" height="52" rx="6" fill="' + L("cbk", PURP) + '" stroke="#f0e6ff" stroke-width="2.5"/><rect x="18" y="12" width="28" height="40" rx="3" fill="none" stroke="#f0e6ff" stroke-opacity=".6" stroke-width="1.5"/>' + spark(32, 32, 9, "#ffd84d"));
  E.rainbow = g(["#ff4d5e", "#ff9a3d", "#ffd84d", "#38d97a", "#3d8bff", "#a46bff"].map(function (c, i) { var r = 26 - i * 3.6; return '<path d="M' + (32 - r) + " 50 A" + r + " " + r + " 0 0 1 " + (32 + r) + ' 50" fill="none" stroke="' + c + '" stroke-width="3.8"/>'; }).join("") + ball(8, 50, 5, Rd("rbc", WHT)) + ball(56, 50, 5, Rd("rbc2", WHT)));
  E.warn = g('<path d="M32 6 L60 54 H4 Z" fill="' + L("wn", YEL) + '" stroke="#e09a00" stroke-width="2" stroke-linejoin="round"/><rect x="29" y="22" width="6" height="18" rx="3" fill="#1b1530"/><circle cx="32" cy="46" r="3.5" fill="#1b1530"/>');
  E.lock = g('<path d="M20 28 V20 A12 12 0 0 1 44 20 V28" fill="none" stroke="' + L("lkr", SILV, "h") + '" stroke-width="6"/><rect x="12" y="26" width="40" height="30" rx="7" fill="' + L("lk", GOLD) + '"/><circle cx="32" cy="38" r="4" fill="#7a4a00"/><rect x="30" y="40" width="4" height="8" rx="2" fill="#7a4a00"/>' + shine(20, 32, 4, 2, 0, 0.6));
  E.shield = g('<path d="M32 4 L54 12 V30 Q54 50 32 60 Q10 50 10 30 V12 Z" fill="' + L("sh", SILV) + '"/><path d="M32 10 L48 16 V30 Q48 46 32 54 Q16 46 16 30 V16 Z" fill="' + L("sh2", BLU) + '"/>' + shine(24, 22, 4, 8, -15, 0.5));
  var face = function (id) { return ball(32, 32, 26, Rd(id, YEL)); };
  E.timer = g('<rect x="27" y="4" width="10" height="6" rx="2" fill="' + L("tmb", SILV, "h") + '"/>' + ball(32, 36, 23, Rd("tm", WHT)) + '<circle cx="32" cy="36" r="18" fill="#fff" stroke="#3d8bff" stroke-width="2.5"/><path d="M32 36 V22 M32 36 L42 42" stroke="#d61f3c" stroke-width="3" stroke-linecap="round"/>');
  E.eyes = g('<ellipse cx="20" cy="32" rx="12" ry="16" fill="' + L("ey", WHT) + '"/><ellipse cx="44" cy="32" rx="12" ry="16" fill="' + L("ey2", WHT) + '"/><circle cx="23" cy="36" r="6" fill="#1b1530"/><circle cx="47" cy="36" r="6" fill="#1b1530"/><circle cx="25" cy="34" r="2" fill="#fff"/><circle cx="49" cy="34" r="2" fill="#fff"/>');
  E.eye = g('<path d="M4 32 Q32 6 60 32 Q32 58 4 32 Z" fill="' + L("eyo", WHT) + '"/>' + ball(32, 32, 12, Rd("eyi", CYAN)) + '<circle cx="32" cy="32" r="5" fill="#1b1530"/>');
  E.zzz = g('<path d="M8 30 H24 L8 50 H26 M30 14 H44 L30 32 H46 M46 4 H56 L46 16 H58" fill="none" stroke="' + L("zz", CYAN) + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>');
  E.bolt = g('<path d="M36 4 L12 36 H30 L24 60 L52 24 H34 Z" fill="' + L("bt", YEL) + '" stroke="#e09a00" stroke-width="1.5" stroke-linejoin="round"/>' + shine(30, 18, 2.5, 6, 30, 0.7));
  E.scales = g('<path d="M32 8 V52 M12 16 H52" stroke="' + L("scp", GOLD, "h") + '" stroke-width="4" stroke-linecap="round"/><path d="M14 18 L6 36 H22 Z M50 18 L42 36 H58 Z" fill="none" stroke="#c78a00" stroke-width="1.5"/>' + '<path d="M4 36 Q14 46 24 36 Z M40 36 Q50 46 60 36 Z" fill="' + L("scb", GOLD) + '"/><rect x="18" y="50" width="28" height="7" rx="3" fill="' + L("scf", GOLD) + '"/>' + ball(32, 8, 4, Rd("sct", GOLD)));
  E.dotr = g(ball(32, 32, 22, Rd("dr", RED))); E.dotw = g(ball(32, 32, 22, Rd("dw", WHT))); E.dotg = g(ball(32, 32, 22, Rd("dg", GRN)));
  // 烏鴉：深色羽毛加淺紫外緣，放在深色底上才看得清楚
  E.raven = (function () {
    var b = L("rv", [[0, "#9a96f0"], [0.35, "#45418c"], [1, "#15122f"]]), w = L("rvw", [[0, "#c0caff"], [0.4, "#4d52ac"], [1, "#191640"]]);
    var body = "M46 6 C38 4 31 9 30 16 C28 22 23 25 18 30 C11 37 9 45 13 51 C18 57 31 58 38 52 C45 46 47 36 46 27 C46 22 50 20 50 14 C50 10 49 7 46 6 Z", tail = "M15 46 L2 60 L8 60 L6 63 L22 56 Z", beak = "M49 10 C54 9.6 59 12 63 16.4 C58 16.4 53 17.6 49.6 17.4 Z";
    return g('<g fill="none" stroke="#cfc6ff" stroke-width="3.6" stroke-linejoin="round"><path d="' + body + '"/><path d="' + tail + '"/><path d="' + beak + '"/></g><path d="' + tail + '" fill="' + w + '"/><path d="' + body + '" fill="' + b + '"/><path d="' + beak + '" fill="' + L("rvb", [[0, "#ffe08a"], [1, "#c77d12"]]) + '"/>' +
      '<path d="M25 27 C16 33 11 43 11 53 C17 52 24 50 30 46 C36 41 38 34 35 29 C33 26 29 25 25 27 Z" fill="' + w + '"/><path d="M25 31 C20 36 17 42 16 48 M30 33 C26 38 23 43 22 47" fill="none" stroke="#e6eaff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>' +
      '<circle cx="42" cy="13" r="3.4" fill="#120f28"/><circle cx="42" cy="13" r="2.3" fill="#ffd84d"/><circle cx="42.4" cy="13" r="1" fill="#1a0e00"/>');
  })();
  // 魔女的佳釀：狼血（血滴）、蛇毒（有豎瞳的乳白色毒液）、藥草汁（葉形），形狀不同，不只靠顏色分辨
  E.wbr = g('<path d="M32 3 C42 17 52 28 52 41 A20 20 0 0 1 12 41 C12 28 22 17 32 3 Z" fill="' + rad("e-wbr1", ".36", ".34", ".8", [[0, "#ffb3b3"], [0.38, "#ff3b52"], [1, "#82061f"]]) + '" stroke="#5a0416" stroke-width="1.6"/><path d="M19 42 A13 13 0 0 0 27 54" fill="none" stroke="#ffc9cf" stroke-width="3.2" stroke-linecap="round" opacity=".75"/>' + shine(25, 29, 3.4, 8, 24, 0.85));
  E.wbw = g('<path d="M32 3 C42 17 52 28 52 41 A20 20 0 0 1 12 41 C12 28 22 17 32 3 Z" fill="' + rad("e-wbw1", ".36", ".34", ".85", [[0, "#ffffff"], [0.5, "#e2d8ff"], [1, "#8b77d8"]]) + '" stroke="#4b3a94" stroke-width="1.6"/><path d="M20 41 Q32 27 44 41 Q32 55 20 41 Z" fill="#7b5fe0"/><path d="M32 33.4 Q36 41 32 48.6 Q28 41 32 33.4 Z" fill="#fff"/>' + shine(26, 23, 2.4, 6, 26, 0.95));
  E.wbg = g('<path d="M32 3 C50 12 58 30 50 46 C46 55 39 60 32 61 C25 60 18 55 14 46 C6 30 14 12 32 3 Z" fill="' + rad("e-wbg1", ".36", ".3", ".85", [[0, "#dcffb0"], [0.4, "#4ad268"], [1, "#0a6234"]]) + '" stroke="#06391f" stroke-width="1.6"/><path d="M32 10 V57 M32 26 L21 18 M32 26 L43 18 M32 38 L18 29 M32 38 L46 29 M32 49 L22 42 M32 49 L42 42" fill="none" stroke="#eaffd0" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>' + shine(21, 22, 3, 8, 28, 0.6));
  E.wbany = g('<g transform="translate(16 1) scale(.5)"><path d="M32 3 C42 17 52 28 52 41 A20 20 0 0 1 12 41 C12 28 22 17 32 3 Z" fill="url(#e-wbw1)" stroke="#4b3a94" stroke-width="3"/></g><g transform="translate(-1 28) scale(.55)"><path d="M32 3 C42 17 52 28 52 41 A20 20 0 0 1 12 41 C12 28 22 17 32 3 Z" fill="url(#e-wbr1)" stroke="#5a0416" stroke-width="3"/></g><g transform="translate(30 28) scale(.55)"><path d="M32 3 C50 12 58 30 50 46 C46 55 39 60 32 61 C25 60 18 55 14 46 C6 30 14 12 32 3 Z" fill="url(#e-wbg1)" stroke="#06391f" stroke-width="3"/></g>' + shine(29, 13, 1.6, 4, 24, 0.9) + shine(12, 43, 1.6, 4, 24, 0.9) + shine(42, 40, 1.6, 4, 24, 0.7));
  E.wbgold = g('<path d="M4 50 L12 24 H46 L54 50 Z" fill="' + L("wbgd1", [[0, "#fff0a6"], [0.5, "#ffc21a"], [1, "#c87f00"]], "v") + '" stroke="#7a4a00" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 24 L22 13 H54 L46 24 Z" fill="' + L("wbgd2", [[0, "#ffffff"], [1, "#ffe27a"]], "h") + '" stroke="#7a4a00" stroke-width="1.6" stroke-linejoin="round"/><path d="M46 24 L54 13 L62 37 L54 50 Z" fill="' + L("wbgd3", [[0, "#e09a10"], [1, "#8f5600"]], "v") + '" stroke="#7a4a00" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 31 H42" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>');
  E.wbvial = g('<g transform="rotate(24 32 32)"><path d="M23 8 H41 V48 A9 9 0 0 1 23 48 Z" fill="rgba(220,240,255,.28)" stroke="#e6f6ff" stroke-width="2.2"/><path d="M24.6 26 Q32 30 39.4 25 V48 A7.4 7.4 0 0 1 24.6 48 Z" fill="' + L("wbvl", [[0, "#ff9bea"], [0.5, "#ff3fbf"], [1, "#8a1ad6"]], "v") + '"/><rect x="20" y="4" width="24" height="6" rx="3" fill="' + L("wbvr", [[0, "#ffffff"], [1, "#a9c4e8"]], "v") + '"/><path d="M28 14 V44" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity=".75"/><circle cx="34.6" cy="36" r="2.2" fill="#ffe3fa"/><circle cx="33" cy="46" r="1.6" fill="#ffe3fa"/></g>');
  E.book = g('<path d="M32 14 Q20 8 6 12 V52 Q20 48 32 54 Q44 48 58 52 V12 Q44 8 32 14 Z" fill="' + L("bk", PURP) + '"/><path d="M32 14 V54" stroke="#fff" stroke-width="2" opacity=".6"/><path d="M12 20 Q22 17 28 20 M12 28 Q22 25 28 28 M36 20 Q42 17 52 20 M36 28 Q42 25 52 28" stroke="#fff" stroke-width="2" opacity=".55" fill="none"/>');
  E.bulb = g('<circle cx="32" cy="26" r="20" fill="#ffe680" opacity=".35"/><path d="M32 8 Q48 8 48 26 Q48 34 41 40 Q39 42 39 46 H25 Q25 42 23 40 Q16 34 16 26 Q16 8 32 8 Z" fill="' + L("bu", YEL) + '"/>' +
    '<path d="M27 44 V34 Q27 30 30 30 Q32 30 32 33 Q32 30 34 30 Q37 30 37 34 V44" stroke="#b87400" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<rect x="24" y="45" width="16" height="5" rx="2" fill="#a9b3c7"/><rect x="24" y="51" width="16" height="5" rx="2" fill="#8a94aa"/><path d="M28 58 H36" stroke="#6b7488" stroke-width="3" stroke-linecap="round"/>' + shine(25, 18, 4, 7, -25, 0.75));
  E.notebook = g('<rect x="12" y="6" width="42" height="52" rx="5" fill="' + L("nb", YEL) + '"/><rect x="12" y="6" width="9" height="52" rx="3" fill="#e09a00"/><path d="M26 20 H46 M26 28 H46 M26 36 H40" stroke="#a86f00" stroke-width="2.4" stroke-linecap="round"/>');
  E.owl = g('<path d="M10 14 L20 20 M54 14 L44 20" stroke="#5b3a1e" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="36" rx="22" ry="24" fill="' + L("ow", BRN) + '"/><ellipse cx="32" cy="44" rx="12" ry="12" fill="#f0d2a8"/>' + '<circle cx="23" cy="28" r="8" fill="#fff"/><circle cx="41" cy="28" r="8" fill="#fff"/><circle cx="23" cy="28" r="4" fill="#1b1530"/><circle cx="41" cy="28" r="4" fill="#1b1530"/><path d="M29 34 L32 40 L35 34 Z" fill="#ff9a3d"/>');
  E.pin = g('<path d="M32 60 L18 34 A16 16 0 1 1 46 34 Z" fill="' + L("pn", RED) + '"/>' + ball(32, 24, 7, Rd("pnc", WHT)));
  E.dagger = g('<path d="M32 2 L38 14 V40 H26 V14 Z" fill="' + L("dg2", SILV, "h") + '"/><rect x="16" y="38" width="32" height="6" rx="3" fill="' + L("dgg", GOLD, "h") + '"/><rect x="28" y="44" width="8" height="14" rx="3" fill="' + L("dgh", BRN) + '"/>' + ball(32, 59, 3, Rd("dgp", RED)));
  E.magnifier = g(ball(26, 26, 18, Rd("mgl", [[0, "#ffffff"], [0.6, "#bff6ff"], [1, "#4fc3e8"]])) + '<circle cx="26" cy="26" r="18" fill="none" stroke="' + L("mgr", GOLD) + '" stroke-width="5"/><path d="M39 39 L56 56" stroke="' + L("mgh2", BRN) + '" stroke-width="8" stroke-linecap="round"/>');
  E.cherry = g('<path d="M20 40 Q24 20 40 8 M44 42 Q42 24 40 8" fill="none" stroke="#2f8f3c" stroke-width="3"/><path d="M40 8 Q52 6 54 14 Q46 16 40 8" fill="#38d97a"/>' + ball(20, 46, 12, Rd("chr", RED)) + ball(44, 46, 12, Rd("chr2", RED)));
  E.spider = g('<g stroke="#1b1530" stroke-width="3" fill="none" stroke-linecap="round"><path d="M24 30 L10 20 L6 30 M24 36 L8 36 L4 46 M40 30 L54 20 L58 30 M40 36 L56 36 L60 46 M26 40 L14 52 M38 40 L50 52"/></g>' + ball(32, 38, 11, Rd("spd", DRK)) + ball(32, 24, 8, Rd("sph", DRK)) + '<circle cx="29" cy="23" r="2" fill="#ff3b4e"/><circle cx="35" cy="23" r="2" fill="#ff3b4e"/>');
  E.mushroom = g('<path d="M24 34 H40 L42 58 H22 Z" fill="' + L("mrs", [[0, "#fffaf0"], [1, "#e6d6b0"]], "h") + '"/><path d="M4 36 Q4 8 32 8 Q60 8 60 36 Z" fill="' + Rd("mr", RED) + '"/>' + '<circle cx="20" cy="22" r="5" fill="#fff"/><circle cx="38" cy="16" r="4" fill="#fff"/><circle cx="48" cy="28" r="4.5" fill="#fff"/><circle cx="30" cy="30" r="3" fill="#fff"/>');
  E.sprout = g('<path d="M32 58 V30" stroke="#2f8f3c" stroke-width="4" stroke-linecap="round"/><path d="M32 34 Q10 36 8 16 Q30 14 32 34 Z" fill="' + L("sp1", GRN) + '"/><path d="M32 30 Q52 30 56 10 Q34 8 32 30 Z" fill="' + L("sp2", GRN) + '"/><ellipse cx="32" cy="58" rx="16" ry="4" fill="#8a5a2b"/>');
  E.ghost = g('<path d="M32 4 C48 4 54 16 54 30 V56 l-6 -5 l-5 5 l-5 -5 l-6 5 l-6 -5 l-5 5 l-5 -5 l-6 5 V30 C10 16 16 4 32 4 Z" fill="' + L("gh", [[0, "#ffffff"], [1, "#cfd6ff"]], "v") + '"/><ellipse cx="24" cy="26" rx="4" ry="6" fill="#3a2a7a"/><ellipse cx="40" cy="26" rx="4" ry="6" fill="#3a2a7a"/><ellipse cx="32" cy="38" rx="4" ry="3" fill="#3a2a7a"/>');
  E.crystal = g('<path d="M16 50 H48 L44 60 H20 Z" fill="' + L("cbs", BRN) + '"/>' + ball(32, 30, 22, Rd("cb", PURP)) + spark(38, 34, 5, "#fff3a8") + spark(26, 40, 3, "#fff3a8"));
  E.star = g('<path d="M32 4 L40 22 L60 24 L45 37 L50 58 L32 47 L14 58 L19 37 L4 24 L24 22 Z" fill="' + L("st", YEL) + '" stroke="#e09a00" stroke-width="1.5" stroke-linejoin="round"/>' + shine(28, 22, 4, 2.5, -20, 0.8));
  E.sun = g('<g stroke="#ffc93c" stroke-width="5" stroke-linecap="round">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<path d="M32 3 V12" transform="rotate(' + a + ' 32 32)"/>'; }).join("") + "</g>" + ball(32, 32, 15, Rd("sn", YEL)));
  E.moon = g('<path d="M40 6 A26 26 0 1 0 58 42 A20 20 0 1 1 40 6 Z" fill="' + L("mn", YEL) + '"/>' + shine(20, 26, 3, 7, 10, 0.6));
  E.sparkles = g(spark(26, 30, 18, "#ffd84d") + spark(48, 14, 9, "#fff3a8") + spark(50, 46, 7, "#ffe08a"));
  E.dealer = g(ball(32, 32, 26, Rd("dl", WHT)) + '<circle cx="32" cy="32" r="19" fill="none" stroke="#d61f3c" stroke-width="2.5" stroke-dasharray="5 4"/><text x="32" y="40" font-family="Arial Black,Arial" font-weight="900" font-size="22" fill="#1b1530" text-anchor="middle">D</text>');
  E.tophat = g('<rect x="16" y="8" width="32" height="38" rx="4" fill="' + L("th", DRK, "h") + '"/><rect x="16" y="34" width="32" height="7" fill="#d61f3c"/><ellipse cx="32" cy="48" rx="28" ry="7" fill="' + L("thb", DRK) + '"/>' + shine(22, 18, 2.5, 8, 0, 0.4));
  E.heart = g('<path d="M32 56 C14 42 6 32 8 20 C10 10 22 6 32 16 C42 6 54 10 56 20 C58 32 50 42 32 56 Z" fill="' + L("ht", RED) + '"/>' + shine(20, 20, 5, 3, -30, 0.8));
  E.heartx = '<path d="M32 54 C15 41 8 32 10 21 C12 12 23 8 32 18 C41 8 52 12 54 21 C56 32 49 41 32 54 Z" fill="rgba(255,255,255,.08)" stroke="#8a7fb0" stroke-width="3"/>';
  E.blackheart = g('<path d="M32 56 C14 42 6 32 8 20 C10 10 22 6 32 16 C42 6 54 10 56 20 C58 32 50 42 32 56 Z" fill="' + L("bh", DRK) + '"/>' + shine(20, 20, 5, 3, -30, 0.5));
  E.strawberry = g('<path d="M32 58 Q8 40 12 22 Q22 14 32 18 Q42 14 52 22 Q56 40 32 58 Z" fill="' + L("sb", RED) + '"/><path d="M16 18 Q24 8 32 16 Q40 8 48 18 Q40 22 32 20 Q24 22 16 18 Z" fill="#2fbf71"/>' + [[22, 30], [32, 28], [42, 30], [26, 40], [38, 40], [32, 48]].map(function (s) { return '<ellipse cx="' + s[0] + '" cy="' + s[1] + '" rx="1.4" ry="2" fill="#ffe08a"/>'; }).join(""));
  E.grape = g('<path d="M32 4 Q36 8 34 14" stroke="#5b3a1e" stroke-width="3" fill="none"/><path d="M36 10 Q48 4 52 12 Q44 16 36 10" fill="#38d97a"/>' + [[24, 20], [40, 20], [16, 32], [32, 32], [48, 32], [24, 44], [40, 44], [32, 56]].map(function (p, i) { return ball(p[0], p[1], 8.5, Rd("gp" + i, PURP)); }).join(""));
  E.orange = g(ball(32, 36, 24, Rd("or", ORG)) + '<path d="M32 12 Q36 4 44 6 Q42 14 32 12 Z" fill="#2fbf71"/><circle cx="32" cy="13" r="2" fill="#5b3a1e"/>');
  E.cockroach = g('<g stroke="#5b3a1e" stroke-width="2.4" fill="none"><path d="M20 26 L8 20 M20 34 L6 36 M22 42 L10 52 M44 26 L56 20 M44 34 L58 36 M42 42 L54 52 M28 12 L20 2 M36 12 L44 2"/></g><ellipse cx="32" cy="36" rx="14" ry="22" fill="' + L("ckr", BRN) + '"/><ellipse cx="32" cy="16" rx="8" ry="6" fill="#5b3a1e"/><path d="M32 22 V56" stroke="#3a2010" stroke-width="1.5"/>');
  E.fly = g('<ellipse cx="18" cy="24" rx="14" ry="9" transform="rotate(-30 18 24)" fill="rgba(200,230,255,.75)" stroke="#9ec9ff"/><ellipse cx="46" cy="24" rx="14" ry="9" transform="rotate(30 46 24)" fill="rgba(200,230,255,.75)" stroke="#9ec9ff"/>' + ball(32, 40, 13, Rd("fly", DRK)) + '<circle cx="26" cy="30" r="4" fill="#d61f3c"/><circle cx="38" cy="30" r="4" fill="#d61f3c"/>');
  E.frog = g('<ellipse cx="32" cy="40" rx="26" ry="18" fill="' + Rd("fg", GRN) + '"/>' + ball(18, 20, 9, Rd("fge", GRN)) + ball(46, 20, 9, Rd("fge2", GRN)) + '<circle cx="18" cy="20" r="4" fill="#1b1530"/><circle cx="46" cy="20" r="4" fill="#1b1530"/><path d="M18 42 Q32 52 46 42" fill="none" stroke="#0b5d33" stroke-width="3" stroke-linecap="round"/>');
  E.ladybug = g('<path d="M22 14 L16 6 M42 14 L48 6" stroke="#1b1530" stroke-width="2.5"/><circle cx="32" cy="18" r="10" fill="#1b1530"/>' + ball(32, 38, 22, Rd("lb", RED)) + '<path d="M32 16 V60" stroke="#1b1530" stroke-width="2.5"/><circle cx="22" cy="32" r="4" fill="#1b1530"/><circle cx="42" cy="32" r="4" fill="#1b1530"/><circle cx="20" cy="46" r="3.5" fill="#1b1530"/><circle cx="44" cy="46" r="3.5" fill="#1b1530"/>');
  E.bat = g('<path d="M32 24 Q26 18 20 22 Q12 14 2 18 Q10 26 8 36 Q14 32 18 38 Q22 32 26 38 Q28 32 32 36 Q36 32 38 38 Q42 32 46 38 Q50 32 56 36 Q54 26 62 18 Q52 14 44 22 Q38 18 32 24 Z" fill="' + L("bt2", PURP) + '"/>' + ball(32, 28, 7, Rd("bth", PURP)) + '<path d="M27 22 L26 16 L30 20 M37 22 L38 16 L34 20" fill="#4a22b8"/><circle cx="29.5" cy="28" r="1.6" fill="#ffd84d"/><circle cx="34.5" cy="28" r="1.6" fill="#ffd84d"/>');
  E.princess = g('<path d="M10 40 Q10 14 32 12 Q54 14 54 40 L50 58 H14 Z" fill="' + L("prh", YEL) + '"/>' + ball(32, 36, 16, Rd("prf", SKIN)) + '<path d="M18 14 L22 4 L27 11 L32 2 L37 11 L42 4 L46 14 Z" fill="' + L("prc", GOLD) + '"/><circle cx="26" cy="36" r="2.4" fill="#1b1530"/><circle cx="38" cy="36" r="2.4" fill="#1b1530"/><path d="M27 44 Q32 48 37 44" fill="none" stroke="#d61f3c" stroke-width="2" stroke-linecap="round"/>');
  E.church = g('<path d="M32 2 V12 M27 6 H37" stroke="' + L("chc", GOLD, "h") + '" stroke-width="3"/><path d="M20 26 L32 12 L44 26 V58 H20 Z" fill="' + L("ch", WHT) + '"/><path d="M6 36 L20 26 V58 H6 Z M58 36 L44 26 V58 H58 Z" fill="' + L("ch2", [[0, "#ffd6d6"], [1, "#e6a6a6"]]) + '"/>' + '<path d="M26 58 V44 Q32 36 38 44 V58 Z" fill="' + L("chd", BRN) + '"/><circle cx="32" cy="28" r="4" fill="#3d8bff"/>');
  E.witch = g('<path d="M32 2 L46 30 H18 Z" fill="' + L("wh", PURP) + '"/><ellipse cx="32" cy="30" rx="26" ry="6" fill="' + L("whb", PURP) + '"/><rect x="20" y="24" width="24" height="5" fill="#ffd84d"/>' + ball(32, 44, 14, Rd("whf", [[0, "#d6ffd6"], [1, "#6bd18a"]])) + '<circle cx="27" cy="43" r="2.2" fill="#1b1530"/><circle cx="37" cy="43" r="2.2" fill="#1b1530"/><path d="M28 51 Q32 54 36 51" fill="none" stroke="#1b1530" stroke-width="2"/>');
  E.theater = g('<g transform="rotate(-12 22 30)"><path d="M6 12 H38 V30 Q38 50 22 52 Q6 50 6 30 Z" fill="' + L("tt1", YEL) + '"/><path d="M12 26 Q15 22 18 26 M26 26 Q29 22 32 26 M13 38 Q22 46 31 38" fill="none" stroke="#5b3a1e" stroke-width="2.6" stroke-linecap="round"/></g>' + '<g transform="rotate(12 42 34)"><path d="M26 16 H58 V34 Q58 54 42 56 Q26 54 26 34 Z" fill="' + L("tt2", BLU) + '"/><path d="M32 30 Q35 34 38 30 M46 30 Q49 34 52 30 M34 46 Q42 38 50 46" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>');
  E.wheat = g('<path d="M32 60 V18" stroke="#c78a00" stroke-width="3"/>' + [[24, 0], [32, 1]].map(function () { return ""; }).join("") + [14, 22, 30, 38].map(function (y, i) { return '<ellipse cx="25" cy="' + y + '" rx="7" ry="4" transform="rotate(-35 25 ' + y + ')" fill="' + L("wt" + i, GOLD) + '"/><ellipse cx="39" cy="' + y + '" rx="7" ry="4" transform="rotate(35 39 ' + y + ')" fill="' + L("wt2" + i, GOLD) + '"/>'; }).join("") + '<ellipse cx="32" cy="8" rx="4" ry="7" fill="' + L("wtt", GOLD) + '"/>');
  // ── 手：掌心朝前。fold = 彎下去的手指（畫在掌心上緣），thumb = 拇指位置 ──
  function handG(id, ext, fold, thumb, rot) {
    var sk = L(id + "s", SKIN), skh = L(id + "h", SKIN, "h"), ln = 'stroke="#c47a45" stroke-opacity=".55" stroke-width="1.4"';
    var xs = [21, 29, 37, 45], out = "";
    if (thumb === "side") out += '<rect x="12" y="26" width="10" height="26" rx="5" transform="rotate(-32 17 50)" fill="' + skh + '" ' + ln + "/>";
    var spread = ext.length === 2 ? { 0: -9, 1: 9 } : {};
    ext.forEach(function (i) { var f = xs[i], top = i === 0 || i === 3 ? 12 : 6; if (ext.length === 1) top = 4; out += '<rect x="' + (f - 4.5) + '" y="' + top + '" width="9" height="' + (40 - top) + '" rx="4.5" transform="rotate(' + (spread[i] || 0) + " " + f + ' 38)" fill="' + skh + '" ' + ln + "/>"; });
    out += '<rect x="15" y="28" width="36" height="28" rx="11" fill="' + sk + '"/>';
    fold.forEach(function (i) { var f = xs[i]; out += '<rect x="' + (f - 4.6) + '" y="22" width="9.2" height="15" rx="4.6" fill="' + skh + '" ' + ln + "/>"; });
    if (thumb === "front") out += '<rect x="13" y="36" width="' + (fold.length > 2 ? 30 : 22) + '" height="10" rx="5" transform="rotate(-8 18 41)" fill="' + skh + '" ' + ln + "/>";
    out += shine(26, 44, 6, 3, 0, 0.45);
    return '<g transform="rotate(' + (rot || 0) + ' 32 40)">' + out + "</g>";
  }
  E.palm = g(handG("pl", [0, 1, 2, 3], [], "side"));
  E.raise = g(handG("rs", [0, 1, 2, 3], [], "side", 14) + '<path d="M6 22 Q4 16 7 11 M12 18 Q11 14 13 10" fill="none" stroke="#7ff3ff" stroke-width="2" stroke-linecap="round" opacity=".9"/>');
  E.fist = g(handG("fs", [], [0, 1, 2, 3], "front"));
  E.victory = g(handG("vc", [0, 1], [2, 3], "front"));
  E.fingerup = g(handG("fu", [0], [1, 2, 3], "front"));
  E.point = g('<rect x="26" y="20" width="34" height="10" rx="5" fill="' + L("pth", SKIN, "v") + '" stroke="#c47a45" stroke-opacity=".55" stroke-width="1.4"/>' +
    '<rect x="6" y="18" width="30" height="34" rx="11" fill="' + L("pt2", SKIN) + '"/>' +
    [30, 38, 46].map(function (y) { return '<rect x="24" y="' + (y - 4) + '" width="16" height="9" rx="4.5" fill="' + L("ptf" + y, SKIN, "v") + '" stroke="#c47a45" stroke-opacity=".55" stroke-width="1.4"/>'; }).join("") +
    '<rect x="10" y="12" width="20" height="9" rx="4.5" fill="' + L("ptt", SKIN, "v") + '" stroke="#c47a45" stroke-opacity=".55" stroke-width="1.4"/>' + shine(14, 30, 4, 6, 0, 0.45));
  // ── 一疊金幣：由下往上疊 ──
  function coinDisk(id, cy) { return '<ellipse cx="32" cy="' + (cy + 7) + '" rx="22" ry="8" fill="#8a5a00"/><rect x="10" y="' + cy + '" width="44" height="7" fill="' + L(id + "e", GOLD, "h") + '"/><ellipse cx="32" cy="' + cy + '" rx="22" ry="8" fill="' + L(id + "t", GOLD) + '"/><ellipse cx="32" cy="' + cy + '" rx="14" ry="4.8" fill="none" stroke="#c78a00" stroke-width="1.6"/>'; }
  E.coin = g(coinDisk("cn1", 44) + coinDisk("cn2", 34) + coinDisk("cn3", 24) + shine(22, 21, 5, 1.8, 0, 0.8));
  E.cow = g('<path d="M18 16 Q10 12 8 4 Q16 6 22 12 Z M46 16 Q54 12 56 4 Q48 6 42 12 Z" fill="' + L("cwhn", [[0, "#fff6e0"], [1, "#d9b88a"]]) + '"/>' +
    '<ellipse cx="9" cy="26" rx="8" ry="4.5" transform="rotate(-20 9 26)" fill="' + L("cwe", [[0, "#ffd6e6"], [1, "#e87aa0"]]) + '"/><ellipse cx="55" cy="26" rx="8" ry="4.5" transform="rotate(20 55 26)" fill="' + L("cwe2", [[0, "#ffd6e6"], [1, "#e87aa0"]]) + '"/>' +
    '<rect x="13" y="10" width="38" height="42" rx="17" fill="' + L("cw", WHT) + '"/><path d="M14 22 Q20 10 30 14 Q26 26 16 28 Z" fill="#3a3a48"/>' +
    '<ellipse cx="32" cy="45" rx="17" ry="11" fill="' + L("cwn", [[0, "#ffd0e0"], [1, "#ff8ab0"]]) + '"/><ellipse cx="25" cy="45" rx="2.8" ry="3.6" fill="#a0124a"/><ellipse cx="39" cy="45" rx="2.8" ry="3.6" fill="#a0124a"/>' +
    '<circle cx="23" cy="30" r="3.2" fill="#1b1530"/><circle cx="41" cy="30" r="3.2" fill="#1b1530"/><circle cx="24" cy="29" r="1" fill="#fff"/><circle cx="42" cy="29" r="1" fill="#fff"/>');
  E.gun = g('<rect x="34" y="18" width="26" height="8" rx="2" fill="' + L("gnb", SILV, "v") + '"/><rect x="56" y="14" width="3" height="5" rx="1" fill="#6b6f8a"/>' +
    '<path d="M12 30 H28 L24 58 Q22 61 13 59 L8 55 Z" fill="' + L("gnh", BRN) + '"/><path d="M14 38 L22 40 M13 46 L21 48" stroke="#3a2010" stroke-width="1.5" opacity=".5"/>' +
    '<path d="M26 34 Q26 46 34 46 Q40 46 40 36" fill="none" stroke="' + L("gng", SILV, "h") + '" stroke-width="3"/><path d="M32 34 L30 42" stroke="#2d2f44" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M10 22 H40 V32 H34 Q32 36 28 36 H10 Z" fill="' + L("gnf", SILV, "v") + '"/><path d="M8 16 L14 14 L16 22 H10 Z" fill="#6b6f8a"/>' +
    '<rect x="20" y="17" width="16" height="15" rx="4" fill="' + L("gnc", SILV) + '"/><path d="M24 18 V31 M28 18 V31 M32 18 V31" stroke="#6b6f8a" stroke-width="1.2" opacity=".7"/>' + shine(46, 20, 9, 1.4, 0, 0.7));
  // 骰子點數：亮光畫在點數下面、放在上緣
  [[], [[32, 32]], [[20, 20], [44, 44]], [[18, 18], [32, 32], [46, 46]], [[20, 20], [44, 20], [20, 44], [44, 44]], [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]], [[20, 17], [44, 17], [20, 32], [44, 32], [20, 47], [44, 47]]].forEach(function (pts, n) {
    if (!n) return;
    E["d" + n] = g('<rect x="6" y="6" width="52" height="52" rx="12" fill="' + L("df" + n, WHT) + '"/>' + shine(32, 10, 16, 2.2, 0, 0.9) + (n === 1 ? '<circle cx="32" cy="32" r="8" fill="#d61f3c"/>' : pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#1b1530"/>'; }).join("")));
  });
  E.phone = g('<g transform="rotate(-28 32 32)"><path d="M14 22 Q32 12 50 22 V28 Q32 20 14 28 Z" fill="' + L("phb", RED, "v") + '"/>' +
    '<rect x="6" y="22" width="16" height="22" rx="7" fill="' + L("ph1", RED) + '"/><rect x="42" y="22" width="16" height="22" rx="7" fill="' + L("ph2", RED) + '"/>' + shine(11, 28, 2.4, 5, 0, 0.6) + shine(47, 28, 2.4, 5, 0, 0.6) + "</g>");
  E.bell = g(ball(32, 7, 4, Rd("blt", GOLD)) + '<path d="M32 8 Q48 10 48 30 V40 L54 48 H10 L16 40 V30 Q16 10 32 8 Z" fill="' + L("bl", GOLD) + '"/><rect x="10" y="46" width="44" height="5" rx="2.5" fill="' + L("blr", GOLD, "h") + '"/>' + ball(32, 55, 5, Rd("blc", GOLD)) + shine(24, 22, 4, 8, -10, 0.6));
  // 臉：亮光放在左上角，不蓋到眼睛
  function faceBase(id, st, cy) { return '<circle cx="32" cy="' + (cy || 32) + '" r="26" fill="' + Rd(id, st) + '"/>'; }
  E.smile = g(faceBase("smf", YEL) + shine(18, 14, 5, 2.6, -35, 0.75) + '<ellipse cx="23" cy="28" rx="3.4" ry="4.2" fill="#5b3a1e"/><ellipse cx="41" cy="28" rx="3.4" ry="4.2" fill="#5b3a1e"/><path d="M19 38 Q32 50 45 38" fill="none" stroke="#5b3a1e" stroke-width="3.2" stroke-linecap="round"/>');
  E.shush = g(faceBase("shf", YEL) + shine(18, 14, 5, 2.6, -35, 0.75) + '<path d="M18 27 Q22 23 26 27 M38 27 Q42 23 46 27" fill="none" stroke="#5b3a1e" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="32" cy="43" rx="5" ry="3" fill="#a0124a"/>' +
    '<rect x="28" y="32" width="8" height="24" rx="4" fill="' + L("shh", SKIN, "h") + '" stroke="#c47a45" stroke-opacity=".5" stroke-width="1.2"/><rect x="22" y="50" width="20" height="12" rx="6" fill="' + L("shp", SKIN) + '"/>');
  E.devil = g('<path d="M14 20 L8 4 L24 14 Z M50 20 L56 4 L40 14 Z" fill="' + L("dvh", PURP) + '"/>' + faceBase("dv", PURP, 34) + shine(18, 18, 5, 2.6, -35, 0.6) + '<path d="M18 27 L28 31 M46 27 L36 31" stroke="#1b1530" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="35" r="3.2" fill="#1b1530"/><circle cx="40" cy="35" r="3.2" fill="#1b1530"/><path d="M21 44 Q32 54 43 44" fill="none" stroke="#1b1530" stroke-width="3" stroke-linecap="round"/>');
  E.raccoon = g('<path d="M12 22 L8 4 L24 14 Z M52 22 L56 4 L40 14 Z" fill="' + L("rch", SILV) + '"/><path d="M13 18 L11 9 L19 14 Z M51 18 L53 9 L45 14 Z" fill="#3a3a48"/>' + faceBase("rc", SILV, 35) + shine(19, 19, 4.5, 2.4, -35, 0.6) +
    '<path d="M8 32 Q20 24 30 36 Q20 44 8 32 Z M56 32 Q44 24 34 36 Q44 44 56 32 Z" fill="#2d2f44"/><circle cx="21" cy="34" r="3" fill="#fff"/><circle cx="43" cy="34" r="3" fill="#fff"/><path d="M24 50 Q32 44 40 50 Q32 56 24 50 Z" fill="#fff" opacity=".8"/><ellipse cx="32" cy="46" rx="4" ry="3" fill="#1b1530"/>');
  E.trap = g('<rect x="4" y="40" width="56" height="14" rx="3" fill="' + L("tp", BRN) + '"/><path d="M8 47 H56" stroke="#5b3a1e" stroke-width="1" opacity=".5"/>' +
    '<path d="M10 40 V28 Q10 26 12 26 H36 Q38 26 38 28 V40" fill="none" stroke="' + L("tps", SILV, "h") + '" stroke-width="3.4"/><circle cx="24" cy="40" r="4" fill="none" stroke="#a9aecb" stroke-width="2.4"/>' +
    '<path d="M42 40 L58 40 L58 28 Z" fill="' + L("tpc", YEL) + '"/><circle cx="53" cy="36" r="1.8" fill="#e09a00"/><circle cx="56" cy="32" r="1.2" fill="#e09a00"/>');
  E.megaphone = g('<path d="M14 36 L20 36 L26 56 Q24 58 20 58 L16 56 Z" fill="' + L("mgh", DRK) + '"/>' +
    '<path d="M10 22 L46 8 V50 L10 36 Z" fill="' + L("mg", RED) + '"/><ellipse cx="46" cy="29" rx="7" ry="21" fill="' + L("mg2", WHT) + '"/><ellipse cx="46" cy="29" rx="4" ry="16" fill="#c9cfe6"/>' +
    '<rect x="4" y="22" width="8" height="14" rx="2" fill="' + L("mgm", DRK) + '"/>' + shine(24, 22, 6, 2, -22, 0.6));
  E.person = g('<path d="M10 60 Q10 38 32 38 Q54 38 54 60 Z" fill="' + L("psb", BLU) + '"/>' + '<circle cx="32" cy="22" r="13" fill="' + Rd("ps", SKIN) + '"/>' +
    '<path d="M19 22 Q18 8 32 8 Q46 8 45 22 Q42 14 32 15 Q24 14 19 22 Z" fill="#5b3a1e"/><circle cx="27" cy="24" r="1.8" fill="#1b1530"/><circle cx="37" cy="24" r="1.8" fill="#1b1530"/><path d="M28 29 Q32 32 36 29" fill="none" stroke="#a0124a" stroke-width="1.8" stroke-linecap="round"/>');
  E.detective = g('<circle cx="32" cy="38" r="18" fill="' + Rd("dtf", SKIN) + '"/><path d="M24 48 Q32 44 40 48" fill="none" stroke="#5b3a1e" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="24" cy="38" r="7" fill="rgba(255,255,255,.35)" stroke="#1b1530" stroke-width="2.6"/><circle cx="40" cy="38" r="7" fill="rgba(255,255,255,.35)" stroke="#1b1530" stroke-width="2.6"/><path d="M31 38 H33" stroke="#1b1530" stroke-width="2.6"/>' +
    '<path d="M12 26 Q14 8 32 8 Q50 8 52 26 Z" fill="' + L("dth", BRN) + '"/><ellipse cx="32" cy="26" rx="28" ry="6" fill="' + L("dtb", BRN) + '"/><rect x="13" y="20" width="38" height="4" fill="#3a2010"/>');
  E.muscle = g('<rect x="4" y="38" width="40" height="18" rx="9" fill="' + L("msu", SKIN, "v") + '"/><ellipse cx="22" cy="38" rx="13" ry="11" fill="' + L("msb", SKIN) + '"/>' +
    '<rect x="32" y="14" width="16" height="40" rx="8" fill="' + L("msf", SKIN, "h") + '"/><rect x="26" y="4" width="22" height="18" rx="8" fill="' + L("msk", SKIN) + '"/>' +
    '<path d="M30 9 H44 M30 14 H44" stroke="#c47a45" stroke-opacity=".55" stroke-width="1.4"/>' + shine(18, 33, 5, 3, -20, 0.6));
  E.herb = g([[22, 46, -50, 0], [40, 40, 40, 1], [26, 32, -50, 2], [44, 26, 40, 3], [30, 18, -50, 4]].map(function (l) { return '<ellipse cx="' + l[0] + '" cy="' + l[1] + '" rx="11" ry="5" transform="rotate(' + l[2] + " " + l[0] + " " + l[1] + ')" fill="' + L("hb" + l[3], GRN) + '"/>'; }).join("") +
    '<path d="M16 60 Q30 40 38 6" fill="none" stroke="#1f7a3a" stroke-width="3" stroke-linecap="round"/>');
  defs.push('<clipPath id="e-flk"><path d="M26 8 V24 L10 50 Q7 58 16 58 H48 Q57 58 54 50 L38 24 V8 Z"/></clipPath>');
  E.flask = g('<path d="M26 8 V24 L10 50 Q7 58 16 58 H48 Q57 58 54 50 L38 24 V8 Z" fill="' + L("fl", [[0, "#ffffff"], [1, "#dfe6ff"]], "v") + '"/>' +
    '<g clip-path="url(#e-flk)"><rect x="0" y="40" width="64" height="24" fill="' + L("flq", GRN) + '"/><ellipse cx="32" cy="40" rx="20" ry="2.5" fill="#a6ffc9"/></g>' +
    '<path d="M26 8 V24 L10 50 Q7 58 16 58 H48 Q57 58 54 50 L38 24 V8" fill="none" stroke="#a9b3ee" stroke-width="2"/><rect x="22" y="4" width="20" height="6" rx="3" fill="' + L("flr", SILV, "h") + '"/>' +
    ball(24, 50, 3, Rd("flb", WHT)) + ball(36, 47, 2, Rd("flb2", WHT)) + shine(30, 18, 1.6, 5, 0, 0.7));
  E.banana = g('<path d="M12 14 Q8 46 38 54 Q52 57 58 50 Q36 46 22 14 Q18 10 12 14 Z" fill="' + L("bn", YEL) + '"/><path d="M14 18 Q14 42 40 50" fill="none" stroke="#e09a00" stroke-width="1.5" opacity=".6"/>' +
    '<path d="M12 14 L10 6 L18 6 L20 12 Z" fill="#7a5a1e"/><circle cx="58" cy="50" r="2.4" fill="#5b3a1e"/>' + shine(20, 30, 3, 9, -15, 0.6));
  E.scorpion = g('<path d="M30 42 Q50 46 52 30 Q54 14 44 10" fill="none" stroke="' + L("scp2", ORG, "h") + '" stroke-width="6" stroke-linecap="round"/><path d="M44 10 L50 2 L40 6 Z" fill="#c24e00"/>' +
    '<g stroke="#c24e00" stroke-width="2.2" stroke-linecap="round"><path d="M18 48 L12 58 M24 50 L22 60 M30 49 L32 58"/></g>' +
    '<path d="M14 40 Q6 36 8 28 M14 44 Q6 48 8 56" fill="none" stroke="#e8621a" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M8 28 Q2 26 4 20 Q8 18 12 22 Q12 26 8 28 Z M8 56 Q2 58 4 62 Q8 64 12 60 Q12 58 8 56 Z" fill="' + L("scc", ORG) + '"/>' +
    '<ellipse cx="24" cy="42" rx="14" ry="9" fill="' + L("scb2", ORG) + '"/><circle cx="14" cy="40" r="1.6" fill="#1b1530"/>' + shine(22, 38, 5, 2, 0, 0.6));
  // ── 郎中闖江湖的八種材料（精緻版，鍋子和商店用）──
  var RUBYR = [[0, "#ffb0bc"], [0.42, "#ff2e4a"], [0.82, "#a3001f"], [1, "#5c0010"]];
  function cherryBall(id, cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + rad("e-" + id, ".36", ".3", ".8", RUBYR) + '"/>' +
      '<path d="M' + (cx - 3.5) + " " + (cy - r + 1.6) + " Q" + cx + " " + (cy - r + 4.2) + " " + (cx + 3.5) + " " + (cy - r + 1.6) + '" fill="none" stroke="#5c0010" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>' +
      '<path d="M' + (cx + r * 0.2) + " " + (cy + r * 0.9) + " A" + r + " " + r + " 0 0 0 " + (cx + r * 0.92) + " " + (cy + r * 0.15) + '" fill="none" stroke="#ff8fa3" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>' +
      shine(cx - r * 0.38, cy - r * 0.3, r * 0.34, r * 0.2, -35, 0.85) + '<circle cx="' + (cx + r * 0.05) + '" cy="' + (cy - r * 0.55) + '" r="' + r * 0.09 + '" fill="#fff" opacity=".9"/>';
  }
  E.qkw = g('<path d="M19 33 Q22 18 34 9" fill="none" stroke="#1f5a2a" stroke-width="4" stroke-linecap="round"/><path d="M43 35 Q42 20 34 9" fill="none" stroke="#1f5a2a" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M19 33 Q22 18 34 9 M43 35 Q42 20 34 9" fill="none" stroke="#6fcf6a" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M34 10 Q44 2 55 7 Q50 17 38 14 Z" fill="' + L("qkwl", GRN) + '" stroke="#1f6a35" stroke-width="1"/><path d="M36 12 Q45 8 53 8" fill="none" stroke="#e6ffe9" stroke-width="1" opacity=".7"/>' +
    cherryBall("qkw1", 18, 44, 13) + cherryBall("qkw2", 44, 46, 12.5) +
    '<circle cx="31" cy="8" r="5" fill="#ffb020" opacity=".45"/>' + spark(31, 8, 7, "#fff3a8") + '<circle cx="31" cy="8" r="1.8" fill="#ff7a1f"/>' +
    '<circle cx="24" cy="4" r="1.1" fill="#ffd23f"/><circle cx="38" cy="2.5" r=".9" fill="#ffd23f"/><circle cx="25.5" cy="13" r=".8" fill="#ffd23f"/>');
  E.qko = (function () {
    var lobe = function (id, cx, rx, ry, st, cy) { return '<ellipse cx="' + cx + '" cy="' + (cy || 40) + '" rx="' + rx + '" ry="' + ry + '" fill="' + rad("e-" + id, ".42", ".3", ".78", st) + '"/>'; };
    var OUT = [[0, "#ffb868"], [0.45, "#f2841f"], [0.88, "#c24e08"], [1, "#8a3204"]];
    var SIDE = [[0, "#ffcf8a"], [0.4, "#ff9b30"], [0.85, "#d9600c"], [1, "#9a3a06"]];
    var MID = [[0, "#ffe6b4"], [0.35, "#ffb44c"], [0.8, "#f07a14"], [1, "#b4480a"]];
    return g('<path d="M30 16 C23 9 16 14 19.5 18.5 C22 21.5 26.5 18.5 24.5 16" fill="none" stroke="#3f9a3a" stroke-width="1.7" stroke-linecap="round"/>' +
      [[13, 9.5, 14.5, 42.5], [51, 9.5, 14.5, 42.5], [21.5, 11.5, 17.5, 41], [42.5, 11.5, 17.5, 41], [32, 12.5, 19.5, 40]].map(function (q) { return '<ellipse cx="' + q[0] + '" cy="' + q[3] + '" rx="' + q[1] + '" ry="' + q[2] + '" fill="#5a1e00" stroke="#5a1e00" stroke-width="2.6"/>'; }).join("") +
      lobe("qko2a", 13, 9.5, 14.5, OUT, 42.5) + lobe("qko2b", 51, 9.5, 14.5, OUT, 42.5) + lobe("qko2c", 21.5, 11.5, 17.5, SIDE, 41) + lobe("qko2d", 42.5, 11.5, 17.5, SIDE, 41) + lobe("qko2e", 32, 12.5, 19.5, MID, 40) +
      '<path d="M26 22 C21 30 21 50 26 58 M38 22 C43 30 43 50 38 58 M17 25 C12 33 12 48 17 55 M47 25 C52 33 52 48 47 55" fill="none" stroke="#8a3204" stroke-width="1.1" stroke-linecap="round" opacity=".35"/>' +
      '<ellipse cx="32" cy="22.4" rx="6" ry="2.1" fill="#8a3204" opacity=".55"/>' +
      '<path d="M29.5 23 C29 17 30.5 12.5 33.5 8.6 L38.6 9.8 C36.2 13.6 35.4 18 36 23 Z" fill="' + L("qko2s", [[0, "#b8c870"], [0.5, "#5f8f2e"], [1, "#2f5a1a"]], "h") + '" stroke="#24461a" stroke-width=".9" stroke-linejoin="round"/>' +
      '<ellipse cx="36" cy="9.2" rx="2.7" ry="1.3" transform="rotate(12 36 9.2)" fill="#d6e6a0"/><path d="M32 21 C31.6 17 32.6 13.5 34.6 10.4" stroke="#d6e6a0" stroke-width=".9" fill="none" opacity=".7"/>' +
      '<path d="M36.5 18 C42 11.5 51 11 56 16.5 C51 22 42.5 23 36.5 18 Z" fill="' + L("qko2l", [[0, "#d8ffb0"], [0.5, "#4fc85a"], [1, "#1c6a2a"]]) + '" stroke="#1c5a24" stroke-width=".8"/><path d="M37.5 18 Q46 15.5 54.5 16.5" stroke="#eaffd8" stroke-width=".9" fill="none" opacity=".8"/>' +
      '<ellipse cx="27" cy="31" rx="2.8" ry="7.5" transform="rotate(12 27 31)" fill="#fff" opacity=".42"/><ellipse cx="26" cy="26" rx="1.4" ry="2" fill="#fff" opacity=".75"/>' +
      '<ellipse cx="17.5" cy="33" rx="1.6" ry="4.2" transform="rotate(14 17.5 33)" fill="#fff" opacity=".28"/><ellipse cx="45" cy="31" rx="1.5" ry="4.4" transform="rotate(8 45 31)" fill="#fff" opacity=".25"/>' +
      '');
  })();
  E.pumpkin = E.qko;
  E.qkg = (function () {
    var body = [[0, "#9a88c8"], [0.4, "#3a2a5e"], [1, "#0e0820"]];
    var L1 = [[26, 26, 12, 8, 5, 20], [25, 30, 8, 22, 2, 31], [25, 34, 8, 38, 3, 45], [27, 38, 13, 50, 9, 58]];
    var legs = L1.map(function (l) { return "M" + l[0] + " " + l[1] + " Q" + l[2] + " " + l[3] + " " + l[4] + " " + l[5] + " M" + (64 - l[0]) + " " + l[1] + " Q" + (64 - l[2]) + " " + l[3] + " " + (64 - l[4]) + " " + l[5]; }).join(" ");
    return g('<path d="' + legs + '" fill="none" stroke="#150c28" stroke-width="4.2" stroke-linecap="round"/>' +
      '<path d="' + legs + '" fill="none" stroke="#7d6cb0" stroke-width="1.3" stroke-linecap="round" opacity=".7" transform="translate(-.4 -.6)"/>' +
      '<circle cx="32" cy="46" r="13.5" fill="' + rad("e-qkgb2", ".36", ".3", ".8", body) + '"/>' +
      '<path d="M32 38.5 C35.5 38.5 36.5 42 32 45.5 C27.5 42 28.5 38.5 32 38.5 Z M32 46.5 C36.5 50 35.5 53.5 32 53.5 C28.5 53.5 27.5 50 32 46.5 Z" fill="' + L("qkgm2", [[0, "#d6ffe4"], [0.5, "#3dff8a"], [1, "#0b8a45"]], "v") + '"/>' +
      shine(26, 40, 4.5, 2.4, -35, 0.5) +
      '<circle cx="32" cy="27" r="10.5" fill="' + rad("e-qkgh2", ".36", ".3", ".8", body) + '"/>' +
      '<circle cx="27.6" cy="27.5" r="3.9" fill="#fff"/><circle cx="36.4" cy="27.5" r="3.9" fill="#fff"/><circle cx="28.2" cy="28.2" r="2.3" fill="#1b0f2e"/><circle cx="35.8" cy="28.2" r="2.3" fill="#1b0f2e"/>' +
      '<circle cx="27.3" cy="27.2" r=".9" fill="#fff"/><circle cx="34.9" cy="27.2" r=".9" fill="#fff"/>' +
      '<circle cx="29.6" cy="21.6" r="1.3" fill="#ff3b5c"/><circle cx="34.4" cy="21.6" r="1.3" fill="#ff3b5c"/>' +
      '<path d="M29.8 34 Q29.4 37 31 37.6 M34.2 34 Q34.6 37 33 37.6" fill="none" stroke="#c2ffd6" stroke-width="1.5" stroke-linecap="round"/>' +
      shine(28, 20.5, 3.2, 1.6, -30, 0.6));
  })();
  E.qkb = (function () {
    var bone = [[0, "#fffef8"], [0.55, "#efe3c4"], [1, "#a8946a"]];
    return g('<path d="M25 40 C17 46 10 52 5 61 C12 57 20 53 27 47 Z" fill="' + L("qkbf2", [[0, "#a9b8ff"], [0.45, "#4656b8"], [1, "#1a2060"]]) + '" stroke="#141a4a" stroke-width=".8"/>' +
      '<path d="M25 41 C18 47 11 53 6 60" fill="none" stroke="#e0e6ff" stroke-width="1" opacity=".9"/><path d="M15 50.5 L11 49.5 M19.5 47.5 L16 45.5 M11.5 54.5 L8.5 54.8" stroke="#141a4a" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M43 24 C48 25 56 29 61 34 C62 35.5 61 37 59 36.6 C54 35.6 48 35 43 35.4 Z" fill="' + L("qkbk2", [[0, "#fff8e0"], [0.6, "#e8d6a8"], [1, "#a88e58"]], "v") + '" stroke="#7a6640" stroke-width="1" stroke-linejoin="round"/>' +
      '<path d="M43 36.6 C48 36.6 53 37.2 57 38.6 C54 40.6 48 41 43 40.2 Z" fill="' + L("qkbj2", [[0, "#efe3c4"], [1, "#9a845a"]], "v") + '" stroke="#7a6640" stroke-width=".9" stroke-linejoin="round"/>' +
      '<path d="M45 26 C51 27.5 56 30.5 59.5 34" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>' +
      '<ellipse cx="49.5" cy="30" rx="2.4" ry="1" transform="rotate(18 49.5 30)" fill="#5a4a30"/>' +
      '<path d="M45 33 C45 41 38 46 29 46 C17 46 10 39 10 30 C10 19 18 12 28 12 C37 12 45 18 45 26 Z" fill="' + rad("e-qkbs2", ".36", ".3", ".85", bone) + '" stroke="#7a6640" stroke-width="1"/>' +
      '<path d="M18 16 Q21 19 19 22 Q22 24 21 27" fill="none" stroke="#a8946a" stroke-width=".9" stroke-linecap="round" opacity=".8"/>' +
      '<ellipse cx="30" cy="28.5" rx="8.2" ry="8.6" fill="' + rad("e-qkbe2", ".55", ".45", ".65", [[0, "#05030a"], [0.75, "#1b1530"], [1, "#5a4a30"]]) + '"/>' +
      '<circle cx="31.5" cy="29.5" r="4" fill="#3ef2ff" opacity=".25"/><circle cx="31.5" cy="29.5" r="2" fill="#bff8ff"/>' +
      '<path d="M16 38 Q22 43 30 43" fill="none" stroke="#a8946a" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>' + shine(19, 18, 5, 2.6, -30, 0.85));
  })();
  E.qkr = g('<path d="M7 61 L9 51 L11.5 61 Z M11 61 L15 49 L16.5 61 Z M15.5 61 L18.5 54 L20 61 Z M44 61 L46 53 L48.5 61 Z M48 61 L51.5 49 L53 61 Z M52.5 61 L56 54 L57 61 Z" fill="' + L("qkrgr", [[0, "#9affb0"], [1, "#16843a"]], "v") + '"/>' +
    '<path d="M25 36 Q24 50 21 59 H43 Q40 50 39 36 Z" fill="' + L("qkrs", [[0, "#d6c8a8"], [0.35, "#fffaf0"], [1, "#c9b48a"]], "h") + '"/>' +
    '<path d="M24 43 Q32 47 40 43 L41 47 Q32 52 23 47 Z" fill="' + L("qkrk", [[0, "#fffaf0"], [1, "#d6c4a0"]], "v") + '" stroke="#b8a27a" stroke-width=".8"/>' +
    '<ellipse cx="32" cy="35.5" rx="25" ry="5" fill="' + L("qkrg", [[0, "#f0e2c0"], [1, "#b89a6a"]], "v") + '"/><path d="M12 35 L18 37 M20 34 L24 38 M28 34 L29 39 M36 34 L35 39 M44 34 L40 38 M52 35 L46 37" stroke="#9a7c4c" stroke-width=".8" opacity=".7"/>' +
    '<path d="M6 35 Q6 7 32 7 Q58 7 58 35 Q32 29 6 35 Z" fill="' + rad("e-qkrc", ".38", ".28", ".85", [[0, "#ff9a9a"], [0.45, "#f0283c"], [0.85, "#9e0a1e"], [1, "#6a0010"]]) + '" stroke="#6a0010" stroke-width="1"/>' +
    [[20, 20, 4.5, 3.4, -20], [33, 13, 3.6, 2.6, 0], [45, 21, 4.2, 3.2, 20], [28, 27, 2.8, 2, -5], [12, 29, 2.4, 1.6, -40], [52, 30, 2.4, 1.6, 40], [39, 28, 2, 1.5, 10]].map(function (d, i) {
      return '<ellipse cx="' + d[0] + '" cy="' + d[1] + '" rx="' + d[2] + '" ry="' + d[3] + '" transform="rotate(' + d[4] + " " + d[0] + " " + d[1] + ')" fill="' + L("qkrd" + i, [[0, "#ffffff"], [1, "#f3d6d6"]], "v") + '"/>';
    }).join("") + shine(18, 14, 5, 2.2, -30, 0.55));
  E.qky = (function () {
    var root = [[0, "#fff1d6"], [0.5, "#dba25e"], [1, "#8a5424"]];
    var rf = rad("e-qkyb2", ".4", ".3", ".85", root), lf = L("qkyb3", [[0, "#f0c88a"], [1, "#8a5a28"]], "v");
    return g('<path d="M32 21 Q20 4 9 10 Q16 22 30 23 Z" fill="' + L("qkyl4", GRN) + '"/><path d="M32 21 Q44 4 55 10 Q48 22 34 23 Z" fill="' + L("qkyl5", GRN) + '"/>' +
      '<path d="M32 23 Q27 8 32 1 Q37 8 32 23 Z" fill="' + L("qkyl6", [[0, "#e0ffe8"], [0.5, "#4fe08a"], [1, "#1a8a4a"]]) + '"/>' +
      '<path d="M30 22 Q20 12 12 11 M34 22 Q44 12 52 11 M32 21 V5" stroke="#e6ffec" stroke-width=".9" fill="none" opacity=".75"/>' +
      '<path d="M19 35 C14 37 10 41 8 46 C8 48 10 48 11 46 C13 42 16 40 20 39 Z" fill="' + lf + '" stroke="#4a2a0a" stroke-width="1.2" stroke-linejoin="round"/><path d="M45 35 C50 37 54 41 56 46 C56 48 54 48 53 46 C51 42 48 40 44 39 Z" fill="' + lf + '" stroke="#4a2a0a" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M26 49 C24 54 22 58 20 61 C21.5 62.5 23 62 24 61 C26 57 28 54 30 51 Z" fill="' + lf + '" stroke="#4a2a0a" stroke-width="1.2" stroke-linejoin="round"/><path d="M38 49 C40 54 42 58 44 61 C42.5 62.5 41 62 40 61 C38 57 36 54 34 51 Z" fill="' + lf + '" stroke="#4a2a0a" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M32 20 C42 20 47 28 47 37 C47 46 40 52 32 52 C24 52 17 46 17 37 C17 28 22 20 32 20 Z" fill="' + rf + '" stroke="#4a2a0a" stroke-width="1.8"/>' +
      '<path d="M20 31 Q22 33 21 35 M43 30 Q42 32 44 34 M24 47 Q25 49 23 50 M40 47 Q39 49 41 50" stroke="#9a6630" stroke-width=".9" fill="none" stroke-linecap="round"/>' +
      '<path d="M23.5 31.5 L27 33 L23.5 34.5 M40.5 31.5 L37 33 L40.5 34.5" fill="none" stroke="#3a220e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<ellipse cx="32" cy="40.5" rx="4" ry="4.8" fill="#3a1408"/><ellipse cx="32" cy="42.6" rx="2.4" ry="2" fill="#ff5c7a"/>' +
      '<ellipse cx="22.5" cy="38" rx="2.6" ry="1.5" fill="#ff8fa3" opacity=".6"/><ellipse cx="41.5" cy="38" rx="2.6" ry="1.5" fill="#ff8fa3" opacity=".6"/>' +
      shine(24, 26, 3.6, 2, -30, 0.65));
  })();
  E.qkp = g('<ellipse cx="29" cy="32" rx="26" ry="27" fill="' + rad("e-qkpa2", ".5", ".5", ".5", [[0, "rgba(190,140,255,.5)"], [1, "rgba(140,62,240,0)"]]) + '"/>' +
    '<path d="M28 6 C41 6 47 16 47 28 V49 C47 53 44 55 41.5 52.5 C39.5 50.5 37 50.5 35 53 C33 55.5 30 55.5 28 53 C26 50.5 23 50.5 21 53 C19 55.5 15.5 55 15 51 C14 47 9 44 9 36 V28 C9 16 15 6 28 6 Z" fill="' + rad("e-qkpb2", ".38", ".28", ".85", [[0, "#ffffff"], [0.55, "#ece0ff"], [1, "#a983f0"]]) + '" stroke="#8a5ce0" stroke-width="1" stroke-opacity=".6"/>' +
    '<path d="M9.5 31 Q3 32 3.5 26 Q7 25.5 9.5 27 Z M46.5 31 Q53 30 53 24 Q49.5 23.5 46.5 26 Z" fill="' + L("qkph2", [[0, "#ffffff"], [1, "#cdb8ff"]]) + '"/>' +
    '<ellipse cx="21.5" cy="24" rx="3.8" ry="5.2" fill="#2a1660"/><ellipse cx="34.5" cy="24" rx="3.8" ry="5.2" fill="#2a1660"/><circle cx="20.4" cy="22" r="1.5" fill="#fff"/><circle cx="33.4" cy="22" r="1.5" fill="#fff"/>' +
    '<ellipse cx="16.5" cy="31" rx="2.6" ry="1.5" fill="#ff8fd0" opacity=".55"/><ellipse cx="39.5" cy="31" rx="2.6" ry="1.5" fill="#ff8fd0" opacity=".55"/>' +
    '<ellipse cx="30.5" cy="34" rx="2.6" ry="2.8" fill="#2a1660"/>' +
    '<g opacity=".92"><circle cx="45" cy="39" r="4.2" fill="' + rad("e-qkpc1", ".4", ".35", ".8", [[0, "#ffffff"], [1, "#c9b0ff"]]) + '"/><circle cx="52" cy="37" r="5.4" fill="' + rad("e-qkpc2", ".4", ".35", ".8", [[0, "#ffffff"], [1, "#c9b0ff"]]) + '"/>' +
    '<circle cx="58.5" cy="41" r="4" fill="' + rad("e-qkpc3", ".4", ".35", ".8", [[0, "#ffffff"], [1, "#c9b0ff"]]) + '"/><circle cx="52" cy="43" r="3.6" fill="' + rad("e-qkpc4", ".4", ".35", ".8", [[0, "#ffffff"], [1, "#c9b0ff"]]) + '"/></g>' +
    '<path d="M33.5 35 Q38 36 41 38" fill="none" stroke="#e6d9ff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.5 2.2"/>' +
    spark(52, 12, 4, "#fff3a8") + spark(7, 13, 2.6, "#e6d9ff") + shine(18, 13, 5, 2.4, -30, 0.7));
  E.qkk = (function () {
    var pairs = [[51, 10, 4.2, 0], [43, 9.2, 3.9, 1], [35, 8.2, 3.5, 2], [27, 7, 3.1, 3], [19.5, 5.6, 2.6, 4]];
    var stem = function (y) { return 30 + (60 - y) * 0.12; };
    var lv = pairs.map(function (q) {
      var y = q[0], rx = q[1], ry = q[2], x = stem(y), f = L("qkkl2" + q[3], [[0, "#e6ffb8"], [0.45, "#66e050"], [1, "#1c6a26"]]);
      return '<ellipse cx="' + (x - rx - 0.5) + '" cy="' + (y - 2) + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(22 ' + x + " " + y + ')" fill="' + f + '" stroke="#174f1c" stroke-width=".8"/>' +
        '<ellipse cx="' + (x + rx + 0.5) + '" cy="' + (y - 2) + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(-22 ' + x + " " + y + ')" fill="' + f + '" stroke="#174f1c" stroke-width=".8"/>' +
        '<path d="M' + (x - 0.8) + " " + (y - 2) + " h-" + (rx * 1.6) + '" transform="rotate(22 ' + x + " " + y + ')" stroke="#f0ffd8" stroke-width=".8" opacity=".85"/>' +
        '<path d="M' + (x + 0.8) + " " + (y - 2) + " h" + (rx * 1.6) + '" transform="rotate(-22 ' + x + " " + y + ')" stroke="#f0ffd8" stroke-width=".8" opacity=".85"/>';
    }).join("");
    var fl = [[35, 14, -40], [27.5, 13, 40], [35, 8, -25], [28, 7, 25], [31.5, 3, 0]].map(function (f, i) {
      return '<ellipse cx="' + f[0] + '" cy="' + f[1] + '" rx="3.4" ry="4.4" transform="rotate(' + f[2] + " " + f[0] + " " + f[1] + ')" fill="' + rad("e-qkkf2" + i, ".4", ".3", ".85", [[0, "#ffe6ff"], [0.5, "#d65cff"], [1, "#6a1aa0"]]) + '" stroke="#4a0a70" stroke-width=".6"/>';
    }).join("");
    return g('<path d="M37.2 62 Q34 40 31.3 12" fill="none" stroke="' + L("qkks2", [[0, "#b6ff7a"], [1, "#2a7a2a"]], "v") + '" stroke-width="2.6" stroke-linecap="round"/>' + lv + fl +
      shine(30, 4, 1.4, .8, 0, 0.8));
  })();
  // 鍋子畫面用到的一般圖示也修細一點
  E.drop = g('<path d="M32 3 Q53 29 53 41 A21 21 0 0 1 11 41 Q11 29 32 3 Z" fill="' + rad("e-dp2", ".38", ".35", ".85", [[0, "#e6feff"], [0.45, "#3fd9f0"], [1, "#0a6a8a"]]) + '" stroke="#06506a" stroke-width="1" stroke-opacity=".6"/>' +
    '<path d="M17 42 Q17 52 27 56" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".75"/><path d="M44 30 Q49 38 48 45" fill="none" stroke="#0a6a8a" stroke-width="2" stroke-linecap="round" opacity=".45"/>' +
    '<ellipse cx="24" cy="34" rx="3.4" ry="6.5" transform="rotate(-18 24 34)" fill="#fff" opacity=".85"/><circle cx="38" cy="47" r="2.4" fill="#fff" opacity=".55"/>');
  E.rat = g('<path d="M13 50 C4 50 2 57 8 60 C13 62.5 19 59 24 58" fill="none" stroke="' + L("rt3t", [[0, "#ffd0e0"], [1, "#e0709a"]], "h") + '" stroke-width="2.8" stroke-linecap="round"/>' +
    '<ellipse cx="22" cy="54" rx="4.5" ry="2.6" fill="#ffb3cc"/><ellipse cx="40" cy="54" rx="4.5" ry="2.6" fill="#ffb3cc"/>' +
    '<path d="M10 44 C10 32 20 26 32 27 C42 28 48 33 53 38 L60 42.5 C61.5 43.5 61 46 58.5 46.5 C52 48.5 47 52 36 53 C22 54 10 52 10 44 Z" fill="' + rad("e-rt3", ".4", ".3", ".85", [[0, "#ffffff"], [0.55, "#cfd3e6"], [1, "#6a7090"]]) + '" stroke="#5a607a" stroke-width="1" stroke-linejoin="round"/>' +
    '<ellipse cx="40" cy="28" rx="7" ry="7.4" fill="' + rad("e-rt3e", ".4", ".35", ".85", [[0, "#f4f5fb"], [1, "#9aa0bb"]]) + '" stroke="#5a607a" stroke-width=".8"/><ellipse cx="40.4" cy="28.6" rx="4.3" ry="4.8" fill="' + rad("e-rt3i", ".5", ".5", ".7", [[0, "#ffd6e6"], [1, "#ff8fb4"]]) + '"/>' +
    '<circle cx="50" cy="38" r="2.6" fill="#1b1530"/><circle cx="49.2" cy="37.2" r=".9" fill="#fff"/><ellipse cx="60" cy="43.8" rx="2.3" ry="2" fill="#ff5c8a"/>' +
    '<path d="M56 45 Q60 47 64 47 M56 44 Q60 42 64 41 M55.5 46 Q58 49 61 51" stroke="#8a8fb0" stroke-width=".8" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="45" cy="41" rx="2.2" ry="1.3" fill="#ffaecb" opacity=".6"/>' + shine(22, 34, 7.5, 2.8, -12, 0.75));
  E.boom = g('<circle cx="12" cy="48" r="7" fill="#6b6f8a" opacity=".55"/><circle cx="52" cy="50" r="6" fill="#6b6f8a" opacity=".5"/><circle cx="50" cy="12" r="5" fill="#6b6f8a" opacity=".45"/>' +
    '<path d="M32 1 L38 18 L56 8 L47 27 L63 33 L45 40 L54 58 L35 47 L27 63 L22 45 L3 51 L15 34 L1 24 L19 21 L13 5 L27 17 Z" fill="' + rad("e-bm3", ".5", ".5", ".6", [[0, "#ffd36b"], [0.6, "#ff6a1f"], [1, "#d6200f"]]) + '" stroke="#9a1a00" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M32 15 L36 26 L47 24 L40 33 L49 41 L37 39 L32 50 L28 39 L16 41 L24 33 L17 25 L28 26 Z" fill="' + rad("e-bm4", ".5", ".5", ".6", [[0, "#ffffff"], [0.35, "#fff3a8"], [1, "#ffb020"]]) + '"/>' +
    '<circle cx="32" cy="32" r="5" fill="#fff" opacity=".9"/>' + spark(8, 10, 3, "#fff3a8") + spark(58, 24, 2.4, "#fff3a8") + spark(42, 60, 2.6, "#fff3a8") +
    '<circle cx="18" cy="12" r="1.2" fill="#ffd23f"/><circle cx="60" cy="44" r="1" fill="#ffd23f"/><circle cx="6" cy="36" r="1" fill="#ffd23f"/>');
  E.pot = g('<path d="M16 54 L12 62 M48 54 L52 62 M32 57 V63" stroke="#2d2f44" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M7 28 H57 V38 Q57 57 32 57 Q7 57 7 38 Z" fill="' + rad("e-pt4", ".3", ".25", ".9", [[0, "#8a8fa6"], [0.45, "#2d2f44"], [1, "#0c0d16"]]) + '"/>' +
    '<path d="M11 40 Q12 51 24 54" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".35"/>' +
    '<ellipse cx="32" cy="28" rx="26" ry="7" fill="' + L("pt4r", [[0, "#b8bdd6"], [0.5, "#4a4e66"], [1, "#1b1c2a"]], "v") + '"/>' +
    '<ellipse cx="32" cy="28" rx="22" ry="5" fill="' + rad("e-pt4l", ".5", ".5", ".6", [[0, "#c2ffd6"], [0.55, "#2fd47a"], [1, "#0b6a3a"]]) + '"/>' +
    '<circle cx="24" cy="27" r="2.4" fill="#c2ffd6" opacity=".9"/><circle cx="38" cy="29" r="1.8" fill="#c2ffd6" opacity=".8"/><circle cx="31" cy="25.5" r="1.4" fill="#fff" opacity=".8"/>' +
    '<rect x="1" y="31" width="8" height="5" rx="2.5" fill="#4a4e66"/><rect x="55" y="31" width="8" height="5" rx="2.5" fill="#4a4e66"/>' +
    '<path d="M22 19 Q18 13 22 7 Q25 3 22 0 M33 17 Q29 11 33 5 M43 19 Q39 13 43 7" fill="none" stroke="#e0fff0" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>');
  E.gem = g('<path d="M16 7 H48 L61 23 L32 59 L3 23 Z" fill="' + L("gm2", [[0, "#ffd6f2"], [0.5, "#ff4fbf"], [1, "#9e0f6a"]]) + '" stroke="#7a0a50" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M16 7 L24 23 H3 Z" fill="#ffb3e6" opacity=".7"/><path d="M48 7 L40 23 H61 Z" fill="#c21a84" opacity=".55"/><path d="M24 23 L32 7 L40 23 Z" fill="#ffe0f6" opacity=".65"/>' +
    '<path d="M3 23 L32 59 L24 23 Z" fill="#ff7ad4" opacity=".55"/><path d="M61 23 L32 59 L40 23 Z" fill="#8a0a5c" opacity=".5"/>' +
    '<path d="M3 23 H61 M16 7 L24 23 L32 59 L40 23 L48 7 M24 23 L32 7 L40 23" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" fill="none"/>' + shine(19, 13, 4.5, 1.8, -20, 0.85) + spark(46, 14, 3, "#fff"));

  // ── 禁制之島的寶物、直升機、沙包、水位上升 ──
  E.fi_earth = g('<path d="M8 50 L18 22 L34 9 L50 20 L58 48 L40 58 L22 58 Z" fill="' + L("fie", [[0, "#e8d8ff"], [0.5, "#9a72d6"], [1, "#3f2a7a"]]) + '" stroke="#2a1a55" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M18 22 L30 31 L34 9 Z" fill="#fff" opacity=".38"/><path d="M30 31 L50 20 L58 48 Z" fill="#2a1a55" opacity=".25"/><path d="M30 31 L22 58 L8 50 L18 22 Z" fill="#fff" opacity=".12"/><path d="M30 31 L40 58 M30 31 L58 48" fill="none" stroke="#2a1a55" stroke-width="1" opacity=".45"/>' +
    '<path d="M32 35 L39 47 H25 Z" fill="none" stroke="#ffd84d" stroke-width="2.4" stroke-linejoin="round"/><circle cx="32" cy="43" r="1.8" fill="#ffd84d"/>' + spark(47, 14, 4, "#fff3a8"));
  E.fi_wind = g('<rect x="14" y="51" width="36" height="8" rx="2.5" fill="' + L("fiwp", WHT, "v") + '"/><rect x="21" y="45" width="22" height="7" rx="2" fill="' + L("fiwp2", [[0, "#eafff6"], [1, "#8fd9b8"]], "v") + '"/>' +
    '<path d="M32 45 C17 41 13 26 23 18 C31 12 44 15 43 26 C42 33 31 33 31 26 C31 22 36 22 36 26" fill="none" stroke="' + L("fiws", [[0, "#eafff6"], [0.5, "#3fd99a"], [1, "#0b7d55"]]) + '" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M24 20 C28 16 34 15 38 17" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>' +
    '<path d="M46 9 Q53 7 59 11 M48 17 Q55 16 61 21 M5 29 Q9 23 15 23" fill="none" stroke="#9ff5d0" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>');
  E.fi_fire = g('<ellipse cx="32" cy="57" rx="24" ry="3.5" fill="#3a0f05" opacity=".45"/>' +
    '<path d="M14 25 L22 34 L22 56 H12 L9 36 Z" fill="' + L("fif2", [[0, "#ffd0b0"], [0.5, "#ff4d2a"], [1, "#7a0f05"]]) + '" stroke="#6a1205" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M50 21 L55 35 L52 56 H42 L42 33 Z" fill="' + L("fif3", [[0, "#ffe6a0"], [0.5, "#ff8a1a"], [1, "#8a2a05"]]) + '" stroke="#6a1205" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M32 4 L42 22 L38 56 H26 L22 22 Z" fill="' + L("fif1", [[0, "#ffe0c2"], [0.45, "#ff6a2a"], [1, "#9c1a0a"]]) + '" stroke="#6a1205" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M32 4 L32 56 H26 L22 22 Z" fill="#fff" opacity=".22"/>' +
    '<path d="M32 47 C25 43 26 35 31 29 C31 35 34 35 34 31 C39 36 39 44 32 47 Z" fill="#fff3a8" opacity=".92"/>' + spark(47, 12, 4, "#fff3a8"));
  E.fi_ocean = g('<path d="M12 10 H52 Q52 34 36 38 V48 Q44 50 46 56 H18 Q20 50 28 48 V38 Q12 34 12 10 Z" fill="' + L("fio", [[0, "#e0f2ff"], [0.5, "#3d8bff"], [1, "#0f2a7a"]]) + '" stroke="#0a1f5a" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M14 15 Q20 11 26 15 T38 15 T50 15 Q49 28 36 32 Q30 34 22 31 Q15 26 14 15 Z" fill="' + L("fiow", CYAN, "v") + '" opacity=".9"/>' +
    '<path d="M17 18 Q22 15 27 18 M33 18 Q38 15 43 18" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
    '<rect x="16" y="54" width="32" height="5" rx="2" fill="' + L("fiob", GOLD, "h") + '"/><rect x="10" y="8" width="44" height="4.5" rx="2" fill="' + L("fiot", GOLD, "h") + '"/>' + shine(21, 25, 2.4, 6, 0, 0.5));
  E.heli = g('<rect x="6" y="9" width="52" height="3.6" rx="1.8" fill="' + L("hlr", SILV, "h") + '"/><rect x="25" y="11" width="4" height="9" fill="#6b6f8a"/>' +
    '<path d="M36 28 H56 L59 21 H55 L51 25 H38 Z" fill="' + L("hlt", ORG, "v") + '" stroke="#7a3000" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M8 33 Q8 19 24 19 H34 Q43 19 43 29 V35 Q43 42 35 42 H17 Q8 42 8 33 Z" fill="' + L("hlb", ORG) + '" stroke="#7a3000" stroke-width="1"/>' +
    '<path d="M12 31 Q12 23 22 23 H27 V33 H12 Z" fill="' + L("hlw", CYAN) + '" stroke="#0b5d76" stroke-width="1"/>' + shine(17, 26, 3, 1.6, -20, 0.8) +
    '<path d="M12 50 H44 M17 42 L15 50 M37 42 L39 50" stroke="#3a3d52" stroke-width="2.8" stroke-linecap="round"/><circle cx="57" cy="21" r="4.5" fill="none" stroke="#a9aecb" stroke-width="1.3" opacity=".85"/>');
  E.sandbag = g(["M6 50 Q6 40 20 40 Q34 40 34 50 Q34 58 20 58 Q6 58 6 50 Z", "M30 50 Q30 40 44 40 Q58 40 58 50 Q58 58 44 58 Q30 58 30 50 Z", "M18 33 Q18 23 32 23 Q46 23 46 33 Q46 41 32 41 Q18 41 18 33 Z"].map(function (d, i) { return '<path d="' + d + '" fill="' + L("sb" + i, [[0, "#f5ddb0"], [0.55, "#c99a5a"], [1, "#7a5226"]]) + '" stroke="#5b3a1e" stroke-width="1.2"/>'; }).join("") +
    '<path d="M11 46 Q20 43 29 46 M35 46 Q44 43 53 46 M23 29 Q32 26 41 29" fill="none" stroke="#5b3a1e" stroke-width="1.3" stroke-dasharray="2 2"/>' + shine(14, 47, 4, 1.8, -15, 0.45) + shine(26, 29, 4, 1.8, -15, 0.45));
  E.waterrise = g('<path d="M32 4 L48 22 H38 V36 H26 V22 H16 Z" fill="' + L("wra", RED, "v") + '" stroke="#7a0a1c" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M4 40 Q11 34 18 40 T32 40 T46 40 T60 40 V58 Q32 62 4 58 Z" fill="' + L("wrw", [[0, "#c2fbff"], [0.5, "#1fb6e6"], [1, "#0a4a8a"]], "v") + '"/>' +
    '<path d="M8 46 Q13 42 18 46 M26 48 Q31 44 36 48 M44 46 Q49 42 54 46" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>');
  // 瘟疫危機的研究站
  E.station = g('<path d="M8 28 L32 10 L56 28 V56 H8 Z" fill="' + L("stn", WHT) + '" stroke="#6b6f8a" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M4 30 L32 8 L60 30" fill="none" stroke="' + L("stnr", RED, "h") + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="27" y="25" width="10" height="24" rx="2" fill="#ff3b4e"/><rect x="20" y="32" width="24" height="10" rx="2" fill="#ff3b4e"/>' + shine(15, 36, 2.5, 8, 0, 0.5));
  // 畫畫工具：筆刷、橡皮擦
  E.brush = g('<g transform="rotate(38 32 32)"><rect x="28.5" y="1" width="7" height="31" rx="3.5" fill="' + L("brh", [[0, "#ffd9b0"], [0.5, "#e0904a"], [1, "#8a4a1a"]], "h") + '"/>' +
    '<rect x="27" y="30" width="10" height="9" rx="1.8" fill="' + L("brf", SILV, "h") + '"/><path d="M27.5 33 H36.5" stroke="#7d84a3" stroke-width="1"/>' +
    '<path d="M27 39 H37 Q38.5 51 32 63 Q25.5 51 27 39 Z" fill="' + L("brt", PINK, "v") + '"/><path d="M29.5 41 Q29.5 51 32 58" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>' + shine(30.5, 10, 1.3, 6, 0, 0.55) + "</g>" +
    '<circle cx="20" cy="58" r="4.6" fill="#ff4fbf"/><circle cx="7" cy="49" r="2.8" fill="#3ef2ff"/><circle cx="12" cy="60" r="1.8" fill="#ffd23c"/>');
  E.eraser = g('<g transform="rotate(-32 32 34)"><rect x="7" y="22" width="50" height="22" rx="5" fill="' + L("ers", BLU, "v") + '"/>' +
    '<rect x="7" y="22" width="20" height="22" rx="5" fill="' + L("erp", [[0, "#ffe6f0"], [0.5, "#ff8fb8"], [1, "#c23f70"]], "v") + '"/><rect x="23" y="22" width="4" height="22" fill="#c23f70" opacity=".35"/>' +
    '<path d="M31 27 H52" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>' + shine(14, 27, 4, 1.6, 0, 0.6) + "</g>" +
    '<path d="M4 59 H28" stroke="#c9cde6" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 5"/>');
  // ── 璀璨寶石：寶石籌碼（外圈像籌碼，中間是切面寶石）──
  function gemChip(id, ring, gemFill, gemShape, extra) {
    return g('<circle cx="32" cy="32" r="29" fill="' + Rd(id + "r", ring) + '"/>' +
      '<circle cx="32" cy="32" r="25.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3.2" stroke-dasharray="6.2 7.15"/>' +
      '<circle cx="32" cy="32" r="20" fill="' + rad("e-" + id + "f", ".4", ".35", ".8", [[0, "#ffffff"], [1, "#d6d9ea"]]) + '" stroke="rgba(0,0,0,.25)" stroke-width="1"/>' +
      '<g fill="' + gemFill + '" stroke="rgba(0,0,0,.35)" stroke-width=".9" stroke-linejoin="round">' + gemShape + "</g>" + (extra || "") + shine(23, 20, 5, 2.4, -30, 0.55));
  }
  var CUT_BRILLIANT = '<path d="M21 28 L26 21 H38 L43 28 L32 44 Z"/><path d="M21 28 H43 M26 21 L29 28 L32 21 L35 28 L38 21 M29 28 L32 44 L35 28" fill="none" stroke="#fff" stroke-opacity=".55"/>';
  var CUT_OVAL = '<ellipse cx="32" cy="32" rx="10" ry="12.5"/><path d="M32 19.5 L36 28 L32 44.5 L28 28 Z M22 32 H42" fill="none" stroke="#fff" stroke-opacity=".5"/>';
  var CUT_EMERALD = '<path d="M24 22 H40 L43 25 V39 L40 42 H24 L21 39 V25 Z"/><path d="M27 26 H37 V38 H27 Z M24 22 L27 26 M40 22 L37 26 M40 42 L37 38 M24 42 L27 38" fill="none" stroke="#fff" stroke-opacity=".55"/>';
  var CUT_HEART = '<path d="M32 43 C20 35 19 27 23 23.5 C26.5 20.5 30.5 22 32 25 C33.5 22 37.5 20.5 41 23.5 C45 27 44 35 32 43 Z"/><path d="M32 25 V43 M24 27 L32 32 L40 27" fill="none" stroke="#fff" stroke-opacity=".45"/>';
  var CUT_CABOCHON = '<ellipse cx="32" cy="32.5" rx="11" ry="11.5"/><ellipse cx="28.5" cy="28" rx="4" ry="2.6" transform="rotate(-30 28.5 28)" fill="#fff" stroke="none" opacity=".55"/>';
  E.gw = gemChip("gw", [[0, "#ffffff"], [0.55, "#dfe3f5"], [1, "#8f96b3"]], L("gwg", [[0, "#ffffff"], [0.5, "#d9f4ff"], [1, "#8fc6e6"]]), CUT_BRILLIANT);
  E.gu = gemChip("gu", [[0, "#9cc4ff"], [0.55, "#2f6fe6"], [1, "#0f2a7a"]], L("gug", [[0, "#c2dcff"], [0.5, "#2f6fe6"], [1, "#0b2266"]]), CUT_OVAL);
  E.gg = gemChip("gg", [[0, "#a7ffcf"], [0.55, "#1fb36a"], [1, "#0b5a33"]], L("ggg", [[0, "#c2ffdc"], [0.5, "#1fbf6a"], [1, "#0a5a30"]]), CUT_EMERALD);
  E.gr = gemChip("gr", [[0, "#ffb3c0"], [0.55, "#e0203e"], [1, "#7a0a1c"]], L("grg", [[0, "#ffc2cc"], [0.5, "#ff2a4a"], [1, "#8a0a22"]]), CUT_HEART);
  E.gk = gemChip("gk", [[0, "#8a8fa8"], [0.55, "#3a3d52"], [1, "#0e0f18"]], L("gkg", [[0, "#6a6080"], [0.5, "#2a2438"], [1, "#0a0812"]]), CUT_CABOCHON);
  E.gy = g('<circle cx="32" cy="32" r="29" fill="' + Rd("gyr", GOLD) + '"/><circle cx="32" cy="32" r="25.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3.2" stroke-dasharray="6.2 7.15"/>' +
    '<circle cx="32" cy="32" r="20" fill="' + rad("e-gyf", ".4", ".35", ".8", [[0, "#fff6c2"], [1, "#e0a800"]]) + '" stroke="#a36a00" stroke-width="1"/>' +
    '<path d="M21 38 L23 25 L28 31 L32 22 L36 31 L41 25 L43 38 Z" fill="' + L("gyc", [[0, "#fffbe0"], [1, "#ffc21a"]], "v") + '" stroke="#8a5a00" stroke-width="1.1" stroke-linejoin="round"/><rect x="21" y="38" width="22" height="4" rx="1.5" fill="#c78a00"/>' + shine(23, 20, 5, 2.4, -30, 0.6));
  // ── 花磚物語的磁磚 ──
  function azTile(id, base, motif) { return g('<rect x="5" y="5" width="54" height="54" rx="7" fill="' + L(id, base) + '" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>' + motif + '<rect x="8" y="8" width="48" height="48" rx="5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.4"/>' + shine(17, 13, 7, 2.4, -20, 0.45)); }
  E.az0 = azTile("az0", [[0, "#5b8cff"], [0.5, "#1f4fd6"], [1, "#0b2266"]], '<path d="M32 13 C37 22 42 27 51 32 C42 37 37 42 32 51 C27 42 22 37 13 32 C22 27 27 22 32 13 Z" fill="#e8f0ff"/><circle cx="32" cy="32" r="5" fill="#1f4fd6"/><circle cx="32" cy="32" r="2" fill="#e8f0ff"/>');
  E.az1 = azTile("az1", [[0, "#fff1a0"], [0.5, "#ffc21a"], [1, "#c78a00"]], '<path d="M32 12 L52 32 L32 52 L12 32 Z" fill="none" stroke="#d6391e" stroke-width="3.4"/><path d="M32 22 L42 32 L32 42 L22 32 Z" fill="#d6391e"/><circle cx="32" cy="32" r="3" fill="#fff1a0"/>');
  E.az2 = azTile("az2", [[0, "#ff8a8a"], [0.5, "#e0203e"], [1, "#7a0a1c"]], [0, 60, 120, 180, 240, 300].map(function (a) { return '<ellipse cx="32" cy="20" rx="5" ry="9" fill="#ffd23c" transform="rotate(' + a + ' 32 32)"/>'; }).join("") + '<circle cx="32" cy="32" r="6" fill="#7a0a1c"/><circle cx="32" cy="32" r="3" fill="#ffd23c"/>');
  E.az3 = azTile("az3", [[0, "#5a5d72"], [0.5, "#24263a"], [1, "#0a0b14"]], '<path d="M27 12 H37 V27 H52 V37 H37 V52 H27 V37 H12 V27 H27 Z" fill="none" stroke="#2fd4c4" stroke-width="2.6" stroke-linejoin="round"/><path d="M32 24 L40 32 L32 40 L24 32 Z" fill="#2fd4c4"/>');
  E.az4 = azTile("az4", [[0, "#ffffff"], [0.5, "#bff3ff"], [1, "#5ec7e6"]], '<g stroke="#1f6fb8" stroke-width="2.6" stroke-linecap="round">' + [0, 60, 120].map(function (a) { return '<path d="M32 15 V49 M32 20 L28 16 M32 20 L36 16 M32 44 L28 48 M32 44 L36 48" transform="rotate(' + a + ' 32 32)"/>'; }).join("") + '</g><circle cx="32" cy="32" r="3.2" fill="#1f6fb8"/>');
  E.az1st = g('<rect x="5" y="5" width="54" height="54" rx="7" fill="' + L("az1st", WHT) + '" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/><text x="32" y="44" font-family="Arial Black,Arial" font-weight="900" font-size="34" fill="#e0203e" text-anchor="middle">1</text>' + shine(17, 13, 7, 2.4, -20, 0.5));
  // 音樂賓果的道具牌：換歌卡（兩張牌加上循環箭頭）
  E.swapcard = g('<g transform="rotate(-12 22 34)"><rect x="6" y="14" width="26" height="36" rx="5" fill="' + L("swc1", PURP) + '"/><rect x="9" y="17" width="20" height="30" rx="3" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/>' + '<path d="M15 38 V26 L23 24 V35" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="13.5" cy="38" r="2.6" fill="#fff"/><circle cx="21.5" cy="35.5" r="2.6" fill="#fff"/></g>' +
    '<g transform="rotate(12 42 34)"><rect x="32" y="14" width="26" height="36" rx="5" fill="' + L("swc2", PINK) + '"/><rect x="35" y="17" width="20" height="30" rx="3" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/>' + spark(45, 32, 7, "#fff3a8") + '</g>' +
    '<path d="M18 9 Q32 0 46 9" fill="none" stroke="' + L("swa", CYAN, "h") + '" stroke-width="4" stroke-linecap="round"/><path d="M42 3 L48 10 L40 12 Z" fill="#3ef2ff"/>' +
    '<path d="M46 57 Q32 64 18 57" fill="none" stroke="' + L("swa2", CYAN, "h") + '" stroke-width="4" stroke-linecap="round"/><path d="M22 63 L16 56 L24 54 Z" fill="#3ef2ff"/>' + shine(12, 22, 2, 5, -12, 0.55));
  // ── 13道線索：30 張牌的圖（人物、地點、兇器）──
  function bust(id, shirt, head, extra, face) {
    return '<path d="M8 64 Q8 44 32 44 Q56 44 56 64 Z" fill="' + L(id + "b", shirt) + '"/>' + '<rect x="27" y="36" width="10" height="9" rx="3" fill="' + L(id + "n", SKIN, "h") + '"/>' +
      '<circle cx="32" cy="27" r="12.5" fill="' + Rd(id + "f", SKIN) + '"/>' + (head || "") +
      (face || '<circle cx="27.5" cy="28" r="1.7" fill="#1b1530"/><circle cx="36.5" cy="28" r="1.7" fill="#1b1530"/><path d="M28.5 33 Q32 35.5 35.5 33" fill="none" stroke="#a0124a" stroke-width="1.7" stroke-linecap="round"/>') +
      '<ellipse cx="25" cy="31.5" rx="2.2" ry="1.3" fill="#ff8fa3" opacity=".55"/><ellipse cx="39" cy="31.5" rx="2.2" ry="1.3" fill="#ff8fa3" opacity=".55"/>' + (extra || "");
  }
  var HAIR = "#5b3a1e", HAIRD = "#2a1a10";
  E.c13p0 = g(bust("cp0", [[0, "#ffd0d0"], [1, "#c23a3a"]], '<path d="M20 24 Q20 14 32 14 Q44 14 44 24 Q40 18 32 18 Q24 18 20 24 Z" fill="' + HAIRD + '"/>',
    '<path d="M20 46 H44 L42 64 H22 Z" fill="' + L("cp0a", WHT, "v") + '"/><circle cx="36" cy="54" r="2.4" fill="#d61f3c"/><circle cx="31" cy="58" r="1.4" fill="#d61f3c"/>' +
    '<g transform="rotate(-25 52 42)"><rect x="44" y="30" width="15" height="12" rx="2" fill="' + L("cp0k", SILV, "h") + '"/><rect x="49" y="42" width="5" height="12" rx="2" fill="' + L("cp0h", BRN) + '"/></g>'));
  E.c13p1 = g('<path d="M14 40 Q10 22 20 14 Q32 6 44 14 Q54 22 50 40 Q52 50 46 54 H18 Q12 50 14 40 Z" fill="' + L("cp1hb", BRN) + '"/>' + bust("cp1", PURP, '<path d="M19 27 Q18 14 32 13 Q46 14 45 27 Q42 19 32 19 Q22 19 19 27 Z" fill="' + HAIR + '"/>' +
    '<path d="M22 16 L24 8 L28 13 L32 5 L36 13 L40 8 L42 16 Z" fill="' + L("cp1t", GOLD) + '"/>' + ball(32, 12, 2.6, Rd("cp1g", RED)), '<path d="M22 47 Q32 54 42 47" fill="none" stroke="#fff3a8" stroke-width="2.4"/>' + ball(32, 52, 2.6, Rd("cp1n", CYAN))));
  E.c13p2 = g(bust("cp2", [[0, "#9fb8ff"], [1, "#1f3a8a"]], '<path d="M19 22 Q32 6 45 22 Z" fill="' + L("cp2h", WHT) + '"/><rect x="17" y="20" width="30" height="5" rx="2.5" fill="#1b1530"/>' + '<path d="M29 12 L32 16 L35 12" fill="none" stroke="' + L("cp2a", GOLD) + '" stroke-width="2.2"/><circle cx="32" cy="12" r="2.2" fill="' + L("cp2c", GOLD) + '"/>',
    '<path d="M27 46 L32 54 L37 46" fill="#fff"/><circle cx="24" cy="54" r="1.8" fill="#ffd84d"/><circle cx="40" cy="54" r="1.8" fill="#ffd84d"/>', '<circle cx="27.5" cy="29" r="1.7" fill="#1b1530"/><circle cx="36.5" cy="29" r="1.7" fill="#1b1530"/><path d="M25 35 Q32 31 39 35 Q32 37 25 35 Z" fill="#e6e8f5"/>'));
  E.c13p3 = g('<circle cx="17" cy="30" r="5" fill="' + HAIRD + '"/><circle cx="47" cy="30" r="5" fill="' + HAIRD + '"/>' + bust("cp3", DRK, '<path d="M19 28 Q18 14 32 14 Q46 14 45 28 Q42 20 32 20 Q22 20 19 28 Z" fill="' + HAIRD + '"/>' +
    '<path d="M20 18 Q32 10 44 18 L42 21 Q32 15 22 21 Z" fill="#fff"/><path d="M22 19 Q24 15 26 18 Q28 14 30 17 Q32 13 34 17 Q36 14 38 18 Q40 15 42 19" fill="none" stroke="#ffb3d9" stroke-width="1.4"/>',
    '<path d="M24 46 L32 52 L40 46 L38 44 L32 48 L26 44 Z" fill="#fff"/><path d="M26 56 H38 L37 64 H27 Z" fill="#fff" opacity=".9"/>'));
  E.c13p4 = g(bust("cp4", [[0, "#8fb8ff"], [1, "#163f9e"]], '<path d="M18 22 Q18 10 32 10 Q46 10 46 22 Z" fill="' + L("cp4h", [[0, "#4a5fa8"], [1, "#16224d"]]) + '"/><rect x="16" y="20" width="32" height="5" rx="2.5" fill="#0f1530"/>' + '<path d="M28 13 L32 11 L36 13 L35 18 L32 20 L29 18 Z" fill="' + L("cp4b", GOLD) + '"/>',
    '<path d="M23 52 L27 50 L29 54 L25 57 Z" fill="' + L("cp4s", GOLD) + '"/><path d="M32 46 V64" stroke="#0f1530" stroke-width="1.5" opacity=".5"/>'));
  E.c13p5 = g('<path d="M14 44 Q10 24 20 14 Q32 6 44 14 Q54 24 50 44 Z" fill="' + L("cp5hb", [[0, "#ffd36b"], [1, "#d98a00"]]) + '"/>' + bust("cp5", PINK, '<path d="M19 28 Q18 14 32 13 Q46 14 45 28 Q40 18 30 19 Q22 21 19 28 Z" fill="' + L("cp5h", [[0, "#ffe08a"], [1, "#e0a000"]]) + '"/>',
    spark(14, 50, 3, "#fff3a8") + spark(50, 52, 2.5, "#fff3a8") + '<path d="M44 38 L40 46" stroke="#6b6f8a" stroke-width="3" stroke-linecap="round"/>' + ball(45, 36, 4, Rd("cp5m", WHT)), '<circle cx="27.5" cy="28" r="1.7" fill="#1b1530"/><circle cx="36.5" cy="28" r="1.7" fill="#1b1530"/><ellipse cx="32" cy="34" rx="2.6" ry="2" fill="#a0124a"/>'));
  E.c13p6 = g(bust("cp6", GRN, '<ellipse cx="32" cy="18" rx="22" ry="5" fill="' + L("cp6b", GOLD) + '"/><path d="M21 17 Q22 6 32 6 Q42 6 43 17 Z" fill="' + L("cp6h", GOLD) + '"/><rect x="21" y="13" width="22" height="3" fill="#2fbf71"/>',
    '<rect x="22" y="48" width="5" height="16" fill="' + L("cp6s", BLU, "h") + '"/><rect x="37" y="48" width="5" height="16" fill="' + L("cp6s2", BLU, "h") + '"/><path d="M48 46 Q56 40 54 32 Q48 38 48 46 Z" fill="#38d97a"/>'));
  E.c13p7 = g(bust("cp7", WHT, '<path d="M19 27 Q18 14 32 14 Q46 14 45 27 Q42 20 32 20 Q22 20 19 27 Z" fill="' + HAIR + '"/><path d="M22 18 L24 8 H40 L42 18 Q32 14 22 18 Z" fill="' + L("cp7c", WHT) + '"/>' +
    '<path d="M30 9.5 H34 V11.5 H36 V14 H34 V16 H30 V14 H28 V11.5 H30 Z" fill="#ff3b4e"/>', '<path d="M30 50 H34 V53 H37 V57 H34 V60 H30 V57 H27 V53 H30 Z" fill="#ff3b4e"/>'));
  E.c13p8 = g(bust("cp8", WHT, '<path d="M20 24 Q20 13 32 13 Q44 13 44 24 Q40 18 32 18 Q24 18 20 24 Z" fill="#8a8a99"/><path d="M20 19 Q32 13 44 19" fill="none" stroke="#2d2f44" stroke-width="2"/>' + ball(32, 17, 4.2, Rd("cp8m", SILV)),
    '<path d="M24 46 Q22 56 30 58 Q36 58 36 52" fill="none" stroke="#2d2f44" stroke-width="2.4"/>' + ball(36, 51, 2.8, Rd("cp8s", SILV)) + '<path d="M27 46 V64 M37 46 V64" stroke="#c9cde0" stroke-width="1.6"/>'));
  E.c13p9 = g(bust("cp9", [[0, "#c9a27a"], [1, "#5b3a1e"]], '<path d="M19 27 Q18 15 32 15 Q46 15 45 27 Q40 20 32 20 Q24 20 19 27 Z" fill="#7a7f96"/>' + ball(32, 10, 6, Rd("cp9b", [[0, "#b9bdd0"], [1, "#5d6278"]])),
    '<circle cx="27.5" cy="28" r="4" fill="none" stroke="#c78a00" stroke-width="1.4"/><circle cx="36.5" cy="28" r="4" fill="none" stroke="#c78a00" stroke-width="1.4"/>' + '<circle cx="40" cy="55" r="5" fill="none" stroke="' + L("cp9k", GOLD) + '" stroke-width="2"/><path d="M43 58 L48 63 M45 60 L47 58" stroke="' + L("cp9k2", GOLD) + '" stroke-width="2"/>'));

  // 地點
  E.c13l0 = g('<rect x="6" y="52" width="52" height="8" rx="4" fill="' + L("cl0g", GRN, "v") + '"/><rect x="18" y="30" width="7" height="24" rx="2" fill="' + L("cl0t", BRN, "h") + '"/>' + ball(21, 22, 15, Rd("cl0c", GRN)) + ball(12, 30, 8, Rd("cl0c2", GRN)) +
    '<rect x="32" y="40" width="26" height="4" rx="2" fill="' + L("cl0b", BRN) + '"/><rect x="32" y="46" width="26" height="3" rx="1.5" fill="' + L("cl0b2", BRN) + '"/><path d="M35 49 V55 M55 49 V55" stroke="#3a2010" stroke-width="2.4"/>');
  E.c13l1 = g('<rect x="6" y="54" width="52" height="5" rx="2" fill="' + L("cl1s", BRN, "v") + '"/>' + [[8, 18, 9, RED], [18, 12, 8, BLU], [27, 22, 9, GRN], [37, 14, 8, YEL], [46, 20, 10, PURP]].map(function (b, i) {
      return '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + (54 - b[1]) + '" rx="2" fill="' + L("cl1b" + i, b[3], "h") + '"/><rect x="' + b[0] + '" y="' + (b[1] + 6) + '" width="' + b[2] + '" height="2.4" fill="#fff" opacity=".6"/>';
    }).join(""));
  E.c13l2 = g('<path d="M4 50 Q12 44 20 50 T36 50 T52 50 T68 50 V62 H4 Z" fill="' + L("cl2w", BLU, "v") + '"/>' + '<circle cx="32" cy="12" r="5" fill="none" stroke="' + L("cl2a", GOLD) + '" stroke-width="3.5"/><path d="M32 17 V48 M22 24 H42" stroke="' + L("cl2b", GOLD) + '" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M14 36 Q16 50 32 50 Q48 50 50 36" fill="none" stroke="' + L("cl2c", GOLD) + '" stroke-width="5" stroke-linecap="round"/><path d="M10 38 L14 32 L18 38 Z M46 38 L50 32 L54 38 Z" fill="#e0a000"/>');
  E.c13l3 = g('<path d="M6 60 V30 Q6 8 32 8 Q58 8 58 30 V60 Z" fill="' + L("cl3a", DRK) + '"/><path d="M12 60 V32 Q12 14 32 14 Q52 14 52 32 V60 Z" fill="#120b1f"/>' +
    '<ellipse cx="32" cy="44" rx="15" ry="13" fill="' + L("cl3b", BRN, "h") + '"/><path d="M18 38 H46 M18 50 H46" stroke="' + L("cl3h", SILV, "h") + '" stroke-width="2.6"/><ellipse cx="32" cy="44" rx="4" ry="4" fill="#3a2010"/>' + spark(48, 20, 2.5, "#fff3a8"));
  E.c13l4 = g('<rect x="10" y="30" width="44" height="28" rx="3" fill="' + L("cl4c", BRN, "v") + '"/>' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<path d="M' + (6 + i * 9) + ' 18 H' + (15 + i * 9) + ' V28 Q' + (10.5 + i * 9) + ' 33 ' + (6 + i * 9) + ' 28 Z" fill="' + (i % 2 ? "#fff" : L("cl4a" + i, RED, "v")) + '"/>'; }).join("") +
    '<rect x="6" y="14" width="54" height="5" rx="2" fill="' + L("cl4r", RED, "h") + '"/>' + ball(20, 42, 5, Rd("cl4f", ORG)) + ball(31, 43, 5, Rd("cl4f2", RED)) + ball(42, 42, 5, Rd("cl4f3", GRN)) + ball(26, 36, 4, Rd("cl4f4", YEL)));
  E.c13l5 = g('<rect x="6" y="8" width="52" height="48" rx="3" fill="#1b1530"/>' + ball(32, 40, 10, Rd("cl5s", [[0, "#fff8d0"], [1, "rgba(255,216,77,0)"]])) +
    '<path d="M6 8 H28 Q24 30 30 56 H6 Z" fill="' + L("cl5l", RED, "h") + '"/><path d="M58 8 H36 Q40 30 34 56 H58 Z" fill="' + L("cl5r", RED, "h") + '"/>' + '<path d="M4 6 H60 V16 Q46 12 32 16 Q18 12 4 16 Z" fill="' + L("cl5v", GOLD, "v") + '"/><rect x="4" y="54" width="56" height="6" rx="2" fill="' + L("cl5f", BRN) + '"/>');
  E.c13l6 = g('<rect x="4" y="52" width="56" height="8" rx="4" fill="' + L("cl6g", GRN, "v") + '"/><path d="M16 54 V22 Q16 8 32 8 Q48 8 48 22 V54 Z" fill="' + L("cl6s", [[0, "#e6e8f5"], [0.6, "#a9aecb"], [1, "#6b6f8a"]]) + '"/>' +
    '<path d="M32 18 V40 M24 26 H40" stroke="#5d6278" stroke-width="4" stroke-linecap="round"/><path d="M10 54 Q12 46 14 54 M50 54 Q52 46 54 54" fill="none" stroke="#2fbf71" stroke-width="2.4"/>' + shine(22, 18, 2.5, 6, 0, 0.5));
  E.c13l7 = g('<path d="M46 24 H52 Q58 24 58 32 V40 Q58 48 50 48 H46" fill="none" stroke="' + L("cl7h", GOLD, "h") + '" stroke-width="5"/><rect x="12" y="18" width="36" height="40" rx="5" fill="' + L("cl7m", GOLD, "h") + '"/>' +
    '<path d="M20 26 V50 M30 26 V50 M40 26 V50" stroke="#fff" stroke-width="2.4" opacity=".45"/><path d="M10 20 Q10 8 22 10 Q26 4 34 8 Q44 4 48 12 Q54 14 50 22 Z" fill="' + L("cl7f", WHT) + '"/>' + shine(16, 32, 2.5, 8, 0, 0.6));
  E.c13l8 = g('<rect x="8" y="10" width="48" height="40" rx="10" fill="' + L("cl8b", RED) + '"/><rect x="14" y="16" width="36" height="16" rx="4" fill="' + L("cl8w", CYAN) + '"/><path d="M14 24 H50" stroke="#fff" stroke-width="1.4" opacity=".6"/>' +
    ball(20, 40, 4, Rd("cl8l", YEL)) + ball(44, 40, 4, Rd("cl8l2", YEL)) + '<rect x="12" y="50" width="40" height="5" rx="2" fill="#2d2f44"/><path d="M6 60 H58" stroke="' + L("cl8t", SILV, "h") + '" stroke-width="4" stroke-linecap="round"/><path d="M14 55 L10 60 M50 55 L54 60" stroke="#2d2f44" stroke-width="3"/>');
  E.c13l9 = g('<path d="M4 24 L32 6 L60 24 Z" fill="' + L("cl9p", WHT) + '"/><rect x="6" y="24" width="52" height="5" fill="' + L("cl9e", SILV, "h") + '"/>' + [10, 21, 32, 43, 54].map(function (x, i) { return '<rect x="' + (x - 3) + '" y="29" width="6" height="24" fill="' + L("cl9c" + i, WHT, "h") + '"/>'; }).join("") +
    '<rect x="4" y="53" width="56" height="5" fill="' + L("cl9s", SILV, "h") + '"/><rect x="2" y="58" width="60" height="4" rx="1" fill="' + L("cl9s2", SILV, "h") + '"/>' + ball(32, 17, 3.5, Rd("cl9g", GOLD)));

  // 兇器
  E.c13w0 = g('<g transform="rotate(35 32 32)">' + '<path d="M32 2 L38 14 V40 H26 V14 Z" fill="' + L("cw0b", SILV, "h") + '"/><path d="M32 4 V38" stroke="#fff" stroke-width="1.4" opacity=".7"/><rect x="16" y="38" width="32" height="6" rx="3" fill="' + L("cw0g", GOLD, "h") + '"/><rect x="28" y="44" width="8" height="14" rx="3" fill="' + L("cw0h", BRN) + '"/>' + ball(32, 59, 3, Rd("cw0p", RED)) + "</g>");
  E.c13w1 = E.gun;
  E.c13w2 = g('<g transform="rotate(-30 32 34)"><rect x="29" y="8" width="7" height="54" rx="3.5" fill="' + L("cw2h", BRN, "h") + '"/><path d="M34 10 H52 Q58 18 52 30 H34 Z" fill="' + L("cw2a", SILV) + '"/><path d="M50 12 Q55 20 50 28" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/><rect x="28" y="10" width="9" height="20" rx="2" fill="' + L("cw2c", DRK, "h") + '"/></g>');
  E.c13w3 = g('<g transform="rotate(-32 32 32)"><rect x="0" y="26" width="40" height="6" rx="2" fill="' + L("cw3b", SILV, "v") + '"/><rect x="12" y="19" width="18" height="6" rx="3" fill="' + L("cw3o", DRK, "v") + '"/><path d="M16 25 V27 M26 25 V27" stroke="#2d2f44" stroke-width="2"/>' +
    '<path d="M34 24 H50 L63 32 V44 H55 L46 35 H34 Z" fill="' + L("cw3s", BRN, "v") + '"/><path d="M36 35 Q36 43 42 43" fill="none" stroke="#2d2f44" stroke-width="2.4"/>' + shine(18, 28, 12, 1.3, 0, 0.7) + "</g>");
  E.c13w4 = g('<path d="M32 4 Q38 12 34 18 Q32 20 30 18 Q26 12 32 4 Z" fill="' + L("cw4f", [[0, "#fff6b0"], [0.5, "#ffb020"], [1, "#ff5a1f"]], "v") + '"/><rect x="27" y="18" width="10" height="20" rx="2" fill="' + L("cw4c", WHT, "h") + '"/>' +
    '<path d="M18 38 H46 L42 44 H22 Z" fill="' + L("cw4d", GOLD, "h") + '"/><rect x="29" y="44" width="6" height="10" fill="' + L("cw4s", GOLD, "h") + '"/><path d="M16 60 Q16 52 32 52 Q48 52 48 60 Z" fill="' + L("cw4b", GOLD, "v") + '"/>' + shine(29, 26, 1.4, 5, 0, 0.6));
  E.c13w5 = g('<path d="M18 4 Q50 32 18 60" fill="none" stroke="' + L("cw5b", BRN, "v") + '" stroke-width="6.5" stroke-linecap="round"/><path d="M18 4 V60" stroke="#e6e8f5" stroke-width="1.6"/>' +
    '<path d="M8 32 H50" stroke="' + L("cw5a", GOLD, "h") + '" stroke-width="3.6"/><path d="M47 24 L62 32 L47 40 Z" fill="' + L("cw5h", SILV) + '"/><path d="M4 25 L11 32 L4 39 M10 25 L17 32 L10 39" fill="none" stroke="#ff3b4e" stroke-width="3" stroke-linejoin="round"/>');
  E.c13w6 = g('<ellipse cx="32" cy="36" rx="24" ry="20" fill="none" stroke="' + L("cw6a", ORG, "h") + '" stroke-width="6"/><ellipse cx="32" cy="36" rx="16" ry="13" fill="none" stroke="' + L("cw6b", BRN, "h") + '" stroke-width="5.5"/><ellipse cx="32" cy="36" rx="8" ry="6" fill="none" stroke="' + L("cw6c", ORG, "h") + '" stroke-width="5"/>' +
    '<path d="M50 22 Q58 10 52 4" fill="none" stroke="' + L("cw6d", ORG, "v") + '" stroke-width="5" stroke-linecap="round"/><path d="M14 30 Q20 24 26 30 M38 44 Q44 50 50 44" fill="none" stroke="#fff" stroke-width="1.4" opacity=".55"/>');
  E.c13w7 = g('<g transform="rotate(40 32 32)"><path d="M32 2 L35 16 H29 Z" fill="' + L("cw7t", SILV, "h") + '"/><rect x="28" y="16" width="8" height="26" rx="4" fill="' + L("cw7b", [[0, "#c2ffd6"], [0.5, "#2fd47a"], [1, "#0b7d45"]], "h") + '"/>' +
    '<path d="M28 40 L18 58 L32 50 L46 58 L36 40 Z" fill="' + L("cw7f", PURP) + '"/></g>' + '<path d="M18 22 Q16 28 18 30 Q20 28 18 22 Z" fill="#7dff9e"/><circle cx="14" cy="36" r="2.4" fill="#7dff9e"/>');
  E.c13w8 = g('<g transform="rotate(45 32 32)"><path d="M32 0 L37 8 V40 H27 V8 Z" fill="' + L("cw8b", SILV, "h") + '"/><path d="M32 2 V39" stroke="#fff" stroke-width="1.4" opacity=".8"/><rect x="14" y="40" width="36" height="6" rx="3" fill="' + L("cw8g", GOLD, "h") + '"/>' +
    '<rect x="28.5" y="46" width="7" height="12" rx="2" fill="' + L("cw8h", PURP, "h") + '"/>' + ball(32, 61, 3.4, Rd("cw8p", GOLD)) + "</g>");
  E.c13w9 = g('<rect x="28" y="10" width="8" height="48" rx="3" fill="' + L("cw9s", BRN, "h") + '"/><path d="M6 24 Q32 8 58 24" fill="none" stroke="' + L("cw9b", DRK, "h") + '" stroke-width="5" stroke-linecap="round"/><path d="M8 24 L32 34 L56 24" fill="none" stroke="#e6e8f5" stroke-width="1.4"/>' +
    '<path d="M32 2 L36 10 H28 Z" fill="' + L("cw9t", SILV) + '"/><path d="M32 10 V36" stroke="' + L("cw9a", SILV, "v") + '" stroke-width="2.4"/><rect x="26" y="40" width="12" height="5" rx="2" fill="#2d2f44"/>');
  Object.keys(E).forEach(function (k) { I["e-" + k] = E[k]; });

  // ── 分類（分頁上的小圖示）──
  I["cat-sing"] = (function () {
    var head = rad("cs-h", ".35", ".3", ".8", [[0, "#ffffff"], [0.45, "#c9cfe6"], [1, "#5d6488"]]), hand = lin("cs-hd", "h", [[0, "#a5106d"], [0.45, "#ff5cc8"], [1, "#8a0d5c"]]);
    return '<g ' + SH + '><path d="M24 34 H40 L36 59 Q32 62 28 59 Z" fill="' + hand + '"/><rect x="22" y="29" width="20" height="7" rx="2.5" fill="' + lin("cs-g", "h", GOLD) + '"/>' +
      '<circle cx="32" cy="18" r="13.5" fill="' + head + '"/>' + shine(26.5, 11.5, 5.4, 3.4, -30, 0.85) + "</g>";
  })();
  I["cat-listen"] = (function () {
    var c = lin("cl-c", "d", CYAN);
    return '<g ' + SH + '><rect x="20" y="14" width="5" height="34" rx="2.5" fill="' + c + '"/><rect x="46" y="8" width="5" height="34" rx="2.5" fill="' + c + '"/>' +
      '<path d="M20 14 L51 6 V15 L20 23 Z" fill="' + c + '"/>' +
      '<ellipse cx="15" cy="49" rx="9" ry="7" transform="rotate(-22 15 49)" fill="' + c + '"/><ellipse cx="41" cy="43" rx="9" ry="7" transform="rotate(-22 41 43)" fill="' + c + '"/>' +
      shine(12, 46, 3.4, 2, -22, 0.7) + shine(38, 40, 3.4, 2, -22, 0.7) + "</g>";
  })();
  I["cat-draw"] = (function () {
    var body = lin("cd-b", "h", [[0, "#ffb300"], [0.5, "#ffe066"], [1, "#e08a00"]]);
    return '<g ' + SH + ' transform="rotate(45 32 32)"><rect x="25" y="6" width="14" height="36" fill="' + body + '"/><rect x="25" y="2" width="14" height="6" rx="3" fill="#ff8ab8"/><rect x="25" y="7" width="14" height="3.5" fill="#c9cfe6"/>' +
      '<path d="M25 42 h14 l-7 16z" fill="#f6d7a6"/><path d="M29.6 52.5 h4.8 l-2.4 5.5z" fill="#3b2a6b"/><rect x="27" y="11" width="3" height="30" fill="#fff" opacity=".45"/></g>';
  })();
  I["cat-talk"] = (function () {
    var a = lin("ct-a", "d", PURP), b = lin("ct-b", "d", PINK);
    return '<g ' + SH + '><path d="M10 8 H38 A7 7 0 0 1 45 15 V29 A7 7 0 0 1 38 36 H20 L11 44 L13 36 H10 A7 7 0 0 1 3 29 V15 A7 7 0 0 1 10 8 Z" fill="' + a + '"/>' +
      '<path d="M30 24 H54 A7 7 0 0 1 61 31 V43 A7 7 0 0 1 54 50 H51 L53 58 L44 50 H30 A7 7 0 0 1 23 43 V31 A7 7 0 0 1 30 24 Z" fill="' + b + '"/>' +
      '<circle cx="34" cy="37" r="2.4" fill="#fff"/><circle cx="42" cy="37" r="2.4" fill="#fff"/><circle cx="50" cy="37" r="2.4" fill="#fff"/>' +
      '<path d="M9 11.5 H34" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/></g>';
  })();
  I["cat-cards"] = (function () {
    var g = lin("cc-g", "d", [[0, "#a8ffd6"], [1, "#11b874"]]), c = lin("cc-c", "d", CYAN), p = lin("cc-p", "d", PINK);
    return '<g ' + SH + '>' + card(20, 9, 24, 36, p, -20, "") + card(20, 9, 24, 36, c, 0, "") + card(20, 9, 24, 36, g, 20,
      '<path d="M32 21 C28 25 25 27 25 30.5 C25 33 27 34.5 29 34.5 C30.4 34.5 31.4 33.6 32 32.6 C32.6 33.6 33.6 34.5 35 34.5 C37 34.5 39 33 39 30.5 C39 27 36 25 32 21 Z" fill="#fff"/>') + "</g>";
  })();

  var sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>' +
    '<filter id="ic-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2.4" stdDeviation="1.6" flood-color="#000" flood-opacity=".5"/></filter>' +
    defs.join("") + "</defs>" +
    Object.keys(I).map(function (k) { return '<symbol id="ic-' + k + '" viewBox="0 0 64 64" overflow="visible">' + I[k] + "</symbol>"; }).join("") + "</svg>";

  function icon(name, cls) {
    var k = name === "kwchain" ? "keyword" : name;
    if (!I[k]) return "";
    return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-' + k + '"/></svg>';
  }
  if (typeof window !== "undefined") {
    window.MK_ICON = icon;
    window.MK_ICON_SPRITE = sprite;
    var put = function () { if (!document.getElementById("mk-icon-sprite")) { var d = document.createElement("div"); d.id = "mk-icon-sprite"; d.innerHTML = sprite; document.body.insertBefore(d, document.body.firstChild); } };
    if (document.body) put(); else document.addEventListener("DOMContentLoaded", put);
  }
  if (typeof module !== "undefined") module.exports = { icon: icon, sprite: sprite, names: Object.keys(I) };
})();
