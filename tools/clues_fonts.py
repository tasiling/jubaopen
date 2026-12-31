"""13道線索的字體：只打包畫面會用到的字，玩家名字改用裝置內建字體。改了畫面文字後要重跑：python3 tools/clues_fonts.py"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; strip = lambda s: re.sub(r"(?m)^\s*//.*$", "", s)
tt = (R / "tabletop.js").read_text("utf-8"); a = tt.index("13道線索（13 Clues）"); b = tt.index("詐賭巫師（Cheaty Mages!）")
rl = (R / "rules.js").read_text("utf-8"); i = rl.index("    clues13: {"); j = rl.index("    },", i)
T = strip(tt[a:b]) + rl[i:j] + "".join(strip(p.read_text("utf-8")) for p in (R / "clues").glob("*.js")) + "問題回報房主把你移出了這個人已經離開中途換接手斷線重新連線音量測試聲音響聽不到檢查方法靜音喇叭有新版本更新"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→↓↑–")
(R / "clues" / "fonts").mkdir(exist_ok=True)
for fam, w, n in (("Serif", "Black", 900), ("Serif", "Bold", 700), ("Sans", "Bold", 700), ("Sans", "Regular", 400)):
    tc = TTCollection(f"/usr/share/fonts/opentype/noto/Noto{fam}CJK-{w}.ttc"); k = [q for q, f in enumerate(tc.fonts) if "TC" in f["name"].getDebugName(1) + str(f["name"].getDebugName(16)) and "Mono" not in f["name"].getDebugName(1)][0]
    f = tc.fonts[k]; o = subset.Options(); o.flavor = "woff"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff"; out = R / "clues" / "fonts" / f"{fam.lower()}-{n}.woff"; f.save(out); print(out.name, len(ch), "字", round(os.path.getsize(out) / 1024), "KB")
