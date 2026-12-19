// 化妝舞會：遊戲畫面（深茄紫的燭光舞廳、紫色絲綢按鈕；和情書、璀璨寶石同一套宮廷風格）。主程式 app.js 透過 MK_VIEWS.masq 呼叫
// 目前接手「輪到某人行動」（step === "turn"）的整頁畫面，照電腦版和手機版「輪到我」的定案設計，含交換和宣告的選擇；開場、有人宣告、翻開、使用能力、最後排名還在做，暫時交回 app.js 的 masqView
// 規則、倒數、權限都以房主的遊戲引擎為準（src/party.js 的 Room.modes.masq），這裡只負責顯示和送出 swap、look、announce
// 保密：開場結束後，別人的面具、中間的面具、我自己現在的面具都不在資料裡，這裡也不推測；畫面上只有「我最後看到自己是誰」（引擎給的 memo）
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  // 畫面狀態，只留在自己的裝置上：mode 是正在做的選擇（swap 交換、claim 宣告），pick 是選了誰（玩家 id 或中間的 c0…），ann 是要宣告的面具
  var mode = "", pick = "", ann = "", key = "", sent = "", sentN = 0, sheet = "", back = "", gid = "", loaded = false;

  function S() { return U.S(); }
  function esc(x) { return U.esc(x); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 名字很長時，在標題、按鈕和「剛剛發生的事」裡縮短（中文 6 個字、英文 12 個字以內照原樣）
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), W = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + W(c); }, 0) <= 12) return a.join(""); for (var i = 0; w + W(a[i]) <= 9; i++) { w += W(a[i]); o += a[i]; } return o + "…"; }
  function nick(id) { return esc(cut(ply(id).name || "？")); }
  function nm(id) { return id === S().me ? "我" : nick(id); }
  function slot(P, id) { var i = P.center.indexOf(id); return i >= 0 ? "中間第 " + (i + 1) + " 張" : nick(id); }
  // 遊戲送來的句子：自己的名字改成「我」，太長的名字縮短
  function say(t) {
    var L = S().players.map(function (p) { return { n: p.name, t: p.id === S().me ? "我" : cut(p.name) }; }).sort(function (a, b) { return b.n.length - a.n.length; });
    L.forEach(function (x, i) { t = t.split(x.n).join("\u0001" + i + "\u0002"); });
    return esc(t.replace(/\u0001(\d+)\u0002/g, function (m, i) { return L[i].t; })).replace(/([^\x00-\xff]) (?=[^\x00-\xff])/g, "$1");
  }
  function off(id) { var p = ply(id); return p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function A(n) { return "masq/img/" + n + ".webp?v=@@MASQ_V@@"; }
  function img(n, cls, alt) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="' + (alt || "") + '" draggable="false">'; }
  function head(k) { return window.MQ_ART && MQ_ART[k] ? img(MQ_ART[k].h, "hd") : '<i class="hd na"></i>'; } // 面具人物的小頭像（檔名看不出是誰）
  function phone() { return !(innerWidth >= 1000 && innerHeight >= 560); } // 和 masq.css 的 @media 一致
  function myTurn(P) { return S().status === "playing" && P.step === "turn" && P.turn === S().me; }
  function seated(P) { return P.order.indexOf(S().me) >= 0; }

  // ── 小零件 ──
  var IC = { close: "M6 6l12 12M18 6L6 18", lock: "M6.5 11h11v8.5h-11zM8.8 11V8a3.2 3.2 0 0 1 6.4 0v3", ok: "M4.5 12.5l5 5L19.5 7", prev: "M15 5l-7 7 7 7" };
  function ic(n) { return '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  // 八位舞會賓客：跟著人走（房號加玩家），同一間房裡從開場到再玩一次都是同一位；撞到就換下一位，所以同一局不會重複
  function guests(ids) {
    var used = {}, out = {};
    ids.slice().sort().forEach(function (id) {
      var t = "mq" + (S().code || "") + id, h = 11, i; for (i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) % 10007;
      for (i = h % 8; used[i]; i = (i + 1) % 8); used[i] = 1; out[id] = "g-" + i;
    });
    return out;
  }
  function avatar(P, id) { var g = guests(P.order)[id], w = (S().endGameState && S().endGameState.threats || []).indexOf(id) >= 0; return '<span class="mq-av' + (w ? " eg-glow" : "") + '" aria-hidden="true">' + (g ? img(g) : "") + "</span>"; }
  function backCard(cls) { return '<span class="mq-cd ' + (cls || "") + '" role="img" aria-label="蓋著的面具">' + img("back") + "</span>"; }
  function coins(P, id) {
    var c = P.coins[id] || 0, hi = c >= P.goal - 2, lo = c <= 2;
    return '<span class="mq-cn' + (hi ? " hi" : lo ? " lo" : "") + '" role="img" aria-label="' + c + " 枚金幣，目標 " + P.goal + ' 枚">' + img("coin") + "<b>" + c + '</b><small><i class="sl">／</i>' + P.goal + "</small></span>";
  }
  function warn(P, id) { var c = P.coins[id] || 0; return c >= P.goal - 2 ? '<span class="mq-tg y">快到 ' + P.goal + " 枚</span>" : c <= 2 ? '<span class="mq-tg r">只剩 ' + c + " 枚</span>" : ""; }
  function title(t) { return '<h2 class="mq-tt2"><i></i><span>' + t + "</span><i></i></h2>"; }

  // ── 倒數：「輪到你 🕯 00:45」，蠟燭夾在中間（定案設計）──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function mmss(s) { return (s < 600 ? "0" : "") + Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
  function clock() {
    var end = S().timerEndsAt; if (!end) return "";
    var s = secs(end);
    return '<span class="mq-ck' + (s <= 10 ? " low" : "") + '" role="timer" aria-label="剩餘 ' + s + ' 秒">' + img("candle", "cd") + '<b data-mq-clk="' + end + '">' + mmss(s) + "</b></span>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".mqx [data-mq-clk]").forEach(function (el) { var s = secs(+el.getAttribute("data-mq-clk")), t = mmss(s); if (el.textContent !== t) { el.textContent = t; var c = el.closest(".mq-ck"); if (c) { c.classList.toggle("low", s <= 10); c.setAttribute("aria-label", "剩餘 " + s + " 秒"); } } });
  }, 250);

  // ── 誰說過自己是誰：從這一局公開的紀錄找（「小滿：「我是皇后！」」），之後被換過面具就拿掉 ──
  function said(P) {
    var L = S().log || [], out = {}, i, st = 0, byName = {};
    S().players.forEach(function (p) { byName[p.name] = byName[p.name] ? "?" : p.id; });
    for (i = L.length - 1; i >= 0; i--) if (/^化妝舞會開始！/.test(L[i].text)) { st = i; break; }
    L.slice(st).forEach(function (l) {
      var m = /^(.+)：「(?:不，)?我(?:才)?是(.+?)！」$/.exec(l.text), w = /^(.+?) 拿了自己和(.+)的面具到桌子底下/.exec(l.text);
      if (m && byName[m[1]] && byName[m[1]] !== "?") out[byName[m[1]]] = m[2];
      if (w) [w[1], w[2]].forEach(function (n) { if (byName[n] && byName[n] !== "?") delete out[byName[n]]; });
    });
    return out;
  }

  // ── 玩家 ──
  function canPick(P, id) { return myTurn(P) && mode === "swap" && id !== S().me && (P.order.indexOf(id) >= 0 || P.center.indexOf(id) >= 0); }
  function seat(P, id, pos, extra, sd) {
    var me = id === S().me, tn = P.turn === id, can = canPick(P, id), on = can && pick === id, o = off(id), my = me && myTurn(P);
    var tag = on ? '<span class="mq-tg pl">' + ic("ok") + "已選</span>" : my ? '<span class="mq-tg pl">輪到你</span>' : tn ? '<span class="mq-tg pl">' + (o ? o + "，等時間到" : "正在行動") + "</span>" : o ? '<span class="mq-tg o">' + o + "</span>" : sd && sd[id] ? '<span class="mq-tg pl">說自己是' + esc(sd[id]) + "</span>" : warn(P, id);
    var cls = "mq-seat" + (me ? " me" : "") + (tn ? " on" : "") + (can ? " can" : "") + (on ? " sel" : "") + (tag ? " tg" : "") + (extra || ""), st = ' style="--x:' + pos[0] + ";--y:" + pos[1] + '"';
    var body = (tn ? '<span class="cr" aria-hidden="true"></span>' : "") + tag + avatar(P, id) + backCard() + '<b class="nm">' + (me ? "我" : esc(ply(id).name || "？")) + "</b>" + coins(P, id);
    return can ? '<button type="button" class="' + cls + '" id="mqs-' + P.order.indexOf(id) + '" data-a="x.pick" data-id="' + esc(id) + '" aria-pressed="' + on + '"' + st + ">" + body + "</button>" : '<div class="' + cls + '"' + st + ">" + body + "</div>";
  }
  function others(P) { // 從我左手邊（下一位行動的人）開始，順時針排
    var o = P.order, i = o.indexOf(S().me); if (i < 0) return o.slice();
    return o.slice(i + 1).concat(o.slice(0, i));
  }
  function center(P, pos, ph) {
    var c = P.court, n = P.center.length, mids = P.center.map(function (id, i) {
      var can = canPick(P, id), on = can && pick === id, lab = ph ? "" : "<small>中間面具 " + (i + 1) + "</small>";
      return can ? '<button type="button" class="mq-mc' + (on ? " sel" : "") + '" id="mqc-' + i + '" data-a="x.pick" data-id="' + id + '" aria-pressed="' + on + '" aria-label="中間第 ' + (i + 1) + ' 張面具">' + backCard() + lab + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>" : '<span class="mq-mc">' + backCard() + lab + "</span>";
    }).join("");
    var court = '<div class="mq-court"' + (ph ? "" : ' style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '"') + ">" + (ph ? "" : "<p>法院的金幣</p>") + img(c ? "court" : "court0", "ch") + "<p" + (ph ? "" : ' class="n"') + ">" + (ph ? "法院金幣：<b>" + c + "</b>" : "<b>" + c + "</b> 枚金幣") + "</p></div>";
    var mid = n ? '<div class="mq-mid n' + n + '"' + (ph ? "" : ' style="--x:' + pos.mid[0] + ";--y:" + pos.mid[1] + '"') + '><span class="mm">' + mids + "</span>" + (ph ? "<small>中間面具</small>" : "") + "</div>" : "";
    return ph ? '<div class="mq-ct" style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '">' + court + mid + "</div>" : court + mid;
  }
  // 座位的位置（設計圖的座標：手機在 390×360 的桌面、電腦在 944×510 的桌面，單位都是設計像素）
  // 我在最下面正中間；其他人從我左手邊開始順時針；右下角空著的位置放「剛剛發生的事」
  var PH = { LB: [70, 232], LM: [70, 138], LT: [98, 44], T: [195, 44], RT: [292, 44], RM: [320, 138], RB: [320, 232] };
  var PHC = { LB: [70, 268], LM: [70, 198], LT: [70, 128], L0: [70, 58], R0: [320, 58], RT: [320, 128], RM: [320, 198] }; // 7、8 人：精簡的框
  var DK = { LB: [151, 336], LM: [151, 240], LT: [151, 144], T: [472, 83], RT: [793, 144], RM: [793, 240], RB: [793, 336] };
  var DKC = { LB: [151, 392], LM: [151, 268], LT: [151, 144], T: [472, 70], RT: [793, 144], RM: [793, 268], RB: [793, 392] };
  function layout(k, ph) {
    var S6 = (ph ? { 2: ["LM", "RM"], 3: ["LM", "T", "RM"], 4: ["LB", "LT", "RT", "RB"], 5: ["LB", "LM", "LT", "RT", "RM"], 6: ["LB", "LM", "LT", "RT", "RM", "RB"], 7: ["LB", "LM", "LT", "L0", "R0", "RT", "RM"] }
      : { 2: ["LM", "RM"], 3: ["LM", "T", "RM"], 4: ["LB", "LT", "RT", "RB"], 5: ["LB", "LT", "T", "RT", "RB"], 6: ["LB", "LM", "LT", "RT", "RM", "RB"], 7: ["LB", "LM", "LT", "T", "RT", "RM", "RB"] })[k] || [];
    var cmp = k >= 6, M = ph ? (k >= 7 ? PHC : PH) : cmp ? DKC : DK;
    var o = { seats: S6.map(function (s) { return M[s]; }), cmp: cmp };
    if (ph) {
      o.me = [195, 314]; o.court = [195, { 2: 150, 3: 162, 4: 162, 5: 130 }[k] || 124];
      o.ev = k === 4 ? [312, 138] : k >= 6 ? [195, 212] : [312, 240]; o.evc = k >= 6; // 7、8 人局右下角有人坐，放到法院下面
    } else {
      o.me = [472, 430]; o.ev = [787, cmp ? 470 : 462];
      o.court = [k === 2 ? 360 : k <= 4 ? 345 : 472, k <= 4 ? 250 : 240]; o.mid = [k === 2 ? 560 : 595, k <= 4 ? 250 : 240];
    }
    return o;
  }
  function table(P, ph) {
    var o = others(P), k = o.length, L = layout(k, ph), sd = said(P), h = "", u = function (p) { return [p[0] + "", p[1] + ""]; };
    o.forEach(function (id, i) { h += seat(P, id, u(L.seats[i] || [195, 44]), "", sd); });
    h += center(P, { court: u(L.court), mid: L.mid ? u(L.mid) : null }, ph);
    if (seated(P)) h += seat(P, S().me, u(L.me), "", sd);
    if (P.last) h += '<section class="mq-ev" style="--x:' + L.ev[0] + ";--y:" + L.ev[1] + '" aria-live="polite"><small>剛剛發生的事：</small><p>' + say(short(P.last.text)) + "</p></section>";
    return '<main class="mq-tb n' + k + (L.cmp ? " cmp" : "") + (L.evc ? " evc" : "") + '" aria-label="舞會的桌子"><div class="bx">' + h + "</div></main>";
  }

  // ── 剛剛發生的事、我的記憶 ──
  // 交換的句子比較長，畫面上改短一點（意思不變）：「A 拿了自己和 B 的面具到桌子底下，交換（或假裝交換）」→「A 和 B 交換（或假裝交換）了面具」
  function short(t) { return String(t || "").replace(/^(.+?) 拿了自己和(.+)的面具到桌子底下，交換（或假裝交換）$/, "$1 和 $2 交換（或假裝交換）了面具"); }
  function memo(P, ph) {
    var M = P.memo; if (!M || !P.masks[M.mask]) return "";
    var n = esc(P.masks[M.mask].n), warnT = M.fresh ? "" : '<em>' + img("i-alert") + "可能被換過了</em>", th = '<span class="hf">' + head(M.mask) + "</span>";
    if (ph) return '<section class="mq-mm' + (M.fresh ? "" : " old") + '" aria-label="我的記憶"><p>' + (M.fresh ? "<small>我的記憶：</small>" : "") + "<span>我最後看到自己是<b>" + n + "</b></span></p>" + th + warnT + "</section>";
    return '<section class="mq-mm' + (M.fresh ? "" : " old") + '" aria-label="我的記憶"><h3>我的記憶</h3><p><span>我最後看到自己是：<b>' + n + "</b></span>" + th + "</p>" + warnT + "</section>";
  }

  // ── 輪到我的操作 ──
  function plan(P) { // 主要按鈕要寫清楚會發生什麼
    // 按鈕放不下一行時，從括號前面換行（兩段各自不拆開）
    var two = function (x, y) { return '<i class="nw">' + x + '</i><i class="nw">' + y + "</i>"; };
    if (mode === "swap") return pick ? { go: 1, a: two("和" + slot(P, pick) + "交換面具", "（真的換）"), b: two("和" + slot(P, pick) + "交換面具", "（假裝換）") } : { a: "真的換", b: "假裝換" };
    if (mode === "claim") { var m = ann && P.masks[ann]; return m ? { go: 1, a: "我要宣告：我是" + esc(m.n) + "，" + esc(m.d) } : { a: "先選一個面具" }; }
    return {};
  }
  function acts(P) {
    var lk = sent && sent === key, p = plan(P), must = P.mustSwap, why = '<small class="why">前 4 個回合只能交換</small>';
    if (!seated(P)) return '<div class="mq-acts"><p class="mq-wt">你正在旁觀這一局，可以看大家玩，但是不能操作。</p></div>';
    if (!myTurn(P)) return '<div class="mq-acts wt"><button type="button" class="mq-b off" disabled><span>' + (P.step === "turn" ? "等" + nick(P.turn) + "行動" : "請稍候") + "</span></button></div>";
    if (mode === "swap") {
      var d = p.go && !lk ? "" : " disabled", hint = pick ? "" : '<small class="why">先點一位玩家' + (P.center.length ? "或中間的面具" : "") + "</small>";
      return '<div class="mq-acts three sw"><button type="button" class="mq-b" id="mqb-real" data-a="x.swap" data-v="1"' + d + "><span>" + (lk ? "送出中…" : p.a) + "</span>" + hint + '</button><button type="button" class="mq-b" id="mqb-fake" data-a="x.swap" data-v="0"' + d + "><span>" + (lk ? "送出中…" : p.b) + "</span>" + hint + '</button><button type="button" class="mq-b2 bk" id="mqb-back" data-a="x.mode" data-v=""' + (lk ? " disabled" : "") + ">" + ic("prev") + "<span>返回</span></button></div>" +
        (pick ? '<p class="mq-lk">真的換和假裝換，在大家眼中一模一樣</p>' : "");
    }
    return '<div class="mq-acts three"><button type="button" class="mq-b" id="mqb-swap" data-a="x.mode" data-v="swap"' + (lk ? " disabled" : "") + ">" + img("i-swap", "bi") + '<span>交換面具</span></button><button type="button" class="mq-b" id="mqb-look" data-a="x.look"' + (must || lk ? " disabled" : "") + ">" + (must ? '<i class="bl">' + ic("lock") + "</i>" : img("i-peek", "bi")) + "<span>偷看自己</span>" + (must ? why : "") + '</button><button type="button" class="mq-b" id="mqb-claim" data-a="x.mode" data-v="claim"' + (must || lk ? " disabled" : "") + ">" + (must ? '<i class="bl">' + ic("lock") + "</i>" : img("i-claim", "bi")) + "<span>宣告身分</span>" + (must ? why : "") + "</button></div>" +
      (lk ? '<p class="mq-lk">送出中…</p>' : "");
  }
  function nowText(P) {
    if (!myTurn(P)) return "輪到" + nick(P.turn);
    if (mode === "swap") return pick ? "和" + slot(P, pick) + "交換" : "選交換對象";
    return "輪到你";
  }
  function list(P) { // 這場的面具與能力：名稱和能力都從資料讀
    return '<ul class="mq-ls' + (P.uniq.length > 6 ? " many" : "") + '">' + P.uniq.map(function (k) { var n = P.setKeys.filter(function (x) { return x === k; }).length; return '<li><span class="hf">' + head(k) + "</span><div><b>" + esc(P.masks[k].n) + (n > 1 ? "<small>×" + n + "</small>" : "") + "</b><p>" + esc(P.masks[k].d) + "</p></div></li>"; }).join("") + "</ul>";
  }

  // ── 整頁 ──
  function header(P, ph) {
    var now = '<p class="mq-now' + (myTurn(P) ? " my" : "") + '"><span>' + nowText(P) + "</span>" + clock() + "</p>";
    return '<header class="mq-hd"><h1 class="mq-tt"><span class="cr" aria-hidden="true"></span><span>化妝舞會</span></h1><span class="mq-rd">' + esc(P.progress || "") + "</span>" + (ph ? "" : now) +
      '<button type="button" class="mq-mn" id="mqb-menu" data-a="x.sheet" data-v="menu"><span>選單</span>' + img("i-menu", "bi") + "</button></header>" +
      (ph ? '<div class="mq-st">' + now + '<button type="button" class="mq-ab" id="mqb-list" data-a="x.sheet" data-v="masks"><span>面具能力</span>' + img("back", "bc") + "</button></div>" : "");
  }
  function playView(P) {
    var ph = phone();
    var bottom = '<section class="mq-bt">' + memo(P, ph) + (ph ? "" : '<i class="sep" aria-hidden="true"></i>') + '<div class="mq-ac">' + acts(P) + "</div></section>";
    var aside = ph ? "" : '<aside class="mq-sd" aria-label="這場的面具與能力">' + title("這場的面具與能力") + list(P) + "</aside>";
    return '<div class="mqx mq-app ' + (ph ? "ph" : "dk") + (myTurn(P) ? " my" : "") + (mode ? " m-" + mode : "") + '">' + header(P, ph) + table(P, ph) + bottom + aside + "</div>";
  }

  // ── 浮層：選單、面具能力、宣告 ──
  function sheetHtml(P) {
    var s = S(), host = s.hostId === s.me, b = "", foot = "", R = (window.MK_RULES || {}).masq || {}, claim = sheet === "claim";
    if (!sheet) return "";
    var t = { masks: "這場的面具與能力", menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", abort: "要結束這一局嗎？", leave: "要離開房間嗎？", claim: "你要宣告自己是誰？" }[sheet];
    var li = function (x) { return "<li>" + esc(x) + "</li>"; }, go = function (v, x) { return '<button type="button" class="mq-b2" data-a="x.sheet" data-v="' + v + '">' + x + "</button>"; };
    if (sheet === "masks") b = list(P);
    else if (claim) {
      b = '<p class="mq-sub">說錯了，被拆穿要付 1 金幣給法院</p><div class="mq-pk" role="radiogroup" aria-label="要宣告的面具">' + P.uniq.map(function (k) { var on = ann === k; return '<button type="button" class="mq-op' + (on ? " on" : "") + '" role="radio" aria-checked="' + on + '" data-a="x.ann" data-v="' + k + '"><span class="hf">' + head(k) + "</span><span><b>" + esc(P.masks[k].n) + "</b><small>" + esc(P.masks[k].d) + "</small></span>" + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>"; }).join("") + "</div>";
      var p = plan(P), lk = sent && sent === key;
      foot = '<div class="mq-df">' + (myTurn(P) ? clock() : "") + '<button type="button" class="mq-b" id="mqb-ann" data-a="x.announce"' + (p.go && !lk ? "" : " disabled") + "><span>" + (lk ? "送出中…" : p.a) + "</span></button></div>";
    } else if (sheet === "menu") b = '<p class="mq-rm">房號 <b>' + esc(s.code) + '</b></p><div class="mq-mu">' + go("rules", "遊戲規則") + go("vol", "音量 " + U.volPct() + "%") + go("log", "對局紀錄") + (host && s.status === "playing" ? go("abort", "結束這一局") : "") + go("leave", "離開房間") + "</div>";
    else if (sheet === "rules") b = '<div class="mq-ru"><h4>怎麼玩</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>怎麼贏</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>這場的面具</h4>" + list(P) + "</div>";
    else if (sheet === "vol") b = '<div class="mq-vl">' + U.vol() + "</div>";
    else if (sheet === "log") b = '<ol class="mq-lo">' + s.log.slice().reverse().map(function (l) { return li(l.text); }).join("") + "</ol>";
    else if (sheet === "abort") b = '<p>大家會一起回到等待室，這一局不算結果。</p><div class="mq-mu">' + go("", "繼續玩") + '<button type="button" class="mq-b" data-a="abortYes"><span>結束這一局</span></button></div>';
    else if (sheet === "leave") b = "<p>" + (s.status === "ended" ? "這一局已經結束。" : "這局還沒結束。離開後用這台裝置輸入房號 " + esc(s.code) + "，可以回到這一局。") + '</p><div class="mq-mu">' + go("", "留下") + '<button type="button" class="mq-b" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"><span>離開房間</span></button></div>';
    return '<div class="mqx mq-ly"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="mq-dg' + (claim ? " cl" : "") + '" role="dialog" aria-modal="true" aria-labelledby="mqdt"><div class="dh"><h3 id="mqdt" tabindex="-1">' + t + '</h3><button type="button" id="mqdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db">' + b + "</div>" + foot + "</div></div>";
  }

  // ── 狀態變化、送出 ──
  function reset() { mode = ""; pick = ""; ann = ""; key = ""; sent = ""; sheet = ""; }
  function watch(P) {
    var s = S(), g = s.gid || "", nk = [g, s.status, P.step, P.turn, P.last ? P.last.seq : 0].join("|");
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (nk !== key) { key = nk; mode = ""; pick = ""; ann = ""; sent = ""; if (sheet === "claim") sheet = ""; }
    if (!myTurn(P)) { mode = ""; if (sheet === "claim") sheet = ""; }
    if (pick && !canPick(P, pick)) pick = "";
  }
  // 開局時十二張面具人物一起下載（照雜湊後的檔名排序），不會從下載順序或檔名看出誰拿到什麼
  function load() {
    if (loaded || !window.MQ_ART) return; loaded = true;
    Object.keys(MQ_ART).reduce(function (l, k) { return l.concat([MQ_ART[k].f, MQ_ART[k].h]); }, []).sort().forEach(function (n) { new Image().src = A(n); });
    ["back", "coin", "court", "court0", "candle", "i-alert"].forEach(function (n) { new Image().src = A(n); });
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function send(a, d) {
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; sheet = sheet === "claim" ? "" : sheet;
    U.send(a, d || {}); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("還沒送到，請再按一次"); U.render(); } }, 7000);
  }

  V.masq = {
    cls: "mqx-on",
    // 先接手「輪到某人行動」的畫面；其他階段還在做，交回 app.js 的 masqView
    full: function (P) { return !!P && P.kind === "masq" && P.step === "turn" && window.MK_UI && MK_UI.S().status === "playing"; },
    // 開場就先載好這款的字體（和情書共用同一份）
    assets: function () { return ((window.MK_ASSETS || {}).letter || []).filter(function (u) { return /\/fonts\//.test(u); }); },
    view: function (P) {
      U = window.MK_UI; load(); watch(P);
      return playView(P) + sheetHtml(P);
    },
    reset: reset,
    click: function (a, v, b) {
      U = window.MK_UI; var P = S().party, id = b && b.getAttribute("data-id");
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("mqdt"); }
        if (sheet === "claim") mode = "";
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P || !myTurn(P) || (sent && sent === key)) return;
      if (a === "mode") { mode = v || ""; pick = ""; ann = ""; if (v === "claim") { if (P.mustSwap) { mode = ""; return; } sheet = "claim"; back = "mqb-claim"; U.render(); return focus("mqdt"); } U.render(); return focus(v ? "mqb-real" : "mqb-swap"); }
      if (a === "pick") { if (canPick(P, id)) pick = pick === id ? "" : id; return U.render(); }
      if (a === "ann") { if (P.uniq.indexOf(v) >= 0) ann = ann === v ? "" : v; return U.render(); }
      if (a === "swap" && mode === "swap" && pick) return send("swap", { target: pick, swap: v === "1" });
      if (a === "look" && !P.mustSwap) return send("look");
      if (a === "announce" && mode === "claim" && ann && !P.mustSwap) { mode = ""; return send("announce", { mask: ann }); }
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉浮層或取消選擇，Tab 留在浮層裡
    if (!document.querySelector(".mq-app")) return;
    var d = document.querySelector(".mqx .mq-dg");
    if (e.key === "Escape" && (sheet || mode)) { e.preventDefault(); return sheet ? V.masq.click("sheet", "") : V.masq.click("mode", ""); }
    if (e.key !== "Tab" || !d) return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".mq-app")) U.render(); }, 80); });
})();
