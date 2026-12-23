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
        P.step === "discard" ? (needMe ? "手牌超過 5 張：棄置 1 張（或使用特殊卡）" : "等待 " + info[P.roles[P.need].r].n + " 棄牌中…") :
        P.step === "swim" ? (needMe ? "腳下的地已沉沒，請點選一塊地游過去" : "等待 " + info[P.roles[P.need].r].n + " 游泳中…") : P.win ? "成功逃離" : "探險結束";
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
      // 島：地名四、五個字拆成兩行（2+2、3+2），手機上字才不用縮到看不清楚
      var fiName = function (n) { var c = Array.from(n); return c.length < 4 ? esc(n) : esc(c.slice(0, Math.ceil(c.length / 2)).join("")) + "<br>" + esc(c.slice(Math.ceil(c.length / 2)).join("")); };
      h += '<div class="fi-island">' + P.tiles.map(function (t, j) {
        var pawns = P.roles.filter(function (X) { return X.pos === j; });
        var cls = "fi-tile st-" + t.st + (t.t ? " tr-" + t.t : "") + (t.k === "landing" ? " landing" : "") + (hot[j] ? " hot" : "") + (fi.sel.indexOf(j) >= 0 && fi.mode === "shore" ? " picked" : "") + (P.flooded.indexOf(j) >= 0 ? " just" : "");
        var inner = t.st === "sunk" ? "" : (t.t ? '<span class="fi-tic">' + GI(FI_IC[t.t], "e") + "</span>" : t.k === "landing" ? '<span class="fi-tic">' + GI("e-heli", "e") + "</span>" : "") + "<b>" + fiName(t.n) + "</b>" +
          '<span class="fi-pawns">' + pawns.map(function (X) { return '<i style="--pc:' + P.roleInfo[X.r].c + '" class="' + (X.i === P.turn ? "cur" : "") + '">' + FI_SHORT[X.r] + "</i>"; }).join("") + "</span>";
        return "<" + (hot[j] ? 'button data-a="x.tile" data-v="' + j + '"' : "div") + ' class="' + cls + '" style="grid-column:' + (t.x + 1) + ";grid-row:" + (t.y + 1) + '">' + inner + "</" + (hot[j] ? "button" : "div") + ">";
      }).join("") + "</div>";
      // 行動按鈕
      if (mine) {
        var Rr = R, tile = P.tiles[Rr.pos], capOk = tile.t && !P.captured[tile.t] && Rr.hand.filter(function (c) { return c.k === tile.t; }).length >= 4;
        h += '<div class="fi-acts">' + btn("mode", GI("e-point", "bi") + "移動", "move", fi.mode === "move" ? "cyan" : "", !(P.moves || []).length) +
          btn("mode", GI("e-sandbag", "bi") + "補強" + (Rr.r === "engineer" ? "（可選 2 塊）" : ""), "shore", fi.mode === "shore" ? "cyan" : "", !(P.shores || []).length) +
          (Rr.r === "navigator" ? btn("mode", "帶隊友移動", "nav", fi.mode === "nav" ? "cyan" : "") : "") +
          btn("mode", "交寶物卡", "give", fi.mode === "give" ? "cyan" : "", !Rr.hand.some(function (c) { return P.trName[c.k]; })) +
          (capOk ? btn("capture", GI(FI_IC[tile.t], "bi") + "取得「" + P.trName[tile.t] + "」", null, "primary") : "") +
          btn("end", "結束行動", null, "ghost") + "</div>";
        if (fi.mode === "shore" && Rr.r === "engineer") h += '<div class="row" style="justify-content:center">' + btn("shoreGo", "補強選擇的 " + fi.sel.length + " 塊", null, "primary", !fi.sel.length) + "</div>";
        if (fi.mode === "nav") h += '<div class="muted small-t">先選擇要帶的隊友，再點選亮起的地</div><div class="seg wrap">' + P.roles.filter(function (X) { return X.i !== Rr.i; }).map(function (X) { return '<button data-a="x.navRole" data-v="' + X.i + '" class="' + (fi.role === X.i ? "on" : "") + '">' + P.roleInfo[X.r].n + "</button>"; }).join("") + "</div>";
        if (fi.mode === "give") {
          var mates = P.roles.filter(function (X) { return X.i !== Rr.i && (Rr.r === "messenger" || X.pos === Rr.pos); });
          h += '<div class="muted small-t">' + (mates.length ? "選擇 1 張寶物卡，再選擇要交給的隊友" : "須與隊友站在同一塊地上才能交牌") + '</div><div class="fi-hand">' + Rr.hand.filter(function (c) { return P.trName[c.k]; }).map(function (c) { return fiCard(P, c, ' data-a="x.giveCard" data-v="' + c.id + '"', fi.card === c.id); }).join("") + "</div>";
          if (fi.card) h += '<div class="seg wrap">' + mates.map(function (X) { return '<button data-a="x.giveTo" data-v="' + X.i + '">交給' + P.roleInfo[X.r].n + "</button>"; }).join("") + "</div>";
        }
        if (fi.mode === "move" && Rr.r === "pilot" && !Rr.flew) h += '<div class="muted small-t" style="text-align:center">飛行員本回合還能飛行一次：可前往任何亮起的地</div>';
      }
      if (fi.mode === "heli") h += '<div class="fi-heli"><div class="muted small-t">選擇要載送的角色（同一塊地上），再點選要降落的地</div><div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.heliWho" data-v="' + X.i + '" class="' + (fi.sel.indexOf(X.i) >= 0 ? "on" : "") + '">' + P.roleInfo[X.r].n + "</button>"; }).join("") + '</div><p style="text-align:center">' + btn("cancel", "取消", null, "ghost small") + "</p></div>";
      if (fi.mode === "sand") h += '<p style="text-align:center" class="muted small-t">點選一塊淹水的地，使用沙包補強　' + btn("cancel", "取消", null, "ghost small") + "</p>";
      // 角色和手牌
      var allIn = Object.keys(P.captured).length === 4 && P.roles.every(function (X) { return P.tiles[X.pos].k === "landing"; });
      h += '<div class="fi-roles">' + P.roles.map(function (X) {
        var mineR = X.owner === me(), disc = P.step === "discard" && P.need === X.i && mineR;
        return '<div class="fi-role' + (X.i === P.turn && P.step === "act" ? " turn" : "") + (mineR ? " mine" : "") + '" style="--pc:' + P.roleInfo[X.r].c + '"><div class="fi-rh"><i>' + FI_SHORT[X.r] + "</i><b>" + P.roleInfo[X.r].n + "</b><small>" + MK_AV.img(X.owner, "in") + esc(X.ownerName) + "・" + esc(P.tiles[X.pos].n) + "</small></div><small class=\"fi-rd\">" + esc(P.roleInfo[X.r].d) + '</small><div class="fi-hand">' +
          X.hand.map(function (c) {
            var sp = (c.k === "heli" || c.k === "sand") && mineR && P.step !== "over";
            var a = disc ? ' data-a="x.discard" data-v="' + c.id + '"' : sp ? ' data-a="x.special" data-v="' + X.i + ":" + c.id + ":" + c.k + '"' : "";
            return fiCard(P, c, a, fi.card === c.id);
          }).join("") + (X.hand.length ? "" : '<small class="muted">沒有牌</small>') + "</div>" +
          (mineR && allIn && X.hand.some(function (c) { return c.k === "heli"; }) ? '<p>' + btn("win", GI("e-heli", "bi") + "全員搭直升機離開", X.i + ":" + X.hand.filter(function (c) { return c.k === "heli"; })[0].id, "primary") + "</p>" : "") + "</div>";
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
        P.step === "discard" ? (needMe ? "手牌超過 7 張：棄置 1 張（也可以打出事件卡）" : "等待 " + info[P.roles[P.need].r].n + " 棄牌中…") :
        P.step === "forecast" ? (needMe ? "預報：依你想要的順序排列感染牌" : "等待 " + info[P.roles[P.need].r].n + " 排列預報中…") : P.win ? "拯救世界" : "疫情失控";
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
      h += '<div class="pd-zoom">' + btn("zoom", pd.zoom > 1 ? "查看全圖" : "放大地圖", null, "ghost small") + '<small class="muted">點選城市查看詳情' + (mine ? "、移動" : "") + "</small></div>";
      h += '<div class="pd-mapbox">' + pdMap(P, hot, mine ? T : R) + "</div>";
      if (P.lastInfect.length) h += '<div class="pd-hit">最新感染：' + P.lastInfect.map(function (k) { return '<span style="--cc:' + PD_HEX[P.city[k][1]] + '">' + esc(cn(P, k)) + "</span>"; }).join("") + "</div>";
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
        if (R.r === "dispatcher") h += '<div class="muted small-t">調度員要移動誰？</div><div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.mover" data-v="' + X.i + '" class="' + (T.i === X.i ? "on" : "") + '">' + (X.i === R.i ? "自己" : info[X.r].n) + "</button>"; }).join("") + "</div>";
        h += '<div class="pd-acts">' + ["B", "Y", "K", "R"].filter(function (x) { return cubes2[x]; }).map(function (x) { return '<button class="btn" data-a="x.treat" data-v="' + x + '" style="--cc:' + PD_HEX[x] + '">' + GI("e-flask", "bi") + "治療" + P.col[x] + "</button>"; }).join("") +
          (canBuild ? btn("build", GI("e-station", "bi") + "建造研究站" + (R.r === "ops" ? "" : "（棄置「" + cn(P, R.pos) + "」）"), null) : "") +
          (here2.length ? btn("mode", GI("e-swapcard", "bi") + "分享知識", "share", pd.mode === "share" ? "cyan" : "") : "") +
          (stationHere ? cureCol.map(function (x) { return '<button class="btn primary" data-a="x.cureMode" data-v="' + x + '">' + GI("e-sparkles", "bi") + "研發" + P.col[x] + "解藥</button>"; }).join("") : "") +
          (R.r === "planner" && !R.stored && P.pdisEvents.length ? btn("mode", "取回事件卡", "plan", pd.mode === "plan" ? "cyan" : "") : "") +
          btn("end", "結束行動", null, "ghost") + "</div>";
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
        h += '<div class="pd-panel pd-evp"><b>' + GI("e-star", "bi") + esc(en) + "</b><small>" + esc(P.events[E.k].d) + "</small>";
        if (E.k === "airlift") h += '<div class="seg wrap">' + P.roles.map(function (X) { return '<button data-a="x.evRole" data-v="' + X.i + '" class="' + (E.role === X.i ? "on" : "") + '">' + info[X.r].n + "</button>"; }).join("") + "</div><small>" + (E.role == null ? "先選擇要空運的隊友" : "再點選地圖上的目的地") + "</small>";
        if (E.k === "grant") h += "<small>點選地圖上要建造研究站的城市</small>";
        if (E.k === "resilient") h += '<div class="pd-fc">' + (P.idis.length ? P.idis.map(function (k) { return '<button class="pd-chip" data-a="x.res" data-v="' + k + '" style="--cc:' + PD_HEX[P.city[k][1]] + '">' + esc(cn(P, k)) + "</button>"; }).join("") : "<small>感染棄牌堆已空</small>") + "</div>";
        h += btn("cancel", "取消", null, "ghost small") + "</div>";
      }
      // 角色和手牌
      h += '<div class="pd-roles">' + P.roles.map(function (X) {
        var mineR = X.owner === me(), cur = X.i === P.turn && P.step === "act", disc = P.step === "discard" && P.need === X.i && mineR;
        var evOk = mineR && P.step !== "forecast" && P.step !== "over";
        return '<div class="pd-role' + (cur ? " turn" : "") + (mineR ? " mine" : "") + '" style="--pc:' + info[X.r].c + '"><div class="fi-rh"><i>' + PD_SHORT[X.r] + "</i><b>" + info[X.r].n + "</b><small>" + MK_AV.img(X.owner, "in") + esc(X.ownerName) + "・" + esc(cn(P, X.pos)) + "・" + X.hand.length + "/7</small></div><small class=\"fi-rd\">" + esc(info[X.r].d) + '</small><div class="pd-hand">' +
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

  // ═════════ 花磚物語 ═════════
  function fsN(P, p) { return esc(P.names[p] || "?"); }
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
      var head = P.step === "over" ? "遊戲結束" : mine ? (az.sel ? "選擇一行放置「" + P.colorName[az.sel.color] + "」磚（或放到地板）" : "輪到你：點選工坊或中央的一種顏色") : "輪到 " + fsN(P, P.turn) + " 取得磁磚";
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
          (mine && sel ? '<div class="row" style="justify-content:center">' + btn("line", "全部放到地板（扣分）", "-1", "ghost small") + btn("cancel", "重新選擇", null, "ghost small") + "</div>" : "") + "</div>";
      }
      // 其他人
      h += '<div class="az-others">' + P.order.filter(function (p) { return p !== M; }).map(function (p) {
        var X = P.players[p];
        return '<div class="az-op' + (P.turn === p ? " turn" : "") + '"><div class="az-mh"><b>' + fsN(P, p) + '</b><span class="az-score">' + X.score + "<small> 分</small></span></div>" + azBoard(P, X, { small: true }) + "</div>";
      }).join("") + "</div>";
      h += '<details class="ev-help"><summary>計分方式</summary><p>貼上一塊磚時：周圍沒有磚得 1 分；有相連的磚時，橫向與直向相連的磚數相加。</p><p>地板上的磚依位置扣 1～3 分，起始玩家標記也算一塊。</p><p>遊戲結束時：每個完整的橫排 +2、直排 +7、同一種顏色貼滿 5 塊 +10。</p></details>';
      return '<div class="xg xg-az">' + h + "</div>";
    },
    click: function (a, v) {
      if (a === "pick") { var q = v.split(":"); az.sel = az.sel && az.sel.src === q[0] && az.sel.color === Number(q[1]) ? null : { src: q[0], color: Number(q[1]) }; return rr(); }
      if (a === "cancel") { az.sel = null; return rr(); }
      if (a === "line") { if (!az.sel) return; send("take", { src: az.sel.src, color: az.sel.color, line: Number(v) }); az.sel = null; return; }
    },
  };
})();
