// 娛樂聚寶盆：柯爾特快車（對戰，可以加電腦）
// 規則參考公開的遊戲規則；盜匪、回合卡的名字和文字是這裡自己取的。
// 每人扮演一位盜匪在行駛的火車上搶贓物。共 5 回合，每回合先「謀劃」（輪流把行動牌蓋成一疊），再「行動」（照打出的順序一張一張執行）。
// 行動的對象到執行時才決定，所以前面的人一動，後面的計畫常常落空。5 回合後贓物總額最高的人贏；開槍最多的人另得 1000 元。
// 火車：train[0] 是車尾，最後一個是火車頭；每節有車廂內（in）和車頂（roof）兩層。警長在車廂內走動，盜匪進到警長那一節的車廂內會中一槍並逃上車頂。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖來福"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; } // 中途離開的人由電腦代打
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }

  var HX = { rounds: 5, pick: 40, plan: 45, ask: 30, show: 2800, event: 4200, bullets: 6, neutral: 13 };
  // 六位盜匪和各自的能力
  var HX_WHO = {
    owl: { n: "夜鴞", d: "每回合第一次出牌可以蓋著出。" }, dandy: { n: "公子", d: "開槍或拳擊有其他對象可選時，不能選他。" },
    swallow: { n: "小燕", d: "拳擊打掉對方的錢袋時，直接拿走那個錢袋。" }, iron: { n: "鐵山", d: "可以隔著車頂開槍，射同一節車廂另一層的盜匪。" },
    mane: { n: "紅鬃", d: "被她射中的盜匪會往開槍的方向退一節。" }, prof: { n: "教授", d: "每回合開始抽 7 張牌（其他人抽 6 張）。" },
  };
  var HX_ACT = { move: "移動", floor: "換層", rob: "搶奪", shoot: "開槍", punch: "拳擊", law: "警長" };
  var HX_DECK = ["move", "move", "floor", "floor", "rob", "rob", "shoot", "shoot", "punch", "law"];
  var HX_LOOT = { purse: "一個錢袋", gem: "一顆寶石", "case": "一個手提箱" };
  var HX_PURSES = [250, 250, 250, 250, 250, 250, 250, 250, 300, 300, 350, 350, 400, 400, 450, 450, 500, 500];
  var HX_CARS = [{ purse: 4, gem: 1 }, { gem: 3 }, { purse: 1 }, { purse: 1, gem: 1 }, { purse: 3 }, { purse: 3, gem: 1 }]; // 六種車廂各放多少贓物
  // 回合卡：t 是每一次出牌的方式（std 一般、tunnel 隧道蓋著出、speed 加速連出兩次、back 逆向），ev 是回合結束時的事件；前面是 2～4 人用，後面是 5～6 人用
  var HX_ROUNDS = [
    { n: "烈日當空", t: ["std", "std", "std", "std"], t6: ["std", "std", "std"], ev: "brake" }, { n: "穿越峽谷", t: ["std", "tunnel", "std", "std"], t6: ["std", "tunnel", "std"], ev: "arm" },
    { n: "警長動怒", t: ["std", "std", "tunnel", "back"], t6: ["std", "std", "back"], ev: "angry" }, { n: "加開保險箱", t: ["std", "tunnel", "speed", "std"], t6: ["std", "tunnel", "speed"], ev: "case" },
    { n: "乘客反抗", t: ["std", "std", "tunnel", "std", "std"], t6: ["std", "tunnel", "std", "back"], ev: "rebel" }, { n: "長隧道", t: ["std", "tunnel", "std", "tunnel", "std"], t6: ["std", "tunnel", "std", "tunnel"], ev: "" },
    { n: "全速前進", t: ["std", "speed", "std"], t6: ["std", "speed", "back"], ev: "" },
  ];
  var HX_STATIONS = [{ n: "終點站：扒手橫行", ev: "pick" }, { n: "終點站：警長反擊", ev: "revenge" }, { n: "終點站：挾持駕駛", ev: "hostage" }]; // 第 5 回合用
  var HX_EV = {
    brake: "火車急煞，車頂上的盜匪往火車頭的方向移動一節。", arm: "火車經過水塔，車頂上的盜匪全部被掃到車尾的車頂。", angry: "警長朝自己車廂的車頂開槍，再往車尾走一節。",
    "case": "第二個手提箱放進警長所在的車廂。", rebel: "乘客反抗，車廂內的盜匪各收到一張子彈卡。", pick: "獨自待在一處的盜匪，可以從那裡拿走一個錢袋。",
    revenge: "在警長車廂車頂上的盜匪，各掉落身上最便宜的一個錢袋。", hostage: "在火車頭的盜匪挾持駕駛，各得到 250 元贖金。",
  };

  Room.modes.heist = {
    name: "柯爾特快車", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 6) fail("柯爾特快車最多 6 位玩家");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 6 - humans.length);
      if (humans.length + bots < 2) fail("柯爾特快車至少需要 2 個座位，請加入電腦玩家");
      ms.order = humans.slice(); ms.names = {}; var bn = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.names[id] = bn[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      humans.forEach(function (p) { ms.names[p] = (room.player(p) || {}).name; });
      ms.step = "pick"; ms.sel = {}; ms.round = 0; ms.page = []; ms.stack = [];
      bannerOf(room, "柯爾特快車", "選擇你的盜匪。5 回合後贓物總額最高者獲勝。");
      this.say(room, "遊戲開始，請選擇盜匪");
      room.setTimer(HX.pick * 1000, "p_pick");
    },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    nm: function (ms, p) { return ms.names[p] || "?"; },
    full: function (ms, p) { return HX_WHO[ms.B[p].who].n + "（" + this.nm(ms, p) + "）"; },
    carName: function (ms, c) { return c === ms.train.length - 1 ? "火車頭" : c === 0 ? "車尾" : "第 " + (c + 1) + " 節車廂"; },
    spotName: function (ms, c, roof) { return this.carName(ms, c) + (roof ? "的車頂" : c === ms.train.length - 1 || c === 0 ? "的車廂內" : ""); },
    spot: function (ms, c, roof) { return ms.train[c][roof ? "roof" : "in"]; },
    at: function (ms, c, roof, not) { return ms.order.filter(function (p) { var b = ms.B[p]; return p !== not && b.car === c && !!b.roof === !!roof; }); },
    total: function (b) { return b.loot.reduce(function (s, x) { return s + x.v; }, 0); },

    // ── 開局：選完盜匪後排火車、發牌 ──
    begin: function (room) {
      var ms = room.ms, self = this, n = ms.order.length, free = shuffle(Object.keys(HX_WHO).filter(function (w) { for (var p in ms.sel) if (ms.sel[p] === w) return false; return true; }));
      ms.order.forEach(function (p) { if (!ms.sel[p]) ms.sel[p] = free.pop(); });
      var purses = shuffle(HX_PURSES.slice()), cars = shuffle(HX_CARS.slice()).slice(0, n);
      ms.train = cars.map(function (c, i) {
        var loot = [], k; for (k = 0; k < (c.purse || 0); k++) loot.push({ k: "purse", v: purses.pop() }); for (k = 0; k < (c.gem || 0); k++) loot.push({ k: "gem", v: 500 });
        return { k: i === 0 ? "bag" : "coach", "in": loot, roof: [] };
      });
      ms.train.push({ k: "loco", "in": [{ k: "case", v: 1000 }], roof: [] });
      ms.marshal = n; ms.neutral = HX.neutral; ms.spare = 1; ms.B = {};
      ms.order.forEach(function (p, i) {
        ms.B[p] = { who: ms.sel[p], car: i % 2 ? 1 : 0, roof: false, loot: [{ k: "purse", v: 250 }], bullets: HX.bullets, hits: 0, hand: [], disc: [],
          deck: HX_DECK.map(function (a, j) { return { id: p + "-" + j, a: a }; }) };
      });
      ms.cards = shuffle(HX_ROUNDS.slice()).slice(0, HX.rounds - 1).map(function (r) { return { n: r.n, t: n >= 5 ? r.t6 : r.t, ev: r.ev }; });
      var st = rnd(HX_STATIONS); ms.cards.push({ n: st.n, t: ["std", "std", "tunnel", "std"], ev: st.ev });
      ms.first = 0; ms.gain = {};
      this.say(room, "盜匪：" + ms.order.map(function (p) { return self.full(ms, p); }).join("、"));
      this.newRound(room);
    },
    newRound: function (room) {
      var ms = room.ms, n = ms.order.length, card;
      ms.round++; room.qIdx = ms.round; card = ms.card = ms.cards[ms.round - 1];
      ms.order.forEach(function (p) { var b = ms.B[p]; b.deck = shuffle(b.deck.concat(b.hand, b.disc)); b.hand = b.deck.splice(0, b.who === "prof" ? 7 : 6); b.disc = []; b.played = 0; });
      // 這一回合誰在什麼時候出牌：一般照順位，逆向反過來，加速每人連出兩次
      ms.seq = [];
      card.t.forEach(function (t, ti) {
        for (var k = 0; k < n; k++) { var p = ms.order[(ms.first + (t === "back" ? n - k : k)) % n]; ms.seq.push({ p: p, t: ti }); if (t === "speed") ms.seq.push({ p: p, t: ti }); }
      });
      ms.si = 0; ms.stack = []; ms.done = 0; ms.page = []; ms.ask = null; ms.step = "plan";
      bannerOf(room, "第 " + ms.round + " 回合：" + card.n, card.ev ? "回合結束時：" + HX_EV[card.ev] : "這一回合沒有事件。");
      this.say(room, "第 " + ms.round + " 回合「" + card.n + "」開始，起始玩家為 " + this.nm(ms, ms.order[ms.first]));
      this.planTimer(room);
    },
    cur: function (ms) { return ms.step === "plan" ? ms.seq[ms.si].p : ms.step === "ask" ? ms.ask.by : null; },
    planTimer: function (room) { var ms = room.ms, p = ms.seq[ms.si].p, auto = isBot(p) || gone(room, p); room.setTimer(auto ? room.think("small") : HX.plan * 1000, auto ? "p_bot" : "p_plan"); },
    playable: function (b) { return b.hand.filter(function (c) { return c.a !== "bullet"; }); },

    act: function (room, pid, a, d) {
      var ms = room.ms; d = d || {};
      if (ms.step === "over") fail("遊戲已結束");
      if (a === "pick") {
        if (ms.step !== "pick") fail("目前無法選擇盜匪");
        if (!HX_WHO[d.who]) fail("沒有這位盜匪");
        if (ms.order.indexOf(pid) < 0) fail("你不在這一局裡");
        if (ms.sel[pid]) fail("已經選好盜匪");
        for (var p in ms.sel) if (ms.sel[p] === d.who) fail("這位盜匪已被選走");
        ms.sel[pid] = d.who; this.say(room, this.nm(ms, pid) + " 選擇了 " + HX_WHO[d.who].n);
        if (ms.order.every(function (q) { return ms.sel[q] || isBot(q) || gone(room, q); })) { room.clearTimer(); this.begin(room); }
        return;
      }
      if (a === "play" || a === "draw") {
        if (ms.step !== "plan") fail("目前不是謀劃階段");
        if (ms.seq[ms.si].p !== pid) fail("尚未輪到你出牌");
        return this.plan(room, pid, a, d);
      }
      if (a === "choose") {
        if (ms.step !== "ask" || ms.ask.by !== pid) fail("目前無須選擇");
        if (!ms.ask.opts.some(function (o) { return o.v === d.v; })) fail("沒有這個選項");
        return this.answer(room, d.v);
      }
      fail("無法執行這個動作");
    },

    // ── 謀劃階段：打出一張行動牌，或改抽三張牌 ──
    plan: function (room, pid, a, d) {
      var ms = room.ms, b = ms.B[pid], s = ms.seq[ms.si], t = ms.card.t[s.t];
      if (a === "draw") {
        if (!b.deck.length) fail("牌庫已經沒有牌");
        b.hand = b.hand.concat(b.deck.splice(0, 3)); this.say(room, this.nm(ms, pid) + " 抽取三張牌");
      } else {
        var i = -1; b.hand.forEach(function (c, k) { if (c.id === d.id) i = k; });
        if (i < 0) fail("沒有這張牌");
        if (b.hand[i].a === "bullet") fail("子彈卡不能打出");
        var down = t === "tunnel" || (!!d.down && b.who === "owl" && !b.played); // 夜鴞每回合第一次出牌可以蓋著出
        var c = b.hand.splice(i, 1)[0]; ms.stack.push({ by: pid, a: c.a, card: c, down: down });
        this.say(room, this.nm(ms, pid) + (down ? " 蓋著打出一張牌" : " 打出「" + HX_ACT[c.a] + "」"));
      }
      b.played++; ms.si++;
      if (ms.si < ms.seq.length) return this.planTimer(room);
      // 全部出完：沒打出的手牌回牌庫，開始照順序執行
      ms.step = "steal"; ms.done = 0;
      bannerOf(room, "行動階段", "照打出的順序執行 " + ms.stack.length + " 張行動牌。");
      if (!ms.stack.length) return this.endRound(room);
      room.setTimer(1600, "p_next");
    },
    botPlan: function (room, pid) {
      var ms = room.ms, b = ms.B[pid], can = this.playable(b);
      if (!can.length || (can.length <= 1 && b.deck.length >= 3 && Math.random() < 0.5)) { if (b.deck.length) return this.plan(room, pid, "draw", {}); if (!can.length) { b.played++; ms.si++; return ms.si < ms.seq.length ? this.planTimer(room) : this.plan2(room); } }
      return this.plan(room, pid, "play", { id: rnd(can).id });
    },
    plan2: function (room) { var ms = room.ms; ms.step = "steal"; ms.done = 0; if (!ms.stack.length) return this.endRound(room); room.setTimer(1600, "p_next"); }, // 最後一位沒牌可出也沒牌可抽時

    // ── 行動階段：一張一張執行 ──
    panel: function (ms, e) { e.n = ms.done; ms.page.push(e); return e; },
    // 盜匪進到警長那一節的車廂內：中一槍、逃上車頂
    lawCheck: function (ms, p) {
      var b = ms.B[p]; if (b.roof || b.car !== ms.marshal) return "";
      b.roof = true; this.wound(ms, p, null);
      return "警長在車廂裡，" + this.full(ms, p) + "中了一槍，逃到車頂。";
    },
    wound: function (ms, p, from) { var b = ms.B[p]; if (!from) { if (ms.neutral <= 0) return; ms.neutral--; } b.disc.push({ id: "x" + p + "-" + b.hits, a: "bullet" }); b.hits++; },
    // 開槍和拳擊可以選的對象；有其他人可選時不能選公子
    foes: function (ms, pid, a) {
      var self = this, b = ms.B[pid], n = ms.train.length, out = [], c;
      if (a === "punch") out = this.at(ms, b.car, b.roof, pid);
      else if (!b.roof) [b.car - 1, b.car + 1].forEach(function (x) { if (x >= 0 && x < n) out = out.concat(self.at(ms, x, false)); });
      else [-1, 1].forEach(function (dir) { for (c = b.car + dir; c >= 0 && c < n; c += dir) { var here = self.at(ms, c, true); if (here.length) { out = out.concat(here); break; } } }); // 車頂上只射得到每個方向最近的那一節
      if (a === "shoot" && b.who === "iron") out = out.concat(this.at(ms, b.car, !b.roof));
      var rest = out.filter(function (p) { return ms.B[p].who !== "dandy"; });
      return rest.length ? rest : out;
    },
    kinds: function (list) { var k = []; list.forEach(function (x) { if (k.indexOf(x.k) < 0) k.push(x.k); }); return ["case", "gem", "purse"].filter(function (x) { return k.indexOf(x) >= 0; }); },
    takeLoot: function (list, k) { var idx = []; list.forEach(function (x, i) { if (x.k === k) idx.push(i); }); return list.splice(rnd(idx), 1)[0]; },
    next: function (room) {
      var ms = room.ms;
      if (ms.done >= ms.stack.length) return this.endRound(room);
      var s = ms.stack[ms.done]; ms.done++; ms.B[s.by].disc.push(s.card);
      this.resolve(room, s.by, s.a, {});
    },
    // 執行一張牌。需要選擇而且不只一個選項時，停下來問出牌的人（ctx 記住已經選好的部分）
    resolve: function (room, pid, a, ctx) {
      var ms = room.ms, self = this, b = ms.B[pid], N = this.full(ms, pid), n = ms.train.length, e = { by: pid, act: a }, opts, t, T, extra = "";
      function miss(why) { e.miss = true; e.car = b.car; e.roof = b.roof; e.text = N + why; return self.shown(room, e); }
      function ask(kind, hint, o, spots) { if (o.length === 1) return o[0].v; if (ctx[kind] != null) return ctx[kind]; ms.ask = { by: pid, act: a, kind: kind, hint: hint, opts: o, spots: spots || null, ctx: ctx }; ms.step = "ask"; self.askTimer(room); return null; }
      if (a === "floor") {
        b.roof = !b.roof; e.text = N + (b.roof ? "爬上" + this.carName(ms, b.car) + "的車頂。" : "從車頂爬進" + this.carName(ms, b.car) + "。"); extra = this.lawCheck(ms, pid); e.text += extra; e.shot = !!extra;
        e.car = b.car; e.roof = false; // 梯子在車廂裡，畫格固定用車廂內
      } else if (a === "move") {
        opts = []; for (var d = 1; d <= (b.roof ? 3 : 1); d++) [-d, d].forEach(function (x) { var c = b.car + x; if (c >= 0 && c < n) opts.push({ v: String(c), car: c, t: self.spotName(ms, c, b.roof), sub: (x > 0 ? "往前 " : "往後 ") + Math.abs(x) + " 節" }); });
        opts.sort(function (x, y) { return x.car - y.car; });
        var to = ask("to", "你在" + this.spotName(ms, b.car, b.roof) + "。選擇要移動到哪裡。", opts, opts.map(function (o) { return { car: o.car, roof: b.roof }; }));
        if (to == null) return;
        var step = Number(to) - b.car; b.car = Number(to);
        e.text = N + (b.roof ? "在車頂" + (step > 0 ? "往前" : "往後") + "跑了 " + Math.abs(step) + " 節，到" + this.spotName(ms, b.car, true) + "。" : "走到" + this.carName(ms, b.car) + "。"); e.car = b.car; e.roof = b.roof; // 先記下是在哪一層移動的：撞見警長會被趕上車頂，畫格還是車廂內
        extra = this.lawCheck(ms, pid); e.text += extra; e.shot = !!extra;
      } else if (a === "rob") {
        var here = this.spot(ms, b.car, b.roof), ks = this.kinds(here);
        if (!ks.length) return miss("想搶奪，但這裡沒有贓物，行動落空。");
        var k = ask("loot", "選擇要拿走哪一種贓物。", ks.map(function (x) { return { v: x, it: x, t: HX_LOOT[x].slice(2) }; }));
        if (k == null) return;
        b.loot.push(this.takeLoot(here, k)); e.got = k; e.text = N + "在" + this.spotName(ms, b.car, b.roof) + "搶到" + HX_LOOT[k] + "。";
      } else if (a === "law") {
        opts = [ms.marshal - 1, ms.marshal + 1].filter(function (c) { return c >= 0 && c < n; }).map(function (c) { return { v: String(c), car: c, t: self.carName(ms, c), sub: self.at(ms, c, false).map(function (p) { return HX_WHO[ms.B[p].who].n; }).join("、") + (self.at(ms, c, false).length ? "在車廂內" : "車廂內沒有盜匪") }; });
        var mc = ask("to", "警長在" + this.carName(ms, ms.marshal) + "。選擇要把警長引到哪一節車廂。", opts, opts.map(function (o) { return { car: o.car, roof: false }; }));
        if (mc == null) return;
        ms.marshal = Number(mc); var hit = this.at(ms, ms.marshal, false);
        hit.forEach(function (p) { ms.B[p].roof = true; self.wound(ms, p, null); });
        e.car = ms.marshal; e.roof = false; // 警長只在車廂內走動，畫格用他到的那一節
        e.shot = hit.length > 0; e.text = N + "把警長引到" + this.carName(ms, ms.marshal) + "。" + (hit.length ? "車廂內的" + hit.map(function (p) { return self.full(ms, p); }).join("、") + "中了一槍，逃到車頂。" : "");
      } else if (a === "shoot") {
        if (b.bullets <= 0) return miss("的子彈已經用完，行動落空。");
        T = this.foes(ms, pid, "shoot");
        if (!T.length) return miss("想開槍，但射程內沒有其他盜匪，行動落空。");
        t = ask("who", "選擇要射擊的對象。", T.map(function (p) { return { v: p, who: ms.B[p].who, t: self.full(ms, p), sub: self.spotName(ms, ms.B[p].car, ms.B[p].roof) }; }));
        if (t == null) return;
        var tb = ms.B[t], dir = tb.car > b.car ? 1 : tb.car < b.car ? -1 : 0; b.bullets--; this.wound(ms, t, pid); e.target = t;
        if (b.who === "mane" && dir && tb.car + dir >= 0 && tb.car + dir < n) { tb.car += dir; extra = this.full(ms, t) + "被逼退到" + this.spotName(ms, tb.car, tb.roof) + "。" + this.lawCheck(ms, t); }
        e.text = N + "朝" + (dir ? this.spotName(ms, tb.car - (extra ? dir : 0), tb.roof) : tb.roof ? "車頂" : "車廂內") + "開槍，" + this.full(ms, t) + "中彈，收到一張子彈卡。" + extra;
      } else if (a === "punch") {
        T = this.foes(ms, pid, "punch");
        if (!T.length) return miss("想出拳，但這裡沒有其他盜匪，行動落空。");
        t = ask("who", "選擇要出拳的對象。", T.map(function (p) { return { v: p, who: ms.B[p].who, t: self.full(ms, p), sub: "身上有 " + ms.B[p].loot.length + " 個贓物" }; }));
        if (t == null) return;
        var vb = ms.B[t], lk = this.kinds(vb.loot), drop = null;
        if (lk.length) { drop = ask("loot", "選擇要打掉" + this.full(ms, t) + "的哪一種贓物。", lk.map(function (x) { return { v: x, it: x, t: HX_LOOT[x].slice(2) }; })); if (drop == null) { ms.ask.ctx.who = t; return; } }
        opts = [vb.car - 1, vb.car + 1].filter(function (c) { return c >= 0 && c < n; }).map(function (c) { return { v: String(c), car: c, t: self.spotName(ms, c, vb.roof), sub: c > vb.car ? "往火車頭的方向" : "往車尾的方向" }; });
        var pc = ask("to", "選擇要把" + this.full(ms, t) + "打到哪一節。", opts, opts.map(function (o) { return { car: o.car, roof: vb.roof }; }));
        if (pc == null) { ms.ask.ctx.who = t; ms.ask.ctx.loot = drop; return; }
        e.target = t; e.text = N + "出拳打中" + this.full(ms, t) + "，";
        if (drop) { var item = this.takeLoot(vb.loot, drop); if (b.who === "swallow" && drop === "purse") { b.loot.push(item); e.text += "拿走了對方的" + HX_LOOT[drop] + "，"; } else { this.spot(ms, vb.car, vb.roof).push(item); e.text += this.full(ms, t) + "掉了" + HX_LOOT[drop] + "，"; } }
        vb.car = Number(pc); e.text += "並把對方打到" + this.spotName(ms, vb.car, vb.roof) + "。" + this.lawCheck(ms, t);
      }
      if (e.car == null) { e.car = b.car; e.roof = b.roof; }
      this.shown(room, e);
    },
    shown: function (room, e) { var ms = room.ms; ms.ask = null; ms.step = "steal"; this.panel(ms, e); this.say(room, e.text); room.setTimer(HX.show, "p_next"); },
    askTimer: function (room) { var ms = room.ms, p = ms.ask.by, auto = isBot(p) || gone(room, p); room.setTimer(auto ? room.think("small") : HX.ask * 1000, auto ? "p_botask" : "p_ask"); },
    answer: function (room, v) { var ms = room.ms, q = ms.ask; q.ctx[q.kind] = v; ms.step = "steal"; ms.ask = null; this.resolve(room, q.by, q.act, q.ctx); },
    // 電腦怎麼選：打最有錢的人、拿最值錢的贓物、往贓物多的地方走
    botAnswer: function (room) {
      var ms = room.ms, q = ms.ask, self = this, best = q.opts[0];
      if (q.kind === "who") q.opts.forEach(function (o) { if (self.total(ms.B[o.v]) > self.total(ms.B[best.v])) best = o; });
      else if (q.kind === "to" && q.act === "move") { var roof = ms.B[q.by].roof; q.opts.forEach(function (o) { var s = function (x) { return self.spot(ms, x.car, roof).length - (x.car === ms.marshal && !roof ? 9 : 0); }; if (s(o) > s(best)) best = o; }); }
      else if (q.kind === "to") best = rnd(q.opts);
      this.answer(room, best.v);
    },

    // ── 回合結束：事件、換起始玩家 ──
    endRound: function (room) {
      var ms = room.ms, self = this, ev = ms.card.ev, n = ms.train.length, who = [], on = ms.order.filter(function (p) { return ms.B[p].roof; });
      if (ev === "brake") on.forEach(function (p) { if (ms.B[p].car < n - 1) ms.B[p].car++; });
      if (ev === "arm") on.forEach(function (p) { ms.B[p].car = 0; });
      if (ev === "angry") { this.at(ms, ms.marshal, true).forEach(function (p) { self.wound(ms, p, null); who.push(p); }); if (ms.marshal > 0) { ms.marshal--; this.at(ms, ms.marshal, false).forEach(function (p) { ms.B[p].roof = true; self.wound(ms, p, null); who.push(p); }); } }
      if (ev === "case" && ms.spare) { ms.spare--; ms.train[ms.marshal]["in"].push({ k: "case", v: 1000 }); }
      if (ev === "rebel") ms.order.forEach(function (p) { if (!ms.B[p].roof) { self.wound(ms, p, null); who.push(p); } });
      if (ev === "pick") ms.order.forEach(function (p) { var b = ms.B[p], here = self.spot(ms, b.car, b.roof); if (!self.at(ms, b.car, b.roof, p).length && here.some(function (x) { return x.k === "purse"; })) { b.loot.push(self.takeLoot(here, "purse")); who.push(p); } });
      if (ev === "revenge") this.at(ms, ms.marshal, true).forEach(function (p) { var b = ms.B[p], ps = b.loot.filter(function (x) { return x.k === "purse"; }).sort(function (x, y) { return x.v - y.v; }); if (ps.length) { b.loot.splice(b.loot.indexOf(ps[0]), 1); ms.train[ms.marshal].roof.push(ps[0]); who.push(p); } });
      if (ev === "hostage") ms.order.forEach(function (p) { if (ms.B[p].car === n - 1) { ms.B[p].loot.push({ k: "purse", v: 250 }); who.push(p); } });
      if (ev) {
        var txt = "回合結束：" + HX_EV[ev] + (who.length ? "受影響的盜匪：" + who.map(function (p) { return self.full(ms, p); }).join("、") + "。" : (ev === "case" || ev === "brake" || ev === "arm") ? "" : "沒有盜匪受到影響。");
        ms.done++; this.panel(ms, { act: "event", ev: ev, car: ms.marshal, roof: false, text: txt }); this.say(room, txt); bannerOf(room, ms.card.n, HX_EV[ev]);
      }
      ms.step = "event"; room.setTimer(ev ? HX.event : 1200, "p_round");
    },
    endGame: function (room) {
      var ms = room.ms, self = this, sc = {}, most = Math.min.apply(null, ms.order.map(function (p) { return ms.B[p].bullets; }));
      ms.order.forEach(function (p) { var b = ms.B[p]; b.gun = b.bullets === most && most < HX.bullets; sc[p] = self.total(b) + (b.gun ? 1000 : 0); if (!isBot(p) && room.player(p)) room.scores[p] = sc[p]; });
      var rank = ms.order.slice().sort(function (a, b) { return sc[b] - sc[a] || ms.B[a].hits - ms.B[b].hits; }), top = rank[0];
      var wins = rank.filter(function (p) { return sc[p] === sc[top] && ms.B[p].hits === ms.B[top].hits; });
      ms.final = { winners: wins.map(function (p) { return self.nm(ms, p); }), unit: "元", rank: rank.map(function (p) { var b = ms.B[p]; return { id: p, name: self.nm(ms, p), who: b.who, score: sc[p], bot: isBot(p), gun: b.gun, hits: b.hits, loot: { purse: b.loot.filter(function (x) { return x.k === "purse"; }).length, gem: b.loot.filter(function (x) { return x.k === "gem"; }).length, "case": b.loot.filter(function (x) { return x.k === "case"; }).length } }; }) };
      ms.step = "over"; room.clearTimer(); room.status = "ended";
      room.winnerId = wins.filter(function (p) { return !isBot(p); })[0] || null;
      this.say(room, "遊戲結束，" + ms.final.winners.join("、") + " 獲勝（" + sc[top] + " 元）");
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (ms.step === "over") return;
      if (kind === "p_pick" && ms.step === "pick") return this.begin(room);
      if (kind === "p_bot" && ms.step === "plan") return this.botPlan(room, ms.seq[ms.si].p);
      if (kind === "p_plan" && ms.step === "plan") { this.say(room, this.nm(ms, ms.seq[ms.si].p) + " 時間到，由電腦代為出牌"); return this.botPlan(room, ms.seq[ms.si].p); }
      if (kind === "p_next" && ms.step === "steal") return this.next(room);
      if (kind === "p_botask" && ms.step === "ask") return this.botAnswer(room);
      if (kind === "p_ask" && ms.step === "ask") { this.say(room, this.nm(ms, ms.ask.by) + " 時間到，由電腦代為選擇"); return this.botAnswer(room); }
      if (kind === "p_round" && ms.step === "event") { if (ms.round >= HX.rounds) return this.endGame(room); ms.first = (ms.first + 1) % ms.order.length; return this.newRound(room); }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, v = { kind: "heist", step: ms.step, rounds: HX.rounds, round: ms.round, order: ms.order, names: ms.names, me: pid, last: ms.last, final: ms.final || null, who: HX_WHO, acts: HX_ACT };
      if (ms.step === "pick") {
        v.pick = Object.keys(HX_WHO).map(function (w) { var by = null; for (var p in ms.sel) if (ms.sel[p] === w) by = p; return { who: w, by: by, name: by ? self.nm(ms, by) : "" }; });
        v.mine = ms.sel[pid] || null; v.progress = "選擇盜匪"; return v;
      }
      function count(list) { var o = {}; list.forEach(function (x) { o[x.k] = (o[x.k] || 0) + 1; }); return o; }
      var card = ms.card, cur = this.cur(ms), s = ms.step === "plan" ? ms.seq[ms.si] : null, open = ms.step === "over";
      v.roundCard = { name: card.n, turns: card.t, event: card.ev ? HX_EV[card.ev] : "", at: s ? s.t : -1 };
      v.train = ms.train.map(function (c) { return { k: c.k, inside: count(c["in"]), roof: count(c.roof) }; });
      v.marshal = ms.marshal; v.first = ms.order[ms.first]; v.turn = cur;
      v.bandits = ms.order.map(function (p) { var b = ms.B[p]; return { id: p, who: b.who, name: self.nm(ms, p), bot: isBot(p), car: b.car, roof: b.roof, loot: b.loot.length, bullets: b.bullets, hits: b.hits, hand: b.hand.length, deck: b.deck.length, total: p === pid || open ? self.total(b) : null }; });
      // 已經打出的牌：謀劃時只看得到最上面幾張的牌面（蓋著出的看不到）；行動時只看得到接下來是誰的牌
      var left = ms.stack.slice(ms.step === "plan" ? 0 : ms.done);
      v.stack = { total: ms.stack.length, done: ms.step === "plan" ? 0 : Math.min(ms.done, ms.stack.length), plays: ms.seq.length,
        top: ms.step === "plan" ? ms.stack.slice(-5).map(function (x) { return { by: x.by, a: x.down ? null : x.a }; }) : [], next: ms.step === "plan" ? [] : left.slice(0, 5).map(function (x) { return { by: x.by }; }) };
      v.page = ms.page;
      v.asking = ms.ask ? { by: ms.ask.by, act: ms.ask.act } : null;
      if (ms.ask && ms.ask.by === pid) v.ask = { act: ms.ask.act, hint: ms.ask.hint, opts: ms.ask.opts, spots: ms.ask.spots };
      var me = ms.B[pid];
      if (me) { v.myPlays = ms.stack.filter(function (x) { return x.by === pid; }).map(function (x) { return { a: x.a, down: !!x.down }; }); v.myAt = this.spotName(ms, me.car, me.roof); // 自己這回合出過的牌（蓋著出的自己也看得到）和現在的位置
        v.hand = me.hand; v.myLoot = me.loot; v.canDraw = me.deck.length > 0; v.canDown = me.who === "owl" && !me.played && s && card.t[s.t] !== "tunnel"; v.myTurn = cur === pid; }
      v.progress = "第 " + ms.round + "／" + HX.rounds + " 回合・" + ({ plan: "謀劃階段", steal: "行動階段", ask: "行動階段", event: "回合結束", over: "遊戲結束" })[ms.step];
      return v;
    },
  };
  var HX_API = { HX: HX, HX_WHO: HX_WHO, HX_ACT: HX_ACT, HX_ROUNDS: HX_ROUNDS, HX_STATIONS: HX_STATIONS, HX_EV: HX_EV, HX_CARS: HX_CARS, HX_PURSES: HX_PURSES };
  if (typeof module !== "undefined") module.exports = HX_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
