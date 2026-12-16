// 娛樂聚寶盆：演化論（對戰，可以加電腦）
// 規則參考公開的遊戲規則；特性說明、卡片的食物數值是這裡自己設計的版本。
// 每人經營幾個物種：加特性、長大、繁衍，在水源區搶植物，肉食動物還能獵捕別人的物種。
// 吃到的食物、活著的族群數和特性數加起來，分數最高的人贏。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶", "🤖如意"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  // 遊戲中途離開的人：輪到他時由電腦代打，免得整局卡住
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  var EV = { food: 60, play: 150, feed: 60, botMs: 1400, maxStat: 6 };
  // 特性：n 名稱、d 說明、def 是否為防禦特性（智力可以忽略）
  var EV_TRAITS = {
    carnivore: { n: "肉食", d: "只能吃肉：攻擊體型比自己小的物種（可以是自己的），拿到等於對方體型的肉，對方族群 -1。不能吃植物。" },
    ambush: { n: "伏擊", d: "肉食時無視目標旁邊的「警戒叫聲」。" },
    burrowing: { n: "穴居", d: "吃飽（食物等於族群）後就不會被攻擊。", def: 1 },
    climbing: { n: "攀爬", d: "只有也會攀爬的肉食動物能攻擊牠。", def: 1 },
    cooperation: { n: "合作", d: "每次拿到食物，右邊的物種也從同一個來源拿 1 個。" },
    herding: { n: "群體防禦", d: "族群比牠多的肉食動物才能攻擊牠。", def: 1 },
    fat: { n: "脂肪組織", d: "吃飽後還能多存食物（最多等於體型），下一輪先拿來吃。" },
    fertile: { n: "多產", d: "進食開始時，如果水源區有植物，族群 +1。" },
    foraging: { n: "覓食", d: "從水源區一次拿 2 個植物。" },
    shell: { n: "硬殼", d: "被攻擊時體型 +4。", def: 1 },
    horns: { n: "犄角", d: "攻擊牠的肉食動物族群 -1。" },
    intelligence: { n: "智力", d: "肉食：每丟 1 張手牌可以忽略目標的 1 個防禦特性。草食：丟 1 張手牌從食物庫拿 2 個植物（每次進食一次）。" },
    longneck: { n: "長頸", d: "進食開始時，從食物庫多拿 1 個植物。" },
    pack: { n: "群獵", d: "攻擊時體型加上自己的族群數。" },
    scavenger: { n: "食腐", d: "每當有肉食動物獵捕成功，牠就從食物庫拿 1 塊肉。" },
    symbiosis: { n: "共生", d: "右邊的物種體型比牠大時，不會被攻擊。", def: 1 },
    warning: { n: "警戒叫聲", d: "左右兩邊的物種不會被攻擊（除非攻擊者有伏擊）。", def: 1 },
  };
  var EV_FOOD = [0, 1, 2, 3, 4, 5, 6];
  var EV_CARN = [-1, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6];
  function evDeck() {
    var d = [], n = 0;
    Object.keys(EV_TRAITS).forEach(function (t) { (t === "carnivore" ? EV_CARN : EV_FOOD).forEach(function (f) { d.push({ id: "v" + (n++), t: t, f: f }); }); });
    return shuffle(d);
  }
  function has(sp, t) { return sp.traits.some(function (x) { return x.t === t; }); }
  // 智力可以忽略的防禦特性
  var EV_DEF = ["shell", "climbing", "burrowing", "herding", "warning", "symbiosis"];

  Room.modes.evolution = {
    name: "演化論", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 6) fail("演化論最多 6 個人");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 6 - humans.length);
      if (humans.length + bots < 2) fail("演化論至少要 2 個位子，請加電腦玩家");
      ms.order = humans.slice(); ms.names = {}; ms.botNames = {};
      var names = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = names[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (id) { ms.names[id] = isBot(id) ? ms.botNames[id] : (room.player(id) || {}).name; });
      ms.deck = evDeck(); ms.dis = [];
      if (ms.order.length === 2) ms.deck.splice(0, 40);
      ms.maxTraits = ms.order.length === 2 ? 2 : 3;
      ms.P = {};
      ms.nextSid = 0;
      ms.order.forEach(function (pid) { ms.P[pid] = { hand: [], sp: [this.newSp(ms)], bag: 0, food: null }; }, this);
      ms.hole = 0; ms.first = 0; ms.round = 0; ms.lastRound = false;
      bannerOf(room, "演化論", "讓你的物種適應環境：長大、繁衍、長出特性，搶食物活下去！");
      this.newRound(room);
    },
    newSp: function (ms) { return { id: "s" + (ms.nextSid++), bs: 1, pop: 1, food: 0, fat: 0, traits: [], hidden: [] }; },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    nm: function (ms, pid) { return ms.names[pid] || "?"; },
    draw: function (room, pid, n) {
      var ms = room.ms;
      for (var i = 0; i < n; i++) {
        if (!ms.deck.length) {
          if (!ms.dis.length) return;
          ms.deck = shuffle(ms.dis); ms.dis = [];
          if (!ms.lastRound) { ms.lastRound = true; this.say(room, "牌堆洗過一輪了，這是最後一回合！"); }
        }
        ms.P[pid].hand.push(ms.deck.pop());
      }
    },
    seat: function (ms, k) { return ms.order[(ms.first + k) % ms.order.length]; },
    newRound: function (room) {
      var ms = room.ms, self = this;
      ms.round++; room.qIdx = ms.round;
      ms.order.forEach(function (pid) { ms.P[pid].food = null; self.draw(room, pid, 3 + ms.P[pid].sp.length); });
      ms.step = "food";
      this.say(room, "第 " + ms.round + " 回合：每人挑一張牌蓋在水源區當食物卡");
      ms.order.forEach(function (pid) { if (isBot(pid) || gone(room, pid)) self.botFood(room, pid); });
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
      var ms = room.ms;
      ms.step = "play"; ms.k = 0; ms.turn = this.seat(ms, 0);
      this.say(room, "出牌：從 " + this.nm(ms, ms.turn) + " 開始，輪流打出特性、長大或增加新物種");
      this.turnTimer(room, EV.play);
    },
    turnTimer: function (room, sec) {
      var ms = room.ms;
      var auto = isBot(ms.turn) || gone(room, ms.turn);
      room.setTimer(auto ? EV.botMs + Math.floor(Math.random() * 600) : sec * 1000, auto ? "p_bot" : "p_turn");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, P = ms.P[pid], self = this;
      if (!P) fail("你不在這局遊戲裡");
      if (ms.step === "over") fail("遊戲結束了");
      if (a === "food") {
        if (ms.step !== "food") fail("現在不是選食物卡");
        if (P.food) fail("已經選好了");
        P.food = this.takeCard(ms, pid, d.card);
        if (this.allFood(ms)) { room.clearTimer(); return this.toPlay(room); }
        return;
      }
      if (ms.step === "play") {
        if (ms.turn !== pid) fail("還沒輪到你");
        if (a === "done") return this.nextPlay(room);
        var c = this.takeCard(ms, pid, d.card);
        try {
          if (a === "trait") {
            var sp = this.spOf(ms, pid, d.sp), all = sp.traits.concat(sp.hidden);
            if (all.some(function (x) { return x.t === c.t; })) fail("同一個物種不能有重複的特性");
            if (all.length >= ms.maxTraits) {
              var rp = String(d.replace || "");
              var li = sp.traits.findIndex(function (x) { return x.id === rp; }), hi = sp.hidden.findIndex(function (x) { return x.id === rp; });
              if (li < 0 && hi < 0) fail("這個物種的特性滿了，要選一個換掉");
              ms.dis.push(li >= 0 ? sp.traits.splice(li, 1)[0] : sp.hidden.splice(hi, 1)[0]);
            }
            sp.hidden.push(c);
            this.say(room, this.nm(ms, pid) + " 幫一個物種蓋了一張特性");
          } else if (a === "newsp") {
            var ns = this.newSp(ms);
            if (d.side === "left") P.sp.unshift(ns); else P.sp.push(ns);
            ms.dis.push(c);
            this.say(room, this.nm(ms, pid) + " 演化出一個新物種");
          } else if (a === "bs" || a === "pop") {
            var s2 = this.spOf(ms, pid, d.sp);
            if (s2[a] >= EV.maxStat) fail(a === "bs" ? "體型最大 6" : "族群最多 6");
            s2[a]++;
            ms.dis.push(c);
            this.say(room, this.nm(ms, pid) + " 讓一個物種" + (a === "bs" ? "體型" : "族群") + " +1");
          } else fail("無效的動作");
        } catch (e) { P.hand.push(c); throw e; }
        if (!P.hand.length) return this.nextPlay(room);
        return;
      }
      if (ms.step === "feed") {
        if (ms.turn !== pid) fail("還沒輪到你");
        if (a === "eat") return this.eat(room, pid, d);
        if (a === "stop") {
          var s3 = this.spOf(ms, pid, d.sp);
          s3.done = true;
          this.say(room, this.nm(ms, pid) + " 的肉食動物不再獵捕了");
          return this.nextFeed(room);
        }
      }
      fail("現在不能這樣做");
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
      ms.order.forEach(function (pid) {
        var P = ms.P[pid];
        P.sp.forEach(function (s) { s.traits = s.traits.concat(s.hidden); s.hidden = []; s.food = 0; s.done = false; });
        if (P.food) { sum += P.food.f; ms.dis.push(P.food); }
      });
      ms.foodCards = ms.order.map(function (pid) { return { pid: pid, f: ms.P[pid].food ? ms.P[pid].food.f : 0, t: ms.P[pid].food ? ms.P[pid].food.t : null }; });
      ms.order.forEach(function (pid) { ms.P[pid].food = null; });
      ms.hole = Math.max(0, ms.hole + sum);
      var notes = ["食物卡加起來 " + (sum >= 0 ? "+" : "") + sum + "，水源區有 " + ms.hole + " 個植物"];
      // 多產、脂肪、長頸
      ms.order.forEach(function (pid) {
        ms.P[pid].sp.forEach(function (s) {
          if (has(s, "fertile") && ms.hole > 0 && s.pop < EV.maxStat) { s.pop++; notes.push(self.nm(ms, pid) + " 的多產物種族群 +1"); }
          if (s.fat) { var mv = Math.min(s.fat, s.pop); s.food += mv; s.fat -= mv; }
        });
      });
      ms.order.forEach(function (pid) {
        ms.P[pid].sp.forEach(function (s) { if (has(s, "longneck") && self.hungry(s)) self.give(ms, pid, s, "bank", 1, {}); });
      });
      this.say(room, notes.join("；"));
      ms.step = "feed"; ms.k = -1;
      this.nextFeed(room);
    },
    hungry: function (s) { return s.food < s.pop; },
    wantsFat: function (s) { return has(s, "fat") && s.food >= s.pop && s.fat < s.bs; },
    // 給一個物種食物（src: "hole" 水源區、"bank" 食物庫）；觸發合作
    give: function (ms, pid, s, src, n, seen) {
      var got = 0;
      for (var i = 0; i < n; i++) {
        if (src === "hole" && ms.hole <= 0) break;
        if (s.food < s.pop) s.food++;
        else if (has(s, "fat") && s.fat < s.bs) s.fat++;
        else break;
        if (src === "hole") ms.hole--;
        got++;
      }
      if (got && has(s, "cooperation") && !seen[s.id]) {
        seen[s.id] = 1;
        var L = ms.P[pid].sp, j = L.indexOf(s);
        if (L[j + 1]) this.give(ms, pid, L[j + 1], src, 1, seen);
      }
      return got;
    },
    // 能不能攻擊（ignore：智力忽略的防禦特性）
    canAttack: function (ms, apid, A, vpid, V, ignore) {
      ignore = ignore || [];
      if (A === V) return "不能攻擊自己";
      if (!has(A, "carnivore")) return "不是肉食動物";
      var ig = function (t) { return ignore.indexOf(t) >= 0; };
      var atk = A.bs + (has(A, "pack") ? A.pop : 0), def = V.bs + (has(V, "shell") && !ig("shell") ? 4 : 0);
      if (atk <= def) return "體型不夠大";
      if (has(V, "climbing") && !ig("climbing") && !has(A, "climbing")) return "對方會攀爬";
      if (has(V, "burrowing") && !ig("burrowing") && V.food >= V.pop) return "對方吃飽躲進洞裡";
      if (has(V, "herding") && !ig("herding") && A.pop <= V.pop) return "對方群體防禦";
      var L = ms.P[vpid].sp, j = L.indexOf(V);
      if (!has(A, "ambush") && !ig("warning") && ((L[j - 1] && has(L[j - 1], "warning")) || (L[j + 1] && has(L[j + 1], "warning")))) return "旁邊有警戒叫聲";
      if (has(V, "symbiosis") && !ig("symbiosis") && L[j + 1] && L[j + 1].bs > V.bs) return "對方有共生保護";
      return null;
    },
    // 要攻擊這個物種，最少得忽略哪些防禦特性（[] 表示直接就能攻擊；null 表示怎樣都不行）
    needIgnore: function (ms, apid, A, vpid, V) {
      if (!this.canAttack(ms, apid, A, vpid, V)) return [];
      if (!has(A, "intelligence") || this.canAttack(ms, apid, A, vpid, V, EV_DEF)) return null;
      var best = null;
      for (var m = 1; m < 1 << EV_DEF.length; m++) {
        var set = EV_DEF.filter(function (t, i) { return m & (1 << i); });
        if (best && set.length >= best.length) continue;
        if (!this.canAttack(ms, apid, A, vpid, V, set)) best = set;
      }
      return best;
    },
    // 某個物種現在能不能吃東西
    canEat: function (ms, pid, s) {
      if (s.done) return false;
      if (!this.hungry(s) && !this.wantsFat(s)) return false;
      if (has(s, "carnivore")) {
        if (!this.hungry(s)) return false;
        var self = this, cards = ms.P[pid].hand.length;
        return ms.order.some(function (v) { return ms.P[v].sp.some(function (t) { var need = self.needIgnore(ms, pid, s, v, t); return need && need.length <= cards; }); });
      }
      return ms.hole > 0 || (has(s, "intelligence") && ms.P[pid].hand.length > 0);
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
    eat: function (room, pid, d) {
      var ms = room.ms, P = ms.P[pid], s = this.spOf(ms, pid, d.sp), self = this;
      if (!this.canEat(ms, pid, s)) fail("這個物種現在不能吃");
      if (has(s, "carnivore")) {
        var vpid = String(d.owner), V = ms.P[vpid] && ms.P[vpid].sp.filter(function (x) { return x.id === String(d.target); })[0];
        if (!V) fail("選一個要獵捕的物種");
        var ignore = String(d.ignore || "").split(",").filter(Boolean);
        if (ignore.length && !has(s, "intelligence")) fail("要有智力才能忽略防禦");
        if (ignore.length > P.hand.length) fail("手牌不夠");
        var why = this.canAttack(ms, pid, s, vpid, V, ignore);
        if (why) fail("不能攻擊：" + why);
        var pay = String(d.cards || "").split(",").filter(Boolean);
        if (pay.length) {
          if (pay.length !== ignore.length || pay.some(function (id, k) { return pay.indexOf(id) !== k || !P.hand.some(function (c) { return c.id === id; }); })) fail("要丟 " + ignore.length + " 張手牌");
          pay.forEach(function (id) { ms.dis.push(self.takeCard(ms, pid, id)); });
        } else for (var i = 0; i < ignore.length; i++) ms.dis.push(P.hand.shift());
        var text = this.nm(ms, pid) + " 的肉食動物" + (ignore.length ? "用智力（丟 " + ignore.length + " 張牌）繞過" + ignore.map(function (t) { return "「" + EV_TRAITS[t].n + "」"; }).join("") + "，" : "") + "獵捕了" + (vpid === pid ? "自己" : " " + this.nm(ms, vpid) + " ") + "的物種";
        if (has(V, "horns")) { s.pop--; text += "，被犄角撞傷（族群 -1）"; if (s.food > s.pop) { P.bag += s.food - s.pop; s.food = s.pop; } }
        V.pop--;
        if (V.food > V.pop) { ms.P[vpid].bag += V.food - V.pop; V.food = V.pop; }
        if (V.pop <= 0) { this.extinct(room, vpid, V); text += "，對方滅絕了"; }
        if (s.pop <= 0) { this.extinct(room, pid, s); text += "，自己也滅絕了"; }
        else this.give(ms, pid, s, "bank", V.bs, {});
        // 食腐
        ms.order.forEach(function (o) { ms.P[o].sp.forEach(function (x) { if (has(x, "scavenger") && (self.hungry(x) || self.wantsFat(x))) self.give(ms, o, x, "bank", 1, {}); }); });
        this.say(room, text);
      } else if (d.smart) {
        if (!has(s, "intelligence")) fail("沒有智力");
        if (!P.hand.length) fail("沒有手牌可以丟");
        ms.dis.push(this.takeCard(ms, pid, d.card || P.hand[0].id));
        this.give(ms, pid, s, "bank", 2, {});
        this.say(room, this.nm(ms, pid) + " 的聰明物種丟一張牌，從食物庫拿 2 個植物");
      } else {
        if (ms.hole <= 0) fail("水源區沒有植物了");
        var n = this.give(ms, pid, s, "hole", has(s, "foraging") ? 2 : 1, {});
        this.say(room, this.nm(ms, pid) + " 的物種吃了 " + n + " 個植物（水源區剩 " + ms.hole + "）");
      }
      return this.nextFeed(room);
    },
    extinct: function (room, pid, s) {
      var ms = room.ms, L = ms.P[pid].sp, j = L.indexOf(s);
      if (j < 0) return;
      L.splice(j, 1);
      ms.P[pid].bag += s.food;
      s.traits.concat(s.hidden).forEach(function (c) { ms.dis.push(c); });
      this.draw(room, pid, s.traits.length + s.hidden.length);
    },
    endRound: function (room) {
      var ms = room.ms, self = this, notes = [];
      ms.order.forEach(function (pid) {
        var P = ms.P[pid];
        P.sp.slice().forEach(function (s) {
          if (s.food < s.pop) { s.pop = s.food; if (s.pop <= 0) { self.extinct(room, pid, s); notes.push(self.nm(ms, pid) + " 有一個物種餓死滅絕了"); return; } }
          P.bag += s.food; s.food = 0; s.done = false;
        });
        if (!P.sp.length) P.sp.push(self.newSp(ms));
      });
      if (notes.length) this.say(room, notes.join("；"));
      if (ms.lastRound) return this.endGame(room);
      ms.first = (ms.first + 1) % ms.order.length;
      this.newRound(room);
    },
    score: function (ms, pid) {
      var P = ms.P[pid], s = P.bag;
      P.sp.forEach(function (x) { s += x.pop + x.traits.length; });
      return s;
    },
    endGame: function (room) {
      var ms = room.ms, self = this, sc = {};
      ms.order.forEach(function (pid) { sc[pid] = self.score(ms, pid); if (!isBot(pid) && room.player(pid)) room.scores[pid] = sc[pid]; });
      var rank = ms.order.slice().sort(function (a, b) { return sc[b] - sc[a]; }), top = sc[rank[0]];
      var wins = rank.filter(function (id) { return sc[id] === top; });
      ms.final = { winners: wins.map(function (id) { return self.nm(ms, id); }), unit: "分", rank: rank.map(function (id) { return { name: self.nm(ms, id), score: sc[id], bot: isBot(id) }; }) };
      ms.step = "over";
      room.clearTimer(); room.status = "ended";
      room.winnerId = wins.filter(function (id) { return !isBot(id); })[0] || null;
      this.say(room, "遊戲結束！" + ms.final.winners.join("、") + " 獲勝");
    },
    // ── 電腦 ──
    botFood: function (room, pid) {
      var ms = room.ms, P = ms.P[pid], carn = P.sp.some(function (s) { return has(s, "carnivore") || s.hidden.some(function (x) { return x.t === "carnivore"; }); });
      var h = P.hand.slice().sort(function (a, b) { return a.f - b.f; });
      if (!h.length) return;
      var c = carn ? h[0] : h[h.length - 1];
      P.food = this.takeCard(ms, pid, c.id);
    },
    botPlay: function (room, pid) {
      var ms = room.ms, P = ms.P[pid], self = this;
      var pref = ["foraging", "longneck", "fat", "herding", "climbing", "shell", "burrowing", "cooperation", "fertile", "warning", "horns", "symbiosis", "intelligence", "scavenger", "pack", "ambush", "carnivore"];
      var guard = 0;
      while (P.hand.length > 1 && guard++ < 12) {
        P.hand.sort(function (a, b) { return pref.indexOf(a.t) - pref.indexOf(b.t); });
        var small = P.sp.filter(function (s) { return s.pop < 3; })[0], noTrait = P.sp.filter(function (s) { return s.traits.length + s.hidden.length < Math.min(2, ms.maxTraits); })[0];
        try {
          if (P.sp.length < 3 && Math.random() < 0.35) this.act(room, pid, "newsp", { card: P.hand[P.hand.length - 1].id, side: "right" });
          else if (noTrait) {
            var tc = P.hand.filter(function (c) { return !noTrait.traits.concat(noTrait.hidden).some(function (x) { return x.t === c.t; }) && (c.t !== "carnivore" || Math.random() < 0.3); })[0];
            if (tc) this.act(room, pid, "trait", { card: tc.id, sp: noTrait.id }); else break;
          } else if (small) this.act(room, pid, "pop", { card: P.hand[P.hand.length - 1].id, sp: small.id });
          else {
            var grow = P.sp.filter(function (s) { return s.bs < 4; })[0];
            if (grow) this.act(room, pid, "bs", { card: P.hand[P.hand.length - 1].id, sp: grow.id }); else break;
          }
        } catch (e) { break; }
        if (ms.turn !== pid || ms.step !== "play") return;
      }
      if (ms.turn === pid && ms.step === "play") this.nextPlay(room);
    },
    botFeed: function (room, pid) {
      var ms = room.ms, P = ms.P[pid], self = this;
      var eaters = P.sp.filter(function (s) { return self.canEat(ms, pid, s); });
      if (!eaters.length) return this.nextFeed(room);
      var herb = eaters.filter(function (s) { return !has(s, "carnivore"); }).sort(function (a, b) { return (b.pop - b.food) - (a.pop - a.food); })[0];
      if (herb) {
        if (ms.hole > 0) return this.eat(room, pid, { sp: herb.id });
        return this.eat(room, pid, { sp: herb.id, smart: 1 });
      }
      var C = eaters[0], best = null;
      ms.order.forEach(function (v) { ms.P[v].sp.forEach(function (t) { var need = self.needIgnore(ms, pid, C, v, t); if (need && need.length <= P.hand.length) { var sc = t.bs * 10 + (v === pid ? -100 : 0) - need.length * 12; if (!best || sc > best.sc) best = { v: v, t: t, sc: sc, need: need }; } }); });
      if (best && (best.v !== pid || C.food === 0)) return this.eat(room, pid, { sp: C.id, owner: best.v, target: best.t.id, ignore: best.need.join(",") });
      C.done = true;
      return this.nextFeed(room);
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_food" && ms.step === "food") {
        ms.order.forEach(function (pid) { if (!ms.P[pid].food) self.botFood(room, pid); });
        return this.toPlay(room);
      }
      if (ms.step === "play" && (kind === "p_turn" || kind === "p_bot")) {
        if (kind === "p_bot") return this.botPlay(room, ms.turn);
        this.say(room, this.nm(ms, ms.turn) + " 時間到");
        return this.nextPlay(room);
      }
      if (ms.step === "feed" && (kind === "p_turn" || kind === "p_bot")) return this.botFeed(room, ms.turn);
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, players = {};
      ms.order.forEach(function (o) {
        var P = ms.P[o];
        players[o] = {
          name: self.nm(ms, o), bot: isBot(o), bag: o === pid || ms.step === "over" ? P.bag : null, hand: P.hand.length, chose: !!P.food, score: o === pid || ms.step === "over" ? self.score(ms, o) : null,
          sp: P.sp.map(function (s) { return { id: s.id, bs: s.bs, pop: s.pop, food: s.food, fat: s.fat, done: !!s.done, traits: s.traits, hidden: o === pid ? s.hidden : s.hidden.map(function () { return { id: "?", t: "?" }; }), eat: ms.step === "feed" && ms.turn === o && self.canEat(ms, o, s) }; }),
        };
      });
      var me = ms.P[pid];
      var v = {
        kind: "evolution", step: ms.step, order: ms.order, first: ms.order[ms.first], turn: ms.turn, round: ms.round, lastRound: ms.lastRound, hole: ms.hole,
        players: players, hand: me ? me.hand : [], myFood: me && me.food ? me.food : null, traits: EV_TRAITS, maxTraits: ms.maxTraits, deckN: ms.deck.length,
        foodCards: ms.step === "feed" || ms.step === "over" ? ms.foodCards || [] : null, names: ms.names, bots: ms.botNames,
        last: ms.last, final: ms.final || null, progress: "第 " + ms.round + " 回合" + (ms.lastRound ? "（最後一回合）" : ""),
      };
      // 肉食動物可以攻擊的目標
      if (ms.step === "feed" && ms.turn === pid && me) {
        v.targets = {};
        me.sp.forEach(function (s) {
          if (!has(s, "carnivore") || !self.canEat(ms, pid, s)) return;
          var list = [];
          ms.order.forEach(function (o) { ms.P[o].sp.forEach(function (t) { var need = self.needIgnore(ms, pid, s, o, t); if (need && need.length <= me.hand.length) list.push({ o: o, t: t.id, need: need }); }); });
          v.targets[s.id] = list;
        });
      }
      return v;
    },
  };
  var EV_API = { EV: EV, EV_TRAITS: EV_TRAITS, evDeck: evDeck };
  if (typeof module !== "undefined") module.exports = EV_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
