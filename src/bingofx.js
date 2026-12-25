// 音樂賓果的連線：哪幾條線連成了、哪一格差一點、每個人的小賓果卡，和連線的光束、大字、「賓果」收尾
// 算法給 app.js 的 bingoView 用（MK_BGX.lines／reach／mini）；每次畫完畫面呼叫 MK_BGX.after(S)，和上一次比較，找出剛剛圈了哪格、連了哪條
(function () {
  "use strict";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 十條線：0～3 橫、4～7 直、8 左上到右下、9 右上到左下。每條由起點排到終點，光束照這個順序走
  var L = [];
  for (var a = 0; a < 4; a++) L.push([0, 1, 2, 3].map(function (b) { return a * 4 + b; }));
  for (a = 0; a < 4; a++) L.push([0, 1, 2, 3].map(function (b) { return b * 4 + a; }));
  L.push([0, 5, 10, 15], [3, 6, 9, 12]);
  function maskOf(card) { return (card || []).reduce(function (m, c, i) { return c.on ? m | (1 << i) : m; }, 0); }
  function lines(m) { return L.map(function (_, i) { return i; }).filter(function (i) { return L[i].every(function (c) { return m & (1 << c); }); }); }
  function cellsOf(ls) { var o = {}; ls.forEach(function (i) { L[i].forEach(function (c) { o[c] = 1; }); }); return o; }
  function reach(m) { var o = {}; L.forEach(function (l) { var no = l.filter(function (c) { return !(m & (1 << c)); }); if (no.length === 1) o[no[0]] = 1; }); return o; }
  function count(m) { var n = 0; while (m) { n += m & 1; m >>= 1; } return n; }

  // 連成的線：畫在格子底下，只從格子之間和兩端露出來，不會蓋到歌名
  function wires(ls) {
    return ls.map(function (i) {
      if (i < 4) return '<i class="bl h" style="--i:' + i + '"></i>';
      if (i < 8) return '<i class="bl v" style="--i:' + (i - 4) + '"></i>';
      var x = i === 8 ? [0, 100] : [100, 0], one = function (c) { return '<line class="' + c + '" x1="' + x[0] + '" y1="0" x2="' + x[1] + '" y2="100"></line>'; };
      return '<svg class="bl d' + (i === 9 ? " r" : "") + '" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + one("g") + one("m") + one("c") + '</svg><i class="bl p' + (i === 9 ? " r" : "") + '"></i>';
    }).join("");
  }
  // 小賓果卡：只看得到圈了哪幾格，看不到歌名。big：收尾用的大卡，線會一條一條亮
  function mini(m, big) {
    var ls = lines(m), win = cellsOf(ls), h = "";
    for (var i = 0; i < 16; i++) h += '<rect x="' + ((i % 4) * 10 + 1) + '" y="' + ((i >> 2) * 10 + 1) + '" width="8" height="8" rx="2" class="' + (win[i] ? "w" : m & (1 << i) ? "o" : "n") + '"' + (big ? ' style="--k:' + i + '"' : "") + "></rect>";
    ls.forEach(function (l, k) { var p = L[l][0], q = L[l][3]; h += '<line x1="' + ((p % 4) * 10 + 5) + '" y1="' + ((p >> 2) * 10 + 5) + '" x2="' + ((q % 4) * 10 + 5) + '" y2="' + ((q >> 2) * 10 + 5) + '" pathLength="1"' + (big ? ' style="--k:' + k + '"' : "") + "></line>"; });
    return '<svg class="bg-mini' + (big ? " big" : "") + '" viewBox="0 0 40 40" aria-hidden="true">' + h + "</svg>";
  }

  // ───────── 特效：放在最上層，不擋按鈕 ─────────
  function layer() { var e = document.getElementById("bgFx"); if (!e) { e = document.createElement("div"); e.id = "bgFx"; e.setAttribute("aria-hidden", "true"); document.body.appendChild(e); } return e; }
  function add(cls, html, ms) { var e = document.createElement("div"); e.className = cls; e.innerHTML = html || ""; layer().appendChild(e); if (ms) setTimeout(function () { e.remove(); }, ms); return e; }
  function anim(el, kf, o) { if (!el || !el.animate || calm) return null; try { return el.animate(kf, o); } catch (e) { return null; } }
  function cells() { return document.querySelectorAll(".nx-mid .bingo-card .bingo-cell"); }
  function mid(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
  function U() { return window.MK_UI; }
  var IMG = { line: "neon/img/bgw-line.webp?v=@@NEON_V@@", bingo: "neon/img/bgw-bingo.webp?v=@@NEON_V@@" }; // 大字：tools/neon_words.py
  function snd(notes) { // [延遲秒, 頻率, 長度, 音量, 波形]
    if (window.MK_BGLOG) MK_BGLOG.push(["snd", notes.length]);
    var c = window.MK_SOUND && MK_SOUND.ctx(), v = (U() && U().state().vol) || 0;
    if (!c || c.state !== "running" || !v) return;
    notes.forEach(function (n) {
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + 0.02 + n[0];
      o.type = n[4] || "triangle"; o.frequency.value = n[1];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(n[3] * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + n[2] + 0.05);
    });
  }
  function sparks(p, n, far, wait) {
    for (var i = 0; i < n; i++) {
      var e = add("bgx-sp", "", wait + 900), t = Math.random() * 6.283, d = far * (0.4 + Math.random() * 0.6), s = 3 + Math.random() * 5;
      e.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;width:" + s + "px;height:" + s + "px;background:" + ["#fff6d6", "#ffd76a", "#ff7a4a"][i % 3];
      anim(e, [{ transform: "translate(-50%,-50%)", opacity: 1 }, { transform: "translate(" + Math.cos(t) * d + "px," + (Math.sin(t) * d + d * 0.3) + "px) scale(.2)", opacity: 0 }], { duration: 480 + Math.random() * 320, delay: wait, fill: "both", easing: "cubic-bezier(.15,.7,.3,1)" });
    }
  }
  var RUN = 560, STEP = 470; // 光束走完一條線、下一條線隔多久開始（毫秒）
  // 一條線：光束從第一格的外側走到最後一格的外側，經過哪一格，那一格才變成紅色
  function beam(i, wait) {
    var C = cells(), el = L[i].map(function (c) { return C[c]; });
    if (!el[3]) return;
    var p = mid(el[0]), q = mid(el[3]), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    var out = Math.min(Math.abs(ux) > 0.01 ? p.w / 2 / Math.abs(ux) : 1e9, Math.abs(uy) > 0.01 ? p.h / 2 / Math.abs(uy) : 1e9) + 12, len = d + out * 2, sx = p.x - ux * out, sy = p.y - uy * out, deg = Math.atan2(dy, dx) * 180 / Math.PI, end = wait + RUN;
    var b = add("bgx-beam", "", end + 700); b.style.cssText = "left:" + sx + "px;top:" + sy + "px;width:" + len + "px;rotate:" + deg + "deg";
    anim(b, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: RUN, delay: wait, fill: "both" });
    anim(b, [{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 560, delay: end, fill: "forwards" });
    var h = add("bgx-head", "", end + 260); h.style.cssText = "left:" + sx + "px;top:" + sy + "px";
    anim(h, [{ transform: "translate(0,0)" }, { transform: "translate(" + ux * len + "px," + uy * len + "px)" }], { duration: RUN, delay: wait, fill: "both" });
    anim(h, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: RUN + 240, delay: wait, fill: "both" });
    el.forEach(function (c, k) {
      var at = wait + RUN * ((out + (d * k) / 3) / len);
      if (!c._bgx || c._bgx < Date.now()) { // 兩條線共用的格子只變一次
        c._bgx = Date.now() + 1500;
        anim(c, [{ opacity: 0 }, { opacity: 1 }], { pseudoElement: "::before", duration: 160, delay: at, fill: "backwards" });
        [].forEach.call(c.querySelectorAll(".t, .a"), function (x) { anim(x, [{ color: "#1c120a", textShadow: "none" }, { color: getComputedStyle(x).color }], { duration: 160, delay: at, fill: "backwards" }); });
      }
      anim(c, [{ transform: "none" }, { transform: "scale(1.09)" }, { transform: "none" }], { duration: 300, delay: at, easing: "ease-out" });
      sparks(mid(c), 5, c.offsetHeight * 0.9, at);
    });
  }
  // 大字「連線」＋還差幾條
  function sign(small, wait, bingo) {
    var card = document.querySelector(".nx-mid .bingo-card");
    if (!card) return;
    var r = card.getBoundingClientRect(), y = Math.max(120, Math.min(innerHeight - 90, r.top + r.height / 2)), e = add("bgx-sign", '<i></i><img src="' + IMG[bingo ? "bingo" : "line"] + '" alt=""><span>' + small + "</span>", wait + 1500);
    e.style.left = r.left + r.width / 2 + "px"; e.style.top = y + "px"; e.style.animationDelay = wait + "ms";
  }
  function lineFx(all, fresh, P) {
    if (calm) return;
    fresh.forEach(function (l, k) { beam(l, k * STEP); });
    var t = 0.02; fresh.forEach(function (l, k) { snd([523, 659, 784, 1047].map(function (f, i) { return [t + k * STEP / 1000 + i * 0.13, f * (1 + k * 0.122), 0.34, 0.2]; })); });
    var after = (fresh.length - 1) * STEP + RUN + 60;
    if (P.step === "settling") return after + 260;
    var left = P.need - all.length;
    if (left <= 0) sign("這首歌播完就公布結果", after, true); // 達成條件：歌還在播，先跳「賓果」，歌播完才收尾
    else sign(P.need === 10 ? "已圈 " + count(maskOf(P.card)) + " / 16 格" : (fresh.length > 1 ? "一次連成 " + fresh.length + " 條，" : "") + "還差 " + left + " 條線", after);
    try { if (navigator.vibrate) navigator.vibrate([30, 40, 60]); } catch (e) {}
    return after + 1400;
  }
  function markFx(i) { // 圈中一格
    var c = cells()[i]; if (!c || calm) return;
    anim(c, [{ transform: "scale(.93)" }, { transform: "scale(1.05)", offset: 0.55 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
    anim(c.querySelector(".ck"), [{ transform: "scale(2.6)", opacity: 0 }, { transform: "scale(.9)", opacity: 1, offset: 0.7 }, { transform: "none" }], { duration: 300, easing: "ease-in" });
    sparks(mid(c), 6, c.offsetHeight * 0.8, 180);
    snd([[0, 784, 0.16, 0.16], [0.07, 1175, 0.3, 0.16]]);
  }
  // 別人連線：上方跳出一條通知，左邊（手機是上面）那個人的頭像閃一下
  function otherFx(id, name, m, n, wait, won) {
    var mc = document.querySelector(".nx-mid"), F = U() && U().NX;
    if (!mc || !F) return;
    var r = mc.getBoundingClientRect(), e = add("bgx-chip", F.face(id) + "<p><b></b><span>" + (won ? "賓果！" : "") + (n === 10 ? "整張卡圈滿" : "連成 " + n + " 條線") + "</span></p>" + mini(m), wait + 2700);
    e.querySelector("b").textContent = name; e.style.left = r.left + r.width / 2 + "px"; e.style.top = Math.max(76, r.top + 18) + "px"; e.style.animationDelay = wait + "ms";
    [].forEach.call(document.querySelectorAll(".nx-main > .players .fc"), function (f) { if (f.title === name) anim(f, [{ transform: "none" }, { transform: "scale(1.16)" }, { transform: "none" }], { duration: 420, delay: wait, iterations: 2 }); });
    snd([[wait / 1000, 587, 0.2, 0.1], [wait / 1000 + 0.12, 880, 0.35, 0.1]]);
  }
  // 收尾：贏的人的賓果卡放到中間，線一條一條亮，上面是「賓果」大字。ids：一起獲勝的人（卡片放自己的，不然放第一位的）
  var fin = null;
  function finale(ids, name, m, need, wait) {
    var F = U() && U().NX, ls = lines(m), conf = "";
    if (fin || calm || !F) return;
    for (var i = 0; i < 26; i++) conf += '<i style="left:' + Math.round(Math.random() * 100) + "%;--c:" + ["#ffd76a", "#e5342b", "#fff3cf", "#2fc4bb"][i % 4] + ";--d:" + (0.5 + Math.random() * 0.9).toFixed(2) + "s;--x:" + Math.round(Math.random() * 120 - 60) + "px;--r:" + Math.round(300 + Math.random() * 500) + 'deg"></i>';
    fin = add("bgx-fin", '<div class="ry"></div><div class="in"><img class="sg" src="' + IMG.bingo + '" alt="賓果"><div class="bd">' + mini(m, true) + '</div><div class="wn' + (ids.length > 1 ? " two" : "") + '">' + ids.slice(0, 3).map(function (x) { return F.face(x); }).join("") + "<p><b></b><span>" + (need === 10 ? "整張卡圈滿" : "連成 " + ls.length + " 條線") + (ids.length > 1 ? "，一起獲勝" : "") + "</span></p></div></div>" + '<div class="cf">' + conf + "</div>", 9000);
    fin.style.setProperty("--w", wait + "ms"); fin.querySelector(".wn b").textContent = name;
    snd([[0, 392, 0.3, 0.2], [0.14, 523, 0.3, 0.2], [0.28, 659, 0.3, 0.2], [0.42, 784, 0.9, 0.24], [0.42, 1047, 1.1, 0.2], [0.42, 1319, 1.1, 0.12]].map(function (n) { return [n[0] + wait / 1000].concat(n.slice(1)); }));
    if (window.MK_BGLOG) MK_BGLOG.push(["fin", name, ls.length]);
  }
  function finOff() { if (!fin) return; var e = fin; fin = null; e.classList.add("off"); setTimeout(function () { e.remove(); }, 260); }
  function reached(v) { var p = v && v.party && v.party.prog && v.party.prog[v.winnerId]; return !!p && (v.party.need === 10 ? p.marked === 16 : p.lines >= v.party.need); }

  var was = null; // 上一次看到的樣子
  function after(S) {
    var P = S && S.party;
    if (!P || P.kind !== "bingo" || (S.status !== "playing" && S.status !== "ended")) { was = null; if (fin) finOff(); return; }
    if (S.status === "ended") { was = null; return finOff(); }
    var now = { gid: S.gid, m: {}, end: P.step === "settling" }, id;
    for (id in P.prog) now.m[id] = P.prog[id].m || 0;
    now.m[S.me] = maskOf(P.card);
    var old = was; was = now;
    if (!old || old.gid !== now.gid || document.hidden) return; // 剛進來、剛開局：只記下來，不補播
    var hold = 0, nameOf = function (x) { var p = S.players.filter(function (y) { return y.id === x; })[0]; return p ? p.name : ""; };
    var add0 = now.m[S.me] & ~(old.m[S.me] || 0);
    if (add0) {
      var had = lines(old.m[S.me] || 0), all = lines(now.m[S.me]), fresh = all.filter(function (l) { return had.indexOf(l) < 0; });
      for (var i = 0; i < 16; i++) if (add0 & (1 << i)) markFx(i);
      if (fresh.length) { hold = lineFx(all, fresh, P) || 0; if (window.MK_BGLOG) MK_BGLOG.push(["line", fresh.join()]); }
    }
    if (now.end) {
      var wins = (P.bingo || []).length ? P.bingo : [S.winnerId], one = wins.indexOf(S.me) >= 0 ? S.me : wins[0];
      if (!old.end && reached(S)) finale(wins, wins.map(nameOf).join("、"), now.m[one] || 0, P.need, hold || 200);
      return;
    }
    var q = 0;
    for (id in now.m) if (id !== S.me && now.m[id] !== old.m[id]) {
      var n0 = lines(old.m[id] || 0).length, n1 = lines(now.m[id]).length;
      if (n1 > n0) { if (!calm) otherFx(id, nameOf(id), now.m[id], n1, hold + q * 2300, n1 >= P.need); q++; if (window.MK_BGLOG) MK_BGLOG.push(["other", nameOf(id), n1]); }
    }
  }

  window.MK_BGX = { maskOf: maskOf, lines: lines, cellsOf: cellsOf, reach: reach, count: count, wires: wires, mini: mini, reached: reached, after: after };
  window.MK_VIEWS = window.MK_VIEWS || {};
  MK_VIEWS.bingo = {
    assets: function () { return [IMG.line, IMG.bingo]; }, // 開場先載好（src/flow.js）
    // 最後一格和結算一起送到：先照「還在玩」的樣子畫出最後一格和連線，播完才換成結算（src/endgame-ui.js）
    settlement: function (v) { return Object.assign({}, v, { status: "playing", turnId: null, timerEndsAt: null, party: Object.assign({}, v.party, { step: "settling" }) }); },
    ownBanner: function (v) { return !calm && reached(v); }, // 已經有「賓果」就不再跳「本局結束」
  };
})();
