// 出包魔法師：兩段登場演出——「被打中了！」和「+3 分」。畫面上方展開一條紙帶，蓋住標題和回合列，不蓋玩家列、不擋點擊。
// 這裡只負責畫面和時間軸；什麼時候播由 fx.js 決定。
(function () {
  var A = window.MK_ABRACA_ASSETS, C = window.MK_ABRACA_PARTS, root = null, gone = 0;
  // 每種咒語的紙帶顏色：[亮面, 暗面]
  var INK = [null, ["#C9432A", "#9A2A16"], ["#7A5394", "#553470"], ["#DB7396", "#A9436A"], ["#98643C", "#6B3F1E"], ["#376BC0", "#1F4791"], ["#3D9DC0", "#1F6F92"], ["#E0661A", "#A9440A"], ["#339B56", "#1C6636"]];
  var CLIP = ["polygon(0 20%,70% 0,100% 80%,30% 100%)", "polygon(50% 0,100% 100%,0 80%)", "polygon(10% 0,100% 30%,80% 100%,0 70%)"];
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  // 剪紙星芒：n 個角，r 是內圈；兩層顏色疊出厚度
  function burst(n, r, c1, c2) {
    for (var p = "", i = 0; i < n * 2; i++) { var a = i / n * Math.PI - Math.PI / 2, R = i % 2 ? r : n > 6 && i % 4 ? 0.44 : 0.5; p += (i ? "L" : "M") + (0.5 + Math.cos(a) * R).toFixed(3) + " " + (0.5 + Math.sin(a) * R).toFixed(3); }
    return '<svg viewBox="0 0 1 1" aria-hidden="true"><path d="' + p + 'Z" fill="' + c1 + '"/><path d="' + p + 'Z" fill="' + c2 + '" transform="translate(' + (n > 6 ? ".11 .11) scale(.78" : ".17 .18) scale(.66") + ')"/></svg>';
  }
  function torn(seed) { // 撕紙邊
    var r = rng(seed), a = [], n = 26, i;
    for (i = 0; i <= n; i++) a.push((i / n * 100).toFixed(2) + "% " + (r() * 5).toFixed(1) + "px");
    for (i = n; i >= 0; i--) a.push((i / n * 100).toFixed(2) + "% calc(100% - " + (r() * 5).toFixed(1) + "px)");
    a = "polygon(" + a.join(",") + ")"; return "clip-path:" + a + ";-webkit-clip-path:" + a;
  }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstChild; }
  function go(e, frames, delay, dur, ease, fill) { return e ? e.animate(frames, { delay: delay, duration: dur, easing: ease || "ease-out", fill: fill || "both" }) : null; }
  function each(l, fn) { Array.prototype.forEach.call(l, fn); }
  function clear() { clearTimeout(gone); if (root) root.remove(); root = null; }
  // 紙帶：從標題列下面到玩家列上面，大小照這支手機量出來的
  function open(ink, cls, right) {
    clear();
    var bar = document.querySelector(".wz-bar"), ps = document.querySelector(".wz-ps"); if (!bar || !ps) return null;
    var top = bar.getBoundingClientRect().bottom + 5, h = Math.max(120, Math.min(250, ps.getBoundingClientRect().top - top + 2)), w = Math.min(620, window.innerWidth), u = Math.min(h / 152, w / 390, 1.5);
    root = el('<div class="wz-show ' + cls + '" aria-hidden="true" style="--u:' + u.toFixed(3) + "px;--h:" + h + "px;--c:" + Math.min(h * 1.48, w * 0.62).toFixed(1) + "px;--k:" + ink[0] + ";--kd:" + ink[1] + ';top:' + top + 'px"><div class="wz-band"><i class="wz-bs"><b class="wz-be" style="' + torn(77) + '"></b></i><i class="wz-bf" style="' + torn(86) + '"><b class="wz-rays"></b><b class="wz-sh"></b></i></div><div class="wz-st-in"></div></div>');
    document.body.appendChild(root);
    var off = right ? "inset(-20px 0 -20px 100%)" : "inset(-20px 100% -20px 0)", on = right ? "inset(-20px 0 -20px -5%)" : "inset(-20px -5% -20px 0)";
    go(root.querySelector(".wz-band"), [{ clipPath: off }, { clipPath: on }], 0, 170);
    return root.querySelector(".wz-st-in");
  }
  function close(at) {
    go(root, [{ transform: "none" }, { transform: "translateY(-" + (root.offsetTop + root.offsetHeight + 60) + "px)" }], at, 210, "cubic-bezier(.6,0,.9,.4)");
    var me = root; gone = setTimeout(function () { if (root === me) clear(); }, at + 230);
  }
  function scraps(box, at, n, col) {
    var r = rng(5), u = parseFloat(root.style.getPropertyValue("--u"));
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = (60 + r() * 115) * u, z = (7 + r() * 11) * u, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.62;
      var e = el('<i class="wz-bit" style="width:' + z + "px;height:" + z + "px;margin:" + -z / 2 + 'px">' + (i % 3 ? '<b style="background:' + col[i % col.length] + ";clip-path:" + CLIP[i % 3] + ";-webkit-clip-path:" + CLIP[i % 3] + '"></b>' : burst(4, 0.17, "#FFE9A8", "#FFF6E2")) + "</i>");
      box.appendChild(e);
      go(e, [{ transform: "scale(0)", opacity: 0 }, { transform: "translate(" + x * 0.75 + "px," + y * 0.75 + "px) rotate(" + r() * 200 + "deg) scale(1.15)", opacity: 1, offset: 0.35 }, { transform: "translate(" + x + "px," + (y + 34 * u) + "px) rotate(" + r() * 400 + "deg)", opacity: 0 }], at, 950, "cubic-bezier(.15,.7,.5,1)");
    }
  }
  function rays(at, dur) { go(root.querySelector(".wz-rays"), [{ transform: "rotate(0) scale(.2)", opacity: 0 }, { transform: "rotate(5deg)", opacity: 1, offset: 0.12 }, { transform: "rotate(" + dur / 55 + "deg)", opacity: 1 }], at, dur, "linear"); }
  function shake(x, y, at, dur) { go(document.querySelector(".wz"), [{ transform: "none" }, { transform: "translate(" + -x + "px," + y + "px)" }, { transform: "translate(" + x * 0.8 + "px," + -y + "px)" }, { transform: "translate(" + -x * 0.55 + "px," + y * 0.6 + "px)" }, { transform: "none" }], at, dur, "linear", "none"); }

  // 被打中。o：{ spell, role, from（誰打的）, before（打之前的生命）, lose, max, dead }；第 IM 毫秒打中
  var IM = 430, HIT = 1990;
  function hit(o) {
    var k = INK[o.spell], box = open([k[1], k[0]], "hit", true); if (!box) return;
    var g = A.glyph(o.spell), left = o.before - o.lose, hp = "", words = o.dead ? "倒下了！" : "被打中了！";
    for (var i = 0; i < o.max; i++) hp += "<i>" + C.img(A.url(i < left ? "heart-full" : "heart-empty"), "", 24, 22) + (i >= left && i < o.before ? C.img(A.url("heart-full"), "lf", 24, 22) + C.img(A.url("heart-full"), "rt", 24, 22) : "") + "</i>";
    var lines = el('<div class="wz-lines">' + [[14, 34], [30, 14], [48, 28], [66, 10], [84, 30]].map(function (q, j) { return '<i style="top:' + q[0] + "%;left:" + q[1] + "%;width:" + (34 + j % 3 * 9) + '%"></i>'; }).join("") + "</div>");
    var who = el('<div class="wz-hero"><div class="wz-imp">' + burst(12, 0.29, "#FFF6E2", k[0]) + '</div><img class="a" src="' + A.avatar(o.role, "idle", false) + '" alt=""><img class="b" src="' + A.avatar(o.role, "hit", false) + '" alt=""><div class="wz-glh"><img src="' + g + '" alt=""></div></div>');
    var tx = el('<div class="wz-say"><strong>' + words.split("").map(function (c) { return "<i>" + c + "</i>"; }).join("") + '</strong><em>' + C.esc(o.from) + " 的" + C.NAMES[o.spell] + '</em><span class="wz-hh">' + hp + "<b>−" + o.lose + "</b></span></div>");
    box.appendChild(lines); box.appendChild(who); box.appendChild(tx);
    var rim = el('<div class="wz-rim"></div>'), flash = el('<div class="wz-flash"></div>'); root.appendChild(rim); root.appendChild(flash);
    rays(IM, 1500);
    each(lines.children, function (q, j) { go(q, [{ transform: "translateX(90px) scaleX(.1)", opacity: 0 }, { transform: "none", opacity: 0.8, offset: 0.5 }, { transform: "translateX(-90px) scaleX(.5)", opacity: 0 }], 120 + j * 30, 340); });
    var a = who.querySelector(".a"), b = who.querySelector(".b"), gl = who.querySelector(".wz-glh");
    go(a, [{ transform: "translateX(-110%)" }, { transform: "translateX(3%)", offset: 0.75 }, { transform: "none" }], 40, 210); go(a, [{ opacity: 1 }, { opacity: 0 }], IM + 5, 15, "linear", "forwards"); go(b, [{ opacity: 0 }, { opacity: 1 }], IM, 15, "linear");
    go(b, [{ transform: "translateX(26px) rotate(7deg)" }, { transform: "translateX(-22px) rotate(-13deg)", offset: 0.28 }, { transform: "translateX(6px) rotate(4deg)", offset: 0.55 }, { transform: "translateX(-4px) rotate(-3deg)", offset: 0.78 }, { transform: "none" }], IM, 620);
    go(gl, [{ transform: "translate(280%,-80%) scale(.5) rotate(40deg)", opacity: 0 }, { transform: "translate(200%,-46%) scale(.8) rotate(26deg)", opacity: 1, offset: 0.25 }, { transform: "scale(1.5)", opacity: 1, offset: 0.86 }, { transform: "translate(-6%,2%) scale(1.15)", opacity: 1 }], 170, 290, "ease-in");
    go(gl, [{ transform: "translate(-6%,2%) scale(1.15)", opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: "translate(34%,-44%) scale(.7) rotate(60deg)", opacity: 0 }], IM + 30, 330, "ease-in", "forwards");
    go(who.querySelector(".wz-imp"), [{ transform: "scale(0) rotate(-30deg)", opacity: 1 }, { transform: "scale(1.35) rotate(8deg)", opacity: 1, offset: 0.3 }, { transform: "scale(1)", opacity: 1, offset: 0.55 }, { transform: "scale(.5) rotate(30deg)", opacity: 0 }], IM, 520);
    go(flash, [{ opacity: 0 }, { opacity: 0.34, offset: 0.25 }, { opacity: 0 }], IM - 10, 150, "linear"); go(rim, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0.7, offset: 0.6 }, { opacity: 0 }], IM, 1150, "linear");
    each(tx.querySelectorAll("strong i"), function (c, j) { go(c, [{ transform: "translateX(40px) scale(1.9) rotate(12deg)", opacity: 0 }, { transform: "translateX(-3px) scale(.94) rotate(-5deg)", opacity: 1, offset: 0.65 }, { transform: "rotate(" + [-3, 2, -2, 3, 0][j] + "deg)", opacity: 1 }], IM + 70 + j * 34, 170); });
    go(tx.querySelector("em"), [{ transform: "scale(1.5)", opacity: 0 }, { transform: "none", opacity: 1 }], IM + 250, 130);
    each(tx.querySelectorAll(".wz-hh > i"), function (q, j) { go(q, [{ transform: "scale(0)" }, { transform: "scale(1.15)", offset: 0.7 }, { transform: "none" }], IM + 280 + j * 16, 130); });
    ["lf", "rt"].forEach(function (c, s) { var d = s ? 1 : -1; each(tx.querySelectorAll("." + c), function (q, j) { go(q, [{ transform: "none", opacity: 1 }, { transform: "scale(1.7)", opacity: 1, offset: 0.3 }, { transform: "translate(" + 7 * d + "px,-4px) scale(1.5) rotate(" + 20 * d + "deg)", opacity: 1, offset: 0.5 }, { transform: "translate(" + 20 * d + "px,34px) rotate(" + 80 * d + "deg)", opacity: 0 }], IM + 540 + j * 110, 520, "ease-in"); }); });
    go(tx.querySelector(".wz-hh b"), [{ transform: "scale(2.4)", opacity: 0 }, { transform: "scale(.9)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], IM + 660, 180);
    scraps(who.querySelector(".wz-imp").parentNode, IM, 20, [k[0], "#FFF6E2", k[1], "#FFD66B"]); shake(9, 3, IM, 330); close(HIT - 210);
  }

  // 得分。o：{ role, gain, note, until（紙帶收起的時間） }；回傳「+3」的位置，星星從那裡飛出去
  function score(o) {
    var box = open(["#EFAA2A", "#8F2D12"], "pts", false); if (!box) return null;
    var who = el('<div class="wz-hero"><img class="b" src="' + A.avatar(o.role, "success", false) + '" alt=""></div>'), tx = el('<div class="wz-say"><span class="wz-plus"><i class="wz-bst">' + burst(13, 0.34, "#FFF6E2", "#FFD36A") + "</i><b>+" + o.gain + "<small>分</small></b></span><em>" + C.esc(o.note) + "</em></div>");
    box.appendChild(tx); box.appendChild(who);
    var b = who.querySelector(".b"), big = tx.querySelector(".wz-plus > b"), r = tx.querySelector(".wz-plus").getBoundingClientRect();
    rays(120, o.until);
    go(b, [{ transform: "translateY(90%) rotate(-8deg)" }, { transform: "translateY(-5%) rotate(3deg)", offset: 0.65 }, { transform: "none" }], 90, 300);
    [640, 900].forEach(function (d, i) { go(b, [{ transform: "none" }, { transform: "translateY(-" + (11 - i * 4) + "px) rotate(" + (i ? 2 : -2) + "deg)", offset: 0.45 }, { transform: "none" }], d, 240, "ease-out", "none"); });
    go(tx.querySelector(".wz-bst"), [{ transform: "scale(0) rotate(-50deg)" }, { transform: "scale(1.2) rotate(8deg)", offset: 0.6 }, { transform: "none" }], 360, 260);
    go(big, [{ transform: "scale(3.2) rotate(14deg)", opacity: 0 }, { transform: "scale(.86) rotate(-6deg)", opacity: 1, offset: 0.62 }, { transform: "scale(1.06) rotate(-3deg)", opacity: 1, offset: 0.82 }, { transform: "rotate(-4deg)", opacity: 1 }], 330, 250, "cubic-bezier(.4,0,.5,1)");
    go(tx.querySelector("em"), [{ transform: "scale(1.8)", opacity: 0 }, { transform: "scale(.95)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], 600, 180);
    scraps(tx.querySelector(".wz-plus"), 480, 28, ["#FFF6E2", "#D6482F", "#FFD66B", "#287A50", "#376BC0"]); shake(0, 5, 485, 200); close(o.until);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  window.MK_ABRACA_SHOW = { hit: hit, score: score, clear: clear, burst: burst, go: go, IM: IM, HIT: HIT };
})();
