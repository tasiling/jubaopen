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
  this.aliveAt = Date.now();
  this.dirty = false; // 有更新還沒寫出去
  this.sending = Promise.resolve();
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
  folk: function (s) { return s.tags.indexOf("folk") >= 0; },
  mermaid: function (s) { return s.tags.indexOf("mermaid") >= 0; }
};
// 專屬歌單：不分語言，選了就整份都出
var MK_THEME_ANYLANG = { mermaid: 1 };
// 語言和主題要同時符合：例如選「華語」＋「新歌排行」，就只出華語的新歌
function mkThemeOk(s, themes, cats) {
  if (s.tags.indexOf("score") >= 0) return false; // 純配樂不能唱
  var langOk = cats.indexOf(s.cat) >= 0;
  for (var i = 0; i < themes.length; i++) {
    var f = MK_THEMES[themes[i]];
    if (f && (langOk || MK_THEME_ANYLANG[themes[i]]) && f(s)) return true;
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
          // x.o：放在網站上的自家音檔（專屬歌單），路徑不接 Apple 的網址
          prompt: "", answer: "", preview: x.p ? (x.o ? (cfg.ownBase || "") + x.p : pu + x.p) : "", art: x.r ? (x.o ? (cfg.ownBase || "") + x.r : pa + x.r + "/200x200bb.jpg") : "",
          stopAt: 12 + (h % 121) / 10,
          artistFirst: first[x.a] || 0, artistCount: cnt[x.a] || 0
        };
        // 自家音檔有好幾段片段：每段有自己的 id（學到的旋律跟著片段走），選歌時每局隨機挑一段
        if (x.v && x.v.length) {
          s.variants = [{ id: s.id, preview: s.preview, stopAt: s.stopAt }].concat(x.v.map(function (p, i) {
            var vid = x.k + (i + 1), vh = parseInt(vid.slice(-7), 16) || 0;
            return { id: vid, preview: (cfg.ownBase || "") + p, stopAt: 12 + (vh % 121) / 10 };
          }));
        }
        // 內建的 Apple 片段已經下架（有人玩的時候發現、房主也確認過）：當成沒有片段，重新查一個
        var gone = x.p && !x.o && typeof cached["bad1_" + x.k] === "string";
        if (gone) { s.preview = ""; s.art = ""; }
        if (!x.p || gone) {
          s.search = { kw: x.q || "", redo: gone };
          if (x.st) s.store = x.st;
          // 代號 v4_、r2_：不收卡拉OK 和鋼琴版的規則查到的；更早的（v3_、r1_…）不再使用
          var c = cached[(gone ? "r2_" : "v4_") + x.k];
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
  var self = this;
  return Promise.all([
    this.loadBank().catch(function () { return []; }),
    fb.loadSongs().catch(function () { return []; }),
    fb.get("melodies").catch(function () { return null; })
  ]).then(function (r) {
    if (!byArtist || !byArtist.length) return r.concat([[]]);
    return self.artistExtras(byArtist, r[0]).catch(function () { return []; }).then(function (x) { return r.concat([x]); });
  }).then(function (r) {
    var mel = r[2] || {}, pending = [];
    var bank = [];
    r[0].forEach(function (s) {
      if (byArtist ? !mkArtistOk(s, byArtist) : !mkThemeOk(s, themes, cats)) return;
      if (s.variants) { var v = s.variants[Math.floor(Math.random() * s.variants.length)]; s = Object.assign({}, s, { id: v.id, preview: v.preview, stopAt: v.stopAt }); delete s.variants; }
      if (!s.preview) { if (s.search && !s.search.failed) pending.push(s); return; }
      var m = mel[s.id + "_v2"]; // 舊的自動旋律（可能是從亂唱學來的）不再使用
      if (typeof m === "string") { try { s = Object.assign({}, s, { melody: JSON.parse(m) }); } catch (e) {} }
      bank.push(s);
    });
    var mine = byArtist ? r[1].filter(function (s) { return mkArtistOk(s, byArtist); }) : r[1];
    // 整批查歌手時查到的歌，剛好是歌單裡還沒有試聽的：直接補上，不用一首一首再查
    if (pending.length && r[3] && r[3].length) {
      var need = {};
      pending.forEach(function (s) { mkSplitArtists(s.artist).forEach(function (a) { [s.title].concat(s.alts || []).forEach(function (t) { need[a.toLowerCase() + "|" + mkLoose(t)] = s; }); }); });
      r[3].forEach(function (x) {
        [x.song.title].concat(x.song.alts || []).some(function (t) {
          var s = need[x.name.toLowerCase() + "|" + mkLoose(t)];
          if (!s) return false;
          if (!s.preview) { self.saveFound(s, { u: x.song.preview, a: x.song.art || "" }); bank.push(s); }
          return true;
        });
      });
      pending = pending.filter(function (s) { return !s.preview; });
    }
    // 歌單外補抓的歌：和歌單（含還在查試聽的）、自己加的歌同名就不重複，每位歌手最多補 60 首
    var have = {}, extra = [];
    function mark(s) { mkSplitArtists(s.artist).forEach(function (a) { [s.title].concat(s.alts || []).forEach(function (t) { have[a.toLowerCase() + "|" + mkLoose(t)] = 1; }); }); }
    bank.forEach(mark); pending.forEach(mark); mine.forEach(mark);
    var firstY = {}, cntA = {};
    (r[3] || []).forEach(function (x) {
      var key = x.name.toLowerCase() + "|" + mkLoose(x.song.title), id = x.song.id;
      if (have[key] || have["#" + id] || (cntA[x.name] || 0) >= 60) return;
      have[key] = 1; have["#" + id] = 1;
      var y = x.song.year || 0, h = parseInt(String(id).replace(/\D/g, "").slice(-6), 10) || 0;
      var s = {
        id: id, title: x.song.title, alts: x.song.alts || [], artist: x.name, year: y, cat: x.cat || "zh",
        difficulty: y >= 2000 && y <= 2015 ? 1 : (y >= 1990 && y < 2020) || !y ? 2 : 3,
        tags: ["am"], src: "", prompt: "", answer: "", preview: x.song.preview, art: x.song.art || "", stopAt: 12 + (h % 121) / 10
      };
      var m = mel[id + "_v2"];
      if (typeof m === "string") { try { s.melody = JSON.parse(m); } catch (e) {} }
      cntA[x.name] = (cntA[x.name] || 0) + 1;
      if (y > 1900 && (!firstY[x.name] || y < firstY[x.name])) firstY[x.name] = y;
      extra.push(s);
    });
    extra.forEach(function (s) { s.artistFirst = firstY[s.artist] || 0; s.artistCount = cntA[s.artist] || 0; });
    var all = bank.concat(extra).concat(mine);
    // 這個房間裡放不出來的歌先不要再出（剩太少首時例外）
    var dead = (self.room && self.room.deadSongs) || {}, noDz = self.room && self.room.noDz;
    var ok = all.filter(function (s) { return !dead[s.id] && !(noDz && String(s.preview).indexOf("dz:") === 0); });
    if (ok.length >= 30 && ok.length < all.length) all = ok;
    all.amCount = extra.length;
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
    if (room.settings && room.settings.pickBy === "artist") {
      var per = {};
      mkArtistList(room.settings).forEach(function (n) { per[n] = songs.filter(function (s) { return mkArtistOk(s, [n]); }).length; });
      room.libInfo.artistCounts = per;
      room.libInfo.amCount = songs.amCount || 0;
      room.libInfo.amState = self.amState || {};
    }
    self.flush();
    res[1].forEach(function (s) { if (s.search) s.search.sel = false; });
    // 伺服器只在玩音樂遊戲時才查歌；玩別的遊戲時可以休息，不佔額度
    var UM = Room.modes[room.mode];
    if (self.server && UM && !(typeof UM.needsSongs === "function" ? UM.needsSongs(room) : UM.needsSongs)) return;
    (songs.pending || []).forEach(function (s) { s.search.sel = true; });
    if (songs.pending && songs.pending.length) self.resolvePreviews(songs.pending);
    // 其他主題、語言還沒查過的新歌，也在背景慢慢查好存起來，之後選到就不用等
    var rest = res[1].filter(function (s) { return !s.preview && s.search && !s.search.failed; });
    if (self.server) rest = rest.slice(0, 25); // 伺服器的額度有限：每次只多查一些，查到的大家共用，幾次之後就都有了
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
// ── Apple 的搜尋 ──
// iPhone 查 /search 會被 Apple 轉去「音樂」App（musics://…），網頁拿不到資料；//search 照常回資料。
// 先用這台裝置會通的那一種，都沒通過才換另一種；兩種都不通就先停一陣子，歌改到 Deezer 查，不要每首都等
var MK_AM_WAYS = ["/search?", "//search?"];
var mkAm = { way: /iPhone|iPod/.test((typeof navigator !== "undefined" && navigator.userAgent) || "") ? 1 : 0, ok: false, bad: 0, until: 0 };
function mkAppleDown() { return Date.now() < mkAm.until; }
function mkAppleReset() { mkAm.ok = false; mkAm.bad = 0; mkAm.until = 0; }
function mkWait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function mkAppleSearch(query, ms) {
  var base = (window.MK_CONFIG && window.MK_CONFIG.itunesBase) || "https://itunes.apple.com";
  if (mkAppleDown()) return Promise.reject(new Error("連線被拒"));
  function go(w) { return mkJsonp(base + MK_AM_WAYS[w] + query, ms).then(function (d) { mkAm.way = w; mkAm.ok = true; mkAm.bad = 0; return d; }); }
  return go(mkAm.way).catch(function (e) {
    if (mkAm.ok) { if (++mkAm.bad >= 3) { mkAm.bad = 0; mkAm.until = Date.now() + 3 * 60000; } throw e; } // 之前通過：多半是查太快被擋，換網址沒有用
    return mkWait(Math.min(mkGap(), 1200)).then(function () { return go(1 - mkAm.way); }).catch(function (e2) { mkAm.until = Date.now() + 10 * 60000; throw e2; });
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
    if (!u) {
      // why：gone＝真的沒有（下架、地區限制），net＝一時連不上或查太多次，可以再試
      var err = new Error("這首在你這裡沒有試聽");
      err.why = d && d.error && Number(d.error.code) === 4 ? "net" : "gone";
      throw err;
    }
    var m = /exp=(\d+)/.exec(u);
    mkDzCache[id] = { url: u, exp: m ? Number(m[1]) * 1000 : now + 10 * 60000 };
    return u;
  });
}
// 歌手在 Apple、Deezer 上只寫英文名的：知道英文名，才分得出是本人還是同名的別首歌
var MK_ALSO = { "薛之謙": ["Joker Xue", "Jacky Xue"] };
var MK_STORES = { zh: ["TW", "CN"], tw: ["TW"], yue: ["HK", "TW"], jp: ["TW", "JP"], kr: ["TW", "KR"], en: ["TW", "US"], ot: ["TW", "US"] };
// 不是原唱原版的不採用：卡拉OK、純伴奏、鋼琴版、音樂盒、水晶音樂、混音、加速版、好幾首連唱的組曲。歌名本來就有這些字的歌不算
var MK_COVER = /カラオケ|karaoke|原曲歌手|オリジナル(歌手|アーティスト)|originally performed|オルゴール|orgel|music box|八音盒|歌っちゃ王|純音樂|纯音乐|伴奏|伴唱|off vocal|instrumental|medley|メドレー|串燒|(\s\/\s[^\/]+){3,}|(?:[(（[【][^)）\]】]*|\s[-–—]\s.*)(piano|ピアノ|鋼琴|钢琴|remix|sped up|slowed)/i;
var MK_COVER_WHO = /クリスタルメロディー|crystal mel|α波|アルファ波|リラクシング|relaxing|ピアノ|piano|鋼琴|钢琴|オルゴール|orgel|music box|八音盒|karaoke|カラオケ/i;
function mkIsCover(r, s) {
  if (MK_COVER.test(r.trackName || "") && !MK_COVER.test([s.title].concat(s.alts || []).join(" "))) return true;
  if (MK_COVER_WHO.test(s.artist || "")) return false;
  return MK_COVER_WHO.test(r.artistName || "") || MK_COVER.test(r.artistName || "") || /カラオケ|karaoke|オルゴール|music box|八音盒|ピアノ|piano collection|鋼琴純音樂|鋼琴搖籃曲|lullaby/i.test(r.collectionName || "");
}
MKHost.prototype.findPreview = function (s) {
  return Promise.all([mkLoadS2T(), mkLoadT2S()]).then(function (cv) {
    var s2t = cv[0] || function (x) { return x; }, t2s = cv[1] || function (x) { return x; };
    function L(x) { return mkLoose(s2t(String(x || ""))); }
    var want = [s.title].concat(s.alts || []).map(L).filter(Boolean);
    var names = String(s.artist).split(/[、&,，\/]/).map(function (x) { return x.trim(); }).filter(Boolean), also = [];
    names.forEach(function (n) { also = also.concat(MK_ALSO[n] || []); });
    var artists = names.concat(also).map(L).filter(Boolean), han = /[\u4e00-\u9fff]/;
    var strict = (s.cat === "zh" || s.cat === "tw" || s.cat === "yue") && han.test(names.join(""));
    var kw = L(s.search.kw);
    var stores = s.store ? [s.store] : [];
    (MK_STORES[s.cat] || ["TW"]).forEach(function (st) { if (stores.indexOf(st) < 0) stores.push(st); });
    stores = stores.slice(0, 2);
    var q = s.title + " " + (s.search.kw || String(s.artist).split(/[、&,]/)[0]);
    function score(r) {
      if (mkIsCover(r, s)) return 0;
      var tn = L(r.trackName);
      if (!want.some(function (w) { return tn.indexOf(w) >= 0 || (tn.length >= 2 && w.indexOf(tn) >= 0); })) return 0;
      var who = L(r.artistName) + "|" + L(r.collectionName);
      if (kw) return who.indexOf(kw) >= 0 ? 2 : 0;
      if (artists.some(function (a) { return who.indexOf(a) >= 0; })) return 2;
      // 歌手寫的是別人的中文名，或知道英文名卻對不上：同名的別首歌（例如張學友的〈情書〉），不要
      if (also.length || (strict && han.test(r.artistName || ""))) return 0;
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
      return mkAppleSearch("term=" + encodeURIComponent(term) + "&country=" + st + "&media=music&entity=song&limit=20").then(function (d) {
        var list = (d.results || []).filter(function (r) { return r.previewUrl; }), best = null;
        list.forEach(function (r) { var sc = score(r); if (sc === 2 && !best) best = r; else if (sc === 1 && !weak) weak = { u: r.previewUrl, a: (r.artworkUrl100 || "").replace("100x100", "200x200") }; });
        if (best) return { u: best.previewUrl, a: (best.artworkUrl100 || "").replace("100x100", "200x200") };
        return new Promise(function (ok) { setTimeout(ok, mkGap()); }).then(next);
      }, function (e) { errs++; lastErr = e.message; return mkWait(mkAppleDown() ? 0 : mkGap() * 3).then(next); });
    }
    return next();
  });
};
MKHost.prototype.saveFound = function (s, found) {
  s.preview = found.dz ? "dz:" + found.dz : found.u; s.art = found.a;
  this.fb.put("previews/" + (s.search.redo ? "r2_" : "v4_") + s.id, JSON.stringify(found.dz ? { dz: found.dz, a: found.a } : { u: found.u, a: found.a })).catch(function () {});
};
MKHost.prototype.resolvePreviews = function (list) {
  var self = this;
  this.resolveQueue = this.resolveQueue || [];
  list.forEach(function (s) { if (!s.search.queued) { s.search.queued = true; self.resolveQueue.push(s); } });
  if (this.resolving) return;
  this.resolving = true;
  (function step() {
    if (self.stopped || !self.resolveQueue.length) { self.resolving = false; return; }
    // 正在整批查歌手的歌：先讓它查完（Apple 一分鐘只給查大約 20 次）
    if (Object.keys(self.amBusy || {}).length) { setTimeout(step, 400); return; }
    // 這局選到的歌先查，其他主題的排後面
    var q = self.resolveQueue, at = 0;
    for (var i = 0; i < q.length; i++) if (q[i].search.sel) { at = i; break; }
    var s = q.splice(at, 1)[0], sel = !!s.search.sel, t0 = Date.now(), gen = self.lookGen || 0;
    if (s.preview || s.search.failed) { step(); return; }
    var st = self.lookStats || (self.lookStats = { ok: 0, nf: 0, err: 0 });
    self.findPreview(s).then(function (found) {
      if (found && (found.u || found.dz)) {
        self.saveFound(s, found); st.ok++;
        if (found.dz) st.dz = (st.dz || 0) + 1;
      } else if (found && found.err && gen !== (self.lookGen || 0)) {
        self.resolveQueue.unshift(s); return; // 查到一半房主按了「重新查詢」：這首重查，不算失敗
      } else if (found && found.err) {
        // 連不上：這次先跳過，不記成「找不到」，按「重新查詢」或下次開房再試
        s.search.failed = "net"; st.err++; st.lastErr = found.err;
      } else {
        s.search.failed = true; st.nf++;
        self.fb.put("previews/" + (s.search.redo ? "r2_" : "v4_") + s.id, "nf3").catch(function () {});
      }
      var info = self.room && self.room.libInfo;
      if (info) {
        info.look = st;
        if (s.search.sel && info.pending > 0) { info.pending--; if (found && (found.u || found.dz)) info.count++; }
        if (self.room.status === "lobby") self.flush(); // 查歌的進度只有等待室看得到，遊戲進行中不用為了它重傳整個房間
      }
    }, function () { s.search.failed = true; }).then(function () {
      // Apple 停查時只問 Deezer，可以快一點；背景慢慢查的放慢，留次數給選到的歌
      var gap = mkAppleDown() ? Math.min(mkGap(), 1000) : sel ? mkGap() : mkGap() * 1.4;
      if (sel) { var per = (Date.now() - t0 + gap) / 1000; st.per = st.per ? st.per * 0.7 + per * 0.3 : per; }
      setTimeout(step, gap);
    });
  })();
};
// 房主按「重新查詢」：連線失敗的歌手和歌再查一次
MKHost.prototype.retryLook = function () {
  var self = this;
  this.lookGen = (this.lookGen || 0) + 1;
  mkAppleReset();
  Object.keys(this.amState || {}).forEach(function (n) { if (self.amState[n].st === "fail") delete self.amState[n]; });
  var st = this.lookStats; if (st) { st.err = 0; st.lastErr = ""; st.per = 0; }
  return this.loadBank().then(function (all) {
    all.forEach(function (s) { if (s.search && s.search.failed === "net") { s.search.failed = false; s.search.queued = false; } });
    return self.updateLibInfo();
  });
};

// ── 指定歌手：到 Apple Music 補抓這位歌手更多的歌（只在房主的瀏覽器查，結果存在這台裝置 7 天）──
// 括號、破折號後面的補充說明裡有這些字，就是現場版、伴奏、混音、別的語言版本……整首不要
var MK_AM_SKIP = /live|現場|演唱會|音樂會|伴奏|伴唱|instrumental|\binst\b|karaoke|卡拉|remix|\bmix\b|demo|acoustic|a ?cappella|純音樂|鋼琴|piano|sped|slowed|reverb|cover|翻唱|\bdj\b|medley|串燒|ver\.|version|版|\bedit\b|tv size|off vocal|伴唱帶/i;
var MK_AM_KEEP = /remaster|taylor's version/i;
// 歌名本身就是伴奏、卡拉 OK
var MK_AM_SKIP_TITLE = /伴奏|伴唱|karaoke|instrumental|純音樂|off vocal/i;
var MK_AM_TTL = 7 * 24 * 3600 * 1000;
function mkAmClean(name) {
  // 拿掉括號、破折號後面的補充說明；說明裡是現場版、伴奏、混音這類版本就整首不要
  var t = String(name || ""), extra = [];
  t = t.replace(/\s*[（(\[【〔][^）)\]】〕]*[）)\]】〕]/g, function (m) { extra.push(m); return ""; });
  t = t.replace(/\s+[-–—]\s+.*$/, function (m) { extra.push(m); return ""; });
  t = t.replace(/\s+/g, " ").trim();
  if (!t || MK_AM_SKIP_TITLE.test(t) || extra.some(function (x) { return MK_AM_SKIP.test(x) && !MK_AM_KEEP.test(x); })) return null;
  return t;
}
function mkAmCatOf(name, genres) {
  var g = (genres || []).join("|");
  if (/粵語|cantopop|廣東/i.test(g)) return "yue";
  if (/台語|閩南|taiwanese/i.test(g)) return "tw";
  if (/k-?pop|韓/i.test(g)) return "kr";
  if (/j-?pop|日本|anime|動畫|アニメ|演歌|enka|japanese/i.test(g)) return "jp";
  if (/華語|國語|mandopop|c-?pop|chinese/i.test(g)) return "zh";
  if (/[가-힯]/.test(name)) return "kr";
  if (/[぀-ヿ]/.test(name)) return "jp";
  if (/[一-鿿]/.test(name)) return "zh";
  return "en";
}
function mkAmKey(name) { return "mk_am_" + String(name).toLowerCase(); }
function mkAmLoadCache(name) {
  try {
    var c = JSON.parse(localStorage.getItem(mkAmKey(name)) || "null");
    if (c && c.v === 2 && Date.now() - c.t < MK_AM_TTL) return c;
  } catch (e) {}
  return null;
}
function mkAmSaveCache(name, data) {
  var v = JSON.stringify(data);
  try { localStorage.setItem(mkAmKey(name), v); return; } catch (e) {}
  // 空間不夠：清掉最舊的歌手快取再存一次
  try {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf("mk_am_") === 0) keys.push(k); }
    keys.map(function (k) { var t = 0; try { t = JSON.parse(localStorage.getItem(k)).t || 0; } catch (e) {} return [k, t]; })
      .sort(function (x, y) { return x[1] - y[1]; }).slice(0, Math.ceil(keys.length / 2) + 1).forEach(function (x) { localStorage.removeItem(x[0]); });
    localStorage.setItem(mkAmKey(name), v);
  } catch (e) {}
}
// 查一位歌手的歌：回傳 { cat, songs: [{ id, title, alts, year, preview, art }] }
// need：歌單裡這位歌手還沒有試聽的歌名，還有缺就多查一個商店
MKHost.prototype.fetchArtistAM = function (name, cat, need) {
  return Promise.all([mkLoadS2T(), mkLoadT2S()]).then(function (cv) {
    var s2t = cv[0] || function (x) { return x; }, t2s = cv[1] || function (x) { return x; };
    function L(x) { return mkLoose(s2t(String(x || ""))); }
    var want = L(name), stores = (MK_STORES[cat || mkAmCatOf(name)] || ["TW", "US"]).slice(0, 2);
    var byTitle = {}, order = [], genres = [], i = 0, errs = 0, lastErr = "";
    var cjk = /[\u4e00-\u9fff\uac00-\ud7af\u3040-\u30ff]/.test(want);
    function same(p) {
      var x = L(p);
      // 中日韓的名字後面接英文名（例如「周杰倫 Jay Chou」）也算同一位
      return x === want || (cjk && x.indexOf(want) === 0 && /^[a-z0-9]+$/.test(x.slice(want.length)));
    }
    function mine(r) {
      return same(r.artistName) || String(r.artistName || "").split(/\s*(?:&|,|，|、|\/|\sx\s|\bfeat\.?|\bft\.|\bwith\b)\s*/i).some(same);
    }
    function take(d, st) {
      (d.results || []).forEach(function (r) {
        if (r.kind !== "song" || !r.previewUrl || !mine(r)) return;
        if (r.trackTimeMillis && r.trackTimeMillis < 90000) return;
        var raw = st === "CN" ? s2t(r.trackName) : String(r.trackName || ""), title = mkAmClean(raw);
        if (!title) return;
        var k = L(title), y = parseInt(String(r.releaseDate || "").slice(0, 4), 10) || 0;
        if (r.primaryGenreName) genres.push(r.primaryGenreName);
        var e = byTitle[k];
        if (e) { if (y && (!e.year || y < e.year)) e.year = y; return; }
        byTitle[k] = { id: "am" + r.trackId, title: title, alts: raw !== title ? [raw] : [], year: y, preview: r.previewUrl, art: (r.artworkUrl100 || "").replace("100x100", "200x200") };
        order.push(k);
      });
    }
    var needs = (need || []).map(function (ts) { return ts.map(L); });
    function lack() { return needs.some(function (ts) { return !ts.some(function (k) { return byTitle[k]; }); }); }
    function next() {
      if (i >= stores.length || (order.length >= 40 && !lack())) {
        if (!order.length && errs) throw new Error(lastErr || "連不上 Apple Music");
        var isNeed = {}; needs.forEach(function (ts) { ts.forEach(function (k) { isNeed[k] = 1; }); });
        var n = 0, keep = order.filter(function (k) { return isNeed[k] || ++n <= 60; });
        return { cat: cat || mkAmCatOf(name, genres), songs: keep.map(function (k) { return byTitle[k]; }), part: errs > 0 };
      }
      var st = stores[i++], term = st === "CN" ? t2s(name) : name;
      return mkAppleSearch("term=" + encodeURIComponent(term) + "&country=" + st + "&media=music&entity=song&attribute=artistTerm&limit=200", 12000)
        .then(function (d) { take(d, st); }, function (e) { errs++; lastErr = e.message; })
        .then(function () { return new Promise(function (ok) { setTimeout(ok, Math.min(mkGap(), 1200)); }); }).then(next);
    }
    return next();
  });
};
// 找歌手名字（歌單裡沒有的歌手）：回傳 [{ name, cat }]
MKHost.prototype.searchArtistsAM = function (q) {
  return mkAppleSearch("term=" + encodeURIComponent(q) + "&country=TW&media=music&entity=musicArtist&limit=12", 10000).then(function (d) {
    var seen = {}, out = [];
    (d.results || []).forEach(function (r) {
      var n = String(r.artistName || "").trim(), k = mkLoose(n);
      if (!n || seen[k]) return;
      seen[k] = 1; out.push({ name: n, cat: mkAmCatOf(n, [r.primaryGenreName]) });
    });
    return out;
  });
};
// 選到的歌手：歌單外補抓的歌（有快取就用快取；同一位歌手同時只查一次）
MKHost.prototype.artistExtras = function (names, bankSongs) {
  var self = this;
  this.amMem = this.amMem || {}; this.amBusy = this.amBusy || {};
  var info = this.amState || (this.amState = {});
  var catOf = {};
  (bankSongs || []).forEach(function (s) {
    mkSplitArtists(s.artist).forEach(function (a) { var k = a.toLowerCase(), c = catOf[k] || (catOf[k] = {}); c[s.cat] = (c[s.cat] || 0) + 1; });
  });
  function bankCat(n) {
    var c = catOf[n.toLowerCase()];
    if (!c) return null;
    return Object.keys(c).sort(function (x, y) { return c[y] - c[x]; })[0];
  }
  var chain = Promise.resolve(), out = [];
  names.forEach(function (n) {
    var k = n.toLowerCase();
    chain = chain.then(function () {
      if (self.amMem[k]) return self.amMem[k];
      return self.loadArtist ? self.loadArtist(n).catch(function () {}) : null;
    }).then(function (d) {
      if (d) return d;
      var cached = mkAmLoadCache(n);
      if (cached) { self.amMem[k] = cached; info[n] = { st: "ok", n: cached.s.length }; return cached; }
      if (!self.amBusy[k]) {
        info[n] = { st: "loading" };
        if (self.room && self.room.libInfo) { self.room.libInfo.amState = info; self.flush(); }
        var need = (bankSongs || []).filter(function (s) { return !s.preview && s.search && s.search.failed !== true && mkArtistOk(s, [n]); }).map(function (s) { return [s.title].concat(s.alts || []); });
        self.amBusy[k] = self.fetchArtistAM(n, bankCat(n), need).then(function (r) {
          var data = { v: 2, t: Date.now(), c: r.cat, s: r.songs };
          if (!r.part) mkAmSaveCache(n, data); // 有一個商店沒連上：這次先用，不存 7 天
          self.amMem[k] = data; info[n] = { st: "ok", n: r.songs.length };
          return data;
        }, function (e) { info[n] = { st: "fail", err: e.message }; return null; }).then(function (d) { delete self.amBusy[k]; return d; });
      }
      return self.amBusy[k];
    }).then(function (d) {
      if (!d) return;
      d.s.forEach(function (x) { out.push({ name: n, cat: bankCat(n) || d.c, song: x }); });
    });
  });
  return chain.then(function () { return out; });
};

// 開場標題停多久：音樂類要等大家靜下來聽，停 15 秒；其他遊戲 8 秒。測試站（localhost）預設不停
var MK_INTRO_MUSIC = ["kill", "relay", "guess", "keyword", "kwchain", "timeline", "hum", "cards", "emoji", "quiz", "fill", "bingo"];
// 電腦玩家的思考時間：正式站照 engine.js 的 THINK；測試站預設想快一點，build.py --think 1 可以用原本的速度
function mkThinkScale() {
  var cfg = window.MK_CONFIG || {};
  if (cfg.think != null) return Number(cfg.think);
  return /localhost/.test(cfg.firebaseUrl || "") ? 0.5 : 1;
}

function mkIntroMs(mode) {
  // 風聲自己的標題等待區已包含準備確認和倒數，直接進入該畫面。
  if (mode === "fengsheng") return 0;
  var cfg = window.MK_CONFIG || {};
  if (/localhost/.test(cfg.firebaseUrl || "") && !cfg.intro) return 0;
  return MK_INTRO_MUSIC.indexOf(mode) >= 0 ? 15000 : 8000;
}
MKHost.prototype.makeRoom = function (opts) {
  var self = this;
  return new Room(this.code, {
    introMs: mkIntroMs,
    clipSync: true,
    thinkScale: mkThinkScale(),
    onFail: function (msg) { self.room.players.forEach(function (p) { self.notice(p.id, msg); }); },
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
      if (self.server) return; // 伺服器裁判醒來：房主還是原來那位
      self.room.hostId = self.me;
      self.room.addLog("房主換成 " + ((self.room.player(self.me) || {}).name || "新房主"));
    });
  } else {
    this.room = this.makeRoom(fresh);
    this.room.addPlayer(fresh.name, this.me, typeof MK_AV !== "undefined" ? MK_AV.pick(fresh.av, []) : "");
    this.room.settings.cats = ["zh"];
    this.room.settings.themes = ["hot"];
    try { var bp = fresh.pace || localStorage.getItem("mk_botPace"); if (bp) this.room.setPace(bp); } catch (e) {} // 上次選的電腦思考時間
    if (MK_COUNT_DEFAULT[this.room.mode]) this.room.settings.questions = MK_COUNT_DEFAULT[this.room.mode];
    ready = Promise.resolve();
  }
  return ready.then(function () {
    self.listeners.push(self.fb.listen(self.base + "/actions", function (d) { self.onActions(d || {}); }));
    self.listeners.push(self.fb.listen(self.base + "/players", function (d) { self.seen = d || {}; }));
    if (!self.server) self.timers.push(setInterval(function () { self.heartbeat(); }, 5000)); // 伺服器自己計時（server/room.js）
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

// 手機鎖屏、切到別的 App 時，這個網頁會整個暫停。暫停超過這麼久，房主可能已經換人了，
// 醒來要先確認自己還是房主才能寫資料，不然會把大家的畫面蓋回舊的
var MK_NAP_MS = 15000;
MKHost.prototype.confirmHost = function () {
  var self = this;
  if (this.server) return Promise.resolve(true); // 伺服器上只有一個裁判，不會換人
  if (Date.now() - this.aliveAt < MK_NAP_MS) { this.aliveAt = Date.now(); return Promise.resolve(true); }
  if (this.confirming) return this.confirming;
  var slow = new Promise(function (ok, no) { setTimeout(function () { no(new Error("逾時")); }, 5000); });
  this.confirming = Promise.race([this.fb.get(this.base + "/meta/host"), slow]).then(function (h) {
    self.confirming = null;
    if (h && h !== self.me) { self.stop(); return false; }
    self.aliveAt = Date.now();
    return true;
  }, function () { self.confirming = null; return false; });
  return this.confirming;
};

// 房主自己離開：把最新狀態存好，馬上交給下一個在線上的人，不用等 20 幾秒
MKHost.prototype.handOver = function () {
  var self = this, room = this.room, now = this.fb.now();
  if (!room || this.stopped) return Promise.resolve();
  this.timers.forEach(function (t) { clearInterval(t); });
  this.timers = [];
  var seen = this.seen || {};
  var next = room.players.filter(function (p) { return p.id !== self.me && !p.left && seen[p.id] && now - (seen[p.id].seen || 0) < 25000; })
    .sort(function (a, b) { return (seen[a.id].joined || 0) - (seen[b.id].joined || 0); })[0];
  if (room.status === "lobby" || room.status === "intro") room.removePlayer(self.me, self.me); else room.leaveMid(self.me);
  return this.flush().then(function () {
    self.stop();
    if (next) return self.fb.patch(self.base + "/meta", { host: next.id, hb: FB.SV });
  }).catch(function (e) { console.error(e); self.stop(); });
};

MKHost.prototype.heartbeat = function () {
  if (this.stopped) return;
  var self = this;
  return this.confirmHost().then(function (ok) { if (ok && !self.stopped) self.beat(); });
};
MKHost.prototype.beat = function () {
  var changed = false, now = this.fb.now(), self = this;
  this.room.players.forEach(function (p) {
    var s = self.seen[p.id];
    var on = !p.left && (p.id === self.me || !!(s && s.seen && now - s.seen < 25000));
    if (p.connected !== on) { p.connected = on; changed = true; }
  });
  try { if (this.room.skipOffline(15000)) changed = true; } catch (e) { if (!(e instanceof GameError)) console.error(e); }
  if (changed || this.dirty) this.flush();
  else this.fb.patch(this.base + "/meta", { hb: FB.SV }).catch(function () {});
};

MKHost.prototype.onActions = function (all) {
  var self = this;
  var keys = Object.keys(all).sort().filter(function (k) { return !self.done[k]; });
  if (!keys.length) return;
  keys.forEach(function (k) { self.done[k] = 1; });
  this.queue = this.queue.then(function () { return self.confirmHost(); }).then(function (ok) {
    // 已經不是房主（或剛醒來還連不上）：不要處理，也不要刪掉，留給現在的房主
    if (!ok || self.stopped) { keys.forEach(function (k) { delete self.done[k]; }); return; }
    var chain = Promise.resolve(), loud = false;
    keys.forEach(function (k) {
      var a = all[k] || {};
      // 手機回報「原曲載好了」：畫面沒有變就不用通知大家
      if (a.t === "clip") chain = chain.then(function () { try { if (self.room.clipReport(a.pid, a)) loud = true; } catch (e) { console.error(e); } });
      else { loud = true; chain = chain.then(function () { return self.handle(a); }); }
    });
    return chain.then(function () {
      var del = {};
      keys.forEach(function (k) { del[k] = null; if (self.server) delete self.done[k]; });
      self.fb.patch(self.base + "/actions", del).catch(function () {});
      self.checkDead();
      // 不要等寫完才處理下一個：大家同時按的時候會排成長隊，晚處理到的就變成「來不及」。
      // 寫入會自己合併，寫的時候一定是最新的狀態
      if (loud) self.flush();
    });
  });
};

// 有人說某首歌放不出來：房主自己也抓一次，確定檔案真的不見了才記下來，之後大家都會自動改用新查到的片段
MKHost.prototype.checkDead = function () {
  var self = this, dead = this.room.deadSongs || {};
  this.deadSeen = this.deadSeen || {};
  Object.keys(dead).forEach(function (id) {
    if (self.deadSeen[id]) return;
    self.deadSeen[id] = 1;
    if (!/^b[0-9a-f]+$/.test(id) || dead[id] === "dz" || dead[id] === "vote" || !window.fetch) return;
    self.loadBank().then(function (list) {
      var s = list.filter(function (x) { return x.id === id; })[0];
      if (!s || !/^https?:/.test(s.preview) || s.search) return;
      return fetch(s.preview, { credentials: "omit", cache: "no-store" }).then(function (r) {
        if (r.status !== 403 && r.status !== 404 && r.status !== 410) return;
        self.fb.put("previews/bad1_" + id, "1").catch(function () {});
        s.preview = ""; s.search = { kw: "", redo: true };
        self.resolvePreviews([s]);
      });
    }).catch(function () {});
  });
};

MKHost.prototype.notice = function (pid, msg) {
  // 按得比畫面更新慢一步（例如別人剛好先按了）：說清楚發生什麼事，不要只寫「無效的動作」
  if (msg === "無效的操作") msg = "此操作已失效，請查看最新畫面";
  var old = this.notices[pid];
  // 用時間當序號：換房主後也不會倒退，不然大家會收不到錯誤提示
  this.notices[pid] = { seq: Math.max(old ? old.seq + 1 : 0, Math.round(this.fb.now())), msg: msg };
};

// 加入房間時給頭像：想要的還在就給他；被選走了先換一個，並告訴他
function mkGiveAv(self, pid, want) {
  if (typeof MK_AV === "undefined") return;
  var room = self.room, p = room.player(pid), others = room.players.filter(function (x) { return x.id !== pid && x.av; }), was = others.filter(function (x) { return x.av === want; })[0];
  p.av = MK_AV.pick(want, others.map(function (x) { return x.av; }));
  if (was) self.notice(pid, "「" + was.name + "」已經選了你原本的頭像，先幫你換了一個。點自己的頭像可以再換");
}

// 換掉上傳的照片，給一個內建頭像
MKHost.prototype.resetAv = function (pid) { var p = this.room.player(pid); if (p) { p.av = ""; mkGiveAv(this, pid, ""); } };

MKHost.prototype.handle = function (a) {
  var room = this.room, pid = a.pid, self = this;
  if (!pid || this.stopped) return Promise.resolve();
  var p = Promise.resolve().then(function () {
    if (a.t === "join") {
      var me = room.player(pid);
      if (me) {
        if (me.left) { delete me.left; room.addLog(me.name + " 回來了"); }
        me.connected = true;
        if (!me.av) mkGiveAv(self, pid, a.av);
        return;
      }
      room.addPlayer(a.name, pid);
      mkGiveAv(self, pid, a.av);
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
        if (room.settings.wishes) Object.keys(room.settings.wishes).forEach(function (k) { if (room.settings.wishes[k] === room.mode || (room.mode === "kwchain" && room.settings.wishes[k] === "keyword") || (room.mode === "mytrade" && room.settings.wishes[k] === "mystery")) delete room.settings.wishes[k]; });
        self.fb.del(self.base + "/canvas").catch(function () {});
        var MM = Room.modes[room.mode];
        if (MM && !(typeof MM.needsSongs === "function" ? MM.needsSongs(room) : MM.needsSongs)) return room.start(pid, []);
        var pickArtist = !room.useDemo && room.settings.pickBy === "artist";
        if (pickArtist && !mkArtistList(room.settings).length) fail("請先選至少一位歌手");
        return self.library(room).then(function (songs) {
          if (pickArtist && songs.length < 5) fail("這幾位歌手目前能用的歌只有 " + songs.length + " 首" + (songs.pending && songs.pending.length ? "（還有 " + songs.pending.length + " 首在找試聽，稍等一下）" : "") + "，至少要 5 首，請再多選幾位歌手");
          room.start(pid, songs);
        });
      case "introReady": return room.introReady(pid);
      case "introGo": return room.introGo(pid);
      case "introLoad": return room.introLoad(pid, a.p);
      case "play": return room.play(pid, a.cardId, a.target);
      case "endPlay": return room.endPlay(pid);
      case "discard": return room.discard(pid, Array.isArray(a.ids) ? a.ids : Object.values(a.ids || {}));
      case "act": return room.act(pid, a.a, a);
      case "restart": self.fb.del(self.base + "/canvas").catch(function () {}); return room.restart(pid);
      case "abort": room.abort(pid); self.fb.del(self.base + "/canvas").catch(function () {}); return;
      case "kick":
        if (a.target === pid || !room.player(a.target)) return;
        room.removePlayer(pid, a.target);
        // 告訴被移除的人：不然他的畫面會一直停在等待室，還可能被選成下一任房主
        self.notice(a.target, "房主把你移出房間了");
        self.rejected[a.target] = true;
        self.fb.del(self.base + "/players/" + a.target).catch(function () {});
        return;
      case "retryLook": if (room.hostId === pid && room.status === "lobby") self.retryLook(); return;
      case "avatar": if (typeof MK_AV === "undefined" || !MK_AV.ok(a.av)) return; return room.setAvatar(pid, a.av);
      case "avReset": // 房主把別人上傳的照片換成內建頭像
        var ph = room.player(a.target);
        if (pid !== room.hostId || room.status !== "lobby" || !ph || typeof MK_AV === "undefined" || !MK_AV.up(ph.av)) return;
        self.resetAv(ph.id);
        if (ph.id !== pid) self.notice(ph.id, "房主把你的照片換成內建頭像了");
        return;
      case "wish": return room.wish(pid, typeof a.mode === "string" && (a.mode === "kill" || a.mode === "relay" || a.mode === "guess" || Room.modes[a.mode]) ? a.mode : "");
      case "leave":
        if (room.status === "lobby" || room.status === "intro") room.removePlayer(pid, pid); else room.leaveMid(pid);
        self.fb.del(self.base + "/players/" + pid).catch(function () {});
        return;
      case "settings":
        if (room.hostId !== pid) fail("只有房主可以改設定");
        // 電腦的思考時間：玩到一半也可以改
        if (a.botPace) { room.setPace(String(a.botPace)); if (room.status !== "lobby") return; }
        if (room.status !== "lobby") fail("遊戲已經開始");
        if (a.mode && (a.mode === "kill" || a.mode === "relay" || a.mode === "guess" || Room.modes[a.mode]) && a.mode !== room.mode) {
          room.mode = a.mode;
          if (MK_COUNT_DEFAULT[a.mode]) room.settings.questions = MK_COUNT_DEFAULT[a.mode];
          if (self.server) self.updateLibInfo();
        }
        if (typeof a.demo === "boolean") { room.useDemo = a.demo; self.updateLibInfo(); }
        if (a.humStyle === "hum" || a.humStyle === "zhuyin") room.settings.humStyle = a.humStyle;
        if (a.liarDevil === "on" || a.liarDevil === "off") room.settings.liarDevil = a.liarDevil;
        if (a.unoStack === "on" || a.unoStack === "off") room.settings.unoStack = a.unoStack;
        if (a.c13Acts === "turn" || a.c13Acts === "glass") room.settings.c13Acts = a.c13Acts;
        if (["easy", "normal", "hard"].indexOf(a.caseLevel) >= 0) room.settings.caseLevel = a.caseLevel;
        if (["manor", "train", "cruise", "island"].indexOf(a.caseScene) >= 0) room.settings.caseScene = a.caseScene;
        if (typeof a.caseTalk === "boolean") room.settings.caseTalk = a.caseTalk;
        if (typeof a.caseHelper === "boolean") room.settings.caseHelper = a.caseHelper;
        if (a.caseTrade === "simple" || a.caseTrade === "advanced") room.settings.caseTrade = a.caseTrade;
        if (["slow", "normal", "fast"].indexOf(a.casePace) >= 0) room.settings.casePace = a.casePace;
        if (a.caseLimit !== undefined && [0, 10, 20].indexOf(Number(a.caseLimit)) >= 0) room.settings.caseLimit = Number(a.caseLimit);
        if (a.caseBot === "easy" || a.caseBot === "hard") room.settings.caseBot = a.caseBot;
        if (a.bingoSwaps !== undefined && [0, 1, 2, 3].indexOf(Number(a.bingoSwaps)) >= 0) room.settings.bingoSwaps = Number(a.bingoSwaps);
        if (a.masqSet === "classic" || a.masqSet === "random") room.settings.masqSet = a.masqSet;
        if (a.llSet === "classic" || a.llSet === "premium") room.settings.llSet = a.llSet;
        if (a.fsSplit === "mystery" || a.fsSplit === "teams") room.settings.fsSplit = a.fsSplit;
        if (a.evPlay === "together" || a.evPlay === "turns") room.settings.evPlay = a.evPlay;
        if (a.evBot === "easy" || a.evBot === "hard") room.settings.evBot = a.evBot;
        if (a.fsBotLv === "easy" || a.fsBotLv === "hard") room.settings.fsBotLv = a.fsBotLv;
        if (a.fsPace === "slow" || a.fsPace === "fast") room.settings.fsPace = a.fsPace;
        if ([1, 2, 3, 4].indexOf(Number(a.islandLevel)) >= 0) room.settings.islandLevel = Number(a.islandLevel);
        if ([4, 5, 6].indexOf(Number(a.pandemicLevel)) >= 0) room.settings.pandemicLevel = Number(a.pandemicLevel);
        if (typeof a.omenTheme === "string" && typeof MK_OMEN !== "undefined" && MK_OMEN.THEMES.some(function (t) { return t[0] === a.omenTheme; })) room.settings.omenTheme = a.omenTheme;
        if (typeof a.omenScn === "string" && /^([a-z]+-\d{2})?$/.test(a.omenScn)) room.settings.omenScn = a.omenScn;
        if ([2, 3, 4].indexOf(Number(a.coopRoles)) >= 0) room.settings.coopRoles = Number(a.coopRoles);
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
// 歌詞庫的規定（https://lrclib.net/docs.txt）：報上名字的程式一分鐘大約 90 次，沒報名字只有 45 次；一次查一個，中間隔 0.2～0.5 秒；
// 回 429 就要等它說的秒數（Retry-After），不照做可能被暫時封鎖。所以這台裝置要查歌詞的，全部從 mkLrcGet 排成一列
var mkLrcQ = { tail: Promise.resolve(), gap: 300, until: 0, hits: 0, slow: 0 }; // hits：被擋過幾次；slow：被擋之後一分鐘內，間隔拉長到一秒
function mkLrcGet(url) {
  function one(n) {
    var left = mkLrcQ.until - Date.now();
    if (left > 5000) return Promise.reject(new Error("HTTP 429")); // 要等很久：先算連不上，之後再查
    return (left > 0 ? mkWait(left) : Promise.resolve()).then(function () {
      return Promise.race([fetch(url, { headers: { "Lrclib-Client": "jubaopen/1.0 (https://jubaopen.joytrove.workers.dev)" } }), mkWait(LY.ms).then(function () { throw new Error("逾時"); })]);
    }).then(function (r) {
      if (r.status === 429) {
        mkLrcQ.hits++; mkLrcQ.slow = Date.now() + 60000;
        mkLrcQ.until = Date.now() + Math.max(1, Number(r.headers.get("retry-after")) || 2) * 1000 * (1.05 + Math.random() * 0.25);
        if (n < 3) return one(n + 1);
      }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  var p = mkLrcQ.tail.then(function () { return one(0); });
  mkLrcQ.tail = p.catch(function () {}).then(function () { return mkWait(Date.now() < mkLrcQ.slow ? Math.max(1000, mkLrcQ.gap) : mkLrcQ.gap); });
  return p;
}
// 問歌詞庫一次：傳回對得上歌名和歌手的那一筆，沒有這首歌就是 null。連不上、被拒絕時丟出錯誤，和「沒有這首歌」分開
function mkLrcAsk(url, want, who) {
  function near(s, list) { return list.some(function (w) { return w && (s.indexOf(w) >= 0 || w.indexOf(s) >= 0); }); }
  return mkLrcGet(url).then(function (list) {
    return (Array.isArray(list) ? list : []).filter(function (r) {
      return r && !r.instrumental && (r.plainLyrics || r.syncedLyrics) && near(mkLoose(r.trackName), want) && (!who.some(Boolean) || near(mkLoose(r.artistName), who));
    })[0] || null;
  });
}
// 查歌詞的規矩：同時最多查 many 首，其他的排隊；連不上的歌等一下再查，最多 tries 次
var LY = { many: 2, tries: 3, rest: 2500, ms: 10000 };
MKHost.prototype.askLyrics = mkLrcAsk; // 伺服器版會換成請玩家的裝置幫忙查（server/room.js）
// 查一首歌的歌詞。結果記在歌上：lyricsAll 歌詞；lyricsNo 歌詞庫沒有這首；lyricsBad 連不上幾次了
MKHost.prototype.fetchLyrics = function (s) {
  if (!s) return Promise.resolve(null);
  if (s.lyricsAll) return Promise.resolve(s.lyricsAll);
  if (s.answer || /^demo/.test(String(s.id))) s.lyricsNo = true;
  if (s.lyricsNo) return Promise.resolve(null);
  if (s.lyricsP && s.lyricsP.then) return s.lyricsP;
  if (s.lyricsAt > Date.now()) return Promise.resolve(null);
  var self = this, cfg = window.MK_CONFIG || {}, base = cfg.lrclibBase || "https://lrclib.net", zh = !s.cat || ["zh", "tw", "yue"].indexOf(s.cat) >= 0;
  var titles = [s.title].concat(s.alts || []), artist = s.artist.split(/[、&,]/)[0], urls = [], want = [], who = [], i = 0, err = 0;
  function add(t, a) {
    var u = base + "/api/search?track_name=" + encodeURIComponent(t) + "&artist_name=" + encodeURIComponent(a);
    if (urls.indexOf(u) < 0) { urls.push(u); want.push(mkLoose(t)); who.push(mkLoose(a)); }
  }
  function next() {
    if (i >= urls.length) return Promise.resolve(null);
    return self.askLyrics(urls[i++], want, who).then(function (rec) { return rec || next(); }, function () { err++; return next(); });
  }
  // 華語歌有的用繁體收錄、有的用簡體：先查繁體，沒有再查簡體
  s.lyricsP = (zh ? mkLoadCC() : Promise.resolve(null)).then(function (cc) {
    titles.forEach(function (t) { add(t, artist); if (cc) add(cc.t2s(t), cc.t2s(artist)); });
    if (urls.length === 1) urls.push(base + "/api/search?q=" + encodeURIComponent(titles[0] + " " + artist));
    return next();
  }).then(function (rec) {
    var txt = rec ? mkLrcText(rec) : "";
    if (!txt) return;
    if (!zh) { s.lyricsAll = txt; return; }
    return mkLoadS2T().then(function (conv) { s.lyricsAll = conv ? conv(txt) : txt; });
  }).catch(function () { err++; }).then(function () {
    s.lyricsP = null;
    if (s.lyricsAll) return s.lyricsAll;
    if (!err) s.lyricsNo = true;
    else { s.lyricsBad = (s.lyricsBad || 0) + 1; s.lyricsAt = Date.now() + (s.lyricsBad < LY.tries ? LY.rest * s.lyricsBad : 60000); }
    return null;
  });
  return s.lyricsP;
};
// 一次要查很多首歌的時候用：照順序排隊。每次傳進來的就是現在還需要的歌，不需要了的不再查
MKHost.prototype.queueLyrics = function (songs) {
  this.lyWait = songs.filter(function (s) { return !s.lyricsAll && !s.lyricsNo && !(s.lyricsP && s.lyricsP.then) && !(s.lyricsBad >= LY.tries); });
  this.pumpLyrics();
};
MKHost.prototype.pumpLyrics = function () {
  var self = this, q = this.lyWait || [], now = Date.now();
  this.lyBusy = this.lyBusy || 0; this.lyDown = this.lyDown || 0;
  // 連續好幾首都連不上：多半是整個歌詞庫不通，改成每兩秒試一首，通了再恢復
  var down = this.lyDown >= 4, lanes = down ? (now >= this.lyNext ? 1 : 0) : this.lyMany ? this.lyMany() : LY.many; // lyMany：伺服器版看有幾台裝置能幫忙
  function one(s) {
    var bad = s.lyricsBad || 0;
    self.lyBusy++;
    self.fetchLyrics(s).then(function () {
      self.lyBusy--;
      if (s.lyricsBad > bad) { self.lyDown++; self.lyNext = Date.now() + 2000; } else self.lyDown = 0;
      if (!self.stopped) self.prefetchLyrics(); // 沒有歌詞的歌會換別首補上，所以每查完一首就重排一次
    });
  }
  for (var i = 0; i < q.length && this.lyBusy < lanes;) {
    if (q[i].lyricsAt > now) i++; else one(q.splice(i, 1)[0]);
  }
  if (q.length && !this.lyT && !this.stopped) this.lyT = setTimeout(function () { self.lyT = null; if (!self.stopped) self.pumpLyrics(); }, 1000);
};
// 關鍵字接唱：唱的人報了歌名，查這首歌的歌詞，看唱的內容對不對得上、歌詞裡有沒有關鍵字
function mkCheckSong(title, transcript, word) {
  var cfg = window.MK_CONFIG || {}, base = cfg.lrclibBase || "https://lrclib.net";
  return mkLoadCC().then(function (cc) {
    var s2t = (cc && cc.s2t) || function (x) { return x; }, t2s = (cc && cc.t2s) || function (x) { return x; };
    var urls = [base + "/api/search?track_name=" + encodeURIComponent(title)], st = t2s(title);
    if (st !== title) urls.push(base + "/api/search?track_name=" + encodeURIComponent(st));
    urls.push(base + "/api/search?q=" + encodeURIComponent(title));
    return Promise.all(urls.map(function (u) { return mkLrcGet(u).catch(function () { return []; }); })).then(function (lists) {
      var seen = {}, best = null, found = false, n = 0, want = mkLoose(s2t(title));
      var W = lyricTokens(word).join("|");
      lists.forEach(function (list) {
        (Array.isArray(list) ? list : []).forEach(function (r) {
          if (!r || seen[r.id] || r.instrumental || n >= 40) return;
          seen[r.id] = 1;
          var tn = mkLoose(s2t(r.trackName || ""));
          if (!tn || !want || (tn.indexOf(want) < 0 && want.indexOf(tn) < 0)) return;
          var txt = mkLrcText(r);
          if (!txt) return;
          n++; found = true;
          var lyr = s2t(txt), name = s2t(r.trackName || "");
          var sc = lyricScore(transcript, lyr, [title, name], { half: 3 }), score = sc ? sc.score : 0;
          var hasWord = lyricTokens(lyr).join("|").indexOf(W) >= 0;
          if (!best || score > best.score || (score === best.score && hasWord && !best.hasWord)) best = { title: name, artist: s2t(r.artistName || ""), score: Math.round(score * 1000) / 1000, hasWord: hasWord };
        });
      });
      return { found: found, best: best };
    });
  }).catch(function () { return { found: false, best: null }; });
}
// 沒報歌名：用關鍵字的歌詞索引找出最像的幾首，再查那幾首的歌詞確認
// 索引有兩個來源：曲庫管理頁建好存在資料庫的（kwidx），或網站上的靜態檔（tools/build_kw_index.js）；兩份都有時用比較新的
var mkKwMeta = null, mkKwWord = {};
function mkKwBase() { return (window.MK_CONFIG && window.MK_CONFIG.kwIndexBase) || "kwidx/"; }
function mkKwFb(path) {
  var u = (window.MK_CONFIG || {}).firebaseUrl;
  if (!u) return Promise.resolve(null);
  return fetch(u.replace(/\/$/, "") + "/kwidx/" + path + ".json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
}
function mkKwLoadMeta() {
  return mkKwMeta || (mkKwMeta = Promise.all([
    fetch(mkKwBase() + "meta.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    mkKwFb("meta"),
  ]).then(function (r) {
    var st = r[0] && r[0].files ? r[0] : null, db = r[1] && r[1].files ? r[1] : null;
    // 資料庫裡的索引，檔名不會有 .json（有的話其實是網站上的靜態檔）
    if (db && Object.keys(db.files).some(function (w) { return /\.json$/.test(db.files[w].f); })) db = null;
    if (db) db.src = "fb";
    var m = st && db ? (String(db.built) >= String(st.built) ? db : st) : st || db;
    if (!m) mkKwMeta = null;
    return m;
  }));
}
function mkKwLoadWord(word) {
  if (mkKwWord[word]) return mkKwWord[word];
  var p = mkKwLoadMeta().then(function (m) {
    var f = m && m.files && m.files[word];
    if (!f) return m ? [] : null;
    var got = m.src === "fb" ? mkKwFb("w/" + f.f).then(function (d) { return typeof d === "string" ? JSON.parse(d) : d; })
      : fetch(mkKwBase() + f.f + "?v=" + encodeURIComponent(m.built || "")).then(function (r) { return r.ok ? r.json() : null; });
    return got.then(function (d) {
      if (!d || !d.s) return null;
      return d.s.map(function (x) {
        var bin = atob(x[1]), u8 = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return { key: x[0], set: new Set(Array.from(new Uint16Array(u8.buffer))) };
      });
    });
  }).catch(function () { return null; });
  mkKwWord[word] = p;
  p.then(function (v) { if (v == null) delete mkKwWord[word]; });
  return p;
}
MKHost.prototype.identifySong = function (word, transcript) {
  var self = this;
  return Promise.all([mkKwLoadWord(word), this.loadBank().catch(function () { return []; })]).then(function (r) {
    var entries = r[0], bank = r[1];
    if (entries == null) return { found: false, best: null, noIndex: true };
    var byId = {};
    bank.forEach(function (s) { byId[s.id] = s; });
    var cand = kwRank(transcript, entries, 0.3).filter(function (c) { return byId[c.key]; }).slice(0, 3);
    if (!cand.length) return { found: false, best: null };
    var W = lyricTokens(word).join("|");
    // 依序查候選歌的歌詞，用和其他唱歌玩法一樣的歌詞比對打分數
    return Promise.all(cand.map(function (c) { return self.fetchLyrics(byId[c.key]); })).then(function (lyr) {
      var best = null;
      cand.forEach(function (c, i) {
        var s = byId[c.key], score, hasWord;
        if (lyr[i]) {
          var sc = lyricScore(transcript, lyr[i], [s.title].concat(s.alts || []), { half: 3 });
          score = sc ? sc.score : 0;
          hasWord = lyricTokens(lyr[i]).join("|").indexOf(W) >= 0;
        } else {
          // 查不到歌詞（網路問題）：只靠索引，要非常像才算
          score = c.cov >= 0.6 ? c.cov : 0;
          hasWord = true;
        }
        if (!best || score > best.score) best = { title: s.title, artist: s.artist, id: s.id, score: Math.round(score * 1000) / 1000, hasWord: hasWord, cov: c.cov };
      });
      return { found: true, best: best };
    });
  }).catch(function () { return { found: false, best: null }; });
};
MKHost.prototype.runSongCheck = function () {
  var room = this.room, ms = room && room.ms, self = this;
  if (!ms || !ms.check || ms.step !== "check") return;
  var c = ms.check, M = Room.modes[room.mode];
  this.songChecks = this.songChecks || {};
  if (!M || !M.checked || this.songChecks[c.id]) return;
  this.songChecks[c.id] = 1;
  (c.title ? mkCheckSong(c.title, c.transcript, c.word) : this.identifySong(c.word, c.transcript)).then(function (res) {
    if (self.stopped || self.room !== room || !room.ms.check || room.ms.check.id !== c.id) return;
    try { M.checked(room, c.id, res); } catch (e) { if (!(e instanceof GameError)) console.error(e); }
    room.onChange(room);
  });
};
// 有人要唱之前（選項出現、題目出現）先把可能會唱的歌的歌詞查好
MKHost.prototype.prefetchLyrics = function () {
  var pd = this.room && this.room.pending, self = this, ms = this.room && this.room.ms;
  // 歌卡比大小：手牌上的歌先查歌詞，比「歌詞最多」時才有資料。歌詞填空、快問快答：先把可能出題的歌的歌詞查好
  var bulk = [];
  if (ms && this.room.status === "playing" && this.room.songs) {
    var M = Room.modes[this.room.mode];
    if (this.lyGid !== this.room.gid) { this.lyGid = this.room.gid; this.room.songs.forEach(function (s) { s.lyricsBad = 0; s.lyricsAt = 0; }); } // 新的一局：之前連不上的重新查
    if (M && M.stock) M.stock(this.room);
    if (ms.hands || ms.lyricWant) {
      var byId = {}, add = function (id) { if (typeof id === "string" && byId[id]) bulk.push(byId[id]); };
      this.room.songs.forEach(function (s) { byId[s.id] = s; });
      if (ms.hands) Object.keys(ms.hands).forEach(function (k) { if (Array.isArray(ms.hands[k])) ms.hands[k].forEach(add); });
      if (ms.lyricWant) { mkLoadCC(); ms.lyricWant.forEach(add); }
    }
  }
  this.queueLyrics(bulk);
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
  // 等上一次寫完再寫下一次，避免兩次更新先後顛倒、舊畫面蓋掉新畫面（等的時候有新變化會併在同一次）
  this.flushing = Promise.race([this.sending, new Promise(function (ok) { setTimeout(ok, 3000); })]).then(function () { return self.confirmHost(); }).then(function (ok) {
    self.flushing = false;
    self.dirty = !ok;
    if (self.stopped || !ok) return;
    var room = self.room;
    if (typeof MK_PACE !== "undefined" && room.players.length) {
      try {
        room.endGameState = MK_PACE.update(room.endGameState, room.view(room.players[0].id), room.ms, room.now());
      } catch (e) { room.endGameState = null; console.error(e); }
    }
    var patch = { engine: JSON.stringify(room.snapshot(), function (k, v) { return k === "lyricsAll" || k === "lyricsP" ? undefined : v; }), "meta/hb": FB.SV };
    self.prefetchLyrics();
    self.runSongCheck();
    var gc = room.ms && room.ms.gc;
    if (gc && gc.length) gc.splice(0).forEach(function (k) { self.fb.del(self.base + "/canvas/" + k).catch(function () {}); });
    room.players.forEach(function (p) {
      // 一個人的畫面算不出來，不能連累其他人都收不到更新
      var v;
      try { v = room.view(p.id); } catch (e) { console.error(e); return; }
      v.endGameState = room.endGameState;
      v.notice = self.notices[p.id] || null;
      patch["view/" + p.id] = JSON.stringify(v);
    });
    Object.keys(self.rejected).forEach(function (pid) {
      if (!room.player(pid)) patch["view/" + pid] = JSON.stringify({ rejected: true, notice: self.notices[pid] || null });
    });
    self.sending = self.fb.patch(self.base, patch).catch(function (e) { self.dirty = true; console.error(e); });
    return self.sending;
  });
  return this.flushing;
};
