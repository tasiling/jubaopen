// 娛樂聚寶盆：所有遊戲共用的三件事。app.js 收到新狀態後呼叫 MK_FLOW.state(上一個狀態)，每次畫完畫面呼叫 MK_FLOW.rendered()
// 一、開場先載好這款遊戲的圖片和字體：每個人回報進度（引擎 introLoad），大家都載好才一起開始；標題時間到了最多再等 20 秒，房主按「直接開始」就不等
// 二、輪到你：上方跳出「輪到你了！」、畫面外框發亮、提示音、手機震動（Android）、分頁標題加鈴鐺。判斷寫在 TURN，整頁畫面看 .tb-now.st-go，其他看標題文字
// 三、遊戲結束的過場：有專屬結算的遊戲直接交回自己的畫面；只有沒有專屬結算的遊戲才播共用勝利過場
// 測試站預設不播過場、不跳「輪到你了」也不亮外框（MK_CONFIG.finale 或 localStorage mk_fin=1 打開）；判斷和開場載入照常
(function () {
  "use strict";
  function U() { return window.MK_UI; }
  function S() { return U() && U().inRoom() ? U().S() : null; } // 離開房間後不算
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function box(id) { var e = document.getElementById(id); if (!e) { e = document.createElement("div"); e.id = id; document.body.appendChild(e); } return e; }
  var CFG = window.MK_CONFIG || {}, TEST = /localhost/.test(CFG.firebaseUrl || "");
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ───────── 一、開場先載好圖片和字體 ─────────
  // lists：打包時列好的整個資料夾（build.py 的 MK_ASSETS）；pics：共用畫面 neon/img 裡的幾張；css：樣式表裡用到、網址開頭是這個的；畫面模組的 assets() 再補程式組出來的圖
  var SETS = {
    clues13: { lists: ["clues"], css: "clues/" }, quacks: { lists: ["quacks"], css: "quacks/" }, splendor: { lists: ["splendor"], css: "splendor/" },
    letter: { lists: ["letter", "faces"], css: "letter/" }, fengsheng: { lists: ["fs"], css: "fs/" }, abraca: { css: "abraca/" }, brew: { css: "brew/" }, mystery: { lists: ["mystery"], css: "mystery/" }, cheaty: { lists: ["cheaty"], css: "cheaty/" },
    modernart: { lists: ["modernart"], css: "modernart/" }, // 現代藝術：肖像、頭像、圖示、框和背景；70 幅畫不在清單裡，出現在畫面上才載
    masq: { lists: ["masq"], css: "masq/" }, azul: { lists: ["azulx"], css: "azulx/" }, evolution: { lists: ["evolution"], css: "evolution/" }, island: { lists: ["island"], css: "island/" }, // 化妝舞會：十二張面具人物照雜湊後的檔名一起載；字體和情書共用（畫面模組的 assets()）
    halli: { pics: ["strawberry", "banana", "grape", "orange"] }, roach: { pics: ["cockroach", "snail", "fly", "frog", "scorpion", "bug", "bat", "spider"] }, // 水果和動物：翻牌前先載好
  };
  var FONT = /\.(woff2?|ttf|otf)(\?|$)/i, LD = {}, keep = [], cssList = null, faceOf = {};
  function cssUrls(prefix) {
    if (!cssList) {
      cssList = [];
      var re = /url\(\s*["']?([^"')\s]+)["']?\s*\)/g;
      var walk = function (rules) {
        [].forEach.call(rules || [], function (r) {
          if (r.cssRules) walk(r.cssRules);
          var m, t = r.cssText || "", st = r.style, face = r.type === 5 && st ? [st.getPropertyValue("font-family"), st.getPropertyValue("font-weight"), st.getPropertyValue("font-style")] : null;
          re.lastIndex = 0;
          while ((m = re.exec(t))) { cssList.push(m[1]); if (face) faceOf[m[1]] = face; }
        });
      };
      [].forEach.call(document.styleSheets, function (sh) { try { walk(sh.cssRules); } catch (e) {} });
    }
    return prefix ? cssList.filter(function (u) { return u.indexOf(prefix) === 0; }) : [];
  }
  function urlsFor(mode) {
    var c = SETS[mode], out = [], seen = {};
    if (!c) return out;
    var add = function (u) { if (u && !seen[u] && !/^(data|blob):/.test(u)) { seen[u] = 1; out.push(u); } };
    (c.lists || []).forEach(function (k) { ((window.MK_ASSETS || {})[k] || []).forEach(add); });
    var mv = window.MK_VIEWS && MK_VIEWS[mode];
    if (mv && mv.assets) try { mv.assets().forEach(add); } catch (e) {}
    (c.pics || []).forEach(function (k) { add("neon/img/c-" + k + ".webp?v=@@NEON_V@@"); });
    if (c.css) cssUrls(c.css).forEach(add);
    return out;
  }
  // 一個檔案：圖片用 Image（留著參照，換畫面時直接用記憶體裡的），字體用 fetch。失敗或 15 秒沒回應就再試，最多 3 次
  function loadOne(u, done) {
    var tries = 0;
    (function go() {
      tries++;
      var fin = false, t = setTimeout(function () { end(false); }, 15000);
      var end = function (ok) { if (fin) return; fin = true; clearTimeout(t); if (ok || tries >= 3) done(ok); else setTimeout(go, 700 * tries); };
      var ff = FONT.test(u) && fontFace(u);
      if (ff) ff.load().then(function () { end(true); }, function () { end(false); });
      else if (FONT.test(u)) fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function () { end(true); }, function () { end(false); });
      else { var im = new Image(); im.onload = function () { keep.push(im); end(true); }; im.onerror = function () { end(false); }; im.src = u; }
    })();
  }
  // 樣式表裡宣告的字體：直接叫那個字體自己載（和畫面要用時是同一份），找不到才用 fetch
  function fontFace(u) {
    var f = faceOf[u], hit = null;
    if (!f || !document.fonts || !document.fonts.forEach) return null;
    var nq = function (x) { return String(x || "").replace(/["']/g, "").trim().toLowerCase(); }, wt = function (x) { x = nq(x) || "400"; return x === "normal" ? "400" : x === "bold" ? "700" : x; };
    document.fonts.forEach(function (ff) { if (!hit && nq(ff.family) === nq(f[0]) && wt(ff.weight) === wt(f[1]) && (nq(ff.style) || "normal") === (nq(f[2]) || "normal")) hit = ff; });
    return hit;
  }
  function packed(mode) { var u = U(); return !u || !u.packOk || u.packOk(mode); } // 這款的畫面程式下載好了沒（app.js 的 packLoad）
  function loadMode(mode) {
    if (!mode || !packed(mode)) return null;
    if (LD[mode]) return LD[mode];
    var list = urlsFor(mode), st = LD[mode] = { total: list.length, done: 0, bad: 0, fin: !list.length }, q = list.slice(), run = 0;
    var next = function () { while (run < 6 && q.length) { run++; loadOne(q.shift(), function (ok) { run--; st.done++; if (!ok) st.bad++; if (st.done >= st.total) st.fin = true; loadChanged(); next(); }); } };
    next();
    return st;
  }
  function stOf(mode) { return LD[mode] || (packed(mode) ? null : { total: 1, done: 0, bad: 0, fin: false }); }
  function pctOf(st) { return !st || st.fin ? 100 : Math.min(99, Math.floor((st.done * 100) / Math.max(1, st.total))); }
  var sentPct = {}, lobbyT = 0, lobbyMode = "";
  function loadSync() {
    var s = S();
    if (!s) return;
    if (s.status === "lobby") { // 在等待室選定一款 2.5 秒以上就先開始載
      if (s.mode !== lobbyMode) { lobbyMode = s.mode; clearTimeout(lobbyT); lobbyT = setTimeout(function () { var x = S(); if (x && x.status === "lobby" && x.mode === lobbyMode) loadMode(lobbyMode); }, 2500); }
    } else if (s.status === "intro" || s.status === "playing") loadMode(s.mode);
    if (s.status === "intro") {
      var p = pctOf(stOf(s.mode)), k = s.gid || "", was = sentPct[k];
      if (was == null || Math.floor(p / 20) > Math.floor(was / 20)) { sentPct[k] = p; U().post({ t: "introLoad", p: p }); } // 每多 20% 回報一次，別人看得到在動
    }
    loadPill();
  }
  function loadChanged() { var s = S(); if (s && s.status === "intro") loadSync(); }
  function loadPill() {
    var s = S(), el = box("mkLoad"), on = false, h = "";
    if (s && s.status === "intro") {
      var I = s.intro || {}, L = I.load || {}, st = stOf(s.mode), p = pctOf(st);
      var others = (s.players || []).filter(function (x) { return x.id !== s.me && x.connected !== false && !x.left && L[x.id] != null && L[x.id] < 100; });
      if (st && !st.fin) { on = true; h = '<b>載入遊戲畫面 ' + p + '%</b><i style="width:' + p + '%"></i>'; }
      else if (others.length) {
        on = true;
        h = "<b>" + (I.wait ? "時間到，" : "") + (others.length === 1 ? "等待 " + esc(others[0].name) + " 載入畫面（" + L[others[0].id] + "%）" : "等待 " + others.length + " 人載入畫面：" + others.map(function (x) { return esc(x.name) + " " + L[x.id] + "%"; }).join("、")) + "</b>" + (I.wait && s.hostId === s.me ? "<small>不想等待可點選「立即開始」</small>" : "");
      }
    }
    el.innerHTML = h;
    el.className = on ? "on" : "";
  }

  // ───────── 二、輪到你 ─────────
  function play(P, me) { return P.step === "play" && P.turn === me; }
  function coop(P, me) { var R = P.roles || {}; return (P.step === "act" && R[P.turn] && R[P.turn].owner === me) || (P.need != null && R[P.need] && R[P.need].owner === me); }
  function mj(P, me) { return (P.step === "turn" && P.turn === me) || !!(P.claim && P.claim.mine && !P.claim.chosen); }
  function bank(P, me) { return play(P, me) || (P.step === "bank" && P.banker === me); }
  var TURN = {
    splendor: function (P, me) { return P.turn === me && (P.step === "act" || P.step === "discard"); },
    azul: function (P, me) { return P.turn === me && P.step === "pick"; },
    modernart: function (P, me) { var A = P.auc; return (P.step === "play" && P.turn === me) || (P.step === "dbl" && P.dbl && P.dbl.who === me) || (P.step === "fixset" && A && A.seller === me) || !!(A && P.step === "auc" && ((A.q && A.q[A.qi] === me) || (A.type === "sealed" && A.sent.indexOf(me) < 0))); },
    boss: function (P, me) { var N = P.ng; return ((P.step === "turn" || P.step === "discard") && P.turn === me) || !!(N && (N.boss === me || (N.needYes.indexOf(me) >= 0 && N.yes[me] == null))); },
    abraca: function (P, me) { return P.step === "turn" && P.turn === me; },
    evolution: function (P, me) { var X = P.players && P.players[me]; return !!X && (P.step === "food" ? !P.myFood : P.step === "play" ? (P.turns ? P.turn === me : !X.done) : P.step === "feed" && P.turn === me && !X.auto); }, // 選食物、一起出牌是大家同時；自己按了自動餵食就不提醒
    letter: play, uno: play, liarbar: play, big2: play, sevens: play, halli: play,
    clues13: function (P, me) { return P.step === "turn" && P.turn === me; },
    brew: function (P, me) { return !!(P.mustFollow || P.myAsk || (P.step === "lead" && P.round && P.round.leader === me)); },
    island: function (P, me) { return !(window.MK_VIEWS && MK_VIEWS.island && MK_VIEWS.island.playing()) && coop(P, me); }, // 還在一張一張翻淹水卡時先不提醒
    pandemic: coop, mjtw: mj, mjjp: mj, blackjack: bank, tenhalf: bank,
    dice: function (P, me) { return P.step === "bid" && P.turn === me; },
    muffin: function (P, me) { return P.step === "turn" && P.turn === me; },
    masq: function (P, me) { return P.step === "turn" && P.turn === me; },
    cheaty: function (P, me) { return P.step === "cast" && P.turn === me; },
    fishing: function (P, me) { return P.turn === me && (P.step === "play" || P.step === "flip"); },
    holdem: function (P, me) { return P.step === "bet" && P.turn === me; },
    timeline: function (P, me) { return P.step === "place" && P.active === me; },
    draw: function (P, me) { return P.drawer === me && (P.step === "choose" || P.step === "draw"); },
    hum: function (P, me) { return P.hummer === me && (P.step === "prep" || P.step === "hum"); },
    emoji: function (P, me) { return P.giver === me && (P.step === "choose" || P.step === "clue"); },
    kwchain: function (P, me) { return P.step === "turn" && P.turn === me; },
    cards: function (P, me) { return P.step === "pick" && P.turn === me; },
    roach: function (P, me) { return (P.step === "give" && P.active === me) || (P.step === "decide" && !!P.chain && P.chain.to === me); },
  };
  var BY_NOW = { fengsheng: 1, mytrade: 1 }; // 這幾款最上面有「現在要做什麼」，黃色（st-go）就是要你動作（霧港宅邸各自調查是大家一起動，不提示）
  function isMine(s) {
    if (!s || s.status !== "playing") return false;
    var P = s.party, me = s.me;
    if (P && TURN[s.mode]) { try { return !!TURN[s.mode](P, me); } catch (e) { return false; } }
    if (BY_NOW[s.mode]) return !!document.querySelector(".tb-now.st-go");
    var head = document.querySelector(".stage .head"), t = head ? head.textContent.trim() : "";
    return /^(輪到你|換你|你的回合)/.test(t);
  }
  var was = false, lastAlert = 0, hiddenTurn = false, baseTitle = document.title, chk = false;
  function turnSoon() { if (chk) return; chk = true; requestAnimationFrame(function () { chk = false; turnCheck(); }); }
  function turnCheck() {
    var s = S(), mine = isMine(s) && !finOn;
    document.documentElement.classList.toggle("mk-myturn", mine);
    box("mkGlow").className = mine && fxOn() ? "on" : "";
    var t = mine ? "🔔 輪到你了｜" + baseTitle : baseTitle;
    if (document.title !== t) document.title = t;
    if (mine && !was) { if (document.hidden) hiddenTurn = true; else turnAlert(); }
    if (!mine) {
      hiddenTurn = false;
      var prompt = document.getElementById("mkTurn");
      if (prompt && prompt.className) { clearTimeout(prompt._t); prompt.className = ""; }
    }
    was = mine;
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && hiddenTurn && was) { hiddenTurn = false; turnAlert(); } });
  function turnAlert() {
    var now = Date.now();
    if (now - lastAlert < 2500 || !fxOn()) return;
    lastAlert = now;
    var el = box("mkTurn");
    el.innerHTML = "<b>輪到你了！</b>";
    el.className = "";
    void el.offsetWidth;
    el.className = "on";
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.className = ""; }, 1900);
    tones([784, 1175], 0.13, 0.32);
    try { if (navigator.vibrate) navigator.vibrate([90, 60, 90]); } catch (e) {}
  }

  // ── 提示音：WebAudio，音量跟著網站的音量；手機要先點過畫面才能出聲 ──
  var AC = null;
  function ctx() { try { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } } catch (e) {} return AC; }
  document.addEventListener("pointerdown", function () { var c = ctx(); if (c && c.state === "suspended") c.resume(); }, true);
  function tones(freqs, gap, len, kind) {
    var c = ctx(), v = (U() && U().state().vol) || 0;
    if (!c || c.state !== "running" || !v) return;
    var t0 = c.currentTime + 0.02;
    freqs.forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain(), t = t0 + i * gap, d = i === freqs.length - 1 ? len * 1.6 : len;
      o.type = kind || "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28 * v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
    });
  }

  // ───────── 三、遊戲結束的過場 ─────────
  var finOn = false, finT = [], finSeen = {};
  // 測試站預設不播過場、不跳「輪到你了」，免得擋住其他測試的按鈕和截圖；localStorage mk_fin=1 打開
  function fxOn() { if (!TEST || CFG.finale) return true; try { return localStorage.getItem("mk_fin") === "1"; } catch (e) { return false; } }
  function nameOf(s, id) { var p = (s.players || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : (s.party && s.party.names && s.party.names[id]) || ""; }
  function finInfo(s) {
    var P = s.party || {}, F = P.final, me = nameOf(s, s.me), o = { big: "", sub: "", rank: [], unit: "", trophy: true, lose: false, mine: false };
    if (s.mode === "telephone") return { big: "遊戲結束", sub: "所有作品已傳遞一輪", rank: [], trophy: false };
    if (s.mode === "justone" && P.total) return { big: P.score + " / " + P.total, sub: "本局共同猜中的卡片", rank: [], trophy: false };
    if (F) {
      var W = F.winners || [], none = !F.big && !W.length;
      o.big = none ? "無人獲勝" : F.big || W.join("、");
      o.sub = none ? F.none || "本局結束" : F.small || (W.length > 1 ? "平手" : "獲勝");
      o.rank = (F.rank || []).map(function (r) { return { name: r.name, score: r.score }; });
      o.unit = F.unit || ""; o.lose = P.win === false; o.trophy = !none && !o.lose;
      o.mine = !!me && W.indexOf(me) >= 0;
    } else if (s.scores && s.mode !== "kill") {
      var sc = {}; s.scores.forEach(function (x) { sc[x.id] = x.score; });
      var ps = (s.players || []).slice().sort(function (a, b) { return (sc[b.id] || 0) - (sc[a.id] || 0); }), top = ps.length ? sc[ps[0].id] || 0 : 0;
      var tops = ps.filter(function (p) { return (sc[p.id] || 0) === top; });
      if (tops.length === 1 && s.winnerId && nameOf(s, s.winnerId)) tops = [{ id: s.winnerId, name: nameOf(s, s.winnerId) }]; // 和遊戲自己的結算一樣：沒有平手就看 winnerId
      o.big = tops.map(function (p) { return p.name; }).join("、"); o.sub = tops.length > 1 ? "平手" : "獲勝";
      o.unit = s.mode === "dice" ? "顆骰子" : "分";
      o.rank = ps.map(function (p) { return { name: p.name, score: sc[p.id] || 0 }; });
      o.mine = tops.some(function (p) { return p.id === s.me; });
    } else {
      var w = nameOf(s, s.winnerId);
      o.big = w || "遊戲結束"; o.sub = w ? "獲勝" : ""; o.trophy = !!w; o.mine = !!w && s.winnerId === s.me;
    }
    if (!o.big) { o.big = "遊戲結束"; o.trophy = false; }
    return o;
  }
  // 最後發生的事：對局紀錄最後兩句，寫贏家的那句留到揭曉
  function lastLines(s, o) {
    return (s.log || []).map(function (l) { return String(l.text || ""); }).filter(function (t) { return t && t !== o.sub && !/獲勝|遊戲結束|贏了|勝利|結算|這局結束|本局結束/.test(t); }).slice(-2);
  }
  // 與 app.js 的 fullView 判斷一致：結束狀態下仍由整頁遊戲接手，就不用再蓋共用的紫色勝利畫面。
  // 內嵌在共用外框、但已自備完整結果頁的遊戲可宣告 ownFinale: true。
  function hasOwnFinale(s) {
    var views = window.MK_VIEWS, P = s.party, v = views && P && views[P.kind || s.mode];
    if (!v) return false;
    if (v.ownFinale === true) return true;
    try { return typeof v.full === "function" && !!v.full(P); } catch (e) { return false; }
  }
  function finStart(s) {
    if (hasOwnFinale(s) || !fxOn() || finSeen[s.gid]) return;
    finSeen[s.gid] = true;
    var o = finInfo(s), last = lastLines(s, o), GI = U().GI, me = nameOf(s, s.me);
    // 分數是數字：同分同名次；不是數字（風聲寫「獲勝」「死亡」）：贏的排前面，不寫名次
    var num = o.rank.every(function (r) { return typeof r.score === "number"; }), no = 0;
    var list = num ? o.rank : o.rank.filter(function (r) { return r.score === "獲勝"; }).concat(o.rank.filter(function (r) { return r.score !== "獲勝"; }));
    var rank = list.slice(0, 8).map(function (r, i) {
      var mine = me && String(r.name).indexOf(me) === 0;
      if (!num) no = ""; else if (!i || r.score !== list[i - 1].score) no = i + 1;
      return '<li class="' + (mine ? "me" : "") + '" style="--d:' + i + '"><em>' + no + "</em><span>" + esc(r.name) + "</span><b>" + esc(r.score === "" || r.score == null ? "" : r.score + (o.unit && typeof r.score === "number" ? " " + o.unit : "")) + "</b></li>";
    }).join("");
    var conf = "";
    if (o.trophy) for (var i = 0; i < 28; i++) conf += '<i style="left:' + Math.round(Math.random() * 100) + "%;--c:" + ["#ffd54a", "#ff7a9c", "#6fd6ff", "#9dff8a", "#c79bff", "#ffffff"][i % 6] + ";--d:" + (Math.random() * 0.9).toFixed(2) + "s;--x:" + Math.round(Math.random() * 120 - 60) + "px;--r:" + Math.round(Math.random() * 720 - 360) + 'deg"></i>';
    var el = box("mkFin");
    el.innerHTML = '<div class="f-conf">' + conf + '</div><div class="f-in">' +
      '<div class="f-p1"><div class="f-stamp">遊戲結束</div>' + (last.length ? '<div class="f-last"><small>最後的紀錄</small>' + last.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div>" : "") + "</div>" +
      '<div class="f-p2"><div class="f-drum">' + (o.trophy ? "獲勝的是" : o.lose ? "結果是" : "本局") + '<span class="f-dots"><b>・</b><b>・</b><b>・</b></span></div>' +
      '<div class="f-win' + (o.lose ? " lose" : "") + '">' + (o.trophy ? '<div class="f-cup">' + GI("trophy") + "</div>" : "") + '<div class="f-big' + (Array.from(o.big).length > 6 ? " long" : "") + '">' + esc(o.big) + "</div>" + (o.sub ? '<div class="f-sub">' + esc(o.sub) + "</div>" : "") + (o.mine ? '<div class="f-me">恭喜你獲勝</div>' : "") + "</div>" +
      (rank ? '<ol class="f-rank">' + rank + "</ol>" : "") + "</div>" +
      "</div>" + '<div class="f-tap">點選畫面以跳過</div>';
    finOn = true;
    el.className = "on p1" + (calm ? " calm" : "");
    turnCheck();
    tones([196, 147], 0.16, 0.25, "triangle");
    finT.push(setTimeout(function () { el.className = el.className.replace("p1", "p2"); }, 2300));
    finT.push(setTimeout(finReveal, 3500));
    finT.push(setTimeout(finClose, 11000));
  }
  function finReveal() {
    var el = document.getElementById("mkFin");
    if (!el || !finOn || / p3/.test(el.className)) return;
    el.className = el.className.replace(/ p[12]/, "") + " p3";
    var lose = !!el.querySelector(".f-win.lose"), cup = !!el.querySelector(".f-cup");
    if (lose) tones([523, 440, 349], 0.2, 0.3, "triangle"); else if (cup) tones([523, 659, 784, 1047], 0.11, 0.22, "triangle"); else tones([659, 784], 0.14, 0.25);
    var tap = el.querySelector(".f-tap"); if (tap) tap.textContent = "點選畫面查看完整結果";
  }
  function finClose() {
    finT.forEach(clearTimeout); finT = [];
    var el = document.getElementById("mkFin");
    if (el && finOn) { el.className = el.className.replace(/\bon\b/, "off"); setTimeout(function () { if (!finOn) { el.className = ""; el.innerHTML = ""; } }, 400); }
    finOn = false;
    turnSoon();
  }
  document.addEventListener("click", function (e) {
    if (!finOn || !e.target.closest || !e.target.closest("#mkFin")) return;
    e.preventDefault(); e.stopPropagation();
    if (/ p3/.test(document.getElementById("mkFin").className)) finClose(); else { finT.forEach(clearTimeout); finT = [setTimeout(finClose, 9000)]; finReveal(); }
  }, true);

  // ── 遊戲中圖片沒載到：等一下再載一次（同一張最多 3 次） ──
  var imgTry = {};
  document.addEventListener("error", function (e) {
    var im = e.target;
    if (!im || im.tagName !== "IMG") return;
    var u = im.getAttribute("src");
    if (!u || /^(data|blob):/.test(u)) return;
    var n = (imgTry[u] = (imgTry[u] || 0) + 1);
    if (n > 3) return;
    setTimeout(function () { if (im.getAttribute("src") !== u) return; im.removeAttribute("src"); im.setAttribute("src", u); }, 700 * n * n);
  }, true);

  // ── 樣式：放在最上層，不擋點擊（過場除外） ──
  var css = document.createElement("style");
  css.textContent =
    "#mkGlow{position:fixed;inset:0;z-index:9990;pointer-events:none;opacity:0;transition:opacity .35s;box-shadow:inset 0 0 0 3px #ffbf2e,inset 0 0 26px 6px rgba(255,176,40,.55)}" +
    "#mkGlow.on{opacity:1;animation:mkGlow 1.8s ease-in-out infinite}" +
    "@keyframes mkGlow{50%{box-shadow:inset 0 0 0 4px #ffe07a,inset 0 0 40px 12px rgba(255,176,40,.75)}}" +
    "#mkTurn{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 14px + var(--mk-turn-offset,0px));z-index:9995;pointer-events:none;visibility:hidden;opacity:0;transform:translate(-50%,-14px);transition:transform .38s cubic-bezier(.2,1.35,.45,1),opacity .18s ease,visibility 0s linear .38s;padding:12px 30px;border-radius:999px;background:linear-gradient(180deg,#ffe38a,#ffb21f);color:#3b2200;box-shadow:0 10px 30px rgba(0,0,0,.45),0 0 0 2px rgba(255,255,255,.55) inset;white-space:nowrap}" +
    "#mkTurn b{font-size:22px;font-weight:900;letter-spacing:.08em;line-height:1.4}" +
    "#mkTurn.on{visibility:visible;opacity:1;transform:translate(-50%,0);transition-delay:0s}" +
    "#mkLoad{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:9994;pointer-events:none;transform:translate(-50%,-180%);transition:transform .3s;max-width:calc(100vw - 32px);padding:9px 18px 11px;border-radius:16px;background:rgba(18,12,30,.92);color:#fff;box-shadow:0 6px 22px rgba(0,0,0,.4);text-align:center;overflow:hidden}" +
    "#mkLoad.on{transform:translate(-50%,0)}" +
    "#mkLoad b{display:block;font-size:14px;font-weight:700;line-height:1.6}#mkLoad small{display:block;margin-top:4px;font-size:12px;line-height:1.6;color:#d8cfee}" +
    "#mkLoad i{position:absolute;left:0;bottom:0;height:3px;background:#ffc94a;transition:width .3s}" +
    "#mkFin{position:fixed;inset:0;z-index:9998;display:none;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 24px) 22px calc(env(safe-area-inset-bottom,0px) + 24px);background:#0b0716 radial-gradient(circle at 50% 38%,#3a1e5c,#0b0716 70%);color:#fff;text-align:center;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#mkFin.on,#mkFin.off{display:flex}#mkFin.on{animation:mkFade .35s ease-out}#mkFin.off{opacity:0;transition:opacity .35s}" +
    "@keyframes mkFade{from{opacity:0}}" +
    "#mkFin .f-in{position:relative;width:100%;max-width:440px;max-height:calc(100% - 30px);margin-bottom:30px;display:grid;align-items:center}" +
    "#mkFin .f-p1,#mkFin .f-p2{grid-area:1/1;transition:opacity .45s,transform .45s}" +
    "#mkFin .f-p2{opacity:0;pointer-events:none}#mkFin.p2 .f-p1,#mkFin.p3 .f-p1{opacity:0;transform:scale(.94)}#mkFin.p2 .f-p2,#mkFin.p3 .f-p2{opacity:1}" +
    "#mkFin .f-stamp{display:inline-block;padding:10px 26px;border:4px solid #ffcf52;border-radius:14px;color:#ffd96b;font-size:44px;font-weight:900;letter-spacing:.12em;line-height:1.3;text-shadow:0 0 18px rgba(255,190,60,.55);animation:mkStamp .55s cubic-bezier(.2,1.5,.4,1) both;transform:rotate(-4deg)}" +
    "@keyframes mkStamp{from{opacity:0;transform:scale(1.8) rotate(-4deg)}to{opacity:1;transform:scale(1) rotate(-4deg)}}" +
    "#mkFin .f-last{margin-top:26px;animation:mkUp .5s .5s ease-out both}#mkFin .f-last small{display:block;font-size:13px;color:#bfb2dc;letter-spacing:.1em;line-height:1.6;margin-bottom:6px}" +
    "#mkFin .f-last p{margin:0 0 8px;font-size:17px;line-height:1.7;color:#f2ecff}" +
    "@keyframes mkUp{from{opacity:0;transform:translateY(12px)}}" +
    "#mkFin .f-drum{font-size:24px;font-weight:700;color:#e6dcff;line-height:1.6}#mkFin.p3 .f-drum{display:none}" +
    "#mkFin .f-dots b{display:inline-block;animation:mkDot 1s infinite}#mkFin .f-dots b:nth-child(2){animation-delay:.2s}#mkFin .f-dots b:nth-child(3){animation-delay:.4s}" +
    "@keyframes mkDot{50%{opacity:.2;transform:translateY(-4px)}}" +
    "#mkFin .f-win{display:none}#mkFin.p3 .f-win{display:block;animation:mkPop .6s cubic-bezier(.2,1.5,.4,1) both}" +
    "@keyframes mkPop{from{opacity:0;transform:scale(.6)}}" +
    "#mkFin .f-cup{width:84px;height:84px;margin:0 auto 10px;filter:drop-shadow(0 0 18px rgba(255,200,70,.6))}#mkFin .f-cup svg,#mkFin .f-cup img{width:100%;height:100%}" +
    "#mkFin .f-big{font-size:40px;font-weight:900;line-height:1.35;color:#ffd96b;text-shadow:0 0 22px rgba(255,190,60,.45);word-break:break-word}#mkFin .f-big.long{font-size:30px}" +
    "#mkFin .lose .f-big{color:#c9c2db;text-shadow:none}" +
    "#mkFin .f-sub{margin-top:8px;font-size:18px;line-height:1.7;color:#f2ecff}#mkFin .f-me{display:inline-block;margin-top:12px;padding:4px 16px;border-radius:999px;background:#ffcf52;color:#3b2200;font-weight:900;font-size:16px;line-height:1.6}" +
    "#mkFin .f-rank{list-style:none;margin:22px auto 0;padding:0;max-width:340px;display:none;text-align:left}#mkFin.p3 .f-rank{display:block}" +
    "#mkFin .f-rank li{display:flex;align-items:center;gap:10px;padding:8px 12px;margin-bottom:8px;border-radius:10px;background:rgba(255,255,255,.08);font-size:16px;line-height:1.5;animation:mkUp .4s both;animation-delay:calc(.5s + var(--d) * .18s)}" +
    "#mkFin .f-rank li.me{background:rgba(255,207,82,.2);box-shadow:inset 0 0 0 1px rgba(255,207,82,.6)}" +
    "#mkFin .f-rank em{font-style:normal;width:22px;color:#ffd96b;font-weight:900;text-align:center}#mkFin .f-rank span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mkFin .f-rank b{color:#ffd96b;white-space:nowrap}" +
    "#mkFin .f-tap{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);font-size:13px;line-height:1.6;color:#a99cc8;animation:mkUp .4s 1.2s both}" +
    "#mkFin .f-conf{position:absolute;inset:0;pointer-events:none;display:none}#mkFin.p3 .f-conf{display:block}" +
    "#mkFin .f-conf i{position:absolute;top:-16px;width:9px;height:14px;border-radius:2px;background:var(--c);animation:mkConf 2.8s var(--d) cubic-bezier(.3,.6,.6,1) both}" +
    "@keyframes mkConf{to{transform:translate(var(--x),105vh) rotate(var(--r));opacity:.85}}" +
    "#mkFin.calm *{animation:none!important;transition:none!important}#mkFin.calm .f-conf{display:none!important}" +
    "@media (max-height:600px){#mkFin .f-stamp{font-size:36px}#mkFin .f-big{font-size:32px}#mkFin .f-cup{width:64px;height:64px}#mkFin .f-rank li{padding:6px 12px}}";
  document.head.appendChild(css);

  window.MK_FLOW = {
    packed: function () { cssList = null; var s = S(); if (s && s.status !== "lobby") loadSync(); else loadPill(); }, // 遊戲畫面剛下載好：樣式表變了，重新找圖片網址；已經開場的話馬上接著載圖
    // 收到新狀態：prev 是上一個狀態
    state: function (prev) {
      var s = S();
      if (!s) return;
      if (finOn && (s.status === "lobby" || s.status === "intro" || (prev && prev.gid !== s.gid))) finClose();
      if (prev && prev.gid === s.gid && prev.status === "playing" && s.status === "ended") finStart(s);
      loadSync();
    },
    rendered: function () {
      var s = S();
      if (!s) { if (finOn) finClose(); box("mkLoad").className = ""; }
      turnSoon();
    },
    // 測試用
    info: function () { var s = S(); return { mine: isMine(s), load: s ? LD[s.mode] || null : null, fin: finOn, urls: s ? urlsFor(s.mode) : [] }; },
    finale: function () { var s = S(); if (s) { finSeen[s.gid] = false; finStart(s); } },
  };
})();
