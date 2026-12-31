# 新版本提示：網站更新（version.txt 改變）後，房間裡的頁面出現「更新」提示，按下去重新整理後還在同一個房間
import sys, time, urllib.request, shutil
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = "http://localhost:8800"; DIST = sys.argv[1] if len(sys.argv) > 1 else "/tmp/mk2dist"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
orig = open(DIST + "/version.txt").read()
urllib.request.urlopen(BASE + "/_reset")
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE)
        p.fill("#name", "全零"); p.click("[data-a=create]"); p.wait_for_selector(".lobby-code")
        code = p.inner_text(".lobby-code").strip()
        p.wait_for_timeout(5000)
        check(p.locator(".update-bar").count() == 0, "版本一樣時不顯示更新提示")
        open(DIST + "/version.txt", "w").write("abcdef1234")
        p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        check(p.wait_for_selector(".update-bar", timeout=5000) is not None, "網站更新後，房間裡出現「有新版本」提示")
        open(DIST + "/version.txt", "w").write(orig)
        with p.expect_navigation(timeout=30000): p.click("[data-a=reloadApp]")  # 伺服器版會先把新的首頁存進裝置才重新整理（src/flow.js 的 freshPage）
        p.wait_for_selector(".lobby-code", timeout=10000)
        check(p.inner_text(".lobby-code").strip() == code and p.locator(".update-bar").count() == 0, "按更新後重新整理，還在同一個房間")
        br.close()
finally:
    open(DIST + "/version.txt", "w").write(orig)
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
