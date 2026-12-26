"""瀏覽器整合測試：房間穩定度（再玩一次的鈴、移除玩家、中途離開再回來、房主離開、房主鎖屏醒來）。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist；可以另外給網址：python3 test/e2e_room.py http://localhost:8802"""
import sys, time, json, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8800"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def db(path):
    return json.loads(urllib.request.urlopen(BASE + "/" + path + ".json").read())

urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE)
        return p
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.15)
        return False
    def join(p, n, code):
        p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]")
    def pid(p): return json.loads(p.evaluate("localStorage.getItem('mk2_session')"))["pid"]
    def game(host, group, mode):
        host.click("[data-a=lobbyTab][data-v=%s]" % group); host.click("[data-a=pickGame][data-v=%s]" % mode)
        host.wait_for_selector("[data-a=start]:not([disabled])", timeout=8000); time.sleep(.4); host.click("[data-a=start]")

    a, b, c = page(), page(), page()
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
    code = a.inner_text(".lobby-code").strip()
    for p, n in ((b, "弟弟"), (c, "妹妹")):
        join(p, n, code); p.wait_for_selector(".lobby-code", timeout=8000)
    wait_for(lambda: a.locator(".list-pl").count() == 3)

    # ── 德國心臟病：第二局的鈴要按得下去 ──
    game(a, "quick", "halli")
    b.wait_for_selector(".hg-bell", timeout=8000)
    def flip():
        for p in (a, b, c):
            if p.locator("[data-a=hgFlip]").count(): p.click("[data-a=hgFlip]"); return
    def seq(): return a.evaluate("window.MK_TEST_ROOM(function (r) { return r.ms.seq || -1; })")
    wait_for(lambda: a.locator("[data-a=hgFlip]").count() + b.locator("[data-a=hgFlip]").count() + c.locator("[data-a=hgFlip]").count() > 0)
    flip(); wait_for(lambda: seq() == 1); time.sleep(.3)
    b.click("[data-a=hgRing]")
    check(wait_for(lambda: "已按鈴" in b.inner_text(".hg-bell")), "德國心臟病：第一局按鈴")
    a.evaluate("window.MK_TEST_END()"); a.wait_for_selector("[data-a=again]", timeout=8000); a.click("[data-a=again]")
    wait_for(lambda: not a.locator("[data-a=again]").count() and b.locator(".hg-bell").count()); time.sleep(.5)
    flip(); wait_for(lambda: seq() == 1); time.sleep(.4)
    check("叮" in b.inner_text(".hg-bell") and b.locator(".hg-bell[disabled]").count() == 0, "德國心臟病：再玩一次，鈴可以按")
    if b.locator(".hg-bell[disabled]").count() == 0:
        b.click("[data-a=hgRing]")
        rt = [None]
        def got():
            rt[0] = a.evaluate("window.MK_TEST_ROOM(function (r) { return r.ms.last ? (r.ms.last.rt || 0) : -1; })")
            return rt[0] != -1
        check(wait_for(got) and rt[0] < 10, "德國心臟病：第二局的反應時間從這張牌出現開始算")

    # ── 房主中途結束這一局 ──
    if a.locator(".nx-menu").count():
        a.click("[data-a=abort]"); check("結束本局？" in a.inner_text("#app"), "房主結束這一局：先確認")
        a.click(".nx-sheet [data-a=leaveNo]"); check(a.locator(".nx-sheet.ask").count() == 0 and a.locator(".stage").count() == 1, "按取消就繼續玩")
        a.click("[data-a=abort]"); a.click("[data-a=abortYes]")
        check(wait_for(lambda: all(p.locator(".lobby-code").count() for p in (a, b, c))), "房主結束這一局：大家一起回到等待室")
        check(b.locator("[data-a=abort]").count() == 0, "其他人沒有結束這一局的按鈕")
    else:
        check(False, "房主可以中途結束這一局"); a.evaluate("window.MK_TEST_END()"); a.wait_for_selector("[data-a=restart]"); a.click("[data-a=restart]")
        wait_for(lambda: c.locator(".lobby-code").count())

    # ── 移除玩家：被移除的人要知道 ──
    a.click('.list-pl:has-text("妹妹") [data-a=kick]')
    check(wait_for(lambda: c.locator("[data-a=create]").count() == 1), "被移除的人會回到首頁")
    check("移出房間" in c.inner_text("#toast"), "被移除的人看得到原因")
    if c.locator("[data-a=create]").count() == 0: c.goto(BASE); c.evaluate("localStorage.clear()"); c.goto(BASE)
    join(c, "妹妹", code); check(wait_for(lambda: a.locator(".list-pl").count() == 3), "被移除的人可以重新加入")

    # ── 中途離開，再輸入房號回來 ──
    game(a, "quick", "uno"); c.wait_for_selector(".game-pill", timeout=8000); time.sleep(.5)
    old = pid(c)
    c.click("[data-a=leave]")
    if c.locator("[data-a=leaveYes]").count(): c.click("[data-a=leaveYes]")
    c.wait_for_selector("[data-a=join]", timeout=8000)
    check(wait_for(lambda: "已離開" in a.inner_text(".players")), "中途離開：其他人看到他已離開")
    join(c, "妹妹", code)
    check(wait_for(lambda: c.locator(".game-pill").count() == 1 and pid(c) == old), "中途離開後輸入房號，回到原本的座位")
    check(wait_for(lambda: "已離開" not in a.inner_text(".players")), "回來後不再顯示已離開")

    # ── 房主離開：馬上有人接手 ──
    t0 = time.time()
    a.click("[data-a=leave]")
    if a.locator("[data-a=leaveYes]").count(): a.click("[data-a=leaveYes]")
    apid = db("rooms/%s/meta/host" % code)
    ok = wait_for(lambda: db("rooms/%s/meta/host" % code) == pid(b) and b.evaluate("!!(window.MK_DEBUG().host)"), 6000)
    check(ok, "房主離開：弟弟幾秒內接手（%.1f 秒）" % (time.time() - t0))
    if not ok: wait_for(lambda: b.evaluate("!!(window.MK_DEBUG().host)") or c.evaluate("!!(window.MK_DEBUG().host)"), 40000)
    join(a, "全零", code)
    check(wait_for(lambda: a.locator(".game-pill").count() == 1), "原本的房主也可以回來")

    # ── 房主鎖屏：別人接手後，舊房主醒來不能把畫面蓋回去 ──
    H, G = (b, c)
    hp, gp = pid(H), pid(G)
    cdp = H.context.new_cdp_session(H)
    cdp.send("Debugger.enable"); cdp.send("Debugger.pause") # 整個網頁的程式停住，就像手機鎖屏
    time.sleep(.3); H.context.set_offline(True) # 連線也斷掉
    took = wait_for(lambda: db("rooms/%s/meta/host" % code) != hp, 45000)
    check(took, "房主鎖屏 20 幾秒後有人接手")
    nh = db("rooms/%s/meta/host" % code)
    wait_for(lambda: json.loads(db("rooms/%s/view/%s" % (code, gp)))["hostId"] == nh, 8000)
    time.sleep(8)
    bad = 0; H.context.set_offline(False); cdp.send("Debugger.resume"); cdp.send("Debugger.disable")
    t1 = time.time()
    while time.time() - t1 < 8:
        if json.loads(db("rooms/%s/view/%s" % (code, gp)))["hostId"] != nh or json.loads(db("rooms/%s/engine" % code))["hostId"] != nh: bad += 1
        time.sleep(.03)
    check(bad == 0, "舊房主醒來後，大家的畫面沒有被蓋回舊的（%d 次）" % bad)
    check(wait_for(lambda: not H.evaluate("!!(window.MK_DEBUG().host)")), "舊房主醒來後變回一般玩家")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
