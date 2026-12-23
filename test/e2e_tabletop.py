"""瀏覽器整合測試：出包魔法師、13道線索、詐賭巫師、古堡庸醫、幽靈筆跡。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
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

    # ── 13道線索（完整測試在 e2e_clues.py）──
    ps = setup("clues13", 3)
    for p in ps: p.wait_for_selector(".cl-app.pick", timeout=8000)
    for p in ps:
        for t0 in ("P", "L", "W"): p.locator(".cl-deal [data-v^=\"%s\"]" % t0).first.click()
        p.click("#cls")
    check(wait_for(lambda: ps[0].locator(".cl-note").count() == 1, 8000), "13線索：大家挑完，開始調查")
    a = ps[0]; a.click("#clv-case")
    check(a.locator(".cl-case .rw.me [aria-label*=尚未得知]").count() == 3, "13線索：看不到自己的案件")
    t = who(ps, "#cla-ask:not([disabled])")
    if t:
        t.click("#cla-ask"); t.locator("#clw-0").click(); t.click("#clk-0"); t.click("#cls")
        check(wait_for(lambda: a.locator(".cl-qa .q").count() == 1), "13線索：問問題，大家看得到答案")
    a.wait_for_timeout(400); a.screenshot(path=SHOTS + "tt_clues13.png", full_page=True)
    close(ps)

    # ── 詐賭巫師（施法畫面的完整測試在 e2e_cheaty.py）──
    ps = setup("cheaty", 3)
    for p in ps: p.wait_for_selector(".cxa.s-bet", timeout=8000)
    for i, p in enumerate(ps):
        if p.locator("#cmxb-jok").count(): p.click("#cmxb-jok")  # 每輪開始的裁判介紹
        p.click("#cmxf-%d" % i); p.click("#cmxb-go")
    check(wait_for(lambda: who(ps, "#cmxb-pass:not([disabled])") is not None, 8000), "詐賭：押完注，開始施法")
    t = who(ps, "#cmxb-pass:not([disabled])")
    cards = t.locator(".cxa button.hcd")
    picked = False
    for i in range(cards.count()):
        if "蓋放" in cards.nth(i).inner_text() or "翻開" in cards.nth(i).inner_text():
            cards.nth(i).click(); picked = True; break
    if picked:
        t.locator(".cxa button.fx[data-a='x.f']").first.click(); t.click("#cmxb-go")
        check(wait_for(lambda: ps[0].locator(".cxa .sc, .cxa .sh").count() >= 1), "詐賭：施法到鬥士身上")
    ps[0].wait_for_timeout(400); ps[0].screenshot(path=SHOTS + "tt_cheaty.png", full_page=True)
    for _ in range(12):
        t = who(ps, "#cmxb-pass:not([disabled])")
        if not t: break
        t.click("#cmxb-pass"); t.click("#cmxb-pass"); time.sleep(0.4)  # 不再施法要按兩次確定
    check(wait_for(lambda: "最後力量" in ps[0].inner_text("#app"), 8000), "詐賭：大家跳過後公布結果")
    ps[0].screenshot(path=SHOTS + "tt_cheaty_result.png", full_page=True)
    close(ps)

    # ── 古堡庸醫 ──
    ps = setup("quacks", 2); a, b = ps
    for p in ps: p.wait_for_selector("#qka-draw", timeout=8000)
    def blue(p):
        if p.locator(".qk-blue").count(): p.locator('.qk-blue [data-a="x.blue"]').last.click(); p.wait_for_timeout(250)
    for p in ps:
        for _ in range(3):
            blue(p)
            if p.locator("#qka-draw:not([disabled])").count(): p.click("#qka-draw"); p.wait_for_timeout(300)
    check(a.locator(".qk-pot .ch").count() >= 1 and a.locator(".qk-pot .nx").count() == 1 and a.locator(".qk-gauge .fu").count() == 1, "庸醫：抽的材料畫在鍋子的螺旋格上，下一格有標示，旁邊有櫻桃炸彈引信（完整檢查在 e2e_quacks.py）")
    a.screenshot(path=SHOTS + "tt_quacks.png", full_page=True)
    for p in ps:
        blue(p)
        if p.locator("#qka-stop:not([disabled])").count(): p.click("#qka-stop")
    check(wait_for(lambda: a.locator(".qk-res").count() == 1, 8000), "庸醫：停手後結算")
    a.screenshot(path=SHOTS + "tt_quacks_buy.png", full_page=True)
    for p in ps:
        p.wait_for_selector(".s-buy", timeout=8000)
        if p.locator("#qkc-vp").count(): p.click("#qkc-vp"); p.wait_for_timeout(300)
        p.click("#qka-done")
    check(wait_for(lambda: "2 / 9" in a.inner_text(".qk-top .rd"), 8000), "庸醫：進入第 2 回合")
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
