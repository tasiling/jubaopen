// 娛樂聚寶盆：瘟疫危機（合作遊戲）
// 規則參考公開的遊戲規則；城市連線照原版地圖，角色、事件的說明文字是這裡自己寫的。
// 四種疾病在世界各地擴散，大家合作在疫情失控前研發出四種解藥。一個人可以操作好幾個角色。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function nm(room, id) { var p = room.player(id); return p ? p.name : "?"; }
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }

  var PD = { actions: 4, hand: 7, turn: 300, discard: 90, forecast: 90, stations: 6, cubes: 24, outbreaks: 8 };
  var PD_RATE = [2, 2, 2, 3, 3, 4, 4];
  var PD_COL = { B: "藍色", Y: "黃色", K: "黑色", R: "紅色" };
  // 城市：代號: [名稱, 顏色, x, y, 相鄰城市]（座標是畫地圖用的，對齊 src/pandemic/img/map.webp，寬 1600、高 881；規則不看座標）
  var PD_CITY = {
    sf: ["舊金山", "B", 116, 346, "tokyo manila la chicago"], chicago: ["芝加哥", "B", 276, 326, "sf la mexico atlanta montreal"],
    montreal: ["蒙特婁", "B", 350, 296, "chicago newyork washington"], newyork: ["紐約", "B", 341, 334, "montreal washington london madrid"],
    washington: ["華盛頓", "B", 324, 356, "atlanta montreal newyork miami"], atlanta: ["亞特蘭大", "B", 286, 378, "chicago washington miami"],
    london: ["倫敦", "B", 690, 264, "newyork madrid paris essen"], madrid: ["馬德里", "B", 661, 339, "newyork london paris algiers saopaulo"],
    paris: ["巴黎", "B", 705, 288, "london madrid essen milan algiers"], essen: ["埃森", "B", 737, 268, "london paris milan stpetersburg"],
    milan: ["米蘭", "B", 746, 311, "essen paris istanbul"], stpetersburg: ["聖彼得堡", "B", 853, 214, "essen istanbul moscow"],
    la: ["洛杉磯", "Y", 138, 376, "sf chicago mexico sydney"], mexico: ["墨西哥城", "Y", 218, 462, "la chicago miami bogota lima"],
    miami: ["邁阿密", "Y", 308, 424, "atlanta washington mexico bogota"], bogota: ["波哥大", "Y", 342, 534, "miami mexico lima buenosaires saopaulo"],
    lima: ["利馬", "Y", 334, 618, "mexico bogota santiago"], santiago: ["聖地牙哥", "Y", 355, 737, "lima"],
    buenosaires: ["布宜諾斯艾利斯", "Y", 416, 742, "bogota saopaulo"], saopaulo: ["聖保羅", "Y", 468, 672, "bogota buenosaires madrid lagos"],
    lagos: ["拉哥斯", "Y", 691, 522, "saopaulo khartoum kinshasa"], kinshasa: ["金夏沙", "Y", 760, 582, "lagos khartoum johannesburg"],
    johannesburg: ["約翰尼斯堡", "Y", 828, 696, "kinshasa khartoum"], khartoum: ["喀土穆", "Y", 852, 482, "cairo lagos kinshasa johannesburg"],
    algiers: ["阿爾及爾", "K", 706, 374, "madrid paris istanbul cairo"], cairo: ["開羅", "K", 853, 420, "algiers istanbul baghdad riyadh khartoum"],
    istanbul: ["伊斯坦堡", "K", 834, 336, "milan stpetersburg moscow baghdad cairo algiers"], moscow: ["莫斯科", "K", 897, 238, "stpetersburg istanbul tehran"],
    baghdad: ["巴格達", "K", 913, 388, "istanbul tehran karachi riyadh cairo"], riyadh: ["利雅德", "K", 922, 436, "cairo baghdad karachi"],
    tehran: ["德黑蘭", "K", 958, 368, "moscow baghdad karachi delhi"], karachi: ["喀拉蚩", "K", 1034, 434, "tehran baghdad riyadh mumbai delhi"],
    delhi: ["德里", "K", 1085, 411, "tehran karachi mumbai chennai kolkata"], mumbai: ["孟買", "K", 1067, 474, "karachi delhi chennai"],
    chennai: ["清奈", "K", 1095, 496, "mumbai delhi kolkata bangkok jakarta"], kolkata: ["加爾各答", "K", 1146, 448, "delhi chennai bangkok hongkong"],
    beijing: ["北京", "R", 1296, 340, "shanghai seoul"], seoul: ["首爾", "R", 1361, 360, "beijing shanghai tokyo"],
    tokyo: ["東京", "R", 1424, 360, "seoul shanghai osaka sf"], shanghai: ["上海", "R", 1322, 398, "beijing seoul tokyo taipei hongkong"],
    hongkong: ["香港", "R", 1290, 455, "shanghai taipei manila hcmc bangkok kolkata"], taipei: ["台北", "R", 1328, 451, "shanghai osaka manila hongkong"],
    osaka: ["大阪", "R", 1400, 379, "tokyo taipei"], bangkok: ["曼谷", "R", 1211, 491, "kolkata hongkong hcmc jakarta chennai"],
    manila: ["馬尼拉", "R", 1327, 486, "taipei sf sydney hcmc hongkong"], hcmc: ["胡志明市", "R", 1250, 508, "jakarta bangkok hongkong manila"],
    jakarta: ["雅加達", "R", 1250, 600, "chennai bangkok hcmc sydney"], sydney: ["雪梨", "R", 1474, 738, "jakarta manila la"],
  };
  var PD_NB = {};
  Object.keys(PD_CITY).forEach(function (k) { PD_NB[k] = PD_CITY[k][4].split(" "); });
  var PD_ROLES = {
    planner: { n: "應變規劃師", d: "花費 1 個行動，從棄牌堆取回 1 張事件卡放在角色卡上；使用後即移出遊戲。", c: "#2fd4c4" },
    dispatcher: { n: "調度員", d: "可以用自己的行動移動其他隊友（如同移動自己），也可以花費 1 個行動將任一隊友移到另一位隊友所在的城市。", c: "#ff7ad9" },
    medic: { n: "醫生", d: "治療時一次移除該城市所有同色方塊；已研發解藥的疾病，醫生所在城市的方塊會自動清除，也無法再放上。", c: "#ff9a3d" },
    ops: { n: "營運專家", d: "無須棄牌即可在所在城市建造研究站；每回合一次，可以從研究站棄置任一張城市卡飛到任何城市。", c: "#38d97a" },
    quarantine: { n: "檢疫專家", d: "所在城市和相鄰城市不會被放上方塊，也不會爆發。", c: "#1f8a5a" },
    researcher: { n: "研究員", d: "分享知識時，可以把任何一張城市卡交給同城市的隊友（無須為所在城市的卡）。", c: "#a86b3c" },
    scientist: { n: "科學家", d: "研發解藥只需 4 張同色城市卡。", c: "#f4f4f8" },
  };
  var PD_EVENTS = {
    airlift: { n: "空運", d: "將任一位隊友移到任何城市。" },
    forecast: { n: "預報", d: "查看感染牌堆最上方 6 張，依你想要的順序放回。" },
    grant: { n: "政府撥款", d: "在任何城市建造一座研究站（無須棄置城市卡）。" },
    quiet: { n: "寧靜之夜", d: "跳過下一次感染城市。" },
    resilient: { n: "堅韌人口", d: "從感染棄牌堆移除一張牌，這座城市以後不會再被抽到。" },
  };
  var PD_LEVELS = { 4: "入門", 5: "標準", 6: "英雄" };

  Room.modes.pandemic = {
    name: "瘟疫危機", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = room.players.map(function (p) { return p.id; });
      if (humans.length > 4) fail("瘟疫危機最多 4 位玩家");
      var nRoles = Math.max(2, Math.min(4, Math.max(Number(room.settings.coopRoles) || 0, humans.length)));
      ms.epi = [4, 5, 6].indexOf(Number(room.settings.pandemicLevel)) >= 0 ? Number(room.settings.pandemicLevel) : 4;
      ms.cubes = {}; Object.keys(PD_CITY).forEach(function (k) { ms.cubes[k] = { B: 0, Y: 0, K: 0, R: 0 }; });
      ms.supply = { B: PD.cubes, Y: PD.cubes, K: PD.cubes, R: PD.cubes };
      ms.cured = { B: 0, Y: 0, K: 0, R: 0 }; // 0 沒有、1 有解藥、2 根除
      ms.stations = ["atlanta"]; ms.outbreaks = 0; ms.rate = 0; ms.quiet = false;
      var roleKeys = shuffle(Object.keys(PD_ROLES)).slice(0, nRoles), owners = shuffle(humans.slice());
      ms.roles = roleKeys.map(function (rk, i) { return { i: i, r: rk, owner: owners[i % owners.length], pos: "atlanta", hand: [], stored: null }; });
      // 感染牌堆
      ms.ideck = shuffle(Object.keys(PD_CITY)); ms.idis = [];
      ms.log = [];
      var self = this;
      [3, 3, 3, 2, 2, 2, 1, 1, 1].forEach(function (n) { var c = ms.ideck.pop(); ms.idis.push(c); self.place(room, c, PD_CITY[c][1], n, {}); });
      // 玩家牌堆
      var n = 0, cards = Object.keys(PD_CITY).map(function (k) { return { id: "p" + (n++), t: "city", c: k }; });
      Object.keys(PD_EVENTS).forEach(function (k) { cards.push({ id: "p" + (n++), t: "event", c: k }); });
      cards = shuffle(cards);
      var per = { 2: 4, 3: 3, 4: 2 }[nRoles];
      ms.roles.forEach(function (R) { for (var i = 0; i < per; i++) R.hand.push(cards.pop()); });
      var piles = [];
      for (var e = 0; e < ms.epi; e++) piles.push([]);
      cards.forEach(function (c, i) { piles[i % ms.epi].push(c); });
      ms.pdeck = [];
      piles.forEach(function (pl, j) { pl.push({ id: "e" + j, t: "epi" }); ms.pdeck = shuffle(pl).concat(ms.pdeck); });
      ms.pdis = [];
      ms.turn = 0; ms.left = PD.actions; ms.step = "act"; ms.turnNo = 1; ms.opsUsed = false;
      room.qIdx = 1;
      this.say(room, "疫情爆發，難度：" + PD_LEVELS[ms.epi] + "（" + ms.epi + " 張疫情擴散卡），" + ms.roles.map(function (R) { return PD_ROLES[R.r].n + "（" + nm(room, R.owner) + "）"; }).join("、"));
      bannerOf(room, "瘟疫危機", "四種疾病正在擴散，須在疫情失控前研發出四種解藥。");
      room.setTimer(PD.turn * 1000, "p_turn");
    },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    cn: function (k) { return PD_CITY[k] ? PD_CITY[k][0] : k; },
    // 會不會被擋住：檢疫專家所在或相鄰、醫生所在城市的已治癒疾病
    blocked: function (ms, city, col) {
      for (var i = 0; i < ms.roles.length; i++) {
        var R = ms.roles[i];
        if (R.r === "quarantine" && (R.pos === city || PD_NB[R.pos].indexOf(city) >= 0)) return true;
        if (R.r === "medic" && R.pos === city && ms.cured[col]) return true;
      }
      return false;
    },
    // 放方塊（會爆發連鎖）；回傳 false 表示方塊用完了（輸）
    place: function (room, city, col, n, done) {
      var ms = room.ms;
      if (ms.cured[col] === 2) return true;
      if (this.blocked(ms, city, col)) return true;
      for (var i = 0; i < n; i++) {
        if (ms.cubes[city][col] >= 3) {
          if (done[city]) return true;
          done[city] = 1;
          ms.outbreaks++;
          this.say(room, this.cn(city) + " 爆發（" + PD_COL[col] + "，第 " + ms.outbreaks + " 次）");
          if (ms.outbreaks >= PD.outbreaks) { ms.lose = "爆發 " + PD.outbreaks + " 次，疫情失控…"; return false; }
          var nb = PD_NB[city];
          for (var j = 0; j < nb.length; j++) if (!this.place(room, nb[j], col, 1, done)) return false;
          return true;
        }
        if (ms.supply[col] <= 0) { ms.lose = PD_COL[col] + "病毒的方塊已用完，疫情失控…"; return false; }
        ms.cubes[city][col]++; ms.supply[col]--;
      }
      return true;
    },
    cur: function (ms) { return ms.roles[ms.turn]; },
    mine: function (ms, pid, ri) { var R = ms.roles[Number(ri)]; if (!R) fail("沒有這個角色"); if (R.owner !== pid) fail("這不是你操作的角色"); return R; },
    cardIdx: function (R, id) { for (var i = 0; i < R.hand.length; i++) if (R.hand[i].id === id) return i; return -1; },
    takeCard: function (ms, R, id, want) {
      var i = this.cardIdx(R, String(id));
      if (i < 0) fail("沒有這張牌");
      var c = R.hand[i];
      if (want && (c.t !== "city" || c.c !== want)) fail("須棄置「" + this.cn(want) + "」的城市卡");
      if (!want && c.t !== "city") fail("須棄置城市卡");
      R.hand.splice(i, 1); ms.pdis.push(c);
      return c;
    },
    // 醫生走到哪裡，已有解藥的方塊就清掉
    medicSweep: function (ms) {
      ms.roles.forEach(function (R) {
        if (R.r !== "medic") return;
        Object.keys(PD_COL).forEach(function (col) { if (ms.cured[col] && ms.cubes[R.pos][col]) { ms.supply[col] += ms.cubes[R.pos][col]; ms.cubes[R.pos][col] = 0; } });
      });
      this.checkErad(ms);
    },
    checkErad: function (ms) {
      Object.keys(PD_COL).forEach(function (col) { if (ms.cured[col] === 1 && ms.supply[col] === PD.cubes) ms.cured[col] = 2; });
    },
    // 移動一個角色（mover 是出手的角色：調度員可以移動別人）
    moveRole: function (room, mover, T, d) {
      var ms = room.ms, to = String(d.to), how = d.how || "drive", self = this;
      if (!PD_CITY[to]) fail("沒有這座城市");
      if (to === T.pos) fail("已在該處");
      if (how === "drive") { if (PD_NB[T.pos].indexOf(to) < 0) fail("只能移動到相鄰的城市"); }
      else if (how === "direct") this.takeCard(ms, mover, d.card, to);
      else if (how === "charter") this.takeCard(ms, mover, d.card, T.pos);
      else if (how === "shuttle") { if (ms.stations.indexOf(T.pos) < 0 || ms.stations.indexOf(to) < 0) fail("兩地都須有研究站"); }
      else if (how === "pawn") {
        if (mover.r !== "dispatcher") fail("只有調度員能以此方式移動");
        if (!ms.roles.some(function (X) { return X !== T && X.pos === to; })) fail("該處須有其他隊友");
      } else if (how === "ops") {
        if (T !== mover || mover.r !== "ops") fail("只有營運專家能以此方式飛行");
        if (ms.opsUsed) fail("本回合已使用過");
        if (ms.stations.indexOf(T.pos) < 0) fail("須從研究站出發");
        this.takeCard(ms, mover, d.card);
        ms.opsUsed = true;
      } else fail("無效的移動方式");
      T.pos = to;
      this.say(room, (T === mover ? "" : PD_ROLES[mover.r].n + " 讓 ") + PD_ROLES[T.r].n + " " + { drive: "移動到", direct: "直飛到", charter: "包機飛到", shuttle: "搭接駁機到", pawn: "被調到", ops: "飛到" }[how] + this.cn(to));
      self.medicSweep(ms);
    },
    useAction: function (room) {
      var ms = room.ms;
      if (ms.step === "over") return;
      ms.left--;
      if (ms.left <= 0) this.endActions(room);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (ms.step === "over") fail("遊戲已結束");
      if (a === "event") return this.playEvent(room, pid, d);
      if (a === "forecast") {
        if (ms.step !== "forecast") fail("目前不是預報階段");
        var F = ms.roles[ms.need];
        if (F.owner !== pid) fail("不是你在預報");
        var order = String(d.order || "").split(",").filter(Boolean);
        var top = ms.ideck.slice(-ms.fcN);
        if (order.length !== top.length || order.slice().sort().join() !== top.slice().sort().join()) fail("須排好全部 " + top.length + " 張");
        ms.ideck = ms.ideck.slice(0, ms.ideck.length - top.length).concat(order.slice().reverse());
        this.say(room, "預報：已調整感染牌堆最上方的順序");
        ms.step = ms.fcBack; ms.need = ms.fcNeed;
        delete ms.fcBack; delete ms.fcNeed; delete ms.fcN;
        room.setTimer((ms.step === "discard" ? PD.discard : PD.turn) * 1000, ms.step === "discard" ? "p_discard" : "p_turn");
        return;
      }
      if (a === "discard") {
        if (ms.step !== "discard") fail("目前無須棄牌");
        var Rd = this.mine(ms, pid, ms.need), di = this.cardIdx(Rd, String(d.card));
        if (di < 0) fail("沒有這張牌");
        ms.pdis.push(Rd.hand.splice(di, 1)[0]);
        return this.afterDiscard(room);
      }
      if (ms.step !== "act") fail("目前無法行動");
      var R = this.cur(ms);
      if (R.owner !== pid) fail("尚未輪到你的角色");
      if (a === "end") { this.say(room, PD_ROLES[R.r].n + " 結束行動"); return this.endActions(room); }
      if (a === "move") {
        var T = d.role != null && Number(d.role) !== R.i ? ms.roles[Number(d.role)] : R;
        if (!T) fail("沒有這個角色");
        if (T !== R && R.r !== "dispatcher") fail("只有調度員能移動其他角色");
        this.moveRole(room, R, T, d);
        return this.useAction(room);
      }
      if (a === "build") {
        if (ms.stations.indexOf(R.pos) >= 0) fail("此處已有研究站");
        if (R.r !== "ops") this.takeCard(ms, R, d.card, R.pos);
        if (ms.stations.length >= PD.stations) {
          var rm = String(d.remove || "");
          if (ms.stations.indexOf(rm) < 0) fail("研究站最多 6 座，請選擇一座拆除");
          ms.stations.splice(ms.stations.indexOf(rm), 1);
        }
        ms.stations.push(R.pos);
        this.say(room, PD_ROLES[R.r].n + " 在" + this.cn(R.pos) + "建造了研究站");
        return this.useAction(room);
      }
      if (a === "treat") {
        var col = String(d.color);
        if (!PD_COL[col]) fail("請選擇一種顏色");
        var have = ms.cubes[R.pos][col];
        if (!have) fail("這裡沒有這種方塊");
        var n = R.r === "medic" || ms.cured[col] ? have : 1;
        ms.cubes[R.pos][col] -= n; ms.supply[col] += n;
        this.checkErad(ms);
        this.say(room, PD_ROLES[R.r].n + " 在" + this.cn(R.pos) + "治療了 " + n + " 個" + PD_COL[col] + "方塊" + (ms.cured[col] === 2 ? "，" + PD_COL[col] + "病毒已根除" : ""));
        return this.useAction(room);
      }
      if (a === "share") {
        var O = ms.roles[Number(d.role)];
        if (!O || O === R) fail("請選擇一位隊友");
        if (O.pos !== R.pos) fail("須在同一座城市");
        var give = d.dir !== "take", from = give ? R : O, to = give ? O : R;
        var ci = this.cardIdx(from, String(d.card));
        if (ci < 0) fail("沒有這張牌");
        var c = from.hand[ci];
        if (c.t !== "city") fail("只能交城市卡");
        if (c.c !== R.pos && from.r !== "researcher") fail("只能交所在城市的卡（研究員除外）");
        from.hand.splice(ci, 1); to.hand.push(c);
        this.say(room, PD_ROLES[from.r].n + " 把「" + this.cn(c.c) + "」交給 " + PD_ROLES[to.r].n);
        ms.left--;
        if (to.hand.length > PD.hand) { ms.resume = ms.left <= 0 ? "end" : "act"; return this.askDiscard(room, to.i); }
        if (ms.left <= 0) return this.endActions(room);
        return;
      }
      if (a === "cure") {
        if (ms.stations.indexOf(R.pos) < 0) fail("須在研究站");
        var ids = String(d.cards || "").split(",").filter(Boolean), need = R.r === "scientist" ? 4 : 5;
        var cards = ids.map(function (id) { var j = self.cardIdx(R, id); if (j < 0) fail("沒有這張牌"); return R.hand[j]; });
        if (cards.length !== need) fail("須剛好 " + need + " 張同色城市卡");
        var cc = cards[0].t === "city" ? PD_CITY[cards[0].c][1] : null;
        if (!cc || !cards.every(function (x) { return x.t === "city" && PD_CITY[x.c][1] === cc; })) fail("須為同一種顏色的城市卡");
        if (ms.cured[cc]) fail("這種疾病已有解藥");
        R.hand = R.hand.filter(function (x) { return ids.indexOf(x.id) < 0; });
        cards.forEach(function (x) { ms.pdis.push(x); });
        ms.cured[cc] = 1;
        this.medicSweep(ms); this.checkErad(ms);
        this.say(room, PD_ROLES[R.r].n + " 研發出" + PD_COL[cc] + "病毒的解藥");
        bannerOf(room, PD_COL[cc] + "解藥完成。", "已有 " + Object.keys(ms.cured).filter(function (k) { return ms.cured[k]; }).length + "／4 種解藥");
        if (Object.keys(ms.cured).every(function (k) { return ms.cured[k]; })) return this.finish(room, true, "四種解藥已全部研發完成，人類得救");
        return this.useAction(room);
      }
      if (a === "plan") {
        if (R.r !== "planner") fail("只有應變規劃師可以執行此動作");
        if (R.stored) fail("角色卡上已有一張事件卡");
        var pi = -1;
        ms.pdis.forEach(function (x, j) { if (x.id === String(d.card) && x.t === "event") pi = j; });
        if (pi < 0) fail("棄牌堆沒有這張事件卡");
        R.stored = ms.pdis.splice(pi, 1)[0];
        this.say(room, "應變規劃師將「" + PD_EVENTS[R.stored.c].n + "」收回");
        return this.useAction(room);
      }
      fail("無效的操作");
    },
    // 事件卡：任何時候都可以用（不算行動）
    playEvent: function (room, pid, d) {
      var ms = room.ms, R = this.mine(ms, pid, d.by), card = null, stored = false;
      if (R.stored && R.stored.id === String(d.card)) { card = R.stored; stored = true; }
      else { var i = this.cardIdx(R, String(d.card)); if (i >= 0) card = R.hand[i]; }
      if (!card || card.t !== "event") fail("沒有這張事件卡");
      if (ms.step === "forecast") fail("請等待預報完成");
      var k = card.c;
      if (k === "airlift") {
        var T = ms.roles[Number(d.role)], to = String(d.to);
        if (!T || !PD_CITY[to] || T.pos === to) fail("請選擇要空運的隊友和城市");
        T.pos = to; this.medicSweep(ms);
        this.say(room, "空運：" + PD_ROLES[T.r].n + " 至" + this.cn(to));
      } else if (k === "grant") {
        var city = String(d.to);
        if (!PD_CITY[city]) fail("請選擇一座城市");
        if (ms.stations.indexOf(city) >= 0) fail("該處已有研究站");
        if (ms.stations.length >= PD.stations) { var rm = String(d.remove || ""); if (ms.stations.indexOf(rm) < 0) fail("研究站最多 6 座，請選擇一座拆除"); ms.stations.splice(ms.stations.indexOf(rm), 1); }
        ms.stations.push(city);
        this.say(room, "政府撥款：在" + this.cn(city) + "建造了研究站");
      } else if (k === "quiet") {
        ms.quiet = true;
        this.say(room, "寧靜之夜：下一次不感染城市");
      } else if (k === "resilient") {
        var c2 = String(d.to), j = ms.idis.indexOf(c2);
        if (j < 0) fail("感染棄牌堆沒有這座城市");
        ms.idis.splice(j, 1);
        this.say(room, "堅韌人口：" + this.cn(c2) + "移出感染牌堆");
      } else if (k === "forecast") {
        ms.fcBack = ms.step; ms.fcNeed = ms.need; ms.fcN = Math.min(6, ms.ideck.length);
        ms.step = "forecast"; ms.need = R.i;
        room.setTimer(PD.forecast * 1000, "p_forecast");
        this.say(room, "預報：" + PD_ROLES[R.r].n + " 正在查看感染牌堆最上方 " + ms.fcN + " 張");
      }
      if (stored) R.stored = null;
      else { R.hand.splice(this.cardIdx(R, card.id), 1); ms.pdis.push(card); }
      if (ms.step === "discard" && k !== "forecast") return this.afterDiscard(room);
    },
    endActions: function (room) {
      var ms = room.ms, R = this.cur(ms);
      if (ms.pdeck.length < 2) return this.finish(room, false, "玩家牌堆已抽完，時間不足…");
      for (var i = 0; i < 2; i++) {
        var c = ms.pdeck.pop();
        if (c.t === "epi") { if (!this.epidemic(room)) return this.finish(room, false, ms.lose); }
        else R.hand.push(c);
      }
      ms.resume = "infect";
      if (R.hand.length > PD.hand) return this.askDiscard(room, R.i);
      return this.infect(room);
    },
    epidemic: function (room) {
      var ms = room.ms;
      ms.rate = Math.min(PD_RATE.length - 1, ms.rate + 1);
      var c = ms.ideck.shift();
      this.say(room, "疫情擴散：" + this.cn(c) + "放上 3 個方塊，感染率變為 " + PD_RATE[ms.rate]);
      bannerOf(room, "疫情擴散：", this.cn(c) + "被嚴重感染，感染牌重新洗回牌堆頂");
      var ok = this.place(room, c, PD_CITY[c][1], 3, {});
      ms.idis.push(c);
      ms.ideck = ms.ideck.concat(shuffle(ms.idis)); ms.idis = [];
      return ok;
    },
    askDiscard: function (room, ri) { var ms = room.ms; ms.step = "discard"; ms.need = ri; room.setTimer(PD.discard * 1000, "p_discard"); },
    afterDiscard: function (room) {
      var ms = room.ms, R = ms.roles[ms.need];
      if (ms.step !== "discard" || R.hand.length > PD.hand) return;
      ms.need = null;
      if (ms.resume === "infect") return this.infect(room);
      if (ms.resume === "end") return this.endActions(room);
      ms.step = "act";
      room.setTimer(PD.turn * 1000, "p_turn");
    },
    infect: function (room) {
      var ms = room.ms;
      if (ms.quiet) { ms.quiet = false; this.say(room, "寧靜之夜，本次沒有感染"); return this.nextTurn(room); }
      var n = PD_RATE[ms.rate], hit = [];
      for (var i = 0; i < n; i++) {
        var c = ms.ideck.pop();
        if (!c) break;
        ms.idis.push(c); hit.push(c);
        if (!this.place(room, c, PD_CITY[c][1], 1, {})) return this.finish(room, false, ms.lose);
      }
      ms.lastInfect = hit;
      this.say(room, "感染：" + hit.map(this.cn).join("、"));
      return this.nextTurn(room);
    },
    nextTurn: function (room) {
      var ms = room.ms;
      ms.turn = (ms.turn + 1) % ms.roles.length;
      if (ms.turn === 0) { ms.turnNo++; room.qIdx = ms.turnNo; }
      var here = room.players.filter(function (p) { return !p.left; }).map(function (p) { return p.id; });
      if (here.length) ms.roles.forEach(function (X, k) { if (here.indexOf(X.owner) < 0) X.owner = here[k % here.length]; });
      ms.left = PD.actions; ms.step = "act"; ms.opsUsed = false; ms.need = null;
      room.setTimer(PD.turn * 1000, "p_turn");
    },
    finish: function (room, win, text) {
      var ms = room.ms;
      ms.step = "over"; ms.win = win;
      this.say(room, text);
      room.players.forEach(function (p) { room.scores[p.id] = win ? 1 : 0; });
      ms.final = { winners: [win ? "全體隊員" : "疫情"], unit: "", rank: [], big: win ? "拯救世界" : "疫情失控", small: text };
      room.clearTimer(); room.status = "ended";
      room.winnerId = win ? (room.players[0] && room.players[0].id) : null;
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "act") { this.say(room, "時間到，" + PD_ROLES[this.cur(ms).r].n + " 結束行動"); return this.endActions(room); }
      if (kind === "p_discard" && ms.step === "discard") {
        var R = ms.roles[ms.need];
        while (R.hand.length > PD.hand) ms.pdis.push(R.hand.shift());
        this.say(room, "時間到，自動棄牌");
        return this.afterDiscard(room);
      }
      if (kind === "p_forecast" && ms.step === "forecast") {
        ms.step = ms.fcBack; ms.need = ms.fcNeed;
        delete ms.fcBack; delete ms.fcNeed; delete ms.fcN;
        room.setTimer(PD.turn * 1000, ms.step === "discard" ? "p_discard" : "p_turn");
      }
    },
    view: function (room, pid) {
      var ms = room.ms, R = ms.roles[ms.turn];
      var cubes = {};
      Object.keys(ms.cubes).forEach(function (k) { var c = ms.cubes[k]; if (c.B || c.Y || c.K || c.R) cubes[k] = c; });
      var v = {
        kind: "pandemic", step: ms.step, epi: ms.epi, levelName: PD_LEVELS[ms.epi], cubes: cubes, supply: ms.supply, cured: ms.cured, stations: ms.stations,
        outbreaks: ms.outbreaks, maxOut: PD.outbreaks, rate: PD_RATE[ms.rate], rateIdx: ms.rate, rates: PD_RATE, quiet: ms.quiet,
        roles: ms.roles.map(function (X) { return { i: X.i, r: X.r, owner: X.owner, ownerName: nm(room, X.owner), pos: X.pos, hand: X.hand, stored: X.stored }; }),
        roleInfo: PD_ROLES, events: PD_EVENTS, city: PD_CITY, col: PD_COL, turn: ms.turn, left: ms.left, need: ms.need, opsUsed: ms.opsUsed,
        pdeckN: ms.pdeck.length, epiLeft: ms.pdeck.filter(function (c) { return c.t === "epi"; }).length, idis: ms.idis, ideckN: ms.ideck.length,
        pdisEvents: ms.pdis.filter(function (c) { return c.t === "event"; }), lastInfect: ms.lastInfect || [],
        last: ms.last, final: ms.final || null, win: ms.win, progress: "第 " + ms.turnNo + " 輪・爆發 " + ms.outbreaks + "/" + PD.outbreaks,
      };
      if (ms.step === "forecast" && ms.roles[ms.need].owner === pid) v.forecast = ms.ideck.slice(-ms.fcN).reverse();
      return v;
    },
  };
  var PD_API = { PD: PD, PD_CITY: PD_CITY, PD_NB: PD_NB, PD_ROLES: PD_ROLES, PD_EVENTS: PD_EVENTS, PD_RATE: PD_RATE };
  if (typeof module !== "undefined") module.exports = PD_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
