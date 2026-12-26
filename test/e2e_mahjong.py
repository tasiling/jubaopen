"""瀏覽器整合測試：台灣麻將、日本麻將（含三麻）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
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
    def setup(mode, n=2):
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
        return ps
    def bots(a, k):
        a.click("[data-a=setBots][data-v=\"%d\"]" % k); a.wait_for_timeout(500)
    # 輪到誰就幫誰打：能胡就胡，有吃碰就過，不然點兩下最後一張
    def step(p):
        if p.locator(".mj-pay").count(): return None
        if p.locator("[data-a=mjTsumo]").count(): p.click("[data-a=mjTsumo]"); return "tsumo"
        if p.locator("[data-a=mjClaim][data-v=ron]:not([disabled])").count(): p.click("[data-a=mjClaim][data-v=ron]"); return "ron"
        if p.locator("[data-a=mjClaim][data-v=pass]:not([disabled])").count(): p.click("[data-a=mjClaim][data-v=pass]"); return "pass"
        tiles = p.locator(".mj-hand.mine button.mj")
        if tiles.count():
            t = tiles.nth(tiles.count() - 1)
            t.click(); p.wait_for_timeout(120)
            tiles = p.locator(".mj-hand.mine button.mj.sel")
            if tiles.count(): tiles.first.click(); return "discard"
        return None

    # ── 台灣麻將：2 人 + 2 電腦 ──
    ps = setup("mjtw"); a, b = ps
    check("麻將" in a.inner_text(".hl-cats"), "遊戲櫃有麻將撲克分類")
    check(a.locator("[data-a=start][disabled]").count() == 1 and "4 個位子" in a.inner_text("[data-a=start]"), "台麻：不到 4 個位子不能開始")
    bots(a, 2)
    check("一圈" in a.inner_text("#app"), "台麻：可以選圈數")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".mj-hand.mine", timeout=8000)
    def handN(p): return p.locator(".mj-hand.mine .mj").count()
    check(all(handN(p) in (16, 17) for p in ps), "台麻：手牌 16 張（莊家 17）：" + str([handN(p) for p in ps]))
    check("東一局" in a.inner_text(".mj-info") and "剩" in a.inner_text(".mj-info") and a.locator(".mj-seat .zj").count() == 1, "台麻：桌子中央有局數和剩餘張數，莊家的頭像有標記")
    # 四位玩家坐在四個邊（不是四個角），整頁不用捲動
    SEAT = "() => { const t = document.querySelector('.mj-table').getBoundingClientRect(), c = q => { const r = document.querySelector('.mj-seat.s' + q + ' .pf').getBoundingClientRect(); return [(r.left + r.width / 2 - t.left) / t.width, (r.top + r.height / 2 - t.top) / t.height]; }; return { p: [0, 1, 2, 3].map(c), scroll: document.documentElement.scrollHeight - innerHeight, hand: innerHeight - document.querySelector('.px.wood').getBoundingClientRect().bottom }; }"
    for w, h in ((390, 663), (390, 844), (375, 667), (1280, 720)):
        a.set_viewport_size({"width": w, "height": h}); a.wait_for_timeout(200); g = a.evaluate(SEAT); s0, s1, s2, s3 = g["p"]
        check(s0[1] > 0.8 and 0.25 < s0[0] < 0.75 and s1[0] > 0.8 and 0.2 < s1[1] < 0.7 and s2[1] < 0.2 and 0.2 < s2[0] < 0.75 and s3[0] < 0.2 and 0.2 < s3[1] < 0.7 and g["scroll"] <= 0 and g["hand"] >= 0, "台麻 %dx%d：四個人坐在四個邊，牌桌和手牌一個畫面放得下" % (w, h))
    a.set_viewport_size({"width": 390, "height": 844})
    check(a.locator(".mj-seat").count() == 4, "台麻：4 個座位")
    a.screenshot(path=SHOTS + "mj_tw_start.png", full_page=True)
    acts, t0, seen_result = [], time.time(), False
    while time.time() - t0 < 150:
        if any(p.locator(".mj-pay").count() for p in ps): break
        for p in ps:
            try:
                r = step(p)
                if r: acts.append(r)
            except Exception: pass
        time.sleep(0.25)
    if any(p.locator(".mj-pay").count() for p in ps):
        if True:
            seen_result = True
            pp = [p for p in ps if p.locator(".mj-pay").count()][0]
            pp.wait_for_timeout(400); pp.screenshot(path=SHOTS + "mj_tw_result.png", full_page=True)
    check(acts.count("discard") >= 3, "台麻：真人可以打牌（打了 %d 張）" % acts.count("discard"))
    check(seen_result, "台麻：打到一局結束，看得到結算")
    txt = [p for p in ps if p.locator(".mj-pay").count()][0].inner_text("#app") if seen_result else ""
    check(("台" in txt and "合計" in txt) or "流局" in txt, "台麻：結算顯示台數或流局")
    for p in ps:
        if p.locator("[data-a=mjNext]:not([disabled])").count(): p.click("[data-a=mjNext]")
    check(wait_for(lambda: a.locator(".mj-pay").count() == 0 and a.locator(".mj-hand.mine").count() == 1, 15000), "台麻：大家按下一局就開始下一局")
    for p in ps: p.close()

    # ── 日本麻將：1 人 + 3 電腦，打到看見寶牌 ──
    ps = setup("mjjp", 1); a = ps[0]
    bots(a, 3)
    check("東風戰" in a.inner_text("#app"), "日麻：可以選東風戰／半莊戰")
    a.click("[data-a=start]")
    a.wait_for_selector(".mj-hand.mine", timeout=8000)
    check("寶牌" in a.inner_text(".mj-dora") and a.locator(".mj-dora .mj.ind").count() == 1 and a.locator(".mj-dora .mj.dora").count() == 1, "日麻：顯示寶牌指示牌和這局的寶牌")
    check(a.locator(".mj .mjf").count() > 10 and a.evaluate("async () => { const u = getComputedStyle(document.querySelector('.mj .mjf')).backgroundImage.slice(5, -2), i = new Image(); i.src = u; await i.decode(); return i.naturalWidth; }") == 1260, "麻將牌的牌面圖載得到")
    check(handN(a) in (13, 14), "日麻：手牌 13 張（莊家 14）")
    acts, t0 = [], time.time()
    while time.time() - t0 < 25 and len([x for x in acts if x == "discard"]) < 4:
        try:
            r = step(a)
            if r: acts.append(r)
        except Exception: pass
        time.sleep(0.25)
    check(acts.count("discard") >= 2, "日麻：真人可以打牌")
    check(a.locator(".mj-river .mj").count() >= 4 or a.locator(".mj-pay").count() == 1, "日麻：河裡有打出的牌（或這局已經結束）")
    a.screenshot(path=SHOTS + "mj_jp_play.png", full_page=True)
    a.close()

    # ── 三麻：2 人 + 1 電腦 ──
    ps = setup("mjjp"); a, b = ps
    check(a.locator("[data-a=start][disabled]").count() == 1, "日麻：2 人要加電腦")
    bots(a, 1)
    check("三麻" in a.inner_text("#app"), "日麻：3 個位子是三麻")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".mj-hand.mine", timeout=8000)
    check(a.locator(".mj-seat").count() == 3, "三麻：3 個座位")
    allt = " ".join(p.evaluate("() => [...document.querySelectorAll('.mj-hand.mine .mj')].map(x => x.title).join(' ')") for p in ps)
    check("筒" in allt and not any(ch + "萬" in allt for ch in "二三四五六七八"), "三麻：手上沒有二到八萬")
    check("35000" in a.inner_text("#app"), "三麻：每人 35000 點")
    a.screenshot(path=SHOTS + "mj_sanma.png", full_page=True)

    errs2 = [e for e in errs if "favicon" not in e]
    check(not errs2, "沒有頁面錯誤" + ("：" + " | ".join(errs2[:3]) if errs2 else ""))
    br.close()
print("\n失敗：" + str(len(fails)) if fails else "\n全部通過")
sys.exit(1 if fails else 0)
