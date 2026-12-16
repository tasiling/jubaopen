"""出包魔法師：把標題字體（思源黑體 Black）和石頭數字（Bitter）裁成只含遊戲用到的字，輸出到 src/abraca/fonts/。
改了 src/abraca/ 或規則裡的文字後重跑一次：python3 tools/abraca_fonts.py
兩套字體都是 SIL Open Font License，可以放進網站。需要 fonttools；沒有 brotli 套件時改用 node 壓縮。"""
import pathlib, re, subprocess, sys, types

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "abraca" / "fonts"
CJK = "/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc"
NUM = "/usr/share/fonts/truetype/google-fonts/ofl/bitter/Bitter[wght].ttf"
try:
    import brotli  # noqa: F401
except ImportError:
    m = types.ModuleType("brotli"); m.MODE_FONT = 2; m.MODE_GENERIC = 0; m.error = Exception
    JS = "const z=require('zlib');const c=[];process.stdin.on('data',d=>c.push(d)).on('end',()=>process.stdout.write(z.brotliCompressSync(Buffer.concat(c),{params:{[z.constants.BROTLI_PARAM_MODE]:2,[z.constants.BROTLI_PARAM_QUALITY]:11}})))"
    m.compress = lambda data, *a, **k: subprocess.run(["node", "-e", JS], input=bytes(data), stdout=subprocess.PIPE, check=True).stdout
    sys.modules["brotli"] = m
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont
from fontTools.varLib import instancer


def save(font, chars, name):
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.layout_features = ["kern", "tnum", "lnum"]; o.name_IDs = [0, 1, 2, 13, 14]; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(text=chars); s.subset(font); font.flavor = "woff2"; font.save(OUT / name)
    print(name, len(set(chars)), "字", (OUT / name).stat().st_size, "bytes")


text = "".join(re.sub(r"//[^\n]*", "", (ROOT / "src" / "abraca" / f).read_text(encoding="utf-8")) for f in ("view.js", "parts.js", "show.js", "fx.js"))
tt = (ROOT / "src" / "tabletop.js").read_text(encoding="utf-8"); text += tt[tt.index("var AB_SPELLS"):tt.index("Room.modes.abraca")]
chars = "".join(sorted({c for c in text if ord(c) > 0x2E7F} | set("玩家電腦全零弟弟妹妹") | {chr(i) for i in range(0x20, 0x7F)} | set("，。、！？：；／「」（）＋−・…")))
OUT.mkdir(parents=True, exist_ok=True)
tc = TTCollection(CJK); f = next(x for x in tc.fonts if "CJK TC" in (x["name"].getDebugName(1) or ""))
save(f, chars, "title.woff2")
save(instancer.instantiateVariableFont(TTFont(NUM), {"wght": 850}), "0123456789?", "num.woff2")
