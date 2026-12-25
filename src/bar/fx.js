// 吹牛骰、騙子酒吧的動畫和音效：接在撲克牌的 K.painted() 後面，和上一次的牌局比較。ph 是時間軸演到第幾步（view.js 的 phase）
(function () {
  "use strict";
  var K = window.MK_PK, F = K.fx, X = window.MK_FX, V = window.MK_VIEWS, B = K.bar, SND = K.SND, snd = K.snd, R = Math.random, anim = X.anim, mid = X.mid, calm = X.calm;
  var CN = ["零", "一", "兩", "三", "四", "五", "六", "七", "八", "九", "十"], DN = ["", "一", "二", "三", "四", "五", "六"];
  function num(n) { return n <= 10 ? CN[n] : n < 20 ? "十" + DN2(n - 10) : (n < 30 ? "二" : n < 40 ? "三" : "四") + "十" + (n % 10 ? DN2(n % 10) : ""); }
  function DN2(n) { return n === 2 ? "二" : CN[n]; }
  function $(q) { return document.querySelector(q); }
  function $$(q) { return [].slice.call(document.querySelectorAll(q)); }
  function me() { return window.MK_UI.S().me; }
  function word(k, at, size, ms, len) { F.word("b-" + k, at, size, ms, B.IMG + "w-" + k + ".webp" + B.VER, len); }
  function center(k) { var c = F.tableMid(); return { x: c.x, y: c.y - c.h * (k || 0) }; }
  function inSeat(id, q) { var e = F.seatEl(id); return e && e.querySelector(q); }

  // ═════════ 音效 ═════════
  var noise = X.noise, ping = X.ping;
  function knock(A, at, g) { var k = 0.9 + R() * 0.25; noise(A, at, 0.03, 2400 * k, 1.4, 0.5 * g); ping(A, at, 0.045, 820 * k, 0.16 * g, "triangle"); }
  SND.rattle = function (A) { for (var i = 0; i < 26; i++) knock(A, i * 0.036 + R() * 0.02, 0.35 + R() * 0.5); noise(A, 0.98, 0.09, 380, 0.7, 0.9); ping(A, 0.98, 0.12, 140, 0.5, "sine", 70); };
  SND.lift = function (A) { noise(A, 0, 0.12, 900, 0.7, 0.3); knock(A, 0.05, 0.6); };
  SND.bid = function (A) { noise(A, 0, 0.05, 420, 0.8, 0.7); ping(A, 0, 0.09, 180, 0.42, "sine", 95); ping(A, 0.03, 0.22, 784, 0.12, "triangle"); };
  SND.slam = function (A) { noise(A, 0, 0.5, 130, 0.6, 1.4); ping(A, 0, 0.45, 100, 0.9, "sine", 36); noise(A, 0, 0.09, 1900, 0.6, 0.8); };
  SND.ratchet = function (A) { noise(A, 0, 0.022, 4300, 2, 0.6); ping(A, 0, 0.03, 2300, 0.12); noise(A, 0.035, 0.016, 2700, 2, 0.35); };
  SND.heart = function (A) { ping(A, 0, 0.16, 62, 0.95, "sine", 40); ping(A, 0.17, 0.14, 54, 0.7, "sine", 36); };
  SND.hammer = function (A) { noise(A, 0, 0.03, 3000, 1.4, 1); ping(A, 0, 0.05, 1500, 0.25); ping(A, 0.012, 0.12, 420, 0.18, "triangle", 260); };
  SND.bang = function (A) { noise(A, 0, 0.22, 1300, 0.35, 1.7); ping(A, 0, 0.16, 170, 0.75, "square", 42); noise(A, 0.02, 0.8, 300, 0.4, 0.8); ping(A, 0, 0.7, 70, 0.8, "sine", 28); };
  [1, 2, 3, 4, 5, 6].forEach(function (n) { SND["hit" + n] = function (A) { for (var i = 0; i < n; i++) ping(A, i * 0.05, 0.24, 523 * Math.pow(2, (base + i) / 12 * 2), 0.17, "triangle"); }; });
  var base = 0; // 數到越多，音越高

  // ═════════ 吹牛骰 ═════════
  function cupAt(p, w, ms) { var e = X.add("bx-cup", '<img src="' + B.IMG + "cup.webp" + B.VER + '" alt="">', ms); e.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;--w:" + w + "px"; return e; }
  function shakeCup(P) { // 新的一輪：骰盅搖一搖再掀開
    if (P.step !== "bid") return;
    snd("rattle");
    $$(".kd .cu img").forEach(function (e, i) { anim(e, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (k) { return { transform: "translate(" + (k % 9 ? (k % 2 ? 4 : -4) : 0) + "px," + (k % 9 ? -(k % 3) * 2 : 0) + "px) rotate(" + (k % 9 ? (k % 2 ? 11 : -11) : 0) + "deg)" }; }), { duration: 900, delay: i * 30 }); });
    var dm = $(".dm"); if (!dm || calm) return;
    var p = mid(dm), L = $$(".dm .dz"), w = Math.min(170, Math.max(120, p.h * 2.1)), c = cupAt({ x: p.x, y: p.y - w * 0.16 }, w, 1700), kf = [{ transform: "translate(-50%,-50%) translateY(-60px)", opacity: 0 }, { offset: 0.08, transform: "translate(-50%,-50%)", opacity: 1 }], i;
    for (i = 0; i < 11; i++) kf.push({ offset: 0.1 + i * 0.05, transform: "translate(-50%,-50%) translate(" + (i % 2 ? 1 : -1) * (14 + R() * 12) + "px," + -R() * 13 + "px) rotate(" + (i % 2 ? 1 : -1) * (6 + R() * 7) + "deg)" });
    kf.push({ offset: 0.67, transform: "translate(-50%,-50%)", opacity: 1 }, { offset: 0.76, transform: "translate(-50%,-50%)", opacity: 1, easing: "cubic-bezier(.5,0,.8,.5)" }, { transform: "translate(-50%,-50%) translateY(-" + w * 1.1 + "px) rotate(-16deg)", opacity: 0 });
    anim(c.firstChild, kf, { duration: 1500, fill: "both" });
    L.forEach(function (e, k) { anim(e, [{ opacity: 0, scale: ".7", rotate: (k - 2) * 24 + "deg" }, { offset: 0.8, opacity: 0, scale: ".7", rotate: (k - 2) * 24 + "deg" }, { offset: 0.93, opacity: 1, scale: "1.1", rotate: "0deg" }, { opacity: 1, scale: "1", rotate: "0deg" }], { duration: 1440, fill: "backwards" }); });
    F.later(1120, function () { snd("lift"); });
  }
  K.G.dice = {
    snap: function (P) { return { ph: V.dice.phase(P), hist: P.history.length }; },
    deal: shakeCup,
    fx: function (a, b, P) {
      if (b.hist > a.hist && b.step === "bid") {
        var h = P.history[b.hist - 1], s = F.seatAt(h.by), bn = $(".kd .bn"), who = P.order.indexOf(h.by);
        if (bn) F.fly(bn, { x: s.x, y: s.y, w: 40 }, 340, 0, { fade: true }); F.later(calm ? 0 : 230, function () { snd("bid"); if (bn) { X.ring(mid(bn), 190, "#ffe9b0"); X.spark(mid(bn), 7, 90); } F.shake(1.4); });
        F.pop(inSeat(h.by, ".tg"), 60); X.say(num(h.qty) + "個" + DN[h.face], who);
      }
      if (b.step !== "reveal" || !P.result) return;
      var rv = P.result, L = V.dice.openers(P);
      if (a.step !== "reveal") { var o = F.seatAt(rv.opener), c = F.tableMid(); base = 0; snd("slam"); word("open", rv.opener === me() ? center(0.06) : F.toward(o, 0.45), F.size(0.52), 1150, 1); X.say("開", P.order.indexOf(rv.opener), true); F.later(150, function () { F.shake(6); X.ring(c, c.w * 0.9, "#ff9a5c"); }); }
      for (var k = Math.max(a.step === "reveal" ? a.ph : 0, b.ph - 2) + 1; k <= b.ph; k++) {
        if (k <= L.length) this.open(P, rv, L[k - 1]); else this.verdict(P, rv);
      }
    },
    open: function (P, rv, id) {
      var D = P.allDice[id], n = D.filter(function (v) { return v === rv.bid.face || (rv.wild && v === 1); }).length, own = id === me(), L = own ? $$(".dm .dz") : [].slice.call((F.seatEl(id) || document).querySelectorAll(".ds .dz")), box = own ? $(".dm") : inSeat(id, ".ds");
      snd("lift"); if (box && !own && !calm) { var p = mid(box), w = Math.max(44, p.w * 0.8), c = cupAt({ x: p.x, y: p.y - 6 }, w, 420); anim(c.firstChild, [{ transform: "translate(-50%,-50%)", opacity: 1 }, { transform: "translate(-50%,-50%) translateY(-" + w * 1.1 + "px) rotate(18deg)", opacity: 0 }], { duration: 330, fill: "both", easing: "cubic-bezier(.4,0,.8,.6)" }); }
      L.forEach(function (e, i) { if (e.classList.contains("hit")) anim(e, [{ scale: "1" }, { scale: "1" }, { scale: "1.35" }, { scale: "1" }], { duration: 420, delay: i * 40 }); });
      F.pop(inSeat(id, ".ct"), 120); if (n) F.later(130, function () { snd("hit" + Math.min(6, n)); base += n; var bn = $(".kd .bn b"); F.pulse(bn, 1.3); if (bn && box) for (var i = 0; i < Math.min(5, n); i++) X.spark(mid(bn), 3, 46); });
    },
    verdict: function (P, rv) {
      var ok = rv.count >= rv.bid.qty, c = center(0.2), id = rv.loser, out = !P.counts[id], who = P.order.indexOf(id);
      word(ok ? "real" : "bluff", c, F.size(0.34), 1500, 2); snd(ok ? "full" : "bust"); X.say(ok ? "真的有" : "吹牛", P.order.indexOf(rv.bid.by), true); F.shake(4);
      F.later(1080, function () { var s = F.seatAt(id); F.float("−1 顆", { x: Math.max(62, Math.min(innerWidth - 62, s.x)), y: Math.max(34, s.y - 26) }, "big"); F.pop(inSeat(id, ".tg")); if (id === me()) { snd("lose"); var L = $$(".dm .dz"); anim(L[L.length - 1], [{ translate: "0 0" }, { translate: "0 -8px" }, { translate: "0 0" }], 300); } else if (rv.opener === me() || rv.bid.by === me()) snd("up"); });
      if (out) F.later(1500, function () { word("out", F.toward(F.seatAt(id), 0.6), F.size(0.24), 1200, 2); snd("cover"); X.say("出局", who); });
      var left = P.order.filter(function (x) { return P.counts[x] > 0; }); if (left.length === 1) F.later(2300, function () { F.celebrate("win", left[0], "骰子留到最後"); });
    },
  };

  // ═════════ 騙子酒吧 ═════════
  var TN = { K: "K", Q: "Q", A: "A" };
  K.G.liarbar = {
    snap: function (P) { return { ph: V.liarbar.phase(P), pile: P.pileCount }; },
    deal: function (P) {
      F.deal(); var t = $(".lt-t .pk-c"); if (t) { anim(t, [{ scale: ".05 1", opacity: 0 }, { offset: 0.5, scale: ".05 1.08", opacity: 1 }, { offset: 0.8, scale: "1.12 1.08" }, { scale: "1 1", opacity: 1 }], { duration: 620, delay: 420, fill: "backwards" }); F.later(760, function () { snd("flip"); X.ring(mid(t), mid(t).w * 2); X.say("這輪出 " + TN[P.table], 0); }); }
    },
    fx: function (a, b, P) {
      if (b.step === "play" && b.pile > a.pile && P.last) {
        var id = P.last.by, own = id === me(), s = F.seatAt(id), h = K.tapped, src = own ? Object.keys(h).filter(function (k) { return h[k] && h[k].x; }).map(function (k) { return h[k]; }) : [];
        $$(".lt-p .new").forEach(function (e, i) { F.fly(e, src[i] || { x: s.x, y: s.y, w: 28 }, 300, i * 45, { r: src[i] ? 0 : (i - 1) * 14 }); });
        F.later(calm ? 0 : 270, function () { snd("slap"); F.shake(2); var p = $(".lt-p .pi"); if (p) X.ring(mid(p), 150); }); F.pop(inSeat(id, ".tg"), 60); X.say(num(P.last.n) + "張 " + TN[P.table], P.order.indexOf(id));
      }
      var rv = P.rev, k; if (!rv) return;
      if (b.step === "reveal") {
        if (a.step !== "reveal") { snd("slam"); word("liar", rv.by === me() ? center(0.05) : F.toward(F.seatAt(rv.by), 0.5), F.size(0.37), 1250, 2); X.say("騙子", P.order.indexOf(rv.by), true); F.later(140, function () { F.shake(7); }); }
        for (k = (a.step === "reveal" ? a.ph : 0) + 1; k <= b.ph; k++) { if (k <= rv.cards.length) this.flip(rv, k - 1); else this.told(P, rv); }
      }
      if (b.step === "shot" && P.shots) {
        if (a.step !== "shot") {
          $$(".sg .cy").forEach(function (e) { anim(e, [{ rotate: "60deg" }, { offset: 0.3, rotate: "42deg", easing: "steps(1)" }, { offset: 0.34, rotate: "40deg" }, { offset: 0.62, rotate: "20deg", easing: "steps(1)" }, { offset: 0.66, rotate: "18deg" }, { rotate: "0deg" }], { duration: 700, fill: "backwards" }); });
          [60, 270, 480, 700].forEach(function (t) { F.later(t, function () { snd("ratchet"); }); }); [980, 1520].forEach(function (t) { F.later(t, function () { snd("heart"); $$(".sg .wh").forEach(function (e) { F.pulse(e, 1.06); }); }); });
        }
        for (k = Math.max(a.step === "shot" ? a.ph : 0, b.ph - 3) + 1; k <= b.ph; k++) if (k >= 2) this.fire(P, P.shots[k - 2], k - 2);
      }
    },
    flip: function (rv, i) {
      var e = $$(".rcs .pk-c")[i], c = rv.cards[i]; if (!e) return; anim(e, [{ scale: ".06 1.05" }, { offset: 0.6, scale: "1.12 1.05" }, { scale: "1 1" }], 300); snd("flip"); F.later(140, function () { snd(c.truth ? "up" : "down"); X.ring(mid(e), mid(e).w * 2, c.truth ? "#9df0b4" : "#ff7a5e"); });
    },
    told: function (P, rv) {
      var k = rv.devil ? "devil" : rv.lie ? "lie" : "true"; word(k, center(0.2), F.size(0.34), 1350, 2); snd(rv.devil ? "bomb" : rv.lie ? "bust" : "full"); X.say(rv.devil ? "惡魔牌" : rv.lie ? "說謊" : "是真的", P.order.indexOf(rv.acc), true); F.shake(rv.devil ? 7 : 3);
      rv.shooters.forEach(function (id) { F.pop(inSeat(id, ".tg"), 260); });
    },
    fire: function (P, s, i) {
      var g = $$(".sg")[i], w = g && g.querySelector(".wh"), p = w ? mid(w) : F.tableMid(), many = P.shots.length > 1, who = P.order.indexOf(s.pid);
      if (s.dead) {
        snd("bang"); var f = X.add("pkx-flash", "", 700); anim(f, [{ opacity: 0 }, { offset: 0.08, opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "both" }); F.shake(11); X.spark(p, 46, Math.max(150, p.w)); X.ring(p, p.w * 2.4, "#ffb25c");
        word("bang", { x: p.x, y: p.y }, many ? F.size(0.3) : F.size(0.6), 1500, 1); X.say("砰", who, true); anim(w, [{ translate: "0 0" }, { translate: "0 -16px" }, { translate: "0 0" }], 420); F.later(500, function () { F.pop(inSeat(s.pid, ".tg")); if (s.pid === me()) snd("lose"); });
      } else {
        snd("hammer"); anim(w, [{ translate: "0 0" }, { translate: "0 3px" }, { translate: "0 0" }], 160); word("blank", { x: p.x, y: p.y }, many ? F.size(0.17) : F.size(0.3), 1150, 2); X.say("空包彈", who); F.later(220, function () { if (s.pid === me()) snd("up"); F.pop(inSeat(s.pid, ".tg")); });
      }
      if (i === P.shots.length - 1 && P.alive.length === 1) F.later(1500, function () { F.celebrate("win", P.alive[0], "活到最後"); });
    },
  };
})();
