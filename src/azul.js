// 娛樂聚寶盆：花磚物語（對戰，可以加電腦）
// 規則參考公開的遊戲規則；說明文字是這裡自己寫的版本。
// 從工坊拿同顏色的磁磚放到準備區，排滿一行就貼到牆上計分；有人貼滿牆上一整橫排，那一輪結束遊戲就結束。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  var AZ = { turn: 60, bot: 1100 };
  var AZ_NAME = ["藍", "黃", "紅", "黑", "冰藍"];
  var AZ_FLOOR = [-1, -1, -2, -2, -2, -3, -3];
  var AZ_FAC = { 2: 5, 3: 7, 4: 9 };
  // 牆上第 r 列、第 c 欄是哪個顏色；顏色 x 在第 r 列的哪一欄
  function wallColor(r, c) { return (c - r + 5) % 5; }
  function wallCol(r, x) { return (x + r) % 5; }

  Room.modes.azul = {
    name: "花磚物語", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 4) fail("花磚物語最多 4 個人");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 4 - humans.length);
      if (humans.length + bots < 2) fail("花磚物語至少要 2 個位子，請加電腦玩家");
      ms.order = humans.slice(); ms.names = {}; ms.botNames = {};
      var bn = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = bn[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (p) { ms.names[p] = isBot(p) ? ms.botNames[p] : (room.player(p) || {}).name; });
      ms.bag = []; for (var c = 0; c < 5; c++) for (var k = 0; k < 20; k++) ms.bag.push(c);
      ms.bag = shuffle(ms.bag); ms.lid = [];
      ms.P = {};
      ms.order.forEach(function (p) { ms.P[p] = { lines: [[], [], [], [], []], wall: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], floor: [], score: 0, gain: null }; });
      ms.first = 0; ms.round = 0;
      bannerOf(room, "花磚物語", "拿同顏色的磁磚排滿一行，貼到牆上計分；有人貼滿一整橫排就最後一輪！");
      this.newRound(room);
    },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    nm: function (ms, p) { return ms.names[p] || "?"; },
    draw: function (ms) {
      if (!ms.bag.length) { ms.bag = shuffle(ms.lid); ms.lid = []; }
      return ms.bag.length ? ms.bag.pop() : null;
    },
    newRound: function (room) {
      var ms = room.ms, n = AZ_FAC[ms.order.length];
      ms.round++; room.qIdx = ms.round;
      ms.fac = [];
      for (var f = 0; f < n; f++) { var t = []; for (var k = 0; k < 4; k++) { var x = this.draw(ms); if (x != null) t.push(x); } ms.fac.push(t.sort()); }
      ms.center = []; ms.marker = true; // 先手標記還在中央
      ms.k = ms.first; ms.turn = ms.order[ms.k]; ms.step = "pick";
      ms.order.forEach(function (p) { ms.P[p].gain = null; });
      this.say(room, "第 " + ms.round + " 輪：從 " + this.nm(ms, ms.turn) + " 開始拿磁磚");
      this.turnTimer(room);
    },
    turnTimer: function (room) {
      var ms = room.ms, auto = isBot(ms.turn) || gone(room, ms.turn);
      room.setTimer(auto ? AZ.bot + Math.floor(Math.random() * 600) : AZ.turn * 1000, auto ? "p_bot" : "p_turn");
    },
    // 這一行能不能放這個顏色
    lineOk: function (P, r, color) {
      var L = P.lines[r];
      if (L.length >= r + 1) return false;
      if (L.length && L[0] !== color) return false;
      if (P.wall[r][wallCol(r, color)]) return false;
      return true;
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, P = ms.P[pid];
      if (!P) fail("你不在這局遊戲裡");
      if (ms.step !== "pick") fail(ms.step === "over" ? "遊戲結束了" : "現在不能拿磁磚");
      if (ms.turn !== pid) fail("還沒輪到你");
      if (a !== "take") fail("無效的動作");
      var color = Number(d.color), line = Number(d.line), src = String(d.src);
      if (!(color >= 0 && color < 5)) fail("選一個顏色");
      if (!(line >= -1 && line < 5)) fail("選一行，或放到地板");
      var tiles, fromCenter = src === "c";
      if (line >= 0 && !this.lineOk(P, line, color)) fail("這一行不能放這個顏色");
      if (fromCenter) {
        if (ms.center.indexOf(color) < 0) fail("中央沒有這個顏色");
        tiles = ms.center.filter(function (x) { return x === color; });
        ms.center = ms.center.filter(function (x) { return x !== color; });
      } else {
        var F = ms.fac[Number(src)];
        if (!F || F.indexOf(color) < 0) fail("這個工坊沒有這個顏色");
        tiles = F.filter(function (x) { return x === color; });
        F.filter(function (x) { return x !== color; }).forEach(function (x) { ms.center.push(x); });
        ms.center.sort();
        ms.fac[Number(src)] = [];
      }
      var first = false;
      if (fromCenter && ms.marker) { ms.marker = false; first = true; P.floor.push("F"); }
      var placed = 0, over = 0;
      tiles.forEach(function (x) {
        if (line >= 0 && P.lines[line].length < line + 1) { P.lines[line].push(x); placed++; }
        else if (P.floor.length < 7) { P.floor.push(x); over++; }
        else { ms.lid.push(x); over++; }
      });
      this.say(room, this.nm(ms, pid) + " 從" + (fromCenter ? "中央" : "工坊") + "拿了 " + tiles.length + " 塊" + AZ_NAME[color] + "磚" + (line >= 0 ? "，放到第 " + (line + 1) + " 行" : "，放到地板") + (over && line >= 0 ? "（" + over + " 塊掉到地板）" : "") + (first ? "，拿到先手標記" : ""));
      return this.next(room);
    },
    empty: function (ms) { return !ms.center.length && ms.fac.every(function (f) { return !f.length; }); },
    next: function (room) {
      var ms = room.ms;
      if (this.empty(ms)) return this.tile(room);
      ms.k = (ms.k + 1) % ms.order.length; ms.turn = ms.order[ms.k];
      this.turnTimer(room);
    },
    // 一個位置貼上去得幾分
    placeScore: function (wall, r, c) {
      var h = 1, v = 1, i;
      for (i = c - 1; i >= 0 && wall[r][i]; i--) h++;
      for (i = c + 1; i < 5 && wall[r][i]; i++) h++;
      for (i = r - 1; i >= 0 && wall[i][c]; i--) v++;
      for (i = r + 1; i < 5 && wall[i][c]; i++) v++;
      if (h === 1 && v === 1) return 1;
      return (h > 1 ? h : 0) + (v > 1 ? v : 0);
    },
    // 貼磚、計分、地板扣分
    tile: function (room) {
      var ms = room.ms, self = this, notes = [];
      ms.step = "tile";
      ms.order.forEach(function (p, idx) {
        var P = ms.P[p], got = 0, put = [];
        for (var r = 0; r < 5; r++) {
          var L = P.lines[r];
          if (L.length === r + 1) {
            var col = wallCol(r, L[0]);
            P.wall[r][col] = 1;
            var s = self.placeScore(P.wall, r, col);
            got += s; put.push({ r: r, c: col, s: s });
            for (var k = 1; k < L.length; k++) ms.lid.push(L[k]);
            P.lines[r] = [];
          }
        }
        var pen = 0;
        P.floor.forEach(function (x, i) { pen += AZ_FLOOR[i] || 0; if (x === "F") ms.first = idx; else ms.lid.push(x); });
        P.floor = [];
        var before = P.score;
        P.score = Math.max(0, P.score + got + pen);
        P.gain = { put: put, plus: got, pen: pen };
        notes.push(self.nm(ms, p) + " " + (P.score - before >= 0 ? "+" : "") + (P.score - before));
      });
      this.say(room, "第 " + ms.round + " 輪結算：" + notes.join("、"));
      var done = ms.order.some(function (p) { return ms.P[p].wall.some(function (row) { return row.every(Boolean); }); });
      if (done) return this.endGame(room);
      this.newRound(room);
    },
    bonus: function (P) {
      var rows = 0, cols = 0, colors = 0, r, c;
      for (r = 0; r < 5; r++) if (P.wall[r].every(Boolean)) rows++;
      for (c = 0; c < 5; c++) { var all = true; for (r = 0; r < 5; r++) if (!P.wall[r][c]) all = false; if (all) cols++; }
      for (var x = 0; x < 5; x++) { var ok = true; for (r = 0; r < 5; r++) if (!P.wall[r][wallCol(r, x)]) ok = false; if (ok) colors++; }
      return { rows: rows, cols: cols, colors: colors, pts: rows * 2 + cols * 7 + colors * 10 };
    },
    endGame: function (room) {
      var ms = room.ms, self = this, sc = {}, rowsOf = {};
      ms.order.forEach(function (p) { var P = ms.P[p], B = self.bonus(P); P.score += B.pts; P.end = B; sc[p] = P.score; rowsOf[p] = B.rows; if (!isBot(p) && room.player(p)) room.scores[p] = sc[p]; });
      var rank = ms.order.slice().sort(function (a, b) { return sc[b] - sc[a] || rowsOf[b] - rowsOf[a]; });
      var top = rank[0], wins = rank.filter(function (p) { return sc[p] === sc[top] && rowsOf[p] === rowsOf[top]; });
      ms.final = { winners: wins.map(function (p) { return self.nm(ms, p); }), unit: "分", rank: rank.map(function (p) { return { name: self.nm(ms, p), score: sc[p], bot: isBot(p) }; }) };
      ms.step = "over";
      room.clearTimer(); room.status = "ended";
      room.winnerId = wins.filter(function (p) { return !isBot(p); })[0] || null;
      this.say(room, "遊戲結束（加上橫排、直排、同色的獎勵分）！" + ms.final.winners.join("、") + " 獲勝");
    },
    // ── 電腦：把每一種拿法都試一次，挑最划算的 ──
    moves: function (ms, pid) {
      var P = ms.P[pid], out = [], self = this;
      var srcs = ms.fac.map(function (f, i) { return { src: String(i), tiles: f }; }).concat([{ src: "c", tiles: ms.center }]);
      srcs.forEach(function (S) {
        var seen = {};
        S.tiles.forEach(function (x) {
          if (seen[x]) return; seen[x] = 1;
          var n = S.tiles.filter(function (y) { return y === x; }).length, firstPen = S.src === "c" && ms.marker ? 1 : 0;
          for (var r = -1; r < 5; r++) {
            if (r >= 0 && !self.lineOk(P, r, x)) continue;
            var space = r >= 0 ? r + 1 - P.lines[r].length : 0, fit = Math.min(n, space), over = n - fit + firstPen;
            var v = fit * 1.2 - over * 1.6;
            if (r >= 0 && P.lines[r].length + fit === r + 1) v += 2 + self.placeScore(P.wall.map(function (row, ri) { return row.map(function (w, ci) { return w || (ri === r && ci === wallCol(r, x)) ? 1 : 0; }); }), r, wallCol(r, x)) * 1.5;
            if (r >= 0 && P.lines[r].length + fit < r + 1) v -= (r + 1 - P.lines[r].length - fit) * 0.35;
            if (r < 0) v -= 3;
            out.push({ src: S.src, color: x, line: r, v: v + Math.random() * 0.3 });
          }
        });
      });
      return out;
    },
    botTurn: function (room, pid) {
      var ms = room.ms, mv = this.moves(ms, pid).sort(function (a, b) { return b.v - a.v; })[0];
      if (!mv) return this.next(room);
      return this.act(room, pid, "take", { src: mv.src, color: mv.color, line: mv.line });
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (ms.step !== "pick") return;
      if (kind === "p_bot") return this.botTurn(room, ms.turn);
      if (kind === "p_turn") { this.say(room, this.nm(ms, ms.turn) + " 時間到，電腦幫忙拿一次"); return this.botTurn(room, ms.turn); }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, players = {};
      ms.order.forEach(function (p) { var P = ms.P[p]; players[p] = { name: self.nm(ms, p), bot: isBot(p), lines: P.lines, wall: P.wall, floor: P.floor, score: P.score, gain: P.gain, end: P.end || null }; });
      return {
        kind: "azul", step: ms.step, order: ms.order, turn: ms.turn, names: ms.names, fac: ms.fac, center: ms.center, marker: ms.marker, round: ms.round,
        players: players, colorName: AZ_NAME, floorPen: AZ_FLOOR, bagN: ms.bag.length, lidN: ms.lid.length,
        last: ms.last, final: ms.final || null, progress: "第 " + ms.round + " 輪",
      };
    },
  };
  var AZ_API = { AZ: AZ, wallColor: wallColor, wallCol: wallCol };
  if (typeof module !== "undefined") module.exports = AZ_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
