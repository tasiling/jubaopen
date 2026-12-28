// 撲克牌系列（大老二、牌七、撿紅點、十三支、德州撲克、21 點、10 點半）的畫面：共用一張牌桌，玩家坐在四個邊、自己在下面
// 選到這幾款才下載（build.py 打包成 g/pk.js）；主程式 app.js 透過 MK_VIEWS 呼叫 view()、click()、painted()。動畫和音效在 pk/fx.js，樣式在 pk/pk.css
(function () {
  "use strict";
  var V = (window.MK_VIEWS = window.MK_VIEWS || {}), MC = window.MK_CARDS, K = (window.MK_PK = { IMG: "pk/img/", VER: "?v=@@PK_V@@" });
  var S = null, me = null;
  function U() { return window.MK_UI; }
  function N(id) { return U().N(id); }
  function esc(t) { return U().esc(t); }
  function face(id) { return U().NX.face(id); }
  function clean(t) { return String(t || "").replace(/🤖\s*/g, ""); }
  function send(a, d) { U().send(a, d); }
  function draw() { U().render(); }
  function snd(k) { if (K.snd) K.snd(k); }

  // ═════════ 牌 ═════════
  var SU = "SHDC", SN = { S: "黑桃", H: "紅心", D: "方塊", C: "梅花" }, RT = { 1: "A", 11: "J", 12: "Q", 13: "K" };
  function rk(c) { return Number(c.slice(1)); }
  function rt(c) { return RT[rk(c)] || String(rk(c)); }
  function cname(c) { return SN[c.charAt(0)] + " " + rt(c); }
  // cls 加 m 是小牌面（只有大的點數和花色）；o.a 有值就是可以按的
  function pc(c, cls, o) {
    o = o || {};
    if (c === "back") return '<span class="pk-c back ' + (cls || "") + '"' + (o.css ? ' style="' + o.css + '"' : "") + "></span>";
    var T = o.a ? "button" : "span", bp = (((rk(c) - 1) / 12) * 100).toFixed(2) + "% " + ((SU.indexOf(c.charAt(0)) / 3) * 100).toFixed(2) + "%";
    return "<" + T + ' class="pk-c ' + (cls || "") + '" data-c="' + c + '"' + (o.a ? ' data-a="' + o.a + '" data-v="' + c + '" aria-label="' + cname(c) + (o.lab || "") + '"' : "") + (o.off ? " disabled" : "") + ' style="background-position:' + bp + (o.css ? ";" + o.css : "") + '">' + (o.in || "") + "</" + T + ">";
  }
  function row(cs, cls) { return cs.map(function (c) { return pc(c, cls); }).join(""); }

  // ═════════ 手牌：排序、兩排交疊 ═════════
  var sortBy = {}, SORTS = [["rank", "點數"], ["suit", "花色"], ["combo", "牌型"]];
  try { sortBy = JSON.parse(localStorage.getItem("mk_handSort") || "{}") || {}; } catch (e) {}
  var SV0 = { C: 0, D: 1, H: 2, S: 3 };
  // 各遊戲的點數大小：大老二 3 最小 2 最大；十三支 A 最大；其他 A 最小
  function val(kind, c) { var r = rk(c), s = SV0[c.charAt(0)]; return (kind === "big2" ? (r === 1 ? 11 : r === 2 ? 12 : r - 3) : kind === "chinese" ? (r === 1 ? 14 : r) : r) * 4 + s; }
  function groups(kind, cards) {
    var mode = sortBy[kind] || (kind === "sevens" ? "suit" : "rank"), by = function (a, b) { return val(kind, a) - val(kind, b); };
    if (mode === "suit") return ["S", "H", "C", "D"].map(function (s) { return cards.filter(function (c) { return c.charAt(0) === s; }).sort(by); }).filter(function (g) { return g.length; });
    if (mode === "combo") {
      var B = {}; cards.forEach(function (c) { var r = c.slice(1); (B[r] = B[r] || []).push(c); });
      var ks = Object.keys(B), multi = ks.filter(function (r) { return B[r].length > 1; }).map(function (r) { return B[r].sort(by); }).sort(function (a, b) { return b.length - a.length || val(kind, a[0]) - val(kind, b[0]); });
      var one = ks.filter(function (r) { return B[r].length === 1; }).map(function (r) { return B[r][0]; }).sort(by); return multi.concat(one.length ? [one] : []);
    }
    return [cards.slice().sort(by)];
  }
  function sortBtn(kind) { var m = sortBy[kind] || (kind === "sevens" ? "suit" : "rank"); return '<button class="pt-sort" data-a="x.sort" data-v="' + kind + '" aria-label="手牌排序"><i></i>' + SORTS.filter(function (o) { return o[0] === m; })[0][1] + "</button>"; }
  // 手牌超過 8 張：手機排成兩排、下排疊在上排上面，露出每張牌的點數和花色；電腦一排
  function hand(kind, cards, fn, my) {
    var L = [], gaps = 0;
    groups(kind, cards).forEach(function (g, gi) { g.forEach(function (c, i) { var o = fn(c); if (gi && !i) { o.cls += " gp"; } L.push([c, o]); }); });
    var n = L.length, half = Math.ceil(n / 2), rows = n > 8 ? [L.slice(0, half), L.slice(half)] : [L], k = 1;
    rows.forEach(function (R, i) { var g = R.filter(function (x, j) { return j && / gp/.test(x[1].cls); }).length; gaps = L.filter(function (x) { return / gp/.test(x[1].cls); }).length; k = Math.max(k, R.length + g * 0.3); });
    return '<div class="pk-hand' + (my ? " my" : "") + (rows.length > 1 ? " two" : "") + '" style="--k:' + Math.max(5, k).toFixed(2) + ";--n:" + Math.max(5, n + gaps * 0.3).toFixed(2) + '">' + rows.map(function (R) { return '<div class="pk-hr">' + R.map(function (x) { return pc(x[0], x[1].cls, x[1]); }).join("") + "</div>"; }).join("") + "</div>";
  }
  function tray(h, cls) { return '<div class="px sm wood pk-tray ' + (cls || "") + '">' + h + "</div>"; }

  // ═════════ 牌桌：座位、中間、提示列 ═════════
  // 座位從自己的下一位開始順時針排：左邊由下往上、上面由左往右、右邊由上往下。字母是哪一邊，數字是沿著那一邊的位置（%）；p 手機、d 電腦
  var EDGE = {
    p: { 1: ["t50"], 2: ["l47", "r47"], 3: ["l47", "t50", "r47"], 4: ["l50", "t27", "t73", "r50"], 5: ["l73", "l33", "t50", "r33", "r73"], 6: ["l70", "l40", "t27", "t73", "r40", "r70"], 7: ["l76", "l50", "l24", "t50", "r24", "r50", "r76"] },
    d: { 1: ["t50"], 2: ["l47", "r47"], 3: ["l47", "t50", "r47"], 4: ["l47", "t32", "t68", "r47"], 5: ["l47", "t24", "t50", "t76", "r47"], 6: ["l66", "l28", "t34", "t66", "r28", "r66"], 7: ["l66", "l28", "t26", "t50", "t74", "r28", "r66"] },
  };
  var BANK_EDGE = { 0: [], 1: ["l62"], 2: ["l62", "r62"], 3: ["l83", "l53", "r62"], 4: ["l83", "l53", "r53", "r83"], 5: ["l87", "l61", "l35", "r53", "r83"], 6: ["l87", "l61", "l35", "r35", "r61", "r87"] };
  function order(ids) { var i = ids.indexOf(me); return i > 0 ? ids.slice(i).concat(ids.slice(0, i)) : ids.slice(); }
  function clock(on, own) { // 頭像外圈的倒數；自己的再加上秒數
    if (!on || !S.timerEndsAt) return "";
    if (S.botTime) return '<i class="rg think"></i>';
    return '<i class="rg" data-ring="' + S.timerEndsAt + '" data-total="' + Math.max(1, S.timerEndsAt - (S.timerStartsAt || S.now)) + '" data-low="' + S.timerEndsAt + '"></i>' + (own ? '<em class="sc" data-low="' + S.timerEndsAt + '" data-left="' + S.timerEndsAt + '"></em>' : "");
  }
  function pState(id) { var p = (S.players || []).filter(function (x) { return x.id === id; })[0]; return !p ? "" : p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  // o：turn 輪到他、sub 名字下面那行、tag [字, 樣式]、mk 頭像左上的小標（莊）、x 其他內容、cls
  function seat(id, at, o) {
    var own = id === me, off = pState(id), pos = own || !at ? "" : " p-" + at[0].charAt(0) + " d-" + at[1].charAt(0);
    return '<div class="pt-seat' + pos + (own ? " me" : "") + (o.turn ? " turn" : "") + (off ? " off" : "") + (o.cls ? " " + o.cls : "") + '" data-id="' + esc(id) + '"' + (at && !own ? ' style="--p:' + at[0].slice(1) + ";--d:" + at[1].slice(1) + '"' : "") + ">" +
      '<div class="pt-who"><span class="pf">' + clock(o.turn, own) + face(id) + (own ? '<i class="you">你</i>' : "") + (o.mk || "") + (o.tag ? '<i class="tg ' + (o.tag[1] || "") + '">' + o.tag[0] + "</i>" : "") + "</span><div><b>" + N(id) + "</b><small>" + (off || o.sub || "") + "</small></div></div>" + (o.x || "") + "</div>";
  }
  function seats(ids, fn, edge) {
    var L = order(ids), own = L[0] === me, m = L.length - (own ? 1 : 0);
    return L.map(function (id, i) { var k = own ? i - 1 : i, E = edge ? edge[m] : null; return seat(id, k < 0 ? null : [(E || EDGE.p[m])[k], (E || EDGE.d[m])[k]], fn(id, i)); }).join("");
  }
  function table(h, cls, css) { return '<div class="ptb ' + (cls || "") + '"' + (css ? ' style="' + css + '"' : "") + '><div class="pt-in">' + h + "</div></div>"; }
  function fan(n, hot) { var h = ""; for (var i = 0; i < Math.min(13, n); i++) h += "<s></s>"; return '<span class="fan' + (hot && n ? " hot" : "") + (n ? "" : " no") + '" style="--n:' + Math.max(1, Math.min(13, n)) + '">' + h + "<em>" + (n || "出完") + "</em></span>"; }
  function say(t, sub) { return '<div class="pt-say"><div class="head">' + t + "</div>" + (sub ? '<div class="desc">' + sub + "</div>" : "") + "</div>"; }
  function bar(l, r, cls) { return '<div class="pt-bar ' + (cls || "") + '">' + l + (r ? '<div class="pt-bt">' + r + "</div>" : "") + "</div>"; }
  function winner(id, t) { return '<div class="pt-mid end"><span class="pf xl">' + face(id) + "</span><b>" + N(id) + "</b><span>" + t + "</span></div>"; }
  function lastTxt(P) { return P.last ? esc(clean(P.last.text)) : ""; }
  function go(a, t, sub, off, cls) { return '<button class="btn primary pt-go ' + (cls || "") + '" data-a="' + a + '"' + (off ? " disabled" : "") + "><span>" + t + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</button>"; }
  function btn(a, v, t, sub, off, cls) { return '<button class="btn pt-b ' + (cls || "") + '" data-a="' + a + '"' + (v !== "" ? ' data-v="' + v + '"' : "") + (off ? " disabled" : "") + "><span>" + t + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</button>"; }
  function sgn(n) { return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n); }
  function delta(n) { return '<strong class="dl ' + (n > 0 ? "up" : n < 0 ? "dn" : "") + '">' + sgn(n) + "</strong>"; }
  function kinds(have, cnt, pick, a) { return '<div class="pk-kinds' + (have.length > 3 ? " many" : "") + '">' + have.map(function (k) { var n = cnt[k[0]].length, on = pick.kind === k[0]; return '<button class="pk-k' + (on ? " on" : "") + '" data-a="' + a + '" data-v="' + k[0] + '">' + k[1] + "<small>" + (on && n > 1 ? pick.i + 1 + "/" + n : n) + "</small></button>"; }).join("") + "</div>"; }
  function wait(t) { return say(t, S.timerEndsAt ? '<span data-left="' + S.timerEndsAt + '"></span> 秒後繼續' : ""); }
  function set(P) { S = U().S(); me = S.me; return P; }
  var tapped = {}; K.tapped = tapped; // 牌在手上的位置（打出去的時候從那裡飛）
  function hold(cs) { Object.keys(tapped).forEach(function (k) { delete tapped[k]; }); cs.forEach(function (c) { var e = document.querySelector('.pk-hand .pk-c[data-c="' + c + '"]'); if (e) { var r = e.getBoundingClientRect(); tapped[c] = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; } }); tapped.at = Date.now(); }
  function toggle(L, c) { var i = L.indexOf(c); if (i >= 0) L.splice(i, 1); else L.push(c); }
  function doSort(kind) { var m = sortBy[kind] || (kind === "sevens" ? "suit" : "rank"), i = SORTS.map(function (o) { return o[0]; }).indexOf(m); sortBy[kind] = SORTS[(i + 1) % 3][0]; try { localStorage.setItem("mk_handSort", JSON.stringify(sortBy)); } catch (e) {} snd("deal3"); draw(); }

  // ═════════ 大老二 ═════════
  var B = { sel: [], key: null, pick: { kind: null, i: 0 }, ck: null, opts: null, can: {} };
  var BK = [["single", "單張"], ["pair", "一對"], ["straight", "順子"], ["house", "葫蘆"], ["quads", "鐵支"], ["sflush", "同花順"]];
  // 手上所有能出的牌型（壓得過桌上、第一手含梅花 3），同一種只留一組代表，從小排到大；can 是用得到的牌
  function b2opts(P) {
    var key = P.hand.join(",") + "|" + (P.table ? P.table.cards.join(",") : "") + "|" + (P.first ? 1 : 0);
    if (B.ck === key) return B.opts;
    var tt = P.table ? MC.b2type(P.table.cards) : null, o = {}, seen = {}, can = {};
    MC.b2all(P.hand).forEach(function (cards) {
      var t = MC.b2type(cards);
      if (!t || (P.first && cards.indexOf("C3") < 0) || (tt && !MC.b2beats(t, tt))) return;
      cards.forEach(function (c) { can[c] = 1; });
      var srt = MC.b2sort(cards), ranks = srt.map(function (c) { return c.slice(1); }).join(",");
      var sig = t.kind + "|" + (t.kind === "single" || t.kind === "pair" || t.kind === "sflush" ? srt.join(",") : ranks);
      if (t.kind === "quads") { var cnt = {}; srt.forEach(function (c) { cnt[c.slice(1)] = (cnt[c.slice(1)] || 0) + 1; }); sig = "quads|" + Object.keys(cnt).filter(function (r) { return cnt[r] === 4; })[0]; }
      var w = t.cat * 1000 + t.val * 4 + MC.b2val(srt[srt.length - 1]) / 100;
      if (seen[sig] && seen[sig].w <= w) return;
      if (seen[sig]) o[t.kind].splice(o[t.kind].indexOf(seen[sig]), 1);
      seen[sig] = { cards: srt, w: w }; (o[t.kind] = o[t.kind] || []).push(seen[sig]);
    });
    Object.keys(o).forEach(function (k) { o[k].sort(function (a, b) { return a.w - b.w; }); });
    B.ck = key; B.opts = o; B.can = can; return o;
  }
  function b2state(P) { // 選起來的牌能不能出：[可以, 按鈕上的小字]
    if (!B.sel.length) return [false, ""];
    var t = MC.b2type(B.sel), tt = P.table ? MC.b2type(P.table.cards) : null, k = t && BK.filter(function (x) { return x[0] === t.kind; })[0][1];
    if (!t) return [false, "不成牌型"];
    if (P.first && B.sel.indexOf("C3") < 0) return [false, "須含梅花 3"];
    if (tt && !MC.b2beats(t, tt)) return [false, k + "壓不過"];
    return [true, k];
  }
  V.big2 = {
    multi: true,
    view: function (P) {
      set(P);
      var mine = P.step === "play" && P.turn === me, end = P.step === "roundEnd" && P.roundEnd, key = P.round + "|" + P.hand.length, A = P.acts || {};
      if (key !== B.key) { B.key = key; B.sel = []; B.pick = { kind: null, i: 0 }; }
      B.sel = B.sel.filter(function (c) { return P.hand.indexOf(c) >= 0; });
      var h = seats(P.seats, function (id) {
        var o = { turn: P.step === "play" && P.turn === id, sub: P.score[id] + " 分" }, n = P.counts[id] || 0;
        if (end) { var d = end.detail.filter(function (x) { return x.id === id; })[0]; o.cls = id === end.win ? "won" : ""; o.x = delta(d ? -d.pay : end.gain) + (d && id !== me ? '<span class="lf">' + row(end.hands[id] || [], "m") + "</span>" : ""); return o; }
        if (A[id] === "pass") o.tag = ["過", "gr"]; else if (P.table && P.table.by === id) o.tag = [P.table.kind, "go"];
        if (id !== me) o.x = fan(n, n <= 2); else if (n && n <= 2) o.tag = o.tag || ["剩 " + n + " 張", "pk"];
        return o;
      });
      var T = P.trick && P.trick.length ? P.trick : P.table ? [{ by: P.table.by, cards: P.table.cards }] : [];
      if (end) h += winner(end.win, "最先出完，贏得 " + end.gain + " 分");
      else if (P.table) h += '<div class="pt-pile">' + T.map(function (t, i) { var last = i === T.length - 1; return '<div class="pl-r ' + (last ? "now" : "old o" + (T.length - 1 - i)) + '" style="--k:' + t.cards.length + '">' + row(t.cards) + "</div>"; }).join("") + '</div><div class="pt-lab"><b>' + P.table.kind + "</b>" + N(P.table.by) + "</div>";
      else h += '<div class="pt-mid free"><i class="em"></i><b>' + (P.turn === me ? "你" : N(P.turn)) + " 先出牌</b><span>" + (P.first ? "第一手須包含梅花 3" : "可以出任何牌型") + "</span></div>";
      h = table(h + (end || !P.hand.length ? "" : sortBtn("big2")), "k2");
      if (end) return h + bar(wait(P.round >= P.rounds ? "本局結束" : "準備下一局"), "") + tray(P.hand.length ? hand("big2", P.hand, function () { return { cls: "dim" }; }) : '<div class="pk-empty">你出完手牌，這一局獲勝！</div>');
      var L, R = "", st = b2state(P);
      if (mine) {
        var o = b2opts(P), have = BK.filter(function (k) { return o[k[0]] && o[k[0]].length; });
        L = have.length ? kinds(have, o, B.pick, "x.kind") : say("沒有能壓過的牌", "只能過");
        R = (P.table ? '<button class="mjb b-pass' + (have.length ? "" : " hot") + '" data-a="x.pass" aria-label="過" title="過"><span>過</span></button>' : "") + (have.length ? go("x.play", "出牌", st[1] || "先選牌", !st[0]) : "");
      } else L = say(P.turn ? "輪到 " + N(P.turn) : "", lastTxt(P));
      return h + bar(L, R) + tray(hand("big2", P.hand, function (c) { return { a: "x.card", cls: (B.sel.indexOf(c) >= 0 ? "sel" : "") + (mine && P.table && !B.can[c] ? " dim" : "") }; }, mine));
    },
    sel: function () { return B.sel; },
    click: function (a, v) {
      var P = U().S().party;
      if (a === "sort") return doSort(v);
      if (a === "card") { toggle(B.sel, v); B.pick = { kind: null, i: 0 }; snd("pick"); return draw(); }
      if (a === "kind") {
        var L = b2opts(P)[v] || []; if (!L.length) return;
        B.pick = { kind: v, i: B.pick.kind === v ? (B.pick.i + 1) % L.length : 0 }; B.sel = L[B.pick.i].cards.slice(); snd("pick"); return draw();
      }
      if (a === "pass") { B.sel = []; return send("pass"); }
      if (a === "play") {
        if (P.turn !== U().S().me || P.step !== "play") return U().toast("還沒輪到你");
        var st = b2state(P); if (!st[0]) return U().toast(st[1] || "先選要出的牌");
        hold(B.sel); send("play", { cards: B.sel.join(",") });
      }
    },
    reset: function () { B.key = null; B.sel = []; },
  };

  // ═════════ 牌七 ═════════
  var Q = { sel: null, key: null };
  V.sevens = {
    view: function (P) {
      set(P);
      var mine = P.step === "play" && P.turn === me, end = P.step === "roundEnd" && P.roundEnd, key = P.round + "|" + P.hand.length + "|" + P.turn, cover = mine && !P.legal.length, least = end ? Math.min.apply(null, P.seats.map(function (id) { return end.pen[id]; })) : 0;
      if (key !== Q.key) { Q.key = key; Q.sel = null; }
      var h = seats(P.seats, function (id) {
        var n = P.counts[id] || 0, cv = P.coveredCount[id] || 0, o = { turn: P.step === "play" && P.turn === id, sub: P.rounds > 1 ? "累計 " + P.score[id] : "" };
        if (end) { o.cls = end.pen[id] === least ? "won" : ""; o.sub = "累計 " + P.score[id]; o.x = '<strong class="dl ' + (end.pen[id] ? "dn" : "up") + '">' + (end.pen[id] ? "蓋 " + end.pen[id] + " 點" : "沒有蓋牌") + "</strong>" + (end.covered[id].length ? '<span class="lf">' + row(end.covered[id], "m") + "</span>" : ""); return o; }
        o.x = (id === me ? "" : fan(n, n <= 2)) + '<span class="cv' + (cv ? "" : " no") + '" title="蓋了 ' + cv + ' 張"><s></s>蓋 ' + cv + "</span>";
        return o;
      });
      h += '<div class="sv">' + ["S", "H", "D", "C"].map(function (s) {
        var R = P.rows[s], x = "";
        for (var r = 1; r <= 13; r++) {
          var c = s + r, on = R && r >= R[0] && r <= R[1], can = mine && P.legal.indexOf(c) >= 0;
          x += on ? pc(c, "m" + (P.mv && P.mv.card === c ? " last" : ""), { css: "--i:" + (r - 1) }) : "<" + (can ? 'button data-a="x.card" data-v="' + c + '" aria-label="接 ' + cname(c) + '"' : "span") + ' class="sl' + (can ? " can" : "") + (Q.sel === c ? " tgt" : "") + (r === 7 ? " sv7" : "") + (s === "H" || s === "D" ? " rd" : "") + '" style="--i:' + (r - 1) + '"><b>' + (RT[r] || r) + "</b></" + (can ? "button" : "span") + ">";
        }
        return '<div class="sv-r s' + s + (R && R[0] === 1 && R[1] === 13 ? " full" : "") + '">' + x + "</div>";
      }).join("") + "</div>";
      if (end) h += winner(P.seats.filter(function (id) { return end.pen[id] === least; })[0], least ? "蓋牌最少，只有 " + least + " 點" : "一張都沒蓋");
      h = table(h + (end || !P.hand.length ? "" : sortBtn("sevens")), "k7" + (end ? " end" : ""));
      if (end) return h + bar(wait(P.round >= P.rounds ? "本局結束" : "準備下一局"), "") + tray('<div class="pk-empty">' + (end.pen[me] === least ? "你蓋的點數最少！" : "你蓋了 " + (end.pen[me] || 0) + " 點") + "</div>");
      var sum = P.myCovered.reduce(function (t, c) { return t + rk(c); }, 0), L, R2 = "";
      if (cover) { L = say("沒有可以接的牌", "選 1 張蓋起來，點數會扣分"); R2 = go("x.play", "蓋牌", Q.sel ? rk(Q.sel) + " 點" : "先選牌", !Q.sel, "cv"); }
      else if (mine) { L = say("輪到你接牌", "發亮的牌可以接"); R2 = go("x.play", "打出", Q.sel ? cname(Q.sel) : "先選牌", !Q.sel); }
      else L = say(P.turn ? "輪到 " + N(P.turn) : "", sum ? "你蓋了 " + P.myCovered.length + " 張，共 " + sum + " 點" : lastTxt(P));
      return h + bar(L, R2) + tray(P.hand.length ? hand("sevens", P.hand, function (c) { var ok = mine && (cover || P.legal.indexOf(c) >= 0); return { a: ok ? "x.card" : "", cls: (Q.sel === c ? "sel" : "") + (mine && !ok ? " dim" : ok && !cover ? " lit" : "") }; }, mine) : '<div class="pk-empty">你的牌都出完了</div>');
    },
    sel: function () { return Q.sel ? [Q.sel] : []; },
    click: function (a, v) {
      if (a === "sort") return doSort(v);
      if (a === "card" && Q.sel !== v) { Q.sel = v; snd("pick"); return draw(); }
      if (a === "card" || a === "play") {
        var P = U().S().party, c = a === "card" ? v : Q.sel; if (!c || P.turn !== U().S().me) return;
        hold([c]); send(P.legal.length ? "play" : "cover", { card: c });
      }
    },
    reset: function () { Q.key = null; Q.sel = null; },
  };

  // ═════════ 撿紅點 ═════════
  var F = { sel: null, key: null };
  V.fishing = {
    view: function (P) {
      set(P);
      var mine = P.turn === me && P.step === "play", flip = P.step === "flip" && P.flip, pick = flip && P.turn === me, end = P.step === "roundEnd" && P.roundEnd, key = P.round + "|" + P.hand.length + "|" + P.turn + "|" + P.step, pv = P.pval || {};
      if (key !== F.key) { F.key = key; F.sel = null; }
      var ms = mine && F.sel ? P.matches[F.sel] || [] : [], tg = pick ? P.flip.options : ms, best = end ? Math.max.apply(null, P.seats.map(function (id) { return end.pts[id]; })) : 0;
      var h = seats(P.seats, function (id) {
        var o = { turn: !end && P.turn === id, sub: '<b class="ptn">' + P.pts[id] + "</b> 分" }, W = (P.wonTop && P.wonTop[id]) || [], n = P.wonCount[id] || 0;
        if (end) { o.cls = end.pts[id] === best ? "won" : ""; o.x = delta(Math.round(end.pts[id] - end.standard)); return o; }
        o.x = '<span class="wn' + (n ? "" : " no") + '">' + (n ? row(W, "m") + (n > W.length ? '<span class="pk-c back"></span>' : "") + "<em>" + n + " 張</em>" : "") + "</span>" + (P.rounds > 1 ? "" : "");
        return o;
      });
      h += '<div class="deck"><span class="pk-c back"></span><span class="pk-c back"></span><span class="pk-c back"></span><em>' + P.pile + "</em></div>" + (flip ? '<div class="flp"><small>翻開</small>' + pc(P.flip.card, "lit") + "</div>" : "");
      var n = P.table.length; if (end) h += winner(P.seats.filter(function (id) { return end.pts[id] === best; })[0], "吃到最多，" + best + " 分"); else h += '<div class="sea n' + n + '" style="--c:' + (n <= 4 ? Math.max(2, n) : n <= 8 ? 4 : 5) + ";--r:" + Math.max(1, Math.ceil(n / (n <= 8 ? 4 : 5))) + '">' + P.table.map(function (c) { var t = tg.indexOf(c) >= 0, p = pv[c]; return pc(c, t ? "tgt" : tg.length ? "dim" : "", { a: t ? "x.take" : "", in: p && t ? "<u>+" + (p + (pv[flip ? P.flip.card : F.sel] || 0)) + "</u>" : "" }); }).join("") + (n ? "" : '<div class="pt-mid free"><i class="em"></i><b>海底沒有牌</b></div>') + "</div>";
      h = table(h + (end || !P.hand.length ? "" : sortBtn("fishing")), "kf");
      if (end) return h + bar(wait(P.round >= P.rounds ? "本局結束" : "準備下一局"), "") + tray('<div class="pk-empty">你吃到 ' + end.pts[me] + " 分，標準分是 " + Math.round(end.standard * 10) / 10 + " 分</div>");
      var L, R = "", eq = function (a, b) { return '<span class="eq">' + pc(a, "m") + "<i>＋</i>" + pc(b, "m") + "<i>＝</i><b>" + (rk(a) >= 10 ? "同點數" : "10") + "</b></span>"; };
      if (pick) L = say("選擇要吃哪一張", "翻開 " + cname(P.flip.card));
      else if (mine && F.sel) {
        if (ms.length === 1) { var g = (pv[F.sel] || 0) + (pv[ms[0]] || 0); L = '<div class="pt-eq">' + eq(F.sel, ms[0]) + "<strong>" + (g ? "+" + g + " 分" : "沒有分數") + "</strong></div>"; R = go("x.play", "吃牌", g ? "+" + g + " 分" : ""); }
        else if (ms.length) { L = say("要吃哪一張？", "點海底發亮的牌"); }
        else { L = say("吃不到牌", "會放進海底"); R = go("x.play", "打出", cname(F.sel)); }
      } else if (mine) L = say("輪到你出牌", "有標「吃」的牌可以吃海底");
      else L = say(P.turn ? "輪到 " + N(P.turn) : "", lastTxt(P));
      return h + bar(L, R) + tray(P.hand.length ? hand("fishing", P.hand, function (c) {
        var M = mine ? P.matches[c] || [] : [], g = M.length ? Math.max.apply(null, M.map(function (x) { return pv[x] || 0; })) + (pv[c] || 0) : 0;
        return { a: mine ? "x.card" : "", cls: (F.sel === c ? "sel" : "") + (M.length ? " eat" : ""), in: M.length ? "<u>吃" + (g ? " +" + g : "") + "</u>" : "" };
      }, mine) : '<div class="pk-empty">你的牌都出完了</div>');
    },
    sel: function () { return F.sel ? [F.sel] : []; },
    click: function (a, v) {
      var P = U().S().party;
      if (a === "sort") return doSort(v);
      if (a === "take") { if (P.step === "flip") return send("flipTake", { target: v }); if (F.sel) { hold([F.sel]); send("play", { card: F.sel, target: v }); } return; }
      if (a === "card" && F.sel !== v) { F.sel = v; snd("pick"); return draw(); }
      if (a === "card" || a === "play") {
        var M = P.matches[F.sel] || []; if (!F.sel) return;
        if (M.length > 1) return U().toast("這張可以吃好幾張，請點海底要吃的那一張");
        hold([F.sel]); send("play", M.length ? { card: F.sel, target: M[0] } : { card: F.sel });
      }
    },
    reset: function () { F.key = null; F.sel = null; },
  };

  // ═════════ 十三支 ═════════
  var C = { L: { head: [], mid: [], tail: [] }, sel: [], key: null, pick: { kind: null, i: 0 }, ck: null, opts: null }, LN = { head: ["頭道", 3], mid: ["中道", 5], tail: ["尾道", 5] }, LK = ["head", "mid", "tail"];
  var CK = [["sflush", "同花順"], ["quads", "鐵支"], ["house", "葫蘆"], ["flush", "同花"], ["straight", "順子"], ["trips", "三條"], ["twopair", "兩對"], ["pair", "一對"]];
  function pr(c) { var r = rk(c); return r === 1 ? 14 : r; }
  // 還沒排的牌裡有哪些牌型（每種從大排到小，同樣點數的只留一組）
  function cpOpts(free) {
    var key = free.join(","); if (C.ck === key) return C.opts;
    var out = {}, seen = {}, add = function (k, cards, e, sig) { if (seen[k + sig]) return; seen[k + sig] = 1; out[k].push({ cards: cards, e: e }); };
    CK.forEach(function (k) { out[k[0]] = []; });
    if (free.length >= 5) MC.combos(free, 5).forEach(function (f) {
      var e = MC.eval5(f), k = { 8: "sflush", 7: "quads", 6: "house", 5: "flush", 4: "straight" }[e[0]];
      if (!k) return;
      if (k === "quads") return add(k, f.filter(function (c) { return pr(c) === e[1]; }), [7, e[1]], e[1]);
      add(k, f, e, k === "flush" || k === "sflush" ? f.slice().sort().join() : e.slice(1, 3).join());
    });
    var by = {}; free.forEach(function (c) { var r = pr(c); (by[r] = by[r] || []).push(c); });
    var rs = Object.keys(by).map(Number).sort(function (a, b) { return b - a; }), ps = rs.filter(function (r) { return by[r].length >= 2; });
    rs.forEach(function (r) { if (by[r].length >= 3) add("trips", by[r].slice(0, 3), [3, r], r); if (by[r].length >= 2) add("pair", by[r].slice(0, 2), [1, r], r); });
    for (var a = 0; a < ps.length; a++) for (var b = a + 1; b < ps.length; b++) add("twopair", by[ps[a]].slice(0, 2).concat(by[ps[b]].slice(0, 2)), [2, ps[a], ps[b]], ps[a] + "-" + ps[b]);
    Object.keys(out).forEach(function (k) { out[k].sort(function (x, y) { return MC.pkcmp(y.e, x.e); }); out[k] = out[k].slice(0, 12); });
    C.ck = key; return (C.opts = out);
  }
  function lname(P, k, L) { if (L.length !== LN[k][1]) return ""; return P.cats[(k === "head" ? MC.eval3(L) : MC.eval5(L))[0]]; }
  function laneSort(L) { return L.slice().sort(function (a, b) { return pr(a) - pr(b) || val("chinese", a) - val("chinese", b); }); }
  function ud(n) { return n > 0 ? "up" : n < 0 ? "dn" : ""; }
  function pile(n) { var h = "", k = Math.min(7, Math.ceil(n / 3)); for (var i = 0; i < k; i++) h += '<s style="--c:' + [3, 0, 1, 4, 2][i % 5] + ";--i:" + i + '"></s>'; return '<i class="cp-st" style="--h:' + k + '">' + h + "</i>"; }
  // 十三支亮牌的節奏：每一道第 j 張在開始後幾毫秒翻（五張的最後一張停一下才開）、全部翻完是幾毫秒
  K.CATW = ["high", "pair", "twopair", "trips", "straight", "flush", "house", "quads", "sflush"];
  K.cpCard = function (n, j) { return 420 + j * 150 + (n === 5 && j === 4 ? 420 : 0); };
  K.cpOpen = function (n) { return K.cpCard(n, n - 1) + (n === 5 ? 420 : 330); };
  K.cpT = function (P) { return P.result.times || { lane: [600, 2800, 5800], back: 9000, gun: 9600, homer: 12450, end: 12650, all: 15000 }; };
  // 每一道最大的是誰（平手可以不只一家）、每家那一道淨贏幾分；特殊牌型不比三道
  K.cpBest = function (P, best, sum) {
    var R = P.result; P.seats.forEach(function (id) { sum[id] = [0, 0, 0]; }); for (var i = 0; i < 3; i++) best[i] = P.seats.filter(function (id) { return !R.info[id].special; });
    Object.keys(R.pair).forEach(function (k) { var p = R.pair[k]; p.lanes.forEach(function (v, i) { sum[p.a][i] += v; sum[p.b][i] -= v; if (v) best[i] = best[i].filter(function (id) { return id !== (v > 0 ? p.b : p.a); }); }); });
  };
  K.cpPh = function (P, t) { var T = K.cpT(P); return t >= T.back ? "e" : t >= T.lane[2] ? "2" : t >= T.lane[1] ? "1" : t >= T.lane[0] ? "0" : "s"; };
  V.chinese = {
    multi: true,
    view: function (P) {
      set(P);
      if (C.key !== P.round) { C.key = P.round; C.L = { head: [], mid: [], tail: [] }; C.sel = []; C.pick = { kind: null, i: 0 }; }
      if (P.step === "reveal" && P.result) return this.show(P);
      var sent = !!P.mine, L = sent ? P.mine : C.L, used = L.head.concat(L.mid, L.tail), free = P.hand.filter(function (c) { return used.indexOf(c) < 0; }), full = !free.length && used.length === 13, bad = full && !MC.cpValid(L), wrong = "";
      C.sel = C.sel.filter(function (c) { return free.indexOf(c) >= 0; });
      if (bad) wrong = MC.pkcmp(MC.eval3(L.head), MC.eval5(L.mid)) > 0 ? "head" : "mid";
      var h = seats(P.seats, function (id) { return { sub: P.score[id] + " 分", turn: id === me && !sent, tag: P.ready[id] ? ["排好了", "go"] : id === me ? null : ["排牌中", "gr"] }; });
      h += '<div class="cp">' + LK.map(function (k) {
        var n = LN[k][1], X = L[k], can = !sent && C.sel.length && X.length + C.sel.length <= n, x = laneSort(X).map(function (c) { return pc(c, "", { a: sent || C.sel.length ? "" : "x.back", lab: "，拿回手上" }); }).join("");
        for (var i = X.length; i < n; i++) x += '<span class="pk-c slot"></span>';
        return '<div class="cp-l' + (can ? " can" : "") + (bad && (wrong === k || (wrong === "head" && k === "mid") || (wrong === "mid" && k === "tail")) ? " bad" : "") + '"' + (can ? ' role="button" data-a="x.put" data-v="' + k + '" aria-label="放到' + LN[k][0] + '"' : "") + "><small>" + LN[k][0] + "<em>" + (lname(P, k, X) || X.length + "/" + n) + '</em></small><span class="cp-c" style="--k:' + n + '">' + x + "</span>" + (can ? '<i class="pt-put">放這裡</i>' : "") + "</div>";
      }).join("") + "</div>";
      h = table(h + (free.length ? sortBtn("chinese") : "") + (used.length && !sent ? '<button class="pt-sort r" data-a="x.clear">全部拿回</button>' : ""), "kc");
      var A, R = "", sp = P.special ? P.specials[P.special] : null;
      if (sent) { A = say("已經排好了", "等待其他玩家"); R = btn("x.undo", "", "重新排牌"); }
      else if (full) { A = bad ? say('<span class="bad">倒水了</span>', wrong === "head" ? "中道不能比頭道小" : "尾道不能比中道小") : say(sp ? "特殊牌型：" + sp.n : "排好了", sp ? "直接贏 " + sp.pts + " 墩" : "按「確認」送出"); R = btn("x.auto", "", "自動排牌") + go("x.ok", "確認", "", bad); }
      else { var o = cpOpts(free), have = CK.filter(function (k) { return o[k[0]].length; }); A = have.length ? kinds(have, o, C.pick, "x.kind") : say("排牌", sp ? "特殊牌型：" + sp.n : "尾道 ≥ 中道 ≥ 頭道"); R = btn("x.auto", "", "自動排牌", "", false, "am"); }
      return h + bar(A, R) + tray(free.length ? hand("chinese", free, function (c) { return { a: "x.card", cls: C.sel.indexOf(c) >= 0 ? "sel" : "" }; }, true) : '<div class="pk-empty">' + (sent ? "等所有人排好就一起亮牌" : "13 張都排好了") + "</div>");
    },
    // 亮牌：一次比一道，四家的牌放大、一張張翻開，最大的戴皇冠收籌碼；三道比完收成總覽，再打槍、全壘打、結算
    // 分成幾段（.rv 的 data-ph）：s 開始、0 頭道、1 中道、2 尾道、e 總覽。時間軸是裁判給的 result.times，由 pk/fx.js 的 cpShow 換段
    show: function (P) {
      var R = P.result, T = K.cpT(P), sum = {}, best = [], guns = {}, hits = {}, top = 0;
      if (C.rv !== S.gid + "|" + P.round) { C.rv = S.gid + "|" + P.round; C.t0 = Date.now(); }
      var now = Date.now() - C.t0, ph = K.cpPh(P, now), done = now >= T.end + 700;
      K.cpBest(P, best, sum); P.seats.forEach(function (id) { top = Math.max(top, R.delta[id]); });
      Object.keys(R.pair).forEach(function (k) {
        var p = R.pair[k]; if (p.gun) { guns[p.gun] = (guns[p.gun] || 0) + 1; var h = p.gun === p.a ? p.b : p.a; hits[h] = (hits[h] || 0) + 1; }
      });
      var h = seats(P.seats, function (id) {
        var I = R.info[id], pts = sum[id], d = R.delta[id], win = d > 0 && d === top, sp = I.special;
        var ln = LK.map(function (k, i) {
          var L = laneSort(I.arr[k]), n = L.length, b = best[i].indexOf(id) >= 0;
          return '<div class="ln l' + i + (b ? " best" : "") + '">' + L.map(function (c, j) { return '<span class="fl' + (n === 5 && j === 4 ? " z" : "") + '" style="--d:' + (T.lane[i] + K.cpCard(n, j)) + 'ms">' + pc("back") + pc(c, "m") + "</span>"; }).join("") + '<span class="rt">' + (sp ? "" : '<em class="ct">' + P.cats[I.cats[i]] + '</em><b class="lp ' + ud(pts[i]) + '">' + (pts[i] ? sgn(pts[i]) : "0") + "</b>") + "</span></div>";
        }).join("");
        var dt = sp ? "" : LK.map(function (k, i) { return '<div class="dt k' + i + (best[i].indexOf(id) >= 0 ? " best" : "") + '" style="--e:' + K.cpOpen(LN[k][1]) + 'ms"><img src="' + K.IMG + "pw-" + K.CATW[I.cats[i]] + ".webp" + K.VER + '" alt="' + P.cats[I.cats[i]] + '"><b class="' + ud(pts[i]) + '">' + (pts[i] ? sgn(pts[i]) : "0") + "</b></div>"; }).join("");
        var cr = LK.map(function (k, i) { return best[i].indexOf(id) >= 0 ? '<i class="cr k' + i + '" style="--e:' + K.cpOpen(LN[k][1]) + 'ms"></i>' : ""; }).join("") + (win ? '<i class="cr ke"></i>' : "");
        var tg = (guns[id] ? '<i class="gt up">打槍×' + guns[id] + "</i>" : "") + (hits[id] ? '<i class="gt dn">中槍×' + hits[id] + "</i>" : "");
        return { sub: (done ? P.score[id] : P.score[id] - d) + " 分", mk: cr, cls: [0, 1, 2].filter(function (i) { return best[i].indexOf(id) >= 0; }).map(function (i) { return "b" + i; }).join(" ") + (win ? " top" : "") + (sp ? " spc" : ""),
          x: '<div class="cp-b">' + ln + dt + (sp ? '<img class="sp" src="' + K.IMG + "pw-" + sp + ".webp" + K.VER + '" alt="' + P.specials[sp].n + '">' : "") + (tg ? '<span class="gts">' + tg + "</span>" : "") + '</div><strong class="dl ' + ud(d) + (Math.abs(d) > 99 ? " long" : "") + '">' + (d > 0 ? pile(d) : "") + "<span>" + sgn(d) + "</span></strong>" };
      });
      // 贏家背後的光芒畫在所有座位後面，才不會染到別家的牌
      var ry = (h.match(/class="pt-seat [^"]*\btop\b[^"]*"/g) || []).map(function (c) { return '<span class="ry ' + (/p-l|p-r|p-t/.exec(c) || ["me"])[0] + '"></span>'; }).join("");
      return table(ry + '<div class="cp-st3" aria-hidden="true"><b>頭道</b><b>中道</b><b>尾道</b></div>' + h, "kc rv n" + P.seats.length, "--tg:" + T.homer + "ms;--te:" + T.end + 'ms" data-ph="' + ph);
    },
    sel: function () { return C.sel; },
    click: function (a, v) {
      var P = U().S().party, L = C.L;
      if (a === "sort") return doSort(v);
      if (a === "card") { toggle(C.sel, v); C.pick = { kind: null, i: 0 }; snd("pick"); return draw(); }
      if (a === "put") { L[v] = L[v].concat(C.sel).slice(0, LN[v][1]); C.sel = []; C.pick = { kind: null, i: 0 }; snd("slap"); return draw(); }
      if (a === "back") { LK.forEach(function (k) { L[k] = L[k].filter(function (c) { return c !== v; }); }); snd("pick"); return draw(); }
      if (a === "clear") { C.L = { head: [], mid: [], tail: [] }; C.sel = []; snd("deal3"); return draw(); }
      if (a === "auto") { var s = MC.cpAuto(P.hand); if (s) { C.L = { head: s.head, mid: s.mid, tail: s.tail }; C.sel = []; snd("deal"); draw(); } return; }
      if (a === "kind") {
        var used = L.head.concat(L.mid, L.tail), O = cpOpts(P.hand.filter(function (c) { return used.indexOf(c) < 0; }))[v] || []; if (!O.length) return;
        C.pick = { kind: v, i: C.pick.kind === v ? (C.pick.i + 1) % O.length : 0 }; C.sel = O[C.pick.i].cards.slice(); snd("pick"); return draw();
      }
      if (a === "ok") return send("submit", { head: L.head.join(","), mid: L.mid.join(","), tail: L.tail.join(",") });
      if (a === "undo") { var m = P.mine; C.L = { head: m.head.slice(), mid: m.mid.slice(), tail: m.tail.slice() }; return send("unsubmit"); }
    },
    reset: function () { C.key = null; },
  };

  // ═════════ 籌碼 ═════════
  var DEN = [[500, 4], [100, 3], [50, 2], [20, 1], [10, 0]];
  function chips(n, max) { var h = "", i = 0; max = max || 5; DEN.forEach(function (d) { while (n >= d[0] && i < max) { h += '<s style="--c:' + d[1] + ";--i:" + i++ + '"></s>'; n -= d[0]; } }); if (!i) h = '<s style="--c:0;--i:0"></s>'; return '<span class="cp-st" style="--h:' + Math.max(1, i) + '">' + h + "</span>"; }

  // ═════════ 德州撲克 ═════════
  var H = { raise: null, key: null }, ACT = { check: ["過牌", "gr"], call: ["跟注", "bl"], raise: ["加注", "go"], allin: ["全下", "pk"] };
  function rn(r) { return r === 14 ? "A" : RT[r] || r; }
  function best(P) { // 目前最好的牌型，寫清楚是哪幾張
    var b = P.board, h = P.hand; if (!h.length) return null;
    if (b.length < 3) return rk(h[0]) === rk(h[1]) ? { k: 1, t: "一對 " + rt(h[0]), use: h } : { k: 0, t: rn(Math.max(pr(h[0]), pr(h[1]))) + " 高牌", use: [], sub: h[0].charAt(0) === h[1].charAt(0) ? "兩張同花色" : "等待翻牌" };
    var e = MC.best7(h.concat(b)).e, k = e[0], t = k === 0 ? rn(e[1]) + " 高牌" : k === 1 ? "一對 " + rn(e[1]) : k === 2 ? "兩對 " + rn(e[1]) + "、" + rn(e[2]) : k === 3 ? "三條 " + rn(e[1]) : k === 4 ? "順子" : k === 5 ? "同花" : k === 6 ? "葫蘆" : k === 7 ? "鐵支 " + rn(e[1]) : e[1] === 14 ? "皇家同花順" : "同花順";
    var o = { k: k, t: t, use: P.myUse || [] };
    if (k < 5 && b.length < 5) { // 差一張就成順子或同花
      var seen = h.concat(b), st = 0, fl = 0;
      MC.deck52().forEach(function (c) { if (seen.indexOf(c) >= 0) return; var x = MC.best7(seen.concat([c])).e[0]; if (x === 5 || x === 8) fl++; else if (x === 4 && k < 4) st++; });
      if (MC.best7) { if (fl) o.sub = "差 1 張同花，還有 " + fl + " 張"; else if (st) o.sub = "差 1 張順子，還有 " + st + " 張"; }
    }
    return o;
  }
  V.holdem = {
    view: function (P) {
      set(P);
      var mine = P.step === "bet" && P.turn === me, W = P.show, A = P.acts || {}, key = P.round + "|" + P.stage + "|" + P.turn + "|" + P.curBet, Bst = P.folded[me] ? null : best(P), top = W ? Object.keys(W.won).sort(function (a, b) { return W.won[b] - W.won[a]; })[0] : null, lit = W ? (top && W.hands[top] ? W.hands[top].best : []) : Bst ? Bst.use : [];
      if (key !== H.key) { H.key = key; H.raise = null; }
      var h = seats(P.seats, function (id) {
        var out = P.inHand.indexOf(id) < 0, f = P.folded[id], s = W && W.hands[id], won = W && W.won[id], act = P.turn === id ? null : ACT[A[id]] || (P.allin[id] ? ACT.allin : null), o = { turn: P.step === "bet" && P.turn === id, sub: '<i class="ic"></i>' + P.score[id], cls: (f || out ? "dead" : "") + (won ? " won" : "") };
        o.tag = out ? ["出局", "gr"] : f ? ["棄牌", "gr"] : W ? (s ? [s.cat, won ? "go" : "gr"] : null) : act;
        o.mk = P.dealer === id ? '<i class="zj d" title="莊家位">莊</i>' : "";
        o.x = (id === me || out ? "" : s ? '<span class="hk up">' + row(s.cards, "m" + (won ? " lit" : "")) + "</span>" : f ? "" : '<span class="hk">' + pc("back") + pc("back") + "</span>") + (won ? '<strong class="dl up">+' + won + "</strong>" : P.bet[id] ? '<span class="bt">' + chips(P.bet[id], 3) + "<b>" + P.bet[id] + "</b></span>" : P.sb === id && P.stage === "翻牌前" ? "" : "");
        return o;
      });
      var bd = "", i; for (i = 0; i < 5; i++) bd += P.board[i] ? pc(P.board[i], lit.indexOf(P.board[i]) >= 0 && lit.length ? "lit" : W && lit.length ? "dim" : "") : '<span class="pk-c slot"></span>';
      h += '<div class="hb"><div class="pot">' + chips(P.pot, 6) + "<span>底池<b>" + P.pot + '</b></span></div><div class="bd">' + bd + '</div><div class="stg">' + (W ? Object.keys(W.won).map(N).join("、") + " 獲勝" + (top && W.hands[top] ? "，" + W.hands[top].cat : "") : ["翻牌前", "翻牌", "轉牌", "河牌"].map(function (t) { return "<i" + (t === P.stage ? ' class="on"' : "") + ">" + t + "</i>"; }).join("")) + "</div></div>";
      h = table(h, "kh n" + P.seats.length);
      var L, R = "", max = P.myBet + P.chips, min = Math.min(max, P.curBet + P.minRaise), need = Math.min(P.need, P.chips), side = "";
      if (mine && H.raise != null) {
        H.raise = Math.max(min, Math.min(max, H.raise)); var pre = [["最少", min], ["半池", P.curBet + Math.max(P.minRaise, Math.round((P.pot + P.need) / 20) * 10)], ["底池", P.curBet + Math.max(P.minRaise, Math.round((P.pot + P.need) / 10) * 10)]].filter(function (x, i, a) { return x[1] < max && !a.slice(0, i).some(function (y) { return y[1] === x[1]; }); }).concat([["全下", max]]);
        L = '<div class="ab">' + btn("x.back", "", "返回") + go("x.raise", H.raise >= max ? "全下" : "加注到", '<b id="hdTo">' + H.raise + "</b>", false, "w2") + "</div>";
        side = '<div class="rs"><div class="pre">' + pre.map(function (x) { return '<button class="' + (x[1] === H.raise ? "cur" : "") + '" data-a="x.to" data-v="' + x[1] + '">' + x[0] + "<small>" + x[1] + "</small></button>"; }).join("") + '</div><div class="rs-n"><button data-a="x.step" data-v="-1" aria-label="減少">−</button><input type="range" id="hdSl" min="' + min + '" max="' + max + '" step="10" value="' + H.raise + '" aria-label="加注到"><button data-a="x.step" data-v="1" aria-label="增加">＋</button></div></div>';
      } else if (mine) {
        L = btn("x.act", "fold", "棄牌", "", false, "fd") + (P.need > 0 ? btn("x.act", "call", need >= P.chips ? "全下跟注" : "跟注", need) : btn("x.act", "check", "過牌")) + (P.chips > P.need ? go("x.open", "加注") : ""); L = '<div class="ab">' + L + "</div>";
      } else L = W ? wait(P.round >= P.rounds ? "這是最後一手" : "準備下一手") : say(P.turn ? "輪到 " + N(P.turn) : "", lastTxt(P));
      if (!side) side = Bst ? '<div class="hv k' + Bst.k + '"><small>你目前的牌型</small><b>' + Bst.t + "</b><span>" + (Bst.sub || "") + "</span></div>" : '<div class="hv"><b>' + (P.folded[me] ? "你已棄牌" : P.chips ? "" : "你沒有籌碼了") + "</b><span>等待下一手</span></div>";
      return h + bar(L, R, mine ? "act" : "") + tray((P.hand.length ? '<div class="pk-two' + (P.folded[me] ? " dead" : "") + '">' + P.hand.map(function (c) { return pc(c, lit.indexOf(c) >= 0 ? "lit" : ""); }).join("") + "</div>" : "") + side, "side" + (mine ? " my" : ""));
    },
    click: function (a, v) {
      var P = U().S().party;
      if (a === "act") return send(v);
      if (a === "open") { H.raise = P.curBet + P.minRaise; snd("chip"); return draw(); }
      if (a === "back") { H.raise = null; return draw(); }
      if (a === "to") { H.raise = Number(v); snd("chip"); return draw(); }
      if (a === "step") { H.raise = (H.raise || 0) + Number(v) * 10; snd("pick"); return draw(); }
      if (a === "raise") { var max = P.myBet + P.chips; return H.raise >= max ? send("allin") : send("raise", { to: H.raise }); }
    },
    reset: function () { H.key = null; },
  };
  document.addEventListener("input", function (e) { if (e.target.id !== "hdSl") return; H.raise = Number(e.target.value); var b = document.getElementById("hdTo"); if (b) b.textContent = H.raise; });
  document.addEventListener("change", function (e) { if (e.target.id === "hdSl") { snd("chip"); draw(); } });

  // ═════════ 21 點、10 點半 ═════════
  function tone(P, v) { var bj = P.kind === "blackjack"; return !v ? "" : v.bust ? "bust" : (bj ? v.pts === 21 : v.rank >= 2) ? "top" : v.pts >= (bj ? 17 : 8) ? "good" : ""; }
  function bankView(P) {
    set(P);
    var bj = P.kind === "blackjack", amBank = P.banker === me, playing = P.players.indexOf(me) >= 0, turn = P.step === "play" && P.turn === me, bankTurn = P.step === "bank" && amBank, R = P.result, betting = P.step === "bet" && playing && !P.bets[me], all = P.players.filter(function (id) { return id !== me; }), L = order(P.players);
    var pt = function (v, cls) { return v ? '<b class="pv ' + tone(P, v) + " " + (cls || "") + '">' + esc(v.bust ? "爆 " + v.pts : bj && v.bj ? "黑傑克" : v.rank > 1 ? v.label : String(v.pts)) + "</b>" : ""; };
    var res = function (r) { return r ? '<strong class="dl ' + (r.delta > 0 ? "up" : r.delta < 0 ? "dn" : "") + '">' + (r.delta ? sgn(r.delta) : "平手") + "</strong>" : ""; };
    var h = seats((playing ? [me] : []).concat(L.filter(function (id) { return id !== me; })), function (id) {
      var r = R && R.res[id], cs = P.hands[id] || [], v = P.vals && P.vals[id], o = { turn: (P.step === "play" && P.turn === id) || (id === me && betting), sub: '<i class="ic"></i>' + P.score[id], cls: r ? (r.delta > 0 ? "won" : r.delta < 0 ? "dead2" : "") : "" };
      if (id !== me) { o.x = '<span class="bx">' + (cs.length ? '<span class="bh" style="--k:' + cs.length + '">' + row(cs, "m") + pt(v) + "</span>" : "") + (r ? res(r) : P.bets[id] ? '<span class="bt">' + chips(P.bets[id], 3) + "<b>" + P.bets[id] + "</b></span>" : P.step === "bet" ? '<span class="bt wt">下注中</span>' : "") + "</span>"; if (P.done[id] && !r && v && !v.bust) o.tag = ["停牌", "gr"]; if (v && v.bust) o.tag = ["爆牌", "pk"]; }
      else o.x = r ? res(r) : P.bets[id] ? '<span class="bt">' + chips(P.bets[id], 4) + "<b>" + P.bets[id] + "</b></span>" : "";
      return o;
    }, BANK_EDGE);
    var real = P.banker && P.names && P.names[P.banker], bn = P.bankHand.length ? P.bankHand : [];
    h += '<div class="bk"><div class="bk-w' + (P.step === "bank" ? " turn" : "") + '">' + (real ? '<span class="pf">' + clock(P.step === "bank") + face(P.banker) + "</span>" : '<span class="pf dl0">' + clock(P.step === "bank") + "<i></i></span>") + "<div><b>莊家</b><small>" + (real ? N(P.banker) + (P.mode === "rotate" ? " " + P.score[P.banker] : "") : "電腦") + '</small></div></div><div class="bk-c" style="--k:' + Math.max(2, bn.length) + '">' + (bn.length ? row(bn, "") : '<span class="pk-c slot"></span><span class="pk-c slot"></span>') + pt(P.bankValue, "xl") + "</div>" + (R && P.mode === "rotate" ? delta(R.bankDelta) : "") + "</div>";
    h += '<div class="pt-rule">' + (bj ? "最接近 21 點獲勝<br>超過就爆牌" : "最接近十點半獲勝<br>J、Q、K 算半點") + '</div><div class="shoe"><span class="pk-c back"></span><span class="pk-c back"></span><span class="pk-c back"></span></div>';
    h = table(h, "kb n" + P.players.length);
    var A, B2 = "", mineH = amBank ? P.bankHand : P.hands[me] || [], mv = amBank ? P.bankValue || P.my : P.my, r0 = R && R.res[me];
    if (betting) { A = '<div class="bets">' + P.betOptions.map(function (n, i) { return '<button class="chb" data-a="x.bet" data-v="' + n + '" style="--c:' + i + '"' + (n > P.chips ? " disabled" : "") + ' aria-label="下注 ' + n + '"><i></i><b>' + n + "</b></button>"; }).join("") + "</div>"; }
    else if (turn || bankTurn) { A = '<div class="ab">' + btn("x.act", "stand", "停牌") + (P.canDouble ? btn("x.act", "double", "加倍", "+" + P.bets[me]) : "") + go("x.hit", "要牌") + "</div>"; }
    else A = P.step === "settle" ? wait(P.round >= P.rounds ? "這是最後一局" : "準備下一局") : say(P.step === "bet" ? (playing ? "已下注 " + (P.bets[me] || 0) : amBank ? "你是莊家" : "等待下一局") : P.step === "bank" ? "莊家要牌中" : P.turn ? "輪到 " + N(P.turn) : "", P.step === "bet" ? "等待其他玩家下注" : lastTxt(P));
    var side = betting ? '<div class="hv"><small>你有 ' + P.chips + " 籌碼</small><b>請下注</b><span>" + (mineH.length ? "先看自己的暗牌再決定" : "點選籌碼") + "</span></div>" : mv ? '<div class="hv ' + tone(P, mv) + '"><small>' + (amBank ? "你是莊家" : "你的點數") + '</small><b class="num">' + (mv.bust ? "爆牌" : mv.bj || mv.rank > 1 ? esc(mv.label) : mv.pts) + "</b><span>" + (r0 ? esc(r0.label) + (r0.delta ? " " + sgn(r0.delta) : "") : mv.bust ? mv.pts + " 點" : bj && mv.soft && !mv.bj ? "A 也可以算 1" : "") + "</span></div>" : '<div class="hv"><b>' + (amBank ? "你是莊家" : "等待發牌") + "</b></div>";
    return h + bar(A, B2, turn || bankTurn || betting ? "act" : "") + tray((mineH.length ? '<div class="pk-few" style="--k:' + mineH.length + '">' + row(mineH, "") + "</div>" : "") + side, "side" + (turn || bankTurn || betting ? " my" : ""));
  }
  function bankClick(a, v) { if (a === "bet") return send("bet", { amount: Number(v) }); if (a === "hit") return send("hit"); if (a === "act") return send(v); }
  V.blackjack = { view: bankView, click: bankClick }; V.tenhalf = { view: bankView, click: bankClick };

  // 每款要先載好的圖：牌面、牌背共用，大字只載這款會用到的
  var WORDS = { big2: ["straight", "house", "quads", "sflush", "win", "last"], sevens: ["cover", "win"], fishing: ["win"], chinese: ["head", "mid", "tail"].concat(K.CATW, ["gun", "homer", "dragon", "flush3", "straight3", "pairs6", "win"]), holdem: ["allin", "win", "pair", "twopair", "trips", "straight", "flush", "house", "quads", "sflush"], blackjack: ["bj", "bust", "win"], tenhalf: ["half", "five", "face5", "bust", "win"] };
  Object.keys(WORDS).forEach(function (m) {
    V[m].assets = function () { return ["pc-f", "pc-m", "pc-b"].concat(m === "holdem" || m === "blackjack" || m === "tenhalf" || m === "chinese" ? ["pk-chip"] : [], WORDS[m].map(function (w) { return "pw-" + w; })).map(function (f) { return K.IMG + f + ".webp" + K.VER; }).concat(["neon/img/b-rect.webp?v=@@NEON_V@@"], m === "big2" ? ["neon/img/mj-bt.webp?v=@@NEON_V@@"] : m === "chinese" ? ["hall/img/crown.webp?v=@@HALL_V@@"] : []); };
    V[m].painted = function (st) { if (K.painted) K.painted(st); };
  });
  // 其他用同一張牌桌的遊戲（吹牛骰、騙子酒吧 src/bar/）從這裡拿零件
  K.ui = { set: set, seats: seats, table: table, bar: bar, tray: tray, say: say, go: go, btn: btn, wait: wait, clock: clock };
  K.pc = pc; K.row = row; K.rk = rk; K.rt = rt; K.cname = cname; K.hold = hold; K.clean = clean; K.val = val; K.face = face; K.N = N;
})();
