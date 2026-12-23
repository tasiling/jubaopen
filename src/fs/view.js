// 風聲：遊戲畫面。主色冷銀白。圖示和圖片在 art.js、座位和線路的座標在 board.js、樣式在 fs.css、面板用 table/kit.js。
// 規則和倒數都以房主的引擎（fengsheng.js）為準，這裡只負責顯示和送出動作
// 流程：標題等待區 → 我的身分 → 選角色 → 牌桌 → 結束畫面
// 牌桌每一區的高度都固定（標題列、牌桌、身分、手牌、行動區），內容怎麼換都不會推動版面
(function () {
  var T = window.MK_TB, U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {}), esc = T.esc, btn = T.btn, A = window.MK_FS, B = window.MK_FSB, ic = A.ic;
  var fs = { card: null, need: null, tailor: [], intro: null, seen: null, pk: 0 };
  var FC = { R: "#FF4FA8", B: "#3AC8FF", K: "#DDE5E8", G: "#B98BFF" }, IDS = ["R", "B", "G"], IDN = { R: "紅方", B: "藍方", G: "神秘人" }, CN = { R: "紅情報", B: "藍情報", K: "假情報", RB: "紅藍雙色", RK: "紅黑雙色", BK: "藍黑雙色" }, C1 = { R: "紅", B: "藍", K: "假" };
  // 技能類型：要自己按、把牌當別的牌用、傳情報時用、自動發動
  var SKT = { pianist: "btn", tailor: "btn", priest: "btn", blackcat: "as", captain: "as", gardener: "as", decoder: "as", chief: "as", postman: "send", driver: "send", doctor: "auto", dancer: "auto", nightingale: "auto", shopkeeper: "auto", reporter: "auto", butler: "auto", student: "auto", actress: "auto" };
  var SKN = { btn: "點選按鈕使用", as: "將手牌當作其他牌使用", send: "傳情報時使用", auto: "自動發動" }, WHEN = { turn: "你的回合", mine: "情報在你面前", flow: "情報在其他玩家面前", pass: "情報傳遞中" };
  var SKI = { pianist: "wave", tailor: "f-burn", priest: "f-peek", blackcat: "f-grab", captain: "f-back", gardener: "f-skip", decoder: "eye", chief: "f-lock", postman: "plane", driver: "f-back", doctor: "idok", dancer: "take", nightingale: "cards", shopkeeper: "cards", reporter: "f-probe", butler: "idok", student: "wen", actress: "G" };
  // 狀態框裡用的短說明：一行放得下
  var SH = { lock: "本回合他必須接收", skip: "他不能接收", grab: "搶到自己面前", back: "改往反方向傳", peek: "先查看內容", burn: "燒毀 1 張假情報", deny: "讓牌失效", probe: "看他抽牌或棄牌", rumor: "每位玩家選擇 1 張接收", aid: "抽牌", file: "抽牌", swap: "替換這份情報" };
  // 別人（或自己）剛收下情報的那一刻能用的絕招：效果的短說明
  var RE = { gardener: "立即燒毀這一張", blackcat: "將這一張搶奪到自己面前", chief: "以 1 張黑色手牌栽贓給他", tailor: "將 1 張假情報移給其他玩家", actress: "燒毀自己的 1 張假情報" };
  function me() { return T.S().me; }
  function rr() { T.ui().render(); }
  function clean(t) { return esc(String(t || "").replace(/🤖\s*/g, "")); } // 電腦的機器人圖示只放在頭像旁邊，文字裡不重複
  function bare(P, p) { return clean(P.names[p] || "?"); }
  function N(P, p) { return p === me() ? "你" : bare(P, p); }
  function who2(P, id) { return P.idName[id] + (id === "G" ? "" : "（" + IDN[id] + "）"); }
  function lb(i, t) { return ic(i) + t; } // 按鈕文字前面加圖示
  // 顏色：雙色牌是兩個字母，兩種顏色都算
  function has(c, x) { return c.indexOf(x) >= 0; }
  function cnt(X, c) { return X.intel.filter(function (x) { return has(x.c, c); }).length; }
  function ci(c) { return c.length > 1 ? '<span class="fz-duo">' + ic(c.charAt(0)) + ic(c.charAt(1)) + "</span>" : ic(c); } // 顏色圖示
  function em(c) { return c.length > 1 ? '<em class="duo">' + c.split("").map(function (x) { return '<i class="c' + x + '">' + ic(x) + C1[x] + "</i>"; }).join("") + "</em>" : '<em class="c' + c + '">' + ic(c) + CN[c] + "</em>"; } // 顏色標籤
  // 我收下這張會怎樣
  function effect(P, c) {
    var X = P.players[me()], L = c.split(""), win = L.some(function (x) { return x === P.me.id && cnt(X, x) >= 2; }), die = !win && has(c, "K") && cnt(X, "K") >= 2, sv = (P.me.char === "actress" || P.me.char === "tailor") && (P.me.nerve || 0) + 1 >= P.chars[P.me.char].u.c && die;
    return { win: win, die: die, save: sv, sub: win ? "接收即獲勝" : sv ? "第 3 張，須立即使用絕招" : die ? "第 3 張假情報，將會死亡" : L.length > 1 ? L.map(function (x) { return C1[x] + "變 " + (cnt(X, x) + 1) + " 張"; }).join("、") : (c === "K" ? "假情報" : P.colName[c]) + "變成 " + (cnt(X, c) + 1) + " 張" };
  }
  function as(P, card, f) { // 這張手牌現在能不能當 f 用（含角色技能）
    if (card.f === f) return true;
    var M = P.me, ch = M.char, t = M.turnNo, u = M.used || {};
    if (f === "grab" && ch === "blackcat" && has(card.c, "K") && u.blackcat !== t) return true;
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
    return '<small class="fs-pe">' + g("d", "抽") + g("x", "棄") + "</small>";
  }
  function cardHtml(P, c, attrs, cls) {
    return '<button type="button" class="fs-card c' + c.c + (c.pe ? " pe " : " ") + (cls || "") + '"' + (attrs || " disabled") + '><span class="m">' + ic(c.m) + P.methodName[c.m] + "</span>" + A.art(c.f) + "<b>" + esc(P.funcs[c.f].n) + "</b>" + (c.pe ? peHtml(c.pe, P) : "") + em(c.c) + "</button>";
  }
  function nerve(n, max) { var t = ""; for (var i = 0; i < (max || 4); i++) t += '<i class="' + (i < n ? "on" : "") + '"></i>'; return '<span class="fs-nv" role="img" aria-label="膽量 ' + n + ' 點">' + t + "</span>"; }
  function chips(X) { // 面前收到的情報：三種各幾張，差一張就輸贏的加亮框
    return '<span class="fs-intel">' + ["R", "B", "K"].map(function (c) { var k = cnt(X, c); return '<i class="c' + c + (k >= 2 ? " hot" : k ? "" : " zero") + '">' + ic(c) + k + "</i>"; }).join("") + "</span>";
  }
  function skills(c, k) {
    function m(cls, icon, n, tag, d) { return '<div class="fs-sk' + cls + '">' + ic(icon) + '<div class="h"><b>「' + esc(n) + "」</b><em>" + tag + "</em></div><p>" + esc(d) + "</p></div>"; }
    return m("", SKI[k] || "wave", c.s, "技能・" + SKN[SKT[k]], c.d) + m(" u", "bolt", c.u.n, "絕招・" + c.u.c + " 點膽量", c.u.d);
  }
  // 這個角色如果是神秘人要做什麼
  function mission(P, k, mine) {
    var m = (P.missions || {})[k]; if (!m || (P.split && !P.split[2])) return "";
    return '<div class="fs-sk mis' + (mine ? " on" : "") + '">' + ic("G") + '<div class="h"><b>「' + esc(m.n) + "」</b><em>" + (mine ? "你的任務" : "如果是神秘人") + "</em></div><p>" + esc(m.d) + "</p></div>";
  }
  function dossier(P, k) { // 角色檔案：掃描人像＋基本資料
    var c = P.chars[k], K = Object.keys(P.chars);
    return '<div class="fz-ds">' + A.scan(k) + '<div class="nf"><small>角色 ' + ("0" + (K.indexOf(k) + 1)).slice(-2) + "／" + K.length + "・" + esc(c.g || "") + '</small><strong class="' + (c.n.length > 2 ? "l" : "") + '">' + esc(c.n) + "</strong><dl><div><dt>絕招消耗膽量</dt><dd>" + nerve(c.u.c, P.nerveMax) + "</dd></div><div><dt>絕招時機</dt><dd>" + WHEN[c.u.w] + (c.u.r ? "<br>" + (c.u.r === "fake" ? "自己接收假情報時" : "其他玩家接收真情報時") : "") + "</dd></div></dl></div></div>";
  }

  // ── 情報接下來會經過誰 ──
  function nextOf(P, p, dir) { var o = P.order, i = o.indexOf(p), n = 0; do { i = (i + dir + o.length) % o.length; } while (n++ < 9 && (!P.players[o[i]].alive || (o[i] === P.ban && P.order.filter(function (x) { return P.players[x].alive; }).length > 2))); return o[i]; }
  function route(P) {
    var F = P.flow, L = [], p = F.at, n = 0;
    if (p === F.from) return L;
    while (n++ < 8) { p = F.m === "zhi" ? F.from : nextOf(P, p, F.dir); L.push(p); if (p === F.from) break; }
    return L;
  }

  function kind1(c) { return c.f + c.c + c.m + (c.pe || ""); }
  function kinds(L) { var d = {}; L.forEach(function (c) { d[kind1(c)] = 1; }); return Object.keys(d).length; }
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
      quick("probe", "試探", "查身分"); if (!P.lockT) quick("lock", "鎖定", "使他接收"); quick("rumor", "真偽莫辨", "所有玩家選牌"); quick("aid", "增援", "抽牌"); quick("file", "機密文件", "抽牌"); if (fakes) quick("burn", "燒毀", "燒假情報");
      if (Me.char === "tailor" && u.tailor !== t && H.length >= 2 && fakes) out.more.push(btn("tailorMode", lb("f-burn", "「縫補」"), null, "sk", false, "棄置 2 張燒假情報"));
      if (Me.char === "priest" && u.priest !== t && P.order.some(function (p) { return p !== M && P.players[p].alive && P.players[p].hand > H.length; })) out.more.push(btn("priestMode", lb("f-grab", "「告解」"), null, "sk", false, "搶奪 1 張手牌"));
    }
    if (P.step === "pass" && F) {
      if (F.at === M) {
        var c = F.card ? F.card.c : null, ef = c ? effect(P, c) : {}, nx = route(P)[0];
        var sub = !c ? "放到你面前" : ef.sub;
        // 已經決定、在等別人確認的時候，只留「改成另一個」
        if (F.hold !== "accept") out.main.push(btn("accept", lb("take", F.hold ? "改成接收" : "接收"), null, F.hold ? "line" : ef.die || c === "K" ? "bad" : "go", false, sub));
        if (!F.forced && F.hold !== "decline") out.main.push(btn("decline", lb("pass", F.hold ? "改成不接收" : "不接收"), null, "line", false, "傳給" + N(P, nx)));
        if (Me.char === "pianist" && u.pianist !== t && !F.card && F.m === "mi" && H.length) out.more.push(btn("listen", lb("wave", "「辨音」"), null, "sk", false, "棄置 1 張查看"));
        if (!F.card) quick("peek", "破譯", "查看內容");
        if (F.m !== "zhi" && !F.seal && P.lockT !== M && F.from !== M) quick("back", "退回", "反方向傳");
        if (P.turn !== M && !F.seal) quick("swap", "掉包", "替換成你的牌");
      } else {
        if (P.turn !== M && P.ban !== M && !F.seal) quick("grab", "截獲", "搶奪並接收", 1);
        if (P.turn !== M && !F.seal) quick("swap", "掉包", "替換這份", 1);
        if (F.m !== "zhi" && !F.seal && F.at !== F.from && F.at !== P.lockT && !F.forced) quick("skip", "調虎離山", "讓他不能接收", 1);
      }
      if (fakes) quick("burn", "燒毀", "燒假情報");
    }
    if (P.step === "counter" && pd && pd.lastBy !== M) {
      var dr = H.filter(function (x) { return x.f === "deny"; }), dv = H.filter(function (x) { return x.f !== "deny" && as(P, x, "deny"); }), dsub = pd.denies % 2 ? "讓它恢復生效" : "讓它失效";
      if (dr.length || dv.length) {
        out.use.push("deny");
        // 只有一種可以用就直接打；顏色不同的好幾張，先問要用哪一張
        if (dr.length) out.main.push(kinds(dr) > 1 ? btn("use", lb("deny", "打出【識破】"), "deny", "go", false, dsub + "・選擇 1 張") : '<button type="button" class="tbb go" data-a="x.denyQuick" data-v="' + dr[0].id + '"><span>' + lb("deny", "打出【識破】") + "</span><small>" + dsub + "</small></button>");
        if (dv.length) out.main.push(kinds(dv) > 1 ? btn("asMode", lb("deny", "「拆封」當【識破】"), "deny", dr.length ? "sk" : "go", false, "選擇 1 張【破譯】") : '<button type="button" class="tbb ' + (dr.length ? "sk" : "go") + '" data-a="x.denyQuick" data-v="' + dv[0].id + '"><span>' + lb("deny", "「拆封」當【識破】") + "</span><small>使用【破譯】・" + dsub + "</small></button>");
        if (pd.no) out.main = []; else out.main.push(btn("nodeny", lb("next", "不識破"), null, "line", false, "立即繼續"));
      }
    }
    if (P.step === "react" && P.react && P.react.me && UL.ok) { out.hot++; out.main.push(btn("ultGo", lb("bolt", "「" + esc(P.chars[Me.char].u.n) + "」"), null, "go", false, "絕招・" + P.chars[Me.char].u.c + " 點膽量"), btn("noreact", lb("next", "跳過"), null, "line", false, cnt(P.players[M], "K") >= 3 ? "會死亡" : "立即繼續")); }
    if (P.step === "rescue" && P.rescue.doc === M) out.main.push(btn("rescue", lb("idok", "急救"), "1", "go", false, "燒毀那張假情報"), btn("rescue", lb("next", "跳過"), "0", "line"));
    if (F && F.let && F.at !== M && P.step === "pass") out.hot = -9; // 已經說過不插手
    if (UL.ok && P.step !== "react") { var uB = P.chars[Me.char].u; out.hot++; (uB.w === "mine" && F && F.at === M ? out.main : out.more).push(btn("ultGo", lb("bolt", "「" + esc(uB.n) + "」"), null, "ult", false, "絕招・" + uB.c + " 點膽量")); }
    if (P.step === "pass" && F && F.at !== M && out.hot > 0) {
      var far = F.m !== "zhi" && !F.forced;
      out.pass.push(btn("letgo", lb("next", "不插手"), null, "line", false, far ? "等待下一位決定" : "立即繼續")); if (far) out.pass.push(btn("letgo", lb("next", "整份跳過"), "all", "line", false, "此份不再詢問"));
    }
    return out;
  }

  // ── 最上面那句話 ──
  function say(P, O) {
    var M = me(), Me = P.me, F = P.flow, pd = P.pend, need = fs.need, o = { st: "wait", title: "", sub: "" }, tn = N(P, P.turn);
    function tgt(k) { return { zhi: ["這張情報要傳給誰？", "點選牌桌上亮起的玩家"], probe: ["要試探誰？", "看他抽牌或棄牌，推理他的身分"], lock: ["要鎖定誰？", "本回合情報傳到他面前時，他必須接收"], priest: ["要搶奪誰的牌？", "只能選擇手牌比你多的玩家"] }[k]; }
    if (!Me || !Me.alive) { o.tag = Me ? "你已出局" : "觀戰中"; }
    if (P.step === "play") {
      if (P.turn === M) {
        o.st = "go"; o.title = "點選 1 張手牌"; o.sub = "打出，或作為情報傳出（每回合必須傳出情報）";
      } else { o.title = tn + "正在出牌"; o.sub = P.ban === M ? "本回合你不能接收情報" : P.lockT === M ? "你已被鎖定：情報傳到你面前時必須接收" : "等待他傳出情報"; if (O.hot > 0) { o.st = "may"; o.sub = (P.lockT === M ? "你已被鎖定。" : "") + "你目前也可以行動"; } }
    }
    if (P.step === "pass" && F) {
      var c = F.card ? F.card.c : null, n;
      if (F.at === M && F.hold) { o.title = F.hold === "accept" ? "你決定接收" : "你決定不接收"; o.tag = "等待其他玩家確認"; o.sub = "等待其他玩家決定是否插手" + (F.forced ? "" : "，目前仍可更改"); }
      else if (F.at === M) {
        o.st = "go"; n = c ? cnt(P.players[M], c) : 0;
        var ef = c ? effect(P, c) : {}, end = ef.win ? "就獲勝" : ef.save ? "" : ef.die ? "會死亡" : "";
        o.title = end ? (F.forced ? "這份必須接收，接收" : "接收這張") + end + "！" : F.forced ? "這份情報你必須接收" : c ? "是" + (c === "K" ? "假情報" : P.colName[c] + "情報") + "，是否接收？" : "看不到內容，是否接收？";
        o.sub = F.forced ? (F.at === F.from ? "傳遞一圈無人接收，回到你面前" : "你被鎖定或被技能指定") : !c ? "可能是假情報。請思考" + N(P, F.from) + "為何傳給你" : ef.win ? "你已有 2 張" + P.colName[Me.id] : ef.save ? "這是第 3 張假情報，接收後須立即使用「" + esc(P.chars[Me.char].u.n) + "」" : ef.die ? "你已有 2 張假情報" : c === "K" ? "接收滿 3 張會死亡，你已有 " + n + " 張" : c.length > 1 ? "兩種顏色都算" + (has(c, "K") ? "，假情報會變成 " + (cnt(P.players[M], "K") + 1) + " 張" : "") + (has(c, Me.id) ? "，有你需要的顏色" : "") : c === Me.id ? "是你需要的顏色" : Me.id === "G" ? "請評估是否有助於你的任務" : "不是你的顏色，但接收可避免其他玩家取得";
      } else {
        var r = route(P), who = N(P, F.at);
        o.title = "情報在" + who + "面前"; o.sub = F.forced ? who + "必須接收" : P.lockT === M && r.indexOf(M) >= 0 ? "傳到你面前時，你必須接收（被鎖定）" : r[0] === M ? who + "若不接收，即輪到你決定" : who + "正在決定是否接收"; if (F.held) o.sub = who + "已作出決定，等待其他玩家確認是否插手"; if (F.let && O.use.length) o.sub = "你已選擇不插手，若要更改仍可出牌";
        if (O.hot > 0) { o.st = "may"; o.sub = F.held ? who + "已作出決定。你是否插手？" : o.sub + "。是否插手？"; }
      }
    }
    if (P.step === "counter" && pd) {
      var fn = "【" + esc(P.funcs[pd.f].n) + "】", off = pd.denies % 2;
      o.title = N(P, pd.by) + "對" + (pd.t ? N(P, pd.t) : "所有玩家") + "使用" + fn; if (!pd.t) o.title = N(P, pd.by) + "使用了" + fn;
      o.sub = off ? "已被識破，目前失效" : pd.denies ? "識破又被識破，目前有效" : "幾秒後生效";
      if (O.main.length) { o.st = pd.t === M && !off ? "go" : "may"; if (pd.t === M && !off) o.tag = "針對你"; o.sub += "。若要使用【識破】請立即操作"; } else if (pd.lastBy !== M) o.sub += pd.no ? "。你已選擇不識破" : "。你沒有【識破】";
    }
    if (P.step === "rumor" && P.rumor) { o.st = P.rumor.who === M ? "go" : "wait"; o.title = P.rumor.who === M ? "選擇 1 張，放到自己面前" : "等待" + N(P, P.rumor.who) + "選牌"; o.sub = "真偽莫辨：每位玩家都須選擇 1 張作為情報接收"; }
    if (P.step === "rescue" && P.rescue) { o.st = P.rescue.doc === M ? "go" : "wait"; o.title = N(P, P.rescue.p) + "接收第 3 張假情報"; o.sub = P.rescue.doc === M ? "是否使用急救救他？" : "醫生正在決定是否救援"; }
    if (P.step === "react" && P.react) {
      var Rc = P.react, ud = Me && Me.char && P.chars[Me.char].u, mineR = Rc.by === M, dying = mineR && cnt(P.players[M], "K") >= 3;
      if (Rc.me) { o.st = dying ? "go" : "may"; o.title = dying ? "第 3 張假情報" : "是否使用「" + esc(ud.n) + "」？"; o.sub = dying ? "使用「" + esc(ud.n) + "」救自己，否則將會死亡" : (mineR ? "你" : N(P, Rc.by)) + "剛接收" + CN[Rc.c] + "，可以" + RE[Me.char]; }
      else { o.title = N(P, Rc.by) + "已接收" + CN[Rc.c]; o.sub = "等待" + Rc.who.map(function (p) { return N(P, p); }).join("、") + "決定是否使用絕招"; }
    }
    if (P.step === "look" && P.look) { o.st = P.look.by === M ? "go" : "wait"; o.title = P.look.by === M ? "選擇 1 張牌搶奪" : N(P, P.look.by) + "正在查看" + N(P, P.look.t) + "的手牌"; o.sub = P.look.by === M ? "這是" + N(P, P.look.t) + "的全部手牌" : ""; }
    if (P.step === "after") { o.title = "情報已接收"; o.sub = "接著輪到下一位"; }
    var sc = fs.card && !need && Me && Me.hand.filter(function (c) { return c.id === fs.card; })[0];
    if (sc) { o.title = "【" + esc(P.funcs[sc.f].n) + "】"; o.sub = esc(P.funcs[sc.f].s); o.tag = P.methodName[sc.m] + "・" + CN[sc.c]; } // 點了手牌：寫這張牌能做什麼
    if (need) {
      var g = tgt(need.k); if (g) { o.title = g[0]; o.sub = g[1]; }
      if (need.k === "as") { o.title = "選擇 1 張亮起的手牌"; o.sub = "會當作【" + esc(P.funcs[need.f].n) + "】使用"; }
      if (need.k === "pickCard") { o.title = "要使用哪一張【" + esc(P.funcs[need.f].n) + "】？"; o.sub = need.f === "swap" ? "換上的牌，所有玩家都看得到顏色" : "使用的牌會進入棄牌堆，請保留你較想傳出的顏色"; }
      if (need.k === "burn") { o.title = "要燒毀誰的假情報？"; o.sub = "點選下方按鈕選擇"; }
      if (need.k === "tailor") { o.title = fs.tailor.length < 2 ? "選擇 2 張要棄置的手牌" : "要燒毀誰的假情報？"; o.sub = fs.tailor.length < 2 ? "已選 " + fs.tailor.length + " 張" : "點選下方按鈕選擇"; }
      if (need.k === "ult") { var st = need.p[need.i], uc = P.chars[Me.char].u; o.title = { card: "選擇 1 張手牌交換", cardK: "選擇 1 張黑色手牌", target: "絕招「" + esc(uc.n) + "」要對誰使用？", fac: "你猜測" + (need.got.target ? N(P, need.got.target) : "他") + "是哪個身分？", intel: "要選擇哪一張情報？" }[st] || "確認使用絕招「" + esc(uc.n) + "」？"; o.sub = esc(uc.d); }
      o.st = "go"; o.tag = "選擇目標"; if (/^(as|pickCard|tailor)$/.test(need.k)) o.tag = "選擇手牌"; if (need.k === "ult") o.tag = "絕招";
    }
    return o;
  }

  // ── 牌桌 ──  照傳遞順序圍成一圈，我固定在下方正中間；位置和線路由 board.js 算
  var box = null, cur = null, net = { id: "", key: "", at: "", pos: null, z: "", raf: 0 }; // box：桌面大小；net：情報現在畫在哪裡
  function zone() {
    var e = document.querySelector(".fz-table"), pc = B.pc();
    if (e && e.clientWidth > 50) box = [e.clientWidth, e.clientHeight, pc];
    else if (!box || box[2] !== pc) box = pc ? [innerWidth - 324, Math.max(400, innerHeight - 244), true] : [Math.min(720, innerWidth), Math.max(250, innerHeight - 330), false];
    return box;
  }
  function targeting() { var n = fs.need; return n && (/^(zhi|probe|lock|priest)$/.test(n.k) || (n.k === "ult" && n.p[n.i] === "target")); }
  function seat(P, p, q, mine) {
    var M = me(), F = P.flow, pd = P.pend, need = fs.need, UL = (P.me && P.me.ult) || {}, tg = targeting();
    var X = P.players[p], c = X.char && P.chars[X.char], can = tg && X.alive && p !== M && (need.k === "ult" ? (UL.targets || []).indexOf(p) >= 0 && (P.me.char !== "chief" || !need.got.card || room1(P, p, P.me.hand.filter(function (x) { return x.id === need.got.card; })[0].c)) : !(need.k === "priest" && X.hand <= P.me.hand.length) && !((need.k === "zhi" || need.k === "lock") && P.ban === p));
    if (tg && p === M && need.k === "ult" && (UL.targets || []).indexOf(p) >= 0) can = true;
    var off = T.S().players.some(function (x) { return x.id === p && x.connected === false && !x.left; }), r2 = cnt(X, "R") >= 2, b2 = cnt(X, "B") >= 2, turn = P.turn === p;
    var sx = !X.alive ? ["skull", "出局"] : can ? ["target", "點這裡"] : pd && pd.t === p ? ["target", "被指定"] : F && F.at === p ? (F.forced ? ["locked", "必須接收"] : ["take", "情報在這"]) : P.lockT === p ? ["locked", "被鎖定"] : P.ban === p ? ["ban", "不能接收"] : F && F.from === p ? ["plane", "傳出情報"] : turn ? ["", mine && p === M ? "輪到你" : "他的回合"] : cnt(X, "K") >= 2 ? ["warn", "瀕死"] : off ? ["off", "離線"] : b2 ? ["warn", "藍×2", "B"] : r2 ? ["warn", "紅×2", "R"] : null;
    var cls = !X.alive ? "dead" : can ? "can" : (F && F.at === p ? "at " : "") + (turn && !F ? "turn " : "") + (pd && pd.t === p ? "hit " : "") + (tg ? "off " : "");
    return '<button type="button" id="fz-' + esc(p) + '" class="fs-seat ' + (mine ? "mine " : "") + cls + '" style="left:' + q.x.toFixed(1) + "px;top:" + q.y.toFixed(1) + "px;width:" + q.w.toFixed(1) + "px;height:" + q.h.toFixed(1) + "px;--z:" + Math.min(6, 2 + Math.round(q.y / q.h)) + '" data-a="x.' + (can ? "tgt" : "sheet") + '" data-v="' + (can ? p : p === M ? "me" : "who:" + p) + '">' + A.face(X.char) + (/^🤖/.test(P.names[p] || "") ? '<span class="bt">' + ic("robot") + "</span>" : window.MK_AV && MK_AV.of(p) ? '<img class="pav" src="' + MK_AV.src(p) + '" alt="" draggable="false">' : "") +
      '<span class="np"><b class="nm">' + bare(P, p) + "</b>" + (X.id && p !== M ? '<span class="fid" style="color:' + FC[X.id] + '">' + ic(X.id) + "<em>" + IDN[X.id] + "</em></span>" : '<span class="ch">' + (c ? esc(c.n) : "") + (X.tp ? "<s>・" + esc(X.tp.n) + "</s>" : "") + "</span>") + (p === M ? "<u>我</u>" : "") + "</span>" +
      '<span class="hn">' + ic("cards") + "<i>" + X.hand + "</i>" + nerve(X.nerve || 0, P.nerveMax) + "</span>" + chips(X) + (sx ? '<span class="st ' + (sx[2] || "") + '">' + (sx[0] ? ic(sx[0]) : "") + sx[1] + "</span>" : "") + "</button>";
  }
  function cat(L) { return L.reduce(function (a, b) { return a.concat(b); }, []); }
  // 畫線路：外圈是情報傳的路。亮白實線＝剛傳過來的，流動虛線＝不收會傳去的下一位；直達和功能牌指定走中間
  function lines(P, Z, ring) {
    var F = P.flow, pd = P.pend, ws = B.wires(Z), N = ring.length, h = "", s = Z.P ? Math.max(1, Z.s) : Z.s, ix = {}, at = {}, go = null;
    ring.forEach(function (p, i) { ix[p] = i; at[p] = i ? Z.L[i - 1] : Z.me; });
    function d(L, c) { return '<path class="' + c + '" d="' + B.d(L) + '"/>'; }
    function solid(L, end) { var e = end ? B.cut(L, 8 * s) : L; return d(L, "go0") + d(e, "go") + (end ? B.arrow(L, "", s) : ""); }
    function dash(L, end) { return d(L, "nx") + d(end ? B.cut(L, 6 * s) : L, "nx2") + (end ? B.arrow(L, "n", .85 * s) : ""); }
    ws.forEach(function (w) { h += d(w, "a"); }); ws.forEach(function (w) { h += d(w, "b") + d(w, F && F.dir < 0 ? "fl r" : "fl"); });
    if (F && F.m !== "zhi") {
      var L = B.travel(ws, ix[F.from], ix[F.at], F.dir), last = L[L.length - 1], nx = route(P)[0], sq = at[F.at].s, e2 = last[last.length - 2], up = !Z.P && (sq === "l" || sq === "r") && e2[1] > last[last.length - 1][1] && B.len(last) > 64 * Z.s, gap = (Z.P ? 78 : up ? 51 : 37) * Z.s; // up：從下面上來，要讓開座位下面的小標籤
      L.slice(0, -1).forEach(function (w) { h += d(w, "tr"); });
      var end = B.len(last) > gap + 24 * Z.s ? B.cut(last, gap) : last; h += solid(end, 1);
      if (nx && !F.forced && !F.held) B.travel(ws, ix[F.at], ix[nx], F.dir).forEach(function (w, i, A2) { h += dash(w, i === A2.length - 1); });
      go = cat(L);
    } else if (F) {
      var a = B.hub(Z, at[F.from]), b = B.hub(Z, at[F.at]).slice().reverse();
      if (F.from !== F.at) h += solid(a) + solid(b, 1);
      go = a.concat(b);
    }
    if (pd) { if (pd.t !== pd.by) h += dash(B.hub(Z, at[pd.by])); if (pd.t) h += dash(B.hub(Z, at[pd.t]).slice().reverse(), 1); }
    // 情報本身：停在那個人旁邊的線上；兩個人靠太近時，手機停在他的左下角、電腦停在他和中間的空隙
    if (F) {
      var t = at[F.at], leg = F.m === "zhi" ? b : last, dd = (Z.P ? 50 : F.m !== "zhi" && up ? 35 : 21) * Z.s, pos = B.len(leg) < dd * 1.6 ? (F.m === "zhi" && t.s === "b" ? B.at(leg, B.len(leg) / 2) : Z.P && t.s === "l" ? [(t.x + t.w + Z.c.x0) / 2, t.y + t.h / 2] : Z.P && t.s === "r" ? [(t.x + Z.c.x1) / 2, t.y + t.h / 2] : [t.x + 15 * Z.s, t.y + t.h + 13 * Z.s]) : B.at(leg, B.len(leg) - dd), id = P.turn + "|" + F.from + "|" + P.turnNo + "|" + F.m;
      cur = { id: id, key: id + "|" + F.at, at: F.at, ix: ix, ws: ws, dir: F.dir, zhi: F.m === "zhi", go: go, pos: pos, from: [at[F.from].x + at[F.from].w / 2, at[F.from].y + at[F.from].h / 2], z: Z.W + "x" + Z.H };
    } else cur = { z: Z.W + "x" + Z.H };
    return h;
  }
  // 正中間：正在發生什麼事
  function center(P, Z) {
    var F = P.flow, pd = P.pend, M = me(), i = "cards", t = "", a = "", b = "", c = "", on = true, C = Z.c;
    function nm(p) { return p === M ? "我" : bare(P, p); }
    if (pd) { on = !(pd.denies % 2); i = "f-" + pd.f; t = esc(P.funcs[pd.f].n); a = nm(pd.by) + (pd.t && pd.t !== pd.by ? " → " + nm(pd.t) : ""); b = on ? "目前有效" : "已失效"; c = pd.t === M ? SH[pd.f].replace(/他/g, "你") : SH[pd.f]; }
    else if (F) { i = F.m; t = P.methodName[F.m] + (F.seal ? "・掛號" : ""); a = F.at === F.from ? nm(F.at) : F.at === M ? "我 ← " + nm(F.from) : nm(F.from) + " → " + nm(F.at); b = F.card ? em(F.card.c) : "內容保密"; c = F.forced ? "必須接收" : F.card ? esc(P.funcs[F.card.f].n) + (F.open && F.m !== "wen" ? "，已翻開" : "") : "可以不接收"; }
    else if (P.react) { on = !!P.react.me; i = "bolt"; t = "接收之後"; a = P.react.by === M ? "你已接收" : nm(P.react.by) + "已接收"; b = em(P.react.c); c = on ? "可以使用絕招" : "有玩家可以使用絕招"; }
    else if (P.take) { var k = P.take; on = false; i = "take"; t = "情報接收"; a = k.by === M ? "你已接收" : nm(k.by) + "已接收"; b = em(k.card.c); c = "現在" + k.card.c.split("").map(function (x) { return (k.card.c.length > 1 ? C1[x] : "有") + " " + cnt(P.players[k.by], x) + " 張"; }).join("、"); }
    else { on = P.turn === M; var n = nm(P.turn); t = on ? "我的回合" : n.length <= 3 ? n + "的回合" : "他的回合"; a = on ? "先打出功能牌" : n.length <= 3 ? "正在出牌" : n; b = on ? "再傳出 1 張情報" : n.length <= 3 ? "等待他傳出情報" : "正在出牌"; }
    var wl = a.replace(/&[a-z#0-9]+;/g, "x").length, wv = '<svg class="w" viewBox="0 0 70 18" aria-hidden="true">'; for (var x = 0; x < 14; x++) { var hh = 3 + 6 * Math.abs(Math.sin(x * 1.3)) * Math.sin((x + 1) / 15 * 3.14); wv += '<path d="M' + (x * 5 + 2) + " " + (9 - hh).toFixed(1) + "V" + (9 + hh).toFixed(1) + '"/>'; } wv += "</svg>";
    return '<div class="fz-mid' + (on ? "" : " off") + (P.take && !pd && !F ? " fs-take" : "") + (F && !pd ? " fs-flow" : "") + '" style="left:' + C.x0.toFixed(1) + "px;top:" + C.y0.toFixed(1) + "px;width:" + (C.x1 - C.x0).toFixed(1) + "px;height:" + (C.y1 - C.y0).toFixed(1) + 'px"><div class="wv">' + wv + ic(i) + wv + '</div><h3 class="' + (pd ? "fs-fn " : "") + (t.length > 4 ? "s2" : "") + '">' + ic(i) + "<span>" + t + '</span></h3><div class="tx"><b class="' + (wl > 11 ? "s3" : wl > 7 ? "s2" : "") + '">' + a + "</b><p>" + b + "</p>" + (c ? "<small>" + c + "</small>" : "") + "</div></div>";
  }
  // 要從一排牌裡挑的時候，蓋在牌桌上
  function picks(P) {
    var M = me();
    if (P.look && P.look.hand) return '<div class="fz-over"><div class="fs-row">' + P.look.hand.map(function (c) { return cardHtml(P, c, ' data-a="x.lookTake" data-v="' + c.id + '"', "lit"); }).join("") + "</div></div>";
    if (P.rumor) return '<div class="fz-over"><div class="fs-row">' + P.rumor.cards.map(function (c) { return cardHtml(P, c, P.rumor.who === M ? ' data-a="x.rumor" data-v="' + c.id + '"' : "", P.rumor.who === M ? "lit" : ""); }).join("") + "</div></div>";
    return "";
  }
  function table(P) {
    var M = me(), i0 = P.order.indexOf(M), o = P.order, ring = i0 < 0 ? [o[o.length - 1]].concat(o.slice(0, -1)) : o.slice(i0).concat(o.slice(0, i0)), z = zone(), Z = B.layout(ring.length - 1, z[0], z[1], z[2]);
    var svg = lines(P, Z, ring), k = P.flow && net.key === cur.key && net.z === cur.z ? net.pos : P.flow && net.id === cur.id && net.z === cur.z ? net.pos : P.flow ? cur.from : null;
    return '<section class="fz-table tb-main n' + (o.length - 1) + (targeting() ? " tg" : "") + '" style="--s:' + Z.s.toFixed(3) + '" aria-label="牌桌"><svg class="fz-net" aria-hidden="true">' + svg + "</svg>" + ring.map(function (p, i) { return seat(P, p, i ? Z.L[i - 1] : Z.me, !i); }).join("") +
      (P.flow ? '<span class="fz-pk" style="left:' + k[0].toFixed(1) + "px;top:" + k[1].toFixed(1) + 'px">' + (P.flow.card ? ci(P.flow.card.c) : ic(P.flow.m)) + "</span>" : "") + (P.look && P.look.hand || P.rumor ? picks(P) : center(P, Z)) + "</section>";
  }
  // 畫好之後：桌面大小和算的時候不一樣就重畫一次；情報沿著線路移到下一個人
  function wire() {
    var tb = document.querySelector(".fz-table"), C = cur, z = box; if (!tb || !C) return;
    zone(); if (z && box && (z[0] !== box[0] || z[1] !== box[1] || z[2] !== box[2])) return rr();
    if (!C.key) { net.key = net.id = ""; cancelAnimationFrame(net.raf); return; }
    if (net.key === C.key && net.z === C.z) return;
    var same = net.id === C.id && net.z === C.z, start = same ? net.pos : C.from, path = same ? (C.zhi ? [] : net.at in C.ix && net.at !== C.at ? cat(B.travel(C.ws, C.ix[net.at], C.ix[C.at], C.dir)) : []) : C.go, still = net.z && net.z !== C.z && net.key === C.key;
    if (path.length > 1) path = B.cut(path, Math.min(B.len(path) * .5, Math.hypot(path[path.length - 1][0] - C.pos[0], path[path.length - 1][1] - C.pos[1])));
    path = [start].concat(path, [C.pos]); cancelAnimationFrame(net.raf); net = { id: C.id, key: C.key, at: C.at, pos: start, z: C.z, raf: 0 };
    var L = B.len(path), ms = Math.max(450, Math.min(1200, L * 2.4)), t0 = 0;
    function put(q) { net.pos = [q[0], q[1]]; var e = document.querySelector(".fz-pk"); if (e) { e.style.left = q[0].toFixed(1) + "px"; e.style.top = q[1].toFixed(1) + "px"; } }
    if (still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return put(C.pos);
    function step(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / ms); put(B.at(path, L * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)))); if (k < 1) net.raf = requestAnimationFrame(step); }
    net.raf = requestAnimationFrame(step);
  }
  var rz = 0; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (document.body.classList.contains("fz-on")) rr(); }, 80); });

  // 只有文字才說得清楚的結果：試探、絕招。手機暫時蓋在身分那一條上，電腦放在動態上面，都不會推動版面
  function notes(P) {
    var M = me(), h = "", u = P.ultShow, q = P.probeShow;
    if (u) h = '<div class="fs-note u">' + ic("bolt") + "<p><b>" + N(P, u.by) + "的絕招「" + esc(P.chars[u.ch].u.n) + "」</b>" + clean(u.text) + "</p></div>";
    if (q && (q.fresh !== false || B.pc()) && (!u || B.pc())) { var bt = P.players[q.t] && P.players[q.t].char === "butler"; h += '<div class="fs-note">' + ic("eye") + "<p><b>試探結果</b>" + (q.by === M ? N(P, q.t) + (q.res === "draw" ? "抽牌" : "棄牌") + (bt ? "，但他是管家，無法判斷身分" : "，所以他是<b>" + guess(q.pe, q.res, P) + "</b>") : N(P, q.t) + (q.res === "draw" ? "抽取 1 張牌" : "棄置 1 張牌")) + "</p></div>"; }
    return h;
  }
  var FI = { func: "cards", probe: "f-probe", skill: "wave", ult: "bolt", send: "plane", accept: "take", death: "skull", draw: "cards", move: "pass", swap: "f-swap" };
  function fico(e) { return e.kind === "func" && e.card ? "f-" + e.card.f : e.kind === "accept" && e.c ? e.c : e.kind === "send" && e.m ? e.m : FI[e.kind] || "pass"; }
  function feed(P, n) { return (P.feed || []).slice().reverse().filter(function (e) { return e.kind !== "turn"; }).slice(0, n).map(function (e, i) { return '<p class="k-' + (e.kind || "x") + (i ? "" : " new") + '">' + (fico(e).length === 2 ? ci(fico(e)) : ic(fico(e))) + "<span>" + clean(e.text) + "</span></p>"; }).join(""); }

  // ── 我的身分：手機是一條，電腦版展開 ──
  function idbar(P, O) {
    var Me = P.me, X = P.players[me()], c = Me.char && P.chars[Me.char], more = Me.alive && O.more.length, nt = B.pc() ? "" : notes(P);
    return '<section class="fz-id' + (more ? " more" : "") + '" style="--fc:' + FC[Me.id] + '"><button type="button" class="fs-me" data-a="x.sheet" data-v="me"><b>' + ic(Me.id) + P.idName[Me.id] + (X.open ? "・已公開" : "") + '</b><span class="pg' + (Me.id === "G" ? " g2" : "") + '">' + (Me.id === "G" ? esc(Me.prog || (Me.missionInfo || {}).n || "") : c ? "<i>" + esc(c.n) + "</i>" + (more ? "" : esc(c.s) + "／" + esc(c.u.n)) : "") + "</span>" + ic("down", "dn") + '</button><p class="dko gl">' + goal(P) + "</p>" +
      (more ? '<div class="fz-sk tb-acts">' + O.more.join("") + "</div>" : '<button type="button" class="lgb" data-a="x.sheet" data-v="log">' + ic("folder") + "紀錄</button>") + (c ? '<p class="dko sk"><b>' + esc(c.n) + "</b>技能「" + esc(c.s) + "」、絕招「" + esc(c.u.n) + "」</p>" : "") + (nt ? '<div class="fz-nt">' + nt + "</div>" : "") + "</section>";
  }
  function feedBox(P) {
    return '<section class="fz-feed">' + (B.pc() ? notes(P) : "") + "<h3>" + ic("wave") + '最近動態<button type="button" data-a="x.sheet" data-v="log">對局紀錄</button></h3><div class="fs-feed">' + feed(P, 9) + "</div>" + secrets(P) + "</section>";
  }
  function cardPanel(P, card, O) { // 點了一張手牌：能做的事
    var M = me(), b = [], mine = P.step === "play" && P.turn === M;
    if (mine) {
      if (card.m === "zhi") b.push(btn("sendZhi", lb("plane", "作為情報傳出"), null, "go", false, "直達，選擇一位玩家"));
      else { b.push(btn("sendGo", lb("plane", "作為情報傳出"), null, "go", false, "先傳給" + N(P, nextOf(P, M, 1)))); if (P.me.char === "driver") b.push(btn("sendBack", lb("f-back", "反方向傳"), null, "line", false, "先傳給" + N(P, nextOf(P, M, -1)))); if (P.me.char === "postman") b.push(btn("sendZhi", lb("zhi", "改成直達"), null, "line", false, "選擇一位玩家")); }
    }
    ["probe", "lock", "rumor", "aid", "file", "burn", "peek", "back", "grab", "swap", "skip", "deny"].forEach(function (f) { if (O.use.indexOf(f) >= 0 && as(P, card, f)) b.push(btn("play1", lb("f-" + f, "打出【" + esc(P.funcs[f].n) + "】"), f, mine ? "line" : "go", false, f === card.f ? "作為功能牌" : "以技能轉換")); });
    return '<div class="fs-cp tb-acts c' + (b.length || 1) + '">' + (b.join("") || '<span class="no">目前無法使用這張</span>') + '<button type="button" class="tbb line x" data-a="x.cancel" aria-label="返回"><span>✕</span></button></div>';
  }
  function room1(P, p, c) { return c.split("").every(function (x) { return cnt(P.players[p], x) < 2; }); } // 再多這張也不會湊滿 3 張
  function hand(P, O) {
    var need = fs.need, H = P.me.hand, M = me();
    // 手牌：現在用得到的亮著，其他的變暗
    var hl = need && (need.k === "as" || need.k === "pickCard") ? function (c) { return need.k === "pickCard" ? c.f === need.f : as(P, c, need.f); } : need && need.k === "ult" && /^card/.test(need.p[need.i] || "") ? function (c) { return need.p[need.i] === "card" || (has(c.c, "K") && (!need.got.target || room1(P, need.got.target, c.c))); } : need && need.k === "tailor" ? function () { return true; } : null;
    var mine = P.step === "play" && P.turn === M && !need;
    if (hl && need.k !== "tailor") H = H.slice().sort(function (x, y) { return (hl(y) ? 1 : 0) - (hl(x) ? 1 : 0); }); // 能選的排到最前面，不會藏在右邊
    return '<section class="fz-hand"><div class="fs-hand k' + Math.min(9, H.length) + (H.length > 5 ? " many" : "") + '">' + H.map(function (c) {
      var ok = hl ? hl(c) : mine || O.use.some(function (f) { return as(P, c, f); }), on = fs.card === c.id || fs.tailor.indexOf(c.id) >= 0;
      return cardHtml(P, c, ' data-a="x.card" data-v="' + c.id + '"', (on ? "on " : "") + (hl ? (ok ? "lit" : "dim") : need ? "dim" : ok ? "lit" : "dim"));
    }).join("") + (H.length ? "" : '<p class="no">沒有手牌</p>') + "</div></section>";
  }
  // ── 現在要做什麼＋按鈕 ──  第一列寫要做什麼和剩幾秒，第二列是按鈕；沒事做的時候第二列換成最近動態，高度一樣
  var TAG = { go: "輪到你", may: "可以插手", wait: "請稍候" };
  function clock(end, think) {
    var left = end ? Math.max(0, Math.ceil((end - U.now()) / 1000)) : 0;
    return think ? '<div class="tb-clock think"><span>思考中</span><i></i><i></i><i></i></div>' : end ? '<div class="tb-clock" role="timer" aria-label="剩餘秒數"><b data-left="' + end + '">' + left + "</b><small>秒</small></div>" : '<div class="tb-clock"></div>';
  }
  function now(o) {
    var s = T.S(), end = s.timerEndsAt, busy = T.busy(), think = s.botTime && o.st === "wait" && !!end, all = end ? Math.max(1, end - (s.timerStartsAt || s.now)) : 1;
    return '<div class="tb-now st-' + o.st + (busy ? " busy" : "") + '" role="status" aria-live="polite"' + (end && !think ? ' data-low="' + end + '"' : "") + '><div class="tb-say"><h2><b class="tb-st">' + (busy ? "送出中…" : o.tag || TAG[o.st]) + "</b><span>" + o.title + "</span></h2><p>" + (o.sub || "") + "</p></div>" + clock(end, think) +
      '<div class="tb-bar' + (think ? " think" : "") + '">' + (think ? "<i></i>" : end ? '<i data-ends="' + end + '" data-total="' + all + '" style="width:' + Math.max(0, Math.min(100, (end - U.now()) / all * 100)) + '%"></i>' : "") + "</div></div>";
  }
  function act(P, O, o) {
    var Me = P.me, M = me(), need = fs.need, h = "", b = [], card = Me && fs.card && Me.hand.filter(function (c) { return c.id === fs.card; })[0], UL = (Me && Me.ult) || {};
    function row(L, cls) { return '<div class="tb-acts c' + L.length + (L.length > 4 ? " many" : "") + " " + (cls || "") + '">' + L.join("") + "</div>"; }
    if (!Me || !Me.alive) h = '<div class="fz-idle">' + feed(P, 2) + "</div>";
    else if (need) {
      if (need.k === "burn" || (need.k === "tailor" && fs.tailor.length === 2)) P.order.forEach(function (p) { // 每個人每一種假情報一個按鈕（純黑、雙色分開）
        var X = P.players[p], sn = {}; if (!X.alive) return;
        X.intel.forEach(function (c) { if (has(c.c, "K") && !sn[c.c]) { sn[c.c] = 1; b.push(btn("burnGo", N(P, p), p + ":" + c.id, "go", false, (c.c === "K" ? "假情報" : CN[c.c].slice(0, 2)) + " " + X.intel.filter(function (y) { return y.c === c.c; }).length + " 張")); } });
      });
      if (need.k === "ult") {
        var st = need.p[need.i];
        if (st === "fac") b = idsIn(P).map(function (id) { return btn("ultFac", lb(id, P.idName[id]), id, "go"); });
        if (st === "intel") { var seen = {}; b = (UL.intel || []).filter(function (x) { var k = x.p + x.c; return seen[k] ? false : (seen[k] = 1); }).map(function (x) { return btn("ultIntel", N(P, x.p), x.id, "go", false, (x.c.length > 1 ? CN[x.c].slice(0, 2) : CN[x.c]) + " " + P.players[x.p].intel.filter(function (y) { return y.c === x.c; }).length + " 張"); }); }
        if (st === "target" && (UL.targets || []).indexOf(M) >= 0) b = [btn("tgt", "移到我面前", M, "go")];
        if (!st) b = [btn("ultSend", lb("bolt", "確認使用"), null, "go", false, "花 " + P.chars[Me.char].u.c + " 點膽量")];
      }
      if (need.k === "pickCard" || need.k === "as") { // 一樣的牌只列一次
        var seen = {}, L = Me.hand.filter(function (c) { var k = kind1(c), ok = need.k === "pickCard" ? c.f === need.f : as(P, c, need.f); if (!ok || seen[k]) return false; seen[k] = 1; return true; });
        if (L.length <= 3) b = L.map(function (c) { return '<button type="button" class="tbb go cpk c' + c.c + '" data-a="x.card" data-v="' + c.id + '"><span>' + (need.k === "as" ? "【" + esc(P.funcs[c.f].n) + "】" : "") + ci(c.c) + (c.c.length > 1 ? CN[c.c] : C1[c.c] + "色") + "</span><small>" + esc(P.methodName[c.m]) + (c.pe ? "・試探" : "") + "</small></button>"; });
      }
      h = row(b.concat([btn("cancel", "取消", null, "line")]), "need");
    } else if (card) h = cardPanel(P, card, O);
    else if (O.main.length || O.pass.length) h = row(O.main.concat(O.pass));
    else if (P.step === "play" && P.turn === M) h = row(['<button type="button" class="tbb go" disabled><span>' + lb("plane", "作為情報傳出") + "</span></button>", '<button type="button" class="tbb line" disabled><span>' + lb("cards", "打出功能牌") + "</span></button>"], "off");
    else h = '<div class="fz-idle">' + feed(P, B.pc() ? 3 : 2) + "</div>";
    return '<section class="fz-act st-' + o.st + '">' + now(o) + h + "</section>";
  }
  function bar(P, at) {
    var s = T.S();
    return '<header class="fz-top"><h1>' + A.logo() + '</h1><span class="rm">房號 <b>' + esc(s.code) + '</b></span><span class="pr">' + esc(at || P.progress || "") + '</span><nav><button type="button" class="dko" data-a="x.sheet" data-v="funcs">' + ic("cards") + '功能牌</button><button type="button" class="dko" data-a="x.sheet" data-v="chars">' + ic("eye") + '角色一覽</button><button type="button" class="vo" data-a="x.sheet" data-v="vol" aria-label="音量">' + ic("vol") + '<span class="dko" data-vol-label>' + U.volPct() + '%</span></button><button type="button" data-a="x.sheet" data-v="rules">' + ic("book", "dko") + '規則</button><button type="button" class="mn" data-a="x.sheet" data-v="menu" aria-label="選單">' + ic("menu") + '<span class="dko">選單</span></button></nav></header>';
  }

  // ── 點開才看的面板 ──
  function sheet(P) {
    return function (k, a) {
      var Me = P.me;
      if (k === "vol") return { t: "音量", b: '<div class="vl">' + U.vol().replace("🔊", ic("vol")) + "</div>" };
      if (k === "who" && P.players[a]) {
        var W = P.players[a], c = W.char && P.chars[W.char];
        return { t: (a === me() ? "你" : P.names[a].replace(/^🤖\s*/, "")) + (c ? "：" + c.n : ""), b: '<div class="fs-who">' + (c ? dossier(P, W.char) + skills(c, W.char) + mission(P, W.char, a === me() && Me && Me.id === "G") : "<p>正在選擇角色</p>") + '<dl class="kv"><div><dt>接收的情報</dt><dd>' + chips(W) + "</dd></div>" + (W.intel.some(function (x) { return x.c.length > 1; }) ? '<div class="il"><dt>逐張查看</dt><dd class="fs-il">' + W.intel.map(function (x) { return em(x.c); }).join("") + "</dd></div>" : "") + "<div><dt>手牌</dt><dd>" + W.hand + " 張</dd></div><div><dt>膽量</dt><dd>" + nerve(W.nerve || 0, P.nerveMax) + (W.nerve || 0) + " 點</dd></div></dl>" + (W.tp ? "<p>電腦的個性「" + esc(W.tp.n) + "」：" + esc(W.tp.d) + "</p>" : "") + secrets(P, a) + "</div>" };
      }
      if (k === "me" && Me) {
        var m = Me.char && P.chars[Me.char];
        return { t: "你是" + who2(P, Me.id), b: '<div class="fs-who"><p class="goal" style="--fc:' + FC[Me.id] + '">' + goal(P) + "</p>" + (m ? dossier(P, Me.char) + skills(m, Me.char) + (Me.id === "G" ? "" : mission(P, Me.char)) + (Me.alive && Me.ult && Me.ult.why ? '<p class="why">絕招：' + esc(Me.ult.why) + "</p>" : "") : "") + "<p>膽量：每次輪到你時 +1 點，接收假情報也 +1 點，最多 4 點。絕招每回合最多使用一次。</p>" + secrets(P) + '<div class="tb-acts">' + btn("sheet", "功能牌一覽", "funcs", "line") + btn("sheet", "角色一覽", "chars", "line") + "</div></div>" };
      }
      if (k === "funcs") return { t: "功能牌一覽", b: '<dl class="ex">' + Object.keys(P.funcs).map(function (f) { return "<dt>" + A.art(f) + esc(P.funcs[f].n) + "（" + P.methodName[P.funcs[f].m] + "）</dt><dd>" + esc(P.funcs[f].d) + "</dd>"; }).join("") + "</dl>" + '<p class="fs-dn">' + em("RB") + em("RK") + em("BK") + "</p><p>雙色牌接收時，兩種顏色各算一張。含黑色的也算假情報，可以燒毀；計算真情報張數時，一張雙色牌算 1 張。</p>" };
      if (k === "chars") return { t: "角色一覽", b: '<div class="fs-who">' + Object.keys(P.chars).map(function (c) { return "<h4>" + A.face(c) + esc(P.chars[c].n) + "</h4>" + skills(P.chars[c], c) + mission(P, c); }).join("") + "</div>" };
      return null;
    };
  }
  function secrets(P, only) {
    var L = ((P.me && P.me.secret) || []).filter(function (x) { return (!only || x.t === only) && (x.know || x.pe); });
    return L.length ? '<div class="fs-sec"><h4>' + ic("idok") + '你查到的線索</h4>' + L.map(function (x) { return x.know ? "<p>查看" + N(P, x.t) + "：他是<b>" + P.idName[x.know] + "</b></p>" : "<p>試探" + N(P, x.t) + "：他" + (x.res === "draw" ? "抽牌" : "棄牌") + (P.players[x.t] && P.players[x.t].char === "butler" ? "，但他是管家，無法判斷身分" : "，所以他是<b>" + guess(x.pe, x.res, P) + "</b>") + "</p>"; }).join("") + "</div>" : "";
  }
  function goal(P) {
    var Me = P.me, mates = P.split ? P.split[IDS.indexOf(Me.id)] : 2;
    return Me.id === "G" ? (Me.missionInfo ? "任務「" + esc(Me.missionInfo.n) + "」：" + esc(Me.missionInfo.d) + (Me.prog ? "<br>進度：<b>" + esc(Me.prog) + "</b>" : "") + '<span class="or">兩者擇一即可，另一種獲勝方式是面前有 ' + P.true6 + " 張真情報（目前 " + (Me.trueN || 0) + " 張）。</span>" : "任務依你選擇的角色而定。") : (mates > 1 ? "你或隊友（" + P.idName[Me.id] + "共 " + mates + " 人，隊友身分須自行推理）" : "你（" + P.idName[Me.id] + "只有你一個人）") + "面前有 3 張" + P.colName[Me.id] + "情報，就獲勝。";
  }
  function gkey(P) { return (T.S().gid || "") + "|" + P.order.slice().sort().join(","); }
  // 第一次玩才出現的說明：每回合三步驟
  function introCard(P) {
    return '<div class="tbx-layer"><div class="veil"></div><div class="tb-dlg fs-intro" role="dialog" aria-modal="true"><div class="dh"><h3>每回合三步驟</h3></div><div class="db"><ol class="stp"><li>' + ic("cards") + "<b>出牌</b><span>輪到你時，可以先打出功能牌，也可以不打出</span></li><li>" + ic("plane") + "<b>傳情報</b><span>選擇 1 張手牌傳出，每回合必須傳出</span></li><li>" + ic("take") + "<b>接收</b><span>情報傳到誰面前，由該玩家決定是否接收；無人接收時回到傳出者</span></li></ol><p>" + ic("K") + "假情報接收滿 3 張會死亡。</p><p>" + ic("bolt") + "絕招須消耗膽量，每次輪到你時 +1 點。可以使用時會出現按鈕。</p>" + '<div class="tb-acts">' + btn("introOk", "確認", null, "go") + "</div></div></div></div>";
  }
  // 標題等待區：大家都按「準備好了」才往下走，同時把圖片先載好
  function lobbyView(P) {
    var s = T.S(), M = me(), L = P.ready || P.order.filter(function (p) { return P.players[p].char; }), ok = L.length, n = P.order.length, inG = P.order.indexOf(M) >= 0, rd = L.indexOf(M) >= 0;
    return '<main class="fz-wait tb-main" aria-label="風聲等待區"><button type="button" class="mn" data-a="x.sheet" data-v="menu" aria-label="選單">' + ic("menu") + '</button><div class="wt"><div class="hd"><b>' + (P.ready ? (rd || !inG ? "等待其他玩家" : "等待其他玩家") : "所有玩家正在選擇角色") + '</b><span><b class="num">' + ok + "</b>／" + n + " 人</span></div><ul>" + P.order.map(function (p) { return '<li class="' + (L.indexOf(p) >= 0 ? "ok" : "") + '">' + bare(P, p) + "</li>"; }).join("") + '</ul><div class="ld"><i id="fzLoad"></i></div>' +
      (P.ready && inG ? '<button type="button" class="tbb go" data-a="x.ready"' + (rd ? " disabled" : "") + "><span>" + (rd ? "已準備" : "準備") + "</span></button>" : "") + '<p class="sm">' + (P.botLv ? "電腦程度：" + P.botLv + "　" : "") + (P.ready && s.timerEndsAt ? '<b data-left="' + s.timerEndsAt + '">' + Math.max(0, Math.ceil((s.timerEndsAt - U.now()) / 1000)) + "</b> 秒後自動開始" : "") + "</p></div></main>";
  }
  // 我的身分：只講一件事
  function identView(P) {
    var Me = P.me, id = Me.id, G = id === "G", k = P.split ? P.split[IDS.indexOf(id)] : 2;
    return '<main class="fz-ident tb-main" style="--fc:' + FC[id] + '">' + A.emblem(id, FC[id]) + '<div class="tx"><small>你的祕密身分</small><h2>' + P.idName[id] + "</h2><p>" + (G ? "完成自己角色的任務即單獨獲勝" : (k > 1 ? "自己或隊友面前集滿<br>3 張" + P.colName[id] + "情報，即共同獲勝" : "自己面前集滿<br>3 張" + P.colName[id] + "情報即獲勝")) + '</p><p class="sm">' + (G ? "每個角色的任務不同，下一步選擇角色時即可查看。未完成任務時，面前有 " + P.true6 + " 張真情報也能獲勝" : k > 1 ? "你們共 " + k + " 人，隊友身分須自行推理" : "本局你沒有隊友") + '</p></div><div class="ft">' + btn("seen", "確認，前往選擇角色", null, "go") + clock(T.S().timerEndsAt) + "</div></main>";
  }
  function pickView(P) {
    var Me = P.me, O = Me.opts, k = O ? O[fs.pk] || O[0] : Me.char, c = P.chars[k];
    return '<main class="fz-pick tb-main' + (P.split && !P.split[2] ? "" : " m3") + '"><div class="fz-tabs">' + (O ? O.map(function (x, i) { return '<button type="button" class="fs-tab' + (x === k ? " on" : "") + '" data-a="x.cand" data-v="' + i + '">' + A.face(x) + "<b>" + esc(P.chars[x].n) + "</b></button>"; }).join("") : '<p class="me" style="--fc:' + FC[Me.id] + '">' + ic(Me.id) + P.idName[Me.id] + "<span>你已選擇" + esc(c.n) + "</span></p>") + "</div>" + dossier(P, k) + '<div class="mds">' + (Me.id === "G" ? mission(P, k, true) + skills(c, k) : skills(c, k) + mission(P, k)) + '</div><div class="ft">' + (O ? '<button type="button" class="tbb go fs-pick" data-a="x.pick" data-v="' + k + '"' + (T.busy() ? " disabled" : "") + "><span>選擇" + esc(c.n) + "</span></button>" : '<button type="button" class="tbb line fs-wt" disabled><span>等待其他玩家選擇</span></button>') + clock(T.S().timerEndsAt) + "</div></main>";
  }
  // 結束畫面：贏家的大頭像、為什麼贏、每個人的身分和收到的情報
  function endView(P) {
    var s = T.S(), M = me(), F = P.final || {}, W = P.win || P.order.filter(function (p) { return (F.winners || []).indexOf(P.names[p]) >= 0; }), iw = W.indexOf(M) >= 0, ids = {}, id;
    W.forEach(function (p) { ids[P.players[p].id] = 1; }); id = Object.keys(ids).length === 1 && Object.keys(ids)[0] !== "G" ? Object.keys(ids)[0] : "";
    var t = !W.length ? "無人獲勝" : iw ? "你獲勝" : id ? P.idName[id] + "獲勝" : W.map(function (p) { return bare(P, p); }).join("、") + "獲勝";
    return '<main class="fz-end tb-main"><section class="hero" style="--fc:' + (FC[id || (W[0] && P.players[W[0]].id)] || FC.K) + '"><div class="ph w' + Math.min(4, W.length) + '">' + W.map(function (p) { var k = P.players[p].char; return "<figure>" + (k ? A.scan(k) : "") + "<figcaption>" + bare(P, p) + "</figcaption></figure>"; }).join("") + "</div><h2>" + (id ? ic(id) : "") + t + "</h2><p>" + clean(F.small || "") + '</p></section><ul class="rs">' + P.order.slice().sort(function (a, b) { return (W.indexOf(b) >= 0 ? 1 : 0) - (W.indexOf(a) >= 0 ? 1 : 0); }).map(function (p) {
      var X = P.players[p], c = X.char && P.chars[X.char], win = W.indexOf(p) >= 0, R = (F.rank || [])[P.order.indexOf(p)], ro = R && /（([^（）]*)）$/.exec(R.name);
      return '<li class="' + (win ? "win" : "") + (X.alive ? "" : " dead") + '">' + A.face(X.char) + "<div><b>" + bare(P, p) + (p === M ? "（我）" : "") + "</b><small>" + (c ? esc(c.n) : "") + '</small><em style="color:' + FC[X.id] + '">' + (X.id ? ic(X.id) : "") + esc(ro ? ro[1] : P.idName[X.id] || "") + "</em></div>" + chips(X) + (win ? '<span class="tg">獲勝</span>' : X.alive ? "" : '<span class="tg x">' + ic("skull") + "死亡</span>") + "</li>";
    }).join("") + '</ul></main><footer class="tb-dock fz-again"><div class="tb-acts">' + (s.hostId === M ? '<button type="button" class="tbb go" data-a="again"><span>再玩一局</span></button><button type="button" class="tbb line" data-a="restart"><span>返回房間</span></button>' : '<p class="no">等待房主選擇</p>') + "</div></footer>";
  }
  function preload(P) { // 先載這一局一定會用到的圖：底圖、候選角色、功能牌、頭像
    var pc = B.pc(), L = [pc ? "title-pc" : "title-m", pc ? "bg-pc" : "bg-m"], o = (P.me && P.me.opts) || [];
    o.forEach(function (k) { L.push("c-" + k, "p-" + k); }); Object.keys(P.funcs).forEach(function (f) { L.push("f-" + f); }); Object.keys(P.chars).forEach(function (k) { L.push("c-" + k); }); A.load(L);
  }
  function howSeen() { try { return localStorage.getItem("fzHow") === "1"; } catch (e) { return false; } }
  V.fengsheng = {
    cls: "fz-on",
    after: function () { T.after(); A.loaded(); wire(); },
    full: function () { return true; },
    reset: function () { fs = { card: null, need: null, tailor: [], intro: null, seen: null, pk: 0 }; cancelAnimationFrame(net.raf); net = { id: "", key: "", at: "", pos: null, z: "", raf: 0 }; cur = null; T.reset(); },
    view: function (P) {
      var s = T.S(), Me = P.me, M = me();
      if (s.status === "ended" || P.step === "over") { T.watch("fengsheng", s.gid + "|over", "end"); return '<div class="tbx fz end">' + bar(P, "結果") + endView(P) + "</div>" + T.sheets(sheet(P)); }
      var key = [s.gid, P.step, P.turn, P.flow ? P.flow.at + P.flow.dir + (P.flow.card ? "k" : "") + (P.flow.let ? "l" : "") + (P.flow.held ? "h" + P.flow.hold : "") : "", P.pend ? P.pend.f + P.pend.denies + (P.pend.no ? "n" : "") : "", P.last ? P.last.seq : 0, Me ? Me.hand.length + "," + (Me.opts ? 1 : 0) : "", P.rumor ? P.rumor.who : "", P.react ? "x" + P.react.by + P.react.who.join() + P.react.me : "", P.ready ? "r" + P.ready.length : ""].join("|");
      if (P.step === "pick") {
        preload(P); cur = null; if (P.ready || (Me && Me.opts && fs.key !== key)) fs.pk = fs.key === key ? fs.pk : 0; fs.key = key;
        var wait = P.ready || !Me, id = !wait && Me.opts && fs.seen !== gkey(P);
        T.watch("fengsheng", key, wait ? (P.ready && P.ready.indexOf(M) < 0 && Me ? "go" : "wait") : Me.opts ? "go" : "wait");
        return '<div class="tbx fz pick' + (wait ? " wait" : id ? " ident" : "") + '">' + (wait ? lobbyView(P) : bar(P, id ? "身分" : "選擇角色") + (id ? identView(P) : pickView(P))) + "</div>" + T.sheets(sheet(P));
      }
      var O = Me && Me.alive ? options(P) : { main: [], more: [], use: [], hot: 0, pass: [] };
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
      return '<div class="tbx fz' + (fs.card || fs.need ? " sel" : "") + (Me ? "" : " spec") + '">' + bar(P) + table(P) + '<footer class="tb-dock' + (T.busy() ? " busy" : "") + '">' + (Me ? idbar(P, O) : "") + feedBox(P) + (Me && Me.alive ? hand(P, O) : '<section class="fz-hand"><p class="no">' + (Me ? "你已出局，可以繼續觀戰" : "觀戰中") + "</p></section>") + act(P, O, o) + "</footer></div>" + T.sheets(sheet(P)) + (Me && Me.char && fs.intro !== gkey(P) && !howSeen() ? introCard(P) : "");
    },
    click: function (a, v) {
      var P = T.S().party, Me = P.me;
      if (a === "sheet") return T.sheet(v);
      if (a === "seen") { fs.seen = gkey(P); return rr(); }
      if (a === "cand") { fs.pk = +v; return rr(); }
      if (a === "introOk") { try { localStorage.setItem("fzHow", "1"); } catch (e) {} fs.intro = gkey(P); return rr(); }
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
      if (a === "ready" || a === "accept" || a === "decline" || a === "listen" || a === "nodeny" || a === "noreact") return go(a);
      if (a === "letgo") return go(a, v === "all" ? { all: 1 } : {});
      if (a === "rescue") return go("rescue", { yes: v === "1" ? 1 : 0 });
      if (a === "denyQuick") return go("deny", { card: v });
      if (a === "lookTake") return go("lookTake", { card: v });
      if (a === "rumor") return go("rumorPick", { card: v });
      if (a === "use") { // 快速按鈕：同一種牌有好幾張、顏色不同時才問要用哪張
        var L = Me.hand.filter(function (c) { return c.f === v; });
        fs.card = null;
        if (kinds(L) > 1) { fs.need = { k: "pickCard", f: v, step: P.step }; return rr(); }
        return play(v, L[0].id);
      }
      if (a === "play1") return play(v, fs.card);
      if (a === "asMode") { fs.need = { k: "as", f: v, step: P.step }; fs.card = null; return rr(); }
      if (a === "priestMode") { fs.need = { k: "priest", step: P.step }; fs.card = null; return rr(); }
      if (a === "tailorMode") { fs.need = { k: "tailor", step: P.step }; fs.tailor = []; fs.card = null; return rr(); }
      if (a === "ultGo") {
        var fx = Object.assign({}, (Me.ult && Me.ult.fix) || {}), st = P.chars[Me.char].u.p.filter(function (k) { return !(k in fx) && !(k === "cardK" && "card" in fx); });
        if (P.step === "react" && !st.length) return go("ult", fx); // 收下的那一刻：不用再選東西，直接用
        fs.card = null; fs.need = { k: "ult", p: st, i: 0, got: fx, step: P.step }; return rr();
      }
      if (a === "ultSend") return go("ult", fs.need ? fs.need.got : {});
      if (a === "ultFac") return ultNext("fac", v);
      if (a === "ultIntel") return ultNext("intel", v);
      if (a === "sendGo") return go("send", { card: fs.card });
      if (a === "sendBack") return go("send", { card: fs.card, dir: -1 });
      if (a === "sendZhi") { fs.need = { k: "zhi", card: fs.card, step: P.step }; fs.card = null; return rr(); }
      if (a === "card") {
        var n = fs.need, c = Me.hand.filter(function (x) { return x.id === v; })[0];
        if (!c) return;
        if (n && n.k === "tailor") { var i = fs.tailor.indexOf(v); if (i >= 0) fs.tailor.splice(i, 1); else if (fs.tailor.length < 2) fs.tailor.push(v); return rr(); }
        if (n && n.k === "ult") { var us = n.p[n.i]; if (us !== "card" && us !== "cardK") return; if (us === "cardK" && !has(c.c, "K")) return U.toast("須選擇黑色手牌"); if (us === "cardK" && n.got.target && !room1(P, n.got.target, c.c)) return U.toast("這張會讓他湊滿 3 張，無法使用"); return ultNext("card", v); }
        if (n && (n.k === "as" || n.k === "pickCard")) { if (n.k === "as" ? !as(P, c, n.f) : c.f !== n.f) return U.toast("請選擇亮起的手牌"); var f = n.f; fs.need = null; return play(f, v); }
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
