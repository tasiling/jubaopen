// 娛樂聚寶盆：異變奇談（代號 omen）——劇本引擎的核心
// 玩法骨架是「一起探索 → 途中出現轉折 → 依劇本對抗或合作」這一類桌遊的公開玩法；
// 場所、角色、卡片、劇本和所有文字都是這裡自己寫的。
//
// 分工：
//   src/omen.js          核心規則：地圖、移動、檢定、卡片效果、轉折、戰鬥、勝負、每個人看得到的資料、房間流程
//   src/omen/parts.js    規則零件：劇本用零件組合出特殊規則（蒐集、儀式、逃脫、追擊、倒數、隱藏身分…）
//   src/omen/bot.js      電腦玩家，也用來模擬對局
//   src/omen/<主題>.js   主題包：場所、角色、卡片、故事線、零件的名稱
//   src/omen/<主題>.scn.js  這個主題的劇本（tools/omen_gen.js 產生，不要手動改數字）
//   src/omen/<主題>.text.js 所有劇情文字（tools/omen_text.js 匯出、匯入）
// 說明文件：dev/omen-engine.md
(function (root, E) {
  "use strict";
  var OM = { packs: {}, scn: {}, PARTS: {} };

  var DIR = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, DKEY = ["N", "E", "S", "W"], OPP = { N: "S", E: "W", S: "N", W: "E" };
  var STATS = ["m", "s", "k", "w"], KIND = { phys: ["m", "s"], ment: ["k", "w"] }, KIND_N = { phys: "身體", ment: "精神" };
  var DRAW = { e: "event", i: "item", o: "omen" };

  function fail(msg) { var e = new Error(msg); e.name = "GameError"; throw e; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // 有哪些主題：等待室要在主題包下載完之前就列得出來，所以另外寫一份（加主題時這裡也要加）。第一個是預設：深夜校園的圖最先做好
  OM.THEMES = [["school", "深夜校園"], ["tomb", "古墓"], ["onsen", "山區溫泉旅館"], ["park", "歇業的遊樂園"], ["deep", "深海研究站"], ["inn", "風雪夜的山中客棧"],
    ["temple", "深山古寺"], ["realm", "仙俠秘境"], ["museum", "閉館後的博物館"], ["studio", "實境節目的攝影棚"], ["abbey", "中世紀修道院"], ["circus", "巡迴馬戲團的冬季營地"], ["caravan", "沙漠裡的商隊驛站"], ["yokai", "妖怪夜市"], ["giant", "巨人的廚房"], ["dream", "夢境"]];

  // ── 主題包、劇本、文字的登記 ──
  OM.pack = function (id, pack) { pack.id = id; pack.text = pack.text || {}; OM.packs[id] = pack; OM.scn[id] = OM.scn[id] || []; return pack; };
  OM.scenarios = function (id, list) { OM.scn[id] = list; };
  // 文字表裡「n.」開頭的代號是名稱：會蓋掉主題包裡原本的名稱（地點、角色、職業、物品、關鍵物、事件、劇本零件的名稱、區域、陣營、故事線、牌種、屬性、主題的一句話介紹）。
  // 這樣名稱和敘述可以放在同一份文字檔裡一起匯出、一起改、一起匯入（tools/omen_text.js）
  var NAME_MAP = { tile: "tiles", ch: "chars", item: "items", omen: "omens", ev: "events", skin: "skins" }, NAME_FLAT = { zone: "zones", side: "sides", thread: "threads", card: "cards", stat: "stats" };
  OM.rename = function (P, key, v) { // key 不含開頭的「n.」；回傳有沒有這個名稱
    var i = key.indexOf("."), kind = key.slice(0, i), id = key.slice(i + 1);
    if (kind === "pack") { if (id !== "tagline") return false; if (v != null) P.tagline = v; return true; }
    if (kind === "job") { if (!P.chars[id]) return false; if (v != null) P.chars[id].job = v; return true; }
    if (NAME_MAP[kind]) { var o = P[NAME_MAP[kind]][id]; if (!o) return false; if (v != null) o.n = v; return true; }
    if (NAME_FLAT[kind]) { var T = P[NAME_FLAT[kind]]; if (!T || T[id] == null) return false; if (v != null) T[id] = v; return true; }
    return false;
  };
  OM.names = function (P) { // 現在所有的名稱，代號 → 名稱（匯出用）
    var out = { "n.pack.tagline": P.tagline }, k, id;
    for (k in NAME_FLAT) for (id in P[NAME_FLAT[k]]) out["n." + k + "." + id] = P[NAME_FLAT[k]][id];
    for (id in P.tiles) out["n.tile." + id] = P.tiles[id].n;
    for (id in P.chars) { out["n.ch." + id] = P.chars[id].n; out["n.job." + id] = P.chars[id].job; }
    for (id in P.items) out["n.item." + id] = P.items[id].n;
    for (id in P.omens) out["n.omen." + id] = P.omens[id].n;
    for (id in P.events) out["n.ev." + id] = P.events[id].n;
    for (id in P.skins) out["n.skin." + id] = P.skins[id].n;
    return out;
  };
  OM.text = function (id, table) { var P = OM.packs[id]; for (var k in table) { if (k.indexOf("n.") === 0) OM.rename(P, k.slice(2), table[k]); else P.text[k] = table[k]; } };
  function PK(g) { return OM.packs[g.pack]; }
  function tx(g, id) { var t = PK(g).text[id]; return t == null ? "" : t; }

  // ── 亂數：種子記在局面裡，同一個種子重跑會得到同一局（模擬和除錯用） ──
  function rnd(g) { var t = (g.rng = (g.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function ri(g, n) { return Math.floor(rnd(g) * n); }
  function shuf(g, a) { for (var i = a.length - 1; i > 0; i--) { var j = ri(g, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // 骰子：每顆是 0、1、2（各兩面），擲幾顆看屬性
  function dice(g, n) { var out = []; for (var i = 0; i < n; i++) out.push(ri(g, 3)); return out; }
  function sum(a) { var t = 0; for (var i = 0; i < a.length; i++) t += a[i]; return t; }

  // ── 紀錄 ──
  // feed：畫面用來播放的事件（擲骰、翻開板塊、抽卡…），to 有值時只有那些人看得到
  function emit(g, o, to) { o.seq = ++g.fseq; if (to) o.to = to; g.feed.push(o); if (g.feed.length > 60) g.feed.shift(); return o; }
  function say(g, text, to) { g.log.push(to ? { x: text, to: to } : { x: text }); if (g.log.length > 200) g.log.shift(); }
  function nm(g, pid) { var p = g.P[pid]; return p ? p.name : "?"; }
  function statN(g, s) { return PK(g).stats[s]; }
  function sideN(g, s) { return PK(g).sides[s] || s; }

  // ── 地圖 ──
  function T(g, u) { return g.tiles[u]; }
  function TD(g, t) { return PK(g).tiles[t.k]; }
  function tname(g, u) { return TD(g, T(g, u)).n; }
  function gkey(z, x, y) { return z + "|" + x + "|" + y; }
  function rot(d, r) { var out = ""; for (var i = 0; i < d.length; i++) out += DKEY[(DKEY.indexOf(d[i]) + r) % 4]; return out; }
  function place(g, k, z, x, y, r) {
    var u = "t" + (++g.tn), D = PK(g).tiles[k];
    g.tiles[u] = { u: u, k: k, z: z, x: x, y: y, r: r, d: rot(D.d, r), tok: {}, via: [], loot: [] };
    g.grid[gkey(z, x, y)] = u;
    return g.tiles[u];
  }
  function tileByKey(g, k) { for (var u in g.tiles) if (g.tiles[u].k === k) return g.tiles[u]; return null; }
  function stackHas(g, z) { var P = PK(g).tiles; return g.stacks.tile.some(function (k) { return P[k].z.indexOf(z) >= 0; }); }
  // 這塊板塊的出口：dir 是門的方向，via 是樓梯、密道這類直接相連的板塊；to 是 null 代表還沒翻開
  function exits(g, t) {
    var out = [], more = null;
    for (var i = 0; i < t.d.length; i++) {
      var dir = t.d[i], u = g.grid[gkey(t.z, t.x + DIR[dir][0], t.y + DIR[dir][1])];
      if (u) { if (g.tiles[u].d.indexOf(OPP[dir]) >= 0) out.push({ dir: dir, to: u }); }
      else { if (more === null) more = stackHas(g, t.z); if (more) out.push({ dir: dir, to: null }); }
    }
    t.via.forEach(function (u) { out.push({ via: u, to: u }); });
    return out;
  }
  // 翻開新板塊：從牌堆拿第一張能放在這一層的，轉到門能接回來、而且盡量多留出口的方向
  function discover(g, t, dir) {
    var P = PK(g).tiles, st = g.stacks.tile, idx = -1;
    for (var i = st.length - 1; i >= 0; i--) if (P[st[i]].z.indexOf(t.z) >= 0) { idx = i; break; }
    if (idx < 0) fail("這一層沒有新的地方可以探索了");
    var k = st.splice(idx, 1)[0], x = t.x + DIR[dir][0], y = t.y + DIR[dir][1], best = [], top = -99;
    for (var r = 0; r < 4; r++) {
      var d = rot(P[k].d, r);
      if (d.indexOf(OPP[dir]) < 0) continue;
      var sc = 0;
      for (var j = 0; j < d.length; j++) {
        var u = g.grid[gkey(t.z, x + DIR[d[j]][0], y + DIR[d[j]][1])];
        if (!u) sc += 1; else if (g.tiles[u].d.indexOf(OPP[d[j]]) >= 0) sc += 1; else sc -= 1;
      }
      if (sc > top) { top = sc; best = [r]; } else if (sc === top) best.push(r);
    }
    var nt = place(g, k, t.z, x, y, best[ri(g, best.length)]);
    if (P[k].link) { var other = tileByKey(g, P[k].link); if (other) { nt.via.push(other.u); if (!P[k].oneway) other.via.push(nt.u); } }
    return nt;
  }
  // 從某塊板塊出發，到每塊已翻開板塊的步數
  function paths(g, from) {
    var dist = {}, prev = {}, q = [from]; dist[from] = 0;
    while (q.length) {
      var u = q.shift(), ex = exits(g, T(g, u));
      for (var i = 0; i < ex.length; i++) { var v = ex[i].to; if (v && dist[v] === undefined) { dist[v] = dist[u] + 1; prev[v] = u; q.push(v); } }
    }
    return { dist: dist, prev: prev };
  }
  // 往目標走的第一步（回傳 exits 裡的那一項）
  function stepToward(g, from, to) {
    if (from === to) return null;
    var pa = paths(g, from); if (pa.dist[to] === undefined) return null;
    var u = to; while (pa.prev[u] !== from) u = pa.prev[u];
    var ex = exits(g, T(g, from));
    for (var i = 0; i < ex.length; i++) if (ex[i].to === u) return ex[i];
    return null;
  }

  // ── 玩家 ──
  function inPlay(g, pid) { var p = g.P[pid]; return p.alive && !p.out; }
  function living(g) { return g.order.filter(function (id) { return inPlay(g, id); }); }
  function isActive(g, pid) { var p = g.P[pid]; return !p.out && (p.alive || (g.opts.ghosts && g.phase === "haunt")); }
  function members(g, side) { return g.order.filter(function (id) { return g.P[id].side === side; }); }
  function here(g, u, except) { return g.order.filter(function (id) { return id !== except && inPlay(g, id) && g.P[id].pos === u; }); }
  function cardDef(g, id) { var P = PK(g); return P.items[id] || P.omens[id]; }
  function passive(g, pid, what, stat) {
    var p = g.P[pid], n = 0;
    p.items.concat(p.omens).forEach(function (id) {
      var pas = cardDef(g, id).pas; if (!pas) return;
      if (what === "check") n += (pas.check && pas.check[stat]) || 0; else n += pas[what] || 0;
    });
    return n;
  }
  function speed(g, pid) {
    var n = g.P[pid].st.s + passive(g, pid, "spd");
    if (g.scn) g.scn.parts.forEach(function (p) { var X = OM.PARTS[p.part]; if (X.speed) n += X.speed(g, p, pid); });
    return Math.max(1, n);
  }
  // 檢定：擲「屬性 + 加成」顆骰子，回傳總和。need 是各個門檻由高到低（畫面用來標出這次落在哪一段）
  function check(g, pid, stat, extra, why, to, need) {
    var p = g.P[pid], n = p.st[stat] + (extra || 0) + passive(g, pid, "check", stat);
    p.mods = p.mods.filter(function (m) { if (m.stat === stat || m.stat === "any") { n += m.dice; m.uses--; } return m.uses > 0; });
    n = Math.max(0, Math.min(10, n));
    var d = dice(g, n), total = sum(d);
    emit(g, { t: "roll", pid: pid, stat: stat, dice: d, sum: total, why: why || "", need: need || [] }, to);
    return total;
  }
  function setStat(g, pid, stat, d) {
    var p = g.P[pid], max = PK(g).statMax, floor = g.phase === "haunt" ? 0 : 1, was = p.st[stat];
    p.st[stat] = Math.max(floor, Math.min(max, was + d));
    if (p.st[stat] !== was) emit(g, { t: "stat", pid: pid, stat: stat, d: p.st[stat] - was });
    if (p.st[stat] <= 0 && p.alive) kill(g, pid);
  }
  // 傷害：身體傷害扣力量或速度、精神傷害扣學識或膽識，由受傷的人分配；auto 時自動扣比較高的那一項
  function hurt(g, pid, kind, n, auto) {
    var p = g.P[pid]; if (n <= 0 || !p.alive) return;
    if (auto || g.opts.autoDmg) { autoDmg(g, pid, kind, n); return; }
    g.pending = { t: "dmg", pid: pid, kind: kind, n: n };
  }
  function autoDmg(g, pid, kind, n) {
    var a = KIND[kind], p = g.P[pid];
    for (var i = 0; i < n && p.alive; i++) setStat(g, pid, p.st[a[0]] >= p.st[a[1]] ? a[0] : a[1], -1);
  }
  function kill(g, pid) {
    var p = g.P[pid], t = T(g, p.pos);
    p.alive = false;
    t.loot = t.loot.concat(p.items, p.omens); p.items = []; p.omens = [];
    for (var k in p.toks) if (p.toks[k]) { t.tok[k] = (t.tok[k] || 0) + p.toks[k]; p.toks[k] = 0; }
    g.fx = g.fx.filter(function (f) { return f.pid !== pid; });
    if (g.pending && g.pending.pid === pid) g.pending = null;
    emit(g, { t: "down", pid: pid }); say(g, nm(g, pid) + " 倒下了");
    hook(g, "death", pid);
    if (g.order[g.turn] === pid) g.due.end = pid;
  }
  function hook(g, name, a, b, c) {
    if (!g.scn) return;
    g.scn.parts.forEach(function (p) { var X = OM.PARTS[p.part]; if (X.on && X.on[name] && partOn(g, p)) X.on[name](g, p, a, b, c); });
  }

  // ── 卡片效果：一串效果依序執行，需要玩家決定時停下來等 ──
  function push(g, pid, list) { if (list && list.length) g.fx.push({ pid: pid, list: list, i: 0 }); }
  function run(g) {
    var guard = 0;
    while (!g.pending && g.fx.length && g.phase !== "over") {
      if (guard++ > 500) fail("效果執行太多次");
      var f = g.fx[g.fx.length - 1];
      if (f.i >= f.list.length) { g.fx.pop(); continue; }
      doFx(g, f.pid, f.list[f.i++]);
    }
  }
  function doFx(g, pid, e) {
    var p = g.P[pid];
    if (!p.alive && !e.dead) return;
    if (e.say) emit(g, { t: "story", pid: pid, id: e.say }, e.priv ? [pid] : null);
    if (e.gain) setStat(g, pid, e.gain, e.n || 1);
    if (e.lose) setStat(g, pid, e.lose, -(e.n || 1));
    if (e.dmg) hurt(g, pid, e.dmg, e.dice ? sum(dice(g, e.dice)) : e.n || 1, e.auto);
    if (e.draw) drawCard(g, pid, e.draw);
    if (e.thread) g.threads[e.thread] = (g.threads[e.thread] || 0) + (e.n || 1);
    if (e.stop) p.left = 0;
    if (e.xatk) p.xatk = (p.xatk || 0) + e.n;
    if (e.mod) { p.mods.push({ stat: e.mod.stat || "any", dice: e.mod.dice, uses: e.mod.uses || 1 }); emit(g, { t: "mod", pid: pid, dice: e.mod.dice, uses: e.mod.uses || 1 }, [pid]); } // 下次檢定的加減只給本人看
    if (e.move) { var dst = tileByKey(g, e.move); if (dst) { p.pos = dst.u; p.seen[dst.k] = 1; emit(g, { t: "moved", pid: pid, u: dst.u }); } }
    if (e.loseItem && p.items.length) { var it = p.items.splice(ri(g, p.items.length), 1)[0]; g.stacks.itemDis.push(it); emit(g, { t: "lost", pid: pid, id: it }); say(g, nm(g, pid) + " 失去了「" + cardDef(g, it).n + "」"); }
    if (e.check) {
      var vs = e.check.vs, r = check(g, pid, e.check.stat, 0, e.check.why, null, vs.map(function (x) { return x[0]; }).filter(function (x) { return x > 0; }));
      for (var i = 0; i < vs.length; i++) if (r >= vs[i][0]) { push(g, pid, vs[i][1]); break; }
    }
    if (e.choice) g.pending = { t: "choice", pid: pid, opts: e.choice.map(function (c) { return c.t; }), lists: e.choice.map(function (c) { return c.do || []; }) };
  }
  function drawCard(g, pid, type) {
    var P = PK(g), p = g.P[pid], st = g.stacks[type];
    if (!st.length && type === "event") { st = g.stacks.event = shuf(g, g.stacks.eventDis); g.stacks.eventDis = []; }
    if (!st.length && type === "item") { st = g.stacks.item = shuf(g, g.stacks.itemDis); g.stacks.itemDis = []; }
    if (!st.length) return;
    var id = st.pop();
    if (type === "event") {
      var ev = P.events[id];
      g.stacks.eventDis.push(id);
      emit(g, { t: "event", pid: pid, id: id }); say(g, nm(g, pid) + " 遇到事件「" + ev.n + "」");
      if (ev.th) g.threads[ev.th] = (g.threads[ev.th] || 0) + 1;
      push(g, pid, ev.fx);
    } else if (type === "item") {
      p.items.push(id); emit(g, { t: "item", pid: pid, id: id }); say(g, nm(g, pid) + " 取得「" + P.items[id].n + "」");
    } else {
      var om = P.omens[id];
      p.omens.push(id); g.omens++;
      (om.th || []).forEach(function (th) { g.threads[th] = (g.threads[th] || 0) + 2; });
      emit(g, { t: "omen", pid: pid, id: id }); say(g, nm(g, pid) + " 取得" + P.cards.o + "「" + om.n + "」");
      if (g.phase === "explore") {
        var d = dice(g, g.omens), total = sum(d), go = total >= P.trigger.tn || g.omens >= P.trigger.max;
        emit(g, { t: "omenRoll", pid: pid, dice: d, sum: total, tn: P.trigger.tn, go: go });
        say(g, "轉折判定：擲 " + g.omens + " 顆骰子，結果 " + total + (go ? "，達到 " + P.trigger.tn + "，轉折發生" : "，未達 " + P.trigger.tn));
        if (go) g.due.haunt = pid;
      }
    }
  }

  // ── 開局 ──
  // players：[{ id, name, ch? }]；opts：{ seed, force（指定劇本）, recent（最近玩過的劇本，這次不選）, ghosts, autoDmg }
  OM.create = function (packId, players, opts) {
    var P = OM.packs[packId]; if (!P) fail("沒有這個主題");
    opts = opts || {};
    if (players.length < P.seats[0] || players.length > P.seats[1]) fail(P.name + "需要 " + P.seats[0] + "～" + P.seats[1] + " 個位子");
    if (opts.pick) return draft(packId, players, opts);
    var g = {
      v: 1, pack: packId, rng: opts.seed == null ? (Math.random() * 4294967296) >>> 0 : opts.seed >>> 0, phase: "explore",
      order: [], P: {}, tiles: {}, grid: {}, tn: 0, stacks: {}, omens: 0, threads: {}, round: 1, hr: 0, turn: 0, tleft: 0,
      fx: [], pending: null, due: {}, scn: null, mons: {}, mn: 0, feed: [], fseq: 0, log: [], result: null,
      opts: { force: opts.force || null, recent: opts.recent || [], ghosts: opts.ghosts !== false, autoDmg: !!opts.autoDmg, limit: opts.limit || P.limit || 25 },
    };
    Object.keys(P.threads).forEach(function (k) { g.threads[k] = 0; });
    var fixed = {};
    P.start.forEach(function (s) { place(g, s.k, s.z, s.x, s.y, s.r || 0); fixed[s.k] = 1; });
    (P.links || []).forEach(function (l) { var a = tileByKey(g, l[0]), b = tileByKey(g, l[1]); a.via.push(b.u); b.via.push(a.u); });
    g.stacks.tile = shuf(g, Object.keys(P.tiles).filter(function (k) { return !fixed[k]; }));
    g.stacks.event = shuf(g, Object.keys(P.events)); g.stacks.eventDis = [];
    g.stacks.item = shuf(g, Object.keys(P.items)); g.stacks.itemDis = [];
    g.stacks.omen = shuf(g, Object.keys(P.omens));
    var free = shuf(g, Object.keys(P.chars).filter(function (c) { return !players.some(function (q) { return q.ch === c; }); }));
    var spawn = tileByKey(g, P.spawn).u;
    shuf(g, players.slice()).forEach(function (q) {
      var ch = q.ch && P.chars[q.ch] ? q.ch : free.pop(), C = P.chars[ch];
      g.order.push(q.id);
      g.P[q.id] = { id: q.id, name: q.name, ch: ch, st: clone(C.st), pos: spawn, items: [], omens: [], toks: {}, alive: true, out: false, side: null,
        sec: C.sec && C.sec.length ? C.sec[ri(g, C.sec.length)].id : null, left: 0, did: {}, mods: [], seen: {}, acc: null };
      g.P[q.id].seen[P.spawn] = 1;
    });
    g.tleft = g.order.length;
    startTurn(g);
    return g;
  };

  // ── 選角色 ──
  // OM.create 帶 opts.pick 時，先回傳「選角色」階段的局（phase 是 "pick"）：每個人各自挑一個角色，不能和別人重複，別人還沒挑完之前可以改。
  // opts.auto 列的人（電腦玩家）不用挑；其他人都挑好之後，他們從剩下的角色隨機拿，然後這個物件原地換成正式的局（同一個物件，拿著它的地方不用換）。
  function draft(packId, players, opts) {
    var make = {}; for (var k in opts) if (k !== "pick" && k !== "auto") make[k] = opts[k];
    var d = { v: 1, pack: packId, phase: "pick", order: players.map(function (q) { return q.id; }), names: {}, pick: {}, auto: (opts.auto || []).slice(), make: make,
      log: [], pending: null, turn: 0, round: 0, hr: 0, result: null };
    players.forEach(function (q) { d.names[q.id] = q.name; if (q.ch && OM.packs[packId].chars[q.ch]) d.pick[q.id] = q.ch; });
    return d;
  }
  function pickFree(g, pid) { // 還沒被別人挑走的角色
    var taken = {}; g.order.forEach(function (id) { if (id !== pid && g.pick[id]) taken[g.pick[id]] = 1; });
    return Object.keys(OM.packs[g.pack].chars).filter(function (c) { return !taken[c]; });
  }
  function pickActs(g, pid) {
    if (g.order.indexOf(pid) < 0) return [];
    return pickFree(g, pid).filter(function (c) { return g.pick[pid] !== c; }).map(function (c) { return { a: "choose", ch: c }; });
  }
  function pickApply(g, pid, act) {
    var legal = pickActs(g, pid);
    if (!legal.some(function (x) { return x.a === act.a && x.ch === act.ch; })) fail(act.a === "choose" ? "這個角色已經有人選了" : "要先選角色");
    g.pick[pid] = act.ch;
    if (!g.order.every(function (id) { return g.pick[id] || g.auto.indexOf(id) >= 0; })) return;
    g.order.forEach(function (id) { if (!g.pick[id]) { var L = pickFree(g, id); g.pick[id] = L[Math.floor(Math.random() * L.length)]; } });
    var ng = OM.create(g.pack, g.order.map(function (id) { return { id: id, name: g.names[id], ch: g.pick[id] }; }), g.make);
    Object.keys(g).forEach(function (k) { delete g[k]; });
    for (var k in ng) g[k] = ng[k];
  }

  // ── 回合 ──
  function cur(g) { return g.order[g.turn]; }
  function startTurn(g) {
    var pid = cur(g), p = g.P[pid];
    p.did = {};
    p.left = p.alive ? speed(g, pid) : 2;
    emit(g, { t: "turn", pid: pid });
  }
  function nextTurn(g, first) {
    if (g.phase === "over") return;
    var was = cur(g);
    if (g.scn && !first) monstersAct(g, function (m) { return m.owner === was; }); // 背叛者的怪物在他的回合結束時行動（轉折剛發生的那一刻不動）
    if (g.phase === "over") return;
    g.tleft--;
    if (g.tleft <= 0) { endRound(g); if (g.phase === "over") return; g.tleft = g.order.filter(function (id) { return isActive(g, id); }).length; }
    for (var i = 0; i < g.order.length; i++) { g.turn = (g.turn + 1) % g.order.length; if (isActive(g, cur(g))) break; }
    if (!isActive(g, cur(g))) return;
    startTurn(g);
  }
  function endRound(g) {
    g.round++;
    if (g.phase !== "haunt") return;
    monstersAct(g, function (m) { return !m.owner || !isActive(g, m.owner) || !g.P[m.owner].alive; });
    g.scn.parts.forEach(function (p) { var X = OM.PARTS[p.part]; if (X.round && partOn(g, p)) X.round(g, p); });
    run(g);
    checkWin(g);
    if (g.phase === "over") return;
    g.hr++;
    emit(g, { t: "round", hr: g.hr });
    if (g.hr > g.opts.limit) {
      var s = g.scn, to = s.kind === "coop" ? "E" : s.kind === "ffa" ? null : "T";
      finish(g, to, "第 " + g.opts.limit + " 輪結束仍未分出勝負");
    }
  }

  // ── 這個人現在可以做的事 ──
  OM.actions = function (g, pid) {
    if (g.phase === "pick") return pickActs(g, pid);
    var out = [], p = g.P[pid];
    if (g.phase === "over" || !p) return out;
    if (g.pending) {
      var pd = g.pending; if (pd.pid !== pid) return out;
      if (pd.t === "choice") pd.opts.forEach(function (o, i) { out.push({ a: "pick", i: i }); });
      if (pd.t === "dmg") for (var x = 0; x <= pd.n; x++) out.push({ a: "dmg", x: x });
      return out;
    }
    if (cur(g) !== pid) {
      if (g.scn && inPlay(g, pid)) partActs(g, pid, out, true);
      return out;
    }
    var t = T(g, p.pos);
    if (!p.alive) {
      // 亡靈：每回合移動最多 2 格，並幫忙或干擾同一格的一個人
      if (p.left > 0) exits(g, t).forEach(function (e) { if (e.to) out.push(e.dir ? { a: "move", dir: e.dir } : { a: "move", via: e.via }); });
      if (!p.did.ghost) here(g, p.pos, pid).forEach(function (o) { out.push({ a: "ghost", t: o, mode: "aid" }); out.push({ a: "ghost", t: o, mode: "hex" }); });
      out.push({ a: "end" });
      return out;
    }
    if (p.left > 0) exits(g, t).forEach(function (e) { out.push(e.dir ? { a: "move", dir: e.dir } : { a: "move", via: e.via }); });
    p.items.concat(p.omens).forEach(function (id) { var c = cardDef(g, id); if (c.use && !p.did["use:" + id]) out.push({ a: "use", card: id }); });
    if (!p.did.give) here(g, p.pos, pid).forEach(function (o) { p.items.forEach(function (id) { out.push({ a: "give", card: id, to: o }); }); });
    if (t.loot.length) out.push({ a: "loot" });
    if (g.phase === "haunt") {
      if ((p.did.attack || 0) < 1 + (p.xatk || 0)) {
        here(g, p.pos, pid).forEach(function (o) { if (canAttack(g, pid, o)) out.push({ a: "attack", t: o }); });
        for (var m in g.mons) if (g.mons[m].pos === p.pos && g.mons[m].hp > 0 && g.mons[m].owner !== pid) out.push({ a: "attack", t: m });
      }
      partActs(g, pid, out, false);
    }
    out.push({ a: "end" });
    return out;
  };
  function partActs(g, pid, out, off) {
    g.scn.parts.forEach(function (pt) {
      var X = OM.PARTS[pt.part]; if (!X.acts || !partOn(g, pt)) return;
      X.acts(g, pt, pid, off).forEach(function (o) {
        // 別的零件可以擋住這個行動（例如積沙埋住的地點要先挖開）
        if (g.scn.parts.some(function (q) { var Y = OM.PARTS[q.part]; return q !== pt && Y.block && partOn(g, q) && Y.block(g, q, pt, pid, o); })) return;
        o.a = "part"; o.id = pt.id; out.push(o);
      });
    });
  }
  // 公開對抗時只能打敵對陣營；身分還沒翻開或各自為政時，誰都可以打
  function canAttack(g, a, b) {
    var s = g.scn; if (!s) return false;
    if (s.kind === "ffa" || (s.kind === "hidden" && !s.open)) return true;
    return g.P[a].side !== g.P[b].side;
  }
  function same(a, b) { for (var k in a) if (a[k] !== b[k]) return false; for (var j in b) if (a[j] !== b[j]) return false; return true; }

  // ── 執行動作 ──
  OM.apply = function (g, pid, act) {
    if (g.phase === "pick") return pickApply(g, pid, act);
    var legal = OM.actions(g, pid), ok = false;
    for (var i = 0; i < legal.length; i++) if (same(legal[i], act)) { ok = true; break; }
    if (!ok) fail(g.pending && g.pending.pid !== pid ? "要先等 " + nm(g, g.pending.pid) + " 決定" : cur(g) !== pid && act.a !== "part" ? "還沒輪到你" : "現在不能這樣做");
    var p = g.P[pid], t = T(g, p.pos);
    if (act.a === "pick") { var pd = g.pending; g.pending = null; push(g, pid, pd.lists[act.i]); }
    else if (act.a === "dmg") { var q = g.pending, a = KIND[q.kind]; g.pending = null; setStat(g, pid, a[0], -act.x); if (p.alive) setStat(g, pid, a[1], -(q.n - act.x)); }
    else if (act.a === "move") {
      var ex = exits(g, t).filter(function (e) { return act.dir ? e.dir === act.dir : e.via === act.via; })[0];
      p.left = Math.max(0, p.left - 1 - ((p.alive && TD(g, t).out) || 0));
      var isNew = !ex.to, nt = ex.to ? T(g, ex.to) : discover(g, t, ex.dir), D = TD(g, nt);
      p.pos = nt.u; p.seen[nt.k] = 1;
      emit(g, { t: isNew ? "tile" : "moved", pid: pid, u: nt.u });
      if (p.alive) {
        var list = [];
        if (isNew) { say(g, nm(g, pid) + " 翻開「" + D.n + "」"); if (D.th) g.threads[D.th] = (g.threads[D.th] || 0) + 1; }
        if (D.enter) list = list.concat(D.enter);
        if (isNew && D.sym) list.push({ stop: 1 }, { draw: DRAW[D.sym] });
        push(g, pid, list);
        hook(g, "enter", pid, nt.u);
      }
    }
    else if (act.a === "use") { var c = cardDef(g, act.card); p.did["use:" + act.card] = 1; say(g, nm(g, pid) + " 使用「" + c.n + "」"); push(g, pid, c.use); if (c.once) { var ix = p.items.indexOf(act.card); if (ix >= 0) { p.items.splice(ix, 1); g.stacks.itemDis.push(act.card); } } }
    else if (act.a === "give") { p.did.give = 1; p.items.splice(p.items.indexOf(act.card), 1); g.P[act.to].items.push(act.card); say(g, nm(g, pid) + " 把「" + cardDef(g, act.card).n + "」交給 " + nm(g, act.to)); }
    else if (act.a === "loot") { var P0 = PK(g); t.loot.forEach(function (id) { (P0.omens[id] ? p.omens : p.items).push(id); }); say(g, nm(g, pid) + " 撿起 " + t.loot.length + " 張卡"); t.loot = []; }
    else if (act.a === "attack") { p.did.attack = (p.did.attack || 0) + 1; fight(g, { pid: pid }, g.P[act.t] ? { pid: act.t } : { mon: act.t }); }
    else if (act.a === "ghost") { p.did.ghost = 1; g.P[act.t].mods.push({ stat: "any", dice: act.mode === "aid" ? 1 : -1, uses: 1 }); emit(g, { t: "ghost", pid: pid, to: act.t, mode: act.mode }); say(g, nm(g, pid) + "（亡靈）" + (act.mode === "aid" ? "幫助" : "干擾") + "了 " + nm(g, act.t) + "：下一次檢定" + (act.mode === "aid" ? "多" : "少") + "擲 1 顆骰子"); }
    else if (act.a === "part") { var pt = part(g, act.id); OM.PARTS[pt.part].act(g, pt, pid, act); }
    else if (act.a === "end") {
      if (p.alive) { var E = TD(g, t), fx = (E.end || []).slice(); if (E.once && !t.used) { t.used = 1; fx = fx.concat(E.once); } push(g, pid, fx); }
      g.due.end = pid;
    }
    settle(g);
  };
  // 動作做完之後：跑完效果、看勝負、處理轉折和換人
  function settle(g) {
    for (var guard = 0; guard < 50; guard++) {
      run(g);
      if (g.phase === "over" || g.pending) return;
      checkWin(g);
      if (g.phase === "over") return;
      if (g.due.haunt) { var by = g.due.haunt; delete g.due.haunt; startHaunt(g, by); continue; }
      if (g.due.end) { var who = g.due.end; delete g.due.end; if (cur(g) === who) nextTurn(g); continue; }
      return;
    }
  }

  // ── 戰鬥：雙方各擲力量，輸的一方受到差額的身體傷害 ──
  function fight(g, A, B) {
    var am = A.pid ? check(g, A.pid, "m", passive(g, A.pid, "atk"), "atk") : monRoll(g, A.mon);
    var bm = B.pid ? check(g, B.pid, "m", 0, "def") : monRoll(g, B.mon);
    var d = am - bm, W = d > 0 ? A : B, L = d > 0 ? B : A, n = Math.abs(d);
    var an = A.pid ? nm(g, A.pid) : monName(g, A.mon), bn = B.pid ? nm(g, B.pid) : monName(g, B.mon);
    emit(g, { t: "fight", a: A.pid || A.mon, b: B.pid || B.mon, am: am, bm: bm });
    if (!n) { say(g, an + " 攻擊 " + bn + "：" + am + " 對 " + bm + "，不分勝負"); return; }
    say(g, an + " 攻擊 " + bn + "：" + am + " 對 " + bm + "，" + (d > 0 ? bn : an) + " 落敗");
    if (L.mon) { var m = g.mons[L.mon]; if (m.mortal) { m.hp--; if (m.hp <= 0) say(g, monName(g, L.mon) + " 被擊倒了"); } else m.stun = 1; }
    else {
      var stop = { v: false };
      hook(g, "combat", W, L, { n: n, stop: stop });
      if (!stop.v && g.P[L.pid].alive) { var dmg = Math.max(0, n - passive(g, L.pid, "arm")); if (dmg) hurt(g, L.pid, "phys", dmg); }
    }
  }
  function monName(g, id) { var m = g.mons[id], sk = PK(g).skins[m.k]; return (sk ? sk.n : "怪物") + (m.no ? " " + m.no : ""); }
  function monRoll(g, id) { var m = g.mons[id], d = dice(g, m.m), t = sum(d); emit(g, { t: "roll", mon: id, stat: "m", dice: d, sum: t }); return t; }
  // 怪物自己行動：往最近的目標走，同一格就攻擊；被擊退的那一輪不動
  function monstersAct(g, which) {
    for (var id in g.mons) {
      var m = g.mons[id];
      if (m.hp <= 0 || !which(m) || g.phase === "over") continue;
      if (m.stun) { m.stun = 0; continue; }
      var targets = living(g).filter(function (pid) { return monHates(g, m, pid); });
      if (!targets.length) continue;
      var pa = paths(g, m.pos), best = null;
      if (m.order && targets.indexOf(m.order) >= 0 && pa.dist[g.P[m.order].pos] !== undefined) best = m.order;
      else targets.forEach(function (pid) { var d = pa.dist[g.P[pid].pos]; if (d !== undefined && (best === null || d < pa.dist[g.P[best].pos])) best = pid; });
      if (best === null) continue;
      for (var s = 0; s < m.s && m.pos !== g.P[best].pos; s++) { var ex = stepToward(g, m.pos, g.P[best].pos); if (!ex) break; m.pos = ex.to; }
      emit(g, { t: "mon", id: id, u: m.pos });
      if (m.pos === g.P[best].pos) { fight(g, { mon: id }, { pid: best }); run(g); if (g.pending) autoPending(g); checkWin(g); }
    }
  }
  function monHates(g, m, pid) { var p = g.P[pid]; return m.side === "E" ? true : p.side !== m.side; }
  // 怪物在別人回合外造成的傷害不等玩家分配，直接扣比較高的那一項（不然整桌要等一個人）
  function autoPending(g) {
    var guard = 0;
    while (g.pending && guard++ < 50) {
      var pd = g.pending; g.pending = null;
      if (pd.t === "dmg") autoDmg(g, pd.pid, pd.kind, pd.n); else push(g, pd.pid, pd.lists[0]);
      run(g);
    }
  }

  // ── 轉折：選劇本、分陣營、放零件 ──
  function pickScenario(g) {
    var all = OM.scn[g.pack] || [], n = g.order.length;
    if (g.opts.force) { var f = all.filter(function (s) { return s.id === g.opts.force; })[0]; if (f) return f; }
    var ok = all.filter(function (s) { return n >= s.seats[0] && n <= s.seats[1]; });
    var fresh = ok.filter(function (s) { return g.opts.recent.indexOf(s.id) < 0; });
    if (fresh.length) ok = fresh;
    if (!ok.length) fail("這個人數沒有可以玩的劇本");
    // 探索時累積最多的故事線優先，同分隨機
    var best = null, top = -1;
    ok.forEach(function (s) { var sc = (g.threads[s.th] || 0) + rnd(g) * 0.9; if (sc > top) { top = sc; best = s; } });
    return best;
  }
  function pickTraitor(g, how, by) {
    var ids = living(g), i0 = g.order.indexOf(by);
    var seq = g.order.slice(i0).concat(g.order.slice(0, i0)).filter(function (id) { return ids.indexOf(id) >= 0; });
    if (how === "rev") return seq[0];
    if (how === "left") return seq[1] || seq[0];
    if (how === "omen") return seq.slice().sort(function (a, b) { return g.P[b].omens.length - g.P[a].omens.length; })[0];
    if (how === "rand") return seq[ri(g, seq.length)];
    var m = /^(hi|lo):([mskw])$/.exec(how);
    if (m) return seq.slice().sort(function (a, b) { return (g.P[b].st[m[2]] - g.P[a].st[m[2]]) * (m[1] === "hi" ? 1 : -1); })[0];
    return seq[0];
  }
  // 劇本裡的數字可以寫成 { b: 基本值, n: 每多一位隊員加多少, x: 難度旋鈕每一格加多少, min, max }
  function num(v, h, x) {
    if (v == null || typeof v !== "object" || Array.isArray(v)) return v;
    if (v.b === undefined && v.n === undefined && v.x === undefined) return v;
    var r = Math.round((v.b || 0) + (v.n || 0) * h + (v.x || 0) * x);
    if (v.min !== undefined) r = Math.max(v.min, r);
    if (v.max !== undefined) r = Math.min(v.max, r);
    return r;
  }
  function startHaunt(g, by) {
    var s = pickScenario(g), n = g.order.length, ids = living(g);
    g.phase = "haunt"; g.hr = 1;
    var traitor = s.kind === "traitor" || s.kind === "hidden" ? pickTraitor(g, s.pick || "rev", by) : null;
    g.order.forEach(function (id) { g.P[id].side = s.kind === "ffa" ? "S" : id === traitor ? "T" : "H"; });
    var h = ids.length - (traitor ? 1 : 0), x = s.scale && s.scale[n] !== undefined ? s.scale[n] : s.x0 || 0;
    g.scn = { id: s.id, kind: s.kind, th: s.th, traitor: traitor, open: s.kind !== "hidden", by: by, x: x, h: h, win: clone(s.win), skin: clone(s.skin || {}), used: {}, parts: [] };
    clone(s.parts).forEach(function (p) {
      for (var k in p) { p[k] = num(p[k], h, x); if (p[k] && typeof p[k] === "object" && !Array.isArray(p[k])) for (var j in p[k]) p[k][j] = num(p[k][j], h, x); }
      g.scn.parts.push(p);
    });
    g.scn.parts.forEach(function (p) { var X = OM.PARTS[p.part]; if (!X) fail("沒有這個規則零件：" + p.part); if (X.setup) X.setup(g, p); });
    // 陣營加成：先照人數和旋鈕換算成實際數字，記下來給畫面顯示
    g.scn.buff = {};
    if (s.buff) Object.keys(s.buff).forEach(function (side) {
      g.scn.buff[side] = clone(s.buff[side]).map(function (e) { if (e.n !== undefined) e.n = num(e.n, h, x); return e; }).filter(function (e) { return e.n > 0; });
    });
    g.order.forEach(function (id) { var b = g.scn.buff[g.P[id].side]; if (b) push(g, id, clone(b)); });
    emit(g, { t: "haunt", id: s.id, kind: s.kind, by: by, traitor: g.scn.open ? traitor : null });
    say(g, "轉折發生：「" + (tx(g, "scn." + s.id + ".title") || s.id) + "」");
    if (traitor && g.scn.open) say(g, nm(g, traitor) + " 是" + sideN(g, "T"));
    if (traitor) emit(g, { t: "brief", side: "T" }, [traitor]);
    // 這個回合到此為止。公開對抗時從背叛者的下一位開始，背叛者最後行動
    var c = cur(g); g.P[c].left = 0; delete g.due.end;
    if (traitor && g.scn.open) g.turn = g.order.indexOf(traitor);
    g.tleft = g.order.filter(function (id) { return isActive(g, id); }).length + 1;
    run(g);
    nextTurn(g, true);
  }
  function part(g, id) { for (var i = 0; i < g.scn.parts.length; i++) if (g.scn.parts[i].id === id) return g.scn.parts[i]; return null; }
  // after：要等另一個零件完成，這個零件才開始作用
  function partOn(g, p) { if (!p.after) return true; var q = part(g, p.after); return OM.PARTS[q.part].done(g, q); }

  // ── 勝負 ──
  function met(g, expr, who) {
    if (!expr) return false;
    if (typeof expr === "string") { var p = part(g, expr); return partOn(g, p) && !!OM.PARTS[p.part].done(g, p, who); }
    if (expr.all) return expr.all.every(function (e) { return met(g, e, who); });
    if (expr.any) return expr.any.some(function (e) { return met(g, e, who); });
    return false;
  }
  function monsAlive(g, side) { for (var id in g.mons) if (g.mons[id].hp > 0 && g.mons[id].side === side) return true; return false; }
  function checkWin(g) {
    if (g.phase !== "haunt") return;
    var s = g.scn, W = s.win;
    if (s.kind === "ffa") {
      var win = g.order.filter(function (id) { return (g.P[id].alive || g.P[id].out) && met(g, W.S, id); });
      if (win.length) return finish(g, "S", "", win);
      var left = living(g);
      if (!left.length) return finish(g, null, "沒有人活著離開");
      if (left.length === 1 && s.last !== false) return finish(g, "S", "只剩一個人", left);
      return;
    }
    var me = g.P[cur(g)] ? g.P[cur(g)].side : "H", order = me === "T" ? ["T", "H"] : ["H", "T"];
    for (var i = 0; i < order.length; i++) if (W[order[i]] && met(g, W[order[i]])) return finish(g, order[i], "");
    if (W.E && met(g, W.E)) return finish(g, "E", "");
    var hs = members(g, "H").filter(function (id) { return inPlay(g, id); });
    if (!hs.length) return finish(g, s.kind === "coop" ? "E" : "T", sideN(g, "H") + "已經沒有人能行動");
    if (s.kind !== "coop") {
      var ts = members(g, "T").filter(function (id) { return inPlay(g, id); });
      if (!ts.length && !monsAlive(g, "T")) return finish(g, "H", sideN(g, "T") + "已經倒下");
    }
  }
  function finish(g, side, why, winners) {
    var s = g.scn;
    g.phase = "over"; g.pending = null; g.fx = [];
    var wins = winners || (side ? g.order.filter(function (id) { return g.P[id].side === side; }) : []);
    g.result = { side: side, why: why, winners: wins, scn: s ? s.id : null, traitor: s ? s.traitor : null, ends: {} };
    g.order.forEach(function (id) { g.result.ends[id] = ending(g, id, wins.indexOf(id) >= 0); });
    emit(g, { t: "over", side: side });
    say(g, side ? sideN(g, side) + (winners ? "：" + wins.map(function (id) { return nm(g, id); }).join("、") : "") + " 獲勝" + (why ? "（" + why + "）" : "") : "沒有人獲勝" + (why ? "（" + why + "）" : ""));
  }
  // 每個角色的私人目標：結束時看有沒有達成，決定個人結局的文字
  function ending(g, pid, won) {
    var p = g.P[pid], C = PK(g).chars[p.ch], sec = (C.sec || []).filter(function (x) { return x.id === p.sec; })[0];
    var ok = sec ? secMet(g, p, sec.cond, won) : false;
    return { ch: p.ch, alive: p.alive, out: p.out, won: won, sec: p.sec, ok: ok, text: sec ? "sec." + sec.id + (ok ? ".yes" : ".no") : null };
  }
  function secMet(g, p, c, won) {
    if (c.alive && !p.alive) return false;
    if (c.won !== undefined && c.won !== won) return false;
    if (c.omens !== undefined && p.omens.length < c.omens) return false;
    if (c.noOmen && p.omens.length) return false;
    if (c.seen && !c.seen.every(function (k) { return p.seen[k]; })) return false;
    if (c.stat && p.st[c.stat[0]] < c.stat[1]) return false;
    if (c.items !== undefined && p.items.length < c.items) return false;
    return true;
  }

  // ── 每個人看得到的資料（別人的私人目標、未公開的身分、只有某一方知道的零件都不會出現） ──
  OM.view = function (g, pid) {
    if (g.phase === "pick") {
      var pv = { pack: g.pack, phase: "pick", round: 0, hr: 0, turn: null, order: g.order.slice(), P: {}, pick: clone(g.pick), auto: g.auto.slice(), acts: pickActs(g, pid),
        tiles: {}, mons: {}, pending: null, feed: [], log: [], scn: null, me: null, result: null };
      g.order.forEach(function (id) { pv.P[id] = { id: id, name: g.names[id], ch: g.pick[id] || null }; });
      return pv;
    }
    var P = PK(g), s = g.scn, me = g.P[pid], over = g.phase === "over";
    var v = { pack: g.pack, phase: g.phase, round: g.round, hr: g.hr, turn: cur(g), order: g.order.slice(), omens: g.omens, limit: g.opts.limit,
      stacks: { tile: g.stacks.tile.length, event: g.stacks.event.length, item: g.stacks.item.length, omen: g.stacks.omen.length },
      tiles: {}, P: {}, mons: {}, pending: null, acts: [], feed: [], log: [], scn: null, me: null, result: null };
    for (var u in g.tiles) { var t = g.tiles[u]; v.tiles[u] = { u: u, k: t.k, z: t.z, x: t.x, y: t.y, r: t.r, d: t.d, via: t.via.slice(), tok: clone(t.tok), loot: t.loot.length }; }
    g.order.forEach(function (id) {
      var p = g.P[id], showSide = over || !s || s.open || id === pid || s.kind === "ffa";
      v.P[id] = { id: id, name: p.name, ch: p.ch, st: clone(p.st), pos: p.pos, items: p.items.slice(), omens: p.omens.slice(), toks: clone(p.toks), alive: p.alive, out: p.out,
        left: id === cur(g) ? p.left : 0, side: showSide ? p.side : null, acc: p.acc, sec: over ? p.sec : null };
    });
    for (var m in g.mons) { var M = g.mons[m]; if (M.hp > 0) v.mons[m] = { id: m, k: M.k, no: M.no, m: M.m, s: M.s, pos: M.pos, hp: M.mortal ? M.hp : null, stun: M.stun, side: M.side }; }
    if (g.pending) v.pending = g.pending.pid === pid ? { t: g.pending.t, pid: pid, opts: g.pending.opts, kind: g.pending.kind, n: g.pending.n } : { t: g.pending.t, pid: g.pending.pid };
    if (me) {
      v.acts = OM.actions(g, pid);
      v.me = { id: pid, side: me.side, sec: me.sec, mods: clone(me.mods), speed: me.alive ? speed(g, pid) : 2, attacks: 1 + (me.xatk || 0) };
    }
    v.feed = g.feed.filter(function (f) { return !f.to || f.to.indexOf(pid) >= 0; }).map(function (f) { var o = {}; for (var k in f) if (k !== "to") o[k] = f[k]; return o; });
    v.log = g.log.filter(function (l) { return !l.to || l.to.indexOf(pid) >= 0; }).map(function (l) { return l.x; }).slice(-40);
    if (s) {
      var mine = me ? me.side : null;
      v.scn = { id: s.id, kind: s.kind, th: s.th, open: s.open, traitor: over || s.open || pid === s.traitor ? s.traitor : null, parts: [], goals: {}, buffs: {} };
      Object.keys(s.buff || {}).forEach(function (side) { if (over || s.open || side === mine) v.scn.buffs[side] = buffText(g, s.buff[side]); });
      s.parts.forEach(function (p) {
        var X = OM.PARTS[p.part];
        if (!over && p.secret && !s.open && p.side !== mine) return;
        var o = X.view ? X.view(g, p, pid) : {};
        o.id = p.id; o.part = p.part; o.side = p.side; o.on = partOn(g, p); o.done = !!X.done(g, p, pid); o.name = partName(g, p); o.rule = X.rule ? X.rule(g, p) : "";
        v.scn.parts.push(o);
      });
      // 各方的目標用規則文字列出來，畫面可以直接顯示（劇情文字另外在文字檔）
      Object.keys(s.win).forEach(function (side) {
        if (!over && side === "T" && !s.open && mine !== "T") return;
        v.scn.goals[side] = goalText(g, s.win[side]);
      });
    }
    if (over) v.result = clone(g.result);
    return v;
  };
  function buffText(g, list) {
    return list.map(function (e) { return e.gain ? statN(g, e.gain) + " +" + e.n : e.xatk ? "每回合可以攻擊 " + (1 + e.n) + " 次" : ""; }).filter(Boolean).join("、");
  }
  function partName(g, p) { var sk = PK(g).skins[(g.scn.skin || {})[p.id]]; return sk ? sk.n : OM.PARTS[p.part].n; }
  function goalText(g, expr) {
    if (typeof expr === "string") {
      var p = part(g, expr), own = OM.PARTS[p.part].goal ? OM.PARTS[p.part].goal(g, p) : OM.PARTS[p.part].rule(g, p);
      // 有前置條件的零件：把前置條件一起寫出來
      return p.after ? "先完成：" + goalText(g, p.after) + "之後：" + own : own;
    }
    var list = (expr.all || expr.any).map(function (e) { return goalText(g, e); });
    return list.length === 1 ? list[0] : (expr.all ? "完成以下全部：" : "完成以下任一項：") + list.map(function (x, i) { return "（" + (i + 1) + "）" + x; }).join("");
  }

  // 規則零件和電腦玩家會用到的工具
  OM._ = { fail: fail, clone: clone, PK: PK, tx: tx, rnd: rnd, ri: ri, shuf: shuf, dice: dice, sum: sum, emit: emit, say: say, nm: nm, statN: statN, sideN: sideN,
    T: T, TD: TD, tname: tname, tileByKey: tileByKey, exits: exits, paths: paths, stepToward: stepToward, inPlay: inPlay, living: living, isActive: isActive, members: members, here: here,
    check: check, setStat: setStat, hurt: hurt, autoDmg: autoDmg, kill: kill, push: push, cur: cur, part: part, partOn: partOn, met: met, partName: partName, passive: passive, speed: speed,
    canAttack: canAttack, monName: monName, KIND: KIND, KIND_N: KIND_N, STATS: STATS };

  // ── 接上聚寶盆的房間（和其他桌遊同一套介面） ──
  if (E && E.Room) {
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
  }

  if (typeof module !== "undefined") module.exports = OM;
  root.MK_OMEN = OM;
})(typeof globalThis !== "undefined" ? globalThis : this, typeof Room !== "undefined" ? { Room: Room, fail: fail } : typeof require !== "undefined" ? require("./engine.js") : null);
