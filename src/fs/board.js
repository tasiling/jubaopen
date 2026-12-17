// 風聲：牌桌的位置和線路。只算座標，不碰畫面。
// 手機以 390×336、電腦以 956×458 為準設計，實際大小照桌面等比例放大縮小；左右完全對稱，中間永遠是正中間
(function () {
  var B = (window.MK_FSB = {});
  B.pc = function () { return window.matchMedia("(min-width: 900px)").matches; };
  // n：除了我以外的人數。回傳每個座位的位置、中間狀態框的位置、放大倍數
  B.layout = function (n, W, H, P) {
    var up = n === 1 ? 1 : n === 2 ? 0 : n <= 4 ? n - 2 : n === 5 ? 3 : n - 4, sd = (n - up) / 2, rows = (up ? 1 : 0) + sd + 1; // up：上排幾個，sd：左右各幾個
    var need = P ? 452 : rows >= 4 ? 322 : rows === 3 ? 278 : 250, s = Math.min(W / (P ? 956 : 390), H / need);
    s = Math.max(P ? .7 : .78, Math.min(P ? 1.5 : 1.9, s));
    var w = (P ? 268 : 118) * s, h = (P ? 104 : 66) * s, mw = (P ? 268 : 142) * s, X = (P ? 14 : 8) * s, y0 = (P ? (sd > 1 ? 14 : 22) : 8) * s, yM = H - h - (P ? 10 : 13) * s, a = y0 + h, L = [], k, ys = [];
    if (!up) ys = [Math.max((P ? 60 : 50) * s, (yM - h) * .42)];
    else { var gap = (yM - a - sd * h) / (sd + 1); for (k = 0; k < sd; k++) ys.push(a + gap * (k + 1) + h * k); }
    var xs = up === 1 ? [(W - w) / 2] : up === 2 ? [W * (P ? .14 : .085), W - W * (P ? .14 : .085) - w] : up === 3 ? [X, (W - w) / 2, W - X - w] : [];
    for (k = sd - 1; k >= 0; k--) L.push({ x: X, y: ys[k], s: "l" });
    xs.forEach(function (x) { L.push({ x: x, y: y0, s: "t" }); });
    for (k = 0; k < sd; k++) L.push({ x: W - X - w, y: ys[k], s: "r" });
    L.forEach(function (q) { q.w = w; q.h = h; });
    var cw = P ? Math.min(308 * s, W - 2 * X - 2 * w - 16 * s) : Math.min(128 * s, W - 2 * X - 2 * w - 6 * s), ch = (P ? 150 : 116) * s, cy = up ? a + (yM - a) / 2 : ys[0] + h / 2 + (P ? 6 : 12) * s;
    if (!up) cw = P ? 308 * s : Math.min(128 * s, cw);
    return { W: W, H: H, P: P, s: s, L: L, me: { x: (W - mw) / 2, y: yM, w: mw, h: h, s: "b" }, c: { x0: (W - cw) / 2, x1: (W + cw) / 2, y0: cy - ch / 2, y1: cy + ch / 2 } };
  };
  // 外圈線路：第 i 段是第 i 個座位到下一個座位（0 是我，接著順時針），直線加 45 度轉角
  B.wires = function (Z) {
    var W = Z.W, L = Z.L, me = Z.me, s = Z.s, P = Z.P, n = L.length, out = [], i, A, C;
    var xc = (P ? 120 : 46) * s, xv = (P ? 60 : 22) * s, xo = (P ? 40 : 17) * s, e = (P ? 40 : 16) * s, cy = (P ? 52 : 31) * s, ci = (P ? 52 : 54) * s;
    function mir(p) { return p.map(function (q) { return [W - q[0], q[1]]; }); }
    function flip(q, sd) { return { x: W - q.x - q.w, y: q.y, w: q.w, h: q.h, s: sd || q.s }; }
    function join(a, b) { // 左半邊：a 在下、b 在上
      if (b.s === "l") return [[xv, a.y], [xv, b.y + b.h]];
      var yc = b.y + ci, dx = b.x - xc, dy = a.y - yc, t = 10 * s;
      if (dx > 6 && dy > 0 && dx >= dy) return [[xc, a.y], [xc + dy, yc], [b.x, yc]];
      if (dx > 6 && dy > dx) return [[xc, a.y], [xc, yc + dx * .7], [xc + dx * .7, yc], [b.x, yc]];
      if (b.x > xo + t * .6) return [[xo, a.y], [xo, yc + t], [xo + t, yc], [b.x, yc]];
      return [[xv, a.y], [xv, b.y + b.h]];
    }
    function fromMe(b) {
      var y0 = me.y + cy, y1 = b.y + b.h, d = Math.max(0, Math.min(me.x - e - xc, y0 - y1 - 6 * s));
      if (b.s === "t") return [[me.x + me.w / 2, me.y], [b.x + b.w / 2, y1]]; // 只有兩個人
      return [[me.x, y0], [xc + d, y0], [xc, y0 - d], [xc, y1]].filter(function (p, i, a) { return !i || Math.abs(p[0] - a[i - 1][0]) + Math.abs(p[1] - a[i - 1][1]) > .5; });
    }
    out.push(fromMe(L[0]));
    for (i = 0; i < n - 1; i++) {
      A = L[i]; C = L[i + 1];
      if (A.s === "l" && C.s === "r") { var r = 16 * s, hi = Math.min(A.y - 14 * s, 42 * s); out.push([[xv, A.y], [xv, A.y - hi + r], [xv + r, A.y - hi], [W - xv - r, A.y - hi], [W - xv, A.y - hi + r], [W - xv, A.y]]); }
      else if (A.s === "l") out.push(join(A, C));
      else if (A.s === "t" && C.s === "t") out.push([[A.x + A.w, A.y + cy], [C.x, C.y + cy]]);
      else out.push(mir(join(flip(C, "l"), flip(A, A.s === "r" ? "l" : "t"))).reverse());
    }
    out.push(n === 1 ? fromMe(L[0]).reverse() : mir(fromMe(flip(L[n - 1], "l"))).reverse());
    return out;
  };
  // 從第 a 個座位沿外圈走到第 b 個：dir 是方向，回傳每一段
  B.travel = function (ws, a, b, dir) {
    var N = ws.length, L = [], i = a, g = 0;
    do { if (dir < 0) { i = (i - 1 + N) % N; L.push(ws[i].slice().reverse()); } else { L.push(ws[i]); i = (i + 1) % N; } } while (i !== b && g++ < N);
    return L;
  };
  // 穿過中間的路：座位 → 狀態框邊緣（直達、功能牌指定用）
  B.hub = function (Z, q) {
    var c = Z.c, s = Z.s, y = q.y + (Z.P ? 52 : 31) * s, m = 12 * s, x = q.x + q.w / 2, ey = Math.max(c.y0 + m, Math.min(c.y1 - m, y));
    if (q.s === "l" || q.s === "r") { var x0 = q.s === "l" ? q.x + q.w : q.x, x1 = q.s === "l" ? c.x0 : c.x1; return Math.abs(ey - y) < 1 ? [[x0, y], [x1, y]] : [[x0, y], [(x0 + x1) / 2, y], [(x0 + x1) / 2, ey], [x1, ey]]; }
    if (q.s === "b") return [[x, q.y], [x, c.y1]];
    var ex = Math.max(c.x0 + m, Math.min(c.x1 - m, x)), sx = Math.max(q.x + m, Math.min(q.x + q.w - m, ex)); return [[sx, q.y + q.h], [ex, c.y0]];
  };
  B.d = function (p) { return "M" + p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L"); };
  B.len = function (p) { for (var i = 1, t = 0; i < p.length; i++) t += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return t; };
  B.at = function (p, t) { // 沿路走 t 的位置
    for (var i = 1, k; i < p.length; i++) { k = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (t <= k || i === p.length - 1) { var q = k ? Math.max(0, Math.min(1, t / k)) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q, i]; } t -= k; }
    return p[0];
  };
  B.cut = function (p, d) { var q = B.at(p, Math.max(1, B.len(p) - d)); return p.slice(0, q[2]).concat([[q[0], q[1]]]); }; // 尾巴剪短 d
  B.arrow = function (p, cls, k) { var b = p[p.length - 1], a = p[p.length - 2]; return '<path class="hd ' + (cls || "") + '" d="M0 0L-13 -8L-10 0L-13 8Z" transform="translate(' + b[0].toFixed(1) + " " + b[1].toFixed(1) + ") rotate(" + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI).toFixed(0) + ") scale(" + (k || 1).toFixed(2) + ')"/>'; };
})();
