// 麻將的提示和回饋：聽牌分析（聽哪幾張、剩幾張、胡了幾台）、出牌落桌、吃碰槓胡的大字、音效、報牌聲、往上滑出牌
// app.js 的 mjView 用 MK_MJX.hint()；每次畫完畫面呼叫 MK_MJX.after(S)，和上一次的牌局比較，找出剛剛發生的事
(function () {
  "use strict";
  var E = window.MK_MJE, IMG = "neon/img/", V = "?v=@@NEON_V@@";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function U() { return window.MK_UI; }
  function base(t) { return t.charAt(0) === "0" ? "5" + t.charAt(1) : t; }

  // ═════════ 聽牌分析：只用自己的手牌和桌上看得到的牌 ═════════
  var hKey = "", hVal = null;
  function hint(P, me) {
    var none = { steps: null, waits: [], can: {} };
    if (!E || !P.hand || !P.hand.length || !P.melds[me]) return none;
    var key = [P.handNo, P.hand.join(), P.drawn, P.wall, P.lastDisc, P.melds[me].length, P.riichi.join(), P.turn, P.step].join("|");
    if (key === hKey) return hVal;
    hKey = key;
    var TW = P.rule === "tw", M = P.melds[me], need = (TW ? 5 : 4) - M.length, rule = TW ? "tw" : "jp", closed = M.every(function (m) { return m.type === "ankan"; });
    var full = P.hand.concat(P.drawn ? [P.drawn] : []), seen = {};
    var see = function (t) { if (t && t !== "back") { t = base(t); seen[t] = (seen[t] || 0) + 1; } };
    full.forEach(see); (P.dora || []).forEach(see);
    P.seats.forEach(function (id) { (P.discards[id] || []).forEach(function (d) { if (!d.taken) see(d.t); }); (P.melds[id] || []).forEach(function (m) { m.tiles.forEach(see); }); });
    var W = ["東", "南", "西", "北"], ctx = { tsumo: false, seat: 27 + W.indexOf(P.winds[me]), round: 27 + Math.max(0, W.indexOf(String(P.label).charAt(0))), flowers: P.flowers[me] || [], sanma: P.sanma, riichi: P.riichi.indexOf(me) >= 0, dora: P.dora || [], ura: [] };
    var canRii = !TW && closed && P.riichi.indexOf(me) < 0 && P.score[me] >= 1000; // 門清：無役的牌立直後就能胡
    var waits = function (h, riichi) {
      var ws = E.waits(E.counts(h), need, rule, closed, P.sanma);
      return ws.map(function (w) {
        var t = E.tid(w), ev = null, c = Object.assign({}, ctx, { single: ws.length === 1, riichi: ctx.riichi || !!riichi });
        try { ev = (TW ? E.twEval : E.jpEval)(h.concat([t]), M, t, c); } catch (e) {}
        if (!ev && canRii) try { ev = E.jpEval(h.concat([t]), M, t, Object.assign({}, c, { riichi: true })) ? "rii" : null; } catch (e) {}
        return { t: t, left: Math.max(0, 4 - (seen[t] || 0)), pts: TW ? (ev ? ev.tai + " 台" : "") : ev === "rii" ? "要立直" : ev ? (ev.yakuman ? "役滿" : ev.han + " 翻") : "無役" };
      });
    };
    var o = { steps: null, waits: [], can: {} };
    if (full.length % 3 === 1) { o.steps = Math.max(0, E.shanten(E.counts(full), need, rule, closed)); if (!o.steps) o.waits = waits(full); }
    else if (full.length % 3 === 2) {
      if (P.drawn) o.waits = waits(P.hand); // 摸牌前就聽了：摸到的牌還沒打出去，照樣顯示
      if (P.turn === me && P.step === "turn") {
        var best = 9;
        full.forEach(function (t, k) {
          if (full.indexOf(t) !== k) return;
          var r = full.slice(); r.splice(k, 1); var s = E.shanten(E.counts(r), need, rule, closed); best = Math.min(best, s);
          if (s === 0) { var w = waits(r); if (w.length) o.can[t] = w; }
        });
        o.steps = Math.max(0, best);
      }
    }
    return (hVal = o);
  }

  // ═════════ 聲音：WebAudio 合成，音量跟著網站的音量 ═════════
  var noiseBuf = null;
  function au() { var c = window.MK_SOUND && MK_SOUND.ctx(), v = (U() && U().state().vol) || 0; return c && c.state === "running" && v ? { c: c, v: v, t: c.currentTime + 0.01 } : null; }
  function noise(A, at, len, freq, q, g) {
    var c = A.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
    if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; a.gain.setValueAtTime(g * A.v, A.t + at); a.gain.exponentialRampToValueAtTime(0.0001, A.t + at + len);
    s.connect(f); f.connect(a); a.connect(c.destination); s.start(A.t + at, Math.random() * 0.5); s.stop(A.t + at + len + 0.02);
  }
  function ping(A, at, len, freq, g, type, to) {
    var c = A.c, o = c.createOscillator(), a = c.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(freq, A.t + at); if (to) o.frequency.exponentialRampToValueAtTime(to, A.t + at + len);
    a.gain.setValueAtTime(0.0001, A.t + at); a.gain.exponentialRampToValueAtTime(g * A.v, A.t + at + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, A.t + at + len); o.connect(a); a.connect(c.destination); o.start(A.t + at); o.stop(A.t + at + len + 0.03);
  }
  // 牌敲在桌上：短噪音（牌面相碰）＋兩個高音（象牙的脆聲）＋低音（桌面的悶響）
  function clack(A, at, g, k) { k = (k || 1) * (0.94 + Math.random() * 0.12); noise(A, at, 0.035, 3300 * k, 1.1, 0.9 * g); ping(A, at, 0.05, 2150 * k, 0.16 * g); ping(A, at, 0.035, 3480 * k, 0.1 * g); ping(A, at, 0.09, 210 * k, 0.42 * g, "sine", 120); }
  var SND = {
    pick: function (A) { noise(A, 0, 0.018, 4200, 1.6, 0.3); ping(A, 0, 0.03, 2600, 0.05); },
    draw: function (A) { noise(A, 0, 0.09, 1700, 0.8, 0.13); clack(A, 0.07, 0.35, 1.15); },
    drop: function (A) { clack(A, 0, 1); },
    call: function (A) { clack(A, 0, 1, 0.9); clack(A, 0.075, 0.9, 1.05); clack(A, 0.14, 1, 0.85); ping(A, 0, 0.28, 150, 0.5, "sine", 70); },
    flower: function (A) { [1319, 1760, 2217].forEach(function (f, i) { ping(A, i * 0.07, 0.4, f, 0.12); }); },
    ting: function (A) { [659, 988, 1319, 1976].forEach(function (f, i) { ping(A, i * 0.085, 0.7, f, 0.2, "triangle"); }); ping(A, 0, 0.5, 110, 0.4, "sine", 80); noise(A, 0.3, 0.5, 7800, 0.7, 0.06); },
    hu: function (A) {
      [98, 147, 208, 277, 391].forEach(function (f, i) { ping(A, 0, 2.2 - i * 0.25, f, 0.34 / (1 + i * 0.5)); }); noise(A, 0, 0.5, 420, 0.5, 0.5); // 鑼
      [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { ping(A, 0.28 + i * 0.09, 0.5, f, 0.2, "triangle"); });
      for (var i = 0; i < 16; i++) ping(A, 0.8 + i * 0.065 + Math.random() * 0.03, 0.16, 2400 + Math.random() * 2400, 0.07); // 撒金幣
    },
    lose: function (A) { [392, 330, 262].forEach(function (f, i) { ping(A, i * 0.17, 0.5, f, 0.2, "triangle"); }); },
    shuffle: function (A) { for (var i = 0; i < 22; i++) clack(A, Math.random() * 0.75, 0.18 + Math.random() * 0.24, 0.9 + Math.random() * 0.35); },
    tick: function (A) { ping(A, 0, 0.05, 1500, 0.13, "square"); },
  };
  function snd(k) { if (window.MK_MJLOG) MK_MJLOG.push([Date.now(), k]); var A = au(); if (A) try { SND[k](A); } catch (e) { MK_MJX.err = String(e); } }

  // ═════════ 報牌聲：手機內建的語音 ═════════
  var voiceOn = true, talkT = 0; try { voiceOn = localStorage.getItem("mk_mjvoice") !== "0"; } catch (e) {}
  var CN = ["一", "二", "三", "四", "五", "六", "七", "八", "九"], HON = ["東風", "南風", "西風", "北風", "白板", "發財", "紅中"];
  function tileWord(t) { var b = base(t), n = Number(b.charAt(0)), s = b.charAt(1); return s === "z" ? HON[n - 1] : CN[n - 1] + { m: "萬", p: "筒", s: "條" }[s]; }
  var SP = window.SpeechSynthesisUtterance && window.speechSynthesis || null; // 有些 App 內建的瀏覽器（例如 Android 的 LINE）沒有語音
  var opened = false, failed = false, keep = null, sayT = 0, phone = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  function voices() {
    var all = SP.getVoices() || [], vs = all.filter(function (x) { return /^(zh|cmn)[-_](TW|Hant)/i.test(x.lang); }); if (!vs.length) vs = all.filter(function (x) { return /^(zh|cmn)/i.test(x.lang); });
    if (phone) { var ok = vs.filter(function (x) { return !/Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley/i.test(x.name); }); vs = (ok.length ? ok : vs).slice(0, 1); } // 手機列出來的特殊語音不一定真的裝了，固定用最普通的那個
    return vs;
  }
  function speak(text, who, strong, v, done) {
    try {
      var u = new SpeechSynthesisUtterance(text), vs = voices(); if (vs.length) u.voice = vs[who % vs.length];
      u.lang = vs.length ? vs[who % vs.length].lang.replace("_", "-") : "zh-TW"; u.rate = strong ? 1.05 : 1.3; u.pitch = [1, 0.72, 1.35, 0.88][who % 4]; u.volume = v;
      u.onstart = function () { opened = true; if (done) done(true); }; u.onerror = function (e) { if (e && e.error === "not-allowed") opened = false; };
      if (SP.paused) SP.resume(); keep = u; SP.speak(u); // 留著 keep：有些瀏覽器會把念到一半的句子回收掉
    } catch (e) {}
  }
  function say(text, who, strong, done) {
    var v = (U() && U().state().vol) || 0; if (!voiceOn || !SP || !v) return;
    if (!strong && Date.now() < talkT) return; // 「碰」「胡」還沒念完，不要被報牌蓋掉
    if (strong) talkT = Date.now() + 900;
    v = Math.min(1, v * (strong ? 1 : 0.8)); clearTimeout(sayT);
    if (!SP.speaking && !SP.pending) return speak(text, who, strong, v, done);
    try { SP.cancel(); } catch (e) {} sayT = setTimeout(function () { speak(text, who, strong, v, done); }, 70); // 取消之後馬上念，手機會整句吃掉，隔一下再念
  }

  // 手機第一次要在手指放開的當下念一次（沒有聲音），之後才能自動報牌。沒有成功就下一次點畫面再試
  function prime() {
    if (opened || !voiceOn || !SP) return; var S = U() && U().inRoom() && U().S(); if (!S || !/^(mj|big2|sevens|fishing|chinese|holdem|blackjack|tenhalf|dice|liarbar)/.test(S.mode)) return;
    speak("一", 0, false, 0); if (SP.speaking || SP.pending) opened = true;
  }
  if (SP) {
    ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (k) { document.addEventListener(k, prime, { capture: true, passive: true }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) try { SP.cancel(); opened = false; } catch (e) {} }); // 切到別的 App 再回來，語音常常卡住：清掉，下一次點畫面重新解鎖
  }

  function testVoice() { var ok = false; say("東風", 0, true, function () { ok = true; if (failed) { failed = false; U().render(); } }); setTimeout(function () { if (!ok && voiceOn && SP && U().state().vol) { failed = true; opened = false; U().render(); } }, 2500); }

  // ═════════ 動畫 ═════════
  function layer() { var e = document.getElementById("mjFx"); if (!e) { e = document.createElement("div"); e.id = "mjFx"; document.body.appendChild(e); } return e; }
  function add(cls, html, ms) { var e = document.createElement("div"); e.className = cls; e.innerHTML = html || ""; layer().appendChild(e); setTimeout(function () { e.remove(); }, ms); return e; }
  function mid(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
  function anim(el, kf, o) { if (!el || !el.animate || calm) return null; try { return el.animate(kf, typeof o === "number" ? { duration: o } : o); } catch (e) { return null; } }
  function $(q) { return document.querySelector(q); }
  function shake(px, q) { anim($(q || ".mj-table"), [{ transform: "none" }, { transform: "translate(" + -px + "px," + px + "px)" }, { transform: "translate(" + px + "px," + -px * 0.6 + "px)" }, { transform: "translate(" + -px * 0.4 + "px,0)" }, { transform: "none" }], 260); }
  function ring(p, size, c) { if (calm) return; var e = add("mjx-ring", "", 480); e.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;width:" + size + "px;height:" + size + "px;--c:" + (c || "#ffe9b0"); }
  function spark(p, n, far, c) {
    if (calm) return;
    for (var i = 0; i < n; i++) {
      var e = add("mjx-sp", "", 1000), a = Math.random() * 6.283, d = far * (0.35 + Math.random() * 0.65), s = 3 + Math.random() * 6;
      e.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;width:" + s + "px;height:" + s + "px;background:" + (c || ["#fff3cf", "#ffd76a", "#ff9d2e"])[i % 3];
      anim(e, [{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: "translate(" + Math.cos(a) * d + "px," + (Math.sin(a) * d + d * 0.35) + "px) scale(.2)", opacity: 0 }], { duration: 520 + Math.random() * 420, easing: "cubic-bezier(.15,.7,.4,1)", fill: "both" });
    }
  }
  var ROT = [0, -90, 180, 90];
  // 牌從玩家那邊飛出來、敲在牌河上
  function flyDiscard(q, from) {
    var L = document.querySelectorAll(".mj-river.r" + q + " .mj"), el = L[L.length - 1];
    if (!el) return;
    var to = mid(el), mw = q % 2 ? to.h : to.w, src = from || (function () { var w = $(".mj-seat.s" + q + " .pf"); return w ? mid(w) : to; })();
    if (el.classList.contains("rot")) mw = q % 2 ? to.w : to.h;
    if (calm) return snd("drop");
    var g = add("mjx-g", '<span class="mj" style="--mw:' + mw + 'px">' + el.innerHTML + "</span>", 420), rot = ROT[q] + (el.classList.contains("rot") ? 90 : 0), far = Math.min(1.9, 40 / mw + 0.35);
    g.style.left = to.x + "px"; g.style.top = to.y + "px";
    anim(el, [{ opacity: 0 }, { opacity: 0 }], 235);
    anim(g, [
      { transform: "translate(" + (src.x - to.x) + "px," + (src.y - to.y) + "px) rotate(" + (from ? 0 : rot) + "deg) scale(" + (from ? from.w / mw : far * 0.8) + ")", opacity: from ? 1 : 0.4, easing: "cubic-bezier(.2,.7,.4,1)" },
      { offset: 0.62, transform: "translate(" + (src.x - to.x) * 0.06 + "px," + ((src.y - to.y) * 0.06 - mw * 0.5) + "px) rotate(" + rot + "deg) scale(" + far + ")", opacity: 1, easing: "cubic-bezier(.6,0,1,.6)" },
      { transform: "translate(0,0) rotate(" + rot + "deg) scale(1)", opacity: 1 }], { duration: 240, fill: "both" });
    setTimeout(function () {
      g.remove(); snd("drop"); ring(to, mw * 3.4); spark(to, 5, mw * 1.7);
      anim(el, [{ scale: "1.16" }, { scale: ".94" }, { scale: "1" }], 170); shake(1.4);
    }, 235);
  }
  // 吃、碰、槓、聽的大字：出現在那位玩家和桌子中心之間
  function word(kind, q, big) {
    var t = $(".mj-table"); if (!t) return;
    var b = t.getBoundingClientRect(), c = { x: b.left + b.width / 2, y: b.top + b.height / 2 }, s = $(".mj-seat.s" + q), p = s ? mid(s.querySelector(".pf") || s) : c, k = big ? 0.12 : 0.5, size = Math.min(big ? 210 : 150, b.width * (big ? 0.5 : 0.36));
    var x = c.x + (p.x - c.x) * k, y = c.y + (p.y - c.y) * k, e = add("mjx-w " + kind, '<i></i><img src="' + IMG + "mjw-" + kind + ".webp" + V + '" alt="">', big ? 1500 : 1150);
    x = Math.max(size * 0.55, Math.min(innerWidth - size * 0.55, x)); e.style.cssText = "left:" + x + "px;top:" + y + "px;--s:" + size + "px";
    if (calm) return;
    var hold = big ? 1450 : 1100;
    anim(e.lastChild, [{ transform: "translate(-50%,-50%) scale(2.7) rotate(-9deg)", opacity: 0, easing: "cubic-bezier(.5,0,.9,.4)" }, { offset: 0.13, transform: "translate(-50%,-50%) scale(.88) rotate(2deg)", opacity: 1 }, { offset: 0.2, transform: "translate(-50%,-50%) scale(1.07)" }, { offset: 0.26, transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { offset: 0.78, transform: "translate(-50%,-50%) scale(1.02)", opacity: 1 }, { transform: "translate(-50%,-85%) scale(.92)", opacity: 0 }], { duration: hold, fill: "both" });
    setTimeout(function () { ring({ x: x, y: y }, size * 1.7, "#ffd76a"); spark({ x: x, y: y }, big ? 26 : 14, size * 0.95); shake(big ? 5 : 3.2); }, hold * 0.12);
    var pf = s && s.querySelector(".pf"); anim(pf, [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], 420);
  }
  function melded(q) {
    var L = document.querySelectorAll(q === 0 ? ".mj-hand.mine .mj-meld:not(.fl)" : ".mj-seat.s" + q + " .mj-meld:not(.fl)"), m = L[L.length - 1];
    anim(m, [{ transform: "scale(2.1)", opacity: 0 }, { offset: 0.55, transform: "scale(.9)", opacity: 1 }, { transform: "scale(1)" }], { duration: 380, delay: 140, fill: "backwards", easing: "cubic-bezier(.3,.8,.4,1)" });
  }
  // 胡牌：全畫面的光芒、大字、金幣，點一下可以跳過
  function win(P, R) {
    var ts = !!R.tsumo, UI = U(), face = UI.NX.face(R.winner), me = R.winner === UI.S().me;
    snd("hu"); if (!me && R.from === UI.S().me) setTimeout(function () { snd("lose"); }, 1300);
    var e = add("mjx-hu" + (calm ? " calm" : ""), '<div class="ry"></div><div class="fl"></div><img class="wd" src="' + IMG + "mjw-" + (ts ? "tsumo" : "hu") + ".webp" + V + '" alt=""><div class="wn">' + face + "<b>" + UI.N(R.winner) + "</b>" + (R.tile ? '<span class="mj" style="--mw:46px">' + window.MK_MJ(base(R.tile), R.tile.charAt(0) === "0") + "</span>" : "") + "</div>", 2500);
    e.addEventListener("pointerdown", function () { e.remove(); });
    if (calm) return;
    setTimeout(function () { spark({ x: innerWidth / 2, y: innerHeight * 0.38 }, 46, Math.min(innerWidth, 620) * 0.62); }, 260);
  }

  // ═════════ 和上一次的牌局比較 ═════════
  var last = null, tapFrom = null, warnT = 0;
  function snap(S) {
    var P = S.party, o = { gid: S.gid, no: P.handNo, step: P.step, turn: P.turn, drawn: P.drawn, disc: {}, meld: {}, kan: {}, fl: {}, rii: P.riichi.slice(), wait: !!(P.myWaits || []).length };
    P.seats.forEach(function (id) { o.disc[id] = (P.discards[id] || []).length; o.meld[id] = (P.melds[id] || []).length; o.kan[id] = (P.melds[id] || []).filter(function (m) { return m.type === "kakan"; }).length; o.fl[id] = (P.flowers[id] || []).length; });
    return o;
  }
  function after(S) {
    if (!S || !S.party || S.party.kind !== "mahjong" || S.status !== "playing") { last = null; return; }
    var P = S.party, a = last, b = last = snap(S), me = S.me, start = Math.max(0, P.seats.indexOf(me)), n = P.seats.length, pos = n === 3 ? [0, 1, 3] : [0, 1, 2, 3];
    var Q = function (id) { return pos[(P.seats.indexOf(id) - start + n) % n]; }, V2 = function (id) { return P.seats.indexOf(id); };
    if (!a || a.gid !== b.gid) { if (!a && P.step === "turn" && !P.seats.some(function (id) { return b.disc[id]; })) deal(); return; }
    if (a.no !== b.no) return deal();
    // 結果
    if (P.step === "result" && a.step !== "result" && P.result) {
      if (P.result.kind === "win") { win(P, P.result); say(P.result.tsumo ? "自摸" : "胡了", V2(P.result.winner), true); reveal(1700); }
      else { word2("draw"); snd("lose"); say("流局", 0, true); }
      return;
    }
    P.seats.forEach(function (id) {
      var q = Q(id), called = false;
      if (b.meld[id] > a.meld[id] || b.kan[id] > a.kan[id]) {
        var M = P.melds[id], m = b.meld[id] > a.meld[id] ? M[M.length - 1] : M.filter(function (x) { return x.type === "kakan"; })[0], k = m.type === "chi" ? "chi" : m.type === "pon" ? "pon" : "kan";
        word(k, q); melded(q); snd("call"); say({ chi: "吃", pon: "碰", kan: "槓" }[k], V2(id), true); called = true;
      }
      if (b.fl[id] > a.fl[id]) {
        var fl = $(".mj-seat.s" + q + " .mj-meld.fl .mj:last-child"); if (fl) { anim(fl, [{ transform: "scale(3)", opacity: 0 }, { transform: "scale(.9)", opacity: 1 }, { transform: "scale(1)" }], 420); spark(mid(fl), 12, 60, ["#ffd1e6", "#ff8cc0", "#fff3cf"]); }
        snd("flower"); if (!called) say("補花", V2(id), true);
      }
      if (b.disc[id] > a.disc[id]) {
        var D = P.discards[id], d = D[D.length - 1];
        flyDiscard(q, id === me && tapFrom && Date.now() - tapFrom.at < 4000 ? tapFrom : null);
        if (id === me) tapFrom = null;
        if (!d.riichi) say(tileWord(d.t), V2(id));
        else setTimeout(function () { word(P.rule === "tw" ? "ting" : "riichi", q, true); snd("ting"); say(P.rule === "tw" ? "聽牌" : "立直", V2(id), true); }, 260);
      }
    });
    // 自己剛進入聽牌（還沒宣告）
    if (b.wait && !a.wait && P.riichi.indexOf(me) < 0) { snd("ting"); var tp = $(".mj-ting"); anim(tp, [{ transform: "scale(.6)", opacity: 0 }, { offset: 0.6, transform: "scale(1.06)", opacity: 1 }, { transform: "scale(1)" }], 460); if (tp) spark(mid(tp), 18, 150); }
    // 輪到自己摸牌
    if (P.turn === me && P.step === "turn" && (a.turn !== me || a.drawn !== b.drawn || a.step !== "turn")) {
      warnT = 0;
      if (P.drawn) { anim($(".mj-hand.mine .mj.drawn"), [{ transform: "translateY(-46px) scale(1.12)", opacity: 0 }, { offset: 0.7, transform: "translateY(4px)", opacity: 1 }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.3,.7,.4,1)" }); snd("draw"); }
    }
  }
  function word2(kind) { word(kind, -1, true); }
  // 新的一局：洗牌聲，手牌一張張立起來
  function deal() {
    snd("shuffle");
    document.querySelectorAll(".mj-hand.mine .mj").forEach(function (el, i) { anim(el, [{ transform: "translateY(-70px) rotateX(80deg)", opacity: 0 }, { offset: 0.75, transform: "translateY(5px)", opacity: 1 }, { transform: "none", opacity: 1 }], { duration: 340, delay: 120 + Math.floor(i / 4) * 130 + (i % 4) * 22, fill: "backwards", easing: "cubic-bezier(.3,.8,.4,1)" }); });
    document.querySelectorAll(".mj-wall").forEach(function (el, i) { anim(el, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 640, delay: 100 + i * 70, fill: "backwards" }); });
  }
  // 結果頁：台數一行一行出現
  function reveal(wait) { document.querySelectorAll(".mj-yaku > div, .mj-pay > div").forEach(function (el, i) { anim(el, [{ transform: "translateX(-26px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, delay: wait + i * 110, fill: "backwards", easing: "ease-out" }); }); }

  // ═════════ 選牌、出牌 ═════════
  function rectOf(el) { var p = mid(el); p.at = Date.now(); return p; }
  function picked(v) { var el = [].filter.call(document.querySelectorAll(".mj-hand.mine button.mj"), function (x) { return x.getAttribute("data-v") === v; }); return el.filter(function (x) { return x.classList.contains("sel"); })[0] || el[0]; }
  // 倒數最後 5 秒
  setInterval(function () {
    var s = $(".mj-sec.low"), S = U() && U().S(); if (!s || !S || !S.party || S.party.kind !== "mahjong") return;
    var mine = S.party.turn === S.me || (S.party.claim && S.party.claim.mine && !S.party.claim.chosen), n = s.textContent; if (mine && n !== warnT && Number(n) > 0) { warnT = n; snd("tick"); anim(s, [{ transform: "scale(1.5)" }, { transform: "scale(1)" }], 300); }
  }, 200);
  // 按住牌往上滑：跟著手指走，超過一張牌的高度放開就打出
  var drag = null;
  document.addEventListener("pointerdown", function (e) { var b = e.target.closest && e.target.closest(".mj-hand.mine button.mj"); if (b && e.isPrimary) drag = { el: b, v: b.getAttribute("data-v"), x: e.clientX, y: e.clientY, h: b.offsetHeight, id: e.pointerId, on: false }; }, true);
  document.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && (dy > -9 || Math.abs(dx) > -dy * 1.6)) return;
    drag.on = true; drag.dy = dy; drag.el.style.cssText = "transform:translate(" + dx + "px," + Math.min(6, dy) + "px) scale(1.12);z-index:9;transition:none";
    drag.el.classList.toggle("go", dy < -drag.h * 0.9);
  }, true);
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    if (!d.on) return;
    var go = e.type === "pointerup" && d.dy < -d.h * 0.9, from = rectOf(d.el);
    d.el.classList.remove("go"); d.el.style.cssText = "";
    var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", stop, true); setTimeout(function () { document.removeEventListener("click", stop, true); }, 60);
    if (go) { tapFrom = from; if (window.MK_MJPLAY) MK_MJPLAY(d.v); }
    else anim(d.el, [{ transform: "translateY(" + d.dy + "px) scale(1.12)" }, { transform: "none" }], { duration: 200, easing: "ease-out" });
  }
  document.addEventListener("pointerup", endDrag, true); document.addEventListener("pointercancel", endDrag, true);

  window.MK_FX = { calm: calm, layer: layer, add: add, mid: mid, anim: anim, shake: shake, ring: ring, spark: spark, au: au, noise: noise, ping: ping, snd: snd, say: say }; // 撲克牌（src/pk/fx.js）也用這一套
  window.MK_MJX = {
    hint: hint, after: after, snd: snd,
    from: function (v) { var el = picked(v); if (el) tapFrom = rectOf(el); }, // 記住牌在手上的位置，打出去的時候從那裡飛
    voice: function (on) { if (on != null) { voiceOn = on; try { localStorage.setItem("mk_mjvoice", on ? "1" : "0"); } catch (e) {} failed = false; if (on) testVoice(); else if (SP) SP.cancel(); } return voiceOn; },
    voiceNote: function () { return !SP ? "這個瀏覽器不支援報牌聲，請改用 Safari 或 Chrome 開啟。" : !voiceOn ? "" : failed ? "語音沒有播放，請改用 Safari 或 Chrome 開啟，或確認手機已安裝中文語音。" : "點「開」會試播一次「東風」。"; },
    demo: function (k, q) { k === "hu" ? win(U().S().party, { winner: U().S().party.seats[0], tsumo: q, tile: "5m" }) : word(k, q || 0, k === "ting"); },
  };
})();
