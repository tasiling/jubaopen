// 曲庫管理頁的「玩家回報」：看玩家從遊戲裡送來的問題回報和遊戲回饋（只有伺服器版；伺服器在 server/feedback.js，玩家那一頭在 src/report.js）
// admin.js 登入後呼叫 MK_ADMIN_REPORT.start(拿登入憑證的函式)
(function () {
  "use strict";
  var CFG = window.MK_CONFIG || {}, token = null, list = [], tab = "open", shown = {};
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function say(text, ok) { $("fbMsg").innerHTML = text ? '<div class="msg ' + (ok ? "ok" : "err") + '">' + esc(text) + "</div>" : ""; }
  function api(path, opt) {
    opt = opt || {}; opt.headers = Object.assign({ authorization: "Bearer " + token() }, opt.headers || {});
    return fetch("api/feedback" + (path ? "/" + path : ""), opt).then(function (r) {
      if (opt.raw) { if (!r.ok) throw new Error("讀不到截圖"); return r.blob(); }
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || "讀取失敗（" + r.status + "）"); return d; });
    });
  }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function when(at) { var d = new Date(at); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + " " + two(d.getHours()) + ":" + two(d.getMinutes()); }
  // 從瀏覽器自己報的那串字看出是什麼裝置、什麼瀏覽器
  function device(ua) {
    ua = ua || "";
    var d = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "其他裝置";
    var os = (/(?:iPhone OS|CPU OS) (\d+)[_.](\d+)/.exec(ua) || /Android (\d+)(?:\.(\d+))?/.exec(ua) || []), v = os[1] ? " " + os[1] + (os[2] ? "." + os[2] : "") : "";
    var b = /Line\//.test(ua) ? "LINE 內建瀏覽器" : /FBAN|FBAV|Instagram/.test(ua) ? "臉書或 IG 內建瀏覽器" : /CriOS|Chrome\//.test(ua) && !/Edg/.test(ua) ? "Chrome" : /Edg/.test(ua) ? "Edge" : /FxiOS|Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "瀏覽器不明";
    return d + v + "・" + b;
  }
  var WHERE = { home: "首頁", lobby: "等待室", game: "遊戲中" };
  // 當時的狀況，一行一項
  function facts(x) {
    var c = x.ctx || {}, o = [];
    o.push("位置：" + (WHERE[c.where] || "不明") + (c.mode ? "・正在玩的是 " + c.mode : "") + (c.step ? "・階段 " + c.step : "") + (c.round ? "・第 " + c.round + " 輪" : "") + (c.players ? "・" + c.players + " 位玩家" + (Number(c.bots) ? "加 " + c.bots + " 個電腦" : "") : "") + (c.room ? "・房號 " + c.room : ""));
    o.push("裝置：" + device(c.ua) + (c.screen ? "・畫面 " + c.screen : "") + (c.app === "1" ? "・從主畫面圖示開的" : ""));
    o.push("網站版本：" + (c.ver || "不明") + (c.lag ? "・連線延遲 " + c.lag + " 毫秒" : ""));
    if (c.errs && c.errs.length) o.push("程式錯誤：" + c.errs.join("；"));
    if (c.ua) o.push("瀏覽器原文：" + c.ua);
    return o;
  }
  function plain(x) {
    return "【" + (x.kind === "idea" ? "遊戲回饋" : "問題回報") + "】" + (x.gameName || "整個網站") + "｜" + when(x.at) + (x.name ? "｜" + x.name : "") + "\n" + x.text + "\n" + facts(x).map(function (l) { return "・" + l; }).join("\n") + (x.img ? "\n・有附截圖（在曲庫管理頁看）" : "");
  }
  function copy(text, okText) {
    var done = function () { say(okText, true); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(done, function () { say("這個瀏覽器不讓網頁複製，請長按文字自己選取"); });
    var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); done(); } catch (e) { say("這個瀏覽器不讓網頁複製，請長按文字自己選取"); }
    t.remove();
  }
  function render() {
    var open = list.filter(function (x) { return x.state === "open"; }), done = list.filter(function (x) { return x.state !== "open"; }), show = tab === "open" ? open : tab === "done" ? done : list;
    $("fbCount").textContent = open.length ? "（" + open.length + " 則還沒處理）" : "";
    $("fbTabs").innerHTML = [["open", "還沒處理 " + open.length], ["done", "處理過 " + done.length], ["all", "全部 " + list.length]].map(function (t) { return '<button class="small' + (tab === t[0] ? " primary" : "") + '" data-fb="tab" data-v="' + t[0] + '">' + t[1] + "</button>"; }).join("") +
      '<button class="small" data-fb="copyAll"' + (open.length ? "" : " disabled") + ">複製還沒處理的全部內容</button>" + '<button class="small" data-fb="reload">重新整理</button>';
    $("fbList").innerHTML = show.length ? show.map(function (x) {
      return '<div class="fb-item' + (x.state === "open" ? "" : " done") + '" data-id="' + esc(x.id) + '"><div class="badges"><span class="badge ' + (x.kind === "idea" ? "ok" : "warn") + '">' + (x.kind === "idea" ? "遊戲回饋" : "問題回報") + '</span><span class="badge">' + esc(x.gameName || "整個網站") + '</span><span class="badge">' + when(x.at) + "</span>" + (x.name ? '<span class="badge">' + esc(x.name) + "</span>" : "") + (x.state === "open" ? "" : '<span class="badge">處理過</span>') + "</div>" +
        '<div class="fb-text">' + esc(x.text) + "</div>" +
        (x.img ? '<div class="fb-pic">' + (shown[x.id] ? '<a href="' + shown[x.id] + '" target="_blank" rel="noopener"><img src="' + shown[x.id] + '" alt="玩家附的截圖"></a>' : '<button class="small" data-fb="pic">看截圖</button>') + "</div>" : "") +
        '<details class="fb-more"><summary>當時的狀況</summary><ul>' + facts(x).map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul></details>" +
        '<div class="row"><button class="small' + (x.state === "open" ? " primary" : "") + '" data-fb="state">' + (x.state === "open" ? "處理好了" : "改回還沒處理") + '</button><button class="small" data-fb="copy">複製這一則</button><button class="small" data-fb="del">刪除</button></div></div>';
    }).join("") : '<p class="muted">' + (tab === "open" ? "目前沒有還沒處理的回報。" : "這裡還沒有東西。") + "</p>";
  }
  function load(quiet) {
    return api("").then(function (d) { list = d.list || []; if (!quiet) say(""); render(); }, function (e) { say(e.message); });
  }
  function click(e) {
    var b = e.target.closest("[data-fb]"); if (!b) return;
    var a = b.getAttribute("data-fb"), it = b.closest(".fb-item"), id = it && it.getAttribute("data-id"), x = list.filter(function (r) { return r.id === id; })[0];
    if (a === "tab") { tab = b.getAttribute("data-v"); return render(); }
    if (a === "reload") return load();
    if (a === "copyAll") return copy(list.filter(function (r) { return r.state === "open"; }).map(plain).join("\n\n"), "已複製，可以直接貼給 Claude 處理");
    if (!x) return;
    if (a === "copy") return copy(plain(x), "已複製這一則");
    if (a === "pic") { b.disabled = true; b.textContent = "讀取中…"; return api("img/" + id, { raw: true }).then(function (blob) { shown[id] = URL.createObjectURL(blob); render(); }, function (err) { say(err.message); render(); }); }
    if (a === "state") { var to = x.state === "open" ? "done" : "open"; b.disabled = true; return api(id, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ state: to }) }).then(function () { x.state = to; say(""); render(); }, function (err) { say(err.message); render(); }); }
    if (a === "del") { if (!confirm("刪掉這一則回報？刪掉就找不回來了。")) return; b.disabled = true; return api(id, { method: "DELETE" }).then(function () { list = list.filter(function (r) { return r.id !== id; }); say(""); render(); }, function (err) { say(err.message); render(); }); }
  }
  window.MK_ADMIN_REPORT = {
    start: function (getToken) {
      if (!CFG.server || !$("fbCard")) return;
      token = getToken; $("fbCard").style.display = "";
      if (!$("fbCard").dataset.on) { $("fbCard").dataset.on = "1"; $("fbCard").addEventListener("click", click); }
      load();
    },
  };
})();
