// 娛樂聚寶盆：我是大老闆的遊戲畫面（主程式 app.js 透過 MK_VIEWS 呼叫）。現代藝術有自己的整頁畫面，在 src/modernart/view.js
(function () {
  var U = window.MK_UI, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var esc = U.esc, GI = U.GI;
  function S() { return U.S(); }
  function me() { return S().me; }
  function send(a, d) { U.send(a, d); }
  function rr() { U.render(); }
  function btn(a, label, v, cls, dis) { return '<button class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }
  function nm(P, p) { return esc((P.names && P.names[p]) || "?"); }
  // 開局說明卡：每一局第一次進來時跳出來；按「重看開局說明」可以再打開
  var intro = { seen: {}, open: false };
  function introCard(P, title, goal, steps, more) {
    var k = (S().gid || "") + "|" + P.kind;
    if (P.step === "over" || (intro.seen[k] && !intro.open)) return "";
    return '<div class="bx-intro"><div class="bx-ic"><div class="bx-it"><span class="gicon">' + GI(P.kind) + "</span><b>" + esc(title) + '</b></div><p class="bx-goal">' + esc(goal) + "</p><ol>" +
      steps.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" + (more || "") + '<div class="row">' + btn("introOk", "開始遊戲", null, "primary") + '</div><small class="muted">完整規則請查看左上角遊戲名稱旁的「規則」。</small></div></div>';
  }
  function introClick(a) {
    var P = S().party;
    if (a === "introOk") { intro.seen[(S().gid || "") + "|" + (P && P.kind)] = 1; intro.open = false; rr(); return true; }
    if (a === "introOpen") { intro.open = true; rr(); return true; }
    return false;
  }
  // ═════════ 我是大老闆 ═════════
  var BS_COL = ["#ff4e4e", "#3d8bff", "#2fd47a", "#ffc93c", "#b06bff", "#ff8a2a"];
  var BS_KIC = { travel: "e-plane", clan: "e-shield", recruit: "e-handshake", boss: "e-crown", stop: "e-stopsign" };
  function fam(P, f, cls) { return f < 0 ? '<span class="bs-f any ' + (cls || "") + '">全</span>' : '<span class="bs-f ' + (cls || "") + '" style="--fc:' + BS_COL[f] + '">' + esc(P.fam[f].s) + "</span>"; }
  function famN(P, f) { return f < 0 ? "任何家族" : esc(P.fam[f].n); }
  var bs = { key: null, use: null, sh: null, ask: null, disc: [], rec: false, more: false };
  function bsDefault(P) {
    var ng = P.ng, M = me(), sp = P.spaces[ng.sp], use = {}, sh = {};
    var pick = function (f) { var L = (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list; var mine = L.find(function (x) { return x.p === M; }); return mine ? M : L[0] ? L[0].p : null; };
    sp.must.forEach(function (f) { var p = pick(f); if (p) use[f] = p; });
    var opts = sp.opt.map(function (f) { return { f: f, p: pick(f) }; }).filter(function (x) { return x.p; }).sort(function (x, y) { return (x.p === M ? -1 : 0) - (y.p === M ? -1 : 0); });
    opts.slice(0, sp.need).forEach(function (x) { use[x.f] = x.p; });
    var who = []; Object.keys(use).forEach(function (f) { if (use[f] !== M && who.indexOf(use[f]) < 0) who.push(use[f]); });
    var fair = Math.max(1, Math.floor(ng.S / (who.length + 1)));
    who.forEach(function (p) { sh[p] = ng.ask[p] != null ? ng.ask[p] : fair; });
    return { use: use, sh: sh };
  }
  V.boss = {
    reset: function () { bs = { key: null, use: null, sh: null, ask: null, disc: [], rec: false, more: false }; },
    view: function (P) {
      var h = "", M = me(), ng = P.ng, mine = P.turn === M;
      var key = P.step + "|" + P.turn + "|" + P.done + "|" + (ng ? ng.sp + ":" + ng.boss : "");
      if (key !== bs.key) { bs.key = key; bs.use = null; bs.sh = null; bs.ask = null; bs.disc = []; bs.rec = false; }
      var head = P.step === "over" ? "遊戲結束" : P.step === "nego" ? (ng.boss === M ? "你是老闆：湊齊家族並談妥分配" : nm(P, ng.boss) + " 是老闆，正在談" + esc(P.spaces[ng.sp].city) + "的生意") :
        P.step === "discard" ? (mine ? "手牌超過 " + P.hl + " 張：請選擇要棄置的牌" : "等待 " + nm(P, P.turn) + " 棄牌") :
        mine ? (P.t.rolled ? "請選擇談這筆生意或抽取 3 張牌" : "輪到你：談這筆生意，或擲骰子移動錢幣") : "輪到 " + nm(P, P.turn);
      h += '<div class="head">' + head + "</div>";
      if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
      h += U.timerBar();
      h += '<div class="bs-info"><span>' + GI("e-coin", "e") + "下一筆每股 <b>" + P.nextV + "</b> 萬</span><span>已談成 <b>" + P.done + "</b>／15 筆</span>" + (P.die ? '<span class="bs-die" data-seq="' + P.die.seq + '">' + GI("e-dice", "e") + "擲出 <b>" + P.die.v + "</b></span>" : "") + "</div>";
      // 版圖：16 筆生意
      h += '<div class="bs-board">' + P.spaces.map(function (sp, i) {
        var on = P.pos === i, done = P.covered[i];
        return '<div class="bs-sp' + (on ? " on" : "") + (done ? " done" : "") + (ng && ng.sp === i ? " nego" : "") + '"><b>' + esc(sp.city) + "</b><small>" + sp.sh + " 股</small>" +
          (done ? '<span class="bs-ok">已成交</span>' : '<span class="bs-req">' + sp.must.map(function (f) { return fam(P, f); }).join("") + (sp.need ? '<span class="bs-opt">' + sp.opt.map(function (f) { return fam(P, f, "o"); }).join("") + "<i>選" + sp.need + "</i></span>" : "") + "</span>") +
          (on ? '<span class="bs-pin">' + GI("e-coin", "e") + "</span>" : "") + "</div>";
      }).join("") + "</div>";
      h += '<p class="ma-note">實心圓是必須有的家族，空心圓中須再選擇幾個（見「選幾」）。錢幣停在哪一筆，輪到的玩家就能談那一筆生意。</p>';
      // 六大家族的投資人在誰手上
      h += '<div class="bs-fams">' + P.fam.map(function (F, f) {
        var o = P.inv[f], tr = ng && ng.trav[f];
        return '<span class="' + (tr ? "trav" : "") + '">' + fam(P, f) + "<b>" + esc(F.n) + "</b><small>" + (o ? nm(P, o) : "版圖旁") + (tr ? " · 旅行中" : "") + "</small></span>";
      }).join("") + "</div>";
      if (P.step === "turn" && mine) {
        var sp0 = P.spaces[P.pos];
        var canMe = sp0.must.concat(sp0.opt).filter(function (f) { return P.inv[f] === M || P.hand.some(function (c) { return c.k === "clan" && c.f === f; }); });
        h += '<div class="bs-acts"><p class="bs-need"><b>' + esc(sp0.city) + "</b>（" + sp0.sh + " 股 × 每股 " + P.nextV + " 萬）需要：" + (sp0.must.length ? "必須有" + sp0.must.map(function (f) { return famN(P, f); }).join("、") : "") +
          (sp0.need ? (sp0.must.length ? "，再" : "") + "從" + sp0.opt.map(function (f) { return famN(P, f); }).join("、") + "選 " + sp0.need + " 個" : "") + "。</p>" +
          (function () { var nobody = sp0.must.concat(sp0.opt).filter(function (f) { return P.inv[f] == null; }); return nobody.length ? '<p class="bs-need">' + nobody.map(function (f) { return famN(P, f); }).join("、") + "的投資人在版圖旁、無人擁有：只能以家族卡加入，或先使用 3 張招募卡招募他。</p>" : ""; })() +
          '<p class="bs-need">' + (canMe.length ? "你自己能提供：" + canMe.map(function (f) { return famN(P, f) + (P.inv[f] === M ? "（你的投資人）" : "（家族卡）"); }).join("、") + "。其他家族須與其他玩家合作。" : "你沒有這筆生意需要的家族，須與其他玩家合作，或擲骰子換一筆。") + "</p>" +
          '<div class="row">' + btn("deal", "談這筆：" + esc(sp0.city), null, "primary") + (P.t.rolled ? "" : btn("roll", GI("e-dice", "e") + "擲骰子", null, "")) + (P.t.rolled ? btn("draw", "不談，抽取 3 張", null, "", P.mustDeal) : "") + "</div>" +
          (P.mustDeal ? '<p class="warn">回合開始時你有 ' + P.mustN + " 張以上的牌，本回合必須談生意。</p>" : "") + "</div>";
      }
      if (P.step === "discard" && mine) {
        var over = P.hand.length - P.hl;
        h += '<div class="bs-acts"><p class="hint">點選 ' + over + " 張要棄置的牌（已選 " + bs.disc.length + " 張）。</p><div class=\"row\">" + btn("discGo", "確認棄置", null, "primary", bs.disc.length !== over) + "</div></div>";
      }
      if (ng) h += this.nego(P);
      // 阻止卡：上一張旅行、我是大老闆、招募在幾秒內可以取消
      if (P.lp && P.lp.by !== M && S().now < P.lp.until) {
        var st = P.hand.find(function (c) { return c.k === "stop"; });
        h += '<div class="bs-stop"><b>' + GI("e-stopsign", "e") + "可以阻止</b><p>" + esc(P.lp.text) + "</p>" + (st ? btn("stop", "打出阻止卡", st.id, "danger") : '<small class="muted">你沒有阻止卡</small>') + "</div>";
      }
      // 招募
      var rec = P.hand.filter(function (c) { return c.k === "recruit"; });
      var recOk = rec.length >= 3 && ((P.step === "turn" && mine) || P.step === "nego" || (P.step === "discard" && mine));
      if (recOk) {
        var free = [0, 1, 2, 3, 4, 5].filter(function (f) { return P.inv[f] == null; }), tg = free.length ? free : [0, 1, 2, 3, 4, 5].filter(function (f) { return P.inv[f] && P.inv[f] !== M; });
        h += '<div class="bs-rec">' + (bs.rec ? '<b>' + GI("e-handshake", "e") + "使用 3 張招募卡搶奪一位投資人</b>" + (free.length ? "<p>版圖旁還有無人擁有的投資人，須先招募他們。</p>" : "") + '<div class="row">' + tg.map(function (f) { return btn("recGo", fam(P, f) + famN(P, f) + (P.inv[f] ? "（" + nm(P, P.inv[f]) + "）" : ""), f, "small"); }).join("") + btn("recOff", "取消", null, "ghost small") + "</div>" :
          btn("recOn", GI("e-handshake", "e") + "招募投資人（3 張招募卡）", null, "ghost small")) + "</div>";
      }
      // 我的手牌
      h += this.hand(P);
      // 每個人
      h += '<div class="bs-pls">' + P.order.map(function (p) {
        var X = P.players[p];
        return '<div class="bs-pl' + (P.turn === p ? " turn" : "") + (ng && ng.boss === p ? " boss" : "") + '"><b>' + (ng && ng.boss === p ? GI("e-crown", "e") : "") + MK_AV.img(p, "in") + nm(P, p) + (p === M ? "（我）" : "") + '</b><span class="bs-money">' + X.money + "<small> 萬</small></span><small>手牌 " + X.n + " 張</small><span>" + X.inv.map(function (f) { return fam(P, f); }).join("") + "</span></div>";
      }).join("") + "</div>";
      if (P.feed && P.feed.length) h += '<div class="bs-feed"><b>最近發生的事</b>' + P.feed.slice().reverse().map(function (x) { return '<p class="k-' + esc(x.kind || "") + '">' + esc(x.text) + "</p>"; }).join("") + "</div>";
      var myInv = [0, 1, 2, 3, 4, 5].filter(function (f) { return P.inv[f] === M; });
      h += '<div class="row bx-again">' + btn("introOpen", "重新查看開局說明", null, "ghost small") + "</div>";
      h += introCard(P, "我是大老闆：本局目標", "談成越多生意、分到越多股份，遊戲結束時金錢最多的玩家獲勝。", [
        "輪到你時：直接「談這筆」（金色錢幣停留的那一筆），或「擲骰子」換一筆，再決定要談生意或抽取 3 張牌。",
        "談生意時你是老闆：每筆生意需要數個家族。你自己的投資人會自動計入，缺少的家族須由擁有該投資人或打出家族卡的玩家提供。",
        "老闆決定每位提供家族的玩家分得幾股，按「提出分配」；他們都同意即可成交，每人取得「股數 × 每股金額」。",
        "其他玩家擔任老闆時，收到提案後按同意或不同意，也可以向老闆開價要求股數。",
        "談生意期間任何玩家都能打出影響卡攪局：旅行（派家族去旅行）、家族卡（代替家族加入）、三張招募（搶奪投資人）、我是大老闆（搶奪老闆位子）、阻止（7 秒內取消上一張）。",
      ], '<p class="bx-note">' + (myInv.length ? "你擁有的投資人：" + myInv.map(function (f) { return fam(P, f) + famN(P, f); }).join("、") : "你目前沒有投資人，可以使用 3 張招募卡搶奪一位。") + "</p>");
      h += '<details class="ev-help"><summary>影響卡怎麼用</summary><p>' + GI("e-plane", "e") + "<b>旅行</b>：派某個家族去旅行，該家族無法參加這筆生意（被派走的家族卡直接棄置）。灰色的旅行卡可以派任何家族。</p><p>" + GI("e-shield", "e") +
        "<b>家族卡</b>：放到桌面上，代替該家族加入，你就能與老闆談股份。未使用時會收回手上。</p><p>" + GI("e-handshake", "e") + "<b>招募</b>：3 張一起打出，搶奪一位投資人（版圖旁有無人擁有的投資人時，須先招募他們）。</p><p>" + GI("e-crown", "e") +
        "<b>我是大老闆</b>：搶走這筆生意的老闆位子，原本的提案作廢。</p><p>" + GI("e-stopsign", "e") + "<b>阻止</b>：在 7 秒內取消上一張旅行、我是大老闆或招募；阻止卡不能再被阻止。</p><p>回合開始時手上有 10 張以上，必須談生意；手牌最多 12 張。完成第 10 筆生意起，每筆談成後擲骰子，遊戲可能隨即結束；第 15 筆後必定結束。</p></details>";
      return '<div class="xg xg-bs">' + h + "</div>";
    },
    nego: function (P) {
      var ng = P.ng, M = me(), sp = P.spaces[ng.sp], h = "", isBoss = ng.boss === M;
      h += '<div class="bs-deal"><div class="bs-dh"><b>' + esc(sp.city) + "</b><span>" + ng.S + " 股 × " + ng.V + " 萬 ＝ <b>" + ng.S * ng.V + "</b> 萬</span></div><small>老闆：" + GI("e-crown", "e") + nm(P, ng.boss) + "</small>";
      if (isBoss && !bs.use) { var d = bsDefault(P); bs.use = d.use; bs.sh = d.sh; }
      if (isBoss) {
        var full = sp.must.every(function (f) { return bs.use[f] != null; }) && sp.opt.filter(function (f) { return bs.use[f] != null; }).length === sp.need;
        var cur = !full ? 0 : !ng.offer ? 1 : !ng.ready ? 2 : 3;
        h += '<div class="bs-steps">' + ["每個家族點選一位提供者", "用＋－分配股份，按「提出分配」", "等待分到股份的玩家同意", "按「成交」"].map(function (t, i) { return '<span class="' + (i < cur ? "done" : i === cur ? "now" : "") + '">' + t + "</span>"; }).join("<i>→</i>") + "</div>";
      }
      // 每個家族：誰能提供
      var use = isBoss ? bs.use : (ng.offer && ng.offer.use) || {};
      var row = function (f, must) {
        var L = (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list, chosen = use[f];
        var chips = L.length ? L.map(function (x) {
          var on = chosen === x.p, lab = nm(P, x.p) + (x.via === "clan" ? "（家族卡）" : "");
          return isBoss ? '<button class="bs-pv' + (on ? " on" : "") + '" data-a="x.use" data-v="' + f + ":" + esc(x.p) + '">' + lab + "</button>" : '<span class="bs-pv' + (on ? " on" : "") + '">' + lab + "</span>";
        }).join("") : '<small class="muted">' + (ng.trav[f] ? "已去旅行" : "無人能提供") + "</small>";
        return '<div class="bs-slot' + (chosen ? " got" : "") + (!must && !chosen ? " skip" : "") + '">' + fam(P, f, must ? "" : "o") + "<b>" + famN(P, f) + (must ? "" : "<small>選填</small>") + '</b><span class="bs-pvs">' + chips + "</span></div>";
      };
      h += '<div class="bs-slots">' + sp.must.map(function (f) { return row(f, true); }).join("") + sp.opt.map(function (f) { return row(f, false); }).join("") + "</div>";
      var lack = sp.must.filter(function (f) { return !(ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list.length; });
      var optOk = sp.opt.filter(function (f) { return (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list.length; }).length;
      if (lack.length || optOk < sp.need) h += '<p class="warn">' + (lack.length ? lack.map(function (f) { return famN(P, f); }).join("、") + "目前無人能提供" : "選填的家族可提供數量不足 " + sp.need + " 個") +
        "：須等待有玩家打出" + (lack.length ? "這個家族的" : "") + "家族卡，或使用 3 張招募卡招募投資人" + (isBoss ? "；否則只能按「放棄這筆」。" : "。") + "</p>";
      if (sp.need) h += '<small class="muted">選填的家族須剛好選擇 ' + sp.need + " 個" + (isBoss ? "（點選名字選擇玩家，再點選一次取消）" : "") + "。</small>";
      // 分股份
      if (isBoss) {
        var who = []; Object.keys(bs.use).forEach(function (f) { if (bs.use[f] !== M && who.indexOf(bs.use[f]) < 0) who.push(bs.use[f]); });
        var tot = 0; who.forEach(function (p) { tot += bs.sh[p] || 0; });
        h += '<div class="bs-split"><b>分配 ' + ng.S + " 股</b>" + who.map(function (p) {
          var n = bs.sh[p] || 0;
          return '<div class="bs-sr"><span>' + nm(P, p) + (ng.ask[p] != null ? '<small>想要 ' + ng.ask[p] + " 股</small>" : "") + "</span>" + btn("sh", "−", p + ":-1", "ghost small", n <= 0) + "<b>" + n + "</b>" + btn("sh", "+", p + ":1", "ghost small", tot >= ng.S) +
            (ng.offer && ng.needYes.indexOf(p) >= 0 ? '<em class="' + (ng.yes[p] === true ? "y" : ng.yes[p] === false ? "n" : "") + '">' + (ng.yes[p] === true ? "同意" : ng.yes[p] === false ? "不同意" : "考慮中") + "</em>" : "") + "</div>";
        }).join("") + '<div class="bs-sr me"><span>我（老闆）</span><b>' + (ng.S - tot) + "</b><small>＝ " + (ng.S - tot) * ng.V + " 萬</small></div></div>";
        h += '<div class="row">' + btn("offer", ng.offer ? "改提案" : "提出分配", null, ng.offer ? "" : "primary") + (ng.ready ? btn("close", "成交", null, "primary") : "") + btn("giveup", "放棄這筆", null, "ghost") + "</div>";
        if (ng.why && ng.offer) h += '<p class="warn">' + esc(ng.why) + "</p>";
      } else if (ng.offer) {
        var my = ng.offer.sh[M] || 0, needMe = ng.needYes.indexOf(M) >= 0;
        h += '<div class="bs-split"><b>老闆的提案</b>' + ng.needYes.map(function (p) { return '<div class="bs-sr"><span>' + nm(P, p) + "</span><b>" + (ng.offer.sh[p] || 0) + ' 股</b><em class="' + (ng.yes[p] === true ? "y" : ng.yes[p] === false ? "n" : "") + '">' + (ng.yes[p] === true ? "同意" : ng.yes[p] === false ? "不同意" : "考慮中") + "</em></div>"; }).join("") +
          '<div class="bs-sr me"><span>' + nm(P, ng.boss) + "（老闆）</span><b>" + ng.bossShare + " 股</b></div></div>";
        if (needMe) {
          h += '<p class="hint">分給你 ' + my + " 股（＝ " + my * ng.V + " 萬）。</p>" + (ng.yes[M] == null ? '<div class="row">' + btn("yes", "同意", ng.oseq, "primary") + btn("no", "不同意", ng.oseq, "ghost") + "</div>" : '<p class="muted">你' + (ng.yes[M] ? "已同意" : "不同意") + "。</p>");
        } else if (my) h += '<p class="hint">老闆也分給你 ' + my + " 股。</p>";
      } else h += '<p class="muted">等待老闆提出分配…</p>';
      if (ng.closeAt) h += '<p class="hint">所有玩家都已同意，數秒後自動成交（仍可打出卡牌攪局）</p>';
      // 開價：我能提供某個家族就可以喊要幾股
      var iCan = ng.prov.some(function (x) { return x.list.some(function (y) { return y.p === M; }); });
      if (!isBoss && iCan) {
        if (bs.ask == null) bs.ask = ng.ask[M] != null ? ng.ask[M] : Math.max(1, Math.floor(ng.S / 3));
        h += '<div class="bs-ask"><span>向老闆開價：我要</span>' + btn("askN", "−", "-1", "ghost small", bs.ask <= 0) + "<b>" + bs.ask + "</b>" + btn("askN", "+", "1", "ghost small", bs.ask >= ng.S) + "<span>股</span>" + btn("ask", "確認", null, "small") + "</div>";
      }
      // 出影響卡
      var acts = [], hand = P.hand;
      if (!isBoss) { var bc = hand.find(function (c) { return c.k === "boss"; }); if (bc) acts.push(btn("bossCard", GI("e-crown", "e") + "我是大老闆！", bc.id, "danger small")); }
      var need = sp.must.concat(sp.opt), seenClan = {};
      // 家族卡：這筆用得到、而且我還不能提供這個家族時才列出來
      var iGive = function (f) { var L = (ng.prov.find(function (x) { return x.f === f; }) || { list: [] }).list; return L.some(function (x) { return x.p === M; }); };
      hand.forEach(function (c) { if (c.k === "clan" && need.indexOf(c.f) >= 0 && !iGive(c.f) && !seenClan[c.f]) { seenClan[c.f] = 1; acts.push(btn("clan", GI("e-shield", "e") + "打出" + famN(P, c.f) + "家族卡", c.id, "small")); } });
      if (bs.more || acts.length < 3) {
        var seenT = {};
        hand.forEach(function (c) {
          if (c.k !== "travel") return;
          need.forEach(function (f) {
            if ((c.f === f || c.f < 0) && P.inv[f] && P.inv[f] !== M && !ng.trav[f] && !seenT["i" + f + (c.f < 0)]) { seenT["i" + f + (c.f < 0)] = 1; acts.push(btn("trav", GI("e-plane", "e") + "派" + famN(P, f) + "（" + nm(P, P.inv[f]) + "）去旅行" + (c.f < 0 ? "（萬用）" : ""), c.id + ":f:" + f, "small")); }
          });
          ng.clans.forEach(function (cl) { if ((c.f === cl.f || c.f < 0) && cl.by !== M && !seenT["c" + cl.id]) { seenT["c" + cl.id] = 1; acts.push(btn("trav", GI("e-plane", "e") + "派" + nm(P, cl.by) + "的" + famN(P, cl.f) + "家族卡去旅行", c.id + ":c:" + cl.id, "small")); } });
        });
      }
      if (acts.length) h += '<div class="bs-cards"><b>打出影響卡</b><div class="row">' + acts.join("") + "</div>" + (!bs.more && hand.some(function (c) { return c.k === "travel"; }) && acts.length >= 3 ? btn("more", "更多旅行卡…", null, "ghost small") : "") + "</div>";
      return h + "</div>";
    },
    hand: function (P) {
      var M = me(), groups = {}, disc = P.step === "discard" && P.turn === M;
      P.hand.forEach(function (c) { var k = c.k + (c.f != null ? ":" + c.f : ""); (groups[k] = groups[k] || []).push(c); });
      var order = ["boss", "stop", "travel", "clan", "recruit"];
      var keys = Object.keys(groups).sort(function (a, b) { return order.indexOf(a.split(":")[0]) - order.indexOf(b.split(":")[0]) || a.localeCompare(b); });
      var h = '<div class="bs-hand"><div class="ma-mh"><b>我的影響卡</b><small class="muted">' + P.hand.length + "／" + P.hl + " 張</small></div><div class=\"bs-hc\">";
      h += keys.length ? keys.map(function (k) {
        var L = groups[k], c = L[0], f = c.f != null ? c.f : null;
        if (disc) return L.map(function (x) { var on = bs.disc.indexOf(x.id) >= 0; return '<span class="bs-card' + (on ? " sel" : "") + '" data-a="x.disc" data-v="' + x.id + '">' + GI(BS_KIC[x.k], "e") + "<b>" + esc(P.kinds[x.k]) + "</b>" + (f != null ? fam(P, f) : "") + "</span>"; }).join("");
        return '<span class="bs-card k-' + c.k + '">' + GI(BS_KIC[c.k], "e") + "<b>" + esc(P.kinds[c.k]) + "</b>" + (f != null ? fam(P, f) : "") + (L.length > 1 ? "<em>×" + L.length + "</em>" : "") + "</span>";
      }).join("") : '<small class="muted">沒有影響卡</small>';
      return h + "</div></div>";
    },
    click: function (a, v) {
      var P = S().party, ng = P && P.ng, M = me();
      if (introClick(a)) return;
      if (a === "deal") return send("deal", {});
      if (a === "roll") return send("roll", {});
      if (a === "draw") return send("draw", {});
      if (a === "disc") { var i = bs.disc.indexOf(v); if (i >= 0) bs.disc.splice(i, 1); else bs.disc.push(v); return rr(); }
      if (a === "discGo") { send("discard", { ids: bs.disc }); bs.disc = []; return; }
      if (a === "stop") return send("stop", { id: v });
      if (a === "recOn") { bs.rec = true; return rr(); }
      if (a === "recOff") { bs.rec = false; return rr(); }
      if (a === "recGo") { var ids = P.hand.filter(function (c) { return c.k === "recruit"; }).slice(0, 3).map(function (c) { return c.id; }); bs.rec = false; return send("recruit", { ids: ids, f: Number(v) }); }
      if (a === "more") { bs.more = true; return rr(); }
      if (!ng) return;
      if (a === "use") {
        var q = v.split(":"), f = Number(q[0]), p = q.slice(1).join(":"), sp = P.spaces[ng.sp];
        if (bs.use[f] === p && sp.must.indexOf(f) < 0) delete bs.use[f];
        else {
          bs.use[f] = p;
          // 選填的家族超過要的數量：拿掉最早選的另一個
          var opt = sp.opt.filter(function (x) { return bs.use[x] != null; });
          if (opt.length > sp.need) { var drop = opt.find(function (x) { return x !== f; }); if (drop != null) delete bs.use[drop]; }
        }
        if (p !== M && bs.sh[p] == null) bs.sh[p] = ng.ask[p] != null ? ng.ask[p] : 1;
        return rr();
      }
      if (a === "sh") { var r = v.split(":"), d = Number(r.pop()), pp = r.join(":"); bs.sh[pp] = Math.max(0, (bs.sh[pp] || 0) + d); return rr(); }
      if (a === "offer") {
        var who = []; Object.keys(bs.use).forEach(function (f2) { if (bs.use[f2] !== M && who.indexOf(bs.use[f2]) < 0) who.push(bs.use[f2]); });
        var sh = {}; who.forEach(function (p2) { sh[p2] = bs.sh[p2] || 0; });
        return send("offer", { use: bs.use, sh: sh });
      }
      if (a === "close") return send("close", {});
      if (a === "giveup") return send("giveup", {});
      if (a === "yes") return send("yes", { oseq: Number(v) });
      if (a === "no") return send("no", { oseq: Number(v) });
      if (a === "askN") { bs.ask = Math.max(0, Math.min(ng.S, (bs.ask || 0) + Number(v))); return rr(); }
      if (a === "ask") return send("ask", { n: bs.ask });
      if (a === "bossCard") return send("boss", { id: v });
      if (a === "clan") return send("clan", { id: v });
      if (a === "trav") { var t = v.split(":"); return t[1] === "f" ? send("travel", { id: t[0], f: Number(t[2]) }) : send("travel", { id: t[0], cid: t.slice(2).join(":") }); }
    },
  };
})();
