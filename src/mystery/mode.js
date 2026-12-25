// 眾說紛雲（原名霧港宅邸；霧港宅邸現在是其中一個場景）：同一個案件，每個人各自調查。案件由推理案件引擎（engine.js，原始碼在 pme/）產生並驗證過唯一解，這裡只負責房間流程
(function (E, PME) {
  var Room = E.Room, fail = E.fail;
  var LEVELS = { easy: "簡單", normal: "普通", hard: "困難" };
  var POINT = { S: 5, A: 4, B: 3, C: 2, D: 1 };
  var LIMITS = [0, 10, 20]; // 各自調查的時間限制（分鐘），0 是不限時
  // 場景、證詞（+）、共犯（*）→ 世界包
  var PACKS = {
    manor: ["mist-harbor", "2.0.0"], "manor+": ["mist-harbor-testimony", "1.0.0"], "manor*": ["mist-harbor-accomplice", "1.0.0"], "manor+*": ["mist-harbor-testimony-accomplice", "1.0.0"],
    train: ["night-train", "1.0.0"], "train+": ["night-train-testimony", "1.0.0"], "train*": ["night-train-accomplice", "1.0.0"], "train+*": ["night-train-testimony-accomplice", "1.0.0"],
    cruise: ["cruise", "1.0.0"], "cruise+": ["cruise-testimony", "1.0.0"], "cruise*": ["cruise-accomplice", "1.0.0"], "cruise+*": ["cruise-testimony-accomplice", "1.0.0"],
    island: ["island", "1.0.0"], "island+": ["island-testimony", "1.0.0"], "island*": ["island-accomplice", "1.0.0"], "island+*": ["island-testimony-accomplice", "1.0.0"],
    // 五人測試場景：等待室不列出，只給測試用；正式的五人場景做好美術後再加進來
    five: ["five-test", "1.0.0"], "five+": ["five-test-testimony", "1.0.0"], "five*": ["five-test-accomplice", "1.0.0"], "five+*": ["five-test-testimony-accomplice", "1.0.0"],
  };
  // 畫面用哪一套美術：依世界包決定，不看房間數
  function themeOf(pack) { var m = /^(night-train|five-test|cruise|island)/.exec(pack.id); return m ? { "night-train": "train", "five-test": "five" }[m[1]] || m[1] : "manor"; }
  function sceneOf(room) { var s = room.settings.caseScene; return PACKS[s] ? s : "manor"; }
  function chosen(room) { var s = room.settings, k = PACKS[sceneOf(room) + (s.caseTalk ? "+" : "") + (s.caseHelper ? "*" : "")]; return PME.findPack(k[0], k[1]); }
  var NUM = ["零", "一", "兩", "三", "四", "五", "六"];
  // 開場標題下的一句話：人數、房間數照世界包算
  function bannerSub(pack) {
    var n = NUM[pack.people.length], empty = pack.rooms.length > pack.people.length, unit = pack.place && pack.place.noun ? pack.place.noun["zh-Hant"] : "房間";
    if (talks(pack)) return n + "個人各說一句話，" + (helps(pack) ? "兇手和共犯都會說謊" : "說謊的就是兇手");
    if (helps(pack)) return "兇手可能有一名共犯，就在隔壁";
    if (empty) return NUM[pack.rooms.length] + (pack.place && pack.place.unit ? pack.place.unit : "間") + unit + "，有一" + (pack.place && pack.place.unit ? pack.place.unit : "間") + "是空的";
    return n + "位客人、" + n + "個" + unit + "，誰做的？";
  }
  function talks(pack) { return pack.enabledTemplates.indexOf("say_at") >= 0; }
  function helps(pack) { return pack.enabledTemplates.indexOf("accomplice_none") >= 0; }
  function sceneName(pack) { return pack.name["zh-Hant"] + (talks(pack) ? "・證詞" : "") + (helps(pack) ? "・共犯" : ""); }
  // 指控內容；沒有共犯規則時不帶共犯欄
  function claim(pack, d) { var t = { culpritId: String(d.who), motiveId: String(d.why), weaponId: String(d.what), crimeRoomId: String(d.where) }; if (helps(pack)) t.accompliceId = String(d.helper || ""); return t; }

  // 開局前，遊戲廳會先用分身試開一次（room.trial）。產生案件要花一點時間，所以試開的結果留給正式開局用；
  // 只能用一次，用過就清掉，不會有兩局玩到同一個案件
  var stash = null;
  function produce(room, key, make) {
    var hit = stash; stash = null;
    if (hit && !room.trial && hit.key === key) return hit.made;
    var made = make();
    for (var i = 0; i < 3 && !made.ok; i++) made = make(); // 少數種子湊不成合格的案件，每次都換新的種子再試
    if (!made.ok) fail("本次未能產生合格的案件，請再次點選開始"); // 生不出合格案件就不開局，不拿沒有驗證過的案件充數
    if (room.trial) stash = { key: key, made: made };
    return made;
  }

  function nm(room, id) { var p = room.player(id); return p ? p.name : "?"; }
  function say(room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  // 種子用安全亂數：種子猜得到，就能重跑引擎得到答案
  function newSeed() {
    var c = typeof crypto !== "undefined" ? crypto : null;
    if (!c || !c.getRandomValues) fail("此瀏覽器版本過舊，無法擔任本遊戲的房主，請由其他玩家開房");
    return Array.prototype.map.call(c.getRandomValues(new Uint8Array(24)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }
  function packOf(c) { var p = PME.findPack(c.packId, c.packVersion); if (!p) fail("房主的網頁版本過舊，請所有玩家重新整理"); return p; }
  function take(r) { if (!r.ok) fail(r.error.message); return r.value; }
  function session(ms, pid) { return take(PME.resumeSolo(ms.file, packOf(ms.file), ms.per[pid])); }

  // 依據完全相同的推理步驟併成一步（例如同一組線索同時排除三個人），後面引用的步驟編號跟著改
  function mergeSteps(steps) {
    var out = [], map = {};
    steps.forEach(function (s, i) {
      var b = s.because.map(function (x) { return x.replace(/^步驟 (\d+)/, function (_, n) { return "步驟 " + map[n]; }); }), k = b.join("\n");
      var hit = out.filter(function (o) { return o.k === k; })[0];
      if (hit) hit.c += "；" + s.conclusion; else out.push({ k: k, b: b, c: s.conclusion });
      map[i + 1] = hit ? out.indexOf(hit) + 1 : out.length;
    });
    return out.map(function (o) { return { b: o.b, c: o.c }; });
  }

  // 公開設定：人物、房間、物件、動機、推理規則。所有玩家都一樣，不含案件內容
  function board(pack) {
    return {
      people: pack.people.map(function (p) { return { id: p.id, n: p.name["zh-Hant"], m: p.motives }; }),
      rooms: pack.rooms.map(function (x) { return { id: x.id, n: x.name["zh-Hant"] }; }), edges: pack.edges,
      weapons: pack.weapons.map(function (x) { return { id: x.id, n: x.name["zh-Hant"] }; }),
      motives: pack.motives.map(function (x) { return { id: x.id, n: x.name["zh-Hant"] }; }),
      placed: true, // 物件也放在房間裡，筆記要多一張表
      spare: pack.rooms.length > pack.people.length, // 有一個房間是空的
      place: pack.place ? { u: pack.place.unit, n: pack.place.noun["zh-Hant"] } : { u: "個", n: "房間" },
      helper: helps(pack), // 可能有共犯：筆記、指控多一欄
      scene: sceneName(pack), theme: themeOf(pack),
    };
  }
  function solved(c, clues, proof, pack) {
    return { truth: c.truth, at: c.world.positions, put: c.world.objects || null, steps: mergeSteps(PME.explainProof(proof, clues, pack)), all: clues.map(function (x) { return PME.renderClue(x, pack); }) };
  }

  // 指控機會依難度：猜錯一次降一級評級，機會用完就算沒有破案（避免一直盲猜）。這一局開始前就公布在等待室
  var CHANCES = { easy: 3, normal: 2, hard: 1 };
  function chances(ms) { return ms.chances || CHANCES[ms.level] || 3; } // 這個規則加上去之前開的局：照難度補上

  Room.modes.mystery = {
    name: "眾說紛雲", minPlayers: 1, needsSongs: false, chances: CHANCES, // chances：等待室寫出各難度有幾次指控機會
    start: function (room) {
      var ms = room.ms, level = LEVELS[room.settings.caseLevel] ? room.settings.caseLevel : "easy", pack = chosen(room);
      var made = produce(room, "solo|" + level + "|" + pack.id, function () { return PME.generateCase({ packId: pack.id, packVersion: pack.version, seed: newSeed(), difficulty: level, maxAttempts: 500 }); });
      ms.file = copy(made.value); // 含答案：和其他遊戲一樣只存在房間狀態，不會放進發給玩家的畫面資料
      ms.level = level;
      ms.order = room.players.map(function (p) { return p.id; });
      ms.per = {}; ms.done = {}; ms.chances = CHANCES[level];
      var st = take(PME.startSolo(ms.file, pack)).session.state;
      ms.order.forEach(function (id) { ms.per[id] = copy(st); });
      ms.step = "play";
      ms.limit = LIMITS.indexOf(Number(room.settings.caseLimit)) > 0 ? Number(room.settings.caseLimit) : 0;
      if (ms.limit) room.setTimer(ms.limit * 60000, "my_limit");
      room.addLog(sceneName(pack) + "（" + LEVELS[level] + "）開始。" + (ms.order.length > 1 ? "所有玩家調查同一個案件，線索各自取得。" : "") + (ms.limit ? "限時 " + ms.limit + " 分鐘。" : ""));
      room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: pack.name["zh-Hant"], sub: bannerSub(pack) };
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (ms.order.indexOf(pid) < 0) fail("你未參加本局");
      if (a === "wrap") {
        if (pid !== room.hostId) fail("只有房主可以立即結算");
        if (!Object.keys(ms.done).length) fail("尚無玩家完成調查");
        return this.finish(room);
      }
      if (ms.done[pid]) fail("你已完成本案調查");
      if (a === "buy") {
        var b = take(PME.buyClue(session(ms, pid), String(d.offer)));
        ms.per[pid] = copy(b.session.state);
        return;
      }
      if (a === "accuse") {
        var r = take(PME.submitAccusation(session(ms, pid), claim(packOf(ms.file), d)));
        ms.per[pid] = copy(r.session.state);
        if (r.event.type !== "solved") {
          var n = r.event.wrongAccusations, all = chances(ms);
          if (n < all) { say(room, nm(room, pid) + " 提出指控，但不正確（第 " + n + " 次，剩餘 " + (all - n) + " 次機會）"); return; }
          var o = ms.per[pid]; // 機會用完：調查結束，算沒有破案，看得到解答
          ms.done[pid] = { grade: "", spent: ms.file.budget - o.remainingBudget, wrong: o.accusationCount, out: true };
          say(room, nm(room, pid) + " 指控錯誤 " + n + " 次，機會已用完，未能破案");
          return this.check(room);
        }
        var t = r.event.settlement;
        ms.done[pid] = { grade: t.grade, spent: t.spent, wrong: t.wrongAccusations };
        say(room, nm(room, pid) + " 破案，評級 " + t.grade);
        return this.check(room);
      }
      if (a === "giveup") {
        var s = ms.per[pid];
        ms.done[pid] = { grade: "", spent: ms.file.budget - s.remainingBudget, wrong: s.accusationCount };
        say(room, nm(room, pid) + " 查看了解答");
        return this.check(room);
      }
      fail("無效的操作");
    },
    timer: function (room, kind) {
      if (kind !== "my_limit" || room.ms.step !== "play") return;
      say(room, "時間到，調查結束");
      this.finish(room);
    },
    // 大家都查完就結算；離開房間的人不等，只是暫時離線的人還是會等（房主可以直接結算）
    check: function (room) {
      var ms = room.ms;
      if (ms.order.every(function (id) { var p = room.player(id); return ms.done[id] || !p || p.left; })) this.finish(room);
    },
    finish: function (room) {
      var ms = room.ms;
      var rows = ms.order.map(function (id) {
        var x = ms.done[id] || { grade: "", spent: ms.file.budget - ms.per[id].remainingBudget, wrong: ms.per[id].accusationCount, open: true };
        return { id: id, g: x.grade, pt: POINT[x.grade] || 0, wrong: x.wrong, spent: x.spent, open: !!x.open };
      });
      rows.sort(function (p, q) { return q.pt - p.pt || (p.pt ? p.wrong - q.wrong || p.spent - q.spent : 0); });
      var top = rows[0], win = rows.filter(function (x) { return top.pt && x.pt === top.pt && x.wrong === top.wrong && x.spent === top.spent; });
      rows.forEach(function (x) { if (room.player(x.id)) room.scores[x.id] = x.pt; });
      ms.final = {
        winners: win.map(function (x) { return nm(room, x.id); }), unit: "", none: "本局無人破案",
        rank: rows.map(function (x) { return { name: nm(room, x.id), score: x.g ? "評級 " + x.g : "未破案", note: "花費 " + x.spent + (x.wrong ? "，指控失敗 " + x.wrong + " 次" : "") }; }),
      };
      if (ms.order.length === 1 && top.pt) ms.final.big = "評級 " + top.g;
      ms.step = "over";
      room.clearTimer();
      room.status = "ended";
      room.winnerId = win.length ? win[0].id : null;
      room.addLog(win.length ? ms.final.winners.join("、") + " 獲勝" : "本局無人破案");
    },
    view: function (room, pid) {
      var ms = room.ms, c = ms.file, pack = packOf(c), me = ms.per[pid], over = ms.step === "over", mine = null, prog = {};
      ms.order.forEach(function (id) {
        var s = ms.per[id], d = ms.done[id];
        prog[id] = { n: s.acquiredOfferIds.length, wrong: s.accusationCount - (d && d.grade ? 1 : 0), done: d ? d.grade || "-" : "", out: !!(d && d.out) };
      });
      if (me) {
        var v = PME.viewOf(session(ms, pid)), got = v.state.acquiredOfferIds;
        mine = { got: got, clues: v.clues, left: v.state.remainingBudget, wrong: prog[pid].wrong, done: prog[pid].done, out: prog[pid].out };
      }
      // 只挑公開欄位；案件本體（答案、種子、沒取得的線索內容）不會出現在這裡
      var pub = PME.viewOf(take(PME.startSolo(c, pack)).session).case;
      var out = {
        kind: "mystery", step: ms.step, order: ms.order, level: ms.level, levelName: LEVELS[ms.level], caseId: pub.id,
        offers: pub.offers, rules: pub.publicRules, limit: ms.limit || 0, budget: pub.budget, target: pub.targetCost, chances: chances(ms),
        prog: prog, mine: mine, last: ms.last || null, final: ms.final || null, win: ms.final ? ms.final.winners.length > 0 : undefined,
        progress: sceneName(pack) + "，" + LEVELS[ms.level],
      };
      var bd = board(pack);
      for (var k in bd) out[k] = bd[k];
      // 自己查完、或整局結束才看得到解答
      if (over || (mine && mine.done)) {
        out.answer = solved(c, c.deck, c.report.proof, pack);
      }
      return out;
    },
  };

  // ═════════ 交換線索：線索分散在大家手上，輪流詢問、互換，第一個破案的人贏 ═════════
  // 每一步的秒數：開房間時選節奏
  var PACE = { slow: { ask: 180, offer: 90, choose: 180 }, normal: { ask: 90, offer: 45, choose: 90 }, fast: { ask: 45, offer: 25, choose: 45 } };
  var TR = PACE.normal;
  var PREP = 30; // 開局先有一段整理線索階段（秒）：看手上的線索、記筆記，還不能詢問或指控
  var BOTS = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖來福"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  // 離開房間的人由電腦代打，回來就接著玩
  function auto(room, id) { if (isBot(id)) return true; var p = room.player(id); return !p || !!p.left; }
  function off(room, id) { var p = room.player(id); return !!p && p.connected === false; }
  function dice() { return PME.createRng("site", Math.random(), Math.random()); }
  // 要成交的每一筆：[{ from: 對方, pay: [線索, …] }, …]，畫面用 JSON 文字送來
  function deals(text) {
    var v = [];
    if (text) try { v = JSON.parse(text); } catch (e) { fail("交換內容無效，請重新選擇"); }
    if (!Array.isArray(v) || v.length > 6) fail("交換內容無效，請重新選擇");
    return v.map(function (x) { if (!x || !Array.isArray(x.pay) || x.pay.length > 99) fail("交換內容無效，請重新選擇"); return { from: String(x.from), pay: x.pay.map(String) }; });
  }
  function who(ms, id) { return ms.names[id] || "?"; }

  Room.modes.mytrade = {
    name: "眾說紛雲", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, level = LEVELS[room.settings.caseLevel] ? room.settings.caseLevel : "easy", pack = chosen(room), i, id;
      var humans = E.shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 6) fail("交換線索最多 6 位玩家");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 6 - humans.length);
      if (humans.length + bots < 2) fail("交換線索至少需要 2 個位子，請加入電腦玩家");
      ms.order = humans.slice(); ms.names = {}; ms.botNames = {};
      var bn = E.shuffle(BOTS.slice());
      for (i = 1; i <= bots; i++) { id = "bot" + i; ms.botNames[id] = bn[i - 1]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (p) { ms.names[p] = isBot(p) ? ms.botNames[p] : nm(room, p); });
      var made = produce(room, "trade|" + level + "|" + pack.id + "|" + ms.order.length, function () { return PME.generateTable({ packId: pack.id, packVersion: pack.version, seed: newSeed(), difficulty: level, maxAttempts: 500 }, ms.order.length); });
      var c = made.value.case;
      // 房間狀態只留規則需要的部分；和其他遊戲一樣，答案只存在房間狀態，不會放進發給玩家的畫面資料
      ms.file = copy({ id: c.id, packId: c.packId, packVersion: c.packVersion, truth: c.truth, world: c.world });
      ms.clues = copy(made.value.deal.clues);
      ms.mode = room.settings.caseTrade === "advanced" ? "advanced" : "simple";
      ms.pace = PACE[room.settings.casePace] ? room.settings.casePace : "normal";
      ms.ex = copy(take(PME.startExchange(c, made.value.deal, ms.order, ms.mode)).game.state);
      ms.level = level; ms.lv = room.settings.caseBot === "hard" ? "hard" : "easy";
      ms.fresh = {}; ms.step = "play";
      room.addLog(sceneName(pack) + "・" + (ms.mode === "advanced" ? "進階" : "") + "交換線索（" + LEVELS[level] + "）開始。每位玩家 " + ms.ex.hands[ms.order[0]].length + " 張線索，檔案櫃還有 " + ms.ex.archive.length + " 張。整理線索階段 " + PREP + " 秒。");
      room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: pack.name["zh-Hant"], sub: "線索分散在每位玩家手上，交換到關鍵線索的玩家即可搶先破案。" };
      ms.prep = true; room.qIdx = 0;
      room.setTimer(PREP * 1000, "my_prep");
    },
    game: function (ms) { return { visibility: "SERVER_ONLY", case: ms.file, clues: ms.clues, state: ms.ex }; },
    // 套用一個動作：寫回狀態、記錄大家看得到的事件、安排下一步
    put: function (room, r) {
      var ms = room.ms, self = this, g = take(r).game, before = ms.ex;
      ms.ex = copy(g.state);
      ms.order.forEach(function (p) { var got = ms.ex.known[p].slice(before.known[p].length); if (got.length) ms.fresh[p] = got; });
      r.value.events.forEach(function (e) { self.tell(room, e); });
      if (ms.ex.step === "over") return this.finish(room);
      if (ms.ex.step !== before.step || ms.ex.turnNo !== before.turnNo) this.wait(room);
    },
    subject: function (pack, s) { if (s.kind === "accomplice") return "共犯"; var l = s.kind === "person" ? pack.people : s.kind === "room" ? pack.rooms : pack.weapons; return l.filter(function (x) { return x.id === s.id; })[0].name["zh-Hant"]; },
    tell: function (room, e) {
      var ms = room.ms, n = who(ms, e.by), pack = packOf(ms.file), self = this;
      var t = e.type === "asked" ? n + " 詢問與" + e.subjects.map(function (s) { return "「" + self.subject(pack, s) + "」"; }).join("或") + "有關的線索" : e.type === "no-offers" ? "無人提供線索" :
        e.type === "traded" ? n + " 和 " + who(ms, e.with) + " 交換了線索（" + e.gave + " 點換 " + e.got + " 點）" : e.type === "declined" ? n + " 決定不交換" :
        e.type === "drew" ? n + " 從檔案櫃抽取" + (["", "一", "兩", "三"][e.n] || e.n) + "張" : e.type === "passed" ? "檔案櫃已空，" + n + " 本次沒有取得新線索" : e.type === "opened" ? "整輪無人取得新線索，公開 1 張線索" : e.type === "skipped" ? n + " 上次指控錯誤，本次無法詢問" :
        e.type === "wrong" ? n + " 指控錯誤（第 " + e.times + " 次）" + (e.opened ? "，公開 1 張線索" : "") : e.type === "won" ? n + " 破案" : "";
      if (t) say(room, t);
      var open = e.type === "opened" ? e.clue : e.type === "wrong" ? e.opened : null;
      if (open) ms.order.forEach(function (p) { ms.fresh[p] = [open]; });
    },
    wait: function (room) {
      var ms = room.ms, x = ms.ex, self = this, sec = PACE[ms.pace || "normal"][x.step];
      room.qIdx = x.turnNo;
      if (x.step === "offer") {
        room.setTimer(sec * 1000, "my_offer");
        // 電腦、離開的人，以及手上沒有相關線索的人，都想同樣長的時間才回應；不然從快慢就猜得出誰手上沒有
        ms.order.forEach(function (p) {
          if (p === x.turn) return;
          if (auto(room, p) || !PME.eligibleOffers(self.game(ms), p, packOf(ms.file)).length) room.later(Math.min(sec * 1000 - 3000, room.think("pick")), "my_ans", { p: p, n: x.turnNo });
          else if (off(room, p)) room.later(15000, "my_ans", { p: p, n: x.turnNo, off: 1 }); // 斷線的人只等 15 秒
        });
      } else if (auto(room, x.turn)) room.setTimer(room.think("board"), "my_bot");
      else room.setTimer((off(room, x.turn) ? 30 : sec) * 1000, "my_turn");
      // 高手電腦想通了會搶著指控，但會留時間給真人；新手只在自己的回合指控
      if (ms.lv === "hard") ms.order.forEach(function (p) { if (isBot(p)) room.later(room.think("plan") + 3000, "my_acc", { p: p, n: x.turnNo }); });
    },
    botAccuse: function (room, p) {
      var ms = room.ms, t = PME.botAccuse(this.game(ms), packOf(ms.file), p, ms.lv);
      if (!t) return false;
      this.put(room, PME.accuse(this.game(ms), packOf(ms.file), p, t, function (n) { return Math.floor(Math.random() * n); }));
      return true;
    },
    later: function (room, kind, d) {
      var ms = room.ms, x = ms.ex;
      if (!x || ms.prep || x.step === "over" || x.turnNo !== d.n) return;
      if (kind === "my_acc") { this.botAccuse(room, d.p); return; }
      if (d.off && !auto(room, d.p) && !off(room, d.p)) return; // 連回來了，讓他自己決定
      if (kind === "my_ans" && x.step === "offer" && !(d.p in x.offers)) this.put(room, PME.answerAsk(this.game(ms), packOf(ms.file), d.p, auto(room, d.p) ? PME.botAnswer(this.game(ms), packOf(ms.file), d.p, dice()) : []));
    },
    timer: function (room, kind) {
      var ms = room.ms, x = ms.ex, pack = packOf(ms.file), self = this;
      if (kind === "my_prep") {
        if (!ms.prep) return;
        ms.prep = false;
        say(room, "整理線索階段結束，由 " + who(ms, x.turn) + " 開始詢問");
        return this.wait(room);
      }
      if (ms.prep) return;
      if (kind === "my_offer" && x.step === "offer") {
        var n = x.turnNo;
        ms.order.forEach(function (p) { if (ms.ex.step === "offer" && ms.ex.turnNo === n && p !== ms.ex.turn && !(p in ms.ex.offers)) self.put(room, PME.answerAsk(self.game(ms), pack, p, [])); });
        return;
      }
      if (kind === "my_bot") {
        if (x.step === "ask") {
          if (isBot(x.turn) && this.botAccuse(room, x.turn)) return;
          return this.put(room, PME.askAbout(this.game(ms), pack, x.turn, PME.botAsk(this.game(ms), pack, x.turn, ms.lv, dice())));
        }
        return this.put(room, PME.chooseOffer(this.game(ms), x.turn, PME.botChoose(this.game(ms), dice())));
      }
      if (kind === "my_turn") {
        say(room, who(ms, x.turn) + " 時間到");
        this.put(room, x.step === "ask" ? PME.drawInstead(this.game(ms), x.turn) : PME.chooseOffer(this.game(ms), x.turn, []));
      }
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, pack = packOf(ms.file), g = this.game(ms), list = function (v) { return v == null || v === "" ? [] : Array.isArray(v) ? v.map(String) : typeof v === "object" ? Object.keys(v).sort().map(function (k) { return String(v[k]); }) : String(v).split(","); };
      if (ms.order.indexOf(pid) < 0) fail("你未參加本局");
      if (a === "wrap") { if (pid !== room.hostId) fail("只有房主可以公布解答"); say(room, "房主決定公布解答"); ms.ex.step = "over"; return this.finish(room); }
      if (ms.prep) fail("整理線索階段尚未結束");
      if (a === "ask") return this.put(room, PME.askAbout(g, pack, pid, list(d.about).map(function (k) { var s = k.split(":"); return { kind: s[0], id: s[1] }; })));
      if (a === "draw") return this.put(room, PME.drawInstead(g, pid));
      if (a === "offer") return this.put(room, PME.answerAsk(g, pack, pid, list(d.clues)));
      if (a === "swap") return this.put(room, PME.chooseOffer(g, pid, deals(d.deals)));
      if (a === "accuse") return this.put(room, PME.accuse(g, pack, pid, claim(pack, d), function (n) { return Math.floor(Math.random() * n); }));
      fail("無效的操作");
    },
    finish: function (room) {
      var ms = room.ms, g = this.game(ms), pack = packOf(ms.file), w = ms.ex.winner;
      var rows = ms.order.map(function (p) { return { p: p, left: p === w ? 0 : PME.answersLeft(g, pack, p) }; }).sort(function (a, b) { return a.left - b.left; });
      ms.order.forEach(function (p) { if (room.player(p)) room.scores[p] = p === w ? 1 : 0; });
      ms.final = {
        winners: w ? [who(ms, w)] : [], unit: "", none: "本局無人破案",
        rank: rows.map(function (r) { return { name: who(ms, r.p), score: r.p === w ? "破案" : r.left === 1 ? "差一步" : "剩餘 " + r.left + " 種可能", note: "查看過 " + ms.ex.known[r.p].length + " 張線索" + (ms.ex.wrong[r.p] ? "，指控失敗 " + ms.ex.wrong[r.p] + " 次" : "") }; }),
      };
      ms.sol = copy(solved(ms.file, ms.clues, PME.solveLikeHuman(pack, ms.clues).steps, pack));
      ms.step = "over"; ms.prep = false; room.laters = [];
      room.clearTimer();
      room.status = "ended";
      room.winnerId = w && !isBot(w) ? w : null;
      room.addLog(w ? who(ms, w) + " 獲勝" : "本局無人破案");
    },
    view: function (room, pid) {
      var ms = room.ms, pack = packOf(ms.file), g = this.game(ms), v = PME.exchangeView(g, pack, pid), over = ms.step === "over", bd = board(pack);
      var out = {
        kind: "mytrade", step: ms.step, prep: !!ms.prep, ex: v, turn: ms.ex.turn, order: ms.order, names: ms.names, bots: ms.botNames, level: ms.level, levelName: LEVELS[ms.level], caseId: ms.file.id, botLv: ms.lv, pace: ms.pace, asks: PME.EXCHANGE_RULES[ms.mode].asks, drawNone: PME.EXCHANGE_RULES[ms.mode].drawWhenNone,
        rules: PME.publicRules(pack), fresh: ms.fresh[pid] || [], inGame: ms.order.indexOf(pid) >= 0, last: ms.last || null,
        final: ms.final || null, win: ms.final ? ms.final.winners.length > 0 : undefined, progress: ms.prep ? "整理線索" : "第 " + ms.ex.turnNo + " 回合",
      };
      for (var k in bd) out[k] = bd[k];
      // 誰已經回應、誰還在想，會洩漏手上有沒有相關線索，所以只告訴本人自己回應了沒有
      v.answered = v.answered.filter(function (id) { return id === pid; });
      if (over) out.answer = ms.sol;
      return out;
    },
  };
  if (typeof module !== "undefined") module.exports = { LEVELS: LEVELS, POINT: POINT, TR: TR, PACE: PACE, PREP: PREP };
})(typeof Room !== "undefined" ? { Room: Room, fail: fail, shuffle: shuffle } : require("../engine.js"), typeof MK_PME !== "undefined" ? MK_PME : require("./engine.js"));
