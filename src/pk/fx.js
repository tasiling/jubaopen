// 撲克牌系列的回饋：發牌、出牌飛到桌上、大字、音效、報牌聲、籌碼移動、滑動選牌、往上滑出牌
// 每次畫完畫面呼叫 painted()，和上一次的牌局比較（引擎的 mv 是剛剛發生的動作，編號 n 每次加一），找出該播什麼
(function () {
  "use strict";
  var K = window.MK_PK, X = window.MK_FX, V = window.MK_VIEWS, calm = X.calm, IMG = K.IMG, VER = K.VER;
  function U() { return window.MK_UI; }
  function $(q) { return document.querySelector(q); }
  function $$(q) { return [].slice.call(document.querySelectorAll(q)); }
  var mid = X.mid, anim = X.anim, add = X.add, T = [];
  function later(ms, f) { T.push(setTimeout(f, ms)); }
  function stopAll() { T.forEach(clearTimeout); T = []; }
  function seatEl(id) { return $$(".pt-seat").filter(function (e) { return e.getAttribute("data-id") === id; })[0]; }
  function seatAt(id) { var e = seatEl(id), f = e && (e.querySelector(".pf") || e); return f ? mid(f) : tableMid(); }
  function tableMid() { var e = $(".ptb"); return e ? mid(e) : { x: innerWidth / 2, y: innerHeight * 0.4, w: 300, h: 300 }; }
  function idx(P, id) { return Math.max(0, (P.seats || P.players || []).indexOf(id)); }
  function say(t, who, strong) { X.say(t, who, strong); }

  // ═════════ 音效 ═════════
  var noise = X.noise, ping = X.ping, R = Math.random;
  function clink(A, at, g) { var k = 0.95 + R() * 0.12; ping(A, at, 0.09, 3150 * k, 0.13 * g); ping(A, at, 0.06, 4720 * k, 0.08 * g); noise(A, at, 0.02, 6200, 1.2, 0.16 * g); }
  function slap(A, at, g) { noise(A, at, 0.05, 1500, 0.7, 0.8 * g); noise(A, at, 0.022, 5200, 1, 0.34 * g); ping(A, at, 0.08, 165, 0.36 * g, "sine", 85); }
  function swish(A, at, g) { noise(A, at, 0.045, 2500 + R() * 900, 0.9, 0.26 * g); }
  function boom(A, at, g) { noise(A, at, 0.95, 95, 0.6, 1.5 * g); ping(A, at, 0.9, 92, 0.9 * g, "sine", 27); noise(A, at, 0.24, 850, 0.5, 0.75 * g); }
  function run(A, at, L, gap, len, g, ty) { L.forEach(function (f, i) { ping(A, at + i * gap, len, f, g, ty || "triangle"); }); }
  // 全場歡呼：三段頻帶的雜訊慢慢湧上來再退掉（共用的 noise 只會由大變小，做不出這種起伏）
  var crowd = null;
  function roar(A, at, len, g) {
    var c = A.c, t0 = A.t + at;
    if (!crowd) { crowd = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); var d = crowd.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }
    [[720, 0.7, 1], [1650, 0.9, 0.62], [3100, 1.2, 0.3]].forEach(function (b) {
      var s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), top = Math.max(0.0002, g * b[2] * A.v);
      s.buffer = crowd; s.loop = true; f.type = "bandpass"; f.Q.value = b[1]; f.frequency.setValueAtTime(b[0] * 0.8, t0); f.frequency.linearRampToValueAtTime(b[0] * 1.18, t0 + len * 0.45);
      a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(top, t0 + len * 0.16); a.gain.setValueAtTime(top, t0 + len * 0.55); a.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      s.connect(f); f.connect(a); a.connect(c.destination); s.start(t0, R()); s.stop(t0 + len + 0.05);
    });
  }
  var SND = {
    pick: function (A) { noise(A, 0, 0.016, 3800, 1.2, 0.26); ping(A, 0, 0.025, 1900, 0.04); },
    slap: function (A) { slap(A, 0, 0.9); },
    play: function (A) { slap(A, 0, 1); },
    play5: function (A) { for (var i = 0; i < 4; i++) swish(A, i * 0.03, 0.8); slap(A, 0.1, 1.15); },
    bomb: function (A) { slap(A, 0, 1); boom(A, 0.04, 1); run(A, 0.25, [392, 523, 784], 0.09, 0.5, 0.18); },
    pass: function (A) { ping(A, 0, 0.07, 235, 0.32, "sine", 140); noise(A, 0, 0.03, 700, 1, 0.2); ping(A, 0.12, 0.07, 220, 0.28, "sine", 130); noise(A, 0.12, 0.03, 700, 1, 0.18); },
    deal: function (A) { for (var i = 0; i < 13; i++) swish(A, i * 0.055, 0.9); slap(A, 0.74, 0.5); },
    deal3: function (A) { for (var i = 0; i < 4; i++) swish(A, i * 0.04, 0.9); },
    flip: function (A) { swish(A, 0, 1.1); slap(A, 0.07, 0.55); },
    alarm: function (A) { [880, 1175, 880, 1175].forEach(function (f, i) { ping(A, i * 0.13, 0.13, f, 0.2, "triangle"); }); },
    sweep: function (A) { noise(A, 0, 0.22, 1300, 0.6, 0.28); swish(A, 0.05, 0.8); },
    eat: function (A) { slap(A, 0, 0.7); run(A, 0.05, [784, 1047, 1319], 0.055, 0.28, 0.14); },
    coin: function (A) { slap(A, 0, 0.6); run(A, 0.04, [988, 1319, 1760], 0.06, 0.4, 0.17); for (var i = 0; i < 6; i++) clink(A, 0.18 + i * 0.05, 0.8); },
    cover: function (A) { swish(A, 0, 0.8); ping(A, 0.05, 0.2, 130, 0.45, "sine", 70); noise(A, 0.05, 0.06, 500, 0.8, 0.4); },
    full: function (A) { run(A, 0, [523, 659, 784, 1047], 0.07, 0.4, 0.16); },
    chip: function (A) { clink(A, 0, 1); clink(A, 0.05, 0.7); },
    chips: function (A) { for (var i = 0; i < 7; i++) clink(A, i * 0.045 + R() * 0.02, 0.9); },
    pot: function (A) { for (var i = 0; i < 16; i++) clink(A, i * 0.04 + R() * 0.025, 1); run(A, 0.1, [523, 659, 784, 1047], 0.08, 0.5, 0.15); },
    allin: function (A) { for (var i = 0; i < 12; i++) clink(A, i * 0.035, 1.1); boom(A, 0.12, 0.7); run(A, 0.2, [330, 415, 494, 659], 0.09, 0.6, 0.17); },
    gun: function (A) { noise(A, 0, 0.15, 1500, 0.4, 1.5); ping(A, 0, 0.13, 190, 0.6, "square", 48); noise(A, 0.03, 0.42, 520, 0.5, 0.42); },
    roll: function (A) { for (var i = 0; i < 9; i++) { noise(A, i * 0.045, 0.05, 240, 0.8, 0.16 + i * 0.035); ping(A, i * 0.045, 0.05, 150 + i * 9, 0.09 + i * 0.012, "sine"); } },
    up: function (A) { run(A, 0, [659, 880], 0.08, 0.3, 0.15); },
    down: function (A) { run(A, 0, [330, 262], 0.1, 0.3, 0.16); },
    win: function (A) { run(A, 0, [523, 659, 784, 1047, 1319, 1568], 0.09, 0.55, 0.2); ping(A, 0, 0.7, 131, 0.35, "sine", 98); for (var i = 0; i < 14; i++) clink(A, 0.55 + i * 0.06, 0.8); },
    lose: function (A) { run(A, 0, [392, 330, 262], 0.17, 0.5, 0.2); },
    // 十三支全壘打：球棒打中球的脆響、球飛出去的哨音、全場歡呼和掌聲，再接一段往上衝的號角
    homer: function (A) {
      noise(A, 0, 0.03, 2700, 0.8, 1.15); ping(A, 0, 0.07, 1180, 0.42, "triangle", 610); ping(A, 0, 0.17, 215, 0.6, "sine", 88);
      ping(A, 0.04, 0.42, 560, 0.17, "sine", 2400);
      roar(A, 0.05, 1.8, 0.85);
      for (var i = 0; i < 14; i++) noise(A, 0.35 + R() * 1.1, 0.03, 2000 + R() * 1700, 1.6, 0.14);
      [[523, 0.22, 0.15], [659, 0.33, 0.15], [784, 0.44, 0.17]].forEach(function (n) { ping(A, n[1], n[2], n[0], 0.14, "sawtooth"); ping(A, n[1], n[2], n[0], 0.13, "triangle"); });
      [[1047, 0.14], [1319, 0.085], [784, 0.075]].forEach(function (n) { ping(A, 0.57, 1, n[0], n[1], "sawtooth"); }); ping(A, 0.57, 1, 1047, 0.13, "triangle"); ping(A, 0.57, 0.95, 131, 0.3, "sine", 98);
    },
    bust: function (A) { ping(A, 0, 0.5, 300, 0.32, "sawtooth", 70); noise(A, 0, 0.3, 300, 0.6, 0.6); },
  };
  function snd(k) { if (window.MK_MJLOG) MK_MJLOG.push([Date.now(), k]); var A = X.au(); if (A && SND[k]) try { SND[k](A); } catch (e) { K.err = String(e); } }
  K.snd = snd; K.SND = SND;

  // ═════════ 動畫零件 ═════════
  // 牌從 from 飛到畫面上現在的位置（用 translate、scale、rotate，不動到它本來的 transform）
  function fly(el, from, ms, delay, o) {
    if (!el || !from) return; o = o || {}; var t = mid(el), k = Math.max(0.2, (from.w || t.w) / Math.max(1, t.w));
    return anim(el, [{ translate: from.x - t.x + "px " + (from.y - t.y) + "px", scale: String(o.k || k), rotate: (o.r || 0) + "deg", opacity: o.fade ? 0 : 1, easing: "cubic-bezier(.2,.7,.35,1)" }, { offset: 0.72, translate: (from.x - t.x) * 0.03 + "px " + ((from.y - t.y) * 0.03 - t.h * 0.12) + "px", scale: "1.13", rotate: "0deg", opacity: 1, easing: "cubic-bezier(.6,0,1,.7)" }, { translate: "0px 0px", scale: "1", rotate: "0deg", opacity: 1 }], { duration: ms || 260, delay: delay || 0, fill: "backwards" });
  }
  // 桌上已經沒有的牌（被吃走的、翻開的）：另外畫一張來飛
  function ghost(c, p, cls) { var g = add("pkx-g", K.pc(c, cls || ""), 6000); g.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;--cw:" + p.w + "px"; return g; }
  function move(g, a, b, ms, delay, kf) { return anim(g, [{ transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px) scale(" + (a.w / b.w || 1) + ")", opacity: 1 }].concat(kf || [], [{ transform: "none", opacity: 1 }]), { duration: ms, delay: delay || 0, fill: "both", easing: "cubic-bezier(.3,.7,.35,1)" }); }
  function shake(px) { X.shake(px, ".ptb"); }
  function pulse(el, k) { anim(el, [{ scale: "1" }, { scale: String(k || 1.25) }, { scale: "1" }], 380); }
  var WIDE = { 1: 1, 2: 1.69, 3: 2.39 }, LEN = { win: 1, sflush: 3, last: 3, homer: 3, dragon: 3, flush3: 3, straight3: 3, pairs6: 3, bj: 3, half: 3, face5: 3 };
  // 大字：at 是出現的位置，size 是字高
  function word(k, at, size, ms, src, len) { // src、len：別的遊戲包自己的大字圖和字數
    var w = WIDE[len || LEN[k] || 2]; size = Math.min(size, (innerWidth * 0.86) / w); ms = ms || 1050;
    var hw = (size * w) / 2 + 6, x = Math.max(hw, Math.min(innerWidth - hw, at.x)), y = at.y, e = add("mjx-w pkw " + k, '<i></i><img src="' + (src || IMG + "pw-" + k + ".webp" + VER) + '" alt="">', ms + 60);
    e.style.cssText = "left:" + x + "px;top:" + y + "px;--s:" + size + "px;--w:" + w;
    if (calm) return;
    anim(e.lastChild, [{ transform: "translate(-50%,-50%) scale(2.5) rotate(-7deg)", opacity: 0, easing: "cubic-bezier(.5,0,.9,.4)" }, { offset: 0.14, transform: "translate(-50%,-50%) scale(.88) rotate(2deg)", opacity: 1 }, { offset: 0.21, transform: "translate(-50%,-50%) scale(1.06)" }, { offset: 0.27, transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { offset: 0.78, transform: "translate(-50%,-50%) scale(1.02)", opacity: 1 }, { transform: "translate(-50%,-80%) scale(.92)", opacity: 0 }], { duration: ms, fill: "both" });
    setTimeout(function () { X.ring({ x: x, y: y }, size * w * 1.25, "#ffd76a"); X.spark({ x: x, y: y }, 16, size * w * 0.6); }, ms * 0.13);
  }
  function toward(p, k) { var c = tableMid(); return { x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }; }
  function size(k) { var t = tableMid(); return Math.min(170, Math.max(74, Math.min(t.w, t.h) * k)); }
  // 全畫面的贏牌：光芒、大字、頭像
  function celebrate(k, id, txt) {
    $$(".mjx-w.pkw, .pkx-hole").forEach(function (e) { e.remove(); }); snd(k === "homer" ? "homer" : "win"); var w = WIDE[LEN[k] || 2], e = add("mjx-hu pkhu" + (calm ? " calm" : ""), '<div class="ry"></div><div class="fl"></div><img class="wd" style="--w:' + w + '" src="' + IMG + "pw-" + k + ".webp" + VER + '" alt=""><div class="wn">' + K.face(id) + "<b>" + K.N(id) + (txt ? "<small>" + txt + "</small>" : "") + "</b></div>", 2300);
    e.addEventListener("pointerdown", function () { e.remove(); }); if (!calm) setTimeout(function () { X.spark({ x: innerWidth / 2, y: innerHeight * 0.38 }, 44, Math.min(innerWidth, 620) * 0.6); }, 260);
  }
  function float(txt, p, cls) { var e = add("pkx-n " + (cls || ""), txt, 1500); e.style.cssText = "left:" + p.x + "px;top:" + p.y + "px"; anim(e, [{ transform: "translate(-50%,-20%) scale(.5)", opacity: 0 }, { offset: 0.18, transform: "translate(-50%,-60%) scale(1.2)", opacity: 1 }, { offset: 0.7, transform: "translate(-50%,-110%) scale(1)", opacity: 1 }, { transform: "translate(-50%,-170%) scale(1)", opacity: 0 }], { duration: 1450, fill: "both" }); }
  // 籌碼從 a 飛到 b
  function coins(a, b, n, c, delay) { if (calm) return; for (var i = 0; i < n; i++) (function (i) { later((delay || 0) + i * 45, function () { var g = add("pkx-c", "", 700); g.style.cssText = "left:" + b.x + "px;top:" + b.y + "px;--c:" + (c != null ? c : i % 5); anim(g, [{ transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px) translate(-50%,-50%) scale(.9)", opacity: 1 }, { offset: 0.5, transform: "translate(" + ((a.x - b.x) * 0.45 + (R() - 0.5) * 30) + "px," + ((a.y - b.y) * 0.45 - 34) + "px) translate(-50%,-50%) scale(1.25)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(.8)", opacity: 0.2 }], { duration: 430, fill: "both", easing: "cubic-bezier(.4,.1,.6,1)" }); }); })(i); }
  function pop(el, delay) { anim(el, [{ scale: ".4", opacity: 0 }, { offset: 0.6, scale: "1.15", opacity: 1 }, { scale: "1", opacity: 1 }], { duration: 300, delay: delay || 0, fill: "backwards" }); }
  // 新的一局：手牌一張張發下來，別人的牌扇展開
  function deal(quiet) {
    if (!quiet) snd("deal");
    $$(".pk-hand .pk-c, .pk-two .pk-c, .pk-few .pk-c").forEach(function (e, i) { anim(e, [{ translate: "0px -90px", rotate: "14deg", opacity: 0 }, { offset: 0.75, translate: "0px 4px", rotate: "0deg", opacity: 1 }, { translate: "0px 0px", opacity: 1 }], { duration: 330, delay: 60 + i * 52, fill: "backwards", easing: "cubic-bezier(.3,.8,.4,1)" }); });
    $$(".pt-seat .fan, .pt-seat .hk").forEach(function (e, i) { anim(e, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(-20% -20% -20% -20%)" }], { duration: 620, delay: 80 + i * 60, fill: "backwards" }); });
  }
  function fresh(id) { var h = K.tapped, on = id === U().S().me && Date.now() - (h.at || 0) < 5000; return function (c) { return on && h[c] ? h[c] : null; }; }

  // ═════════ 各遊戲 ═════════
  var CR = { 1: "A", 2: "老二", 11: "J", 12: "Q", 13: "K" }, NUM = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  function rw(c, two) { var r = K.rk(c); return r === 2 && !two ? "二" : CR[r] || NUM[r]; }
  var G = {
    big2: {
      snap: function (P) { return { cnt: Object.assign({}, P.counts) }; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id);
        if (b.step === "roundEnd" && a.step !== "roundEnd") { var win = P.roundEnd.win; if (m && m.n !== a.mv) this.land(P, m, []); later(420, function () { celebrate("win", win, "+" + P.roundEnd.gain + " 分"); say(win === U().S().me ? "你贏了" : "贏了", w, true); }); $$(".pt-seat .dl, .pt-seat .lf, .pt-mid.end").forEach(function (e) { pop(e, 2300); }); return; }
        if (!m || m.n === a.mv) return;
        if (m.a === "pass") { var tg = seatEl(id); pop(tg && tg.querySelector(".tg")); snd("pass"); say("過", w); }
        else this.land(P, m, $$(".pt-pile .now .pk-c"));
        if (!P.table && a.table) snd("sweep");
      },
      land: function (P, m, L) {
        var id = m.by, src = fresh(id), from = seatAt(id), big = m.kind === "quads" || m.kind === "sflush", w = P.seats.indexOf(id), five = m.cards && m.cards.length === 5;
        L.forEach(function (e, i) { var p = src(e.getAttribute("data-c")); fly(e, p || { x: from.x, y: from.y, w: 26 }, 270, i * 26, { r: p ? 0 : (i - 2) * 9 }); });
        later(calm ? 0 : 235, function () { snd(big ? "bomb" : five ? "play5" : "play"); shake(big ? 8 : five ? 3 : 1.6); var c = $(".pt-pile .now"); if (c) { var p = mid(c); X.ring(p, Math.max(120, p.w * 1.2)); X.spark(p, big ? 40 : five ? 14 : 6, big ? 220 : 90); } });
        var c0 = m.cards ? m.cards[m.cards.length - 1] : "", t = { single: rw(c0, true), pair: "一對" + rw(c0, true), straight: "順子", house: "葫蘆", quads: "鐵支", sflush: "同花順" }[m.kind];
        if (five) later(big ? 200 : 260, function () { var c = tableMid(); word(m.kind, { x: c.x, y: c.y - c.h * 0.17 }, size(big ? 0.4 : 0.3), big ? 1500 : 1050); });
        if (big) { var f = add("pkx-flash", "", 700); anim(f, [{ opacity: 0 }, { offset: 0.2, opacity: 0.9 }, { opacity: 0 }], { duration: 650, delay: 200, fill: "both" }); }
        say(t, w, five);
        if (m.left === 1) later(five ? 1300 : 700, function () { var s = seatAt(id); snd("alarm"); word("last", toward(s, 0.62), size(0.2), 1200); say("剩一張", w, true); });
      },
    },
    sevens: {
      snap: function () { return {}; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id);
        if (m && m.n !== a.mv && m.a === "play") {
          var e = $('.sv .pk-c[data-c="' + m.card + '"]'), p = fresh(id)(m.card), s = seatAt(id); fly(e, p || { x: s.x, y: s.y, w: 26 }, 270); later(calm ? 0 : 240, function () { if (e) { var t = mid(e); snd("play"); X.ring(t, t.w * 3.2); X.spark(t, 6, 60); } });
          say({ S: "黑桃", H: "紅心", D: "方塊", C: "梅花" }[m.card.charAt(0)] + rw(m.card), w);
          var R0 = P.rows[m.card.charAt(0)]; if (R0 && R0[0] === 1 && R0[1] === 13) later(420, function () { snd("full"); $$(".sv-r.s" + m.card.charAt(0) + " .pk-c").forEach(function (x, i) { anim(x, [{ translate: "0 0" }, { translate: "0 -9px" }, { translate: "0 0" }], { duration: 320, delay: i * 34 }); }); });
        } else if (m && m.n !== a.mv && m.a === "cover") {
          var q = seatEl(id), cv = q && q.querySelector(".cv"), at = cv ? mid(cv) : seatAt(id), own = id === U().S().me, h = K.tapped, fr = own ? Object.keys(h).filter(function (k) { return h[k] && h[k].x; }).map(function (k) { return h[k]; })[0] : null;
          var g = ghost("back", { x: at.x, y: at.y, w: 24 }); move(g, fr || seatAt(id), { x: at.x, y: at.y, w: 24 }, 360); later(370, function () { g.remove(); snd("cover"); pulse(cv, 1.35); });
          later(120, function () { word("cover", toward(seatAt(id), 0.58), size(own ? 0.3 : 0.22), 1000); }); say("蓋牌", w, true);
        }
        if (b.step === "roundEnd" && a.step !== "roundEnd") { var least = P.seats.slice().sort(function (x, y) { return P.roundEnd.pen[x] - P.roundEnd.pen[y]; })[0]; $$(".pt-seat .dl, .pt-seat .lf").forEach(function (e, i) { pop(e, 500 + i * 120); }); later(700, function () { snd("flip"); }); later(1700, function () { celebrate("win", least, P.roundEnd.pen[least] ? "只蓋 " + P.roundEnd.pen[least] + " 點" : "一張都沒蓋"); }); }
      },
    },
    fishing: {
      snap: function () { var o = {}; $$(".sea .pk-c[data-c]").forEach(function (e) { o[e.getAttribute("data-c")] = mid(e); }); return { sea: o }; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id), t = 0, self = this, src = fresh(id);
        if (m && m.n !== a.mv && m.ev) m.ev.forEach(function (ev) {
          if (ev.k === "open") { var o = $(".flp .pk-c"), dk = $(".deck"); if (o && dk) fly(o, mid(dk), 330, t); later(t + 260, function () { snd("flip"); }); t += 400; return; }
          var play = ev.k === "play", dk2 = $(".deck"), from = play ? src(ev.card) || { x: seatAt(id).x, y: seatAt(id).y, w: 30 } : dk2 ? mid(dk2.querySelector(".pk-c")) : tableMid();
          if (ev.take) {
            var at = a.sea[ev.take] || b.sea[ev.take] || tableMid(), wn = seatEl(id) && seatEl(id).querySelector(".wn"), end = wn && mid(wn).w > 4 ? mid(wn) : seatAt(id); end = { x: end.x, y: end.y, w: 20 };
            self.eat(ev, at, from, end, t, w, play); t += 1080;
          } else {
            var el = $('.sea .pk-c[data-c="' + ev.card + '"]'); if (el) fly(el, from, play ? 270 : 420, t, { k: null }); later(t + (play ? 240 : 380), function () { snd(play ? "play" : "flip"); if (el) X.ring(mid(el), mid(el).w * 2.4); }); t += play ? 480 : 560;
          }
        });
        if (b.step === "roundEnd" && a.step !== "roundEnd") { var top = P.seats.slice().sort(function (x, y) { return P.roundEnd.pts[y] - P.roundEnd.pts[x]; })[0]; $$(".pt-seat .dl").forEach(function (e, i) { pop(e, t + 300 + i * 120); }); later(t + 900, function () { celebrate("win", top, P.roundEnd.pts[top] + " 分"); }); }
      },
      eat: function (ev, at, from, end, t, w, play) {
        later(t, function () {
          var g2 = ghost(ev.take, at), g1 = ghost(ev.card, { x: at.x + at.w * 0.3, y: at.y + at.w * 0.22, w: at.w }), b1 = { x: at.x + at.w * 0.3, y: at.y + at.w * 0.22, w: at.w };
          move(g1, from, b1, play ? 260 : 380); var t1 = calm ? 0 : play ? 250 : 370;
          later(t1, function () { snd(ev.pts ? (ev.pts >= 20 ? "coin" : "eat") : "play"); X.ring(b1, at.w * 3); X.spark(b1, ev.pts ? 12 : 5, at.w * 1.6); shake(ev.pts >= 20 ? 3 : 1.4); if (ev.pts) float("+" + ev.pts, { x: b1.x, y: b1.y - at.w * 0.8 }, ev.pts >= 20 ? "big" : ""); say("吃", w, ev.pts >= 20); });
          later(t1 + 400, function () { [g1, g2].forEach(function (g) { var r = { x: parseFloat(g.style.left), y: parseFloat(g.style.top), w: at.w }; anim(g, [{ transform: "none", opacity: 1 }, { transform: "translate(" + (end.x - r.x) + "px," + (end.y - r.y) + "px) scale(" + end.w / r.w + ")", opacity: 0.5 }], { duration: 300, fill: "both", easing: "cubic-bezier(.5,0,.8,.6)" }); setTimeout(function () { g.remove(); }, calm ? 0 : 310); }); });
        });
      },
    },
    chinese: {
      snap: function (P) { return { ready: Object.assign({}, P.ready) }; },
      fx: function (a, b, P) {
        P.seats.forEach(function (id) { if (b.ready[id] && !a.ready[id] && b.step === "arrange") { snd(id === U().S().me ? "up" : "chip"); var e = seatEl(id); pop(e && e.querySelector(".tg")); if (id !== U().S().me) say("排好了", P.seats.indexOf(id)); } });
        if (b.step === "reveal" && a.step !== "reveal") cpShow(P);
      },
    },
    holdem: {
      snap: function (P) { var p = {}; $$(".pt-seat .bt").forEach(function (e) { var s = e.closest(".pt-seat"); p[s.getAttribute("data-id")] = mid(e); }); return { n: P.board.length, bet: Object.assign({}, P.bet), bp: p, show: !!P.show, pot: P.pot }; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id), me = U().S().me, d = 0;
        if (m && m.n !== a.mv) {
          var e = seatEl(id), bt = e && e.querySelector(".bt"), f = seatAt(id), to = bt ? mid(bt) : null; pop(e && e.querySelector(".tg"));
          if (m.a === "allin") { snd("allin"); coins(f, to || potAt(), 9, 4); later(120, function () { word("allin", toward(f, 0.45), size(0.42), 1200); shake(6); }); say("全下", w, true); d = 1150; }
          else if (m.a === "raise") { snd("chips"); coins(f, to || potAt(), 5); say("加注", w, true); d = 250; }
          else if (m.a === "call") { snd("chip"); coins(f, to || potAt(), 3); say("跟注", w); d = 200; }
          else if (m.a === "check") { snd("pass"); say("過牌", w); }
          else if (m.a === "fold") { snd("sweep"); say("棄牌", w); if (id !== me) for (var i = 0; i < 2; i++) { var c = potAt(), g = ghost("back", { x: f.x + i * 8, y: f.y, w: 24 }); anim(g, [{ transform: "none", opacity: 1 }, { transform: "translate(" + (c.x - f.x) * 0.55 + "px," + (c.y - f.y) * 0.55 + "px) rotate(" + (i ? 150 : 100) + "deg) scale(.8)", opacity: 0 }], { duration: 420, fill: "both" }); setTimeout(function (g) { g.remove(); }, 440, g); } }
          if (bt) pop(bt, 200);
        }
        if (b.n !== a.n || (b.show && !a.show)) { // 這一圈下注結束：籌碼收進底池，再翻公牌
          Object.keys(a.bp).forEach(function (k) { if (a.bet[k]) coins(a.bp[k], potAt(), 3, null, d); }); if (Object.keys(a.bet).some(function (k) { return a.bet[k]; })) later(d + 60, function () { snd("chips"); pulse($(".pot"), 1.18); });
          var S0 = d + 480, L = $$(".hb .bd .pk-c:not(.slot)"); for (var j = a.n; j < b.n; j++) (function (el, k) { if (!el) return; var c0 = potAt(); anim(el, [{ translate: (c0.x - mid(el).x) * 0.4 + "px -70px", scale: "0.1 1", opacity: 0 }, { offset: 0.55, translate: "0px -10px", scale: "0.12 1.06", opacity: 1 }, { translate: "0px 0px", scale: "1 1", opacity: 1 }], { duration: 380, delay: S0 + k * 210, fill: "backwards" }); later(S0 + k * 210 + 200, function () { snd("flip"); }); })(L[j], j - a.n);
          if (b.n > a.n) { say({ 3: "翻牌", 4: "轉牌", 5: "河牌" }[b.n] || "", 0); d = S0 + (b.n - a.n) * 210 + 200; }
        }
        if (b.show && !a.show) {
          var W = Object.keys(P.show.won), top = W.sort(function (x, y) { return P.show.won[y] - P.show.won[x]; })[0], hd = P.show.hands[top], kk = hd && ["", "pair", "twopair", "trips", "straight", "flush", "house", "quads", "sflush"][hd.k]; d += 200;
          $$(".hk.up .pk-c").forEach(function (e, i) { anim(e, [{ scale: "0.05 1", opacity: 0 }, { scale: "1 1", opacity: 1 }], { duration: 260, delay: d + Math.floor(i / 2) * 160, fill: "backwards" }); }); if (hd) later(d, function () { snd("flip"); });
          $$(".pt-seat .dl").forEach(function (e) { pop(e, d + 900); });
          later(d + (hd ? 750 : 100), function () { var s = seatAt(top), c = potAt(); if (kk) { word(kk, { x: c.x, y: c.y - 6 }, size(0.34), 1400); say(hd.cat, P.seats.indexOf(top), true); } W.forEach(function (x) { coins(c, seatAt(x), 10); }); snd("pot"); X.spark(s, 20, 110); pulse(seatEl(top) && seatEl(top).querySelector(".pf"), 1.3); });
          if (top === me && P.show.won[me] >= 100) later(d + (hd ? 2100 : 500), function () { celebrate("win", me, "+" + P.show.won[me]); });
        }
      },
    },
    bank: {
      snap: function (P) { var h = {}; Object.keys(P.hands).forEach(function (k) { h[k] = P.hands[k].length; }); return { h: h, bk: P.bankHand.length, open: P.bankHand.indexOf("back") < 0 && P.bankHand.length > 0, bets: Object.assign({}, P.bets) }; },
      fx: function (a, b, P) {
        var me = U().S().me, m = P.mv, bj = P.kind === "blackjack", d = 0, sh = $(".shoe"), from = sh ? mid(sh) : tableMid(), n = 0;
        P.players.forEach(function (id) { if (b.bets[id] && !a.bets[id]) { var e = seatEl(id), t = e && e.querySelector(".bt"); coins(seatAt(id), t ? mid(t) : tableMid(), 3); snd("chip"); pop(t, 260); } });
        var drop = function (el) { if (!el) return; var k = n++; fly(el, { x: from.x, y: from.y, w: from.w }, 330, k * 130, { r: 60 }); later(k * 130 + 250, function () { snd("flip"); }); };
        P.players.forEach(function (id) { // 新發的牌從牌盒飛出來
          var x = a.h[id] || 0, y = b.h[id] || 0, L = id === me ? $$(".pk-few .pk-c") : seatEl(id) ? [].slice.call(seatEl(id).querySelectorAll(".bh .pk-c")) : []; for (var i = x; i < y; i++) drop(L[i]);
        });
        var BL = $$(".bk-c .pk-c:not(.slot)"); for (var i = a.bk; i < b.bk; i++) drop(BL[i]);
        if (b.open && !a.open && a.bk === b.bk) { var k0 = bj ? 1 : 0; anim(BL[k0], [{ scale: "0.05 1" }, { scale: "1 1" }], { duration: 280 }); snd("flip"); }
        d = n * 130 + 330;
        if (m && m.n !== a.mv) {
          var id = m.by, w = P.players.indexOf(id), v = P.vals && P.vals[id], self = id === me, at = self ? handAt() : toward(seatAt(id), 0.75), sz = size(self ? 0.4 : 0.24);
          if (m.a === "bust") { later(d, function () { snd("bust"); word("bust", at, sz, 1200); shake(self ? 5 : 2); }); say("爆牌", w, true); }
          else if (m.a === "stand") { snd("pass"); say("停牌", w); }
          else { say(m.a === "double" ? "加倍" : "要牌", w); if (m.a === "double") snd("chips"); special(v, at, sz, d, w); }
        } else if (b.step === "play" && a.step === "bet") P.players.forEach(function (id) { var v = P.vals && P.vals[id]; if (v && v.bj) special(v, id === me ? handAt() : toward(seatAt(id), 0.75), size(id === me ? 0.4 : 0.24), d, P.players.indexOf(id)); });
        function special(v, at, sz, d, w) { var k = !v ? null : v.bj ? "bj" : bj ? null : { 2: "half", 3: "five", 4: "face5" }[v.rank]; if (k) later(d, function () { snd("full"); word(k, at, sz, 1400); say(v.label, w, true); }); else if (v && bj && v.pts === 21) later(d, function () { snd("full"); say("二十一點", w, true); }); }
        if (b.step === "settle" && a.step !== "settle" && P.result) {
          var c = mid($(".bk") || $(".ptb")), r = P.result.res[me]; $$(".pt-seat .dl").forEach(function (e, i) { pop(e, d + i * 90); }); if (P.bankValue && P.bankValue.bust) { later(d, function () { word("bust", { x: c.x, y: c.y }, size(0.26), 1200); snd("bust"); }); d += 500; }
          later(d + 100, function () { P.players.forEach(function (id) { var x = P.result.res[id]; if (x.delta > 0) coins(c, seatAt(id), 5); else if (x.delta < 0) coins(seatAt(id), c, 4); }); snd("chips"); });
          if (r) later(d + 600, function () { if (r.delta > 0) celebrate("win", me, r.label + " +" + r.delta); else if (r.delta < 0) snd("lose"); else snd("up"); });
        }
      },
    },
  };
  G.blackjack = G.tenhalf = G.bank;
  function potAt() { var e = $(".pot"); return e ? mid(e) : tableMid(); }
  function handAt() { var e = $(".pk-tray"); return e ? { x: mid(e).x, y: e.getBoundingClientRect().top - 30 } : tableMid(); }

  // ═════════ 十三支亮牌 ═════════
  // 時間軸是裁判給的（result.times）：頭道、中道、尾道各比一場，再一槍一槍打、全壘打，最後結算
  function cpShow(P) {
    var Z = K.cpT(P), Rz = P.result, me = U().S().me, best = [], sum = {}, w = function (id) { return P.seats.indexOf(id); };
    K.cpBest(P, best, sum); snd("sweep");
    function phase(v) { var e = $(".rv"); if (e) e.setAttribute("data-ph", v); }
    [["head", "頭道", 3], ["mid", "中道", 5], ["tail", "尾道", 5]].forEach(function (L, i) {
      var t = Z.lane[i], open = t + K.cpOpen(L[2]);
      later(t, function () { phase(i); snd("sweep"); say(L[1], 0, true); var c = tableMid(); word(L[0], { x: c.x, y: c.y - c.h * 0.02 }, size(0.24), 760); });
      for (var j = 0; j < L[2]; j++) (function (j) { later(t + K.cpCard(L[2], j) + 60, function () { snd("flip"); }); })(j);
      if (L[2] === 5) later(t + K.cpCard(5, 3) + 150, function () { snd("roll"); }); // 最後一張開之前的鼓聲
      if (!best[i].length) return;
      var id = best[i][0], cat = Rz.info[id].cats[i], big = cat >= 6 || (i === 0 && cat === 3);
      later(open + 130, function () {
        snd(big ? "bomb" : cat >= 4 ? "full" : "up"); say(P.cats[cat], w(id), true); if (big) shake(6);
        best[i].forEach(function (b) { var e = seatEl(b), q = e && e.querySelector(".l" + i); if (!q) return; var p = mid(q); X.ring(p, Math.max(130, p.w * 1.15)); X.spark(p, big ? 34 : 14, p.w * (big ? 0.9 : 0.6)); });
      });
      // 籌碼：輸的先推到中間，再由贏的收走
      later(open + 430, function () { var c = tableMid(); P.seats.forEach(function (x) { if (sum[x][i] < 0) coins(seatAt(x), c, Math.min(5, 1 - sum[x][i])); }); snd("chips"); });
      later(open + 800, function () { var c = tableMid(); P.seats.forEach(function (x) { if (sum[x][i] > 0) { coins(c, seatAt(x), Math.min(9, 2 + sum[x][i])); pulse(seatEl(x) && seatEl(x).querySelector(".pf"), 1.22); } }); snd(sum[me] && sum[me][i] > 0 ? "coin" : "chips"); });
    });
    P.seats.forEach(function (id) { var sp = Rz.info[id].special; if (sp) later(Z.lane[0] + 500, function () { var e = seatEl(id); word(sp, e ? mid(e) : tableMid(), size(0.22), 1800); snd("full"); say(P.specials[sp].n, w(id), true); }); });
    later(Z.back, function () { phase("e"); snd("sweep"); });
    Object.keys(Rz.pair).filter(function (k) { return Rz.pair[k].gun; }).forEach(function (k, i) {
      var p = Rz.pair[k], who = p.gun, hit = p.gun === p.a ? p.b : p.a;
      later(Z.gun + i * 950, function () {
        var a = seatEl(who), e = seatEl(hit); if (!a || !e) return; var A = seatAt(who), B0 = e.querySelector(".cp-b") || e, r = B0.getBoundingClientRect();
        word("gun", toward(mid(a), 0.8), size(0.26), 900); say("打槍", w(who), true);
        for (var s = 0; s < 3; s++) (function (s) { later(120 + s * 150, function () {
          var x = r.left + r.width * (0.2 + 0.3 * s + R() * 0.1), y = r.top + r.height * (0.25 + 0.25 * ((s * 2) % 3) + R() * 0.1); snd("gun"); shake(4); tracer(A, { x: x, y: y });
          var h = add("pkx-hole", "", 1700); h.style.cssText = "left:" + x + "px;top:" + y + "px"; anim(h, [{ transform: "translate(-50%,-50%) scale(2.4)", opacity: 0 }, { offset: 0.08, transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { offset: 0.8, opacity: 1, transform: "translate(-50%,-50%) scale(1)" }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }], { duration: 1600, fill: "both" });
          X.spark({ x: x, y: y }, 7, 60); anim(B0, [{ translate: "0 0" }, { translate: "6px -3px" }, { translate: "-5px 3px" }, { translate: "0 0" }], 160);
        }); })(s);
      });
    });
    if (Rz.homerun) later(Z.homer, function () { celebrate("homer", Rz.homerun); say("全壘打", w(Rz.homerun), true); });
    // 結算：籌碼從輸家飛到贏家，總分跳上去；這局贏最多的是自己就放大字
    later(Z.end, function () {
      var d = Rz.delta[me] || 0, c = tableMid(), top = Math.max.apply(null, P.seats.map(function (x) { return Rz.delta[x]; }));
      P.seats.forEach(function (x) { var v = Rz.delta[x]; if (v < 0) coins(seatAt(x), c, Math.min(6, 2 - v)); else if (v > 0) coins(c, seatAt(x), Math.min(10, 3 + v), null, 260); count(x, P.score[x] - v, P.score[x]); });
      snd(d > 0 ? "pot" : d < 0 ? "lose" : "chips");
      if (d > 0 && d === top && Rz.homerun !== me) later(750, function () { celebrate("win", me, "+" + d + " 分"); });
    });
    later(Z.end + 760, function () { U().render(); });
  }
  function count(id, a, b) { var e = seatEl(id), q = e && e.querySelector(".pt-who small"); if (!q || a === b || calm) return; for (var i = 1; i <= 12; i++) (function (i) { later(150 + i * 42, function () { q.textContent = Math.round(a + ((b - a) * i) / 12) + " 分"; }); })(i); later(150, function () { anim(q, [{ scale: "1" }, { offset: 0.5, scale: "1.35" }, { scale: "1" }], 620); }); }
  // 子彈的光線：從開槍的人飛到彈孔
  function tracer(a, b) { var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), e = add("pkx-tr", "", 240), rot = "rotate(" + Math.atan2(dy, dx) + "rad)"; e.style.cssText = "left:" + a.x + "px;top:" + a.y + "px;width:" + L * 0.45 + "px"; anim(e, [{ transform: rot + " translateX(0) scaleX(.2)", opacity: 1 }, { transform: rot + " translateX(" + L * 0.55 + "px) scaleX(1)", opacity: 1 }, { transform: rot + " translateX(" + L * 0.9 + "px) scaleX(.1)", opacity: 0 }], { duration: 150, fill: "both" }); X.ring(a, 90, "#ffcf6a"); }

  // 開場的遊戲名稱蓋著整個畫面，等它收起來再發牌，才看得到
  function opening() { var b = document.getElementById("banner"); if (b && b.style.display === "flex") return later(30, opening); fresh0(); }
  function fresh0() { var S = U() && U().S(), P = S && S.party, g = P && G[P.kind]; if (g && g.deal) g.deal(P); else deal(); }

  // ═════════ 和上一次的牌局比較 ═════════
  var last = null, warn = "";
  K.painted = function (S) {
    var P = S && S.party, g = P && G[P.kind];
    if (!g || S.status !== "playing") { if (last) stopAll(); last = null; return; }
    var a = last, b = last = Object.assign({ gid: S.gid, kind: P.kind, round: P.round, step: P.step, turn: P.turn, table: !!P.table, mv: P.mv ? P.mv.n : 0 }, g.snap(P));
    if (!a || a.gid !== b.gid || a.kind !== b.kind) { stopAll(); if (!P.mv && P.round <= 1 && P.step !== "reveal") later(20, opening); return; }
    if (a.round !== b.round) { stopAll(); fresh0(); return; }
    g.fx(a, b, P);
    if (b.turn === S.me && a.turn !== S.me && b.step !== "roundEnd") { warn = ""; pulse($(".pt-seat.me .pf"), 1.3); }
  };
  K.G = G; K.fx = { word: word, fly: fly, ghost: ghost, move: move, seatEl: seatEl, seatAt: seatAt, tableMid: tableMid, toward: toward, size: size, celebrate: celebrate, later: later, stopAll: stopAll, float: float, pop: pop, pulse: pulse, shake: shake, fresh: fresh, deal: deal };
  K.demo = { word: word, celebrate: celebrate, float: float, coins: coins, deal: deal, at: tableMid };
  // 倒數最後 5 秒
  setInterval(function () {
    var s = $(".pt-seat.me .sc.low"); if (!s) return; var n = s.textContent; if (n === warn || Number(n) <= 0) return; warn = n; snd("pick"); X.snd("tick"); anim(s, [{ scale: "1.7" }, { scale: "1" }], 300);
  }, 200);

  // ═════════ 滑動選牌、往上滑出牌 ═════════
  // 手指橫著滑過手牌：經過的牌一起選起來（大老二、十三支）；往上滑超過一張牌的高度放開：打出去
  var D = null;
  function view() { var S = U() && U().S(), P = S && S.party; return P && V[P.kind]; }
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(".pk-hand button.pk-c"); if (!b || !e.isPrimary) return;
    var v = view(), c = b.getAttribute("data-c"); D = { el: b, c: c, v: v, x: e.clientX, y: e.clientY, h: b.offsetHeight, id: e.pointerId, mode: "", seen: {}, on: !(v.sel && v.sel().indexOf(c) >= 0) };
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (!D || e.pointerId !== D.id) return;
    var dx = e.clientX - D.x, dy = e.clientY - D.y;
    if (!D.mode) {
      if (dy < -11 && Math.abs(dx) < -dy * 1.5) { D.mode = "up"; var L = D.v.sel ? D.v.sel() : []; D.set = L.indexOf(D.c) >= 0 ? L.slice() : [D.c]; D.els = D.set.map(function (c) { return $('.pk-hand .pk-c[data-c="' + c + '"]'); }).filter(Boolean); }
      else if (Math.abs(dx) > 12 && D.v.multi) { D.mode = "side"; sweep(D.el); }
      else return;
    }
    if (D.mode === "up") { D.dy = dy; D.els.forEach(function (x) { x.style.translate = dx + "px " + Math.min(6, dy) + "px"; x.classList.toggle("go", dy < -D.h * 0.75); }); }
    else { var t = document.elementFromPoint(e.clientX, e.clientY); t = t && t.closest && t.closest(".pk-hand button.pk-c"); if (t) sweep(t); }
  }, true);
  function sweep(b) { var c = b.getAttribute("data-c"); if (D.seen[c]) return; D.seen[c] = 1; if ((D.v.sel().indexOf(c) >= 0) !== D.on) D.v.click("card", c); }
  function end(e) {
    if (!D || e.pointerId !== D.id) return; var d = D; D = null; if (!d.mode) return;
    var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", stop, true); setTimeout(function () { document.removeEventListener("click", stop, true); }, 60);
    if (d.mode !== "up") return;
    var S = U().S(), P = S.party, go = e.type === "pointerup" && d.dy < -d.h * 0.75;
    if (go && P.kind !== "chinese") { if (d.set.length === 1 && d.v.sel().indexOf(d.c) < 0) { if (d.v.multi) d.v.sel().length = 0; d.v.click("card", d.c); } d.v.click("play"); }
    d.els.forEach(function (x) { var y = x.style.translate; x.style.translate = ""; x.classList.remove("go"); anim(x, [{ translate: y }, { translate: "0px 0px" }], { duration: 190, easing: "ease-out" }); });
  }
  document.addEventListener("pointerup", end, true); document.addEventListener("pointercancel", end, true);
})();
