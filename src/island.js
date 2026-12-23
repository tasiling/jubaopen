// 娛樂聚寶盆：禁制之島（合作遊戲）
// 規則參考公開的遊戲規則；地名、卡名與說明文字是這裡自己寫的版本。
// 大家扮演探險隊，在島沉下去之前拿到四件寶物，全員回到降落場搭直升機離開。
// 一個人可以操作好幾個角色（房主設定角色數），角色輪流行動。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;

  function nm(room, id) { var p = room.player(id); return p ? p.name : "?"; }
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }

  var FI = { actions: 3, hand: 5, turn: 240, discard: 90, swim: 90 };
  // 寶物
  var FI_TR = { earth: "大地之石", wind: "風之雕像", fire: "火之水晶", ocean: "海洋聖杯" };
  // 角色
  var FI_ROLES = {
    pilot: { n: "飛行員", d: "每回合一次，可以花費 1 個行動飛到島上任意一塊地。", start: "landing", c: "#3ef2ff" },
    engineer: { n: "工程師", d: "花費 1 個行動可以補強 2 塊淹水的地。", start: "bronze", c: "#ff5a5a" },
    explorer: { n: "探險家", d: "可以斜向移動和補強。", start: "copper", c: "#38d97a" },
    diver: { n: "潛水員", d: "花費 1 個行動可以穿過相連的淹水或沉沒的地，游到另一塊地。", start: "iron", c: "#6b6f8a" },
    navigator: { n: "領航員", d: "花費 1 個行動可以帶另一位隊友移動最多 2 格。", start: "gold", c: "#ffd23f" },
    messenger: { n: "信差", d: "可以把寶物卡交給島上任何位置的隊友。", start: "silver", c: "#e6e8f5" },
  };
  // 24 塊地：k = 代號、n = 名稱、t = 寶物
  var FI_TILES = [
    { k: "landing", n: "愚人降落場" },
    { k: "moon", n: "月之神殿", t: "earth" }, { k: "sun", n: "日之神殿", t: "earth" },
    { k: "whisper", n: "細語花園", t: "wind" }, { k: "howl", n: "呼嘯花園", t: "wind" },
    { k: "ember", n: "餘燼洞窟", t: "fire" }, { k: "shadow", n: "陰影洞窟", t: "fire" },
    { k: "coral", n: "珊瑚宮殿", t: "ocean" }, { k: "tidal", n: "潮汐宮殿", t: "ocean" },
    { k: "bronze", n: "青銅之門" }, { k: "copper", n: "紅銅之門" }, { k: "gold", n: "黃金之門" }, { k: "iron", n: "鋼鐵之門" }, { k: "silver", n: "白銀之門" },
    { k: "bridge", n: "碎浪橋" }, { k: "cliff", n: "棄絕懸崖" }, { k: "forest", n: "赤紅森林" }, { k: "dunes", n: "迷幻沙丘" }, { k: "lagoon", n: "迷失潟湖" },
    { k: "marsh", n: "迷霧沼澤" }, { k: "observ", n: "天文台" }, { k: "phantom", n: "幻影岩" }, { k: "hollow", n: "暮色谷" }, { k: "tower", n: "瞭望塔" },
  ];
  // 島的形狀：6 列，每列的格子 x 位置
  var FI_CELLS = (function () {
    var rows = [[2, 3], [1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [1, 2, 3, 4], [2, 3]], out = [];
    rows.forEach(function (xs, y) { xs.forEach(function (x) { out.push({ x: x, y: y }); }); });
    return out;
  })();
  // 水位：1～10，每一格要翻幾張淹水卡；10 是骷髏（輸）
  var FI_WATER = [0, 2, 2, 3, 3, 3, 4, 4, 5, 5, 99];
  var FI_LEVELS = { 1: "新手", 2: "普通", 3: "菁英", 4: "傳奇" };

  function fiDeck() {
    var d = [], n = 0;
    Object.keys(FI_TR).forEach(function (t) { for (var i = 0; i < 5; i++) d.push({ id: "c" + (n++), k: t }); });
    for (var a = 0; a < 3; a++) d.push({ id: "c" + (n++), k: "heli" });
    for (var b = 0; b < 2; b++) d.push({ id: "c" + (n++), k: "sand" });
    for (var c = 0; c < 3; c++) d.push({ id: "c" + (n++), k: "rise" });
    return shuffle(d);
  }
  var FI_CARD = { earth: "大地之石", wind: "風之雕像", fire: "火之水晶", ocean: "海洋聖杯", heli: "直升機", sand: "沙包", rise: "水位上升" };

  Room.modes.island = {
    name: "禁制之島", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = room.players.map(function (p) { return p.id; });
      if (humans.length > 4) fail("禁制之島最多 4 位玩家");
      var want = Number(room.settings.coopRoles) || 0;
      var nRoles = Math.max(2, Math.min(4, Math.max(want, humans.length)));
      ms.level = [1, 2, 3, 4].indexOf(Number(room.settings.islandLevel)) >= 0 ? Number(room.settings.islandLevel) : 2;
      // 地圖
      var tiles = shuffle(FI_TILES.slice());
      ms.tiles = tiles.map(function (t, i) { return { k: t.k, n: t.n, t: t.t || null, x: FI_CELLS[i].x, y: FI_CELLS[i].y, st: "dry" }; });
      // 角色
      var roleKeys = shuffle(Object.keys(FI_ROLES)).slice(0, nRoles), owners = shuffle(humans.slice());
      ms.roles = roleKeys.map(function (rk, i) {
        return { i: i, r: rk, owner: owners[i % owners.length], pos: this.tileIdx(ms, FI_ROLES[rk].start), hand: [], flew: false };
      }, this);
      // 牌
      ms.deck = fiDeck(); ms.discard = [];
      ms.flood = shuffle(ms.tiles.map(function (t, i) { return i; })); ms.floodDis = [];
      ms.water = ms.level; ms.captured = {}; ms.log = [];
      // 開局淹 6 塊
      for (var f = 0; f < 6; f++) { var ti = ms.flood.pop(); ms.tiles[ti].st = "flood"; ms.floodDis.push(ti); }
      // 每個角色先拿 2 張（不能是水位上升）
      ms.roles.forEach(function (R) {
        while (R.hand.length < 2) {
          var c = ms.deck.pop();
          if (c.k === "rise") { ms.deck.splice(Math.floor(Math.random() * ms.deck.length), 0, c); continue; }
          R.hand.push(c);
        }
      });
      ms.turn = 0; ms.left = FI.actions; ms.step = "act"; ms.turnNo = 1; ms.queue = [];
      room.qIdx = 1;
      this.say(room, "探險開始，難度：" + FI_LEVELS[ms.level] + "，" + ms.roles.map(function (R) { return FI_ROLES[R.r].n + "（" + nm(room, R.owner) + "）"; }).join("、"));
      bannerOf(room, "禁制之島", "島嶼正在下沉。取得四件寶物後，全員回到降落場搭直升機離開。");
      room.setTimer(FI.turn * 1000, "p_turn");
    },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    tileIdx: function (ms, k) { for (var i = 0; i < ms.tiles.length; i++) if (ms.tiles[i].k === k) return i; return -1; },
    at: function (ms, x, y) { for (var i = 0; i < ms.tiles.length; i++) if (ms.tiles[i].x === x && ms.tiles[i].y === y && ms.tiles[i].st !== "sunk") return i; return -1; },
    // 相鄰的地（diag：可以斜走）；sunk：包含已沉沒的
    near: function (ms, i, diag, sunk) {
      var t = ms.tiles[i], out = [], d = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      if (diag) d = d.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
      d.forEach(function (v) {
        for (var j = 0; j < ms.tiles.length; j++) { var u = ms.tiles[j]; if (u.x === t.x + v[0] && u.y === t.y + v[1] && (sunk || u.st !== "sunk")) out.push(j); }
      });
      return out;
    },
    // 這個角色花 1 個行動可以走到哪裡
    moves: function (ms, R) {
      var self = this, set = {};
      this.near(ms, R.pos, R.r === "explorer").forEach(function (j) { set[j] = 1; });
      if (R.r === "diver") {
        // 穿過淹水或沉沒的地（不限格數），停在任何沒沉的地
        var seen = {}, q = [R.pos];
        seen[R.pos] = 1;
        while (q.length) {
          var c = q.shift();
          self.near(ms, c, false, true).forEach(function (j) {
            if (seen[j]) return;
            seen[j] = 1;
            if (ms.tiles[j].st !== "sunk") set[j] = 1;
            if (ms.tiles[j].st !== "dry") q.push(j);
          });
        }
      }
      if (R.r === "pilot" && !R.flew) ms.tiles.forEach(function (t, j) { if (t.st !== "sunk") set[j] = 1; });
      delete set[R.pos];
      return Object.keys(set).map(Number);
    },
    // 可以補強的地
    shores: function (ms, R) {
      var list = this.near(ms, R.pos, R.r === "explorer").concat([R.pos]);
      return list.filter(function (j) { return ms.tiles[j].st === "flood"; });
    },
    cur: function (ms) { return ms.roles[ms.turn]; },
    mine: function (ms, pid, ri) {
      var R = ms.roles[Number(ri)];
      if (!R) fail("沒有這個角色");
      if (R.owner !== pid) fail("這不是你操作的角色");
      return R;
    },
    card: function (R, id) { for (var i = 0; i < R.hand.length; i++) if (R.hand[i].id === id) return i; return -1; },
    useAction: function (room) {
      var ms = room.ms;
      ms.left--;
      if (ms.left <= 0) this.endActions(room);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (ms.step === "over") fail("遊戲已結束");
      // 特殊卡：任何時候都能用（輪到誰都可以）
      if (a === "heli" || a === "sand") return this.special(room, pid, a, d);
      if (a === "discard") {
        if (ms.step !== "discard") fail("目前無須棄牌");
        var Rd = this.mine(ms, pid, ms.need);
        var di = this.card(Rd, String(d.card));
        if (di < 0) fail("沒有這張牌");
        var dc = Rd.hand.splice(di, 1)[0];
        ms.discard.push(dc);
        this.say(room, FI_ROLES[Rd.r].n + " 棄置 1 張「" + FI_CARD[dc.k] + "」");
        return this.afterDiscard(room);
      }
      if (a === "swim") {
        if (ms.step !== "swim") fail("目前無須游泳");
        var Rs = this.mine(ms, pid, ms.need), to = Number(d.tile);
        if (this.swimOpts(ms, Rs).indexOf(to) < 0) fail("無法游到該處");
        Rs.pos = to;
        this.say(room, FI_ROLES[Rs.r].n + " 游到「" + ms.tiles[to].n + "」");
        ms.queue.shift();
        return this.nextSwim(room);
      }
      if (ms.step !== "act") fail("目前無法行動");
      var R = this.cur(ms);
      if (R.owner !== pid) fail("尚未輪到你的角色");
      if (a === "end") { this.say(room, FI_ROLES[R.r].n + " 結束行動"); return this.endActions(room); }
      if (a === "move") {
        var to2 = Number(d.tile);
        if (!ms.tiles[to2] || ms.tiles[to2].st === "sunk") fail("無法前往該處");
        var adj = this.near(ms, R.pos, R.r === "explorer");
        var normal = adj.indexOf(to2) >= 0;
        if (this.moves(ms, R).indexOf(to2) < 0) fail("無法移動到該處");
        var fly = R.r === "pilot" && !normal;
        if (fly) R.flew = true;
        R.pos = to2;
        this.say(room, FI_ROLES[R.r].n + (fly ? " 飛到" : " 走到") + "「" + ms.tiles[to2].n + "」");
        return this.useAction(room);
      }
      if (a === "shore") {
        var list = String(d.tiles || d.tile).split(",").map(Number).filter(function (x) { return !isNaN(x); });
        if (!list.length) fail("請選擇要補強的地");
        if (list.length > (R.r === "engineer" ? 2 : 1)) fail("一次只能補強一塊");
        var ok = this.shores(ms, R);
        list.forEach(function (j) { if (ok.indexOf(j) < 0) fail("無法補強該塊地"); });
        if (list.length === 2 && list[0] === list[1]) fail("請選擇兩塊不同的地");
        list.forEach(function (j) { ms.tiles[j].st = "dry"; });
        this.say(room, FI_ROLES[R.r].n + " 補強了「" + list.map(function (j) { return ms.tiles[j].n; }).join("」和「") + "」");
        return this.useAction(room);
      }
      if (a === "nav") {
        if (R.r !== "navigator") fail("只有領航員可以帶隊友移動");
        var O = ms.roles[Number(d.role)], to3 = Number(d.tile);
        if (!O || O === R) fail("請選擇一位隊友");
        if (!ms.tiles[to3] || ms.tiles[to3].st === "sunk") fail("無法前往該處");
        var one = this.near(ms, O.pos, false), two = {};
        one.forEach(function (j) { two[j] = 1; self.near(ms, j, false).forEach(function (k) { two[k] = 1; }); });
        if (!two[to3] || to3 === O.pos) fail("最多只能移動 2 格");
        O.pos = to3;
        this.say(room, "領航員帶 " + FI_ROLES[O.r].n + " 到「" + ms.tiles[to3].n + "」");
        return this.useAction(room);
      }
      if (a === "give") {
        var T = ms.roles[Number(d.role)], gi = this.card(R, String(d.card));
        if (!T || T === R) fail("請選擇一位隊友");
        if (gi < 0) fail("沒有這張牌");
        if (!FI_TR[R.hand[gi].k]) fail("只能交寶物卡");
        if (R.r !== "messenger" && T.pos !== R.pos) fail("須在同一塊地上才能交牌（信差除外）");
        var gc = R.hand.splice(gi, 1)[0];
        T.hand.push(gc);
        this.say(room, FI_ROLES[R.r].n + " 把「" + FI_CARD[gc.k] + "」交給 " + FI_ROLES[T.r].n);
        ms.left--;
        if (T.hand.length > FI.hand) { ms.resume = ms.left <= 0 ? "end" : "act"; return this.askDiscard(room, T.i); }
        if (ms.left <= 0) return this.endActions(room);
        return;
      }
      if (a === "capture") {
        var tile = ms.tiles[R.pos], tr = tile.t;
        if (!tr) fail("須站在寶物的神殿上才能取得寶物");
        if (ms.captured[tr]) fail("這件寶物已取得");
        var cards = R.hand.filter(function (c) { return c.k === tr; });
        if (cards.length < 4) fail("須持有 4 張「" + FI_TR[tr] + "」卡");
        var n = 0;
        R.hand = R.hand.filter(function (c) { if (c.k === tr && n < 4) { n++; ms.discard.push(c); return false; } return true; });
        ms.captured[tr] = true;
        this.say(room, FI_ROLES[R.r].n + " 取得了「" + FI_TR[tr] + "」！");
        bannerOf(room, "取得「" + FI_TR[tr] + "」！", "已取得 " + Object.keys(ms.captured).length + "／4 件寶物");
        return this.useAction(room);
      }
      fail("無效的操作");
    },
    // 直升機：把同一塊地上的角色帶到任何地方；四件寶物都拿到、全員在降落場時，用直升機就贏了
    special: function (room, pid, a, d) {
      var ms = room.ms, R = this.mine(ms, pid, d.role), ci = this.card(R, String(d.card));
      if (ci < 0) fail("沒有這張牌");
      if (R.hand[ci].k !== a) fail("這張不是" + FI_CARD[a]);
      if (a === "sand") {
        var j = Number(d.tile);
        if (!ms.tiles[j] || ms.tiles[j].st !== "flood") fail("沙包只能用在淹水的地");
        ms.tiles[j].st = "dry";
        ms.discard.push(R.hand.splice(ci, 1)[0]);
        this.say(room, FI_ROLES[R.r].n + " 用沙包補強了「" + ms.tiles[j].n + "」");
        return ms.step === "discard" ? this.afterDiscard(room) : null;
      }
      var land = this.tileIdx(ms, "landing");
      if (d.win) {
        if (Object.keys(ms.captured).length < 4) fail("尚未取得全部寶物");
        if (!ms.roles.every(function (X) { return X.pos === land; })) fail("所有角色都須在愚人降落場");
        ms.discard.push(R.hand.splice(ci, 1)[0]);
        return this.finish(room, true, "全員搭直升機離開了禁制之島");
      }
      var who = String(d.who || "").split(",").map(Number).filter(function (x) { return ms.roles[x]; }), to = Number(d.tile);
      if (!who.length) fail("請選擇要載送的角色");
      var from = ms.roles[who[0]].pos;
      if (!who.every(function (x) { return ms.roles[x].pos === from; })) fail("直升機一次只能載送同一塊地上的角色");
      if (!ms.tiles[to] || ms.tiles[to].st === "sunk" || to === from) fail("請選擇要降落的地");
      who.forEach(function (x) { ms.roles[x].pos = to; });
      ms.discard.push(R.hand.splice(ci, 1)[0]);
      this.say(room, "直升機把 " + who.map(function (x) { return FI_ROLES[ms.roles[x].r].n; }).join("、") + " 載到「" + ms.tiles[to].n + "」");
      if (ms.step === "swim") { ms.queue = ms.queue.filter(function (x) { return who.indexOf(x) < 0; }); return this.nextSwim(room); }
      return ms.step === "discard" ? this.afterDiscard(room) : null;
    },
    // 行動結束：抽 2 張寶物卡、再翻淹水卡
    endActions: function (room) {
      var ms = room.ms, R = this.cur(ms);
      // 這次抽到的卡（畫面一張一張翻開用）：抽到就公開，還在牌堆裡的不會出現在這裡
      var D = ms.draw = { seq: ms.evN = (ms.evN || 0) + 1, role: R.i, cards: [], from: ms.water, to: ms.water };
      for (var i = 0; i < 2; i++) {
        if (!ms.deck.length) { ms.deck = shuffle(ms.discard); ms.discard = []; }
        var c = ms.deck.pop();
        if (!c) break;
        D.cards.push({ id: c.id, k: c.k });
        if (c.k === "rise") {
          ms.discard.push(c);
          D.to = ++ms.water;
          ms.flood = ms.flood.concat(shuffle(ms.floodDis)); ms.floodDis = [];
          this.say(room, "水位上升，目前第 " + ms.water + " 格");
          bannerOf(room, "水位上升。", "淹水卡重新洗回，本次須翻開 " + (FI_WATER[ms.water] >= 99 ? "—" : FI_WATER[ms.water]) + " 張");
          if (ms.water >= 10) return this.finish(room, false, "水位漲到頂點，島嶼沉沒…");
        } else R.hand.push(c);
      }
      ms.resume = "flood";
      if (R.hand.length > FI.hand) return this.askDiscard(room, R.i);
      return this.doFlood(room);
    },
    askDiscard: function (room, ri) {
      var ms = room.ms;
      ms.step = "discard"; ms.need = ri;
      room.setTimer(FI.discard * 1000, "p_discard");
    },
    afterDiscard: function (room) {
      var ms = room.ms, R = ms.roles[ms.need];
      if (ms.step !== "discard") return;
      if (R.hand.length > FI.hand) return;
      if (ms.resume === "flood") return this.doFlood(room);
      if (ms.resume === "end") return this.endActions(room);
      ms.step = "act"; ms.need = null;
      room.setTimer(FI.turn * 1000, "p_turn");
    },
    doFlood: function (room) {
      var ms = room.ms, n = FI_WATER[ms.water], sunk = [];
      ms.step = "flood";
      ms.flooded = [];
      var W = ms.wave = { seq: ms.evN = (ms.evN || 0) + 1, list: [] }; // 這次翻開的淹水卡，照順序：第幾塊地、翻完變成什麼
      for (var i = 0; i < n; i++) {
        if (!ms.flood.length) { ms.flood = shuffle(ms.floodDis); ms.floodDis = []; }
        var ti = ms.flood.pop();
        if (ti == null) break;
        var t = ms.tiles[ti];
        if (t.st === "dry") { t.st = "flood"; ms.floodDis.push(ti); ms.flooded.push(ti); W.list.push([ti, "flood"]); }
        else if (t.st === "flood") { t.st = "sunk"; sunk.push(ti); ms.flooded.push(ti); W.list.push([ti, "sunk"]); }
      }
      this.say(room, "淹水：" + ms.flooded.map(function (j) { return "「" + ms.tiles[j].n + "」" + (ms.tiles[j].st === "sunk" ? "沉沒了" : "淹水"); }).join("、"));
      // 檢查輸的條件
      var lost = this.checkLose(ms);
      if (lost) return this.finish(room, false, lost);
      // 站在沉沒地上的人要游走
      ms.queue = [];
      ms.roles.forEach(function (X) { if (ms.tiles[X.pos].st === "sunk") ms.queue.push(X.i); });
      return this.nextSwim(room);
    },
    swimOpts: function (ms, R) {
      if (R.r === "pilot") return ms.tiles.map(function (t, j) { return t.st !== "sunk" ? j : -1; }).filter(function (j) { return j >= 0; });
      if (R.r === "diver") {
        // 游到最近的地
        var seen = {}, q = [[R.pos, 0]], best = 99, out = [];
        seen[R.pos] = 1;
        while (q.length) {
          var c = q.shift();
          this.near(ms, c[0], false, true).forEach(function (j) {
            if (seen[j]) return; seen[j] = 1;
            if (ms.tiles[j].st !== "sunk") { if (c[1] + 1 < best) { best = c[1] + 1; out = []; } if (c[1] + 1 === best) out.push(j); }
            else q.push([j, c[1] + 1]);
          }, this);
        }
        return out;
      }
      return this.near(ms, R.pos, R.r === "explorer");
    },
    nextSwim: function (room) {
      var ms = room.ms;
      while (ms.queue.length) {
        var R = ms.roles[ms.queue[0]];
        if (ms.tiles[R.pos].st !== "sunk") { ms.queue.shift(); continue; }
        var opts = this.swimOpts(ms, R);
        if (!opts.length) return this.finish(room, false, FI_ROLES[R.r].n + " 沒有可游往的地方，被海水吞沒…");
        if (opts.length === 1) { R.pos = opts[0]; this.say(room, FI_ROLES[R.r].n + " 游到「" + ms.tiles[opts[0]].n + "」"); ms.queue.shift(); continue; }
        ms.step = "swim"; ms.need = R.i;
        room.setTimer(FI.swim * 1000, "p_swim");
        return;
      }
      ms.need = null;
      this.nextTurn(room);
    },
    checkLose: function (ms) {
      var land = this.tileIdx(ms, "landing");
      if (ms.tiles[land].st === "sunk") return "愚人降落場沉沒，無法離開…";
      for (var t in FI_TR) {
        if (ms.captured[t]) continue;
        var both = ms.tiles.filter(function (x) { return x.t === t; });
        if (both.every(function (x) { return x.st === "sunk"; })) return "「" + FI_TR[t] + "」的兩座神殿都已沉沒，無法再取得…";
      }
      return null;
    },
    nextTurn: function (room) {
      var ms = room.ms;
      ms.turn = (ms.turn + 1) % ms.roles.length;
      if (ms.turn === 0) { ms.turnNo++; room.qIdx = ms.turnNo; }
      // 有人離開房間：他的角色交給還在的人
      var here = room.players.filter(function (p) { return !p.left; }).map(function (p) { return p.id; });
      if (here.length) ms.roles.forEach(function (X, k) { if (here.indexOf(X.owner) < 0) X.owner = here[k % here.length]; });
      ms.left = FI.actions; ms.step = "act";
      ms.roles[ms.turn].flew = false;
      room.setTimer(FI.turn * 1000, "p_turn");
    },
    finish: function (room, win, text) {
      var ms = room.ms;
      ms.step = "over"; ms.win = win;
      this.say(room, text);
      room.players.forEach(function (p) { room.scores[p.id] = win ? 1 : 0; });
      ms.final = { winners: [win ? "探險隊" : "禁制之島"], unit: "", rank: [], big: win ? "成功逃離" : "探險失敗", small: text };
      room.clearTimer();
      room.status = "ended";
      room.winnerId = win ? (room.players[0] && room.players[0].id) : null;
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "act") { this.say(room, "時間到，" + FI_ROLES[this.cur(ms).r].n + " 結束行動"); return this.endActions(room); }
      if (kind === "p_discard" && ms.step === "discard") {
        var R = ms.roles[ms.need];
        while (R.hand.length > FI.hand) { var c = R.hand.shift(); ms.discard.push(c); }
        this.say(room, "時間到，自動棄牌");
        return this.afterDiscard(room);
      }
      if (kind === "p_swim" && ms.step === "swim") {
        var S2 = ms.roles[ms.need], o = this.swimOpts(ms, S2);
        S2.pos = o[Math.floor(Math.random() * o.length)];
        ms.queue.shift();
        return this.nextSwim(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, R = ms.roles[ms.turn];
      var mine = ms.roles.filter(function (X) { return X.owner === pid; }).map(function (X) { return X.i; });
      var v = {
        kind: "island", step: ms.step, level: ms.level, levelName: FI_LEVELS[ms.level], water: ms.water, draw: FI_WATER[ms.water],
        tiles: ms.tiles, roles: ms.roles.map(function (X) { return { i: X.i, r: X.r, owner: X.owner, ownerName: nm(room, X.owner), pos: X.pos, hand: X.hand, flew: X.flew }; }),
        roleInfo: FI_ROLES, trName: FI_TR, cardName: FI_CARD, captured: ms.captured, turn: ms.turn, left: ms.left, mine: mine, need: ms.need,
        deckN: ms.deck.length, floodN: ms.flood.length, flooded: ms.flooded || [], last: ms.last, final: ms.final || null, win: ms.win,
        progress: "第 " + ms.turnNo + " 輪・水位 " + ms.water, round: ms.turnNo, waters: FI_WATER,
        drew: ms.draw || null, wave: ms.wave || null, // 剛剛抽到的寶物卡、翻開的淹水卡（都已經公開）；兩個牌堆只給張數，順序不下發
      };
      if (ms.step === "act" && R.owner === pid) {
        v.moves = this.moves(ms, R); v.shores = this.shores(ms, R);
        if (R.r === "navigator") {
          v.navMoves = {};
          ms.roles.forEach(function (O) {
            if (O === R) return;
            var two = {};
            self.near(ms, O.pos, false).forEach(function (j) { two[j] = 1; self.near(ms, j, false).forEach(function (k) { two[k] = 1; }); });
            delete two[O.pos];
            v.navMoves[O.i] = Object.keys(two).map(Number);
          });
        }
      }
      if (ms.step === "swim" && ms.roles[ms.need].owner === pid) v.swimOpts = this.swimOpts(ms, ms.roles[ms.need]);
      return v;
    },
  };

  var FI_API = { FI: FI, FI_TILES: FI_TILES, FI_ROLES: FI_ROLES, FI_WATER: FI_WATER, FI_CELLS: FI_CELLS };
  if (typeof module !== "undefined") module.exports = FI_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
