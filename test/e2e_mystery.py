"""霧港宅邸瀏覽器測試：一人與三人完整流程、手機版面、重新整理、換房主、權限隔離。各自調查進行中是新的整頁畫面（.myx），結算也是整頁畫面（.myx.res）。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_mystery.py [截圖資料夾]"""
import json, os, re, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = os.environ.get("BASE", "http://localhost:8800")
SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
PHONE, DESK = (390, 664), (1280, 720)
hall.CAST = ["my-%d" % k for k in range(8)]  # 每個人都選眾說紛雲的玩家人物：遊戲裡名字旁邊要是自己選的那一位

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=PHONE):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); p.evaluate("localStorage.setItem('mk_my_tour', JSON.stringify({ mystery: 1, mytrade: 1 }))"); return p
    def until(f, ms=9000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.1)
        return False
    def shot(p, n, full=True):
        if SHOTS: p.wait_for_timeout(350); p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
    def setup(n, level, sizes=None, scene=None, talk=False):
        urllib.request.urlopen(BASE + "/_reset"); names = ("全零", "弟弟", "妹妹")[:n]
        ps = [page((sizes or {}).get(i, PHONE)) for i in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','mystery')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=9000)
        code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=9000)
        until(lambda: a.locator(".list-pl").count() == n)
        a.click('[data-a=setCaseLv][data-v=%s]' % level); check(until(lambda: a.locator('[data-a=setCaseLv][data-v=%s].on' % level).count() == 1), "等待室可以選難度：" + level)
        want = {"easy": 3, "normal": 2, "hard": 1}[level]
        check(until(lambda: ("指控機會 %d 次" % want) in a.inner_text(".my-chances")), "房主開房時看得到指控機會：" + a.inner_text(".my-chances"))
        if n > 1: check(until(lambda: ("指控機會 %d 次" % want) in ps[1].inner_text("body")), "其他玩家也看得到指控機會")
        if scene: a.click('[data-a=setCaseScene][data-v=%s]' % scene); check(until(lambda: a.locator('[data-a=setCaseScene][data-v=%s].on' % scene).count() == 1), "等待室可以選場景")
        if talk: a.click('[data-a=setCaseTalk][data-v="1"]'); check(until(lambda: a.locator('[data-a=setCaseTalk][data-v="1"].on').count() == 1), "等待室可以選有人說謊")
        if n > 1 or level == "hard": shot(a, "lobby_" + level + ("_" + scene if scene else ""))
        a.click("[data-a=start]")
        for p in ps: p.wait_for_selector(".myx .of", timeout=9000)
        if SHOTS: ps[0].wait_for_timeout(4500)  # 等開場標題消失再截圖
        return ps, code
    def truth(a): return a.evaluate("() => window.MK_TEST_ROOM((r) => r.ms.file.truth)")
    def count(p): return p.locator(".myx .cl .cc").count()
    def buy(p, i=0):
        n = count(p); b = p.locator(".myx .of").nth(i); b.click(); p.locator(".myx .of.on").click(); return until(lambda: count(p) == n + 1)
    def accuse(p, t):
        p.click('#myb-acc')
        for k, v in (("who", t["culpritId"]), ("why", t["motiveId"]), ("what", t["weaponId"]), ("where", t["crimeRoomId"])): p.click('[data-a="x.sel"][data-v="%s:%s"]' % (k, v))
    MEASURE = """() => { const W = innerWidth, de = document.documentElement, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const bt = [...document.querySelectorAll('.mys button, .myx button')].filter(vis).filter(b => !b.classList.contains('small')), small = bt.filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => b.textContent.trim() + b.getBoundingClientRect().width.toFixed(0) + 'x' + b.getBoundingClientRect().height.toFixed(0));
      const out = [...document.querySelectorAll('.mys *, .myx *')].filter(vis).filter(e => e.getBoundingClientRect().right > W + 1).length; const tiny = [...document.querySelectorAll('.mys *, .myx *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent.slice(0, 12));
      return { sx: Math.max(de.scrollWidth, document.body.scrollWidth) - W, out, small, tiny }; }"""
    def measure(p, label):
        m = p.evaluate(MEASURE); check(m["sx"] <= 0 and m["out"] == 0 and not m["small"] and not m["tiny"], label + "：沒有橫向溢出、按鈕夠大、文字夠大" + ("" if m["sx"] <= 0 and not m["out"] and not m["small"] and not m["tiny"] else " " + json.dumps(m, ensure_ascii=False)))

    # ── 一個人，普通（兩次指控機會） ──
    ps, code = setup(1, "normal"); a = ps[0]
    measure(a, "線索頁 390×664"); n0 = a.locator(".myx .of").count()
    a.locator(".myx .of").first.click(); check(a.locator(".myx .of.on").count() == 1 and count(a) == 0 and a.locator(".myx .cf").count() == 1, "按第一下只是選取、寫出種類和花費，不會扣費用")
    check(a.locator(".myx .of.on").click() is None and until(lambda: count(a) == 1) and a.locator(".myx .cc.fr").count() == 1, "再按一次才取得，新線索標出來")
    for _ in range(4): buy(a)
    check(count(a) == 5 and a.locator(".myx .of").count() == n0 - 5, "連續取得五條線索"); shot(a, "clues"); measure(a, "取得後的線索頁")
    a.click('[data-a="x.tab"][data-v=note]'); cells = a.locator(".myx .nc")
    cells.nth(0).click(); cells.nth(1).click(); cells.nth(1).click(); cells.nth(6).click(); cells.nth(21).click(); [cells.nth(9).click() for _ in range(3)]
    check(a.locator(".myx .nc.m-x").count() == 3 and a.locator(".myx .nc.m-o").count() == 1 and a.locator(".myx .nc.m-q").count() == 1, "筆記：✗、○、？")
    [cells.nth(9).click() for _ in range(1)]; check(a.locator(".myx .nc.m-q").count() == 0, "再點一下清除"); check(a.locator(".myx .cc.fr").count() == 0, "記了筆記，新線索的標示就拿掉"); measure(a, "筆記頁"); shot(a, "notes")
    a.click('[data-a="x.tab"][data-v=rule]'); check("案發地點就是調查時點兇手所在的房間" in a.inner_text(".myx .ru"), "推理規則完整顯示"); measure(a, "規則頁"); shot(a, "rules")
    a.reload(); a.wait_for_selector(".myx .cl .cc", timeout=12000)
    a.click('[data-a="x.tab"][data-v=note]'); check(until(lambda: a.locator(".myx .nc.m-x").count() == 3), "重新整理後，線索和筆記都還在")
    t = truth(a); w = dict(t, weaponId="O1" if t["weaponId"] != "O1" else "O2")
    a.click('#myb-acc'); check(a.locator('[data-a="x.accuse"][disabled]').count() == 1, "四項沒選完不能送出"); a.click('.acd .b2')
    accuse(a, w); check("用" in a.inner_text(".acd .sy") and "犯案。" in a.inner_text(".acd .sy"), "送出前寫出完整的一句話：" + a.inner_text(".acd .sy")); measure(a, "指控"); shot(a, "accuse"); a.click('[data-a="x.accuse"]')
    check(until(lambda: "機會1" in a.inner_text(".myx .hd .sts").replace("\n", "").replace(" ", "")) and a.locator(".my-sol").count() == 0 and a.locator(".acd").count() == 0, "指控錯誤：機會少一次，不給解答")
    check(until(lambda: "最後一次機會" in a.inner_text("#toast")), "提示還剩幾次機會：" + a.inner_text("#toast")); a.evaluate("document.getElementById('toast').style.display = 'none'")
    check("最後一次機會" in a.inner_text("#myb-acc") and "最後一次機會" in a.inner_text(".myx .nw"), "指控按鈕和提示寫出最後一次機會：" + a.inner_text("#myb-acc").replace("\n", " ") + "｜" + a.inner_text(".myx .nw").replace("\n", " ")); measure(a, "剩一次機會時"); shot(a, "last_chance")
    a.click('#myb-acc'); check("最後一次" in a.inner_text(".acd .dn"), "指控視窗提醒是最後一次：" + a.inner_text(".acd .dn")); a.click('.acd .b2')
    accuse(a, t); a.click('[data-a="x.accuse"]'); check(until(lambda: re.search("評級 [SABCD]", a.inner_text(".myx .vd"))) and a.locator("[data-a=again]").count() == 1, "破案，看到評級：" + a.inner_text(".myx .vd").replace("\n", " ")); print(a.evaluate("[...document.querySelectorAll('.overlay')].map(e=>e.id+'|'+e.className+'|'+getComputedStyle(e).display)")); check(until(lambda: a.evaluate("scrollY") == 0), "破案後捲回最上面"); check(a.evaluate("() => { const e = document.querySelector('.my-sol'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + 20, r.top + 20); return e.contains(t); }"), "結算不會蓋住解答"); measure(a, "結算"); shot(a, "end", False)
    a.locator(".myx .fd button").first.click(); check(until(lambda: a.locator(".my-sol").count() == 1 and a.locator(".my-steps li").count() > 2), "結案後有真相和推理過程：%d/%d" % (a.locator(".my-sol").count(), a.locator(".my-steps li").count()))
    a.locator(".myx .fd button").nth(1).click(); check(a.locator(".my-all li").count() >= 8, "可以展開全部線索"); shot(a, "solution")
    for x in ps: x.context.close()

    # ── 夜行列車・證詞，小手機 ──
    ps, code = setup(1, "hard", {0: (360, 600)}, "train", True); a = ps[0]
    check(a.locator('.myx .of:has-text("證詞")').count() == 4, "四張證詞，取得前只看得到種類"); measure(a, "列車線索頁 360 寬")
    while a.locator(".myx .of:not([disabled])").count(): buy(a)
    check(a.locator(".myx .cc:has-text('的證詞：「')").count() == 4, "證詞註明是誰說的"); shot(a, "train_clues")
    a.click('[data-a="x.tab"][data-v=note]'); check(a.locator(".myx .tb-r .nc").count() == 5 * 10, "筆記有五節車廂、四個人、四件物件、空車廂、案發地點"); a.locator(".myx .nc").nth(2).click(); a.locator(".myx .nc").nth(44).click(); a.locator(".myx .nc").nth(44).click()
    measure(a, "列車筆記頁 360 寬"); shot(a, "train_notes"); a.click('[data-a="x.tab"][data-v=rule]'); check("兇手說的一定是假話" in a.inner_text(".myx .ru") and "剛好有一節車廂是空的" in a.inner_text(".myx .ru"), "規則寫明證詞和空車廂"); measure(a, "列車規則頁")
    t = truth(a); accuse(a, dict(t, weaponId="Q1" if t["weaponId"] != "Q1" else "Q2")); check("只有 1 次" in a.inner_text(".acd .dn") or "最後一次" in a.inner_text(".acd .dn"), "困難：指控前提醒只有一次機會：" + a.inner_text(".acd .dn")); measure(a, "列車指控"); shot(a, "train_accuse"); a.click('[data-a="x.accuse"]')
    check(until(lambda: a.locator(".my-sol").count() == 1) and "機會已用完" in a.inner_text(".myx .vt") and "空的" in a.inner_text(".myx .em2"), "困難猜錯一次就用完機會，直接看解答，寫出哪一節是空的：" + a.inner_text(".myx .vt")); a.locator(".myx .fd button, .myx .stp .sw button").first.click(); measure(a, "列車結算"); shot(a, "train_solution")
    for x in ps: x.context.close()

    # ── 五人測試場景（不在等待室列出）：五個人、五個房間，還沒有插圖 ──
    for size in ((360, 640), DESK):
        urllib.request.urlopen(BASE + "/_reset"); a = page(size)
        a.evaluate("localStorage.setItem('mk_lastMode','mystery')"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=9000)
        a.click('[data-a=setCaseTalk][data-v="1"]'); until(lambda: a.locator('[data-a=setCaseTalk][data-v="1"].on').count() == 1)
        a.evaluate("() => window.MK_TEST_ROOM((r) => { r.settings.caseScene = 'five'; })"); a.click("[data-a=start]"); a.wait_for_selector(".myx .of", timeout=20000)
        check(a.locator('.myx .of:has-text("證詞")').count() == 5 and "五人測試場景" in a.inner_text(".myx .hd"), "五人場景：五張證詞、標題正確")
        check(a.locator("img[src*='who-F'], img[src*='room-R'], img[src*='obj-X']").count() == 0, "還沒有插圖的就不放圖")
        for _ in range(5): buy(a)
        a.click('[data-a="x.tab"][data-v=note]') if size != DESK else None
        check(a.locator(".myx .tb-r .nc").count() == 5 * 11, "筆記：五個人、五件物件、案發地點 × 五個房間")
        measure(a, "五人筆記 %dx%d" % size); shot(a, "five_notes_%d" % size[0])
        if size != DESK: a.click('[data-a="x.tab"][data-v=file]')
        check(a.locator(".myx .mp .pps:not(.ob) .pp").count() == 5 and a.locator(".myx .mp .pp .noimg.tx").count() >= 10, "地圖：五個人物、沒有圖的放名字首字"); measure(a, "五人地圖 %dx%d" % size)
        t = truth(a); accuse(a, t); check(a.locator('.acd .cwho [data-a="x.sel"]').count() == 5, "指控：五個人可以選"); measure(a, "五人指控 %dx%d" % size); shot(a, "five_accuse_%d" % size[0]); a.click('[data-a="x.accuse"]')
        check(until(lambda: a.locator(".my-sol").count() == 1), "五人場景可以破案、看到解答")
        a.context.close()

    # ── 三個人，普通：房主用電腦，其他人用手機 ──
    ps, code = setup(3, "normal", {0: DESK}); a, b, c = ps
    good = lambda p, sel: (lambda x: len(x) == 3 and len({y[1] for y in x}) == 3 and all(y[2] and y[1].startswith("my-") for y in x))(hall.faces(p, sel))
    check(until(lambda: good(a, ".myx .pg .mav img")), "玩家進度：名字旁邊是各自選的頭像 " + str(hall.faces(a, ".myx .pg .mav img")))
    buy(b); buy(b); check(until(lambda: "2 張" in a.inner_text(".myx .pg tr:has-text('弟弟')")), "看得到別人取得幾條"); check(count(a) == 0, "別人的線索不會出現在我這裡")
    mine = b.locator(".myx .cc p").first.inner_text(); raw = urllib.request.urlopen(BASE + "/rooms/%s/view.json" % code).read().decode(); views = json.loads(raw)
    has = [k for k, v in views.items() if mine in (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))]
    check(len(has) == 1, "資料庫裡，這條線索只發給取得的人"); check("culpritId" not in raw and "predicate" not in raw, "發給玩家的資料沒有答案")
    buy(a); measure(a, "電腦版 1280×720"); shot(a, "desk"); t = truth(a)
    accuse(b, t); b.click('[data-a="x.accuse"]'); check(until(lambda: b.locator(".my-sol").count() == 1), "先破案的人看到解答"); check(until(lambda: "已破案" in a.inner_text(".myx .pg tr:has-text('弟弟')")) and a.locator(".my-sol").count() == 0, "其他人只知道他破案了"); shot(b, "solved_wait")
    a.context.close(); check(until(lambda: b.evaluate("() => !!window.MK_DEBUG().host") or c.evaluate("() => !!window.MK_DEBUG().host"), 60000), "房主離線後，換人接手")
    check(count(c) == 0 and buy(c), "換房主後還可以繼續取得線索")
    accuse(c, t); c.click('[data-a="x.accuse"]'); until(lambda: c.locator(".my-sol").count() == 1)
    h = b if b.evaluate("() => !!window.MK_DEBUG().host") else c
    check(until(lambda: h.locator('[data-a="x.wrap"]').count() == 1), "新房主可以不等離線的人，直接結算"); h.click('[data-a="x.wrap"]')
    check(until(lambda: all(p.locator(".myx .rks").count() for p in (b, c))), "結算畫面出現"); shot(c, "rank", False)
    r = h.evaluate("() => window.MK_TEST_ROOM((r) => ({ d: r.ms.done, n: r.players.map(p => [p.id, p.name]) }))"); best = min(r["d"], key=lambda k: r["d"][k]["spent"]); win = dict(r["n"])[best]
    check((win + " 獲勝") in c.inner_text(".myx .vt") and c.locator(".myx .rks li").count() == 3, "排名：評級相同時，花費少的人贏")
    for x in (b, c): x.context.close()
    br.close()
check(not errs, "沒有程式錯誤" + (" " + str(errs[:3]) if errs else ""))
print("\n%s" % ("全部通過" if not fails else "失敗 %d 項：%s" % (len(fails), "；".join(fails)))); sys.exit(1 if fails else 0)
