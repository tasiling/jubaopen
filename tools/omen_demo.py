"""異變奇談單機試玩檔：把規則、全部主題、遊戲畫面和已經有的圖包成一個 HTML 檔，不用連線、不用伺服器，用手機瀏覽器打開就能玩（1 位真人 + 電腦玩家）。
用法：python3 tools/omen_demo.py 輸出的檔名.html
畫面和站上用的是同一份原始檔（src/omen.js、src/omen/…、src/omen/view.js、src/omen/omen.css、src/omen/img），這裡只多了選主題的首頁、一層假的 MK_UI 和電腦玩家的輪流行動。
和正式站不同的地方：沒有倒數計時、音效，不能多人連線。"""
import base64, json, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent; SRC = ROOT / "src"
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "omen-demo.html")
themes = re.findall(r'\["(\w+)", "', re.search(r"OM\.THEMES = (.*?);", (SRC / "omen.js").read_text(encoding="utf-8"), re.S).group(1))
arts = {d.name: {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted(d.glob("*.webp"))} for d in sorted((SRC / "omen" / "img").iterdir()) if (d / "cover.webp").exists()}
files = ["rules.js", "omen.js", "omen/parts.js", "omen/bot.js"] + [f"omen/{t}{x}.js" for t in themes for x in ("", ".scn", ".text")] + ["omen/view.js"]
js = "\n".join("/* %s */\n%s" % (f, (SRC / f).read_text(encoding="utf-8")) for f in files).replace("</script", "<\\/script").replace("@@OMEN_ART@@", " ".join(t + ":demo" for t in arts))
font = "data:font/woff2;base64," + base64.b64encode((SRC / "omen/fonts/serif-700.woff2").read_bytes()).decode()
css = (SRC / "omen/omen.css").read_text(encoding="utf-8").replace("omen/fonts/serif-700.woff2?v=@@OMEN_V@@", font)
css = re.sub(r"omen/(ui/\w+/[\w-]+\.webp)\?v=@@OMEN_U@@", lambda m: "data:image/webp;base64," + base64.b64encode((SRC / "omen" / m.group(1)).read_bytes()).decode(), css)  # 按鈕、圖塊框、通道、骰子
# 重畫時只改有變的地方（圖才不會每次都重新淡入）：直接用主程式的那幾個函式
app = (SRC / "app.js").read_text(encoding="utf-8"); morph = app[app.index("  function mkKey(n)"):app.index("  // ── 把畫面上的 emoji 換成自製圖示 ──")]

SHELL_CSS = """
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; } html, body { margin: 0; background: #07111f; } [hidden] { display: none !important; }
.dm-home { max-width: 720px; margin: 0 auto; padding: 26px 18px 40px; display: flex; flex-direction: column; gap: 22px; }
.omx .dm-home h1 { font-size: 34px; line-height: 1.35; } .dm-sec { display: flex; flex-direction: column; gap: 12px; } .omx .dm-sec h3 { font-size: 19px; }
.dm-th { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; } .dm-th button { position: relative; min-height: 96px; display: flex; flex-direction: column; justify-content: flex-end; padding: 0; border: 1px solid var(--ln); border-radius: 12px; overflow: hidden; background: var(--pn2); text-align: left; }
.dm-th img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; } .dm-th span { padding: 10px 12px; line-height: 1.5; } .dm-th small { display: block; font-size: 13px; color: var(--dim); } .dm-th .on, .dm-n .on { outline: 3px solid var(--am); outline-offset: -1px; }
.dm-n { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; } .dm-n button { min-height: 50px; border: 1px solid var(--ln); border-radius: 10px; background: var(--pn2); }
.dm-toast { position: fixed; z-index: 90; left: 50%; bottom: 90px; transform: translateX(-50%); max-width: 86vw; padding: 10px 16px; border-radius: 12px; background: #f1e6d0; color: #1c120a; font-size: 15px; }
"""

SHELL_JS = r"""
(function () {
  var OM = window.MK_OMEN, app = document.getElementById("app"), me = "me", g = null, has = Object.keys(window.OM_B64), theme = has[0] || OM.THEMES[0][0], seats = 4, gid = 0, toastT = null, botT = null, cur = null, urls = {};
  var BOTS = ["阿北", "小石", "朵朵", "老周", "七七"];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // 圖包在檔案裡：第一次用到時轉成瀏覽器的暫時網址
  window.OM_PIC = function (t, n) {
    var k = t + "/" + n; if (urls[k]) return urls[k];
    var b = (window.OM_B64[t] || {})[n]; if (!b) return "";
    var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return (urls[k] = URL.createObjectURL(new Blob([a], { type: "image/webp" })));
  };
  function actor() { return g.phase === "pick" ? (g.pick[me] ? null : me) : g.pending ? g.pending.pid : g.order[g.turn]; }
  function party() {
    if (!g) return null;
    var v = OM.view(g, me); v.kind = "omen"; v.step = g.phase; v.actor = actor(); v.names = {};
    g.order.forEach(function (id) { v.names[id] = g.phase === "pick" ? g.names[id] : g.P[id].name; });
    return v;
  }
  window.MK_UI = {
    demo: true, esc: esc, S: function () { return { me: me, hostId: me, party: cur, gid: "demo" + gid, status: g && g.phase === "over" ? "ended" : "playing", players: [], omenTheme: theme, log: [] }; },
    render: function () { render(); }, timerBar: function () { return ""; }, vol: function () { return ""; }, now: function () { return Date.now(); },
    // 動作的對象在畫面那邊叫 tg（正式站的訊息裡 t 是訊息種類），這裡換回 t
    send: function (a, d) { var act = { a: a }; for (var k in d || {}) act[k === "tg" ? "t" : k] = d[k]; try { OM.apply(g, me, act); } catch (e) { toast(e.message); } render(); bots(); },
  };
  function toast(t) { var e = document.createElement("div"); e.className = "dm-toast"; e.textContent = t; document.body.appendChild(e); clearTimeout(toastT); toastT = setTimeout(function () { e.remove(); }, 2200); }
  // 電腦玩家：輪到他（或等他做決定）就隔一下替他走一步；剛遇到事件或拿到東西時多停一下，讓人看得清楚
  function bots() {
    clearTimeout(botT);
    if (!g || g.phase === "over" || actor() === me || actor() == null) return;
    var L = g.feed.slice(-6), t = -1; L.forEach(function (f, i) { if (f.t === "turn") t = i; });
    var slow = L.slice(t + 1).some(function (f) { return f.t === "event" || f.t === "item" || f.t === "omen" || f.t === "fight"; });
    botT = setTimeout(function () { var w = actor(); if (g && g.phase !== "over" && w !== me) { try { OM.apply(g, w, OM.bot(g, w) || { a: "end" }); } catch (e) { toast(e.message); } render(); } bots(); }, slow ? 2600 : 900);
  }
  function start() {
    var L = [{ id: me, name: "你" }]; for (var i = 0; i < seats - 1; i++) L.push({ id: "bot" + (i + 1), name: BOTS[i] });
    g = OM.create(theme, L, { pick: true, auto: L.slice(1).map(function (q) { return q.id; }) }); gid++; // 先選角色，電腦玩家拿剩下的
    window.scrollTo(0, 0); render(); bots();
  }
  function home() {
    var list = OM.THEMES.slice().sort(function (a, b) { return has.indexOf(b[0]) - has.indexOf(a[0]); });
    return '<div class="omx om-app g-modern ph" id="dmhome"><div class="dm-home"><h1>異變奇談<br>單機試玩</h1><p>這個檔案只有你和電腦玩家，不用連線。畫面、規則、劇本和文字都和正式版用同一份資料，只少了倒數計時和音效。</p>' +
      '<div class="dm-sec"><h3>主題</h3><div class="dm-th">' + list.map(function (t) { var c = window.OM_PIC(t[0], "cover"); return '<button type="button" data-a="theme" data-v="' + t[0] + '" class="' + (theme === t[0] ? "on" : "") + '">' + (c ? '<img src="' + c + '" alt="">' : "") + "<span>" + esc(t[1]) + (c ? "" : "<small>還沒有圖</small>") + "</span></button>"; }).join("") + "</div></div>" +
      '<div class="dm-sec"><h3>人數（你加上電腦玩家）</h3><div class="dm-n">' + [3, 4, 5, 6].map(function (n) { return '<button type="button" data-a="seats" data-v="' + n + '" class="' + (seats === n ? "on" : "") + '">' + n + " 人</button>"; }).join("") + "</div></div></div>" +
      '<div class="om-end"><button type="button" class="om-btn pri big" data-a="start"><span>開始</span></button></div></div>';
  }
/*MORPH*/
  function render() {
    cur = party();
    var n = document.createElement("div"); n.innerHTML = g ? MK_VIEWS.omen.view(cur) : home();
    morphChildren(app, n);
    if (g) MK_VIEWS.omen.after();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
    var a = b.getAttribute("data-a"), v = b.getAttribute("data-v");
    if (a.indexOf("x.") === 0) return MK_VIEWS.omen.click(a.slice(2), v);
    if (a === "theme") { theme = v; return render(); }
    if (a === "seats") { seats = Number(v); return render(); }
    if (a === "start" || a === "dm.again") return start();
    if (a === "dm.home") { clearTimeout(botT); g = null; MK_VIEWS.omen.reset(); window.scrollTo(0, 0); return render(); }
  });
  render();
})();
"""

html = ('<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>異變奇談單機試玩</title>\n<style>'
        + css + SHELL_CSS + '</style>\n</head>\n<body class="om-on">\n<div id="app"></div>\n<script>window.OM_B64=' + json.dumps(arts) + ';</script>\n<script>\n' + js + "\n" + SHELL_JS.replace("/*MORPH*/", morph).replace("</script", "<\\/script") + "\n</script>\n</body>\n</html>\n")
out.write_text(html, encoding="utf-8")
print("寫出 %s：%d 個主題（有圖的 %d 個），%.1f MB" % (out, len(themes), len(arts), len(html.encode("utf-8")) / 1048576))
