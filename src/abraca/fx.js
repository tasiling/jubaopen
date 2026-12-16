// 出包魔法師：動畫。比對前後兩次的遊戲狀態，看出發生了什麼再播；全部疊在畫面上面、不擋點擊，
// 也不影響同步和倒數。分頁在背景、剛進房、或手機設定「減少動態效果」時就不播飛行和震動。
(function () {
  var C = window.MK_ABRACA_PARTS, A = window.MK_ABRACA_ASSETS, prev = null, layer = null;
  function still() { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || !document.body.animate; }
  function $(id) { return document.getElementById("wz-p-" + id); }
  function box(el) { return el ? el.getBoundingClientRect() : null; }
  function mid(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function put(html, x, y, w) {
    if (!layer || !layer.isConnected) { layer = document.createElement("div"); layer.className = "wz-fxl"; layer.setAttribute("aria-hidden", "true"); document.body.appendChild(layer); }
    var d = document.createElement("div"); d.innerHTML = html; d = d.firstChild;
    d.style.position = "absolute"; d.style.left = x + "px"; d.style.top = y + "px"; if (w) d.style.width = w + "px";
    layer.appendChild(d); return d;
  }
  function run(el, frames, opt) { // 播完自動收掉
    opt.fill = "both"; var an = el.animate(frames, opt);
    an.onfinish = an.oncancel = function () { if (el.parentNode === layer) layer.removeChild(el); };
    return an;
  }
  function nudge(el, frames, opt) { if (el) el.animate(frames, opt); }

  function snap(S) {
    var P = S.party, o = { gid: S.gid, seq: P.last ? P.last.seq : 0, step: P.step, turn: P.turn, round: P.roundNo, roll: P.roll, used: {}, life: {}, secret: P.secret };
    for (var k = 1; k <= 8; k++) o.used[k] = P.used[k];
    P.order.forEach(function (id) { o.life[id] = P.life[id]; });
    return o;
  }
  // 咒語石從施法的人手上翻開、放大，再飛向目標
  function castStone(k, who, targets, rollMs) {
    var row = $(who), rk = row && row.querySelector(".wz-rack"), r = box(rk); if (!r) return 0;
    var w = 44, x = r.left + r.width / 2 - w / 2, y = r.top + r.height / 2 - 25;
    var s = put(C.stone(k, false, "fly"), x, y, w);
    var flip = 300, hold = 120 + rollMs, go = 420;
    run(s, [{ transform: "rotateY(90deg) scale(.7)", opacity: 0 }, { transform: "rotateY(0) scale(1.35)", opacity: 1, offset: flip / (flip + hold + 200) }, { transform: "scale(1.35)", opacity: 1, offset: (flip + hold) / (flip + hold + 200) }, { transform: "scale(1.1)", opacity: 0 }], { duration: flip + hold + 200, easing: "ease-out" });
    targets.forEach(function (id) {
      var t = $(id), a = box(t && t.querySelector(".wz-av")); if (!a) return; var m = mid(a);
      var g = put(C.glyph(k, "fly"), x - 2, y, 48);
      run(g, [{ transform: "translate(0,0) scale(.5)", opacity: 0 }, { transform: "translate(0,0) scale(1.15)", opacity: 1, offset: .18 }, { transform: "translate(" + (m.x - x - 22) + "px," + (m.y - y - 24) + "px) scale(.95)", opacity: 1, offset: .9 }, { transform: "translate(" + (m.x - x - 22) + "px," + (m.y - y - 24) + "px) scale(1.5)", opacity: 0 }], { duration: go + 80, delay: flip + hold - 60, easing: "cubic-bezier(.5,.05,.6,1)" });
    });
    return flip + hold + (targets.length ? go - 60 : 0);
  }
  function rollDice(n, who) {
    var r = box($(who)); if (!r) return;
    var d = put(C.dice(n, "fly"), r.left + r.width * .22, r.top + r.height / 2 - 34, 60);
    run(d, [{ transform: "translate(-70px,-46px) rotate(-220deg) scale(.5)", opacity: 0 }, { transform: "translate(6px,4px) rotate(14deg) scale(1.15)", opacity: 1, offset: .42 }, { transform: "none", opacity: 1, offset: .58 }, { transform: "none", opacity: 1, offset: .9 }, { transform: "scale(.8)", opacity: 0 }], { duration: 1150, delay: 120, easing: "ease-out" });
  }
  // 生命增減：少掉的愛心先留著，等咒語打到才掉下來；補回的愛心彈出來
  function hearts(id, from, to, delay) {
    var row = $(id), hp = row && row.querySelectorAll(".wz-hp img"); if (!hp || !hp.length) return;
    for (var i = Math.min(from, to); i < Math.max(from, to); i++) {
      var r = box(hp[i]); if (!r) continue;
      if (to < from) {
        var h = put(C.img(A.url("heart-full"), "fly", 24, 22), r.left, r.top, r.width);
        run(h, [{ transform: "none", opacity: 1 }, { transform: "scale(1.5)", opacity: 1, offset: .25 }, { transform: "translate(" + (i % 2 ? 7 : -7) + "px,26px) rotate(" + (i % 2 ? 50 : -50) + "deg)", opacity: 0 }], { duration: 380, delay: delay + (from - 1 - i) * 60, easing: "ease-in" });
      } else nudge(hp[i], [{ transform: "scale(0)" }, { transform: "scale(1.55)", offset: .6 }, { transform: "none" }], { duration: 340, delay: delay + (i - from) * 60, fill: "backwards", easing: "ease-out" });
    }
    var a = box(row.querySelector(".wz-av"));
    var n = put('<span class="wz-num ' + (to < from ? "bad" : "good") + '">' + (to < from ? "−" : "+") + Math.abs(to - from) + "</span>", a.right - 30, a.bottom - 27);
    run(n, [{ transform: "translateY(8px)", opacity: 0 }, { transform: "none", opacity: 1, offset: .25 }, { transform: "translateY(-4px)", opacity: 1, offset: .75 }, { transform: "translateY(-14px)", opacity: 0 }], { duration: 950, delay: delay, easing: "ease-out" });
    if (to < from) nudge(row.querySelector(".wz-av"), [{ transform: "none" }, { transform: "translateX(-4px) rotate(-3deg)" }, { transform: "translateX(4px) rotate(3deg)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 300, delay: delay });
  }
  // 出包：紙片爆炸＋短暫震動
  var SCRAP = ["#3B3A38", "#EF751E", "#FFD66B", "#D6482F", "#FFFDF6", "#5b5750"], CLIP = ["polygon(0 20%,70% 0,100% 80%,30% 100%)", "polygon(50% 0,100% 100%,0 80%)", "polygon(10% 0,100% 30%,80% 100%,0 70%)"];
  function boom(id, k) {
    var row = $(id), r = box(row && row.querySelector(".wz-av")); if (!r) return;
    var m = mid(r), b = put(C.img(A.url("burst"), "fly", 130, 119), m.x - 62, m.y - 58, 124);
    run(b, [{ transform: "scale(.2) rotate(-25deg)", opacity: 0 }, { transform: "scale(1.12) rotate(4deg)", opacity: 1, offset: .3 }, { transform: "scale(1)", opacity: 1, offset: .55 }, { transform: "scale(1.15)", opacity: 0 }], { duration: 640, easing: "ease-out" });
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * Math.PI * 2 + Math.random() * .4, d = 46 + Math.random() * 52, z = 7 + Math.random() * 9;
      var p = put('<i class="wz-scrap" style="background:' + SCRAP[i % SCRAP.length] + ";clip-path:" + CLIP[i % 3] + ";-webkit-clip-path:" + CLIP[i % 3] + ";height:" + z + 'px"></i>', m.x - z / 2, m.y - z / 2, z);
      run(p, [{ transform: "none", opacity: 1 }, { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d * .8 + "px) rotate(" + (Math.random() * 360 - 180) + "deg)", opacity: 1, offset: .6 }, { transform: "translate(" + Math.cos(a) * d * 1.1 + "px," + (Math.sin(a) * d * .8 + 34) + "px) rotate(" + (Math.random() * 540 - 270) + "deg)", opacity: 0 }], { duration: 820, easing: "cubic-bezier(.15,.7,.4,1)" });
    }
    nudge(row, [{ transform: "none" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(2px)" }, { transform: "none" }], { duration: 320 });
    if (k) { var q = box(row.querySelector(".wz-rack")); if (q) { var s = put(C.stone(k, false, "fly no"), q.left + q.width / 2 - 22, q.top + q.height / 2 - 25, 44); run(s, [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.2)", opacity: 1, offset: .2 }, { transform: "scale(1.15) rotate(-4deg)", opacity: 1, offset: .7 }, { transform: "translateY(34px) rotate(26deg) scale(.9)", opacity: 0 }], { duration: 850, easing: "ease-out" }); } }
  }
  function reveal(me) { // 一輪結束：自己的石頭一顆顆翻開
    var row = $(me), st = row && row.querySelectorAll(".wz-rack .wz-st"); if (!st) return;
    for (var i = 0; i < st.length; i++) nudge(st[i], [{ transform: "rotateY(90deg) scale(.9)" }, { transform: "rotateY(0) scale(1.12)", offset: .7 }, { transform: "none" }], { duration: 320, delay: 120 + i * 70, fill: "backwards", easing: "ease-out" });
  }
  function update(S) {
    var P = S.party; if (!P || P.kind !== "abraca") { prev = null; return; }
    var now = snap(S), was = prev; prev = now;
    if (!was || was.gid !== now.gid || now.seq <= was.seq || now.round !== was.round || document.hidden || still()) return;
    if (now.step === "over") A.preloadBig(S.code);
    var k = 0, who = was.turn, d = {}, hit = [], any = false;
    for (var i = 1; i <= 8; i++) if (now.used[i] > was.used[i]) k = i;
    P.order.forEach(function (id) { d[id] = now.life[id] - was.life[id]; if (d[id]) any = true; if (d[id] < 0) hit.push(id); });
    var text = (S.log || []).slice(-3).map(function (l) { return l.text; }), fail = null;
    if (!k) for (i = text.length - 1; i >= 0; i--) if (text[i].indexOf("出包了") > 0) { fail = text[i].match(/沒有 (\d) 號/); break; }
    var delay = 0, rolled = (k === 1 || k === 3 || (fail && fail[1] === "1")) && now.roll;
    if (k) delay = castStone(k, who, hit.filter(function (x) { return x !== who; }), rolled ? 520 : 0);
    else if (fail && d[who] < 0) { boom(who, Number(fail[1])); delay = rolled ? 700 : 260; }
    if (rolled) rollDice(now.roll, who);
    if (any) P.order.forEach(function (id) { if (d[id]) hearts(id, was.life[id], now.life[id], delay); });
    if (now.step !== was.step && now.step !== "turn") reveal(S.me);
  }
  window.MK_ABRACA_FX = { update: update, reset: function () { prev = null; if (layer) { layer.remove(); layer = null; } } };
})();
