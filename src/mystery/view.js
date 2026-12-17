// 霧港宅邸：遊戲畫面。主程式 app.js 透過 MK_VIEWS.mystery 呼叫，外框、房號、規則視窗沿用遊戲廳共用的
// 筆記只存在自己的裝置；系統不會自動幫忙排除答案
(function () {
  var V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var tab = "clue", pick = "", sel = {}, ask = "", key = "", stage = "", notes = {}, noteKey = null, look = "";
  var picks = [], pay = {}, stepKey = "", bar = ""; // 交換線索：還沒送出的選擇。picks＝要問的對象或要拿出的線索；pay＝要付給每個人的線索
  function U() { return window.MK_UI; }
  function S() { return U().S(); }
  function esc(s) { return U().esc(s); }
  function btn(a, label, v, cls, dis) { return '<button class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }
  var TOPIC = {
    suspect: ["嫌疑人", '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4.4 3.6-6.5 7.5-6.5s6.7 2.1 7.5 6.5"/>'],
    object: ["物件", '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>'],
    scene: ["案發地點", '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'],
    motive: ["動機", '<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z"/>'],
    testimony: ["證詞", '<path d="M4 5h16v11h-8.5L7 20v-4H4zM8 9h8M8 12.3h5"/>'],
    accomplice: ["共犯", '<circle cx="8.5" cy="8.5" r="3.5"/><circle cx="16.5" cy="9.5" r="2.8"/><path d="M2.5 20c.6-3.9 2.8-5.8 6-5.8s5.4 1.9 6 5.8M15.5 14.8c3.2-.3 5.4 1.4 6 4.7"/>'],
    whereabouts: ["行蹤", '<path d="M8 3.5c2 0 2.8 2 2.5 4.5S9.3 12 7.7 12 5 10.5 5 8s1-4.5 3-4.5zM5.8 14.5h3.7c0 2-.6 3-1.8 3s-1.9-1-1.9-3zM16 7.5c2 0 3 2 3 4.5s-1.1 4-2.7 4-2.5-1.5-2.8-4 .5-4.5 2.5-4.5zM14.5 18.5h3.7c0 1.5-.7 2.5-1.9 2.5s-1.8-1-1.8-2.5z"/>'],
  };
  function ic(t) { return '<svg class="my-ic" viewBox="0 0 24 24" aria-hidden="true">' + TOPIC[t][1] + "</svg>"; }
  // 地圖和人物檔案的小圖示：自己畫的簡單線條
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
  function num(offer) { return Number(String(offer).replace(/\D/g, "")); }

  // ── 筆記：空白 → ✗ → ○ → 空白 ──
  function load(P) {
    var k = "mk_my_" + S().code + "_" + P.caseId;
    if (k === noteKey) return;
    noteKey = k; notes = {}; tab = "clue"; pick = ""; sel = {}; ask = ""; look = ""; picks = []; pay = {}; stepKey = ""; redo = false; freshNoted = "";
    tour = (P.kind === "mytrade" ? P.inGame : P.mine) && P.step !== "over" && !seenTour(P.kind) ? 1 : 0;
    if (tour) reveal(P);
    try { notes = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) {}
  }
  function save() { try { localStorage.setItem(noteKey, JSON.stringify(notes)); } catch (e) {} }
  function cell(k, label) {
    var m = notes[k] || "", t = { "": "空白", x: "排除", o: "確定" }[m];
    return '<button class="my-c ' + (m ? "m-" + m : "") + '" data-a="x.note" data-v="' + esc(k) + '" aria-label="' + esc(label) + "，" + t + '">' + (m === "x" ? "✗" : m === "o" ? "○" : "") + "</button>";
  }
  function notesTab(P) {
    var h = '<div class="my-tbl' + (P.rooms.length > 4 ? " five" : "") + '" style="--n:' + P.rooms.length + '"><span></span>' + P.rooms.map(function (r) { return "<b>" + esc(r.n) + "</b>"; }).join("");
    P.people.forEach(function (p) { h += '<b class="r">' + esc(p.n) + "</b>" + P.rooms.map(function (r) { return cell("p:" + p.id + r.id, p.n + "在" + r.n); }).join(""); });
    if (P.placed) P.weapons.forEach(function (w) { h += '<b class="r obj">' + esc(w.n) + "</b>" + P.rooms.map(function (r) { return cell("o:" + w.id + r.id, w.n + "在" + r.n); }).join(""); });
    if (P.spare) h += '<b class="r">空' + esc(P.place.n) + "</b>" + P.rooms.map(function (r) { return cell("e:" + r.id, r.n + "是空的"); }).join("");
    h += '<b class="r hot">案發地點</b>' + P.rooms.map(function (r) { return cell("r:" + r.id, "案發地點是" + r.n); }).join("") + "</div>";
    h += '<p class="muted small-t">相鄰的' + esc(P.place.n) + "：" + P.edges.map(function (e) { return esc(by(P.rooms, e[0])) + "—" + esc(by(P.rooms, e[1])); }).join("、") + "</p>";
    h += '<h3 class="my-h">兇手與動機</h3><div class="my-pairs">' + P.people.map(function (p) {
      return '<b class="r">' + esc(p.n) + "</b>" + p.m.map(function (m) { var n = by(P.motives, m); return '<span class="my-pair">' + cell("m:" + p.id + m, p.n + "因" + n) + "<i>" + esc(n) + "</i></span>"; }).join("");
    }).join("") + "</div>";
    h += '<h3 class="my-h">使用的物件</h3><div class="my-objs" style="--k:' + P.weapons.length + '">' + P.weapons.map(function (w) { return '<span class="my-pair">' + cell("w:" + w.id, w.n) + "<i>" + esc(w.n) + "</i></span>"; }).join("") + "</div>";
    if (P.helper) h += '<h3 class="my-h">共犯</h3><div class="my-objs" style="--k:' + (P.people.length + 1) + '">' + helpers(P).map(function (p) { return '<span class="my-pair">' + cell("h:" + p.id, p.id === NONE ? "沒有共犯" : "共犯是" + p.n) + "<i>" + esc(p.n) + "</i></span>"; }).join("") + "</div>";
    return h + '<p class="muted small-t">點一下是 ✗（排除），再點一下是 ○（確定）。筆記只有你看得到。</p>' + btn("clear", "清除全部筆記", null, "ghost small");
  }

  // ── 檔案：地圖與人物，把自己手上的線索照對象整理；圖上只有自己標 ○ 的內容 ──
  var NONE = "none";
  function helpers(P) { return [{ id: NONE, n: "沒有" }].concat(P.people); }
  function known(P) { return P.kind === "mytrade" ? P.ex.clues : P.mine ? P.mine.clues.map(function (c) { return { id: c.offerId, topic: c.topic, text: c.text, cost: c.cost, subjects: c.subjects, held: true }; }) : []; }
  function panel(P) { // 選到的對象：公開資料，加上提到它的線索
    var i = look.split(":"), list = known(P).filter(function (c) { return c.subjects.indexOf(look) >= 0; }), h = '<div class="card my-file" id="my-file"><b>' + esc(subj(P, look)) + "</b>";
    if (i[0] === "room") h += '<p class="muted small-t">隔壁是' + P.edges.filter(function (e) { return e.indexOf(i[1]) >= 0; }).map(function (e) { return esc(by(P.rooms, e[0] === i[1] ? e[1] : e[0])); }).join("、") + "。</p>";
    if (i[0] === "person") {
      var me = P.people.filter(function (p) { return p.id === i[1]; })[0];
      h += '<p class="muted small-t">如果是兇手，動機只可能是' + me.m.map(function (m) { return esc(by(P.motives, m)); }).join("或") + "。" + (P.helper ? "<br>有相同動機的人：" + me.m.map(function (m) { return P.people.filter(function (p) { return p !== me && p.m.indexOf(m) >= 0; }).map(function (p) { return esc(p.n) + "（" + esc(by(P.motives, m)) + "）"; }).join("、"); }).filter(Boolean).join("、") + "。" : "") + "</p>";
    }
    if (i[0] === "accomplice") h += '<p class="muted small-t">可能有一名，也可能沒有。有的話，他和兇手有同一個動機，而且就在案發地點的隔壁' + esc(P.place.n) + "。</p>";
    h += '<p class="small-t">你手上提到「' + esc(subj(P, look)) + "」的線索：" + (list.length ? list.length + " 張" : "還沒有") + "</p>";
    return h + (list.length ? '<ul class="my-got">' + list.map(function (c) { return row(P, c); }).join("") + "</ul>" : "") + "</div>";
  }
  function fileTab(P) {
    var kind = look.split(":")[0], sure = function (k) { return notes[k] === "o"; };
    var h = '<h3 class="my-h">地圖</h3><div class="my-map ' + P.theme + '" style="--n:' + P.rooms.length + '">' + (P.theme === "manor" ? '<svg class="top" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true"><path d="M2 46 52 8h296l50 38z"/><path d="M92 8V1h18v7M290 8V1h18v7"/></svg>' : "") + '<div class="rooms">' + P.rooms.map(function (r, i) {
      var who = P.people.filter(function (p) { return sure("p:" + p.id + r.id); }), what = P.weapons.filter(function (w) { return sure("o:" + w.id + r.id); }), hot = sure("r:" + r.id), k = "room:" + r.id;
      var link = i && P.edges.some(function (e) { return e.indexOf(r.id) >= 0 && e.indexOf(P.rooms[i - 1].id) >= 0; });
      return (i ? '<i class="' + (link ? "door" : "wall") + '"></i>' : "") + '<button class="my-room' + (look === k ? " on" : "") + (hot ? " hot" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '">' + glyph(r.id) + "<b>" + esc(r.n) + "</b>" + (hot ? "<em>案發<wbr>地點</em>" : "") + who.map(function (p) { return "<span>" + esc(p.n) + "</span>"; }).join("") + what.map(function (w) { return '<span class="ob">' + esc(w.n) + "</span>"; }).join("") + (P.spare && sure("e:" + r.id) ? '<span class="no">沒有人</span>' : "") + "</button>";
    }).join("") + '</div></div><p class="muted small-t">點一下' + esc(P.place.n) + "，看提到它的線索。在筆記裡標 ○ 的人和物件，會出現在圖上。</p>" + (kind === "room" ? panel(P) : "");
    h += '<h3 class="my-h">人物</h3><div class="my-cast">' + P.people.map(function (p) {
      var k = "person:" + p.id, at = P.rooms.filter(function (r) { return sure("p:" + p.id + r.id); })[0];
      return '<button class="my-offer' + (look === k ? " on" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '">' + glyph(p.id) + "<b>" + esc(p.n) + "</b><small>" + p.m.map(function (m) { return esc(by(P.motives, m)); }).join("或") + (at ? "・在" + esc(at.n) : "") + "</small></button>";
    }).join("") + "</div>" + (kind === "person" ? panel(P) : "");
    h += '<h3 class="my-h">物件' + (P.helper ? "與共犯" : "") + '</h3><div class="seg my-subj">' + P.weapons.map(function (w) { return lookBtn("object:" + w.id, w.n); }).join("") + "</div>" + (P.helper ? '<div class="seg my-subj">' + lookBtn(ANY, "共犯") + "</div>" : "");
    return h + (kind === "object" || kind === "accomplice" ? panel(P) : "");
  }
  function lookBtn(k, n) { return '<button data-a="x.look" data-v="' + k + '" class="' + (look === k ? "on" : "") + '">' + esc(n) + "</button>"; }

  // ── 線索 ──
  function cluesTab(P) {
    var m = P.mine, h = "", left = P.offers.filter(function (o) { return m.got.indexOf(o.offerId) < 0; });
    if (left.length) {
      h += '<h3 class="my-h">還沒取得（' + left.length + '）</h3><div class="my-offers">' + left.map(function (o) {
        var on = pick === o.offerId;
        return '<button class="my-offer' + (on ? " on" : "") + '" data-a="x.offer" data-v="' + o.offerId + '"' + (o.cost > m.left ? " disabled" : "") + ">" + ic(o.topic) + "<b>" + TOPIC[o.topic][0] + "</b><small>" + (on ? "再按一次取得" : "線索 " + num(o.offerId) + "・費用&nbsp;" + o.cost) + "</small></button>";
      }).join("") + "</div>";
    }
    h += '<h3 class="my-h">已取得（' + m.clues.length + "）</h3>";
    if (!m.clues.length) return h + '<p class="muted">先選一張線索。取得前只看得到種類和費用。</p>';
    return h + '<ul class="my-got">' + m.clues.slice().reverse().map(function (c) { return "<li>" + ic(c.topic) + "<span><small>線索 " + num(c.offerId) + "・" + TOPIC[c.topic][0] + "・費用 " + c.cost + "</small>" + esc(c.text) + "</span></li>"; }).join("") + "</ul>";
  }
  function rulesTab(P) { return "<p>" + btn("tour", "再看一次操作教學", "1", "") + '</p><ul class="my-rules">' + P.rules.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>"; }

  // ── 指控 ──
  function say(P, who, why, where, what, helper) { return esc(by(P.people, who)) + "因" + esc(by(P.motives, why)) + "，在" + esc(by(P.rooms, where)) + "使用了" + keep(by(P.weapons, what)) + (P.helper ? (helper === NONE ? "，沒有共犯" : "，共犯是" + esc(by(P.people, helper))) : "") + "。"; }
  // 公開規則：共犯和兇手有同一個動機，所以只列得出來的人
  function partners(P) { return [{ id: NONE, n: "沒有共犯" }].concat(P.people.filter(function (p) { return p.id !== sel.who && p.m.indexOf(sel.why) >= 0; })); }
  function choices(k, list) { return '<div class="seg wrap">' + list.map(function (x) { return '<button data-a="x.sel" data-v="' + k + ":" + esc(x.id) + '" class="' + (sel[k] === x.id ? "on" : "") + '">' + esc(x.n) + "</button>"; }).join("") + "</div>"; }
  function accuseForm(P) {
    // 標出下一個要選的項目：表單比較長，捲下去看不到最上面的提示
    var next = ["who", "why", "what", "where"].concat(P.helper ? ["helper"] : []).filter(function (k) { return !sel[k]; })[0], lab = function (k, t) { return '<div class="small-t' + (k === next ? " my-next" : "") + '">' + t + (k === next ? "：選一個" : "") + "</div>"; };
    var p = P.people.filter(function (x) { return x.id === sel.who; })[0], full = sel.who && sel.why && sel.what && sel.where && (!P.helper || sel.helper);
    var h = '<div class="card my-acc"><b>提出指控</b><div class="muted small-t">' + (P.helper ? "五" : "四") + '項都要對才算破案，錯了不會告訴你哪一項錯。' + (P.kind === "mytrade" ? "指控錯誤要公開自己的一張線索，並失去下一次詢問。" : "指控錯誤會降一級評級。") + '</div>';
    h += lab("who", "兇手") + choices("who", P.people);
    h += lab("why", "動機") + (p ? choices("why", p.m.map(function (m) { return { id: m, n: by(P.motives, m) }; })) : '<p class="muted small-t">先選兇手</p>');
    h += lab("what", "物件") + choices("what", P.weapons) + lab("where", "案發地點") + choices("where", P.rooms);
    if (P.helper) h += lab("helper", "共犯") + (sel.who && sel.why ? choices("helper", partners(P)) : '<p class="muted small-t">先選兇手和動機</p>');
    if (full) h += '<p class="my-say">' + say(P, sel.who, sel.why, sel.where, sel.what, sel.helper) + "</p>";
    return h + '<div class="row">' + btn("ask", "再想想", "", "") + btn("accuse", "確定指控", null, "primary", !full) + "</div></div>";
  }

  // ── 其他人的進度、查完之後 ──
  function others(P) {
    var list = P.order.filter(function (id) { return id !== S().me; });
    if (!list.length) return "";
    return '<div class="my-who">' + list.map(function (id) {
      var x = P.prog[id], p = S().players.filter(function (q) { return q.id === id; })[0] || {};
      return "<span>" + U().N(id) + "<small>" + (x.done === "-" ? "看了解答" : x.done ? "破案，評級 " + x.done : (p.left ? "已離開" : p.connected === false ? "離線" : "線索 " + x.n + " 條") + (x.wrong ? "，失敗 " + x.wrong + " 次" : "")) + "</small></span>";
    }).join("") + "</div>";
  }
  function ending(P) {
    var f = P.final, solo = P.order.length === 1;
    return (P.win ? '<div class="trophy">' + U().GI("trophy") + "</div>" : "") + '<div class="head">' + (!P.win ? (solo ? "這個案件的解答" : esc(f.none)) : solo ? "破案了！" + esc(f.big) : esc(f.winners.join("、")) + " 獲勝！") + "</div>" +
      '<div class="ranklist">' + f.rank.map(function (r, i) { return "<div><span>" + (solo ? "" : i + 1 + ". ") + esc(r.name) + '<small class="rk-note">' + esc(r.note) + "</small></span><b>" + esc(r.score) + "</b></div>"; }).join("") + "</div>";
  }
  function solution(P) {
    var a = P.answer, t = a.truth, h = '<div class="card my-sol"><b>真相</b><p class="my-say">' + say(P, t.culpritId, t.motiveId, t.crimeRoomId, t.weaponId, t.accompliceId) + "</p>";
    h += '<p class="muted small-t">調查時點：' + P.people.map(function (p) { return esc(p.n) + "在" + esc(by(P.rooms, a.at[p.id])); }).join("、") + "。" + (a.put ? "<br>物件：" + P.weapons.map(function (w) { return esc(w.n) + "在" + esc(by(P.rooms, a.put[w.id])); }).join("、") + "。" : "") + (P.spare ? "<br>空的" + esc(P.place.n) + "是" + P.rooms.filter(function (r) { return !P.people.some(function (p) { return a.at[p.id] === r.id; }); }).map(function (r) { return esc(r.n); }).join("") + "。" : "") + "</p></div>";
    h += '<details class="card"><summary>推理過程</summary><ol class="my-steps">' + a.steps.map(function (s) { return "<li><b>" + esc(s.c) + "</b><small>" + s.b.map(esc).join("<br>") + "</small></li>"; }).join("") + "</ol></details>";
    return h + '<details class="card"><summary>全部線索</summary><ol class="my-rules">' + a.all.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></details>";
  }

  // ═════════ 現在要做什麼（和演化論、風聲同一種提示列）＋ 第一次玩的操作教學 ═════════
  // 只教操作；進度只看「拿了幾張、自己有沒有記筆記」，不會透露該懷疑誰
  var tour = 0, redo = false, freshNoted = "";
  var LABEL = { go: "輪到你", may: "可以回應", wait: "先等一下" };
  function nowBar(o) { // o.go＝右邊的捷徑按鈕 [動作, 文字, 值]；o.clock＝顯示倒數
    var s = S(), end = o.clock ? s.timerEndsAt : 0, left = end ? Math.max(0, Math.ceil((end - U().now()) / 1000)) : 0, all = end ? Math.max(1, end - (s.timerStartsAt || s.now)) : 1, think = s.botTime && o.st === "wait" && !!end;
    return '<section class="tb-now st-' + o.st + '" role="status" aria-live="polite"' + (end && !think ? ' data-low="' + end + '"' : "") + '><div class="tb-rail"><b class="tb-st">' + (o.tag || LABEL[o.st]) + "</b>" + o.rail.map(function (r, i) { return '<span class="' + (i === o.i ? "on" : i < o.i ? "ok" : "") + '">' + r + "</span>"; }).join("<i></i>") + '</div><div class="tb-say"><div><h2>' + o.title + "</h2>" + (o.sub ? "<p>" + o.sub + "</p>" : "") + "</div>" +
      (think ? '<div class="tb-clock think"><span>思考中</span><i></i><i></i><i></i></div>' : end ? '<div class="tb-clock" role="timer" aria-label="剩餘秒數"><b data-left="' + end + '">' + left + "</b><small>秒</small></div>" : o.go ? '<button class="my-jump" data-a="x.' + o.go[0] + '" data-v="' + o.go[2] + '">' + o.go[1] + "</button>" : "") + "</div>" +
      (think ? '<div class="tb-bar think"><i></i></div>' : end ? '<div class="tb-bar"><i data-ends="' + end + '" data-total="' + all + '" style="width:' + Math.max(0, Math.min(100, (end - U().now()) / all * 100)) + '%"></i></div>' : "") + "</section>";
  }
  function noted() { for (var k in notes) return true; return false; }
  // 自己的筆記裡，每一項都標了 ○
  function settled(P) { var has = function (c) { return Object.keys(notes).some(function (k) { return k.charAt(0) === c && k.charAt(1) === ":" && notes[k] === "o"; }); }; return has("r") && has("w") && has("m") && (!P.helper || has("h")); }
  function items(P) { return P.helper ? "五" : "四"; }
  function accuseGuide(P) {
    var need = [["who", "選兇手"], ["why", "選動機"], ["what", "選使用的物件"], ["where", "選案發地點"]].concat(P.helper ? [["helper", "選共犯，或選沒有共犯"]] : []), next = need.filter(function (x) { return !sel[x[0]]; });
    return { st: "go", tag: "提出指控", title: next.length ? next[0][1] : "確認下面那句話，沒問題就送出", sub: next.length ? "已選 " + (need.length - next.length) + " 項，共 " + need.length + " 項" : "還想再查，就按「再想想」。" };
  }
  function soloGuide(P) {
    var m = P.mine, spent = P.budget - m.left, o = P.offers.filter(function (x) { return x.offerId === pick; })[0], left = P.offers.length - m.got.length, g;
    var money = spent > P.target ? "已經超過目標花費，評級會低一點，但還可以繼續查。" : "已花費 " + spent + "，目標是 " + P.target + " 以內。";
    if (ask === "accuse") g = accuseGuide(P), g.i = 3;
    else if (redo) g = { st: "may", tag: "指控不正確", title: "回頭檢查線索和筆記", sub: "不會告訴你錯在哪一項。找到問題，再指控一次。", i: 1, go: tab === "note" ? null : ["tab", "看筆記", "note"] };
    else if (settled(P)) g = { st: "go", title: "筆記都有答案了，可以提出指控", sub: items(P) + "項都要對才算破案，送出前再核對一次。", i: 3 };
    else if (tab === "note") g = { st: "may", title: noted() ? "繼續整理筆記" : "把線索記到格子裡", sub: "點一下是 ✗ 排除，再點一下是 ○ 確定。", i: 1 };
    else if (tab === "file") g = { st: "may", title: "對照地圖和人物", sub: "點房間、人物或物件，看手上哪些線索提到它。", i: 2 };
    else if (o) g = { st: "go", tag: "下一步", title: "再點一次，就取得線索 " + num(o.offerId), sub: "費用 " + o.cost + "。不想拿這張，就點別張。", i: 0 };
    else if (!m.got.length) g = { st: "may", title: "先取得一張線索", sub: "點一張線索，再點一次就取得。", i: 0, go: tab === "clue" ? null : ["tab", "看線索", "clue"] };
    else if (!noted()) g = { st: "may", title: "把線索記到筆記", sub: "記下確定的和可以排除的，再決定要不要拿下一張。", i: 1, go: ["tab", "開筆記", "note"] };
    else g = { st: "may", title: left ? "取得下一張線索，或對照檔案" : "線索都到手了，開始推理", sub: left ? money : "全部線索合起來，一定推得出答案。", i: left ? 0 : 2, go: ["tab", "看檔案", "file"] };
    if (!g.tag) g.tag = "下一步";
    g.rail = ["線索", "筆記", "檔案", "指控"];
    return nowBar(g);
  }
  // 輪到別人時，可以先做的事
  function meanwhile(P) {
    var x = P.ex, f = P.fresh.join();
    if (x.skip[S().me]) return "你剛才指控錯誤，下一次輪到你會跳過。先重新整理筆記。";
    if (f && f !== freshNoted) return "你有新線索，趁現在記到筆記。";
    return noted() ? "趁現在到「檔案」對照線索。想通了，隨時可以指控。" : "趁現在把手上的線索記到筆記。";
  }
  function tradeGuide(P) {
    var x = P.ex, me = S().me, mine = x.turn === me, who = mine ? "" : U().N(x.turn), g, n = picks.length, many = P.asks > 1, wait = function (t, sub) { return { st: "wait", title: t, sub: sub || meanwhile(P) }; };
    if (!P.inGame) g = wait("你這一局在旁邊看", "下一局就可以一起玩。");
    else if (ask === "accuse") g = accuseGuide(P);
    else if (x.step === "ask") g = !mine ? wait(who + " 正在想要問什麼") : n >= P.asks ? { st: "go", title: "可以送出詢問了", sub: "按最下面的按鈕。想換對象，就點別的。" } :
      { st: "go", title: !many ? "選一個對象來問" : n ? "再選一個對象" : "選兩個對象來問", sub: many ? "別人可以拿出提到其中一個的線索，張數不限；完全沒有人提供時，抽 " + P.drawNone + " 張。" : "別人可以拿出提到它的線索，和你交換。" };
    else if (x.step === "offer") g = mine ? wait("等大家決定要不要給你線索") : x.answered.indexOf(me) >= 0 ? wait(x.myOffer && x.myOffer.length ? "已經拿出線索 " + x.myOffer.map(num).join("、") + "，等 " + who + " 決定" : "這次不提供，等其他人回應") :
      !x.canOffer.length ? wait("你手上沒有他需要的線索", "過幾秒會自動回應，其他人不會知道。") :
      n ? { st: "may", title: "按最下面的按鈕拿出來", sub: "對方只看得到" + (many ? "總" : "") + "點數。" + (many ? "可以再多選幾張。" : "想換一張，就點別張。") } :
      { st: "may", title: "要不要拿線索和 " + who + " 換？", sub: "要和" + asked(P, "或") + "有關。成交的話，你會換到" + (many ? "總" : "") + "點數相同以上的新線索。" };
    else {
      var cur = x.offers.filter(function (o) { return o.from === pick; })[0], gap = cur ? cur.cost - cost(P, paid(cur.from)) : 0;
      g = !mine ? wait(who + " 正在選要和誰交換") : !cur ? { st: "go", title: "選要和誰換", sub: "現在只看得到點數。" + (many ? "可以同時和好幾個人換。" : "") } :
        gap > 0 ? { st: "go", title: "選要付給 " + U().N(cur.from) + " 的線索", sub: "還差 " + gap + " 點。付出去的內容，你還是看得到。" } : { st: "go", title: "可以交換了", sub: many && x.offers.length > 1 ? "按最下面的按鈕，或再選一個人一起換。" : "按最下面的按鈕。" };
    }
    g.rail = ["詢問", "回應", "交換"]; g.i = { ask: 0, offer: 1, choose: 2 }[x.step]; g.clock = true;
    return nowBar(g);
  }

  // ── 操作教學：四個步驟，畫面跟著切換、框出位置；看過或跳過就不再自動出現 ──
  var SEEN = "mk_my_tour", seen = null;
  function seenTour(k, set) {
    if (!seen) { try { seen = JSON.parse(localStorage.getItem(SEEN) || "{}") || {}; } catch (e) { seen = {}; } }
    if (set) { seen[k] = 1; try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) {} }
    return !!seen[k];
  }
  var NOTE_TIP = "點格子做記號：✗ 是排除，○ 是確定。系統不會自動幫你排除，筆記也只有你看得到。";
  function tourSteps(P) {
    var again = "這個教學之後可以在「規則」頁再看一次。";
    return P.kind === "mytrade" ? [
      ["看最上面這一格", "這裡會寫現在輪到誰、你要做什麼，黃色就是輪到你。要按的按鈕都在最下面。教學時倒數照常進行，急的話可以先跳過。", "clue", ".tb-now"],
      ["輪流問，互相換", "輪到你時，問" + (P.asks > 1 ? "兩" : "一") + "個對象。別人拿出線索，你用點數相同以上的線索換；換之前只看得到點數。", "clue", ".my-who"],
      ["換到就記筆記", NOTE_TIP + "「檔案」會照人物和房間整理你的線索。", "note", ".my-tbl"],
      ["想通了就指控", "任何時候都可以按「提出指控」，第一個" + items(P) + "項全對的人贏。說錯要公開自己的一張線索，並停一次詢問。" + again, "clue", ".my-acc-go"],
    ] : [
      ["取得線索", "點一張線索，再點一次就取得。取得前只看得到種類和費用；花費越少，評級越高。", "clue", ".my-offers"],
      ["記在筆記", NOTE_TIP, "note", ".my-tbl"],
      ["對照檔案", "點房間、人物或物件，會列出手上提到它的線索。筆記標 ○ 的人和物件，會出現在地圖上。", "file", ".my-map"],
      ["提出指控", "想通了就按「提出指控」，" + items(P) + "項都要對。說錯會降一級評級，也不會告訴你錯在哪裡。" + again, "clue", ".my-acc-go"],
    ];
  }
  function tourCard(P) {
    if (!tour) return "";
    var all = tourSteps(P), t = all[tour - 1], last = tour === all.length;
    return '<section class="my-tour" aria-label="操作教學"><b><i>' + tour + "／" + all.length + "</i>" + t[0] + "</b><p>" + t[1] + '</p><div class="row">' + (last ? "" : btn("tour", "跳過教學", "end", "")) + btn("tour", last ? "開始玩" : "下一步", last ? "end" : String(tour + 1), "primary") + "</div></section>";
  }
  function root(P) { return '<div class="mys' + (tour ? " tour-" + (P.kind === "mytrade" ? "t" : "s") + tour : "") + '">'; }
  function goTour(P, v) {
    ask = ""; look = ""; pick = P.kind === "mytrade" ? pick : "";
    if (v === "end") { tour = 0; tab = "clue"; seenTour(P.kind, true); setTimeout(function () { window.scrollTo(0, 0); }, 0); return; }
    tour = Number(v) || 1; tab = tourSteps(P)[tour - 1][2];
    reveal(P);
  }
  // 捲到框出來的地方，讓教學卡片和它同時看得到；本來就看得到的話停在最上面
  function reveal(P) {
    setTimeout(function () {
      if (!tour) return;
      var el = document.querySelector(".mys " + tourSteps(P)[tour - 1][3]), c = document.querySelector(".mys .my-tour"); if (!el || !c) return;
      var y = el.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo(0, tour === 1 && y < window.innerHeight - 170 ? 0 : Math.max(0, y - c.offsetHeight - 28));
    }, 30);
  }

  // ═════════ 交換線索 ═════════
  var ANY = "accomplice:any";
  function keyOf(s) { return s.kind + ":" + s.id; }
  function asked(P, w) { return P.ex.subjects.map(function (s) { return "「" + esc(subj(P, keyOf(s))) + "」"; }).join(w); }
  function cost(P, ids) { return ids.reduce(function (n, id) { return n + card(P, id).cost; }, 0); }
  function paid(id) { return Object.keys(pay[id] || {}); }
  function subj(P, k) { var i = k.split(":"); if (i[0] === "accomplice") return "共犯"; return by(i[0] === "person" ? P.people : i[0] === "room" ? P.rooms : P.weapons, i[1]); }
  function seats(P) {
    var x = P.ex;
    return '<div class="my-who tr">' + x.order.map(function (id) {
      var p = S().players.filter(function (q) { return q.id === id; })[0], off = p && p.left ? "已離開，電腦代打" : p && p.connected === false ? "離線" : "";
      return '<span class="' + (x.turn === id && x.step !== "over" ? "on" : "") + '">' + (id === S().me ? "<b>你</b>" : U().N(id)) + "<small>" + (off || "線索 " + x.counts[id] + " 張") + (x.wrong[id] ? "・失敗 " + x.wrong[id] : "") + (x.skip[id] ? "・停一次" : "") + "</small></span>";
    }).join("") + "</div>";
  }
  function points(n) { return '<em class="my-pt">' + n + " 點</em>"; }
  function row(P, c, o) { // 一張線索；o.act 有值時是可以選的按鈕
    o = o || {};
    var fresh = (P.fresh || []).indexOf(c.id) >= 0, inner = ic(c.topic) + '<span class="tx"><small>線索 ' + num(c.id) + "・" + TOPIC[c.topic][0] + (fresh ? ' <b class="my-new">新</b>' : "") + (c.open ? "・已公開" : !c.held && !o.act ? "・已換出" : "") + (o.note ? "・" + o.note : "") + "</small>" + esc(c.text) + "</span>" + (P.kind === "mytrade" ? points(c.cost) : '<em class="my-pt">費用 ' + c.cost + "</em>");
    return o.act ? '<button class="my-row' + (o.on ? " on" : "") + '" data-a="x.' + o.act + '" data-v="' + c.id + '" aria-pressed="' + !!o.on + '"' + (o.dis ? " disabled" : "") + ">" + inner + "</button>" : '<li class="my-row' + (c.held && !c.open ? "" : " dim") + '">' + inner + "</li>";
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
      bar = btn("askgo", left ? (P.asks === 1 ? "先選一個對象" : left === 2 ? "先選兩個對象" : "再選一個對象") : "詢問" + picks.map(function (k) { return "「" + esc(subj(P, k)) + "」"; }).join("和"), null, "primary", left > 0);
      return h + "<p>" + btn("draw", x.archive ? "不問，抽一張（檔案櫃剩 " + x.archive + " 張）" : "檔案櫃空了，這次跳過", null, "ghost small") + "</p></div>";
    }
    if (x.step === "offer") {
      if (mine || x.answered.indexOf(me) >= 0 || !x.canOffer.length) return "";
      var many = P.asks > 1;
      h += '<div class="card my-do"><b>你有這些線索提到' + asked(P, "或") + '</b><div class="my-pick">' + x.canOffer.map(function (id) { return row(P, card(P, id), { act: "offpick", on: picks.indexOf(id) >= 0 }); }).join("") + "</div>";
      bar = btn("offno", "這次不提供", null, "") + btn("offgo", !picks.length ? "選要拿出的線索" : many ? "拿出 " + picks.length + " 張（" + cost(P, picks) + " 點）" : "拿出這張", null, "primary", !picks.length);
      return h + "</div>";
    }
    if (x.step === "choose") {
      if (!mine) return "";
      var cur = x.offers.filter(function (o) { return o.from === pick; })[0];
      var on = x.offers.filter(function (o) { return paid(o.from).length; }), short = on.filter(function (o) { return cost(P, paid(o.from)) < o.cost; })[0];
      h += '<div class="card my-do"><b>他們拿出和' + asked(P, "或") + "有關的線索" + '</b><div class="seg my-subj">' + x.offers.map(function (o) { var full = paid(o.from).length && cost(P, paid(o.from)) >= o.cost; return '<button data-a="x.from" data-v="' + esc(o.from) + '" class="' + (pick === o.from ? "on" : "") + '">' + (full ? "✓ " : "") + U().N(o.from) + " " + points(o.cost) + "</button>"; }).join("") + "</div>";
      if (cur) {
        var used = {}, sum = cost(P, paid(cur.from));
        x.offers.forEach(function (o) { if (o.from !== cur.from) paid(o.from).forEach(function (id) { used[id] = o.from; }); });
        var can = cost(P, cur.payable.filter(function (id) { return !used[id]; }));
        h += '<p class="small-t">選要給 ' + U().N(cur.from) + " 的線索，合計至少 " + cur.cost + " 點" + (sum ? "（已選 " + sum + " 點）" : "") + "</p>" + (can < cur.cost ? '<p class="muted">你手上他沒看過的線索，點數不夠換這一份。</p>' : "") + '<div class="my-pick">' + cur.payable.map(function (id) { return row(P, card(P, id), { act: "pay", on: pay[cur.from] && pay[cur.from][id], dis: used[id], note: used[id] ? "要付給 " + U().N(used[id]) : "" }); }).join("") + "</div>";
      }
      bar = btn("swapno", x.archive ? "不換，抽一張" : "不換", null, "") + btn("swapgo", !on.length ? (cur ? "選要付的線索" : "先選一個人") : short ? (on.length > 1 ? U().N(short.from) + " " : "") + "還差 " + (short.cost - cost(P, paid(short.from))) + " 點" : on.length > 1 ? "和 " + on.length + " 人交換" : "用 " + cost(P, paid(on[0].from)) + " 點交換", null, "primary", !on.length || !!short);
      return h + "</div>";
    }
    return "";
  }
  function tabs(list) { return '<div class="seg my-tabs" role="tablist">' + list.map(function (t) { return '<button role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? "on" : "") + '" data-a="x.tab" data-v="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>"; }
  // 各自調查的限時：共用的倒數只顯示秒數，這裡自己顯示幾分幾秒
  function remain(end) { var n = Math.max(0, Math.ceil((Number(end) - U().now()) / 1000)); return { n: n, t: (n >= 60 ? Math.floor(n / 60) + " 分 " : "") + (n % 60) + " 秒" }; }
  setInterval(function () {
    var e = document.querySelector(".mys [data-my-end]"); if (!e) return;
    var r = remain(e.getAttribute("data-my-end"));
    if (e.textContent !== r.t) { e.textContent = r.t; e.className = r.n <= 60 ? "low" : ""; }
  }, 500);
  V.mytrade = {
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
      if (ask === "giveup") return h + '<div class="card"><b>要結束這一局，公布解答嗎？</b><div class="muted small-t">所有人都會看到答案，這一局沒有人獲勝。</div><div class="row" style="margin-top:8px">' + btn("ask", "繼續玩", "", "") + btn("wrap", "公布解答", null, "bad") + "</div></div></div>";
      h += action(P);
      h += tabs([["clue", "線索 " + x.clues.length], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
      if (tab === "note") h += notesTab(P);
      else if (tab === "file") h += fileTab(P);
      else if (tab === "rule") h += rulesTab(P);
      else h += '<ul class="my-got">' + x.clues.slice().reverse().sort(function (a, b) { return (P.fresh.indexOf(b.id) >= 0) - (P.fresh.indexOf(a.id) >= 0); }).map(function (c) { return row(P, c); }).join("") + "</ul>";
      if (P.inGame) h += bar ? '<div class="row my-acc-go">' + btn("ask", "提出指控", "accuse", "") + '</div><div class="stick-bar my-bar">' + bar + "</div>" : '<div class="stick-bar my-acc-go">' + btn("ask", "提出指控", "accuse", "primary") + "</div>";
      return h + (s.hostId === s.me ? "<p>" + btn("ask", "大家都想不出來，公布解答", "giveup", "ghost small") + "</p>" : "") + "</div>";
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

  V.mystery = {
    reset: function () { noteKey = null; notes = {}; tab = "clue"; pick = ""; sel = {}; ask = ""; key = ""; stage = ""; look = ""; picks = []; pay = {}; stepKey = ""; },
    view: function (P) {
      load(P);
      var now = P.caseId + P.step + (P.mine ? P.mine.done : ""); // 破案、結算時捲回最上面，先看到評級
      if (now !== stage) { if (stage.indexOf(P.caseId) === 0) setTimeout(function () { window.scrollTo(0, 0); }, 0); stage = now; }
      if (P.step === "over" || (P.mine && P.mine.done)) tour = 0;
      var m = P.mine, s = S(), h = root(P);
      if (P.step === "over") return h + ending(P) + solution(P) + "</div>";
      if (!m) return h + '<div class="head">大家正在調查</div>' + others(P) + "</div>";
      var k = m.wrong + "|" + m.done;
      if (k !== key) { if (key && m.wrong > Number(key.split("|")[0]) && !m.done) U().toast("指控不正確，再查查看"), redo = true; key = k; ask = ""; }
      if (m.done) {
        h += '<div class="head">' + (m.done === "-" ? "這個案件的解答" : "破案了！評級 " + m.done) + '</div><p class="muted">其他人還在調查，先不要說出答案。</p>' + others(P);
        if (s.hostId === s.me) h += "<p>" + btn("wrap", "不等了，直接結算", null, "small") + "</p>";
        return h + solution(P) + "</div>";
      }
      h += soloGuide(P) + tourCard(P) + others(P);
      h += '<div class="my-stat"><span>已花費 <b>' + (P.budget - m.left) + "</b></span><span>目標 <b>" + P.target + "</b> 以內</span><span>指控失敗 <b>" + m.wrong + "</b></span>" + (P.limit && s.timerEndsAt ? '<span>剩下 <b data-my-end="' + s.timerEndsAt + '">' + remain(s.timerEndsAt).t + "</b></span>" : "") + "</div>";
      if (ask === "accuse") return h + accuseForm(P) + "</div>";
      if (ask === "giveup") return h + '<div class="card"><b>要直接看解答嗎？</b><div class="muted small-t">看了解答，這個案件就算沒有破案。</div><div class="row" style="margin-top:8px">' + btn("ask", "繼續調查", "", "") + btn("giveup", "看解答", null, "bad") + "</div></div></div>";
      h += tabs([["clue", "線索"], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
      h += tab === "note" ? notesTab(P) : tab === "file" ? fileTab(P) : tab === "rule" ? rulesTab(P) : cluesTab(P);
      h += '<div class="stick-bar my-acc-go">' + btn("ask", "提出指控", "accuse", "primary") + "</div>";
      return h + '<p>' + btn("ask", "查不出來，看解答", "giveup", "ghost small") + "</p></div>";
    },
    click: function (a, v) {
      var P = S().party, m = P.mine;
      if (a === "tab") tab = v;
      else if (a === "tour") goTour(P, v);
      else if (a === "look") look = look === v ? "" : v;
      else if (a === "note") { notes[v] = { "": "x", x: "o", o: "" }[notes[v] || ""]; if (!notes[v]) delete notes[v]; redo = false; if (P.fresh) freshNoted = P.fresh.join(); save(); }
      else if (a === "clear") { notes = {}; save(); }
      else if (a === "offer") { if (pick === v) { pick = ""; redo = false; return U().send("buy", { offer: v }); } pick = v; }
      else if (a === "ask") ask = v;
      else if (a === "sel") { var i = v.indexOf(":"), k = v.slice(0, i); sel[k] = v.slice(i + 1); if (k === "who" && sel.why) { var p = P.people.filter(function (x) { return x.id === sel.who; })[0]; if (p.m.indexOf(sel.why) < 0) sel.why = ""; }
        if (sel.helper && !partners(P).some(function (x) { return x.id === sel.helper; })) sel.helper = ""; }
      else if (a === "accuse") return U().send("accuse", { who: sel.who, why: sel.why, what: sel.what, where: sel.where, helper: sel.helper || "" });
      else if (a === "giveup" || a === "wrap") return U().send(a);
      U().render();
    },
  };
})();
