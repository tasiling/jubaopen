// Firebase Realtime Database：用 REST 讀寫、用 EventSource 即時串流，不需要 SDK
var FB = (function () {
  function FB(base, apiKey) {
    this.base = String(base || "").replace(/\/+$/, "");
    this.apiKey = apiKey || "";
    this.idToken = null;
    this.offset = 0; // 伺服器時間 - 本機時間
    this.guest = null; // 玩家的匿名身分（signInGuest）
  }
  var SV = { ".sv": "timestamp" };
  FB.SV = SV;

  FB.prototype.url = function (path) {
    var u = this.base + "/" + String(path || "").replace(/^\/+/, "") + ".json";
    return this.idToken ? u + "?auth=" + encodeURIComponent(this.idToken) : u;
  };
  FB.prototype.req = function (method, path, body, again) {
    var self = this, opt = { method: method };
    if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers = { "content-type": "application/json" }; }
    return this.ready().then(function () { return fetch(self.url(path), opt); }).then(function (r) {
      return r.text().then(function (t) {
        var d = t ? JSON.parse(t) : null;
        if (!r.ok) {
          var msg = d && d.error ? String(d.error) : "HTTP " + r.status;
          // 登入憑證過期（手機睡了很久才醒來）：換一張新的再送一次
          if (self.guest && r.status === 401 && !/permission/i.test(msg) && !again) { self.guest.expires = 0; return self.req(method, path, body, true); }
          if (/permission/i.test(msg)) msg = "沒有權限（請確認資料庫規則或重新登入）";
          throw new Error(msg);
        }
        return d;
      });
    });
  };
  FB.prototype.get = function (p) { return this.req("GET", p); };
  FB.prototype.put = function (p, v) { return this.req("PUT", p, v); };
  FB.prototype.patch = function (p, v) { return this.req("PATCH", p, v); };
  FB.prototype.post = function (p, v) { return this.req("POST", p, v).then(function (d) { return d && d.name; }); };
  FB.prototype.del = function (p) { return this.req("DELETE", p); };
  FB.prototype.now = function () { return Date.now() + this.offset; };

  // 校正伺服器時間：寫入伺服器時間戳，取往返中點
  FB.prototype.syncClock = function (id) {
    var self = this, t0 = Date.now();
    return this.put("clock/" + id, SV).then(function (ts) {
      var t1 = Date.now();
      if (typeof ts === "number") self.offset = ts - (t0 + t1) / 2;
      return self.offset;
    }).catch(function () { return self.offset; });
  };

  function setAt(root, path, value) {
    var parts = String(path || "/").split("/").filter(Boolean);
    if (!parts.length) return value;
    if (root === null || typeof root !== "object") root = {};
    var obj = root;
    for (var i = 0; i < parts.length - 1; i++) {
      if (obj[parts[i]] === null || typeof obj[parts[i]] !== "object") obj[parts[i]] = {};
      obj = obj[parts[i]];
    }
    var last = parts[parts.length - 1];
    if (value === null) delete obj[last]; else obj[last] = value;
    return root;
  }

  // 監聽一個路徑；cb(資料) 會在每次變動時呼叫。串流連不上就改成每秒查一次
  FB.prototype.listen = function (path, cb) {
    var self = this, data = null, es = null, poll = null, closed = false, fails = 0, lastAt = Date.now(), retry = null, opening = false;
    function emit() { try { cb(data); } catch (e) { console.error(e); } }
    function startPolling() {
      if (poll || closed) return;
      var last = undefined;
      poll = setInterval(function () {
        self.get(path).then(function (d) {
          var s = JSON.stringify(d);
          if (s !== last) { last = s; data = d; emit(); }
        }).catch(function () {});
      }, 1000);
    }
    // 串流整個斷掉時瀏覽器不會自己重連（手機鎖屏回來、換網路時常發生），要重開一條，不然畫面就停在那裡
    function reopen(ms) {
      if (closed || poll || retry) return;
      retry = setTimeout(function () { retry = null; if (es) es.close(); open(); }, ms);
    }
    // Firebase 每 30 秒會送一次 keep-alive；太久沒消息就當作斷線
    function wake() { if (!closed && !poll && typeof document !== "undefined" && !document.hidden && Date.now() - lastAt > 45000) { lastAt = Date.now(); reopen(0); } }
    // 玩家的登入憑證一小時會過期：每次開串流前先確認還有效
    function open() {
      if (closed || opening) return;
      if (!self.guest) return connect();
      opening = true;
      self.ready().then(function () { opening = false; connect(); }, function () { opening = false; reopen(2000); });
    }
    function connect() {
      if (closed) return;
      if (typeof EventSource === "undefined") return startPolling();
      try { es = new EventSource(self.url(path)); } catch (e) { return startPolling(); }
      var mine = es;
      es.addEventListener("keep-alive", function () { lastAt = Date.now(); });
      es.addEventListener("put", function (e) {
        fails = 0; lastAt = Date.now();
        var m = JSON.parse(e.data);
        data = setAt(data, m.path, m.data);
        emit();
      });
      es.addEventListener("patch", function (e) {
        lastAt = Date.now();
        var m = JSON.parse(e.data);
        for (var k in m.data) data = setAt(data, (m.path === "/" ? "" : m.path) + "/" + k, m.data[k]);
        emit();
      });
      es.addEventListener("cancel", function () { es.close(); startPolling(); });
      es.addEventListener("auth_revoked", function () { es.close(); if (self.guest) self.guest.expires = 0; setTimeout(open, 1000); });
      es.onerror = function () {
        if (mine !== es) return;
        fails++;
        if (fails >= 4) { es.close(); startPolling(); }
        else if (es.readyState === 2) reopen(800 * fails);
      };
    }
    open();
    var watch = setInterval(wake, 15000);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);
    return { close: function () {
      closed = true; if (es) es.close(); if (poll) clearInterval(poll); clearInterval(watch); clearTimeout(retry);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", wake);
    } };
  };

  // ── 玩家身分：匿名登入，不用帳號密碼 ──
  // 每台裝置拿到一個固定代號（uid），資料庫規則靠它分辨誰是誰（src/dbrules.js）。
  // 回傳 uid；Firebase 還沒開啟「匿名」登入時回傳 null，照舊用隨機代號（規則更新後就一定要開）
  var GUEST = "mk_guest";
  function token(url, opt) {
    return fetch(url, opt).then(function (r) { return r.json().then(function (d) {
      if (r.ok) return d;
      var e = new Error("登入服務沒有回應，請再試一次"); e.code = String(d && d.error && d.error.message || r.status); throw e;
    }); });
  }
  FB.prototype.signInGuest = function (cfg) {
    var self = this;
    if (cfg) { this.authBase = cfg.authBase; this.tokenBase = cfg.tokenBase; }
    if (this.guest) return this.ready().then(function () { return self.guest.uid; });
    if (!this.apiKey) return Promise.resolve(null);
    if (this.guestP) return this.guestP;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(GUEST) || "null"); } catch (e) {}
    this.guestP = (saved && saved.refresh ? this.guestRefresh(saved.refresh).catch(function (e) {
      if (!e.code || /^5|TOO_MANY/.test(e.code)) throw e; // 只是連不上：不要換代號，不然會回不到原來的座位
      return self.guestNew();
    }) : this.guestNew()).then(function () { self.guestP = null; return self.guest.uid; }, function (e) {
      self.guestP = null;
      if (/ADMIN_ONLY_OPERATION|OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(e.code || "")) return null;
      throw e;
    });
    return this.guestP;
  };
  FB.prototype.guestKeep = function (uid, refresh, idToken, sec) {
    this.guest = { uid: uid, refresh: refresh, expires: Date.now() + Number(sec || 3600) * 1000 };
    this.idToken = idToken;
    try { localStorage.setItem(GUEST, JSON.stringify({ uid: uid, refresh: refresh })); } catch (e) {}
  };
  FB.prototype.guestNew = function () {
    var self = this;
    return token((this.authBase || "https://identitytoolkit.googleapis.com/v1") + "/accounts:signUp?key=" + encodeURIComponent(this.apiKey), {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ returnSecureToken: true })
    }).then(function (d) { self.guestKeep(d.localId, d.refreshToken, d.idToken, d.expiresIn); });
  };
  FB.prototype.guestRefresh = function (refresh) {
    var self = this;
    return token((this.tokenBase || "https://securetoken.googleapis.com/v1") + "/token?key=" + encodeURIComponent(this.apiKey), {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refresh)
    }).then(function (d) { self.guestKeep(d.user_id, d.refresh_token, d.id_token, d.expires_in); });
  };
  // 送出前確認憑證還有五分鐘以上；快過期就先換新的（同時很多個請求只換一次）
  FB.prototype.ready = function () {
    var self = this;
    if (!this.guest || Date.now() < this.guest.expires - 5 * 60000) return Promise.resolve();
    if (!this.renewing) {
      this.renewing = this.guestRefresh(this.guest.refresh).then(function () { self.renewing = null; }, function (e) { self.renewing = null; throw e; });
    }
    return this.renewing;
  };

  // Firebase 帳號登入（曲庫管理員用）
  FB.prototype.signIn = function (email, password, authBase) {
    var self = this;
    var base = authBase || "https://identitytoolkit.googleapis.com/v1";
    return fetch(base + "/accounts:signInWithPassword?key=" + encodeURIComponent(this.apiKey), {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email, password: password, returnSecureToken: true })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.idToken) throw new Error(d.error && /INVALID|NOT_FOUND|PASSWORD/.test(d.error.message) ? "帳號或密碼錯誤" : "登入失敗：" + (d.error ? d.error.message : ""));
      self.idToken = d.idToken;
      return { uid: d.localId, refresh: d.refreshToken, expires: Date.now() + Number(d.expiresIn || 3600) * 1000 };
    });
  };
  FB.prototype.refresh = function (refreshToken, tokenBase) {
    var self = this;
    var base = tokenBase || "https://securetoken.googleapis.com/v1";
    return fetch(base + "/token?key=" + encodeURIComponent(this.apiKey), {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refreshToken)
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.id_token) throw new Error("登入已過期，請重新登入");
      self.idToken = d.id_token;
      return { uid: d.user_id, refresh: d.refresh_token, expires: Date.now() + Number(d.expires_in || 3600) * 1000 };
    });
  };

  // 讀曲庫：/songs 底下每首歌一筆，旋律存成 JSON 字串
  FB.prototype.loadSongs = function () {
    return this.get("songs").then(function (d) {
      var out = [];
      for (var id in d || {}) {
        var s = d[id] || {};
        var m = null;
        try { m = s.melody ? JSON.parse(s.melody) : null; } catch (e) { m = null; }
        if (m && !m.v) m.src = "admin"; // 自訂歌曲的舊旋律多半是房主在管理頁錄的，照樣使用
        out.push({ id: id, title: s.title || "", artist: s.artist || "", difficulty: Number(s.difficulty) || 2, prompt: s.prompt || "", answer: s.answer || "",
          preview: s.preview || "", art: s.art || "", trackId: s.trackId || "", stopAt: s.stopAt == null ? null : Number(s.stopAt), melody: m });
      }
      out.sort(function (a, b) { return (a.artist + a.title).localeCompare(b.artist + b.title, "zh-Hant"); });
      return out;
    });
  };

  return FB;
})();
if (typeof module !== "undefined") module.exports = FB;
