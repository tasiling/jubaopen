// 演化論：整頁畫面（像素風的雨林水源區、木框面板）。主程式 app.js 透過 MK_VIEWS.evolution 呼叫
// 從開場、選食物、出牌、進食、獵捕、回合結算，到最後排名和再玩一次，都是這裡的整頁畫面
// 規則、倒數、權限都以房主的遊戲引擎為準（src/evolution.js），這裡只負責顯示和送出 food、trait、bs、pop、newsp、done、undone、reset、eat、stop、auto
// 保密：別人的手牌只有張數（一起出牌時連張數都沒有）、別人蓋著的特性是「?」、別人的分數和吃到的食物在結束前是 null，這些在引擎的 view() 就沒有下發，這裡也不推測
// 圖片由 tools/evolution_art.py 切；t-特性 是手牌和卡片用的小圖、l-特性 是說明用的大圖，f0～f7 圓形頭像、h0～h7 半身像
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  function S() { return U.S(); }
  function me() { return S().me; }
  function esc(x) { return U.esc(x); }
  function A(n) { return "evolution/img/" + n + ".webp?v=@@EVOLUTION_V@@"; }
  function img(n, cls) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">'; }
  function phone() { return !(innerWidth >= 1240 && innerHeight >= 600); } // 和 evolution.css 的 .ph／.dk 一致
  // 名字很長時縮短（中文 6 個字、英文 12 個字以內照原樣）
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), W = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + W(c); }, 0) <= 13) return a.join(""); for (var i = 0; w + W(a[i]) <= 10; i++) { w += W(a[i]); o += a[i]; } return o + "…"; }
  function N(P, p) { return p === me() ? "你" : esc(cut(P.names[p] || "?")); }
  // 引擎送來的句子：太長的名字縮短
  function short(P, t) { P.order.map(function (p) { return P.names[p] || ""; }).filter(function (n) { return n && cut(n) !== n; }).sort(function (a, b) { return b.length - a.length; }).forEach(function (n) { t = t.split(n).join(cut(n)); }); return esc(t); }
  function has(s, t) { return s.traits.some(function (x) { return x.t === t; }); }
  function sgn(n) { return (n > 0 ? "+" : "") + n; }
  function find(P, o, id) { return P.players[o].sp.filter(function (x) { return x.id === id; })[0]; }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0]; }
  function off(id) { var p = ply(id); return !p ? "" : p.left ? "已離開" : p.connected === false ? "離線" : ""; }

  // ── 畫面狀態，只留在自己的裝置上 ──
  // sel 選到的手牌、mode 這張牌要怎麼用、rep 特性滿了正在選替換的物種、hunter 要獵捕的物種、hunt 選好的獵物（要棄牌才抓得到時）、smart 要用智力換植物的物種、pay 要棄置的牌
  var sel = null, mode = "trait", rep = null, hunter = null, hunt = null, smart = null, pay = [];
  var sheet = "", back = "", ukey = "", skey = "", sent = "", sentN = 0, gid = "", again = false, open = {}, fold = false, top0 = false, tkey = "";
  var prev = null, fx = {}, fxT = 0, flip = false; // prev 上一次的資料、fx 物種上「搶食 +2」這類短暫的標示
  function clearPick() { sel = null; mode = "trait"; rep = null; hunter = null; hunt = null; smart = null; pay = []; }
  function reset() { clearPick(); sheet = ""; ukey = skey = sent = tkey = ""; prev = null; fx = {}; open = {}; again = false; }

  // ── 小零件 ──
  function ident(a, v) { return "evx-" + (a + (v != null ? "-" + v : "")).replace(/[^\w-]/g, "_"); }
  function btn(a, label, v, cls, dis, ic) { return '<button type="button" class="evx-b ' + (cls || "") + '" id="' + ident(a, v) + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + (ic ? img(ic, "evx-bi") : "") + "<span>" + label + "</span></button>"; }
  function raw(a, label, cls, id, dis) { return '<button type="button" class="evx-b ' + (cls || "") + '" id="' + id + '" data-a="' + a + '"' + (dis ? " disabled" : "") + "><span>" + label + "</span></button>"; }
  // 玩家的臉：八位人物用「這一局的代號」打散，照座位順序分配，不重複；每個人的畫面算出來都一樣
  function faces(P) {
    var g = "ev" + (S().gid || ""), h = 7, i, L = [0, 1, 2, 3, 4, 5, 6, 7];
    for (i = 0; i < g.length; i++) h = (h * 33 + g.charCodeAt(i)) % 1000003;
    for (i = 7; i > 0; i--) { h = (h * 1103 + 12345) % 1000003; var j = h % (i + 1), t = L[i]; L[i] = L[j]; L[j] = t; }
    return MK_AV.cast(P.order, ["0", "1", "2", "3", "4", "5", "6", "7"], function (p, k) { return L[k % 8]; }, { ev: 0 }); // 真人用自己選的頭像（主介面），電腦玩家用沒有人選的
  }
  function faceImg(f, big) { return f.charAt(0) === "@" ? '<img class="av0" src="' + MK_AV.url(f.slice(1)) + '" alt="" draggable="false">' : img((big ? "h" : "f") + f); }
  function face(P, p, cls) { return '<span class="evx-av ' + (cls || "") + '" data-face="' + faces(P)[p] + '" aria-hidden="true">' + faceImg(faces(P)[p]) + "</span>"; }

  // ── 特性：一張小卡（插圖＋名稱）。蓋著的顯示牌背；自己蓋的看得到是什麼，右邊露出牌背 ──
  // act："" 點了看說明、"rep" 點了就是替換它、"-" 不能點（整張物種卡是按鈕時）
  function trait(P, t, hid, act) {
    var X = P.traits[t.t], cls = "evx-tr" + (X ? " k-" + X.k : " q") + (hid ? " hid" : "") + (act === "rep" ? " lit" : "");
    var body = '<span class="evx-pc">' + (X ? img("t-" + t.t) : "") + (hid ? img("back", "evx-bk") : "") + "</span><b>" + (X ? esc(X.n) : "蓋著") + "</b>";
    if (!X || act === "-") return '<span class="' + cls + '">' + body + "</span>";
    return '<button type="button" class="' + cls + '" data-a="x.' + (act === "rep" ? "rep" : "sheet") + '" data-v="' + (act === "rep" ? esc(t.id) : "tr:" + t.t) + '" aria-label="' + esc(X.n) + (hid ? "，蓋著" : "") + '">' + body + "</button>";
  }
  function pips(s, carn) {
    var d = "", i;
    for (i = 0; i < s.pop; i++) d += '<i class="' + (i < s.food ? "on" + (carn ? " mt" : "") : "") + '"></i>';
    for (i = 0; i < s.fat; i++) d += '<i class="evx-ft"></i>';
    return d;
  }
  // 物種卡。o：cls、act（整張卡是按鈕時的動作）、v、rep、tag、btns、who（要寫主人時）、own（這個物種是誰的）、flat（窄卡：三個特性合成一個按鈕，點了看這個物種的特性說明）
  function spCard(P, s, o) {
    var all = s.traits.length + s.hidden.length, F = fxOf(s.id), t = o.act || (o.flat && !o.rep) ? "-" : o.rep ? "rep" : "", tr = "", k, carn = has(s, "carnivore"), feed = P.step === "feed" || P.step === "settling";
    s.traits.forEach(function (x) { tr += trait(P, x, false, t); }); s.hidden.forEach(function (x) { tr += trait(P, x, true, t); });
    if (!all) tr = '<span class="evx-none">沒有特性</span>'; else for (k = all; k < P.maxTraits; k++) tr += '<span class="evx-tr em" aria-hidden="true"></span>';
    var body = (o.who ? '<span class="evx-ow">' + (o.flat && o.who === me() ? "" : face(P, o.who)) + "<b>" + (o.who === me() ? "自己的物種" : N(P, o.who)) + "</b></span>" : "") +
      '<span class="evx-st"><span class="evx-bs">' + img("i-bs", "evx-ic") + "<u>體<s>型</s></u><b>" + s.bs + '</b></span><span class="evx-pop">' + img("i-pop", "evx-ic") + "<u>族<s>群</s></u><b>" + s.pop + "</b></span></span>" +
      (o.flat && all && !o.act && !o.rep ? '<button type="button" class="evx-trs" data-a="x.sheet" data-v="sp:' + esc(o.own + "|" + s.id) + '" aria-label="特性說明">' + tr + "</button>" : '<span class="evx-trs">' + tr + "</span>") +
      (o.act === "put" ? "" : feed ? '<span class="evx-fd" role="img" aria-label="已吃 ' + s.food + " 份，需要 " + s.pop + " 份" + (s.fat ? "，儲糧 " + s.fat + " 份" : "") + '"><span class="evx-pp">' + pips(s, carn) + "</span><em>" + (o.flat ? "" : "吃 ") + s.food + "/" + s.pop + "</em></span>" : '<span class="evx-fd"><u>需要 ' + s.pop + " 份</u>" + (s.fat ? "<em>" + (o.flat ? "" : "儲糧 ") + '<i class="evx-ft"></i>' + s.fat + "</em>" : "") + "</span>") +
      (F ? '<span class="evx-tag fx' + (F.bad ? " bad" : "") + '">' + F.t + "</span>" : o.tag ? '<span class="evx-tag">' + o.tag + "</span>" : "") + (o.btns ? '<span class="evx-bts n' + (o.btns.match(/<button/g) || []).length + '">' + o.btns + "</span>" : "");
    var cls = "evx-sp " + (o.cls || "") + (carn ? " carn" : "");
    if (o.act) return '<button type="button" class="' + cls + '" id="' + ident("sp", s.id) + '" data-a="x.' + o.act + '" data-v="' + esc(o.v) + '" data-sp="' + esc(s.id) + '">' + body + "</button>";
    return '<div class="' + cls + '" data-sp="' + esc(s.id) + '">' + body + "</div>";
  }
  // 對手的物種平常縮成一條
  function mini(P, s, feed) {
    var L = s.traits.map(function (t) { var X = P.traits[t.t] || {}; return '<i class="k-' + X.k + '">' + img("t-" + t.t) + "<u>" + esc(X.n || "") + "</u></i>"; }).concat(s.hidden.map(function () { return '<i class="q">' + img("back") + "<u>蓋著</u></i>"; }));
    var F = fxOf(s.id);
    return '<span class="evx-mini' + (has(s, "carnivore") ? " carn" : "") + '"><b>體' + s.bs + "・族" + s.pop + "</b>" + L.join("") + (F ? '<em class="fx' + (F.bad ? " bad" : "") + '">' + F.t + "</em>" : feed ? "<em>" + (s.food >= s.pop ? "吃飽" : "吃 " + s.food + "/" + s.pop) + (s.fat ? "，儲糧 " + s.fat : "") + "</em>" : s.fat ? "<em>儲糧 " + s.fat + "</em>" : "") + "</span>";
  }

  // ── 倒數 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function clock(st) {
    var s = S(), end = s.timerEndsAt;
    if (!end || s.status !== "playing") return "";
    if (s.botTime && st !== "go") return '<span class="evx-ck th"><span>思考中</span><i></i><i></i><i></i></span>'; // 在等電腦想的時候不倒數
    var n = secs(end);
    return '<span class="evx-ck' + (n <= 10 ? " low" : "") + '" role="timer" aria-label="剩餘秒數"><b data-evx-sec="' + end + '">' + n + "</b><small>秒</small></span>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".evx [data-evx-sec]").forEach(function (el) { var n = secs(+el.getAttribute("data-evx-sec")); if (el.textContent !== String(n)) { el.textContent = n; var c = el.closest(".evx-ck"); if (c) c.classList.toggle("low", n <= 10); } });
  }, 250);

  // ── 最上面那句話 ──
  function handCard(P, id) { return id ? P.hand.filter(function (c) { return c.id === id; })[0] || null : null; }
  function isPlaying(P, mp) { return P.step === "play" && !!mp && (P.turns ? P.turn === me() : !mp.done); }
  function hungryN(mp) { return mp ? mp.sp.filter(function (s) { return s.food < s.pop; }).length : 0; }
  function say(P, mp) {
    var M = me(), o = { i: 0, st: "wait", title: "", sub: "" }, playing = isPlaying(P, mp), card = handCard(P, sel);
    function who(L) { return L.map(function (p) { return N(P, p); }).join("、"); }
    if (P.step === "food") {
      var w = P.order.filter(function (p) { return !P.players[p].chose; });
      if (mp && !P.myFood) { o.st = "go"; o.title = "選擇 1 張手牌放入水源區"; o.sub = "牌上的數字即食物數量，所有玩家放入的數字會相加"; }
      else { o.title = "等待" + who(w) + "選食物"; o.sub = P.myFood ? "你已放入「" + esc(P.traits[P.myFood.t].n) + "」（" + sgn(P.myFood.f) + "），點選其他牌可更換" : ""; }
    } else if (P.step === "play") {
      o.i = 1;
      if (playing) {
        o.st = "go";
        if (rep) { o.title = "要替換哪個特性？"; o.sub = "這個物種的特性已滿，請點選一個亮起的特性替換"; }
        else if (card) { o.title = mode === "new" ? "新物種放哪一邊？" : "點一個物種"; o.sub = { trait: "加上特性「" + esc(P.traits[card.t].n) + "」", bs: "體型 +1：較不易被獵捕，也能獵捕更大的物種", pop: "族群 +1：多吃 1 份、多得 1 分", "new": "新增物種：體型 1、族群 1" }[mode]; }
        else if (P.hand.length) { o.title = "點選 1 張手牌強化物種"; o.sub = "一張牌有四種用法。不再出牌時，請點選「結束出牌」"; }
        else { o.title = "手牌已用完"; o.sub = "點選「結束出牌」進入下一步"; }
      } else if (P.turns) { o.title = N(P, P.turn) + "正在出牌"; o.sub = "輪流出牌，請等待輪到你"; }
      else { o.title = "等待" + who(P.order.filter(function (p) { return !P.players[p].done; })) + "出牌"; o.sub = "全員完成後一起翻開"; }
    } else if (P.step === "feed") {
      o.i = 2;
      var hungry = hungryN(mp);
      if (P.turn === M) {
        o.st = "go";
        if (hunt) { o.tag = "獵捕"; o.title = "棄置 " + hunt.pay + " 張手牌"; o.sub = "使用智力繞過" + hunt.need.map(function (t) { return "「" + esc(P.traits[t].n) + "」"; }).join("") + "，已選 " + pay.length + " 張"; }
        else if (smart) { o.tag = "智力"; o.title = "棄置 1 張手牌"; o.sub = "多取得 2 個植物（不占水源區），已選 " + pay.length + " 張"; }
        else if (hunter) { o.tag = "獵捕"; o.title = "要獵捕誰？"; o.sub = "點選亮起的物種；無法獵捕的會標示原因"; }
        else { o.title = "選擇物種進食"; o.sub = P.need > P.hole ? "植物只剩 " + P.hole + " 份，不足以分配，請優先餵食最重要的物種" : "植物還有 " + P.hole + " 份，足夠所有物種食用"; }
      } else { o.title = N(P, P.turn) + "正在進食"; o.sub = mp && mp.auto ? "輪到你時會自動餵食" : hungry ? "輪流進食，你有 " + hungry + " 個物種尚未吃飽" : mp ? "你的物種都已吃飽" : ""; }
    } else { o.i = 2; o.title = "第 " + P.round + " 回合結束"; }
    return o;
  }

  // ── 標題列、階段、現在要做什麼 ──
  function header(P, o, ph) {
    var rail = '<div class="evx-rail">' + ["選食物", "出牌", "進食"].map(function (r, i) { return '<span class="' + (i === o.i ? "on" : i < o.i ? "ok" : "") + '"' + (i === o.i ? ' aria-current="step"' : "") + ">" + r + "</span>"; }).join("") + "</div>", ck = clock(o.st) || '<span class="evx-ck em" aria-hidden="true"></span>';
    var nav = '<nav><button type="button" id="evx-rules" data-a="x.sheet" data-v="rules">規則</button><button type="button" id="evx-log" data-a="x.sheet" data-v="log">紀錄</button><button type="button" id="evx-menu" data-a="x.sheet" data-v="menu">選單</button></nav>';
    var h = '<header class="evx-hd"><h1>演化論</h1><span class="evx-rd' + (P.lastRound ? " last" : "") + '">' + esc(P.progress || "") + "</span>";
    return ph ? h + nav + '</header><div class="evx-r2">' + rail + ck + "</div>" : h + rail + ck + nav + "</header>";
  }
  function now(o) {
    var b = busy();
    return '<section class="evx-now st-' + o.st + (b ? " busy" : "") + (o.title.replace(/<[^>]*>/g, "").length > 20 ? " long" : "") + '" role="status" aria-live="polite"><b class="evx-tg">' + (b ? "送出中…" : o.tag || (o.st === "go" ? "輪到你" : P0().step === "settling" ? "結算中" : "請稍候")) + '</b><div class="evx-tx"><h2>' + o.title + "</h2>" + (o.sub ? "<p>" + o.sub + "</p>" : "") + "</div></section>";
  }
  function P0() { return S().party || {}; }

  // ── 水源區 ──
  function leftTx(P) { return P.lastRound ? "最後一回合" : "大約還有 " + P.left + " 回合"; }
  function foodCards(P) { // 進食開始翻開的食物卡
    if (!P.foodCards || !P.foodCards.length) return "";
    return '<ul class="evx-fcs">' + P.foodCards.map(function (f) { return "<li>" + face(P, f.pid) + '<b class="' + (f.f < 0 ? "neg" : "") + '">' + sgn(f.f) + "</b><small>" + N(P, f.pid) + "</small></li>"; }).join("") + "</ul>";
  }
  function pond(P) {
    var M = me();
    if (P.step === "food") return '<section class="evx-pond wa" aria-label="水源區"><p class="evx-cap"><b>水源區</b><span>' + (P.hole ? "剩 " + P.hole + " 份植物" : "等待其他玩家放入食物") + "</span><small>" + leftTx(P) + '</small></p><ul class="evx-cds n' + P.order.length + '">' + P.order.map(function (p) {
      var c = P.players[p].chose; // 只知道誰已經選好；自己的牌才寫數字
      return '<li class="' + (c ? "ok" : "") + (p === M ? " me" : "") + '"><span class="evx-cd">' + (c ? img("back") : "") + (p === M && P.myFood ? '<em class="' + (P.myFood.f < 0 ? "neg" : "") + '">' + sgn(P.myFood.f) + "</em>" : "") + face(P, p) + "</span><b>" + N(P, p) + "</b><small>" + (c ? "已選擇" : "選食物中") + "</small></li>";
    }).join("") + "</ul></section>";
    if (P.step === "play") return '<section class="evx-pond sl" aria-label="水源區"><p class="evx-cap"><b>水源區</b><span>出牌結束後揭曉</span><small>' + leftTx(P) + "</small></p></section>";
    var lack = P.need > P.hole;
    return '<section class="evx-pond fe" aria-label="水源區"><div class="evx-am"><b>水源區</b><span class="p">' + img("i-plant") + "<span>植物</span><b>" + P.hole + '</b></span><span class="s' + (P.scrap ? "" : " off") + '">' + img("i-meat") + "<span>殘骸</span><b>" + P.scrap + '</b></span></div><p class="evx-nd"><span class="' + (lack ? "lack" : "") + '">所有物種還需要 ' + P.need + " 份" + (lack ? "，不足以分配" : "") + "</span><small>" + leftTx(P) + "</small></p>" + (fresh(P) && P.foodCards && P.foodCards.length ? (phone() ? (P.players[M] && P.players[M].sp.length >= 5 ? "" : '<ul class="evx-rv" aria-label="所有玩家放入的食物">' + P.foodCards.map(function (f) { return '<li aria-label="' + N(P, f.pid) + " " + sgn(f.f) + '">' + face(P, f.pid) + '<b class="' + (f.f < 0 ? "neg" : "") + '">' + sgn(f.f) + "</b></li>"; }).join("") + "</ul>") : '<div class="evx-rv"><small>所有玩家放入的食物</small>' + foodCards(P) + "</div>") : "") + "</section>";
  }
  function fresh(P) { return P.step === "feed" && P.last && /^特性翻開/.test(P.last.text); } // 進食剛開始，還沒有人吃

  // ── 我的物種 ──
  function acts(P, s) { // 輪到我時，這個物種能做的事
    var b = "", carn = has(s, "carnivore"), omni = has(s, "omnivore"), hungry = s.food < s.pop, free = false;
    if ((!carn || omni) && P.hole > 0) { b += btn("eat", "吃植物", s.id, "go", 0, "i-plant"); free = true; }
    if ((carn || omni) && P.scrap > 0) { b += btn("scrap", "吃殘骸", s.id, "go", 0, "i-meat"); free = true; }
    if (omni && P.hole <= 0 && P.scrap <= 0 && hungry && !free && !s.dug) { b += btn("dig", "自行找到 1 份", s.id, "go", 0, "i-plant"); free = true; }
    if (P.targets && P.targets[s.id] && P.targets[s.id].length) b += btn("hunter", "獵捕", s.id, "hunt", 0, "i-atk");
    if (!s.done && (!carn || omni) && has(s, "intelligence") && P.hand.length) b += btn("smart", "棄置 1 張取得 2 份", s.id, "alt sm");
    if (!free) b += btn("stop", "本回合不進食", s.id, "alt sm");
    return b;
  }
  function restTag(s, my) { return s.sick ? "中毒，本回合不能再獵捕" : s.food >= s.pop ? "已吃飽" : s.done ? "本回合不進食" : my ? "目前無法進食" : ""; }
  function cols(n) { return phone() ? (n === 1 ? "one" : n === 2 || n === 4 ? "a" : "c") : n >= 4 ? "c" : "a"; } // 手機：3 個、5 個以上用三欄的窄卡；電腦：4 個以上用窄卡，全部排在同一列（左右鄰居看得清楚）
  function mine(P, mp) {
    var M = me(), feed = P.step === "feed", my = feed && P.turn === M, playing = isPlaying(P, mp), card = playing && handCard(P, sel), need = mp.sp.reduce(function (n, s) { return n + s.pop; }, 0);
    var slot = function (v, t) { return '<button type="button" class="evx-slot" id="evx-new-' + v + '" data-a="x.newsp" data-v="' + v + '">' + img("i-egg") + "<b>" + t + "</b></button>"; }, isNew = card && mode === "new";
    var cl = cols(mp.sp.length), flat = cl === "c";
    return '<section class="evx-sec evx-mine' + (playing || my ? " turn" : "") + '"><div class="evx-sh"><h3>我的物種</h3>' + (P.first === M ? firstTag() : "") + "<small>" + (feed || P.step === "settling" ? "" : "本回合需要 " + need + " 份・") + "目前 " + (mp.score || 0) + " 分</small></div>" +
      (isNew ? '<div class="evx-slots">' + slot("left", "放左邊") + slot("right", "放右邊") + "</div>" : "") +
      '<div class="evx-row ' + cl + '" style="--n:' + Math.min(6, mp.sp.length) + '">' + mp.sp.map(function (s) {
        var o = { cls: "", tag: "", own: M, flat: flat }, all = s.traits.concat(s.hidden);
        if (card && !isNew) {
          var dup = mode === "trait" && all.some(function (t) { return t.t === card.t; }), max = mode !== "trait" && s[mode] >= 6, full = mode === "trait" && all.length >= P.maxTraits;
          if (rep === s.id) { o.rep = true; o.cls = "sel"; }
          else if (rep || dup || max) { o.cls = "dim"; o.tag = dup ? "已擁有" : max ? "已達 6" : ""; }
          else { o.cls = "lit"; o.act = "put"; o.v = s.id; o.tag = mode === "trait" ? (full ? "替換一個特性" : "＋" + esc(P.traits[card.t].n)) : (mode === "bs" ? "體型 " : "族群 ") + s[mode] + " → " + (s[mode] + 1); }
        } else if (my && s.eat) { o.cls = "eat"; o.btns = acts(P, s); }
        else if (feed) { o.tag = restTag(s, my); if (my) o.cls = "dim"; }
        else if (P.risk && P.risk[s.id]) { o.cls = "risk"; o.tag = P.risk[s.id].map(function (p) { return N(P, p); }).join("、") + "可獵捕牠"; }
        return spCard(P, s, o);
      }).join("") + "</div></section>";
  }
  function firstTag() { return '<span class="evx-1st">' + img("i-first") + "先吃</span>"; }

  // ── 其他玩家的物種：平常一個物種一條，點一下展開成完整的卡片；整區可以收合 ──
  function others(P) {
    var M = me(), feed = P.step === "feed", L = P.order.filter(function (o) { return o !== M; }), k0 = feed || (P.step === "play" && P.turns) ? L.indexOf(P.turn) : -1;
    if (k0 > 0) L = L.slice(k0).concat(L.slice(0, k0)); // 正在動作的人排第一個，後面就是接下來的順序
    return '<section class="evx-sec evx-others"><div class="evx-sh"><h3>其他玩家的物種</h3><button type="button" class="evx-fo" id="evx-fold" data-a="x.fold" aria-expanded="' + !fold + '">' + (fold ? "展開" : "收合") + "</button></div>" + (fold ? "" : '<div class="evx-ls">' + L.map(function (o) {
      var X = P.players[o], act = P.turn === o && (feed || (P.step === "play" && P.turns)), gone = off(o), op = !!open[o];
      var st = P.step === "food" ? (X.chose ? "已選擇" : "選食物中") : P.step === "play" ? (P.turns ? (act ? "出牌中" : "") : X.done ? "已出牌" : "出牌中") : act ? "進食中" : "";
      return '<div class="evx-pl' + (act ? " turn" : "") + (op ? " op" : "") + '"><button type="button" class="evx-bh" id="' + ident("pl", o) + '" data-a="x.open" data-v="' + esc(o) + '" aria-expanded="' + op + '">' + face(P, o) + '<span class="evx-nm"><b>' + N(P, o) + "</b><small>" + [gone, st, X.hand != null ? "手牌 " + X.hand : ""].filter(Boolean).join("・") + "</small></span>" + (P.first === o ? firstTag() : "") + '<i class="evx-ar" aria-hidden="true"></i></button>' +
        (op ? '<div class="evx-row ' + (phone() ? cols(X.sp.length) : "a2") + '">' + X.sp.map(function (s) { return spCard(P, s, { tag: feed ? restTag(s, false) : "", own: o, flat: phone() && cols(X.sp.length) === "c" }); }).join("") + "</div>" : '<div class="evx-mn">' + X.sp.map(function (s) { return mini(P, s, feed); }).join("") + "</div>") + "</div>";
    }).join("") + "</div>") + "</section>";
  }
  // 獵捕：抓得到的排前面，抓不到的寫出原因
  function prey(P) {
    var T = P.targets && P.targets[hunter] || [], why = (P.why || {})[hunter] || {}, yes = [], own = [], no = [];
    P.order.forEach(function (o) { P.players[o].sp.forEach(function (s) {
      if (s.id === hunter) return;
      var t = T.filter(function (x) { return x.t === s.id && x.o === o; })[0];
      if (t) (o === me() ? own : yes).push(spCard(P, s, { who: o, own: o, flat: phone(), act: "hunt", v: o + "|" + s.id, cls: "lit target" + (o === me() ? " own" : ""), tag: t.pay ? "可獵捕，棄置 " + t.pay + " 張" : "可獵捕" }));
      else no.push(spCard(P, s, { who: o, own: o, flat: phone(), cls: "dim", tag: why[s.id] ? esc(why[s.id]) : "" }));
    }); });
    var h = find(P, me(), hunter);
    return '<section class="evx-sec evx-prey"><div class="evx-by">' + (h ? '<span class="evx-lb">牠要獵捕</span>' + mini(P, h, true) : "") + '</div><div class="evx-row ' + (phone() ? "c" : "c4") + '">' + yes.concat(own, no).join("") + "</div></section>";
  }
  function payFor(P) { // 要棄牌時：獵人和獵物（或要多吃 2 份的物種）放在最上面
    var a = find(P, me(), hunt ? hunter : smart), b = hunt && P.players[hunt.o] ? find(P, hunt.o, hunt.t) : null;
    return '<section class="evx-sec evx-prey"><div class="evx-row a' + (b ? "" : " solo") + '">' + (a ? spCard(P, a, { who: me(), cls: "sel" }) : "") + (b ? spCard(P, b, { who: hunt.o, cls: "sel", tag: "可獵捕，棄置 " + hunt.pay + " 張" }) : "") + "</div></section>";
  }

  // ── 手牌 ──  o：can 能不能點、on 目前選到哪些、cls（mini 縮小、wrap 換行排）
  function hand(P, o) {
    return '<section class="evx-sec evx-hs ' + (o.cls || "") + '"><div class="evx-sh"><h3>我的手牌</h3><small>' + P.hand.length + ' 張</small></div><div class="evx-hand">' + P.hand.map(function (c) {
      var X = P.traits[c.t], on = o.on.indexOf(c.id) >= 0;
      return '<button type="button" class="evx-card k-' + X.k + (on ? " on" : "") + (o.can ? "" : " dim") + '" id="' + ident("h", c.id) + '" data-v="' + esc(c.id) + '"' + (o.can ? ' data-a="x.card" aria-pressed="' + on + '"' : " disabled") + '><span class="evx-art">' + img("t-" + c.t) + '</span><span class="evx-nm">' + img("i-" + X.k, "evx-ki") + "<strong>" + esc(X.n) + '</strong></span><b class="f' + (c.f < 0 ? " neg" : "") + '" aria-label="食物 ' + sgn(c.f) + '">' + sgn(c.f) + "</b><small>" + esc(X.d) + "</small></button>";
    }).join("") + (P.hand.length ? "" : '<p class="evx-no">沒有手牌</p>') + "</div></section>";
  }
  // 選到的牌：完整說明；出牌時加上四種用法
  function use(P, card, how) {
    var X = P.traits[card.t], md = function (k, t, ic) { return '<button type="button" class="' + (mode === k ? "on" : "") + '" id="evx-m-' + k + '" data-a="x.mode" data-v="' + k + '" aria-pressed="' + (mode === k) + '">' + img(ic) + "<span>" + t + "</span></button>"; };
    return '<section class="evx-use k-' + X.k + '"><div class="evx-ds"><span class="evx-pc">' + img("t-" + card.t) + '<b class="f' + (card.f < 0 ? " neg" : "") + '">' + sgn(card.f) + "</b></span><div><h3>" + img("i-" + X.k, "evx-ki") + esc(X.n) + "<small>" + esc(P.kinds[X.k]) + "</small></h3><p>" + esc(X.d) + "</p><p class=\"evx-tip\">" + esc(X.c) + "</p></div></div>" + (how ? '<div class="evx-seg">' + md("trait", "當特性", "i-" + X.k) + md("bs", "體型 +1", "i-bs") + md("pop", "族群 +1", "i-pop") + md("new", "新物種", "i-egg") + "</div>" : "") + "</section>";
  }

  // ── 上回合的結果 ──
  function facts(r) {
    var L = [];
    if (r.ate != null) L.push("吃到 " + r.ate + " 份");
    if (r.hunt) L.push("獵捕 " + r.hunt + " 次"); if (r.hurt) L.push("被獵捕 " + r.hurt + " 次");
    if (r.starve) L.push("<em>餓死 " + r.starve + " 個族群</em>"); if (r.dead) L.push("<em>" + r.dead + " 個物種滅絕</em>");
    if (!r.starve && !r.dead) L.push("平安");
    return L.join("・");
  }
  var WHY = { full: "吃飽", hardy: "挨餓，耐餓", starve: "挨餓", dead: "挨餓，滅絕", fertile: "吃飽，多產" };
  function results(P) { // 每個人的每個物種：吃飽、挨餓、族群減少、滅絕、多產
    return '<div class="evx-res">' + P.report.slice().sort(function (a, b) { return (b.pid === me()) - (a.pid === me()); }).map(function (r) {
      return '<div class="evx-rs"><p class="evx-cap">' + face(P, r.pid) + "<b>" + N(P, r.pid) + "</b><span>" + facts(r) + "</span></p>" + (r.sp || []).map(function (x) {
        return '<p class="evx-ro w-' + x.why + '"><span class="evx-tt">' + ((x.t || []).map(function (t) { return P.traits[t] ? '<i class="k-' + P.traits[t].k + '">' + img("t-" + t) + "</i>" : ""; }).join("") || "<u>沒有特性</u>") + "</span><b>" + WHY[x.why] + "</b><em>族群 " + (x.from === x.to ? x.to : x.from + " → " + x.to) + "</em></p>";
      }).join("") + "</div>";
    }).join("") + "</div>";
  }
  function report(P) {
    if (!P.report || P.step !== "food") return "";
    return '<section class="evx-sec evx-rep"><div class="evx-sh"><h3>上回合的結果</h3><button type="button" class="evx-fo" id="evx-rep" data-a="x.sheet" data-v="rep">查看完整結果</button></div><div class="evx-bx">' + P.report.map(function (r) { return "<p>" + face(P, r.pid) + "<b>" + N(P, r.pid) + "</b><span>" + facts(r) + "</span></p>"; }).join("") + "</div></section>";
  }

  // ── 最下面的按鈕 ──
  function dock(P, mp) {
    var playing = isPlaying(P, mp), card = handCard(P, sel);
    if (P.step === "food") return card ? btn("cancel", "取消", null, "alt") + btn("food", "放入水源區", null, "go") : P.myFood ? "" : btn("food", "放入水源區", null, "go", 1);
    if (P.step === "play") {
      if (playing) return (card ? btn("cancel", "取消", null, "alt") : P.turns ? "" : btn("reset", "全部重設", null, "alt", !P.moved)) + btn("done", "結束出牌", null, card ? "alt" : "go");
      return !P.turns && mp.done ? btn("reset", "全部重設", null, "alt", !P.moved) + btn("undone", "返回修改", null, "alt") : "";
    }
    if (P.step !== "feed") return "";
    if (hunt) return btn("payCancel", "取消", null, "alt") + btn("payGo", "棄牌並獵捕", null, "hunt", pay.length !== hunt.pay);
    if (smart) return btn("payCancel", "取消", null, "alt") + btn("smartGo", "棄置 1 張取得 2 份", null, "go", pay.length !== 1);
    if (hunter) return btn("hunter", "取消獵捕", hunter, "alt");
    return btn("sheet", "查看手牌（" + P.hand.length + "）", "hand", "alt") + (mp.auto || hungryN(mp) ? btn("auto", mp.auto ? "改為手動餵食" : "剩餘自動餵食", null, mp.auto ? "go" : "alt") : "");
  }

  // ── 整頁 ──
  function playView(P) {
    var M = me(), mp = P.players[M], ph = phone(), o = say(P, mp), playing = isPlaying(P, mp), card = handCard(P, sel), feed = P.step === "feed", act = playing || (feed && P.turn === M) || (P.step === "food" && mp && !P.myFood);
    var last = feed && P.last && !fresh(P) ? '<p class="evx-last"><b>最新動態</b><span>' + short(P, P.last.text) + "</span></p>" : "";
    var fc = feed && (ph || !fresh(P)) && P.foodCards && P.foodCards.length ? '<section class="evx-sec evx-fcsec"><div class="evx-sh"><h3>所有玩家放入的食物</h3></div>' + foodCards(P) + "</section>" : "";
    var H = function (cls, can, on) { return mp ? hand(P, { cls: cls || "", can: can !== false, on: on || (sel ? [sel] : []) }) : ""; }, my = mp ? mine(P, mp) : "", L = [], C = [], R = others(P), body;
    if (P.step === "settling") body = '<section class="evx-sec evx-rep big"><div class="evx-sh"><h3>第 ' + P.round + " 回合結束</h3></div>" + (P.report ? results(P) : "") + "</section>" + my;
    if (ph) {
      if (P.step === "food") body = pond(P) + H() + (card ? use(P, card, false) : "") + my + report(P) + R;
      else if (P.step === "play") body = (card && playing ? use(P, card, true) : "") + my + H((card || mp && mp.sp.length >= 4) && playing ? "mini" : "", playing) + pond(P) + R; // 物種多的時候手牌用小卡，才能和物種一起放在第一個畫面
      else if (feed) body = hunt || smart ? payFor(P) + H("wrap mini", true, pay) : hunter ? prey(P) : pond(P) + (P.turn === M ? my + last : last + my) + R + fc;
      return app(P, o, ph, act) + '<main class="evx-main">' + body + "</main>" + foot(P, mp) + "</div>";
    }
    if (P.step === "food") { L = [pond(P), card ? use(P, card, false) : report(P)]; C = [my, H()]; }
    else if (P.step === "play") { L = [card && playing ? use(P, card, true) : pond(P)]; C = [my, H("", playing)]; }
    else if (feed) { L = [pond(P), last, fc]; C = hunt || smart ? [payFor(P), H("", true, pay)] : hunter ? [prey(P), H("mini", false)] : [my, H("mini", false)]; }
    else { L = [pond(P)]; C = [body]; }
    return app(P, o, ph, act).replace("@@NOW@@", "") + '<main class="evx-main"><div class="evx-cl">' + L.join("") + '</div><div class="evx-cc">' + now(o) + '<div class="evx-md">' + C[0] + "</div>" + (C[1] || "") + '</div><div class="evx-cr">' + R + foot(P, mp) + "</div></main></div>";
  }
  function app(P, o, ph, act) { return '<div class="evx evx-app ' + (ph ? "ph" : "dk") + " s-" + P.step + (act ? " my" : "") + (P.order.length >= 5 ? " many" : "") + '">' + header(P, o, ph) + (ph ? now(o) : ""); }
  function foot(P, mp) { var d = mp ? dock(P, mp) : ""; return '<footer class="evx-dock' + (busy() ? " busy" : "") + (d ? "" : " off") + '">' + d + "</footer>"; }

  // ── 遊戲結束：排名、每個人的食物、族群、特性 ──
  function parts(P, p) { var X = P.players[p], o = { food: X.bag || 0, pop: 0, trait: 0 }; X.sp.forEach(function (s) { o.food += s.fat; o.pop += s.pop; o.trait += s.traits.length; }); return o; }
  function endView(P) {
    var s = S(), ph = phone(), Q = {}, F = faces(P), sc = function (p) { return P.players[p].score || 0; };
    P.order.forEach(function (p) { Q[p] = parts(P, p); });
    var ids = P.order.slice().sort(function (a, b) { return sc(b) - sc(a) || Q[b].pop - Q[a].pop; }), win = ids.filter(function (p) { return sc(p) === sc(ids[0]) && Q[p].pop === Q[ids[0]].pop; });
    var place = function (p) { return 1 + ids.filter(function (x) { return sc(x) > sc(p) || (sc(x) === sc(p) && Q[x].pop > Q[p].pop); }).length; };
    return '<div class="evx evx-app evx-end ' + (ph ? "ph" : "dk") + " n" + ids.length + (win.length > 1 ? " tie" : "") + '"><main class="evx-main"><section class="evx-win"><h1>遊戲結束</h1><div class="evx-wf n' + win.length + '">' + win.map(function (p) { return '<span class="evx-hf">' + faceImg(F[p], true) + "</span>"; }).join("") + '</div><h2>' + win.map(function (p) { return N(P, p); }).join("、") + "獲勝</h2><p>共 " + P.round + " 回合</p></section>" +
      '<section class="evx-rank"><div class="evx-sh"><h3>最終排名</h3></div><ol>' + ids.map(function (p) {
        var q = Q[p], k = place(p), op = !!open[p];
        return '<li class="p' + Math.min(k, 4) + (p === me() ? " me" : "") + (op ? " op" : "") + '"><button type="button" class="evx-bh" id="' + ident("pl", p) + '" data-a="x.open" data-v="' + esc(p) + '" aria-expanded="' + op + '"><em class="evx-place">' + k + "</em>" + face(P, p) + '<span class="evx-nm"><span class="evx-nl"><b>' + N(P, p) + "</b><strong>" + sc(p) + '<small>分</small></strong></span><span class="evx-pt"><span>' + img("i-plant") + "食物 " + q.food + "</span><span>" + img("i-pop") + "族群 " + q.pop + "</span><span>" + img("back", "evx-bk") + "特性 " + q.trait + '</span></span></span><i class="evx-ar" aria-hidden="true"></i></button>' +
          (op ? '<div class="evx-mn">' + P.players[p].sp.map(function (x) { return mini(P, x, false); }).join("") + "</div>" : "") + "</li>";
      }).join("") + "</ol>" + (P.report ? '<div class="evx-mo">' + btn("sheet", "第 " + P.round + " 回合結束", "rep", "alt") + btn("sheet", "對局紀錄", "log", "alt") + "</div>" : "") + "</section></main>" +
      '<footer class="evx-dock">' + (s.hostId === s.me ? raw("restart", "返回房間", "alt", "evxf-room") + raw("again", "再玩一局", "go", "evxf-again") : '<p class="evx-wt">等待房主選擇</p>' + btn("sheet", "選單", "menu", "alt")) + "</footer></div>";
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, rd = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).evolution || {};
    return '<div class="evx evx-app evx-in ' + (phone() ? "ph" : "dk") + '"><main class="evx-main"><section class="evx-pn"><div class="evx-fan" aria-hidden="true">' + [["def", "sentinel"], ["eat", "longneck"], ["atk", "carnivore"], ["grow", "fertile"]].map(function (k) { return '<span class="k-' + k[0] + '">' + img("t-" + k[1]) + "</span>"; }).join("") + "</div><h1>演化論</h1><p>" + esc(R.intro || "") + "</p>" + (R.win ? '<p class="evx-tip">' + esc(R.win[1] || R.win[0]) + "</p>" : "") +
      '<ul class="evx-re">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<li class="' + (ok ? "ok" : "") + '"><b>' + esc(cut(p.name)) + "</b><small>" + (ok ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></li>"; }).join("") + "</ul>" +
      raw("introReady", rd ? "等待其他玩家" : "準備", "go", "evxn-go", rd) + (I.wait || !s.timerEndsAt ? '<p class="evx-cd">畫面載入完成後開始</p>' : '<p class="evx-cd"><b data-evx-sec="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，全員準備完成即提前開始</p>") +
      '<div class="evx-bs">' + (host ? raw("abortYes", "返回房間", "alt", "evxn-back") + raw("introGo", "立即開始", "alt", "evxn-now") : raw("leave", "離開房間", "alt", "evxn-leave")) + "</div></section></main></div>";
  }

  // ── 點開才看的面板 ──
  function rulesBody() {
    var R = (window.MK_RULES || {}).evolution || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return "<p>" + esc(R.intro || "") + "</p><h4>遊戲流程</h4><ol>" + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul>" + (R.tips && R.tips.length ? "<h4>補充說明</h4><ul>" + R.tips.map(li).join("") + "</ul>" : "") + '<div class="evx-ac">' + btn("sheet", "特性一覽", "traits", "alt") + "</div>";
  }
  function exLi(P, t) { var X = P.traits[t]; return '<li class="k-' + X.k + '"><span class="evx-pc">' + img("t-" + t) + "</span><div><b>" + esc(X.n) + "</b><p>" + esc(X.d) + '</p><p class="evx-tip">' + esc(X.c) + "</p></div></li>"; }
  function sheetBody(P) {
    var i = sheet.indexOf(":"), k = i < 0 ? sheet : sheet.slice(0, i), a = i < 0 ? "" : sheet.slice(i + 1), s = S(), close = function (t) { return btn("sheet", t || "取消", "", "alt"); };
    if (k === "rules") return ["遊戲規則", rulesBody()];
    if (k === "log") return ["對局紀錄", '<ol class="evx-lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + short(P, l.text) + "</li>"; }).join("") + "</ol>"];
    if (k === "menu") {
      var gone = s.players.filter(function (p) { return p.left || p.connected === false; }), host = s.hostId === s.me && s.status === "playing";
      return ["選單", '<p class="evx-rm">房號 <b>' + esc(s.code) + "</b></p>" + (gone.length ? "<p>" + gone.map(function (p) { return esc(cut(p.name)) + (p.left ? "（已離開）" : "（離線）"); }).join("、") + "</p>" : "") + '<div class="evx-vl">' + U.vol() + "</div>" + (host && s.botPace && s.botPace.on ? "<h4>電腦思考時間</h4>" + U.paceSeg() : "") + '<div class="evx-ac">' + btn("sheet", "特性一覽", "traits", "alt") + (host ? btn("sheet", "結束本局", "abort", "alt") : "") + btn("sheet", "離開房間", "leave", "alt") + "</div>"];
    }
    if (k === "abort") return ["結束本局？", '<p>所有玩家將返回房間，本局不計分。</p><div class="evx-ac">' + close() + raw("abortYes", "結束", "hunt", "evx-abort-yes") + "</div>"];
    if (k === "leave") return ["離開房間？", "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="evx-ac">' + close() + raw("leaveYes", "離開", "hunt", "evx-leave-yes") + "</div>"];
    if (k === "tr" && P.traits[a]) { var X = P.traits[a]; return [X.n + "（" + P.kinds[X.k] + "）", '<div class="evx-tr1 k-' + X.k + '"><span class="evx-pc">' + img("l-" + a) + "</span><div><p>" + esc(X.d) + '</p><p class="evx-tip">' + esc(X.c) + '</p></div></div><div class="evx-ac">' + btn("sheet", "查看全部特性", "traits", "alt") + "</div>"]; }
    if (k === "sp") { // 一個物種的所有特性
      var q0 = a.split("|"), Z = P.players[q0[0]] && find(P, q0[0], q0[1]); if (!Z) return null;
      return [q0[0] === me() ? "我的物種" : cut(P.names[q0[0]]) + "的物種", "<p>體型 " + Z.bs + "・族群 " + Z.pop + (Z.fat ? "・儲糧 " + Z.fat : "") + "</p>" + '<ul class="evx-ex">' + Z.traits.concat(Z.hidden).map(function (t) { return P.traits[t.t] ? exLi(P, t.t) : "<li><b>蓋著</b></li>"; }).join("") + "</ul>"];
    }
    if (k === "traits") return ["特性一覽", Object.keys(P.kinds).map(function (q) { return "<h4>" + img("i-" + q, "evx-ki") + esc(P.kinds[q]) + "</h4><ul class=\"evx-ex\">" + Object.keys(P.traits).filter(function (t) { return P.traits[t].k === q; }).map(function (t) { return exLi(P, t); }).join("") + "</ul>"; }).join("")];
    if (k === "hand") return ["我的手牌", hand(P, { can: false, on: [], cls: "wrap all dlg" })];
    if (k === "rep" && P.report) return ["第 " + (P.step === "food" ? P.round - 1 : P.round) + " 回合結束", results(P) + '<div class="evx-ac sticky">' + btn("sheet", "關閉", "", "go") + "</div>"];
    return null;
  }
  function sheetHtml(P) {
    var x = sheet && sheetBody(P); if (!x) return "";
    return '<div class="evx evx-ly"><button type="button" class="evx-ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="evx-dlg k-' + sheet.split(":")[0] + '" role="dialog" aria-modal="true" aria-labelledby="evxdt"><div class="evx-dh"><h3 id="evxdt" tabindex="-1">' + esc(x[0]) + '</h3><button type="button" id="evxdx" data-a="x.sheet" data-v="">關閉</button></div><div class="evx-db">' + x[1] + "</div></div></div>";
  }

  // ── 狀態變化 ──
  function busy() { return !!sent && sent === skey; }
  function fxOf(id) { var f = fx[id]; return f && Date.now() - f.at < 5000 ? f : null; }
  function mark(id, t, bad) { fx[id] = { t: t, bad: !!bad, at: Date.now() }; clearTimeout(fxT); fxT = setTimeout(function () { if (U && U.inRoom() && document.querySelector(".evx-app")) U.render(); }, 5100); }
  // 比對前後兩份資料，看出哪個物種多吃了（長頸、儲糧、搶食、分食、智力、雜食），或被獵捕
  function effects(a, P) {
    var B = {}; P.order.forEach(function (o) { (a.players[o] ? a.players[o].sp : []).forEach(function (s) { B[s.id] = s; }); });
    if (a.step !== "feed" && P.step === "feed") {
      P.order.forEach(function (o) { P.players[o].sp.forEach(function (s) {
        var f0 = B[s.id] ? B[s.id].fat : 0, used = Math.min(f0, s.pop), nk = s.food + s.fat - f0, L = [];
        if (used) L.push("吃儲糧 " + used + " 份"); if (nk > 0) L.push("長頸 +" + nk); if (L.length) mark(s.id, L.join("・"));
      }); });
      return;
    }
    if (a.step !== "feed" || P.step !== "feed" || a.round !== P.round || !P.last || !a.last || a.last.seq === P.last.seq) return;
    var t = P.last.text, up = [];
    P.order.forEach(function (o) { P.players[o].sp.forEach(function (s) { var b = B[s.id]; if (!b) return; var d = s.food + s.fat - b.food - b.fat; if (s.pop < b.pop) mark(s.id, "被獵捕，族群 -" + (b.pop - s.pop), 1); else if (d > 0) up.push({ s: s, d: d, fat: s.fat - b.fat, first: o === a.turn }); }); });
    var share = /分給鄰居/.test(t) && up.length > 1, eater = up.slice().sort(function (x, y) { return share ? has(y.s, "cooperation") - has(x.s, "cooperation") || y.d - x.d : y.d - x.d; })[0];
    up.forEach(function (x) {
      var L = [], n = x.d - Math.max(0, x.fat);
      if (x !== eater) L.push("分食 +1");
      else {
        if (n > 0) L.push(/聰明物種/.test(t) ? "智力 +" + n : /自行找到/.test(t) ? "雜食 +" + n : /獵捕了/.test(t) ? "獵捕 +" + n : has(x.s, "foraging") && x.d > 1 ? "搶食 +" + n : "+" + n);
        if (x.fat > 0) L.push("儲糧 +" + x.fat);
      }
      mark(x.s.id, L.join("・"));
    });
  }
  function watch(P) {
    var s = S(), g = s.gid || "", mp = P.players[me()], playing = isPlaying(P, mp);
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    var u = [g, s.status, P.step, P.turn, P.round, P.step === "feed" && P.last ? P.last.seq : "", P.myFood ? P.myFood.id : "", playing ? 1 : 0].join("|");
    var k = u + "|" + P.hand.map(function (c) { return c.id; }).join() + "|" + (mp ? mp.sp.map(function (x) { return [x.id, x.bs, x.pop, x.food, x.fat, x.traits.length + x.hidden.length].join(); }).join(";") + (mp.auto ? "a" : "") + (mp.done ? "d" : "") : "");
    if (prev && prev.g === g && prev.P !== P) {
      if (prev.P.step !== P.step || (P.last && prev.P.last && prev.P.last.seq !== P.last.seq)) effects(prev.P, P);
      if (prev.P.step === "play" && P.step === "feed") flip = true;
      if (prev.P.step !== "food" && P.step === "food" && P.report) { sheet = "rep"; back = ""; } // 回合結束：先給大家看這回合的結果
    }
    if (u !== ukey) {
      if (ukey && P.step !== "food" && sheet === "rep" && s.status === "playing") sheet = "";
      if (ukey && playing && /^(rules|log|tr|traits|hand|sp)/.test(sheet)) sheet = ""; // 輪到自己時收掉面板
      ukey = u; clearPick();
    }
    if (k !== skey) { skey = k; sent = ""; }
    if (s.status === "ended" && /^(tr|traits|hand|rep|sp)/.test(sheet) && prev && prev.st !== "ended") sheet = "";
    if (sel && !handCard(P, sel)) { sel = null; rep = null; }
    if (rep && !find(P, me(), rep)) rep = null;
    if (hunter && !(P.targets && P.targets[hunter] && P.targets[hunter].length)) { hunter = null; hunt = null; }
    pay = pay.filter(function (id) { return handCard(P, id); });
    if (again && mp && P.step === "play" && !mp.done) { again = false; setTimeout(function () { act("reset"); }, 0); } // 出完後按「全部重設」：先收回「結束出牌」，再重設
    if (P.step !== "play") again = false;
    var tk = [g, P.step, P.round, P.step === "feed" ? P.turn === me() : playing, !!sel, hunter, !!hunt, smart].join("|"); // 換到下一步就回到最上面
    if (tk !== tkey) { tkey = tk; top0 = true; }
    prev = { g: g, P: P, st: s.status };
  }
  function still() { return !document.body.animate || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function after() {
    if (!document.querySelector(".evx-app")) return;
    if (top0) { top0 = false; document.querySelectorAll(".evx-app .evx-main, .evx-app .evx-md").forEach(function (m) { m.scrollTop = 0; }); }
    document.querySelectorAll(".evx-hand .evx-card.on").forEach(function (c) { var h = c.parentNode, l = c.offsetLeft - h.offsetLeft; if (l < h.scrollLeft || l + c.offsetWidth > h.scrollLeft + h.clientWidth) h.scrollLeft = l - (h.clientWidth - c.offsetWidth) / 2; });
    if (flip) { flip = false; if (!still()) document.querySelectorAll(".evx-app .evx-mine .evx-tr:not(.em) .evx-pc, .evx-app .evx-fcs li, .evx-app .evx-rv li").forEach(function (e, i) { e.animate([{ transform: "rotateY(90deg)", opacity: .3 }, { transform: "none", opacity: 1 }], { duration: 360, delay: 50 * Math.min(i, 8), easing: "ease-out", fill: "backwards" }); }); }
  }
  function act(a, d) {
    if (busy()) return;
    var k0 = skey; sent = skey; sentN = S().notice ? S().notice.seq : 0; U.send(a, d || {}); U.render();
    setTimeout(function () { if (sent === k0 && skey === k0) { sent = ""; U.render(); } }, 4000);
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }

  V.evolution = {
    cls: "evx-on",
    // 遊戲結束的那一刻：先停在最後一回合的結算，等全站的終局提示播完才換到排名
    settlement: function (v) { return Object.assign({}, v, { status: "playing", turnId: null, timerEndsAt: null, party: Object.assign({}, v.party, { step: "settling" }) }); },
    full: function (P) { return !!P && P.kind === "evolution"; },
    intro: function () { U = window.MK_UI; return intro(); },
    after: after,
    reset: reset,
    view: function (P) {
      U = window.MK_UI; watch(P);
      return (S().status === "ended" || P.step === "over" ? endView(P) : playView(P)) + sheetHtml(P);
    },
    click: function (a, v) {
      U = window.MK_UI; var P = S().party, M = me();
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); var b = document.querySelector(".evx-dlg .evx-db"); if (b) b.scrollTop = 0; return focus("evxdt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P) return;
      if (a === "open") { open[v] = !open[v]; return U.render(); }
      if (a === "fold") { fold = !fold; return U.render(); }
      if (busy()) return;
      if (a === "card") {
        if (hunt || smart) { var n = hunt ? hunt.pay : 1, i = pay.indexOf(v); if (i >= 0) pay.splice(i, 1); else if (n === 1) pay = [v]; else if (pay.length < n) pay.push(v); return U.render(); }
        sel = sel === v ? null : v; mode = "trait"; rep = null; return U.render();
      }
      if (a === "food") return sel && act("food", { card: sel });
      if (a === "mode") { mode = v; rep = null; return U.render(); }
      if (a === "cancel") { if (rep) rep = null; else sel = null; return U.render(); }
      if (a === "newsp") { var c0 = sel; sel = null; return act("newsp", { card: c0, side: v }); }
      if (a === "put") {
        var s = find(P, M, v), c = sel, m0 = mode;
        if (mode === "trait" && s && s.traits.length + s.hidden.length >= P.maxTraits) { rep = v; return U.render(); }
        sel = null; return act(m0, { card: c, sp: v });
      }
      if (a === "rep") { var d = { card: sel, sp: rep, replace: v }; sel = null; rep = null; return act("trait", d); }
      if (a === "reset" && P.players[M].done) { again = true; return act("undone"); }
      if (a === "done" || a === "undone" || a === "reset" || a === "auto") { sel = null; rep = null; return act(a); }
      if (a === "eat") return act("eat", { sp: v });
      if (a === "scrap" || a === "dig") { var e = { sp: v }; e[a] = 1; return act("eat", e); }
      if (a === "stop") return act("stop", { sp: v });
      if (a === "smart") { smart = v; hunter = null; hunt = null; pay = []; return U.render(); }
      if (a === "smartGo") return pay.length === 1 && act("eat", { sp: smart, smart: 1, card: pay[0] });
      if (a === "hunter") { hunter = hunter === v ? null : v; hunt = null; smart = null; pay = []; return U.render(); }
      if (a === "hunt") {
        var q = v.split("|"), x = (P.targets && P.targets[hunter] || []).filter(function (y) { return y.o === q[0] && y.t === q[1]; })[0];
        if (!x) return;
        if (x.pay) { hunt = x; pay = []; return U.render(); }
        return act("eat", { sp: hunter, owner: q[0], target: q[1] });
      }
      if (a === "payCancel") { hunt = null; smart = null; pay = []; return U.render(); }
      if (a === "payGo") return hunt && pay.length === hunt.pay && act("eat", { sp: hunter, owner: hunt.o, target: hunt.t, cards: pay.join(",") });
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉面板或取消選擇，Tab 留在面板裡
    if (!document.querySelector(".evx-app") || !U) return;
    var d = document.querySelector(".evx-dlg");
    if (e.key === "Escape" && (sheet || sel || hunter || smart)) { e.preventDefault(); return V.evolution.click(sheet ? "sheet" : sel ? "cancel" : hunt || smart ? "payCancel" : "hunter", sheet ? "" : hunter); }
    if (e.key !== "Tab" || !d) return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".evx-app")) U.render(); }, 80); });
})();
