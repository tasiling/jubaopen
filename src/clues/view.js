// 13道線索：遊戲畫面（1930 年代裝飾藝術風格）。主程式 app.js 透過 MK_VIEWS.clues13 呼叫，從開場到破案都是自己的整頁畫面
// 版面：desk 電腦三欄、tab 平板兩欄、phone 手機三分頁。規則、倒數、權限都以房主的遊戲引擎為準，這裡只負責顯示和送出動作
(function () {
  var U = null, K = window.MK_CLUES, C = window.MK_CLUES_KIT, V = (window.MK_VIEWS = window.MK_VIEWS || {}), esc = C.esc, ic = C.ic;
  var T = K.types, TN = K.type, CN = K.cat;
  var tab = "note", side = "case", sheet = "", back = "", form = "", step = "P", confirm = false; // 畫面狀態
  var sel = {}, to = "", q = "", hs = "", inf = -1, filt = "all", pop = false; // 還沒送出的選擇，只留在自己的裝置上
  var key = "", sent = "", sentN = 0, tip = null, seenN = null, scr = {}, loaded = false, gid = "";
  function S() { return U.S(); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  function off(id) { var p = ply(id); return p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function nm(id) { return id === S().me ? "我" : U.N(id); }
  function av(id) { return window.MK_AV ? MK_AV.img(id, "cl-av") : ""; }
  function full(id) { return U.N(id) + (id === S().me ? "（我）" : ""); }
  function layout() { var w = innerWidth, h = innerHeight; return w >= 1120 && h >= 680 ? "desk" : w >= 768 && h >= 600 ? "tab" : "phone"; }
  function next(P, id) { var i = P.order.indexOf(id); return P.order[(i + 1) % P.order.length]; }

  // ── 題目文字 ──
  function isCol(x) { return /^\d+$/.test(String(x)); }
  function qn(x) { return isCol(x) ? K.colors[x].n + "色" : CN[x]; }
  function qs(x) { return isCol(x) ? "幾張" + K.colors[x].n + "色的牌" : { M: "幾位男性", F: "幾位女性", I: "幾個室內地點", O: "幾個室外地點", C: "幾件近戰兇器", R: "幾件遠程兇器" }[x]; }
  function qc(x) { return isCol(x) ? C.dot(x) : ""; }

  // ── 推理筆記：記號存在這台裝置，每一局分開（沿用原本的儲存位置，重新整理或重連都還在）──
  var marks = {}, markKey = null;
  function loadMarks(P) {
    var s = S(), k = "mk_c13_" + (s.code || "") + "_" + (s.gid || "") + "_" + P.inPlay.join("").length + "_" + P.order.join("").slice(0, 24) + "_" + P.inPlay.slice(0, 4).join("");
    if (k === markKey) return; markKey = k; marks = {};
    try { marks = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) {}
  }
  function saveMarks() { try { localStorage.setItem(markKey, JSON.stringify(marks)); } catch (e) {} }
  // 看得到的牌在哪裡：別人的案件、我的手牌、我看過的線人牌
  function visible(P) {
    var o = {}, me = S().me;
    P.order.forEach(function (id) { if (id !== me && P.cases[id]) P.cases[id].forEach(function (c) { o[c] = U.N(id) + "的案件"; }); });
    (P.hand || []).forEach(function (c) { o[c] = "我的手牌"; });
    (P.known || []).forEach(function (k) { o[k.card] = "線人牌 " + L(k.i); });
    return o;
  }
  function L(i) { return String.fromCharCode(65 + i); }
  function sorted(cs) { return cs.slice().sort(function (a, b) { return T.indexOf(a.charAt(0)) - T.indexOf(b.charAt(0)); }); }
  function inPlay(P, t) { return P.inPlay.filter(function (c) { return c.charAt(0) === t; }); }

  // ── 倒數 ──
  function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }
  function timer(cls) {
    var s = S(); if (!s.timerEndsAt || s.status === "ended") return "";
    var st = s.timerStartsAt || s.now, all = Math.max(1, s.timerEndsAt - st), left = s.timerEndsAt - U.now();
    return '<div class="cl-time ' + (cls || "") + (left < 10500 ? " low" : "") + '" data-cl-end="' + s.timerEndsAt + '" data-cl-all="' + all + '" role="timer" aria-label="剩餘時間"><span class="bar"><i style="transform:scaleX(' + Math.max(0, Math.min(1, left / all)).toFixed(3) + ')"></i></span><b>' + mmss(left) + "</b></div>";
  }
  setInterval(function () {
    if (!U) return; var n = U.now();
    document.querySelectorAll(".clx [data-cl-end]").forEach(function (el) {
      var left = +el.getAttribute("data-cl-end") - n, b = el.querySelector("b"), t = mmss(left);
      if (b && b.textContent !== t) b.textContent = t;
      var i = el.querySelector("i"); if (i) i.style.transform = "scaleX(" + Math.max(0, Math.min(1, left / +el.getAttribute("data-cl-all"))).toFixed(3) + ")";
      el.classList.toggle("low", left < 10500);
    });
  }, 250);

  // ── 頁首、狀態列、頁尾 ──
  function turnNo(P) { return (P.progress || "").replace(/\s+/g, ""); }
  function head(P, o) {
    o = o || {}; var s = S();
    return '<header class="cl-top"><span class="lgo" title="娛樂聚寶盆">' + (window.MK_LOGO ? '<svg viewBox="0 0 200 200" aria-hidden="true"><use href="#lg-mark"/></svg>' : "") + '<span class="sr-only">娛樂聚寶盆</span></span><h1>' + ic("mag", "mag") + '<span><b>13</b>道線索</span></h1><svg class="fan" viewBox="0 0 120 24" aria-hidden="true"><use href="#cl-fan"/></svg><nav>' +
      '<button type="button" id="clb-rules" data-a="x.sheet" data-v="rules">規則</button>' + (P && !o.noTurn ? '<span class="rd">' + esc(turnNo(P)) + "</span>" : "") +
      '<button type="button" id="clb-vol" data-a="x.sheet" data-v="vol" aria-label="音量 ' + U.volPct() + '%">' + ic("vol") + '<span class="w">音量 </span><span class="w">' + U.volPct() + '%</span></button><span class="rm">房號 ' + esc(s.code) + "</span></nav></header>";
  }
  function lastQ(P) { return P.last && /你看到幾張/.test(P.last.text) && P.log.length ? P.log[P.log.length - 1] : null; }
  function event(P) {
    var x = lastQ(P);
    if (x) return "<b>" + nm(x.by) + '</b><i class="ar">→</i><b>' + nm(x.to) + "</b><span>" + qn(x.q) + "有幾張？</span><span>回答 <em>" + x.ans + "</em> 張</span>";
    return "<span>" + esc(P.last ? P.last.text : "") + "</span>";
  }
  function whose(P) {
    if (P.step === "over") return P.solved ? (P.solved === S().me ? "你" : U.N(P.solved) + " ") + "破案" : "本局結束";
    return P.turn === S().me ? "輪到你行動" + (P.noGlass ? "" : "（還有 " + P.acts + " 次）") : "輪到 " + U.N(P.turn) + (off(P.turn) ? "（" + off(P.turn) + "）" : "");
  }
  function status(P, o) {
    o = o || {};
    return '<div class="cl-status"><span class="whs' + (P.turn === S().me && P.step === "turn" ? " me" : "") + '">' + (P.step === "turn" && av(P.turn) || '<i class="dia"></i>') + whose(P) + '</span><button type="button" class="ev" id="clb-ev" data-a="x.sheet" data-v="event" aria-label="看完整的最近事件"><span aria-live="polite">' + event(P) + "</span></button>" + (o.noTime ? "" : timer("big")) + "</div>";
  }
  function links(P) {
    var s = S(), host = s.hostId === s.me && s.status === "playing";
    return '<button type="button" id="clb-log" data-a="x.sheet" data-v="log">' + ic("tri") + "對局紀錄</button><span></span>" + (host ? '<button type="button" id="clb-abort" data-a="x.sheet" data-v="abort">結束本局</button>' : "") + '<button type="button" id="clb-leave" data-a="x.sheet" data-v="leave">離開房間</button>';
  }

  // ── 案件、手牌、線人牌 ──
  function tcell(id) { return '<span class="nm" title="' + full(id) + '"><b>' + nm(id) + "</b>"; }
  function casePanel(P, o) {
    o = o || {}; var me = S().me, many = P.order.length >= 5, z = many ? "S" : "M", i0 = P.order.indexOf(me), ring = i0 < 0 ? P.order : P.order.slice(i0).concat(P.order.slice(0, i0));
    var h = '<section class="cl-case n' + P.order.length + (many ? " many" : "") + '" aria-label="案件"><div class="hd"><h2>案件</h2>' + T.map(function (t) { return "<span>" + TN[t] + "</span>"; }).join("") + "</div>";
    h += '<div class="rows">' + ring.map(function (id) {
      var cs = P.cases[id], on = P.turn === id && P.step === "turn", g = P.noGlass ? "" : '<small class="gl" aria-label="放大鏡 ' + P.glass[id] + ' 個">' + ic("mag") + "×" + P.glass[id] + "</small>";
      return '<div class="rw' + (id === me ? " me" : "") + (on ? " on" : "") + '">' + tcell(id) + (off(id) ? "<small>" + off(id) + "</small>" : "") + g + "</span>" +
        (cs ? sorted(cs).map(function (c) { return C.card(c, { z: z, cls: id === me ? "flip" : "" }); }).join("") : T.map(function (t) { return C.back({ z: many ? "S" : "M", ch: "?", attrs: 'role="img" aria-label="我的' + TN[t] + '，尚未得知"' }); }).join("")) + "</div>";
    }).join("") + "</div>";
    h += '<div class="bt' + (P.informant > 4 ? " two" : "") + '"><div class="hnd"><h3>我的手牌' + (P.noGlass ? "" : '<small>中間的放大鏡 ' + P.supply + "</small>") + "</h3><div>" + (P.hand || []).map(function (c, i) { return '<span class="hcd">' + C.card(c, { z: "S", kind: true }) + (P.two ? "<small>" + (i ? "右邊" : "左邊") + "</small>" : "") + "</span>"; }).join("") + "</div></div>";
    if (P.informant) h += '<div class="infs"><h3>線人牌</h3><div>' + Array.from({ length: P.informant }).map(function (_, i) { return infCard(P, i); }).join("") + "</div></div>";
    return h + "</div></section>";
  }
  function known(P, i) { return P.known.filter(function (x) { return x.i === i; })[0]; }
  function infCard(P, i) {
    var k = known(P, i);
    if (!k) return C.back({ k: "inf", z: "L", cls: "tiny", ch: L(i), attrs: 'role="img" aria-label="線人牌 ' + L(i) + '，尚未查看"' });
    var d = K.get(k.card);
    return C.card(k.card, { z: "M", tag: "button", cls: "tiny kn" + (tip && tip.k === "seen" && tip.i === i ? " flip" : ""), attrs: 'type="button" id="cli' + i + '" data-a="x.sheet" data-v="card:' + k.card + ":" + i + '" aria-label="線人牌 ' + L(i) + "，你已查看：" + d.full + '"', more: '<i class="lt-b">' + L(i) + "</i>" });
  }

  // ── 推理筆記 ──
  function notePanel(P) {
    var vis = visible(P), n = P.colors.length;
    var h = '<section class="cl-note" aria-label="推理筆記" style="--n:' + n + '"><h2><span>推理筆記</span></h2><table><thead><tr><th scope="col">顏色</th>' + T.map(function (t) { return '<th scope="col">' + TN[t] + "</th>"; }).join("") + "</tr></thead><tbody>";
    for (var i = 0; i < n; i++) h += '<tr><th scope="row">' + C.dot(i) + K.colors[i].n + "</th>" + T.map(function (t) {
      var id = t + i, d = K.get(id), v = vis[id], m = v ? "" : marks[id] || "";
      return '<td><button type="button" class="' + (v ? "out" : m ? "k-" + m : "") + '" id="cln-' + id + '" data-a="x.mark" data-v="' + id + '" aria-label="' + d.full + "，" + CN[d.k] + "。" + (v ? "自動劃掉：在" + v : "記號：" + C.MARKN[m]) + '"><span class="n">' + d.n + "</span><small>" + CN[d.k] + "</small>" + C.mark(m) + "</button></td>";
    }).join("") + "</tr>";
    return h + '</tbody></table><p class="lg"><span><s>劃掉</s>看得到</span><span>' + ic("x") + "排除</span><span>" + ic("q") + "可疑</span><span>" + ic("s") + "最可能</span></p></section>";
  }

  // ── 問答紀錄與指控錯誤 ──
  function qaPanel(P) {
    var me = S().me, others = P.order.filter(function (id) { return id !== me; }), one = filt !== "all" && filt !== "me" && filt !== "ask";
    var list = P.log.map(function (x, i) { return { x: x, i: i }; }).filter(function (r) { return filt === "all" || (filt === "ask" ? r.x.by === me : filt === "me" ? r.x.by === me || r.x.to === me : r.x.by === filt || r.x.to === filt); }).reverse();
    var h = '<section class="cl-qa" aria-label="問答紀錄"><h2><span>問答紀錄</span></h2><div class="flt" role="group" aria-label="篩選問答">' + [["all", "全部"], ["ask", "我問的"], ["me", "跟我有關"]].map(function (f) { return '<button type="button" id="clf-' + f[0] + '" data-a="x.filt" data-v="' + f[0] + '" aria-pressed="' + (filt === f[0]) + '">' + f[1] + "</button>"; }).join("") +
      '<button type="button" id="clf-who" data-a="x.pop" aria-haspopup="true" aria-expanded="' + pop + '" aria-pressed="' + one + '"><span>' + (one ? U.N(filt) : "玩家") + "</span>" + ic("down") + "</button>" +
      (pop ? '<div class="pop">' + others.map(function (id) { return '<button type="button" data-a="x.filt" data-v="' + esc(id) + '">' + (filt === id ? ic("ok") : "") + "<span>" + U.N(id) + "</span></button>"; }).join("") + "</div>" : "") + "</div>";
    h += '<div class="lst" data-scr="qa" tabindex="0" aria-label="問答列表">' + (list.length ? list.map(function (r) {
      var x = r.x, mine = x.by === me || x.to === me;
      return '<button type="button" class="q' + (mine ? " me" : "") + '" id="clq' + r.i + '" data-a="x.sheet" data-v="qa:' + r.i + '" aria-label="' + U.N(x.by) + "問" + U.N(x.to) + "，" + qs(x.q) + "，回答 " + x.ans + ' 張"><span class="p">' + av(x.by) + "<b>" + nm(x.by) + '</b><i class="ar">→</i>' + av(x.to) + "<b>" + nm(x.to) + '</b></span><span class="t">' + qc(x.q) + qn(x.q) + (x.side ? "<small>含" + (x.side === "L" ? "左" : "右") + "手牌</small>" : "") + '</span><strong>' + x.ans + "</strong></button>";
    }).join("") : '<p class="no">' + (filt === "ask" ? "你尚未提出問題" : P.log.length ? "沒有符合的問答" : "尚無人提問") + "</p>") + "</div>";
    return h + wrongBox(P) + "</section>";
  }
  function wrongBox(P) {
    var w = P.wrong, x = w[w.length - 1];
    return '<div class="wr"><h3>指控錯誤</h3>' + (x ? '<button type="button" id="clb-wrong" data-a="x.sheet" data-v="wrong"><span><b>' + nm(x.by) + "</b>" + sorted(x.cards).map(function (c) { return C.dot(Number(c.slice(1))) + K.get(c).full; }).join("、") + "</span>" + (w.length > 1 ? "<small>共 " + w.length + " 次</small>" : "") + "</button>" : "<p>暫無紀錄</p>") + "</div>";
  }

  // ── 行動按鈕 ──
  function canAct(P) { return P.step === "turn" && P.turn === S().me && S().status === "playing"; }
  function acts(P) {
    var on = canAct(P), d = on ? "" : " disabled", n = 2 + (P.informant ? 1 : 0);
    return '<div class="cl-acts n' + n + '">' + C.btn("go", "提問", 'id="cla-ask" data-a="x.form" data-v="ask"' + d) + (P.informant ? C.btn("go", "查看線人牌", 'id="cla-inform" data-a="x.form" data-v="inform"' + d) : "") + C.btn("red", "指控", 'id="cla-accuse" data-a="x.form" data-v="accuse"' + d) + "</div>" +
      (P.noGlass || !on ? "" : '<button type="button" class="cl-pass" id="cla-pass" data-a="x.pass">結束回合</button>');
  }
  function radio(id, on, act, v, label, cls, dis) { return '<button type="button" role="radio" aria-checked="' + on + '" id="' + id + '" class="opn ' + (cls || "") + (on ? " on" : "") + '" data-a="x.' + act + '" data-v="' + esc(v) + '"' + (dis ? " disabled" : "") + ">" + (on ? ic("ok", "ck") : "") + label + "</button>"; }

  // ── 表單：問問題、看線人牌、指控 ──
  function formView(P) { // 回傳 { t 標題, b 內容, f 底列按鈕 }
    var me = S().me, w = sent === key && sent, wait = function (l) { return w ? "送出中…" : l; };
    if (form === "ask") {
      var others = P.order.filter(function (id) { return id !== me; }); if (others.length === 1) to = others[0];
      // 兩人局對象只有一位，直接選要算進去的手牌（左或右，一定要選）
      var b = P.two ? '<h3 class="st"><i>1</i>' + U.N(to) + '的兩張手牌，計入哪一張？</h3><div class="og two" role="radiogroup" aria-label="計入哪一張手牌">' + radio("clh-L", hs === "L", "side", "L", "左邊那張手牌") + radio("clh-R", hs === "R", "side", "R", "右邊那張手牌") + "</div>" :
        '<h3 class="st"><i>1</i>選擇對象</h3><div class="og whs" role="radiogroup" aria-label="問誰">' + others.map(function (id) { return radio("clw-" + others.indexOf(id), to === id, "to", id, av(id) + "<span>" + U.N(id) + "</span>" + (off(id) ? "<small>" + off(id) + "</small>" : "")); }).join("") + "</div>";
      b += '<h3 class="st"><i>2</i>選擇問題</h3><p class="sb">顏色</p><div class="og col n' + P.colors.length + '" role="radiogroup" aria-label="顏色">' + P.colors.map(function (_, i) { return radio("clk-" + i, q === String(i), "q", i, C.dot(i) + "<span>" + K.colors[i].n + "</span>"); }).join("") + '</div><p class="sb">分類</p><div class="og cat" role="radiogroup" aria-label="分類">' + K.cats.map(function (c) { return radio("clk-" + c, q === c, "q", c, "<span>" + CN[c] + "</span>"); }).join("") + "</div>";
      var ok = to && q !== "" && (!P.two || hs);
      b += '<p class="say" aria-live="polite">' + (to || q !== "" ? "<b>" + (to ? U.N(to) : "……") + "</b>，你看到" + (q !== "" ? "<b>" + qs(q) + "</b>" : "……") + "？" + (P.two && hs ? "<small>（含你" + (hs === "L" ? "左" : "右") + "邊那張手牌）</small>" : "") : "選擇對象和問題後即可送出") + "</p>";
      return { t: "提問", b: b, f: C.btn("line", "取消", 'id="clx" data-a="x.form" data-v=""' + (w ? " disabled" : "")) + C.btn("go", wait("確認提問"), 'id="cls" data-a="x.askGo"' + (ok && !w ? "" : " disabled")) };
    }
    if (form === "inform") {
      var b2 = '<p class="sb lead">選擇 1 張查看，內容只有你看得到。</p><div class="cl-pickinf" role="radiogroup" aria-label="線人牌">' + Array.from({ length: P.informant }).map(function (_, i) {
        var k = known(P, i), on = inf === i;
        return '<button type="button" role="radio" aria-checked="' + on + '" id="clp-' + i + '" class="' + (on ? "on" : "") + '" data-a="x.inf" data-v="' + i + '" aria-label="線人牌 ' + L(i) + (k ? "，你已查看：" + K.get(k.card).full : "") + '">' + (k ? C.card(k.card, { z: "L" }) : C.back({ k: "inf", z: "L", ch: L(i) })) + "<small>" + (k ? L(i) + "・已查看" : L(i)) + "</small>" + (on ? '<i class="seal">' + ic("ok") + "</i>" : "") + "</button>";
      }).join("") + "</div>" + (inf >= 0 && known(P, inf) ? '<p class="cau">' + ic("warn") + "這張已查看過，再次查看同樣會消耗行動。</p>" : "");
      return { t: "查看線人牌", b: b2, f: C.btn("line", "取消", 'id="clx" data-a="x.form" data-v=""' + (w ? " disabled" : "")) + C.btn("go", wait(inf >= 0 ? "查看 " + L(inf) : "請先選擇 1 張"), 'id="cls" data-a="x.infGo"' + (inf >= 0 && !w ? "" : " disabled")) };
    }
    // 指控：先選三張，再到確認畫面，第一次點指控不會送出
    var vis = visible(P), all = T.every(function (t) { return sel[t]; });
    var steps = '<div class="cl-steps" role="tablist" aria-label="指控的三個項目">' + T.map(function (t, i) { return (i ? '<i class="ar">→</i>' : "") + '<button type="button" role="tab" id="clt-' + t + '" aria-selected="' + (!confirm && step === t) + '" data-a="x.step" data-v="' + t + '"' + (w ? " disabled" : "") + "><i>" + (i + 1) + "</i>" + TN[t] + (sel[t] && !confirm ? "<small>" + K.get(sel[t]).n + "</small>" : "") + "</button>"; }).join("") + "</div>";
    if (confirm && all) {
      return { t: "確認指控", b: steps + '<div class="cl-three">' + T.map(function (t) { return C.card(sel[t], { z: "L" }); }).join("") + '</div><h3 class="ln">我的筆記</h3><table class="mine"><tbody>' + T.map(function (t) { return '<tr><th scope="row">' + TN[t] + "</th><td>" + K.get(sel[t]).full + "</td><td>" + C.mark(marks[sel[t]] || "", true) + "</td></tr>"; }).join("") + '</tbody></table><p class="cau">' + ic("warn") + "<b>指控錯誤將結束本回合</b><span>確認提出指控？</span></p>", f: C.btn("line", "返回修改", 'id="clx" data-a="x.back"' + (w ? " disabled" : "")) + C.btn("red", wait("確認指控"), 'id="cls" data-a="x.accGo"' + (w ? " disabled" : "")) };
    }
    var b3 = steps + '<div class="og acc" role="radiogroup" aria-label="選' + TN[step] + '">' + inPlay(P, step).map(function (c) {
      var d = K.get(c), v = vis[c];
      return radio("clc-" + c, sel[step] === c, "acc", c, C.dot(d.i) + '<span class="nn"><span>' + d.full + "</span><small>" + (v ? "看得到" : CN[d.k]) + "</small></span>" + (v ? "" : C.mark(marks[c] || "")), v ? "out" : "", v);
    }).join("") + '</div><p class="sb lead">看得到的牌不會是你的案件，因此無法選擇。你做的記號會顯示在旁邊。</p>';
    return { t: "指控", b: b3, f: C.btn("line", "取消", 'id="clx" data-a="x.form" data-v=""') + C.btn("red", all ? "下一步" : "尚需選擇" + T.filter(function (t) { return !sel[t]; }).map(function (t) { return TN[t]; }).join("、"), 'id="cls" data-a="x.conf"' + (all ? "" : " disabled")) };
  }

  // ── 提示：猜錯了、看到線人牌 ──
  function tipHtml(P) {
    if (!tip) return "";
    var b = "";
    if (tip.k === "wrong") { var w = P.wrong[tip.i]; if (!w) return ""; b = '<span class="hd">' + ic("warn") + "<b>" + nm(w.by) + "指控錯誤</b><span>" + (P.step === "turn" ? "輪到" + (P.turn === S().me ? "你" : U.N(P.turn)) + "行動" : "") + '</span></span><span class="cs">' + sorted(w.cards).map(function (c) { return C.card(c, { z: "S" }); }).join("") + '</span><i class="stamp" aria-hidden="true">錯誤</i>'; }
    else if (tip.k === "seen") { var k = known(P, tip.i); if (!k) return ""; b = '<span class="hd">' + ic("ok") + "<b>線人牌 " + L(tip.i) + " 是" + K.get(k.card).full + '</b><span>只有你看得到，筆記已自動劃掉</span></span><span class="cs one">' + C.card(k.card, { z: "L", cls: "flip" }) + "</span>"; }
    else b = '<span class="hd">' + ic(tip.bad ? "warn" : "ok") + "<b>" + tip.t + "</b></span>";
    return '<div class="cl-tip ' + (tip.k === "wrong" || tip.bad ? "bad" : "") + '" id="cltip-' + tip.id + '" role="' + (tip.k === "wrong" || tip.bad ? "alert" : "status") + '">' + b + '<button type="button" data-a="x.tip" aria-label="關閉提示">' + ic("close") + "</button></div>";
  }
  var tipId = 0, tipT = 0;
  function say(o, ms) { tip = o; o.id = ++tipId; clearTimeout(tipT); var id = o.id; tipT = setTimeout(function () { if (tip && tip.id === id) { tip = null; U.render(); } }, ms || 4000); }

  // ── 主畫面 ──
  function tabsBar(list, cur, act) { return '<div class="cl-tabs" role="tablist">' + list.map(function (t) { return '<button type="button" role="tab" id="clv-' + t[0] + '" aria-selected="' + (t[0] === cur) + '" tabindex="' + (t[0] === cur ? 0 : -1) + '" data-a="x.' + act + '" data-v="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>"; }
  function pane(id, on, html) { return '<div class="pane" data-scr="' + id + '"' + (on ? "" : " hidden") + ">" + html + "</div>"; }
  function screen(m, cls, html) { return '<div class="clx cl-app m-' + m + " " + (cls || "") + '">' + html + "</div>"; }
  function bottom(P, f) { // 手機、平板：倒數和行動固定在下面
    return '<div class="cl-bot"><div class="tm"><span class="whs' + (canAct(P) ? " me" : "") + '">' + (P.step === "turn" && av(P.turn) || '<i class="dia"></i>') + whose(P) + "</span>" + timer() + "</div>" + (f ? '<div class="cl-acts ff">' + f + "</div>" : acts(P) + '<div class="lk">' + links(P) + "</div>") + "</div>";
  }
  function mainView(P) {
    var m = layout(), F = form && canAct(P) ? formView(P) : null;
    if (m === "desk") {
      return screen(m, "n" + P.order.length, head(P) + status(P) + '<main class="cl-main">' + casePanel(P) + notePanel(P) + '<div class="cl-side' + (F ? " fm" : "") + '">' + (F ? '<section class="cl-form" aria-label="' + F.t + '"><h2 id="clform" tabindex="-1">' + F.t + '</h2><div class="fb" data-scr="form">' + F.b + '</div><div class="cl-acts ff">' + F.f + "</div></section>" : acts(P) + qaPanel(P)) + '</div></main><footer class="cl-foot">' + links(P) + "</footer>" + tipHtml(P));
    }
    if (F && m === "phone") return screen(m, "", head(P, { noTurn: 1 }) + '<section class="cl-form full" aria-label="' + F.t + '"><div class="fh"><h2 id="clform" tabindex="-1">' + F.t + "</h2><span>" + esc(turnNo(P)) + '</span></div><div class="fb" data-scr="form">' + F.b + "</div></section>" + bottom(P, F.f) + tipHtml(P));
    var evr = '<button type="button" class="cl-ev" id="clb-ev" data-a="x.sheet" data-v="event" aria-label="看完整的最近事件"><span class="rd">' + esc(turnNo(P)) + '</span><span class="e" aria-live="polite">' + event(P) + "</span></button>";
    if (m === "tab") {
      return screen(m, "", head(P, { noTurn: 1 }) + evr + '<main class="cl-main">' + pane("note", true, notePanel(P)) + '<div class="rt">' + (F ? '<section class="cl-form" aria-label="' + F.t + '"><h2 id="clform" tabindex="-1">' + F.t + '</h2><div class="fb" data-scr="form">' + F.b + "</div></section>" : tabsBar([["case", "案件"], ["qa", "問答紀錄"]], side, "side") + pane("case", side === "case", casePanel(P)) + pane("qa", side === "qa", qaPanel(P))) + "</div></main>" + bottom(P, F && F.f) + tipHtml(P));
    }
    return screen(m, "", head(P, { noTurn: 1 }) + evr + tabsBar([["note", "推理筆記"], ["case", "案件"], ["qa", "問答紀錄"]], tab, "tab") + '<main class="cl-main">' + pane("note", tab === "note", notePanel(P)) + pane("case", tab === "case", casePanel(P)) + pane("qa", tab === "qa", qaPanel(P)) + "</main>" + bottom(P) + tipHtml(P));
  }

  // ── 挑案件 ──
  function pickView(P) {
    var m = layout(), me = S().me, who = next(P, me), deal = sorted(P.deal || []), w = sent === key && sent, all = T.every(function (t) { return sel[t]; }), z = m === "phone" ? "M" : "L";
    var kept = deal.filter(function (c) { return T.every(function (t) { return sel[t] !== c; }); });
    var bt = '<div class="cl-bot pk">' + '<div class="tm"><span class="whs me"><i class="dia"></i>' + (P.picked ? "等待其他玩家選擇案件" : "為 " + U.N(who)) + "</span>" + timer() + "</div>" + (P.picked ? "" : '<div class="cl-acts ff one">' + C.btn("go", w ? "送出中…" : all ? "確認案件" : "尚需選擇" + T.filter(function (t) { return !sel[t]; }).map(function (t) { return TN[t]; }).join("、"), 'id="cls" data-a="x.pickGo"' + (all && !w ? "" : " disabled")) + "</div>") + '<div class="lk">' + links(P) + "</div></div>";
    var top = '<div class="cl-pkh"><h2>' + (P.picked ? "案件已送出" : "為 <b>" + U.N(who) + "</b> 選擇案件") + "</h2><p>" + (P.picked ? "所有玩家選擇完成後開始調查。你看得到其他人的案件，但看不到自己的。" : "人物、地點、兇器各選擇 1 張，交給下一位玩家作為他要破解的案件，他看不到這些牌。剩下 2 張留在你手上。") + "</p></div>";
    if (P.picked) return screen(m, "pick done", head(P, { noTurn: 1 }) + '<main class="cl-main">' + top + '<div class="cl-tray">' + tray(P, who, deal, kept, true) + "</div></main>" + bt + tipHtml(P));
    var cards = T.map(function (t) {
      return '<div class="gp"><h3>' + TN[t] + '</h3><div role="radiogroup" aria-label="選' + TN[t] + '">' + deal.filter(function (c) { return c.charAt(0) === t; }).map(function (c) { var on = sel[t] === c; return C.card(c, { z: z, tag: "button", kind: z !== "L", cls: on ? "on" : "", attrs: 'type="button" role="radio" aria-checked="' + on + '" id="clk-' + c + '" data-a="x.pk" data-v="' + c + '"' + (w ? " disabled" : ""), more: on ? '<i class="seal">' + ic("ok") + "</i>" : "" }); }).join("") + "</div></div>";
    }).join("");
    return screen(m, "pick", head(P, { noTurn: 1 }) + '<main class="cl-main" data-scr="pick">' + top + '<div class="cl-deal">' + cards + '</div><div class="cl-tray">' + tray(P, who, deal, kept, false) + "</div></main>" + bt + tipHtml(P));
  }
  function tray(P, who, deal, kept, done) {
    var z = done && layout() !== "phone" ? "L" : "S", k = z === "S";
    if (done && !T.every(function (t) { return sel[t]; })) return '<div class="gv"><h3>你取得的 5 張牌</h3><div>' + deal.map(function (c) { return C.card(c, { z: z, kind: k }); }).join("") + "</div></div>";
    return '<div class="gv"><h3>交給 ' + U.N(who) + "</h3><div>" + T.map(function (t) { return sel[t] ? C.card(sel[t], { z: z, kind: k }) : '<span class="em">' + TN[t] + "</span>"; }).join("") + '</div></div><div class="kp"><h3>留在我手上</h3><div>' + (T.every(function (t) { return sel[t]; }) ? kept.map(function (c) { return C.card(c, { z: z, kind: k }); }).join("") : '<span class="em">剩下的</span><span class="em">2 張</span>') + "</div></div>";
  }

  // ── 破案 ──
  function endView(P) {
    var m = layout(), s = S(), host = s.hostId === s.me, sv = P.solved, ans = sv && P.cases[sv];
    var btns = host ? C.btn("go", "再玩一局", 'id="cle-again" data-a="again"') + C.btn("line", "返回房間", 'id="cle-room" data-a="restart"') : '<p class="wt">等待房主選擇</p>';
    var res = '<section class="cl-res" aria-label="結果"><p class="kk">' + (sv ? "破案" : "本局結束") + "</p><h2>" + (sv ? (sv === s.me ? "你破案了" : U.N(sv) + " 破案了") : "無人破案") + "</h2>" + (ans ? '<div class="cl-three">' + sorted(ans).map(function (c) { return C.card(c, { z: "L", cls: "flip" }); }).join("") + "</div><p>" + (sv === s.me ? "你的" : U.N(sv) + "的") + "案件：" + sorted(ans).map(function (c) { return K.get(c).full; }).join("、") + "</p>" : "") + '<div class="cl-acts ff end">' + btns + "</div></section>";
    var qa = qaPanel(P), top = head(P, { noTurn: m !== "desk" }) + (m === "desk" ? status(P, { noTime: 1 }) : "");
    if (m === "desk") return screen(m, "end n" + P.order.length, top + '<main class="cl-main">' + casePanel(P) + res + '<div class="cl-side">' + tabsBar([["qa", "問答紀錄"], ["note", "推理筆記"]], side === "note" ? "note" : "qa", "side") + (side === "note" ? notePanel(P) : qa) + '</div></main><footer class="cl-foot">' + links(P) + "</footer>");
    var list = [["res", "結果"], ["case", "案件"], ["note", "筆記"], ["qa", "問答"]], cur = list.some(function (t) { return t[0] === tab; }) && endTab ? tab : "res";
    return screen("phone", "end", top + tabsBar(list, cur, "tab") + '<main class="cl-main">' + pane("res", cur === "res", res) + pane("case", cur === "case", casePanel(P)) + pane("note", cur === "note", notePanel(P)) + pane("qa", cur === "qa", qa) + '</main><div class="cl-bot"><div class="lk">' + links(P) + "</div></div>");
  }
  var endTab = false;

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ready = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).clues13 || {}, m = layout();
    return screen(m, "intro", head(null) + '<main class="cl-main"><div class="poster"><div class="sun" aria-hidden="true"></div><div class="trio" aria-hidden="true">' + C.card("L9", { z: "L" }) + C.card("P2", { z: "L" }) + C.card("W4", { z: "L" }) + '</div><div class="ttl"><h2><b>13</b>道線索</h2><svg viewBox="0 0 120 24" aria-hidden="true"><use href="#cl-fan"/></svg><p class="q">' + esc(R.intro || "你看得到其他人的案件，但看不到自己的。") + '</p><p class="w">' + esc((R.win || [""])[0]) + '</p><ul class="rdy">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<li class="' + (ok ? "ok" : "") + '">' + (ok ? ic("ok") : "") + "<span>" + esc(p.name) + "</span><small>" + (ok ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></li>"; }).join("") + "</ul>" +
      C.btn("go wide", ready ? "等待其他玩家" : "準備", 'id="cls" data-a="introReady"' + (ready ? " disabled" : "")) + '<p class="cd"><b data-left="' + s.timerEndsAt + '">' + Math.max(0, Math.ceil((s.timerEndsAt - U.now()) / 1000)) + '</b> 秒後開始，全員準備完成即提前開始</p></div></div></main><footer class="cl-foot"><span></span>' + (host ? '<button type="button" data-a="introGo">立即開始</button><button type="button" data-a="abortYes">返回房間</button>' : '<button type="button" data-a="leave">離開房間</button>') + "</footer>") + sheetHtml(null);
  }

  // ── 浮層：規則、音量、紀錄、最近事件、離開 ──
  function sheetHtml(P) {
    if (!sheet) return "";
    var a = sheet.split(":"), k = a[0], s = S(), t = { rules: "遊戲規則", vol: "音量", log: "對局紀錄", event: "最近事件", qa: "提問詳情", wrong: "指控錯誤", abort: "結束本局？", leave: "離開房間？", card: "線人牌" }[k] || "", b = "";
    if (k === "rules") b = rules(P);
    else if (k === "vol") b = '<div class="vl">' + U.vol() + "</div>";
    else if (k === "log") b = '<ol class="lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>";
    else if (k === "event") b = '<p class="evt">' + esc(P && P.last ? P.last.text : "") + '</p><h4>更早的紀錄</h4><ol class="lg">' + s.log.slice(-7, -1).reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>";
    else if (k === "qa" && P && P.log[a[1]]) { var x = P.log[a[1]]; b = '<p class="evt"><b>' + full(x.by) + "</b> 問 <b>" + full(x.to) + "</b>：你看到" + qs(x.q) + "？" + (x.side ? "（含" + (x.side === "L" ? "左" : "右") + "邊那張手牌）" : "") + '</p><p class="ans">回答 <b>' + x.ans + "</b> 張</p>"; }
    else if (k === "wrong" && P) b = '<ol class="wl">' + P.wrong.slice().reverse().map(function (w) { return "<li><b>" + full(w.by) + "</b><span>" + sorted(w.cards).map(function (c) { return C.card(c, { z: "S" }); }).join("") + "</span></li>"; }).join("") + '</ol><p class="nt">指控錯誤只代表不是這個組合，其中一兩張仍可能正確。</p>';
    else if (k === "card" && P) { t = "線人牌 " + L(Number(a[2])); b = '<div class="onec">' + C.card(a[1], { z: "L" }) + '</div><p class="nt">只有你看得到這張牌。</p>'; }
    else if (k === "abort") b = "<p>所有玩家將返回房間，本局不計分。</p>" + '<div class="cl-acts ff">' + C.btn("line", "取消", 'data-a="x.sheet" data-v=""') + C.btn("red", "結束", 'data-a="abortYes"') + "</div>";
    else if (k === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="cl-acts ff">' + C.btn("line", "取消", 'data-a="x.sheet" data-v=""') + C.btn("red", "離開", 'data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"') + "</div>";
    return '<div class="clx cl-layer"><button type="button" class="veil" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="cl-dlg k-' + k + '" role="dialog" aria-modal="true" aria-labelledby="cldt"><div class="dh"><h3 id="cldt" tabindex="-1">' + t + '</h3><button type="button" id="cldx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db" data-scr="dlg">' + b + "</div></div></div>";
  }
  function rules(P) {
    var R = (window.MK_RULES || {}).clues13 || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return '<div class="ru"><h4>遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>補充說明</h4><ul>" + (R.tips || []).map(li).join("") + "</ul>" + (P && !P.noGlass ? "<h4>本局使用原版放大鏡規則</h4><ul><li>向哪位玩家提問，就把 1 個放大鏡交給該玩家；放大鏡越多，下一回合可執行的行動越多。</li></ul>" : "") + "</div>";
  }

  // ── 狀態變化：換人、有人猜錯、看到線人牌 ──
  function watch(P) {
    var s = S(), g = s.gid || "", nk = [g, s.status, P.step, P.turn, P.progress, P.acts, P.picked ? 1 : 0].join("|");
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），選擇還留著可以改
    var now = { w: P.wrong.length, k: (P.known || []).map(function (x) { return x.i; }).join(), t: P.turn };
    if (nk !== key) {
      if (key && form) { if (P.turn !== s.me && !sent) say({ k: "txt", t: "時間到，輪到下一位玩家", bad: true }, 5000); form = ""; confirm = false; }
      if (P.step === "turn" && seenN === null && key) sel = {};
      key = nk; sent = ""; if (P.step !== "pick") { if (!form) { sel = {}; step = "P"; } to = ""; q = ""; hs = ""; inf = -1; }
      if (s.status === "ended" && sheet !== "leave") sheet = "";
    }
    if (seenN) {
      if (now.w > seenN.w) say({ k: "wrong", i: now.w - 1 }, 9000);
      else if (now.k !== seenN.k && now.k.length > seenN.k.length) say({ k: "seen", i: P.known[P.known.length - 1].i }, 8000);
    }
    if (P.step !== "pick") seenN = now;
  }
  function reset() { tab = "note"; side = "case"; sheet = ""; form = ""; confirm = false; step = "P"; sel = {}; to = q = hs = ""; inf = -1; filt = "all"; pop = false; key = ""; sent = ""; tip = null; seenN = null; scr = {}; endTab = false; }
  function act(a, d) { // 送出後鎖住，避免重複；太久沒回應就讓人再按一次
    if (sent === key) return;
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; U.send(a, d); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; say({ k: "txt", t: "尚未送出，請再試一次", bad: true }, 5000); U.render(); } }, 7000);
  }
  function load() { C.load(); if (loaded) return; loaded = true; C.preload(); }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  // 各分頁記住捲到哪裡
  function keepScroll() { setTimeout(function () { document.querySelectorAll(".clx [data-scr]").forEach(function (e) { var k = e.getAttribute("data-scr"); if (!e.hidden && scr[k] && Math.abs(e.scrollTop - scr[k]) > 1) e.scrollTop = scr[k]; }); }, 0); }
  document.addEventListener("scroll", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-scr"); if (k && !e.target.hidden && e.target.closest(".clx")) scr[k] = e.target.scrollTop; }, true);

  V.clues13 = {
    cls: "cl-on",
    full: function () { return true; },
    intro: function () { U = window.MK_UI; load(); return intro(); },
    view: function (P) {
      U = window.MK_UI; load(); watch(P); loadMarks(P);
      var h = S().status === "ended" || P.step === "over" ? endView(P) : P.step === "pick" ? pickView(P) : mainView(P);
      return h + sheetHtml(P);
    },
    reset: reset,
    click: function (a, v) {
      U = window.MK_UI; var P = S().party, s = S();
      if (a === "sheet") {
        if (v) { back = document.activeElement && document.activeElement.id; sheet = v; pop = false; scr.dlg = 0; U.render(); return focus("cldt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (a === "tip") { tip = null; return U.render(); }
      if (a === "tab") { tab = v; endTab = s.status === "ended"; pop = false; U.render(); return keepScroll(); }
      if (a === "side") { side = v; pop = false; U.render(); return keepScroll(); }
      if (a === "pop") { pop = !pop; return U.render(); }
      if (a === "filt") { filt = v; pop = false; scr.qa = 0; U.render(); return; }
      if (a === "mark") {
        var vis = visible(P); if (vis[v]) { say({ k: "txt", t: K.get(v).full + "：在" + vis[v] + "，因此不是你的案件" }); return U.render(); }
        var nx = { "": "x", x: "q", q: "s", s: "" }[marks[v] || ""]; if (nx) marks[v] = nx; else delete marks[v]; saveMarks(); return U.render();
      }
      if (sent && sent === key) return;
      if (a === "pk") { var t = v.charAt(0); sel[t] = sel[t] === v ? "" : v; return U.render(); }
      if (a === "pickGo") { if (T.every(function (t2) { return sel[t2]; })) act("pick", { cards: T.map(function (t3) { return sel[t3]; }).join(",") }); return; }
      if (!canAct(P)) { form = ""; return U.render(); }
      if (a === "form") { var was = form; form = v; confirm = false; scr.form = 0; pop = false; tip = null; if (!v) { to = q = hs = ""; inf = -1; sel = {}; step = "P"; } U.render(); return focus(v ? "clform" : "cla-" + was); }
      if (a === "to") { to = v; return U.render(); }
      if (a === "side2") return;
      if (a === "q") { q = String(v); return U.render(); }
      if (a === "inf") { inf = Number(v); return U.render(); }
      if (a === "askGo") return to && q !== "" && act("ask", { to: to, q: q, side: hs || "L" });
      if (a === "infGo") return inf >= 0 && act("inform", { i: inf });
      if (a === "step") { confirm = false; step = v; scr.form = 0; return U.render(); }
      if (a === "acc") { var t4 = v.charAt(0); sel[t4] = v; var rest = T.filter(function (x) { return !sel[x]; }); if (rest.length) step = rest[0]; return U.render(); }
      if (a === "conf") { confirm = T.every(function (t5) { return sel[t5]; }); scr.form = 0; U.render(); return focus("clform"); }
      if (a === "back") { confirm = false; U.render(); return focus("clform"); }
      if (a === "accGo") return confirm && act("accuse", { cards: T.map(function (t6) { return sel[t6]; }).join(",") });
      if (a === "pass") return act("pass");
    },
  };
  // 兩人局選左右手牌（和平板的側欄分頁同名動作分開處理）
  var click0 = V.clues13.click;
  V.clues13.click = function (a, v, b, e) { if (a === "side" && (v === "L" || v === "R")) { if (!(sent && sent === key)) { hs = v; window.MK_UI.render(); } return; } return click0(a, v, b, e); };

  // ── 鍵盤：分頁和單選用方向鍵，Esc 關閉浮層，Tab 留在浮層裡 ──
  document.addEventListener("keydown", function (e) {
    if (!document.querySelector(".cl-app")) return;
    var el = e.target, d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0, dlg = document.querySelector(".cl-dlg");
    if (e.key === "Escape") { if (sheet) { e.preventDefault(); return V.clues13.click("sheet", ""); } if (pop) { pop = false; U.render(); return focus("clf-who"); } if (form && !(sent && sent === key)) return V.clues13.click(confirm ? "back" : "form", ""); return; }
    if (e.key === "Tab" && dlg) { var f = [].filter.call(dlg.querySelectorAll("button,input,a[href]"), function (x) { return !x.disabled && x.getClientRects().length; }); if (!f.length) return; var i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } return; }
    var role = el.getAttribute && el.getAttribute("role");
    if (d && (role === "tab" || role === "radio")) {
      var box = el.closest("[role=tablist],[role=radiogroup]"); if (!box) return;
      var list = [].filter.call(box.querySelectorAll("[role=" + role + "]"), function (x) { return !x.disabled; }), j = list.indexOf(el); if (j < 0) return;
      e.preventDefault(); var n = list[(j + d + list.length) % list.length]; n.focus(); if (role === "tab") { var id = n.id; n.click(); focus(id); }
    }
  });
  document.addEventListener("click", function (e) { if (pop && U && !(e.target.closest && e.target.closest(".flt"))) { pop = false; U.render(); } });
  var lay = layout(), rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { var n = layout(); if (n !== lay) { lay = n; if (U && document.querySelector(".cl-app")) { U.render(); keepScroll(); } } }, 80); });
})();
