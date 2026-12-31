"""演化論的字體：設計圖用的是黑體，只打包畫面會用到的字，玩家名字裡沒打包到的字改用裝置內建字體。改了畫面文字後要重跑：python3 tools/evolution_fonts.py（需要 fonttools、brotli）"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)(^|\s)//.*$", "", s)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    evolution: {"); j = rl.index("    },", i)
T = strip((R / "evolution.js").read_text("utf-8")) + rl[i:j] + strip((R / "evolution" / "view.js").read_text("utf-8"))
T += "問題回報快普通慢很慢音量測試聲音響聽不到檢查方法手機側邊的鍵瀏覽器不讓網頁調整請用靜音喇叭房主把你移出了這個人已經離開中途換接手斷線重新連線有新版本更新時間到輪到你了" + "全零弟弟妹妹小張阿輝美玲"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–＋－")
F = R / "evolution" / "fonts"; F.mkdir(exist_ok=True)
for w, n in (("Medium", 500), ("Black", 900)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/NotoSansCJK-{w}.ttc"); f = [x for x in tc.fonts if re.search(r"\bTC\b", x["name"].getDebugName(1) + " " + str(x["name"].getDebugName(16))) and "Mono" not in x["name"].getDebugName(1)][0]
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"; p = F / f"sans-{n}.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
