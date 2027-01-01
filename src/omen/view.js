// 娛樂聚寶盆：異變奇談的遊戲畫面（整頁）。主程式 app.js 透過 MK_VIEWS.omen 呼叫，樣式在 omen.css，限制在 .omx 裡，class 用 om- 或 omx- 開頭
// 手機：標題列、玩家列、「場面」（現在這個人在哪裡、遇到什麼，大圖加文字，要做的選擇也在這裡）、地圖、可執行的行動、自己、劇本、剛剛發生的事
// 電腦（寬 1100、高 600 以上，和 omen.css 一致）：左邊自己、中間地圖、右邊場面和劇本，每一欄自己捲
// 規則、倒數、保密都以裁判那一邊的引擎為準（src/omen.js）：這裡只照下發的資料畫，按鈕就是引擎列出來的合法動作（P.acts），按了原樣送回去
// 保密：別人的私人目標、暗藏的背叛者、只給某一方看的零件，引擎沒有下發；這裡不推測也不補
// 文字：板塊、事件、角色、劇本的敘述從各主題的 .text.js 拿（OM.packs[主題].text）
// 圖片：tools/omen_cut.py 切到 omen/img/主題/（cover、z-區域、t- 和 s-地點、e-事件、c-角色、f-角色小頭像、i-物品、o-關鍵物、back、haunt、cardback）。還沒有圖的主題不放圖，改用底色和名字的第一個字
(function () {
  var U = null, OM = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var STATS = ["m", "s", "k", "w"], KIND = { phys: ["m", "s"], ment: ["k", "w"] }, KIND_N = { phys: "身體", ment: "精神" };
  var DIR = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, DIR_N = { N: "上", E: "右", S: "下", W: "左" };
  var COL = ["#ff7d9c", "#6cc4ff", "#7fe0ae", "#ffcf66", "#c3a2ff", "#ffa566"];
  // 四組畫風各自的介面配色（omen.css 的 .g-…）
  var GROUP = { tomb: "east", inn: "east", temple: "east", realm: "east", abbey: "west", circus: "west", caravan: "west", yokai: "fancy", giant: "fancy", dream: "fancy" };
  // 有圖的主題和它的內容雜湊（build.py 打包時填入，例如 "school:1a2b3c4d"）
  var ART = {}; "@@OMEN_ART@@".split(" ").forEach(function (x) { var p = x.split(":"); if (p[1]) ART[p[0]] = p[1]; });
  // 畫面狀態，只留在自己的裝置上：zone 正在看哪個區域（null＝跟著自己）、sheet 打開的說明、seen 看過哪些開場和轉折說明
  var st = { gid: "", zone: null, sheet: "", seen: {}, give: false, zoneAt: "" };
  function reset() { st = { gid: "", zone: null, sheet: "", seen: {}, give: false, zoneAt: "", pickOpen: null }; }

  function S() { return U.S(); }
  function esc(x) { return U.esc(x == null ? "" : x); }
  function phone() { return !(innerWidth >= 1100 && innerHeight >= 600); }
  function A(t, n) { return !ART[t] ? "" : window.OM_PIC ? window.OM_PIC(t, n) : "omen/img/" + t + "/" + n + ".webp?v=" + ART[t]; } // OM_PIC：單機試玩檔用，圖包在檔案裡
  function pic(t, n, cls, id) { var u = A(t, n); return u ? '<img class="' + (cls || "") + '"' + (id ? ' id="' + id + '"' : "") + ' src="' + u + '" alt="" draggable="false">' : ""; }
  function btn(a, label, v, cls, dis) { return '<button type="button" class="om-btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + "><span>" + label + "</span></button>"; }
  function raw(a, label, cls, dis) { return '<button type="button" class="om-btn ' + (cls || "") + '" data-a="' + a + '"' + (dis ? " disabled" : "") + "><span>" + label + "</span></button>"; }
  function pn(title, body, cls) { return '<section class="om-pn ' + (cls || "") + '">' + (title ? '<h3 class="om-h">' + title + "</h3>" : "") + body + "</section>"; }
  function PKG(P) { return OM.packs[P.pack]; }
  function tx(P, id) { var t = PKG(P).text[id]; return t == null ? "" : t; }
  // 劇情文字裡的換行是分段：畫面上每段之間留一點空隙
  function ln(t) { return esc(t).replace(/\n+/g, '<span class="omx-br"></span>'); }
  function me() { return S().me; }
  function mine(P) { return P.P[me()] || null; }
  function tdef(P, u) { return PKG(P).tiles[P.tiles[u].k]; }
  function tname(P, u) { return P.tiles[u] ? tdef(P, u).n : "？"; }
  function chr(P, id) { return PKG(P).chars[P.P[id].ch]; }
  function plain(n) { return esc(String(n || "").replace(/🤖\s*/g, "")); }
  function who(P, id) { return id === me() ? "你" : plain(P.names[id]); }
  function whoCh(P, id) { return who(P, id) + "（" + esc(chr(P, id).n) + "）"; }
  function seatCol(P, id) { return COL[P.order.indexOf(id) % COL.length]; }
  // 角色小頭像：有圖用臉，沒圖用名字的第一個字
  function avc(P, c, col, cls) { var C = PKG(P).chars[c]; return '<i class="omx-av ' + (cls || "") + '" style="--c:' + col + '">' + (pic(P.pack, "f-" + c) || esc(Array.from(C.n)[0])) + "</i>"; }
  function av(P, id, cls) { return avc(P, P.P[id].ch, seatCol(P, id), cls); }
  function card(P, id) { var K = PKG(P); return K.items[id] || K.omens[id] || { n: id }; }
  function isOmen(P, id) { return !!PKG(P).omens[id]; }
  function cardPic(P, id, cls) { return pic(P.pack, (isOmen(P, id) ? "o-" : "i-") + id, cls); }
  function monName(P, m) { var sk = m && PKG(P).skins[m.k]; return (sk ? sk.n : "怪物") + (m && m.no ? " " + m.no : ""); }
  // 標記的名字：找用到這種標記的劇本零件
  function tokName(P, tok) { var p = P.scn && P.scn.parts.filter(function (x) { return x.tok === tok || x.id === tok; })[0]; return p ? p.name : "標記"; }
  function partBy(P, id) { return P.scn ? P.scn.parts.filter(function (x) { return x.id === id; })[0] : null; }
  function sideN(P, s) { return PKG(P).sides[s] || s; }

  // 卡片的效果，照資料寫成一句話
  function fxLine(P, e) {
    var N = PKG(P).stats;
    if (e.gain) return N[e.gain] + " +" + (e.n || 1);
    if (e.lose) return N[e.lose] + " −" + (e.n || 1);
    if (e.mod) return "下 " + (e.mod.uses || 1) + " 次檢定多擲 " + e.mod.dice + " 顆骰子";
    if (e.dmg) return "受到 " + e.n + " 點" + KIND_N[e.dmg] + "傷害";
    if (e.draw) return "抽取 1 張" + (e.draw === "item" ? PKG(P).cards.i : e.draw === "omen" ? PKG(P).cards.o : PKG(P).cards.e);
    return "";
  }
  function cardText(P, id) {
    var c = card(P, id), N = PKG(P).stats, out = [];
    if (c.pas) {
      if (c.pas.check) Object.keys(c.pas.check).forEach(function (k) { out.push(N[k] + "檢定多擲 " + c.pas.check[k] + " 顆骰子"); });
      if (c.pas.atk) out.push("攻擊時多擲 " + c.pas.atk + " 顆骰子");
      if (c.pas.arm) out.push("戰鬥落敗時少受 " + c.pas.arm + " 點傷害");
      if (c.pas.spd) out.push("每回合多移動 " + c.pas.spd + " 格");
    }
    if (c.use) out.push((c.once ? "使用後棄置：" : "每回合限用 1 次：") + c.use.map(function (e) { return fxLine(P, e); }).filter(Boolean).join("、"));
    return out.join("；") || "無特殊效果";
  }
  // 擲骰：骰子滾進盤子裡停下來，再顯示合計和落在哪一段門檻。id 用事件的流水號，重畫時不會重播
  // 骰子的圖是 tools/omen_ui 做的連續圖：0 是一個圈、1 和 2 是點
  function needHtml(need, sum) {
    if (!need || !need.length) return "";
    var L = need.slice().sort(function (a, b) { return b - a; }), top = null, out = L.map(function (n) { var t = top == null ? n + " 以上" : n === top - 1 ? "" + n : n + "～" + (top - 1), hit = sum >= n && (top == null || sum < top); top = n; return '<i class="' + (hit ? "hit" : "") + '">' + t + "</i>"; });
    out.push('<i class="low' + (sum < top ? " hit" : "") + '">' + (top - 1 > 0 ? top - 1 + " 以下" : "0") + "</i>");
    return '<span class="om-need">' + out.join("") + "</span>";
  }
  function tray(key, label, d, sum, need, by) {
    return '<div class="om-tray" id="omr-' + key + '"><div class="om-trh">' + (by || "") + "<span>" + label + "</span>" + needHtml(need, sum) + '</div><div class="om-trb"><div class="om-dice' + (d.length > 4 ? " many" : "") + '">' +
      (d.length ? d.map(function (n, i) { return '<i class="om-die v' + n + " " + ((i * 7 + key) % 3 ? "a" : "b") + '" style="--i:' + i + '" role="img" aria-label="' + n + ' 點"></i>'; }).join("") : '<span class="om-nod">沒有骰子可擲</span>') + '</div><p class="om-sum"><small>合計</small><b>' + sum + "</b></p></div></div>";
  }

  // ── 標題列、玩家列 ──
  function top(P) {
    var K = PKG(P), ph = P.step === "explore" ? ["探索階段", "第 " + (P.round + 1) + " 輪"] : P.step === "haunt" ? ["轉折之後", "第 " + P.hr + " 輪，最多 " + P.limit + " 輪"] : P.step === "pick" ? ["選角色", ""] : ["遊戲結束", ""];
    return '<header class="om-top"><div class="om-ttl"><small>異變奇談</small><b>' + esc(K.name) + '</b></div><div class="om-ph"><b>' + ph[0] + "</b>" + (ph[1] ? "<small>" + ph[1] + "</small>" : "") + "</div>" +
      (P.step === "explore" ? '<div class="om-ph om-omn"><b>' + esc(K.cards.o) + " " + P.omens + "／" + K.trigger.max + "</b><small>越多越容易轉折</small></div>" : "") +
      '<button type="button" class="om-menu" data-a="x.sheet" data-v="menu">選單</button></header>';
  }
  function offline(id) { var p = (S().players || []).filter(function (x) { return x.id === id; })[0]; return p ? (p.left ? "已離開" : p.connected === false ? "離線" : "") : ""; }
  // 每個人一個頭像，照行動順序、自己排第一個；點了看屬性和手上的東西
  function seats(P) {
    var ids = P.order.slice(), i = ids.indexOf(me()); if (i > 0) ids = ids.slice(i).concat(ids.slice(0, i));
    return '<nav class="om-seats n' + ids.length + '" aria-label="玩家">' + ids.map(function (id) {
      var p = P.P[id], off = offline(id), side = P.scn && p.side && P.scn.kind !== "coop" && P.scn.kind !== "ffa" ? p.side : "";
      return '<button type="button" class="om-seat' + (id === P.actor ? " on" : "") + (p.alive && !p.out ? "" : " dead") + (side === "T" ? " foe" : "") + '" data-a="x.sheet" data-v="who:' + id + '">' + av(P, id) + "<span><b>" + who(P, id) + "</b><small>" + (off || (p.out ? "已離開" : !p.alive ? "亡靈" : side === "T" ? esc(sideN(P, "T")) : esc(chr(P, id).n))) + "</small></span></button>";
    }).join("") + "</nav>";
  }

  // ── 場面：現在這個人在哪裡、遇到什麼 ──
  // 從輪到這個人開始算，找最後一件主要的事（事件、取得的東西、翻開的板塊、戰鬥）；事件帶來的擲骰、屬性變化、得到的東西列在它下面。沒有就畫他所在的地方
  var MAIN = { event: 1, item: 1, omen: 1, tile: 1, fight: 1 };
  function beat(P) {
    var F = P.feed || [], i = F.length - 1; while (i >= 0 && F[i].t !== "turn") i--;
    var L = F.slice(i + 1), m = -1;
    L.forEach(function (f, k) {
      if (f.t === "moved" && !(m >= 0 && L[m].t === "event")) { m = -1; return; } // 自己走到別的地方：回到「所在的地方」。事件把人帶走的不算
      if (f.t === "roll" && f.why && partBy(P, f.why)) { m = k; return; } // 劇本裡做事的檢定（進行某件事、搜查、離開…）
      if (!MAIN[f.t] || ((f.t === "item" || f.t === "omen") && m >= 0 && L[m].t === "event")) return;
      m = k;
    });
    // 戰鬥：雙方的擲骰在「誰對上誰」前面，一起拿來畫
    var pre = m >= 0 && L[m].t === "fight" ? L.slice(0, m).filter(function (f) { return f.t === "roll" && (f.mon || f.why === "atk" || f.why === "def"); }).slice(-2) : [];
    return { f: m >= 0 ? L[m] : null, pre: pre, x: m >= 0 ? L.slice(m + 1) : [], pid: m >= 0 && L[m].pid && P.P[L[m].pid] ? L[m].pid : P.actor };
  }
  function side2(P, id) { return P.P[id] ? whoCh(P, id) : esc(monName(P, P.mons[id])); }
  function side1(P, id) { return P.P[id] ? who(P, id) : esc(monName(P, P.mons[id])); }
  // 主要的事後面接著發生的：擲骰、屬性變化、結果文字、得到的東西
  function extras(P, b) {
    var N = PKG(P).stats, h = "", chips = "";
    var of = function (f) { return f.pid && f.pid !== b.pid && P.P[f.pid] ? who(P, f.pid) + " " : ""; };
    var flush = function () { if (chips) h += '<div class="om-chips">' + chips + "</div>"; chips = ""; };
    b.x.forEach(function (f) {
      if (f.t === "roll") { flush(); h += tray(f.seq, (f.mon ? esc(monName(P, P.mons[f.mon])) + " " : of(f)) + "擲" + esc(N[f.stat]), f.dice, f.sum, f.need); }
      else if (f.t === "omenRoll") { flush(); h += tray(f.seq, "轉折判定", f.dice, f.sum, [f.tn]) + '<p class="om-res' + (f.go ? " bad" : "") + '">' + (f.go ? "達到 " + f.tn + "，轉折發生了。" : "還沒到 " + f.tn + "，暫時沒事。") + "</p>"; }
      else if (f.t === "story" && tx(P, f.id)) { flush(); h += "<p>" + ln(tx(P, f.id)) + "</p>"; }
      else if (f.t === "stat" && f.d) chips += '<span class="' + (f.d > 0 ? "up" : "dn") + '">' + of(f) + esc(N[f.stat]) + " " + (f.d > 0 ? "+" : "−") + Math.abs(f.d) + "</span>";
      else if (f.t === "item" || f.t === "omen") chips += '<span class="got">' + cardPic(P, f.id) + of(f) + "取得「" + esc(card(P, f.id).n) + "」</span>";
      else if (f.t === "lost") chips += '<span class="got">' + cardPic(P, f.id) + of(f) + "失去「" + esc(card(P, f.id).n) + "」</span>";
      else if (f.t === "mod") chips += '<span class="' + (f.dice > 0 ? "up" : "dn") + '">下 ' + f.uses + " 次檢定" + (f.dice > 0 ? "多擲 " : "少擲 ") + Math.abs(f.dice) + " 顆骰子</span>";
      else if (f.t === "moved") chips += "<span>" + of(f) + "到了「" + esc(tname(P, f.u)) + "」</span>";
      else if (f.t === "down" && P.P[f.pid]) chips += '<span class="dn">' + who(P, f.pid) + " 倒下了</span>";
    });
    flush();
    // 自己的事件擲完骰子、後面什麼都沒有：寫明沒事，才不會以為漏看了結果
    if (b.f.t === "event" && b.pid === me() && b.x.length && b.x[b.x.length - 1].t === "roll" && !P.pending) h += '<p class="om-res">這次沒事，沒有增減。</p>';
    return h;
  }
  function stage(P) {
    var K = PKG(P), b = beat(P), f = b.f, id = b.pid, p = P.P[id], u = f && f.t === "tile" ? f.u : p.pos, T = P.tiles[u], kind = f ? f.t : "place", tag, title, text = "", inset = "", img = "t-" + T.k;
    if (kind === "event") { img = "e-" + f.id; tag = K.cards.e; title = esc(K.events[f.id].n); text = tx(P, "ev." + f.id); }
    else if (kind === "item" || kind === "omen") { tag = "取得" + (kind === "omen" ? K.cards.o : K.cards.i); title = esc(card(P, f.id).n); inset = cardPic(P, f.id); }
    else if (kind === "fight") { tag = "戰鬥"; title = side1(P, f.a) + " 對上 " + side1(P, f.b); }
    else if (kind === "roll") { tag = "檢定"; title = esc(partBy(P, f.why).name); }
    else { tag = (kind === "tile" ? "翻開新的板塊・" : "") + K.zones[T.z]; title = esc(tname(P, u)); text = tx(P, "tile." + T.k); }
    // 只是站在某個地方時，文字先收起來（點圖看介紹），地圖才不會被擠到下面；剛翻開的板塊和事件直接把文字列出來
    var place = kind === "place" && ART[P.pack] && phone(), key = (f ? f.seq : "p" + u + id), body = text && !place ? "<p>" + ln(text) + "</p>" : "";
    if (kind === "item" || kind === "omen") body += '<p class="om-eff">' + esc(cardText(P, f.id)) + "</p>";
    if (kind === "roll") body += tray(f.seq, "擲" + esc(K.stats[f.stat]), f.dice, f.sum, f.need) + (f.need && f.need.length ? '<p class="om-res' + (f.sum >= f.need[0] ? " ok" : "") + '">' + (f.sum >= f.need[0] ? "通過了。" : "沒有通過。") + "</p>" : "");
    if (kind === "fight") {
      body += b.pre.length === 2 ? b.pre.map(function (r, i) { return tray(r.seq, side2(P, i ? f.b : f.a) + " 擲" + esc(K.stats.m), r.dice, r.sum, null); }).join("") : '<p class="om-roll"><span>' + side2(P, f.a) + "</span><b>" + f.am + "</b><span>" + side2(P, f.b) + "</span><b>" + f.bm + "</b></p>";
      body += '<p class="om-res">' + (f.am === f.bm ? "不分勝負。" : side2(P, f.am > f.bm ? f.b : f.a) + " 落敗。") + "</p>";
    }
    if (f) body += extras(P, b);
    body += decide(P);
    return '<section class="om-stage k-' + kind + '"><' + (place ? 'button type="button" data-a="x.sheet" data-v="tile:' + u + '"' : "div") + ' class="om-pic">' + pic(P.pack, img, inset ? "om-dimg" : "", "omp-" + key) + (inset ? '<span class="om-inset" id="omi-' + key + '">' + inset + "</span>" : "") +
      '<span class="om-who">' + av(P, id) + "<b>" + whoCh(P, id) + '</b></span><div class="om-cap"><small>' + esc(tag) + "</small><h2>" + title + "</h2></div></" + (place ? "button" : "div") + ">" + (body ? '<div class="om-txt">' + body + "</div>" : "") + "</section>";
  }
  // 等自己決定的事：事件的選項、受傷時要扣哪一項
  function decide(P) {
    if (!P.pending || P.pending.pid !== me()) return "";
    var p = mine(P), key = function (a) { return JSON.stringify(a); };
    if (P.pending.t === "choice") return '<div class="omx-acts"><div class="omx-opts">' + P.pending.opts.map(function (id, i) { return btn("do", ln(tx(P, id) || id), key({ a: "pick", i: i }), "pri"); }).join("") + "</div></div>";
    var K2 = KIND[P.pending.kind], N = PKG(P).stats, n = P.pending.n;
    return '<div class="omx-acts"><h4 class="om-h4">受到 ' + n + " 點" + KIND_N[P.pending.kind] + "傷害</h4><p>請選擇要扣哪一項屬性。只要有一項降到 0，角色就會倒下。</p><div class=\"omx-opts\">" + P.acts.filter(function (a) { return a.x != null; }).map(function (a) {
      var x = a.x, y = n - x; return btn("do", [x ? N[K2[0]] + " −" + x + "（剩 " + Math.max(0, p.st[K2[0]] - x) + "）" : "", y ? N[K2[1]] + " −" + y + "（剩 " + Math.max(0, p.st[K2[1]] - y) + "）" : ""].filter(Boolean).join("、"), key(a), p.st[K2[0]] - x <= 0 || p.st[K2[1]] - y <= 0 ? "warn" : "pri");
    }).join("") + "</div></div>";
  }
  function now(P) {
    var a = P.actor, my = a === me(), p = mine(P), O = P.P[a], t, sub = "";
    if (P.pending) t = my ? (P.pending.t === "choice" ? "請選擇" : "請分配傷害") : "等 " + whoCh(P, a) + (P.pending.t === "choice" ? " 選擇" : " 分配傷害");
    else if (my) {
      t = p.alive ? "輪到你行動" : "輪到你（亡靈）";
      sub = p.alive ? "還可以移動 " + O.left + " 格" + (P.step === "haunt" && P.me.attacks > 1 ? "，這回合可以攻擊 " + P.me.attacks + " 次" : "") : "亡靈每回合最多移動 2 格，還能幫助或干擾同一塊板塊上的一個人";
    } else t = "等 " + whoCh(P, a) + " 行動" + (O && !O.alive ? "（亡靈）" : "");
    return '<div class="om-now' + (my ? " my" : "") + '" role="status"><p><b>' + t + "</b>" + (sub ? "<span>" + sub + "</span>" : "") + "</p>" + U.timerBar() + "</div>";
  }

  // ── 地圖 ──
  // 每一塊板塊上的記號：劇本零件用到的地點
  function marks(P) {
    var M = {}, add = function (u, t, cls) { if (!u) return; (M[u] = M[u] || []).push({ t: t, c: cls || "" }); };
    if (!P.scn) return M;
    P.scn.parts.forEach(function (p) {
      if (!p.on && P.step !== "over") return;
      var n = esc(p.name);
      if (p.part === "task") p.sites.forEach(function (s) { if (s.n < p.need) add(s.u, n + " " + s.n + "／" + p.need, "task"); });
      if (p.part === "collect") { for (var u in P.tiles) if ((P.tiles[u].tok || {})[p.tok] > 0) add(u, n + " ×" + P.tiles[u].tok[p.tok], "tok"); if (p.dst) add(p.dst, "交付：" + n, "dst"); }
      if (p.part === "search" && !p.found) p.sites.forEach(function (u) { if (p.no.indexOf(u) < 0) add(u, "可以搜查：" + n, "find"); });
      if (p.part === "search" && p.at) add(p.at, n, "task");
      if (p.part === "escape" && p.exit) add(p.exit, "出口", "exit");
      if (p.part === "hold") (p.sites || [p.site]).forEach(function (u) { add(u, n, "hold"); });
      if (p.part === "vigil" || p.part === "supply" || p.part === "alarm" || p.part === "ratings") p.sites.forEach(function (u) { add(u, n, "hold"); });
      if (p.part === "curfew") p.sites.forEach(function (u) { add(u, "可以避開「" + n + "」", "safe"); });
      if (p.part === "heave" && p.need > 1) p.sites.forEach(function (u) { add(u, "要 " + p.need + " 個人一起", "find"); });
      if (p.part === "drift") p.sites.forEach(function (u) { add(u, "被" + n + "封住，要先清開", "find"); });
      if (p.part === "candle") p.sites.forEach(function (u) { add(u, "可以補滿「" + n + "」", "safe"); });
      if (p.part === "seal") { p.sites.forEach(function (x, i) { if (!x.on) add(x.u, n + (p.order ? "：第 " + (p.order.indexOf(x.u) + 1) + " 個" : ""), "task"); }); if (p.rune && !p.order) add(p.rune, "可以查出順序", "find"); }
    });
    return M;
  }
  function zoneOf(P) {
    var p = mine(P), z = st.zone;
    if (!z || !PKG(P).zones[z]) z = p ? P.tiles[p.pos].z : Object.keys(PKG(P).zones)[0];
    return z;
  }
  function mapHtml(P) {
    var K = PKG(P), z = zoneOf(P), p = mine(P), my = P.actor === me() && !P.pending && P.step !== "over", M = marks(P), tide = null;
    if (P.scn) P.scn.parts.forEach(function (x) { if (x.part === "tide") tide = x; });
    var here = p ? P.tiles[p.pos] : null, moves = {}, vias = [];
    if (my) P.acts.forEach(function (a) { if (a.a !== "move") return; if (a.dir) moves[a.dir] = 1; else vias.push(a.via); });
    // 這個區域的格子：翻開的板塊，加上自己這一步可以走進去的未知出口
    var cells = {}, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, put = function (x, y, o) { cells[x + "," + y] = o; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); };
    for (var u in P.tiles) { var t = P.tiles[u]; if (t.z === z) put(t.x, t.y, { t: t }); }
    if (here && here.z === z) Object.keys(moves).forEach(function (d) { var x = here.x + DIR[d][0], y = here.y + DIR[d][1]; if (!cells[x + "," + y]) put(x, y, { dir: d }); else cells[x + "," + y].dir = d; });
    var tabs = '<div class="omx-zones" role="tablist">' + Object.keys(K.zones).map(function (k) {
      var n = P.order.filter(function (id) { return P.tiles[P.P[id].pos].z === k && P.P[id].alive && !P.P[id].out; }).length, zu = A(P.pack, "z-" + k);
      return '<button type="button" role="tab" aria-selected="' + (k === z) + '" class="' + (k === z ? "on" : "") + (tide && tide.z === k ? " tide" : "") + '" data-a="x.zone" data-v="' + k + '"' + (zu ? ' style="--z:url(&quot;' + zu + '&quot;)"' : "") + "><b>" + esc(K.zones[k]) + "</b>" + (p && P.tiles[p.pos].z === k ? "<small>你在這裡</small>" : n ? "<small>" + n + " 人</small>" : "") + "</button>";
    }).join("") + "</div>";
    var bg = A(P.pack, "z-" + z), open = '<div class="omx-mapb"' + (bg ? ' style="--z:url(&quot;' + bg + '&quot;)"' : "") + '><div class="omx-mapw">';
    if (minX > maxX) return '<section class="om-map">' + tabs + open + '<div class="omx-map empty">這個區域還沒有翻開任何板塊。</div></div></div></section>';
    var w = maxX - minX + 1, hgt = maxY - minY + 1, g = "";
    for (var y = minY; y <= maxY; y++) for (var x = minX; x <= maxX; x++) {
      var c = cells[x + "," + y], pos = 'style="grid-column:' + (x - minX + 1) + ";grid-row:" + (y - minY + 1) + '"';
      if (!c) continue;
      if (!c.t) { g += '<button type="button" class="omx-t new" ' + pos + ' data-a="x.move" data-v="' + c.dir + '">' + pic(P.pack, "back", "om-ti") + "<b>往" + DIR_N[c.dir] + "探索</b></button>"; continue; }
      var T = c.t, D = K.tiles[T.k], ppl = P.order.filter(function (id) { return P.P[id].pos === T.u && !P.P[id].out; }), mon = Object.keys(P.mons).filter(function (m) { return P.mons[m].pos === T.u; });
      var cls = "omx-t" + (p && p.pos === T.u ? " here" : "") + (c.dir ? " go" : "") + (M[T.u] ? " mk" : "");
      g += '<button type="button" class="' + cls + '" ' + pos + ' data-a="x.' + (c.dir ? "move" : "tile") + '" data-v="' + (c.dir || T.u) + '" data-u="' + T.u + '">' + pic(P.pack, "s-" + T.k, "om-ti") +
        ((M[T.u] || []).length || T.loot || T.via.length ? '<span class="omx-mk">' + (M[T.u] || []).map(function (m) { return '<em class="' + m.c + '">' + String(m.t).replace(/\d+／\d+/g, '<span class="om-nb">$&</span>') + "</em>"; }).join("") + (T.loot ? '<em class="loot">地上有 ' + T.loot + " 張卡</em>" : "") + (T.via.length ? '<em class="via">通往' + T.via.map(function (v) { return esc(K.zones[P.tiles[v].z]); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("、") + "</em>" : "") + "</span>" : "") +
        '<span class="omx-pp">' + ppl.map(function (id) { return av(P, id, (P.P[id].alive ? "" : "gh") + (id === me() ? " me" : "")); }).join("") +
        mon.map(function (m) { return '<i class="mo' + (P.mons[m].stun ? " st" : "") + '" title="' + esc(monName(P, P.mons[m])) + '">怪</i>'; }).join("") + "</span><b>" + esc(D.n) + "</b></button>";
    }
    // 通道：兩塊相鄰而且兩邊都有出口，中間接一段地板；還沒翻開的出口畫半段，往外沒入暗處
    Object.keys(cells).forEach(function (k) {
      var c = cells[k], x = +k.split(",")[0], y = +k.split(",")[1]; if (!c.t) return;
      "NESW".split("").forEach(function (d) {
        if (c.t.d.indexOf(d) < 0) return;
        var q = cells[(x + DIR[d][0]) + "," + (y + DIR[d][1])], back = { N: "S", S: "N", E: "W", W: "E" }[d], full = q && (!q.t || q.t.d.indexOf(back) >= 0);
        if ((q && !full) || (q && q.t && (d === "N" || d === "W"))) return; // 對面沒有出口就不通；兩塊都翻開的只畫一次
        g += '<i class="om-ps ' + d + (full ? "" : " stub") + '" style="grid-column:' + (x - minX + 1) + ";grid-row:" + (y - minY + 1) + '"></i>';
      });
    });
    var viaBtns = vias.map(function (v) { return btn("via", "走到「" + esc(tname(P, v)) + "」（" + esc(K.zones[P.tiles[v].z]) + "）", v, ""); }).join("");
    return '<section class="om-map">' + tabs + open + '<div class="omx-map" style="--w:' + w + ";--h:" + hgt + '">' + g + "</div></div></div>" +
      (my && p && here.z === z ? '<p class="omx-tip">' + (Object.keys(moves).length ? "亮起的板塊都能走。寫著「探索」的是還沒翻開的出口。" : P.P[me()].left > 0 ? "這裡沒有可通行的出口。" : "這回合不能再移動了。") + "</p>" : "") + (viaBtns ? '<div class="omx-opts omx-via">' + viaBtns + "</div>" : "") + "</section>";
  }

  // ── 現在可以做的事（引擎列出來的合法動作） ──
  function actLabel(P, a) {
    var p = partBy(P, a.id), n = p ? "「" + esc(p.name) + "」" : "";
    switch (a.op) {
      case "pick": return "拿取" + n; case "give": return "交付" + n; case "try": return "進行" + n; case "search": return "搜查這裡"; case "leave": return "從這裡離開";
      case "sab": return "暗中破壞"; case "accuse": return "指認 " + whoCh(P, a.t); case "refill": return "補充" + n; case "vent": return "放掉" + n; case "reset": return "降低" + n; case "trip": return "推高" + n;
      case "trade": return "交出「" + esc(card(P, a.card).n) + "」抵 1 次"; // 抵的是同一個地點那件要做的事，按鈕就排在它上面，不再重複寫名稱（手機上會太長） case "snatch": return "拿走 " + whoCh(P, a.t) + " 的 1 件物品";
      case "anchor": return "站穩（下一次" + n + "留在原地）";
      case "dig": return "清開" + n; case "bury": return "用" + n + "封住這裡";
      case "light": return "補滿" + n; case "snuff": return "弄熄 " + whoCh(P, a.t) + " 的" + n;
      case "stunt": return "作效果（自己受 1 點傷）"; case "block": return "壓低" + n; case "read": return "查出順序"; case "turn": return "啟動" + n;
      case "order": return "命令" + esc(monName(P, P.mons[a.mon])) + "去追 " + whoCh(P, a.t);
    }
    return "行動";
  }
  function actsHtml(P) {
    var p = mine(P); if (!p || P.step === "over" || (P.pending && P.pending.pid === me())) return ""; // 等自己決定的事放在場面裡（decide）
    var L = P.acts, key = function (a) { return JSON.stringify(a); }, h = "", main = [], more = [], gives = [], acc = [];
    L.forEach(function (a) {
      if (a.a === "move") return;
      if (a.a === "end") return;
      if (a.a === "give") return gives.push(a);
      if (a.a === "part" && a.op === "accuse") return acc.push(a);
      if (a.a === "attack") return main.push(btn("do", "攻擊 " + (P.P[a.t] ? whoCh(P, a.t) : esc(monName(P, P.mons[a.t]))), key(a), "warn"));
      if (a.a === "loot") return main.push(btn("do", "撿起地上的卡", key(a)));
      if (a.a === "use") return more.push(btn("do", "使用「" + esc(card(P, a.card).n) + "」", key(a)));
      if (a.a === "ghost") return main.push(btn("do", (a.mode === "aid" ? "幫助 " : "干擾 ") + whoCh(P, a.t), key(a), a.mode === "aid" ? "" : "warn"));
      if (a.a === "part") return main.push(btn("do", actLabel(P, a), key(a), a.op === "order" || a.op === "vent" || a.op === "trip" || a.op === "block" || a.op === "sab" || a.op === "snuff" || a.op === "bury" || a.op === "snatch" ? "warn" : "pri"));
    });
    if (gives.length) more.push(btn("give", st.give ? "收起" : "交給同一塊板塊上的人", null, ""));
    if (acc.length) more.push(btn("sheet", "指認背叛者", "accuse"));
    h = main.join("") + more.join("");
    if (st.give && gives.length) h += '<div class="omx-give">' + gives.map(function (a) { return btn("do", "「" + esc(card(P, a.card).n) + "」→ " + whoCh(P, a.to), key(a), ""); }).join("") + "</div>";
    // 合力：站在要做事的地點、人數卻不夠時，說明為什麼沒有那個按鈕
    var note = "";
    if (P.actor === me() && P.scn) P.scn.parts.forEach(function (q) {
      if (q.part !== "heave" || !q.on || q.here == null) return;
      var of = P.scn.parts.filter(function (x) { return x.id === q.of; })[0];
      note += '<p class="omx-evd">「' + esc(of ? of.name : "") + "」要 " + q.need + " 個人站在同一塊板塊上才能行動，目前只有 " + q.here + " 個人。</p>";
    });
    if (!h && !note) return "";
    return pn(P.actor === me() ? "可執行的行動" : "其他人的回合也能做", note + (h ? '<div class="omx-opts">' + h + "</div>" : ""), "omx-acts");
  }
  // 結束回合：手機固定在畫面最下面，電腦在左欄最下面
  function endBar(P) {
    if (P.step === "over" || P.pending) return "";
    var end = P.acts.filter(function (a) { return a.a === "end"; })[0];
    return end ? '<div class="om-end">' + btn("do", "結束回合", JSON.stringify(end), "pri big") + "</div>" : "";
  }

  // ── 自己的角色 ──
  function statBar(P, st0) {
    var N = PKG(P).stats, max = PKG(P).statMax || 8;
    return '<div class="omx-st">' + STATS.map(function (k) { return '<span class="' + (st0[k] <= 2 ? "low" : "") + '"><small>' + esc(N[k]) + "</small><b>" + st0[k] + '</b><i style="--v:' + Math.round(100 * st0[k] / max) + '%"></i></span>'; }).join("") + "</div>";
  }
  function hand(P, list) { return list.map(function (id) { var im = cardPic(P, id); return '<button type="button" class="omx-c' + (isOmen(P, id) ? " om" : "") + (im ? "" : " nopic") + '" data-a="x.sheet" data-v="card:' + id + '">' + im + "<span>" + esc(card(P, id).n) + "</span></button>"; }).join(""); }
  function meHtml(P) {
    var p = mine(P); if (!p) return "";
    var C = chr(P, me()), K = PKG(P), cards = p.items.concat(p.omens), toks = Object.keys(p.toks || {}).filter(function (k) { return p.toks[k] > 0; }), por = pic(P.pack, "c-" + p.ch, "om-por");
    var side = P.scn ? '<span class="omx-side s' + (p.side || "") + '">' + esc(sideN(P, p.side)) + "</span>" : "";
    return pn("", '<div class="om-meh' + (por ? "" : " nopic") + '">' + (por || av(P, me())) + '<div class="om-men"><b>' + esc(C.n) + "</b><small>" + esc(C.job) + (p.alive ? "" : "・已經倒下（亡靈）") + "</small>" + side + "</div></div>" + statBar(P, p.st) + btn("sheet", "看私人目標", "sec", "") +
      '<div class="om-hand"><h4 class="om-h4">手上的東西</h4><div class="omx-cards">' + (cards.length ? hand(P, cards) : '<p class="omx-none">還沒有' + esc(K.cards.i) + "。</p>") +
      toks.map(function (k) { return '<span class="omx-c tk nopic"><span>' + esc(tokName(P, k)) + " ×" + p.toks[k] + "</span></span>"; }).join("") + "</div></div>" +
      (P.me && P.me.mods && P.me.mods.length ? '<p class="omx-tip">下一次檢定：' + P.me.mods.map(function (m) { return (m.dice > 0 ? "多擲 " : "少擲 ") + Math.abs(m.dice) + " 顆骰子"; }).join("、") + "</p>" : ""), "om-me");
  }

  // ── 剛剛發生的事：最近幾個回合翻到的板塊、事件、取得的東西（附小圖），下面是引擎寫的文字紀錄最後幾行 ──
  function feedHtml(P) {
    var K = PKG(P), F = P.feed || [], out = [];
    F.forEach(function (f) {
      var w = f.pid && P.P[f.pid] ? whoCh(P, f.pid) : "";
      if (f.t === "tile") out.push({ i: "s-" + P.tiles[f.u].k, h: w + " 翻開了「" + esc(tname(P, f.u)) + "」" });
      else if (f.t === "event") out.push({ i: "e-" + f.id, h: w + " 遇到事件「" + esc(K.events[f.id].n) + "」" });
      else if (f.t === "item" || f.t === "omen") out.push({ i: (f.t === "omen" ? "o-" : "i-") + f.id, h: w + " 取得「" + esc(card(P, f.id).n) + "」" });
      else if (f.t === "haunt") out.push({ i: "haunt", h: "轉折發生" });
    });
    out = out.slice(-5).reverse();
    var logs = (P.log || []).slice(-6).reverse();
    if (!out.length && !logs.length) return "";
    return pn("剛剛發生的事", (out.length ? '<div class="omx-feed">' + out.map(function (x) { return "<div>" + pic(P.pack, x.i) + "<p>" + x.h + "</p></div>"; }).join("") + "</div>" : "") +
      (logs.length ? '<ul class="omx-log">' + logs.map(function (t) { return "<li>" + plain(t) + "</li>"; }).join("") + "</ul>" : ""), "omx-fd");
  }

  // ── 劇本：目標、特殊規則、進度 ──
  function scnHtml(P, full) {
    var s = P.scn, K = PKG(P), p = mine(P); if (!s) return "";
    var kind = { coop: "全員合作", traitor: "背叛者一人（公開）", hidden: "背叛者一人（隱藏）", ffa: "各自爭勝" }[s.kind];
    var h = '<div class="omx-scn-t"><small>' + esc(K.threads[s.th]) + "・" + kind + "</small><b>" + ln(tx(P, "scn." + s.id + ".title")) + "</b></div><p>" + ln(tx(P, "scn." + s.id + ".premise")) + "</p>";
    if (s.traitor) h += '<p class="omx-tr">' + (s.traitor === me() ? "你是" + esc(sideN(P, "T")) + "。" + (s.open || P.step === "over" ? "" : "目前只有你知道。") : esc(sideN(P, "T")) + "是 " + whoCh(P, s.traitor) + "。") + "</p>";
    else if (s.kind === "hidden") h += '<p class="omx-tr">' + esc(sideN(P, "T")) + "尚未公開。任何人都能指認。每輪結束時，若過半數玩家指認同一人，就會公開他的身分。</p>";
    Object.keys(s.goals).forEach(function (side) {
      h += '<div class="omx-goal' + (p && p.side === side ? " my" : "") + '"><small>' + esc(sideN(P, side)) + "的目標" + (p && p.side === side ? "（你這一方）" : "") + "</small><p>" + esc(s.goals[side]) + "</p>" + (s.buffs[side] ? "<p><i>加成：" + esc(s.buffs[side]) + "</i></p>" : "") + "</div>";
    });
    var rules = s.parts.filter(function (x) { return ["hazard", "infect", "hidden", "monster", "supply", "curfew", "tide", "candle", "spot", "drift", "barter", "heave", "swap"].indexOf(x.part) >= 0 && x.rule; });
    if (rules.length) h += '<div class="omx-goal"><small>特殊規則</small>' + rules.map(function (x) { return "<p>" + esc(x.rule) + "</p>"; }).join("") + "</div>";
    return full ? h : pn("這一局的劇本", '<div class="omx-scn">' + h + "</div>", "omx-sc");
  }
  // 進度條：一眼看得到的數字（倒數、存量、警報、收視率、守夜、佔領）
  function meters(P) {
    if (!P.scn || P.step === "over") return "";
    var out = [], many = P.scn.parts.filter(function (x) { return x.part === "collect" && x.dst; }).length > 1;
    P.scn.parts.forEach(function (x) {
      var n = esc(x.name);
      if (x.part === "timer") out.push({ n: n, v: "還有 " + x.left + " 輪", c: x.left <= 2 ? "bad" : "" });
      if (x.part === "supply") out.push({ n: n, v: x.pool + "／" + x.max + "（每輪 −" + x.use + "）", c: x.pool <= x.use ? "bad" : "" });
      if (x.part === "ratings") out.push({ n: n, v: x.n + "（每輪 −" + x.use + "）", c: x.n <= x.use ? "bad" : "" });
      if (x.part === "alarm") out.push({ n: n, v: x.n + "／" + x.max, c: x.n >= x.max - 1 ? "bad" : "" });
      if (x.part === "vigil") out.push({ n: n, v: "無人看守 " + x.n + "／" + x.max + " 次", c: x.n >= x.max - 1 ? "bad" : "" });
      if (x.part === "hold") out.push({ n: n, v: x.n + "／" + x.rounds + " 輪", c: "" });
      if (x.part === "curfew") out.push({ n: n, v: x.left === 0 ? "本輪結束時響起" : "再 " + x.left + " 輪後響起", c: x.left === 0 ? "bad" : "" });
      if (x.part === "candle" && x.lit[me()] !== undefined && mine(P) && mine(P).alive) out.push({ n: n, v: x.lit[me()] > 0 ? "你的還能撐 " + x.lit[me()] + " 輪" : "你的已用完，每輪受到 " + x.dmg + " 點傷", c: x.lit[me()] <= 1 ? "bad" : "" });
      if (x.part === "spot" && x.at && P.P[x.at]) out.push({ n: n, v: "本輪結束時照向 " + (x.at === me() ? "你" : whoCh(P, x.at)) + " 身上", c: x.at === me() ? "bad" : "" });
      if (x.part === "drift") out.push({ n: n, v: (x.left === 0 ? "本輪結束時封鎖一處" : "再 " + x.left + " 輪後封鎖一處") + (x.sites.length ? "，現在封住 " + x.sites.length + " 處" : ""), c: x.sites.length ? "bad" : "" });
      if (x.part === "swap") out.push({ n: n, v: (x.left === 0 ? "本輪結束時交換位置" : "再 " + x.left + " 輪後交換位置") + (x.fixed ? "，你已經站穩" : ""), c: x.left === 0 && !x.fixed ? "bad" : "" });
      if (x.part === "tide") out.push({ n: n, v: "目前位於" + esc(PKG(P).zones[x.z]), c: "" });
      if (x.part === "collect" && x.dst) out.push({ n: n + (many && x.side ? "（" + esc(sideN(P, x.side)) + "）" : ""), v: "已交付 " + x.got + "／" + x.need, c: "" });
      if (x.part === "monster") out.push({ n: n, v: "還有 " + x.left + " 個", c: "" });
    });
    if (!out.length) return "";
    return '<div class="omx-meters">' + out.map(function (o) { return '<span class="' + o.c + '"><small>' + o.n + "</small><b>" + o.v + "</b></span>"; }).join("") + "</div>";
  }

  // ── 結局 ──
  function endHtml(P) {
    var r = P.result; if (!r) return "";
    return (P.scn ? pn("這一局的劇本", '<div class="omx-scn">' + scnHtml(P, true) + "</div>") : "") +
      pn("每個人的結局", '<div class="omx-ends">' + P.order.map(function (id) {
        var e = (r.ends || {})[id] || {}, C = chr(P, id), win = (r.winners || []).indexOf(id) >= 0;
        return '<div class="' + (win ? "win" : "") + '">' + (pic(P.pack, "c-" + P.P[id].ch, "om-por") || av(P, id)) + "<div><b>" + who(P, id) + "・" + esc(C.n) + (win ? "（獲勝）" : "") + "</b><small>" + (e.out ? "已經離開" : e.alive ? "活到最後" : "中途倒下") + "</small>" +
          (e.sec ? "<small>私人目標：" + ln(tx(P, "sec." + e.sec)) + "</small><p>" + (e.ok ? "達成。" : "沒有達成。") + ln(tx(P, e.text)) + "</p>" : "") + "</div></div>";
      }).join("") + "</div>");
  }
  function endView(P) {
    var s = S(), f = P.final || {}, r = P.result || {}, host = s.hostId === s.me, win = (r.winners || []).indexOf(me()) >= 0;
    return top(P) + '<div class="om-over"><section class="om-stage k-end"><div class="om-pic">' + pic(P.pack, "haunt") + '<div class="om-cap"><small>' + (win ? "你獲勝了" : "遊戲結束") + "</small><h2>" + esc(f.big || (r.side && r.side !== "S" ? sideN(P, r.side) + "獲勝" : "遊戲結束")) + "</h2></div></div>" +
      '<div class="om-txt">' + (r.winners && r.winners.length ? "<p>獲勝的人：" + r.winners.map(function (id) { return whoCh(P, id); }).join("、") + "</p>" : "<p>沒有人獲勝。</p>") + (r.why ? "<p>" + esc(r.why) + "</p>" : "") + "</div></section>" + endHtml(P) + '</div><div class="om-end' + (host || U.demo ? "" : " wait") + '">' +
      (U.demo ? raw("dm.again", "再玩一局", "pri big") : host ? raw("again", "再玩一局", "pri big") + raw("restart", "返回房間", "big") : '<p class="omx-tip">等待房主開始下一局。</p>' + btn("sheet", "離開房間", "leave", "big")) + "</div>";
  }

  // ── 說明視窗 ──
  function sheetBox(title, body, foot, art, cls) {
    return '<div class="om-dim" data-a="x.sheet" data-v=""></div><div class="omx-sheet ' + (cls || "") + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="om-sb">' + (art ? '<div class="om-pic">' + art + (cls === "om-card" ? "" : '<div class="om-cap"><h2>' + esc(title) + "</h2></div>") + "</div>" : "<h2>" + esc(title) + "</h2>") + '<div class="om-sbt">' + (art && cls === "om-card" ? "<h2>" + esc(title) + "</h2>" : "") + body + '</div></div><div class="om-sf">' + (foot || btn("sheet", "關閉", "", "pri")) + "</div></div>";
  }
  function sheetHtml(P) {
    var K = P && PKG(P), p = P && mine(P), s = st.sheet, k, id, R = (window.MK_RULES || {}).omen || {}, ss = S();
    if (P && p && P.step !== "over" && P.step !== "pick") {
      // 開場：這一局第一次進來時跳出來
      if (!st.seen["i" + st.gid]) {
        var C = chr(P, me());
        return sheetBox("你扮演 " + C.n, '<p class="om-eff">' + esc(C.job) + "</p><p>" + ln(tx(P, "ch." + p.ch)) + "</p>" + statBar(P, p.st) +
          '<div class="omx-goal my"><small>你的私人目標（只有你知道）</small><p>' + ln(tx(P, "sec." + P.me.sec)) + '</p></div><p class="omx-tip">一起探索這個地方。取得' + esc(K.cards.o) + "時要進行轉折判定。等轉折發生，這一局的劇本和各自的目標就會揭曉。</p>", btn("seen", "開始探索", "i", "pri"), pic(P.pack, "c-" + p.ch), "om-char");
      }
      // 轉折：劇本揭曉
      if (P.scn && !st.seen["h" + st.gid]) return sheetBox("轉折發生", '<div class="omx-scn">' + scnHtml(P, true) + "</div>", btn("seen", "知道了", "h", "pri"), pic(P.pack, "haunt"));
    }
    if (!s) return "";
    var li = function (x) { return "<li>" + esc(x) + "</li>"; }, host = ss.hostId === ss.me && ss.status === "playing", cancel = btn("sheet", "取消", "", "");
    if (s === "menu") return sheetBox("選單", U.demo ? '<div class="om-list">' + btn("sheet", "遊戲規則", "rules") + btn("sheet", "對局紀錄", "log") + raw("dm.home", "換一個主題") + "</div>" : '<p class="om-room">房號 <b>' + esc(ss.code) + '</b></p><div class="om-vol">' + U.vol() + "</div>" + (host && ss.botPace && ss.botPace.on ? '<h4 class="om-h4">電腦思考時間</h4><div class="om-pace">' + U.paceSeg() + "</div>" : "") +
      '<div class="om-list">' + btn("sheet", "遊戲規則", "rules") + btn("sheet", "對局紀錄", "log") + (host ? btn("sheet", "結束本局", "abort") : "") + btn("sheet", "離開房間", "leave") + "</div>");
    if (s === "rules") return sheetBox("遊戲規則", "<p>" + esc(R.intro || "") + '</p><h4 class="om-h4">遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + '</ol><h4 class="om-h4">勝利條件</h4><ul>' + (R.win || []).map(li).join("") + "</ul>" + (R.tips ? '<h4 class="om-h4">補充說明</h4><ul>' + R.tips.map(li).join("") + "</ul>" : ""));
    if (s === "log" && P) return sheetBox("對局紀錄", '<ul class="omx-log">' + (P.log || []).slice().reverse().map(function (t) { return "<li>" + plain(t) + "</li>"; }).join("") + "</ul>");
    if (s === "abort") return sheetBox("結束本局？", "<p>所有玩家將返回房間，本局不計分。</p>", cancel + raw("abortYes", "結束", "warn"));
    if (s === "leave") return sheetBox("離開房間？", "<p>" + (ss.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(ss.code) + "，即可返回本局。") + "</p>", cancel + raw("leaveYes", "離開", "warn"));
    if (!P || P.step === "pick") return "";
    if (s === "sec" && p) return sheetBox("你的私人目標", "<p>" + ln(tx(P, "sec." + P.me.sec)) + '</p><p class="omx-tip">這個目標只有你看得到。遊戲結束時，是否完成目標會決定你的個人結局。</p>');
    if (s === "accuse") { var L = P.acts.filter(function (a) { return a.a === "part" && a.op === "accuse"; }); return sheetBox("指認背叛者", '<p>你覺得誰是' + esc(sideN(P, "T")) + '？每人一次只能指認一人，隨時可以改。每輪結束時，若過半數玩家指認同一人，就會公開他的身分。</p><div class="omx-opts">' + L.map(function (a) { return btn("do", whoCh(P, a.t) + (p.acc === a.t ? "（你現在指認的人）" : ""), JSON.stringify(a), "warn"); }).join("") + "</div>", btn("sheet", "先不指認", "", "")); }
    k = s.split(":")[0]; id = s.slice(k.length + 1);
    if (k === "card") return sheetBox(card(P, id).n, '<p class="om-eff">' + esc(isOmen(P, id) ? K.cards.o : K.cards.i) + "</p><p>" + esc(cardText(P, id)) + "</p>", "", cardPic(P, id), "om-card");
    if (k === "tile" && P.tiles[id]) {
      var T = P.tiles[id], D = K.tiles[T.k], ppl = P.order.filter(function (x) { return P.P[x].pos === id && !P.P[x].out; }), M = marks(P)[id] || [];
      return sheetBox(D.n, '<p class="om-eff">' + esc(K.zones[T.z]) + "</p><p>" + ln(tx(P, "tile." + T.k)) + "</p>" + (ppl.length ? "<p>在這裡的人：" + ppl.map(function (x) { return whoCh(P, x); }).join("、") + "</p>" : "") + (M.length ? "<p>" + M.map(function (m) { return m.t; }).join("、") + "</p>" : "") + (T.loot ? "<p>地上有 " + T.loot + " 張卡。</p>" : ""), "", pic(P.pack, "t-" + T.k));
    }
    if (k === "who" && P.P[id]) {
      var q = P.P[id], C2 = chr(P, id), cs = q.items.concat(q.omens);
      return sheetBox(who(P, id) + "・" + C2.n, '<p class="om-eff">' + esc(C2.job) + (q.alive ? "" : "・已經倒下") + "</p><p>" + ln(tx(P, "ch." + q.ch)) + "</p>" + statBar(P, q.st) + "<p>在「" + esc(tname(P, q.pos)) + "」" + (P.scn && q.side ? "，" + esc(sideN(P, q.side)) : "") + "。</p>" + '<h4 class="om-h4">手上的東西</h4><div class="omx-cards">' + (cs.length ? hand(P, cs) : '<p class="omx-none">沒有。</p>') + "</div>", "", pic(P.pack, "c-" + q.ch), "om-char");
    }
    return "";
  }

  // ── 選角色（遊戲開始前）：一個角色一列、四項屬性並排，方便比較；點一列展開大圖、介紹和「選這個角色」。電腦版左邊列表、右邊大圖 ──
  function pickHtml(P) {
    var K = PKG(P), N = K.stats, my = P.P[me()], can = {}, by = {}, ph = phone(), cv = pic(P.pack, "cover");
    (P.acts || []).forEach(function (a) { if (a.a === "choose") can[a.ch] = a; });
    P.order.forEach(function (id) { if (P.P[id].ch) by[P.P[id].ch] = id; });
    var nameOf = function (id) { return id === me() ? "你" : plain(P.names[id]); };
    var wait = P.order.filter(function (id) { return !P.P[id].ch && P.auto.indexOf(id) < 0; }), keys = Object.keys(K.chars);
    var open = st.pickOpen == null ? (my && my.ch) || (ph ? "" : keys[0]) : st.pickOpen;
    var detail = function (c) {
      var C = K.chars[c], w = by[c], mineIt = w === me(), por = pic(P.pack, "c-" + c, "om-por", "omc-" + c);
      return '<div class="omx-pd' + (mineIt ? " mine" : "") + '">' + (por ? '<div class="om-pic">' + por + '<div class="om-cap"><small>' + esc(C.job) + "</small><h2>" + esc(C.n) + "</h2></div></div>" : "<small>" + esc(C.job) + "</small>") + (tx(P, "ch." + c) ? "<p>" + ln(tx(P, "ch." + c)) + "</p>" : "") + (ph ? "" : statBar(P, C.st)) +
        (mineIt ? '<div class="omx-pcs on">你選了這個角色</div>' : w ? '<div class="omx-pcs">' + nameOf(w) + " 選了這個角色</div>" : can[c] ? '<div class="omx-opts">' + btn("do", my && my.ch ? "改選這個角色" : "選這個角色", JSON.stringify(can[c]), "pri big") + "</div>" : "") + "</div>";
    };
    var rows = '<div class="omx-prh"><span>點選角色查看介紹</span><span class="omx-prs">' + STATS.map(function (k) { return "<small>" + esc(N[k]) + "</small>"; }).join("") + "</span></div>";
    keys.forEach(function (c, i) {
      var C = K.chars[c], w = by[c], mineIt = w === me(), isOpen = open === c;
      rows += '<button type="button" class="omx-pr' + (isOpen ? " open" : "") + (mineIt ? " mine" : w ? " taken" : "") + '" data-a="x.pickopen" data-v="' + esc(c) + '">' +
        avc(P, c, COL[i % COL.length]) + '<span class="omx-prn"><b>' + esc(C.n) + "</b><small>" + (mineIt ? "你選的" : w ? nameOf(w) + " 選了" : esc(C.job)) + "</small></span>" +
        '<span class="omx-prs">' + STATS.map(function (k) { return '<b class="' + (C.st[k] >= 5 ? "hi" : C.st[k] <= 2 ? "lo" : "") + '">' + C.st[k] + "</b>"; }).join("") + "</span></button>";
      if (isOpen && ph) rows += detail(c);
    });
    var intro = '<section class="om-stage k-pick">' + (cv ? '<div class="om-pic">' + cv + '<div class="om-cap"><small>選角色</small><h2>' + esc(K.name) + "</h2></div></div>" : "") + '<div class="om-txt"><p>' + ln(K.tagline) + '</p><p class="omx-tip">每人選一名角色，不能重複。只要還有人沒選好，你就能改選。' + (P.auto.length ? "電腦玩家會從剩下的角色中選擇。" : "") + "時間到了還沒選，系統會替你分配角色。</p>" + U.timerBar() +
      '<p class="omx-pickw">' + (wait.length ? "還沒選的人：" + wait.map(nameOf).join("、") : "大家都選好了，遊戲即將開始") + "</p></div></section>";
    var legend = pn("四項屬性怎麼用", '<div class="omx-leg">' +
      "<p><b>" + esc(N.m) + "</b>決定你在戰鬥時能擲幾顆骰子。</p><p><b>" + esc(N.s) + "</b>決定你每回合最多能走幾格。</p><p><b>" + esc(N.k) + "、" + esc(N.w) + "</b>事件與劇本中的檢定最常用到這兩項。</p>" +
      "<p>檢定時，屬性有幾點就擲幾顆骰子，點數越高越容易通過。身體傷害扣" + esc(N.m) + "或" + esc(N.s) + "，精神傷害扣" + esc(N.k) + "或" + esc(N.w) + "。任何一項屬性降到 0，角色就會倒下。</p></div>");
    var table = pn("角色和屬性", '<div class="omx-prl">' + rows + "</div>", "omx-pick");
    return top(P) + (ph ? '<div class="om-over">' + intro + table + legend + "</div>" : '<div class="om-cols pick"><div class="om-col">' + intro + legend + '</div><div class="om-col">' + table + '</div><div class="om-col">' + (open ? pn("", detail(open), "om-pdw") : "") + "</div></div>");
  }

  // ── 整頁 ──
  function page(P, body, cls) {
    var g = P ? GROUP[P.pack] || "modern" : "modern", t = P ? P.pack : S().omenTheme, z = P && P.step !== "pick" && P.step !== "over" ? "z-" + zoneOf(P) : "cover", bg = A(t, z);
    if (!P) g = GROUP[t] || "modern";
    return '<div class="omx om-app g-' + g + " t-" + t + " " + (phone() ? "ph" : "dk") + (cls || "") + '"' + (bg ? ' style="--bg:url(&quot;' + bg + '&quot;)"' : "") + ">" + body + "</div>";
  }
  function play(P) {
    var scn = P.scn ? scnHtml(P) : "";
    if (phone()) return top(P) + seats(P) + stage(P) + now(P) + meters(P) + mapHtml(P) + actsHtml(P) + meHtml(P) + scn + feedHtml(P) + endBar(P);
    return top(P) + '<div class="om-cols"><div class="om-col l"><div class="om-scr">' + meHtml(P) + "</div>" + endBar(P) + '</div><div class="om-col c">' + seats(P) + now(P) + meters(P) + mapHtml(P) + '</div><div class="om-col r"><div class="om-scr">' + stage(P) + actsHtml(P) + scn + feedHtml(P) + "</div></div></div>";
  }
  // 開場先載：這個主題的小圖、頭像、背景、封面和字體；大圖在開始之後慢慢載（warm），還沒載到時底下先墊小圖或底色
  function pics(t, all) {
    var K = OM.packs[t], o = [], add = function (p, L) { L.forEach(function (k) { o.push(A(t, p + k)); }); };
    if (!ART[t] || !K) return o;
    if (!all) { o.push(A(t, "cover"), A(t, "back")); add("z-", Object.keys(K.zones)); add("f-", Object.keys(K.chars)); add("c-", Object.keys(K.chars)); add("s-", Object.keys(K.tiles)); return o; }
    o.push(A(t, "haunt")); add("t-", Object.keys(K.tiles)); add("e-", Object.keys(K.events)); add("i-", Object.keys(K.items)); add("o-", Object.keys(K.omens)); return o;
  }
  // 按鈕、圖塊框、通道、骰子：一組畫風一套，網址要和 omen.css 裡的一模一樣才不會載兩次
  function uiPics(t) { var g = GROUP[t] || "modern"; return "btn-pri btn-sec btn-warn frame frame-on frame-go pass-h pass-v tray d0a d0b d1a d1b d2a d2b".split(" ").map(function (n) { return "omen/ui/" + (t === "deep" && n.slice(0, 5) === "pass-" ? t : g) + "/" + n + ".webp?v=@@OMEN_U@@"; }); }  // 深海研究站的通道是金屬的，另外一份
  var warmed = {}, held = [];
  function warm(t) {
    if (warmed[t] || window.OM_PIC || !ART[t]) return; warmed[t] = 1;
    var q = pics(t, true), next = function () { var u = q.shift(); if (!u) return; var im = new Image(); im.onload = im.onerror = function () { setTimeout(next, 40); }; im.src = u; held.push(im); };
    next(); next();
  }

  V.omen = {
    cls: "om-on", theme: "#07111f", reset: reset,
    full: function (P) { return !!P && P.kind === "omen"; },
    assetKey: function () { return (window.MK_UI && MK_UI.S() && MK_UI.S().omenTheme) || ""; },
    assets: function () { OM = window.MK_OMEN; var t = this.assetKey(); return OM && t ? pics(t).concat(uiPics(t)) : []; },
    assetsAll: function () { OM = window.MK_OMEN; var o = []; if (OM) Object.keys(ART).forEach(function (t) { o = o.concat(pics(t), pics(t, true), uiPics(t)); }); return o; }, // 「網路不好怎麼辦」：每個有圖的主題全部的圖（src/flow.js）
    intro: function () {
      U = window.MK_UI; OM = window.MK_OMEN;
      var s = S(), I = s.intro || { ready: [] }, LD = I.load || {}, host = s.hostId === s.me, ready = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).omen || {}, t = s.omenTheme, K = OM.packs[t] || { name: "", tagline: "" };
      var left = Math.max(0, Math.ceil((s.timerEndsAt - U.now()) / 1000));
      return page(null, (A(t, "cover") ? '<div class="om-icov">' + pic(t, "cover") + "</div>" : "") + '<div class="om-intro"><h1><small>異變奇談</small>' + esc(K.name) + '</h1><p class="om-lead">' + ln(K.tagline) + "</p><p>" + esc(R.intro || "") + '</p><ul class="om-rdy">' + s.players.map(function (p) {
        var ok = I.ready.indexOf(p.id) >= 0, ld = LD[p.id] != null && LD[p.id] < 100; return '<li class="' + (ok ? "ok" : "") + '"><b>' + esc(p.name) + "</b><small>" + (p.connected === false ? "離線" : ok ? "已準備" : ld ? "載入 " + LD[p.id] + "%" : "未準備") + "</small></li>"; }).join("") + "</ul>" +
        raw("introReady", ready ? "等待其他玩家" : "準備", "pri big", ready) + '<p class="omx-tip">' + (I.wait ? "畫面載入完成後開始" : '<b data-left="' + s.timerEndsAt + '">' + left + "</b> 秒後開始，全員準備完成即提前開始") + '</p><p class="om-foot">' + (host ? raw("introGo", "立即開始", "txt") + raw("abortYes", "返回房間", "txt") : raw("leave", "離開房間", "txt")) + "</p></div>", " om-inpg");
    },
    view: function (P) {
      U = window.MK_UI; OM = window.MK_OMEN;
      if (!OM || !OM.packs[P.pack]) return '<div class="omx om-app g-modern ph"><p class="om-load">正在載入主題資料…</p></div>';
      var gid = S().gid || "";
      if (gid !== st.gid) { reset(); st.gid = gid; }
      if (P.step === "pick") return page(P, pickHtml(P) + sheetHtml(P), " om-pickpg");
      var p = mine(P);
      if (p && st.zoneAt !== p.pos) { st.zoneAt = p.pos; st.zone = null; } // 自己換了位置：地圖回到自己所在的區域
      if (P.step === "over") return page(P, endView(P) + sheetHtml(P), " om-endpg");
      return page(P, play(P) + sheetHtml(P), "");
    },
    // 畫完之後：地圖比框大時，換了位置或換了區域就把自己所在的板塊（沒有就第一塊）捲到中間；之後玩家自己拖著看不會被拉回來
    after: function () {
      var P = U && S() && S().party, w = document.querySelector(".omx-mapw");
      if (!P || P.kind !== "omen") return;
      if (P.step === "pick") { st.pickSeen = true; return; }
      if (st.pickSeen) { st.pickSeen = false; window.scrollTo(0, 0); } // 選完角色、遊戲開始的那一刻，畫面回到最上面
      if (P.step === "over") { if (!st.overSeen) { st.overSeen = true; window.scrollTo(0, 0); } return; }
      warm(P.pack);
      // 手機：輪到自己時遇到新的事情，結果顯示在上面的「場面」，如果已經捲到下面就捲回去
      if (P.step !== "over") {
        var b = beat(P), sk = b.f ? b.f.seq : 0;
        if (sk && sk !== st.sceneKey && phone() && (b.pid === me() || (P.pending && P.pending.pid === me()))) { var e = document.querySelector(".om-stage"); if (e && e.getBoundingClientRect().top < 40) window.scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 70), behavior: "smooth" }); }
        st.sceneKey = sk;
      }
      if (!w) return;
      var key = (P.P[me()] ? P.P[me()].pos : "") + "|" + zoneOf(P) + "|" + st.gid + "|" + phone();
      if (key === st.mapKey) return;
      st.mapKey = key;
      var t = w.querySelector(".omx-t.here") || w.querySelector(".omx-t");
      if (t) { w.scrollLeft = Math.max(0, t.offsetLeft - (w.clientWidth - t.offsetWidth) / 2); w.scrollTop = Math.max(0, t.offsetTop - (w.clientHeight - t.offsetHeight) / 2); } // .omx-mapw 是 position: relative，offsetLeft、offsetTop 就是在地圖裡的位置
    },
    click: function (a, v) {
      U = window.MK_UI; OM = window.MK_OMEN; var P = S().party;
      if (a === "sheet") { st.sheet = v || ""; return U.render(); }
      if (!P) return;
      if (a === "zone") { st.zone = v; return U.render(); }
      if (a === "seen") { st.seen[v + st.gid] = 1; return U.render(); }
      if (a === "give") { st.give = !st.give; return U.render(); }
      if (a === "pickopen") { if (!phone()) { st.pickOpen = v; return U.render(); } var cur0 = st.pickOpen == null ? ((P.P[me()] || {}).ch || "") : st.pickOpen; st.pickOpen = cur0 === v ? "" : v; return U.render(); }
      if (a === "tile") { st.sheet = "tile:" + v; return U.render(); }
      if (a === "move") return U.send("move", { dir: v });
      if (a === "via") return U.send("move", { via: v });
      // 送出動作。動作的對象 t 改叫 tg 再送：訊息本身的 t 是訊息種類，不能蓋掉（裁判那邊會換回來）
      if (a === "do") { var o = JSON.parse(v), d = {}; for (var k in o) if (k !== "a") d[k === "t" ? "tg" : k] = o[k]; st.sheet = ""; st.give = false; return U.send(o.a, d); }
    },
  };
  addEventListener("resize", function () { if (U && document.querySelector(".om-app")) U.render(); });
})();
