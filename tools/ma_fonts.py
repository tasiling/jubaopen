"""現代藝術的字體：設計圖的明體用思源宋體（Noto Serif CJK TC），只打包畫面會用到的字，玩家名字裡沒有的字改用裝置內建字體。
改了畫面文字、規則文字後要重跑：python3 tools/ma_fonts.py（需要 fonttools、brotli）"""
import os, pathlib, re
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)(^|\s)//.*$", "", s)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    modernart: {"); j = rl.index("\n    },", i)
T = strip((R / "modernart.js").read_text("utf-8")) + rl[i:j] + strip((R / "modernart" / "view.js").read_text("utf-8")) + "問題回報音量測試聲音響聽不到檢查方法靜音喇叭快普通慢很房主把你移出了這個人已經離開中途換接手斷線重新連線的瀏覽器讓網頁調整請用手機側邊鍵玩家第一二三四五" + "暫不出價金錢"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–−·＋＝")
(R / "modernart" / "fonts").mkdir(exist_ok=True)
for w, n in (("Black", 900), ("Bold", 700)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/NotoSerifCJK-{w}.ttc"); f = [x for x in tc.fonts if "TC" in x["name"].getDebugName(1) + str(x["name"].getDebugName(16))][0]
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"; p = R / "modernart" / "fonts" / f"serif-{n}.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
