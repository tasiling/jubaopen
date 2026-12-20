// 娛樂聚寶盆：桌遊（出包魔法師、13道線索、詐賭巫師、古堡庸醫、幽靈筆跡）
// 規則參考各遊戲的公開規則說明；卡牌名稱、數值與題庫是這裡自己設計的版本。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, pick = E.pick, fail = E.fail;

  // ═════════ 共用 ═════════
  function nm(room, id) { var p = room.player(id); return p ? p.name : "?"; }
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  function say(room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); }
  function listOf(v) {
    if (v == null || v === "") return [];
    if (Array.isArray(v)) return v.slice();
    if (typeof v === "object") return Object.keys(v).sort(function (a, b) { return a - b; }).map(function (k) { return v[k]; });
    return String(v).split(",").filter(function (x) { return x !== ""; });
  }
  function cleanText(t, max) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max); }
  function die3() { return 1 + Math.floor(Math.random() * 3); }
  function seatAfter(ms, id, k) { var n = ms.order.length; return ms.order[(((ms.order.indexOf(id) + (k || 1)) % n) + n) % n]; }
  function syncScores(room, map) { Object.keys(map).forEach(function (id) { if (room.player(id)) room.scores[id] = map[id]; }); }
  // 結束遊戲：照分數排名（higher=false 表示越少越好）
  function endGame(room, score, unit, text, higher) {
    var ms = room.ms;
    syncScores(room, score);
    var rank = ms.order.slice().sort(function (a, b) { return higher === false ? score[a] - score[b] : score[b] - score[a]; });
    var best = score[rank[0]], tops = rank.filter(function (id) { return score[id] === best; });
    ms.final = { winners: tops.map(function (id) { return nm(room, id); }), unit: unit, rank: rank.map(function (id) { return { name: nm(room, id), score: score[id] }; }) };
    room.clearTimer();
    room.status = "ended";
    room.winnerId = tops[0] || null;
    ms.step = "over";
    room.addLog((text ? text + "" : "") + ms.final.winners.join("、") + " 獲勝");
  }

  // ═════════ 出包魔法師（Abraca…What?）═════════
  // 咒語石 1～8 號，每種的數量就是它的號碼（共 36 顆）。骰子只有 1～3。
  var AB = { life: 6, hand: 5, secret: 4, goal: 8, turn: 45, roundEnd: 8, maxGain: 3 };
  var AB_SPELLS = [null,
    { n: "古代巨龍", d: "擲骰，其他所有玩家失去骰子點數的生命；宣告錯誤時改由自己擲骰並失去生命" },
    { n: "黑暗幽靈", d: "其他所有玩家失去 1 點生命，自己回復 1 點" },
    { n: "甜蜜的夢", d: "擲骰，回復骰子點數的生命" },
    { n: "貓頭鷹", d: "查看 1 顆秘密石並放在自己面前；本輪有得分時，每顆額外 +1 分" },
    { n: "閃電暴風雨", d: "左右兩側的玩家各失去 1 點生命" },
    { n: "暴風雪", d: "左側（下一位）玩家失去 1 點生命" },
    { n: "火球", d: "右側（上一位）玩家失去 1 點生命" },
    { n: "魔法藥水", d: "回復 1 點生命" }];
  Room.modes.abraca = {
    name: "出包魔法師", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, n = room.players.length;
      if (n > 5) fail("出包魔法師最多 5 位玩家");
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.pts = {}; ms.order.forEach(function (id) { ms.pts[id] = 0; });
      ms.roundNo = 0; ms.first = 0;
      room.addLog("出包魔法師開始，最先取得 " + AB.goal + " 分的玩家獲勝。");
      bannerOf(room, "出包魔法師", "每位玩家看得到其他人的咒語石，但看不到自己的。");
      this.newRound(room);
    },
    newRound: function (room) {
      var ms = room.ms, bag = [];
      for (var k = 1; k <= 8; k++) for (var c = 0; c < k; c++) bag.push(k);
      bag = shuffle(bag);
      ms.roundNo++; room.qIdx = ms.roundNo;
      ms.stones = {}; ms.owls = {}; ms.life = {};
      ms.order.forEach(function (id) { ms.stones[id] = bag.splice(0, AB.hand).sort(function (a, b) { return a - b; }); ms.owls[id] = []; ms.life[id] = AB.life; });
      ms.secret = bag.splice(0, AB.secret);
      ms.pile = bag;
      ms.used = {}; for (var u = 1; u <= 8; u++) ms.used[u] = 0;
      ms.result = null;
      ms.turn = ms.order[ms.first % ms.order.length];
      ms.first++;
      say(room, "第 " + ms.roundNo + " 輪開始，起始玩家為 " + nm(room, ms.turn) + "");
      this.beginTurn(room);
    },
    beginTurn: function (room) {
      var ms = room.ms;
      ms.step = "turn"; ms.chain = 0; ms.casts = 0; ms.roll = null;
      room.setTimer(AB.turn * 1000, "p_turn");
    },
    hurt: function (ms, id, k) { ms.life[id] = Math.max(0, ms.life[id] - k); },
    heal: function (ms, id, k) { ms.life[id] = Math.min(AB.life, ms.life[id] + k); },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (ms.step !== "turn") fail("目前無法施放咒語");
      if (pid !== ms.turn) fail("尚未輪到你");
      if (a === "stop") {
        if (!ms.casts) fail("每回合至少須施放 1 次咒語");
        say(room, nm(room, pid) + " 結束施放");
        return this.endTurn(room);
      }
      if (a !== "cast") fail("無效的操作");
      var k = Number(d.n);
      if (!(k >= 1 && k <= 8)) fail("請選擇 1～8 號咒語");
      if (k < ms.chain) fail("連續施放時，號碼不能小於上一個（上一個為 " + ms.chain + " 號）");
      var mine = ms.stones[pid], i = mine.indexOf(k), others = ms.order.filter(function (x) { return x !== pid; });
      if (i < 0) {
        var lose = 1, txt = "";
        if (k === 1) { lose = die3(); ms.roll = lose; txt = "，擲骰 " + lose; }
        this.hurt(ms, pid, lose);
        say(room, nm(room, pid) + " 宣告「" + AB_SPELLS[k].n + "」……出包了！手上沒有 " + k + " 號" + txt + "，失去 " + lose + " 點生命");
        if (ms.life[pid] <= 0) return this.roundOver(room, "self", pid);
        return this.endTurn(room);
      }
      mine.splice(i, 1);
      ms.used[k]++; ms.chain = k; ms.casts++;
      var txt2 = "";
      if (k === 1) { var r = die3(); ms.roll = r; others.forEach(function (o) { self.hurt(ms, o, r); }); txt2 = "擲骰 " + r + "，其他玩家各失去 " + r + " 點"; }
      else if (k === 2) { others.forEach(function (o) { self.hurt(ms, o, 1); }); this.heal(ms, pid, 1); txt2 = "其他玩家各失去 1 點，自己回復 1 點"; }
      else if (k === 3) { var r3 = die3(); ms.roll = r3; this.heal(ms, pid, r3); txt2 = "擲骰 " + r3 + "，回復 " + r3 + " 點"; }
      else if (k === 4) { if (ms.secret.length) { ms.owls[pid].push(ms.secret.shift()); txt2 = "查看了 1 顆秘密石"; } else txt2 = "但秘密石已用完"; }
      else if (k === 5) { var L = seatAfter(ms, pid, 1), R = seatAfter(ms, pid, -1); this.hurt(ms, L, 1); if (R !== L) this.hurt(ms, R, 1); txt2 = (R !== L ? nm(room, L) + "、" + nm(room, R) : nm(room, L)) + " 各失去 1 點"; }
      else if (k === 6) { var L6 = seatAfter(ms, pid, 1); this.hurt(ms, L6, 1); txt2 = nm(room, L6) + " 失去 1 點"; }
      else if (k === 7) { var R7 = seatAfter(ms, pid, -1); this.hurt(ms, R7, 1); txt2 = nm(room, R7) + " 失去 1 點"; }
      else if (k === 8) { this.heal(ms, pid, 1); txt2 = "回復 1 點"; }
      say(room, nm(room, pid) + " 施放「" + AB_SPELLS[k].n + "」成功" + txt2);
      var dead = others.filter(function (o) { return ms.life[o] <= 0; });
      if (dead.length) return this.roundOver(room, "kill", pid, dead);
      if (!mine.length) return this.roundOver(room, "empty", pid);
      room.setTimer(AB.turn * 1000, "p_turn");
    },
    endTurn: function (room) {
      var ms = room.ms, mine = ms.stones[ms.turn];
      while (mine.length < AB.hand && ms.pile.length) mine.push(ms.pile.shift());
      mine.sort(function (a, b) { return a - b; });
      ms.turn = seatAfter(ms, ms.turn, 1);
      this.beginTurn(room);
    },
    roundOver: function (room, why, who, dead) {
      var ms = room.ms, gain = {};
      ms.order.forEach(function (id) { gain[id] = 0; });
      if (why === "kill") ms.order.forEach(function (id) { gain[id] = id === who ? 3 : dead.indexOf(id) >= 0 ? 0 : 1; });
      else if (why === "self") ms.order.forEach(function (id) { gain[id] = id === who ? 0 : 1; });
      else gain[who] = 3;
      ms.order.forEach(function (id) { if (gain[id] > 0) gain[id] = Math.min(AB.maxGain, gain[id] + ms.owls[id].length); ms.pts[id] += gain[id]; });
      ms.result = { why: why, who: who, dead: dead || [], gain: gain, stones: JSON.parse(JSON.stringify(ms.stones)), owls: JSON.parse(JSON.stringify(ms.owls)) };
      say(room, why === "kill" ? nm(room, who) + " 打倒了 " + dead.map(function (x) { return nm(room, x); }).join("、") + "！" : why === "self" ? nm(room, who) + " 被自己的魔法反噬倒下了……" : nm(room, who) + " 施放完面前所有咒語石");
      syncScores(room, ms.pts);
      ms.step = "roundEnd";
      var top = Math.max.apply(null, ms.order.map(function (id) { return ms.pts[id]; }));
      if (top >= AB.goal) return endGame(room, ms.pts, "分", "");
      room.setTimer(AB.roundEnd * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_next" && ms.step === "roundEnd") return this.newRound(room);
      if (kind === "p_turn" && ms.step === "turn") {
        if (ms.casts) { say(room, nm(room, ms.turn) + " 時間到，結束施放"); return this.endTurn(room); }
        this.hurt(ms, ms.turn, 1);
        say(room, nm(room, ms.turn) + " 時間到仍未施放，失去 1 點生命");
        if (ms.life[ms.turn] <= 0) return this.roundOver(room, "self", ms.turn);
        this.endTurn(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, racks = {}, owlN = {};
      ms.order.forEach(function (id) { racks[id] = id === pid && ms.step !== "roundEnd" && ms.step !== "over" ? ms.stones[id].map(function () { return 0; }) : ms.stones[id]; owlN[id] = ms.owls[id].length; });
      return {
        kind: "abraca", step: ms.step, order: ms.order, turn: ms.turn, chain: ms.chain, casts: ms.casts, roll: ms.roll,
        racks: racks, life: ms.life, pts: ms.pts, goal: AB.goal, used: ms.used, pile: ms.pile.length, secret: ms.secret.length,
        owlN: owlN, myOwls: ms.owls[pid] || [], spells: AB_SPELLS.slice(1).map(function (s) { return s; }),
        result: ms.result, last: ms.last, final: ms.final || null, roundNo: ms.roundNo, progress: "第 " + ms.roundNo + " 輪",
      };
    },
  };

  // ═════════ 13道線索（13 Clues）═════════
  var C13 = { turn: 60, pick: 60, glasses: 8 };
  var C13_COLORS = [["紅", "#ff4d5e"], ["黃", "#ffd43b"], ["綠", "#38d97a"], ["藍", "#3d8bff"], ["紫", "#a46bff"], ["粉", "#ff7ad9"], ["橙", "#ff9a3d"], ["白", "#f4f4f8"], ["棕", "#a86b3c"], ["灰", "#9aa0b4"]];
  // 每色一張人物、地點、兇器；類別：男／女、室內／室外、近戰／遠程
  var C13_CARDS = {
    P: [["屠夫", "M"], ["女伯爵", "F"], ["船長", "M"], ["女僕", "F"], ["警官", "M"], ["歌手", "F"], ["園丁", "M"], ["護士", "F"], ["醫生", "M"], ["女管家", "F"]],
    L: [["公園", "O"], ["圖書館", "I"], ["碼頭", "O"], ["地窖", "I"], ["市場", "O"], ["劇院", "I"], ["墓園", "O"], ["酒館", "I"], ["火車站", "O"], ["博物館", "I"]],
    W: [["匕首", "C"], ["左輪手槍", "R"], ["斧頭", "C"], ["步槍", "R"], ["燭台", "C"], ["弓箭", "R"], ["繩索", "C"], ["毒鏢", "R"], ["劍", "C"], ["弩", "R"]],
  };
  var C13_CAT = { M: "男性", F: "女性", I: "室內地點", O: "室外地點", C: "近戰兇器", R: "遠程兇器" };
  var C13_TYPE = { P: "人物", L: "地點", W: "兇器" };
  function c13card(id) { var t = id.charAt(0), i = Number(id.slice(1)), d = C13_CARDS[t][i]; return { id: id, t: t, color: i, name: d[0], cat: d[1] }; }
  function c13name(id) { var c = c13card(id); return C13_COLORS[c.color][0] + "色" + c.name; }
  function c13match(id, q) { var c = c13card(id); return /^\d+$/.test(String(q)) ? c.color === Number(q) : c.cat === q; }
  Room.modes.clues13 = {
    name: "13道線索", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, n = room.players.length;
      if (n > 6) fail("13道線索最多 6 位玩家");
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.colors = 10 - [0, 0, 4, 3, 2, 1, 0][n];
      var piles = { P: [], L: [], W: [] };
      for (var c = 0; c < ms.colors; c++) ["P", "L", "W"].forEach(function (t) { piles[t].push(t + c); });
      ["P", "L", "W"].forEach(function (t) { piles[t] = shuffle(piles[t]); });
      ms.deal = {};
      ms.order.forEach(function (id) { ms.deal[id] = [piles.P.shift(), piles.L.shift(), piles.W.shift()]; });
      var rest = shuffle(piles.P.concat(piles.L, piles.W));
      ms.order.forEach(function (id) { ms.deal[id].push(rest.shift(), rest.shift()); });
      ms.informant = rest; // 剩下的牌蓋在中間（A、B、C…）
      ms.known = {}; ms.order.forEach(function (id) { ms.known[id] = []; });
      ms.pickOf = {}; ms.log = []; ms.wrong = [];
      ms.two = n === 2;
      // 輪流制（預設）：每人每回合 1 次行動；原版：用放大鏡，被問的人拿到放大鏡、下回合行動變多
      ms.noGlass = ms.two || (room.settings && room.settings.c13Acts) !== "glass";
      ms.glass = {}; ms.order.forEach(function (id) { ms.glass[id] = ms.noGlass ? 0 : 1; });
      ms.supply = ms.noGlass ? 0 : C13.glasses - n;
      ms.step = "pick";
      room.addLog("13道線索開始。每位玩家從自己的 5 張牌中選擇人物、地點、兇器各 1 張，交給下一位玩家作為案件。");
      bannerOf(room, "13道線索", "每位玩家看得到其他人的案件，但看不到自己的。");
      room.setTimer(C13.pick * 1000, "p_pick");
    },
    autoPick: function (ms, id) {
      var cards = ms.deal[id], out = [];
      ["P", "L", "W"].forEach(function (t) {
        var opts = shuffle(cards.filter(function (x) { return x.charAt(0) === t; }));
        var diff = opts.filter(function (x) { return out.every(function (o) { return c13card(o).color !== c13card(x).color; }); });
        out.push((diff[0] || opts[0]));
      });
      return out;
    },
    finishPick: function (room) {
      var ms = room.ms, self = this;
      ms.case = {}; ms.hand = {};
      ms.order.forEach(function (id) {
        var p = ms.pickOf[id] || self.autoPick(ms, id), to = seatAfter(ms, id, 1);
        ms.case[to] = p.slice();
        ms.hand[id] = ms.deal[id].filter(function (x) { return p.indexOf(x) < 0; });
      });
      ms.turn = ms.order[0]; ms.turnNo = 0;
      say(room, "所有案件已交出，由 " + nm(room, ms.turn) + " 開始調查");
      this.beginTurn(room);
    },
    beginTurn: function (room) {
      var ms = room.ms, id = ms.turn;
      ms.turnNo++; room.qIdx = ms.turnNo;
      ms.step = "turn";
      if (!ms.noGlass && ms.glass[id] === 0) {
        if (ms.supply > 0) { ms.supply--; ms.glass[id] = 1; }
        else {
          var from = null;
          for (var k = 1; k < ms.order.length; k++) { var o = seatAfter(ms, id, k); if (!from || ms.glass[o] > ms.glass[from]) from = o; }
          ms.glass[from]--; ms.glass[id] = 1;
          ms.took = from;
        }
      }
      ms.acts = ms.noGlass ? 1 : ms.glass[id];
      room.setTimer(C13.turn * 1000, "p_turn");
    },
    // 某人看得到的牌：別人的案件＋自己的手牌（兩人局：只算指定那一張手牌）
    seen: function (ms, id, side) {
      var out = [];
      ms.order.forEach(function (o) { if (o !== id) out = out.concat(ms.case[o]); });
      if (side === "L") out.push(ms.hand[id][0]); else if (side === "R") out.push(ms.hand[id][1]); else out = out.concat(ms.hand[id]);
      return out;
    },
    // 看線人牌：放大鏡交給放大鏡最少的人（同樣少就給順位最近的）
    passGlass: function (ms, id) {
      if (ms.noGlass) return;
      ms.glass[id]--;
      var to = null;
      for (var k = 1; k < ms.order.length; k++) { var o = seatAfter(ms, id, k); if (to === null || ms.glass[o] < ms.glass[to]) to = o; }
      if (to !== null) ms.glass[to]++; else ms.supply++;
    },
    spend: function (room) {
      var ms = room.ms;
      if (ms.noGlass) ms.acts = 0; else ms.acts = ms.glass[ms.turn];
      if (ms.acts <= 0) return this.endTurn(room);
      room.setTimer(C13.turn * 1000, "p_turn");
    },
    endTurn: function (room) {
      var ms = room.ms;
      ms.took = null;
      ms.turn = seatAfter(ms, ms.turn, 1);
      this.beginTurn(room);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (a === "pick") {
        if (ms.step !== "pick") fail("調查已經開始");
        var p = listOf(d.cards);
        if (p.length !== 3) fail("須選擇 3 張");
        if (["P", "L", "W"].some(function (t) { return p.filter(function (x) { return x.charAt(0) === t; }).length !== 1; })) fail("人物、地點、兇器各選擇 1 張");
        if (!p.every(function (x) { return ms.deal[pid].indexOf(x) >= 0; })) fail("只能選擇自己的牌");
        ms.pickOf[pid] = p;
        if (ms.order.every(function (id) { return ms.pickOf[id]; })) { room.clearTimer(); this.finishPick(room); }
        return;
      }
      if (ms.step !== "turn") fail("目前無法行動");
      if (pid !== ms.turn) fail("尚未輪到你");
      if (a === "ask") {
        var to = String(d.to), q = String(d.q), side = ms.two ? (d.side === "R" ? "R" : "L") : null;
        if (to === pid || ms.order.indexOf(to) < 0) fail("請選擇要詢問的玩家");
        if (!(C13_CAT[q] || (/^\d+$/.test(q) && Number(q) < ms.colors))) fail("問題無效");
        var ans = this.seen(ms, to, side).filter(function (x) { return c13match(x, q); }).length;
        var qt = C13_CAT[q] ? C13_CAT[q] : C13_COLORS[Number(q)][0] + "色的牌";
        ms.log.push({ by: pid, to: to, q: q, side: side, ans: ans });
        say(room, nm(room, pid) + " 問 " + nm(room, to) + "：「你看到幾張" + qt + "？」" + (side ? "（含" + (side === "L" ? "左" : "右") + "邊那張手牌）" : "") + "→ " + ans + " 張");
        if (!ms.noGlass) { ms.glass[pid]--; ms.glass[to]++; }
        return this.spend(room);
      }
      if (a === "inform") {
        if (ms.order.length >= 6 || !ms.informant.length) fail("本局沒有線人牌");
        var li = Number(d.i);
        if (!(li >= 0 && li < ms.informant.length)) fail("請選擇 1 張線人牌");
        if (ms.known[pid].indexOf(li) < 0) ms.known[pid].push(li);
        say(room, nm(room, pid) + " 查看了線人牌 " + String.fromCharCode(65 + li));
        this.passGlass(ms, pid);
        return this.spend(room);
      }
      if (a === "accuse") {
        var acc = listOf(d.cards);
        if (acc.length !== 3 || ["P", "L", "W"].some(function (t) { return acc.filter(function (x) { return x.charAt(0) === t; }).length !== 1; })) fail("人物、地點、兇器各選擇一項");
        var vis = this.seen(ms, pid, null);
        if (acc.some(function (x) { return vis.indexOf(x) >= 0; })) fail("不能指控自己看得到的牌");
        var ok = acc.every(function (x) { return ms.case[pid].indexOf(x) >= 0; });
        say(room, nm(room, pid) + " 指控：" + acc.map(c13name).join("、") + (ok ? "……正確" : "……錯誤"));
        if (ok) {
          ms.solved = pid;
          var sc = {}; ms.order.forEach(function (id) { sc[id] = id === pid ? 1 : 0; });
          ms.reveal = true;
          return endGame(room, sc, "破案", "");
        }
        ms.wrong.push({ by: pid, cards: acc });
        this.passGlass(ms, pid);
        if (!ms.noGlass) { ms.supply += ms.glass[pid]; ms.glass[pid] = 0; }
        return this.endTurn(room);
      }
      if (a === "pass") { if (!ms.noGlass) { ms.supply += ms.glass[pid]; ms.glass[pid] = 0; } say(room, nm(room, pid) + " 結束回合"); return this.endTurn(room); }
      fail("無效的操作");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_pick" && ms.step === "pick") return this.finishPick(room);
      if (kind === "p_turn" && ms.step === "turn") { if (!ms.noGlass) { ms.supply += ms.glass[ms.turn]; ms.glass[ms.turn] = 0; } say(room, nm(room, ms.turn) + " 時間到"); this.endTurn(room); }
    },
    view: function (room, pid) {
      var ms = room.ms, cases = {}, inPlay = [];
      for (var c = 0; c < ms.colors; c++) ["P", "L", "W"].forEach(function (t) { inPlay.push(t + c); });
      if (ms.case) ms.order.forEach(function (id) { cases[id] = id === pid && !ms.reveal ? null : ms.case[id]; });
      return {
        kind: "clues13", step: ms.step, order: ms.order, turn: ms.turn, two: ms.two, noGlass: !!ms.noGlass, acts: ms.acts,
        deal: ms.step === "pick" ? ms.deal[pid] || null : null, picked: !!ms.pickOf[pid],
        cases: cases, hand: ms.hand ? ms.hand[pid] || null : null, glass: ms.glass, supply: ms.supply, took: ms.took || null,
        informant: ms.informant.length, known: (ms.known[pid] || []).map(function (i) { return { i: i, card: ms.informant[i] }; }),
        colors: C13_COLORS.slice(0, ms.colors), cards: C13_CARDS, inPlay: inPlay, log: ms.log, wrong: ms.wrong,
        last: ms.last, final: ms.final || null, solved: ms.solved || null, progress: "第 " + (ms.turnNo || 0) + " 回合",
      };
    },
  };


  // ═════════ 詐賭巫師（Cheaty Mages!）═════════
  // 鬥士、裁判、法術卡的名稱與數值是自己設計的版本。
  var CM = { bet: 45, turn: 40, show: 12, rounds: 3, coins: 2 };
  var CM_FIGHTERS = [
    { n: "史萊姆", p: 2, prize: 10 }, { n: "哥布林", p: 3, prize: 9 }, { n: "骷髏兵", p: 4, prize: 8, ab: "undead", d: "不死：法術的加減相反" },
    { n: "幽靈", p: 5, prize: 7, ab: "ghost", d: "飄忽：面朝上的直接法術對它無效" }, { n: "狼人", p: 6, prize: 6 }, { n: "石像鬼", p: 7, prize: 5 },
    { n: "半獸人", p: 8, prize: 4 }, { n: "巨魔", p: 9, prize: 3 }, { n: "獨眼巨人", p: 10, prize: 3 }, { n: "紅龍", p: 11, prize: 2 }];
  var CM_JUDGES = [
    { n: "慈祥老奶奶", lim: 12, j: "dispel", d: "較寬鬆，魔力超過 12 點才會判決" },
    { n: "風紀委員長", lim: 4, j: "eject", d: "極嚴格，魔力超過 4 點即判出場" },
    { n: "一般裁判", lim: 7, j: "dispel" },
    { n: "正直騎士", lim: 6, j: "eject", ban: "forbidden", d: "禁止禁忌法術" },
    { n: "貪財商人", lim: 9, j: "dispel" },
    { n: "嚴肅學者", lim: 8, j: "eject", ban: "direct", d: "禁止面朝上的直接法術" },
    { n: "修道院長", lim: 6, j: "dispel", ban: "support", d: "禁止輔助法術" },
    { n: "喝醉的矮人", lim: 0, j: "random", d: "上限與判決於最後擲骰決定（4～10）" }];
  // 法術：t = enchant（蓋著放在鬥士上）、direct（翻開放在鬥士上）、support（立刻生效）
  var CM_SPELLS = {
    b0: { n: "小祝福", t: "enchant", m: 0, v: 1, c: 2 }, b2: { n: "力量祝福", t: "enchant", m: 1, v: 2, c: 8 }, b3: { n: "鐵壁", t: "enchant", m: 2, v: 3, c: 8 },
    b4: { n: "巨人之力", t: "enchant", m: 3, v: 4, c: 6 }, b5: { n: "英雄之魂", t: "enchant", m: 4, v: 5, c: 4 },
    c2: { n: "虛弱", t: "enchant", m: 1, v: -2, c: 8 }, c3: { n: "詛咒", t: "enchant", m: 2, v: -3, c: 7 }, c4: { n: "衰弱之霧", t: "enchant", m: 3, v: -4, c: 5 }, c5: { n: "死亡宣告", t: "enchant", m: 4, v: -5, c: 3 },
    fb: { n: "狂暴（禁忌）", t: "enchant", m: 5, v: 7, c: 2, forbidden: true }, fc: { n: "石化（禁忌）", t: "enchant", m: 5, v: -7, c: 2, forbidden: true },
    d1: { n: "鼓舞", t: "direct", m: 1, v: 1, c: 4 }, d2: { n: "冰箭", t: "direct", m: 2, v: -2, c: 4 },
    sg: { n: "守護結界", t: "direct", m: 3, v: 0, c: 2, guard: true, support: true, d: "這隻鬥士身上的扣分法術全部無效" },
    sd: { n: "驅散", t: "support", m: 0, c: 4, dispel: true, d: "棄置 1 張面朝上的法術" },
    sw: { n: "魔力湧泉", t: "support", m: 0, c: 3, draw: 2, d: "抽取 2 張牌" },
  };
  function cmDesc(k) { var s = CM_SPELLS[k]; if (s.d) return s.d; return (s.v > 0 ? "+" : "") + s.v + " 力量"; }
  Room.modes.cheaty = {
    name: "詐賭巫師", minPlayers: 3, needsSongs: false,
    start: function (room) {
      var ms = room.ms, n = room.players.length;
      if (n > 6) fail("詐賭巫師最多 6 位玩家");
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.handMax = n <= 4 ? 8 : n === 5 ? 6 : 5; ms.drawN = n <= 4 ? 4 : 3;
      ms.cards = []; Object.keys(CM_SPELLS).forEach(function (k) { for (var i = 0; i < CM_SPELLS[k].c; i++) ms.cards.push(k); });
      ms.deck = shuffle(ms.cards.map(function (k, i) { return i; })); ms.discard = [];
      ms.hand = {}; ms.coins = {}; ms.known = {};
      var self = this;
      ms.order.forEach(function (id) { ms.hand[id] = []; ms.coins[id] = CM.coins; self.draw(ms, id, ms.handMax); });
      ms.judges = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
      ms.roundNo = 0; ms.startIdx = Math.floor(Math.random() * n);
      room.addLog("詐賭巫師開始。押注鬥士，再以法術協助牠獲勝。共 " + CM.rounds + " 輪，金幣最多的玩家獲勝。");
      bannerOf(room, "詐賭巫師", "暗中押注並施放法術；魔力超過裁判上限的鬥士會被判出場。");
      this.newRound(room);
    },
    draw: function (ms, id, k) {
      for (var i = 0; i < k; i++) {
        if (!ms.deck.length) { if (!ms.discard.length) return; ms.deck = shuffle(ms.discard); ms.discard = []; }
        ms.hand[id].push(ms.deck.shift());
      }
    },
    newRound: function (room) {
      var ms = room.ms;
      ms.roundNo++; room.qIdx = ms.roundNo;
      ms.fighters = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5).sort(function (a, b) { return a - b; });
      ms.judge = ms.judges.shift();
      ms.on = [[], [], [], [], []]; // 每隻鬥士身上的法術 {c: 卡號, by, up: 是否翻開}
      ms.bets = {}; ms.passed = {}; ms.result = null;
      ms.order.forEach(function (id) { ms.known[id] = {}; });
      if (ms.roundNo > 1) {
        var top = Math.max.apply(null, ms.order.map(function (id) { return ms.coins[id]; }));
        var tops = ms.order.filter(function (id) { return ms.coins[id] === top; });
        ms.startIdx = ms.order.indexOf(pick(tops));
      }
      ms.first = ms.order[ms.startIdx];
      ms.step = "bet";
      var J = CM_JUDGES[ms.judge];
      say(room, "第 " + ms.roundNo + " 輪：裁判為「" + J.n + "」，所有玩家秘密押注");
      room.setTimer(CM.bet * 1000, "p_bet");
    },
    allowed: function (ms, k) {
      var J = CM_JUDGES[ms.judge], s = CM_SPELLS[k];
      if (J.ban === "forbidden" && s.forbidden) return false;
      if (J.ban === "direct" && s.t === "direct" && !s.support) return false;
      if (J.ban === "support" && (s.t === "support" || s.support)) return false;
      return true;
    },
    startCasting: function (room) {
      var ms = room.ms;
      ms.order.forEach(function (id) { if (!ms.bets[id]) ms.bets[id] = [Math.floor(Math.random() * 5)]; });
      ms.step = "cast"; ms.turn = ms.first;
      say(room, "押注結束，由 " + nm(room, ms.turn) + " 開始施放法術");
      this.turnTimer(room);
    },
    turnTimer: function (room) { room.setTimer(CM.turn * 1000, "p_turn"); },
    nextCaster: function (room) {
      var ms = room.ms;
      for (var k = 1; k <= ms.order.length; k++) {
        var id = seatAfter(ms, ms.turn, k);
        if (!ms.passed[id] && !ms.hand[id].length) { ms.passed[id] = true; say(room, nm(room, id) + " 沒有手牌，跳過"); }
        if (!ms.passed[id]) { ms.turn = id; return this.turnTimer(room); }
      }
      this.judgement(room);
    },
    take: function (ms, pid, c) { var i = ms.hand[pid].indexOf(c); if (i < 0) fail("你沒有這張牌"); ms.hand[pid].splice(i, 1); },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "bet") {
        if (ms.step !== "bet") fail("押注時間已結束");
        var b = listOf(d.fighters).map(Number).filter(function (x, i, arr) { return x >= 0 && x < 5 && arr.indexOf(x) === i; });
        if (b.length < 1 || b.length > 3) fail("請押注 1～3 隻鬥士");
        ms.bets[pid] = b.sort();
        if (ms.order.every(function (id) { return ms.bets[id]; })) { room.clearTimer(); this.startCasting(room); }
        return;
      }
      if (ms.step !== "cast") fail("目前無法施放法術");
      if (pid !== ms.turn) fail("尚未輪到你");
      if (a === "pass") { ms.passed[pid] = true; say(room, nm(room, pid) + " 結束施放"); return this.nextCaster(room); }
      var c = Number(d.card), f = Number(d.f);
      if (a === "detect") {
        if (!(f >= 0 && f < 5)) fail("請選擇 1 隻鬥士");
        this.take(ms, pid, c); ms.discard.push(c);
        ms.on[f].forEach(function (x) { if (!x.up) ms.known[pid][x.c] = true; });
        say(room, nm(room, pid) + " 棄置 1 張牌，以偵測魔法查看 " + CM_FIGHTERS[ms.fighters[f]].n + " 身上的法術");
        return this.nextCaster(room);
      }
      if (a !== "cast") fail("無效的操作");
      if (ms.hand[pid].indexOf(c) < 0) fail("你沒有這張牌");
      var k = ms.cards[c], s = CM_SPELLS[k];
      if (!this.allowed(ms, k)) fail("本輪裁判禁止此類法術");
      if (s.t === "support") {
        if (s.dispel) {
          var t = Number(d.target);
          var tf = -1, ti = -1;
          ms.on.forEach(function (arr, fi) { arr.forEach(function (x, xi) { if (x.c === t && x.up) { tf = fi; ti = xi; } }); });
          if (tf < 0) fail("請選擇 1 張面朝上的法術");
          this.take(ms, pid, c); ms.discard.push(c);
          var gone = ms.on[tf].splice(ti, 1)[0]; ms.discard.push(gone.c);
          say(room, nm(room, pid) + " 以驅散棄置 " + CM_FIGHTERS[ms.fighters[tf]].n + " 身上的「" + CM_SPELLS[ms.cards[gone.c]].n + "」");
        } else {
          this.take(ms, pid, c); ms.discard.push(c);
          this.draw(ms, pid, s.draw);
          say(room, nm(room, pid) + " 以魔力湧泉抽取 " + s.draw + " 張牌");
        }
        return this.nextCaster(room);
      }
      if (!(f >= 0 && f < 5)) fail("請選擇 1 隻鬥士");
      if (s.t === "direct" && !s.guard && CM_FIGHTERS[ms.fighters[f]].ab === "ghost") fail("幽靈不受直接法術影響");
      this.take(ms, pid, c);
      ms.on[f].push({ c: c, by: pid, up: s.t === "direct" });
      ms.known[pid][c] = true;
      say(room, nm(room, pid) + (s.t === "direct" ? " 對 " + CM_FIGHTERS[ms.fighters[f]].n + " 施放「" + s.n + "」" : " 在 " + CM_FIGHTERS[ms.fighters[f]].n + " 身上蓋上 1 張法術"));
      this.nextCaster(room);
    },
    power: function (ms, fi) {
      var F = CM_FIGHTERS[ms.fighters[fi]], arr = ms.on[fi], guard = arr.some(function (x) { return CM_SPELLS[ms.cards[x.c]].guard; }), p = F.p;
      arr.forEach(function (x) { var v = CM_SPELLS[ms.cards[x.c]].v || 0; if (F.ab === "undead") v = -v; if (guard && v < 0) v = 0; p += v; });
      return p;
    },
    mana: function (ms, fi) { return ms.on[fi].reduce(function (t, x) { return t + CM_SPELLS[ms.cards[x.c]].m; }, 0); },
    judgement: function (room) {
      var ms = room.ms, self = this, J = CM_JUDGES[ms.judge], lim = J.lim, jd = J.j;
      if (jd === "random") { lim = 4 + Math.floor(Math.random() * 7); jd = Math.random() < 0.5 ? "dispel" : "eject"; }
      var rows = [], out = [];
      for (var fi = 0; fi < 5; fi++) {
        var m = this.mana(ms, fi), row = { f: fi, mana: m, spells: ms.on[fi].map(function (x) { return { k: ms.cards[x.c], by: x.by, up: x.up }; }), act: null };
        if (m > lim) {
          row.act = jd;
          if (jd === "dispel") { ms.on[fi].forEach(function (x) { ms.discard.push(x.c); }); ms.on[fi] = []; }
          else out.push(fi);
        }
        rows.push(row);
      }
      var best = null;
      rows.forEach(function (r) {
        r.power = self.power(ms, r.f);
        if (out.indexOf(r.f) >= 0) return;
        if (best === null || r.power > rows[best].power || (r.power === rows[best].power && CM_FIGHTERS[ms.fighters[r.f]].p > CM_FIGHTERS[ms.fighters[rows[best].f]].p)) best = r.f;
      });
      var gain = {};
      ms.order.forEach(function (id) {
        gain[id] = 0;
        var b = ms.bets[id];
        if (best !== null && b.indexOf(best) >= 0) { var pr = CM_FIGHTERS[ms.fighters[best]].prize; gain[id] = b.length === 1 ? pr * 2 : b.length === 2 ? pr : Math.ceil(pr / 2); }
        ms.coins[id] += gain[id];
      });
      ms.result = { rows: rows, lim: lim, j: jd, winner: best, gain: gain, bets: ms.bets };
      say(room, best === null ? "所有鬥士皆被判出場，本輪無人獲得獎金" : CM_FIGHTERS[ms.fighters[best]].n + " 獲勝" + ms.order.filter(function (id) { return gain[id]; }).map(function (id) { return nm(room, id) + " +" + gain[id]; }).join("、"));
      ms.on.forEach(function (arr) { arr.forEach(function (x) { ms.discard.push(x.c); }); });
      ms.on = [[], [], [], [], []];
      syncScores(room, ms.coins);
      ms.step = "show";
      if (ms.roundNo >= CM.rounds) return endGame(room, ms.coins, "金幣", "");
      ms.order.forEach(function (id) { self.draw(ms, id, Math.max(0, Math.min(ms.drawN, ms.handMax - ms.hand[id].length))); });
      room.setTimer(CM.show * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_bet" && ms.step === "bet") return this.startCasting(room);
      if (kind === "p_turn" && ms.step === "cast") { ms.passed[ms.turn] = true; say(room, nm(room, ms.turn) + " 時間到，跳過"); return this.nextCaster(room); }
      if (kind === "p_next" && ms.step === "show") return this.newRound(room);
    },
    view: function (room, pid) {
      var ms = room.ms, kn = ms.known[pid] || {}, self = this, reveal = ms.step === "show" || ms.step === "over";
      var fighters = (ms.fighters || []).map(function (fid, fi) {
        var F = CM_FIGHTERS[fid];
        return { n: F.n, p: F.p, prize: F.prize, d: F.d || "", spells: (ms.on[fi] || []).map(function (x) { var see = x.up || kn[x.c]; return { c: see ? x.c : null, k: see ? ms.cards[x.c] : null, up: x.up, by: x.by, mine: x.by === pid }; }) };
      });
      var counts = {}; ms.order.forEach(function (id) { counts[id] = ms.hand[id].length; });
      return {
        kind: "cheaty", step: ms.step, order: ms.order, turn: ms.turn, first: ms.first, roundNo: ms.roundNo, rounds: CM.rounds,
        judge: CM_JUDGES[ms.judge], fighters: fighters, coins: ms.coins, counts: counts, passed: ms.passed,
        hand: (ms.hand[pid] || []).map(function (c) { return { c: c, k: ms.cards[c], ok: self.allowed(ms, ms.cards[c]) }; }),
        myBet: ms.bets[pid] || null, betDone: Object.keys(ms.bets), bets: reveal ? ms.bets : null, spells: CM_SPELLS,
        result: ms.result, last: ms.last, final: ms.final || null, progress: "第 " + ms.roundNo + "／" + CM.rounds + " 輪",
        discard: ms.discard.length, deck: ms.deck.length,
      };
    },
  };


  // ═════════ 古堡庸醫（The Quacks of Quedlinburg）═════════
  // 抽袋子放材料進鍋，白色櫻桃炸彈加起來超過 7 就爆鍋。鍋子的金幣／分數格、算命卡是自己設計的版本；材料效果用「第一套材料書」。
  var QK = { rounds: 9, boom: 7, brew: 150, buy: 75, show: 8, size: 53 };
  var QK_COL = { w: "櫻桃炸彈", o: "南瓜", g: "毒蜘蛛", b: "烏鴉頭骨", r: "毒蘑菇", y: "曼德拉草", p: "幽靈之息", k: "瘋草" };
  var QK_PRICE = { o1: 3, g1: 4, g2: 8, g4: 14, b1: 5, b2: 10, b4: 19, r1: 6, r2: 10, r4: 16, y1: 8, y2: 12, y4: 18, p1: 9, k1: 10 };
  var QK_UNLOCK = { y: 2, p: 3 };
  var QK_DESC = {
    w: "白色：總和超過 7 即爆鍋", o: "沒有特別效果", g: "結算時為最後或倒數第二顆，即取得 1 顆紅寶石",
    b: "抽到時，再查看袋中 1／2／4 顆，可以選擇 1 顆放入鍋中", r: "抽到時，鍋中已有 1～2 顆南瓜即多前進 1 格，3 顆以上多前進 2 格",
    y: "抽到時，若前一顆為白色，將該白色材料放回袋中", p: "結算時：1 顆得 1 分；2 顆得 1 分＋紅寶石；3 顆以上得 2 分＋水滴前進",
    k: "結算時：數量多於左右其中一位即水滴前進 1 格；多於兩位時再取得 1 顆紅寶石",
  };
  // 鍋子每一格：金幣、分數、有沒有紅寶石
  var QK_POT = (function () {
    var out = [];
    for (var i = 0; i <= QK.size; i++) {
      var coin = i <= 15 ? i : Math.min(35, 15 + Math.ceil((i - 15) / 2));
      var vp = i === QK.size ? 15 : Math.floor(i / 4);
      out.push({ coin: i === QK.size ? 35 : coin, vp: vp, ruby: i > 4 && i % 4 === 1 });
    }
    return out;
  })();
  var QK_RAT = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 23, 26, 29, 32, 35, 38, 41, 44, 47, 50, 54, 58, 62, 66, 70, 74, 78, 82, 86, 90, 95, 100];
  var QK_DIE = [["vp1", "1 分"], ["vp1", "1 分"], ["vp2", "2 分"], ["ruby", "1 顆紅寶石"], ["drop", "水滴前進 1 格"], ["o1", "1 顆南瓜"]];
  var QK_FORTUNE = [
    { k: "ruby", t: "好運降臨：每位玩家取得 1 顆紅寶石" }, { k: "drop", t: "祝福之雨：每位玩家的水滴前進 1 格" },
    { k: "coin2", t: "大豐收：本回合購買材料時，每位玩家多 2 枚金幣" }, { k: "pumpkin", t: "南瓜大放送：每位玩家的袋中增加 1 顆南瓜" },
    { k: "safe", t: "小心翼翼：本回合抽到的第一顆櫻桃炸彈自動放回袋中" }, { k: "low", t: "鼓勵獎：分數最低的玩家得 3 分" },
    { k: "none", t: "風平浪靜：本回合沒有特殊效果" }, { k: "ruby", t: "寶石雨：每位玩家取得 1 顆紅寶石" },
  ];
  function qkPos(chips) { return chips.length ? chips[chips.length - 1].at : 0; }
  Room.modes.quacks = {
    name: "古堡庸醫", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, n = room.players.length;
      if (n > 4) fail("古堡庸醫最多 4 位玩家");
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.P = {};
      ms.order.forEach(function (id) {
        ms.P[id] = { bag: ["w1", "w1", "w1", "w1", "w2", "w2", "w3", "o1", "g1"], vp: 0, ruby: 1, drop: 0, flask: true, pot: [], done: false, boom: false };
      });
      ms.fortunes = shuffle(QK_FORTUNE.slice().concat(QK_FORTUNE.slice()));
      ms.roundNo = 0;
      room.addLog("古堡庸醫開始。共 9 回合，每回合所有玩家同時從袋中抽取材料；白色櫻桃炸彈總和超過 7 即爆鍋。");
      bannerOf(room, "古堡庸醫", "從袋中抽取材料放入鍋中；白色材料總和超過 7 即爆鍋。");
      this.newRound(room);
    },
    newRound: function (room) {
      var ms = room.ms, self = this;
      ms.roundNo++; room.qIdx = ms.roundNo;
      if (ms.roundNo === 6) ms.order.forEach(function (id) { ms.P[id].bag.push("w1"); });
      ms.fortune = ms.fortunes[(ms.roundNo - 1) % ms.fortunes.length];
      var F = ms.fortune.k;
      var lead = Math.max.apply(null, ms.order.map(function (id) { return ms.P[id].vp; }));
      var low = Math.min.apply(null, ms.order.map(function (id) { return ms.P[id].vp; }));
      ms.order.forEach(function (id) {
        var P = ms.P[id];
        if (F === "ruby") P.ruby++;
        if (F === "drop") P.drop = Math.min(20, P.drop + 1);
        if (F === "pumpkin") P.bag.push("o1");
        if (F === "low" && P.vp === low && lead > low) P.vp += 3;
        P.inBag = shuffle(P.bag.slice());
        P.pot = []; P.done = false; P.boom = false; P.blue = null; P.ate = 0; P.safeUsed = F !== "safe";
        P.rats = ms.roundNo > 1 ? QK_RAT.filter(function (m) { return m > P.vp && m <= lead; }).length : 0;
        P.start = Math.min(QK.size - 1, P.drop + P.rats);
        P.white = 0; P.lastWhite = false; P.bought = null; P.choice = null; P.eval = null; P.ready = false;
      });
      ms.step = "brew";
      say(room, "第 " + ms.roundNo + " 回合　算命卡：" + ms.fortune.t);
      room.setTimer(QK.brew * 1000, "p_brew");
    },
    place: function (room, id, chip) {
      var ms = room.ms, P = ms.P[id], v = Number(chip.charAt(1)), c = chip.charAt(0);
      var at = (P.pot.length ? qkPos(P.pot) : P.start) + v;
      if (c === "r") { var oranges = P.pot.filter(function (x) { return x.chip.charAt(0) === "o"; }).length; at += oranges >= 3 ? 2 : oranges >= 1 ? 1 : 0; }
      at = Math.min(QK.size, at);
      if (c === "w" && !P.safeUsed) { P.safeUsed = true; P.inBag.splice(Math.floor(Math.random() * (P.inBag.length + 1)), 0, chip); P.note = "小心翼翼：此顆櫻桃炸彈放回袋中"; return; }
      P.pot.push({ chip: chip, at: at });
      if (c === "w") { P.white += v; P.lastWhite = true; } else P.lastWhite = false;
      if (c === "y" && P.pot.length >= 2 && P.pot[P.pot.length - 2].chip.charAt(0) === "w") {
        var wc = P.pot.splice(P.pot.length - 2, 1)[0];
        P.white -= Number(wc.chip.charAt(1)); P.inBag.push(wc.chip); P.inBag = shuffle(P.inBag);
        P.note = "曼德拉草將前一顆櫻桃炸彈放回袋中";
      }
      if (P.white > QK.boom) { P.boom = true; P.done = true; P.note = "爆鍋"; return; }
      if (at >= QK.size) { P.done = true; P.note = "鍋子滿了"; return; }
      if (c === "b") {
        var k = Math.min(v, P.inBag.length);
        if (k) { P.blue = P.inBag.splice(0, k); P.note = "烏鴉頭骨：從這幾顆選擇 1 顆放入鍋中，或全部不選"; }
      }
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, P = ms.P[pid];
      if (!P) fail("你不在本局中");
      if (ms.step === "brew") {
        if (P.done) fail("你本回合已結束");
        P.note = null;
        if (P.blue) {
          if (a !== "blue") fail("請先決定烏鴉頭骨的材料");
          var bi = d.i === "none" || d.i === undefined ? -1 : Number(d.i), list = P.blue;
          P.blue = null;
          var chosen = bi >= 0 && bi < list.length ? list.splice(bi, 1)[0] : null;
          P.inBag = shuffle(P.inBag.concat(list));
          if (chosen) this.place(room, pid, chosen);
          return this.checkBrew(room);
        }
        if (a === "draw") {
          if (!P.inBag.length) { P.done = true; P.note = "袋子已空"; return this.checkBrew(room); }
          this.place(room, pid, P.inBag.shift());
          return this.checkBrew(room);
        }
        if (a === "flask") {
          if (!P.flask) fail("藥瓶已使用");
          if (!P.lastWhite || !P.pot.length) fail("最後一顆須為櫻桃炸彈才能使用藥瓶");
          var w = P.pot.pop(); P.white -= Number(w.chip.charAt(1)); P.inBag.push(w.chip); P.inBag = shuffle(P.inBag);
          P.flask = false; P.lastWhite = false; P.note = "使用藥瓶將櫻桃炸彈放回袋中";
          return;
        }
        if (a === "stop") { P.done = true; return this.checkBrew(room); }
        fail("無效的操作");
      }
      if (ms.step === "buy") {
        if (P.ready) fail("你已完成");
        if (a === "choose") {
          if (!P.boom || P.choice) fail("無須選擇");
          P.choice = d.c === "vp" ? "vp" : "buy";
          if (P.choice === "vp") P.vp += P.eval.vp;
          return;
        }
        if (a === "buy") {
          if (P.boom && P.choice !== "buy") fail(P.boom && !P.choice ? "已爆鍋，請先選擇取得分數或購買材料" : "你已選擇取得分數，無法購買材料");
          if (P.bought) fail("本回合已購買過材料");
          var want = listOf(d.chips).map(String);
          if (want.length > 2) fail("最多購買 2 顆");
          if (want.length === 2 && want[0].charAt(0) === want[1].charAt(0)) fail("2 顆須為不同顏色");
          var cost = 0, self = this;
          want.forEach(function (c) { if (!QK_PRICE[c]) fail("沒有這種材料"); if (QK_UNLOCK[c.charAt(0)] > ms.roundNo) fail(QK_COL[c.charAt(0)] + "尚未開放"); cost += QK_PRICE[c]; });
          if (cost > P.eval.coins) fail("金幣不足（持有 " + P.eval.coins + "，需要 " + cost + "）");
          want.forEach(function (c) { P.bag.push(c); });
          P.bought = want;
          return;
        }
        if (a === "ruby") {
          if (P.ruby < 2) fail("紅寶石不足");
          if (d.what === "flask") { if (P.flask) fail("藥瓶已滿"); P.flask = true; }
          else P.drop = Math.min(20, P.drop + 1);
          P.ruby -= 2;
          return;
        }
        if (a === "done") {
          if (P.boom && !P.choice) fail("已爆鍋，請先選擇取得分數或購買材料");
          P.ready = true;
          if (ms.order.every(function (id) { return ms.P[id].ready || !room.player(id); })) { room.clearTimer(); this.endRound(room); }
          return;
        }
        fail("無效的操作");
      }
      fail("目前無法執行此操作");
    },
    checkBrew: function (room) {
      var ms = room.ms;
      if (ms.order.every(function (id) { return ms.P[id].done && !ms.P[id].blue; })) { room.clearTimer(); this.evaluate(room); }
    },
    evaluate: function (room) {
      var ms = room.ms, self = this, n = ms.order.length;
      ms.order.forEach(function (id) {
        var P = ms.P[id], sp = Math.min(QK.size, (P.pot.length ? qkPos(P.pot) : P.start) + 1);
        if (P.pot.length && qkPos(P.pot) >= QK.size) sp = QK.size;
        P.eval = { space: sp, coins: QK_POT[sp].coin + (ms.fortune.k === "coin2" ? 2 : 0), vp: QK_POT[sp].vp, ruby: QK_POT[sp].ruby, events: [] };
      });
      // A：骰子（沒爆鍋、格子最遠的人）
      var alive = ms.order.filter(function (id) { return !ms.P[id].boom; });
      if (alive.length) {
        var far = Math.max.apply(null, alive.map(function (id) { return ms.P[id].eval.space; }));
        alive.filter(function (id) { return ms.P[id].eval.space === far; }).forEach(function (id) {
          var P = ms.P[id], f = QK_DIE[Math.floor(Math.random() * 6)];
          if (f[0] === "vp1") P.vp += 1; else if (f[0] === "vp2") P.vp += 2; else if (f[0] === "ruby") P.ruby++; else if (f[0] === "drop") P.drop++; else P.bag.push("o1");
          P.eval.events.push("骰子：" + f[1]);
        });
      }
      // B：綠、紫、黑
      var blacks = {}; ms.order.forEach(function (id) { blacks[id] = ms.P[id].pot.filter(function (x) { return x.chip.charAt(0) === "k"; }).length; });
      ms.order.forEach(function (id) {
        var P = ms.P[id], pot = P.pot;
        pot.slice(-2).forEach(function (x) { if (x.chip.charAt(0) === "g") { P.ruby++; P.eval.events.push("毒蜘蛛：紅寶石 +1"); } });
        var pu = pot.filter(function (x) { return x.chip.charAt(0) === "p"; }).length;
        if (pu === 1) { P.vp += 1; P.eval.events.push("幽靈之息：1 分"); }
        else if (pu === 2) { P.vp += 1; P.ruby++; P.eval.events.push("幽靈之息：1 分＋紅寶石"); }
        else if (pu >= 3) { P.vp += 2; P.drop++; P.eval.events.push("幽靈之息：2 分＋水滴前進"); }
        if (blacks[id]) {
          var L = seatAfter(ms, id, 1), R = seatAfter(ms, id, -1), more = 0;
          if (blacks[id] > blacks[L]) more++;
          if (R !== L && blacks[id] > blacks[R]) more++;
          if (n === 2) { if (blacks[id] > blacks[L]) { P.drop++; P.ruby++; P.eval.events.push("瘋草：水滴前進＋紅寶石"); } else if (blacks[id] === blacks[L]) { P.drop++; P.eval.events.push("瘋草：水滴前進"); } }
          else if (more === 2) { P.drop++; P.ruby++; P.eval.events.push("瘋草：水滴前進＋紅寶石"); }
          else if (more === 1) { P.drop++; P.eval.events.push("瘋草：水滴前進"); }
        }
        P.drop = Math.min(20, P.drop);
        // C：紅寶石格
        if (P.eval.ruby) { P.ruby++; P.eval.events.push("格子上的紅寶石 +1"); }
        // D：沒爆鍋直接拿分數
        if (!P.boom) P.vp += P.eval.vp;
      });
      ms.result = {};
      ms.order.forEach(function (id) { var P = ms.P[id]; ms.result[id] = { space: P.eval.space, boom: P.boom, events: P.eval.events, vp: P.eval.vp, coins: P.eval.coins }; });
      say(room, "第 " + ms.roundNo + " 回合結束" + ms.order.map(function (id) { var P = ms.P[id]; return nm(room, id) + (P.boom ? " 爆鍋" : " 煮到第 " + P.eval.space + " 格"); }).join("，"));
      this.sync(room);
      if (ms.roundNo >= QK.rounds) return this.finishGame(room);
      ms.step = "buy";
      room.setTimer(QK.buy * 1000, "p_buy");
    },
    endRound: function (room) {
      var ms = room.ms;
      ms.order.forEach(function (id) { var P = ms.P[id]; if (P.boom && !P.choice) P.vp += P.eval.vp; });
      this.sync(room);
      this.newRound(room);
    },
    finishGame: function (room) {
      var ms = room.ms, sc = {};
      ms.order.forEach(function (id) {
        var P = ms.P[id];
        var cv = Math.floor(P.eval.coins / 5);
        if (P.boom) P.vp += Math.max(P.eval.vp, cv); // 爆鍋的人只能二選一，自動挑比較多的
        else P.vp += cv;
        P.vp += Math.floor(P.ruby / 2);
        sc[id] = P.vp;
      });
      endGame(room, sc, "分", "9 回合結束");
    },
    sync: function (room) { var ms = room.ms, s = {}; ms.order.forEach(function (id) { s[id] = ms.P[id].vp; }); syncScores(room, s); },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_brew" && ms.step === "brew") {
        ms.order.forEach(function (id) { var P = ms.P[id]; if (P.blue) { P.inBag = shuffle(P.inBag.concat(P.blue)); P.blue = null; } P.done = true; });
        return this.evaluate(room);
      }
      if (kind === "p_buy" && ms.step === "buy") return this.endRound(room);
    },
    view: function (room, pid) {
      var ms = room.ms, me = ms.P[pid], players = {};
      ms.order.forEach(function (id) {
        var P = ms.P[id];
        players[id] = { vp: P.vp, ruby: P.ruby, drop: P.drop, flask: P.flask, pot: P.pot, white: P.white, done: P.done, boom: P.boom, start: P.start, rats: P.rats, bagN: P.bag.length, ready: P.ready };
      });
      var bagCount = {};
      if (me) me.inBag.concat(me.blue || []).forEach(function (c) { bagCount[c] = (bagCount[c] || 0) + 1; });
      return {
        kind: "quacks", step: ms.step, order: ms.order, roundNo: ms.roundNo, rounds: QK.rounds, fortune: ms.fortune ? ms.fortune.t : "",
        players: players, me: me ? { bag: me.bag, bagCount: bagCount, blue: me.blue, note: me.note, eval: me.eval, choice: me.choice, bought: me.bought, lastWhite: me.lastWhite, flask: me.flask, ruby: me.ruby } : null,
        pot: QK_POT, price: QK_PRICE, unlock: QK_UNLOCK, col: QK_COL, desc: QK_DESC, boom: QK.boom,
        result: ms.result, last: ms.last, final: ms.final || null, progress: "第 " + ms.roundNo + "／" + QK.rounds + " 回合",
      };
    },
  };


  // ═════════ 幽靈筆跡（Phantom Ink）═════════
  // 中文版改成「一個字一個字」顯示。題目卡和物品都是自己寫的。4 人以上分日、月兩隊對抗；2～3 人是合作模式。
  var PH = { choose: 40, turn: 60, answer: 90, char: 2500, pause: 3500, rounds: 8, hand: 7, eyes: [3, 5, 7], coopMax: [1, 1, 1, 2, 2, 2, 3, 3] };
  var PH_Q = ["它通常是什麼顏色？", "它是用什麼做的？", "它大概跟什麼東西差不多大？", "如果它是一種動物，會是什麼？", "如果它是一種食物，會是什麼？",
    "哪個卡通或故事角色會用到它？", "它通常放在家裡的哪裡？", "誰最常使用它？", "它會發出什麼聲音？", "摸起來感覺怎麼樣？", "它聞起來像什麼？",
    "如果它是一種天氣，會是什麼？", "如果它是一種音樂，會是什麼？", "用一個形容詞形容它。", "它最怕什麼？", "它的好朋友是什麼東西？",
    "你在哪種店可以買到它？", "如果它是一個國家，會是哪一國？", "如果它是一種職業，會是什麼？", "它通常在什麼季節出現？", "它跟哪個節日有關？",
    "小孩子會怎麼叫它？", "它通常是幾個一起出現？", "如果它是一種電影類型，會是什麼？", "它大概多少錢？", "它的形狀像什麼？",
    "如果它有個性，會是什麼個性？", "它最常在什麼地方被看到？", "如果它是一種運動，會是什麼？", "如果它是一種交通工具，會是什麼？",
    "它會讓人有什麼心情？", "它通常和什麼一起使用？", "它可以用多久？", "它是熱的還是冷的？說一個相關的詞。", "它的反義詞是什麼？",
    "什麼動作和它有關？（一個動詞）", "如果它是一個注音符號，會是哪一個？", "如果它是一種植物或花，會是什麼？", "哪一個名人會讓你想到它？",
    "它在哪部電影或卡通裡出現過？", "它有幾個部分？", "如果它會說話，第一句會說什麼？", "它重不重？說一個一樣重的東西。",
    "它最早是從哪裡來的？", "它通常裝在什麼裡面？", "什麼東西會被它弄壞？", "如果它是一種甜點，會是什麼？", "如果它是一種飲料，會是什麼？",
    "它在海邊還是山上比較常見？說一個地方。", "它和哪種天氣最搭？", "用它可以玩什麼遊戲？", "它最常被誰弄丟？", "它的英文第一個字母是什麼？",
    "它在學校裡會出現在哪裡？", "如果它是一種樂器，會是什麼？", "它通常幾點的時候會用到？", "你家有幾個？", "如果它是一個童話故事，會是哪一個？",
    "它會讓你想到哪一種味道？", "如果它是一件衣服，會是什麼？", "它的表面有什麼花紋？", "什麼職業的人每天都會碰到它？", "它最好的搭檔是什麼？",
    "如果它是一種玩具，會是什麼？", "如果它是一個家人，會是誰？", "它會不會動？怎麼動？", "它在冬天會變成怎樣？", "睡覺的時候它在哪裡？",
    "它最討厭誰？", "它會出現在哪一種比賽？", "如果它是一個超能力，會是什麼？", "它最常出現在哪一個房間？"];
  var PH_OBJ = [
    ["雨傘", "鏡子", "牙刷", "鬧鐘", "枕頭", "蠟燭"], ["香蕉", "西瓜", "鳳梨", "草莓", "檸檬", "葡萄"],
    ["腳踏車|自行車|單車", "飛機", "火車", "潛水艇", "熱氣球", "機車|摩托車"], ["吉他", "鋼琴", "鼓", "小提琴", "喇叭|小號", "口琴"],
    ["冰箱", "洗衣機", "電風扇", "吸塵器", "微波爐", "電鍋|電飯鍋"], ["企鵝", "長頸鹿", "刺蝟", "章魚", "貓頭鷹", "袋鼠"],
    ["書包", "鉛筆", "橡皮擦", "剪刀", "尺|尺子|直尺", "地球儀"], ["披薩", "漢堡", "壽司", "珍珠奶茶|珍奶|波霸奶茶", "臭豆腐", "小籠包"],
    ["帽子", "襪子", "手套", "圍巾", "眼鏡", "拖鞋"], ["太陽", "月亮", "彩虹", "雪人", "火山", "星星"],
    ["足球", "籃球", "羽毛球", "溜冰鞋", "滑板", "跳繩"], ["電視", "手機|智慧型手機", "相機|照相機", "耳機", "遙控器", "電腦"],
    ["皇冠", "寶劍", "盾牌", "城堡", "魔杖", "龍"], ["馬桶", "浴缸", "毛巾", "肥皂", "吹風機", "梳子"],
    ["風箏", "氣球", "積木", "拼圖", "陀螺", "泡泡"], ["蛋糕", "冰淇淋|冰激凌", "巧克力", "爆米花", "棉花糖", "甜甜圈"],
    ["鑰匙", "錢包", "信封", "郵票", "地圖", "指南針"], ["樹", "花", "仙人掌", "蘑菇|香菇", "竹子", "椰子樹"],
    ["燈塔", "摩天輪", "溜滑梯", "帳篷", "橋", "電梯"], ["床", "沙發", "椅子", "桌子", "窗戶", "樓梯"],
    ["鯊魚", "海豚", "螃蟹", "烏龜", "水母", "鯨魚"], ["螞蟻", "蝴蝶", "蜜蜂", "蚊子", "蜘蛛", "蝸牛"],
    ["紅綠燈", "公車|巴士|公共汽車", "救護車", "計程車|小黃|出租車", "垃圾車", "消防車"], ["筷子", "湯匙", "鍋子", "菜刀", "碗", "杯子"],
    ["雞蛋|蛋", "牛奶", "麵包", "起司|乳酪", "白飯|米飯|飯", "泡麵|速食麵"], ["恐龍", "機器人", "外星人", "鬼|幽靈", "殭屍", "美人魚"],
    ["手錶", "戒指", "項鍊", "口紅", "香水", "髮夾"], ["書", "報紙", "日曆", "信用卡", "發票|收據", "護照"],
    ["燈泡", "電池", "插頭", "磁鐵", "放大鏡", "手電筒"], ["沙灘", "游泳池", "噴水池", "瀑布", "沙漠", "冰山"],
    ["狗", "貓", "兔子", "倉鼠", "金魚", "鸚鵡"], ["紅包", "月餅", "粽子", "湯圓", "聖誕樹", "南瓜燈"],
  ];
  var PH_IGNORE = "子兒頭的";
  function phNorm(s) { return String(s || "").replace(/[\s　]+/g, "").toLowerCase(); }
  function phNames(obj) { return obj.split("|"); }
  function phBanned(obj) { var out = []; phNames(obj)[0].split("").forEach(function (ch) { if (PH_IGNORE.indexOf(ch) < 0 && out.indexOf(ch) < 0) out.push(ch); }); return out; }
  // 猜的時候一個字一個字對：回傳對了幾個字、是否全對
  function phCheck(obj, guess) {
    var g = Array.from(phNorm(guess)), names = phNames(obj).map(function (x) { return Array.from(phNorm(x)); }), ok = 0;
    for (var i = 0; i < g.length; i++) {
      var pre = g.slice(0, i + 1).join("");
      if (names.some(function (n) { return n.slice(0, i + 1).join("") === pre; })) ok = i + 1; else break;
    }
    var full = names.some(function (n) { return n.join("") === g.join(""); });
    return { ok: ok, len: g.length, full: full };
  }
  // 還沒寫完的線索：被喊停、或寫到字數上限，後面還有字沒露出來
  function phOpen(c) { return c.type === "clue" && c.shown < Array.from(c.text).length; }
  Room.modes.phantom = {
    name: "幽靈筆跡", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, n = room.players.length, ids = shuffle(room.players.map(function (p) { return p.id; }));
      if (n > 8) fail("幽靈筆跡最多 8 位玩家");
      ms.coop = n <= 3;
      ms.teams = {};
      if (ms.coop) ms.teams.sun = { spirit: ids[0], mediums: ids.slice(1) };
      else { var half = Math.ceil(n / 2); ms.teams.sun = { spirit: ids[0], mediums: ids.slice(1, half) }; ms.teams.moon = { spirit: ids[half], mediums: ids.slice(half + 1) }; }
      ms.qdeck = shuffle(PH_Q.map(function (q, i) { return i; }));
      ms.qdiscard = [];
      var self = this;
      Object.keys(ms.teams).forEach(function (t) { var T = ms.teams[t]; T.hand = []; T.answered = []; T.redrawn = false; self.drawQ(ms, t, PH.hand); });
      ms.order = ids;
      ms.card = PH_OBJ[Math.floor(Math.random() * PH_OBJ.length)];
      ms.object = null; ms.pad = []; ms.round = 1; ms.active = "sun"; ms.eyeUsed = false;
      ms.step = "choose";
      room.addLog("幽靈筆跡開始。" + (ms.coop ? "合作模式：" + nm(room, ms.teams.sun.spirit) + " 擔任幽靈，其他玩家擔任靈媒，須在 8 回合內猜出物品。" : "☀️日隊：" + this.teamNames(room, "sun") + "　🌙月隊：" + this.teamNames(room, "moon")));
      bannerOf(room, "幽靈筆跡", ms.coop ? "合作模式：共同猜出幽靈心中的物品" : "兩隊比賽搶先猜出幽靈心中的物品。");
      room.setTimer(PH.choose * 1000, "p_choose");
    },
    teamNames: function (room, t) { var T = room.ms.teams[t]; return nm(room, T.spirit) + "（幽靈）" + (T.mediums.length ? "、" + T.mediums.map(function (x) { return nm(room, x); }).join("、") : ""); },
    teamOf: function (ms, id) { var out = null; Object.keys(ms.teams).forEach(function (t) { var T = ms.teams[t]; if (T.spirit === id || T.mediums.indexOf(id) >= 0) out = t; }); return out; },
    drawQ: function (ms, t, k) {
      var T = ms.teams[t];
      for (var i = 0; i < k; i++) {
        if (!ms.qdeck.length) { ms.qdeck = shuffle(ms.qdiscard); ms.qdiscard = []; }
        if (ms.qdeck.length) T.hand.push(ms.qdeck.shift());
      }
    },
    setObject: function (room, obj) {
      var ms = room.ms;
      ms.object = obj; ms.banned = phBanned(obj);
      say(room, "幽靈已選定物品。" + (ms.coop ? "靈媒開始提問" : "☀️日隊先開始"));
      this.beginTurn(room);
    },
    beginTurn: function (room) {
      var ms = room.ms;
      ms.step = "turn"; ms.ask = null; ms.eyeUsed = false;
      ms.eye = PH.eyes.indexOf(ms.round) >= 0 && ms.pad.some(function (c) { return phOpen(c); });
      room.qIdx = ms.round * 2 + (ms.active === "moon" ? 1 : 0);
      room.setTimer(PH.turn * 1000, "p_turn");
    },
    maxChars: function (ms) { return ms.coop ? PH.coopMax[ms.round - 1] : 99; },
    nextTurn: function (room) {
      var ms = room.ms;
      if (ms.coop || ms.active === "moon") { ms.round++; ms.active = "sun"; } else ms.active = "moon";
      if (ms.round > PH.rounds) return this.gameOver(room, null);
      this.beginTurn(room);
    },
    gameOver: function (room, team) {
      var ms = room.ms, sc = {};
      ms.order.forEach(function (id) { sc[id] = 0; });
      if (team) { var T = ms.teams[team]; [T.spirit].concat(T.mediums).forEach(function (id) { sc[id] = 1; }); }
      ms.winTeam = team;
      var objName = phNames(ms.object)[0];
      if (!team) { say(room, "8 回合內無人猜中，答案是「" + objName + "」"); syncScores(room, sc); room.clearTimer(); room.status = "ended"; ms.step = "over"; room.winnerId = null;
        ms.final = { winners: [], unit: "", rank: ms.order.map(function (id) { return { name: nm(room, id), score: 0 }; }), none: "無人猜中，答案是「" + objName + "」" }; return; }
      endGame(room, sc, "", (ms.coop ? "猜中，" : (team === "sun" ? "☀️日隊" : "🌙月隊") + "猜中，") + "答案是「" + objName + "」。");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, my = this.teamOf(ms, pid), T = my ? ms.teams[my] : null, isSpirit = T && T.spirit === pid;
      if (a === "choose") {
        if (ms.step !== "choose") fail("物品已選定");
        if (pid !== ms.teams.sun.spirit) fail("由日隊的幽靈選擇");
        var i = Number(d.i); if (!(i >= 0 && i < ms.card.length)) fail("請選擇一個物品");
        room.clearTimer(); return this.setObject(room, ms.card[i]);
      }
      if (!T) fail("你不在任何一隊");
      if (a === "stop") {
        if (ms.step !== "reveal" || my !== ms.active || isSpirit) fail("目前無法喊停");
        var C = ms.pad[ms.pad.length - 1];
        C.done = true; C.stopped = true;
        say(room, nm(room, pid) + "：「停！」");
        return this.afterClue(room);
      }
      if (my !== ms.active) fail("尚未輪到你們隊");
      if (a === "eye") {
        if (ms.step !== "turn" || isSpirit || !ms.eye || ms.eyeUsed) fail("目前無法使用眼睛");
        var ci = Number(d.clue), CL = ms.pad[ci];
        if (!CL || !phOpen(CL)) fail("請選擇一條尚未寫完的線索");
        var cc = Array.from(CL.text);
        CL.shown++;
        while (CL.shown < cc.length && cc[CL.shown - 1] === " ") CL.shown++;
        if (CL.shown >= cc.length) CL.stopped = CL.capped = false; // 整句都看到了
        ms.eyeUsed = true;
        say(room, nm(room, pid) + " 使用了眼睛：線索多寫一個字");
        return;
      }
      if (a === "redraw") {
        if (ms.step !== "turn" || isSpirit) fail("目前無法換牌");
        if (T.redrawn) fail("每局只能換牌一次");
        ms.qdiscard = ms.qdiscard.concat(T.hand); T.hand = []; this.drawQ(ms, my, PH.hand); T.redrawn = true;
        say(room, nm(room, pid) + " 將題目卡全部更換");
        return;
      }
      if (a === "ask") {
        if (ms.step !== "turn" || isSpirit) fail("目前無法提問");
        var qs = listOf(d.qs).map(Number);
        if (qs.length !== 2 || qs[0] === qs[1] || !qs.every(function (q) { return T.hand.indexOf(q) >= 0; })) fail("須選擇 2 張不同的題目卡");
        T.hand = T.hand.filter(function (q) { return qs.indexOf(q) < 0; });
        ms.ask = { qs: qs, by: pid };
        ms.step = "answer";
        say(room, nm(room, pid) + " 將 2 張題目卡交給幽靈");
        return room.setTimer(PH.answer * 1000, "p_answer");
      }
      if (a === "answer") {
        if (ms.step !== "answer" || !isSpirit) fail("目前無法回答");
        var q = Number(d.q);
        if (ms.ask.qs.indexOf(q) < 0) fail("請選擇其中一題");
        var text = cleanText(d.text, 16).replace(/[^㐀-鿿A-Za-z0-9 ]/g, "");
        if (!text) fail("請寫下答案（中文、英文或數字）");
        var bad = Array.from(text).filter(function (ch) { return ms.banned.indexOf(ch) >= 0; });
        if (bad.length) fail("答案不能用到物品裡的字：「" + bad[0] + "」");
        var other = ms.ask.qs.filter(function (x) { return x !== q; })[0];
        ms.qdiscard.push(other);
        T.answered.push(q);
        ms.pad.push({ team: my, round: ms.round, type: "clue", text: text, shown: 0, done: false, q: q, discardQ: other });
        ms.step = "reveal";
        say(room, "幽靈開始寫字……（棄置的題目：「" + PH_Q[other] + "」）");
        return this.revealNext(room);
      }
      if (a === "guess") {
        if (ms.step !== "turn" || isSpirit) fail("目前無法猜測");
        var g = cleanText(d.text, 12);
        if (!phNorm(g)) fail("請寫下你要猜的物品");
        var r = phCheck(ms.object, g);
        ms.pad.push({ team: my, round: ms.round, type: "guess", text: Array.from(phNorm(g)).slice(0, r.ok + (r.full ? 0 : 1)).join(""), ok: r.ok, full: r.full, done: true });
        say(room, nm(room, pid) + " 猜「" + g + "」" + (r.full ? "……正確" : "……第 " + (r.ok + 1) + " 個字錯誤"));
        if (r.full) return this.gameOver(room, my);
        ms.step = "pause";
        return room.setTimer(PH.pause, "p_next");
      }
      fail("無效的操作");
    },
    revealNext: function (room) {
      var ms = room.ms, C = ms.pad[ms.pad.length - 1], chars = Array.from(C.text);
      C.shown++;
      while (C.shown < chars.length && chars[C.shown - 1] === " ") C.shown++;
      if (C.shown >= chars.length) { C.done = true; return this.afterClue(room); }
      if (C.shown >= this.maxChars(ms)) { C.done = true; C.capped = true; return this.afterClue(room); }
      room.setTimer(PH.char, "p_char");
    },
    afterClue: function (room) {
      var ms = room.ms, t = ms.active;
      this.drawQ(ms, t, 2);
      ms.step = "pause";
      room.setTimer(PH.pause, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_choose" && ms.step === "choose") return this.setObject(room, pick(ms.card));
      if (kind === "p_char" && ms.step === "reveal") return this.revealNext(room);
      if (kind === "p_next" && ms.step === "pause") return this.nextTurn(room);
      if (kind === "p_turn" && ms.step === "turn") { say(room, "時間到，本隊跳過"); return this.nextTurn(room); }
      if (kind === "p_answer" && ms.step === "answer") {
        var T = ms.teams[ms.active];
        ms.ask.qs.forEach(function (q) { ms.qdiscard.push(q); });
        this.drawQ(ms, ms.active, 2);
        say(room, "幽靈未回答，本隊跳過");
        return this.nextTurn(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, my = this.teamOf(ms, pid), T = my ? ms.teams[my] : null, isSpirit = !!(T && T.spirit === pid), over = ms.step === "over";
      var teams = {};
      Object.keys(ms.teams).forEach(function (t) { var X = ms.teams[t]; teams[t] = { spirit: X.spirit, mediums: X.mediums, n: X.hand.length, redrawn: X.redrawn }; });
      var pad = ms.pad.map(function (c, i) {
        var chars = Array.from(c.text), mineSpirit = isSpirit && c.team === my;
        return { i: i, team: c.team, round: c.round, type: c.type, text: c.type === "guess" || over || mineSpirit ? c.text : chars.slice(0, c.shown).join(""), full: c.type === "clue" ? chars.length : 0,
          shown: c.shown, done: c.done, stopped: c.stopped, capped: c.capped, ok: c.ok, win: c.full,
          q: c.q !== undefined && (c.team === my || over) ? PH_Q[c.q] : null, discardQ: c.discardQ !== undefined ? PH_Q[c.discardQ] : null };
      });
      var spirits = Object.keys(ms.teams).map(function (t) { return ms.teams[t].spirit; });
      return {
        kind: "phantom", step: ms.step, coop: ms.coop, teams: teams, myTeam: my, isSpirit: isSpirit, active: ms.active, round: ms.round, rounds: PH.rounds,
        card: ms.step === "choose" && spirits.indexOf(pid) >= 0 ? ms.card.map(function (x) { return phNames(x)[0]; }) : null, chooser: ms.teams.sun.spirit,
        object: (spirits.indexOf(pid) >= 0 || over) && ms.object ? phNames(ms.object)[0] : null, banned: isSpirit ? ms.banned : null,
        hand: T && !isSpirit ? T.hand.map(function (q) { return { q: q, t: PH_Q[q] }; }) : null,
        ask: ms.ask && (my === ms.active) ? ms.ask.qs.map(function (q) { return { q: q, t: PH_Q[q] }; }) : null,
        pad: pad, eye: ms.step === "turn" && ms.eye && !ms.eyeUsed, maxChars: ms.coop ? PH.coopMax[Math.min(PH.rounds, ms.round) - 1] : null,
        last: ms.last, final: ms.final || null, winTeam: ms.winTeam || null, progress: "第 " + Math.min(ms.round, PH.rounds) + "／" + PH.rounds + " 回合",
      };
    },
  };

  var TT = { listOf: listOf, c13card: c13card, c13name: c13name, c13match: c13match, AB_SPELLS: AB_SPELLS, CM_SPELLS: CM_SPELLS, CM_FIGHTERS: CM_FIGHTERS, CM_JUDGES: CM_JUDGES, cmDesc: cmDesc, QK_POT: QK_POT, QK_PRICE: QK_PRICE, PH_Q: PH_Q, PH_OBJ: PH_OBJ, phCheck: phCheck, phBanned: phBanned };
  if (typeof module !== "undefined") module.exports = TT;
  if (typeof window !== "undefined") window.MK_TT = TT;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
