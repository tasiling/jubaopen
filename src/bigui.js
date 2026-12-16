// 娛樂聚寶盆：禁制之島、瘟疫危機、演化論、風聲的遊戲畫面（主程式 app.js 透過 MK_VIEWS 呼叫）
(function () {
  var U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var esc = U.esc, GI = U.GI;
  function S() { return U.S(); }
  function me() { return S().me; }
  function send(a, d) { U.send(a, d); }
  function rr() { U.render(); }
  function btn(a, label, v, cls, dis) { return '<button class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }

  // ═════════ 禁制之島 ═════════
  var fi = { mode: null, sel: [], role: null, card: null, key: null };
  var FI_SHORT = { pilot: "飛", engineer: "工", explorer: "探", diver: "潛", navigator: "領", messenger: "信" };
  var FI_IC = { earth: "e-fi_earth", wind: "e-fi_wind", fire: "e-fi_fire", ocean: "e-fi_ocean", heli: "e-heli", sand: "e-sandbag", rise: "e-waterrise" };
  function fiCard(P, c, attrs, on) {
    return '<span class="fi-card k-' + c.k + (on ? " on" : "") + '"' + (attrs || "") + ">" + GI(FI_IC[c.k], "e") + "<b>" + esc(P.cardName[c.k]) + "</b></span>";
  }
  V.island = {
    reset: function () { fi = { mode: null, sel: [], role: null, card: null, key: null }; },
    view: function (P) {
      var h = "", R = P.roles[P.turn], mine = P.step === "act" && R.owner === me(), info = P.roleInfo;
      var key = P.step + "|" + P.turn + "|" + P.left + "|" + (P.need == null ? "" : P.need);
      if (key !== fi.key) { fi.key = key; fi.mode = null; fi.sel = []; fi.role = null; fi.card = null; }
      var needMe = P.need != null && P.roles[P.need] && P.roles[P.need].owner === me();
      var head = P.step === "act" ? (mine ? "輪到你的" + info[R.r].n + "：還有 " + P.left + " 個行動" : "輪到 " + esc(R.ownerName) + " 的" + info[R.r].n) :
        P.step === "discard" ? (needMe ? "手牌超過 5 張：丟掉一張（或用掉特殊卡）" : "等 " + info[P.roles[P.need].r].n + " 丟牌…") :
        P.step === "swim" ? (needMe ? "腳下的地沉了！點一塊地游過去" : "等 " + info[P.roles[P.need].r].n + " 游泳…") : P.win ? "成功逃離！" : "探險結束";
      h += '<div class="head">' + head + "</div>";
      // 狀態列：水位、寶物
      var wl = "";
      for (var i = 1; i <= 10; i++) wl += '<i class="' + (i <= P.water ? "on" : "") + (i === 10 ? " skull" : "") + '">' + (i === 10 ? GI("e-skull", "e") : "") + "</i>";
      h += '<div class="fi-status"><div class="fi-water"><span>水位 ' + P.water + '</span><div class="fi-wbar">' + wl + "</div><small>每次淹 " + (P.draw >= 99 ? "—" : P.draw) + " 塊</small></div>";
      h += '<div class="fi-tr">' + ["earth", "wind", "fire", "ocean"].map(function (t) { return '<span class="' + (P.captured[t] ? "got" : "") + '">' + GI(FI_IC[t], "e") + "<small>" + P.trName[t] + "</small></span>"; }).join("") + "</div></div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      // 可以點的地
      var hot = {}, can = "";
      if (mine && fi.mode === "move") (P.moves || []).forEach(function (j) { hot[j] = 1; });
      if (mine && fi.mode === "shore") (P.shores || []).forEach(function (j) { hot[j] = 1; });
      if (mine && fi.mode === "nav" && fi.role != null) ((P.navMoves || {})[fi.role] || []).forEach(function (j) { hot[j] = 1; });
      if (fi.mode === "sand") P.tiles.forEach(function (t, j) { if (t.st === "flood") hot[j] = 1; });
      if (fi.mode === "heli" && fi.sel.length) P.tiles.forEach(function (t, j) { if (t.st !== "sunk" && j !== P.roles[fi.sel[0]].pos) hot[j] = 1; });
      if (P.step === "swim" && needMe) (P.swimOpts || []).forEach(function (j) { hot[j] = 1; });
      // 島
      h += '<div class="fi-island">' + P.tiles.map(function (t, j) {
        var pawns = P.roles.filter(function (X) { return X.pos === j; });
        var cls = "fi-tile st-" + t.st + (t.t ? " tr-" + t.t : "") + (t.k === "landing" ? " landing" : "") + (hot[j] ? " hot" : "") + (fi.sel.indexOf(j) >= 0 && fi.mode === "shore" ? " picked" : "") + (P.flooded.indexOf(j) >= 0 ? " just" : "");
        var inner = t.st === "sunk" ? "" : (t.t ? '<span class="fi-tic">' + GI(FI_IC[t.t], "e") + "</span>" : t.k === "landing" ? '<span class="fi-tic">' + GI("e-heli", "e") + "</span>" : "") + "<b>" + esc(t.n) + "</b>" +
          '<span class="fi-pawns">' + pawns.map(function (X) { return '<i style="--pc:' + P.roleInfo[X.r].c + '" class="' + (X.i === P.turn ? "cur" : "") + '">' + FI_SHORT[X.r] + "</i>"; }).join("") + "</span>";
        return "<" + (hot[j] ? 'button data-a="x.tile" data-v="' + j + '"' : "div") + ' class="' + cls + '" style="grid-column:' + (t.x + 1) + ";grid-row:" + (t.y + 1) + '">' + inner + "</" + (hot[j] ? "button" : "div") + ">";
      }).join("") + "</div>";
      // 行動按鈕
      if (mine) {
        var Rr = R, tile = P.tiles[Rr.pos], capOk = tile.t && !P.captured[tile.t] && Rr.hand.filter(function (c) { return c.k === tile.t; }).length >= 4;
        h += '<div class="fi-acts">' + btn("mode", GI("e-point", "bi") + "移動", "move", fi.mode === "move" ? "cyan" : "", !(P.moves || []).length) +
          btn("mode", GI("e-sandbag", "bi") + "補強" + (Rr.r === "engineer" ? "（可選 2 塊）" : ""), "shore", fi.mode === "shore" ? "cyan" : "", !(P.shores || []).length) +
          (Rr.r === "navigator" ? btn("mode", "帶隊友走", "nav", fi.mode === "nav" ? "cyan" : "") : "") +
          btn("mode", "交寶物卡", "give", fi.mode === "give" ? "cyan" : "", !Rr.hand.some(function (c) { return P.trName[c.k]; })) +
          (capOk ? btn("capture", GI(FI_IC[tile.t], "bi") + "拿「" + P.trName[tile.t] + "」", null, "primary") : "") +
          btn("end", "結束行動", null, "ghost") + "</div>";
        if (fi.mode === "shore" && Rr.r === "engineer") h += '<div class="row" style="justify-content:center">' + btn("shoreGo", "補強選好的 " + fi.sel.length + " 塊", null, "primary", !fi.sel.length) + "</div>";
        if (fi.mode === "nav") h += '<div class="muted small-t">先選要帶的隊友，再點亮起來的地</div><div class="seg wrap">' + P.roles.filter(function (X) { return X.i !== Rr.i; }).map(function (X) { return '<button data-a="x.navRole" data-v="' + X.i + '" class="' + (fi.role === X.i ? "on" : "") + '">' + P.roleInfo[X.r].n + "</button>"; }).join("") + "</div>";
        if (fi.mode === "give") {
          var mates = P.roles.filter(function (X) { return X.i !== Rr.i && (Rr.r === "messenger" || X.pos === Rr.pos); });
          h += '<div class="muted small-t">' + (mates.length ? "選一張寶物卡，再選要交給誰" : "要和隊友站在同一塊地上才能交牌") + '</div><div class="fi-hand">' + Rr.hand.filter(function (c) { return P.trName[c.k]; }).map(function (c) { return fiCard(P, c, ' data-a="x.giveCard" data-v="' + c.id + '"', fi.card === c.id); }).join("") + "</div>";
          if (fi.card) h += '<div class="seg wrap">' + mates.map(function (X) { return '<button data-a="x.giveTo" data-v="' + X.i + '">交給' + P.roleInfo[X.r].n + "</button>"; }).join("") + "</div>";
        }
        if (fi.mode === "move" && Rr.r === "pilot" && !Rr.flew) h += '<div class="muted small-t" style="text-align:center">飛行員這回合還能飛一次：任何亮起來的地都能去</div>';
      }
      if (fi.mode === "heli") h += '<div class="fi-heli"><div class="muted small-t">選要載的人（同一塊地上的），再點要降落的地</div><div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.heliWho" data-v="' + X.i + '" class="' + (fi.sel.indexOf(X.i) >= 0 ? "on" : "") + '">' + P.roleInfo[X.r].n + "</button>"; }).join("") + '</div><p style="text-align:center">' + btn("cancel", "取消", null, "ghost small") + "</p></div>";
      if (fi.mode === "sand") h += '<p style="text-align:center" class="muted small-t">點一塊淹水的地用沙包補強　' + btn("cancel", "取消", null, "ghost small") + "</p>";
      // 角色和手牌
      var allIn = Object.keys(P.captured).length === 4 && P.roles.every(function (X) { return P.tiles[X.pos].k === "landing"; });
      h += '<div class="fi-roles">' + P.roles.map(function (X) {
        var mineR = X.owner === me(), disc = P.step === "discard" && P.need === X.i && mineR;
        return '<div class="fi-role' + (X.i === P.turn && P.step === "act" ? " turn" : "") + (mineR ? " mine" : "") + '" style="--pc:' + P.roleInfo[X.r].c + '"><div class="fi-rh"><i>' + FI_SHORT[X.r] + "</i><b>" + P.roleInfo[X.r].n + "</b><small>" + esc(X.ownerName) + "・" + esc(P.tiles[X.pos].n) + "</small></div><small class=\"fi-rd\">" + esc(P.roleInfo[X.r].d) + '</small><div class="fi-hand">' +
          X.hand.map(function (c) {
            var sp = (c.k === "heli" || c.k === "sand") && mineR && P.step !== "over";
            var a = disc ? ' data-a="x.discard" data-v="' + c.id + '"' : sp ? ' data-a="x.special" data-v="' + X.i + ":" + c.id + ":" + c.k + '"' : "";
            return fiCard(P, c, a, fi.card === c.id);
          }).join("") + (X.hand.length ? "" : '<small class="muted">沒有牌</small>') + "</div>" +
          (mineR && allIn && X.hand.some(function (c) { return c.k === "heli"; }) ? '<p>' + btn("win", GI("e-heli", "bi") + "全員搭直升機離開！", X.i + ":" + X.hand.filter(function (c) { return c.k === "heli"; })[0].id, "primary") + "</p>" : "") + "</div>";
      }).join("") + "</div>";
      h += '<div class="muted small-t" style="text-align:center">寶物牌堆 ' + P.deckN + " 張・淹水牌堆 " + P.floodN + " 張</div>";
      return '<div class="xg xg-fi">' + h + "</div>";
    },
    click: function (a, v) {
      var P = S().party;
      if (a === "mode") { fi.mode = fi.mode === v ? null : v; fi.sel = []; fi.role = null; fi.card = null; return rr(); }
      if (a === "cancel") { fi.mode = null; fi.sel = []; fi.card = null; return rr(); }
      if (a === "end") return send("end");
      if (a === "capture") return send("capture");
      if (a === "navRole") { fi.role = Number(v); return rr(); }
      if (a === "giveCard") { fi.card = v; return rr(); }
      if (a === "giveTo") { send("give", { role: Number(v), card: fi.card }); fi.card = null; fi.mode = null; return; }
      if (a === "discard") return send("discard", { card: v });
      if (a === "shoreGo") { send("shore", { tiles: fi.sel.join(",") }); fi.sel = []; fi.mode = null; return; }
      if (a === "win") { var w = v.split(":"); return send("heli", { role: Number(w[0]), card: w[1], win: 1 }); }
      if (a === "special") {
        var p = v.split(":");
        fi.mode = p[2]; fi.card = p[1]; fi.role = Number(p[0]); fi.sel = [];
        return rr();
      }
      if (a === "heliWho") { var x = Number(v), i = fi.sel.indexOf(x); if (i >= 0) fi.sel.splice(i, 1); else fi.sel.push(x); return rr(); }
      if (a === "tile") {
        var j = Number(v);
        if (P.step === "swim") return send("swim", { tile: j });
        if (fi.mode === "move") { fi.mode = null; return send("move", { tile: j }); }
        if (fi.mode === "shore") {
          var R = P.roles[P.turn];
          if (R.r !== "engineer") { fi.mode = null; return send("shore", { tiles: String(j) }); }
          var k = fi.sel.indexOf(j);
          if (k >= 0) fi.sel.splice(k, 1); else if (fi.sel.length < 2) fi.sel.push(j);
          return rr();
        }
        if (fi.mode === "nav") { fi.mode = null; return send("nav", { role: fi.role, tile: j }); }
        if (fi.mode === "sand") { fi.mode = null; return send("sand", { role: fi.role, card: fi.card, tile: j }); }
        if (fi.mode === "heli") { var who = fi.sel.join(","); fi.mode = null; fi.sel = []; return send("heli", { role: fi.role, card: fi.card, who: who, tile: j }); }
      }
    },
  };

  // ═════════ 瘟疫危機 ═════════
  var pd = { key: null, sel: null, mover: null, mode: null, ev: null, cure: [], fc: [], zoom: 2.4, rmFor: null, centered: null };
  var PD_HEX = { B: "#5b95ff", Y: "#ffd23f", K: "#a7adc4", R: "#ff4d6d" };
  var PD_DK = { B: "#173a9a", Y: "#a37200", K: "#2b2e40", R: "#9c0d26" };
  var PD_SHORT = { planner: "規", dispatcher: "調", medic: "醫", ops: "營", quarantine: "檢", researcher: "研", scientist: "科" };
  function cn(P, k) { return P.city[k] ? P.city[k][0] : k; }
  function pdHere(P, k) { return P.roles.filter(function (X) { return X.pos === k; }); }
  function pdCubeList(P, k) { var c = P.cubes[k] || {}, out = []; ["B", "Y", "K", "R"].forEach(function (col) { for (var i = 0; i < (c[col] || 0); i++) out.push(col); }); return out; }
  function pdMoves(P, R, T, to) {
    var o = [], C = P.city, st = P.stations;
    if (!to || to === T.pos) return o;
    if (C[T.pos][4].split(" ").indexOf(to) >= 0) o.push({ how: "drive", label: "走過去（相鄰）" });
    var dc = R.hand.filter(function (c) { return c.t === "city" && c.c === to; })[0];
    if (dc) o.push({ how: "direct", card: dc.id, label: "直飛（丟「" + cn(P, to) + "」卡）" });
    var cc = R.hand.filter(function (c) { return c.t === "city" && c.c === T.pos; })[0];
    if (cc) o.push({ how: "charter", card: cc.id, label: "包機（丟「" + cn(P, T.pos) + "」卡）" });
    if (st.indexOf(T.pos) >= 0 && st.indexOf(to) >= 0) o.push({ how: "shuttle", label: "研究站接駁機" });
    if (R.r === "dispatcher" && P.roles.some(function (X) { return X.i !== T.i && X.pos === to; })) o.push({ how: "pawn", label: "調到隊友身邊" });
    if (R.r === "ops" && T.i === R.i && !P.opsUsed && st.indexOf(R.pos) >= 0 && R.hand.some(function (c) { return c.t === "city"; })) o.push({ how: "ops", label: "營運專機（丟任一張城市卡）" });
    return o;
  }
  function pdCard(P, c, attrs, on) {
    if (c.t === "event") return '<span class="pd-card ev' + (on ? " on" : "") + '"' + (attrs || "") + ">" + GI("e-star", "e") + "<b>" + esc(P.events[c.c].n) + "</b></span>";
    var col = P.city[c.c][1];
    return '<span class="pd-card" style="--cc:' + PD_HEX[col] + ";--cd:" + PD_DK[col] + '"' + (attrs || "") + (on ? ' data-on="1"' : "") + "><i></i><b>" + esc(cn(P, c.c)) + "</b></span>";
  }
  function pdVial(col, st) {
    return '<span class="pd-vial st' + (st || 0) + '" style="color:' + PD_HEX[col] + '"><svg viewBox="0 0 24 32"><path d="M8 2 H16 V10 L22 26 Q23 30 19 30 H5 Q1 30 2 26 L8 10 Z" fill="rgba(255,255,255,.1)" stroke="currentColor" stroke-width="1.6"/>' +
      (st ? '<path d="M5.2 19 H18.8 L21 26 Q21.6 28.4 19 28.4 H5 Q2.4 28.4 3 26 Z" fill="currentColor"/>' : "") + '<path d="M7 2 H17" stroke="#e6e8f5" stroke-width="2.4" stroke-linecap="round"/>' +
      (st === 2 ? '<path d="M7 14 L11 18 L18 9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : "") + "</svg></span>";
  }
  function pdMap(P, hot, mover) {
    var C = P.city, keys = Object.keys(C), s = '<svg class="pd-svg" viewBox="0 0 1210 560" style="width:' + Math.round(pd.zoom * 100) + '%">';
    s += '<defs><radialGradient id="pdbg" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#1d2350"/><stop offset="1" stop-color="#0a0b1e"/></radialGradient>';
    ["B", "Y", "K", "R"].forEach(function (c) {
      s += '<radialGradient id="pdc' + c + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="' + PD_HEX[c] + '"/><stop offset="1" stop-color="' + PD_DK[c] + '"/></radialGradient>';
      s += '<radialGradient id="pdr' + c + '"><stop offset="0" stop-color="' + PD_HEX[c] + '" stop-opacity=".13"/><stop offset="1" stop-color="' + PD_HEX[c] + '" stop-opacity="0"/></radialGradient>';
    });
    s += "</defs>";
    s += '<rect width="1210" height="560" rx="18" fill="url(#pdbg)"/><g stroke="#3ef2ff" stroke-opacity=".07" stroke-width="1">';
    for (var gx = 55; gx < 1210; gx += 110) s += '<path d="M' + gx + ' 0 V560"/>';
    for (var gy = 40; gy < 560; gy += 80) s += '<path d="M0 ' + gy + ' H1210"/>';
    s += "</g><g>";
    keys.forEach(function (k) { s += '<circle cx="' + C[k][2] + '" cy="' + C[k][3] + '" r="78" fill="url(#pdr' + C[k][1] + ')"/>'; });
    s += '</g><g stroke="#cfd6ff" stroke-opacity=".28" stroke-width="2" fill="none">';
    keys.forEach(function (a) {
      C[a][4].split(" ").forEach(function (b) {
        if (a > b) return;
        var x1 = C[a][2], y1 = C[a][3], x2 = C[b][2], y2 = C[b][3];
        if (Math.abs(x1 - x2) > 600) {
          var L = x1 < x2 ? [x1, y1, x2, y2] : [x2, y2, x1, y1], mid = (L[1] + L[3]) / 2;
          s += '<path d="M' + L[0] + " " + L[1] + " L0 " + mid + '" stroke-dasharray="6 6"/><path d="M' + L[2] + " " + L[3] + " L1210 " + mid + '" stroke-dasharray="6 6"/>';
        } else s += '<path d="M' + x1 + " " + y1 + " L" + x2 + " " + y2 + '"/>';
      });
    });
    s += "</g>";
    keys.forEach(function (k) {
      var c = C[k], x = c[2], y = c[3], col = c[1], cubes = pdCubeList(P, k), here = pdHere(P, k), st = P.stations.indexOf(k) >= 0;
      var cls = "pd-c" + (hot[k] ? " hot" : "") + (pd.sel === k ? " sel" : "") + (P.lastInfect.indexOf(k) >= 0 ? " hit" : "") + (mover && mover.pos === k ? " me" : "");
      s += '<g class="' + cls + '" data-a="x.city" data-v="' + k + '" transform="translate(' + x + " " + y + ')"><circle r="26" fill="transparent"/>';
      if (hot[k] || pd.sel === k || (mover && mover.pos === k)) s += '<circle class="ring" r="19"/>';
      if (cubes.length) s += '<circle r="' + (16 + cubes.length * 3) + '" fill="' + PD_HEX[cubes[0]] + '" opacity="' + Math.min(0.42, 0.12 + cubes.length * 0.09).toFixed(2) + '" class="halo"/>';
      s += '<circle r="12" fill="url(#pdc' + col + ')" stroke="#0a0b1e" stroke-width="2"/>';
      if (st) s += '<g transform="translate(-23 -24)"><path d="M0 7 L7 1 L14 7 V15 H0 Z" fill="#f4f6ff" stroke="#0a0b1e" stroke-width="1.4"/><path d="M5.5 8 H8.5 M7 6.5 V9.5" stroke="#d61f3c" stroke-width="2"/></g>';
      if (cubes.length) {
        var n = cubes.length, w = Math.min(n, 6);
        cubes.forEach(function (cc, i) { var row = Math.floor(i / 6), col2 = i % 6, cnt = row ? n - 6 : w; s += '<rect x="' + (col2 * 15 - cnt * 7.5 + 1) + '" y="' + (-44 - row * 15) + '" width="13" height="13" rx="3" fill="' + PD_HEX[cc] + '" stroke="#0a0b1e" stroke-width="1.6"/><path d="M' + (col2 * 15 - cnt * 7.5 + 3.5) + " " + (-41 - row * 15) + ' h6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>'; });
      }
      here.forEach(function (X, i) { s += '<g transform="translate(' + (23 + i * 19) + ' 1)"><circle r="9.5" fill="' + P.roleInfo[X.r].c + '" stroke="#0a0b1e" stroke-width="2"/><text y="4.4" font-size="12.5" font-weight="900" text-anchor="middle" fill="#0a0b1e">' + PD_SHORT[X.r] + "</text></g>"; });
      s += '<text y="29" class="pd-lab">' + esc(c[0]) + "</text></g>";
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
        P.step === "discard" ? (needMe ? "手牌超過 7 張：丟掉一張（也可以打出事件卡）" : "等 " + info[P.roles[P.need].r].n + " 丟牌…") :
        P.step === "forecast" ? (needMe ? "預報：照你想要的順序排好感染牌" : "等 " + info[P.roles[P.need].r].n + " 排預報…") : P.win ? "拯救世界！" : "疫情失控";
      h += '<div class="head">' + head + "</div>";
      // 狀態列
      var ob = "";
      for (var i = 0; i <= P.maxOut; i++) ob += '<i class="' + (i === P.outbreaks ? "on" : i < P.outbreaks ? "past" : "") + (i === P.maxOut ? " end" : "") + '">' + i + "</i>";
      h += '<div class="pd-status"><div class="pd-track"><span>爆發</span><div class="pd-ob">' + ob + "</div></div>" +
        '<div class="pd-track"><span>感染率</span><div class="pd-rate">' + P.rates.map(function (r, j) { return '<i class="' + (j === P.rateIdx ? "on" : j < P.rateIdx ? "past" : "") + '">' + r + "</i>"; }).join("") + "</div></div>" +
        '<div class="pd-cures">' + ["B", "Y", "K", "R"].map(function (c) { return '<span title="' + P.col[c] + '">' + pdVial(c, P.cured[c]) + "<small>" + P.supply[c] + "</small></span>"; }).join("") + "</div>" +
        '<div class="pd-decks"><span>' + GI("e-cardback", "e") + "牌堆 " + P.pdeckN + "</span><span>" + GI("e-boom", "e") + "流行病 " + P.epiLeft + "</span>" + (P.quiet ? "<span>" + GI("e-moon", "e") + "寧靜之夜</span>" : "") + "</div></div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      // 地圖上要亮起來的城市
      var hot = {};
      if (mine && !pd.mode) {
        P.city[T.pos][4].split(" ").forEach(function (k) { hot[k] = 1; });
        if (P.stations.indexOf(T.pos) >= 0) P.stations.forEach(function (k) { if (k !== T.pos) hot[k] = 1; });
        R.hand.forEach(function (c) { if (c.t === "city" && c.c !== T.pos) hot[c.c] = 1; });
      }
      h += '<div class="pd-zoom">' + btn("zoom", pd.zoom > 1 ? "看全圖" : "放大地圖", null, "ghost small") + '<small class="muted">點城市看詳情' + (mine ? "、移動" : "") + "</small></div>";
      h += '<div class="pd-mapbox">' + pdMap(P, hot, mine ? T : R) + "</div>";
      if (P.lastInfect.length) h += '<div class="pd-hit">剛剛感染：' + P.lastInfect.map(function (k) { return '<span style="--cc:' + PD_HEX[P.city[k][1]] + '">' + esc(cn(P, k)) + "</span>"; }).join("") + "</div>";
      // 預報
      if (P.step === "forecast" && P.forecast) {
        var rest = P.forecast.filter(function (k) { return pd.fc.indexOf(k) < 0; });
        h += '<div class="pd-panel"><b>依序點選：第一張會最先被翻開</b><div class="pd-fc">' + pd.fc.map(function (k, j) { return '<span class="pd-chip on">' + (j + 1) + ". " + esc(cn(P, k)) + "</span>"; }).join("") + "</div>" +
          '<div class="pd-fc">' + rest.map(function (k) { return '<button class="pd-chip" data-a="x.fc" data-v="' + k + '" style="--cc:' + PD_HEX[P.city[k][1]] + '">' + esc(cn(P, k)) + "</button>"; }).join("") + "</div>" +
          '<div class="row">' + btn("fcReset", "重排", null, "ghost small", !pd.fc.length) + btn("fcGo", "確定順序", null, "primary", rest.length > 0) + "</div></div>";
      }
      // 選到的城市
      if (pd.sel && P.city[pd.sel]) {
        var k = pd.sel, c = P.city[k], cubes = P.cubes[k] || {}, here = pdHere(P, k);
        h += '<div class="pd-panel pd-city" style="--cc:' + PD_HEX[c[1]] + '"><div class="pd-ch"><i></i><b>' + esc(c[0]) + "</b><small>" + P.col[c[1]] + "地區" + (P.stations.indexOf(k) >= 0 ? "・有研究站" : "") + "</small>" + btn("unsel", "關閉", null, "ghost small") + "</div>" +
          '<div class="pd-cl">' + (["B", "Y", "K", "R"].filter(function (x) { return cubes[x]; }).map(function (x) { return '<span style="--cc:' + PD_HEX[x] + '"><i></i>' + P.col[x] + " × " + cubes[x] + "</span>"; }).join("") || "<span>沒有疫情</span>") +
          (here.length ? "<span>在這裡：" + here.map(function (X) { return info[X.r].n; }).join("、") + "</span>" : "") + "</div>";
        if (pd.mode === "airlift" && pd.ev && pd.ev.role != null) h += '<div class="row">' + btn("evGo", "空運" + info[P.roles[pd.ev.role].r].n + "到這裡", null, "primary", P.roles[pd.ev.role].pos === k) + "</div>";
        else if (pd.mode === "grant") h += '<div class="row">' + btn("evGo", "在這裡蓋研究站", null, "primary", P.stations.indexOf(k) >= 0) + "</div>";
        else if (mine && !pd.mode) {
          var mv = pdMoves(P, R, T, k);
          if (mv.length) h += '<div class="pd-mv"><small>' + (T.i !== R.i ? "讓" + info[T.r].n : "") + "前往" + esc(c[0]) + "：</small>" + mv.map(function (o) { return '<button class="btn small' + (o.how === "drive" ? " cyan" : "") + '" data-a="x.go" data-v="' + o.how + ":" + (o.card || "") + '">' + esc(o.label) + "</button>"; }).join("") + "</div>";
          else if (k !== T.pos) h += '<small class="muted">' + (T.i !== R.i ? info[T.r].n : "你") + "現在到不了這裡</small>";
        }
        h += "</div>";
      }
      // 行動
      if (mine) {
        var here2 = pdHere(P, R.pos).filter(function (X) { return X.i !== R.i; }), cubes2 = P.cubes[R.pos] || {};
        var stationHere = P.stations.indexOf(R.pos) >= 0, need = R.r === "scientist" ? 4 : 5;
        var canBuild = !stationHere && (R.r === "ops" || R.hand.some(function (c) { return c.t === "city" && c.c === R.pos; }));
        var cureCol = ["B", "Y", "K", "R"].filter(function (x) { return !P.cured[x] && R.hand.filter(function (c) { return c.t === "city" && P.city[c.c][1] === x; }).length >= need; });
        if (R.r === "dispatcher") h += '<div class="muted small-t">調度員要移動誰？</div><div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.mover" data-v="' + X.i + '" class="' + (T.i === X.i ? "on" : "") + '">' + (X.i === R.i ? "自己" : info[X.r].n) + "</button>"; }).join("") + "</div>";
        h += '<div class="pd-acts">' + ["B", "Y", "K", "R"].filter(function (x) { return cubes2[x]; }).map(function (x) { return '<button class="btn" data-a="x.treat" data-v="' + x + '" style="--cc:' + PD_HEX[x] + '">' + GI("e-flask", "bi") + "治療" + P.col[x] + "</button>"; }).join("") +
          (canBuild ? btn("build", GI("e-station", "bi") + "蓋研究站" + (R.r === "ops" ? "" : "（丟「" + cn(P, R.pos) + "」）"), null) : "") +
          (here2.length ? btn("mode", GI("e-swapcard", "bi") + "分享知識", "share", pd.mode === "share" ? "cyan" : "") : "") +
          (stationHere ? cureCol.map(function (x) { return '<button class="btn primary" data-a="x.cureMode" data-v="' + x + '">' + GI("e-sparkles", "bi") + "研發" + P.col[x] + "解藥</button>"; }).join("") : "") +
          (R.r === "planner" && !R.stored && P.pdisEvents.length ? btn("mode", "拿回事件卡", "plan", pd.mode === "plan" ? "cyan" : "") : "") +
          btn("end", "結束行動", null, "ghost") + "</div>";
        if (pd.mode === "share") {
          var opts = [];
          here2.forEach(function (O) {
            R.hand.forEach(function (c) { if (c.t === "city" && (c.c === R.pos || R.r === "researcher")) opts.push('<button class="btn small" data-a="x.share" data-v="' + O.i + ":" + c.id + ':give">把「' + esc(cn(P, c.c)) + "」交給" + info[O.r].n + "</button>"); });
            O.hand.forEach(function (c) { if (c.t === "city" && (c.c === R.pos || O.r === "researcher")) opts.push('<button class="btn small" data-a="x.share" data-v="' + O.i + ":" + c.id + ':take">向' + info[O.r].n + "拿「" + esc(cn(P, c.c)) + "」</button>"); });
          });
          h += '<div class="pd-panel">' + (opts.length ? opts.join("") : '<small class="muted">要有「' + esc(cn(P, R.pos)) + "」這張卡才能交換（研究員除外）</small>") + "</div>";
        }
        if (pd.mode === "plan") h += '<div class="pd-panel"><small>從棄牌堆拿回一張事件卡</small>' + P.pdisEvents.map(function (c) { return '<button class="btn small" data-a="x.plan" data-v="' + c.id + '">' + esc(P.events[c.c].n) + "</button>"; }).join("") + "</div>";
        if (pd.mode === "cure") h += '<div class="pd-panel"><small>選 ' + need + " 張" + P.col[pd.col] + "城市卡（點下面的手牌增減）</small>" + '<div class="row">' + btn("cureGo", "研發解藥（已選 " + pd.cure.length + "）", null, "primary", pd.cure.length !== need) + btn("cancel", "取消", null, "ghost small") + "</div></div>";
        if (pd.mode === "ops") h += '<div class="pd-panel"><small>選一張城市卡丟掉，飛到「' + esc(cn(P, pd.sel)) + "」</small>" + R.hand.filter(function (c) { return c.t === "city"; }).map(function (c) { return pdCard(P, c, ' data-a="x.opsGo" data-v="' + c.id + '"'); }).join("") + btn("cancel", "取消", null, "ghost small") + "</div>";
      }
      if (pd.rmFor) h += '<div class="pd-panel"><small>研究站最多 6 座，選一座拆掉</small>' + P.stations.map(function (k) { return '<button class="btn small" data-a="x.rm" data-v="' + k + '">拆掉' + esc(cn(P, k)) + "</button>"; }).join("") + btn("cancel", "取消", null, "ghost small") + "</div>";
      // 事件卡進行中
      if (pd.ev) {
        var E = pd.ev, en = P.events[E.k].n;
        h += '<div class="pd-panel pd-evp"><b>' + GI("e-star", "bi") + esc(en) + "</b><small>" + esc(P.events[E.k].d) + "</small>";
        if (E.k === "airlift") h += '<div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.evRole" data-v="' + X.i + '" class="' + (E.role === X.i ? "on" : "") + '">' + info[X.r].n + "</button>"; }).join("") + "</div><small>" + (E.role == null ? "先選要空運的隊友" : "再點地圖上的目的地") + "</small>";
        if (E.k === "grant") h += "<small>點地圖上要蓋研究站的城市</small>";
        if (E.k === "resilient") h += '<div class="pd-fc">' + (P.idis.length ? P.idis.map(function (k) { return '<button class="pd-chip" data-a="x.res" data-v="' + k + '" style="--cc:' + PD_HEX[P.city[k][1]] + '">' + esc(cn(P, k)) + "</button>"; }).join("") : "<small>感染棄牌堆是空的</small>") + "</div>";
        h += btn("cancel", "取消", null, "ghost small") + "</div>";
      }
      // 角色和手牌
      h += '<div class="pd-roles">' + P.roles.map(function (X) {
        var mineR = X.owner === me(), cur = X.i === P.turn && P.step === "act", disc = P.step === "discard" && P.need === X.i && mineR;
        var evOk = mineR && P.step !== "forecast" && P.step !== "over";
        return '<div class="pd-role' + (cur ? " turn" : "") + (mineR ? " mine" : "") + '" style="--pc:' + info[X.r].c + '"><div class="fi-rh"><i>' + PD_SHORT[X.r] + "</i><b>" + info[X.r].n + "</b><small>" + esc(X.ownerName) + "・" + esc(cn(P, X.pos)) + "・" + X.hand.length + "/7</small></div><small class=\"fi-rd\">" + esc(info[X.r].d) + '</small><div class="pd-hand">' +
          X.hand.map(function (c) {
            var a = "";
            if (disc) a = ' data-a="x.disc" data-v="' + c.id + '"';
            else if (c.t === "event" && evOk) a = ' data-a="x.ev" data-v="' + X.i + ":" + c.id + ":" + c.c + '"';
            else if (pd.mode === "cure" && cur && mineR && c.t === "city" && P.city[c.c][1] === pd.col) a = ' data-a="x.cureCard" data-v="' + c.id + '"';
            else if (c.t === "city") a = ' data-a="x.city" data-v="' + c.c + '"';
            return pdCard(P, c, a, pd.cure.indexOf(c.id) >= 0);
          }).join("") + (X.stored ? pdCard(P, X.stored, evOk ? ' data-a="x.ev" data-v="' + X.i + ":" + X.stored.id + ":" + X.stored.c + '"' : "") : "") + (X.hand.length || X.stored ? "" : '<small class="muted">沒有牌</small>') + "</div></div>";
      }).join("") + "</div>";
      // 地圖初次出現或換人時，把畫面捲到目前角色附近
      var ck = P.turn + "|" + P.step;
      if (pd.centered !== ck) { pd.centered = ck; setTimeout(function () { pdCenter(P.city[(mine ? T : R).pos]); }, 60); }
      return '<div class="xg xg-pd">' + h + "</div>";
    },
    click: function (a, v, b) {
      var P = S().party, R = P.roles[P.turn], p;
      if (a === "zoom") { pd.zoom = pd.zoom > 1 ? 1 : 2.4; rr(); var Rp = P.city[R.pos]; return setTimeout(function () { pdCenter(Rp); }, 30); }
      if (a === "city") {
        if (pd.mode === "airlift" && pd.ev && pd.ev.role == null) return U.toast("先選要空運的隊友");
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

  // ═════════ 演化論 ═════════
  var ev = { key: null, card: null, hunter: null, rep: null, hunt: null, pay: [], info: null };
  function evName(P, id) { return esc(P.names[id] || "?"); }
  function evHas(s, t) { return s.traits.some(function (x) { return x.t === t; }); }
  // 特性小標籤：平常點一下看說明；要換掉特性時點一下就是選它
  function evChip(P, t, cls, attrs) {
    var T = P.traits[t.t];
    if (!T) return '<span class="ev-chip q">?</span>';
    return '<span class="ev-chip k-' + T.k + (cls ? " " + cls : "") + '"' + (attrs === undefined ? ' data-a="x.info" data-v="' + t.t + '"' : attrs) + ">" + esc(T.n) + "</span>";
  }
  function evSp(P, s, opts) {
    var h = '<div class="ev-sp' + (opts.cls || "") + '">', at = function (t) { return opts.rep ? ' data-a="x.rep" data-v="' + t.id + '"' : opts.mute ? "" : undefined; };
    h += '<div class="ev-trs">' + s.traits.map(function (t) { return evChip(P, t, "", at(t)); }).join("") +
      s.hidden.map(function (t) { return evChip(P, t, "hid", at(t)); }).join("") + (s.traits.length + s.hidden.length ? "" : '<span class="ev-chip none">沒有特性</span>') + "</div>";
    var dots = "";
    for (var i = 0; i < s.pop; i++) dots += '<i class="' + (i < s.food ? "on" : "") + '"></i>';
    for (var j = 0; j < s.fat; j++) dots += '<i class="fat"></i>';
    h += '<div class="ev-stat"><span class="bs"><small>體型</small><b>' + s.bs + '</b></span><div class="ev-dots">' + dots + '</div><span class="pop"><small>族群</small><b>' + s.pop + "</b></span></div>";
    if (opts.tag) h += '<div class="ev-tag">' + opts.tag + "</div>";
    if (opts.btns) h += '<div class="ev-btns">' + opts.btns + "</div>";
    return h + "</div>";
  }
  function evReport(P) {
    if (!P.report || P.step !== "food") return "";
    return '<div class="ev-rep"><b>上回合的結果</b>' + P.report.map(function (r) {
      var L = ["吃到 " + r.ate + " 份"];
      if (r.hunt) L.push("獵捕 " + r.hunt + " 次");
      if (r.hurt) L.push("被獵捕 " + r.hurt + " 次");
      if (r.starve) L.push('<em>餓死 ' + r.starve + " 個族群</em>");
      if (r.dead) L.push('<em>' + r.dead + " 個物種滅絕</em>");
      return "<p><span>" + evName(P, r.pid) + "</span>" + L.join("・") + "</p>";
    }).join("") + "</div>";
  }
  // 輪到我時，這個物種能做的事
  function evFeedBtns(P, s) {
    var b = "", carn = evHas(s, "carnivore"), omni = evHas(s, "omnivore"), smart = evHas(s, "intelligence"), hungry = s.food < s.pop, free = false;
    var one = function (a, label, cls) { return '<button class="btn small ' + (cls || "") + '" data-a="x.' + a + '" data-v="' + s.id + '">' + label + "</button>"; };
    if ((!carn || omni) && P.hole > 0) { b += one("eat", "吃植物", "primary"); free = true; }
    if ((carn || omni) && P.scrap > 0) { b += one("scrap", "吃殘骸", "primary"); free = true; }
    if (omni && P.hole <= 0 && P.scrap <= 0 && hungry && !free && !s.dug) { b += one("dig", "自己找 1 份", "primary"); free = true; }
    if (P.targets && P.targets[s.id] && P.targets[s.id].length) b += one("hunter", "獵捕", "primary");
    if (!s.done && (!carn || omni) && smart && P.hand.length) b += one("smart", "丟 1 張牌拿 2 個");
    if (!free) b += one("stop", "這回合不吃了", "ghost");
    return b;
  }
  // 別人的物種、選牌面板可能在畫面外：捲過去
  function evShow(q) { var el = document.querySelector(q); if (el && el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  V.evolution = {
    reset: function () { ev = { key: null, card: null, hunter: null, rep: null, hunt: null, pay: [], info: null }; },
    view: function (P) {
      var h = "", M = me(), mp = P.players[M], playing = P.step === "play" && !!mp && (P.turns ? P.turn === M : !mp.done), myTurn = P.turn === M;
      var key = P.step + "|" + P.turn + "|" + P.round + "|" + (P.last ? P.last.seq : 0);
      if (key !== ev.key) { ev.key = key; ev.hunter = null; ev.rep = null; ev.hunt = null; ev.pay = []; if (!playing) ev.card = null; }
      if (!playing && P.step === "play") { ev.card = null; ev.rep = null; }
      var waits = P.order.filter(function (o) { return !P.players[o].done; });
      var head = P.step === "food" ? (P.myFood ? "等其他人選食物卡…" : "選一張手牌當食物卡") :
        P.step === "play" ? (playing ? "輪到你出牌：先選一張手牌" : P.turns ? "輪到 " + evName(P, P.turn) + " 出牌" : "等 " + waits.map(function (o) { return evName(P, o); }).join("、") + " 出牌…") :
        P.step === "feed" ? (myTurn ? (ev.hunter ? "輪到你獵捕：點亮起來的物種" : "輪到你餵一個物種") : "輪到 " + evName(P, P.turn) + " 進食") : "演化結束";
      h += '<div class="head">' + head + "</div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      h += evReport(P);
      // 水源區
      var plants = "";
      for (var i = 0; i < Math.min(P.hole, 24); i++) plants += GI("e-sprout", "e");
      h += '<div class="ev-hole"><div class="ev-ht"><b>水源區</b><span>' + (P.hole ? P.hole + " 個植物" : "沒有植物") + (P.scrap ? "・" + P.scrap + " 塊殘骸" : "") + "</span><small>" + (P.lastRound ? "最後一回合" : "大約還有 " + P.left + " 回合") + '</small></div>' + (plants ? '<div class="ev-plants">' + plants + "</div>" : "") +
        (P.step === "feed" && P.need ? '<div class="ev-nd' + (P.need > P.hole ? " short" : "") + '">吃植物的物種還要 ' + P.need + " 份" + (P.need > P.hole ? "，不夠分！" : "，夠吃") + "</div>" : "") +
        (P.foodCards && P.foodCards.length ? '<div class="ev-fc">' + P.foodCards.map(function (f) { return "<span>" + evName(P, f.pid) + '<b class="' + (f.f < 0 ? "neg" : "") + '">' + (f.f > 0 ? "+" : "") + f.f + "</b></span>"; }).join("") + "</div>" : "") + "</div>";
      // 獵捕中：可以抓的亮起來，抓不到的寫出原因
      var tg = {}, why = {};
      if (ev.hunter && P.targets && P.targets[ev.hunter]) { P.targets[ev.hunter].forEach(function (x) { tg[x.t] = x; }); why = (P.why || {})[ev.hunter] || {}; }
      function tgTag(x) { return x.pay ? '<span class="ev-need">' + GI("e-bulb", "e") + "智力：丟 " + x.pay + " 張</span>" : ""; }
      function spCard(o, s, opts) {
        var t = tg[s.id], pick = ev.hunt && ev.hunt.t === s.id;
        if (t) { opts.cls = (opts.cls || "") + " target" + (pick ? " sel" : ""); opts.mute = true; opts.tag = o === M ? "自己的" + (t.pay ? "・丟 " + t.pay + " 張" : "物種") : tgTag(t) || "抓得到"; return '<div class="ev-tgt" role="button" data-a="x.hunt" data-v="' + o + "|" + s.id + '">' + evSp(P, s, opts) + "</div>"; }
        if (ev.hunter && why[s.id]) { opts.cls = (opts.cls || "") + " dim"; opts.tag = esc(why[s.id]); }
        return evSp(P, s, opts);
      }
      var others = P.order.filter(function (o) { return o !== M; });
      var oh = '<div class="ev-others">' + others.map(function (o) {
        var X = P.players[o], st = P.step === "food" ? (X.chose ? "選好了" : "選食物卡中") : P.step === "play" && !P.turns ? (X.done ? "出好了" : "出牌中") : "";
        return '<div class="ev-pl' + (P.turn === o ? " turn" : "") + '"><div class="ev-ph"><b>' + evName(P, o) + (P.first === o ? '<i class="ev-1st">先吃</i>' : "") + "</b><small>" + [X.hand != null ? "手牌 " + X.hand : "", st, X.score != null ? X.score + " 分" : ""].filter(Boolean).join("・") + '</small></div><div class="ev-row">' +
          X.sp.map(function (s) { return spCard(o, s, { cls: s.eat ? " eat" : "" }); }).join("") + "</div></div>";
      }).join("") + "</div>";
      // 我的物種
      if (mp) {
        var card = ev.card && P.hand.filter(function (c) { return c.id === ev.card; })[0], eatN = mp.sp.reduce(function (n, s) { return n + s.pop; }, 0);
        h += '<div class="ev-pl mine' + (playing || myTurn ? " turn" : "") + '"><div class="ev-ph"><b>我的物種' + (P.first === M ? '<i class="ev-1st">先吃</i>' : "") + "</b><small>" + (P.step === "food" || P.step === "play" ? "要吃 " + eatN + " 份・" : "") + "目前 " + (mp.score || 0) + " 分</small></div>";
        if (card && playing) h += '<div class="row">' + btn("newsp", "← 新物種放左邊", "left", "small") + btn("newsp", "新物種放右邊 →", "right", "small") + "</div>";
        h += '<div class="ev-row">' + mp.sp.map(function (s) {
          var b = "", tag = "";
          if (card && playing) {
            var full = s.traits.length + s.hidden.length >= P.maxTraits, dup = s.traits.concat(s.hidden).some(function (t) { return t.t === card.t; });
            b += '<button class="btn small cyan" data-a="x.trait" data-v="' + s.id + '"' + (dup ? " disabled" : "") + ">" + (dup ? "已經有了" : full ? "換掉一個特性" : "加上特性") + "</button>" +
              '<button class="btn small" data-a="x.bs" data-v="' + s.id + '"' + (s.bs >= 6 ? " disabled" : "") + ">體型 +1</button>" +
              '<button class="btn small" data-a="x.pop" data-v="' + s.id + '"' + (s.pop >= 6 ? " disabled" : "") + ">族群 +1</button>";
          }
          if (P.step === "feed" && myTurn && s.eat) b += !ev.hunter ? evFeedBtns(P, s) : ev.hunter === s.id ? btn("hunter", "取消獵捕", s.id, "small ghost") : "";
          if (P.risk && P.risk[s.id]) tag = GI("e-warn", "e") + P.risk[s.id].map(function (o) { return evName(P, o); }).join("、") + "抓得到";
          return spCard(M, s, { cls: (s.eat && P.step === "feed" && myTurn ? " eat" : "") + (ev.rep === s.id || ev.hunter === s.id ? " sel" : ""), btns: b, rep: ev.rep === s.id, tag: tag });
        }).join("") + "</div>";
        if (ev.rep) h += '<p class="muted small-t" style="text-align:center">點這個物種上要換掉的特性　' + btn("cancel", "取消", null, "ghost small") + "</p>";
        h += "</div>";
        if (P.step === "feed" || P.step === "over") { h += oh; oh = ""; }
        if (ev.hunt) {
          var nn = ev.hunt.pay;
          h += '<div class="ev-pay">' + GI("e-bulb", "bi") + "<b>用智力繞過" + ev.hunt.need.map(function (t) { return "「" + esc(P.traits[t].n) + "」"; }).join("") + "</b><small>選 " + nn + " 張手牌丟掉（已選 " + ev.pay.length + "）</small>" +
            '<div class="row">' + btn("payGo", "丟牌並獵捕", null, "primary", ev.pay.length !== nn) + btn("payCancel", "取消", null, "ghost small") + "</div></div>";
        }
        // 手牌
        var canPick = P.step === "food" || playing || !!ev.hunt;
        if (P.step === "food") h += '<p class="muted small-t ev-tip">' + (P.myFood ? "你蓋的是「" + esc(P.traits[P.myFood.t].n) + "」（" + (P.myFood.f > 0 ? "+" : "") + P.myFood.f + "）。其他人選好之前，點別張可以換。" : "右上角的數字會變成水源區的植物。大家選的加起來，就是這回合的食物。") + "</p>";
        if (P.step !== "over") h += '<div class="ev-hand">' + P.hand.map(function (c) {
          var T = P.traits[c.t];
          return '<div class="ev-card k-' + T.k + (ev.card === c.id || ev.pay.indexOf(c.id) >= 0 ? " on" : "") + '"' + (canPick ? ' data-a="x.card" data-v="' + c.id + '"' : "") + '><b class="ev-f' + (c.f < 0 ? " neg" : "") + '">' + (c.f > 0 ? "+" : "") + c.f + "</b><em>" + esc(P.kinds[T.k]) + "</em><h4>" + esc(T.n) + "</h4><small>" + esc(T.d) + "</small></div>";
        }).join("") + (P.hand.length ? "" : '<small class="muted">沒有手牌</small>') + "</div>";
        if (card && playing) h += '<p class="muted small-t ev-tip">' + esc(P.traits[card.t].n) + "：" + esc(P.traits[card.t].c) + "</p>";
        if (P.step === "play" && playing) h += '<div class="stick-bar">' + (P.turns ? "" : btn("reset", "全部重來", null, "ghost", !P.moved)) + btn("done", "出完了", null, "primary") + "</div>";
        if (P.step === "play" && !P.turns && mp.done) h += '<div class="row" style="justify-content:center">' + btn("undone", "再想一下", null, "ghost") + "</div>";
        if (P.step === "feed" && (mp.auto || mp.sp.some(function (s) { return s.food < s.pop; }))) h += '<div class="stick-bar">' + btn("auto", mp.auto ? "自動餵食中，點一下改回自己餵" : "這回合剩下的自動餵", null, mp.auto ? "cyan" : "ghost") + "</div>";
      }
      h += oh;
      h += '<details class="ev-help"' + (ev.help ? " open" : "") + '><summary data-a="x.help">特性一覽</summary>' + Object.keys(P.kinds).map(function (k) {
        return '<h5 class="k-' + k + '">' + esc(P.kinds[k]) + "</h5>" + Object.keys(P.traits).filter(function (t) { return P.traits[t].k === k; }).map(function (t) { return "<p><b>" + esc(P.traits[t].n) + "</b>" + esc(P.traits[t].d) + "<small>" + esc(P.traits[t].c) + "</small></p>"; }).join("");
      }).join("") + "</details>";
      if (ev.info && P.traits[ev.info]) { var I = P.traits[ev.info]; h += '<div class="ev-info k-' + I.k + '" data-a="x.infoX"><b>' + esc(I.n) + "<i>" + esc(P.kinds[I.k]) + "</i></b><p>" + esc(I.d) + "</p><small>" + esc(I.c) + "</small></div>"; }
      return '<div class="xg xg-ev">' + h + "</div>";
    },
    click: function (a, v) {
      var P = S().party;
      if (a === "info") { ev.info = ev.info === v ? null : v; return rr(); }
      if (a === "infoX") { ev.info = null; return rr(); }
      if (a === "help") { ev.help = !ev.help; return rr(); }
      if (a === "card") {
        ev.info = null;
        if (P.step === "food") return send("food", { card: v });
        if (ev.hunt) { var pi = ev.pay.indexOf(v); if (pi >= 0) ev.pay.splice(pi, 1); else if (ev.pay.length < ev.hunt.pay) ev.pay.push(v); return rr(); }
        ev.card = ev.card === v ? null : v; ev.rep = null; return rr();
      }
      if (a === "cancel") { ev.rep = null; return rr(); }
      if (a === "newsp") { send("newsp", { card: ev.card, side: v }); ev.card = null; return; }
      if (a === "bs" || a === "pop") { send(a, { card: ev.card, sp: v }); ev.card = null; return; }
      if (a === "trait") {
        var s = P.players[me()].sp.filter(function (x) { return x.id === v; })[0];
        if (s && s.traits.length + s.hidden.length >= P.maxTraits) { ev.rep = v; return rr(); }
        send("trait", { card: ev.card, sp: v }); ev.card = null; return;
      }
      if (a === "rep") { send("trait", { card: ev.card, sp: ev.rep, replace: v }); ev.card = null; ev.rep = null; return; }
      if (a === "done" || a === "undone" || a === "reset" || a === "auto") { ev.card = null; ev.rep = null; ev.info = null; return send(a); }
      if (a === "eat") return send("eat", { sp: v });
      if (a === "scrap" || a === "dig" || a === "smart") { var d = { sp: v }; d[a] = 1; return send("eat", d); }
      if (a === "stop") return send("stop", { sp: v });
      if (a === "hunter") { ev.hunter = ev.hunter === v ? null : v; ev.hunt = null; ev.pay = []; rr(); if (ev.hunter) evShow(".ev-others .ev-tgt, .ev-tgt"); return; }
      if (a === "hunt") {
        var q = v.split("|"), x = (P.targets[ev.hunter] || []).filter(function (y) { return y.o === q[0] && y.t === q[1]; })[0];
        if (x && x.pay) { ev.hunt = x; ev.pay = []; rr(); evShow(".ev-pay"); return; }
        send("eat", { sp: ev.hunter, owner: q[0], target: q[1] }); ev.hunter = null; return;
      }
      if (a === "payCancel") { ev.hunt = null; ev.pay = []; return rr(); }
      if (a === "payGo") { send("eat", { sp: ev.hunter, owner: ev.hunt.o, target: ev.hunt.t, cards: ev.pay.join(",") }); ev.hunter = null; ev.hunt = null; ev.pay = []; return; }
    },
  };

  // ═════════ 風聲 ═════════
  var fs = { key: null, card: null, need: null, tailor: [], who: null, intro: null };
  var FS_FC = { R: "#ff4d6d", B: "#4f8bff", K: "#2b2e40", G: "#b06bff" };
  var FS_MIC = { mi: "e-lock", zhi: "e-point", wen: "e-letter" };
  // 技能類型：要自己按、把牌當別的牌用、傳情報時用、時機到了會問你、自動發動
  var FS_SKT = { pianist: "btn", tailor: "btn", priest: "btn", blackcat: "as", captain: "as", gardener: "as", decoder: "as", chief: "as", postman: "send", driver: "send", doctor: "auto", dancer: "auto", nightingale: "auto", shopkeeper: "auto", reporter: "auto", butler: "auto", student: "auto", actress: "auto" };
  var FS_SKN = { btn: "按技能按鈕使用", as: "把手牌當別的牌用", send: "傳情報時使用", auto: "自動發動" };
  var FS_WHEN = { turn: "你的回合", mine: "情報在你面前", flow: "情報在別人面前", pass: "情報傳遞中" };
  var FS_ONCE = { pianist: 1, blackcat: 1, captain: 1, gardener: 1, tailor: 1, priest: 1, chief: 1 };
  var FS_IDS = ["R", "B", "G"], FS_IDN = { R: "紅方", B: "藍方", G: "神秘人" };
  function fsN(P, p) { return esc(P.names[p] || "?"); }
  function fsAs(P, card, f) {
    if (card.f === f) return true;
    var M = P.me, ch = M.char, t = M.turnNo, u = M.used || {};
    if (f === "grab" && ch === "blackcat" && card.c === "K" && u.blackcat !== t) return true;
    if (f === "back" && ch === "captain" && u.captain !== t) return true;
    if (f === "skip" && ch === "gardener" && card.c !== "K" && u.gardener !== t) return true;
    if (ch === "decoder" && ((f === "deny" && card.f === "peek") || (f === "peek" && card.f === "deny"))) return true;
    if (f === "lock" && ch === "chief" && u.chief !== t) return true;
    return false;
  }
  // 試探牌上的指示：紅、藍、神秘人各要摸還是棄
  function fsIdsIn(P) { return FS_IDS.filter(function (id, i) { return !P || !P.split || P.split[i] > 0; }); }
  function fsPe(pe, P) { return '<small class="fs-pe">' + fsIdsIn(P).map(function (id) { var i = FS_IDS.indexOf(id); var d = pe.charAt(i) === "d"; return '<i class="' + (d ? "d" : "x") + '">' + FS_IDN[id] + (d ? "摸" : "棄") + "</i>"; }).join("") + "</small>"; }
  function fsCard(P, c, attrs, on, big) {
    return '<div class="fs-card c' + c.c + (on ? " on" : "") + (big ? " big" : "") + '"' + (attrs || "") + '><span class="fs-m">' + GI(FS_MIC[c.m], "e") + P.methodName[c.m] + "</span><b>" + esc(P.funcs[c.f].n) + "</b>" +
      (c.pe ? fsPe(c.pe, P) : "") + '<i class="fs-col">' + P.colName[c.c] + "</i></div>";
  }
  function fsChip(P, c) { return '<span class="fs-chip c' + c.c + '">' + esc(P.funcs[c.f].n) + "</span>"; }
  function fsIntel(P, arr) { return '<div class="fs-intel">' + arr.map(function (c) { return '<i class="c' + c.c + '" title="' + P.colName[c.c] + '"></i>'; }).join("") + "</div>"; }
  // 我的技能現在的狀態
  function fsSkillState(P) {
    var Me = P.me, ch = Me.char, u = Me.used || {};
    return FS_ONCE[ch] ? (u[ch] === Me.turnNo ? "這回合已經用過" : "這回合還能用") : "";
  }
  // 膽量：一格一格的燈
  function fsNerve(n, max) { var t = ""; for (var i = 0; i < (max || 4); i++) t += '<i class="' + (i < n ? "on" : "") + '"></i>'; return '<span class="fs-nv" role="img" aria-label="膽量 ' + n + '">' + t + "</span>"; }
  // 兩個技能的說明（挑角色、角色卡、角色一覽共用）
  function fsSkills(c, k) {
    return '<div class="fs-sk"><span>「' + esc(c.s) + "」</span><em>" + FS_SKN[FS_SKT[k]] + "</em></div><p>" + esc(c.d) + "</p>" +
      (c.u ? '<div class="fs-sk u"><span>絕招「' + esc(c.u.n) + "」</span><em>膽量 " + c.u.c + "・" + FS_WHEN[c.u.w] + "</em></div><p>" + esc(c.u.d) + "</p>" : "");
  }
  function fsUltAsk(step, who) { return { card: "點一張手牌來交換", cardK: "點一張黑色手牌", target: "點上面一位亮起來的玩家", fac: "你猜 " + (who || "他") + " 是哪個身分？", intel: "選一張情報" }[step] || ""; }
  // 試探的結果代表他可能是哪些陣營
  function fsGuess(pe, res, P) { return fsIdsIn(P).filter(function (id) { return (pe.charAt(FS_IDS.indexOf(id)) === "d") === (res === "draw"); }).map(function (id) { return FS_IDN[id]; }).join("或"); }
  function fsFeed(P) {
    var list = (P.feed || []).slice().reverse().slice(0, 6);
    if (!list.length) return "";
    var IC = { func: "e-bolt", accept: "e-check", death: "e-skull", probe: "e-question", skill: "e-star", ult: "e-sparkles", turn: "e-point" };
    return '<div class="fs-feed"><div class="fs-fh">最近發生的事</div>' + list.map(function (e, i) {
      var ic = e.kind === "send" ? FS_MIC[e.m] || "e-letter" : IC[e.kind] || "e-point";
      return '<div class="fs-fe k-' + (e.kind || "x") + (i === 0 ? " new" : "") + '">' + GI(ic, "e") + "<span>" + esc(e.text) + "</span>" + (e.card ? fsChip(P, e.card) : "") + "</div>";
    }).join("") + "</div>";
  }
  function fsIntro(P) {
    var Me = P.me, ch = Me.char && P.chars[Me.char], col = FS_FC[Me.id], mates = P.split ? P.split[FS_IDS.indexOf(Me.id)] : 2;
    var goal = Me.id === "G" ? "完成你的祕密任務「" + esc(Me.missionInfo.n) + "」：" + esc(Me.missionInfo.d) + "要是紅方或藍方先收齊 3 張，你就輸了。" :
      (mates > 1 ? "你或你的隊友（這局" + P.idName[Me.id] + "共 " + mates + " 人，隊友是誰要自己推理）" : "你（這局" + P.idName[Me.id] + "只有你一個人）") + "面前收到 3 張" + P.colName[Me.id] + "情報，就獲勝。";
    return '<div class="fs-intro"><div class="fs-ic" style="--fc:' + col + '"><small>這局你要做什麼</small><h3>你是' + P.idName[Me.id] + "</h3><p class=\"goal\">" + goal + "</p><ul>" +
      "<li>收到 3 張<b>假情報</b>（黑色）會死亡。看不到內容的密電，收之前想清楚。</li>" +
      "<li>輪到你：先摸牌，可以出功能牌（試探、鎖定…），最後一定要傳出一張情報。</li>" +
      "<li>情報傳到你面前時，決定收不收；繞一圈都沒人收，會回到傳出的人面前，他一定要收。</li>" +
      (ch ? "<li>你的角色是<b>" + esc(ch.n) + "</b>，技能「" + esc(ch.s) + "」（" + FS_SKN[FS_SKT[Me.char]] + "）：" + esc(ch.d) + "</li>" +
        "<li>絕招<b>「" + esc(ch.u.n) + "」</b>（" + FS_WHEN[ch.u.w] + "，要花 " + ch.u.c + " 點膽量）：" + esc(ch.u.d) + "</li>" +
        "<li><b>膽量</b>：每次輪到你加 1 點，收到假情報也加 1 點，最多存 4 點。絕招一回合最多用一次。</li>" : "") +
      "<li>點任何一個座位，可以看那個人的技能和膽量" + (P.botLv ? "；電腦名字旁邊寫著他的個性（這局的電腦是" + P.botLv + "）" : "") + "。</li></ul>" + btn("introOk", "知道了，開始", null, "primary") + "</div></div>";
  }
  V.fengsheng = {
    reset: function () { fs = { key: null, card: null, need: null, tailor: [], who: null, intro: null }; },
    view: function (P) {
      var h = "", M = me(), Me = P.me, F = P.flow, myTurn = P.turn === M && P.step === "play";
      var key = P.step + "|" + P.turn + "|" + (F ? F.at + F.dir : "") + "|" + (P.pend ? P.pend.f + P.pend.denies : "") + "|" + (P.last ? P.last.seq : 0);
      if (key !== fs.key) { fs.key = key; if (!(fs.need && (fs.need.k === "as" || fs.need.k === "ult") && P.step === fs.need.step)) fs.need = null; fs.tailor = []; if (Me && !Me.hand.some(function (c) { return c.id === fs.card; })) fs.card = null; }
      var UL = (Me && Me.ult) || { ok: false, why: "" };
      if (fs.need && fs.need.k === "ult" && !UL.ok) fs.need = null;
      var pd = P.pend, steps = {
        pick: Me && Me.opts ? "挑一個角色" : "等大家挑角色…",
        play: myTurn ? "你的回合：可以先出功能牌，再傳出一張情報" : "輪到 " + fsN(P, P.turn) + " 出牌",
        pass: F ? (F.at === M ? "情報傳到你面前：要不要接收？" : "情報傳到 " + fsN(P, F.at) + " 面前") : "",
        counter: pd ? fsN(P, pd.by) + " 打出【" + esc(P.funcs[pd.f].n) + "】" + (pd.t ? "，目標是 " + fsN(P, pd.t) : "") : "",
        rumor: P.rumor ? (P.rumor.who === M ? "真偽莫辨：挑一張收到面前" : "等 " + fsN(P, P.rumor.who) + " 挑牌") : "",
        rescue: P.rescue ? (P.rescue.doc === M ? fsN(P, P.rescue.p) + " 快死了！要不要用急救？" : "醫生正在決定要不要急救…") : "",
        look: P.look ? (P.look.by === M ? "盤點：挑一張牌拿走" : fsN(P, P.look.by) + " 正在看 " + fsN(P, P.look.t) + " 的手牌…") : "",
        after: "結算中…", over: "遊戲結束",
      };
      h += '<div class="head">' + (steps[P.step] || "") + "</div>";
      h += U.timerBar();
      // 我的身分、目標、技能
      if (Me) {
        var ch = Me.char && P.chars[Me.char], st = Me.char ? fsSkillState(P) : "";
        h += '<div class="fs-me" style="--fc:' + FS_FC[Me.id] + '"><div class="fs-id"><span>你的身分</span><b>' + P.idName[Me.id] + "</b>" + (Me.id === "G" && Me.missionInfo ? "<small>任務「" + esc(Me.missionInfo.n) + "」：" + esc(Me.missionInfo.d) + "</small>" : "<small>同陣營有人收到 3 張" + P.colName[Me.id] + "情報就獲勝</small>") + "</div>" +
          (ch ? '<div class="fs-ch"><div class="fs-uh"><span>' + esc(ch.n) + "「" + esc(ch.s) + "」</span><em>" + FS_SKN[FS_SKT[Me.char]] + (st ? "・" + st : "") + "</em></div><small>" + esc(ch.d) + "</small></div>" +
            '<div class="fs-ch fs-ult"><div class="fs-uh"><span>絕招「' + esc(ch.u.n) + "」</span><em>要 " + ch.u.c + " 點膽量</em>" + fsNerve(Me.nerve || 0, P.nerveMax) + "</div><small>" + esc(ch.u.d) + "</small>" + (Me.alive && P.step !== "pick" && P.step !== "over" && UL.why ? '<em class="why">' + esc(UL.why) + "</em>" : "") + "</div>" : "") + "</div>";
        if (Me.secret && Me.secret.length) h += '<details class="fs-sec"><summary>你的試探紀錄（' + Me.secret.length + "）</summary>" + Me.secret.map(function (x) { return x.know ? "<p>偷看 " + fsN(P, x.t) + "：他是<b>" + P.idName[x.know] + "</b></p>" : x.pe ? "<p>試探 " + fsN(P, x.t) + "（" + fsIdsIn(P).map(function (id) { return FS_IDN[id] + (x.pe.charAt(FS_IDS.indexOf(id)) === "d" ? "摸" : "棄"); }).join("、") + "）：他" + (x.res === "draw" ? "摸牌" : "棄牌") + (P.players[x.t] && P.players[x.t].char === "butler" ? "，但他是管家，看不出身分</p>" : "，所以他是<b>" + fsGuess(x.pe, x.res, P) + "</b></p>") : ""; }).join("") + '<p class="muted">試探管家時，他一律摸牌，所以看不出身分。</p></details>';
      }
      if (P.step === "pick" && Me && Me.opts) {
        h += '<div class="fs-picks">' + Me.opts.map(function (k) { var c = P.chars[k]; return '<button class="fs-pick" data-a="x.pick" data-v="' + k + '"><b>' + esc(c.n) + "</b>" + fsSkills(c, k) + "</button>"; }).join("") + '</div><p class="muted small-t" style="text-align:center">膽量：每次輪到你加 1 點，收到假情報也加 1 點，最多 4 點；用絕招要花膽量。</p>';
      }
      // 玩家座位（點座位看角色技能）
      var tgtMode = fs.need && (fs.need.k === "probe" || fs.need.k === "lock" || fs.need.k === "zhi" || fs.need.k === "priest" || (fs.need.k === "ult" && fs.need.p[fs.need.i] === "target"));
      h += '<div class="fs-seats">' + P.order.map(function (p) {
        var X = P.players[p], idc = X.id ? FS_FC[X.id] : null, can = tgtMode && X.alive && (fs.need.k === "ult" ? (UL.targets || []).indexOf(p) >= 0 : p !== M && !(fs.need.k === "priest" && X.hand <= Me.hand.length) && !((fs.need.k === "zhi" || fs.need.k === "lock") && P.ban === p));
        var tags = (X.tp ? '<em class="tp">' + esc(X.tp.n) + "</em>" : "") + (P.turn === p && P.step !== "pick" ? '<em class="t">回合</em>' : "") + (F && F.at === p ? '<em class="at">' + GI("e-letter", "e") + "情報</em>" : "") + (F && F.from === p ? "<em>傳出</em>" : "") + (P.lockT === p ? '<em class="lk">' + GI("e-lock", "e") + "鎖定</em>" : "") + (P.ban === p ? '<em class="tg">這回合不能收</em>' : "") + (pd && pd.t === p ? '<em class="tg">目標</em>' : "");
        var c = X.char && P.chars[X.char];
        var inner = '<div class="fs-sh"><b>' + fsN(P, p) + (p === M ? "（你）" : "") + "</b>" + tags + "</div>" + '<div class="fs-sc">' + (c ? esc(c.n) + "「" + esc(c.s) + "・" + esc(c.u.n) + "」" : "挑角色中") + '</div><div class="fs-sc fs-sn">手牌 ' + X.hand + "・膽量 " + fsNerve(X.nerve || 0, P.nerveMax) + (X.id && p !== M ? '<span class="fs-fid" style="color:' + idc + '">' + P.idName[X.id] + "</span>" : "") + "</div>" + fsIntel(P, X.intel) + (X.alive ? "" : '<div class="fs-dead">' + GI("e-skull", "e") + "出局</div>");
        var a = can ? 'data-a="x.tgt" data-v="' + p + '"' : 'data-a="x.who" data-v="' + p + '"';
        return "<button " + a + ' class="fs-seat' + (X.alive ? "" : " dead") + (can ? " can" : "") + (fs.who === p && !can ? " sel" : "") + (F && F.at === p ? " at" : "") + (P.turn === p ? " turn" : "") + '">' + inner + "</button>";
      }).join("") + "</div>";
      if (tgtMode && fs.need.k !== "ult") h += '<p class="muted small-t" style="text-align:center">點上面一位玩家當目標　' + btn("cancel", "取消", null, "ghost small") + "</p>";
      // 點座位：角色卡
      if (fs.who && P.players[fs.who] && !tgtMode) {
        var W = P.players[fs.who], wc = W.char && P.chars[W.char];
        h += '<div class="fs-who"><div class="fs-wh"><b>' + fsN(P, fs.who) + (wc ? " 的角色：" + esc(wc.n) : "") + "</b>" + btn("whoClose", "關閉", null, "ghost small") + "</div>" +
          (wc ? fsSkills(wc, W.char) : "<p>還在挑角色</p>") +
          '<p class="muted">收到的情報：' + (W.intel.length ? ["R", "B", "K"].map(function (c) { var n = W.intel.filter(function (x) { return x.c === c; }).length; return n ? P.colName[c] + " " + n + " 張" : ""; }).filter(Boolean).join("、") : "還沒有") + "・手牌 " + W.hand + " 張・膽量 " + (W.nerve || 0) + " 點</p>" + (W.tp ? "<p>電腦的個性「" + esc(W.tp.n) + "」：" + esc(W.tp.d) + "</p>" : "") + "</div>";
      }
      var ultPanel = "";
      // 使用絕招：一步一步選
      if (fs.need && fs.need.k === "ult" && Me && Me.char) {
        var Nd = fs.need, stp = Nd.p[Nd.i], uc = P.chars[Me.char].u, body = "";
        if (stp === "fac") body = fsIdsIn(P).map(function (id) { return btn("ultFac", P.idName[id], id); }).join("");
        if (stp === "intel") body = (UL.intel || []).map(function (x) { return btn("ultIntel", fsN(P, x.p) + " 的" + P.colName[x.c] + (x.c === "K" ? "" : "情報") + "（" + esc(P.funcs[x.f].n) + "）", x.id, "small"); }).join("");
        if (!stp) body = btn("ultSend", "確定使用", null, "primary");
        ultPanel = '<div class="fs-upick"><b>絕招「' + esc(uc.n) + "」</b><small>" + (stp ? fsUltAsk(stp, Nd.got.target ? fsN(P, Nd.got.target) : "") : "要花 " + uc.c + " 點膽量，確定要用嗎？") + '</small><div class="row">' + body + btn("cancel", "取消", null, "ghost small") + "</div></div>";
      }
      if (ultPanel && fs.need.p[fs.need.i] === "target") { h += ultPanel; ultPanel = ""; }
      if (P.ultShow && !(fs.need && fs.need.k === "ult")) {
        var Us = P.ultShow, uC = P.chars[Us.ch];
        h += '<div class="fs-ushow">' + GI("e-sparkles", "bi") + "<div><b>" + fsN(P, Us.by) + " 使用絕招「" + esc(uC.u.n) + "」</b><small>" + esc(Us.text) + "</small></div></div>";
      }
      if (P.look && P.look.hand) h += '<div class="fs-rumor">' + P.look.hand.map(function (c) { return fsCard(P, c, ' data-a="x.lookTake" data-v="' + c.id + '"'); }).join("") + "</div>";
      // 傳遞中的情報
      if (F) {
        var forcedTxt = F.forced ? (F.at === F.from ? "回到傳出的人，一定要收" : "一定要收") : "";
        h += '<div class="fs-flow"><div class="fs-env">' + (F.card ? fsCard(P, F.card, "", false, true) : '<div class="fs-back">' + GI(FS_MIC[F.m], "e") + "<b>" + P.methodName[F.m] + "</b><small>看不到內容</small></div>") + '</div><div class="fs-ft"><b>' + fsN(P, F.from) + " → " + fsN(P, F.at) + "</b><small>" + P.methodName[F.m] + (F.m !== "zhi" ? (F.dir > 0 ? "・往下家傳" : "・往上家傳") : "") + (F.seal ? "・掛號信" : "") + (F.open && F.m !== "wen" ? "・已經翻開" : "") + (forcedTxt ? "・" + forcedTxt : "") + "</small></div></div>";
      }
      if (pd) h += '<div class="fs-pend">' + fsChip(P, pd.card) + "<div><b>" + fsN(P, pd.by) + " 打出【" + esc(P.funcs[pd.f].n) + "】" + (pd.t ? "→ " + fsN(P, pd.t) : "") + "</b><small>" + esc(P.funcs[pd.f].d) + "</small><small>" + (pd.denies ? "已被識破 " + pd.denies + " 次" + (pd.denies % 2 ? "（目前失效）" : "（目前有效）") : "其他人可以在幾秒內打出【識破】讓它失效") + "</small></div></div>";
      if (P.probeShow) { var ps = P.probeShow; h += '<div class="desc">' + (ps.by === M ? "你的試探：" + fsN(P, ps.t) + (ps.res === "draw" ? " 摸了牌" : " 棄了牌") + (P.players[ps.t] && P.players[ps.t].char === "butler" ? "。他是管家，看不出身分" : "，所以他是 <b>" + fsGuess(ps.pe, ps.res, P) + "</b>") : fsN(P, ps.by) + " 試探 " + fsN(P, ps.t) + "：他" + (ps.res === "draw" ? "摸了 1 張牌" : "棄了 1 張牌")) + "</div>"; }
      if (P.rumor) h += '<div class="fs-rumor">' + P.rumor.cards.map(function (c) { return fsCard(P, c, P.rumor.who === M ? ' data-a="x.rumor" data-v="' + c.id + '"' : ""); }).join("") + "</div>";
      if (P.rescue && P.rescue.doc === M) h += '<div class="row" style="justify-content:center">' + btn("rescue", "急救！燒掉一張假情報", "1", "primary") + btn("rescue", "不救", "0", "ghost") + "</div>";
      h += fsFeed(P);
      // 行動按鈕
      if (Me && P.step === "pick") h += '<div class="fs-hand">' + Me.hand.map(function (c) { return fsCard(P, c, "", false); }).join("") + "</div>";
      if (Me && Me.alive && P.step !== "over" && P.step !== "pick") {
        var acts = "", u = Me.used || {}, t = Me.turnNo, H = Me.hand;
        if (P.step === "pass" && F) {
          if (F.at === M) {
            acts += btn("accept", GI("e-check", "bi") + "接收", null, "primary") + btn("decline", "不收，往下傳", null, "", F.forced);
            if (Me.char === "pianist" && u.pianist !== t && !F.card && F.m === "mi") acts += btn("listen", "琴師「辨音」：先偷看內容", null, "cyan");
            if (Me.char === "captain" && u.captain !== t && F.m !== "zhi" && !F.seal && P.lockT !== M && F.from !== M && H.length) acts += btn("asMode", "船長「逆流」：任一張牌當【退回】", "back", "cyan");
            if (Me.char === "decoder" && !F.card && F.m !== "wen" && H.some(function (c) { return c.f === "deny"; })) acts += btn("asMode", "譯電員「拆封」：【識破】當【破譯】", "peek", "cyan");
          } else {
            if (Me.char === "blackcat" && u.blackcat !== t && P.turn !== M && P.ban !== M && !F.seal && H.some(function (c) { return c.c === "K"; })) acts += btn("asMode", "黑貓「夜襲」：黑牌當【截獲】", "grab", "cyan");
            if (Me.char === "gardener" && u.gardener !== t && F.m !== "zhi" && !F.seal && F.at !== F.from && F.at !== P.lockT && H.some(function (c) { return c.c !== "K"; })) acts += btn("asMode", "花匠「修剪」：紅藍牌當【調虎離山】", "skip", "cyan");
          }
        }
        if (myTurn && Me.char === "tailor" && u.tailor !== t && H.length >= 2) acts += btn("tailorMode", "老裁縫「縫補」：棄 2 張燒假情報", null, fs.need && fs.need.k === "tailor" ? "cyan" : "");
        if (myTurn && Me.char === "priest" && u.priest !== t && P.order.some(function (p) { return p !== M && P.players[p].alive && P.players[p].hand > H.length; })) acts += btn("priestMode", "神父「告解」：從手牌比你多的人拿 1 張", null, fs.need && fs.need.k === "priest" ? "cyan" : "");
        if (myTurn && Me.char === "chief" && u.chief !== t && !P.lockT && H.length) acts += btn("asMode", "特務長「部署」：任一張牌當【鎖定】", "lock", "cyan");
        if (UL.ok && !(fs.need && fs.need.k === "ult")) { var uB = P.chars[Me.char].u; acts += '<button class="btn fs-ub" data-a="x.ultGo">' + GI("e-sparkles", "bi") + "絕招「" + esc(uB.n) + "」<small>" + uB.c + " 點膽量</small></button>"; }
        if (acts) h += '<div class="fs-acts">' + acts + "</div>";
        if (myTurn && (Me.char === "postman" || Me.char === "driver")) h += '<p class="muted small-t" style="text-align:center">' + (Me.char === "postman" ? "郵差「快遞」：點要傳的密電或文本，可以選「改成直達」" : "車夫「繞路」：點要傳的密電或文本，可以選「往上家傳」") + "</p>";
        h += ultPanel;
        if (fs.need && fs.need.k === "as") h += '<p class="muted small-t" style="text-align:center">點一張亮起來的手牌當【' + esc(P.funcs[fs.need.f].n) + "】使用　" + btn("cancel", "取消", null, "ghost small") + "</p>";
        // 選到的手牌可以做什麼
        var card = fs.card && H.filter(function (c) { return c.id === fs.card; })[0], opts = "";
        if (card && !(fs.need && (fs.need.k === "tailor" || fs.need.k === "as" || fs.need.k === "ult"))) {
          var o = function (a, label, cls) { opts += '<button class="btn small ' + (cls || "") + '" data-a="x.' + a + '">' + label + "</button>"; };
          if (myTurn) {
            if (card.m === "zhi") o("sendZhi", "直達傳給…", "primary");
            else { o("sendGo", "用" + P.methodName[card.m] + "往下家傳", "primary"); if (Me.char === "driver") o("sendBack", "往上家傳"); if (Me.char === "postman") o("sendZhi", "改成直達傳給…"); }
            if (fsAs(P, card, "probe")) o("probe", "當【試探】");
            if (fsAs(P, card, "lock") && !P.lockT) o("lock", "當【鎖定】");
            if (fsAs(P, card, "rumor")) o("rumor", "當【真偽莫辨】");
          }
          if ((P.step === "play" || P.step === "pass") && fsAs(P, card, "burn")) o("burn", "當【燒毀】");
          if (P.step === "pass" && F) {
            if (F.at === M) {
              if (fsAs(P, card, "back") && F.m !== "zhi" && !F.seal && P.lockT !== M && F.from !== M) o("back", "當【退回】");
              if (fsAs(P, card, "peek") && !F.card) o("peek", "當【破譯】偷看");
            } else {
              if (P.turn !== M && P.ban !== M && !F.seal && fsAs(P, card, "grab")) o("grab", "當【截獲】搶過來");
              if (fsAs(P, card, "skip") && F.m !== "zhi" && !F.seal && F.at !== F.from && F.at !== P.lockT) o("skip", "當【調虎離山】讓他跳過");
            }
          }
          if (P.step === "counter" && pd && pd.lastBy !== M && fsAs(P, card, "deny")) o("deny", "當【識破】", "primary");
          h += '<div class="fs-opts"><small>' + esc(P.funcs[card.f].n) + "：" + esc(P.funcs[card.f].d) + "</small>" + (opts || '<small class="muted">現在不能用這張</small>') + "</div>";
        }
        // 燒毀／縫補：選一張假情報
        if (fs.need && (fs.need.k === "burn" || (fs.need.k === "tailor" && fs.tailor.length === 2))) {
          var bl = [];
          P.order.forEach(function (p) { if (P.players[p].alive) P.players[p].intel.forEach(function (c) { if (c.c === "K") bl.push('<button class="btn small" data-a="x.burnGo" data-v="' + p + ":" + c.id + '">燒掉 ' + fsN(P, p) + " 的假情報</button>"); }); });
          h += '<div class="fs-opts">' + (bl.length ? bl.join("") : '<small class="muted">沒有人有假情報</small>') + btn("cancel", "取消", null, "ghost small") + "</div>";
        }
        if (fs.need && fs.need.k === "tailor" && fs.tailor.length < 2) h += '<p class="muted small-t" style="text-align:center">選 2 張要棄掉的手牌（' + fs.tailor.length + "/2）　" + btn("cancel", "取消", null, "ghost small") + "</p>";
        // 手牌
        var denyNow = P.step === "counter" && pd && pd.lastBy !== M, asF = fs.need && fs.need.k === "as" ? fs.need.f : null, uS = fs.need && fs.need.k === "ult" ? fs.need.p[fs.need.i] : null, uCard = uS === "card" || uS === "cardK";
        h += '<div class="fs-hand">' + H.map(function (c) {
          var on = fs.card === c.id || fs.tailor.indexOf(c.id) >= 0, ok = asF ? fsAs(P, c, asF) : uS === "cardK" ? c.c === "K" : true;
          return fsCard(P, c, ' data-a="x.card" data-v="' + c.id + '"', on).replace('class="fs-card', 'class="fs-card' + (asF || uCard ? (ok ? " can" : " dim") : ""));
        }).join("") + (H.length ? "" : '<small class="muted">沒有手牌' + (myTurn ? "：時間到就會出局" : "") + "</small>") + "</div>";
        if (denyNow) { var dc = H.filter(function (c) { return fsAs(P, c, "deny"); })[0]; if (dc) h += '<div class="row" style="justify-content:center"><button class="btn primary" data-a="x.denyQuick" data-v="' + dc.id + '">' + GI("e-shield", "bi") + "打出【識破】</button></div>"; }
      }
      h += '<details class="ev-help"><summary>功能牌一覽</summary>' + Object.keys(P.funcs).map(function (k) { return "<p><b>" + esc(P.funcs[k].n) + "</b>（" + P.methodName[P.funcs[k].m] + "）：" + esc(P.funcs[k].d) + "</p>"; }).join("") + "</details>";
      h += '<details class="ev-help"><summary>角色一覽</summary>' + Object.keys(P.chars).map(function (k) { var c = P.chars[k]; return '<div class="fs-cl"><b>' + esc(c.n) + "</b>" + fsSkills(c, k) + "</div>"; }).join("") + "</details>";
      // 開局說明：第一次進到出牌時顯示
      var ik = (S().gid || "") + "|" + P.order.join(",");
      if (Me && Me.char && P.step !== "pick" && P.step !== "over" && fs.intro !== ik) h += fsIntro(P);
      return '<div class="xg xg-fs">' + h + "</div>";
    },
    click: function (a, v) {
      var P = S().party, card = fs.card;
      function done() { fs.card = null; fs.need = null; }
      // 絕招：記下這一步選的東西，選完就送出
      function ultNext(k, val) { var N = fs.need; N.got[k] = val; N.i++; if (N.i < N.p.length) return rr(); var g = N.got; done(); send("ult", g); }
      if (a === "ultGo") { fs.card = null; fs.need = { k: "ult", p: P.chars[P.me.char].u.p.slice(), i: 0, got: {}, step: P.step }; return rr(); }
      if (a === "ultSend") { done(); return send("ult", {}); }
      if (a === "ultFac") return ultNext("fac", v);
      if (a === "ultIntel") return ultNext("intel", v);
      if (a === "lookTake") return send("lookTake", { card: v });
      if (a === "pick") return send("pickChar", { c: v });
      if (a === "introOk") { fs.intro = (S().gid || "") + "|" + P.order.join(","); return rr(); }
      if (a === "who") { fs.who = fs.who === v ? null : v; return rr(); }
      if (a === "whoClose") { fs.who = null; return rr(); }
      if (a === "asMode") { fs.need = fs.need && fs.need.k === "as" && fs.need.f === v ? null : { k: "as", f: v, step: P.step }; fs.card = null; return rr(); }
      if (a === "card") {
        if (fs.need && fs.need.k === "tailor") { var i = fs.tailor.indexOf(v); if (i >= 0) fs.tailor.splice(i, 1); else if (fs.tailor.length < 2) fs.tailor.push(v); return rr(); }
        if (fs.need && fs.need.k === "ult") {
          var us = fs.need.p[fs.need.i], uc2 = P.me.hand.filter(function (c) { return c.id === v; })[0];
          if (us !== "card" && us !== "cardK") return;
          if (!uc2 || (us === "cardK" && uc2.c !== "K")) return U.toast("要選黑色的手牌");
          return ultNext("card", v);
        }
        if (fs.need && fs.need.k === "as") {
          var cc = P.me.hand.filter(function (c) { return c.id === v; })[0], f = fs.need.f;
          if (!cc || !fsAs(P, cc, f)) return U.toast("這張不能當【" + P.funcs[f].n + "】用");
          if (f === "lock") { fs.need = { k: "lock", card: v }; return rr(); }
          send(f, { card: v }); return done();
        }
        fs.card = fs.card === v ? null : v; fs.need = null; return rr();
      }
      if (a === "cancel") { fs.need = null; fs.tailor = []; return rr(); }
      if (a === "accept") return send("accept");
      if (a === "decline") return send("decline");
      if (a === "listen") return send("listen");
      if (a === "rescue") return send("rescue", { yes: v === "1" ? 1 : 0 });
      if (a === "rumor") { if (v) return send("rumorPick", { card: v }); send("rumor", { card: card }); return done(); }
      if (a === "sendGo") { send("send", { card: card }); return done(); }
      if (a === "sendBack") { send("send", { card: card, dir: -1 }); return done(); }
      if (a === "sendZhi") { fs.need = { k: "zhi", card: card }; return rr(); }
      if (a === "probe" || a === "lock") { fs.need = { k: a, card: card }; return rr(); }
      if (a === "priestMode") { fs.need = fs.need && fs.need.k === "priest" ? null : { k: "priest" }; return rr(); }
      if (a === "tailorMode") { fs.need = fs.need && fs.need.k === "tailor" ? null : { k: "tailor" }; fs.tailor = []; fs.card = null; return rr(); }
      if (a === "tgt") {
        var N2 = fs.need;
        if (!N2) return;
        if (N2.k === "ult") return ultNext("target", v);
        if (N2.k === "zhi") send("send", { card: N2.card, target: v, zhi: P.me.char === "postman" && P.me.hand.filter(function (c) { return c.id === N2.card; })[0].m !== "zhi" ? 1 : 0 });
        else if (N2.k === "priest") send("priest", { target: v });
        else send(N2.k, { card: N2.card, target: v });
        return done();
      }
      if (a === "burn") { fs.need = { k: "burn", card: card }; return rr(); }
      if (a === "burnGo") {
        var q = v.split(":");
        if (fs.need.k === "tailor") send("tailor", { cards: fs.tailor.join(","), target: q[0], intel: q[1] });
        else send("burn", { card: fs.need.card, target: q[0], intel: q[1] });
        fs.tailor = []; return done();
      }
      if (a === "grab" || a === "skip" || a === "back" || a === "peek" || a === "deny") { send(a, { card: card }); return done(); }
      if (a === "denyQuick") { send("deny", { card: v }); return done(); }
    },
  };

  // ═════════ 璀璨寶石 ═════════
  var sp = { key: null, take: [], card: null, back: [] };
  var SP_IC = { w: "e-gw", u: "e-gu", g: "e-gg", r: "e-gr", k: "e-gk", y: "e-gy" };
  var SP_HEX = { w: "#eef0fa", u: "#2f6fe6", g: "#1fb36a", r: "#e0203e", k: "#3a3d52", y: "#ffc21a" };
  var SP_LV = { 1: "Ⅰ", 2: "Ⅱ", 3: "Ⅲ" };
  function spCost(cost) { return '<div class="sp-cost">' + ["w", "u", "g", "r", "k"].filter(function (c) { return cost[c]; }).map(function (c) { return '<i class="c' + c + '">' + cost[c] + "</i>"; }).join("") + "</div>"; }
  function spCardH(P, c, attrs, cls) {
    if (!c) return '<div class="sp-card empty"></div>';
    if (c.hidden) return '<div class="sp-card back lv' + c.lv + '"><b>' + SP_LV[c.lv] + "</b></div>";
    return '<div class="sp-card b' + c.c + (cls || "") + '"' + (attrs || "") + '><div class="sp-top"><b>' + (c.pt || "") + "</b>" + GI(SP_IC[c.c], "e") + "</div>" + spCost(c.cost) + "</div>";
  }
  function spNoble(n) { return '<div class="sp-noble"><span>' + GI("e-crown", "e") + "<b>3</b></span>" + spCost(n.need) + "<small>" + esc(n.n) + "</small></div>"; }
  function spFindCard(P, id) {
    var out = null;
    [1, 2, 3].forEach(function (lv) { P.row[lv].forEach(function (c) { if (c && c.id === id) out = c; }); });
    var me = P.players[S().me];
    if (!out && me) me.res.forEach(function (c) { if (c.id === id) out = c; });
    return out;
  }
  V.splendor = {
    reset: function () { sp = { key: null, take: [], card: null, back: [] }; },
    view: function (P) {
      var h = "", M = me(), mine = P.turn === M && P.step !== "over", mp = P.players[M];
      var key = P.step + "|" + P.turn + "|" + (P.last ? P.last.seq : 0);
      if (key !== sp.key) { sp.key = key; sp.take = []; sp.card = null; sp.back = []; }
      var head = P.step === "over" ? "遊戲結束" : P.step === "discard" ? (mine ? "寶石超過 10 個：點你的寶石，選要還回去的" : "等 " + fsN(P, P.turn) + " 還寶石…") :
        mine ? "輪到你：拿寶石、買卡片，或保留一張" : "輪到 " + fsN(P, P.turn);
      h += '<div class="head">' + head + "</div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      // 貴族
      h += '<div class="sp-nobles">' + P.nobles.map(spNoble).join("") + "</div>";
      // 市場
      var act = mine && P.step === "act";
      h += '<div class="sp-market">' + [3, 2, 1].map(function (lv) {
        return '<div class="sp-row"><div class="sp-deck lv' + lv + (act && P.deckN[lv] && mp.res.length < 3 ? " can" : "") + '"' + (act && P.deckN[lv] ? ' data-a="x.deck" data-v="' + lv + '"' : "") + "><b>" + SP_LV[lv] + "</b><small>" + P.deckN[lv] + "</small></div>" +
          P.row[lv].map(function (c) { return spCardH(P, c, c ? ' data-a="x.card" data-v="' + c.id + '"' : "", (c && act && P.canBuy && P.canBuy[c.id] ? " buy" : "") + (c && sp.card === c.id ? " sel" : "")); }).join("") + "</div>";
      }).join("") + "</div>";
      // 選到的卡
      if (sp.card && act && /^deck/.test(sp.card)) {
        var dl = Number(sp.card.slice(4));
        h += '<div class="sp-panel"><div class="sp-pc"><div class="sp-card back lv' + dl + '"><b>' + SP_LV[dl] + "</b></div><div><b>保留第 " + dl + " 級牌堆最上面的一張</b><small>不知道會拿到哪張，只有你看得到" + (P.bank.y ? "；可以拿 1 個黃金" : "") + "</small></div></div>" +
          '<div class="row">' + btn("reserve", "保留", null, "primary", mp.res.length >= 3) + btn("cancel", "取消", null, "ghost small") + "</div></div>";
      } else if (sp.card && act) {
        var c = spFindCard(P, sp.card), isRes = mp.res.some(function (x) { return x.id === sp.card; });
        if (c) {
          h += '<div class="sp-panel"><div class="sp-pc">' + spCardH(P, c, "", "") + "<div><b>" + (c.pt ? c.pt + " 分的" : "") + esc(P.gemName[c.c]) + "卡</b><small>買下後，以後買卡" + esc(P.gemName[c.c]) + "永遠少付 1 個</small></div></div>" +
            '<div class="row">' + btn("buy", "買下", null, "primary", !(P.canBuy && P.canBuy[c.id])) + (isRes ? "" : btn("reserve", "保留" + (P.bank.y ? "（拿 1 個黃金）" : ""), null, "", mp.res.length >= 3)) + btn("cancel", "取消", null, "ghost small") + "</div></div>";
        }
      }
      // 銀行
      var tk = sp.take, two = tk.length === 2 && tk[0] === tk[1];
      h += '<div class="sp-bank">' + ["w", "u", "g", "r", "k", "y"].map(function (c) {
        var n = P.bank[c], picked = tk.filter(function (x) { return x === c; }).length, can = act && c !== "y" && n - picked > 0;
        return '<button class="sp-pile' + (picked ? " on" : "") + '"' + (can ? ' data-a="x.gem" data-v="' + c + '"' : " disabled") + ">" + GI(SP_IC[c], "e") + "<b>" + n + "</b>" + (picked ? "<em>+" + picked + "</em>" : "") + "</button>";
      }).join("") + "</div>";
      if (act) {
        var okTake = (tk.length === 3) || two || (tk.length && tk.length < 3 && ["w", "u", "g", "r", "k"].filter(function (c) { return P.bank[c] > 0 && tk.indexOf(c) < 0; }).length === 0);
        h += '<div class="sp-take"><small>' + (tk.length ? "要拿：" + tk.map(function (c) { return esc(P.gemName[c]); }).join("、") : "點上面的寶石：3 個不同顏色，或 2 個同顏色（那堆要有 4 個以上）") + "</small>" +
          (tk.length ? '<div class="row">' + btn("takeGo", "拿取", null, "primary", !okTake) + btn("takeClear", "重選", null, "ghost small") + "</div>" : "") + "</div>";
      }
      // 玩家
      // 自己排第一個：點自己保留的卡時，上面的「買下」才看得到
      h += '<div class="sp-players">' + P.order.filter(function (p) { return p === M; }).concat(P.order.filter(function (p) { return p !== M; })).map(function (p) {
        var X = P.players[p], isMe = p === M, disc = isMe && mine && P.step === "discard";
        var over = disc ? Object.keys(X.tok).reduce(function (t, k) { return t + X.tok[k]; }, 0) - 10 : 0;
        var tok = ["w", "u", "g", "r", "k", "y"].map(function (c) {
          var left = X.tok[c] - sp.back.filter(function (x) { return x === c; }).length;
          return X.tok[c] || c !== "y" ? '<span class="sp-tk' + (disc && left > 0 ? " can" : "") + '"' + (disc && left > 0 ? ' data-a="x.back" data-v="' + c + '"' : "") + ">" + GI(SP_IC[c], "e") + "<b>" + (disc ? left : X.tok[c]) + "</b></span>" : "";
        }).join("");
        var bon = ["w", "u", "g", "r", "k"].map(function (c) { return '<span class="sp-bn c' + c + '"><b>' + X.bonus[c] + "</b></span>"; }).join("");
        return '<div class="sp-pl' + (P.turn === p ? " turn" : "") + (isMe ? " mine" : "") + '"><div class="sp-ph"><b>' + fsN(P, p) + (isMe ? "（你）" : "") + '</b><span class="sp-pts">' + X.points + "<small> 分</small></span></div>" +
          '<div class="sp-line"><small>卡片</small>' + bon + (X.nobles.length ? '<span class="sp-nb">' + GI("e-crown", "e") + "×" + X.nobles.length + "</span>" : "") + "</div>" +
          '<div class="sp-line"><small>寶石</small>' + tok + "</div>" +
          (X.res.length ? '<div class="sp-res"><small>保留</small>' + X.res.map(function (c) { return spCardH(P, c, isMe && act && !c.hidden ? ' data-a="x.card" data-v="' + c.id + '"' : "", (isMe && act && P.canBuy && P.canBuy[c.id] ? " buy" : "") + (sp.card === c.id ? " sel" : "")); }).join("") + "</div>" : "") +
          (disc ? '<div class="sp-take"><small>要還 ' + over + " 個（已選 " + sp.back.length + "）</small>" + '<div class="row">' + btn("backGo", "還回去", null, "primary", sp.back.length !== over) + btn("backClear", "重選", null, "ghost small") + "</div></div>" : "") + "</div>";
      }).join("") + "</div>";
      h += '<p class="muted small-t" style="text-align:center">先到 ' + P.goal + " 分的那一輪打完，分數最高的人贏</p>";
      return '<div class="xg xg-sp">' + h + "</div>";
    },
    click: function (a, v) {
      var P = S().party;
      if (a === "gem") {
        var tk = sp.take, same = tk.indexOf(v) >= 0;
        if (same) { if (tk.length === 1 && P.bank[v] >= 4) tk.push(v); else tk.splice(tk.indexOf(v), 1); }
        else if (tk.length === 2 && tk[0] === tk[1]) sp.take = [v];
        else if (tk.length < 3) tk.push(v);
        sp.card = null; return rr();
      }
      if (a === "takeClear") { sp.take = []; return rr(); }
      if (a === "takeGo") { send("take", { gems: sp.take.join(",") }); sp.take = []; return; }
      if (a === "card") { sp.card = sp.card === v ? null : v; sp.take = []; return rr(); }
      if (a === "cancel") { sp.card = null; return rr(); }
      if (a === "buy") { send("buy", { card: sp.card }); sp.card = null; return; }
      if (a === "reserve") { send("reserve", { card: sp.card }); sp.card = null; return; }
      if (a === "deck") { sp.card = sp.card === "deck" + v ? null : "deck" + v; sp.take = []; return rr(); }
      if (a === "back") { sp.back.push(v); return rr(); }
      if (a === "backClear") { sp.back = []; return rr(); }
      if (a === "backGo") { send("discard", { gems: sp.back.join(",") }); sp.back = []; return; }
    },
  };

  // ═════════ 花磚物語 ═════════
  var az = { key: null, sel: null };
  function azT(c, cls, attrs) { return '<span class="az-t' + (cls ? " " + cls : "") + '"' + (attrs || "") + ">" + GI(c === "F" ? "e-az1st" : "e-az" + c, "e") + "</span>"; }
  function azBoard(P, X, opts) {
    var h = '<div class="az-board' + (opts.small ? " small" : "") + '"><div class="az-lines">';
    for (var r = 0; r < 5; r++) {
      var L = X.lines[r], cells = "";
      for (var i = r; i >= 0; i--) cells += i < L.length ? azT(L[i], "in") : '<span class="az-t slot"></span>';
      var ok = opts.target && opts.target[r];
      h += "<" + (ok ? 'button data-a="x.line" data-v="' + r + '"' : "div") + ' class="az-line' + (ok ? " ok" : opts.target ? " no" : "") + '">' + cells + "</" + (ok ? "button" : "div") + ">";
    }
    h += '</div><div class="az-wall">';
    for (var r2 = 0; r2 < 5; r2++) for (var c2 = 0; c2 < 5; c2++) {
      var col = (c2 - r2 + 5) % 5, on = X.wall[r2][c2], fresh = X.gain && X.gain.put.some(function (q) { return q.r === r2 && q.c === c2; });
      h += '<span class="az-w' + (on ? " on" : "") + (fresh ? " fresh" : "") + '">' + GI("e-az" + col, "e") + "</span>";
    }
    h += '</div></div><div class="az-floor' + (opts.small ? " small" : "") + '">' + P.floorPen.map(function (pen, i) { var x = X.floor[i]; return '<span class="az-fs">' + (x != null ? azT(x, "in") : '<span class="az-t slot"></span>') + "<small>" + pen + "</small></span>"; }).join("") + "</div>";
    return h;
  }
  V.azul = {
    reset: function () { az = { key: null, sel: null }; },
    view: function (P) {
      var h = "", M = me(), mine = P.turn === M && P.step === "pick", mp = P.players[M];
      var key = P.step + "|" + P.turn + "|" + P.round + "|" + (P.last ? P.last.seq : 0);
      if (key !== az.key) { az.key = key; az.sel = null; }
      var head = P.step === "over" ? "遊戲結束" : mine ? (az.sel ? "選一行放「" + P.colorName[az.sel.color] + "」磚（或放到地板）" : "輪到你：點工坊或中央的一種顏色") : "輪到 " + fsN(P, P.turn) + " 拿磁磚";
      h += '<div class="head">' + head + "</div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      // 工坊和中央
      var sel = az.sel;
      h += '<div class="az-facs">' + P.fac.map(function (f, i) {
        return '<div class="az-fac' + (sel && sel.src === String(i) ? " sel" : "") + (f.length ? "" : " empty") + '">' + f.map(function (c) {
          var on = sel && sel.src === String(i) && sel.color === c;
          return azT(c, on ? "pick" : sel && sel.src === String(i) ? "dim" : "", mine ? ' data-a="x.pick" data-v="' + i + ":" + c + '"' : "");
        }).join("") + "</div>";
      }).join("") + "</div>";
      var cg = {};
      P.center.forEach(function (c) { cg[c] = (cg[c] || 0) + 1; });
      h += '<div class="az-center' + (sel && sel.src === "c" ? " sel" : "") + '"><small>中央</small>' + (P.marker ? azT("F", "") : "") + Object.keys(cg).map(function (c) {
        c = Number(c); var on = sel && sel.src === "c" && sel.color === c;
        return '<span class="az-grp"' + (mine ? ' data-a="x.pick" data-v="c:' + c + '"' : "") + ">" + azT(c, on ? "pick" : "") + "<b>×" + cg[c] + "</b></span>";
      }).join("") + (P.center.length || P.marker ? "" : '<small class="muted">空的</small>') + "</div>";
      // 我的板子
      if (mp) {
        var target = null;
        if (mine && sel) {
          target = {};
          for (var r = 0; r < 5; r++) { var L = mp.lines[r], wc = (sel.color + r) % 5; target[r] = L.length < r + 1 && (!L.length || L[0] === sel.color) && !mp.wall[r][wc]; }
        }
        h += '<div class="az-me' + (mine ? " turn" : "") + '"><div class="az-mh"><b>我的牆</b><span class="az-score">' + mp.score + "<small> 分</small></span></div>" + azBoard(P, mp, { target: target }) +
          (mine && sel ? '<div class="row" style="justify-content:center">' + btn("line", "全部放到地板（扣分）", "-1", "ghost small") + btn("cancel", "重選", null, "ghost small") + "</div>" : "") + "</div>";
      }
      // 其他人
      h += '<div class="az-others">' + P.order.filter(function (p) { return p !== M; }).map(function (p) {
        var X = P.players[p];
        return '<div class="az-op' + (P.turn === p ? " turn" : "") + '"><div class="az-mh"><b>' + fsN(P, p) + '</b><span class="az-score">' + X.score + "<small> 分</small></span></div>" + azBoard(P, X, { small: true }) + "</div>";
      }).join("") + "</div>";
      h += '<details class="ev-help"><summary>計分方式</summary><p>貼上一塊磚時：旁邊沒有磚得 1 分；有相連的磚，就數橫的連幾塊、直的連幾塊加起來。</p><p>地板上的磚依位置扣 1～3 分，先手標記也算一塊。</p><p>遊戲結束時：每個完整的橫排 +2、直排 +7、同一種顏色貼滿 5 塊 +10。</p></details>';
      return '<div class="xg xg-az">' + h + "</div>";
    },
    click: function (a, v) {
      if (a === "pick") { var q = v.split(":"); az.sel = az.sel && az.sel.src === q[0] && az.sel.color === Number(q[1]) ? null : { src: q[0], color: Number(q[1]) }; return rr(); }
      if (a === "cancel") { az.sel = null; return rr(); }
      if (a === "line") { if (!az.sel) return; send("take", { src: az.sel.src, color: az.sel.color, line: Number(v) }); az.sel = null; return; }
    },
  };
})();
