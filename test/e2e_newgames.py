"""瀏覽器整合測試：現代藝術、我是大老闆。真人用畫面上的按鈕把整局玩完（電腦加速）。先開測試伺服器（見 test/fakefb.js）"""
import sys, time, random, urllib.request
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8800"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); return p
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.2)
        return False
    def setup(mode, bots):
        urllib.request.urlopen(BASE + "/_reset")
        a = page()
        a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.fill("#name", "全零"); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        a.click("[data-a=setBots][data-v=\"%d\"]" % bots); a.wait_for_timeout(400)
        a.click("[data-a=start]")
        check(wait_for(lambda: a.locator(".stage .head").count() > 0, 15000), mode + "：開始遊戲")
        a.evaluate("() => MK_TEST_ROOM((r) => { r.thinkScale = 0.06; })")
        check(wait_for(lambda: a.locator(".bx-intro").count() == 1, 8000), mode + "：開局說明卡")
        check(len(a.locator(".bx-intro li").all()) >= 5, mode + "：說明卡列出步驟")
        a.click("[data-a='x.introOk']")
        check(wait_for(lambda: a.locator(".bx-intro").count() == 0), mode + "：按「知道了」關掉說明卡")
        a.click("[data-a='x.introOpen']")
        check(wait_for(lambda: a.locator(".bx-intro").count() == 1), mode + "：可以重看開局說明")
        a.click("[data-a='x.introOk']"); a.wait_for_timeout(300)
        a.click("[data-a=rulesToggle]"); a.wait_for_timeout(500)
        txt = a.inner_text(".rules-card")
        check(len(a.locator(".rules-card .steps li").all()) >= 8 and ("五種拍賣方式" in txt or "影響卡" in txt) and "勝利條件" in txt, mode + "：規則頁有完整步驟、對照表、怎麼贏")
        a.click("[data-a=rulesToggle]"); a.wait_for_timeout(300)
        return a
    def status(a): return a.evaluate("() => MK_TEST_ROOM((r) => r.status)")
    def has(a, sel): return a.locator(sel).count() > 0
    def click(a, sel):
        try: a.locator(sel).first.click(timeout=1500); return True
        except Exception: return False

    # ── 現代藝術 ──
    a = setup("modernart", 2)
    check(has(a, ".ma-board .ma-col") and a.locator(".ma-board .ma-col").count() == 5, "現代藝術：五位畫家的行情")
    check(a.locator(".ma-hand .ma-card").count() == 10, "3 人：手上 10 幅畫")
    seen = set(); t0 = time.time(); acted = 0
    while time.time() - t0 < 240 and status(a) == "playing":
        if has(a, "[data-a='x.play']"): click(a, "[data-a='x.play']"); seen.add("play"); acted += 1
        elif has(a, ".ma-hand [data-a='x.pick']") and "輪到你" in a.inner_text(".stage .head"): click(a, ".ma-hand [data-a='x.pick']"); seen.add("pick")
        elif has(a, "[data-a='x.noadd']"): click(a, ".ma-hand [data-a='x.addPick']") if random.random() < 0.5 and has(a, ".ma-hand [data-a='x.addPick']") else click(a, "[data-a='x.noadd']"); seen.add("dbl")
        elif has(a, "[data-a='x.price']"): click(a, "[data-a='x.price']"); seen.add("price")
        elif has(a, "[data-a='x.sealed']"): click(a, "[data-a='x.sealed']"); seen.add("sealed")
        elif has(a, "[data-a='x.buy']"): click(a, "[data-a='x.buy']" if random.random() < 0.3 and a.locator("[data-a='x.buy']:not([disabled])").count() else "[data-a='x.pass']"); seen.add("fixed")
        elif has(a, "[data-a='x.bid']"):
            if random.random() < 0.35: click(a, "[data-a='x.bid']"); seen.add("bid")
            elif has(a, "[data-a='x.pass']"): click(a, "[data-a='x.pass']"); seen.add("pass")
        if has(a, ".ma-score"): seen.add("score")
        a.wait_for_timeout(250)
    check(status(a) == "ended", "現代藝術：整局玩完（用了 " + str(int(time.time() - t0)) + " 秒）")
    check({"play", "score"} <= seen, "拿畫拍賣、回合結算都出現過（" + "、".join(sorted(seen)) + "）")
    fin = a.evaluate("() => MK_TEST_ROOM((r) => r.ms.final)")
    check(fin and fin["unit"] == "萬" and len(fin["rank"]) == 3, "結算排名用萬當單位")
    a.screenshot(path="/tmp/bigshots/ma_end.png")
    a.context.close()

    # ── 我是大老闆 ──
    a = setup("boss", 3)
    check(a.locator(".bs-board .bs-sp").count() == 16, "我是大老闆：16 筆生意")
    check(a.locator(".bs-fams > span").count() == 6, "六大家族")
    seen = set(); t0 = time.time(); ng_t = None
    while time.time() - t0 < 300 and status(a) == "playing":
        if has(a, "[data-a='x.discGo']"):
            need = a.evaluate("() => MK_TEST_ROOM((r) => { const p = r.players[0].id; return r.ms.hand[p].length - 12; })")
            for i in range(max(0, need)):
                a.locator("[data-a='x.disc']:not(.sel)").first.click(); a.wait_for_timeout(120)
            click(a, "[data-a='x.discGo']"); seen.add("discard")
        elif has(a, "[data-a='x.deal']"):
            if has(a, "[data-a='x.roll']") and random.random() < 0.6: click(a, "[data-a='x.roll']"); seen.add("roll")
            elif has(a, "[data-a='x.draw']:not([disabled])") and random.random() < 0.5: click(a, "[data-a='x.draw']"); seen.add("draw")
            else: click(a, "[data-a='x.deal']"); seen.add("deal"); ng_t = time.time()
        elif has(a, "[data-a='x.close']"): click(a, "[data-a='x.close']"); seen.add("close")
        elif has(a, "[data-a='x.offer']"):
            if ng_t and time.time() - ng_t > 12: click(a, "[data-a='x.giveup']"); seen.add("giveup"); ng_t = None
            elif "考慮中" not in a.inner_text(".bs-deal"): click(a, "[data-a='x.offer']"); seen.add("offer")
        elif has(a, "[data-a='x.yes']"): click(a, "[data-a='x.yes']" if random.random() < 0.8 else "[data-a='x.no']"); seen.add("yes")
        if has(a, "[data-a='x.bossCard']") and random.random() < 0.05: click(a, "[data-a='x.bossCard']"); seen.add("bossCard"); ng_t = time.time()
        if has(a, "[data-a='x.stop']") and random.random() < 0.3: click(a, "[data-a='x.stop']"); seen.add("stop")
        a.wait_for_timeout(250)
    st = status(a)
    done = a.evaluate("() => MK_TEST_ROOM((r) => r.ms.done)")
    check(st == "ended", "我是大老闆：整局玩完（談成 " + str(done) + " 筆，用了 " + str(int(time.time() - t0)) + " 秒）")
    check({"deal", "offer"} <= seen or "close" in seen, "開談、提出分配都做過（" + "、".join(sorted(seen)) + "）")
    check(has(a, ".bs-feed p"), "有「最近發生的事」")
    a.screenshot(path="/tmp/bigshots/bs_end.png")
    check(not errs, "沒有 JS 錯誤" + (": " + "; ".join(errs[:3]) if errs else ""))
    br.close()
print("全部通過" if not fails else "失敗：" + "、".join(fails))
sys.exit(1 if fails else 0)
