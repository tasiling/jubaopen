"""瀏覽器整合測試：德國心臟病、UNO（三人連線）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)

urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE)
        return p
    def setup(mode, names):
        ps = [page() for _ in names]
        a = ps[0]
        a.fill("#name", names[0]); a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, n in zip(ps[1:], names[1:]):
            p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        a.wait_for_timeout(800)
        return ps
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.2)
        return False

    # ───── 德國心臟病 ─────
    ps = setup("halli", ("全零", "弟弟", "妹妹"))
    a = ps[0]
    check("遊戲時間" in a.inner_text("#app"), "德國心臟病：等待室可以選遊戲時間")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".hg-table", timeout=8000)
    check(all(p.locator(".hg-seat").count() == 3 for p in ps), "德國心臟病：三個人的牌位都在")
    flipped = 0
    for _ in range(6):
        t = [p for p in ps if p.locator("[data-a=hgFlip]").count()]
        if not t: time.sleep(0.4); continue
        t[0].click("[data-a=hgFlip]"); flipped += 1; time.sleep(0.6)
    check(flipped >= 4 and a.locator(".hg-card:not(.empty)").count() >= 2, f"德國心臟病：輪流翻牌（翻了 {flipped} 次）")
    ps[1].click("[data-a=hgRing]")
    check(wait_for(lambda: "收取" in a.inner_text("#app") or "按錯" in a.inner_text("#app"), 5000), "德國心臟病：按鈴後公布結果")
    a.screenshot(path=SHOTS + "hg_table.png", full_page=True)
    check(wait_for(lambda: any(p.locator("[data-a=hgFlip]").count() for p in ps), 6000), "德國心臟病：結算完繼續翻牌")
    for p in ps: p.close()

    # ───── UNO ─────
    ps = setup("uno", ("全零", "弟弟", "妹妹"))
    a = ps[0]
    check("局數" in a.inner_text("#app"), "UNO：等待室可以選局數")
    check("可以疊加" in ps[1].inner_text("#app"), "UNO：等待室有 +2／+4 疊加選項，預設可以疊加")
    a.click("[data-a=setUnoStack][data-v=off]")
    check(wait_for(lambda: "+2／+4 不疊加" in ps[1].inner_text("#app")), "UNO：改成不疊加，其他人看得到")
    a.click("[data-a=setUnoStack][data-v=on]")
    check(wait_for(lambda: "+2／+4 可以疊加" in ps[2].inner_text("#app")), "UNO：改回可以疊加")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".uno-hand", timeout=8000)
    check(all(p.locator(".uno-hand .uno-card").count() == 7 for p in ps), "UNO：每人 7 張手牌")
    seen_stack = False
    for i in range(10):
        if not wait_for(lambda: any(p.locator("[data-a=unoDraw], [data-a=unoPass]").count() for p in ps), 5000): break
        t = [p for p in ps if p.locator("[data-a=unoDraw], [data-a=unoPass]").count()][0]
        before = t.inner_html(".uno-hand") # 功能牌是圖案，比對文字看不出變化
        if "累積" in t.inner_text(".head"):
            seen_stack = True
            check("抽取 " in t.inner_text("[data-a=unoDraw]") and "請疊加或抽取" in t.inner_text(".head"), "UNO：被 +2 時出現「抽 N 張」按鈕")
            t.screenshot(path=SHOTS + "uno_stack.png", full_page=True)
        plays = t.locator("[data-a=unoPlay]")
        if plays.count():
            pick = [k for k in range(plays.count()) if "+" in plays.nth(k).inner_text()]
            plays.nth(pick[0] if pick else 0).click()
            if t.locator("[data-a=unoColor]").count(): t.locator("[data-a=unoColor][data-v=r]").click()
        else:
            t.click("[data-a=unoDraw]")
            if t.locator("[data-a=unoPass]").count(): t.click("[data-a=unoPass]")
        check(wait_for(lambda: not t.locator("[data-a=unoDraw], [data-a=unoPass]").count() or t.inner_html(".uno-hand") != before, 5000), f"UNO：第 {i + 1} 手出牌或抽牌後換人")
        time.sleep(0.4)
    print("（這次對局" + ("有" if seen_stack else "沒有") + "出現疊加）")
    a.screenshot(path=SHOTS + "uno_table.png", full_page=True)
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
