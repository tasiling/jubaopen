"""瀏覽器整合測試：化妝舞會、魔女的佳釀（三人連線）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import os, sys, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8800"
SHOTS = os.environ.get("SHOTS", "/tmp/masqbrew_shots/"); os.makedirs(SHOTS, exist_ok=True)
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
    def coins(p): # 輪到某人行動時是新畫面（src/masq/，金幣在 .mq-cn b），其他階段還是舊畫面
        if p.locator(".mq-app").count(): return [int(x.inner_text().strip()) for x in p.locator(".mq-seat .mq-cn b").all()]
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
    check(wait_for(lambda: all(p.locator(".mq-app .mq-seat .mq-cd").count() == 3 and p.locator(".mq-app .mq-mid .mq-cd").count() == 3 for p in ps), 12000), "化妝舞會：面具蓋起來")
    check("我最後看到自己是" in ps[1].inner_text("#app"), "化妝舞會：提示自己最後看到的面具")
    for i in range(4):
        wait_for(lambda: any(p.locator("#mqb-swap").count() for p in ps))
        t = [p for p in ps if p.locator("#mqb-swap").count()][0]
        if i == 0: check(t.locator("#mqb-look[disabled]").count() == 1, "化妝舞會：前 4 回合不能偷看")
        t.click("#mqb-swap"); t.locator(".mq-seat.can").first.click(); t.click("#mqb-real" if i % 2 == 0 else "#mqb-fake")
        check(wait_for(lambda: "交換（或假裝交換）" in ps[(i + 1) % 3].inner_text("#app")), f"化妝舞會：第 {i + 1} 回合交換，大家看到")
        time.sleep(0.3)
    wait_for(lambda: any(p.locator("#mqb-claim:not([disabled])").count() for p in ps))
    t = [p for p in ps if p.locator("#mqb-claim:not([disabled])").count()][0]
    before = sum(coins(a))
    t.click("#mqb-claim")
    t.screenshot(path=SHOTS + "mq_announce.png", full_page=True)
    t.click(".mq-op[data-v=king]"); t.click("#mqb-ann")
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
    for p in ps: p.wait_for_selector(".bw-grid", timeout=8000)
    fits = lambda p: p.evaluate("document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1")
    check(all(p.locator(".bw-grid .bw-card").count() == 12 and p.locator(".bw-grid .bw-card.s-off").count() == 2 for p in ps), "魔女的佳釀：12 張角色，3 人時 2 張不能挑")
    check(a.locator(".bw-strip .pt0").count() == 6 and a.locator(".bw-ravens i").count() == 4 and a.locator(".bw-ravens i.on").count() == 0, "魔女的佳釀：挑角色時看得到三種鍋子、金櫃、藥櫃、魔咒書，烏鴉進度有 4 格")
    check(all(fits(p) for p in ps), "魔女的佳釀：挑角色一頁看完，不會左右或上下捲動")
    off = a.locator(".bw-grid .bw-card.s-off").first.get_attribute("data-v"); a.evaluate("k => document.querySelector('#bwp-' + k).click()", off); time.sleep(0.3)
    check(a.locator(".bw-slots .on").count() == 0 and "停用" in a.inner_text(".bw-look"), "魔女的佳釀：停用的角色不能選，但看得到能力")
    a.click(".bw-look .bw-link"); time.sleep(0.3)
    check(a.locator(".bw-drawer .bw-full").count() == 12, "魔女的佳釀：能力表列出 12 張角色"); a.click(".bw-drawer [data-v=table]"); time.sleep(0.2)
    check(a.locator(".bw-drawer .bw-prop").count() == 6, "魔女的佳釀：抽屜可以切換到桌面"); a.locator(".bw-drawer .dh .bw-link").click(); time.sleep(0.3)
    for p in ps:
        free = [c.get_attribute("data-v") for c in p.locator(".bw-grid .bw-card:not(.s-off)").all()]
        for k in free[:5]: p.click("#bwp-" + k)
        if p is a:
            check(p.locator(".bw-slots .on").count() == 5, "魔女的佳釀：挑好的 5 張放進下面的格子")
            p.evaluate("k => document.querySelector('#bwp-' + k).click()", free[5]); time.sleep(0.2); check(p.locator(".bw-slots .on").count() == 5, "魔女的佳釀：選滿之後不會多選")
            p.locator(".bw-slots .on").first.click(); time.sleep(0.2); check(p.locator(".bw-slots .on").count() == 4 and p.locator("[data-a='x.pickGo'][disabled]").count() == 1, "魔女的佳釀：點格子可以取消，沒選滿不能確定"); p.click("#bwp-" + free[0])
        p.click("[data-a='x.pickGo']")
        if p is a: p.wait_for_selector(".bw-five"); check(p.locator(".bw-five .bw-card").count() == 5 and p.locator(".bw-done .ok").count() == 1, "魔女的佳釀：送出後看到自己帶的 5 張和誰還在挑")
    L_ = "[data-a='x.leadGo']"
    check(wait_for(lambda: any(p.locator(L_).count() for p in ps)), "魔女的佳釀：大家挑好後，帶頭的人出牌")
    seen_grab = seen_pause = False
    for rnd in range(3):
        wait_for(lambda: any(p.locator(L_).count() for p in ps))
        L = [p for p in ps if p.locator(L_).count()][0]
        if rnd == 0:
            check(L.locator(".bw-row").count() == 5 and L.locator(".bw-row .ab").count() == 10 and L.locator(L_ + "[disabled]").count() == 1 and fits(L), "魔女的佳釀：帶頭的人看到 5 張角色和兩種能力，先選再出")
            check(all(p.locator(".bw-lead1").count() == 1 for p in ps if p is not L), "魔女的佳釀：其他人看到正在等誰帶頭")
        if rnd == 1: check(1 <= L.locator(".bw-used i").count() == 5 - L.locator(".bw-row").count(), "魔女的佳釀：帶頭的人看得到這組已經出過哪些角色")
        L.locator(".bw-row").first.click(); L.click(L_)
        check(wait_for(lambda: a.locator(".bw-grab .bw-card, .bw-ask").count() >= 1), f"魔女的佳釀：第 {rnd + 1} 輪桌上顯示出的角色")
        for _ in range(14):
            time.sleep(0.4)
            f = [p for p in ps if p.locator("[data-a='x.claim']:not([disabled])").count()]
            if f:
                x = f[0]
                if not seen_grab:
                    seen_grab = True
                    check(x.locator(".bw-heroin .bw-card").count() == 1 and x.locator(".bw-holder b").inner_text() != "" and x.locator(".bw-call").count() == 2, "魔女的佳釀：搶角色畫面有大牌、目前持有者、其他兩人的喊話")
                    check(fits(x) and x.evaluate("document.querySelector('.bw-acts').getBoundingClientRect().bottom <= innerHeight"), "魔女的佳釀：搶角色的兩個按鈕都在畫面裡，不用捲動")
                    x.click("[data-a='x.sheet'][data-v=table]"); check(x.locator(".bw-pots .bw-prop").count() == 3 and x.locator(".bw-vaults .bw-prop").count() == 2, "魔女的佳釀：可以打開桌面看鍋子和櫃子"); x.locator(".bw-drawer .dh .bw-link").click()
                    w = [q for q in ps if q is not x][0]
                    check(w.locator(".bw-acts").count() == 0 and w.locator(".bw-wait").count() == 1, "魔女的佳釀：沒輪到的人看到等待畫面，沒有按鈕")
                x.click("[data-a='x.%s']" % ("claim" if rnd % 2 else "favor")); continue
            q = [p for p in ps if p.locator(".bw-ask").count()]
            if q:
                x = q[0]
                if x.locator("[data-a='x.one']").count(): x.locator("[data-a='x.one']:not([disabled])").first.click(); x.locator("[data-a='x.oneGo'], [data-a='x.stackGo']").click()
                elif x.locator("[data-a='x.ansGo']").count():
                    while x.locator("[data-a='x.ansGo'][disabled]").count(): x.locator("[data-a='x.adj'][data-v$=':1']:not([disabled])").first.click()
                    x.click("[data-a='x.ansGo']")
                else: x.click("[data-a='x.skip']")
                continue
            if not seen_pause and a.locator(".bw-results").count():
                seen_pause = True; check(a.locator(".bw-res1").count() == 3 and "起始玩家" in a.inner_text(".bw-next") and fits(a), "魔女的佳釀：一輪結束列出三個人的結果和下一位帶頭的人")
            if any(p.locator(L_).count() for p in ps): break
    check(seen_pause, "魔女的佳釀：一輪結束後有結果畫面")
    a.evaluate("""window.MK_TEST_ROOM(function (r, M) { var ms = r.ms, o = ms.order; ms.cards[o[0]] = [{ t: "copper", pts: 4, raven: true }, { t: "iron", pts: 6, raven: true }]; ms.cards[o[1]] = [{ t: "gold", pts: 3, raven: true }, { t: "ing", pts: 5, raven: true }]; ms.cards[o[2]] = []; o.forEach(function (id) { ms.hands[id] = []; ms.res[id].vial = 0; }); M.brew.beginRound(r, o[0]); })""")
    check(wait_for(lambda: all(p.locator(".bw-paper li").count() == 3 for p in ps)), "魔女的佳釀：結束時大家看到榮譽榜和三個人的名次")
    check("10 分" in a.inner_text(".bw-paper li.win") and a.locator(".bw-win .w").count() == 1 and a.locator("[data-a=again]").count() == 1 and ps[1].locator("[data-a=again]").count() == 0, "魔女的佳釀：榮譽榜寫出贏家和得分來源，只有房主能再玩一次")
    a.click("[data-a=restart]")
    check(wait_for(lambda: all(p.locator(".lobby-code").count() == 1 and not p.evaluate("document.body.classList.contains('bw-on')") for p in ps)), "魔女的佳釀：回到房間後，其他畫面恢復原本的樣子")
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
