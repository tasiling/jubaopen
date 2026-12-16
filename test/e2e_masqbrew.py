"""瀏覽器整合測試：化妝舞會、魔女的佳釀（三人連線）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)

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
    def setup(mode):
        urllib.request.urlopen(BASE + "/_reset")
        names = ("全零", "弟弟", "妹妹")
        ps = [page() for _ in names]
        a = ps[0]
        a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.fill("#name", names[0]); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, n in zip(ps[1:], names[1:]):
            p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == 3)
        return ps
    def coins(p):
        return [int(x.inner_text().replace("💰", "").strip()) for x in p.locator(".mq-seat .coins").all()]

    # ── 化妝舞會 ──
    ps = setup("masq")
    a = ps[0]
    check("面具組合" in a.inner_text(".now") and "化妝舞會" in ps[1].inner_text(".now-name"), "化妝舞會：房間裡可以選面具組合")
    a.click("[data-a=setMasqSet][data-v=random]")
    check(wait_for(lambda: "隨機面具" in ps[2].inner_text("#app")), "化妝舞會：改成隨機面具，其他人看得到")
    a.click("[data-a=setMasqSet][data-v=classic]")
    wait_for(lambda: "經典面具" in ps[2].inner_text("#app"))
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".mq-seats", timeout=8000)
    check(all(p.locator(".mq-seats .mq-face").count() == 3 and p.locator(".mq-center .mq-face").count() == 3 for p in ps), "化妝舞會：開場大家看得到 3 人和中間 3 張面具")
    a.wait_for_timeout(1500); a.screenshot(path=SHOTS + "mq_open.png", full_page=True)
    check(wait_for(lambda: all(p.locator(".mq-seats .mq-back").count() == 3 for p in ps), 12000), "化妝舞會：面具蓋起來")
    check("你最後一次看到自己是" in ps[1].inner_text("#app"), "化妝舞會：提示自己最後看到的面具")
    for i in range(4):
        wait_for(lambda: any(p.locator("[data-a=mqMode][data-v=swap]").count() for p in ps))
        t = [p for p in ps if p.locator("[data-a=mqMode][data-v=swap]").count()][0]
        if i == 0: check(t.locator("[data-a=mqLook][disabled]").count() == 1, "化妝舞會：前 4 回合不能偷看")
        t.click("[data-a=mqMode][data-v=swap]"); t.locator("[data-a=mqTarget]").first.click(); t.click("[data-a=mqSwap][data-v=\"%d\"]" % (1 if i % 2 == 0 else 0))
        check(wait_for(lambda: "交換（或假裝交換）" in ps[(i + 1) % 3].inner_text("#app")), f"化妝舞會：第 {i + 1} 回合交換，大家看到")
        time.sleep(0.3)
    wait_for(lambda: any(p.locator("[data-a=mqMode][data-v=announce]:not([disabled])").count() for p in ps))
    t = [p for p in ps if p.locator("[data-a=mqMode][data-v=announce]:not([disabled])").count()][0]
    before = sum(coins(a))
    t.click("[data-a=mqMode][data-v=announce]")
    t.screenshot(path=SHOTS + "mq_announce.png", full_page=True)
    t.click("[data-a=mqAnnounce][data-v=king]")
    for k in range(2):
        check(wait_for(lambda: any(p.locator("[data-a=mqClaim]").count() for p in ps)), f"化妝舞會：第 {k + 1} 位可以決定要不要反對")
        q = [p for p in ps if p.locator("[data-a=mqClaim]").count()][0]
        q.click("[data-a=mqClaim][data-v=\"0\"]")
        time.sleep(0.4)
    check(wait_for(lambda: sum(coins(a)) == before + 3), "化妝舞會：沒人反對，宣告國王的人拿 3 金幣")
    for p in ps: p.close()

    # ── 魔女的佳釀 ──
    ps = setup("brew")
    a = ps[0]
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".wb-grid", timeout=8000)
    check(all(p.locator(".wb-grid .wb-role").count() == 12 and p.locator(".wb-grid .wb-role.blocked").count() == 2 for p in ps), "魔女的佳釀：12 張角色，3 人時 2 張不能挑")
    check(a.locator(".wb-grid .wb-art svg use").count() == 12 and a.locator(".wb-shelf .wb-pic > svg").count() >= 6, "魔女的佳釀：12 張角色都有插圖，桌上有三種鍋子、金櫃、藥櫃、魔咒書")
    check(a.locator(".wb-rv").count() == 4 and a.locator(".wb-rv.on").count() == 0, "魔女的佳釀：樹枝上有 4 個烏鴉位置，開局都還沒停上來")
    check(all(p.evaluate("document.documentElement.scrollWidth") <= 390 for p in ps), "魔女的佳釀：手機寬度不會左右捲動")
    a.screenshot(path=SHOTS + "wb_pick.png", full_page=True)
    for p in ps:
        for el in p.locator("[data-a=wbToggle]").all()[:5]: el.click()
        if p is a: check(p.locator(".wb-slots i:not(.em)").count() == 5, "魔女的佳釀：挑好的 5 張放進下面的格子")
        p.click("[data-a=wbPick]")
    check(wait_for(lambda: any(p.locator("[data-a=wbLead]").count() for p in ps)), "魔女的佳釀：大家挑好後，帶頭的人出牌")
    seen_grab = False
    for rnd in range(3):
        wait_for(lambda: any(p.locator("[data-a=wbLead]").count() for p in ps))
        L = [p for p in ps if p.locator("[data-a=wbLead]").count()][0]
        L.locator("[data-a=wbLead]").first.click()
        check(wait_for(lambda: a.locator(".wb-table, .bw-grab").count() == 1), f"魔女的佳釀：第 {rnd + 1} 輪桌上顯示出的角色")
        for _ in range(6):
            time.sleep(0.4)
            f = [p for p in ps if p.locator(".bw-acts").count()]
            if f:
                x = f[0]
                if not seen_grab:
                    seen_grab = True
                    check(x.locator(".bw-heroin .bw-card").count() == 1 and x.locator(".bw-holder b").inner_text() != "" and x.locator(".bw-call").count() == 2, "魔女的佳釀：搶角色畫面有大牌、目前持有者、其他兩人的喊話")
                    check(x.evaluate("document.documentElement.scrollHeight <= innerHeight + 1 && document.querySelector('.bw-acts').getBoundingClientRect().bottom <= innerHeight"), "魔女的佳釀：搶角色的兩個按鈕都在畫面裡，不用捲動")
                    x.click("[data-a='x.sheet'][data-v=table]"); check(x.locator(".bw-pots .bw-prop").count() == 3 and x.locator(".bw-vaults .bw-prop").count() == 2, "魔女的佳釀：可以打開桌面看鍋子和櫃子"); x.locator(".bw-drawer .dh .bw-link").click()
                    w = [q for q in ps if q is not x][0]
                    check(w.locator(".bw-acts").count() == 0 and w.locator(".bw-wait").count() == 1, "魔女的佳釀：沒輪到的人看到等待畫面，沒有按鈕")
                x.click("[data-a='x.%s']" % ("claim" if rnd % 2 else "favor")); continue
            q = [p for p in ps if p.locator("[data-a=wbSkip], [data-a=wbColor], [data-a=wbAns], [data-a=wbYes], [data-a=wbStack]").count()]
            if q:
                x = q[0]
                if x.locator("[data-a=wbColor]").count(): x.locator("[data-a=wbColor]").first.click()
                elif x.locator("[data-a=wbAdj]").count():
                    for _ in range(3):
                        en = x.locator("[data-a=wbAdj]:not([disabled])")
                        if x.locator("[data-a=wbAns]:not([disabled])").count() or not en.count(): break
                        en.nth(1).click() if en.count() > 1 else en.first.click()
                    x.click("[data-a=wbAns]") if x.locator("[data-a=wbAns]:not([disabled])").count() else x.click("[data-a=wbSkip]")
                elif x.locator("[data-a=wbSkip]").count(): x.click("[data-a=wbSkip]")
                elif x.locator("[data-a=wbYes]").count(): x.click("[data-a=wbYes][data-v=\"0\"]")
                elif x.locator("[data-a=wbStack]").count(): x.locator("[data-a=wbStack]").first.click()
                continue
            if any(p.locator("[data-a=wbLead]").count() for p in ps): break
        if rnd == 0: a.screenshot(path=SHOTS + "wb_round.png", full_page=True)
    check(wait_for(lambda: "完成了" in a.inner_text(".head") or any(p.locator("[data-a=wbLead]").count() for p in ps), 6000), "魔女的佳釀：一輪結束後換下一輪")
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
