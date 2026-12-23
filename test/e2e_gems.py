"""瀏覽器整合測試：璀璨寶石、花磚物語。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/tmp/rshots/"; __import__("os").makedirs(SHOTS, exist_ok=True)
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

    # ── 璀璨寶石（更完整的檢查在 test/e2e_splendor.py）──
    def turn(p): return "輪到你" in (p.inner_text(".sx-turn") if p.locator(".sx-turn").count() else "")
    def my_turn(ps, n=60):
        for _ in range(n):
            for p in ps:
                if turn(p): return p
            time.sleep(0.3)
        return None
    ps = setup("splendor", 2, bots=1); a, b = ps
    a.wait_for_selector(".sx-mk", timeout=8000)
    check(a.locator(".sx-mk .sx-cd:not(.sx-no)").count() == 12, "璀璨寶石：翻開 12 張發展卡")
    check(a.locator(".sx-nb").count() == 4, "璀璨寶石：3 個位子，4 位貴族")
    check(a.locator(".sx-bk button").count() == 6, "璀璨寶石：6 堆寶石（含黃金）")
    t = my_turn(ps)
    check(t is not None, "璀璨寶石：輪到真人")
    if t:
        for c in ("w", "u", "g"): t.click("#sxg-" + c)
        check("3/3" in t.inner_text(".sx-cnt") and "".join(t.text_content(".sx-hold").split()) == "持有03／10", "璀璨寶石：選 3 個不同顏色，寫出拿完有幾個")
        t.click("#sxb-go")
        check(wait_for(lambda: "取得 鑽石、藍寶石、祖母綠" in t.evaluate("() => (document.querySelector('.sx-ev') || {}).textContent || ''") or any("取得 鑽石、藍寶石、祖母綠" in x for x in a.evaluate("() => MK_TEST_ROOM(r => r.log.map(l => l.text))"))), "璀璨寶石：拿寶石，留下紀錄")
    t2 = my_turn(ps)
    if t2:
        t2.locator(".sx-mk button.sx-cd").first.click()
        check(wait_for(lambda: t2.locator("#sxq-card").count() == 1), "璀璨寶石：點卡片從下方拉出買下／保留")
        t2.click("#sxb-rsv")
        check(wait_for(lambda: "1/3" in t2.inner_text(".sx-rv1")), "璀璨寶石：保留之後，自己的保留變成 1/3")
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, p = r.players[0].id; ms.P[p].tok = { w: 4, u: 4, g: 2, r: 0, k: 0, y: 0 }; 'wugrk'.split('').forEach(c => { ms.bank[c] = Math.max(ms.bank[c], 2); }); ms.turn = p; ms.k = ms.order.indexOf(p); ms.step = 'act'; r.clearTimer(); })""")
    a.wait_for_timeout(400)
    for c in ("r", "k", "w"): a.click("#sxg-" + c)
    check("須歸還 3 個" in a.inner_text(".sx-msg"), "璀璨寶石：拿之前就提醒會超過、要還幾個")
    a.click("#sxb-go")
    check(wait_for(lambda: "寶石超過 10 個" in a.inner_text(".sx-pick")), "璀璨寶石：超過 10 個要選寶石還回去")
    check("還差 3 個" in a.inner_text(".sx-msg"), "璀璨寶石：寫出要還幾個")
    for c in ("w", "w", "u"): a.click("#sxb-" + c)
    a.wait_for_timeout(300)
    a.screenshot(path=SHOTS + "gems_splendor.png", full_page=True)
    a.click("#sxb-go")
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r, M) => M.splendor.tokCount(r.ms.P[r.players[0].id]))") == 10), "璀璨寶石：還完剩 10 個")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { M.splendor.endGame(r); })")
    check(wait_for(lambda: a.locator(".sx-rank li").count() == 3, 6000), "璀璨寶石：結束畫面有排名")
    close(ps)

    # ── 花磚物語（整局的檢查在 test/e2e_azul.py）──
    ps = setup("azul", 1, bots=2); a = ps[0]
    a.wait_for_selector(".ax-facs", timeout=8000)
    check(a.locator(".ax-fac").count() == 7, "花磚物語：3 個位子，7 個工坊")
    check(a.locator(".ax-me .ax-w").count() == 25 and a.locator(".ax-me .ax-ln").count() == 5, "花磚物語：自己的牆 5×5、準備區 5 行")
    check(a.locator(".ax-op").count() == 2, "花磚物語：看得到 2 位電腦的牆")
    check(wait_for(lambda: a.locator(".ax-turn.ax-mine").count() == 1, 20000), "花磚物語：輪到自己")
    a.locator(".ax-fac [data-a=\"x.pick\"]").first.click()
    check(wait_for(lambda: a.locator(".ax-me .ax-ln.ax-ok").count() >= 1), "花磚物語：選了顏色，可以放的行會亮起來")
    n0 = a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].lines.flat().length + r.ms.P[r.players[0].id].floor.length)")
    a.locator(".ax-me .ax-ln.ax-ok").last.click()
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].lines.flat().length + r.ms.P[r.players[0].id].floor.length)") > n0), "花磚物語：磁磚放進準備區")
    check(wait_for(lambda: a.locator(".ax-me .ax-ln .ax-t").count() >= 1), "花磚物語：準備區看得到磁磚")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "gems_azul.png", full_page=True)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms; ms.fac = ms.fac.map(() => []); ms.center = []; ms.P[r.players[0].id].lines[0] = [2]; r.clearTimer(); M.azul.tile(r); })""")
    check(wait_for(lambda: a.locator(".ax-sum .ax-w.ax-new").count() >= 1), "花磚物語：一輪結束，結算畫面看得到貼到牆上的磁磚")
    a.click("#axs-next")
    check(wait_for(lambda: a.locator(".ax-me .ax-w.ax-set").count() >= 1), "花磚物語：回到工坊，自己的牆上有貼好的磁磚")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { M.azul.endGame(r); })")
    check(wait_for(lambda: a.locator(".ax-rank li").count() == 3, 8000), "花磚物語：結束畫面有排名")
    close(ps)
    br.close()

errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
