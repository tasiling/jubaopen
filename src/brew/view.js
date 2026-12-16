// 魔女的佳釀：遊戲畫面（復古版畫版）。主程式 app.js 透過 MK_VIEWS.brew 呼叫
// full(P) 回傳 true 的階段用這裡的全螢幕畫面，其他階段暫時還是舊畫面（逐步替換）
(function () {
  var U = null, B = window.MK_BREW, A = window.MK_BREW_ASSETS, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var sheet = "", sent = "", key = "", loaded = false;
  var COMPACT = 780; // 看得到的高度低於這個值（iPhone 的 Safari 有工具列時），改用比較緊的排法
  function S() { return U.S(); }
  function N(id) { return U.N(id); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 玩家頭像：依座位固定，用五位已有插畫的角色，只是代表玩家，和手上的角色牌無關
  var FACES = ["snake", "alch", "witch", "cutpurse", "warlock"];
  function face(id, size) { var i = 0; S().players.forEach(function (p, j) { if (p.id === id) i = j; }); return B.avatar(FACES[i % 5], size); }

  // 按鈕上的短說明（規則和 party.js 的 WB_ROLES 一致，只是寫得比較短）
  var SHORT = {
    wolf: ["拿 3 份狼血", "拿 1 份狼血"], snake: ["拿 3 份蛇毒", "拿 1 份蛇毒"], herb: ["拿 3 份藥草汁", "拿 1 份藥草汁"],
    alch: ["1 份材料換 5 金塊", "1 份材料換 2 金塊"], fort: ["1 金塊換 2 支試管", "1 金塊換 1 支試管"], assist: ["1 金塊換 3 份材料", "1 金塊換 1 份材料"],
    wizard: ["付材料買銅鍋", "付材料，另加 2 金塊買銅鍋"], witch: ["付材料買鐵鍋", "付材料，另加 2 金塊買鐵鍋"], druid: ["付材料買銀鍋", "付材料，另加 2 金塊買銀鍋"],
    cutpurse: ["每人交 1/3 金塊，湊滿拿金櫃", "這次少交 1 個金塊"], monk: ["每人交 1/4 材料，湊滿拿藥櫃", "這次少交 1 份材料"], warlock: ["施展魔咒書", "拿 1 金塊"],
  };
  function short(P, k, i) { return k === "warlock" && !i ? "施展「" + P.spell.n + "」" : SHORT[k][i]; }

  // ── 共用外框 ──
  function shell(P, title, body) {
    var s = S(), start = s.timerStartsAt || s.now, total = Math.max(1, (s.timerEndsAt || 0) - start);
    var h = '<div class="bw bw-screen' + (innerHeight < COMPACT ? " tight" : "") + (innerHeight < 610 ? " tiny" : "") + '"><div class="bw-head"><button class="bw-menu" data-a="x.sheet" data-v="menu" aria-label="選單"><i></i><i></i><i></i></button><span class="set"><span>第' + P.set + '組</span><i class="bw-vline"></i></span><h2>' + title + '</h2><span class="end"><i class="bw-vline"></i><span>' + B.ravens(P.ravens) + "</span></span></div>" + B.rule();
    h += s.timerEndsAt ? '<div class="bw-timer" data-low="' + s.timerEndsAt + '"><div class="tube"><div class="bed"><i data-ends="' + s.timerEndsAt + '" data-total="' + total + '"></i></div></div><span class="t"><b data-left="' + s.timerEndsAt + '"></b><small>秒</small></span></div>' : "";
    if (navigator.onLine === false) h += '<div class="bw-net">網路中斷，正在重新連線…</div>';
    return h + body + "</div>" + sheetHtml(P);
  }
  function tabs(mid, cls) { return '<div class="bw-turn ' + (cls || "") + '"><button class="bw-link" data-a="x.sheet" data-v="table">桌面</button><span class="m">' + mid + '</span><button class="bw-link" data-a="x.sheet" data-v="players">玩家</button></div>'; }

  // ── 搶角色 ──
  function grab(P) {
    var R0 = P.round, me = S().me, k = R0.role, r = P.roles[k], said = {}, rows = "", mine = null, claims = 0, lostTo = "";
    R0.table.forEach(function (t) { said[t.pid] = t; if (t.kind === "claim") claims++; if (t.pid === me) mine = t; });
    var i0 = P.order.indexOf(R0.leader), ring = P.order.slice(i0).concat(P.order.slice(0, i0));
    // 輪到自己時，自己的位置就是下面兩個大按鈕，上面不重複列
    ring.filter(function (id) { return !(P.mustFollow && id === me); }).forEach(function (id) {
      var t = said[id], now = id === R0.current, hold = t && t.kind === "claim" && id === R0.holder, off = ply(id).connected === false || ply(id).left;
      var st = t ? (hold ? "hold" : t.kind === "claim" ? "lost" : t.kind === "favor" ? "favor" : "pass") : now ? "now" : "wait";
      var say = t ? (t.kind === "claim" ? (id === R0.leader ? "我是" + r.n + (hold ? "！" : "。") : "我才是" + r.n + "！") : t.kind === "favor" ? "就這樣吧。" : "沒有這張牌") : now ? '正在決定<i class="dots"><i></i><i></i><i></i></i>' : "還沒輪到";
      rows += '<div class="bw-call ' + st + '" id="bwc-' + id + "-" + st + '">' + face(id) + '<span class="nm"><b>' + N(id) + "</b>" + (hold ? '<img src="' + A.url("crown") + '" alt="目前持有">' : "") + (off ? "<small>離線</small>" : id === me ? "<small>你</small>" : "") + '</span><i class="bw-vline"></i><span class="say">' + say + (st === "lost" ? "<small>被搶走</small>" : "") + "</span></div>";
    });
    var h = '<div class="bw-stage"><div class="bw-deco" style="--m:url(brew/img/sky-l.webp)"></div><div class="bw-deco r" style="--m:url(brew/img/sky-r.webp)"></div><div class="bw-deco p" style="--m:url(brew/img/plant-l.webp)"></div><div class="bw-deco p r" style="--m:url(brew/img/plant-r.webp)"></div>' +
      '<div class="bw-heroin" id="bwh-' + k + "-" + claims + '">' + B.card(k, { mode: "hero", state: "hot", attrs: 'type="button" data-a="x.sheet" data-v="role" aria-label="' + r.n + '，看能力"' }) + "</div></div>";
    h += '<div class="bw-holder" id="bwo-' + R0.holder + '"><img src="' + A.url("crown") + '" alt=""><span>目前持有者</span><b>' + N(R0.holder) + "</b></div>";
    h += '<div class="bw-calls">' + rows + "</div>";
    if (P.mustFollow) {
      var w = sent === key;
      h += tabs("輪到你了", "me") + '<div class="bw-acts">' + btn("", "claim", w && sentV === "1" ? "送出中" : "我才是" + r.n + "！", short(P, k, 0), w, w && sentV === "1") + btn("teal", "favor", w && sentV === "0" ? "送出中" : "就這樣吧", short(P, k, 1), w, w && sentV === "0") + "</div>";
    } else {
      var has = P.hand.indexOf(k) >= 0, msg = mine && mine.kind === "claim" ? (R0.holder === me ? "角色現在在你手上，後面的人還可以搶走" : "角色被 " + N(R0.holder) + " 搶走了，這輪沒有收穫") : mine && mine.kind === "favor" ? "你讓出了這張，已經拿到小好處" : has ? "你也有這張牌，等一下就輪到你" : "你沒有這張牌，這輪不用回應";
      h += tabs("等 " + N(R0.current) + " 決定") + '<div class="bw-wait' + (mine && mine.kind === "claim" && R0.holder !== me ? " bad" : "") + '"><p>' + msg + "</p>" + (P.hand.length ? '<div class="bw-mini">' + P.hand.map(function (x) { return B.card(x, { mode: "hand", state: x === k ? "hot" : "" }); }).join("") + "</div>" : "") + "</div>";
    }
    return shell(P, "搶角色", '<div class="bw-grab" style="--n:' + (P.order.length - 1) + '">' + h + "</div>" + B.rule() + bar(P));
  }
  var sentV = "";
  function btn(kind, v, label, sub, dis, wait) { return B.btn(kind + (wait ? " wait" : ""), label, sub, 'data-a="x.' + v + '"' + (dis ? " disabled" : "")); }
  function bar(P) { var p = P.players[S().me]; return p ? B.bar({ name: N(S().me), pts: p.pts, res: p.res }) : ""; }

  // ── 抽屜：桌面、玩家、角色能力、選單、規則、紀錄 ──
  function cost(T, R) { // 需要的材料，以及還缺什麼
    var lack = []; ["r", "w", "g"].forEach(function (c) { if (R && T[c] > R[c]) lack.push(A.res[c][1] + " " + (T[c] - R[c])); });
    return '<span class="cost">' + ["r", "w", "g"].map(function (c) { return T[c] ? B.res(c, T[c]) : ""; }).join("") + "</span>" + (R ? '<small class="' + (lack.length ? "no" : "ok") + '">' + (lack.length ? "缺 " + lack.join("、") : "材料足夠") + "</small>" : "");
  }
  function rv(T) { return T.raven ? '<img class="rv" src="' + A.url("raven-sit") + '" alt="有烏鴉，買走後烏鴉加 1">' : ""; }
  function tableSheet(P) {
    var R = (P.players[S().me] || {}).res, h = '<div class="bw-pots">';
    [["copper", "pot-copper"], ["iron", "pot-iron"], ["silver", "pot-silver"]].forEach(function (q) {
      var t = P.tops[q[0]], T = t.top;
      h += '<div class="bw-prop' + (T ? "" : " out") + '"><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T ? rv(T) : '<i class="stamp">賣完了</i>') + "</span><b>" + P.stackNames[q[0]] + "</b>" + (T ? '<span class="pt">' + T.pts + " 分<small>剩 " + t.left + "</small></span>" + cost(T, R) : "") + "</div>";
    });
    h += "</div>" + B.rule() + '<div class="bw-vaults">';
    [["gold", "chest"], ["ing", "cabinet"]].forEach(function (q) {
      var t = P.tops[q[0]], T = t.top, I = P.pool.ing, have = q[0] === "gold" ? P.pool.gold : I.r + I.w + I.g;
      h += '<div class="bw-prop v' + (T ? "" : " out") + '"><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T ? rv(T) : '<i class="stamp">拿光了</i>') + "</span><span><b>" + P.stackNames[q[0]] + "</b>" + (T ? '<span class="pt">' + T.pts + ' 分</span><span class="have">' + have + " / " + T.need + (q[0] === "gold" ? " 金塊" : " 份") + "</span><small>還差 " + (T.need - have) + "</small>" : "") + "</span></div>";
    });
    return h + "</div>" + B.rule() + '<div class="bw-prop v book"><span class="pic"><img src="' + A.url("spellbook") + '" alt=""></span><span><b>' + U.esc(P.spell.n) + "</b><p>" + U.esc(P.spell.d) + "</p></span></div>";
  }
  function playersSheet(P) {
    return P.order.map(function (id) {
      var p = P.players[id], q = ply(id), n = {}, rvn = 0; p.cards.forEach(function (c) { n[c.t] = (n[c.t] || 0) + 1; if (c.raven) rvn++; });
      return '<div class="bw-who">' + face(id, 46) + '<div class="id"><b>' + N(id) + "</b>" + (id === S().me ? "<small>你</small>" : q.connected === false || q.left ? "<small>離線</small>" : "") + '<span class="pt">' + p.pts + " 分</span></div><div class=\"rs\">" + ["r", "w", "g", "gold", "vial"].map(function (k) { return B.res(k, p.res[k]); }).join("") + '</div><div class="ex">手牌 ' + p.hand + " 張・收集到 " + p.cards.length + " 張藥水" + (rvn ? "・烏鴉 " + rvn : "") + "</div></div>";
    }).join(B.rule());
  }
  function menuSheet() {
    var s = S(), host = s.hostId === s.me;
    return '<div class="bw-room">房號<b>' + U.esc(s.code) + '</b></div><div class="bw-list"><button data-a="x.sheet" data-v="rules">遊戲規則</button><button data-a="x.sheet" data-v="log">對局紀錄</button>' + (host ? '<button data-a="x.sheet" data-v="abort">結束這一局</button>' : "") + '<button data-a="x.sheet" data-v="leave">離開房間</button></div><div class="bw-vol">' + U.vol() + "</div>";
  }
  function rulesSheet() {
    var R = (window.MK_RULES || {}).brew || {}, li = function (x) { return "<li>" + U.esc(x) + "</li>"; };
    return '<p class="lead">' + U.esc(R.intro || "") + "</p><ol>" + (R.how || []).map(li).join("") + "</ol><h4>怎麼贏</h4><ul>" + (R.win || []).map(li).join("") + "</ul>";
  }
  function ask(t, d, a, yes) { return '<p class="lead">' + d + '</p><div class="bw-acts side">' + B.btn("slim", "繼續玩", "", 'data-a="x.sheet" data-v=""') + B.btn("slim teal", yes, "", 'data-a="' + a + '"') + "</div>"; }
  function sheetHtml(P) {
    if (!sheet) return "";
    var k = P.round && P.round.role, T = { table: "桌面", players: "所有玩家", menu: "選單", rules: "遊戲規則", log: "對局紀錄", abort: "要結束這一局嗎？", leave: "要離開房間嗎？", role: k ? P.roles[k].n : "" }[sheet], b = "";
    if (sheet === "table") b = tableSheet(P); else if (sheet === "players") b = playersSheet(P); else if (sheet === "menu") b = menuSheet(); else if (sheet === "rules") b = rulesSheet();
    else if (sheet === "log") b = '<div class="bw-log">' + S().log.slice().reverse().map(function (l) { return "<div>" + U.esc(l.text) + "</div>"; }).join("") + "</div>";
    else if (sheet === "abort") b = ask("", "大家會一起回到等待室，這一局不算結果。", "abortYes", "結束"); else if (sheet === "leave") b = ask("", "之後用這台裝置輸入房號 " + U.esc(S().code) + "，可以回到這一局。", "leaveYes", "離開");
    else if (sheet === "role" && k) b = B.preview(k, [P.roles[k].full, P.roles[k].fav]);
    return '<div class="bw bw-layer" id="bwlayer"><button class="veil" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="bw-drawer" id="bwd-' + sheet + '" role="dialog" aria-label="' + T + '"><div class="dh"><h3>' + T + '</h3><button class="bw-link" data-a="x.sheet" data-v="">關閉</button></div><div class="db">' + b + "</div></div></div>";
  }

  V.brew = {
    full: function (P) { return P.step === "follow"; },
    view: function (P) {
      U = window.MK_UI;
      if (!loaded) { loaded = true; A.preload(["crown", "raven-full", "raven-line", "frame-card", "btn-gold", "btn-teal"].concat(Object.keys(A.res).map(function (k) { return A.res[k][0]; }))); Object.keys(A.roles).forEach(function (k) { var u = A.role(k, "s"); if (u) new Image().src = u; }); }
      var R0 = P.round, nk = P.set + "|" + P.step + "|" + (R0 ? R0.role + "|" + R0.table.length : "") + "|" + (P.mustFollow ? 1 : 0);
      if (nk !== key) { if (P.mustFollow && sheet !== "leave" && sheet !== "abort") sheet = ""; key = nk; sent = ""; } // 輪到自己時收起抽屜，按鈕才不會被蓋住
      return grab(P);
    },
    reset: function () { sheet = ""; sent = ""; key = ""; },
    click: function (a, v) {
      if (a === "sheet") { sheet = v || ""; return U.render(); }
      if ((a === "claim" || a === "favor") && sent !== key) {
        var k0 = key; sent = key; sentV = a === "claim" ? "1" : "0"; U.send("follow", { claim: a === "claim" }); U.render();
        setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.render(); } }, 6000); // 太久沒有回應就讓人再按一次
      }
    },
  };
  ["online", "offline", "resize"].forEach(function (e) { window.addEventListener(e, function () { if (e === "resize") setH(); if (U && document.body.classList.contains("bw-on")) U.render(); }); });
  function setH() { document.documentElement.style.setProperty("--bwh", window.innerHeight + "px"); }
  setH();
})();
