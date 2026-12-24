// 魔女的佳釀：共用元件（回傳 HTML 字串，和其他遊戲的寫法一樣）。樣式在 brew.css，圖片在 assets.js
(function () {
  var A = window.MK_BREW_ASSETS;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // ── 類別紋章（木刻風的單色圖形）──
  function gear(cx, cy, r, n, k) { var d = "", i, a, s = Math.PI * 2 / n; for (i = 0; i < n; i++) { a = i * s; [[r, -.26], [r + k, -.17], [r + k, .17], [r, .26]].forEach(function (q, j) { var t = a + q[1] * s * 1.0; d += (i || j ? "L" : "M") + (cx + Math.cos(t) * q[0]).toFixed(1) + " " + (cy + Math.sin(t) * q[0]).toFixed(1); }); } return d + "Z"; }
  function star8(cx, cy, r) { var d = "", i; for (i = 0; i < 16; i++) { var t = i * Math.PI / 8 - Math.PI / 2, q = i % 2 ? r * .13 : i % 4 ? r * .5 : r; d += (i ? "L" : "M") + (cx + Math.cos(t) * q).toFixed(1) + " " + (cy + Math.sin(t) * q).toFixed(1); } return d + "Z"; }
  var GLYPH = {
    green: '<path d="M50 96 C49 72 50 52 56 34" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M56 36 C50 22 56 8 72 2 C78 18 72 32 56 36 Z M51 58 C34 56 22 44 20 28 C38 28 50 40 51 58 Z M52 74 C66 72 80 62 84 46 C66 46 54 56 52 74 Z" fill="currentColor"/><path d="M58 31 C61 22 65 14 70 7 M48 54 C41 45 33 38 25 33 M56 70 C63 63 71 56 79 50" fill="none" stroke="#1b130d" stroke-width="2.4" stroke-linecap="round"/>',
    gold: '<path d="M50 10 V88 M30 92 H70 M14 26 C30 18 70 18 86 26" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><circle cx="50" cy="11" r="7" fill="currentColor"/><path d="M16 27 L4 58 M16 27 L28 58 M84 27 L72 58 M84 27 L96 58" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M0 58 H32 C31 72 24 78 16 78 C8 78 1 72 0 58 Z M68 58 H100 C99 72 92 78 84 78 C76 78 69 72 68 58 Z" fill="currentColor"/>',
    blue: '<path d="M14 30 H86 C90 30 90 38 86 38 H83 C92 60 82 86 66 88 L70 98 H62 L58 89 H42 L38 98 H30 L34 88 C18 86 8 60 17 38 H14 C10 38 10 30 14 30 Z" fill="currentColor"/><path d="M14 46 C4 46 4 62 13 62 M86 46 C96 46 96 62 87 62" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M26 44 C22 56 25 70 34 78 M72 44 H76" fill="none" stroke="#1b130d" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M36 22 C34 14 42 12 40 4 M52 22 C50 12 60 12 57 2 M66 22 C65 16 71 14 69 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    red: '<path d="M8 92 C30 84 30 60 50 52 C70 44 68 22 92 8" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M26 78 L14 64 L33 69 Z M36 64 L54 76 L43 57 Z M50 53 L40 34 L59 47 Z M63 42 L84 50 L70 34 Z M74 26 L66 8 L82 18 Z M14 90 L24 100 L27 85 Z" fill="currentColor"/>',
    purple: '<path d="' + star8(46, 52, 46) + '" fill="currentColor"/><path d="' + star8(86, 16, 14) + '" fill="currentColor"/><circle cx="84" cy="80" r="4.5" fill="currentColor"/><circle cx="14" cy="12" r="3.6" fill="currentColor"/>',
  };
  function glyph(f, cls) { return '<svg class="' + (cls || "gl") + '" viewBox="0 0 100 100" aria-hidden="true">' + GLYPH[f] + "</svg>"; }
  // 名稱區兩側的裝飾：葉枝（綠、藍）、齒輪（琥珀）、荊棘（酒紅）、星辰（紫）
  function orn(f, side) {
    if (f === "green" || f === "blue") return '<i class="or leaf ' + side + '"></i>';
    var g = f === "gold" ? '<path fill-rule="evenodd" d="' + gear(30, 62, 25, 11, 7) + ' M30 49 A13 13 0 1 0 30.1 49 Z" fill="currentColor"/><path fill-rule="evenodd" d="' + gear(66, 26, 14, 9, 5) + ' M66 19 A7 7 0 1 0 66.1 19 Z" fill="currentColor"/>' : GLYPH[f];
    return '<svg class="or ' + side + '" viewBox="0 0 100 100" aria-hidden="true">' + g + "</svg>";
  }
  // 還沒有插畫的角色：類別紋章（圓環、刻度、星芒），清楚標示待補
  function medal(f) {
    var t = "", i; for (i = 0; i < 48; i++) { var a = i * Math.PI / 24, r = i % 4 ? 88 : 84; t += "M" + (100 + Math.cos(a) * r).toFixed(1) + " " + (100 + Math.sin(a) * r).toFixed(1) + "L" + (100 + Math.cos(a) * 92).toFixed(1) + " " + (100 + Math.sin(a) * 92).toFixed(1); }
    var ray = ""; for (i = 0; i < 32; i++) { var b = i * Math.PI / 16 + .05, q = i % 2 ? 74 : 70; ray += "M" + (100 + Math.cos(b) * 58).toFixed(1) + " " + (100 + Math.sin(b) * 58).toFixed(1) + "L" + (100 + Math.cos(b) * q).toFixed(1) + " " + (100 + Math.sin(b) * q).toFixed(1); }
    return '<svg viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="100" cy="100" r="96" stroke-width="2.4"/><circle cx="100" cy="100" r="80" stroke-width="1.2"/><circle cx="100" cy="100" r="52" stroke-width="1.6"/><path d="' + t + '" stroke-width="1.5"/><path d="' + ray + '" stroke-width="1.6" opacity=".75"/></g><svg x="62" y="62" width="76" height="76" viewBox="0 0 100 100">' + GLYPH[f] + "</svg></svg>";
  }
  var STAMP = { off: "停用", used: "已使用" }, BAND = { got: "取得", gave: "讓出" };
  var B = {
    esc: esc, glyph: glyph,
    rule: function (t) { return '<div class="bw-rule ' + (t ? "text" : "full") + '">' + (t ? esc(t) : "") + "</div>"; },
    res: function (k, n) { return '<span class="bw-res' + (n === 0 ? " zero" : "") + '"><img src="' + A.url(A.res[k][0]) + '" alt="' + A.res[k][1] + '">' + (n == null ? "" : "<b>" + n + "</b>") + "</span>"; },
    resBig: function (k) { return '<span class="bw-resbig"><img src="' + A.url(A.res[k][0]) + '" alt="">' + A.res[k][1] + "</span>"; },
    // 名字長、分數或材料到兩三位數時，名字和分數改成上下兩行，數字才放得下
    // fx：剛剛變動的數量（例如 { r: 3 }），數字會彈一下並飄出 +3；seq 每次變動加 1，動畫才會重播
    bar: function (p) {
      var fx = p.fx || {}, K = ["r", "w", "g", "gold", "vial"], tall = String(p.name).length > 3 || p.pts > 99 || K.some(function (k) { return p.res[k] > 9; });
      return '<div class="bw-bar' + (tall ? " tall" : "") + '"><span class="id"><span class="who">' + esc(p.name) + "</span>" + (tall ? "" : '<i class="bw-vline"></i>') + '<span class="pts">' + p.pts + "分</span></span>" + K.map(function (k) { return '<i class="bw-vline"></i>' + (fx[k] ? '<span class="bw-res bump" id="bwb-' + k + "-" + p.seq + '"><img src="' + A.url(A.res[k][0]) + '" alt="' + A.res[k][1] + '"><b>' + p.res[k] + '</b><i class="fly' + (fx[k] < 0 ? " dn" : "") + '">' + (fx[k] > 0 ? "+" : "−") + Math.abs(fx[k]) + "</i></span>" : B.res(k, p.res[k])); }).join("") + "</div>";
    },
    // 固定四個位置；同一組可能超過 4 隻，數字照實寫
    ravens: function (n, big, fresh) { var h = '<span class="bw-ravens' + (big ? " big" : "") + '" role="img" aria-label="烏鴉 ' + n + ' 隻，達 4 隻時於回合結束後計分">', i; for (i = 0; i < 4; i++) h += '<i class="' + (i < n ? "on" : "") + (fresh && i === n - 1 ? " new" : "") + '"></i>'; return h + "</span><b>" + n + "/4</b>"; },
    head: function (set, title, rv) { return '<div class="bw-head"><span class="set"><span>回合 ' + set + '</span><i class="bw-vline"></i></span><h2>' + esc(title) + '</h2><span class="end"><i class="bw-vline"></i><span>' + B.ravens(rv) + "</span></span></div>" + B.rule(); },
    timer: function (sec, total) { return '<div class="bw-timer' + (sec <= 5 ? " low" : "") + '"><div class="tube"><div class="bed"><i style="width:' + Math.max(0, Math.min(100, sec / total * 100)) + '%"></i></div></div><span class="t">' + sec + "<small>秒</small></span></div>"; },
    // kind：""＝金（主要）、"teal"＝深綠（次要）、"slim"＝較矮
    btn: function (kind, label, sub, attrs) { return '<button class="bw-btn ' + (kind || "") + '" ' + (attrs || "") + "><b>" + esc(label) + "</b>" + (sub ? "<small>" + esc(sub).split("，").map(function (x, i, a) { return "<span>" + x + (i < a.length - 1 ? "，" : "") + "</span>"; }).join("") + "</small>" : "") + "</button>"; },
    link: function (label, attrs) { return '<button class="bw-link" ' + (attrs || "") + ">" + esc(label) + "</button>"; },
    step: function (sign, attrs) { return '<button class="bw-step" ' + (attrs || "") + ">" + sign + "</button>"; },
    avatar: function (k, size) {
      var r = A.roles[k], s = size ? ' style="--s:' + size + 'px"' : "", u = A.role(k, "s");
      if (!u) return '<span class="bw-ava ph f-' + r.fam + '"' + s + "><i></i>" + glyph(r.fam, "") + "</span>";
      // 讓 face 的位置落在圓心；靠近圖邊時停在邊緣，圓框裡才不會露出空白
      var f = r.face, z = f[2], zy = z * (r.ar || 720 / 594), at = function (c, k) { return k <= 1 ? 50 : Math.max(0, Math.min(100, (c * k - 50) / (k - 1))).toFixed(1); };
      return '<span class="bw-ava"' + s + '><i style="background-image:url(' + u + ");background-size:" + (z * 100) + "% auto;background-position:" + at(f[0], z) + "% " + at(f[1], zy) + '%"></i></span>';
    },
    // mode：hero 大牌、compact 選角、hand 手牌、pic 只有圖（旁邊另外寫名字）。label：名稱區改寫別的字（榮譽榜寫玩家名字，已跳脫）。state：can 可選、sel 已選、off 不可選、used 已使用、hot 爭奪中、hold 持有、got 已獲得、gave 已讓出
    card: function (k, o) {
      o = o || {}; var r = A.roles[k], m = o.mode || "compact", T = o.attrs ? "button" : "div", u = A.role(k, m === "hero" ? "l" : "s"), st = o.state || "", nm = o.label || r.n;
      return "<" + T + " " + (o.attrs || "") + ' class="bw-card m-' + m + " f-" + r.fam + (st ? " s-" + st : "") + (nm.length > 5 ? " long xl" : nm.length > 3 ? " long" : nm.length > 2 ? " mid" : "") + '"><span class="in">' +
        (u ? '<span class="art"' + (m === "hero" && r.hi ? ' style="background:url(' + A.role(k, "s") + ") " + r.focus[0] + "% " + r.focus[1] + '% / cover"' : "") + '><img src="' + u + '" alt="' + (m === "hand" ? "" : esc(r.alt)) + '" style="object-position:' + r.focus[0] + "% " + r.focus[1] + '%"></span>' : '<span class="art ph">' + medal(r.fam) + "" + (m === "hero" || m === "view" ? "<em>插畫待補</em>" : "") + "</span>") +
        '<span class="plate">' + (m === "hero" ? orn(r.fam, "l") + orn(r.fam, "r") : "") + (m === "hand" || o.label ? "" : glyph(r.fam)) + "<b>" + nm + '</b></span></span><i class="fr"></i>' +
        (st === "sel" ? '<i class="seal" aria-label="已選">' + (o.order || "✓") + "</i>" : "") + (STAMP[st] ? '<i class="stamp">' + STAMP[st] + "</i>" : "") + (BAND[st] ? '<i class="band' + (st === "gave" ? " y" : "") + '">' + BAND[st] + "</i>" : "") + (st === "hold" ? '<img class="crown" src="' + A.url("crown") + '" alt="目前持有">' : "") + "</" + T + ">";
    },
    // 玩家人物（八位之一）的半身像放進大張牌框，名牌寫玩家名字（name 已跳脫）。榮譽榜的獲勝者用；樣式和角色大牌一樣，只是圖是 3:4 整張
    player: function (i, name) {
      var P = A.players[i], n = String(name).replace(/&[a-z#0-9]+;/g, "x");
      return '<div class="bw-card m-hero pl s-got f-' + P.fam + (n.length > 5 ? " long xl" : n.length > 3 ? " long" : n.length > 2 ? " mid" : "") + '"><span class="in"><span class="art"><img src="' + A.player(i, "p") + '" alt="' + esc(P.alt) + '"></span><span class="plate"><b>' + name + '</b></span></span><i class="fr"></i></div>';
    },
    ability: function (full, fav) { return '<span class="bw-ab"><i>搶</i><span>' + esc(full) + '</span></span><span class="bw-ab y"><i>讓</i><span>' + esc(fav) + "</span></span>"; },
    full: function (k, ab, o) { o = o || {}; var r = A.roles[k], T = o.attrs ? "button" : "div"; return "<" + T + " " + (o.attrs || "") + ' class="bw-full f-' + r.fam + '">' + B.card(k, { mode: "pic", state: o.state }) + "<span><h3>" + r.n + "<small>" + A.fam[r.fam].n + (o.note ? "・" + o.note : "") + "</small></h3>" + B.ability(ab[0], ab[1]) + "</span></" + T + ">"; },
    preview: function (k, ab) { var r = A.roles[k]; return '<div class="bw-sheet f-' + r.fam + '"><div class="pv">' + B.card(k, { mode: "view", state: "can" }) + '<div><div class="kin">' + A.fam[r.fam].n + "</div><h3>" + r.n + "</h3>" + B.ability(ab[0], ab[1]) + "</div></div></div>"; },
  };
  window.MK_BREW = B;
})();
