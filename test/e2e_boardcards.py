"""瀏覽器整合測試：誰是牛頭王、蟑螂撲克、情書、吸爆鬆餅（三人連線）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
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
    def setup(mode, setq=None):
        urllib.request.urlopen(BASE + "/_reset")
        names = ("全零", "弟弟", "妹妹")
        ps = [page() for _ in names]
        a = ps[0]
        a.fill("#name", names[0]); a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, n in zip(ps[1:], names[1:]):
            p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        if setq: a.click("[data-a=setQ][data-v=\"" + str(setq) + "\"]"); a.wait_for_timeout(600)
        return ps

    # ── 誰是牛頭王 ──
    ps = setup("nimmt", 66)
    check("到 66 頭牛" in ps[1].inner_text("#app"), "牛頭王：可以選「到 66 頭牛」")
    ps[0].click("[data-a=start]")
    for p in ps: p.wait_for_selector(".nm-rows", timeout=8000)
    check(all(p.locator(".nm-row").count() == 4 for p in ps), "牛頭王：桌上四列")
    check(all(p.locator("[data-a=nmPick]").count() == 10 for p in ps), "牛頭王：每人 10 張")
    for p in ps: p.locator("[data-a=nmPick]").first.click(); p.click("[data-a=nmGo]")
    check(wait_for(lambda: ps[0].locator(".nm-shown").count() or ps[0].locator("[data-a=nmRow]").count() or any(p.locator("[data-a=nmRow]").count() for p in ps)), "牛頭王：三人出牌後翻開")
    ps[0].screenshot(path=SHOTS + "nm_reveal.png", full_page=True)
    chooser = [p for p in ps if p.locator("[data-a=nmRow]").count()]
    if chooser: chooser[0].locator("[data-a=nmRow]").first.click()
    check(wait_for(lambda: all(p.locator("[data-a=nmPick]").count() == 9 for p in ps), 15000), "牛頭王：進入下一手，手上剩 9 張")
    for p in ps: p.close()

    # ── 蟑螂撲克 ──
    ps = setup("roach")
    ps[0].click("[data-a=start]")
    for p in ps: p.wait_for_selector(".k-roach .stage .px", timeout=8000)
    g = [p for p in ps if p.locator("[data-a=ckCard]").count()][0]
    g.locator("[data-a=ckCard]").first.click(); g.locator("[data-a=ckClaim]").nth(2).click(); g.locator("[data-a=ckTo]").first.click()
    g.click("[data-a=ckSend]")
    check(wait_for(lambda: any(p.locator("[data-a=ckGuess]").count() for p in ps)), "蟑螂撲克：收到牌的人可以猜")
    r = [p for p in ps if p.locator("[data-a=ckGuess]").count()][0]
    check("這是蒼蠅" in r.inner_text("#app").replace(" ", "") and r.locator("img[src*='c-fly.webp']").count() > 0, "蟑螂撲克：看到對方說的動物")
    r.click("[data-a=ckPeek]")
    check(wait_for(lambda: r.locator(".ck-reveal").count() and r.locator("[data-a=ckTo]").count() == 1), "蟑螂撲克：偷看後只能傳給還沒看過的人")
    r.locator("[data-a=ckClaim]").nth(0).click(); r.locator("[data-a=ckTo]").first.click(); r.click("[data-a=ckSend]")
    third = [p for p in ps if p is not g and p is not r][0]
    check(wait_for(lambda: third.locator("[data-a=ckGuess]").count() and third.locator("[data-a=ckPeek]").count() == 0), "蟑螂撲克：最後一人只能猜")
    third.locator("[data-a=ckGuess]").first.click()
    check(wait_for(lambda: g.locator(".ck-reveal").count()), "蟑螂撲克：翻牌結果大家都看得到")
    g.screenshot(path=SHOTS + "ck_reveal.png", full_page=True)
    for p in ps: p.close()

    # ── 情書（整頁畫面在 src/letter/，完整測試在 test/e2e_letter.py）──
    ps = setup("letter", 2)
    ps[0].click("[data-a=start]")
    for p in ps: p.wait_for_selector(".lt-app .sts", timeout=8000)
    mine = lambda p: p.locator('.lt-hc[data-a="x.card"]').count()
    check(wait_for(lambda: any(mine(p) for p in ps)), "情書：輪到的人可以選牌")
    t = [p for p in ps if mine(p)][0]
    check(mine(t) == 2 and all(p.locator(".hs .lt-hc").count() == 1 and mine(p) == 0 for p in ps if p is not t), "情書：輪到的人兩張，其他人一張而且不能按")
    t.screenshot(path=SHOTS + "ll_turn.png", full_page=True)
    def play_one(t):
        vals = [int(x) for x in t.locator(".lt-hc .hn b").all_inner_texts()]
        pickv = min(vals) if 7 not in vals or not any(v in (5, 6) for v in vals) else 7
        if not t.locator(".lt-hc.on").count(): t.locator(".lt-hc").nth(vals.index(pickv)).click()
        if t.locator('[data-a="x.target"]').count(): t.locator('[data-a="x.target"]').first.click()
        if t.locator('[data-a="x.guess"]').count(): t.locator('[data-a="x.guess"]').first.click()
        t.click("#ltb-go")
    play_one(t)
    check(wait_for(lambda: "打出" in ps[1].inner_text("#app")), "情書：大家看到出了什麼牌")
    ok2 = wait_for(lambda: any(mine(p) == 2 for p in ps if p is not t) or "取得 1 枚信物" in ps[0].inner_text("#app"))
    check(ok2, "情書：換下一位（或這輪結束）")
    for p in ps: p.close()

    # ── 吸爆鬆餅 ──
    ps = setup("muffin")
    ps[0].click("[data-a=start]")
    for p in ps: p.wait_for_selector(".k-muffin .mf-hand", timeout=8000)
    check(all(p.locator(".mf-hand .mf-card").count() == 3 for p in ps), "吸爆鬆餅：每人 3 張")
    t = [p for p in ps if p.locator("[data-a=mfDraw]").count()][0]
    t.screenshot(path=SHOTS + "mf_turn.png", full_page=True)
    t.click("[data-a=mfDraw]")
    check(wait_for(lambda: "抽取 1 張" in ps[0].inner_text("#app")), "吸爆鬆餅：抽牌後大家看到")
    t2 = None
    wait_for(lambda: any(p.locator("[data-a=mfDraw]").count() for p in ps if p is not t))
    t2 = [p for p in ps if p.locator("[data-a=mfDraw]").count()][0]
    check(t2 is not t, "吸爆鬆餅：換下一位")
    t2.locator("[data-a=mfSel]").first.click()
    check(t2.locator("[data-a=mfDraw]").count() == 1, "吸爆鬆餅：點牌後出現可以做的事")
    acts = t2.locator("[data-a=mfPlay]")
    if acts.count():
        if t2.locator("[data-a=mfTarget]").count(): t2.locator("[data-a=mfTarget]").first.click()
        t2.click("[data-a=mfPlay]")
        check(wait_for(lambda: "是否反制" in ps[0].inner_text("#app") or "是否反制" in ps[1].inner_text("#app")), "吸爆鬆餅：出行動牌後大家有時間擋")
        ps[0].screenshot(path=SHOTS + "mf_window.png", full_page=True)
    else:
        t2.click("[data-a=mfDraw]")
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
