// 詐賭巫師：遊戲畫面（1930 年代橡皮管卡通、夜晚的賭場擂台）。主程式 app.js 透過 MK_VIEWS.cheaty 呼叫
// 從開場到最後排名都是自己的整頁畫面：開場 intro、每輪開始介紹裁判（浮層）、押注 bet、施法 cast（輪到我／別人的回合／已停手）、結算 show、最後一輪結算和最後排名
// 規則、倒數、權限都以房主的遊戲引擎為準（src/tabletop.js 的 Room.modes.cheaty），這裡只負責顯示和送出 bet、cast、detect、pass
// 別人蓋著的法術、還沒公布的押注不在資料裡，這裡也不推測；看得到的力量和魔力只用我看得到的牌算
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  // 插圖：鬥士 f-0～f-9 照 CM_FIGHTERS 的順序、裁判 j-0～j-7 照 CM_JUDGES、法術 s-代號、物件 o-名稱（tools/cheaty_art.py 產生）
  var FIGHTERS = ["史萊姆", "哥布林", "骷髏兵", "幽靈", "狼人", "石像鬼", "半獸人", "巨魔", "獨眼巨人", "紅龍"];
  var JUDGES = ["慈祥老奶奶", "風紀委員長", "一般裁判", "正直騎士", "貪財商人", "嚴肅學者", "修道院長", "喝醉的矮人"];
  var ORDER = ["b0", "b2", "b3", "b4", "b5", "c2", "c3", "c4", "c5", "fb", "fc", "d1", "d2", "sg", "sd", "sw"]; // 手牌排列順序：增益、減益、禁忌、直接、輔助
  var TYPE = { enchant: "蓋放", direct: "翻開", support: "立即" };
  // 畫面狀態，只留在自己的裝置上
  var pick = -1, detect = false, target = -1, zap = -1, look = -1, key = "", sent = "", sentN = 0, sheet = "", back = "", gid = "", loaded = false, quit = 0;
  var bets = [], betKey = "", seenRnd = -1, jiT = 0, showLast = 0, stat = ""; // 押注時選的鬥士、看過哪一輪的裁判介紹、最後一輪結果要停留到什麼時候

  function esc(x) { return U.esc(x); }
  function S() { return U.S(); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 名字很長時縮短（中文 6 個字、英文 12 個字以內照原樣）
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), W = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + W(c); }, 0) <= 12) return a.join(""); for (var i = 0; w + W(a[i]) <= 9; i++) { w += W(a[i]); o += a[i]; } return o + "…"; }
  function nick(id) { return esc(cut(ply(id).name || "？")); }
  function nm(id) { return id === S().me ? "我" : nick(id); }
  function avN(id) { var ps = S().players || [], i = -1; for (var k = 0; k < ps.length; k++) if (ps[k].id === id) i = k; return (i < 0 ? 0 : i) % 8; } // 玩家頭像：照房間裡的順序輪流用 8 張
  function pim(id) { // 自己選的頭像：是這款遊戲的就用原圖，別款遊戲的用圓形頭像
    var a = MK_AV.of(id); return !a || a.indexOf("cm-") === 0 ? img("p-" + (a ? a.slice(3) : avN(id))) : '<img class="av0" src="' + MK_AV.url(a) + '" alt="" draggable="false">';
  }
  function pav(id, cls) { return '<span class="pav' + (cls ? " " + cls : "") + '" aria-hidden="true">' + pim(id) + "</span>"; }
  // 遊戲送來的句子：自己的名字改成「我」、太長的名字縮短，中文名字旁邊的空格拿掉
  function say(t) {
    var L = S().players.map(function (p) { return { n: p.name, t: p.id === S().me ? "我" : cut(p.name) }; }).sort(function (a, b) { return b.n.length - a.n.length; });
    L.forEach(function (x, i) { t = t.replace(new RegExp("(^|[ ，、])" + x.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?= )", "g"), function (m, a) { return a + "\u0001" + i + "\u0002"; }); });
    t = t.replace(/( ?)\u0001(\d+)\u0002( ?)/g, function (m, a, i, b) { var w = L[i].t; return (a && /^[\x21-\x7e]/.test(w) ? " " : "") + w + (b && /[\x21-\x7e]$/.test(w) ? " " : ""); });
    return esc(t).replace(/([\u3400-\u9fff\uff00-\uffef]) (?=[\u3400-\u9fff\uff00-\uffef])/g, "$1");
  }
  function off(id) { var p = ply(id); return p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function A(n) { return "cheaty/img/" + n + ".webp?v=@@CHEATY_V@@"; }
  function img(n, cls, alt) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="' + (alt || "") + '" draggable="false">'; }
  function phone() { return !(innerWidth >= 1000 && innerHeight >= 560); } // 和 cheaty.css 的 @media 一致

  // ── 規則資料（只讀，不改）──
  function TT() { return window.MK_TT || {}; }
  function fIdx(F) { return FIGHTERS.indexOf(F.n); }
  function ab(F) { var X = (TT().CM_FIGHTERS || [])[fIdx(F)]; return (X && X.ab) || ""; } // undead：加減相反；ghost：不受翻開的直接法術影響
  function abShort(F) { return ab(F) === "undead" ? "加減相反" : ab(F) === "ghost" ? "直接無效" : ""; }
  function abText(F) { return ab(F) === "undead" ? "身上法術的加減相反" : ab(F) === "ghost" ? "不受直接法術影響" : ""; }
  function sp(P, k) { return P.spells[k] || {}; }
  function sname(P, k) { return String(sp(P, k).n || "").replace(/（禁忌）$/, ""); }
  function eff(P, k) { var s = sp(P, k); return s.guard ? "扣分無效" : s.dispel ? "棄翻開的牌" : s.draw ? "抽取 " + s.draw + " 張牌" : "力量 " + (s.v > 0 ? "+" : "−") + Math.abs(s.v); }
  function sign(v) { return v > 0 ? "+" + v : v < 0 ? "−" + Math.abs(v) : "0"; }
  function judge(P) { return P.judge || {}; }
  function rolled(P) { return (P.step === "show" || P.step === "over") && P.result ? P.result : null; } // 結算後：上限和判決以實際結果為準（喝醉的矮人擲過骰了）
  function dwarf(P) { return judge(P).j === "random" && !rolled(P); }
  function limText(P, short) { return rolled(P) ? String(rolled(P).lim) : dwarf(P) ? (short ? "4～10" : "擲骰 4～10") : String(judge(P).lim); }
  function verdict(P, short) { var j = rolled(P) ? rolled(P).j : judge(P).j; return j === "random" ? (short ? "擲骰決定" : "最後擲骰決定") : j === "eject" ? (short ? "超過出場" : "超過就判出場") : (short ? "超過驅散" : "超過就驅散法術"); }
  function banText(P) { var b = judge(P).ban; return b === "forbidden" ? "禁止禁忌法術" : b === "direct" ? "禁止直接法術" : b === "support" ? "禁止輔助法術" : ""; }

  // ── 一隻鬥士：只用我看得到的牌算 ──
  function calc(P, F, extra) {
    var list = F.spells.filter(function (x) { return x.k; }).map(function (x) { return x.k; });
    if (extra) list = list.concat([extra]);
    var guard = list.some(function (k) { return sp(P, k).guard; }), un = ab(F) === "undead", p = F.p, m = 0;
    list.forEach(function (k) { var v = sp(P, k).v || 0; if (un) v = -v; if (guard && v < 0) v = 0; p += v; m += sp(P, k).m || 0; });
    return { pow: p, mana: m, hid: F.spells.filter(function (x) { return !x.k; }).length };
  }
  function over(P, m) { var J = judge(P); return dwarf(P) ? (m > 10 ? 2 : m >= 5 ? 1 : 0) : m > J.lim ? 2 : m >= J.lim - 1 ? 1 : 0; } // 0 安全、1 接近上限、2 超過
  function payFor(pr, n) { return n === 1 ? pr * 2 : n === 2 ? pr : Math.ceil(pr / 2); } // 押 1 隻 2 倍、2 隻 1 倍、3 隻一半
  function gain(P, i) { var b = P.myBet || []; return b.indexOf(i) < 0 ? 0 : payFor(P.fighters[i].prize, b.length); }
  function inGame(P) { return P.order.indexOf(S().me) >= 0; }
  function betting(P) { return S().status === "playing" && P.step === "bet" && inGame(P) && !P.myBet; }
  function fnames(P, l) { return l.map(function (i) { return esc(P.fighters[i].n); }).join("、"); }

  // ── 這一手：選了什麼、可以對誰、按下去會發生什麼 ──
  function myTurn(P) { return S().status === "playing" && P.step === "cast" && P.turn === S().me; }
  function card(P) { return P.hand.filter(function (x) { return x.c === pick; })[0] || null; }
  function cs(P) { var c = card(P); return c ? sp(P, c.k) : null; }
  function why(P, i) { // 選了牌之後，這隻鬥士不能選的原因；可以選就回傳空字串
    var c = card(P), s = cs(P), F = P.fighters[i], h = calc(P, F).hid, all = F.spells.filter(function (x) { return !x.up; }).length;
    if (!c) return "-";
    if (detect) return h ? "" : all ? "蓋著的牌你都已查看" : "身上沒有蓋著的牌";
    if (s.t === "support") return "-";
    if (s.t === "direct" && !s.guard && ab(F) === "ghost") return F.n + "不受直接法術影響";
    return "";
  }
  function whyShort(P, i) { var w = why(P, i); return /直接法術/.test(w) ? "不受直接法術" : /已查看/.test(w) ? "都已查看" : /沒有蓋/.test(w) ? "沒有蓋牌" : w; }
  function ups(P) { var o = []; P.fighters.forEach(function (F, i) { F.spells.forEach(function (x) { if (x.up && x.k) o.push({ f: i, c: x.c, k: x.k }); }); }); return o; } // 場上翻開的法術（驅散的對象）
  function zapped(P) { return ups(P).filter(function (x) { return x.c === zap; })[0] || null; }
  function plan(P) {
    var c = card(P), s = cs(P), F = target >= 0 ? P.fighters[target] : null;
    if (!myTurn(P)) return { t: P.passed && P.passed[S().me] ? "你已結束施放" : "等待" + nm(P.turn) + "<wbr>施放" };
    if (detect) return !c ? { t: "請先選擇要棄置的牌" } : !F ? { t: "再選擇 1 隻鬥士查看" } : { go: 1, t: "棄置" + sname(P, c.k) + "，<wbr>查看" + F.n };
    if (!c) return { t: "請先選擇 1 張手牌" };
    if (s.draw) return { go: 1, t: "使用魔力湧泉，<wbr>抽取 " + s.draw + " 張牌" };
    if (s.dispel) { var z = zapped(P); return !ups(P).length ? { t: "場上沒有翻開的法術" } : !z ? { t: "再選擇 1 張翻開的法術" } : { go: 1, t: "驅散" + P.fighters[z.f].n + "<wbr>身上的" + sname(P, z.k) }; }
    if (!F) return { t: "再選擇 1 隻鬥士" };
    return { go: 1, t: (s.t === "direct" ? "把" + sname(P, c.k) + "翻開<wbr>放在" : "把" + sname(P, c.k) + "<wbr>蓋在") + F.n + "身上" };
  }

  // ── 倒數 ──
  function clock(end) { var s = Math.max(0, Math.ceil((end - U.now()) / 1000)); return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }
  function timer() { var s = S(); return s.timerEndsAt ? '<span class="tm' + (s.timerEndsAt - U.now() < 10500 ? " low" : "") + '" role="timer" aria-label="剩餘時間">' + ic("clock") + '<b data-cx-end="' + s.timerEndsAt + '">' + clock(s.timerEndsAt) + "</b></span>" : ""; }
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".cmx [data-cx-sec]").forEach(function (el) { var t = String(secs(+el.getAttribute("data-cx-sec"))); if (el.textContent !== t) el.textContent = t; });
    document.querySelectorAll(".cmx [data-cx-end]").forEach(function (el) { var end = +el.getAttribute("data-cx-end"), t = clock(end); if (el.textContent !== t) el.textContent = t; el.parentNode.classList.toggle("low", end - U.now() < 10500); });
  }, 250);

  // ── 小圖示（線條）──
  var IC = {
    clock: "M12 4.2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.4l3 1.8", menu: "M4 7h16M4 12h16M4 17h16", close: "M6 6l12 12M18 6L6 18", ok: "M4.5 12.5l5 5L19.5 7",
    eye: "M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6zM12 9.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z", lens: "M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l5 5", stop: "M7 7l10 10M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z", warn: "M12 4l9 15.5H3zM12 10v4.2M12 16.8v.4",
  };
  function ic(n) { return '<svg class="ci" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }

  // ── 上方：標題列 ──
  function phase(P) {
    var done = P.passed && P.passed[S().me];
    if (S().status === "ended" || (P.step === "show" && P.roundNo >= P.rounds)) return { t: "最後一輪結算" };
    if (P.step === "bet") return betting(P) ? { t: phone() ? "輪到我押注" : "押注：選擇 1～3 隻", my: 1 } : { t: inGame(P) ? "等待其他玩家押注" : "所有玩家押注中" };
    if (P.step === "show") return { t: "第 " + P.roundNo + " 輪結算" };
    return myTurn(P) ? { t: "輪到我施放", my: 1 } : { t: done ? "我已結束施放" : "輪到" + nm(P.turn) + "施放" };
  }
  function head(P, txt) {
    var f = txt ? { t: txt } : phase(P), my = f.my, now = f.t;
    return '<header class="hd"><h1>詐賭巫師</h1><i class="dm" aria-hidden="true"></i><span class="rd">' + (phone() ? "" : "第 ") + P.roundNo + "/" + P.rounds + ' 輪</span><p class="ph' + (my ? " my" : "") + '"><span>' + now + "</span></p>" + (txt ? "" : timer()) + '<button type="button" class="mb" id="cmxb-menu" data-a="x.sheet" data-v="menu" aria-label="選單">' + ic("menu") + "</button></header>";
  }
  // ── 裁判 ──
  function judgeBox(P) {
    var J = judge(P), i = JUDGES.indexOf(J.n), b = banText(P);
    return '<section class="jd" aria-label="本輪裁判"><span class="jp">' + (i >= 0 ? img("j-" + i, "", "") : "") + '</span><div class="jt"><b class="jn">' + esc(J.n || "") + '</b><span class="jl">魔力上限 <b>' + limText(P, true) + '</b></span><span class="tgs"><span class="tg ' + (J.j === "eject" ? "r" : "y") + '">' + verdict(P, phone()) + "</span>" + (b ? '<span class="tg r">' + (phone() ? b.replace("禁止", "禁用").replace("法術", "") : b) + "</span>" : "") + "</span></div></section>";
  }
  // ── 其他玩家 ──
  function seats(P) {
    var me = S().me, k = P.order.indexOf(me), ph = phone(), l = k < 0 ? P.order.slice() : (ph ? [me] : []).concat(P.order.slice(k + 1), P.order.slice(0, k));
    return '<section class="ops n' + l.length + '" aria-label="' + (ph ? "玩家" : "其他玩家") + '">' + l.map(function (id) {
      var bet = P.step === "bet", R = rolled(P), gn = R && R.gain ? R.gain[id] || 0 : 0, bd = bet && P.betDone.indexOf(id) >= 0, t = spoil(P);
      var tn = P.step === "cast" && P.turn === id, ps = P.step === "cast" && P.passed && P.passed[id], o = off(id), c = P.coins[id] || 0, h = P.counts[id] || 0, cc = t && gn ? late(String(c - gn), String(c), t) : String(c);
      var st = tn ? '<span class="tg y">' + (o ? o + "，等時間到" : "施放中") + "</span>" : ps ? '<span class="tg o">已結束</span>' : bet ? (bd ? '<span class="tg g">' + ic("ok") + "已押注</span>" : '<span class="tg o">' + (o || "押注中") + "</span>") : R ? (gn ? '<span class="tg y lt3" style="--d:' + t + 's">+' + gn + " 金</span>" : "") : o ? '<span class="tg o">' + o + "</span>" : "";
      var cls = "op" + (id === me ? " me1" : "") + (tn ? " on" : "") + (ps ? " pst" : "") + (o ? " off" : "") + (bd ? " bdn" : "");
      var say2 = tn ? "，施放中" : ps ? "，已結束施放" : bet ? (bd ? "，已押注" : "，押注中") : gn ? "，取得 " + gn + " 金" : o ? "，" + o : "";
      if (ph) return '<div class="' + cls + '" aria-label="' + nm(id) + "，" + c + " 金" + say2 + '"><b class="on1">' + nm(id) + "</b>" + (l.length <= 4 && !R ? '<span class="cn">' + img("o-coins") + "<b>" + c + "</b></span>" : "") + (ps ? '<span class="sx" aria-hidden="true">' + ic("stop") + "</span>" : bd ? '<span class="sx ok" aria-hidden="true">' + ic("ok") + "</span>" : gn ? '<b class="gn lt3" style="--d:' + t + 's">+' + gn + "</b>" : "") + "</div>";
      return '<div class="' + cls + '"><b class="on1">' + pav(id) + nm(id) + '</b><span class="cn" role="img" aria-label="' + c + ' 金">' + img("o-coins") + "<b>" + cc + '</b>金</span><span class="hcn" role="img" aria-label="手牌 ' + h + ' 張"><i class="bk" aria-hidden="true"></i><b>' + h + "</b>張</span>" + st + '<span class="fan" aria-hidden="true">' + new Array(Math.min(8, h) + 1).join("<i></i>") + "</span></div>";
    }).join("") + "</section>";
  }
  function late(a, b, t, cls) { return '<span class="lt2' + (cls ? " " + cls : "") + '"><span class="l0" style="--d:' + t + 's">' + a + '</span><span class="l1" style="--d:' + t + 's">' + b + "</span></span>"; } // 先顯示 a，t 秒後換成 b
  function spoil(P) { return rolled(P) ? (TW + 0.4).toFixed(2) : ""; } // 結算時，翻完牌才公布的時間
  function event(P) {
    var L = P.last, t = spoil(P);
    if (t && L) return '<p class="ev" aria-live="polite" id="cmxe-' + L.seq + '"><span class="el">最近</span><span class="et">' + late("第 " + P.roundNo + " 輪開牌", say(L.text), t) + "</span></p>";
    return '<p class="ev" aria-live="polite"' + (L ? ' id="cmxe-' + L.seq + '"' : "") + '><span class="el">最近</span><span class="et">' + (L ? say(L.text) : "第 " + P.roundNo + " 輪開始") + "</span></p>"; }

  // ── 鬥士 ──
  function chip(P, x, i, j, can) { // 一張看得到的法術：翻開的、我蓋的、偵測看到的
    var k = x.k, s = sp(P, k), cls = "sc" + (x.up ? " fup" : x.mine ? " mine" : " seen") + (can ? " can" : "") + (zap === x.c ? " on" : ""), lab = sname(P, k) + "・" + (x.up ? "翻開" : x.mine ? "我蓋的" : "偵測看到的") + "・" + eff(P, k);
    var body = img("s-" + k) + (x.up ? "" : x.mine ? '<i class="bd bme">我</i>' : '<i class="bd bey">' + ic("eye") + "</i>");
    return can ? '<button type="button" class="zb' + (zap === x.c ? " on" : "") + '" id="cmxz-' + x.c + '" data-a="x.zap" data-v="' + x.c + '" aria-pressed="' + (zap === x.c) + '" aria-label="驅散' + esc(P.fighters[i].n) + "身上的" + lab + '" title="' + lab + '"><span class="' + cls + '">' + body + "</span></button>" : '<span class="' + cls + '" id="cmxc-' + x.c + '" role="img" aria-label="' + lab + '" title="' + lab + '">' + body + "</span>";
  }
  function fighter(P, i) {
    var F = P.fighters[i], fi = fIdx(F), r = calc(P, F), ph = phone(), my = myTurn(P), c = my ? card(P) : null, s = c && cs(P), w = my ? why(P, i) : "-", pickable = my && c && !w, on = pickable && target === i, dim = my && c && w && w !== "-";
    var lookable = my && !c && !detect, zapMode = my && s && s.dispel && !detect, hasUp = F.spells.some(function (x) { return x.up; });
    var g = gain(P, i), mw = over(P, r.mana), known = F.spells.filter(function (x) { return x.k; });
    var stt = on ? '<span class="tg g">' + ic("ok") + (detect ? "要查看" : "目標") + "</span>" : pickable ? '<span class="tg y">' + (detect ? "可以查看" : "可以施放") + "</span>" : dim ? '<span class="tg n">' + esc(ph ? whyShort(P, i) : w) + "</span>" : zapMode && hasUp ? '<span class="tg y">' + (ph ? "選擇法術" : "選擇翻開的法術") + "</span>" : "";
    var lo = ph && on; // 手機版：可以選的只發亮（說明列會寫），選好的在名牌角落打勾；不能選的原因蓋在變暗的鬥士上
    if (ph && on) stt = '<span class="tg g" aria-hidden="true">' + ic("ok") + "</span>";
    var art = '<span class="fa">' + (fi >= 0 ? img("f-" + fi, "", "") : "") + (g ? '<span class="bet">' + img("o-coin") + "<b>" + (ph ? "得 " : "押中得 ") + g + "</b></span>" : ph ? '<span class="bet pz2">賞 <b>' + F.prize + "</b></span>" : "") + (ph && abText(F) ? '<span class="ab2">' + abShort(F) + "</span>" : "") + (ph && dim ? '<span class="st2">' + stt + "</span>" : "") + "</span>";
    var plate = '<span class="np">' + (lo ? '<span class="st3">' + stt + "</span>" : "") + '<span class="nl"><b class="fn">' + esc(F.n) + '</b><span class="pv" aria-label="看得到的力量 ' + r.pow + '">力' + (ph ? "" : " ") + "<b>" + r.pow + '</b></span>' + (ph ? "" : '<span class="pz" aria-label="獎金 ' + F.prize + '">賞 <b>' + F.prize + "</b></span>") + "</span>" +
      '<span class="mn m' + mw + '">' + (mw ? ic("warn") : "") + (ph ? "魔力<b>" : "魔力 <b>") + r.mana + (r.hid ? "+?" : "") + '</b><span class="lm">' + (ph ? "/" : "／上限 ") + limText(P, true) + "</span></span>" + (abText(F) && !ph ? '<span class="ab">' + abText(F) + "</span>" : "") + "</span>";
    var chips = '<span class="sps' + (known.length + (r.hid ? 1 : 0) > 2 ? " tt" : "") + '" style="--n:' + (known.length + (r.hid ? 1 : 0)) + '">' + known.map(function (x, j) { return chip(P, x, i, j, zapMode && x.up); }).join("") + (r.hid ? '<span class="sh" id="cmxk-' + i + "-" + r.hid + '" role="img" aria-label="還有 ' + r.hid + ' 張蓋著，看不到">' + img("o-back") + "<b>×" + r.hid + "</b></span>" : "") + (!known.length && !r.hid ? '<span class="no">沒有法術</span>' : "") + "</span>";
    var cls = "fx" + (pickable ? " can" : "") + (on ? " on" : "") + (dim ? " dim" : "") + (look === i && lookable ? " lk" : "") + (g ? " bt" : "") + (zapMode && !hasUp ? " dim" : "");
    var lab = F.n + "，看得到的力量 " + r.pow + (r.hid ? "，還有 " + r.hid + " 張蓋著" : "") + "，魔力 " + r.mana + (r.hid ? " 以上" : "") + "，上限 " + limText(P);
    var inner = (ph ? "" : '<span class="st1">' + stt + "</span>") + art + plate;
    if (pickable || lookable) return '<div class="fw" style="--i:' + i + '"><button type="button" class="' + cls + '" id="cmxf-' + i + '" data-a="x.' + (pickable ? "f" : "look") + '" data-v="' + i + '" aria-pressed="' + (pickable ? on : look === i) + '" aria-label="' + esc(lab) + '">' + inner + "</button>" + chips + "</div>";
    return '<div class="fw" style="--i:' + i + '"><div class="' + cls + '" id="cmxf-' + i + '" aria-label="' + esc(lab) + '">' + inner + "</div>" + chips + "</div>";
  }
  function betFighter(P, i) { // 押注：點鬥士選 1～3 隻，押中能拿多少直接寫在鬥士上
    var F = P.fighters[i], fi = fIdx(F), ph = phone(), can = betting(P), sel = can ? bets : (P.myBet || []), on = sel.indexOf(i) >= 0, full = can && !on && bets.length >= 3, g = on ? payFor(F.prize, sel.length) : 0;
    var stt = on ? '<span class="tg g">' + ic("ok") + (can ? "要押" : "我押了") + "</span>" : full ? '<span class="tg n">最多押 3 隻</span>' : "";
    var art = '<span class="fa">' + (fi >= 0 ? img("f-" + fi) : "") + (g ? '<span class="bet">' + img("o-coin") + "<b>" + (ph ? "得 " : "押中得 ") + g + "</b></span>" : ph ? '<span class="bet pz2">賞 <b>' + F.prize + "</b></span>" : "") + (ph && abText(F) ? '<span class="ab2">' + abShort(F) + "</span>" : "") + "</span>";
    var plate = '<span class="np">' + (ph && on ? '<span class="st3"><span class="tg g" aria-hidden="true">' + ic("ok") + "</span></span>" : "") + '<span class="nl"><b class="fn">' + esc(F.n) + '</b><span class="pv">力' + (ph ? "" : " ") + "<b>" + F.p + "</b></span>" + (ph ? "" : '<span class="pz">賞 <b>' + F.prize + "</b></span>") + "</span>" + (abText(F) && !ph ? '<span class="ab">' + abText(F) + "</span>" : "") + "</span>";
    var cls = "fx bt0" + (can ? " pk" : "") + (on ? " on" : "") + (full ? " dim" : "");
    var lab = F.n + "，力量 " + F.p + "，獎金 " + F.prize + (on ? "，押中可得 " + g + " 枚" : "") + (abText(F) ? "，" + abText(F) : "");
    var inner = (ph ? "" : '<span class="st1">' + stt + "</span>") + art + plate;
    if (can) return '<div class="fw" style="--i:' + i + '"><button type="button" class="' + cls + '" id="cmxf-' + i + '" data-a="x.bet" data-v="' + i + '" aria-pressed="' + on + '" aria-label="' + esc(lab) + '">' + inner + "</button></div>";
    return '<div class="fw" style="--i:' + i + '"><div class="' + cls + '" id="cmxf-' + i + '" aria-label="' + esc(lab) + '">' + inner + "</div></div>";
  }
  var T0 = 0.5, TF = 1.1, TW = T0 + TF * 5 + 0.3; // 結算的節奏（秒）：每隻鬥士間隔 TF 開始翻牌，全部翻完 TW 秒時公布獲勝，接著公布押注
  function showFighter(P, i) { // 結算：一隻一隻翻開法術、算出魔力和力量，標出被驅散、判出場和獲勝
    var F = P.fighters[i], fi = fIdx(F), ph = phone(), R = P.result, row = R.rows[i] || { spells: [], mana: 0, power: F.p }, win = R.winner === i, act = row.act, rk = P.roundNo, t0 = T0 + i * TF, me = S().me, n = row.spells.length, g = gain(P, i);
    var d = function (t) { return ' style="--d:' + t.toFixed(2) + 's"'; };
    var stamp = act === "eject" ? '<span class="sm ej" id="cmxm-' + rk + "-" + i + '"' + d(t0 + 0.9) + ">判出場</span>" : act === "dispel" ? '<span class="sm dp" id="cmxm-' + rk + "-" + i + '"' + d(t0 + 0.9) + ">被驅散</span>" : win ? '<span class="sm wn" id="cmxm-' + rk + "-" + i + '"' + d(TW) + ">" + img("o-coins") + "獲勝</span>" : "";
    var art = '<span class="fa' + (act === "eject" ? " ej" : "") + (win ? " wn" : "") + '" id="cmxa-' + rk + "-" + i + '"' + d(act === "eject" ? t0 + 0.9 : TW) + ">" + (fi >= 0 ? img("f-" + fi) : "") + stamp + (g ? '<span class="bet">' + img("o-coin") + "<b>" + (ph ? "得 " : "押中得 ") + g + "</b></span>" : ph ? '<span class="bet pz2">賞 <b>' + F.prize + "</b></span>" : "") + "</span>";
    var ov = row.mana > R.lim;
    var plate = '<span class="np"><span class="nl"><b class="fn">' + esc(F.n) + '</b><span class="pv rq" id="cmxq-' + rk + "-" + i + '"' + d(t0 + 0.6) + ">力" + (ph ? "" : " ") + "<b>" + row.power + "</b></span>" + (ph ? "" : '<span class="pz">賞 <b>' + F.prize + "</b></span>") + "</span>" +
      '<span class="mn rq' + (ov ? " m2" : "") + '" id="cmxn-' + rk + "-" + i + '"' + d(t0 + 0.6) + ">" + (ph ? "魔力<b>" : "魔力 <b>") + row.mana + '</b><span class="lm">' + (ph ? "/" : "／上限 ") + R.lim + "</span></span>" + (abText(F) && !ph ? '<span class="ab">' + abText(F) + "</span>" : "") + "</span>";
    var chips = '<span class="sps' + (n > 2 ? " tt" : "") + '" style="--n:' + n + '">' + row.spells.map(function (x, j) { var mine = x.by === me, lab = sname(P, x.k) + "・" + eff(P, x.k) + (mine ? "・我施放的" : "・" + nm(x.by) + "施放的") + (act === "dispel" ? "・被驅散" : ""); return '<span class="sc fup rv' + (mine ? " mine" : "") + (act === "dispel" ? " gone" : "") + '" id="cmxr-' + rk + "-" + i + "-" + j + '"' + d(t0 + j * 0.15) + ' role="img" aria-label="' + esc(lab) + '" title="' + esc(lab) + '">' + img("s-" + x.k) + (mine ? '<i class="bd bme">我</i>' : "") + "</span>"; }).join("") + (n ? "" : '<span class="no">沒有法術</span>') + "</span>";
    var lab = F.n + "，最後力量 " + row.power + "，魔力 " + row.mana + "，上限 " + R.lim + (act === "eject" ? "，判出場" : act === "dispel" ? "，法術被驅散" : "") + (win ? "，獲勝" : "");
    return '<div class="fw" style="--i:' + i + '"><div class="fx sw' + (win ? " wn" : "") + (act ? " " + act : "") + '" id="cmxf-' + i + '" aria-label="' + esc(lab) + '">' + art + plate + "</div>" + chips + "</div>";
  }
  function arena(P) { var f = P.step === "bet" ? betFighter : rolled(P) ? showFighter : fighter; return '<main class="ar"><div class="fs" role="group" aria-label="五隻鬥士">' + P.fighters.map(function (F, i) { return f(P, i); }).join("") + "</div></main>"; }

  // ── 中間的說明列：現在該做什麼、按下去會怎樣 ──
  function detail(P, i, extra) {
    var F = P.fighters[i], a = calc(P, F), b = extra ? calc(P, F, extra) : a, J = judge(P), h = a.hid && !phone() ? "（還有 " + a.hid + " 張蓋著看不到）" : "";
    var q = a.hid ? "+?" : "", t = "<b>" + esc(F.n) + "</b>：" + (extra && phone() ? "力量 " + a.pow + "→<b>" + b.pow + "</b>，魔力 <b>" + b.mana + q + "</b>／上限 " + limText(P, true) : extra ? "力量 " + a.pow + " → <b>" + b.pow + "</b>，魔力" + (a.hid ? "至少 " : " ") + a.mana + " → <b>" + b.mana + "</b>／上限 " + limText(P) : "看得到的力量 " + a.pow + "（基礎 " + F.p + "）、獎金 " + F.prize + "，魔力" + (a.hid ? "至少 " : " ") + a.mana + "／上限 " + limText(P)) + h;
    var w = over(P, b.mana);
    if (w && phone()) return t.replace(/魔力 (<b>.*)$/, '<em class="w' + w + '" title="' + (w === 2 ? "會超過上限" : "接近上限") + '">' + ic("warn") + "魔力 $1</em>");
    if (w === 2) t += '<em class="w2">' + ic("warn") + (dwarf(P) ? "魔力超過 10，一定會被裁判處罰" : "超過上限，" + (J.j === "eject" ? F.n + "會被判出場" : "身上的法術會全部被驅散")) + "</em>";
    else if (w === 1) t += '<em class="w1">' + ic("warn") + (dwarf(P) ? "上限最後才擲骰，可能會超過" : "接近上限") + "</em>";
    if (abText(F) && !extra) t += "。" + (ab(F) === "undead" ? "骷髏兵身上法術的加減相反" : "幽靈不受翻開的直接法術影響");
    return t;
  }
  function hintPhone(P) { // 手機版：說明盡量一行，細節點鬥士再看
    var my = myTurn(P), c = my ? card(P) : null, s = c && cs(P), z;
    if (!my) return P.order.indexOf(S().me) < 0 ? "你正在觀戰。" : P.passed && P.passed[S().me] ? "你已結束施放，等待其他玩家施放完畢。" : "輪到" + nm(P.turn) + "施放，可以先規劃下一步。";
    if (detect) return !c ? "<b>偵測</b>：請先選擇要棄置的牌（禁用的牌也可以）" : target < 0 ? "再選擇 1 隻發亮的鬥士，查看的牌只有你看得到" : "棄置" + sname(P, c.k) + "，查看" + esc(P.fighters[target].n) + "蓋著的 " + calc(P, P.fighters[target]).hid + " 張牌";
    if (!c) return look >= 0 ? detail(P, look) : "點選手牌施放法術，或點選「偵測魔法」查看蓋牌";
    if (s.draw) return "<b>魔力湧泉</b>：立即抽取 " + s.draw + " 張牌，本回合結束";
    if (s.dispel) return !ups(P).length ? "場上沒有翻開的法術，目前無法驅散" : !(z = zapped(P)) ? "<b>驅散</b>：選擇 1 張發亮的翻開法術" : "驅散" + esc(P.fighters[z.f].n) + "的" + sname(P, z.k) + "：" + detailLess(P, z).replace(" → ", "→").replace(/，.*/, "");
    if (target < 0) return "<b>" + sname(P, c.k) + "</b>：" + (s.t === "direct" ? "翻開放" : "蓋著放") + "，" + eff(P, c.k) + "，選擇發亮的鬥士";
    return detail(P, target, c.k);
  }
  function hintBet(P) {
    var ph = phone();
    if (!inGame(P)) return "所有玩家正在秘密押注。";
    if (P.myBet) return "我押了" + fnames(P, P.myBet) + "，等待其他玩家押注（已押注 " + P.betDone.length + "／" + P.order.length + " 人）";
    if (!bets.length) return ph ? "押 1 隻得 2 倍、2 隻得 1 倍、3 隻得一半" : "押 1 隻得 2 倍獎金、押 2 隻得 1 倍、押 3 隻得一半。時間到仍未押注時，系統會隨機押注 1 隻。";
    if (ph) return "押中可得：" + bets.map(function (i) { return esc(P.fighters[i].n) + " <b>" + payFor(P.fighters[i].prize, bets.length) + "</b>"; }).join("、") + " 枚";
    return bets.map(function (i) { return "押中" + esc(P.fighters[i].n) + "可得 <b>" + payFor(P.fighters[i].prize, bets.length) + "</b> 枚"; }).join("、") + "。押注後無法更改。";
  }
  function hintShow(P) { // 先說正在翻牌，全部翻完才公布誰贏
    var R = P.result, w = R.winner, end = S().status === "ended" || P.roundNo >= P.rounds, ph = phone();
    var txt = w === null ? "所有鬥士皆被判出場，本輪無人獲得獎金" : "<b>" + esc(P.fighters[w].n) + "</b>獲勝，最後力量 " + R.rows[w].power + (ph ? "" : "，押中的玩家取得獎金");
    var next = end ? "" : "，<b data-cx-sec=\"" + S().timerEndsAt + '">' + secs(S().timerEndsAt) + "</b> 秒後" + (P.roundNo < P.rounds ? "第 " + (P.roundNo + 1) + " 輪" : "結束");
    var rk = P.roundNo;
    return '<span class="h1" id="cmxt-' + rk + '" style="--d:' + TW.toFixed(2) + 's">逐一翻開法術…</span><span class="h2" id="cmxu-' + rk + '" style="--d:' + TW.toFixed(2) + 's">' + txt + next + "</span>";
  }
  function hint(P) {
    var my = myTurn(P), c = my ? card(P) : null, s = c && cs(P), t;
    if (P.step === "bet") return '<p class="ht" aria-live="polite">' + hintBet(P) + "</p>";
    if (rolled(P)) return '<p class="ht hs" aria-live="polite">' + hintShow(P) + "</p>";
    if (phone()) return '<p class="ht" aria-live="polite">' + hintPhone(P) + "</p>";
    if (!my) t = P.order.indexOf(S().me) < 0 ? "你正在觀戰。" : P.passed && P.passed[S().me] ? "你已結束施放，其他玩家施放完畢後即結算。" : "輪到" + nm(P.turn) + "施放，你可以先規劃下一步。";
    else if (detect) t = !c ? "<b>偵測魔法</b>：請先選擇要棄置的牌（被禁用的牌也可以棄置）。" : target < 0 ? "再選擇 1 隻亮起來的鬥士，查看牠身上蓋著的牌，只有你看得到。" : "棄置<b>" + sname(P, c.k) + "</b>，查看" + esc(P.fighters[target].n) + "身上蓋著的 " + calc(P, P.fighters[target]).hid + " 張牌。";
    else if (!c) t = look >= 0 ? detail(P, look) : "點選 1 張手牌施放法術；也可以點選「偵測魔法」，棄置 1 張牌查看鬥士身上蓋著的牌。";
    else if (s.draw) t = "<b>魔力湧泉</b>：立即抽取 " + s.draw + " 張牌，本回合隨即結束。";
    else if (s.dispel) { var z = zapped(P); t = !ups(P).length ? "<b>驅散</b>：場上沒有翻開的法術，目前無法使用。" : !z ? "<b>驅散</b>：選擇 1 張亮起來的翻開法術並棄置。" : "驅散" + esc(P.fighters[z.f].n) + "身上的<b>" + sname(P, z.k) + "</b>：" + detailLess(P, z); }
    else if (target < 0) { var gh = P.fighters.map(function (F, i) { return why(P, i); }).filter(function (w) { return w && w !== "-"; })[0]; t = "<b>" + sname(P, c.k) + "</b>・" + (s.t === "direct" ? "翻開放" : "蓋著放") + "・魔力 " + s.m + "・" + eff(P, c.k) + "。選擇 1 隻亮起來的鬥士" + (gh ? "（" + esc(gh) + "）" : "") + "。"; }
    else t = detail(P, target, c.k);
    return '<p class="ht" aria-live="polite">' + t + "</p>";
  }
  function detailLess(P, z) { // 驅散後的力量
    var F = P.fighters[z.f], a = calc(P, F), keep = F.spells.filter(function (x) { return x.k && x.c !== z.c; }).map(function (x) { return x.k; });
    var guard = keep.some(function (k) { return sp(P, k).guard; }), un = ab(F) === "undead", p = F.p; keep.forEach(function (k) { var v = sp(P, k).v || 0; if (un) v = -v; if (guard && v < 0) v = 0; p += v; });
    return "力量 " + a.pow + " → <b>" + p + "</b>，魔力少 " + (sp(P, z.k).m || 0) + "。";
  }

  // ── 下方：我、手牌、按鈕 ──
  function meBox(P) {
    var me = S().me, b = P.myBet || [];
    return '<section class="me" aria-label="我"><span class="cav" aria-hidden="true">' + pim(me) + '</span><b class="mt">我</b><span class="cn">' + img("o-coins") + "<b>" + (P.coins[me] || 0) + "</b>金</span>" + (b.length ? '<span class="mb2">押 ' + b.length + " 隻・" + (b.length === 1 ? "獎金 ×2" : b.length === 2 ? "獎金 ×1" : "獎金 ÷2") + "</span>" : "") + "</section>";
  }
  function handCard(P, x, my) {
    var s = sp(P, x.k), on = pick === x.c, can = my && (detect || x.ok), ban = !x.ok, tag = can ? "button" : "div";
    var cls = "hcd t-" + s.t + (on ? " on" : "") + (ban ? " ban" : "") + (s.forbidden ? " fb" : "") + (detect && on ? " dt" : "");
    var lab = sname(P, x.k) + "，" + TYPE[s.t] + "，魔力 " + s.m + "，" + eff(P, x.k) + (ban ? "，裁判禁用" : "") + (s.forbidden ? "，禁忌法術" : "");
    return "<" + tag + (can ? ' type="button" data-a="x.card" data-v="' + x.c + '" aria-pressed="' + on + '"' : "") + ' class="' + cls + '" id="cmxh-' + x.c + '" aria-label="' + lab + '">' +
      '<span class="hn"><b>' + sname(P, x.k) + "</b>" + (s.forbidden ? '<i class="fbt">禁忌</i>' : "") + '</span><span class="hr"><span class="hi">' + img("s-" + x.k) + (ban && !phone() ? '<span class="stp" aria-hidden="true">裁判禁用</span>' : "") + (phone() ? '<i class="gm" aria-hidden="true">' + s.m + "</i>" : "") + '</span><span class="hm"><span class="ty">' + TYPE[s.t] + "</span>" + (phone() ? "" : '<span class="mp">魔力 <b>' + s.m + "</b></span>") + "</span></span>" + (ban && phone() ? '<span class="he bn">裁判禁用</span>' : '<span class="he ' + (s.v > 0 ? "pos" : s.v < 0 ? "neg" : "") + '">' + eff(P, x.k) + "</span>") +
      (on && !phone() ? '<span class="rb">' + (detect ? "要棄置" : "要施放") + "</span>" : "") + "</" + tag + ">";
  }
  function hand(P) {
    var my = myTurn(P), l = P.hand.slice().sort(function (a, b) { return ORDER.indexOf(a.k) - ORDER.indexOf(b.k) || a.c - b.c; });
    if (P.order.indexOf(S().me) < 0) return '<section class="hd2 gone"><p>你正在觀戰，無法進行操作。</p></section>';
    if (!l.length) return '<section class="hd2 gone"><p>手上沒有牌。</p></section>';
    return '<section class="hd2 k' + l.length + '" role="group" aria-label="我的手牌 ' + l.length + ' 張">' + l.map(function (x) { return handCard(P, x, my); }).join("") + "</section>";
  }
  function betActions(P) {
    var can = betting(P), lk = sent && sent === key;
    var go = '<button type="button" class="go" id="cmxb-go" data-a="x.betgo"' + (can && bets.length && !lk ? "" : " disabled") + "><span>" + (lk ? "送出中…" : !inGame(P) ? "所有玩家押注中" : P.myBet ? "已押注，等待其他玩家" : bets.length ? "押注" + fnames(P, bets).replace(/、/g, "、<wbr>") : "請先選擇 1～3 隻鬥士") + "</span></button>";
    var clr = '<button type="button" class="bt2 gd" id="cmxb-clr" data-a="x.betclr"' + (can && bets.length && !lk ? "" : " disabled") + "><span>重新選擇</span></button>";
    return '<section class="acs ab3">' + go + '<div class="b2 one">' + clr + "</div></section>";
  }
  // 結算：每個人押了什麼、拿到多少（翻完牌才出現）
  function results(P) {
    var R = P.result, me = S().me, end = S().status === "ended", rk = P.roundNo, ph = phone();
    return '<p class="rwait" id="cmxw-' + rk + '" style="--d:' + TW.toFixed(2) + 's">開牌後公布所有玩家的押注與獎金</p><section class="rsl n' + P.order.length + '" aria-label="押注結果">' + P.order.map(function (id, k) {
      var b = (R.bets && R.bets[id]) || [], g = (R.gain && R.gain[id]) || 0, t = (TW + 0.5 + k * 0.12).toFixed(2);
      return '<div class="rp' + (id === me ? " me1" : "") + (g ? " gw" : "") + '" id="cmxs-' + rk + "-" + k + '" style="--d:' + t + 's"><b class="on1">' + pav(id) + nm(id) + '</b><span class="rb2">' + (b.length ? (ph ? "" : "押 ") + fnames(P, b) : "未押注") + '</span><span class="rg">' + (g ? '<i class="fly" style="--d:' + (+t + 0.3).toFixed(2) + 's">' + img("o-coin") + "</i>+" + g : "未得獎") + '</span><span class="rt">共 <b>' + (P.coins[id] || 0) + "</b> 金</span></div>";
    }).join("") + "</section>" + (end ? '<section class="acs ab3"><button type="button" class="go" id="cmxb-rank" data-a="x.rank"><span>查看最終排名</span></button></section>' : "");
  }
  function actions(P) {
    if (P.step === "bet") return betActions(P);
    var my = myTurn(P), p = plan(P), lk = sent && sent === key;
    var go = '<button type="button" class="go" id="cmxb-go" data-a="x.go"' + (my && p.go && !lk ? "" : " disabled") + "><span>" + (lk ? "送出中…" : p.t) + "</span></button>";
    var dt = '<button type="button" class="bt2 gd' + (detect ? " on" : "") + '" id="cmxb-dt" data-a="x.detect"' + (my && !lk ? "" : " disabled") + ' aria-pressed="' + detect + '">' + ic("lens") + "<span>" + (detect ? "取消" : "偵測魔法") + "</span></button>";
    var ps = '<button type="button" class="bt2 rd2' + (quit > Date.now() ? " on" : "") + '" id="cmxb-pass" data-a="x.pass"' + (my && !lk ? "" : " disabled") + ">" + ic("stop") + "<span>" + (quit > Date.now() ? "再按一次確認" : "結束施放") + "</span></button>";
    return '<section class="acs">' + go + '<div class="b2">' + dt + ps + "</div></section>";
  }

  // ── 整頁：押注、施法、結算共用同一個版面 ──
  function page(P) {
    var ph = phone(), R = rolled(P), st = R ? "s-show" : "s-" + P.step;
    return '<div class="cmx cxa ' + (ph ? "ph" : "dk") + " " + st + (S().status === "ended" ? " s-end" : "") + (myTurn(P) ? " my" : "") + (detect ? " dtm" : "") + " n" + P.order.length + '" style="--tw:' + TW.toFixed(2) + 's"><div class="bg" aria-hidden="true"></div>' + head(P) +
      '<div class="tp">' + judgeBox(P) + seats(P) + "</div>" + event(P) + arena(P) + hint(P) +
      '<footer class="ft' + (R ? " fr" : "") + '">' + (R ? results(P) : meBox(P) + hand(P) + actions(P)) + "</footer></div>";
  }

  // ── 每輪開始：介紹這一輪的裁判（幾秒後自己關掉，也可以直接按開始押注）──
  function judgeIntro(P) {
    if (P.step !== "bet" || S().status !== "playing" || seenRnd === P.roundNo) return "";
    if (!jiT) { var r = P.roundNo; jiT = setTimeout(function () { jiT = 0; if (seenRnd !== r) { seenRnd = r; U.render(); } }, 6500); }
    var J = judge(P), i = JUDGES.indexOf(J.n), b = banText(P);
    return '<div class="cmx cxj ' + (phone() ? "ph" : "dk") + '"><button type="button" class="ve" tabindex="-1" data-a="x.jok" aria-label="關閉"></button><div class="jcard" role="dialog" aria-modal="true" aria-labelledby="cmxjt"><p class="jr">第 ' + P.roundNo + "／" + P.rounds + ' 輪的裁判</p><span class="jbig">' + (i >= 0 ? img("j-" + i) : "") + '</span><h2 class="jnm" id="cmxjt" tabindex="-1">' + esc(J.n || "") + '</h2><p class="jlim">魔力上限 <b>' + limText(P) + '</b></p><p class="tgs"><span class="tg ' + (J.j === "eject" ? "r" : "y") + '">' + verdict(P) + "</span>" + (b ? '<span class="tg r">' + b + "</span>" : "") + "</p>" + (J.d && J.d !== b ? '<p class="jd2">' + esc(J.d) + "</p>" : "") + '<button type="button" class="go" id="cmxb-jok" data-a="x.jok"><span>開始押注</span></button></div></div>';
  }

  // ── 最後排名 ──
  function rankView(P) {
    var s = S(), host = s.hostId === s.me, ph = phone(), ids = P.order.slice().sort(function (a, b) { return (P.coins[b] || 0) - (P.coins[a] || 0); }), top = P.coins[ids[0]] || 0, win = ids.filter(function (id) { return (P.coins[id] || 0) === top; });
    var h = win.length > 1 ? win.map(nm).join("、") + "並列第一！" : win[0] === s.me ? "我獲勝" : nm(win[0]) + "獲勝";
    var li = ids.map(function (id) { var pl = 1 + ids.filter(function (x) { return (P.coins[x] || 0) > (P.coins[id] || 0); }).length; return '<li class="' + (pl === 1 ? "fst" : "") + (id === s.me ? " me1" : "") + '"><b class="plc">' + pl + "</b>" + pav(id) + '<b class="on1">' + nick(id) + (id === s.me ? "（我）" : "") + '</b><span class="cn">' + img("o-coins") + "<b>" + (P.coins[id] || 0) + "</b>金</span></li>"; }).join("");
    return '<div class="cmx cxa rk ' + (ph ? "ph" : "dk") + '"><div class="bg" aria-hidden="true"></div>' + head(P, "最終排名") + '<main class="rkm n' + ids.length + '"><section class="rkh"><span class="rkc" aria-hidden="true">' + img("t-trophy") + '</span><h2 class="rkt">' + h + '</h2><p class="su">' + P.rounds + " 輪結束後，金幣最多的玩家獲勝</p></section>" +
      '<ol class="rks n' + ids.length + '">' + li + "</ol>" + (host ? '<div class="bs"><button type="button" class="go" id="cmxf-again" data-a="again"><span>再玩一局</span></button><button type="button" class="bt2 gd" id="cmxf-room" data-a="restart"><span>返回房間</span></button></div>' : '<p class="wt1">等待房主選擇</p>') +
      (P.result ? '<button type="button" class="lk1" id="cmxb-last" data-a="x.last">查看最後一輪的結果</button>' : "") + "</main></div>";
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, rd = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).cheaty || {}, ph = phone();
    var L = I.load || {}, li = s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0, o = p.connected === false, ld = !o && L[p.id] != null && L[p.id] < 100; return '<li class="' + (ok ? "ok" : "") + (o ? " off" : "") + '">' + pav(p.id) + (ok ? ic("ok") : "") + "<span>" + (p.id === s.me ? "我" : esc(cut(p.name))) + "</span>" + (o ? "<small>離線</small>" : ld ? "<small>載入 " + L[p.id] + "%</small>" : "") + "</li>"; }).join("");
    return '<div class="cmx cxa in ' + (ph ? "ph" : "dk") + '"><div class="bg" aria-hidden="true"></div><main class="im"><h1 class="ttl">詐賭巫師</h1><p class="su">' + esc(R.intro || "押注鬥士，再暗中施放法術協助牠獲勝，同時避免被裁判察覺。") + '</p><div class="tri" aria-hidden="true"><span class="t1">' + img("f-0") + '</span><span class="t2">' + img("j-2") + '</span><span class="t3">' + img("f-9") + "</span></div>" +
      '<ul class="rd1 n' + s.players.length + '" aria-label="已準備的玩家">' + li + '</ul><button type="button" class="go" id="cmxn-go" data-a="introReady"' + (rd ? " disabled" : "") + "><span>" + (rd ? "等待其他玩家" : "準備") + '</span></button><p class="cd">' + (I.wait ? "畫面載入完成後開始" : '<b data-cx-sec="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，全員準備完成即提前開始") + "</p></main>" +
      '<footer class="if"><span>房號 ' + esc(s.code) + "</span>" + (host ? '<button type="button" class="bt3" data-a="introGo">立即開始</button><button type="button" class="bt3" data-a="abortYes">返回房間</button>' : '<button type="button" class="bt3" data-a="leave">離開房間</button>') + "</footer></div>";
  }

  // ── 浮層：選單 ──
  function sheetHtml(P) {
    if (!sheet) return "";
    var s = S(), host = s.hostId === s.me, b = "", t = { menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", abort: "結束本局？", leave: "離開房間？" }[sheet], R = (window.MK_RULES || {}).cheaty || {};
    var li = function (x) { return "<li>" + esc(x) + "</li>"; }, go = function (v, x) { return '<button type="button" class="bt3" data-a="x.sheet" data-v="' + v + '">' + x + "</button>"; };
    if (sheet === "menu") b = '<p class="rm">房號 <b>' + esc(s.code) + '</b></p><div class="mu">' + go("rules", "遊戲規則") + go("vol", "音量 " + U.volPct() + "%") + go("log", "對局紀錄") + (host && s.status === "playing" ? go("abort", "結束本局") : "") + go("leave", "離開房間") + "</div>";
    else if (sheet === "rules") {
      var T = TT(), J = T.CM_JUDGES || [], Fs = T.CM_FIGHTERS || [], SP = T.CM_SPELLS || {};
      b = '<div class="ru"><h4>遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>裁判</h4><ul>" + J.map(function (x) { return li(x.n + "：" + (x.j === "random" ? "上限與判決於最後擲骰決定（4～10）" : "魔力上限 " + x.lim + "，超過即" + (x.j === "eject" ? "判出場" : "驅散法術")) + (x.ban ? "，" + (x.ban === "forbidden" ? "禁止禁忌法術" : x.ban === "direct" ? "禁止直接法術" : "禁止輔助法術") : "")); }).join("") +
        "</ul><h4>法術</h4><ul>" + ORDER.map(function (k) { var x = SP[k]; return x ? li(x.n + "（" + TYPE[x.t] + "・魔力 " + x.m + "・" + x.c + " 張）：" + eff({ spells: SP }, k)) : ""; }).join("") + "</ul><h4>鬥士</h4><ul>" + Fs.map(function (x) { return li(x.n + "：力量 " + x.p + "、獎金 " + x.prize + (x.d ? "，" + x.d : "")); }).join("") + "</ul><h4>補充說明</h4><ul>" + (R.tips || []).map(li).join("") + "</ul></div>";
    } else if (sheet === "vol") b = '<div class="vl">' + U.vol() + "</div>";
    else if (sheet === "log") b = '<ol class="lo">' + s.log.slice().reverse().map(function (l) { return li(l.text); }).join("") + "</ol>";
    else if (sheet === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="mu">' + go("", "取消") + '<button type="button" class="go" data-a="abortYes"><span>結束</span></button></div>';
    else if (sheet === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="mu">' + go("", "取消") + '<button type="button" class="go" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"><span>離開房間</span></button></div>';
    return '<div class="cmx cxl"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="dg" role="dialog" aria-modal="true" aria-labelledby="cmxdt"><div class="dh"><h3 id="cmxdt" tabindex="-1">' + t + '</h3><button type="button" id="cmxdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db">' + b + "</div></div></div>";
  }

  // ── 狀態變化、送出 ──
  function clear() { pick = -1; detect = false; target = -1; zap = -1; look = -1; sent = ""; quit = 0; }
  function reset() { clear(); key = ""; sheet = ""; bets = []; betKey = ""; seenRnd = -1; clearTimeout(jiT); jiT = 0; showLast = 0; stat = ""; }
  function watch(P) {
    var s = S(), g = s.gid || "", nk = [g, s.status, P.step, P.turn, P.roundNo, P.last ? P.last.seq : 0, P.myBet ? "b" : "", P.hand.map(function (x) { return x.c; }).join()].join("|"), bk = [g, P.roundNo, P.step].join("|");
    if (gid !== g) { reset(); gid = g; }
    if (bk !== betKey) { betKey = bk; bets = []; }
    if (stat === "playing" && s.status === "ended") { showLast = Date.now() + (TW + 3) * 1000; setTimeout(function () { if (U && S().status === "ended" && showLast && showLast <= Date.now()) U.render(); }, (TW + 3) * 1000 + 100); } // 最後一輪：先看完開牌，再看排名
    stat = s.status;
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (nk !== key) { key = nk; clear(); }
    if (pick >= 0 && !card(P)) { pick = -1; target = -1; zap = -1; }
    if (target >= 0 && why(P, target)) target = -1;
    if (zap >= 0 && !zapped(P)) zap = -1;
  }
  function load() { // 一次全部先載好：出現時不會閃，也不會從下載紀錄看出別人蓋了什麼
    if (loaded) return; loaded = true;
    ["o-back", "o-coin", "o-coins", "o-chip", "t-trophy", "arena", "p-0", "p-1", "p-2", "p-3", "p-4", "p-5", "p-6", "p-7"].concat(ORDER.map(function (k) { return "s-" + k; }), FIGHTERS.map(function (x, i) { return "f-" + i; }), JUDGES.map(function (x, i) { return "j-" + i; })).forEach(function (n) { new Image().src = A(n); });
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function send(a, d) {
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0;
    U.send(a, d); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("尚未送出，請再試一次"); U.render(); } }, 7000);
  }

  V.cheaty = {
    cls: "cmx-on",
    full: function (P) { return !!P; },
    settlement: function (v, prev) { return v.party && v.party.result ? Object.assign({}, v, { status: "playing", party: Object.assign({}, v.party, { step: "show" }) }) : prev; }, // 結束前的過場（src/endgame-ui.js）：最後一步和結算一起送到時，先照這一輪結算的樣子開始翻牌，過場播完才換成結束
    preload: load,
    intro: function () { U = window.MK_UI; load(); return intro() + sheetHtml(null); },
    view: function (P) { U = window.MK_UI; load(); watch(P); var end = S().status === "ended"; return (end && !(showLast > Date.now()) ? rankView(P) : page(P)) + judgeIntro(P) + sheetHtml(P); },
    reset: reset,
    click: function (a, v, b) {
      U = window.MK_UI; var P = S().party;
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("cmxdt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (a === "jok") { clearTimeout(jiT); jiT = 0; seenRnd = P ? P.roundNo : -1; U.render(); return focus("cmxb-go"); }
      if (a === "rank") { showLast = 0; return U.render(); }
      if (a === "last") { showLast = Date.now() + 864e5; return U.render(); }
      if (!P) return;
      if (P.step === "bet") {
        if (!betting(P) || (sent && sent === key)) return;
        if (a === "bet") { v = Number(v); var bi = bets.indexOf(v); if (bi >= 0) bets.splice(bi, 1); else if (bets.length < 3) bets.push(v); else U.toast("最多押注 3 隻，請先取消 1 隻"); return U.render(); }
        if (a === "betclr") { bets = []; return U.render(); }
        if (a === "betgo" && bets.length) return send("bet", { fighters: bets.slice().sort().join(",") });
        return;
      }
      if (P.step !== "cast") return;
      if (a === "look") { look = look === Number(v) ? -1 : Number(v); return U.render(); }
      if (!myTurn(P) || (sent && sent === key)) return;
      if (a === "card") { v = Number(v); pick = pick === v ? -1 : v; target = -1; zap = -1; look = -1; quit = 0; if (pick >= 0 && !detect && !card(P).ok) pick = -1; return U.render(); }
      if (a === "f") { v = Number(v); if (why(P, v)) return; target = target === v ? -1 : v; return U.render(); }
      if (a === "zap") { v = Number(v); zap = zap === v ? -1 : v; return U.render(); }
      if (a === "detect") { detect = !detect; pick = -1; target = -1; zap = -1; quit = 0; return U.render(); }
      if (a === "pass") {
        if (quit > Date.now()) { quit = 0; return send("pass", {}); }
        quit = Date.now() + 3000; U.render(); setTimeout(function () { if (quit && quit <= Date.now()) { quit = 0; U.render(); } }, 3100); return;
      }
      if (a === "go") {
        var c = card(P), s = cs(P); if (!c || !plan(P).go) return;
        if (detect) return send("detect", { card: c.c, f: target });
        if (s.draw) return send("cast", { card: c.c });
        if (s.dispel) return send("cast", { card: c.c, target: zap });
        return send("cast", { card: c.c, f: target });
      }
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉浮層，Tab 留在浮層裡
    var d = document.querySelector(".cmx .dg"); if (!d || !sheet) return;
    if (e.key === "Escape") { e.preventDefault(); return V.cheaty.click("sheet", ""); }
    if (e.key !== "Tab") return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".cxa")) U.render(); }, 80); });
})();
