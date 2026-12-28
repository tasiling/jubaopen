// 異變奇談接上聚寶盆的房間：開始、操作、計時、結算（和其他桌遊同一套介面）。規則在 src/omen.js，這裡只管房間流程。
// 正式版的網頁不帶這個檔案（tools/shake.mjs 會把 Room.modes.xxx 拿掉），只有伺服器有。
(function (OM, E) {
  "use strict";
  var BOT_NAMES = ["阿北", "小石", "朵朵", "老周", "七七"];
  var isBot = function (id) { return String(id).indexOf("bot") === 0; };
  var guard = function (fn) { try { return fn(); } catch (e) { if (e.name === "GameError" && E.fail) E.fail(e.message); throw e; } };
  E.Room.modes.omen = {
    name: "異變奇談", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, want = room.settings.omenTheme || "school";
      if (!OM.packs[want] || !(OM.scn[want] || []).length) E.fail("這個主題的資料還在下載，請稍後再開始");
      var theme = want, P = OM.packs[theme], humans = room.players.map(function (p) { return { id: p.id, name: p.name }; });
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0, P.seats[0] - humans.length), P.seats[1] - humans.length);
      ms.botNames = {};
      for (var i = 1; i <= bots; i++) { ms.botNames["bot" + i] = BOT_NAMES[i - 1]; humans.push({ id: "bot" + i, name: BOT_NAMES[i - 1] }); }
      var force = room.settings.omenScn && String(room.settings.omenScn).indexOf(theme + "-") === 0 ? room.settings.omenScn : null; // 指定的劇本要是這個主題的
      // 先進「選角色」：真人各自挑，電腦玩家等真人都挑好之後拿剩下的
      ms.pickArmed = false;
      ms.g = guard(function () { return OM.create(theme, humans, { force: force, recent: room.settings.omenRecent || [], pick: true, auto: Object.keys(ms.botNames) }); });
      ms.turnSec = Number(room.settings.omenTurn) || 120;
      this.arm(room);
    },
    actor: function (g) { return g.phase === "pick" ? null : g.pending ? g.pending.pid : g.order[g.turn]; },
    PICK_SEC: 90,
    arm: function (room) {
      var ms = room.ms, g = ms.g;
      if (g.phase === "over") return this.finish(room);
      if (g.phase === "pick") { // 選角色：整個階段只計時一次，時間到還沒選的人由系統分配
        if (!ms.pickArmed) { ms.pickArmed = true; room.setTimer(this.PICK_SEC * 1000, "p_pick"); }
        return;
      }
      var who = this.actor(g), p = room.player(who), away = !isBot(who) && (!p || !!p.left);
      if (isBot(who) || away) room.setTimer(room.think(g.pending ? "small" : "board"), "p_bot");
      else room.setTimer((g.pending ? 45 : ms.turnSec) * 1000, "p_turn");
    },
    act: function (room, pid, a, d) {
      // 收到的 d 是整包訊息（t 是訊息種類 "act"），所以畫面把動作的對象 t 改叫 tg 送來，這裡換回去
      // 而且訊息裡還有傳送用的其他欄位，所以只挑動作會用到的欄位
      var g = room.ms.g, act = { a: a };
      ["dir", "via", "card", "to", "i", "x", "mode", "id", "op", "mon", "ch"].forEach(function (k) { if (d[k] != null) act[k] = d[k]; });
      if (d.tg != null) act.t = d.tg;
      else if (d.t != null && d.t !== "act") act.t = d.t;
      var before = g.log.length, wasPick = g.phase === "pick";
      guard(function () { OM.apply(g, pid, act); });
      this.flush(room, wasPick ? 0 : before); // 選完角色之後這個物件換成正式的局，紀錄從頭開始
      this.arm(room);
    },
    flush: function (room, from) { var g = room.ms.g; for (var i = Math.max(0, from); i < g.log.length; i++) if (!g.log[i].to) room.addLog(g.log[i].x); },
    // 時間到（或輪到電腦）：電腦替他走一步。真人逾時只處理等著他決定的事，然後結束回合
    timer: function (room, kind) {
      var g = room.ms.g;
      if (g.phase === "pick") { // 選角色的時間到：還沒選的人隨機分配，遊戲開始
        g.order.slice().forEach(function (id) { if (g.phase === "pick" && !g.pick[id] && g.auto.indexOf(id) < 0) OM.apply(g, id, OM.bot(g, id)); });
        this.flush(room, 0);
        return this.arm(room);
      }
      var who = this.actor(g), before = g.log.length;
      if (kind === "p_bot") { var a = OM.bot(g, who); OM.apply(g, who, a || { a: "end" }); }
      else if (g.pending) OM.apply(g, who, OM.bot(g, who));
      else OM.apply(g, who, { a: "end" });
      this.flush(room, before);
      this.arm(room);
    },
    finish: function (room) {
      var g = room.ms.g, r = g.result, P = OM.packs[g.pack];
      room.players.forEach(function (p) { room.scores[p.id] = r.winners.indexOf(p.id) >= 0 ? 1 : 0; });
      room.ms.final = { winners: r.winners.map(function (id) { return (isBot(id) ? "🤖 " : "") + g.P[id].name; }), unit: "", rank: [], big: r.side === "S" ? "" : r.side ? P.sides[r.side] + "獲勝" : "沒有人獲勝", small: r.why || (g.scn ? "劇本：" + ((P.text || {})["scn." + g.scn.id + ".title"] || g.scn.id) : "") };
      // 這間房最近玩過的劇本：下一局隨機時先避開
      if (g.scn) { var rec = (room.settings.omenRecent || []).filter(function (x) { return x !== g.scn.id; }); rec.push(g.scn.id); room.settings.omenRecent = rec.slice(-20); }
      room.clearTimer(); room.status = "ended";
      room.winnerId = r.winners.filter(function (id) { return !isBot(id); })[0] || null;
    },
    view: function (room, pid) {
      var g = room.ms.g, v = OM.view(g, pid);
      v.kind = "omen"; v.step = g.phase; v.final = room.ms.final || null; v.bots = room.ms.botNames; v.turnSec = room.ms.turnSec;
      v.names = {}; g.order.forEach(function (id) { v.names[id] = (isBot(id) ? "🤖 " : "") + (g.phase === "pick" ? g.names[id] : g.P[id].name); });
      if (g.phase === "pick") v.pickSec = this.PICK_SEC; // 主程式的玩家列用
      v.actor = this.actor(g); // 現在等誰（輪到的人，或要做決定、分配傷害的人）
      return v;
    },
  };
  if (typeof module !== "undefined") module.exports = OM;
})(typeof MK_OMEN !== "undefined" ? MK_OMEN : require("../omen.js"), typeof Room !== "undefined" ? { Room: Room, fail: fail } : require("../engine.js"));
