// 出包魔法師：整頁畫面（開場標題、遊戲中、一輪結束、遊戲結束）。
// 只負責呈現：規則、同步、計時都在 tabletop.js／host.js；這裡讀到什麼就畫什麼。
(function () {
  var C = window.MK_ABRACA_PARTS, A = window.MK_ABRACA_ASSETS, esc = C.esc;
  var V = (window.MK_VIEWS = window.MK_VIEWS || {});
  function U() { return window.MK_UI; }
  function S() { return U().S(); }
  function FX() { return window.MK_ABRACA_FX; }
  var sheet = null, sent = null; // sheet：打開的說明（"spells"、"log"）；sent：剛送出的咒語（等主機回應前先擋住重複點）

  // ── 座位 ──
  function seatOf(P, id) { return P.order.indexOf(id); }
  // 從自己開始、照輪流的順序往下排：第二位是下一位（左鄰），最後一位是上一位（右鄰）
  function seatsFromMe(P, me) { var i = seatOf(P, me); return i < 0 ? P.order.slice() : P.order.slice(i).concat(P.order.slice(0, i)); }
  function nextTo(P, id, k) { var n = P.order.length; return P.order[(((seatOf(P, id) + k) % n) + n) % n]; }
  function neighborTag(P, me, id) {
    if (id === me) return ["你", ""];
    if (seatOf(P, me) < 0) return ["", ""];
    var L = nextTo(P, me, 1) === id, R = nextTo(P, me, -1) === id;
    return L && R ? ["左右鄰", "兩人局：他是你的左鄰，也是右鄰"] : L ? ["左鄰", "左鄰（你的下一位）"] : R ? ["右鄰", "右鄰（你的上一位）"] : ["", ""];
  }
  function playerOf(id) { return (S().players || []).filter(function (p) { return p.id === id; })[0]; }
  // 這個人是哪個角色：照加入房間的順序對到這個房間的角色表，從開場到再玩一次都是同一位
  function roleOf(id) {
    var a = MK_AV.of(id); if (a) return a.indexOf("ab-") === 0 ? Number(a.slice(3)) : a; // 玩家自己選的頭像：這款遊戲的角色有表情，別款遊戲的用圓形頭像
    var ps = S().players || [], i = -1, L = A.lineup(S().code);
    for (var k = 0; k < ps.length; k++) if (ps[k].id === id) i = k;
    if (i < 0 && S().party && S().party.order) i = S().party.order.indexOf(id);
    return L[(i < 0 ? 0 : i) % L.length];
  }
  function nameOf(id) { var p = playerOf(id); return p ? p.name : (S().party && S().party.names && S().party.names[id]) || "?"; }

  // ── 從遊戲狀態看出剛剛發生的事（不改主機送來的資料格式）──
  function ended(P) { return P.step === "roundEnd" || P.step === "over"; }
  function boomer(P) { // 剛剛出包的人（只看最新一筆事件，下一件事發生就恢復平常表情）
    if (P.step !== "turn" || !P.last) return null;
    var id = nextTo(P, P.turn, -1);
    return P.last.text.indexOf(nameOf(id) + " 宣告「") === 0 && P.last.text.indexOf("出包了") > 0 ? id : null;
  }
  function moodOf(P, id) {
    if (P.life[id] <= 0) return "down";
    if (ended(P)) return P.result && (P.result.why === "self" ? false : P.result.who === id) ? "success" : "idle";
    if (boomer(P) === id) return "fail";
    return P.turn === id && P.casts > 0 ? "success" : "idle";
  }
  // 推理用的數量：共計、已用、你看不到的（自己看得到的＝別人面前的＋自己偷看過的秘密石）
  function counts(P, me) {
    var seen = {}, out = [null], k;
    for (k = 1; k <= 8; k++) seen[k] = 0;
    P.order.forEach(function (id) { if (id !== me) P.racks[id].forEach(function (x) { if (x) seen[x]++; }); });
    (P.myOwls || []).forEach(function (x) { seen[x]++; });
    for (k = 1; k <= 8; k++) out.push({ total: k, used: P.used[k], left: Math.max(0, k - P.used[k] - seen[k]) });
    return out;
  }

  // ── 各區塊 ──
  var SPK = '<svg class="wz-spk" viewBox="0 0 24 20" aria-hidden="true"><path d="M2 7h4l6-5v16l-6-5H2z" fill="currentColor"/><path d="M15 6.5a5 5 0 0 1 0 7M18 3.5a9.5 9.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  // 亮版／暗版：每支手機自己選，記在這支手機裡
  var MOON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.8 1.8a8.4 8.4 0 1 0 5.4 11.3A7.3 7.3 0 0 1 12.8 1.8z" fill="currentColor"/></svg>', SUN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0l1.8 3.4L15.4 2l-.1 3.9 3.9.6-2.6 2.9 2.6 2.9-3.9.6.1 3.9-3.6-1.4L10 20l-1.8-4.6-3.6 1.4.1-3.9-3.9-.6 2.6-2.9L.8 6.5l3.9-.6L4.6 2l3.6 1.4z" fill="currentColor"/></svg>';
  var dark = true; try { dark = localStorage.getItem("mk_wz_dark") !== "0"; } catch (e) {} // 預設暗版，自己換成亮版的人照舊
  function barColor() { return dark ? "#0B1122" : "#103D3D"; }
  function paintTheme() { document.documentElement.classList.toggle("wz-dark", dark); }
  A.dark = dark;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-wz="night"]'), m = document.querySelector('meta[name="theme-color"]'); if (!b) return;
    A.dark = dark = !dark; try { localStorage.setItem("mk_wz_dark", dark ? "1" : "0"); } catch (x) {}
    if (m) m.setAttribute("content", barColor()); U().render();
  });
  function topBar() {
    var u = U().state();
    return '<div class="wz-bar"><div class="wz-in">' + U().logoMini() + '<button class="wz-vol wz-night" data-wz="night" aria-pressed="' + dark + '" aria-label="' + (dark ? "換成亮版" : "換成暗版") + '">' + (dark ? SUN : MOON) + '</button><button class="wz-vol" data-a="volToggle" aria-label="音量">' + SPK + '<span data-vol-label>' + Math.round(u.vol * 100) + '%</span></button><i></i><span class="wz-room">房號 ' + esc(S().code) + "</span></div></div>";
  }
  function head(P) {
    return '<div class="wz-top"><div class="wz-head"><h1>出包魔法師</h1><button class="wz-btn wz-rule" data-a="rulesToggle">規則</button><span class="wz-round">第 <b>' + P.roundNo + "</b> 輪</span></div>" +
      '<div class="wz-info"><span>石堆 <b>' + P.pile + "</b> 顆</span><i></i><span>秘密石 <b>" + P.secret + "</b> 顆</span><i class=\"wz-d2\"></i><span class=\"wz-r2\">第 <b>" + P.roundNo + "</b> 輪</span><i class=\"wz-r2\"></i><span>先得 <b>" + P.goal + "</b> 分獲勝</span></div></div>";
  }
  function turnBanner(P, mine) {
    var s = S(), t = "", right = "", over = ended(P);
    if (P.step === "over") t = "遊戲結束";
    else if (over) t = "第 " + P.roundNo + " 輪結束";
    else if (mine) t = P.casts ? "繼續宣告 " + P.chain + " 號以上" : "輪到你，宣告一個咒語";
    else t = "輪到 <span>" + esc(nameOf(P.turn)) + "</span>";
    if (!mine && !over && P.chain) right += '<span class="wz-chain">已宣告' + C.stone(P.chain, true) + "</span>";
    if (s.timerEndsAt) {
      var st = s.timerStartsAt || s.now, total = Math.max(1, s.timerEndsAt - st), left = Math.max(0, Math.ceil((s.timerEndsAt - U().now()) / 1000));
      right += '<span class="wz-sec-t">' + (over ? "<small>下一輪</small>" : "") + '<b data-left="' + s.timerEndsAt + '">' + left + "</b>秒</span>";
      var bar = '<div class="wz-time"><i data-ends="' + s.timerEndsAt + '" data-total="' + total + '"></i></div>';
    }
    return '<div class="wz-turn' + (mine ? " mine" : "") + (over ? " over" : "") + '"><div class="wz-tl"><div class="wz-t"><strong>' + t + "</strong>" + right + "</div>" + (bar || "") + "</div>" +
      (mine && P.casts ? '<button class="wz-btn wz-stop" data-a="x.stop">結束施放</button>' : "") + "</div>";
  }
  function eventLine(P) {
    var tx = P.last ? P.last.text : "", roll = P.roll && tx.indexOf("擲骰") >= 0;
    // 愛心就在下面，這裡寫短一點（對局紀錄仍是完整句子）；一行放不下的長句子，字小一點，盡量還是一行
    tx = tx.replace(/失去 (\d+) 點生命/g, "失去 $1 點").replace("……", "…");
    var w = 0; for (var i = 0; i < tx.length; i++) w += tx.charCodeAt(i) > 255 ? 1 : .56;
    return '<div class="wz-ev' + (w > 25 ? " sm" : "") + '" aria-live="polite">' + (roll ? C.dice(P.roll) : "") + "<span>" + esc(tx).replace(/「[^」]{1,8}」/g, "<u>$&</u>") + "</span></div>";
  }
  function players(P, me) {
    var over = ended(P), R = over ? P.result : null;
    return '<ol class="wz-ps">' + seatsFromMe(P, me).map(function (id) {
      var p = playerOf(id), tg = neighborTag(P, me, id);
      return C.playerRow({ id: id, i: roleOf(id), name: nameOf(id), mood: FX().mood(id) || moodOf(P, id), tag: tg[0], tagHint: tg[1], off: !p || p.left ? "已離開" : p.connected ? "" : "離線",
        me: id === me, turn: P.step === "turn" && P.turn === id, down: P.life[id] <= 0, life: P.life[id], max: 6, rack: P.racks[id], empty: over ? "用完咒語石" : "", pts: FX().pts(id, P.pts[id] || 0), goal: P.goal, owls: P.owlN[id], gain: R ? R.gain[id] || 0 : null, later: !FX().shown(id) });
    }).join("") + "</ol>";
  }
  function book(P, me, mine) {
    var cnt = counts(P, me), owls = P.myOwls || [];
    var busy = sent && sent.seq === (P.last ? P.last.seq : 0) && Date.now() - sent.at < 1500 ? sent.k : 0;
    var h = '<section class="wz-book"><div class="wz-bh"><h2>' + (mine ? "選擇咒語" : "咒語一覽") + '</h2><button class="wz-btn small wz-fx" data-a="x.sheet" data-v="spells">效果</button>' +
      (owls.length ? '<span class="wz-my" aria-label="你查看過的秘密石">' + owls.map(function (k) { return C.secret(k); }).join("") + "</span>" : "") + '<span class="wz-lg">共計／已用／看不到</span></div><div class="wz-grid">';
    h += P.spells.map(function (s, i) {
      var k = i + 1, c = cnt[k], lock = P.chain && k < P.chain;
      return C.spellButton({ k: k, n: s.n, total: c.total, used: c.used, left: c.left, state: !P.casts || !lock ? (mine && !busy ? "on" : "wait") : "lock", sent: busy === k });
    }).join("");
    return h + "</div></section>";
  }
  // 一輪結束：誰得幾分、為什麼，並翻開大家偷看過的秘密石
  function roundResult(P) {
    var R = P.result;
    if (!R) return "";
    // 造成這一輪結束的那個咒語（最新一筆是結果，前一筆才是經過）
    var lg = S().log || [], at = lg.length - 1; while (at > 0 && P.last && lg[at].text !== P.last.text) at--;
    var how = at > 0 && /施放「|宣告「|時間到/.test(lg[at - 1].text) ? lg[at - 1].text : "";
    var why = function (id) {
      var dead = (R.dead || []).indexOf(id) >= 0, t;
      if (R.why === "kill") t = id === R.who ? "打倒對手" : dead ? "倒下" : "存活";
      else if (R.why === "self") t = id === R.who ? "被自己的魔法反噬" : "存活";
      else t = id === R.who ? "用完咒語石" : "本輪未得分";
      var base = R.why === "empty" ? 3 : id === R.who ? 3 : 1;
      return t + (R.gain[id] > base ? "＋秘密石" : "");
    };
    return '<section class="wz-book wz-res"><div class="wz-bh"><h2>本輪得分</h2><span class="wz-lg">每輪最多 3 分</span></div>' + (how ? '<p class="wz-how">' + (P.roll && how.indexOf("擲骰") >= 0 ? C.dice(P.roll) : "") + "<span>" + esc(how) + "</span></p>" : "") + "<ul>" + seatsFromMe(P, S().me).map(function (id) {
      var o = (R.owls && R.owls[id]) || [], g = R.gain[id] || 0, all = P.pts[id] || 0, n = FX().pts(id, all), me = id === S().me, ok = FX().shown(id), st = "";
      for (var i = 0; i < P.goal; i++) st += '<i class="' + (i < all - g ? "on" : i < n ? "on new" : "") + '"></i>'; // 分數條：一分一顆星
      return '<li id="wz-g-' + esc(id) + '" class="' + (g ? "" : "zero") + (me ? " me" : "") + '"><div class="wz-ln"><b>' + esc(nameOf(id)) + "</b><span>" + why(id) + "</span></div>" +
        '<div class="wz-star" role="img" aria-label="' + all + " 分，" + P.goal + ' 分獲勝">' + st + (me ? '<em class="' + (n < all ? "later" : "") + '">' + (all < P.goal ? "還差 " + (P.goal - all) + " 分" : "達到 " + P.goal + " 分") + "</em>" : "") + (o.length ? "<span>" + o.map(function (k) { return C.secret(k); }).join("") + "</span>" : "") + '</div><strong class="' + (ok ? "" : "later") + '">+' + g + "</strong></li>";
    }).join("") + "</ul></section>";
  }
  function foot() {
    var s = S(), host = s.hostId === s.me && s.status === "playing";
    return '<div class="wz-foot"><button data-a="x.sheet" data-v="log"><svg viewBox="0 0 10 12" aria-hidden="true"><path d="M1 0l9 6-9 6z" fill="currentColor"/></svg>對局紀錄</button><span></span>' + (host ? '<button data-a="abort">結束本局</button><i></i>' : "") + '<button data-a="leave">離開房間</button></div>';
  }

  // ── 說明、紀錄、確認視窗 ──
  function spellList(P) {
    var R = (window.MK_RULES || {}).abraca, rows = P ? P.spells.map(function (s) { return [s.n, s.d]; }) : ((R && R.extra) || ["", []])[1].map(function (r) { return [r[0].replace(/^\d\s*/, ""), r[1]]; });
    return '<ul class="wz-spl">' + rows.map(function (r, i) { return "<li>" + C.stone(i + 1, false) + C.glyph(i + 1) + "<div><b>" + esc(r[0]) + "</b><p>" + esc(r[1]) + "</p></div></li>"; }).join("") + "</ul>";
  }
  function rulesBody(P) {
    var R = (window.MK_RULES || {}).abraca || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return (R.how ? "<h3>遊戲流程</h3><ol>" + R.how.map(li).join("") + "</ol>" : "") + "<h3>八種咒語</h3>" + spellList(P) + (R.win ? "<h3>勝利條件</h3><ul>" + R.win.map(li).join("") + "</ul>" : "") + (R.tips ? "<h3>補充說明</h3><ul>" + R.tips.map(li).join("") + "</ul>" : "");
  }
  function overlays(P) {
    var u = U().state(), s = S(), h = "";
    if (u.rulesOpen) h += C.sheet("出包魔法師規則", rulesBody(P), "rulesToggle");
    else if (u.volOpen) h += C.sheet("音量", U().volControl() + (u.soundHelp ? U().soundHelpBox() : ""), "volToggle", "low");
    else if (sheet === "spells") h += C.sheet("咒語效果", spellList(P) + '<p class="wz-note">打倒對手 +3・其他存活玩家各 +1・一次用完咒語石 +3。有得分時，每顆查看過的秘密石額外 +1 分，每輪最多 3 分。</p>', "x.close");
    else if (sheet === "log") h += C.sheet("對局紀錄", '<div class="wz-log">' + s.log.slice().reverse().map(function (l) { return "<div>" + esc(l.text) + "</div>"; }).join("") + "</div>", "x.close");
    if (u.leaveAsk && s.status === "playing") {
      var ab = u.leaveAsk === "abort";
      h += '<div class="wz-ov mid"><button class="wz-back" data-a="leaveNo" aria-label="關閉"></button><section class="wz-sheet ask" role="alertdialog" aria-label="確認"><h2>' + (ab ? "結束本局？" : "離開房間？") + "</h2><p>" +
        (ab ? "所有玩家將返回房間，本局不計分。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="wz-2"><button class="wz-btn" data-a="leaveNo">取消</button><button class="wz-btn danger" data-a="' + (ab ? "abortYes" : "leaveYes") + '">' + (ab ? "結束" : "離開") + "</button></div></section></div>";
    }
    return h;
  }
  function gameOver(P) {
    var s = S(), top = Math.max.apply(null, P.order.map(function (id) { return P.pts[id] || 0; }));
    var wins = P.final ? P.order.filter(function (id) { return P.pts[id] === top; }) : [s.winnerId].filter(function (id) { return seatOf(P, id) >= 0; });
    var rank = P.order.slice().sort(function (a, b) { return P.pts[b] - P.pts[a]; });
    var h = '<div class="wz-end"><div class="wz-endin"><div class="wz-win n' + wins.length + '">' + wins.map(function (id) { return C.avatar(roleOf(id), "success", false); }).join("") + C.img(A.url("rosette"), "wz-ros", 60, 78) + "</div>" +
      '<h2 class="wz-wn' + (wins.map(nameOf).join("、").length > 7 ? " long" : "") + '">' + esc(wins.map(nameOf).join("、")) + "</h2><p>" + (wins.length > 1 ? "平手" : "獲勝") + '</p><ol class="wz-rank">' +
      rank.map(function (id) { var no = 1 + rank.filter(function (x) { return P.pts[x] > P.pts[id]; }).length; return '<li><em>' + no + "</em>" + C.avatar(roleOf(id), wins.indexOf(id) >= 0 ? "success" : P.life[id] <= 0 ? "down" : "idle", true) + "<span>" + esc(nameOf(id)) + "</span><b>" + (P.pts[id] || 0) + " 分</b></li>"; }).join("") + "</ol>";
    if (s.hostId === s.me) h += '<div class="wz-endb"><button class="wz-btn main" data-a="again">再玩一局</button><button class="wz-btn" data-a="restart">返回房間</button></div>';
    else h += '<p class="wz-wait">等待房主選擇</p>';
    return h + "</div></div>";
  }

  V.abraca = {
    skin: "wz-on", get theme() { return barColor(); }, full: function () { return true; },
    preload: function () { A.preload(S().code, S().me ? roleOf(S().me) : null); },
    assets: function () { return A.list(S().code, S().me ? roleOf(S().me) : null); },
    reset: function () { sheet = null; sent = null; if (window.MK_ABRACA_FX) MK_ABRACA_FX.reset(); },
    // 遊戲中、一輪結束、遊戲結束
    settlement: function (v) { return { ...v, status: "playing", party: { ...v.party, step: "roundEnd" } }; },
    view: function () {
      paintTheme(); FX().plan(S()); // 先看出發生了什麼，下面畫的分數和表情才對得上動畫
      var P = S().party, me = S().me, mine = P.step === "turn" && P.turn === me, over = ended(P);
      var h = '<div class="wz n' + P.order.length + (mine ? " mine" : "") + (over ? " rest" : "") + '">' + topBar() + head(P) + '<div class="wz-now">' + turnBanner(P, mine) + eventLine(P) + "</div>" + players(P, me) + (over ? roundResult(P) : book(P, me, mine)) + foot() + "</div>";
      h += overlays(P);
      if (S().status === "ended") h += gameOver(P);
      return h;
    },
    // 開場標題：大家按「準備好了」的那一頁（流程和其他遊戲相同）
    intro: function () {
      paintTheme();
      var s = S(), I = s.intro || { ready: [] }, R = (window.MK_RULES || {}).abraca || {}, P = s.party, isHost = s.hostId === s.me, u = U().state();
      var ready = I.ready.indexOf(s.me) >= 0, left = Math.max(0, Math.ceil((s.timerEndsAt - U().now()) / 1000));
      var ord = P && P.order ? P.order : s.players.map(function (p) { return p.id; });
      var h = '<div class="wz wz-intro">' + topBar() + '<div class="wz-cast n' + ord.length + '">' + ord.map(function (id) { return C.avatar(roleOf(id), I.ready.indexOf(id) >= 0 ? "success" : "idle", false); }).join("") + "</div>";
      h += "<h1>出包魔法師</h1><p class=\"wz-it\">" + esc(R.intro || I.sub || "") + "</p>";
      if (R.win && R.win.length) h += '<div class="wz-iw"><b>勝利條件</b>' + esc(R.win[0]) + "</div>";
      h += '<div class="wz-ic"><b data-left="' + s.timerEndsAt + '">' + left + "</b>秒後開始</div>";
      h += '<ul class="wz-rd">' + ord.map(function (id) { var p = playerOf(id), ok = I.ready.indexOf(id) >= 0; return '<li class="' + (ok ? "ok" : "") + (p && p.connected ? "" : " off") + '">' + esc(nameOf(id)) + (ok ? "<i>已準備</i>" : p && p.connected ? "" : "<i>離線</i>") + "</li>"; }).join("") + "</ul>";
      h += '<button class="wz-btn main" data-a="introReady"' + (ready ? " disabled" : "") + ">" + (ready ? "等待其他玩家" : "準備") + '</button><p class="wz-note">全員準備完成即提前開始。</p>';
      h += '<div class="wz-foot"><span></span>' + (isHost ? '<button data-a="introGo">立即開始</button><i></i><button data-a="abortYes">返回房間</button>' : '<button data-a="leave">離開房間</button>') + "</div></div>";
      if (u.volOpen) h += C.sheet("音量", U().volControl() + (u.soundHelp ? U().soundHelpBox() : ""), "volToggle", "low");
      return h;
    },
    after: function () { if (window.MK_ABRACA_FX) MK_ABRACA_FX.update(S()); },
    click: function (a, v) {
      var P = S().party;
      if (a === "cast") {
        sent = { k: Number(v), seq: P.last ? P.last.seq : 0, at: Date.now() };
        U().send("cast", { n: Number(v) });
        setTimeout(function () { if (sent && Date.now() - sent.at >= 1500) { sent = null; U().render(); } }, 1550); // 主機沒回應就恢復，可以再按
        return U().render();
      }
      if (a === "stop") return U().send("stop");
      if (a === "sheet") { sheet = v; return U().render(); }
      if (a === "close") { sheet = null; return U().render(); }
    },
  };
  window.MK_ABRACA = { counts: counts, seatsFromMe: seatsFromMe, neighborTag: neighborTag, moodOf: moodOf, roleOf: roleOf };
  // 舊版 iOS 沒有 dvh：自己量可視高度，網址列收起、展開時跟著變
  if (!(window.CSS && CSS.supports && CSS.supports("height", "100dvh"))) {
    var setVh = function () { document.documentElement.style.setProperty("--wz-vh", window.innerHeight + "px"); };
    setVh(); window.addEventListener("resize", setVh);
  }
})();
