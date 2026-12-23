// 現代藝術：整頁畫面（夜晚的畫室、木畫框、深藍按鈕）。主程式 app.js 透過 MK_VIEWS.modernart 呼叫
// 從開場、輪到我拍賣、五種拍賣方式、雙拍加畫、成交、回合結算，到最後排名和再玩一次，都是這裡的整頁畫面
// 規則、倒數、權限都以房主的遊戲引擎為準（src/modernart.js），這裡只負責顯示和送出 play、add、noadd、bid、pass、buy、price
// 保密：別人的手牌只有張數、別人的金錢在結束前是 null、暗標只知道誰出過價，這些在引擎的 view() 就沒有下發，這裡也不推測
// 畫作：w畫家-編號.webp（小圖）、w畫家-編號-l.webp（大圖），由 tools/ma_art.py 切；出現在畫面上才載入，載不到就顯示畫家的代表色和名字
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  function S() { return U.S(); }
  function me() { return S().me; }
  function esc(x) { return U.esc(x); }
  // 名字很長時縮短（中文 6 個字、英文 12 個字以內照原樣）
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), W = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + W(c); }, 0) <= 14) return a.join(""); for (var i = 0; w + W(a[i]) <= 11; i++) { w += W(a[i]); o += a[i]; } return o + "…"; }
  function nm(P, p) { return esc(cut((P.names && P.names[p]) || "?")); }
  // 引擎送來的句子：太長的名字縮短
  function say(P, t) {
    var L = P.order.map(function (p) { return P.names[p] || ""; }).filter(function (n) { return n && cut(n) !== n; }).sort(function (a, b) { return b.length - a.length; });
    L.forEach(function (n) { t = t.split(n).join(cut(n)); });
    return esc(t);
  }
  function A(n) { return "modernart/img/" + n + ".webp?v=@@MODERNART_V@@"; }
  function img(n, cls) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">'; }
  function phone() { return !(innerWidth >= 1200 && innerHeight >= 560); } // 和 modernart.css 的 .ph／.dk 一致

  // ── 小零件 ──
  var COL = ["#3d8bff", "#ff4e4e", "#ffc93c", "#2fd47a", "#b06bff"]; // 五位畫家的代表色
  var TIP = {
    open: "所有玩家（含拍賣人）隨時可喊價，8 秒內無人出更高價即成交",
    once: "從拍賣人左手邊開始，每人只能出價一次或不出價，拍賣人最後決定",
    sealed: "每位玩家秘密出價，同時公開，最高者買下（同價時拍賣人優先，其次是他左手邊最近的玩家）",
    fixed: "拍賣人先定價，從他左手邊開始依序詢問是否購買；無人購買時，拍賣人須以定價自己買下",
    double: "再加入一幅同一位畫家的畫，兩幅一起以第二幅的方式拍賣；不加入則詢問下一位",
  };
  var IC = { close: "M6 6l12 12M18 6L6 18", menu: "M4 6.5h16M4 12h16M4 17.5h16", clock: "M12 4.6a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8.4v4.4l3 1.8M9.4 2.4h5.2", ok: "M4.5 12.5l5 5L19.5 7", pen: "M4.5 19.5l.9-4L16 4.9l3.1 3.1L8.5 18.6z" };
  function ic(n) { return '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function tic(t) { return img("t-" + t, "ti"); }
  function btn(id, a, v, label, cls, dis) { return '<button type="button" class="mdx-b' + (cls ? " " + cls : "") + '" id="' + id + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + "><span>" + label + "</span></button>"; }
  function wan(n) { return "<b>" + n + "</b><small> 萬</small>"; }
  function dots(P, a) { var h = "", n = Math.min(5, P.cnt[a] || 0); for (var k = 0; k < 5; k++) h += '<i class="' + (k < n ? "on" : "") + '"></i>'; return '<span class="mdx-dots" role="img" aria-label="' + n + ' 幅">' + h + "</span>"; }

  // ── 畫作 ──
  var seen = {}, ok = {}, bad = {}, io = null; // seen：已經出現過、可以直接放網址的圖；ok：真的載好的圖（大圖還沒到時先墊在下面）；bad：載不到的圖（收起來，露出代表色和名字；flow.js 會自動再試，載到就換回來）
  function mark(good) { return function (e) { var im = e.target, f = im && im.getAttribute && im.getAttribute("data-w"); if (!f) return; if (good) { ok[f] = 1; delete bad[f]; } else bad[f] = 1; im.classList.toggle("bad", !good); }; }
  document.addEventListener("load", mark(true), true); document.addEventListener("error", mark(false), true);
  function pic(P, c, big) {
    var s = "w" + c.a + "-" + c.v, f = s + (big ? "-l" : "");
    return '<span class="mdx-pic" style="--ac:' + COL[c.a] + (big && ok[s] ? ";background-image:url(" + A(s) + ")" : "") + '"><b>' + esc(P.artists[c.a].n) + "</b><img" + (bad[f] ? ' class="bad"' : "") + (seen[f] ? ' src="' + A(f) + '"' : "") + ' data-w="' + f + '" alt="" draggable="false"></span>';
  }
  function show(el) { var f = el.getAttribute("data-w"); seen[f] = 1; el.src = A(f); }
  function lazy() { // 出現在畫面上才載入
    var L = document.querySelectorAll(".mdx img[data-w]:not([src])");
    if (!window.IntersectionObserver) return [].forEach.call(L, show);
    if (!io) io = new IntersectionObserver(function (E) { E.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); if (!e.target.getAttribute("src")) show(e.target); } }); });
    [].forEach.call(L, function (el) { io.observe(el); });
  }
  // 手牌：畫作、畫家、拍賣方式
  function card(P, c, o) {
    var lab = esc(P.artists[c.a].n) + "，" + esc(P.types[c.t]);
    return '<button type="button" class="mdx-card' + (o.sel ? " sel" : "") + (o.dim ? " dim" : "") + (o.can ? " can" : "") + '" id="mdxh-' + esc(c.id) + '" style="--ac:' + COL[c.a] + '" data-a="x.' + (o.can ? "pick" : "zoom") + '" data-v="' + (o.can ? esc(c.id) : c.a + "-" + c.v + "-" + c.t) + '" aria-label="' + lab + '"' + (o.can ? ' aria-pressed="' + !!o.sel + '"' : "") + ">" +
      '<span class="mdx-fr">' + pic(P, c) + '</span><span class="lb"><b>' + esc(P.artists[c.a].n) + "</b><small>" + tic(c.t) + esc(P.types[c.t]) + "</small></span></button>";
  }
  function mini(P, c, val) { return '<button type="button" class="mdx-mini' + (val === 0 ? " zero" : "") + '" data-a="x.zoom" data-v="' + c.a + "-" + c.v + '" aria-label="' + esc(P.artists[c.a].n) + '" style="--ac:' + COL[c.a] + '">' + pic(P, c) + (val != null ? "<small>+" + val + "</small>" : "") + "</button>"; }

  // ── 玩家的臉：八位人物用「這一局的代號」打散，照座位順序分配，不重複；每個人的畫面算出來都一樣 ──
  function faces(P) {
    var g = "ma" + (S().gid || ""), h = 7, i, L = [0, 1, 2, 3, 4, 5, 6, 7];
    for (i = 0; i < g.length; i++) h = (h * 33 + g.charCodeAt(i)) % 1000003;
    for (i = 7; i > 0; i--) { h = (h * 1103 + 12345) % 1000003; var j = h % (i + 1), t = L[i]; L[i] = L[j]; L[j] = t; }
    return MK_AV.cast(P.order, [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return "p" + n; }), function (p, k) { return L[k % 8]; }, { ma: 0 });
  }
  function face(P, p, cls) { return '<span class="mdx-av ' + (cls || "") + '" aria-hidden="true">' + (function (f) { return f.charAt(0) === "@" ? '<img src="' + MK_AV.url(f.slice(1)) + '" alt="" draggable="false">' : img("c-" + f); })(faces(P)[p]) + "</span>"; }

  // ── 倒數 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function thinking(P) { // 正在等電腦：顯示「思考中」，不顯示秒數
    var A = P.auc, id = P.step === "play" ? P.turn : P.step === "dbl" ? P.dbl.who : P.step === "fixset" ? A.seller : A && A.q ? A.q[A.qi] : null;
    if (!id) return "";
    if (P.players[id] && P.players[id].bot) return nm(P, id) + " 思考中";
    return S().botTime ? nm(P, id) + "（電腦代打）思考中" : "";
  }
  function clock(P, cls) {
    var end = S().timerEndsAt, th = thinking(P);
    if (!end || S().status !== "playing") return "";
    if (th) return '<span class="mdx-ck th ' + (cls || "") + '"><span>' + th + '</span><i class="ds" aria-hidden="true"><b>・</b><b>・</b><b>・</b></i></span>';
    var s = secs(end);
    return '<span class="mdx-ck ' + (cls || "") + (s <= 5 ? " low" : "") + '" role="timer">' + ic("clock") + '<b data-mdx-sec="' + end + '">' + s + "</b><small>秒</small></span>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".mdx [data-mdx-sec]").forEach(function (el) { var s = secs(+el.getAttribute("data-mdx-sec")); if (el.textContent !== String(s)) { el.textContent = s; var c = el.closest(".mdx-ck"); if (c) c.classList.toggle("low", s <= 5); } });
  }, 250);

  // ── 現在輪到我做什麼："" 是在等別人 ──
  function myAct(P) {
    var A = P.auc, M = me();
    if (S().status !== "playing" || P.order.indexOf(M) < 0) return "";
    if (P.step === "play") return P.turn === M ? "play" : "";
    if (P.step === "dbl") return P.dbl.who === M ? "dbl" : "";
    if (P.step === "fixset") return A.seller === M ? "price" : "";
    if (P.step !== "auc" || !A) return "";
    if (A.type === "open") return "open";
    if (A.type === "sealed") return A.sent.indexOf(M) < 0 ? "sealed" : "";
    return A.q[A.qi] === M ? A.type : "";
  }
  function canAdd(P, c) { return c.a === P.dbl.first.a && c.t !== "double"; }
  function selCard(P) { return sel ? P.hand.filter(function (c) { return c.id === sel; })[0] || null : null; }
  function headText(P) {
    var A = P.auc, M = me();
    return P.step === "over" ? "遊戲結束" : P.step === "score" ? "第 " + (P.lastScore ? P.lastScore.round : P.round) + " 回合結算" :
      P.step === "play" ? (P.turn === M ? "輪到你：選擇一幅畫拍賣" : "輪到 " + nm(P, P.turn) + " 拍賣畫作") :
      P.step === "dbl" ? (P.dbl.who === M ? "雙拍：是否加入一幅" + esc(P.artists[P.dbl.first.a].n) + "的畫？" : "雙拍：等待 " + nm(P, P.dbl.who) + " 決定是否加畫") :
      P.step === "fixset" ? (A.seller === M ? "定價拍賣：請決定售價" : "等待 " + nm(P, A.seller) + " 定價") :
      A ? (A.seller === M ? "你的畫正在拍賣（" : nm(P, A.seller) + " 的畫正在拍賣（") + esc(P.types[A.type]) + "）" : "";
  }

  // ── 最上面：標題、回合、倒數、我的錢、選單 ──
  function header(P) {
    var ph = phone(), auc = !!P.auc, act = myAct(P), money = P.money != null ? '<span class="mdx-mo" aria-label="我的金錢 ' + P.money + ' 萬">' + img("bag") + "<small>我的金錢</small>" + wan(P.money) + "</span>" : "";
    var rd = '<span class="mdx-rd">' + esc(P.progress || "") + "</span>", ck = auc ? "" : clock(P), menu = '<button type="button" class="mdx-b s2 mn" id="mdxb-menu" data-a="x.sheet" data-v="menu">' + ic("menu") + "<span>選單</span></button>";
    if (ph) return '<header class="mdx-hd"><h1><span>現代藝術</span></h1>' + menu + '</header><div class="mdx-st">' + rd + ck + money + "</div>";
    return '<header class="mdx-hd"><h1><span>現代藝術</span></h1>' + rd + (act && act !== "open" ? '<span class="mdx-you">輪到你</span>' : "") + '<i class="sp"></i>' + ck + money + menu + "</header>";
  }

  // ── 行情板：五位畫家 × 四個回合的獎勵格；圓點是這回合拿出來幾幅 ──
  function board(P, small) {
    var now = P.step === "score" || P.step === "over" ? P.round : P.round - 1; // 已經結算過幾個回合
    return '<section class="mdx-bd' + (small ? " sm" : "") + '" aria-label="行情板">' + P.artists.map(function (ar, a) {
      var cells = P.vals[a].map(function (v, r) { return '<em class="' + (r < now ? (v ? "v" : "z") : r === now ? "now" : "") + '">' + (r < now ? v || "–" : "") + "</em>"; }).join("");
      return '<button type="button" class="mdx-ar' + (P.auc && P.auc.a === a || P.dbl && P.dbl.first.a === a ? " on" : "") + (P.cnt[a] >= 4 && P.step !== "score" && P.step !== "over" ? " hot" : "") + '" id="mdxa-' + a + '" style="--ac:' + COL[a] + '" data-a="x.sheet" data-v="artist:' + a + '" aria-label="' + esc(ar.n) + "，" + esc(ar.s) + "，" + P.cnt[a] + ' 幅">' +
        '<span class="mdx-av ar" aria-hidden="true">' + img("c-a" + a) + '</span><span class="nn"><b>' + esc(ar.n) + "</b><small>" + esc(ar.s) + "</small></span>" + dots(P, a) + (small ? "" : '<span class="cl">' + cells + "</span>") + "</button>";
    }).join("") + "</section>";
  }

  // ── 玩家：頭像、手上幾幅、這回合買到哪些畫；拍賣時加上每個人的狀態 ──
  function tagOf(P, p) {
    var A = P.auc, t = "", c = "";
    if (P.step === "dbl") { if (P.dbl.who === p) { t = "考慮中"; c = "now"; } else if (P.dbl.from === p) t = "拍賣人"; }
    else if (P.step === "fixset") { if (A.seller === p) { t = "拍賣人"; c = "now"; } }
    else if (A && P.step === "auc") {
      if (A.high && A.high.by === p) { t = "最高 " + A.high.amt + " 萬"; c = "hi"; }
      else if (A.type === "sealed") { if (A.sent.indexOf(p) >= 0) { t = "已出價"; c = "ok"; } else if (A.seller === p) t = "拍賣人"; }
      else if (A.q && A.q[A.qi] === p) { t = "考慮中"; c = "now"; }
      else if (A.passed[p]) { t = A.type === "open" ? "暫不出價" : A.type === "fixed" ? "不購買" : "不出價"; c = "off"; }
      else if (A.seller === p) t = "拍賣人";
    }
    return t ? '<span class="tg ' + c + '">' + t + "</span>" : "";
  }
  function offline(p) { var x = S().players.filter(function (q) { return q.id === p; })[0]; return !x ? "" : x.left ? "已離開" : x.connected === false ? "離線" : ""; }
  function seats(P) {
    var ph = phone(), A = P.auc;
    return '<section class="mdx-ps n' + P.order.length + '" aria-label="玩家">' + P.order.map(function (p, i) {
      var X = P.players[p], cur = P.step === "play" ? P.turn === p : P.step === "dbl" ? P.dbl.who === p : P.step === "fixset" ? A.seller === p : A && A.q ? A.q[A.qi] === p : false, off = offline(p);
      var got = ph ? X.bought.map(function (c) { return '<i style="--ac:' + COL[c.a] + '"></i>'; }).join("") : X.bought.map(function (c) { return '<span class="mm" style="--ac:' + COL[c.a] + '">' + pic(P, c) + "</span>"; }).join("");
      return '<button type="button" class="mdx-pl' + (cur ? " cur" : "") + (p === me() ? " me" : "") + '" id="mdxp-' + i + '" data-seat="' + esc(p) + '" data-a="x.sheet" data-v="players" aria-label="' + nm(P, p) + "，手上 " + X.n + " 幅，本回合買到 " + X.bought.length + ' 幅">' +
        face(P, p) + '<span class="ww"><b class="nm">' + nm(P, p) + (p === me() ? "<u>（我）</u>" : "") + "</b><small>" + (off ? off + " · " : "") + "手上 " + X.n + " 幅</small></span>" + tagOf(P, p) + '<span class="gt">' + got + "</span></button>";
    }).join("") + "</section>";
  }

  // ── 我的手牌 ──
  function handView(P) {
    if (P.money == null) return "";
    var a = myAct(P), H = P.hand.slice().sort(function (x, y) { return (a === "dbl" ? canAdd(P, y) - canAdd(P, x) : 0) || x.a - y.a || x.t.localeCompare(y.t) || x.v - y.v; }), n = H.length;
    return '<section class="mdx-ha' + (a === "play" || a === "dbl" ? " act" : "") + (n > 12 ? " many" : "") + '" aria-label="我的畫"><h2 class="mdx-pt"><span>我的畫 · ' + n + " 幅</span></h2>" + (n ? '<div class="mdx-hs" id="mdx-hs">' + H.map(function (c) {
      var can = a === "play" || (a === "dbl" && canAdd(P, c));
      return card(P, c, { can: can, sel: can && sel === c.id, dim: a === "dbl" && !can });
    }).join("") + "</div>" : '<p class="mdx-no">手上已沒有畫</p>') + "</section>";
  }

  // ── 拍賣區 ──
  function host(P, t) { return '<div class="mdx-ho"><span class="mdx-av ho" aria-hidden="true">' + img("c-host") + '</span><p aria-live="polite"><span>' + t + "</span></p></div>"; }
  var DC = '<i class="mdx-dc lamp" aria-hidden="true"></i><i class="mdx-dc jar" aria-hidden="true"></i>'; // 畫室的檯燈和畫筆罐，只是裝飾：手機放在畫架旁邊，電腦放在手牌左邊
  function easel(P, cards, o) { // 畫架：一幅或兩幅；o.slot 是雙拍還沒加上去的空位
    var n = cards.length + (o.slot ? 1 : 0), k = (P.auc ? P.auc.seq : "x") + "";
    return '<div class="mdx-ea n' + n + '"><div class="cv">' + cards.map(function (c, i) {
      return '<button type="button" class="mdx-fr big" id="mdxe-' + k + "-" + c.a + "-" + c.v + '" data-a="x.zoom" data-v="' + c.a + "-" + c.v + (c.t ? "-" + c.t : "") + '" aria-label="放大查看' + esc(P.artists[c.a].n) + '的畫">' + pic(P, c, true) + "</button>";
    }).join("") + (o.slot ? '<span class="mdx-fr big slot"><span>' + tic("double") + "</span></span>" : "") + (n ? "" : '<span class="mdx-fr big slot"><span>' + img("gavel") + "</span></span>") + '</div><i class="tr" aria-hidden="true"></i>' + (phone() ? DC : "") + "</div>";
  }
  function typeHead(P, t, two) { return '<h3 class="mdx-ty">' + tic(t) + "<span>" + esc(P.types[t]) + (two ? "<small>（兩幅一起）</small>" : "") + "</span></h3>"; }
  function dealOn(P) { return P.step === "play" && P.result && (P.turn !== me() || (Date.now() < dealTill && !sel)); }
  function dealInfo(P) { // 成交結果
    var R = P.result, self = R.winner === R.seller;
    return '<div class="mdx-in deal"><p class="mdx-sold">' + img("gavel") + "<b>" + (R.free ? "免費取得" : "成交") + '</b></p><div class="wn">' + face(P, R.winner, "lg") + '<p><b class="nm">' + nm(P, R.winner) + "</b>" + (R.free ? "" : '<span class="pr">' + wan(R.price) + "</span>") + "</p></div>" +
      (R.free ? "" : '<p class="mdx-tp">' + (self ? "支付給銀行" : "金錢支付給 " + nm(P, R.seller)) + "</p>") +
      (R.reveal ? '<ul class="mdx-rv">' + R.reveal.slice().sort(function (x, y) { return y.amt - x.amt; }).map(function (x) { return '<li class="' + (x.p === R.winner && !R.free ? "w" : "") + '">' + face(P, x.p, "xs") + "<span>" + nm(P, x.p) + "</span><b>" + (x.amt ? x.amt + " 萬" : "不出價") + "</b></li>"; }).join("") + "</ul>" : "") + "</div>";
  }
  function stage(P) {
    var A = P.auc, D = P.dbl, a = myAct(P), M = me(), c = selCard(P), cards = [], info = "", o = {}, ph = phone(), money = P.money || 0;
    if (A) {
      cards = A.cards;
      var note = "";
      if (P.step === "fixset") note = a ? "" : '<p class="mdx-tp hl">等待 ' + nm(P, A.seller) + " 定價</p>";
      else if (A.type === "open" && A.high && A.high.by === M) note = '<p class="mdx-tp hl">你目前出價最高，等待其他玩家加價或時間到。</p>';
      else if (A.type === "sealed" && !a && A.myBid != null) note = '<p class="mdx-tp hl">你出價 ' + A.myBid + " 萬，等待所有玩家出價後一起公開。</p>";
      var hi = P.step === "fixset" ? "" : A.type === "fixed" ? '<p class="mdx-hi"><small>定價</small><span>' + wan(A.price) + "</span></p>" :
        A.type === "sealed" ? '<p class="mdx-hi t"><small>暗標：看不到其他玩家的出價</small></p>' :
        A.high ? '<p class="mdx-hi"><small>目前最高</small><span>' + wan(A.high.amt) + '</span><em>' + face(P, A.high.by, "xs") + "<i>" + nm(P, A.high.by) + "</i></em></p>" : '<p class="mdx-hi t"><small>尚無玩家出價</small></p>';
      info = '<div class="mdx-in">' + typeHead(P, A.type, A.cards.length > 1) + '<p class="mdx-tp">' + TIP[A.type] + "</p>" + hi + note + clock(P, "bg") + "</div>";
    } else if (D) {
      cards = [D.first].concat(a === "dbl" && c && canAdd(P, c) ? [c] : []);
      o.slot = cards.length < 2;
      var ok = P.hand.some(function (x) { return canAdd(P, x); });
      info = '<div class="mdx-in">' + typeHead(P, "double") + '<p class="mdx-tp">' + TIP.double + "</p>" + (a !== "dbl" ? "" : ok ? '<p class="mdx-tp hl">點選手上亮起的' + esc(P.artists[D.first.a].n) + "畫加入" + (D.from !== M ? "，你將成為拍賣人並收取這次的金錢" : "") + "。</p>" : '<p class="mdx-tp hl">你手上沒有可以加入的畫。</p>') + (c && a === "dbl" && canAdd(P, c) ? '<p class="mdx-ty sub">' + tic(c.t) + "<span>" + esc(P.types[c.t]) + "</span></p>" + (P.cnt[c.a] >= 4 ? '<p class="mdx-wa">這是' + esc(P.artists[c.a].n) + "的第五幅：選擇這幅時回合立即結束，不進行拍賣。</p>" : "") : "") + "</div>";
    } else if (a === "play" && c) {
      cards = [c];
      info = '<div class="mdx-in">' + typeHead(P, c.t) + '<p class="mdx-tp">' + TIP[c.t] + "</p>" + (P.cnt[c.a] >= 4 ? '<p class="mdx-wa">這是' + esc(P.artists[c.a].n) + "的第五幅：選擇這幅時回合立即結束，不進行拍賣。</p>" : "") + "</div>";
    } else if (dealOn(P)) {
      cards = P.result.cards; info = dealInfo(P);
    } else if (a === "play") {
      info = '<div class="mdx-in ce"><p class="mdx-tp hl">點選一幅畫查看它的拍賣方式，再按「拍賣這幅」。</p></div>';
    } else {
      info = '<div class="mdx-in ce">' + face(P, P.turn, "lg") + '<p class="nm2">' + nm(P, P.turn) + "</p></div>";
    }
    var two = cards.length + (o.slot ? 1 : 0) > 1, bare = ph && a === "play" && !cards.length; // 手機上還沒選畫時不放空畫架，手牌才不會被推到下面
    return '<section class="mdx-sg st' + (A || D || cards === (P.result && P.result.cards) ? " cp" : "") + (two ? " two" : "") + (bare ? " bare" : "") + (a ? " my" : "") + '" aria-label="拍賣區"><h2 class="mdx-pt' + (a && a !== "open" ? " on" : "") + '"><span>' + headText(P) + "</span></h2>" + (P.last && !(ph && two && (A || D)) ? host(P, say(P, P.last.text)) : "") + (bare ? '<div class="mdx-ea no" aria-hidden="true">' + DC + "</div>" : easel(P, cards, o)) + info + (ph ? "" : acts(P)) + "</section>";
  }

  // ── 我的操作：手機固定在畫面最下面，電腦在畫的旁邊 ──
  function range(P, a) { var A = P.auc, m = P.money || 0; return a === "price" ? [m > 0 ? 1 : 0, m] : a === "sealed" ? [0, m] : [A && A.high ? A.high.amt + 1 : 1, m]; }
  function amtBox(P, a, lk) {
    var r = range(P, a), lo = r[0], hi = r[1];
    if (!typing()) amt = Math.max(lo, Math.min(hi, amt));
    var q = function (d) { return '<button type="button" class="mdx-b s2 q" id="mdxq' + (d < 0 ? "m" + -d : d) + '" data-a="x.amt" data-v="' + d + '"' + (lk || (d > 0 ? amt >= hi : amt <= lo) ? " disabled" : "") + "><span>" + (d > 0 ? "+" : "−") + Math.abs(d) + "</span></button>"; };
    return '<div class="mdx-am">' + q(-1) + '<label class="fd"><input id="mdxAmt" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="自己輸入" value="' + amt + '"' + (lk ? " disabled" : "") + "><small>萬</small>" + ic("pen") + "</label>" + q(1) + q(5) + q(10) + "</div>";
  }
  function acts(P) {
    var a = myAct(P), A = P.auc, M = me(), money = P.money || 0, lk = !!sent && sent === key, h = "", note = "", c = selCard(P);
    if (!a) return "";
    var bad = function () { var r = range(P, a); return amt < r[0] || amt > r[1]; };
    var why = function () { var r = range(P, a); return amt > r[1] ? "你的金錢不足（只有 " + money + " 萬）" : amt < r[0] ? (a === "price" ? "價格至少 " + r[0] : "出價須高於 " + (r[0] - 1) + " 萬") : ""; };
    var min = A && A.high ? A.high.amt + 1 : 1;
    if (a === "play") {
      if (!c) return "";
      h = btn("mdxb-play", "play", c.id, P.cnt[c.a] >= 4 ? "選擇這幅（結束回合）" : "拍賣這幅", "w2", lk) + btn("mdxb-unsel", "unsel", null, "取消", "s2", lk);
    } else if (a === "dbl") {
      var ok = P.hand.some(function (x) { return canAdd(P, x); });
      h = (ok ? btn("mdxb-add", "add", c ? c.id : "", "加入", "w2", lk || !c || !canAdd(P, c)) : "") + btn("mdxb-noadd", "noadd", null, "跳過", "s2", lk);
    } else if (a === "price") {
      note = "定價不能超過你的金錢；無人購買時須以定價買下";
      h = amtBox(P, a, lk) + btn("mdxb-price", "price", null, "確認定價", "w2", lk || bad());
    } else if (a === "open") {
      if (A.high && A.high.by === M) return "";
      if (A.passed[M]) note = "你本輪暫不出價；有玩家再出價時你仍可加價。"; else if (money >= min && A.seller === M) note = "拍賣人自己買下時，金錢支付給銀行";
      var ps = A.passed[M] ? "" : btn("mdxb-pass", "pass", null, "暫不出價", "s2", lk);
      if (money >= min) h = amtBox(P, a, lk) + btn("mdxb-bid", "bid", null, "喊 " + amt + " 萬", "w2", lk || bad()) + ps;
      else { note = "你的金錢不足以再加價。"; h = ps; }
    } else if (a === "once") {
      note = money >= min ? (A.seller === M ? "你是最後一位：出價即為自己買下（支付給銀行）" : "只有一次出價機會") : "你的金錢不足以出更高的價。";
      h = (money >= min ? amtBox(P, a, lk) + btn("mdxb-bid", "bid", null, "出 " + amt + " 萬", "w2", lk || bad()) : "") + btn("mdxb-pass", "pass", null, "不出價", "s2", lk);
    } else if (a === "fixed") {
      if (money < A.price) note = "你的金錢不足";
      h = btn("mdxb-buy", "buy", null, "以 " + A.price + " 萬買下", "w2", lk || money < A.price) + btn("mdxb-pass", "pass", null, "不購買", "s2", lk);
    } else if (a === "sealed") {
      note = "出價 0 即為不出價";
      h = amtBox(P, a, lk) + btn("mdxb-sealed", "sealed", null, amt ? "秘密出價 " + amt + " 萬" : "不出價", "w2", lk || bad());
    }
    if (typing() && why()) note = why();
    return '<div class="mdx-ac" data-act="' + a + '">' + (note ? '<p class="mdx-tp nt">' + note + "</p>" : "") + '<div class="rw">' + h + "</div></div>";
  }

  // ── 整頁：進行中 ──
  function playView(P) {
    var ph = phone(), a = myAct(P), auc = !!(P.auc || P.dbl), bar = ph ? acts(P) : "";
    return '<div class="mdx mdx-app ' + (ph ? "ph" : "dk") + (auc ? " auc" : "") + (P.dbl || (P.auc && P.auc.cards.length > 1) ? " two" : "") + (a ? " a-" + a : "") + '">' + header(P) + board(P, ph && auc) + (ph ? "" : '<main class="mdx-mn">') + (ph ? stage(P) : handView(P) + stage(P) + DC) + (ph ? "" : "</main>") + (ph && (a === "play" || a === "dbl") ? handView(P) + seats(P) : seats(P) + (ph ? handView(P) : "")) + (bar ? '<div class="mdx-bar">' + bar + "</div>" : "") + "</div>";
  }

  // ── 回合結算 ──
  function podium(P, L) {
    return '<div class="mdx-po n' + L.top.length + '">' + L.top.map(function (a, i) {
      return '<div class="pd" style="--ac:' + COL[a] + '"><span class="md">' + img("m-" + (i + 1)) + "<b>" + P.tile[i] + "<small>萬</small></b></span>" + '<span class="mdx-fr">' + '<span class="bu">' + img("b-a" + a) + '</span></span><span class="pn"><b>' + esc(P.artists[a].n) + "</b><small>" + L.cnt[a] + " 幅 · 第 " + (i + 1) + " 名</small><em>每幅 " + L.value[a] + " 萬</em></span></div>";
    }).join("") + "</div>";
  }
  function losers(P, L) {
    var o = [0, 1, 2, 3, 4].filter(function (a) { return L.top.indexOf(a) < 0; });
    return o.length ? '<ul class="mdx-lo">' + o.map(function (a) { return '<li style="--ac:' + COL[a] + '"><span class="mdx-av xs" aria-hidden="true">' + img("c-a" + a) + "</span><b>" + esc(P.artists[a].n) + "</b><small>" + L.cnt[a] + " 幅 · 未進前三名 · 沒有價值</small></li>"; }).join("") + "</ul>" : "";
  }
  function sales(P, L) {
    return '<ul class="mdx-sa">' + P.order.map(function (p) {
      var s = L.sales[p], art = (s.art || []).slice().sort(function (x, y) { return L.value[y.a] - L.value[x.a] || x.a - y.a; });
      return "<li" + (p === me() ? ' class="me"' : "") + ">" + face(P, p) + '<span class="ww"><b class="nm">' + nm(P, p) + (p === me() ? "<u>（我）</u>" : "") + "</b><small>賣出 " + s.n + ' 幅</small></span><strong class="gt2">+' + s.got + "<small> 萬</small></strong>" + (art.length ? '<span class="al">' + art.map(function (c) { return mini(P, c, L.value[c.a]); }).join("") + "</span>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function whyEnd(P) { // 對局紀錄裡，結算那一句前面寫的是回合為什麼結束
    var L = (S().log || []).map(function (l) { return String(l.text || ""); }), k = "第 " + P.lastScore.round + " 回合結算：";
    for (var i = L.length - 1; i > 0; i--) if (L[i].indexOf(k) === 0) return /回合結束！?$/.test(L[i - 1]) ? L[i - 1] : "";
    return "";
  }
  function settleBody(P) {
    var L = P.lastScore, w = whyEnd(P), un = L.unsoldArt || [];
    return host(P, say(P, w || (P.last ? P.last.text : ""))) + (un.length ? '<div class="mdx-un">' + un.map(function (c) { return mini(P, c); }).join("") + "</div>" : "");
  }
  function scoreView(P) {
    var L = P.lastScore, ph = phone();
    if (!L) return playView(P);
    var next = L.round < 4 && S().timerEndsAt ? '<p class="mdx-nx">' + (L.round < 3 ? "下一回合即將開始，每人會再取得新的畫。" : "下一回合即將開始") + "</p>" : "";
    return '<div class="mdx mdx-app sc ' + (ph ? "ph" : "dk") + '">' + header(P) + (ph ? "" : board(P)) + '<main class="mdx-sc"><section class="mdx-sg lf"><h2 class="mdx-pt on"><span>' + headText(P) + '</span></h2><div class="hu">' + settleBody(P) + "</div>" + (ph ? '<div class="mdx-pw">' + DC + podium(P, L) + "</div>" : podium(P, L)) + losers(P, L) + '</section><section class="mdx-sg rt" aria-label="賣畫">' + sales(P, L) + next + "</section>" + (ph ? "" : DC) + "</main>" + (ph ? board(P) : "") + "</div>";
  }

  // ── 遊戲結束 ──
  function endView(P) {
    var s = S(), isHost = s.hostId === s.me, ph = phone(), ids = P.order.slice().sort(function (a, b) { return P.players[b].money - P.players[a].money; }), top = P.players[ids[0]].money, F = faces(P);
    var win = ids.filter(function (p) { return P.players[p].money === top; });
    return '<div class="mdx mdx-app en ' + (ph ? "ph" : "dk") + '">' + header(P) + '<main class="mdx-sc"><section class="mdx-sg lf"><h2 class="mdx-pt on"><span>遊戲結束</span></h2><div class="mdx-wi n' + win.length + '">' + img("cup", "cup") + win.slice(0, 3).map(function (p) { return '<div class="wp"><span class="mdx-fr on"><span class="bu">' + img("b-" + F[p]) + '</span></span><b class="nm">' + nm(P, p) + "</b></div>"; }).join("") + "</div>" + (P.last ? host(P, say(P, P.last.text)) : "") + '</section><section class="mdx-sg rt" aria-label="排名"><ol class="mdx-rk">' +
      ids.map(function (p) { var k = 1 + ids.filter(function (x) { return P.players[x].money > P.players[p].money; }).length; return '<li class="' + (k === 1 ? "fst" : "") + (p === me() ? " me" : "") + '"><em>' + k + "</em>" + face(P, p) + '<b class="nm">' + nm(P, p) + (p === me() ? "<u>（我）</u>" : "") + '</b><strong>' + wan(P.players[p].money) + "</strong></li>"; }).join("") + "</ol>" +
      (isHost ? '<div class="mdx-eb"><button type="button" class="mdx-b w2" id="mdxf-again" data-a="again"><span>再玩一局</span></button><button type="button" class="mdx-b s2" id="mdxf-room" data-a="restart"><span>返回房間</span></button></div>' : '<p class="mdx-tp ce">等待房主選擇</p>') + "</section>" + (ph ? "" : DC) + "</main>" +
      (P.lastScore ? '<section class="mdx-sg ls"><h2 class="mdx-pt"><span>第 ' + P.lastScore.round + " 回合結算</span></h2>" + podium(P, P.lastScore) + losers(P, P.lastScore) + sales(P, P.lastScore) + "</section>" : "") + board(P) + "</div>";
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, isHost = s.hostId === s.me, rd = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).modernart || {};
    return '<div class="mdx mdx-app in ' + (phone() ? "ph" : "dk") + '"><main class="mdx-sg mdx-im"><div class="fl" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function (a) { return '<span class="mdx-av ar" style="--ac:' + COL[a] + '">' + img("c-a" + a) + "</span>"; }).join("") + '</div><h1><span>現代藝術</span></h1><div class="mdx-ih"><span class="mdx-fr"><span class="bu">' + img("b-host") + "</span></span><div><p>" + esc(R.intro || "") + '</p><p class="mdx-tp">' + esc((R.win || [""])[0]) + "</p></div></div>" +
      '<ul class="mdx-re">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<li class="' + (ok ? "ok" : "") + '">' + (ok ? ic("ok") : "") + "<span>" + esc(cut(p.name)) + (p.connected === false ? "（離線）" : "") + "</span></li>"; }).join("") + "</ul>" +
      '<button type="button" class="mdx-b w2" id="mdxn-go" data-a="introReady"' + (rd ? " disabled" : "") + "><span>" + (rd ? "等待其他玩家" : "準備") + "</span></button>" + (I.wait || !s.timerEndsAt ? '<p class="mdx-tp ce">畫面載入完成後開始</p>' : '<p class="mdx-tp ce"><b data-mdx-sec="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，全員準備完成即提前開始</p>") +
      '<div class="mdx-eb">' + (isHost ? '<button type="button" class="mdx-b s2" data-a="introGo"><span>立即開始</span></button><button type="button" class="mdx-b s2" data-a="abortYes"><span>返回房間</span></button>' : '<button type="button" class="mdx-b s2" data-a="leave"><span>離開房間</span></button>') + "</div></main></div>";
  }

  // ── 浮層：開局說明、選單、規則、音量、對局紀錄、畫家、玩家、放大的畫 ──
  function guide(P) { // 開局說明卡：每一局第一次進來時跳出來；選單裡可以重看
    if (P.step === "over" || S().status !== "playing" || (gdSeen[S().gid || ""] && !gdOpen)) return "";
    var L = ["輪到你時，從「我的畫」點選一幅畫，按「拍賣這幅」進行拍賣。", "每幅畫下方標著拍賣方式：公開喊價、輪流出價、暗標、定價或雙拍。拍賣時畫面會說明目前的出價方式。", "得標者將金錢支付給拍賣人；拍賣人自己買回時，金錢支付給銀行。", "某位畫家本回合的第五幅畫一出現，回合立即結束（該幅不進行拍賣）。", "結算：本回合出現幅數最多的前三名畫家，每幅價值 30／20／10 萬，再加上該畫家先前獲得的獎勵；其他畫家的畫沒有價值。買到的畫全部賣給銀行換成金錢。"];
    return '<div class="mdx mdx-ly gd"><i class="ve"></i><div class="mdx-dg" role="dialog" aria-modal="true" aria-labelledby="mdxgt"><div class="gh"><span class="mdx-fr"><span class="bu">' + img("b-host") + '</span></span><div><h3 id="mdxgt">現代藝術：本局目標</h3><p>你是藝術品商人。四個回合後，金錢最多的玩家獲勝。</p></div></div><div class="db"><ol>' + L.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" + (P.money != null ? '<p class="nb">' + img("bag") + "<span>你一開始有 100 萬，只有你自己看得到。</span></p>" : "") + '</div><div class="df"><button type="button" class="mdx-b w2" id="mdxg-ok" data-a="x.introOk"><span>開始遊戲</span></button><small>完整規則請查看「選單」中的「遊戲規則」。</small></div></div></div>';
  }
  function rulesBody(P) {
    var R = (window.MK_RULES || {}).modernart || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; }, K = ["open", "once", "sealed", "fixed", "double"];
    return '<div class="ru"><h4>遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + "</ol>" + (R.extra ? "<h4>" + esc(R.extra[0]) + "</h4><dl>" + R.extra[1].map(function (r, i) { return "<dt>" + tic(K[i]) + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>" : "") + "<h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul>" + (R.tips ? "<h4>補充說明</h4><ul>" + R.tips.map(li).join("") + "</ul>" : "") + "</div>";
  }
  function artistBody(P, a) {
    var ar = P.artists[a], now = P.step === "score" || P.step === "over" ? P.round : P.round - 1, cum = P.vals[a].reduce(function (s, x) { return s + x; }, 0);
    return '<div class="ab" style="--ac:' + COL[a] + '"><span class="mdx-fr"><span class="bu">' + img("b-a" + a) + '</span></span><div><p class="an"><b>' + esc(ar.n) + "</b><small>" + esc(ar.s) + "</small></p>" + dots(P, a) + '<ul class="ro">' + P.vals[a].map(function (v, r) { return "<li><span>第 " + (r + 1) + " 回合</span><b>" + (r < now ? (v ? v + " 萬" : "–") : "") + "</b></li>"; }).join("") + '</ul><p class="cu">' + (cum ? "累積 " + cum + " 萬" : "尚未得獎") + '</p></div></div><p class="mdx-tp">圓點是本回合已拍賣的幅數（第五幅出現時回合立即結束）。回合結束時前三名的畫家每幅價值 30／20／10 萬，再加上先前回合獲得的獎勵。</p>';
  }
  function playersBody(P) {
    return '<ul class="pb">' + P.order.map(function (p) {
      var X = P.players[p], off = offline(p);
      return "<li>" + face(P, p, "lg") + '<div><p><b class="nm">' + nm(P, p) + (p === me() ? "（我）" : "") + "</b><small>" + (off ? off + " · " : "") + "手上 " + X.n + " 幅 · " + (X.money != null ? X.money + " 萬" : "金錢保密") + "</small></p>" + (X.bought.length ? '<span class="al">' + X.bought.map(function (c) { return mini(P, c); }).join("") + "</span>" : "<small>本回合尚未買畫</small>") + "</div></li>";
    }).join("") + "</ul>";
  }
  function sheetHtml(P) {
    if (zoom) {
      var z = zoom.split("-"), zc = { a: +z[0], v: +z[1], t: z[2] };
      return '<div class="mdx mdx-ly zm"><button type="button" class="ve" tabindex="-1" data-a="x.zoom" data-v="" aria-label="關閉"></button><div class="zb" role="dialog" aria-modal="true" aria-label="' + esc(P.artists[zc.a].n) + '的畫"><span class="mdx-fr big" id="mdxz-' + zc.a + "-" + zc.v + '">' + pic(P, zc, true) + '</span><p><b>' + esc(P.artists[zc.a].n) + "</b><small>" + esc(P.artists[zc.a].s) + "</small>" + (zc.t ? '<span class="mdx-ty">' + tic(zc.t) + "<span>" + esc(P.types[zc.t]) + "</span></span>" : "") + '</p><button type="button" class="mdx-b s2" id="mdxz-x" data-a="x.zoom" data-v=""><span>關閉</span></button></div></div>';
    }
    if (!sheet) return "";
    var s = S(), isHost = s.hostId === s.me, k = sheet.split(":"), b = "", go = function (v, x) { return '<button type="button" class="mdx-b s2" data-a="x.sheet" data-v="' + v + '"><span>' + x + "</span></button>"; };
    var t = { menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", abort: "結束本局？", leave: "離開房間？", players: "本回合買到的畫", artist: "畫家" }[k[0]];
    if (k[0] === "menu") b = '<p class="rm">房號 <b>' + esc(s.code) + '</b></p><div class="mu">' + go("rules", "遊戲規則") + (s.status === "playing" ? '<button type="button" class="mdx-b s2" id="mdxm-guide" data-a="x.introOpen"><span>重新查看開局說明</span></button>' : "") + go("vol", "音量 " + U.volPct() + "%") + go("log", "對局紀錄") + (isHost && s.status === "playing" ? go("abort", "結束本局") : "") + go("leave", "離開房間") + "</div>" + (isHost && s.status === "playing" && s.botPace && s.botPace.on ? '<div class="pa"><span>電腦思考時間</span>' + U.paceSeg() + "</div>" : "");
    else if (k[0] === "rules") b = rulesBody(P);
    else if (k[0] === "artist") b = artistBody(P, +k[1] || 0);
    else if (k[0] === "players") b = playersBody(P);
    else if (k[0] === "vol") b = '<div class="vl">' + U.vol() + "</div>";
    else if (k[0] === "log") b = '<ol class="lg">' + (s.log || []).slice().reverse().map(function (l) { return "<li>" + say(P, l.text) + "</li>"; }).join("") + "</ol>";
    else if (k[0] === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="mu">' + go("", "取消") + '<button type="button" class="mdx-b" data-a="abortYes"><span>結束</span></button></div>';
    else if (k[0] === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="mu">' + go("", "取消") + '<button type="button" class="mdx-b" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"><span>離開房間</span></button></div>';
    return '<div class="mdx mdx-ly"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="mdx-dg" role="dialog" aria-modal="true" aria-labelledby="mdxdt"><div class="dh"><h3 id="mdxdt" tabindex="-1">' + t + '</h3><button type="button" id="mdxdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db">' + b + "</div></div></div>";
  }

  // ── 狀態變化、送出 ──
  // 只留在自己裝置上的畫面狀態：sel 選中的手牌、amt 出價框的數字、sheet 打開的浮層、zoom 放大的畫、dealTill 成交畫面留到什麼時候
  var sel = null, amt = 10, akey = "", key = "", sent = "", sentN = 0, sheet = "", zoom = "", back = "", gid = "", gdSeen = {}, gdOpen = false, dealTill = 0, lastRes = null, dealT = 0;
  function reset() { sel = null; amt = 10; akey = key = sent = sheet = zoom = ""; gdOpen = false; dealTill = 0; lastRes = null; }
  function typing() { var e = document.activeElement; return !!e && e.id === "mdxAmt"; }
  function watch(P) {
    var s = S(), A = P.auc, g = s.gid || "", nk = [g, s.status, P.step, P.turn, P.round, P.last ? P.last.seq : 0, A ? A.seq + ":" + A.qi + ":" + (A.high ? A.high.amt : 0) + ":" + Object.keys(A.passed || {}).join() + ":" + (A.sent || []).join() : "", P.dbl ? P.dbl.who : ""].join("|");
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (nk !== key) { key = nk; sent = ""; }
    if (sel && (!/^(play|dbl)$/.test(myAct(P)) || !selCard(P) || (P.dbl && !canAdd(P, selCard(P))))) sel = null;
    // 出價框：新的一場從 10 萬開始；有新的最高價，就從「最高價＋1」開始（自己已經打好更高的數字就留著）
    var ak = A ? A.seq + "|" + P.step : "", m = P.money || 0;
    if (ak !== akey) { akey = ak; amt = A && A.high ? A.high.amt + 1 : Math.min(m, 10) || 1; }
    else if (A && A.high && amt <= A.high.amt && !typing()) amt = A.high.amt + 1;
    // 新的成交：我接著要拿畫時，成交畫面留 3 秒再換成選畫
    var rs = P.result ? P.result.seq : 0;
    if (lastRes !== null && rs && rs !== lastRes) { dealTill = Date.now() + 3000; clearTimeout(dealT); dealT = setTimeout(function () { if (document.querySelector(".mdx-app")) U.render(); }, 3050); }
    lastRes = rs;
    if (S().status !== "playing" && /^(abort|players)/.test(sheet)) sheet = "";
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function send(a, d) {
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0;
    if (typing()) document.activeElement.blur();
    U.send(a, d || {}); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("尚未送出，請再試一次"); U.render(); } }, 7000);
  }

  // ── 動畫：成交時畫飛到買家那邊。系統設定減少動態效果時不做 ──
  var flown = null, flownGid = "", order = "";
  function still() { return !document.body.animate || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function fly(P) {
    var R = P.result, g = S().gid || "", k = R ? R.seq : 0, first = flownGid !== g, was = flown;
    flown = k; flownGid = g;
    if (first || !R || k === was || k < was || still() || sheet || zoom) return;
    var to = document.querySelector('.mdx [data-seat="' + CSS.escape(R.winner) + '"] .mdx-av'), src = document.querySelectorAll(".mdx-ea .mdx-fr.big:not(.slot)");
    if (!to || !src.length || !dealOn(P)) return;
    var b = to.getBoundingClientRect();
    [].forEach.call(src, function (el, i) {
      var a = el.getBoundingClientRect(), im = el.querySelector("img"), e = document.createElement("i"), c = R.cards[i] || R.cards[0];
      e.className = "mdx-fly"; e.setAttribute("aria-hidden", "true");
      e.style.cssText = "left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px;background-color:" + COL[c.a] + (im && im.currentSrc ? ';background-image:url("' + im.currentSrc + '")' : "");
      document.body.appendChild(e);
      var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), z = Math.max(.12, b.width / a.width * .7);
      var an = e.animate([{ transform: "none", opacity: 0 }, { transform: "none", opacity: 1, offset: .05 }, { transform: "translate(0,-10px) scale(1.04)", opacity: 1, offset: .25 }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + z + ")", opacity: 1, offset: .92 }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + z * .8 + ")", opacity: 0 }], { duration: 1200, delay: 700 + i * 120, easing: "ease-in-out", fill: "both" });
      an.onfinish = an.oncancel = function () { e.remove(); };
    });
  }
  function after() {
    var P = S() && S().party; if (!P || P.kind !== "modernart") { lazy(); return; }
    var f = document.getElementById("mdxAmt");
    if (f && !typing() && f.value !== String(amt)) f.value = amt; // 主程式會把輸入框的舊內容放回去，這裡改成現在的數字
    // 雙拍時可以加的畫排在最前面：手牌先滑回開頭，才看得到
    var hs = document.getElementById("mdx-hs"), od = myAct(P) === "dbl" ? "d" + P.dbl.first.id : "";
    if (hs && od !== order) hs.scrollTo(0, 0);
    order = od;
    lazy(); fly(P);
  }

  V.modernart = {
    cls: "mdx-on",
    // 最後一回合的結算和「遊戲結束」是同一次更新：先停在第 4 回合結算，等共用的終局提示播完，再換到最後排名
    settlement: function (v) {
      var P = v.party, pl = {};
      P.order.forEach(function (p) { pl[p] = Object.assign({}, P.players[p], { money: p === v.me ? P.players[p].money : null }); });
      return Object.assign({}, v, { status: "playing", timerEndsAt: null, party: Object.assign({}, P, { step: "score", final: null, players: pl }) });
    },
    full: function (P) { return !!P && P.kind === "modernart"; },
    intro: function () { U = window.MK_UI; return intro(); },
    view: function (P) {
      U = window.MK_UI; watch(P);
      return (S().status === "ended" || P.step === "over" ? endView(P) : P.step === "score" ? scoreView(P) : playView(P)) + (sheet || zoom ? sheetHtml(P) : guide(P));
    },
    after: after,
    reset: reset,
    click: function (a, v) {
      U = window.MK_UI; var P = S().party;
      if (a === "introOk") { gdSeen[S().gid || ""] = 1; gdOpen = false; return U.render(); }
      if (a === "introOpen") { gdOpen = true; sheet = ""; U.render(); return focus("mdxg-ok"); }
      if (a === "zoom") { zoom = v || ""; U.render(); return zoom && focus("mdxz-x"); }
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("mdxdt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P || (sent && sent === key)) return;
      var k = myAct(P), c = selCard(P), r = k && range(P, k), ok = r && amt >= r[0] && amt <= r[1];
      if (a === "pick" && (k === "play" || k === "dbl")) { var x = P.hand.filter(function (h) { return h.id === v; })[0]; if (x && (k === "play" || canAdd(P, x))) { sel = sel === v ? null : v; U.render(); if (sel && phone()) { var st = document.querySelector(".mdx-sg.st"); if (st && st.getBoundingClientRect().top < 0) window.scrollTo(0, 0); } } return; }
      if (a === "unsel") { sel = null; return U.render(); }
      if (a === "play" && k === "play" && c) return send("play", { id: c.id });
      if (a === "add" && k === "dbl" && c && canAdd(P, c)) return send("add", { id: c.id });
      if (a === "noadd" && k === "dbl") return send("noadd");
      if (a === "amt" && r) { amt = Math.max(r[0], Math.min(r[1], amt + Number(v))); return U.render(); }
      if (a === "bid" && (k === "open" || k === "once") && ok) return send("bid", { amt: amt });
      if (a === "sealed" && k === "sealed" && ok) return send("bid", { amt: amt });
      if (a === "price" && k === "price" && ok) return send("price", { amt: amt });
      if (a === "buy" && k === "fixed" && P.money >= P.auc.price) return send("buy");
      if (a === "pass" && /^(open|once|fixed)$/.test(k)) return send("pass");
    },
  };

  // 自己輸入金額：打字時按鈕上的數字跟著變；離開輸入框時收回到可以出的範圍
  document.addEventListener("input", function (e) { if (e.target.id !== "mdxAmt" || !U) return; var t = e.target.value.replace(/\D/g, "").slice(0, 4); if (e.target.value !== t) e.target.value = t; amt = Number(t) || 0; U.render(); });
  document.addEventListener("focusin", function (e) { if (e.target.id === "mdxAmt") e.target.select(); });
  document.addEventListener("focusout", function (e) { if (e.target.id !== "mdxAmt" || !U) return;
    // 數字超出範圍時晚一點才收回來：不然手指按在「不能按」的按鈕上時，按鈕剛好變成能按，會出到沒打算出的價
    var P = S() && S().party, k = P && P.kind === "modernart" && myAct(P), r = k && range(P, k), ok = r && amt >= r[0] && amt <= r[1];
    setTimeout(function () { if (document.getElementById("mdxAmt")) U.render(); }, ok ? 0 : 350);
  });
  document.addEventListener("keydown", function (e) { // Esc 關閉浮層，Tab 留在浮層裡，Enter 結束輸入
    if (!document.querySelector(".mdx-app")) return;
    if (e.key === "Enter" && e.target.id === "mdxAmt") { e.preventDefault(); return e.target.blur(); }
    var d = document.querySelector(".mdx-ly [role=dialog]");
    if (e.key === "Escape" && (sheet || zoom)) { e.preventDefault(); return V.modernart.click(zoom ? "zoom" : "sheet", ""); }
    if (e.key !== "Tab" || !d) return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && U.inRoom() && document.querySelector(".mdx-app") && !typing()) U.render(); }, 80); });
})();
