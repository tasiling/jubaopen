// 璀璨寶石：遊戲畫面（珠寶商的暗色絨布與金框風格）。主程式 app.js 透過 MK_VIEWS.splendor 呼叫，整頁都由這裡畫
// 操作：拿寶石在頁面裡直接選；選卡片、牌堆、保留、其他玩家、選單都是浮層（電腦小視窗、手機從下方拉出）
// 版面：desk 電腦（左邊其他玩家、中間貴族和卡片、右邊寶石供應、下面我的資源）、phone 手機和直放平板（由上往下一欄）
// 規則、倒數、買不買得起都以房主的遊戲引擎為準，這裡只負責顯示和送出動作
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {}), loaded = false;
  // 畫面狀態，只留在自己的裝置上：正在拿的寶石、要還的寶石、打開的浮層、提示、等待送出的鎖、公告
  var taking = false, take = [], back = [], sheet = "", from = "", msg = "", key = "", sent = "", sentN = 0, gid = "", prev = null, jobs = [], ann = [], annT = 0;
  var COL = ["w", "u", "g", "r", "k"], ALL = COL.concat("y"), GEM = { w: "鑽石", u: "藍寶石", g: "祖母綠", r: "紅寶石", k: "黑瑪瑙", y: "黃金" }, LV = { 1: "I", 2: "II", 3: "III" }, LVN = { 1: "一", 2: "二", 3: "三" };
  // 已經放進 img/ 的圖（build.py 自動列出來）：沒有的圖先畫一個同樣大小、同樣比例的空位，檔案放進去就會自動換上
  var ART = " @@SPLENDOR_ART@@ ";
  function S() { return U.S(); }
  function esc(x) { return U.esc(x); }
  function has(n) { return ART.indexOf(" " + n + " ") >= 0; }
  function A(n) { return "splendor/img/" + n + ".webp?v=@@SPLENDOR_V@@"; }
  function img(n, cls) { return has(n) ? '<img class="' + cls + '" src="' + A(n) + '" alt="" draggable="false">' : '<i class="sx-slot ' + cls + '" data-art="' + n + '" aria-hidden="true"></i>'; }
  function layout() { return innerWidth >= 1000 && innerHeight >= 600 ? "desk" : "phone"; }
  function bare(t) { return String(t || "").replace(/🤖/g, ""); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || null; }
  function off(P, id) { if (P.players[id].bot) return ""; var p = ply(id); return !p || p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function num(x, cls) { return '<b class="sx-n' + (cls ? " " + cls : "") + '">' + x + "</b>"; }
  function sum(o) { var n = 0; for (var k in o) n += o[k]; return n; }

  // ── 小零件 ──
  var IC = { ok: "M5 12.6l4.6 4.6L19.2 7", menu: "M4 6.5h16M4 12h16M4 17.5h16", clock: "M12 3.2a8.8 8.8 0 1 1 0 17.6 8.8 8.8 0 0 1 0-17.6zM12 7.4V12l3.2 2.2", next: "M9 5l7 7-7 7", close: "M6 6l12 12M18 6L6 18", plus: "M12 5.5v13M5.5 12h13", lock: "M6.5 11h11v8.5h-11zM8.8 11V8.2a3.2 3.2 0 0 1 6.4 0V11", arrow: "M4 12h15M13.5 6.5L19 12l-5.5 5.5" };
  function ic(n) { return '<svg class="sxi" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="' + (n === "ok" || n === "plus" ? 3 : 2) + '" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function gem(c) { return img("gem-" + c, "sx-gm sx-g-" + c); } // 大小寶石用同一張圖
  function chips(o) { return ALL.filter(function (c) { return o[c]; }).map(function (c) { return '<span class="sx-chip">' + gem(c) + num(o[c]) + "</span>"; }).join(""); }
  function tile(c, x, cls) { return '<span class="sx-dt sx-d-' + c + (cls || "") + '"><b>' + x + "</b></span>"; } // 永久折扣：每種顏色的外形也不一樣
  // 頭像跟著人走：同一間房裡，從第一局到再玩一次都是同一張臉；真人先挑，撞到就換下一張，所以同一局不會重複
  var FACES = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return "player-" + i; }).concat([0, 1, 2, 3].map(function (i) { return "merchant-" + i; }));
  function faces(P) {
    var used = {}, out = {}, bot = function (id) { return P.players[id].bot ? 1 : 0; };
    P.order.slice().sort(function (a, b) { return bot(a) - bot(b) || (a < b ? -1 : 1); }).forEach(function (id) {
      var t = (S().code || "") + id, h = 7, i; for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973;
      for (i = h % FACES.length; used[i]; i = (i + 1) % FACES.length); used[i] = 1; out[id] = FACES[i];
    });
    return out;
  }
  function ava(P, id) { return '<span class="sxav' + (S().endGameState?.threats.includes(id) ? " eg-glow" : "") + '">' + img(faces(P)[id], "") + "</span>"; }
  function tick() { return '<span class="sx-tk">' + ic("ok") + "</span>"; }
  function btn(label, attrs, cls) { return '<button type="button" class="sx-bt ' + (cls || "") + '" ' + attrs + "><span>" + label + "</span></button>"; }
  function lnk(id, label, a, v, extra) { return '<button type="button" id="' + id + '" class="sx-row" data-a="' + a + '"' + (v == null ? "" : ' data-v="' + v + '"') + "><span>" + label + "</span>" + (extra || "") + ic("next") + "</button>"; }
  function isMe(P, id) { return id === S().me; }
  function live() { return S().status === "playing"; }
  function myAct(P) { return live() && P.turn === S().me && P.step === "act"; }
  function myBack(P) { return live() && P.turn === S().me && P.step === "discard"; }
  function busy() { return !!sent && sent === key; }
  function say(o, names) { return ALL.filter(function (c) { return o[c]; }).map(function (c) { return names[c] + " " + o[c]; }).join("、"); }

  // ── 倒數：電腦在想的時候只寫思考中，不倒數 ──
  function mmss(end) { var t = Math.max(0, Math.ceil((end - U.now()) / 1000)), s = t % 60; return (t < 600 ? "0" : "") + Math.floor(t / 60) + ":" + (s < 10 ? "0" : "") + s; }
  function clock() {
    var s = S(); if (!s.timerEndsAt || s.status !== "playing") return "";
    if (s.botTime) return '<span class="sx-ck"><span>思考中</span></span>';
    return '<span class="sx-ck' + (s.timerEndsAt - U.now() < 15500 ? " sx-low" : "") + '" role="timer" aria-label="剩餘時間">' + ic("clock") + '<b class="sx-n" data-sx-end="' + s.timerEndsAt + '">' + mmss(s.timerEndsAt) + "</b></span>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".spx [data-sx-end]").forEach(function (b) { var e = +b.getAttribute("data-sx-end"), t = mmss(e); if (b.textContent !== t) b.textContent = t; b.parentNode.classList.toggle("low", e - U.now() < 15500); });
  }, 250);

  // ── 頁首 ──
  function menuBtn() { return '<button type="button" class="sx-mn" id="sxb-menu" data-a="x.sheet" data-v="menu" aria-label="選單：規則、音量、房號、對局紀錄、離開">' + ic("menu") + "</button>"; }
  function head(P, m) {
    var rd = /第 (\d+) 輪/.exec(P.progress || "");
    if (m === "phone") return '<header class="sx-top">' + img("crown", "sx-crw") + '<div class="sx-tt"><h1>璀璨寶石</h1><p class="sx-rd">第 ' + num(rd ? rd[1] : 1) + " 輪" + fin(P) + "</p>" + event(P) + "</div>" + menuBtn() + "</header>";
    return '<header class="sx-top">' + (m === "desk" ? corners(["tl", "tr"]) : "") + img("crown", "sx-crw") + "<h1>璀璨寶石</h1>" + '<p class="sx-rd">第 ' + num(rd ? rd[1] : 1) + " 輪" + fin(P) + "</p>" + (m === "desk" ? event(P) + turn(P) : "") +
      menuBtn() + "</header>";
  }
  function fin(P) { return P.lastRound ? '<em class="sx-tg sx-fin">最後一輪</em>' : ""; }
  function event(P) { // 剛剛發生的事：手機上名字太長就縮短，後面做了什麼才看得完整
    var t = P.last ? bare(P.last.text) : "";
    if (layout() === "phone") P.order.forEach(function (id) { var n = Array.from(bare(P.names[id])); if (n.length > 6) t = t.split(n.join("")).join(n.slice(0, 4).join("") + "…"); });
    if (layout() === "phone") t = t.replace(/保留了一張第 (\d) 級的牌堆卡/, "保留第 $1 級牌堆卡").replace("拿到 1 個黃金", "拿 1 個黃金").replace("這一輪結束遊戲就結束", "這輪打完就結束");
    return '<p class="sx-ev" aria-live="polite"><span id="sxe-' + (P.last ? P.last.seq : 0) + '">' + esc(t) + "</span></p>";
  }
  function turn(P) {
    if (P.step === "settling") return '<div class="sx-turn"><strong>本輪結束</strong></div>';
    var mine = P.turn === S().me, o = mine ? "" : off(P, P.turn);
    return '<div class="sx-turn' + (mine ? " sx-mine" : "") + '" id="sx-turn"><strong>' + (mine ? (P.step === "discard" ? "請還寶石" : "輪到你") : "輪到 " + esc(bare(P.names[P.turn]))) + "</strong>" + (o ? '<em class="sx-tg sx-of">' + o + "，電腦代打</em>" : "") + clock() + "</div>";
  }

  // ── 其他玩家：照出手順序，從我的下一位開始 ──
  function others(P) { var me = S().me, i = P.order.indexOf(me); return i < 0 ? P.order : P.order.slice(i + 1).concat(P.order.slice(0, i)); }
  function tags(P, id) { var o = off(P, id); return (P.players[id].bot ? '<em class="sx-tg">電腦</em>' : "") + (o ? '<em class="sx-tg sx-of">' + o + "</em>" : ""); }
  function bonusRow(X) { return COL.map(function (c) { return tile(c, X.bonus[c], X.bonus[c] ? "" : " sx-zero"); }).join(""); }
  function tokRow(X, id) { return ALL.map(function (c) { return '<span class="sx-gt' + (X.tok[c] ? "" : " sx-zero") + '"' + (id ? ' id="' + id + c + '"' : "") + ">" + gem(c) + num(X.tok[c]) + "</span>"; }).join(""); }
  function rivals(P) {
    return '<section class="sx-riv sx-fr" id="sx-riv" aria-label="其他玩家"><h2><span>其他玩家</span></h2><div class="sx-rl">' + others(P).map(function (id) {
      var X = P.players[id];
      return '<button type="button" id="sxr-' + P.order.indexOf(id) + '" class="sx-rb' + (P.turn === id ? " sx-cur" : "") + '" data-a="x.sheet" data-v="riv:' + P.order.indexOf(id) + '" aria-label="' + esc(bare(X.name)) + "，" + X.points + " 分，保留 " + X.res.length + " 張，貴族 " + X.nobles.length + " 位，折扣：" + (say(X.bonus, GEM) || "沒有") + "，持有：" + (say(X.tok, GEM) || "沒有") + '">' + ava(P, id) +
        '<div class="sx-hd"><p class="sx-nl"><b class="sx-nm">' + esc(bare(X.name)) + "</b>" + tags(P, id) + '<span class="sx-sc">' + num(X.points) + ' 分</span></p><p class="sx-sb"><span>保留 ' + num(X.res.length) + "</span><span>貴族 " + num(X.nobles.length) + '</span></p></div><div class="sx-ln sx-bn"><span class="sx-k">折扣</span>' + bonusRow(X) + '</div><div class="sx-ln sx-tn"><span class="sx-k">持有</span>' + tokRow(X) + "</div></button>";
    }).join("") + "</div></section>";
  }
  function strip(P) { // 手機：一列分數，點開看詳細
    return '<button type="button" class="sx-strip" id="sxb-riv" data-a="x.sheet" data-v="riv" aria-label="看其他玩家的折扣、寶石、保留和貴族">' + others(P).map(function (id) {
      var X = P.players[id], o = off(P, id);
      return '<span class="sx-p' + (P.turn === id ? " sx-cur" : "") + (o ? " sx-of" : "") + '" id="sxr-' + P.order.indexOf(id) + '">' + ava(P, id) + '<span class="sx-nm">' + esc(bare(X.name)) + '</span><span class="sx-sc">' + num(X.points) + " 分</span></span>";
    }).join("") + ic("next") + "</button>";
  }

  // ── 貴族：條件最多三種顏色，「差幾張」用我已有的折扣算 ──
  function upright() { return innerWidth < 1180; } // 窄的畫面：人像在上、文字在下
  function nobles(P, me) {
    return '<section class="sx-nob sx-k' + P.nobles.length + (upright() ? " sx-up" : " sx-side") + '" id="sx-nob" aria-label="貴族">' + P.nobles.map(function (x) {
      var cs = COL.filter(function (c) { return x.need[c]; }), lack = 0;
      if (me) cs.forEach(function (c) { lack += Math.max(0, x.need[c] - me.bonus[c]); });
      return '<button type="button" class="sx-nb" id="sxn-' + x.id + '" data-a="x.sheet" data-v="noble:' + x.id + '" aria-label="' + esc(x.n) + "，3 分，需要 " + cs.map(function (c) { return GEM[c] + "卡 " + x.need[c] + " 張"; }).join("、") + (me ? "，還差 " + lack + " 張" : "") + '">' + img("noble-" + x.id.slice(1), "sx-pt") +
        '<p class="sx-pts">' + num(3) + ' 分</p><h3>' + esc(x.n) + '</h3><p class="sx-nd">' + cs.map(function (c) { return tile(c, x.need[c]); }).join("") + "</p>" + (me ? '<p class="sx-lk">' + (lack ? "差 " + num(lack) + '<span class="sx-u"> 張</span>' : '<span class="sx-u">條件</span>達成') + "</p>" : "") + "</button>";
    }).join("") + "</section>";
  }

  // ── 卡片：花費最多四種顏色，單色最多 7 個 ──
  // 場景：每一級四張。新翻開的卡不和左右鄰居一樣，也不和剛離開的那張一樣；決定之後這張卡就一直用同一張圖
  var scn = {}, slots = {}, sg = "";
  function scenes(P) {
    var g = S().gid || ""; if (g !== sg) { scn = {}; slots = {}; sg = g; }
    [1, 2, 3].forEach(function (lv) {
      P.row[lv].forEach(function (c, i) {
        var k = lv + "-" + i, old = slots[k]; if (!c || old === c.id) return;
        slots[k] = c.id; if (scn[c.id]) return;
        var no = [scn[old], i && P.row[lv][i - 1] ? scn[P.row[lv][i - 1].id] : 0, P.row[lv][i + 1] ? scn[P.row[lv][i + 1].id] : 0], ok = [1, 2, 3, 4].filter(function (n) { return no.indexOf(n) < 0; });
        var rest = ok.filter(function (n) { return !P.row[lv].some(function (x) { return x && scn[x.id] === n; }); }); if (rest.length) ok = rest;
        scn[c.id] = ok[Number(c.id.slice(1)) % ok.length];
      });
    });
  }
  function scene(c) { return "scene-" + c.lv + "-" + (scn[c.id] || Number(c.id.slice(1)) % 4 + 1); }
  function cost(c) { var cs = COL.filter(function (x) { return c.cost[x]; }); return '<span class="sx-co sx-c' + cs.length + '">' + cs.map(function (x) { return "<span>" + gem(x) + num(c.cost[x]) + "</span>"; }).join("") + "</span>"; }
  function face(c, can) { return '<span class="sx-sn">' + img(scene(c), "sx-si") + "</span>" + (c.pt ? num(c.pt, "sx-pt") : "") + gem(c.c) + cost(c) + (can ? tick() : ""); }
  function cname(c) { return "第" + LVN[c.lv] + "級" + GEM[c.c] + "卡"; }
  function card(P, c) {
    if (!c) return '<div class="sx-cd sx-no"><span>已發完</span></div>';
    var can = P.canBuy && P.canBuy[c.id];
    return '<button type="button" class="sx-cd' + (can ? " sx-can" : "") + '" id="sxc-' + c.id + '" data-a="x.sheet" data-v="card:' + c.id + '" aria-label="' + cname(c) + "，" + c.pt + " 分，花費 " + say(c.cost, GEM) + (can ? "，買得起" : "") + '">' + face(c, can) + "</button>";
  }
  function market(P) {
    return '<section class="sx-mk" id="sx-mk" aria-label="發展卡">' + [3, 2, 1].map(function (lv) {
      var n = P.deckN[lv];
      return '<button type="button" class="sx-dk" id="sxd-' + lv + '" data-a="x.sheet" data-v="deck:' + lv + '"' + (n ? "" : " disabled") + ' aria-label="第' + LVN[lv] + "級牌堆，剩 " + n + ' 張"><b class="sx-rn">' + LV[lv] + "</b><span>" + n + " 張</span></button>" + P.row[lv].map(function (c) { return card(P, c); }).join("");
    }).join("") + "</section>";
  }

  // ── 拿寶石：3 種不同顏色，或同一種點兩次拿 2 個 ──
  function cnt(a, c) { return a.filter(function (x) { return x === c; }).length; }
  function pair() { return take.length === 2 && take[0] === take[1]; }
  function goal(P) { return pair() ? 2 : Math.min(3, COL.filter(function (c) { return P.bank[c] > 0; }).length); } // 剩不到三種顏色時，拿剩下的就可以
  function takeOk(P) { return take.length > 0 && take.length === goal(P); }
  function whyNot(P, c) { // 現在不能點這一種的原因；可以點就回傳空字串
    if (c === "y") return "黃金只能靠保留卡片拿到";
    var n = cnt(take, c);
    if (n) return take.length === 1 && P.bank[c] < 4 && goal(P) > 1 ? GEM[c] + "只有 " + P.bank[c] + " 個，要有 4 個以上才能拿 2 個一樣的" : "";
    if (!P.bank[c]) return GEM[c] + "已經拿完了";
    if (pair()) return "已經拿 2 個一樣的，要換顏色請按重選";
    if (take.length >= 3) return "已經選滿 3 個，點已選的可以取消";
    return "";
  }
  function pickGem(P, c) {
    var n = cnt(take, c); msg = whyNot(P, c);
    if (msg) return;
    if (!n) take.push(c);
    else if (take.length === 1 && P.bank[c] >= 4) take.push(c);
    else take = pair() ? [] : take.filter(function (x) { return x !== c; });
  }
  function takeMsg(P, me) {
    if (msg) return msg;
    var left = goal(P) - take.length, over = sum(me.tok) + take.length - 10;
    if (!take.length) return goal(P) < 3 ? "只剩 " + goal(P) + " 種顏色，各拿 1 個" : "選 3 種不同顏色，或同一種點兩次拿 2 個";
    if (left > 0) return "再選 " + left + " 種不同顏色" + (take.length === 1 && P.bank[take[0]] >= 4 ? "，或再點一次拿 2 個" : "");
    return over > 0 ? "拿完會超過 10 個，要還 " + over + " 個" : "選好了，按確認拿取";
  }
  function over(me) { return Math.max(0, sum(me.tok) - 10); }
  function backMsg(me) { if (msg) return msg; var n = over(me) - back.length; return n > 0 ? "還差 " + n + " 個，點寶石選要還的" : "選好了，按確認歸還"; }
  function pickBack(me, c) {
    msg = "";
    if (back.length >= over(me)) msg = "已經選滿了，要換請按重選";
    else if (me.tok[c] - cnt(back, c) <= 0) msg = "你沒有" + (me.tok[c] ? "更多" : "") + GEM[c] + "了";
    else back.push(c);
  }
  function mark(n, no) { return '<i class="sx-st' + (n ? " sx-on" : no ? " sx-lk2" : "") + '">' + (n > 1 ? "<b>" + n + "</b>" : ic(n ? "ok" : no ? "lock" : "plus")) + "</i>"; }
  function cells(P, me, what) { // 六格寶石：拿的時候是公共供應，還的時候是自己的
    var bk = what === "back";
    return '<div class="sx-cells">' + ALL.map(function (c) {
      var n = cnt(bk ? back : take, c), no = bk ? me.tok[c] - n <= 0 : !!whyNot(P, c) && !n, v = bk ? me.tok[c] - n : P.bank[c];
      return '<button type="button" id="' + (bk ? "sxb-" : "sxg-") + c + '" class="' + (n ? "sx-on" : no ? "sx-dim" : "") + '" data-a="x.' + (bk ? "back" : "gem") + '" data-v="' + c + '" aria-pressed="' + !!n + '" aria-label="' + GEM[c] + (bk ? "，有 " + me.tok[c] + " 個" : "，剩 " + P.bank[c] + " 個") + (n ? "，已選 " + n + " 個" : "") + '">' + gem(c) + num(v) + (bk ? (n ? '<i class="sx-st sx-on"><b>−' + n + "</b></i>" : "") : mark(n, no)) + "</button>";
    }).join("") + "</div>";
  }
  function hold(me, d) { var a = sum(me.tok), z = a + d; return '<p class="sx-hold">持有 ' + num(a) + (d ? ic("arrow") + num(z, z > 10 ? "sx-bad" : "sx-new") : "") + "／" + num(10) + "</p>"; }
  function pickText(P, me, what) {
    var bk = what === "back", n = bk ? back.length : take.length, g = bk ? over(me) : goal(P);
    return '<div class="sx-ph"><h2>' + (bk ? "寶石超過 10 個" : "拿寶石") + '</h2><span class="sx-cnt">已選 ' + num(n + "/" + g) + "</span>" + (bk || layout() === "desk" ? "" : '<button type="button" class="sx-x" id="sxb-no" data-a="x.takeNo" aria-label="先不拿寶石">' + ic("close") + "</button>") + '</div><p class="sx-msg' + (msg ? " sx-why" : "") + '" aria-live="polite">' + (bk ? backMsg(me) : takeMsg(P, me)) + "</p>" + hold(me, bk ? -n : n);
  }
  function pickBtns(P, me, what) {
    var lk = busy();
    if (what === "back") return btn("重選", 'id="sxb-re" data-a="x.backClear"' + (back.length && !lk ? "" : " disabled")) + btn("確認歸還", 'id="sxb-go" data-a="x.backGo"' + (back.length === over(me) && !lk ? "" : " disabled"), "sx-pri");
    return (take.length ? btn("重選", 'id="sxb-re" data-a="x.takeClear"' + (lk ? " disabled" : "")) : btn("取消", 'id="sxb-re" data-a="x.takeNo"')) + btn("確認拿取", 'id="sxb-go" data-a="x.takeGo"' + (takeOk(P) && !lk ? "" : " disabled"), "sx-pri");
  }

  // ── 寶石供應 ──
  function bank(P, m) {
    var tk = taking && myAct(P);
    return '<section class="sx-bk' + (m === "desk" ? " sx-fr" : "") + (tk ? " sx-tkg" : "") + '" id="sx-bk" aria-label="寶石供應">' + (m === "desk" ? "<h2><span>寶石供應</span></h2>" : "") + ALL.map(function (c) {
      var n = cnt(take, c), no = tk && !n && !!whyNot(P, c);
      return '<button type="button" id="sxg-' + c + '" class="' + (P.bank[c] ? "" : "sx-zero") + (tk && n ? " sx-on" : no ? " sx-dim" : "") + '" data-a="x.gem" data-v="' + c + '"' + (tk ? ' aria-pressed="' + !!n + '"' : "") + ' aria-label="' + GEM[c] + "，剩 " + P.bank[c] + " 個" + (n ? "，已選 " + n + " 個" : "") + '"><span class="sx-gw">' + gem(c) + (tk ? mark(n, no) : "") + '</span><span class="sx-gn">' + GEM[c] + "</span>" + num(P.bank[c]) + "</button>";
    }).join("") + "</section>";
  }

  // ── 我的資源 ──
  function resSlots(P, me) {
    var h = "";
    for (var i = 0; i < 3; i++) { var c = me.res[i], can = c && P.canBuy && P.canBuy[c.id]; h += c ? '<span class="sxrs' + (can ? " sx-can" : "") + '">' + (c.pt ? num(c.pt) : "") + gem(c.c) + "<small>" + LV[c.lv] + "</small>" + (can ? tick() : "") + "</span>" : '<span class="sxrs sx-no"></span>'; }
    return h;
  }
  function rowsOf(me, m) {
    return '<div class="sx-ln sx-bn"><span class="sx-k">永久折扣</span>' + bonusRow(me) + '</div><div class="sx-ln sx-tn"><span class="sx-k">' + (m === "desk" ? "持有寶石 " : "持有 ") + num(sum(me.tok) + "/10") + "</span>" + tokRow(me, "sxt-") + "</div>";
  }
  function mine(P, me, m) {
    var id = S().me, buy = Object.keys(P.canBuy || {}).length, act = myAct(P), what = myBack(P) ? "back" : taking && act ? "take" : "";
    var sc = '<span class="sx-i">我</span><span class="sx-sc">' + num(me.points) + " 分</span>", vis = '<span class="sx-vs">來訪 ' + num(me.nobles.length) + "</span>", rv = "保留 " + num(me.res.length + "/3"), cb = '<span class="sx-cb' + (buy ? "" : " sx-zero") + '">' + (buy ? tick() : "") + "<span>可買 " + num(buy) + " 張</span></span>";
    var none = !COL.some(function (c) { return P.bank[c] > 0; }), see = btn("查看保留", 'id="sxb-res" data-a="x.sheet" data-v="res"');
    var go = btn(!act ? "還沒輪到你" : none ? "寶石拿完了" : "拿寶石", 'id="sxb-take" data-a="x.take"' + (act && !none && !busy() ? "" : " disabled"), "sx-pri");
    if (m === "desk") {
      var left = ava(P, id) + '<div class="sxwho"><p>' + sc + "</p>" + vis + "</div>";
      if (what) return '<section class="sx-me sx-fr sx-pk sx-' + what + '" id="sx-me" aria-label="我的資源">' + corners(["tl", "tr", "bl", "br"]) + left + (what === "back" ? cells(P, me, what) : '<div class="sx-rows">' + rowsOf(me, m) + "</div>") + '<div class="sx-pt2">' + pickText(P, me, what) + '</div><div class="sx-acts">' + pickBtns(P, me, what) + "</div></section>";
      return '<section class="sx-me sx-fr" id="sx-me" aria-label="我的資源">' + corners(["tl", "tr", "bl", "br"]) + left + '<div class="sx-rows">' + rowsOf(me, m) + '</div><div class="sx-rv"><p>' + rv + '</p><div class="sx-rsl">' + resSlots(P, me) + "</div></div>" + cb + '<div class="sx-acts">' + go + see + "</div></section>";
    }
    if (what) return '<section class="sx-pick" id="sx-pick" aria-label="' + (what === "back" ? "還寶石" : "拿寶石") + '">' + pickText(P, me, what) + cells(P, me, what) + rowsOf(me, m) + '</section><div class="sx-bar" id="sx-bar">' + turn(P) + pickBtns(P, me, what) + "</div>";
    return '<section class="sx-me" id="sx-me" aria-label="我的資源"><p class="sx-l1">' + ava(P, id) + '<span class="sx-who">' + sc + "</span>" + vis + '<span class="sx-rv1">' + rv + "</span>" + cb + "</p>" + rowsOf(me, m) + '</section><div class="sx-bar' + (P.turn === id ? "" : " sx-wait") + '" id="sx-bar">' + turn(P) + (P.turn === id ? go : "") + see + "</div>";
  }
  function watchBar(P, m) { return '<section class="sx-me sx-watch' + (m === "desk" ? " sx-fr" : "") + '" id="sx-me"><p>你不在這一局，正在旁觀</p>' + (m === "desk" ? "" : turn(P)) + "</section>"; }
  function corners(ks) { return ks.map(function (k) { return '<span class="sx-cn sx-cn-' + k + '" aria-hidden="true">' + img("leaf-corner", "") + "</span>"; }).join(""); }

  function board(P) {
    var m = layout(), me = P.players[S().me] || null, pk = me && (myBack(P) || (taking && myAct(P))), cls = "spx sx-app sx-tbl m-" + m + " sx-p" + P.order.length + (P.turn === S().me ? " sx-myturn" : "") + (pk ? " sx-picking" : "");
    if (m === "desk") return '<div class="' + cls + '">' + head(P, m) + rivals(P) + '<main class="sx-mid' + (upright() ? " sx-up" : "") + '" id="sx-mid">' + nobles(P, me) + market(P) + "</main>" + bank(P, m) + (me ? mine(P, me, m) : watchBar(P, m)) + "</div>";
    return '<div class="' + cls + '">' + head(P, m) + strip(P) + (pk ? "" : nobles(P, me)) + market(P) + (pk ? "" : bank(P, m)) + (me ? mine(P, me, m) : watchBar(P, m)) + "</div>"; // 手機拿寶石、還寶石時先收起貴族，卡片的花費都還看得到
  }

  // ── 浮層：電腦是小視窗，手機從下方拉出 ──
  function find(P, id) {
    var out = null, me = P.players[S().me];
    [1, 2, 3].forEach(function (lv) { P.row[lv].forEach(function (c) { if (c && c.id === id) out = { c: c }; }); });
    if (!out && me) me.res.forEach(function (c) { if (c.id === id) out = { c: c, res: true }; });
    return out;
  }
  function bill(X, c) { // 每種顏色：花費、折扣、要付、還差；黃金補得到的另外算
    var r = { rows: [], pay: {}, miss: 0, gold: 0 };
    COL.forEach(function (k) {
      var n = c.cost[k] || 0; if (!n) return;
      var need = Math.max(0, n - X.bonus[k]), use = Math.min(need, X.tok[k]);
      r.rows.push({ c: k, n: n, d: n - need, need: need, gap: need - use }); if (use) r.pay[k] = use; r.miss += need - use;
    });
    r.gold = Math.min(X.tok.y, r.miss); r.left = r.miss - r.gold; if (r.gold) r.pay.y = r.gold;
    return r;
  }
  function payLine(b) { return sum(b.pay) ? '<p class="sx-pay"><span>要付</span>' + chips(b.pay) + (b.gold ? "<small>黃金補 " + b.gold + " 個</small>" : "") + "</p>" : '<p class="sx-pay"><span>折扣全抵，不用付</span></p>'; }
  function lackLine(me, b) {
    return '<div class="sx-lack"><p><b>還差 ' + num(b.left) + " 個寶石</b></p><p>" + b.rows.filter(function (r) { return r.gap; }).map(function (r) { return '<span class="sx-chip">' + gem(r.c) + GEM[r.c] + "差 " + num(r.gap) + "</span>"; }).join("") + "</p>" + (me.tok.y ? "<small>你的黃金可以補 " + b.gold + " 個，已經扣掉了</small>" : "") + "</div>";
  }
  function resNote(P, me) { // 能不能保留、會發生什麼事
    if (!myAct(P)) return "還沒輪到你，先看看就好";
    if (me.res.length >= 3) return "保留已經滿 3 張，買下一張才能再保留";
    if (!P.bank.y) return "黃金拿完了，這次保留不會拿到黃金";
    return sum(me.tok) >= 10 ? "保留後會有 11 個寶石，要還 1 個" : "";
  }
  function resBtn(P, me, id) { return btn("保留" + (P.bank.y ? '<small>拿 1 個黃金</small>' : ""), 'id="sxb-rsv" data-a="x.reserve" data-v="' + id + '"' + (myAct(P) && me.res.length < 3 && !busy() ? "" : " disabled")); }
  function cardSheet(P, f) {
    var c = f.c, me = P.players[S().me], b = me && bill(me, c), can = me && !b.left, act = myAct(P), note = !me ? "" : f.res ? (act ? "" : "還沒輪到你，輪到時就可以買") : resNote(P, me);
    return '<div class="sx-det"><div class="sx-big"><div class="sx-cd' + (can ? " sx-can" : "") + '">' + face(c, can) + '</div></div><div class="sx-inf"><p class="sx-get">買下後得 ' + num(c.pt) + " 分，以後每次少付 1 個" + GEM[c.c] + "</p>" +
      (me ? '<table><thead><tr><th></th><th>花費</th><th>折扣</th><th>要付</th></tr></thead><tbody>' + b.rows.map(function (r) { return "<tr><th>" + gem(r.c) + GEM[r.c] + "</th><td>" + num(r.n) + "</td><td>" + (r.d ? num("−" + r.d) : "—") + "</td><td>" + num(r.need) + "</td></tr>"; }).join("") + "</tbody></table>" : "") + "</div></div>" + (me ? (can ? payLine(b) : lackLine(me, b)) : "") +
      (me ? (note ? '<p class="sx-note">' + note + "</p>" : "") + '<div class="sx-acts">' + (f.res ? "" : resBtn(P, me, c.id)) + btn(can ? "買下" : "還買不起", 'id="sxb-buy" data-a="x.buy" data-v="' + c.id + '"' + (act && can && !busy() ? "" : " disabled"), "sx-pri") + "</div>" : "");
  }
  function deckSheet(P, lv) {
    var me = P.players[S().me], note = me ? resNote(P, me) : "";
    return '<div class="sx-det"><div class="sx-big"><div class="sx-dk"><b class="sx-rn">' + LV[lv] + "</b><span>" + P.deckN[lv] + ' 張</span></div></div><div class="sx-inf"><p class="sx-get">保留這一疊最上面的一張。保留之前看不到是哪一張，保留之後只有你看得到。</p><p class="sx-note2">保留的卡最多 3 張，之後輪到你時可以買下。</p></div></div>' +
      (me ? (note ? '<p class="sx-note">' + note + "</p>" : "") + '<div class="sx-acts">' + resBtn(P, me, "deck" + lv) + "</div>" : "");
  }
  function resSheet(P) {
    var me = P.players[S().me], act = myAct(P);
    if (!me || !me.res.length) return '<p class="sx-mt">還沒有保留的卡片。點桌上的卡片或牌堆，就可以保留，最多 3 張。</p>';
    return '<div class="sx-ress">' + me.res.map(function (c) {
      var b = bill(me, c), can = !b.left;
      return '<div class="sx-rs1"><div class="sx-big"><div class="sx-cd' + (can ? " sx-can" : "") + '">' + face(c, can) + "</div></div>" + (can ? payLine(b) : '<p class="sx-pay sx-nop"><span>還差 ' + num(b.left) + " 個</span>" + chips(gapOf(b)) + (b.gold ? "<small>黃金已補 " + b.gold + " 個</small>" : "") + "</p>") + btn(can ? "買下" : "還買不起", 'id="sxv-' + c.id + '" data-a="x.buy" data-v="' + c.id + '"' + (act && can && !busy() ? "" : " disabled"), "sx-pri") + "</div>";
    }).join("") + "</div>" + (act ? "" : '<p class="sx-note">還沒輪到你，輪到時就可以買</p>');
  }
  function gapOf(b) { var o = {}; b.rows.forEach(function (r) { if (r.gap) o[r.c] = r.gap; }); return o; }
  function rivSheet(P, id) {
    var X = P.players[id];
    return '<section class="sx-rd1">' + ava(P, id) + '<div class="sx-hd"><p class="sx-nl"><b class="sx-nm">' + esc(bare(X.name)) + "</b>" + tags(P, id) + '<span class="sx-sc">' + num(X.points) + ' 分</span></p><p class="sx-sb"><span>發展卡 ' + num(X.cards) + " 張</span><span>貴族 " + num(X.nobles.length) + '</span></p></div><div class="sx-ln sx-bn"><span class="sx-k">折扣</span>' + bonusRow(X) + '</div><div class="sx-ln sx-tn"><span class="sx-k">持有</span>' + tokRow(X) + "</div>" +
      '<div class="sx-rl1"><span class="sx-k">保留</span>' + (X.res.length ? '<span class="sx-rc">' + X.res.map(function (c) { return c.hidden ? '<span class="sx-dk" aria-label="第' + LVN[c.lv] + '級的牌堆卡，看不到內容"><b class="sx-rn">' + LV[c.lv] + "</b></span>" : '<span class="sx-cd" aria-label="' + cname(c) + "，" + c.pt + " 分，花費 " + say(c.cost, GEM) + '">' + face(c) + "</span>"; }).join("") + "</span>" : "<span>沒有</span>") + "</div>" +
      (X.nobles.length ? '<div class="sx-rl1"><span class="sx-k">貴族</span><span>' + X.nobles.map(function (n) { return esc(n.n); }).join("、") + "</span></div>" : "") + "</section>";
  }
  function nobleSheet(P, x) {
    var me = P.players[S().me];
    return '<div class="sx-det"><div class="sx-big sx-np">' + img("noble-" + x.id.slice(1), "") + '</div><div class="sx-inf"><p class="sx-get">來訪時加 ' + num(3) + " 分。回合結束時條件湊齊就會來訪，一回合最多一位。</p><table><thead><tr><th></th><th>需要</th>" + (me ? "<th>已有</th><th>還差</th>" : "") + "</tr></thead><tbody>" +
      COL.filter(function (c) { return x.need[c]; }).map(function (c) { var h = me ? Math.min(me.bonus[c], x.need[c]) : 0; return "<tr><th>" + gem(c) + GEM[c] + "卡</th><td>" + num(x.need[c]) + "</td>" + (me ? "<td>" + num(h) + "</td><td>" + (x.need[c] - h ? num(x.need[c] - h) : ic("ok")) + "</td>" : "") + "</tr>"; }).join("") + "</tbody></table></div></div>";
  }
  function menuSheet(P) {
    var s = S(), host = s.hostId === s.me && live();
    return '<div class="sx-menu"><p class="sx-row sx-code"><span>房號</span><b class="sx-n">' + esc(s.code) + "</b></p>" + lnk("sxm-rules", "遊戲規則", "x.sheet", "rules") + lnk("sxm-vol", "音量", "x.sheet", "vol", "<em>" + U.volPct() + "%</em>") + (P ? lnk("sxm-log", "對局紀錄", "x.sheet", "log") : "") +
      (host && s.botPace && s.botPace.on ? '<div class="sx-row sx-pace"><span>電腦思考時間</span>' + U.paceSeg() + "</div>" : "") + (host ? lnk("sxm-abort", "結束這一局", "x.sheet", "abort") : "") + lnk("sxm-leave", "離開房間", "x.sheet", "leave") + "</div>";
  }
  function rules() {
    var R = (window.MK_RULES || {}).splendor || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return '<div class="sx-ru"><h4>怎麼玩</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>怎麼贏</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>小提醒</h4><ul>" + (R.tips || []).map(li).join("") + "</ul></div>";
  }
  function sheetHtml(P) {
    if (!sheet) return "";
    var i = sheet.indexOf(":"), k = i < 0 ? sheet : sheet.slice(0, i), a = i < 0 ? "" : sheet.slice(i + 1), s = S(), t = { menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", res: "我保留的卡片", riv: "其他玩家", abort: "要結束這一局嗎？", leave: "要離開房間嗎？" }[k] || "", b = "", f;
    if (k === "menu") b = menuSheet(P);
    else if (k === "rules") b = rules();
    else if (k === "vol") b = '<div class="sx-vl">' + U.vol() + "</div>";
    else if (k === "log") b = '<ol class="sx-lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(bare(l.text)) + "</li>"; }).join("") + "</ol>";
    else if (k === "card" && P && (f = find(P, a))) { t = cname(f.c); b = cardSheet(P, f); }
    else if (k === "deck" && P) { t = "第" + LVN[a] + "級牌堆"; b = deckSheet(P, a); }
    else if (k === "res" && P) b = resSheet(P);
    else if (k === "riv" && P) b = (a ? [P.order[a]] : others(P)).map(function (id) { return rivSheet(P, id); }).join("");
    else if (k === "noble" && P && (f = P.nobles.filter(function (n) { return n.id === a; })[0])) { t = esc(f.n); b = nobleSheet(P, f); }
    else if (k === "abort") b = '<p>大家會一起回到等待室，這一局不算結果。</p><div class="sx-acts">' + btn("繼續玩", 'data-a="x.sheet" data-v=""') + btn("結束這一局", 'data-a="abortYes"', "sx-pri") + "</div>";
    else if (k === "leave") b = "<p>" + (s.status === "ended" ? "這一局已經結束。" : "這局還沒結束。離開後用這台裝置輸入房號 " + esc(s.code) + "，可以回到這一局。") + '</p><div class="sx-acts">' + btn("留下", 'data-a="x.sheet" data-v=""') + btn("離開", 'data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"', "sx-pri") + "</div>";
    else return "";
    return '<div class="spx sx-layer m-' + layout() + '" id="sx-layer"><button type="button" class="sx-veil" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="sx-dlg sx-s-' + k + '" id="sxq-' + k + '" role="dialog" aria-modal="true" aria-labelledby="sxdt"><div class="sx-dh"><h3 id="sxdt" tabindex="-1">' + t + '</h3><button type="button" class="sx-x" id="sxdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="sx-db">' + b + "</div></div></div>";
  }

  // ── 貴族來訪：蓋在畫面中間幾秒，不擋操作 ──
  function annHtml(P) {
    var a = ann[0]; if (!a) return "";
    if (!annT) annT = setTimeout(function () { annT = 0; ann.shift(); if (U && document.querySelector(".sx-app")) U.render(); }, 3400);
    var who = a.who === S().me ? "你" : esc(bare(P.names[a.who]));
    return '<div class="spx sx-ann m-' + layout() + '" id="sxa-' + a.n + '" role="status"><div class="sx-plq">' + corners(["tl", "tr"]) + '<span class="sx-np">' + img("noble-" + a.noble.id.slice(1), "") + "</span><div><h2>" + esc(a.noble.n) + "來訪</h2><p>" + who + "加 " + num(3) + " 分</p></div>" + "</div></div>";
  }

  // ── 開場、最後排名 ──
  function screen(cls, html) { return '<div class="spx sx-app ' + cls + " m-" + layout() + '">' + html + "</div>"; }
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ready = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).splendor || {};
    return screen("sx-intro", corners(["tl", "tr", "bl", "br"]) + menuBtn() + (layout() === "desk" ? '<div class="sx-wing sx-l" aria-hidden="true">' + img("noble-0", "") + '</div><div class="sx-wing sx-r" aria-hidden="true">' + img("noble-9", "") + "</div>" : "") + '<main class="sx-in">' + img("crown", "sx-crw") + '<h1>璀璨寶石</h1><p class="sx-orn" aria-hidden="true">' + COL.map(gem).join("") + '</p><p class="sx-q">' + esc(R.intro || "") + '</p><p class="sx-w">' + esc((R.win || [""])[0]) + '</p><ul class="sx-rdy">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<li class="' + (ok ? "sx-okk" : "") + '"><span class="sx-nm">' + esc(p.name) + "</span><small>" + (ok ? "準備好了" : p.connected === false ? "離線" : "還沒好") + "</small></li>"; }).join("") + "</ul>" +
      btn(ready ? "等大家準備好" : "準備好了", 'id="sxi-go" data-a="introReady"' + (ready ? " disabled" : ""), "sx-pri") + '<p class="sx-cdn"><b class="sx-n" data-left="' + s.timerEndsAt + '">' + Math.max(0, Math.ceil((s.timerEndsAt - U.now()) / 1000)) + '</b> 秒後開始，大家都好就提早開始</p><p class="sx-ft">' + (host ? '<button type="button" data-a="introGo">直接開始</button><button type="button" data-a="abortYes">先不玩，回房間</button>' : '<button type="button" data-a="leave">離開房間</button>') + "</p></main>") + sheetHtml(null);
  }
  function endView(P) {
    var s = S(), host = s.hostId === s.me, X = P.players, better = function (a, b) { return X[b].points - X[a].points || X[a].cards - X[b].cards; }, ids = P.order.slice().sort(better), win = ids.filter(function (id) { return !better(ids[0], id); }), won = win.indexOf(s.me) >= 0, nm = function (id) { return esc(bare(X[id].name)); };
    var rest = win.filter(function (id) { return id !== s.me; }).map(nm).join("、");
    return screen("sx-end", corners(["tl", "tr", "bl", "br"]) + menuBtn() + '<main class="sx-in"><div class="sx-hero">' + win.slice(0, 2).map(function (id) { return ava(P, id); }).join("") + img("crown", "sx-crw") + '</div><div class="sx-res"><p class="sx-kk">' + (P.final ? "第 " + num((/第 (\d+) 輪/.exec(P.progress || "") || [0, 1])[1]) + " 輪結束" : "這一局結束了") + "</p><h1>" + (won ? (rest ? "你和" + rest + "並列第一" : "你贏了！") : rest + (win.length > 1 ? "並列第一" : "贏了！")) + '</h1><ol class="sx-rank">' + ids.map(function (id) {
      var pl = 1 + ids.filter(function (o) { return better(o, id) < 0; }).length;
      return '<li class="' + (pl === 1 ? "sx-fst" : "") + (id === s.me ? " sx-mine" : "") + '"><b class="sx-n sx-plc">' + pl + "</b>" + ava(P, id) + '<span class="sx-rn1"><span class="sx-nl"><b class="sx-nm">' + nm(id) + "</b>" + (id === s.me ? '<em class="sx-tg">我</em>' : "") + tags(P, id) + "</span><small>發展卡 " + X[id].cards + " 張" + (X[id].nobles.length ? "，貴族 " + X[id].nobles.length + " 位" : "") + '</small></span><span class="sx-sc">' + num(X[id].points) + " 分</span></li>";
    }).join("") + "</ol>" + (ids.length > 1 && win.length === 1 && X[ids[0]].points === X[ids[1]].points ? '<p class="sx-note2">同分時，發展卡比較少的人贏</p>' : "") + (host ? '<div class="sx-acts">' + btn("回房間換遊戲", 'id="sxe-room" data-a="restart"') + btn("再玩一次", 'id="sxe-again" data-a="again"', "sx-pri") + "</div>" : '<p class="sx-wt">等房主決定：再玩一次，或回房間換遊戲</p>') + "</div></main>");
  }

  // ── 狀態變化、送出 ──
  function reset() { taking = false; take = []; back = []; sheet = ""; msg = ""; key = ""; sent = ""; prev = null; jobs = []; ann = []; clearTimeout(annT); annT = 0; }
  function watch(P) {
    var s = S(), g = s.gid || "";
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    var nk = [g, s.status, P.step, P.turn, P.last ? P.last.seq : 0, P.progress].join("|");
    if (nk !== key) {
      key = nk; sent = ""; msg = ""; back = [];
      if (!myAct(P)) { taking = false; take = []; }
      var id = /^card:(.*)/.exec(sheet), nb = /^noble:(.*)/.exec(sheet);
      if ((id && !find(P, id[1])) || (nb && !P.nobles.some(function (n) { return n.id === nb[1]; })) || (s.status === "ended" && !/^(leave|menu|vol|rules|log)$/.test(sheet))) { if (id && live()) U.toast("這張卡被拿走了"); sheet = ""; }
    }
    news(P);
    prev = { turn: P.turn, row: {}, P: {} };
    [1, 2, 3].forEach(function (lv) { prev.row[lv] = P.row[lv].map(function (c) { return c && c.id; }); });
    P.order.forEach(function (p) { var X = P.players[p]; prev.P[p] = { tok: Object.assign({}, X.tok), nob: X.nobles.map(function (n) { return n.id; }) }; });
  }
  function act(a, d) { // 送出後鎖住，避免重複；太久沒回應就讓人再按一次
    if (busy()) return;
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; U.send(a, d); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("還沒送到，請再按一次"); U.render(); } }, 7000);
  }

  // ── 動畫：比較前後兩次的資料，寶石在供應和玩家之間飛，拿走的卡片滑向那位玩家 ──
  var calm = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function box(sel) { var e = document.querySelector(sel); if (!e) return null; var r = e.getBoundingClientRect(); return r.width ? r : null; }
  function spot(P, id) { return id === S().me ? "#sx-me .sxav, #sx-pick" : "#sxr-" + P.order.indexOf(id); }
  function news(P) { // 在畫面更新之前呼叫：記下舊位置
    if (!prev || !live()) return;

    P.order.forEach(function (p) {
      var a = prev.P[p], X = P.players[p]; if (!a) return;
      X.nobles.forEach(function (n) { if (a.nob.indexOf(n.id) < 0) ann.unshift({ n: n.id, noble: n, who: p }); });
      if (calm.matches || document.hidden) return;
      ALL.forEach(function (c) {
        var d = X.tok[c] - a.tok[c], own = p === S().me ? "#sxt-" + c : spot(P, p); if (!d) return;
        var r = box(d > 0 ? "#sxg-" + c + " .sx-gm" : p === S().me && box("#sxb-" + c) ? "#sxb-" + c : own);
        for (var i = 0; i < Math.min(3, Math.abs(d)); i++) jobs.push({ c: c, r: r, to: d > 0 ? own : "#sxg-" + c + " .sx-gm", alt: spot(P, p) });
      });
    });
    if (calm.matches || document.hidden) return;
    [1, 2, 3].forEach(function (lv) {
      prev.row[lv].forEach(function (id, i) {
        if (!id || P.row[lv].some(function (c) { return c && c.id === id; })) return;
        var e = document.getElementById("sxc-" + id), who = P.order.filter(function (p) { return P.players[p].res.some(function (c) { return c.id === id; }); })[0] || prev.turn;
        if (e) jobs.push({ card: e.cloneNode(true), r: e.getBoundingClientRect(), to: spot(P, who) });
      });
    });
  }
  function fly() { // 畫面更新之後：從舊位置飛到新位置，只用移動、縮放、淡出
    var list = jobs; jobs = []; if (!list.length || sheet || !document.body.animate) return; // 浮層開著時看不到桌面，不用飛
    var L = document.createElement("div"), app = document.querySelector(".sx-app"), n = 0; if (!app) return;
    L.className = "spx sx-fx m-" + layout(); L.setAttribute("aria-hidden", "true");
    list.forEach(function (j) {
      var z = box(j.to) || (j.alt && box(j.alt)); if (!j.r || !z) return;
      var e = j.card || document.createElement("div"), w = j.card ? j.r.width : Math.max(26, Math.min(j.r.height, 46)), h = j.card ? j.r.height : w, x0 = j.r.left + j.r.width / 2 - w / 2, y0 = j.r.top + j.r.height / 2 - h / 2, dx = z.left + z.width / 2 - (x0 + w / 2), dy = z.top + z.height / 2 - (y0 + h / 2);
      if (j.card) { e.removeAttribute("id"); e.tabIndex = -1; } else e.innerHTML = gem(j.c);
      e.style.cssText = "position:absolute;margin:0;left:" + x0 + "px;top:" + y0 + "px;width:" + w + "px;height:" + h + "px;--gs:" + w + "px";
      L.appendChild(e); var t0 = j.card ? 0 : 70 * n++;
      e.animate(j.card ? [{ transform: "none", opacity: 1 }, { transform: "translate(0,-10px) scale(1.06)", opacity: 1, offset: 0.22 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.22)", opacity: 0 }] : [{ transform: "scale(.8)", opacity: 0 }, { transform: "translate(" + dx * 0.12 + "px," + (dy * 0.12 - 14) + "px) scale(1.15)", opacity: 1, offset: 0.2 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.55)", opacity: 1, offset: 0.92 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.5)", opacity: 0 }], { duration: j.card ? 620 : 680, delay: t0, easing: "cubic-bezier(.4,0,.3,1)", fill: "both" });
    });
    if (!L.childNodes.length) return;
    document.body.appendChild(L); setTimeout(function () { L.remove(); }, 900 + 70 * n);
  }

  function load() { if (loaded) return; loaded = true; ART.trim().split(" ").forEach(function (n) { if (n) new Image().src = A(n); }); }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }

  // 玩家頭像給其他遊戲共用（情書）：傳入同一局所有人的 id，拿到每個人的圖片網址；同一間房裡和璀璨寶石是同一張臉
  window.MK_FACES = function (ids) {
    U = window.MK_UI; var P = { order: ids, players: {} }, f, o = {}; ids.forEach(function (id) { P.players[id] = {}; }); f = faces(P);
    ids.forEach(function (id) { if (has(f[id])) o[id] = A(f[id]); }); return o;
  };

  V.splendor = {
    cls: "spx-on",
    settlement: function (v) {
      return { ...v, status: "playing", turnId: null,
        party: { ...v.party, step: "settling", final: null } };
    },
    full: function () { return true; },
    intro: function () { U = window.MK_UI; load(); return intro(); },
    view: function (P) {
      U = window.MK_UI; load(); scenes(P); watch(P);
      return S().status === "ended" || P.step === "over" ? endView(P) + sheetHtml(P) : board(P) + sheetHtml(P) + annHtml(P);
    },
    after: fly,
    reset: reset,
    click: function (a, v) {
      U = window.MK_UI; var P = S().party;
      if (a === "sheet") {
        if (v) { if (!sheet) from = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("sxdt"); }
        sheet = ""; U.render(); return from && focus(from);
      }
      var me = P && P.players[S().me]; if (!me || busy()) return;
      if (a === "gem" && !myAct(P)) return U.toast(myBack(P) ? "先還寶石，才能繼續" : "還沒輪到你");
      if (myAct(P)) {
        if (a === "take") { taking = true; msg = ""; return U.render(); }
        if (a === "takeNo") { taking = false; take = []; msg = ""; return U.render(); }
        if (a === "takeClear") { take = []; msg = ""; return U.render(); }
        if (a === "gem") { taking = true; pickGem(P, v); return U.render(); }
        if (a === "takeGo") return takeOk(P) && act("take", { gems: take.join(",") });
        if (a === "buy" || a === "reserve") { sheet = ""; taking = false; take = []; return act(a, { card: v }); }
      }
      if (myBack(P)) {
        if (a === "back") { pickBack(me, v); return U.render(); }
        if (a === "backClear") { back = []; msg = ""; return U.render(); }
        if (a === "backGo") return back.length === over(me) && act("discard", { gems: back.join(",") });
      }
    },
  };

  // 開場時主程式還沒有牌局資料，不會轉交 x. 開頭的按鈕：選單、規則、音量自己接
  document.addEventListener("click", function (e) {
    var b = U && S() && S().status === "intro" && e.target.closest && e.target.closest('.spx [data-a="x.sheet"]');
    if (b) V.splendor.click("sheet", b.getAttribute("data-v"));
  });
  // ── 鍵盤：Esc 關閉浮層，Tab 留在浮層裡 ──
  document.addEventListener("keydown", function (e) {
    if (!document.querySelector(".sx-app")) return;
    var dlg = document.querySelector(".sx-dlg");
    if (e.key === "Escape" && (sheet || taking)) { e.preventDefault(); return V.splendor.click(sheet ? "sheet" : "takeNo", ""); }
    if (e.key === "Tab" && dlg) { var f = [].filter.call(dlg.querySelectorAll("button,input,a[href]"), function (x) { return !x.disabled && x.getClientRects().length; }); if (!f.length) return; var i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); } }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".sx-app")) U.render(); }, 80); });
})();
