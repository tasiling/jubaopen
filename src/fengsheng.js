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

  var FS = { pick: 40, play: 75, pass: 15, counter: 6, rumor: 20, rescue: 10, look: 25, bot: 2400, hand: 3, draw: 2 };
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
  // 膽量：絕招的代價。每次輪到自己 +1，收到假情報也 +1（越危險越有本錢反擊），一回合最多用一次絕招
  var FS_NERVE = { start: 1, turn: 1, fake: 1, max: 4 };
  // 原創角色：s／d 是常備技，u 是絕招（n 名稱、c 要花的膽量、w 什麼時候能用、p 要選什麼）
  // w：turn 自己的出牌階段、mine 情報在自己面前、flow 情報在別人面前、pass 情報傳遞中
  // 共通限制：技能移動的情報不能讓任何人湊滿 3 張同色，勝利和死亡一定要靠傳情報決定
  var FS_CHARS = {
    nightingale: { n: "夜鶯", g: "女", s: "聽風", d: "抽牌階段多抽 1 張牌。", u: { n: "安可", c: 2, w: "turn", p: [], d: "這回合可以傳出兩份情報：第一份有人收下後，再傳一份。" } },
    pianist: { n: "琴師", g: "男", s: "辨音", d: "每回合一次，密電傳到你面前時，可以先偷看內容。", u: { n: "變調", c: 1, w: "mine", p: ["card"], d: "用一張手牌換掉面前的情報，再把它往下傳（被鎖定也可以用）。換下來的那張收進手牌。" } },
    blackcat: { n: "黑貓", g: "女", s: "夜襲", d: "每回合一次，可以把一張黑色手牌當【截獲】使用。", u: { n: "順手牽羊", c: 3, w: "turn", p: ["intel"], d: "從情報比你多的玩家面前，拿一張紅色或藍色情報到自己面前。" } },
    captain: { n: "船長", g: "男", s: "逆流", d: "每回合一次，可以把任何一張手牌當【退回】使用。", u: { n: "改航", c: 2, w: "flow", p: ["target"], d: "摸 1 張牌，再把傳遞中的情報直接移到任一位玩家面前（可以是你自己，不能是傳出的人），由他決定收不收。" } },
    gardener: { n: "花匠", g: "女", s: "修剪", d: "每回合一次，可以把一張紅色或藍色手牌當【調虎離山】使用。", u: { n: "連根拔起", c: 3, w: "turn", p: ["intel"], d: "燒掉任一位玩家面前的一張紅色或藍色情報。" } },
    tailor: { n: "老裁縫", g: "男", s: "縫補", d: "出牌階段限一次：棄 2 張手牌，燒掉任一位玩家面前的一張假情報。", u: { n: "改標籤", c: 2, w: "turn", p: ["target"], d: "把自己面前的一張假情報，移到另一位玩家面前。" } },
    postman: { n: "郵差", g: "男", s: "快遞", d: "你傳出的密電或文本，可以改成直達，傳給任何一位玩家。", u: { n: "掛號信", c: 1, w: "turn", p: [], d: "摸 1 張牌；這回合你傳出的情報不能被截獲、調虎離山、退回，也不會被別人的絕招改變。" } },
    driver: { n: "車夫", g: "男", s: "繞路", d: "你傳出密電或文本時，可以選擇往下家或上家的方向傳。", u: { n: "拒載", c: 2, w: "turn", p: ["target"], d: "摸 1 張牌，再選一位玩家：這回合他不能接收情報，情報會直接跳過他。" } },
    shopkeeper: { n: "掌櫃", g: "男", s: "記帳", d: "你接收紅色或藍色情報後，摸 1 張牌。", u: { n: "盤點", c: 3, w: "turn", p: ["target"], d: "看一位玩家的全部手牌，再挑一張拿走。" } },
    reporter: { n: "記者", g: "女", s: "追問", d: "你的【試探】生效後，你摸 1 張牌。", u: { n: "頭條", c: 2, w: "turn", p: ["target", "fac"], d: "公開猜一位玩家的身分。猜中：他的身分公開、棄 2 張牌，你摸 1 張；猜錯：你棄 1 張。" } },
    doctor: { n: "醫生", g: "女", s: "巡房", d: "抽牌階段，只要有人面前有 2 張以上假情報，你就多抽 1 張。", u: { n: "急救", c: 2, w: "turn", p: ["intel"], d: "燒掉任一位玩家面前的一張假情報。有人收到第三張、就要死亡時也能用，會跳出來問你（也能救自己）。" } },
    dancer: { n: "舞女", g: "女", s: "謝禮", d: "別人收下你傳出的情報時，如果是假情報，你摸 1 張牌。", u: { n: "迷魂", c: 2, w: "flow", p: [], d: "讓正要決定的玩家一定要接收這份情報。" } },
    butler: { n: "管家", g: "男", s: "守口", d: "別人對你用【試探】時，不管牌上寫什麼，你都是摸 1 張牌。", u: { n: "送客", c: 1, w: "mine", p: [], d: "摸 1 張牌，再把面前的情報直接退給傳出的人，他一定要收（被鎖定也可以用）。" } },
    student: { n: "學生", g: "男", s: "傳單", d: "你傳出的文本情報被任何人接收時，你摸 1 張牌。", u: { n: "遊行", c: 2, w: "turn", p: [], d: "其他玩家各隨機棄 1 張手牌。" } },
    decoder: { n: "譯電員", g: "女", s: "拆封", d: "【破譯】可以當【識破】使用，【識破】也可以當【破譯】使用。", u: { n: "破解", c: 2, w: "pass", p: [], d: "翻開傳遞中的密電或直達，讓大家都看到內容，然後你摸 1 張牌。" } },
    priest: { n: "神父", g: "男", s: "告解", d: "出牌階段限一次：隨機拿走一位玩家的 1 張手牌，他的手牌要比你多。", u: { n: "懺悔", c: 2, w: "turn", p: ["target"], d: "偷看一位玩家的真實身分，只有你知道。" } },
    chief: { n: "特務長", g: "男", s: "部署", d: "每回合一次，可以把任何一張手牌當【鎖定】使用；你的【鎖定】生效後，摸 1 張牌。", u: { n: "栽贓", c: 2, w: "turn", p: ["cardK", "target"], d: "把一張黑色手牌直接放到另一位玩家面前當假情報，然後摸 1 張牌。" } },
    actress: { n: "女伶", g: "女", s: "入戲", d: "你收到假情報後，摸 1 張牌。", u: { n: "卸妝", c: 2, w: "turn", p: [], d: "燒掉自己面前的一張假情報。" } },
  };
  // 神秘人的祕密任務：need 依人數（3～7 人）調整門檻，d 裡的 {x} 會換成那個數字
  var FS_MISSIONS = {
    hoard: { n: "囤貨商", need: [7, 7, 6, 6, 6], d: "你的回合結束時，手牌有 {x} 張以上就獲勝。" },
    collector: { n: "收藏家", need: [7, 7, 5, 6, 5], d: "面前有 {x} 張以上情報（任何顏色）時獲勝。" },
    double: { n: "雙面人", need: [6, 6, 5, 5, 4], d: "面前紅色、藍色都有，而且合計 {x} 張以上時獲勝。" },
    firewalker: { n: "玩火者", need: [5, 5, 3, 4, 3], d: "面前有 2 張假情報，而且紅色、藍色情報合計 {x} 張以上時獲勝。" },
    redfall: { n: "收網人", need: [2, 2, 3, 3, 3], d: "你的回合結束時，潛伏戰線所有人面前的假情報合計 {x} 張以上就獲勝（死亡的人算 3 張）。" },
    bluefall: { n: "清道夫", need: [2, 2, 3, 3, 3], d: "你的回合結束時，軍情處所有人面前的假情報合計 {x} 張以上就獲勝（死亡的人算 3 張）。" },
    loner: { n: "局外人", need: [4, 4, 3, 3, 3], d: "從你的第 {x} 個回合開始，回合結束時面前的情報不到 2 張就獲勝。" },
    crow: { n: "烏鴉", need: [5, 6, 6, 7, 6], d: "你的回合結束時，所有人面前的假情報合計 {x} 張以上就獲勝（死亡的人算 3 張）。" },
  };
  // 更新前開到一半的局可能還留著舊任務，換成最接近的新任務，免得卡住
  function fsMk(mk) { return FS_MISSIONS[mk] ? mk : mk === "survivor" ? "loner" : "crow"; }
  function fsNeed(mk, n) { return FS_MISSIONS[fsMk(mk)].need[Math.max(0, Math.min(4, n - 3))]; }
  function fsMission(mk, n) { mk = fsMk(mk); return { n: FS_MISSIONS[mk].n, d: FS_MISSIONS[mk].d.replace("{x}", fsNeed(mk, n)) }; }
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
      ms.id = {}; ms.mission = {}; ms.alive = {}; ms.hand = {}; ms.intel = {}; ms.char = {}; ms.opts = {}; ms.used = {}; ms.uses = {}; ms.secret = {}; ms.nerve = {}; ms.open = {}; ms.turns = {};
      var missions = shuffle(Object.keys(FS_MISSIONS)), chars = shuffle(Object.keys(FS_CHARS));
      ms.order.forEach(function (p, k) {
        ms.id[p] = ids[k]; ms.alive[p] = true; ms.hand[p] = []; ms.intel[p] = []; ms.used[p] = {}; ms.uses[p] = {}; ms.secret[p] = []; ms.nerve[p] = FS_NERVE.start; ms.turns[p] = 0;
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
    nerve: function (ms, p) { return (ms.nerve && ms.nerve[p]) || 0; },
    addNerve: function (ms, p, n) { ms.nerve = ms.nerve || {}; ms.nerve[p] = Math.max(0, Math.min(FS_NERVE.max, this.nerve(ms, p) + n)); },
    isOpen: function (ms, p) { return !ms.alive[p] || !!(ms.open && ms.open[p]); },
    known: function (F, p) { return F.m === "wen" || !!F.open || !!F.seen[p]; },
    // 情報放到某人面前（不管怎麼來的）：假情報給膽量，女伶摸牌
    gain: function (room, p, card) {
      var ms = room.ms;
      ms.intel[p].push(card);
      if (card.c !== "K") return;
      this.addNerve(ms, p, FS_NERVE.fake);
      if (ms.char[p] === "actress") { this.draw(room, p, 1); this.say(room, this.nm(ms, p) + "（女伶・入戲）收到假情報，摸 1 張牌", { by: p, kind: "skill" }); }
    },
    // 下一個可以收情報的人（被車夫拒載的人跳過）
    nextOpen: function (ms, p, dir) {
      var q = this.next(ms, p, dir);
      return q === ms.ban && this.living(ms).length > 2 ? this.next(ms, q, dir) : q;
    },
    discardRandom: function (ms, p, n) { var k = 0; while (k < n && ms.hand[p].length) { ms.dis.push(ms.hand[p].splice(Math.floor(Math.random() * ms.hand[p].length), 1)[0]); k++; } return k; },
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
      ms.turn = p; ms.step = "play"; ms.lockT = null; ms.flow = null; ms.pend = null; ms.probeShow = null; ms.ban = null; ms.seal = false; ms.encore = false; ms.look = null;
      ms.turns = ms.turns || {}; ms.turns[p] = (ms.turns[p] || 0) + 1;
      this.addNerve(ms, p, FS_NERVE.turn);
      var self = this, ex = 0, exT = "";
      if (ms.char[p] === "nightingale") { ex = 1; exT = "（夜鶯・聽風：多摸 1 張）"; }
      if (ms.char[p] === "doctor" && this.living(ms).some(function (q) { return self.count(ms, q, "K") >= 2; })) { ex = 1; exT = "（醫生・巡房：多摸 1 張）"; }
      this.draw(room, p, FS.draw + ex);
      this.say(room, "輪到 " + this.nm(ms, p) + exT + "：先出功能牌，再傳出一張情報", { by: p, kind: "turn" });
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
      if (a === "ult") return this.ult(room, pid, d);
      if (ms.step === "look") { if (ms.look.by !== pid) fail("等掌櫃挑完"); if (a === "lookTake") return this.lookTake(room, pid, d); fail("先挑一張牌"); }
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
          if (F.at !== pid || F.m !== "mi" || this.known(F, pid) || ms.char[pid] !== "pianist" || ms.used[pid].pianist === ms.turnNo) fail("不能用辨音");
          ms.used[pid].pianist = ms.turnNo; F.seen[pid] = 1;
          this.say(room, this.nm(ms, pid) + "（琴師・辨音）偷聽了這份密電", { by: pid, kind: "skill" });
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
        if (f === "lock" && tgt === ms.ban) fail("他這回合不能接收情報，不能鎖定");
      }
      if (f === "burn") {
        if (!tgt || !ms.alive[tgt]) fail("選一位玩家");
        var bi = ms.intel[tgt].filter(function (x) { return x.id === String(d.intel); })[0];
        if (!bi || bi.c !== "K") fail("只能燒掉假情報");
      }
      if (f === "grab") {
        if (pid === ms.turn) fail("自己的回合不能截獲");
        if (F.at === pid) fail("情報已經在你面前了");
        if (F.seal) fail("這是掛號信，不能截獲");
        if (ms.ban === pid) fail("你這回合不能接收情報");
      }
      if (f === "skip") {
        if (F.at === F.from || F.at === ms.lockT) fail("不能讓傳出的人或被鎖定的人跳過");
        if (F.m === "zhi") fail("直達情報不能用調虎離山");
        if (F.seal) fail("這是掛號信，不能用調虎離山");
      }
      if (f === "back") {
        if (F.at !== pid) fail("情報要在你面前才能退回");
        if (F.m === "zhi") fail("直達情報不能退回");
        if (F.seal) fail("這是掛號信，不能退回");
        if (ms.lockT === pid) fail("被鎖定時不能退回");
        if (F.from === pid) fail("不能退回自己的情報");
      }
      if (f === "peek") { if (F.at !== pid) fail("情報要在你面前才能破譯"); if (this.known(F, pid)) fail("這份情報你已經看得到內容了"); }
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
        if (ms.char[t] === "butler") { this.draw(room, t, 1); res = "draw"; }
        else if (want === "x") { if (ms.hand[t].length) { ms.dis.push(ms.hand[t].splice(Math.floor(Math.random() * ms.hand[t].length), 1)[0]); } res = "discard"; }
        else { this.draw(room, t, 1); res = "draw"; }
        ms.secret[by].push({ t: t, pe: pe, res: res, b: ms.char[t] === "butler" ? 1 : 0 });
        this.say(room, this.nm(ms, t) + " 被試探，" + (res === "draw" ? "摸了 1 張牌" : "棄了 1 張牌"), { by: t, kind: "probe" });
        if (ms.char[by] === "reporter") { this.draw(room, by, 1); this.say(room, this.nm(ms, by) + "（記者・追問）試探生效，摸 1 張牌", { by: by, kind: "skill" }); }
        ms.probeShow = { by: by, t: t, pe: pe, res: res };
      } else if (P.f === "lock") {
        ms.lockT = t;
        if (ms.char[by] === "chief") { this.draw(room, by, 1); this.say(room, this.nm(ms, by) + "（特務長・部署）鎖定生效，摸 1 張牌", { by: by, kind: "skill" }); }
      }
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
      if (ms.hand[t].length <= ms.hand[pid].length) fail("他的手牌沒有比你多");
      ms.hand[pid].push(ms.hand[t].splice(Math.floor(Math.random() * ms.hand[t].length), 1)[0]);
      ms.used[pid].priest = ms.turnNo;
      this.say(room, this.nm(ms, pid) + "（神父・告解）從 " + this.nm(ms, t) + " 手上拿走一張牌", { by: pid, to: t, kind: "skill" });
    },
    // 絕招現在能不能用：ok、why（不能用的原因）、targets（可以選的人）、intel（可以選的情報）
    ultInfo: function (ms, p) {
      var C = FS_CHARS[ms.char[p]], u = C && C.u, F = ms.flow, self = this, r = { ok: false, why: "" };
      function no(t) { r.why = t; return r; }
      if (!u || !ms.alive[p]) return no("");
      if (this.nerve(ms, p) < u.c) return no("膽量不夠，還差 " + (u.c - this.nerve(ms, p)));
      if (ms.used[p].ult === ms.turnNo) return no("這回合已經用過");
      if (u.w === "turn" && !(ms.step === "play" && ms.turn === p)) return no("膽量夠了，輪到你出牌時可以用");
      if (u.w === "mine" && !(ms.step === "pass" && F.at === p && F.from !== p)) return no("膽量夠了，別人的情報傳到你面前時可以用");
      if (u.w === "flow" && !(ms.step === "pass" && F.at !== p)) return no("膽量夠了，情報在別人面前時可以用");
      if (u.w === "pass" && ms.step !== "pass") return no("膽量夠了，情報傳遞中可以用");
      var ch = ms.char[p], H = ms.hand[p], live = this.living(ms), others = live.filter(function (q) { return q !== p; });
      if (F && F.seal && F.from !== p && (ch === "pianist" || ch === "captain" || ch === "butler" || ch === "dancer")) return no("這是掛號信，不能改變");
      if (ch === "nightingale" && H.length < 2) return no("手牌要有 2 張以上");
      if (ch === "pianist" && !H.length) return no("沒有手牌可以換");
      if (ch === "dancer" && this.forced(ms)) return no("他本來就一定要收");
      if (ch === "decoder" && (F.m === "wen" || F.open)) return no("這份情報大家已經看得到了");
      if (ch === "driver") { if (live.length < 3) return no("只剩兩個人，不能用"); r.targets = others.filter(function (q) { return q !== ms.lockT; }); }
      if (ch === "captain") r.targets = live.filter(function (q) { return q !== F.from && q !== F.at && q !== ms.ban; });
      if (ch === "shopkeeper") r.targets = others.filter(function (q) { return ms.hand[q].length; });
      if (ch === "reporter" || ch === "priest") r.targets = others.filter(function (q) { return !self.isOpen(ms, q); });
      if (ch === "tailor" || ch === "actress") { if (!this.count(ms, p, "K")) return no("你面前沒有假情報"); }
      if (ch === "chief") { if (!H.some(function (x) { return x.c === "K"; })) return no("沒有黑色手牌"); }
      if (ch === "tailor" || ch === "chief") r.targets = others.filter(function (q) { return self.count(ms, q, "K") < 2; });
      if (ch === "doctor") {
        r.intel = [];
        live.forEach(function (q) { ms.intel[q].forEach(function (x) { if (x.c === "K") r.intel.push({ p: q, id: x.id, c: x.c, f: x.f }); }); });
        if (!r.intel.length) return no("現在沒有人有假情報");
      }
      if (ch === "blackcat" || ch === "gardener") {
        r.intel = [];
        live.forEach(function (q) {
          if (ch === "blackcat" && (q === p || ms.intel[q].length <= ms.intel[p].length)) return;
          ms.intel[q].forEach(function (x) { if (x.c !== "K" && !(ch === "blackcat" && self.count(ms, p, x.c) >= 2)) r.intel.push({ p: q, id: x.id, c: x.c, f: x.f }); });
        });
        if (!r.intel.length) return no("現在沒有可以選的情報");
      }
      if (r.targets && !r.targets.length) return no("現在沒有可以選的玩家");
      r.ok = true;
      return r;
    },
    ult: function (room, pid, d) {
      var ms = room.ms, ch = ms.char[pid], u = (FS_CHARS[ch] || {}).u, I = this.ultInfo(ms, pid), F = ms.flow, self = this;
      if (!I.ok) fail(I.why || "現在不能用絕招");
      var t = d.target != null ? String(d.target) : null, card = null, it = null;
      if (I.targets && I.targets.indexOf(t) < 0) fail("選一位可以選的玩家");
      if (I.intel) { it = I.intel.filter(function (x) { return x.id === String(d.intel); })[0]; if (!it) fail("選一張情報"); }
      if (u.p.indexOf("card") >= 0 || u.p.indexOf("cardK") >= 0) {
        card = ms.hand[pid][this.cardIdx(ms, pid, d.card)];
        if (!card || (u.p.indexOf("cardK") >= 0 && card.c !== "K")) fail("選一張可以用的手牌");
      }
      var fac = String(d.fac || "");
      if (ch === "reporter" && (!FS_ID[fac] || (ms.teams && fac === "G"))) fail("選一個身分");
      this.addNerve(ms, pid, -u.c); ms.used[pid].ult = ms.turnNo;
      var who = this.nm(ms, pid) + "（" + FS_CHARS[ch].n + "・絕招「" + u.n + "」）", tell = function (text, to) { self.say(room, who + text, { by: pid, to: to || null, kind: "ult" }); ms.ultShow = { by: pid, t: to || null, ch: ch, text: text, seq: ms.last.seq }; };
      function takeIntel(q, id) { var arr = ms.intel[q], i = arr.findIndex(function (x) { return x.id === id; }); return arr.splice(i, 1)[0]; }
      function myFake() { return ms.intel[pid].filter(function (x) { return x.c === "K"; })[0].id; }
      switch (ch) {
        case "nightingale": ms.encore = true; tell("這回合要傳兩份情報"); break;
        case "postman": ms.seal = true; this.draw(room, pid, 1); tell("摸 1 張牌，這回合的情報是掛號信，不能被攔截或改變"); break;
        case "driver": ms.ban = t; this.draw(room, pid, 1); tell("摸 1 張牌，這回合不讓 " + this.nm(ms, t) + " 接收情報", t); break;
        case "student":
          this.living(ms).forEach(function (q) { if (q !== pid) self.discardRandom(ms, q, 1); });
          tell("其他玩家各棄 1 張手牌"); break;
        case "doctor": ms.dis.push(takeIntel(it.p, it.id)); tell("燒掉 " + this.nm(ms, it.p) + " 面前的一張假情報", it.p); break;
        case "gardener": ms.dis.push(takeIntel(it.p, it.id)); tell("燒掉 " + this.nm(ms, it.p) + " 面前的一張" + FS_COL[it.c] + "情報", it.p); break;
        case "blackcat": { var st = takeIntel(it.p, it.id); tell("把 " + this.nm(ms, it.p) + " 面前的一張" + FS_COL[it.c] + "情報拿到自己面前", it.p); this.gain(room, pid, st); break; }
        case "tailor": { var mv = takeIntel(pid, myFake()); tell("把一張假情報移到 " + this.nm(ms, t) + " 面前", t); this.gain(room, t, mv); break; }
        case "chief": ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); this.draw(room, pid, 1); tell("把一張假情報放到 " + this.nm(ms, t) + " 面前，再摸 1 張牌", t); this.gain(room, t, card); break;
        case "actress": ms.dis.push(takeIntel(pid, myFake())); tell("燒掉自己面前的一張假情報"); break;
        case "priest": ms.secret[pid].push({ t: t, know: ms.id[t] }); tell("偷看了 " + this.nm(ms, t) + " 的身分", t); break;
        case "reporter":
          if (ms.id[t] === fac) { ms.open = ms.open || {}; ms.open[t] = 1; tell("猜 " + this.nm(ms, t) + " 是" + FS_ID[fac] + "，猜中了！他的身分公開，棄 2 張牌", t); this.discardRandom(ms, t, 2); this.draw(room, pid, 1); bannerOf(room, "頭條！", this.nm(ms, t) + " 是" + FS_ID[fac]); }
          else { tell("猜 " + this.nm(ms, t) + " 是" + FS_ID[fac] + "，猜錯了，自己棄 1 張牌", t); this.discardRandom(ms, pid, 1); }
          break;
        case "shopkeeper":
          tell("打開 " + this.nm(ms, t) + " 的手牌，準備挑一張拿走", t);
          ms.look = { by: pid, t: t }; ms.step = "look";
          return this.timerFor(room, pid, FS.look, "p_look");
        case "decoder": F.open = true; this.draw(room, pid, 1); tell("翻開了這份情報：" + FS_COL[F.card.c] + "（" + FS_FUNC[F.card.f].n + "），摸 1 張牌"); break;
        case "dancer": F.must = F.at; tell(this.nm(ms, F.at) + " 一定要接收這份情報", F.at); break;
        case "captain": F.at = t; F.hops++; F.must = null; this.draw(room, pid, 1); tell("摸 1 張牌，把情報移到 " + this.nm(ms, t) + " 面前", t); this.timerFor(room, t, FS.pass, "p_pass"); this.arrived(room); return;
        case "butler": F.at = F.from; F.hops++; F.must = null; this.draw(room, pid, 1); tell("摸 1 張牌，把情報退還給 " + this.nm(ms, F.from) + "，他一定要收", F.from); this.timerFor(room, F.from, FS.pass, "p_pass"); this.arrived(room); return;
        case "pianist": {
          var old = F.card;
          ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); ms.hand[pid].push(old);
          F.card = card; F.open = false; F.seen = {}; F.seen[pid] = 1;
          tell("換掉了面前的情報，再往下傳" + (F.m === "wen" ? "（現在是" + FS_COL[card.c] + "・" + FS_FUNC[card.f].n + "）" : ""));
          return this.moveOn(room, true);
        }
      }
      if (this.checkEnd(room)) return;
      if (ms.step === "pass" && ms.flow) this.timerFor(room, ms.flow.at, FS.pass, "p_pass");
    },
    // 掌櫃盤點：看過手牌後挑一張
    lookTake: function (room, pid, d) {
      var ms = room.ms, L = ms.look, t = L.t, i = this.cardIdx(ms, t, d.card);
      if (i < 0) fail("沒有這張牌");
      ms.hand[pid].push(ms.hand[t].splice(i, 1)[0]);
      ms.look = null; ms.step = "play";
      this.say(room, this.nm(ms, pid) + "（掌櫃・盤點）從 " + this.nm(ms, t) + " 手上拿走一張牌", { by: pid, to: t, kind: "ult" });
      return this.resume(room);
    },
    forced: function (ms) { var F = ms.flow; return F.at === F.from || F.at === ms.lockT || F.must === F.at; },
    send: function (room, pid, d) {
      var ms = room.ms, card = this.takeCard(ms, pid, d.card), m = card.m, dir = 1, tgt = null;
      try {
        if (d.zhi && card.m !== "zhi") { if (ms.char[pid] !== "postman") fail("只有郵差能改成直達"); m = "zhi"; }
        if (m === "zhi") { tgt = String(d.target); if (!ms.alive[tgt] || tgt === pid) fail("直達要選一位其他玩家"); if (tgt === ms.ban) fail("他這回合不能接收情報"); }
        if (d.dir === -1 || d.dir === "-1") { if (ms.char[pid] !== "driver") fail("只有車夫能選方向"); dir = -1; }
      } catch (e) { ms.hand[pid].push(card); throw e; }
      ms.flow = { card: card, from: pid, m: m, dir: dir, at: m === "zhi" ? tgt : this.nextOpen(ms, pid, dir), seen: {}, hops: 0, must: null, seal: !!ms.seal };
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
        F.at = this.nextOpen(ms, F.at, F.dir);
        if (F.hops > ms.order.length * 3) F.at = F.from;
      }
      if (F.at === F.from && !skipped) this.say(room, "情報回到 " + this.nm(ms, F.from) + " 面前，他一定要接收");
      else this.say(room, "情報傳到 " + this.nm(ms, F.at));
      this.timerFor(room, F.at, FS.pass, "p_pass");
      this.arrived(room);
    },
    accept: function (room, pid) {
      var ms = room.ms, F = ms.flow, card = F.card;
      ms.flow = null; ms.step = "after";
      room.clearTimer();
      this.say(room, this.nm(ms, pid) + " 接收了情報：" + FS_COL[card.c] + "（" + FS_FUNC[card.f].n + "）", { by: pid, c: card.c, card: card, kind: "accept" });
      this.gain(room, pid, card);
      if (card.c === "K" && F.from !== pid && ms.char[F.from] === "dancer" && ms.alive[F.from]) { this.draw(room, F.from, 1); this.say(room, this.nm(ms, F.from) + "（舞女・謝禮）假情報被收下，摸 1 張牌", { by: F.from, kind: "skill" }); }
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
        var p = dying[0], doc = ms.order.filter(function (q) { return ms.alive[q] && ms.char[q] === "doctor" && self.nerve(ms, q) >= FS_CHARS.doctor.u.c && !(ms.noSave && ms.noSave[p] === ms.turnNo); })[0];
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
      ms.step = "after"; ms.rescue = null;
      if (yes) {
        this.addNerve(ms, pid, -FS_CHARS.doctor.u.c);
        var arr = ms.intel[R.p], bi = -1;
        arr.forEach(function (x, k) { if (x.c === "K") bi = k; });
        if (bi >= 0) ms.dis.push(arr.splice(bi, 1)[0]);
        this.say(room, this.nm(ms, pid) + "（醫生・絕招「急救」）燒掉 " + this.nm(ms, R.p) + " 的一張假情報，把他救了回來", { by: pid, to: R.p, kind: "ult" });
      } else { ms.noSave = ms.noSave || {}; ms.noSave[R.p] = ms.turnNo; this.kill(room, R.p); }
      if (this.checkEnd(room)) return;
      return this.afterIntel(room, R.rest);
    },
    kill: function (room, p) {
      var ms = room.ms;
      ms.alive[p] = false;
      this.say(room, this.nm(ms, p) + " 收到 3 張假情報，死亡了。身分是" + FS_ID[ms.id[p]], { by: p, kind: "death" });
      bannerOf(room, this.nm(ms, p) + " 死亡", "身分是" + FS_ID[ms.id[p]]);
      ms.dis = ms.dis.concat(ms.hand[p]);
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
          var mk = fsMk(ms.mission[p]), I = ms.intel[p], x = fsNeed(mk, ms.order.length), r = self.count(ms, p, "R"), b = self.count(ms, p, "B"), k = self.count(ms, p, "K"), ok = false;
          var mine = ms.endCheck === p;
          function dirty(f) { return ms.order.reduce(function (t, q) { return t + (f && ms.id[q] !== f ? 0 : ms.alive[q] ? self.count(ms, q, "K") : 3); }, 0) >= x; }
          if (mk === "collector") ok = I.length >= x;
          if (mk === "double") ok = r && b && r + b >= x;
          if (mk === "firewalker") ok = k >= 2 && r + b >= x;
          if (mk === "redfall") ok = mine && dirty("R");
          if (mk === "bluefall") ok = mine && dirty("B");
          if (mk === "crow") ok = mine && dirty("");
          if (mk === "hoard") ok = mine && ms.hand[p].length >= x;
          if (mk === "loner") ok = mine && (ms.turns[p] || 0) >= x && I.length < 2;
          if (ok) { win = [p]; why = self.nm(ms, p) + " 是神秘人，完成任務「" + FS_MISSIONS[mk].n + "」：" + fsMission(mk, ms.order.length).d; }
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
        rank: ms.order.map(function (p) { return { name: self.nm(ms, p) + "（" + FS_ID[ms.id[p]] + (ms.mission[p] ? "・" + fsMission(ms.mission[p], ms.order.length).n : "") + "）", score: win.indexOf(p) >= 0 ? "獲勝" : ms.alive[p] ? "" : "死亡" }; }),
      };
      room.clearTimer(); room.status = "ended";
      room.winnerId = win.filter(function (p) { return !isBot(p); })[0] || null;
    },
    endTurn: function (room) {
      var ms = room.ms, p = ms.turn;
      // 夜鶯安可：還有手牌就再傳一份
      if (ms.encore && ms.alive[p]) {
        ms.encore = false;
        if (ms.hand[p].length) {
          ms.step = "play"; ms.lockT = null; ms.flow = null;
          this.say(room, this.nm(ms, p) + "（夜鶯・安可）再傳出一份情報", { by: p, kind: "turn" });
          return this.timerFor(room, p, FS.play, "p_play");
        }
      }
      ms.endCheck = p;
      if (ms.alive[p] && this.checkEnd(room)) return;
      ms.endCheck = null;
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
      R.got.push(pid);
      this.say(room, this.nm(ms, pid) + " 挑了一張" + FS_COL[c.c]);
      this.gain(room, pid, c);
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
    // 電腦只用看得到的資訊推理：公開的身分、自己的試探紀錄、每個人面前的情報
    botGuess: function (ms, b, q) {
      var out = { R: 0, B: 0, G: 0 }, self = this;
      if (q === b || this.isOpen(ms, q)) { out[ms.id[q]] = 1; return out; }
      var left = { R: 0, B: 0, G: 0 };
      ["R", "B", "G"].forEach(function (f, k) { left[f] = (ms.split || FS_SPLIT[ms.order.length])[k]; });
      ms.order.forEach(function (o) { if (o === b || self.isOpen(ms, o)) left[ms.id[o]]--; });
      ["R", "B"].forEach(function (f) { left[f] *= 1 + 0.9 * self.count(ms, q, f); });
      (ms.secret[b] || []).forEach(function (x) {
        if (x.t !== q) return;
        if (x.know) { ["R", "B", "G"].forEach(function (f) { if (f !== x.know) left[f] = 0; }); return; }
        if (x.b) return; // 管家騙得過試探
        ["R", "B", "G"].forEach(function (f, k) { if ((x.pe.charAt(k) === "d") !== (x.res === "draw")) left[f] = 0; });
      });
      var sum = left.R + left.B + left.G;
      if (sum <= 0) return { R: 1 / 3, B: 1 / 3, G: 1 / 3 };
      ["R", "B", "G"].forEach(function (f) { out[f] = Math.max(0, left[f]) / sum; });
      return out;
    },
    // 這個人是對手的可能性（神秘人沒有隊友）
    foe: function (ms, b, q) { if (q === b) return 0; return ms.id[b] === "G" ? 1 : 1 - this.botGuess(ms, b, q)[ms.id[b]]; },
    // 快要湊齊 3 張的對手
    threat: function (ms, b) {
      var self = this, best = null;
      this.living(ms).forEach(function (q) {
        if (q === b) return;
        var g = self.botGuess(ms, b, q);
        ["R", "B"].forEach(function (c) {
          if (c === ms.id[b] || self.count(ms, q, c) < 2) return;
          if (g[c] >= 0.34 && (!best || g[c] > best.v)) best = { q: q, c: c, v: g[c] };
        });
      });
      return best;
    },
    // 想讓誰收假情報：對手、已經有假情報的、符合自己任務的優先
    prey: function (ms, b, list) {
      var self = this, mk = ms.mission[b];
      return list.map(function (q) {
        var g = self.botGuess(ms, b, q), v = self.foe(ms, b, q) * 2 + self.count(ms, q, "K") * 0.5 + Math.random() * 0.9;
        if (mk === "redfall") v += g.R * 2; if (mk === "bluefall") v += g.B * 2;
        if (ms.id[b] !== "R") v += self.count(ms, q, "R") >= 2 ? 0.8 : 0;
        if (ms.id[b] !== "B") v += self.count(ms, q, "B") >= 2 ? 0.8 : 0;
        return { q: q, v: v };
      }).sort(function (x, y) { return y.v - x.v; }).map(function (x) { return x.q; });
    },
    wantsAny: function (mk) { return mk === "collector" || mk === "double" || mk === "firewalker"; },
    // 情報到了某人面前：過一下子讓電腦看要不要出手（截獲、調虎離山、絕招）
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
      var my = ms.id[b], mk = ms.mission[b], k = this.count(ms, b, "K");
      if (c === "K") return k < 2 && (mk === "firewalker" || (mk === "collector" && k < 1));
      if (my === "R" || my === "B") return c === my;
      if (mk === "double") { var o = c === "R" ? "B" : "R"; return this.count(ms, b, c) < 3 || !this.count(ms, b, o); }
      return this.wantsAny(mk);
    },
    botsInterrupt: function (room) {
      var ms = room.ms, F = ms.flow, self = this;
      if (!F || ms.step !== "pass") return;
      var bots = shuffle(ms.order.filter(function (b) { return (isBot(b) || gone(room, b)) && ms.alive[b] && F.at !== b; }));
      for (var i = 0; i < bots.length; i++) {
        var b = bots[i], H = ms.hand[b], my = ms.id[b], known = this.known(F, b), c = known ? F.card.c : null, at = F.at, foe = this.foe(ms, b, at);
        // 別人快要湊齊另一個顏色了（自己陣營的顏色就不擋）
        var danger = known && c !== "K" && c !== my && this.count(ms, at, c) >= 2;
        var U = this.ultInfo(ms, b), ch = ms.char[b];
        if (U.ok && ch === "dancer" && known) {
          var ally = my !== "G" && c === my && foe < 0.35, hurt = c === "K" && foe > 0.55 && this.count(ms, at, "K") >= 1;
          if (ally || hurt) return this.ult(room, b, {});
        }
        if (U.ok && ch === "captain" && known) {
          var to = null;
          if (this.botWants(ms, b, c) && U.targets.indexOf(b) >= 0) to = b;
          else if (danger) to = U.targets.filter(function (q) { return self.count(ms, q, c) < 2; })[0];
          if (to) return this.ult(room, b, { target: to });
        }
        if (U.ok && ch === "decoder" && !known && this.nerve(ms, b) >= 2 && Math.random() < 0.25) return this.ult(room, b, {});
        if (F.seal) continue;
        if (b !== ms.turn && b !== ms.ban) {
          var g = H.filter(function (x) { return self.asOk(ms, b, x, "grab"); })[0];
          var grab = g && ((known && (this.botWants(ms, b, c) || danger)) || (!known && this.count(ms, b, "K") === 0 && ms.mission[b] !== "loner" && Math.random() < 0.12));
          if (grab && (this.count(ms, b, "K") < 2 || (known && c !== "K"))) return this.useFunc(room, b, "grab", { card: g.id });
        }
        if (danger && F.m !== "zhi" && F.at !== F.from && F.at !== ms.lockT && !this.forced(ms)) {
          var s = H.filter(function (x) { return self.asOk(ms, b, x, "skip"); })[0];
          if (s) return this.useFunc(room, b, "skip", { card: s.id });
        }
      }
    },
    botsDeny: function (room) {
      var ms = room.ms, P = ms.pend, self = this;
      // 電腦只會識破針對自己的試探、鎖定，或有人要救快死的對手
      ms.order.forEach(function (b) {
        if (!isBot(b) || !ms.alive[b] || ms.step !== "counter" || P.by === b) return;
        var bad = (P.f === "lock" && P.t === b) || (P.f === "probe" && P.t === b && ms.char[b] !== "butler" && Math.random() < 0.4);
        if (!bad || P.denies.length) return;
        var c = ms.hand[b].filter(function (x) { return self.asOk(ms, b, x, "deny"); })[0];
        if (c) self.playDeny(room, b, { card: c.id });
      });
    },
    // 出牌階段的絕招：有用的時候才放，回傳 true 表示已經行動
    botUltPlay: function (room, p) {
      var ms = room.ms, self = this, U = this.ultInfo(ms, p), ch = ms.char[p], H = ms.hand[p], K = this.count(ms, p, "K"), T = this.threat(ms, p), my = ms.id[p], mk = ms.mission[p];
      if (!U.ok) return false;
      function go(d) { self.ult(room, p, d || {}); if (ms.step === "play" && ms.turn === p) self.timerFor(room, p, FS.play, "p_play"); return true; }
      if (ch === "nightingale") { var nice = H.filter(function (x) { return (x.c === my && x.m !== "zhi") || (x.c === "K" && x.m === "zhi") || (my === "G" && self.wantsAny(mk) && x.m !== "zhi" && self.botWants(ms, p, x.c)); }).length; return nice >= 2 && mk !== "loner" && mk !== "hoard" && go(); }
      if (ch === "postman") return H.some(function (x) { return x.c === my || x.c === "K"; }) && Math.random() < 0.7 && go();
      if (ch === "driver") { var bt = T && U.targets.indexOf(T.q) >= 0 ? T.q : U.targets.slice().sort(function (x, y) { return self.foe(ms, p, y) - self.foe(ms, p, x); })[0]; return (T || Math.random() < 0.6) && go({ target: bt }); }
      if (ch === "student") return U.ok && this.living(ms).filter(function (q) { return q !== p && ms.hand[q].length; }).length >= 2 && go();
      if (ch === "gardener" || ch === "blackcat") {
        var L = U.intel, hit = T && L.filter(function (x) { return x.p === T.q && x.c === T.c; })[0];
        if (!hit && ch === "blackcat") {
          if (my !== "G") hit = L.filter(function (x) { return x.c === my && self.foe(ms, p, x.p) > 0.5; })[0];
          else if (this.wantsAny(mk)) hit = L.filter(function (x) { return self.botWants(ms, p, x.c); })[0];
        }
        return hit && mk !== "loner" ? go({ intel: hit.id }) : hit && ch === "gardener" ? go({ intel: hit.id }) : false;
      }
      if (ch === "doctor") {
        var sick = U.intel.filter(function (x) { var kn = self.count(ms, x.p, "K"); return (x.p === p && mk !== "firewalker" && (kn >= 2 || self.nerve(ms, p) >= 3)) || (x.p !== p && my !== "G" && kn >= 2 && self.foe(ms, p, x.p) < 0.4); })[0];
        return sick ? go({ intel: sick.id }) : false;
      }
      if (ch === "tailor") return K >= 1 && !(mk === "firewalker") && go({ target: this.prey(ms, p, U.targets)[0] });
      if (ch === "actress") return K >= 1 && !(mk === "firewalker") && go();
      if (ch === "chief") { var kc = H.filter(function (x) { return x.c === "K"; })[0], v = this.prey(ms, p, U.targets)[0]; return (my === "G" || this.foe(ms, p, v) > 0.5) && go({ card: kc.id, target: v }); }
      if (ch === "shopkeeper") return go({ target: U.targets.slice().sort(function (x, y) { return ms.hand[y].length - ms.hand[x].length; })[0] });
      if (ch === "priest") { var pt = U.targets.slice().sort(function (x, y) { var gx = self.botGuess(ms, p, x), gy = self.botGuess(ms, p, y); return Math.max(gx.R, gx.B, gx.G) - Math.max(gy.R, gy.B, gy.G); })[0], gp = this.botGuess(ms, p, pt); return Math.max(gp.R, gp.B, gp.G) < 0.95 && go({ target: pt }); }
      if (ch === "reporter") {
        var bs = null;
        U.targets.forEach(function (q) { var g = self.botGuess(ms, p, q); ["R", "B", "G"].forEach(function (f) { if (ms.teams && f === "G") return; if (!bs || g[f] > bs.v) bs = { q: q, f: f, v: g[f] }; }); });
        return bs && bs.v >= 0.6 && (my === "G" || bs.f !== my || Math.random() < 0.3) ? go({ target: bs.q, fac: bs.f }) : false;
      }
      return false;
    },
    botPlay: function (room, p) {
      var ms = room.ms, self = this, H = ms.hand[p], my = ms.id[p], mk = ms.mission[p], K = this.count(ms, p, "K"), myFake = ms.intel[p].filter(function (x) { return x.c === "K"; })[0];
      var others = this.living(ms).filter(function (q) { return q !== p; }), open = others.filter(function (q) { return q !== ms.ban; });
      var keepK = mk === "firewalker" || (mk === "collector" && K < 2) || (mk === "crow" && K < 2);
      if (this.botUltPlay(room, p)) return;
      H = ms.hand[p];
      // 有假情報在面前：燒掉
      if (K >= 1 && !keepK && ms.char[p] === "tailor" && ms.used[p].tailor !== ms.turnNo && H.length >= 4) return this.skillTailor(room, p, { cards: H.slice(0, 2).map(function (x) { return x.id; }).join(","), target: p, intel: myFake.id }), this.timerFor(room, p, FS.play, "p_play");
      if (K >= 1 && !keepK) { var bc = H.filter(function (x) { return x.f === "burn"; })[0]; if (bc && H.length > 1) return this.useFunc(room, p, "burn", { card: bc.id, target: p, intel: myFake.id }); }
      if (ms.char[p] === "priest" && ms.used[p].priest !== ms.turnNo) {
        var rich = others.filter(function (q) { return ms.hand[q].length > H.length; }).sort(function (x, y) { return self.foe(ms, p, y) - self.foe(ms, p, x); })[0];
        if (rich) return this.skillPriest(room, p, { target: rich }), this.timerFor(room, p, FS.play, "p_play");
      }
      if (ms.botProbed !== ms.turnNo && H.length > 1 && mk !== "hoard") {
        ms.botProbed = ms.turnNo;
        var pc = H.filter(function (x) { return x.f === "probe"; })[0];
        var unk = others.filter(function (q) { var g = self.botGuess(ms, p, q); return Math.max(g.R, g.B, g.G) < 0.95; });
        if (pc && unk.length && Math.random() < (ms.char[p] === "reporter" ? 0.9 : 0.5)) return this.useFunc(room, p, "probe", { card: pc.id, target: unk[Math.floor(Math.random() * unk.length)] });
      }
      H = ms.hand[p];
      if (!H.length) return this.loseNoCard(room, p);
      var ch = ms.char[p], mc = my === "G" ? null : my;
      var lockCard = function (not) { return ms.lockT ? null : H.filter(function (x) { return x !== not && self.asOk(ms, p, x, "lock"); }).sort(function (x, y) { return (y.f === "lock") - (x.f === "lock"); })[0]; };
      // 很可能是隊友、又只差一點：把自己顏色的情報鎖定給他
      if (mc && open.length) {
        var pal = open.filter(function (q) { return self.foe(ms, p, q) < 0.35 && self.count(ms, q, mc) >= 1; })[0], gz = H.filter(function (x) { return x.c === mc && (x.m === "zhi" || ch === "postman"); })[0];
        if (pal && gz) return this.send(room, p, { card: gz.id, target: pal, zhi: gz.m !== "zhi" ? 1 : 0 });
      }
      // 傳情報：有自己顏色的用密電／文本傳，繞回來就自己收
      var good = H.filter(function (x) { return x.m !== "zhi" && (x.c === mc || (!mc && self.wantsAny(mk) && self.botWants(ms, p, x.c))); })[0];
      if (good && !(mk === "loner")) return this.send(room, p, { card: good.id, dir: ch === "driver" && Math.random() < 0.5 ? -1 : 1 });
      // 假情報用密電／文本傳，繞一圈沒人收會回到自己面前，所以自己快死時改傳別的
      var blacks = H.filter(function (x) { return x.c === "K"; });
      var black = blacks.filter(function (x) { return x.m === "zhi" || ch === "postman"; })[0] || (K < 1 || keepK ? blacks[0] : null);
      var safe = H.filter(function (x) { return x.c !== "K" && x.m !== "zhi" && !(mk === "loner"); })[0];
      if (black && open.length) {
        if (black.m === "zhi" || ch === "postman") {
          var tgt = ms.lockT || this.prey(ms, p, open)[0], lk = lockCard(black);
          if (lk && this.foe(ms, p, tgt) > 0.5 && this.count(ms, tgt, "K") >= (lk.f === "lock" ? 0 : 2) && Math.random() < (ch === "chief" ? 0.9 : 0.6)) return this.useFunc(room, p, "lock", { card: lk.id, target: tgt });
          return this.send(room, p, { card: black.id, target: tgt, zhi: black.m !== "zhi" ? 1 : 0 });
        }
        if (!safe || Math.random() < 0.5) return this.send(room, p, { card: black.id });
      }
      if (safe) return this.send(room, p, { card: safe.id });
      var any = H.filter(function (x) { return x.c !== "K"; })[0] || H[0];
      return this.send(room, p, { card: any.id, target: (open.length ? open : others)[Math.floor(Math.random() * (open.length || others.length))] });
    },
    botPass: function (room, p) {
      var ms = room.ms, F = ms.flow, my = ms.id[p], self = this, H = ms.hand[p], k = this.count(ms, p, "K"), mk = ms.mission[p], ch = ms.char[p];
      var known = this.known(F, p), c = known ? F.card.c : null, want = known && this.botWants(ms, p, c), forced = this.forced(ms), foe = F.from === p ? 0 : this.foe(ms, p, F.from);
      var U = this.ultInfo(ms, p), bad = known ? !want : forced || (F.m === "zhi" && foe > 0.6);
      // 先想辦法看內容
      if (!known && F.from !== p) {
        if (ch === "pianist" && F.m === "mi" && ms.used[p].pianist !== ms.turnNo) { this.act(room, p, "listen", {}); return this.botPass(room, p); }
        var pk = H.filter(function (x) { return self.asOk(ms, p, x, "peek"); })[0];
        if (pk && !(F.peeked && F.peeked[p]) && (k >= 1 || Math.random() < 0.5)) { F.peeked = F.peeked || {}; F.peeked[p] = 1; return this.useFunc(room, p, "peek", { card: pk.id }); }
        if (U.ok && ch === "decoder" && !forced) { this.ult(room, p, {}); return; }
      }
      // 不想收：送客、變調、退回
      if (U.ok && bad && foe > 0.4) {
        if (ch === "butler" && (known ? c === "K" || (c !== my && foe > 0.6 && forced) : forced || Math.random() < 0.6)) return this.ult(room, p, {});
        if (ch === "pianist" && (forced || F.m === "zhi")) { var sw = H.filter(function (x) { return x.c === "K"; })[0] || H.filter(function (x) { return x.c !== my; })[0]; if (sw) return this.ult(room, p, { card: sw.id }); }
      }
      if (!forced && !F.seal && F.m !== "zhi" && F.hops === 0 && known && c === "K" && !want && foe > 0.4) {
        var bk = H.filter(function (x) { return self.asOk(ms, p, x, "back"); }).sort(function (x, y) { return (y.f === "back") - (x.f === "back"); })[0];
        if (bk) return this.useFunc(room, p, "back", { card: bk.id });
      }
      if (forced) {
        // 一定要收、又可能收到第三張假情報：先燒掉自己的一張假情報
        if (k >= 2 && (!known || c === "K") && !(F.burnTry && F.burnTry[p])) {
          var bc2 = H.filter(function (x) { return self.asOk(ms, p, x, "burn"); })[0], mf = ms.intel[p].filter(function (x) { return x.c === "K"; })[0];
          if (bc2 && mf) { F.burnTry = F.burnTry || {}; F.burnTry[p] = 1; return this.useFunc(room, p, "burn", { card: bc2.id, target: p, intel: mf.id }); }
        }
        return this.accept(room, p);
      }
      // 傳出的人只差一張、又用會繞回自己的方式傳：收下來擋住他
      var TH = this.threat(ms, p), block = TH && TH.q === F.from && F.m !== "zhi" && k < 2 && mk !== "loner";
      if (known) return want || (block && c === TH.c) ? this.accept(room, p) : this.moveOn(room, false);
      if (mk === "loner") return this.moveOn(room, false);
      var risk = k >= 2 ? 0 : k === 1 ? 0.08 : this.wantsAny(mk) ? 0.4 : 0.2;
      if (foe < 0.3 && k < 2) risk += 0.35;
      if (block) risk += this.nextOpen(ms, p, F.dir) === F.from ? 0.65 : 0.3;
      if (Math.random() < risk) return this.accept(room, p);
      return this.moveOn(room, false);
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_pick" && ms.step === "pick") { ms.order.forEach(function (p) { if (!ms.char[p]) ms.char[p] = ms.opts[p][0]; }); return this.startTurn(room, ms.order[0]); }
      if (kind === "p_counter" && ms.step === "counter") return this.resolvePend(room);
      if ((kind === "p_play" || kind === "p_play_bot") && ms.step === "play") {
        if (kind === "p_play_bot" || isBot(ms.turn)) return this.botPlay(room, ms.turn);
        var okT = this.living(ms).filter(function (q) { return q !== ms.turn && q !== ms.ban; });
        var H = ms.hand[ms.turn];
        if (!H.length) return this.loseNoCard(room, ms.turn);
        var others = this.living(ms).filter(function (q) { return q !== ms.turn; });
        this.say(room, this.nm(ms, ms.turn) + " 時間到，隨機傳出一張");
        return this.send(room, ms.turn, { card: H[0].id, target: okT[0] || others[0] });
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
      if ((kind === "p_look" || kind === "p_look_bot") && ms.step === "look") {
        var LH = ms.hand[ms.look.t], lw = ms.look.by, lid = ms.id[lw];
        if (!LH.length) { ms.look = null; ms.step = "play"; return this.resume(room); }
        var lp = kind === "p_look_bot" ? LH.filter(function (x) { return x.c === lid; })[0] || LH.filter(function (x) { return x.c === "K"; })[0] || LH[0] : LH[Math.floor(Math.random() * LH.length)];
        return this.lookTake(room, lw, { card: lp.id });
      }
      if ((kind === "p_rescue" || kind === "p_rescue_bot") && ms.step === "rescue") {
        var Rs = ms.rescue, yes = kind === "p_rescue_bot" ? (Rs.p === Rs.doc || (ms.id[Rs.doc] !== "G" && this.foe(ms, Rs.doc, Rs.p) < 0.55)) : false;
        return this.rescue(room, Rs.doc, yes);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, F = ms.flow;
      var pub = {};
      ms.order.forEach(function (p) {
        pub[p] = {
          name: self.nm(ms, p), bot: isBot(p), alive: ms.alive[p], char: ms.char[p] || null, hand: ms.hand[p].length, intel: ms.intel[p],
          nerve: self.nerve(ms, p), open: !!(ms.open && ms.open[p]), id: self.isOpen(ms, p) || ms.step === "over" || p === pid ? ms.id[p] : null,
        };
      });
      var v = {
        kind: "fengsheng", step: ms.step, order: ms.order, turn: ms.turn, players: pub, names: ms.names, bots: ms.botNames, lockT: ms.lockT,
        funcs: FS_FUNC, chars: FS_CHARS, idName: FS_ID, colName: FS_COL, methodName: FS_METHOD, deckN: ms.deck.length,
        last: ms.last, final: ms.final || null, progress: ms.turnNo ? "第 " + ms.turnNo + " 回合" : "挑角色", feed: (ms.feed || []).slice(-8), turnNo: ms.turnNo,
        split: ms.split || FS_SPLIT[ms.order.length], teams: !!ms.teams, ban: ms.ban || null, nerveMax: FS_NERVE.max,
      };
      if (pid in ms.alive) {
        v.me = { id: ms.id[pid], mission: ms.mission[pid] || null, hand: ms.hand[pid], char: ms.char[pid] || null, opts: ms.step === "pick" && !ms.char[pid] ? ms.opts[pid] : null, alive: ms.alive[pid], secret: ms.secret[pid], used: ms.used[pid], uses: ms.uses[pid], turnNo: ms.turnNo, nerve: this.nerve(ms, pid), turns: (ms.turns && ms.turns[pid]) || 0, ult: ms.char[pid] ? this.ultInfo(ms, pid) : null };
        if (ms.mission[pid]) v.me.missionInfo = fsMission(ms.mission[pid], ms.order.length);
      }
      if (F) v.flow = { from: F.from, m: F.m, at: F.at, dir: F.dir, must: F.must || null, forced: this.forced(ms), card: this.known(F, pid) ? F.card : null, open: !!F.open, seal: !!F.seal };
      if (ms.look) { v.look = { by: ms.look.by, t: ms.look.t }; if (ms.look.by === pid) v.look.hand = ms.hand[ms.look.t]; }
      if (ms.ultShow && ms.last.seq - ms.ultShow.seq <= 2) v.ultShow = ms.ultShow;
      if (ms.pend) v.pend = { f: ms.pend.f, by: ms.pend.by, t: ms.pend.t, denies: ms.pend.denies.length, lastBy: ms.pend.denies.length ? ms.pend.denies[ms.pend.denies.length - 1].by : ms.pend.by, card: { f: ms.pend.card.f, c: ms.pend.card.c, m: ms.pend.card.m }, as: ms.pend.f };
      if (ms.rumor) v.rumor = { cards: ms.rumor.cards, who: ms.rumor.order[ms.rumor.k] };
      if (ms.rescue) v.rescue = { p: ms.rescue.p, doc: ms.rescue.doc };
      if (ms.probeShow) v.probeShow = { by: ms.probeShow.by, t: ms.probeShow.t, res: ms.probeShow.res, pe: ms.probeShow.by === pid ? ms.probeShow.pe : null };
      return v;
    },
  };
  var FS_API = { FS: FS, FS_FUNC: FS_FUNC, FS_CHARS: FS_CHARS, FS_MISSIONS: FS_MISSIONS, FS_NERVE: FS_NERVE, fsNeed: fsNeed, fsMission: fsMission, FS_PROBE: FS_PROBE, FS_PROBE_T: FS_PROBE_T, fsDeck: fsDeck, fsSplitOf: fsSplitOf };
  if (typeof module !== "undefined") module.exports = FS_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
