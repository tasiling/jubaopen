// 單頁桌面：風聲、演化論共用的版面（src/table/）。一頁看完不用捲，由上到下固定是
//   標題列 → 現在要做什麼（輪到你／可以插手／先等一下＋倒數＋走到哪一步）→ 牌桌 → 能按的按鈕和手牌
// 長的說明一律放在點開才看的面板。只有「現在能按的」會發亮
(function () {
  var T = (window.MK_TB = {}), U = null;
  var sheet = "", sent = "", sentN = 0, key = "", mode = "", top0 = false;
  function ui() { return (U = window.MK_UI); }
  function S() { return U.S(); }
  function esc(x) { return U.esc(x); }
  T.ui = ui; T.esc = function (x) { return ui().esc(x); }; T.S = function () { return ui().S(); };
  T.btn = function (a, label, v, cls, dis, sub) { return '<button type="button" class="tbb ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + "><span>" + label + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</button>"; };

  // ── 現在要做什麼 ──  st：go 輪到你、may 可以插手、wait 先等一下
  var ST = { go: "輪到你", may: "可以插手", wait: "先等一下" };
  T.now = function (o) {
    var s = S(), end = s.timerEndsAt, left = end ? Math.max(0, Math.ceil((end - U.now()) / 1000)) : 0, all = end ? Math.max(1, end - (s.timerStartsAt || s.now)) : 1;
    var busy = T.busy(), think = s.botTime && o.st === "wait" && !!end; // 在等電腦想的時候不倒數，只寫思考中；換我能插手時才要看時間
    return '<section class="tb-now st-' + o.st + (busy ? " busy" : "") + '" role="status" aria-live="polite"' + (end && !think ? ' data-low="' + end + '"' : "") + '>' +
      '<div class="tb-rail"><b class="tb-st">' + (busy ? "送出中…" : o.tag || ST[o.st]) + "</b>" + (o.rail || []).map(function (r, i) { return '<span class="' + (i === o.i ? "on" : i < o.i ? "ok" : "") + '">' + r + "</span>"; }).join("<i></i>") + "</div>" +
      '<div class="tb-say"><div><h2>' + o.title + "</h2>" + (o.sub ? "<p>" + o.sub + "</p>" : "") + "</div>" +
      (think ? '<div class="tb-clock think"><span>思考中</span><i></i><i></i><i></i></div>' : end ? '<div class="tb-clock" role="timer" aria-label="剩餘秒數"><b data-left="' + end + '">' + left + "</b><small>秒</small></div>" : "") + "</div>" +
      (think ? '<div class="tb-bar think"><i></i></div>' : end ? '<div class="tb-bar"><i data-ends="' + end + '" data-total="' + all + '" style="width:' + Math.max(0, Math.min(100, (end - U.now()) / all * 100)) + '%"></i></div>' : "") + "</section>";
  };
  // ── 標題列 ──
  T.top = function (name, prog) {
    return '<header class="tb-top"><h1>' + U.GI(mode, "e") + esc(name) + "</h1><span>" + esc(prog || "") + '</span><nav><button type="button" data-a="x.sheet" data-v="rules">規則</button><button type="button" data-a="x.sheet" data-v="log">紀錄</button><button type="button" class="mn" data-a="x.sheet" data-v="menu" aria-label="選單">選單</button></nav></header>';
  };
  T.page = function (cls, parts) {
    return '<div class="tbx ' + cls + '">' + parts.top + parts.now + '<main class="tb-main">' + parts.main + '</main><footer class="tb-dock' + (T.busy() ? " busy" : "") + '">' + parts.dock + "</footer></div>" + sheetHtml(parts.sheet) + (parts.over || "");
  };
  // ── 點開才看的面板 ──
  function rulesHtml() {
    var R = (window.MK_RULES || {})[mode] || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return (R.intro ? "<p>" + esc(R.intro) + "</p>" : "") + "<h4>怎麼玩</h4><ol>" + (R.how || []).map(li).join("") + "</ol><h4>怎麼贏</h4><ul>" + (R.win || []).map(li).join("") + "</ul>" + (R.tips && R.tips.length ? "<h4>小提醒</h4><ul>" + R.tips.map(li).join("") + "</ul>" : "") +
      (R.extra ? "<h4>" + esc(R.extra[0]) + '</h4><dl class="ex">' + R.extra[1].map(function (x) { return "<dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + "</dd>"; }).join("") + "</dl>" : "");
  }
  function sheetHtml(extra) {
    if (!sheet) return "";
    var i = sheet.indexOf(":"), k = i < 0 ? sheet : sheet.slice(0, i), a = i < 0 ? "" : sheet.slice(i + 1), s = S(), t = "", b = "";
    if (k === "rules") { t = "遊戲規則"; b = rulesHtml(); }
    else if (k === "log") { t = "對局紀錄"; b = '<ol class="lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>"; }
    else if (k === "menu") {
      t = "選單";
      var off = s.players.filter(function (p) { return p.left || p.connected === false; });
      b = '<p>房號 <b class="rm">' + esc(s.code) + "</b></p>" + (off.length ? "<p>" + off.map(function (p) { return esc(p.name) + (p.left ? "（已離開）" : "（離線）"); }).join("、") + "</p>" : "") + '<div class="vl">' + (mode === "fengsheng" ? U.vol().replace("🔊", window.MK_FS.ic("vol")) : U.vol()) + "</div>" +
        (s.hostId === s.me && s.status === "playing" && s.botPace && s.botPace.on ? '<div class="pace-in"><h4>電腦思考時間</h4>' + U.paceSeg() + "</div>" : "") +
        (mode === "fengsheng" ? '<div class="tb-acts">' + T.btn("sheet", "對局紀錄", "log", "line") + T.btn("sheet", "遊戲規則", "rules", "line") + "</div>" : "") +
        '<div class="tb-acts">' + (s.hostId === s.me && s.status !== "ended" ? T.btn("sheet", "結束這一局", "abort", "line") : "") + T.btn("sheet", "離開房間", "leave", "line") + "</div>";
    }
    else if (k === "abort") { t = "要結束這一局嗎？"; b = '<p>大家會一起回到等待室，這一局不算結果。</p><div class="tb-acts">' + T.btn("sheet", "繼續玩", "", "line") + '<button type="button" class="tbb bad" data-a="abortYes"><span>結束這一局</span></button></div>'; }
    else if (k === "leave") { t = "要離開房間嗎？"; b = "<p>" + (s.status === "ended" ? "這一局已經結束。" : "這局還沒結束。離開後用這台裝置輸入房號 " + esc(s.code) + "，可以回到這一局。") + '</p><div class="tb-acts">' + T.btn("sheet", "留下", "", "line") + '<button type="button" class="tbb bad" data-a="leaveYes"><span>離開</span></button></div>'; }
    else { var x = extra && extra(k, a); if (!x) return ""; t = x.t; b = x.b; }
    return '<div class="tbx-layer"><button type="button" class="veil" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="tb-dlg k-' + k + '" role="dialog" aria-modal="true" aria-label="' + esc(t) + '"><div class="dh"><h3>' + esc(t) + '</h3><button type="button" data-a="x.sheet" data-v="">關閉</button></div><div class="db">' + b + "</div></div></div>";
  }
  T.sheets = sheetHtml; // 自己排版的畫面（風聲）直接拿面板用
  T.ST = ST;
  T.sheet = function (v) { if (v !== undefined) { sheet = v || ""; U.render(); } return sheet; };

  // ── 狀態變化：換階段時收掉面板、輪到自己時震一下 ──
  T.watch = function (m, k, st) {
    ui(); mode = m;
    if (S().notice && S().notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (k === key) return false;
    key = k; sent = ""; top0 = true;
    if (st === "end") sheet = ""; // 一局結束：打開的面板都收掉，才看得到結果
    if (/^(me|who)/.test(sheet) === false && st === "go" && sheet && !/^(menu|abort|leave)/.test(sheet)) sheet = "";
    if (st === "go" && navigator.vibrate) try { navigator.vibrate(35); } catch (e) {}
    return true;
  };
  // 換到下一步就回到牌桌最上面，不會停在剛剛捲到的地方
  T.toTop = function () { top0 = true; };
  T.after = function () { if (!top0) return; top0 = false; var m = document.querySelector(".tb-main"); if (m) m.scrollTop = 0; };
  T.busy = function () { return !!sent && sent === key; };
  // 送出後馬上顯示「送出中」並鎖住，避免重複按；太久沒回應就讓人再按一次
  T.act = function (a, d) {
    if (T.busy()) return;
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; U.send(a, d); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.render(); } }, 4000);
  };
  T.reset = function () { sheet = ""; sent = ""; key = ""; };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet && document.querySelector(".tb-dlg")) { e.preventDefault(); T.sheet(""); } });
})();
