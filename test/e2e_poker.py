"""瀏覽器整合測試：七款撲克牌遊戲（兩人＋電腦）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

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
    def setup(mode, n=2):
        urllib.request.urlopen(BASE + "/_reset")
        names = ("全零", "弟弟", "妹妹")[:n]
        ps = [page() for _ in names]
        a = ps[0]
        a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.fill("#name", names[0]); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]):
            p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == n)
        return ps
    def bots(a, k):
        a.click("[data-a=setBots][data-v=\"%d\"]" % k); a.wait_for_timeout(500)

    # 大老二：2 人 + 2 電腦
    ps = setup("big2"); a = ps[0]
    check("撲克牌" in a.inner_text(".hl-cats"), "遊戲櫃有撲克牌分類")
    check(a.locator("[data-a=start][disabled]").count() == 1 and "請加電腦玩家" in a.inner_text("[data-a=start]"), "大老二：2 人時要加電腦才能開始")
    bots(a, 2)
    check(wait_for(lambda: "電腦玩家 2 位" in ps[1].inner_text("#app")), "大老二：加 2 位電腦，其他人看得到")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".pc-hand", timeout=8000)
    check(all(p.locator(".pc-hand button.pc").count() == 13 for p in ps), "大老二：每人 13 張")
    check(a.locator(".players .pl img[src*='bot-']").count() > 0, "大老二：座位裡有電腦")
    t = [p for p in ps if p.locator("[data-a=b2Play]").count()]
    if t:
        t = t[0]
        t.click("[data-a=b2Sel][data-v=C3]"); t.click("[data-a=b2Play]")
        check(wait_for(lambda: "梅花" in a.inner_text(".cg-table") or "♣" in a.inner_text(".cg-table") or "3" in a.inner_text(".cg-table")), "大老二：出梅花 3")
    else:
        check(wait_for(lambda: a.locator(".cg-table .pc").count() > 0, 6000), "大老二：電腦先出梅花 3")
    a.wait_for_timeout(800); a.screenshot(path=SHOTS + "pk_big2.png", full_page=True)
    for p in ps: p.close()

    # 牌七
    ps = setup("sevens"); a = ps[0]
    bots(a, 1); a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".sv-rows", timeout=8000)
    # 黑桃 7 在真人手上時要自己出（電腦不會幫忙）
    def s7():
        for p in ps:
            b = p.locator("[data-a=svPlay]:not([disabled])")
            if b.count(): b.first.click(); break
        return a.locator(".sv-row span.on").count() >= 1
    check(wait_for(s7, 8000), "牌七：黑桃 7 出了")
    for _ in range(6):
        t = [p for p in ps if p.locator("[data-a=svPlay], [data-a=svCover]").count()]
        if t: t[0].locator("[data-a=svPlay], [data-a=svCover]").first.click(); time.sleep(0.6)
        else: time.sleep(1)
    check(a.locator(".sv-row span.on").count() >= 3, "牌七：大家接牌")
    a.screenshot(path=SHOTS + "pk_sevens.png", full_page=True)
    for p in ps: p.close()

    # 撿紅點
    ps = setup("fishing"); a = ps[0]
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".cg-table", timeout=8000)
    check(all(p.locator(".pc-hand").first.locator(".pc").count() == 4 for p in ps) and all(p.locator("button[data-a=fsPlay], .pc-hand .pc").count() >= 12 for p in ps), "撿紅點：2 人每人 12 張，海底 4 張")
    for _ in range(4):
        wait_for(lambda: any(p.locator("button[data-a=fsPlay]:not([disabled])").count() for p in ps))
        t = [p for p in ps if p.locator("button[data-a=fsPlay]:not([disabled])").count()][0]
        before = t.locator("button[data-a=fsPlay]").count()
        t.locator("button[data-a=fsPlay]").first.click()
        if t.locator("[data-a=fsTake]").count(): t.locator("[data-a=fsTake]").first.click()
        go = t.locator("[data-a=fsGo]:not([disabled])")
        try: go.click(timeout=800)
        except Exception: pass # 只有一張可以吃時，點那張就直接打出了
        wait_for(lambda: t.locator("[data-a=fsFlip]").count() or t.locator("button[data-a=fsPlay]").count() < before, 3000)
        if t.locator("[data-a=fsFlip]").count(): t.locator("[data-a=fsFlip]").first.click()
        time.sleep(0.5)
    check(sum(p.locator(".pc-hand").last.locator(".pc").count() for p in ps) <= 22 or "吃" in a.inner_text("#app"), "撿紅點：出牌、翻牌")
    a.screenshot(path=SHOTS + "pk_fishing.png", full_page=True)
    for p in ps: p.close()

    # 十三支
    ps = setup("chinese"); a = ps[0]
    bots(a, 1); a.click("[data-a=start]")
    for p in ps: p.wait_for_selector("[data-a=cpAuto]", timeout=8000)
    a.click("[data-a=cpAuto]")
    check(wait_for(lambda: a.locator("[data-a=cpUse]").count()), "十三支：自動排牌給建議")
    a.click("[data-a=cpUse]")
    check(a.locator(".cp-lane.edit .pc").count() == 13, "十三支：用建議排好三道")
    a.screenshot(path=SHOTS + "pk_chinese_arrange.png", full_page=True)
    a.click("[data-a=cpSubmit]")
    check(wait_for(lambda: "等待其他玩家" in a.inner_text(".head")), "十三支：送出後等其他人")
    b = ps[1]
    b.click("[data-a=cpAuto]"); wait_for(lambda: b.locator("[data-a=cpUse]").count()); b.click("[data-a=cpUse]"); b.click("[data-a=cpSubmit]")
    check(wait_for(lambda: a.locator(".cp-show").count() == 3), "十三支：大家排好就亮牌")
    a.screenshot(path=SHOTS + "pk_chinese_show.png", full_page=True)
    for p in ps: p.close()

    # 德州撲克
    ps = setup("holdem"); a = ps[0]
    bots(a, 2); a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".hd-table", timeout=8000)
    check(all(p.locator(".pc-row.big").last.locator(".pc").count() == 2 for p in ps), "德州撲克：兩張底牌")
    acted = 0
    for _ in range(25):
        t = [p for p in ps if p.locator("[data-a=hdAct]").count()]
        if t:
            x = t[0]
            if x.locator("[data-a=hdAct][data-v=check]").count(): x.click("[data-a=hdAct][data-v=check]")
            else: x.click("[data-a=hdAct][data-v=call]")
            acted += 1; time.sleep(0.5)
        else: time.sleep(0.6)
        if a.locator(".hd-mid .pc:not(.back)").count() >= 3: break
    check(acted >= 1 and wait_for(lambda: a.locator(".hd-mid .pc:not(.back)").count() >= 3, 10000), "德州撲克：跟注、過牌後翻牌")
    a.screenshot(path=SHOTS + "pk_holdem.png", full_page=True)
    for p in ps: p.close()

    # 21 點
    ps = setup("blackjack"); a = ps[0]
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector("[data-a=bkBet]", timeout=8000)
    for p in ps: p.click("[data-a=bkBet][data-v=\"50\"]")
    check(wait_for(lambda: a.locator(".bk-bank .pc.back").count() == 1), "21 點：下注後發牌，莊家一張暗牌")
    for _ in range(6):
        t = [p for p in ps if p.locator("[data-a=bkAct][data-v=stand]").count()]
        if t: t[0].click("[data-a=bkAct][data-v=stand]"); time.sleep(0.5)
        else: time.sleep(0.5)
        if "結算" in a.inner_text(".head"): break
    check(wait_for(lambda: "結算" in a.inner_text(".head")), "21 點：大家停牌後結算")
    a.screenshot(path=SHOTS + "pk_blackjack.png", full_page=True)
    for p in ps: p.close()

    # 10 點半（輪流當莊）
    ps = setup("tenhalf"); a = ps[0]
    a.click("[data-a=setBanker][data-v=rotate]")
    check(wait_for(lambda: "輪流當莊" in ps[1].inner_text("#app")), "10 點半：改成輪流當莊")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".bk-bank", timeout=8000)
    bettor = [p for p in ps if p.locator("[data-a=bkBet]").count()]
    check(len(bettor) == 1, "10 點半：兩人時一人當莊、一人下注")
    bettor[0].click("[data-a=bkBet][data-v=\"20\"]")
    check(wait_for(lambda: any(p.locator("[data-a=bkAct]").count() for p in ps)), "10 點半：下注後要牌")
    for _ in range(6):
        t = [p for p in ps if p.locator("[data-a=bkAct][data-v=stand]").count()]
        if t: t[0].click("[data-a=bkAct][data-v=stand]"); time.sleep(0.5)
        if "結算" in a.inner_text(".head"): break
    check(wait_for(lambda: "結算" in a.inner_text(".head")), "10 點半：莊家停牌後結算")
    a.screenshot(path=SHOTS + "pk_tenhalf.png", full_page=True)
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
