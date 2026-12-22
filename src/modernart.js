// 娛樂聚寶盆：現代藝術（拍賣，3～5 個位子，可以加電腦）
// 規則參考公開的遊戲規則；五位畫家、畫作和說明文字都是這裡自己做的版本。
// 輪到的人拿出一幅畫拍賣（公開喊價、輪流出價、暗標、定價、雙拍），買到的畫在回合結束依畫家名次賣給銀行。
// 同一位畫家的第五幅畫被拿出來時，回合立刻結束（那一幅不拍賣）。四個回合後錢最多的人贏。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  // 秒數：輪到拿畫、雙拍問要不要加、公開喊價（一開始／每次有人出價後）、輪流出價每人、暗標、定價開價、定價每人決定、回合結算看多久
  var MA = { play: 60, dbl: 30, open: 15, openBump: 8, once: 25, sealed: 35, fixset: 30, fixbuy: 20, score: 12 };
  // 五位畫家：張數少的排前面，名次同分時排前面的贏
  var ARTISTS = [
    { n: "藍汐", s: "海浪", c: 12 },
    { n: "赤焰", s: "幾何", c: 13 },
    { n: "金砂", s: "拼貼", c: 14 },
    { n: "翠林", s: "新表現", c: 15 },
    { n: "紫霧", s: "塗鴉", c: 16 },
  ];
  var TYPES = { open: "公開喊價", once: "輪流出價", sealed: "暗標", fixed: "定價", double: "雙拍" };
  var MIX = [
    { open: 3, once: 2, sealed: 3, fixed: 2, double: 2 },
    { open: 3, once: 3, sealed: 3, fixed: 2, double: 2 },
    { open: 3, once: 3, sealed: 3, fixed: 3, double: 2 },
    { open: 4, once: 3, sealed: 3, fixed: 3, double: 2 },
    { open: 4, once: 3, sealed: 3, fixed: 3, double: 3 },
  ];
  var DEAL = { 3: [10, 6, 6, 0], 4: [9, 4, 4, 0], 5: [8, 3, 3, 0] };
  var TILE = [30, 20, 10];
  var START = 100;

  function makeDeck() {
    var d = [], id = 0;
    MIX.forEach(function (m, a) {
      var v = 0;
      Object.keys(m).forEach(function (t) { for (var i = 0; i < m[t]; i++) d.push({ id: "c" + id++, a: a, t: t, v: v++ }); });
    });
    return d;
  }

  Room.modes.modernart = {
    name: "現代藝術", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 5) fail("現代藝術最多 5 位玩家");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 5 - humans.length);
      if (humans.length + bots < 3) fail("現代藝術至少需要 3 個位子，請加入電腦玩家");
      ms.order = humans.slice(); ms.names = {}; ms.botNames = {};
      var bn = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = bn[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (p) { ms.names[p] = isBot(p) ? ms.botNames[p] : (room.player(p) || {}).name; });
      ms.deck = shuffle(makeDeck());
      ms.money = {}; ms.hand = {}; ms.bought = {};
      ms.order.forEach(function (p) { ms.money[p] = START; ms.hand[p] = []; ms.bought[p] = []; });
      ms.vals = ARTISTS.map(function () { return [0, 0, 0, 0]; });
      ms.round = 0; ms.k = 0; ms.aseq = 0;
      bannerOf(room, "現代藝術", "拍賣五位畫家的作品，回合結束時越熱門的畫家價值越高；四個回合後金錢最多的玩家獲勝。");
      this.newRound(room);
    },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    nm: function (ms, p) { return ms.names[p] || "?"; },
    an: function (a) { return ARTISTS[a].n; },
    idx: function (ms, p) { return ms.order.indexOf(p); },
    newRound: function (room) {
      var ms = room.ms, n = ms.order.length, give = DEAL[n][ms.round];
      ms.round++; room.qIdx = ms.round;
      ms.order.forEach(function (p) { for (var i = 0; i < give && ms.deck.length; i++) ms.hand[p].push(ms.deck.pop()); ms.bought[p] = []; });
      ms.cnt = [0, 0, 0, 0, 0]; ms.played = [];
      ms.auc = null; ms.dbl = null; ms.result = null;
      this.say(room, "第 " + ms.round + " 回合開始" + (give ? "：每人多取得 " + give + " 幅畫" : "：本回合不發新畫，使用手上剩餘的畫"));
      this.nextTurn(room, ms.k, true);
    },
    // 從第 k 個人（inclusive 就包含他）往下找手上還有畫的人
    nextTurn: function (room, k, inclusive) {
      var ms = room.ms, n = ms.order.length;
      for (var i = inclusive ? 0 : 1; i <= n; i++) {
        var j = (k + i) % n;
        if (ms.hand[ms.order[j]].length) { ms.k = j; ms.turn = ms.order[j]; ms.step = "play"; ms.auc = null; ms.dbl = null; return this.turnTimer(room); }
      }
      return this.endRound(room, ms.order[k % n], []);
    },
    auto: function (room, p) { return isBot(p) || gone(room, p); },
    turnTimer: function (room) {
      var ms = room.ms;
      room.setTimer(this.auto(room, ms.turn) ? room.think("board") : MA.play * 1000, this.auto(room, ms.turn) ? "t_bot" : "t_play");
    },
    allEmpty: function (ms) { return ms.order.every(function (p) { return !ms.hand[p].length; }); },
    take: function (ms, p, id) {
      var H = ms.hand[p], i = H.findIndex(function (c) { return c.id === id; });
      if (i < 0) fail("你的手牌中沒有這幅畫");
      return H.splice(i, 1)[0];
    },
    // 拿出一幅畫：算進這回合的張數，第五幅就結束回合
    putOut: function (room, p, card) {
      var ms = room.ms;
      ms.cnt[card.a]++; ms.played.push({ a: card.a, t: card.t, by: p });
      return ms.cnt[card.a] >= 5;
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, A = ms.auc;
      d = d || {};
      if (ms.step === "over") fail("遊戲已結束");
      if (ms.order.indexOf(pid) < 0) fail("你不在本局中");
      if (a === "play") {
        if (ms.step !== "play") fail("目前無法拍賣");
        if (ms.turn !== pid) fail("尚未輪到你");
        var card = this.take(ms, pid, String(d.id));
        var fifth = this.putOut(room, pid, card);
        this.say(room, this.nm(ms, pid) + " 拍賣" + this.an(card.a) + "的畫（" + TYPES[card.t] + "）");
        if (fifth) return this.endRound(room, pid, [card], "這是" + this.an(card.a) + "本回合的第五幅畫，不進行拍賣，回合結束");
        if (this.allEmpty(ms)) return this.endRound(room, pid, [card], "所有玩家手上的畫都已用完，最後這幅不進行拍賣，回合結束");
        if (card.t === "double") {
          ms.step = "dbl"; ms.dbl = { first: card, from: pid, who: pid, asked: 0 };
          return this.dblTimer(room);
        }
        return this.startAuction(room, pid, [card], card.t);
      }
      if (a === "add" || a === "noadd") {
        if (ms.step !== "dbl") fail("目前不是雙拍階段");
        var D = ms.dbl;
        if (D.who !== pid) fail("尚未輪到你");
        if (a === "noadd") return this.dblNext(room);
        var c2 = ms.hand[pid].find(function (c) { return c.id === String(d.id); });
        if (!c2) fail("你的手牌中沒有這幅畫");
        if (c2.a !== D.first.a) fail("須為同一位畫家的畫");
        if (c2.t === "double") fail("不能再加入一幅雙拍");
        this.take(ms, pid, c2.id);
        var fifth2 = this.putOut(room, pid, c2);
        this.say(room, this.nm(ms, pid) + " 加上一幅" + this.an(c2.a) + "的畫，兩幅一起以「" + TYPES[c2.t] + "」拍賣" + (pid !== D.from ? "，由他擔任拍賣人" : ""));
        if (fifth2) return this.endRound(room, pid, [D.first, c2], "加上的是" + this.an(c2.a) + "本回合的第五幅畫，兩幅都不進行拍賣，回合結束");
        if (this.allEmpty(ms)) return this.endRound(room, pid, [D.first, c2], "所有玩家手上的畫都已用完，這兩幅不進行拍賣，回合結束");
        if (pid !== D.from) ms.k = this.idx(ms, pid); // 換他當拍賣人，之後從他的下一位接著輪
        ms.dbl = null;
        return this.startAuction(room, pid, [D.first, c2], c2.t);
      }
      if (!A) fail("目前沒有進行中的拍賣");
      if (a === "price") {
        if (ms.step !== "fixset" || A.seller !== pid) fail("目前不是你定價的階段");
        var pr = Math.floor(Number(d.amt));
        var lo = ms.money[pid] > 0 ? 1 : 0;
        if (!(pr >= lo)) fail("價格至少 " + lo);
        if (pr > ms.money[pid]) fail("定價不能超過你的金錢（" + ms.money[pid] + " 萬）");
        A.price = pr; ms.step = "auc";
        A.q = this.ring(ms, pid, false); A.qi = 0;
        this.say(room, this.nm(ms, pid) + " 定價 " + pr + " 萬，從下一位開始決定是否購買");
        return this.qTimer(room);
      }
      if (ms.step !== "auc") fail("目前無法出價");
      if (A.type === "open") {
        if (a === "bid") {
          var amt = this.checkBid(ms, pid, d.amt, A.high ? A.high.amt + 1 : 1);
          A.high = { by: pid, amt: amt }; A.bseq++; A.passed = {};
          this.say(room, this.nm(ms, pid) + " 喊 " + amt + " 萬");
          room.setTimer(MA.openBump * 1000, "a_open");
          return this.botsLook(room);
        }
        if (a === "pass") {
          A.passed[pid] = 1;
          var rest = ms.order.filter(function (p) { return !A.passed[p] && !(A.high && A.high.by === p); });
          if (!rest.length) return this.settle(room, A.high ? A.high.by : null, A.high ? A.high.amt : 0);
          return;
        }
        fail("無效的操作");
      }
      if (A.type === "once" || A.type === "fixed") {
        if (A.q[A.qi] !== pid) fail("尚未輪到你");
        if (A.type === "once") {
          if (a === "bid") {
            var amt2 = this.checkBid(ms, pid, d.amt, A.high ? A.high.amt + 1 : 1);
            A.high = { by: pid, amt: amt2 };
            this.say(room, this.nm(ms, pid) + " 出 " + amt2 + " 萬");
          } else if (a === "pass") { A.passed[pid] = 1; this.say(room, this.nm(ms, pid) + " 不出價"); }
          else fail("無效的操作");
        } else {
          if (a === "buy") {
            if (ms.money[pid] < A.price) fail("你的金錢不足");
            this.say(room, this.nm(ms, pid) + " 以定價買下");
            return this.settle(room, pid, A.price);
          }
          if (a !== "pass") fail("無效的操作");
          A.passed[pid] = 1;
          this.say(room, this.nm(ms, pid) + " 不購買");
        }
        A.qi++;
        if (A.qi >= A.q.length) {
          if (A.type === "once") return this.settle(room, A.high ? A.high.by : null, A.high ? A.high.amt : 0);
          this.say(room, "無人購買，" + this.nm(ms, A.seller) + " 須自己以定價買下");
          return this.settle(room, A.seller, Math.min(A.price, ms.money[A.seller]));
        }
        return this.qTimer(room);
      }
      if (A.type === "sealed") {
        if (a !== "bid") fail("無效的操作");
        if (A.bids[pid] != null) fail("你已出過價");
        var amt3 = Math.floor(Number(d.amt));
        if (!(amt3 >= 0)) fail("出價須為 0 或正數");
        if (amt3 > ms.money[pid]) fail("你的金錢不足");
        A.bids[pid] = amt3;
        if (ms.order.every(function (p) { return A.bids[p] != null; })) return this.openSealed(room);
        return;
      }
      fail("無效的操作");
    },
    checkBid: function (ms, pid, v, min) {
      var amt = Math.floor(Number(v));
      if (!(amt >= min)) fail("出價須高於 " + (min - 1) + " 萬");
      if (amt > ms.money[pid]) fail("你的金錢不足（只有 " + ms.money[pid] + " 萬）");
      return amt;
    },
    // 拍賣人左手邊開始繞一圈；withSeller 時拍賣人排最後
    ring: function (ms, seller, withSeller) {
      var n = ms.order.length, k = this.idx(ms, seller), out = [];
      for (var i = 1; i < n; i++) out.push(ms.order[(k + i) % n]);
      if (withSeller) out.push(seller);
      return out;
    },
    startAuction: function (room, seller, cards, type) {
      var ms = room.ms;
      ms.aseq++;
      ms.auc = { type: type, cards: cards, seller: seller, a: cards[0].a, high: null, bids: {}, passed: {}, price: null, q: null, qi: 0, bseq: 0, seq: ms.aseq };
      var A = ms.auc;
      if (type === "fixed") { ms.step = "fixset"; room.setTimer(this.auto(room, seller) ? room.think("small") : MA.fixset * 1000, "a_fixset"); return; }
      ms.step = "auc";
      if (type === "open") { room.setTimer(MA.open * 1000, "a_open"); return this.botsLook(room); }
      if (type === "once") { A.q = this.ring(ms, seller, true); A.qi = 0; return this.qTimer(room); }
      if (type === "sealed") {
        room.setTimer(MA.sealed * 1000, "a_sealed");
        var self = this;
        ms.order.forEach(function (p) { if (self.auto(room, p)) room.later(room.think("small"), "sealed", { p: p, seq: A.seq }); });
      }
    },
    qTimer: function (room) {
      var ms = room.ms, A = ms.auc, p = A.q[A.qi];
      room.setTimer(this.auto(room, p) ? room.think("small") : (A.type === "once" ? MA.once : MA.fixbuy) * 1000, "a_q");
    },
    dblTimer: function (room) {
      var ms = room.ms, p = ms.dbl.who;
      room.setTimer(this.auto(room, p) ? room.think("small") : MA.dbl * 1000, "a_dbl");
    },
    // 雙拍沒有加第二幅：往下一位問；繞回原本的人，他就免費拿走這一幅
    dblNext: function (room) {
      var ms = room.ms, D = ms.dbl, n = ms.order.length;
      D.asked++;
      if (D.asked >= n) {
        ms.bought[D.from].push(D.first);
        this.say(room, "無人加入第二幅，" + this.nm(ms, D.from) + " 免費取得這幅" + this.an(D.first.a) + "的畫");
        ms.result = { seq: ms.aseq + 1, cards: [D.first], winner: D.from, price: 0, seller: D.from, type: "double", free: true };
        ms.aseq++;
        var k = this.idx(ms, D.from);
        ms.dbl = null;
        return this.nextTurn(room, k, false);
      }
      D.who = ms.order[(this.idx(ms, D.from) + D.asked) % n];
      return this.dblTimer(room);
    },
    openSealed: function (room) {
      var ms = room.ms, A = ms.auc, n = ms.order.length, k = this.idx(ms, A.seller), best = null;
      // 同價時：拍賣人優先，再來是他左手邊最近的人
      for (var i = 0; i < n; i++) {
        var p = ms.order[(k + i) % n], b = A.bids[p] || 0;
        if (b > 0 && (!best || b > best.amt)) best = { by: p, amt: b };
      }
      A.reveal = ms.order.map(function (p) { return { p: p, amt: A.bids[p] || 0 }; });
      return this.settle(room, best ? best.by : null, best ? best.amt : 0);
    },
    // 成交：得標的人付錢給拍賣人；拍賣人自己買就付給銀行；沒人出價，拍賣人免費拿走
    settle: function (room, winner, price) {
      var ms = room.ms, A = ms.auc, seller = A.seller, free = !winner;
      if (free) { winner = seller; price = 0; }
      price = Math.max(0, Math.min(price, ms.money[winner]));
      ms.money[winner] -= price;
      if (winner !== seller) ms.money[seller] += price;
      A.cards.forEach(function (c) { ms.bought[winner].push(c); });
      ms.result = { seq: A.seq, cards: A.cards, winner: winner, price: price, seller: seller, type: A.type, free: free, reveal: A.reveal || null };
      var what = A.cards.length > 1 ? "兩幅" + this.an(A.a) + "的畫" : this.an(A.a) + "的畫";
      this.say(room, free ? "無人出價，" + this.nm(ms, seller) + " 免費取得" + what :
        winner === seller ? this.nm(ms, seller) + " 以 " + price + " 萬買回自己的" + what + "（支付給銀行）" :
        this.nm(ms, winner) + " 以 " + price + " 萬買下" + what + "，金錢支付給 " + this.nm(ms, seller));
      var k = this.idx(ms, seller);
      ms.auc = null;
      return this.nextTurn(room, k, false);
    },
    // 回合結束：依這回合拿出的張數排名，前三名拿 30／20／10 萬，再加上以前回合的累積；沒進前三名的畫不值錢
    rankOf: function (cnt) {
      var ids = [0, 1, 2, 3, 4].filter(function (a) { return cnt[a] > 0; }).sort(function (x, y) { return cnt[y] - cnt[x] || x - y; });
      return ids.slice(0, 3);
    },
    endRound: function (room, ender, unsold, why) {
      var ms = room.ms, self = this, r = ms.round;
      room.clearTimer();
      if (why) this.say(room, why);
      var top = this.rankOf(ms.cnt);
      top.forEach(function (a, i) { ms.vals[a][r - 1] = TILE[i]; });
      var value = [0, 1, 2, 3, 4].map(function (a) { return top.indexOf(a) >= 0 ? ms.vals[a].reduce(function (s, x) { return s + x; }, 0) : 0; });
      var sales = {};
      ms.order.forEach(function (p) {
        var got = 0;
        ms.bought[p].forEach(function (c) { got += value[c.a]; });
        sales[p] = { n: ms.bought[p].length, got: got, cards: ms.bought[p].map(function (c) { return c.a; }), art: ms.bought[p].map(function (c) { return { a: c.a, v: c.v }; }) }; // art：賣掉的是哪幾幅（買到的畫本來就公開），結算畫面用
        ms.money[p] += got;
        ms.bought[p] = [];
      });
      ms.lastScore = { round: r, cnt: ms.cnt.slice(), top: top, value: value, sales: sales, unsold: (unsold || []).map(function (c) { return c.a; }), unsoldArt: (unsold || []).map(function (c) { return { a: c.a, v: c.v }; }) };
      this.say(room, "第 " + r + " 回合結算：" + top.map(function (a, i) { return self.an(a) + " 第 " + (i + 1) + " 名（每幅 " + value[a] + " 萬）"; }).join("、"));
      ms.auc = null; ms.dbl = null; ms.result = null;
      ms.k = (this.idx(ms, ender) + 1) % ms.order.length;
      if (r >= 4) return this.endGame(room);
      ms.step = "score";
      room.setTimer(MA.score * 1000, "r_next");
    },
    endGame: function (room) {
      var ms = room.ms, self = this, sc = {};
      ms.order.forEach(function (p) { sc[p] = ms.money[p]; if (!isBot(p) && room.player(p)) room.scores[p] = sc[p]; });
      var rank = ms.order.slice().sort(function (a, b) { return sc[b] - sc[a]; });
      var wins = rank.filter(function (p) { return sc[p] === sc[rank[0]]; });
      ms.final = { winners: wins.map(function (p) { return self.nm(ms, p); }), unit: "萬", rank: rank.map(function (p) { return { name: self.nm(ms, p), score: sc[p], bot: isBot(p) }; }) };
      ms.step = "over";
      room.clearTimer(); room.status = "ended";
      room.winnerId = wins.filter(function (p) { return !isBot(p); })[0] || null;
      this.say(room, "四個回合結束。" + ms.final.winners.join("、") + " 的金錢最多，獲勝");
    },
    // ── 電腦 ──
    // 估一幅這位畫家的畫，回合結束時大概值多少
    worth: function (ms, a, pid) {
      var cnt = ms.cnt, top = this.rankOf(cnt), pos = top.indexOf(a), cum = ms.vals[a].reduce(function (s, x) { return s + x; }, 0);
      var maxc = Math.max.apply(null, cnt), prog = Math.min(1, maxc / 5);
      var now = pos >= 0 ? cum + TILE[pos] : 0;
      // 還早的時候：張數接近前三名的畫家也有機會
      var third = top.length >= 3 ? cnt[top[2]] : 0, gap = Math.max(0, third - cnt[a]);
      var prior = (cum + 14) * (pos >= 0 ? 0.85 : Math.max(0.15, 0.6 - gap * 0.18));
      var mine = pid ? ms.hand[pid].filter(function (c) { return c.a === a; }).length : 0;
      var v = prog * now + (1 - prog) * prior + Math.min(mine, 3) * 2;
      if (ms.round === 4 && pos < 0 && prog > 0.6) v *= 0.5;
      return Math.max(0, v);
    },
    ceil: function (ms, pid, A) {
      var w = this.worth(ms, A.a, pid) * A.cards.length, own = pid === A.seller;
      var c = Math.floor(w * (own ? 0.5 : 0.6) * (0.9 + Math.random() * 0.2));
      return Math.max(0, Math.min(c, ms.money[pid]));
    },
    botPlay: function (room, pid) {
      var ms = room.ms, self = this, H = ms.hand[pid];
      if (!H.length) return this.nextTurn(room, ms.k, false);
      var mineVal = function (p) { return ms.bought[p].reduce(function (s, c) { return s + self.worth(ms, c.a, null); }, 0); };
      var best = null;
      H.forEach(function (c) {
        var a = c.a, owned = ms.bought[pid].filter(function (x) { return x.a === a; }).length;
        var v = owned * 3 + ms.cnt[a] * 1.2 + self.worth(ms, a, pid) * 0.08 + Math.random() * 1.5;
        if (c.t === "double") v += H.some(function (x) { return x !== c && x.a === a && x.t !== "double"; }) ? 2.5 : -2;
        if (c.t === "open" || c.t === "sealed") v += 0.6;
        if (ms.cnt[a] === 4) { // 會結束回合：自己手上的畫比別人值錢才結束
          var me = mineVal(pid), other = Math.max.apply(null, ms.order.filter(function (p) { return p !== pid; }).map(mineVal));
          v = me > other ? 20 + me - other : -20;
        }
        if (!best || v > best.v) best = { c: c, v: v };
      });
      return this.act(room, pid, "play", { id: best.c.id });
    },
    botDbl: function (room, pid) {
      var ms = room.ms, D = ms.dbl, self = this;
      var opts = ms.hand[pid].filter(function (c) { return c.a === D.first.a && c.t !== "double"; });
      var w = this.worth(ms, D.first.a, pid);
      if (!opts.length || ms.cnt[D.first.a] >= 4 || (pid !== D.from && w < 8)) return this.act(room, pid, "noadd", {});
      var pref = { open: 3, sealed: 2.5, once: 2, fixed: 1 };
      opts.sort(function (x, y) { return pref[y.t] - pref[x.t]; });
      return this.act(room, pid, "add", { id: opts[0].id });
    },
    botOpen: function (room, pid) {
      var ms = room.ms, A = ms.auc;
      if (!A || A.type !== "open" || A.passed[pid] || (A.high && A.high.by === pid)) return;
      var c = this.ceil(ms, pid, A), cur = A.high ? A.high.amt : 0;
      if (c <= cur) return this.act(room, pid, "pass", {});
      var step = Math.max(1, Math.min(c - cur, Math.round((c - cur) / 3) || 1, cur < 10 ? 3 : 5));
      return this.act(room, pid, "bid", { amt: cur + step });
    },
    // 公開喊價：每次有人出價，電腦們各自想一下要不要跟
    botsLook: function (room) {
      var ms = room.ms, A = ms.auc, self = this;
      ms.order.forEach(function (p) {
        if (self.auto(room, p) && !(A.high && A.high.by === p) && !A.passed[p]) room.later(room.think("small"), "open", { p: p, seq: A.seq, b: A.bseq });
      });
    },
    botQ: function (room, pid) {
      var ms = room.ms, A = ms.auc, c = this.ceil(ms, pid, A);
      if (A.type === "once") {
        var cur = A.high ? A.high.amt : 0;
        if (c > cur) return this.act(room, pid, "bid", { amt: Math.min(c, cur + 1 + Math.floor(Math.random() * Math.max(1, (c - cur) / 2))) });
        return this.act(room, pid, "pass", {});
      }
      return this.act(room, pid, ms.money[pid] >= A.price && A.price <= c ? "buy" : "pass", {});
    },
    later: function (room, kind, data) {
      var ms = room.ms, A = ms.auc;
      if (!A || !data || data.seq !== A.seq || ms.step !== "auc") return;
      if (kind === "open" && A.type === "open" && data.b === A.bseq) return this.botOpen(room, data.p);
      if (kind === "sealed" && A.type === "sealed" && A.bids[data.p] == null) {
        var c = this.ceil(ms, data.p, A);
        return this.act(room, data.p, "bid", { amt: Math.random() < 0.15 ? 0 : c });
      }
    },
    timer: function (room, kind) {
      var ms = room.ms, A = ms.auc;
      if (kind === "r_next") { if (ms.step === "score") this.newRound(room); return; }
      if (kind === "t_bot" || kind === "t_play") {
        if (ms.step !== "play") return;
        if (kind === "t_play") this.say(room, this.nm(ms, ms.turn) + " 時間到，由電腦代為拍賣一幅畫");
        return this.botPlay(room, ms.turn);
      }
      if (kind === "a_dbl") {
        if (ms.step !== "dbl") return;
        if (this.auto(room, ms.dbl.who)) return this.botDbl(room, ms.dbl.who);
        this.say(room, this.nm(ms, ms.dbl.who) + " 時間到，未加入畫作");
        return this.dblNext(room);
      }
      if (!A) return;
      if (kind === "a_fixset" && ms.step === "fixset") {
        var w = this.worth(ms, A.a, A.seller) * A.cards.length, m = ms.money[A.seller];
        var pr = Math.max(m > 0 ? 1 : 0, Math.min(m, Math.round(w * 0.5) || 1));
        if (!this.auto(room, A.seller)) this.say(room, this.nm(ms, A.seller) + " 時間到，由電腦代為定價");
        return this.act(room, A.seller, "price", { amt: pr });
      }
      if (ms.step !== "auc") return;
      if (kind === "a_open" && A.type === "open") return this.settle(room, A.high ? A.high.by : null, A.high ? A.high.amt : 0);
      if (kind === "a_q" && (A.type === "once" || A.type === "fixed")) {
        var p = A.q[A.qi];
        if (this.auto(room, p)) return this.botQ(room, p);
        return this.act(room, p, "pass", {});
      }
      if (kind === "a_sealed" && A.type === "sealed") {
        ms.order.forEach(function (p) { if (A.bids[p] == null) A.bids[p] = 0; });
        return this.openSealed(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, A = ms.auc, over = ms.step === "over";
      var players = {};
      ms.order.forEach(function (p) {
        players[p] = { name: self.nm(ms, p), bot: isBot(p), n: ms.hand[p].length, bought: ms.bought[p].map(function (c) { return { a: c.a, v: c.v, id: c.id }; }), money: over || p === pid ? ms.money[p] : null };
      });
      var auc = null;
      if (A) {
        auc = { type: A.type, cards: A.cards, seller: A.seller, a: A.a, high: A.high, price: A.price, q: A.q, qi: A.qi, passed: A.passed, seq: A.seq,
          sent: A.type === "sealed" ? ms.order.filter(function (p) { return A.bids[p] != null; }) : null, myBid: A.type === "sealed" && A.bids[pid] != null ? A.bids[pid] : null,
          ceilHint: null };
      }
      return {
        kind: "modernart", step: ms.step, order: ms.order, turn: ms.turn, names: ms.names, round: ms.round, money: ms.money[pid] != null ? ms.money[pid] : null,
        hand: ms.hand[pid] || [], players: players, cnt: ms.cnt, vals: ms.vals, played: ms.played, auc: auc,
        dbl: ms.dbl ? { first: ms.dbl.first, from: ms.dbl.from, who: ms.dbl.who } : null,
        result: ms.result, lastScore: ms.lastScore || null, artists: ARTISTS, types: TYPES, tile: TILE, deckN: ms.deck.length,
        last: ms.last, final: ms.final || null, progress: "第 " + ms.round + " 回合",
      };
    },
  };
  var MA_API = { MA: MA, ARTISTS: ARTISTS, MIX: MIX, DEAL: DEAL, makeDeck: makeDeck };
  if (typeof module !== "undefined") module.exports = MA_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
