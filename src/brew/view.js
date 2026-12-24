// 魔女的佳釀：遊戲畫面（復古版畫版）。主程式 app.js 透過 MK_VIEWS.brew 呼叫，從開場到結束都是自己的全螢幕畫面
// 開場 intro、挑角色 pick、帶頭出牌 lead、搶角色 grab（follow／別人選擇時）、選擇 choose（ask）、一輪結束 pause、榮譽榜 end
(function () {
  var U = null, B = window.MK_BREW, A = window.MK_BREW_ASSETS, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var sheet = "", sent = "", sentV = "", key = "", loaded = false, preP = "";
  var sel = [], selSet = 0, look = "", lead = "", cnt = { r: 0, w: 0, g: 0 }, pickOne = ""; // 還沒送出的選擇，只留在自己的手機上
  var ING = ["r", "w", "g"], POTS = [["copper", "pot-copper"], ["iron", "pot-iron"], ["silver", "pot-silver"]], PIC = { copper: "pot-copper", iron: "pot-iron", silver: "pot-silver", gold: "chest", ing: "cabinet" };
  var cols = 4; try { cols = localStorage.getItem("mk_brew_cols") === "3" ? 3 : 4; } catch (e) {}
  var COMPACT = 780; // 看得到的高度低於這個值（iPhone 的 Safari 有工具列時），改用比較緊的排法
  function S() { return U.S(); }
  function N(id) { return U.N(id); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 玩家頭像：和其他遊戲一樣用玩家自己在主介面選的頭像（MK_AV），同一間房不重複、每個人的畫面都一樣
  // 選了這款遊戲的八位人物（br-0～br-7）用 brew/img 裡比較大的圖；選了別款遊戲的頭像照樣顯示（"@代號"）；
  // 沒有頭像資料的人，從八位裡挑沒有人用的：用這一局的代號打散，照玩家順序分配，同一局不重複。八位只代表玩家，和手上的角色牌無關
  var FACES = ["0", "1", "2", "3", "4", "5", "6", "7"];
  function faces() {
    var s = S(), g = "br" + (s.gid || ""), h = 7, i, L = [0, 1, 2, 3, 4, 5, 6, 7];
    for (i = 0; i < g.length; i++) h = (h * 33 + g.charCodeAt(i)) % 1000003;
    for (i = 7; i > 0; i--) { h = (h * 1103 + 12345) % 1000003; var j = h % (i + 1), t = L[i]; L[i] = L[j]; L[j] = t; }
    return MK_AV.cast(s.players.map(function (p) { return p.id; }), FACES, function (p, k) { return L[k % 8]; }, { br: 0 });
  }
  function faceKey(id) { var f = faces()[id]; if (f) return f; var n = 0; String(id).split("").forEach(function (c) { n = (n * 31 + c.charCodeAt(0)) % 9973; }); return FACES[n % 8]; } // 已經不在房間裡的人也有一張
  function faceUrl(f) { return f.charAt(0) === "@" ? MK_AV.url(f.slice(1)) : A.player(f, "f"); }
  function face(id, size) { return '<span class="bw-ava av0"' + (size ? ' style="--s:' + size + 'px"' : "") + '><i style="background-image:url(' + faceUrl(faceKey(id)) + ')"></i></span>'; }

  // 按鈕上的短說明（規則和 party.js 的 WB_ROLES 一致，只是寫得比較短）
  var SHORT = {
    wolf: ["取得 3 份狼血", "取得 1 份狼血"], snake: ["取得 3 份蛇毒", "取得 1 份蛇毒"], herb: ["取得 3 份藥草汁", "取得 1 份藥草汁"],
    alch: ["1 份材料換取 5 個金塊", "1 份材料換取 2 個金塊"], fort: ["1 個金塊換取 2 支試管", "1 個金塊換取 1 支試管"], assist: ["1 個金塊換取 3 份材料", "1 個金塊換取 1 份材料"],
    wizard: ["支付材料購買銅鍋", "加付 2 個金塊購買銅鍋"], witch: ["支付材料購買鐵鍋", "加付 2 個金塊購買鐵鍋"], druid: ["支付材料購買銀鍋", "加付 2 個金塊購買銀鍋"],
    cutpurse: ["每人繳交 1/3 金塊至金櫃", "少繳 1 個金塊"], monk: ["每人繳交 1/4 材料至藥櫃", "少繳 1 份材料"], warlock: ["施放魔咒", "取得 1 個金塊"],
  };
  function short(P, k, i) { return k === "warlock" && !i ? "施放「" + P.spell.n + "」" : SHORT[k][i]; }

  var STACK = { wizard: "copper", witch: "iron", druid: "silver" };
  // 現在用這個角色會不會落空（只看自己的材料；後面的人搶走、或中途被討走就不一定了）
  function block(P, k, fav) {
    var R = (P.players[S().me] || {}).res, st = STACK[k], T, lack;
    if (!R) return "";
    if (k === "alch" && !(R.r + R.w + R.g)) return "沒有材料";
    if ((k === "fort" || k === "assist") && R.gold < 1) return "沒有金塊";
    if (st) { T = P.tops[st].top; if (!T) return P.stackNames[st] + "已售完"; lack = lacks(T, R); if (fav && R.gold < 2) lack.push([2 - R.gold, "個金塊"]); return short0(lack); }
    return "";
  }
  function lacks(T, R) { return ING.filter(function (c) { return T[c] > R[c]; }).map(function (c) { return [T[c] - R[c], "份" + A.res[c][1]]; }); }
  // 只少一種就講清楚是什麼，少好幾種就講總數（細項看桌面的圖示）
  function short0(L) { return !L.length ? "" : L.length === 1 ? "缺少 " + L[0][0] + " " + L[0][1] : "缺少 " + L.reduce(function (n, x) { return n + x[0]; }, 0) + " 份材料"; }

  // ── 共用外框 ──
  function shell(P, title, body, o) {
    o = o || {};
    var s = S(), start = s.timerStartsAt || s.now, total = Math.max(1, (s.timerEndsAt || 0) - start);
    var h = '<div class="bwx bw-screen' + (innerHeight < COMPACT ? " tight" : "") + (innerHeight < 610 ? " tiny" : "") + " " + (o.cls || "") + '"><div class="bw-head"><button class="bw-menu" data-a="x.sheet" data-v="menu" aria-label="選單"><i></i><i></i><i></i></button><span class="set"><span>回合 ' + P.set + '</span><i class="bw-vline"></i></span><h2' + (title.length > 3 ? ' class="four"' : "") + ">" + title + '</h2><span class="end"><i class="bw-vline"></i><span>' + B.ravens(P.ravens, false, o.fresh) + "</span></span></div>" + B.rule();
    h += s.timerEndsAt ? '<div class="bw-timer"' + (o.calm ? "" : ' data-low="' + s.timerEndsAt + '"') + ">" + '<div class="tube"><div class="bed"><i data-ends="' + s.timerEndsAt + '" data-total="' + total + '"></i></div></div><span class="t"><b data-left="' + s.timerEndsAt + '"></b><small>秒</small></span></div>' : "";
    if (navigator.onLine === false) h += '<div class="bw-net">連線中斷，正在重新連線</div>';
    return h + body + "</div>" + sheetHtml(P);
  }
  function tabs(mid, cls) { return '<div class="bw-turn ' + (cls || "") + '"><button class="bw-link" data-a="x.sheet" data-v="table">桌面</button><span class="m">' + mid + '</span><button class="bw-link" data-a="x.sheet" data-v="players">玩家</button></div>'; }

  function deco() { return '<div class="bw-deco" style="--m:url(brew/img/sky-l.webp)"></div><div class="bw-deco r" style="--m:url(brew/img/sky-r.webp)"></div><div class="bw-deco p" style="--m:url(brew/img/plant-l.webp)"></div><div class="bw-deco p r" style="--m:url(brew/img/plant-r.webp)"></div>'; }
  function foot(P) { return B.rule() + bar(P); }
  function mini(P, hot) { return P.hand.length ? '<div class="bw-mini">' + P.hand.map(function (x) { return B.card(x, { mode: "hand", state: x === hot ? "hot" : "" }); }).join("") + "</div>" : ""; }

  // ── 搶角色（也用在等別人選擇的時候）──
  var DOING = { pick1: "正在選擇要支付的材料", vial: "正在選擇是否換取試管", gain: "正在選擇要取得的材料", pay: "正在選擇要支付的材料", stack: "正在選擇要購買的鍋子", addGold: "正在選擇是否補足金櫃", addIng: "正在選擇是否補足藥櫃" };
  function grab(P) {
    var R0 = P.round, me = S().me, k = R0.role, r = P.roles[k], said = {}, rows = "", mine = null, claims = 0, lostTo = "";
    R0.table.forEach(function (t) { said[t.pid] = t; if (t.kind === "claim") claims++; if (t.pid === me) mine = t; });
    var i0 = P.order.indexOf(R0.leader), ring = P.order.slice(i0).concat(P.order.slice(0, i0));
    // 輪到自己時，自己的位置就是下面兩個大按鈕，上面不重複列
    ring.filter(function (id) { return !(P.mustFollow && id === me); }).forEach(function (id) {
      var t = said[id], now = id === R0.current, hold = t && t.kind === "claim" && id === R0.holder, off = ply(id).connected === false || ply(id).left;
      var st = t ? (hold ? "hold" : t.kind === "claim" ? "lost" : t.kind === "favor" ? "favor" : "pass") : now ? "now" : "wait";
      var say = t ? (t.kind === "claim" ? (id === R0.leader ? "我是" + r.n + (hold ? "！" : "。") : "我才是" + r.n + "！") : t.kind === "favor" ? "就這樣吧。" : "無此角色") : now ? '選擇中<i class="dots"><i></i><i></i><i></i></i>' : "等待中";
      rows += '<div class="bw-call ' + st + '" id="bwc-' + id + "-" + st + '">' + face(id) + '<span class="nm"><b>' + N(id) + "</b>" + (hold ? '<img src="' + A.url("crown") + '" alt="持有者">' : "") + (off ? "<small>離線</small>" : id === me ? "<small>你</small>" : "") + '</span><i class="bw-vline"></i><span class="say">' + say + (st === "lost" ? "<small>被搶奪</small>" : "") + "</span></div>";
    });
    var h = '<div class="bw-stage">' + deco() +
      '<div class="bw-heroin' + (claims === 1 ? " play" : "") + '" id="bwh-' + k + "-" + claims + '">' + B.card(k, { mode: "hero", state: "hot", attrs: 'type="button" data-a="x.sheet" data-v="role" aria-label="' + r.n + '，看能力"' }) + "</div></div>";
    h += '<div class="bw-holder" id="bwo-' + R0.holder + '"><img src="' + A.url("crown") + '" alt=""><span>持有者' + "</span><b>" + N(R0.holder) + "</b></div>";
    h += '<div class="bw-calls">' + rows + "</div>";
    if (P.step === "ask") {
      h += tabs("等待 " + N(P.ask.pid) + " 行動") + '<div class="bw-wait"><p>' + N(P.ask.pid) + " " + DOING[P.ask.kind] + "</p>" + mini(P) + "</div>";
    } else if (P.mustFollow) {
      var w = sent === key;
      h += tabs("輪到你行動", "me") + '<div class="bw-acts">' + btn("", "claim", w && sentV === "1" ? "送出中" : "我才是" + r.n + "！", short(P, k, 0), w, w && sentV === "1") + btn("teal", "favor", w && sentV === "0" ? "送出中" : "就這樣吧", short(P, k, 1), w, w && sentV === "0") + "</div>";
    } else {
      var has = P.hand.indexOf(k) >= 0, msg = mine && mine.kind === "claim" ? (R0.holder === me ? "你是目前的持有者，其他玩家仍可搶奪" : r.n + "已被 " + N(R0.holder) + " 搶奪") : mine && mine.kind === "favor" ? "你已讓出" + r.n : has ? "你的手牌有" + r.n + "，輪到你時必須回應" : "你的手牌沒有" + r.n + "，本輪不需回應";
      h += tabs("等待 " + N(R0.current) + " 行動") + '<div class="bw-wait' + (mine && mine.kind === "claim" && R0.holder !== me ? " bad" : "") + '"><p>' + msg + "</p>" + mini(P, k) + "</div>";
    }
    return shell(P, P.step === "ask" && P.ask.mode === "full" ? "執行能力" : "搶奪角色", '<div class="bw-grab" style="--n:' + (P.order.length - 1) + '">' + h + "</div>" + foot(P));
  }
  function btn(kind, v, label, sub, dis, wait) { return B.btn(kind + (wait ? " wait" : ""), label, sub, 'data-a="x.' + v + '"' + (dis ? " disabled" : "")); }
  // 自己的資源列：數量變動時，數字彈一下並飄出增減
  var was = null, wasAt = 0, seq = 0, fx = null;
  function bar(P) {
    var p = P.players[S().me]; if (!p) return "";
    var now = { r: p.res.r, w: p.res.w, g: p.res.g, gold: p.res.gold, vial: p.res.vial }, id = (S().gid || "") + S().me, d = null;
    if (was && was.id === id) Object.keys(now).forEach(function (k) { if (now[k] !== was.v[k]) { d = d || {}; d[k] = now[k] - was.v[k]; } });
    if (d) { fx = d; wasAt = Date.now(); seq++; } else if (Date.now() - wasAt > 1600) fx = null;
    was = { id: id, v: now };
    return B.bar({ name: ply(S().me).name, pts: p.pts, res: p.res, fx: fx, seq: seq });
  }

  // ── 桌面摘要：三個鍋子的分數與價格；第二排是櫃子和魔咒書。整條可以點開看完整桌面 ──
  function strip(P, two) {
    var R = (P.players[S().me] || {}).res || { r: 0, w: 0, g: 0 };
    var h = '<button class="bw-strip" data-a="x.sheet" data-v="table" aria-label="看完整桌面">' + POTS.map(function (q) {
      var T = P.tops[q[0]].top;
      return '<span class="c' + (T ? "" : " out") + '"><img class="pt0" src="' + A.url(q[1]) + '" alt="' + P.stackNames[q[0]] + '"><span>' + (T ? "<b>" + T.pts + " 分" + (T.raven ? '<i class="rv" aria-label="有烏鴉"></i>' : "") + (lacks(T, R).length ? "" : '<i class="ok" aria-label="可購買"></i>') + '</b><span class="cs">' + ING.map(function (c) { return T[c] ? '<span class="' + (T[c] > R[c] ? "no" : "") + '"><img src="' + A.url(A.res[c][0]) + '" alt="' + A.res[c][1] + '">' + T[c] + "</span>" : ""; }).join("") + "</span>" : "<b>已售完</b>") + "</span></span>";
    }).join("");
    if (two) {
      h += [["gold", "chest"], ["ing", "cabinet"]].map(function (q) {
        var T = P.tops[q[0]].top, I = P.pool.ing, have = q[0] === "gold" ? P.pool.gold : I.r + I.w + I.g;
        return '<span class="c' + (T ? "" : " out") + '"><img class="pt0" src="' + A.url(q[1]) + '" alt="' + P.stackNames[q[0]] + '"><span>' + (T ? "<b>" + T.pts + " 分" + (T.raven ? '<i class="rv" aria-label="有烏鴉"></i>' : "") + '</b><span class="cs"><span>' + have + " / " + T.need + "</span></span>" : "<b>已取完</b>") + "</span></span>";
      }).join("") + '<span class="c"><img class="pt0" src="' + A.url("spellbook") + '" alt="魔咒書"><span><b>魔咒書</b><span class="cs"><span>' + U.esc(P.spell.n) + "</span></span></span></span>";
    }
    return h + "</button>";
  }

  // ── 挑角色 ──
  function pick(P) {
    var me = S().me, high = innerHeight >= COMPACT;
    if (P.picked) {
      var wait = P.order.filter(function (id) { return !P.players[id].picked; });
      return shell(P, "選擇角色", '<div class="bw-mid"><h3 class="bw-cap">你的角色牌</h3><div class="bw-five">' + (P.five || P.hand).map(function (k) { return B.card(k, { attrs: 'type="button" data-a="x.peek" data-v="' + k + '" aria-label="' + P.roles[k].n + '，看能力"' }); }).join("") + "</div>" + B.rule() +
        '<div class="bw-done">' + P.order.map(function (id) { var ok = P.players[id].picked, q = ply(id); return '<div class="' + (ok ? "ok" : "") + '">' + face(id, 54) + "<b>" + N(id) + "</b><small>" + (ok ? "已完成" : q.connected === false || q.left ? "離線" : "選擇中") + "</small></div>"; }).join("") + '</div></div><div class="bw-strips">' + strip(P, 1) + "</div>" + tabs(wait.length === 1 ? "等待 " + N(wait[0]) : "等待 " + wait.length + " 位玩家") + foot(P));
    }
    var n = sel.length, w = sent === key, L = look && P.roles[look];
    var h = '<div class="bw-strips">' + strip(P, high) + "</div>";
    h += '<div class="bw-grid c' + cols + '">' + P.keys.map(function (k) {
      var off = P.blocked.indexOf(k) >= 0, i = sel.indexOf(k), on = i >= 0;
      return B.card(k, { state: off ? "off" : on ? "sel" : n === 5 ? "rest" : "can", order: on ? i + 1 : 0, attrs: 'type="button" id="bwp-' + k + '" data-a="x.pick" data-v="' + k + '" aria-pressed="' + on + '"' + (off ? ' aria-disabled="true"' : "") });
    }).join("") + "</div>";
    h += '<div class="bw-look' + (L ? " f-" + A.roles[look].fam : "") + '" id="bwlk-' + look + '">' + (L ? '<b class="nm">' + L.n + (P.blocked.indexOf(look) >= 0 ? "<small>停用</small>" : "") + '</b><span class="ab"><span><i>搶</i>' + short(P, look, 0) + '</span><span class="y"><i>讓</i>' + short(P, look, 1) + "</span></span>" : '<span class="hint">點選角色牌，查看能力</span>') + '<button class="bw-link" data-a="x.sheet" data-v="roles">能力表</button></div>';
    var slots = ""; for (var i = 0; i < 5; i++) slots += sel[i] ? '<button class="on f-' + A.roles[sel[i]].fam + '" id="bws-' + sel[i] + '" data-a="x.pick" data-v="' + sel[i] + '" aria-label="取消' + P.roles[sel[i]].n + '"' + (w ? " disabled" : "") + ">" + P.roles[sel[i]].n + "</button>" : '<span class="em">' + (i + 1) + "</span>";
    h += '<div class="bw-slots">' + slots + '</div><div class="bw-go">' + B.btn("slim" + (w ? " wait" : ""), w ? "送出中" : n === 5 ? "確認選擇" : "已選 " + n + "/5", "", 'data-a="x.pickGo"' + (n === 5 && !w ? "" : " disabled")) + "</div>";
    return shell(P, "選擇角色", h + foot(P), { cls: "pk" + (cols === 3 ? " big" : "") });
  }

  // ── 帶頭出牌 ──
  function gone(P) { return (P.five || []).filter(function (k) { return P.hand.indexOf(k) < 0; }); }
  function usedRow(P) { var u = gone(P); return u.length ? '<div class="bw-used"><span>已使用</span>' + u.map(function (k) { return '<i class="f-' + A.roles[k].fam + '">' + P.roles[k].n + "</i>"; }).join("") + "</div>" : ""; }
  function leadView(P) {
    var R0 = P.round, me = S().me, n = P.hand.length, w = sent === key;
    if (R0.leader !== me) {
      return shell(P, "打出角色", '<div class="bw-grab" style="--n:2"><div class="bw-stage">' + deco() + '<div class="bw-lead1" id="bwl-' + R0.leader + '">' + face(R0.leader, 132) + "<h3>" + N(R0.leader) + '</h3><p>正在選擇角色<i class="dots"><i></i><i></i><i></i></i></p></div></div></div><div class="bw-strips">' + strip(P, 1) + "</div>" + tabs("等待 " + N(R0.leader) + " 出牌") + '<div class="bw-wait show">' + (n ? "<p>手牌有相同角色時，必須回應</p>" + mini(P) : "<p>手牌已全部使用，等待回合結束</p>") + "</div>" + foot(P));
    }
    if (n === 1) lead = P.hand[0];
    var rows = P.hand.map(function (k) {
      var r = P.roles[k], on = lead === k, no = block(P, k);
      return '<button class="bw-row f-' + A.roles[k].fam + (on ? " on" : "") + '" id="bwr-' + k + '" data-a="x.lead" data-v="' + k + '" aria-pressed="' + on + '"' + (w ? " disabled" : "") + ">" + B.card(k, { mode: "pic" }) + "<span><b>" + r.n + "<small>" + (no ? "" : A.fam[A.roles[k].fam].n) + "</small>" + (no ? '<em>' + no + "</em>" : "") + '</b><span class="ab"><i>搶</i>' + short(P, k, 0) + '</span><span class="ab y"><i>讓</i>' + short(P, k, 1) + "</span></span>" + (on ? '<i class="seal">✓</i>' : "") + "</button>";
    }).join("");
    return shell(P, "打出角色", tabs("輪到你出牌", "me") + '<div class="bw-rows" style="--n:' + Math.max(n, 2) + '">' + rows + "</div>" + usedRow(P) + '<div class="bw-go">' + B.btn("" + (w ? "wait" : ""), w ? "送出中" : lead ? "我是" + P.roles[lead].n + "！" : "選擇一張角色", lead && !w ? "其他玩家可以搶奪" : "", 'data-a="x.leadGo"' + (lead && !w ? "" : " disabled")) + "</div>" + foot(P), { cls: "ld" });
  }

  // ── 輪到自己選擇：材料、鍋子、試管、補滿櫃子 ──
  function tot() { return cnt.r + cnt.w + cnt.g; }
  function arrow(a, b) { return '<span class="ar">' + a + "<i></i><b>" + b + "</b></span>"; }
  function ctx(pic, t, d, cls) { return '<div class="bw-ctx ' + (cls || "") + '">' + pic + "<span><h3>" + t + "</h3><p>" + d + "</p></span></div>"; }
  function picOf(k, T) { return '<span class="pic k-' + k + '"><img src="' + A.url(PIC[k]) + '" alt="">' + (T && T.raven ? '<img class="rv" src="' + A.url("raven-sit") + '" alt="有烏鴉">' : "") + "</span>"; }
  // 三種材料各一列：目前數量、這次選幾份、加減
  function mats(P, n, give) {
    var R = P.players[S().me].res, t = tot(), w = sent === key;
    return '<div class="bw-mats">' + ING.map(function (c) {
      var v = cnt[c], max = give ? R[c] : 99;
      return '<div class="bw-mat' + (v ? " on" : "") + (give && !R[c] ? " none" : "") + '"><img src="' + A.url(A.res[c][0]) + '" alt=""><span class="nm"><b>' + A.res[c][1] + "</b><small>" + (v ? "持有 " + arrow(R[c], R[c] + (give ? -v : v)) : "持有 " + R[c]) + "</small></span>" + B.step("−", 'data-a="x.adj" data-v="' + c + ':-1" aria-label="' + A.res[c][1] + '減 1"' + (v && !w ? "" : " disabled")) + '<span class="n">' + v + "</span>" + B.step("＋", 'data-a="x.adj" data-v="' + c + ':1" aria-label="' + A.res[c][1] + '加 1"' + (t < n && v < max && !w ? "" : " disabled")) + "</div>";
    }).join("") + "</div>" + '<div class="bw-need" id="bwn-' + t + '">已選 <b>' + t + "/" + n + "</b></div>";
  }
  function tiles(P, list, get) { // 選一種材料：只要一份
    var R = P.players[S().me].res, w = sent === key;
    return '<div class="bw-tiles">' + ING.map(function (c) {
      var ok = list.indexOf(c) >= 0, on = pickOne === c;
      return '<button class="bw-tile' + (on ? " on" : "") + '" data-a="x.one" data-v="' + c + '" aria-pressed="' + on + '"' + (ok && !w ? "" : " disabled") + '><img src="' + A.url(A.res[c][0]) + '" alt=""><b>' + A.res[c][1] + "</b><small>" + (ok ? on ? arrow(R[c], R[c] - 1) : "持有 " + R[c] : "持有 0") + "</small>" + (on ? '<i class="seal">✓</i>' : "") + "</button>";
    }).join("") + "</div>" + '<div class="bw-need">' + (pickOne ? "支付 1 份" + A.res[pickOne][1] + "<span>" + A.res[get[0]][1] + " " + arrow(R[get[0]], R[get[0]] + get[1]) + "</span>" : "選擇要支付的材料") + "</div>";
  }
  function choose(P) {
    var M = P.myAsk, R = P.players[S().me].res, full = M.mode === "full", k = M.role, w = sent === key, t = tot(), head = "", body = "", act = "", title = "選擇材料";
    var from = P.roles[k].n + (full ? "" : "（讓出）"), spell = k === "warlock";
    var pic = spell ? '<span class="pic k-book"><img src="' + A.url("spellbook") + '" alt=""></span>' : B.card(k, { mode: "pic" });
    function go(label, sub, a, ok, kind) { return B.btn((kind || "") + (w && sentV === a ? " wait" : ""), w && sentV === a ? "送出中" : label, w && sentV === a ? "" : sub, 'data-a="x.' + a + '"' + (ok && !w ? "" : " disabled")); }
    if (M.kind === "pick1") {
      title = "換取金塊"; head = ctx(pic, from, "支付 1 份材料，取得 " + (full ? 5 : 2) + " 個金塊"); body = tiles(P, M.colors || [], ["gold", full ? 5 : 2]);
      act = go("確認", "", "oneGo", pickOne);
    } else if (M.kind === "vial") {
      var C = P.players[S().me].cards, last = C[C.length - 1] || { t: STACK[k] || "iron", pts: 0 };
      title = "換取試管"; head = ctx(picOf(last.t, last), "已購買" + P.stackNames[last.t] + "，+" + last.pts + " 分", (last.raven ? "烏鴉 +1。" : "") + "可再支付 1 份材料，換取試管（1 分）", "buy"); body = tiles(P, ING.filter(function (c) { return R[c] > 0; }), ["vial", 1]);
      act = go("確認", "", "oneGo", pickOne) + go("跳過", "", "skip", true, "teal");
    } else if (M.kind === "gain") {
      title = "取得材料"; head = ctx(pic, spell ? P.spell.n : from, (spell ? "取得 " : "支付 1 個金塊，取得 ") + M.n + " 份任意材料"); body = mats(P, M.n, false);
      act = go("確認", "", "ansGo", t === M.n);
    } else if (M.kind === "pay") {
      var T = P.tops[M.stack].top || { pts: 0 };
      title = "支付材料"; head = ctx(picOf(M.stack, T), P.spell.n, "支付任意 " + M.n + " 份材料，購買 " + T.pts + " 分的" + P.stackNames[M.stack] + (T.raven ? "。烏鴉 +1" : ""), "buy"); body = mats(P, M.n, true);
      act = go("確認購買", "", "ansGo", t === M.n);
    } else if (M.kind === "stack") {
      title = "購買鍋子"; head = ctx(pic, P.spell.n, "依卡面價格，購買任一鍋子");
      body = '<div class="bw-pots pickable">' + POTS.map(function (q) {
        var T2 = P.tops[q[0]].top, ok = (M.stacks || []).indexOf(q[0]) >= 0, on = pickOne === q[0];
        return '<button class="bw-prop' + (on ? " on" : "") + (T2 ? "" : " out") + '" data-a="x.one" data-v="' + q[0] + '" aria-pressed="' + on + '"' + (ok && !w ? "" : " disabled") + '><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T2 ? rv(T2) : '<i class="stamp">已售完</i>') + "</span><b>" + P.stackNames[q[0]] + "</b>" + (T2 ? '<span class="pt">' + T2.pts + " 分</span>" + cost(T2, R) : "") + (on ? '<i class="seal">✓</i>' : "") + "</button>";
      }).join("") + "</div>";
      act = go(pickOne ? "確認購買" : "選擇一個鍋子", "", "stackGo", pickOne);
    } else {
      var gold = M.kind === "addGold", V = P.tops[gold ? "gold" : "ing"].top || { need: 0, pts: 0 }, I = P.pool.ing, have = gold ? P.pool.gold : I.r + I.w + I.g, pips = "";
      for (var i = 0; i < V.need; i++) pips += '<i class="' + (i < have ? "on" : i < have + (gold ? M.n : t) ? "add" : "") + '"></i>';
      title = gold ? "補足金櫃" : "補足藥櫃";
      head = ctx(picOf(gold ? "gold" : "ing", V), P.stackNames[gold ? "gold" : "ing"] + "（" + V.pts + " 分）", "支付 " + M.n + (gold ? " 個金塊" : " 份材料") + "，補足後取得" + (V.raven ? "。烏鴉 +1" : ""), "buy") + '<div class="bw-pips' + (gold ? "" : " ing") + '">' + pips + "</div>";
      body = gold ? '<div class="bw-need big"><img src="' + A.url("res-gold") + '" alt="">金塊 ' + arrow(R.gold, R.gold - M.n) + "</div>" : mats(P, M.n, true);
      act = go("確認", "取得" + P.stackNames[gold ? "gold" : "ing"], gold ? "yes" : "ansGo", gold || t === M.n) + go("跳過", "保留在桌上", "skip", true, "teal");
    }
    return shell(P, title, '<div class="bw-ask k-' + M.kind + '">' + head + B.rule() + body + "</div>" + tabs("輪到你行動", "me") + '<div class="bw-acts' + (act.split("<button").length > 2 ? " side" : "") + '">' + act + "</div>" + foot(P), { cls: "ak" });
  }

  // ── 一輪結束：誰得手、誰讓出，各自多了什麼、少了什麼 ──
  function gainHtml(P, g) {
    if (!g) return "";
    var h = g.cards.map(function (c) { return '<span class="got"><img src="' + A.url(PIC[c.t]) + '" alt="' + P.stackNames[c.t] + '"><b>+' + c.pts + " 分</b>" + (c.raven ? '<i class="rv" aria-label="附烏鴉"></i>' : "") + "</span>"; }).join("");
    ["r", "w", "g", "gold", "vial"].filter(function (k) { return g[k]; }).sort(function (a, b) { return (g[b] > 0) - (g[a] > 0); }).forEach(function (k) { h += '<span class="' + (g[k] > 0 ? "up" : "dn") + '"><img src="' + A.url(A.res[k][0]) + '" alt="' + A.res[k][1] + '"><b>' + (g[k] > 0 ? "+" : "−") + Math.abs(g[k]) + "</b></span>"; });
    return h;
  }
  function pause(P) {
    var R0 = P.round, k = R0.role, G = P.gains || {}, said = {}, plus = 0;
    R0.table.forEach(function (t) { said[t.pid] = t; }); P.order.forEach(function (id) { if (G[id]) G[id].cards.forEach(function (c) { if (c.raven) plus++; }); });
    var i0 = P.order.indexOf(R0.holder), ring = P.order.slice(i0).concat(P.order.slice(0, i0));
    var rows = ring.map(function (id) {
      var t = said[id] || { kind: "pass" }, win = id === R0.holder, tag = win ? "持有者" : t.kind === "claim" ? "被搶奪" : t.kind === "favor" ? "讓出" : "無此角色", g = gainHtml(P, G[id]), why = G[id] && G[id].miss;
      return '<div class="bw-res1 ' + (win ? "hold" : t.kind === "claim" ? "lost" : t.kind) + '">' + face(id, 42) + '<span class="nm"><b><span>' + N(id) + "</span>" + (win ? '<img src="' + A.url("crown") + '" alt="">' : "") + "</b><small>" + tag + '</small></span><span class="gs">' + (g || !G[id] ? g : '<small>' + (why ? why : (k === "cutpurse" || k === "monk") && t.kind === "favor" ? k === "monk" ? "少繳 1 份材料" : "少繳 1 個金塊" : win && (k === "cutpurse" || k === "monk") ? "放入" + P.stackNames[k === "monk" ? "ing" : "gold"] : t.kind === "pass" ? "—" : "無收益") + "</small>") + "</span></div>";
    }).join("");
    var note = P.ravens >= 4 ? "烏鴉已達 4 隻，本回合結束後計分" : plus ? "烏鴉 +" + plus + "，目前 " + P.ravens + "/4" : "";
    var v = k === "cutpurse" ? "gold" : k === "monk" ? "ing" : "", VT = v && P.tops[v].top, hv = v === "gold" ? P.pool.gold : P.pool.ing.r + P.pool.ing.w + P.pool.ing.g;
    if (VT && !(G[R0.holder] && G[R0.holder].cards.length)) note = P.stackNames[v] + "累積 " + hv + "/" + VT.need + (note ? "；" + note : "");
    return shell(P, "本輪結果", '<div class="bw-grab" style="--n:' + P.order.length + '"><div class="bw-stage">' + deco() + '<div class="bw-heroin">' + B.card(k, { mode: "hero", state: "got" }) + '</div></div><div class="bw-holder"><span>本輪' + P.roles[k].n + "：</span><b>" + N(R0.holder) + '</b></div><div class="bw-results">' + rows + '</div></div><div class="bw-next">' + (note ? "<p>" + note + "</p>" : "") + "<b>" + (P.next ? "下一輪起始玩家：" + N(P.next) : P.ravens >= 4 ? "回合結束，進行最終計分" : "回合結束，進入下一回合") + "</b></div>" + foot(P), { calm: true, fresh: plus > 0, cls: "ps" });
  }

  // ── 結束：榮譽榜 ──
  function end(P) {
    var s = S(), host = s.hostId === s.me, left = function (id) { var R = P.players[id].res; return R.r + R.w + R.g + R.gold; };
    var rank = P.result ? P.result.rank : P.order.slice().sort(function (a, b) { return P.players[b].pts - P.players[a].pts || left(b) - left(a); });
    var win = P.result ? P.result.winners : rank.filter(function (id) { return P.players[id].pts === P.players[rank[0]].pts && left(id) === left(rank[0]); });
    var top = P.players[win[0]].pts, broke = rank.some(function (id) { return win.indexOf(id) < 0 && P.players[id].pts === top; });
    // 獲勝者：八位人物之一，半身像放進大張牌框、名牌寫名字；選了別款遊戲頭像的人，維持大圓形頭像
    var h = '<div class="bw-win n' + Math.min(win.length, 3) + '" style="--rows:' + rank.length + '">' + deco() + win.map(function (id) { var f = faceKey(id); return '<div class="w' + (f.charAt(0) === "@" ? " rd" : " pc") + '"><img class="cr" src="' + A.url("crown") + '" alt="">' + (f.charAt(0) === "@" ? '<div class="bw-wface">' + face(id) + "<b>" + N(id) + "</b></div>" : B.player(f, N(id))) + "</div>"; }).join("") + '<p class="sc">' + (win.length > 1 ? "平手" : "獲勝者") + "<b>" + top + "<small>分</small></b></p></div>";
    h += '<div class="bw-paper"><ol>' + rank.map(function (id, i) {
      var p = P.players[id], c = {}, rvn = 0, no = rank.filter(function (x) { return P.players[x].pts > p.pts || (P.players[x].pts === p.pts && left(x) > left(id)); }).length + 1; p.cards.forEach(function (x) { c[x.t] = c[x.t] || [0, 0]; c[x.t][0]++; c[x.t][1] += x.pts; if (x.raven) rvn++; });
      return "<li" + (win.indexOf(id) >= 0 ? ' class="win"' : "") + '><i class="no">' + no + "</i>" + face(id, 40) + '<span class="nm">' + N(id) + (id === s.me ? "<small>你</small>" : "") + (rvn ? '<small class="r" aria-label="烏鴉 ' + rvn + ' 隻"><i class="rv"></i>×' + rvn + "</small>" : "") + '</span><b class="pt">' + p.pts + ' 分</b><span class="src">' + ["copper", "iron", "silver", "gold", "ing"].filter(function (x) { return c[x]; }).map(function (x) { return '<span><img src="' + A.url(PIC[x]) + '" alt="' + P.stackNames[x] + c[x][0] + ' 張">' + c[x][1] + "</span>"; }).join("") + (p.res.vial ? '<span><img src="' + A.url("res-vial") + '" alt="試管">' + p.res.vial + "</span>" : "") + (p.pts ? "" : "<span>未得分</span>") + "</span></li>";
    }).join("") + "</ol>" + (broke ? "<p>同分時，比較剩餘材料與金塊總數</p>" : "") + "</div>";
    h += '<div class="bw-acts side bw-again">' + (host ? B.btn("slim", "再玩一局", "", 'data-a="again"') + B.btn("slim teal", "返回房間", "", 'data-a="restart"') : "<p>等待房主選擇</p>") + "</div>";
    return shell(P, "榮譽榜", h, { cls: "en" });
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ready = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).brew || {};
    return '<div class="bwx bw-screen bw-intro' + (innerHeight < COMPACT ? " tight" : "") + (innerHeight < 610 ? " tiny" : "") + '"><h1>魔女的佳釀</h1>' + B.rule() + '<div class="bw-grab" style="--n:2"><div class="bw-stage">' + deco() + '<div class="bw-heroin">' + B.card("witch", { mode: "hero", state: "hot" }) + '</div></div></div><p class="q">' + U.esc(R.intro || "") + '</p><p class="w">' + U.esc((R.win || [""])[0]) + '</p><div class="bw-done">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<div class="' + (ok ? "ok" : "") + '">' + face(p.id, 46) + "<b>" + U.esc(p.name) + "</b><small>" + (p.connected ? ok ? "已準備" : "未準備" : "離線") + "</small></div>"; }).join("") + '</div><div class="bw-go">' + B.btn(ready ? "wait" : "", ready ? "等待其他玩家" : "準備", "", 'data-a="introReady"' + (ready ? " disabled" : "")) + '</div><p class="t"><b data-left="' + s.timerEndsAt + '"></b> 秒後開始</p><div class="f">' + (host ? '<button class="bw-link" data-a="introGo">立即開始</button><button class="bw-link" data-a="abortYes">返回房間</button>' : '<button class="bw-link" data-a="leave">離開房間</button>') + "</div></div>";
  }

  // ── 抽屜：桌面、玩家、角色能力、選單、規則、紀錄 ──
  function cost(T, R) { // 需要的材料，以及還缺什麼
    var lack = []; ["r", "w", "g"].forEach(function (c) { if (R && T[c] > R[c]) lack.push([T[c] - R[c], "份" + A.res[c][1]]); });
    return '<span class="cost">' + ["r", "w", "g"].map(function (c) { return T[c] ? B.res(c, T[c]) : ""; }).join("") + "</span>" + (R ? '<small class="' + (lack.length ? "no" : "ok") + '">' + (lack.length ? short0(lack) : "可購買") + "</small>" : "");
  }
  function rv(T) { return T.raven ? '<img class="rv" src="' + A.url("raven-sit") + '" alt="附烏鴉">' : ""; }
  function tableSheet(P) {
    var R = (P.players[S().me] || {}).res, h = '<div class="bw-pots">';
    [["copper", "pot-copper"], ["iron", "pot-iron"], ["silver", "pot-silver"]].forEach(function (q) {
      var t = P.tops[q[0]], T = t.top;
      h += '<div class="bw-prop' + (T ? "" : " out") + '"><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T ? rv(T) : '<i class="stamp">已售完</i>') + "</span><b>" + P.stackNames[q[0]] + "</b>" + (T ? '<span class="pt">' + T.pts + " 分<small>剩餘 " + t.left + "</small></span>" + cost(T, R) : "") + "</div>";
    });
    h += "</div>" + B.rule() + '<div class="bw-vaults">';
    [["gold", "chest"], ["ing", "cabinet"]].forEach(function (q) {
      var t = P.tops[q[0]], T = t.top, I = P.pool.ing, have = q[0] === "gold" ? P.pool.gold : I.r + I.w + I.g;
      h += '<div class="bw-prop v' + (T ? "" : " out") + '"><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T ? rv(T) : '<i class="stamp">已取完</i>') + "</span><span><b>" + P.stackNames[q[0]] + "</b>" + (T ? '<span class="pt">' + T.pts + ' 分</span><span class="have">' + have + " / " + T.need + (q[0] === "gold" ? " 金塊" : " 份") + "</span><small>尚缺 " + (T.need - have) + "</small>" : "") + "</span></div>";
    });
    return h + "</div>" + B.rule() + '<div class="bw-prop v book"><span class="pic"><img src="' + A.url("spellbook") + '" alt=""></span><span><b>' + U.esc(P.spell.n) + "</b><p>" + U.esc(P.spell.d) + "</p></span></div>";
  }
  function playersSheet(P) {
    return P.order.map(function (id) {
      var p = P.players[id], q = ply(id), n = {}, rvn = 0; p.cards.forEach(function (c) { n[c.t] = (n[c.t] || 0) + 1; if (c.raven) rvn++; });
      return '<div class="bw-who">' + face(id, 46) + '<div class="id"><b>' + N(id) + "</b>" + (id === S().me ? "<small>你</small>" : q.connected === false || q.left ? "<small>離線</small>" : "") + '<span class="pt">' + p.pts + " 分</span></div><div class=\"rs\">" + ["r", "w", "g", "gold", "vial"].map(function (k) { return B.res(k, p.res[k]); }).join("") + '</div><div class="ex">手牌 ' + p.hand + " 張・得分牌 " + p.cards.length + " 張" + (rvn ? "・烏鴉 " + rvn + " 隻" : "") + "</div></div>";
    }).join(B.rule());
  }
  function rolesSheet(P) {
    return P.keys.map(function (k) { return B.full(k, [P.roles[k].full, P.roles[k].fav], { state: P.blocked.indexOf(k) >= 0 ? "off" : (P.five || []).indexOf(k) >= 0 && P.hand.indexOf(k) < 0 ? "used" : "", note: P.step !== "pick" && P.hand.indexOf(k) >= 0 ? "手牌" : "" }); }).join(B.rule());
  }
  function menuSheet() {
    var s = S(), host = s.hostId === s.me && s.status === "playing";
    return '<div class="bw-room">房號<b>' + U.esc(s.code) + '</b></div><div class="bw-list"><button data-a="x.sheet" data-v="rules">遊戲規則</button><button data-a="x.sheet" data-v="log">對局紀錄</button><button data-a="x.cols">角色牌大小<small>' + (cols === 4 ? "小" : "大") + "</small></button>" + (host ? '<button data-a="x.sheet" data-v="abort">結束本局</button>' : "") + '<button data-a="x.sheet" data-v="leave">離開房間</button></div><div class="bw-vol">' + U.vol() + "</div>";
  }
  function rulesSheet() {
    var R = (window.MK_RULES || {}).brew || {}, li = function (x) { return "<li>" + U.esc(x) + "</li>"; };
    return '<p class="lead">' + U.esc(R.intro || "") + "</p><ol>" + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul>";
  }
  function ask(t, d, a, yes) { return '<p class="lead">' + d + '</p><div class="bw-acts side">' + B.btn("slim", "取消", "", 'data-a="x.sheet" data-v=""') + B.btn("slim teal", yes, "", 'data-a="' + a + '"') + "</div>"; }
  var peek = "";
  function sheetHtml(P) {
    if (!sheet) return "";
    var k = P.round && P.round.role, T = { table: "桌面", players: "玩家", menu: "選單", rules: "遊戲規則", log: "對局紀錄", abort: "結束本局？", leave: "離開房間？", role: k ? P.roles[k].n : "", roles: "角色能力", peek: peek ? P.roles[peek].n : "" }[sheet], b = "", TB = [["table", "桌面"], ["players", "玩家"], ["roles", "能力"]], tab = TB.some(function (q) { return q[0] === sheet; });
    if (sheet === "table") b = tableSheet(P); else if (sheet === "players") b = playersSheet(P); else if (sheet === "roles") b = rolesSheet(P); else if (sheet === "menu") b = menuSheet(); else if (sheet === "rules") b = rulesSheet();
    else if (sheet === "log") b = '<div class="bw-log">' + S().log.slice().reverse().map(function (l) { return "<div>" + U.esc(l.text) + "</div>"; }).join("") + "</div>";
    else if (sheet === "abort") b = ask("", "所有玩家將返回房間，本局不計分。", "abortYes", "結束"); else if (sheet === "leave") b = ask("", "使用同一台裝置輸入房號 " + U.esc(S().code) + "，即可返回本局。", "leaveYes", "離開");
    else if (sheet === "role" && k) b = B.preview(k, [P.roles[k].full, P.roles[k].fav]); else if (sheet === "peek" && peek) b = B.preview(peek, [P.roles[peek].full, P.roles[peek].fav]);
    return '<div class="bwx bw-layer" id="bwlayer"><button class="veil" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="bw-drawer" id="bwd-' + sheet + '" role="dialog" aria-label="' + T + '"><div class="dh">' + (tab ? '<div class="tb" role="tablist">' + TB.map(function (q) { return '<button role="tab" data-a="x.sheet" data-v="' + q[0] + '" aria-selected="' + (q[0] === sheet) + '">' + q[1] + "</button>"; }).join("") + "</div>" : "<h3>" + T + "</h3>") + '<button class="bw-link" data-a="x.sheet" data-v="">關閉</button></div><div class="db">' + b + "</div></div></div>";
  }

  function draw(P) {
    if (S().status === "ended" || P.step === "over") return end(P);
    if (P.step === "pick") return pick(P);
    if (P.step === "lead") return leadView(P);
    if (P.step === "ask" && P.myAsk) return choose(P);
    if (P.step === "pause") return pause(P);
    return grab(P);
  }
  function act(v, a, d) { // 送出後鎖住按鈕，避免連點；太久沒有回應就讓人再按一次
    if (sent === key) return;
    var k0 = key; sent = key; sentV = v; U.send(a, d); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.render(); } }, 6000);
  }
  function list() { var o = []; ING.forEach(function (c) { for (var i = 0; i < cnt[c]; i++) o.push(c); }); return o; }

  V.brew = {
    full: function () { return true; },
    intro: function () { U = window.MK_UI; load(); return intro(); },
    // 開場先載好的圖（src/flow.js）：小圖、角色的小卡和大牌；背景和字體由 flow.js 從樣式表找
    assets: function () {
      var l = FIRST.concat(Object.keys(A.res).map(function (k) { return A.res[k][0]; })).map(A.url);
      Object.keys(A.roles).forEach(function (k) { var s = A.role(k, "s"), b = A.role(k, "l"); if (s) l.push(s); if (b && b !== s) l.push(b); });
      try { U = window.MK_UI; var F = faces(); Object.keys(F).forEach(function (id) { l.push(faceUrl(F[id])); }); } catch (e) {} // 這一局每個人的頭像
      return l;
    },
    view: function (P) {
      U = window.MK_UI; load();
      if (P.ravens >= 4 && preP !== S().gid) { // 最後一回合：先載好榮譽榜要用的半身像
        preP = S().gid; var F = faces(); Object.keys(F).forEach(function (id) { if (F[id].charAt(0) !== "@") new Image().src = A.player(F[id], "p"); });
      }
      var R0 = P.round, M = P.myAsk, mine = P.mustFollow || M || (P.step === "lead" && R0.leader === S().me), nk = [S().gid, S().status, P.set, P.step, P.hand.length, R0 ? R0.role + R0.table.length + R0.leader : "", M ? M.kind + M.mode : "", mine ? 1 : 0, P.picked ? 1 : 0].join("|");
      if (nk !== key) {
        // 輪到自己、或換到新階段時收起抽屜，按鈕和結果才不會被蓋住
        if (S().status === "ended") sheet = "";
        else if (key && sheet !== "leave" && sheet !== "abort" && (mine || P.step === "pick" && !P.picked || P.step === "pause" || P.step === "over")) sheet = "";
        key = nk; sent = ""; lead = ""; pickOne = ""; cnt = { r: 0, w: 0, g: 0 };
        if (selSet !== S().gid + "|" + P.set) { selSet = S().gid + "|" + P.set; sel = []; look = ""; }
      }
      return draw(P);
    },
    reset: function () { sheet = ""; sent = ""; key = ""; sel = []; look = ""; selSet = 0; lead = ""; pickOne = ""; was = null; fx = null; },
    click: function (a, v) {
      var P = S().party, i;
      if (a === "sheet") { sheet = v || ""; return U.render(); }
      if (a === "peek") { peek = v; sheet = "peek"; return U.render(); }
      if (a === "cols") { cols = cols === 4 ? 3 : 4; try { localStorage.setItem("mk_brew_cols", cols); } catch (e) {} return U.render(); }
      if (sent === key) return;
      if (a === "pick") {
        if (held) { held = false; return; }
        look = v;
        if (P.blocked.indexOf(v) < 0) { i = sel.indexOf(v); if (i >= 0) sel.splice(i, 1); else if (sel.length < 5) sel.push(v); else U.toast("最多選擇 5 張，請先取消一張"); }
        return U.render();
      }
      if (a === "pickGo" && sel.length === 5) return act(a, "pick", { roles: sel.slice() });
      if (a === "lead") { lead = lead === v && P.hand.length > 1 ? "" : v; return U.render(); }
      if (a === "leadGo" && lead) return act(a, "lead", { role: lead });
      if (a === "claim" || a === "favor") return act(a === "claim" ? "1" : "0", "follow", { claim: a === "claim" });
      if (a === "one") { pickOne = pickOne === v ? "" : v; return U.render(); }
      if (a === "adj") { i = v.split(":"); cnt[i[0]] = Math.max(0, cnt[i[0]] + Number(i[1])); return U.render(); }
      if (a === "oneGo" && pickOne) return act(a, "ans", { color: pickOne });
      if (a === "stackGo" && pickOne) return act(a, "ans", { stack: pickOne });
      if (a === "ansGo") return act(a, "ans", { colors: list() });
      if (a === "yes") return act(a, "ans", { yes: true });
      if (a === "skip") return act(a, "ans", {});
    },
  };
  var FIRST = ["crown", "raven-full", "raven-line", "raven-sit", "frame-card", "btn-gold", "btn-teal", "pot-copper", "pot-iron", "pot-silver", "chest", "cabinet", "spellbook"];
  function load() {
    if (loaded) return; loaded = true;
    A.preload(FIRST.concat(Object.keys(A.res).map(function (k) { return A.res[k][0]; })));
    Object.keys(A.roles).forEach(function (k) { var u = A.role(k, "s"); if (u) new Image().src = u; });
  }
  // 挑角色時長按一張牌：打開能力預覽，不改變選取
  var held = false, holdT = 0;
  function drop() { clearTimeout(holdT); }
  document.addEventListener("pointerdown", function (e) {
    var c = e.target.closest && e.target.closest(".bw-grid [data-v]"); held = false; drop();
    if (c) holdT = setTimeout(function () { held = true; peek = c.getAttribute("data-v"); sheet = "peek"; U.render(); }, 480);
  });
  ["pointerup", "pointercancel", "scroll"].forEach(function (e) { document.addEventListener(e, drop, true); });
  document.addEventListener("pointermove", function (e) { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) drop(); });
  document.addEventListener("contextmenu", function (e) { if (e.target.closest && e.target.closest(".bw-grid")) e.preventDefault(); });
  ["online", "offline", "resize"].forEach(function (e) { window.addEventListener(e, function () { if (e === "resize") setH(); if (U && document.body.classList.contains("bw-on")) U.render(); }); });
  function setH() { document.documentElement.style.setProperty("--bwh", window.innerHeight + "px"); }
  setH();
})();
