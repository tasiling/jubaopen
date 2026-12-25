"""主介面的遊戲名稱字體：思源宋體 Black（Noto Serif CJK TC，SIL Open Font License），只打包遊戲名稱、房號和「你的回合」「遊戲結束」會用到的字。
新增遊戲或改遊戲名稱後要重跑：python3 tools/hall_fonts.py（需要 fonttools 和 brotli）"""
import re, os, pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection
R = pathlib.Path(__file__).resolve().parent.parent / "src"; app = (R / "app.js").read_text("utf-8"); i = app.index("var MODES = {"); j = app.index("var MODE_NAME", i)
T = "".join(re.findall(r'name: "([^"]+)"', app[i:j])) + "遊戲櫃規則選頭像款" + "你的回合遊戲結束" + "連線！賓果！"
ch = set(T) | set(map(chr, range(0x20, 0x7F)))
(R / "hall" / "fonts").mkdir(parents=True, exist_ok=True)
tc = TTCollection("/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc"); f = [x for x in tc.fonts if "TC" in x["name"].getDebugName(1) + str(x["name"].getDebugName(16))][0]
o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum", "tnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"
p = R / "hall" / "fonts" / "title.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
