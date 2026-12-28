// 異變奇談：規則零件
// 劇本的特殊規則都用這裡的零件組出來。每個零件是一小段獨立的規則，劇本只填參數：
//   { id: "h1", part: "task", side: "H", stat: "k", tn: 4, k: 3, after: "h0" }
//   side：H 探險隊、T 背叛者、E 環境（合作劇本的對手）、S 各自為政時的每一個人
//   after：要等另一個零件完成才開始作用
// 每個零件可以提供：
//   setup(g, p)            轉折發生時佈置（挑板塊、放標記、放怪物）
//   acts(g, p, pid, off)   這個人現在能做的動作（off：不是他的回合）
//   act(g, p, pid, d)      執行動作
//   round(g, p)            每一輪結束時
//   done(g, p, who)        完成了沒有（S 的零件會傳入是哪一位）
//   on.combat / on.death / on.enter   戰鬥、倒下、進入板塊時
//   speed(g, p, pid)       對移動力的增減
//   rule(g, p)、goal(g, p)  給玩家看的規則文字（用桌遊規則書的寫法）
//   hint(g, p, pid)        給電腦玩家的提示：去哪裡、到了做什麼
//   view(g, p, pid)        畫面需要的資料
(function (OM) {
  "use strict";
  var _ = OM._, PARTS = OM.PARTS;

  function isSide(g, pid, side) { return side === "all" || g.P[pid].side === side; }
  function skin(g, p) { return _.PK(g).skins[(g.scn.skin || {})[p.id]] || {}; }
  function names(g, list) { return list.map(function (u) { return "「" + _.tname(g, u) + "」"; }).join("、"); }
  function ck(g, stat, tn) { return _.statN(g, stat) + "檢定（" + tn + " 以上）"; }
  // 挑板塊：只從已經翻開的板塊裡挑，劇本才不會卡在還沒翻到的地方
  //   sel：{ k: 指定板塊, z: 樓層, tag: 板塊標籤, far: 離入口遠的優先, near: 近的優先 }
  function pickTiles(g, sel, count, opt) {
    sel = sel || {}; opt = opt || {};
    var P = _.PK(g), spawn = _.tileByKey(g, P.spawn).u, all = Object.keys(g.tiles);
    if (sel.spawn) return [spawn];
    if (sel.k) { var t = _.tileByKey(g, sel.k); if (t) { if (!opt.keep) g.scn.used[t.u] = 1; return [t.u]; } }
    var pa = _.paths(g, spawn);
    var pool = all.filter(function (u) { return u !== spawn && pa.dist[u] !== undefined; });
    var f = pool.filter(function (u) { var D = _.TD(g, g.tiles[u]); return (!sel.z || g.tiles[u].z === sel.z) && (!sel.tag || (D.tag || []).indexOf(sel.tag) >= 0); });
    if (f.length) pool = f;
    var fresh = pool.filter(function (u) { return !g.scn.used[u]; });
    _.shuf(g, fresh); _.shuf(g, pool);
    if (sel.far || sel.near) { var sg = sel.far ? -1 : 1, by = function (a, b) { return (pa.dist[a] - pa.dist[b]) * sg; }; fresh.sort(by); pool.sort(by); }
    var out = fresh.slice(0, count);
    for (var i = 0; out.length < count && pool.length; i++) { var u = pool[i % pool.length]; if (opt.multi || out.indexOf(u) < 0) out.push(u); if (i > 200) break; }
    // fill：符合條件的板塊不夠時，用其他翻開的板塊補滿（預設是有幾塊就放幾處）
    if (sel.fill && out.length < count) {
      var rest = all.filter(function (u) { return u !== spawn && pa.dist[u] !== undefined && out.indexOf(u) < 0; });
      _.shuf(g, rest); rest.sort(function (a, b) { return (g.scn.used[a] ? 1 : 0) - (g.scn.used[b] ? 1 : 0); });
      out = out.concat(rest.slice(0, count - out.length));
    }
    out.forEach(function (u) { g.scn.used[u] = 1; });
    return out;
  }
  OM._.pickTiles = pickTiles;
  function tokId(p) { return p.tok || p.id; }
  function held(g, p, pid) { return g.P[pid].toks[tokId(p)] || 0; }

  // ── 蒐集：場上放標記，要拿到一定數量（可以要求送到某個地方、可以讓對手搶） ──
  PARTS.collect = {
    n: "蒐集",
    setup: function (g, p) {
      pickTiles(g, p.where, p.count, { multi: true }).forEach(function (u) { var t = g.tiles[u]; t.tok[tokId(p)] = (t.tok[tokId(p)] || 0) + 1; });
      if (p.deliver) p.dst = pickTiles(g, p.deliver, 1)[0];
      p.got = 0;
    },
    acts: function (g, p, pid, off) {
      var P = g.P[pid], out = [], id = tokId(p); if (off || !P.alive) return out;
      if (g.tiles[P.pos].tok[id] > 0 && !P.did[p.id + ":pick"] && (isSide(g, pid, p.side) || p.open)) out.push({ op: "pick" });
      if (p.dst === P.pos && isSide(g, pid, p.side) && held(g, p, pid) > 0) out.push({ op: "give" });
      return out;
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], id = tokId(p), t = g.tiles[P.pos], n = skin(g, p).n || "標記";
      if (d.op === "give") { p.got += P.toks[id]; P.toks[id] = 0; _.say(g, _.nm(g, pid) + " 繳交「" + n + "」（" + p.got + "／" + p.need + "）"); return; }
      P.did[p.id + ":pick"] = 1;
      if (p.stat && _.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 沒能取得「" + n + "」"); return; }
      t.tok[id]--; P.toks[id] = (P.toks[id] || 0) + 1;
      _.emit(g, { t: "part", id: p.id, pid: pid, op: "pick" }); _.say(g, _.nm(g, pid) + " 取得「" + n + "」");
    },
    done: function (g, p, who) {
      if (p.dst) return p.got >= p.need;
      if (p.side === "S") return held(g, p, who) >= p.need;
      return _.members(g, p.side).reduce(function (a, id) { return a + held(g, p, id); }, 0) >= p.need;
    },
    speed: function (g, p, pid) { return p.burden && isSide(g, pid, p.side) && held(g, p, pid) > 0 ? -p.burden : 0; },
    on: {
      // 持有者戰鬥落敗：差 2 點以上會被對方搶走 1 個；有「沉重」設定的，落敗就掉 1 個在原地
      combat: function (g, p, W, L, info) {
        if (!L.pid || held(g, p, L.pid) < 1) return;
        var id = tokId(p), n = skin(g, p).n || "標記";
        if (W.pid && info.n >= 2 && (isSide(g, W.pid, p.side) || p.open)) { g.P[L.pid].toks[id]--; g.P[W.pid].toks[id] = (g.P[W.pid].toks[id] || 0) + 1; _.say(g, _.nm(g, W.pid) + " 搶奪了 " + _.nm(g, L.pid) + " 的「" + n + "」"); }
        else if (p.burden || info.n >= 2) { g.P[L.pid].toks[id]--; var t = g.tiles[g.P[L.pid].pos]; t.tok[id] = (t.tok[id] || 0) + 1; _.say(g, _.nm(g, L.pid) + " 的「" + n + "」掉在原地"); }
      },
    },
    rule: function (g, p) {
      var n = skin(g, p).n || "標記";
      return "取得 " + p.need + " 個「" + n + "」（場上共 " + p.count + " 個，位置已標在地圖上）。" + (p.stat ? "取得時要通過" + ck(g, p.stat, p.tn) + "，每回合限 1 次。" : "") +
        (p.dst ? "取得後交到" + names(g, [p.dst]) + "。" : "") + (p.burden ? "持有者的移動力減 " + p.burden + "。" : "") + (p.open ? "對手也能取得。戰鬥時若輸了 2 點以上，對手會搶走 1 個。" : "");
    },
    hint: function (g, p, pid) {
      var out = [], id = tokId(p), mine = isSide(g, pid, p.side), have = held(g, p, pid);
      if (!mine && !p.open) return out;
      var need = p.side === "S" ? have < p.need : !this.done(g, p, pid);
      if (mine && p.dst && have > 0) out.push({ u: p.dst, w: 11, op: "give" });
      if (need || !mine) for (var u in g.tiles) if (g.tiles[u].tok[id] > 0) out.push({ u: u, w: mine ? 9 : 5, op: "pick" });
      return out;
    },
    view: function (g, p) { return { tok: tokId(p), need: p.need, count: p.count, dst: p.dst || null, got: p.got }; },
  };

  // ── 工作：在指定的板塊通過檢定，累計到一定次數（一處做很多次＝儀式；很多處各做一次＝逐一破壞） ──
  PARTS.task = {
    n: "儀式",
    setup: function (g, p) { p.sites = p.from ? [] : pickTiles(g, p.where, p.sites || 1).map(function (u) { return { u: u, n: 0 }; }); },
    // from：地點是另一個「搜查」零件找到的地方，找到之後才定下來
    fill: function (g, p) { if (p.from && !p.sites.length) { var q = _.part(g, p.from); if (q.found) p.sites = [{ u: q.at, n: 0 }]; } },
    site: function (p, u) { for (var i = 0; i < p.sites.length; i++) if (p.sites[i].u === u && p.sites[i].n < p.k) return p.sites[i]; return null; },
    acts: function (g, p, pid, off) {
      this.fill(g, p);
      var P = g.P[pid]; if (off || !P.alive || !isSide(g, pid, p.side) || P.did[p.id] || !this.site(p, P.pos)) return [];
      if (p.tok && !(P.toks[p.tok] > 0)) return [];
      return [{ op: "try" }];
    },
    act: function (g, p, pid) {
      var P = g.P[pid], s = this.site(p, P.pos), n = skin(g, p).n || this.n;
      P.did[p.id] = 1;
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) >= p.tn) {
        s.n++; if (p.tok) P.toks[p.tok]--;
        _.emit(g, { t: "part", id: p.id, pid: pid, op: "try", ok: true }); _.say(g, _.nm(g, pid) + " 在「" + _.tname(g, s.u) + "」完成一次「" + n + "」（" + s.n + "／" + p.k + "）");
      } else {
        _.emit(g, { t: "part", id: p.id, pid: pid, op: "try", ok: false }); _.say(g, _.nm(g, pid) + " 進行「" + n + "」失敗");
        if (p.miss) _.push(g, pid, [{ dmg: p.miss, n: 1 }]);
        if (p.alarm) PARTS.alarm.bump(g, _.part(g, p.alarm), 1); // 失敗會讓警報上升
        if (p.rate) PARTS.ratings.bump(g, _.part(g, p.rate), 1); // 失敗會讓收視率上升（觀眾愛看出糗）
      }
    },
    done: function (g, p) { this.fill(g, p); return p.sites.length > 0 && p.sites.every(function (s) { return s.n >= p.k; }); },
    rule: function (g, p) {
      this.fill(g, p);
      var n = skin(g, p).n || this.n, us = p.sites.map(function (s) { return s.u; });
      return "在" + (us.length ? names(g, us) : "搜查確認的地點") + "進行" + n + "：通過" + ck(g, p.stat, p.tn) + (p.sites.length > 1 ? "，每處累計 " : "，累計 ") + p.k + " 次。每人每回合限 1 次。" +
        (p.tok ? "每成功一次就要交出 1 個「" + ((_.PK(g).skins[g.scn.skin[p.tok]] || {}).n || "標記") + "」。" : "") + (p.miss ? "失敗時受到 1 點" + _.KIND_N[p.miss] + "傷害。" : "") + (p.alarm ? "每失敗一次，「" + (skin(g, _.part(g, p.alarm)).n || PARTS.alarm.n) + "」上升 1。" : "") + (p.rate ? "每失敗一次，「" + (skin(g, _.part(g, p.rate)).n || PARTS.ratings.n) + "」上升 1。" : "");
    },
    hint: function (g, p, pid) {
      this.fill(g, p);
      var out = [], P = g.P[pid];
      if (isSide(g, pid, p.side)) { if (p.tok && !(P.toks[p.tok] > 0)) return out; p.sites.forEach(function (s) { if (s.n < p.k) out.push({ u: s.u, w: 10, op: "try" }); }); }
      else if (g.scn.open && P.side === "T") p.sites.forEach(function (s) { if (s.n < p.k) out.push({ u: s.u, w: 3 }); });
      return out;
    },
    view: function (g, p) { this.fill(g, p); return { sites: p.sites, need: p.k, stat: p.stat, tn: p.tn }; },
  };

  // ── 搜查：東西藏在幾個候選地點的其中一處，要一處一處搜；可以設定結果只有搜的人自己知道 ──
  PARTS.search = {
    n: "搜查",
    setup: function (g, p) { p.sites = pickTiles(g, p.where, p.count); p.at = p.sites[_.ri(g, p.sites.length)]; p.known = {}; p.pub = {}; p.found = null; },
    seen: function (p, pid, u) { return p.priv ? (p.known[pid] || {})[u] : p.pub[u]; },
    acts: function (g, p, pid, off) {
      var P = g.P[pid]; if (off || !P.alive || p.found || P.did[p.id] || p.sites.indexOf(P.pos) < 0) return [];
      if (!isSide(g, pid, p.side) && !p.open) return [];
      return this.seen(p, pid, P.pos) ? [] : [{ op: "search" }];
    },
    act: function (g, p, pid) {
      var P = g.P[pid], n = skin(g, p).n || "目標", to = p.priv ? [pid] : null, u = P.pos;
      P.did[p.id] = 1;
      if (_.check(g, pid, p.stat, 0, p.id, to, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 搜查了「" + _.tname(g, u) + "」，沒有結果"); return; }
      if (u !== p.at) {
        if (p.priv) { p.known[pid] = p.known[pid] || {}; p.known[pid][u] = 1; _.say(g, "你確認「" + n + "」不在「" + _.tname(g, u) + "」", [pid]); _.say(g, _.nm(g, pid) + " 搜查了「" + _.tname(g, u) + "」"); }
        else { p.pub[u] = 1; _.say(g, _.nm(g, pid) + " 搜查了「" + _.tname(g, u) + "」：「" + n + "」不在這裡"); }
        return;
      }
      if (isSide(g, pid, p.side)) { p.found = pid; _.emit(g, { t: "part", id: p.id, pid: pid, op: "found", u: u }); _.say(g, _.nm(g, pid) + " 在「" + _.tname(g, u) + "」找到了「" + n + "」"); return; }
      // 對手先搜到：把它移到別的候選地點，先前的搜查結果全部作廢
      var rest = p.sites.filter(function (x) { return x !== u; });
      p.at = rest[_.ri(g, rest.length)]; p.known = {}; p.pub = {};
      _.say(g, "你找到「" + n + "」，把它移到了「" + _.tname(g, p.at) + "」", [pid]);
      _.emit(g, { t: "part", id: p.id, op: "moved" }); _.say(g, "「" + n + "」被人動過了，先前的搜查結果全部作廢");
    },
    done: function (g, p) { return !!p.found; },
    rule: function (g, p) {
      var n = skin(g, p).n || "目標";
      return "「" + n + "」在" + names(g, p.sites) + "的其中一處。在候選地點通過" + ck(g, p.stat, p.tn) + "就能確認它是否在這裡（每人每回合限 1 次）。" + (p.priv ? "只有搜查者本人看得到結果，得由他轉告其他人。" : "") + (p.open ? "對手先搜到的話，會把它移到別的候選地點，先前的搜查結果全部作廢。" : "");
    },
    goal: function (g, p) { return "找到「" + (skin(g, p).n || "目標") + "」。" + this.rule(g, p); },
    hint: function (g, p, pid) {
      if (p.found) return [];
      var mine = isSide(g, pid, p.side), self = this; if (!mine && !p.open) return [];
      // 電腦玩家：同一方的搜查結果互相通報
      var mates = _.members(g, g.P[pid].side);
      return p.sites.filter(function (u) { return !mates.some(function (id) { return self.seen(p, id, u); }); }).map(function (u) { return { u: u, w: mine ? 10 : 6, op: "search" }; });
    },
    view: function (g, p, pid) {
      var k = p.priv ? Object.keys(p.known[pid] || {}) : Object.keys(p.pub);
      return { sites: p.sites, no: k, found: p.found, at: p.found || g.phase === "over" ? p.at : null };
    },
  };

  // ── 逃脫：到出口使用「離開」 ──
  PARTS.escape = {
    n: "逃脫",
    setup: function (g, p) { p.exit = p.from ? null : pickTiles(g, p.where || { spawn: true }, 1, { keep: true })[0]; p.outs = []; },
    fill: function (g, p) { if (p.from && !p.exit) { var q = _.part(g, p.from); if (q.found) p.exit = q.at; } },
    ok: function (g, p, pid) { if (!p.req) return true; var q = _.part(g, p.req); return !!PARTS[q.part].done(g, q, pid); },
    acts: function (g, p, pid, off) {
      this.fill(g, p);
      var P = g.P[pid]; if (off || !P.alive || !isSide(g, pid, p.side) || P.pos !== p.exit || P.did[p.id] || !this.ok(g, p, pid)) return [];
      return [{ op: "leave" }];
    },
    act: function (g, p, pid) {
      var P = g.P[pid]; P.did[p.id] = 1;
      if (p.stat && _.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 沒能離開"); return; }
      P.out = true; p.outs.push(pid);
      _.emit(g, { t: "part", id: p.id, pid: pid, op: "leave" }); _.say(g, _.nm(g, pid) + " 從「" + _.tname(g, p.exit) + "」離開了");
      if (_.cur(g) === pid) g.due.end = pid;
    },
    done: function (g, p, who) {
      if (p.side === "S") return !!g.P[who].out;
      if (p.need === "all") return p.outs.length >= (p.min || 1) && !_.members(g, p.side).some(function (id) { return _.inPlay(g, id); });
      return p.outs.length >= p.need;
    },
    rule: function (g, p) {
      var who = p.side === "S" ? "" : p.need === "all" ? "所有還能行動的成員都" : p.need + " 名成員";
      this.fill(g, p);
      return who + "到達" + (p.exit ? names(g, [p.exit]) : "搜查確認的地點") + "後使用「離開」" + (p.stat ? "，並通過" + ck(g, p.stat, p.tn) : "") + "。離開後就不能再行動。" +
        (p.need === "all" && p.min > 1 ? "至少要有 " + p.min + " 人離開。" : "") + (p.req ? "須先達成其餘條件才能離開。" : "");
    },
    hint: function (g, p, pid) { this.fill(g, p); return p.exit && isSide(g, pid, p.side) && this.ok(g, p, pid) ? [{ u: p.exit, w: 12, op: "leave" }] : []; },
    view: function (g, p) { this.fill(g, p); return { exit: p.exit, outs: p.outs, need: p.need }; },
  };

  // ── 獵殺：讓對方倒下 ──
  PARTS.hunt = {
    n: "獵殺",
    done: function (g, p) {
      var ts = _.members(g, p.target || "H"), dead = ts.filter(function (id) { return !g.P[id].alive; }).length;
      if (p.n === "all" || p.n == null) return dead > 0 && !ts.some(function (id) { return _.inPlay(g, id); });
      return dead >= p.n;
    },
    rule: function (g, p) { return p.n === "all" || p.n == null ? "讓" + _.sideN(g, p.target || "H") + "全員倒下。" : "讓" + _.sideN(g, p.target || "H") + "的 " + p.n + " 名成員倒下。"; },
    hint: function () { return []; },
    view: function (g, p) { return { n: p.n || "all" }; },
  };

  // ── 怪物：自己追擊、自己攻擊；背叛者可以指定目標 ──
  PARTS.monster = {
    n: "怪物",
    setup: function (g, p) {
      var owner = p.side === "T" ? g.scn.traitor : null;
      pickTiles(g, p.where || { far: true }, p.count, { multi: true }).forEach(function (u, i) {
        var id = "m" + (++g.mn);
        g.mons[id] = { id: id, part: p.id, k: (g.scn.skin || {})[p.id] || "", no: p.count > 1 ? i + 1 : 0, m: p.m, s: p.s, pos: u, hp: p.hp || 1, mortal: !!p.hp, stun: 0, side: p.side, owner: owner, order: null };
      });
    },
    mine: function (g, p) { var out = []; for (var id in g.mons) if (g.mons[id].part === p.id && g.mons[id].hp > 0) out.push(g.mons[id]); return out; },
    acts: function (g, p, pid, off) {
      if (off || p.side !== "T" || g.scn.traitor !== pid || !g.P[pid].alive) return [];
      var out = [];
      this.mine(g, p).forEach(function (m) { _.living(g).forEach(function (o) { if (g.P[o].side !== "T" && m.order !== o) out.push({ op: "order", mon: m.id, t: o }); }); });
      return out;
    },
    act: function (g, p, pid, d) { g.mons[d.mon].order = d.t; _.say(g, _.nm(g, pid) + " 讓" + _.monName(g, d.mon) + "追擊 " + _.nm(g, d.t)); },
    done: function (g, p) { return !!p.hp && !this.mine(g, p).length; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return p.count + " 個「" + n + "」（力量 " + p.m + "、移動 " + p.s + "）會自動追擊最近的" + (p.side === "E" ? "人" : _.sideN(g, "H")) + "並攻擊。" +
        (p.hp ? "每個都要打贏 " + p.hp + " 次才能擊倒。" : "在戰鬥中打贏它，只能讓它暫停 1 次行動，無法消滅。");
    },
    goal: function (g, p) { return "擊倒全部 " + p.count + " 個「" + (skin(g, p).n || this.n) + "」。每個都要打贏 " + p.hp + " 次才能擊倒。"; },
    hint: function (g, p, pid) {
      if (!p.hp || isSide(g, pid, p.side)) return [];
      return this.mine(g, p).map(function (m) { return { u: m.pos, w: 7, hit: m.id }; });
    },
    view: function (g, p) { return { count: p.count, left: this.mine(g, p).length }; },
  };

  // ── 倒數：撐到第幾輪結束，這一方就算完成 ──
  PARTS.timer = {
    n: "倒數",
    done: function (g, p) { return g.hr > p.rounds; },
    rule: function (g, p) { var n = skin(g, p).n; return (n ? "「" + n + "」：" : "") + "轉折後第 " + p.rounds + " 輪結束時，" + _.sideN(g, p.side) + "即達成此條件。"; },
    hint: function () { return []; },
    view: function (g, p) { return { rounds: p.rounds, left: Math.max(0, p.rounds - g.hr + 1) }; },
  };

  // ── 隱藏身分：背叛者不公開，獨處時暗中破壞；其他人用指認把他找出來 ──
  PARTS.hidden = {
    n: "暗中破壞",
    setup: function (g, p) { p.n = 0; p.secret = true; p.sus = {}; p.cleared = {}; },
    acts: function (g, p, pid, off) {
      var P = g.P[pid], out = []; if (!P.alive || P.out) return out;
      if (!g.scn.open) _.living(g).forEach(function (o) { if (o !== pid && !p.cleared[o] && P.acc !== o) out.push({ op: "accuse", t: o }); });
      if (!off && pid === g.scn.traitor && !P.did[p.id] && (g.scn.open || !_.here(g, P.pos, pid).length)) out.push({ op: "sab" });
      return out;
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid];
      if (d.op === "accuse") { P.acc = d.t; _.say(g, _.nm(g, pid) + " 指認 " + _.nm(g, d.t)); return; }
      P.did[p.id] = 1;
      var open = g.scn.open, z = g.tiles[P.pos].z;
      if (_.check(g, pid, p.stat, 0, p.id, open ? null : [pid], [p.tn]) < p.tn) { _.say(g, "破壞失敗，沒有人察覺", [pid]); return; }
      p.n++;
      _.emit(g, { t: "noise", z: z, n: p.n, need: p.k }); _.say(g, "「" + _.PK(g).zones[z] + "」傳來異響（破壞進度 " + p.n + "／" + p.k + "）");
      // 電腦玩家的推理：異響發生時，獨自待在那一層的人比較可疑
      _.living(g).forEach(function (o) { if (g.tiles[g.P[o].pos].z === z && !_.here(g, g.P[o].pos, o).length) p.sus[o] = (p.sus[o] || 0) + 1; });
    },
    round: function (g, p) {
      if (g.scn.open) return;
      var live = _.living(g), votes = {};
      live.forEach(function (id) { var t = g.P[id].acc; if (t && _.inPlay(g, t)) votes[t] = (votes[t] || 0) + 1; });
      for (var t in votes) {
        if (votes[t] * 2 <= live.length - 1) continue;
        if (t === g.scn.traitor) {
          g.scn.open = true; p.secret = false;
          _.emit(g, { t: "exposed", pid: t, ok: true }); _.say(g, _.nm(g, t) + " 被指認出來，他就是" + _.sideN(g, "T") + "。他的力量和膽識各減 1");
          _.setStat(g, t, "m", -1); if (g.P[t].alive) _.setStat(g, t, "w", -1);
        } else {
          p.cleared[t] = 1;
          _.emit(g, { t: "exposed", pid: t, ok: false }); _.say(g, _.nm(g, t) + " 被指認，但他不是" + _.sideN(g, "T") + "。指認他的人各失去 1 點膽識");
          live.forEach(function (id) { if (g.P[id].acc === t && g.P[id].alive) _.setStat(g, id, "w", -1); });
        }
        live.forEach(function (id) { g.P[id].acc = null; });
        return;
      }
    },
    done: function (g, p) { return p.n >= p.k; },
    rule: function (g, p) {
      return "隊伍裡有 1 人是" + _.sideN(g, "T") + "，身分保密。每人可以指認 1 人，隨時能改。每輪結束時，若過半數玩家指認同一人，就公開他的身分。猜對了，被指認者的" + _.statN(g, "m") + "和" + _.statN(g, "w") + "各減 1。猜錯了，指認他的人各失去 1 點" + _.statN(g, "w") + "。";
    },
    goal: function (g, p) { return "身分公開前，只有獨自在板塊上時才能暗中破壞。通過" + ck(g, p.stat, p.tn) + "即成功，每回合限 1 次，需累計成功 " + p.k + " 次。每次成功，所有人都會知道異響來自哪一層。身分公開後，即使有別人在場也能破壞。"; },
    hint: function (g, p, pid) {
      if (pid !== g.scn.traitor) return [];
      var out = [];
      for (var u in g.tiles) if (!_.here(g, u, pid).length) out.push({ u: u, w: 9, op: "sab" });
      return out;
    },
    view: function (g, p, pid) { return { n: p.n, need: p.k, cleared: Object.keys(p.cleared) }; },
  };

  // ── 感染：被背叛者一方打敗的人要檢定，失敗就加入對方 ──
  PARTS.infect = {
    n: "侵蝕",
    on: {
      combat: function (g, p, W, L, info) {
        if (!L.pid || g.P[L.pid].side !== "H") return;
        var ws = W.pid ? g.P[W.pid].side : g.mons[W.mon].side; if (ws !== "T") return;
        if (_.check(g, L.pid, "w", 0, p.id, null, [p.tn]) >= p.tn) return;
        g.P[L.pid].side = "T"; info.stop.v = true;
        _.emit(g, { t: "turned", pid: L.pid }); _.say(g, _.nm(g, L.pid) + " 沒有撐住，加入了" + _.sideN(g, "T"));
      },
    },
    done: function (g, p) { return !_.members(g, "H").some(function (id) { return _.inPlay(g, id); }); },
    rule: function (g, p) { return _.sideN(g, "T") + "贏得戰鬥時，落敗者不受傷害，改做" + ck(g, "w", p.tn) + "。檢定失敗就加入" + _.sideN(g, "T") + "。"; },
    goal: function (g, p) { return "讓所有還在場上的人都加入" + _.sideN(g, "T") + "。"; },
    hint: function () { return []; },
    view: function () { return {}; },
  };

  // ── 環境傷害：每隔幾輪，所有目標各檢定一次，失敗就受傷 ──
  PARTS.hazard = {
    n: "環境",
    round: function (g, p) {
      if (g.hr % (p.every || 1)) return;
      var n = skin(g, p).n || this.n;
      _.living(g).forEach(function (id) {
        if (p.hits !== "all" && g.P[id].side !== (p.hits || "H")) return;
        if (p.z && g.tiles[g.P[id].pos].z !== p.z) return;
        if (_.check(g, id, p.stat, 0, p.id, null, [p.tn]) >= p.tn) return;
        _.say(g, _.nm(g, id) + " 受到「" + n + "」影響，" + _.KIND_N[p.kind || "phys"] + "傷害 " + (p.dmg || 1) + " 點");
        _.autoDmg(g, id, p.kind || "phys", p.dmg || 1);
      });
    },
    done: function () { return false; },
    rule: function (g, p) {
      return "「" + (skin(g, p).n || this.n) + "」：每 " + (p.every || 1) + " 輪結束時，" + (p.z ? "待在" + _.PK(g).zones[p.z] + "的" : "") + (p.hits === "all" ? "每個人" : _.sideN(g, p.hits || "H") + "的每個人") + "進行" + ck(g, p.stat, p.tn) + "，失敗者受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "phys"] + "傷害（自動從數值較高的屬性扣除）。";
    },
    hint: function () { return []; },
    view: function (g, p) { return { every: p.every || 1 }; },
  };

  // ── 守夜：指定的地點每一輪結束時都要有人顧著，沒人顧就記一次，記滿之後對手的條件達成；顧著的人每一輪可能受傷 ──
  //   guard：負責顧的那一方；公開的背叛者也站在那裡時，顧的人要比他多才算有顧到
  PARTS.vigil = {
    n: "守夜",
    setup: function (g, p) { p.sites = pickTiles(g, p.where, p.count || 1); p.n = 0; },
    kept: function (g, p, u) {
      var a = 0, b = 0;
      _.here(g, u).forEach(function (id) { if (isSide(g, id, p.guard)) a++; else if (g.scn.open && g.P[id].side === "T") b++; });
      return a > b;
    },
    round: function (g, p) {
      var self = this, n = skin(g, p).n || this.n;
      p.sites.forEach(function (u) {
        if (p.n >= p.max) return;
        if (!self.kept(g, p, u)) {
          p.n++; _.emit(g, { t: "part", id: p.id, op: "miss", u: u, n: p.n });
          _.say(g, "「" + n + "」這一輪無人看守（" + p.n + "／" + p.max + "）"); return;
        }
        if (!p.stat) return;
        _.here(g, u).forEach(function (id) {
          if (!isSide(g, id, p.guard) || _.check(g, id, p.stat, 0, p.id, null, [p.tn]) >= p.tn) return;
          _.say(g, _.nm(g, id) + " 看守「" + n + "」，受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害");
          _.autoDmg(g, id, p.kind || "ment", p.dmg || 1);
        });
      });
    },
    done: function (g, p) { return p.n >= p.max; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return "「" + n + "」：每輪結束時，" + names(g, p.sites) + (p.sites.length > 1 ? "每一處都" : "") + "要有" + _.sideN(g, p.guard) + "看守（公開的背叛者也在那裡時，看守人數必須多於對方）。無人看守就記 1 次，累計 " + p.max + " 次，" + _.sideN(g, p.side) + "即達成此條件（現在 " + p.n + " 次）。" +
        (p.stat ? "負責看守的人每輪結束時進行" + ck(g, p.stat, p.tn) + "，失敗者受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害。" : "");
    },
    hint: function (g, p, pid) {
      if (!isSide(g, pid, p.guard)) return g.scn.open && g.P[pid].side === "T" ? p.sites.map(function (u) { return { u: u, w: 5, stay: true }; }) : [];
      // 電腦玩家：檢定屬性最高的人去顧，一人顧一處
      var mates = _.members(g, p.guard).filter(function (id) { return _.inPlay(g, id); });
      if (p.stat) mates.sort(function (a, b) { return g.P[b].st[p.stat] - g.P[a].st[p.stat]; });
      if (mates.length <= p.sites.length) return []; // 人手不夠分的時候不顧了，全力把事情做完
      var i = mates.indexOf(pid), out = i < p.sites.length ? [{ u: p.sites[i], w: 12, stay: true }] : [];
      // 背叛者站在那裡時，多派一個人回去（不是全部的人，其他人繼續做事）
      if (i === p.sites.length && g.scn.open) p.sites.forEach(function (u) {
        if (!out.length && _.here(g, u).some(function (id) { return g.P[id].side === "T"; })) out.push({ u: u, w: 8, stay: true });
      });
      return out;
    },
    view: function (g, p) { return { sites: p.sites, n: p.n, max: p.max }; },
  };

  // ── 鐘聲：每隔幾輪響一次，響的時候不在指定地點的人受傷（大家得定時回去避一避，中間的空檔才能做事） ──
  PARTS.curfew = {
    n: "鐘聲",
    setup: function (g, p) { p.sites = pickTiles(g, p.where, p.count || 1); },
    hit: function (g, p, id) { return p.hits === "all" || g.P[id].side === (p.hits || "H"); },
    round: function (g, p) {
      if (g.hr % p.every) return;
      var self = this, n = skin(g, p).n || this.n;
      _.emit(g, { t: "part", id: p.id, op: "toll" }); _.say(g, "「" + n + "」響了");
      _.living(g).forEach(function (id) {
        if (!self.hit(g, p, id) || p.sites.indexOf(g.P[id].pos) >= 0) return;
        _.say(g, _.nm(g, id) + " 不在指定的地點，受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害");
        _.autoDmg(g, id, p.kind || "ment", p.dmg || 1);
      });
    },
    done: function () { return false; },
    rule: function (g, p) {
      return "「" + (skin(g, p).n || this.n) + "」：每 " + p.every + " 輪結束時響一次。響的時候，不在" + names(g, p.sites) + "的" + (p.hits === "all" ? "每個人" : _.sideN(g, p.hits || "H")) + "受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害。";
    },
    hint: function (g, p, pid) {
      if (!this.hit(g, p, pid)) return [];
      var left = (p.every - (g.hr % p.every)) % p.every; // 0：這一輪結束就響
      if (left > 1) return [];
      var pa = _.paths(g, g.P[pid].pos), best = null;
      p.sites.forEach(function (u) { if (pa.dist[u] !== undefined && (best === null || pa.dist[u] < pa.dist[best])) best = u; });
      if (best === null || (left === 1 && pa.dist[best] <= 3)) return [];
      return [{ u: best, w: left === 0 ? 13 : 7, stay: true }];
    },
    view: function (g, p) { return { sites: p.sites, every: p.every, left: (p.every - (g.hr % p.every)) % p.every }; },
  };

  // ── 潮汐：每一輪輪到一個區域，一輪結束時待在那個區域的人要檢定、失敗受傷，但不論成敗下一次檢定多擲骰；然後換下一個區域 ──
  PARTS.tide = {
    n: "潮汐",
    setup: function (g, p) { p.zs = Object.keys(_.PK(g).zones); p.at = _.ri(g, p.zs.length); },
    round: function (g, p) {
      var z = p.zs[p.at], n = skin(g, p).n || this.n, Z = _.PK(g).zones;
      _.living(g).forEach(function (id) {
        var P = g.P[id]; if (g.tiles[P.pos].z !== z) return;
        if ((p.hits === "all" || P.side === (p.hits || "H")) && _.check(g, id, p.stat, 0, p.id, null, [p.tn]) < p.tn) {
          _.say(g, _.nm(g, id) + " 被「" + n + "」沖到，受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "phys"] + "傷害");
          _.autoDmg(g, id, p.kind || "phys", p.dmg || 1);
        }
        if (p.boon && _.inPlay(g, id)) P.mods.push({ stat: "any", dice: p.boon, uses: 1 });
      });
      p.at = (p.at + 1) % p.zs.length;
      _.emit(g, { t: "part", id: p.id, op: "tide", z: p.zs[p.at] }); _.say(g, "「" + n + "」移到" + Z[p.zs[p.at]]);
    },
    done: function () { return false; },
    rule: function (g, p) {
      var Z = _.PK(g).zones;
      return "「" + (skin(g, p).n || this.n) + "」：目前位於" + Z[p.zs[p.at]] + "，每輪結束後移到下一個區域（順序：" + p.zs.map(function (z) { return Z[z]; }).join("→") + "）。一輪結束時，待在那個區域的" + (p.hits === "all" ? "每個人" : _.sideN(g, p.hits || "H")) + "進行" + ck(g, p.stat, p.tn) + "，失敗者受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "phys"] + "傷害。" + (p.boon ? "當時在該區域的所有人，下次檢定多擲 " + p.boon + " 顆骰子。" : "");
    },
    hint: function () { return []; },
    view: function (g, p) { return { z: p.zs[p.at], order: p.zs }; },
  };

  // ── 警報：一個只會被做事失敗（零件 task 的 alarm 欄位）推高的數字，升到上限，這個零件所屬的那一方條件達成；可以到指定地點把它降下來，對手可以去把它推高 ──
  PARTS.alarm = {
    n: "警報",
    setup: function (g, p) { p.sites = pickTiles(g, p.where, p.count || 1); p.n = 0; },
    bump: function (g, p, k) {
      p.n = Math.max(0, Math.min(p.max, p.n + k));
      _.emit(g, { t: "part", id: p.id, op: "alarm", n: p.n }); _.say(g, "「" + (skin(g, p).n || this.n) + "」" + (k > 0 ? "上升" : "下降") + "到 " + p.n + "／" + p.max);
    },
    acts: function (g, p, pid, off) {
      var P = g.P[pid]; if (off || !P.alive || P.did[p.id] || p.sites.indexOf(P.pos) < 0) return [];
      if (isSide(g, pid, p.guard)) return p.n > 0 ? [{ op: "reset" }] : [];
      return p.open && g.scn.open && P.side === "T" && p.n < p.max ? [{ op: "trip" }] : [];
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], n = skin(g, p).n || this.n; P.did[p.id] = 1;
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + (d.op === "reset" ? " 沒能解除" : " 沒能觸動") + "「" + n + "」"); return; }
      this.bump(g, p, d.op === "reset" ? -(p.amt || 1) : 1);
    },
    done: function (g, p) { return p.n >= p.max; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return "「" + n + "」：目前 " + p.n + "／" + p.max + "，升到 " + p.max + " 時，" + _.sideN(g, p.side) + "即達成此條件。" + _.sideN(g, p.guard) + "在" + names(g, p.sites) + "通過" + ck(g, p.stat, p.tn) + "可以讓它下降 " + (p.amt || 1) + "（每人每回合限 1 次）。" + (p.open ? "公開的背叛者在同一地點通過檢定，可以讓它上升 1。" : "");
    },
    hint: function (g, p, pid) {
      if (isSide(g, pid, p.guard)) return p.n >= p.max - 2 && p.n > 0 ? p.sites.map(function (u) { return { u: u, w: 11, op: "reset" }; }) : [];
      return p.open && g.scn.open && g.P[pid].side === "T" ? p.sites.map(function (u) { return { u: u, w: 6, op: "trip" }; }) : [];
    },
    view: function (g, p) { return { n: p.n, max: p.max, sites: p.sites }; },
  };

  // ── 燭火：守方每個人各有一支，每一輪結束短一截；燒完之後每一輪結束都會受傷。到指定地點可以重新點亮；公開的背叛者通過檢定，可以吹熄同一塊板塊上一個人的燭火
  //    start 可以燒幾輪、where／count 可以點亮的地點、kind／dmg 燒完之後每輪的傷害、guard 守方（預設探險隊）、open 背叛者公開後可以吹熄（stat、tn）
  PARTS.candle = {
    n: "燭火",
    setup: function (g, p) { p.sites = pickTiles(g, p.where, p.count || 2); p.lit = {}; _.members(g, p.guard || "H").forEach(function (id) { p.lit[id] = p.start; }); },
    left: function (p, id) { return p.lit[id] === undefined ? p.start : p.lit[id]; },
    acts: function (g, p, pid, off) {
      var P = g.P[pid], out = [], self = this; if (off || !P.alive || P.did[p.id]) return out;
      if (isSide(g, pid, p.guard || "H")) { if (p.sites.indexOf(P.pos) >= 0 && this.left(p, pid) < p.start) out.push({ op: "light" }); }
      else if (p.open && g.scn.open && P.side === "T") _.here(g, P.pos, pid).forEach(function (o) { if (g.P[o].alive && isSide(g, o, p.guard || "H") && self.left(p, o) > 0) out.push({ op: "snuff", t: o }); });
      return out;
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], n = skin(g, p).n || this.n; P.did[p.id] = 1;
      if (d.op === "light") { p.lit[pid] = p.start; _.emit(g, { t: "part", id: p.id, pid: pid, op: "light" }); _.say(g, _.nm(g, pid) + " 重新點亮「" + n + "」（可以燒 " + p.start + " 輪）"); return; }
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 沒能吹熄 " + _.nm(g, d.t) + " 的「" + n + "」"); return; }
      p.lit[d.t] = 0; _.emit(g, { t: "part", id: p.id, pid: pid, op: "snuff", to: d.t }); _.say(g, _.nm(g, pid) + " 吹熄了 " + _.nm(g, d.t) + " 的「" + n + "」");
    },
    round: function (g, p) {
      var self = this, n = skin(g, p).n || this.n;
      _.living(g).forEach(function (id) {
        if (!g.P[id].alive || !isSide(g, id, p.guard || "H")) return;
        var k = self.left(p, id);
        if (k > 0) { p.lit[id] = k - 1; if (k === 1) _.say(g, _.nm(g, id) + " 的「" + n + "」燒完了"); return; }
        _.say(g, _.nm(g, id) + " 沒有「" + n + "」，受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害");
        _.autoDmg(g, id, p.kind || "ment", p.dmg || 1);
      });
    },
    done: function () { return false; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return "「" + n + "」：" + _.sideN(g, p.guard || "H") + "每人各有一份，可以撐 " + p.start + " 輪，每輪結束時減少 1。耗盡後，每輪結束時受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害。在" + names(g, p.sites) + "可以補滿（每人每回合限 1 次）。" + (p.open ? "公開的背叛者通過" + ck(g, p.stat, p.tn) + "，可以讓同一塊板塊上一名玩家的「" + n + "」立即耗盡。" : "");
    },
    hint: function (g, p, pid) {
      var P = g.P[pid], self = this;
      if (isSide(g, pid, p.guard || "H")) {
        var k = this.left(p, pid); if (k > 2) return [];
        var pa = _.paths(g, P.pos), best = null;
        p.sites.forEach(function (u) { if (pa.dist[u] !== undefined && (best === null || pa.dist[u] < pa.dist[best])) best = u; });
        return best === null ? [] : [{ u: best, w: k === 0 ? 13 : k === 1 ? 10 : 6, op: "light" }];
      }
      if (!(p.open && g.scn.open && P.side === "T")) return [];
      return _.living(g).filter(function (o) { return o !== pid && g.P[o].alive && isSide(g, o, p.guard || "H") && self.left(p, o) > 0; }).map(function (o) { return { u: g.P[o].pos, w: 5, op: "snuff" }; });
    },
    view: function (g, p) { return { sites: p.sites, start: p.start, dmg: p.dmg || 1, lit: _.clone(p.lit) }; },
  };

  // ── 聚光燈：每一輪結束時照在守方的一個人身上，他要進行檢定；同一塊板塊上每有一位同伴多擲 1 顆骰子（最多 2 顆），公開的背叛者也在那裡就少擲 1 顆。
  //    失敗受傷，通過的話下一次檢定多擲 1 顆。之後照到下一個人。stat、tn 檢定；kind、dmg 失敗的傷害；guard 守方（預設探險隊）；open 背叛者公開後會干擾
  PARTS.spot = {
    n: "聚光燈",
    live: function (g, p) { return g.order.filter(function (id) { return _.inPlay(g, id) && g.P[id].alive && isSide(g, id, p.guard || "H"); }); },
    setup: function (g, p) { var L = this.live(g, p); p.at = L.length ? L[_.ri(g, L.length)] : null; },
    next: function (g, p) {
      var L = this.live(g, p); if (!L.length) { p.at = null; return; }
      var i = g.order.indexOf(p.at);
      for (var k = 1; k <= g.order.length; k++) { var id = g.order[(i + k) % g.order.length]; if (L.indexOf(id) >= 0) { p.at = id; return; } }
    },
    round: function (g, p) {
      var L = this.live(g, p), n = skin(g, p).n || this.n;
      if (L.indexOf(p.at) < 0) this.next(g, p);
      if (!p.at) return;
      var id = p.at, P = g.P[id], mates = _.here(g, P.pos, id).filter(function (o) { return L.indexOf(o) >= 0; }).length;
      var foe = p.open && g.scn.open && _.here(g, P.pos, id).some(function (o) { return g.P[o].alive && g.P[o].side === "T"; });
      _.emit(g, { t: "part", id: p.id, pid: id, op: "spot" });
      _.say(g, "「" + n + "」照在 " + _.nm(g, id) + " 身上" + (mates ? "，身邊有 " + mates + " 位同伴" : "") + (foe ? "，背叛者也在旁邊" : ""));
      if (_.check(g, id, p.stat, Math.min(2, mates) - (foe ? 1 : 0), p.id, null, [p.tn]) < p.tn) {
        _.say(g, _.nm(g, id) + " 沒有撐住，受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害"); _.autoDmg(g, id, p.kind || "ment", p.dmg || 1);
      } else if (P.alive) { P.mods.push({ stat: "any", dice: 1, uses: 1 }); _.say(g, _.nm(g, id) + " 撐住了，下一次檢定多擲 1 顆骰子"); }
      this.next(g, p);
    },
    done: function () { return false; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return "「" + n + "」：每輪結束時，會照向" + _.sideN(g, p.guard || "H") + "的其中一人" + (p.at ? "（下一位是 " + _.nm(g, p.at) + "）" : "") + "。被照到的人要進行" + ck(g, p.stat, p.tn) + "，同一塊板塊上每多一位同伴，就多擲 1 顆骰子（最多 2 顆）。檢定失敗會受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害。若通過，下次檢定多擲 1 顆骰子。接著輪到下一位。" + (p.open ? "公開的背叛者和他在同一塊板塊時，少擲 1 顆骰子。" : "");
    },
    view: function (g, p) { return { at: p.at, stat: p.stat, tn: p.tn, dmg: p.dmg || 1 }; },
  };

  // ── 積沙：每隔 every 輪，另一個零件（of，要是 task 或 seal）還沒做完的地點之中有一處會被埋住；被埋住的地方不能進行那個零件的行動，守方要先通過檢定把它挖開。
  //    加上 open 之後，公開的背叛者站在那些地點、通過檢定，可以直接把它埋住。stat、tn 是挖開和埋住用的檢定
  PARTS.drift = {
    n: "積沙",
    setup: function (g, p) { p.bur = {}; },
    targets: function (g, p) {
      var q = _.part(g, p.of), X = OM.PARTS[q.part]; if (X.fill) X.fill(g, q);
      return (q.sites || []).filter(function (s) { return q.part === "seal" ? !s.on : s.n < q.k; }).map(function (s) { return s.u; });
    },
    block: function (g, p, pt, pid, o) { return pt.id === p.of && !!p.bur[g.P[pid].pos] && (o.op === "try" || o.op === "turn"); },
    acts: function (g, p, pid, off) {
      var P = g.P[pid]; if (off || !P.alive || P.did[p.id]) return [];
      if (isSide(g, pid, p.guard || "H")) return p.bur[P.pos] ? [{ op: "dig" }] : [];
      return p.open && g.scn.open && P.side === "T" && !p.bur[P.pos] && this.targets(g, p).indexOf(P.pos) >= 0 ? [{ op: "bury" }] : [];
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], n = skin(g, p).n || this.n; P.did[p.id] = 1;
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + (d.op === "dig" ? " 沒能清開「" : " 沒能弄出「") + n + "」"); return; }
      if (d.op === "dig") { delete p.bur[P.pos]; _.say(g, _.nm(g, pid) + " 清開了「" + _.tname(g, P.pos) + "」的" + n); }
      else { p.bur[P.pos] = 1; _.say(g, _.nm(g, pid) + " 用" + n + "封住了「" + _.tname(g, P.pos) + "」"); }
      _.emit(g, { t: "part", id: p.id, pid: pid, op: d.op, u: P.pos });
    },
    round: function (g, p) {
      if (g.hr % (p.every || 2)) return;
      var L = this.targets(g, p).filter(function (u) { return !p.bur[u]; }); if (!L.length) return;
      var u = L[_.ri(g, L.length)]; p.bur[u] = 1;
      _.emit(g, { t: "part", id: p.id, op: "drift", u: u }); _.say(g, "「" + _.tname(g, u) + "」被" + (skin(g, p).n || this.n) + "封住了");
    },
    done: function () { return false; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n, q = _.part(g, p.of), qn = _.PK(g).skins[(g.scn.skin || {})[q.id]];
      return "「" + n + "」：每 " + (p.every || 2) + " 輪結束時，尚未完成" + (qn ? "「" + qn.n + "」" : "目標") + "的地點中，會有一處遭到封鎖。地點一旦封鎖，就不能執行當地的行動，" + _.sideN(g, p.guard || "H") + "要先在那裡通過" + ck(g, p.stat, p.tn) + "解除封鎖（每人每回合限 1 次）。" + (p.open ? "公開的背叛者站在那些地點、通過同樣的檢定，可以直接把它封住。" : "");
    },
    hint: function (g, p, pid) {
      var P = g.P[pid];
      if (isSide(g, pid, p.guard || "H")) return Object.keys(p.bur).map(function (u) { return { u: u, w: 10, op: "dig" }; });
      if (!(p.open && g.scn.open && P.side === "T")) return [];
      return this.targets(g, p).filter(function (u) { return !p.bur[u]; }).map(function (u) { return { u: u, w: 5, op: "bury" }; });
    },
    view: function (g, p) { return { sites: Object.keys(p.bur), every: p.every || 2, left: ((p.every || 2) - (g.hr % (p.every || 2))) % (p.every || 2) }; },
  };

  // ── 以物易物：在另一個零件（of，要是 task）還沒做完的地點，守方可以交出 1 件物品，不用檢定，直接算完成 1 次（每人每回合限 1 次）。
  //    加上 open 之後，公開的背叛者通過檢定（stat、tn），可以拿走同一塊板塊上一個人的 1 件物品
  PARTS.barter = {
    n: "以物易物",
    site: function (g, p, u) { var q = _.part(g, p.of), X = OM.PARTS[q.part]; if (X.fill) X.fill(g, q); return X.site(q, u); },
    acts: function (g, p, pid, off) {
      var P = g.P[pid], out = []; if (off || !P.alive || P.did[p.id]) return out;
      if (isSide(g, pid, p.guard || "H")) { if (this.site(g, p, P.pos)) P.items.filter(function (c, i, a) { return a.indexOf(c) === i; }).forEach(function (c) { out.push({ op: "trade", card: c }); }); }
      else if (p.open && g.scn.open && P.side === "T") _.here(g, P.pos, pid).forEach(function (o) { if (g.P[o].alive && isSide(g, o, p.guard || "H") && g.P[o].items.length) out.push({ op: "snatch", t: o }); });
      return out;
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], n = skin(g, p).n || this.n, K = _.PK(g); P.did[p.id] = 1;
      if (d.op === "trade") {
        var s = this.site(g, p, P.pos), q = _.part(g, p.of), qn = skin(g, q).n || OM.PARTS[q.part].n;
        P.items.splice(P.items.indexOf(d.card), 1); s.n++;
        _.emit(g, { t: "part", id: p.id, pid: pid, op: "trade" }); _.say(g, _.nm(g, pid) + " 交出「" + K.items[d.card].n + "」，在「" + _.tname(g, s.u) + "」換到一次" + qn + "（" + s.n + "／" + q.k + "）"); return;
      }
      var T = g.P[d.t];
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 沒能拿走 " + _.nm(g, d.t) + " 的物品"); return; }
      var c = T.items[_.ri(g, T.items.length)]; T.items.splice(T.items.indexOf(c), 1); P.items.push(c);
      _.emit(g, { t: "part", id: p.id, pid: pid, op: "snatch", to: d.t }); _.say(g, _.nm(g, pid) + " 拿走了 " + _.nm(g, d.t) + " 的「" + K.items[c].n + "」");
    },
    done: function () { return false; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n, q = _.part(g, p.of), qn = skin(g, q).n || OM.PARTS[q.part].n;
      return "「" + n + "」：" + _.sideN(g, p.guard || "H") + "可在能執行「" + qn + "」的地點交出 1 件物品，不用檢定，直接算完成 1 次（每人每回合限 1 次，和檢定分開算）。" + (p.open ? "公開的背叛者通過" + ck(g, p.stat, p.tn) + "，可以拿走同一塊板塊上一個人的 1 件物品。" : "");
    },
    hint: function (g, p, pid) {
      var P = g.P[pid], q = _.part(g, p.of);
      if (isSide(g, pid, p.guard || "H")) return P.items.length >= 2 ? (q.sites || []).filter(function (s) { return s.n < q.k; }).map(function (s) { return { u: s.u, w: 8, op: "trade" }; }) : [];
      if (!(p.open && g.scn.open && P.side === "T")) return [];
      return _.living(g).filter(function (o) { return o !== pid && g.P[o].alive && isSide(g, o, p.guard || "H") && g.P[o].items.length; }).map(function (o) { return { u: g.P[o].pos, w: 5, op: "snatch" }; });
    },
    view: function (g, p) { return { of: p.of }; },
  };

  // ── 換場：每 every 輪結束時，還在場上、還能行動的人交換位置——每個人換到座位順序下一位所在的板塊（夢裡場景一跳，人就站在別人剛才的地方）。
  //    每個人每回合可以進行一次檢定（stat、tn）站穩；站穩的人下一次換場留在原地，不參加交換。of 是電腦玩家用來判斷「現在站的地方要不要留下來」的零件
  PARTS.swap = {
    n: "換場",
    setup: function (g, p) { p.fix = {}; },
    left: function (g, p) { var e = p.every || 2; return (e - (g.hr % e)) % e; },
    acts: function (g, p, pid, off) { var P = g.P[pid]; return off || !P.alive || P.did[p.id] || p.fix[pid] ? [] : [{ op: "anchor" }]; },
    act: function (g, p, pid, d) {
      var n = skin(g, p).n || this.n; g.P[pid].did[p.id] = 1;
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 沒能站穩"); return; }
      p.fix[pid] = 1; _.emit(g, { t: "part", id: p.id, pid: pid, op: "anchor" }); _.say(g, _.nm(g, pid) + " 站穩了，下一次「" + n + "」會留在原地");
    },
    round: function (g, p) {
      if (g.hr % (p.every || 2)) return;
      var L = g.order.filter(function (id) { return _.inPlay(g, id) && g.P[id].alive && !p.fix[id]; }), n = skin(g, p).n || this.n;
      p.fix = {};
      if (L.length < 2) return;
      var pos = L.map(function (id) { return g.P[id].pos; });
      L.forEach(function (id, i) { g.P[id].pos = pos[(i + 1) % L.length]; });
      _.emit(g, { t: "part", id: p.id, op: "swap" }); _.say(g, "「" + n + "」：沒有站穩的人交換了位置");
    },
    done: function () { return false; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return "「" + n + "」：每 " + (p.every || 2) + " 輪結束時，場上所有還能行動的人都要換位。依座位順序，每人移到下一位玩家所在的板塊。每人每回合可以做一次" + ck(g, p.stat, p.tn) + "。通過就能站穩，下次換位時留在原地。";
    },
    // 電腦玩家：這一輪結束就要換場、自己又站在要做事的地點時，先站穩
    hint: function (g, p, pid) {
      var P = g.P[pid]; if (!p.of || p.fix[pid] || this.left(g, p) !== 0 || !isSide(g, pid, p.guard || "H")) return [];
      var q = _.part(g, p.of), X = OM.PARTS[q.part]; if (X.fill) X.fill(g, q);
      return (q.sites || []).some(function (s) { return s.u === P.pos && s.n < q.k; }) ? [{ u: P.pos, w: 6, op: "anchor", stay: true }] : [];
    },
    view: function (g, p, pid) { return { every: p.every || 2, left: this.left(g, p), fixed: !!p.fix[pid], fix: Object.keys(p.fix) }; },
  };

  // ── 合力：另一個零件（of，要是 task）的行動，同一塊板塊上至少要有 need 位守方的人才能進行（東西太大，一個人做不來）。
  //    守方還能行動的人數不到 need 時，以剩下的人數為準，不會卡死
  PARTS.heave = {
    n: "合力",
    mates: function (g, p) { return _.living(g).filter(function (id) { return g.P[id].alive && isSide(g, id, p.guard || "H"); }); },
    need: function (g, p) { return Math.max(1, Math.min(p.need || 2, this.mates(g, p).length)); },
    count: function (g, p, u) { return this.mates(g, p).filter(function (id) { return g.P[id].pos === u; }).length; },
    targets: function (g, p) { var q = _.part(g, p.of), X = OM.PARTS[q.part]; if (X.fill) X.fill(g, q); return (q.sites || []).filter(function (s) { return s.n < q.k; }).map(function (s) { return s.u; }); },
    block: function (g, p, pt, pid, o) { return pt.id === p.of && o.op === "try" && this.count(g, p, g.P[pid].pos) < this.need(g, p); },
    acts: function () { return []; },
    done: function () { return false; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n, q = _.part(g, p.of), qn = skin(g, q).n || OM.PARTS[q.part].n, k = p.need || 2;
      return "「" + n + "」：執行「" + qn + "」時，同一塊板塊上至少要有 " + k + " 位" + _.sideN(g, p.guard || "H") + "，包括你自己。若" + _.sideN(g, p.guard || "H") + "還能行動的人不足 " + k + " 位，剩下的人全到齊即可。";
    },
    // 電腦玩家：大家往同一個地點集合（還沒做完的第一個地點），人到齊了才做得了
    hint: function (g, p, pid) {
      if (!isSide(g, pid, p.guard || "H")) return [];
      var T = this.targets(g, p); return T.length ? [{ u: T[0], w: 13, stay: true }] : [];
    },
    // here：看的人自己站在還沒做完的地點、人數卻不夠時，現在那裡有幾位（畫面用來說明為什麼做不了）
    view: function (g, p, pid) {
      var T = this.targets(g, p), me = g.P[pid], k = this.need(g, p), c = me && me.alive && isSide(g, pid, p.guard || "H") && T.indexOf(me.pos) >= 0 ? this.count(g, p, me.pos) : null;
      return { of: p.of, need: k, sites: T, here: c !== null && c < k ? c : null };
    },
  };

  // ── 收視率：每一輪都會掉，掉到 0 這個零件所屬的那一方條件達成；做事失敗會讓它上升，也可以到指定地點自願受傷換收視率；公開的背叛者可以去把它壓低 ──
  PARTS.ratings = {
    n: "收視率",
    setup: function (g, p) { p.sites = pickTiles(g, p.where, p.count || 2); p.n = p.start; p.max = p.start + (p.over || 3); },
    bump: function (g, p, k) {
      if (p.n <= 0) return;
      p.n = Math.max(0, Math.min(p.max, p.n + k));
      _.emit(g, { t: "part", id: p.id, op: "rate", n: p.n }); _.say(g, "「" + (skin(g, p).n || this.n) + "」" + (k > 0 ? "上升" : "下降") + "到 " + p.n);
    },
    acts: function (g, p, pid, off) {
      var P = g.P[pid]; if (off || !P.alive || P.did[p.id] || p.sites.indexOf(P.pos) < 0 || p.n <= 0) return [];
      if (isSide(g, pid, p.guard)) return p.n < p.max ? [{ op: "stunt" }] : [];
      return p.open && g.scn.open && P.side === "T" ? [{ op: "block" }] : [];
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], n = skin(g, p).n || this.n; P.did[p.id] = 1;
      if (d.op === "stunt") {
        _.say(g, _.nm(g, pid) + " 在鏡頭前作效果，受到 1 點" + _.KIND_N[p.kind || "phys"] + "傷害");
        _.autoDmg(g, pid, p.kind || "phys", 1); this.bump(g, p, p.amt); return;
      }
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 沒能壓低「" + n + "」"); return; }
      this.bump(g, p, -p.amt);
    },
    round: function (g, p) { if (p.n > 0) this.bump(g, p, -(p.use || 1)); },
    done: function (g, p) { return p.n <= 0; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return "「" + n + "」：目前為 " + p.n + "（上限 " + p.max + "），每輪結束時減少 " + (p.use || 1) + "，降到 0 時，" + _.sideN(g, p.side) + "即達成此條件。" + _.sideN(g, p.guard) + "在" + names(g, p.sites) + "可以作效果：自己受到 1 點" + _.KIND_N[p.kind || "phys"] + "傷害，讓它上升 " + p.amt + "（每人每回合限 1 次）。" + (p.open ? "公開的背叛者在同一地點通過" + ck(g, p.stat, p.tn) + "，可以讓它下降 " + p.amt + "。" : "");
    },
    hint: function (g, p, pid) {
      var P = g.P[pid];
      if (isSide(g, pid, p.guard)) {
        var hp = P.st.m + P.st.s + P.st.k + P.st.w;
        return p.n <= (p.use || 1) * 2 && hp >= 9 ? p.sites.map(function (u) { return { u: u, w: 12, op: "stunt" }; }) : [];
      }
      return p.open && g.scn.open && P.side === "T" ? p.sites.map(function (u) { return { u: u, w: 6, op: "block" }; }) : [];
    },
    view: function (g, p) { return { n: p.n, max: p.max, use: p.use || 1, sites: p.sites }; },
  };

  // ── 共用存量：全隊共用一個數字（氧氣、電力），每一輪會消耗，歸零後每輪受傷；可以到補給點補充，對手可以去放掉 ──
  PARTS.supply = {
    n: "存量",
    setup: function (g, p) { p.sites = pickTiles(g, p.where, p.count || 2); p.pool = p.start; p.max = p.start + (p.over || 2); },
    acts: function (g, p, pid, off) {
      var P = g.P[pid]; if (off || !P.alive || P.did[p.id] || p.sites.indexOf(P.pos) < 0) return [];
      if (isSide(g, pid, p.side)) return p.pool < p.max ? [{ op: "refill" }] : [];
      return p.open && g.scn.open && p.pool > 0 ? [{ op: "vent" }] : [];
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], n = skin(g, p).n || this.n; P.did[p.id] = 1;
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + (d.op === "refill" ? " 沒能補充" : " 沒能放掉") + "「" + n + "」"); return; }
      p.pool = d.op === "refill" ? Math.min(p.max, p.pool + p.amt) : Math.max(0, p.pool - p.amt);
      _.emit(g, { t: "part", id: p.id, pid: pid, op: d.op, pool: p.pool });
      _.say(g, _.nm(g, pid) + (d.op === "refill" ? " 補充了" : " 放掉了") + "「" + n + "」（剩 " + p.pool + "）");
    },
    round: function (g, p) {
      var n = skin(g, p).n || this.n;
      p.pool = Math.max(0, p.pool - (p.use || 1));
      if (p.pool > 0) return;
      _.say(g, "「" + n + "」歸零：" + _.sideN(g, p.side) + "每個人受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "phys"] + "傷害");
      _.members(g, p.side).forEach(function (id) { if (_.inPlay(g, id)) _.autoDmg(g, id, p.kind || "phys", p.dmg || 1); });
    },
    done: function () { return false; },
    rule: function (g, p) {
      var n = skin(g, p).n || this.n;
      return "「" + n + "」：全隊共用，目前為 " + p.pool + "（上限 " + p.max + "），每輪結束時減少 " + (p.use || 1) + "。歸零之後，每輪結束時" + _.sideN(g, p.side) + "每個人受到 " + (p.dmg || 1) + " 點" + _.KIND_N[p.kind || "phys"] + "傷害。在" + names(g, p.sites) + "通過" + ck(g, p.stat, p.tn) + "可以補充 " + p.amt + "（每人每回合限 1 次）。" + (p.open ? "對手在同一地點通過檢定，可以放掉 " + p.amt + "。" : "");
    },
    hint: function (g, p, pid) {
      if (isSide(g, pid, p.side)) return p.pool <= (p.low || 2) ? p.sites.map(function (u) { return { u: u, w: 11, op: "refill" }; }) : [];
      return p.open && g.scn.open && p.pool > 0 ? p.sites.map(function (u) { return { u: u, w: 5, op: "vent" }; }) : [];
    },
    view: function (g, p) { return { pool: p.pool, max: p.max, sites: p.sites, use: p.use || 1 }; },
  };

  // ── 佔領：一輪結束時有足夠的人停在指定板塊，累計幾輪 ──
  PARTS.hold = {
    n: "守住",
    // multi：同時要守好幾處，每一處都要有人（例如同時拉下幾個電閘）
    setup: function (g, p) { if (p.multi > 1) { p.list = pickTiles(g, p.where, p.multi); p.site = p.list[0]; } else p.site = pickTiles(g, p.where, 1)[0]; p.n = 0; },
    count: function (g, p, u) { return _.here(g, u).filter(function (id) { return isSide(g, id, p.side); }).length; },
    round: function (g, p) {
      var self = this;
      if (p.list) {
        if (p.list.every(function (u) { return self.count(g, p, u) >= p.k; })) { p.n++; _.say(g, _.sideN(g, p.side) + "同時守住了 " + p.list.length + " 個地點（" + p.n + "／" + p.rounds + "）"); }
        return;
      }
      var c = this.count(g, p, p.site);
      if (c >= p.k) { p.n++; _.say(g, _.sideN(g, p.side) + "守住了「" + _.tname(g, p.site) + "」（" + p.n + "／" + p.rounds + "）"); }
      // roam：每一輪結束就換地點，新的地點馬上公布
      if (p.roam && p.n < p.rounds) {
        var was = p.site, all = Object.keys(g.tiles).filter(function (u) { return u !== was; });
        var pa = _.paths(g, was), lo = p.far || 2, near = all.filter(function (u) { return pa.dist[u] !== undefined && pa.dist[u] >= lo && pa.dist[u] <= lo + 3; });
        if (!near.length) near = all.filter(function (u) { return pa.dist[u] !== undefined && pa.dist[u] >= 2; });
        var pool = near.length ? near : all;
        p.site = pool[_.ri(g, pool.length)];
        _.emit(g, { t: "part", id: p.id, op: "roam", u: p.site }); _.say(g, "下一個地點：「" + _.tname(g, p.site) + "」");
      }
    },
    done: function (g, p) { return p.n >= p.rounds; },
    rule: function (g, p) {
      if (p.list) return "「" + (skin(g, p).n || this.n) + "」：每輪結束時，" + names(g, p.list) + "各處都至少有 " + p.k + " 名成員在場才算一輪。累計 " + p.rounds + " 輪即可，不必連續。";
      if (p.roam) return "「" + (skin(g, p).n || this.n) + "」：每輪結束時，至少有 " + p.k + " 名成員留在指定板塊（目前是" + names(g, [p.site]) + "）才算一輪，需累計 " + p.rounds + " 輪。每輪結束後，系統會立即公布下一塊指定板塊，距離原處至少 " + (p.far || 2) + " 步。";
      return "每輪結束時，至少有 " + p.k + " 名成員留在" + names(g, [p.site]) + "才算一輪。累計 " + p.rounds + " 輪即可，不必連續。";
    },
    hint: function (g, p, pid) {
      if (!isSide(g, pid, p.side)) return g.scn.open && g.P[pid].side === "T" ? [{ u: p.site, w: 4 }] : [];
      if (!p.list) return [{ u: p.site, w: 10, stay: true }];
      // 電腦玩家：照順序一人顧一處，多的人再從頭排
      var mates = _.members(g, p.side).filter(function (id) { return _.inPlay(g, id); });
      return [{ u: p.list[mates.indexOf(pid) % p.list.length], w: 10, stay: true }];
    },
    view: function (g, p) { return { site: p.site, sites: p.list || null, n: p.n, rounds: p.rounds, k: p.k }; },
  };

  // ── 機關順序：要照正確順序啟動幾處機關，順序只有解讀成功的人看得到 ──
  PARTS.seal = {
    n: "機關",
    setup: function (g, p) {
      p.sites = pickTiles(g, p.where, p.count).map(function (u) { return { u: u, on: false }; });
      p.rune = pickTiles(g, p.runeAt || { near: true }, 1)[0];
      p.order = _.shuf(g, p.sites.map(function (s, i) { return i; }));
      p.next = 0; p.knows = {};
    },
    idx: function (p, u) { for (var i = 0; i < p.sites.length; i++) if (p.sites[i].u === u) return i; return -1; },
    acts: function (g, p, pid, off) {
      var P = g.P[pid], out = []; if (off || !P.alive || !isSide(g, pid, p.side)) return out;
      if (P.pos === p.rune && !p.knows[pid] && !P.did[p.id + ":read"]) out.push({ op: "read" });
      var i = this.idx(p, P.pos); if (i >= 0 && !p.sites[i].on && !P.did[p.id]) out.push({ op: "turn" });
      return out;
    },
    act: function (g, p, pid, d) {
      var P = g.P[pid], n = skin(g, p).n || this.n;
      if (d.op === "read") {
        P.did[p.id + ":read"] = 1;
        if (_.check(g, pid, "k", 0, p.id, null, [p.dtn]) < p.dtn) { _.say(g, _.nm(g, pid) + " 沒能解讀出順序"); return; }
        p.knows[pid] = 1;
        _.emit(g, { t: "secret", id: p.id }, [pid]);
        _.say(g, "你解讀出順序：" + p.order.map(function (i) { return "「" + _.tname(g, p.sites[i].u) + "」"; }).join(" → "), [pid]);
        _.say(g, _.nm(g, pid) + " 解讀出" + n + "的順序");
        return;
      }
      P.did[p.id] = 1;
      var i = this.idx(p, P.pos);
      if (i !== p.order[p.next]) {
        p.sites.forEach(function (s) { s.on = false; }); p.next = 0;
        _.emit(g, { t: "part", id: p.id, pid: pid, op: "turn", ok: false }); _.say(g, _.nm(g, pid) + " 啟動的順序錯誤，全部" + n + "復位");
        _.push(g, pid, [{ dmg: p.kind || "ment", n: p.pen || 1 }]);
        return;
      }
      if (_.check(g, pid, p.stat, 0, p.id, null, [p.tn]) < p.tn) { _.say(g, _.nm(g, pid) + " 沒能啟動" + n); return; }
      p.sites[i].on = true; p.next++;
      _.emit(g, { t: "part", id: p.id, pid: pid, op: "turn", ok: true }); _.say(g, _.nm(g, pid) + " 啟動了「" + _.tname(g, p.sites[i].u) + "」的" + n + "（" + p.next + "／" + p.sites.length + "）");
    },
    done: function (g, p) { return p.next >= p.sites.length; },
    rule: function (g, p) {
      return "依正確順序啟動" + names(g, p.sites.map(function (s) { return s.u; })) + "的" + (skin(g, p).n || this.n) + "（" + ck(g, p.stat, p.tn) + "，每人每回合限 1 次）。順序記在" + names(g, [p.rune]) + "：在那裡通過" + ck(g, "k", p.dtn) + "的人才看得到，得由他轉告其他人。順序錯誤時，啟動的人受到 " + (p.pen || 1) + " 點" + _.KIND_N[p.kind || "ment"] + "傷害，所有機關都會重置。";
    },
    hint: function (g, p, pid) {
      if (!isSide(g, pid, p.side)) return g.scn.open && g.P[pid].side === "T" && p.next < p.sites.length ? [{ u: p.sites[p.order[p.next]].u, w: 3 }] : [];
      var known = _.members(g, p.side).some(function (id) { return p.knows[id]; });
      if (!known) return [{ u: p.rune, w: 10, op: "read" }];
      return p.next < p.sites.length ? [{ u: p.sites[p.order[p.next]].u, w: 10, op: "turn" }] : [];
    },
    view: function (g, p, pid) {
      return { sites: p.sites, rune: p.rune, next: p.next, order: p.knows[pid] || g.phase === "over" ? p.order.map(function (i) { return p.sites[i].u; }) : null, knows: Object.keys(p.knows) };
    },
  };

  if (typeof module !== "undefined") module.exports = OM;
})(typeof MK_OMEN !== "undefined" ? MK_OMEN : require("../omen.js"));
