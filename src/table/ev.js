// 演化論：遊戲畫面。版面零件在 kit.js，規則和倒數都以房主的引擎（evolution.js）為準，這裡只負責顯示和送出動作
(function () {
  var T = window.MK_TB, U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {}), esc = T.esc, GI = U.GI, btn = T.btn;
  var ev = { key: null, card: null, mode: "trait", hunter: null, rep: null, hunt: null, pay: [] };
  var RAIL = ["選食物", "出牌", "進食"];
  function me() { return T.S().me; }
  function rr() { T.ui().render(); }
  function N(P, p) { return p === me() ? "你" : esc(P.names[p] || "?"); }
  function has(s, t) { return s.traits.some(function (x) { return x.t === t; }); }
  function sgn(n) { return (n > 0 ? "+" : "") + n; }
  function spOf(P, o, id) { return P.players[o].sp.filter(function (x) { return x.id === id; })[0]; }
  // 特性小標籤：平常點一下看說明；要換掉特性時點一下就是選它
  function chip(P, t, hid, rep) {
    var X = P.traits[t.t];
    if (!X) return '<span class="ev-chip q">蓋著</span>';
    return '<button type="button" class="ev-chip k-' + X.k + (hid ? " hid" : "") + (rep ? " lit" : "") + '" data-a="x.' + (rep ? "rep" : "sheet") + '" data-v="' + (rep ? t.id : "tr:" + t.t) + '">' + esc(X.n) + "</button>";
  }
  function dots(s) { var d = ""; for (var i = 0; i < s.pop; i++) d += '<i class="' + (i < s.food ? "on" : "") + '"></i>'; for (var j = 0; j < s.fat; j++) d += '<i class="fat"></i>'; return d; }
  function spHtml(P, s, o) {
    return '<div class="ev-sp ' + (o.cls || "") + '"' + (o.attrs || "") + '><div class="ev-trs">' + s.traits.map(function (t) { return chip(P, t, false, o.rep); }).join("") + s.hidden.map(function (t) { return chip(P, t, true, o.rep); }).join("") + (s.traits.length + s.hidden.length ? "" : '<span class="ev-chip none">沒有特性</span>') + "</div>" +
      '<div class="ev-stat"><span>體型<b class="bs">' + s.bs + '</b></span><span>族群<b class="pop">' + s.pop + '</b></span></div><div class="ev-dots" role="img" aria-label="已吃 ' + s.food + " 份，需要 " + s.pop + ' 份">' + dots(s) + (P.step === "feed" ? "<em>" + s.food + "/" + s.pop + "</em>" : "") + "</div>" + (o.tag ? '<div class="ev-tag">' + o.tag + "</div>" : "") + (o.btns ? '<div class="ev-btns">' + o.btns + "</div>" : "") + "</div>";
  }
  // 對手的物種平常縮成一小條
  function mini(P, s, feed) {
    var L = s.traits.map(function (t) { return '<i class="k-' + (P.traits[t.t] || {}).k + '">' + esc((P.traits[t.t] || {}).n || "") + "</i>"; }).concat(s.hidden.map(function () { return '<i class="q">蓋著</i>'; }));
    return '<span class="ev-mini' + (has(s, "carnivore") ? " carn" : "") + '"><b>體' + s.bs + "・族" + s.pop + "</b>" + L.join("") + (feed ? "<em>" + (s.food >= s.pop ? "吃飽" : "吃 " + s.food + "/" + s.pop) + "</em>" : "") + "</span>";
  }
  function acts(P, s) { // 輪到我時，這個物種能做的事
    var b = "", carn = has(s, "carnivore"), omni = has(s, "omnivore"), smart = has(s, "intelligence"), hungry = s.food < s.pop, free = false;
    if ((!carn || omni) && P.hole > 0) { b += btn("eat", "吃植物", s.id, "go"); free = true; }
    if ((carn || omni) && P.scrap > 0) { b += btn("scrap", "吃殘骸", s.id, "go"); free = true; }
    if (omni && P.hole <= 0 && P.scrap <= 0 && hungry && !free && !s.dug) { b += btn("dig", "自行找到 1 份", s.id, "go"); free = true; }
    if (P.targets && P.targets[s.id] && P.targets[s.id].length) b += btn("hunter", "獵捕", s.id, "hunt");
    if (!s.done && (!carn || omni) && smart && P.hand.length) b += btn("smart", "棄置 1 張取得 2 份", s.id, "fn");
    if (!free) b += btn("stop", "本回合不進食", s.id, "line");
    return b;
  }

  // ── 最上面那句話 ──
  function say(P, mp, playing) {
    var M = me(), o = { rail: RAIL, i: 0, st: "wait", title: "", sub: "" }, card = ev.card && P.hand.filter(function (c) { return c.id === ev.card; })[0];
    function who(L) { return L.map(function (p) { return N(P, p); }).join("、"); }
    if (P.step === "food") {
      var w = P.order.filter(function (p) { return !P.players[p].chose; });
      if (mp && !P.myFood) { o.st = "go"; o.title = "選擇 1 張手牌放入水源區"; o.sub = "牌上的數字即食物數量，所有玩家放入的數字會相加"; }
      else { o.title = "等待" + who(w) + "選食物"; o.sub = P.myFood ? "你已放入「" + esc(P.traits[P.myFood.t].n) + "」（" + sgn(P.myFood.f) + "），點選其他牌可更換" : ""; }
    } else if (P.step === "play") {
      o.i = 1;
      if (playing) {
        o.st = "go";
        if (ev.rep) { o.title = "要替換哪個特性？"; o.sub = "這個物種的特性已滿，請點選一個亮起的特性替換"; }
        else if (card) { o.title = ev.mode === "new" ? "新物種放哪一邊？" : "點一個物種"; o.sub = { trait: "加上特性「" + esc(P.traits[card.t].n) + "」", bs: "體型 +1：較不易被獵捕，也能獵捕更大的物種", pop: "族群 +1：多吃 1 份、多得 1 分", "new": "新增物種：體型 1、族群 1" }[ev.mode]; }
        else if (P.hand.length) { o.title = "點選 1 張手牌強化物種"; o.sub = "一張牌有四種用法。不再出牌時，請點選「結束出牌」"; }
        else { o.title = "手牌已用完"; o.sub = "點選「結束出牌」進入下一步"; }
      } else if (P.turns) { o.title = N(P, P.turn) + "正在出牌"; o.sub = "輪流出牌，請等待輪到你"; }
      else { o.title = "等待" + who(P.order.filter(function (p) { return !P.players[p].done; })) + "出牌"; o.sub = "全員完成後一起翻開"; }
    } else if (P.step === "feed") {
      o.i = 2;
      var hungry = mp ? mp.sp.filter(function (s) { return s.food < s.pop; }).length : 0;
      if (P.turn === M) {
        o.st = "go";
        if (ev.hunt) { o.tag = "獵捕"; o.title = "棄置 " + ev.hunt.pay + " 張手牌"; o.sub = "使用智力繞過" + ev.hunt.need.map(function (t) { return "「" + esc(P.traits[t].n) + "」"; }).join("") + "，已選 " + ev.pay.length + " 張"; }
        else if (ev.hunter) { o.tag = "獵捕"; o.title = "要獵捕誰？"; o.sub = "點選亮起的物種；無法獵捕的會標示原因"; }
        else { o.title = "選擇物種進食"; o.sub = P.need > P.hole ? "植物只剩 " + P.hole + " 份，不足以分配，請優先餵食最重要的物種" : "植物還有 " + P.hole + " 份，足夠所有物種食用"; }
      } else { o.title = N(P, P.turn) + "正在進食"; o.sub = mp && mp.auto ? "輪到你時會自動餵食" : hungry ? "輪流進食，你有 " + hungry + " 個物種尚未吃飽" : "你的物種都已吃飽"; }
    }
    return o;
  }

  function water(P) {
    var pl = "", short = P.need > P.hole;
    if (P.step !== "feed") return '<div class="ev-hole"><b>水源區</b><span>' + (P.hole ? "剩 " + P.hole + " 份植物" : P.step === "food" ? "等待其他玩家放入食物" : "出牌結束後揭曉") + "</span><small>" + (P.lastRound ? "最後一回合" : "大約還有 " + P.left + " 回合") + "</small></div>";
    for (var i = 0; i < Math.min(P.hole, 14); i++) pl += GI("e-sprout", "e");
    return '<div class="ev-hole fd"><b>植物 ' + P.hole + (P.scrap ? "・殘骸 " + P.scrap : "") + '</b><span class="plts">' + pl + '</span><small class="' + (short ? "short" : "") + '">所有物種還需要 ' + P.need + " 份" + (short ? "，不足以分配" : "") + "</small></div>";
  }
  function report(P) {
    if (!P.report || P.step !== "food") return "";
    return '<div class="ev-rep"><b>上回合的結果</b>' + P.report.map(function (r) {
      var L = ["吃到 " + r.ate + " 份"];
      if (r.hunt) L.push("獵捕 " + r.hunt + " 次"); if (r.hurt) L.push("被獵捕 " + r.hurt + " 次");
      if (r.starve) L.push("<em>餓死 " + r.starve + " 個族群</em>"); if (r.dead) L.push("<em>" + r.dead + " 個物種滅絕</em>");
      return "<p><span>" + N(P, r.pid) + "</span>" + L.join("・") + "</p>";
    }).join("") + "</div>";
  }
  function others(P) {
    var M = me(), feed = P.step === "feed", tg = {}, why = {};
    if (ev.hunter && P.targets && P.targets[ev.hunter]) { P.targets[ev.hunter].forEach(function (x) { tg[x.t] = x; }); why = (P.why || {})[ev.hunter] || {}; }
    function hits(o) { return P.players[o].sp.some(function (s) { return tg[s.id]; }) ? 1 : 0; }
    var L = P.order.filter(function (o) { return o !== M; });
    var k0 = feed || P.turns ? L.indexOf(P.turn) : -1; if (k0 > 0) L = L.slice(k0).concat(L.slice(0, k0)); // 正在動作的人排第一個，後面就是接下來的順序
    if (ev.hunter) L.sort(function (a, b) { return hits(b) - hits(a); }); // 獵捕時，有抓得到的排前面
    return '<div class="ev-others">' + L.map(function (o) {
      var X = P.players[o], open = feed && (ev.hunter || P.turn === o), st = P.step === "food" ? (X.chose ? "已選擇" : "選食物中") : P.step === "play" ? (P.turns ? (P.turn === o ? "出牌中" : "") : X.done ? "已出牌" : "出牌中") : P.turn === o ? "進食中" : "";
      return '<div class="ev-pl' + (P.turn === o && (feed || P.turns) ? " turn" : "") + '"><div class="ev-ph"><b>' + MK_AV.img(o, "in") + N(P, o) + "</b>" + (P.first === o ? "<i>先吃</i>" : "") + "<small>" + [st, X.hand != null ? "手牌 " + X.hand : ""].filter(Boolean).join("・") + "</small></div>" +
        (open ? '<div class="ev-row">' + X.sp.map(function (s) { var t = tg[s.id]; return spHtml(P, s, t ? { cls: "lit target" + (ev.hunt && ev.hunt.t === s.id ? " sel" : ""), attrs: ' data-a="x.hunt" data-v="' + o + "|" + s.id + '" role="button"', tag: t.pay ? "可獵捕，棄置 " + t.pay + " 張" : "可獵捕" } : { cls: ev.hunter ? "dim" : s.eat ? "eat" : "", tag: ev.hunter && why[s.id] ? esc(why[s.id]) : "" }); }).join("") + "</div>" :
          '<button type="button" class="ev-minis" data-a="x.sheet" data-v="pl:' + o + '">' + X.sp.map(function (s) { return mini(P, s, feed); }).join("") + "</button>") + "</div>";
    }).join("") + "</div>";
  }
  function mine(P, mp, playing) {
    var M = me(), feed = P.step === "feed", my = feed && P.turn === M, card = ev.card && P.hand.filter(function (c) { return c.id === ev.card; })[0], eat = mp.sp.reduce(function (n, s) { return n + s.pop; }, 0), tg = {}, why = {};
    if (ev.hunter && P.targets && P.targets[ev.hunter]) { P.targets[ev.hunter].forEach(function (x) { tg[x.t] = x; }); why = (P.why || {})[ev.hunter] || {}; }
    var slot = card && playing && ev.mode === "new" ? function (v, t) { return '<button type="button" class="ev-slot" data-a="x.newsp" data-v="' + v + '"><b>＋</b>' + t + "</button>"; } : function () { return ""; };
    return '<div class="ev-pl mine' + (playing || my ? " turn" : "") + '"><div class="ev-ph"><b>我的物種</b>' + (P.first === M ? "<i>先吃</i>" : "") + "<small>" + (feed ? "" : "本回合需要 " + eat + " 份・") + "目前 " + (mp.score || 0) + ' 分</small></div><div class="ev-row">' + slot("left", "放左邊") + mp.sp.map(function (s) {
      var o = { cls: "", tag: "" }, all = s.traits.concat(s.hidden);
      if (card && playing && ev.mode !== "new") {
        var dup = ev.mode === "trait" && all.some(function (t) { return t.t === card.t; }), max = ev.mode !== "trait" && s[ev.mode] >= 6, full = ev.mode === "trait" && all.length >= P.maxTraits;
        if (ev.rep === s.id) { o.rep = true; o.cls = "sel"; }
        else if (ev.rep || dup || max) { o.cls = "dim"; o.tag = dup ? "已擁有" : max ? "已達 6" : ""; }
        else { o.cls = "lit"; o.attrs = ' data-a="x.put" data-v="' + s.id + '" role="button"'; o.tag = ev.mode === "trait" ? (full ? "替換一個特性" : "＋" + esc(P.traits[card.t].n)) : (ev.mode === "bs" ? "體型 " : "族群 ") + s[ev.mode] + " → " + (s[ev.mode] + 1); }
      } else if (my && !ev.hunter && s.eat) { o.cls = "eat"; o.btns = acts(P, s); }
      else if (my && ev.hunter) {
        if (ev.hunter === s.id) { o.cls = "sel"; o.tag = "牠要獵捕"; }
        else if (tg[s.id]) { o.cls = "target own"; o.attrs = ' data-a="x.hunt" data-v="' + M + "|" + s.id + '" role="button"'; o.tag = "自己的物種" + (tg[s.id].pay ? "，棄置 " + tg[s.id].pay + " 張" : ""); }
        else { o.cls = "dim"; o.tag = why[s.id] ? esc(why[s.id]) : ""; }
      } else if (feed) { o.tag = s.food >= s.pop ? "已吃飽" : my ? "目前無法進食" : ""; if (my) o.cls = "dim"; }
      else if (P.risk && P.risk[s.id]) { o.cls = "risk"; o.tag = P.risk[s.id].map(function (p) { return N(P, p); }).join("、") + "可獵捕牠"; }
      return spHtml(P, s, o);
    }).join("") + slot("right", "放右邊") + "</div></div>";
  }
  function handHtml(P, can) {
    return '<div class="ev-hand">' + P.hand.map(function (c) {
      var X = P.traits[c.t], on = ev.card === c.id || ev.pay.indexOf(c.id) >= 0;
      return '<button type="button" class="ev-card k-' + X.k + (on ? " on" : "") + (can ? "" : " dim") + '"' + (can ? ' data-a="x.card" data-v="' + c.id + '"' : " disabled") + '><b class="f' + (c.f < 0 ? " neg" : "") + (P.step === "food" ? " big" : "") + '">' + sgn(c.f) + "</b><em>" + esc(P.kinds[X.k]) + "</em><strong>" + esc(X.n) + "</strong><small>" + esc(X.d) + "</small></button>";
    }).join("") + (P.hand.length ? "" : '<p class="no">沒有手牌</p>') + "</div>";
  }
  function dock(P, mp, playing) {
    var M = me(), card = ev.card && P.hand.filter(function (c) { return c.id === ev.card; })[0], h = "";
    if (P.step === "food") return handHtml(P, true);
    if (P.step === "play") {
      if (card && playing) {
        var X = P.traits[card.t], md = function (k, t) { return '<button type="button" class="' + (ev.mode === k ? "on" : "") + '" data-a="x.mode" data-v="' + k + '">' + t + "</button>"; };
        h += '<div class="ev-use"><p><b>' + esc(X.n) + "</b>" + esc(X.d) + "<small>" + esc(X.c) + '</small></p><div class="ev-seg">' + md("trait", "當特性") + md("bs", "體型 +1") + md("pop", "族群 +1") + md("new", "新物種") + "</div></div>";
      }
      h += handHtml(P, playing);
      if (playing) h += '<div class="tb-acts">' + (card ? btn("cancel", "取消", null, "line") : P.turns ? "" : btn("reset", "全部重設", null, "line", !P.moved)) + btn("done", "結束出牌", null, card ? "line" : P.hand.length && !P.moved ? "fn" : "go") + "</div>";
      else if (!P.turns && mp.done) h += '<div class="tb-acts">' + btn("undone", "返回修改", null, "line") + "</div>";
      return h;
    }
    if (ev.hunt) return handHtml(P, true) + '<div class="tb-acts">' + btn("payCancel", "取消", null, "line") + btn("payGo", "棄牌並獵捕", null, "go", ev.pay.length !== ev.hunt.pay) + "</div>";
    if (ev.hunter) return '<div class="tb-acts">' + btn("hunter", "取消獵捕", ev.hunter, "line") + "</div>";
    return '<div class="tb-acts">' + btn("sheet", "查看手牌（" + P.hand.length + "）", "hand", "line") + (mp.auto || mp.sp.some(function (s) { return s.food < s.pop; }) ? btn("auto", mp.auto ? "改為手動餵食" : "剩餘自動餵食", null, mp.auto ? "fn" : "line") : "") + "</div>";
  }
  function sheet(P) {
    return function (k, a) {
      if (k === "tr" && P.traits[a]) { var X = P.traits[a]; return { t: X.n + "（" + P.kinds[X.k] + "）", b: "<p>" + esc(X.d) + "</p><p>" + esc(X.c) + '</p><div class="tb-acts">' + btn("sheet", "查看全部特性", "traits", "line") + "</div>" }; }
      if (k === "traits") return { t: "特性一覽", b: Object.keys(P.kinds).map(function (q) { return "<h4>" + esc(P.kinds[q]) + '</h4><dl class="ex">' + Object.keys(P.traits).filter(function (t) { return P.traits[t].k === q; }).map(function (t) { return "<dt>" + esc(P.traits[t].n) + "</dt><dd>" + esc(P.traits[t].d) + "<br>" + esc(P.traits[t].c) + "</dd>"; }).join("") + "</dl>"; }).join("") };
      if (k === "hand") return { t: "我的手牌", b: '<div class="wrapc">' + handHtml(P, false) + "</div>" };
      if (k === "pl" && P.players[a]) return { t: P.names[a] + "的物種", b: '<div class="ev-row">' + P.players[a].sp.map(function (s) { return spHtml(P, s, {}); }).join("") + "</div><p>點選特性可查看說明。</p>" };
      return null;
    };
  }
  V.evolution = {
    cls: "tb-on",
    after: T.after,
    full: function () { return T.S().status === "playing"; },
    reset: function () { ev = { key: null, card: null, mode: "trait", hunter: null, rep: null, hunt: null, pay: [] }; T.reset(); },
    view: function (P) {
      var s = T.S(), M = me(), mp = P.players[M];
      if (s.status === "ended" || P.step === "over") return '<div class="xg"><div class="head">演化結束</div>' + P.order.map(function (o) { return '<div class="ev-end"><b>' + esc(P.names[o]) + "</b>" + P.players[o].sp.map(function (x) { return mini(P, x, false); }).join("") + "</div>"; }).join("") + "</div>";
      var playing = P.step === "play" && !!mp && (P.turns ? P.turn === M : !mp.done);
      var key = [s.gid, P.step, P.turn, P.round, P.step === "feed" ? (P.last ? P.last.seq : 0) : "", P.myFood ? P.myFood.id || P.myFood.t : "", playing ? 1 : 0].join("|");
      if (key !== ev.key) { ev.key = key; ev.hunter = null; ev.rep = null; ev.hunt = null; ev.pay = []; if (!playing) ev.card = null; }
      if (ev.card && !P.hand.some(function (c) { return c.id === ev.card; })) { ev.card = null; ev.rep = null; }
      var o = say(P, mp, playing), sk = key + "|" + P.hand.length + "|" + (mp ? mp.sp.map(function (x) { return [x.bs, x.pop, x.food, x.fat, x.traits.length + x.hidden.length].join(); }).join(";") + (mp.auto ? "a" : "") : "");
      T.watch("evolution", sk, o.st);
      var fc = P.step === "feed" && P.foodCards && P.foodCards.length ? '<p class="ev-fc">所有玩家放入的食物：' + P.foodCards.map(function (f) { return N(P, f.pid) + " " + sgn(f.f); }).join("、") + "</p>" : "";
      var last = P.step === "feed" && P.last ? '<p class="ev-last">最新動態：' + esc(P.last.text) + "</p>" : "";
      return T.page("tb-ev", {
        top: T.top("演化論", P.progress), now: T.now(o), sheet: sheet(P),
        main: water(P) + (ev.hunter ? others(P) : last) + (mp ? mine(P, mp, playing) : "") + (ev.hunter ? "" : others(P)) + report(P) + fc,
        dock: mp ? dock(P, mp, playing) : "",
      });
    },
    click: function (a, v) {
      var P = T.S().party, go = function (x, d) { T.act(x, d || {}); };
      if (a === "sheet") return T.sheet(v);
      if (T.busy()) return;
      if (a === "card") {
        if (P.step === "food") return go("food", { card: v });
        if (ev.hunt) { var i = ev.pay.indexOf(v); if (i >= 0) ev.pay.splice(i, 1); else if (ev.pay.length < ev.hunt.pay) ev.pay.push(v); return rr(); }
        ev.card = ev.card === v ? null : v; ev.mode = "trait"; ev.rep = null; return rr();
      }
      if (a === "mode") { ev.mode = v; ev.rep = null; return rr(); }
      if (a === "cancel") { if (ev.rep) ev.rep = null; else ev.card = null; return rr(); }
      if (a === "newsp") { var c0 = ev.card; ev.card = null; return go("newsp", { card: c0, side: v }); }
      if (a === "put") {
        var s = spOf(P, me(), v), c = ev.card;
        if (ev.mode === "trait" && s && s.traits.length + s.hidden.length >= P.maxTraits) { ev.rep = v; return rr(); }
        ev.card = null; return go(ev.mode, { card: c, sp: v });
      }
      if (a === "rep") { var d = { card: ev.card, sp: ev.rep, replace: v }; ev.card = null; ev.rep = null; return go("trait", d); }
      if (a === "done" || a === "undone" || a === "reset" || a === "auto") { ev.card = null; ev.rep = null; return go(a); }
      if (a === "eat") return go("eat", { sp: v });
      if (a === "scrap" || a === "dig" || a === "smart") { var e = { sp: v }; e[a] = 1; return go("eat", e); }
      if (a === "stop") return go("stop", { sp: v });
      if (a === "hunter") { ev.hunter = ev.hunter === v ? null : v; ev.hunt = null; ev.pay = []; T.toTop(); return rr(); }
      if (a === "hunt") {
        var q = v.split("|"), x = (P.targets[ev.hunter] || []).filter(function (y) { return y.o === q[0] && y.t === q[1]; })[0];
        if (x && x.pay) { ev.hunt = x; ev.pay = []; return rr(); }
        var h = ev.hunter; ev.hunter = null; return go("eat", { sp: h, owner: q[0], target: q[1] });
      }
      if (a === "payCancel") { ev.hunt = null; ev.pay = []; return rr(); }
      if (a === "payGo") { var g = { sp: ev.hunter, owner: ev.hunt.o, target: ev.hunt.t, cards: ev.pay.join(",") }; ev.hunter = null; ev.hunt = null; ev.pay = []; return go("eat", g); }
    },
  };
})();
