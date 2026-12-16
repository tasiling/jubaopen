// 娛樂聚寶盆：風聲（身分對戰，可以加電腦）
// 牌組組成和流程參考公開的遊戲規則；角色、技能、神秘人任務都是這裡自己設計的。
// 每人一個祕密身分：潛伏戰線（紅）、軍情處（藍）或神秘人。輪流傳出一張情報，傳到誰面前誰就決定要不要收。
// 同陣營有人收到 3 張自己顏色的情報就獲勝；收到 3 張假情報（黑）的人死亡；神秘人照自己的祕密任務獲勝。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶", "🤖如意"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  // 遊戲中途離開的人：輪到他時由電腦代打，免得整局卡住
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  var FS = { pick: 40, play: 75, pass: 15, counter: 6, rumor: 20, rescue: 10, bot: 2400, hand: 3, draw: 2 };
  var FS_ID = { R: "潛伏戰線", B: "軍情處", G: "神秘人" };
  var FS_COL = { R: "紅色", B: "藍色", K: "假情報" };
  var FS_METHOD = { mi: "密電", zhi: "直達", wen: "文本" };
  // 功能牌：n 名稱、m 傳遞方式、cnt 紅／藍／黑 張數、d 說明
  var FS_FUNC = {
    lock: { n: "鎖定", m: "zhi", cnt: [3, 3, 6], d: "你的出牌階段：指定一位玩家，這回合你傳出的情報到他面前時，他一定要接收。" },
    skip: { n: "調虎離山", m: "wen", cnt: [2, 2, 2], d: "情報傳遞中：讓正要決定的玩家這次直接跳過（不能用在被鎖定的人或傳出的人身上）。" },
    grab: { n: "截獲", m: "mi", cnt: [1, 1, 6], d: "別人的回合，情報傳遞中：把這份情報搶過來，直接收到你面前。" },
    back: { n: "退回", m: "wen", cnt: [3, 3, 2], d: "情報傳到你面前時：讓密電或文本改往反方向傳（被鎖定時不能用）。" },
    peek: { n: "破譯", m: "mi", cnt: [2, 2, 2], d: "情報傳到你面前時：先偷看內容，再決定要不要收。" },
    burn: { n: "燒毀", m: "zhi", cnt: [2, 2, 2], d: "任何時候：燒掉任一位玩家面前的一張假情報。" },
    deny: { n: "識破", m: "zhi", cnt: [5, 5, 4], d: "讓剛剛打出的一張功能牌失效（也可以識破別人的識破）。" },
    probe: { n: "試探", m: "mi", cnt: [6, 6, 6], d: "你的出牌階段：對一位玩家使用。每張試探都寫著三個陣營各要做什麼（摸 1 張或棄 1 張），他照自己的身分做。大家都看得到他摸還是棄，但只有你知道牌上寫什麼，可以推理他的身分。" },
    rumor: { n: "真偽莫辨", m: "wen", cnt: [1, 1, 1], d: "你的出牌階段：翻開和存活人數一樣多的牌，從你開始每人挑一張，直接收到面前當情報。" },
  };
  // 原創角色
  var FS_CHARS = {
    nightingale: { n: "夜鶯", g: "女", s: "聽風", d: "抽牌階段多抽 1 張牌。" },
    pianist: { n: "琴師", g: "男", s: "辨音", d: "每回合一次，情報傳到你面前時，可以先偷看內容（不用破譯）。" },
    blackcat: { n: "黑貓", g: "女", s: "夜襲", d: "每回合一次，可以把一張黑色手牌當【截獲】使用。" },
    captain: { n: "船長", g: "男", s: "逆流", d: "每回合一次，可以把任何一張手牌當【退回】使用。" },
    gardener: { n: "花匠", g: "女", s: "修剪", d: "每回合一次，可以把一張紅色或藍色手牌當【調虎離山】使用。" },
    tailor: { n: "老裁縫", g: "男", s: "縫補", d: "出牌階段限一次：棄 2 張手牌，燒掉任一位玩家面前的一張假情報。" },
    postman: { n: "郵差", g: "男", s: "快遞", d: "你傳出的密電或文本，可以改成直達，傳給任何一位玩家。" },
    driver: { n: "車夫", g: "男", s: "繞路", d: "你傳出密電或文本時，可以選擇往下家或上家的方向傳。" },
    shopkeeper: { n: "掌櫃", g: "男", s: "記帳", d: "你接收紅色或藍色情報後，摸 1 張牌。" },
    reporter: { n: "記者", g: "女", s: "追問", d: "你的【試探】生效後，你摸 1 張牌。" },
    doctor: { n: "醫生", g: "女", s: "急救", d: "每局一次：有人收到第三張假情報、就要死亡時，可以燒掉那張假情報救他（也能救自己）。" },
    dancer: { n: "舞女", g: "女", s: "迷魂", d: "每局兩次：情報傳到別人面前時，棄 1 張手牌，讓他一定要接收這份情報。" },
    butler: { n: "管家", g: "男", s: "守口", d: "每局兩次：別人的【試探】要你棄牌時，自動改成摸 1 張牌，讓對方猜錯你的身分。" },
    student: { n: "學生", g: "男", s: "傳單", d: "你傳出的文本情報被任何人接收時，你摸 1 張牌。" },
    decoder: { n: "譯電員", g: "女", s: "拆封", d: "【破譯】可以當【識破】使用，【識破】也可以當【破譯】使用。" },
    priest: { n: "神父", g: "男", s: "告解", d: "出牌階段限一次：指定一位玩家，隨機拿走他一張手牌。" },
    chief: { n: "特務長", g: "男", s: "部署", d: "你的出牌階段限一次：可以把任何一張手牌當【鎖定】使用。" },
    actress: { n: "女伶", g: "女", s: "謝幕", d: "你死亡時，手牌全部交給下家，而不是棄掉。" },
  };
  // 神秘人的祕密任務
  var FS_MISSIONS = {
    hoard: { n: "囤貨商", d: "你的回合結束時，手牌有 8 張以上就獲勝。" },
    collector: { n: "收藏家", d: "面前有 5 張以上情報（任何顏色）時獲勝。" },
    double: { n: "雙面人", d: "面前紅色和藍色情報各有 2 張以上時獲勝。" },
    firewalker: { n: "玩火者", d: "面前有 2 張假情報，而且紅色、藍色情報合計 2 張以上時獲勝。" },
    redfall: { n: "收網人", d: "潛伏戰線的玩家全部死亡時獲勝。" },
    bluefall: { n: "清道夫", d: "軍情處的玩家全部死亡時獲勝。" },
    survivor: { n: "倖存者", d: "只剩你和另一位玩家活著時獲勝。" },
    reaper: { n: "送葬人", d: "有 2 位玩家死亡、而你還活著時獲勝。" },
  };
  var FS_SPLIT = { 3: [1, 1, 1], 4: [1, 1, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [3, 3, 1] };
  // 試探牌上的指示（依序是 紅、藍、神秘人；d 摸 1、x 棄 1）
  var FS_PROBE = ["dxx", "xdx", "xxd", "xdd", "dxd", "ddx"];
  // 2 紅對 2 藍（沒有神秘人）時用的試探：紅藍一定一摸一棄，才看得出身分
  var FS_PROBE_T = ["dxx", "xdx", "dxd", "xdd", "dxx", "xdx"];
  // 4 個位子時可以選「2 紅對 2 藍」
  function fsSplitOf(n, mode) { return n === 4 && mode === "teams" ? [2, 2, 0] : FS_SPLIT[n]; }
  function fsDeck(teams) {
    var d = [], n = 0;
    Object.keys(FS_FUNC).forEach(function (f) {
      var F = FS_FUNC[f];
      ["R", "B", "K"].forEach(function (c, ci) {
        for (var i = 0; i < F.cnt[ci]; i++) {
          var card = { id: "k" + (n++), f: f, c: c, m: F.m };
          if (f === "probe") card.pe = (teams ? FS_PROBE_T : FS_PROBE)[i % FS_PROBE.length];
          d.push(card);
        }
      });
    });
    return shuffle(d);
  }

  Room.modes.fengsheng = {
    name: "風聲", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 7) fail("風聲最多 7 個人");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 7 - humans.length);
      if (humans.length + bots < 3) fail("風聲至少要 3 個位子，請加電腦玩家");
      ms.order = humans.slice(); ms.botNames = {}; ms.names = {};
      var bn = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = bn[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (p) { ms.names[p] = isBot(p) ? ms.botNames[p] : (room.player(p) || {}).name; });
      var n = ms.order.length, sp = fsSplitOf(n, room.settings.fsSplit), ids = [];
      ms.split = sp; ms.teams = !sp[2];
      ["R", "B", "G"].forEach(function (f, k) { for (var j = 0; j < sp[k]; j++) ids.push(f); });
      ids = shuffle(ids);
      ms.id = {}; ms.mission = {}; ms.alive = {}; ms.hand = {}; ms.intel = {}; ms.char = {}; ms.opts = {}; ms.used = {}; ms.uses = {}; ms.secret = {};
      var missions = shuffle(Object.keys(FS_MISSIONS)), chars = shuffle(Object.keys(FS_CHARS));
      ms.order.forEach(function (p, k) {
        ms.id[p] = ids[k]; ms.alive[p] = true; ms.hand[p] = []; ms.intel[p] = []; ms.used[p] = {}; ms.uses[p] = {}; ms.secret[p] = [];
        if (ids[k] === "G") ms.mission[p] = missions.pop();
        ms.opts[p] = [chars.pop(), chars.pop()];
      });
      ms.deck = fsDeck(ms.teams); ms.dis = [];
      ms.order.forEach(function (p) { this.draw(room, p, FS.hand); }, this);
      ms.turnNo = 0; ms.turn = ms.order[0];
      ms.step = "pick";
      ms.order.forEach(function (p) { if (isBot(p)) ms.char[p] = ms.opts[p][Math.floor(Math.random() * 2)]; });
      bannerOf(room, "風聲", "每人一個祕密身分，傳情報、收情報：收到 3 張自己顏色的情報就獲勝！");
      this.say(room, "風聲開始！每人從 2 個角色裡挑 1 個");
      if (this.allPicked(ms)) return this.startTurn(room, ms.order[0]);
      room.setTimer(FS.pick * 1000, "p_pick");
    },
    say: function (room, text, ex) {
      var ms = room.ms, seq = ((ms.last && ms.last.seq) || 0) + 1;
      ms.last = { text: text, seq: seq }; room.addLog(text);
      ms.feed = ms.feed || [];
      var e = { seq: seq, text: text };
      if (ex) { if (ex.by) e.by = ex.by; if (ex.to) e.to = ex.to; if (ex.kind) e.kind = ex.kind; if (ex.card) e.card = { f: ex.card.f, c: ex.card.c, m: ex.card.m }; if (ex.m) e.m = ex.m; if (ex.c) e.c = ex.c; }
      ms.feed.push(e);
      if (ms.feed.length > 12) ms.feed.shift();
    },
    nm: function (ms, p) { return ms.names[p] || "?"; },
    allPicked: function (ms) { return ms.order.every(function (p) { return ms.char[p]; }); },
    living: function (ms) { return ms.order.filter(function (p) { return ms.alive[p]; }); },
    next: function (ms, p, dir) {
      var n = ms.order.length, i = ms.order.indexOf(p);
      for (var k = 1; k <= n; k++) { var q = ms.order[(((i + k * (dir || 1)) % n) + n) % n]; if (ms.alive[q]) return q; }
      return p;
    },
    draw: function (room, p, n) {
      var ms = room.ms;
      for (var i = 0; i < n; i++) {
        if (!ms.deck.length) { if (!ms.dis.length) return; ms.deck = shuffle(ms.dis); ms.dis = []; }
        ms.hand[p].push(ms.deck.pop());
      }
    },
    cardIdx: function (ms, p, id) { var h = ms.hand[p]; for (var i = 0; i < h.length; i++) if (h[i].id === String(id)) return i; return -1; },
    takeCard: function (ms, p, id) { var i = this.cardIdx(ms, p, id); if (i < 0) fail("沒有這張牌"); return ms.hand[p].splice(i, 1)[0]; },
    count: function (ms, p, c) { return ms.intel[p].filter(function (x) { return x.c === c; }).length; },
    // 這張牌可不可以當作某種功能牌使用（含角色技能）
    asOk: function (ms, p, card, f) {
      if (card.f === f) return "card";
      var ch = ms.char[p], t = ms.turnNo;
      if (f === "grab" && ch === "blackcat" && card.c === "K" && ms.used[p].blackcat !== t) return "blackcat";
      if (f === "back" && ch === "captain" && ms.used[p].captain !== t) return "captain";
      if (f === "skip" && ch === "gardener" && card.c !== "K" && ms.used[p].gardener !== t) return "gardener";
      if (ch === "decoder" && ((f === "deny" && card.f === "peek") || (f === "peek" && card.f === "deny"))) return "decoder";
      if (f === "lock" && ch === "chief" && ms.used[p].chief !== t) return "chief";
      return null;
    },
    startTurn: function (room, p) {
      var ms = room.ms;
      room.clearTimer();
      ms.turnNo++; room.qIdx = ms.turnNo;
      ms.turn = p; ms.step = "play"; ms.lockT = null; ms.flow = null; ms.pend = null; ms.probeShow = null;
      this.draw(room, p, FS.draw + (ms.char[p] === "nightingale" ? 1 : 0));
      this.say(room, "輪到 " + this.nm(ms, p) + (ms.char[p] === "nightingale" ? "（夜鶯・聽風：多摸 1 張）" : "") + "：先出功能牌，再傳出一張情報", { by: p, kind: "turn" });
      this.timerFor(room, p, FS.play, "p_play");
    },
    timerFor: function (room, p, sec, kind) { var auto = isBot(p) || gone(room, p); room.setTimer(auto ? FS.bot + Math.floor(Math.random() * 900) : sec * 1000, auto ? kind + "_bot" : kind); },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (ms.step === "over") fail("遊戲結束了");
      if (!(pid in ms.alive)) fail("你不在這局遊戲裡");
      if (a === "pickChar") {
        if (ms.step !== "pick") fail("現在不是挑角色");
        if (ms.opts[pid].indexOf(String(d.c)) < 0) fail("沒有這個角色");
        ms.char[pid] = String(d.c);
        if (this.allPicked(ms)) { this.say(room, "角色：" + ms.order.map(function (p) { return self.nm(ms, p) + "＝" + FS_CHARS[ms.char[p]].n; }).join("、")); return this.startTurn(room, ms.order[0]); }
        return;
      }
      if (!ms.alive[pid]) fail("你已經出局了");
      if (a === "deny") return this.playDeny(room, pid, d);
      if (ms.step === "counter") fail("等識破的時間結束");
      if (a === "burn") { if (ms.step !== "play" && ms.step !== "pass") fail("現在不能燒毀"); return this.useFunc(room, pid, "burn", d); }
      if (a === "dance") return this.dance(room, pid);
      if (a === "rescue") return this.rescue(room, pid, d.yes === true || d.yes === 1 || d.yes === "1");
      if (a === "rumorPick") return this.rumorPick(room, pid, d);
      if (ms.step === "play") {
        if (ms.turn !== pid) fail("還沒輪到你");
        if (a === "probe" || a === "lock" || a === "rumor") return this.useFunc(room, pid, a, d);
        if (a === "tailor") return this.skillTailor(room, pid, d);
        if (a === "priest") return this.skillPriest(room, pid, d);
        if (a === "send") return this.send(room, pid, d);
      }
      if (ms.step === "pass") {
        var F = ms.flow;
        if (a === "accept") { if (F.at !== pid) fail("情報不在你面前"); return this.accept(room, pid); }
        if (a === "decline") {
          if (F.at !== pid) fail("情報不在你面前");
          if (this.forced(ms)) fail("你一定要接收這份情報");
          return this.moveOn(room, false);
        }
        if (a === "listen") {
          if (F.at !== pid || ms.char[pid] !== "pianist" || ms.used[pid].pianist === ms.turnNo) fail("不能用辨音");
          ms.used[pid].pianist = ms.turnNo; F.seen[pid] = 1;
          this.say(room, this.nm(ms, pid) + "（琴師・辨音）偷聽了這份情報", { by: pid, kind: "skill" });
          return;
        }
        if (a === "grab" || a === "skip" || a === "back" || a === "peek") return this.useFunc(room, pid, a, d);
      }
      fail("現在不能這樣做");
    },
    // 打出功能牌（先開識破的時間窗）
    useFunc: function (room, pid, f, d) {
      var ms = room.ms, card = ms.hand[pid][this.cardIdx(ms, pid, d.card)];
      if (!card) fail("沒有這張牌");
      var how = this.asOk(ms, pid, card, f);
      if (!how) fail("這張牌不能當【" + FS_FUNC[f].n + "】用");
      var F = ms.flow, tgt = d.target != null ? String(d.target) : null;
      if (f === "probe" || f === "lock") {
        if (!tgt || tgt === pid || !ms.alive[tgt]) fail("選一位其他玩家");
        if (f === "lock" && ms.lockT) fail("這回合已經鎖定過了");
      }
      if (f === "burn") {
        if (!tgt || !ms.alive[tgt]) fail("選一位玩家");
        var bi = ms.intel[tgt].filter(function (x) { return x.id === String(d.intel); })[0];
        if (!bi || bi.c !== "K") fail("只能燒掉假情報");
      }
      if (f === "grab") {
        if (pid === ms.turn) fail("自己的回合不能截獲");
        if (F.at === pid) fail("情報已經在你面前了");
      }
      if (f === "skip") {
        if (F.at === F.from || F.at === ms.lockT) fail("不能讓傳出的人或被鎖定的人跳過");
        if (F.m === "zhi") fail("直達情報不能用調虎離山");
      }
      if (f === "back") {
        if (F.at !== pid) fail("情報要在你面前才能退回");
        if (F.m === "zhi") fail("直達情報不能退回");
        if (ms.lockT === pid) fail("被鎖定時不能退回");
        if (F.from === pid) fail("不能退回自己的情報");
      }
      if (f === "peek") { if (F.at !== pid) fail("情報要在你面前才能破譯"); if (F.m === "wen") fail("文本本來就看得到"); }
      if (f === "rumor" && ms.deck.length + ms.dis.length < this.living(ms).length) fail("牌不夠了");
      ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); ms.dis.push(card);
      if (how !== "card") ms.used[pid][how] = ms.turnNo;
      var label = FS_FUNC[f].n + (how !== "card" ? "（" + FS_CHARS[ms.char[pid]].n + "・" + FS_CHARS[ms.char[pid]].s + "）" : "");
      this.say(room, this.nm(ms, pid) + " 打出【" + label + "】" + (tgt && f !== "burn" ? "，目標：" + this.nm(ms, tgt) : f === "burn" ? "，要燒掉 " + this.nm(ms, tgt) + " 的假情報" : ""), { by: pid, to: tgt, card: { f: f, c: card.c, m: card.m }, kind: "func" });
      ms.pend = { f: f, by: pid, t: tgt, card: card, intel: d.intel ? String(d.intel) : null, denies: [], back: ms.step };
      ms.step = "counter";
      this.botsDeny(room);
      room.setTimer(FS.counter * 1000, "p_counter");
    },
    playDeny: function (room, pid, d) {
      var ms = room.ms;
      if (ms.step !== "counter") fail("現在沒有可以識破的牌");
      var P = ms.pend, last = P.denies.length ? P.denies[P.denies.length - 1].by : P.by;
      if (last === pid) fail("不能識破自己的牌");
      var card = ms.hand[pid][this.cardIdx(ms, pid, d.card)];
      if (!card) fail("沒有這張牌");
      var how = this.asOk(ms, pid, card, "deny");
      if (!how) fail("這張牌不能當【識破】用");
      ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); ms.dis.push(card);
      P.denies.push({ by: pid });
      this.say(room, this.nm(ms, pid) + " 打出【識破】" + (how !== "card" ? "（譯電員・拆封）" : "") + "！" + (P.denies.length % 2 ? "【" + FS_FUNC[P.f].n + "】失效" : "上一張識破失效"), { by: pid, card: { f: "deny", c: card.c, m: card.m }, kind: "func" });
      room.setTimer(FS.counter * 1000, "p_counter");
    },
    resolvePend: function (room) {
      var ms = room.ms, P = ms.pend, self = this;
      ms.pend = null; ms.step = P.back;
      if (P.denies.length % 2) return this.resume(room);
      var by = P.by, t = P.t, F = ms.flow;
      if (P.f === "probe") {
        var pe = P.card.pe, want = pe.charAt({ R: 0, B: 1, G: 2 }[ms.id[t]]), res;
        if (want === "x" && ms.char[t] === "butler" && (ms.uses[t].butler || 0) < 2) { ms.uses[t].butler = (ms.uses[t].butler || 0) + 1; this.draw(room, t, 1); res = "draw"; }
        else if (want === "x") { if (ms.hand[t].length) { ms.dis.push(ms.hand[t].splice(Math.floor(Math.random() * ms.hand[t].length), 1)[0]); } res = "discard"; }
        else { this.draw(room, t, 1); res = "draw"; }
        ms.secret[by].push({ t: t, pe: pe, res: res });
        this.say(room, this.nm(ms, t) + " 被試探，" + (res === "draw" ? "摸了 1 張牌" : "棄了 1 張牌"), { by: t, kind: "probe" });
        if (ms.char[by] === "reporter") { this.draw(room, by, 1); this.say(room, this.nm(ms, by) + "（記者・追問）試探生效，摸 1 張牌", { by: by, kind: "skill" }); }
        ms.probeShow = { by: by, t: t, pe: pe, res: res };
      } else if (P.f === "lock") ms.lockT = t;
      else if (P.f === "burn") {
        var arr = ms.intel[t], bi = -1;
        arr.forEach(function (x, k) { if (x.id === P.intel) bi = k; });
        if (bi >= 0) { ms.dis.push(arr.splice(bi, 1)[0]); this.say(room, this.nm(ms, t) + " 的一張假情報被燒掉了"); }
      } else if (P.f === "rumor") return this.startRumor(room, by);
      else if (P.f === "grab") {
        if (!F || ms.step !== "pass") return this.resume(room);
        this.say(room, this.nm(ms, by) + " 截獲了這份情報！");
        return this.accept(room, by);
      } else if (P.f === "skip") {
        if (!F || ms.step !== "pass") return this.resume(room);
        this.say(room, this.nm(ms, F.at) + " 被調虎離山，跳過");
        return this.moveOn(room, true);
      } else if (P.f === "back") {
        if (!F || ms.step !== "pass") return this.resume(room);
        F.dir = -F.dir;
        this.say(room, "情報退回，改往反方向傳");
        return this.moveOn(room, true);
      } else if (P.f === "peek") { if (F) F.seen[by] = 1; }
      return this.resume(room);
    },
    // 回到原本的步驟並重新開計時器
    resume: function (room) {
      var ms = room.ms;
      if (ms.step === "over") return;
      if (this.checkEnd(room)) return;
      if (ms.step === "play") return this.timerFor(room, ms.turn, FS.play, "p_play");
      if (ms.step === "pass") return this.timerFor(room, ms.flow.at, FS.pass, "p_pass");
    },
    skillTailor: function (room, pid, d) {
      var ms = room.ms;
      if (ms.char[pid] !== "tailor" || ms.used[pid].tailor === ms.turnNo) fail("不能用縫補");
      var ids = String(d.cards || "").split(",").filter(Boolean), t = String(d.target);
      if (ids.length !== 2 || ids[0] === ids[1]) fail("要棄 2 張手牌");
      var bi = ms.alive[t] ? ms.intel[t].findIndex(function (x) { return x.id === String(d.intel) && x.c === "K"; }) : -1;
      if (bi < 0) fail("選一張假情報");
      var self = this;
      ids.forEach(function (id) { ms.dis.push(self.takeCard(ms, pid, id)); });
      ms.dis.push(ms.intel[t].splice(bi, 1)[0]);
      ms.used[pid].tailor = ms.turnNo;
      this.say(room, this.nm(ms, pid) + "（老裁縫・縫補）棄 2 張牌，燒掉 " + this.nm(ms, t) + " 的一張假情報", { by: pid, to: t, kind: "skill" });
    },
    skillPriest: function (room, pid, d) {
      var ms = room.ms, t = String(d.target);
      if (ms.char[pid] !== "priest" || ms.used[pid].priest === ms.turnNo) fail("不能用告解");
      if (t === pid || !ms.alive[t]) fail("選一位其他玩家");
      if (!ms.hand[t].length) fail("他沒有手牌");
      ms.hand[pid].push(ms.hand[t].splice(Math.floor(Math.random() * ms.hand[t].length), 1)[0]);
      ms.used[pid].priest = ms.turnNo;
      this.say(room, this.nm(ms, pid) + "（神父・告解）從 " + this.nm(ms, t) + " 手上拿走一張牌", { by: pid, to: t, kind: "skill" });
    },
    dance: function (room, pid) {
      var ms = room.ms, F = ms.flow;
      if (ms.step !== "pass" || ms.char[pid] !== "dancer" || (ms.uses[pid].dancer || 0) >= 2) fail("不能用迷魂");
      if (F.at === pid) fail("不能用在自己身上");
      if (!ms.hand[pid].length) fail("要棄 1 張手牌");
      ms.dis.push(ms.hand[pid].shift());
      ms.uses[pid].dancer = (ms.uses[pid].dancer || 0) + 1;
      F.must = F.at;
      this.say(room, this.nm(ms, pid) + "（舞女・迷魂）棄 1 張牌：" + this.nm(ms, F.at) + " 一定要接收這份情報", { by: pid, to: F.at, kind: "skill" });
    },
    forced: function (ms) { var F = ms.flow; return F.at === F.from || F.at === ms.lockT || F.must === F.at; },
    send: function (room, pid, d) {
      var ms = room.ms, card = this.takeCard(ms, pid, d.card), m = card.m, dir = 1, tgt = null;
      try {
        if (d.zhi && card.m !== "zhi") { if (ms.char[pid] !== "postman") fail("只有郵差能改成直達"); m = "zhi"; }
        if (m === "zhi") { tgt = String(d.target); if (!ms.alive[tgt] || tgt === pid) fail("直達要選一位其他玩家"); }
        if (d.dir === -1 || d.dir === "-1") { if (ms.char[pid] !== "driver") fail("只有車夫能選方向"); dir = -1; }
      } catch (e) { ms.hand[pid].push(card); throw e; }
      ms.flow = { card: card, from: pid, m: m, dir: dir, at: m === "zhi" ? tgt : this.next(ms, pid, dir), seen: {}, hops: 0, must: null };
      ms.flow.seen[pid] = 1;
      ms.step = "pass";
      this.say(room, this.nm(ms, pid) + " 用" + FS_METHOD[m] + "傳出一份情報" + (m === "wen" ? "（" + FS_COL[card.c] + "・" + FS_FUNC[card.f].n + "）" : "") + (m !== card.m ? "（郵差・快遞改成直達）" : dir < 0 ? "（車夫・繞路往上家）" : "") + "，傳到 " + this.nm(ms, ms.flow.at), { by: pid, to: ms.flow.at, m: m, card: m === "wen" ? card : null, kind: "send" });
      this.timerFor(room, ms.flow.at, FS.pass, "p_pass");
      this.arrived(room);
    },
    // 情報往下一個人（skipped：被跳過或退回，不算拒收）
    moveOn: function (room, skipped) {
      var ms = room.ms, F = ms.flow;
      F.hops++; F.must = null;
      if (F.m === "zhi") { F.at = F.from; }
      else {
        F.at = this.next(ms, F.at, F.dir);
        if (F.hops > ms.order.length * 3) F.at = F.from;
      }
      if (F.at === F.from && !skipped) this.say(room, "情報回到 " + this.nm(ms, F.from) + " 面前，他一定要接收");
      else this.say(room, "情報傳到 " + this.nm(ms, F.at));
      this.timerFor(room, F.at, FS.pass, "p_pass");
      this.arrived(room);
    },
    accept: function (room, pid) {
      var ms = room.ms, F = ms.flow, card = F.card;
      ms.intel[pid].push(card);
      ms.flow = null; ms.step = "after";
      room.clearTimer();
      this.say(room, this.nm(ms, pid) + " 接收了情報：" + FS_COL[card.c] + "（" + FS_FUNC[card.f].n + "）", { by: pid, c: card.c, card: card, kind: "accept" });
      if (ms.char[pid] === "shopkeeper" && card.c !== "K") { this.draw(room, pid, 1); this.say(room, this.nm(ms, pid) + "（掌櫃・記帳）收到" + FS_COL[card.c] + "情報，摸 1 張牌", { by: pid, kind: "skill" }); }
      if (F.m === "wen" && ms.char[F.from] === "student" && ms.alive[F.from]) { this.draw(room, F.from, 1); this.say(room, this.nm(ms, F.from) + "（學生・傳單）文本被接收，摸 1 張牌", { by: F.from, kind: "skill" }); }
      ms.afterTurn = true;
      return this.afterIntel(room, [pid]);
    },
    // 收情報之後：檢查死亡（醫生可以救）、勝利，然後換下一位
    afterIntel: function (room, who) {
      var ms = room.ms, self = this;
      var dying = who.filter(function (p) { return ms.alive[p] && self.count(ms, p, "K") >= 3; });
      if (dying.length) {
        var p = dying[0], doc = ms.order.filter(function (q) { return ms.alive[q] && ms.char[q] === "doctor" && !ms.uses[q].doctor; })[0];
        if (doc) {
          ms.step = "rescue"; ms.rescue = { p: p, doc: doc, rest: who };
          if (isBot(doc) || gone(room, doc)) { ms.rescue.bot = true; room.setTimer(FS.bot, "p_rescue_bot"); }
          else room.setTimer(FS.rescue * 1000, "p_rescue");
          return;
        }
        this.kill(room, p);
        if (this.checkEnd(room)) return;
        return this.afterIntel(room, who);
      }
      if (this.checkEnd(room)) return;
      if (ms.rumorBack) { ms.rumorBack = null; if (!ms.alive[ms.turn]) return this.endTurn(room); ms.step = "play"; return this.resume(room); }
      return this.endTurn(room);
    },
    rescue: function (room, pid, yes) {
      var ms = room.ms, R = ms.rescue;
      if (ms.step !== "rescue" || R.doc !== pid) fail("現在不能急救");
      ms.uses[pid].doctor = 1;
      ms.step = "after"; ms.rescue = null;
      if (yes) {
        var arr = ms.intel[R.p], bi = -1;
        arr.forEach(function (x, k) { if (x.c === "K") bi = k; });
        if (bi >= 0) ms.dis.push(arr.splice(bi, 1)[0]);
        this.say(room, this.nm(ms, pid) + "（醫生・急救）燒掉 " + this.nm(ms, R.p) + " 的一張假情報，救了他", { by: pid, to: R.p, kind: "skill" });
      } else { ms.uses[pid].doctor = 0; this.kill(room, R.p); }
      if (this.checkEnd(room)) return;
      return this.afterIntel(room, R.rest);
    },
    kill: function (room, p) {
      var ms = room.ms;
      ms.alive[p] = false;
      this.say(room, this.nm(ms, p) + " 收到 3 張假情報，死亡了。身分是" + FS_ID[ms.id[p]] + (ms.char[p] === "actress" ? "（女伶・謝幕：手牌交給下家）" : ""), { by: p, kind: "death" });
      bannerOf(room, this.nm(ms, p) + " 死亡", "身分是" + FS_ID[ms.id[p]]);
      if (ms.char[p] === "actress") { var nx = this.next(ms, p, 1); ms.hand[nx] = ms.hand[nx].concat(ms.hand[p]); }
      else ms.dis = ms.dis.concat(ms.hand[p]);
      ms.hand[p] = [];
      ms.dis = ms.dis.concat(ms.intel[p]); ms.intel[p] = [];
    },
    // 勝利判定
    checkEnd: function (room) {
      var ms = room.ms, self = this, live = this.living(ms);
      var dead = ms.order.filter(function (p) { return !ms.alive[p]; });
      var win = null, why = "";
      ["R", "B"].forEach(function (f) {
        if (win) return;
        var c = f === "R" ? "R" : "B";
        var hit = ms.order.filter(function (p) { return ms.alive[p] && ms.id[p] === f && self.count(ms, p, c) >= 3; })[0];
        if (hit) { win = ms.order.filter(function (p) { return ms.id[p] === f; }); why = self.nm(ms, hit) + " 收齊 3 張" + FS_COL[c] + "情報，" + FS_ID[f] + "獲勝！"; }
      });
      if (!win) {
        live.forEach(function (p) {
          if (win || ms.id[p] !== "G") return;
          var mk = ms.mission[p], I = ms.intel[p], r = self.count(ms, p, "R"), b = self.count(ms, p, "B"), k = self.count(ms, p, "K"), ok = false;
          if (mk === "collector") ok = I.length >= 5;
          if (mk === "double") ok = r >= 2 && b >= 2;
          if (mk === "firewalker") ok = k >= 2 && r + b >= 2;
          if (mk === "redfall") ok = ms.order.every(function (q) { return ms.id[q] !== "R" || !ms.alive[q]; });
          if (mk === "bluefall") ok = ms.order.every(function (q) { return ms.id[q] !== "B" || !ms.alive[q]; });
          if (mk === "survivor") ok = live.length === 2 && ms.order.length > 2;
          if (mk === "reaper") ok = dead.length >= 2;
          if (mk === "hoard") ok = ms.hoardCheck === p && ms.hand[p].length >= 8;
          if (ok) { win = [p]; why = self.nm(ms, p) + " 是神秘人，完成任務「" + FS_MISSIONS[mk].n + "」：" + FS_MISSIONS[mk].d; }
        });
      }
      // 2 紅對 2 藍：對方整隊都死了，活著的這隊獲勝
      if (!win && ms.teams) {
        ["R", "B"].forEach(function (f) {
          if (win) return;
          var o = f === "R" ? "B" : "R";
          if (ms.order.every(function (q) { return ms.id[q] !== o || !ms.alive[q]; }) && live.some(function (q) { return ms.id[q] === f; })) { win = ms.order.filter(function (q) { return ms.id[q] === f; }); why = FS_ID[o] + "全部陣亡，" + FS_ID[f] + "獲勝！"; }
        });
      }
      if (!win && live.length <= 1) { win = live; why = live.length ? "只剩 " + this.nm(ms, live[0]) + " 活著" : "大家都死了"; }
      if (!win) return false;
      this.finish(room, win, why);
      return true;
    },
    finish: function (room, win, why) {
      var ms = room.ms, self = this;
      ms.step = "over"; ms.winners = win;
      this.say(room, why);
      ms.order.forEach(function (p) { if (!isBot(p) && room.player(p)) room.scores[p] = win.indexOf(p) >= 0 ? 1 : 0; });
      ms.final = {
        winners: win.map(function (p) { return self.nm(ms, p); }), unit: "", big: win.length ? win.map(function (p) { return self.nm(ms, p); }).join("、") : "沒有人", small: why,
        rank: ms.order.map(function (p) { return { name: self.nm(ms, p) + "（" + FS_ID[ms.id[p]] + (ms.mission[p] ? "・" + FS_MISSIONS[ms.mission[p]].n : "") + "）", score: win.indexOf(p) >= 0 ? "獲勝" : ms.alive[p] ? "" : "死亡" }; }),
      };
      room.clearTimer(); room.status = "ended";
      room.winnerId = win.filter(function (p) { return !isBot(p); })[0] || null;
    },
    endTurn: function (room) {
      var ms = room.ms, p = ms.turn;
      ms.hoardCheck = p;
      if (ms.alive[p] && this.checkEnd(room)) return;
      ms.hoardCheck = null;
      return this.startTurn(room, this.next(ms, p, 1));
    },
    // 真偽莫辨：翻開存活人數張牌，從出牌的人開始每人挑一張收到面前
    startRumor: function (room, by) {
      var ms = room.ms, live = this.living(ms), cards = [];
      for (var i = 0; i < live.length; i++) { if (!ms.deck.length) { ms.deck = shuffle(ms.dis); ms.dis = []; } cards.push(ms.deck.pop()); }
      var order = [by], q = by;
      while (order.length < live.length) { q = this.next(ms, q, 1); order.push(q); }
      ms.rumor = { cards: cards, order: order, k: 0, got: [] };
      ms.step = "rumor";
      this.say(room, "真偽莫辨：翻開 " + cards.length + " 張牌，從 " + this.nm(ms, by) + " 開始每人挑一張");
      this.timerFor(room, order[0], FS.rumor, "p_rumor");
    },
    rumorPick: function (room, pid, d) {
      var ms = room.ms, R = ms.rumor;
      if (ms.step !== "rumor" || R.order[R.k] !== pid) fail("還沒輪到你挑");
      var i = R.cards.findIndex(function (x) { return x.id === String(d.card); });
      if (i < 0) fail("沒有這張牌");
      var c = R.cards.splice(i, 1)[0];
      ms.intel[pid].push(c); R.got.push(pid);
      this.say(room, this.nm(ms, pid) + " 挑了一張" + FS_COL[c.c]);
      R.k++;
      if (R.k < R.order.length) return this.timerFor(room, R.order[R.k], FS.rumor, "p_rumor");
      ms.rumor = null; ms.step = "after"; ms.rumorBack = true;
      return this.afterIntel(room, R.got);
    },
    // 輪到自己卻沒有牌可以傳：輸掉（死亡效果不會觸發）
    loseNoCard: function (room, p) {
      var ms = room.ms;
      ms.alive[p] = false;
      ms.dis = ms.dis.concat(ms.intel[p]); ms.intel[p] = [];
      this.say(room, this.nm(ms, p) + " 沒有牌可以傳出情報，輸了");
      if (this.checkEnd(room)) return;
      return this.endTurn(room);
    },
    // ── 電腦 ──
    teamOf: function (ms, p) { return ms.id[p]; },
    // 情報到了某人面前：過一下子讓電腦看要不要出手（截獲、調虎離山）
    arrived: function (room) {
      var ms = room.ms;
      ms.flowSeq = (ms.flowSeq || 0) + 1;
      if (ms.order.some(function (b) { return (isBot(b) || gone(room, b)) && ms.alive[b]; })) room.later(1600 + Math.floor(Math.random() * 900), "fs_bots", ms.flowSeq);
    },
    later: function (room, kind, seq) {
      var ms = room.ms;
      if (kind === "fs_bots" && ms.step === "pass" && ms.flowSeq === seq) this.botsInterrupt(room);
    },
    // 這份情報的顏色，電腦想不想要（神秘人看自己的任務）
    botWants: function (ms, b, c) {
      if (c === "K") return false;
      var my = ms.id[b];
      if (my === "R" || my === "B") return c === my;
      var mk = ms.mission[b];
      if (mk === "collector" || mk === "double" || mk === "firewalker") return true;
      return Math.random() < 0.3;
    },
    botsInterrupt: function (room) {
      var ms = room.ms, F = ms.flow, self = this;
      if (!F || ms.step !== "pass") return;
      var bots = shuffle(ms.order.filter(function (b) { return (isBot(b) || gone(room, b)) && ms.alive[b] && F.at !== b; }));
      for (var i = 0; i < bots.length; i++) {
        var b = bots[i], H = ms.hand[b], my = ms.id[b], known = F.m === "wen" || F.seen[b], c = known ? F.card.c : null;
        // 別人快要湊齊另一個顏色了（自己陣營的顏色就不擋）
        var danger = known && c !== "K" && c !== my && this.count(ms, F.at, c) >= 2;
        if (b !== ms.turn) {
          var g = H.filter(function (x) { return self.asOk(ms, b, x, "grab"); })[0];
          var grab = g && ((known && (this.botWants(ms, b, c) || danger)) || (!known && this.count(ms, b, "K") === 0 && Math.random() < 0.12));
          if (grab && this.count(ms, b, "K") < 2) return this.useFunc(room, b, "grab", { card: g.id });
        }
        if (danger && F.m !== "zhi" && F.at !== F.from && F.at !== ms.lockT && !this.forced(ms)) {
          var s = H.filter(function (x) { return self.asOk(ms, b, x, "skip"); })[0];
          if (s) return this.useFunc(room, b, "skip", { card: s.id });
        }
      }
    },
    botsDeny: function (room) {
      var ms = room.ms, P = ms.pend, self = this;
      // 電腦只會識破針對自己的試探、鎖定或燒自己的好情報
      ms.order.forEach(function (b) {
        if (!isBot(b) || !ms.alive[b] || ms.step !== "counter" || P.by === b) return;
        var bad = (P.f === "lock" && P.t === b) || (P.f === "probe" && P.t === b && Math.random() < 0.4);
        if (!bad || P.denies.length) return;
        var c = ms.hand[b].filter(function (x) { return self.asOk(ms, b, x, "deny"); })[0];
        if (c) self.playDeny(room, b, { card: c.id });
      });
    },
    botPlay: function (room, p) {
      var ms = room.ms, self = this, H = ms.hand[p], my = ms.id[p];
      // 快死了：燒自己的假情報
      if (this.count(ms, p, "K") >= 1 && ms.char[p] === "tailor" && ms.used[p].tailor !== ms.turnNo && H.length >= 4) { var tk = ms.intel[p].filter(function (x) { return x.c === "K"; })[0]; return this.skillTailor(room, p, { cards: H.slice(0, 2).map(function (x) { return x.id; }).join(","), target: p, intel: tk.id }), this.timerFor(room, p, FS.play, "p_play"); }
      if (this.count(ms, p, "K") >= 1) { var bc = H.filter(function (x) { return x.f === "burn"; })[0]; var mine = ms.intel[p].filter(function (x) { return x.c === "K"; })[0]; if (bc && mine) return this.useFunc(room, p, "burn", { card: bc.id, target: p, intel: mine.id }); }
      var others = this.living(ms).filter(function (q) { return q !== p; });
      if (!ms.botProbed || ms.botProbed !== ms.turnNo) {
        ms.botProbed = ms.turnNo;
        var pc = H.filter(function (x) { return x.f === "probe"; })[0];
        if (pc && Math.random() < 0.5) return this.useFunc(room, p, "probe", { card: pc.id, target: others[Math.floor(Math.random() * others.length)] });
      }
      if (!H.length) return this.loseNoCard(room, p);
      // 傳情報：有自己顏色的就用密電／文本往下傳；否則把假情報直達給別人
      var mc = my === "R" ? "R" : my === "B" ? "B" : null;
      var good = H.filter(function (x) { return x.c === mc && x.m !== "zhi"; })[0];
      if (good) return this.send(room, p, { card: good.id });
      // 假情報用密電／文本傳，繞一圈沒人收會回到自己面前，所以自己快死時改傳別的
      var myK = this.count(ms, p, "K");
      var black = H.filter(function (x) { return x.c === "K" && (x.m === "zhi" || myK <= 1); })[0];
      var safe = H.filter(function (x) { return x.c !== "K" && x.m !== "zhi"; })[0];
      if (!black && safe) return this.send(room, p, { card: safe.id });
      if (black) {
        var tgt = others[Math.floor(Math.random() * others.length)];
        if (black.m === "zhi") {
          var lk = H.filter(function (x) { return x.f === "lock" && x !== black; })[0];
          if (lk && !ms.lockT && Math.random() < 0.5) return this.useFunc(room, p, "lock", { card: lk.id, target: tgt });
          return this.send(room, p, { card: black.id, target: ms.lockT || tgt });
        }
        return this.send(room, p, { card: black.id });
      }
      var any = H[Math.floor(Math.random() * H.length)];
      return this.send(room, p, { card: any.id, target: others[Math.floor(Math.random() * others.length)] });
    },
    botPass: function (room, p) {
      var ms = room.ms, F = ms.flow, my = ms.id[p], self0 = this;
      if (this.forced(ms)) {
        // 一定要收、又可能收到第三張假情報：先燒掉自己的一張假情報
        var kk = this.count(ms, p, "K"), maybeBlack = (F.m === "wen" || F.seen[p]) ? F.card.c === "K" : true;
        if (kk >= 2 && maybeBlack && !(F.burnTry && F.burnTry[p])) {
          var bc2 = ms.hand[p].filter(function (x) { return self0.asOk(ms, p, x, "burn"); })[0], mk = ms.intel[p].filter(function (x) { return x.c === "K"; })[0];
          if (bc2 && mk) { F.burnTry = F.burnTry || {}; F.burnTry[p] = 1; return this.useFunc(room, p, "burn", { card: bc2.id, target: p, intel: mk.id }); }
        }
        return this.accept(room, p);
      }
      var known = F.m === "wen" || F.seen[p], c = F.card.c, k = this.count(ms, p, "K"), self = this;
      if (!known && !(F.peeked && F.peeked[p])) {
        var pk = ms.hand[p].filter(function (x) { return self.asOk(ms, p, x, "peek"); })[0];
        if (pk && (k >= 1 || Math.random() < 0.5)) { F.peeked = F.peeked || {}; F.peeked[p] = 1; return this.useFunc(room, p, "peek", { card: pk.id }); }
      }
      if (known) {
        if (c === "K") return this.moveOn(room, false);
        if ((my === "R" && c === "R") || (my === "B" && c === "B") || (my === "G" && Math.random() < 0.5)) return this.accept(room, p);
        return this.moveOn(room, false);
      }
      if (ms.char[p] === "pianist" && ms.used[p].pianist !== ms.turnNo) { ms.used[p].pianist = ms.turnNo; F.seen[p] = 1; return this.botPass(room, p); }
      var risk = k >= 2 ? 0 : k === 1 ? 0.08 : 0.2;
      if (Math.random() < risk) return this.accept(room, p);
      return this.moveOn(room, false);
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_pick" && ms.step === "pick") { ms.order.forEach(function (p) { if (!ms.char[p]) ms.char[p] = ms.opts[p][0]; }); return this.startTurn(room, ms.order[0]); }
      if (kind === "p_counter" && ms.step === "counter") return this.resolvePend(room);
      if ((kind === "p_play" || kind === "p_play_bot") && ms.step === "play") {
        if (kind === "p_play_bot" || isBot(ms.turn)) return this.botPlay(room, ms.turn);
        var H = ms.hand[ms.turn];
        if (!H.length) return this.loseNoCard(room, ms.turn);
        var others = this.living(ms).filter(function (q) { return q !== ms.turn; });
        this.say(room, this.nm(ms, ms.turn) + " 時間到，隨機傳出一張");
        return this.send(room, ms.turn, { card: H[0].id, target: others[0] });
      }
      if ((kind === "p_pass" || kind === "p_pass_bot") && ms.step === "pass") {
        var at = ms.flow.at;
        if (kind === "p_pass_bot" || isBot(at)) return this.botPass(room, at);
        if (this.forced(ms)) return this.accept(room, at);
        return this.moveOn(room, false);
      }
      if ((kind === "p_rumor" || kind === "p_rumor_bot") && ms.step === "rumor") {
        var R = ms.rumor, who = R.order[R.k], my = ms.id[who];
        var pickc = R.cards.filter(function (x) { return (my === "R" && x.c === "R") || (my === "B" && x.c === "B"); })[0] || R.cards.filter(function (x) { return x.c !== "K"; })[0] || R.cards[0];
        return this.rumorPick(room, who, { card: pickc.id });
      }
      if ((kind === "p_rescue" || kind === "p_rescue_bot") && ms.step === "rescue") {
        var Rs = ms.rescue, yes = kind === "p_rescue_bot" ? (Rs.p === Rs.doc || Math.random() < 0.5) : false;
        return this.rescue(room, Rs.doc, yes);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, F = ms.flow;
      var pub = {};
      ms.order.forEach(function (p) {
        pub[p] = {
          name: self.nm(ms, p), bot: isBot(p), alive: ms.alive[p], char: ms.char[p] || null, hand: ms.hand[p].length, intel: ms.intel[p],
          id: !ms.alive[p] || ms.step === "over" || p === pid ? ms.id[p] : null,
        };
      });
      var v = {
        kind: "fengsheng", step: ms.step, order: ms.order, turn: ms.turn, players: pub, names: ms.names, bots: ms.botNames, lockT: ms.lockT,
        funcs: FS_FUNC, chars: FS_CHARS, missions: FS_MISSIONS, idName: FS_ID, colName: FS_COL, methodName: FS_METHOD, deckN: ms.deck.length,
        last: ms.last, final: ms.final || null, progress: ms.turnNo ? "第 " + ms.turnNo + " 回合" : "挑角色", feed: (ms.feed || []).slice(-8), turnNo: ms.turnNo,
        split: ms.split || FS_SPLIT[ms.order.length], teams: !!ms.teams,
      };
      if (pid in ms.alive) {
        v.me = { id: ms.id[pid], mission: ms.mission[pid] || null, hand: ms.hand[pid], char: ms.char[pid] || null, opts: ms.step === "pick" && !ms.char[pid] ? ms.opts[pid] : null, alive: ms.alive[pid], secret: ms.secret[pid], used: ms.used[pid], uses: ms.uses[pid], turnNo: ms.turnNo };
        if (ms.mission[pid]) v.me.missionInfo = FS_MISSIONS[ms.mission[pid]];
      }
      if (F) v.flow = { from: F.from, m: F.m, at: F.at, dir: F.dir, must: F.must || null, forced: this.forced(ms), card: F.m === "wen" || F.seen[pid] ? F.card : null, back: F.card.id && F.m !== "wen" ? { m: F.m } : null };
      if (ms.pend) v.pend = { f: ms.pend.f, by: ms.pend.by, t: ms.pend.t, denies: ms.pend.denies.length, lastBy: ms.pend.denies.length ? ms.pend.denies[ms.pend.denies.length - 1].by : ms.pend.by, card: { f: ms.pend.card.f, c: ms.pend.card.c, m: ms.pend.card.m }, as: ms.pend.f };
      if (ms.rumor) v.rumor = { cards: ms.rumor.cards, who: ms.rumor.order[ms.rumor.k] };
      if (ms.rescue) v.rescue = { p: ms.rescue.p, doc: ms.rescue.doc };
      if (ms.probeShow) v.probeShow = { by: ms.probeShow.by, t: ms.probeShow.t, res: ms.probeShow.res, pe: ms.probeShow.by === pid ? ms.probeShow.pe : null };
      return v;
    },
  };
  var FS_API = { FS: FS, FS_FUNC: FS_FUNC, FS_CHARS: FS_CHARS, FS_MISSIONS: FS_MISSIONS, FS_PROBE: FS_PROBE, FS_PROBE_T: FS_PROBE_T, fsDeck: fsDeck, fsSplitOf: fsSplitOf };
  if (typeof module !== "undefined") module.exports = FS_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
