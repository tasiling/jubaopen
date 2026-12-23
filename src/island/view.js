// 禁制之島：整頁畫面（青銅王庭：深綠大理石、回紋金框、米色石板）。主程式 app.js 透過 MK_VIEWS.island 呼叫
// 從開場、行動、抽寶物卡、水位上升、淹水、棄牌、游泳，到成功逃離或探險失敗，都是這裡的整頁畫面
// 規則、倒數、權限都以房主的遊戲引擎為準（src/island.js），這裡只負責顯示和送出 move、shore、give、capture、nav、end、discard、swim、heli、sand
// 保密：寶物牌堆和淹水牌堆只有張數（deckN、floodN），順序沒有下發；所有角色的手牌本來就是公開的。這裡不推測也不寫出牌堆裡還有什麼
// 圖片由 tools/island_art.py 切；t-地塊 小圖、l-地塊 大圖、r-／u- 探險家頭像和半身像、p- 棋子、k- 牌、f0～f7／h0～h7 玩家頭像和半身像
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var TR = ["earth", "wind", "fire", "ocean"], ST = { dry: "正常", flood: "淹水", sunk: "沉沒" };
  function S() { return U.S(); }
  function me() { return S().me; }
  function esc(x) { return U.esc(x); }
  function A(n) { return "island/img/" + n + ".webp?v=@@ISLAND_V@@"; }
  function img(n, cls) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">'; }
  function phone() { return !(innerWidth >= 1100 && innerHeight >= 600); } // 和 island.css 的 .ph／.dk 一致
  // 名字很長時縮短（中文 6 個字、英文 12 個字以內照原樣）
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), W = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + W(c); }, 0) <= 13) return a.join(""); for (var i = 0; w + W(a[i]) <= 10; i++) { w += W(a[i]); o += a[i]; } return o + "…"; }
  function owner(X) { return X.owner === me() ? "你" : esc(cut(X.ownerName)); }
  function rn(P, X) { return esc(P.roleInfo[X.r].n); }
  function mineR(X) { return X.owner === me(); }
  function count(o) { return TR.filter(function (t) { return o[t]; }).length; }

  // ── 畫面狀態，只留在自己的裝置上 ──
  // m：選了哪個行動。mode 是 move、shore、give、nav、heli、sand；sel 選到的地（補強）或角色（直升機）；role、card 是要帶的隊友、要用的牌
  var m = fresh(), sheet = "", back = "", key = "", skey = "", sent = "", sentN = 0, gid = "", open = {}, fold = false, top0 = false, tkey = "", prev = null, play = null, playT = 0;
  function fresh() { return { mode: null, sel: [], role: null, card: null }; }
  function reset() { m = fresh(); sheet = ""; key = skey = sent = tkey = ""; prev = null; open = {}; stop(); }

  // ── 小零件 ──
  function ident(a, v) { return "isx-" + (a + (v != null ? "-" + v : "")).replace(/[^\w-]/g, "_"); }
  function btn(a, label, v, cls, dis, ic) { return '<button type="button" class="isx-b ' + (cls || "") + '" id="' + ident(a, v) + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + (ic || "") + "<span>" + label + "</span></button>"; }
  function raw(a, label, cls, id, dis) { return '<button type="button" class="isx-b ' + (cls || "") + '" id="' + id + '" data-a="' + a + '"' + (dis ? " disabled" : "") + "><span>" + label + "</span></button>"; }
  // 行動圖示：單色線條，自己畫的
  var IC = {
    move: '<circle cx="15" cy="4.2" r="2.4" fill="currentColor" stroke="none"/><path d="M13.6 8.2 10 14l4 2.6-1.4 5.2M13.6 8.2l3 3.4 3.6.4M13.6 8.2 9 9.2 6.8 12.6M10 14l-2.4 3.6-4 .2"/>',
    shore: '<path d="M4 20.5 13.6 10.9"/><path d="M10.8 5.4 14.2 2l7.6 7.6-3.4 3.4-2.2-1-2 .6-2.6-2.6.6-2z" fill="currentColor"/>',
    give: '<path d="m3 8.2 5.4-2.4 4.4 10.4-5.4 2.4zM10.4 4.4h6v11.8" fill="none"/><path d="m18.4 6.6 3.2 1.2-4.2 11-5.4-2" />',
    capture: '<path d="M3 10.5h18V20H3zM3 10.5C3 6.800 5 5 8 5h8c3 0 5 1.800 5 5.500"/><path d="M10 9.500h4v4.500h-4z" fill="currentColor"/>',
    nav: '<path d="m12 1.800 2.300 7.900 7.900 2.300-7.900 2.300L12 22.200l-2.300-7.900L1.800 12l7.900-2.300z" fill="currentColor"/>',
    end: '<path d="m3.500 12.800 5.600 5.800L20.500 5.400" stroke-width="3.400"/>',
  };
  function ic(k) { return '<svg class="isx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + "</svg>"; }
  // 玩家的臉：和其他遊戲一樣用玩家自己在主介面選的頭像（MK_AV），同一間房不重複、每個人的畫面都一樣
  // 沒有頭像資料的人：八位人物用「這一局的代號」打散，照玩家順序分配，避開已經有人用的
  function faces() {
    var g = "is" + (S().gid || ""), h = 7, i, L = [0, 1, 2, 3, 4, 5, 6, 7];
    for (i = 0; i < g.length; i++) h = (h * 33 + g.charCodeAt(i)) % 1000003;
    for (i = 7; i > 0; i--) { h = (h * 1103 + 12345) % 1000003; var j = h % (i + 1), t = L[i]; L[i] = L[j]; L[j] = t; }
    return MK_AV.cast(S().players.map(function (p) { return p.id; }), ["0", "1", "2", "3", "4", "5", "6", "7"], function (p, k) { return L[k % 8]; }, { is: 0 });
  }
  function face(p) { var f = faces()[p] || "0"; return '<i class="isx-f" data-face="' + f + '" aria-hidden="true">' + (f.charAt(0) === "@" ? '<img src="' + MK_AV.url(f.slice(1)) + '" alt="" draggable="false">' : img("f" + f)) + "</i>"; }
  function role(P, X, cls) { return '<i class="isx-r ' + (cls || "") + '" style="--pc:' + P.roleInfo[X.r].c + '" aria-hidden="true">' + img("r-" + X.r) + "</i>"; }
  // 這位探險家是哪位玩家在操作
  function chip(X) { var p = S().players.filter(function (q) { return q.id === X.owner; })[0]; return '<span class="isx-ow' + (mineR(X) ? " me" : "") + '">' + face(X.owner) + "<b>" + owner(X) + "</b>" + (p && p.connected === false ? "<small>離線</small>" : "") + "</span>"; }

  // ── 倒數 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function clock() {
    var s = S(), end = s.timerEndsAt;
    if (!end || s.status !== "playing") return "";
    var n = secs(end);
    return '<span class="isx-ck' + (n <= 15 ? " low" : "") + '" role="timer" aria-label="剩餘秒數"><b data-isx-sec="' + end + '">' + n + "</b><small>秒</small></span>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".isx [data-isx-sec]").forEach(function (el) { var n = secs(+el.getAttribute("data-isx-sec")); if (el.textContent !== String(n)) { el.textContent = n; var c = el.closest(".isx-ck"); if (c) c.classList.toggle("low", n <= 15); } });
  }, 250);

  // ── 現在輪到誰、要做什麼 ──
  function turnR(P) { return P.roles[P.turn]; }
  function needR(P) { return (P.step === "discard" || P.step === "swim") && P.need != null ? P.roles[P.need] : null; }
  function focusR(P) { return play && play.d ? P.roles[play.d.role] : needR(P) || turnR(P); }
  function myAct(P) { return P.step === "act" && mineR(turnR(P)) && !play; }
  function myNeed(P) { var R = needR(P); return !!R && mineR(R) && !play; }
  function landIdx(P) { for (var i = 0; i < P.tiles.length; i++) if (P.tiles[i].k === "landing") return i; return -1; }
  function allIn(P) { var l = landIdx(P); return count(P.captured) === 4 && P.roles.every(function (X) { return X.pos === l; }); }
  function specials(P) { // 我的直升機和沙包：任何時候都能用
    var L = []; if (P.step !== "act" && P.step !== "discard" && P.step !== "swim") return L;
    P.roles.forEach(function (X) { if (mineR(X)) X.hand.forEach(function (c) { if (c.k === "heli" || c.k === "sand") L.push({ X: X, c: c }); }); });
    return L;
  }
  function capWhy(P, R) { // 現在不能取得寶物的原因；可以時是空的
    var t = P.tiles[R.pos].t;
    if (!t) return "須站在寶物的神殿上才能取得寶物";
    if (P.captured[t]) return "這件寶物已取得";
    return R.hand.filter(function (c) { return c.k === t; }).length < 4 ? "須持有 4 張「" + P.trName[t] + "」卡" : "";
  }
  function matesOf(P, R) { return P.roles.filter(function (X) { return X.i !== R.i && (R.r === "messenger" || X.pos === R.pos); }); }
  function handCard(P, id) { var f = null; P.roles.forEach(function (X) { X.hand.forEach(function (c) { if (c.id === id) f = { X: X, c: c }; }); }); return f; }
  // 亮起來、可以點的地
  function hots(P) {
    var L = [], R = turnR(P);
    if (play) return L;
    if (m.mode === "sand") P.tiles.forEach(function (t, j) { if (t.st === "flood") L.push(j); });
    else if (m.mode === "heli") { if (m.sel.length) P.tiles.forEach(function (t, j) { if (t.st !== "sunk" && j !== P.roles[m.sel[0]].pos) L.push(j); }); }
    else if (P.step === "swim" && myNeed(P)) L = P.swimOpts || [];
    else if (myAct(P)) L = m.mode === "move" ? P.moves || [] : m.mode === "shore" ? P.shores || [] : m.mode === "nav" && m.role != null ? (P.navMoves || {})[m.role] || [] : [];
    var o = {}; L.forEach(function (j) { o[j] = 1; }); return o;
  }

  // ── 最上面那句話 ──
  function say(P) {
    var R = turnR(P), o = { st: "wait", title: "", sub: "" }, N = needR(P);
    if (play && play.steps[play.i].k === "gain") { o.st = "play"; o.title = rn(P, P.roles[play.steps[play.i].r]) + " 取得了「" + P.trName[play.steps[play.i].t2] + "」！"; o.sub = "已取得 " + count(P.captured) + "／4 件寶物"; return o; }
    if (play) { var q = play.steps[play.i]; o.st = "play"; o.title = q.k === "draw" ? rn(P, P.roles[play.d.role]) + "抽取寶物卡" : q.k === "rise" ? "水位上升" : "翻開淹水卡"; o.sub = q.k === "draw" ? "第 " + Math.max(1, q.n) + "／" + play.d.cards.length + " 張" : q.k === "rise" ? "淹水卡重新洗回，本次須翻開 " + (P.waters[q.to] >= 99 ? "—" : P.waters[q.to]) + " 張" : "第 " + (q.n + 1) + "／" + play.w.list.length + " 張"; return o; }
    if (P.step === "settling" || P.step === "over") { o.title = esc(P.last ? P.last.text : "探險結束"); return o; }
    if (m.mode === "heli") { o.st = "go"; o.title = "直升機"; o.sub = "選擇要載送的角色（同一塊地上），再點選要降落的地"; return o; }
    if (m.mode === "sand") { o.st = "go"; o.title = "沙包"; o.sub = "點選一塊淹水的地，使用沙包補強"; return o; }
    if (N && P.step === "discard") {
      if (!myNeed(P)) { o.title = "等待 " + rn(P, N) + " 棄牌中…"; return o; }
      o.st = "go"; o.title = "手牌超過 5 張：棄置 1 張（或使用特殊卡）"; return o;
    }
    if (N) {
      if (!myNeed(P)) { o.title = "等待 " + rn(P, N) + " 游泳中…"; return o; }
      o.st = "go"; o.title = "腳下的地已沉沒，請點選一塊地游過去"; o.sub = rn(P, N) + "原本在「" + esc(P.tiles[N.pos].n) + "」"; return o;
    }
    if (!mineR(R)) { o.title = "輪到 " + esc(cut(R.ownerName)) + " 的" + rn(P, R); o.mk = 1; o.sub = "還有 " + P.left + " 個行動"; return o; }
    o.st = "go"; o.mk = 1; o.title = "輪到你的" + rn(P, R) + "：還有 " + P.left + " 個行動";
    if (m.mode === "move") o.sub = R.r === "pilot" && !R.flew ? "飛行員本回合還能飛行一次：可前往任何亮起的地" : "點選亮起的地";
    else if (m.mode === "shore") o.sub = R.r === "engineer" ? "點選亮起的地，可選 2 塊" : "點選亮起的地";
    else if (m.mode === "nav") o.sub = "先選擇要帶的隊友，再點選亮起的地";
    else if (m.mode === "give") o.sub = matesOf(P, R).length ? "選擇 1 張寶物卡，再選擇要交給的隊友" : "須與隊友站在同一塊地上才能交牌";
    else if (allIn(P)) o.sub = "全員都在愚人降落場，使用直升機即可離開";
    else if (!capWhy(P, R)) o.sub = "可以取得「" + P.trName[P.tiles[R.pos].t] + "」";
    else { o.sub = "點選下方的行動"; o.df = 1; }
    return o;
  }

  // ── 標題列、狀態、提示 ──
  function header(P, ph) {
    return '<header class="isx-hd"><span class="isx-rd">第 ' + P.round + " 輪</span><h1>禁制之島</h1>" +
      '<nav><button type="button" id="isx-rules" data-a="x.sheet" data-v="rules">規則</button><button type="button" id="isx-log" data-a="x.sheet" data-v="log">紀錄</button><button type="button" id="isx-menu" data-a="x.sheet" data-v="menu">選單</button></nav></header>';
  }
  function marks(P) { var h = ""; for (var i = 1; i <= 3; i++) h += '<i class="' + (i <= P.left ? "on" : "") + '">' + img("gem") + "</i>"; return '<span class="isx-mk" aria-hidden="true">' + h + "</span>"; }
  function now(P, o) {
    var b = busy();
    return '<section class="isx-now st-' + o.st + (b ? " busy" : "") + (o.df ? " isx-df" : "") + '" role="status" aria-live="polite"><div class="isx-tx"><h2>' + o.title + "</h2>" + (o.sub || o.mk ? "<p>" + (o.mk ? marks(P) : "") + "<span>" + (b ? "送出中…" : o.sub) + "</span></p>" : "") + "</div>" + (play ? "" : clock()) + "</section>";
  }
  function water(P) { return play ? play.water : P.water; }
  function rate(P) { var n = P.waters[water(P)]; return n >= 99 ? "—" : n; }
  function bar(P) { var w = water(P), h = ""; for (var i = 1; i <= 10; i++) h += '<i class="' + (i <= w ? "on" : "") + (i === 10 ? " sk" : "") + (P.waters[i] !== P.waters[i - 1] ? " g" : "") + '">' + (i === 10 ? skull() : "") + "</i>"; return '<span class="isx-bar" role="img" aria-label="水位 ' + w + '，第 10 格是骷髏">' + h + "</span>"; }
  function skull() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.500 2 2.600 5.800 2.600 10.700c0 3 1.500 5.200 3.600 6.500v3.300c0 .8.600 1.400 1.400 1.400h8.800c.8 0 1.400-.6 1.400-1.400v-3.300c2.100-1.300 3.600-3.500 3.600-6.500C21.400 5.800 17.500 2 12 2Zm-3.700 12.200a2.300 2.300 0 1 1 0-4.600 2.300 2.300 0 0 1 0 4.600Zm3.700 3-1.100-2.300h2.200L12 17.200Zm3.700-3a2.300 2.300 0 1 1 0-4.600 2.300 2.300 0 0 1 0 4.600Z"/></svg>'; }
  function treasures(P) { return '<span class="isx-trs">' + TR.map(function (t) { var g = P.captured[t]; return '<span class="' + (g ? "got" : "") + '">' + img("i-" + t) + '<i class="isx-tk" role="img" aria-label="' + P.trName[t] + (g ? "，已取得" : "，未取得") + '"></i><small>' + P.trName[t] + "</small></span>"; }).join("") + "</span>"; }
  function decks(P) { return '<span class="isx-dks"><span class="dt" aria-label="寶物牌堆 ' + P.deckN + ' 張">' + img("back-t") + "<b>" + P.deckN + '</b><small>寶物牌堆</small></span><span class="df" aria-label="淹水牌堆 ' + P.floodN + ' 張">' + img("back-f") + "<b>" + P.floodN + "</b><small>淹水牌堆</small></span></span>"; }
  function gauge(P) { // 電腦版的水位計：格子的位置照原圖量，沒到的格子蓋暗
    var w = water(P), Y = [84.4, 78.1, 71.6, 65, 58.2, 51.5, 44.8, 38.2, 31.6, 25.2], h = "";
    for (var i = 1; i <= 10; i++) h += '<i class="' + (i <= w ? "on" : "") + (i === w ? " cur" : "") + '" style="top:' + (Y[i - 1] - 2.75) + '%"></i>';
    return '<span class="isx-ga" role="img" aria-label="水位 ' + w + '，第 10 格是骷髏">' + img("gauge") + h + "</span>";
  }
  function status(P, ph) {
    if (ph) return '<button type="button" class="isx-top" id="isx-top" data-a="x.sheet" data-v="info" aria-label="水位、寶物和牌堆"><span class="isx-w"><b>水位 ' + water(P) + "</b>" + bar(P) + "<small>每次淹 " + rate(P) + ' 塊</small></span><span class="isx-t2">' + treasures(P) + decks(P) + "</span></button>";
    return '<section class="isx-pn isx-wp">' + gauge(P) + '<div><h3>水位 ' + water(P) + "</h3><p>每次淹 <b>" + rate(P) + "</b> 塊</p>" + '<button type="button" class="isx-lk" id="isx-top" data-a="x.sheet" data-v="info">查看水位表</button></div></section><section class="isx-pn isx-tp">' + treasures(P) + '</section><section class="isx-pn isx-dp">' + decks(P) + "</section>";
  }

  // ── 島 ──
  function shown(P) { // 播放淹水時，還沒翻到的地先用翻開前的樣子
    var T = P.tiles.map(function (t) { return t.st; }), fx = {};
    if (play && play.w) { var q = play.steps[play.i], n = q.k === "flood" ? q.n : -1, seen = {}; for (var i = play.w.list.length - 1; i >= 0; i--) { var e = play.w.list[i]; if (i > n) T[e[0]] = e[1] === "flood" ? "dry" : "flood"; else { if (!seen[e[0]] && i < n && n >= 0) T[e[0]] = e[1]; if (i === n) { fx[e[0]] = e[1]; T[e[0]] = e[1]; } seen[e[0]] = 1; } } }
    return { st: T, fx: fx };
  }
  function pawns(P, j) {
    var L = P.roles.filter(function (X) { return (play && play.pos ? play.pos[X.i] : X.pos) === j; }), f = focusR(P); if (!L.length) return "";
    return '<span class="isx-pw n' + L.length + '">' + L.map(function (X) { return '<i class="' + (X.i === f.i ? "cur" : "") + (m.mode === "heli" && m.sel.indexOf(X.i) >= 0 ? " sel" : "") + '" data-r="' + X.r + '">' + img("p-" + X.r) + "</i>"; }).join("") + "</span>";
  }
  function isle(P, look) { // look：結束後只看島，地塊不能點
    var H = hots(P), D = shown(P), rec = {}; if (!play) P.flooded.forEach(function (j) { rec[j] = P.tiles[j].st; });
    return '<section class="isx-is" aria-label="島"><div class="isx-gr">' + P.tiles.map(function (t, j) {
      var st = D.st[j], fx = D.fx[j], who = P.roles.filter(function (X) { return X.pos === j; }), show = st !== "sunk" || fx;
      var cls = "isx-t st-" + st + (H[j] ? " hot" : "") + (m.mode === "shore" && m.sel.indexOf(j) >= 0 ? " pick" : "") + (rec[j] && rec[j] === st && st !== "dry" ? " just" : "") + (fx ? " fx" : "") + (t.t ? " tr" : "") + (t.k === "landing" ? " land" : "");
      var lab = t.n + "，" + ST[st] + (t.t ? "，供奉" + P.trName[t.t] : "") + (who.length ? "，" + who.map(function (X) { return P.roleInfo[X.r].n; }).join("、") + "在這裡" : "") + (H[j] ? "，可以選擇" : "");
      return (look ? '<div role="img" class="' + cls : '<button type="button" class="' + cls + '" id="isx-t' + j + '" data-a="x.tile" data-v="' + j) + '" data-k="' + t.k + '" style="grid-column:' + (t.x + 1) + ";grid-row:" + (t.y + 1) + '" aria-label="' + esc(lab) + '">' +
        (show ? '<span class="isx-ti">' + img("t-" + t.k) + '<i class="isx-wa"></i><b class="' + (Array.from(t.n).length > 4 ? "l5" : "") + '">' + esc(t.n) + "</b></span>" + (t.t ? '<span class="isx-tb' + (P.captured[t.t] ? " got" : "") + '">' + img("i-" + t.t) + "</span>" : "") : "") +
        (cls.indexOf(" just") > 0 ? '<i class="isx-ju"></i>' : "") + pawns(P, j) + (fx ? '<em class="isx-co ' + fx + '">' + ST[fx] + "</em>" : "") + (look ? "</div>" : "</button>");
    }).join("") + "</div>" + (look ? "" : stage(P)) + "</section>";
  }
  // 播放抽卡、水位上升、淹水時疊在島上的卡
  function stage(P) {
    if (!play) return "";
    var q = play.steps[play.i], h = "";
    if (q.k === "gain") { // 取得寶物：寶物放大，下面是交出去的 4 張卡
      for (var n = 0, C = ""; n < 4; n++) C += "<i>" + img("k-" + q.t2) + "</i>";
      h = '<div class="isx-gn"><h3><small>取得寶物</small>' + P.trName[q.t2] + '</h3><span class="isx-gt">' + img("i-" + q.t2) + '</span><span class="isx-gc" aria-hidden="true">' + C + "</span></div>";
    } else if (q.k === "draw") h = '<div class="isx-dr">' + play.d.cards.map(function (c, i) { var up = i < q.n; return '<span class="isx-bc' + (up ? " isx-up" : "") + (i === q.n - 1 ? " isx-nw" : "") + '">' + img(up ? "k-" + c.k : "back-t") + "<b>" + (up ? esc(P.cardName[c.k]) : "&nbsp;") + "</b></span>"; }).join("") + "</div>";
    else if (q.k === "rise") h = '<div class="isx-ri">' + img("k-rise") + "<div><h3>水位上升</h3><p><b>" + (q.to - 1) + '</b><i aria-hidden="true"></i><b class="to">' + q.to + "</b></p></div></div>";
    else { var e = play.w.list[q.n], t = P.tiles[e[0]]; h = '<div class="isx-fc" data-n="' + q.n + '"><span>' + img("t-" + t.k) + "</span><b>" + esc(t.n) + '</b><em class="' + e[1] + '">' + ST[e[1]] + "</em></div>"; }
    return '<div class="isx-fx k-' + q.k + '">' + h + "</div>";
  }

  // ── 牌 ──
  function card(P, X, c, o) { // o.a：這張牌點了要做什麼；沒有就只是顯示
    var on = m.card === c.id, sp = o.a === "special", b = '<span class="isx-ca">' + img("k-" + c.k) + (sp ? "<u>使用</u>" : "") + "</span><b>" + esc(P.cardName[c.k]) + "</b>";
    return o.a ? '<button type="button" class="isx-c k-' + c.k + (on ? " on" : "") + (sp ? " sp" : " can") + '" id="' + ident("c", c.id) + '" data-a="x.' + o.a + '" data-v="' + X.i + ":" + c.id + ":" + c.k + '" aria-pressed="' + on + '">' + b + "</button>" : '<span class="isx-c k-' + c.k + (o.dim ? " dim" : "") + '">' + b + "</span>";
  }
  function hidden(c) { if (!play || !play.d) return false; for (var i = 0; i < play.d.cards.length; i++) if (play.d.cards[i].id === c.id) return i >= play.n; return false; }
  function hand(P, X) {
    var L = X.hand.filter(function (c) { return !hidden(c); }), disc = P.step === "discard" && P.need === X.i && myNeed(P), give = m.mode === "give" && X.i === P.turn && myAct(P), use = !play && mineR(X) && (P.step === "act" || P.step === "discard" || P.step === "swim");
    var h = L.map(function (c) { var s = c.k === "heli" || c.k === "sand"; return card(P, X, c, disc ? { a: "pick" } : give ? (P.trName[c.k] ? { a: "pick" } : { dim: true }) : s && use ? { a: "special" } : {}); }).join("");
    for (var i = L.length; i < 5; i++) h += '<span class="isx-c em" aria-hidden="true"></span>';
    return '<div class="isx-h' + (L.length > 5 ? " six" : "") + '" aria-label="手牌 ' + L.length + ' 張">' + h + "</div>";
  }

  // ── 探險家 ──
  function loc(P, X) { var t = P.tiles[X.pos]; return '<span class="isx-lo st-' + t.st + '">' + (t.st === "sunk" ? "" : img("t-" + t.k)) + "<b>" + esc(t.n) + "</b></span>"; }
  function flew(P, X) { return X.r === "pilot" && P.turn === X.i && P.step === "act" ? '<em class="' + (X.flew ? "" : "ok") + '">' + (X.flew ? "本回合已飛行" : "本回合還能飛行一次") + "</em>" : ""; }
  function ex(P, X, o) {
    var f = focusR(P).i === X.i, h = '<div class="isx-eh">' + role(P, X) + '<div class="isx-en"><p class="isx-e1"><strong>' + rn(P, X) + "</strong>" + loc(P, X) + chip(X) + '</p><p class="isx-ab">' + esc(P.roleInfo[X.r].d) + flew(P, X) + "</p></div></div>";
    return '<section class="isx-ex' + (f ? " turn" : "") + (mineR(X) ? " mine" : "") + (o.big ? " big" : "") + '" style="--pc:' + P.roleInfo[X.r].c + '" data-r="' + X.r + '">' + h + hand(P, X) + "</section>";
  }
  function row(P, X) { // 手機：其他探險家平常一人一條，點一下展開
    var op = !!open[X.i];
    return '<div class="isx-ro' + (op ? " op" : "") + (mineR(X) ? " mine" : "") + '" style="--pc:' + P.roleInfo[X.r].c + '" data-r="' + X.r + '"><button type="button" class="isx-rh" id="' + ident("ro", X.i) + '" data-a="x.open" data-v="' + X.i + '" aria-expanded="' + op + '">' + role(P, X) + '<span class="isx-en"><span class="isx-e1"><strong>' + rn(P, X) + "</strong>" + loc(P, X) + chip(X) + '</span><span class="isx-mi">' + (X.hand.length ? X.hand.map(function (c) { return hidden(c) ? "" : img("k-" + c.k); }).join("") : "<small>沒有牌</small>") + '</span></span><i class="isx-ar" aria-hidden="true"></i></button>' + (op ? '<p class="isx-ab">' + esc(P.roleInfo[X.r].d) + "</p>" + hand(P, X) : "") + "</div>";
  }
  function others(P) {
    var f = focusR(P).i, L = P.roles.slice(f + 1).concat(P.roles.slice(0, f)); // 照接下來行動的順序
    return '<section class="isx-ot"><div class="isx-sh"><h3>其他探險家</h3><button type="button" id="isx-fold" data-a="x.fold" aria-expanded="' + !fold + '">' + (fold ? "展開" : "收合") + "</button></div>" + (fold ? "" : L.map(function (X) { return row(P, X); }).join("")) + "</section>";
  }
  function spBtn(P, s) { return btn("special", esc(P.cardName[s.c.k]) + "<small>" + rn(P, s.X) + "</small>", s.X.i + ":" + s.c.id + ":" + s.c.k, "isx-sb", 0, img("k-" + s.c.k, "isx-bi")); }
  function strip(P) { // 我的其他探險家手上的直升機和沙包
    var f = focusR(P).i, L = play || m.mode ? [] : specials(P).filter(function (s) { return s.X.i !== f; });
    if (!L.length || !(myAct(P) || (P.step === "discard" && myNeed(P)))) return ""; // 其他時候在最下面的按鈕列
    return '<section class="isx-sp"><div class="isx-sh"><h3>特殊卡</h3><small>隨時可以使用，不算行動</small></div><div class="isx-sg">' + L.map(function (s) { return spBtn(P, s); }).join("") + "</div></section>";
  }
  function recent(P) {
    var L = P.flooded.filter(function (j, i, a) { return a.indexOf(j) === i; }), last = P.last && !/^淹水：/.test(P.last.text) ? P.last.text : "";
    if (play || (!L.length && !last)) return "";
    return '<section class="isx-pn isx-rc">' + (L.length ? '<h3>最近淹水的地</h3><p class="isx-ch">' + L.map(function (j) { var t = P.tiles[j]; return '<span class="st-' + t.st + '">' + esc(t.n) + "<small>" + (t.st === "dry" ? "已補強" : ST[t.st]) + "</small></span>"; }).join("") + "</p>" : "") + (last ? '<p class="isx-la"><b>最新動態</b>' + esc(last) + "</p>" : "") + "</section>";
  }

  // ── 按鈕列 ──
  function off(k, label, why, i) { return '<button type="button" class="isx-b no" id="isx-mode-' + k + '" data-a="x.why" data-v="' + esc(why) + '" aria-disabled="true">' + ic(i || k) + "<span>" + label + "</span></button>"; } // 現在不能用：變灰，點了寫原因
  function dock(P) {
    var R = turnR(P), h = "", n = 0, cancel = btn("cancel", "取消", null, "isx-sb");
    if (play) return { c: "k1", h: btn("skip", "跳過", null, "isx-sb") };
    if (P.step === "settling" || P.step === "over") return { c: "", h: "" };
    var win = allIn(P) ? specials(P).filter(function (s) { return s.c.k === "heli"; })[0] : null, W = win && !m.mode ? btn("win", "全員搭直升機離開", win.X.i + ":" + win.c.id, "big") : "";
    if (m.mode === "heli") return { c: "k3", h: P.roles.map(function (X) { var on = m.sel.indexOf(X.i) >= 0, no = m.sel.length && P.roles[m.sel[0]].pos !== X.pos; return btn("heliWho", rn(P, X), X.i, "isx-wh" + (on ? " on" : ""), no, role(P, X)); }).join("") + cancel };
    if (m.mode === "sand") return { c: "k1", h: cancel };
    if (P.step === "discard" && myNeed(P)) {
      var x = m.card && handCard(P, m.card), s = x && (x.c.k === "heli" || x.c.k === "sand");
      return { c: "k" + (s ? 2 : 1), h: W + (s ? btn("special", "使用「" + esc(P.cardName[x.c.k]) + "」", x.X.i + ":" + x.c.id + ":" + x.c.k, "isx-sb") : "") + btn("discard", x ? "棄置「" + esc(P.cardName[x.c.k]) + "」" : "棄置", null, "warn", !x) };
    }
    if (!myAct(P)) { var L = specials(P); return { c: "k" + Math.min(3, L.length), h: W + L.map(function (s) { return spBtn(P, s); }).join("") }; }
    if (m.mode === "give") return { c: "k3", h: (m.card ? matesOf(P, R).map(function (X) { return btn("giveTo", "交給" + rn(P, X), X.i, "isx-wh", 0, role(P, X)); }).join("") : "") + cancel };
    if (m.mode === "nav") return { c: "k3", h: P.roles.filter(function (X) { return X.i !== R.i; }).map(function (X) { return btn("navRole", rn(P, X), X.i, "isx-wh" + (m.role === X.i ? " on" : ""), 0, role(P, X)); }).join("") + cancel };
    if (m.mode === "shore" && R.r === "engineer") return { c: "k2", h: cancel + btn("shoreGo", "補強選擇的 " + m.sel.length + " 塊", null, "", !m.sel.length) };
    if (m.mode) return { c: "k1", h: cancel };
    var why = capWhy(P, R), a = function (k, label, ok, w) { n++; return ok ? btn("mode", label, k, "", 0, ic(k)) : off(k, label, w); };
    h = a("move", "移動", (P.moves || []).length, "沒有可以移動的地") + a("shore", "補強" + (R.r === "engineer" ? "<small>可選 2 塊</small>" : ""), (P.shores || []).length, "附近沒有淹水的地") +
      a("give", "交寶物卡", R.hand.some(function (c) { return P.trName[c.k]; }), "沒有寶物卡") + (why ? (n++, off("capture", "取得寶物", why)) : (n++, btn("capture", "取得「" + P.trName[P.tiles[R.pos].t] + "」", null, "hi", 0, ic("capture")))) + (R.r === "navigator" ? a("nav", "帶隊友移動", true) : "") + (n++, btn("end", "結束行動", null, "isx-sb", 0, ic("end")));
    return { c: "acts n" + n, h: W + h };
  }
  function foot(P) { var d = dock(P); return '<footer class="isx-dk ' + d.c + (busy() ? " busy" : "") + (d.h ? "" : " off") + '">' + d.h + "</footer>"; }

  // ── 整頁 ──
  function app(ph, cls) { return '<div class="isx isx-app ' + (ph ? "ph" : "dk") + " " + cls + '">'; }
  function playView(P) {
    var ph = phone(), o = say(P), f = focusR(P), h = app(ph, "s-" + (play ? "play" : P.step) + (o.st === "go" ? " my" : "") + " r" + P.roles.length) + header(P, ph);
    if (ph) return h + now(P, o) + '<main class="isx-main">' + status(P, true) + isle(P) + ex(P, f, { big: true }) + strip(P) + others(P) + recent(P) + "</main>" + foot(P) + "</div>";
    return h + '<main class="isx-main"><div class="isx-cl">' + status(P, false) + recent(P) + '</div><div class="isx-cc">' + now(P, o) + isle(P) + '</div><div class="isx-cr">' + P.roles.map(function (X) { return ex(P, X, {}); }).join("") + "</div></main>" + foot(P) + "</div>";
  }

  // ── 結束：成功逃離或探險失敗 ──
  function endView(P) {
    var s = S(), ph = phone(), F = P.final || {}, win = P.win !== false && !!P.win;
    return app(ph, "isx-end " + (win ? "win" : "lose")) + '<main class="isx-main"><section class="isx-er"><h1>禁制之島</h1>' +
      '<div class="isx-cw n' + P.roles.length + '">' + P.roles.map(function (X) { return '<figure style="--pc:' + P.roleInfo[X.r].c + '">' + img("u-" + X.r) + "<figcaption><strong>" + rn(P, X) + "</strong>" + chip(X) + "</figcaption></figure>"; }).join("") + "</div>" +
      "<h2>" + esc(F.big || (win ? "成功逃離" : "探險失敗")) + '</h2><p class="isx-wy">' + esc(F.small || "") + '</p></section><section class="isx-es"><div class="isx-et">' + TR.map(function (t) { var g = P.captured[t]; return '<span class="' + (g ? "got" : "") + '"><i>' + img("i-" + t) + "</i><b>" + P.trName[t] + "</b><small>" + (g ? "已取得" : "未取得") + "</small></span>"; }).join("") + "</div>" +
      '<dl class="isx-nu"><div><dt>難度</dt><dd>' + esc(P.levelName) + "</dd></div><div><dt>水位</dt><dd>" + P.water + "</dd></div><div><dt>輪數</dt><dd>" + P.round + "</dd></div><div><dt>沉沒的地</dt><dd>" + P.tiles.filter(function (t) { return t.st === "sunk"; }).length + '</dd></div></dl><div class="isx-mo">' + btn("sheet", "查看島嶼", "isle", "isx-sb") + btn("sheet", "對局紀錄", "log", "isx-sb") + "</div></section></main>" +
      '<footer class="isx-dk k2">' + (s.hostId === s.me ? raw("restart", "返回房間", "isx-sb", "isxf-room") + raw("again", "再玩一局", "", "isxf-again") : '<p class="isx-wt">等待房主選擇</p>' + btn("sheet", "選單", "menu", "isx-sb")) + "</footer></div>";
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, rd = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).island || {};
    return app(phone(), "isx-in") + '<main class="isx-main"><section class="isx-big isx-ip"><div class="isx-fan" aria-hidden="true">' + TR.map(function (t) { return "<span>" + img("i-" + t) + "</span>"; }).join("") + "</div><h1>禁制之島</h1><p>" + esc(R.intro || "") + "</p>" + (R.win ? '<p class="isx-tip">' + esc(R.win[0]) + "</p>" : "") +
      '<ul class="isx-re">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<li class="' + (ok ? "ok" : "") + '">' + face(p.id) + "<b>" + esc(cut(p.name)) + "</b><small>" + (ok ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></li>"; }).join("") + "</ul>" +
      raw("introReady", rd ? "等待其他玩家" : "準備", "big", "isxn-go", rd) + (I.wait || !s.timerEndsAt ? '<p class="isx-cd">畫面載入完成後開始</p>' : '<p class="isx-cd"><b data-isx-sec="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，全員準備完成即提前開始</p>") +
      '<div class="isx-ac">' + (host ? raw("abortYes", "返回房間", "isx-sb", "isxn-back") + raw("introGo", "立即開始", "isx-sb", "isxn-now") : raw("leave", "離開房間", "isx-sb", "isxn-leave")) + "</div></section></main></div>";
  }

  // ── 點開才看的面板 ──
  function rulesBody() {
    var R = (window.MK_RULES || {}).island || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; }, P = S().party;
    return "<p>" + esc(R.intro || "") + "</p><h4>遊戲流程</h4><ol>" + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul>" + (R.tips && R.tips.length ? "<h4>補充說明</h4><ul>" + R.tips.map(li).join("") + "</ul>" : "") +
      (P && P.roleInfo ? '<h4>探險家</h4><ul class="isx-rl">' + Object.keys(P.roleInfo).map(function (r) { return '<li><i class="isx-r" style="--pc:' + P.roleInfo[r].c + '">' + img("r-" + r) + "</i><div><b>" + esc(P.roleInfo[r].n) + "</b><p>" + esc(P.roleInfo[r].d) + "</p></div></li>"; }).join("") + "</ul>" : "");
  }
  function waterRows(P) { var h = "", i = 1; while (i <= 10) { var j = i; while (j < 10 && P.waters[j + 1] === P.waters[i]) j++; h += '<li class="' + (P.water >= i && P.water <= j ? "on" : "") + '"><b>水位 ' + i + (j > i ? "～" + j : "") + "</b><span>" + (P.waters[i] >= 99 ? "失敗" : "每次淹 " + P.waters[i] + " 塊") + "</span></li>"; i = j + 1; } return '<ul class="isx-wl">' + h + "</ul>"; }
  function sheetBody(P) {
    var i = sheet.indexOf(":"), k = i < 0 ? sheet : sheet.slice(0, i), a = i < 0 ? "" : sheet.slice(i + 1), s = S(), close = function (t) { return btn("sheet", t || "取消", "", "isx-sb"); };
    if (k === "rules") return ["遊戲規則", rulesBody()];
    if (k === "log") return ["對局紀錄", '<ol class="isx-lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>"];
    if (k === "menu") {
      var gone = s.players.filter(function (p) { return p.left || p.connected === false; }), host = s.hostId === s.me && s.status === "playing";
      return ["選單", '<p class="isx-rm">房號 <b>' + esc(s.code) + "</b></p>" + (gone.length ? "<p>" + gone.map(function (p) { return esc(cut(p.name)) + (p.left ? "（已離開）" : "（離線）"); }).join("、") + "</p>" : "") + '<div class="isx-vl">' + U.vol() + '</div><div class="isx-ac">' + (host ? btn("sheet", "結束本局", "abort", "isx-sb") : "") + btn("sheet", "離開房間", "leave", "isx-sb") + "</div>"];
    }
    if (k === "abort") return ["結束本局？", '<p>所有玩家將返回房間，本局不計分。</p><div class="isx-ac">' + close() + raw("abortYes", "結束", "warn", "isx-abort-yes") + "</div>"];
    if (k === "leave") return ["離開房間？", "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="isx-ac">' + close() + raw("leaveYes", "離開", "warn", "isx-leave-yes") + "</div>"];
    if (k === "isle") return ["島嶼", '<div class="isx-ei">' + isle(P, true) + "</div>"];
    if (k === "info") return ["水位、寶物和牌堆", "<h4>水位 " + P.water + "</h4>" + waterRows(P) + '<h4>寶物</h4><ul class="isx-tl">' + TR.map(function (t) {
      var n = P.roles.reduce(function (q, X) { return q + X.hand.filter(function (c) { return c.k === t; }).length; }, 0);
      return "<li>" + img("i-" + t) + "<div><b>" + P.trName[t] + "</b><small>" + (P.captured[t] ? "已取得" : "未取得，手牌共 " + n + " 張") + "</small><p>" + P.tiles.filter(function (x) { return x.t === t; }).map(function (x) { return '<span class="st-' + x.st + '">' + esc(x.n) + "<small>" + ST[x.st] + "</small></span>"; }).join("") + "</p></div></li>";
    }).join("") + "</ul><h4>牌堆</h4><p>寶物牌堆 " + P.deckN + " 張・淹水牌堆 " + P.floodN + " 張</p>"];
    if (k === "tile" && P.tiles[a]) {
      var j = Number(a), t = P.tiles[j], who = P.roles.filter(function (X) { return X.pos === j; }), b = "", act0 = myAct(P) && !m.mode;
      if (act0 && (P.moves || []).indexOf(j) >= 0) b += btn("goMove", "移動", j, "", 0, ic("move"));
      if (act0 && (P.shores || []).indexOf(j) >= 0) b += btn("goShore", "補強", j, "", 0, ic("shore"));
      return [t.n, '<div class="isx-td"><span class="isx-tg st-' + t.st + '">' + (t.st === "sunk" ? "" : img("l-" + t.k)) + '<i class="isx-wa"></i></span><div><p class="isx-ts st-' + t.st + '">' + ST[t.st] + "</p>" + (t.t ? '<p class="isx-tw">' + img("i-" + t.t) + "<span>供奉「" + P.trName[t.t] + "」" + (P.captured[t.t] ? "<br>已取得" : "") + "</span></p>" : "") + (t.k === "landing" ? "<p>四件寶物都取得後，全員在這裡搭直升機離開。</p>" : "") +
        "</div></div>" + (who.length ? '<ul class="isx-th">' + who.map(function (X) { return "<li>" + role(P, X) + "<b>" + rn(P, X) + "</b>" + chip(X) + "</li>"; }).join("") + "</ul>" : "") + (b ? '<div class="isx-ac">' + b + "</div>" : "")];
    }
    return null;
  }
  function sheetHtml(P) {
    var x = sheet && sheetBody(P); if (!x) return "";
    return '<div class="isx isx-ly ' + (phone() ? "ph" : "dk") + '"><button type="button" class="isx-ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="isx-dlg k-' + sheet.split(":")[0] + '" role="dialog" aria-modal="true" aria-labelledby="isxdt"><div class="isx-dh"><h3 id="isxdt" tabindex="-1">' + esc(x[0]) + '</h3><button type="button" id="isxdx" data-a="x.sheet" data-v="">關閉</button></div><div class="isx-db">' + x[1] + "</div></div></div>";
  }

  // ── 一張一張翻開：比對前後兩份資料，剛取得的寶物、新的抽卡和淹水照順序播放 ──
  function still() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function stop() { clearTimeout(playT); play = null; }
  function begin(a, P, end) {
    var newer = function (x, y) { return x && (!y || x.seq > y.seq) ? x : null; }, d = newer(P.drew, a.drew), w = newer(P.wave, a.wave), L = [], up = P.drew ? P.drew.from : P.water, got = TR.filter(function (t) { return P.captured[t] && !a.captured[t]; })[0];
    if ((!d && !w && !got) || document.hidden) return;
    stop();
    if (got) L.push({ k: "gain", t2: got, r: a.turn, t: 2600 });
    if (d) { L.push({ k: "draw", n: 0, t: 450 }); d.cards.forEach(function (c, i) { L.push({ k: "draw", n: i + 1, t: i === d.cards.length - 1 ? 1000 : 750 }); if (c.k === "rise") L.push({ k: "rise", to: ++up, t: 1700 }); }); }
    if (w) w.list.forEach(function (e, i) { L.push({ k: "flood", n: i, t: 950 }); });
    if (!L.length) return;
    play = { d: d, w: w, steps: L, i: 0, n: 0, water: d ? d.from : P.water, pos: a.roles.map(function (X) { return X.pos; }), fast: end ? .7 : 1 };
    enter();
  }
  function enter() { // 進到這一步：已經翻了幾張、水位到哪裡
    var q = play.steps[play.i]; if (q.k === "draw") play.n = q.n; if (q.k === "rise") play.water = q.to; if (q.k === "flood" && play.d) { play.n = 9; play.water = play.d.to; }
    clearTimeout(playT); playT = setTimeout(next, q.t * play.fast);
  }
  function next() { if (!play) return; if (++play.i >= play.steps.length) stop(); else enter(); if (U && U.inRoom() && document.querySelector(".isx-app")) U.render(); }

  // ── 狀態變化 ──
  function busy() { return !!sent && sent === skey; }
  function watch(P) {
    var s = S(), g = s.gid || "";
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (prev && prev.g === g && prev.P !== P && (prev.st === "playing" || P.step === "settling")) begin(prev.P, P, P.step === "settling" || P.step === "over");
    var k = [g, s.status, P.step, P.turn, P.left, P.need, P.round].join("|"), k2 = k + "|" + (P.last ? P.last.seq : "") + "|" + P.roles.map(function (X) { return X.pos + ":" + X.hand.map(function (c) { return c.id; }).join(); }).join(";");
    if (k2 !== skey) { skey = k2; sent = ""; }
    if (k !== key) { // 換人或換步驟：行動收起來；直升機和沙包隨時可用，牌還在手上就不收
      key = k; var x = m.card && handCard(P, m.card); if (!(m.mode === "heli" || m.mode === "sand") || !x || !mineR(x.X)) m = fresh();
      if (/^(tile|info|isle)/.test(sheet)) sheet = "";
    }
    if (m.card && !handCard(P, m.card)) m = fresh();
    if (m.mode === "heli" && m.sel.length) m.sel = m.sel.filter(function (r) { return P.roles[r].pos === P.roles[m.sel[0]].pos; });
    if (P.step === "over" || P.step === "settling") m = fresh();
    var tk = [k, m.mode, !!play, m.mode === "give" && !!m.card].join("|"); if (tk !== tkey) { tkey = tk; top0 = true; } // 換步驟、選了行動：回到最上面看島
    prev = { g: g, P: P, st: s.status };
  }
  function after() {
    if (!document.querySelector(".isx-app")) return;
    if (!top0) return; top0 = false;
    var M = document.querySelector(".isx-app.ph > .isx-main"), X = document.querySelector(".isx-app .isx-ex.turn"), C = document.querySelector(".isx-app .isx-cr"), P = prev && prev.P, pick = P && (m.mode === "give" || (P.step === "discard" && myNeed(P) && !m.mode));
    if (M) M.scrollTop = pick && X ? Math.max(0, X.offsetTop + X.offsetHeight + 10 - M.offsetTop - M.clientHeight) : 0; // 要選手牌時捲到看得到整排手牌，其他時候回到最上面看島
    if (C && X) { C.scrollTop = 0; var q = X.getBoundingClientRect(), c = C.getBoundingClientRect(); if (q.bottom > c.bottom) C.scrollTop = q.bottom - c.bottom + 4; }
  }
  function act(a, d) {
    if (busy()) return;
    var k0 = skey; sent = skey; sentN = S().notice ? S().notice.seq : 0; U.send(a, d || {}); U.render();
    setTimeout(function () { if (sent === k0 && skey === k0) { sent = ""; U.render(); } }, 4000);
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function done(a, d) { m = fresh(); sheet = ""; act(a, d); }

  V.island = {
    cls: "isx-on",
    // 遊戲結束的那一刻：先停在島上把最後的抽卡、淹水播完，等全站的終局提示過了才換到結果
    settlement: function (v) { return Object.assign({}, v, { status: "playing", turnId: null, timerEndsAt: null, party: Object.assign({}, v.party, { step: "settling", need: null }) }); },
    full: function (P) { return !!P && P.kind === "island"; },
    intro: function () { U = window.MK_UI; return intro(); },
    after: after,
    reset: reset,
    playing: function () { return !!play; }, // flow.js：還在翻淹水卡時先不跳「輪到你了」
    view: function (P) {
      U = window.MK_UI; watch(P);
      return ((S().status === "ended" || P.step === "over") && !play ? endView(P) : playView(P)) + sheetHtml(P);
    },
    click: function (a, v) {
      U = window.MK_UI; var P = S().party, j = Number(v), i;
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); var b = document.querySelector(".isx-dlg .isx-db"); if (b) b.scrollTop = 0; return focus("isxdt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P) return;
      if (a === "skip") { stop(); return U.render(); }
      if (a === "open") { open[v] = !open[v]; return U.render(); }
      if (a === "fold") { fold = !fold; return U.render(); }
      if (a === "why") return U.toast(v);
      if (a === "tile") {
        if (!hots(P)[j] || sheet) { if (sheet) return; back = "isx-t" + j; sheet = "tile:" + j; U.render(); return focus("isxdt"); }
        if (busy()) return;
        if (m.mode === "sand") return done("sand", { role: m.role, card: m.card, tile: j });
        if (m.mode === "heli") return done("heli", { role: m.role, card: m.card, who: m.sel.join(","), tile: j });
        if (P.step === "swim") return done("swim", { tile: j });
        if (m.mode === "move") return done("move", { tile: j });
        if (m.mode === "nav") return done("nav", { role: m.role, tile: j });
        if (P.roles[P.turn].r !== "engineer") return done("shore", { tiles: String(j) });
        i = m.sel.indexOf(j); if (i >= 0) m.sel.splice(i, 1); else if (m.sel.length < 2) m.sel.push(j); return U.render();
      }
      if (busy() || play) return;
      if (a === "mode") { m = fresh(); m.mode = v; return U.render(); }
      if (a === "cancel") { m = fresh(); return U.render(); }
      if (a === "goMove") return done("move", { tile: j });
      if (a === "goShore") return done("shore", { tiles: String(j) });
      if (a === "end" || a === "capture") return done(a);
      if (a === "navRole") { m.role = j; return U.render(); }
      if (a === "pick") { v = v.split(":")[1]; if (m.mode === "heli" || m.mode === "sand") m = fresh(); m.card = m.card === v ? null : v; return U.render(); }
      if (a === "giveTo") return done("give", { role: j, card: m.card });
      if (a === "shoreGo") return done("shore", { tiles: m.sel.join(",") });
      if (a === "discard") return m.card && done("discard", { card: m.card });
      if (a === "special") { var q = v.split(":"); m = { mode: q[2], sel: [], role: Number(q[0]), card: q[1] }; return U.render(); }
      if (a === "heliWho") { i = m.sel.indexOf(j); if (i >= 0) m.sel.splice(i, 1); else m.sel.push(j); return U.render(); }
      if (a === "win") { var w = v.split(":"); return done("heli", { role: Number(w[0]), card: w[1], win: 1 }); }
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉面板或取消選擇，Tab 留在面板裡
    if (!document.querySelector(".isx-app") || !U) return;
    var d = document.querySelector(".isx-dlg");
    if (e.key === "Escape" && (sheet || m.mode)) { e.preventDefault(); return V.island.click(sheet ? "sheet" : "cancel", ""); }
    if (e.key !== "Tab" || !d) return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".isx-app")) U.render(); }, 80); });
})();
