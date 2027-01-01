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
  var MJPIC = ["mj-f", "mj-b0", "mj-b1", "mj-b2", "mj-b3", "mj-h", "mj-k", "mj-kh", "mj-bt", "mjw-chi", "mjw-pon", "mjw-kan", "mjw-ting", "mjw-hu", "mjw-tsumo", "mjw-hua", "mjw-riichi", "mjw-draw"];
  var SETS = {
    clues13: { lists: ["clues"], css: "clues/" }, quacks: { lists: ["quacks"], css: "quacks/" }, splendor: { lists: ["splendor"], css: "splendor/" },
    letter: { lists: ["letter", "faces"], css: "letter/" }, fengsheng: { lists: ["fs"], css: "fs/" }, abraca: { css: "abraca/" }, brew: { css: "brew/" }, mystery: { lists: ["mystery"], css: "mystery/" }, cheaty: { lists: ["cheaty"], css: "cheaty/" },
    modernart: { lists: ["modernart"], css: "modernart/" }, // 現代藝術：肖像、頭像、圖示、框和背景；70 幅畫不在清單裡，出現在畫面上才載
    masq: { lists: ["masq"], css: "masq/" }, azul: { lists: ["azulx"], css: "azulx/" }, evolution: { lists: ["evolution"], css: "evolution/" }, island: { lists: ["island"], css: "island/" }, heist: { lists: ["heist"], css: "heist/" }, pandemic: { lists: ["pandemic"], css: "pandemic/" }, // 化妝舞會：十二張面具人物照雜湊後的檔名一起載；字體和情書共用（畫面模組的 assets()）
    omen: { css: "omen/" }, // 異變奇談：一個主題一套圖，要載哪些由畫面模組的 assets() 依選到的主題列
    mjtw: { pics: MJPIC }, mjjp: { pics: MJPIC }, // 牌面和大字
    big2: {}, sevens: {}, fishing: {}, chinese: {}, holdem: {}, blackjack: {}, tenhalf: {}, dice: {}, liarbar: {}, // 撲克牌、吹牛骰、騙子酒吧：清單由 src/pk/view.js、src/bar/view.js 的 assets() 列
    bingo: {}, // 音樂賓果的大字：清單在 src/bingofx.js 的 assets()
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
  // all：「網路不好怎麼辦」用，連開場不載、用到才載的圖也列進來（MK_ASSETS 裡結尾是 + 的清單、畫面模組的 assetsAll()）
  function urlsFor(mode, all) {
    var c = SETS[mode], out = [], seen = {};
    if (!c) return out;
    var add = function (u) { if (u && !seen[u] && !/^(data|blob):/.test(u)) { seen[u] = 1; out.push(u); } };
    (c.lists || []).forEach(function (k) { ((window.MK_ASSETS || {})[k] || []).forEach(add); if (all) ((window.MK_ASSETS || {})[k + "+"] || []).forEach(add); });
    var mv = window.MK_VIEWS && MK_VIEWS[mode];
    if (mv && all && mv.assetsAll) try { mv.assetsAll().forEach(add); } catch (e) {}
    if (mv && mv.assets) try { mv.assets().forEach(add); } catch (e) {}
    (c.pics || []).forEach(function (k) { add("neon/img/" + (k.indexOf("mj") ? "c-" : "") + k + ".webp?v=@@NEON_V@@"); });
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
  // 同一款遊戲可能有好幾套圖（異變奇談的主題）：畫面模組有 assetKey() 時，每一套各記各的進度
  function lkey(mode) { var v = window.MK_VIEWS && MK_VIEWS[mode]; return mode + (v && v.assetKey ? "|" + v.assetKey() : ""); }
  function loadMode(mode) {
    if (!mode || !packed(mode)) return null;
    var lk = lkey(mode);
    if (LD[lk]) return LD[lk];
    var list = urlsFor(mode), st = LD[lk] = { total: list.length, done: 0, bad: 0, fin: !list.length }, q = list.slice(), run = 0;
    var next = function () { while (run < 6 && q.length) { run++; loadOne(q.shift(), function (ok) { run--; st.done++; if (!ok) st.bad++; if (st.done >= st.total) st.fin = true; loadChanged(); next(); }); } };
    next();
    return st;
  }
  function stOf(mode) { return LD[lkey(mode)] || (packed(mode) ? null : { total: 1, done: 0, bad: 0, fin: false }); }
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
    pandemic: function (P, me) { return !(window.MK_VIEWS && MK_VIEWS.pandemic && MK_VIEWS.pandemic.playing()) && coop(P, me); }, // 抽牌、感染的過程播完才提醒
    omen: function (P, me) { return P.step === "pick" ? !!P.P[me] && !P.P[me].ch : P.step !== "over" && P.actor === me; }, // 異變奇談：輪到自己，或有事情等自己決定
    mjtw: mj, mjjp: mj, blackjack: bank, tenhalf: bank,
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
    if (BY_NOW[s.mode]) return !!document.querySelector(".tb-now.st-go, .nw.st-go");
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
    if (S().party && (S().party.kind === "mahjong" || /^(big2|sevens|fishing|chinese|holdem|blackjack|tenhalf|dice|liarbar)$/.test(S().party.kind))) return; // 麻將每幾秒就輪到一次，有自己的摸牌動畫和聲音，不跳大字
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
  // 聲音要在「使用者操作的當下」解鎖：滑鼠按下去就算；手機按下去不算，要等手指放開（pointerup、touchend、click），只聽 pointerdown 會一直解不開
  function wake() { var c = ctx(); if (c && c.state !== "running" && c.state !== "closed") try { var r = c.resume(); if (r && r.catch) r.catch(function () {}); } catch (e) {} } // iPhone 接完電話、切回來時是 interrupted，也要再叫醒
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (k) { document.addEventListener(k, wake, { capture: true, passive: true }); });
  window.MK_SOUND = { ctx: ctx };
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
  var finOn = false, finT = [], finSeen = {}, finWin = [], finKind = "";
  // 測試站預設不播過場、不跳「輪到你了」，免得擋住其他測試的按鈕和截圖；localStorage mk_fin=1 打開
  function fxOn() { if (!TEST || CFG.finale) return true; try { return localStorage.getItem("mk_fin") === "1"; } catch (e) { return false; } }
  function nameOf(s, id) { var p = (s.players || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : (s.party && s.party.names && s.party.names[id]) || ""; }
  // 誰贏、要不要慶祝（名次由結算頁顯示）
  function finInfo(s) {
    var P = s.party || {}, F = P.final, o = { win: [], sub: "", trophy: false, lose: false };
    if (s.mode === "telephone" || (s.mode === "justone" && P.total)) return o;
    if (F) {
      o.win = F.winners || []; o.sub = F.big ? F.small || "" : ""; o.lose = P.win === false; o.trophy = (!!F.big || o.win.length > 0) && !o.lose;
    } else if (s.scores && s.mode !== "kill") {
      var sc = {}; s.scores.forEach(function (x) { sc[x.id] = x.score; });
      var ps = s.players || [], top = Math.max.apply(null, ps.map(function (p) { return sc[p.id] || 0; })), tops = ps.filter(function (p) { return (sc[p.id] || 0) === top; });
      if (tops.length === 1 && s.winnerId && nameOf(s, s.winnerId)) tops = [{ name: nameOf(s, s.winnerId) }]; // 和遊戲自己的結算一樣：沒有平手就看 winnerId
      o.win = tops.map(function (p) { return p.name; }); o.trophy = !!o.win.length;
    } else { var w = nameOf(s, s.winnerId); if (w) { o.win = [w]; o.trophy = true; } }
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
  function idOf(s, n) {
    var hit = (s.players || []).filter(function (p) { return p.name === n; })[0], nm = s.party && s.party.names;
    return hit ? hit.id : (nm && Object.keys(nm).filter(function (id) { return nm[id] === n; })[0]) || "";
  }
  // 過場：招牌「遊戲結束」和最後的紀錄 → 大家的頭像輪流亮燈，停在贏家 → 打開結算頁（頒獎台升起、撒彩帶）。名次只在結算頁顯示，這裡不重複
  function finStart(s) {
    if (hasOwnFinale(s) || !fxOn() || finSeen[s.gid]) return;
    finSeen[s.gid] = true;
    var o = finInfo(s), last = lastLines(s, o), nm = (s.party && s.party.names) || {}, AV = window.MK_AV;
    var ids = (s.players || []).map(function (p) { return p.id; }); Object.keys(nm).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    ids = ids.slice(0, 10);
    var pic = function (id) { var u = AV && AV.src(id); return u ? '<img src="' + u + '" alt="" draggable="false">' : "<i>" + esc(nameOf(s, id).replace(/🤖\s*/g, "").charAt(0)) + "</i>"; };
    finWin = o.win.map(function (n) { return idOf(s, n); }).filter(function (id) { return ids.indexOf(id) >= 0; });
    var conf = "";
    if (o.trophy) for (var i = 0; i < 40; i++) conf += '<i class="k' + (i % 3) + '" style="left:' + Math.round(Math.random() * 100) + "%;--c:" + ["#ffd76a", "#e5342b", "#fff3cf", "#2fc4bb", "#d99a42"][i % 5] + ";--d:" + (Math.random() * 1.1).toFixed(2) + "s;--x:" + Math.round(Math.random() * 140 - 70) + "px;--r:" + Math.round(Math.random() * 900 - 450) + 'deg"></i>';
    var el = box("mkFin"), sign = function (t, c) { return '<div class="f-sign ' + c + '"><b>' + t + "</b></div>"; };
    el.innerHTML = '<div class="f-bg"></div><div class="f-in">' +
      '<div class="f-p1">' + sign("遊戲結束", "") + (last.length ? '<div class="f-last"><small>最後的紀錄</small>' + last.map(function (t) { return "<p>" + esc(t.replace(/🤖\s*/g, "")) + "</p>"; }).join("") + "</div>" : "") + "</div>" +
      '<div class="f-p2">' + sign(o.trophy ? "獲勝的是" : o.lose ? "結果是" : "看看結果", "go") + '<div class="f-fs' + (ids.length > 6 ? " many" : ids.length > 4 ? " six" : ids.length === 4 ? " four" : "") + '">' + ids.map(function (id) { return '<span data-id="' + esc(id) + '">' + pic(id) + "<small>" + esc(nameOf(s, id).replace(/🤖\s*/g, "")) + "</small></span>"; }).join("") + "</div></div>" +
      '</div><div class="f-tap">點選畫面以跳過</div><div class="f-burst"></div><div class="f-conf">' + conf + "</div>";
    ["gold", "silver", "bronze"].forEach(function (k) { if (window.Image) new Image().src = "neon/img/pod-" + k + ".webp?v=@@NEON_V@@"; }); // 頒獎台先載好，揭曉時才不會慢一拍出現
    finOn = true; finKind = o.lose ? "lose" : o.trophy ? "win" : "";
    el.className = "on p1" + (calm ? " calm" : "");
    turnCheck();
    tones([196, 147], 0.16, 0.25, "triangle");
    finT.push(setTimeout(finRun, 2300));
  }
  // 頭像輪流亮燈：越來越慢，最後停在贏家（平手就一起亮）
  function finRun() {
    var el = document.getElementById("mkFin");
    if (!el || !finOn) return;
    el.className = el.className.replace("p1", "p2");
    var L = [].slice.call(el.querySelectorAll(".f-fs span")), at = -1, t = 420, gap = 80, end = finWin.length ? L.map(function (x) { return x.dataset.id; }).indexOf(finWin[0]) : -1;
    if (calm || L.length < 2) return finT.push(setTimeout(finReveal, 900));
    var steps = 10 + ((end < 0 ? 0 : end - 9) % L.length + L.length) % L.length, k = 0;
    var light = function (f) { L.forEach(function (x, i) { x.className = f(x, i) ? "lit" : ""; }); };
    for (; k < steps; k++) { finT.push(setTimeout(function () { at = (at + 1) % L.length; light(function (x, i) { return i === at; }); }, t)); gap = Math.min(230, gap * 1.1); t += gap; }
    if (finKind === "win" && finWin.length) finT.push(setTimeout(function () { el.className += finWin.length > 1 ? " hit tie" : " hit"; light(function (x) { return finWin.indexOf(x.dataset.id) >= 0; }); }, t));
    else finT.push(setTimeout(function () { light(function () { return true; }); }, t));
    finT.push(setTimeout(finReveal, t + 620));
  }
  function finReveal() {
    var el = document.getElementById("mkFin"), root = document.documentElement;
    if (!el || !finOn) return;
    finT.forEach(clearTimeout); finT = [];
    finOn = false;
    el.className = "on p3 " + finKind + (calm ? " calm" : "");
    if (!calm) { root.classList.add("fin-go"); setTimeout(function () { root.classList.remove("fin-go"); }, 2600); }
    if (finKind === "lose") tones([523, 440, 349], 0.2, 0.3, "triangle"); else if (finKind) tones([523, 659, 784, 1047], 0.11, 0.22, "triangle"); else tones([659, 784], 0.14, 0.25);
    finT.push(setTimeout(finClose, calm ? 400 : 4400));
    turnSoon();
  }
  function finClose() {
    finT.forEach(clearTimeout); finT = [];
    var el = document.getElementById("mkFin");
    if (el) { el.className = ""; el.innerHTML = ""; }
    document.documentElement.classList.remove("fin-go");
    if (finOn) { finOn = false; turnSoon(); }
  }
  document.addEventListener("click", function (e) {
    if (!finOn || !e.target.closest || !e.target.closest("#mkFin")) return;
    e.preventDefault(); e.stopPropagation();
    finReveal();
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
    // 結束過場：招牌、街景和頭像框沿用大廳的圖
    "#mkFin{position:fixed;inset:0;z-index:9998;display:none;align-items:flex-start;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + max(28px,23vh)) 20px calc(env(safe-area-inset-bottom,0px) + 56px);color:#f6ead2;text-align:center;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#mkFin.on{display:flex;background:#03070e}#mkFin.p3{pointer-events:none;background:none}" + // 底色一開始就蓋滿，結算頁才不會先露出來
    "#mkFin .f-bg{position:absolute;inset:0;background:radial-gradient(90% 60% at 50% 42%,rgba(4,26,30,.35),rgba(2,10,14,.9)),#03070e url(hall/img/bg-m.webp?v=@@HALL_V@@) center/cover no-repeat;animation:mkFade .35s ease-out;transition:opacity .45s}#mkFin.p3 .f-bg,#mkFin.p3 .f-in,#mkFin.p3 .f-tap{opacity:0;animation:none}" +
    "@media (min-width:1000px){#mkFin .f-bg{background-image:radial-gradient(60% 60% at 50% 42%,rgba(4,26,30,.35),rgba(2,10,14,.9)),url(hall/img/bg-d.webp?v=@@HALL_V@@)}}" +
    "@keyframes mkFade{from{opacity:0}}@keyframes mkUp{from{opacity:0;transform:translateY(14px)}}" +
    "#mkFin .f-in{position:relative;width:100%;max-width:560px;display:grid;align-items:start;transition:opacity .3s}" +
    "#mkFin .f-p1,#mkFin .f-p2{grid-area:1/1;min-width:0;transition:opacity .35s}#mkFin .f-p2{opacity:0}#mkFin.p2 .f-p1{opacity:0}#mkFin.p2 .f-p2{opacity:1}" +
    "#mkFin .f-sign{display:grid;place-items:center;width:min(100%,400px);aspect-ratio:268/64;margin:0 auto;background:url(hall/img/sign.webp?v=@@HALL_V@@) center/100% 100% no-repeat;filter:drop-shadow(0 0 22px rgba(255,50,50,.45));animation:mkSign .5s cubic-bezier(.2,1.4,.4,1) both}#mkFin .f-p2 .f-sign{animation:none}" +
    "#mkFin .f-sign b{font-size:clamp(30px,9.6vw,42px);font-weight:700;line-height:1;letter-spacing:.14em;margin-right:-.14em;color:#ffe9e2;text-shadow:0 0 2px #ff9a8c,0 0 9px #ff3b30,0 0 22px #ff1f1f;animation:mkNeon 1.1s .25s steps(1) both}#mkFin .f-p2 .f-sign b{animation:none}#mkFin .f-sign.go b{color:#fff4cf;text-shadow:0 0 2px #ffdf9a,0 0 9px #ffb62e,0 0 22px #ff9a1f}" +
    "@keyframes mkSign{from{opacity:0;transform:scale(1.5)}}@keyframes mkNeon{0%{opacity:.15}14%{opacity:1}20%{opacity:.25}34%{opacity:1}42%{opacity:.4}50%{opacity:1}}" +
    "#mkFin .f-last{width:min(100%,400px);margin:26px auto 0;padding:14px 20px 16px;border-radius:16px;background:rgba(3,24,26,.82);box-shadow:inset 0 0 0 1.5px rgba(214,190,146,.42),0 10px 26px rgba(0,0,0,.45);animation:mkUp .5s .55s ease-out both}#mkFin .f-last small{display:block;margin-bottom:6px;font-size:15px;font-weight:700;letter-spacing:.1em;line-height:1.6;color:#ffd98a}#mkFin .f-last p{margin:0;padding:6px 0;font-size:17px;line-height:1.6;overflow-wrap:anywhere}#mkFin .f-last p+p{border-top:1px solid rgba(214,190,146,.24)}" +
    "#mkFin .f-fs{display:flex;flex-wrap:wrap;justify-content:center;gap:18px 20px;margin-top:38px}#mkFin .f-fs span{display:grid;justify-items:center;gap:8px;width:86px;transition:transform .16s}#mkFin .f-fs :is(img,i){filter:brightness(.42) saturate(.6);transition:filter .12s}#mkFin .f-fs small{opacity:.62}#mkFin .f-fs i{display:grid;place-items:center;font-size:32px;font-weight:800;font-style:normal;line-height:1;color:#2a1a08}#mkFin .f-fs :is(img,i){display:block;width:78px;height:78px;padding:3px;border-radius:50%;object-fit:cover;background:linear-gradient(155deg,#fffaf0,#9a948a 32%,#55514b 52%,#e8dfcf 74%,#8a8378)}#mkFin .f-fs small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;font-weight:700;line-height:1.4}" +
    "#mkFin .f-fs .lit{transform:scale(1.12)}#mkFin .f-fs .lit small{opacity:1}#mkFin .f-fs .lit :is(img,i){filter:none;background:linear-gradient(155deg,#fff4c4,#ffbe3a 45%,#a86d12 62%,#ffe59a);box-shadow:0 0 0 2px rgba(255,214,120,.55),0 0 26px 6px rgba(255,180,50,.8)}#mkFin.hit .f-fs :is(img,i){filter:brightness(.3) saturate(.4)}#mkFin.hit .f-fs .lit :is(img,i){filter:none}#mkFin.hit .f-fs .lit{transform:scale(1.28);transition:transform .35s cubic-bezier(.2,1.6,.4,1)}#mkFin.hit.tie .f-fs .lit{transform:scale(1.1)}#mkFin.hit .f-fs .lit small{color:#ffdc8f}" +
    "#mkFin .f-fs.four{gap:26px 40px;max-width:290px;margin-inline:auto}#mkFin .f-fs.four span{width:100px}#mkFin .f-fs.four :is(img,i){width:94px;height:94px}" +
    "#mkFin .f-fs.six{gap:22px 18px;max-width:310px;margin-inline:auto}#mkFin .f-fs.six :is(img,i){width:82px;height:82px}" +
    "#mkFin .f-fs.many{gap:14px 10px}#mkFin .f-fs.many span{width:72px}#mkFin .f-fs.many :is(img,i){width:64px;height:64px}#mkFin .f-fs.many small{font-size:15px}" +
    "#mkFin .f-tap{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);transform:translateX(-50%);padding:6px 18px;border-radius:999px;background:rgba(3,20,24,.7);box-shadow:inset 0 0 0 1px rgba(214,190,146,.35);font-size:15px;line-height:1.6;color:#e9dfc8;white-space:nowrap;animation:mkFade .4s 1s both}" +
    "#mkFin .f-conf,#mkFin .f-burst{position:absolute;inset:0;pointer-events:none;display:none}#mkFin.p3.win .f-conf,#mkFin.p3.win .f-burst{display:block}" +
    "#mkFin .f-burst{background:radial-gradient(circle at 50% 36%,rgba(255,240,190,.9),rgba(255,190,70,.35) 22%,transparent 52%);animation:mkBurst .8s ease-out both}@keyframes mkBurst{from{opacity:1;transform:scale(.5)}to{opacity:0;transform:scale(1.7)}}" +
    "#mkFin .f-conf i{position:absolute;top:-24px;width:9px;height:15px;border-radius:2px;background:linear-gradient(160deg,rgba(255,255,255,.55),transparent 45%),var(--c);animation:mkConf 2.9s var(--d) cubic-bezier(.3,.5,.6,1) both}#mkFin .f-conf .k1{width:6px;height:20px;border-radius:6px}#mkFin .f-conf .k2{width:10px;height:10px;border-radius:50%}" +
    "@keyframes mkConf{to{transform:translate(var(--x),calc(100vh + 40px)) rotate(var(--r));opacity:.9}}" +
    "#mkFin.calm *{animation:none!important;transition:none!important}#mkFin.calm .f-conf,#mkFin.calm .f-burst{display:none!important}" +
    "@media (min-width:1000px){#mkFin .f-in{max-width:820px}#mkFin .f-fs.four,#mkFin .f-fs.six{max-width:none}#mkFin .f-fs.six :is(img,i){width:104px;height:104px}#mkFin .f-fs.many{max-width:660px;margin-inline:auto}#mkFin .f-fs.four span{width:118px}#mkFin .f-fs.four :is(img,i){width:112px;height:112px}#mkFin .f-sign{width:480px}#mkFin .f-sign b{font-size:52px}#mkFin .f-last{width:480px}#mkFin .f-fs{gap:26px 30px;margin-top:52px}#mkFin .f-fs span{width:118px}#mkFin .f-fs :is(img,i){width:108px;height:108px}#mkFin .f-fs small{font-size:19px}#mkFin .f-fs.many span{width:104px}#mkFin .f-fs.many :is(img,i){width:92px;height:92px}}" +
    "@media (max-height:600px){#mkFin .f-sign{width:300px}#mkFin .f-sign b{font-size:32px}#mkFin .f-last,#mkFin .f-fs{margin-top:16px}}";
  document.head.appendChild(css);

  // ───────── 四、把畫面存在裝置上，和「網路不好怎麼辦」 ─────────
  // sw.js 會把看過的圖片、字體和遊戲畫面程式留在裝置上，下次不用再下載（只有伺服器版啟用）。
  // 「網路不好怎麼辦」：在網路順的地方，把一整類遊戲要用的檔案一次存好（和 sw.js 同一個存放處 jb-art-1），之後到網路不好的地方，打開遊戲不用等畫面。
  // 存過哪幾類記在 localStorage 的 mk_stash（類別 → 當時的網站版本、沒存到的數量）；網站更新後再打開，會自己把換過的檔案補齊（topUp）
  var ART = "jb-art-1", PAGE = "jb-page-1", STASH = "mk_stash", DL = { cat: "", queue: [], total: 0, done: 0, bad: 0, quiet: false, step: "" };
  var canStash = !!(CFG.server && window.caches && navigator.serviceWorker && window.Promise);
  function rootUrl() { return location.href.replace(/[?#].*$/, "").replace(/[^\/]*$/, ""); }
  // 第一次打開網站時 sw.js 還沒接手，這一頁不會被它存到：補存一次首頁和 config.js，下次沒網路也打得開
  function keepPage() {
    var root = rootUrl();
    caches.open(PAGE).then(function (c) {
      [[root, root + "?fresh=1"], [root + "config.js", root + "config.js?fresh=1"]].forEach(function (x) {
        c.match(x[0]).then(function (hit) { if (!hit) return fetch(x[1]).then(function (res) { if (res.ok && !res.redirected) return c.put(x[0], res); }); }).catch(function () {});
      });
    }).catch(function () {});
  }
  if (canStash) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; }).then(keepPage).catch(function () {}); });
  function stashed() { try { return JSON.parse(localStorage.getItem(STASH) || "{}") || {}; } catch (e) { return {}; } }
  function shelves() { return (U() && U().shelves) || []; }
  function catModes(cat) { var g = shelves().filter(function (x) { return x[0] === cat; })[0]; return g ? g[2] : []; }
  function playing() { var s = S(); return !!s && (s.status === "intro" || s.status === "playing"); }
  function pause(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  // 一個檔案：裝置上已經有就跳過；沒有才下載。sw.js 在運作時由它存，還沒接手（第一次打開網站）就自己存
  function saveOne(c, u) {
    var tries = 0;
    return (function go() {
      tries++;
      return c.match(u).then(function (hit) {
        if (hit) return true;
        return fetch(u).then(function (res) {
          if (!res.ok) throw new Error(res.status);
          if (navigator.serviceWorker.controller) return res.arrayBuffer().then(function () { return true; });
          return c.put(u, res).then(function () { return true; });
        });
      }).catch(function () { return tries >= 3 ? false : pause(800 * tries).then(go); });
    })();
  }
  // 這一類每款遊戲的畫面程式先載進來（要靠它們列出各自的圖），最多等 45 秒
  function packsReady(modes) {
    var u = U(), t0 = Date.now();
    return (function poll() {
      modes.forEach(function (m) { u.packLoad(m); });
      if (modes.every(function (m) { return u.packOk(m); }) || Date.now() - t0 > 45000) return Promise.resolve();
      return pause(250).then(poll);
    })();
  }
  function stashCat(cat) {
    var modes = catModes(cat), u = U(), A = window.MK_ASSETS || {};
    DL.cat = cat; DL.total = 0; DL.done = 0; DL.bad = 0; DL.step = "pack"; dlChanged();
    return packsReady(modes).then(function () {
      cssList = null;
      var seen = {}, list = [], add = function (x) { if (x && !seen[x] && !/^(data|blob):/.test(x)) { seen[x] = 1; list.push(x); } }, miss = 0;
      ["hall", "neon"].forEach(function (k) { (A[k] || []).forEach(add); });
      modes.forEach(function (m) {
        ((window.MK_PACKS || {})[m] || []).forEach(add);
        if (u.packOk(m)) urlsFor(m, true).forEach(add); else miss++;
      });
      DL.total = list.length + miss; DL.bad = miss; DL.done = miss; DL.step = "save"; dlChanged();
      return caches.open(ART).then(function (c) {
        return new Promise(function (ok) {
          var q = list.slice(), run = 0, n = DL.quiet ? 3 : 6;
          var next = function () {
            if (!q.length && !run) return ok();
            if (DL.quiet && playing()) return void setTimeout(next, 3000); // 自動補齊不跟正在玩的遊戲搶網路
            while (run < n && q.length) { run++; saveOne(c, q.shift()).then(function (good) { run--; DL.done++; if (!good) DL.bad++; dlChanged(); next(); }); }
          };
          next();
        });
      });
    }).catch(function () { DL.bad = Math.max(1, DL.bad); }).then(function () {
      // 全部存好才記成這個版本；有缺的話版本留空，下次打開網站會再補
      var r = stashed(); r[cat] = { v: DL.bad ? "" : window.MK_VERSION || "", bad: DL.bad }; try { localStorage.setItem(STASH, JSON.stringify(r)); } catch (e) {}
      DL.last = { cat: cat, bad: DL.bad, total: DL.total };
    });
  }
  function stashRun() {
    if (DL.cat || !DL.queue.length) return;
    stashCat(DL.queue.shift()).then(function () {
      var quiet = DL.quiet, u = U(), L = DL.last, g = shelves().filter(function (x) { return x[0] === L.cat; })[0];
      DL.cat = ""; DL.step = ""; if (!DL.queue.length) DL.quiet = false;
      if (!quiet && u && !(u.dlOpen && u.dlOpen())) u.toast(L.bad ? "「" + g[1] + "」有 " + L.bad + " 個檔案沒存到，網路順的時候再試一次" : "「" + g[1] + "」的畫面已經存進這台裝置");
      dlChanged(); stashRun();
    });
  }
  function stashStart(cats, quiet) {
    if (!canStash) return;
    if (!quiet) { DL.quiet = false; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {} } // 請瀏覽器不要自己清掉存好的畫面
    else if (!DL.cat && !DL.queue.length) DL.quiet = true;
    cats.forEach(function (c) { if (c !== DL.cat && DL.queue.indexOf(c) < 0 && catModes(c).length) DL.queue.push(c); });
    dlChanged(); stashRun();
  }
  var dlT = 0;
  function dlChanged() { if (DL.quiet || dlT) return; dlT = setTimeout(function () { dlT = 0; var u = U(); if (u && u.dlOpen && u.dlOpen()) u.render(); }, 250); }
  // 每一類現在的狀態：none 還沒存、run 下載中（pct）、wait 排隊中、ok 存好了、old 網站更新過、bad 上次有檔案沒存到
  function stashState(cat) {
    if (DL.cat === cat && !DL.quiet) return { s: "run", pct: DL.step === "pack" ? 0 : Math.min(99, Math.floor((DL.done * 100) / Math.max(1, DL.total))), pack: DL.step === "pack" };
    if (DL.queue.indexOf(cat) >= 0 && !DL.quiet) return { s: "wait" };
    var r = stashed()[cat];
    if (!r) return { s: "none" };
    if (r.bad) return { s: "bad", bad: r.bad };
    return { s: r.v === (window.MK_VERSION || "") ? "ok" : "old" };
  }
  // 大概要下載多少（MB）：這幾類每款遊戲自己的圖片資料夾（build.py 的 MK_KB）；shared 再加上主介面和共用外框
  function stashSize(cats, shared) {
    var kb = window.MK_KB || {}, seen = { hall: 1, neon: 1 }, sum = shared ? (kb.hall || 0) + (kb.neon || 0) : 0;
    cats.forEach(function (c) { catModes(c).forEach(function (m) {
      ((window.MK_PACKS || {})[m] || []).forEach(function (x) { var d = (/g\/(\w+)\.js/.exec(x) || [])[1]; if (d && !seen[d]) { seen[d] = 1; sum += kb[d] || 0; } });
    }); });
    return Math.round(sum / 1024);
  }
  // 網站更新後：之前存過的類別，把換過的檔案補齊。等待室或首頁才做，網路很慢或開了省流量就不做
  function topUp() {
    if (!canStash || !navigator.onLine || playing() || DL.cat) return;
    var n = navigator.connection;
    if (n && (n.saveData || /2g/.test(n.effectiveType || ""))) return;
    var r = stashed(), cats = Object.keys(r).filter(function (c) { return r[c].v !== (window.MK_VERSION || ""); });
    if (cats.length) stashStart(cats, true);
  }
  if (canStash) setTimeout(topUp, 9000);
  // 換新版本之前，先把新的網頁存進裝置：網路慢的時候 sw.js 會先拿存好的那一份，沒先存就會一直打開舊版
  function freshPage() {
    if (!canStash || !navigator.serviceWorker.controller) return Promise.resolve(true);
    var root = rootUrl(), stop = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (stop) stop.abort(); }, 20000);
    return fetch(root + "?fresh=" + Date.now(), { cache: "no-store", signal: stop ? stop.signal : undefined }).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return caches.open(PAGE).then(function (c) { return c.put(root, res); });
    }).then(function () { clearTimeout(t); return true; }, function () { clearTimeout(t); return false; });
  }

  window.MK_FLOW = {
    stash: { can: canStash, start: stashStart, state: stashState, size: stashSize, busy: function () { return !!DL.cat && !DL.quiet; }, last: function () { return DL.last || null; } }, freshPage: freshPage,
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
  if (canStash && U()) U().render(); // 首頁在這個檔案載入之前就畫好了：重畫一次，「網路不好怎麼辦」才會出現
})();
