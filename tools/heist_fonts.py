"""柯爾特快車的字體：只打包畫面會用到的字（粗黑體 900 和 700），玩家名字裡沒有的字改用裝置內建字體。改了畫面文字、規則文字後要重跑：python3 tools/heist_fonts.py（需要 fonttools、brotli）"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)^\s*//.*$", "", s)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    heist: {"); j = rl.index("    },", i)
T = strip((R / "heist.js").read_text("utf-8")) + rl[i:j] + strip((R / "heist" / "view.js").read_text("utf-8")) + "問題回報房主把你移出了這個人已經離開中途換接手斷線重新連線音量測試聲音響聽不到檢查方法靜音喇叭有新版本更新獲勝開始進入房間準備好了等大家再玩一次回房間換遊戲最後排名第名並列知道了電腦思考中"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–−＋～★✕")
(R / "heist" / "fonts").mkdir(exist_ok=True)
for w, n in (("Black", 900), ("Bold", 700)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/NotoSansCJK-{w}.ttc"); f = [x for x in tc.fonts if "TC" in x["name"].getDebugName(1) + str(x["name"].getDebugName(16))][0]
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"; p = R / "heist" / "fonts" / f"sans-{n}.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
