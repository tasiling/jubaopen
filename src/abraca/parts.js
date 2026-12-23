// 出包魔法師：可重用的小元件（咒語石、頭像、生命、骰子、玩家列、咒語按鈕）
(function () {
  var A = window.MK_ABRACA_ASSETS, U = null;
  var NAMES = [null, "古代巨龍", "黑暗幽靈", "甜蜜的夢", "貓頭鷹", "閃電暴風雨", "暴風雪", "火球", "魔法藥水"];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // 字寬：中文算 1、英數算 0.56，用來決定名字要不要換成長名字的排法
  function units(s) { return Array.from(String(s || "")).reduce(function (n, c) { return n + (c === " " ? 0.28 : /[\x21-\x7e]/.test(c) ? (/[MWmw@]/.test(c) ? 0.85 : 0.6) : 1); }, 0); }
  function img(src, cls, w, h) { return '<img class="' + cls + '" src="' + src + '" width="' + w + '" height="' + h + '" alt="" draggable="false">'; }

  // 咒語石：k 是 1～8，0 是自己看不到的背面；small 用玩家列的小圖
  function stone(k, small, cls) {
    return '<span class="wz-st' + (cls ? " " + cls : "") + '" role="img" aria-label="' + (k ? k + " 號" + NAMES[k] : "看不到的咒語石") + '">' + img(A.stone(k, small), "", 30, 33) + "<b>" + (k || "?") + "</b></span>";
  }
  // 秘密石；k 有值就把號碼疊上去（自己偷看過、或一輪結束翻開）
  function secret(k, cls) {
    return '<span class="wz-sec' + (k ? " seen" : "") + (cls ? " " + cls : "") + '" role="img" aria-label="' + (k ? "秘密石：" + k + " 號" + NAMES[k] : "秘密石") + '">' + img(A.secret(true), "", 30, 33) + (k ? "<b>" + k + "</b>" : "") + "</span>";
  }
  function glyph(k, cls) { return img(A.glyph(k), "wz-gl" + (cls ? " " + cls : ""), 32, 32); }
  function avatar(i, mood, small) { if (typeof i === "string") return img(A.avatar(i), "wz-avi wz-avo m-" + mood, 240, 240); var wide = mood !== "idle" && mood !== "down"; return img(A.avatar(i, mood, small), "wz-avi" + (wide ? " wide" : ""), small ? (wide ? 264 : 228) : 450, small ? (wide ? 224 : mood === "down" ? 228 : 202) : 600); }
  function health(n, max) {
    var h = "";
    for (var i = 0; i < max; i++) h += img(A.url(i < n ? "heart-full" : "heart-empty"), i < n ? "on" : "off", 24, 22);
    return '<span class="wz-hp" role="img" aria-label="生命 ' + n + "／" + max + '">' + h + "</span>";
  }
  function dice(n, cls) { return '<span class="wz-die' + (cls ? " " + cls : "") + '" role="img" aria-label="骰子 ' + n + ' 點">' + img(A.dice(n), "", 45, 49) + "</span>"; }

  // 玩家列。p：{ id, i（哪個角色，見 assets.js）, name, mood, tag, tagHint, off, me, turn, down, life, max, rack, pts, goal, owls, gain, later（得分還沒公布） }
  function playerRow(p) {
    var tagW = p.tag ? Array.from(p.tag).length * 13 + 11 : 0, long = units(p.name) * 14 + tagW > 79, pack = long && String(p.name).split(" ").some(function (w) { return units(w) * 13 > 76; });
    var tag = p.tag ? '<em class="wz-tag' + (p.me ? " me" : "") + '"' + (p.tagHint ? ' title="' + esc(p.tagHint) + '"' : "") + ">" + esc(p.tag) + "</em>" : "";
    return '<li id="wz-p-' + esc(p.id) + '" class="wz-p' + (p.me ? " me" : "") + (p.turn ? " turn" : "") + (p.down ? " ko" : "") + (p.off ? " offline" : "") + (long ? " long" : "") + (pack ? " pack" : "") + '"' + (p.turn ? ' aria-current="true"' : "") + ">" +
      '<span class="wz-av">' + avatar(p.i, p.mood, true) + (long ? tag : "") + (p.off ? '<em class="wz-off">' + esc(p.off) + "</em>" : "") + "</span>" +
      '<span class="wz-who"><span class="wz-nm"><b>' + esc(p.name) + "</b>" + (long ? "" : tag) + "</span>" + health(p.life, p.max) + "</span>" +
      '<span class="wz-rack n' + p.rack.length + '">' + p.rack.map(function (k) { return stone(k, true); }).join("") + (p.rack.length ? "" : '<small class="wz-none">' + (p.empty || "") + "</small>") + "</span>" +
      '<span class="wz-sc"><span class="wz-pt" aria-label="' + p.pts + " 分，" + p.goal + ' 分獲勝"><b>' + p.pts + "</b>/" + p.goal + "</span>" +
      (p.gain != null ? '<span class="wz-gain' + (p.gain ? "" : " zero") + (p.later ? " later" : "") + '">+' + p.gain + "</span>" : '<span class="wz-eye" title="本輪查看過的秘密石數量">' + img(A.url("eye-secret"), "", 30, 20) + "<b>" + p.owls + "</b></span>") + "</span></li>";
  }

  // 咒語按鈕。s：{ k, n, total, used, left, state: "on" 可施法 | "lock" 這回合鎖住 | "wait" 還不能施法, sent }
  function spellButton(s) {
    var on = s.state === "on";
    return '<button class="wz-sp ' + s.state + (s.sent ? " sent" : "") + '"' + (on ? ' data-a="x.cast" data-v="' + s.k + '"' : " disabled") + ' aria-label="' + (on ? "施放" : "") + s.k + " 號" + esc(s.n) + "，共計 " + s.total + "，已用 " + s.used + "，看不到 " + s.left + (s.state === "lock" ? "，本回合不能宣告" : "") + '">' +
      '<span class="wz-art">' + stone(s.k, false) + glyph(s.k) + '</span><span class="wz-tx"><b>' + esc(s.n) + '</b><span class="wz-cnt">' + s.total + "<i>/</i>" + s.used + "<i>/</i><strong>" + s.left + "</strong></span></span>" +
      (s.state === "lock" ? '<span class="wz-lock"><svg viewBox="0 0 20 22" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="2.5" y="9.5" width="15" height="11" rx="2" fill="currentColor"/><circle cx="10" cy="14.4" r="1.7" fill="#FFFDF6"/></svg></span>' : "") + "</button>";
  }
  function sheet(title, body, close, cls) {
    return '<div class="wz-ov"><button class="wz-back" data-a="' + close + '" aria-label="關閉"></button><section class="wz-sheet ' + (cls || "") + '" role="dialog" aria-label="' + esc(title) + '"><header><h2>' + esc(title) + '</h2><button class="wz-btn small" data-a="' + close + '">關閉</button></header><div class="wz-body">' + body + "</div></section></div>";
  }
  window.MK_ABRACA_PARTS = { esc: esc, units: units, img: img, stone: stone, secret: secret, glyph: glyph, avatar: avatar, health: health, dice: dice, playerRow: playerRow, spellButton: spellButton, sheet: sheet, NAMES: NAMES };
})();
