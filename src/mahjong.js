// 娛樂聚寶盆：麻將（台灣十六張、日本立直麻將＋三麻）
// 牌的寫法："1m"～"9m" 萬、"1p"～"9p" 筒、"1s"～"9s" 條、"1z"～"7z" 東南西北白發中、"1f"～"8f" 春夏秋冬梅蘭竹菊。
// 日麻的赤牌（紅色的五）寫成 "0m"／"0p"／"0s"：算牌型時當成五，另外多算一張寶牌。
// 內部用 0～33 的索引：萬 0-8、筒 9-17、條 18-26、字 27-33。
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, pick = E.pick, fail = E.fail;

  // ═════════ 牌 ═════════
  var SUITS = ["m", "p", "s"];
  var HONOR_N = ["東", "南", "西", "北", "白", "發", "中"], FLOWER_N = ["春", "夏", "秋", "冬", "梅", "蘭", "竹", "菊"];
  var NUM_N = ["一", "二", "三", "四", "五", "六", "七", "八", "九"], SUIT_N = { m: "萬", p: "筒", s: "條" };
  function tix(t) { var n = Number(t.charAt(0)) || 5, s = t.charAt(1); return s === "z" ? 26 + n : SUITS.indexOf(s) * 9 + n - 1; }
  function isAka(t) { return t.charAt(0) === "0"; }
  function same(a, b) { return a === b || (a.charAt(1) === b.charAt(1) && tix(a) === tix(b)); }
  function tid(i) { return i < 27 ? (i % 9 + 1) + SUITS[Math.floor(i / 9)] : (i - 26) + "z"; }
  function isFlower(t) { return t.charAt(1) === "f"; }
  function tname(t) { var n = Number(t.charAt(0)), s = t.charAt(1); return s === "z" ? HONOR_N[n - 1] : s === "f" ? FLOWER_N[n - 1] : n === 0 ? "赤五" + SUIT_N[s] : NUM_N[n - 1] + SUIT_N[s]; }
  function isHonor(i) { return i >= 27; }
  function isTerm(i) { return i < 27 && (i % 9 === 0 || i % 9 === 8); }
  function isYaochu(i) { return isHonor(i) || isTerm(i); }
  function counts(tiles) { var c = []; for (var i = 0; i < 34; i++) c.push(0); tiles.forEach(function (t) { if (!isFlower(t)) c[tix(t)]++; }); return c; }
  function sortTiles(ts) { return ts.slice().sort(function (a, b) { var fa = isFlower(a), fb = isFlower(b); if (fa !== fb) return fa ? 1 : -1; return fa ? a.localeCompare(b) : tix(a) - tix(b); }); }
  function makeWall(kind) {
    var w = [];
    for (var i = 0; i < 34; i++) {
      if (kind === "sanma" && i >= 1 && i <= 7) continue;
      for (var k = 0; k < 4; k++) w.push(tid(i));
    }
    if (kind === "tw") for (var f = 1; f <= 8; f++) w.push(f + "f");
    // 日麻：每種花色各一張赤五（三麻沒有萬子的五）
    if (kind === "jp" || kind === "sanma") (kind === "jp" ? ["m", "p", "s"] : ["p", "s"]).forEach(function (s) { w[w.indexOf("5" + s)] = "0" + s; });
    return shuffle(w);
  }
  function doraOf(ind, sanma) {
    var i = tix(ind);
    if (i < 27) { if (sanma && i === 0) return 8; if (sanma && i === 8) return 0; return Math.floor(i / 9) * 9 + (i % 9 + 1) % 9; }
    if (i <= 30) return 27 + (i - 27 + 1) % 4;
    return 31 + (i - 31 + 1) % 3;
  }

  // ═════════ 拆牌 ═════════
  // 把手牌拆成 need 組（順子 s／刻子 k）＋一對，列出所有拆法
  function decomp(c, need) {
    var out = [];
    for (var p = 0; p < 34; p++) {
      if (c[p] < 2) continue;
      c[p] -= 2;
      (function rec(i, acc) {
        while (i < 34 && !c[i]) i++;
        if (i === 34) { if (acc.length === need) out.push({ pair: p, sets: acc.slice() }); return; }
        if (acc.length >= need) return;
        if (c[i] >= 3) { c[i] -= 3; acc.push({ t: "k", i: i }); rec(i, acc); acc.pop(); c[i] += 3; }
        if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; acc.push({ t: "s", i: i }); rec(i, acc); acc.pop(); c[i]++; c[i + 1]++; c[i + 2]++; }
      })(0, []);
      c[p] += 2;
    }
    return out;
  }
  function isChiitoi(c) { var n = 0; for (var i = 0; i < 34; i++) { if (c[i] === 2) n++; else if (c[i]) return false; } return n === 7; }
  var YAOCHU = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  function isKokushi(c) { var pair = false; for (var i = 0; i < 34; i++) { if (YAOCHU.indexOf(i) < 0) { if (c[i]) return false; } else { if (!c[i]) return false; if (c[i] === 2) pair = true; } } return pair; }
  function isLiguli(c) { var p = 0, k = 0; for (var i = 0; i < 34; i++) { if (c[i] === 2) p++; else if (c[i] === 3) k++; else if (c[i]) return false; } return p === 7 && k === 1; }
  // 胡牌形：rule "jp" 多七對、國士；"tw" 多嚦咕嚦咕
  function winShape(c, need, rule, closed) {
    if (decomp(c, need).length) return true;
    if (rule === "jp" && closed && need === 4) return isChiitoi(c) || isKokushi(c);
    if (rule === "tw" && closed && need === 5) return isLiguli(c);
    return false;
  }
  // 向聽數（給電腦用）：0 表示聽牌，-1 表示胡了
  function shanten(c, need, rule, closed) {
    var best = 99;
    (function rec(i, m, t, p) {
      while (i < 34 && !c[i]) i++;
      if (i >= 34) { var mm = Math.min(m, need), tt = Math.min(t, need - mm); var s = 2 * need - 2 * mm - tt - p; if (s < best) best = s; return; }
      if (best === -1) return;
      if (c[i] >= 3) { c[i] -= 3; rec(i, m + 1, t, p); c[i] += 3; }
      if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; rec(i, m + 1, t, p); c[i]++; c[i + 1]++; c[i + 2]++; }
      if (c[i] >= 2) { c[i] -= 2; if (!p) rec(i, m, t, 1); rec(i, m, t + 1, p); c[i] += 2; }
      if (i < 27 && i % 9 <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; rec(i, m, t + 1, p); c[i]++; c[i + 1]++; }
      if (i < 27 && i % 9 <= 6 && c[i + 2]) { c[i]--; c[i + 2]--; rec(i, m, t + 1, p); c[i]++; c[i + 2]++; }
      c[i]--; rec(i + 1, m, t, p); c[i]++;
    })(0, 0, 0, 0);
    if (rule === "jp" && closed && need === 4) {
      var pairs = 0, kinds = 0, yk = 0, ypair = 0;
      for (var i = 0; i < 34; i++) { if (c[i]) kinds++; if (c[i] >= 2) pairs++; if (YAOCHU.indexOf(i) >= 0 && c[i]) { yk++; if (c[i] >= 2) ypair = 1; } }
      best = Math.min(best, 6 - pairs + Math.max(0, 7 - kinds), 13 - yk - ypair);
    }
    return best;
  }
  // 聽哪些牌（回傳索引）
  function waits(c, need, rule, closed, sanma) {
    var out = [];
    for (var i = 0; i < 34; i++) {
      if (sanma && i >= 1 && i <= 7) continue;
      if (c[i] >= 4) continue;
      c[i]++;
      if (winShape(c, need, rule, closed)) out.push(i);
      c[i]--;
    }
    return out;
  }

  // 把拆好的組和副露整理成同一種格式：{t: "s"|"k", i, open, kan}
  function meldSets(melds) {
    return melds.map(function (m) {
      var i = tix(m.tiles[0]);
      if (m.type === "chi") return { t: "s", i: Math.min.apply(null, m.tiles.map(tix)), open: true, kan: false };
      return { t: "k", i: i, open: m.type !== "ankan", kan: m.type !== "pon" };
    });
  }
  // 胡牌的那張牌可能落在不同的組，每一種都算一次（影響聽牌方式、暗刻）
  function interpretations(d, w, tsumo) {
    var out = [];
    if (d.pair === w) out.push({ sets: d.sets.map(function (s) { return { t: s.t, i: s.i, open: false, kan: false }; }), wait: "tanki" });
    d.sets.forEach(function (s, k) {
      if (s.t === "k" && s.i === w) out.push({ sets: d.sets.map(function (x, j) { return { t: x.t, i: x.i, open: j === k && !tsumo, kan: false }; }), wait: "shanpon" });
      if (s.t === "s" && w >= s.i && w <= s.i + 2) {
        var pos = w - s.i, wait = pos === 1 ? "kanchan" : (pos === 0 && s.i % 9 === 6) || (pos === 2 && s.i % 9 === 0) ? "penchan" : "ryanmen";
        out.push({ sets: d.sets.map(function (x) { return { t: x.t, i: x.i, open: false, kan: false }; }), wait: wait });
      }
    });
    return out;
  }

  // ═════════ 日本麻將：役與符 ═════════
  var JP_YAKUMAN = { kokushi: "國士無雙", suuankou: "四暗刻", daisangen: "大三元", shousuushi: "小四喜", daisuushi: "大四喜", tsuuiisou: "字一色", ryuuiisou: "綠一色", chinroutou: "清老頭", chuuren: "九蓮寶燈", suukantsu: "四槓子", tenhou: "天和", chiihou: "地和" };
  var GREEN = [19, 20, 21, 23, 25, 32];
  function jpEval(hand, melds, win, ctx) {
    // ctx: tsumo, seat(27-30), round(27-30), riichi, double, ippatsu, rinshan, chankan, haitei, houtei, tenhou, chiihou, dora[], ura[], sanma
    var c = counts(hand), w = tix(win), closed = melds.every(function (m) { return m.type === "ankan"; });
    var ms = meldSets(melds), need = 4 - melds.length, all = c.slice();
    melds.forEach(function (m) { m.tiles.forEach(function (t) { all[tix(t)]++; }); });
    var allIdx = []; for (var i = 0; i < 34; i++) if (all[i]) allIdx.push(i);
    var best = null;
    function consider(r) { if (!r) return; if (!best || r.points > best.points || (r.points === best.points && r.han > best.han)) best = r; }
    var doraN = 0, uraN = 0, akaN = hand.filter(isAka).length;
    melds.forEach(function (m) { akaN += m.tiles.filter(isAka).length; });
    (ctx.dora || []).forEach(function (d) { doraN += all[doraOf(d, ctx.sanma)]; });
    if (ctx.riichi) (ctx.ura || []).forEach(function (d) { uraN += all[doraOf(d, ctx.sanma)]; });
    function finishPts(yaku, han, fu, ykm) {
      var base;
      if (ykm) base = 8000 * ykm;
      else {
        if (!han) return null;
        han += doraN + uraN + akaN;
        if (doraN) yaku.push(["寶牌", doraN]);
        if (akaN) yaku.push(["赤寶牌", akaN]);
        if (uraN) yaku.push(["裏寶牌", uraN]);
        base = fu * Math.pow(2, han + 2);
        if (han >= 13) base = 8000; else if (han >= 11) base = 6000; else if (han >= 8) base = 4000; else if (han >= 6) base = 3000; else if (han >= 5 || base > 2000) base = 2000;
      }
      return { yaku: yaku, han: han, fu: fu, yakuman: ykm, base: base, points: base };
    }
    // 役滿
    var ykm = [], honorsOnly = allIdx.every(isHonor), termOnly = allIdx.every(isTerm), greenOnly = allIdx.every(function (i) { return GREEN.indexOf(i) >= 0; });
    if (ctx.tenhou) ykm.push("tenhou"); if (ctx.chiihou) ykm.push("chiihou");
    if (closed && need === 4 && isKokushi(c)) { consider(finishPts([[JP_YAKUMAN.kokushi, 13]], 0, 0, 1 + ykm.length)); }
    if (closed && need === 4 && isChiitoi(c)) {
      var y7 = [["七對子", 2]], h7 = 2;
      var add = function (n, h) { y7.push([n, h]); h7 += h; };
      if (ctx.riichi) add(ctx.double ? "兩立直" : "立直", ctx.double ? 2 : 1);
      if (ctx.ippatsu) add("一發", 1);
      if (ctx.tsumo) add("門前清自摸和", 1);
      if (allIdx.every(function (i) { return !isYaochu(i); })) add("斷么九", 1);
      if (allIdx.every(isYaochu)) add("混老頭", 2);
      var suits7 = allIdx.filter(function (i) { return i < 27; }).map(function (i) { return Math.floor(i / 9); }).filter(function (x, k, a) { return a.indexOf(x) === k; });
      if (suits7.length === 1) add(allIdx.some(isHonor) ? "混一色" : "清一色", allIdx.some(isHonor) ? 3 : 6);
      if (ctx.haitei) add("海底摸月", 1); if (ctx.houtei) add("河底撈魚", 1);
      if (honorsOnly) consider(finishPts([[JP_YAKUMAN.tsuuiisou, 13]], 0, 0, 1 + ykm.length));
      else if (ykm.length) consider(finishPts(ykm.map(function (k) { return [JP_YAKUMAN[k], 13]; }), 0, 0, ykm.length));
      else consider(finishPts(y7, h7, 25, 0));
    }
    decomp(c, need).forEach(function (d) {
      interpretations(d, w, ctx.tsumo).forEach(function (it) {
        var sets = it.sets.concat(ms), pair = d.pair, yaku = [], han = 0, yk = ykm.slice();
        var add = function (n, h) { yaku.push([n, h]); han += h; };
        var trip = sets.filter(function (s) { return s.t === "k"; }), seqs = sets.filter(function (s) { return s.t === "s"; });
        var anko = trip.filter(function (s) { return !s.open; }).length, kans = sets.filter(function (s) { return s.kan; }).length;
        var dragonsK = trip.filter(function (s) { return s.i >= 31; }).length, windsK = trip.filter(function (s) { return s.i >= 27 && s.i <= 30; }).length;
        var isYakuhai = function (i) { return i >= 31 || i === ctx.seat || i === ctx.round; };
        // 役滿
        if (anko === 4) yk.push("suuankou");
        if (dragonsK === 3) yk.push("daisangen");
        if (windsK === 4) yk.push("daisuushi"); else if (windsK === 3 && pair >= 27 && pair <= 30) yk.push("shousuushi");
        if (honorsOnly) yk.push("tsuuiisou");
        if (greenOnly) yk.push("ryuuiisou");
        if (termOnly) yk.push("chinroutou");
        if (kans === 4) yk.push("suukantsu");
        if (closed && melds.length === 0) {
          var suit = Math.floor(w / 9);
          if (w < 27 && allIdx.every(function (i) { return i < 27 && Math.floor(i / 9) === suit; })) {
            var base9 = [3, 1, 1, 1, 1, 1, 1, 1, 3], okC = true;
            for (var q = 0; q < 9; q++) if (all[suit * 9 + q] < base9[q]) okC = false;
            if (okC) yk.push("chuuren");
          }
        }
        if (yk.length) return consider(finishPts(yk.map(function (k) { return [JP_YAKUMAN[k], 13]; }), 0, 0, yk.length));
        // 一般役
        if (ctx.riichi) add(ctx.double ? "兩立直" : "立直", ctx.double ? 2 : 1);
        if (ctx.ippatsu) add("一發", 1);
        if (closed && ctx.tsumo) add("門前清自摸和", 1);
        var tiles = []; sets.forEach(function (s) { if (s.t === "s") tiles.push(s.i, s.i + 1, s.i + 2); else tiles.push(s.i); }); tiles.push(pair);
        if (tiles.every(function (i) { return !isYaochu(i); })) add("斷么九", 1);
        var pinfu = closed && seqs.length === 4 && !isYakuhai(pair) && it.wait === "ryanmen";
        if (pinfu) add("平和", 1);
        if (closed) {
          var dup = 0, used = [];
          seqs.forEach(function (s, k) { if (used.indexOf(k) >= 0) return; for (var j = k + 1; j < seqs.length; j++) if (used.indexOf(j) < 0 && seqs[j].i === s.i) { dup++; used.push(k, j); break; } });
          if (dup === 2) add("二盃口", 3); else if (dup === 1) add("一盃口", 1);
        }
        trip.forEach(function (s) {
          if (s.i >= 31) add(HONOR_N[s.i - 27], 1);
          if (s.i === ctx.seat) add("自風 " + HONOR_N[s.i - 27], 1);
          if (s.i === ctx.round) add("場風 " + HONOR_N[s.i - 27], 1);
        });
        if (ctx.rinshan) add("嶺上開花", 1); if (ctx.chankan) add("槍槓", 1); if (ctx.haitei) add("海底摸月", 1); if (ctx.houtei) add("河底撈魚", 1);
        var o = closed ? 0 : 1;
        for (var n = 0; n < 7; n++) if ([0, 9, 18].every(function (b) { return seqs.some(function (s) { return s.i === b + n; }); })) { add("三色同順", 2 - o); break; }
        for (var su = 0; su < 3; su++) if ([0, 3, 6].every(function (b) { return seqs.some(function (s) { return s.i === su * 9 + b; }); })) { add("一氣通貫", 2 - o); break; }
        var hasY = function (s) { return s.t === "s" ? s.i % 9 === 0 || s.i % 9 === 6 : isYaochu(s.i); };
        if (seqs.length && sets.every(hasY) && isYaochu(pair)) {
          if (tiles.some(isHonor)) add("混全帶么九", 2 - o); else add("純全帶么九", 3 - o);
        }
        if (trip.length === 4) add("對對和", 2);
        if (anko === 3) add("三暗刻", 2);
        for (var m = 0; m < 9; m++) if ([0, 9, 18].every(function (b) { return trip.some(function (s) { return s.i === b + m; }); })) add("三色同刻", 2);
        if (kans === 3) add("三槓子", 2);
        if (dragonsK === 2 && pair >= 31) add("小三元", 2);
        if (tiles.every(isYaochu)) add("混老頭", 2);
        var suits = tiles.filter(function (i) { return i < 27; }).map(function (i) { return Math.floor(i / 9); }).filter(function (x, k, a) { return a.indexOf(x) === k; });
        if (suits.length === 1) { if (tiles.some(isHonor)) add("混一色", 3 - o); else add("清一色", 6 - o); }
        if (!han) return;
        // 符
        var fu;
        if (pinfu) fu = ctx.tsumo ? 20 : 30;
        else {
          fu = 20 + (closed && !ctx.tsumo ? 10 : 0) + (ctx.tsumo ? 2 : 0);
          sets.forEach(function (s) { if (s.t !== "k") return; var f = 2 * (isYaochu(s.i) ? 2 : 1) * (s.open ? 1 : 2) * (s.kan ? 4 : 1); fu += f; });
          if (pair >= 31) fu += 2; if (pair === ctx.seat) fu += 2; if (pair === ctx.round) fu += 2;
          if (it.wait === "kanchan" || it.wait === "penchan" || it.wait === "tanki") fu += 2;
          fu = Math.ceil(fu / 10) * 10;
          if (fu < 30) fu = 30;
        }
        consider(finishPts(yaku, han, fu, 0));
      });
    });
    return best;
  }
  function up100(x) { return Math.ceil(x / 100) * 100; }

  // ═════════ 台灣麻將：台數 ═════════
  // 台數表（常見台灣十六張）：莊家 1、連莊每連加 2、門清 1、自摸 1（門清自摸 3）、三元牌刻 1、圈風刻 1、門風刻 1、
  // 正花 1、花槓 2、槓上開花 1、搶槓 1、海底撈月 1、河底撈魚 1、獨聽 1、平胡 2、全求人 2、碰碰胡 4、
  // 三暗刻 2、四暗刻 5、五暗刻 8、混一色 4、清一色 8、字一色 16、小三元 4、大三元 8、小四喜 8、大四喜 16、
  // 嚦咕嚦咕 8、八仙過海 8、天胡 16、地胡 16。莊家台另外在付錢時計算。
  function twEval(hand, melds, win, ctx) {
    // ctx: tsumo, seat(27-30), round(27-30), flowers[], rinshan, chankan, haitei, houtei, tenhou, chiihou, single(獨聽)
    var c = counts(hand), w = tix(win), closed = melds.every(function (m) { return m.type === "ankan"; });
    var ms = meldSets(melds), need = 5 - melds.length, best = null;
    var all = c.slice(); melds.forEach(function (m) { m.tiles.forEach(function (t) { all[tix(t)]++; }); });
    var allIdx = []; for (var i = 0; i < 34; i++) if (all[i]) allIdx.push(i);
    var common = [], cTai = 0, addC = function (n, t) { common.push([n, t]); cTai += t; };
    if (ctx.riichi) addC("聽牌", 1); // 有宣告聽牌才算
    if (closed && ctx.tsumo) addC("門清自摸", 3); else { if (closed) addC("門清", 1); if (ctx.tsumo) addC("自摸", 1); }
    var fl = ctx.flowers || [], seatN = ctx.seat - 26;
    fl.forEach(function (f) { var n = Number(f.charAt(0)); if (n === seatN || n === seatN + 4) addC("正花 " + FLOWER_N[n - 1], 1); });
    if ([1, 2, 3, 4].every(function (n) { return fl.indexOf(n + "f") >= 0; })) addC("花槓（春夏秋冬）", 2);
    if ([5, 6, 7, 8].every(function (n) { return fl.indexOf(n + "f") >= 0; })) addC("花槓（梅蘭竹菊）", 2);
    if (ctx.rinshan) addC("槓上開花", 1); if (ctx.chankan) addC("搶槓", 1); if (ctx.haitei) addC("海底撈月", 1); if (ctx.houtei) addC("河底撈魚", 1);
    if (ctx.tenhou) addC("天胡", 16); if (ctx.chiihou) addC("地胡", 16);
    if (ctx.single) addC("獨聽", 1);
    var suits = allIdx.filter(function (i) { return i < 27; }).map(function (i) { return Math.floor(i / 9); }).filter(function (x, k, a) { return a.indexOf(x) === k; });
    var hasHonor = allIdx.some(isHonor);
    if (!suits.length) addC("字一色", 16); else if (suits.length === 1) addC(hasHonor ? "混一色" : "清一色", hasHonor ? 4 : 8);
    function consider(list, tai) { if (!best || tai > best.tai) best = { tai: tai, yaku: list }; }
    if (closed && need === 5 && isLiguli(c)) consider(common.concat([["嚦咕嚦咕", 8]]), cTai + 8);
    decomp(c, need).forEach(function (d) {
      interpretations(d, w, ctx.tsumo).forEach(function (it) {
        var sets = it.sets.concat(ms), pair = d.pair, list = common.slice(), tai = cTai;
        var add = function (n, t) { list.push([n, t]); tai += t; };
        var trip = sets.filter(function (s) { return s.t === "k"; }), seqs = sets.filter(function (s) { return s.t === "s"; });
        var anko = trip.filter(function (s) { return !s.open; }).length;
        var dragonsK = trip.filter(function (s) { return s.i >= 31; }).length, windsK = trip.filter(function (s) { return s.i >= 27 && s.i <= 30; }).length;
        if (dragonsK === 3) add("大三元", 8); else if (dragonsK === 2 && pair >= 31) add("小三元", 4); else trip.forEach(function (s) { if (s.i >= 31) add(HONOR_N[s.i - 27], 1); });
        if (windsK === 4) add("大四喜", 16); else if (windsK === 3 && pair >= 27 && pair <= 30) add("小四喜", 8);
        else trip.forEach(function (s) { if (s.i === ctx.round) add("圈風 " + HONOR_N[s.i - 27], 1); if (s.i === ctx.seat) add("門風 " + HONOR_N[s.i - 27], 1); });
        if (trip.length === 5) add("碰碰胡", 4);
        if (anko === 5) add("五暗刻", 8); else if (anko === 4) add("四暗刻", 5); else if (anko === 3) add("三暗刻", 2);
        if (seqs.length === 5 && !hasHonor && !(ctx.flowers || []).length && !ctx.tsumo && !ctx.single && it.wait === "ryanmen") add("平胡", 2);
        if (melds.length === 5 && !ctx.tsumo && it.wait === "tanki" && melds.every(function (m) { return m.type !== "ankan"; })) add("全求人", 2);
        consider(list, tai);
      });
    });
    return best;
  }

  // ═════════ 對局流程（台麻、日麻共用）═════════
  var MG = { turn: 30, claim: 10, result: 15, tw: { base: 50, tai: 20 }, jp: { start: 25000, sanmaStart: 35000 } };
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶"];
  var WIND_N = ["東", "南", "西", "北"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  function nm(room, id) { if (isBot(id)) return (room.ms.botNames || {})[id] || "電腦"; var p = room.player(id); return p ? p.name : "?"; }
  function say(room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); }
  function removeTiles(hand, ts) {
    return ts.map(function (t) {
      var i = hand.indexOf(t);
      if (i < 0) i = hand.findIndex(function (x) { return same(x, t); });
      if (i < 0) fail("手牌中沒有" + tname(t));
      return hand.splice(i, 1)[0];
    });
  }
  function cnt(hand, t) { return hand.filter(function (x) { return same(x, t); }).length; }
  function findTile(hand, t) { var i = hand.indexOf(t); if (i < 0) i = hand.findIndex(function (x) { return same(x, t); }); return i < 0 ? null : hand[i]; }

  function mjMode(rule) {
    var TW = rule === "tw";
    return {
      name: TW ? "台灣麻將" : "日本麻將", minPlayers: 1, needsSongs: false,
      start: function (room) {
        var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
        if (humans.length > 4) fail("麻將最多 4 位玩家");
        var want = Math.max(0, Math.min(3, Number(room.settings.bots) || 0)), bots = Math.min(want, 4 - humans.length);
        var n = humans.length + bots;
        if (TW && n !== 4) fail("台灣麻將須有 4 個位子，請加入 " + (4 - humans.length) + " 位電腦玩家");
        if (!TW && n < 3) fail("日本麻將至少需要 3 個位子（三麻），請加入電腦玩家");
        ms.rule = rule; ms.sanma = !TW && n === 3; ms.n = n;
        ms.seats = humans.slice(); ms.botNames = {};
        var names = shuffle(BOT_NAMES.slice());
        for (var i = 1; i <= bots; i++) { ms.botNames["bot" + i] = names[i - 1]; ms.seats.splice(Math.floor(Math.random() * (ms.seats.length + 1)), 0, "bot" + i); }
        ms.score = {};
        var start = TW ? 0 : ms.sanma ? MG.jp.sanmaStart : MG.jp.start;
        ms.seats.forEach(function (id) { ms.score[id] = start; });
        ms.windRounds = TW ? Math.max(1, Math.min(4, Number(room.settings.questions) || 1)) : Math.max(1, Math.min(2, Number(room.settings.questions) || 1));
        ms.dealer = 0; ms.roundWind = 0; ms.handInRound = 1; ms.honba = 0; ms.lian = 0; ms.sticks = 0; ms.handNo = 0;
        room.addLog((TW ? "台灣麻將開始。共 " + ms.windRounds + " 圈，底 " + MG.tw.base + " 台 " + MG.tw.tai : (ms.sanma ? "三人麻將" : "日本麻將") + "開始。" + (ms.windRounds === 1 ? "東風戰" : "半莊戰") + "，每人 " + start + " 點"));
        bannerOf(room, TW ? "台灣麻將" : ms.sanma ? "三人麻將" : "日本麻將", TW ? "十六張麻將，吃碰槓胡，累計台數。" : "立直、役、符，最先胡牌的玩家贏得本局。");
        this.startHand(room);
      },
      seatWind: function (ms, id) { return (ms.seats.indexOf(id) - ms.dealer + ms.n) % ms.n; },
      roundLabel: function (ms) { return WIND_N[ms.roundWind] + ["一", "二", "三", "四"][ms.handInRound - 1] + "局" + (TW ? (ms.lian ? "・連" + ms.lian : "") : (ms.honba ? "・" + ms.honba + " 本場" : "")); },
      startHand: function (room) {
        var ms = room.ms, self = this;
        ms.handNo++; room.qIdx = ms.handNo;
        ms.wall = makeWall(TW ? "tw" : ms.sanma ? "sanma" : "jp");
        if (!TW) { var dead = ms.wall.splice(-14); ms.indicators = dead.slice(0, 5); ms.uraPool = dead.slice(5, 10); ms.rinshan = dead.slice(10, 14); ms.doraCount = 1; }
        ms.hands = {}; ms.melds = {}; ms.discards = {}; ms.flowers = {}; ms.riichi = {}; ms.furiten = {}; ms.rFuriten = {}; ms.disc = {};
        ms.calls = false; ms.result = null; ms.claim = null; ms.pendingRiichi = null; ms.ready = {}; ms.revealHands = null; ms.lastDisc = null;
        var order = []; for (var k = 0; k < ms.n; k++) order.push(ms.seats[(ms.dealer + k) % ms.n]);
        order.forEach(function (id) { ms.hands[id] = ms.wall.splice(0, TW ? 16 : 13); ms.melds[id] = []; ms.discards[id] = []; ms.flowers[id] = []; ms.disc[id] = 0; });
        if (TW) order.forEach(function (id) { self.fixFlowers(room, id); });
        order.forEach(function (id) { ms.hands[id] = sortTiles(ms.hands[id]); });
        say(room, this.roundLabel(ms) + "，莊家 " + nm(room, ms.seats[ms.dealer]));
        this.draw(room, ms.seats[ms.dealer], false);
      },
      fixFlowers: function (room, id) {
        var ms = room.ms, h = ms.hands[id];
        for (var i = 0; i < h.length; i++) if (isFlower(h[i])) { ms.flowers[id].push(h[i]); h[i] = ms.wall.pop(); i--; }
      },
      wallLeft: function (ms) { return TW ? ms.wall.length - 16 : ms.wall.length; },
      draw: function (room, id, replacement) {
        var ms = room.ms, t;
        if (!replacement && this.wallLeft(ms) <= 0) return this.exhausted(room);
        if (TW) {
          t = replacement ? ms.wall.pop() : ms.wall.shift();
          while (isFlower(t)) {
            ms.flowers[id].push(t);
            say(room, nm(room, id) + " 補花：" + tname(t));
            if (ms.flowers[id].length === 8) { ms.turn = id; ms.drawn = null; ms.flags = {}; return this.win(room, id, null, { tsumo: true, eight: true }); }
            t = ms.wall.pop();
          }
        } else if (replacement) { t = ms.rinshan.shift(); ms.wall.pop(); }
        else t = ms.wall.shift();
        ms.hands[id].push(t);
        this.startTurn(room, id, t, { rinshan: replacement });
      },
      startTurn: function (room, id, drawn, flags) {
        var ms = room.ms;
        ms.turn = id; ms.drawn = drawn; ms.flags = flags || {}; ms.step = "turn"; ms.claim = null;
        ms.opts = this.selfOptions(room, id);
        if (isBot(id)) room.setTimer(room.think(ms.riichi[id] ? "small" : "card"), "p_bot"); // 電腦想一下再出牌，看得清楚
        else room.setTimer((ms.riichi[id] && !ms.opts.tsumo ? 1.2 : MG.turn) * 1000, "p_turn");
      },
      ctx: function (room, id, tsumo, extra) {
        var ms = room.ms, R = ms.riichi[id] || {}, first = !ms.calls && ms.disc[id] === 0;
        var c = Object.assign({ tsumo: tsumo, seat: 27 + this.seatWind(ms, id), round: 27 + ms.roundWind, flowers: ms.flowers[id], sanma: ms.sanma,
          riichi: !!R.on, double: !!R.double, ippatsu: !!R.ippatsu, rinshan: !!(tsumo && ms.flags && ms.flags.rinshan),
          tenhou: tsumo && first && this.seatWind(ms, id) === 0, chiihou: tsumo && first && this.seatWind(ms, id) !== 0 }, extra || {});
        if (!TW) { c.dora = ms.indicators.slice(0, ms.doraCount); c.ura = ms.uraPool.slice(0, ms.doraCount); }
        if (tsumo) c.haitei = this.wallLeft(ms) <= 0 && !c.rinshan;
        else c.houtei = this.wallLeft(ms) <= 0;
        return c;
      },
      evalWin: function (room, id, tiles, win, ctx) {
        var ms = room.ms, need = (TW ? 5 : 4) - ms.melds[id].length, closed = ms.melds[id].every(function (m) { return m.type === "ankan"; });
        if (!winShape(counts(tiles), need, rule, closed)) return null;
        if (TW) {
          var before = tiles.slice(); before.splice(before.indexOf(win), 1);
          ctx.single = waits(counts(before), need, rule, closed).length === 1;
          return twEval(tiles, ms.melds[id], win, ctx);
        }
        return jpEval(tiles, ms.melds[id], win, ctx);
      },
      selfOptions: function (room, id) {
        var ms = room.ms, h = ms.hands[id], o = { tsumo: null, ankan: [], kakan: [], riichi: null };
        if (ms.drawn !== null) o.tsumo = this.evalWin(room, id, h, ms.drawn, this.ctx(room, id, true));
        var canKan = this.wallLeft(ms) > 0 && (TW || ms.doraCount < 5) && !ms.riichi[id];
        if (canKan) {
          var c = counts(h);
          for (var i = 0; i < 34; i++) if (c[i] === 4) o.ankan.push(tid(i));
          ms.melds[id].forEach(function (m) { var f = m.type === "pon" && findTile(h, m.tiles[0]); if (f) o.kakan.push(f); });
        }
        if (!TW && !ms.riichi[id] && ms.melds[id].every(function (m) { return m.type === "ankan"; }) && ms.score[id] >= 1000 && this.wallLeft(ms) >= ms.n) {
          var need = 4 - ms.melds[id].length, list = [];
          h.forEach(function (t) { if (list.indexOf(t) >= 0) return; var r = h.slice(); r.splice(r.indexOf(t), 1); if (shanten(counts(r), need, "jp", true) === 0) list.push(t); });
          if (list.length) o.riichi = list;
        }
        // 台麻的「聽」：打出這張就聽牌的話可以宣告（吃碰過也可以）。宣告後不能換牌、不能再吃碰槓，胡牌多 1 台。和立直共用 ms.riichi，但不用支付點數
        if (TW && !ms.riichi[id]) {
          var need2 = 5 - ms.melds[id].length, cl2 = ms.melds[id].every(function (m) { return m.type === "ankan"; }), l2 = [];
          h.forEach(function (t) { if (l2.indexOf(t) >= 0) return; var r = h.slice(); r.splice(r.indexOf(t), 1); if (shanten(counts(r), need2, "tw", cl2) === 0) l2.push(t); });
          if (l2.length) o.riichi = l2;
        }
        return o;
      },
      act: function (room, pid, a, d) {
        var ms = room.ms;
        if (a === "claim") return this.claimChoice(room, pid, String(d.choice || "pass"));
        if (a === "next") {
          if (ms.step !== "result") fail("本局尚未結束");
          ms.ready = ms.ready || {}; ms.ready[pid] = true;
          if (ms.seats.every(function (id) { return isBot(id) || !room.player(id) || ms.ready[id]; })) { room.clearTimer(); return this.nextHand(room); }
          return;
        }
        if (ms.step !== "turn" || pid !== ms.turn) fail("尚未輪到你");
        var h = ms.hands[pid];
        if (a === "tsumo") { if (!ms.opts.tsumo) fail("目前無法胡牌"); return this.win(room, pid, null, { tsumo: true }); }
        if (a === "ankan") {
          if (ms.opts.ankan.indexOf(d.tile) < 0) fail("無法暗槓這張牌");
          var kt = removeTiles(h, [d.tile, d.tile, d.tile, d.tile]);
          ms.melds[pid].push({ type: "ankan", tiles: sortTiles(kt).reverse() });
          this.breakIppatsu(ms); ms.calls = true;
          say(room, nm(room, pid) + " 暗槓");
          if (!TW) ms.doraCount++;
          return this.draw(room, pid, true);
        }
        if (a === "kakan") {
          if (ms.opts.kakan.indexOf(d.tile) < 0) fail("無法加槓這張牌");
          var kk = removeTiles(h, [d.tile])[0];
          var m = ms.melds[pid].filter(function (x) { return x.type === "pon" && same(x.tiles[0], d.tile); })[0];
          m.type = "kakan"; m.tiles.push(kk);
          this.breakIppatsu(ms); ms.calls = true;
          say(room, nm(room, pid) + " 加槓 " + tname(d.tile));
          return this.offer(room, pid, d.tile, true);
        }
        if (a === "discard") {
          var t = d.tile;
          if (h.indexOf(t) < 0) fail("你的手牌中沒有這張牌");
          if (ms.riichi[pid] && t !== ms.drawn) fail((TW ? "聽牌" : "立直") + "後只能打出摸到的牌");
          var riichi = !!d.riichi;
          if (riichi && (!ms.opts.riichi || ms.opts.riichi.indexOf(t) < 0)) fail(TW ? "打出這張牌無法聽牌" : "打出這張牌無法聽牌，不能立直");
          h.splice(h.indexOf(t), 1);
          ms.hands[pid] = sortTiles(h);
          if (ms.riichi[pid]) ms.riichi[pid].ippatsu = false;
          ms.furiten[pid] = false;
          ms.discards[pid].push({ t: t, riichi: riichi });
          ms.lastDisc = pid;
          if (riichi) ms.pendingRiichi = { pid: pid, double: !ms.calls && ms.disc[pid] === 0 };
          ms.disc[pid]++;
          say(room, nm(room, pid) + (riichi ? (TW ? "：「聽牌！」打出 " : "：「立直！」打出 ") : " 打 ") + tname(t));
          return this.offer(room, pid, t, false);
        }
        fail("無效的操作");
      },
      breakIppatsu: function (ms) { Object.keys(ms.riichi).forEach(function (id) { ms.riichi[id].ippatsu = false; }); },
      // 打出（或加槓）一張牌後，問其他人要不要吃碰槓胡
      offer: function (room, from, t, kakan) {
        var ms = room.ms, self = this, opts = {}, any = false, n = ms.n, canCall = this.wallLeft(ms) > 0 && !kakan;
        for (var k = 1; k < n; k++) {
          var id = ms.seats[(ms.seats.indexOf(from) + k) % n], h = ms.hands[id], o = {};
          var ron = this.evalWin(room, id, h.concat([t]), t, this.ctx(room, id, false, { chankan: kakan }));
          if (ron && !TW) {
            var need = 4 - ms.melds[id].length, closed = ms.melds[id].every(function (m) { return m.type === "ankan"; });
            var ws = waits(counts(h), need, "jp", closed, ms.sanma);
            var mine = ms.discards[id].map(function (x) { return tix(x.t); });
            if (ms.furiten[id] || ms.rFuriten[id] || ws.some(function (w) { return mine.indexOf(w) >= 0; })) ron = null;
          }
          if (ron) o.ron = ron;
          if (canCall && !ms.riichi[id]) {
            var c = cnt(h, t);
            if (c >= 2) o.pon = true;
            if (c >= 3 && (TW || ms.doraCount < 5)) o.kan = true;
            if (k === 1 && !ms.sanma && tix(t) < 27) {
              var i = tix(t), v = i % 9, chis = [];
              [[-2, -1], [-1, 1], [1, 2]].forEach(function (p) {
                var a = i + p[0], b = i + p[1];
                if (v + p[0] < 0 || v + p[1] > 8) return;
                var fa = findTile(h, tid(a)), fb = findTile(h, tid(b));
                if (fa && fb) chis.push([fa, fb]);
              });
              if (chis.length) o.chi = chis;
            }
          }
          if (o.ron || o.pon || o.kan || o.chi) { opts[id] = o; any = true; }
        }
        if (!any) return this.afterOffer(room, from, t, kakan);
        ms.claim = { tile: t, from: from, kakan: kakan, opts: opts, choice: {}, at: room.now() + room.think("small") };
        ms.step = "claim";
        Object.keys(opts).forEach(function (id) { if (isBot(id)) ms.claim.choice[id] = self.botClaim(room, id, opts[id], t); });
        if (Object.keys(opts).every(function (id) { return ms.claim.choice[id]; })) return this.settleClaim(room);
        room.setTimer(MG.claim * 1000, "p_claim");
      },
      // 大家都決定好了。電腦要吃碰胡的話先停一下，讓人看清楚打出來的是哪一張
      settleClaim: function (room) {
        var ms = room.ms, C = ms.claim, wait = (C.at || 0) - room.now();
        if (wait > 0 && Object.keys(C.choice).some(function (id) { return isBot(id) && C.choice[id] !== "pass"; })) return room.setTimer(wait, "p_claim_bot");
        this.resolve(room);
      },
      afterOffer: function (room, from, t, kakan) {
        var ms = room.ms;
        if (kakan) { if (!TW) ms.doraCount++; return this.draw(room, from, true); }
        this.applyRiichi(room);
        this.draw(room, ms.seats[(ms.seats.indexOf(from) + 1) % ms.n], false);
      },
      applyRiichi: function (room) {
        var ms = room.ms, P = ms.pendingRiichi;
        if (!P) return;
        ms.pendingRiichi = null;
        ms.riichi[P.pid] = { on: true, double: P.double, ippatsu: true };
        if (!TW) { ms.score[P.pid] -= 1000; ms.sticks++; }
      },
      claimChoice: function (room, pid, choice) {
        var ms = room.ms, C = ms.claim;
        if (ms.step !== "claim" || !C || !C.opts[pid]) fail("目前沒有可以吃碰的牌");
        if (C.choice[pid]) fail("你已選擇過");
        var o = C.opts[pid];
        if (choice === "ron" && !o.ron) fail("無法胡這張牌");
        if (choice === "pon" && !o.pon) fail("無法碰");
        if (choice === "kan" && !o.kan) fail("無法槓");
        if (choice.indexOf("chi:") === 0 && !(o.chi || []).some(function (p) { return "chi:" + p.join(",") === choice; })) fail("無法以此方式吃牌");
        C.choice[pid] = choice;
        if (Object.keys(C.opts).every(function (id) { return C.choice[id]; })) this.settleClaim(room);
      },
      resolve: function (room) {
        var ms = room.ms, C = ms.claim, self = this, n = ms.n;
        var order = []; for (var k = 1; k < n; k++) order.push(ms.seats[(ms.seats.indexOf(C.from) + k) % n]);
        Object.keys(C.opts).forEach(function (id) { if (!C.choice[id]) C.choice[id] = "pass"; if (C.opts[id].ron && C.choice[id] !== "ron" && !TW) { if (ms.riichi[id]) ms.rFuriten[id] = true; else ms.furiten[id] = true; } });
        var ron = order.filter(function (id) { return C.choice[id] === "ron"; })[0];
        if (ron) { var R0 = ms.pendingRiichi && ms.pendingRiichi.pid === C.from; if (R0) ms.pendingRiichi = null; return this.win(room, ron, C.from, { tsumo: false, chankan: C.kakan, tile: C.tile }); }
        if (C.kakan) { ms.claim = null; return this.afterOffer(room, C.from, C.tile, true); }
        this.applyRiichi(room);
        var pk = order.filter(function (id) { return C.choice[id] === "pon" || C.choice[id] === "kan"; })[0];
        var ch = order.filter(function (id) { return String(C.choice[id] || "").indexOf("chi:") === 0; })[0];
        var who = pk || ch;
        ms.claim = null;
        if (!who) return this.draw(room, ms.seats[(ms.seats.indexOf(C.from) + 1) % n], false);
        var choice = C.choice[who], t = C.tile, h = ms.hands[who];
        ms.discards[C.from][ms.discards[C.from].length - 1].taken = true;
        this.breakIppatsu(ms); ms.calls = true;
        if (choice === "pon") { ms.melds[who].push({ type: "pon", tiles: removeTiles(h, [t, t]).concat([t]), from: C.from }); say(room, nm(room, who) + "：「碰！」" + tname(t)); return this.startTurn(room, who, null, {}); }
        if (choice === "kan") { ms.melds[who].push({ type: "minkan", tiles: removeTiles(h, [t, t, t]).concat([t]), from: C.from }); say(room, nm(room, who) + "：「槓！」" + tname(t)); if (!TW) ms.doraCount++; return this.draw(room, who, true); }
        var pair = choice.slice(4).split(",");
        removeTiles(h, pair);
        ms.melds[who].push({ type: "chi", tiles: sortTiles(pair.concat([t])), from: C.from, called: t });
        say(room, nm(room, who) + "：「吃！」" + sortTiles(pair.concat([t])).map(tname).join(""));
        this.startTurn(room, who, null, {});
      },
      win: function (room, id, from, how) {
        var ms = room.ms, tsumo = !from, win = how.eight ? null : tsumo ? ms.drawn : how.tile;
        var tiles = ms.hands[id].slice();
        if (!tsumo) tiles.push(win);
        var ev = how.eight ? { tai: 8, yaku: [["八仙過海", 8]] } : this.evalWin(room, id, tiles, win, this.ctx(room, id, tsumo, { chankan: !!how.chankan }));
        if (!ev) fail("無法胡牌");
        var dealerId = ms.seats[ms.dealer], pay = {};
        ms.seats.forEach(function (s) { pay[s] = 0; });
        var others = ms.seats.filter(function (s) { return s !== id; });
        if (TW) {
          var dTai = 1 + 2 * ms.lian, amt = function (payer) { var t = ev.tai + (id === dealerId || payer === dealerId ? dTai : 0); return MG.tw.base + MG.tw.tai * t; };
          (tsumo ? others : [from]).forEach(function (p) { var a = amt(p); pay[p] -= a; pay[id] += a; });
        } else {
          var base = ev.base, dealer = id === dealerId;
          if (tsumo) others.forEach(function (p) { var a = up100(base * (dealer || p === dealerId ? 2 : 1)) + 100 * ms.honba; pay[p] -= a; pay[id] += a; });
          else { var a = up100(base * (dealer ? 6 : 4)) + 300 * ms.honba; pay[from] -= a; pay[id] += a; }
          pay[id] += ms.sticks * 1000; ms.sticks = 0;
        }
        ms.seats.forEach(function (s) { ms.score[s] += pay[s]; });
        var rest = tiles.slice();
        if (win) rest.splice(rest.lastIndexOf(win), 1);
        ms.result = { kind: "win", winner: id, from: from || null, tile: win, tsumo: tsumo, yaku: ev.yaku, han: ev.han || 0, fu: ev.fu || 0, tai: ev.tai || 0, yakuman: ev.yakuman || 0,
          pay: pay, hand: sortTiles(rest), melds: ms.melds[id], flowers: ms.flowers[id], dealerTai: TW && (id === dealerId || from === dealerId || tsumo) ? 1 + 2 * ms.lian : 0 };
        var desc = TW ? ev.tai + " 台" : ev.yakuman ? (ev.yakuman > 1 ? ev.yakuman + " 倍役滿" : "役滿") : ev.han + " 翻 " + ev.fu + " 符";
        say(room, nm(room, id) + (how.eight ? " 八仙過海" : tsumo ? " 自摸 " + tname(win) : " 胡 " + nm(room, from) + " 打出的 " + tname(win)) + "（" + desc + "：" + ev.yaku.map(function (y) { return y[0]; }).join("、") + "）");
        this.endHand(room, id === dealerId, false);
      },
      exhausted: function (room) {
        var ms = room.ms, self = this, pay = {}, ten = [];
        ms.seats.forEach(function (s) { pay[s] = 0; });
        if (!TW) {
          ms.seats.forEach(function (s) {
            var need = 4 - ms.melds[s].length, closed = ms.melds[s].every(function (m) { return m.type === "ankan"; });
            if (waits(counts(ms.hands[s]), need, "jp", closed, ms.sanma).length) ten.push(s);
          });
          if (ten.length && ten.length < ms.n) {
            var total = ms.sanma ? 2000 : 3000;
            ms.seats.forEach(function (s) { pay[s] = ten.indexOf(s) >= 0 ? total / ten.length : -total / (ms.n - ten.length); ms.score[s] += pay[s]; });
          }
        }
        ms.result = { kind: "draw", tenpai: ten, pay: pay };
        say(room, "流局" + (!TW ? (ten.length ? "，聽牌：" + ten.map(function (s) { return nm(room, s); }).join("、") : "，無人聽牌") : ""));
        var dealerTen = TW || ten.indexOf(ms.seats[ms.dealer]) >= 0;
        this.endHand(room, dealerTen, true);
      },
      endHand: function (room, dealerStays, draw) {
        var ms = room.ms;
        ms.step = "result"; ms.claim = null; ms.turn = null;
        ms.revealHands = JSON.parse(JSON.stringify(ms.hands));
        ms.next = { stay: dealerStays, draw: draw };
        this.sync(room);
        room.setTimer(MG.result * 1000, "p_next");
      },
      sync: function (room) { var ms = room.ms; ms.seats.forEach(function (id) { if (!isBot(id)) room.scores[id] = ms.score[id]; }); },
      nextHand: function (room) {
        var ms = room.ms, N = ms.next;
        if (!TW && ms.seats.some(function (s) { return ms.score[s] < 0; })) return this.finish(room, "有玩家被擊飛");
        if (N.stay) { if (TW) ms.lian++; else ms.honba++; }
        else {
          ms.lian = 0; ms.honba = N.draw ? ms.honba + 1 : 0;
          ms.dealer = (ms.dealer + 1) % ms.n; ms.handInRound++;
          if (ms.handInRound > ms.n) { ms.handInRound = 1; ms.roundWind++; }
          if (ms.roundWind >= ms.windRounds) return this.finish(room, "");
        }
        this.startHand(room);
      },
      finish: function (room, why) {
        var ms = room.ms;
        var rank = ms.seats.slice().sort(function (a, b) { return ms.score[b] - ms.score[a]; });
        if (ms.sticks) { ms.score[rank[0]] += ms.sticks * 1000; ms.sticks = 0; }
        var best = ms.score[rank[0]], tops = rank.filter(function (id) { return ms.score[id] === best; });
        this.sync(room);
        ms.final = { winners: tops.map(function (id) { return nm(room, id); }), unit: TW ? "分" : "點", rank: rank.map(function (id) { return { name: nm(room, id), score: ms.score[id], bot: isBot(id) }; }) };
        room.clearTimer(); room.status = "ended"; ms.step = "over";
        room.winnerId = tops.filter(function (id) { return !isBot(id); })[0] || null;
        room.addLog((why ? why : "") + "對局結束，" + ms.final.winners.join("、") + " 獲勝");
      },
      // ── 電腦 ──
      discardValue: function (h, t, ms, id) {
        var i = tix(t), c = counts(h), v = 0;
        if (i >= 27) { v = (c[i] - 1) * 3 + (i >= 31 || i === 27 + this.seatWind(ms, id) || i === 27 + ms.roundWind ? 1 : 0); }
        else { v = c[i] * 2 + ((i % 9 > 0 ? c[i - 1] : 0) + (i % 9 < 8 ? c[i + 1] : 0)) * 1.5 + ((i % 9 > 1 ? c[i - 2] : 0) + (i % 9 < 7 ? c[i + 2] : 0)) * 0.7 + (isTerm(i) ? 0 : 0.6); }
        return v;
      },
      bestDiscard: function (room, id) {
        var ms = room.ms, h = ms.hands[id], need = (TW ? 5 : 4) - ms.melds[id].length, closed = ms.melds[id].every(function (m) { return m.type === "ankan"; }), self = this;
        var danger = ms.seats.filter(function (s) { return s !== id && ms.riichi[s]; });
        var best = null;
        h.filter(function (t, k) { return h.indexOf(t) === k; }).forEach(function (t) {
          var r = h.slice(); r.splice(r.indexOf(t), 1);
          var sh = shanten(counts(r), need, rule, closed);
          var safe = danger.length && danger.every(function (s) { return ms.discards[s].some(function (x) { return same(x.t, t); }); }) ? -2 : 0;
          var score = sh * 10 + self.discardValue(h, t, ms, id) + (danger.length && sh >= 2 ? safe * 5 : 0);
          if (!best || score < best.score) best = { t: t, score: score, sh: sh };
        });
        return best;
      },
      botTurn: function (room) {
        var ms = room.ms, id = ms.turn, o = ms.opts;
        if (o.tsumo) return this.act(room, id, "tsumo", {});
        if (ms.riichi[id]) return this.act(room, id, "discard", { tile: ms.drawn });
        var honorKan = o.ankan.filter(function (t) { return tix(t) >= 27; })[0];
        if (honorKan) return this.act(room, id, "ankan", { tile: honorKan });
        if (o.kakan.length && TW) return this.act(room, id, "kakan", { tile: o.kakan[0] });
        var b = this.bestDiscard(room, id);
        if (o.riichi && o.riichi.indexOf(b.t) >= 0 && b.sh === 0) return this.act(room, id, "discard", { tile: b.t, riichi: true });
        if (o.riichi && b.sh === 0) return this.act(room, id, "discard", { tile: o.riichi[0], riichi: true });
        this.act(room, id, "discard", { tile: b.t });
      },
      botClaim: function (room, id, o, t) {
        var ms = room.ms, h = ms.hands[id], need = (TW ? 5 : 4) - ms.melds[id].length, i = tix(t);
        if (o.ron) return "ron";
        var closed = ms.melds[id].every(function (m) { return m.type === "ankan"; });
        var now = shanten(counts(h), need, rule, closed);
        var after = function (remove) { var r = h.slice(); remove.forEach(function (x) { r.splice(r.indexOf(x), 1); }); var best = 9; r.forEach(function (x, k) { if (r.indexOf(x) !== k) return; var q = r.slice(); q.splice(k, 1); best = Math.min(best, shanten(counts(q), need - 1, rule, false)); }); return best; };
        if (!TW) {
          var yakuhai = i >= 31 || i === 27 + this.seatWind(ms, id) || i === 27 + ms.roundWind;
          if (o.pon && yakuhai) return "pon";
          return "pass";
        }
        if (o.pon && after([t, t]) < now) return "pon";
        if (o.chi) { var good = o.chi.filter(function (p) { return after(p) < now; })[0]; if (good && Math.random() < 0.7) return "chi:" + good.join(","); }
        return "pass";
      },
      timer: function (room, kind) {
        var ms = room.ms;
        if (kind === "p_next" && ms.step === "result") return this.nextHand(room);
        if ((kind === "p_claim" || kind === "p_claim_bot") && ms.step === "claim") {
          var C = ms.claim;
          Object.keys(C.opts).forEach(function (id) { if (!C.choice[id]) C.choice[id] = C.opts[id].ron ? "ron" : "pass"; });
          return this.resolve(room);
        }
        if (ms.step !== "turn") return;
        if (kind === "p_bot" && isBot(ms.turn)) return this.botTurn(room);
        if (kind === "p_turn") {
          var id = ms.turn;
          if (ms.opts.tsumo) return this.act(room, id, "tsumo", {});
          return this.act(room, id, "discard", { tile: ms.drawn !== null ? ms.drawn : this.bestDiscard(room, id).t });
        }
      },
      view: function (room, pid) {
        var ms = room.ms, self = this, names = {}, counts2 = {}, winds = {};
        ms.seats.forEach(function (id) { names[id] = nm(room, id); counts2[id] = ms.hands[id] ? ms.hands[id].length : 0; winds[id] = WIND_N[self.seatWind(ms, id)]; });
        var mine = ms.hands[pid] ? ms.hands[pid].slice() : [], drawn = null;
        if (ms.step === "turn" && ms.turn === pid && ms.drawn !== null) { drawn = ms.drawn; mine.splice(mine.lastIndexOf(ms.drawn), 1); }
        var C = ms.claim;
        var v = {
          kind: "mahjong", rule: rule, handNo: ms.handNo, sanma: ms.sanma, step: ms.step, seats: ms.seats, names: names, counts: counts2, winds: winds, bots: ms.botNames,
          score: ms.score, dealer: ms.seats[ms.dealer], label: this.roundLabel(ms), honba: ms.honba, sticks: ms.sticks, lian: ms.lian,
          wall: ms.wall ? Math.max(0, this.wallLeft(ms)) : 0, dora: TW ? [] : ms.indicators.slice(0, ms.doraCount),
          doraNext: TW ? [] : ms.indicators.slice(0, ms.doraCount).map(function (d) { return tid(doraOf(d, ms.sanma)); }),
          turn: ms.turn, lastDisc: ms.lastDisc || null, hand: sortTiles(mine), drawn: drawn, melds: ms.melds, discards: ms.discards, flowers: ms.flowers,
          riichi: Object.keys(ms.riichi || {}).filter(function (id) { return ms.riichi[id].on; }),
          opts: ms.step === "turn" && ms.turn === pid ? { tsumo: !!ms.opts.tsumo, ankan: ms.opts.ankan, kakan: ms.opts.kakan, riichi: ms.opts.riichi, locked: !!ms.riichi[pid] } : null,
          claim: C ? { tile: C.tile, from: C.from, kakan: C.kakan, mine: C.opts[pid] ? { ron: !!C.opts[pid].ron, pon: !!C.opts[pid].pon, kan: !!C.opts[pid].kan, chi: C.opts[pid].chi || [] } : null, chosen: !!C.choice[pid] } : null,
          ready: Object.keys(ms.ready || {}), result: ms.result, reveal: ms.step === "result" || ms.step === "over" ? ms.revealHands : null,
          last: ms.last, final: ms.final || null, progress: this.roundLabel(ms),
        };
        if (pid && ms.hands[pid] && !TW) {
          var need = 4 - ms.melds[pid].length, closed = ms.melds[pid].every(function (m) { return m.type === "ankan"; });
          var hh = ms.hands[pid].slice(); if (drawn) hh.splice(hh.lastIndexOf(drawn), 1);
          if (hh.length % 3 === 1) v.myWaits = waits(counts(hh), need, "jp", closed, ms.sanma).map(tid);
        } else if (pid && ms.hands[pid]) {
          var need2 = 5 - ms.melds[pid].length, closed2 = ms.melds[pid].every(function (m) { return m.type === "ankan"; });
          var h2 = ms.hands[pid].slice(); if (drawn) h2.splice(h2.lastIndexOf(drawn), 1);
          if (h2.length % 3 === 1) v.myWaits = waits(counts(h2), need2, "tw", closed2).map(tid);
        }
        return v;
      },
    };
  }
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  Room.modes.mjtw = mjMode("tw");
  Room.modes.mjjp = mjMode("jp");


  var MJ = { tix: tix, tid: tid, tname: tname, counts: counts, decomp: decomp, winShape: winShape, shanten: shanten, waits: waits, jpEval: jpEval, twEval: twEval, doraOf: doraOf, makeWall: makeWall, sortTiles: sortTiles, isFlower: isFlower, up100: up100, isAka: isAka, same: same };
  if (typeof module !== "undefined") module.exports = MJ;
  if (typeof window !== "undefined") window.MK_MJE = MJ; // 牌面的圖是 window.MK_MJ（mjtiles.js）
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
