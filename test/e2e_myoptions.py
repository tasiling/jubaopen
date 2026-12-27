"""霧港宅邸・開房間選項瀏覽器測試：共犯、進階交換、節奏、時間限制，以及檔案頁（地圖、人物）。各自調查是新的整頁畫面（.myx），交換線索進行中也是整頁畫面（.myx.trd）。
先執行 bun test/fakefb.js 8800 /tmp/mk2dist（同其他 e2e），再 python3 test/e2e_myoptions.py [截圖資料夾]"""
import json, os, re, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = os.environ.get("BASE", "http://localhost:8800")
SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
fails, errs = [], []
# 線索的文字：伺服器版的玩家頁沒有案件引擎（MK_PME 只在伺服器上），改用 bun 直接讀 src/mystery/engine.js 算；MK_SRC 可以指定 src 的位置
def clue_texts(page, cl):
    if page.evaluate("() => !!window.MK_PME"):
        return page.evaluate("(d) => Object.fromEntries(d.c.map(c => [c.id, MK_PME.renderClue(c, MK_PME.findPack(d.p, d.v))]))", cl)
    import subprocess, pathlib
    src = pathlib.Path(os.environ.get("MK_SRC") or pathlib.Path(__file__).resolve().parent.parent / "src") / "mystery" / "engine.js"
    r = subprocess.run(["bun", "-e", "const P = require(process.env.PME_JS), d = JSON.parse(require('fs').readFileSync(0, 'utf8')); console.log(JSON.stringify(Object.fromEntries(d.c.map((c) => [c.id, P.renderClue(c, P.findPack(d.p, d.v))]))));"], input=json.dumps(cl), capture_output=True, text=True, env=dict(os.environ, PME_JS=str(src)))
    return json.loads(r.stdout) if r.returncode == 0 and r.stdout.strip() else {}
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
PHONE, SMALL, DESK = (390, 664), (360, 600), (1280, 720)
MEASURE = """() => { const W = innerWidth, de = document.documentElement, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const bt = [...document.querySelectorAll('.mys button, .myx button')].filter(vis).filter(b => !b.classList.contains('small')), small = bt.filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => b.textContent.trim() + b.getBoundingClientRect().width.toFixed(0) + 'x' + b.getBoundingClientRect().height.toFixed(0));
  const cut = bt.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim().slice(0, 12));
  const out = [...document.querySelectorAll('.mys *, .myx *')].filter(vis).filter(e => e.getBoundingClientRect().right > W + 1).length; const tiny = [...document.querySelectorAll('.mys *, .myx *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent.slice(0, 12));
  return { sx: Math.max(de.scrollWidth, document.body.scrollWidth) - W, out, small, tiny, cut }; }"""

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
    def measure(p, label):
        m = p.evaluate(MEASURE); good = m["sx"] <= 0 and not (m["out"] or m["small"] or m["tiny"] or m["cut"]); check(good, label + "：沒有橫向溢出、按鈕夠大、文字夠大也沒被切掉" + ("" if good else " " + json.dumps(m, ensure_ascii=False)))
    def lobby(sizes, mode, opts):
        urllib.request.urlopen(BASE + "/_reset"); names = ("全零", "弟弟", "妹妹"); ps = [page(s) for s in sizes]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','mystery')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=9000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=9000)
        until(lambda: a.locator(".list-pl").count() == len(ps)); a.click("[data-a=setMode][data-v=%s]" % mode); until(lambda: a.locator("[data-a=setMode][data-v=%s].on" % mode).count() > 0); a.wait_for_timeout(300)  # 等版面換好再點下一個選項
        for act, v in opts:
            q = '[data-a=%s][data-v="%s"]' % (act, v); until(lambda: a.locator(q).count() == 1); a.click(q); check(until(lambda: a.locator(q + ".on").count() == 1), "等待室可以選 %s＝%s" % (act, v))
        return ps, code
    def start(ps, sel):
        ps[0].click("[data-a=start]")
        for p in ps: p.wait_for_selector(sel, timeout=15000)
        if ".trd" in sel: hall.skip_prep(*ps)
        if SHOTS: ps[0].wait_for_timeout(4500)
    def R(p, js): return p.evaluate("() => window.MK_TEST_ROOM((r) => (%s))" % js)
    def accuse(p, t):
        p.locator('[data-a="x.ask"][data-v=accuse]').first.click()
        for k, v in (("who", t["culpritId"]), ("why", t["motiveId"]), ("what", t["weaponId"]), ("where", t["crimeRoomId"])): p.click('[data-a="x.sel"][data-v="%s:%s"]' % (k, v))
    toast_off = "() => { const e = document.getElementById('toast'); if (e) e.style.display = 'none'; }"
    def tab(p, t): p.click('[data-a="x.tab"][data-v=%s]' % t)

    # ── 各自調查：共犯、限時、檔案頁（兩個場景） ──
    for scene, size, level, talk in (("manor", PHONE, "normal", ""), ("train", SMALL, "easy", "1")):
        ps, code = lobby([size], "mystery", [("setCaseScene", scene), ("setCaseTalk", talk), ("setCaseHelper", "1"), ("setCaseLv", level), ("setCaseLimit", "10")]); a = ps[0]; shot(a, "o_lobby_" + scene); start(ps, ".myx .of")
        check(until(lambda: re.search(r"(09|10):\d\d", a.inner_text(".myx .hd .tm"))), "看得到剩下幾分幾秒：" + a.inner_text(".myx .hd .sts").replace("\n", " ")); measure(a, scene + " 線索頁")
        while a.locator(".myx .of:not([disabled])").count() and a.locator(".myx .cl .cc").count() < 7:
            n = a.locator(".myx .cl .cc").count(); a.locator(".myx .of:not([disabled])").first.click(); a.locator(".myx .of.on").click(); until(lambda: a.locator(".myx .cl .cc").count() == n + 1)
        check(all(" 點" in x and "・" in x for x in a.locator(".myx .cc small").all_inner_texts()), "取得的線索標示種類和費用：" + a.locator(".myx .cc small").first.inner_text()); shot(a, "o_clues_" + scene)
        tab(a, "note"); N = 5 if scene == "train" else 4; w, r0 = ("Q1", "T2") if scene == "train" else ("O1", "H"); p0, r1 = ("P1", "T1") if scene == "train" else ("A", "L")
        def mark(k, n):
            for _ in range(n): a.click('[data-a="x.note"][data-v="%s"]' % k)
        mark("p:" + p0 + r1, 2); mark("o:" + w + r0, 2); mark("r:" + r0, 2); mark("p:" + p0 + r0, 1); mark("h:none", 1)
        if scene == "train": mark("e:T5", 2)
        check(a.locator('[data-v^="h:"]').count() == 5, "筆記有共犯一列（沒有＋四個人）"); measure(a, scene + " 筆記頁"); shot(a, "o_notes_" + scene)
        tab(a, "file"); check(a.locator(".myx .rmt").count() == N and a.locator(".myx .pps:not(.ob) .pp").count() == 4, "檔案頁：%d 個地點、4 個人物" % N)
        rooms = [x.get_attribute("aria-label") for x in a.locator(".myx .rmt").all()]; marked = [x for x in rooms if "你標記為" in x]
        check("你標記為" in rooms[0] and "案發地點" in rooms[1] and len(marked) == (3 if scene == "train" else 2) and a.locator(".myx .rmt .mks img").count() == 2, "地圖只出現自己標 ○ 的內容：" + "｜".join(rooms))
        measure(a, scene + " 檔案頁"); shot(a, "o_file_" + scene); texts = a.evaluate("() => window.MK_UI.S().party.mine.clues.map(c => [c.text, c.subjects])")
        for k in [a.locator('.myx .mp [data-a="x.look"]').nth(i).get_attribute("data-v") for i in range(a.locator('.myx .mp [data-a="x.look"]').count())]:
            a.locator('.myx .mp [data-a="x.look"][data-v="%s"]' % k).click(); want = sorted(t for t, s in texts if k in s); got = sorted(a.locator(".myx .fl .cg .cc p").all_inner_texts())
            if [g for g in got] != want: check(False, k + " 的線索清單不對 " + str(got) + str(want)); break
        else: check(True, "每個人物、地點、物件、共犯，都列出手上提到它的線索")
        a.locator('.myx .mp [data-a="x.look"][data-v="person:%s"]' % p0).click(); check("有相同動機的人" in a.inner_text(".myx .lh"), "人物檔案列出動機和有相同動機的人"); measure(a, scene + " 人物檔案"); shot(a, "o_person_" + scene)
        a.locator('.myx .mp [data-a="x.look"][data-v="room:%s"]' % r0).click(); check("隔壁是" in a.inner_text(".myx .lh"), "地點檔案列出隔壁"); measure(a, scene + " 地點檔案")
        t = R(a, "r.ms.file.truth"); accuse(a, t); check(a.locator('[data-a="x.accuse"][disabled]').count() == 1, "沒選共犯不能送出"); ch = a.locator('[data-a="x.sel"][data-v^="helper:"]'); check(ch.count() == 2 and "沒有共犯" in ch.first.inner_text(), "共犯只列出動機相同的人：" + "、".join(ch.all_inner_texts()))
        bad = [x.get_attribute("data-v") for x in ch.all() if x.get_attribute("data-v") != "helper:" + t["accompliceId"]][0]; a.click('[data-v="%s"]' % bad); measure(a, scene + " 指控"); shot(a, "o_accuse_" + scene); a.click('[data-a="x.accuse"]')
        left = {"easy": 3, "normal": 2}[level] - 1
        check(until(lambda: ("機會%d" % left) in a.inner_text(".myx .hd .sts").replace("\n", "").replace(" ", "")), "只有共犯錯，也算指控失敗，機會少一次：" + a.inner_text(".myx .hd .sts").replace("\n", " ")); a.evaluate(toast_off)
        check(a.locator("#myb-acc:not([disabled])").count() == 1 and ("最後一次機會" if left == 1 else "剩餘 %d 次機會" % left) in a.inner_text("#myb-acc"), "還有機會就可以直接再指控，按鈕寫出剩幾次：" + a.inner_text("#myb-acc").replace("\n", " "))
        if scene == "manor":
            accuse(a, t); a.click('[data-a="x.sel"][data-v="helper:%s"]' % t["accompliceId"]); a.click('[data-a="x.accuse"]'); check(until(lambda: a.locator(".my-sol").count() == 1) and "共犯" in a.inner_text(".my-sol .my-say"), "解答寫出共犯：" + a.inner_text(".my-sol .my-say")); a.locator(".myx .fd button, .myx .stp .sw button").first.click(); measure(a, "結算"); shot(a, "o_solution")
        else:
            a.evaluate("() => window.MK_TEST_ROOM((r) => { r.setTimer(1500, 'my_limit'); })"); check(until(lambda: a.locator(".my-sol").count() == 1) and "本案解答" in a.inner_text(".myx .vt"), "時間到：直接結算，公布解答"); shot(a, "o_timeup", False)
        a.context.close()

    # ── 交換線索：進階、共犯、快節奏，三個人 ──
    ps, code = lobby([PHONE, SMALL, DESK], "mytrade", [("setCaseHelper", "1"), ("setCaseTrade", "advanced"), ("setCasePace", "fast"), ("setCaseLv", "normal")]); a = ps[0]; shot(a, "o_lobby_trade"); check("進階交換" in ps[1].inner_text(".setting-sum") and "節奏快" in ps[1].inner_text(".setting-sum") and "可能有共犯" in ps[1].inner_text(".setting-sum"), "其他人看得到房主的設定：" + ps[1].inner_text(".setting-sum")); start(ps, ".trd .nw")
    check(all(x.locator(".trd.sc-manor").count() == 1 for x in ps), "霧港宅邸的交換線索是黑銅整頁畫面")
    ids = [p[0] for p in R(a, "r.players.map(p => [p.id, p.name])")]; P = dict(zip(ids, ps)); st = lambda: R(a, "{ turn: r.ms.ex.turn, step: r.ms.ex.step, no: r.ms.ex.turnNo, left: r.timerEndsAt - r.now(), truth: r.ms.file.truth, known: r.ms.ex.known, open: r.ms.ex.open, over: r.ms.step === 'over' }")
    check(30000 < st()["left"] <= 45000, "快節奏：詢問 45 秒"); multi = many = deals = 0
    def leak(label):
        raw = json.loads(urllib.request.urlopen(BASE + "/rooms/%s/view.json" % code).read().decode()); s = st(); cl = R(a, "({ c: r.ms.clues, p: r.ms.file.packId, v: r.ms.file.packVersion })"); texts = clue_texts(a, cl); bad = []
        for k, v in raw.items():
            v = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
            if any(x in v for x in ("culpritId", "predicate", "crimeRoomId", "accompliceId")): bad.append(k + " 含答案欄位")
            if k in s["known"]: bad += [k + " 看到 " + i for i, t in texts.items() if t in v and i not in s["known"][k] and i not in s["open"]]
        check(not bad and len(raw) >= 3, label + ("" if not bad else " " + str(bad[:4])))
    for k in range(16):
        s = st()
        if s["over"] or (multi >= 1 and many >= 2 and deals >= 4): break
        T = P[s["turn"]]; O = [P[i] for i in ids if i != s["turn"]]; until(lambda: T.locator('[data-a="x.about"]').count() == 13)
        check(T.locator('[data-a="x.about"]').count() == 13, "可以問 4 個人、4 個房間、4 件物件和共犯") if k == 0 else None
        T.locator('[data-a="x.about"]').nth(k % 4).click(); check("再選擇 1 個" in T.inner_text('[data-a="x.askgo"]') and T.locator('[data-a="x.askgo"][disabled]').count() == 1, "進階要選兩個對象才能送出") if k == 0 else None
        T.locator('[data-a="x.about"]').nth(4 + (k * 2) % 9).click(); measure(T, "進階詢問 %d 寬" % T.viewport_size["width"]) if k < 3 else None; shot(T, "o_ask_%d" % k) if k < 2 else None; T.click('[data-a="x.askgo"]'); until(lambda: st()["step"] == "offer")
        for o in O:
            if until(lambda: o.locator('[data-a="x.offpick"]').count() > 0, 1200):
                n = o.locator('[data-a="x.offpick"]').count()
                for i in range(min(2, n)): o.locator('[data-a="x.offpick"]').nth(i).click()
                if n > 1: many += 1; check("提供 2 張（" in o.inner_text('[data-a="x.offgo"]'), "可以拿出兩張，按鈕寫總點數") if many == 1 else None; shot(o, "o_offer") if many == 1 else None; measure(o, "進階回應 %d 寬" % o.viewport_size["width"]) if many < 3 else None
                o.click('[data-a="x.offgo"]')
        until(lambda: st()["step"] != "offer", 12000)
        if st()["step"] == "choose" and st()["no"] == s["no"]:
            until(lambda: T.locator('[data-a="x.from"]').count() > 0); leak("選擇時：內容還沒有發出去") if not deals else None; m = T.locator('[data-a="x.from"]').count(); done = 0
            for j in range(m):
                T.locator('[data-a="x.from"]').nth(j).click(); need = int(re.search(r"／(\d+) 點", T.inner_text(".myx .pips")).group(1)); rows = T.locator('[data-a="x.pay"]'); total, use = 0, []
                for i in range(rows.count()):
                    if total >= need: break
                    if rows.nth(i).is_disabled(): continue
                    rows.nth(i).click(); use.append(i); total += int(rows.nth(i).locator(".coin").inner_text())
                if total >= need: done += 1
                else: [rows.nth(i).click() for i in use]
            if m > 1: measure(T, "進階選擇 %d 寬" % T.viewport_size["width"]); shot(T, "o_choose_%d" % k)
            if done: lab = T.inner_text('[data-a="x.swapgo"]'); T.click('[data-a="x.swapgo"]'); deals += done; multi += done > 1; check("與 2 位玩家交換" in lab, "同時和兩個人換：" + lab) if done > 1 and multi == 1 else None
            else: T.click('[data-a="x.swapno"]')
        if not until(lambda: st()["no"] > s["no"]): check(False, "沒有換下一位"); break
    check(multi >= 1 and many >= 1, "成交 %d 筆，其中同時和兩個人換 %d 次、拿出多張 %d 次" % (deals, multi, many)); leak("交換後：每個人只多了換到的線索")
    b = ps[1]; tab(b, "file"); b.click('[data-a="x.look"][data-v="accomplice:any"]'); check("可能有一名" in b.inner_text(".myx .lh"), "檔案頁可以看共犯的線索"); measure(b, "交換線索的檔案頁 360 寬"); shot(b, "o_trade_file")
    t = st()["truth"]; accuse(b, t); b.click('[data-a="x.sel"][data-v="helper:%s"]' % t["accompliceId"]); b.click('[data-a="x.accuse"]'); check(until(lambda: all(p.locator(".myx .my-sol").count() == 1 for p in ps)), "說對五項破案，所有人看到解答"); shot(ps[2], "o_end_desk")
    for x in ps: x.context.close()

    # ── 郵輪謎案（四人五處，圍成一圈）、靜僻孤島（五人五處，山莊在中間）：黑銅畫面 ──
    for scene, name, size, talk, shape, ppl in (("cruise", "郵輪謎案", PHONE, "1", "ring", 4), ("island", "靜僻孤島", SMALL, "", "hub", 5)):
        ps, code = lobby([size], "mystery", [("setCaseScene", scene), ("setCaseTalk", talk), ("setCaseHelper", "1")]); a = ps[0]
        check(name in a.inner_text("body") and ("圍成一圈" if scene == "cruise" else "山莊在中間") in a.inner_text("body"), name + "：等待室有場景說明")
        check(a.locator("#app .scn button").count() == 4 and a.locator('#app .scn button.on[data-v="%s"] img' % scene).count() == 1, name + "：等待室的場景卡有圖，選到的標出來"); measure(a, name + " 等待室"); shot(a, "p_lobby_" + scene)
        start(ps, ".myx .of")
        P = a.evaluate("() => window.MK_UI.S().party")
        check(a.locator(".myx.sc-" + scene).count() == 1 and len(P["people"]) == ppl and len(P["rooms"]) == 5 and P["scene"].startswith(name), name + "：黑銅畫面、%d 個人、五處" % ppl)
        check(scene in (a.locator(".myx .hr .hb").get_attribute("src") or ""), name + "：主視覺用自己的背景圖")
        check(a.locator(".myx .hr img.sil").count() == ppl, name + "：主視覺有每個人的剪影")
        while a.locator(".myx .of:not([disabled])").count() and a.locator(".myx .cl .cc").count() < 5:
            n = a.locator(".myx .cl .cc").count(); a.locator(".myx .of:not([disabled])").first.click(); a.locator(".myx .of.on").click(); until(lambda: a.locator(".myx .cl .cc").count() == n + 1)
        check(a.locator(".myx .cl .cc").count() == 5, name + "：取得五條線索"); measure(a, name + " 線索頁"); shot(a, "p_clues_" + scene)
        tab(a, "note")
        check(a.locator('.myx [data-a="x.note"][data-v^="p:"]').count() == ppl * 5 and a.locator('.myx [data-a="x.note"][data-v^="r:"]').count() == 5, name + "：筆記 %d 個人 × 五處" % ppl); measure(a, name + " 筆記頁"); shot(a, "p_notes_" + scene)
        check(a.locator(".myx .my-reader").count() == 1, name + "：筆記上方可以換線索")
        lit = 0
        for _ in range(5):
            lit = max(lit, a.locator(".myx .my-linked").count())
            a.click('.myx .my-reader [data-a="x.cycle"][data-v="1"]'); a.wait_for_timeout(150)
        check(lit > 0, name + "：換線索時標亮相關的筆記格子")
        tab(a, "file"); check(a.locator(".myx .rms." + shape).count() == 1 and a.locator(".myx .rmt").count() == 5, name + "：地圖畫成" + ("一圈" if shape == "ring" else "山莊在中間"))
        check(a.locator(".myx .pps:not(.ob) .pp img").count() == ppl and a.locator(".myx .pps.ob .pp img").count() == len(P["weapons"]) and a.locator(".myx .rmt img").count() == 5, name + "：人物頭像、物件、場所都有圖")
        if shape == "ring": check(a.locator(".myx .rms.ring .vd").count() == 2 and a.locator(".myx .rms.ring .dr").count() == 3 and "也相連" in a.locator(".myx .rms.ring").get_attribute("aria-label"), "圍成一圈：上下排兩端各有通道，下排兩處相連")
        else: check(a.locator(".myx .rms.hub .hd2").count() == 2 and a.locator(".myx .rms.hub .rmh .rmt").get_attribute("data-v") == "room:I1", "山莊在中間，兩側各兩條通道")
        measure(a, name + " 檔案頁"); shot(a, "p_file_" + scene)
        t = R(a, "r.ms.file.truth"); accuse(a, t); a.click('[data-a="x.sel"][data-v="helper:%s"]' % t["accompliceId"]); measure(a, name + " 指控"); a.click('[data-a="x.accuse"]')
        check(until(lambda: a.locator(".my-sol").count() == 1), name + "：可以破案、看到解答"); a.context.close()
    # 交換線索：靜僻孤島，兩人加一位電腦
    ps, code = lobby([DESK, PHONE], "mytrade", [("setCaseScene", "island")]); start(ps, ".trd .nw")
    check(all(x.locator(".trd.sc-island").count() == 1 for x in ps) and "island" in (ps[0].locator(".trd .hr .hb").get_attribute("src") or ""), "交換線索：孤島用黑銅整頁畫面和孤島的背景圖")
    b = ps[1]; tab(b, "file"); check(b.locator(".myx .rms.hub").count() == 1 and b.locator(".myx .rmt").count() == 5, "交換線索：孤島地圖")
    check(len(ps[0].evaluate("() => window.MK_UI.S().party.people")) == 5, "交換線索：五個人"); measure(b, "交換線索 孤島 檔案頁")
    for x in ps: x.context.close()
    br.close()
check(not errs, "沒有程式錯誤" + (" " + str(errs[:3]) if errs else ""))
print("\n%s" % ("全部通過" if not fails else "失敗 %d 項：%s" % (len(fails), "；".join(fails)))); sys.exit(1 if fails else 0)
