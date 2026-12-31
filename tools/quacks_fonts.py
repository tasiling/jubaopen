"""古堡庸醫的字體：只打包畫面會用到的字，玩家名字改用裝置內建字體。改了畫面文字後要重跑：python3 tools/quacks_fonts.py"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)^\s*//.*$", "", s)
tt = (R / "tabletop.js").read_text("utf-8"); a = tt.index("古堡庸醫（The Quacks"); b = tt.index("幽靈筆跡（Phantom Ink）")
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    quacks: {"); j = rl.index("    },", i)
T = strip(tt[a:b]) + rl[i:j] + "".join(strip(p.read_text("utf-8")) for p in (R / "quacks").glob("*.js")) + "問題回報房主把你移出了這個人已經離開中途換接手斷線重新連線音量測試聲音響聽不到檢查方法靜音喇叭有新版本更新獲勝開始進入房間"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–◆")
(R / "quacks" / "fonts").mkdir(exist_ok=True)
def save(f, chars, out):
    o = subset.Options(); o.flavor = "woff"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(chars)); s.subset(f); f.flavor = "woff"; p = R / "quacks" / "fonts" / out; f.save(p); print(out, len(chars), "字", round(os.path.getsize(p) / 1024), "KB")
for w, n in (("Bold", 700), ("SemiBold", 600)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/NotoSerifCJK-{w}.ttc"); k = [q for q, f in enumerate(tc.fonts) if "TC" in f["name"].getDebugName(1) + str(f["name"].getDebugName(16))][0]
    save(tc.fonts[k], ch, f"serif-{n}.woff")
# 數字用 Crimson Text（SIL Open Font License）
C = "/usr/share/fonts/truetype/google-fonts/ofl/crimsontext/CrimsonText-"
save(TTFont(C + "Bold.ttf"), set("0123456789/+-×%,. "), "num-700.woff")
save(TTFont(C + "BoldItalic.ttf"), set("0123456789/+-×%,. "), "num-700i.woff")  # 分數、金幣用斜體金字
