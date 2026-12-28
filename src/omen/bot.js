// 異變奇談：電腦玩家
// 用在兩個地方：房間裡補位的電腦，以及 tools/omen_sim.js、tools/omen_gen.js 模擬對局來驗證劇本。
// 電腦不看別人的秘密：只用自己看得到的資料（自己的陣營、公開的地圖和標記、零件給自己這一方的提示）。
// OM.bot(g, pid) 回傳這個人現在要做的一個動作。
(function (OM) {
  "use strict";
  var _ = OM._;

  function hints(g, pid) {
    var out = [], p = g.P[pid], s = g.scn;
    if (s) s.parts.forEach(function (pt) {
      var X = OM.PARTS[pt.part]; if (!X.hint || !_.partOn(g, pt)) return;
      X.hint(g, pt, pid).forEach(function (h) { h.id = pt.id; out.push(h); });
    });
    var busy = out.some(function (h) { return h.w >= 7; });
    // 探索：還有沒翻開的出口的板塊
    var ew = g.phase === "explore" ? 6 : busy ? 0.6 : 4;
    for (var u in g.tiles) {
      var t = g.tiles[u];
      if (_.exits(g, t).some(function (e) { return !e.to; })) out.push({ u: u, w: ew, explore: true });
      if (t.loot.length) out.push({ u: u, w: 4 });
    }
    // 追擊已知的敵人
    if (s && g.phase === "haunt") _.living(g).forEach(function (o) {
      if (o === pid) return;
      var w = foe(g, pid, o); if (w > 0) out.push({ u: g.P[o].pos, w: w, foe: o });
    });
    return out;
  }
  function might(g, pid) { return g.P[pid].st.m + _.passive(g, pid, "atk") + _.passive(g, pid, "check", "m"); }
  function toks(g, pid) { var n = 0, t = g.P[pid].toks; for (var k in t) n += t[k]; return n; }
  // 要不要主動去打這個人：回傳想打的程度（0＝不打）
  function foe(g, pid, o) {
    var s = g.scn, me = g.P[pid], it = g.P[o];
    if (s.kind === "ffa") return toks(g, o) > 0 && might(g, pid) > it.st.m ? 5 : 0;
    if (s.kind === "hidden" && !s.open) return 0;
    if (me.side === it.side) return 0;
    if (me.side === "T") return 8;
    return might(g, pid) >= it.st.m + 1 ? 5 : 0;
  }
  function wantHit(g, pid, t) {
    var me = g.P[pid];
    if (g.mons[t]) {
      var m = g.mons[t];
      if (m.side === me.side) return false;
      return m.mortal ? might(g, pid) >= m.m - 1 : might(g, pid) >= m.m;
    }
    var s = g.scn, it = g.P[t];
    if (s.kind === "ffa") return toks(g, t) > 0 && might(g, pid) >= it.st.m;
    if (s.kind === "hidden" && !s.open) return false;
    if (me.side === it.side) return false;
    return me.side === "T" ? might(g, pid) >= it.st.m - 1 : might(g, pid) >= it.st.m;
  }
  // 會主動來打我、我又打不過的對象在哪裡
  function threats(g, pid) {
    var me = g.P[pid], s = g.scn, out = [], mm = might(g, pid);
    for (var id in g.mons) { var m = g.mons[id]; if (m.hp > 0 && (m.side === "E" || m.side !== me.side) && m.m >= mm) out.push(m.pos); }
    if (s.kind !== "ffa" && (s.open || s.kind !== "hidden")) _.living(g).forEach(function (o) { if (g.P[o].side !== me.side && g.P[o].st.m > mm) out.push(g.P[o].pos); });
    return out;
  }
  function flee(g, pid) {
    var p = g.P[pid], th = threats(g, pid); if (!th.length) return null;
    var maps = th.map(function (u) { return _.paths(g, u).dist; });
    var near = function (u) { var d = 99; maps.forEach(function (m) { if (m[u] !== undefined && m[u] < d) d = m[u]; }); return d; };
    var here = near(p.pos); if (here > 2) return null;
    var best = null, top = here;
    _.exits(g, g.tiles[p.pos]).forEach(function (e) { if (!e.to) return; var d = near(e.to); if (d > top) { top = d; best = e; } });
    return best ? (best.dir ? { a: "move", dir: best.dir } : { a: "move", via: best.via }) : null;
  }
  function pendingAct(g, pid) {
    var pd = g.pending, p = g.P[pid];
    if (pd.t === "dmg") {
      var a = _.KIND[pd.kind], v0 = p.st[a[0]], v1 = p.st[a[1]], x = 0;
      for (var i = 0; i < pd.n; i++) { if (v0 >= v1) { v0--; x++; } else v1--; }
      return { a: "dmg", x: x };
    }
    return { a: "pick", i: _.ri(g, pd.opts.length) };
  }
  function ghostAct(g, pid, acts) {
    var p = g.P[pid], gh = acts.filter(function (a) { return a.a === "ghost"; });
    for (var i = 0; i < gh.length; i++) { var same = g.P[gh[i].t].side === p.side && g.scn.kind !== "ffa"; if ((gh[i].mode === "aid") === same) return gh[i]; }
    if (p.left > 0 && !p.did.ghost) {
      var pa = _.paths(g, p.pos), best = null;
      _.living(g).forEach(function (o) { var d = pa.dist[g.P[o].pos]; if (d !== undefined && d > 0 && (best === null || d < pa.dist[g.P[best].pos])) best = o; });
      if (best) { var ex = _.stepToward(g, p.pos, g.P[best].pos); if (ex) return ex.dir ? { a: "move", dir: ex.dir } : { a: "move", via: ex.via }; }
    }
    return { a: "end" };
  }
  // 隱藏身分時的指認：異響發生時獨自待在那一層的人，累計兩次以上就指認
  function accuse(g, pid, acts) {
    var hp = null; g.scn.parts.forEach(function (pt) { if (pt.part === "hidden") hp = pt; });
    if (!hp || g.scn.open) return null;
    var best = null;
    for (var o in hp.sus) { if (o === pid || hp.cleared[o] || !_.inPlay(g, o)) continue; if (best === null || hp.sus[o] > hp.sus[best]) best = o; }
    if (best === null || hp.sus[best] < 2 || g.P[pid].acc === best) return null;
    return acts.filter(function (a) { return a.a === "part" && a.op === "accuse" && a.t === best; })[0] || null;
  }

  OM.bot = function (g, pid) {
    var acts = OM.actions(g, pid); if (!acts.length) return null;
    if (g.phase === "pick") return g.pick[pid] ? null : acts[Math.floor(Math.random() * acts.length)]; // 選角色：還沒選就隨機挑一個
    var p = g.P[pid];
    if (g.pending) return pendingAct(g, pid);
    if (!p.alive) return ghostAct(g, pid, acts);
    var hs = hints(g, pid), i;
    if (g.scn) { var ac = accuse(g, pid, acts); if (ac) return ac; }
    // 1. 人在目標板塊上，零件的動作可以做就先做
    var best = null, top = 0;
    acts.forEach(function (a) {
      if (a.a !== "part" || a.op === "order" || a.op === "accuse") return;
      hs.forEach(function (h) { if (h.id === a.id && h.u === p.pos && h.op === a.op && h.w > top) { top = h.w; best = a; } });
    });
    if (best) return best;
    // 2. 攻擊
    var atk = acts.filter(function (a) { return a.a === "attack" && wantHit(g, pid, a.t); });
    if (atk.length) return atk[_.ri(g, atk.length)];
    // 3. 撿東西、用掉該用的卡
    for (i = 0; i < acts.length; i++) if (acts[i].a === "loot") return acts[i];
    for (i = 0; i < acts.length; i++) if (acts[i].a === "use") { var c = _.PK(g).items[acts[i].card] || _.PK(g).omens[acts[i].card]; if (c.auto && (!c.when || p.st[c.when[0]] <= c.when[1])) return acts[i]; }
    // 4. 移動：分數 = 想去的程度 ÷ 距離
    if (p.left > 0) {
      var pa = _.paths(g, p.pos), tg = null, ts = 0;
      hs.forEach(function (h) {
        var d = pa.dist[h.u]; if (d === undefined) return;
        if (d === 0 && h.op && !h.explore && !h.stay) return; // 這裡的事這回合已經做過了
        var sc = h.w / (d + 1.2) + _.rnd(g) * 0.05;
        if (sc > ts) { ts = sc; tg = h; }
      });
      // 沒有急事、附近又有打不過的對手時，先拉開距離
      if (g.phase === "haunt" && !hs.some(function (h) { return h.w >= 7 && pa.dist[h.u] !== undefined; })) { var away = flee(g, pid); if (away) return away; }
      if (tg) {
        if (tg.u === p.pos) {
          if (tg.explore) { var un = _.exits(g, g.tiles[p.pos]).filter(function (e) { return !e.to; }); if (un.length) return { a: "move", dir: un[_.ri(g, un.length)].dir }; }
        } else {
          var ex = _.stepToward(g, p.pos, tg.u);
          if (ex) return ex.dir ? { a: "move", dir: ex.dir } : { a: "move", via: ex.via };
        }
      }
    }
    return { a: "end" };
  };

  // 讓電腦把一整局打完（模擬用）。回傳局面；卡住會丟錯誤
  OM.autoplay = function (g, maxSteps) {
    var n = 0;
    while (g.phase !== "over") {
      if (n++ > (maxSteps || 20000)) { var e = new Error("模擬卡住：" + g.phase + " 第 " + g.round + " 輪"); e.stuck = true; throw e; }
      var who = g.pending ? g.pending.pid : g.order[g.turn];
      OM.apply(g, who, OM.bot(g, who) || { a: "end" });
    }
    return g;
  };

  if (typeof module !== "undefined") module.exports = OM;
})(typeof MK_OMEN !== "undefined" ? MK_OMEN : require("../omen.js"));
