// 娛樂聚寶盆：演化論（對戰，可以加電腦）
// 每人經營幾個物種：加特性、長大、繁衍，在水源區搶植物，肉食動物還能獵捕別人的物種。
// 吃到的食物、活著的族群數和特性數加起來，分數最高的人贏。
// 特性組、卡片的食物數字、牌堆張數和電腦玩家都是這裡自己設計的；設計理由和平衡數據在 dev/evolution-balance.md，
// 改了任何數字要重跑 bun tools/evolution_sim.js。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶", "🤖如意"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  // 遊戲中途離開的人：輪到他時由電腦代打，免得整局卡住
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  var EV = {
    food: 60, play: 150, feed: 60, autoMs: 900, easy: 22, maxStat: 6, slots: 3, hand: 3, extra: 1.4,
    shell: 3, sentinel: 2, big: 3, small: 2, herd: 3, packPop: 3, pack: 2, // 獵捕和防禦
    neckAt: 2, neck2: 4, bite: 2, fat: 2, left: 1, // 長頸、搶食、儲糧、每次獵捕多留下的殘骸
    copies: { 2: 4, 3: 6, 4: 8, 5: 10, 6: 12 }, // 每種特性的張數：人越多牌越多，每局都大約 6～7 回合
    carn: { 2: 1.6, 3: 2.2, 4: 2.5, 5: 1.7, 6: 1.5 }, // 肉食的張數是其他特性的幾倍（兩人對決時肉食太強、五六人時獵物不夠分，所以少放）
  };
  // 特性：n 名稱、k 類別（atk 獵捕、def 防禦、eat 覓食、grow 繁衍）、d 效果、c 剋星或搭配、f 卡上的食物數字
  // 食物數字是平衡用的：越強的特性，拿來當食物卡時數字越小
  // def 是「擋得住獵捕」的特性，夜襲和智力可以無視；copy 是擬態學得到的特性
  var EV_TRAITS = {
    carnivore: { n: "肉食", k: "atk", d: "不吃植物，改為獵捕體型比自己小的物種：獵物體型多大就取得幾塊肉，獵物族群 -1。也能吃殘骸。", c: "沒有可獵捕的對象時就會挨餓。自己的物種也能獵捕。", f: [-2, -1, 0, 0, 1, 1, 2, 3, 4] },
    ambush: { n: "夜襲", k: "atk", d: "獵捕時，無視對方 1 項防禦。", c: "須與肉食放在同一個物種。", f: [4, 5, 5, 6, 6, 7] },
    pack: { n: "群獵", k: "atk", d: "族群 3 以上時，獵捕時體型 +2。", c: "須與肉食放在同一個物種；族群減少時即失效。", f: [4, 4, 5, 5, 6, 7] },
    shell: { n: "硬殼", k: "def", d: "被獵捕時體型 +3。", c: "怕體型很大的獵人、群獵和夜襲。", def: 1, copy: 1, f: [3, 3, 4, 4, 5, 6] },
    climbing: { n: "攀爬", k: "def", d: "體型 3 以上的肉食動物無法爬上來獵捕牠。", c: "怕體型小又會群獵的獵人，和一樣會攀爬的肉食動物。", def: 1, copy: 1, f: [3, 3, 4, 4, 5, 6] },
    burrowing: { n: "穴居", k: "def", d: "吃到一半以上就躲進洞裡，不會被獵捕。", c: "怕一開始就被盯上；族群越大，要吃越多才躲得進去。", def: 1, copy: 1, f: [3, 4, 4, 5, 5, 6] },
    camo: { n: "保護色", k: "def", d: "體型 2 以下時，不會被獵捕。", c: "體型變大後即失效。", def: 1, copy: 1, f: [3, 3, 4, 4, 5, 6] },
    herding: { n: "群居", k: "def", d: "族群 3 以上時，不會被獵捕。", c: "怕食物不足：族群因挨餓減少時即失去保護。", def: 1, copy: 1, f: [3, 3, 4, 4, 5, 6] },
    sentinel: { n: "哨兵", k: "def", d: "左右兩邊的鄰居被獵捕時，體型 +2。", c: "保護不了自己；兩個哨兵放在一起可以互相保護。", def: 1, f: [3, 3, 4, 4, 5, 6] },
    mimic: { n: "擬態", k: "def", d: "視為擁有左右鄰居的所有防禦。", c: "鄰居滅絕或替換特性時，保護隨之消失。無法模仿哨兵。", f: [3, 4, 4, 5, 5, 6] },
    tail: { n: "斷尾", k: "def", d: "被獵捕時族群不會減少，對方只取得 1 塊肉。", c: "無法阻止對方取得那 1 塊肉。", copy: 1, f: [3, 3, 4, 4, 5, 6] },
    venom: { n: "毒腺", k: "def", d: "獵捕牠的動物無法取得肉，本回合也不能再獵捕。", c: "自己仍會減少 1 個族群。", copy: 1, f: [3, 3, 4, 4, 5, 6] },
    foraging: { n: "搶食", k: "eat", d: "每回合第一次吃植物時，一次取得 2 個。", c: "食物不足時最有效。", f: [1, 2, 3, 3, 4, 5] },
    longneck: { n: "長頸", k: "eat", d: "進食開始前先吃樹梢的葉子：體型 2 以上取得 1 個，4 以上取得 2 個。", c: "體型只有 1 時無法取得。", f: [1, 2, 3, 3, 4, 5] },
    fat: { n: "儲糧", k: "eat", d: "吃飽後還能再儲存 2 份，下回合優先食用；未吃完的在最後也計分。", c: "食物充足時先儲存，以度過荒年。", f: [0, 1, 2, 2, 3, 4] },
    cooperation: { n: "分食", k: "eat", d: "每回合第一次進食時，左右鄰居中較餓的一方也取得 1 份。", c: "至少須有兩個物種才有效。", f: [1, 2, 3, 3, 4, 5] },
    omnivore: { n: "雜食", k: "eat", d: "植物和殘骸都能吃，肉食動物也能藉此吃植物。食物都被吃光時，每回合仍能自行找到 1 份。", c: "殘骸是獵捕後剩下的肉。", f: [1, 2, 3, 3, 4, 5] },
    intelligence: { n: "智力", k: "eat", d: "棄置 1 張手牌：植食物種多取得 2 個植物（不占水源區）；肉食物種獵捕時多無視 1 項防禦。", c: "出牌時記得保留數張手牌。", f: [0, 1, 2, 2, 3, 4] },
    fertile: { n: "多產", k: "grow", d: "回合結束時若已吃飽，族群 +1。", c: "族群增加後，下回合需要吃更多。", f: [1, 2, 3, 3, 4, 5] },
    hardy: { n: "耐餓", k: "grow", d: "未吃飽也不會減少族群。", c: "挨餓時不會加分，仍會被獵捕。", f: [2, 3, 4, 4, 5, 6] },
  };
  var EV_KIND = { atk: "獵捕", def: "防禦", eat: "覓食", grow: "繁衍" };
  var EV_DEF = Object.keys(EV_TRAITS).filter(function (t) { return EV_TRAITS[t].def; });
  // 舊版存到一半的牌局：舊的特性代號換成新的
  var EV_OLD = { horns: "venom", scavenger: "omnivore", symbiosis: "mimic", warning: "sentinel" };
  function evDeck(n) {
    var d = [], k = 0, m = EV.copies[n] || EV.copies[3];
    Object.keys(EV_TRAITS).forEach(function (t) {
      var f = EV_TRAITS[t].f, c = t === "carnivore" ? Math.round(m * (EV.carn[n] || 2.2)) : m;
      for (var i = 0; i < c; i++) d.push({ id: "v" + (k++), t: t, f: f[Math.floor(((i + 0.5) * f.length) / c)] });
    });
    return shuffle(d);
  }
  function has(sp, t) { var L = sp.traits; for (var i = 0; i < L.length; i++) if (L[i].t === t) return true; return false; }

  Room.modes.evolution = {
    name: "演化論", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 6) fail("演化論最多 6 位玩家");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 6 - humans.length);
      if (humans.length + bots < 2) fail("演化論至少需要 2 個位子，請加入電腦玩家");
      ms.order = humans.slice(); ms.names = {}; ms.botNames = {}; ms.v = 2;
      var names = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = names[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (id) { ms.names[id] = isBot(id) ? ms.botNames[id] : (room.player(id) || {}).name; });
      ms.deck = evDeck(ms.order.length); ms.dis = [];
      ms.maxTraits = EV.slots;
      ms.turns = room.settings.evPlay === "turns"; // 輪流出牌；預設是大家一起出
      ms.easy = room.settings.evBot === "easy"; // 電腦的程度：輕鬆的電腦判斷比較不準
      ms.P = {};
      ms.nextSid = 0;
      ms.order.forEach(function (pid) { ms.P[pid] = { hand: [], sp: [this.newSp(ms)], bag: 0, food: null }; }, this);
      ms.hole = 0; ms.scrap = 0; ms.first = 0; ms.round = 0; ms.lastRound = false; ms.nextLast = false;
      bannerOf(room, "演化論", "使物種適應環境：成長、繁衍、演化特性，並爭取食物存活。");
      this.newRound(room);
    },
    newSp: function (ms) { return { id: "s" + (ms.nextSid++), bs: 1, pop: 1, food: 0, fat: 0, traits: [], hidden: [] }; },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    nm: function (ms, pid) { return ms.names[pid] || "?"; },
    // 更新前就開始的牌局：補上新欄位、換掉舊代號
    fix: function (ms) {
      if (!ms || ms.v === 2 || !ms.P) return;
      ms.v = 2; ms.turns = true; ms.scrap = 0;
      var one = function (c) { if (c && EV_OLD[c.t]) c.t = EV_OLD[c.t]; };
      (ms.deck || []).forEach(one); (ms.dis || []).forEach(one);
      Object.keys(ms.P).forEach(function (p) { var P = ms.P[p]; P.hand.forEach(one); one(P.food); P.sp.forEach(function (s) { s.traits.forEach(one); s.hidden.forEach(one); }); });
      (ms.foodCards || []).forEach(one);
    },
    draw: function (room, pid, n) {
      var ms = room.ms;
      for (var i = 0; i < n; i++) {
        if (!ms.deck.length) {
          if (!ms.dis.length) return;
          ms.deck = shuffle(ms.dis); ms.dis = [];
          // 回合開始抽牌時洗牌：這回合就是最後一回合；回合中途洗牌：再多玩完整的一回合，不會突然結束
          if (ms.step === "deal") ms.lastRound = true; else if (!ms.lastRound) ms.nextLast = true;
        }
        ms.P[pid].hand.push(ms.deck.pop());
      }
    },
    seat: function (ms, k) { return ms.order[(ms.first + k) % ms.order.length]; },
    // 大約還剩幾回合（包含這一回合）。snap：一起出牌時改用出牌前的物種數，畫面上的回合數才不會透露別人這回合多了幾個物種
    roundsLeft: function (ms, snap) {
      if (ms.lastRound) return 1;
      if (ms.nextLast) return 2;
      var need = 0; ms.order.forEach(function (p) { need += EV.hand + Math.max(3, (snap && snap[p] ? snap[p] : ms.P[p].sp).length) + EV.extra; }); // 大家通常會長到 3 個物種，再加上滅絕和被獵捕多抽的牌
      return 2 + Math.floor(ms.deck.length / need);
    },
    newRound: function (room) {
      var ms = room.ms, self = this;
      ms.round++; room.qIdx = ms.round; ms.step = "deal";
      if (ms.nextLast) { ms.lastRound = true; ms.nextLast = false; }
      for (var k = 0; k < ms.order.length; k++) { var pid = this.seat(ms, k); ms.P[pid].food = null; ms.P[pid].done = false; ms.P[pid].auto = false; this.draw(room, pid, EV.hand + ms.P[pid].sp.length); }
      ms.step = "food";
      this.say(room, (ms.lastRound ? "最後一回合" : "第 " + ms.round + " 回合：") + "每位玩家蓋上 1 張食物卡");

      // 離開的人直接幫他選；電腦各自想一下再選
      ms.order.forEach(function (pid) { if (gone(room, pid)) self.botFood(room, pid); else if (isBot(pid)) room.later(room.think("pick"), "ev_food", { p: pid, n: ms.round }); });
      if (this.allFood(ms)) return this.toPlay(room);
      room.setTimer(EV.food * 1000, "p_food");
    },
    allFood: function (ms) { return ms.order.every(function (pid) { return ms.P[pid].food; }); },
    takeCard: function (ms, pid, id) {
      var h = ms.P[pid].hand;
      for (var i = 0; i < h.length; i++) if (h[i].id === String(id)) return h.splice(i, 1)[0];
      fail("沒有這張牌");
    },
    spOf: function (ms, pid, id) {
      var L = ms.P[pid].sp;
      for (var i = 0; i < L.length; i++) if (L[i].id === String(id)) return L[i];
      fail("沒有這個物種");
    },
    toPlay: function (room) {
      var ms = room.ms, self = this;
      ms.step = "play"; ms.k = 0;
      if (ms.turns) {
        ms.turn = this.seat(ms, 0);
        this.say(room, "出牌：由 " + this.nm(ms, ms.turn) + " 開始，輪流打出特性、成長或增加新物種");
        return this.turnTimer(room, EV.play);
      }
      // 一起出：先拍下大家現在的樣子，出牌時看到的別人都是這一份，等所有人都好了才一起翻開
      ms.turn = null; ms.snap = {}; ms.back = {};
      ms.order.forEach(function (pid) {
        var P = ms.P[pid];
        P.done = false; P.trash = [];
        ms.snap[pid] = JSON.parse(JSON.stringify(P.sp)); ms.back[pid] = JSON.stringify({ hand: P.hand, sp: P.sp });
      });
      this.say(room, "所有玩家同時出牌，全員完成後一起翻開");
      ms.order.forEach(function (pid) { if (gone(room, pid)) { self.botPlay(room, pid); ms.P[pid].done = true; } else if (isBot(pid)) room.later(room.think("plan"), "ev_play", { p: pid, n: ms.round }); });
      if (this.allDone(ms)) return this.toFeed(room);
      room.setTimer(EV.play * 1000, "p_turn");
    },
    allDone: function (ms) { return ms.order.every(function (pid) { return ms.P[pid].done; }); },
    turnTimer: function (room, sec) {
      var ms = room.ms, pid = ms.turn, auto = isBot(pid) || gone(room, pid) || (ms.step === "feed" && ms.P[pid].auto);
      var hunt = ms.step === "feed" && this.willHunt(ms, pid), self = ms.step === "feed" && !isBot(pid) && !gone(room, pid); // 真人自己按了「自動餵食」，就不用演
      var busy = ms.step === "feed" && this.humanHungry(room), wait = ms.step !== "feed" ? "board" : hunt ? (busy ? "hunt" : "small") : busy ? "small" : "idle";
      room.setTimer(!auto ? sec * 1000 : self && !hunt ? EV.autoMs : room.think(wait), auto ? "p_bot" : "p_turn");
    },
    later: function (room, kind, d) {
      var ms = room.ms, P = d && ms.P[d.p];
      this.fix(ms);
      if (!P || ms.round !== d.n) return;
      if (kind === "ev_food" && ms.step === "food" && !P.food) {
        this.botFood(room, d.p);
        if (this.allFood(ms)) { room.clearTimer(); this.toPlay(room); }
      }
      if (kind === "ev_play" && ms.step === "play" && !ms.turns && !P.done) { this.botPlay(room, d.p); this.playDone(room, d.p); }
    },
    // 還有沒有真人等著餵物種
    humanHungry: function (room) { var ms = room.ms, me = this; return ms.order.some(function (p) { return !isBot(p) && !gone(room, p) && !ms.P[p].auto && ms.P[p].sp.some(function (s) { return me.canEat(ms, p, s); }); }); },
    willHunt: function (ms, pid) { var self = this; return ms.P[pid].sp.some(function (s) { return has(s, "carnivore") && self.canEat(ms, pid, s); }); },
    act: function (room, pid, a, d) {
      var ms = room.ms, P = ms.P[pid];
      this.fix(ms);
      if (!P) fail("你不在本局中");
      if (ms.step === "over") fail("遊戲已結束");
      if (a === "food") {
        if (ms.step !== "food") fail("目前不是選擇食物卡階段");
        var nf = this.takeCard(ms, pid, d.card);
        if (P.food) P.hand.push(P.food); // 還有人沒選好，可以換一張
        P.food = nf;
        var self = this;
        ms.order.forEach(function (o) { if (!ms.P[o].food && gone(room, o)) self.botFood(room, o); }); // 剛離開的人不用等
        if (this.allFood(ms)) { room.clearTimer(); return this.toPlay(room); }
        return;
      }
      if (ms.step === "play") {
        if (ms.turns ? ms.turn !== pid : P.done && a !== "undone") fail(ms.turns ? "尚未輪到你" : "你已結束出牌");
        if (a === "done") return ms.turns ? this.nextPlay(room) : this.playDone(room, pid);
        if (a === "undone" && !ms.turns) { P.done = false; return; }
        if (a === "reset" && !ms.turns) { var bk = JSON.parse(ms.back[pid]); P.hand = bk.hand; P.sp = bk.sp; P.trash = []; return; }
        this.playCard(room, pid, a, d);
        if (ms.turns && !P.hand.length) return this.nextPlay(room);
        return;
      }
      if (ms.step === "feed") {
        if (a === "auto") { P.auto = !P.auto; if (P.auto && ms.turn === pid) { room.clearTimer(); this.turnTimer(room, EV.feed); } return; }
        if (ms.turn !== pid) fail("尚未輪到你");
        if (a === "eat") return this.eat(room, pid, d);
        if (a === "stop") {
          this.spOf(ms, pid, d.sp).done = true;
          this.say(room, this.nm(ms, pid) + " 有一個物種本回合不進食");
          return this.nextFeed(room);
        }
      }
      fail("目前無法執行此操作");
    },
    // 打出一張手牌：trait 當特性、newsp 變成新物種、bs 體型 +1、pop 族群 +1
    playCard: function (room, pid, a, d) {
      var ms = room.ms, P = ms.P[pid], text = "", c = this.takeCard(ms, pid, d.card), dis = ms.turns ? ms.dis : P.trash;
      try {
        if (a === "trait") {
          var sp = this.spOf(ms, pid, d.sp), all = sp.traits.concat(sp.hidden);
          if (all.some(function (x) { return x.t === c.t; })) fail("同一個物種不能有重複的特性");
          if (all.length >= ms.maxTraits) {
            var rp = String(d.replace || "");
            var li = sp.traits.findIndex(function (x) { return x.id === rp; }), hi = sp.hidden.findIndex(function (x) { return x.id === rp; });
            if (li < 0 && hi < 0) fail("這個物種的特性已滿，請選擇一個替換");
            dis.push(li >= 0 ? sp.traits.splice(li, 1)[0] : sp.hidden.splice(hi, 1)[0]);
          }
          sp.hidden.push(c);
          text = " 為一個物種蓋上 1 張特性";
        } else if (a === "newsp") {
          var ns = this.newSp(ms);
          if (d.side === "left") P.sp.unshift(ns); else P.sp.push(ns);
          dis.push(c);
          text = " 演化出一個新物種";
        } else if (a === "bs" || a === "pop") {
          var s2 = this.spOf(ms, pid, d.sp);
          if (s2[a] >= EV.maxStat) fail(a === "bs" ? "體型最大 6" : "族群最多 6");
          s2[a]++;
          dis.push(c);
          text = " 讓一個物種" + (a === "bs" ? "體型" : "族群") + " +1";
        } else fail("無效的操作");
      } catch (e) { P.hand.push(c); throw e; }
      if (ms.turns) this.say(room, this.nm(ms, pid) + text);
    },
    playDone: function (room, pid) {
      var ms = room.ms;
      ms.P[pid].done = true;
      ms.order.forEach(function (o) { if (gone(room, o)) ms.P[o].done = true; });
      if (this.allDone(ms)) { room.clearTimer(); return this.toFeed(room); }
    },
    nextPlay: function (room) {
      var ms = room.ms;
      ms.k++;
      if (ms.k >= ms.order.length) return this.toFeed(room);
      ms.turn = this.seat(ms, ms.k);
      this.turnTimer(room, EV.play);
    },
    // 進食開始：翻開特性和食物卡
    toFeed: function (room) {
      var ms = room.ms, self = this, sum = 0;
      ms.step = "feed"; ms.snap = null; ms.back = null;
      ms.order.forEach(function (pid) {
        var P = ms.P[pid];
        (P.trash || []).forEach(function (c) { ms.dis.push(c); }); P.trash = [];
        P.sp.forEach(function (s) { s.traits = s.traits.concat(s.hidden); s.hidden = []; s.food = 0; s.done = false; s.bit = false; s.cut = false; s.dug = false; s.gave = false; s.sick = false; });
        P.start = { bag: P.bag, hunt: 0, hurt: 0, starve: 0, dead: 0 };
        if (P.food) { sum += P.food.f; ms.dis.push(P.food); }
      });
      ms.foodCards = ms.order.map(function (pid) { return { pid: pid, f: ms.P[pid].food ? ms.P[pid].food.f : 0, t: ms.P[pid].food ? ms.P[pid].food.t : null }; });
      ms.order.forEach(function (pid) { ms.P[pid].food = null; });
      ms.scrap = 0;
      ms.hole = Math.max(0, ms.hole + sum);
      // 儲糧、長頸
      ms.order.forEach(function (pid) { ms.P[pid].sp.forEach(function (s) { if (s.fat) { var mv = Math.min(s.fat, s.pop); s.food += mv; s.fat -= mv; } }); });
      ms.order.forEach(function (pid) { ms.P[pid].sp.forEach(function (s) { if (has(s, "longneck") && (self.hungry(s) || self.wantsFat(s))) self.give(ms, pid, s, "bank", self.neckOf(s)); }); });
      this.say(room, "特性翻開。食物卡總和 " + (sum >= 0 ? "+" : "") + sum + "，水源區有 " + ms.hole + " 個植物");
      ms.k = -1;
      this.nextFeed(room);
    },
    neckOf: function (s) { return s.bs >= EV.neck2 ? 2 : s.bs >= EV.neckAt ? 1 : 0; }, // 長頸一次拿幾個
    hungry: function (s) { return s.food < s.pop; },
    wantsFat: function (s) { return has(s, "fat") && s.food >= s.pop && s.fat < EV.fat; },
    // 給一個物種食物（src："hole" 水源區、"scrap" 殘骸、"bank" 不占水源區），回傳實際拿到幾個
    give: function (ms, pid, s, src, n) {
      var got = 0;
      for (var i = 0; i < n; i++) {
        if (src !== "bank" && ms[src] <= 0) break;
        if (s.food < s.pop) s.food++;
        else if (has(s, "fat") && s.fat < EV.fat) s.fat++;
        else break;
        if (src !== "bank") ms[src]--;
        got++;
      }
      return got;
    },
    // 分食：左右鄰居裡比較餓的那個也拿 1 份
    share: function (ms, pid, s, src) {
      if (!has(s, "cooperation") || s.gave) return null;
      var L = ms.P[pid].sp, j = L.indexOf(s), self = this, best = null;
      [L[j + 1], L[j - 1]].forEach(function (x) { if (x && (self.hungry(x) || self.wantsFat(x)) && (!best || x.pop - x.food > best.pop - best.food)) best = x; });
      if (!best || !this.give(ms, pid, best, src, 1)) return null;
      s.gave = true;
      return best;
    },
    // 這個物種實際有效的特性（擬態會學左右鄰居的防禦）
    hasDef: function (L, j, t) {
      var V = L[j];
      return has(V, t) || (!!EV_TRAITS[t].copy && has(V, "mimic") && ((!!L[j - 1] && has(L[j - 1], t)) || (!!L[j + 1] && has(L[j + 1], t))));
    },
    packOf: function (ms, apid, A) { return has(A, "pack") && A.pop >= EV.packPop ? EV.pack : 0; },
    // 擋住這次獵捕的防禦特性，每一項都要無視掉才抓得到；怎樣都抓不到時回傳 null
    // s.cut：這回合已經被獵捕過，躲起來了，不會被抓第二次
    blocks: function (ms, apid, A, vpid, V) {
      if (A === V || !has(A, "carnivore") || V.cut) return null;
      var L = ms.P[vpid].sp, j = L.indexOf(V), atk = A.bs + this.packOf(ms, apid, A), out = [];
      if (atk <= V.bs) return null;
      if (this.hasDef(L, j, "climbing") && A.bs >= EV.big && !has(A, "climbing")) out.push("climbing");
      if (this.hasDef(L, j, "burrowing") && V.food * 2 >= V.pop) out.push("burrowing");
      if (this.hasDef(L, j, "camo") && V.bs <= EV.small) out.push("camo");
      if (this.hasDef(L, j, "herding") && V.pop >= EV.herd) out.push("herding");
      var sh = this.hasDef(L, j, "shell") ? EV.shell : 0, wa = ((L[j - 1] && has(L[j - 1], "sentinel") ? 1 : 0) + (L[j + 1] && has(L[j + 1], "sentinel") ? 1 : 0)) * EV.sentinel;
      if (atk <= V.bs + sh + wa) {
        if (sh && atk > V.bs + wa) out.push("shell");
        else if (wa && atk > V.bs + sh) out.push("sentinel");
        else out.push("shell", "sentinel");
      }
      return out;
    },
    // 要抓這個物種：need 是要無視的防禦、pay 是要丟幾張手牌（智力）；抓不到時回傳 null
    needIgnore: function (ms, apid, A, vpid, V) {
      var b = this.blocks(ms, apid, A, vpid, V);
      if (!b) return null;
      var pay = Math.max(0, b.length - (has(A, "ambush") ? 1 : 0));
      if (pay && !has(A, "intelligence")) return null;
      return { need: b, pay: pay };
    },
    // 為什麼抓不到（給畫面用）
    whyNot: function (ms, apid, A, vpid, V) {
      var b = this.blocks(ms, apid, A, vpid, V);
      if (!b) return A === V ? "自己" : V.cut ? "剛被獵捕過，已躲藏" : "體型不足";
      var W = { shell: "硬殼太硬", climbing: "無法爬上", burrowing: "躲進洞裡", camo: "保護色，無法發現", herding: "群居，無法接近", sentinel: "有哨兵" };
      return b.map(function (t) { return W[t]; }).join("、");
    },
    eatsPlant: function (s) { return !has(s, "carnivore") || has(s, "omnivore"); },
    eatsScrap: function (s) { return has(s, "omnivore") || has(s, "carnivore"); },
    // 雜食：水源區和殘骸都沒有了，每回合還能自己找到 1 份
    canDig: function (ms, s) { return has(s, "omnivore") && ms.hole <= 0 && ms.scrap <= 0 && !s.dug && this.hungry(s); },
    preyOf: function (ms, pid, s) {
      var self = this, cards = ms.P[pid].hand.length, out = [];
      ms.order.forEach(function (v) { ms.P[v].sp.forEach(function (t) { var q = self.needIgnore(ms, pid, s, v, t); if (q && q.pay <= cards) out.push({ o: v, t: t, need: q.need, pay: q.pay }); }); });
      return out;
    },
    // 某個物種現在能不能吃東西
    canEat: function (ms, pid, s) {
      if (!this.hungry(s) && !this.wantsFat(s)) return false;
      if (this.eatsPlant(s) && ms.hole > 0) return true;
      if (this.eatsScrap(s) && ms.scrap > 0) return true;
      if (this.canDig(ms, s)) return true;
      if (s.done) return false; // 獵捕、丟牌是自己選的，可以說不吃了
      if (this.eatsPlant(s) && has(s, "intelligence") && ms.P[pid].hand.length) return true;
      return has(s, "carnivore") && this.hungry(s) && this.preyOf(ms, pid, s).length > 0;
    },
    nextFeed: function (room) {
      var ms = room.ms, self = this;
      if (typeof ms.k !== "number" || isNaN(ms.k)) ms.k = -1;
      for (var tries = 0; tries < ms.order.length; tries++) {
        ms.k = (ms.k + 1) % ms.order.length;
        var pid = this.seat(ms, ms.k);
        if (ms.P[pid].sp.some(function (s) { return self.canEat(ms, pid, s); })) {
          ms.turn = pid;
          return this.turnTimer(room, EV.feed);
        }
      }
      return this.endRound(room);
    },
    // d.target 獵捕、d.scrap 吃殘骸、d.smart 用智力換植物，其他是吃水源區的植物
    eat: function (room, pid, d) {
      var ms = room.ms, P = ms.P[pid], s = this.spOf(ms, pid, d.sp), who = this.nm(ms, pid), n, sh, text;
      if (!this.canEat(ms, pid, s)) fail("這個物種目前無法進食");
      var with1 = function (x) { return x ? "，分給鄰居 1 份" : ""; };
      if (d.target) return this.hunt(room, pid, s, d);
      if (d.scrap) {
        if (!this.eatsScrap(s)) fail("須有肉食或雜食才能吃殘骸");
        if (ms.scrap <= 0) fail("沒有殘骸");
        n = this.give(ms, pid, s, "scrap", 1); sh = this.share(ms, pid, s, "scrap");
        text = who + " 的物種吃了 " + n + " 塊殘骸" + with1(sh);
      } else if (d.dig) {
        if (!this.canDig(ms, s)) fail("水源區還有食物");
        s.dug = true; this.give(ms, pid, s, "bank", 1); sh = this.share(ms, pid, s, "bank");
        text = who + " 的雜食物種自行找到 1 份食物" + with1(sh);
      } else if (d.smart) {
        if (!has(s, "intelligence")) fail("沒有智力");
        if (!this.eatsPlant(s)) fail("肉食動物不吃植物");
        if (!P.hand.length) fail("沒有可棄置的手牌");
        ms.dis.push(this.takeCard(ms, pid, d.card || P.hand[0].id));
        n = this.give(ms, pid, s, "bank", 2); sh = this.share(ms, pid, s, "bank");
        text = who + " 的聰明物種棄置 1 張牌，多取得 " + n + " 個植物" + with1(sh);
      } else {
        if (!this.eatsPlant(s)) fail("肉食動物不吃植物，須進行獵捕");
        if (ms.hole <= 0) fail("水源區已沒有植物");
        n = this.give(ms, pid, s, "hole", has(s, "foraging") && !s.bit ? EV.bite : 1); sh = this.share(ms, pid, s, "hole");
        s.bit = true;
        text = who + " 的物種吃了 " + n + " 個植物" + with1(sh) + "（水源區剩 " + ms.hole + "）";
      }
      this.say(room, text);
      return this.nextFeed(room);
    },
    hunt: function (room, pid, s, d) {
      var ms = room.ms, P = ms.P[pid], self = this, vpid = String(d.owner), V = ms.P[vpid] && ms.P[vpid].sp.filter(function (x) { return x.id === String(d.target); })[0];
      if (!has(s, "carnivore")) fail("須有肉食才能獵捕");
      if (s.done) fail("這個物種本回合不能再獵捕");
      if (!this.hungry(s)) fail("牠已吃飽");
      if (!V) fail("請選擇要獵捕的物種");
      var q = this.needIgnore(ms, pid, s, vpid, V);
      if (!q) fail("無法獵捕：" + this.whyNot(ms, pid, s, vpid, V));
      var pay = String(d.cards || "").split(",").filter(Boolean);
      if (pay.length !== q.pay || pay.some(function (id, k) { return pay.indexOf(id) !== k || !P.hand.some(function (c) { return c.id === id; }); })) fail("須棄置 " + q.pay + " 張手牌");
      pay.forEach(function (id) { ms.dis.push(self.takeCard(ms, pid, id)); });
      var L = ms.P[vpid].sp, j = L.indexOf(V), venom = this.hasDef(L, j, "venom"), tail = this.hasDef(L, j, "tail");
      var text = this.nm(ms, pid) + " 的肉食動物" + (q.need.length ? (q.pay ? "使用智力（棄置 " + q.pay + " 張牌）" : "趁夜") + "繞過" + q.need.map(function (t) { return "「" + EV_TRAITS[t].n + "」"; }).join("") + "，" : "") + "獵捕了" + (vpid === pid ? "自己" : " " + this.nm(ms, vpid) + " ") + "的物種";
      var got;
      V.cut = true;
      if (tail) { got = this.give(ms, pid, s, "bank", 1); text += "，對方斷尾逃走，只取得 " + got + " 塊肉"; }
      else {
        V.pop--;
        if (P.start) P.start.hunt++;
        if (vpid !== pid) {
          if (ms.P[vpid].start) ms.P[vpid].start.hurt++;
          this.draw(room, vpid, 1); // 被別人獵捕的人抽 1 張牌，不會一路被打到沒得玩
        }
        if (V.food > V.pop) { ms.P[vpid].bag += V.food - V.pop; V.food = V.pop; }
        got = this.give(ms, pid, s, "bank", venom ? 0 : V.bs);
        text += "，取得 " + got + " 塊肉";
        if (!venom) { ms.scrap += V.bs - got + EV.left; text += "，留下 " + (V.bs - got + EV.left) + " 塊殘骸"; }
      }
      if (venom) { s.done = true; s.sick = true; text += "，中毒，本回合不能再獵捕"; }
      if (V.pop <= 0) { this.extinct(room, vpid, V); text += "。對方滅絕"; }
      if (this.share(ms, pid, s, "bank")) text += "，分給鄰居 1 份";
      this.say(room, text);
      return this.nextFeed(room);
    },
    extinct: function (room, pid, s) {
      var ms = room.ms, P = ms.P[pid], j = P.sp.indexOf(s);
      if (j < 0) return;
      P.sp.splice(j, 1);
      P.bag += s.food + s.fat;
      if (P.start) P.start.dead++;
      s.traits.concat(s.hidden).forEach(function (c) { ms.dis.push(c); });
      this.draw(room, pid, s.traits.length + s.hidden.length);
    },
    endRound: function (room) {
      var ms = room.ms, self = this;
      ms.step = "end"; ms.turn = null;
      ms.order.forEach(function (pid) {
        var P = ms.P[pid], st = P.start || (P.start = { bag: P.bag, hunt: 0, hurt: 0, starve: 0, dead: 0 });
        st.sp = []; // 每個物種這回合怎麼了（給結算畫面用，都是進食時大家已經看得到的資訊）
        P.sp.slice().forEach(function (s) {
          var row = { id: s.id, bs: s.bs, from: s.pop, to: s.pop, t: s.traits.map(function (x) { return x.t; }), why: "full" };
          st.sp.push(row);
          if (s.food < s.pop) {
            var to = has(s, "hardy") ? s.pop : s.food;
            st.starve += s.pop - to; s.pop = to; row.to = to; row.why = to <= 0 ? "dead" : to < row.from ? "starve" : "hardy";
            if (s.pop <= 0) return self.extinct(room, pid, s);
          } else if (has(s, "fertile") && s.pop < EV.maxStat) { s.pop++; row.to = s.pop; row.why = "fertile"; }
          P.bag += s.food; s.food = 0; s.done = false; s.cut = false; s.sick = false;
        });
        if (!P.sp.length) P.sp.push(self.newSp(ms));
      });
      // 這回合的結果，下一回合選食物卡時給大家看
      ms.report = ms.order.map(function (pid) { var P = ms.P[pid], st = P.start; return { pid: pid, ate: P.bag - st.bag, hunt: st.hunt, hurt: st.hurt, starve: st.starve, dead: st.dead, sp: st.sp }; });
      room.addLog("第 " + ms.round + " 回合結束：" + ms.report.map(function (r) { return self.nm(ms, r.pid) + (r.dead ? " 有 " + r.dead + " 個物種滅絕" : r.starve ? " 餓死 " + r.starve + " 個族群" : " 平安"); }).join("、"));
      if (ms.lastRound) return this.endGame(room);
      ms.first = this.nextFirst(ms);
      this.newRound(room);
    },
    // 下一回合誰先吃：場上族群最少的人；一樣少就輪下去。落後的人先搶食物，比較有機會追上來
    nextFirst: function (ms) {
      var n = ms.order.length, best = null, bv = 1e9;
      for (var i = 1; i <= n; i++) { var k = (ms.first + i) % n, v = 0; ms.P[ms.order[k]].sp.forEach(function (s) { v += s.pop; }); if (v < bv) { bv = v; best = k; } }
      return best;
    },
    parts: function (ms, pid) {
      var P = ms.P[pid], o = { food: P.bag, pop: 0, trait: 0 };
      P.sp.forEach(function (x) { o.pop += x.pop; o.trait += x.traits.length; o.food += x.fat; });
      return o;
    },
    score: function (ms, pid) { var o = this.parts(ms, pid); return o.food + o.pop + o.trait; },
    endGame: function (room) {
      var ms = room.ms, self = this, sc = {};
      ms.order.forEach(function (pid) { sc[pid] = self.score(ms, pid); if (!isBot(pid) && room.player(pid)) room.scores[pid] = sc[pid]; });
      var pop = function (id) { return self.parts(ms, id).pop; };
      var rank = ms.order.slice().sort(function (a, b) { return sc[b] - sc[a] || pop(b) - pop(a); }), top = rank[0];
      var wins = rank.filter(function (id) { return sc[id] === sc[top] && pop(id) === pop(top); });
      ms.final = { winners: wins.map(function (id) { return self.nm(ms, id); }), unit: "分", rank: rank.map(function (id) { var o = self.parts(ms, id); return { name: self.nm(ms, id), score: sc[id], bot: isBot(id), note: "食物 " + o.food + "・族群 " + o.pop + "・特性 " + o.trait }; }) };
      ms.step = "over";
      room.clearTimer(); room.status = "ended";
      room.winnerId = wins.filter(function (id) { return !isBot(id); })[0] || null;
      this.say(room, "遊戲結束" + ms.final.winners.join("、") + " 獲勝");
    },

    // ── 電腦 ──
    // 電腦只看檯面上公開的資訊和自己的牌：每個選擇都估算「到遊戲結束大約多幾分」，挑最划算的做。
    // look：從 pid 的角度看現在的場面（自己蓋著的特性也算進來，別人還沒翻開的不算）
    look: function (ms, pid) {
      var g = { order: ms.order, P: {}, hole: ms.hole, scrap: ms.scrap };
      ms.order.forEach(function (o) {
        var src = o !== pid && ms.step === "play" && ms.snap && ms.snap[o] ? ms.snap[o] : ms.P[o].sp;
        g.P[o] = { hand: ms.P[o].hand, sp: src.map(function (s) { return { id: s.id, bs: s.bs, pop: s.pop, food: ms.step === "feed" ? s.food : 0, fat: s.fat, done: s.done, bit: s.bit, cut: ms.step === "feed" && !!s.cut, traits: o === pid ? s.traits.concat(s.hidden) : s.traits }; }) };
      });
      g.left = this.roundsLeft(ms);
      return g;
    },
    // 一個想像中的獵人：檯面上還沒有肉食動物時，也要防一下
    ghostHunter: { bs: 4, pop: 3, food: 0, traits: [{ t: "carnivore" }] },
    // 估計一個人的場面到遊戲結束值幾分（數字是讓電腦自己對打幾萬局調出來的）
    W: { speed: 0.328, smart: 0.331, meat: 1.088, crowd: 0.717, scrap: 0.58, coop: 0.25, fat: 0.3, risk: 0.31, ghost: 0.07, tail: 0.412, venom: 1.167, lose: 1.439, lose1: 1.755, loseT: 0.341, starve: 1.212, hardy: 0.386, grow: 0.214, pop: 0.52, card: 0.605, hold: 0.372, noise: 0.5, foodW: 0.41, foodS: 1.417 },
    plantNeed: function (s) { return this.eatsPlant(s) ? Math.max(0, s.pop - (has(s, "longneck") ? this.neckOf(s) : 0)) : 0; },
    worth: function (g, pid, pond) {
      var self = this, W = this.W, L = g.P[pid].sp, R = g.left, v = 0, i, k;
      if (!g.prey) { // 別人的部分在我出牌時不會變，只算一次
        g.prey = []; g.hunters = []; g.othersNeed = 0;
        g.order.forEach(function (o) { if (o !== pid) g.P[o].sp.forEach(function (s) { g.prey.push({ o: o, s: s }); if (has(s, "carnivore")) g.hunters.push({ o: o, s: s }); g.othersNeed += self.plantNeed(s); }); });
        g.P.ghost = { hand: [], sp: [this.ghostHunter] };
      }
      var demand = g.othersNeed, hunters = g.hunters, prey = g.prey;
      for (i = 0; i < L.length; i++) demand += this.plantNeed(L[i]);
      var q = Math.min(1, pond / Math.max(1, demand));
      for (i = 0; i < L.length; i++) {
        var s = L[i], need = s.pop, f = 0;
        if (has(s, "longneck")) f += Math.min(need, this.neckOf(s));
        if (this.eatsPlant(s)) {
          var qq = has(s, "foraging") ? q + (1 - q) * W.speed : q;
          if (has(s, "intelligence")) qq += (1 - qq) * W.smart;
          f += (need - f) * qq;
        }
        if (has(s, "carnivore")) {
          var meat = 0;
          for (k = 0; k < prey.length; k++) { var x = prey[k], nq = this.needIgnore(g, pid, s, x.o, x.s); if (nq) meat += (has(x.s, "venom") ? 0 : has(x.s, "tail") ? 1 : x.s.bs) * (nq.pay ? W.meat * 0.7 : W.meat); }
          f += Math.max(0, Math.min(need - f, meat / Math.max(1, hunters.length * W.crowd + 0.75)));
        }
        if (has(s, "omnivore")) f += Math.min(need - f, (1 - q) * 0.9 + (hunters.length ? (need - f) * W.scrap : 0));
        if (L[i - 1] && has(L[i - 1], "cooperation")) f += (need - f) * W.coop;
        if (L[i + 1] && has(L[i + 1], "cooperation")) f += (need - f) * W.coop;
        f = Math.min(need, f);
        var extra = has(s, "fat") ? Math.min(EV.fat, 3) * q * q * W.fat : 0;
        // 危險：檯面上的獵人抓得到牠，或將來可能出現的獵人抓得到牠（還沒吃、吃到一半各算一次）
        var risk = 0, keepFood = s.food;
        for (var ph = 0; ph < 2; ph++) {
          s.food = ph;
          for (k = 0; k < hunters.length; k++) { var hq = this.needIgnore(g, hunters[k].o, hunters[k].s, pid, s); if (hq && hq.pay <= 1) risk += hq.pay ? W.risk * 0.55 : W.risk; }
          if (this.needIgnore(g, "ghost", this.ghostHunter, pid, s)) risk += W.ghost;
        }
        s.food = keepFood;
        risk = Math.min(1.5, risk);
        if (has(s, "tail")) risk *= W.tail;
        if (has(s, "venom")) risk *= W.venom;
        if (has(s, "burrowing") && s.pop > 2) risk *= 1 - 0.45 * q;
        var lose = risk * (s.pop <= 1 ? W.lose1 + s.traits.length * W.loseT : W.lose);
        var starve = Math.max(0, need - f) * W.starve * (has(s, "hardy") ? W.hardy : 1);
        var grow = has(s, "fertile") && f / need > 0.75 ? Math.min(1, (6 - s.pop) / 2) : 0;
        v += (f + extra - lose - starve + grow * Math.max(0, R - 1) * W.grow) * R * 0.93 + s.pop * W.pop + s.traits.length + grow * 0.75;
        if (R > 1) v += (R - 1) * W.card; // 每個物種每回合多抽一張牌
      }
      return v;
    },
    pondGuess: function (ms, pid, mine) { return ms.hole + (mine ? mine.f : 3.4) + 3.4 * (ms.order.length - 1) * (ms.round > 1 ? 0.9 : 1); },
    botFood: function (room, pid) {
      var ms = room.ms, P = ms.P[pid], self = this, g = this.look(ms, pid), need = 0, all = 0;
      if (!P.hand.length) return;
      ms.order.forEach(function (o) { g.P[o].sp.forEach(function (s) { if (self.eatsPlant(s)) { all += s.pop + 1; if (o === pid) need += s.pop + 1; } }); });
      var share = all ? need / all : 0, fair = 1 / ms.order.length, w = this.W.foodW + (share - fair) * this.W.foodS;
      if (!need) w = -0.9;
      var best = null;
      P.hand.forEach(function (c) { var v = c.f * w - self.keep(g, pid, c) + Math.random() * 0.5; if (!best || v > best.v) best = { v: v, c: c }; });
      P.food = this.takeCard(ms, pid, best.c.id);
    },
    // 一張牌留在手上當特性用大概值多少
    keep: function (g, pid, c) {
      var carn = g.P[pid].sp.some(function (s) { return has(s, "carnivore"); });
      if (c.t === "ambush" || c.t === "pack") return carn ? 2 : 0.2;
      if (c.t === "carnivore") return 1.1;
      return EV_TRAITS[c.t].k === "def" ? 1.1 : 1.6;
    },
    botPlay: function (room, pid) {
      var ms = room.ms, P = ms.P[pid], self = this, guard = 0, pond = this.pondGuess(ms, pid, P.food);
      var smart = P.sp.some(function (s) { return s.traits.concat(s.hidden).some(function (t) { return t.t === "intelligence"; }); });
      while (P.hand.length && guard++ < 14) {
        var g = this.look(ms, pid), L = g.P[pid].sp, base = this.worth(g, pid, pond), best = null;
        var tryIt = function (a, d, v, card) { v += (Math.random() - 0.5) * self.W.noise * (ms.easy ? EV.easy : 1); if (!best || v > best.v) best = { v: v, a: a, d: d, card: card }; };
        var cheap = P.hand.slice().sort(function (a, b) { return self.keep(g, pid, a) - self.keep(g, pid, b); })[0];
        // 新物種
        if (L.length < 5) ["left", "right"].forEach(function (side) {
          var ns = { id: "new", bs: 1, pop: 1, food: 0, fat: 0, traits: [] };
          if (side === "left") L.unshift(ns); else L.push(ns);
          tryIt("newsp", { side: side }, self.worth(g, pid, pond) - base, cheap);
          if (side === "left") L.shift(); else L.pop();
        });
        L.forEach(function (s) {
          if (s.bs < EV.maxStat) { s.bs++; tryIt("bs", { sp: s.id }, self.worth(g, pid, pond) - base, cheap); s.bs--; }
          if (s.pop < EV.maxStat) { s.pop++; tryIt("pop", { sp: s.id }, self.worth(g, pid, pond) - base, cheap); s.pop--; }
          P.hand.forEach(function (c) {
            if (has(s, c.t)) return;
            if (s.traits.length < ms.maxTraits) { s.traits.push(c); tryIt("trait", { sp: s.id }, self.worth(g, pid, pond) - base, c); s.traits.pop(); return; }
            for (var i = 0; i < s.traits.length; i++) { var old = s.traits[i]; s.traits[i] = c; tryIt("trait", { sp: s.id, replace: old.id }, self.worth(g, pid, pond) - base - 0.8, c); s.traits[i] = old; }
          });
        });
        // 一張牌留到下回合也有價值；最後一回合就全部用掉；有智力的物種要留幾張牌
        var hold = ms.lastRound ? 0 : this.W.hold;
        if (smart && P.hand.length <= 2) hold += 1.3;
        if (!best || best.v <= hold) break;
        best.d.card = best.card.id;
        try { this.playCard(room, pid, best.a, best.d); } catch (e) { break; }
      }
      if (ms.turns && ms.turn === pid && ms.step === "play") this.nextPlay(room);
    },
    botFeed: function (room, pid) {
      var ms = room.ms, P = ms.P[pid], self = this, best = null, R = this.roundsLeft(ms), plant = 0;
      var opts = P.sp.filter(function (s) { return self.canEat(ms, pid, s); });
      if (!opts.length) return this.nextFeed(room);
      ms.order.forEach(function (o) { ms.P[o].sp.forEach(function (s) { if (self.eatsPlant(s)) plant += Math.max(0, s.pop - s.food); }); });
      var tight = plant > ms.hole; // 植物不夠分，要搶
      function add(v, d) { v += Math.random() * (ms.easy ? 1 : 0.15); if (!best || v > best.v) best = { v: v, d: d }; }
      function hunted(s) { var r = 0; ms.order.forEach(function (o) { if (o !== pid) ms.P[o].sp.forEach(function (h) { if (has(h, "carnivore") && !h.done && h.food < h.pop && self.needIgnore(ms, o, h, pid, s)) r++; }); }); return r; }
      opts.forEach(function (s) {
        var gap = s.pop - s.food, L = P.sp, j = L.indexOf(s), danger = 0;
        if (self.eatsPlant(s) && ms.hole > 0) {
          var n = Math.min(has(s, "foraging") && !s.bit ? EV.bite : 1, gap + (has(s, "fat") ? EV.fat - s.fat : 0), ms.hole);
          var v = (gap > 0 ? 1 : 0.6) * n + gap * 0.12 + (tight && n > 1 ? 0.8 : 0);
          if (has(s, "cooperation") && [L[j - 1], L[j + 1]].some(function (x) { return x && (self.hungry(x) || self.wantsFat(x)); })) v += 0.9;
          if (s.food === 0 && gap > 0) v += 0.35; // 先讓每個物種都有東西吃，不要滅絕
          danger = hunted(s);
          if (danger && self.hasDef(L, j, "burrowing") && gap <= n) v += 1.5;
          if (has(s, "fertile") && gap > 0) v += 0.2;
          add(v, { sp: s.id });
        }
        if (self.eatsScrap(s) && ms.scrap > 0) add(gap > 0 ? 1.4 : 0.9, { sp: s.id, scrap: 1 });
        if (self.canDig(ms, s)) add(1.2, { sp: s.id, dig: 1 });
        if (self.eatsPlant(s) && has(s, "intelligence") && P.hand.length && gap > 0) add(Math.min(2, gap) * 1.05 - (tight || ms.hole <= 0 ? 0.35 : 1.6) - (R > 1 ? 0.45 : 0), { sp: s.id, smart: 1, card: self.junk(ms, pid) });
        if (has(s, "carnivore") && !s.done && gap > 0) {
          var top = self.leader(ms, pid);
          self.preyOf(ms, pid, s).forEach(function (x) {
            var T = ms.P[x.o].sp, k = T.indexOf(x.t), venom = self.hasDef(T, k, "venom"), tail = self.hasDef(T, k, "tail"), meat = venom ? 0 : tail ? 1 : x.t.bs;
            var gain = Math.min(gap, meat) * 1.15 + 0.35, hurt = tail ? 0.1 : x.t.pop <= 1 ? 1.2 + x.t.traits.length * 0.35 : 1;
            var v = gain - x.pay * 0.8 + (x.o === pid ? -hurt * (1.1 + R * 0.35) : hurt * (x.o === top ? 0.75 : 0.45));
            if (venom && gap > 1) v -= 0.7;
            if (!tight && x.o !== pid && self.hasDef(T, k, "burrowing")) v += 0.4;
            if (v > 0 || s.food === 0) add(v, { sp: s.id, owner: x.o, target: x.t.id, pay: x.pay });
          });
        }
      });
      if (best && (best.v > -0.4 || !best.d.target)) {
        var d = best.d;
        if (d.pay) { var h = P.hand.slice().sort(function (a, b) { return self.keep(ms, pid, a) - self.keep(ms, pid, b); }); d.cards = h.slice(0, d.pay).map(function (c) { return c.id; }).join(","); }
        return this.eat(room, pid, d);
      }
      opts.forEach(function (s) { s.done = true; });
      return this.nextFeed(room);
    },
    junk: function (ms, pid) { var self = this; return ms.P[pid].hand.slice().sort(function (a, b) { return self.keep(ms, pid, a) - self.keep(ms, pid, b); })[0].id; },
    // 目前檯面上看起來最強的對手（食物袋是秘密，電腦也看不到，只看場上的物種）
    leader: function (ms, pid) {
      var best = null, bv = -1;
      ms.order.forEach(function (o) { if (o === pid) return; var v = 0; ms.P[o].sp.forEach(function (s) { v += s.pop + s.traits.length; }); if (v > bv) { bv = v; best = o; } });
      return best;
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      this.fix(ms);
      if (kind === "p_food" && ms.step === "food") {
        ms.order.forEach(function (pid) { if (!ms.P[pid].food) self.botFood(room, pid); });
        return this.toPlay(room);
      }
      if (ms.step === "play" && (kind === "p_turn" || kind === "p_bot")) {
        if (!ms.turns) return this.toFeed(room);
        if (kind === "p_bot") return this.botPlay(room, ms.turn);
        this.say(room, this.nm(ms, ms.turn) + " 時間到");
        return this.nextPlay(room);
      }
      if (ms.step === "feed" && (kind === "p_turn" || kind === "p_bot")) return this.botFeed(room, ms.turn);
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, players = {};
      this.fix(ms);
      ms.order.forEach(function (o) {
        var P = ms.P[o], open = o === pid || ms.step === "over", cover = !open && ms.step === "play" && ms.snap && ms.snap[o];
        players[o] = {
          name: self.nm(ms, o), bot: isBot(o), bag: open ? P.bag : null, hand: cover ? null : P.hand.length, chose: !!P.food, done: !!P.done, auto: o === pid && !!P.auto, score: open ? self.score(ms, o) : null,
          sp: (cover || P.sp).map(function (s) { return { id: s.id, bs: s.bs, pop: s.pop, food: s.food, fat: s.fat, done: !!s.done, sick: !!s.sick, dug: !!s.dug, traits: s.traits, hidden: o === pid ? s.hidden : s.hidden.map(function () { return { id: "?", t: "?" }; }), eat: ms.step === "feed" && ms.turn === o && self.canEat(ms, o, s) }; }),
        };
      });
      var me = ms.P[pid], need = 0, together = ms.step === "play" && ms.snap; // together：一起出牌中，別人的東西都用出牌前的樣子
      // 別人這回合吃到幾份不下發（加起來就是他的分數），結束後才給
      var report = ms.step === "food" || ms.step === "over" ? ms.report || null : null;
      if (report && ms.step !== "over") report = report.map(function (r) { return r.pid === pid ? r : Object.assign({}, r, { ate: null }); });
      if (ms.step === "feed") ms.order.forEach(function (o) { ms.P[o].sp.forEach(function (s) { if (self.eatsPlant(s)) need += Math.max(0, s.pop - s.food); }); });
      var v = {
        kind: "evolution", step: ms.step, order: ms.order, first: ms.order[ms.first], turn: ms.turn, turns: !!ms.turns, round: ms.round, lastRound: ms.lastRound, left: this.roundsLeft(ms, together), hole: ms.hole, scrap: ms.scrap || 0, need: need,
        players: players, hand: me ? me.hand : [], myFood: me && me.food ? me.food : null, traits: EV_TRAITS, kinds: EV_KIND, maxTraits: ms.maxTraits, deckN: ms.deck.length,
        foodCards: ms.step === "feed" || ms.step === "over" ? ms.foodCards || [] : null, report: report, names: ms.names, bots: ms.botNames,
        last: ms.last, final: ms.final || null, progress: ms.lastRound ? "最後一回合" : "第 " + ms.round + " 回合",
      };
      if (me && ms.step === "play" && ms.back) v.moved = JSON.parse(ms.back[pid]).hand.length !== me.hand.length; // 出過牌才能全部重來
      if (me && (ms.step === "food" || ms.step === "play")) {
        // 我的哪些物種，現在檯面上的肉食動物抓得到
        // 別人的手牌張數在一起出牌時不下發，所以判斷「智力丟得起幾張牌」也用出牌前的張數，提醒才不會跟著別人出牌改變
        var g = this.look(ms, pid), cards = {};
        ms.order.forEach(function (o) { cards[o] = together && ms.back && ms.back[o] ? JSON.parse(ms.back[o]).hand.length : g.P[o].hand.length; });
        v.risk = {};
        g.P[pid].sp.forEach(function (s) {
          var by = ms.order.filter(function (o) { return o !== pid && g.P[o].sp.some(function (h) { var k = self.needIgnore(g, o, h, pid, s); return k && k.pay <= cards[o]; }); });
          if (by.length) v.risk[s.id] = by;
        });
      }
      if (ms.step === "feed" && ms.turn === pid && me) {
        // 肉食動物可以獵捕的目標；抓不到的寫出原因
        v.targets = {}; v.why = {};
        me.sp.forEach(function (s) {
          if (!has(s, "carnivore") || s.done || !self.hungry(s)) return;
          v.targets[s.id] = self.preyOf(ms, pid, s).map(function (x) { return { o: x.o, t: x.t.id, need: x.need, pay: x.pay }; });
          v.why[s.id] = {};
          ms.order.forEach(function (o) { ms.P[o].sp.forEach(function (t) { if (t !== s && !v.targets[s.id].some(function (x) { return x.t === t.id; })) v.why[s.id][t.id] = self.whyNot(ms, pid, s, o, t); }); });
        });
      }
      return v;
    },
  };
  var EV_API = { EV: EV, EV_TRAITS: EV_TRAITS, evDeck: evDeck };
  if (typeof module !== "undefined") module.exports = EV_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
