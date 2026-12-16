// 13道線索：共用元件（牌框、牌背、線索牌、記號、圖示、按鈕）。圖案都是向量，文字一律是網頁文字
(function () {
  var K = window.MK_CLUES, BASE = "clues/art/", VER = "@@CLUES_V@@";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function r1(v) { return Math.round(v * 10) / 10; }
  // ── 牌框輪廓：人物圓拱、地點階梯、兇器八角；N 是牌背和橫牌用的缺角框 ──
  var SIZE = { L: [144, 200, 8], M: [96, 104, 5], S: [112, 66, 5] };
  function shape(t, w, h, n) {
    var p = [], i, a;
    if (t === "W") { var c = n * 2.5; return [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]]; }
    if (t === "P") { var ay = w * (h > w * 1.2 ? 0.47 : 0.42); for (i = 0; i <= 24; i++) { a = Math.PI * (1 - i / 24); p.push([w / 2 + w / 2 * Math.cos(a), ay - ay * Math.sin(a)]); } }
    else { var m = t === "L" ? n * 1.5 : n; p = t === "L" ? [[0, 2 * m], [m, 2 * m], [m, m], [2 * m, m], [2 * m, 0], [w - 2 * m, 0], [w - 2 * m, m], [w - m, m], [w - m, 2 * m], [w, 2 * m]] : [[0, 2 * m], [m, 2 * m], [m, m], [2 * m, m], [2 * m, 0], [w - 2 * m, 0], [w - 2 * m, m], [w - m, m], [w - m, 2 * m], [w, 2 * m]]; }
    return p.concat([[w, h - 2 * n], [w - n, h - 2 * n], [w - n, h - n], [w - 2 * n, h - n], [w - 2 * n, h], [2 * n, h], [2 * n, h - n], [n, h - n], [n, h - 2 * n], [0, h - 2 * n]]);
  }
  function inset(p, w, h, d) { return p.map(function (q) { return [q[0] + (q[0] < w / 2 ? d : -d) * Math.min(1, Math.abs(q[0] - w / 2) / (w / 2) * 1.6), q[1] + (q[1] < h / 2 ? d : -d)]; }); }
  function dOf(p) { return "M" + p.map(function (q) { return r1(q[0]) + " " + r1(q[1]); }).join("L") + "Z"; }
  function fan(x, y, r) {
    var s = '<path fill="#082D38" d="M' + (x - r - 2) + " " + y + "A" + (r + 2) + " " + (r + 2) + " 0 0 1 " + (x + r + 2) + " " + y + 'Z"/>', i, a;
    for (i = 0; i < 5; i++) { a = Math.PI * (i + 0.5) / 5; s += '<path fill="#EAB854" d="M' + x + " " + y + "L" + r1(x + r * Math.cos(a - 0.26)) + " " + r1(y - r * Math.sin(a - 0.26)) + "A" + r * 0.3 + " " + r * 0.3 + " 0 0 0 " + r1(x + r * Math.cos(a + 0.26)) + " " + r1(y - r * Math.sin(a + 0.26)) + 'Z"/>'; }
    return s;
  }
  function frame(t, sz) {
    var s = SIZE[sz], w = s[0], h = s[1], big = sz === "L", p = inset(shape(t, w, h, s[2]), w, h, big ? 2.6 : 1.7), d = dOf(p), v = ' vector-effect="non-scaling-stroke"';
    return '<symbol id="clf-' + t + sz + '" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none"><g fill="none" stroke-linejoin="miter"><path stroke="#082D38" stroke-width="' + (big ? 6 : 3.6) + '"' + v + ' d="' + d + '"/><path stroke="#EAB854" stroke-width="' + (big ? 3.4 : 1.9) + '"' + v + ' d="' + d + '"/>' + (big ? '<path stroke="#FFE9B0" stroke-width="1"' + v + ' d="' + d + '"/>' : "") + "</g>" + (big ? fan(w / 2, h - 1.6, 11) : "") + "</symbol>";
  }
  function rays(id, x, y, n, w) { var s = '<symbol id="' + id + '" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="' + w + '">', i, a, q; for (i = 0; i < n; i++) { a = Math.PI * 2 * (i + 0.5) / n; q = i % 2 ? 26 : 34; s += '<path d="M' + r1(x + q * Math.cos(a)) + " " + r1(y + q * Math.sin(a)) + "L" + r1(x + 100 * Math.cos(a)) + " " + r1(y + 100 * Math.sin(a)) + '"/>'; } return s + "</g></symbol>"; }
  var MARK = {
    x: '<path d="M5 5 19 19M19 5 5 19" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    q: '<path d="M7.6 8.4C7.6 5.6 9.6 4 12.2 4s4.6 1.6 4.6 4.1c0 3.4-4.4 3.6-4.4 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12.3" cy="19.8" r="2" fill="currentColor"/>',
    s: '<path d="M12 2.2 14.9 8.7 22 9.5 16.7 14.2 18.2 21.2 12 17.6 5.8 21.2 7.3 14.2 2 9.5 9.1 8.7Z" fill="currentColor"/>',
    ok: '<path d="M4.5 12.5 10 18 19.5 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    warn: '<path d="M12 3.2 22 20.6H2Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 9v5.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.4" fill="currentColor"/>',
    mag: '<circle cx="13.6" cy="9.6" r="7.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.2 14.6 6.6 16.2" stroke="currentColor" stroke-width="1.8"/><path d="M6.9 14.9 9 17 3.9 22 1.9 20Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 7.6C10.8 6 12.3 5.2 14 5.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    vol: '<path d="M3 9.4h4L12.4 5v14L7 14.6H3Z" fill="currentColor"/><path d="M15.4 9c1.4 1.8 1.4 4.2 0 6M18 6.6c2.8 3.2 2.8 7.6 0 10.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    tri: '<path d="M8 5.4 18.4 12 8 18.6Z" fill="currentColor"/>', down: '<path d="M5.4 8.4h13.2L12 17.4Z" fill="currentColor"/>', close: '<path d="M6 6 18 18M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  };
  function sprite() {
    var s = '<svg id="cl-sprite" width="0" height="0" style="position:absolute" aria-hidden="true">';
    ["L", "M"].forEach(function (z) { ["P", "L", "W", "N"].forEach(function (t) { s += frame(t, z); }); }); s += frame("N", "S");
    s += rays("cl-rays", 50, 56, 30, 0.9);
    Object.keys(MARK).forEach(function (k) { s += '<symbol id="cli-' + k + '" viewBox="0 0 24 24">' + MARK[k] + "</symbol>"; });
    var fp = "", i, a0, a1, q = function (r, a) { return r1(60 + r * Math.cos(a)) + " " + r1(23 - r * Math.sin(a)); };
    for (i = 0; i < 5; i++) { a0 = Math.PI * (0.2 + i * 0.12); a1 = a0 + Math.PI * 0.12; fp += "M" + q(3.5, (a0 + a1) / 2) + "L" + q(20, a0) + "L" + q(21.5, (a0 + a1) / 2) + "L" + q(20, a1) + "Z"; }
    s += '<symbol id="cl-fan" viewBox="0 0 120 24"><g fill="none" stroke="#EAB854" stroke-linejoin="round"><path fill="#082D38" stroke-width="1.3" d="' + fp + '"/><path stroke-width="1.3" d="M0 12H36M84 12H120M18 17H42M78 17H102M54 23H66"/></g></symbol>';
    return s + "</svg>";
  }
  function css() { // 牌面裁切形狀和牌框用同一組座標，縮放時不會對不齊
    var o = "";
    ["L", "M"].forEach(function (z) { ["P", "L", "W", "N"].forEach(function (t) { var s = SIZE[z]; o += ".clx .z" + z + ".t" + t + " .in{clip-path:polygon(" + shape(t, s[0], s[1], s[2]).map(function (q) { return r1(q[0] / s[0] * 100) + "% " + r1(q[1] / s[1] * 100) + "%"; }).join(",") + ")}"; }); });
    var s2 = SIZE.S; o += ".clx .zS .in{clip-path:polygon(" + shape("N", s2[0], s2[1], s2[2]).map(function (q) { return r1(q[0] / s2[0] * 100) + "% " + r1(q[1] / s2[1] * 100) + "%"; }).join(",") + ")}";
    ["P", "L", "W"].forEach(function (t) { o += ".clx .zS.t" + t + " .wn{clip-path:polygon(" + shape(t, 46, 60, 3).map(function (q) { return r1(q[0] / 46 * 100) + "% " + r1(q[1] / 60 * 100) + "%"; }).join(",") + ")}"; });
    return o;
  }
  function ic(k, cls) { return '<svg class="ci ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#cli-' + k + '"/></svg>'; }
  function fr(t, z) { return '<svg class="fr" viewBox="0 0 ' + SIZE[z][0] + " " + SIZE[z][1] + '" preserveAspectRatio="none" aria-hidden="true"><use href="#clf-' + t + z + '"/></svg>'; }
  function img(f) { return '<img src="' + BASE + f + ".svg?v=" + VER + '" alt="" decoding="async" draggable="false">'; }
  var MARKN = { "": "沒有記號", x: "排除", q: "可疑", s: "最可能" };
  var C = window.MK_CLUES_KIT = {
    esc: esc, ic: ic, MARKN: MARKN,
    base: function (b) { BASE = b; },
    load: function () { if (document.getElementById("cl-sprite")) return; var d = document.createElement("div"); d.innerHTML = sprite(); document.body.appendChild(d.firstChild); var st = document.createElement("style"); st.textContent = css(); document.head.appendChild(st); },
    preload: function () { K.types.forEach(function (t) { K.cards[t].forEach(function (c) { new Image().src = BASE + c[2] + ".svg?v=" + VER; }); }); ["back-case", "back-informant"].forEach(function (f) { new Image().src = BASE + f + ".svg?v=" + VER; }); },
    dot: function (i) { return '<i class="dot' + (K.colors[i].light ? " lt" : "") + '" style="--c:' + K.colors[i].c + '"></i>'; },
    // o：z 尺寸 L/M/S、tag 標籤名、attrs、cls、kind 要不要寫種類（手牌）
    card: function (id, o) {
      o = o || {}; var d = K.get(id), q = d.col, z = o.z || "M", tag = o.tag || "span", seen = z === "S";
      var sty = "--c:" + q.c + ";--p:" + q.p + ";--pt:" + q.t + ";--bg:" + (d.t === "W" ? q.wb : q.bg) + ";--bd:" + (q.light ? "#EFE4D2" : q.wb) + ";--bt:" + (q.light ? "#082D38" : "#FFF0CD") + ";--ry:" + (q.light ? "#082D38" : "#EAB854");
      var art = '<span class="wn">' + (d.t === "L" ? "" : '<svg class="ry" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#cl-rays"/></svg>') + img(d.art) + "</span>";
      var nm = '<b class="plate' + (d.n.length > 3 ? " l4" : "") + '">' + (z === "L" ? C.dot(d.i) : "") + "<span>" + (seen ? "" : q.n + " ") + d.n + "</span></b>", ct = '<small class="ct">' + (z === "L" || (o.kind && !seen) ? K.type[d.t] + "・" + K.cat[d.k] : seen ? q.n + " " + K.cat[d.k] : K.cat[d.k]) + "</small>" + (seen && o.kind ? '<small class="ct kd">' + K.type[d.t] + "</small>" : "");
      return "<" + tag + ' class="cl-card z' + z + " t" + d.t + (q.light ? " lt" : "") + " " + (o.cls || "") + '" style="' + sty + '"' + (o.attrs ? " " + o.attrs : "") + '><span class="in">' + art + '<span class="tx">' + nm + ct + "</span></span>" + fr(seen ? "N" : d.t, z) + (o.more || "") + "</" + tag + ">";
    },
    back: function (o) { // k："case" 我的案件、"inf" 線人牌
      o = o || {}; var z = o.z || "M", tag = o.tag || "span";
      return "<" + tag + ' class="cl-card bk z' + z + " tN " + (o.k === "inf" ? "inf" : "cs") + " " + (o.cls || "") + '"' + (o.attrs ? " " + o.attrs : "") + '><span class="in">' + img(o.k === "inf" ? "back-informant" : "back-case") + '<b class="q">' + o.ch + "</b></span>" + fr("N", z) + (o.more || "") + "</" + tag + ">";
    },
    mark: function (m, word) { return m ? '<span class="mk m-' + m + '">' + ic(m) + (word ? "<span>" + MARKN[m] + "</span>" : "") + "</span>" : word ? '<span class="mk">' + MARKN[""].replace("沒有", "無") + "</span>" : ""; },
    btn: function (kind, label, attrs, sub) { return '<button type="button" class="cl-btn ' + kind + '" ' + (attrs || "") + "><span>" + label + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</button>"; },
  };
})();
