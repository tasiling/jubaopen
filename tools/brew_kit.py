#!/usr/bin/env python3
"""魔女的佳釀：產生元件展示頁到 /tmp/kit（只在本機看，不會進 docs/）"""
import pathlib, shutil, sys
ROOT = pathlib.Path(__file__).parent.parent; S = ROOT / "src" / "brew"; O = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/kit/site")
shutil.rmtree(O, ignore_errors=True); (O / "brew").mkdir(parents=True)
for d in ("img", "fonts"): shutil.copytree(S / d, O / "brew" / d)
js = "\n;\n".join((p.read_text("utf-8") for p in (S / "assets.js", S / "kit.js", ROOT / "dev" / "brew-kit.js")))
(O / "index.html").write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>元件展示</title><style>' + (S / "brew.css").read_text("utf-8") + """
body { margin: 0; background: #171210; } #kit { padding: 8px 14px 40px; min-height: 100vh; max-width: 430px; margin: 0 auto; } section { padding: 14px 0 26px; } .cap { font: 700 13px/1.6 var(--font-title); color: #B9A27C; margin-bottom: 14px; } .sp { height: 12px; } .sp.l { height: 24px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .row { display: flex; align-items: center; justify-content: space-between; margin-top: 16px; } .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px 9px; } .g3.st { gap: 22px 14px; } .g3.st p { margin: 9px 0 0; text-align: center; font: 700 14px/1.5 var(--font-title); } .g5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 7px; } .five { display: grid; grid-template-columns: repeat(5, 1fr); align-items: end; } .avs { display: flex; justify-content: space-between; } .herow { position: relative; display: grid; justify-items: center; } .rv { display: flex; flex-wrap: wrap; gap: 14px 22px; } .rv > div { display: flex; align-items: flex-end; } .rv b { font: 700 20px/1 var(--font-title); margin-left: 8px; }
</style><body class="bwx"><div id="kit"></div><script>""" + js + "</script></body></html>", "utf-8")
print(O)
