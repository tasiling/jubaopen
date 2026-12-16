// 風聲：遊戲畫面。版面零件在 kit.js，規則和倒數都以房主的引擎（fengsheng.js）為準，這裡只負責顯示和送出動作
(function () {
  var T = window.MK_TB, U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {}), esc = T.esc, GI = U.GI, btn = T.btn;
  var fs = { card: null, need: null, tailor: [], intro: null, pass: null };
  var FC = { R: "#ff5c78", B: "#5f97ff", K: "#9aa0bb", G: "#c48bff" }, IDS = ["R", "B", "G"], IDN = { R: "紅方", B: "藍方", G: "神秘人" }, MIC = { mi: "e-lock", zhi: "e-point", wen: "e-letter" };
  var RAIL = ["出牌", "傳情報", "收下"];
  // 技能類型：要自己按、把牌當別的牌用、傳情報時用、自動發動
  var SKT = { pianist: "btn", tailor: "btn", priest: "btn", blackcat: "as", captain: "as", gardener: "as", decoder: "as", chief: "as", postman: "send", driver: "send", doctor: "auto", dancer: "auto", nightingale: "auto", shopkeeper: "auto", reporter: "auto", butler: "auto", student: "auto", actress: "auto" };
  var SKN = { btn: "按按鈕使用", as: "把手牌當別的牌用", send: "傳情報時使用", auto: "自動發動" }, WHEN = { turn: "你的回合", mine: "情報在你面前", flow: "情報在別人面前", pass: "情報傳遞中" };
  function me() { return T.S().me; }
  function rr() { T.ui().render(); }
  function N(P, p) { return p === me() ? "你" : esc(P.names[p] || "?"); }
  function who2(P, id) { return P.idName[id] + (id === "G" ? "" : "（" + IDN[id] + "）"); }
  function cnt(X, c) { return X.intel.filter(function (x) { return x.c === c; }).length; }
  function as(P, card, f) { // 這張手牌現在能不能當 f 用（含角色技能）
    if (card.f === f) return true;
    var M = P.me, ch = M.char, t = M.turnNo, u = M.used || {};
    if (f === "grab" && ch === "blackcat" && card.c === "K" && u.blackcat !== t) return true;
    if (f === "back" && ch === "captain" && u.captain !== t) return true;
    if (f === "skip" && ch === "gardener" && card.c !== "K" && u.gardener !== t) return true;
    if (ch === "decoder" && ((f === "deny" && card.f === "peek") || (f === "peek" && card.f === "deny"))) return true;
    if (f === "lock" && ch === "chief" && u.chief !== t) return true;
    return false;
  }
  function idsIn(P) { return IDS.filter(function (id, i) { return !P.split || P.split[i] > 0; }); }
  function guess(pe, res, P) { return idsIn(P).filter(function (id) { return (pe.charAt(IDS.indexOf(id)) === "d") === (res === "draw"); }).map(function (id) { return IDN[id]; }).join("或"); }
  function peHtml(pe, P) { return '<small class="fs-pe">' + idsIn(P).map(function (id) { var d = pe.charAt(IDS.indexOf(id)) === "d"; return '<i class="' + (d ? "d" : "x") + '">' + IDN[id].charAt(0) + (d ? "摸" : "棄") + "</i>"; }).join("") + "</small>"; }
  function cardHtml(P, c, attrs, cls) {
    return '<button type="button" class="fs-card c' + c.c + " " + (cls || "") + '"' + (attrs || " disabled") + '><span class="m">' + GI(MIC[c.m], "e") + P.methodName[c.m] + "</span><b>" + esc(P.funcs[c.f].n) + "</b>" + (c.pe ? peHtml(c.pe, P) : "") + "<em>" + P.colName[c.c] + "</em></button>";
  }
  function nerve(n, max) { var t = ""; for (var i = 0; i < (max || 4); i++) t += '<i class="' + (i < n ? "on" : "") + '"></i>'; return '<span class="fs-nv" role="img" aria-label="膽量 ' + n + ' 點">' + t + "</span>"; }
  function pips(X) { return X.intel.length ? '<span class="fs-intel">' + ["R", "B", "K"].map(function (c) { var k = cnt(X, c), t = ""; for (var i = 0; i < k; i++) t += '<i class="c' + c + '"></i>'; return t; }).join("") + "</span>" : '<span class="fs-intel none">還沒有情報</span>'; }
  function skills(c, k) {
    return '<div class="fs-sk"><b>「' + esc(c.s) + "」</b><em>" + SKN[SKT[k]] + "</em><p>" + esc(c.d) + '</p></div><div class="fs-sk u"><b>絕招「' + esc(c.u.n) + "」</b><em>" + c.u.c + " 點膽量・" + WHEN[c.u.w] + "</em><p>" + esc(c.u.d) + "</p></div>";
  }

  // ── 情報接下來會經過誰 ──
  function nextOf(P, p, dir) { var o = P.order, i = o.indexOf(p), n = 0; do { i = (i + dir + o.length) % o.length; } while (n++ < 9 && (!P.players[o[i]].alive || (o[i] === P.ban && P.order.filter(function (x) { return P.players[x].alive; }).length > 2))); return o[i]; }
  function route(P) {
    var F = P.flow, L = [], p = F.at, n = 0;
    if (p === F.from) return L;
    while (n++ < 8) { p = F.m === "zhi" ? F.from : nextOf(P, p, F.dir); L.push(p); if (p === F.from) break; }
    return L;
  }

  // ── 現在能做什麼 ──  main 是一定要選的大按鈕，more 是可以不按的小按鈕
  function options(P) {
    var Me = P.me, M = me(), F = P.flow, H = Me.hand, u = Me.used || {}, t = Me.turnNo, pd = P.pend, out = { main: [], more: [], use: [], hot: 0 }, UL = Me.ult || {}, mine = P.step === "play" && P.turn === M;
    function quick(f, label, sub) { // 手上有能用的牌：直接變成按鈕；只有靠技能轉換時，標出技能名稱
      var real = H.filter(function (c) { return c.f === f; }), conv = H.filter(function (c) { return c.f !== f && as(P, c, f); });
      if (!real.length && !conv.length) return;
      out.use.push(f); if (f !== "burn") out.hot++; // 燒毀隨時能用，不算「現在要把握的機會」
      if (real.length) out.more.push(btn("use", label, f, "fn", false, sub));
      if (conv.length) out.more.push(btn("asMode", "「" + esc(P.chars[Me.char].s) + "」", f, "sk", false, (Me.char === "captain" || Me.char === "chief" ? "任一張牌" : Me.char === "blackcat" ? "黑色牌" : Me.char === "gardener" ? "紅藍牌" : "【" + P.funcs[conv[0].f].n + "】") + "當" + label));
    }
    var fakes = P.order.some(function (p) { return P.players[p].alive && cnt(P.players[p], "K"); });
    if (mine) {
      quick("probe", "試探", "查身分"); if (!P.lockT) quick("lock", "鎖定", "逼他收"); quick("rumor", "真偽莫辨", "大家挑牌"); if (fakes) quick("burn", "燒毀", "燒假情報");
      if (Me.char === "tailor" && u.tailor !== t && H.length >= 2 && fakes) out.more.push(btn("tailorMode", "「縫補」", null, "sk", false, "棄 2 張燒假情報"));
      if (Me.char === "priest" && u.priest !== t && P.order.some(function (p) { return p !== M && P.players[p].alive && P.players[p].hand > H.length; })) out.more.push(btn("priestMode", "「告解」", null, "sk", false, "拿別人 1 張"));
    }
    if (P.step === "pass" && F) {
      if (F.at === M) {
        var c = F.card ? F.card.c : null, X = P.players[M], n = c ? cnt(X, c) + 1 : 0, nx = route(P)[0];
        var sub = !c ? "放到你面前" : c === "K" ? (n >= 3 ? "第 3 張，會死亡！" : "假情報變成 " + n + " 張") : c === Me.id ? (n >= 3 ? "收下就獲勝！" : P.colName[c] + "變成 " + n + " 張") : P.colName[c] + "變成 " + n + " 張";
        // 已經決定、在等別人確認的時候，只留「改成另一個」
        if (F.hold !== "accept") out.main.push(btn("accept", F.hold ? "改成接收" : "接收", null, F.hold ? "line" : c === "K" ? "bad" : "go", false, sub));
        if (!F.forced && F.hold !== "decline") out.main.push(btn("decline", F.hold ? "改成不收" : "不收", null, "line", false, "傳給" + N(P, nx)));
        if (Me.char === "pianist" && u.pianist !== t && !F.card && F.m === "mi" && H.length) out.more.push(btn("listen", "「辨音」", null, "sk", false, "棄 1 張偷看"));
        if (!F.card) quick("peek", "破譯", "偷看內容");
        if (F.m !== "zhi" && !F.seal && P.lockT !== M && F.from !== M) quick("back", "退回", "反方向傳");
      } else {
        if (P.turn !== M && P.ban !== M && !F.seal) quick("grab", "截獲", "搶過來收下");
        if (F.m !== "zhi" && !F.seal && F.at !== F.from && F.at !== P.lockT && !F.forced) quick("skip", "調虎離山", "讓他不能收");
      }
      if (fakes) quick("burn", "燒毀", "燒假情報");
    }
    if (P.step === "counter" && pd && pd.lastBy !== M) {
      var dc = H.filter(function (x) { return as(P, x, "deny"); })[0];
      if (dc) { out.use.push("deny"); out.main.push('<button type="button" class="tbb go" data-a="x.denyQuick" data-v="' + dc.id + '"><span>' + (dc.f === "deny" ? "打出【識破】" : "「拆封」：當【識破】") + "</span><small>" + (pd.denies % 2 ? "讓它恢復生效" : "讓它失效") + "</small></button>"); if (pd.no) out.main = []; else out.main.push(btn("nodeny", "不識破", null, "line", false, "馬上繼續")); }
    }
    if (P.step === "rescue" && P.rescue.doc === M) out.main.push(btn("rescue", "急救！", "1", "go", false, "燒掉那張假情報"), btn("rescue", "不救", "0", "line"));
    if (F && F.let && F.at !== M && P.step === "pass") out.hot = -9; // 已經說過不插手
    if (UL.ok) { var uB = P.chars[Me.char].u; out.hot++; out.more.push(btn("ultGo", "「" + esc(uB.n) + "」", null, "ult", false, "絕招・" + uB.c + " 點膽量")); }
    if (P.step === "pass" && F && F.at !== M && out.hot > 0) {
      var far = F.m !== "zhi" && !F.forced;
      out.main.push(btn("letgo", "不插手", null, "line", false, far ? "看下一位再說" : "馬上繼續")); if (far) out.main.push(btn("letgo", "整份不管", "all", "line", false, "這份不再問我"));
    }
    return out;
  }

  // ── 最上面那句話 ──
  function say(P, O) {
    var M = me(), Me = P.me, F = P.flow, pd = P.pend, need = fs.need, o = { rail: RAIL, i: 0, st: "wait", title: "", sub: "" }, tn = N(P, P.turn);
    function tgt(k) { return { zhi: ["這張情報要傳給誰？", "點上面亮起來的玩家"], probe: ["要試探誰？", "看他摸牌還是棄牌，推理他的身分"], lock: ["要鎖定誰？", "這回合情報傳到他面前，他一定要收"], priest: ["要拿誰的牌？", "手牌比你多的人才能選"] }[k]; }
    if (!Me || !Me.alive) { o.tag = Me ? "你出局了" : "觀戰中"; }
    if (P.step === "pick") {
      o.rail = []; if (Me && Me.opts) { o.st = "go"; o.title = "挑一個角色"; o.sub = "先看你的身分，再選哪個技能比較好用"; } else { o.title = "等大家挑角色"; o.sub = "都選好就開始"; }
      return o;
    }
    if (P.step === "play") {
      o.i = 0;
      if (P.turn === M) {
        o.st = "go"; o.title = "選一張手牌，當情報傳出去"; o.sub = O.more.length ? "想先用功能牌或技能也可以，按下面的小按鈕" : "每回合一定要傳出一張";
        if (fs.card) { o.i = 1; o.title = "這張要怎麼用？"; o.sub = "按下面的按鈕決定"; }
      } else { o.title = tn + "正在出牌"; o.sub = P.ban === M ? "這回合你不能接收情報" : P.lockT === M ? "你被鎖定了：情報傳到你面前，一定要收" : "等他把情報傳出來"; if (O.hot > 0) { o.st = "may"; o.sub = (P.lockT === M ? "你被鎖定了。" : "") + "你現在也能用下面的按鈕"; } }
    }
    if (P.step === "pass" && F) {
      o.i = F.at === F.from || F.forced ? 2 : 1;
      var c = F.card ? F.card.c : null, n;
      if (F.at === M && F.hold) { o.title = F.hold === "accept" ? "你決定接收" : "你決定不收"; o.tag = "等大家確認"; o.sub = "等其他人看要不要插手" + (F.forced ? "" : "，現在還可以改"); }
      else if (F.at === M) {
        o.st = "go"; n = c ? cnt(P.players[M], c) : 0;
        var end = c === "K" && n === 2 ? "會死亡" : c && c === Me.id && n === 2 ? "就獲勝" : "";
        o.title = end ? (F.forced ? "這份一定要收，收下" : "收下這張") + end + "！" : F.forced ? "這份情報你一定要收" : c ? "是" + (c === "K" ? "假情報" : P.colName[c] + "情報") + "，要收嗎？" : "看不到內容，要收嗎？";
        o.sub = F.forced ? (F.at === F.from ? "繞了一圈沒人收，回到你這裡" : "你被鎖定或被技能指定了") : c === "K" ? n === 2 ? "你已經有 2 張假情報" : "收滿 3 張會死亡，你已經有 " + n + " 張" : c ? (c === Me.id ? (n === 2 ? "你已經有 2 張" + P.colName[c] : "是你要的顏色") : Me.id === "G" ? "看看對你的任務有沒有幫助" : "不是你的顏色，但收下可以不讓別人拿到") : "可能是假情報。想想" + N(P, F.from) + "為什麼傳給你";
      } else {
        var r = route(P), who = N(P, F.at);
        o.title = "情報在" + who + "面前"; o.sub = F.forced ? who + "一定要收" : P.lockT === M && r.indexOf(M) >= 0 ? "傳到你面前的話，你一定要收（被鎖定）" : r[0] === M ? who + "不收的話，就輪到你決定" : who + "正在決定要不要收"; if (F.held) o.sub = who + "已經決定了，等大家確認要不要插手";
        if (O.hot > 0) { o.st = "may"; o.sub = F.held ? who + "已經決定了。你要插手嗎？" : o.sub + "。要插手嗎？"; }
      }
    }
    if (P.step === "counter" && pd) {
      var fn = "【" + esc(P.funcs[pd.f].n) + "】", off = pd.denies % 2; o.i = P.flow ? 1 : 0;
      o.title = N(P, pd.by) + "對" + (pd.t ? N(P, pd.t) : "大家") + "用" + fn; if (!pd.t) o.title = N(P, pd.by) + "用了" + fn;
      o.sub = off ? "已經被識破，目前失效" : pd.denies ? "識破又被識破，目前有效" : "幾秒後生效";
      if (O.main.length) { o.st = pd.t === M && !off ? "go" : "may"; if (pd.t === M && !off) o.tag = "針對你"; o.sub += "。要用【識破】就現在"; } else if (pd.lastBy !== M) o.sub += pd.no ? "。你選了不識破" : "。你沒有【識破】";
    }
    if (P.step === "rumor" && P.rumor) { o.st = P.rumor.who === M ? "go" : "wait"; o.title = P.rumor.who === M ? "挑一張，收到自己面前" : "等" + N(P, P.rumor.who) + "挑牌"; o.sub = "真偽莫辨：每個人都要挑一張當情報收下"; }
    if (P.step === "rescue" && P.rescue) { o.i = 2; o.st = P.rescue.doc === M ? "go" : "wait"; o.title = N(P, P.rescue.p) + "收到第 3 張假情報！"; o.sub = P.rescue.doc === M ? "要用急救救他嗎？" : "醫生正在決定要不要救"; }
    if (P.step === "look" && P.look) { o.st = P.look.by === M ? "go" : "wait"; o.title = P.look.by === M ? "挑一張牌拿走" : N(P, P.look.by) + "正在看" + N(P, P.look.t) + "的手牌"; o.sub = P.look.by === M ? "這是" + N(P, P.look.t) + "的全部手牌" : ""; }
    if (P.step === "after") { o.i = 2; o.title = "情報收下了"; o.sub = "接著換下一位"; }
    if (need) {
      var g = tgt(need.k); if (g) { o.title = g[0]; o.sub = g[1]; }
      if (need.k === "as") { o.title = "選一張亮起來的手牌"; o.sub = "會當成【" + esc(P.funcs[need.f].n) + "】使用"; }
      if (need.k === "pickCard") { o.title = "要用哪一張【" + esc(P.funcs[need.f].n) + "】？"; o.sub = "用掉的牌會進棄牌堆，留下你比較想傳的顏色"; }
      if (need.k === "burn") { o.title = "要燒掉誰的假情報？"; o.sub = "按下面的按鈕選"; }
      if (need.k === "tailor") { o.title = fs.tailor.length < 2 ? "選 2 張要棄掉的手牌" : "要燒掉誰的假情報？"; o.sub = fs.tailor.length < 2 ? "已選 " + fs.tailor.length + " 張" : "按下面的按鈕選"; }
      if (need.k === "ult") { var st = need.p[need.i], uc = P.chars[Me.char].u; o.title = { card: "選一張手牌來交換", cardK: "選一張黑色手牌", target: "絕招「" + esc(uc.n) + "」要對誰用？", fac: "你猜" + (need.got.target ? N(P, need.got.target) : "他") + "是哪個身分？", intel: "要選哪一張情報？" }[st] || "確定要用絕招「" + esc(uc.n) + "」嗎？"; o.sub = esc(uc.d); }
      o.st = "go"; o.tag = "選目標"; if (/^(as|pickCard|tailor)$/.test(need.k)) o.tag = "選手牌"; if (need.k === "ult") o.tag = "絕招";
    }
    return o;
  }

  // ── 中間的牌桌 ──
  function seats(P) {
    var M = me(), i0 = Math.max(0, P.order.indexOf(M)), L = P.order.slice(i0).concat(P.order.slice(0, i0)).filter(function (p) { return p !== M; }), F = P.flow, pd = P.pend, need = fs.need, UL = (P.me && P.me.ult) || {};
    var tg = need && (need.k === "zhi" || need.k === "probe" || need.k === "lock" || need.k === "priest" || (need.k === "ult" && need.p[need.i] === "target"));
    return '<div class="fs-seats n' + L.length + (tg ? " tg" : "") + '">' + L.map(function (p) {
      var X = P.players[p], c = X.char && P.chars[X.char], can = tg && X.alive && (need.k === "ult" ? (UL.targets || []).indexOf(p) >= 0 : !(need.k === "priest" && X.hand <= P.me.hand.length) && !((need.k === "zhi" || need.k === "lock") && P.ban === p));
      var st = !X.alive ? "出局" : can ? "點他" : pd && pd.t === p ? "被指定" : F && F.at === p ? "情報在這" : P.lockT === p ? "被鎖定" : P.ban === p ? "不能收" : F && F.from === p ? "傳出情報" : P.turn === p && P.step !== "pick" ? "他的回合" : "";
      var cls = !X.alive ? "dead" : can ? "can" : (F && F.at === p ? "at " : "") + (P.turn === p && P.step !== "pick" ? "turn " : "") + (pd && pd.t === p ? "hit " : "") + (tg ? "off" : "");
      return '<button type="button" class="fs-seat ' + cls + '" data-a="x.' + (can ? "tgt" : "sheet") + '" data-v="' + (can ? p : "who:" + p) + '"><span class="nm">' + N(P, p) + "</span>" + (X.id ? '<span class="fid" style="color:' + FC[X.id] + '">' + P.idName[X.id] + "</span>" : '<span class="ch">' + (c ? esc(c.n) : "挑角色中") + (X.tp ? "・" + esc(X.tp.n) : "") + "</span>") +
        pips(X) + '<span class="hn">手牌 ' + X.hand + nerve(X.nerve || 0, P.nerveMax) + "</span>" + (st ? '<span class="st">' + st + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  }
  function feed(P, n) {
    var L = (P.feed || []).slice().reverse().filter(function (e) { return e.kind !== "turn"; }).slice(0, n);
    return L.length ? '<div class="fs-feed">' + L.map(function (e, i) { return '<p class="k-' + (e.kind || "x") + (i ? "" : " new") + '">' + esc(e.text) + "</p>"; }).join("") + "</div>" : "";
  }
  // 正在發生的事（情報、剛打出的牌、要挑的牌）永遠放在最上面那句話的正下方
  function stage(P) {
    var F = P.flow, pd = P.pend, M = me(), h = "";
    if (P.look && P.look.hand) return '<div class="fs-row">' + P.look.hand.map(function (c) { return cardHtml(P, c, ' data-a="x.lookTake" data-v="' + c.id + '"', "lit"); }).join("") + "</div>";
    if (P.rumor) return '<div class="fs-row">' + P.rumor.cards.map(function (c) { return cardHtml(P, c, P.rumor.who === M ? ' data-a="x.rumor" data-v="' + c.id + '"' : "", P.rumor.who === M ? "lit" : ""); }).join("") + "</div>";
    if (pd) h = '<div class="fs-ev"><span class="fs-fn c' + pd.card.c + (pd.denies % 2 ? " off" : "") + '">' + esc(P.funcs[pd.f].n) + "</span><div><b>" + N(P, pd.by) + (pd.t ? " → " + N(P, pd.t) : "") + "</b><p>" + esc(pd.t === M ? P.funcs[pd.f].s.replace(/他/g, "你") : P.funcs[pd.f].s) + "</p></div></div>";
    else if (F) {
      var r = route(P);
      h = '<div class="fs-ev fs-flow">' + (F.card ? cardHtml(P, F.card) : '<div class="fs-card back"><span class="m">' + GI(MIC[F.m], "e") + P.methodName[F.m] + "</span><b>？</b><em>看不到內容</em></div>") +
        "<div><b>" + N(P, F.from) + "傳出的" + P.methodName[F.m] + (F.seal ? "（掛號信）" : "") + (F.open && F.m !== "wen" ? "（已經翻開）" : "") + '</b><div class="fs-route"><span class="now">' + N(P, F.at) + "</span>" + (F.forced ? "<em>一定要收</em>" : routeHtml(P, r)) + "</div></div></div>";
    }
    else if (P.take) { // 上一份情報是誰收下的、內容是什麼
      var tk = P.take; h = '<div class="fs-ev fs-take">' + cardHtml(P, tk.card) + "<div><small>剛剛的結果</small><b>" + N(P, tk.by) + "收下了" + (tk.from === tk.by ? "自己" : N(P, tk.from)) + "傳的情報</b><p>是" + (tk.card.c === "K" ? "假情報" : P.colName[tk.card.c] + "情報") + "，現在有 " + cnt(P.players[tk.by], tk.card.c) + " 張</p></div></div>";
    }
    if (P.ultShow) { var Us = P.ultShow; h += '<div class="fs-note u">' + GI("e-sparkles", "e") + "<p><b>" + N(P, Us.by) + "的絕招「" + esc(P.chars[Us.ch].u.n) + "」</b>" + esc(Us.text) + "</p></div>"; }
    if (P.probeShow) { var ps = P.probeShow, bt = P.players[ps.t] && P.players[ps.t].char === "butler"; h += '<div class="fs-note">' + GI("e-question", "e") + "<p>" + (ps.by === M ? "<b>試探結果</b>" + N(P, ps.t) + (ps.res === "draw" ? "摸牌" : "棄牌") + (bt ? "，但他是管家，看不出身分" : "，所以他是<b>" + guess(ps.pe, ps.res, P) + "</b>") : "<b>試探結果</b>" + N(P, ps.t) + (ps.res === "draw" ? "摸了 1 張牌" : "棄了 1 張牌")) + "</p></div>"; }
    return h;
  }

  function routeHtml(P, r) { // 人多時只列接下來兩位、你自己、最後一定要收的人
    var M = me(), L = r.filter(function (p, i) { return r.length < 5 || i < 2 || p === M || i === r.length - 1; });
    return L.map(function (p, i) { return "<i>" + (i && r[r.indexOf(p) - 1] !== L[i - 1] ? "…" : "不收") + "</i><span" + (p === M ? ' class="me"' : "") + ">" + N(P, p) + (p === P.flow.from ? "一定收" : "") + "</span>"; }).join("");
  }
  function board(P) {
    var h = stage(P), tg = fs.need && /^(zhi|probe|lock|priest|ult)$/.test(fs.need.k), F = P.flow;
    return (tg ? seats(P) + h : h + seats(P)) + (F && F.at === me() ? "" : feed(P, h ? 2 : P.me && P.me.alive ? 4 : 8)); // 正在考慮要不要收：不放別的字
  }

  // ── 最下面：我的狀態、按鈕、手牌 ──
  function strip(P) {
    var Me = P.me, X = P.players[me()], t = "";
    function bar(c, n) { var s = ""; for (var i = 0; i < 3; i++) s += '<i class="' + (i < n ? "c" + c : "") + '"></i>'; return '<span class="fs-intel">' + s + "</span>"; }
    if (Me.id === "G") t = '<span class="g pg">' + esc(Me.prog || (Me.missionInfo || {}).n || "") + '</span><span class="g ct">' + ["R", "B", "K"].map(function (c) { var k = cnt(X, c); return k ? '<i class="c' + c + '">' + (c === "R" ? "紅" : c === "B" ? "藍" : "假") + k + "</i>" : ""; }).join("") + "</span>";
    else t = '<span class="g">' + P.colName[Me.id] + bar(Me.id, cnt(X, Me.id)) + '</span><span class="g">假' + bar("K", cnt(X, "K")) + "</span>" + (cnt(X, Me.id === "R" ? "B" : "R") ? '<span class="g">' + (Me.id === "R" ? "藍" : "紅") + cnt(X, Me.id === "R" ? "B" : "R") + "</span>" : "");
    return '<button type="button" class="fs-me" data-a="x.sheet" data-v="me" style="--fc:' + FC[Me.id] + '"><b>' + IDN[Me.id] + (X.open ? "・已公開" : "") + "</b>" + t + '<span class="g"><s>膽量</s>' + nerve(Me.nerve || 0, P.nerveMax) + '</span><u>技能</u></button>';
  }
  function cardPanel(P, card, O) { // 點了一張手牌：說明＋能做的事
    var M = me(), b = "", F = P.flow, fn = P.funcs[card.f], mine = P.step === "play" && P.turn === M;
    if (mine) {
      if (card.m === "zhi") b += btn("sendZhi", "當情報傳出去", null, "go", false, "直達：選一個人");
      else { b += btn("sendGo", "當情報傳出去", null, "go", false, P.methodName[card.m] + "：先傳給" + N(P, nextOf(P, M, 1))); if (P.me.char === "driver") b += btn("sendBack", "反方向傳", null, "sk", false, "先傳給" + N(P, nextOf(P, M, -1))); if (P.me.char === "postman") b += btn("sendZhi", "改成直達", null, "sk", false, "選一個人"); }
    }
    ["probe", "lock", "rumor", "burn", "peek", "back", "grab", "skip", "deny"].forEach(function (f) { if (O.use.indexOf(f) >= 0 && as(P, card, f)) b += btn("play1", "打出【" + esc(P.funcs[f].n) + "】", f, mine ? "fn" : "go"); });
    return '<div class="fs-cp"><p><b>' + esc(fn.n) + "</b>" + esc(fn.s || fn.d) + "</p><p class=\"k\">當情報傳：" + P.colName[card.c] + "，用" + P.methodName[card.m] + (card.m === "mi" ? "（別人看不到內容）" : card.m === "zhi" ? "（直接給一個人，看不到內容）" : "（大家看得到內容）") + '</p><div class="tb-acts">' + (b || '<span class="no">現在不能用這張</span>') + btn("cancel", "返回", null, "line sm") + "</div></div>";
  }
  function dock(P, O) {
    var Me = P.me, M = me(), need = fs.need, h = "", H = Me.hand, card = fs.card && H.filter(function (c) { return c.id === fs.card; })[0], UL = Me.ult || {}, b = "";
    if (!Me.alive) return strip(P) + '<p class="fs-out">你已經出局，可以繼續看大家玩。</p>';
    h += strip(P);
    if (need) {
      if (need.k === "burn" || (need.k === "tailor" && fs.tailor.length === 2)) b = P.order.filter(function (p) { return P.players[p].alive && cnt(P.players[p], "K"); }).map(function (p) { var k = P.players[p].intel.filter(function (c) { return c.c === "K"; })[0]; return btn("burnGo", N(P, p), p + ":" + k.id, p === M ? "go" : "fn", false, "假情報 " + cnt(P.players[p], "K") + " 張"); }).join("");
      if (need.k === "ult") {
        var st = need.p[need.i];
        if (st === "fac") b = idsIn(P).map(function (id) { return btn("ultFac", P.idName[id], id, "fn"); }).join("");
        if (st === "intel") { var seen = {}; b = (UL.intel || []).filter(function (x) { var k = x.p + x.c; return seen[k] ? false : (seen[k] = 1); }).map(function (x) { return btn("ultIntel", N(P, x.p), x.id, "fn", false, P.colName[x.c] + " " + cnt(P.players[x.p], x.c) + " 張"); }).join(""); }
        if (st === "target" && (UL.targets || []).indexOf(M) >= 0) b = btn("tgt", "移到我面前", M, "fn");
        if (!st) b = btn("ultSend", "確定使用", null, "ult", false, "花 " + P.chars[Me.char].u.c + " 點膽量");
      }
      h += '<div class="tb-acts need">' + b + btn("cancel", "取消", null, "line") + "</div>";
    } else if (card && P.step !== "pick") h += cardPanel(P, card, O);
    else {
      var cut = P.step === "pass" && P.flow && P.flow.at !== M && O.hot > 0; // 可以插手：出牌的按鈕放前面，「不插手」在下面
      var big = O.main.length ? '<div class="tb-acts' + (cut ? "" : " big") + '">' + O.main.join("") + "</div>" : "", more = O.more.length ? '<div class="tb-acts more' + (cut ? " cut" : "") + '">' + O.more.join("") + "</div>" : "";
      h += cut ? more + big : big + more;
    }
    // 手牌：現在用得到的亮著，其他的變暗
    var hl = need && (need.k === "as" || need.k === "pickCard") ? function (c) { return need.k === "pickCard" ? c.f === need.f : as(P, c, need.f); } : need && need.k === "ult" && /^card/.test(need.p[need.i] || "") ? function (c) { return need.p[need.i] === "card" || c.c === "K"; } : need && need.k === "tailor" ? function () { return true; } : null;
    var mine = P.step === "play" && P.turn === M && !need;
    if (hl && need.k !== "tailor") H = H.slice().sort(function (x, y) { return (hl(y) ? 1 : 0) - (hl(x) ? 1 : 0); }); // 能選的排到最前面，不會藏在右邊
    h += '<div class="fs-hand' + (H.length > 5 ? " many" : "") + '">' + H.map(function (c) {
      var ok = hl ? hl(c) : mine || O.use.some(function (f) { return as(P, c, f); }), on = fs.card === c.id || fs.tailor.indexOf(c.id) >= 0;
      return cardHtml(P, c, ' data-a="x.card" data-v="' + c.id + '"', (on ? "on " : "") + (hl ? (ok ? "lit" : "dim") : need ? "dim" : ok ? "" : "dim"));
    }).join("") + (H.length ? "" : '<p class="no">沒有手牌</p>') + "</div>";
    return h;
  }

  // ── 點開才看的面板 ──
  function sheet(P) {
    return function (k, a) {
      var Me = P.me;
      if (k === "who" && P.players[a]) {
        var W = P.players[a], c = W.char && P.chars[W.char];
        return { t: (a === me() ? "你" : P.names[a]) + (c ? "：" + c.n : ""), b: '<div class="fs-who">' + (c ? skills(c, W.char) : "<p>還在挑角色</p>") + "<p>收到的情報：" + (W.intel.length ? ["R", "B", "K"].map(function (x) { return cnt(W, x) ? P.colName[x] + " " + cnt(W, x) + " 張" : ""; }).filter(Boolean).join("、") : "還沒有") + "</p><p>手牌 " + W.hand + " 張，膽量 " + (W.nerve || 0) + " 點</p>" + (W.tp ? "<p>電腦的個性「" + esc(W.tp.n) + "」：" + esc(W.tp.d) + "</p>" : "") + secrets(P, a) + "</div>" };
      }
      if (k === "me" && Me) {
        var m = Me.char && P.chars[Me.char];
        return { t: "你是" + who2(P, Me.id), b: '<div class="fs-who"><p class="goal" style="--fc:' + FC[Me.id] + '">' + goal(P) + "</p>" + (Me.prog ? "<p>目前進度：" + esc(Me.prog) + "</p>" : "") + (m ? "<h4>角色：" + esc(m.n) + "</h4>" + skills(m, Me.char) + (Me.alive && Me.ult && Me.ult.why ? '<p class="why">絕招：' + esc(Me.ult.why) + "</p>" : "") : "") + "<p>膽量：每次輪到你加 1 點，收到假情報也加 1 點，最多 4 點。絕招一回合最多用一次。</p>" + secrets(P) + '<div class="tb-acts">' + btn("sheet", "功能牌一覽", "funcs", "line") + btn("sheet", "角色一覽", "chars", "line") + "</div></div>" };
      }
      if (k === "funcs") return { t: "功能牌一覽", b: '<dl class="ex">' + Object.keys(P.funcs).map(function (f) { return "<dt>" + esc(P.funcs[f].n) + "（" + P.methodName[P.funcs[f].m] + "）</dt><dd>" + esc(P.funcs[f].d) + "</dd>"; }).join("") + "</dl>" };
      if (k === "chars") return { t: "角色一覽", b: '<div class="fs-who">' + Object.keys(P.chars).map(function (c) { return "<h4>" + esc(P.chars[c].n) + "</h4>" + skills(P.chars[c], c); }).join("") + "</div>" };
      return null;
    };
  }
  function secrets(P, only) {
    var L = ((P.me && P.me.secret) || []).filter(function (x) { return (!only || x.t === only) && (x.know || x.pe); });
    return L.length ? '<div class="fs-sec"><h4>你查到的線索</h4>' + L.map(function (x) { return x.know ? "<p>偷看" + N(P, x.t) + "：他是<b>" + P.idName[x.know] + "</b></p>" : "<p>試探" + N(P, x.t) + "：他" + (x.res === "draw" ? "摸牌" : "棄牌") + (P.players[x.t] && P.players[x.t].char === "butler" ? "，但他是管家，看不出身分" : "，所以他是<b>" + guess(x.pe, x.res, P) + "</b>") + "</p>"; }).join("") + "</div>" : "";
  }
  function goal(P) {
    var Me = P.me, mates = P.split ? P.split[IDS.indexOf(Me.id)] : 2;
    return Me.id === "G" ? "完成祕密任務「" + esc(Me.missionInfo.n) + "」：" + esc(Me.missionInfo.d) : (mates > 1 ? "你或隊友（" + P.idName[Me.id] + "共 " + mates + " 人，隊友是誰要自己推理）" : "你（" + P.idName[Me.id] + "只有你一個人）") + "面前有 3 張" + P.colName[Me.id] + "情報，就獲勝。";
  }
  function introCard(P) {
    var Me = P.me, c = P.chars[Me.char];
    return '<div class="tbx-layer"><div class="veil"></div><div class="tb-dlg fs-intro" role="dialog" aria-modal="true" style="--fc:' + FC[Me.id] + '"><div class="db"><small>這局你要做什麼</small><h3>你是' + who2(P, Me.id) + '</h3><p class="goal">' + goal(P) + "</p>" +
      '<ol class="stp"><li><b>出牌</b>輪到你時，可以先用功能牌，不用也沒關係</li><li><b>傳情報</b>選一張手牌傳出去，每回合一定要傳</li><li><b>收下</b>傳到誰面前，誰就決定收不收；沒人收就回到傳的人</li></ol>' +
      "<p>黑色是<b>假情報</b>，收滿 3 張會死亡。</p><p>你的角色是<b>" + esc(c.n) + "</b>，有技能「" + esc(c.s) + "」和絕招「" + esc(c.u.n) + "」（要花膽量，每次輪到你會加 1 點）。能用的時候會出現按鈕，想看說明就點「技能」。</p>" + (P.botLv ? "<p>這局的電腦是" + P.botLv + "，個性寫在名字下面。</p>" : "") + '<div class="tb-acts">' + btn("introOk", "知道了，開始", null, "go") + "</div></div></div></div>";
  }
  function pickView(P) {
    var Me = P.me;
    if (!Me) return "";
    var h = '<p class="goal" style="--fc:' + FC[Me.id] + '"><b>你是' + who2(P, Me.id) + "</b>" + goal(P) + "</p>";
    if (Me.opts) h += '<div class="fs-picks">' + Me.opts.map(function (k) { var c = P.chars[k]; return '<button type="button" class="fs-pick" data-a="x.pick" data-v="' + k + '"><span class="pn"><strong>' + esc(c.n) + '</strong><span class="tbb go"><span>選他</span></span></span>' + skills(c, k) + "</button>"; }).join("") + "</div>";
    else h += '<p class="fs-wt">你選了<b>' + (Me.char ? esc(P.chars[Me.char].n) : "") + "</b>，等其他人。</p>";
    return h;
  }
  // 結束後：每個人的身分和收到的情報（共用的排名畫面會接在後面）
  function overView(P) {
    return '<div class="xg fs-over"><div class="head">遊戲結束</div><div class="desc">' + esc(P.last ? P.last.text : "") + "</div>" + P.order.map(function (p) { var X = P.players[p], c = X.char && P.chars[X.char]; return '<div class="fo"><b>' + esc(P.names[p]) + '</b><span style="color:' + FC[X.id] + '">' + P.idName[X.id] + "</span><small>" + (c ? esc(c.n) : "") + (X.alive ? "" : "・出局") + "</small>" + pips(X) + "</div>"; }).join("") + "</div>";
  }
  V.fengsheng = {
    cls: "tb-on",
    after: T.after,
    full: function () { return T.S().status === "playing"; },
    reset: function () { fs = { card: null, need: null, tailor: [], intro: null }; T.reset(); },
    view: function (P) {
      var s = T.S(), Me = P.me, M = me();
      if (s.status === "ended" || P.step === "over") return overView(P);
      var key = [s.gid, P.step, P.turn, P.flow ? P.flow.at + P.flow.dir + (P.flow.card ? "k" : "") + (P.flow.let ? "l" : "") + (P.flow.held ? "h" + P.flow.hold : "") : "", P.pend ? P.pend.f + P.pend.denies + (P.pend.no ? "n" : "") : "", P.last ? P.last.seq : 0, Me ? Me.hand.length + "," + (Me.opts ? 1 : 0) : "", P.rumor ? P.rumor.who : ""].join("|");
      var O = Me && Me.alive && P.step !== "pick" ? options(P) : { main: [], more: [], use: [], hot: 0 };
      // 換了狀況：還在同一步的選擇留著，其他的收掉
      if (key !== fs.key) {
        var keep = fs.need && fs.need.step === P.step && (fs.need.k === "as" || fs.need.k === "ult" || fs.need.k === "pickCard");
        fs.key = key; if (!keep) fs.need = null; fs.tailor = [];
        if (!Me || !Me.hand.some(function (c) { return c.id === fs.card; }) || (P.step !== "play" && P.step !== fs.cstep)) fs.card = null;
      }
      if (fs.need && fs.need.k === "ult" && !(Me.ult && Me.ult.ok)) fs.need = null;
      if (fs.need && (fs.need.k === "as" || fs.need.k === "pickCard") && O.use.indexOf(fs.need.f) < 0) fs.need = null;
      var o = say(P, O);
      T.watch("fengsheng", key, o.st);
      var ik = (s.gid || "") + "|" + P.order.slice().sort().join(",");
      return T.page("tb-fs", {
        top: T.top("風聲", P.progress), now: T.now(o), sheet: sheet(P),
        main: P.step === "pick" ? pickView(P) : board(P),
        dock: !Me ? "" : P.step === "pick" ? "" : dock(P, O),
        over: Me && Me.char && P.step !== "pick" && fs.intro !== ik ? introCard(P) : "",
      });
    },
    click: function (a, v) {
      var P = T.S().party, Me = P.me;
      if (a === "sheet") return T.sheet(v);
      if (a === "introOk") { fs.intro = (T.S().gid || "") + "|" + P.order.slice().sort().join(","); return rr(); }
      if (T.busy() || !Me) return;
      function done() { fs.card = null; fs.need = null; fs.tailor = []; }
      function go(x, d) { done(); T.act(x, d || {}); }
      function play(f, id) { // 打出功能牌：要選人的先選人，不用的直接送出
        if (f === "probe" || f === "lock") { fs.need = { k: f, card: id, step: P.step }; fs.card = null; return rr(); }
        if (f === "burn") { fs.need = { k: "burn", card: id, step: P.step }; fs.card = null; return rr(); }
        go(f, { card: id });
      }
      // 絕招：記下這一步選的東西，選完就送出
      function ultNext(k, val) { var n = fs.need; n.got[k] = val; n.i++; if (n.i < n.p.length) return rr(); go("ult", n.got); }
      if (a === "pick") return go("pickChar", { c: v });
      if (a === "cancel") { done(); return rr(); }
      if (a === "accept" || a === "decline" || a === "listen" || a === "nodeny") return go(a);
      if (a === "letgo") return go(a, v === "all" ? { all: 1 } : {});
      if (a === "rescue") return go("rescue", { yes: v === "1" ? 1 : 0 });
      if (a === "denyQuick") return go("deny", { card: v });
      if (a === "lookTake") return go("lookTake", { card: v });
      if (a === "rumor") return go("rumorPick", { card: v });
      if (a === "use") { // 快速按鈕：同一種牌有好幾張、顏色不同時才問要用哪張
        var L = Me.hand.filter(function (c) { return c.f === v; }), d = {}; L.forEach(function (c) { d[c.c + c.m + (c.pe || "")] = 1; });
        fs.card = null;
        if (Object.keys(d).length > 1) { fs.need = { k: "pickCard", f: v, step: P.step }; return rr(); }
        return play(v, L[0].id);
      }
      if (a === "play1") return play(v, fs.card);
      if (a === "asMode") { fs.need = { k: "as", f: v, step: P.step }; fs.card = null; return rr(); }
      if (a === "priestMode") { fs.need = { k: "priest", step: P.step }; fs.card = null; return rr(); }
      if (a === "tailorMode") { fs.need = { k: "tailor", step: P.step }; fs.tailor = []; fs.card = null; return rr(); }
      if (a === "ultGo") { fs.card = null; fs.need = { k: "ult", p: P.chars[Me.char].u.p.slice(), i: 0, got: {}, step: P.step }; return rr(); }
      if (a === "ultSend") return go("ult");
      if (a === "ultFac") return ultNext("fac", v);
      if (a === "ultIntel") return ultNext("intel", v);
      if (a === "sendGo") return go("send", { card: fs.card });
      if (a === "sendBack") return go("send", { card: fs.card, dir: -1 });
      if (a === "sendZhi") { fs.need = { k: "zhi", card: fs.card, step: P.step }; fs.card = null; return rr(); }
      if (a === "card") {
        var n = fs.need, c = Me.hand.filter(function (x) { return x.id === v; })[0];
        if (!c) return;
        if (n && n.k === "tailor") { var i = fs.tailor.indexOf(v); if (i >= 0) fs.tailor.splice(i, 1); else if (fs.tailor.length < 2) fs.tailor.push(v); return rr(); }
        if (n && n.k === "ult") { var us = n.p[n.i]; if (us !== "card" && us !== "cardK") return; if (us === "cardK" && c.c !== "K") return U.toast("要選黑色的手牌"); return ultNext("card", v); }
        if (n && (n.k === "as" || n.k === "pickCard")) { if (n.k === "as" ? !as(P, c, n.f) : c.f !== n.f) return U.toast("請選亮起來的手牌"); var f = n.f; fs.need = null; return play(f, v); }
        fs.need = null; fs.card = fs.card === v ? null : v; fs.cstep = P.step; return rr();
      }
      if (a === "tgt") {
        var k = fs.need; if (!k) return;
        if (k.k === "ult") return ultNext("target", v);
        if (k.k === "zhi") { var z = Me.hand.filter(function (x) { return x.id === k.card; })[0]; return go("send", { card: k.card, target: v, zhi: z && z.m !== "zhi" ? 1 : 0 }); }
        if (k.k === "priest") return go("priest", { target: v });
        return go(k.k, { card: k.card, target: v });
      }
      if (a === "burnGo") { var q = v.split(":"), nd = fs.need; return nd.k === "tailor" ? go("tailor", { cards: fs.tailor.join(","), target: q[0], intel: q[1] }) : go("burn", { card: nd.card, target: q[0], intel: q[1] }); }
    },
  };
})();
