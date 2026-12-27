"""異變奇談單機試玩檔：把規則、全部主題和遊戲畫面包成一個 HTML 檔，不用連線、不用伺服器，用手機瀏覽器打開就能玩（1 位真人 + 電腦玩家）。
用法：python3 tools/omen_demo.py 輸出的檔名.html
這個檔只給人試玩規則和畫面內容：外框是這裡自己畫的簡化版（沒有正式站的金屬外框、頭像和音效），沒有倒數計時，也不能多人連線。正式的畫面以站上的為準。
規則和畫面用的是同一份原始檔（src/omen.js、src/omen/…、src/omen/view.js、src/omen/omen.css），這裡只多了一層假的 MK_UI 和電腦玩家的輪流行動。"""
import re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent; SRC = ROOT / "src"
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "omen-demo.html")
themes = re.findall(r'\["(\w+)", "', re.search(r"OM\.THEMES = (.*?);", (SRC / "omen.js").read_text(encoding="utf-8"), re.S).group(1))
files = ["omen.js", "omen/parts.js", "omen/bot.js"] + [f"omen/{t}{x}.js" for t in themes for x in ("", ".scn", ".text")] + ["omen/view.js"]
js = "\n".join("/* %s */\n%s" % (f, (SRC / f).read_text(encoding="utf-8")) for f in files).replace("</script", "<\\/script")
css = (SRC / "omen/omen.css").read_text(encoding="utf-8")

SHELL_CSS = """
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; background: #03181a; color: #f6ead2; font-family: -apple-system, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif; font-size: 16px; line-height: 1.5; }
p, h2 { margin: 0; } small { font-size: 14px; }
.nx { max-width: 620px; margin: 0 auto; min-height: 100dvh; display: flex; flex-direction: column; background: radial-gradient(130% 70% at 50% -6%, #0c3d3f, #052326 52%, #03181a); }
.dm-top { position: sticky; top: 0; z-index: 31; display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: #04201f; border-bottom: 1px solid rgba(214,190,146,.34); }
.dm-top b { flex: 1; font-size: 19px; } .dm-top .btn { min-height: 44px; padding: 4px 14px; font-size: 15px; }
.dm-main { flex: 1; display: flex; flex-direction: column; gap: 14px; padding: 14px 14px 20px; }
.dm-seats { display: flex; flex-wrap: wrap; gap: 8px; }
.dm-seats span { flex: 1 1 30%; display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border: 1px solid rgba(214,190,146,.34); border-radius: 12px; font-size: 14px; line-height: 1.5; color: #b9c6bd; }
.dm-seats span b { font-size: 15px; color: #f6ead2; } .dm-seats span.turn { border-color: #ffb84a; } .dm-seats span.out { opacity: .55; }
.nx .px { position: relative; display: flex; flex-direction: column; border: 1px solid rgba(214,190,146,.5); border-radius: 16px; background: rgba(6,38,42,.86); }
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 50px; padding: 8px 16px; border: 1px solid #d99a42; border-radius: 12px; background: #f1e3c6; color: #1c120a; font: inherit; font-weight: 700; cursor: pointer; }
.btn.primary { background: #a3150e; border-color: #ffb9a8; color: #fff3dc; } .btn.warn { background: #f1e3c6; color: #a3150e; } .btn:disabled { opacity: .5; }
.acts { position: sticky; bottom: 10px; z-index: 12; display: flex; gap: 9px; } .acts > .btn { flex: 1; min-height: 58px; font-size: 19px; box-shadow: 0 6px 18px rgba(0,0,0,.6); }
.seg { display: flex; flex-wrap: wrap; gap: 10px; } .seg button { flex: 1 1 40%; min-height: 50px; padding: 8px 10px; border: 1px solid rgba(214,190,146,.5); border-radius: 12px; background: rgba(6,38,42,.8); color: #f6ead2; font: inherit; font-size: 16px; cursor: pointer; }
.seg button.on { background: #d99a42; border-color: #ffd98a; color: #1d1004; font-weight: 800; }
.dm-pick { display: flex; flex-direction: column; gap: 16px; } .dm-pick h2 { font-size: 24px; color: #ffd98a; } .dm-pick .lab { font-size: 15px; color: #b9c6bd; } .dm-pick p { line-height: 1.8; }
.dm-note { padding: 12px 14px; border: 1px dashed rgba(214,190,146,.5); border-radius: 12px; font-size: 14px; line-height: 1.8; color: #b9c6bd; }
.nx-scrim { position: fixed; inset: 0; z-index: 50; background: rgba(1,8,9,.76); }
.nx-sheet { position: fixed; z-index: 60; left: 0; right: 0; bottom: 0; max-width: 620px; max-height: calc(100dvh - 30px); margin: 0 auto; display: flex; flex-direction: column; gap: 12px; padding: 22px 18px 18px; border: 1px solid rgba(214,190,146,.6); border-radius: 20px 20px 0 0; background: #06262a; }
.nx-sh h2 { font-size: 22px; font-weight: 800; } .nx-sb { flex: 1 1 auto; min-height: 0; overflow-y: auto; } .nx-sheet .acts { position: static; }
.dm-over { display: flex; flex-direction: column; gap: 10px; text-align: center; padding: 10px 0; } .dm-over b { font-size: 28px; color: #ffd98a; } .dm-over span { font-size: 16px; color: #e9dfc8; }
.dm-toast { position: fixed; z-index: 90; left: 50%; bottom: 90px; transform: translateX(-50%); max-width: 86vw; padding: 10px 16px; border-radius: 12px; background: #1c120a; color: #fff3dc; font-size: 15px; }
"""

SHELL_JS = r"""
(function () {
  var OM = window.MK_OMEN, app = document.getElementById("app"), me = "me", g = null, theme = OM.THEMES[0][0], seats = 4, gid = 0, toastT = null, botT = null;
  var BOTS = ["阿北", "小石", "朵朵", "老周", "米米"];
  // 和正式站規則頁（src/rules.js 的 omen）同樣的內容，挑重點
  var RULES = ["開始之後先選角色：每個角色的四項屬性數值不同，選好之後電腦玩家拿剩下的角色。", "輪到你時，可以移動的格數等於你的速度。走進還沒翻開的出口會翻開一塊新的板塊，並依板塊抽取事件、物品或關鍵物；翻開新板塊後，這個回合不能再移動。",
    "檢定：擲出和屬性數值相同數量的骰子，每顆是 0、1 或 2，總和達到門檻即為通過。任何一項屬性降到 0，角色就會倒下，之後以亡靈的身分繼續行動。",
    "每次取得關鍵物都要進行轉折判定：擲出和場上關鍵物數量相同的骰子，總和 5 以上就發生轉折；第 9 件一定發生。",
    "轉折發生後，畫面會顯示這一局的劇本、各方的目標和特殊規則。劇本可能是全員合作、公開的背叛者、暗藏的背叛者或各自爭勝。",
    "轉折之後可以攻擊同一塊板塊上的對手：雙方各擲力量的骰子，總和較低的一方受到相差點數的傷害。",
    "達成自己這一方的目標即獲勝；轉折後第 25 輪結束仍未分出勝負，由對手一方獲勝。"];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function actor() { return g.phase === "pick" ? (g.pick[me] ? null : me) : g.pending ? g.pending.pid : g.order[g.turn]; }
  function party() {
    if (!g) return null;
    var v = OM.view(g, me); v.kind = "omen"; v.step = g.phase; v.actor = actor(); v.names = {};
    g.order.forEach(function (id) { v.names[id] = g.phase === "pick" ? g.names[id] : g.P[id].name; });
    return v;
  }
  var cur = null;
  window.MK_UI = {
    demo: true, esc: esc, S: function () { return { me: me, party: cur, gid: "demo" + gid, status: g && g.phase === "over" ? "ended" : "playing" }; },
    render: function () { render(); }, timerBar: function () { return ""; },
    NX: { px: function (h, c) { return '<div class="px' + (c ? " " + c : "") + '">' + h + "</div>"; }, acts: function (h, c) { return h ? '<div class="acts' + (c ? " " + c : "") + '">' + h + "</div>" : ""; } },
    // 動作的對象在畫面那邊叫 tg（正式站的訊息裡 t 是訊息種類），這裡換回 t
    send: function (a, d) { var act = { a: a }, wasPick = g.phase === "pick"; for (var k in d || {}) act[k === "tg" ? "t" : k] = d[k]; try { OM.apply(g, me, act); } catch (e) { toast(e.message); } if (wasPick && g.phase !== "pick") window.scrollTo(0, 0); render(); bots(); },
  };
  function toast(t) { var e = document.createElement("div"); e.className = "dm-toast"; e.textContent = t; document.body.appendChild(e); clearTimeout(toastT); toastT = setTimeout(function () { e.remove(); }, 2200); }
  // 電腦玩家：輪到他（或等他做決定）就隔一下替他走一步
  function bots() {
    clearTimeout(botT);
    if (!g || g.phase === "over" || actor() === me) return;
    botT = setTimeout(function () { var w = actor(); if (g.phase !== "over" && w !== me) { try { OM.apply(g, w, OM.bot(g, w) || { a: "end" }); } catch (e) { toast(e.message); } render(); } bots(); }, 850);
  }
  function start() {
    var P = OM.packs[theme], L = [{ id: me, name: "你" }];
    for (var i = 0; i < seats - 1; i++) L.push({ id: "bot" + (i + 1), name: BOTS[i] });
    g = OM.create(theme, L, { pick: true, auto: L.slice(1).map(function (q) { return q.id; }) }); gid++; // 先選角色，電腦玩家拿剩下的 if (window.MK_VIEWS.omen.reset) MK_VIEWS.omen.reset();
    window.scrollTo(0, 0); render(); bots();
  }
  function pickView() {
    var P = OM.packs[theme];
    return '<div class="dm-pick"><h2>異變奇談單機試玩</h2><p class="dm-note">這個檔案只有你和電腦玩家，不用連線。外框是簡化版，正式站會用聚寶盆的金屬外框、頭像和倒數計時。規則、地圖、事件、劇本和文字都和正式版用同一份資料。</p>' +
      '<div class="lab">主題</div><div class="seg">' + OM.THEMES.map(function (t) { return '<button data-a="theme" data-v="' + t[0] + '" class="' + (theme === t[0] ? "on" : "") + '">' + esc(t[1]) + "</button>"; }).join("") + "</div><p>" + esc(P.tagline) + "</p>" +
      '<div class="lab">人數（你加上電腦玩家）</div><div class="seg">' + [3, 4, 5, 6].map(function (n) { return '<button data-a="seats" data-v="' + n + '" class="' + (seats === n ? "on" : "") + '">' + n + " 人</button>"; }).join("") + "</div>" +
      '<div class="lab">規則摘要</div><div class="dm-note">' + RULES.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div>" +
      '<div class="acts"><button class="btn primary" data-a="start">開始</button></div></div>';
  }
  function seatsView(P) {
    var K = OM.packs[P.pack];
    if (P.step === "pick") return '<div class="dm-seats">' + P.order.map(function (id) { var p = P.P[id]; return '<span class="' + (id === me && !p.ch ? "turn" : "") + '"><b>' + esc(P.names[id]) + "</b>" + (p.ch ? esc(K.chars[p.ch].n) : id === me ? "選角色中" : "等你選完") + "</span>"; }).join("") + "</div>";
    return '<div class="dm-seats">' + P.order.map(function (id) { var p = P.P[id]; return '<span class="' + (P.step !== "over" && P.actor === id ? "turn" : "") + (!p.alive || p.out ? " out" : "") + '"><b>' + esc(P.names[id]) + "</b>" + esc(K.chars[p.ch].n) + (p.out ? "（已離開）" : !p.alive ? "（倒下）" : "") + "</span>"; }).join("") + "</div>";
  }
  function render() {
    var h = "";
    cur = party();
    if (!g) h = '<div class="dm-top"><b>異變奇談</b></div><div class="dm-main">' + pickView() + "</div>";
    else {
      var K = OM.packs[cur.pack], r = cur.result;
      h = '<div class="dm-top"><b>' + esc(K.name) + '</b><button class="btn" data-a="quit">換主題重來</button></div><div class="dm-main">' + seatsView(cur);
      if (r) h += '<div class="dm-over"><b>' + (r.side === "S" ? (r.winners.length ? r.winners.map(function (id) { return esc(cur.names[id]); }).join("、") + " 獲勝" : "沒有人獲勝") : r.side ? esc(K.sides[r.side]) + "獲勝" : "沒有人獲勝") + "</b><span>" + esc(r.why || "") + "</span><span>" + (r.winners.indexOf(me) >= 0 ? "你在獲勝的一方" : "你不在獲勝的一方") + "</span></div>" + MK_VIEWS.omen.end(cur) + '<div class="acts"><button class="btn primary" data-a="start">再玩一局</button></div>';
      else h += MK_VIEWS.omen.view(cur);
      h += "</div>";
    }
    // 重畫時保留地圖框的捲動位置
    var w = document.querySelector(".omx-mapw"), sx = w ? w.scrollLeft : 0, sy = w ? w.scrollTop : 0;
    app.innerHTML = h;
    var w2 = document.querySelector(".omx-mapw"); if (w2) { w2.scrollLeft = sx; w2.scrollTop = sy; }
    if (g && !cur.result && MK_VIEWS.omen.after) MK_VIEWS.omen.after();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
    var a = b.getAttribute("data-a"), v = b.getAttribute("data-v");
    if (a.indexOf("x.") === 0) return MK_VIEWS.omen.click(a.slice(2), v);
    if (a === "theme") { theme = v; return render(); }
    if (a === "seats") { seats = Number(v); return render(); }
    if (a === "start") return start();
    if (a === "quit") { clearTimeout(botT); g = null; window.scrollTo(0, 0); return render(); }
  });
  render();
})();
"""

html = ('<!doctype html>\n<html lang="zh-Hant" class="nx-on">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>異變奇談單機試玩</title>\n<style>'
        + SHELL_CSS + css + '</style>\n</head>\n<body>\n<div class="nx"><div id="app"></div></div>\n<script>\n' + js + "\n" + SHELL_JS.replace("</script", "<\\/script") + "\n</script>\n</body>\n</html>\n")
out.write_text(html, encoding="utf-8")
print("寫出 %s：%d 個主題，%.0f KB" % (out, len(themes), len(html.encode("utf-8")) / 1024))
