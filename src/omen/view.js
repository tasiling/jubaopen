// 娛樂聚寶盆：異變奇談的遊戲畫面。主程式 app.js 透過 MK_VIEWS.omen 呼叫，畫在共用的霓虹外框裡（樣式在 omen.css，限制在 .omx 裡）
// 規則、倒數、保密都以裁判那一邊的引擎為準（src/omen.js）：這裡只照下發的資料畫，按鈕就是引擎列出來的合法動作（P.acts），按了原樣送回去
// 保密：別人的私人目標、暗藏的背叛者、只給某一方看的零件，引擎沒有下發；這裡不推測也不補
// 文字：板塊、事件、角色、劇本的敘述從各主題的 .text.js 拿（OM.packs[主題].text）
(function () {
  var U = null, OM = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var STATS = ["m", "s", "k", "w"], KIND = { phys: ["m", "s"], ment: ["k", "w"] }, KIND_N = { phys: "身體", ment: "精神" };
  var DIR = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, DIR_N = { N: "上", E: "右", S: "下", W: "左" };
  var COL = ["#ff5c8a", "#4db8ff", "#5be0a0", "#ffc94d", "#b98cff", "#ff9a4d"];
  // 畫面狀態，只留在自己的裝置上：zone 正在看哪個區域（null＝跟著自己）、sheet 打開的說明、seen 看過哪些開場和轉折說明
  var st = { gid: "", zone: null, sheet: "", seen: {}, give: false, zoneAt: "" };
  function reset() { st = { gid: "", zone: null, sheet: "", seen: {}, give: false, zoneAt: "", pickOpen: null }; }

  function S() { return U.S(); }
  function esc(x) { return U.esc(x == null ? "" : x); }
  function px(h, cls) { return U.NX.px(h, cls); }
  function btn(a, label, v, cls, dis) { return '<button type="button" class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }
  function PKG(P) { return OM.packs[P.pack]; }
  function tx(P, id) { var t = PKG(P).text[id]; return t == null ? "" : t; }
  // 劇情文字裡的換行是分段：畫面上每段之間留一點空隙
  function ln(t) { return esc(t).replace(/\n+/g, '<span class="omx-br"></span>'); }
  function me() { return S().me; }
  function mine(P) { return P.P[me()] || null; }
  function tdef(P, u) { return PKG(P).tiles[P.tiles[u].k]; }
  function tname(P, u) { return P.tiles[u] ? tdef(P, u).n : "？"; }
  function chr(P, id) { return PKG(P).chars[P.P[id].ch]; }
  function who(P, id) { return id === me() ? "你" : esc(String(P.names[id] || "").replace(/🤖\s*/g, "")); }
  function whoCh(P, id) { return who(P, id) + "（" + esc(chr(P, id).n) + "）"; }
  function seatCol(P, id) { return COL[P.order.indexOf(id) % COL.length]; }
  function card(P, id) { var K = PKG(P); return K.items[id] || K.omens[id] || { n: id }; }
  function isOmen(P, id) { return !!PKG(P).omens[id]; }
  function monName(P, m) { var sk = m && PKG(P).skins[m.k]; return (sk ? sk.n : "怪物") + (m && m.no ? " " + m.no : ""); }
  // 標記的名字：找用到這種標記的劇本零件
  function tokName(P, tok) { var p = P.scn && P.scn.parts.filter(function (x) { return x.tok === tok || x.id === tok; })[0]; return p ? p.name : "標記"; }
  function partBy(P, id) { return P.scn ? P.scn.parts.filter(function (x) { return x.id === id; })[0] : null; }
  function sideN(P, s) { return PKG(P).sides[s] || s; }

  // 卡片的效果，照資料寫成一句話
  function fxLine(P, e) {
    var N = PKG(P).stats;
    if (e.gain) return N[e.gain] + " +" + (e.n || 1);
    if (e.lose) return N[e.lose] + " −" + (e.n || 1);
    if (e.mod) return "下 " + (e.mod.uses || 1) + " 次檢定多擲 " + e.mod.dice + " 顆骰子";
    if (e.dmg) return "受到 " + e.n + " 點" + KIND_N[e.dmg] + "傷害";
    if (e.draw) return "抽取 1 張" + (e.draw === "item" ? PKG(P).cards.i : e.draw === "omen" ? PKG(P).cards.o : PKG(P).cards.e);
    return "";
  }
  function cardText(P, id) {
    var c = card(P, id), N = PKG(P).stats, out = [];
    if (c.pas) {
      if (c.pas.check) Object.keys(c.pas.check).forEach(function (k) { out.push(N[k] + "檢定多擲 " + c.pas.check[k] + " 顆骰子"); });
      if (c.pas.atk) out.push("攻擊時多擲 " + c.pas.atk + " 顆骰子");
      if (c.pas.arm) out.push("戰鬥落敗時少受 " + c.pas.arm + " 點傷害");
      if (c.pas.spd) out.push("每回合多移動 " + c.pas.spd + " 格");
    }
    if (c.use) out.push((c.once ? "使用後棄置：" : "每回合限用 1 次：") + c.use.map(function (e) { return fxLine(P, e); }).filter(Boolean).join("、"));
    return out.join("；") || "無特殊效果";
  }
  function dice(d) { return '<span class="omx-dice">' + d.map(function (n) { return '<i class="d' + n + '">' + n + "</i>"; }).join("") + "</span>"; }

  // ── 這一局、這個階段的提示 ──
  function now(P) {
    var a = P.actor, my = a === me(), p = mine(P), A = P.P[a];
    if (P.step === "over") return "";
    var t = "", sub = "";
    if (P.pending) {
      if (my) t = P.pending.t === "choice" ? "請選擇" : "請分配傷害";
      else t = "等 " + whoCh(P, a) + (P.pending.t === "choice" ? " 選擇" : " 分配傷害");
    } else if (my) {
      t = p.alive ? "輪到你行動" : "輪到你（亡靈）";
      sub = p.alive ? "還可以移動 " + P.P[a].left + " 格" + (P.step === "haunt" && P.me.attacks > 1 ? "，這回合可以攻擊 " + P.me.attacks + " 次" : "") : "亡靈每回合最多移動 2 格，還能幫助或干擾同一塊板塊上的一個人";
    } else t = "等 " + whoCh(P, a) + " 行動" + (A && !A.alive ? "（亡靈）" : "");
    return '<div class="omx-now' + (my ? " my" : "") + '" role="status"><b>' + t + "</b>" + (sub ? "<span>" + sub + "</span>" : "") + U.timerBar() + "</div>";
  }
  function strip(P) {
    var K = PKG(P), bits = [];
    bits.push("<b>" + esc(K.name) + "</b>");
    bits.push(P.step === "explore" ? "探索階段・第 " + (P.round + 1) + " 輪" : P.step === "haunt" ? "轉折後第 " + P.hr + " 輪（最多 " + P.limit + " 輪）" : "遊戲結束");
    if (P.step === "explore") bits.push(K.cards.o + " " + P.omens + "／" + K.trigger.max + "（越多越容易發生轉折）");
    return '<div class="omx-strip">' + bits.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div>";
  }

  // ── 地圖 ──
  // 每一塊板塊上的記號：劇本零件用到的地點
  function marks(P) {
    var M = {}, add = function (u, t, cls) { if (!u) return; (M[u] = M[u] || []).push({ t: t, c: cls || "" }); };
    if (!P.scn) return M;
    P.scn.parts.forEach(function (p) {
      if (!p.on && P.step !== "over") return;
      var n = esc(p.name);
      if (p.part === "task") p.sites.forEach(function (s) { if (s.n < p.need) add(s.u, n + " " + s.n + "／" + p.need, "task"); });
      if (p.part === "collect") { for (var u in P.tiles) if ((P.tiles[u].tok || {})[p.tok] > 0) add(u, n + " ×" + P.tiles[u].tok[p.tok], "tok"); if (p.dst) add(p.dst, "交付：" + n, "dst"); }
      if (p.part === "search" && !p.found) p.sites.forEach(function (u) { if (p.no.indexOf(u) < 0) add(u, "可以搜查：" + n, "find"); });
      if (p.part === "search" && p.at) add(p.at, n, "task");
      if (p.part === "escape" && p.exit) add(p.exit, "出口", "exit");
      if (p.part === "hold") (p.sites || [p.site]).forEach(function (u) { add(u, n, "hold"); });
      if (p.part === "vigil" || p.part === "supply" || p.part === "alarm" || p.part === "ratings") p.sites.forEach(function (u) { add(u, n, "hold"); });
      if (p.part === "curfew") p.sites.forEach(function (u) { add(u, "可以避開「" + n + "」", "safe"); });
      if (p.part === "heave" && p.need > 1) p.sites.forEach(function (u) { add(u, "要 " + p.need + " 個人一起", "find"); });
      if (p.part === "drift") p.sites.forEach(function (u) { add(u, "被" + n + "封住，要先清開", "find"); });
      if (p.part === "candle") p.sites.forEach(function (u) { add(u, "可以補滿「" + n + "」", "safe"); });
      if (p.part === "seal") { p.sites.forEach(function (x, i) { if (!x.on) add(x.u, n + (p.order ? "：第 " + (p.order.indexOf(x.u) + 1) + " 個" : ""), "task"); }); if (p.rune && !p.order) add(p.rune, "可以查出順序", "find"); }
    });
    return M;
  }
  function zoneOf(P) {
    var p = mine(P), z = st.zone;
    if (!z || !PKG(P).zones[z]) z = p ? P.tiles[p.pos].z : Object.keys(PKG(P).zones)[0];
    return z;
  }
  function mapHtml(P) {
    var K = PKG(P), z = zoneOf(P), p = mine(P), my = P.actor === me() && !P.pending && P.step !== "over", M = marks(P), tide = null;
    if (P.scn) P.scn.parts.forEach(function (x) { if (x.part === "tide") tide = x; });
    var here = p ? P.tiles[p.pos] : null, moves = {}, vias = [];
    if (my) P.acts.forEach(function (a) { if (a.a !== "move") return; if (a.dir) moves[a.dir] = 1; else vias.push(a.via); });
    // 這個區域的格子：翻開的板塊，加上自己這一步可以走進去的未知出口
    var cells = {}, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, put = function (x, y, o) { cells[x + "," + y] = o; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); };
    for (var u in P.tiles) { var t = P.tiles[u]; if (t.z === z) put(t.x, t.y, { t: t }); }
    if (here && here.z === z) Object.keys(moves).forEach(function (d) { var x = here.x + DIR[d][0], y = here.y + DIR[d][1]; if (!cells[x + "," + y]) put(x, y, { dir: d }); else cells[x + "," + y].dir = d; });
    var tabs = '<div class="omx-zones" role="tablist">' + Object.keys(K.zones).map(function (k) {
      var n = P.order.filter(function (id) { return P.tiles[P.P[id].pos].z === k && P.P[id].alive && !P.P[id].out; }).length;
      return '<button type="button" role="tab" aria-selected="' + (k === z) + '" class="' + (k === z ? "on" : "") + (p && P.tiles[p.pos].z === k ? " me" : "") + (tide && tide.z === k ? " tide" : "") + '" data-a="x.zone" data-v="' + k + '">' + esc(K.zones[k]) + (n ? "<small>" + n + " 人</small>" : "") + "</button>";
    }).join("") + "</div>";
    if (minX > maxX) return tabs + '<div class="omx-map empty">這個區域還沒有翻開任何板塊。</div>';
    var w = maxX - minX + 1, hgt = maxY - minY + 1, g = "";
    for (var y = minY; y <= maxY; y++) for (var x = minX; x <= maxX; x++) {
      var c = cells[x + "," + y], pos = 'style="grid-column:' + (x - minX + 1) + ";grid-row:" + (y - minY + 1) + '"';
      if (!c) continue;
      if (!c.t) { g += '<button type="button" class="omx-t new" ' + pos + ' data-a="x.move" data-v="' + c.dir + '"><b>？</b><small>往' + DIR_N[c.dir] + "探索</small></button>"; continue; }
      var T = c.t, D = K.tiles[T.k], ppl = P.order.filter(function (id) { return P.P[id].pos === T.u && !P.P[id].out; }), mon = Object.keys(P.mons).filter(function (m) { return P.mons[m].pos === T.u; });
      var cls = "omx-t" + (p && p.pos === T.u ? " here" : "") + (c.dir ? " go" : "") + (M[T.u] ? " mk" : "") + " " + "NESW".split("").map(function (d) { return T.d.indexOf(d) >= 0 ? "o" + d : ""; }).join(" ");
      g += '<button type="button" class="' + cls + '" ' + pos + ' data-a="x.' + (c.dir ? "move" : "tile") + '" data-v="' + (c.dir || T.u) + '" data-u="' + T.u + '">' +
        "<b>" + esc(D.n) + "</b>" +
        '<span class="omx-pp">' + ppl.map(function (id) { return '<i class="' + (P.P[id].alive ? "" : "gh") + (id === me() ? " me" : "") + '" style="--c:' + seatCol(P, id) + '" title="' + esc(P.names[id]) + '">' + esc(Array.from(chr(P, id).n)[0]) + "</i>"; }).join("") +
        mon.map(function (m) { return '<i class="mo' + (P.mons[m].stun ? " st" : "") + '" title="' + esc(monName(P, P.mons[m])) + '">怪</i>'; }).join("") + "</span>" +
        ((M[T.u] || []).length || T.loot || T.via.length ? '<span class="omx-mk">' + (M[T.u] || []).map(function (m) { return '<em class="' + m.c + '">' + m.t + "</em>"; }).join("") + (T.loot ? '<em class="loot">地上有 ' + T.loot + " 張卡</em>" : "") + (T.via.length ? '<em class="via">通往' + T.via.map(function (v) { return esc(K.zones[P.tiles[v].z]); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("、") + "</em>" : "") + "</span>" : "") +
        "</button>";
    }
    var viaBtns = vias.map(function (v) { return btn("via", "走到「" + esc(tname(P, v)) + "」（" + esc(K.zones[P.tiles[v].z]) + "）", v, "sm"); }).join("");
    return tabs + '<div class="omx-mapw"><div class="omx-map" style="--w:' + w + ";--h:" + hgt + '">' + g + "</div></div>" +
      (my && p && here.z === z ? '<p class="omx-tip">' + (Object.keys(moves).length ? "亮起的板塊都能走。「？」表示尚未探索的出口。" : P.P[me()].left > 0 ? "這裡沒有可通行的出口。" : "這回合不能再移動了。") + "</p>" : "") + (viaBtns ? '<div class="acts omx-via">' + viaBtns + "</div>" : "");
  }

  // ── 現在可以做的事（引擎列出來的合法動作） ──
  function actLabel(P, a) {
    var p = partBy(P, a.id), n = p ? "「" + esc(p.name) + "」" : "";
    switch (a.op) {
      case "pick": return "拿取" + n; case "give": return "交付" + n; case "try": return "進行" + n; case "search": return "搜查這裡"; case "leave": return "從這裡離開";
      case "sab": return "暗中破壞"; case "accuse": return "指認 " + whoCh(P, a.t); case "refill": return "補充" + n; case "vent": return "放掉" + n; case "reset": return "降低" + n; case "trip": return "推高" + n;
      case "trade": return "交出「" + esc(card(P, a.card).n) + "」抵 1 次"; // 抵的是同一個地點那件要做的事，按鈕就排在它上面，不再重複寫名稱（手機上會太長） case "snatch": return "拿走 " + whoCh(P, a.t) + " 的 1 件物品";
      case "anchor": return "站穩（下一次" + n + "留在原地）";
      case "dig": return "清開" + n; case "bury": return "用" + n + "封住這裡";
      case "light": return "補滿" + n; case "snuff": return "弄熄 " + whoCh(P, a.t) + " 的" + n;
      case "stunt": return "作效果（自己受 1 點傷）"; case "block": return "壓低" + n; case "read": return "查出順序"; case "turn": return "啟動" + n;
      case "order": return "命令" + esc(monName(P, P.mons[a.mon])) + "去追 " + whoCh(P, a.t);
    }
    return "行動";
  }
  function actsHtml(P) {
    var p = mine(P); if (!p || P.step === "over") return "";
    var L = P.acts, key = function (a) { return JSON.stringify(a); }, h = "", main = [], more = [], gives = [], acc = [];
    if (P.pending && P.pending.pid === me()) {
      // 選項是哪個事件問的：這個回合裡自己最後遇到的事件，名稱和敘述放在選項上面
      var ev = null; (P.feed || []).forEach(function (f) { if (f.t === "turn") ev = null; else if (f.t === "event" && f.pid === me()) ev = f; });
      if (P.pending.t === "choice") return px('<div class="head">' + (ev ? "事件：" + esc(PKG(P).events[ev.id].n) : "請選擇") + "</div>" + (ev && tx(P, "ev." + ev.id) ? '<p class="omx-evd">' + ln(tx(P, "ev." + ev.id)) + "</p>" : "") + '<div class="omx-opts">' + P.pending.opts.map(function (id, i) { return btn("do", ln(tx(P, id) || id), key({ a: "pick", i: i }), "primary"); }).join("") + "</div>", "omx-acts");
      var K2 = KIND[P.pending.kind], N = PKG(P).stats, n = P.pending.n;
      return px('<div class="head">受到 ' + n + " 點" + KIND_N[P.pending.kind] + '傷害</div><div class="desc">請選擇要扣哪一項屬性。只要有一項降到 0，角色就會倒下。</div><div class="omx-opts">' + L.map(function (a) {
        var x = a.x, y = n - x; return btn("do", [x ? N[K2[0]] + " −" + x + "（剩 " + Math.max(0, p.st[K2[0]] - x) + "）" : "", y ? N[K2[1]] + " −" + y + "（剩 " + Math.max(0, p.st[K2[1]] - y) + "）" : ""].filter(Boolean).join("、"), key(a), p.st[K2[0]] - x <= 0 || p.st[K2[1]] - y <= 0 ? "warn" : "primary");
      }).join("") + "</div>", "omx-acts");
    }
    L.forEach(function (a) {
      if (a.a === "move") return;
      if (a.a === "end") return;
      if (a.a === "give") return gives.push(a);
      if (a.a === "part" && a.op === "accuse") return acc.push(a);
      if (a.a === "attack") return main.push(btn("do", "攻擊 " + (P.P[a.t] ? whoCh(P, a.t) : esc(monName(P, P.mons[a.t]))), key(a), "warn"));
      if (a.a === "loot") return main.push(btn("do", "撿起地上的卡", key(a)));
      if (a.a === "use") return more.push(btn("do", "使用「" + esc(card(P, a.card).n) + "」", key(a)));
      if (a.a === "ghost") return main.push(btn("do", (a.mode === "aid" ? "幫助 " : "干擾 ") + whoCh(P, a.t), key(a), a.mode === "aid" ? "" : "warn"));
      if (a.a === "part") return main.push(btn("do", actLabel(P, a), key(a), a.op === "order" || a.op === "vent" || a.op === "trip" || a.op === "block" || a.op === "sab" || a.op === "snuff" || a.op === "bury" || a.op === "snatch" ? "warn" : "primary"));
    });
    if (gives.length) more.push(btn("give", st.give ? "收起" : "交給同一塊板塊上的人", null, ""));
    if (acc.length) more.push(btn("sheet", "指認背叛者", "accuse"));
    h = main.join("") + more.join("");
    if (st.give && gives.length) h += '<div class="omx-give">' + gives.map(function (a) { return btn("do", "「" + esc(card(P, a.card).n) + "」→ " + whoCh(P, a.to), key(a), "sm"); }).join("") + "</div>";
    // 合力：站在要做事的地點、人數卻不夠時，說明為什麼沒有那個按鈕
    var note = "";
    if (P.actor === me() && P.scn) P.scn.parts.forEach(function (q) {
      if (q.part !== "heave" || !q.on || q.here == null) return;
      var of = P.scn.parts.filter(function (x) { return x.id === q.of; })[0];
      note += '<p class="omx-evd">「' + esc(of ? of.name : "") + "」要 " + q.need + " 個人站在同一塊板塊上才能行動，目前只有 " + q.here + " 個人。</p>";
    });
    if (!h && !note) return "";
    if (note) return px('<div class="head">' + "可執行的行動" + "</div>" + note + (h ? '<div class="omx-opts">' + h + "</div>" : ""), "omx-acts");
    return px('<div class="head">' + (P.actor === me() ? "可執行的行動" : "其他人的回合也能做") + '</div><div class="omx-opts">' + h + "</div>", "omx-acts");
  }

  // 結束回合：固定在畫面最下面
  function endBar(P) {
    if (P.step === "over" || P.pending) return "";
    var end = P.acts.filter(function (a) { return a.a === "end"; })[0];
    return end ? U.NX.acts(btn("do", "結束回合", JSON.stringify(end), "primary")) : "";
  }

  // ── 自己的角色 ──
  function statBar(P, id) {
    var N = PKG(P).stats, p = P.P[id], max = PKG(P).statMax || 8;
    return '<div class="omx-st">' + STATS.map(function (k) { return '<span class="' + (p.st[k] <= 2 ? "low" : "") + '"><small>' + esc(N[k]) + "</small><b>" + p.st[k] + '</b><i style="--v:' + Math.round(100 * p.st[k] / max) + '%"></i></span>'; }).join("") + "</div>";
  }
  function meHtml(P) {
    var p = mine(P); if (!p) return "";
    var C = chr(P, me()), K = PKG(P), cards = p.items.concat(p.omens), toks = Object.keys(p.toks || {}).filter(function (k) { return p.toks[k] > 0; });
    var side = P.scn ? '<span class="omx-side s' + (p.side || "") + '">' + esc(sideN(P, p.side)) + "</span>" : "";
    return px('<div class="omx-meh"><i class="omx-av" style="--c:' + seatCol(P, me()) + '">' + esc(Array.from(C.n)[0]) + "</i><div><b>" + esc(C.n) + "</b><small>" + esc(C.job) + (p.alive ? "" : "・已經倒下（亡靈）") + "</small></div>" + (side ? '<div class="omx-meh-x">' + side + btn("sheet", "私人目標", "sec", "sm") + "</div>" : btn("sheet", "私人目標", "sec", "sm")) + "</div>" + statBar(P, me()) +
      '<div class="omx-cards">' + (cards.length ? cards.map(function (id) { return '<button type="button" class="omx-c' + (isOmen(P, id) ? " om" : "") + '" data-a="x.sheet" data-v="card:' + id + '">' + esc(card(P, id).n) + "</button>"; }).join("") : '<span class="omx-none">手上還沒有' + esc(K.cards.i) + "</span>") +
      toks.map(function (k) { return '<span class="omx-c tk">' + esc(tokName(P, k)) + " ×" + p.toks[k] + "</span>"; }).join("") + "</div>" +
      (P.me && P.me.mods && P.me.mods.length ? '<p class="omx-tip">下一次檢定：' + P.me.mods.map(function (m) { return (m.dice > 0 ? "多擲 " : "少擲 ") + Math.abs(m.dice) + " 顆骰子"; }).join("、") + "</p>" : ""), "omx-me");
  }
  // 其他人：一行一個，點開看屬性和手上的東西
  function othersHtml(P) {
    var L = P.order.filter(function (id) { return id !== me(); }); if (!L.length) return "";
    return px('<div class="head">其他人</div><div class="omx-oth">' + L.map(function (id) {
      var p = P.P[id], C = chr(P, id), N = PKG(P).stats;
      return '<button type="button" class="omx-o' + (p.alive && !p.out ? "" : " dead") + '" data-a="x.sheet" data-v="who:' + id + '"><i class="omx-av" style="--c:' + seatCol(P, id) + '">' + esc(Array.from(C.n)[0]) + "</i><span><b>" + who(P, id) + "・" + esc(C.n) + "</b><small>" +
        (p.out ? "已經離開" : !p.alive ? "倒下（亡靈）" : STATS.map(function (k) { return esc(N[k]) + " " + p.st[k]; }).join("・")) + "・在「" + esc(tname(P, p.pos)) + "」" + (P.scn && p.side ? "・" + esc(sideN(P, p.side)) : "") + "</small></span></button>";
    }).join("") + "</div>", "omx-others");
  }

  // ── 剛剛發生的事 ──
  // 上半：這個回合和前一個回合翻到的板塊、事件、劇情文字和骰子；下半：引擎寫的文字紀錄最後幾行
  function feedLine(P, f) {
    var N = PKG(P).stats, K = PKG(P), w = f.pid && P.P[f.pid] ? whoCh(P, f.pid) : "";
    switch (f.t) {
      case "tile": return { h: w + " 翻開了「" + esc(tname(P, f.u)) + "」", d: tx(P, "tile." + P.tiles[f.u].k), c: "tile" };
      case "event": return { h: w + " 遇到事件「" + esc(K.events[f.id].n) + "」", d: tx(P, "ev." + f.id), c: "ev" };
      case "story": return tx(P, f.id) ? { h: "", d: tx(P, f.id), c: "story" } : null;
      case "omenRoll": return { h: "轉折判定 " + dice(f.dice) + " 合計 " + f.sum + "，" + (f.go ? "達到 " + f.tn + "，轉折發生" : "未達 " + f.tn), c: f.go ? "bad" : "roll" };
      case "roll": return { h: (f.mon ? esc(monName(P, P.mons[f.mon])) : w) + " 擲" + esc(N[f.stat]) + " " + dice(f.dice) + " 合計 " + f.sum, c: "roll" };
    }
    return null;
  }
  function feedHtml(P) {
    var F = P.feed || [], out = [], turns = 0, i;
    for (i = F.length - 1; i > 0; i--) if (F[i].t === "turn" && ++turns === 2) break;
    F.slice(Math.max(0, i)).forEach(function (f) { var x = feedLine(P, f); if (x) out.push(x); });
    out = out.slice(-6);
    var logs = (P.log || []).slice(-6);
    if (!out.length && !logs.length) return "";
    return px('<div class="head">剛剛發生的事</div>' + (out.length ? '<div class="omx-feed">' + out.map(function (x) { return '<div class="' + x.c + '">' + (x.h ? "<b>" + x.h + "</b>" : "") + (x.d ? "<p>" + ln(x.d) + "</p>" : "") + "</div>"; }).join("") + "</div>" : "") +
      (logs.length ? '<ul class="omx-log">' + logs.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : ""), "omx-fd");
  }

  // ── 劇本：目標、特殊規則、進度 ──
  function scnHtml(P, full) {
    var s = P.scn, K = PKG(P), p = mine(P); if (!s) return "";
    var kind = { coop: "全員合作", traitor: "背叛者一人（公開）", hidden: "背叛者一人（隱藏）", ffa: "各自爭勝" }[s.kind];
    var h = '<div class="omx-scn-t"><small>' + esc(K.threads[s.th]) + "・" + kind + "</small><b>" + ln(tx(P, "scn." + s.id + ".title")) + "</b></div><p>" + ln(tx(P, "scn." + s.id + ".premise")) + "</p>";
    if (s.traitor) h += '<p class="omx-tr">' + (s.traitor === me() ? "你是" + esc(sideN(P, "T")) + "。" + (s.open ? "" : "目前只有你知道。") : esc(sideN(P, "T")) + "是 " + whoCh(P, s.traitor) + "。") + "</p>";
    else if (s.kind === "hidden") h += '<p class="omx-tr">' + esc(sideN(P, "T")) + "尚未公開。任何人都能指認。每輪結束時，若過半數玩家指認同一人，就會公開他的身分。</p>";
    Object.keys(s.goals).forEach(function (side) {
      h += '<div class="omx-goal' + (p && p.side === side ? " my" : "") + '"><small>' + esc(sideN(P, side)) + "的目標" + (p && p.side === side ? "（你這一方）" : "") + "</small><p>" + esc(s.goals[side]) + "</p>" + (s.buffs[side] ? "<p><i>加成：" + esc(s.buffs[side]) + "</i></p>" : "") + "</div>";
    });
    var rules = s.parts.filter(function (x) { return ["hazard", "infect", "hidden", "monster", "supply", "curfew", "tide", "candle", "spot", "drift", "barter", "heave", "swap"].indexOf(x.part) >= 0 && x.rule; });
    if (rules.length) h += '<div class="omx-goal"><small>特殊規則</small>' + rules.map(function (x) { return "<p>" + esc(x.rule) + "</p>"; }).join("") + "</div>";
    return full ? h : px('<div class="head">這一局的劇本</div><div class="omx-scn">' + h + "</div>", "omx-sc");
  }
  // 進度條：一眼看得到的數字（倒數、存量、警報、收視率、守夜、佔領）
  function meters(P) {
    if (!P.scn || P.step === "over") return "";
    var out = [], many = P.scn.parts.filter(function (x) { return x.part === "collect" && x.dst; }).length > 1;
    P.scn.parts.forEach(function (x) {
      var n = esc(x.name);
      if (x.part === "timer") out.push({ n: n, v: "還有 " + x.left + " 輪", c: x.left <= 2 ? "bad" : "" });
      if (x.part === "supply") out.push({ n: n, v: x.pool + "／" + x.max + "（每輪 −" + x.use + "）", c: x.pool <= x.use ? "bad" : "" });
      if (x.part === "ratings") out.push({ n: n, v: x.n + "（每輪 −" + x.use + "）", c: x.n <= x.use ? "bad" : "" });
      if (x.part === "alarm") out.push({ n: n, v: x.n + "／" + x.max, c: x.n >= x.max - 1 ? "bad" : "" });
      if (x.part === "vigil") out.push({ n: n, v: "無人看守 " + x.n + "／" + x.max + " 次", c: x.n >= x.max - 1 ? "bad" : "" });
      if (x.part === "hold") out.push({ n: n, v: x.n + "／" + x.rounds + " 輪", c: "" });
      if (x.part === "curfew") out.push({ n: n, v: x.left === 0 ? "本輪結束時響起" : "再 " + x.left + " 輪後響起", c: x.left === 0 ? "bad" : "" });
      if (x.part === "candle" && x.lit[me()] !== undefined && mine(P) && mine(P).alive) out.push({ n: n, v: x.lit[me()] > 0 ? "你的還能撐 " + x.lit[me()] + " 輪" : "你的已用完，每輪受到 " + x.dmg + " 點傷", c: x.lit[me()] <= 1 ? "bad" : "" });
      if (x.part === "spot" && x.at && P.P[x.at]) out.push({ n: n, v: "本輪結束時照向 " + (x.at === me() ? "你" : whoCh(P, x.at)) + " 身上", c: x.at === me() ? "bad" : "" });
      if (x.part === "drift") out.push({ n: n, v: (x.left === 0 ? "本輪結束時封鎖一處" : "再 " + x.left + " 輪後封鎖一處") + (x.sites.length ? "，現在封住 " + x.sites.length + " 處" : ""), c: x.sites.length ? "bad" : "" });
      if (x.part === "swap") out.push({ n: n, v: (x.left === 0 ? "本輪結束時交換位置" : "再 " + x.left + " 輪後交換位置") + (x.fixed ? "，你已經站穩" : ""), c: x.left === 0 && !x.fixed ? "bad" : "" });
      if (x.part === "tide") out.push({ n: n, v: "目前位於" + esc(PKG(P).zones[x.z]), c: "" });
      if (x.part === "collect" && x.dst) out.push({ n: n + (many && x.side ? "（" + esc(sideN(P, x.side)) + "）" : ""), v: "已交付 " + x.got + "／" + x.need, c: "" });
      if (x.part === "monster") out.push({ n: n, v: "還有 " + x.left + " 個", c: "" });
    });
    if (!out.length) return "";
    return '<div class="omx-meters">' + out.map(function (o) { return '<span class="' + o.c + '"><small>' + o.n + "</small><b>" + o.v + "</b></span>"; }).join("") + "</div>";
  }

  // ── 結局 ──
  // 遊戲結束時主程式畫共用的結算畫面（誰獲勝、再玩一局），這一塊接在它下面：這一局的劇本、每個人的個人結局
  function endHtml(P) {
    var r = P.result; if (!r) return "";
    var h = "";
    if (P.scn) h += '<div class="omx-box"><div class="head">這一局的劇本</div><div class="omx-scn">' + scnHtml(P, true) + "</div></div>";
    h += '<div class="omx-box"><div class="head">每個人的結局</div><div class="omx-ends">' + P.order.map(function (id) {
      var e = (r.ends || {})[id] || {}, C = chr(P, id), win = (r.winners || []).indexOf(id) >= 0;
      return '<div class="' + (win ? "win" : "") + '"><i class="omx-av" style="--c:' + seatCol(P, id) + '">' + esc(Array.from(C.n)[0]) + "</i><div><b>" + who(P, id) + "・" + esc(C.n) + (win ? "（獲勝）" : "") + "</b><small>" + (e.out ? "已經離開" : e.alive ? "活到最後" : "中途倒下") + "</small>" +
        (e.sec ? "<small>私人目標：" + ln(tx(P, "sec." + e.sec)) + "</small><p>" + (e.ok ? "達成。" : "沒有達成。") + ln(tx(P, e.text)) + "</p>" : "") + "</div></div>";
    }).join("") + "</div></div>";
    return h;
  }

  // ── 說明視窗 ──
  function sheetBox(title, body, foot) {
    return '<div class="nx-scrim" data-a="x.sheet" data-v=""></div><div class="nx-sheet omx-sheet" role="dialog" aria-label="' + esc(title) + '"><div class="nx-sh"><h2>' + esc(title) + '</h2></div><div class="nx-sb">' + body + "</div>" + U.NX.acts(foot || btn("sheet", "關閉", "", "primary"), "in") + "</div>";
  }
  function sheetHtml(P) {
    var K = PKG(P), p = mine(P), s = st.sheet, k, id;
    // 開場：這一局第一次進來時跳出來
    if (p && !st.seen["i" + st.gid] && P.step !== "over") {
      var C = chr(P, me());
      return sheetBox(K.name, '<p class="omx-lead">' + ln(K.tagline) + '</p><div class="omx-meh"><i class="omx-av" style="--c:' + seatCol(P, me()) + '">' + esc(Array.from(C.n)[0]) + "</i><div><b>你扮演 " + esc(C.n) + "</b><small>" + esc(C.job) + "</small></div></div><p>" + ln(tx(P, "ch." + p.ch)) + "</p>" + statBar(P, me()) +
        '<div class="omx-goal my"><small>你的私人目標（只有你知道）</small><p>' + ln(tx(P, "sec." + P.me.sec)) + '</p></div><p class="nx-tip">一起探索這個地方。取得' + esc(K.cards.o) + "時要進行轉折判定。等轉折發生，這一局的劇本和各自的目標才會揭曉。" + (U.demo ? "" : "開啟右上角選單，選「遊戲規則」查看完整說明。") + "</p>", btn("seen", "開始探索", "i", "primary"));
    }
    // 轉折：劇本揭曉
    if (P.scn && p && !st.seen["h" + st.gid] && P.step !== "over") return sheetBox("轉折發生", '<div class="omx-scn">' + scnHtml(P, true) + "</div>", btn("seen", "知道了", "h", "primary"));
    if (!s) return "";
    if (s === "sec" && p) return sheetBox("你的私人目標", "<p>" + ln(tx(P, "sec." + P.me.sec)) + '</p><p class="nx-tip">這個目標只有你看得到。遊戲結束時，是否完成目標會決定你的個人結局。</p>');
    if (s === "accuse") { var L = P.acts.filter(function (a) { return a.a === "part" && a.op === "accuse"; }); return sheetBox("指認背叛者", '<p>你覺得誰是' + esc(sideN(P, "T")) + '？每人一次只能指認一人，隨時可以改。每輪結束時，若過半數玩家指認同一人，就會公開他的身分。</p><div class="omx-opts">' + L.map(function (a) { return btn("do", whoCh(P, a.t) + (p.acc === a.t ? "（你現在指認的人）" : ""), JSON.stringify(a), "warn"); }).join("") + "</div>", btn("sheet", "先不指認", "", "")); }
    k = s.split(":")[0]; id = s.slice(k.length + 1);
    if (k === "card") return sheetBox(card(P, id).n, "<p><small>" + esc(isOmen(P, id) ? K.cards.o : K.cards.i) + "</small></p><p>" + esc(cardText(P, id)) + "</p>");
    if (k === "tile" && P.tiles[id]) {
      var T = P.tiles[id], D = K.tiles[T.k], ppl = P.order.filter(function (x) { return P.P[x].pos === id && !P.P[x].out; }), M = marks(P)[id] || [];
      return sheetBox(D.n, "<p><small>" + esc(K.zones[T.z]) + "</small></p><p>" + ln(tx(P, "tile." + T.k)) + "</p>" + (ppl.length ? "<p>在這裡的人：" + ppl.map(function (x) { return whoCh(P, x); }).join("、") + "</p>" : "") + (M.length ? "<p>" + M.map(function (m) { return m.t; }).join("、") + "</p>" : "") + (T.loot ? "<p>地上有 " + T.loot + " 張卡。</p>" : ""));
    }
    if (k === "who" && P.P[id]) {
      var q = P.P[id], C2 = chr(P, id), cs = q.items.concat(q.omens);
      return sheetBox(String(P.names[id]).replace(/🤖\s*/g, "") + "・" + C2.n, "<p><small>" + esc(C2.job) + (q.alive ? "" : "・已經倒下") + "</small></p><p>" + ln(tx(P, "ch." + q.ch)) + "</p>" + statBar(P, id) + "<p>在「" + esc(tname(P, q.pos)) + "」" + (P.scn && q.side ? "，" + esc(sideN(P, q.side)) : "") + "。</p><p>手上的東西：" + (cs.length ? cs.map(function (c) { return "「" + esc(card(P, c).n) + "」"; }).join("") : "沒有") + "</p>");
    }
    return "";
  }

  // ── 選角色（遊戲開始前）：上面一張比較表，一個角色一列、四項屬性並排，方便比較；點一列展開介紹和「選這個角色」 ──
  function pickHtml(P) {
    var K = PKG(P), N = K.stats, my = P.P[me()], can = {}, by = {};
    (P.acts || []).forEach(function (a) { if (a.a === "choose") can[a.ch] = a; });
    P.order.forEach(function (id) { if (P.P[id].ch) by[P.P[id].ch] = id; });
    var nameOf = function (id) { return id === me() ? "你" : esc(String(P.names[id]).replace(/🤖\s*/g, "")); };
    var wait = P.order.filter(function (id) { return !P.P[id].ch && P.auto.indexOf(id) < 0; });
    var open = st.pickOpen == null ? (my && my.ch) || "" : st.pickOpen;
    var h = px('<div class="head">選角色</div><p class="omx-evd">' + esc(K.name) + "：" + ln(K.tagline) + '</p>' +
      '<div class="desc">每人選一名角色，不能重複。只要還有人沒選好，你就能改選。' + (P.auto.length ? "電腦玩家會從剩下的角色中選擇。" : "") + "時間到了還沒選，系統會替你分配角色。</div>" +
      (U.timerBar ? U.timerBar() : "") +
      '<div class="omx-pickw">' + (wait.length ? "還沒選的人：" + wait.map(nameOf).join("、") : "大家都選好了，遊戲即將開始") + "</div>", "omx-pickh");
    var rows = '<div class="omx-prh"><span>點選角色查看介紹</span><span class="omx-prs">' + STATS.map(function (k) { return "<small>" + esc(N[k]) + "</small>"; }).join("") + "</span></div>";
    Object.keys(K.chars).forEach(function (c, i) {
      var C = K.chars[c], who = by[c], mineIt = who === me(), isOpen = open === c;
      rows += '<button type="button" class="omx-pr' + (isOpen ? " open" : "") + (mineIt ? " mine" : who ? " taken" : "") + '" data-a="x.pickopen" data-v="' + esc(c) + '">' +
        '<i class="omx-av" style="--c:' + COL[i % COL.length] + '">' + esc(Array.from(C.n)[0]) + '</i><span class="omx-prn"><b>' + esc(C.n) + "</b>" + (mineIt ? "<small>你選的</small>" : who ? "<small>" + nameOf(who) + " 選了</small>" : "") + "</span>" +
        '<span class="omx-prs">' + STATS.map(function (k) { return '<b class="' + (C.st[k] >= 5 ? "hi" : C.st[k] <= 2 ? "lo" : "") + '">' + C.st[k] + "</b>"; }).join("") + "</span></button>";
      if (isOpen) rows += '<div class="omx-pd' + (mineIt ? " mine" : "") + '"><small>' + esc(C.job) + "</small>" + (tx(P, "ch." + c) ? "<p>" + ln(tx(P, "ch." + c)) + "</p>" : "") +
        (mineIt ? '<div class="omx-pcs on">你選了這個角色</div>' : who ? '<div class="omx-pcs">' + nameOf(who) + " 選了這個角色</div>" : can[c] ? '<div class="omx-opts">' + btn("do", my && my.ch ? "改選這個角色" : "選這個角色", JSON.stringify(can[c]), "primary") + "</div>" : "") + "</div>";
    });
    h += px('<div class="head">角色和屬性</div><div class="omx-prl">' + rows + "</div>", "omx-pick");
    h += px('<div class="head">四項屬性怎麼用</div><div class="omx-leg">' +
      "<p><b>" + esc(N.m) + "</b>決定你在戰鬥時能擲幾顆骰子。</p><p><b>" + esc(N.s) + "</b>決定你每回合最多能走幾格。</p><p><b>" + esc(N.k) + "、" + esc(N.w) + "</b>事件與劇本中的檢定最常用到這兩項。</p>" +
      "<p>檢定時，屬性有幾點就擲幾顆骰子，點數越高越容易通過。身體傷害扣" + esc(N.m) + "或" + esc(N.s) + "，精神傷害扣" + esc(N.k) + "或" + esc(N.w) + "。任何一項屬性降到 0，角色就會倒下。</p></div>");
    return h;
  }

  V.omen = {
    reset: reset,
    view: function (P) {
      U = window.MK_UI; OM = window.MK_OMEN;
      if (!OM || !OM.packs[P.pack]) return px('<div class="head">正在載入主題資料…</div>');
      var gid = S().gid || "";
      if (gid !== st.gid) { reset(); st.gid = gid; }
      if (P.step === "pick" || P.phase === "pick") return '<div class="omx">' + pickHtml(P) + "</div>";
      var p = mine(P);
      if (p && st.zoneAt !== p.pos) { st.zoneAt = p.pos; st.zone = null; } // 自己換了位置：地圖回到自己所在的區域
      var h = strip(P);
      if (P.step === "over") h += '<div class="omx-over">' + endHtml(P) + "</div>";
      else if (P.pending && P.pending.pid === me()) h += now(P) + actsHtml(P) + feedHtml(P) + meters(P) + mapHtml(P) + meHtml(P) + (P.scn ? scnHtml(P) : "") + othersHtml(P); // 等自己決定：選項放最上面，下面接剛剛發生的事
      else h += now(P) + meters(P) + mapHtml(P) + actsHtml(P) + feedHtml(P) + meHtml(P) + (P.scn ? scnHtml(P) : "") + othersHtml(P) + endBar(P);
      return '<div class="omx">' + h + sheetHtml(P) + "</div>";
    },
    // 畫完之後：地圖比框大時，換了位置或換了區域就把自己所在的板塊（沒有就第一塊）捲到中間；之後玩家自己拖著看不會被拉回來
    after: function () {
      // 選完角色、遊戲開始的那一刻，畫面回到最上面
      var P0 = U && S().party;
      if (P0 && P0.step === "pick") st.pickSeen = true;
      else if (P0 && st.pickSeen) { st.pickSeen = false; window.scrollTo(0, 0); }
      var w = document.querySelector(".omx-mapw"); if (!w) return;
      var P = U && S().party, key = P ? (P.P[me()] ? P.P[me()].pos : "") + "|" + zoneOf(P) + "|" + st.gid : "";
      if (key === st.mapKey) return;
      st.mapKey = key;
      var t = w.querySelector(".omx-t.here") || w.querySelector(".omx-t");
      if (t) { w.scrollLeft = Math.max(0, t.offsetLeft - (w.clientWidth - t.offsetWidth) / 2); w.scrollTop = Math.max(0, t.offsetTop - (w.clientHeight - t.offsetHeight) / 2); } // .omx-mapw 是 position: relative，offsetLeft、offsetTop 就是在地圖裡的位置
    },
    // 結算畫面裡、在「再玩一局」上面多放的內容
    end: function (P) {
      U = window.MK_UI; OM = window.MK_OMEN;
      if (!OM || !OM.packs[P.pack] || !P.result) return "";
      return '<div class="omx omx-over">' + endHtml(P) + "</div>";
    },
    click: function (a, v) {
      U = window.MK_UI; OM = window.MK_OMEN; var P = S().party; if (!P) return;
      if (a === "zone") { st.zone = v; return U.render(); }
      if (a === "sheet") { st.sheet = v || ""; return U.render(); }
      if (a === "seen") { st.seen[v + st.gid] = 1; return U.render(); }
      if (a === "give") { st.give = !st.give; return U.render(); }
      if (a === "pickopen") { var cur0 = st.pickOpen == null ? ((P.P[me()] || {}).ch || "") : st.pickOpen; st.pickOpen = cur0 === v ? "" : v; return U.render(); }
      if (a === "tile") { st.sheet = "tile:" + v; return U.render(); }
      if (a === "move") return U.send("move", { dir: v });
      if (a === "via") return U.send("move", { via: v });
      // 送出動作。動作的對象 t 改叫 tg 再送：訊息本身的 t 是訊息種類，不能蓋掉（裁判那邊會換回來）
      if (a === "do") { var o = JSON.parse(v), d = {}; for (var k in o) if (k !== "a") d[k === "t" ? "tg" : k] = o[k]; st.sheet = ""; st.give = false; return U.send(o.a, d); }
    },
  };
})();
