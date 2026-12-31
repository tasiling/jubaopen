"""花磚物語的字體：思源宋體（Noto Serif CJK TC，SIL Open Font License），只打包畫面會用到的字；玩家名字裡沒打包到的字改用裝置內建字體。
改了畫面文字後要重跑：python3 tools/azulx_fonts.py（需要 fonttools 和 brotli）"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)^\s*//.*$", "", s)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    azul: {"); j = rl.index("    },", i)
T = strip((R / "azul.js").read_text("utf-8")) + rl[i:j] + strip((R / "azulx" / "view.js").read_text("utf-8"))
T += "問題回報房主把你移出了這個人已經離開中途換接手斷線重新連線音量測試聲音響聽不到檢查方法靜音喇叭有新版本更新獲勝開始進入房間阿財小福旺旺招財快普通慢很聽牌中最後一輪待行動已完賽本局結束即將公布結果全員請完成剩餘有玩家快排滿一橫列格"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–◆−")
(R / "azulx" / "fonts").mkdir(parents=True, exist_ok=True)
for w, n in (("Bold", 700), ("Black", 900)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/NotoSerifCJK-{w}.ttc"); f = [x for x in tc.fonts if "TC" in x["name"].getDebugName(1) + str(x["name"].getDebugName(16))][0]
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"
    p = R / "azulx" / "fonts" / f"serif-{n}.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
