"""瀏覽器整合測試：璀璨寶石、花磚物語。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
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
    def setup(mode, n, bots=0):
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
        if bots: a.click("[data-a=setBots][data-v=\"%d\"]" % bots); a.wait_for_timeout(400)
        a.click("[data-a=start]")
        return ps
    def head(p):
        return p.inner_text(".stage .head") if p.locator(".stage .head").count() else ""
    def mine(ps):
        for p in ps:
            if "輪到你" in head(p): return p
        return None
    def close(ps):
        for p in ps: p.close()

    # ── 璀璨寶石 ──
    ps = setup("splendor", 2, bots=1); a, b = ps
    a.wait_for_selector(".sp-market", timeout=8000)
    check(a.locator(".sp-market .sp-card:not(.empty)").count() == 12, "璀璨寶石：翻開 12 張發展卡")
    check(a.locator(".sp-noble").count() == 4, "璀璨寶石：3 個位子，4 位貴族")
    check(a.locator(".sp-pile").count() == 6, "璀璨寶石：6 堆寶石（含黃金）")
    t = None
    for _ in range(40):
        t = mine(ps)
        if t: break
        time.sleep(0.4)
    check(t is not None, "璀璨寶石：輪到真人")
    if t:
        for c in ("w", "u", "g"): t.click("[data-a=\"x.gem\"][data-v=%s]" % c)
        check("鑽石、藍寶石、祖母綠" in t.inner_text(".sp-take"), "璀璨寶石：選 3 個不同顏色")
        t.click("[data-a=\"x.takeGo\"]")
        check(wait_for(lambda: "拿了 鑽石、藍寶石、祖母綠" in t.inner_text(".desc")), "璀璨寶石：拿寶石，大家看到紀錄")
        me = t.evaluate("() => MK_TEST_ROOM((r) => r.players.map(p => p.id))")
    t2 = None
    for _ in range(60):
        t2 = mine(ps)
        if t2: break
        time.sleep(0.4)
    if t2:
        t2.locator(".sp-market .sp-card[data-a]").first.click()
        check(wait_for(lambda: t2.locator(".sp-panel").count() == 1), "璀璨寶石：點卡片出現買下／保留")
        t2.click("[data-a=\"x.reserve\"]")
        check(wait_for(lambda: t2.locator(".sp-pl.mine .sp-res .sp-card").count() == 1), "璀璨寶石：保留的卡出現在自己的區域")
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, p = r.players[0].id; ms.P[p].tok = { w: 4, u: 4, g: 2, r: 0, k: 0, y: 0 }; ms.turn = p; ms.k = ms.order.indexOf(p); ms.step = 'act'; r.clearTimer(); })""")
    a.wait_for_timeout(400)
    for c in ("r", "k", "w"): a.click("[data-a=\"x.gem\"][data-v=%s]" % c)
    a.click("[data-a=\"x.takeGo\"]")
    check(wait_for(lambda: "還回去" in a.inner_text(".sp-pl.mine")), "璀璨寶石：超過 10 個要選寶石還回去")
    check("要還 3 個" in a.inner_text(".sp-pl.mine"), "璀璨寶石：寫出要還幾個")
    for c in ("w", "w", "u"): a.locator(".sp-pl.mine [data-a=\"x.back\"][data-v=%s]" % c).click()
    a.wait_for_timeout(300)
    a.screenshot(path=SHOTS + "gems_splendor.png", full_page=True)
    a.click("[data-a=\"x.backGo\"]")
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r, M) => M.splendor.tokCount(r.ms.P[r.players[0].id]))") == 10), "璀璨寶石：還完剩 10 個")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { M.splendor.endGame(r); })")
    check(wait_for(lambda: a.locator(".ranklist").count() == 1, 6000), "璀璨寶石：結束畫面有排名")
    close(ps)

    # ── 花磚物語 ──
    ps = setup("azul", 1, bots=2); a = ps[0]
    a.wait_for_selector(".az-facs", timeout=8000)
    check(a.locator(".az-fac").count() == 7, "花磚物語：3 個位子，7 個工坊")
    check(a.locator(".az-me .az-w").count() == 25 and a.locator(".az-me .az-line").count() == 5, "花磚物語：自己的牆 5×5、準備區 5 行")
    check(a.locator(".az-op").count() == 2, "花磚物語：看得到 2 位電腦的牆")
    check(wait_for(lambda: "輪到你" in head(a), 20000), "花磚物語：輪到自己")
    a.locator(".az-fac [data-a=\"x.pick\"]").first.click()
    check(wait_for(lambda: a.locator(".az-me .az-line.ok").count() >= 1), "花磚物語：選了顏色，可以放的行會亮起來")
    n0 = a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].lines.flat().length + r.ms.P[r.players[0].id].floor.length)")
    a.locator(".az-me .az-line.ok").last.click()
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].lines.flat().length + r.ms.P[r.players[0].id].floor.length)") > n0), "花磚物語：磁磚放進準備區")
    check(wait_for(lambda: a.locator(".az-me .az-line .az-t.in").count() >= 1), "花磚物語：準備區看得到磁磚")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "gems_azul.png", full_page=True)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms; ms.fac = ms.fac.map(() => []); ms.center = []; ms.P[r.players[0].id].lines[0] = [2]; r.clearTimer(); M.azul.tile(r); })""")
    check(wait_for(lambda: a.locator(".az-me .az-w.on").count() >= 1), "花磚物語：一輪結束，排滿的行貼到牆上")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { M.azul.endGame(r); })")
    check(wait_for(lambda: a.locator(".ranklist").count() == 1, 6000), "花磚物語：結束畫面有排名")
    close(ps)
    br.close()

errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
