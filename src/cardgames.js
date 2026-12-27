// 娛樂聚寶盆：撲克牌遊戲（大老二、牌七、撿紅點、十三支、德州撲克、21 點、10 點半）
// 牌的寫法：花色字母 + 點數，例如 "S1" 是黑桃 A、"H13" 是紅心 K。
// 每款遊戲都可以加電腦玩家（座位 id 為 "bot1"、"bot2"…），電腦在輪到它時由 p_bot 計時器出手。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, pick = E.pick, fail = E.fail;

  // ═════════ 共用 ═════════
  var SUITS = ["S", "H", "D", "C"];
  var SUIT_SYM = { S: "♠", H: "♥", D: "♦", C: "♣" };
  var RANK_TXT = { 1: "A", 11: "J", 12: "Q", 13: "K" };
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶", "🤖如意", "🤖吉祥"];
  function deck52() { var d = []; SUITS.forEach(function (s) { for (var r = 1; r <= 13; r++) d.push(s + r); }); return d; }
  function cs(c) { return c.charAt(0); }
  function cr(c) { return Number(c.slice(1)); }
  function ctxt(c) { return SUIT_SYM[cs(c)] + (RANK_TXT[cr(c)] || cr(c)); }
  function isRed(c) { return cs(c) === "H" || cs(c) === "D"; }
  function listOf(v) {
    if (Array.isArray(v)) return v.slice();
    if (v && typeof v === "object") return Object.keys(v).sort(function (a, b) { return a - b; }).map(function (k) { return v[k]; });
    if (typeof v === "string") return v.split(",").filter(Boolean);
    return [];
  }
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  function seatName(room, id) {
    if (isBot(id)) return (room.ms.botNames || {})[id] || "電腦";
    var p = room.player(id); return p ? p.name : "?";
  }
  // 座位：真人＋電腦（settings.bots 個），總數限制在 min～max
  function makeSeats(room, min, max, label) {
    var humans = shuffle(room.players.map(function (p) { return p.id; }));
    if (humans.length > max) fail(label + "最多 " + max + " 位玩家");
    var want = Math.max(0, Math.min(7, Number(room.settings.bots) || 0));
    var bots = Math.min(want, max - humans.length);
    if (humans.length + bots < min) fail(label + "至少需要 " + min + " 個位子，請在房間中加入電腦玩家");
    var ms = room.ms, seats = humans.slice(), names = shuffle(BOT_NAMES.slice());
    ms.botNames = {};
    for (var i = 1; i <= bots; i++) { ms.botNames["bot" + i] = names[i - 1]; seats.splice(Math.floor(Math.random() * (seats.length + 1)), 0, "bot" + i); }
    return seats;
  }
  function say(room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); }
  function mark(room, o) { var ms = room.ms; o.n = ((ms.mv && ms.mv.n) || 0) + 1; ms.mv = o; return o; } // 剛剛發生的一個動作：誰（by）做了什麼（a），畫面依編號 n 播動畫
  function syncScores(room) { var ms = room.ms; ms.seats.forEach(function (id) { if (!isBot(id)) room.scores[id] = ms.score[id]; }); }
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  // 結束：higher=true 表示分數高的贏（牌七是分數低的贏）
  function endGame(room, unit, higher, extra) {
    var ms = room.ms;
    syncScores(room);
    var rank = ms.seats.slice().sort(function (a, b) { return higher === false ? ms.score[a] - ms.score[b] : ms.score[b] - ms.score[a]; });
    var best = ms.score[rank[0]], tops = rank.filter(function (id) { return ms.score[id] === best; });
    ms.final = { winners: tops.map(function (id) { return seatName(room, id); }), unit: unit, rank: rank.map(function (id) { return { name: seatName(room, id), score: ms.score[id], bot: isBot(id) }; }) };
    room.clearTimer();
    room.status = "ended";
    var human = tops.filter(function (id) { return !isBot(id); })[0];
    room.winnerId = human || null;
    room.addLog((extra ? extra + "" : "") + ms.final.winners.join("、") + " 獲勝");
    ms.step = "over";
  }
  function baseView(room, ms) {
    var names = {}, counts = {};
    ms.seats.forEach(function (id) { names[id] = seatName(room, id); if (ms.hands && ms.hands[id]) counts[id] = ms.hands[id].length; });
    return { seats: ms.seats, names: names, bots: ms.botNames || {}, counts: counts, score: ms.score, last: ms.last, mv: ms.mv || null, final: ms.final || null, round: ms.round || 0, rounds: ms.rounds || 0 };
  }
  function nextSeat(ms, id, step) { var n = ms.seats.length; return ms.seats[(((ms.seats.indexOf(id) + (step || 1)) % n) + n) % n]; }
  function removeCards(hand, cards) { cards.forEach(function (c) { var i = hand.indexOf(c); if (i >= 0) hand.splice(i, 1); }); }
  function hasAll(hand, cards) { var h = hand.slice(); return cards.every(function (c) { var i = h.indexOf(c); if (i < 0) return false; h.splice(i, 1); return true; }); }
  function combos(arr, k) {
    var out = [], idx = [];
    (function rec(start) {
      if (idx.length === k) { out.push(idx.map(function (i) { return arr[i]; })); return; }
      for (var i = start; i <= arr.length - (k - idx.length); i++) { idx.push(i); rec(i + 1); idx.pop(); }
    })(0);
    return out;
  }
  // 輪到電腦就排個短短的計時器，到時由 botMove 出手；輪到真人就用正常的時間
  function turnTimer(room, id, sec, kind) {
    if (isBot(id)) room.setTimer(room.think(kind || "card"), "p_bot"); // 電腦想一下再出牌，看得清楚
    else room.setTimer(sec * 1000, "p_turn");
  }

  // ═════════ 大老二（台灣規則）═════════
  // 點數 3 最小、2 最大；花色 ♠ > ♥ > ♦ > ♣。牌型：單張、一對、順子、葫蘆、鐵支（四條＋1）、同花順。
  // 鐵支和同花順是炸彈，可以壓單張和一對。拿到梅花 3 的人先出，而且第一手要包含梅花 3。
  var B2 = { turn: 40, pause: 7 };
  var B2_SUIT = { C: 0, D: 1, H: 2, S: 3 };
  function b2rank(r) { return r === 1 ? 11 : r === 2 ? 12 : r - 3; }
  function b2val(c) { return b2rank(cr(c)) * 4 + B2_SUIT[cs(c)]; }
  function b2sort(cards) { return cards.slice().sort(function (a, b) { return b2val(a) - b2val(b); }); }
  var B2_KIND = { single: "單張", pair: "一對", straight: "順子", house: "葫蘆", quads: "鐵支", sflush: "同花順" };
  function b2type(cards) {
    var n = cards.length;
    if (n === 1) return { kind: "single", n: 1, cat: 0, val: b2val(cards[0]) };
    var ranks = cards.map(cr);
    if (n === 2) return ranks[0] === ranks[1] ? { kind: "pair", n: 2, cat: 0, val: Math.max(b2val(cards[0]), b2val(cards[1])) } : null;
    if (n !== 5) return null;
    var cnt = {}; ranks.forEach(function (r) { cnt[r] = (cnt[r] || 0) + 1; });
    var groups = Object.keys(cnt).map(Number).sort(function (a, b) { return cnt[b] - cnt[a]; });
    if (cnt[groups[0]] === 4) return { kind: "quads", n: 5, cat: 3, val: b2rank(groups[0]), bomb: true };
    if (cnt[groups[0]] === 3 && cnt[groups[1]] === 2) return { kind: "house", n: 5, cat: 2, val: b2rank(groups[0]) };
    if (groups.length !== 5) return null;
    var set = ranks.slice().sort(function (a, b) { return a - b; }).join(","), straight = false;
    for (var s = 1; s <= 9; s++) if (set === [s, s + 1, s + 2, s + 3, s + 4].join(",")) straight = true;
    if (set === "1,10,11,12,13") straight = true;
    if (!straight) return null;
    var top = b2sort(cards)[4], flush = cards.every(function (c) { return cs(c) === cs(cards[0]); });
    return flush ? { kind: "sflush", n: 5, cat: 4, val: b2val(top), bomb: true } : { kind: "straight", n: 5, cat: 1, val: b2val(top) };
  }
  function b2beats(t, cur) {
    if (!cur) return true;
    if (t.n === cur.n) return t.n === 5 ? (t.cat > cur.cat || (t.cat === cur.cat && t.val > cur.val)) : t.val > cur.val;
    return !!t.bomb && cur.n < 5;
  }
  // 電腦用：列出手牌所有合法牌型
  function b2all(hand) {
    var out = hand.map(function (c) { return [c]; });
    combos(hand, 2).forEach(function (p) { if (cr(p[0]) === cr(p[1])) out.push(p); });
    if (hand.length >= 5) combos(hand, 5).forEach(function (f) { if (b2type(f)) out.push(f); });
    return out;
  }
  Room.modes.big2 = {
    name: "大老二", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.seats = makeSeats(room, 3, 4, "大老二");
      ms.score = {}; ms.seats.forEach(function (id) { ms.score[id] = 0; });
      ms.rounds = Math.max(1, Math.min(10, Number(room.settings.questions) || 3));
      ms.round = 0;
      room.addLog("大老二開始。共 " + ms.rounds + " 局，" + ms.seats.length + " 人" + (ms.seats.length === 3 ? "（三人版：每人 17 張，多出的 1 張給持有梅花 3 的玩家）" : ""));
      bannerOf(room, "大老二", "持有梅花 3 的玩家先出牌，最先出完手牌的玩家獲勝。");
      this.deal(room);
    },
    deal: function (room) {
      var ms = room.ms, d = shuffle(deck52()), n = ms.seats.length, per = n === 4 ? 13 : 17;
      ms.round++; room.qIdx = ms.round;
      ms.hands = {};
      ms.seats.forEach(function (id, i) { ms.hands[id] = d.slice(i * per, i * per + per); });
      var extra = d.slice(n * per);
      var c3 = ms.seats.filter(function (id) { return ms.hands[id].indexOf("C3") >= 0; })[0];
      if (!c3) { var holder = ms.seats[0]; extra.splice(extra.indexOf("C3"), 1); ms.hands[holder].push("C3"); c3 = holder; }
      ms.hands[c3] = ms.hands[c3].concat(extra);
      ms.seats.forEach(function (id) { ms.hands[id] = b2sort(ms.hands[id]); });
      ms.turn = c3; ms.lead = c3; ms.first = true;
      ms.table = null; ms.passes = 0; ms.trick = []; ms.acts = {}; // trick：這一輪出過的牌；acts：這一輪每個人出了什麼或過
      ms.step = "play"; ms.roundEnd = null;
      say(room, "第 " + ms.round + " 局：" + seatName(room, c3) + " 持有梅花 3，先出牌");
      turnTimer(room, ms.turn, B2.turn);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (ms.step !== "play" || pid !== ms.turn) fail("尚未輪到你");
      if (a === "pass") {
        if (!ms.table) fail("你是本輪第一位出牌的玩家，不能過");
        ms.passes++; ms.acts[pid] = "pass"; mark(room, { by: pid, a: "pass" });
        say(room, seatName(room, pid) + "：過");
        return this.advance(room);
      }
      if (a !== "play") fail("無效的操作");
      var cards = listOf(d.cards);
      if (!cards.length || !hasAll(ms.hands[pid], cards)) fail("請選擇你手牌中的牌");
      var t = b2type(cards);
      if (!t) fail("這不是合法的牌型（單張、一對、順子、葫蘆、鐵支、同花順）");
      if (ms.first && cards.indexOf("C3") < 0) fail("第一手須包含梅花 3");
      if (ms.table && !b2beats(t, ms.table.type)) fail(ms.table.type.n !== t.n && !t.bomb ? "須打出與桌面相同張數的牌型" : "須大於桌面上的牌");
      removeCards(ms.hands[pid], cards);
      ms.first = false;
      if (!ms.table) { ms.trick = []; ms.acts = {}; }
      ms.table = { by: pid, cards: b2sort(cards), type: t };
      ms.trick.push({ by: pid, cards: ms.table.cards }); ms.acts[pid] = B2_KIND[t.kind]; mark(room, { by: pid, a: "play", kind: t.kind, cards: ms.table.cards, left: ms.hands[pid].length });
      ms.lead = pid; ms.passes = 0;
      say(room, seatName(room, pid) + " 出" + B2_KIND[t.kind] + "：" + b2sort(cards).map(ctxt).join(" "));
      if (!ms.hands[pid].length) return this.roundOver(room, pid);
      this.advance(room);
    },
    advance: function (room) {
      var ms = room.ms;
      ms.turn = nextSeat(ms, ms.turn);
      if (ms.table && ms.turn === ms.lead) { ms.table = null; ms.passes = 0; ms.trick = []; say(room, "其他玩家都過，由 " + seatName(room, ms.turn) + " 重新出牌"); }
      turnTimer(room, ms.turn, B2.turn);
    },
    roundOver: function (room, win) {
      var ms = room.ms, gain = 0, detail = [];
      ms.seats.forEach(function (id) {
        if (id === win) return;
        var left = ms.hands[id].length, pay = left * (left === 13 ? 3 : left >= 10 ? 2 : 1);
        ms.score[id] -= pay; gain += pay; detail.push({ id: id, left: left, pay: pay });
      });
      ms.score[win] += gain;
      ms.roundEnd = { win: win, gain: gain, detail: detail, hands: JSON.parse(JSON.stringify(ms.hands)) };
      say(room, seatName(room, win) + " 出完手牌，取得 " + gain + " 分");
      syncScores(room);
      ms.step = "roundEnd"; ms.turn = null; // 最後一局也先讓大家看完結果，再進結算
      room.setTimer(B2.pause * 1000, "p_next");
    },
    // 電腦：第一手出含梅花 3 的最小牌型；帶頭時先丟五張牌型或小對子；跟牌時出最小能壓的，對手快出完才用炸彈
    botMove: function (room) {
      var ms = room.ms, id = ms.turn, hand = ms.hands[id];
      var all = b2all(hand).map(function (c) { return { cards: c, t: b2type(c) }; });
      var score = function (x) { return x.t.cat * 100 + x.t.val; };
      var choice = null;
      if (ms.first) choice = all.filter(function (x) { return x.cards.indexOf("C3") >= 0; }).sort(function (a, b) { return b.cards.length - a.cards.length || score(a) - score(b); })[0];
      else if (!ms.table) {
        var fives = all.filter(function (x) { return x.t.n === 5 && !x.t.bomb; }).sort(function (a, b) { return score(a) - score(b); });
        var pairs = all.filter(function (x) { return x.t.n === 2; }).sort(function (a, b) { return a.t.val - b.t.val; });
        var singles = all.filter(function (x) { return x.t.n === 1; }).sort(function (a, b) { return a.t.val - b.t.val; });
        choice = fives[0] && fives[0].t.val < 40 ? fives[0] : pairs[0] && pairs[0].t.val < singles[0].t.val + 8 ? pairs[0] : singles[0];
      } else {
        var ok = all.filter(function (x) { return b2beats(x.t, ms.table.type); });
        var normal = ok.filter(function (x) { return !x.t.bomb || ms.table.type.bomb; }).sort(function (a, b) { return score(a) - score(b); });
        var danger = ms.seats.some(function (s) { return s !== id && ms.hands[s].length <= 3; });
        choice = normal[0] || (danger ? ok.sort(function (a, b) { return score(a) - score(b); })[0] : null);
        if (choice && ms.table.by !== id && !danger && choice.t.n === 1 && b2rank(cr(choice.cards[0])) >= 12 && hand.length > 4 && Math.random() < 0.5) choice = null;
      }
      if (choice) return this.act(room, id, "play", { cards: choice.cards });
      return this.act(room, id, "pass", {});
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_next" && ms.step === "roundEnd") return ms.round >= ms.rounds ? endGame(room, "分") : this.deal(room);
      if (ms.step !== "play") return;
      if (kind === "p_bot" && isBot(ms.turn)) return this.botMove(room);
      if (kind === "p_turn") {
        say(room, seatName(room, ms.turn) + " 時間到");
        if (ms.table) return this.act(room, ms.turn, "pass", {});
        var low = ms.first ? "C3" : ms.hands[ms.turn][0];
        return this.act(room, ms.turn, "play", { cards: [low] });
      }
    },
    view: function (room, pid) {
      var ms = room.ms, v = baseView(room, ms);
      v.kind = "big2"; v.step = ms.step; v.turn = ms.turn; v.hand = ms.hands[pid] || [];
      v.table = ms.table ? { by: ms.table.by, cards: ms.table.cards, kind: B2_KIND[ms.table.type.kind] } : null;
      v.first = ms.first; v.roundEnd = ms.roundEnd; v.trick = (ms.trick || []).slice(-3); v.acts = ms.acts || {};
      v.progress = "第 " + ms.round + " / " + ms.rounds + " 局";
      return v;
    },
  };

  // ═════════ 牌七（接龍）═════════
  // 拿到黑桃 7 的人先出。輪到你時有能接的牌就一定要出（7 開新的一排，或接在已出牌的上下一張），
  // 沒有能接的牌就蓋一張牌。全部出完後，蓋牌的點數加總就是扣分（A=1…K=13），扣最少的人贏。
  var SV = { turn: 35, pause: 9 };
  Room.modes.sevens = {
    name: "牌七", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.seats = makeSeats(room, 2, 4, "牌七");
      ms.score = {}; ms.seats.forEach(function (id) { ms.score[id] = 0; });
      ms.rounds = Math.max(1, Math.min(10, Number(room.settings.questions) || 3));
      ms.round = 0;
      room.addLog("牌七開始。共 " + ms.rounds + " 局，蓋牌點數越少越好");
      bannerOf(room, "牌七", "有可接的牌就必須打出，無法接牌時就蓋牌。");
      this.deal(room);
    },
    deal: function (room) {
      var ms = room.ms, d = shuffle(deck52()), n = ms.seats.length, per = Math.floor(52 / n);
      ms.round++; room.qIdx = ms.round;
      ms.hands = {}; ms.covered = {};
      ms.seats.forEach(function (id, i) { ms.hands[id] = d.slice(i * per, i * per + per); ms.covered[id] = []; });
      var extra = d.slice(n * per);
      var s7 = ms.seats.filter(function (id) { return ms.hands[id].indexOf("S7") >= 0; })[0];
      if (!s7) { s7 = ms.seats[0]; extra.splice(extra.indexOf("S7"), 1); ms.hands[s7].push("S7"); }
      ms.hands[s7] = ms.hands[s7].concat(extra);
      ms.seats.forEach(function (id) { ms.hands[id].sort(function (a, b) { return SUITS.indexOf(cs(a)) - SUITS.indexOf(cs(b)) || cr(a) - cr(b); }); });
      ms.rows = { S: null, H: null, D: null, C: null }; // 每一排 [最小, 最大]
      ms.turn = s7; ms.first = true; ms.step = "play"; ms.roundEnd = null;
      say(room, "第 " + ms.round + " 局：" + seatName(room, s7) + " 持有黑桃 7，先出牌");
      turnTimer(room, ms.turn, SV.turn);
    },
    legal: function (ms, hand) {
      if (ms.first) return hand.indexOf("S7") >= 0 ? ["S7"] : [];
      return hand.filter(function (c) {
        var row = ms.rows[cs(c)], r = cr(c);
        if (!row) return r === 7;
        return r === row[0] - 1 || r === row[1] + 1;
      });
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (ms.step !== "play" || pid !== ms.turn) fail("尚未輪到你");
      var hand = ms.hands[pid], c = d.card, legal = this.legal(ms, hand);
      if (hand.indexOf(c) < 0) fail("你的手牌中沒有這張牌");
      if (a === "play") {
        if (legal.indexOf(c) < 0) fail(ms.first ? "第一張須打出黑桃 7" : "這張牌無法接上");
        hand.splice(hand.indexOf(c), 1);
        var row = ms.rows[cs(c)], r = cr(c);
        ms.rows[cs(c)] = !row ? [7, 7] : [Math.min(row[0], r), Math.max(row[1], r)];
        ms.first = false; mark(room, { by: pid, a: "play", card: c, left: hand.length });
        say(room, seatName(room, pid) + " 出 " + ctxt(c));
      } else if (a === "cover") {
        if (legal.length) fail("你有可接的牌，必須打出");
        hand.splice(hand.indexOf(c), 1);
        ms.covered[pid].push(c); mark(room, { by: pid, a: "cover", left: hand.length });
        say(room, seatName(room, pid) + " 無牌可接，蓋 1 張牌");
      } else fail("無效的操作");
      if (ms.seats.every(function (id) { return !ms.hands[id].length; })) return this.roundOver(room);
      do { ms.turn = nextSeat(ms, ms.turn); } while (!ms.hands[ms.turn].length);
      turnTimer(room, ms.turn, SV.turn);
    },
    roundOver: function (room) {
      var ms = room.ms, pen = {};
      ms.seats.forEach(function (id) { pen[id] = ms.covered[id].reduce(function (t, c) { return t + cr(c); }, 0); ms.score[id] += pen[id]; });
      ms.roundEnd = { pen: pen, covered: JSON.parse(JSON.stringify(ms.covered)) };
      say(room, "第 " + ms.round + " 局結束：" + ms.seats.map(function (id) { return seatName(room, id) + " 蓋 " + pen[id] + " 點"; }).join("、"));
      syncScores(room);
      ms.step = "roundEnd"; ms.turn = null;
      room.setTimer(SV.pause * 1000, "p_next");
    },
    // 電腦：能出就出（先出後面還有自己牌的那一張），不能出就蓋點數最小的
    botMove: function (room) {
      var ms = room.ms, id = ms.turn, hand = ms.hands[id], legal = this.legal(ms, hand);
      if (legal.length) {
        var best = legal.map(function (c) {
          var r = cr(c), s = cs(c), behind = hand.filter(function (x) { return cs(x) === s && (r >= 7 ? cr(x) > r : cr(x) < r); }).length;
          return { c: c, k: behind * 10 + (r === 7 ? 5 : 0) };
        }).sort(function (a, b) { return b.k - a.k; })[0];
        return this.act(room, id, "play", { card: best.c });
      }
      var low = hand.slice().sort(function (a, b) { return cr(a) - cr(b); })[0];
      return this.act(room, id, "cover", { card: low });
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_next" && ms.step === "roundEnd") return ms.round >= ms.rounds ? endGame(room, "點", false) : this.deal(room);
      if (ms.step !== "play") return;
      if (kind === "p_bot" && isBot(ms.turn)) return this.botMove(room);
      if (kind === "p_turn") return this.botMove(room);
    },
    view: function (room, pid) {
      var ms = room.ms, v = baseView(room, ms), hand = ms.hands[pid] || [];
      v.kind = "sevens"; v.step = ms.step; v.turn = ms.turn; v.hand = hand; v.rows = ms.rows;
      v.legal = ms.step === "play" && pid === ms.turn ? this.legal(ms, hand) : [];
      v.coveredCount = {}; ms.seats.forEach(function (id) { v.coveredCount[id] = ms.covered[id].length; });
      v.myCovered = ms.covered[pid] || [];
      v.roundEnd = ms.roundEnd;
      v.progress = "第 " + ms.round + " / " + ms.rounds + " 局";
      return v;
    },
  };

  // ═════════ 撿紅點 ═════════
  // 出一張手牌去配海底：A～9 湊成 10（5 配 5），10、J、Q、K 要同點數。配得到就一定要吃。
  // 出完再翻牌堆最上面一張，一樣能配就吃。紅色牌有分：A 20、9～K 各 10、2～8 照點數；黑桃 A 30、梅花 A 40。
  var FS = { turn: 30, pause: 9 };
  function fsPts(c) {
    if (c === "S1") return 30;
    if (c === "C1") return 40;
    if (!isRed(c)) return 0;
    var r = cr(c);
    return r === 1 ? 20 : r >= 9 ? 10 : r;
  }
  function fsMatch(a, b) { var x = cr(a), y = cr(b); return x >= 10 || y >= 10 ? x === y : x + y === 10; }
  Room.modes.fishing = {
    name: "撿紅點", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.seats = makeSeats(room, 2, 4, "撿紅點");
      ms.score = {}; ms.seats.forEach(function (id) { ms.score[id] = 0; });
      ms.rounds = Math.max(1, Math.min(10, Number(room.settings.questions) || 3));
      ms.round = 0;
      room.addLog("撿紅點開始。共 " + ms.rounds + " 局，每局與標準分比較，高於標準分即贏分");
      bannerOf(room, "撿紅點", "湊成十點即可吃下海底的牌，只有紅色牌計分。");
      this.deal(room);
    },
    deal: function (room) {
      var ms = room.ms, n = ms.seats.length, per = { 2: 12, 3: 8, 4: 6 }[n];
      var d;
      do { d = shuffle(deck52()); } while (this.badTable(d.slice(n * per, n * per + 4)));
      ms.round++; room.qIdx = ms.round;
      ms.hands = {}; ms.won = {};
      ms.seats.forEach(function (id, i) { ms.hands[id] = d.slice(i * per, i * per + per).sort(function (a, b) { return cr(a) - cr(b); }); ms.won[id] = []; });
      ms.table = d.slice(n * per, n * per + 4);
      ms.pile = d.slice(n * per + 4);
      ms.standard = 280 / n;
      ms.turn = ms.seats[(ms.round - 1) % n];
      ms.step = "play"; ms.flip = null; ms.roundEnd = null; ms.justPlayed = null;
      say(room, "第 " + ms.round + " 局：" + seatName(room, ms.turn) + " 先出牌");
      turnTimer(room, ms.turn, FS.turn);
    },
    // 開局海底有三張以上同點數的 5、10、J、Q、K 就重洗
    badTable: function (t) {
      var cnt = {}; t.forEach(function (c) { cnt[cr(c)] = (cnt[cr(c)] || 0) + 1; });
      return Object.keys(cnt).some(function (r) { return cnt[r] >= 3 && (Number(r) === 5 || Number(r) >= 10); });
    },
    take: function (room, pid, mine, theirs, how) {
      var ms = room.ms;
      ms.table.splice(ms.table.indexOf(theirs), 1);
      ms.won[pid].push(mine, theirs);
      var p = fsPts(mine) + fsPts(theirs); ms.mv.ev.push({ k: how === " 出 " ? "play" : "flip", card: mine, take: theirs, pts: p });
      say(room, seatName(room, pid) + how + ctxt(mine) + " 吃 " + ctxt(theirs) + (p ? "（+" + p + "）" : ""));
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (pid !== ms.turn) fail("尚未輪到你");
      if (a === "play") {
        if (ms.step !== "play") fail("目前無法出牌");
        var hand = ms.hands[pid], c = d.card;
        if (hand.indexOf(c) < 0) fail("你的手牌中沒有這張牌");
        var matches = ms.table.filter(function (t) { return fsMatch(c, t); });
        if (matches.length && matches.indexOf(d.target) < 0) {
          if (matches.length === 1) d.target = matches[0];
          else fail("這張牌可以吃下多張牌，請選擇要吃哪一張");
        }
        hand.splice(hand.indexOf(c), 1); mark(room, { by: pid, a: "turn", ev: [] }); // ev：這一手依序發生的事（出牌、翻牌，各自吃了什麼）
        if (matches.length) { this.take(room, pid, c, d.target, " 出 "); ms.justPlayed = null; }
        else { ms.table.push(c); ms.justPlayed = c; ms.mv.ev.push({ k: "play", card: c }); say(room, seatName(room, pid) + " 出 " + ctxt(c) + "，未吃到牌，放入海底"); }
        return this.flip(room, pid);
      }
      if (a === "flipTake") {
        if (ms.step !== "flip" || !ms.flip) fail("目前無法選擇");
        if (ms.flip.options.indexOf(d.target) < 0) fail("請選擇要吃哪一張");
        mark(room, { by: pid, a: "turn", ev: [] }); this.take(room, pid, ms.flip.card, d.target, " 翻開 ");
        ms.flip = null;
        return this.endTurn(room);
      }
      fail("無效的操作");
    },
    flip: function (room, pid) {
      var ms = room.ms;
      if (!ms.pile.length) return this.endTurn(room);
      var c = ms.pile.shift();
      var matches = ms.table.filter(function (t) { return fsMatch(c, t); });
      if (ms.justPlayed && matches.indexOf(ms.justPlayed) >= 0) matches = [ms.justPlayed]; // 翻到能配剛出的那張，只能吃它
      if (!matches.length) { ms.table.push(c); ms.mv.ev.push({ k: "flip", card: c }); say(room, seatName(room, pid) + " 翻開 " + ctxt(c) + "，未吃到牌"); return this.endTurn(room); }
      if (matches.length === 1) { this.take(room, pid, c, matches[0], " 翻開 "); return this.endTurn(room); }
      ms.step = "flip"; ms.flip = { card: c, options: matches }; ms.mv.ev.push({ k: "open", card: c });
      turnTimer(room, pid, FS.turn);
    },
    endTurn: function (room) {
      var ms = room.ms;
      ms.justPlayed = null;
      if (ms.seats.every(function (id) { return !ms.hands[id].length; })) return this.roundOver(room);
      do { ms.turn = nextSeat(ms, ms.turn); } while (!ms.hands[ms.turn].length);
      ms.step = "play";
      turnTimer(room, ms.turn, FS.turn);
    },
    roundOver: function (room) {
      var ms = room.ms, pts = {};
      ms.seats.forEach(function (id) {
        pts[id] = ms.won[id].reduce(function (t, c) { return t + fsPts(c); }, 0);
        ms.score[id] += Math.round(pts[id] - ms.standard);
      });
      ms.roundEnd = { pts: pts, standard: ms.standard };
      say(room, "第 " + ms.round + " 局結束（標準分 " + ms.standard + "）：" + ms.seats.map(function (id) { return seatName(room, id) + " " + pts[id] + " 分"; }).join("、"));
      syncScores(room);
      ms.step = "roundEnd"; ms.turn = null;
      room.setTimer(FS.pause * 1000, "p_next");
    },
    // 電腦：吃得到就挑分數最高的組合；吃不到就丟分數最低、不容易被吃的牌
    botMove: function (room) {
      var ms = room.ms, id = ms.turn;
      if (ms.step === "flip") {
        var best = ms.flip.options.slice().sort(function (a, b) { return fsPts(b) - fsPts(a); })[0];
        return this.act(room, id, "flipTake", { target: best });
      }
      var opts = [];
      ms.hands[id].forEach(function (c) {
        var m = ms.table.filter(function (t) { return fsMatch(c, t); });
        if (m.length) m.forEach(function (t) { opts.push({ c: c, t: t, k: 100 + fsPts(c) + fsPts(t) }); });
        else opts.push({ c: c, t: null, k: -fsPts(c) * 3 - (cr(c) >= 10 ? 1 : 0) });
      });
      opts.sort(function (a, b) { return b.k - a.k; });
      return this.act(room, id, "play", { card: opts[0].c, target: opts[0].t });
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_next" && ms.step === "roundEnd") return ms.round >= ms.rounds ? endGame(room, "分") : this.deal(room);
      if (ms.step !== "play" && ms.step !== "flip") return;
      if ((kind === "p_bot" && isBot(ms.turn)) || kind === "p_turn") return this.botMove(room);
    },
    view: function (room, pid) {
      var ms = room.ms, v = baseView(room, ms), self = this;
      v.kind = "fishing"; v.step = ms.step; v.turn = ms.turn; v.hand = ms.hands[pid] || []; v.table = ms.table; v.pile = ms.pile.length;
      v.flip = ms.flip; v.standard = ms.standard;
      v.pts = {}; v.wonCount = {};
      ms.seats.forEach(function (id) { v.pts[id] = ms.won[id].reduce(function (t, c) { return t + fsPts(c); }, 0); v.wonCount[id] = ms.won[id].length; });
      v.wonTop = {}; ms.seats.forEach(function (id) { v.wonTop[id] = ms.won[id].filter(function (c) { return fsPts(c) > 0; }).slice(-3); }); // 每個人面前吃到的分數牌（最後 3 張）
      v.pval = {}; v.hand.concat(ms.table).forEach(function (c) { v.pval[c] = fsPts(c); });
      v.myWon = (ms.won[pid] || []).filter(function (c) { return fsPts(c) > 0; });
      v.matches = {};
      if (pid === ms.turn && ms.step === "play") v.hand.forEach(function (c) { v.matches[c] = ms.table.filter(function (t) { return fsMatch(c, t); }); });
      v.roundEnd = ms.roundEnd;
      v.progress = "第 " + ms.round + " / " + ms.rounds + " 局";
      return v;
    },
  };

  // ═════════ 撲克牌型（十三支、德州撲克共用）═════════
  // 回傳陣列 [牌型, 比較用點數…]，陣列逐項比大小。A 最大（14），A2345 是最小的順子。
  var PK_CAT = ["散牌", "一對", "兩對", "三條", "順子", "同花", "葫蘆", "鐵支", "同花順"];
  function pkr(c) { var r = cr(c); return r === 1 ? 14 : r; }
  function eval5(cards) {
    var rs = cards.map(pkr).sort(function (a, b) { return b - a; });
    var cnt = {}; rs.forEach(function (r) { cnt[r] = (cnt[r] || 0) + 1; });
    var g = Object.keys(cnt).map(Number).sort(function (a, b) { return cnt[b] - cnt[a] || b - a; });
    var flush = cards.every(function (c) { return cs(c) === cs(cards[0]); });
    var top = 0;
    if (g.length === 5) { if (rs[0] - rs[4] === 4) top = rs[0]; else if (rs.join() === "14,5,4,3,2") top = 5; }
    if (top && flush) return [8, top];
    if (cnt[g[0]] === 4) return [7, g[0], g[1]];
    if (cnt[g[0]] === 3 && cnt[g[1]] === 2) return [6, g[0], g[1]];
    if (flush) return [5].concat(rs);
    if (top) return [4, top];
    if (cnt[g[0]] === 3) return [3].concat(g);
    if (cnt[g[0]] === 2 && cnt[g[1]] === 2) return [2].concat(g);
    if (cnt[g[0]] === 2) return [1].concat(g);
    return [0].concat(rs);
  }
  function eval3(cards) {
    var rs = cards.map(pkr).sort(function (a, b) { return b - a; });
    if (rs[0] === rs[2]) return [3, rs[0]];
    if (rs[0] === rs[1]) return [1, rs[0], rs[2]];
    if (rs[1] === rs[2]) return [1, rs[1], rs[0]];
    return [0].concat(rs);
  }
  function pkcmp(a, b) { for (var i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
  function best7(cards) {
    var best = null, hand = null;
    combos(cards, 5).forEach(function (f) { var e = eval5(f); if (!best || pkcmp(e, best) > 0) { best = e; hand = f; } });
    return { e: best, cards: hand };
  }

  // ═════════ 十三支 ═════════
  // 13 張排成頭道 3 張、中道 5 張、尾道 5 張，要「尾道 ≥ 中道 ≥ 頭道」，否則倒水。
  // 每一道和每位對手比：贏一道 +1（頭道三條 3、中道葫蘆 2、中道鐵支 8、中道同花順 10、尾道鐵支 4、尾道同花順 5）。
  // 三道全贏是打槍（加倍），打槍所有人是全壘打（再加倍）。特殊牌型：一條龍、三同花、三順子、六對半。
  var CP = { arrange: 90 };
  // 亮牌的時間軸（毫秒）：頭道、中道、尾道各比一場，再一槍一槍打、全壘打，最後結算。畫面照這個播，計時器也照這個等
  function cpTimes(guns, homer) { var gun = 9600, h = gun + guns * 950, end = h + (homer ? 1700 : 0) + 200; return { lane: [600, 2800, 5800], back: 9000, gun: gun, homer: h, end: end, all: end + 5200 }; }
  var CP_SPECIAL = { dragon: { n: "一條龍", pts: 13, rank: 4 }, flush3: { n: "三同花", pts: 3, rank: 3 }, straight3: { n: "三順子", pts: 3, rank: 2 }, pairs6: { n: "六對半", pts: 3, rank: 1 } };
  function cpBonus(lane, e) {
    if (lane === 0) return e[0] === 3 ? 3 : 1;
    if (lane === 1) return e[0] === 8 ? 10 : e[0] === 7 ? 8 : e[0] === 6 ? 2 : 1;
    return e[0] === 8 ? 5 : e[0] === 7 ? 4 : 1;
  }
  function cpValid(a) { var h = eval3(a.head), m = eval5(a.mid), t = eval5(a.tail); return pkcmp(h, m) <= 0 && pkcmp(m, t) <= 0; }
  function cpIsStraight3(cards) { var rs = cards.map(pkr).sort(function (a, b) { return a - b; }); return (rs[2] - rs[0] === 2 && rs[0] !== rs[1] && rs[1] !== rs[2]) || rs.join() === "2,3,14"; }
  function cpSpecial(hand, a) {
    var ranks = {}; hand.forEach(function (c) { ranks[cr(c)] = (ranks[cr(c)] || 0) + 1; });
    if (Object.keys(ranks).length === 13) return "dragon";
    if (a) {
      var fl = function (cards) { return cards.every(function (c) { return cs(c) === cs(cards[0]); }); };
      if (fl(a.head) && fl(a.mid) && fl(a.tail)) return "flush3";
      if (cpIsStraight3(a.head) && eval5(a.mid)[0] === 4 && eval5(a.tail)[0] === 4) return "straight3";
    }
    var pairs = 0; Object.keys(ranks).forEach(function (r) { pairs += Math.floor(ranks[r] / 2); });
    if (pairs === 6) return "pairs6";
    return null;
  }
  // 自動排牌：把所有合法排法都試一次，挑分數最高的
  function cpAuto(hand) {
    var n = hand.length, idx = hand.map(function (c, i) { return i; }), best = null, bestV = -1e9;
    var v5 = function (e) { return e[0] * 20 + (e[1] || 0) + (e[2] || 0) / 20; };
    var five = {}, three = {}, maskOf = function (ix) { return ix.reduce(function (m, i) { return m | (1 << i); }, 0); };
    var fives = combos(idx, 5).map(function (ix) { var m = maskOf(ix); five[m] = eval5(ix.map(function (i) { return hand[i]; })); return m; });
    combos(idx, 3).forEach(function (ix) { three[maskOf(ix)] = eval3(ix.map(function (i) { return hand[i]; })); });
    var all = (1 << n) - 1;
    fives.forEach(function (tm) {
      var te = five[tm];
      fives.forEach(function (mm) {
        if (mm & tm || mm < 0) return;
        var me = five[mm];
        if (pkcmp(me, te) > 0) return;
        var hm = all & ~tm & ~mm, he = three[hm];
        if (!he || pkcmp(he, me) > 0) return;
        var val = v5(te) + v5(me) * 1.35 + (he[0] * 22 + he[1] * 1.6 + (he[2] || 0) / 10) * 1.2 + cpBonus(0, he) + cpBonus(1, me) + cpBonus(2, te);
        if (val > bestV) { bestV = val; best = [hm, mm, tm]; }
      });
    });
    if (!best) return null;
    var pick3 = function (m) { return idx.filter(function (i) { return m & (1 << i); }).map(function (i) { return hand[i]; }); };
    return { head: pick3(best[0]), mid: pick3(best[1]), tail: pick3(best[2]) };
  }
  Room.modes.chinese = {
    name: "十三支", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.seats = makeSeats(room, 2, 4, "十三支");
      ms.score = {}; ms.seats.forEach(function (id) { ms.score[id] = 0; });
      ms.rounds = Math.max(1, Math.min(20, Number(room.settings.questions) || 5));
      ms.round = 0;
      room.addLog("十三支開始。共 " + ms.rounds + " 局");
      bannerOf(room, "十三支", "將手牌排成頭道 3 張、中道 5 張、尾道 5 張，尾道 ≥ 中道 ≥ 頭道。");
      this.deal(room);
    },
    deal: function (room) {
      var ms = room.ms, d = shuffle(deck52());
      ms.round++; room.qIdx = ms.round;
      ms.hands = {}; ms.arr = {}; ms.suggest = {}; ms.result = null;
      ms.seats.forEach(function (id, i) { ms.hands[id] = d.slice(i * 13, i * 13 + 13).sort(function (a, b) { return pkr(a) - pkr(b) || SUITS.indexOf(cs(a)) - SUITS.indexOf(cs(b)); }); });
      ms.step = "arrange";
      var self = this;
      // 電腦也要花時間排，不會一發牌就全部排好
      ms.seats.forEach(function (id) { if (isBot(id)) room.later(room.think("plan"), "cp_bot", { id: id, n: ms.round }); });
      say(room, "第 " + ms.round + " 局：請排牌");
      room.setTimer(CP.arrange * 1000, "p_arrange");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (ms.step !== "arrange") fail("目前無法排牌");
      if (a === "auto") { ms.suggest[pid] = cpAuto(ms.hands[pid]); return; }
      if (a === "unsubmit") { delete ms.arr[pid]; return; }
      if (a !== "submit") fail("無效的操作");
      var arr = { head: listOf(d.head), mid: listOf(d.mid), tail: listOf(d.tail) };
      if (arr.head.length !== 3 || arr.mid.length !== 5 || arr.tail.length !== 5) fail("頭道 3 張、中道 5 張、尾道 5 張");
      if (!hasAll(ms.hands[pid], arr.head.concat(arr.mid, arr.tail))) fail("須使用你手牌中的 13 張牌");
      if (!cpValid(arr)) fail("倒水，須符合尾道 ≥ 中道 ≥ 頭道");
      ms.arr[pid] = arr;
      say(room, seatName(room, pid) + " 已排好牌");
      if (ms.seats.every(function (id) { return ms.arr[id]; })) this.reveal(room);
    },
    later: function (room, kind, d) {
      var ms = room.ms;
      if (kind !== "cp_bot" || ms.step !== "arrange" || ms.round !== d.n || ms.arr[d.id]) return;
      ms.arr[d.id] = cpAuto(ms.hands[d.id]);
      say(room, seatName(room, d.id) + " 已排好牌");
      if (ms.seats.every(function (id) { return ms.arr[id]; })) this.reveal(room);
    },
    reveal: function (room) {
      var ms = room.ms, self = this, n = ms.seats.length;
      ms.seats.forEach(function (id) { if (!ms.arr[id]) ms.arr[id] = ms.suggest[id] && cpValid(ms.suggest[id]) ? ms.suggest[id] : cpAuto(ms.hands[id]); });
      var info = {}, pair = {}, delta = {};
      ms.seats.forEach(function (id) {
        var a = ms.arr[id];
        info[id] = { arr: a, e: [eval3(a.head), eval5(a.mid), eval5(a.tail)], special: cpSpecial(ms.hands[id], a) };
        delta[id] = 0;
      });
      var guns = {};
      ms.seats.forEach(function (x, i) {
        ms.seats.forEach(function (y, j) {
          if (j <= i) return;
          var X = info[x], Y = info[y], pts = 0, lanes = [0, 0, 0], gun = null;
          if (X.special || Y.special) {
            var rx = X.special ? CP_SPECIAL[X.special].rank : 0, ry = Y.special ? CP_SPECIAL[Y.special].rank : 0;
            pts = rx > ry ? CP_SPECIAL[X.special].pts : ry > rx ? -CP_SPECIAL[Y.special].pts : 0;
          } else {
            for (var L = 0; L < 3; L++) {
              var c = pkcmp(X.e[L], Y.e[L]);
              lanes[L] = c > 0 ? cpBonus(L, X.e[L]) : c < 0 ? -cpBonus(L, Y.e[L]) : 0;
            }
            pts = lanes[0] + lanes[1] + lanes[2];
            if (lanes.every(function (v) { return v > 0; })) { pts *= 2; gun = x; }
            else if (lanes.every(function (v) { return v < 0; })) { pts *= 2; gun = y; }
          }
          pair[x + "|" + y] = { a: x, b: y, lanes: lanes, pts: pts, gun: gun };
          if (gun) guns[gun] = (guns[gun] || 0) + 1;
        });
      });
      var homerun = n >= 3 ? ms.seats.filter(function (id) { return guns[id] === n - 1; })[0] || null : null;
      Object.keys(pair).forEach(function (k) {
        var p = pair[k];
        if (homerun && (p.a === homerun || p.b === homerun)) p.pts *= 2;
        delta[p.a] += p.pts; delta[p.b] -= p.pts;
      });
      ms.seats.forEach(function (id) { ms.score[id] += delta[id]; });
      ms.result = { info: info, pair: pair, delta: delta, homerun: homerun, times: cpTimes(Object.keys(pair).filter(function (k) { return pair[k].gun; }).length, homerun) };
      say(room, "亮牌" + ms.seats.map(function (id) { return seatName(room, id) + (delta[id] >= 0 ? " +" : " ") + delta[id]; }).join("、") + (homerun ? "。" + seatName(room, homerun) + " 全壘打" : ""));
      syncScores(room);
      ms.step = "reveal";
      room.setTimer(ms.result.times.all, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_arrange" && ms.step === "arrange") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") {
        if (ms.round >= ms.rounds) return endGame(room, "分");
        return this.deal(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, v = baseView(room, ms);
      v.kind = "chinese"; v.step = ms.step; v.hand = ms.hands[pid] || [];
      v.mine = ms.arr[pid] || null; v.suggest = ms.suggest[pid] || null;
      v.ready = {}; ms.seats.forEach(function (id) { v.ready[id] = !!ms.arr[id]; });
      v.special = ms.hands[pid] ? cpSpecial(ms.hands[pid], v.mine) : null;
      v.specials = CP_SPECIAL; v.cats = PK_CAT;
      if (ms.result) {
        var R = ms.result, out = {};
        Object.keys(R.info).forEach(function (id) { var I = R.info[id]; out[id] = { arr: I.arr, cats: [I.e[0][0], I.e[1][0], I.e[2][0]], special: I.special }; });
        v.result = { info: out, pair: R.pair, delta: R.delta, homerun: R.homerun, times: R.times };
      }
      v.progress = "第 " + ms.round + " / " + ms.rounds + " 局";
      return v;
    },
  };

  // ═════════ 德州撲克 ═════════
  // 每人 1000 籌碼，盲注 10／20。兩張底牌＋五張公牌組最好的五張。
  // 下注圈：翻牌前、翻牌、轉牌、河牌；可以棄牌、過牌、跟注、加注、全下。設定的手數打完或只剩一人有籌碼就結束。
  var HD = { turn: 30, show: 9, chips: 1000, sb: 10, bb: 20 };
  var HD_STAGE = ["翻牌前", "翻牌", "轉牌", "河牌"];
  // 組成牌型的關鍵牌（一對就是那兩張，不含湊數的單張）
  function hdKey(m) {
    if (m.e[0] >= 4 && m.e[0] !== 7) return m.cards;
    var n = m.e[0] === 2 ? 2 : 1, rs = m.e.slice(1, 1 + n); return m.cards.filter(function (c) { return rs.indexOf(pkr(c)) >= 0; });
  }
  function hdPre(h) { // 翻牌前的牌力 0～1
    var a = pkr(h[0]), b = pkr(h[1]), hi = Math.max(a, b), lo = Math.min(a, b);
    var s = (hi + lo) / 28 * 0.55 + (a === b ? 0.35 + hi / 60 : 0) + (cs(h[0]) === cs(h[1]) ? 0.06 : 0) + (hi - lo === 1 ? 0.04 : 0);
    return Math.min(1, s);
  }
  Room.modes.holdem = {
    name: "德州撲克", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.seats = makeSeats(room, 2, 8, "德州撲克");
      ms.score = {}; ms.seats.forEach(function (id) { ms.score[id] = HD.chips; });
      ms.rounds = Math.max(1, Math.min(50, Number(room.settings.questions) || 15));
      ms.round = 0; ms.dealer = ms.seats[ms.seats.length - 1];
      room.addLog("德州撲克開始。每人 " + HD.chips + " 籌碼，盲注 " + HD.sb + "／" + HD.bb + "，共 " + ms.rounds + " 手");
      bannerOf(room, "德州撲克", "以 2 張底牌與 5 張公牌組成最大的 5 張牌型。");
      this.deal(room);
    },
    live: function (ms) { return ms.seats.filter(function (id) { return ms.score[id] > 0; }); },
    deal: function (room) {
      var ms = room.ms, live = this.live(ms), self = this;
      if (live.length < 2 || ms.round >= ms.rounds) return endGame(room, "籌碼");
      ms.round++; room.qIdx = ms.round;
      var d = shuffle(deck52());
      do { ms.dealer = nextSeat(ms, ms.dealer); } while (ms.score[ms.dealer] <= 0);
      ms.inHand = live.slice();
      ms.hands = {}; ms.bet = {}; ms.total = {}; ms.folded = {}; ms.allin = {}; ms.acted = {}; ms.acts = {}; ms.stay = {};
      ms.inHand.forEach(function (id) { ms.hands[id] = [d.pop(), d.pop()]; ms.bet[id] = 0; ms.total[id] = 0; });
      ms.deck = d; ms.board = []; ms.stage = 0; ms.show = null;
      var order = this.order(ms, ms.dealer);
      var sb = ms.inHand.length === 2 ? ms.dealer : order[0], bb = ms.inHand.length === 2 ? order[0] : order[1];
      this.put(ms, sb, Math.min(HD.sb, ms.score[sb])); this.put(ms, bb, Math.min(HD.bb, ms.score[bb]));
      ms.curBet = HD.bb; ms.minRaise = HD.bb;
      ms.sbId = sb; ms.bbId = bb;
      say(room, "第 " + ms.round + " 手：" + seatName(room, ms.dealer) + " 為莊家位，" + seatName(room, sb) + " 小盲，" + seatName(room, bb) + " 大盲");
      ms.step = "bet";
      this.setTurn(room, this.nextActor(ms, bb));
    },
    order: function (ms, from) { var out = [], id = from; for (var i = 0; i < ms.seats.length; i++) { id = nextSeat(ms, id); if (ms.inHand.indexOf(id) >= 0) out.push(id); } return out; },
    put: function (ms, id, n) { n = Math.min(n, ms.score[id]); ms.score[id] -= n; ms.bet[id] += n; ms.total[id] += n; if (!ms.score[id]) ms.allin[id] = true; return n; },
    canAct: function (ms, id) { return ms.inHand.indexOf(id) >= 0 && !ms.folded[id] && !ms.allin[id]; },
    nextActor: function (ms, from) { var o = this.order(ms, from); for (var i = 0; i < o.length; i++) if (this.canAct(ms, o[i])) return o[i]; return null; },
    active: function (ms) { return ms.inHand.filter(function (id) { return !ms.folded[id]; }); },
    setTurn: function (room, id) { var ms = room.ms; ms.turn = id; var me = this; turnTimer(room, id, HD.turn, ms.seats.some(function (p) { return !isBot(p) && me.canAct(ms, p); }) ? "card" : "idle"); }, // 真人都棄牌了就快一點
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (ms.step !== "bet" || pid !== ms.turn) fail("尚未輪到你");
      var need = ms.curBet - ms.bet[pid];
      if (a === "fold") { ms.folded[pid] = true; say(room, seatName(room, pid) + " 棄牌"); }
      else if (a === "check") { if (need > 0) fail("須跟注 " + need + " 才能繼續"); say(room, seatName(room, pid) + " 過牌"); }
      else if (a === "call") { if (need <= 0) fail("無須跟注，可以過牌"); var paid = this.put(ms, pid, need); say(room, seatName(room, pid) + (ms.allin[pid] ? " 全下跟注 " : " 跟注 ") + paid); }
      else if (a === "raise" || a === "allin") {
        var to = a === "allin" ? ms.bet[pid] + ms.score[pid] : Math.floor(Number(d.to));
        var max = ms.bet[pid] + ms.score[pid];
        if (!(to > ms.curBet)) fail("加注須多於目前的 " + ms.curBet);
        if (to > max) fail("籌碼不足");
        if (to < ms.curBet + ms.minRaise && to < max) fail("最少須加注到 " + (ms.curBet + ms.minRaise));
        var raiseBy = to - ms.curBet;
        this.put(ms, pid, to - ms.bet[pid]);
        if (raiseBy >= ms.minRaise) { ms.minRaise = raiseBy; ms.acted = {}; }
        ms.curBet = to;
        say(room, seatName(room, pid) + (ms.allin[pid] ? " 全下，加注到 " : " 加注到 ") + to);
      } else fail("無效的操作");
      ms.acts[pid] = ms.allin[pid] ? "allin" : a; mark(room, { by: pid, a: ms.acts[pid], to: ms.bet[pid] });
      ms.acted[pid] = true;
      this.afterAction(room, pid);
    },
    afterAction: function (room, pid) {
      var ms = room.ms, self = this, act = this.active(ms);
      if (act.length === 1) return this.award(room, [{ amount: this.potTotal(ms), ids: act }], false);
      var pending = act.filter(function (id) { return self.canAct(ms, id) && (!ms.acted[id] || ms.bet[id] < ms.curBet); });
      if (pending.length) return this.setTurn(room, this.firstPending(ms, pid, pending));
      this.nextStage(room);
    },
    firstPending: function (ms, from, pending) { var o = this.order(ms, from); return o.filter(function (id) { return pending.indexOf(id) >= 0; })[0]; },
    potTotal: function (ms) { return ms.inHand.reduce(function (t, id) { return t + ms.total[id]; }, 0); },
    nextStage: function (room) {
      var ms = room.ms, self = this;
      ms.inHand.forEach(function (id) { ms.bet[id] = 0; });
      ms.curBet = 0; ms.minRaise = HD.bb; ms.acted = {}; ms.acts = {};
      var canBet = this.active(ms).filter(function (id) { return self.canAct(ms, id); });
      if (ms.stage === 3) return this.showdown(room);
      ms.stage++;
      if (ms.stage === 1) ms.board.push(ms.deck.pop(), ms.deck.pop(), ms.deck.pop()); else ms.board.push(ms.deck.pop());
      say(room, HD_STAGE[ms.stage] + "：" + ms.board.map(ctxt).join(" "));
      if (canBet.length < 2) return this.nextStage(room);
      this.setTurn(room, this.nextActor(ms, ms.dealer));
    },
    showdown: function (room) {
      var ms = room.ms, self = this, act = this.active(ms);
      var levels = Object.keys(ms.total).map(function (id) { return ms.total[id]; }).filter(function (x, i, a) { return x > 0 && a.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
      var pots = [], prev = 0;
      levels.forEach(function (lv) {
        var amount = 0;
        ms.inHand.forEach(function (id) { amount += Math.max(0, Math.min(ms.total[id], lv) - prev); });
        var ids = act.filter(function (id) { return ms.total[id] >= lv; });
        if (amount) { if (ids.length) pots.push({ amount: amount, ids: ids }); else if (pots.length) pots[pots.length - 1].amount += amount; }
        prev = lv;
      });
      this.award(room, pots, true);
    },
    award: function (room, pots, show) {
      var ms = room.ms, self = this, best = {}, won = {};
      if (show) this.active(ms).forEach(function (id) { best[id] = best7(ms.hands[id].concat(ms.board)); });
      pots.forEach(function (p) {
        var win = p.ids;
        if (show && p.ids.length > 1) {
          var top = p.ids.slice().sort(function (a, b) { return pkcmp(best[b].e, best[a].e); })[0];
          win = p.ids.filter(function (id) { return pkcmp(best[id].e, best[top].e) === 0; });
        }
        var share = Math.floor(p.amount / win.length), rest = p.amount - share * win.length;
        win.forEach(function (id, i) { var g = share + (i < rest ? 1 : 0); ms.score[id] += g; won[id] = (won[id] || 0) + g; });
      });
      var hands = {};
      if (show) Object.keys(best).forEach(function (id) { hands[id] = { cards: ms.hands[id], best: best[id].e[0] ? hdKey(best[id]) : best[id].cards.filter(function (c) { return pkr(c) === best[id].e[1]; }), cat: PK_CAT[best[id].e[0]], k: best[id].e[0] }; });
      ms.show = { won: won, hands: hands, board: ms.board.slice() }; ms.turn = null;
      say(room, Object.keys(won).map(function (id) { return seatName(room, id) + " 贏得 " + won[id] + (show && hands[id] ? "（" + hands[id].cat + "）" : ""); }).join("、"));
      syncScores(room);
      ms.step = "show";
      room.setTimer(HD.show * 1000, "p_next");
    },
    // 電腦：依牌力決定加注、跟注或棄牌，帶一點隨機
    botMove: function (room) {
      var ms = room.ms, id = ms.turn, need = ms.curBet - ms.bet[id], pot = this.potTotal(ms);
      var s = ms.board.length ? (function () { var e = best7(ms.hands[id].concat(ms.board)).e; return Math.min(1, e[0] * 0.17 + (e[1] || 0) / 60); })() : hdPre(ms.hands[id]);
      s += (Math.random() - 0.5) * 0.15;
      var odds = need / Math.max(1, pot + need);
      if (s > 0.72 && ms.score[id] > need) {
        var to = Math.min(ms.bet[id] + ms.score[id], ms.curBet + Math.max(ms.minRaise, Math.floor(pot * (0.5 + Math.random() * 0.5))));
        if (to >= ms.curBet + ms.minRaise || to === ms.bet[id] + ms.score[id]) return this.act(room, id, "raise", { to: to });
      }
      if (need <= 0) return this.act(room, id, "check", {});
      if (s > odds + 0.18 || need <= HD.bb && s > 0.3) return this.act(room, id, "call", {});
      return this.act(room, id, "fold", {});
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_next" && ms.step === "show") return this.deal(room);
      if (ms.step !== "bet") return;
      if (kind === "p_bot" && isBot(ms.turn)) return this.botMove(room);
      if (kind === "p_turn") return this.act(room, ms.turn, ms.curBet - ms.bet[ms.turn] > 0 ? "fold" : "check", {});
    },
    view: function (room, pid) {
      var ms = room.ms, v = baseView(room, ms);
      v.kind = "holdem"; v.step = ms.step; v.turn = ms.turn; v.board = ms.board || []; v.stage = HD_STAGE[ms.stage || 0];
      v.hand = ms.hands && ms.hands[pid] ? ms.hands[pid] : [];
      v.bet = ms.bet || {}; v.folded = ms.folded || {}; v.allin = ms.allin || {}; v.inHand = ms.inHand || [];
      v.dealer = ms.dealer; v.sb = ms.sbId; v.bb = ms.bbId; v.pot = ms.inHand ? this.potTotal(ms) : 0;
      v.curBet = ms.curBet; v.minRaise = ms.minRaise; v.bigBlind = HD.bb;
      v.need = ms.bet && ms.bet[pid] !== undefined ? ms.curBet - ms.bet[pid] : 0;
      v.myBet = ms.bet && ms.bet[pid] || 0; v.chips = ms.score[pid] || 0;
      v.show = ms.show;
      if (v.hand.length && ms.board && ms.board.length >= 3) { var mb = best7(v.hand.concat(ms.board)); v.myBest = PK_CAT[mb.e[0]]; v.myUse = mb.e[0] ? hdKey(mb) : []; } // myUse：組成牌型的那幾張
      v.acts = ms.acts || {};
      v.progress = "第 " + ms.round + " / " + ms.rounds + " 手";
      return v;
    },
  };

  // ═════════ 莊家遊戲（21 點、10 點半）共用 ═════════
  // 莊家可以是電腦，或玩家輪流當。每人 1000 籌碼；電腦莊家的錢無限。
  var BK = { bet: 25, turn: 25, bank: 25, show: 8, chips: 1000, bets: [10, 20, 50, 100, 200] };
  function bankGame(spec) {
    return {
      name: spec.name, minPlayers: 1, needsSongs: false,
      start: function (room) {
        var ms = room.ms;
        ms.seats = shuffle(room.players.map(function (p) { return p.id; }));
        if (ms.seats.length > 7) fail(spec.name + "最多 7 位玩家");
        ms.botNames = {};
        ms.mode = room.settings.banker === "rotate" && ms.seats.length >= 2 ? "rotate" : "cpu";
        ms.score = {}; ms.seats.forEach(function (id) { ms.score[id] = BK.chips; });
        ms.rounds = Math.max(1, Math.min(30, Number(room.settings.questions) || 8));
        ms.round = 0; ms.bankIdx = -1;
        room.addLog(spec.name + "開始。每人 " + BK.chips + " 籌碼，" + (ms.mode === "cpu" ? "由電腦擔任莊家" : "由玩家輪流擔任莊家") + "，共 " + ms.rounds + " 局" + (room.settings.banker === "rotate" && ms.mode === "cpu" ? "（只有 1 位玩家，改由電腦擔任莊家）" : ""));
        bannerOf(room, spec.name, spec.banner);
        this.newRound(room);
      },
      bankName: function (room) { return room.ms.banker === "cpu" ? "🤖莊家" : seatName(room, room.ms.banker); },
      newRound: function (room) {
        var ms = room.ms, self = this;
        if (ms.round >= ms.rounds) return endGame(room, "籌碼");
        if (ms.mode === "rotate") { ms.bankIdx = (ms.bankIdx + 1) % ms.seats.length; ms.banker = ms.seats[ms.bankIdx]; } else ms.banker = "cpu";
        ms.players = ms.seats.filter(function (id) { return id !== ms.banker && ms.score[id] > 0; });
        if (!ms.players.length) return endGame(room, "籌碼");
        ms.round++; room.qIdx = ms.round;
        ms.deck = shuffle(deck52().concat(deck52()));
        ms.hands = {}; ms.bets = {}; ms.done = {}; ms.doubled = {}; ms.result = null; ms.bankHand = []; ms.bankOpen = false;
        say(room, "第 " + ms.round + " 局，" + (ms.banker === "cpu" ? "電腦當莊家" : "莊家為 " + this.bankName(room)));
        if (spec.cardFirst) { this.dealOne(ms); ms.step = "bet"; }
        else ms.step = "bet";
        room.setTimer(BK.bet * 1000, "p_bet");
      },
      dealOne: function (ms) { ms.players.forEach(function (id) { ms.hands[id] = [ms.deck.pop()]; }); ms.bankHand = [ms.deck.pop()]; },
      act: function (room, pid, a, d) {
        var ms = room.ms, self = this;
        if (a === "bet") {
          if (ms.step !== "bet" || ms.players.indexOf(pid) < 0) fail("目前無法下注");
          var n = Math.floor(Number(d.amount));
          if (BK.bets.indexOf(n) < 0) fail("請選擇下注金額");
          if (n > ms.score[pid]) fail("籌碼不足");
          ms.bets[pid] = n;
          if (ms.players.every(function (id) { return ms.bets[id]; })) return this.startPlay(room);
          return;
        }
        if (ms.step === "play") {
          if (pid !== ms.turn) fail("尚未輪到你");
          return this.playerMove(room, pid, a);
        }
        if (ms.step === "bank") {
          if (pid !== ms.banker) fail("尚未輪到你");
          if (a === "hit") { ms.bankHand.push(ms.deck.pop()); var v = spec.value(ms.bankHand); say(room, "莊家" + (ms.banker === "cpu" ? "" : " " + this.bankName(room) + " ") + "要牌：" + ctxt(ms.bankHand[ms.bankHand.length - 1])); if (v.bust || v.stop) return this.settle(room); return room.setTimer(BK.bank * 1000, "p_bank"); }
          if (a === "stand") return this.settle(room);
        }
        fail("無效的操作");
      },
      startPlay: function (room) {
        var ms = room.ms;
        ms.players.forEach(function (id) { if (!ms.bets[id]) ms.bets[id] = Math.min(BK.bets[0], ms.score[id]); });
        if (!spec.cardFirst) { ms.players.forEach(function (id) { ms.hands[id] = [ms.deck.pop(), ms.deck.pop()]; }); ms.bankHand = [ms.deck.pop(), ms.deck.pop()]; }
        say(room, "下注完成，開始要牌");
        ms.step = "play"; ms.qi = -1;
        this.nextPlayer(room);
      },
      nextPlayer: function (room) {
        var ms = room.ms;
        while (++ms.qi < ms.players.length) {
          var id = ms.players[ms.qi], v = spec.value(ms.hands[id]);
          if (v.stop) { ms.done[id] = true; continue; }
          ms.turn = id;
          return room.setTimer(BK.turn * 1000, "p_turn");
        }
        ms.turn = null;
        this.bankTurn(room);
      },
      playerMove: function (room, pid, a) {
        var ms = room.ms, h = ms.hands[pid];
        if (a === "hit") {
          h.push(ms.deck.pop());
          var v = spec.value(h); mark(room, { by: pid, a: v.bust ? "bust" : "hit" });
          say(room, seatName(room, pid) + " 要牌" + (spec.hideFirst ? "" : "：" + ctxt(h[h.length - 1])) + (v.bust ? "，爆牌" : ""));
          if (v.bust || v.stop) { ms.done[pid] = true; return this.nextPlayer(room); }
          return room.setTimer(BK.turn * 1000, "p_turn");
        }
        if (a === "double" && spec.canDouble) {
          if (h.length !== 2) fail("只有持有 2 張牌時可以加倍");
          if (ms.score[pid] < ms.bets[pid] * 2) fail("籌碼不足，無法加倍");
          ms.bets[pid] *= 2; ms.doubled[pid] = true;
          h.push(ms.deck.pop()); mark(room, { by: pid, a: spec.value(h).bust ? "bust" : "double" });
          say(room, seatName(room, pid) + " 加倍，再抽取 1 張：" + ctxt(h[2]));
          ms.done[pid] = true; return this.nextPlayer(room);
        }
        if (a === "stand") { ms.done[pid] = true; mark(room, { by: pid, a: "stand" }); say(room, seatName(room, pid) + " 停牌"); return this.nextPlayer(room); }
        fail("無效的操作");
      },
      bankTurn: function (room) {
        var ms = room.ms;
        ms.bankOpen = true;
        var alive = ms.players.filter(function (id) { return !spec.value(ms.hands[id]).bust; });
        if (!alive.length) { say(room, "所有閒家都爆牌，莊家無須要牌"); return this.settle(room); }
        ms.step = "bank";
        if (ms.banker === "cpu") { // 先翻開底牌，再一張一張補
          say(room, "莊家翻牌：" + ms.bankHand.map(ctxt).join(" "));
          return room.setTimer(room.think("small"), "p_bot");
        }
        if (spec.value(ms.bankHand).stop) return this.settle(room);
        room.setTimer(BK.bank * 1000, "p_bank");
      },
      settle: function (room) {
        var ms = room.ms, self = this, b = spec.value(ms.bankHand), res = {}, bankDelta = 0;
        ms.players.forEach(function (id) {
          var p = spec.value(ms.hands[id]), out = spec.compare(p, b, ms.hands[id], ms.bankHand), delta = Math.floor(out.mult * ms.bets[id]);
          ms.score[id] += delta; bankDelta -= delta;
          res[id] = { delta: delta, label: out.label, me: p.label, bet: ms.bets[id], bj: !!p.bj, rank: p.rank || 0, bust: p.bust };
        });
        if (ms.banker !== "cpu") ms.score[ms.banker] += bankDelta;
        ms.result = { res: res, bank: b.label, bankDelta: bankDelta };
        ms.bankOpen = true;
        say(room, "結算（莊家 " + b.label + "）：" + ms.players.map(function (id) { return seatName(room, id) + (res[id].delta >= 0 ? " +" : " ") + res[id].delta; }).join("、"));
        syncScores(room);
        ms.step = "settle";
        room.setTimer(BK.show * 1000, "p_next");
      },
      timer: function (room, kind) {
        var ms = room.ms;
        if (kind === "p_bet" && ms.step === "bet") return this.startPlay(room);
        if (kind === "p_turn" && ms.step === "play") return this.playerMove(room, ms.turn, "stand");
        if (kind === "p_bank" && ms.step === "bank") return this.settle(room);
        if (kind === "p_bot" && ms.step === "bank" && ms.banker === "cpu") {
          if (!spec.cpuHit(ms.bankHand)) return this.settle(room);
          ms.bankHand.push(ms.deck.pop());
          say(room, "莊家補 1 張：" + ctxt(ms.bankHand[ms.bankHand.length - 1]));
          return room.setTimer(room.think("small"), "p_bot");
        }
        if (kind === "p_next" && ms.step === "settle") return this.newRound(room);
      },
      view: function (room, pid) {
        var ms = room.ms, v = baseView(room, ms), hands = {}, open = ms.step === "settle";
        (ms.players || []).forEach(function (id) {
          var h = ms.hands[id] || [];
          hands[id] = spec.hideFirst && !open && id !== pid ? h.map(function (c, i) { return i === 0 ? "back" : c; }) : h;
        });
        var bh = ms.bankHand || [];
        var bankVisible = ms.bankOpen || pid === ms.banker;
        v.kind = spec.kind; v.step = ms.step; v.turn = ms.turn; v.mode = ms.mode; v.banker = ms.banker; v.bankName = this.bankName(room);
        v.players = ms.players || []; v.hands = hands; v.bets = ms.bets || {}; v.done = ms.done || {};
        v.bankHand = bankVisible ? bh : bh.map(function (c, i) { return (spec.hideFirst ? i === 0 : i === 1) ? "back" : c; });
        v.betOptions = BK.bets; v.chips = ms.score[pid] || 0;
        v.my = ms.hands && ms.hands[pid] ? spec.value(ms.hands[pid]) : null;
        v.bankValue = bankVisible && bh.length ? spec.value(bh) : null; v.vals = {}; // 每個人面前牌的點數（有暗牌的不顯示）
        v.players.forEach(function (id) { var h = hands[id]; if (h.length && h.indexOf("back") < 0) v.vals[id] = spec.value(h); });
        v.canDouble = !!spec.canDouble && ms.step === "play" && ms.turn === pid && ms.hands[pid].length === 2 && ms.score[pid] >= ms.bets[pid] * 2;
        v.result = ms.result;
        v.progress = "第 " + ms.round + " / " + ms.rounds + " 局";
        return v;
      },
    };
  }

  // ═════════ 21 點 ═════════
  // A 算 1 或 11，J/Q/K 算 10。兩張就 21 點是黑傑克，賠 1.5 倍。超過 21 點就爆。
  // 前兩張可以加倍（下注加倍、只再拿一張）。電腦莊家補到 17 點以上才停。
  function bjValue(h) {
    var t = 0, aces = 0;
    h.forEach(function (c) { var r = cr(c); t += r === 1 ? 1 : Math.min(10, r); if (r === 1) aces++; });
    var soft = aces && t + 10 <= 21; if (soft) t += 10;
    var bj = h.length === 2 && t === 21;
    return { pts: t, soft: !!soft, bust: t > 21, bj: bj, stop: t >= 21, label: t > 21 ? "爆牌（" + t + "）" : bj ? "黑傑克" : t + " 點" };
  }
  Room.modes.blackjack = bankGame({
    name: "21 點", kind: "blackjack", banner: "點數盡量接近 21 點但不可爆牌，起始 2 張牌即為 21 點稱為黑傑克。", canDouble: true,
    value: bjValue,
    cpuHit: function (h) { return bjValue(h).pts < 17; },
    compare: function (p, b) {
      if (p.bust) return { mult: -1, label: "爆牌，輸" };
      if (p.bj && !b.bj) return { mult: 1.5, label: "黑傑克，贏 1.5 倍" };
      if (b.bj && !p.bj) return { mult: -1, label: "莊家黑傑克，輸" };
      if (b.bust) return { mult: 1, label: "莊家爆牌，贏" };
      if (p.pts > b.pts) return { mult: 1, label: "贏" };
      if (p.pts < b.pts) return { mult: -1, label: "輸" };
      return { mult: 0, label: "平手，退回賭注" };
    },
  });

  // ═════════ 10 點半 ═════════
  // A=1、2～10 照點數、J/Q/K 算半點。超過 10.5 就爆。第一張是暗牌，只有自己看得到。
  // 牌型：人五小（五張都是 J/Q/K）賠 5 倍、五小（五張沒爆）賠 3 倍、十點半賠 2 倍。平手算莊家贏。
  function thValue(h) {
    var t = 0; h.forEach(function (c) { var r = cr(c); t += r >= 11 ? 0.5 : r; });
    var bust = t > 10.5, five = h.length >= 5 && !bust, face5 = five && h.every(function (c) { return cr(c) >= 11; });
    var rank = bust ? 0 : face5 ? 4 : five ? 3 : t === 10.5 ? 2 : 1;
    var label = bust ? "爆牌（" + t + "）" : face5 ? "人五小" : five ? "五小" : t === 10.5 ? "十點半" : t + " 點";
    return { pts: t, bust: bust, rank: rank, mult: [0, 1, 2, 3, 5][rank], stop: bust || five || t === 10.5, label: label };
  }
  Room.modes.tenhalf = bankGame({
    name: "10 點半", kind: "tenhalf", banner: "點數盡量接近十點半但不可爆牌，J、Q、K 算半點。", cardFirst: true, hideFirst: true,
    value: thValue,
    cpuHit: function (h) { var v = thValue(h); return !v.stop && v.pts < 8; },
    compare: function (p, b) {
      if (p.bust) return { mult: -1, label: "爆牌，輸" };
      if (b.bust) return { mult: p.mult, label: "莊家爆牌，贏" + (p.mult > 1 ? " " + p.mult + " 倍" : "") };
      if (p.rank > b.rank) return { mult: p.mult, label: (p.rank > 1 ? p.label + "，贏 " + p.mult + " 倍" : "贏") };
      if (p.rank === 1 && b.rank === 1 && p.pts > b.pts) return { mult: 1, label: "贏" };
      return { mult: -1, label: p.rank === b.rank && (p.rank > 1 || p.pts === b.pts) ? "平手由莊家獲勝" : "輸" };
    },
  });

  var EXPORTS = { deck52: deck52, b2type: b2type, b2beats: b2beats, b2all: b2all, b2sort: b2sort, b2val: b2val, combos: combos, fsPts: fsPts, fsMatch: fsMatch, listOf: listOf, eval5: eval5, eval3: eval3, pkcmp: pkcmp, best7: best7, cpAuto: cpAuto, cpValid: cpValid, cpSpecial: cpSpecial, bjValue: bjValue, thValue: thValue };
  if (typeof module !== "undefined") module.exports = EXPORTS;
  if (typeof window !== "undefined") window.MK_CARDS = EXPORTS;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
