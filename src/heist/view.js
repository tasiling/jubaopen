// 柯爾特快車的全部畫面，照介面設計稿（美術包 01～06）做：選擇盜匪、謀劃階段、行動階段、回合結束、遊戲結束
// 整頁是深色木板。共用：標題列（標題字、回合牌、選單）、火車現場（荒野全景上的一列看得到內部的車廂，車尾在左、火車頭在右）、通緝榜（每位盜匪一張懸賞單）、本回合路線（車票）
// 謀劃階段：桌上已經打出的牌（只看得到最上面幾張）、我的手牌、「打出這張牌」「改抽三張牌」
// 行動階段：「劫案現場」每執行一張行動牌多一格畫面，大格下面壓著黃色旁白框；需要選擇時（打誰、拿哪個贓物、走到哪一節）在火車現場上直接點，或按木牌按鈕
// 畫面上的文字不直接寫「漫畫」。局面資料全部來自 src/heist.js 的 view()；這裡只記住自己選了哪張牌、開了哪個面板
// 圖片：tools/heist_art.py 切角色、場景、物件（full-、<盜匪>-<姿勢>、law-、p-、bg-、i-、a-、fx-、back）；tools/heist_ui.py 切介面素材（u- 開頭）
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var TONE = { owl: "#2f4fa8", dandy: "#f4ead0", swallow: "#3f9a3c", iron: "#9a5a2c", mane: "#d8362b", prof: "#8a3fa0" };
  var TURN = { std: "一般", tunnel: "隧道", speed: "加速", back: "逆向" }, TURN_D = { std: "正面出牌", tunnel: "蓋著出牌", speed: "連出兩次", back: "反方向輪流" };
  // 行動牌的功能說明：選了牌就顯示在出牌按鈕上方，「牌的功能」那一頁也用這份
  var ACT_D = { move: "走到隔壁那一節。在車頂上可以一次跑 1 到 3 節。", floor: "從車廂爬上車頂，或從車頂爬回車廂。", rob: "撿走你腳邊的一件贓物：錢袋、寶石或手提箱。", shoot: "開槍打別的盜匪，他的牌庫會多一張沒用的子彈卡。車廂內打隔壁那一節，車頂上可以打遠。", punch: "揍跟你站在一起的盜匪：他會掉一件贓物，還會被打到隔壁那一節。", law: "把警長往前或往後移一節。他走進哪一節，裡面的盜匪就會中槍、逃上車頂。", bullet: "中槍時拿到的牌，不能打出，只會佔住手牌。" };
  var ACT_ORDER = ["move", "floor", "rob", "shoot", "punch", "law"];
  function seen() { try { return localStorage.getItem("hx_cards") === "1"; } catch (e) { return true; } }
  function markSeen() { try { localStorage.setItem("hx_cards", "1"); } catch (e) {} }
  // 每種行動在畫格裡怎麼演：出手的人用哪個姿勢、對方用哪個姿勢、效果框和狀聲字
  var SHOW = {
    move: { a: "run", fx: "fx-speed", word: "咻！" }, floor: { a: "climb" }, rob: { a: "rob" },
    shoot: { a: "shoot", b: "hit", fx: "fx-burst", word: "砰！" }, punch: { a: "punch", b: "punched", fx: "fx-burst", word: "碰！" },
    law: { a: "call", b: "law", word: "嗶——" }, miss: { a: "miss", fx: "fx-dust" },
  };
  // 車廂圖的寬高比（tools/heist_ui.py 切出來的尺寸）：手機用短車廂，電腦用完整的車廂
  var CAR = { ph: { bag: ["u-car-bag-s", 1.29], coach: ["u-car-coach-s", 1.447], loco: ["u-car-loco", 2.077] }, dk: { bag: ["u-car-bag", 1.697], coach: ["u-car-coach", 1.997], loco: ["u-car-loco", 2.077] } };
  var sel = null, down = false, pickWho = null, sheet = "", sent = "";   // 選了哪張手牌、夜鴞要不要蓋著出、選盜匪時點了誰、開著的面板、剛送出的動作（等伺服器回來前不重複送）
  function reset() { sel = null; down = false; pickWho = null; sheet = ""; sent = ""; }
  function S() { return U.S(); }
  function esc(x) { return U.esc(x); }
  function A(n) { return (window.HX_BASE || "") + "heist/img/" + n + ".webp?v=@@HEIST_V@@"; }
  function img(n, cls) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">'; }
  function phone() { return !(innerWidth >= 1100 && innerHeight >= 600); } // 和 heist.css 的分界一致
  function by(P, id) { for (var i = 0; i < P.bandits.length; i++) if (P.bandits[i].id === id) return P.bandits[i]; return null; }
  function tone(who) { return ' style="--c:' + TONE[who] + '"'; }
  function nm(P, b) { return b.id === P.me ? "你" : esc(b.name); }
  function key(P) { return [P.step, P.round, P.stack ? P.stack.total + "." + P.stack.done : "", P.turn || "", P.mine || "", (P.hand || []).length, P.ask ? P.ask.hint : ""].join("|"); } // 局面有變就不同（同一個人連續出牌、連續選擇時也會變）
  function busy(P) { return !!sent && sent === key(P); }
  function go(P, a, d) { sent = key(P); U.send(a, d || {}); U.render(); }
  function btn(a, v, label, cls, dis) { return '<button type="button" class="hx-btn ' + (cls || "") + '" data-a="x.' + a + '" data-v="' + esc(v == null ? "" : v) + '"' + (dis ? " disabled" : "") + "><span>" + label + "</span></button>"; }
  function raw(a, label, cls) { return '<button type="button" class="hx-btn ' + (cls || "") + '" data-a="' + a + '"><span>' + label + "</span></button>"; }
  function sec(t, sub) { return '<div class="hx-sec"><span class="hx-plq"><i class="hx-star">★</i><b>' + t + '</b><i class="hx-star">★</i></span>' + (sub ? '<small class="hx-sub">' + sub + "</small>" : "") + "</div>"; }
  function top(P, phase) {
    return '<header class="hx-top">' + img("u-logo", "hx-logo") + (phase ? '<span class="hx-phase">' + phase + "</span>" : "") + (P.round ? '<span class="hx-rnd">回合<b>' + P.round + "</b>" + (phase ? "<small>" + phase + "</small>" : "") + "</span>" : "") +
      '<button type="button" class="hx-menu" data-a="x.sheet" data-v="menu">選單</button></header>';
  }

  // ── 火車現場 ──
  function token(P, b) { return '<span class="hx-tk' + (b.id === P.me ? " me" : "") + '"' + tone(b.who) + ' title="' + esc(P.who[b.who].n) + '">' + img("p-" + b.who) + "</span>"; }
  function loot(o) { return ["purse", "gem", "case"].filter(function (k) { return o && o[k]; }).map(function (k) { return '<span class="hx-lt">' + img("i-" + k) + "<b>" + o[k] + "</b></span>"; }).join(""); }
  function spot(P, i, roof, on) {
    var who = P.bandits.filter(function (b) { return b.car === i && !!b.roof === roof; }), car = P.train[i], law = !roof && P.marshal === i;
    var h = '<span class="hx-tks' + (who.length + (law ? 1 : 0) > 2 ? " many" : "") + '">' + who.map(function (b) { return token(P, b); }).join("") + (law ? '<span class="hx-tk law" title="警長">' + img("i-star") + "</span>" : "") + "</span>";
    if (roof) h += '<span class="hx-lts">' + loot(car.roof) + "</span>";
    var name = (i === P.train.length - 1 ? "火車頭" : i === 0 ? "車尾" : "第 " + (i + 1) + " 節車廂") + (roof ? "的車頂" : "的車廂內"), cls = "hx-spot " + (roof ? "roof" : "in");
    return on ? '<button type="button" class="' + cls + ' go" data-a="x.choose" data-v="' + esc(on) + '" aria-label="' + name + '">' + h + "</button>" : '<div class="' + cls + '" aria-label="' + name + '">' + h + "</div>";
  }
  function train(P) {
    var q = P.ask, n = P.train.length, ph = phone(), set = CAR[ph ? "ph" : "dk"], u = 0, cars = "";
    function pk(i, roof) { if (!q || !q.spots) return ""; for (var j = 0; j < q.spots.length; j++) if (q.spots[j].car === i && !!q.spots[j].roof === roof) return q.opts[j].v; return ""; }
    P.train.forEach(function (car, i) {
      var c = set[car.k]; u += c[1];
      cars += '<div class="hx-car k-' + car.k + '" style="--ar:' + c[1] + '">' + spot(P, i, true, pk(i, true)) + '<div class="hx-body">' + img(c[0], "hx-cimg") + spot(P, i, false, pk(i, false)) + "</div>" +
        '<div class="hx-under"><span class="hx-lts">' + loot(car.inside) + "</span></div></div>";
    });
    var wide = ph && u * 50 + 16 > innerWidth; // 車廂最矮 50px，再放不下就讓火車左右滑
    return '<section class="hx-train"><div class="hx-scene' + (wide ? " scroll" : "") + '" style="--u:' + u.toFixed(3) + '"><div class="hx-scroll"><div class="hx-line">' + cars + "</div></div></div></section>";
  }

  // ── 畫格 ──
  function where(P, e) { var loco = e.car === P.train.length - 1; return e.roof ? (loco ? "engroof" : "roof") : (loco ? "cab" : "coach"); }
  function panel(P, e, big) {
    var ev = e.act === "event", s = ev ? {} : SHOW[e.miss ? "miss" : e.act], a = ev ? null : by(P, e.by), t = e.target && by(P, e.target), w = where(P, e), h = "", lawShot = !ev && (e.act === "move" || e.act === "floor") && e.shot && !e.miss, duo = !ev && (s.b || lawShot);
    h += '<div class="hx-art at-' + w + '" style="background-image:url(' + A("bg-" + w) + ')">';
    if (s.fx === "fx-speed" || s.fx === "fx-dust") h += img(s.fx, "hx-fx back");
    if (ev) h += '<i class="hx-shd a solo"></i>' + img("law-walk", "hx-sp a solo law");
    else h += '<i class="hx-shd a' + (duo ? "" : " solo") + '"></i>' + img(a.who + "-" + s.a, "hx-sp a" + (duo ? "" : " solo"));
    if (s.b === "law") h += '<i class="hx-shd b"></i>' + img(e.shot ? "law-shoot" : "law-walk", "hx-sp b flip law"); // 沒有人中槍時，警長只是走進這一節（踹門那張圖的門會立在車廂中間，看不懂，不用）
    else if (s.b && t) h += '<i class="hx-shd b"></i>' + img(t.who + "-" + s.b, "hx-sp b flip");
    else if (lawShot) h += '<i class="hx-shd b"></i>' + img("law-shoot", "hx-sp b flip law") + '<span class="hx-fx burst law">' + img("fx-burst") + '</span><span class="hx-word w-shoot law">砰！</span>'; // 走進警長那一節：警長開槍
    if (s.fx === "fx-burst") h += '<span class="hx-fx burst">' + img("fx-burst") + "</span>";
    if (s.word && !e.miss) h += '<span class="hx-word w-' + e.act + '">' + s.word + "</span>";
    if (e.got) h += '<span class="hx-got">' + img("fx-talk") + img("i-" + e.got, "it") + "</span>";
    h += "</div>";
    var label = ev ? "回合結束" : P.acts[e.act] + (e.miss ? "落空" : "");
    if (big) h += '<span class="hx-tag' + (label.length > 2 ? " long" : "") + '">' + img("u-burst") + "<span>" + (ev ? "" : "<b>" + e.n + "</b>") + "<em>" + label + '</em></span></span><p class="hx-cap">' + esc(e.text) + "</p>";
    else h += '<span class="hx-no">' + (ev ? "★" : e.n) + "</span>";
    return '<article class="hx-pn' + (big ? " big" : "") + '">' + h + "</article>";
  }
  function scene(P) {
    var now = P.page[P.page.length - 1], asking = !!P.ask, big = !!now && !asking, old = (big ? P.page.slice(0, -1) : P.page).slice().reverse(); // 需要選擇時把大畫格收起來，選項才會留在第一個畫面；前面的畫格由新到舊排
    var wait = P.asking && !P.ask ? "等待 " + nm(P, by(P, P.asking.by)) + " 選擇" : P.step === "event" ? "本回合的行動牌都執行完了" : "已執行 " + P.stack.done + " 張牌，共 " + P.stack.total + " 張";
    return '<section class="hx-block hx-scenebox' + (big ? "" : " asking") + '">' + sec("劫案現場", wait) + '<div class="hx-stage">' + (big ? panel(P, now, true) : "") +
      '<div class="hx-thumbs">' + old.map(function (e) { return panel(P, e, false); }).join("") + "</div></div>" + (!now && !asking ? '<p class="hx-note">行動牌即將開始執行。</p>' : "") + "</section>";
  }

  // ── 需要選擇 ──
  function ask(P) {
    var q = P.ask;
    return '<section class="hx-ask"><h2 class="hx-askh">' + img("u-hat") + "輪到你：" + P.acts[q.act] + '</h2><p class="hx-hint">' + esc(q.hint) + (q.spots ? "可以直接點上面的火車。" : "") + "</p>" + U.timerBar() + '<div class="hx-opts">' +
      q.opts.map(function (o) { return '<button type="button" class="hx-opt" data-a="x.choose" data-v="' + esc(o.v) + '">' + (o.who ? '<span class="hx-tk"' + tone(o.who) + ">" + img("p-" + o.who) + "</span>" : o.it ? img("i-" + o.it, "hx-oi") : "") + "<span><b>" + esc(o.t) + "</b>" + (o.sub ? "<small>" + esc(o.sub) + "</small>" : "") + "</span></button>"; }).join("") +
      "</div></section>";
  }

  // ── 通緝榜、接下來出手、本回合路線 ──
  function wanted(P) {
    return '<section class="hx-block">' + sec("通緝榜") + '<div class="hx-wanted' + (P.bandits.length > 4 ? " many" : "") + '">' + P.bandits.map(function (b) {
      return '<div class="hx-wp' + (b.id === P.me ? " me" : "") + (b.id === P.turn ? " turn" : "") + '"' + tone(b.who) + ">" + img("u-poster", "hx-wbg") + '<span class="hx-wi">' + img("p-" + b.who) + "<em>" + P.who[b.who].n + "</em></span>" + (b.id === P.first ? '<i class="hx-first" title="起始玩家">' + img("u-hat") + "</i>" : "") +
        '<b class="hx-wn">' + nm(P, b) + '</b><span class="hx-st">' + img("i-purse") + "<i>" + b.loot + "</i>" + img("i-bullet") + "<i>" + b.bullets + "</i></span></div>";
    }).join("") + '</div><p class="hx-note">錢袋旁是手上的贓物數量，子彈旁是還沒打出去的子彈；戴帽子的是起始玩家。</p></section>';
  }
  function queue(P) {
    var q = P.stack.next || [], left = P.stack.total - P.stack.done;
    if (P.step === "event" || left <= 0) return "";
    return '<section class="hx-block">' + sec("接下來出手", "還有 " + left + " 張牌") + '<div class="hx-qr">' +
      q.map(function (c) { var b = by(P, c.by); return '<span class="hx-qc">' + img("back") + '<span class="hx-tk"' + tone(b.who) + ">" + img("p-" + b.who) + "</span></span>"; }).join("") + "</div></section>";
  }
  function ticket(P) {
    var rc = P.roundCard;
    return '<section class="hx-block hx-tkt"><div class="hx-ticket">' + img("u-ticket", "hx-tbg") + '<div class="hx-stub"><small>回合</small><b>' + P.round + "</b><small>共 " + P.rounds + '</small></div><div class="hx-tbody"><h2 class="hx-th">本回合路線<small>' + esc(rc.name) + '</small></h2><div class="hx-turns">' +
      rc.turns.map(function (t, i) { return '<span class="hx-turn' + (i === rc.at ? " now" : "") + '" title="' + TURN_D[t] + '">' + img("u-t-" + t) + "<em>" + TURN[t] + "</em></span>"; }).join("") + "</div>" +
      (rc.at >= 0 ? '<p class="hx-ev now">這一次：' + TURN[rc.turns[rc.at]] + "，" + TURN_D[rc.turns[rc.at]] + "。</p>" : "") + '<p class="hx-ev"><b>回合結束時</b>' + (rc.event ? esc(rc.event) : "沒有事件。") + "</p></div></div></section>";
  }

  // ── 謀劃階段：桌上的牌、我的手牌 ──
  function card(P, a, o) {
    o = o || {}; var back = !a || a === "bullet" && o.pile;
    var face = !a ? img("back", "hx-cb") : a === "bullet" ? img("u-bullet", "hx-cb") + '<b class="hx-cn2">子彈卡</b>' : img("u-card", "hx-cb") + img("a-" + a, "hx-ca") + '<b class="hx-cn2">' + P.acts[a] + "</b>" + (o.text ? '<small class="hx-cd">' + ACT_D[a] + "</small>" : "");
    var who = o.by ? '<span class="hx-tk"' + tone(by(P, o.by).who) + ">" + img("p-" + by(P, o.by).who) + "</span>" : "";
    if (o.id) return '<button type="button" class="hx-card' + (o.on ? " on" : "") + (a === "bullet" ? " dead" : "") + '" data-a="x.card" data-v="' + esc(o.id) + '"' + (a === "bullet" ? ' aria-disabled="true"' : "") + ">" + face + "</button>";
    return '<span class="hx-card' + (back ? " down" : "") + '">' + face + who + "</span>";
  }
  function plan(P) {
    var cur = by(P, P.turn), mine = P.myTurn, t = P.roundCard.turns[P.roundCard.at], me = by(P, P.me), hand = P.hand || [], pick = null;
    hand.forEach(function (c) { if (c.id === sel) pick = c; });
    var bullet = pick && pick.a === "bullet", plays = P.myPlays || [];
    var mineLine = me ? '<p class="hx-myline"><span>你在<b>' + esc(P.myAt || "") + "</b></span><span>這回合已出：" + (plays.length ? plays.map(function (x) { return "<b>" + P.acts[x.a] + (x.down ? "（蓋）" : "") + "</b>"; }).join(" → ") : "還沒出牌") + "</span></p>" : "";
    var pile = '<div class="hx-pile"><span class="hx-deck">' + img("back") + "<b>" + P.stack.total + "</b></span>" + (P.stack.top.length ? P.stack.top.map(function (c) { return card(P, c.a, { by: c.by }); }).join("") : '<p class="hx-note">桌上還沒有牌。</p>') + "</div>";
    var out = { main: '<section class="hx-block hx-pilebox">' + sec("謀劃階段", mine ? "輪到你出牌（" + TURN[t] + "：" + TURN_D[t] + "）" : "等待 " + nm(P, cur) + " 出牌") + mineLine + pile + "</section>", ctrl: "" };
    if (!me) return out;
    var ph = phone(), loot = "我的贓物：" + (P.myLoot || []).reduce(function (s, x) { return s + x.v; }, 0) + " 元" + ((P.myLoot || []).length ? "（" + P.myLoot.map(function (x) { return ({ purse: "錢袋", gem: "寶石", "case": "手提箱" })[x.k] + " " + x.v; }).join("、") + "）" : "");
    var cards = '<div class="hx-hand" style="--n:' + Math.max(2, hand.length) + '">' + hand.map(function (c) { return card(P, c.a, { id: c.id, on: c.id === sel }); }).join("") + "</div>";
    var desc = '<div class="hx-desc"><p class="hx-pickd">' + (pick ? "<b>" + (bullet ? "子彈卡" : P.acts[pick.a]) + "</b>" + ACT_D[pick.a] : mine ? "點一張牌，看看它能做什麼；決定了再按「打出這張牌」。" : "還沒輪到你，可以先點手牌看功能。") + '</p><button type="button" class="hx-help" data-a="x.sheet" data-v="cards">牌的功能</button></div>';
    var chk = mine && P.canDown ? '<button type="button" class="hx-chk' + (down ? " on" : "") + '" data-a="x.down" aria-pressed="' + down + '"><i></i><span>蓋著出這張牌<small>夜鴞每回合第一次出牌可以蓋著</small></span></button>' : "";
    var acts = '<div class="hx-acts">' + btn("play", "", "打出這張牌", "red", !mine || !pick || bullet || busy(P)) + btn("draw", "", "改抽三張牌", "", !mine || !P.canDraw || busy(P)) + "</div>";
    if (ph) out.main += '<section class="hx-block hx-mine' + (mine ? " go" : "") + '">' + (mine ? U.timerBar() : "") + cards + chk + '<div class="hx-bar">' + desc + acts + '</div><p class="hx-note">牌庫還有 ' + me.deck + " 張・" + loot + "</p></section>"; // 手機：選到的牌的說明和出牌按鈕一起固定在畫面下方
    else { // 電腦：手牌在左下，出牌按鈕在右下（照設計稿），整頁不用捲動
      out.main += '<section class="hx-block hx-mine' + (mine ? " go" : "") + '">' + (mine ? U.timerBar() : "") + cards + desc + "</section>";
      out.ctrl = '<section class="hx-block hx-ctrl">' + chk + acts + '<p class="hx-note">牌庫還有 ' + me.deck + " 張・" + loot + "</p></section>";
    }
    return out;
  }

  // ── 選擇盜匪 ──
  function pickView(P) {
    var mine = P.mine, on = mine || pickWho, taken = {};
    P.pick.forEach(function (c) { if (c.by) taken[c.who] = c; });
    return '<div class="hsx hx-app hx-pickpg ' + (phone() ? "ph" : "dk") + '">' + top(P, "") + '<h1 class="hx-ribbon"><span>選擇你的盜匪</span></h1>' + (mine ? "" : U.timerBar()) + '<div class="hx-chars">' + P.pick.map(function (c) {
      var t = taken[c.who], me = t && t.by === P.me;
      return '<button type="button" class="hx-char' + (on === c.who ? " on" : "") + (t && !me ? " taken" : "") + '" data-a="x.who" data-v="' + c.who + '"' + (t || mine ? " disabled" : "") + tone(c.who) + ">" + img("full-" + c.who, "hx-full") +
        '<span class="hx-chn"><b>' + P.who[c.who].n + "</b><small>" + P.who[c.who].d + "</small></span>" + (t ? '<i class="hx-stamp">' + (me ? "你" : "已選") + "</i>" + (me ? "" : '<em class="hx-by">' + esc(t.name) + "</em>") : "") + "</button>";
    }).join("") + '</div><div class="hx-acts one">' + (mine ? '<p class="hx-note">你選擇了' + P.who[mine].n + "，等待其他玩家選擇。</p>" : btn("pick", "", "確認", "red big", !pickWho || !!taken[pickWho] || busy(P))) + "</div></div>";
  }

  // ── 遊戲結束 ──
  function endView(P) {
    var f = P.final, w = f.rank[0], s = S(), host = s.hostId === s.me;
    return '<div class="hsx hx-app hx-endpg ' + (phone() ? "ph" : "dk") + '">' + top(P, "") + '<h1 class="hx-ribbon"><span>劫案落幕</span></h1><div class="hx-endcols"><div class="hx-hero"' + tone(w.who) + ">" + img("full-" + w.who, "hx-full") + (w.gun ? '<span class="hx-medal">' + img("i-medal") + "<b>神槍手</b></span>" : "") +
      '<p class="hx-win"><b>' + f.winners.map(esc).join("、") + "</b>獲勝，贓物總額 " + w.score + ' 元</p></div><ol class="hx-rank">' + f.rank.map(function (r, i) {
        return '<li class="' + (r.id === P.me ? "me" : "") + '"><b class="hx-rk">' + (i + 1) + '</b><span class="hx-tk"' + tone(r.who) + ">" + img("p-" + r.who) + '</span><span class="hx-rn"><b>' + (r.id === P.me ? "你" : esc(r.name)) + "</b><small>" + P.who[r.who].n + "・中彈 " + r.hits + " 次" + (r.gun ? "・神槍手 +1000" : "") + '</small></span><span class="hx-rl">' + loot(r.loot) + '</span><b class="hx-rs">' + r.score + "<small>元</small></b></li>";
      }).join("") + '</ol></div><div class="hx-acts">' + (host ? raw("again", "再玩一局", "red") + raw("restart", "回到遊戲櫃", "blue") : '<p class="hx-note">等待房主開始下一局。</p>' + btn("sheet", "leave", "離開房間", "")) + "</div></div>";
  }

  // ── 選單、規則、紀錄 ──
  function sheetHtml(P) {
    if (!sheet) return "";
    var s = S(), R = (window.MK_RULES || {}).heist || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; }, t, b, host = s.hostId === s.me && s.status === "playing", close = btn("sheet", "", "取消", "");
    if (sheet === "rules") { t = "遊戲規則"; b = "<p>" + esc(R.intro || "") + "</p><h4>遊戲流程</h4><ol>" + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul>" + (R.tips ? "<h4>補充說明</h4><ul>" + R.tips.map(li).join("") + "</ul>" : "") +
      '<h4>盜匪的能力</h4><ul class="hx-wl">' + Object.keys(P.who).map(function (w) { return '<li><span class="hx-tk"' + tone(w) + ">" + img("p-" + w) + "</span><div><b>" + P.who[w].n + "</b><p>" + P.who[w].d + "</p></div></li>"; }).join("") + "</ul>"; }
    else if (sheet === "cards") { t = "牌的功能"; b = "<p>謀劃階段大家輪流出牌，先不執行。牌都出完以後，才照出牌的順序一張一張執行，所以輪到你的牌時，火車上的情況可能已經變了。</p>" +
      '<ul class="hx-cl">' + ACT_ORDER.map(function (a) { return "<li>" + img("a-" + a) + "<div><b>" + P.acts[a] + "</b><p>" + ACT_D[a] + "</p></div></li>"; }).join("") + "<li>" + img("i-bullet") + "<div><b>子彈卡</b><p>" + ACT_D.bullet + "</p></div></li></ul>" +
      "<h4>本回合路線上的記號</h4><ul><li>一般：正面出牌，大家看得到。</li><li>隧道：蓋著出牌，別人看不到。</li><li>加速：每個人連出兩張。</li><li>逆向：反方向輪流出牌。</li></ul><p>不想出牌時，可以改抽三張牌。</p>" + '<div class="hx-acts">' + btn("sheet", "", "知道了", "red") + "</div>"; }
    else if (sheet === "log") { t = "對局紀錄"; b = '<ol class="hx-lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>"; }
    else if (sheet === "abort") { t = "結束本局？"; b = '<p>所有玩家將返回房間，本局不計分。</p><div class="hx-acts">' + close + raw("abortYes", "結束", "red") + "</div>"; }
    else if (sheet === "leave") { t = "離開房間？"; b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="hx-acts">' + close + raw("leaveYes", "離開", "red") + "</div>"; }
    else { t = "選單"; b = '<p class="hx-rm">房號 <b>' + esc(s.code) + '</b></p><div class="hx-vl">' + U.vol() + '</div><div class="hx-acts col">' + btn("sheet", "rules", "遊戲規則", "") + btn("sheet", "cards", "牌的功能", "") + btn("sheet", "log", "對局紀錄", "") + (host ? btn("sheet", "abort", "結束本局", "") : "") + btn("sheet", "leave", "離開房間", "") + "</div>"; }
    return '<div class="hx-dim" data-a="x.sheet" data-v=""></div><div class="hsx hx-dlg" role="dialog" aria-modal="true" aria-label="' + t + '"><header><h2>' + t + '</h2><button type="button" class="hx-x" data-a="x.sheet" data-v="" aria-label="關閉">✕</button></header><div class="hx-db">' + b + "</div></div>";
  }

  function playView(P) {
    var planning = P.step === "plan", phase = planning ? "謀劃階段" : P.step === "event" ? "回合結束" : "行動階段";
    var pl = planning ? plan(P) : null, main = pl ? pl.main : (P.ask ? ask(P) : "") + scene(P);
    var side = !pl ? wanted(P) + queue(P) + ticket(P) : phone() ? ticket(P) + wanted(P) : wanted(P) + ticket(P) + pl.ctrl;
    return '<div class="hsx hx-app ' + (phone() ? "ph" : "dk") + (planning ? " planning" : "") + '">' + top(P, phase) + train(P) + '<div class="hx-cols"><div class="hx-main">' + main + '</div><aside class="hx-side">' + side + "</aside></div></div>";
  }

  V.heist = {
    cls: "hsx-on", theme: "#3a2114", reset: reset,
    full: function (P) { return !!P && P.kind === "heist"; },
    view: function (P) {
      U = window.MK_UI;
      if (sent && sent !== key(P)) sent = "";
      if (P.step !== "plan") { sel = null; down = false; }
      else if (!sheet && P.hand && !seen()) { sheet = "cards"; markSeen(); } // 第一次進到謀劃階段，先把「牌的功能」打開一次（每台裝置一次）
      return (P.step === "pick" ? pickView(P) : P.step === "over" || S().status === "ended" && P.final ? endView(P) : playView(P)) + sheetHtml(P);
    },
    click: function (a, v) {
      U = window.MK_UI; var P = S().party;
      if (a === "sheet") { sheet = v || ""; return U.render(); }
      if (!P || busy(P)) return;
      if (a === "who") { pickWho = v; return U.render(); }
      if (a === "pick") return pickWho && go(P, "pick", { who: pickWho });
      if (a === "card") { var c = (P.hand || []).filter(function (x) { return x.id === v; })[0]; if (!c) return; sel = sel === v ? null : v; return U.render(); } // 子彈卡也可以點來看說明，只是不能打出
      if (a === "down") { down = !down; return U.render(); }
      if (a === "play") { if (!sel || (P.hand || []).some(function (x) { return x.id === sel && x.a === "bullet"; })) return; var id = sel, d = down; sel = null; down = false; return go(P, "play", { id: id, down: d ? 1 : 0 }); }
      if (a === "draw") return go(P, "draw");
      if (a === "choose") return go(P, "choose", { v: v });
    },
  };
  addEventListener("resize", function () { if (U && document.querySelector(".hx-app")) U.render(); });
})();
