"""禁制之島的字體：設計圖用的是楷體，用霞鶩文楷 TC Bold（LXGW WenKai TC，SIL Open Font License），只打包畫面會用到的字；玩家名字裡沒打包到的字改用裝置內建字體。
改了畫面文字、規則文字後要重跑：python3 tools/island_fonts.py 字體檔（需要 fonttools、brotli；字體檔從 https://github.com/google/fonts/tree/main/ofl/lxgwwenkaitc 下載 LXGWWenKaiTC-Bold.ttf）"""
import os, pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)(^|\s)//.*$", "", s)
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    island: {"); j = rl.index("    },", i)
T = strip((R / "island.js").read_text("utf-8")) + rl[i:j] + strip((R / "island" / "view.js").read_text("utf-8"))
T += "問題回報音量測試聲音響聽不到檢查方法手機側邊的鍵瀏覽器不讓網頁調整請用靜音喇叭房主把你移出了這個人已經離開中途換接手斷線重新連線有新版本更新時間到輪到你了" + "全零弟弟妹妹表哥表姊小張阿輝美玲玩家一二三四五六七八九十"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–＋－～")
F = R / "island" / "fonts"; F.mkdir(exist_ok=True)
f = TTFont(sys.argv[1]); miss = sorted(x for x in ch if ord(x) not in f.getBestCmap())
o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"; p = F / "kai-700.woff2"; f.save(p)
print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB", "字體裡沒有：" + "".join(miss) if miss else "")
