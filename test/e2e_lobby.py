"""瀏覽器整合測試：娛樂聚寶盆的首頁、房間、遊戲櫃、許願、再玩一次、回房間換遊戲。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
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
    a, b, c = page(), page(), page()
    check("娛樂" in a.inner_text("#app") and "聚寶盆" in a.inner_text("#app"), "首頁：招牌是娛樂聚寶盆")
    check(a.title() == "娛樂聚寶盆", "首頁：分頁標題")
    check(a.locator("[data-a=homeMode]").count() == 0, "首頁：不用先選遊戲")
    a.wait_for_timeout(600)
    a.screenshot(path=SHOTS + "jb_home.png", full_page=True)
    a.fill("#name", "全零"); a.click("[data-a=create]")
    a.wait_for_selector(".lobby-code", timeout=8000)
    code = a.inner_text(".lobby-code").strip()
    check("音樂殺" in a.inner_text(".now-name"), "房間：第一次開房預設是音樂殺")
    for p, n in ((b, "弟弟"), (c, "妹妹")):
        p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
    check(wait_for(lambda: a.locator(".list-pl").count() == 3), "房間：三個人都進來了")
    check(a.locator(".tab").count() == 7, "遊戲櫃：七個分類")
    a.click("[data-a=lobbyTab][data-v=cards]")
    check(a.locator(".gcard").count() == 19 and "現代藝術" in a.inner_text(".games") and "我是大老闆" in a.inner_text(".games") and "眾說紛雲" in a.inner_text(".games") and "UNO" in a.inner_text(".games") and "古堡庸醫" in a.inner_text(".games") and "璀璨寶石" in a.inner_text(".games") and "花磚物語" in a.inner_text(".games"), "遊戲櫃：卡牌桌遊有十九款")
    a.click("[data-a=pickGame][data-v=uno]")
    check(wait_for(lambda: "UNO" in b.inner_text(".now-name")), "房主點 UNO，其他人看到現在要玩 UNO")
    check("可以疊加" in a.inner_text(".hl-set"), "房主看得到 UNO 的設定")
    check("同顏色" in a.inner_text(".gi-intro"), "現在要玩：顯示遊戲簡介")
    check(a.locator(".rules-card .steps li").count() >= 3 and "勝利條件" in a.inner_text(".rules-card"), "遊戲規則：獨立一張卡，有步驟和怎麼贏")
    check(b.locator(".rules-card").count() == 1, "非房主也看得到遊戲規則")
    check(b.locator("[data-a=start]").count() == 0 and "等房主按開始" in b.inner_text("#app"), "非房主沒有開始鍵")
    b.click("[data-a=lobbyTab][data-v=talk]")
    b.click("[data-a=pickGame][data-v=liarbar]")
    check(wait_for(lambda: "想玩騙子酒吧" in a.inner_text("#app")), "弟弟許願騙子酒吧，房主看得到")
    a.click("[data-a=lobbyTab][data-v=talk]")
    check(wait_for(lambda: "弟弟" in a.inner_text("[data-a=pickGame][data-v=liarbar]")), "遊戲櫃上顯示誰許願")
    check("UNO" in b.inner_text(".now-name"), "許願不會換掉房主選的遊戲")
    a.wait_for_timeout(400)
    a.screenshot(path=SHOTS + "jb_lobby_host.png", full_page=True)
    b.screenshot(path=SHOTS + "jb_lobby_guest.png", full_page=True)
    a.click("[data-a=pickGame][data-v=liarbar]")
    check(wait_for(lambda: "騙子酒吧" in c.inner_text(".now-name")), "房主改成騙子酒吧")
    a.click("[data-a=start]")
    a.wait_for_selector(".game-pill", timeout=8000); a.wait_for_timeout(300)
    a.click(".game-pill")
    check(wait_for(lambda: a.locator(".rules-card").count() == 1 and "騙子" in a.inner_text(".rules-card")), "遊戲中：點遊戲名稱打開規則")
    a.click(".nx-sheet .nx-x")
    check(wait_for(lambda: a.locator(".rules-card").count() == 0), "遊戲中：規則可以收起來")
    for p in (a, b, c): p.wait_for_selector(".m-liarbar .stage", timeout=8000)
    check("想玩騙子酒吧" not in a.inner_text("#app"), "開始騙子酒吧後，弟弟的許願清掉")
    check("騙子酒吧" in a.inner_text(".nx-top") and a.locator(".nx-top .nx-menu").count() == 1, "遊戲中上方有遊戲名和選單")
    a.wait_for_timeout(3500)
    a.screenshot(path=SHOTS + "jb_ingame.png", full_page=True)
    check(a.evaluate("window.MK_TEST_END()"), "（測試）直接結束這局")
    check(wait_for(lambda: a.locator("[data-a=again]").count() and a.locator("[data-a=restart]").count()), "結束畫面：房主有再玩一次、回房間換遊戲")
    check("等待房主選擇" in b.inner_text("#app"), "結束畫面：其他人等房主決定")
    a.screenshot(path=SHOTS + "jb_end.png", full_page=True)
    a.click("[data-a=again]")
    check(wait_for(lambda: all(p.locator(".lb-table").count() for p in (a, b, c)) and not a.locator("[data-a=again]").count()), "再玩一次：大家直接開新的一局騙子酒吧")
    a.evaluate("window.MK_TEST_END()")
    wait_for(lambda: a.locator("[data-a=restart]").count())
    a.click("[data-a=restart]")
    check(wait_for(lambda: all(p.locator(".lobby-code").count() for p in (a, b, c))), "回房間換遊戲：大家回到房間")
    check(a.inner_text(".lobby-code").strip() == code and a.locator(".list-pl").count() == 3, "回到同一個房間，人都還在")
    a.click("[data-a=lobbyTab][data-v=listen]")
    a.click("[data-a=pickGame][data-v=quiz]")
    check(wait_for(lambda: "音樂快問快答" in c.inner_text(".now-name")), "換成音樂快問快答")
    for p in (a, b, c): p.close()
    d = page()
    d.evaluate("localStorage.setItem('mk_lastMode', 'nimmt')")
    d.fill("#name", "測試"); d.click("[data-a=create]")
    d.wait_for_selector(".lobby-code", timeout=8000)
    check("誰是牛頭王" in d.inner_text(".now-name") and d.locator(".tab.on.g-cards").count() == 1, "開新房間時，預設是上次玩的遊戲，分類也跟著切過去")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
