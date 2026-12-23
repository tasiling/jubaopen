"""瀏覽器整合測試：開場標題。用 sh test/run_intro.sh 執行（測試站要用 --intro 建置）"""
import os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8802"
SHOTS = "/tmp/rshots/"; os.makedirs(SHOTS, exist_ok=True)
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE); return p
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.1)
        return False
    a, b = page(), page()
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
    code = a.inner_text(".lobby-code").strip()
    b.fill("#name", "弟弟"); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000)
    wait_for(lambda: a.locator(".list-pl").count() == 2)
    def start(group, mode):
        a.click("[data-a=lobbyTab][data-v=%s]" % group); a.click("[data-a=pickGame][data-v=%s]" % mode)
        a.wait_for_selector("[data-a=start]:not([disabled])", timeout=8000); time.sleep(.4); a.click("[data-a=start]")
        for p in (a, b): p.wait_for_selector(".intro-card", timeout=10000)
    start("listen", "guess"); t0 = time.time()
    n = int(a.inner_text(".intro-count b"))
    check(13 <= n <= 15, "猜歌：標題停 15 秒（剛打開顯示 %d）" % n)
    check("猜歌" in b.inner_text(".intro-title") and len(b.inner_text(".intro-text")) > 10 and "勝利條件" in b.inner_text(".intro-card"), "標題頁有遊戲名稱、簡介、怎麼贏")
    check(b.evaluate("document.documentElement.scrollWidth") <= 390, "標題頁沒有超出手機寬度")
    check(b.evaluate("getComputedStyle(document.getElementById('banner')).display") == "none", "標題頁沒有另外跳大字")
    a.screenshot(path=SHOTS + "intro_guess.png", full_page=True)
    check(b.locator("[data-a=introGo]").count() == 0, "其他人沒有直接開始的按鈕")
    b.click("[data-a=introReady]")
    check(wait_for(lambda: "✅" in a.inner_text(".intro-who") or a.locator(".intro-who .ok").count() == 1), "弟弟準備好了，房主看得到")
    time.sleep(3.5); check(a.locator(".intro-card").count() == 1, "還有人沒按，繼續等")
    b.screenshot(path=SHOTS + "intro_ready.png", full_page=True)
    check(wait_for(lambda: a.locator("[data-a=guess]").count() == 4, 15000) and 13 < time.time() - t0 < 18, "時間到自動開始第一題（%.1f 秒）" % (time.time() - t0))
    check(a.evaluate("getComputedStyle(document.getElementById('banner')).display") == "none", "開始後沒有大字蓋住題目")
    a.evaluate("window.MK_TEST_END()"); a.wait_for_selector("[data-a=again]", timeout=8000); a.click("[data-a=again]")
    for p in (a, b): p.wait_for_selector(".intro-card", timeout=8000)
    t0 = time.time(); a.click("[data-a=introReady]"); b.click("[data-a=introReady]")
    check(wait_for(lambda: a.locator("[data-a=guess]").count() == 4, 8000) and time.time() - t0 < 6.5, "再玩一次：大家都準備好，3 秒後開始（%.1f 秒）" % (time.time() - t0))
    a.evaluate("window.MK_TEST_END()"); a.wait_for_selector("[data-a=restart]", timeout=8000); a.click("[data-a=restart]"); a.wait_for_selector(".lobby-code", timeout=8000)
    start("cards", "uno"); n = int(a.inner_text(".intro-count b"))
    check(6 <= n <= 8, "UNO：標題停 8 秒（剛打開顯示 %d）" % n)
    a.screenshot(path=SHOTS + "intro_uno.png", full_page=True)
    a.click("[data-a=introGo]"); t0 = time.time()
    check(wait_for(lambda: b.locator(".uno-hand").count() == 1, 6000), "房主直接開始（%.1f 秒）" % (time.time() - t0))
    a.click("[data-a=abort]"); a.click("[data-a=abortYes]"); b.wait_for_selector(".lobby-code", timeout=8000)
    start("sing", "relay"); a.click("[data-a=abortYes]")
    check(wait_for(lambda: a.locator(".lobby-code").count() and b.locator(".lobby-code").count()), "標題頁可以先不玩，大家回等待室")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
