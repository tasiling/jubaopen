"""瘟疫危機的字體：標題和按鈕用明體、內文和地圖名稱用黑體，只打包畫面會用到的字，玩家名字裡沒打包到的字改用裝置內建字體。
改了畫面文字後要重跑：python3 tools/pandemic_fonts.py（需要 fonttools、brotli）"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)(^|\s)//.*$", "", s)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    pandemic: {"); j = rl.index("    },", i)
V = strip((R / "pandemic" / "view.js").read_text("utf-8")); E = strip((R / "pandemic.js").read_text("utf-8")); COMMON = "全零弟弟妹妹小張阿輝美玲表哥"
T = E + rl[i:j] + V + "問題回報音量測試聲音響聽不到檢查方法手機側邊的鍵瀏覽器不讓網頁調整請用靜音喇叭房主把你移出了這個人已經離開中途換接手斷線重新連線有新版本更新時間到輪到你了" + COMMON
cjk = lambda s: {x for x in s if ord(x) > 0x2E7F}; base = set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→←–＋－")
F = R / "pandemic" / "fonts"; F.mkdir(exist_ok=True)
for fam, w, name, ch in (("Serif", "Black", "serif-900", cjk(V + E + COMMON)), ("Sans", "Medium", "sans-500", cjk(T)), ("Sans", "Bold", "sans-700", cjk(T))):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/Noto{fam}CJK-{w}.ttc"); f = [x for x in tc.fonts if re.search(r"\bTC\b", x["name"].getDebugName(1) + " " + str(x["name"].getDebugName(16))) and "Mono" not in x["name"].getDebugName(1)][0]
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch | base)); s.subset(f); f.flavor = "woff2"; p = F / f"{name}.woff2"; f.save(p); print(p.name, len(ch | base), "字", round(os.path.getsize(p) / 1024), "KB")
