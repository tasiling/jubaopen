// 娛樂聚寶盆：我是大老闆（談判，3～6 個位子，可以加電腦）
// 規則參考公開的遊戲規則；版圖上的 16 筆生意、六大家族和說明文字都是這裡自己做的版本。
// 錢幣標記停在哪一筆生意，輪到的人就可以當「老闆」去談：湊齊生意要的投資家族，跟提供家族的人談好怎麼分股份。
// 談判時大家都能出影響卡：派家族去旅行、打出家族卡頂替、三張招募卡搶走投資人、喊「我是大老闆」搶走老闆位子、用阻止卡取消上一張。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶", "🤖金金"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  // 秒數：輪到你、談判（老闆換人後至少還有 boss 秒）、丟牌、阻止卡可以出的時間、大家都同意後自動成交、真人多久沒回應提案就當作不同意
  var BS = { turn: 60, nego: 150, boss: 45, discard: 30, stop: 7, close: 4, hand: 12, must: 10, reply: 40 };
  var FAM = [
    { n: "龍家", s: "龍" }, { n: "鯨家", s: "鯨" }, { n: "竹家", s: "竹" },
    { n: "獅家", s: "獅" }, { n: "鳶家", s: "鳶" }, { n: "狐家", s: "狐" },
  ];
  // 16 筆生意：must 一定要有的家族；opt 裡面要再選 need 個；sh 股數
  var SPACES = [
    { city: "台北", must: [0], opt: [1, 2], need: 1, sh: 4 },
    { city: "香港", must: [1], opt: [3, 4], need: 1, sh: 4 },
    { city: "東京", must: [2, 3], opt: [], need: 0, sh: 4 },
    { city: "首爾", must: [4], opt: [0, 5], need: 1, sh: 4 },
    { city: "上海", must: [5], opt: [1, 2, 3], need: 1, sh: 5 },
    { city: "新加坡", must: [0, 1], opt: [4, 5], need: 1, sh: 6 },
    { city: "曼谷", must: [], opt: [0, 2, 4], need: 2, sh: 4 },
    { city: "雪梨", must: [3], opt: [0, 1, 5], need: 2, sh: 6 },
    { city: "墨爾本", must: [2], opt: [3, 4, 5], need: 2, sh: 6 },
    { city: "杜拜", must: [4, 5], opt: [0, 2], need: 1, sh: 7 },
    { city: "倫敦", must: [], opt: [1, 3, 5], need: 2, sh: 4 },
    { city: "巴黎", must: [0, 3], opt: [1, 4], need: 1, sh: 7 },
    { city: "紐約", must: [1, 2], opt: [0, 3, 5], need: 2, sh: 9 },
    { city: "溫哥華", must: [5], opt: [2, 4], need: 1, sh: 5 },
    { city: "舊金山", must: [3, 4], opt: [], need: 0, sh: 4 },
    { city: "澳門", must: [0], opt: [1, 2, 3, 4, 5], need: 3, sh: 9 },
  ];
  // 第幾筆生意每股值幾萬；做完第 10 筆起，擲到這些點數遊戲就結束（第 15 筆一定結束）
  var TILES = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
  var ENDS = { 10: [6], 11: [5, 6], 12: [4, 5, 6], 13: [3, 4, 5, 6], 14: [2, 3, 4, 5, 6] };
  var KIND = { travel: "旅行", clan: "家族卡", recruit: "招募", boss: "我是大老闆", stop: "阻止" };

  function makeDeck() {
    var d = [], id = 0, f, i;
    for (f = 0; f < 6; f++) for (i = 0; i < 3; i++) d.push({ id: "k" + id++, k: "travel", f: f });
    for (i = 0; i < 3; i++) d.push({ id: "k" + id++, k: "travel", f: -1 });
    for (f = 0; f < 6; f++) for (i = 0; i < 4; i++) d.push({ id: "k" + id++, k: "clan", f: f });
    for (i = 0; i < 33; i++) d.push({ id: "k" + id++, k: "recruit" });
    for (i = 0; i < 10; i++) d.push({ id: "k" + id++, k: "boss" });
    for (i = 0; i < 10; i++) d.push({ id: "k" + id++, k: "stop" });
    return d;
  }
  function need(sp) { return sp.must.length + sp.need; }

  Room.modes.boss = {
    name: "我是大老闆", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 6) fail("我是大老闆最多 6 位玩家");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 6 - humans.length);
      if (humans.length + bots < 3) fail("我是大老闆至少需要 3 個位子，請加入電腦玩家");
      ms.order = humans.slice(); ms.names = {}; ms.botNames = {};
      var bn = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = bn[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (p) { ms.names[p] = isBot(p) ? ms.botNames[p] : (room.player(p) || {}).name; });
      var n = ms.order.length;
      // 投資人：3 個人每人兩位；4、5 個人每人一位，多的先放在版圖旁邊（要先招募走）；6 個人每人一位
      var fams = shuffle([0, 1, 2, 3, 4, 5]);
      ms.inv = [null, null, null, null, null, null];
      fams.forEach(function (f, j) { if (n === 3) ms.inv[f] = ms.order[j % 3]; else if (j < n) ms.inv[f] = ms.order[j]; });
      ms.deck = shuffle(makeDeck()); ms.disc = [];
      ms.hand = {}; ms.money = {};
      var self = this;
      ms.order.forEach(function (p) { ms.hand[p] = []; ms.money[p] = 0; for (var k = 0; k < 5; k++) ms.hand[p].push(self.draw(ms)); });
      ms.covered = SPACES.map(function () { return false; });
      ms.pos = Math.floor(Math.random() * SPACES.length);
      ms.done = 0; ms.lp = null; ms.ng = null; ms.die = null; ms.feed = []; ms.fseq = 0; ms.failN = {};
      ms.k = Math.floor(Math.random() * n);
      bannerOf(room, "我是大老闆", "擔任老闆湊齊投資家族、談妥金錢的分配；搶生意時喊出「我是大老闆」。金錢最多的玩家獲勝。");
      this.beginTurn(room);
    },
    say: function (room, text, ex) {
      var ms = room.ms;
      ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 };
      ms.fseq++; ms.feed.push(Object.assign({ seq: ms.fseq, text: text }, ex || {}));
      if (ms.feed.length > 14) ms.feed.shift();
      room.addLog(text);
    },
    nm: function (ms, p) { return ms.names[p] || "?"; },
    fn: function (f) { return f < 0 ? "任何家族" : FAM[f].n; },
    draw: function (ms) {
      if (!ms.deck.length) { ms.deck = shuffle(ms.disc); ms.disc = []; }
      return ms.deck.pop();
    },
    auto: function (room, p) { return isBot(p) || gone(room, p); },
    beginTurn: function (room) {
      var ms = room.ms;
      ms.turn = ms.order[ms.k]; ms.step = "turn"; ms.ng = null;
      ms.t = { rolled: false, startN: ms.hand[ms.turn].length };
      this.say(room, "輪到 " + this.nm(ms, ms.turn), { kind: "turn", by: ms.turn });
      room.setTimer(this.auto(room, ms.turn) ? room.think("board") : BS.turn * 1000, this.auto(room, ms.turn) ? "t_bot" : "t_turn");
    },
    endTurn: function (room, from) {
      var ms = room.ms;
      ms.k = (ms.order.indexOf(from) + 1) % ms.order.length;
      this.beginTurn(room);
    },
    mustDeal: function (ms) { return ms.t && ms.t.startN >= BS.must; },
    move: function (ms, d) {
      var p = ms.pos;
      for (var i = 0; i < d; i++) { do { p = (p + 1) % SPACES.length; } while (ms.covered[p]); }
      ms.pos = p;
    },
    nextFree: function (ms) {
      if (ms.covered.every(Boolean)) return;
      var p = ms.pos;
      do { p = (p + 1) % SPACES.length; } while (ms.covered[p]);
      ms.pos = p;
    },
    takeCard: function (ms, p, id, kind) {
      var H = ms.hand[p], i = H.findIndex(function (c) { return c.id === id; });
      if (i < 0) fail("你的手牌中沒有這張卡");
      if (kind && H[i].k !== kind) fail("這不是" + KIND[kind] + "卡");
      return H.splice(i, 1)[0];
    },
    // ── 談判 ──
    openNego: function (room, pid) {
      var ms = room.ms, sp = SPACES[ms.pos];
      ms.step = "nego";
      ms.ng = { sp: ms.pos, boss: pid, opener: pid, V: TILES[ms.done], S: sp.sh, trav: {}, clans: [], offer: null, oseq: 0, yes: {}, ask: {}, seq: 0, closeAt: null, tries: {}, acted: {} };
      ms.lp = null;
      this.say(room, this.nm(ms, pid) + "：「來談這筆生意！」" + sp.city + "（" + sp.sh + " 股，每股 " + ms.ng.V + " 萬）", { kind: "open", by: pid });
      room.setTimer(BS.nego * 1000, "n_time");
      // 老闆自己就湊得齊：直接成交，錢全部是他的
      var use = this.selfUse(ms, pid);
      if (use) { ms.ng.offer = { use: use, sh: {} }; ms.ng.oseq = 1; return this.close(room, "老闆自己的投資人已湊齊"); }
      this.changed(room);
    },
    // 這個家族現在誰能提供：沒被派去旅行的投資人本人，或桌上的家族卡
    providers: function (ms, f) {
      var ng = ms.ng, out = [];
      if (ms.inv[f] && !ng.trav[f]) out.push({ p: ms.inv[f], via: "inv" });
      ng.clans.forEach(function (c) { if (c.f === f && !out.some(function (x) { return x.p === c.by; })) out.push({ p: c.by, via: "clan", cid: c.id }); });
      return out;
    },
    canGive: function (ms, f, p) { return this.providers(ms, f).some(function (x) { return x.p === p; }); },
    selfUse: function (ms, pid) {
      var sp = SPACES[ms.ng.sp], self = this, use = {};
      if (!sp.must.every(function (f) { return self.canGive(ms, f, pid); })) return null;
      sp.must.forEach(function (f) { use[f] = pid; });
      var got = sp.opt.filter(function (f) { return self.canGive(ms, f, pid); }).slice(0, sp.need);
      if (got.length < sp.need) return null;
      got.forEach(function (f) { use[f] = pid; });
      return use;
    },
    checkOffer: function (ms, offer) {
      var sp = SPACES[ms.ng.sp], self = this, use = offer.use || {}, fs = Object.keys(use).map(Number);
      var why = null;
      sp.must.forEach(function (f) { if (use[f] == null) why = why || ("必須有" + FAM[f].n); });
      var optN = fs.filter(function (f) { return sp.opt.indexOf(f) >= 0; }).length;
      if (!why && optN !== sp.need) why = sp.need ? "選填的家族須剛好選擇 " + sp.need + " 個" : "這筆生意不需要其他家族";
      fs.forEach(function (f) {
        if (sp.must.indexOf(f) < 0 && sp.opt.indexOf(f) < 0) why = why || (FAM[f].n + "不在這筆生意中");
        else if (!self.canGive(ms, f, use[f])) why = why || (self.nm(ms, use[f]) + " 目前無法提供" + FAM[f].n);
      });
      var tot = 0;
      Object.keys(offer.sh || {}).forEach(function (p) {
        var v = offer.sh[p];
        if (!(v >= 0 && Math.floor(v) === v)) why = why || "股數須為整數";
        if (ms.order.indexOf(p) < 0) why = why || "沒有這個玩家";
        if (p !== ms.ng.boss) tot += v;
      });
      if (tot > ms.ng.S) why = why || "分配的股數超過 " + ms.ng.S + " 股";
      return why;
    },
    // 提案裡需要點頭的人（不包括老闆自己）
    needYes: function (ms) {
      var ng = ms.ng, use = (ng.offer && ng.offer.use) || {}, out = [];
      Object.keys(use).forEach(function (f) { var p = use[f]; if (p !== ng.boss && out.indexOf(p) < 0) out.push(p); });
      return out;
    },
    ready: function (ms) {
      var ng = ms.ng;
      if (!ng.offer || this.checkOffer(ms, ng.offer)) return false;
      return this.needYes(ms).every(function (p) { return ng.yes[p] === true; });
    },
    // 談判狀態有變：重新排電腦的反應；大家都同意了就倒數自動成交
    changed: function (room) {
      var ms = room.ms, ng = ms.ng, self = this;
      ng.seq++;
      ng.closeAt = null;
      if (this.ready(ms)) {
        ng.closeAt = room.now() + BS.close * 1000;
        room.later(BS.close * 1000, "close", { seq: ng.seq });
      }
      ms.order.forEach(function (p) { if (self.auto(room, p)) room.later(room.think("small"), "look", { p: p, seq: ng.seq }); });
    },
    close: function (room, why) {
      var ms = room.ms, ng = ms.ng, sp = SPACES[ng.sp], self = this, use = ng.offer.use, sh = ng.offer.sh || {};
      room.clearTimer();
      var given = 0, pay = {};
      Object.keys(sh).forEach(function (p) { if (p !== ng.boss && sh[p] > 0) { pay[p] = sh[p] * ng.V; given += sh[p]; } });
      pay[ng.boss] = (pay[ng.boss] || 0) + (ng.S - given) * ng.V;
      Object.keys(pay).forEach(function (p) { ms.money[p] += pay[p]; });
      // 用到的家族卡丟掉，沒用到的拿回手上
      var usedClan = {};
      Object.keys(use).forEach(function (f) {
        f = Number(f); var p = use[f];
        if (!(ms.inv[f] === p && !ng.trav[f])) { var c = ng.clans.find(function (x) { return x.f === f && x.by === p && !usedClan[x.id]; }); if (c) usedClan[c.id] = 1; }
      });
      ng.clans.forEach(function (c) { if (usedClan[c.id]) ms.disc.push({ id: c.id, k: "clan", f: c.f }); else ms.hand[c.by].push({ id: c.id, k: "clan", f: c.f }); });
      ms.covered[ng.sp] = true; ms.done++; ms.failN = {};
      var parts = Object.keys(pay).filter(function (p) { return pay[p] > 0; }).map(function (p) { return self.nm(ms, p) + " " + pay[p] + " 萬"; });
      this.say(room, "成交。" + sp.city + "的生意談成" + (why ? "（" + why + "）" : "") + "：" + parts.join("、"), { kind: "deal", by: ng.boss });
      ms.lastDeal = { seq: ms.fseq, city: sp.city, sp: ng.sp, boss: ng.boss, pay: pay, V: ng.V, S: ng.S, use: use };
      var boss = ng.boss;
      ms.ng = null; ms.lp = null;
      this.nextFree(ms);
      if (ms.done >= 15) return this.endGame(room, "十五筆生意都已談完");
      if (ENDS[ms.done]) {
        var d = 1 + Math.floor(Math.random() * 6);
        ms.die = { v: d, seq: (ms.die ? ms.die.seq : 0) + 1, end: true };
        if (ENDS[ms.done].indexOf(d) >= 0) return this.endGame(room, "第 " + ms.done + " 筆生意後擲出 " + d + " 點");
        this.say(room, "第 " + ms.done + " 筆生意後擲出 " + d + " 點，遊戲繼續");
      }
      this.endTurn(room, boss);
    },
    failNego: function (room, why) {
      var ms = room.ms, ng = ms.ng, sp = SPACES[ng.sp];
      room.clearTimer();
      ng.clans.forEach(function (c) { ms.hand[c.by].push({ id: c.id, k: "clan", f: c.f }); });
      ms.failN[ng.sp] = (ms.failN[ng.sp] || 0) + 1;
      this.say(room, sp.city + "的生意未談成" + (why ? "（" + why + "）" : ""), { kind: "fail", by: ng.boss });
      var boss = ng.boss;
      ms.ng = null; ms.lp = null;
      this.endTurn(room, boss);
    },
    // 可以被阻止卡取消的動作：記住怎麼復原
    stoppable: function (room, kind, by, undo, text) {
      var ms = room.ms;
      ms.lp = { kind: kind, by: by, at: room.now(), until: room.now() + BS.stop * 1000, undo: undo, text: text, seq: ((ms.lp && ms.lp.seq) || 0) + 1 };
    },
    recruit: function (room, pid, ids, f) {
      var ms = room.ms;
      if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3) fail("招募須一次打出 3 張");
      if (!(f >= 0 && f < 6)) fail("請選擇一位要招募的投資人");
      var free = [0, 1, 2, 3, 4, 5].filter(function (x) { return ms.inv[x] == null; });
      if (free.length && ms.inv[f] != null) fail("版圖旁還有無人擁有的投資人，須先招募他們");
      if (!free.length && (ms.inv[f] == null || ms.inv[f] === pid)) fail("只能招募其他玩家的投資人");
      var self = this;
      ids.forEach(function (id) { if (!ms.hand[pid].some(function (c) { return c.id === id && c.k === "recruit"; })) fail("需要 3 張招募卡"); });
      ids.forEach(function (id) { ms.disc.push(self.takeCard(ms, pid, id, "recruit")); });
      var prev = ms.inv[f];
      ms.inv[f] = pid;
      if (ms.ng) delete ms.ng.trav[f];
      var text = this.nm(ms, pid) + " 使用 3 張招募卡" + (prev ? "從 " + this.nm(ms, prev) + " 手中搶走" : "招募") + FAM[f].n + "的投資人";
      this.say(room, text, { kind: "recruit", by: pid, to: prev });
      this.stoppable(room, "recruit", pid, { f: f, prev: prev }, text);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      d = d || {};
      if (ms.step === "over") fail("遊戲已結束");
      if (ms.order.indexOf(pid) < 0) fail("你不在本局中");
      // 阻止卡：取消上一張旅行、我是大老闆或招募（阻止卡不能再被阻止）
      if (a === "stop") {
        var lp = ms.lp;
        if (!lp || room.now() > lp.until) fail("目前沒有可以阻止的行動");
        if (lp.by === pid) fail("不能阻止自己");
        ms.disc.push(this.takeCard(ms, pid, String(d.id), "stop"));
        var U = lp.undo, ng0 = ms.ng;
        if (lp.kind === "recruit") ms.inv[U.f] = U.prev;
        if (lp.kind === "travel" && ng0) { if (U.f != null) delete ng0.trav[U.f]; if (U.clan) ng0.clans.push(U.clan); }
        if (lp.kind === "boss" && ng0) { ng0.boss = U.boss; ng0.offer = U.offer; ng0.yes = U.yes; ng0.oseq++; }
        ms.lp = null;
        this.say(room, this.nm(ms, pid) + " 打出阻止卡：「" + lp.text + "」無效", { kind: "stop", by: pid, to: lp.by });
        if (ms.ng) this.changed(room);
        return;
      }
      if (a === "recruit") {
        var ok = (ms.step === "turn" && ms.turn === pid) || ms.step === "nego" || (ms.step === "discard" && ms.turn === pid);
        if (!ok) fail("目前無法招募");
        this.recruit(room, pid, (d.ids || []).map(String), Number(d.f));
        if (ms.step === "discard" && ms.hand[pid].length <= BS.hand) return this.endTurn(room, pid);
        if (ms.ng) this.changed(room);
        return;
      }
      if (ms.step === "turn") {
        if (ms.turn !== pid) fail("尚未輪到你");
        if (a === "deal") return this.openNego(room, pid);
        if (a === "roll") {
          if (ms.t.rolled) fail("本回合已擲過骰子");
          var dv = 1 + Math.floor(Math.random() * 6);
          ms.t.rolled = true; this.move(ms, dv);
          ms.die = { v: dv, seq: (ms.die ? ms.die.seq : 0) + 1 };
          this.say(room, this.nm(ms, pid) + " 擲出 " + dv + " 點，錢幣移動到" + SPACES[ms.pos].city, { kind: "roll", by: pid });
          room.setTimer(this.auto(room, pid) ? room.think("small") : BS.turn * 1000, this.auto(room, pid) ? "t_bot" : "t_turn");
          return;
        }
        if (a === "draw") {
          if (!ms.t.rolled) fail("須先擲骰子，才能改為抽牌");
          if (this.mustDeal(ms)) fail("回合開始時手上有 " + BS.must + " 張以上，必須談生意");
          for (var i = 0; i < 3; i++) ms.hand[pid].push(this.draw(ms));
          this.say(room, this.nm(ms, pid) + " 不談這筆，抽取 3 張影響卡", { kind: "draw", by: pid });
          if (ms.hand[pid].length > BS.hand) {
            ms.step = "discard";
            room.setTimer(this.auto(room, pid) ? room.think("small") : BS.discard * 1000, "t_disc");
            return;
          }
          return this.endTurn(room, pid);
        }
        fail("無效的操作");
      }
      if (ms.step === "discard") {
        if (ms.turn !== pid) fail("尚未輪到你");
        if (a !== "discard") fail("請先將手牌棄置到 " + BS.hand + " 張");
        var ids = (d.ids || []).map(String), H = ms.hand[pid];
        if (H.length - ids.length !== BS.hand) fail("須剛好棄置到 " + BS.hand + " 張");
        ids.forEach(function (id) { ms.disc.push(self.takeCard(ms, pid, id)); });
        return this.endTurn(room, pid);
      }
      if (ms.step !== "nego") fail("目前無法進行此操作");
      var ng = ms.ng, sp = SPACES[ng.sp];
      if (a === "offer") {
        if (ng.boss !== pid) fail("只有老闆能提出分配");
        var offer = { use: {}, sh: {} };
        Object.keys(d.use || {}).forEach(function (f) { offer.use[Number(f)] = String(d.use[f]); });
        Object.keys(d.sh || {}).forEach(function (p) { var v = Math.floor(Number(d.sh[p])); if (v > 0) offer.sh[p] = v; });
        var why = this.checkOffer(ms, offer);
        if (why) fail(why);
        ng.offer = offer; ng.oseq++; ng.yes = {};
        this.needYes(ms).forEach(function (p) { if (!self.auto(room, p)) room.later(BS.reply * 1000, "reply", { p: p, oseq: ng.oseq, sp: ng.sp }); });
        var parts = this.needYes(ms).map(function (p) { return self.nm(ms, p) + " " + (offer.sh[p] || 0) + " 股"; });
        this.say(room, this.nm(ms, pid) + " 提出分配：" + (parts.length ? parts.join("、") + "，老闆自己 " + this.bossShare(ms) + " 股" : "全部 " + ng.S + " 股由自己取得"), { kind: "offer", by: pid });
        return this.changed(room);
      }
      if (a === "yes" || a === "no") {
        if (!ng.offer || Number(d.oseq) !== ng.oseq) fail("提案已變更，請重新查看");
        if (this.needYes(ms).indexOf(pid) < 0) fail("這個提案不需要你同意");
        ng.yes[pid] = a === "yes";
        this.say(room, this.nm(ms, pid) + (a === "yes" ? " 同意" : " 不同意") + "這個分配", { kind: a, by: pid });
        return this.changed(room);
      }
      if (a === "ask") {
        var n = Math.floor(Number(d.n));
        if (!(n >= 0 && n <= ng.S)) fail("須為 0～" + ng.S + " 股");
        ng.ask[pid] = n;
        this.say(room, this.nm(ms, pid) + "：「我要 " + n + " 股」", { kind: "ask", by: pid });
        return this.changed(room);
      }
      if (a === "close") {
        if (ng.boss !== pid) fail("只有老闆能宣布成交");
        if (!ng.offer) fail("尚無提案");
        var w2 = this.checkOffer(ms, ng.offer);
        if (w2) fail(w2);
        if (!this.ready(ms)) fail("仍有玩家未同意");
        return this.close(room);
      }
      if (a === "giveup") {
        if (ng.boss !== pid) fail("只有老闆能放棄");
        return this.failNego(room, this.nm(ms, pid) + " 放棄");
      }
      if (a === "clan") {
        var c = this.takeCard(ms, pid, String(d.id), "clan");
        if (sp.must.indexOf(c.f) < 0 && sp.opt.indexOf(c.f) < 0) { ms.hand[pid].push(c); fail("這筆生意用不到" + FAM[c.f].n); }
        ng.clans.push({ id: c.id, f: c.f, by: pid });
        this.say(room, this.nm(ms, pid) + " 打出" + FAM[c.f].n + "的家族卡，可以代替" + FAM[c.f].n + "加入", { kind: "clan", by: pid });
        return this.changed(room);
      }
      if (a === "travel") {
        var tc = ms.hand[pid].find(function (x) { return x.id === String(d.id) && x.k === "travel"; });
        if (!tc) fail("你的手牌中沒有這張旅行卡");
        var undo, text, to;
        if (d.cid) {
          var ci = ng.clans.findIndex(function (x) { return x.id === String(d.cid); });
          if (ci < 0) fail("桌面上沒有這張家族卡");
          var cl = ng.clans[ci];
          if (tc.f >= 0 && tc.f !== cl.f) fail("這張旅行卡只能派" + FAM[tc.f].n);
          ng.clans.splice(ci, 1); ms.disc.push({ id: cl.id, k: "clan", f: cl.f });
          undo = { clan: cl }; to = cl.by;
          text = this.nm(ms, pid) + " 將 " + this.nm(ms, cl.by) + " 的" + FAM[cl.f].n + "家族卡送去旅行";
        } else {
          var f = Number(d.f);
          if (!(f >= 0 && f < 6)) fail("請選擇一個家族");
          if (tc.f >= 0 && tc.f !== f) fail("這張旅行卡只能派" + FAM[tc.f].n);
          if (!ms.inv[f]) fail(FAM[f].n + "的投資人無人擁有");
          if (ng.trav[f]) fail(FAM[f].n + "已去旅行");
          ng.trav[f] = true; undo = { f: f }; to = ms.inv[f];
          text = this.nm(ms, pid) + " 將" + FAM[f].n + "的投資人（" + this.nm(ms, ms.inv[f]) + "）送去旅行，這筆生意不能參加";
        }
        ms.disc.push(this.takeCard(ms, pid, tc.id, "travel"));
        this.say(room, text, { kind: "travel", by: pid, to: to });
        this.stoppable(room, "travel", pid, undo, text);
        return this.changed(room);
      }
      if (a === "boss") {
        if (ng.boss === pid) fail("你已是老闆");
        ms.disc.push(this.takeCard(ms, pid, String(d.id), "boss"));
        var undoB = { boss: ng.boss, offer: ng.offer, yes: ng.yes }, old = ng.boss;
        ng.boss = pid; ng.offer = null; ng.yes = {}; ng.oseq++;
        var txt = this.nm(ms, pid) + "：「我是大老闆！」搶走 " + this.nm(ms, old) + " 的老闆位子";
        this.say(room, txt, { kind: "boss", by: pid, to: old });
        this.stoppable(room, "boss", pid, undoB, txt);
        if (room.timerEndsAt && room.timerEndsAt - room.now() < BS.boss * 1000) room.setTimer(BS.boss * 1000, "n_time");
        return this.changed(room);
      }
      fail("無效的操作");
    },
    bossShare: function (ms) {
      var ng = ms.ng, sh = (ng.offer && ng.offer.sh) || {}, tot = 0;
      Object.keys(sh).forEach(function (p) { if (p !== ng.boss) tot += sh[p]; });
      return ng.S - tot;
    },
    endGame: function (room, why) {
      var ms = room.ms, self = this, sc = {};
      ms.order.forEach(function (p) { sc[p] = ms.money[p]; if (!isBot(p) && room.player(p)) room.scores[p] = sc[p]; });
      var rank = ms.order.slice().sort(function (a, b) { return sc[b] - sc[a]; });
      var wins = rank.filter(function (p) { return sc[p] === sc[rank[0]]; });
      ms.final = { winners: wins.map(function (p) { return self.nm(ms, p); }), unit: "萬", rank: rank.map(function (p) { return { name: self.nm(ms, p), score: sc[p], bot: isBot(p) }; }) };
      ms.step = "over"; ms.ng = null; ms.lp = null;
      room.clearTimer(); room.status = "ended";
      room.winnerId = wins.filter(function (p) { return !isBot(p); })[0] || null;
      this.say(room, "遊戲結束（" + why + "）。" + ms.final.winners.join("、") + " 的金錢最多，獲勝", { kind: "end" });
    },
    // ── 電腦 ──
    // 自己能提供幾個這筆生意要的家族（投資人＋手上的家族卡）
    reach: function (ms, p, spI) {
      var sp = SPACES[spI], own = {};
      ms.hand[p].forEach(function (c) { if (c.k === "clan") own[c.f] = 1; });
      [0, 1, 2, 3, 4, 5].forEach(function (f) { if (ms.inv[f] === p) own[f] = 1; });
      var m = sp.must.filter(function (f) { return own[f]; }).length, o = Math.min(sp.need, sp.opt.filter(function (f) { return own[f]; }).length);
      return (m + o) / Math.max(1, need(sp));
    },
    botTurn: function (room, pid) {
      var ms = room.ms, H = ms.hand[pid];
      // 有三張招募卡就搶一位投資人
      var rec = H.filter(function (c) { return c.k === "recruit"; });
      if (rec.length >= 3 && ms.step === "turn") {
        var f = this.recruitTarget(ms, pid);
        if (f != null) { this.recruit(room, pid, rec.slice(0, 3).map(function (c) { return c.id; }), f); return room.setTimer(room.think("small"), "t_bot"); }
      }
      var r = this.reach(ms, pid, ms.pos), must = this.mustDeal(ms);
      if (!ms.t.rolled) {
        var tried = ms.failN[ms.pos] || 0; // 剛剛談失敗的生意，先擲骰換一筆
        if (!tried && (r >= 0.5 || (must && r > 0) || (H.length >= 8 && r >= 0.34))) return this.act(room, pid, "deal", {});
        return this.act(room, pid, "roll", {});
      }
      if (must || r >= 0.34 || H.length >= 9) return this.act(room, pid, "deal", {});
      return this.act(room, pid, "draw", {});
    },
    recruitTarget: function (ms, pid) {
      var free = [0, 1, 2, 3, 4, 5].filter(function (x) { return ms.inv[x] == null; });
      if (free.length) return free[Math.floor(Math.random() * free.length)];
      var others = [0, 1, 2, 3, 4, 5].filter(function (x) { return ms.inv[x] !== pid; });
      if (!others.length) return null;
      // 搶錢最多的人的投資人
      others.sort(function (a, b) { return ms.money[ms.inv[b]] - ms.money[ms.inv[a]]; });
      return others[0];
    },
    botDiscard: function (room, pid) {
      var ms = room.ms, H = ms.hand[pid], extra = H.length - BS.hand;
      var val = { stop: 5, boss: 6, clan: 4, travel: 3, recruit: 2 };
      var cnt = {};
      var sorted = H.slice().sort(function (a, b) { return val[a.k] - val[b.k]; });
      var out = sorted.slice(0, extra).map(function (c) { return c.id; });
      return this.act(room, pid, "discard", { ids: out });
    },
    fair: function (ms) { var ng = ms.ng; return Math.max(1, Math.floor(ng.S / (this.needYes(ms).length + 1))); },
    // 老闆：挑提供的人（自己優先，再來是要價低的），提出分配
    botOffer: function (room, pid) {
      var ms = room.ms, ng = ms.ng, sp = SPACES[ng.sp], self = this, use = {};
      // 手上有缺的家族卡就自己打出來，省下分給別人的股份
      var miss = sp.must.concat(sp.opt).filter(function (f) { return !self.canGive(ms, f, pid); });
      var mine = ms.hand[pid].find(function (c) { return c.k === "clan" && miss.indexOf(c.f) >= 0; });
      if (mine && (sp.must.indexOf(mine.f) >= 0 || sp.opt.filter(function (f) { return self.canGive(ms, f, pid); }).length < sp.need)) return this.act(room, pid, "clan", { id: mine.id });
      var cost = function (f) {
        var pr = self.providers(ms, f);
        if (!pr.length) return null;
        pr.sort(function (a, b) { return (a.p === pid ? -99 : (ng.ask[a.p] != null ? ng.ask[a.p] : 1.5) - (ng.tries[a.p] || 0)) - (b.p === pid ? -99 : (ng.ask[b.p] != null ? ng.ask[b.p] : 1.5) - (ng.tries[b.p] || 0)); });
        return pr[0];
      };
      for (var i = 0; i < sp.must.length; i++) { var c = cost(sp.must[i]); if (!c) return this.botWait(room, pid); use[sp.must[i]] = c.p; }
      var opts = sp.opt.map(function (f) { var c2 = cost(f); return c2 ? { f: f, c: c2 } : null; }).filter(Boolean);
      opts.sort(function (a, b) { return (a.c.p === pid ? -1 : 0) - (b.c.p === pid ? -1 : 0) || Object.values(use).indexOf(b.c.p) - Object.values(use).indexOf(a.c.p); });
      if (opts.length < sp.need) return this.botWait(room, pid);
      opts.slice(0, sp.need).forEach(function (x) { use[x.f] = x.c.p; });
      var who = []; Object.keys(use).forEach(function (f) { var p = use[f]; if (p !== pid && who.indexOf(p) < 0) who.push(p); });
      var fair = Math.max(1, Math.floor(ng.S / (who.length + 1))), sh = {}, tot = 0;
      who.forEach(function (p) { var want = ng.ask[p] != null ? ng.ask[p] + Math.max(0, (ng.tries[p] || 0) - 1) : fair - 1 + (ng.tries[p] || 0); sh[p] = Math.max(1, Math.min(want, ng.S)); tot += sh[p]; });
      if (tot > ng.S - 1) { // 自己至少要留 1 股
        if (tot > ng.S) return this.act(room, pid, "giveup", {});
        // 剛好分光：還是做（至少生意談成、蓋掉一格）
      }
      var same = ng.offer && JSON.stringify(ng.offer.use) === JSON.stringify(use) && JSON.stringify(ng.offer.sh) === JSON.stringify(sh);
      if (same) return this.botWait(room, pid);
      return this.act(room, pid, "offer", { use: use, sh: sh });
    },
    botWait: function (room, pid) {
      var ms = room.ms, ng = ms.ng;
      ng.acted[pid] = (ng.acted[pid] || 0) + 1;
      if (ng.acted[pid] > 4) return this.act(room, pid, "giveup", {});
      // 沒有新消息也要再看一次（等別人打出家族卡、同意或開價）
      room.later(room.think("small") * 2, "look", { p: pid, seq: ng.seq });
    },
    // 電腦看一下談判現況，做一件事（或什麼都不做）
    botLook: function (room, pid) {
      var ms = room.ms, ng = ms.ng, self = this, H = ms.hand[pid], sp = SPACES[ng.sp];
      var has = function (k) { return H.find(function (c) { return c.k === k; }); };
      // 被針對就出阻止卡
      if (ms.lp && room.now() <= ms.lp.until && ms.lp.by !== pid && has("stop")) {
        var hurt = (ms.lp.kind === "boss" && ms.lp.undo.boss === pid) || (ms.lp.kind === "recruit" && ms.lp.undo.prev === pid) ||
          (ms.lp.kind === "travel" && ((ms.lp.undo.f != null && ms.inv[ms.lp.undo.f] === pid) || (ms.lp.undo.clan && ms.lp.undo.clan.by === pid)));
        if (hurt && Math.random() < 0.85) return this.act(room, pid, "stop", { id: has("stop").id });
      }
      if (ng.boss === pid) {
        if (this.ready(ms)) return this.act(room, pid, "close", {});
        // 有人不同意：下次多給他一股
        if (ng.offer) this.needYes(ms).forEach(function (p) { if (ng.yes[p] === false && !ng.tries["n" + ng.oseq + p]) { ng.tries["n" + ng.oseq + p] = 1; ng.tries[p] = (ng.tries[p] || 0) + 1; } });
        if (!ng.offer || this.checkOffer(ms, ng.offer) || this.needYes(ms).some(function (p) { return ng.yes[p] === false; })) return this.botOffer(room, pid);
        return;
      }
      // 提案要我同意
      if (ng.offer && this.needYes(ms).indexOf(pid) >= 0 && ng.yes[pid] == null) {
        var mine = ng.offer.sh[pid] || 0, fair = Math.max(1, Math.floor(ng.S / (this.needYes(ms).length + 1)));
        var want = ng.ask[pid] != null ? ng.ask[pid] : Math.max(1, Math.round(fair * (0.6 + Math.random() * 0.3)));
        if (mine >= want) return this.act(room, pid, "yes", { oseq: ng.oseq });
        if (ng.ask[pid] == null) { return this.act(room, pid, "ask", { n: Math.max(1, Math.min(fair, ng.S - 1)) }); }
        return this.act(room, pid, "no", { oseq: ng.oseq });
      }
      // 缺的家族我手上有家族卡：打出來賺股份
      var missing = sp.must.concat(sp.opt).filter(function (f) { return !self.providers(ms, f).length; });
      var cl = H.find(function (c) { return c.k === "clan" && missing.indexOf(c.f) >= 0; });
      if (cl && !ng.acted["c" + pid]) { ng.acted["c" + pid] = 1; return this.act(room, pid, "clan", { id: cl.id }); }
      // 搶老闆：自己湊得到大部分，分到的又少
      var bc = has("boss"), val = ng.S * ng.V;
      if (bc && !ng.acted["b" + pid] && val >= 8 && this.reach(ms, pid, ng.sp) >= 0.5) {
        ng.acted["b" + pid] = 1;
        var got = ng.offer ? ng.offer.sh[pid] || 0 : 0;
        if (got < ng.S / 2 && Math.random() < 0.6) return this.act(room, pid, "boss", { id: bc.id });
      }
      // 老闆是錢最多的人，又沒分到我：派一個家族去旅行
      var lead = ms.order.slice().sort(function (a, b) { return ms.money[b] - ms.money[a]; })[0];
      if (!ng.acted["t" + pid] && ng.boss === lead && ng.boss !== pid && !(ng.offer && ng.offer.sh[pid])) {
        ng.acted["t" + pid] = 1;
        if (Math.random() < 0.35) {
          var tgt = sp.must.filter(function (f) { return ms.inv[f] && !ng.trav[f] && ms.inv[f] !== pid; });
          var tc = null, tf = null;
          tgt.some(function (f) { tc = H.find(function (c) { return c.k === "travel" && (c.f === f || c.f < 0); }); tf = f; return !!tc; });
          if (tc) return this.act(room, pid, "travel", { id: tc.id, f: tf });
        }
      }
    },
    later: function (room, kind, data) {
      var ms = room.ms, ng = ms.ng;
      if (kind === "reply") {
        if (ms.step !== "nego" || !ng || !data || data.oseq !== ng.oseq || data.sp !== ng.sp || ng.yes[data.p] != null) return;
        ng.yes[data.p] = false;
        this.say(room, this.nm(ms, data.p) + " 未回應，視為不同意", { kind: "no", by: data.p });
        return this.changed(room);
      }
      if (ms.step !== "nego" || !ng || !data || data.seq !== ng.seq) return;
      if (kind === "close") { if (this.ready(ms)) return this.close(room); return; }
      if (kind === "look") return this.botLook(room, data.p);
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "t_bot" || kind === "t_turn") {
        if (ms.step !== "turn") return;
        if (kind === "t_turn" && !this.auto(room, ms.turn)) {
          var p = ms.turn;
          this.say(room, this.nm(ms, p) + " 時間到，由電腦代為" + (ms.t.rolled ? "" : "擲骰、") + (this.mustDeal(ms) ? "談生意" : "抽牌"));
          if (!ms.t.rolled) this.act(room, p, "roll", {});
          return this.act(room, p, this.mustDeal(ms) ? "deal" : "draw", {});
        }
        return this.botTurn(room, ms.turn);
      }
      if (kind === "t_disc") { if (ms.step === "discard") return this.botDiscard(room, ms.turn); return; }
      if (kind === "n_time") { if (ms.step === "nego") return this.failNego(room, "時間到"); }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, ng = ms.ng;
      var players = {};
      ms.order.forEach(function (p) { players[p] = { name: self.nm(ms, p), bot: isBot(p), n: ms.hand[p].length, money: ms.money[p], inv: [0, 1, 2, 3, 4, 5].filter(function (f) { return ms.inv[f] === p; }) }; });
      var nv = null;
      if (ng) {
        var sp = SPACES[ng.sp];
        nv = { sp: ng.sp, boss: ng.boss, V: ng.V, S: ng.S, trav: ng.trav, clans: ng.clans, offer: ng.offer, oseq: ng.oseq, yes: ng.yes, ask: ng.ask, closeAt: ng.closeAt,
          prov: sp.must.concat(sp.opt).map(function (f) { return { f: f, list: self.providers(ms, f) }; }), needYes: this.needYes(ms), ready: this.ready(ms), bossShare: this.bossShare(ms),
          why: ng.offer ? this.checkOffer(ms, ng.offer) : null };
      }
      return {
        kind: "boss", step: ms.step, order: ms.order, turn: ms.turn, names: ms.names, players: players, hand: ms.hand[pid] || [], inv: ms.inv,
        spaces: SPACES, covered: ms.covered, pos: ms.pos, done: ms.done, nextV: TILES[Math.min(ms.done, 14)], tiles: TILES, ends: ENDS, die: ms.die,
        t: ms.t, mustDeal: ms.step === "turn" && this.mustDeal(ms), ng: nv, lp: ms.lp ? { kind: ms.lp.kind, by: ms.lp.by, until: ms.lp.until, text: ms.lp.text, seq: ms.lp.seq } : null,
        fam: FAM, kinds: KIND, feed: ms.feed.slice(-8), lastDeal: ms.lastDeal || null, deckN: ms.deck.length, hl: BS.hand, mustN: BS.must,
        last: ms.last, final: ms.final || null, progress: "第 " + (ms.done + 1) + " 筆生意",
      };
    },
  };
  var BS_API = { BS: BS, FAM: FAM, SPACES: SPACES, TILES: TILES, ENDS: ENDS, makeDeck: makeDeck };
  if (typeof module !== "undefined") module.exports = BS_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
