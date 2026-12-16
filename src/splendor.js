// 娛樂聚寶盆：璀璨寶石（對戰，可以加電腦）
// 規則參考公開的遊戲規則；發展卡的花費照原版的結構排列，貴族的名字是這裡自己取的。
// 拿寶石、買發展卡（卡片給永久的寶石折扣），湊齊條件會有貴族來訪；先到 15 分的那一輪結束時，分數最高的人贏。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  // 遊戲中途離開的人：輪到他時由電腦代打
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  var SP = { turn: 90, discard: 45, goal: 15, maxTokens: 10, maxReserve: 3 };
  var SP_COL = ["w", "u", "g", "r", "k"]; // 鑽石、藍寶石、祖母綠、紅寶石、黑瑪瑙；黃金是 y
  var SP_NAME = { w: "鑽石", u: "藍寶石", g: "祖母綠", r: "紅寶石", k: "黑瑪瑙", y: "黃金" };
  // 發展卡：[等級, 分數, {相對顏色: 數量}]；相對顏色 0 是卡片本身的顏色，1～4 依序往後數
  var SP_PAT = [
    [1, 0, { 1: 1, 2: 1, 3: 1, 4: 1 }], [1, 0, { 1: 1, 2: 2, 3: 1, 4: 1 }], [1, 0, { 1: 2, 2: 2, 4: 1 }], [1, 0, { 3: 1, 4: 3, 0: 1 }],
    [1, 0, { 3: 2, 4: 1 }], [1, 0, { 1: 2, 3: 2 }], [1, 0, { 3: 3 }], [1, 1, { 2: 4 }],
    [2, 1, { 1: 3, 2: 2, 3: 2 }], [2, 1, { 1: 3, 3: 3, 0: 2 }], [2, 2, { 2: 1, 3: 4, 4: 2 }], [2, 2, { 3: 5, 4: 3 }], [2, 2, { 1: 5 }], [2, 3, { 0: 6 }],
    [3, 3, { 1: 3, 2: 3, 3: 5, 4: 3 }], [3, 4, { 4: 7 }], [3, 4, { 3: 3, 4: 6, 0: 3 }], [3, 5, { 4: 7, 0: 3 }],
  ];
  function spCards() {
    var out = [], n = 0;
    SP_COL.forEach(function (c, ci) {
      SP_PAT.forEach(function (p) {
        var cost = {};
        Object.keys(p[2]).forEach(function (o) { cost[SP_COL[(ci + Number(o)) % 5]] = p[2][o]; });
        out.push({ id: "d" + (n++), lv: p[0], pt: p[1], c: c, cost: cost });
      });
    });
    return out;
  }
  // 貴族：湊齊這些顏色的發展卡就來訪，3 分
  var SP_NOBLES = [
    { n: "珍珠夫人", need: { w: 4, u: 4 } }, { n: "藍海總督", need: { u: 4, g: 4 } }, { n: "森林侯爵", need: { g: 4, r: 4 } }, { n: "紅寶石伯爵", need: { r: 4, k: 4 } }, { n: "夜幕大公", need: { k: 4, w: 4 } },
    { n: "王室收藏家", need: { w: 3, u: 3, g: 3 } }, { n: "港口商會長", need: { u: 3, g: 3, r: 3 } }, { n: "翡翠公爵", need: { g: 3, r: 3, k: 3 } }, { n: "沙漠蘇丹", need: { r: 3, k: 3, w: 3 } }, { n: "金冠女王", need: { k: 3, w: 3, u: 3 } },
  ];
  var SP_TOKENS = { 2: 4, 3: 5, 4: 7 };

  Room.modes.splendor = {
    name: "璀璨寶石", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 4) fail("璀璨寶石最多 4 個人");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 4 - humans.length);
      if (humans.length + bots < 2) fail("璀璨寶石至少要 2 個位子，請加電腦玩家");
      ms.order = humans.slice(); ms.names = {}; ms.botNames = {};
      var bn = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = bn[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (p) { ms.names[p] = isBot(p) ? ms.botNames[p] : (room.player(p) || {}).name; });
      var n = ms.order.length, all = spCards();
      ms.deck = { 1: shuffle(all.filter(function (c) { return c.lv === 1; })), 2: shuffle(all.filter(function (c) { return c.lv === 2; })), 3: shuffle(all.filter(function (c) { return c.lv === 3; })) };
      ms.row = { 1: [], 2: [], 3: [] };
      [1, 2, 3].forEach(function (lv) { for (var k = 0; k < 4; k++) ms.row[lv].push(ms.deck[lv].pop()); });
      ms.bank = { y: 5 };
      SP_COL.forEach(function (c) { ms.bank[c] = SP_TOKENS[n]; });
      ms.nobles = shuffle(SP_NOBLES.map(function (x, k) { return { id: "n" + k, n: x.n, need: x.need }; })).slice(0, n + 1);
      ms.P = {};
      ms.order.forEach(function (p) { ms.P[p] = { tok: { w: 0, u: 0, g: 0, r: 0, k: 0, y: 0 }, cards: [], res: [], nobles: [] }; });
      ms.turn = ms.order[0]; ms.k = 0; ms.turnNo = 1; ms.lastRound = false; ms.step = "act";
      bannerOf(room, "璀璨寶石", "拿寶石、買發展卡、等貴族來訪：先到 15 分的那一輪結束，分數最高的人贏！");
      this.say(room, "璀璨寶石開始！從 " + this.nm(ms, ms.turn) + " 開始");
      this.turnTimer(room, SP.turn);
    },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    nm: function (ms, p) { return ms.names[p] || "?"; },
    turnTimer: function (room, sec) {
      var ms = room.ms, auto = isBot(ms.turn) || gone(room, ms.turn);
      room.setTimer(auto ? room.think(ms.step === "discard" ? "small" : "board") : sec * 1000, auto ? "p_bot" : ms.step === "discard" ? "p_discard" : "p_turn");
    },
    bonus: function (P) { var b = { w: 0, u: 0, g: 0, r: 0, k: 0 }; P.cards.forEach(function (c) { b[c.c]++; }); return b; },
    points: function (P) { var s = 0; P.cards.forEach(function (c) { s += c.pt; }); return s + P.nobles.length * 3; },
    tokCount: function (P) { var n = 0; for (var k in P.tok) n += P.tok[k]; return n; },
    // 買這張卡要付什麼（不夠就回傳 null）
    payFor: function (P, card) {
      var b = this.bonus(P), pay = { w: 0, u: 0, g: 0, r: 0, k: 0, y: 0 }, gold = P.tok.y;
      for (var i = 0; i < 5; i++) {
        var c = SP_COL[i], need = Math.max(0, (card.cost[c] || 0) - b[c]), use = Math.min(need, P.tok[c]);
        pay[c] = use; need -= use;
        if (need > gold) return null;
        gold -= need; pay.y += need;
      }
      return pay;
    },
    findCard: function (ms, pid, id) {
      var P = ms.P[pid];
      for (var lv = 1; lv <= 3; lv++) for (var i = 0; i < ms.row[lv].length; i++) if (ms.row[lv][i] && ms.row[lv][i].id === id) return { card: ms.row[lv][i], lv: lv, i: i };
      for (var j = 0; j < P.res.length; j++) if (P.res[j].id === id) return { card: P.res[j], res: j };
      return null;
    },
    refill: function (ms, lv, i) { ms.row[lv][i] = ms.deck[lv].length ? ms.deck[lv].pop() : null; },
    act: function (room, pid, a, d) {
      var ms = room.ms, P = ms.P[pid], self = this;
      if (!P) fail("你不在這局遊戲裡");
      if (ms.step === "over") fail("遊戲結束了");
      if (ms.turn !== pid) fail("還沒輪到你");
      if (a === "discard") {
        if (ms.step !== "discard") fail("現在不用還寶石");
        var back = String(d.gems || "").split(",").filter(Boolean), over = this.tokCount(P) - SP.maxTokens;
        if (back.length !== over) fail("要還 " + over + " 個寶石");
        var cnt = {};
        back.forEach(function (c) { cnt[c] = (cnt[c] || 0) + 1; });
        Object.keys(cnt).forEach(function (c) { if (!(c in P.tok) || P.tok[c] < cnt[c]) fail("沒有那麼多" + (SP_NAME[c] || "寶石")); });
        Object.keys(cnt).forEach(function (c) { P.tok[c] -= cnt[c]; ms.bank[c] += cnt[c]; });
        this.say(room, this.nm(ms, pid) + " 還了 " + back.length + " 個寶石");
        return this.endTurn(room);
      }
      if (ms.step !== "act") fail("現在不能行動");
      if (a === "take") {
        var gems = String(d.gems || "").split(",").filter(Boolean);
        gems.forEach(function (c) { if (SP_COL.indexOf(c) < 0) fail("只能拿五色寶石（黃金要靠保留卡片）"); });
        if (gems.length === 2 && gems[0] === gems[1]) {
          if (ms.bank[gems[0]] < 4) fail("那一堆少於 4 個，不能拿 2 個一樣的");
        } else {
          if (!gems.length || gems.length > 3) fail("拿 3 個不同顏色，或 2 個同顏色");
          if (gems.some(function (c, i) { return gems.indexOf(c) !== i; })) fail("拿 3 個時顏色要都不一樣");
          var avail = SP_COL.filter(function (c) { return ms.bank[c] > 0; }).length;
          if (gems.length < Math.min(3, avail)) fail("還有寶石可以拿，要拿 3 個不同顏色");
          gems.forEach(function (c) { if (ms.bank[c] <= 0) fail(SP_NAME[c] + "沒有了"); });
        }
        gems.forEach(function (c) { ms.bank[c]--; P.tok[c]++; });
        this.say(room, this.nm(ms, pid) + " 拿了 " + gems.map(function (c) { return SP_NAME[c]; }).join("、"));
        return this.afterAction(room);
      }
      if (a === "reserve") {
        if (P.res.length >= SP.maxReserve) fail("最多保留 3 張");
        var card, src = String(d.card || ""), m = /^deck([123])$/.exec(src);
        if (m) {
          if (!ms.deck[m[1]].length) fail("這一疊沒有牌了");
          card = ms.deck[m[1]].pop(); card.blind = true;
        } else {
          var f = this.findCard(ms, pid, src);
          if (!f || f.res != null) fail("選一張桌上的卡片");
          card = f.card; this.refill(ms, f.lv, f.i);
        }
        P.res.push(card);
        var gold = ms.bank.y > 0;
        if (gold) { ms.bank.y--; P.tok.y++; }
        this.say(room, this.nm(ms, pid) + " 保留了一張" + (m ? "第 " + m[1] + " 級的牌堆卡" : "卡片") + (gold ? "，拿到 1 個黃金" : ""));
        return this.afterAction(room);
      }
      if (a === "buy") {
        var f2 = this.findCard(ms, pid, String(d.card || ""));
        if (!f2) fail("選一張卡片");
        var pay = this.payFor(P, f2.card);
        if (!pay) fail("寶石不夠");
        Object.keys(pay).forEach(function (c) { P.tok[c] -= pay[c]; ms.bank[c] += pay[c]; });
        if (f2.res != null) P.res.splice(f2.res, 1); else this.refill(ms, f2.lv, f2.i);
        delete f2.card.blind;
        P.cards.push(f2.card);
        this.say(room, this.nm(ms, pid) + " 買下一張" + SP_NAME[f2.card.c] + "卡" + (f2.card.pt ? "（" + f2.card.pt + " 分）" : ""));
        return this.afterAction(room);
      }
      fail("無效的動作");
    },
    afterAction: function (room) {
      var ms = room.ms, P = ms.P[ms.turn];
      if (this.tokCount(P) > SP.maxTokens) { ms.step = "discard"; return this.turnTimer(room, SP.discard); }
      return this.endTurn(room);
    },
    endTurn: function (room) {
      var ms = room.ms, pid = ms.turn, P = ms.P[pid], self = this;
      // 貴族來訪（一回合最多一位）
      var b = this.bonus(P), nb = ms.nobles.filter(function (x) { return Object.keys(x.need).every(function (c) { return b[c] >= x.need[c]; }); })[0];
      if (nb) { ms.nobles.splice(ms.nobles.indexOf(nb), 1); P.nobles.push(nb); this.say(room, nb.n + " 來拜訪 " + this.nm(ms, pid) + "（+3 分）"); bannerOf(room, nb.n + " 來訪", this.nm(ms, pid) + " +3 分"); }
      if (!ms.lastRound && this.points(P) >= SP.goal) { ms.lastRound = true; this.say(room, this.nm(ms, pid) + " 到 " + this.points(P) + " 分了！這一輪結束遊戲就結束"); bannerOf(room, "最後一輪！", this.nm(ms, pid) + " 已經 " + this.points(P) + " 分"); }
      ms.k = (ms.k + 1) % ms.order.length;
      if (ms.k === 0) { if (ms.lastRound) return this.endGame(room); ms.turnNo++; room.qIdx = ms.turnNo; }
      ms.turn = ms.order[ms.k]; ms.step = "act";
      this.turnTimer(room, SP.turn);
    },
    endGame: function (room) {
      var ms = room.ms, self = this, sc = {};
      ms.order.forEach(function (p) { sc[p] = self.points(ms.P[p]); if (!isBot(p) && room.player(p)) room.scores[p] = sc[p]; });
      var rank = ms.order.slice().sort(function (a, b) { return sc[b] - sc[a] || ms.P[a].cards.length - ms.P[b].cards.length; });
      var top = rank[0], wins = rank.filter(function (p) { return sc[p] === sc[top] && ms.P[p].cards.length === ms.P[top].cards.length; });
      ms.final = { winners: wins.map(function (p) { return self.nm(ms, p); }), unit: "分", rank: rank.map(function (p) { return { name: self.nm(ms, p), score: sc[p], bot: isBot(p) }; }) };
      ms.step = "over";
      room.clearTimer(); room.status = "ended";
      room.winnerId = wins.filter(function (p) { return !isBot(p); })[0] || null;
      this.say(room, "遊戲結束！" + ms.final.winners.join("、") + " 獲勝（" + sc[top] + " 分）");
    },
    // ── 電腦 ──
    // 還差多少寶石才買得起（考慮折扣和黃金）
    lack: function (P, card) {
      var b = this.bonus(P), short = 0, per = {};
      SP_COL.forEach(function (c) { var n = Math.max(0, (card.cost[c] || 0) - b[c] - P.tok[c]); per[c] = n; short += n; });
      return { total: Math.max(0, short - P.tok.y), per: per };
    },
    botTurn: function (room, pid) {
      var ms = room.ms, P = ms.P[pid], self = this;
      if (ms.step === "discard") {
        var over = this.tokCount(P) - SP.maxTokens, back = [], keep = this.wish(ms, P);
        var order = SP_COL.slice().sort(function (a, b) { return (keep[a] || 0) - (keep[b] || 0) || P.tok[b] - P.tok[a]; });
        for (var i = 0; i < order.length && back.length < over; i++) { var c = order[i], m = P.tok[c]; while (m-- > 0 && back.length < over) back.push(c); }
        return this.act(room, pid, "discard", { gems: back.join(",") });
      }
      var b = this.bonus(P), cands = [];
      [1, 2, 3].forEach(function (lv) { ms.row[lv].forEach(function (c) { if (c) cands.push(c); }); });
      P.res.forEach(function (c) { cands.push(c); });
      // 買得起的卡：分數高、幫忙湊貴族的優先
      var buy = null, best = -1e9;
      cands.forEach(function (c) {
        if (!self.payFor(P, c)) return;
        var v = c.pt * 10 + (ms.nobles.some(function (n) { return n.need[c.c] && b[c.c] < n.need[c.c]; }) ? 4 : 0) + 3 - c.lv;
        if (v > best) { best = v; buy = c; }
      });
      if (buy) return this.act(room, pid, "buy", { card: buy.id });
      // 挑一張目標卡，拿它缺的寶石
      var target = this.target(ms, P);
      if (target) {
        var L = this.lack(P, target), want = SP_COL.filter(function (c) { return L.per[c] > 0 && ms.bank[c] > 0; });
        if (want.length === 1 && L.per[want[0]] >= 2 && ms.bank[want[0]] >= 4 && this.tokCount(P) <= 8) return this.act(room, pid, "take", { gems: want[0] + "," + want[0] });
        var more = SP_COL.filter(function (c) { return want.indexOf(c) < 0 && ms.bank[c] > 0; }).sort(function (x, y) { return ms.bank[y] - ms.bank[x]; });
        var pick = want.concat(more).slice(0, 3);
        if (pick.length) return this.act(room, pid, "take", { gems: pick.join(",") });
      }
      var any = SP_COL.filter(function (c) { return ms.bank[c] > 0; }).slice(0, 3);
      if (any.length) return this.act(room, pid, "take", { gems: any.join(",") });
      // 寶石都沒了：保留一張
      if (P.res.length < SP.maxReserve) {
        var r = cands.filter(function (c) { return P.res.indexOf(c) < 0; })[0];
        if (r) return this.act(room, pid, "reserve", { card: r.id });
        for (var lv = 1; lv <= 3; lv++) if (ms.deck[lv].length) return this.act(room, pid, "reserve", { card: "deck" + lv });
      }
      this.say(room, this.nm(ms, pid) + " 沒有事可以做，跳過");
      return this.endTurn(room);
    },
    target: function (ms, P) {
      var self = this, best = null, bv = -1e9;
      [1, 2, 3].forEach(function (lv) { ms.row[lv].forEach(function (c) { if (!c) return; var L = self.lack(P, c); var v = c.pt * 3 - L.total * 2 - c.lv; if (v > bv) { bv = v; best = c; } }); });
      P.res.forEach(function (c) { var L = self.lack(P, c); var v = c.pt * 3 - L.total * 2 + 1; if (v > bv) { bv = v; best = c; } });
      return best;
    },
    wish: function (ms, P) { var t = this.target(ms, P); return t ? this.lack(P, t).per : {}; },
    timer: function (room, kind) {
      var ms = room.ms;
      if (ms.step === "over") return;
      if (kind === "p_bot") return this.botTurn(room, ms.turn);
      if (kind === "p_turn" && ms.step === "act") { this.say(room, this.nm(ms, ms.turn) + " 時間到，電腦幫忙走一步"); return this.botTurn(room, ms.turn); }
      if (kind === "p_discard" && ms.step === "discard") { this.say(room, this.nm(ms, ms.turn) + " 時間到，自動還寶石"); return this.botTurn(room, ms.turn); }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, players = {};
      ms.order.forEach(function (p) {
        var P = ms.P[p];
        players[p] = {
          name: self.nm(ms, p), bot: isBot(p), tok: P.tok, bonus: self.bonus(P), points: self.points(P), cards: P.cards.length, nobles: P.nobles,
          res: P.res.map(function (c) { return p === pid || !c.blind || ms.step === "over" ? c : { id: "x", lv: c.lv, hidden: true }; }),
        };
      });
      var me = ms.P[pid];
      var v = {
        kind: "splendor", step: ms.step, order: ms.order, turn: ms.turn, names: ms.names, row: ms.row, deckN: { 1: ms.deck[1].length, 2: ms.deck[2].length, 3: ms.deck[3].length },
        bank: ms.bank, nobles: ms.nobles, players: players, gemName: SP_NAME, colors: SP_COL, goal: SP.goal, lastRound: ms.lastRound,
        last: ms.last, final: ms.final || null, progress: "第 " + ms.turnNo + " 輪" + (ms.lastRound ? "（最後一輪）" : ""),
      };
      if (me) {
        v.canBuy = {};
        [1, 2, 3].forEach(function (lv) { ms.row[lv].forEach(function (c) { if (c && self.payFor(me, c)) v.canBuy[c.id] = 1; }); });
        me.res.forEach(function (c) { if (self.payFor(me, c)) v.canBuy[c.id] = 1; });
      }
      return v;
    },
  };
  var SP_API = { SP: SP, SP_COL: SP_COL, SP_NOBLES: SP_NOBLES, spCards: spCards };
  if (typeof module !== "undefined") module.exports = SP_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
