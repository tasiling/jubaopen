"""瀏覽器整合測試：騙子酒吧（三人連線）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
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
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.2)
        return False
    names = ("全零", "弟弟", "妹妹")
    ps = [page() for _ in names]
    a = ps[0]
    a.fill("#name", names[0]); a.evaluate("localStorage.setItem(\'mk_lastMode\', \'liarbar\')"); a.click("[data-a=create]")
    a.wait_for_selector(".lobby-code", timeout=8000)
    code = a.inner_text(".lobby-code").strip()
    for p, n in zip(ps[1:], names[1:]):
        p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
    a.click("[data-a=setDevil][data-v=on]"); a.wait_for_timeout(800)
    check("有惡魔牌" in ps[1].inner_text("#app"), "騙子酒吧：等待室可以加惡魔牌，其他人看得到")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".lb-table", timeout=8000)
    check(all(p.locator(".lb-hand .lb-card").count() == 5 for p in ps), "騙子酒吧：每人 5 張手牌")
    t = [p for p in ps if p.locator("[data-a=lbSel]").count()][0]
    t.locator("[data-a=lbSel]").nth(0).click(); t.locator("[data-a=lbSel]").nth(1).click()
    check("蓋牌打出 2 張" in t.inner_text("[data-a=lbPlay]"), "騙子酒吧：選兩張牌")
    t.click("[data-a=lbPlay]")
    check(wait_for(lambda: any(p.locator("[data-a=lbCall]").count() for p in ps if p is not t)), "騙子酒吧：下一位可以喊騙子")
    nx = [p for p in ps if p.locator("[data-a=lbCall]").count()][0]
    check("蓋上 2 張" in nx.inner_text("#app"), "騙子酒吧：大家看到出了幾張")
    nx.click("[data-a=lbCall]")
    check(wait_for(lambda: a.locator(".lb-hand .lb-card.truth, .lb-hand .lb-card.lie").count() == 2, 5000), "騙子酒吧：喊騙子後翻開那兩張")
    a.screenshot(path=SHOTS + "lb_reveal.png", full_page=True)
    check(wait_for(lambda: "空包彈" in a.inner_text("#app") or "砰" in a.inner_text("#app"), 8000), "騙子酒吧：開槍結果")
    a.screenshot(path=SHOTS + "lb_shot.png", full_page=True)
    check(wait_for(lambda: "第 2 輪" in a.inner_text("#app") or a.locator("[data-a=lbSel]").count() or "獲勝" in a.inner_text("#app"), 10000), "騙子酒吧：進入下一輪")
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
