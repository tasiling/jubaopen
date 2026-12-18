// 古堡庸醫：遊戲畫面（深靛藍羊皮紙、琥珀藥水、彩繪花窗）。主程式 app.js 透過 MK_VIEWS.quacks 呼叫，從開場到最終排名都是自己的整頁畫面
// 版面：desk 電腦（以 1280×720 為準等比例縮放）、wide 橫放的平板和手機（鍋在左、操作在右）、phone 直放（鍋在上、操作在下）。
// 鍋面：電腦和橫放用等距螺旋，直放用花瓣迴旋，位置在 data.js。第 0 格是鍋心的水滴，1～53 格沿著連線排。
// 規則、倒數、權限都以房主的遊戲引擎為準，這裡只負責顯示和送出動作
(function () {
  var U = null, K = window.MK_QUACKS, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var sheet = "", back = "", sel = [], key = "", sent = "", sentN = 0, gid = "", scr = {}, loaded = false, bang = 0, wasB = false; // 畫面狀態，只留在自己的裝置上
  var LAST = K.lay.d.length - 1;
  var DOCS = ["hare", "fox", "owl", "badger", "cat", "hedgehog"]; // 六位動物醫生：兔子、狐狸、貓頭鷹、獾、黑貓、刺蝟
  function esc(x) { return U.esc(x); }
  function S() { return U.S(); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  function off(id) { var p = ply(id); return p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function nm(id) { return id === S().me ? "我" : U.N(id); }
  function A(n) { return "quacks/img/" + n + (n === "cap" ? ".svg" : ".webp") + "?v=@@QUACKS_V@@"; }
  function img(n, cls, st) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false"' + (st ? ' style="' + st + '"' : "") + ">"; }
  function layout() { var w = innerWidth, h = innerHeight; return w >= 1120 && h >= 600 ? "desk" : w >= 680 && w > h * 1.15 ? "wide" : "phone"; }
  function names(ids) { return ids.map(function (id) { return U.N(id); }).join("、"); }
  function num(x) { return '<b class="n">' + x + "</b>"; }
  function seat(P, id) { // 每一局從六位醫生裡輪流分配，同一局大家看到的一樣（照座位順序，起點由這一局的編號決定）
    var g = String(S().gid || S().code || ""), h = 0; for (var i = 0; i < g.length; i++) h = (h * 31 + g.charCodeAt(i)) >>> 0;
    return DOCS[(h + Math.max(0, P.order.indexOf(id))) % DOCS.length];
  }

  // ── 小零件 ──
  var IC = { close: "M6 6l12 12M18 6L6 18", ok: "M4.5 12.5l5 5L19.5 7", vol: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" };
  function ic(n) { return '<svg class="qi" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  var STAR4 = '<svg class="s4" viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10Q1.4-1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4-10 0Q-1.4-1.4 0-10Z" fill="currentColor"/></svg>';
  var SCROLL = '<svg class="sc2" viewBox="0 0 30 14" aria-hidden="true"><path d="M2 9C5 2 10 2 11 6S8 11 7 8M28 5C25 12 20 12 19 8S22 3 23 6M11 7H19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  function chip(c, cls) { return '<span class="qm qc-' + c.charAt(0) + " " + (cls || "") + '" aria-hidden="true">' + img("chip-" + c.charAt(0)) + "<b>" + c.charAt(1) + "</b></span>"; }
  function cname(P, c) { return P.col[c.charAt(0)] + " " + c.charAt(1); }
  function bn(kind, label, attrs, icon, cls) { return '<button type="button" class="bn ' + kind + " " + (cls || "") + '" ' + attrs + ">" + (icon ? img(icon, "ico") : "") + "<span>" + label + "</span></button>"; }
  function btn(label, attrs, cls) { return '<button type="button" class="sb ' + (cls || "") + '" ' + attrs + ">" + label + "</button>"; }
  function face(P, id, cls) { return img("portraits/" + seat(P, id), "fc " + (cls || "")); }
  function burnt(P, id) { var p = P.players[id], R = P.step !== "brew" && P.result && P.result[id]; return R ? R.boom : p.boom; }
  function rule(cls) { return '<i class="rl ' + (cls || "") + '" aria-hidden="true"></i>'; }

  // ── 算出目前位置（只用引擎給的資料）──
  function at(p) { return p.pot.length ? p.pot[p.pot.length - 1].at : p.start; }
  function next(p) { return Math.min(LAST, at(p) + 1); }
  function fort(P) { var i = (P.fortune || "").indexOf("："); return i < 0 ? { n: P.fortune || "", d: "" } : { n: P.fortune.slice(0, i), d: P.fortune.slice(i + 1) }; }
  function gain(P, p) { // 現在停手可以拿到什麼
    var c = P.pot[next(p)], bonus = /多 2 枚金幣/.test(P.fortune || "") ? 2 : 0;
    return { coin: c.coin + bonus, bonus: bonus, vp: c.vp, ruby: c.ruby };
  }
  function brewing(P) { var p = P.players[S().me]; return P.step === "brew" && S().status === "playing" && P.me && p && !p.done; }

  // ── 鍋子：底圖是空鍋，連線、格框、數字、籌碼都是向量（格框在 data.js 的 defs，只放一次進頁面）──
  function shape(P, i) { return i === LAST ? "qce" : P.pot[i].ruby ? "qcr" : i < 15 ? "qc4" : i < 30 ? "qc8" : "qc10"; }
  function potKind(o) { return o.lay || (layout() === "phone" ? "p" : "d"); }
  function pot(P, id, o) {
    o = o || {};
    var p = P.players[id], lk = potKind(o), Ls = K.lay[lk], big = o.big && lk === "d", sc = lk === "p" ? 1.16 : big ? 1.18 : 1, fs = lk === "p" ? 31 : big ? 33 : 22.5;
    var nx = next(p), taken = {}, cells = "", s = "", i, L, rb = "", t = function (x, y) { return 'transform="translate(' + x + " " + y + (sc !== 1 ? ") scale(" + sc : "") + ')"'; };
    p.pot.forEach(function (x) { taken[x.at] = 1; });
    for (i = 1; i <= LAST; i++) {
      L = Ls[i]; if (taken[i] || i === nx) continue;
      cells += '<use href="#' + shape(P, i) + '" ' + t(L[0], L[1]) + "/>";
      if (P.pot[i].ruby) rb += '<image href="' + A("ruby") + '" x="' + (L[0] - 8.5 * sc) + '" y="' + (L[1] + 14.5 * sc) + '" width="' + 17 * sc + '" height="' + 17 * sc + '"/>';
      s += '<text x="' + L[0] + '" y="' + (L[1] + fs * 0.36 - (P.pot[i].ruby && i !== LAST ? 2 * sc : 0)) + '"' + (i < p.start ? ' class="pre"' : "") + ">" + i + "</text>";
    }
    var fl = K.fl[lk].map(function (f) { return '<use href="#qkfl" x="' + f[0] + '" y="' + f[1] + '"/>'; }).join("");
    // 起點：鍋心的水滴是第 0 格；水滴往前走了就在那一格掛一顆小水滴，有老鼠尾巴時起點再往前
    var tok = "", mark = function (i) { L = Ls[i]; return [L[0] - 19 * sc, L[1] - 21 * sc]; }, q;
    if (p.drop > 0 && !taken[p.drop]) { q = mark(p.drop); tok += '<use href="#qkd" transform="translate(' + q[0] + " " + q[1] + ') scale(' + 0.42 * sc + ')"/>'; }
    if (p.rats > 0 && !taken[p.start]) { L = Ls[p.start]; tok += '<image href="' + A("rat") + '" x="' + (L[0] - 2 * sc) + '" y="' + (L[1] - 30 * sc) + '" width="' + 34 * sc + '" height="' + 18 * sc + '"/>'; }
    var chips = p.pot.map(function (x) {
      L = Ls[x.at]; var r = 27 * sc;
      return '<g class="ch qc-' + x.chip.charAt(0) + '" transform="translate(' + L[0] + " " + L[1] + ')"><g class="dp"><image href="' + A("chip-" + x.chip.charAt(0)) + '" x="' + -r + '" y="' + -r + '" width="' + 2 * r + '" height="' + 2 * r + '"/><circle cx="' + 17 * sc + '" cy="' + 17 * sc + '" r="' + 10.5 * sc + '"/><text x="' + 17 * sc + '" y="' + (17 + 5.4) * sc + '" font-size="' + 15.5 * sc + '">' + x.chip.charAt(1) + "</text></g></g>";
    }).join("");
    L = Ls[nx]; var g = P.pot[nx];
    var fr = '<g class="nx' + (P.step === "brew" && !p.done ? " on" : "") + '"><use href="#qcn" ' + t(L[0], L[1]) + "/>" + (g.ruby ? '<image href="' + A("ruby") + '" x="' + (L[0] - 8.5 * sc) + '" y="' + (L[1] + 15 * sc) + '" width="' + 17 * sc + '" height="' + 17 * sc + '"/>' : "") + '<text x="' + L[0] + '" y="' + (L[1] + fs * 0.36) + '" font-size="' + fs + '">' + nx + "</text></g>";
    var lab = (id === S().me ? "我的鍋" : U.N(id) + "的鍋") + "：起點第 " + p.start + " 格，放了 " + p.pot.length + " 顆，" + (p.boom ? "爆鍋了，" : "") + "結算格是第 " + nx + " 格，" + g.coin + " 金幣、" + g.vp + " 分" + (g.ruby ? "、有紅寶石" : "");
    return '<div class="qk-pot k-' + lk + (p.boom ? " boom" : "") + '">' + (p.boom ? img("boom", "bring") : "") + '<svg viewBox="-392 -357 784 714" data-l="' + lk + '" role="img" aria-label="' + lab + '"><image href="' + A("pot") + '" x="-392" y="-357" width="784" height="714"/>' +
      (p.boom ? '<circle r="312" fill="#2a0e04" opacity=".14"/>' : "") + '<path class="ln" d="' + K.link[lk] + '"/>' + fl + cells + rb + '<g class="num" font-size="' + fs + '">' + s + '</g><use href="#qkd"/>' + tok + fr + chips + "</svg>" +
      (p.boom ? '<div class="fx"><span class="smk" aria-hidden="true">' + img("smoke", "s1") + img("smoke", "s2") + img("smoke", "s3") + '</span><strong class="stamp">爆鍋</strong></div>' : "") + "</div>";
  }
  function pot0(lk) { // 開場用的空鍋
    var Ls = K.lay[lk], s = "", sc = lk === "p" ? 1.1 : 1, P = { pot: [] };
    for (var i = 1; i <= LAST; i++) { var L = Ls[i], rbc = i > 4 && i % 4 === 1; s += '<use href="#' + (i === LAST ? "qce" : rbc ? "qcr" : i < 15 ? "qc4" : i < 30 ? "qc8" : "qc10") + '" transform="translate(' + L[0] + " " + L[1] + ") scale(" + sc + ')"/>'; }
    [[1, "o"], [2, "w"], [4, "g"], [6, "b"], [7, "r"], [9, "w"], [12, "y"], [13, "p"], [14, "k"]].forEach(function (c) { var L = Ls[c[0]], r = 27 * sc; s += '<image href="' + A("chip-" + c[1]) + '" x="' + (L[0] - r) + '" y="' + (L[1] - r) + '" width="' + 2 * r + '" height="' + 2 * r + '"/>'; });
    return '<div class="qk-pot k-' + lk + '"><svg viewBox="-392 -357 784 714" aria-hidden="true"><image href="' + A("pot") + '" x="-392" y="-357" width="784" height="714"/><path class="ln" d="' + K.link[lk] + '"/>' + K.fl[lk].map(function (f) { return '<use href="#qkfl" x="' + f[0] + '" y="' + f[1] + '"/>'; }).join("") + s + '<use href="#qkd"/></svg></div>';
  }
  function stage(inner, boom) { return '<div class="lf"><div class="art" aria-hidden="true">' + img("margin", "mgn") + "</div>" + inner + '<div class="art" aria-hidden="true">' + img(boom ? "margin-rb" : "margin-r", "mgr" + (boom ? " rb" : "")) + "</div></div>"; }
  function frame() { return '<div class="frm" aria-hidden="true">' + img("corner", "c1") + img("corner", "c2") + img("corner", "c3") + img("corner", "c4") + "</div>"; }

  // ── 倒數：蠟燭從左邊燒過去 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function timer() {
    var s = S(); if (!s.timerEndsAt || s.status === "ended") return "";
    var all = Math.max(1, s.timerEndsAt - (s.timerStartsAt || s.now)), left = s.timerEndsAt - U.now(), r = Math.max(0, Math.min(1, left / all)).toFixed(3);
    return '<div class="qk-time' + (left < 15500 ? " low" : "") + '" data-qk-end="' + s.timerEndsAt + '" data-qk-all="' + all + '" style="--r:' + r + '" role="timer" aria-label="剩餘時間"><span class="t"><b class="n">' + secs(s.timerEndsAt) + '</b> 秒</span><span class="cdl" aria-hidden="true"><span class="bdy">' + img("candle") + "</span>" + img("flame", "flm") + "</span></div>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".qkx [data-qk-end]").forEach(function (el) {
      var end = +el.getAttribute("data-qk-end"), left = end - U.now(), b = el.querySelector("b"), t = String(secs(end));
      if (b && b.textContent !== t) b.textContent = t;
      el.style.setProperty("--r", Math.max(0, Math.min(1, left / +el.getAttribute("data-qk-all"))).toFixed(3));
      el.classList.toggle("low", left < 15500);
    });
  }, 250);

  // ── 頁首、頁尾 ──
  function head(P) {
    var s = S();
    return '<header class="qk-top">' + img("book", "book") + '<h1><span class="cap">古</span><span class="tt">堡庸醫</span></h1>' + STAR4 + img("vine", "vine") + "<nav>" +
      (P ? '<span class="rd">第 ' + num(P.roundNo + " / " + P.rounds) + " 回合</span>" : "") + '<span class="rm">房號 ' + num(esc(s.code)) + "</span>" +
      '<button type="button" id="qkb-vol" data-a="x.sheet" data-v="vol" aria-label="音量 ' + U.volPct() + '%">' + ic("vol") + '<span class="w">' + num(U.volPct()) + '%</span></button><button type="button" id="qkb-rules" class="ru" data-a="x.sheet" data-v="rules">規則</button></nav></header>';
  }
  function foot(P) {
    var s = S(), host = s.hostId === s.me && s.status === "playing", l = function (v, t) { return '<button type="button" id="qkb-' + v + '" data-a="x.sheet" data-v="' + v + '">' + t + "</button>"; };
    return '<footer class="qk-foot">' + (P && P.me ? l("bag", "袋中材料") : "") + l("mats", "材料說明") + l("log", "對局紀錄") + '<span class="gap">' + img("sprig2", "sp1") + img("sprig", "sp2") + "</span>" + (host ? l("abort", "結束這一局") : "") + l("leave", "離開房間") + "</footer>";
  }

  // ── 煮藥：右側（或下方）的每一塊 ──
  function fortune(P) {
    var f = fort(P);
    return '<button type="button" class="qk-fort" id="qkb-fort" data-a="x.sheet" data-v="fort" aria-label="算命卡：' + esc(P.fortune) + '">' + img("fleur", "fl l") + img("eye", "eye") + '<span class="k">算命卡</span><b>' + esc(f.n) + '</b><span class="d">' + esc(f.d) + "</span>" + img("fleur", "fl r") + "</button>";
  }
  function gauge(P, p) {
    var w = Math.min(7, p.white), lv = p.white > P.boom ? " over" : p.white >= P.boom - 1 ? " hot" : "", cs = "";
    for (var i = 0; i < 7; i++) cs += i < w ? img("cherry", "cy", "left:" + (13.096 * i).toFixed(2) + "%") : img("ring", "rg", "left:" + ((77.4 * i - 5.4) / 5.91).toFixed(2) + "%");
    return '<section class="qk-gauge' + lv + '" aria-label="櫻桃炸彈 ' + p.white + "，超過 " + P.boom + ' 就爆鍋"><div class="qq"><p class="q"><b class="n">' + p.white + '</b><i>/</i><b class="n s">' + P.boom + "</b></p>" + img("grass", "gr") + "</div>" + img("vbar", "vb") +
      '<div class="fz"><p><b>櫻桃炸彈</b><span>超過 ' + num(P.boom) + ' 就爆鍋</span></p><div class="fu" aria-hidden="true">' + img("rope", "rp") + '<span class="cs">' + cs + "</span>" + img("spark", "spk") + "</div></div>" + (p.white > P.boom ? img("dragon-fire", "wyv fire") : img("dragon", "wyv")) + "</section>";
  }
  function lastLine(P, p) {
    var m = P.me, l = p.pot[p.pot.length - 1], t;
    if (m.note && !/^烏鴉頭骨/.test(m.note)) t = '<span class="nt">' + esc(m.note) + "</span>";
    else if (l) t = '<span class="k">剛抽到</span>' + chip(l.chip, "lc") + "<b>" + P.col[l.chip.charAt(0)] + "</b>" + STAR4 + '<span class="g">第 ' + num(l.at) + " 格</span>";
    else t = '<span class="k">還沒抽，從第 ' + num(p.start) + " 格開始" + (p.rats ? "（老鼠尾巴 +" + num(p.rats) + "）" : "") + "</span>";
    return '<div class="ls" aria-live="polite">' + t + "</div>";
  }
  function flaskBtn(P, p) {
    var m = P.me, can = brewing(P) && !m.blue && m.flask && m.lastWhite && p.pot.length, lk = sent && sent === key;
    return '<button type="button" class="qk-flask' + (m.flask ? "" : " em") + '" id="qka-flask" data-a="x.flask"' + (can && !lk ? "" : " disabled") + ' aria-label="' + (m.flask ? "用藥瓶把剛抽到的櫻桃炸彈放回袋子" : "藥瓶已經用掉了") + '">' + img(m.flask ? "flask" : "flask-empty") + "<span>" + (layout() === "phone" ? (m.flask ? "放回" : "空瓶") : m.flask ? "用藥瓶放回" : "藥瓶是空的") + "</span></button>";
  }
  function payoff(P, p, t) {
    var g = gain(P, p);
    return '<div class="qk-pay">' + img("orn-l", "on l") + img("coins", "co") + '<span class="k">' + t + "</span>" + SCROLL + '<span class="cv"><b class="n v">' + g.coin + '</b> 金幣</span>' + SCROLL + img("star", "st") + '<span class="cv"><b class="n v">' + g.vp + "</b> 分</span>" + (g.ruby ? img("ruby", "rb") + '<span class="rbt">紅寶石</span>' : "") + (P.roundNo >= P.rounds ? '<span class="fin">每 ' + num(5) + " 金幣換 " + num(1) + " 分</span>" : "") + img("orn-r", "on r") + "</div>";
  }
  function waiting(P) { return P.order.filter(function (id) { return id !== S().me && !off(id) && !(P.step === "brew" ? P.players[id].done : P.players[id].ready); }); }
  function actBox(P, p) { // 抽／停、烏鴉頭骨選材、等待
    var m = P.me, lk = sent && sent === key;
    if (m && m.blue) {
      return '<section class="qk-blue" aria-label="烏鴉頭骨選材"><p>' + img("chip-b", "bi") + "<b>烏鴉頭骨</b><span>點一顆放進鍋，其他放回袋子</span></p><div class=\"op\">" + m.blue.map(function (c, i) {
        var bad = c.charAt(0) === "w" && p.white + Number(c.charAt(1)) > P.boom;
        return '<button type="button" class="' + (bad ? "bad" : "") + '" id="qkbl-' + i + '" data-a="x.blue" data-v="' + i + '"' + (lk ? " disabled" : "") + ' aria-label="放進 ' + cname(P, c) + (bad ? "，會爆鍋" : "") + '">' + chip(c, "lg") + "<small>" + (bad ? "會爆鍋" : P.col[c.charAt(0)]) + "</small></button>";
      }).join("") + btn("都不要", 'id="qkbl-none" data-a="x.blue" data-v="none"' + (lk ? " disabled" : "")) + "</div></section>";
    }
    if (p.done) {
      var w = waiting(P), t = p.boom ? "爆鍋了！櫻桃炸彈加到 " + p.white : /滿/.test(m.note || "") ? "鍋子滿了！" : /空/.test(m.note || "") ? "袋子抽空了" : "你停手了";
      return '<section class="qk-wait' + (p.boom ? " bm" : "") + '" aria-live="polite"><b>' + t + "</b><span>" + (p.boom ? (P.roundNo >= P.rounds ? "最後一回合，自動取比較多的分數。" : "結算時，分數和買材料只能選一個。") : "") + (w.length ? "等 " + names(w) + " 煮完" : "馬上結算") + "</span></section>";
    }
    return '<div class="qk-acts">' + bn("blue", "抽一顆", 'id="qka-draw" data-a="x.draw"' + (lk ? " disabled" : ""), "bag") + bn("red", "停手", 'id="qka-stop" data-a="x.stop"' + (lk ? " disabled" : ""), "hand") + "</div>";
  }
  function stat(P, id) {
    var p = P.players[id], o = off(id);
    if (o) return [o, "of"];
    if (P.step === "brew") return p.boom ? ["爆鍋", "bm"] : p.done ? ["停手", "dn"] : ["煮中", "go"];
    return p.ready ? ["好了", "dn"] : [p.boom && id === S().me && !P.me.choice ? "待選" : "進貨", "go"];
  }
  function lab(P, id, st) { var p = P.players[id]; return "看" + (id === S().me ? "我" : U.N(id)) + "的鍋，" + p.vp + " 分，" + st[0]; }
  function table(P) { // 電腦：拱形肖像一排，點了看他的鍋
    return '<section class="qk-tb n' + P.order.length + '" aria-label="玩家">' + P.order.map(function (id) {
      var p = P.players[id], st = stat(P, id), me = id === S().me, i = P.order.indexOf(id);
      return '<button type="button" id="qkp-' + i + '" class="' + (me ? "me" : "") + '" data-a="x.sheet" data-v="pot:' + esc(id) + '" aria-label="' + lab(P, id, st) + '"><span class="ar">' + face(P, id, "big") + (burnt(P, id) ? img("smoke", "puff") : "") + '</span><span class="l1"><span class="nm">' + nm(id) + '</span><span class="sc"><b class="n">' + p.vp + "</b> 分</span></span>" + img("rule", "ru") +
        '<span class="l2"><span>' + num(P.step === "brew" ? at(p) : P.result[id].space) + "格</span><span>" + num(p.white + "/" + P.boom) + '</span><span class="st ' + st[1] + '">' + st[0] + "</span></span></button>";
    }).join("") + "</section>";
  }
  function strip(P, v) { // 手機、結算：圓形肖像一排（v：直放煮藥時肖像在上、文字在下）
    return '<section class="qk-strip n' + P.order.length + (v ? " vt" : "") + '" aria-label="玩家">' + P.order.map(function (id) {
      var p = P.players[id], st = stat(P, id), me = id === S().me, R = P.step !== "brew" && P.result && P.result[id];
      return '<button type="button" id="qks-' + P.order.indexOf(id) + '" class="' + (me ? "me" : "") + '" data-a="x.sheet" data-v="pot:' + esc(id) + '" aria-label="' + lab(P, id, st) + '"><span class="fw">' + face(P, id) + (burnt(P, id) ? img("smoke", "puff") : "") + '</span><span class="x"><span class="l1"><span class="nm">' + nm(id) + '</span><span class="sc"><b class="n">' + p.vp + '</b>分</span></span><span class="l2"><span>' + num(R ? R.space : at(p)) + " 格</span>" + (R && R.boom ? '<span class="bm">爆鍋</span>' : '<span class="' + st[1] + '">' + st[0] + "</span>") + "</span></span></button>";
    }).join("") + "</section>";
  }

  // ── 結算與進貨 ──
  function cost(P, cs) { return cs.reduce(function (n, c) { return n + P.price[c]; }, 0); }
  function canBuy(P) { var m = P.me, p = P.players[S().me]; return P.step === "buy" && S().status === "playing" && m && !p.ready && !m.bought && (!p.boom || m.choice === "buy"); }
  function result(P) {
    var m = P.me, p = P.players[S().me], e = m.eval, ev = e.events || [];
    return '<section class="qk-res" aria-label="這回合的結果"><p class="g"><span class="k">' + (p.boom ? "爆鍋，停在" : "停在") + "第 " + num(e.space) + " 格</span>" + img("coins", "co") + '<span><b class="n v">' + e.coins + "</b> 金幣</span>" + img("star", "st") + '<span><b class="n v">' + (p.boom ? "" : "+") + e.vp + "</b> 分</span></p>" + (ev.length ? '<ul class="ev">' + ev.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</section>";
  }
  function choose(P) {
    var m = P.me, e = m.eval, lk = sent && sent === key;
    return '<section class="qk-choose" aria-label="爆鍋二選一"><p><b>爆鍋了，只能選一個</b></p><div class="qk-acts">' + bn("red", "拿 " + num(e.vp) + " 分", 'id="qkc-vp" data-a="x.choose" data-v="vp"' + (lk ? " disabled" : ""), "star") + bn("blue", "買材料", 'id="qkc-buy" data-a="x.choose" data-v="buy"' + (lk ? " disabled" : ""), "coins") + "</div></section>";
  }
  function shop(P) {
    var m = P.me, on = canBuy(P), lk = sent && sent === key, coins = m.eval.coins, used = cost(P, sel), got = m.bought || [];
    return '<section class="qk-shop' + (on ? "" : " off") + '" aria-label="買材料">' + K.cols.map(function (c) {
      var list = Object.keys(P.price).filter(function (x) { return x.charAt(0) === c; }), lockd = (P.unlock[c] || 0) > P.roundNo, mine = sel.filter(function (x) { return x.charAt(0) === c; })[0];
      return '<div class="rw r-' + c + (lockd ? " lock" : "") + '"><b class="cn">' + P.col[c] + '</b><span class="br">' + K.brief[c] + '</span><span class="its">' + (lockd ? '<span class="lk">第 ' + num(P.unlock[c]) + " 回合開放</span>" : list.map(function (x) {
        var pick = sel.indexOf(x) >= 0, have = got.indexOf(x) >= 0, other = used - (mine ? P.price[mine] : 0), poor = P.price[x] + other > coins, full = !mine && sel.length >= 2;
        var dis = !on || lk || (!pick && (poor || full)), say = cname(P, x) + "，" + P.price[x] + " 金幣" + (have ? "，買了" : pick ? "，已選" : !on ? "" : poor ? "，金幣不夠" : full ? "，最多選 2 顆" : "");
        return '<button type="button" id="qki-' + x + '" class="it' + (pick ? " on" : "") + (have ? " got" : "") + (on && !pick && poor ? " poor" : "") + (on && !pick && !poor && full ? " full" : "") + '" data-a="x.pick" data-v="' + x + '" aria-pressed="' + (pick || have) + '"' + (dis ? " disabled" : "") + ' aria-label="' + say + '">' + chip(x) + '<span class="pr"><i class="cr"></i><b class="n">' + P.price[x] + "</b></span>" + (on && !pick && poor ? "<small>不夠</small>" : "") + (pick || have ? '<i class="tk">' + ic("ok") + "</i>" : "") + "</button>";
      }).join("")) + "</span></div>";
    }).join("") + "</section>";
  }
  function rubyRow(P) {
    var m = P.me, p = P.players[S().me], ok = P.step === "buy" && !p.ready && m.ruby >= 2 && !(sent && sent === key), two = '<span class="c2">' + img("ruby") + img("ruby") + "</span>";
    return '<section class="qk-ruby" aria-label="用紅寶石"><p>' + img("ruby", "rbg") + '<span class="rtx"><span class="c">' + num(m.ruby) + ' 顆</span><span class="l">紅寶石</span></span></p><div>' + btn(two + "<span>" + (p.drop >= 20 ? "起點到底了" : "起點前進 1 格") + "</span>", 'id="qkr-drop" data-a="x.ruby" data-v="drop"' + (ok && p.drop < 20 ? "" : " disabled")) + btn(two + "<span>" + (m.flask ? "藥瓶是滿的" : "裝滿藥瓶") + "</span>", 'id="qkr-flask" data-a="x.ruby" data-v="flask"' + (ok && !m.flask ? "" : " disabled")) + "</div></section>";
  }
  function buyBar(P) {
    var m = P.me, p = P.players[S().me], lk = sent && sent === key, left = m.eval.coins - cost(P, sel);
    if (p.ready) { var w = waiting(P); return '<div class="qk-bar"><section class="qk-wait" aria-live="polite"><b>你好了</b><span>' + (w.length ? "等 " + names(w) : "馬上開始下一回合") + "</span></section></div>"; }
    if (p.boom && !m.choice) return "";
    var d = lk ? " disabled" : "", t = m.bought ? "買好了：" + m.bought.map(function (c) { return cname(P, c); }).join("、") : p.boom && m.choice === "vp" ? "拿了 " + num(m.eval.vp) + " 分，這回合不買材料" : sel.length ? "選了 " + sel.map(function (c) { return cname(P, c); }).join("、") + "，剩 " + num(left) + " 金幣" : "最多 " + num(2) + " 顆，要不同顏色";
    return '<div class="qk-bar"><p aria-live="polite">' + t + '</p><div class="qk-acts">' + (canBuy(P) ? bn("blue", "買下", 'id="qka-buy" data-a="x.buy"' + (sel.length ? d : " disabled")) : "") + (sel.length ? btn("取消選取", 'id="qka-clear" data-a="x.clear"' + d) : bn("red", canBuy(P) ? "不買，完成" : "完成", 'id="qka-done" data-a="x.done"' + d, "", canBuy(P) ? "lng" : "")) + "</div></div>";
  }

  // ── 各步驟的整頁 ──
  function screen(m, cls, html) { return '<div class="qkx qk-app m-' + m + " " + cls + (innerHeight < 480 ? " tiny" : "") + '">' + (m === "desk" ? frame() : "") + html + "</div>"; }
  function title(t, fl, red) { return '<div class="qk-ttl"><h2' + (red ? ' class="rd"' : "") + ">" + t + "</h2>" + img(fl || "flourish", "flo") + timer() + "</div>"; }
  function brewView(P) {
    var m = layout(), me = P.me ? S().me : P.order[0], p = P.players[me], t = !P.me ? "旁觀中" : P.me.blue ? "挑一顆下鍋" : p.boom ? "爆鍋了" : p.done ? "等大家煮好" : "抽材料煮藥", deco = m === "desk", bl = P.me && P.me.blue;
    var info = P.me ? '<div class="qk-last">' + lastLine(P, p) + (m === "phone" ? "" : flaskBtn(P, p)) + "</div>" : '<div class="qk-last"><div class="ls"><span class="k">你不在這一局，正在看 ' + U.N(me) + " 的鍋</span></div></div>";
    var pay = payoff(P, p, p.done ? (p.boom ? "結算格" : "停在這裡") : "現在停手"), act = P.me ? actBox(P, p) : "", pt = pot(P, me, { big: m !== "desk" });
    if (m === "phone") return screen(m, "s-brew" + (bl ? " bl" : "") + (p.boom ? " kb" : ""), head(P) + '<main class="qk-main">' + gauge(P, p) + '<div class="pz">' + pt + timer() + fortune(P) + (P.me ? flaskBtn(P, p) + '<p class="rbs" aria-label="紅寶石 ' + p.ruby + ' 顆">' + img("ruby") + num(p.ruby) + "</p>" : "") + "</div>" + '<div class="lp">' + info + pay + img("sprig", "lpo") + "</div>" + act + (bl ? "" : strip(P, innerHeight >= 640)) + "</main>" + foot(P));
    var tb = (deco || (m === "wide" && innerHeight >= 700)) && !bl ? table(P) : strip(P);
    return screen(m, "s-brew" + (bl ? " bl" : "") + (p.boom ? " kb" : ""), head(P) + '<main class="qk-main">' + (deco ? stage(pt, p.boom) : '<div class="lf">' + pt + "</div>") + '<div class="rt">' + title(t, "", p.boom) + fortune(P) + gauge(P, p) + info + pay + act + tb + "</div></main>" + foot(P));
  }
  function buyView(P) {
    var m = layout(), me = P.me ? S().me : P.order[0], p = P.players[me], ch = P.me && p.boom && !P.me.choice && !p.ready;
    var body = P.me ? result(P) + strip(P) + (ch ? choose(P) : "") + shop(P) : '<p class="sp">大家正在用金幣買材料。</p>' + strip(P), bar = P.me ? (ch ? "" : rubyRow(P)) + buyBar(P) : "";
    if (m === "phone") return screen(m, "s-buy", head(P) + '<main class="qk-main">' + title("結算與進貨", "flourish2") + '<div class="bd" data-scr="buy">' + body + "</div>" + bar + "</main>" + foot(P));
    return screen(m, "s-buy", head(P) + '<main class="qk-main">' + (m === "desk" ? stage(pot(P, me), p.boom) : '<div class="lf">' + pot(P, me, { big: true }) + "</div>") + '<div class="rt">' + title("結算與進貨", "flourish2") + '<div class="bd" data-scr="buy">' + body + "</div>" + bar + "</div></main>" + foot(P));
  }
  function endView(P) { // 最終排名：冠軍戴上王冠桂冠，其他人一列一列
    var m = layout(), s = S(), host = s.hostId === s.me, ids = P.order.slice().sort(function (a, b) { return P.players[b].vp - P.players[a].vp; }), top = P.players[ids[0]].vp, win = ids.filter(function (id) { return P.players[id].vp === top; }), done = P.roundNo >= P.rounds && P.result;
    var me = P.me ? s.me : ids[0], won = win.indexOf(s.me) >= 0, head2 = won ? (win.length > 1 ? "你和 " + names(win.filter(function (x) { return x !== s.me; })) + " 並列第一！" : "你贏了！") : names(win) + (win.length > 1 ? " 並列第一！" : " 贏了！");
    var champ = won ? s.me : win[0];
    var rows = [champ].concat(ids.filter(function (x) { return x !== champ; })).map(function (id, k) {
      var p = P.players[id], R = done && P.result[id], pl = 1 + ids.filter(function (x) { return P.players[x].vp > p.vp; }).length, cv = R ? Math.floor(R.coins / 5) : 0, rv = Math.floor(p.ruby / 2);
      var d = R ? (R.boom ? "<span>最後一鍋爆鍋 +" + num(Math.max(R.vp, cv)) + "</span>" : "<span>最後一鍋 +" + num(R.vp) + "</span>" + (cv ? "<span>金幣 +" + num(cv) + "</span>" : "")) + (rv ? "<span>紅寶石 +" + num(rv) + "</span>" : "") : "";
      var nmx = '<span class="nm"><b>' + U.N(id) + (id === s.me ? "（我）" : "") + "</b>" + (d ? "<small>" + d + "</small>" : "") + "</span>", sc = '<span class="sc"><b class="n">' + p.vp + "</b> 分</span>";
      if (!k) return '<li class="fst win' + (id === s.me ? " me" : "") + '"><div class="crest" aria-hidden="true">' + img("win", "cr") + face(P, id, "cw") + '</div><div class="wt">' + img("flourish", "flo") + '<p class="kk">' + (done ? "九個回合結束" : "這一局結束了") + "</p><h2>" + head2 + '</h2><i class="rl2" aria-hidden="true"></i><div class="top"><b class="n plc">' + pl + "</b>" + nmx + sc + "</div></div></li>";
      return '<li class="' + (pl === 1 ? "fst" : "") + (id === s.me ? " me" : "") + '"><b class="n plc">' + pl + "</b>" + face(P, id) + nmx + sc + "</li>";
    }).join("");
    var res = '<section class="qk-end" aria-label="最終排名"><ol class="rk">' + rows + "</ol>" + (host ? '<div class="qk-acts">' + bn("blue", "再玩一局", 'id="qke-again" data-a="again"', "", "lng") + btn("回房間換遊戲", 'id="qke-room" data-a="restart"') + "</div>" : '<p class="wt2">等房主決定：再玩一局，或回房間換遊戲</p>') + "</section>";
    if (m === "phone") return screen(m, "s-end", head(P) + '<main class="qk-main" data-scr="end">' + res + "</main>" + foot(P));
    return screen(m, "s-end", head(P) + '<main class="qk-main">' + (m === "desk" ? stage(pot(P, me), P.players[me].boom) : '<div class="lf">' + pot(P, me, { big: true }) + "</div>") + '<div class="rt" data-scr="end">' + res + "</div></main>" + foot(P));
  }
  function intro() { // 開場：插圖、一句話玩法、誰準備好了
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ready = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).quacks || {}, m = layout();
    var txt = '<div class="qk-in"><div class="pic">' + img("intro", "ip") + '</div><h2><span class="cap">古</span><span>堡庸醫</span></h2><p class="q">' + esc(R.intro || "").split("，").map(function (x) { return '<span class="ib">' + x + "</span>"; }).join("，") + '</p><p class="w">' + esc((R.win || [""])[0]) + '</p><ul class="rdy">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<li class="' + (ok ? "ok" : "") + '"><span>' + esc(p.name) + "</span><small>" + (ok ? "準備好了" : p.connected === false ? "離線" : "還沒好") + "</small></li>"; }).join("") + "</ul>" +
      '<div class="qk-acts one">' + bn("blue", ready ? "等大家準備好" : "準備好了", 'id="qkn-go" data-a="introReady"' + (ready ? " disabled" : ""), "", "lng") + '</div><p class="cd"><b class="n" data-left="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，大家都好就提早開始</p></div>";
    return screen(m, "s-intro", head(null) + '<main class="qk-main">' + (m === "phone" ? txt : (m === "desk" ? stage(pot0("d")) : '<div class="lf">' + pot0("d") + "</div>") + '<div class="rt">' + txt + "</div>") + '</main><footer class="qk-foot"><span class="gap">' + img("sprig2", "sp1") + img("sprig", "sp2") + "</span>" + (host ? '<button type="button" data-a="introGo">直接開始</button><button type="button" data-a="abortYes">先不玩，回房間</button>' : '<button type="button" data-a="leave">離開房間</button>') + "</footer>") + sheetHtml(null);
  }

  // ── 浮層 ──
  function sheetHtml(P) {
    if (!sheet) return "";
    var i0 = sheet.indexOf(":"), k = i0 < 0 ? sheet : sheet.slice(0, i0), a = i0 < 0 ? "" : sheet.slice(i0 + 1), s = S(), b = "", t = { rules: "遊戲規則", vol: "音量", log: "對局紀錄", bag: "袋中材料", mats: "材料說明", fort: "算命卡", abort: "要結束這一局嗎？", leave: "要離開房間嗎？" }[k] || "", col = P && P.col;
    if (k === "rules") b = rules();
    else if (k === "vol") b = '<div class="vl">' + U.vol() + "</div>";
    else if (k === "log") b = '<ol class="lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>";
    else if (k === "fort" && P) { var f = fort(P); b = '<p class="ft">' + img("eye") + "<b>" + esc(f.n) + "</b></p><p>" + esc(f.d) + '</p><p class="nt">每回合開始時翻一張，大家都適用。</p>'; }
    else if (k === "mats" && P) b = '<ul class="mt">' + ["w"].concat(K.cols).map(function (c) { return "<li>" + chip(c + (c === "w" ? "1" : Object.keys(P.price).filter(function (x) { return x.charAt(0) === c; })[0].charAt(1))) + "<span><b>" + col[c] + (P.unlock[c] > P.roundNo ? "<small>第 " + num(P.unlock[c]) + " 回合開放</small>" : "") + "</b>" + esc(P.desc[c]) + "</span></li>"; }).join("") + "</ul>";
    else if (k === "bag" && P && P.me) {
      var all = {}, inb = P.me.bagCount, n = 0, buy = P.step !== "brew"; P.me.bag.forEach(function (c) { all[c] = (all[c] || 0) + 1; }); Object.keys(inb).forEach(function (c) { n += inb[c]; if (!all[c]) all[c] = inb[c]; });
      b = '<p class="nt">' + (buy ? "下一回合會全部放回袋子，一共 " + num(P.me.bag.length) + " 顆。" : "袋子裡還有 " + num(n) + " 顆，其他的已經在鍋裡。") + '</p><ul class="bg">' + Object.keys(all).sort(function (x, y) { var o = "wogbrypk"; return o.indexOf(x.charAt(0)) - o.indexOf(y.charAt(0)) || x.charAt(1) - y.charAt(1); }).map(function (c) { var r = buy ? all[c] : inb[c] || 0; return '<li class="' + (r ? "" : "no") + '">' + chip(c, "lg") + "<span>" + col[c.charAt(0)] + "</span><b>" + (buy ? "× " + num(r) : "剩 " + num(r) + " 顆") + "</b></li>"; }).join("") + "</ul>" + '<p class="nt">只有你看得到自己的袋子。</p>';
    }
    else if (k === "pot" && P && P.players[a]) {
      var p = P.players[a], st = P.step === "over" ? ["", ""] : stat(P, a); t = (a === s.me ? "我" : U.N(a)) + "的鍋";
      b = '<div class="pv">' + pot(P, a, { big: true }) + '<dl><div class="who">' + face(P, a) + "<b>" + (a === s.me ? "我" : esc(U.N(a))) + '</b></div><div><dt>分數</dt><dd>' + num(p.vp) + "</dd></div><div><dt>紅寶石</dt><dd>" + num(p.ruby) + "</dd></div><div><dt>櫻桃炸彈</dt><dd>" + num(p.white + " / " + P.boom) + "</dd></div><div><dt>起點</dt><dd>第 " + num(p.start) + " 格" + (p.rats ? "<small>含老鼠尾巴 " + num(p.rats) + "</small>" : "") + "</dd></div><div><dt>藥瓶</dt><dd>" + (p.flask ? "滿的" : "空的") + "</dd></div><div><dt>材料</dt><dd>" + num(p.bagN) + " 顆</dd></div>" + (st[0] ? '<div><dt>狀態</dt><dd class="' + st[1] + '">' + st[0] + "</dd></div>" : "") + "</dl></div>" + (P.step !== "brew" && P.result && P.result[a] && P.result[a].events.length ? '<ul class="ev">' + P.result[a].events.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "");
    }
    else if (k === "abort") b = "<p>大家會一起回到等待室，這一局不算結果。</p>" + '<div class="qk-acts">' + btn("繼續玩", 'data-a="x.sheet" data-v=""') + bn("red", "結束這一局", 'data-a="abortYes"', "", "lng") + "</div>";
    else if (k === "leave") b = "<p>" + (s.status === "ended" ? "這一局已經結束。" : "這局還沒結束。離開後用這台裝置輸入房號 " + esc(s.code) + "，可以回到這一局。") + '</p><div class="qk-acts">' + btn("留下", 'data-a="x.sheet" data-v=""') + bn("red", "離開", 'data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"') + "</div>";
    else return "";
    return '<div class="qkx qk-layer"><button type="button" class="veil" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="qk-dlg k-' + k + '" role="dialog" aria-modal="true" aria-labelledby="qkdt"><div class="dh"><h3 id="qkdt" tabindex="-1">' + t + '</h3><button type="button" id="qkdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db" data-scr="dlg">' + b + "</div></div></div>";
  }
  function rules() {
    var R = (window.MK_RULES || {}).quacks || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return '<div class="ru"><h4>怎麼玩</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>怎麼贏</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>小提醒</h4><ul>" + (R.tips || []).map(li).join("") + "</ul></div>";
  }

  // ── 狀態變化、送出 ──
  function watch(P) {
    var s = S(), g = s.gid || "", p = P.players[s.me], m = P.me || {};
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    var nk = [g, s.status, P.step, P.roundNo, p ? [p.pot.length, p.white, p.done, p.ready, p.ruby, p.drop, p.flask, p.vp].join() : "", m.blue ? "b" + m.blue.join() : "", m.note || "", m.choice || "", m.bought ? "y" : ""].join("|");
    if (nk !== key) {
      var k0 = key.split("|"), k1 = nk.split("|"), turn = k0[2] !== k1[2] || k0[3] !== k1[3];
      // 最後一個爆鍋的人會馬上進結算，手機的進貨頁沒有鍋子：先停在爆鍋那一鍋，讓人看到發生什麼事
      if (k0[2] === "brew" && k1[2] === "buy" && p && p.boom && !wasB) { bang = Date.now() + 2600; setTimeout(function () { if (U && document.querySelector(".qk-app")) U.render(); }, 2650); }
      if (turn) { sel = []; scr.buy = 0; if (/^(pot|fort)/.test(sheet)) sheet = ""; if (s.status === "ended" && sheet !== "leave") sheet = ""; }
      if (m.bought) sel = [];
      key = nk; sent = ""; wasB = !!(p && p.boom);
    }
  }
  function reset() { sheet = ""; sel = []; key = ""; sent = ""; scr = {}; bang = 0; }
  function act(a, d) { // 送出後鎖住，避免重複；太久沒回應就讓人再按一次
    if (sent === key) return;
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; U.send(a, d); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("還沒送到，請再按一次"); U.render(); } }, 7000);
  }
  function load() { // 格框放進頁面一次；先載好會突然出現的圖，爆鍋和換畫面時才不會閃
    if (!document.getElementById("qk-defs")) { var d = document.createElement("div"); d.innerHTML = '<svg id="qk-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' + K.defs + "</defs></svg>"; document.body.appendChild(d.firstChild); }
    if (loaded) return; loaded = true;
    ["pot", "smoke", "boom", "margin-rb", "dragon-fire", "banner-blue", "banner-red", "cherry", "ring", "flask", "flask-empty", "ruby", "coins", "star", "win"].concat(DOCS.map(function (d) { return "portraits/" + d; })).concat("wogbrypk".split("").map(function (c) { return "chip-" + c; })).forEach(function (n) { new Image().src = A(n); });
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  document.addEventListener("scroll", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-scr"); if (k && e.target.closest(".qkx")) scr[k] = e.target.scrollTop; }, true);

  V.quacks = {
    cls: "qk-on",
    full: function () { return true; },
    intro: function () { U = window.MK_UI; load(); return intro(); },
    view: function (P) {
      U = window.MK_UI; load(); watch(P);
      return (S().status === "ended" || P.step === "over" ? endView(P) : P.step === "buy" ? (bang > Date.now() && layout() === "phone" ? brewView(Object.assign({}, P, { step: "brew" })) : buyView(P)) : brewView(P)) + sheetHtml(P);
    },
    reset: reset,
    click: function (a, v) {
      U = window.MK_UI; var P = S().party;
      if (a === "sheet") {
        if (v) { back = document.activeElement && document.activeElement.id; sheet = v; scr.dlg = 0; U.render(); return focus("qkdt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P || !P.me || (sent && sent === key)) return;
      var p = P.players[S().me];
      if (P.step === "brew") {
        if (!brewing(P)) return;
        if (a === "blue") return P.me.blue && act("blue", { i: v === "none" ? "none" : Number(v) });
        if (P.me.blue) return;
        if (a === "draw" || a === "stop" || a === "flask") return act(a);
        return;
      }
      if (P.step !== "buy" || p.ready) return;
      if (a === "choose") return p.boom && !P.me.choice && act("choose", { c: v });
      if (a === "pick") {
        if (!canBuy(P) || !P.price[v]) return;
        if (sel.indexOf(v) >= 0) sel = sel.filter(function (x) { return x !== v; });
        else { var keep = sel.filter(function (x) { return x.charAt(0) !== v.charAt(0); }); if (keep.length >= 2 || cost(P, keep) + P.price[v] > P.me.eval.coins) return; sel = keep.concat([v]); }
        return U.render();
      }
      if (a === "clear") { sel = []; return U.render(); }
      if (a === "buy") return canBuy(P) && sel.length && act("buy", { chips: sel.join(",") });
      if (a === "ruby") return act("ruby", { what: v });
      if (a === "done") return !sel.length && act("done");
    },
  };

  // ── 鍵盤：Esc 關閉浮層，Tab 留在浮層裡 ──
  document.addEventListener("keydown", function (e) {
    if (!document.querySelector(".qk-app")) return;
    var dlg = document.querySelector(".qk-dlg");
    if (e.key === "Escape" && sheet) { e.preventDefault(); return V.quacks.click("sheet", ""); }
    if (e.key === "Tab" && dlg) { var f = [].filter.call(dlg.querySelectorAll("button,input,a[href]"), function (x) { return !x.disabled && x.getClientRects().length; }); if (!f.length) return; var i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".qk-app")) U.render(); }, 80); });
})();
