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
    for p in ps: p.wait_for_selector(".kl .lt", timeout=15000)
    check(all(p.locator(".pk-hand .lc").count() == 5 for p in ps), "騙子酒吧：每人 5 張手牌")
    t = [p for p in ps if p.locator("[data-a='x.card']").count()][0]
    a.evaluate("() => MK_TEST_ROOM((r) => { const ms = r.ms, h = ms.hands[ms.turn]; h.forEach((c) => { c.devil = false; }); h[0].t = ms.table; h[1].t = ms.table === 'K' ? 'Q' : 'K'; ms.gun[ms.turn].bullet = 5; r.setTimer(60000, 'p_turn'); })")
    t.wait_for_timeout(2500)
    t.locator("[data-a='x.card']").nth(0).click()
    check(wait_for(lambda: "是真話" in t.inner_text("[data-a='x.play']")), "騙子酒吧：選了桌牌，按鈕寫是真話")
    t.locator("[data-a='x.card']").nth(1).click()
    check(wait_for(lambda: "蓋 2 張" in t.inner_text("[data-a='x.play']") and "在說謊" in t.inner_text("[data-a='x.play']")), "騙子酒吧：多選一張別的牌，按鈕寫在說謊")
    t.click("[data-a='x.play']")
    check(wait_for(lambda: any(p.locator("[data-a='x.call']").count() for p in ps if p is not t)), "騙子酒吧：下一位可以喊騙子")
    nx = [p for p in ps if p.locator("[data-a='x.call']").count()][0]
    check(all("說 2 張都是" in p.inner_text(".lt") for p in ps), "騙子酒吧：大家看到出了幾張")
    check("rev" not in str(nx.evaluate("() => { const P = MK_UI.S().party; return P.rev ? 'rev' : ''; }")) and nx.evaluate("() => !JSON.stringify(MK_UI.S()).includes('\"cards\":[')"), "騙子酒吧：還沒翻開前，收到的資料裡沒有別人蓋的牌")
    nx.click("[data-a='x.call']")
    check(wait_for(lambda: a.locator(".rc").count() == 1) and a.locator(".rcs .ok, .rcs .bad").count() == 0 and "說謊" not in a.inner_text("#app"), "騙子酒吧：剛喊騙子時牌還蓋著，紀錄也不會先寫結果")
    check(wait_for(lambda: a.locator(".rcs .ok").count() == 1 and a.locator(".rcs .bad").count() == 1, 5000), "騙子酒吧：一張一張翻開，真話和假話分開標")
    a.screenshot(path=SHOTS + "lb_reveal.png", full_page=True)
    check(wait_for(lambda: a.locator(".sg .cy.big").count() == 1, 8000) and "空包彈" not in a.inner_text("#app"), "騙子酒吧：先轉彈巢，還沒有結果")
    check(wait_for(lambda: "空包彈" in a.inner_text(".sg"), 8000), "騙子酒吧：扣扳機的結果")
    a.screenshot(path=SHOTS + "lb_shot.png", full_page=True)
    check(wait_for(lambda: "第 2 輪" in a.inner_text("#app") or a.locator("[data-a='x.card']").count() or "獲勝" in a.inner_text("#app"), 10000), "騙子酒吧：進入下一輪")
    # 剩兩個人、最後一格：先看完最後一槍，再進結算
    a.evaluate("""() => MK_TEST_ROOM((r) => { const M = r.constructor.modes.liarbar, ms = r.ms, [x, y, z] = ms.order; ms.alive = [x, y]; ms.first = false; ms.mustCall = false; ms.step = "play"; ms.table = "K"; ms.devilLive = false; ms.shots = null; ms.rev = null;
      ms.last = { by: x, cards: [{ id: "q", t: "Q", devil: false }] }; ms.pileCount = 1; ms.turn = y; ms.gun[x] = { bullet: 5, pulls: 5 }; M.act(r, y, "call", {}); })""")
    check(wait_for(lambda: a.locator(".sg.bang").count() == 1, 12000) and a.evaluate("MK_UI.S().status") == "playing", "騙子酒吧：最後一槍的畫面看得到，還沒跳到結算")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "lb_bang.png", full_page=True)
    check(wait_for(lambda: a.evaluate("MK_UI.S().status") == "ended", 9000), "騙子酒吧：看完才結算")
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
