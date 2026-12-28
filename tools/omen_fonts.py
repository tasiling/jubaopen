"""異變奇談的標題字體（明體）：只打包標題會用到的字——各主題的名稱、地點、角色、物品、關鍵物、事件、劇本名稱，加上 view.js 裡的介面文字。
內文用裝置內建的黑體。改了名稱或介面標題後要重跑：python3 tools/omen_fonts.py（需要 fonttools、brotli、node）"""
import re, os, pathlib, subprocess
from fontTools import subset
from fontTools.ttLib import TTCollection
ROOT = pathlib.Path(__file__).resolve().parent.parent; R = ROOT / "src"
JS = """const OM=require('./tools/omen_lib.js').OM;let s='';for(const [t] of OM.THEMES){const Q=OM.packs[t];s+=Q.name+Object.values(Q.cards).join('')+Object.values(Q.sides).join('');for(const k of ['tiles','chars','items','omens','events'])for(const x of Object.values(Q[k]))s+=x.n;for(const k in Q.text)if(/^scn\\..*title$/.test(k))s+=Q.text[k];}console.log(s)"""
T = subprocess.run(["node", "-e", JS], cwd=ROOT, capture_output=True, text=True, check=True).stdout + re.sub(r"(?m)(^|\s)//.*$", "", (R / "omen/view.js").read_text("utf-8")) + "阿北小石朵朵老周七七全零弟弟妹妹"
ch = {x for x in T if ord(x) > 0x2E7F} | set(map(chr, range(0x20, 0x7F))) | set("「」『』，。！？：；、・…—（）／％×→")
F = R / "omen" / "fonts"; F.mkdir(exist_ok=True)
tc = TTCollection("/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"); f = [x for x in tc.fonts if re.search(r"\bTC\b", str(x["name"].getDebugName(1)) + " " + str(x["name"].getDebugName(16)))][0]
o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "lnum"]; s = subset.Subsetter(o); s.populate(text="".join(ch)); s.subset(f); f.flavor = "woff2"; p = F / "serif-700.woff2"; f.save(p); print(p.name, len(ch), "字", round(os.path.getsize(p) / 1024), "KB")
