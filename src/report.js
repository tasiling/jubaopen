// 娛樂聚寶盆：問題回報與遊戲回饋（只有伺服器版；收件在 server/feedback.js，全零在曲庫管理頁看，src/admin.js）
// 入口：首頁、等待室的連結，和遊戲中的選單（都是 data-a="report"，src/app.js 轉過來）。
// 對話框自己掛在 <body> 底下、自己畫，不經過 app.js 的 render()：遊戲畫面一直在更新，打字到一半不會被重畫打斷。
// 外觀借用主介面對話框的樣式（.hl-dlg 那一組），另外的樣式在 src/report.css
(function () {
  "use strict";
  var CFG = window.MK_CONFIG || {}, can = !!CFG.server && !!window.fetch && !!window.Promise;
  var st = null, root = null, errs = [], waiting = 0;
  function U() { return window.MK_UI; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ic(d) { return '<svg class="hl-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  var X = "M6 6l12 12M18 6L6 18", CAM = "M4.5 8h3l1.500-2.500h6L16.500 8h3v10.500h-15zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", OK = "M5 12.500l4.500 4.500L19 7.500";

  // 最近的程式錯誤（最多五筆）：回報時一起送出，方便找原因
  function keep(t) { try { t = String(t || "").slice(0, 200); if (t && errs[errs.length - 1] !== t) { errs.push(t); if (errs.length > 5) errs.shift(); } } catch (e) {} }
  window.addEventListener("error", function (e) { keep((e.message || "") + " @" + String(e.filename || "").replace(/^.*\//, "").replace(/\?.*$/, "") + ":" + (e.lineno || 0)); });
  window.addEventListener("unhandledrejection", function (e) { keep("promise: " + (e.reason && (e.reason.message || e.reason))); });

  // 每一類有哪些遊戲（照遊戲櫃的分類），給「哪一款遊戲」的選單用
  function games() {
    var u = U(), sh = (u && u.shelves) || [];
    return sh.map(function (g) { return { name: g[1], list: g[2].map(function (m) { return [m, u.modeName(m)]; }) }; });
  }
  function nameOf(m) { var u = U(); return m && u && u.modeName ? u.modeName(m) : ""; }
  // 現在在哪裡、玩到哪：一起送出的背景資料（server/feedback.js 只收這些欄位）
  function context() {
    var u = U(), S = u && u.inRoom && u.inRoom() ? u.S() : null, P = (S && S.party) || {}, n = navigator, o = {};
    o.where = !S ? "home" : S.status === "lobby" ? "lobby" : "game";
    if (S) {
      o.mode = S.mode || ""; o.status = S.status || ""; o.room = S.code || ""; o.pid = S.me || "";
      o.step = [P.kind, P.step, P.phase].filter(function (x) { return typeof x === "string" && x; }).join("/");
      if (P.round != null) o.round = String(P.round);
      o.players = String((S.players || []).length); o.bots = String(Number(S.bots) || 0); // 電腦玩家不在 players 裡，另外記在 bots
    }
    o.ver = window.MK_VERSION || ""; o.ua = n.userAgent || ""; o.lang = n.language || "";
    o.screen = innerWidth + "x" + innerHeight + "@" + (window.devicePixelRatio || 1);
    o.app = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || n.standalone ? "1" : "0";
    try { if (u && u.lag && u.lag() >= 0) o.lag = String(Math.round(u.lag())); } catch (e) {}
    o.errs = errs.slice();
    return o;
  }
  function myName() {
    var u = U(), S = u && u.inRoom && u.inRoom() ? u.S() : null, me = S && (S.players || []).filter(function (p) { return p.id === S.me; })[0];
    if (me && me.name) return me.name;
    var f = document.getElementById("name"); if (f && f.value) return f.value.trim();
    try { return localStorage.getItem("mk_name") || ""; } catch (e) { return ""; }
  }

  // ── 截圖：在手機上先縮小重存（長邊最多 1280，檔案 190 KB 以內），再變成文字送出 ──
  function shrink(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type || "")) return no(new Error("請選一張圖片"));
      var url = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); no(new Error("這張圖片打不開，請換一張")); };
      im.onload = function () {
        URL.revokeObjectURL(url);
        var side = 1280, q = 0.82, tries = 0;
        (function go() {
          var k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          var d = c.toDataURL("image/jpeg", q), b64 = d.slice(d.indexOf(",") + 1), bytes = Math.floor(b64.length * 3 / 4);
          if (bytes <= 190000 || tries >= 7) return bytes <= 215000 ? ok({ b64: b64, url: d, w: c.width, h: c.height }) : no(new Error("這張圖片太大了，請換一張"));
          tries++; if (q > 0.55) q -= 0.12; else side = Math.round(side * 0.8);
          go();
        })();
      };
      im.src = url;
    });
  }

  // ── 畫面 ──
  var WORDS = {
    bug: { lab: "發生了什麼事", ph: "例如：畫圖的時候，整個畫面會跟著手指上下滑。\n當時在做什麼、畫面變成怎樣，寫得越清楚越好找原因。" },
    idea: { lab: "想說的話", ph: "哪裡好玩、哪裡卡卡的，或是希望多什麼功能，都可以寫。" },
  };
  function html() {
    if (st.done) {
      return '<div class="hl-scrim" data-rp="close"></div><section class="hl-dlg hl-small rp-dlg" role="dialog" aria-modal="true" aria-label="已經收到"><div class="hl-db rp-done"><i class="rp-ok">' + ic(OK) + "</i><h2>收到了，謝謝你</h2><p>" + (st.kind === "bug" ? "這個問題已經記下來，會盡快處理。" : "你的回饋已經送出。") + '</p></div><footer class="hl-df"><button class="hl-red" data-rp="close">完成</button></footer></section>';
    }
    var G = games(), listed = G.some(function (g) { return g.list.some(function (m) { return m[0] === st.game; }); });
    var W = WORDS[st.kind], opts = '<option value=""' + (st.game ? "" : " selected") + ">整個網站、首頁或等待室</option>" + (st.game && !listed ? '<option value="' + esc(st.game) + '" selected>' + esc(nameOf(st.game)) + "</option>" : "") + G.map(function (g) {
      return '<optgroup label="' + esc(g.name) + '">' + g.list.map(function (m) { return '<option value="' + esc(m[0]) + '"' + (st.game === m[0] ? " selected" : "") + ">" + esc(m[1]) + "</option>"; }).join("") + "</optgroup>";
    }).join("");
    var h = '<div class="hl-scrim" data-rp="close"></div><section class="hl-dlg rp-dlg" role="dialog" aria-modal="true" aria-label="回報與回饋"><header class="hl-dh"><h2>回報與回饋</h2><button class="hl-x" data-rp="close" aria-label="關閉">' + ic(X) + '</button></header><div class="hl-db">';
    h += '<div class="rp-seg" role="group" aria-label="要回報哪一種">' + [["bug", "遇到問題"], ["idea", "遊戲回饋"]].map(function (k) { return '<button class="hl-btn' + (st.kind === k[0] ? " on" : "") + '" data-rp="kind" data-v="' + k[0] + '" aria-pressed="' + (st.kind === k[0]) + '">' + k[1] + "</button>"; }).join("") + "</div>";
    h += '<label class="rp-lab" for="rpGame">哪一款遊戲</label><div class="hl-in rp-sel"><select id="rpGame" class="field">' + opts + "</select></div>";
    h += '<label class="rp-lab" for="rpText">' + W.lab + '</label><div class="hl-in rp-ta"><textarea id="rpText" class="field" rows="5" maxlength="2000" placeholder="' + esc(W.ph) + '">' + esc(st.text) + "</textarea></div>";
    h += '<div class="rp-pic">' + (st.img
      ? '<img src="' + st.img.url + '" alt="附上的截圖"><span>已附上一張截圖</span><button class="hl-btn" data-rp="unpic">拿掉</button>'
      : '<label class="hl-btn rp-add">' + ic(CAM) + '<span>' + (st.picBusy ? "處理中…" : "附一張截圖") + '</span><input type="file" id="rpFile" accept="image/*" hidden></label><small>可以不附。有畫面比較容易看懂發生什麼事。</small>') + "</div>";
    h += '<p class="rp-note">送出時會一起附上你的名字、正在玩的遊戲和進度、手機和瀏覽器的種類，方便找出原因。</p>';
    if (st.err) h += '<p class="rp-err" role="alert">' + esc(st.err) + "</p>";
    h += '</div><footer class="hl-df"><button class="hl-red" data-rp="send"' + (st.busy ? " disabled" : "") + ">" + (st.busy ? "送出中…" : "送出") + "</button></footer></section>";
    return h;
  }
  function draw(focus) {
    if (!root) {
      root = document.createElement("div"); root.className = "rp"; document.body.appendChild(root);
      root.addEventListener("click", click);
      root.addEventListener("input", function (e) { if (e.target.id === "rpText") { st.text = e.target.value; if (st.err) { st.err = ""; var m = root.querySelector(".rp-err"); if (m) m.remove(); } } });
      root.addEventListener("change", function (e) {
        if (e.target.id === "rpGame") { st.game = e.target.value; st.picked = true; }
        if (e.target.id === "rpFile" && e.target.files && e.target.files[0]) {
          st.picBusy = true; st.err = ""; draw();
          shrink(e.target.files[0]).then(function (im) { st.img = im; }, function (x) { st.err = x.message; }).then(function () { st.picBusy = false; if (st) draw(); });
        }
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && st && st.open && !st.busy) close(); });
    }
    var body = root.querySelector(".hl-db"), top = body ? body.scrollTop : 0, ta = root.querySelector("#rpText"), had = ta && document.activeElement === ta, pos = had ? ta.selectionStart : 0;
    root.innerHTML = st.open ? html() : "";
    document.body.classList.toggle("rp-lock", !!st.open);
    body = root.querySelector(".hl-db"); if (body) body.scrollTop = top;
    ta = root.querySelector("#rpText");
    if (ta && (had || focus)) { try { ta.focus({ preventScroll: true }); if (had) ta.setSelectionRange(pos, pos); } catch (e) {} }
  }
  function close() { if (!st) return; st.open = false; if (st.done) st = null; else st.err = ""; draw0(); }
  function draw0() { if (root) { root.innerHTML = ""; document.body.classList.remove("rp-lock"); } }
  function click(e) {
    var b = e.target.closest ? e.target.closest("[data-rp]") : null;
    if (!b || !st) return;
    var a = b.getAttribute("data-rp");
    if (a === "close") { if (!st.busy) close(); return; }
    if (a === "kind") { st.kind = b.getAttribute("data-v") === "idea" ? "idea" : "bug"; return draw(); }
    if (a === "unpic") { st.img = null; return draw(); }
    if (a === "send") return send();
  }
  function send() {
    if (st.busy) return;
    var text = (st.text || "").trim();
    if (text.length < 2) { st.err = st.kind === "bug" ? "請寫下發生了什麼事" : "請寫下你的想法"; draw(true); return; }
    st.busy = true; st.err = ""; draw();
    var mine = st, stop = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (stop) stop.abort(); }, 30000);
    fetch("api/feedback", { method: "POST", headers: { "content-type": "application/json" }, signal: stop ? stop.signal : undefined,
      body: JSON.stringify({ kind: st.kind, game: st.game, gameName: nameOf(st.game), name: myName(), text: text, ctx: context(), img: st.img ? st.img.b64 : "" }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.ok) throw new Error(d.error || "沒有送出去，請再試一次"); }); })
      .then(function () { clearTimeout(t); mine.busy = false; mine.done = true; if (st === mine) draw(); },
        function (x) { clearTimeout(t); mine.busy = false; mine.err = /abort|Failed to fetch|NetworkError|Load failed/i.test(String(x && (x.name + x.message))) ? "現在連不上伺服器，內容還留著，等網路順一點再按送出" : x.message; if (st === mine) draw(); });
  }

  // ── 遊戲中的選單 ──
  // 每款遊戲的選單是各自畫的（二十幾種樣子），不一款一款改：畫面每次畫完（app.js 的 render 最後），找到選單裡的「離開房間」，
  // 照旁邊那顆按鈕的樣子複製一顆「問題回報」放在它前面，外觀就會跟著那款遊戲自己的選單。
  // 怎麼認出選單：按鈕上的字是「離開房間」，而且同一塊裡看得到房號（片頭、確認離開的對話框都沒有）。新遊戲的選單照這個慣例就會自動有
  function word(b) { return (b.textContent || "").replace(/\s/g, ""); }
  function attach() {
    var u = U(), S = can && u && u.inRoom && u.inRoom() ? u.S() : null;
    if (!S || S.status === "lobby") return; // 首頁和等待室有自己的連結
    var bs = document.querySelectorAll("#app button"), i;
    for (i = 0; i < bs.length; i++) {
      var L = bs[i];
      if (word(L) !== "離開房間" || L.getAttribute("data-a") === "report") continue;
      var box = L.parentNode, scope = box, up = 0;
      while (scope && up < 4 && !/房號/.test(scope.textContent || "") && scope.id !== "app") { scope = scope.parentNode; up++; }
      if (!scope || scope.id === "app" || !/房號/.test(scope.textContent || "") || /(^|\s)nx(\s|$)/.test(scope.className || "") || scope.querySelector('[data-a="report"]')) continue;
      var sib = [].slice.call(box.children).filter(function (x) { return x.nodeName === "BUTTON"; });
      var pick = function (re) { return sib.filter(function (x) { return re.test(word(x)); })[0]; };
      // 複製哪一顆：優先找和「離開房間」長得一樣（同樣的樣式、裡面的零件一樣多）的「對局紀錄」或「遊戲規則」；都不一樣（例如前面多一個小箭頭）就複製「離開房間」自己
      var like = function (x) { return x && x.className === L.className && x.children.length === L.children.length ? x : null; };
      var pal = like(pick(/^對局紀錄$/)) || like(pick(/^紀錄$/)) || like(pick(/^遊戲規則$/)) || like(pick(/^規則$/)) || L, from = word(pal), b = pal.cloneNode(true);
      ["id", "data-v", "data-id", "disabled", "aria-label", "aria-pressed", "aria-expanded", "aria-controls", "aria-haspopup", "title"].forEach(function (a) { b.removeAttribute(a); });
      b.setAttribute("data-a", "report"); b.setAttribute("data-rpx", "1");
      var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null), n, put = false;
      while ((n = w.nextNode())) { if (!put && n.nodeValue.replace(/\s/g, "") === from) { n.nodeValue = "問題回報"; put = true; } else if (n.nodeValue.trim()) n.nodeValue = ""; }
      if (!put) b.textContent = "問題回報";
      box.insertBefore(b, pick(/^結束本局$/) || L);
    }
  }

  // ── 全零自己：在這台裝置登入過曲庫管理的話，首頁的「曲庫管理」旁邊顯示還沒處理的回報有幾則 ──
  function count() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem("mk_admin_auth") || "null"); } catch (e) {}
    if (!can || !saved || !saved.refresh || !window.FB) return;
    var f = new FB("", CFG.apiKey);
    f.refresh(saved.refresh, CFG.tokenBase).then(function (a) {
      try { localStorage.setItem("mk_admin_auth", JSON.stringify({ uid: a.uid, refresh: a.refresh })); } catch (e) {}
      return fetch("api/feedback/count", { headers: { authorization: "Bearer " + f.idToken } });
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !(d.open >= 0) || d.open === waiting) return;
      waiting = d.open; var u = U(); if (u && !(st && st.open)) u.render();
    }).catch(function () {});
  }
  if (can) setTimeout(count, 2500);

  window.MK_REPORT = {
    can: can,
    // 打開對話框。在房間裡預設選現在這一款；上次寫到一半沒送出的內容會留著
    open: function (kind) {
      if (!can) return;
      if (!st) st = { kind: "bug", game: "", text: "", img: null, busy: false, done: false, err: "", picked: false };
      if (kind) st.kind = kind;
      var u = U(), S = u && u.inRoom && u.inRoom() ? u.S() : null;
      if (!st.picked) st.game = S && S.mode ? S.mode : "";
      st.open = true; draw(); // 不自動跳到輸入框：手機鍵盤一出來會蓋住半個對話框
    },
    attach: attach,
    isOpen: function () { return !!(st && st.open); },
    waiting: function () { return waiting; },
  };
})();
