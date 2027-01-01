// 主介面：首頁、房間（手機是房間／遊戲櫃／規則三頁，電腦是三欄同時看）、遊戲設定、選頭像、玩家小選單。
// 資料和設定項目由 app.js 準備好傳進來，這裡只負責畫面。樣式在 hall.css，全部限制在 .hl 裡。
window.MK_HALL = (function () {
  "use strict";
  var C = {}, st = { tab: "room", sheet: "", avTab: "all", sel: "", del: false, q: "", fit: false, coop: false, invite: "" }, COVERS = "@@HALL_COVERS@@".split(" ");
  function A(n) { return "hall/img/" + n + ".webp?v=@@HALL_V@@"; }
  function esc(s) { return C.esc(s); }
  var P = {
    swap: "M4 8h15l-4-4M20 16H5l4 4", pen: "M4 20l1.2-4.8L16 4.4l3.6 3.6L8.8 18.8zM13.5 7l3.5 3.5", note: "M9 18V5.5l11-2V16M9 18a3 2.6 0 1 1-6 0a3 2.6 0 1 1 6 0M20 16a3 2.6 0 1 1-6 0a3 2.6 0 1 1 6 0",
    vol: "M4 9.5v5h3.6L12.5 19V5L7.6 9.5zM16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2", copy: "M8.5 8.5h11v11h-11zM5 15.5H4.5v-11h11V5", x: "M6 6l12 12M18 6L6 18", ok: "M4.5 12.5l5 5L19.5 7",
    search: "M10.5 4.5a6 6 0 1 0 0 12a6 6 0 1 0 0-12M15 15l5 5", gear: "M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8M10.4 3.5h3.2l.5 2.5 1.7.9 2.4-.8 1.6 2.8-1.9 1.7v2.8l1.9 1.7-1.6 2.8-2.4-.8-1.7.9-.5 2.5h-3.2l-.5-2.5-1.7-.9-2.4.8-1.6-2.8 1.9-1.7v-2.8L4.2 8.9l1.6-2.8 2.4.8 1.7-.9z",
    book: "M12 6.5C9.5 4.6 6.5 4.4 3.5 5v13c3-.6 6-.4 8.5 1.5 2.500-1.900 5.500-2.100 8.500-1.500V5c-3-.6-6-.4-8.500 1.500zM12 6.500v13", home: "M4 11.500L12 4.500l8 7M6.500 9.800v9.700h4V14h3v5.500h4V9.800", box: "M4.500 9l2-4h11l2 4v10h-15zM4.500 9h15M9.500 12.500h5",
    plus: "M12 5.500v13M5.500 12h13", lock: "M6.500 11h11v8.500h-11zM8.800 11V8a3.200 3.200 0 0 1 6.400 0v3", mix: "M3 7h3.500c5 0 6 10 11 10H21M18 14l3 3-3 3M3 17h3.500c1.700 0 2.900-1.200 3.900-2.800M13.500 9.500C14.500 8 15.700 7 17.500 7H21M18 4l3 3-3 3", glass: "M7 3.500h10M7 20.500h10M8 3.500c0 5 8 6 8 8.500s-8 3.500-8 8.500M16 3.500c0 5-8 6-8 8.500s8 3.500 8 8.500", people: "M12 5a3.300 3.300 0 1 0 0 6.600A3.300 3.300 0 1 0 12 5M5.500 19.500c.5-4 3-6 6.500-6s6 2 6.500 6z", chat: "M4 5h16v10.500h-9L7 19v-3.500H4z",
    cam: "M4 8.500h3.500L9 6h6l1.500 2.500H20v10.500H4zM12 10.200a3.300 3.300 0 1 0 0 6.600a3.300 3.300 0 1 0 0-6.600", bin: "M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500",
    trophy: "M8 4.500h8v5a4 4 0 0 1-8 0zM8 6H4.500c0 3 1 4.500 3.600 4.800M16 6h3.500c0 3-1 4.500-3.600 4.800M12 13.500V17M8.500 19.500h7M9.500 17h5", wifi: "M3.5 9.800a12 12 0 0 1 17 0M6.600 13.200a7.600 7.600 0 0 1 10.800 0M9.700 16.500a3.300 3.300 0 0 1 4.600 0M12 19.600h.01", chat: "M4.5 5.5h15v10.5h-8l-4.5 3.5v-3.5h-2.5z", door: "M13 4.500H5.500v15H13M10 12h10M16.500 8.500L20 12l-3.500 3.500",
  };
  function I(n, cls) { return '<svg class="hl-ic ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>'; }
  function face(a, cls) { return '<span class="hl-av ' + (cls || "") + '"><img src="' + MK_AV.url(a) + '" alt="" draggable="false"></span>'; }
  function ring(a, cls) { return '<span class="hl-ring ' + (cls || "") + '"><img class="f" src="' + MK_AV.url(a) + '" alt="" draggable="false"><img class="r" src="' + A("ring") + '" alt="" draggable="false"></span>'; }
  function sign(t, extra) { return '<div class="hl-sign"><b>' + t + "</b>" + (extra ? "<em>" + extra + "</em>" : "") + "</div>"; }
  function logo(cls) { return '<img class="hl-logo ' + (cls || "") + '" src="' + A("logo") + '" width="1107" height="627" alt="" draggable="false">'; }
  function signs() { // 電腦版首頁：掛在標誌上方的招牌，不會被面板蓋住（位置是 1440×900 的座標）
    return '<div class="hl-signs" aria-hidden="true">' + [["mic", 34, 112, 108], ["spade", 170, 58, 106], ["palette", 300, 20, 112], ["music", 452, 28, 106], ["dice", 580, 62, 106], ["crown", 690, 150, 112]].map(function (s) {
      return '<span class="s-' + s[0] + '" style="--x:' + s[1] + ";--y:" + s[2] + ";--w:" + s[3] + '"><img src="' + A("s-" + s[0]) + '" alt="" draggable="false"></span>'; }).join("") + "</div>";
  }
  function wins(q, shut) { return '<div class="hl-scrim' + (shut ? " shut" : "") + '" data-a="hl.close"></div>' + q; }
  function dialog(cls, title, body, foot) {
    return wins('<section class="hl-dlg ' + cls + '" role="dialog" aria-modal="true" aria-label="' + title.replace(/<[^>]*>/g, "") + '"><header class="hl-dh"><h2>' + title + '</h2><button class="hl-x" data-a="hl.close" aria-label="關閉">' + I("x") + '</button></header><div class="hl-db">' + body + "</div>" + (foot ? '<footer class="hl-df">' + foot + "</footer>" : "") + "</section>", / shut$/.test(cls));
  }
  function volDialog(vol) { return vol ? '<div class="hl-scrim" data-a="volToggle"></div><section class="hl-dlg hl-small hl-vol" role="dialog" aria-modal="true" aria-label="音量"><header class="hl-dh"><h2>音量</h2><button class="hl-x" data-a="volToggle" aria-label="關閉">' + I("x") + '</button></header><div class="hl-db">' + vol + "</div></section>" : ""; }

  // ── 首頁 ──
  function home(o) {
    var av = MK_AV.mine(), dis = o.busy ? " disabled" : "", h = '<div class="hall hl-home">' + signs();
    h += '<div class="hl-brand"><h1>' + logo() + '<span class="sr-only">娛樂聚寶盆</span></h1><p class="hl-lead">開一間房，把家人朋友找進來，<br>' + o.count + " 款遊戲隨時換著玩。</p></div>";
    h += '<main class="hl-panel hl-door">';
    if (o.back) h += '<div class="hl-back"><p>正在連回房間 ' + esc(o.back) + '…</p><button class="hl-btn" data-a="forget">不連了，回首頁</button></div>';
    h += '<div class="hl-who"><button class="hl-mine" data-a="hl.av" aria-label="換頭像">' + ring(av) + '</button><button class="hl-btn hl-chg" data-a="hl.av">' + I("swap") + "換頭像</button></div>";
    h += '<label class="hl-lab" for="name">暱稱</label><div class="hl-in"><input id="name" class="field" maxlength="12" placeholder="例如：全零" autocomplete="off" value="' + esc(o.name) + '"><label for="name" aria-hidden="true">' + I("pen") + "</label></div>";
    if (st.invite) h += '<button class="hl-red" data-a="join"' + dis + ">加入房間 " + esc(st.invite) + '</button><input id="room" type="hidden" value="' + esc(st.invite) + '"><div class="hl-or"><span>或是</span></div><div class="hl-row"><button class="hl-btn" data-a="create"' + dis + '>自己開新房間</button><button class="hl-btn" data-a="hl.noInvite">改填其他房號</button></div>';
    else h += '<button class="hl-red" data-a="create"' + dis + '>開新房間</button><div class="hl-or"><span>加入房間</span></div><div class="hl-row"><div class="hl-in dk grow"><input id="room" class="field code-field" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="六位數房號" placeholder="六位數房號"></div><button class="hl-btn hl-join" data-a="join"' + dis + ">加入</button></div>";
    h += '<div class="hl-links">' + dlLink() + rpLink() + '<a class="hl-link" href="admin.html">' + I("note") + "<span>曲庫管理</span>" + rpBadge() + "</a></div></main>";
    return h + (st.sheet === "av" ? picker(o.name, null) : st.sheet === "dl" ? dlDialog() : "") + "</div>";
  }

  // ── 問題回報與遊戲回饋（src/report.js）：首頁和等待室的入口；全零登入過曲庫管理的裝置，會在「曲庫管理」旁邊看到還沒處理的則數 ──
  function rpLink(cls) { return window.MK_REPORT && MK_REPORT.can ? '<button class="hl-link ' + (cls || "") + '" data-a="report">' + I("chat") + "<span>問題回報</span></button>" : ""; }
  function rpBadge() { var n = window.MK_REPORT ? MK_REPORT.waiting() : 0; return n ? '<b class="hl-badge" aria-label="有 ' + n + ' 則回報還沒處理">' + (n > 99 ? "99+" : n) + "</b>" : ""; }

  // ── 網路不好怎麼辦（原本叫「先下載遊戲」，會讓人以為不下載就不能玩）：在網路順的地方把一整類遊戲的畫面存進裝置（src/flow.js 的 stash、src/sw.js）──
  function stash() { var F = window.MK_FLOW && MK_FLOW.stash; return F && F.can ? F : null; }
  function dlLink(cls) { return stash() ? '<button class="hl-link ' + (cls || "") + '" data-a="hl.dl">' + I("wifi") + "<span>網路不好怎麼辦</span></button>" : ""; }
  function dlCats() { return C.SHELVES.slice().reverse(); } // 牌類和桌遊排前面；要邊玩邊抓歌的兩類排最後
  function mb(n) { return n < 1 ? "不到 1 MB" : "約 " + n + " MB"; }
  function dlDialog() {
    var F = stash(), cats = dlCats(), left = [];
    if (!F) return "";
    var rows = cats.map(function (g) {
      var x = F.state(g[0]), r;
      if (x.s !== "ok" && x.s !== "run" && x.s !== "wait") left.push(g[0]);
      if (x.s === "run") r = '<span class="hl-dlp" role="status"><i style="width:' + x.pct + '%"></i><b>' + (x.pack ? "準備中" : "儲存中 " + x.pct + "%") + "</b></span>";
      else if (x.s === "wait") r = '<span class="hl-dls">等待中</span>';
      else if (x.s === "ok") r = '<span class="hl-dls ok">' + I("ok") + "已存好</span>";
      else r = '<button class="hl-btn" data-a="hl.dlGet" data-v="' + g[0] + '">' + (x.s === "old" ? "更新" : x.s === "bad" ? "再試一次" : "存起來") + "</button>";
      return '<li><span class="hl-dln"><b>' + g[1] + "</b><small>" + g[2].length + " 款・" + mb(F.size([g[0]])) + (x.s === "old" ? "<em>網站更新過，有些畫面換了</em>" : x.s === "bad" ? "<em>有 " + x.bad + " 個檔案沒存到</em>" : "") + "</small></span>" + r + "</li>";
    }).join("");
    var body = '<p class="hl-dlt">平常不用管這裡，直接開房間就能玩。要去網路不好的地方之前，可以先把想玩的遊戲存進這台裝置，到時候打開就不用等圖片。</p><ul class="hl-dll">' + rows + "</ul>" +
      '<p class="muted">第一次會一起存主畫面和遊戲封面（' + mb(F.size([], true)) + "）。存好之後，玩的時候還是要連線，只是圖片不用再重新抓。聽歌和唱歌的遊戲要一邊玩一邊抓歌曲，網路不好時比較不適合。</p>";
    var foot = '<div class="hl-row">' + (left.length ? '<button class="hl-btn" data-a="hl.dlGet" data-v="all">' + (left.length < cats.length ? "其餘都存" : "全部存起來") + "<small>" + mb(F.size(left)) + "</small></button>" : "") + '<button class="hl-red" data-a="hl.close">完成</button></div>';
    return dialog("hl-dl", "網路不好怎麼辦", body, foot);
  }

  // ── 選頭像 ──
  function picker(name, S) {
    var cur = S ? MK_AV.of(S.me) : MK_AV.mine(), sel = st.sel || cur, taken = {}, pics = C.photo ? MK_PHOTO.list() : [], tab = st.avTab === "mine" && !C.photo ? "all" : st.avTab, list = tab === "mine" ? pics : tab === "all" ? pics.concat(MK_AV.all) : MK_AV.groups.filter(function (g) { return g[0] === tab; })[0][2], own = MK_AV.up(sel) && pics.indexOf(sel) >= 0;
    if (S) S.players.forEach(function (p) { if (p.id !== S.me && p.av) taken[p.av] = p.name; });
    return '<div class="hl-scrim" data-a="hl.close"></div><section class="hl-pick" role="dialog" aria-modal="true" aria-label="選頭像"><button class="hl-x" data-a="hl.close" aria-label="關閉">' + I("x") + "</button>" + sign("選頭像") +
      '<div class="hl-big">' + ring(sel) + (name ? "<b>" + esc(name) + "</b>" : "") + '</div><div class="hl-panel"><div class="hl-chips" role="group" aria-label="頭像分類">' + [["all", "全部"]].concat(C.photo ? [["mine", I("cam") + "我的照片"]] : [], MK_AV.groups).map(function (g) {
        return '<button class="hl-btn' + (tab === g[0] ? " on" : "") + '" data-a="hl.avTab" data-v="' + g[0] + '" aria-pressed="' + (tab === g[0]) + '">' + g[1] + "</button>"; }).join("") + '</div><div class="hl-avs' + (tab === "mine" ? " mine" : "") + '" id="hlAvs">' + (C.photo && (tab === "mine" || tab === "all") ? '<button class="hl-up" data-a="hl.avUp"><span class="hl-pf0">' + I("cam") + "</span><b>上傳照片</b></button>" : "") + list.map(function (a) {
        var t = taken[a];
        return '<button data-a="hl.avSel" data-v="' + a + '" class="' + (a === sel ? "on" : "") + (t ? " no" : "") + '" aria-pressed="' + (a === sel) + '" aria-label="' + MK_AV.label(a) + (t ? "，" + esc(t) + "已經選了" : "") + '"' + (t ? " disabled" : "") + ">" + face(a) + (a === sel ? "<i>" + I("ok") + "</i>" : "") + (t ? "<small>" + I("lock") + "<span>" + esc(t) + "</span></small>" : "") + "</button>";
      }).join("") + (tab === "mine" ? '<p class="hl-note">照片存在你的手機或電腦裡，可以存 ' + MK_PHOTO.max + " 張。用照片當頭像時，只有同一間房的人看得到；房間刪除時，照片也會一起刪除。</p>" : "") + '</div><div class="hl-pf">' + (own ? '<button class="hl-btn' + (st.del ? " warn" : "") + '" data-a="hl.avDel">' + (st.del ? "確定刪除" : I("bin") + "刪除") + "</button>" : '<button class="hl-btn" data-a="hl.avRnd">' + I("mix") + "隨機</button>") + '<button class="hl-red" data-a="hl.avUse">使用這個頭像</button></div></div></section>';
  }

  // 設定的按鈕一排放幾個：看最長的那個字，放不下就換成少一點，最後一排盡量不要只剩一個
  function cols(n, w, room) { for (var k = n; k > 1; k--) if (k * w + (k - 1) * 8 <= room && (n % k === 0 || n % k >= Math.min(2, k - 1))) return k; return n > 1 && 2 * w + 8 <= room ? 2 : 1; }
  function layout(set) {
    return set.replace(/<div class="muted small-t">([^<]*)<\/div>(?=<div class="(?:seg|scn))/g, '<h3 class="set-h">$1</h3>').replace(/<div class="seg[^"]*">([\s\S]*?)<\/div>/g, function (all, inner) {
      var l = inner.split("</button>").slice(0, -1).map(function (b) { return Array.from(b.replace(/<[^>]*>/g, "")).reduce(function (a, c) { return a + (/[\x20-\x7e]/.test(c) ? 0.6 : 1); }, 0); }), w = Math.max.apply(null, l) * 16 + 54;
      return '<div class="seg" style="--n:' + cols(l.length, w, 326) + ";--d:" + cols(l.length, w, 610) + '">' + inner + "</div>";
    });
  }
  // ── 房間 ──
  function cover(m, small) { // 遊戲封面：遊戲櫃用小圖，現在要玩用大圖；還沒有封面的新遊戲先用圖示
    var g = C.MODES[m].group, has = COVERS.indexOf(m) >= 0;
    return '<span class="hl-cov g-' + g + (has ? " pic" : "") + '">' + (has ? '<img src="hall/covers/' + m + (small ? "-s" : "") + ".webp?v=@@HALL_V@@" + '" alt="" loading="' + (small ? "lazy" : "eager") + '" draggable="false">' : '<span class="gicon">' + C.GI("e-cards") + "</span>") + "</span>";
  }
  function people(S, o) {
    var w = S.wishes || {}, n = S.players.length, bots = o.bots, all = Math.min(8, Math.max(4, Math.ceil((n + bots) / 4) * 4)), h = "", i; // all：手機上畫到第幾格；電腦版八格都畫
    S.players.forEach(function (p) {
      var me = p.id === S.me, own = p.id === S.hostId, wish = w[p.id] && C.MODES[w[p.id]] ? C.MODES[w[p.id]].name : "", tap = me || o.isHost || wish;
      h += "<" + (tap ? 'button data-a="' + (me ? "hl.av" : "hl.pl") + '" data-id="' + p.id + '" aria-label="' + esc(p.name) + (me ? "，換頭像" : "，打開選單") + '"' : "div") + ' class="list-pl' + (me ? " me" : "") + (p.connected ? "" : " off") + '"><span class="hl-pf0' + (!me && o.isHost ? " mn" : "") + '">' + face(MK_AV.ok(p.av) ? p.av : MK_AV.all[0]) + (own ? '<img class="hl-crown" src="' + A("crown") + '" alt="">' : "") + (me ? '<i class="hl-sw">' + I("swap") + "</i>" : o.isHost ? '<i class="hl-mn"><img src="' + A("minus") + '" alt=""></i>' : "") + '</span><b class="nm">' + esc(p.name) + '</b>' + (own || me || !p.connected ? '<span class="hl-tags">' + (own ? '<i class="tag host">房主</i>' : "") + (me ? '<i class="tag me">你</i>' : "") + (p.connected ? "" : '<i class="tag">離線</i>') + "</span>" : "") + (wish ? '<span class="wish-t">想玩' + wish + "</span>" : "") + "</" + (tap ? "button" : "div") + ">";
    });
    for (i = 0; i < bots; i++) h += '<div class="hl-bot"><span class="hl-pf0">' + face("bot-" + i) + '</span><b class="nm">電腦玩家</b></div>';
    for (i = n + bots; i < 8; i++) h += '<button class="hl-emp' + (i < all ? "" : " x") + '" data-a="hl.invite" aria-label="空位，複製邀請"><span class="hl-pf0">' + I("plus") + '</span><b class="nm">空位</b></button>';
    return h;
  }
  var CAT_ICONS = ["all", "sing", "listen", "draw", "talk", "solve", "quick", "board", "poker"]; // 分類圖示在 cats.webp 的順序（tools/shelf_icons.py 產生）；沒有圖示的新分類先用「全部」的元寶
  if (window.Image) new Image().src = A("cats"); // 先載好，手機打開遊戲櫃時圖示才不會慢一拍
  // 遊戲櫃：分類（可以看全部）＋兩個篩選。搜尋時直接找全部的遊戲，不受分類和篩選影響
  function shelf(S, o) {
    var q = st.q.trim().toLowerCase().replace(/\s+/g, ""), w = S.wishes || {}, n = S.players.length, nm = function (m) { return C.MODES[m].name.toLowerCase().replace(/\s+/g, ""); };
    var all = C.SHELVES.reduce(function (a, g) { return a.concat(g[2]); }, []);
    function fits(m) { return n >= C.MODES[m].min && n <= (C.MODES[m].max || 99); }
    function pass(l) { return l.filter(function (m) { return (!st.fit || fits(m)) && (!st.coop || C.MODES[m].coop); }); }
    var tabs = [["all", "全部", all]].concat(C.SHELVES), cur = tabs.filter(function (g) { return g[0] === o.cat; })[0] || tabs[0], list = q ? all.filter(function (m) { return nm(m).indexOf(q) >= 0; }) : pass(cur[2]);
    var h = sign("遊戲櫃", o.count + " 款") + '<div class="hl-panel hl-shelf"><div class="hl-in dk hl-q">' + I("search") + '<input id="gq" type="search" class="field" placeholder="搜尋遊戲" aria-label="搜尋遊戲" autocomplete="off" enterkeyhint="search"></div>';
    h += '<div class="hl-cats" role="group" aria-label="遊戲分類">' + tabs.map(function (g) {
      var on = !q && cur[0] === g[0], c = pass(g[2]).length;
      return '<button data-a="lobbyTab" data-v="' + g[0] + '" class="hl-btn tab g-' + g[0] + (on ? " on" : "") + (c ? "" : " no") + '" aria-pressed="' + on + '"><i style="--k:' + Math.max(0, CAT_ICONS.indexOf(g[0])) + '"></i><span>' + g[1] + "<small>" + c + "</small></span></button>"; }).join("") + "</div>";
    h += '<div class="hl-flt" role="group" aria-label="篩選">' + [["fit", "現在的人數能玩", n + " 人"], ["coop", "合作遊戲", ""]].map(function (f) {
      return '<button data-a="hl.flt" data-v="' + f[0] + '" class="' + (st[f[0]] ? "on" : "") + '" aria-pressed="' + st[f[0]] + '"><i>' + I("ok") + "</i>" + f[1] + (f[2] ? "<small>" + f[2] + "</small>" : "") + "</button>"; }).join("") + "</div>";
    h += '<p class="hl-hint"><span>' + (o.isHost ? "點一款遊戲就換成那一款。" : "點一款遊戲，房主會看到你想玩。") + "</span>" + dlLink() + "</p>"; // 在房間裡也能先把畫面存起來（首頁也有）
    h += '<div class="games" id="hlGames">' + (list.length ? list.map(function (m) {
      var who = S.players.filter(function (p) { return w[p.id] === m; }), on = m === o.shown;
      return '<button class="gcard g-' + C.MODES[m].group + (on ? " on" : "") + (w[S.me] === m ? " wished" : "") + (who.length ? " has-wish" : "") + '" data-a="pickGame" data-v="' + m + '">' + cover(m, true) + "<b>" + C.MODES[m].name + "</b><small>" + C.tags(m).map(function (x) { return x.replace(/^(?:🎤|🎵) /, ""); }).join("・") + "</small>" + (on ? '<i class="now-badge">現在</i>' : "") + (who.length ? '<i class="wish-badge">' + who.map(function (p) { return p.id === S.me ? "你" : esc(p.name); }).join("、") + "想玩</i>" : "") + "</button>";
    }).join("") : '<p class="hl-none">' + (q ? "沒有名稱包含「" + esc(st.q.trim()) + "」的遊戲。" : (cur[0] === "all" ? "" : "「" + cur[1] + "」裡") + "沒有" + (st.fit ? " " + n + " 個人能玩的" : "") + (st.coop ? "合作" : "") + "遊戲。") + "</p>") + "</div></div>";
    return h;
  }
  function playerMenu(S, o) {
    var p = S.players.filter(function (x) { return x.id === st.sheet.slice(2); })[0], w, k;
    if (!p) { st.sheet = ""; return ""; }
    k = (S.wishes || {})[p.id]; w = k && C.MODES[k] ? C.MODES[k].name : "";
    return wins('<section class="hl-dlg hl-small hl-menu" role="dialog" aria-modal="true" aria-label="' + esc(p.name) + '">' + ring(MK_AV.ok(p.av) ? p.av : MK_AV.all[0]) + "<h2>" + esc(p.name) + "</h2>" + (w ? '<p class="hl-bub">想玩「' + w + "」</p>" : "") + (o.isHost && w && k !== o.shown ? '<button class="hl-red" data-a="hl.wish" data-v="' + k + '">換成這款</button>' : "") + (o.isHost && MK_AV.up(p.av) ? '<button class="hl-btn" data-a="hl.avReset" data-id="' + p.id + '">照片換成內建頭像</button>' : "") + (o.isHost ? '<button class="hl-btn warn" data-a="kick" data-id="' + p.id + '">移除玩家</button>' : "") + '<button class="hl-btn" data-a="hl.close">取消</button></section>');
  }
  function room(o) {
    var S = o.S, M = C.MODES[S.mode], hasSet = o.isHost && o.set;
    var h = '<div class="hall hl-room t-' + st.tab + '">';
    h += '<div class="hl-top"><h1>' + logo() + '<span class="sr-only">娛樂聚寶盆</span></h1></div><button class="hl-rnd hl-volb" data-a="volToggle" aria-label="音量">' + I("vol") + '<span class="sr-only" data-vol-label>' + o.pct + "%</span></button>";
    h += '<div class="hl-lm hl-panel"><section class="hl-l"><div class="hl-codes"><div class="hl-code">房號 <b class="lobby-code">' + esc(S.code) + '</b></div><button class="hl-btn hl-inv" data-a="hl.invite">' + I("copy") + '複製邀請</button></div>';
    h += '<h2 class="hl-h">房裡的人 <span>' + S.players.length + " / 8</span></h2>" + '<div class="hl-slots">' + people(S, o) + "</div></section>";
    h += '<section class="hl-m"><h2 class="hl-h hl-only">現在要玩</h2><div class="now g-' + M.group + '">' + cover(o.shown) + '<div class="hl-nt"><small class="hl-k">現在要玩</small><div class="now-name' + (Array.from(M.name).length > 5 ? " long" : "") + '">' + esc(M.name) + '</div><div class="gtags">' + C.tags(S.mode).map(function (x) { return "<span>" + x + "</span>"; }).join("") + '</div><p class="gi-intro">' + esc(o.intro) + "</p></div></div>";
    if (o.sum || hasSet) h += '<div class="hl-opt"><p class="setting-sum">' + esc(o.sum || "") + "</p>" + (hasSet ? '<button class="hl-btn" data-a="hl.set">' + I("gear") + "遊戲設定</button>" : "") + "</div>";
    h += '<div class="hl-info">' + o.info + "</div>" + o.mic + '<button class="hl-link hl-only" data-a="rulesJump">' + I("book") + '<span>遊戲規則</span></button></section><div class="hl-leave">' + rpLink() + '<button class="hl-link" data-a="leave">' + I("door") + "<span>離開房間</span></button></div></div>";
    h += '<section class="hl-r">' + shelf(S, o) + "</section>";
    h += '<div class="hl-scrim hl-rs" data-a="hl.tab" data-v="room"></div><section class="hl-rules" id="rules">' + sign("規則") + '<div class="hl-panel rules-card g-' + M.group + '"><button class="hl-x hl-only" data-a="hl.tab" data-v="room" aria-label="關閉">' + I("x") + '</button><div class="hl-rb"><div class="hl-rh now">' + cover(o.shown) + '<div class="hl-nt"><small class="hl-k">遊戲規則</small><div class="now-t' + (Array.from(M.name).length > 5 ? " long" : "") + '">' + esc(M.name) + '</div><div class="gtags">' + (o.alt ? "<span>" + o.alt + "</span>" : "") + C.tags(S.mode).map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div></div></div>" + o.rules + "</div></div></section>";
    h += '<div class="hl-dock">' + (o.isHost ? '<button class="hl-red go" data-a="start"' + (o.start.off ? " disabled" : "") + ">" + esc(o.start.text) + "</button>" : '<div class="waiting">' + I("glass") + "等房主按開始</div>") + '<nav class="hl-nav" aria-label="房間頁面">' + [["room", "home", "房間"], ["shelf", "box", "遊戲櫃"], ["rules", "book", "規則"]].map(function (t) {
      return '<button class="hl-btn' + (st.tab === t[0] ? " on" : "") + '" data-a="hl.tab" data-v="' + t[0] + '" aria-current="' + (st.tab === t[0] ? "page" : "false") + '">' + I(t[1]) + "<span>" + t[2] + "</span></button>"; }).join("") + "</nav></div>";
    if (hasSet) h += dialog("hl-set" + (st.sheet === "set" ? "" : " shut"), esc(M.name) + "<small>遊戲設定</small>", layout(o.set), '<button class="hl-red" data-a="hl.close">完成</button>');
    if (st.sheet === "av") h += picker(S.players.filter(function (p) { return p.id === S.me; }).map(function (p) { return p.name; })[0], S);
    else if (st.sheet === "dl") h += dlDialog();
    else if (st.sheet.indexOf("p:") === 0) h += playerMenu(S, o);
    return h + volDialog(o.vol) + "</div>";
  }

  // ── 操作 ──
  function invite(S) {
    var u = location.origin + location.pathname + "?room=" + S.code, t = "來玩娛樂聚寶盆！房號 " + S.code + "\n" + u;
    function done() { C.toast("邀請已複製，貼給家人朋友就能加入"); }
    function old() {
      var e = document.createElement("textarea"), ok = false; e.value = t; e.style.cssText = "position:fixed;top:0;left:-999px"; document.body.appendChild(e); e.select();
      try { ok = document.execCommand("copy"); } catch (x) {}
      e.remove(); if (ok) done(); else C.toast("無法複製，請直接告訴大家房號 " + S.code);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, old); else old();
  }
  function click(a, v, id) {
    var S = C.S(), top = false, wasDel = st.del; st.del = false;
    if (a === "tab") { top = st.tab !== v; st.tab = v; }
    else if (a === "flt") { st[v] = !st[v]; C.render(); if (st[v] && document.querySelector(".hl-none")) { C.goCat("all"); C.render(); } var gl = document.getElementById("hlGames"); if (gl) gl.scrollTop = 0; return; } // 這一類沒有符合的，就直接看全部
    else if (a === "set") st.sheet = "set";
    else if (a === "close") { st.sheet = ""; st.sel = ""; }
    else if (a === "av") { st.sheet = "av"; st.sel = ""; st.avTab = "all"; }
    else if (a === "pl") st.sheet = "p:" + id;
    else if (a === "dl") st.sheet = "dl";
    else if (a === "dlGet") { var F = stash(); if (F) F.start(v === "all" ? dlCats().map(function (g) { return g[0]; }).filter(function (c) { var x = F.state(c).s; return x !== "ok" && x !== "run" && x !== "wait"; }) : [v]); }
    else if (a === "avTab") { st.avTab = v; C.render(); var g = document.getElementById("hlAvs"); if (g) g.scrollTop = 0; return; }
    else if (a === "avSel") st.sel = v;
    else if (a === "avUp") return MK_PHOTO.choose(function (x) { st.sel = x; st.sheet = "av"; click("avUse"); });
    else if (a === "avDel") {
      var gone = st.sel || (S ? MK_AV.of(S.me) : MK_AV.mine());
      if (!wasDel) st.del = true; else { MK_PHOTO.remove(gone); st.sel = ""; if (st.avTab !== "mine") st.avTab = "all"; C.toast("照片已刪除"); }
    }
    else if (a === "avReset") { st.sheet = ""; C.send({ t: "avReset", target: id }); }
    else if (a === "avRnd") {
      var used = S ? S.players.filter(function (p) { return p.id !== S.me; }).map(function (p) { return p.av; }) : [];
      if (st.avTab === "mine") st.avTab = "all";
      st.sel = MK_AV.free(used.concat(st.sel || MK_AV.mine()), st.avTab === "all" ? null : MK_AV.groups.filter(function (x) { return x[0] === st.avTab; })[0][2]); C.render();
      var e = document.querySelector('.hl-avs [data-v="' + st.sel + '"]'); if (e) e.scrollIntoView({ block: "nearest" }); return;
    }
    else if (a === "avUse") {
      var use = st.sel;
      if (use) {
        MK_AV.mine(use);
        if (S && MK_AV.up(use)) C.sendPic(use, MK_PHOTO.data(use)).then(function () { C.send({ t: "avatar", av: use }); }, function (e) { C.toast(/逾時/.test(e.message) ? "網路太慢，照片沒有傳成功，請再試一次" : e.message); }); // 先把照片傳到房間，再換頭像
        else if (S) C.send({ t: "avatar", av: use });
      }
      st.sheet = ""; st.sel = "";
    }
    else if (a === "wish") { st.sheet = ""; C.send({ t: "settings", mode: v }); }
    else if (a === "invite") return invite(S);
    else if (a === "noInvite") noInvite();
    C.render();
    if (a === "av") { var on = document.querySelector(".hl-avs .on"); if (on) on.scrollIntoView({ block: "center" }); }
    if (top) window.scrollTo(0, 0);
  }
  function noInvite() { st.invite = ""; try { if (/[?&]room=/.test(location.search)) history.replaceState(null, "", location.pathname); } catch (e) {} }
  var m = /[?&]room=(\d{6}|\d{4})(?:&|$)/.exec(location.search); if (m) st.invite = m[1];
  return {
    coverUrl: function (m) { return COVERS.indexOf(m) >= 0 ? "hall/covers/" + m + ".webp?v=@@HALL_V@@" : ""; }, // 開場面板上方的封面
    setup: function (c) { C = c; }, home: home, room: room, click: click, st: st, noInvite: noInvite,
    picked: function () { st.tab = "room"; window.scrollTo(0, 0); },
    close: function () { if (!st.sheet) return false; st.sheet = ""; st.sel = ""; return true; },
    search: function (q) { st.q = q; }, reset: function () { st.tab = "room"; st.sheet = ""; st.sel = ""; st.q = ""; var e = document.getElementById("gq"); if (e) e.value = ""; },
    locked: function () { return !!st.sheet; },
  };
})();
