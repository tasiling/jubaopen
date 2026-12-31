"""詐賭巫師的字體：只打包畫面會用到的字，玩家名字改用裝置內建字體。改了畫面文字後要重跑：python3 tools/cheaty_fonts.py（需要 fonttools、brotli）"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)^\s*//.*$", "", s)
tt = (R / "tabletop.js").read_text("utf-8"); a = tt.index("詐賭巫師（Cheaty Mages!）"); b = tt.index("（The Quacks", a)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    cheaty: {"); j = rl.index("    },", i)
T = strip(tt[a:b]) + rl[i:j] + "".join(strip(p.read_text("utf-8")) for p in (R / "cheaty").glob("*.js")) + "問題回報房主把你移出了這個人已經離開中途換接手斷線重新連線音量測試聲音響聽不到檢查方法靜音喇叭有新版本更新獲勝開始進入房間準備好了等大家再玩一次回房間換遊戲最後排名第名並列知道了"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–−＋～")
(R / "cheaty" / "fonts").mkdir(exist_ok=True)
for w, n in (("Black", 900), ("Bold", 700)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/NotoSerifCJK-{w}.ttc"); f = [x for x in tc.fonts if "TC" in x["name"].getDebugName(1) + str(x["name"].getDebugName(16))][0]
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"; p = R / "cheaty" / "fonts" / f"serif-{n}.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
