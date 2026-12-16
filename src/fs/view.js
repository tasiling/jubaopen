// 風聲：遊戲畫面（賽博龐克版）。圖示和圖片在 art.js、樣式在 fs.css、面板和倒數用 table/kit.js。
// 規則和倒數都以房主的引擎（fengsheng.js）為準，這裡只負責顯示和送出動作
// 手機由上到下：標題列 → 牌桌（大家圍一圈，線路是情報傳的方向）→ 我的身分 → 手牌 → 現在要做什麼＋按鈕；電腦版左欄放身分、動態、按鈕，右邊放牌桌和手牌
(function () {
  var T = window.MK_TB, U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {}), esc = T.esc, btn = T.btn, A = window.MK_FS, ic = A.ic;
  var fs = { card: null, need: null, tailor: [], intro: null, pass: null };
  var FC = { R: "#ff6ab5", B: "#3acaff", K: "#dfe6e2", G: "#c9adff" }, IDS = ["R", "B", "G"], IDN = { R: "紅方", B: "藍方", G: "神秘人" }, CN = { R: "紅情報", B: "藍情報", K: "假情報" };
  var RAIL = ["出牌", "傳情報", "收下"];
  // 技能類型：要自己按、把牌當別的牌用、傳情報時用、自動發動
  var SKT = { pianist: "btn", tailor: "btn", priest: "btn", blackcat: "as", captain: "as", gardener: "as", decoder: "as", chief: "as", postman: "send", driver: "send", doctor: "auto", dancer: "auto", nightingale: "auto", shopkeeper: "auto", reporter: "auto", butler: "auto", student: "auto", actress: "auto" };
  var SKN = { btn: "按按鈕使用", as: "把手牌當別的牌用", send: "傳情報時使用", auto: "自動發動" }, WHEN = { turn: "你的回合", mine: "情報在你面前", flow: "情報在別人面前", pass: "情報傳遞中" };
  function me() { return T.S().me; }
  function rr() { T.ui().render(); }
  function clean(t) { return esc(String(t || "").replace(/🤖\s*/g, "")); } // 電腦的機器人圖示只放在頭像旁邊，文字裡不重複
  function bare(P, p) { return clean(P.names[p] || "?"); }
  function N(P, p) { return p === me() ? "你" : bare(P, p); }
  function who2(P, id) { return P.idName[id] + (id === "G" ? "" : "（" + IDN[id] + "）"); }
  function lb(i, t) { return ic(i) + t; } // 按鈕文字前面加圖示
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
  function peHtml(pe, P) { // 摸牌的身分一格、棄牌的身分一格
    function g(k, t) { var L = idsIn(P).filter(function (id) { return pe.charAt(IDS.indexOf(id)) === k; }); return L.length ? '<i class="' + k + '">' + t + L.map(function (id) { return IDN[id].charAt(0); }).join("") + "</i>" : ""; }
    return '<small class="fs-pe">' + g("d", "摸") + g("x", "棄") + "</small>";
  }
  function cardHtml(P, c, attrs, cls) {
    return '<button type="button" class="fs-card c' + c.c + (c.pe ? " pe " : " ") + (cls || "") + '"' + (attrs || " disabled") + '><span class="m">' + ic(c.m) + P.methodName[c.m] + "</span>" + A.art(c.f) + "<b>" + esc(P.funcs[c.f].n) + "</b>" + (c.pe ? peHtml(c.pe, P) : "") + "<em>" + ic(c.c) + CN[c.c] + "</em></button>";
  }
  function nerve(n, max) { var t = ""; for (var i = 0; i < (max || 4); i++) t += '<i class="' + (i < n ? "on" : "") + '"></i>'; return '<span class="fs-nv" role="img" aria-label="膽量 ' + n + ' 點">' + t + "</span>"; }
  function chips(X) { // 面前收到的情報：三種各幾張，差一張就輸贏的加亮框
    return '<span class="fs-intel">' + ["R", "B", "K"].map(function (c) { var k = cnt(X, c); return '<i class="c' + c + (k >= 2 ? " hot" : k ? "" : " zero") + '">' + ic(c) + k + "</i>"; }).join("") + "</span>";
  }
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
    var Me = P.me, M = me(), F = P.flow, H = Me.hand, u = Me.used || {}, t = Me.turnNo, pd = P.pend, out = { main: [], more: [], use: [], hot: 0, pass: [] }, UL = Me.ult || {}, mine = P.step === "play" && P.turn === M;
    function quick(f, label, sub, big) { // 手上有能用的牌：卡片亮起來；big 再做成大按鈕。只有靠技能轉換時，標出技能名稱
      var real = H.filter(function (c) { return c.f === f; }), conv = H.filter(function (c) { return c.f !== f && as(P, c, f); });
      if (!real.length && !conv.length) return;
      out.use.push(f); if (f !== "burn") out.hot++; // 燒毀隨時能用，不算「現在要把握的機會」
      if (real.length && big) out.main.push(btn("use", lb("f-" + f, label), f, "go", false, sub));
      if (conv.length) (big ? out.main : out.more).push(btn("asMode", lb("f-" + f, "「" + esc(P.chars[Me.char].s) + "」"), f, "sk", false, (Me.char === "captain" || Me.char === "chief" ? "任一張牌" : Me.char === "blackcat" ? "黑色牌" : Me.char === "gardener" ? "紅藍牌" : "【" + P.funcs[conv[0].f].n + "】") + "當" + label));
    }
    var fakes = P.order.some(function (p) { return P.players[p].alive && cnt(P.players[p], "K"); });
    if (mine) {
      quick("probe", "試探", "查身分"); if (!P.lockT) quick("lock", "鎖定", "逼他收"); quick("rumor", "真偽莫辨", "大家挑牌"); if (fakes) quick("burn", "燒毀", "燒假情報");
      if (Me.char === "tailor" && u.tailor !== t && H.length >= 2 && fakes) out.more.push(btn("tailorMode", lb("f-burn", "「縫補」"), null, "sk", false, "棄 2 張燒假情報"));
      if (Me.char === "priest" && u.priest !== t && P.order.some(function (p) { return p !== M && P.players[p].alive && P.players[p].hand > H.length; })) out.more.push(btn("priestMode", lb("f-grab", "「告解」"), null, "sk", false, "拿別人 1 張"));
    }
    if (P.step === "pass" && F) {
      if (F.at === M) {
        var c = F.card ? F.card.c : null, X = P.players[M], n = c ? cnt(X, c) + 1 : 0, nx = route(P)[0];
        var sub = !c ? "放到你面前" : c === "K" ? (n >= 3 ? "第 3 張，會死亡！" : "假情報變成 " + n + " 張") : c === Me.id ? (n >= 3 ? "收下就獲勝！" : P.colName[c] + "變成 " + n + " 張") : P.colName[c] + "變成 " + n + " 張";
        // 已經決定、在等別人確認的時候，只留「改成另一個」
        if (F.hold !== "accept") out.main.push(btn("accept", lb("take", F.hold ? "改成接收" : "接收"), null, F.hold ? "line" : c === "K" ? "bad" : "go", false, sub));
        if (!F.forced && F.hold !== "decline") out.main.push(btn("decline", lb("pass", F.hold ? "改成不收" : "不收"), null, "line", false, "傳給" + N(P, nx)));
        if (Me.char === "pianist" && u.pianist !== t && !F.card && F.m === "mi" && H.length) out.more.push(btn("listen", lb("wave", "「辨音」"), null, "sk", false, "棄 1 張偷看"));
        if (!F.card) quick("peek", "破譯", "偷看內容");
        if (F.m !== "zhi" && !F.seal && P.lockT !== M && F.from !== M) quick("back", "退回", "反方向傳");
      } else {
        if (P.turn !== M && P.ban !== M && !F.seal) quick("grab", "截獲", "搶過來收下", 1);
        if (F.m !== "zhi" && !F.seal && F.at !== F.from && F.at !== P.lockT && !F.forced) quick("skip", "調虎離山", "讓他不能收", 1);
      }
      if (fakes) quick("burn", "燒毀", "燒假情報");
    }
    if (P.step === "counter" && pd && pd.lastBy !== M) {
      var dc = H.filter(function (x) { return as(P, x, "deny"); })[0];
      if (dc) { out.use.push("deny"); out.main.push('<button type="button" class="tbb go" data-a="x.denyQuick" data-v="' + dc.id + '"><span>' + ic("deny") + (dc.f === "deny" ? "打出【識破】" : "「拆封」：當【識破】") + "</span><small>" + (pd.denies % 2 ? "讓它恢復生效" : "讓它失效") + "</small></button>"); if (pd.no) out.main = []; else out.main.push(btn("nodeny", lb("next", "不識破"), null, "line", false, "馬上繼續")); }
    }
    if (P.step === "rescue" && P.rescue.doc === M) out.main.push(btn("rescue", lb("idok", "急救！"), "1", "go", false, "燒掉那張假情報"), btn("rescue", lb("next", "不救"), "0", "line"));
    if (F && F.let && F.at !== M && P.step === "pass") out.hot = -9; // 已經說過不插手
    if (UL.ok) { var uB = P.chars[Me.char].u; out.hot++; out.more.push(btn("ultGo", lb("bolt", "「" + esc(uB.n) + "」"), null, "ult", false, "絕招・" + uB.c + " 點膽量")); }
    if (P.step === "pass" && F && F.at !== M && out.hot > 0) {
      var far = F.m !== "zhi" && !F.forced;
      out.pass.push(btn("letgo", lb("next", "不插手"), null, "line", false, far ? "看下一位再說" : "馬上繼續")); if (far) out.pass.push(btn("letgo", lb("next", "整份不管"), "all", "line", false, "這份不再問我"));
    }
    return out;
  }

  // ── 最上面那句話 ──
  function say(P, O) {
    var M = me(), Me = P.me, F = P.flow, pd = P.pend, need = fs.need, o = { rail: RAIL, i: 0, st: "wait", title: "", sub: "" }, tn = N(P, P.turn);
    function tgt(k) { return { zhi: ["這張情報要傳給誰？", "點牌桌上亮起來的玩家"], probe: ["要試探誰？", "看他摸牌還是棄牌，推理他的身分"], lock: ["要鎖定誰？", "這回合情報傳到他面前，他一定要收"], priest: ["要拿誰的牌？", "手牌比你多的人才能選"] }[k]; }
    if (!Me || !Me.alive) { o.tag = Me ? "你出局了" : "觀戰中"; }
    if (P.step === "pick") {
      o.rail = []; if (Me && Me.opts) { o.st = "go"; o.title = "挑一個角色"; o.sub = "先看你的身分，再選哪個技能比較好用"; } else { o.title = "等大家挑角色"; o.sub = "都選好就開始"; }
      return o;
    }
    if (P.step === "play") {
      o.i = 0;
      if (P.turn === M) {
        o.st = "go"; o.title = "選一張手牌，當情報傳出去"; o.sub = O.use.length || O.more.length ? "也可以先當功能牌打出，點手牌看怎麼用" : "每回合一定要傳出一張";
        if (fs.card) { o.i = 1; o.title = "這張要怎麼用？"; o.sub = "按下面的按鈕決定"; }
      } else { o.title = tn + "正在出牌"; o.sub = P.ban === M ? "這回合你不能接收情報" : P.lockT === M ? "你被鎖定了：情報傳到你面前，一定要收" : "等他把情報傳出來"; if (O.hot > 0) { o.st = "may"; o.sub = (P.lockT === M ? "你被鎖定了。" : "") + "你現在也能出手"; } }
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

  // ── 牌桌：照傳遞順序圍成一圈，我固定在下方 ──
  var POS = { // 其他人的位置（%），從我的下一位開始順時針
    1: [[50, 14]], 2: [[19, 34], [81, 34]], 3: [[19, 46], [50, 13], [81, 46]], 4: [[19, 47], [27, 14], [73, 14], [81, 47]],
    5: [[19, 61], [19, 35], [50, 11], [81, 35], [81, 61]], 6: [[19, 61], [19, 36], [27, 11], [73, 11], [81, 36], [81, 61]],
  };
  var net = { svg: "", pk: "", id: "" }, cur = null; // 線路和情報的位置：畫好之後量座位算出來
  function targeting() { var n = fs.need; return n && (/^(zhi|probe|lock|priest)$/.test(n.k) || (n.k === "ult" && n.p[n.i] === "target")); }
  function ring(P) {
    var M = me(), i0 = P.order.indexOf(M), L = i0 < 0 ? P.order.slice() : P.order.slice(i0 + 1).concat(P.order.slice(0, i0)), F = P.flow, pd = P.pend, need = fs.need, UL = (P.me && P.me.ult) || {}, tg = targeting(), ps = POS[Math.min(6, i0 < 0 ? L.length - 1 : L.length)] || POS[6];
    function seat(p, xy, mine) {
      var X = P.players[p], c = X.char && P.chars[X.char], can = tg && X.alive && !mine && (need.k === "ult" ? (UL.targets || []).indexOf(p) >= 0 : !(need.k === "priest" && X.hand <= P.me.hand.length) && !((need.k === "zhi" || need.k === "lock") && P.ban === p));
      if (tg && mine && need.k === "ult" && (UL.targets || []).indexOf(p) >= 0) can = true;
      var k2 = cnt(X, "K") >= 2, off = T.S().players.some(function (x) { return x.id === p && x.connected === false && !x.left; });
      var sx = !X.alive ? ["skull", "出局"] : can ? ["target", "點這裡"] : pd && pd.t === p ? ["target", "被指定"] : F && F.at === p ? (F.forced ? ["locked", "一定要收"] : ["take", "情報在這"]) : P.lockT === p ? ["locked", "被鎖定"] : P.ban === p ? ["ban", "不能收"] : F && F.from === p ? ["plane", "傳出情報"] : P.turn === p && P.step !== "pick" ? ["", mine ? "你的回合" : "他的回合"] : k2 ? ["warn", "瀕死"] : off ? ["off", "離線"] : null, st = sx ? sx[1] : "";
      var cls = !X.alive ? "dead" : can ? "can" : (F && F.at === p ? "at " : "") + (P.turn === p && P.step !== "pick" && !F ? "turn " : "") + (pd && pd.t === p ? "hit " : "") + (tg ? "off " : "") + (st === "瀕死" ? "dying" : "");
      return '<button type="button" id="fz-' + esc(p) + '" class="fs-seat ' + (mine ? "mine " : "") + cls + '" style="left:' + xy[0] + "%;top:" + xy[1] + '%" data-a="x.' + (can ? "tgt" : "sheet") + '" data-v="' + (can ? p : mine ? "me" : "who:" + p) + '">' + A.face(X.char) + (/^🤖/.test(P.names[p] || "") ? '<span class="bt">' + ic("robot") + "</span>" : "") +
        '<span class="np"><b class="nm">' + (mine ? esc(P.names[p]) + "（我）" : bare(P, p)) + "</b>" + (X.id && !mine ? '<span class="fid" style="color:' + FC[X.id] + '">' + IDN[X.id] + "</span>" : '<span class="ch">' + (c ? esc(c.n) : "挑角色中") + (X.tp ? "<s>・" + esc(X.tp.n) + "</s>" : "") + "</span>") + "</span>" +
        '<span class="hn">' + ic("cards") + X.hand + nerve(X.nerve || 0, P.nerveMax) + "</span>" + chips(X) + (st ? '<span class="st">' + (sx[0] ? ic(sx[0]) : "") + st + "</span>" : "") + "</button>";
    }
    var h = L.map(function (p, i) { return i0 < 0 && i === L.length - 1 ? seat(p, [50, 86], false) : seat(p, ps[Math.min(i, ps.length - 1)], false); }).join("") + (i0 < 0 ? "" : seat(M, [50, 86], true));
    cur = { order: P.order.filter(function (p) { return P.players[p].alive && (p !== P.ban || !F); }), all: P.order, F: F && { from: F.from, at: F.at, dir: F.dir, m: F.m, id: P.turn + "|" + F.from + "|" + (P.me ? P.me.turnNo : "") }, pend: pd && pd.t ? [pd.by, pd.t] : null };
    return '<svg class="fz-net" aria-hidden="true">' + net.svg + "</svg>" + h + (F ? '<span class="fz-pk" style="' + net.pk + '">' + ic(F.card ? F.card.c : F.m) + "</span>" : "");
  }
  // 正中間：正在發生什麼事
  function center(P) {
    var F = P.flow, pd = P.pend, M = me(), t = "", a = "", b = "", c = "", art = "", on = true;
    function nm(p) { return p === M ? "我" : bare(P, p); }
    if (pd) { on = !(pd.denies % 2); t = ic("f-" + pd.f) + esc(P.funcs[pd.f].n); a = nm(pd.by) + (pd.t ? " → " + nm(pd.t) : ""); b = on ? "目前有效" : "已經失效"; c = esc(pd.t === M ? P.funcs[pd.f].s.replace(/他/g, "你") : P.funcs[pd.f].s); art = A.art(pd.f); }
    else if (F) { t = ic(F.m) + P.methodName[F.m] + (F.seal ? ic("mail") + "掛號" : ""); a = nm(F.from) + " → " + nm(F.at); b = F.card ? '<em class="c' + F.card.c + '">' + ic(F.card.c) + CN[F.card.c] + "</em>" : "內容保密"; c = F.forced ? "一定要收" : F.card ? esc(P.funcs[F.card.f].n) + (F.open && F.m !== "wen" ? "，已翻開" : "") : "可以不收"; art = F.card ? A.art(F.card.f) : ""; }
    else if (P.take) { var k = P.take; on = false; t = "剛剛的結果"; a = k.by === M ? "你收下了" : nm(k.by) + "收下了"; b = '<em class="c' + k.card.c + '">' + ic(k.card.c) + CN[k.card.c] + "</em>"; c = "現在有 " + cnt(P.players[k.by], k.card.c) + " 張"; }
    else { on = P.turn === M; t = P.progress ? esc(P.progress) : "風聲"; a = (P.turn === M ? "輪到你" : nm(P.turn)); b = P.turn === M ? "出牌" : "正在出牌"; }
    // 刻度環在最後面，四個角是鎖定框，面板本身是切角加缺口的形狀（形狀在 fs.css）
    return '<div class="fz-mid' + (on ? "" : " off") + (P.take && !pd && !F ? " fs-take" : "") + (F && !pd ? " fs-flow" : "") + (art ? " pic" : "") + '">' + A.ring() + '<i></i><i></i><i></i><i></i><div class="hd"><div class="in"><h3 class="' + (pd ? "fs-fn" : "") + '">' + t + "</h3>" + art + '<div class="tx"><b>' + a + "</b><p>" + b + "</p>" + (c ? "<small>" + c + "</small>" : "") + "</div></div></div></div>";
  }
  // 要從一排牌裡挑的時候，蓋在牌桌上
  function picks(P) {
    var M = me();
    if (P.look && P.look.hand) return '<div class="fz-over"><div class="fs-row">' + P.look.hand.map(function (c) { return cardHtml(P, c, ' data-a="x.lookTake" data-v="' + c.id + '"', "lit"); }).join("") + "</div></div>";
    if (P.rumor) return '<div class="fz-over"><div class="fs-row">' + P.rumor.cards.map(function (c) { return cardHtml(P, c, P.rumor.who === M ? ' data-a="x.rumor" data-v="' + c.id + '"' : "", P.rumor.who === M ? "lit" : ""); }).join("") + "</div></div>";
    return "";
  }
  function table(P) { return '<section class="fz-table tb-main n' + (P.order.length - 1) + (targeting() ? " tg" : "") + '" aria-label="牌桌">' + ring(P) + (P.look && P.look.hand || P.rumor ? picks(P) : center(P)) + "</section>"; }
  // 只有文字才說得清楚的結果：試探、絕招
  function notes(P) {
    var M = me(), h = "";
    if (P.ultShow) { var Us = P.ultShow; h += '<div class="fs-note u">' + ic("bolt") + "<p><b>" + N(P, Us.by) + "的絕招「" + esc(P.chars[Us.ch].u.n) + "」</b>" + clean(Us.text) + "</p></div>"; }
    if (P.probeShow) { var ps = P.probeShow, bt = P.players[ps.t] && P.players[ps.t].char === "butler"; h += '<div class="fs-note">' + ic("eye") + "<p><b>試探結果</b>" + (ps.by === M ? N(P, ps.t) + (ps.res === "draw" ? "摸牌" : "棄牌") + (bt ? "，但他是管家，看不出身分" : "，所以他是<b>" + guess(ps.pe, ps.res, P) + "</b>") : N(P, ps.t) + (ps.res === "draw" ? "摸了 1 張牌" : "棄了 1 張牌")) + "</p></div>"; }
    return h ? '<section class="fz-notes">' + h + "</section>" : "";
  }
  var FI = { func: "cards", probe: "f-probe", skill: "wave", ult: "bolt", send: "plane", accept: "take", death: "skull", draw: "cards", move: "pass" };
  function fico(e) { return e.kind === "func" && e.card ? "f-" + e.card.f : e.kind === "accept" && e.c ? e.c : e.kind === "send" && e.m ? e.m : FI[e.kind] || "pass"; }
  function feedL(P, n) { return (P.feed || []).slice().reverse().filter(function (e) { return e.kind !== "turn"; }).slice(0, n); }
  function feed(P, n) { return feedL(P, n).map(function (e, i) { return '<p class="k-' + (e.kind || "x") + (i ? "" : " new") + '">' + ic(fico(e)) + "<span>" + clean(e.text) + "</span></p>"; }).join(""); }

  // ── 我的身分：手機是一條，電腦版展開 ──
  function idbar(P, O) {
    var Me = P.me, X = P.players[me()], c = Me.char && P.chars[Me.char];
    return '<section class="fz-id" style="--fc:' + FC[Me.id] + '"><button type="button" class="fs-me" data-a="x.sheet" data-v="me"><b>' + ic(Me.id) + P.idName[Me.id] + (X.open ? "・已公開" : "") + '</b><span class="pg">' + (Me.id === "G" ? esc(Me.prog || (Me.missionInfo || {}).n || "") : c ? "<i>" + esc(c.n) + "</i>" + esc(c.s) + "／" + esc(c.u.n) : "") + "</span>" + ic("down", "dn") + '</button><p class="dko">' + goal(P) + "</p>" + (c ? '<p class="dko sk"><b>' + esc(c.n) + "</b>「" + esc(c.s) + "」" + esc(c.d) + "</p>" : "") + (Me.alive && O.more.length ? '<div class="fz-sk tb-acts">' + O.more.join("") + "</div>" : "") + "</section>";
  }
  function feedBox(P) {
    var L = secrets(P);
    return '<section class="fz-feed"><h3>' + ic("wave") + '最近動態<button type="button" data-a="x.sheet" data-v="log">' + ic("folder") + '對局紀錄</button></h3><div class="fs-feed">' + feed(P, 9) + "</div>" + L + "</section>";
  }
  function cardPanel(P, card, O) { // 點了一張手牌：說明＋能做的事
    var M = me(), b = "", mine = P.step === "play" && P.turn === M, n;
    if (mine) {
      if (card.m === "zhi") b += btn("sendZhi", lb("plane", "當情報傳出去"), null, "go", false, "直達，選一個人");
      else { b += btn("sendGo", lb("plane", "當情報傳出去"), null, "go", false, "先傳給" + N(P, nextOf(P, M, 1))); if (P.me.char === "driver") b += btn("sendBack", lb("f-back", "反方向傳"), null, "line", false, "先傳給" + N(P, nextOf(P, M, -1))); if (P.me.char === "postman") b += btn("sendZhi", lb("zhi", "改成直達"), null, "line", false, "選一個人"); }
    }
    ["probe", "lock", "rumor", "burn", "peek", "back", "grab", "skip", "deny"].forEach(function (f) { if (O.use.indexOf(f) >= 0 && as(P, card, f)) b += btn("play1", lb("f-" + f, "打出【" + esc(P.funcs[f].n) + "】"), f, mine ? "fn" : "go", false, f === card.f ? "當功能牌" : "用技能轉換"); });
    n = b.split("<button").length;
    return '<div class="fs-cp tb-acts c' + n + '">' + (b || '<span class="no">現在不能用這張</span>') + '<button type="button" class="tbb line x" data-a="x.cancel" aria-label="返回"><span>✕</span></button></div>';
  }
  function hand(P, O) {
    var need = fs.need, H = P.me.hand, M = me();
    // 手牌：現在用得到的亮著，其他的變暗
    var hl = need && (need.k === "as" || need.k === "pickCard") ? function (c) { return need.k === "pickCard" ? c.f === need.f : as(P, c, need.f); } : need && need.k === "ult" && /^card/.test(need.p[need.i] || "") ? function (c) { return need.p[need.i] === "card" || c.c === "K"; } : need && need.k === "tailor" ? function () { return true; } : null;
    var mine = P.step === "play" && P.turn === M && !need;
    if (hl && need.k !== "tailor") H = H.slice().sort(function (x, y) { return (hl(y) ? 1 : 0) - (hl(x) ? 1 : 0); }); // 能選的排到最前面，不會藏在右邊
    return '<section class="fz-hand"><div class="fs-hand k' + Math.min(9, H.length) + (H.length > 5 ? " many" : "") + '">' + H.map(function (c) {
      var ok = hl ? hl(c) : mine || O.use.some(function (f) { return as(P, c, f); }), on = fs.card === c.id || fs.tailor.indexOf(c.id) >= 0;
      return cardHtml(P, c, ' data-a="x.card" data-v="' + c.id + '"', (on ? "on " : "") + (hl ? (ok ? "lit" : "dim") : need ? "dim" : mine ? "" : ok ? "lit" : "dim"));
    }).join("") + (H.length ? "" : '<p class="no">沒有手牌</p>') + "</div></section>";
  }
  // ── 現在要做什麼＋按鈕 ──
  function act(P, O, o) {
    var Me = P.me, M = me(), need = fs.need, h = "", b = "", card = Me && fs.card && Me.hand.filter(function (c) { return c.id === fs.card; })[0], UL = (Me && Me.ult) || {};
    if (!Me || !Me.alive) h = '<div class="fz-idle">' + feed(P, 3) + "</div>";
    else if (need) {
      if (need.k === "burn" || (need.k === "tailor" && fs.tailor.length === 2)) b = P.order.filter(function (p) { return P.players[p].alive && cnt(P.players[p], "K"); }).map(function (p) { var k = P.players[p].intel.filter(function (c) { return c.c === "K"; })[0]; return btn("burnGo", N(P, p), p + ":" + k.id, p === M ? "go" : "fn", false, "假情報 " + cnt(P.players[p], "K") + " 張"); }).join("");
      if (need.k === "ult") {
        var st = need.p[need.i];
        if (st === "fac") b = idsIn(P).map(function (id) { return btn("ultFac", lb(id, P.idName[id]), id, "fn"); }).join("");
        if (st === "intel") { var seen = {}; b = (UL.intel || []).filter(function (x) { var k = x.p + x.c; return seen[k] ? false : (seen[k] = 1); }).map(function (x) { return btn("ultIntel", N(P, x.p), x.id, "fn", false, CN[x.c] + " " + cnt(P.players[x.p], x.c) + " 張"); }).join(""); }
        if (st === "target" && (UL.targets || []).indexOf(M) >= 0) b = btn("tgt", "移到我面前", M, "fn");
        if (!st) b = btn("ultSend", lb("bolt", "確定使用"), null, "go", false, "花 " + P.chars[Me.char].u.c + " 點膽量");
      }
      h = '<div class="tb-acts need">' + b + btn("cancel", "取消", null, "line") + "</div>";
    } else if (card && P.step !== "pick") h = cardPanel(P, card, O);
    else if (O.main.length || O.pass.length) h = '<div class="tb-acts' + (O.pass.length ? " cut" : " big") + (O.main.length + O.pass.length > 3 ? " q" : "") + '">' + O.main.join("") + O.pass.join("") + "</div>";
    else if (P.step !== "pick") h = '<div class="fz-idle">' + (P.step === "play" && P.turn === M ? "<p>" + ic("cards") + "<span>點一張手牌，看它能怎麼用</span></p>" : feed(P, 2)) + "</div>";
    return '<section class="fz-act st-' + o.st + '">' + T.now(o) + h + "</section>";
  }
  function bar(P) {
    var s = T.S();
    return '<header class="fz-top"><h1>' + A.logo() + '</h1><span><i>房號</i> ' + esc(s.code) + '</span><span class="pr">' + esc(P.progress || "") + '</span><nav><button type="button" class="dko" data-a="x.sheet" data-v="funcs">' + ic("cards") + '功能牌</button><button type="button" class="dko" data-a="x.sheet" data-v="chars">' + ic("eye") + '角色一覽</button><button type="button" data-a="x.sheet" data-v="rules">' + ic("book", "dko") + '規則</button><button type="button" data-a="x.sheet" data-v="log">' + ic("folder", "dko") + '紀錄</button><button type="button" class="mn" data-a="x.sheet" data-v="menu" aria-label="選單">' + ic("menu") + "</button></nav></header>";
  }

  // 畫好之後：量座位的位置，畫出傳遞線路，把情報移過去
  function wire() {
    var tb = document.querySelector(".fz-table"), C = cur; if (!tb || !C) return;
    var R = tb.getBoundingClientRect(), at = {};
    C.all.forEach(function (p) { var e = document.getElementById("fz-" + p), f = e && e.querySelector(".fz-face"); if (f) { var r = f.getBoundingClientRect(); at[p] = { x: r.left + r.width / 2 - R.left, y: r.top + r.height / 2 - R.top, r: r.width / 2 }; } });
    function leg(a, b) { // 先走直的或橫的，再走 45 度
      var dx = b.x - a.x, dy = b.y - a.y, ax = Math.abs(dx), ay = Math.abs(dy), m = ax > ay ? { x: a.x + Math.sign(dx) * (ax - ay), y: a.y } : { x: a.x, y: a.y + Math.sign(dy) * (ay - ax) };
      return Math.min(ax, ay) < 8 ? [a, b] : [a, m, b];
    }
    function d(L) { return "M" + L.map(function (p) { return p.x.toFixed(1) + " " + p.y.toFixed(1); }).join("L"); }
    function along(L, k) { // k：離終點多遠（像素），或比例（<1）
      var T0 = 0, i, seg = []; for (i = 1; i < L.length; i++) { seg.push(Math.hypot(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y)); T0 += seg[i - 1]; }
      var t = k < 1 ? T0 * k : Math.max(T0 * .3, T0 - k); for (i = 0; i < seg.length; i++) { if (t <= seg[i] || i === seg.length - 1) { var q = seg[i] ? Math.min(1, t / seg[i]) : 0; return { x: L[i].x + (L[i + 1].x - L[i].x) * q, y: L[i].y + (L[i + 1].y - L[i].y) * q, a: Math.atan2(L[i + 1].y - L[i].y, L[i + 1].x - L[i].x) * 180 / Math.PI }; } t -= seg[i]; }
      return L[0];
    }
    var o = C.order, F = C.F, dir = F ? F.dir : 1, h = "", act = null, W = tb.clientWidth;
    if (o.length > 1) o.forEach(function (p, i) {
      var q = o[(i + 1) % o.length]; if (o.length === 2 && i) return; if (!at[p] || !at[q]) return;
      var L = leg(at[p], at[q]); if (dir < 0) L = L.slice().reverse();
      var to = dir < 0 ? p : q;
      if (F && F.m !== "zhi" && F.at === to) act = L;
      h += '<path d="' + d(L) + '"/>'; var sg = L.length > 2 ? (Math.abs(L[1].x - L[0].x) > 1 && Math.abs(L[1].y - L[0].y) > 1 ? L.slice(0, 2) : L.slice(1)) : L, m = along(sg, .5); h += '<g transform="translate(' + m.x.toFixed(1) + " " + m.y.toFixed(1) + ") rotate(" + m.a.toFixed(0) + ')"><path class="ar" d="M-11 -7l7 7-7 7h5l7-7-7-7zM0 -7l7 7-7 7h5l7-7-7-7z"/></g>';
    });
    if (F && F.m === "zhi" && at[F.from] && at[F.at]) act = leg(at[F.from], at[F.at]);
    if (act) h += '<path class="on" d="' + d(act) + '"/>';
    if (C.pend && at[C.pend[0]] && at[C.pend[1]]) h += '<path class="pd" d="' + d([at[C.pend[0]], at[C.pend[1]]]) + '"/>';
    var svg = tb.querySelector(".fz-net"); if (h !== net.svg) { net.svg = h; svg.innerHTML = h; }
    var pk = tb.querySelector(".fz-pk");
    if (pk && act) {
      var q = at[F.at], e = { x: Math.max(17, q.x - q.r * .62), y: Math.max(17, q.y - q.r * .86) }, s = "left:" + e.x.toFixed(1) + "px;top:" + e.y.toFixed(1) + "px"; // 貼在那個人頭像的左上角
      if (net.id !== F.id && at[F.from]) { net.id = F.id; pk.style.transition = "none"; pk.style.left = at[F.from].x + "px"; pk.style.top = at[F.from].y + "px"; pk.getBoundingClientRect(); pk.style.transition = ""; }
      net.pk = s; pk.style.left = e.x.toFixed(1) + "px"; pk.style.top = e.y.toFixed(1) + "px";
    }
  }
  var rz = 0; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(wire, 80); });

  // ── 點開才看的面板 ──
  function sheet(P) {
    return function (k, a) {
      var Me = P.me;
      if (k === "who" && P.players[a]) {
        var W = P.players[a], c = W.char && P.chars[W.char];
        return { t: (a === me() ? "你" : P.names[a].replace(/^🤖\s*/, "")) + (c ? "：" + c.n : ""), b: '<div class="fs-who">' + (c ? A.pic(W.char) + skills(c, W.char) : "<p>還在挑角色</p>") + "<p>收到的情報：" + (W.intel.length ? ["R", "B", "K"].map(function (x) { return cnt(W, x) ? P.colName[x] + " " + cnt(W, x) + " 張" : ""; }).filter(Boolean).join("、") : "還沒有") + "</p><p>手牌 " + W.hand + " 張，膽量 " + (W.nerve || 0) + " 點</p>" + (W.tp ? "<p>電腦的個性「" + esc(W.tp.n) + "」：" + esc(W.tp.d) + "</p>" : "") + secrets(P, a) + "</div>" };
      }
      if (k === "me" && Me) {
        var m = Me.char && P.chars[Me.char];
        return { t: "你是" + who2(P, Me.id), b: '<div class="fs-who"><p class="goal" style="--fc:' + FC[Me.id] + '">' + goal(P) + "</p>" + (Me.prog ? "<p>目前進度：" + esc(Me.prog) + "</p>" : "") + (m ? "<h4>角色：" + esc(m.n) + "</h4>" + A.pic(Me.char) + skills(m, Me.char) + (Me.alive && Me.ult && Me.ult.why ? '<p class="why">絕招：' + esc(Me.ult.why) + "</p>" : "") : "") + "<p>膽量：每次輪到你加 1 點，收到假情報也加 1 點，最多 4 點。絕招一回合最多用一次。</p>" + secrets(P) + '<div class="tb-acts">' + btn("sheet", "功能牌一覽", "funcs", "line") + btn("sheet", "角色一覽", "chars", "line") + "</div></div>" };
      }
      if (k === "funcs") return { t: "功能牌一覽", b: '<dl class="ex">' + Object.keys(P.funcs).map(function (f) { return "<dt>" + A.art(f) + esc(P.funcs[f].n) + "（" + P.methodName[P.funcs[f].m] + "）</dt><dd>" + esc(P.funcs[f].d) + "</dd>"; }).join("") + "</dl>" };
      if (k === "chars") return { t: "角色一覽", b: '<div class="fs-who">' + Object.keys(P.chars).map(function (c) { return "<h4>" + A.face(c) + esc(P.chars[c].n) + "</h4>" + skills(P.chars[c], c); }).join("") + "</div>" };
      return null;
    };
  }
  function secrets(P, only) {
    var L = ((P.me && P.me.secret) || []).filter(function (x) { return (!only || x.t === only) && (x.know || x.pe); });
    return L.length ? '<div class="fs-sec"><h4>' + ic("idok") + '你查到的線索</h4>' + L.map(function (x) { return x.know ? "<p>偷看" + N(P, x.t) + "：他是<b>" + P.idName[x.know] + "</b></p>" : "<p>試探" + N(P, x.t) + "：他" + (x.res === "draw" ? "摸牌" : "棄牌") + (P.players[x.t] && P.players[x.t].char === "butler" ? "，但他是管家，看不出身分" : "，所以他是<b>" + guess(x.pe, x.res, P) + "</b>") + "</p>"; }).join("") + "</div>" : "";
  }
  function goal(P) {
    var Me = P.me, mates = P.split ? P.split[IDS.indexOf(Me.id)] : 2;
    return Me.id === "G" ? "完成祕密任務「" + esc((Me.missionInfo || {}).n || "") + "」：" + esc((Me.missionInfo || {}).d || "") : (mates > 1 ? "你或隊友（" + P.idName[Me.id] + "共 " + mates + " 人，隊友是誰要自己推理）" : "你（" + P.idName[Me.id] + "只有你一個人）") + "面前有 3 張" + P.colName[Me.id] + "情報，就獲勝。";
  }
  function introCard(P) {
    var Me = P.me, c = P.chars[Me.char];
    return '<div class="tbx-layer"><div class="veil"></div><div class="tb-dlg fs-intro" role="dialog" aria-modal="true" style="--fc:' + FC[Me.id] + '"><div class="db"><small>這局你要做什麼</small><h3>' + ic(Me.id) + "你是" + who2(P, Me.id) + '</h3><p class="goal">' + goal(P) + "</p>" +
      '<ol class="stp"><li><b>出牌</b>輪到你時，可以先用功能牌，不用也沒關係</li><li><b>傳情報</b>選一張手牌傳出去，每回合一定要傳</li><li><b>收下</b>傳到誰面前，誰就決定收不收；沒人收就回到傳的人</li></ol>' +
      "<p><b>假情報</b>收滿 3 張會死亡。</p><p>你的角色是<b>" + esc(c.n) + "</b>，有技能「" + esc(c.s) + "」和絕招「" + esc(c.u.n) + "」（要花膽量，每次輪到你會加 1 點）。能用的時候會出現按鈕，想看說明就點手牌上面那一條。</p>" + (P.botLv ? "<p>這局的電腦是" + P.botLv + "，點他的座位可以看個性。</p>" : "") + '<div class="tb-acts">' + btn("introOk", "知道了，開始", null, "go") + "</div></div></div></div>";
  }
  function pickView(P) {
    var Me = P.me;
    if (!Me) return "";
    var h = '<p class="goal" style="--fc:' + FC[Me.id] + '"><b>' + ic(Me.id) + "你是" + who2(P, Me.id) + "</b>" + goal(P) + "</p>";
    if (Me.opts) h += '<div class="fs-picks">' + Me.opts.map(function (k) { var c = P.chars[k]; return '<button type="button" class="fs-pick" data-a="x.pick" data-v="' + k + '">' + A.pic(k) + '<span class="pn"><strong>' + esc(c.n) + '</strong><span class="tbb go"><span>選他</span></span></span>' + skills(c, k) + "</button>"; }).join("") + "</div>";
    else h += '<p class="fs-wt">你選了<b>' + (Me.char ? esc(P.chars[Me.char].n) : "") + "</b>，等其他人。</p>";
    return h;
  }
  // 結束畫面：贏家的大頭像、為什麼贏、每個人的身分和收到的情報
  function endView(P) {
    var s = T.S(), M = me(), F = P.final || {}, W = P.win || P.order.filter(function (p) { return (F.winners || []).indexOf(P.names[p]) >= 0; }), iw = W.indexOf(M) >= 0, ids = {}, id;
    W.forEach(function (p) { ids[P.players[p].id] = 1; }); id = Object.keys(ids).length === 1 && Object.keys(ids)[0] !== "G" ? Object.keys(ids)[0] : "";
    var t = !W.length ? "沒有人獲勝" : iw ? "你贏了！" : id ? P.idName[id] + "獲勝" : W.map(function (p) { return bare(P, p); }).join("、") + "獲勝";
    return '<main class="fz-end tb-main"><section class="hero" style="--fc:' + (FC[id || (W[0] && P.players[W[0]].id)] || FC.K) + '"><div class="ph w' + Math.min(4, W.length) + '"><span class="rw">' + A.ring() + "</span>" + W.map(function (p) { return '<figure>' + A.pic(P.players[p].char) + "<figcaption>" + bare(P, p) + "</figcaption></figure>"; }).join("") + "</div><h2>" + (id ? ic(id) : "") + t + "</h2><p>" + clean(F.small || "") + '</p></section><ul class="rs">' + P.order.slice().sort(function (a, b) { return (W.indexOf(b) >= 0 ? 1 : 0) - (W.indexOf(a) >= 0 ? 1 : 0); }).map(function (p) {
      var X = P.players[p], c = X.char && P.chars[X.char], win = W.indexOf(p) >= 0, R = (F.rank || [])[P.order.indexOf(p)], ro = R && /（([^（）]*)）$/.exec(R.name);
      return '<li class="' + (win ? "win" : "") + (X.alive ? "" : " dead") + '">' + A.face(X.char) + "<div><b>" + bare(P, p) + (p === M ? "（我）" : "") + "</b><small>" + (c ? esc(c.n) : "") + '</small><em style="color:' + FC[X.id] + '">' + ic(X.id) + esc(ro ? ro[1] : P.idName[X.id]) + "</em></div>" + chips(X) + (win ? '<span class="tg">獲勝</span>' : X.alive ? "" : '<span class="tg x">' + ic("skull") + "死亡</span>") + "</li>";
    }).join("") + '</ul></main><footer class="tb-dock fz-again"><div class="tb-acts">' + (s.hostId === M ? '<button type="button" class="tbb go" data-a="again"><span>再玩一次風聲</span></button><button type="button" class="tbb line" data-a="restart"><span>回房間換遊戲</span></button>' : '<p class="no">等房主決定：再玩一次，或回房間換一款</p>') + "</div></footer>";
  }
  V.fengsheng = {
    cls: "fz-on",
    after: function () { T.after(); wire(); },
    full: function () { return true; },
    reset: function () { fs = { card: null, need: null, tailor: [], intro: null }; net = { svg: "", pk: "", id: "" }; cur = null; T.reset(); },
    view: function (P) {
      var s = T.S(), Me = P.me, M = me();
      if (s.status === "ended" || P.step === "over") { T.watch("fengsheng", s.gid + "|over", "wait"); return '<div class="tbx fz end">' + bar(P) + endView(P) + "</div>" + T.sheets(sheet(P)); }
      var key = [s.gid, P.step, P.turn, P.flow ? P.flow.at + P.flow.dir + (P.flow.card ? "k" : "") + (P.flow.let ? "l" : "") + (P.flow.held ? "h" + P.flow.hold : "") : "", P.pend ? P.pend.f + P.pend.denies + (P.pend.no ? "n" : "") : "", P.last ? P.last.seq : 0, Me ? Me.hand.length + "," + (Me.opts ? 1 : 0) : "", P.rumor ? P.rumor.who : ""].join("|");
      var O = Me && Me.alive && P.step !== "pick" ? options(P) : { main: [], more: [], use: [], hot: 0, pass: [] };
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
      var pick = P.step === "pick", over = Me && Me.char && !pick && fs.intro !== ik ? introCard(P) : "";
      return '<div class="tbx fz' + (pick ? " pick" : "") + (fs.card || fs.need ? " sel" : "") + '">' + bar(P) + (pick ? '<main class="fz-pick tb-main">' + pickView(P) + "</main>" : table(P)) +
        '<footer class="tb-dock' + (T.busy() ? " busy" : "") + '">' + (pick ? "" : notes(P) + (Me ? idbar(P, O) : "") + feedBox(P) + (Me && Me.alive ? hand(P, O) : "")) + act(P, O, o) + "</footer></div>" + T.sheets(sheet(P)) + over;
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
