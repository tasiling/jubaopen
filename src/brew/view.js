// 魔女的佳釀：遊戲畫面（復古版畫版）。主程式 app.js 透過 MK_VIEWS.brew 呼叫，從開場到結束都是自己的全螢幕畫面
// 開場 intro、挑角色 pick、帶頭出牌 lead、搶角色 grab（follow／別人選擇時）、選擇 choose（ask）、一輪結束 pause、榮譽榜 end
(function () {
  var U = null, B = window.MK_BREW, A = window.MK_BREW_ASSETS, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var sheet = "", sent = "", sentV = "", key = "", loaded = false;
  var sel = [], selSet = 0, look = "", lead = "", cnt = { r: 0, w: 0, g: 0 }, pickOne = ""; // 還沒送出的選擇，只留在自己的手機上
  var ING = ["r", "w", "g"], POTS = [["copper", "pot-copper"], ["iron", "pot-iron"], ["silver", "pot-silver"]], PIC = { copper: "pot-copper", iron: "pot-iron", silver: "pot-silver", gold: "chest", ing: "cabinet" };
  var cols = 4; try { cols = localStorage.getItem("mk_brew_cols") === "3" ? 3 : 4; } catch (e) {}
  var COMPACT = 780; // 看得到的高度低於這個值（iPhone 的 Safari 有工具列時），改用比較緊的排法
  function S() { return U.S(); }
  function N(id) { return U.N(id); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 玩家頭像：依座位固定，用五位已有插畫的角色，只是代表玩家，和手上的角色牌無關
  var FACES = ["snake", "alch", "witch", "cutpurse", "warlock"];
  function faceKey(id) { var i = 0; S().players.forEach(function (p, j) { if (p.id === id) i = j; }); return FACES[i % 5]; }
  function face(id, size) { return B.avatar(faceKey(id), size); }

  // 按鈕上的短說明（規則和 party.js 的 WB_ROLES 一致，只是寫得比較短）
  var SHORT = {
    wolf: ["拿 3 份狼血", "拿 1 份狼血"], snake: ["拿 3 份蛇毒", "拿 1 份蛇毒"], herb: ["拿 3 份藥草汁", "拿 1 份藥草汁"],
    alch: ["1 份材料換 5 金塊", "1 份材料換 2 金塊"], fort: ["1 金塊換 2 支試管", "1 金塊換 1 支試管"], assist: ["1 金塊換 3 份材料", "1 金塊換 1 份材料"],
    wizard: ["付材料買銅鍋", "付材料，另加 2 金塊買銅鍋"], witch: ["付材料買鐵鍋", "付材料，另加 2 金塊買鐵鍋"], druid: ["付材料買銀鍋", "付材料，另加 2 金塊買銀鍋"],
    cutpurse: ["每人交 1/3 金塊，湊滿拿金櫃", "這次少交 1 個金塊"], monk: ["每人交 1/4 材料，湊滿拿藥櫃", "這次少交 1 份材料"], warlock: ["施展魔咒書", "拿 1 金塊"],
  };
  function short(P, k, i) { return k === "warlock" && !i ? "施展「" + P.spell.n + "」" : SHORT[k][i]; }

  var STACK = { wizard: "copper", witch: "iron", druid: "silver" };
  // 現在用這個角色會不會落空（只看自己的材料；後面的人搶走、或中途被討走就不一定了）
  function block(P, k, fav) {
    var R = (P.players[S().me] || {}).res, st = STACK[k], T, lack;
    if (!R) return "";
    if (k === "alch" && !(R.r + R.w + R.g)) return "沒有材料可以換";
    if ((k === "fort" || k === "assist") && R.gold < 1) return "沒有金塊";
    if (st) { T = P.tops[st].top; if (!T) return P.stackNames[st] + "賣完了"; lack = lacks(T, R); if (fav && R.gold < 2) lack.push("金塊 " + (2 - R.gold)); return lack.length ? "缺 " + lack.join("、") : ""; }
    return "";
  }
  function lacks(T, R) { return ING.filter(function (c) { return T[c] > R[c]; }).map(function (c) { return A.res[c][1] + " " + (T[c] - R[c]); }); }

  // ── 共用外框 ──
  function shell(P, title, body, o) {
    o = o || {};
    var s = S(), start = s.timerStartsAt || s.now, total = Math.max(1, (s.timerEndsAt || 0) - start);
    var h = '<div class="bwx bw-screen' + (innerHeight < COMPACT ? " tight" : "") + (innerHeight < 610 ? " tiny" : "") + " " + (o.cls || "") + '"><div class="bw-head"><button class="bw-menu" data-a="x.sheet" data-v="menu" aria-label="選單"><i></i><i></i><i></i></button><span class="set"><span>第' + P.set + '組</span><i class="bw-vline"></i></span><h2' + (title.length > 3 ? ' class="four"' : "") + ">" + title + '</h2><span class="end"><i class="bw-vline"></i><span>' + B.ravens(P.ravens, false, o.fresh) + "</span></span></div>" + B.rule();
    h += s.timerEndsAt ? '<div class="bw-timer"' + (o.calm ? "" : ' data-low="' + s.timerEndsAt + '"') + ">" + '<div class="tube"><div class="bed"><i data-ends="' + s.timerEndsAt + '" data-total="' + total + '"></i></div></div><span class="t"><b data-left="' + s.timerEndsAt + '"></b><small>秒</small></span></div>' : "";
    if (navigator.onLine === false) h += '<div class="bw-net">網路中斷，正在重新連線…</div>';
    return h + body + "</div>" + sheetHtml(P);
  }
  function tabs(mid, cls) { return '<div class="bw-turn ' + (cls || "") + '"><button class="bw-link" data-a="x.sheet" data-v="table">桌面</button><span class="m">' + mid + '</span><button class="bw-link" data-a="x.sheet" data-v="players">玩家</button></div>'; }

  function deco() { return '<div class="bw-deco" style="--m:url(brew/img/sky-l.webp)"></div><div class="bw-deco r" style="--m:url(brew/img/sky-r.webp)"></div><div class="bw-deco p" style="--m:url(brew/img/plant-l.webp)"></div><div class="bw-deco p r" style="--m:url(brew/img/plant-r.webp)"></div>'; }
  function foot(P) { return B.rule() + bar(P); }
  function mini(P, hot) { return P.hand.length ? '<div class="bw-mini">' + P.hand.map(function (x) { return B.card(x, { mode: "hand", state: x === hot ? "hot" : "" }); }).join("") + "</div>" : ""; }

  // ── 搶角色（也用在等別人選擇的時候）──
  var DOING = { pick1: "正在選要換掉的材料", vial: "買下鍋子了，正在考慮要不要換試管", gain: "正在選想要的材料", pay: "正在選要交出的材料", stack: "正在選要買的鍋子", addGold: "正在考慮要不要補金塊，拿走金櫃", addIng: "正在考慮要不要補材料，拿走藥櫃" };
  function grab(P) {
    var R0 = P.round, me = S().me, k = R0.role, r = P.roles[k], said = {}, rows = "", mine = null, claims = 0, lostTo = "";
    R0.table.forEach(function (t) { said[t.pid] = t; if (t.kind === "claim") claims++; if (t.pid === me) mine = t; });
    var i0 = P.order.indexOf(R0.leader), ring = P.order.slice(i0).concat(P.order.slice(0, i0));
    // 輪到自己時，自己的位置就是下面兩個大按鈕，上面不重複列
    ring.filter(function (id) { return !(P.mustFollow && id === me); }).forEach(function (id) {
      var t = said[id], now = id === R0.current, hold = t && t.kind === "claim" && id === R0.holder, off = ply(id).connected === false || ply(id).left;
      var st = t ? (hold ? "hold" : t.kind === "claim" ? "lost" : t.kind === "favor" ? "favor" : "pass") : now ? "now" : "wait";
      var say = t ? (t.kind === "claim" ? (id === R0.leader ? "我是" + r.n + (hold ? "！" : "。") : "我才是" + r.n + "！") : t.kind === "favor" ? "就這樣吧。" : "沒有這張牌") : now ? '正在決定<i class="dots"><i></i><i></i><i></i></i>' : "還沒輪到";
      rows += '<div class="bw-call ' + st + '" id="bwc-' + id + "-" + st + '">' + face(id) + '<span class="nm"><b>' + N(id) + "</b>" + (hold ? '<img src="' + A.url("crown") + '" alt="目前持有">' : "") + (off ? "<small>離線</small>" : id === me ? "<small>你</small>" : "") + '</span><i class="bw-vline"></i><span class="say">' + say + (st === "lost" ? "<small>被搶走</small>" : "") + "</span></div>";
    });
    var h = '<div class="bw-stage">' + deco() +
      '<div class="bw-heroin' + (claims === 1 ? " play" : "") + '" id="bwh-' + k + "-" + claims + '">' + B.card(k, { mode: "hero", state: "hot", attrs: 'type="button" data-a="x.sheet" data-v="role" aria-label="' + r.n + '，看能力"' }) + "</div></div>";
    h += '<div class="bw-holder" id="bwo-' + R0.holder + '"><img src="' + A.url("crown") + '" alt=""><span>目前持有者</span><b>' + N(R0.holder) + "</b></div>";
    h += '<div class="bw-calls">' + rows + "</div>";
    if (P.step === "ask") {
      h += tabs("等 " + N(P.ask.pid) + " 選擇") + '<div class="bw-wait"><p>' + (P.ask.mode === "full" ? "" : "讓出角色的小好處：") + DOING[P.ask.kind] + "</p>" + mini(P) + "</div>";
    } else if (P.mustFollow) {
      var w = sent === key;
      h += tabs("輪到你了", "me") + '<div class="bw-acts">' + btn("", "claim", w && sentV === "1" ? "送出中" : "我才是" + r.n + "！", short(P, k, 0), w, w && sentV === "1") + btn("teal", "favor", w && sentV === "0" ? "送出中" : "就這樣吧", short(P, k, 1), w, w && sentV === "0") + "</div>";
    } else {
      var has = P.hand.indexOf(k) >= 0, msg = mine && mine.kind === "claim" ? (R0.holder === me ? "角色現在在你手上，後面的人還可以搶走" : "角色被 " + N(R0.holder) + " 搶走了，這輪沒有收穫") : mine && mine.kind === "favor" ? "你讓出了這張，已經拿到小好處" : has ? "你也有這張牌，等一下就輪到你" : "你沒有這張牌，這輪不用回應";
      h += tabs("等 " + N(R0.current) + " 決定") + '<div class="bw-wait' + (mine && mine.kind === "claim" && R0.holder !== me ? " bad" : "") + '"><p>' + msg + "</p>" + mini(P, k) + "</div>";
    }
    return shell(P, P.step === "ask" && P.ask.mode === "full" ? "執行能力" : "搶角色", '<div class="bw-grab" style="--n:' + (P.order.length - 1) + '">' + h + "</div>" + foot(P));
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
      return '<span class="c' + (T ? "" : " out") + '"><img class="pt0" src="' + A.url(q[1]) + '" alt="' + P.stackNames[q[0]] + '"><span>' + (T ? "<b>" + T.pts + " 分" + (T.raven ? '<i class="rv" aria-label="有烏鴉"></i>' : "") + (lacks(T, R).length ? "" : '<i class="ok" aria-label="材料足夠"></i>') + '</b><span class="cs">' + ING.map(function (c) { return T[c] ? '<span class="' + (T[c] > R[c] ? "no" : "") + '"><img src="' + A.url(A.res[c][0]) + '" alt="' + A.res[c][1] + '">' + T[c] + "</span>" : ""; }).join("") + "</span>" : "<b>賣完了</b>") + "</span></span>";
    }).join("");
    if (two) {
      h += [["gold", "chest"], ["ing", "cabinet"]].map(function (q) {
        var T = P.tops[q[0]].top, I = P.pool.ing, have = q[0] === "gold" ? P.pool.gold : I.r + I.w + I.g;
        return '<span class="c' + (T ? "" : " out") + '"><img class="pt0" src="' + A.url(q[1]) + '" alt="' + P.stackNames[q[0]] + '"><span>' + (T ? "<b>" + T.pts + " 分" + (T.raven ? '<i class="rv" aria-label="有烏鴉"></i>' : "") + '</b><span class="cs"><span>' + have + " / " + T.need + "</span></span>" : "<b>拿光了</b>") + "</span></span>";
      }).join("") + '<span class="c"><img class="pt0" src="' + A.url("spellbook") + '" alt="魔咒書"><span><b>魔咒書</b><span class="cs"><span>' + U.esc(P.spell.n) + "</span></span></span></span>";
    }
    return h + "</button>";
  }

  // ── 挑角色 ──
  function pick(P) {
    var me = S().me, high = innerHeight >= COMPACT;
    if (P.picked) {
      var wait = P.order.filter(function (id) { return !P.players[id].picked; });
      return shell(P, "挑角色", '<div class="bw-mid"><h3 class="bw-cap">你帶的 5 張角色</h3><div class="bw-five">' + (P.five || P.hand).map(function (k) { return B.card(k, { attrs: 'type="button" data-a="x.peek" data-v="' + k + '" aria-label="' + P.roles[k].n + '，看能力"' }); }).join("") + "</div>" + B.rule() +
        '<div class="bw-done">' + P.order.map(function (id) { var ok = P.players[id].picked, q = ply(id); return '<div class="' + (ok ? "ok" : "") + '">' + face(id, 54) + "<b>" + N(id) + "</b><small>" + (ok ? "挑好了" : q.connected === false || q.left ? "離線" : "還在挑") + "</small></div>"; }).join("") + '</div></div><div class="bw-strips">' + strip(P, 1) + "</div>" + tabs("等 " + (wait.length === 1 ? N(wait[0]) : wait.length + " 個人") + " 挑好") + foot(P));
    }
    var n = sel.length, w = sent === key, L = look && P.roles[look];
    var h = '<div class="bw-strips">' + strip(P, high) + "</div>";
    h += '<div class="bw-grid c' + cols + '">' + P.keys.map(function (k) {
      var off = P.blocked.indexOf(k) >= 0, i = sel.indexOf(k), on = i >= 0;
      return B.card(k, { state: off ? "off" : on ? "sel" : n === 5 ? "rest" : "can", order: on ? i + 1 : 0, attrs: 'type="button" id="bwp-' + k + '" data-a="x.pick" data-v="' + k + '" aria-pressed="' + on + '"' + (off ? ' aria-disabled="true"' : "") });
    }).join("") + "</div>";
    h += '<div class="bw-look' + (L ? " f-" + A.roles[look].fam : "") + '" id="bwlk-' + look + '">' + (L ? '<b class="nm">' + L.n + (P.blocked.indexOf(look) >= 0 ? "<small>這組停用</small>" : "") + '</b><span class="ab"><span><i>搶</i>' + short(P, look, 0) + '</span><span class="y"><i>讓</i>' + short(P, look, 1) + "</span></span>" : '<span class="hint">點牌挑選，能力會寫在這裡；再點一次取消</span>') + '<button class="bw-link" data-a="x.sheet" data-v="roles">能力表</button></div>';
    var slots = ""; for (var i = 0; i < 5; i++) slots += sel[i] ? '<button class="on f-' + A.roles[sel[i]].fam + '" id="bws-' + sel[i] + '" data-a="x.pick" data-v="' + sel[i] + '" aria-label="取消' + P.roles[sel[i]].n + '"' + (w ? " disabled" : "") + ">" + P.roles[sel[i]].n + "</button>" : '<span class="em">' + (i + 1) + "</span>";
    h += '<div class="bw-slots">' + slots + '</div><div class="bw-go">' + B.btn("slim" + (w ? " wait" : ""), w ? "送出中" : n === 5 ? "就帶這 5 張" : "已選 " + n + "/5，還差 " + (5 - n) + " 張", "", 'data-a="x.pickGo"' + (n === 5 && !w ? "" : " disabled")) + "</div>";
    return shell(P, "挑角色", h + foot(P), { cls: "pk" + (cols === 3 ? " big" : "") });
  }

  // ── 帶頭出牌 ──
  function gone(P) { return (P.five || []).filter(function (k) { return P.hand.indexOf(k) < 0; }); }
  function usedRow(P) { var u = gone(P); return u.length ? '<div class="bw-used"><span>這組已經出過</span>' + u.map(function (k) { return '<i class="f-' + A.roles[k].fam + '">' + P.roles[k].n + "</i>"; }).join("") + "</div>" : ""; }
  function leadView(P) {
    var R0 = P.round, me = S().me, n = P.hand.length, w = sent === key;
    if (R0.leader !== me) {
      return shell(P, "帶頭出牌", '<div class="bw-grab" style="--n:2"><div class="bw-stage">' + deco() + '<div class="bw-lead1" id="bwl-' + R0.leader + '">' + face(R0.leader, 132) + "<h3>" + N(R0.leader) + '</h3><p>正在挑要帶頭的角色<i class="dots"><i></i><i></i><i></i></i></p></div></div></div><div class="bw-strips">' + strip(P, 1) + "</div>" + tabs("等 " + N(R0.leader) + " 出牌") + '<div class="bw-wait show">' + (n ? "<p>說到你手上的角色時，就要回應</p>" + mini(P) : "<p>你這組的角色都出完了，等大家出完就換下一組</p>") + "</div>" + foot(P));
    }
    if (n === 1) lead = P.hand[0];
    var rows = P.hand.map(function (k) {
      var r = P.roles[k], on = lead === k, no = block(P, k);
      return '<button class="bw-row f-' + A.roles[k].fam + (on ? " on" : "") + '" id="bwr-' + k + '" data-a="x.lead" data-v="' + k + '" aria-pressed="' + on + '"' + (w ? " disabled" : "") + ">" + B.card(k, { mode: "pic" }) + "<span><b>" + r.n + "<small>" + (no ? "" : A.fam[A.roles[k].fam].n) + "</small>" + (no ? '<em>' + no + "</em>" : "") + '</b><span class="ab"><i>搶</i>' + short(P, k, 0) + '</span><span class="ab y"><i>讓</i>' + short(P, k, 1) + "</span></span>" + (on ? '<i class="seal">✓</i>' : "") + "</button>";
    }).join("");
    return shell(P, "帶頭出牌", tabs("選一張帶頭", "me") + '<div class="bw-rows" style="--n:' + Math.max(n, 2) + '">' + rows + "</div>" + usedRow(P) + '<div class="bw-go">' + B.btn("" + (w ? "wait" : ""), w ? "送出中" : lead ? "我是" + P.roles[lead].n + "！" : "先選一張角色", lead && !w ? "有同一張的人可以搶走" : "", 'data-a="x.leadGo"' + (lead && !w ? "" : " disabled")) + "</div>" + foot(P), { cls: "ld" });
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
      return '<div class="bw-mat' + (v ? " on" : "") + (give && !R[c] ? " none" : "") + '"><img src="' + A.url(A.res[c][0]) + '" alt=""><span class="nm"><b>' + A.res[c][1] + "</b><small>" + (v ? "你有 " + arrow(R[c], R[c] + (give ? -v : v)) : give && !R[c] ? "你沒有這種材料" : "你有 " + R[c]) + "</small></span>" + B.step("−", 'data-a="x.adj" data-v="' + c + ':-1" aria-label="' + A.res[c][1] + '減 1"' + (v && !w ? "" : " disabled")) + '<span class="n">' + v + "</span>" + B.step("＋", 'data-a="x.adj" data-v="' + c + ':1" aria-label="' + A.res[c][1] + '加 1"' + (t < n && v < max && !w ? "" : " disabled")) + "</div>";
    }).join("") + "</div>" + '<div class="bw-need" id="bwn-' + t + '">已選 <b>' + t + "/" + n + "</b><span>" + (t < n ? "還需選擇 " + (n - t) + " 份" : "選好了") + "</span></div>";
  }
  function tiles(P, list, get) { // 選一種材料：只要一份
    var R = P.players[S().me].res, w = sent === key;
    return '<div class="bw-tiles">' + ING.map(function (c) {
      var ok = list.indexOf(c) >= 0, on = pickOne === c;
      return '<button class="bw-tile' + (on ? " on" : "") + '" data-a="x.one" data-v="' + c + '" aria-pressed="' + on + '"' + (ok && !w ? "" : " disabled") + '><img src="' + A.url(A.res[c][0]) + '" alt=""><b>' + A.res[c][1] + "</b><small>" + (ok ? on ? arrow(R[c], R[c] - 1) : "你有 " + R[c] : "你沒有") + "</small>" + (on ? '<i class="seal">✓</i>' : "") + "</button>";
    }).join("") + "</div>" + '<div class="bw-need">' + (pickOne ? "交出 1 份" + A.res[pickOne][1] + "<span>" + A.res[get[0]][1] + " " + arrow(R[get[0]], R[get[0]] + get[1]) + "</span>" : "選一種材料交出去") + "</div>";
  }
  function choose(P) {
    var M = P.myAsk, R = P.players[S().me].res, full = M.mode === "full", k = M.role, w = sent === key, t = tot(), head = "", body = "", act = "", title = "選材料";
    var from = full ? "你是" + P.roles[k].n : "你讓出了" + P.roles[k].n, spell = k === "warlock";
    var pic = spell ? '<span class="pic k-book"><img src="' + A.url("spellbook") + '" alt=""></span>' : B.card(k, { mode: "pic" });
    function go(label, sub, a, ok, kind) { return B.btn((kind || "") + (w && sentV === a ? " wait" : ""), w && sentV === a ? "送出中" : label, w && sentV === a ? "" : sub, 'data-a="x.' + a + '"' + (ok && !w ? "" : " disabled")); }
    if (M.kind === "pick1") {
      title = "換金塊"; head = ctx(pic, from, "交出 1 份材料，換 " + (full ? 5 : 2) + " 個金塊"); body = tiles(P, M.colors || [], ["gold", full ? 5 : 2]);
      act = go("換 " + (full ? 5 : 2) + " 金塊", pickOne ? "" : "先選一種材料", "oneGo", pickOne);
    } else if (M.kind === "vial") {
      var C = P.players[S().me].cards, last = C[C.length - 1] || { t: STACK[k] || "iron", pts: 0 };
      title = "買下鍋子"; head = ctx(picOf(last.t, last), "買下" + P.stackNames[last.t] + "，得 " + last.pts + " 分", (last.raven ? "烏鴉也飛來了。" : "") + "可以再交 1 份材料，換 1 支試管（1 分）", "buy"); body = tiles(P, ING.filter(function (c) { return R[c] > 0; }), ["vial", 1]);
      act = go("換 1 支試管", pickOne ? "" : "先選一種材料", "oneGo", pickOne) + go("不用了", "", "skip", true, "teal");
    } else if (M.kind === "gain") {
      title = "拿材料"; head = ctx(pic, spell ? P.spell.n : from, M.n === 1 ? "付 1 金塊，拿 1 份喜歡的材料" : (spell ? "" : "付 1 金塊，") + "拿 " + M.n + " 份材料，種類隨你選"); body = mats(P, M.n, false);
      act = go("拿這 " + M.n + " 份", t < M.n ? "還需選擇 " + (M.n - t) + " 份" : "", "ansGo", t === M.n);
    } else if (M.kind === "pay") {
      var T = P.tops[M.stack].top || { pts: 0 };
      title = "付材料"; head = ctx(picOf(M.stack, T), P.spell.n + "：買" + P.stackNames[M.stack] + "，得 " + T.pts + " 分", "交出任意 " + M.n + " 份材料，種類不限" + (T.raven ? "。買下後烏鴉加 1" : ""), "buy"); body = mats(P, M.n, true);
      act = go("買下" + P.stackNames[M.stack], t < M.n ? "還需選擇 " + (M.n - t) + " 份" : "", "ansGo", t === M.n);
    } else if (M.kind === "stack") {
      title = "選鍋子"; head = ctx(pic, P.spell.n, "照卡面價格，買三種鍋子其中一個");
      body = '<div class="bw-pots pickable">' + POTS.map(function (q) {
        var T2 = P.tops[q[0]].top, ok = (M.stacks || []).indexOf(q[0]) >= 0, on = pickOne === q[0];
        return '<button class="bw-prop' + (on ? " on" : "") + (T2 ? "" : " out") + '" data-a="x.one" data-v="' + q[0] + '" aria-pressed="' + on + '"' + (ok && !w ? "" : " disabled") + '><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T2 ? rv(T2) : '<i class="stamp">賣完了</i>') + "</span><b>" + P.stackNames[q[0]] + "</b>" + (T2 ? '<span class="pt">' + T2.pts + " 分</span>" + cost(T2, R) : "") + (on ? '<i class="seal">✓</i>' : "") + "</button>";
      }).join("") + "</div>";
      act = go(pickOne ? "買下" + P.stackNames[pickOne] : "先選一個鍋子", "", "stackGo", pickOne);
    } else {
      var gold = M.kind === "addGold", V = P.tops[gold ? "gold" : "ing"].top || { need: 0, pts: 0 }, I = P.pool.ing, have = gold ? P.pool.gold : I.r + I.w + I.g, pips = "";
      for (var i = 0; i < V.need; i++) pips += '<i class="' + (i < have ? "on" : i < have + (gold ? M.n : t) ? "add" : "") + '"></i>';
      title = gold ? "補金塊" : "補材料";
      head = ctx(picOf(gold ? "gold" : "ing", V), P.stackNames[gold ? "gold" : "ing"] + "還差 " + M.n + (gold ? " 個金塊" : " 份"), "自己補滿就能拿走，得 " + V.pts + " 分" + (V.raven ? "，烏鴉加 1" : ""), "buy") + '<div class="bw-pips' + (gold ? "" : " ing") + '">' + pips + "</div>";
      body = gold ? '<div class="bw-need big"><img src="' + A.url("res-gold") + '" alt="">你的金塊 ' + arrow(R.gold, R.gold - M.n) + "</div>" : mats(P, M.n, true);
      act = go(gold ? "補 " + M.n + " 個金塊" : "補 " + M.n + " 份材料", gold || t === M.n ? "拿走" + P.stackNames[gold ? "gold" : "ing"] : "還需選擇 " + (M.n - t) + " 份", gold ? "yes" : "ansGo", gold || t === M.n) + go("不補", "留在桌上", "skip", true, "teal");
    }
    return shell(P, title, '<div class="bw-ask k-' + M.kind + '">' + head + B.rule() + body + "</div>" + tabs("輪到你選", "me") + '<div class="bw-acts' + (act.split("<button").length > 2 ? " side" : "") + '">' + act + "</div>" + foot(P), { cls: "ak" });
  }

  // ── 一輪結束：誰得手、誰讓出，各自多了什麼、少了什麼 ──
  function gainHtml(P, g) {
    if (!g) return "";
    var h = g.cards.map(function (c) { return '<span class="got"><img src="' + A.url(PIC[c.t]) + '" alt="' + P.stackNames[c.t] + '"><b>+' + c.pts + " 分</b>" + (c.raven ? '<i class="rv" aria-label="烏鴉加 1"></i>' : "") + "</span>"; }).join("");
    ["r", "w", "g", "gold", "vial"].filter(function (k) { return g[k]; }).sort(function (a, b) { return (g[b] > 0) - (g[a] > 0); }).forEach(function (k) { h += '<span class="' + (g[k] > 0 ? "up" : "dn") + '"><img src="' + A.url(A.res[k][0]) + '" alt="' + A.res[k][1] + '"><b>' + (g[k] > 0 ? "+" : "−") + Math.abs(g[k]) + "</b></span>"; });
    return h;
  }
  function pause(P) {
    var R0 = P.round, k = R0.role, G = P.gains || {}, said = {}, plus = 0;
    R0.table.forEach(function (t) { said[t.pid] = t; }); P.order.forEach(function (id) { if (G[id]) G[id].cards.forEach(function (c) { if (c.raven) plus++; }); });
    var i0 = P.order.indexOf(R0.holder), ring = P.order.slice(i0).concat(P.order.slice(0, i0));
    var rows = ring.map(function (id) {
      var t = said[id] || { kind: "pass" }, win = id === R0.holder, tag = win ? "得手" : t.kind === "claim" ? "被搶走" : t.kind === "favor" ? "讓出" : "沒有這張牌", g = gainHtml(P, G[id]), why = G[id] && G[id].miss;
      return '<div class="bw-res1 ' + (win ? "hold" : t.kind === "claim" ? "lost" : t.kind) + '">' + face(id, 42) + '<span class="nm"><b><span>' + N(id) + "</span>" + (win ? '<img src="' + A.url("crown") + '" alt="">' : "") + "</b><small>" + tag + '</small></span><span class="gs">' + (g || !G[id] ? g : '<small>' + (why ? why : (k === "cutpurse" || k === "monk") && t.kind === "favor" ? k === "monk" ? "少交 1 份材料" : "少交 1 個金塊" : win && (k === "cutpurse" || k === "monk") ? "都放上" + P.stackNames[k === "monk" ? "ing" : "gold"] : t.kind === "pass" ? "—" : "沒有收穫") + "</small>") + "</span></div>";
    }).join("");
    var note = P.ravens >= 4 ? "烏鴉到齊了，這組打完就結算" : plus ? "烏鴉飛來 " + plus + " 隻，現在 " + P.ravens + "/4" : "";
    var v = k === "cutpurse" ? "gold" : k === "monk" ? "ing" : "", VT = v && P.tops[v].top, hv = v === "gold" ? P.pool.gold : P.pool.ing.r + P.pool.ing.w + P.pool.ing.g;
    if (VT && !(G[R0.holder] && G[R0.holder].cards.length)) note = P.stackNames[v] + "累積到 " + hv + "/" + VT.need + (note ? "；" + note : "");
    return shell(P, "這輪結果", '<div class="bw-grab" style="--n:' + P.order.length + '"><div class="bw-stage">' + deco() + '<div class="bw-heroin">' + B.card(k, { mode: "hero", state: "got" }) + '</div></div><div class="bw-holder"><b>' + N(R0.holder) + "</b><span>是" + P.roles[k].n + '</span></div><div class="bw-results">' + rows + '</div></div><div class="bw-next">' + (note ? "<p>" + note + "</p>" : "") + "<b>" + (P.next ? "下一輪由 " + N(P.next) + " 帶頭" : P.ravens >= 4 ? "這組打完了，準備結算" : "這組打完了，準備挑下一組") + "</b></div>" + foot(P), { calm: true, fresh: plus > 0, cls: "ps" });
  }

  // ── 結束：榮譽榜 ──
  function end(P) {
    var s = S(), host = s.hostId === s.me, left = function (id) { var R = P.players[id].res; return R.r + R.w + R.g + R.gold; };
    var rank = P.result ? P.result.rank : P.order.slice().sort(function (a, b) { return P.players[b].pts - P.players[a].pts || left(b) - left(a); });
    var win = P.result ? P.result.winners : rank.filter(function (id) { return P.players[id].pts === P.players[rank[0]].pts && left(id) === left(rank[0]); });
    var top = P.players[win[0]].pts, broke = rank.some(function (id) { return win.indexOf(id) < 0 && P.players[id].pts === top; });
    var h = '<div class="bw-win n' + Math.min(win.length, 3) + '">' + deco() + win.map(function (id) { return '<div class="w"><img class="cr" src="' + A.url("crown") + '" alt="">' + B.card(faceKey(id), { mode: "hero", state: "got", label: N(id) }) + "</div>"; }).join("") + '<p class="sc">' + (win.length > 1 ? "平手獲勝" : "獲勝者") + "<b>" + top + "<small>分</small></b></p></div>";
    h += '<div class="bw-paper"><ol>' + rank.map(function (id, i) {
      var p = P.players[id], c = {}, rvn = 0, no = rank.filter(function (x) { return P.players[x].pts > p.pts || (P.players[x].pts === p.pts && left(x) > left(id)); }).length + 1; p.cards.forEach(function (x) { c[x.t] = c[x.t] || [0, 0]; c[x.t][0]++; c[x.t][1] += x.pts; if (x.raven) rvn++; });
      return "<li" + (win.indexOf(id) >= 0 ? ' class="win"' : "") + '><i class="no">' + no + "</i>" + face(id, 40) + '<span class="nm">' + N(id) + (id === s.me ? "<small>你</small>" : "") + (rvn ? '<small class="r" aria-label="烏鴉 ' + rvn + ' 隻"><i class="rv"></i>×' + rvn + "</small>" : "") + '</span><b class="pt">' + p.pts + ' 分</b><span class="src">' + ["copper", "iron", "silver", "gold", "ing"].filter(function (x) { return c[x]; }).map(function (x) { return '<span><img src="' + A.url(PIC[x]) + '" alt="' + P.stackNames[x] + c[x][0] + ' 張">' + c[x][1] + "</span>"; }).join("") + (p.res.vial ? '<span><img src="' + A.url("res-vial") + '" alt="試管">' + p.res.vial + "</span>" : "") + (p.pts ? "" : "<span>沒有得分</span>") + "</span></li>";
    }).join("") + "</ol>" + (broke ? "<p>同分的人，比剩下的材料和金塊總數</p>" : "") + '<p class="src">小圖是得分來源：三種鍋子、金櫃、藥櫃、試管</p></div>';
    h += '<div class="bw-acts side bw-again">' + (host ? B.btn("slim", "再玩一次", "", 'data-a="again"') + B.btn("slim teal", "回房間", "", 'data-a="restart"') : "<p>等房主決定：再玩一次，或回房間換遊戲</p>") + "</div>";
    return shell(P, "榮譽榜", h, { cls: "en" });
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ready = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).brew || {};
    return '<div class="bwx bw-screen bw-intro' + (innerHeight < COMPACT ? " tight" : "") + (innerHeight < 610 ? " tiny" : "") + '"><h1>魔女的佳釀</h1>' + B.rule() + '<div class="bw-grab" style="--n:2"><div class="bw-stage">' + deco() + '<div class="bw-heroin">' + B.card("witch", { mode: "hero", state: "hot" }) + '</div></div></div><p class="q">' + U.esc(R.intro || "") + '</p><p class="w">' + U.esc((R.win || [""])[0]) + '</p><div class="bw-done">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<div class="' + (ok ? "ok" : "") + '">' + face(p.id, 46) + "<b>" + U.esc(p.name) + "</b><small>" + (p.connected ? ok ? "準備好了" : "還在看" : "離線") + "</small></div>"; }).join("") + '</div><div class="bw-go">' + B.btn(ready ? "wait" : "", ready ? "等大家準備好" : "準備好了", "", 'data-a="introReady"' + (ready ? " disabled" : "")) + '</div><p class="t"><b data-left="' + s.timerEndsAt + '"></b> 秒後自動開始</p><div class="f">' + (host ? '<button class="bw-link" data-a="introGo">直接開始</button><button class="bw-link" data-a="abortYes">先不玩，回房間</button>' : '<button class="bw-link" data-a="leave">離開房間</button>') + "</div></div>";
  }

  // ── 抽屜：桌面、玩家、角色能力、選單、規則、紀錄 ──
  function cost(T, R) { // 需要的材料，以及還缺什麼
    var lack = []; ["r", "w", "g"].forEach(function (c) { if (R && T[c] > R[c]) lack.push(A.res[c][1] + " " + (T[c] - R[c])); });
    return '<span class="cost">' + ["r", "w", "g"].map(function (c) { return T[c] ? B.res(c, T[c]) : ""; }).join("") + "</span>" + (R ? '<small class="' + (lack.length ? "no" : "ok") + '">' + (lack.length ? "缺 " + lack.join("、") : "材料足夠") + "</small>" : "");
  }
  function rv(T) { return T.raven ? '<img class="rv" src="' + A.url("raven-sit") + '" alt="有烏鴉，買走後烏鴉加 1">' : ""; }
  function tableSheet(P) {
    var R = (P.players[S().me] || {}).res, h = '<div class="bw-pots">';
    [["copper", "pot-copper"], ["iron", "pot-iron"], ["silver", "pot-silver"]].forEach(function (q) {
      var t = P.tops[q[0]], T = t.top;
      h += '<div class="bw-prop' + (T ? "" : " out") + '"><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T ? rv(T) : '<i class="stamp">賣完了</i>') + "</span><b>" + P.stackNames[q[0]] + "</b>" + (T ? '<span class="pt">' + T.pts + " 分<small>剩 " + t.left + "</small></span>" + cost(T, R) : "") + "</div>";
    });
    h += "</div>" + B.rule() + '<div class="bw-vaults">';
    [["gold", "chest"], ["ing", "cabinet"]].forEach(function (q) {
      var t = P.tops[q[0]], T = t.top, I = P.pool.ing, have = q[0] === "gold" ? P.pool.gold : I.r + I.w + I.g;
      h += '<div class="bw-prop v' + (T ? "" : " out") + '"><span class="pic"><img src="' + A.url(q[1]) + '" alt="">' + (T ? rv(T) : '<i class="stamp">拿光了</i>') + "</span><span><b>" + P.stackNames[q[0]] + "</b>" + (T ? '<span class="pt">' + T.pts + ' 分</span><span class="have">' + have + " / " + T.need + (q[0] === "gold" ? " 金塊" : " 份") + "</span><small>還差 " + (T.need - have) + "</small>" : "") + "</span></div>";
    });
    return h + "</div>" + B.rule() + '<div class="bw-prop v book"><span class="pic"><img src="' + A.url("spellbook") + '" alt=""></span><span><b>' + U.esc(P.spell.n) + "</b><p>" + U.esc(P.spell.d) + "</p></span></div>";
  }
  function playersSheet(P) {
    return P.order.map(function (id) {
      var p = P.players[id], q = ply(id), n = {}, rvn = 0; p.cards.forEach(function (c) { n[c.t] = (n[c.t] || 0) + 1; if (c.raven) rvn++; });
      return '<div class="bw-who">' + face(id, 46) + '<div class="id"><b>' + N(id) + "</b>" + (id === S().me ? "<small>你</small>" : q.connected === false || q.left ? "<small>離線</small>" : "") + '<span class="pt">' + p.pts + " 分</span></div><div class=\"rs\">" + ["r", "w", "g", "gold", "vial"].map(function (k) { return B.res(k, p.res[k]); }).join("") + '</div><div class="ex">手牌 ' + p.hand + " 張・收集到 " + p.cards.length + " 張藥水" + (rvn ? "・烏鴉 " + rvn : "") + "</div></div>";
    }).join(B.rule());
  }
  function rolesSheet(P) {
    return P.keys.map(function (k) { return B.full(k, [P.roles[k].full, P.roles[k].fav], { state: P.blocked.indexOf(k) >= 0 ? "off" : (P.five || []).indexOf(k) >= 0 && P.hand.indexOf(k) < 0 ? "used" : "", note: P.step !== "pick" && P.hand.indexOf(k) >= 0 ? "在你手上" : "" }); }).join(B.rule());
  }
  function menuSheet() {
    var s = S(), host = s.hostId === s.me && s.status === "playing";
    return '<div class="bw-room">房號<b>' + U.esc(s.code) + '</b></div><div class="bw-list"><button data-a="x.sheet" data-v="rules">遊戲規則</button><button data-a="x.sheet" data-v="log">對局紀錄</button><button data-a="x.cols">挑角色的牌<small>' + (cols === 4 ? "小張，一頁看完" : "大張，往下捲") + "</small></button>" + (host ? '<button data-a="x.sheet" data-v="abort">結束這一局</button>' : "") + '<button data-a="x.sheet" data-v="leave">離開房間</button></div><div class="bw-vol">' + U.vol() + "</div>";
  }
  function rulesSheet() {
    var R = (window.MK_RULES || {}).brew || {}, li = function (x) { return "<li>" + U.esc(x) + "</li>"; };
    return '<p class="lead">' + U.esc(R.intro || "") + "</p><ol>" + (R.how || []).map(li).join("") + "</ol><h4>怎麼贏</h4><ul>" + (R.win || []).map(li).join("") + "</ul>";
  }
  function ask(t, d, a, yes) { return '<p class="lead">' + d + '</p><div class="bw-acts side">' + B.btn("slim", "繼續玩", "", 'data-a="x.sheet" data-v=""') + B.btn("slim teal", yes, "", 'data-a="' + a + '"') + "</div>"; }
  var peek = "";
  function sheetHtml(P) {
    if (!sheet) return "";
    var k = P.round && P.round.role, T = { table: "桌面", players: "所有玩家", menu: "選單", rules: "遊戲規則", log: "對局紀錄", abort: "要結束這一局嗎？", leave: "要離開房間嗎？", role: k ? P.roles[k].n : "", roles: "角色能力", peek: peek ? P.roles[peek].n : "" }[sheet], b = "", TB = [["table", "桌面"], ["players", "玩家"], ["roles", "能力"]], tab = TB.some(function (q) { return q[0] === sheet; });
    if (sheet === "table") b = tableSheet(P); else if (sheet === "players") b = playersSheet(P); else if (sheet === "roles") b = rolesSheet(P); else if (sheet === "menu") b = menuSheet(); else if (sheet === "rules") b = rulesSheet();
    else if (sheet === "log") b = '<div class="bw-log">' + S().log.slice().reverse().map(function (l) { return "<div>" + U.esc(l.text) + "</div>"; }).join("") + "</div>";
    else if (sheet === "abort") b = ask("", "大家會一起回到等待室，這一局不算結果。", "abortYes", "結束"); else if (sheet === "leave") b = ask("", "之後用這台裝置輸入房號 " + U.esc(S().code) + "，可以回到這一局。", "leaveYes", "離開");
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
    view: function (P) {
      U = window.MK_UI; load();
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
        if (P.blocked.indexOf(v) < 0) { i = sel.indexOf(v); if (i >= 0) sel.splice(i, 1); else if (sel.length < 5) sel.push(v); else U.toast("已經選滿 5 張，先取消一張再換"); }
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
  function load() {
    if (loaded) return; loaded = true;
    A.preload(["crown", "raven-full", "raven-line", "raven-sit", "frame-card", "btn-gold", "btn-teal", "pot-copper", "pot-iron", "pot-silver", "chest", "cabinet", "spellbook"].concat(Object.keys(A.res).map(function (k) { return A.res[k][0]; })));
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
