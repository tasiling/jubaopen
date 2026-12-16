// 出包魔法師：動畫。比對前後兩次的遊戲狀態，看出發生了什麼再播；全部疊在畫面上面、不擋點擊，
// 也不影響同步和倒數。分頁在背景、剛進房、或手機設定「減少動態效果」時就不播飛行和震動。
(function () {
  var C = window.MK_ABRACA_PARTS, A = window.MK_ABRACA_ASSETS, B = window.MK_ABRACA_SHOW, prev = null, layer = null;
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
  // 咒語石從施法的人手上翻開、放大，再從魔杖（自己施法時從上面的紙帶）飛向目標，後面拖著幾張淡掉的影子。at：打到人的時間
  var FLY = 340;
  function castStone(k, who, targets, at, from) {
    var row = $(who), rk = row && row.querySelector(".wz-rack"), r = box(rk); if (!r) return;
    var w = 44, x = r.left + r.width / 2 - w / 2, y = r.top + r.height / 2 - 25, s = put(C.stone(k, false, "fly"), x, y, w), T = targets.length ? at - FLY + 60 : 700;
    run(s, [{ transform: "rotateY(90deg) scale(.7)", opacity: 0 }, { transform: "rotateY(0) scale(1.35)", opacity: 1, offset: 0.35 }, { transform: "scale(1.35)", opacity: 1, offset: 0.8 }, { transform: "scale(.5)", opacity: 0 }], { duration: T, easing: "ease-out" });
    var av = row.querySelector(".wz-av"); nudge(av, [{ transform: "none" }, { transform: "translateX(-5px) rotate(-5deg)", offset: 0.45 }, { transform: "translateX(13px) rotate(7deg) scale(1.1)", offset: 0.72 }, { transform: "none" }], { duration: 460, delay: Math.max(0, at - FLY - 300), easing: "ease-in-out" });
    targets.forEach(function (id) {
      var a = box($(id) && $(id).querySelector(".wz-av")), v = box(av); if (!a || !v) return;
      var m = mid(a), o = (from && from()) || { x: v.right + 2, y: v.top + 10 }, up = Math.abs(m.y - o.y) > 150, mx = (o.x + m.x) / 2 + (up ? 46 : 64), my = (o.y + m.y) / 2 - (up ? 0 : 12);
      var p = function (q, z, d) { return "translate(" + (q[0] - 24) + "px," + (q[1] - 24) + "px) scale(" + z + ") rotate(" + d + "deg)"; };
      for (var n = 3; n >= 0; n--) {
        var g = put('<span class="wz-sht' + (n ? " tr" : "") + '">' + C.glyph(k, "fly") + "</span>", 0, 0, 48), op = n ? 0.42 - n * 0.1 : 1;
        run(g, [{ transform: p([o.x, o.y], 0.5, 0), opacity: 0 }, { transform: p([o.x, o.y], 1.25 - n * 0.14, -8), opacity: op, offset: 0.16 }, { transform: p([mx, my], 1.2 - n * 0.16, -16), opacity: op, offset: 0.6 }, { transform: p([m.x, m.y], 1 - n * 0.16, 4), opacity: op, offset: 0.95 }, { transform: p([m.x, m.y], n ? 0.3 : 1.6, 4), opacity: 0 }], { duration: FLY + 20, delay: at - FLY + n * 26, easing: "cubic-bezier(.4,0,.8,.8)" });
      }
      smack(k, id, at);
    });
  }
  // 打中：那個人身上爆出一圈咒語顏色的紙星芒，整列亮一下
  function smack(k, id, at) {
    var row = $(id), a = box(row.querySelector(".wz-av")), r = box(row), m = mid(a);
    var b = put('<span class="wz-smk">' + B.burst(10, 0.28, "#FFF6E2", B.INK[k][0]) + "</span>", m.x - 40, m.y - 40, 80), l = put('<span class="wz-lit" style="height:' + r.height + "px;--k:" + B.INK[k][0] + '"></span>', r.left, r.top, r.width);
    run(b, [{ transform: "scale(0)", opacity: 1 }, { transform: "scale(1.05) rotate(12deg)", opacity: 1, offset: 0.35 }, { transform: "scale(1.25) rotate(22deg)", opacity: 0 }], { duration: 300, delay: at - 10, easing: "ease-out" });
    run(l, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 900, delay: at, easing: "linear" });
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
    var a = box(hp[hp.length - 1]); // 數字放在愛心右邊，不擋臉上的表情
    var n = put('<span class="wz-num ' + (to < from ? "bad" : "good") + '">' + (to < from ? "−" : "+") + Math.abs(to - from) + "</span>", a.right + 3, a.top - 8);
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
  // ── 看出發生了什麼、排好時間（畫面更新前先算好，分數和表情才不會先露出結果）──
  // play：正在演的事。hit＝誰在哪段時間露出「被打中」的表情；pts＝分數還沒加完的人；job＝等畫面更新後要播的動畫
  var play = { hit: {}, cast: {}, pts: {} }, job = null, timers = [];
  function clock() { return window.performance && performance.now ? performance.now() : Date.now(); }
  function later(fn, ms) { timers.push(setTimeout(fn, Math.max(0, ms))); }
  function repaint() { if (window.MK_UI) MK_UI.render(); }
  function stop() { timers.forEach(clearTimeout); timers = []; play = { hit: {}, cast: {}, pts: {} }; job = null; B.clear(); document.documentElement.style.removeProperty("--wz-endwait"); }
  function nameOf(S, id) { var p = (S.players || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : ""; }
  function plan(S) {
    var P = S.party; if (!P || P.kind !== "abraca") { prev = null; return; }
    var now = snap(S), was = prev; prev = now;
    if (was && (was.gid !== now.gid || now.round !== was.round)) stop();
    if (!was || was.gid !== now.gid || now.seq <= was.seq || now.round !== was.round || document.hidden || still()) return;
    var k = 0, who = was.turn, d = {}, hit = [], any = false, t = clock(), me = S.me;
    delete play.hit[who]; // 輪到他出手了，表情以這次的結果為準
    for (var i = 1; i <= 8; i++) if (now.used[i] > was.used[i]) k = i;
    P.order.forEach(function (id) { d[id] = now.life[id] - was.life[id]; if (d[id]) any = true; if (d[id] < 0) hit.push(id); });
    var text = (S.log || []).slice(-3).map(function (l) { return l.text; }), fail = null;
    if (!k) for (i = text.length - 1; i >= 0; i--) if (text[i].indexOf("出包了") > 0) { fail = text[i].match(/沒有 (\d) 號/); break; }
    var rolled = (k === 1 || k === 3 || (fail && fail[1] === "1")) && now.roll, hurt = k ? hit.filter(function (x) { return x !== who; }) : [];
    var at = k ? (rolled ? 560 : 0) + (hurt.length ? 1060 : 700) : fail && d[who] < 0 ? (rolled ? 700 : 260) : 0; // 打到人的時間點
    job = { k: k, who: who, d: d, was: was, now: now, fail: fail, rolled: rolled, hurt: hurt, at: at, any: any };
    hurt.forEach(function (id) { var end = at + (now.life[id] > 0 ? 1300 : 900); play.hit[id] = [t + at, t + end]; later(repaint, at + 4); later(repaint, end + 4); });
    if (k) { play.cast[who] = [t, t + at - (hurt.length ? 240 : 250)]; later(repaint, at - 236); } // 出手前是施法的姿勢，咒語飛出去後變成得意的表情
    if (k && who === me) { var sub = hurt.length ? "打中 " + (hurt.length > 2 ? "其他所有人" : hurt.map(function (id) { return nameOf(S, id); }).join("、")) + "！" : "施放成功！"; job.mine = { spell: k, role: V().roleOf(me), sub: sub, fly: hurt.length ? at - FLY : 0, until: at + (hurt.length ? 560 : 620) }; }
    var free = at + 620; // 可以開始演得分的時間
    if (hurt.indexOf(me) >= 0) { job.hitAt = Math.max(0, at - B.IM); free = job.hitAt + B.HIT - 100; }
    if (now.step === was.step || now.step === "turn" || !P.result) return;
    // 一輪結束：分數先停在加分前，等星星飛到才一分一分往上跳
    var R = P.result, order = P.order.slice(), m = order.indexOf(me), tick = {}, last = 0; if (m > 0) order = order.slice(m).concat(order.slice(0, m));
    var mine = m >= 0 ? R.gain[me] || 0 : 0, until = 820 + mine * 170 + 210 + 600;
    job.score = { at: free, until: until, stars: [] };
    order.forEach(function (id, n) {
      var g = R.gain[id] || 0, own = id === me && mine > 0, go = free + (own ? 820 : mine ? 1330 + n * 70 : 260 + n * 110), dur = own ? 380 : 240, land = [];
      for (var j = 0; j < g; j++) { var s0 = go + j * (own ? 170 : 110); land.push(t + s0 + dur); tick[s0 + dur] = 1; last = Math.max(last, s0 + dur); job.score.stars.push({ id: id, j: j, at: s0, dur: dur, own: own, slot: (P.pts[id] || 0) - g + j }); }
      var show = own ? free + 620 : go - 160; tick[show] = 1; last = Math.max(last, show); play.pts[id] = { from: (P.pts[id] || 0) - g, land: land, show: t + show };
    });
    Object.keys(tick).forEach(function (x) { later(repaint, Number(x) + 3); });
    var end = Math.max(last + 350, mine ? free + until + 260 : 0); later(function () { play.pts = {}; repaint(); }, end);
    if (S.status === "ended") document.documentElement.style.setProperty("--wz-endwait", (end + 350) + "ms"); // 結算頁等得分演完再出現
  }
  // 得分的星星：從「+3」飛進那個人的分數條
  function starFly(q, from) {
    var li = document.getElementById("wz-g-" + q.id), sl = li && li.querySelectorAll(".wz-star i")[q.slot], a = box(sl), g = from || (li && mid(box(li.querySelector("strong")))); if (!g) return;
    if (!a || !a.width) return; var to = mid(a), big = q.own ? 2.5 : 1.3, x = q.own ? Math.max(g.x, to.x) + 46 - q.j * 16 : (g.x + to.x) / 2, y = q.own ? g.y + (to.y - g.y) * 0.42 : Math.min(g.y, to.y) - 16;
    var s = put('<i class="wz-fst">' + B.burst(5, 0.25, "#FFF6E2", "#F4B63A") + "</i>", 0, 0, 18), p = function (px, py, z, r) { return "translate(" + (px - 9) + "px," + (py - 9) + "px) scale(" + z + ") rotate(" + r + "deg)"; };
    run(s, [{ transform: p(g.x, g.y, 0.5, 0), opacity: 0 }, { transform: p(g.x + 6, g.y + 6, big, 40), opacity: 1, offset: 0.18 }, { transform: p(x, y, big * 0.85, 170), opacity: 1, offset: 0.58 }, { transform: p(to.x, to.y, 1, 360), opacity: 1, offset: 0.97 }, { transform: p(to.x, to.y, 1, 360), opacity: 0 }], { duration: q.dur, easing: "cubic-bezier(.35,0,.7,1)" });
    later(function () {
      var l = document.getElementById("wz-g-" + q.id), e = l && l.querySelectorAll(".wz-star i")[q.slot], n = $(q.id) && $(q.id).querySelector(".wz-pt b");
      nudge(e, [{ transform: "none" }, { transform: "scale(2)", offset: 0.3 }, { transform: "none" }], { duration: 260 }); nudge(n, [{ transform: "none" }, { transform: "scale(1.7)", offset: 0.4 }, { transform: "none" }], { duration: 240 });
    }, q.dur + 6);
  }
  function scoreShow(S, q) {
    var P = S.party, R = P && P.result; if (!R) return;
    var g = R.gain[S.me] || 0, from = null;
    if (g) {
      var mine = R.who === S.me, dead = (R.dead || []).map(function (id) { return nameOf(S, id); }).join("、"), base = R.why === "empty" || mine ? 3 : 1;
      from = B.score({ role: V().roleOf(S.me), gain: g, until: q.until, note: (R.why === "empty" ? "石頭全部用完" : mine ? "打倒 " + dead : "還站著") + (g > base ? "＋秘密石" : "") + "！" });
    }
    q.stars.forEach(function (s) { later(function () { starFly(s, s.own ? from : null); }, s.at - q.at); });
  }
  function V() { return window.MK_ABRACA; }
  function update(S) {
    var j = job; job = null; if (!j) return;
    var P = S.party, now = j.now, was = j.was;
    if (now.step === "over") A.preloadBig(S.code);
    var from = j.mine ? B.cast(j.mine) : null;
    if (j.k) castStone(j.k, j.who, j.hurt, j.at, from && function () { return from; });
    else if (j.fail && j.d[j.who] < 0) boom(j.who, Number(j.fail[1]));
    if (j.rolled) rollDice(now.roll, j.who);
    if (j.any) P.order.forEach(function (id) { if (j.d[id]) hearts(id, was.life[id], now.life[id], j.at); });
    if (now.step !== was.step && now.step !== "turn") reveal(S.me);
    if (j.hitAt != null) { var o = { spell: j.k, role: V().roleOf(S.me), from: nameOf(S, j.who), before: was.life[S.me], lose: was.life[S.me] - now.life[S.me], max: 6, dead: now.life[S.me] <= 0 }; later(function () { B.hit(o); }, j.hitAt); }
    if (j.score) later(function () { scoreShow(S, j.score); }, j.score.at);
  }
  window.MK_ABRACA_FX = {
    plan: plan, update: update, reset: function () { prev = null; stop(); if (layer) { layer.remove(); layer = null; } },
    mood: function (id) { var t = clock(), on = function (h) { return !!h && t >= h[0] && t < h[1]; }; return on(play.hit[id]) ? "hit" : on(play.cast[id]) ? "cast" : ""; },
    pts: function (id, real) { var p = play.pts[id], t = clock(); return p ? p.from + p.land.filter(function (x) { return t >= x; }).length : real; },
    shown: function (id) { var p = play.pts[id]; return !p || clock() >= p.show; },
  };
})();
