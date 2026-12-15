# 改了 src/logo.js 之後重新產生圖示：python3 tools/make_icons.py
import pathlib, subprocess, tempfile
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
tmp = pathlib.Path(tempfile.mkdtemp())
subprocess.run(["node", str(root / "tools/icons_gen.js"), str(tmp)], check=True)
(root / "src/favicon.svg").write_text((tmp / "favicon.svg").read_text(encoding="utf-8"), encoding="utf-8")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for name, size in [("icon-180.png", 180), ("icon-512.png", 512)]:
        p = br.new_page(viewport={"width": size, "height": size})
        p.set_content('<body style="margin:0">' + (tmp / "app-icon.svg").read_text(encoding="utf-8") + "</body>")
        p.evaluate("s => { const e = document.querySelector('svg'); e.setAttribute('width', s); e.setAttribute('height', s); }", size)
        p.screenshot(path=str(root / "src" / name))
    br.close()
print("已更新 src/favicon.svg、src/icon-180.png、src/icon-512.png")
