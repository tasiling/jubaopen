"""瀏覽器整合測試：Emoji 猜歌、音樂快問快答、歌詞填空、音樂賓果。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import re, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)

urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE)
        return p
    def setup(mode, names):
        ps = [page() for _ in names]
        a = ps[0]
        a.fill("#name", names[0]); a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, n in zip(ps[1:], names[1:]):
            p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        a.wait_for_timeout(1500)
        return ps
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.2)
        return False

    # ───── Emoji 猜歌 ─────
    ps = setup("emoji", ("全零", "弟弟"))
    a = ps[0]
    a.click("[data-a=start]")
    check(wait_for(lambda: any(p.locator("[data-a=emPick]").count() == 3 for p in ps)), "Emoji 猜歌：出題的人看到三首歌")
    g = [p for p in ps if p.locator("[data-a=emPick]").count()][0]; o = [p for p in ps if p is not g][0]
    title = g.locator("[data-a=emPick] .ti").first.inner_text()
    g.locator("[data-a=emPick]").first.click()
    g.wait_for_selector("#emClue", timeout=5000)
    g.fill("#emClue", "有字🎵"); g.click("[data-a=emClue]")
    check(wait_for(lambda: "只能用表情符號" in g.inner_text("#toast"), 4000), "Emoji 猜歌：打字會被擋下來")
    g.fill("#emClue", "🌧️👩‍❤️‍👨🎵"); g.click("[data-a=emClue]")
    check(wait_for(lambda: "🌧" in o.inner_text(".emoji-clue")), "Emoji 猜歌：猜的人看到表情符號提示")
    o.fill("#emGuess", "猜錯的歌"); o.press("#emGuess", "Enter")
    check(wait_for(lambda: "猜錯的歌" in g.inner_text(".feed")), "Emoji 猜歌：猜錯的答案大家看得到")
    o.fill("#emGuess", title); o.click("[data-a=emGuess]")
    check(wait_for(lambda: "答案" in a.inner_text(".word-card small") and "再聽一次原曲" in a.inner_text("#app")), "Emoji 猜歌：猜對後公布答案、可以重聽原曲")
    o.screenshot(path=SHOTS + "em_reveal.png", full_page=True)
    for p in ps: p.close()

    # ───── 音樂快問快答 ─────
    ps = setup("quiz", ("全零", "妹妹"))
    a = ps[0]
    a.click("[data-a=start]")
    kinds = set()
    for k in range(3):
        check(wait_for(lambda: a.locator("[data-a=qzAns]").count() == 4, 16000), f"快問快答：第 {k + 1} 題有四個選項")
        kinds.add(a.inner_text(".head"))
        for p in ps:
            p.wait_for_selector("[data-a=qzAns]", timeout=5000); p.locator("[data-a=qzAns]").first.click()
        check(wait_for(lambda: a.locator(".opt.right").count() == 1, 5000), f"快問快答：第 {k + 1} 題公布正確答案")
        if k == 0: check(a.locator(".opt .who .fc").count() == 2 and a.locator(".opt .who .fc[title='妹妹']").count() == 1, "快問快答：公布答案時看得到每個人選了哪個")
        if k == 0: a.screenshot(path=SHOTS + "qz_reveal.png", full_page=True)
    for p in ps: p.close()

    # ───── 歌詞填空 ─────
    ps = setup("fill", ("全零", "弟弟"))
    a, b = ps
    a.click("[data-a=start]")
    check(wait_for(lambda: a.locator(".fill-line").count() == 1 and "＿" in a.inner_text(".fill-line"), 15000), "歌詞填空：查到歌詞後出題")
    head = a.inner_text(".head"); m = re.match(r"〈(.*)〉", head); title = m.group(1) if m else ""
    shown = a.inner_text(".fill-line").strip()
    full = None
    for cand in (title + "的第二句歌詞", title + "的第一句歌詞"):
        if len(cand) == len(shown) and all(x == "＿" or x == y for x, y in zip(shown, cand)): full = cand; break
    ans = "".join(y for x, y in zip(shown, full or "")) if full else ""
    ans = "".join(y for x, y in zip(shown, full) if x == "＿") if full else ""
    a.fill("#flAns", "錯字"); a.press("#flAns", "Enter")
    check(wait_for(lambda: "不對，再試試" in a.inner_text("#app"), 4000), "歌詞填空：答錯會提示再試")
    a.fill("#flAns", ans); a.click("[data-a=flAns]")
    check(wait_for(lambda: "答對了" in a.inner_text("#app"), 4000), f"歌詞填空：打出缺的字「{ans}」答對")
    b.fill("#flAns", ans); b.click("[data-a=flAns]")
    check(wait_for(lambda: a.locator(".fill-ans").count() == 1, 5000), "歌詞填空：大家都答對就公布整句")
    a.screenshot(path=SHOTS + "fill_reveal.png", full_page=True)
    # 第二題不作答，等最後 5 秒的四個選項：沒打字的人換成選項，打到一半的人保留輸入框
    check(wait_for(lambda: "第 2" in a.inner_text(".nx-prog") and a.locator("#flAns").count() == 1, 20000), "歌詞填空：進到第二題")
    b.fill("#flAns", "打到一半")
    check(wait_for(lambda: a.locator(".fl-opts .opt").count() == 4, 26000), "歌詞填空：最後 5 秒出現四個選項")
    check(a.locator("#flAns").count() == 0 and b.input_value("#flAns") == "打到一半" and b.locator(".fl-opts .opt").count() == 4, "歌詞填空：沒打字的人換成選項，打到一半的人保留輸入框")
    good = a.evaluate("() => window.MK_TEST_ROOM(r => r.ms.opts.indexOf(r.ms.q.answer))")
    b.locator(".fl-opts .opt").nth((good + 1) % 4).click(); a.locator(".fl-opts .opt").nth(good).click()
    check(wait_for(lambda: "答對了" in a.inner_text("#app"), 3000) and wait_for(lambda: b.locator(".fl-opts").count() == 0, 3000), "歌詞填空：選對得分，選錯的人選項收起來")
    for p in ps: p.close()

    # ───── 音樂賓果 ─────
    ps = setup("bingo", ("全零",))
    a = ps[0]
    check("一條線" in a.inner_text(".hl-set") and "全滿" in a.inner_text(".hl-set"), "音樂賓果：等待室可以選勝利條件")
    a.click("[data-a=start]")
    check(wait_for(lambda: a.locator(".bingo-cell").count() == 16), "音樂賓果：4×4 的卡")
    a.wait_for_timeout(2500)
    a.locator("[data-a=bgMark]").first.click()
    check(wait_for(lambda: a.locator(".bingo-cell.on").count() == 1 or a.locator(".bingo-cell.lock").count() == 1, 4000), "音樂賓果：點了之後圈起來或鎖住")
    check(wait_for(lambda: "剛剛是" in a.inner_text(".head"), 34000), "音樂賓果：時間到公布剛剛的歌名")
    a.screenshot(path=SHOTS + "bingo.png", full_page=True)
    for p in ps: p.close()
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
