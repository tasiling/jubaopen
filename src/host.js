// 房主：在房主的瀏覽器裡執行遊戲引擎，處理大家送來的動作，再把每個人的畫面寫回資料庫
function MKHost(fb, code, me) {
  this.fb = fb;
  this.code = code;
  this.me = me;
  this.base = "rooms/" + code;
  this.room = null;
  this.done = {};
  this.notices = {};
  this.rejected = {};
  this.seen = {};
  this.queue = Promise.resolve();
  this.listeners = [];
  this.timers = [];
  this.flushing = false;
  this.stopped = false;
}

var MK_COUNT_DEFAULT = { relay: 10, guess: 10, timeline: 8, undercover: 3, justone: 13, hum: 2, keyword: 10, draw: 2, dice: 5, cards: 8, kwchain: 5, halli: 5, uno: 1, emoji: 1, quiz: 10, fill: 10, bingo: 1, nimmt: 1, letter: 3, big2: 3, sevens: 3, fishing: 3, chinese: 5, holdem: 15, blackjack: 8, tenhalf: 8, mjtw: 1, mjjp: 1 };
var MK_CATS = ["zh", "tw", "yue", "en", "kr", "jp", "ot"];

// 主題：每首歌依標籤（g）、出處（s）、年份判斷屬於哪些主題
var MK_THEMES = {
  hot: function (s) { return s.tags.indexOf("x") < 0 && s.tags.indexOf("kids") < 0; },
  ktv: function (s) { return s.tags.indexOf("ktv") >= 0; },
  "new": function (s) { return s.tags.indexOf("new") >= 0 || s.year >= 2024; },
  douyin: function (s) { return s.tags.indexOf("dy") >= 0; },
  drama: function (s) { return /^(偶像劇|台劇)/.test(s.src); },
  cdrama: function (s) { return /^(古裝劇|陸劇|港劇)/.test(s.src); },
  movie: function (s) { return /^電影/.test(s.src); },
  kdrama: function (s) { return /^韓劇/.test(s.src); },
  jdrama: function (s) { return /^日劇/.test(s.src); },
  anime: function (s) { return s.tags.indexOf("anime") >= 0 && !/^動畫電影/.test(s.src); },
  disney: function (s) { return /^動畫電影/.test(s.src); },
  kids: function (s) { return s.tags.indexOf("kids") >= 0; },
  folk: function (s) { return s.tags.indexOf("folk") >= 0; }
};
// 語言和主題要同時符合：例如選「華語」＋「新歌排行」，就只出華語的新歌
function mkThemeOk(s, themes, cats) {
  if (s.tags.indexOf("score") >= 0) return false; // 純配樂不能唱
  if (cats.indexOf(s.cat) < 0) return false;
  for (var i = 0; i < themes.length; i++) {
    var f = MK_THEMES[themes[i]];
    if (f && f(s)) return true;
  }
  return false;
}

// 指定歌手：合唱的歌（歌手用、分隔）只要其中一位被選到就算
function mkArtistList(st) {
  var a = st && st.artists;
  if (!a) return [];
  if (!Array.isArray(a)) a = Object.keys(a).sort(function (x, y) { return x - y; }).map(function (k) { return a[k]; });
  return a.filter(function (x) { return typeof x === "string" && x; });
}
function mkSplitArtists(name) { return String(name || "").split("、").map(function (x) { return x.trim(); }).filter(Boolean); }
function mkArtistOk(s, want) {
  if (s.tags && s.tags.indexOf("score") >= 0) return false;
  var low = want.map(function (x) { return x.toLowerCase(); });
  return mkSplitArtists(s.artist).some(function (a) { return low.indexOf(a.toLowerCase()) >= 0; });
}

// 內建歌單（bank.json，只載入一次）
MKHost.prototype.loadBank = function () {
  if (!this.bankPromise) {
    var cfg = window.MK_CONFIG || {}, fb = this.fb;
    this.bankPromise = Promise.all([
      fetch(cfg.bankUrl || "bank.json", { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error("讀不到內建歌單");
        return r.json();
      }),
      fb.get("previews").catch(function () { return null; })
    ]).then(function (res) {
      var b = res[0], cached = res[1] || {};
      var pu = cfg.previewBase || b.pre.u, pa = b.pre.a;
      // 每位歌手在歌單裡最早的年份、有幾首歌（給歌卡比大小用）
      var first = {}, cnt = {};
      b.songs.forEach(function (x) {
        cnt[x.a] = (cnt[x.a] || 0) + 1;
        if (x.y > 1900 && (!first[x.a] || x.y < first[x.a])) first[x.a] = x.y;
      });
      return b.songs.map(function (x) {
        var h = parseInt(x.k.slice(1), 16) || 0;
        var tags = (x.g || "").split(",").filter(Boolean);
        var known = tags.indexOf("ktv") >= 0;
        var diff = known || (x.y >= 2000 && x.y <= 2015) ? 1 : (x.y >= 1990 && x.y < 2020) || x.y === 0 ? 2 : 3;
        var s = {
          id: x.k, title: x.t, alts: x.x || [], artist: x.a, year: x.y, cat: x.c, difficulty: diff,
          tags: tags, src: x.s || "",
          prompt: "", answer: "", preview: x.p ? pu + x.p : "", art: x.r ? pa + x.r + "/200x200bb.jpg" : "",
          stopAt: 12 + (h % 121) / 10,
          artistFirst: first[x.a] || 0, artistCount: cnt[x.a] || 0
        };
        if (!x.p) {
          s.search = { kw: x.q || "" };
          if (x.st) s.store = x.st;
          var c = cached["v3_" + x.k];
          if (typeof c !== "string" && typeof cached["v2_" + x.k] === "string" && cached["v2_" + x.k] !== "nf2") c = cached["v2_" + x.k];
          if (typeof c !== "string" && typeof cached[x.k] === "string" && cached[x.k] !== "none") c = cached[x.k];
          if (typeof c === "string") {
            if (c === "nf3") s.search.failed = true;
            else { try { c = JSON.parse(c); s.preview = c.dz ? "dz:" + c.dz : c.u; s.art = c.a || ""; } catch (e) {} }
          }
        }
        return s;
      });
    });
    this.bankPromise.catch(function () {});
  }
  return this.bankPromise;
};

// 這局要用的歌：示範曲庫，或「內建歌單（依主題、語言篩選）＋自己在管理頁加的歌」
MKHost.prototype.library = function (room) {
  if (room.useDemo) return Promise.resolve(demoSongs());
  var fb = this.fb, st = room.settings || {}, cats = st.cats || ["zh"], themes = st.themes || ["hot"];
  var byArtist = st.pickBy === "artist" ? mkArtistList(st) : null;
  return Promise.all([
    this.loadBank().catch(function () { return []; }),
    fb.loadSongs().catch(function () { return []; }),
    fb.get("melodies").catch(function () { return null; })
  ]).then(function (r) {
    var mel = r[2] || {}, pending = [];
    var bank = [];
    r[0].forEach(function (s) {
      if (byArtist ? !mkArtistOk(s, byArtist) : !mkThemeOk(s, themes, cats)) return;
      if (!s.preview) { if (s.search && !s.search.failed) pending.push(s); return; }
      var m = mel[s.id + "_v2"]; // 舊的自動旋律（可能是從亂唱學來的）不再使用
      if (typeof m === "string") { try { s = Object.assign({}, s, { melody: JSON.parse(m) }); } catch (e) {} }
      bank.push(s);
    });
    var mine = byArtist ? r[1].filter(function (s) { return mkArtistOk(s, byArtist); }) : r[1];
    var all = bank.concat(mine);
    all.mineCount = mine.length;
    all.pending = pending;
    return all;
  });
};

MKHost.prototype.updateLibInfo = function () {
  var self = this, room = this.room;
  return Promise.all([this.library(room), this.loadBank().catch(function () { return []; })]).then(function (res) {
    var songs = res[0], cats = (room.settings && room.settings.cats) || ["zh"], themeCounts = {};
    Object.keys(MK_THEMES).forEach(function (t) {
      themeCounts[t] = res[1].filter(function (s) { return (s.preview || (s.search && !s.search.failed)) && mkThemeOk(s, [t], cats); }).length;
    });
    var look = self.lookStats || (self.lookStats = { ok: 0, nf: 0, err: 0 });
    room.libInfo = { count: songs.length, mine: songs.mineCount || 0, pending: songs.pending ? songs.pending.length : 0, themeCounts: themeCounts, look: look };
    self.flush();
    (songs.pending || []).forEach(function (s) { s.search.sel = true; });
    if (songs.pending && songs.pending.length) self.resolvePreviews(songs.pending);
    // 其他主題、語言還沒查過的新歌，也在背景慢慢查好存起來，之後選到就不用等
    var rest = res[1].filter(function (s) { return !s.preview && s.search && !s.search.failed; });
    if (rest.length) self.resolvePreviews(rest);
  }).catch(function () {});
};

// 沒有試聽的新歌：在房主的瀏覽器到 Apple 查，查到後存進資料庫給大家共用
var mkJsonpN = 0;
function mkGap() { return (window.MK_CONFIG && window.MK_CONFIG.resolveGapMs) || 3200; }
function mkJsonp(url, ms) {
  return new Promise(function (resolve, reject) {
    var cb = "mkhp" + (++mkJsonpN) + "x" + Math.floor(Math.random() * 1e6), sc = document.createElement("script"), done = false;
    var t = setTimeout(function () { if (done) return; finish(); reject(new Error("逾時")); }, ms || 9000);
    function finish() { done = true; clearTimeout(t); setTimeout(function () { delete window[cb]; }, 30000); sc.remove(); }
    window[cb] = function (d) { if (done) return; finish(); resolve(d); };
    sc.onerror = function () { if (done) return; finish(); reject(new Error("連線被拒")); };
    sc.onload = function () { setTimeout(function () { if (done) return; finish(); reject(new Error("沒有回應資料")); }, 300); };
    sc.src = url + "&callback=" + cb;
    document.head.appendChild(sc);
  });
}
function mkLoose(s) { return String(s || "").toLowerCase().replace(/[\s\-_.,，。！!？?、'’"()（）\[\]【】《》〈〉~～♪℃…:：]/g, ""); }
var mkT2S = null;
function mkLoadT2S() { return mkT2S || (mkT2S = mkLoadCC().then(function (c) { return c && c.t2s; })); }
// ── Deezer（Apple 找不到時的備援）：試聽連結會過期，存的是歌曲編號，播放前再換成新連結 ──
function mkDzBase() { return (window.MK_CONFIG && window.MK_CONFIG.deezerBase) || "https://api.deezer.com"; }
function mkDeezerFind(q, t2s, score) {
  var qs = [q];
  if (t2s && t2s(q) !== q) qs.push(t2s(q));
  var j = 0, errs = 0, lastErr = "", weak = null;
  function one() {
    if (j >= qs.length) return { weak: weak, err: errs === qs.length ? lastErr || "連線失敗" : "" };
    var term = qs[j++];
    return mkJsonp(mkDzBase() + "/search?q=" + encodeURIComponent(term) + "&limit=20&output=jsonp").then(function (d) {
      if (d && d.error) throw new Error((d.error.message || "錯誤") + "");
      return d;
    }).then(function (d) {
      var best = null;
      ((d && d.data) || []).forEach(function (t) {
        if (!t || !t.preview || !t.id) return;
        var r = { trackName: t.title, artistName: t.artist && t.artist.name, collectionName: t.album && t.album.title };
        var hit = { dz: String(t.id), a: (t.album && (t.album.cover_medium || t.album.cover)) || "" };
        var sc = score(r);
        if (sc === 2 && !best) best = hit; else if (sc === 1 && !weak) weak = hit;
      });
      if (best) return { best: best };
      return new Promise(function (ok) { setTimeout(ok, 400); }).then(one);
    }, function (e) { errs++; lastErr = e.message; return new Promise(function (ok) { setTimeout(ok, 400); }).then(one); });
  }
  return one();
}
var mkDzCache = {};
function mkResolveAudio(url) {
  if (!url || String(url).indexOf("dz:") !== 0) return Promise.resolve(url);
  var id = String(url).slice(3), c = mkDzCache[id], now = Date.now();
  if (c && c.exp - now > 90000) return Promise.resolve(c.url);
  return mkJsonp(mkDzBase() + "/track/" + encodeURIComponent(id) + "?output=jsonp").then(function (d) {
    var u = d && !d.error && d.preview;
    if (!u) throw new Error("這首在你這裡沒有試聽");
    var m = /exp=(\d+)/.exec(u);
    mkDzCache[id] = { url: u, exp: m ? Number(m[1]) * 1000 : now + 10 * 60000 };
    return u;
  });
}
var MK_STORES = { zh: ["TW", "CN"], tw: ["TW"], yue: ["HK", "TW"], jp: ["TW", "JP"], kr: ["TW", "KR"], en: ["TW", "US"], ot: ["TW", "US"] };
MKHost.prototype.findPreview = function (s) {
  var cfg = window.MK_CONFIG || {}, base = cfg.itunesBase || "https://itunes.apple.com";
  return Promise.all([mkLoadS2T(), mkLoadT2S()]).then(function (cv) {
    var s2t = cv[0] || function (x) { return x; }, t2s = cv[1] || function (x) { return x; };
    function L(x) { return mkLoose(s2t(String(x || ""))); }
    var want = [s.title].concat(s.alts || []).map(L).filter(Boolean);
    var artists = String(s.artist).split(/[、&,，\/]/).map(L).filter(Boolean);
    var kw = L(s.search.kw);
    var stores = s.store ? [s.store] : [];
    (MK_STORES[s.cat] || ["TW"]).forEach(function (st) { if (stores.indexOf(st) < 0) stores.push(st); });
    stores = stores.slice(0, 2);
    var q = s.title + " " + (s.search.kw || String(s.artist).split(/[、&,]/)[0]);
    function score(r) {
      var tn = L(r.trackName);
      if (!want.some(function (w) { return tn.indexOf(w) >= 0 || (tn.length >= 2 && w.indexOf(tn) >= 0); })) return 0;
      var who = L(r.artistName) + "|" + L(r.collectionName);
      if (kw) return who.indexOf(kw) >= 0 ? 2 : 0;
      if (artists.some(function (a) { return who.indexOf(a) >= 0; })) return 2;
      var core = L(String(r.trackName || "").replace(/\s*[（(\[【].*$/, "").replace(/\s+-\s+.*$/, ""));
      return core.length >= 2 && want.indexOf(core) >= 0 ? 1 : 0;
    }
    var i = 0, errs = 0, lastErr = "", weak = null;
    function finish() {
      return mkDeezerFind(q, s.cat === "zh" || s.cat === "tw" ? t2s : null, score).then(function (dz) {
        if (dz.best) return dz.best;
        if (weak) return weak;
        if (dz.weak) return dz.weak;
        var appleErr = errs === stores.length;
        // 有一邊連不上就先不算「找不到」，下次再查
        if (appleErr && dz.err) return { err: "Apple 和 Deezer 都連不上：" + (lastErr || dz.err) };
        if (appleErr || dz.err) return { err: appleErr ? "Apple：" + (lastErr || "連線失敗") : "Deezer：" + dz.err };
        return null;
      });
    }
    function next() {
      if (i >= stores.length) return finish();
      var st = stores[i++];
      var term = st === "CN" ? t2s(q) : q;
      return mkJsonp(base + "/search?term=" + encodeURIComponent(term) + "&country=" + st + "&media=music&entity=song&limit=20").then(function (d) {
        var list = (d.results || []).filter(function (r) { return r.previewUrl; }), best = null;
        list.forEach(function (r) { var sc = score(r); if (sc === 2 && !best) best = r; else if (sc === 1 && !weak) weak = { u: r.previewUrl, a: (r.artworkUrl100 || "").replace("100x100", "200x200") }; });
        if (best) return { u: best.previewUrl, a: (best.artworkUrl100 || "").replace("100x100", "200x200") };
        return new Promise(function (ok) { setTimeout(ok, mkGap()); }).then(next);
      }, function (e) { errs++; lastErr = e.message; return new Promise(function (ok) { setTimeout(ok, mkGap() * 3); }).then(next); });
    }
    return next();
  });
};
MKHost.prototype.resolvePreviews = function (list) {
  var self = this;
  this.resolveQueue = this.resolveQueue || [];
  list.forEach(function (s) { if (!s.search.queued) { s.search.queued = true; self.resolveQueue.push(s); } });
  if (this.resolving) return;
  this.resolving = true;
  (function step() {
    if (self.stopped || !self.resolveQueue.length) { self.resolving = false; return; }
    var s = self.resolveQueue.shift();
    var st = self.lookStats || (self.lookStats = { ok: 0, nf: 0, err: 0 });
    self.findPreview(s).then(function (found) {
      if (found && (found.u || found.dz)) {
        s.preview = found.dz ? "dz:" + found.dz : found.u; s.art = found.a; st.ok++;
        if (found.dz) st.dz = (st.dz || 0) + 1;
        self.fb.put("previews/v3_" + s.id, JSON.stringify(found.dz ? { dz: found.dz, a: found.a } : { u: found.u, a: found.a })).catch(function () {});
      } else if (found && found.err) {
        // 連不上 Apple：這次先跳過，不記成「找不到」，下次開房再試
        s.search.failed = true; st.err++; st.lastErr = found.err;
      } else {
        s.search.failed = true; st.nf++;
        self.fb.put("previews/v3_" + s.id, "nf3").catch(function () {});
      }
      var info = self.room && self.room.libInfo;
      if (info) {
        info.look = st;
        if (s.search.sel && info.pending > 0) { info.pending--; if (found && (found.u || found.dz)) info.count++; }
        self.flush();
      }
    }, function () { s.search.failed = true; }).then(function () { setTimeout(step, mkGap()); });
  })();
};

MKHost.prototype.makeRoom = function (opts) {
  var self = this;
  return new Room(this.code, {
    mode: opts.mode,
    demo: opts.demo,
    now: function () { return self.fb.now(); },
    onChange: function () { self.flush(); },
    onLearn: function (id, ref) {
      if (/^demo/.test(String(id))) return;
      var path = /^b[0-9a-f]+$/.test(String(id)) ? "melodies/" + id + "_v2" : "songs/" + id + "/melody";
      self.fb.put(path, JSON.stringify(ref)).catch(function () {});
    }
  });
};

// 新開房間：fresh = { name, mode, demo }；接手房間：snap = 原房主存下的狀態
MKHost.prototype.init = function (fresh, snap) {
  var self = this;
  var ready;
  if (snap) {
    this.room = this.makeRoom({ mode: snap.mode, demo: snap.useDemo });
    var probe = { useDemo: snap.useDemo, settings: snap.settings };
    var SM = Room.modes[snap.mode];
    var noSongs = SM && !(typeof SM.needsSongs === "function" ? SM.needsSongs({ settings: snap.settings || {} }) : SM.needsSongs);
    ready = (snap.status === "lobby" || noSongs ? Promise.resolve([]) : this.library(probe).catch(function () { return []; })).then(function (songs) {
      self.room.restore(snap, songs);
      self.room.hostId = self.me;
      self.room.addLog("房主換成 " + ((self.room.player(self.me) || {}).name || "新房主"));
    });
  } else {
    this.room = this.makeRoom(fresh);
    this.room.addPlayer(fresh.name, this.me);
    this.room.settings.cats = ["zh"];
    this.room.settings.themes = ["hot"];
    if (MK_COUNT_DEFAULT[this.room.mode]) this.room.settings.questions = MK_COUNT_DEFAULT[this.room.mode];
    ready = Promise.resolve();
  }
  return ready.then(function () {
    self.listeners.push(self.fb.listen(self.base + "/actions", function (d) { self.onActions(d || {}); }));
    self.listeners.push(self.fb.listen(self.base + "/players", function (d) { self.seen = d || {}; }));
    self.timers.push(setInterval(function () { self.heartbeat(); }, 5000));
    self.updateLibInfo();
    return self.flush();
  });
};

MKHost.prototype.stop = function () {
  this.stopped = true;
  this.listeners.forEach(function (l) { l.close(); });
  this.timers.forEach(function (t) { clearInterval(t); });
  if (this.room) this.room.clearTimer();
};

MKHost.prototype.heartbeat = function () {
  if (this.stopped) return;
  var changed = false, now = this.fb.now(), self = this;
  this.room.players.forEach(function (p) {
    var s = self.seen[p.id];
    var on = p.id === self.me || !!(s && s.seen && now - s.seen < 25000);
    if (p.connected !== on) { p.connected = on; changed = true; }
  });
  if (changed) this.flush();
  else this.fb.patch(this.base + "/meta", { hb: FB.SV }).catch(function () {});
};

MKHost.prototype.onActions = function (all) {
  var self = this;
  var keys = Object.keys(all).sort().filter(function (k) { return !self.done[k]; });
  if (!keys.length) return;
  keys.forEach(function (k) { self.done[k] = 1; });
  this.queue = this.queue.then(function () {
    var chain = Promise.resolve();
    keys.forEach(function (k) { chain = chain.then(function () { return self.handle(all[k] || {}); }); });
    return chain.then(function () {
      var del = {};
      keys.forEach(function (k) { del[k] = null; });
      self.fb.patch(self.base + "/actions", del).catch(function () {});
      return self.flush();
    });
  });
};

MKHost.prototype.notice = function (pid, msg) {
  var old = this.notices[pid];
  this.notices[pid] = { seq: (old ? old.seq : 0) + 1, msg: msg };
};

MKHost.prototype.handle = function (a) {
  var room = this.room, pid = a.pid, self = this;
  if (!pid || this.stopped) return Promise.resolve();
  var p = Promise.resolve().then(function () {
    if (a.t === "join") {
      var me = room.player(pid);
      if (me) { me.connected = true; return; }
      room.addPlayer(a.name, pid);
      delete self.rejected[pid];
      return;
    }
    if (!room.player(pid)) return;
    switch (a.t) {
      case "again":
        room.restart(pid);
        /* falls through */
      case "start":
        if (room.hostId !== pid) fail("只有房主可以開始遊戲");
        if (room.settings.wishes) Object.keys(room.settings.wishes).forEach(function (k) { if (room.settings.wishes[k] === room.mode || (room.mode === "kwchain" && room.settings.wishes[k] === "keyword")) delete room.settings.wishes[k]; });
        self.fb.del(self.base + "/canvas").catch(function () {});
        var MM = Room.modes[room.mode];
        if (MM && !(typeof MM.needsSongs === "function" ? MM.needsSongs(room) : MM.needsSongs)) return room.start(pid, []);
        var pickArtist = !room.useDemo && room.settings.pickBy === "artist";
        if (pickArtist && !mkArtistList(room.settings).length) fail("請先選至少一位歌手");
        return self.library(room).then(function (songs) {
          if (pickArtist && songs.length < 5) fail("這幾位歌手目前能用的歌只有 " + songs.length + " 首" + (songs.pending && songs.pending.length ? "（還有 " + songs.pending.length + " 首在找試聽，稍等一下）" : "") + "，至少要 5 首，請再多選幾位歌手");
          room.start(pid, songs);
        });
      case "play": return room.play(pid, a.cardId, a.target);
      case "endPlay": return room.endPlay(pid);
      case "discard": return room.discard(pid, Array.isArray(a.ids) ? a.ids : Object.values(a.ids || {}));
      case "act": return room.act(pid, a.a, a);
      case "restart": self.fb.del(self.base + "/canvas").catch(function () {}); return room.restart(pid);
      case "kick": return room.removePlayer(pid, a.target);
      case "wish": return room.wish(pid, typeof a.mode === "string" && (a.mode === "kill" || a.mode === "relay" || a.mode === "guess" || Room.modes[a.mode]) ? a.mode : "");
      case "leave": if (room.status === "lobby") room.removePlayer(pid, pid); return;
      case "settings":
        if (room.hostId !== pid) fail("只有房主可以改設定");
        if (room.status !== "lobby") fail("遊戲已經開始");
        if (a.mode && (a.mode === "kill" || a.mode === "relay" || a.mode === "guess" || Room.modes[a.mode]) && a.mode !== room.mode) {
          room.mode = a.mode;
          if (MK_COUNT_DEFAULT[a.mode]) room.settings.questions = MK_COUNT_DEFAULT[a.mode];
        }
        if (typeof a.demo === "boolean") { room.useDemo = a.demo; self.updateLibInfo(); }
        if (a.humStyle === "hum" || a.humStyle === "zhuyin") room.settings.humStyle = a.humStyle;
        if (a.liarDevil === "on" || a.liarDevil === "off") room.settings.liarDevil = a.liarDevil;
        if (a.unoStack === "on" || a.unoStack === "off") room.settings.unoStack = a.unoStack;
        if (a.masqSet === "classic" || a.masqSet === "random") room.settings.masqSet = a.masqSet;
        if (a.bots !== undefined && Number(a.bots) >= 0 && Number(a.bots) <= 7) room.settings.bots = Math.floor(Number(a.bots));
        if (a.banker === "cpu" || a.banker === "rotate") room.settings.banker = a.banker;
        if (["auto", "easy", "normal", "hard"].indexOf(a.guessLevel) >= 0) room.settings.guessLevel = a.guessLevel;
        if (a.drawSource === "words" || a.drawSource === "songs") { room.settings.drawSource = a.drawSource; if (a.drawSource === "songs") self.updateLibInfo(); }
        if (typeof a.themes === "string") {
          var th = a.themes.split(",").filter(function (t) { return MK_THEMES[t]; });
          if (!th.length) fail("至少要選一個主題");
          room.settings.themes = th;
          self.updateLibInfo();
        }
        if (typeof a.cats === "string") {
          var cats = a.cats.split(",").filter(function (c) { return MK_CATS.indexOf(c) >= 0; });
          if (!cats.length) fail("至少要選一種語言");
          room.settings.cats = cats;
          self.updateLibInfo();
        }
        if (a.pickBy === "theme" || a.pickBy === "artist") { room.settings.pickBy = a.pickBy; self.updateLibInfo(); }
        if (typeof a.artists === "string") {
          var seenA = {};
          room.settings.artists = a.artists.split("|").map(function (x) { return x.trim().slice(0, 40); }).filter(function (x) {
            var k = x.toLowerCase();
            if (!x || seenA[k]) return false;
            seenA[k] = 1; return true;
          }).slice(0, 12);
          self.updateLibInfo();
        }
        if (a.questions) room.settings.questions = Math.max(1, Math.min(99, Number(a.questions) || 10));
        return;
    }
  });
  return p.catch(function (e) {
    if (e instanceof GameError) {
      self.notice(pid, e.message);
      if (a.t === "join") self.rejected[pid] = true;
    } else console.error(e);
  });
};

// ── 歌詞：遊戲進行時才到 LRCLIB（公開的歌詞資料庫）查，只放在房主的瀏覽器裡用來比對，不存進資料庫 ──
var mkS2T = null;
// 簡繁轉換（opencc-js 完整版，一次載入兩個方向）
var mkCC = null;
function mkLoadCC() {
  if (!mkCC) {
    var cfg = window.MK_CONFIG || {};
    mkCC = new Promise(function (resolve) {
      function make() {
        try {
          var c = { s2t: window.OpenCC.Converter({ from: "cn", to: "tw" }), t2s: window.OpenCC.Converter({ from: "tw", to: "cn" }) };
          window.MK_S2T = c.s2t; // 歌詞填空比對玩家打的字（簡體也算對）
          return c;
        } catch (e) { return null; }
      }
      if (window.OpenCC) return resolve(make());
      var sc = document.createElement("script");
      sc.src = cfg.openccUrl || "https://cdn.jsdelivr.net/npm/opencc-js@1.0.5/dist/umd/full.js";
      sc.onload = function () { resolve(make()); };
      sc.onerror = function () { resolve(null); };
      document.head.appendChild(sc);
    });
  }
  return mkCC;
}
function mkLoadS2T() { return mkS2T || (mkS2T = mkLoadCC().then(function (c) { return c && c.s2t; })); }
function mkLrcText(rec) {
  var txt = rec.plainLyrics || (rec.syncedLyrics || "").replace(/\[[^\]]*\]/g, "");
  return txt.split(/\n/).map(function (l) { return l.trim(); }).filter(function (l) {
    return l && !/^(作詞|作曲|編曲|製作|監製|词|曲|编曲|制作|lyrics|composer|written)\s*[:：]/i.test(l);
  }).join("\n");
}
MKHost.prototype.fetchLyrics = function (s) {
  if (!s || s.answer || s.lyricsAll || s.lyricsTried || /^demo/.test(String(s.id))) return;
  s.lyricsTried = true;
  var cfg = window.MK_CONFIG || {}, base = cfg.lrclibBase || "https://lrclib.net";
  var titles = [s.title].concat(s.alts || []), artist = s.artist.split(/[、&,]/)[0];
  var want = titles.map(mkLoose), who = mkLoose(artist);
  var urls = [];
  titles.forEach(function (t) { urls.push(base + "/api/search?track_name=" + encodeURIComponent(t) + "&artist_name=" + encodeURIComponent(artist)); });
  urls.push(base + "/api/search?q=" + encodeURIComponent(titles[0] + " " + artist));
  function pickRec(list) {
    return (list || []).filter(function (r) {
      if (r.instrumental || !(r.plainLyrics || r.syncedLyrics)) return false;
      var tn = mkLoose(r.trackName), an = mkLoose(r.artistName);
      return want.some(function (w) { return w && (tn.indexOf(w) >= 0 || w.indexOf(tn) >= 0); }) && (!who || an.indexOf(who) >= 0 || who.indexOf(an) >= 0);
    })[0];
  }
  var i = 0;
  function next() {
    if (i >= urls.length) return Promise.resolve(null);
    return fetch(urls[i++]).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      var rec = pickRec(list);
      return rec ? rec : next();
    }, next);
  }
  next().then(function (rec) {
    if (!rec) return;
    var txt = mkLrcText(rec);
    if (!txt) return;
    if (["zh", "tw", "yue"].indexOf(s.cat) < 0 && s.cat) { s.lyricsAll = txt; return; }
    return mkLoadS2T().then(function (conv) { s.lyricsAll = conv ? conv(txt) : txt; });
  }).catch(function () {});
};
// 有人要唱之前（選項出現、題目出現）先把可能會唱的歌的歌詞查好
MKHost.prototype.prefetchLyrics = function () {
  var pd = this.room && this.room.pending, self = this, ms = this.room && this.room.ms;
  // 歌卡比大小：手牌上的歌先查歌詞，比「歌詞最多」時才有資料
  if (ms && (ms.hands || ms.lyricWant) && this.room.songs) {
    var byId = {};
    this.room.songs.forEach(function (s) { byId[s.id] = s; });
    if (ms.hands) Object.keys(ms.hands).forEach(function (k) { ms.hands[k].forEach(function (id) { if (typeof id === "string" && byId[id]) self.fetchLyrics(byId[id]); }); });
    // 歌詞填空、快問快答：先把可能出題的歌的歌詞查好
    if (ms.lyricWant) { mkLoadCC(); ms.lyricWant.forEach(function (id) { if (byId[id]) self.fetchLyrics(byId[id]); }); }
  }
  if (!pd || this.room.useDemo) return;
  var list = [];
  if (pd.song) list.push(pd.song);
  if (pd.sing && pd.sing.song) list.push(pd.sing.song);
  if (pd.kind !== "guess" && Array.isArray(pd.options)) list = list.concat(pd.options);
  list.forEach(function (s) { self.fetchLyrics(s); });
};

MKHost.prototype.flush = function () {
  var self = this;
  if (this.flushing || this.stopped) return this.flushing || Promise.resolve();
  this.flushing = Promise.resolve().then(function () {
    self.flushing = false;
    if (self.stopped) return;
    var room = self.room, patch = { engine: JSON.stringify(room.snapshot(), function (k, v) { return k === "lyricsAll" ? undefined : v; }), "meta/hb": FB.SV };
    self.prefetchLyrics();
    var gc = room.ms && room.ms.gc;
    if (gc && gc.length) gc.splice(0).forEach(function (k) { self.fb.del(self.base + "/canvas/" + k).catch(function () {}); });
    room.players.forEach(function (p) {
      var v = room.view(p.id);
      v.notice = self.notices[p.id] || null;
      patch["view/" + p.id] = JSON.stringify(v);
    });
    Object.keys(self.rejected).forEach(function (pid) {
      if (!room.player(pid)) patch["view/" + pid] = JSON.stringify({ rejected: true, notice: self.notices[pid] || null });
    });
    return self.fb.patch(self.base, patch).catch(function (e) { console.error(e); });
  });
  return this.flushing;
};
