// 娛樂聚寶盆：瘟疫危機的遊戲畫面（主程式 app.js 透過 MK_VIEWS 呼叫；外框和樣式在 src/neon/neon.css）。禁制之島有自己的整頁畫面，在 src/island/
(function () {
  var U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var esc = U.esc, GI = U.GI, X0 = U.NX, px = X0.px, acts = X0.acts, face = X0.face, img = X0.img;
  function S() { return U.S(); }
  function me() { return S().me; }
  function send(a, d) { U.send(a, d); }
  function rr() { U.render(); }
  function btn(a, label, v, cls, dis) { return '<button class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }

  // 角色列的標題：頭像、角色名、玩家、所在位置、能力說明
  function roleHead(X, info, where, n) { return '<div class="fi-rh"><i style="--pc:' + info[X.r].c + '">' + face(X.owner) + "</i><div><b>" + info[X.r].n + "</b><small>" + esc(X.ownerName) + "・在" + esc(where) + (n || "") + '</small></div></div><p class="fi-rd">' + esc(info[X.r].d) + "</p>"; }

  // ═════════ 瘟疫危機 ═════════
  var pd = { key: null, sel: null, mover: null, mode: null, ev: null, cure: [], fc: [], zoom: window.innerWidth >= 1000 ? 1 : 2.4, rmFor: null, centered: null };
  var PD_HEX = { B: "#2f74f0", Y: "#ffc81f", K: "#5c6168", R: "#e8322b" };
  var PD_CUBE = { B: ["#6fa5ff", "#2f6be4", "#173f9c"], Y: ["#ffe57a", "#f5bb14", "#b07c00"], K: ["#747a82", "#3c4148", "#191c20"], R: ["#ff7e74", "#de2d25", "#8f120d"] };
  var PD_SHORT = { planner: "規", dispatcher: "調", medic: "醫", ops: "營", quarantine: "檢", researcher: "研", scientist: "科" };
  function cn(P, k) { return P.city[k] ? P.city[k][0] : k; }
  function pdHere(P, k) { return P.roles.filter(function (X) { return X.pos === k; }); }
  function pdCubeList(P, k) { var c = P.cubes[k] || {}, out = []; ["B", "Y", "K", "R"].forEach(function (col) { for (var i = 0; i < (c[col] || 0); i++) out.push(col); }); return out; }
  function pdMoves(P, R, T, to) {
    var o = [], C = P.city, st = P.stations;
    if (!to || to === T.pos) return o;
    if (C[T.pos][4].split(" ").indexOf(to) >= 0) o.push({ how: "drive", label: "移動（相鄰）" });
    var dc = R.hand.filter(function (c) { return c.t === "city" && c.c === to; })[0];
    if (dc) o.push({ how: "direct", card: dc.id, label: "直飛（棄置「" + cn(P, to) + "」卡）" });
    var cc = R.hand.filter(function (c) { return c.t === "city" && c.c === T.pos; })[0];
    if (cc) o.push({ how: "charter", card: cc.id, label: "包機（棄置「" + cn(P, T.pos) + "」卡）" });
    if (st.indexOf(T.pos) >= 0 && st.indexOf(to) >= 0) o.push({ how: "shuttle", label: "研究站接駁機" });
    if (R.r === "dispatcher" && P.roles.some(function (X) { return X.i !== T.i && X.pos === to; })) o.push({ how: "pawn", label: "調度到隊友身邊" });
    if (R.r === "ops" && T.i === R.i && !P.opsUsed && st.indexOf(R.pos) >= 0 && R.hand.some(function (c) { return c.t === "city"; })) o.push({ how: "ops", label: "營運專機（棄置任一張城市卡）" });
    return o;
  }
  function pdCard(P, c, attrs, on) {
    var T = attrs ? "button" : "span";
    if (c.t === "event") return "<" + T + (attrs || "") + ' class="pd-card ev' + (on ? " on" : "") + '"><b>' + esc(P.events[c.c].n) + "</b></" + T + ">";
    return "<" + T + (attrs || "") + ' class="pd-card' + (on ? " on" : "") + '" style="--cc:' + PD_HEX[P.city[c.c][1]] + '"><i></i><b>' + esc(cn(P, c.c)) + "</b></" + T + ">";
  }
  function cubePath(c) { var k = PD_CUBE[c]; return '<path d="M12 1 23 7 12 13 1 7Z" fill="' + k[0] + '"/><path d="M1 7 12 13V26L1 20Z" fill="' + k[1] + '"/><path d="M23 7 12 13V26L23 20Z" fill="' + k[2] + '"/>'; }
  function cube(c) { return '<svg class="cube" viewBox="0 0 24 27" aria-hidden="true">' + cubePath(c) + "</svg>"; }
  // 地圖：底圖 map.webp 照城市座標畫的（tools/neon_art.py），上面用 SVG 放航線、城市、方塊、棋子
  function pdMap(P, hot, mover) {
    var C = P.city, keys = Object.keys(C), s = '<svg class="pd-svg" viewBox="0 0 1210 560" style="width:' + Math.round(pd.zoom * 100) + '%;background-image:url(' + img("map") + ')">';
    s += '<defs><clipPath id="pdav"><circle r="13"/></clipPath>';
    ["B", "Y", "K", "R"].forEach(function (c) { s += '<g id="pdq' + c + '">' + cubePath(c) + '</g><radialGradient id="pdc' + c + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="' + PD_CUBE[c][0] + '"/><stop offset="1" stop-color="' + PD_CUBE[c][1] + '"/></radialGradient>'; });
    s += '</defs><g stroke="#f4f1e6" stroke-opacity=".72" stroke-width="2.2" fill="none">';
    keys.forEach(function (a) {
      C[a][4].split(" ").forEach(function (b) {
        if (a > b) return;
        var x1 = C[a][2], y1 = C[a][3], x2 = C[b][2], y2 = C[b][3];
        if (Math.abs(x1 - x2) > 600) {
          var L = x1 < x2 ? [x1, y1, x2, y2] : [x2, y2, x1, y1], mid = (L[1] + L[3]) / 2;
          s += '<path d="M' + L[0] + " " + L[1] + " L0 " + mid + '" stroke-dasharray="7 6"/><path d="M' + L[2] + " " + L[3] + " L1210 " + mid + '" stroke-dasharray="7 6"/>';
        } else s += '<path d="M' + x1 + " " + y1 + " L" + x2 + " " + y2 + '"/>';
      });
    });
    s += "</g>";
    keys.forEach(function (k) {
      var c = C[k], cubes = pdCubeList(P, k), here = pdHere(P, k), st = P.stations.indexOf(k) >= 0;
      s += '<g class="pd-c' + (hot[k] ? " hot" : "") + (pd.sel === k ? " sel" : "") + (P.lastInfect.indexOf(k) >= 0 ? " hit" : "") + (mover && mover.pos === k ? " me" : "") + '" data-a="x.city" data-v="' + k + '" transform="translate(' + c[2] + " " + c[3] + ')"><circle r="27" fill="transparent"/>';
      if (hot[k] || pd.sel === k || (mover && mover.pos === k)) s += '<circle class="ring" r="18"/>';
      s += '<circle r="11" fill="url(#pdc' + c[1] + ')" stroke="#fff" stroke-width="2.4"/>';
      if (st) s += '<g transform="translate(-26 -25)"><path d="M0 8 L8 1 L16 8 V18 H0 Z" fill="#fff3dc" stroke="#23160a" stroke-width="1.6"/><path d="M6 10.500 H10 M8 8.500 V12.500" stroke="#c3281c" stroke-width="2.4"/></g>';
      cubes.forEach(function (cc, i) { var row = Math.floor(i / 5), inRow = row ? cubes.length - 5 : Math.min(cubes.length, 5); s += '<use href="#pdq' + cc + '" transform="translate(' + ((i % 5) * 17 - inRow * 8.5) + " " + (-34 - row * 19) + ') scale(.72)"/>'; });
      here.forEach(function (X, i) { var u = MK_AV.src(X.owner); s += '<g transform="translate(' + (28 + i * 25) + ' 0)"><circle r="15.500" fill="' + P.roleInfo[X.r].c + '" stroke="#14100a" stroke-width="1.6"/>' + (u ? '<image href="' + u + '" x="-13" y="-13" width="26" height="26" clip-path="url(#pdav)"/>' : '<text y="5" font-size="14" font-weight="900" text-anchor="middle">' + PD_SHORT[X.r] + "</text>") + "</g>"; });
      s += '<text y="31" class="pd-lab">' + esc(c[0]) + "</text></g>";
    });
    return s + "</svg>";
  }
  V.pandemic = {
    reset: function () { pd = { key: null, sel: null, mover: null, mode: null, ev: null, cure: [], fc: [], zoom: pd.zoom, rmFor: null, centered: null }; },
    view: function (P) {
      var h = "", R = P.roles[P.turn], mine = P.step === "act" && R.owner === me(), info = P.roleInfo;
      var key = P.step + "|" + P.turn + "|" + P.left + "|" + (P.need == null ? "" : P.need);
      if (key !== pd.key) { pd.key = key; pd.mode = null; pd.ev = null; pd.cure = []; pd.rmFor = null; pd.mover = null; if (P.step !== "forecast") pd.fc = []; }
      var needMe = P.need != null && P.roles[P.need] && P.roles[P.need].owner === me();
      var T = pd.mover != null && R.r === "dispatcher" ? P.roles[pd.mover] : R;
      var head = P.step === "act" ? (mine ? "輪到你的" + info[R.r].n + "：還有 " + P.left + " 個行動" : "輪到 " + esc(R.ownerName) + " 的" + info[R.r].n + "（剩 " + P.left + " 個行動）") :
        P.step === "discard" ? (needMe ? "手牌超過 7 張：棄置 1 張（也可以打出事件卡）" : "等待 " + info[P.roles[P.need].r].n + " 棄牌中…") :
        P.step === "forecast" ? (needMe ? "預報：依你想要的順序排列感染牌" : "等待 " + info[P.roles[P.need].r].n + " 排列預報中…") : P.win ? "拯救世界" : "疫情失控";
      h += px('<div class="head">' + head + '</div><div class="pd-cures">' + ["B", "Y", "K", "R"].map(function (c) { return '<span class="st' + (P.cured[c] || 0) + '" title="' + P.col[c] + '">' + cube(c) + "<b>" + P.supply[c] + "</b>" + (P.cured[c] ? "<em>" + (P.cured[c] === 2 ? "已根除" : "有解藥") + "</em>" : "") + "</span>"; }).join("") + "</div>" +
        '<div class="pd-decks"><span>爆發 <b>' + P.outbreaks + "/" + P.maxOut + "</b></span><span>感染率 <b>" + P.rates[P.rateIdx] + "</b></span><span>牌堆 <b>" + P.pdeckN + "</b></span><span>流行病 <b>" + P.epiLeft + "</b></span>" + (P.quiet ? "<span>寧靜之夜</span>" : "") + "</div>" +
        (P.last ? '<div class="desc last">' + esc(P.last.text) + "</div>" : "") + U.timerBar(), "sm");
      h = '<div class="xa">' + h + '</div><div class="xb">';
      // 地圖上要亮起來的城市
      var hot = {};
      if (mine && !pd.mode) {
        P.city[T.pos][4].split(" ").forEach(function (k) { hot[k] = 1; });
        if (P.stations.indexOf(T.pos) >= 0) P.stations.forEach(function (k) { if (k !== T.pos) hot[k] = 1; });
        R.hand.forEach(function (c) { if (c.t === "city" && c.c !== T.pos) hot[c.c] = 1; });
      }
      h += '<div class="pd-map"><div class="pd-mapbox">' + pdMap(P, hot, mine ? T : R) + "</div>" + btn("zoom", pd.zoom > 1 ? "看全圖" : "放大", null, "small") + "</div>";
      if (P.lastInfect.length) h += '<div class="pd-hit">最新感染 ' + P.lastInfect.map(function (k) { return '<span style="--cc:' + PD_HEX[P.city[k][1]] + '"><i></i>' + esc(cn(P, k)) + "</span>"; }).join("") + "</div>";
      var bar = "";
      // 預報
      if (P.step === "forecast" && P.forecast) {
        var rest = P.forecast.filter(function (k) { return pd.fc.indexOf(k) < 0; });
        h += '<div class="pd-panel"><b>依序點選：第一張會最先被翻開</b><div class="pd-fc">' + pd.fc.map(function (k, j) { return '<span class="pd-chip on">' + (j + 1) + ". " + esc(cn(P, k)) + "</span>"; }).join("") + "</div>" +
          '<div class="pd-fc">' + rest.map(function (k) { return '<button class="pd-chip" data-a="x.fc" data-v="' + k + '" style="--cc:' + PD_HEX[P.city[k][1]] + '">' + esc(cn(P, k)) + "</button>"; }).join("") + "</div>" +
          '<div class="row">' + btn("fcReset", "重新排列", null, "ghost small", !pd.fc.length) + btn("fcGo", "確認順序", null, "primary", rest.length > 0) + "</div></div>";
      }
      // 選到的城市
      if (pd.sel && P.city[pd.sel]) {
        var k = pd.sel, c = P.city[k], cubes = P.cubes[k] || {}, here = pdHere(P, k);
        h += '<div class="pd-panel pd-city" style="--cc:' + PD_HEX[c[1]] + '"><div class="pd-ch"><i></i><b>' + esc(c[0]) + "</b><small>" + P.col[c[1]] + "地區" + (P.stations.indexOf(k) >= 0 ? "・有研究站" : "") + "</small>" + btn("unsel", "關閉", null, "ghost small") + "</div>" +
          '<div class="pd-cl">' + (["B", "Y", "K", "R"].filter(function (x) { return cubes[x]; }).map(function (x) { return '<span style="--cc:' + PD_HEX[x] + '"><i></i>' + P.col[x] + " × " + cubes[x] + "</span>"; }).join("") || "<span>沒有疫情</span>") +
          (here.length ? "<span>在這裡：" + here.map(function (X) { return info[X.r].n; }).join("、") + "</span>" : "") + "</div>";
        if (pd.mode === "airlift" && pd.ev && pd.ev.role != null) h += '<div class="row">' + btn("evGo", "空運" + info[P.roles[pd.ev.role].r].n + "到這裡", null, "primary", P.roles[pd.ev.role].pos === k) + "</div>";
        else if (pd.mode === "grant") h += '<div class="row">' + btn("evGo", "在此建造研究站", null, "primary", P.stations.indexOf(k) >= 0) + "</div>";
        else if (mine && !pd.mode) {
          var mv = pdMoves(P, R, T, k);
          if (mv.length) h += '<div class="pd-mv"><small>' + (T.i !== R.i ? "讓" + info[T.r].n : "") + "前往" + esc(c[0]) + "：</small>" + mv.map(function (o) { return '<button class="btn small' + (o.how === "drive" ? " cyan" : "") + '" data-a="x.go" data-v="' + o.how + ":" + (o.card || "") + '">' + esc(o.label) + "</button>"; }).join("") + "</div>";
          else if (k !== T.pos) h += '<small class="muted">' + (T.i !== R.i ? info[T.r].n : "你") + "目前無法抵達此處</small>";
        }
        h += "</div>";
      }
      // 行動
      if (mine) {
        var here2 = pdHere(P, R.pos).filter(function (X) { return X.i !== R.i; }), cubes2 = P.cubes[R.pos] || {};
        var stationHere = P.stations.indexOf(R.pos) >= 0, need = R.r === "scientist" ? 4 : 5;
        var canBuild = !stationHere && (R.r === "ops" || R.hand.some(function (c) { return c.t === "city" && c.c === R.pos; }));
        var cureCol = ["B", "Y", "K", "R"].filter(function (x) { return !P.cured[x] && R.hand.filter(function (c) { return c.t === "city" && P.city[c.c][1] === x; }).length >= need; });
        if (R.r === "dispatcher") h += '<div class="nx-tip">調度員要移動誰？</div><div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.mover" data-v="' + X.i + '" class="' + (T.i === X.i ? "on" : "") + '">' + (X.i === R.i ? "自己" : info[X.r].n) + "</button>"; }).join("") + "</div>";
        bar = (stationHere ? cureCol.map(function (x) { return '<button class="btn primary wide" data-a="x.cureMode" data-v="' + x + '">研發' + P.col[x] + "解藥</button>"; }).join("") : "") +
          ["B", "Y", "K", "R"].filter(function (x) { return cubes2[x]; }).map(function (x) { return '<button class="btn" data-a="x.treat" data-v="' + x + '">' + cube(x) + "治療" + P.col[x] + "</button>"; }).join("") +
          (canBuild ? btn("build", "建造研究站" + (R.r === "ops" ? "" : "<small>棄置「" + cn(P, R.pos) + "」</small>"), null) : "") +
          (here2.length ? btn("mode", "分享知識", "share", pd.mode === "share" ? "on" : "") : "") +
          (R.r === "planner" && !R.stored && P.pdisEvents.length ? btn("mode", "取回事件卡", "plan", pd.mode === "plan" ? "on" : "") : "") +
          btn("end", "結束行動", null, "primary");
        if (pd.mode === "share") {
          var opts = [];
          here2.forEach(function (O) {
            R.hand.forEach(function (c) { if (c.t === "city" && (c.c === R.pos || R.r === "researcher")) opts.push('<button class="btn small" data-a="x.share" data-v="' + O.i + ":" + c.id + ':give">把「' + esc(cn(P, c.c)) + "」交給" + info[O.r].n + "</button>"); });
            O.hand.forEach(function (c) { if (c.t === "city" && (c.c === R.pos || O.r === "researcher")) opts.push('<button class="btn small" data-a="x.share" data-v="' + O.i + ":" + c.id + ':take">向' + info[O.r].n + "取得「" + esc(cn(P, c.c)) + "」</button>"); });
          });
          h += '<div class="pd-panel">' + (opts.length ? opts.join("") : '<small class="muted">須持有「' + esc(cn(P, R.pos)) + "」這張卡才能交換（研究員除外）</small>") + "</div>";
        }
        if (pd.mode === "plan") h += '<div class="pd-panel"><small>從棄牌堆取回 1 張事件卡</small>' + P.pdisEvents.map(function (c) { return '<button class="btn small" data-a="x.plan" data-v="' + c.id + '">' + esc(P.events[c.c].n) + "</button>"; }).join("") + "</div>";
        if (pd.mode === "cure") h += '<div class="pd-panel"><small>選擇 ' + need + " 張" + P.col[pd.col] + "城市卡（點選下方手牌增減）</small>" + '<div class="row">' + btn("cureGo", "研發解藥（已選 " + pd.cure.length + "）", null, "primary", pd.cure.length !== need) + btn("cancel", "取消", null, "ghost small") + "</div></div>";
        if (pd.mode === "ops") h += '<div class="pd-panel"><small>選擇 1 張城市卡棄置，飛到「' + esc(cn(P, pd.sel)) + "」</small>" + R.hand.filter(function (c) { return c.t === "city"; }).map(function (c) { return pdCard(P, c, ' data-a="x.opsGo" data-v="' + c.id + '"'); }).join("") + btn("cancel", "取消", null, "ghost small") + "</div>";
      }
      if (pd.rmFor) h += '<div class="pd-panel"><small>研究站最多 6 座，請選擇一座拆除</small>' + P.stations.map(function (k) { return '<button class="btn small" data-a="x.rm" data-v="' + k + '">拆除' + esc(cn(P, k)) + "</button>"; }).join("") + btn("cancel", "取消", null, "ghost small") + "</div>";
      // 事件卡進行中
      if (pd.ev) {
        var E = pd.ev, en = P.events[E.k].n;
        h += '<div class="pd-panel pd-evp"><b>' + esc(en) + "</b><small>" + esc(P.events[E.k].d) + "</small>";
        if (E.k === "airlift") h += '<div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.evRole" data-v="' + X.i + '" class="' + (E.role === X.i ? "on" : "") + '">' + info[X.r].n + "</button>"; }).join("") + "</div><small>" + (E.role == null ? "先選擇要空運的隊友" : "再點選地圖上的目的地") + "</small>";
        if (E.k === "grant") h += "<small>點選地圖上要建造研究站的城市</small>";
        if (E.k === "resilient") h += '<div class="pd-fc">' + (P.idis.length ? P.idis.map(function (k) { return '<button class="pd-chip" data-a="x.res" data-v="' + k + '" style="--cc:' + PD_HEX[P.city[k][1]] + '">' + esc(cn(P, k)) + "</button>"; }).join("") : "<small>感染棄牌堆已空</small>") + "</div>";
        h += btn("cancel", "取消", null, "ghost small") + "</div>";
      }
      // 角色和手牌
      h += '</div><div class="xc"><div class="pd-roles">' + P.roles.map(function (X) {
        var mineR = X.owner === me(), cur = X.i === P.turn && P.step === "act", disc = P.step === "discard" && P.need === X.i && mineR;
        var evOk = mineR && P.step !== "forecast" && P.step !== "over";
        return px(roleHead(X, info, cn(P, X.pos), "・手牌 " + X.hand.length + "/7") + '<div class="pd-hand">' + X.hand.map(function (c) {
          var a = "";
          if (disc) a = ' data-a="x.disc" data-v="' + c.id + '"';
          else if (c.t === "event" && evOk) a = ' data-a="x.ev" data-v="' + X.i + ":" + c.id + ":" + c.c + '"';
          else if (pd.mode === "cure" && cur && mineR && c.t === "city" && P.city[c.c][1] === pd.col) a = ' data-a="x.cureCard" data-v="' + c.id + '"';
          else if (c.t === "city") a = ' data-a="x.city" data-v="' + c.c + '"';
          return pdCard(P, c, a, pd.cure.indexOf(c.id) >= 0);
        }).join("") + (X.stored ? pdCard(P, X.stored, evOk ? ' data-a="x.ev" data-v="' + X.i + ":" + X.stored.id + ":" + X.stored.c + '"' : "") : "") + (X.hand.length || X.stored ? "" : '<small class="muted">沒有牌</small>') + "</div>", "sm pd-role" + (cur ? " turn" : "") + (mineR ? " mine" : ""));
      }).join("") + "</div>";
      // 地圖初次出現或換人時，把畫面捲到目前角色附近
      var ck = P.turn + "|" + P.step;
      if (pd.centered !== ck) { pd.centered = ck; setTimeout(function () { pdCenter(P.city[(mine ? T : R).pos]); }, 60); }
      return '<div class="xg xg-pd">' + h + "</div>" + acts(bar, "wrap three") + "</div>";
    },
    click: function (a, v, b) {
      var P = S().party, R = P.roles[P.turn], p;
      if (a === "zoom") { pd.zoom = pd.zoom > 1 ? 1 : 2.4; rr(); var Rp = P.city[R.pos]; return setTimeout(function () { pdCenter(Rp); }, 30); }
      if (a === "city") {
        if (pd.mode === "airlift" && pd.ev && pd.ev.role == null) return U.toast("先選擇要空運的隊友");
        pd.sel = pd.sel === v && !pd.mode ? null : v; return rr();
      }
      if (a === "unsel") { pd.sel = null; return rr(); }
      if (a === "cancel") { pd.mode = null; pd.ev = null; pd.cure = []; pd.rmFor = null; return rr(); }
      if (a === "mover") { pd.mover = Number(v); return rr(); }
      if (a === "mode") { pd.mode = pd.mode === v ? null : v; return rr(); }
      if (a === "end") return send("end");
      if (a === "treat") return send("treat", { color: v });
      if (a === "go") {
        p = v.split(":");
        var T = pd.mover != null && R.r === "dispatcher" ? pd.mover : R.i;
        if (p[0] === "ops") { pd.mode = "ops"; return rr(); }
        send("move", { to: pd.sel, how: p[0], card: p[1] || "", role: T });
        pd.sel = null; return;
      }
      if (a === "opsGo") { send("move", { to: pd.sel, how: "ops", card: v, role: R.i }); pd.mode = null; pd.sel = null; return; }
      if (a === "build") {
        var bc = R.hand.filter(function (c) { return c.t === "city" && c.c === R.pos; })[0];
        if (P.stations.length >= 6) { pd.rmFor = { a: "build", card: bc ? bc.id : "" }; return rr(); }
        return send("build", { card: bc ? bc.id : "" });
      }
      if (a === "rm") {
        var f = pd.rmFor; pd.rmFor = null;
        if (f.a === "build") return send("build", { card: f.card, remove: v });
        send("event", { by: f.by, card: f.card, to: f.to, remove: v }); pd.ev = null; pd.mode = null; return;
      }
      if (a === "share") { p = v.split(":"); send("share", { role: Number(p[0]), card: p[1], dir: p[2] }); pd.mode = null; return; }
      if (a === "plan") { pd.mode = null; return send("plan", { card: v }); }
      if (a === "cureMode") {
        pd.mode = "cure"; pd.col = v; pd.cure = [];
        var need = R.r === "scientist" ? 4 : 5;
        R.hand.forEach(function (c) { if (c.t === "city" && P.city[c.c][1] === v && pd.cure.length < need) pd.cure.push(c.id); });
        return rr();
      }
      if (a === "cureCard") { var j = pd.cure.indexOf(v); if (j >= 0) pd.cure.splice(j, 1); else pd.cure.push(v); return rr(); }
      if (a === "cureGo") { send("cure", { cards: pd.cure.join(",") }); pd.mode = null; pd.cure = []; return; }
      if (a === "disc") return send("discard", { card: v });
      if (a === "ev") {
        p = v.split(":");
        var E = { by: Number(p[0]), card: p[1], k: p[2] };
        if (E.k === "quiet" || E.k === "forecast") return send("event", { by: E.by, card: E.card });
        pd.ev = E; pd.mode = E.k === "airlift" ? "airlift" : E.k === "grant" ? "grant" : "res"; pd.sel = null;
        return rr();
      }
      if (a === "evRole") { pd.ev.role = Number(v); return rr(); }
      if (a === "res") { send("event", { by: pd.ev.by, card: pd.ev.card, to: v }); pd.ev = null; pd.mode = null; return; }
      if (a === "evGo") {
        var E2 = pd.ev;
        if (E2.k === "airlift") send("event", { by: E2.by, card: E2.card, role: E2.role, to: pd.sel });
        else if (E2.k === "grant") {
          if (P.stations.length >= 6) { pd.rmFor = { a: "grant", by: E2.by, card: E2.card, to: pd.sel }; return rr(); }
          send("event", { by: E2.by, card: E2.card, to: pd.sel });
        }
        pd.ev = null; pd.mode = null; pd.sel = null; return;
      }
      if (a === "fc") { pd.fc.push(v); return rr(); }
      if (a === "fcReset") { pd.fc = []; return rr(); }
      if (a === "fcGo") { send("forecast", { order: pd.fc.join(",") }); pd.fc = []; return; }
    },
  };
  function pdCenter(c) {
    var box = document.querySelector(".pd-mapbox");
    if (!box || !c) return;
    var sw = box.scrollWidth, sh = box.scrollHeight;
    box.scrollLeft = Math.max(0, (c[2] / 1210) * sw - box.clientWidth / 2);
    box.scrollTop = Math.max(0, (c[3] / 560) * sh - box.clientHeight / 2);
  }

})();
