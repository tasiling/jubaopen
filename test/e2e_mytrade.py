"""霧港宅邸・交換線索瀏覽器測試：和電腦玩、三個人互相交換、指控、重新整理、換房主、權限隔離、手機版面。
先執行 bun test/fakefb.js 8800 /tmp/mk2dist（同其他 e2e），再 python3 test/e2e_mytrade.py [截圖資料夾]"""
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
hall.CAST = ["my-%d" % k for k in range(8)]  # 每個人都選眾說紛雲的玩家人物：遊戲裡名字旁邊要是自己選的那一位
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
    def setup(sizes, level, bots=0, lv=None, train=False, prep=False):
        urllib.request.urlopen(BASE + "/_reset"); names = ("全零", "弟弟", "妹妹"); ps = [page(s) for s in sizes]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','mystery')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=9000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=9000)
        until(lambda: a.locator(".list-pl").count() == len(ps))
        a.click("[data-a=setMode][data-v=mytrade]"); check(until(lambda: a.locator("[data-a=setMode][data-v=mytrade].on").count() == 1), "等待室可以切換成「交換線索」")
        if len(ps) == 1 and not bots: return ps, code
        if train: a.click('[data-a=setCaseScene][data-v=train]'); a.click('[data-a=setCaseTalk][data-v="1"]'); check(until(lambda: a.locator('[data-a=setCaseScene][data-v=train].on').count() == 1 and a.locator('[data-a=setCaseTalk][data-v="1"].on').count() == 1), "選夜行列車和有人說謊")
        a.click("[data-a=setCaseLv][data-v=%s]" % level); until(lambda: a.locator("[data-a=setCaseLv][data-v=%s].on" % level).count() == 1)
        if bots:
            check(a.locator("[data-a=start][disabled]").count() == 1, "只有一個人又沒有電腦時，不能開始") if len(ps) == 1 else None
            a.click("[data-a=setBots][data-v='%d']" % bots); check(until(lambda: a.locator("[data-a=setCaseBot]").count() == 2), "加了電腦，可以選電腦的程度")
            if lv: a.click("[data-a=setCaseBot][data-v=%s]" % lv); until(lambda: a.locator("[data-a=setCaseBot][data-v=%s].on" % lv).count() == 1)
        shot(a, "t_lobby_%d" % len(ps)); a.click("[data-a=start]")
        for p in ps: p.wait_for_selector(".trd .nw", timeout=15000)
        if not prep: hall.skip_prep(*ps)
        if SHOTS: a.wait_for_timeout(4500)
        return ps, code
    def R(p, js): return p.evaluate("() => window.MK_TEST_ROOM((r) => (%s))" % js)
    def st(p): return R(p, "{ turn: r.ms.ex.turn, step: r.ms.ex.step, no: r.ms.ex.turnNo, truth: r.ms.file.truth, known: r.ms.ex.known, open: r.ms.ex.open, over: r.ms.step === 'over' }")
    def me(p): return p.evaluate("() => window.MK_DEBUG().me || (window.MK_DEBUG().S || {}).me")
    def accuse(p, t):
        p.locator('[data-a="x.ask"][data-v=accuse]').first.click()
        for k, v in (("who", t["culpritId"]), ("why", t["motiveId"]), ("what", t["weaponId"]), ("where", t["crimeRoomId"])): p.click('[data-a="x.sel"][data-v="%s:%s"]' % (k, v))
    def clues(p):  # 看過的線索張數：手機先切到「線索」分頁，數完切回「交換」
        ph = p.locator(".trd .tbr").count(); p.click('[data-a="x.tab"][data-v=clue]') if ph else None
        n = p.locator(".myx .cl .cc").count(); p.click('[data-a="x.tab"][data-v=act]') if ph else None
        return n
    toast_off = "() => { const e = document.getElementById('toast'); if (e) e.style.display = 'none'; }"

    # ── 一個人和三位電腦 ──
    ps, code = setup([PHONE], "normal", 3, prep=True); a = ps[0]; t0 = time.time()
    # 開局 30 秒的整理線索階段：手機先開筆記，看得到線索、可以做記號，還不能指控；時間到自己開始
    left = int(re.sub(r"\D", "", a.inner_text(".trd .ck2 b"))); check(20 <= left <= 30, "整理線索階段倒數 %d 秒" % left)
    check("整理線索" in a.inner_text(".trd .nw .tg") and "開始詢問" in a.inner_text(".trd .nw .sy p"), "上方寫出現在是整理線索階段、時間到後由誰開始")
    check(a.locator('.tbr [data-v=note].on').count() == 1 and a.locator(".my-reader").count() == 1 and a.locator(".myx .nh img").count() >= 16, "手機直接打開筆記，線索在上方，欄名和列名有插圖")
    a.locator(".myx .nc").nth(5).click(); check(a.locator(".myx .nc.m-x").count() == 1, "這段時間可以做記號"); a.click('[data-a="x.cycle"][data-v="1"]')
    for _ in range(3): a.locator(".myx .nc").nth(5).click()
    check(a.locator("#myb-acc[disabled]").count() == 1 and a.locator(".seats li.on").count() == 0, "還不能指控，也還沒有輪到誰"); measure(a, "整理線索階段"); shot(a, "t_prep")
    check(st(a)["step"] == "ask" and st(a)["no"] == 1 and until(lambda: a.locator(".trd .nw .tg", has_text="整理線索").count() == 0, 40000), "時間到，自動開始第一次詢問（開局後 %d 秒）" % (time.time() - t0)); check(a.locator("#myb-acc:not([disabled])").count() == 1, "之後就可以指控"); a.click('[data-a="x.tab"][data-v=act]')
    check(a.locator(".seats li").count() == 4 and a.inner_text(".seats").count("張") == 4, "看得到三位電腦和手牌張數")
    def wait_turn():
        if a.locator('[data-a="x.offpick"]').count(): a.locator('[data-a="x.offpick"]').first.click(); a.click('[data-a="x.offgo"]'); time.sleep(.5)
        return a.locator('[data-a="x.askgo"]').count() == 1
    ok_turn = until(wait_turn, 150000); check(ok_turn, "輪得到我詢問"); measure(a, "詢問 390×664"); a.evaluate(toast_off)
    check(a.locator('[data-a="x.askgo"][disabled]').count() == 1, "沒選對象不能詢問"); n0 = clues(a)
    a.locator('[data-a="x.about"]').nth(1).click(); check("詢問「" in a.inner_text('[data-a="x.askgo"]'), "按鈕寫出要詢問誰"); shot(a, "t_ask"); no = st(a)["no"]; a.click('[data-a="x.askgo"]')
    check(until(lambda: st(a)["step"] == "offer" or st(a)["no"] > no), "送出詢問")
    got = until(lambda: a.locator('[data-a="x.from"]').count() > 0 or st(a)["no"] > no, 20000); check(got, "電腦會回應")
    if a.locator('[data-a="x.from"]').count():
        a.locator('[data-a="x.from"]').first.click(); shot(a, "t_choose"); measure(a, "選擇交換"); 
        for i in range(a.locator('[data-a="x.pay"]').count()):
            if a.locator('[data-a="x.swapgo"]:not([disabled])').count(): break
            a.locator('[data-a="x.pay"]').nth(i).click()
        a.click('[data-a="x.swapgo"]') if a.locator('[data-a="x.swapgo"]:not([disabled])').count() else a.click('[data-a="x.swapno"]')
        check(until(lambda: clues(a) == n0 + 1), "換到一張新線索"); check(until(lambda: a.locator(".myx .nwt").count() >= 1), "新線索有標示"); shot(a, "t_got")
    a.click('[data-a="x.tab"][data-v=note]'); a.locator(".myx .nc").nth(0).click(); a.locator(".myx .nc").nth(21).click(); measure(a, "筆記頁（含物件位置）"); shot(a, "t_notes")
    a.click('[data-a="x.tab"][data-v=rule]'); check("物件" in a.inner_text(".myx .ru"), "推理規則含物件規則"); measure(a, "規則頁")
    a.reload(); a.wait_for_selector(".trd .tbr", timeout=12000); a.click('[data-a="x.tab"][data-v=note]'); check(until(lambda: a.locator(".myx .nc.m-x").count() == 2), "重新整理後，線索和筆記都還在")
    if not st(a)["over"]:
        t = st(a)["truth"]; w = dict(t, weaponId="O1" if t["weaponId"] != "O1" else "O2"); op = len(st(a)["open"])
        accuse(a, w); measure(a, "指控"); shot(a, "t_accuse"); a.click('[data-a="x.accuse"]'); check(until(lambda: a.locator(".seats .me .bad").count() == 1) and a.locator(".my-sol").count() == 0 and len(st(a)["open"]) == op + 1, "指控錯誤：公開一張線索，不給解答")
        a.evaluate(toast_off); accuse(a, t); a.click('[data-a="x.accuse"]')
    check(until(lambda: a.locator(".my-sol").count() == 1), "破案後看到解答"); check("獲勝" in a.inner_text(".myx .vt"), "結算寫出誰獲勝：" + a.inner_text(".myx .vt")); a.wait_for_timeout(600)
    check(a.evaluate("() => { const e = document.querySelector('.my-sol'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + 20, Math.min(innerHeight - 90, r.top + 20)); return !document.querySelector('.overlay.on') && !!t; }"), "結算不會蓋住解答"); measure(a, "結算"); shot(a, "t_end", False)
    a.locator(".myx .fd button, .myx .stp .sw button").first.click(); shot(a, "t_solution"); a.context.close()

    # ── 三個人：房主電腦、一支一般手機、一支小手機 ──
    ps, code = setup([DESK, PHONE, SMALL], "hard", train=True); a, b, c = ps; ids = [p[0] for p in R(a, "r.players.map(p => [p.id, p.name])")]; P = dict(zip(ids, ps))
    def leak(label):
        raw = json.loads(urllib.request.urlopen(BASE + "/rooms/%s/view.json" % code).read().decode()); s = st(a); cl = R(a, "({ c: r.ms.clues, p: r.ms.file.packId, v: r.ms.file.packVersion })"); texts = clue_texts(a, cl); bad = []
        for k, v in raw.items():
            v = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
            if "culpritId" in v or "predicate" in v or "crimeRoomId" in v: bad.append(k + " 含答案欄位")
            if k in s["known"]: bad += [k + " 看到 " + i for i, t in texts.items() if t and t in (v if "的證詞" in t else re.sub("「[^」]*」", "", v)) and i not in s["known"][k] and i not in s["open"]]
        check(not bad and any(texts.values()) and len(raw) >= 3, label + ("" if not bad else " " + str(bad[:4])))
    good = lambda p: (lambda x: len(x) == 3 and len({y[1] for y in x}) == 3 and all(y[2] and y[1].startswith("my-") for y in x))(hall.faces(p, ".seats .mav img"))
    BAR = """() => { const n = document.querySelector('.trd .nw'), r = e => e.getBoundingClientRect(), N = r(n), t = r(n.querySelector('.tg')), h = r(n.querySelector('h2')), p = r(n.querySelector('.sy p')), c = n.querySelector('.ck2'), b = r(n.querySelector('.br')), li = [...n.querySelectorAll('.rs li, .rl li')].map(r), side = !!n.querySelector('.rl');
      return li.length === 3 && li.every((x, i) => !i || x.left >= li[i - 1].right - 1) && (side ? t.left - li[2].right >= 6 && h.left - t.right >= 6 : li[0].left - t.right >= 6 && h.top >= t.bottom) && t.top - N.top >= 6 && p.top >= h.bottom - 1 && b.top - p.bottom >= (side ? 1 : 3) && Math.abs(b.bottom - N.bottom) <= 2 && (!c || r(c).left - h.right >= 0 || r(c).left - Math.max(h.left, 0) > 60); }"""
    for p in ps: check(until(lambda: p.evaluate(BAR)), "提示紙卡 %d 寬：狀態、步驟、標題、倒數之間都有間隔" % p.viewport_size["width"])
    for p in ps: check(until(lambda: good(p)), "玩家列 %d 寬：名字旁邊是各自選的頭像 %s" % (p.viewport_size["width"], hall.faces(p, ".seats .mav img")))
    leak("開局：每個人只收到自己的線索"); traded = 0
    for k in range(14):
        s = st(a)
        if s["over"]: break
        T = P[s["turn"]]; O = [P[i] for i in ids if i != s["turn"]]
        if not until(lambda: T.locator('[data-a="x.about"]').count() == 13): check(False, "詢問畫面沒有出現"); break
        check(all(o.locator('[data-a="x.askgo"]').count() == 0 for o in O), "只有輪到的人看得到詢問按鈕") if k == 0 else None
        T.locator('[data-a="x.about"]').nth(k % 13).click(); T.click('[data-a="x.askgo"]'); until(lambda: st(a)["step"] == "offer")
        for o in O:
            if until(lambda: o.locator('[data-a="x.offpick"]').count() > 0, 1200):
                if k == 0 or not traded: measure(o, "回應畫面 %d 寬" % o.viewport_size["width"]); 
                o.locator('[data-a="x.offpick"]').first.click(); shot(o, "t_offer_%d" % o.viewport_size["width"]) if not traded else None; o.click('[data-a="x.offgo"]')
        until(lambda: st(a)["step"] != "offer", 12000)
        if st(a)["step"] == "choose" and st(a)["no"] == s["no"]:
            until(lambda: T.locator('[data-a="x.from"]').count() > 0); leak("選擇時：內容還沒有發出去") if not traded else None
            T.locator('[data-a="x.from"]').first.click(); measure(T, "選擇畫面 %d 寬" % T.viewport_size["width"]) if traded < 3 else None
            for i in range(T.locator('[data-a="x.pay"]').count()):
                if T.locator('[data-a="x.swapgo"]:not([disabled])').count(): break
                T.locator('[data-a="x.pay"]').nth(i).click()
            if T.locator('[data-a="x.swapgo"]:not([disabled])').count(): T.click('[data-a="x.swapgo"]'); traded += 1
            else: T.click('[data-a="x.swapno"]')
        if not until(lambda: st(a)["no"] > s["no"]): check(False, "沒有換下一位"); break
        if traded >= 4: break
    check(traded >= 2, "三個人之間完成交換 %d 次" % traded); leak("交換後：每個人只多了換到的線索"); shot(c, "t_small"); measure(c, "小手機 360×600"); measure(a, "電腦版 1280×720"); shot(a, "t_desk")
    t = st(a)["truth"]; a.context.close(); check(until(lambda: any(p.evaluate("() => !!window.MK_DEBUG().host") for p in (b, c)), 60000), "房主離線後，換人接手")
    h = b if b.evaluate("() => !!window.MK_DEBUG().host") else c; b.evaluate(toast_off); accuse(b, t); b.click('[data-a="x.accuse"]')
    check(until(lambda: all(p.locator(".myx .my-sol").count() == 1 for p in (b, c))), "有人破案，所有人同時看到解答"); check("弟弟" in c.inner_text(".myx .vt") and c.locator(".myx .rks li").count() == 3, "其他人看到誰獲勝：" + c.inner_text(".myx .vt")); shot(c, "t_rank", False); measure(c, "結算 360 寬")
    for x in (b, c): x.context.close()
    br.close()
check(not errs, "沒有程式錯誤" + (" " + str(errs[:3]) if errs else ""))
print("\n%s" % ("全部通過" if not fails else "失敗 %d 項：%s" % (len(fails), "；".join(fails)))); sys.exit(1 if fails else 0)
