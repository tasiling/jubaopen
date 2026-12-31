"""霧港宅邸的字體：只打包畫面會用到的字（畫面、房間流程、推理案件引擎裡的線索和規則句子），玩家名字改用裝置內建字體。
改了畫面文字後要重跑：python3 tools/mystery_fonts.py（需要 fonttools、brotli）"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)^\s*//.*$", "", s)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    mystery: {"); j = rl.index("    },", rl.index("    mytrade: {"))
T = strip((R / "mystery" / "view.js").read_text("utf-8")) + strip((R / "mystery" / "mode.js").read_text("utf-8")) + (R / "mystery" / "engine.js").read_text("utf-8") + rl[i:j]
T += "問題回報房主把你移出了這個人已經離開中途換接手斷線重新連線音量測試聲音響聽不到檢查方法靜音喇叭有新版本更新獲勝開始進入房間準備好了等大家再玩一次回房間換遊戲最後排名第名並列知道了秒後"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–○✗✓")
(R / "mystery" / "fonts").mkdir(exist_ok=True)
for w, n in (("Black", 900), ("Bold", 700)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/NotoSerifCJK-{w}.ttc"); f = [x for x in tc.fonts if "TC" in x["name"].getDebugName(1) + str(x["name"].getDebugName(16))][0]
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"; p = R / "mystery" / "fonts" / f"serif-{n}.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
