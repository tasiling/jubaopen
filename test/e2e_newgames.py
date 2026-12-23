"""瀏覽器整合測試：現代藝術、我是大老闆。真人用畫面上的按鈕把整局玩完（電腦加速）。先開測試伺服器（見 test/fakefb.js）"""
import sys, time, random, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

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
        check(wait_for(lambda: a.locator(".bx-ic").count() == 1, 8000), mode + "：開局說明卡")
        check(len(a.locator(".bx-ic li").all()) >= 5, mode + "：說明卡列出步驟")
        a.click("[data-a='x.introOk']")
        check(wait_for(lambda: a.locator(".bx-ic").count() == 0), mode + "：按「知道了」關掉說明卡")
        a.click("[data-a='x.introOpen']")
        check(wait_for(lambda: a.locator(".bx-ic").count() == 1), mode + "：可以重看開局說明")
        a.click("[data-a='x.introOk']"); a.wait_for_timeout(300)
        a.click("[data-a=rulesToggle]"); a.wait_for_timeout(500)
        txt = a.inner_text(".rules-card")
        check(len(a.locator(".rules-card .steps li").all()) >= 8 and ("五種拍賣方式" in txt or "影響卡" in txt) and "勝利條件" in txt, mode + "：規則頁有完整步驟、對照表、怎麼贏")
        a.click(".nx-sheet .nx-x"); a.wait_for_timeout(300)
        return a
    def status(a): return a.evaluate("() => MK_TEST_ROOM((r) => r.status)")
    def has(a, sel): return a.locator(sel).count() > 0
    def click(a, sel):
        try: a.locator(sel).first.click(timeout=1500); return True
        except Exception: return False

    # ── 現代藝術 ──（整頁畫面在 src/modernart/，版面和每個狀態的截圖另外在 e2e_modernart.py）
    # 真人從頭按到尾：五種拍賣方式都由我拿出來一次，雙拍加畫、不加各一次；回合結算、中途重新整理、遊戲結束、再玩一次
    urllib.request.urlopen(BASE + "/_reset"); a = page()
    a.evaluate("localStorage.setItem('mk_lastMode','modernart')"); a.fill("#name", "全零"); a.click("[data-a=create]")
    a.wait_for_selector(".lobby-code", timeout=8000); a.click('[data-a=setBots][data-v="2"]'); a.wait_for_timeout(400); a.click("[data-a=start]")
    check(wait_for(lambda: has(a, ".mdx-app"), 15000) and a.evaluate("document.body.classList.contains('mdx-on')"), "modernart：開始遊戲，用自己的整頁畫面")
    a.evaluate("() => MK_TEST_ROOM((r) => { r.thinkScale = 0.06; })")
    check(wait_for(lambda: a.locator(".mdx-ly.gd li").count() == 5), "modernart：開局說明卡列出步驟")
    a.click("[data-a='x.introOk']"); check(wait_for(lambda: a.locator(".mdx-ly").count() == 0), "modernart：按「知道了」關掉說明卡")
    a.click("#mdxb-menu"); a.click("[data-a='x.introOpen']"); check(wait_for(lambda: a.locator(".mdx-ly.gd").count() == 1), "modernart：選單裡可以重看開局說明"); a.click("[data-a='x.introOk']")
    a.click("#mdxb-menu"); a.click(".mdx-ly [data-v=rules]"); a.wait_for_timeout(300); txt = a.inner_text(".mdx-dg")
    check(len(a.locator(".mdx-dg ol li").all()) >= 8 and "五種拍賣方式" in txt and "勝利條件" in txt, "modernart：規則有完整步驟、對照表、勝利條件"); a.click("#mdxdx")
    check(a.locator(".mdx-bd .mdx-ar").count() == 5 and a.locator(".mdx-bd .cl em").count() == 20 and "新表現" in a.inner_text(".mdx-bd"), "行情板：五位畫家 × 四個回合")
    check(a.locator(".mdx-hs .mdx-card").count() == 10 and a.locator(".mdx-hs .mdx-card .ti").count() == a.locator(".mdx-hs .mdx-card").count(), "3 人：手上 10 幅畫，每幅都有拍賣方式的圖示")
    check(a.locator(".mdx-pl").count() == 3 and len({x.get_attribute("src") for x in a.locator(".mdx-pl .mdx-av img").all()}) == 3, "三個位子、三張不同的臉（電腦也有）")
    GIVE = """(x) => MK_TEST_ROOM((r) => { const ms = r.ms, me = r.players[0].id; if (ms.step !== 'play' || ms.turn !== me) return null; const a = [0, 1, 2, 3, 4].sort((p, q) => ms.cnt[p] - ms.cnt[q])[0]; if (ms.cnt[a] > 2) return null;
      const H = ms.hand[me], mk = (t) => ({ id: 'z' + Math.random().toString(36).slice(2, 8), a: a, v: 0, t: t }); const c = mk(x.t); if (x.pair) H.push(mk('open')); else if (x.t === 'double') ms.order.forEach(p => { ms.hand[p] = ms.hand[p].filter(h => h.a !== a); }); ms.hand[me].push(c); return c.id; })"""
    plan = [("open", False), ("once", False), ("sealed", False), ("fixed", False), ("double", True), ("double", False)]; sold = set(); given = None; todo = None
    seen = set(); t0 = time.time(); reloaded = False; reveal = False; phases = set(); deal = False
    while time.time() - t0 < 300 and status(a) == "playing":
        act = a.evaluate("() => { const e = document.querySelector('.mdx-ac'); return e ? e.dataset.act : document.querySelector('.mdx-app.a-play') ? 'pick' : ''; }")
        if act == "pick":
            if not given and plan:
                todo = plan[0]; given = a.evaluate(GIVE, {"t": todo[0], "pair": todo[1]}); a.wait_for_timeout(250)
            sel = "#mdxh-" + given if given and has(a, "#mdxh-" + str(given)) else ".mdx-card.can"
            if click(a, sel): seen.add("pick")
        elif act == "play":
            if click(a, "#mdxb-play"):
                seen.add("play")
                if given: sold.add(todo); plan.remove(todo); given = None
        elif act == "dbl":
            if has(a, ".mdx-card.can") and (todo and todo[1]):
                click(a, ".mdx-card.can"); a.wait_for_timeout(120)
                if click(a, "#mdxb-add"): seen.add("dbl_add")
            elif click(a, "#mdxb-noadd"): seen.add("dbl_no")
        elif act == "price": click(a, "#mdxb-price") and seen.add("price")
        elif act == "sealed": click(a, "#mdxb-sealed") and seen.add("sealed")
        elif act == "fixed": click(a, "#mdxb-buy" if random.random() < 0.3 and a.locator("#mdxb-buy:not([disabled])").count() else "#mdxb-pass") and seen.add("fixed")
        elif act in ("open", "once"):
            if random.random() < 0.4 and has(a, "#mdxb-bid"): click(a, "#mdxb-bid") and seen.add(act + "_bid")
            elif has(a, "#mdxb-pass"): click(a, "#mdxb-pass") and seen.add(act + "_pass")
        if has(a, ".mdx-app.sc .mdx-po"):
            if "score" not in seen: check(a.locator(".mdx-sa li").count() == 3 and a.locator(".mdx-po .pd").count() >= 1 and has(a, ".mdx-ho img[src*='c-host']"), "回合結算：前三名畫家、每個人賣了幾幅、拍賣官公告")
            seen.add("score")
        deal = deal or has(a, ".mdx-sold"); reveal = reveal or has(a, ".mdx-rv li")
        if not reloaded and {"play", "score"} <= seen: # 第一次結算之後重新整理
            a.reload(); reloaded = wait_for(lambda: has(a, ".mdx-app"), 15000); check(reloaded and wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.round + r.ms.step) === MK_UI.S().party.round + MK_UI.S().party.step"), 15000), "重新整理：回到進行中的畫面"); a.evaluate("() => MK_TEST_ROOM((r) => { r.thinkScale = 0.06; })"); click(a, "[data-a='x.introOk']")
        a.wait_for_timeout(150)
    check(status(a) == "ended", "現代藝術：整局玩完（用了 " + str(int(time.time() - t0)) + " 秒）")
    check(not plan, "五種拍賣方式、雙拍加畫和不加，都從我手上拿出來過" + ("" if not plan else "（還缺 " + str(plan) + "）"))
    check({"play", "score", "price", "sealed", "dbl_add", "dbl_no"} <= seen and any(k.startswith("open") for k in seen) and any(k.startswith("once") for k in seen), "每種出價方式都從畫面上按過（" + "、".join(sorted(seen)) + "）")
    check(deal, "看得到成交結果")
    fin = a.evaluate("() => MK_TEST_ROOM((r) => r.ms.final)")
    check(fin and fin["unit"] == "萬" and len(fin["rank"]) == 3, "結算排名用萬當單位")
    check(wait_for(lambda: a.locator(".mdx-app.en .mdx-rk li").count() == 3, 12000), "遊戲結束：先看第 4 回合結算，再換到最後排名")
    check([int(x.inner_text()) for x in a.locator(".mdx-rk strong b").all()] == [x["score"] for x in fin["rank"]], "最後排名公開所有人的錢，和引擎算的一樣")
    a.screenshot(path="/tmp/bigshots/ma_end.png")
    a.reload(); check(wait_for(lambda: a.locator(".mdx-app.en .mdx-rk li").count() == 3, 15000), "重新整理：回到遊戲結束的畫面")
    a.click("#mdxf-room"); check(wait_for(lambda: has(a, ".lobby-code") and not a.evaluate("document.body.classList.contains('mdx-on')")), "回房間：現代藝術的樣式拿掉")
    a.context.close()

    # ── 我是大老闆 ──
    a = setup("boss", 3)
    check(a.locator(".bs-board .bs-sp").count() == 16, "我是大老闆：16 筆生意")
    check(a.locator(".bs-fams > span").count() == 6, "六大家族")
    seen = set(); t0 = time.time(); ng_t = None; feed = False
    while time.time() - t0 < 300 and status(a) == "playing":
        feed = feed or has(a, ".bs-feed p")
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
    check(feed, "有「最近發生的事」")
    a.screenshot(path="/tmp/bigshots/bs_end.png")
    check(not errs, "沒有 JS 錯誤" + (": " + "; ".join(errs[:3]) if errs else ""))
    br.close()
print("全部通過" if not fails else "失敗：" + "、".join(fails))
sys.exit(1 if fails else 0)
