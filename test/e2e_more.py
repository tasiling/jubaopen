"""瀏覽器整合測試：吹牛骰、歌卡比大小、關鍵字接唱（接力）。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist
"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []


def check(cond, label):
    print(("✔ " if cond else "✘ ") + label)
    if not cond:
        fails.append(label)


urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=/tmp/melody.wav"])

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
        a.wait_for_timeout(800)
        return ps

    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn():
                    return True
            except Exception:
                pass
            time.sleep(0.25)
        return False

    # ───── 吹牛骰 ─────
    ps = setup("dice", ("全零", "弟弟", "妹妹"))
    a = ps[0]
    check("每人骰子數" in a.inner_text("#app"), "吹牛骰：等待室可以設定骰子數")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".dice-mine", timeout=8000)
    check(all(p.locator(".dice-mine div svg.ic").count() == 5 for p in ps), "吹牛骰：每人看到自己的五顆骰子")
    t = [p for p in ps if p.locator("[data-a=dBid]").count()][0]
    check("至少要喊 3 個" in t.inner_text("#app"), "吹牛骰：提示第一個人至少喊幾個")
    t.screenshot(path=SHOTS + "m_dice_bid.png", full_page=True)
    t.click("[data-a=dQty][data-v='1']"); t.click("[data-a=dFace][data-v='5']"); t.click("[data-a=dBid]")
    check(wait_for(lambda: any(p.locator("[data-a=dOpen]").count() for p in ps if p is not t)), "吹牛骰：換下一位，可以開")
    nx = [p for p in ps if p.locator("[data-a=dOpen]").count()][0]
    nx.click("[data-a=dOpen]")
    check(wait_for(lambda: a.locator(".dice-all").count() == 1 and "少一顆骰子" in a.inner_text("#app")), "吹牛骰：開了之後公布全部骰子和輸家")
    a.screenshot(path=SHOTS + "m_dice_open.png", full_page=True)
    for p in ps: p.close()

    # ───── 歌卡比大小 ─────
    ps = setup("cards", ("全零", "弟弟", "妹妹"))
    a = ps[0]
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector("[data-a=cPlay]", timeout=10000)
    check(all(p.locator("[data-a=cPlay]").count() == 5 for p in ps), "歌卡比大小：每人五張手牌")
    a.screenshot(path=SHOTS + "m_cards_pick.png", full_page=True)
    for p in ps: p.locator("[data-a=cPlay]").first.click()
    def advanced():
        txt = a.inner_text("#app")
        return "投給你覺得" in txt or a.locator("use[href='#ic-trophy']").count() > 0 or "沒有資料" in txt or "查不到歌詞" in txt or " 年" in a.inner_text(".stage")
    check(wait_for(advanced), "歌卡比大小：大家出牌後進入投票或公布")
    if a.locator("[data-a=cVote]").count():
        for p in ps:
            if p.locator("[data-a=cVote]").count(): p.locator("[data-a=cVote]").first.click()
        check(wait_for(lambda: "票" in a.inner_text(".stage")), "歌卡比大小：投票後公布票數")
    a.wait_for_timeout(600)
    a.screenshot(path=SHOTS + "m_cards_reveal.png", full_page=True)
    check(wait_for(lambda: a.locator("[data-a=cPlay]").count() == 5, 15000), "歌卡比大小：下一題手牌補回五張")
    for p in ps: p.close()

    # ───── 關鍵字接唱（接力）─────
    ps = setup("keyword", ("全零", "弟弟"))
    a, b = ps
    a.click("[data-a=setMode][data-v=kwchain]"); a.wait_for_timeout(700)
    check("接力版" in b.inner_text("#app") and "輪數" in a.inner_text("#app"), "接力版：等待室可以切換成輪流接力")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".word-card", timeout=8000)
    a.wait_for_timeout(500)
    me = a if a.locator("#kcTitle").count() else b
    other = b if me is a else a
    me.fill("#kcTitle", "第一首歌"); me.click("[data-a=kcStart]"); me.wait_for_timeout(2000); me.click("[data-a=kcStop]")
    check(wait_for(lambda: other.locator("[data-a=kcVote]").count() == 2, 8000), "接力版：系統聽不出來時交給投票")
    other.screenshot(path=SHOTS + "m_kc_vote.png", full_page=True)
    other.click("[data-a=kcVote][data-v='1']")
    check(wait_for(lambda: other.locator("#kcTitle").count() == 1), "接力版：過關後換下一位")
    other.fill("#kcTitle", "第一首歌"); other.click("[data-a=kcStart]"); other.wait_for_timeout(1500); other.click("[data-a=kcStop]")
    check(wait_for(lambda: "已經有人唱過了" in other.inner_text("#toast"), 5000), "接力版：同一首歌不能再唱")
    other.click("[data-a=kcGiveup]")
    check(wait_for(lambda: "撐到最後" in a.inner_text("#app")), "接力版：剩一人時他贏這輪")
    for p in ps: p.close()
    br.close()

real = [e for e in errs if "Failed to load resource" not in e]
print("頁面錯誤：", real[:10] if real else "沒有")
print("失敗：", fails if fails else "沒有")
sys.exit(1 if fails or real else 0)
