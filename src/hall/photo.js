// 玩家自己上傳的頭像：從相簿選或拍照 → 拖曳、縮放、旋轉調整 → 重新存成 240×240 的小圖。
// 照片只存在這台裝置（localStorage 的 mk_pics），進房間時才傳給伺服器，同一間房的人才看得到（server/room.js 的 takePic）。
// 代號是 "up-" 加上圖片內容的雜湊，伺服器會重算一次，所以代號對得上的圖一定是同一張。
// 調整照片的畫面放在 #app 外面：房間有人進出會重畫主介面，不能把調整到一半的照片洗掉。
window.MK_PHOTO = (function () {
  "use strict";
  var KEY = "mk_pics", MAX = 12, OUT = 240, LIMIT = 24000, WORK = 1600, ABC = "abcdefghijkmnpqrstuvwxyz23456789";
  var list = null, blobs = {}, box = null, input = null, X = null; // X：正在調整的那張 { img, w, h, cx, cy, s, min, done }
  function load() {
    if (list) return list;
    try { list = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    return (list = list.filter(function (p) { return p && /^up-[a-z0-9]{12}$/.test(p.a) && /^data:image\/(webp|jpeg);base64,[\w+\/=]+$/.test(p.d); }).slice(0, MAX));
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  function find(a) { return load().filter(function (p) { return p.a === a; })[0]; }
  function bytes(d) { var s = atob(d.slice(d.indexOf(",") + 1)), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function url(a) { // 這台裝置上的照片：用 blob 網址，畫面重畫時不用重複放一長串資料
    var p = find(a);
    if (!p) return "";
    if (!blobs[a]) blobs[a] = URL.createObjectURL(new Blob([bytes(p.d)], { type: p.d.slice(5, p.d.indexOf(";")) }));
    return blobs[a];
  }
  function data(a) { var p = find(a); return p ? p.d.slice(p.d.indexOf(",") + 1) : ""; }
  function remove(a) { load(); list = list.filter(function (p) { return p.a !== a; }); save(); if (blobs[a]) { URL.revokeObjectURL(blobs[a]); delete blobs[a]; } }
  function toast(t) { if (window.MK_UI && MK_UI.toast) MK_UI.toast(t); }

  // ── 選照片 ──
  function choose(done) {
    if (load().length >= MAX && !X) return toast("最多可以存 " + MAX + " 張照片，請先刪除一張");
    if (input) input.remove();
    input = document.createElement("input"); input.type = "file"; input.accept = "image/*"; input.id = "hlFile"; input.style.cssText = "position:fixed;left:-999px;top:0;opacity:0"; input.setAttribute("aria-hidden", "true"); input.tabIndex = -1;
    input.addEventListener("change", function () { var f = input.files && input.files[0]; if (f) open(f, done); });
    document.body.appendChild(input); input.click();
  }
  function open(file, done) {
    var u = URL.createObjectURL(file), im = new Image();
    im.onerror = function () { URL.revokeObjectURL(u); toast("無法打開這個檔案，請換一張照片"); };
    im.onload = function () {
      var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, WORK / Math.max(w, h));
      if (Math.min(w, h) < 40) { URL.revokeObjectURL(u); return toast("這張照片太小，請換一張"); }
      var c = null; try { c = shrink(im, w, h, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); } catch (e) {}
      URL.revokeObjectURL(u);
      if (!c) return toast("無法打開這個檔案，請換一張照片");
      X = { img: c, done: done }; fit(); show();
    };
    im.src = u;
  }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  // 縮小很多倍時一次縮一半，邊緣才不會變成鋸齒。瀏覽器畫圖時會照照片的方向資訊轉正
  function shrink(src, w, h, tw, th) {
    var c, x, nw, nh;
    do {
      nw = Math.max(tw, Math.ceil(w / 2)); nh = Math.max(th, Math.ceil(h / 2)); c = canvas(nw, nh); x = c.getContext("2d");
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, w, h, 0, 0, nw, nh); src = c; w = nw; h = nh;
    } while (w > tw || h > th);
    return c;
  }

  // ── 調整：圓框固定不動，移動和放大的是照片。cx、cy 是圓心對到照片的哪一點，s 是圓框邊長對到照片的幾個像素 ──
  function fit() { X.w = X.img.width; X.h = X.img.height; X.max = Math.min(X.w, X.h); X.min = Math.min(X.max * 0.999, Math.max(80, X.max / 6)); X.s = X.max; X.cx = X.w / 2; X.cy = X.h > X.w ? Math.max(X.s / 2, X.h * 0.42) : X.h / 2; clamp(); }
  function clamp() { X.s = Math.min(X.max, Math.max(X.min, X.s)); X.cx = Math.min(X.w - X.s / 2, Math.max(X.s / 2, X.cx)); X.cy = Math.min(X.h - X.s / 2, Math.max(X.s / 2, X.cy)); }
  function zoomAt(s, px, py) { // px、py：-0.5～0.5，手指在圓框裡的位置；放大時手指下的那一點不動
    var ax = X.cx + px * X.s, ay = X.cy + py * X.s; X.s = Math.min(X.max, Math.max(X.min, s)); X.cx = ax - px * X.s; X.cy = ay - py * X.s; clamp(); draw();
  }
  function turn() {
    var c = canvas(X.h, X.w), x = c.getContext("2d"), cx = X.cx, cy = X.cy;
    x.translate(X.h, 0); x.rotate(Math.PI / 2); x.drawImage(X.img, 0, 0);
    var h = X.h; X.img = c; X.one = null; X.w = c.width; X.h = c.height; X.cx = h - cy; X.cy = cx; clamp(); draw();
  }
  function paint(c, frac) { // frac：圓框佔這張畫布的多少（外面一圈是變暗的部分）
    var x = c.getContext("2d"), n = c.width, k = n * frac / X.s;
    x.fillStyle = "#07191c"; x.fillRect(0, 0, n, n); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(X.img, n / 2 - X.cx * k, n / 2 - X.cy * k, X.w * k, X.h * k);
  }
  function small() { // 圓框那一塊先縮到 480 左右，再畫成小圖；只有縮放改變時才重算
    if (X.one && X.oneS === X.s) return X.one;
    var k = Math.min(1, 480 / X.s); X.oneS = X.s;
    return (X.one = shrink(X.img, X.w, X.h, Math.max(1, Math.round(X.w * k)), Math.max(1, Math.round(X.h * k))));
  }
  var FR = 0.84;
  function draw() {
    if (!X || !box) return;
    var st = box.querySelector(".hl-stage canvas"), r = box.querySelector(".hl-stage").clientWidth, d = Math.min(3, window.devicePixelRatio || 1), n = Math.round(r * d), one;
    if (st.width !== n) st.width = st.height = n;
    paint(st, FR);
    one = small(); // 有幾款遊戲的頭像框是方的，所以也預覽方形；小圖預覽先縮過，和實際存出來的一樣清楚
    Array.prototype.forEach.call(box.querySelectorAll(".hl-pv canvas"), function (c) {
      var k = one.width / X.w, m = Math.round(c.clientWidth * d), x = c.getContext("2d"); if (c.width !== m) c.width = c.height = m;
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(one, (X.cx - X.s / 2) * k, (X.cy - X.s / 2) * k, X.s * k, X.s * k, 0, 0, m, m);
    });
    var z = box.querySelector("input[type=range]"); z.value = String(Math.round(1000 * Math.log(X.max / X.s) / Math.log(X.max / X.min)) || 0); z.style.setProperty("--p", z.value / 10 + "%");
  }
  function zoomTo(v) { zoomAt(X.max / Math.pow(X.max / X.min, Math.min(1, Math.max(0, v))), 0, 0); }
  function zoomNow() { return Math.log(X.max / X.s) / Math.log(X.max / X.min); }

  var ICON = { minus: "M5.500 12h13", plus: "M12 5.500v13M5.500 12h13", turn: "M19.500 11a7.500 7.500 0 1 0-2.200 6M19.800 5v6h-6", x: "M6 6l12 12M18 6L6 18", cam: "M4 8.500h3.500L9 6h6l1.500 2.500H20v10.500H4zM12 10.200a3.300 3.300 0 1 0 0 6.600a3.300 3.300 0 1 0 0-6.600" };
  function I(n) { return '<svg class="hl-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[n] + '"/></svg>'; }
  function show() {
    var fresh = !box, done = X.done;
    if (fresh) {
      box = document.createElement("div"); box.className = "hall hl-photo";
      box.innerHTML = '<section role="dialog" aria-modal="true" aria-label="調整照片"><button class="hl-x" data-p="x" aria-label="取消">' + I("x") + '</button><div class="hl-sign"><b>調整照片</b></div><div class="hl-panel"><div class="hl-mid"><p class="hl-tip"><span>拖曳照片調整位置</span><span>' + (window.matchMedia && matchMedia("(pointer: coarse)").matches ? "兩指縮放，或拉滑桿調整大小" : "滾輪縮放，或拉滑桿調整大小") + "</span></p>" +
        '<div class="hl-stage" tabindex="0" role="application" aria-label="照片位置，用方向鍵移動、加減鍵縮放"><canvas></canvas><i></i></div></div>' +
        '<div class="hl-side"><div class="hl-zoom"><button class="hl-rnd" data-p="out" aria-label="縮小">' + I("minus") + '</button><input type="range" min="0" max="1000" step="1" value="0" aria-label="照片大小"><button class="hl-rnd" data-p="in" aria-label="放大">' + I("plus") + '</button><button class="hl-rnd" data-p="turn" aria-label="向右旋轉">' + I("turn") + '</button></div>' +
        '<div class="hl-pv"><span>遊戲裡的樣子</span><canvas style="--s:56px"></canvas><canvas class="sq" style="--s:44px"></canvas><canvas style="--s:34px"></canvas><canvas style="--s:26px"></canvas></div></div>' +
        '<div class="hl-pf"><button class="hl-btn" data-p="again">換一張</button><button class="hl-red" data-p="ok">使用這張照片</button></div></div></section>';
      document.body.appendChild(box); bind(); document.documentElement.classList.add("hl-photo-on");
    }
    X.done = done; draw();
    if (fresh) box.querySelector(".hl-stage").focus({ preventScroll: true });
  }
  function close() {
    X = null; document.documentElement.classList.remove("hl-photo-on");
    if (box) { clearInterval(box.watch); window.removeEventListener("resize", draw); document.removeEventListener("keydown", keys, true); box.remove(); box = null; }
    if (input) { input.remove(); input = null; }
  }
  function keys(e) {
    if (!X || !box) return;
    var k = e.key, onRange = e.target && e.target.type === "range";
    if (k === "Escape") { e.preventDefault(); e.stopPropagation(); return close(); }
    if (k === "Tab") { // 焦點留在這個視窗裡
      var f = Array.prototype.filter.call(box.querySelectorAll("button, input, .hl-stage"), function (n) { return !n.disabled; }), i = f.indexOf(document.activeElement), n = i < 0 ? 0 : (i + (e.shiftKey ? f.length - 1 : 1)) % f.length;
      e.preventDefault(); return f[n].focus();
    }
    if (onRange) return;
    var m = X.s * 0.03, mv = { ArrowLeft: [-m, 0], ArrowRight: [m, 0], ArrowUp: [0, -m], ArrowDown: [0, m] }[k];
    if (mv) { X.cx += mv[0]; X.cy += mv[1]; clamp(); draw(); } else if (k === "+" || k === "=") zoomTo(zoomNow() + 0.06); else if (k === "-") zoomTo(zoomNow() - 0.06); else return;
    e.preventDefault();
  }
  function bind() {
    var st = box.querySelector(".hl-stage"), pts = {}, gap = 0;
    function at(e) { var r = st.getBoundingClientRect(), n = r.width * FR; return { x: (e.clientX - r.left - r.width / 2) / n, y: (e.clientY - r.top - r.height / 2) / n }; }
    function two() { var k = Object.keys(pts); return k.length === 2 ? { d: Math.hypot(pts[k[0]].x - pts[k[1]].x, pts[k[0]].y - pts[k[1]].y), x: (pts[k[0]].x + pts[k[1]].x) / 2, y: (pts[k[0]].y + pts[k[1]].y) / 2 } : null; }
    st.addEventListener("pointerdown", function (e) { if (!X || Object.keys(pts).length >= 2) return; e.preventDefault(); st.focus({ preventScroll: true }); pts[e.pointerId] = at(e); try { st.setPointerCapture(e.pointerId); } catch (x) {} gap = two(); });
    st.addEventListener("pointermove", function (e) {
      var was = pts[e.pointerId], p, g; if (!was || !X) return;
      p = at(e); pts[e.pointerId] = p; g = two();
      if (g && gap) { X.cx -= (g.x - gap.x) * X.s; X.cy -= (g.y - gap.y) * X.s; if (g.d > 0.02) zoomAt(X.s * gap.d / g.d, g.x, g.y); gap = g; }
      else { X.cx -= (p.x - was.x) * X.s; X.cy -= (p.y - was.y) * X.s; clamp(); draw(); }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { st.addEventListener(n, function (e) { delete pts[e.pointerId]; gap = two(); }); });
    st.addEventListener("wheel", function (e) { if (!X) return; e.preventDefault(); var p = at(e); zoomAt(X.s * Math.pow(1.0016, e.deltaY), Math.max(-0.5, Math.min(0.5, p.x)), Math.max(-0.5, Math.min(0.5, p.y))); }, { passive: false });
    ["touchstart", "touchmove", "gesturestart"].forEach(function (n) { st.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); }); // iPhone：兩指開合只縮放照片，不縮放整個網頁
    box.querySelector("input[type=range]").addEventListener("input", function (e) { zoomTo(Number(e.target.value) / 1000); });
    box.addEventListener("click", function (e) {
      e.stopPropagation();
      var b = e.target.closest ? e.target.closest("[data-p]") : null, a = b && b.getAttribute("data-p"); if (!a || !X) return;
      if (a === "x") close(); else if (a === "in") zoomTo(zoomNow() + 0.12); else if (a === "out") zoomTo(zoomNow() - 0.12); else if (a === "turn") turn(); else if (a === "again") choose(X.done); else if (a === "ok") finish(b);
    });
    window.addEventListener("resize", draw); document.addEventListener("keydown", keys, true);
    box.watch = setInterval(function () { // 調整到一半遊戲開始了：不要擋住遊戲
      var S = window.MK_UI && MK_UI.S(); if (S && S.status !== "lobby") { close(); toast("遊戲開始了，回到房間後可以再換頭像"); }
    }, 400);
  }

  // ── 存成小圖 ──
  function finish(b) {
    var one = small(), k = one.width / X.w, c = canvas(OUT, OUT), x = c.getContext("2d", { alpha: false }), done = X.done, q = 0.9, d;
    x.fillStyle = "#07191c"; x.fillRect(0, 0, OUT, OUT); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(one, (X.cx - X.s / 2) * k, (X.cy - X.s / 2) * k, X.s * k, X.s * k, 0, 0, OUT, OUT);
    do { d = c.toDataURL("image/webp", q); if (d.indexOf("data:image/webp") !== 0) d = c.toDataURL("image/jpeg", q); q -= 0.08; } while (d.length * 0.75 > LIMIT && q > 0.3); // Safari 不會存 WebP，改存 JPEG
    b.disabled = true;
    crypto.subtle.digest("SHA-256", bytes(d)).then(function (h) {
      var u = new Uint8Array(h), a = "up-"; for (var i = 0; i < 12; i++) a += ABC[u[i] & 31];
      load(); if (!find(a)) { list.unshift({ a: a, d: d }); list = list.slice(0, MAX); }
      if (!save()) toast("這支手機沒有空間記住照片，關掉網頁後要再選一次");
      close(); done(a);
    }, function () { b.disabled = false; toast("照片沒有存成功，請再試一次"); });
  }
  return { max: MAX, list: function () { return load().map(function (p) { return p.a; }); }, has: function (a) { return !!find(a); }, url: url, data: data, remove: remove, choose: choose, open: open, close: close, on: function () { return !!box; } };
})();
