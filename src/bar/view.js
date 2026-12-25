// 吹牛骰、騙子酒吧的畫面：和撲克牌同一張牌桌（零件在 src/pk/view.js 的 MK_PK.ui），加上自己的骰子、骰盅、彈巢和牌
// 開骰、翻牌、扣扳機都有時間軸：phase() 依照伺服器的計時算出現在演到第幾步，畫面只看第幾步決定要露出什麼，時間到了自己再畫一次。
// 動畫和音效在 fx.js，樣式在 bar.css，圖由 tools/bar_art.py 產生
(function () {
  "use strict";
  var V = window.MK_VIEWS, K = window.MK_PK, X = K.ui, IMG = "bar/img/", VER = "?v=@@BAR_V@@", S = null, me = null;
  function U() { return window.MK_UI; }
  function set(P) { X.set(P); S = U().S(); me = S.me; return P; }
  function gone() { return Math.max(0, U().now() - (S.timerStartsAt || S.now || 0)); } // 這一步演了多久（毫秒）
  function snd(k) { if (K.snd) K.snd(k); }
  function N(id) { return K.N(id); }

  // 時間軸：到了 at 裡的第幾個時間點。時間到了要再畫一次，由 painted() 排定
  function step(at) { var t = gone(), k = 0; while (k < at.length && t >= at[k] - 12) k++; return k; }
  var tick = 0;
  function again(at) { clearTimeout(tick); if (!at) return; var t = gone(), nx = at.filter(function (x) { return x - 12 > t; })[0]; if (nx) tick = setTimeout(function () { U().render(); }, nx - t + 4); }

  // ═════════ 吹牛骰 ═════════
  var D = { key: null, qty: 0, face: 2 };
  // row 0～2 是立體的骰子（轉不同角度）、3 是正上方看的
  function die(v, row, cls, a) { var T = a ? "button" : "i"; return "<" + T + (a || "") + ' class="dz ' + (cls || "") + '" style="--v:' + (v - 1) + ";--r:" + row + '"' + (a ? "" : ' role="img"') + ' aria-label="' + v + ' 點"></' + T + ">"; }
  function mineOf(P, f) { return P.myDice.filter(function (v) { return v === f || (P.wild && f !== 1 && v === 1); }).length; }
  // 這個點數最少要喊幾個（比上一手大：數量一樣要點數更大，不然數量要多一個）
  function least(P, f) { return !P.bid ? P.minQty : f > P.bid.face ? P.bid.qty : P.bid.qty + 1; }
  function ready(P) {
    var key = P.round + "|" + P.history.length; if (D.key === key) return; D.key = key;
    if (!P.bid) { D.face = 2; D.qty = P.minQty; } else if (P.bid.face < 6) { D.face = P.bid.face + 1; D.qty = P.bid.qty; } else { D.face = 2; D.qty = Math.min(P.total, P.bid.qty + 1); }
  }
  function openers(P) { var L = P.order.filter(function (id) { return P.allDice[id]; }), i = L.indexOf(P.result.bid.by) + 1; return L.slice(i).concat(L.slice(0, i)); } // 從喊的人的下一位開始掀，喊的人最後
  V.dice = {
    times: function (P) { if (P.step !== "reveal" || !P.result) return null; var n = openers(P).length, L = [], i; for (i = 0; i < n; i++) L.push(950 + i * 500); L.push(950 + n * 500 + 250); return L; },
    phase: function (P) { S = U().S(); var t = this.times(P); return t ? step(t) : 0; },
    openers: openers,
    view: function (P) {
      set(P);
      var rv = P.step === "reveal" && P.result, ph = rv ? this.phase(P) : 0, ord = rv ? openers(P) : [], done = rv && ph > ord.length, mine = P.step === "bid" && P.turn === me, b = rv ? rv.bid : P.bid, last = {}, sum = 0;
      P.history.forEach(function (x) { last[x.by] = x; });
      var hit = function (v) { return v === b.face || (rv.wild && v === 1); };
      if (rv) ord.slice(0, ph).forEach(function (id) { sum += P.allDice[id].filter(hit).length; });
      var h = X.seats(P.order, function (id) {
        var n = P.counts[id], o = { turn: P.step === "bid" && P.turn === id, sub: "" }, w = last[id];
        if (rv) {
          var L = P.allDice[id]; if (!L) { o.cls = "dead"; o.tag = ["出局", "gr"]; return o; }
          var open = ord.indexOf(id) < ph, c = L.filter(hit).length;
          if (id === rv.opener && !open) o.tag = ["開", "pk"];
          if (open) o.x = (id === me ? "" : '<span class="ds">' + L.map(function (v) { return die(v, 3, hit(v) ? "hit" : "no"); }).join("") + "</span>") + '<em class="ct' + (c ? "" : " no") + '">' + (c ? "+" + c : "0") + "</em>";
          else o.x = id === me ? "" : cup(L.length);
          if (done && id === rv.loser) { o.cls = n ? "hurt" : "dead2"; o.tag = n ? ["少 1 顆", "pk"] : ["出局", "gr"]; }
          return o;
        }
        if (!n) { o.cls = "dead"; o.tag = ["出局", "gr"]; return o; }
        if (w) o.tag = [w.qty + " 個" + die(w.face, 3), w === P.history[P.history.length - 1] ? "go" : "gr"];
        o.x = id === me ? "" : cup(n);
        return o;
      });
      if (rv) h += '<div class="pt-mid bq rv"><div class="bn"><b>' + sum + "</b><span>／" + b.qty + " 個</span>" + die(b.face, 1, "xl") + "</div><p>" + (done ? "<b>" + N(rv.loser) + "</b> " + (P.counts[rv.loser] ? "失去 1 顆骰子" : "骰子用完，出局") : "<b>" + N(b.by) + "</b> 喊 " + b.qty + " 個，數數看") + "</p></div>";
      else if (b) h += '<div class="pt-mid bq"><div class="bn"><b>' + b.qty + "</b><span>個</span>" + die(b.face, 1, "xl") + "</div><p><b>" + N(b.by) + "</b> 喊的</p></div>";
      else h += '<div class="pt-mid bq free"><img src="' + IMG + "cup.webp" + VER + '" alt=""><b>' + (mine ? "你" : N(P.turn) + " ") + '先喊</b><span>最少喊 ' + P.minQty + " 個</span></div>";
      h += '<div class="bc l">場上 <b>' + (rv ? ord.reduce(function (t, id) { return t + P.allDice[id].length; }, 0) : P.total) + '</b> 顆</div><div class="bc r' + ((rv ? rv.wild : P.wild) ? " on" : "") + '">' + die(1, 3) + ((rv ? rv.wild : P.wild) ? "萬用" : "不萬用") + "</div>";
      h = X.table(h, "kd n" + P.order.length);
      var out = !P.myDice.length, L, R = "", fc = b ? b.face : 0;
      if (mine) {
        ready(P); fc = D.face; var top = b && b.qty >= P.total && b.face === 6, lo = least(P, D.face);
        L = top ? X.say("已經喊到最大", "只能開骰") : '<div class="bs"><button data-a="x.q" data-v="-1"' + (D.qty <= lo ? " disabled" : "") + ' aria-label="減少">−</button><b>' + D.qty + '<i>個</i></b><button data-a="x.q" data-v="1"' + (D.qty >= P.total ? " disabled" : "") + ' aria-label="增加">＋</button></div>';
        R = (b ? '<button class="mjb bt-open" data-a="x.open" aria-label="開" title="開"><span>開</span></button>' : "") + (top ? "" : X.go("x.bid", "喊", D.qty + " 個 " + D.face + " 點"));
      } else L = rv ? X.say(done ? (rv.count >= b.qty ? N(b.by) + " 沒有吹牛" : N(b.by) + " 吹牛被抓到") : N(rv.opener) + " 開骰", done ? "全場有 " + rv.count + " 個" + (rv.wild ? "（一點也算）" : "") : "一家一家掀開來數") : X.say("輪到 " + N(P.turn), b && !out ? "你手上有 " + mineOf(P, b.face) + " 個 " + b.face + " 點" : b ? N(b.by) + " 喊 " + b.qty + " 個 " + b.face + " 點" : "還沒有人喊");
      h += X.bar(L, R, "bdb");
      if (out) return h + X.tray('<div class="pk-empty">你的骰子用完了，看看誰能留到最後</div>', "bt0");
      h += '<div class="bf' + (mine ? " my" : "") + '" role="group" aria-label="點數">' + [1, 2, 3, 4, 5, 6].map(function (f) {
        var n = mineOf(P, f), bad = least(P, f) > P.total; return "<" + (mine ? 'button data-a="x.f" data-v="' + f + '"' + (bad ? " disabled" : "") + ' aria-label="' + f + " 點，你有 " + n + ' 個"' : "span") + ' class="fk' + (f === fc ? " on" : "") + '">' + die(f, 3) + "<small" + (n ? "" : ' class="no"') + ">有 " + n + "</small></" + (mine ? "button" : "span") + ">";
      }).join("") + "</div>";
      return h + X.tray('<div class="dm" style="--n:' + P.myDice.length + '">' + P.myDice.map(function (v, i) { return die(v, [0, 1, 2, 1, 0, 2][i], fc && (v === fc || ((rv ? rv.wild : P.wild) && fc !== 1 && v === 1)) ? "hit" : rv ? "no" : ""); }).join("") + "</div>", "bt0" + (mine ? " my" : ""));
    },
    click: function (a, v) {
      var P = U().S().party; if (P.step !== "bid" || P.turn !== U().S().me) return;
      ready(P);
      if (a === "q") { D.qty = Math.max(least(P, D.face), Math.min(P.total, D.qty + Number(v))); snd("pick"); return U().render(); }
      if (a === "f") { D.face = Number(v); D.qty = Math.max(least(P, D.face), D.qty); snd("pick"); return U().render(); }
      if (a === "bid") return U().send("bid", { qty: D.qty, face: D.face });
      if (a === "open") return U().send("open");
    },
    reset: function () { D.key = null; },
  };
  function cup(n) { return '<span class="cu' + (n === 1 ? " hot" : "") + '"><img src="' + IMG + "cup.webp" + VER + '" alt=""><em>' + n + "</em></span>"; }

  // ═════════ 騙子酒吧 ═════════
  var L = { sel: [], key: null }, CI = { K: 0, Q: 1, A: 2, J: 3 }, CN = { K: "K", Q: "Q", A: "A", J: "鬼牌" };
  function card(c, cls, o) {
    o = o || {}; var i = c === "back" ? 7 : CI[c.t] + (c.devil ? 4 : 0), T = o.a ? "button" : "span", lab = c === "back" ? "蓋著的牌" : c.devil ? "惡魔牌 " + c.t : CN[c.t];
    return "<" + T + ' class="pk-c lc ' + (cls || "") + '"' + (o.id ? ' data-c="' + o.id + '"' : "") + (o.a ? ' data-a="' + o.a + '" data-v="' + o.id + '" aria-label="' + lab + '"' : ' role="img" aria-label="' + lab + '"') + ' style="--i:' + i + (o.css ? ";" + o.css : "") + '"></' + T + ">";
  }
  function cyl(n, cls, css) { return '<i class="cy ' + (cls || "") + '" style="--k:' + Math.min(6, n) + (css ? ";" + css : "") + '" role="img" aria-label="彈巢，扣過 ' + n + ' 次"></i>'; }
  function fan(n) { var h = "", i; for (i = 0; i < n; i++) h += "<s></s>"; return '<span class="fan' + (n ? "" : " no") + '" style="--n:' + Math.max(1, n) + '">' + h + "<em>" + (n || "出完") + "</em></span>"; }
  function honest(P, c) { return !c.devil && (c.t === P.table || c.t === "J"); }
  function claim(P, b) { return (b ? "<b>" + N(P.last.by) + "</b>" : N(P.last.by)) + " 說 " + P.last.n + " 張" + (P.last.n > 1 ? "都" : "") + "是 " + CN[P.table]; }
  function pileCss(i) { return "--x:" + [0, -9, 8, -4, 10, -11, 5][i % 7] + ";--y:" + [0, 6, 2, -3, 7, 1, 9][i % 7] + ";--o:" + [-7, 12, -17, 24, 7, -24, 16][i % 7] + "deg"; }
  V.liarbar = {
    multi: true,
    times: function (P) {
      var i, T = [];
      if (P.step === "reveal" && P.rev) { for (i = 0; i < P.rev.cards.length; i++) T.push(1100 + i * 550); T.push(1100 + i * 550 + 250); return T; }
      if (P.step === "shot" && P.shots) { T.push(1000); for (i = 0; i < P.shots.length; i++) T.push(2000 + i * 600); return T; }
      return null;
    },
    phase: function (P) { S = U().S(); var t = this.times(P); return t ? step(t) : 0; },
    view: function (P) {
      set(P);
      var play = P.step === "play", R = !play && P.rev, shot = P.step === "shot" && P.shots, ph = this.phase(P), mine = play && P.turn === me, key = P.round + "|" + P.turn + "|" + P.pileCount, nC = R ? R.cards.length : 0, told = R && (shot || ph > nC);
      if (key !== L.key) { L.key = key; L.sel = []; }
      L.sel = L.sel.filter(function (id) { return P.hand.some(function (c) { return c.id === id; }); });
      var shots = {}, dead = {}; if (shot) P.shots.forEach(function (s, i) { shots[s.pid] = { s: s, fired: ph >= i + 2 }; });
      P.order.forEach(function (id) { dead[id] = P.alive.indexOf(id) < 0 && !(shots[id] && !shots[id].fired); });
      var h = X.seats(P.order, function (id) {
        var z = shots[id], n = P.pulls[id] - (z && !z.fired ? 1 : 0), o = { turn: play && P.turn === id, sub: n ? "扣過 " + n + " 次" : "還沒扣過" };
        if (dead[id]) { o.cls = z ? "dead2" : "dead"; o.tag = ["出局", "gr"]; o.sub = ""; return o; }
        o.x = '<span class="gx">' + cyl(n, n >= 4 ? "hot" : "") + (id === me ? "" : fan(P.counts[id])) + "</span>";
        if (R) { if (R.by === id && !shot) o.tag = ["喊騙子", "pk"]; if (told && !shot && R.shooters.indexOf(id) >= 0) { o.cls = "hurt"; o.tag = ["要扣扳機", "pk"]; } if (z && z.fired) o.tag = ["沒事", "go"]; }
        else if (P.last && P.last.by === id) o.tag = [P.last.n + " 張", "go"];
        return o;
      });
      if (shot) {
        h += '<div class="pt-mid sh k' + Math.min(4, P.shots.length) + '">' + P.shots.map(function (s, i) {
          var f = ph >= i + 2, n = s.n - (f && !s.dead ? 0 : 1), turn = -(s.n - 1) * 60;
          return '<div class="sg' + (f ? (s.dead ? " bang" : " safe") : "") + '" data-id="' + U().esc(s.pid) + '"><span class="wh">' + cyl(f ? s.n : n, "big", "--t:" + turn + "deg") + "<u></u></span><p>" + (f ? (s.dead ? "<b>" + N(s.pid) + "</b> 出局" : "<b>" + N(s.pid) + "</b> 空包彈") : "<b>" + N(s.pid) + "</b> " + (P.shots.length > 1 ? "" : "中彈機率 ") + (s.n === 6 ? "百分之百" : "1／" + (7 - s.n))) + "</p></div>";
        }).join("") + "</div>";
      } else if (R) {
        h += '<div class="pt-mid rc"><small>' + N(R.acc) + " 說都是 " + CN[P.table] + '</small><div class="rcs" style="--k:' + nC + '">' + R.cards.map(function (c, i) { return ph > i ? card(c, c.truth ? "ok" : "bad") : card("back"); }).join("") + "</div><p>" + (told ? (R.devil ? "<b>惡魔牌！</b>其他玩家都要扣扳機" : R.lie ? "<b>" + N(R.acc) + "</b> 說謊，要扣扳機" : "都是真話，<b>" + N(R.by) + "</b> 要扣扳機") : "翻開來看…") + "</p></div>";
      } else {
        var last = P.last ? P.last.n : 0, old = Math.min(6, P.pileCount - last), i, pl = "";
        for (i = 0; i < old; i++) pl += card("back", "old", { css: pileCss(i + 1) });
        for (i = 0; i < last; i++) pl += card("back", "new", { css: "--x:" + (i - (last - 1) / 2) * 19 + ";--y:0;--o:" + (i - (last - 1) / 2) * 13 + "deg" });
        h += '<div class="pt-mid lt"><div class="lt-t"><small>這輪要出</small>' + card({ t: P.table }) + '</div><div class="lt-p"><small>' + (P.pileCount ? "桌上 " + P.pileCount + " 張" : "還沒出牌") + '</small><div class="pi">' + (pl || '<span class="pk-c slot"></span>') + "</div></div><p>" + (P.last ? claim(P, true) : "<b>" + (mine ? "你" : N(P.turn) + " ") + "</b>先出牌") + "</p></div>";
      }
      h = X.table(h, "kl n" + P.order.length);
      var A, B = "", s = L.sel.length, cs = P.hand.filter(function (c) { return L.sel.indexOf(c.id) >= 0; }), ok = cs.every(function (c) { return honest(P, c); }), dv = s > 1 && cs.some(function (c) { return c.devil; });
      if (mine) {
        A = P.mustCall ? X.say("只能喊騙子", "別人都沒有牌了") : X.say(P.canCall ? "相信嗎？" : "輪到你先出", P.canCall ? claim(P) : "蓋 1～3 張牌");
        B = (P.canCall ? '<button class="mjb bt-liar' + (P.mustCall ? " hot" : "") + '" data-a="x.call" aria-label="喊騙子" title="喊騙子"><span>騙子</span></button>' : "") + (P.mustCall ? "" : X.go("x.play", s ? "蓋 " + s + " 張" : "蓋牌", dv ? "惡魔牌要單獨出" : s ? (ok ? "是真話" : "在說謊") : "先選牌", !s || dv));
      } else A = shot ? X.say(ph >= P.shots.length + 1 ? "準備下一輪" : "轉動彈巢…", ph >= P.shots.length + 1 ? '<span data-left="' + S.timerEndsAt + '"></span> 秒後繼續' : "六格裡只有一發") : R ? (told ? X.say(R.devil ? "是惡魔牌！" : N(R.acc) + (R.lie ? " 說謊" : " 說的是真話"), (R.devil ? "其他玩家都" : N(R.lie ? R.acc : R.by) + " ") + "要扣扳機") : X.say(N(R.by) + " 喊騙子", "翻開 " + N(R.acc) + " 蓋的牌")) : X.say("輪到 " + N(P.turn), P.last ? claim(P) : "第一手不能喊騙子");
      h += X.bar(A, B);
      if (dead[me]) return h + X.tray('<div class="pk-empty">你已經出局，看看誰能留到最後</div>');
      if (!P.hand.length) return h + X.tray('<div class="pk-empty">' + (play ? "你的牌都出完了，等下一輪" : "這一輪結束") + "</div>");
      return h + X.tray('<div class="pk-hand' + (mine ? " my" : "") + '" style="--k:5;--n:5"><div class="pk-hr">' + P.hand.map(function (c) { var t = honest(P, c); return card(c, (L.sel.indexOf(c.id) >= 0 ? "sel" : "") + (t && play ? " lit" : ""), { id: c.id, a: mine && !P.mustCall ? "x.card" : "" }); }).join("") + "</div></div>");
    },
    sel: function () { return L.sel; },
    click: function (a, v) {
      var P = U().S().party; if (P.step !== "play" || P.turn !== U().S().me) return;
      if (a === "card") { var i = L.sel.indexOf(v); if (i >= 0) L.sel.splice(i, 1); else if (L.sel.length >= 3) return U().toast("一次最多蓋 3 張"); else L.sel.push(v); snd("pick"); return U().render(); }
      if (a === "play") {
        if (!L.sel.length || P.mustCall) return; if (L.sel.length > 1 && P.hand.some(function (c) { return c.devil && L.sel.indexOf(c.id) >= 0; })) return U().toast("惡魔牌只能單獨蓋");
        K.hold(L.sel); return U().send("play", { cards: L.sel.join(",") });
      }
      if (a === "call") return U().send("call");
    },
    reset: function () { L.key = null; L.sel = []; },
  };

  var PICS = { dice: ["dice", "cup", "bt", "w-open", "w-bluff", "w-real", "w-out"], liarbar: ["card", "cyl", "wood", "bt", "w-liar", "w-lie", "w-true", "w-devil", "w-bang", "w-blank"] };
  Object.keys(PICS).forEach(function (m) {
    V[m].assets = function () { return PICS[m].map(function (f) { return IMG + f + ".webp" + VER; }).concat(["neon/img/b-rect.webp?v=@@NEON_V@@", K.IMG + "pw-win.webp" + K.VER]); };
    V[m].painted = function (st) { if (K.painted) K.painted(st); var P = st && st.party; S = st; again(st && st.status === "playing" && P && P.kind === m ? V[m].times(P) : null); };
  });
  K.bar = { IMG: IMG, VER: VER, card: card, die: die };
})();
