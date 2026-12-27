// 柯爾特快車：行動階段的整頁畫面，照介面設計稿（美術包 01_ActionMobile、02_ActionDesktop）做
// 整頁是深色木板。由上到下：標題列（標題字、回合牌、選單）、火車現場（荒野全景上的一列看得到內部的車廂，車尾在左、火車頭在右）、
// 「劫案現場」（每執行一張行動牌多一格畫面，大格下面壓著黃色旁白框，再下面一排是前面的畫格）、「通緝榜」（每位盜匪一張懸賞單）、「接下來出手」（疊開的牌背）、「本回合路線」（車票）
// 畫面上的文字不直接寫「漫畫」。需要選擇時（打誰、拿哪個贓物、走到哪一節），在火車現場上直接點，或按下面列出的木牌按鈕
// 圖片：tools/heist_art.py 切角色、場景、物件（<盜匪>-<姿勢>、law-、p-、bg-、i-、fx-、back）；tools/heist_ui.py 切介面素材（u- 開頭）
(function () {
  var V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var WHO = { owl: "夜鴞", dandy: "公子", swallow: "小燕", iron: "鐵山", mane: "紅鬃", prof: "教授" };
  var TONE = { owl: "#2f4fa8", dandy: "#f4ead0", swallow: "#3f9a3c", iron: "#9a5a2c", mane: "#d8362b", prof: "#8a3fa0" };
  var ACT = { move: "移動", floor: "換層", rob: "搶奪", shoot: "開槍", punch: "拳擊", law: "警長" };
  var TURN = { std: "一般", tunnel: "隧道", speed: "加速", back: "逆向" };
  // 每種行動在畫格裡怎麼演：出手的人用哪個姿勢、對方用哪個姿勢、效果框和狀聲字
  var SHOW = {
    move: { a: "run", fx: "fx-speed", word: "咻！" }, floor: { a: "climb" }, rob: { a: "rob" },
    shoot: { a: "shoot", b: "hit", fx: "fx-burst", word: "砰！" }, punch: { a: "punch", b: "punched", fx: "fx-burst", word: "碰！" },
    law: { a: "call", b: "law", word: "嗶——" }, miss: { a: "miss", fx: "fx-dust" },
  };
  // 車廂圖的寬高比（tools/heist_ui.py 切出來的尺寸）：手機用短車廂，電腦用完整的車廂
  var CAR = { ph: { bag: ["u-car-bag-s", 1.29], coach: ["u-car-coach-s", 1.447], loco: ["u-car-loco", 2.077] }, dk: { bag: ["u-car-bag", 1.697], coach: ["u-car-coach", 1.997], loco: ["u-car-loco", 2.077] } };
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function A(n) { return (window.HX_BASE || "") + "heist/img/" + n + ".webp?v=@@HEIST_V@@"; }
  function img(n, cls) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">'; }
  function phone() { return !(innerWidth >= 1100 && innerHeight >= 600); } // 和 heist.css 的分界一致
  function by(P, id) { for (var i = 0; i < P.bandits.length; i++) if (P.bandits[i].id === id) return P.bandits[i]; return null; }
  function tone(who) { return ' style="--c:' + TONE[who] + '"'; }
  function sec(t, sub) { return '<div class="hx-sec"><span class="hx-plq"><i class="hx-star">★</i><b>' + t + '</b><i class="hx-star">★</i></span>' + (sub ? '<small class="hx-sub">' + sub + "</small>" : "") + "</div>"; }

  // ── 火車現場 ──
  function token(P, b) { return '<span class="hx-tk' + (b.id === P.me ? " me" : "") + '"' + tone(b.who) + ' title="' + esc(WHO[b.who]) + '">' + img("p-" + b.who) + "</span>"; }
  function loot(o) {
    return ["purse", "gem", "case"].filter(function (k) { return o && o[k]; }).map(function (k) { return '<span class="hx-lt">' + img("i-" + k) + "<b>" + o[k] + "</b></span>"; }).join("");
  }
  function spot(P, i, roof, on) {
    var who = P.bandits.filter(function (b) { return b.car === i && !!b.roof === roof; }), car = P.train[i];
    var h = '<span class="hx-tks' + (who.length + (!roof && P.marshal === i ? 1 : 0) > 2 ? " many" : "") + '">' + who.map(function (b) { return token(P, b); }).join("") + (!roof && P.marshal === i ? '<span class="hx-tk law">' + img("i-star") + "</span>" : "") + "</span>";
    if (roof) h += '<span class="hx-lts">' + loot(car.roof) + "</span>";
    var name = (i === P.train.length - 1 ? "火車頭" : i === 0 ? "車尾" : "第 " + (i + 1) + " 節車廂") + (roof ? "的車頂" : "的車廂內"), cls = "hx-spot " + (roof ? "roof" : "in");
    return on ? '<button class="' + cls + ' go" data-a="hxPick" data-v="' + i + (roof ? "r" : "i") + '" aria-label="' + name + '">' + h + "</button>" : '<div class="' + cls + '" aria-label="' + name + '">' + h + "</div>";
  }
  function train(P) {
    var picks = (P.ask && P.ask.spots) || [], n = P.train.length, ph = phone(), set = CAR[ph ? "ph" : "dk"], u = 0, cars = "";
    function pk(i, roof) { for (var j = 0; j < picks.length; j++) if (picks[j].car === i && !!picks[j].roof === roof) return true; return false; }
    P.train.forEach(function (car, i) {
      var c = set[car.k]; u += c[1];
      cars += '<div class="hx-car k-' + car.k + '" style="--ar:' + c[1] + '">' + spot(P, i, true, pk(i, true)) + '<div class="hx-body">' + img(c[0], "hx-cimg") + spot(P, i, false, pk(i, false)) + "</div>" +
        '<div class="hx-under"><span class="hx-lts">' + loot(car.inside) + '</span><span class="hx-cn">' + (i === n - 1 ? "火車頭" : i === 0 ? "車尾" : "第 " + (i + 1) + " 節") + "</span></div></div>";
    });
    var wide = ph && u * 50 + 16 > innerWidth; // 車廂最矮 50px，再放不下就讓火車左右滑
    return '<section class="hx-train"><div class="hx-scene' + (wide ? " scroll" : "") + '" style="--u:' + u.toFixed(3) + '"><div class="hx-scroll"><div class="hx-line">' + cars + "</div></div></div></section>";
  }

  // ── 畫格 ──
  function where(P, e) { var loco = e.car === P.train.length - 1; return e.roof ? (loco ? "engroof" : "roof") : (loco ? "cab" : "coach"); }
  function panel(P, e, big) {
    var s = SHOW[e.miss ? "miss" : e.act], a = by(P, e.by), t = e.target && by(P, e.target), w = where(P, e), h = "";
    h += '<div class="hx-art at-' + w + '" style="background-image:url(' + A("bg-" + w) + ')">';
    if (s.fx === "fx-speed" || s.fx === "fx-dust") h += img(s.fx, "hx-fx back");
    h += '<i class="hx-shd a' + (s.b ? "" : " solo") + '"></i>' + img(a.who + "-" + s.a, "hx-sp a" + (s.b ? "" : " solo"));
    if (s.b === "law") h += '<i class="hx-shd b"></i>' + img(e.shot ? "law-shoot" : "law-kick", "hx-sp b flip");
    else if (s.b && t) h += '<i class="hx-shd b"></i>' + img(t.who + "-" + s.b, "hx-sp b flip");
    if (s.fx === "fx-burst") h += '<span class="hx-fx burst">' + img("fx-burst") + "</span>";
    if (s.word && !e.miss) h += '<span class="hx-word w-' + e.act + '">' + s.word + "</span>";
    if (e.got) h += '<span class="hx-got">' + img("fx-talk") + img("i-" + e.got, "it") + "</span>";
    h += "</div>";
    if (big) h += '<span class="hx-tag' + (e.miss ? " long" : "") + '">' + img("u-burst") + "<span><b>" + e.n + "</b><em>" + ACT[e.act] + (e.miss ? "落空" : "") + '</em></span></span><p class="hx-cap">' + esc(e.text) + "</p>";
    else h += '<span class="hx-no">' + e.n + "</span>";
    return '<article class="hx-pn' + (big ? " big" : "") + '">' + h + "</article>";
  }
  function scene(P) {
    var old = (P.ask ? P.page : P.page.slice(0, -1)).slice().reverse(), now = P.page[P.page.length - 1]; // 前面的畫格由新到舊排，最新的在最左邊
    return '<section class="hx-block hx-scenebox' + (P.ask ? " asking" : "") + '">' + sec("劫案現場", "已執行 " + P.stack.done + " 張牌，共 " + P.stack.total + " 張") + '<div class="hx-stage">' + (P.ask ? "" : panel(P, now, true)) +
      '<div class="hx-thumbs">' + old.map(function (e) { return panel(P, e, false); }).join("") + "</div></div></section>";
  }

  // ── 需要選擇 ──
  function ask(P) {
    var q = P.ask;
    return '<section class="hx-ask"><h2 class="hx-askh">' + img("u-hat") + "輪到你：" + ACT[q.act] + '</h2><p class="hx-hint">' + esc(q.hint) + '</p><div class="hx-opts">' +
      q.opts.map(function (o) { return '<button class="hx-opt" data-a="hxPick" data-v="' + esc(o.v) + '">' + (o.who ? '<span class="hx-tk"' + tone(o.who) + ">" + img("p-" + o.who) + "</span>" : o.it ? img("i-" + o.it, "hx-oi") : "") + "<span><b>" + esc(o.t) + "</b>" + (o.sub ? "<small>" + esc(o.sub) + "</small>" : "") + "</span></button>"; }).join("") +
      "</div></section>";
  }

  // ── 通緝榜、接下來出手、本回合路線 ──
  function wanted(P) {
    return '<section class="hx-block">' + sec("通緝榜") + '<div class="hx-wanted' + (P.bandits.length > 4 ? " many" : "") + '">' + P.bandits.map(function (b) {
      return '<div class="hx-wp' + (b.id === P.me ? " me" : "") + '"' + tone(b.who) + ">" + img("u-poster", "hx-wbg") + '<span class="hx-wi">' + img("p-" + b.who) + "<em>" + WHO[b.who] + '</em></span><b class="hx-wn">' + (b.id === P.me ? "你" : esc(b.name)) + '</b><span class="hx-st">' + img("i-purse") + "<i>" + b.loot + "</i>" + img("i-bullet") + "<i>" + b.bullets + "</i></span></div>";
    }).join("") + '</div><p class="hx-note">錢袋旁是手上的贓物數量，子彈旁是還沒打出去的子彈。</p></section>';
  }
  function queue(P) {
    var q = P.stack.next || [], left = P.stack.total - P.stack.done;
    return '<section class="hx-block">' + sec("接下來出手", "還有 " + left + " 張牌") + '<div class="hx-qr">' +
      q.map(function (c) { var b = by(P, c.by); return '<span class="hx-qc">' + img("back") + '<span class="hx-tk"' + tone(b.who) + ">" + img("p-" + b.who) + "</span></span>"; }).join("") + "</div></section>";
  }
  function ticket(P) {
    var rc = P.roundCard;
    return '<section class="hx-block"><div class="hx-ticket">' + img("u-ticket", "hx-tbg") + '<div class="hx-stub"><small>回合</small><b>' + P.round + "</b><small>共 " + P.rounds + '</small></div><div class="hx-tbody"><h2 class="hx-th">本回合路線</h2><div class="hx-turns">' +
      rc.turns.map(function (t, i) { return '<span class="hx-turn' + (t !== "std" ? " sp" : "") + '">' + img("u-t-" + t) + "<em>" + TURN[t] + "</em></span>"; }).join("") + "</div>" +
      (rc.event ? '<p class="hx-ev"><b>到站時</b>' + esc(rc.event) + "</p>" : "") + "</div></div></section>";
  }

  function view(P) {
    var top = '<header class="hx-top">' + img("u-logo", "hx-logo") + '<span class="hx-phase">行動階段</span><span class="hx-rnd">回合<b>' + P.round + '</b><small>行動階段</small></span><button class="hx-menu" data-a="hxMenu">選單</button></header>';
    return '<div class="hsx hx-app ' + (phone() ? "ph" : "dk") + '">' + top + train(P) + '<div class="hx-cols"><div class="hx-main">' + (P.ask ? ask(P) : "") + scene(P) + '</div><aside class="hx-side">' + wanted(P) + queue(P) + ticket(P) + "</aside></div></div>";
  }

  V.heist = { view: view, WHO: WHO, TONE: TONE };
})();
