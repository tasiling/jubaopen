// 霧港宅邸：遊戲畫面（黑銅電影風：深炭黑底、銅色細框、米色紙卡、裝飾藝術的扇形花飾）。主程式 app.js 透過 MK_VIEWS.mystery、MK_VIEWS.mytrade 呼叫
// 各自調查進行中是自己的整頁畫面（full）：電腦三欄（線索、筆記、地圖）同時看得到，手機用分頁，上方固定「現在要做什麼」、下方固定「提出指控」
// 樣式全部限制在 .myx 裡（mystery.css），插圖在 img/（tools/mystery_art.py 產生，檔名只用人物、房間、物件的代號，和答案無關）
// 規則、倒數、權限都以房主的遊戲引擎為準，這裡只顯示自己拿得到的資料、送出動作，不另外推測或補資料
// 筆記只存在自己的裝置（localStorage「mk_my_房號_案件」，教學看過的紀錄在「mk_my_tour」）；系統不會自動幫忙排除答案
(function () {
  var V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var tab = "clue", pick = "", sel = {}, ask = "", key = "", stage = "", notes = {}, noteKey = null, look = "";
  var picks = [], pay = {}, stepKey = "", bar = ""; // 交換線索：還沒送出的選擇。picks＝要問的對象或要拿出的線索；pay＝要付給每個人的線索
  var sheet = "", back = "", wipe = false, seen0 = null, fresh = [], lastSeq = -1, gid = "", loaded = ""; // sheet＝打開的浮層；wipe＝清除筆記要再按一次；seen0／fresh＝各自調查新取得的線索（記到筆記後就不再標「新」）
  function U() { return window.MK_UI; }
  function S() { return U().S(); }
  function esc(s) { return U().esc(s); }
  function btn(a, label, v, cls, dis) { return '<button class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }
  var TOPIC = {
    suspect: ["嫌疑人", '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4.4 3.6-6.5 7.5-6.5s6.7 2.1 7.5 6.5"/>'],
    object: ["物件", '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>'],
    scene: ["案發地點", '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'],
    motive: ["動機", '<path d="M12 4v16M7 20h10M4.5 8h15M6.8 8 4 14.5h5.6zM17.2 8 14.4 14.5H20z"/>'],
    testimony: ["證詞", '<path d="M4 5h16v11h-8.5L7 20v-4H4zM8 9h8M8 12.3h5"/>'],
    accomplice: ["共犯", '<circle cx="8.5" cy="8.5" r="3.5"/><circle cx="16.5" cy="9.5" r="2.8"/><path d="M2.5 20c.6-3.9 2.8-5.8 6-5.8s5.4 1.9 6 5.8M15.5 14.8c3.2-.3 5.4 1.4 6 4.7"/>'],
    whereabouts: ["行蹤", '<path d="M8 3.5c2 0 2.8 2 2.5 4.5S9.3 12 7.7 12 5 10.5 5 8s1-4.5 3-4.5zM5.8 14.5h3.7c0 2-.6 3-1.8 3s-1.9-1-1.9-3zM16 7.5c2 0 3 2 3 4.5s-1.1 4-2.7 4-2.5-1.5-2.8-4 .5-4.5 2.5-4.5zM14.5 18.5h3.7c0 1.5-.7 2.5-1.9 2.5s-1.8-1-1.8-2.5z"/>'],
  };
  function ic(t) { return '<svg class="my-ic" viewBox="0 0 24 24" aria-hidden="true">' + TOPIC[t][1] + "</svg>"; }
  // 地圖和人物檔案的小圖示（舊版畫面還在用）
  var GLYPH = {
    L: "M4 4h3.2v16H4zM9 4h3.2v16H9zM14 5.2l3-.8 4 15-3 .8z", H: "M12 2.5v4M5.5 10.5h13M5.5 10.5c0 3.4 3 5.5 6.5 5.5s6.5-2.1 6.5-5.5M5.5 10.5v-3M12 10.5v-4M18.5 10.5v-3M12 16v3.5",
    S: "M6 20.5h12M12 20.5V14M6.5 14h11L15 6.5H9zM12 3v3.5", G: "M7 15h10l-1.5 6h-7zM12 15V8.5M12 11c0-4-3.4-5.4-6.5-5C5.6 9.4 8.4 11.4 12 11zM12 8.5c0-3.2 3-5.2 6-4.8.2 3.200-2.500 5.400-6 4.800z",
    T1: "M12 3.500l2.600 5.500 6 .7-4.500 4.100 1.200 6L12 16.800l-5.300 3 1.200-6L3.400 9.700l6-.7z", T2: "M7 3v18M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M16.500 12V3c-2.200 1-3.200 4.600-3 9zM16.500 12v9",
    T3: "M3 6v13M3 15.500h18V19M21 15.500V13a3.500 3.500 0 0 0-3.500-3.500H10v6M6.500 13.200a1.900 1.900 0 1 0 0-3.800 1.900 1.900 0 0 0 0 3.800z", T4: "M4 8.500h16V19H4zM9 8.500v-3h6v3M8 8.500V19M16 8.500V19", T5: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M16 9h.01",
    A: "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 7.500v9M9 9.800h6M9 14.200h6", B: "M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z", C: "M5 20.500C6 13 10 7 19.500 4 19 12.500 15 17.200 7.500 17.200M5 20.500l6.500-8.500", D: "M7 4.500h10L21 9.500l-9 11-9-11zM3 9.500h18M9 9.500l3 11 3-11",
    P1: "M4 14c0-5 3.200-8 8-8s8 3 8 8M3 14h18v3.500H3zM12 9v2", P2: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6", P3: "M4 8h4l1.800-3h4.400L16 8h4v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z", P4: "M2.500 9.500L12 5l9.500 4.500L12 14zM6.500 11.800V16c2 2.200 9 2.200 11 0v-4.200M21.500 9.500v6",
  };
  function glyph(id) { return '<svg class="my-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (GLYPH[id] || "") + '"/></svg>'; }
  function by(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].n; return "?"; }
  function keep(s) { return esc(s).replace(/ /g, "&nbsp;"); } // 「展示物 A」不要拆成兩行
  // 四、五個字的名稱（船首甲板、燈塔看守人）只在中間斷行，不會斷成「船首甲／板」；搭配 CSS 的 word-break: keep-all
  var BRK = { "舊禮拜堂": 1 };
  function nb(t) { t = String(t || ""); var a = Array.from(t), k = BRK[t] || (a.length === 4 || a.length === 5 ? 2 : 0); return k ? esc(a.slice(0, k).join("")) + "<wbr>" + esc(a.slice(k).join("")) : esc(t); }
  function num(offer) { return Number(String(offer).replace(/\D/g, "")); }

  // ═════════ 新畫面的零件 ═════════
  // 插圖：檔名是人物、房間、物件的代號（和世界包一致），每個場景固定同一組，不會因為案件答案換圖
  function A(n) { return "mystery/img/" + n + ".webp?v=@@MYSTERY_V@@"; }
  // 打包時列出的圖（build.py 的 MK_ASSETS）；還沒有圖的就留空位，不放替代圖
  var HAVE = null;
  function have(n) {
    if (!HAVE) { var list = (window.MK_ASSETS || {}).mystery; if (!list) return true; HAVE = {}; list.forEach(function (u) { var m = /mystery\/img\/([^/?]+)\.webp/.exec(u); if (m) HAVE[m[1]] = 1; }); }
    return !!HAVE[n];
  }
  function img(n, cls) { return have(n) ? '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">' : '<span class="' + (cls || "") + ' noimg" aria-hidden="true"></span>'; }
  // 頭像、物件小圖：還沒有圖時放名字的第一個字，標記才看得出是誰
  function thumb(n, name, cls) { return have(n) ? img(n, cls) : '<span class="' + (cls || "") + ' noimg tx" aria-hidden="true">' + esc(String(name || "").charAt(0)) + "</span>"; }
  // 主視覺：這個場景全部嫌疑人的群像剪影，每個人同樣處理，和誰是兇手無關
  function cast(P) { return P.people.map(function (x) { return x.id; }); }
  function preload(P) { // 這個場景的圖一次全部先載好，出現時不會閃；只載得到列表裡有的
    if (loaded === P.theme) return; loaded = P.theme;
    var ids = cast(P);
    ["bg-" + P.theme].concat(ids.map(function (x) { return "who-" + x + "-s"; }), ids.map(function (x) { return "who-" + x; }), P.rooms.map(function (x) { return "room-" + x.id; }), P.weapons.map(function (x) { return "obj-" + x.id; })).forEach(function (n) { if (have(n)) new Image().src = A(n); });
  }
  var IC = {
    close: "M6 6l12 12M18 6L6 18", gear: "M10.1 5.0L10.4 2.4L13.6 2.4L13.9 5.0L15.6 5.6L17.6 4.1L19.9 6.4L18.4 8.4L19.0 10.1L21.6 10.4L21.6 13.6L19.0 13.9L18.4 15.6L19.9 17.6L17.6 19.9L15.6 18.4L13.9 19.0L13.6 21.6L10.4 21.6L10.1 19.0L8.4 18.4L6.4 19.9L4.1 17.6L5.6 15.6L5.0 13.9L2.4 13.6L2.4 10.4L5.0 10.1L5.6 8.4L4.1 6.4L6.4 4.1L8.4 5.6ZM12 8.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z",
    ok: "M4.5 12.5l5 5L19.5 7", to: "M4 12h15M13 6l6 6-6 6", lock: "M6.5 11h11v8.5h-11zM8.8 11V8a3.2 3.2 0 0 1 6.4 0v3", warn: "M12 4 21.5 20h-19zM12 10v4.5M12 17.2v.3",
  };
  function icon(n) { return '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  // 筆記的記號：✗ 排除、○ 確定、？ 考慮（用向量畫，任何字體都一樣清楚）
  var MARK = { q: '<svg class="mk q" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 9.2a3.5 3.5 0 1 1 5.1 3.1c-1.1.6-1.7 1.3-1.7 2.6v.6"/><circle cx="12" cy="18.6" r=".4"/></svg>', x: '<svg class="mk x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>', o: '<svg class="mk o" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.2"/></svg>' };
  // 裝飾藝術的扇形花飾（放在面板標題上方）
  var FAN = '<svg class="fan" viewBox="0 0 64 30" aria-hidden="true"><path d="M5 29a27 27 0 0 1 54 0M14 29a18 18 0 0 1 36 0M32 29 9.5 11.5M32 29 19.5 5M32 29V2.5M32 29 44.5 5M32 29 54.5 11.5M2 29h60"/></svg>';
  function title(t, cls, sub) { return '<h2 class="pt ' + (cls || "") + '">' + FAN + "<i></i><span>" + t + "</span><i></i>" + (sub ? "<small>" + sub + "</small>" : "") + "</h2>"; }
  function phone() { return !(innerWidth >= 1000 && innerHeight >= 560); } // 和 mystery.css 的 @media 一致
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 玩家頭像：這款還沒有玩家頭像的插圖，先留同樣大小的框，放名字的第一個字（不用其他遊戲的頭像，也不畫替代品）
  function face(id, nm) { var u = MK_AV.src(id); return u ? '<span class="mav" aria-hidden="true"><img src="' + u + '" alt="" draggable="false"></span>' : '<span class="mav" aria-hidden="true">' + esc(Array.from(String(nm || ply(id).name || "？"))[0]) + "</span>"; }
  function clock(end) { var s = Math.max(0, Math.ceil((end - U().now()) / 1000)); return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }
  setInterval(function () {
    if (!window.MK_UI) return;
    document.querySelectorAll(".myx [data-my-clock]").forEach(function (el) {
      var end = +el.getAttribute("data-my-clock"), t = clock(end); if (el.textContent !== t) el.textContent = t;
      el.parentNode.classList.toggle("low", end - U().now() <= 60000);
    });
  }, 400);

  // ── 筆記：空白 → ✗ → ○ → 空白 ──
  function load(P) {
    var k = "mk_my_" + S().code + "_" + P.caseId;
    if (k === noteKey) return;
    reading = ""; relatedKeys.clear(); noteKey = k; notes = {}; tab = "clue"; pick = ""; sel = {}; ask = ""; look = ""; picks = []; pay = {}; stepKey = ""; redo = false; freshNoted = ""; sheet = ""; wipe = false; seen0 = null; fresh = [];
    tour = (P.kind === "mytrade" ? P.inGame : P.mine) && P.step !== "over" && !seenTour(P.kind) ? 1 : 0;
    if (tour) reveal(P);
    try { notes = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) {}
  }
  function save() { try { localStorage.setItem(noteKey, JSON.stringify(notes)); } catch (e) {} }
  var MW = { "": "空白", x: "排除", o: "確定", q: "考慮" }, NEXT = { "": "x", x: "o", o: "q", q: "" }; // 點一下換下一個記號
  // 只用自己已看過的線索定位，不更改 notes，也不判斷證詞真假。
  var reading = "", relatedKeys = new Set(), jumpFrame = 0;
  function readingList(P) {
    var list = known(P);
    if (P.kind === "mytrade") list = list.slice().reverse();
    return list;
  }
  function locateKeys(P, c) {
    var keys = new Set(), subjects = c.subjects || [];
    function named(kind, x) { return subjects.indexOf(kind + ":" + x.id) !== -1; }
    function match(kind) { return function (x) { return named(kind, x); }; }
    var people = P.people.filter(match("person")), objects = P.weapons.filter(match("object")), rooms = P.rooms.filter(match("room"));
    function positions(prefix, rows) {
      (rows.length ? rows : P.people).forEach(function (p) {
        (rooms.length ? rooms : P.rooms).forEach(function (r) { keys.add(prefix + p.id + r.id); });
      });
    }
    if (c.topic === "accomplice" && P.helper) {
      (people.length ? people : helpers(P)).forEach(function (p) { keys.add("h:" + p.id); });
    } else if (c.topic === "scene" || (P.spare && !people.length && !objects.length && rooms.length && c.topic === "whereabouts")) {
      (rooms.length ? rooms : P.rooms).forEach(function (r) { keys.add((c.topic === "scene" ? "r:" : "e:") + r.id); });
    } else if (c.topic === "motive" || c.topic === "suspect") {
      var ms = P.motives.filter(function (m) { return c.text.indexOf(m.n) !== -1; });
      (people.length ? people : P.people).forEach(function (p) {
        p.m.forEach(function (id) { if (!ms.length || ms.some(function (m) { return m.id === id; })) keys.add("m:" + p.id + id); });
      });
    } else if (c.topic === "object" && (!P.placed || /本案使用的物件/.test(c.text) || (!rooms.length && !people.length && !/調查時點/.test(c.text)))) {
      (objects.length ? objects : P.weapons).forEach(function (w) { keys.add("w:" + w.id); });
    } else {
      if (objects.length && P.placed) positions("o:", objects);
      if (people.length || !keys.size) positions("p:", people);
    }
    return keys;
  }
  function syncReading(P) {
    var list = readingList(P), c = list.find(function (x) { return x.id === reading; });
    if (!c && list.length) {
      var ids = P.kind === "mytrade" ? P.fresh : fresh;
      c = list.find(function (x) { return (ids || []).indexOf(x.id) >= 0; }) || list[0];
    }
    reading = c ? c.id : "";
    relatedKeys = c ? locateKeys(P,c) : new Set();
  }
  function reader(P) {
    var list = readingList(P), i = list.findIndex(function (x) { return x.id === reading; });
    if (i < 0) return "";
    var c = list[i], dis = list.length < 2 ? " disabled" : "";
    return '<div class="my-reader" aria-label="我的線索"><button type="button" data-a="x.cycle" data-v="-1" aria-label="上一張線索"' + dis + '>‹</button>' +
      '<button type="button" data-a="x.locate" data-v="' + esc(c.id) + '" aria-live="polite"><small>' + TOPIC[c.topic][0] + " · " + (i+1) + " / " + list.length + (c.open ? " · 已公開" : c.held === false ? " · 已換出" : "") + '</small>' + esc(c.text) +
      '</button><button type="button" data-a="x.cycle" data-v="1" aria-label="下一張線索"' + dis + '>›</button></div>';
  }
  function jumpNote() {
    cancelAnimationFrame(jumpFrame);
    jumpFrame = requestAnimationFrame(function () {
      var bar = document.querySelector(".my-reader"), cell = document.querySelector(".my-linked");
      if (!bar || !cell) return;
      var panel = cell.closest("#my-main, #my-nt"), area = panel || window;
      var top = panel ? panel.getBoundingClientRect().top : bar.offsetHeight + 10;
      var height = panel ? panel.clientHeight : innerHeight - top - 100;
      var rect = cell.getBoundingClientRect(), title = cell.closest("table,.my-tbl,.my-objs,.my-pairs");
      var dy = rect.top - top - 54;
      if (title) {
        var row = cell.closest("tr"), section = title;
        while (row && row.previousElementSibling && !row.classList.contains("sh")) row = row.previousElementSibling;
        if (row && row.classList.contains("sh")) section = row;
        if (title.classList.contains("my-tbl") && cell.dataset.v.startsWith("o:")) section = title.querySelector(".obj") || title;
        dy = Math.max(section.getBoundingClientRect().top - top - 28, rect.bottom - top - height + 14);
      }
      area.scrollBy({top: dy, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    });
  }
  var swipeStart;
  document.addEventListener("touchstart", function (e) {
    swipeStart = e.touches.length === 1 && e.target.closest(".my-reader") ? e.touches[0] : null;
  }, {passive:true});
  document.addEventListener("touchend", function (e) {
    var start = swipeStart; swipeStart = null;
    if (!start || !e.target.closest(".my-reader")) return;
    var dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)*1.4) {
      if (e.cancelable) e.preventDefault();
      V.mystery.click("cycle", dx < 0 ? "1" : "-1");
    }
  }, {passive:false});
  function cell(k, label) {
    var m = notes[k] || "";
    return '<td><button class="nc' + (relatedKeys.has(k) ? " my-linked" : "") + (m ? " m-" + m : "") + '" data-a="x.note" data-v="' + esc(k) + '" aria-label="' + esc(label) + "，" + MW[m] + '">' + (MARK[m] || "") + "</button></td>";
  }
  function noteTables(P) {
    var R = P.rooms, n = R.length, h = '<table class="tb tb-r" style="--n:' + n + '"><caption>調查時點的位置</caption><thead><tr><th scope="col">人物</th>' + R.map(function (r) { return '<th scope="col">' + nb(r.n) + "</th>"; }).join("") + "</tr></thead><tbody>";
    P.people.forEach(function (p) { h += '<tr><th scope="row">' + nb(p.n) + "</th>" + R.map(function (r) { return cell("p:" + p.id + r.id, p.n + "在" + r.n); }).join("") + "</tr>"; });
    if (P.spare) h += '<tr class="emr"><th scope="row">空的<wbr>' + esc(P.place.n) + "</th>" + R.map(function (r) { return cell("e:" + r.id, r.n + "是空的"); }).join("") + "</tr>";
    h += '<tr class="hot"><th scope="row">案發<wbr>地點</th>' + R.map(function (r) { return cell("r:" + r.id, "案發地點是" + r.n); }).join("") + "</tr>";
    if (P.placed) h += '<tr class="sh"><th scope="col">物件</th>' + R.map(function (r) { return '<th scope="col">' + nb(r.n) + "</th>"; }).join("") + "</tr>" + P.weapons.map(function (w) { return '<tr><th scope="row">' + nb(w.n) + "</th>" + R.map(function (r) { return cell("o:" + w.id + r.id, w.n + "在" + r.n); }).join("") + "</tr>"; }).join("");
    h += "</tbody></table>";
    // 動機：每個人只有兩種可能（公開規則），其他格子是斜線，不能點
    h += '<table class="tb tb-m" style="--n:' + P.motives.length + '"><caption>動機與兇器</caption><thead><tr><th scope="col">人物</th>' + P.motives.map(function (m) { return '<th scope="col">' + nb(m.n) + "</th>"; }).join("") + "</tr></thead><tbody>";
    P.people.forEach(function (p) { h += '<tr><th scope="row">' + nb(p.n) + "</th>" + P.motives.map(function (m) { return p.m.indexOf(m.id) >= 0 ? cell("m:" + p.id + m.id, p.n + "因" + m.n) : '<td class="na"><span aria-label="' + esc(p.n) + "不可能因" + esc(m.n) + '"></span></td>'; }).join("") + "</tr>"; });
    h += '<tr class="sh"><th scope="col">兇器</th>' + P.weapons.map(function (w) { return '<th scope="col">' + nb(w.n) + "</th>"; }).join("") + "</tr><tr class=\"hot\"><th scope=\"row\">用來<wbr>犯案</th>" + P.weapons.map(function (w) { return cell("w:" + w.id, "兇器是" + w.n); }).join("") + "</tr></tbody></table>";
    if (P.helper) h += '<table class="tb tb-h' + (P.people.length > 4 ? " wide" : "") + '" style="--n:' + (P.people.length + 1) + '"><caption>共犯</caption><thead><tr><th scope="col">共犯</th>' + helpers(P).map(function (p) { return '<th scope="col">' + nb(p.n) + "</th>"; }).join("") + '</tr></thead><tbody><tr class="hot"><th scope="row">是誰</th>' + helpers(P).map(function (p) { return cell("h:" + p.id, p.id === NONE ? "沒有共犯" : "共犯是" + p.n); }).join("") + "</tr></tbody></table>";
    return h;
  }
  function legend() { return '<p class="lg"><span>' + MARK.x + "排除</span><span>" + MARK.o + "確定</span><span>" + MARK.q + "考慮</span><span>再點一下清除</span></p>"; }
  function notesBody(P) {
    return legend() + '<div class="tbs">' + noteTables(P) + "</div>" + '<p class="nb">相鄰的' + esc(P.place.n) + "：" + P.edges.map(function (e) { return esc(by(P.rooms, e[0])) + "—" + esc(by(P.rooms, e[1])); }).join("、") + "。系統不會自動排除，筆記只儲存在這台裝置。</p>" +
      '<p class="wp"><button type="button" class="ln' + (wipe ? " on" : "") + '" data-a="x.clear">' + (wipe ? "再按一次以清除全部筆記" : "清除全部筆記") + "</button></p>";
  }

  // ── 線索：已取得的線索卡，加上還沒取得的（只看得到種類和花費）──
  function clueCard(P, c) {
    var nw = fresh.indexOf(c.offerId) >= 0;
    return '<li><button type="button" data-a="x.locate" data-v="' + esc(c.offerId) + '" class="cc' + (nw ? " fr" : "") + '" id="myc-' + esc(c.offerId) + '"><span class="ci">' + ic(c.topic) + "</span><div><small>線索 " + num(c.offerId) + "・" + TOPIC[c.topic][0] + "・" + c.cost + " 點" + (nw ? '<b class="nwt">新・記到筆記</b>' : "") + "</small><p>" + esc(c.text) + "</p></div></button></li>";
  }
  function spentOf(P) { return P.budget - P.mine.left; }
  function leftOf(P) { return Math.max(0, (P.chances || 3) - P.mine.wrong); } // 還有幾次指控機會（依難度：簡單 3、普通 2、困難 1）
  function offerGrid(P) {
    var m = P.mine, left = P.offers.filter(function (o) { return m.got.indexOf(o.offerId) < 0; }), poor = left.some(function (o) { return o.cost > m.left; }), o = left.filter(function (x) { return x.offerId === pick; })[0];
    if (!left.length) return '<div class="ofs"><h3 class="st">取得線索</h3><p class="em">已取得全部線索。綜合所有線索，必定能推理出答案。</p></div>';
    var h = '<div class="ofs"><h3 class="st">取得線索<small>預算剩餘 <b>' + m.left + "</b> 點</small></h3>", g = '<div class="of-g">' + left.map(function (x) {
      var on = pick === x.offerId, no = x.cost > m.left;
      return '<button class="of' + (on ? " on" : "") + '" data-a="x.offer" data-v="' + x.offerId + '" aria-pressed="' + on + '"' + (no ? ' disabled aria-label="線索 ' + num(x.offerId) + "，" + TOPIC[x.topic][0] + "，需要 " + x.cost + " 點，預算只剩 " + m.left + ' 點，無法取得"' : "") + ">" + ic(x.topic) + "<b>" + TOPIC[x.topic][0] + "</b><em>" + x.cost + "<small> 點</small>" + (no ? '<small class="why">・預算不足</small>' : on ? '<small class="why">・再點一次</small>' : "") + "</em></button>";
    }).join("") + "</div>";
    if (o) { // 選了一張：先寫清楚種類、花費和評級的影響，再點一次才取得
      var after = spentOf(P) + o.cost, over = after > P.target;
      h += '<div class="cf' + (over ? " ov" : "") + '" role="status"><p><b>線索 ' + num(o.offerId) + "・" + TOPIC[o.topic][0] + "</b>，花費 " + o.cost + " 點。取得後已花費 " + after + "，目標 " + P.target + " 以內。</p>" + (over ? '<p class="wn">' + icon("warn") + "超過目標花費，評級會降低，但仍可繼續調查。</p>" : "") + "<p>再點選一次即可取得；若不需要，請點選其他線索。</p></div>";
    } else if (poor) h += '<p class="nb">灰色線索所需點數超過剩餘預算，無法取得。</p>';
    return h + g + "</div>";
  }
  function clueList(P, ph) {
    var m = P.mine, list = m.clues.slice().reverse(), lk = look && !ph;
    list.sort(function (a, b) { return (fresh.indexOf(b.offerId) >= 0) - (fresh.indexOf(a.offerId) >= 0); });
    if (lk) list = list.filter(function (c) { return c.subjects.indexOf(look) >= 0; });
    var h = lk ? lookHead(P) : '<h3 class="st">已取得<small>' + m.clues.length + " 張</small></h3>";
    if (!list.length) return h + '<p class="em">' + (lk ? "你手上尚無提到它的線索。" : "尚無線索。請先從下方選擇 1 張，取得前只看得到種類和花費。") + "</p>";
    return h + '<ul class="cg">' + list.map(function (c) { return clueCard(P, c); }).join("") + "</ul>";
  }

  // ── 地圖：房間、人物、物件；點一下列出手上提到它的線索。圖上只有自己在筆記裡標 ○ 的內容 ──
  var NONE = "none", ANY = "accomplice:any";
  function helpers(P) { return [{ id: NONE, n: "沒有" }].concat(P.people); }
  function known(P) { return P.kind === "mytrade" ? P.ex.clues : P.mine ? P.mine.clues.map(function (c) { return { id: c.offerId, topic: c.topic, text: c.text, cost: c.cost, subjects: c.subjects, held: true }; }) : []; }
  function hits(P, k) { return known(P).filter(function (c) { return c.subjects.indexOf(k) >= 0; }).length; }
  function sure(k) { return notes[k] === "o"; }
  function lookInfo(P) { // 選到的對象的公開資料
    var i = look.split(":");
    if (i[0] === "room") return "隔壁是" + P.edges.filter(function (e) { return e.indexOf(i[1]) >= 0; }).map(function (e) { return esc(by(P.rooms, e[0] === i[1] ? e[1] : e[0])); }).join("、") + "。";
    if (i[0] === "person") {
      var me = P.people.filter(function (p) { return p.id === i[1]; })[0], same = P.helper ? me.m.map(function (m) { return P.people.filter(function (p) { return p !== me && p.m.indexOf(m) >= 0; }).map(function (p) { return esc(p.n) + "（" + esc(by(P.motives, m)) + "）"; }).join("、"); }).filter(Boolean).join("、") : "";
      return "如果是兇手，動機只可能是" + me.m.map(function (m) { return esc(by(P.motives, m)); }).join("或") + "。" + (same ? "有相同動機的人：" + same + "。" : "");
    }
    if (i[0] === "accomplice") return "可能有一名，也可能沒有。若有，他與兇手動機相同，而且位於案發地點隔壁的" + esc(P.place.n) + "。";
    return "";
  }
  function lookHead(P) { return '<div class="lh"><h3 class="st">提到「' + esc(subj(P, look)) + '」的線索</h3><p>' + lookInfo(P) + '</p><button type="button" class="ln" data-a="x.look" data-v="' + esc(look) + '">顯示全部線索</button></div>'; }
  function pickBtn(P, k, inner, cls) { var on = look === k; return '<button type="button" class="' + cls + (on ? " on" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + on + '">' + inner + "</button>"; }
  // 房間的排法：一列（宅邸、列車），圍成一圈（郵輪：上排三處、下排兩處接成環），山莊在中間（孤島：其他四處從左上角順時針排，和交換線索的地圖同一個順序）
  function mapRms(P, tile) {
    var R = P.rooms, sh = shapeOf(P), at = function (r, c, cls) { return '<div class="' + (cls || "rmc") + '" style="grid-row:' + r + ";grid-column:" + c + '">'; };
    var ring = sh.k === "ring" && R.length === 5, hub = sh.k === "hub";
    if (ring) {
      var dr = function (r, c, k) { return at(r, c, k) + "</div>"; };
      return '<div class="rms ring" role="group" aria-label="' + esc(R.map(function (r) { return r.n; }).join("、") + "依序相連，" + R[4].n + "和" + R[0].n + "也相連，五處圍成一圈") + '">' +
        at(1, 1) + tile(R[0]) + "</div>" + dr(1, 2, "dr") + at(1, 3) + tile(R[1]) + "</div>" + dr(1, 4, "dr") + at(1, 5) + tile(R[2]) + "</div>" +
        dr(2, 1, "vd") + dr(2, 5, "vd") + at(3, 5) + tile(R[3]) + "</div>" + dr(3, "2/5", "dr dl") + at(3, 1) + tile(R[4]) + "</div></div>";
    }
    if (hub) {
      var c = R.filter(function (r) { return r.id === sh.c; })[0], o = R.filter(function (r) { return r.id !== sh.c; });
      return '<div class="rms hub" role="group" aria-label="' + esc(c.n + "在中間，" + o.map(function (r) { return r.n; }).join("、") + "各自只和" + c.n + "相連") + '">' +
        at(1, 1) + tile(o[0]) + "</div>" + at(1, 5) + tile(o[1]) + "</div>" + at("1/3", 3, "rmc rmh") + tile(c) + "</div>" + at(2, 5) + tile(o[2]) + "</div>" + at(2, 1) + tile(o[3]) + "</div>" +
        at("1/3", 2, "hd2") + "</div>" + at("1/3", 4, "hd2") + "</div></div>";
    }
    return '<div class="rms">' + R.map(function (r, i) {
      var link = i && P.edges.some(function (e) { return e.indexOf(r.id) >= 0 && e.indexOf(R[i - 1].id) >= 0; });
      return (i ? '<i class="' + (link ? "dr" : "wl") + '" aria-hidden="true"></i>' : "") + tile(r);
    }).join("") + "</div>";
  }
  function mapBody(P) {
    var R = P.rooms, h = '<div class="mp" style="--n:' + R.length + '">' + mapRms(P, function (r) {
      var k = "room:" + r.id, who = P.people.filter(function (p) { return sure("p:" + p.id + r.id); }), what = P.weapons.filter(function (w) { return sure("o:" + w.id + r.id); }), hot = sure("r:" + r.id), em = P.spare && sure("e:" + r.id), n = hits(P, k);
      var tag = who.map(function (p) { return p.n; }).concat(what.map(function (w) { return w.n; })), lab = r.n + (hot ? "，你標記為案發地點" : "") + (tag.length ? "，你標記為" + tag.join("、") : "") + (em ? "，你標記為空的" : "") + "，手上有 " + n + " 張線索提到它";
      return '<button type="button" class="rmt' + (look === k ? " on" : "") + (hot ? " hot" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '" aria-label="' + esc(lab) + '"><span class="ri">' + img("room-" + r.id) + (hot ? "<em>案發</em>" : "") + '<span class="mks">' + who.map(function (p) { return thumb("who-" + p.id + "-s", p.n, "mw"); }).join("") + what.map(function (w) { return thumb("obj-" + w.id, w.n, "mo"); }).join("") + (em ? '<span class="ep">空</span>' : "") + "</span></span><b>" + esc(r.n) + "</b><small>" + n + "</small></button>";
    });
    h += '<div class="pps" style="--n:' + P.people.length + '">' + P.people.map(function (p) { return pickBtn(P, "person:" + p.id, '<span class="pi">' + thumb("who-" + p.id + "-s", p.n) + "</span><b>" + nb(p.n) + "</b>", "pp"); }).join("") + "</div>";
    h += '<div class="pps ob" style="--n:' + (P.weapons.length + (P.helper ? 1 : 0)) + '">' + P.weapons.map(function (w) { return pickBtn(P, "object:" + w.id, '<span class="pi">' + thumb("obj-" + w.id, w.n) + "</span><b>" + nb(w.n) + "</b>", "pp"); }).join("") + (P.helper ? pickBtn(P, ANY, '<span class="pi tx">' + ic("accomplice") + "</span><b>共犯</b>", "pp") : "") + "</div>";
    return h + "</div>";
  }

  // ── 其他玩家的進度 ──
  function progress(P) {
    var me = S().me, ids = [me].filter(function (id) { return P.order.indexOf(id) >= 0; }).concat(P.order.filter(function (id) { return id !== me; }));
    return '<table class="pg"><thead><tr><th scope="col">玩家</th><th scope="col">線索</th><th scope="col">失敗</th><th scope="col">狀態</th></tr></thead><tbody>' + ids.map(function (id) {
      var x = P.prog[id], p = ply(id), st = x.out ? ["機會用完", "dn"] : x.done === "-" ? ["已看解答", "dn"] : x.done ? ["已破案・" + x.done, "ok"] : p.left ? ["已離開", "dn"] : p.connected === false ? ["離線", "dn"] : ["調查中", ""];
      return '<tr class="' + (id === me ? "me" : "") + '"><th scope="row"><span class="pnm">' + face(id) + "<b>" + (id === me ? "我" : U().N(id)) + "</b></span></th><td>" + x.n + " 張</td><td>" + x.wrong + ' 次</td><td><span class="sg ' + st[1] + '">' + st[0] + "</span></td></tr>";
    }).join("") + "</tbody></table>";
  }

  // ── 上方：標題列、現在要做什麼 ──
  function sceneName(P) { return String(P.scene || "").split("・")[0]; }
  function mapName(P) { return { train: "車廂圖", manor: "宅邸地圖", cruise: "郵輪平面圖", island: "島上地圖" }[P.theme] || "地圖"; }
  function head(P, mode) {
    var s = S(), m = P.mine, ph = phone(), lim = P.limit && s.timerEndsAt, sp = spentOf(P), over = sp > P.target;
    var stats = ph ? '<span class="sv' + (over ? " ov" : "") + '"><small>花費</small><b>' + sp + "／" + P.target + '</b></span><span class="sv' + (leftOf(P) === 1 ? " ov" : "") + '"><small>機會</small><b>' + leftOf(P) + "</b></span>" + (lim ? '<span class="sv tm"><b data-my-clock="' + s.timerEndsAt + '">' + clock(s.timerEndsAt) + "</b></span>" : "")
      : '<span class="sv' + (over ? " ov" : "") + '"><small>已花費</small><b>' + sp + '</b></span><span class="sv"><small>目標花費</small><b>' + P.target + '</b></span><span class="sv"><small>指控失敗</small><b>' + m.wrong + ' 次</b></span><span class="sv' + (leftOf(P) === 1 ? " ov" : "") + '"><small>剩餘機會</small><b>' + leftOf(P) + "／" + (P.chances || 3) + "</b></span>" + (lim ? '<span class="sv tm"><small>倒數</small><b data-my-clock="' + s.timerEndsAt + '">' + clock(s.timerEndsAt) + "</b></span>" : "");
    var tags = ph ? "" : (P.rules.join("").indexOf("兇手說的一定是假話") >= 0 ? '<span class="tg">證詞</span>' : "") + (P.helper ? '<span class="tg">共犯</span>' : "");
    return '<header class="hd"><h1><span>' + sceneName(P) + "</span>" + (ph ? "" : '<i aria-hidden="true"></i><span class="md">' + mode + "</span>" + tags) + '</h1><span class="hl" aria-hidden="true"></span><div class="sts">' + stats + '</div><button type="button" class="gr" id="myb-menu" data-a="x.sheet" data-v="menu" aria-label="選單：規則、音量、房號、對局紀錄、離開">' + icon("gear") + "</button></header>";
  }
  function nowBar(g) { // g：st 狀態、tag、title、sub、i 第幾步、go 捷徑按鈕（手機才有）
    var ph = phone();
    return '<section class="nw st-' + g.st + '" role="status" aria-live="polite">' + (ph ? "" : '<ol class="rl">' + g.rail.map(function (r, i) { return '<li class="' + (i === g.i ? "on" : i < g.i ? "ok" : "") + '">' + r + "</li>"; }).join("") + "</ol>") +
      '<div class="sy">' + (ph && g.go ? '<button type="button" class="jp" data-a="x.' + g.go[0] + '" data-v="' + g.go[2] + '">' + g.go[1] + "</button>" : "") + '<b class="tg">' + g.tag + "</b><h2>" + g.title + "</h2>" + (g.sub ? "<p>" + g.sub + "</p>" : "") + "</div></section>";
  }
  function tourBox(P) {
    var all = tourSteps(P), t = all[tour - 1], last = tour === all.length;
    return '<section class="tr" aria-label="操作教學"><div class="sy"><b class="tg">教學 ' + tour + "／" + all.length + "</b><h2>" + t[0] + "</h2><p>" + t[1] + '</p></div><div class="bs">' + (last ? "" : '<button type="button" class="b2" data-a="x.tour" data-v="end">跳過教學</button>') + '<button type="button" class="b1" data-a="x.tour" data-v="' + (last ? "end" : tour + 1) + '">' + (last ? "開始遊戲" : "下一步") + "</button></div></section>";
  }

  // ── 提出指控：一個視窗裡選完，送出前寫出完整的一句話 ──
  function claim(P, who, why, where, what, helper) { return esc(by(P.people, who)) + "因" + esc(by(P.motives, why)) + "，在" + esc(by(P.rooms, where)) + "用" + keep(by(P.weapons, what)) + "犯案" + (P.helper ? (helper === NONE ? "，沒有共犯" : "，共犯是" + esc(by(P.people, helper))) : "") + "。"; }
  function partners(P) { return [{ id: NONE, n: "沒有共犯" }].concat(P.people.filter(function (p) { return p.id !== sel.who && p.m.indexOf(sel.why) >= 0; })); } // 公開規則：共犯和兇手有同一個動機
  var NEED = [["who", "兇手"], ["why", "動機"], ["what", "物件"], ["where", "案發地點"], ["helper", "共犯"]];
  function need(P) { return NEED.filter(function (x) { return x[0] !== "helper" || P.helper; }); }
  function chip(k, id, inner, cls) { var on = sel[k] === id; return '<button type="button" class="ch ' + (cls || "") + (on ? " on" : "") + '" data-a="x.sel" data-v="' + k + ":" + esc(id) + '" aria-pressed="' + on + '">' + inner + (on ? '<i class="ck">' + icon("ok") + "</i>" : "") + "</button>"; }
  function accuseHtml(P) {
    if (ask !== "accuse") return "";
    var p = P.people.filter(function (x) { return x.id === sel.who; })[0], nd = need(P), next = nd.filter(function (x) { return !sel[x[0]]; }), full = !next.length;
    var sec = function (k, t, body) { var nx = next.length && next[0][0] === k; return '<section class="ag' + (nx ? " nx" : "") + '"><h4>' + t + (nx ? "<small>請選擇</small>" : sel[k] ? '<small class="ok">' + icon("ok") + "已選</small>" : "") + "</h4>" + body + "</section>"; };
    var who = sec("who", "兇手", '<div class="cs cwho" style="--n:' + P.people.length + '">' + P.people.map(function (x) { return chip("who", x.id, '<span class="pi">' + thumb("who-" + x.id + "-s", x.n) + "</span><b>" + nb(x.n) + "</b>", "chp"); }).join("") + "</div>");
    var why = sec("why", "動機", p ? '<div class="cs tx">' + p.m.map(function (m) { return chip("why", m, "<b>" + esc(by(P.motives, m)) + "</b>"); }).join("") + "</div>" : '<p class="nb">請先選擇兇手，此處會列出他可能的兩種動機。</p>');
    var what = sec("what", "物件", '<div class="cs ob" style="--n:' + P.weapons.length + '">' + P.weapons.map(function (w) { return chip("what", w.id, '<span class="pi">' + thumb("obj-" + w.id, w.n) + "</span><b>" + nb(w.n) + "</b>", "chp"); }).join("") + "</div>");
    var where = sec("where", "案發地點", '<div class="cs crs" style="--n:' + P.rooms.length + '">' + P.rooms.map(function (r) { return chip("where", r.id, '<span class="pi">' + img("room-" + r.id) + "</span><b>" + nb(r.n) + "</b>", "chp"); }).join("") + "</div>");
    var hlp = P.helper ? sec("helper", "共犯", sel.who && sel.why ? '<div class="cs tx">' + partners(P).map(function (x) { return chip("helper", x.id, "<b>" + esc(x.n) + "</b>"); }).join("") + "</div>" : '<p class="nb">請先選擇兇手和動機。共犯與兇手的動機相同。</p>') : "";
    var say = full ? '<p class="sy" aria-live="polite">' + claim(P, sel.who, sel.why, sel.where, sel.what, sel.helper) + "</p>" : '<p class="sy pd" aria-live="polite">尚需選擇：' + next.map(function (x) { return x[1]; }).join("、") + "</p>";
    return '<div class="myx my-ly"><button type="button" class="ve" tabindex="-1" data-a="x.ask" data-v="" aria-label="關閉"></button><div class="dg acd" role="dialog" aria-modal="true" aria-labelledby="myat"><div class="dh"><h3 id="myat" tabindex="-1">提出指控</h3><button type="button" class="x" data-a="x.ask" data-v="" aria-label="關閉">' + icon("close") + "</button></div>" +
      '<p class="dn' + (leftOf(P) === 1 ? " last" : "") + '">' + items(P) + "項全部正確才算破案，錯誤時不會告知是哪一項。" + (leftOf(P) === 1 ? "這是最後一次機會，指控錯誤即未能破案。" : "剩餘 " + leftOf(P) + " 次機會，每次指控錯誤降一級評級，用完即未能破案。") + "</p>" + '<div class="db"><div class="c1">' + who + why + hlp + '</div><div class="c2">' + what + where + "</div></div>" +
      '<div class="df">' + say + '<div class="bs"><button type="button" class="b2" data-a="x.ask" data-v="">取消</button><button type="button" class="b1" data-a="x.accuse"' + (full ? "" : " disabled") + ">確認指控</button></div></div></div></div>";
  }

  // ── 浮層：選單、規則、音量、對局紀錄、看解答、結束、離開 ──
  function rulesBody(P) {
    var R = (window.MK_RULES || {})[P.kind] || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return '<div class="ru"><h4>本案規則</h4><ol>' + P.rules.map(li).join("") + "</ol><h4>遊戲流程</h4><ol>" + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + '</ul><p><button type="button" class="b2" data-a="x.tour" data-v="1">重新查看操作教學</button></p></div>';
  }
  function sheetHtml(P) {
    if (!sheet) return "";
    var s = S(), host = s.hostId === s.me, b = "", t = { menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", giveup: "直接查看解答？", abort: "結束本局？", leave: "離開房間？" }[sheet];
    var go = function (v, x) { return '<button type="button" class="b2" data-a="x.sheet" data-v="' + v + '">' + x + "</button>"; };
    if (sheet === "menu") b = '<p class="rno">房號 <b>' + esc(s.code) + '</b></p><div class="mu">' + go("rules", "遊戲規則") + go("vol", "音量 " + U().volPct() + "%") + go("log", "對局紀錄") + (P.mine && !P.mine.done ? go("giveup", "放棄並查看解答") : "") + (host && s.status === "playing" ? go("abort", "結束本局") : "") + go("leave", "離開房間") + "</div>";
    else if (sheet === "rules") b = rulesBody(P);
    else if (sheet === "vol") b = '<div class="vl">' + U().vol() + "</div>";
    else if (sheet === "log") b = '<ol class="lo">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>";
    else if (sheet === "giveup") b = '<p>查看解答後，本案即視為未破案。其他玩家仍在調查時，請勿透露答案。</p><div class="mu">' + go("", "繼續調查") + '<button type="button" class="b1" data-a="x.giveup">查看解答</button></div>';
    else if (sheet === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="mu">' + go("", "取消") + '<button type="button" class="b1" data-a="abortYes">結束</button></div>';
    else if (sheet === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="mu">' + go("", "取消") + '<button type="button" class="b1" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '">離開房間</button></div>';
    return '<div class="myx my-ly"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="dg" role="dialog" aria-modal="true" aria-labelledby="mydt"><div class="dh"><h3 id="mydt" tabindex="-1">' + t + '</h3><button type="button" class="x" id="mydx" data-a="x.sheet" data-v="" aria-label="關閉">' + icon("close") + '</button></div><div class="db">' + b + "</div></div></div>";
  }

  // ── 各自調查：整頁 ──
  function heroArt(P) { return '<span class="hr" aria-hidden="true">' + img("bg-" + P.theme, "hb") + '<span class="grp n' + cast(P).length + '">' + cast(P).map(function (x, i) { return img("who-" + x, "sil s" + i); }).join("") + "</span></span>"; }
  function soloPage(P) {
    syncReading(P);
    var ph = phone(), m = P.mine, top = tour ? tourBox(P) : soloGuide(P), cls = "myx my-app sc-" + P.theme + (ph ? " ph" : " dk") + (tour ? " tour-s" + tour : "") + (P.rooms.length > 4 ? " five" : "");
    var ch = leftOf(P), acc = '<button type="button" class="ac-go' + (ch === 1 ? " last" : "") + '" id="myb-acc" data-a="x.ask" data-v="accuse"><span>提出指控</span><small>' + (ch === 1 ? "最後一次機會" : "剩餘 " + ch + " 次機會") + "</small></button>";
    if (ph) {
      var tabs = '<div class="tbr" role="tablist">' + [["clue", "線索"], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]].map(function (t) { return '<button type="button" role="tab" id="myt-' + t[0] + '" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? "on" : "") + '" data-a="x.tab" data-v="' + t[0] + '">' + t[1] + (t[0] === "clue" && fresh.length ? '<i class="dt" aria-label="有新線索"></i>' : "") + "</button>"; }).join("") + "</div>";
      var body = tab === "note" ? '<section class="pn nt">' + notesBody(P) + "</section>" : tab === "file" ? '<section class="pn fl"><h3 class="st">玩家進度</h3>' + progress(P) + '<h3 class="st">' + mapName(P) + "</h3>" + mapBody(P) + (look ? lookHead(P) + fileList(P) : '<p class="nb">點選房間、人物或物件，即可列出手上提到它的線索。在筆記標記 ○ 的人物和物件會顯示在圖上。</p>') + "</section>" : tab === "rule" ? '<section class="pn rl2">' + rulesBody(P) + "</section>" : '<section class="pn cl">' + clueList(P, true) + offerGrid(P) + "</section>";
      return '<div class="' + cls + '">' + head(P, "各自調查") + '<div class="tp' + (tour ? " t" : "") + '">' + (tour ? "" : heroArt(P)) + '<div class="tw">' + top + tabs + '</div></div>' + (tab === "note" ? reader(P) : "") + '<main class="mn" id="my-main" data-tab="' + tab + '">' + body + '</main><footer class="ft">' + acc + "</footer></div>";
    }
    return '<div class="' + cls + '">' + head(P, "各自調查") + top + '<div class="bd">' + heroArt(P) +
      '<section class="pn cl">' + title("線索") + '<div class="sc" id="my-cl">' + clueList(P, false) + "</div>" + offerGrid(P) + "</section>" +
      '<section class="pn nt">' + title("推理筆記") + reader(P) + '<div class="sc" id="my-nt">' + notesBody(P) + "</div></section>" +
      '<div class="rc"><section class="pn mpn"><span class="bn" aria-hidden="true">' + img("bg-" + P.theme) + "</span>" + title(mapName(P)) + mapBody(P) + '</section><section class="pn pgn">' + title(P.order.length > 1 ? "玩家進度" : "調查進度") + '<div class="sc">' + progress(P) + "</div></section>" + acc + "</div></div></div>";
  }
  function fileList(P) { var l = known(P).filter(function (c) { return c.subjects.indexOf(look) >= 0; }); return l.length ? '<ul class="cg">' + l.map(function (c) { return clueCard(P, { offerId: c.id, topic: c.topic, cost: c.cost, text: c.text }); }).join("") + "</ul>" : '<p class="em">你手上尚無提到它的線索。</p>'; }
  // 各自調查哪些狀態用新的整頁畫面（其他狀態暫時沿用舊畫面，下一階段再換）
  // 有黑銅電影風美術的場景；郵輪謎案、靜僻孤島先用原本的紫色畫面，主題介面之後再做
  var NEW_LOOK = { manor: 1, train: 1, five: 1, cruise: 1, island: 1 };
  function playing(P) { var s = S(); return !!(P && P.kind === "mystery" && s.status === "playing" && P.step === "play" && P.mine && !P.mine.done); }
  function soloFull(P) { return playing(P) && !!NEW_LOOK[P.theme]; }
  // 新取得的線索：記到筆記之前一直標「新」
  function watchSolo(P) {
    var s = S(), got = P.mine ? P.mine.got : [];
    if (gid !== (s.gid || "") + P.caseId) { gid = (s.gid || "") + P.caseId; seen0 = null; fresh = []; lastSeq = P.last ? P.last.seq : 0; }
    if (!seen0) seen0 = got.slice();
    got.forEach(function (id) { if (seen0.indexOf(id) < 0) { seen0.push(id); fresh.push(id); } });
    if (P.last && P.last.seq !== lastSeq) { // 別人破案、看了解答、指控錯誤：跳一個提示
      var me = U().N(s.me); lastSeq = P.last.seq; if (P.last.text.indexOf(me + " ") !== 0) U().toast(P.last.text);
    }
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function toMain() { setTimeout(function () { var m = document.getElementById("my-main"); if (m) m.scrollTop = 0; }, 0); }

  // ═════════ 現在要做什麼 ＋ 第一次玩的操作教學 ═════════
  // 只教操作；進度只看「拿了幾張、自己有沒有記筆記」，不會透露該懷疑誰
  var tour = 0, redo = false, freshNoted = "";
  var LABEL = { go: "輪到你", may: "可以回應", wait: "請稍候" };
  function noted() { for (var k in notes) return true; return false; }
  // 自己的筆記裡，每一項都標了 ○
  function settled(P) { var has = function (c) { return Object.keys(notes).some(function (k) { return k.charAt(0) === c && k.charAt(1) === ":" && notes[k] === "o"; }); }; return has("r") && has("w") && has("m") && (!P.helper || has("h")); }
  function items(P) { return P.helper ? "五" : "四"; }
  function accuseGuide(P) {
    var nd = [["who", "選擇兇手"], ["why", "選擇動機"], ["what", "選擇使用的物件"], ["where", "選擇案發地點"]].concat(P.helper ? [["helper", "選擇共犯，或選擇沒有共犯"]] : []), next = nd.filter(function (x) { return !sel[x[0]]; });
    return { st: "go", tag: "提出指控", title: next.length ? next[0][1] : "確認下方的內容無誤後送出", sub: next.length ? "已選 " + (nd.length - next.length) + " 項，共 " + nd.length + " 項" : "若要繼續調查，請點選「取消」。" };
  }
  function soloGuide(P) {
    var m = P.mine, spent = P.budget - m.left, o = P.offers.filter(function (x) { return x.offerId === pick; })[0], left = P.offers.length - m.got.length, g, ph = phone(), ch = leftOf(P);
    var money = spent > P.target ? "已超過目標花費，評級會降低，但仍可繼續調查。" : "已花費 " + spent + "，目標為 " + P.target + " 以內。";
    if (ask === "accuse") g = accuseGuide(P), g.i = 3;
    else if (redo) g = { st: "may", tag: "指控不正確", title: "請重新檢查線索和筆記", sub: "系統不會告知錯誤的項目。" + (ch === 1 ? "只剩最後一次機會，" : "剩餘 " + ch + " 次機會，") + "確認問題後再提出指控。", i: 1, go: tab === "note" ? null : ["tab", "查看筆記", "note"] };
    else if (fresh.length && !o) g = { st: "go", tag: "新線索", title: "把新線索記到筆記", sub: "標示「新」的線索中，確定的畫 ○、可排除的畫 ✗。", i: 1, go: tab === "note" ? null : ["tab", "開啟筆記", "note"] };
    else if (settled(P)) g = { st: "go", title: "筆記已完成，可以提出指控", sub: items(P) + "項全部正確才算破案，" + (ch === 1 ? "只剩最後一次機會" : "剩餘 " + ch + " 次機會") + "，送出前請再核對一次。", i: 3 };
    else if (o) g = { st: "go", tag: "下一步", title: "再點選一次即可取得線索 " + num(o.offerId), sub: "這張是「" + TOPIC[o.topic][0] + "」，花費 " + o.cost + "。" + (spent + o.cost > P.target ? "取得後會超過目標花費，評級會降低。" : "若不需要，請點選其他線索。"), i: 0 };
    else if (tab === "note") g = { st: "may", title: noted() ? "繼續整理筆記" : "把線索記到格子裡", sub: "點選一下為 ✗ 排除，兩下為 ○ 確定，三下為 ？ 考慮，四下清除。", i: 1 };
    else if (tab === "file") g = { st: "may", title: "對照地圖和人物", sub: "點選房間、人物或物件，查看手上哪些線索提到它。", i: 2 };
    else if (!m.got.length) g = { st: "may", title: "請先取得 1 張線索", sub: "點選線索查看種類和花費，再點選一次即可取得。", i: 0, go: tab === "clue" ? null : ["tab", "查看線索", "clue"] };
    else if (!noted()) g = { st: "may", title: "把線索記到筆記", sub: "記下確定與可排除的內容，再決定是否取得下一張。", i: 1, go: ["tab", "開啟筆記", "note"] };
    else g = { st: "may", title: left ? "取得下一張線索，或對照" + (ph ? "檔案" : "地圖") : "已取得全部線索，開始推理", sub: left ? money : "綜合所有線索，必定能推理出答案。", i: left ? 0 : 2, go: ["tab", "查看檔案", "file"] };
    if (!g.tag) g.tag = "下一步";
    g.rail = ["取得線索", "記在筆記", "對照地圖", "提出指控"];
    return nowBar(g);
  }
  // 交換線索（舊畫面）用的提示列：樣式沿用 src/table/table.css 的 .tb-now
  function nowBarOld(o) {
    var s = S(), end = o.clock ? s.timerEndsAt : 0, left = end ? Math.max(0, Math.ceil((end - U().now()) / 1000)) : 0, all = end ? Math.max(1, end - (s.timerStartsAt || s.now)) : 1, think = s.botTime && o.st === "wait" && !!end;
    return '<section class="tb-now st-' + o.st + '" role="status" aria-live="polite"' + (end && !think ? ' data-low="' + end + '"' : "") + '><div class="tb-rail"><b class="tb-st">' + (o.tag || LABEL[o.st]) + "</b>" + o.rail.map(function (r, i) { return '<span class="' + (i === o.i ? "on" : i < o.i ? "ok" : "") + '">' + r + "</span>"; }).join("<i></i>") + '</div><div class="tb-say"><div><h2>' + o.title + "</h2>" + (o.sub ? "<p>" + o.sub + "</p>" : "") + "</div>" +
      (think ? '<div class="tb-clock think"><span>思考中</span><i></i><i></i><i></i></div>' : end ? '<div class="tb-clock" role="timer" aria-label="剩餘秒數"><b data-left="' + end + '">' + left + "</b><small>秒</small></div>" : o.go ? '<button class="my-jump" data-a="x.' + o.go[0] + '" data-v="' + o.go[2] + '">' + o.go[1] + "</button>" : "") + "</div>" +
      (think ? '<div class="tb-bar think"><i></i></div>' : end ? '<div class="tb-bar"><i data-ends="' + end + '" data-total="' + all + '" style="width:' + Math.max(0, Math.min(100, (end - U().now()) / all * 100)) + '%"></i></div>' : "") + "</section>";
  }
  // 輪到別人時，可以先做的事
  function meanwhile(P) {
    var x = P.ex, f = P.fresh.join();
    if (x.skip[S().me]) return "你上次指控錯誤，下次輪到你時將跳過。請先重新整理筆記。";
    if (f && f !== freshNoted) return "你有新線索，請把握時間記到筆記。";
    return noted() ? "可以利用時間到「檔案」對照線索。推理完成後，隨時可以提出指控。" : "可以利用時間把手上的線索記到筆記。";
  }
  function tradeGuide(P) {
    var x = P.ex, me = S().me, mine = x.turn === me, who = mine ? "" : U().N(x.turn), g, n = picks.length, many = P.asks > 1, wait = function (t, sub) { return { st: "wait", title: t, sub: sub || meanwhile(P) }; };
    if (!P.inGame) g = wait("你本局為觀戰", "下一局即可加入遊戲。");
    else if (ask === "accuse") g = accuseGuide(P);
    else if (x.step === "ask") g = !mine ? wait(who + " 正在思考要詢問的內容") : n >= P.asks ? { st: "go", title: "可以送出詢問", sub: "請點選最下方的按鈕。若要更換對象，請點選其他項目。" } :
      { st: "go", title: !many ? "選擇 1 個詢問對象" : n ? "再選擇 1 個對象" : "選擇 2 個詢問對象", sub: many ? "其他玩家可以提供提到其中一個對象的線索，張數不限；無人提供時，抽取 " + P.drawNone + " 張。" : "其他玩家可以提供提到它的線索與你交換。" };
    else if (x.step === "offer") g = mine ? wait("等待其他玩家決定是否提供線索") : x.answered.indexOf(me) >= 0 ? wait(x.myOffer && x.myOffer.length ? "已提供線索 " + x.myOffer.map(num).join("、") + "，等待 " + who + " 決定" : "本次不提供，等待其他玩家回應") :
      !x.canOffer.length ? wait("你手上沒有他需要的線索", "數秒後將自動回應，其他玩家不會得知。") :
      n ? { st: "may", title: "點選最下方的按鈕提供", sub: "對方只看得到" + (many ? "總" : "") + "點數。" + (many ? "可以再選擇其他線索。" : "若要更換，請點選其他線索。") } :
      { st: "may", title: "是否提供線索與 " + who + " 交換？", sub: "須與" + asked(P, "或") + "有關。成交後，你會換到" + (many ? "總" : "") + "點數相同以上的新線索。" };
    else {
      var cur = x.offers.filter(function (o) { return o.from === pick; })[0], gap = cur ? cur.cost - cost(P, paid(cur.from)) : 0;
      g = !mine ? wait(who + " 正在選擇交換對象") : !cur ? { st: "go", title: "選擇交換對象", sub: "目前只看得到點數。" + (many ? "可以同時與多位玩家交換。" : "") } :
        gap > 0 ? { st: "go", title: "選擇要支付給 " + U().N(cur.from) + " 的線索", sub: "尚差 " + gap + " 點。支付出去的線索內容，你仍看得到。" } : { st: "go", title: "可以交換", sub: many && x.offers.length > 1 ? "請點選最下方的按鈕，或再選擇 1 位玩家一起交換。" : "請點選最下方的按鈕。" };
    }
    g.rail = ["詢問", "回應", "交換"]; g.i = { ask: 0, offer: 1, choose: 2 }[x.step]; g.clock = true;
    return nowBarOld(g);
  }

  // ── 操作教學：四個步驟，畫面跟著切換、框出位置；看過或跳過就不再自動出現 ──
  var SEEN = "mk_my_tour", seen = null;
  function seenTour(k, set) {
    if (!seen) { try { seen = JSON.parse(localStorage.getItem(SEEN) || "{}") || {}; } catch (e) { seen = {}; } }
    if (set) { seen[k] = 1; try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) {} }
    return !!seen[k];
  }
  var NOTE_TIP = "點選已取得的線索會定位到筆記。上下滑動可查看全部表格，左右滑動可切換線索卡。點選格子做記號：一下為 ✗ 排除，兩下為 ○ 確定，三下為 ？ 考慮，四下清除。系統不會自動排除，筆記也只有你看得到。";
  function tourSteps(P) {
    var again = "之後可以在「規則」中重新查看本教學。";
    if (P.kind === "mystery" && !NEW_LOOK[P.theme]) return [
      ["取得線索", "點選線索後，再點選一次即可取得。取得前只看得到種類和費用；花費越少，評級越高。", "clue", ".my-offers"],
      ["記在筆記", NOTE_TIP, "note", ".my-tbl"],
      ["對照檔案", "點" + P.place.n + "、人物或物件，即可列出手上提到它的線索。在筆記標記 ○ 的人物和物件會顯示在地圖上。", "file", ".my-map"],
      ["提出指控", "推理完成後點選「提出指控」，" + items(P) + "項全部正確才算破案。本局有 " + (P.chances || 3) + " 次機會，每次指控錯誤降一級評級，且不會告知錯誤的項目；機會用完即未能破案。" + again, "clue", ".my-acc-go"],
    ];
    return P.kind === "mytrade" ? [
      ["請看最上方這一格", "這裡會顯示目前輪到誰、你要做什麼，黃色表示輪到你。操作按鈕都在最下方。教學期間倒數照常進行，必要時可以先跳過。", "clue", ".tb-now"],
      ["輪流詢問、交換線索", "輪到你時，詢問" + (P.asks > 1 ? "兩" : "一") + "個對象。其他玩家提供線索後，你以點數相同以上的線索交換；交換前只看得到點數。", "clue", ".my-who"],
      ["取得後記到筆記", NOTE_TIP + "「檔案」會照人物和房間整理你的線索。", "note", ".my-tbl"],
      ["推理完成即可指控", "任何時候都可以點選「提出指控」，最先" + items(P) + "項全部正確的玩家獲勝。指控錯誤須公開自己的 1 張線索，並暫停一次詢問。" + again, "clue", ".my-acc-go"],
    ] : [
      ["取得線索", "點選線索查看種類和花費，再點選一次即可取得。花費越少，評級越高。", "clue", ".of-g"],
      ["記在筆記", NOTE_TIP, "note", ".tbs"],
      ["對照地圖", "點選房間、人物或物件，即可列出手上提到它的線索。在筆記標記 ○ 的人物和物件會顯示在地圖上。", "file", ".mp"],
      ["提出指控", "推理完成後點選「提出指控」，" + items(P) + "項全部正確才算破案。本局有 " + (P.chances || 3) + " 次機會，每次指控錯誤降一級評級，且不會告知錯誤的項目；機會用完即未能破案。" + again, "clue", ".ac-go"],
    ];
  }
  function tourCard(P) {
    if (!tour) return "";
    var all = tourSteps(P), t = all[tour - 1], last = tour === all.length;
    return '<section class="my-tour" aria-label="操作教學"><b><i>' + tour + "／" + all.length + "</i>" + t[0] + "</b><p>" + t[1] + '</p><div class="row">' + (last ? "" : btn("tour", "跳過教學", "end", "")) + btn("tour", last ? "開始遊戲" : "下一步", last ? "end" : String(tour + 1), "primary") + "</div></section>";
  }
  function root(P) { return '<div class="mys' + (tour ? " tour-" + (P.kind === "mytrade" ? "t" : "s") + tour : "") + '">'; }
  function goTour(P, v) {
    ask = ""; look = ""; pick = P.kind === "mytrade" ? pick : ""; sheet = "";
    if (v === "end") { tour = 0; tab = "clue"; seenTour(P.kind, true); setTimeout(function () { window.scrollTo(0, 0); }, 0); toMain(); return; }
    tour = Number(v) || 1; tab = tourSteps(P)[tour - 1][2];
    reveal(P);
  }
  // 捲到框出來的地方，讓教學卡片和它同時看得到
  function reveal(P) {
    setTimeout(function () {
      if (!tour) return;
      var t = tourSteps(P)[tour - 1][3];
      if (P.kind === "mystery" && NEW_LOOK[P.theme]) { var mn = document.getElementById("my-main"), el2 = document.querySelector(".myx " + t); if (mn && el2 && mn.contains(el2)) mn.scrollTop = Math.max(0, el2.offsetTop - mn.offsetTop - 8); return; }
      var el = document.querySelector(".mys " + t), c = document.querySelector(".mys .my-tour"); if (!el || !c) return;
      var y = el.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo(0, tour === 1 && y < window.innerHeight - 170 ? 0 : Math.max(0, y - c.offsetHeight - 28));
    }, 30);
  }

  // ═════════ 舊畫面：交換線索、各自調查的結算（下一階段換成新畫面）═════════
  function cell0(k, label) {
    var m = notes[k] || "", t = MW[m];
    return '<button class="my-c ' + (relatedKeys.has(k) ? "my-linked " : "") + (m ? "m-" + m : "") + '" data-a="x.note" data-v="' + esc(k) + '" aria-label="' + esc(label) + "，" + t + '">' + (m === "x" ? "✗" : m === "o" ? "○" : m === "q" ? "？" : "") + "</button>";
  }
  function notesTab(P) {
    var h = '<div class="my-tbl' + (P.rooms.length > 4 ? " five" : "") + '" style="--n:' + P.rooms.length + '"><span></span>' + P.rooms.map(function (r) { return "<b>" + nb(r.n) + "</b>"; }).join("");
    P.people.forEach(function (p) { h += '<b class="r">' + nb(p.n) + "</b>" + P.rooms.map(function (r) { return cell0("p:" + p.id + r.id, p.n + "在" + r.n); }).join(""); });
    if (P.placed) P.weapons.forEach(function (w) { h += '<b class="r obj">' + nb(w.n) + "</b>" + P.rooms.map(function (r) { return cell0("o:" + w.id + r.id, w.n + "在" + r.n); }).join(""); });
    if (P.spare) h += '<b class="r">空' + esc(P.place.n) + "</b>" + P.rooms.map(function (r) { return cell0("e:" + r.id, r.n + "是空的"); }).join("");
    h += '<b class="r hot">案發<wbr>地點</b>' + P.rooms.map(function (r) { return cell0("r:" + r.id, "案發地點是" + r.n); }).join("") + "</div>";
    h += '<p class="muted small-t">相鄰的' + esc(P.place.n) + "：" + P.edges.map(function (e) { return esc(by(P.rooms, e[0])) + "—" + esc(by(P.rooms, e[1])); }).join("、") + "</p>";
    h += '<h3 class="my-h">兇手與動機</h3><div class="my-pairs">' + P.people.map(function (p) {
      return '<b class="r">' + nb(p.n) + "</b>" + p.m.map(function (m) { var n = by(P.motives, m); return '<span class="my-pair">' + cell0("m:" + p.id + m, p.n + "因" + n) + "<i>" + esc(n) + "</i></span>"; }).join("");
    }).join("") + "</div>";
    h += '<h3 class="my-h">使用的物件</h3><div class="my-objs" style="--k:' + P.weapons.length + '">' + P.weapons.map(function (w) { return '<span class="my-pair">' + cell0("w:" + w.id, w.n) + "<i>" + esc(w.n) + "</i></span>"; }).join("") + "</div>";
    if (P.helper) h += '<h3 class="my-h">共犯</h3><div class="my-objs" style="--k:' + (P.people.length + 1) + '">' + helpers(P).map(function (p) { return '<span class="my-pair">' + cell0("h:" + p.id, p.id === NONE ? "沒有共犯" : "共犯是" + p.n) + "<i>" + esc(p.n) + "</i></span>"; }).join("") + "</div>";
    return h + '<p class="muted small-t">點選一下為 ✗（排除），再點一下為 ○（確定），再點一下為 ？（考慮）。筆記只有你看得到。</p>' + btn("clear", "清除全部筆記", null, "ghost small");
  }
  function panel(P) {
    var i = look.split(":"), list = known(P).filter(function (c) { return c.subjects.indexOf(look) >= 0; }), h = '<div class="card my-file" id="my-file"><b>' + esc(subj(P, look)) + "</b>";
    h += '<p class="muted small-t">' + lookInfo(P) + "</p>";
    h += '<p class="small-t">你手上提到「' + esc(subj(P, look)) + "」的線索：" + (list.length ? list.length + " 張" : "尚無") + "</p>";
    return h + (list.length ? '<ul class="my-got">' + list.map(function (c) { return row(P, c); }).join("") + "</ul>" : "") + "</div>";
  }
  // 地圖的形狀照相鄰關係畫：排成一列、圍成一圈（兩端相連）、中間一處連到四周
  function shapeOf(P) {
    var R = P.rooms.map(function (r) { return r.id; }), key = function (a, b) { return [a, b].sort().join("|"); }, E = P.edges.map(function (e) { return key(e[0], e[1]); });
    var has = function (a, b) { return E.indexOf(key(a, b)) >= 0; }, line = R.every(function (r, i) { return !i || has(R[i - 1], r); });
    if (line && E.length === R.length - 1) return { k: "line" };
    if (line && E.length === R.length && R.length > 2 && has(R[R.length - 1], R[0])) return { k: "ring" };
    var hub = R.filter(function (r) { return R.every(function (o) { return o === r || has(r, o); }); })[0];
    if (hub && R.length === 5 && E.length === 4) return { k: "hub", c: hub };
    return { k: "other" };
  }
  function roomBtn(P, r) {
    var who = P.people.filter(function (p) { return sure("p:" + p.id + r.id); }), what = P.weapons.filter(function (w) { return sure("o:" + w.id + r.id); }), hot = sure("r:" + r.id), k = "room:" + r.id;
    return '<button class="my-room' + (look === k ? " on" : "") + (hot ? " hot" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '">' + glyph(r.id) + "<b>" + esc(r.n) + "</b>" + (hot ? "<em>案發<wbr>地點</em>" : "") + who.map(function (p) { return "<span>" + esc(p.n) + "</span>"; }).join("") + what.map(function (w) { return '<span class="ob">' + esc(w.n) + "</span>"; }).join("") + (P.spare && sure("e:" + r.id) ? '<span class="no">沒有人</span>' : "") + "</button>";
  }
  function mapRooms(P) {
    var sh = shapeOf(P), R = P.rooms, open = '<div class="my-map ' + P.theme + " sh-" + sh.k + '" style="--n:' + R.length + '">';
    if (sh.k === "hub") {
      var c = R.filter(function (r) { return r.id === sh.c; })[0], rest = R.filter(function (r) { return r.id !== sh.c; });
      var at = [["1", "3"], ["3", "5"], ["5", "3"], ["3", "1"]]; // 上、右、下、左
      var arm = [["2", "3", "v"], ["3", "4", "h"], ["4", "3", "v"], ["3", "2", "h"]];
      return open + '<div class="rooms hubs">' + '<div class="cell" style="grid-row:3;grid-column:3">' + roomBtn(P, c) + "</div>" + rest.map(function (r, i) {
        return '<i class="door ' + arm[i][2] + '" style="grid-row:' + arm[i][0] + ";grid-column:" + arm[i][1] + '"></i><div class="cell" style="grid-row:' + at[i][0] + ";grid-column:" + at[i][1] + '">' + roomBtn(P, r) + "</div>";
      }).join("") + "</div></div>";
    }
    if (sh.k === "ring" && R.length === 5) { // 和各自調查的地圖一樣：上排三處、下排兩處，接成一圈
      var g = function (r, c, x) { return '<div class="cell" style="grid-row:' + r + ";grid-column:" + c + '">' + roomBtn(P, x) + "</div>"; }, d = function (r, c, k) { return '<i class="door ' + k + '" style="grid-row:' + r + ";grid-column:" + c + '"></i>'; };
      return open + '<div class="rooms hubs ring" role="group" aria-label="' + esc(R.map(function (r) { return r.n; }).join("、") + "依序相連，" + R[4].n + "和" + R[0].n + "也相連，五" + P.place.u + "圍成一圈") + '">' +
        g(1, 1, R[0]) + d(1, 2, "h") + g(1, 3, R[1]) + d(1, 4, "h") + g(1, 5, R[2]) + d(2, 1, "v") + d(2, 5, "v") + g(3, 1, R[4]) + d(3, "2/5", "h long") + g(3, 5, R[3]) + "</div></div>";
    }
    var row = R.map(function (r, i) {
      var link = i && P.edges.some(function (e) { return e.indexOf(r.id) >= 0 && e.indexOf(R[i - 1].id) >= 0; });
      return (i ? '<i class="' + (link ? "door" : "wall") + '"></i>' : "") + roomBtn(P, r);
    }).join("");
    return open + (P.theme === "manor" ? '<svg class="top" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true"><path d="M2 46 52 8h296l50 38z"/><path d="M92 8V1h18v7M290 8V1h18v7"/></svg>' : "") + '<div class="rooms">' + row + "</div>" +
      (sh.k === "ring" ? '<div class="loop"><span>' + esc(R[R.length - 1].n) + "和" + esc(R[0].n) + "也相連，" + ["", "一", "兩", "三", "四", "五", "六"][R.length] + esc(P.place.u) + "圍成一圈</span></div>" : "") + "</div>";
  }
  function fileTab(P) {
    var kind = look.split(":")[0];
    var h = '<h3 class="my-h">地圖</h3>' + mapRooms(P) + '<p class="muted small-t">點選' + esc(P.place.n) + "，查看提到它的線索。在筆記標記 ○ 的人物和物件會顯示在圖上。</p>" + (kind === "room" ? panel(P) : "");
    h += '<h3 class="my-h">人物</h3><div class="my-cast">' + P.people.map(function (p) {
      var k = "person:" + p.id, at = P.rooms.filter(function (r) { return sure("p:" + p.id + r.id); })[0];
      return '<button class="my-offer' + (look === k ? " on" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '">' + glyph(p.id) + "<b>" + esc(p.n) + "</b><small>" + p.m.map(function (m) { return esc(by(P.motives, m)); }).join("或") + (at ? "・在" + esc(at.n) : "") + "</small></button>";
    }).join("") + "</div>" + (kind === "person" ? panel(P) : "");
    h += '<h3 class="my-h">物件' + (P.helper ? "與共犯" : "") + '</h3><div class="seg my-subj">' + P.weapons.map(function (w) { return lookBtn("object:" + w.id, w.n); }).join("") + "</div>" + (P.helper ? '<div class="seg my-subj">' + lookBtn(ANY, "共犯") + "</div>" : "");
    return h + (kind === "object" || kind === "accomplice" ? panel(P) : "");
  }
  function lookBtn(k, n) { return '<button data-a="x.look" data-v="' + k + '" class="' + (look === k ? "on" : "") + '">' + esc(n) + "</button>"; }
  function rulesTab(P) { return "<p>" + btn("tour", "重新查看操作教學", "1", "") + '</p><ul class="my-rules">' + P.rules.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>"; }
  function say(P, who, why, where, what, helper) { return esc(by(P.people, who)) + "因" + esc(by(P.motives, why)) + "，在" + esc(by(P.rooms, where)) + "使用了" + keep(by(P.weapons, what)) + (P.helper ? (helper === NONE ? "，沒有共犯" : "，共犯是" + esc(by(P.people, helper))) : "") + "。"; }
  function choices(k, list) { return '<div class="seg wrap">' + list.map(function (x) { return '<button data-a="x.sel" data-v="' + k + ":" + esc(x.id) + '" class="' + (sel[k] === x.id ? "on" : "") + '">' + esc(x.n) + "</button>"; }).join("") + "</div>"; }
  function accuseForm(P) {
    var next = ["who", "why", "what", "where"].concat(P.helper ? ["helper"] : []).filter(function (k) { return !sel[k]; })[0], lab = function (k, t) { return '<div class="small-t' + (k === next ? " my-next" : "") + '">' + t + (k === next ? "：請選擇" : "") + "</div>"; };
    var p = P.people.filter(function (x) { return x.id === sel.who; })[0], full = sel.who && sel.why && sel.what && sel.where && (!P.helper || sel.helper);
    var h = '<div class="card my-acc"><b>提出指控</b><div class="muted small-t">' + (P.helper ? "五" : "四") + '項全部正確才算破案，錯誤時不會告知是哪一項。' + (P.kind === "mytrade" ? "指控錯誤須公開自己的 1 張線索，並失去下一次詢問。" : leftOf(P) === 1 ? "這是最後一次機會，指控錯誤即未能破案。" : "剩餘 " + leftOf(P) + " 次機會，每次指控錯誤降一級評級。") + '</div>';
    h += lab("who", "兇手") + choices("who", P.people);
    h += lab("why", "動機") + (p ? choices("why", p.m.map(function (m) { return { id: m, n: by(P.motives, m) }; })) : '<p class="muted small-t">請先選擇兇手</p>');
    h += lab("what", "物件") + choices("what", P.weapons) + lab("where", "案發地點") + choices("where", P.rooms);
    if (P.helper) h += lab("helper", "共犯") + (sel.who && sel.why ? choices("helper", partners(P)) : '<p class="muted small-t">請先選擇兇手和動機</p>');
    if (full) h += '<p class="my-say">' + say(P, sel.who, sel.why, sel.where, sel.what, sel.helper) + "</p>";
    return h + '<div class="row">' + btn("ask", "取消", "", "") + btn("accuse", "確認指控", null, "primary", !full) + "</div></div>";
  }
  function others(P) {
    var list = P.order.filter(function (id) { return id !== S().me; });
    if (!list.length) return "";
    return '<div class="my-who">' + list.map(function (id) {
      var x = P.prog[id], p = ply(id);
      return "<span>" + MK_AV.img(id, "in") + U().N(id) + "<small>" + (x.out ? "機會用完" : x.done === "-" ? "已看解答" : x.done ? "破案，評級 " + x.done : (p.left ? "已離開" : p.connected === false ? "離線" : "線索 " + x.n + " 條") + (x.wrong ? "，失敗 " + x.wrong + " 次" : "")) + "</small></span>";
    }).join("") + "</div>";
  }
  function ending(P) {
    var f = P.final, solo = P.order.length === 1;
    return (P.win ? '<div class="trophy">' + U().GI("trophy") + "</div>" : "") + '<div class="head">' + (!P.win ? (solo ? (P.mine && P.mine.out ? "指控機會已用完，以下為解答" : "本案解答") : esc(f.none)) : solo ? "破案" + esc(f.big) : esc(f.winners.join("、")) + " 獲勝") + "</div>" +
      '<div class="ranklist">' + f.rank.map(function (r, i) { return "<div><span>" + (solo ? "" : i + 1 + ". ") + esc(r.name) + '<small class="rk-note">' + esc(r.note) + "</small></span><b>" + esc(r.score) + "</b></div>"; }).join("") + "</div>";
  }
  function solution(P) {
    var a = P.answer, t = a.truth, h = '<div class="card my-sol"><b>真相</b><p class="my-say">' + say(P, t.culpritId, t.motiveId, t.crimeRoomId, t.weaponId, t.accompliceId) + "</p>";
    h += '<p class="muted small-t">調查時點：' + P.people.map(function (p) { return esc(p.n) + "在" + esc(by(P.rooms, a.at[p.id])); }).join("、") + "。" + (a.put ? "<br>物件：" + P.weapons.map(function (w) { return esc(w.n) + "在" + esc(by(P.rooms, a.put[w.id])); }).join("、") + "。" : "") + (P.spare ? "<br>空的" + esc(P.place.n) + "是" + P.rooms.filter(function (r) { return !P.people.some(function (p) { return a.at[p.id] === r.id; }); }).map(function (r) { return esc(r.n); }).join("") + "。" : "") + "</p></div>";
    h += '<details class="card"><summary>推理過程</summary><ol class="my-steps">' + a.steps.map(function (s) { return "<li><b>" + esc(s.c) + "</b><small>" + s.b.map(esc).join("<br>") + "</small></li>"; }).join("") + "</ol></details>";
    return h + '<details class="card"><summary>全部線索</summary><ol class="my-rules">' + a.all.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></details>";
  }

  // ═════════ 交換線索（舊畫面）═════════
  function keyOf(s) { return s.kind + ":" + s.id; }
  function asked(P, w) { return P.ex.subjects.map(function (s) { return "「" + esc(subj(P, keyOf(s))) + "」"; }).join(w); }
  function cost(P, ids) { return ids.reduce(function (n, id) { return n + card(P, id).cost; }, 0); }
  function paid(id) { return Object.keys(pay[id] || {}); }
  function subj(P, k) { var i = k.split(":"); if (i[0] === "accomplice") return "共犯"; return by(i[0] === "person" ? P.people : i[0] === "room" ? P.rooms : P.weapons, i[1]); }
  function seats(P) {
    var x = P.ex;
    return '<div class="my-who tr">' + x.order.map(function (id) {
      var p = S().players.filter(function (q) { return q.id === id; })[0], off = p && p.left ? "已離開，由電腦代為行動" : p && p.connected === false ? "離線" : "";
      return '<span class="' + (x.turn === id && x.step !== "over" ? "on" : "") + '">' + MK_AV.img(id, "in") + (id === S().me ? "<b>你</b>" : U().N(id)) + "<small>" + (off || "線索 " + x.counts[id] + " 張") + (x.wrong[id] ? "・失敗 " + x.wrong[id] : "") + (x.skip[id] ? "・暫停一次" : "") + "</small></span>";
    }).join("") + "</div>";
  }
  function points(n) { return '<em class="my-pt">' + n + " 點</em>"; }
  function row(P, c, o) { // 一張線索；o.act 有值時是可以選的按鈕
    o = o || {};
    var fr = (P.fresh || []).indexOf(c.id) >= 0, inner = ic(c.topic) + '<span class="tx"><small>線索 ' + num(c.id) + "・" + TOPIC[c.topic][0] + (fr ? ' <b class="my-new">新</b>' : "") + (c.open ? "・已公開" : !c.held && !o.act ? "・已換出" : "") + (o.note ? "・" + o.note : "") + "</small>" + esc(c.text) + "</span>" + (P.kind === "mytrade" ? points(c.cost) : '<em class="my-pt">費用 ' + c.cost + "</em>");
    return o.act ? '<button class="my-row' + (o.on ? " on" : "") + '" data-a="x.' + o.act + '" data-v="' + c.id + '" aria-pressed="' + !!o.on + '"' + (o.dis ? " disabled" : "") + ">" + inner + "</button>" : '<li><button type="button" data-a="x.locate" data-v="' + esc(c.id) + '" class="my-row' + (c.held && !c.open ? "" : " dim") + '">' + inner + "</button></li>";
  }
  function card(P, id) { return P.ex.clues.filter(function (c) { return c.id === id; })[0]; }
  function action(P) {
    var x = P.ex, me = S().me, mine = x.turn === me, h = "";
    bar = ""; // 輪到自己時，當下要按的按鈕固定在畫面底部
    if (!P.inGame) return "";
    if (x.step === "ask") {
      if (!mine) return "";
      h += '<div class="card my-do">';
      [["person", P.people], ["room", P.rooms], ["object", P.weapons]].concat(P.helper ? [["accomplice", [{ id: "any", n: "共犯" }]]] : []).forEach(function (g) {
        h += '<div class="seg my-subj">' + g[1].map(function (o) { var k = g[0] + ":" + o.id; return '<button data-a="x.about" data-v="' + k + '" class="' + (picks.indexOf(k) >= 0 ? "on" : "") + '">' + esc(o.n) + "</button>"; }).join("") + "</div>";
      });
      var left = P.asks - picks.length;
      bar = btn("askgo", left ? (P.asks === 1 ? "請先選擇 1 個對象" : left === 2 ? "請先選擇 2 個對象" : "再選擇 1 個對象") : "詢問" + picks.map(function (k) { return "「" + esc(subj(P, k)) + "」"; }).join("和"), null, "primary", left > 0);
      return h + "<p>" + btn("draw", x.archive ? "不詢問，抽取 1 張（檔案櫃剩餘 " + x.archive + " 張）" : "檔案櫃已空，本次跳過", null, "ghost small") + "</p></div>";
    }
    if (x.step === "offer") {
      if (mine || x.answered.indexOf(me) >= 0 || !x.canOffer.length) return "";
      var many = P.asks > 1;
      h += '<div class="card my-do"><b>你有這些線索提到' + asked(P, "或") + '</b><div class="my-pick">' + x.canOffer.map(function (id) { return row(P, card(P, id), { act: "offpick", on: picks.indexOf(id) >= 0 }); }).join("") + "</div>";
      bar = btn("offno", "本次不提供", null, "") + btn("offgo", !picks.length ? "選擇要提供的線索" : many ? "提供 " + picks.length + " 張（" + cost(P, picks) + " 點）" : "提供這張", null, "primary", !picks.length);
      return h + "</div>";
    }
    if (x.step === "choose") {
      if (!mine) return "";
      var cur = x.offers.filter(function (o) { return o.from === pick; })[0];
      var on = x.offers.filter(function (o) { return paid(o.from).length; }), short = on.filter(function (o) { return cost(P, paid(o.from)) < o.cost; })[0];
      h += '<div class="card my-do"><b>他們提供與' + asked(P, "或") + "有關的線索" + '</b><div class="seg my-subj">' + x.offers.map(function (o) { var full = paid(o.from).length && cost(P, paid(o.from)) >= o.cost; return '<button data-a="x.from" data-v="' + esc(o.from) + '" class="' + (pick === o.from ? "on" : "") + '">' + (full ? "✓ " : "") + U().N(o.from) + " " + points(o.cost) + "</button>"; }).join("") + "</div>";
      if (cur) {
        var used = {}, sum = cost(P, paid(cur.from));
        x.offers.forEach(function (o) { if (o.from !== cur.from) paid(o.from).forEach(function (id) { used[id] = o.from; }); });
        var can = cost(P, cur.payable.filter(function (id) { return !used[id]; }));
        h += '<p class="small-t">選擇要交給 ' + U().N(cur.from) + " 的線索，合計至少 " + cur.cost + " 點" + (sum ? "（已選 " + sum + " 點）" : "") + "</p>" + (can < cur.cost ? '<p class="muted">你手上他未看過的線索，點數不足以交換這一份。</p>' : "") + '<div class="my-pick">' + cur.payable.map(function (id) { return row(P, card(P, id), { act: "pay", on: pay[cur.from] && pay[cur.from][id], dis: used[id], note: used[id] ? "要支付給 " + U().N(used[id]) : "" }); }).join("") + "</div>";
      }
      bar = btn("swapno", x.archive ? "不交換，抽取 1 張" : "不交換", null, "") + btn("swapgo", !on.length ? (cur ? "選擇要支付的線索" : "請先選擇 1 位玩家") : short ? (on.length > 1 ? U().N(short.from) + " " : "") + "尚差 " + (short.cost - cost(P, paid(short.from))) + " 點" : on.length > 1 ? "和 " + on.length + " 人交換" : "用 " + cost(P, paid(on[0].from)) + " 點交換", null, "primary", !on.length || !!short);
      return h + "</div>";
    }
    return "";
  }
  function tabs(list) { return '<div class="seg my-tabs" role="tablist">' + list.map(function (t) { return '<button role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? "on" : "") + '" data-a="x.tab" data-v="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>"; }
  V.mytrade = {
    ownFinale: true, // 排名、案件解答由本遊戲自己的結果頁顯示
    reset: function () { V.mystery.reset(); },
    view: function (P) {
      load(P);
      var x = P.ex, s = S(), now = P.caseId + P.step, k = x.turnNo + x.step;
      if (now !== stage) { if (stage.indexOf(P.caseId) === 0) setTimeout(function () { window.scrollTo(0, 0); }, 0); stage = now; }
      if (k !== stepKey) { stepKey = k; pick = x.step === "choose" && x.offers.length === 1 ? x.offers[0].from : ""; picks = []; pay = {}; }
      var w = x.wrong[s.me] || 0;
      if (String(w) !== key) { if (key !== "" && w > Number(key)) { U().toast("指控不正確"); ask = ""; } key = String(w); }
      if (P.step === "over") tour = 0;
      var h = root(P);
      if (P.step === "over") return h + ending(P) + solution(P) + "</div>";
      h += tradeGuide(P) + tourCard(P) + seats(P);
      if (P.last) h += '<p class="my-last" aria-live="polite">' + esc(P.last.text) + "</p>";
      if (ask === "accuse") return h + accuseForm(P) + "</div>";
      if (ask === "giveup") return h + '<div class="card"><b>結束本局並公布解答？</b><div class="muted small-t">所有玩家都會看到答案，本局無人獲勝。</div><div class="row" style="margin-top:8px">' + btn("ask", "取消", "", "") + btn("wrap", "公布解答", null, "bad") + "</div></div></div>";
      h += action(P);
      h += tabs([["clue", "線索 " + x.clues.length], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
      if (tab === "note") { syncReading(P); h += '<div class="my-reading">' + reader(P) + notesTab(P) + '</div>'; }
      else if (tab === "file") h += fileTab(P);
      else if (tab === "rule") h += rulesTab(P);
      else h += '<ul class="my-got">' + x.clues.slice().reverse().sort(function (a, b) { return (P.fresh.indexOf(b.id) >= 0) - (P.fresh.indexOf(a.id) >= 0); }).map(function (c) { return row(P, c); }).join("") + "</ul>";
      if (P.inGame) h += bar ? '<div class="row my-acc-go">' + btn("ask", "提出指控", "accuse", "") + '</div><div class="stick-bar my-bar">' + bar + "</div>" : '<div class="stick-bar my-acc-go">' + btn("ask", "提出指控", "accuse", "primary") + "</div>";
      return h + (s.hostId === s.me ? "<p>" + btn("ask", "無人破案，公布解答", "giveup", "ghost small") + "</p>" : "") + "</div>";
    },
    click: function (a, v) {
      var send = U().send;
      var P = S().party, many = P.asks > 1, i = picks.indexOf(v);
      if (a === "about") { if (i >= 0) picks.splice(i, 1); else { picks.push(v); if (picks.length > P.asks) picks.shift(); } }
      else if (a === "askgo") return send("ask", { about: picks.join(",") });
      else if (a === "draw") return send("draw");
      else if (a === "offpick") { if (i >= 0) picks.splice(i, 1); else if (many) picks.push(v); else picks = [v]; }
      else if (a === "offgo") return send("offer", { clues: picks.join(",") });
      else if (a === "offno") return send("offer", { clues: "" });
      else if (a === "from") { if (!many && pick !== v) pay = {}; pick = v; }
      else if (a === "pay") { var mine = (pay[pick] = pay[pick] || {}); if (mine[v]) delete mine[v]; else mine[v] = 1; }
      else if (a === "swapgo") return send("swap", { deals: JSON.stringify(Object.keys(pay).filter(function (id) { return paid(id).length; }).map(function (id) { return { from: id, pay: paid(id) }; })) });
      else if (a === "swapno") return send("swap", { deals: "" });
      else return V.mystery.click(a, v);
      U().render();
    },
  };

  // ═════════ 各自調查：紫色畫面（郵輪謎案、靜僻孤島）═════════
  // 限時：共用的倒數只顯示秒數，這裡自己顯示幾分幾秒
  function remain(end) { var n = Math.max(0, Math.ceil((Number(end) - U().now()) / 1000)); return { n: n, t: (n >= 60 ? Math.floor(n / 60) + " 分 " : "") + (n % 60) + " 秒" }; }
  setInterval(function () {
    var e = document.querySelector(".mys [data-my-end]"); if (!e) return;
    var r = remain(e.getAttribute("data-my-end"));
    if (e.textContent !== r.t) { e.textContent = r.t; e.className = r.n <= 60 ? "low" : ""; }
  }, 500);
  function cluesTab(P) {
    var m = P.mine, h = "", left = P.offers.filter(function (o) { return m.got.indexOf(o.offerId) < 0; });
    if (left.length) {
      h += '<h3 class="my-h">尚未取得（' + left.length + '）</h3><div class="my-offers">' + left.map(function (o) {
        var on = pick === o.offerId;
        return '<button class="my-offer' + (on ? " on" : "") + '" data-a="x.offer" data-v="' + o.offerId + '"' + (o.cost > m.left ? " disabled" : "") + ">" + ic(o.topic) + "<b>" + TOPIC[o.topic][0] + "</b><small>" + (on ? "再按一次以取得" : "線索 " + num(o.offerId) + "・費用&nbsp;" + o.cost) + "</small></button>";
      }).join("") + "</div>";
    }
    h += '<h3 class="my-h">已取得（' + m.clues.length + "）</h3>";
    if (!m.clues.length) return h + '<p class="muted">請先選擇 1 張線索。取得前只看得到種類和費用。</p>';
    return h + '<ul class="my-got">' + m.clues.slice().reverse().map(function (c) { return '<li class="my-gl"><button type="button" class="my-gb" data-a="x.locate" data-v="' + esc(c.offerId) + '" aria-label="線索 ' + num(c.offerId) + '，到筆記標記">' + ic(c.topic) + "<span><small>線索 " + num(c.offerId) + "・" + TOPIC[c.topic][0] + "・費用 " + c.cost + "</small>" + esc(c.text) + "</span></button></li>"; }).join("") + "</ul>";
  }
  function purpleGuide(P) {
    var m = P.mine, spent = P.budget - m.left, o = P.offers.filter(function (x) { return x.offerId === pick; })[0], left = P.offers.length - m.got.length, ch = leftOf(P), g;
    var money = spent > P.target ? "已超過目標花費，評級會降低，但仍可繼續調查。" : "已花費 " + spent + "，目標為 " + P.target + " 以內。";
    if (ask === "accuse") g = accuseGuide(P), g.i = 3;
    else if (redo) g = { st: "may", tag: "指控不正確", title: "請重新檢查線索和筆記", sub: "系統不會告知錯誤的項目。" + (ch === 1 ? "只剩最後一次機會，" : "剩餘 " + ch + " 次機會，") + "確認問題後再提出指控。", i: 1, go: tab === "note" ? null : ["tab", "查看筆記", "note"] };
    else if (settled(P)) g = { st: "go", title: "筆記已完成，可以提出指控", sub: items(P) + "項全部正確才算破案，" + (ch === 1 ? "只剩最後一次機會" : "剩餘 " + ch + " 次機會") + "，送出前請再核對一次。", i: 3 };
    else if (tab === "note") g = { st: "may", title: noted() ? "繼續整理筆記" : "把線索記到格子裡", sub: "點選一下為 ✗ 排除，兩下為 ○ 確定，三下為 ？ 考慮，四下清除。", i: 1 };
    else if (tab === "file") g = { st: "may", title: "對照地圖和人物", sub: "點" + P.place.n + "、人物或物件，查看手上哪些線索提到它。", i: 2 };
    else if (o) g = { st: "go", tag: "下一步", title: "再點選一次即可取得線索 " + num(o.offerId), sub: "費用 " + o.cost + "。若不需要，請點選其他線索。", i: 0 };
    else if (!m.got.length) g = { st: "may", title: "請先取得 1 張線索", sub: "點選線索後，再點選一次即可取得。", i: 0, go: tab === "clue" ? null : ["tab", "查看線索", "clue"] };
    else if (!noted()) g = { st: "may", title: "把線索記到筆記", sub: "記下確定與可排除的內容，再決定是否取得下一張。", i: 1, go: ["tab", "開啟筆記", "note"] };
    else g = { st: "may", title: left ? "取得下一張線索，或對照檔案" : "已取得全部線索，開始推理", sub: left ? money : "綜合所有線索，必定能推理出答案。", i: left ? 0 : 2, go: ["tab", "查看檔案", "file"] };
    if (!g.tag) g.tag = "下一步";
    g.rail = ["線索", "筆記", "檔案", "指控"];
    return nowBarOld(g);
  }
  function purpleSolo(P) {
    var m = P.mine, s = S(), ch = leftOf(P), h = root(P);
    h += purpleGuide(P) + tourCard(P) + others(P);
    h += '<div class="my-stat"><span>已花費 <b>' + (P.budget - m.left) + "</b></span><span>目標 <b>" + P.target + "</b> 以內</span><span>剩餘機會 <b>" + ch + "／" + (P.chances || 3) + "</b></span>" + (P.limit && s.timerEndsAt ? '<span>剩餘 <b data-my-end="' + s.timerEndsAt + '">' + remain(s.timerEndsAt).t + "</b></span>" : "") + "</div>";
    if (ask === "accuse") return h + accuseForm(P) + "</div>";
    if (ask === "giveup") return h + '<div class="card"><b>直接查看解答？</b><div class="muted small-t">查看解答後，本案即視為未破案。</div><div class="row" style="margin-top:8px">' + btn("ask", "繼續調查", "", "") + btn("giveup", "查看解答", null, "bad") + "</div></div></div>";
    h += tabs([["clue", "線索"], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
    if (tab === "note") syncReading(P);
    h += tab === "note" ? '<div class="my-reading">' + reader(P) + notesTab(P) + "</div>" : tab === "file" ? fileTab(P) : tab === "rule" ? rulesTab(P) : cluesTab(P);
    h += '<div class="stick-bar my-acc-go">' + btn("ask", "提出指控（" + (ch === 1 ? "最後一次機會" : "剩餘 " + ch + " 次機會") + "）", "accuse", "primary") + "</div>";
    return h + "<p>" + btn("ask", "放棄並查看解答", "giveup", "ghost small") + "</p></div>";
  }

  // ═════════ 各自調查 ═════════
  function oldSolo(P) {
    var m = P.mine, s = S(), h = root(P);
    if (P.step === "over") return h + ending(P) + solution(P) + "</div>";
    if (!m) return h + '<div class="head">所有玩家正在調查</div>' + others(P) + "</div>";
    h += '<div class="head">' + (m.out ? "指控機會已用完，以下為解答" : m.done === "-" ? "本案解答" : "破案，評級 " + m.done) + '</div><p class="muted">其他玩家仍在調查，請勿透露答案。</p>' + others(P);
    if (s.hostId === s.me) h += "<p>" + btn("wrap", "立即結算", null, "small") + "</p>";
    return h + solution(P) + "</div>";
  }
  V.mystery = {
    ownFinale: true, // 排名、案件解答由本遊戲自己的結果頁顯示
    cls: "myx-on",
    full: function (P) { return soloFull(P); },
    reset: function () { noteKey = null; notes = {}; tab = "clue"; pick = ""; sel = {}; ask = ""; key = ""; stage = ""; look = ""; picks = []; pay = {}; stepKey = ""; sheet = ""; wipe = false; seen0 = null; fresh = []; gid = ""; },
    view: function (P) {
      load(P); preload(P);
      var now = P.caseId + P.step + (P.mine ? P.mine.done : ""); // 破案、結算時捲回最上面，先看到評級
      if (now !== stage) { if (stage.indexOf(P.caseId) === 0) setTimeout(function () { window.scrollTo(0, 0); }, 0); stage = now; }
      if (P.step === "over" || (P.mine && P.mine.done)) tour = 0;
      var m = P.mine;
      if (m) {
        watchSolo(P);
        var k = m.wrong + "|" + m.done;
        if (k !== key) { if (key && m.wrong > Number(key.split("|")[0]) && !m.done) U().toast("指控不正確（第 " + m.wrong + " 次）" + (leftOf(P) === 1 ? "，只剩最後一次機會" : "，剩餘 " + leftOf(P) + " 次機會")), redo = true; key = k; ask = ""; }
      }
      if (!soloFull(P)) { sheet = ""; return playing(P) ? purpleSolo(P) : oldSolo(P); }
      return soloPage(P) + accuseHtml(P) + sheetHtml(P);
    },
    click: function (a, v) {
      var P = S().party, m = P.mine, ph = phone();
      if (a === "locate" || a === "cycle") {
        var list = readingList(P), pos = list.findIndex(function (c) { return c.id === reading; });
        if (!list.length) return;
        reading = a === "cycle" ? list[(pos + Number(v) + list.length) % list.length].id : v;
        tab = "note"; wipe = false; U().render(); return jumpNote();
      }
      if (a === "tab") { tab = v; if (v === "note" && known(P).length) jumpNote(); else if (ph) toMain(); }
      else if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U().render(); return focus("mydt"); }
        sheet = ""; U().render(); return back && focus(back);
      }
      else if (a === "tour") goTour(P, v);
      else if (a === "look") { look = look === v ? "" : v; if (!ph) { tab = "file"; var c = document.getElementById("my-cl"); if (c) c.scrollTop = 0; } }
      else if (a === "note") { notes[v] = NEXT[notes[v] || ""]; if (!notes[v]) delete notes[v]; redo = false; wipe = false; fresh = []; if (!ph) tab = "note"; if (P.fresh) freshNoted = P.fresh.join(); save(); }
      else if (a === "clear") { if (!wipe) wipe = true; else { notes = {}; wipe = false; save(); } }
      else if (a === "offer") { if (!ph) tab = "clue"; if (pick === v) { pick = ""; redo = false; if (ph) toMain(); return U().send("buy", { offer: v }); } pick = v; }
      else if (a === "ask") { ask = v; if (v === "accuse") { sheet = ""; back = document.activeElement && document.activeElement.id; U().render(); return focus("myat"); } if (!v && back) { U().render(); return focus(back); } }
      else if (a === "sel") { var i = v.indexOf(":"), k = v.slice(0, i); sel[k] = v.slice(i + 1); if (k === "who" && sel.why) { var p = P.people.filter(function (x) { return x.id === sel.who; })[0]; if (p.m.indexOf(sel.why) < 0) sel.why = ""; }
        if (sel.helper && !partners(P).some(function (x) { return x.id === sel.helper; })) sel.helper = ""; }
      else if (a === "accuse") return U().send("accuse", { who: sel.who, why: sel.why, what: sel.what, where: sel.where, helper: sel.helper || "" });
      else if (a === "giveup" || a === "wrap") { sheet = ""; return U().send(a); }
      U().render();
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉浮層，Tab 留在浮層裡
    var d = document.querySelector(".myx .dg"); if (!d || !(sheet || ask === "accuse")) return;
    if (e.key === "Escape") { e.preventDefault(); return V.mystery.click(sheet ? "sheet" : "ask", ""); }
    if (e.key !== "Tab") return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0, wasPh = null;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (window.MK_UI && document.querySelector(".myx.my-app")) { var p = phone(); if (p !== wasPh) { wasPh = p; } U().render(); } }, 80); });
})();
