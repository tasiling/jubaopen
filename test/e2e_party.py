"""瀏覽器整合測試：五種派對玩法（三人連線）。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist
"""
import json, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []


def check(cond, label):
    print(("✔ " if cond else "✘ ") + label)
    if not cond:
        fails.append(label)


urllib.request.urlopen(BASE + "/_reset")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=[
        "--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
        "--use-file-for-fake-audio-capture=/tmp/melody.wav", "--autoplay-policy=no-user-gesture-required"])

    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "favicon" not in m.text and "Failed to load resource" not in m.text else None)
        p.goto(BASE)
        return p

    def setup(mode, names=("全零", "弟弟", "妹妹")):
        ps = [page() for _ in names]
        a = ps[0]
        a.fill("#name", names[0]); a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, n in zip(ps[1:], names[1:]):
            p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        a.wait_for_timeout(800)
        return ps

    def wait_text(p, text, ms=10000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            if text in p.inner_text("#app"):
                return True
            p.wait_for_timeout(250)
        return False

    # ───── 誰是臥底 ─────
    ps = setup("undercover")
    a = ps[0]
    check("誰是臥底" in ps[1].inner_text("#app") and "局數 3 局" in ps[1].inner_text("#app"), "臥底：等待室顯示玩法和預設局數")
    check("麥克風測試" not in a.inner_text("#app") and "主題（可複選）" not in a.inner_text("#app"), "臥底：不用唱歌、不用曲庫，等待室不顯示這些設定")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".word-card", timeout=8000)
    words = [p.inner_text(".word-card b") for p in ps]
    check(len(set(words)) == 2, f"臥底：有人拿到不同的詞（{words}）")
    ps[0].fill("#ucText", words[0]); ps[0].click("[data-a=ucDesc]"); ps[0].wait_for_timeout(800)
    check("不能直接說出" in ps[0].inner_text("#toast"), "臥底：描述裡說出詞會被擋")
    for i, p in enumerate(ps):
        p.fill("#ucText", f"這是我的描述{i}"); p.press("#ucText", "Enter")
    check(wait_text(a, "投票選出要出局的玩家"), "臥底：大家描述完進入投票")
    a.screenshot(path=SHOTS + "p_uc_vote.png", full_page=True)
    spy_idx = [i for i, w in enumerate(words) if words.count(w) == 1][0]
    spy_name = ["全零", "弟弟", "妹妹"][spy_idx]
    for i, p in enumerate(ps):
        target = spy_name if i != spy_idx else ["全零", "弟弟", "妹妹"][(spy_idx + 1) % 3]
        p.locator("button.opt[data-a=ucVote]", has_text=target).first.click()
    sp = ps[spy_idx]
    check(wait_text(sp, "你是臥底"), "臥底：被投出的臥底可以猜詞")
    sp.fill("#ucGuess", "猜錯的詞"); sp.click("[data-a=ucGuess]")
    check(wait_text(a, "好人獲勝"), "臥底：臥底猜錯，好人獲勝並公布兩個詞")
    a.screenshot(path=SHOTS + "p_uc_result.png", full_page=True)
    for p in ps: p.close()

    # ───── 一字提示 ─────
    ps = setup("justone")
    a = ps[0]
    a.click("[data-a=setQ][data-v='7']"); a.wait_for_timeout(500)
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".head", timeout=8000)
    a.wait_for_timeout(800)
    guesser = [p for p in ps if "輪到你猜題" in p.inner_text("#app")]
    givers = [p for p in ps if p not in guesser]
    check(len(guesser) == 1 and len(givers) == 2, "一字提示：一人猜、兩人給提示")
    g = guesser[0]
    word = givers[0].inner_text(".word-card b")
    check(word not in g.inner_text("#app"), "一字提示：猜的人看不到答案")
    givers[0].fill("#jo0", "重複"); givers[0].fill("#jo1", "嗶啵甲"); givers[0].click("[data-a=joClue]")
    givers[1].fill("#jo0", "重複"); givers[1].fill("#jo1", "嗶啵乙"); givers[1].click("[data-a=joClue]")
    check(wait_text(givers[0], "紅色的提示會被移除"), "一字提示：提示寫完進入檢查")
    check(givers[0].locator(".clue.off").count() == 2, "一字提示：重複的提示自動抵消")
    givers[0].screenshot(path=SHOTS + "p_jo_check.png", full_page=True)
    for p in givers: p.click("[data-a=joReady]")
    check(wait_text(g, "依提示猜出這個詞"), "一字提示：換猜的人作答")
    check("重複" not in g.inner_text(".clues") and "嗶啵甲" in g.inner_text(".clues"), "一字提示：猜的人只看到沒被抵消的提示")
    g.fill("#joGuess", word); g.click("[data-a=joGuess]")
    check(wait_text(a, "猜對了"), "一字提示：猜對")
    a.screenshot(path=SHOTS + "p_jo_right.png", full_page=True)
    for p in ps: p.close()

    # ───── 年代排排站 ─────
    ps = setup("timeline", ("全零", "弟弟"))
    a, b = ps
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".tl", timeout=10000)
    a.wait_for_timeout(500)
    act = a if "輪到你排歌" in a.inner_text("#app") else b
    other = b if act is a else a
    check(act.locator("[data-a=tlPlace]").count() == 2 and act.locator("[data-a=tlOpt]").count() == 4, "年代排排站：可以選位置和猜歌名")
    act.screenshot(path=SHOTS + "p_tl_place.png", full_page=True)
    act.locator("[data-a=tlOpt]").first.click()
    act.locator("[data-a=tlPlace]").first.click(); act.click("[data-a=tlGo]")
    check(wait_text(other, "支付 1 枚代幣"), "年代排排站：別人可以花代幣搶")
    other.locator("[data-a=tlSteal]").first.click()
    a.wait_for_selector(".reveal-title", timeout=8000)
    check(" 年" in a.inner_text(".stage"), "年代排排站：公布年份和結果")
    a.screenshot(path=SHOTS + "p_tl_reveal.png", full_page=True)
    for p in ps: p.close()

    # ───── 哼唱猜歌 ─────
    ps = setup("hum", ("全零", "弟弟"))
    a, b = ps
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".head", timeout=10000)
    a.wait_for_timeout(500)
    hm = a if "輪到你哼歌" in a.inner_text("#app") else b
    gs = b if hm is a else a
    check(hm.locator("[data-a=humPreview]").count() == 1 and "你要哼的歌" in hm.inner_text("#app"), "哼唱猜歌：哼的人看得到歌名，可以偷聽")
    check("你要哼的歌" not in gs.inner_text("#app"), "哼唱猜歌：其他人看不到歌名")
    hm.click("[data-a=humPreview]"); hm.wait_for_timeout(600)
    hm.click("[data-a=humGo]")
    gs.wait_for_selector("button.opt[data-a=humAns]", timeout=6000)
    gs.screenshot(path=SHOTS + "p_hum_guess.png", full_page=True)
    gs.locator("button.opt[data-a=humAns]").first.click()
    check(wait_text(hm, "+") and hm.locator(".reveal-title").count() == 1, "哼唱猜歌：作答後公布答案和得分")
    check(hm.locator(".opt.right").count() == 1 and hm.locator(".opt .who .fc[title='%s']" % ("弟弟" if gs is b else "全零")).count() == 1, "哼唱猜歌：公布答案時看得到每個人選了哪個")
    for p in ps: p.close()

    # ───── 關鍵字接唱 ─────
    ps = setup("keyword", ("全零", "弟弟"))
    a, b = ps
    a.click("[data-a=start]")
    a.wait_for_selector("[data-a=kwGrab]", timeout=8000)
    a.screenshot(path=SHOTS + "p_kw_grab.png", full_page=True)
    a.click("[data-a=kwGrab]")
    a.wait_for_selector("[data-a=kwStart]", timeout=5000)
    check("正在唱" in b.inner_text("#app") or wait_text(b, "正在唱", 3000), "關鍵字接唱：其他人看到誰在唱")
    check(a.locator("#kwTitle").count() == 0, "關鍵字接唱：不用打歌名")
    a.click("[data-a=kwStart]"); a.wait_for_timeout(2500); a.click("[data-a=kwStop]")
    check(wait_text(b, "有唱到", 8000), "關鍵字接唱：系統聽不出來時交給投票")
    b.click("[data-a=kwVote][data-v='1']")
    check(wait_text(a, "唱出來了"), "關鍵字接唱：投票通過得分")
    for p in ps: p.close()
    br.close()

real = [e for e in errs if "Failed to load resource" not in e]
print("頁面錯誤：", real[:10] if real else "沒有")
print("失敗：", fails if fails else "沒有")
sys.exit(1 if fails or real else 0)
