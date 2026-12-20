// 娛樂聚寶盆：現代藝術、我是大老闆的遊戲畫面（主程式 app.js 透過 MK_VIEWS 呼叫）
(function () {
  var U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var esc = U.esc, GI = U.GI;
  function S() { return U.S(); }
  function me() { return S().me; }
  function send(a, d) { U.send(a, d); }
  function rr() { U.render(); }
  function btn(a, label, v, cls, dis) { return '<button class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }
  function nm(P, p) { return esc((P.names && P.names[p]) || "?"); }
  // 開局說明卡：每一局第一次進來時跳出來；按「重看開局說明」可以再打開
  var intro = { seen: {}, open: false };
  function introCard(P, title, goal, steps, more) {
    var k = (S().gid || "") + "|" + P.kind;
    if (P.step === "over" || (intro.seen[k] && !intro.open)) return "";
    return '<div class="bx-intro"><div class="bx-ic"><div class="bx-it"><span class="gicon">' + GI(P.kind) + "</span><b>" + esc(title) + '</b></div><p class="bx-goal">' + esc(goal) + "</p><ol>" +
      steps.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" + (more || "") + '<div class="row">' + btn("introOk", "開始遊戲", null, "primary") + '</div><small class="muted">完整規則請查看左上角遊戲名稱旁的「規則」。</small></div></div>';
  }
  function introClick(a) {
    var P = S().party;
    if (a === "introOk") { intro.seen[(S().gid || "") + "|" + (P && P.kind)] = 1; intro.open = false; rr(); return true; }
    if (a === "introOpen") { intro.open = true; rr(); return true; }
    return false;
  }
  // 固定亂數：同一幅畫每次畫出來都一樣
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ═════════ 現代藝術 ═════════
  var MA_COL = ["#3d8bff", "#ff4e4e", "#ffc93c", "#2fd47a", "#b06bff"];
  var MA_TIC = { open: "e-megaphone", once: "e-raise", sealed: "e-letter", fixed: "e-tag", double: "e-frames" };
  var MA_TIP = {
    open: "所有玩家（包括拍賣人）隨時可以喊價，喊價後 8 秒內無人出更高價即成交",
    once: "從拍賣人左手邊開始，每人只能出價一次或不出價，拍賣人最後決定",
    sealed: "每位玩家秘密寫下一個價格，同時公開，出價最高的玩家買下（同價時拍賣人優先，其次是他左手邊最近的玩家）",
    fixed: "拍賣人先定一個價格，從他左手邊開始依序詢問是否購買；無人購買時，拍賣人須自己以這個價格買下",
    double: "再加入一幅同一位畫家的畫，兩幅一起以第二幅的方式拍賣；不加入時依序詢問下一位玩家",
  };
  var artCache = {};
  // 五位畫家各自的畫風（原創）：海浪、幾何、點彩、線條、光暈
  function maArt(a, v) {
    var key = a + ":" + v;
    if (artCache[key]) return artCache[key];
    var R = rng(a * 977 + v * 131 + 7), h = "", i;
    var r = function (lo, hi) { return lo + R() * (hi - lo); };
    var id = "ma" + a + "_" + v;
    if (a === 0) {
      h += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ["#0b2a6b", "#123d8f", "#0a1f4f"][v % 3] + '"/><stop offset="1" stop-color="#5fd0ff"/></linearGradient></defs><rect width="60" height="80" fill="url(#' + id + ')"/>';
      h += '<circle cx="' + r(12, 48) + '" cy="' + r(10, 24) + '" r="' + r(5, 9) + '" fill="#fff4c2" opacity=".85"/>';
      var cols = ["#9fe6ff", "#2f7dff", "#0b4fd0", "#e8fbff", "#1b3a8a"];
      for (i = 0; i < 4; i++) {
        var y = 34 + i * 11 + r(-3, 3), amp = r(3, 8), ph = r(0, 20);
        h += '<path d="M-5 ' + y + " Q" + (5 + ph) + " " + (y - amp) + " " + (20 + ph / 2) + " " + y + " T" + (50 + ph / 3) + " " + y + " T70 " + y + ' V80 H-5 Z" fill="' + cols[(i + v) % 5] + '" opacity="' + (0.55 + i * 0.12).toFixed(2) + '"/>';
      }
    } else if (a === 1) {
      h += '<rect width="60" height="80" fill="' + ["#2a0a12", "#1d0a1f", "#33100c"][v % 3] + '"/>';
      var rc = ["#ff4e4e", "#ff8a2a", "#ffd23c", "#ff2f6d", "#fff1e0", "#7a0a1c"];
      for (i = 0; i < 7; i++) {
        var cx = r(4, 56), cy = r(6, 74), s = r(8, 22), c = rc[Math.floor(r(0, 6))], rot = Math.round(r(0, 90));
        h += R() < 0.5 ? '<rect x="' + (cx - s / 2).toFixed(1) + '" y="' + (cy - s / 2).toFixed(1) + '" width="' + s.toFixed(1) + '" height="' + (s * r(0.4, 1.2)).toFixed(1) + '" fill="' + c + '" opacity=".88" transform="rotate(' + rot + " " + cx.toFixed(1) + " " + cy.toFixed(1) + ')"/>' :
          '<path d="M' + cx.toFixed(1) + " " + (cy - s / 2).toFixed(1) + " L" + (cx + s / 2).toFixed(1) + " " + (cy + s / 2).toFixed(1) + " L" + (cx - s / 2).toFixed(1) + " " + (cy + s / 2).toFixed(1) + ' Z" fill="' + c + '" opacity=".9" transform="rotate(' + rot + " " + cx.toFixed(1) + " " + cy.toFixed(1) + ')"/>';
      }
      h += '<path d="M0 ' + r(20, 60).toFixed(1) + " L60 " + r(20, 60).toFixed(1) + '" stroke="#fff1e0" stroke-width="1.6"/>';
    } else if (a === 2) {
      h += '<rect width="60" height="80" fill="' + ["#121633", "#1a1230", "#0f1d2a"][v % 3] + '"/>';
      var gc = ["#ffe9a0", "#ffc93c", "#e09a00", "#fff7d6", "#ff9f40"], ox = r(20, 40), oy = r(25, 55);
      for (i = 0; i < 70; i++) {
        var ang = i * 2.399 + v, dist = Math.sqrt(i) * 4.2, x = ox + Math.cos(ang) * dist, y2 = oy + Math.sin(ang) * dist * 1.25;
        if (x < -2 || x > 62 || y2 < -2 || y2 > 82) continue;
        h += '<circle cx="' + x.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="' + (2.6 - i / 40).toFixed(2) + '" fill="' + gc[i % 5] + '"/>';
      }
    } else if (a === 3) {
      h += '<rect width="60" height="80" fill="' + ["#f4efe0", "#eef2e2", "#f6ead8"][v % 3] + '"/><rect y="62" width="60" height="18" fill="#cfe7c0"/>';
      var gcol = ["#0b7d45", "#2fd47a", "#145c3a", "#7ad19a", "#3a8f4f"];
      for (i = 0; i < 9; i++) {
        var x3 = 4 + i * 6.5 + r(-1.5, 1.5), top = r(8, 40), w = r(1.6, 3.2), bend = r(-6, 6);
        h += '<path d="M' + x3.toFixed(1) + " 80 Q" + (x3 + bend).toFixed(1) + " " + ((80 + top) / 2).toFixed(1) + " " + (x3 + bend / 2).toFixed(1) + " " + top.toFixed(1) + '" stroke="' + gcol[(i + v) % 5] + '" stroke-width="' + w.toFixed(1) + '" fill="none" stroke-linecap="round"/>';
        if (R() < 0.6) h += '<ellipse cx="' + (x3 + bend / 2 + 3).toFixed(1) + '" cy="' + (top + r(4, 16)).toFixed(1) + '" rx="3.6" ry="1.4" fill="' + gcol[(i + 2) % 5] + '" transform="rotate(-30 ' + (x3 + bend / 2 + 3).toFixed(1) + " " + (top + 8).toFixed(1) + ')"/>';
      }
    } else {
      h += '<defs><radialGradient id="' + id + '" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#5a2a9a"/><stop offset="1" stop-color="#160a2e"/></radialGradient></defs><rect width="60" height="80" fill="url(#' + id + ')"/>';
      var pc = ["#ff4fbf", "#b06bff", "#3ef2ff", "#ffd6f5", "#7a5cff"];
      for (i = 0; i < 6; i++) h += '<circle cx="' + r(6, 54).toFixed(1) + '" cy="' + r(8, 72).toFixed(1) + '" r="' + r(8, 20).toFixed(1) + '" fill="' + pc[(i + v) % 5] + '" opacity="' + r(0.25, 0.55).toFixed(2) + '"/>';
      h += '<circle cx="' + r(15, 45).toFixed(1) + '" cy="' + r(20, 60).toFixed(1) + '" r="3" fill="#fff" opacity=".9"/>';
    }
    artCache[key] = '<svg class="ma-art" viewBox="0 0 60 80" preserveAspectRatio="xMidYMid slice">' + h + "</svg>";
    return artCache[key];
  }
  function maCard(P, c, opts) {
    opts = opts || {};
    return '<span class="ma-card' + (opts.sel ? " sel" : "") + (opts.dim ? " dim" : "") + (opts.big ? " big" : "") + '" style="--ac:' + MA_COL[c.a] + '"' + (opts.attr || "") + ">" + maArt(c.a, c.v) +
      '<span class="ma-cl"><b>' + esc(P.artists[c.a].n) + "</b>" + (c.t ? "<small>" + GI(MA_TIC[c.t], "e") + esc(P.types[c.t]) + "</small>" : "") + "</span></span>";
  }
  function maMini(c) { return '<span class="ma-mini" style="--ac:' + MA_COL[c.a] + '">' + maArt(c.a, c.v) + "</span>"; }
  var ma = { key: null, sel: null, amt: 1, akey: null };
  function maAmtBox(P, min, max, label) {
    if (ma.amt < min) ma.amt = min;
    if (ma.amt > max) ma.amt = max;
    var q = function (d) { return '<button class="btn ghost small" data-a="x.amt" data-v="' + d + '"' + (ma.amt + d < min || ma.amt + d > max ? " disabled" : "") + ">" + (d > 0 ? "+" : "") + d + "</button>"; };
    return '<div class="ma-amt"><div class="ma-ar">' + q(-5) + q(-1) + '<span class="ma-av"><b>' + ma.amt + "</b><small>萬</small></span>" + q(1) + q(5) + "</div>" +
      '<div class="ma-ar">' + q(10) + '<button class="btn ghost small" data-a="x.amtMax"' + (ma.amt >= max ? " disabled" : "") + ">全部 " + max + "</button></div>" + (label ? '<small class="muted">' + label + "</small>" : "") + "</div>";
  }
  V.modernart = {
    reset: function () { ma = { key: null, sel: null, amt: 1, akey: null }; },
    view: function (P) {
      var h = "", M = me(), A = P.auc, mine = P.step === "play" && P.turn === M, money = P.money == null ? 0 : P.money;
      var key = P.step + "|" + P.turn + "|" + P.round + "|" + (A ? A.seq : "") + "|" + (P.dbl ? P.dbl.who : "");
      if (key !== ma.key) { ma.key = key; ma.sel = null; }
      // 出價框：有新的最高價就從「最高價＋1」開始
      var akey = A ? A.seq + "|" + (A.high ? A.high.amt : 0) + "|" + A.qi + "|" + P.step : "";
      if (akey !== ma.akey) { ma.akey = akey; ma.amt = A && A.high ? A.high.amt + 1 : Math.min(money, 10) || 1; }
      var head = P.step === "over" ? "遊戲結束" : P.step === "score" ? "第 " + P.round + " 回合結算" :
        P.step === "play" ? (mine ? "輪到你：選擇一幅畫拍賣" : "輪到 " + nm(P, P.turn) + " 拍賣畫作") :
        P.step === "dbl" ? (P.dbl.who === M ? "雙拍：是否加入一幅" + esc(P.artists[P.dbl.first.a].n) + "的畫？" : "雙拍：等待 " + nm(P, P.dbl.who) + " 決定是否加畫") :
        P.step === "fixset" ? (A.seller === M ? "定價拍賣：請決定售價" : "等待 " + nm(P, A.seller) + " 定價") :
        A ? (A.seller === M ? "你的畫正在拍賣（" + esc(P.types[A.type]) + "）" : nm(P, A.seller) + " 的畫正在拍賣（" + esc(P.types[A.type]) + "）") : "";
      h += '<div class="head">' + head + "</div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      // 畫家行情：這回合拿出幾幅、以前回合拿到的獎勵
      h += '<div class="ma-board">' + P.artists.map(function (ar, a) {
        var dots = ""; for (var k = 0; k < 5; k++) dots += '<i class="' + (k < P.cnt[a] ? "on" : "") + '"></i>';
        var cum = P.vals[a].reduce(function (s, x) { return s + x; }, 0);
        return '<div class="ma-col" style="--ac:' + MA_COL[a] + '"><b>' + esc(ar.n) + "</b><small>" + esc(ar.s) + '</small><span class="ma-dots">' + dots + '</span><span class="ma-vals">' +
          P.vals[a].map(function (v, r) { return r < P.round - (P.step === "score" || P.step === "over" ? 0 : 1) ? '<em class="' + (v ? "" : "z") + '">' + (v || "–") + "</em>" : ""; }).join("") + "</span>" +
          '<small class="ma-cum">' + (cum ? "累積 " + cum : "尚未得獎") + "</small></div>";
      }).join("") + "</div>";
      h += '<p class="ma-note">圓點是本回合已拍賣的幅數（第五幅出現時回合立即結束）。回合結束時前三名的畫家每幅價值 30／20／10 萬，再加上先前回合獲得的獎勵。</p>';
      // 拍賣台
      if (A || P.dbl) h += this.stage(P, A, money);
      if (P.step === "score" && P.lastScore) h += this.score(P);
      // 我的錢和手上的畫
      if (P.money != null) {
        var H = P.hand.slice().sort(function (x, y) { return x.a - y.a || x.t.localeCompare(y.t); });
        h += '<div class="ma-me"><div class="ma-mh"><b>我的畫</b><span class="ma-money">' + GI("e-coin", "e") + money + "<small> 萬</small></span></div>";
        if (mine && ma.sel) {
          var sc = P.hand.find(function (c) { return c.id === ma.sel; });
          if (sc) h += '<div class="ma-pick">' + maCard(P, sc, { big: true }) + '<div class="ma-pt"><b>' + GI(MA_TIC[sc.t], "e") + esc(P.types[sc.t]) + "</b><p>" + MA_TIP[sc.t] + "</p>" +
            (P.cnt[sc.a] >= 4 ? '<p class="warn">這是' + esc(P.artists[sc.a].n) + "的第五幅：選擇這幅時回合立即結束，不進行拍賣。</p>" : "") +
            '<div class="row">' + btn("play", P.cnt[sc.a] >= 4 ? "選擇這幅（結束回合）" : "拍賣這幅", sc.id, "primary") + btn("unsel", "取消", null, "ghost") + "</div></div></div>";
        }
        if (mine && !ma.sel) h += '<p class="hint">點選一幅畫查看它的拍賣方式，再按「拍賣這幅」。</p>';
        var dblMe = P.step === "dbl" && P.dbl.who === M;
        h += '<div class="ma-hand">' + (H.length ? H.map(function (c) {
          var can = mine || (dblMe && c.a === P.dbl.first.a && c.t !== "double");
          return maCard(P, c, { sel: ma.sel === c.id, dim: (mine || dblMe) && !can, attr: can ? ' data-a="x.' + (dblMe ? "addPick" : "pick") + '" data-v="' + c.id + '"' : "" });
        }).join("") : '<small class="muted">手上已沒有畫</small>') + "</div></div>";
      }
      // 每個人
      h += '<div class="ma-pls">' + P.order.map(function (p) {
        var X = P.players[p];
        return '<div class="ma-pl' + (P.turn === p ? " turn" : "") + (A && A.seller === p ? " seller" : "") + '"><div class="ma-ph"><b>' + nm(P, p) + (p === M ? "（我）" : "") + "</b><small>手上 " + X.n + " 幅 · " + (X.money != null ? X.money + " 萬" : "金錢保密") + "</small></div>" +
          '<div class="ma-got">' + (X.bought.length ? X.bought.map(maMini).join("") : '<small class="muted">本回合尚未買畫</small>') + "</div></div>";
      }).join("") + "</div>";
      h += '<div class="row bx-again">' + btn("introOpen", "重新查看開局說明", null, "ghost small") + "</div>";
      h += introCard(P, "現代藝術：本局目標", "你是藝術品商人。四個回合後，金錢最多的玩家獲勝。", [
        "輪到你時，從「我的畫」點選一幅畫，按「拍賣這幅」進行拍賣。",
        "每幅畫下方標著拍賣方式：公開喊價、輪流出價、暗標、定價或雙拍。拍賣時畫面會說明目前的出價方式。",
        "得標者將金錢支付給拍賣人；拍賣人自己買回時，金錢支付給銀行。",
        "某位畫家本回合的第五幅畫一出現，回合立即結束（該幅不進行拍賣）。",
        "結算：本回合出現幅數最多的前三名畫家，每幅價值 30／20／10 萬，再加上該畫家先前獲得的獎勵；其他畫家的畫沒有價值。買到的畫全部賣給銀行換成金錢。",
      ], '<p class="bx-note">你一開始有 ' + (P.money == null ? 100 : P.money) + " 萬，只有你自己看得到。</p>");
      h += '<details class="ev-help"><summary>五種拍賣方式</summary>' + Object.keys(MA_TIP).map(function (t) { return "<p>" + GI(MA_TIC[t], "e") + "<b>" + esc(P.types[t]) + "</b>：" + MA_TIP[t] + "</p>"; }).join("") +
        "<p>得標者將金錢支付給拍賣人；拍賣人買回自己的畫時，金錢支付給銀行。無人出價時，拍賣人免費取得。</p></details>";
      return '<div class="xg xg-ma">' + h + "</div>";
    },
    stage: function (P, A, money) {
      var M = me(), h = "", cards = A ? A.cards : [P.dbl.first];
      h += '<div class="ma-stage"><div class="ma-cards">' + cards.map(function (c) { return maCard(P, c, { big: true }); }).join("") + "</div>";
      if (P.dbl && !A) {
        h += '<div class="ma-st"><b>' + GI("e-frames", "e") + "雙拍</b><p>" + MA_TIP.double + "</p>";
        if (P.dbl.who === M) {
          var ok = P.hand.some(function (c) { return c.a === P.dbl.first.a && c.t !== "double"; });
          h += ok ? '<p class="hint">點選手上亮起的' + esc(P.artists[P.dbl.first.a].n) + "畫加入" + (P.dbl.from !== M ? "，你將成為拍賣人並收取這次的金錢" : "") + "。</p>" : '<p class="muted">你手上沒有可以加入的畫。</p>';
          h += '<div class="row">' + btn("noadd", "跳過", null, "ghost") + "</div>";
        }
        return h + "</div></div>";
      }
      var seller = A.seller === M, iHigh = A.high && A.high.by === M;
      h += '<div class="ma-st"><b>' + GI(MA_TIC[A.type], "e") + esc(P.types[A.type]) + (A.cards.length > 1 ? "（兩幅一起）" : "") + "</b><p>" + MA_TIP[A.type] + "</p>";
      h += '<div class="ma-hi">' + (A.type === "fixed" && A.price != null ? "定價 <b>" + A.price + "</b> 萬" : A.type === "sealed" ? "暗標：看不到其他玩家的出價" : A.high ? "目前最高：<b>" + A.high.amt + "</b> 萬（" + nm(P, A.high.by) + "）" : "尚無玩家出價") + "</div>";
      // 輪流出價、定價：順序
      if (A.q) h += '<div class="ma-q">' + A.q.map(function (p, i) { return '<span class="' + (i === A.qi ? "now" : i < A.qi ? "done" : "") + (A.passed[p] ? " pass" : "") + '">' + nm(P, p) + "</span>"; }).join("") + "</div>";
      if (A.type === "sealed") h += '<div class="ma-q">' + P.order.map(function (p) { return '<span class="' + (A.sent.indexOf(p) >= 0 ? "done" : "") + '">' + nm(P, p) + (A.sent.indexOf(p) >= 0 ? " 已出價" : "") + "</span>"; }).join("") + "</div>";
      // 我能做什麼
      var min = A.high ? A.high.amt + 1 : 1;
      if (P.step === "fixset") {
        if (seller) h += maAmtBox(P, money > 0 ? 1 : 0, money, "定價不能超過你的金錢；無人購買時，你須自己以這個價格買下") + '<div class="row">' + btn("price", "確認定價", null, "primary") + "</div>";
      } else if (A.type === "open") {
        if (A.passed[M]) h += '<p class="muted">你本輪暫不出價；有玩家再出價時你仍可加價。</p>';
        if (iHigh) h += '<p class="hint">你目前出價最高，等待其他玩家加價或時間到。</p>';
        else if (money >= min) h += maAmtBox(P, min, money, seller ? "拍賣人自己買下時，金錢支付給銀行" : "") + '<div class="row">' + btn("bid", "喊 " + ma.amt + " 萬", null, "primary") + (A.passed[M] ? "" : btn("pass", "暫不出價", null, "ghost")) + "</div>";
        else h += '<p class="muted">你的金錢不足以再加價。</p>' + (A.passed[M] ? "" : '<div class="row">' + btn("pass", "暫不出價", null, "ghost") + "</div>");
      } else if (A.type === "once" && A.q[A.qi] === M) {
        h += (money >= min ? maAmtBox(P, min, money, seller ? "你是最後一位：出價即為自己買下（支付給銀行）" : "只有一次出價機會") : '<p class="muted">你的金錢不足以出更高的價。</p>') +
          '<div class="row">' + (money >= min ? btn("bid", "出 " + ma.amt + " 萬", null, "primary") : "") + btn("pass", "不出價", null, "ghost") + "</div>";
      } else if (A.type === "fixed" && A.q[A.qi] === M) {
        h += '<div class="row">' + btn("buy", "以 " + A.price + " 萬買下", null, "primary", money < A.price) + btn("pass", "不購買", null, "ghost") + "</div>";
      } else if (A.type === "sealed" && A.sent.indexOf(M) < 0) {
        ma.amt = Math.max(0, ma.amt);
        h += maAmtBox(P, 0, money, "出價 0 即為不出價") + '<div class="row">' + btn("sealed", ma.amt ? "秘密出價 " + ma.amt + " 萬" : "不出價", null, "primary") + "</div>";
      } else if (A.type === "sealed") h += '<p class="hint">你出價 ' + A.myBid + " 萬，等待所有玩家出價後一起公開。</p>";
      return h + "</div></div>";
    },
    score: function (P) {
      var L = P.lastScore, h = '<div class="ma-score"><b>第 ' + L.round + " 回合結算</b>";
      h += '<div class="ma-rank">' + [0, 1, 2, 3, 4].slice().sort(function (x, y) { var ix = L.top.indexOf(x), iy = L.top.indexOf(y); return (ix < 0 ? 9 : ix) - (iy < 0 ? 9 : iy) || L.cnt[y] - L.cnt[x]; }).map(function (a) {
        var i = L.top.indexOf(a);
        return '<span class="' + (i < 0 ? "out" : "") + '" style="--ac:' + MA_COL[a] + '"><b>' + esc(P.artists[a].n) + "</b><small>" + L.cnt[a] + " 幅 · " + (i < 0 ? "未進前三名" : "第 " + (i + 1) + " 名") + "</small><em>" + (L.value[a] ? "每幅 " + L.value[a] + " 萬" : "沒有價值") + "</em></span>";
      }).join("") + "</div>";
      h += '<div class="ma-sales">' + P.order.map(function (p) { var s = L.sales[p]; return "<span>" + nm(P, p) + "：賣出 " + s.n + " 幅，<b>+" + s.got + "</b> 萬</span>"; }).join("") + "</div>";
      return h + '<small class="muted">' + (P.round < 4 ? "下一回合即將開始，每人會再取得新的畫。" : "") + "</small></div>";
    },
    click: function (a, v) {
      var P = S().party;
      if (introClick(a)) return;
      if (a === "pick") { ma.sel = ma.sel === v ? null : v; return rr(); }
      if (a === "unsel") { ma.sel = null; return rr(); }
      if (a === "play") { send("play", { id: v }); ma.sel = null; return; }
      if (a === "addPick") return send("add", { id: v });
      if (a === "noadd") return send("noadd", {});
      if (a === "amt") { ma.amt += Number(v); return rr(); }
      if (a === "amtMax") { ma.amt = (P && P.money) || 0; return rr(); }
      if (a === "bid") return send("bid", { amt: ma.amt });
      if (a === "sealed") return send("bid", { amt: ma.amt });
      if (a === "pass") return send("pass", {});
      if (a === "buy") return send("buy", {});
      if (a === "price") return send("price", { amt: ma.amt });
    },
  };

  // ═════════ 我是大老闆 ═════════
  var BS_COL = ["#ff4e4e", "#3d8bff", "#2fd47a", "#ffc93c", "#b06bff", "#ff8a2a"];
  var BS_KIC = { travel: "e-plane", clan: "e-shield", recruit: "e-handshake", boss: "e-crown", stop: "e-stopsign" };
  function fam(P, f, cls) { return f < 0 ? '<span class="bs-f any ' + (cls || "") + '">全</span>' : '<span class="bs-f ' + (cls || "") + '" style="--fc:' + BS_COL[f] + '">' + esc(P.fam[f].s) + "</span>"; }
  function famN(P, f) { return f < 0 ? "任何家族" : esc(P.fam[f].n); }
  var bs = { key: null, use: null, sh: null, ask: null, disc: [], rec: false, more: false };
  function bsDefault(P) {
    var ng = P.ng, M = me(), sp = P.spaces[ng.sp], use = {}, sh = {};
    var pick = function (f) { var L = (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list; var mine = L.find(function (x) { return x.p === M; }); return mine ? M : L[0] ? L[0].p : null; };
    sp.must.forEach(function (f) { var p = pick(f); if (p) use[f] = p; });
    var opts = sp.opt.map(function (f) { return { f: f, p: pick(f) }; }).filter(function (x) { return x.p; }).sort(function (x, y) { return (x.p === M ? -1 : 0) - (y.p === M ? -1 : 0); });
    opts.slice(0, sp.need).forEach(function (x) { use[x.f] = x.p; });
    var who = []; Object.keys(use).forEach(function (f) { if (use[f] !== M && who.indexOf(use[f]) < 0) who.push(use[f]); });
    var fair = Math.max(1, Math.floor(ng.S / (who.length + 1)));
    who.forEach(function (p) { sh[p] = ng.ask[p] != null ? ng.ask[p] : fair; });
    return { use: use, sh: sh };
  }
  V.boss = {
    reset: function () { bs = { key: null, use: null, sh: null, ask: null, disc: [], rec: false, more: false }; },
    view: function (P) {
      var h = "", M = me(), ng = P.ng, mine = P.turn === M;
      var key = P.step + "|" + P.turn + "|" + P.done + "|" + (ng ? ng.sp + ":" + ng.boss : "");
      if (key !== bs.key) { bs.key = key; bs.use = null; bs.sh = null; bs.ask = null; bs.disc = []; bs.rec = false; }
      var head = P.step === "over" ? "遊戲結束" : P.step === "nego" ? (ng.boss === M ? "你是老闆：湊齊家族並談妥分配" : nm(P, ng.boss) + " 是老闆，正在談" + esc(P.spaces[ng.sp].city) + "的生意") :
        P.step === "discard" ? (mine ? "手牌超過 " + P.hl + " 張：請選擇要棄置的牌" : "等待 " + nm(P, P.turn) + " 棄牌") :
        mine ? (P.t.rolled ? "請選擇談這筆生意或抽取 3 張牌" : "輪到你：談這筆生意，或擲骰子移動錢幣") : "輪到 " + nm(P, P.turn);
      h += '<div class="head">' + head + "</div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      h += '<div class="bs-info"><span>' + GI("e-coin", "e") + "下一筆每股 <b>" + P.nextV + "</b> 萬</span><span>已談成 <b>" + P.done + "</b>／15 筆</span>" + (P.die ? '<span class="bs-die" data-seq="' + P.die.seq + '">' + GI("e-dice", "e") + "擲出 <b>" + P.die.v + "</b></span>" : "") + "</div>";
      // 版圖：16 筆生意
      h += '<div class="bs-board">' + P.spaces.map(function (sp, i) {
        var on = P.pos === i, done = P.covered[i];
        return '<div class="bs-sp' + (on ? " on" : "") + (done ? " done" : "") + (ng && ng.sp === i ? " nego" : "") + '"><b>' + esc(sp.city) + "</b><small>" + sp.sh + " 股</small>" +
          (done ? '<span class="bs-ok">已成交</span>' : '<span class="bs-req">' + sp.must.map(function (f) { return fam(P, f); }).join("") + (sp.need ? '<span class="bs-opt">' + sp.opt.map(function (f) { return fam(P, f, "o"); }).join("") + "<i>選" + sp.need + "</i></span>" : "") + "</span>") +
          (on ? '<span class="bs-pin">' + GI("e-coin", "e") + "</span>" : "") + "</div>";
      }).join("") + "</div>";
      h += '<p class="ma-note">實心圓是必須有的家族，空心圓中須再選擇幾個（見「選幾」）。錢幣停在哪一筆，輪到的玩家就能談那一筆生意。</p>';
      // 六大家族的投資人在誰手上
      h += '<div class="bs-fams">' + P.fam.map(function (F, f) {
        var o = P.inv[f], tr = ng && ng.trav[f];
        return '<span class="' + (tr ? "trav" : "") + '">' + fam(P, f) + "<b>" + esc(F.n) + "</b><small>" + (o ? nm(P, o) : "版圖旁") + (tr ? " · 旅行中" : "") + "</small></span>";
      }).join("") + "</div>";
      if (P.step === "turn" && mine) {
        var sp0 = P.spaces[P.pos];
        var canMe = sp0.must.concat(sp0.opt).filter(function (f) { return P.inv[f] === M || P.hand.some(function (c) { return c.k === "clan" && c.f === f; }); });
        h += '<div class="bs-acts"><p class="bs-need"><b>' + esc(sp0.city) + "</b>（" + sp0.sh + " 股 × 每股 " + P.nextV + " 萬）需要：" + (sp0.must.length ? "必須有" + sp0.must.map(function (f) { return famN(P, f); }).join("、") : "") +
          (sp0.need ? (sp0.must.length ? "，再" : "") + "從" + sp0.opt.map(function (f) { return famN(P, f); }).join("、") + "選 " + sp0.need + " 個" : "") + "。</p>" +
          (function () { var nobody = sp0.must.concat(sp0.opt).filter(function (f) { return P.inv[f] == null; }); return nobody.length ? '<p class="bs-need">' + nobody.map(function (f) { return famN(P, f); }).join("、") + "的投資人在版圖旁、無人擁有：只能以家族卡加入，或先使用 3 張招募卡招募他。</p>" : ""; })() +
          '<p class="bs-need">' + (canMe.length ? "你自己能提供：" + canMe.map(function (f) { return famN(P, f) + (P.inv[f] === M ? "（你的投資人）" : "（家族卡）"); }).join("、") + "。其他家族須與其他玩家合作。" : "你沒有這筆生意需要的家族，須與其他玩家合作，或擲骰子換一筆。") + "</p>" +
          '<div class="row">' + btn("deal", "談這筆：" + esc(sp0.city), null, "primary") + (P.t.rolled ? "" : btn("roll", GI("e-dice", "e") + "擲骰子", null, "")) + (P.t.rolled ? btn("draw", "不談，抽取 3 張", null, "", P.mustDeal) : "") + "</div>" +
          (P.mustDeal ? '<p class="warn">回合開始時你有 ' + P.mustN + " 張以上的牌，本回合必須談生意。</p>" : "") + "</div>";
      }
      if (P.step === "discard" && mine) {
        var over = P.hand.length - P.hl;
        h += '<div class="bs-acts"><p class="hint">點選 ' + over + " 張要棄置的牌（已選 " + bs.disc.length + " 張）。</p><div class=\"row\">" + btn("discGo", "確認棄置", null, "primary", bs.disc.length !== over) + "</div></div>";
      }
      if (ng) h += this.nego(P);
      // 阻止卡：上一張旅行、我是大老闆、招募在幾秒內可以取消
      if (P.lp && P.lp.by !== M && S().now < P.lp.until) {
        var st = P.hand.find(function (c) { return c.k === "stop"; });
        h += '<div class="bs-stop"><b>' + GI("e-stopsign", "e") + "可以阻止</b><p>" + esc(P.lp.text) + "</p>" + (st ? btn("stop", "打出阻止卡", st.id, "danger") : '<small class="muted">你沒有阻止卡</small>') + "</div>";
      }
      // 招募
      var rec = P.hand.filter(function (c) { return c.k === "recruit"; });
      var recOk = rec.length >= 3 && ((P.step === "turn" && mine) || P.step === "nego" || (P.step === "discard" && mine));
      if (recOk) {
        var free = [0, 1, 2, 3, 4, 5].filter(function (f) { return P.inv[f] == null; }), tg = free.length ? free : [0, 1, 2, 3, 4, 5].filter(function (f) { return P.inv[f] && P.inv[f] !== M; });
        h += '<div class="bs-rec">' + (bs.rec ? '<b>' + GI("e-handshake", "e") + "使用 3 張招募卡搶奪一位投資人</b>" + (free.length ? "<p>版圖旁還有無人擁有的投資人，須先招募他們。</p>" : "") + '<div class="row">' + tg.map(function (f) { return btn("recGo", fam(P, f) + famN(P, f) + (P.inv[f] ? "（" + nm(P, P.inv[f]) + "）" : ""), f, "small"); }).join("") + btn("recOff", "取消", null, "ghost small") + "</div>" :
          btn("recOn", GI("e-handshake", "e") + "招募投資人（3 張招募卡）", null, "ghost small")) + "</div>";
      }
      // 我的手牌
      h += this.hand(P);
      // 每個人
      h += '<div class="bs-pls">' + P.order.map(function (p) {
        var X = P.players[p];
        return '<div class="bs-pl' + (P.turn === p ? " turn" : "") + (ng && ng.boss === p ? " boss" : "") + '"><b>' + (ng && ng.boss === p ? GI("e-crown", "e") : "") + nm(P, p) + (p === M ? "（我）" : "") + '</b><span class="bs-money">' + X.money + "<small> 萬</small></span><small>手牌 " + X.n + " 張</small><span>" + X.inv.map(function (f) { return fam(P, f); }).join("") + "</span></div>";
      }).join("") + "</div>";
      if (P.feed && P.feed.length) h += '<div class="bs-feed"><b>最近發生的事</b>' + P.feed.slice().reverse().map(function (x) { return '<p class="k-' + esc(x.kind || "") + '">' + esc(x.text) + "</p>"; }).join("") + "</div>";
      var myInv = [0, 1, 2, 3, 4, 5].filter(function (f) { return P.inv[f] === M; });
      h += '<div class="row bx-again">' + btn("introOpen", "重新查看開局說明", null, "ghost small") + "</div>";
      h += introCard(P, "我是大老闆：本局目標", "談成越多生意、分到越多股份，遊戲結束時金錢最多的玩家獲勝。", [
        "輪到你時：直接「談這筆」（金色錢幣停留的那一筆），或「擲骰子」換一筆，再決定要談生意或抽取 3 張牌。",
        "談生意時你是老闆：每筆生意需要數個家族。你自己的投資人會自動計入，缺少的家族須由擁有該投資人或打出家族卡的玩家提供。",
        "老闆決定每位提供家族的玩家分得幾股，按「提出分配」；他們都同意即可成交，每人取得「股數 × 每股金額」。",
        "其他玩家擔任老闆時，收到提案後按同意或不同意，也可以向老闆開價要求股數。",
        "談生意期間任何玩家都能打出影響卡攪局：旅行（派家族去旅行）、家族卡（代替家族加入）、三張招募（搶奪投資人）、我是大老闆（搶奪老闆位子）、阻止（7 秒內取消上一張）。",
      ], '<p class="bx-note">' + (myInv.length ? "你擁有的投資人：" + myInv.map(function (f) { return fam(P, f) + famN(P, f); }).join("、") : "你目前沒有投資人，可以使用 3 張招募卡搶奪一位。") + "</p>");
      h += '<details class="ev-help"><summary>影響卡怎麼用</summary><p>' + GI("e-plane", "e") + "<b>旅行</b>：派某個家族去旅行，該家族無法參加這筆生意（被派走的家族卡直接棄置）。灰色的旅行卡可以派任何家族。</p><p>" + GI("e-shield", "e") +
        "<b>家族卡</b>：放到桌面上，代替該家族加入，你就能與老闆談股份。未使用時會收回手上。</p><p>" + GI("e-handshake", "e") + "<b>招募</b>：3 張一起打出，搶奪一位投資人（版圖旁有無人擁有的投資人時，須先招募他們）。</p><p>" + GI("e-crown", "e") +
        "<b>我是大老闆</b>：搶走這筆生意的老闆位子，原本的提案作廢。</p><p>" + GI("e-stopsign", "e") + "<b>阻止</b>：在 7 秒內取消上一張旅行、我是大老闆或招募；阻止卡不能再被阻止。</p><p>回合開始時手上有 10 張以上，必須談生意；手牌最多 12 張。完成第 10 筆生意起，每筆談成後擲骰子，遊戲可能隨即結束；第 15 筆後必定結束。</p></details>";
      return '<div class="xg xg-bs">' + h + "</div>";
    },
    nego: function (P) {
      var ng = P.ng, M = me(), sp = P.spaces[ng.sp], h = "", isBoss = ng.boss === M;
      h += '<div class="bs-deal"><div class="bs-dh"><b>' + esc(sp.city) + "</b><span>" + ng.S + " 股 × " + ng.V + " 萬 ＝ <b>" + ng.S * ng.V + "</b> 萬</span></div><small>老闆：" + GI("e-crown", "e") + nm(P, ng.boss) + "</small>";
      if (isBoss && !bs.use) { var d = bsDefault(P); bs.use = d.use; bs.sh = d.sh; }
      if (isBoss) {
        var full = sp.must.every(function (f) { return bs.use[f] != null; }) && sp.opt.filter(function (f) { return bs.use[f] != null; }).length === sp.need;
        var cur = !full ? 0 : !ng.offer ? 1 : !ng.ready ? 2 : 3;
        h += '<div class="bs-steps">' + ["每個家族點選一位提供者", "用＋－分配股份，按「提出分配」", "等待分到股份的玩家同意", "按「成交」"].map(function (t, i) { return '<span class="' + (i < cur ? "done" : i === cur ? "now" : "") + '">' + t + "</span>"; }).join("<i>→</i>") + "</div>";
      }
      // 每個家族：誰能提供
      var use = isBoss ? bs.use : (ng.offer && ng.offer.use) || {};
      var row = function (f, must) {
        var L = (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list, chosen = use[f];
        var chips = L.length ? L.map(function (x) {
          var on = chosen === x.p, lab = nm(P, x.p) + (x.via === "clan" ? "（家族卡）" : "");
          return isBoss ? '<button class="bs-pv' + (on ? " on" : "") + '" data-a="x.use" data-v="' + f + ":" + esc(x.p) + '">' + lab + "</button>" : '<span class="bs-pv' + (on ? " on" : "") + '">' + lab + "</span>";
        }).join("") : '<small class="muted">' + (ng.trav[f] ? "已去旅行" : "無人能提供") + "</small>";
        return '<div class="bs-slot' + (chosen ? " got" : "") + (!must && !chosen ? " skip" : "") + '">' + fam(P, f, must ? "" : "o") + "<b>" + famN(P, f) + (must ? "" : "<small>選填</small>") + '</b><span class="bs-pvs">' + chips + "</span></div>";
      };
      h += '<div class="bs-slots">' + sp.must.map(function (f) { return row(f, true); }).join("") + sp.opt.map(function (f) { return row(f, false); }).join("") + "</div>";
      var lack = sp.must.filter(function (f) { return !(ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list.length; });
      var optOk = sp.opt.filter(function (f) { return (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list.length; }).length;
      if (lack.length || optOk < sp.need) h += '<p class="warn">' + (lack.length ? lack.map(function (f) { return famN(P, f); }).join("、") + "目前無人能提供" : "選填的家族可提供數量不足 " + sp.need + " 個") +
        "：須等待有玩家打出" + (lack.length ? "這個家族的" : "") + "家族卡，或使用 3 張招募卡招募投資人" + (isBoss ? "；否則只能按「放棄這筆」。" : "。") + "</p>";
      if (sp.need) h += '<small class="muted">選填的家族須剛好選擇 ' + sp.need + " 個" + (isBoss ? "（點選名字選擇玩家，再點選一次取消）" : "") + "。</small>";
      // 分股份
      if (isBoss) {
        var who = []; Object.keys(bs.use).forEach(function (f) { if (bs.use[f] !== M && who.indexOf(bs.use[f]) < 0) who.push(bs.use[f]); });
        var tot = 0; who.forEach(function (p) { tot += bs.sh[p] || 0; });
        h += '<div class="bs-split"><b>分配 ' + ng.S + " 股</b>" + who.map(function (p) {
          var n = bs.sh[p] || 0;
          return '<div class="bs-sr"><span>' + nm(P, p) + (ng.ask[p] != null ? '<small>想要 ' + ng.ask[p] + " 股</small>" : "") + "</span>" + btn("sh", "−", p + ":-1", "ghost small", n <= 0) + "<b>" + n + "</b>" + btn("sh", "+", p + ":1", "ghost small", tot >= ng.S) +
            (ng.offer && ng.needYes.indexOf(p) >= 0 ? '<em class="' + (ng.yes[p] === true ? "y" : ng.yes[p] === false ? "n" : "") + '">' + (ng.yes[p] === true ? "同意" : ng.yes[p] === false ? "不同意" : "考慮中") + "</em>" : "") + "</div>";
        }).join("") + '<div class="bs-sr me"><span>我（老闆）</span><b>' + (ng.S - tot) + "</b><small>＝ " + (ng.S - tot) * ng.V + " 萬</small></div></div>";
        h += '<div class="row">' + btn("offer", ng.offer ? "改提案" : "提出分配", null, ng.offer ? "" : "primary") + (ng.ready ? btn("close", "成交", null, "primary") : "") + btn("giveup", "放棄這筆", null, "ghost") + "</div>";
        if (ng.why && ng.offer) h += '<p class="warn">' + esc(ng.why) + "</p>";
      } else if (ng.offer) {
        var my = ng.offer.sh[M] || 0, needMe = ng.needYes.indexOf(M) >= 0;
        h += '<div class="bs-split"><b>老闆的提案</b>' + ng.needYes.map(function (p) { return '<div class="bs-sr"><span>' + nm(P, p) + "</span><b>" + (ng.offer.sh[p] || 0) + ' 股</b><em class="' + (ng.yes[p] === true ? "y" : ng.yes[p] === false ? "n" : "") + '">' + (ng.yes[p] === true ? "同意" : ng.yes[p] === false ? "不同意" : "考慮中") + "</em></div>"; }).join("") +
          '<div class="bs-sr me"><span>' + nm(P, ng.boss) + "（老闆）</span><b>" + ng.bossShare + " 股</b></div></div>";
        if (needMe) {
          h += '<p class="hint">分給你 ' + my + " 股（＝ " + my * ng.V + " 萬）。</p>" + (ng.yes[M] == null ? '<div class="row">' + btn("yes", "同意", ng.oseq, "primary") + btn("no", "不同意", ng.oseq, "ghost") + "</div>" : '<p class="muted">你' + (ng.yes[M] ? "已同意" : "不同意") + "。</p>");
        } else if (my) h += '<p class="hint">老闆也分給你 ' + my + " 股。</p>";
      } else h += '<p class="muted">等待老闆提出分配…</p>';
      if (ng.closeAt) h += '<p class="hint">所有玩家都已同意，數秒後自動成交（仍可打出卡牌攪局）</p>';
      // 開價：我能提供某個家族就可以喊要幾股
      var iCan = ng.prov.some(function (x) { return x.list.some(function (y) { return y.p === M; }); });
      if (!isBoss && iCan) {
        if (bs.ask == null) bs.ask = ng.ask[M] != null ? ng.ask[M] : Math.max(1, Math.floor(ng.S / 3));
        h += '<div class="bs-ask"><span>向老闆開價：我要</span>' + btn("askN", "−", "-1", "ghost small", bs.ask <= 0) + "<b>" + bs.ask + "</b>" + btn("askN", "+", "1", "ghost small", bs.ask >= ng.S) + "<span>股</span>" + btn("ask", "確認", null, "small") + "</div>";
      }
      // 出影響卡
      var acts = [], hand = P.hand;
      if (!isBoss) { var bc = hand.find(function (c) { return c.k === "boss"; }); if (bc) acts.push(btn("bossCard", GI("e-crown", "e") + "我是大老闆！", bc.id, "danger small")); }
      var need = sp.must.concat(sp.opt), seenClan = {};
      // 家族卡：這筆用得到、而且我還不能提供這個家族時才列出來
      var iGive = function (f) { var L = (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list; return L.some(function (x) { return x.p === M; }); };
      hand.forEach(function (c) { if (c.k === "clan" && need.indexOf(c.f) >= 0 && !iGive(c.f) && !seenClan[c.f]) { seenClan[c.f] = 1; acts.push(btn("clan", GI("e-shield", "e") + "打出" + famN(P, c.f) + "家族卡", c.id, "small")); } });
      if (bs.more || acts.length < 3) {
        var seenT = {};
        hand.forEach(function (c) {
          if (c.k !== "travel") return;
          need.forEach(function (f) {
            if ((c.f === f || c.f < 0) && P.inv[f] && P.inv[f] !== M && !ng.trav[f] && !seenT["i" + f + (c.f < 0)]) { seenT["i" + f + (c.f < 0)] = 1; acts.push(btn("trav", GI("e-plane", "e") + "派" + famN(P, f) + "（" + nm(P, P.inv[f]) + "）去旅行" + (c.f < 0 ? "（萬用）" : ""), c.id + ":f:" + f, "small")); }
          });
          ng.clans.forEach(function (cl) { if ((c.f === cl.f || c.f < 0) && cl.by !== M && !seenT["c" + cl.id]) { seenT["c" + cl.id] = 1; acts.push(btn("trav", GI("e-plane", "e") + "派" + nm(P, cl.by) + "的" + famN(P, cl.f) + "家族卡去旅行", c.id + ":c:" + cl.id, "small")); } });
        });
      }
      if (acts.length) h += '<div class="bs-cards"><b>打出影響卡</b><div class="row">' + acts.join("") + "</div>" + (!bs.more && hand.some(function (c) { return c.k === "travel"; }) && acts.length >= 3 ? btn("more", "更多旅行卡…", null, "ghost small") : "") + "</div>";
      return h + "</div>";
    },
    hand: function (P) {
      var M = me(), groups = {}, disc = P.step === "discard" && P.turn === M;
      P.hand.forEach(function (c) { var k = c.k + (c.f != null ? ":" + c.f : ""); (groups[k] = groups[k] || []).push(c); });
      var order = ["boss", "stop", "travel", "clan", "recruit"];
      var keys = Object.keys(groups).sort(function (a, b) { return order.indexOf(a.split(":")[0]) - order.indexOf(b.split(":")[0]) || a.localeCompare(b); });
      var h = '<div class="bs-hand"><div class="ma-mh"><b>我的影響卡</b><small class="muted">' + P.hand.length + "／" + P.hl + " 張</small></div><div class=\"bs-hc\">";
      h += keys.length ? keys.map(function (k) {
        var L = groups[k], c = L[0], f = c.f != null ? c.f : null;
        if (disc) return L.map(function (x) { var on = bs.disc.indexOf(x.id) >= 0; return '<span class="bs-card' + (on ? " sel" : "") + '" data-a="x.disc" data-v="' + x.id + '">' + GI(BS_KIC[x.k], "e") + "<b>" + esc(P.kinds[x.k]) + "</b>" + (f != null ? fam(P, f) : "") + "</span>"; }).join("");
        return '<span class="bs-card k-' + c.k + '">' + GI(BS_KIC[c.k], "e") + "<b>" + esc(P.kinds[c.k]) + "</b>" + (f != null ? fam(P, f) : "") + (L.length > 1 ? "<em>×" + L.length + "</em>" : "") + "</span>";
      }).join("") : '<small class="muted">沒有影響卡</small>';
      return h + "</div></div>";
    },
    click: function (a, v) {
      var P = S().party, ng = P && P.ng, M = me();
      if (introClick(a)) return;
      if (a === "deal") return send("deal", {});
      if (a === "roll") return send("roll", {});
      if (a === "draw") return send("draw", {});
      if (a === "disc") { var i = bs.disc.indexOf(v); if (i >= 0) bs.disc.splice(i, 1); else bs.disc.push(v); return rr(); }
      if (a === "discGo") { send("discard", { ids: bs.disc }); bs.disc = []; return; }
      if (a === "stop") return send("stop", { id: v });
      if (a === "recOn") { bs.rec = true; return rr(); }
      if (a === "recOff") { bs.rec = false; return rr(); }
      if (a === "recGo") { var ids = P.hand.filter(function (c) { return c.k === "recruit"; }).slice(0, 3).map(function (c) { return c.id; }); bs.rec = false; return send("recruit", { ids: ids, f: Number(v) }); }
      if (a === "more") { bs.more = true; return rr(); }
      if (!ng) return;
      if (a === "use") {
        var q = v.split(":"), f = Number(q[0]), p = q.slice(1).join(":"), sp = P.spaces[ng.sp];
        if (bs.use[f] === p && sp.must.indexOf(f) < 0) delete bs.use[f];
        else {
          bs.use[f] = p;
          // 選填的家族超過要的數量：拿掉最早選的另一個
          var opt = sp.opt.filter(function (x) { return bs.use[x] != null; });
          if (opt.length > sp.need) { var drop = opt.find(function (x) { return x !== f; }); if (drop != null) delete bs.use[drop]; }
        }
        if (p !== M && bs.sh[p] == null) bs.sh[p] = ng.ask[p] != null ? ng.ask[p] : 1;
        return rr();
      }
      if (a === "sh") { var r = v.split(":"), d = Number(r.pop()), pp = r.join(":"); bs.sh[pp] = Math.max(0, (bs.sh[pp] || 0) + d); return rr(); }
      if (a === "offer") {
        var who = []; Object.keys(bs.use).forEach(function (f2) { if (bs.use[f2] !== M && who.indexOf(bs.use[f2]) < 0) who.push(bs.use[f2]); });
        var sh = {}; who.forEach(function (p2) { sh[p2] = bs.sh[p2] || 0; });
        return send("offer", { use: bs.use, sh: sh });
      }
      if (a === "close") return send("close", {});
      if (a === "giveup") return send("giveup", {});
      if (a === "yes") return send("yes", { oseq: Number(v) });
      if (a === "no") return send("no", { oseq: Number(v) });
      if (a === "askN") { bs.ask = Math.max(0, Math.min(ng.S, (bs.ask || 0) + Number(v))); return rr(); }
      if (a === "ask") return send("ask", { n: bs.ask });
      if (a === "bossCard") return send("boss", { id: v });
      if (a === "clan") return send("clan", { id: v });
      if (a === "trav") { var t = v.split(":"); return t[1] === "f" ? send("travel", { id: t[0], f: Number(t[2]) }) : send("travel", { id: t[0], cid: t.slice(2).join(":") }); }
    },
  };
})();
