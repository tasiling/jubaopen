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
    noteKey = k; notes = {}; tab = "clue"; pick = ""; sel = {}; ask = ""; look = ""; picks = []; pay = {}; stepKey = "";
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
        return '<button class="my-offer' + (on ? " on" : "") + '" data-a="x.offer" data-v="' + o.offerId + '"' + (o.cost > m.left ? " disabled" : "") + ">" + ic(o.topic) + "<b>" + TOPIC[o.topic][0] + "</b><small>" + (on ? "再按一次取得" : "線索 " + num(o.offerId) + "・費用 " + o.cost) + "</small></button>";
      }).join("") + "</div>";
    }
    h += '<h3 class="my-h">已取得（' + m.clues.length + "）</h3>";
    if (!m.clues.length) return h + '<p class="muted">先選一張線索。取得前只看得到種類和費用。</p>';
    return h + '<ul class="my-got">' + m.clues.slice().reverse().map(function (c) { return "<li>" + ic(c.topic) + "<span><small>線索 " + num(c.offerId) + "・" + TOPIC[c.topic][0] + "・費用 " + c.cost + "</small>" + esc(c.text) + "</span></li>"; }).join("") + "</ul>";
  }
  function rulesTab(P) { return '<ul class="my-rules">' + P.rules.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>"; }

  // ── 指控 ──
  function say(P, who, why, where, what, helper) { return esc(by(P.people, who)) + "因" + esc(by(P.motives, why)) + "，在" + esc(by(P.rooms, where)) + "使用了" + keep(by(P.weapons, what)) + (P.helper ? (helper === NONE ? "，沒有共犯" : "，共犯是" + esc(by(P.people, helper))) : "") + "。"; }
  // 公開規則：共犯和兇手有同一個動機，所以只列得出來的人
  function partners(P) { return [{ id: NONE, n: "沒有共犯" }].concat(P.people.filter(function (p) { return p.id !== sel.who && p.m.indexOf(sel.why) >= 0; })); }
  function choices(k, list) { return '<div class="seg wrap">' + list.map(function (x) { return '<button data-a="x.sel" data-v="' + k + ":" + esc(x.id) + '" class="' + (sel[k] === x.id ? "on" : "") + '">' + esc(x.n) + "</button>"; }).join("") + "</div>"; }
  function accuseForm(P) {
    var p = P.people.filter(function (x) { return x.id === sel.who; })[0], full = sel.who && sel.why && sel.what && sel.where && (!P.helper || sel.helper);
    var h = '<div class="card my-acc"><b>提出指控</b><div class="muted small-t">' + (P.helper ? "五" : "四") + '項都要對才算破案，錯了不會告訴你哪一項錯。' + (P.kind === "mytrade" ? "指控錯誤要公開自己的一張線索，並失去下一次詢問。" : "指控錯誤會降一級評級。") + '</div>';
    h += '<div class="small-t">兇手</div>' + choices("who", P.people);
    h += '<div class="small-t">動機</div>' + (p ? choices("why", p.m.map(function (m) { return { id: m, n: by(P.motives, m) }; })) : '<p class="muted small-t">先選兇手</p>');
    h += '<div class="small-t">物件</div>' + choices("what", P.weapons) + '<div class="small-t">案發地點</div>' + choices("where", P.rooms);
    if (P.helper) h += '<div class="small-t">共犯</div>' + (sel.who && sel.why ? choices("helper", partners(P)) : '<p class="muted small-t">先選兇手和動機</p>');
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

  // ═════════ 交換線索 ═════════
  function nm(P, id) { return id === S().me ? "你" : U().N(id); }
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
    if (!P.inGame) return '<p class="muted">你這一局在旁邊看。</p>';
    if (x.step === "ask") {
      if (!mine) return "";
      h += '<div class="card my-do"><p class="muted small-t">' + (P.asks > 1 ? "選兩個對象。其他人可以拿出提到其中一個的線索，張數不限，和你交換；完全沒有人提供時，你可以抽 " + P.drawNone + " 張。" : "選一個人物、" + esc(P.place.n) + (P.helper ? "、物件或共犯" : "或物件") + "。其他人可以拿出提到它的線索，和你交換。") + "</p>";
      [["person", P.people], ["room", P.rooms], ["object", P.weapons]].concat(P.helper ? [["accomplice", [{ id: "any", n: "共犯" }]]] : []).forEach(function (g) {
        h += '<div class="seg my-subj">' + g[1].map(function (o) { var k = g[0] + ":" + o.id; return '<button data-a="x.about" data-v="' + k + '" class="' + (picks.indexOf(k) >= 0 ? "on" : "") + '">' + esc(o.n) + "</button>"; }).join("") + "</div>";
      });
      var left = P.asks - picks.length;
      bar = btn("askgo", left ? (P.asks === 1 ? "先選一個對象" : left === 2 ? "先選兩個對象" : "再選一個對象") : "詢問" + picks.map(function (k) { return "「" + esc(subj(P, k)) + "」"; }).join("和"), null, "primary", left > 0);
      return h + "<p>" + btn("draw", x.archive ? "不問，抽一張（檔案櫃剩 " + x.archive + " 張）" : "檔案櫃空了，這次跳過", null, "ghost small") + "</p></div>";
    }
    if (x.step === "offer") {
      if (mine) return '<div class="card my-do"><b>等大家決定要不要給你線索…</b></div>';
      if (x.answered.indexOf(me) >= 0) return '<div class="card my-do"><b>' + (x.myOffer && x.myOffer.length ? "已經拿出線索 " + x.myOffer.map(num).join("、") + "，等 " + nm(P, x.turn) + " 決定" : "你選擇不提供") + "</b></div>";
      if (!x.canOffer.length) return '<div class="card my-do"><b>你手上沒有他還沒看過的相關線索</b><p class="muted small-t">過幾秒會自動回應，其他人不會知道。</p></div>';
      var many = P.asks > 1;
      h += '<div class="card my-do"><b>要拿' + (many ? "出" : "一張") + "和" + asked(P, "或") + "有關的線索來換嗎？</b><p class=\"muted small-t\">" + (many ? "可以拿好幾張。對方現在只看得到總點數。成交的話，你會換到總點數相同以上、你沒看過的線索。" : "對方現在只看得到點數。成交的話，你會換到相同點數以上、你沒看過的線索。") + '</p><div class="my-pick">' + x.canOffer.map(function (id) { return row(P, card(P, id), { act: "offpick", on: picks.indexOf(id) >= 0 }); }).join("") + "</div>";
      bar = btn("offno", "這次不提供", null, "") + btn("offgo", !picks.length ? "選要拿出的線索" : many ? "拿出 " + picks.length + " 張（" + cost(P, picks) + " 點）" : "拿出這張", null, "primary", !picks.length);
      return h + "</div>";
    }
    if (x.step === "choose") {
      if (!mine) return '<div class="card my-do"><b>' + nm(P, x.turn) + " 正在選要和誰交換…</b></div>";
      var cur = x.offers.filter(function (o) { return o.from === pick; })[0], multi = P.asks > 1 && x.offers.length > 1;
      var on = x.offers.filter(function (o) { return paid(o.from).length; }), short = on.filter(function (o) { return cost(P, paid(o.from)) < o.cost; })[0];
      h += '<div class="card my-do"><b>和' + asked(P, "或") + "有關，" + (multi ? "可以同時和好幾個人換" : "選一份來換") + '</b><div class="seg my-subj">' + x.offers.map(function (o) { var full = paid(o.from).length && cost(P, paid(o.from)) >= o.cost; return '<button data-a="x.from" data-v="' + esc(o.from) + '" class="' + (pick === o.from ? "on" : "") + '">' + (full ? "✓ " : "") + U().N(o.from) + " " + points(o.cost) + "</button>"; }).join("") + "</div>";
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
  function headOf(P) {
    var x = P.ex, me = S().me;
    if (x.turn === me) return x.step === "ask" ? "輪到你詢問" : x.step === "choose" ? (P.asks > 1 ? "輪到你決定和誰換" : "輪到你選一份") : "你問了" + asked(P, "和");
    if (x.step === "offer" && P.inGame && x.answered.indexOf(me) < 0 && x.canOffer.length) return "輪到你回應 " + U().N(x.turn);
    return x.step === "ask" ? U().N(x.turn) + " 正在想要問什麼" : U().N(x.turn) + " 問了" + asked(P, "和");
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
      var h = '<div class="mys">';
      if (P.step === "over") return h + ending(P) + solution(P) + "</div>";
      h += '<div class="head">' + headOf(P) + "</div>" + U().timerBar() + seats(P);
      if (P.last) h += '<p class="my-last" aria-live="polite">' + esc(P.last.text) + "</p>";
      if (ask === "accuse") return h + accuseForm(P) + "</div>";
      if (ask === "giveup") return h + '<div class="card"><b>要結束這一局，公布解答嗎？</b><div class="muted small-t">所有人都會看到答案，這一局沒有人獲勝。</div><div class="row" style="margin-top:8px">' + btn("ask", "繼續玩", "", "") + btn("wrap", "公布解答", null, "bad") + "</div></div></div>";
      h += action(P);
      h += tabs([["clue", "線索 " + x.clues.length], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
      if (tab === "note") h += notesTab(P);
      else if (tab === "file") h += fileTab(P);
      else if (tab === "rule") h += rulesTab(P);
      else h += '<ul class="my-got">' + x.clues.slice().reverse().sort(function (a, b) { return (P.fresh.indexOf(b.id) >= 0) - (P.fresh.indexOf(a.id) >= 0); }).map(function (c) { return row(P, c); }).join("") + "</ul>";
      if (P.inGame) h += bar ? '<div class="row">' + btn("ask", "提出指控", "accuse", "") + '</div><div class="stick-bar my-bar">' + bar + "</div>" : '<div class="stick-bar">' + btn("ask", "提出指控", "accuse", "primary") + "</div>";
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
      var m = P.mine, s = S(), h = '<div class="mys">';
      if (P.step === "over") return h + ending(P) + solution(P) + "</div>";
      if (!m) return h + '<div class="head">大家正在調查</div>' + others(P) + "</div>";
      var k = m.wrong + "|" + m.done;
      if (k !== key) { if (key && m.wrong > Number(key.split("|")[0]) && !m.done) U().toast("指控不正確，再查查看"); key = k; ask = ""; }
      if (m.done) {
        h += '<div class="head">' + (m.done === "-" ? "這個案件的解答" : "破案了！評級 " + m.done) + '</div><p class="muted">其他人還在調查，先不要說出答案。</p>' + others(P);
        if (s.hostId === s.me) h += "<p>" + btn("wrap", "不等了，直接結算", null, "small") + "</p>";
        return h + solution(P) + "</div>";
      }
      h += '<div class="head">' + esc(P.levelName) + "案件調查中</div>" + others(P);
      h += '<div class="my-stat"><span>已花費 <b>' + (P.budget - m.left) + "</b></span><span>目標 <b>" + P.target + "</b> 以內</span><span>指控失敗 <b>" + m.wrong + "</b></span>" + (P.limit && s.timerEndsAt ? '<span>剩下 <b data-my-end="' + s.timerEndsAt + '">' + remain(s.timerEndsAt).t + "</b></span>" : "") + "</div>";
      if (ask === "accuse") return h + accuseForm(P) + "</div>";
      if (ask === "giveup") return h + '<div class="card"><b>要直接看解答嗎？</b><div class="muted small-t">看了解答，這個案件就算沒有破案。</div><div class="row" style="margin-top:8px">' + btn("ask", "繼續調查", "", "") + btn("giveup", "看解答", null, "bad") + "</div></div></div>";
      h += tabs([["clue", "線索"], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
      h += tab === "note" ? notesTab(P) : tab === "file" ? fileTab(P) : tab === "rule" ? rulesTab(P) : cluesTab(P);
      h += '<div class="stick-bar">' + btn("ask", "提出指控", "accuse", "primary") + "</div>";
      return h + '<p>' + btn("ask", "查不出來，看解答", "giveup", "ghost small") + "</p></div>";
    },
    click: function (a, v) {
      var P = S().party, m = P.mine;
      if (a === "tab") tab = v;
      else if (a === "look") look = look === v ? "" : v;
      else if (a === "note") { notes[v] = { "": "x", x: "o", o: "" }[notes[v] || ""]; if (!notes[v]) delete notes[v]; save(); }
      else if (a === "clear") { notes = {}; save(); }
      else if (a === "offer") { if (pick === v) { pick = ""; return U().send("buy", { offer: v }); } pick = v; }
      else if (a === "ask") ask = v;
      else if (a === "sel") { var i = v.indexOf(":"), k = v.slice(0, i); sel[k] = v.slice(i + 1); if (k === "who" && sel.why) { var p = P.people.filter(function (x) { return x.id === sel.who; })[0]; if (p.m.indexOf(sel.why) < 0) sel.why = ""; }
        if (sel.helper && !partners(P).some(function (x) { return x.id === sel.helper; })) sel.helper = ""; }
      else if (a === "accuse") return U().send("accuse", { who: sel.who, why: sel.why, what: sel.what, where: sel.where, helper: sel.helper || "" });
      else if (a === "giveup" || a === "wrap") return U().send(a);
      U().render();
    },
  };
})();
