"""瀏覽器整合測試：出包魔法師、13道線索、詐賭巫師、郎中闖江湖、幽靈筆跡。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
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
    def setup(mode, n):
        urllib.request.urlopen(BASE + "/_reset")
        names = ("全零", "弟弟", "妹妹", "表哥")[:n]
        ps = [page() for _ in names]
        a = ps[0]
        a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.fill("#name", names[0]); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]):
            p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == n)
        a.click("[data-a=start]")
        return ps
    def who(ps, sel):
        for p in ps:
            if p.locator(sel).count(): return p
        return None
    def close(ps):
        for p in ps: p.close()

    # ── 出包魔法師 ──
    ps = setup("abraca", 2); a, b = ps
    for p in ps: p.wait_for_selector(".wz-grid", timeout=8000)
    check(a.locator(".wz-p.me .wz-rack b").all_inner_texts() == ["?"] * 5 and "?" not in a.locator(".wz-p:not(.me) .wz-rack").inner_text(), "出包：自己的石頭看不到、對手的看得到")
    t = who(ps, ".wz-sp.on")
    check(t is not None, "出包：輪到的人可以喊咒語")
    if t:
        t.click(".wz-sp[data-v=\"8\"]")
        check(wait_for(lambda: "魔法藥水" in a.inner_text(".wz-ev")), "出包：喊咒語後大家看到結果")
    a.wait_for_timeout(500); a.screenshot(path=SHOTS + "tt_abraca.png", full_page=True)
    close(ps)

    # ── 13道線索 ──
    ps = setup("clues13", 3)
    for p in ps: p.wait_for_selector("[data-a=c13PickGo]", timeout=8000)
    for p in ps:
        for t0 in ("P", "L", "W"):
            p.locator("[data-a=c13Pick][data-v^=\"%s\"]" % t0).first.click()
        p.click("[data-a=c13PickGo]")
    check(wait_for(lambda: ps[0].locator(".c13-cases").count() == 1, 8000), "13線索：大家挑完，開始調查")
    a = ps[0]
    check(a.locator(".c13-case .c13.back").count() == 3, "13線索：看不到自己的案件")
    t = who(ps, "[data-a=c13Mode][data-v=ask]")
    if t:
        t.click("[data-a=c13Mode][data-v=ask]"); t.locator("[data-a=c13To]").first.click(); t.click("[data-a=c13Ask][data-v=\"0\"]")
        check(wait_for(lambda: a.locator(".c13-log .c13-q").count() == 1), "13線索：問問題，大家看得到答案")
    a.wait_for_timeout(400); a.screenshot(path=SHOTS + "tt_clues13.png", full_page=True)
    close(ps)

    # ── 詐賭巫師 ──
    ps = setup("cheaty", 3)
    for p in ps: p.wait_for_selector("[data-a=cmBet]", timeout=8000)
    for i, p in enumerate(ps):
        p.click("[data-a=cmBet][data-v=\"%d\"]" % i); p.click("[data-a=cmBetGo]")
    check(wait_for(lambda: who(ps, "[data-a=cmPass]") is not None, 8000), "詐賭：押完注，開始施法")
    t = who(ps, "[data-a=cmPass]")
    cards = t.locator("button.cm-card")
    picked = False
    for i in range(cards.count()):
        if "蓋著" in cards.nth(i).inner_text() or "翻開" in cards.nth(i).inner_text():
            cards.nth(i).click(); picked = True; break
    if picked:
        t.locator("button.cm-f").first.click()
        check(wait_for(lambda: ps[0].locator(".cm-sp").count() >= 1), "詐賭：施法到鬥士身上")
    ps[0].wait_for_timeout(400); ps[0].screenshot(path=SHOTS + "tt_cheaty.png", full_page=True)
    for _ in range(12):
        t = who(ps, "[data-a=cmPass]")
        if not t: break
        t.click("[data-a=cmPass]"); time.sleep(0.4)
    check(wait_for(lambda: "最後力量" in ps[0].inner_text("#app"), 8000), "詐賭：大家跳過後公布結果")
    ps[0].screenshot(path=SHOTS + "tt_cheaty_result.png", full_page=True)
    close(ps)

    # ── 郎中闖江湖 ──
    ps = setup("quacks", 2); a, b = ps
    for p in ps: p.wait_for_selector("[data-a=qkDraw]", timeout=8000)
    for p in ps:
        for _ in range(3):
            if p.locator("[data-a=qkBlue]").count(): p.locator("[data-a=qkBlue]").first.click()
            if p.locator("[data-a=qkDraw]").count(): p.click("[data-a=qkDraw]"); p.wait_for_timeout(200)
    check(a.locator(".qk-svg .qk-chips > g").count() >= 1 and a.locator(".qk-svg .qk-next").count() == 1 and a.locator(".qk-gauge .pips i").count() == 7, "郎中：抽的材料畫在鍋子的螺旋格上，下一格有標示，旁邊有櫻桃炸彈壓力計")
    a.screenshot(path=SHOTS + "tt_quacks.png", full_page=True)
    for p in ps:
        if p.locator("[data-a=qkBlue]").count(): p.locator("[data-a=qkBlue]").first.click(); p.wait_for_timeout(200)
        if p.locator("[data-a=qkStop]").count(): p.click("[data-a=qkStop]")
    check(wait_for(lambda: a.locator(".qk-eval").count() == 1, 8000), "郎中：停手後結算")
    a.screenshot(path=SHOTS + "tt_quacks_buy.png", full_page=True)
    for p in ps:
        if p.locator("[data-a=qkChoose]").count(): p.locator("[data-a=qkChoose]").first.click(); p.wait_for_timeout(200)
        p.click("[data-a=qkDone]")
    check(wait_for(lambda: "第 2／9 回合" in a.inner_text("#app"), 8000), "郎中：進入第 2 回合")
    close(ps)

    # ── 幽靈筆跡（4 人兩隊）──
    ps = setup("phantom", 4)
    check(wait_for(lambda: who(ps, "[data-a=phChoose]") is not None, 8000), "幽靈：日隊幽靈可以選物品")
    who(ps, "[data-a=phChoose]").locator("[data-a=phChoose]").first.click()
    check(wait_for(lambda: who(ps, "[data-a=phAsk]") is not None, 8000), "幽靈：日隊靈媒可以問問題")
    m = who(ps, "[data-a=phAsk]")
    m.locator("[data-a=phQ]").nth(0).click(); m.locator("[data-a=phQ]").nth(1).click(); m.click("[data-a=phAsk]")
    check(wait_for(lambda: who(ps, "[data-a=phAnswer]") is not None, 8000), "幽靈：幽靈收到 2 張題目卡")
    sp = who(ps, "[data-a=phAnswer]")
    obj = sp.inner_text(".heard")
    sp.locator("[data-a=phPickQ]").first.click()
    sp.fill("#phAns", "Xyzw" if True else "")
    sp.click("[data-a=phAnswer]")
    check(wait_for(lambda: who(ps, "[data-a=phStop]") is not None, 6000), "幽靈：開始寫字，靈媒可以喊停")
    m.wait_for_timeout(2800)
    others = [p for p in ps if p is not m and p is not sp]
    check(any("X" in p.inner_text(".ph-pad") for p in others), "幽靈：對手也看得到寫出來的字")
    m.click("[data-a=phStop]")
    m.wait_for_timeout(500); m.screenshot(path=SHOTS + "tt_phantom.png", full_page=True)
    check(wait_for(lambda: who(ps, "[data-a=phAsk]") is not None and who(ps, "[data-a=phAsk]") is not m, 8000), "幽靈：換月隊")
    close(ps)

    errs2 = [e for e in errs if "favicon" not in e]
    check(not errs2, "沒有頁面錯誤" + ("：" + " | ".join(errs2[:3]) if errs2 else ""))
    br.close()
print("\n失敗：" + str(len(fails)) if fails else "\n全部通過")
sys.exit(1 if fails else 0)
