// 情書：遊戲畫面（酒紅底、金線、玫瑰與蠟封）。主程式 app.js 透過 MK_VIEWS.letter 呼叫
// 從開場到最後排名都是自己的整頁畫面：開場 intro、出牌中 playView（輪到我／別人的回合／出局觀看）、這輪結束 roundView、最後排名 rankView
// 規則、倒數、權限都以房主的遊戲引擎為準，這裡只負責顯示和送出動作；別人的手牌和最底下那張牌不在資料裡，也不在這裡推測
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  // 牌的代號：1～8 是普通版的牌，豪華版新增的牌是 10～20；牌上的數字一律是「代號 % 10」（和 src/party.js 的情書引擎一致）
  var ART = { 1: "guard", 2: "priest", 3: "baron", 4: "maid", 5: "prince", 6: "king", 7: "countess", 8: "princess", 10: "jester", 11: "guard2", 12: "cardinal", 13: "baroness", 14: "sycophant", 15: "count", 16: "constable", 17: "dowager", 19: "bishop", 20: "assassin" };
  // 有圖的角色（img/<名字>.webp 和小頭像 <名字>-s.webp）。不在這裡的角色，牌上只放透明圖佔住位置，不畫替代品
  var HAVE = { guard: 1, priest: 1, baron: 1, maid: 1, prince: 1, king: 1, countess: 1, princess: 1, jester: 1, assassin: 1, guard2: 1, cardinal: 1, baroness: 1, sycophant: 1, count: 1, constable: 1, dowager: 1, bishop: 1 };
  var IDS = { classic: [1, 2, 3, 4, 5, 6, 7, 8], premium: [10, 20, 1, 11, 2, 12, 3, 13, 4, 14, 5, 15, 6, 16, 7, 17, 8, 19] };
  var COUNT = { 1: 5, 2: 2, 3: 2, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1, 10: 1, 11: 3, 12: 2, 13: 2, 14: 2, 15: 2, 16: 1, 17: 1, 19: 1, 20: 1 };
  var TIP = { 1: "猜中對方的手牌時，對方出局。", 2: "查看一位玩家的手牌。", 3: "與一位玩家比較手牌，數字較小的出局。", 4: "直到你的下一回合，其他玩家不能指定你。", 5: "指定一位玩家棄置手牌並重新抽取，也可以選擇自己。", 6: "與一位玩家交換手牌。", 7: "手上有國王或王子時，必須打出。", 8: "打出或被棄置時，立即出局。",
    10: "猜測一位玩家會贏得本輪，猜中時你也取得信物。", 11: "猜中對方手牌的數字時，對方出局。", 12: "指定兩位玩家交換手牌，再查看其中一位的手牌。", 13: "查看一到兩位玩家的手牌。", 14: "指定一位玩家，下一張需要選擇對象的牌必須選擇他。", 15: "沒有效果；比較手牌時，手牌數字加 1。", 16: "沒有效果；之後出局時取得信物。", 17: "與一位玩家秘密比較手牌，數字較大的出局。", 19: "猜中對方手牌的數字時，你取得信物。", 20: "沒有效果；被衛兵指定時反擊。" };
  var TIPP = { 1: "猜中對方手牌的數字時，對方出局。", 8: "打出或被棄置時出局；比較手牌時贏過主教。" }; // 豪華版改寫的說明
  // 要選人的牌：o 選另一個人；s 選一個人（可以選自己）；o2 選一到兩個別人；s2 選剛好兩個人（可以包括自己）
  var KIND = { 1: "o", 11: "o", 2: "o", 3: "o", 6: "o", 17: "o", 19: "o", 10: "o", 13: "o2", 5: "s", 14: "s", 12: "s2" };
  function val(c) { return c % 10; }
  function pre(P) { return P.set === "premium"; }
  function ids(P) { return IDS[pre(P) ? "premium" : "classic"]; }
  function nums(P) { return pre(P) ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8]; }
  function total(P, v) { return ids(P).reduce(function (n, c) { return n + (val(c) === v ? COUNT[c] : 0); }, 0); }
  function namesOf(P, v) { return ids(P).filter(function (c) { return val(c) === v && !(c === 11 && v === 1); }).map(function (c) { return P.cards[c].n; }); } // 兩種衛兵同名，只寫一次
  function tip(P, c) { return (pre(P) && TIPP[c]) || TIP[c]; }
  // 畫面狀態，只留在自己的裝置上。pick 是第幾張手牌（兩張可能一樣，所以不記數字）
  var pick = -1, target = "", target2 = "", guess = -1, look = "", key = "", sent = "", sentN = 0, sheet = "", back = "", loaded = 0, gid = "";
  var secrets = [], letter = false, rnd = 0, stat = "", showLast = 0; // target2：第二個人（樞機主教、男爵夫人）；guess：猜的數字，-1 是還沒猜（豪華版可以猜 0）；look：樞機主教要偷看誰；secrets：這一輪我看過的秘密（下一個人出牌後資料就沒了，所以自己留著，換輪才清）；letter：信正打開著；showLast：整局結束時先停在最後一輪的結果
  var EXTRA = { garden: true }; // 開場背景的玫瑰花園（img/garden.webp，原色不壓暗；文字後面另有一層柔和的底色）

  function esc(x) { return U.esc(x); }
  function S() { return U.S(); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 名字很長時，在標題、按鈕和「剛剛發生的事」裡縮短（中文 6 個字、英文 12 個字以內照原樣），完整名字在玩家區和對局紀錄
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), W = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + W(c); }, 0) <= 12) return a.join(""); for (var i = 0; w + W(a[i]) <= 9; i++) { w += W(a[i]); o += a[i]; } return o + "…"; }
  function nick(id) { return esc(cut(ply(id).name || "？")); }
  function nm(id) { return id === S().me ? "我" : nick(id); }
  function names(ids) { return ids.map(nm).join("和"); }
  // 遊戲送來的句子：自己的名字改成「我」，太長的名字縮短，中文名字旁邊的空格拿掉
  function say(t) {
    var L = S().players.map(function (p) { return { n: p.name, t: p.id === S().me ? "我" : cut(p.name) }; }).concat([{ n: "自己", t: "自己" }]).sort(function (a, b) { return b.n.length - a.n.length; });
    L.forEach(function (x, i) { t = t.replace(new RegExp("(^|[ ，、])" + x.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?= )", "g"), function (m, a) { return a + "\u0001" + i + "\u0002"; }); });
    t = t.replace(/( ?)\u0001(\d+)\u0002( ?)/g, function (m, a, i, b) { var w = L[i].t; return (a && /^[\x21-\x7e]/.test(w) ? " " : "") + w + (b && /[\x21-\x7e]$/.test(w) ? " " : ""); });
    return esc(t);
  }
  function off(id) { var p = ply(id); return p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function A(n) { return "letter/img/" + n + ".webp?v=@@LETTER_V@@"; }
  function img(n, cls) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">'; }
  // 大圖沒載到時，保留同一個角色的小圖，在這個頁面內重畫也不會把它換回壞掉的大圖。
  var artSmall = {};
  document.addEventListener("error", function (e) {
    var im = e.target, n = im && im.tagName === "IMG" && im.getAttribute("data-lt-portrait");
    if (!n || !HAVE[n] || im.getAttribute("src") !== A(n)) return;
    artSmall[n] = true; im.src = A(n + "-s");
    // 這次已換成備援，讓共用重試機制只處理備援本身仍載入失敗的情況。
    e.stopImmediatePropagation();
  }, true);
  // 還沒有圖的角色：放一張透明的圖佔住同樣的位置和比例（不畫替代品）
  function art(c, small, cls) { var n = ART[c]; return HAVE[n] ? (small ? img(n + "-s", cls) : '<img class="' + (cls || "") + '" src="' + A(n + (artSmall[n] ? "-s" : "")) + '" data-lt-portrait="' + n + '" alt="" draggable="false">') : '<img class="na ' + (cls || "") + '" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="" draggable="false">'; }
  function phone() { return !(innerWidth >= 1000 && innerHeight >= 560); } // 和 letter.css 最後的 @media 一致

  // ── 小零件 ──
  var IC = {
    close: "M6 6l12 12M18 6L6 18", to: "M4 12h15M13 6l6 6-6 6", ok: "M4.5 12.5l5 5L19.5 7", prev: "M20 12H5M11 6l-6 6 6 6", lock: "M6.5 11h11v8.5h-11zM8.8 11V8a3.2 3.2 0 0 1 6.4 0v3", clock: "M12 4.2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.4l3 1.8",
    gear: "M10.1 5.0L10.4 2.4L13.6 2.4L13.9 5.0L15.6 5.6L17.6 4.1L19.9 6.4L18.4 8.4L19.0 10.1L21.6 10.4L21.6 13.6L19.0 13.9L18.4 15.6L19.9 17.6L17.6 19.9L15.6 18.4L13.9 19.0L13.6 21.6L10.4 21.6L10.1 19.0L8.4 18.4L6.4 19.9L4.1 17.6L5.6 15.6L5.0 13.9L2.4 13.6L2.4 10.4L5.0 10.1L5.6 8.4L4.1 6.4L6.4 4.1L8.4 5.6ZM12 8.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z",
  };
  function ic(n) { return '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  // 頭像和璀璨寶石共用（src/splendor/view.js 的 MK_FACES）；沒有圖時改顯示名字的第一個字
  function avatar(P, id) { var f = window.MK_FACES ? window.MK_FACES(P.order)[id] : ""; return '<span class="lt-av' + (f ? "" : " lt-tx") + '" aria-hidden="true">' + (f ? '<img src="' + f + '" alt="" draggable="false">' : esc(Array.from(String(ply(id).name || "？"))[0])) + "</span>"; }
  function seals(P, id) { // 信物用蠟封表示
    var n = P.tokens[id] || 0, s = "";
    for (var i = 0; i < P.goal; i++) s += i < n ? img("seal") : "<i></i>";
    return '<span class="sl" role="img" aria-label="信物 ' + n + " 個，目標 " + P.goal + ' 個">' + s + "<b>" + n + "/" + P.goal + "</b></span>";
  }
  function tok(P, id) { var n = P.tokens[id] || 0; return '<span class="tk" role="img" aria-label="信物 ' + n + " 個，目標 " + P.goal + ' 個">' + img("seal") + "<b>" + n + "/" + P.goal + "</b></span>"; } // 位置小的地方：一枚蠟封加數字
  function mini(P, c) { return '<span class="mc" title="' + val(c) + " " + P.cards[c].n + '"><b>' + val(c) + "</b>" + art(c, true) + "</span>"; }
  function played(P, id) { // 放不下時自動疊起來，數字一定看得到
    var l = P.played[id] || [];
    return '<span class="pd" style="--n:' + l.length + '" role="img" aria-label="打過的牌：' + (l.length ? l.map(function (c) { return P.cards[c].n; }).join("、") : "尚無") + '"><small>已打出</small>' + (l.length ? '<span class="ms' + (l.length > 3 ? " m" : "") + '">' + l.map(function (c) { return mini(P, c); }).join("") + "</span>" : '<small class="no">尚無</small>') + "</span>";
  }
  function title(t, cls) { return '<h2 class="tt ' + (cls || "") + '"><i></i><span>' + t + "</span><i></i></h2>"; }
  function seen(P) { // 每個數字已經看得到幾張：大家打出的牌、兩人局翻開的牌、我自己的手牌
    var n = {}; nums(P).forEach(function (v) { n[v] = 0; });
    P.order.forEach(function (id) { (P.played[id] || []).forEach(function (c) { n[val(c)]++; }); });
    (P.faceUp || []).concat(P.hand || []).forEach(function (c) { n[val(c)]++; });
    return n;
  }

  // ── 這一手還缺什麼、按下去會發生什麼 ──
  function mustCountess(P) { return P.hand.indexOf(7) >= 0 && (P.hand.indexOf(5) >= 0 || P.hand.indexOf(6) >= 0); }
  function card(P) { return pick >= 0 ? P.hand[pick] : 0; }
  function forced(P) { return pre(P) && P.syco && !P.out[P.syco] ? P.syco : ""; } // 追隨者指定的人
  function base(P) { var k = KIND[card(P)]; return !k ? [] : k.charAt(0) === "s" ? P.targets.concat([S().me]) : P.targets.slice(); }
  function can(P) { var k = KIND[card(P)], b = base(P), F = forced(P); return !k || ((!F || b.indexOf(F) >= 0) && b.length >= (k === "s2" ? 2 : 1)); } // 選得到人嗎（選不到就沒有效果）
  function pool(P) { var k = KIND[card(P)], F = forced(P); return !can(P) ? [] : F && (k === "o" || k === "s") ? [F] : base(P); } // 現在可以點誰
  function two(P) { var k = KIND[card(P)]; return k === "o2" || k === "s2"; }
  function guessing(P) { var c = card(P); return c === 1 || c === 11 || c === 19; }
  function looker(P) { var me = S().me; return target === me ? target2 : target2 === me ? target : look || target; } // 樞機主教偷看誰
  function who(id) { return id === S().me ? "自己" : nick(id); }
  function gname(P, g) { return pre(P) ? " " + g + " 號" : P.cards[g].n; }
  function plan(P) {
    var c = card(P), n = c && P.cards[c].n, k = KIND[c], T = target ? who(target) : "", T2 = target2 ? who(target2) : "";
    if (!c) return { t: "請先選擇一張手牌" };
    if (c === 4) return { go: 1, t: "打出侍女，保護自己" };
    if (c === 7) return { go: 1, t: "打出伯爵夫人" };
    if (c === 8) return { go: 1, t: "打出公主，立刻出局" };
    if (!k) return { go: 1, t: "打出" + n + "（沒有效果）" };
    if (!can(P)) return { go: 1, t: "打出" + n + "，不會有效果" };
    if (!target) return { t: c === 12 ? "再選擇兩位玩家" : "再選擇一位玩家" };
    if (c === 12 && !target2) return { t: "再選擇一位玩家" };
    if (guessing(P)) return guess >= 0 ? { go: 1, t: "打出" + n + "，<wbr>猜" + T + "是" + gname(P, guess) } : { t: "再猜" + T + "的手牌" };
    if (c === 2) return { go: 1, t: "打出神父，<wbr>查看" + T + "的手牌" };
    if (c === 3) return { go: 1, t: "打出男爵，<wbr>和" + T + "比大小" };
    if (c === 5) return { go: 1, t: "打出王子，<wbr>讓" + T + "重抽" };
    if (c === 6) return { go: 1, t: "打出國王，<wbr>和" + T + "交換手牌" };
    if (c === 10) return { go: 1, t: "打出小丑，<wbr>猜" + T + "會贏" };
    if (c === 12) return { go: 1, t: "打出樞機主教，<wbr>讓" + T + "和" + T2 + "交換" };
    if (c === 13) return { go: 1, t: "打出男爵夫人，<wbr>查看" + T + (T2 ? "和" + T2 : "") };
    if (c === 14) return { go: 1, t: "打出追隨者，<wbr>指定" + T };
    return { go: 1, t: "打出太后，<wbr>和" + T + "秘密比大小" };
  }
  function mainBtn(P) { var p = plan(P), lk = sent && sent === key; return '<button type="button" class="go" id="ltb-go" data-a="x.play"' + (p.go && !lk ? "" : " disabled") + "><span>" + (lk ? "送出中…" : p.t) + "</span></button>"; }
  function hint(P) { // 中間那塊的標題：現在該做什麼
    var c = card(P), k = KIND[c], n = c && P.cards[c].n, T = target && target !== S().me ? nick(target) : "", F = forced(P);
    if (!c) return mustCountess(P) ? "本回合只能打出伯爵夫人" : F ? "選擇一張手牌打出・追隨者指定了" + who(F) : "選擇一張手牌打出";
    if (guessing(P) && T) return n + "・猜" + T + "的手牌";
    if (c === 8) return "打出公主會立刻出局";
    if (!k) return n + "・不需選擇對象";
    if (!can(P)) return F && base(P).indexOf(F) < 0 ? "追隨者指定了" + who(F) + "，這張牌不會有效果" : c === 12 ? "可選擇的玩家不足兩位，不會有效果" : "其他人都受保護，這張牌不會有效果";
    if (F && !target2) return n + "・追隨者指定了" + who(F);
    if (c === 12) return "樞機主教・" + (target && target2 ? who(target) + "和" + who(target2) : "選擇兩位玩家，可以選擇自己");
    if (c === 13) return "男爵夫人・" + (target ? (target2 ? T + "和" + nick(target2) : T + "，還可以再選擇一位") : "選擇一到兩位玩家");
    return n + "・" + (target ? (T || "自己") : k === "s" ? "選擇一位玩家，也可以選擇自己" : "選擇一位玩家");
  }

  // ── 倒數 ──
  function clock(end) { var s = Math.max(0, Math.ceil((end - U.now()) / 1000)); return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function timer() { var s = S(); return s.timerEndsAt ? '<span class="tm' + (s.timerEndsAt - U.now() < 10500 ? " low" : "") + '" role="timer" aria-label="剩餘時間">' + ic("clock") + '<b data-lt-end="' + s.timerEndsAt + '">' + clock(s.timerEndsAt) + "</b></span>" : ""; }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".ltx [data-lt-end]").forEach(function (el) {
      var end = +el.getAttribute("data-lt-end"), t = clock(end); if (el.textContent !== t) el.textContent = t;
      el.parentNode.classList.toggle("low", end - U.now() < 10500);
    });
    document.querySelectorAll(".ltx [data-lt-sec]").forEach(function (el) { var t = String(secs(+el.getAttribute("data-lt-sec"))); if (el.textContent !== t) el.textContent = t; });
  }, 250);

  // ── 各區塊 ──
  function head(P, now, short) {
    return '<header class="hd"><span class="lg" aria-hidden="true">' + img("rose", "r") + img("envelope", "e") + "</span><h1>情書</h1><span class=\"rd\">第 " + P.round + ' 輪</span><p class="lt-now"><i></i><span>' + (phone() ? short : now) + '</span><i></i></p>' + (P.step === "play" || P.step === "redraw" ? timer() : "") +
      '' + (P.step === "play" && S().status === "playing" ? '<button type="button" class="ls" id="ltb-list" data-a="x.sheet" data-v="list"><span class="bt">牌張一覽</span></button>' : "") + '<button type="button" class="gr" id="ltb-menu" data-a="x.sheet" data-v="menu" aria-label="選單">' + ic("gear") + "</button></header>";
  }
  function marks(P, id) { // 豪華版的標記：追隨者指定、小丑
    return (P.syco === id && !P.out[id] ? '<span class="tg m">追隨者指定</span>' : "") + (P.jester && P.jester.to === id ? '<span class="tg m">' + img("seal-jester") + (P.jester.by === S().me ? "我的小丑" : "小丑") + "</span>" : "");
  }
  function many(P) { return P.order.length > 4; } // 五個人以上：其他玩家改成兩欄
  function seat(P, id) { // 其他玩家：需要選對象時，整塊都能點
    var my = myTurn(P), c = my ? card(P) : 0, po = my ? pool(P) : [], need = c && po.length, can = po.indexOf(id) >= 0, on = my && (target === id || target2 === id), o = off(id), tn = !my && (P.step === "play" ? P.turn === id : P.step === "redraw" && P.redraw && P.redraw.to === id);
    var st = on ? '<span class="tg r">' + ic("ok") + "已指定</span>" : P.bye && P.bye[id] ? '<span class="tg o">加賽外</span>' : P.out[id] ? '<span class="tg o">出局</span>' : tn ? '<span class="tg y">' + (o ? o + "，等時間到" : P.step === "redraw" ? "決定重抽" : "正在出牌") + "</span>" : P.safe[id] ? '<span class="tg s">' + img("shield") + "受保護</span>" : need && can ? '<span class="tg y">可以指定</span>' : o ? '<span class="tg o">' + o + "</span>" : "";
    var cls = "st" + (on ? " on" : (need && can) || tn ? " can" : "") + (P.out[id] ? " out" : "") + (need && !can ? " no" : "");
    var body = avatar(P, id) + '<b class="nm">' + U.N(id) + "</b>" + (many(P) ? tok(P, id) : seals(P, id)) + '<span class="r2"><span class="tgs">' + st + marks(P, id) + "</span>" + played(P, id) + "</span>";
    return need && can ? '<button type="button" class="' + cls + '" id="lts-' + P.order.indexOf(id) + '" data-a="x.target" data-id="' + esc(id) + '" aria-pressed="' + on + '">' + body + "</button>" : '<div class="' + cls + '">' + body + "</div>";
  }
  function removed(P) { return P.faceUp && P.faceUp.length ? '<div class="fu"><small>開局移除</small><span>' + P.faceUp.map(function (v) { return mini(P, v); }).join("") + "</span></div>" : ""; }
  function seats(P) { var l = P.order.filter(function (id) { return id !== S().me; }); return '<section class="sts n' + l.length + (many(P) ? " mny" : "") + '" aria-label="其他玩家">' + l.map(function (id) { return seat(P, id); }).join("") + removed(P) + "</section>"; }
  // 剛剛發生的事：誰、對誰、出了什麼、結果如何。引擎只給一句話，對象和出局的人從句子與對局紀錄裡找，不需要改資料
  function last(P) {
    var L = P.last; if (!L || !L.card) return null;
    if (L.outs) return { card: L.card, by: L.by, to: L.to || "", to2: L.to2 || "", out: L.outs[0] || "", text: L.text, id: P.round + "-" + P.order.reduce(function (n, id) { return n + (P.played[id] || []).length; }, 0) };
    var to = P.order.filter(function (id) { var n = ply(id).name; return id !== L.by && ["猜 " + n + " 是", "查看了 " + n + " 的手牌", "和 " + n + " 比較手牌", "讓 " + n + " 棄置", "和 " + n + " 交換手牌"].some(function (k) { return L.text.indexOf(k) >= 0; }); })[0] || "";
    var lg = S().log || [], i = lg.length - 1, o = ""; while (i >= 0 && lg[i].text !== L.text) i--;
    var m = i > 0 && /^(.+) 出局（(.+)）$/.exec(lg[i - 1].text); if (m) o = P.order.filter(function (id) { return ply(id).name === m[1]; })[0] || "";
    return { card: L.card, by: L.by, to: to, out: o, text: L.text, id: P.round + "-" + P.order.reduce(function (n, id) { return n + (P.played[id] || []).length; }, 0) };
  }
  function outTag(e) { return e.out ? '<span class="tg r">' + nm(e.out) + "出局</span>" : ""; }
  function deck(P) { return '<span class="dkg"><span class="dp" aria-hidden="true">' + img("envelope") + '</span><span class="bt dc">牌堆 ' + P.deckCount + " 張</span></span>"; }
  function event(P, big) { // 輪到我時用的一列
    var e = last(P), t = e ? say(e.text) : "第 " + P.round + " 輪開始，" + (myTurn(P) ? "你" : nm(P.turn)) + "為起始玩家";
    return '<section class="ev' + (big ? " big" : "") + (t.length > 22 ? " lo" : "") + '">' + deck(P) + '<i class="sp"></i><p aria-live="polite">' + (e ? '<span class="ec" id="lte-' + e.id + '">' + art(e.card, !big) + "<b>" + val(e.card) + "</b></span>" : "") + "<span>" + t + "</span>" + (e && big ? outTag(e) : "") + "</p></section>";
  }
  function face(P, c, o) { // 一張直式的牌：數字徽牌、人像、名稱。o.flip 先蓋著再翻開
    o = o || {};
    return '<span class="fc ' + (o.cls || "") + '">' + '<span class="lt-fi' + (o.flip ? " fl" : "") + '"><span class="ff"><b class="no">' + val(c) + '</b><span class="gp">' + art(c) + "</span><strong>" + P.cards[c].n + "</strong></span>" + (o.flip ? '<span class="fb" aria-hidden="true">' + img("envelope") + "</span>" : "") + "</span>" + (o.seal ? '<span class="fs" aria-hidden="true">' + img("seal") + "</span>" : "") + "</span>";
  }
  function stage(P) { // 別人的回合：大一點的牌加一句話。換手牌只演兩張牌背交換位置，不會露出牌面
    var e = last(P);
    if (!e) return '<section class="es st0">' + deck(P) + '<div class="ex" aria-live="polite"><p class="t">第 ' + P.round + " 輪開始，" + nm(P.turn) + "為起始玩家</p></div></section>";
    var sw = (e.card === 6 || e.card === 12) && e.to, a = e.card === 12 && e.to2 ? e.to : e.by, b = e.card === 12 && e.to2 ? e.to2 : e.to;
    var who = !e.to ? "" : '<p class="wh">' + avatar(P, a) + "<span>" + nm(a) + "</span>" + ((sw ? '<span class="sw" aria-hidden="true"><i></i><i></i></span>' : '<span class="aw" aria-hidden="true">' + ic("to") + "</span>") + avatar(P, b) + "<span>" + nm(b) + "</span>") + "</p>";
    return '<section class="es">' + deck(P) + '<div class="ew" id="lte-' + e.id + '">' + face(P, e.card, { cls: "big" }) + '<div class="ex" aria-live="polite">' + who + '<p class="t' + (say(e.text).length > 24 ? " lo" : "") + '">' + say(e.text) + "</p>" + outTag(e) + "</div></div></section>";
  }
  function guessBox(P) {
    var n = seen(P);
    if (pre(P)) return '<div class="gs gp2" role="group" aria-label="猜對方手牌的數字">' + [0, 2, 3, 4, 5, 6, 7, 8, 9].map(function (v) { // 豪華版猜數字：同一個數字有兩種牌，寫出牌名，不放圖
      var on = guess === v, all = n[v] >= total(P, v), nm2 = namesOf(P, v);
      return '<button type="button" class="gc gn' + (on ? " on" : "") + (all ? " all" : "") + '" id="ltg-' + v + '" data-a="x.guess" data-v="' + v + '" aria-pressed="' + on + '" aria-label="猜 ' + v + " 號：" + nm2.join("或") + "，已出現 " + n[v] + " 張，共 " + total(P, v) + ' 張"><b class="no">' + v + "</b><small>" + n[v] + "/" + total(P, v) + '</small><span class="ns">' + nm2.map(function (x) { return "<strong>" + x + "</strong>"; }).join("") + "</span>" + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>";
    }).join("") + '</div><p class="gl">每格是一個數字；下方是已出現／總數</p>';
    return '<div class="gs" role="group" aria-label="猜對方的手牌">' + [2, 3, 4, 5, 6, 7, 8].map(function (v) {
      var on = guess === v, all = n[v] >= total(P, v);
      return '<button type="button" class="gc' + (v === 7 ? " w" : "") + (on ? " on" : "") + (all ? " all" : "") + '" id="ltg-' + v + '" data-a="x.guess" data-v="' + v + '" aria-pressed="' + on + '" aria-label="猜' + P.cards[v].n + "，已出現 " + n[v] + " 張，共 " + total(P, v) + ' 張"><b class="no">' + v + "</b>" + '<span class="gp">' + img(ART[v] + "-s") + "</span><strong>" + P.cards[v].n + "</strong><small><span>已出 </span>" + n[v] + "/" + total(P, v) + "</small>" + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>";
    }).join("") + '</div><p class="gl">牌下方的數字：已出現／總數</p>';
  }
  function lookBox(P) { // 樞機主教：交換的兩個人都不是自己時，選要偷看誰
    return '<div class="lk2" role="group" aria-label="交換後查看誰的手牌"><span>交換後查看</span>' + [target, target2].map(function (id) { var on = looker(P) === id; return '<button type="button" class="bt' + (on ? " on" : "") + '" data-a="x.look" data-id="' + esc(id) + '" aria-pressed="' + on + '">' + (on ? ic("ok") : "") + nick(id) + "</button>"; }).join("") + "</div>";
  }
  function bigCard(P, c, i, o) {
    var on = o.on, tag = o.btn ? "button" : "div";
    return "<" + tag + (o.btn ? ' type="button" data-a="x.card" data-v="' + i + '" aria-pressed="' + !!on + '"' + (o.lock ? " disabled" : "") : "") + ' class="lt-hc' + (on ? " on" : "") + (o.lock ? " lk" : "") + (o.nw ? " nw" : "") + '" id="' + o.id + '"><span class="hc-body"><span class="hn"><b>' + val(c) + "</b><strong>" + P.cards[c].n + '</strong></span><span class="ar">' + art(c) + '</span><span class="tx">' + (o.lock ? "<em>" + ic("lock") + "手上有伯爵夫人，本回合不能打出這張</em>" : tip(P, c)) + "</span></span>" + (on ? '<span class="rb">要打出</span>' : "") + "</" + tag + ">";
  }
  function hand(P) {
    var my = myTurn(P), must = my && mustCountess(P);
    if (!P.hand.length) return '<div class="hs"><div class="gone"><b>' + (P.order.indexOf(S().me) < 0 ? "你正在觀戰" : P.bye && P.bye[S().me] ? "本輪是加賽" : "你本輪已出局") + "</b><span>" + (P.order.indexOf(S().me) < 0 ? "可以觀看所有玩家出牌，但無法操作。" : P.bye && P.bye[S().me] ? "只有信物數量相同的玩家參加加賽，其他玩家可以觀戰。" : "可以繼續觀戰，下一輪會重新發牌。") + "</span></div></div>";
    return '<div class="hs k' + P.hand.length + '">' + P.hand.map(function (v, i) { return bigCard(P, v, i, { btn: my, on: my && pick === i, lock: must && v !== 7, nw: my && i === 1, id: my ? "lth-" + i : "lthw-" + v + "-" + P.round + (P.last && (P.last.card === 6 || P.last.card === 12) ? "-" + P.deckCount : "") }); }).join("") + "</div>";
  }
  function mine(P) { // 我的資料。打出王子時，這一塊可以點（選自己）
    var me = S().me; if (P.order.indexOf(me) < 0) return '<div class="me"></div>';
    var can = myTurn(P) && pool(P).indexOf(me) >= 0, on = can && (target === me || target2 === me), st = can ? '<span class="tg ' + (on ? "r" : "y") + '">' + (on ? ic("ok") + "已指定" : "可以指定") + "</span>" : P.bye && P.bye[me] ? '<span class="tg o">加賽外</span>' : P.out[me] ? '<span class="tg o">出局</span>' : P.safe[me] ? '<span class="tg s">' + img("shield") + "受保護</span>" : "";
    var body = avatar(P, me) + '<b class="nm">我</b>' + st + marks(P, me) + seals(P, me) + played(P, me);
    return can ? '<button type="button" class="me pk' + (on ? " on" : "") + '" id="lts-me" data-a="x.target" data-id="' + esc(me) + '" aria-pressed="' + on + '">' + body + "</button>" : '<div class="me">' + body + "</div>";
  }
  function secret(P) { // 電腦右下角的信封；有秘密時可以再打開來看
    var im = '<span class="im" aria-hidden="true">' + img("envpink-back", "e") + img("sheet", "s") + img("envpink-front", "e") + "</span>", n = secrets.length;
    return n ? '<button type="button" class="sc has" id="ltb-sec" data-a="x.letter" aria-label="再看一次這一輪的秘密">' + im + '<span class="bt">' + ic("lock") + '只有我看得到</span><span class="bt q">再看一次秘密</span></button>' : '<div class="sc">' + im + '<span class="bt">' + ic("lock") + '只有我看得到</span><span class="bt q">尚無秘密</span></div>';
  }
  function secBtn() { return secrets.length ? '<button type="button" class="sb" id="ltb-sec" data-a="x.letter"><span class="bt">' + img("envelope") + "再看一次秘密</span></button>" : ""; }
  function list(P) { // 一個數字一列；豪華版同一個數字有兩種牌，名字寫在一起
    var n = seen(P);
    return '<table class="lt' + (pre(P) ? " lp" : "") + '"><thead><tr><th colspan="3">牌名</th><th>已出現／總數</th></tr></thead><tbody>' + nums(P).map(function (v) { var c = ids(P).filter(function (x) { return val(x) === v; })[0]; return '<tr class="' + (n[v] >= total(P, v) ? "all" : "") + '"><td class="n">' + v + "</td><td>" + art(c, true) + "</td><th>" + namesOf(P, v).join(pre(P) ? "<br>" : "、") + '</th><td class="q">' + n[v] + "/" + total(P, v) + "</td></tr>"; }).join("") + "</tbody></table>";
  }

  // ── 整頁：出牌中（輪到我、別人的回合、出局觀看都用這一頁）──
  function app(P, cls, o) {
    return '<div class="ltx lt-app ' + (phone() ? "ph" : "dk") + " " + cls + '">' + head(P, o.now, o.short) + '<main class="mn">' + o.body + "</main>" + (phone() ? "" : o.side === false ? "" : '<aside class="sd">' + title("牌張一覽") + list(P) + '<div class="lt-rs" aria-hidden="true">' + img("rose-row") + "</div></aside>") + "</div>";
  }
  function playView(P) {
    var ph = phone(), sb = ph ? secBtn() : "";
    if (!myTurn(P)) {
      var rd = P.step === "redraw" && P.redraw, mi = rd && rd.to === S().me, who = nm(rd ? rd.to : P.turn), wt = '<button type="button" class="go" id="ltb-go" disabled><span>' + (mi ? "請在信上選擇" : rd ? "等" + who + "決定重抽" : "等" + who + "出牌") + "</span></button>";
      return app(P, "wt", { now: mi ? "主教猜中了你的手牌" : rd ? who + "決定是否重抽" : "輪到" + who + "出牌", short: mi ? "是否重抽" : rd ? who + "決定重抽" : "輪到" + who, body: seats(P) + stage(P) + title("我的手牌", "mh") + '<section class="hb">' + mine(P) + sb + hand(P) + secret(P) + "</section>" + (ph ? '<footer class="ft">' + timer() + wt + "</footer>" : "") });
    }
    var g = guessing(P) && target && can(P), lk = card(P) === 12 && target && target2 && target !== S().me && target2 !== S().me, btn = mainBtn(P);
    var act = g ? '<section class="ac g' + (pre(P) ? " gp2" : "") + '">' + guessBox(P) + (ph ? "" : btn) + "</section>" : lk ? '<section class="ac l">' + lookBox(P) + (ph ? "" : btn) + "</section>" : ph ? "" : '<section class="ac"><p>' + (card(P) ? esc(P.cards[card(P)].n) + "：" + tip(P, card(P)) : "點選下方的手牌，選擇一張打出。") + "</p>" + btn + "</section>";
    return app(P, g ? "g" : "", { now: "輪到你出牌", short: "輪到你", body: seats(P) + event(P, !g) + title(hint(P), card(P) === 8 ? "wn" : "") + act + title("我的手牌", "mh") + '<section class="hb">' + mine(P) + sb + hand(P) + secret(P) + "</section>" + (ph ? '<footer class="ft">' + timer() + btn + "</footer>" : "") });
  }

  // ── 只有我看得到的信：神父、男爵夫人、樞機主教偷看，男爵、太后比大小 ──
  function readSecret(x) { // 引擎給的 peek：誰拿哪張牌（比大小時第一張是我）
    var p = x.p, me = S().me, lab = function (id) { return id === me ? "我" : cut(ply(id).name || "？"); }, c = p.c.map(function (y) { return [lab(y[0]), y[1]]; });
    if (p.k === "see") return { t: (p.sw ? "交換後，" : "") + c.map(function (y) { return y[0]; }).join("和") + "的手牌", c: c, see: 1 };
    return { t: p.k === "dow" ? "太后・秘密比大小" : "比大小", c: c, dow: p.k === "dow" };
  }
  function letterHtml(P) {
    if (!letter || !secrets.length) return "";
    var x = secrets[Math.max(0, Math.min(secrets.length - 1, letter - 1))], r = readSecret(x), i = secrets.indexOf(x), cmp = !r.see, many2 = r.c.length > 1;
    var v0 = cmp && val(r.c[0][1]), v1 = cmp && val(r.c[1][1]), res = !cmp ? "" : v0 === v1 ? "平手，雙方都留下" : r.dow ? (v0 > v1 ? "我的數字較大，我出局" : r.c[1][0] + "的數字較大，" + r.c[1][0] + "出局") : (v0 > v1 ? "我的數字較大，" + r.c[1][0] + "出局" : r.c[1][0] + "的數字較大，我出局");
    var lose = function (k) { if (!cmp) return false; var a = val(r.c[k][1]), b = val(r.c[1 - k][1]); return r.dow ? a > b : a < b; };
    return '<div class="ltx lt-ly lt-lt"><span class="ve"></span><div class="le" role="dialog" aria-modal="true" aria-labelledby="ltlt"><p class="k">' + ic("lock") + '只有我看得到</p><h3 id="ltlt" tabindex="-1">' + esc(r.t) + '</h3><div class="lc">' + r.c.map(function (c, k) { return (k && cmp ? '<i class="vs">比</i>' : "") + '<span class="lf">' + (many2 ? "<small>" + esc(c[0]) + "</small>" : "") + face(P, c[1], { cls: "mid" + (lose(k) ? " lose" : "") }) + "</span>"; }).join("") + "</div>" + (res ? '<p class="re">' + esc(res) + "</p>" : "") +
      (secrets.length > 1 ? '<p class="pg"><button type="button" data-a="x.page" data-v="' + i + '"' + (i ? "" : " disabled") + ' aria-label="上一個秘密">' + ic("prev") + "</button><span>這一輪的秘密 " + (i + 1) + "/" + secrets.length + '</span><button type="button" data-a="x.page" data-v="' + (i + 2) + '"' + (i < secrets.length - 1 ? "" : " disabled") + ' aria-label="下一個秘密">' + ic("to") + "</button></p>" : "") +
      (myTurn(P) ? '<p class="mt">輪到你了' + timer() + "</p>" : "") + '<button type="button" class="go" id="ltb-ok" data-a="x.gotit"><span>確認</span></button></div></div>';
  }

  // ── 主教猜中我的手牌：要不要丟掉重抽（只有被猜中的人看得到這張牌）──
  function redrawHtml(P) {
    var R = P.redraw; if (S().status !== "playing" || P.step !== "redraw" || !R || R.to !== S().me || !P.hand.length) return "";
    var c = P.hand[0], lk = sent && sent === key;
    return '<div class="ltx lt-ly lt-lt"><span class="ve"></span><div class="le rdw" role="dialog" aria-modal="true" aria-labelledby="ltrd"><p class="k">' + ic("lock") + '只有我看得到</p><h3 id="ltrd" tabindex="-1">' + nick(R.by) + '的主教猜中了</h3><div class="lc"><span class="lf">' + face(P, c, { cls: "mid" }) + '</span></div><p class="re">' + (c === 8 ? "棄置公主會出局。是否棄置？" : "所有玩家都已知道你是 " + val(c) + " 號。<br>是否棄置並重新抽取？") + '</p><p class="mt">' + (lk ? "送出中…" : "時間到時自動保留") + timer() + '</p><div class="bs"><button type="button" class="go" id="ltr-yes" data-a="x.redraw" data-v="1"' + (lk ? " disabled" : "") + '><span>棄置並重抽</span></button><button type="button" class="go g2" id="ltr-no" data-a="x.redraw" data-v="0"' + (lk ? " disabled" : "") + "><span>保留這張</span></button></div></div></div>";
  }

  // ── 這輪結束 ──
  function sum(P, id) { return (P.played[id] || []).reduce(function (n, c) { return n + val(c); }, 0); }
  function eff(P, id) { var W = P.roundWin; return val(W.hands[id]) + ((W.bonus && W.bonus[id]) || 0); } // 豪華版：加上伯爵
  function reason(P) { // 誰因為什麼拿到信物
    var W = P.roundWin, al = Object.keys(W.hands), w = W.pids;
    if (W.instant) return nm(w[0]) + (/主教/.test(W.why) ? "的主教猜中，" : /警官/.test(W.why) ? "出局時警官在棄牌區，" : "") + "湊滿了信物";
    if (al.length < 2) return "只剩" + nm(w[0]) + "還在場上";
    if (W.pb && w.length === 1 && W.hands[w[0]] === 8) return "公主贏過主教";
    var v = eff(P, w[0]), tie = al.filter(function (id) { return eff(P, id) === v; }), b = W.bonus && W.bonus[w[0]] ? "（伯爵加 " + W.bonus[w[0]] + "）" : "";
    if (tie.length < 2) return nm(w[0]) + "的手牌數字最大" + b;
    if (w.length > 1) return "手牌數字相同，已打出的牌總和也相同";
    return "手牌數字相同，" + nm(w[0]) + "已打出的牌總和較大（" + tie.sort(function (a, b) { return sum(P, b) - sum(P, a); }).map(function (id) { return sum(P, id); }).join(" 比 ") + "）";
  }
  function sealRow(P, id) { // 得到信物的人：最後一枚現在蓋上去
    var n = P.tokens[id] || 0, s = "";
    for (var i = 0; i < P.goal; i++) s += i < n ? '<span class="' + (i === n - 1 ? "nw" : "") + '">' + img("seal") + "</span>" : "<i></i>";
    return '<div class="sr" role="img" aria-label="' + nm(id) + "的信物 " + n + " 個，目標 " + P.goal + ' 個">' + avatar(P, id) + '<b class="nm">' + nm(id) + '</b><span class="ss">' + s + "</span><b>" + n + "/" + P.goal + "</b></div>";
  }
  function roundView(P, end) {
    var W = P.roundWin, al = P.order.filter(function (id) { return W.hands[id] != null; }), ot = P.order.filter(function (id) { return W.hands[id] == null; }), e = last(P), k = P.round + "", two = W.pids.length > 1;
    var gs = W.instant ? [] : (W.gains || []), got = W.pids.concat(gs.map(function (g) { return g.id; }).filter(function (id, i, l) { return W.pids.indexOf(id) < 0 && l.indexOf(id) === i; }));
    var outs = ot.length ? '<ul class="ro2 o' + ot.length + '">' + ot.map(function (id) { var l = P.played[id] || []; return "<li>" + avatar(P, id) + '<b class="nm">' + nm(id) + "</b>" + (l.length ? mini(P, l[l.length - 1]) : "") + '<span class="tg o">' + (P.bye && P.bye[id] ? "加賽外" : "出局") + "</span>" + tok(P, id) + "</li>"; }).join("") + "</ul>" : "";
    var extra = gs.map(function (g) { return nm(g.id) + "也取得信物（" + esc(g.why) + "）"; }).join("；");
    var left = '<section class="rl"><div class="et pk" id="ltr-' + k + '">' + '<span class="ro a" aria-hidden="true">' + img("rose-big") + '</span><span class="ro b" aria-hidden="true">' + img("rose-big") + '</span><span class="eb" aria-hidden="true">' + img("envpink-back") + '</span><div class="ls2"><p>' + names(W.pids) + (W.instant ? "<br>湊滿信物，獲勝" : two ? "<br>各取得 1 枚信物" : "<br>取得 1 枚信物") + '</p></div><span class="ee">' + img("envpink-front") + '<span class="es2">' + img("seal") + "</span></span></div>" + '<p class="gw">' + names(W.pids) + (W.instant ? "湊滿信物，獲勝" : two ? "各取得 1 枚信物" : "取得 1 枚信物") + "</p>" + '<div class="srs">' + got.map(function (id) { return sealRow(P, id); }).join("") + "</div>" + (many(P) && !phone() ? outs : "") + "</section>";
    var right = '<section class="rr a' + al.length + '">' + title("手牌揭曉") + '<p class="why"><span>' + reason(P) + "</span></p>" + (extra ? '<p class="why x"><span>' + extra + "</span></p>" : "") + '<div class="rw"><div class="rv v' + al.length + '" id="ltv-' + k + '">' + al.map(function (id) { var win = W.pids.indexOf(id) >= 0; return '<div class="rc' + (win ? " win" : "") + '"><b class="nm">' + nm(id) + "</b>" + face(P, W.hands[id], { cls: "rv1", flip: true, seal: win }) + (W.bonus && W.bonus[id] ? '<small class="bn">伯爵 +' + W.bonus[id] + "</small>" : "") + (win ? '<span class="tg r">取得信物</span>' : tok(P, id)) + "</div>"; }).join("") + "</div>" + (many(P) && !phone() ? "" : outs) + "</div></section>";
    var ev = e ? '<p class="le1">' + '<span class="ec">' + img(ART[e.card] + "-s") + "<b>" + e.card + "</b></span><span>" + say(e.text) + "</span></p>" : "";
    var ft = '<footer class="ft2">' + (end ? '<button type="button" class="go" id="ltb-rank" data-a="x.rank"><span>查看最終排名</span></button>' : '<p class="cd" role="timer">' + (W.tie ? names(W.tie) + "的信物數量相同，" : "") + '<b data-lt-sec="' + S().timerEndsAt + '">' + secs(S().timerEndsAt) + "</b> 秒後" + (W.tie ? "加賽一輪" : "開始下一輪") + "</p>") + "</footer>";
    return app(P, "re" + (many(P) ? " mny" : ""), { now: "本輪結束", short: "本輪結束", side: false, body: '<div class="rt2"><h2 class="bt1"><i></i><span>本輪結束</span><i></i></h2><p class="su"><i></i><span>' + (W.instant ? "信物收集完成" : /牌堆/.test(W.why) ? "牌堆已抽完" : "其他玩家皆已出局") + "</span><i></i></p></div>" + ev + left + right + ft });
  }

  // ── 最後排名 ──
  function rankView(P) {
    var s = S(), host = s.hostId === s.me, ids = P.order.slice().sort(function (a, b) { return P.tokens[b] - P.tokens[a]; }), top = P.tokens[ids[0]], win = ids.filter(function (id) { return P.tokens[id] === top; }), me = win.indexOf(s.me) >= 0;
    var h = win.length > 1 ? names(win) + "並列第一！" : me ? "我把情書送到了！" : nm(win[0]) + "把情書送到了！";
    return app(P, "rk" + (many(P) ? " mny" : ""), { now: "最終排名", short: "最終排名", side: false, body: '<section class="rl"><div class="et fin" id="ltf"><span class="ro a" aria-hidden="true">' + img("rose-big") + '</span><span class="ro b bud" aria-hidden="true">' + img("rose-bud") + '</span><span class="ee">' + img("envelope") + '<span class="es2">' + img("seal") + '</span></span></div><h2 class="bt1"><i></i><span>' + h + '</span><i></i></h2><p class="su"><i></i><span>' + (top >= P.goal ? "最先取得 " + P.goal + " 枚信物" : "本局結束") + "，共進行 " + P.round + " 輪</span><i></i></p></section>" +
      '<section class="rr"><ol class="rks">' + ids.map(function (id) { var pl = 1 + ids.filter(function (x) { return P.tokens[x] > P.tokens[id]; }).length; return '<li class="' + (pl === 1 ? "fst" : "") + '"><b class="plc">' + pl + "</b>" + avatar(P, id) + '<b class="nm">' + U.N(id) + (id === s.me ? "（我）" : "") + "</b>" + seals(P, id) + "</li>"; }).join("") + "</ol>" +
      (host ? '<div class="bs"><button type="button" class="go" id="ltf-again" data-a="again"><span>再玩一局</span></button><button type="button" class="go g2" id="ltf-room" data-a="restart"><span>返回房間</span></button></div>' : '<p class="wt1">等待房主選擇</p>') + (P.roundWin ? '<button type="button" class="lk1" id="ltb-last" data-a="x.last">查看最後一輪的結果</button>' : "") + "</section>" });
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ok = function (id) { return I.ready.indexOf(id) >= 0; }, rd = ok(s.me), R = (window.MK_RULES || {}).letter || {};
    var li = s.players.map(function (p) { var y = ok(p.id); return '<li class="' + (y ? "ok" : "") + '"><span class="en" aria-hidden="true">' + img("envelope") + (y ? '<span class="es2">' + img("seal") + "</span><i>" + ic("ok") + "</i>" : "") + '</span><span class="w"><b>' + nm(p.id) + "</b><small>" + (y ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></span></li>"; }).join("");
    return '<div class="ltx lt-app in ' + (phone() ? "ph" : "dk") + '"><div class="gd' + (EXTRA.garden ? " has" : "") + '" aria-hidden="true">' + (EXTRA.garden ? img("garden") : "") + '</div><span class="cn a" aria-hidden="true">' + img("rose-corner") + '</span><span class="cn b" aria-hidden="true">' + img("rose-corner") + '</span><span class="cn c" aria-hidden="true">' + img("rose-corner") + '</span><span class="cn d" aria-hidden="true">' + img("rose-corner") + '</span><main class="im"><h1 class="bt1"><i></i><span>情書</span><i></i></h1>' + (s.llSet === "premium" ? '<p class="ed">豪華版・32 張牌</p>' : "") + '<p class="su"><i></i><span>' + esc(R.intro || "") + '</span><i></i></p><div class="et op"><span class="ro a" aria-hidden="true">' + img("rose-big") + '</span><span class="ro b" aria-hidden="true">' + img("rose-big") + '</span><span class="ee" aria-hidden="true">' + img("envelope") + '<span class="es2">' + img("seal") + '</span></span></div><ul class="rd1 n' + s.players.length + '">' + li + "</ul>" +
      '<button type="button" class="go" id="ltn-go" data-a="introReady"' + (rd ? " disabled" : "") + "><span>" + (rd ? "等待其他玩家" : "準備") + '</span></button><p class="cd"><b data-left="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + '</b> 秒後開始，全員準備後提前開始</p></main><footer class="if"><span>房號 ' + esc(s.code) + "</span>" + (host ? '<button type="button" data-a="introGo">立即開始</button><button type="button" data-a="abortYes">返回房間</button>' : '<button type="button" data-a="leave">離開房間</button>') + "</footer></div>";
  }

  // ── 浮層：牌張一覽、選單 ──
  function sheetHtml(P) {
    if (!sheet) return "";
    var s = S(), host = s.hostId === s.me, b = "", t = { list: "牌張一覽", menu: "選單", rules: pre(P) ? "遊戲規則・豪華版" : "遊戲規則", vol: "音量", log: "對局紀錄", abort: "結束本局？", leave: "離開房間？" }[sheet], R = (window.MK_RULES || {}).letter || {};
    var li = function (x) { return "<li>" + esc(x) + "</li>"; }, go = function (v, x) { return '<button type="button" class="bt" data-a="x.sheet" data-v="' + v + '">' + x + "</button>"; };
    if (sheet === "list") b = list(P);
    else if (sheet === "menu") b = '<p class="rm">房號 <b>' + esc(s.code) + '</b></p><div class="mu">' + go("rules", "遊戲規則") + go("vol", "音量 " + U.volPct() + "%") + go("log", "對局紀錄") + (host && s.status === "playing" ? go("abort", "結束本局") : "") + go("leave", "離開房間") + "</div>";
    else if (sheet === "rules") b = '<div class="ru"><h4>遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + (pre(P) ? li("主教猜中、警官、小丑也能取得信物；同時湊滿信物的玩家加賽一輪。") : "") + "</ul><h4>" + (pre(P) ? "豪華版的牌（32 張）" : "八種牌") + "</h4><ul>" + ids(P).filter(function (c) { return c !== 11; }).map(function (c) { var k = c === 1 && pre(P) ? 8 : COUNT[c]; return "<li>" + val(c) + " " + P.cards[c].n + (pre(P) ? "（" + k + " 張）" : "") + "：" + esc(P.cards[c].d) + "</li>"; }).join("") + "</ul></div>";
    else if (sheet === "vol") b = '<div class="vl">' + U.vol() + "</div>";
    else if (sheet === "log") b = '<ol class="lo">' + s.log.slice().reverse().map(function (l) { return li(l.text); }).join("") + "</ol>";
    else if (sheet === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="mu">' + go("", "繼續玩") + '<button type="button" class="go" data-a="abortYes"><span>結束</span></button></div>';
    else if (sheet === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="mu">' + go("", "留下") + '<button type="button" class="go" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"><span>離開房間</span></button></div>';
    return '<div class="ltx lt-ly"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="dg" role="dialog" aria-modal="true" aria-labelledby="ltdt"><div class="dh"><h3 id="ltdt" tabindex="-1">' + t + '</h3><button type="button" id="ltdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db">' + b + "</div></div></div>";
  }

  // ── 狀態變化、送出 ──
  function reset() { pick = -1; target = ""; target2 = ""; guess = -1; look = ""; key = ""; sent = ""; sheet = ""; secrets = []; letter = false; rnd = 0; stat = ""; showLast = 0; }
  function watch(P) {
    var s = S(), g = s.gid || "", nk = [g, s.status, P.step, P.round, P.turn, P.deckCount, P.hand.join()].join("|"), nk0 = nk;
    if (gid !== g) { reset(); gid = g; }
    if (rnd !== P.round) { rnd = P.round; secrets = []; letter = false; } // 換新的一輪：秘密清掉
    if (P.peek && (P.step === "play" || P.step === "redraw") && s.status === "playing") { // 秘密只在下一個人出牌前存在，先留住
      var id = P.round + "|" + P.deckCount; if (!secrets.some(function (x) { return x.id === id; })) { secrets.push({ id: id, p: P.peek }); letter = secrets.length; if (sheet) sheet = ""; focus("ltb-ok"); }
    }
    if (P.step === "redraw" && P.redraw && P.redraw.to === s.me) { if (letter || sheet) { letter = false; sheet = ""; } if (nk0 !== key) focus("ltr-no"); }
    if ((P.step !== "play" && P.step !== "redraw") || s.status !== "playing") { letter = false; if (sheet === "list") sheet = ""; }
    if (stat === "playing" && s.status === "ended" && P.roundWin) { showLast = Date.now() + 7000; setTimeout(function () { if (U && document.querySelector(".lt-app.re") && S().status === "ended") U.render(); }, 7100); }
    stat = s.status;
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (nk !== key) { key = nk; pick = -1; target = ""; target2 = ""; look = ""; guess = -1; sent = ""; if (myTurn(P) && mustCountess(P)) { pick = P.hand.indexOf(7); } }
    if (target && pool(P).indexOf(target) < 0) { target = ""; guess = -1; }
    if (target2 && pool(P).indexOf(target2) < 0) target2 = "";
  }
  function load(prem) { // 這一版的牌全部先載好，出現時才不會閃；一次全載，也不會從下載紀錄看出誰有什麼牌。豪華版新角色的圖只在豪華版才下載
    var k = prem ? 2 : 1; if (loaded >= k) return;
    Object.keys(ART).forEach(function (c) { var n = ART[c]; if (HAVE[n] && (c < 10 ? !loaded : prem)) { new Image().src = A(n); new Image().src = A(n + "-s"); } });
    if (!loaded) ["seal", "shield", "envelope", "sheet", "rose", "envpink-back", "envpink-front"].forEach(function (n) { new Image().src = A(n); });
    if (prem) new Image().src = A("seal-jester");
    loaded = k;
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function myTurn(P) { return S().status === "playing" && P.step === "play" && P.turn === S().me; }

  V.letter = {
    cls: "lt-on",
    full: function () { return true; },
    intro: function () { U = window.MK_UI; load(U.S().llSet === "premium"); return intro(); },
    settlement: function (v, prev) {
      return v.party.roundWin ? { ...v, status: "playing", party: { ...v.party, step: "roundEnd" } } : prev;
    },
    view: function (P) {
      U = window.MK_UI; load(pre(P)); watch(P); var end = S().status === "ended";
      return (P.roundWin && (end ? showLast > Date.now() : P.step === "roundEnd") ? roundView(P, end) : end ? rankView(P) : playView(P)) + letterHtml(P) + redrawHtml(P) + sheetHtml(P);
    },
    reset: reset,
    click: function (a, v, b) {
      U = window.MK_UI; var P = S().party, id = b && b.getAttribute("data-id");
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("ltdt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (a === "letter") { letter = secrets.length; U.render(); return focus("ltb-ok"); }
      if (a === "page") { letter = Math.max(1, Math.min(secrets.length, Number(v))); return U.render(); }
      if (a === "gotit") { letter = false; return U.render(); }
      if (a === "rank") { showLast = 0; return U.render(); }
      if (a === "last") { showLast = Infinity; return U.render(); }
      if (a === "redraw") { // 主教猜中後，被猜中的人決定
        if (!P || P.step !== "redraw" || !P.redraw || P.redraw.to !== S().me || (sent && sent === key)) return;
        var k1 = key; sent = key; sentN = S().notice ? S().notice.seq : 0;
        U.send("redraw", { yes: Number(v) ? 1 : 0 }); U.render();
        return setTimeout(function () { if (sent === k1 && key === k1) { sent = ""; U.toast("尚未送出，請再試一次"); U.render(); } }, 7000);
      }
      if (!P || !myTurn(P) || (sent && sent === key)) return;
      if (a === "card") {
        v = Number(v); if (mustCountess(P) && P.hand[v] !== 7) return;
        var keep = pick === v; pick = keep && !mustCountess(P) ? -1 : v; guess = -1; target2 = ""; look = ""; if (target && pool(P).indexOf(target) < 0) target = "";
        if (pick >= 0 && forced(P) && pool(P).indexOf(forced(P)) >= 0) target = forced(P); // 追隨者指定的人先選好
        return U.render();
      }
      if (a === "target") {
        var F = forced(P); if (pool(P).indexOf(id) < 0) return;
        if (two(P)) { // 樞機主教、男爵夫人：點一下加入、再點一下取消（追隨者指定的人不能取消）
          if (id === target) { if (id !== F) { target = target2; target2 = ""; } }
          else if (id === target2) target2 = "";
          else if (!target) target = id;
          else target2 = id;
          look = ""; guess = -1;
        } else if (id !== F) { if (target !== id) guess = -1; target = target === id ? "" : id; }
        return U.render();
      }
      if (a === "look") { if (id === target || id === target2) look = id; return U.render(); }
      if (a === "guess") { guess = guess === Number(v) ? -1 : Number(v); return U.render(); }
      if (a === "play" && plan(P).go) {
        var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0;
        U.send("play", { card: card(P), target: target || "", target2: target2 || "", guess: guess >= 0 ? guess : 0, look: card(P) === 12 ? looker(P) || "" : "" }); U.render();
        setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("尚未送出，請再試一次"); U.render(); } }, 7000);
      }
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉浮層，Tab 留在浮層裡
    var d = document.querySelector(".ltx .dg, .ltx .le"); if (!d || !(sheet || letter)) return;
    if (e.key === "Escape") { e.preventDefault(); return sheet ? V.letter.click("sheet", "") : V.letter.click("gotit"); }
    if (e.key !== "Tab") return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".lt-app")) U.render(); }, 80); });
})();
