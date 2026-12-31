// 連到伺服器裁判（server/）的連線：一間房一條 WebSocket。
// 介面和 net.js 的 FB 一樣（listen、post、get、del、now、loadSongs），app.js 其他地方不用知道資料是從哪裡來的。
// 伺服器只會把「自己的畫面」傳過來；別人的牌不會出現在這條連線上
var MKNet = (function () {
  function MKNet(cfg) {
    FB.call(this, "", "");
    this.cfg = cfg || {};
    this.ws = null; this.room = null; this.pid = null; this.me = null; this.lastView = null;
    this.viewCb = null; this.pads = {}; this.calls = {}; this.n = 0; this.queue = [];
    this.tries = 0; this.dead = true; this.heard = 0; this.onGone = null; this.onLink = null;
    var self = this;
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", function () { if (!document.hidden) self.check(); });
      window.addEventListener("online", function () { self.check(); });
      document.addEventListener("pointerdown", function () { if (self.paused) { self.paused = false; self.open(); } }, true);
    }
    setInterval(function () { self.tick(); }, 10000);
  }
  MKNet.prototype = Object.create(FB.prototype);
  MKNet.prototype.constructor = MKNet;

  // 這台裝置的鑰匙：只存在這台裝置和連線裡。玩家代號由伺服器用鑰匙算出來，別人知道代號也沒辦法冒充
  var KEY = "mk_key", mem = null;
  function key() {
    var k = mem;
    try { k = k || localStorage.getItem(KEY); } catch (e) {}
    if (!k || k.length < 32) {
      var b = new Uint8Array(24); crypto.getRandomValues(b);
      k = Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      try { localStorage.setItem(KEY, k); } catch (e) {}
    }
    return (mem = k);
  }

  // 開新房間：伺服器給房號和自己的代號
  MKNet.prototype.create = function (o) {
    var body = { k: key(), name: o.name, mode: o.mode, demo: !!o.demo, av: o.av, pace: o.pace || "" };
    return fetch("api/room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) {
        if (!r.ok || !d || !d.code) throw new Error((d && d.error) || "伺服器沒有回應，請稍後再試");
        return d;
      });
    });
  };
  // 進房間（或回到房間）：連上並確認身分後才算成功
  MKNet.prototype.enter = function (code, me) {
    var self = this;
    this.leave();
    if (!/^\d{6}$/.test(code)) { var e = new Error("找不到這個房間，請確認房號"); e.gone = true; return Promise.reject(e); }
    this.room = code; this.me = me; this.dead = false; this.tries = 0; this.paused = false; this.lastView = null;
    return new Promise(function (ok, no) { self.first = { ok: ok, no: no }; self.open(); });
  };
  MKNet.prototype.leave = function () {
    this.dead = true; this.room = null; this.paused = false; this.ready1 = false; this.queue = []; this.pads = {}; this.lastView = null; clearTimeout(this.retry); this.retry = null;
    var w = this.ws; this.ws = null;
    if (w) try { w.close(1000); } catch (e) {}
    var c = this.calls; this.calls = {};
    Object.keys(c).forEach(function (i) { clearTimeout(c[i].t); });
  };
  MKNet.prototype.open = function () {
    var self = this;
    if (this.dead || this.paused) return;
    clearTimeout(this.retry); this.retry = null;
    if (this.ws) { var o = this.ws; this.ws = null; try { o.close(); } catch (e) {} }
    this.ready1 = false;
    var ws, base = location.href.replace(/[?#].*$/, "").replace(/[^\/]*$/, "").replace(/^http/, "ws");
    try { ws = new WebSocket(base + "ws?room=" + this.room); } catch (e) { return this.again(); }
    this.ws = ws; this.heard = Date.now();
    // 連上並確認身分的期限：第一次 10 秒；網路很慢時握手就要好幾秒，連不上就一次比一次多等一點（最多 25 秒），不然永遠在重來
    var slow = setTimeout(function () { if (ws === self.ws && !self.ready1) { try { ws.close(); } catch (e) {} self.lost(ws); } }, Math.min(25000, 10000 + this.tries * 5000));
    ws.onopen = function () { ws.send(JSON.stringify({ t: "hello", k: key(), name: self.me.name, av: self.me.av, pic: (self.first && window.MK_PHOTO && MK_PHOTO.data(self.me.av)) || undefined, fresh: !!self.first, ly: 2 })); };
    ws.onmessage = function (e) {
      if (ws !== self.ws) return;
      self.heard = Date.now();
      var s = e.data;
      if (s === "q") { if (self.pingAt) { var d = Date.now() - self.pingAt; self.pingAt = 0; self.gotLag(d); } return; }
      if (s.charAt(0) === "V") { self.lastView = s.slice(1); if (self.viewCb) self.viewCb(self.lastView); return; }
      var m; try { m = JSON.parse(s); } catch (x) { return; }
      self.got(m, ws, slow);
    };
    ws.onclose = function (e) { clearTimeout(slow); if (ws !== self.ws) return; if (e.code === 4010) { self.ws = null; self.paused = true; self.link(false, "太久沒有動作，點一下畫面繼續"); return; } self.lost(ws); };
    ws.onerror = function () {};
  };
  MKNet.prototype.got = function (m, ws, slow) {
    var self = this;
    if (m.t === "hi") {
      clearTimeout(slow);
      this.ready1 = true; this.tries = 0; this.pid = m.pid; this.offset = m.now - Date.now(); this.link(true);
      this.lagSent = null; this.lags = [];
      this.sync();
      Object.keys(this.pads).forEach(function (k) { self.raw({ t: "sub", key: k }); });
      var q = this.queue, late = 0; this.queue = [];
      q.forEach(function (x) { if (Date.now() - x.at < 8000) self.raw(x.m); else if (x.m.t === "act") late++; });
      if (late) this.say("剛才斷線時按的動作沒有送出，請再按一次"); // 超過八秒的不補送：畫面可能已經換了，補送反而會按錯
      if (this.first) { var f = this.first; this.first = null; f.ok(m); }
    } else if (m.t === "no") {
      // 房間不在了，或被拒絕：不用再重連
      clearTimeout(slow);
      var er = new Error(m.error || "無法加入房間"), f2 = this.first; er.gone = !!m.gone; this.first = null;
      this.dead = true; this.ws = null; try { ws.close(); } catch (e) {}
      if (f2) f2.no(er); else if (this.onGone) this.onGone(er);
    } else if (m.t === "r") {
      var c = this.calls[m.i];
      if (!c) return;
      delete this.calls[m.i]; clearTimeout(c.t);
      if (m.error) c.no(new Error(m.error)); else c.ok(m.d === undefined ? null : m.d);
    } else if (m.t === "pad") {
      var p = this.pads[m.key];
      if (!p) return;
      if (m.all) p.data = m.all; else if (m.del) m.del.forEach(function (k) { delete p.data[k]; }); else if (m.id) p.data[m.id] = m.s; else if (m.clear) p.data = {};
      p.cb(p.data);
    } else if (m.t === "err") this.say(m.error);
    else if (m.t === "find") this.find(m);
  };
  MKNet.prototype.say = function (t) { if (window.MK_UI) MK_UI.toast(t); };
  MKNet.prototype.link = function (on, text) { if (this.onLink) this.onLink(on, text || ""); };
  MKNet.prototype.lost = function (ws) { if (ws !== this.ws) return; this.ws = null; this.ready1 = false; this.again(); };
  MKNet.prototype.again = function () {
    var self = this;
    if (this.dead || this.retry) return;
    // 第一次進房就連不上：試三次再告訴玩家
    if (this.first && this.tries >= 3) { var f = this.first; this.first = null; this.dead = true; return f.no(new Error("連不上伺服器，請檢查網路後再試一次")); }
    var ms = [300, 800, 1500, 3000, 5000, 8000][Math.min(this.tries++, 5)];
    if (this.tries >= 3) this.link(false, "連線中斷，重新連線中");
    this.retry = setTimeout(function () { self.retry = null; self.open(); }, ms + Math.random() * 300);
  };
  // 手機鎖屏回來時，連線常常已經斷了但瀏覽器還不知道：送一個訊號，等不到回應就重連。
  // 等多久看網路：平常兩秒半；量到的來回時間比較長就等久一點（三倍，最多八秒）。網路慢的地方回應本來就晚，
  // 等太短會把還活著的連線當成斷線，重連又要重新握手，結果一直連不穩。因為等不到而重連過，下一次也多等一些（slack）
  MKNet.prototype.patience = function (routine) {
    var ms = Math.max(2500, Math.min(8000, (this.lag || 0) * 3)) + (this.slack || 0);
    return Math.min(9000, routine ? Math.max(6000, ms) : ms); // 每十秒的例行報到不急，至少等六秒
  };
  MKNet.prototype.check = function (routine) {
    var self = this, ws = this.ws, t = Date.now();
    if (this.dead || this.paused) return;
    if (!ws || ws.readyState > 1) { clearTimeout(this.retry); this.retry = null; return this.open(); }
    if (ws.readyState === 0) return;
    try { ws.send("p"); this.pingAt = t; } catch (e) {}
    setTimeout(function () {
      if (ws !== self.ws) return;
      if (self.heard < t) { self.slack = Math.min(5000, (self.slack || 0) + 2000); self.open(); }
      else if (self.slack) self.slack = Math.max(0, self.slack - 500);
    }, this.patience(routine));
  };
  MKNet.prototype.tick = function () {
    // 每十秒報到一次：伺服器靠這個知道手機還醒著（鎖屏時連線不一定會斷）
    if (!this.dead && this.ws && this.ws.readyState === 1) this.check(true);
  };
  MKNet.prototype.raw = function (m) {
    if (this.ws && this.ready1 && this.ws.readyState === 1) { this.ws.send(JSON.stringify(m)); return true; }
    return false;
  };
  // 斷線的瞬間按的動作先留著，八秒內連回來就補送
  MKNet.prototype.push = function (m) {
    if (this.raw(m)) return;
    if (this.dead) throw new Error("已經離開房間");
    this.queue.push({ at: Date.now(), m: m });
    if (this.queue.length > 40) this.queue.shift();
  };
  MKNet.prototype.call = function (m) {
    var self = this;
    return new Promise(function (ok, no) {
      m.i = ++self.n;
      self.calls[m.i] = { ok: ok, no: no, t: setTimeout(function () { delete self.calls[m.i]; no(new Error("連線逾時")); }, 9000) };
      try { self.push(m); } catch (e) { clearTimeout(self.calls[m.i].t); delete self.calls[m.i]; no(e); }
    });
  };
  // 自己上傳的頭像：先把圖傳到房間，成功後才能換上去
  MKNet.prototype.sendPic = function (a, d) { return this.call({ t: "pic", a: a, d: d }); };
  // 校正時間：量三次來回，用最快的那次
  MKNet.prototype.sync = function () {
    var self = this, best = 1e9;
    (function one(n) {
      var t0 = Date.now();
      self.call({ t: "clock" }).then(function (ts) {
        var rt = Date.now() - t0;
        if (rt < best) { best = rt; self.offset = ts - (t0 + rt / 2); }
        self.gotLag(rt);
        if (n > 1) setTimeout(function () { one(n - 1); }, 250);
      }, function () {});
    })(3);
  };
  // 連線延遲（一來一回的毫秒數）：取最近五次的中間值，偶爾卡一下不會被當成常態。
  // 變動比較大才告訴伺服器（搶快的遊戲用來決定按鈴後要等多久），等待室裡不會一直吵醒伺服器
  MKNet.prototype.gotLag = function (ms) {
    if (!(ms >= 0)) return;
    this.lags = (this.lags || []).concat(ms).slice(-5);
    var L = this.lags.slice().sort(function (x, y) { return x - y; }), v = L[Math.floor((L.length - 1) / 2)];
    this.lag = v;
    if (this.lags.length < 3 && this.lagSent != null) return;
    if (this.lagSent == null ? this.lags.length >= 3 : Math.abs(v - this.lagSent) > Math.max(30, this.lagSent * 0.3)) { if (this.raw({ t: "lag", ms: v })) this.lagSent = v; }
  };
  // 伺服器請這台裝置幫忙查一次：Apple 不讓雲端主機查試聽；歌詞要查的次數多，伺服器有次數上限，由大家的裝置輪流查
  MKNet.prototype.find = function (m) {
    var self = this, keep = ["kind", "trackName", "artistName", "collectionName", "previewUrl", "artworkUrl100", "trackTimeMillis", "trackId", "releaseDate", "primaryGenreName"];
    var u = String(m.u || ""), ours = this.cfg.itunesBase || "https://itunes.apple.com", dz = this.cfg.deezerBase || "https://api.deezer.com";
    if (u.indexOf((this.cfg.lrclibBase || "https://lrclib.net") + "/api/search?") === 0 && (!m.w || Array.isArray(m.w))) {
      // busy：查的時候被歌詞庫擋過（請求太多）。大家可能共用同一個家用網路，伺服器會讓整間房放慢
      var hits = mkLrcQ.hits, tell = function (o) { o.t = "found"; o.i = m.i; if (mkLrcQ.hits > hits) o.busy = 1; self.raw(o); };
      // 有 w（歌名）：挑出對得上的那一首，只送歌詞回去；沒有：整份清單送回去，由伺服器比對（關鍵字接唱）
      (m.w ? mkLrcAsk(u, m.w, m.a || []).then(function (rec) { return { p: rec ? mkLrcText(rec) : "" }; }) :
        mkLrcGet(u).then(function (list) { return { l: list.filter(function (r) { return !r.instrumental; }).slice(0, 20).map(function (r) { return { id: r.id, trackName: r.trackName, artistName: r.artistName, plainLyrics: mkLrcText(r).slice(0, 5000) }; }) }; }))
        .then(function (d) { tell({ d: d }); }, function (e) { tell({ error: e.message }); });
      return;
    }
    if (u.indexOf(ours + "/") !== 0 && u.indexOf(dz + "/") !== 0) return;
    if (u.indexOf(ours + "/search?") === 0 && mkAm.way === 1) u = u.replace("/search?", "//search?");
    mkJsonp(u, 9000).then(function (d) {
      if (d && d.results) d = { results: d.results.slice(0, 200).map(function (r) { var o = {}; keep.forEach(function (k) { if (r[k] != null) o[k] = r[k]; }); return o; }) };
      self.raw({ t: "found", i: m.i, d: d });
    }, function (e) { self.raw({ t: "found", i: m.i, error: e.message }); });
  };

  // ── 和 FB 一樣的介面 ──
  function padKey(path) { var m = /^rooms\/\d+\/canvas\/([^\/]+)(?:\/(.+))?$/.exec(path); return m ? { key: m[1], id: m[2] || null } : null; }
  MKNet.prototype.listen = function (path, cb) {
    var self = this, p = padKey(path);
    if (p) {
      var pad = this.pads[p.key] = { cb: cb, data: {} };
      this.raw({ t: "sub", key: p.key });
      return { close: function () { if (self.pads[p.key] === pad) { delete self.pads[p.key]; self.raw({ t: "unsub", key: p.key }); } } };
    }
    if (/\/view\//.test(path)) {
      this.viewCb = cb;
      if (this.lastView) setTimeout(function () { if (self.viewCb === cb && self.lastView) cb(self.lastView); }, 0);
      return { close: function () { if (self.viewCb === cb) self.viewCb = null; } };
    }
    return { close: function () {} };
  };
  MKNet.prototype.post = function (path, v) {
    var p = padKey(path);
    if (p) return this.call({ t: "ink", key: p.key, s: v });
    try { this.push({ t: "act", o: v }); return Promise.resolve(""); } catch (e) { return Promise.reject(e); }
  };
  MKNet.prototype.get = function (path) {
    var p = padKey(path);
    if (p) return this.call({ t: "ink?", key: p.key });
    if (path === "songs") return fetch("db/songs.json").then(function (r) { return r.ok ? r.json() : null; });
    return Promise.resolve(null);
  };
  MKNet.prototype.del = function (path) {
    var p = padKey(path);
    return p ? this.call({ t: "ink-", key: p.key, id: p.id }) : Promise.resolve(null);
  };
  MKNet.prototype.put = MKNet.prototype.patch = function () { return Promise.resolve(null); };
  return MKNet;
})();
