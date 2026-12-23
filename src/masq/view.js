// 化妝舞會：遊戲畫面（深茄紫的燭光舞廳、紫色絲綢按鈕；和情書、璀璨寶石同一套宮廷風格）。主程式 app.js 透過 MK_VIEWS.masq 呼叫
// 從開場介紹、開場記面具、輪到某人、有人宣告、翻開面具、使用能力、審判官問話，到最後排名和再玩一次，都是這裡的整頁畫面（照電腦版和手機版的定案設計）
// 規則、倒數、權限都以房主的遊戲引擎為準（src/party.js 的 Room.modes.masq），這裡只負責顯示和送出 swap、look、announce、claim、ans
// 保密：開場結束後，別人的面具、中間的面具、我自己現在的面具都不在資料裡，這裡也不推測；畫面上只有「我最後看到自己是誰」（引擎給的 memo）
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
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
    return MK_AV.cast(ids.slice().sort(), [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return "g-" + i; }), function (id) {
      var t = "mq" + (S().code || "") + id, h = 11, i; for (i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) % 10007; return h;
    }, { mq: 0 });
  }
  function gimg(g) { return g.charAt(0) === "@" ? '<img src="' + MK_AV.url(g.slice(1)) + '" alt="" draggable="false">' : img(g); }
  function avatar(P, id) { var g = guests(P.order)[id], w = (S().endGameState && S().endGameState.threats || []).indexOf(id) >= 0; return '<span class="mx-av' + (w ? " eg-glow" : "") + '" aria-hidden="true">' + (g ? gimg(g) : "") + "</span>"; }
  function backCard(cls) { return '<span class="mx-cd ' + (cls || "") + '" role="img" aria-label="蓋著的面具">' + img("back") + "</span>"; }
  function coins(P, id) {
    var c = P.coins[id] || 0, hi = c >= P.goal - 2, lo = c <= 2;
    return '<span class="mx-cn' + (hi ? " hi" : lo ? " lo" : "") + '" role="img" aria-label="' + c + " 枚金幣，目標 " + P.goal + ' 枚">' + img("coin") + "<b>" + c + '</b><small><i class="sl">／</i>' + P.goal + "</small></span>";
  }
  function warn(P, id) { var c = P.coins[id] || 0; return c >= P.goal - 2 ? '<span class="mx-tg y">快到 ' + P.goal + " 枚</span>" : c <= 2 ? '<span class="mx-tg r">只剩 ' + c + " 枚</span>" : ""; }
  function title(t) { return '<h2 class="mx-tt2"><i></i><span>' + t + "</span><i></i></h2>"; }
  // 蓋著的面具、翻開的面具（金色牌框疊在面具人物上，下面寫名稱）
  function faceCard(k, cls) { var m = MQ_MASKS_P && MQ_MASKS_P[k]; return '<span class="mx-cd fc ' + (cls || "") + '">' + (window.MQ_ART && MQ_ART[k] ? img(MQ_ART[k].f, "ch", m ? m.n : "") : "") + img("front", "fr") + (m ? "<em>" + esc(m.n) + "</em>" : "") + "</span>"; }
  var MQ_MASKS_P = null; // 這一局的面具資料（名稱、能力），每次畫面更新時從 P.masks 拿

  // ── 倒數：「輪到你 🕯 00:45」；要自己決定時另外有圓形的燭台倒數 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function mmss(s) { return (s < 600 ? "0" : "") + Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
  function clock() {
    var end = S().timerEndsAt; if (!end) return "";
    var s = secs(end);
    return '<span class="mx-ck' + (s <= 10 ? " low" : "") + '" role="timer" aria-label="剩餘 ' + s + ' 秒">' + img("candle", "cd") + '<b data-mx-clk="' + end + '">' + mmss(s) + "</b></span>";
  }
  function dial(total) {
    var end = S().timerEndsAt; if (!end) return "";
    var s = secs(end), f = Math.max(0, Math.min(1, s / total));
    return '<span class="mx-dl' + (s <= 5 ? " low" : "") + '" role="timer" aria-label="剩餘 ' + s + ' 秒">' + img("candle", "cd") + '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="20.5"/><circle class="pr" cx="24" cy="24" r="20.5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + (100 - f * 100).toFixed(1) + '" data-mx-ring="' + end + "|" + total + '"/></svg><b data-mx-sec="' + end + '">' + s + "</b><small>秒</small></span>";
  }
  function big() { var end = S().timerEndsAt; return end ? '<b class="mx-big" data-mx-sec="' + end + '">' + secs(end) + "</b>" : ""; }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".mqx [data-mx-clk]").forEach(function (el) { var s = secs(+el.getAttribute("data-mx-clk")), t = mmss(s); if (el.textContent !== t) { el.textContent = t; var c = el.closest(".mx-ck"); if (c) { c.classList.toggle("low", s <= 10); c.setAttribute("aria-label", "剩餘 " + s + " 秒"); } } });
    document.querySelectorAll(".mqx [data-mx-sec]").forEach(function (el) { var t = String(secs(+el.getAttribute("data-mx-sec"))); if (el.textContent !== t) { el.textContent = t; var d = el.closest(".mx-dl"); if (d) { d.classList.toggle("low", +t <= 5); d.setAttribute("aria-label", "剩餘 " + t + " 秒"); } } });
    document.querySelectorAll(".mqx [data-mx-ring]").forEach(function (el) { var a = el.getAttribute("data-mx-ring").split("|"), f = Math.max(0, Math.min(1, (a[0] - U.now()) / 1000 / a[1])); el.setAttribute("stroke-dashoffset", (100 - f * 100).toFixed(1)); });
  }, 250);

  // ── 誰說過自己是誰：從這一局公開的紀錄找（「小滿：「我是皇后！」」），之後被換過面具就拿掉 ──
  function byName() { var o = {}; S().players.forEach(function (p) { o[p.name] = o[p.name] ? "?" : p.id; }); return o; }
  function idOf(B, n) { return B[n] && B[n] !== "?" ? B[n] : n && /^中間第 (\d) 張$/.test(n) ? "c" + (Number(n.match(/\d/)[0]) - 1) : null; }
  function swapPair(t) { // 「A 將自己和 B 的面具拿到桌下…」「把 A 和 B 的面具交換」「查看了自己和 B 的面具，然後交換」：回傳兩個名字
    var w = /^(.+?) 將自己和(.+)的面具拿到桌下/.exec(t); if (w) return [w[1], w[2]];
    w = /並把 (.+?) 和 (.+) 的面具交換（或假裝交換）$/.exec(t); if (w) return [w[1], w[2]];
    w = /：(.+?) 查看了自己和(.+)的面具，然後交換（或假裝交換）$/.exec(t); if (w) return [w[1], w[2]];
    return null;
  }
  function said(P) { // 回傳 { 玩家 id: "說自己是國王" 或 "翻開是皇后" }
    var L = S().log || [], out = {}, i, st = 0, B = byName();
    for (i = L.length - 1; i >= 0; i--) if (/^化妝舞會開始/.test(L[i].text)) { st = i; break; }
    L.slice(st).forEach(function (l) {
      var t = l.text, m = /^(.+)：「(?:不，)?我(?:才)?是(.+?)！」$/.exec(t), w = swapPair(t), r = /^所有玩家翻開面具：(.+)$/.exec(t), c = /^(.+) 說自己是(.+?)，翻開(?:確實是|卻是(.+?)，支付給)/.exec(t);
      if (m && idOf(B, m[1])) out[idOf(B, m[1])] = "說自己是" + m[2];
      if (r) r[1].split("、").forEach(function (x) { var k = /^(.+) 是(.+)$/.exec(x); if (k && idOf(B, k[1])) out[idOf(B, k[1])] = "翻開是" + k[2]; });
      if (c && idOf(B, c[1])) out[idOf(B, c[1])] = "翻開是" + (c[3] || c[2]);
      if (w) w.forEach(function (n) { var id = idOf(B, n); if (id) delete out[id]; });
    });
    return out;
  }

  // ── 現在這一步：誰在台上、可以點誰、哪些面具翻開 ──
  function phase(P) { return S().status === "ended" || P.step === "over" ? "end" : P.step; }
  function mine(P) { return S().status === "playing" && P.myAsk && P.ask && P.ask.pid === S().me ? P.myAsk : null; }
  function onStage(P) { var ph = phase(P); return ph === "claim" || ph === "reveal" ? P.claim && P.claim.by : ph === "ask" && P.ask ? P.ask.pid : null; }
  function picking(P) { // 可以點的人（或中間的面具），以及要選幾個
    var me = S().me, M = mine(P);
    if (myTurn(P) && mode === "swap") return { ids: P.order.filter(function (id) { return id !== me; }).concat(P.center), n: 1 };
    if (M && (M.kind === "bishop" || M.kind === "witch" || M.kind === "fool" || (M.kind === "spy" || M.kind === "inquisitor") && !M.target)) return { ids: M.choices.slice(), n: M.kind === "fool" ? 2 : 1 };
    return { ids: [], n: 0 };
  }
  function canPick(P, id) { return picking(P).ids.indexOf(id) >= 0; }
  function picked(id) { return picks.indexOf(id) >= 0; }
  function faces(P) { // 哪些位置要翻開：開場全部、翻開面具時宣告的人、間諜自己偷看到的兩張（只有間諜看得到）
    var f = {}, M = mine(P);
    if (P.step === "opening" && P.open) Object.keys(P.open).forEach(function (k) { f[k] = P.open[k]; });
    if (P.reveal && P.reveal.cards) Object.keys(P.reveal.cards).forEach(function (k) { f[k] = P.reveal.cards[k]; });
    if (M && M.kind === "spy" && M.seen && M.target) { f[S().me] = M.seen.mine; f[M.target] = M.seen.theirs; }
    return f;
  }

  // ── 玩家 ──
  function seat(P, id, pos, ctx) {
    var me = id === S().me, ph = phase(P), tn = ph === "turn" && P.turn === id, can = canPick(P, id), on = can && picked(id), o = off(id), my = me && myTurn(P);
    var C = P.claim, R = ph === "reveal" && P.reveal, fk = ctx.face[id], tag = "", res = "";
    if (on) tag = '<span class="mx-tg gd">' + ic("ok") + "已選</span>";
    else if (my) tag = '<span class="mx-tg gd">輪到你</span>';
    else if (tn) tag = '<span class="mx-tg gd">' + (o ? o + "，等時間到" : "正在行動") + "</span>";
    else if (ph === "claim" && C) {
      var nmM = esc(P.masks[C.mask].n);
      tag = C.claimers.indexOf(id) >= 0 ? '<span class="mx-tg pu">不，我才是' + nmM + "！</span>" : C.current === id ? '<span class="mx-tg gd">' + (me ? "輪到你決定" : "正在決定") + "</span>" : C.by === id ? "" : decided(P, id) ? '<span class="mx-tg o">' + ic("ok") + "不質疑</span>" : '<span class="mx-tg gd dim">等待決定</span>';
    } else if (R && R.cards[id]) {
      var tr = R.truth.indexOf(id) >= 0;
      res = '<span class="mx-rs ' + (tr ? "t" : "l") + '">' + (tr ? "說真話，使用" + esc(P.masks[R.mask].n) + "的能力" : R.confess ? "說錯，支付 4 枚金幣" : "說謊，支付 1 枚金幣") + "</span>";
    } else if (o) tag = '<span class="mx-tg o">' + o + "</span>";
    else if (ctx.said[id]) tag = '<span class="mx-tg gd">' + esc(ctx.said[id]) + "</span>";
    else tag = warn(P, id);
    var rv = R && R.cards[id] ? (R.truth.indexOf(id) >= 0 ? " tru" : " lie") : "";
    var col = +pos[0] < 150 ? " lx" : +pos[0] > 240 && +pos[0] < 400 ? " rx" : "";
    var cls = "mx-seat" + col + (me ? " me" : "") + (tn || my || (ph === "claim" && C && C.current === id) ? " on" : "") + (can ? " can" : "") + (on ? " sel" : "") + (tag ? " tg" : "") + rv + (fk ? " fu" : "") + (ctx.extra || ""), st = ' style="--x:' + pos[0] + ";--y:" + pos[1] + '"';
    var card = fk ? faceCard(fk) + (rv ? '<span class="sl2">' + img(rv === " tru" ? "seal-ok" : "seal-no", "", rv === " tru" ? "說真話" : "說謊") + "</span>" : "") : backCard();
    var body = (cls.indexOf(" on") >= 0 ? '<span class="cr" aria-hidden="true"></span>' : "") + tag + avatar(P, id) + '<span class="cw">' + card + "</span>" + '<b class="nm">' + (me ? "我" : esc(ply(id).name || "？")) + "</b>" + coins(P, id) + res;
    var lab = (me ? "我" : esc(ply(id).name || "？")) + "，" + (P.coins[id] || 0) + " 枚金幣" + (fk ? "，面具是" + esc(P.masks[fk].n) : "");
    return can ? '<button type="button" class="' + cls + '" id="mxs-' + P.order.indexOf(id) + '" data-slot="' + esc(id) + '" data-a="x.pick" data-id="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + lab + '"' + st + ">" + body + "</button>" : '<div class="' + cls + '" data-slot="' + esc(id) + '"' + st + ">" + body + "</div>";
  }
  function decided(P, id) { var C = P.claim, q = P.order.indexOf(C.by), n = P.order.length, cur = C.current ? (P.order.indexOf(C.current) - q + n) % n : n, mine = (P.order.indexOf(id) - q + n) % n; return mine > 0 && mine < cur; }
  function others(P, skip) { // 從我左手邊（下一位行動的人）開始，順時針排；台上的人不在桌邊
    var o = P.order, i = o.indexOf(S().me), l = i < 0 ? o.slice() : o.slice(i + 1).concat(o.slice(0, i));
    return l.filter(function (id) { return id !== skip; });
  }
  function center(P, pos, ph, ctx) {
    var one = ph || ctx.count || ctx.side; // 手機、開場、有人在台上：中間的面具共用一行說明，法院只寫一行
    var c = P.court, n = P.center.length, mids = P.center.map(function (id, i) {
      var can = canPick(P, id), on = can && picked(id), lab = one ? "" : "<small>第 " + (i + 1) + " 張</small>", fk = ctx.face[id], card = fk ? faceCard(fk) : backCard();
      return can ? '<button type="button" class="mx-mc' + (on ? " sel" : "") + '" id="mxc-' + i + '" data-slot="' + id + '" data-a="x.pick" data-id="' + id + '" aria-pressed="' + on + '" aria-label="中間第 ' + (i + 1) + ' 張面具">' + card + lab + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>" : '<span class="mx-mc" data-slot="' + id + '">' + card + lab + "</span>";
    }).join("");
    var mid = n ? '<div class="mx-mid n' + n + '"' + (ph ? "" : ' style="--x:' + pos.mid[0] + ";--y:" + pos.mid[1] + '"') + '><span class="mm">' + mids + "</span>" + (one ? "<small>中間面具</small>" : "") + "</div>" : "";
    if (ctx.count) { // 開場：中間放大的倒數
      var cd = '<div class="mx-court cd"><p>記住面具！</p>' + big() + "<p>秒後蓋起來</p></div>";
      return ph ? '<div class="mx-ct' + (ctx.hz ? " hz" : "") + '" style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '">' + cd + mid + "</div>" : '<div class="mx-court cd" style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '"><p>記住面具！</p>' + big() + "<p>秒後蓋起來</p></div>" + mid;
    }
    var court = '<div class="mx-court" data-slot="court"' + (ph ? "" : ' style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '"') + ">" + (one ? "" : "<p>法院的金幣</p>") + img(c ? "court" : "court0", "ch") + "<p" + (one ? "" : ' class="n"') + ">" + (one ? "法院金幣：<b>" + c + "</b>" : "<b>" + c + "</b> 枚金幣") + "</p></div>";
    return ph ? '<div class="mx-ct' + (ctx.hz ? " hz" : "") + '" style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '">' + court + mid + "</div>" : court + mid;
  }
  // 座位的位置（設計圖的座標：手機在 390×360 的桌面、電腦在 944×510 的桌面，單位都是設計像素）
  // 我在最下面正中間；其他人從我左手邊開始順時針；右下角空著的位置放「剛剛發生的事」
  var PH = { LB: [70, 232], LM: [70, 138], LT: [98, 44], T: [195, 44], RT: [292, 44], RM: [320, 138], RB: [320, 232] };
  var PHC = { LB: [70, 268], LM: [70, 198], LT: [70, 128], L0: [70, 58], R0: [320, 58], RT: [320, 128], RM: [320, 198] }; // 7、8 人：精簡的框
  var DK = { LB: [151, 336], LM: [151, 240], LT: [151, 144], T: [472, 83], RT: [793, 144], RM: [793, 240], RB: [793, 336] };
  var DKC = { LB: [151, 378], LM: [151, 262], LT: [151, 146], T: [472, 70], RT: [793, 146], RM: [793, 262], RB: [793, 378] };
  function ring(k, ph) { // 輪到某人、開場：大家圍成一圈
    var S6 = (ph ? { 2: ["LT", "RT"], 3: ["LM", "T", "RM"], 4: ["LB", "LT", "RT", "RB"], 5: ["LB", "LM", "LT", "RT", "RM"], 6: ["LB", "LM", "LT", "RT", "RM", "RB"], 7: ["LB", "LM", "LT", "L0", "R0", "RT", "RM"] }
      : { 2: ["LM", "RM"], 3: ["LM", "T", "RM"], 4: ["LB", "LT", "RT", "RB"], 5: ["LB", "LT", "T", "RT", "RB"], 6: ["LB", "LM", "LT", "RT", "RM", "RB"], 7: ["LB", "LM", "LT", "T", "RT", "RM", "RB"] })[k] || [];
    var cmp = k >= 6, M = ph ? (k >= 7 ? PHC : PH) : cmp ? DKC : DK, o = { seats: S6.map(function (s) { return M[s]; }), cmp: cmp };
    if (ph) { o.me = [195, 314]; o.court = [195, { 2: 150, 3: 162, 4: 170, 5: 130 }[k] || 116]; o.ev = k === 4 ? [325, 138] : k >= 6 ? [195, 224] : [325, k === 2 ? 250 : 240]; o.evc = k >= 6; o.hz = k === 2; }
    else { o.me = [472, 430]; o.ev = [787, cmp ? 478 : 462]; o.court = [k === 2 ? 340 : k <= 4 ? 345 : 472, k <= 4 ? 250 : 240]; o.mid = [k === 2 ? 550 : 595, k <= 4 ? 250 : 240]; }
    return o;
  }
  function side(m, ph) { // 有人在台上（宣告、翻開、用能力）：台上那位在最上面，其他人分左右兩邊
    var L = Math.ceil(m / 2), R = m - L, cmp = m >= 5, o = { seats: [], cmp: cmp, stage: [ph ? 195 : 472, ph ? (m >= 7 ? 48 : 58) : 95], sm: ph && m >= 5 };
    // 左右兩排可以一路排到最下面（我在下方正中間，不會撞到）
    var ys = ph ? (m >= 7 ? [332, 262, 192, 122] : cmp ? [316, 224, 132] : L === 1 ? [200] : [264, 162]) : (m >= 7 ? [425, 318, 211, 104] : cmp ? [410, 280, 150] : L === 1 ? [240] : [336, 144]);
    var lx = ph ? 70 : 151, rx = ph ? 320 : 793;
    for (var i = 0; i < L; i++) o.seats.push([lx, ys[i]]);
    var ry = ys.slice(0, L).reverse(); if (R === 1 && L === 2 && !cmp) ry = [ph ? 200 : 240]; if (R < L && cmp) ry = ys.slice(0, R).reverse();
    for (i = 0; i < R; i++) o.seats.push([rx, ry[i]]);
    if (ph) { o.me = [195, 314]; o.court = [195, 185]; }
    else { o.me = [472, 430]; o.court = [330, 272]; o.mid = [566, 272]; }
    return o;
  }
  function table(P, ph, ctx) {
    var top = onStage(P), o = others(P, top), k = o.length, L = top ? side(k, ph) : ring(k, ph), h = "";
    if (top && !ph && !P.center.length) L.court = [472, 272];
    if (top && ph && P.center.length) L.court = [195, 196];
    o.forEach(function (id, i) { h += seat(P, id, (L.seats[i] || [195, 44]).map(String), ctx); });
    ctx.side = !!top; ctx.hz = !!L.hz; h += center(P, { court: L.court.map(String), mid: L.mid ? L.mid.map(String) : null }, ph, ctx);
    if (top) h += stage(P, L.stage, ctx);
    if (P.order.indexOf(S().me) >= 0 && top !== S().me) h += seat(P, S().me, L.me.map(String), ctx); // 我在台上時，下面不再放一次
    if (!top && P.last && phase(P) !== "opening") h += '<section class="mx-ev" style="--x:' + L.ev[0] + ";--y:" + L.ev[1] + '" aria-live="polite"><small>剛剛發生的事：</small><p>' + say(short(P.last.text)) + "</p></section>";
    return '<main class="mx-tb n' + k + (L.cmp ? " cmp" : "") + (L.evc ? " evc" : "") + (top ? " stg" : "") + (L.sm ? " sm" : "") + '" aria-label="舞會的桌子"><div class="bx">' + h + "</div></main>";
  }
  // 台上：宣告的人說了什麼、翻開的結果、誰在用能力
  function stage(P, pos, ctx) {
    var ph = phase(P), C = P.claim, id = onStage(P), me = id === S().me, who = me ? "我" : nick(id) + " ", st = ' style="--x:' + pos[0] + ";--y:" + pos[1] + '"', A = P.ask, inner = "";
    if (ph === "claim" && C) inner = '<span class="mx-tg gd">' + who + "宣告</span>" + avatar(P, id) + '<div class="tx"><h2>我是' + esc(P.masks[C.mask].n) + "</h2><p>" + head(C.mask).replace('class="hd"', 'class="hd mi"') + esc(P.masks[C.mask].n) + "能力：" + esc(P.masks[C.mask].d) + "</p></div>";
    else if (ph === "reveal" && C) {
      var fk = ctx.face[id], tr = P.reveal && P.reveal.truth.indexOf(id) >= 0;
      inner = '<span class="mx-tg ' + (tr ? "gd" : "r") + '">' + who + "（" + (fk ? esc(P.masks[fk].n) : "？") + "）</span>" + avatar(P, id) + '<span class="cw">' + (fk ? faceCard(fk) + '<span class="sl2">' + img(tr ? "seal-ok" : "seal-no") + "</span>" : backCard()) + '</span><div class="tx"><h2>' + (tr ? "說真話" : "說謊") + "</h2>" + coins(P, id) + '</div><span class="mx-rs ' + (tr ? "t" : "l") + '">' + (tr ? "真話：" + esc(P.masks[C.mask].d) : "說謊，支付 1 枚金幣至法院") + "</span>";
      return '<section class="mx-stg rv' + (tr ? " tru" : " lie") + '" data-slot="' + esc(id) + '"' + st + ">" + inner + "</section>";
    } else if (ph === "ask" && A) {
      var M = P.masks[A.mask], conf = A.kind === "confess";
      inner = '<span class="mx-tg gd">' + (conf ? who + "要說出自己的面具" : who + "使用" + esc(M.n) + "的能力") + "</span>" + avatar(P, id) + '<span class="cw">' + (ctx.face[id] ? faceCard(ctx.face[id]) : backCard()) + '</span><div class="tx"><div class="r1"><h2>' + (conf ? "審判官問話" : esc(M.n)) + "</h2>" + coins(P, id) + "</div><p>" + (conf ? "說錯時須支付 4 枚金幣給審判官" : esc(M.d)) + "</p></div>";
    }
    return '<section class="mx-stg' + (ph === "claim" ? " cl" : "") + '" data-slot="' + esc(id) + '"' + st + ">" + inner + "</section>";
  }

  // ── 剛剛發生的事、我的記憶 ──
  // 交換的句子比較長，畫面上改短一點（意思不變）：「A 將自己和 B 的面具拿到桌下，交換（或假裝交換）」→「A 和 B 交換（或假裝交換）了面具」
  function short(t) { return String(t || "").replace(/^(.+?) 將自己和(.+)的面具拿到桌下，交換（或假裝交換）$/, "$1 和 $2 交換（或假裝交換）了面具"); }
  function memo(P, ph) {
    var M = P.memo; if (!M || !P.masks[M.mask]) return "";
    var n = esc(P.masks[M.mask].n), warnT = M.fresh ? "" : '<em>' + img("i-alert") + "可能已被交換</em>", th = '<span class="hf">' + head(M.mask) + "</span>";
    if (ph) return '<section class="mx-mm' + (M.fresh ? "" : " old") + '" aria-label="我的記憶"><p>' + (M.fresh ? "<small>我的記憶：</small>" : "") + "<span>我最後看到自己是<b>" + n + "</b></span></p>" + th + warnT + "</section>";
    return '<section class="mx-mm' + (M.fresh ? "" : " old") + '" aria-label="我的記憶"><h3>我的記憶</h3><p><span>我最後看到自己是：<b>' + n + "</b></span>" + th + "</p>" + warnT + "</section>";
  }

  // ── 操作 ──
  function two(x, y) { return '<i class="nw">' + x + '</i><i class="nw">' + y + "</i>"; } // 按鈕放不下一行時，從括號前面換行
  function btn(id, a, v, label, on, extra) { return '<button type="button" class="mx-b' + (extra || "") + '" id="' + id + '" data-a="' + a + '"' + (v !== null ? ' data-v="' + v + '"' : "") + (on ? "" : " disabled") + "><span>" + label + "</span></button>"; }
  function waitBtn(t) { return '<div class="mx-acts wt"><button type="button" class="mx-b off" disabled><span>' + t + "</span></button></div>"; }
  function acts(P) {
    var lk = sent && sent === key, ph = phase(P), me = S().me, M = mine(P), C = P.claim, pk = picks.map(function (id) { return slot(P, id); });
    if (P.order.indexOf(me) < 0) return '<div class="mx-acts"><p class="mx-wt">你正在觀戰，無法進行操作。</p></div>';
    if (lk) return waitBtn("送出中…");
    if (ph === "opening") return '<p class="mx-lk">時間到時面具會蓋起來，之後只能依靠記憶</p>';
    if (ph === "settling") return waitBtn("結算中…");
    if (ph === "turn") {
      if (!myTurn(P)) return waitBtn("等待" + nick(P.turn) + "行動");
      if (mode === "swap") {
        var d = picks.length === 1, hint = d ? "" : '<small class="why">先點選一位玩家' + (P.center.length ? "或中間的面具" : "") + "</small>";
        return '<div class="mx-acts three sw"><button type="button" class="mx-b" id="mxb-real" data-a="x.swap" data-v="1"' + (d ? "" : " disabled") + "><span>" + (d ? two("和" + pk[0] + "交換面具", "（真的交換）") : "真的交換") + "</span>" + hint + '</button><button type="button" class="mx-b" id="mxb-fake" data-a="x.swap" data-v="0"' + (d ? "" : " disabled") + "><span>" + (d ? two("和" + pk[0] + "交換面具", "（假裝交換）") : "假裝交換") + "</span>" + hint + '</button><button type="button" class="mx-b2 bk" id="mxb-back" data-a="x.mode" data-v="">' + ic("prev") + "<span>返回</span></button></div>" +
          (d && !phone() ? '<p class="mx-lk">真的交換和假裝交換，在其他玩家眼中完全相同</p>' : "");
      }
      var must = P.mustSwap, why = '<small class="why">' + esc(P.swapWhy || "前 4 個回合只能交換") + "</small>"; // 前 4 回合，或面具剛翻開給大家看過
      return '<div class="mx-acts three"><button type="button" class="mx-b" id="mxb-swap" data-a="x.mode" data-v="swap">' + img("i-swap", "bi") + '<span>交換面具</span></button><button type="button" class="mx-b" id="mxb-look" data-a="x.look"' + (must ? " disabled" : "") + ">" + (must ? '<i class="bl">' + ic("lock") + "</i>" : img("i-peek", "bi")) + "<span>查看自己</span>" + (must ? why : "") + '</button><button type="button" class="mx-b" id="mxb-claim" data-a="x.mode" data-v="claim"' + (must ? " disabled" : "") + ">" + (must ? '<i class="bl">' + ic("lock") + "</i>" : img("i-claim", "bi")) + "<span>宣告身分</span>" + (must ? why : "") + "</button></div>";
    }
    if (ph === "claim" && C) {
      var n = esc(P.masks[C.mask].n);
      if (C.current === me) return (phone() ? '<p class="mx-q">輪到你決定：是否質疑？</p>' : "") + '<div class="mx-acts dc"><div class="bs"><button type="button" class="mx-b" id="mxb-yes" data-a="x.claim" data-v="1">' + img("i-claim", "bi") + "<span>不，我才是" + n + '！</span></button><button type="button" class="mx-b2" id="mxb-no" data-a="x.claim" data-v="0">' + ic("ok") + "<span>跳過</span></button></div>" + dial(12) + "</div>";
      return waitBtn(C.by === me ? "等待其他玩家決定是否質疑" : "等待" + nick(C.current) + "決定");
    }
    if (ph === "reveal") return '<p class="mx-q rs">' + revealLine(P) + "</p>" + waitBtn("即將繼續…");
    if (ph === "ask") {
      if (!M) return waitBtn(P.ask && P.ask.kind === "confess" ? "等待" + nick(P.ask.pid) + "說出自己的面具" : "等待" + nick(P.ask.pid) + "選擇");
      var hint2 = function (t) { return '<small class="why">' + t + "</small>"; }, one = picks.length === 1, k = M.kind;
      if (k === "bishop") return '<div class="mx-acts one">' + btn("mxb-ok", "x.ans", "", one ? "從" + pk[0] + "處搶奪 2 枚金幣" : "先點選一位金幣最多的玩家", one) + "</div>";
      if (k === "witch") return '<div class="mx-acts two">' + btn("mxb-ok", "x.ans", "", one ? two("和" + pk[0] + "交換全部金幣", "（你 " + P.coins[me] + " 枚，" + pk[0] + " " + P.coins[picks[0]] + " 枚）") : "先點選一位玩家", one) + '<button type="button" class="mx-b2" id="mxb-no" data-a="x.ans" data-v="none"><span>跳過</span></button></div>';
      if (k === "inquisitor") return '<div class="mx-acts one">' + btn("mxb-ok", "x.ans", "", one ? two("要" + pk[0] + "說出自己的面具", "（說錯時支付你 4 枚金幣）") : "先點選一位玩家", one) + "</div>";
      if (k === "spy" && !M.target) return '<div class="mx-acts one">' + btn("mxb-ok", "x.ans", "", one ? two("查看" + pk[0] + "的面具", "（也會看到自己的）") : "先點選一位玩家或中間的面具", one) + "</div>";
      if (k === "spy") { var t = slot(P, M.target); return '<p class="mx-q">你看到：自己是<b>' + esc(P.masks[M.seen.mine].n) + "</b>，" + t + "是<b>" + esc(P.masks[M.seen.theirs].n) + '</b></p><div class="mx-acts two">' + btn("mxb-real", "x.ans", "1", two("和" + t + "交換面具", "（真的交換）"), 1) + btn("mxb-fake", "x.ans", "0", two("和" + t + "交換面具", "（假裝交換）"), 1) + "</div>"; }
      if (k === "fool") { var ok2 = picks.length === 2, w = ok2 ? pk[0] + "和" + pk[1] : ""; return (ok2 ? "" : '<p class="mx-q">先點選兩位玩家（你已取得 1 枚金幣）</p>') + '<div class="mx-acts two">' + btn("mxb-real", "x.ans", "1", ok2 ? two("交換" + w + "的面具", "（真的交換）") : "真的交換", ok2) + btn("mxb-fake", "x.ans", "0", ok2 ? two("交換" + w + "的面具", "（假裝交換）") : "假裝交換", ok2) + "</div>"; }
      if (k === "confess") return '<p class="mx-q">審判官要求你說出自己的面具，說錯時須支付 4 枚金幣</p><div class="mx-acts one"><button type="button" class="mx-b" id="mxb-conf" data-a="x.sheet" data-v="confess">' + img("i-claim", "bi") + "<span>" + (conf ? "我要說：我是" + esc(P.masks[conf].n) : "選擇我的面具") + "</span></button></div>";
    }
    return "";
  }
  function revealLine(P) { // 「小陳真的是國王！阿福是皇后（說謊）」
    var R = P.reveal, C = P.claim; if (!R) return "";
    var t = R.truth.map(function (id) { return nm(id) + "真的是" + esc(P.masks[R.mask].n) + "！"; }).join(""), l = R.liars.map(function (id) { return nm(id) + "是" + esc(P.masks[R.cards[id]].n) + "（說謊）"; }).join("、");
    return t + (t && l ? "" : "") + l + (R.truth.length ? "" : "沒有人是" + esc(P.masks[R.mask].n) + "！");
  }
  function nowText(P) {
    var ph = phase(P), C = P.claim, me = S().me, A = P.ask;
    if (ph === "opening") return "記住面具！";
    if (ph === "settling") return "結算中";
    if (ph === "claim" && C) return C.current === me ? "輪到你決定" : C.by === me ? "等待其他玩家決定" : nick(C.by) + "宣告" + esc(P.masks[C.mask].n);
    if (ph === "reveal" && C) return "揭曉面具：誰是" + esc(P.masks[C.mask].n) + "？";
    if (ph === "ask" && A) return A.pid === me ? (A.kind === "confess" ? "說出你的面具" : "輪到你使用能力") : A.kind === "confess" ? "等待" + nick(A.pid) + "回答" : nick(A.pid) + "使用能力";
    if (!myTurn(P)) return "輪到" + nick(P.turn);
    if (mode === "swap") return picks.length ? "和" + slot(P, picks[0]) + "交換" : "選擇交換對象";
    return "輪到你";
  }
  function list(P) { // 這場的面具與能力：名稱和能力都從資料讀
    return '<ul class="mx-ls' + (P.uniq.length > 6 ? " many" : "") + '">' + P.uniq.map(function (k) { var n = P.setKeys.filter(function (x) { return x === k; }).length; return '<li><span class="hf">' + head(k) + "</span><div><b>" + esc(P.masks[k].n) + (n > 1 ? "<small>×" + n + "</small>" : "") + "</b><p>" + esc(P.masks[k].d) + "</p></div></li>"; }).join("") + "</ul>";
  }

  // ── 整頁 ──
  function header(P, ph) {
    var now = '<p class="mx-now' + (isMine(P) ? " my" : "") + '"><span>' + nowText(P) + "</span>" + (phase(P) === "reveal" || phase(P) === "settling" ? "" : clock()) + "</p>";
    return '<header class="mx-hd"><h1 class="mx-tt"><span class="cr" aria-hidden="true"></span><span>化妝舞會</span></h1><span class="mx-rd">' + esc(P.step === "opening" ? "開場" : P.progress || "") + "</span>" + (ph ? "" : now) +
      '<button type="button" class="mx-mn" id="mxb-menu" data-a="x.sheet" data-v="menu"><span>選單</span>' + img("i-menu", "bi") + "</button></header>" +
      (ph ? '<div class="mx-st">' + now + '<button type="button" class="mx-ab" id="mxb-list" data-a="x.sheet" data-v="masks"><span>面具能力</span>' + img("back", "bc") + "</button></div>" : "");
  }
  function isMine(P) { var C = P.claim; return myTurn(P) || !!mine(P) || (phase(P) === "claim" && C && C.current === S().me); }
  function playView(P) {
    var ph = phone(), ctx = { face: faces(P), said: said(P), count: P.step === "opening" };
    var bottom = '<section class="mx-bt">' + memo(P, ph) + (ph ? "" : '<i class="sep" aria-hidden="true"></i>') + '<div class="mx-ac">' + acts(P) + "</div></section>";
    var aside = ph ? "" : '<aside class="mx-sd" aria-label="本局的面具與能力">' + title("本局的面具與能力") + list(P) + "</aside>";
    return '<div class="mqx mx-app ' + (ph ? "ph" : "dk") + " p-" + phase(P) + (isMine(P) ? " my" : "") + (mode ? " m-" + mode : "") + '">' + header(P, ph) + table(P, ph, ctx) + bottom + aside + "</div>";
  }
  // 最後排名：金幣由多到少；房主可以再玩一次
  function endView(P) {
    var s = S(), host = s.hostId === s.me, ids = P.order.slice().sort(function (a, b) { return P.coins[b] - P.coins[a]; }), top = P.coins[ids[0]], win = ids.filter(function (id) { return P.coins[id] === top; });
    var h = win.length > 1 ? win.map(nm).join("、") + "並列最有錢！" : (win[0] === s.me ? "我" : nick(win[0])) + "贏得這場舞會！";
    var why = (s.log && s.log.length ? s.log[s.log.length - 1].text : "");
    return '<div class="mqx mx-app mx-end ' + (phone() ? "ph" : "dk") + '"><main class="mx-rk' + (ids.length >= 6 ? " big" : "") + (ids.length >= 7 ? " two" : "") + '"><h1 class="mx-tt"><span class="cr" aria-hidden="true"></span><span>最終排名</span></h1>' + img("crown", "cw2") + '<h2 class="w">' + h + "</h2>" + (why ? '<p class="why2">' + say(why) + "</p>" : "") +
      '<ol class="rks">' + ids.map(function (id) { var pl = 1 + ids.filter(function (x) { return P.coins[x] > P.coins[id]; }).length; return '<li class="' + (pl === 1 ? "fst" : "") + '" data-slot="' + esc(id) + '"><b class="plc">' + pl + "</b>" + avatar(P, id) + '<b class="nm">' + (id === s.me ? "我" : esc(ply(id).name || "？")) + "</b>" + coins(P, id) + "</li>"; }).join("") + "</ol>" +
      (host ? '<div class="bs"><button type="button" class="mx-b" id="mxf-again" data-a="again"><span>再玩一局</span></button><button type="button" class="mx-b2" id="mxf-room" data-a="restart"><span>返回房間</span></button></div>' : '<p class="mx-wt">等待房主選擇</p>') +
      '<button type="button" class="mx-b2 lg" data-a="x.sheet" data-v="log"><span>對局紀錄</span></button></main></div>';
  }
  // 開場介紹：一句話、準備好了
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ok = function (id) { return I.ready.indexOf(id) >= 0; }, rd = ok(s.me), R = (window.MK_RULES || {}).masq || {}, G = guests(s.players.map(function (p) { return p.id; }));
    var li = s.players.map(function (p) { var y = ok(p.id); return '<li class="' + (y ? "ok" : "") + '"><span class="mx-av" aria-hidden="true">' + (G[p.id] ? gimg(G[p.id]) : "") + "</span><span class=\"w\"><b>" + nm(p.id) + "</b><small>" + (y ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></span>" + (y ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</li>"; }).join("");
    return '<div class="mqx mx-app mx-in ' + (phone() ? "ph" : "dk") + '"><main class="mx-im' + (s.players.length >= 7 ? " big" : "") + '"><h1 class="mx-tt"><span class="cr" aria-hidden="true"></span><span>化妝舞會</span></h1>' + img("logo", "lg2") + '<p class="su">' + esc(R.intro || "戴上面具並互相交換，記住自己現在是誰。") + '</p><ul class="rd1 n' + s.players.length + '">' + li + "</ul>" +
      '<button type="button" class="mx-b" id="mxn-go" data-a="introReady"' + (rd ? " disabled" : "") + "><span>" + (rd ? "等待其他玩家" : "準備") + '</span></button>' + (I.wait || !s.timerEndsAt ? '<p class="cd2">畫面載入完成後開始</p>' : '<p class="cd2"><b data-mx-sec="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，全員準備後提前開始</p>") + '</main><footer class="if"><span>房號 ' + esc(s.code) + "</span>" + (host ? '<button type="button" class="mx-b2" data-a="introGo"><span>立即開始</span></button><button type="button" class="mx-b2" data-a="abortYes"><span>返回房間</span></button>' : '<button type="button" class="mx-b2" data-a="leave"><span>離開房間</span></button>') + "</footer></div>";
  }

  // ── 浮層：選單、面具能力、宣告、被審判官問話 ──
  function picker(P, kind) { // 宣告和回答審判官，都是從這場的面具裡選一個
    var cur = kind === "claim" ? ann : conf;
    return '<div class="mx-pk" role="radiogroup" aria-label="選擇一個面具">' + P.uniq.map(function (k) { var on = cur === k; return '<button type="button" class="mx-op' + (on ? " on" : "") + '" role="radio" aria-checked="' + on + '" data-a="x.' + (kind === "claim" ? "ann" : "conf") + '" data-v="' + k + '"><span class="hf">' + head(k) + "</span><span><b>" + esc(P.masks[k].n) + "</b><small>" + esc(P.masks[k].d) + "</small></span>" + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>"; }).join("") + "</div>";
  }
  function sheetHtml(P) {
    var s = S(), host = s.hostId === s.me, b = "", foot = "", R = (window.MK_RULES || {}).masq || {}, pk = sheet === "claim" || sheet === "confess";
    if (!sheet) return "";
    var t = { masks: "本局的面具與能力", menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", abort: "結束本局？", leave: "離開房間？", claim: "你要宣告自己是誰？", confess: "你的面具是什麼？" }[sheet];
    var li = function (x) { return "<li>" + esc(x) + "</li>"; }, go = function (v, x) { return '<button type="button" class="mx-b2" data-a="x.sheet" data-v="' + v + '">' + x + "</button>"; };
    if (sheet === "masks") b = list(P);
    else if (sheet === "claim") {
      var m = ann && P.masks[ann];
      b = '<p class="mx-sub">有人質疑時全部翻開；說謊的玩家須支付 1 枚金幣至法院</p>' + picker(P, "claim");
      foot = '<div class="mx-df">' + (myTurn(P) ? clock() : "") + btn("mxb-ann", "x.announce", null, m ? "我要宣告：我是" + esc(m.n) + "，" + esc(m.d) : "請先選擇一個面具", !!m) + "</div>";
    } else if (sheet === "confess") {
      var c = conf && P.masks[conf];
      b = '<p class="mx-sub">審判官要求你說出自己的面具；說錯時須支付 4 枚金幣給審判官</p>' + picker(P, "confess");
      foot = '<div class="mx-df">' + clock() + btn("mxb-say", "x.confess", null, c ? "我要說：我是" + esc(c.n) : "請先選擇一個面具", !!c) + "</div>";
    } else if (sheet === "menu") b = '<p class="mx-rm">房號 <b>' + esc(s.code) + '</b></p><div class="mx-mu">' + go("rules", "遊戲規則") + go("vol", "音量 " + U.volPct() + "%") + go("log", "對局紀錄") + (host && s.status === "playing" ? go("abort", "結束本局") : "") + go("leave", "離開房間") + "</div>";
    else if (sheet === "rules") b = '<div class="mx-ru"><h4>遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>本局的面具</h4>" + list(P) + "</div>";
    else if (sheet === "vol") b = '<div class="mx-vl">' + U.vol() + "</div>";
    else if (sheet === "log") b = '<ol class="mx-lo">' + s.log.slice().reverse().map(function (l) { return "<li>" + say(l.text) + "</li>"; }).join("") + "</ol>";
    else if (sheet === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="mx-mu">' + go("", "取消") + '<button type="button" class="mx-b" data-a="abortYes"><span>結束</span></button></div>';
    else if (sheet === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="mx-mu">' + go("", "取消") + '<button type="button" class="mx-b" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"><span>離開房間</span></button></div>';
    return '<div class="mqx mx-ly"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="mx-dg' + (pk ? " cl" : "") + '" role="dialog" aria-modal="true" aria-labelledby="mxdt"><div class="dh"><h3 id="mxdt" tabindex="-1">' + t + '</h3><button type="button" id="mxdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db">' + b + "</div>" + foot + "</div></div>";
  }

  // ── 狀態變化、送出 ──
  // 畫面狀態，只留在自己的裝置上：mode 是輪到我時正在做的選擇（swap 交換、claim 宣告）；picks 是點選的人或中間的面具；ann 要宣告的面具；conf 回答審判官的面具
  var mode = "", picks = [], ann = "", conf = "", key = "", sent = "", sentN = 0, sheet = "", back = "", gid = "", loaded = false;
  function reset() { mode = ""; picks = []; ann = ""; conf = ""; key = ""; sent = ""; sheet = ""; }
  function watch(P) {
    var s = S(), g = s.gid || "", M = P.myAsk, nk = [g, s.status, P.step, P.turn, P.last ? P.last.seq : 0, P.claim ? P.claim.current : "", P.ask ? P.ask.pid + P.ask.kind : "", M && M.target || ""].join("|");
    MQ_MASKS_P = P.masks;
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (nk !== key) { key = nk; mode = ""; picks = []; ann = ""; conf = ""; sent = ""; if (sheet === "claim" || sheet === "confess") sheet = ""; }
    if (!myTurn(P)) { mode = ""; if (sheet === "claim") sheet = ""; }
    if (sheet === "confess" && !(mine(P) && mine(P).kind === "confess")) sheet = "";
    picks = picks.filter(function (id) { return canPick(P, id); });
  }
  // 開局時十二張面具人物一起下載（照雜湊後的檔名排序），不會從下載順序或檔名看出誰拿到什麼
  function load() {
    if (loaded || !window.MQ_ART) return; loaded = true;
    Object.keys(MQ_ART).reduce(function (l, k) { return l.concat([MQ_ART[k].f, MQ_ART[k].h]); }, []).sort().forEach(function (n) { new Image().src = A(n); });
    ["back", "front", "coin", "court", "court0", "candle", "i-alert", "seal-ok", "seal-no"].forEach(function (n) { new Image().src = A(n); });
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function send(a, d) {
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; if (sheet === "claim" || sheet === "confess") sheet = "";
    U.send(a, d || {}); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("尚未送出，請再試一次"); U.render(); } }, 7000);
  }

  // ── 動畫：只用移動、縮放、旋轉、淡入淡出；系統設定減少動態效果時不做 ──
  var seenSeq = -1, seenStep = "", seenGid = "", seenCoins = null, seenCourt = 0;
  function still() { return !document.body.animate || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function box(sel) { var e = document.querySelector(".mqx.mx-app " + sel); return e ? e.getBoundingClientRect() : null; }
  function after() {
    var P = S() && S().party; if (!P || P.kind !== "masq" || !document.querySelector(".mqx.mx-app")) return;
    var g = S().gid || "", step = P.step, seq = P.last ? P.last.seq : 0, first = seenGid !== g;
    var was = seenStep, old = seenSeq, oc = seenCoins, ocourt = seenCourt; seenGid = g; seenStep = step; seenSeq = seq; seenCoins = Object.assign({}, P.coins); seenCourt = P.court;
    if (first || still() || sheet) return;
    // 金幣變了：從付錢的人（或法院、銀行）飛到拿錢的人（或法院）
    if (oc) {
      var up = [], down = [], z0 = box(".bx");
      P.order.forEach(function (id) { var d = (P.coins[id] || 0) - (oc[id] || 0); if (d > 0) up.push(id); if (d < 0) down.push(id); });
      var at = function (id) { return id === "court" ? box('[data-slot="court"] .ch') : box('[data-slot="' + id + '"] .mx-cn img'); }, n = 0;
      var bank = z0 ? { left: z0.left + z0.width / 2 - 10, top: z0.top, width: 20, height: 20 } : null;
      if (P.court > ocourt) down.forEach(function (id) { var a = at(id), b = at("court"); if (a && b) coin(a, b, 180 * n++); });
      up.forEach(function (id) { var to = at(id), from = P.court < ocourt ? at("court") : down.length ? at(down[0]) : bank; if (to && from) coin(from, to, 180 * n++); });
    }
    // 開場結束：每張牌翻過去蓋起來
    if (was === "opening" && step !== "opening") document.querySelectorAll(".mqx .bx .mx-cd").forEach(function (c, i) { c.animate([{ transform: "rotateY(90deg)", opacity: .4 }, { transform: "rotateY(0)", opacity: 1 }], { duration: 420, delay: 60 * i, easing: "ease-out", fill: "backwards" }); });
    // 翻開面具：一張一張翻開，封蠟蓋上去；說謊的人的金幣飛到法院
    if (step === "reveal" && was !== "reveal") {
      var list = [].slice.call(document.querySelectorAll(".mqx .bx .fc"));
      list.forEach(function (c, i) { c.animate([{ transform: "rotateY(90deg)", opacity: .3 }, { transform: "rotateY(0)", opacity: 1 }], { duration: 480, delay: 500 * i, easing: "ease-out", fill: "backwards" }); });
      document.querySelectorAll(".mqx .bx .sl2").forEach(function (s, i) { s.animate([{ transform: "scale(2.2)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 300, delay: 500 * i + 420, easing: "ease-out", fill: "backwards" }); });
    }
    // 交換：兩張面具一起移到桌子底下再回來；真的換和假裝換看起來一模一樣
    if (seq !== old && P.last) {
      var pair = swapPair(P.last.text), B = byName();
      if (pair) {
        var z = box(".bx") || { left: 0, top: 0, width: innerWidth, height: innerHeight }, tx = z.left + z.width / 2, ty = z.top + z.height * .62;
        pair.forEach(function (n) {
          var id = idOf(B, n), e = id && document.querySelector('.mqx .bx [data-slot="' + id + '"] .mx-cd'); if (!e) return;
          var r = e.getBoundingClientRect(), dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2);
          e.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.55)", opacity: .15, offset: .45 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.55)", opacity: .15, offset: .55 }, { transform: "none", opacity: 1 }], { duration: 1300, easing: "ease-in-out" });
        });
      }
    }
  }
  function coin(from, to, delay) {
    var e = document.createElement("img"); e.src = A("coin"); e.alt = ""; e.className = "mx-fly"; e.setAttribute("aria-hidden", "true");
    var w = 26; e.style.cssText = "position:fixed;z-index:70;pointer-events:none;width:" + w + "px;height:" + w + "px;left:" + (from.left + from.width / 2 - w / 2) + "px;top:" + (from.top + from.height / 2 - w / 2) + "px;opacity:0";
    document.body.appendChild(e);
    var dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height * .4 - (from.top + from.height / 2);
    var an = e.animate([{ transform: "none", opacity: 0 }, { transform: "translate(0,-14px) scale(1.15)", opacity: 1, offset: .2 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.7)", opacity: 1, offset: .9 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.4)", opacity: 0 }], { duration: 900, delay: delay, easing: "ease-in-out", fill: "both" });
    an.onfinish = function () { e.remove(); };
  }

  V.masq = {
    cls: "mqx-on",
    // 遊戲結束的那一刻：先停在桌面（金幣已經更新），等全站的終局動畫跑完才換到排名
    settlement: function (v) { return Object.assign({}, v, { status: "playing", turnId: null, party: Object.assign({}, v.party, { step: "settling" }) }); },
    full: function (P) { return !!P && P.kind === "masq"; },
    intro: function () { U = window.MK_UI; load(); return intro(); },
    // 開場就先載好這款的字體（和情書共用同一份）
    assets: function () { return ((window.MK_ASSETS || {}).letter || []).filter(function (u) { return /\/fonts\//.test(u); }); },
    view: function (P) {
      U = window.MK_UI; load(); watch(P);
      return (phase(P) === "end" ? endView(P) : playView(P)) + sheetHtml(P);
    },
    after: after,
    reset: reset,
    click: function (a, v, b) {
      U = window.MK_UI; var P = S().party, id = b && b.getAttribute("data-id"), M = P && mine(P);
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("mxdt"); }
        if (sheet === "claim") mode = "";
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P || (sent && sent === key)) return;
      if (a === "pick") {
        var pg = picking(P); if (pg.ids.indexOf(id) < 0) return;
        picks = picked(id) ? picks.filter(function (x) { return x !== id; }) : pg.n === 1 ? [id] : picks.concat(id).slice(-pg.n);
        return U.render();
      }
      if (a === "claim" && P.step === "claim" && P.claim && P.claim.current === S().me) return send("claim", { yes: v === "1" });
      if (M) {
        if (a === "conf") { if (P.uniq.indexOf(v) >= 0) conf = conf === v ? "" : v; return U.render(); }
        if (a === "confess" && M.kind === "confess" && conf) return send("ans", { mask: conf });
        if (a === "ans") {
          if (M.kind === "witch") return v === "none" ? send("ans", {}) : picks.length === 1 && send("ans", { target: picks[0] });
          if (M.kind === "bishop" || M.kind === "inquisitor" || M.kind === "spy" && !M.target) return picks.length === 1 && send("ans", { target: picks[0] });
          if (M.kind === "spy") return send("ans", { swap: v === "1" });
          if (M.kind === "fool") return picks.length === 2 && send("ans", { targets: picks.slice(), swap: v === "1" });
        }
        return;
      }
      if (!myTurn(P)) return;
      if (a === "mode") { mode = v || ""; picks = []; ann = ""; if (v === "claim") { if (P.mustSwap) { mode = ""; return; } sheet = "claim"; back = "mxb-claim"; U.render(); return focus("mxdt"); } U.render(); return focus(v ? "mxb-real" : "mxb-swap"); }
      if (a === "ann") { if (P.uniq.indexOf(v) >= 0) ann = ann === v ? "" : v; return U.render(); }
      if (a === "swap" && mode === "swap" && picks.length === 1) return send("swap", { target: picks[0], swap: v === "1" });
      if (a === "look" && !P.mustSwap) return send("look");
      if (a === "announce" && mode === "claim" && ann && !P.mustSwap) { mode = ""; return send("announce", { mask: ann }); }
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉浮層或取消選擇，Tab 留在浮層裡
    if (!document.querySelector(".mx-app")) return;
    var d = document.querySelector(".mqx .mx-dg");
    if (e.key === "Escape" && (sheet || mode)) { e.preventDefault(); return sheet ? V.masq.click("sheet", "") : V.masq.click("mode", ""); }
    if (e.key !== "Tab" || !d) return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".mx-app")) U.render(); }, 80); });
})();
