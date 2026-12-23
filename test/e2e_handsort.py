"""瀏覽器整合測試：手牌排序（點數／花色／牌型）、大老二和十三支的牌型挑選、UNO 排序。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)

HAND = """() => [...document.querySelectorAll('.pc-hand')].pop() ? [...[...document.querySelectorAll('.pc-hand')].pop().querySelectorAll('.pc-grp')].map(g => [...g.querySelectorAll('.pc')].map(b => b.getAttribute('data-v'))) : []"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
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
    def setup(mode, bots):
        urllib.request.urlopen(BASE + "/_reset")
        a = page()
        a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.fill("#name", "全零"); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        a.click("[data-a=setBots][data-v=\"%d\"]" % bots); a.wait_for_timeout(400)
        a.click("[data-a=start]")
        return a
    def head(p):
        return p.inner_text(".stage .head") if p.locator(".stage .head").count() else ""
    def sort(p, kind, mode):
        p.click("[data-a=hsSort][data-v=\"%s:%s\"]" % (kind, mode)); p.wait_for_timeout(200)

    # ── 大老二 ──
    a = setup("big2", 3)
    a.wait_for_selector(".pc-hand", timeout=8000)
    check(a.locator(".hs-bar [data-a=hsSort]").count() == 3, "大老二：手牌上方有點數／花色／牌型排序")
    sort(a, "big2", "suit")
    g = a.evaluate(HAND)
    check(len(g) <= 4 and all(len(set(c[0] for c in grp)) == 1 for grp in g) and sum(len(x) for x in g) == 13, f"大老二：按花色分組（{[len(x) for x in g]}）")
    sort(a, "big2", "combo")
    g = a.evaluate(HAND)
    multi = [grp for grp in g if len(set(c[1:] for c in grp)) == 1 and len(grp) > 1]
    check(sum(len(x) for x in g) == 13 and all(len(x) >= 2 for x in g[:len(multi)]), f"大老二：按牌型分組，對子、三條排在前面（{[len(x) for x in g]}）")
    sort(a, "big2", "rank")
    g = a.evaluate(HAND)
    order = "3 4 5 6 7 8 9 10 11 12 13 1 2".split()
    vals = [order.index(c[1:]) * 4 + "CDHS".index(c[0]) for c in g[0]]
    check(len(g) == 1 and vals == sorted(vals), "大老二：按點數從 3 排到 2")
    check(a.evaluate("() => JSON.parse(localStorage.getItem('mk_handSort')).big2") == "rank", "大老二：記住選的排序")
    check(wait_for(lambda: "輪到你" in head(a), 25000), "大老二：輪到自己")
    # 讓自己重新帶頭出牌（桌上沒有牌），所有牌型都能挑
    a.evaluate("() => MK_TEST_ROOM((r) => { const ms = r.ms, me = r.players[0].id; ms.table = null; ms.first = false; ms.turn = me; ms.lead = me; })")
    a.wait_for_timeout(400)
    check(a.locator(".pk-pick .pk-k").count() >= 1, "大老二：出現挑牌型的按鈕")
    k = a.locator(".pk-pick .pk-k").first
    kname = k.get_attribute("data-v")
    k.click(); a.wait_for_timeout(200)
    sel = a.locator(".pc.sel").count()
    check(sel >= 1 and "可以打出" in a.inner_text(".pk-state"), f"大老二：按「{kname}」自動選好一組能出的牌（{sel} 張）")
    if a.locator(".pk-pick .pk-k").first.inner_text().find("/") >= 0 and int(a.locator(".pk-pick .pk-k").first.inner_text().split("/")[-1]) > 1:
        before = sorted(a.evaluate("() => [...document.querySelectorAll('.pc.sel')].map(b => b.getAttribute('data-v'))"))
        a.locator(".pk-pick .pk-k").first.click(); a.wait_for_timeout(200)
        after = sorted(a.evaluate("() => [...document.querySelectorAll('.pc.sel')].map(b => b.getAttribute('data-v'))"))
        check(before != after, "大老二：再按一次換下一組")
    a.screenshot(path=SHOTS + "hs_big2.png", full_page=True)
    picked = a.evaluate("() => [...document.querySelectorAll('.pc.sel')].map(b => b.getAttribute('data-v'))")
    a.click("[data-a=b2Play]")
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.table && r.ms.table.cards.slice().sort().join())") == ",".join(sorted(picked))), "大老二：挑好的牌型可以直接出")
    a.locator("[data-a=b2Sel]").first.click()
    check(a.locator(".pk-state").count() == 1, "大老二：自己點牌時，顯示選的是什麼牌型")
    a.close()

    # ── 十三支 ──
    a = setup("chinese", 1)
    a.wait_for_selector("[data-a=cpSel]", timeout=8000)
    a.evaluate("""() => MK_TEST_ROOM((r) => { const me = r.players[0].id; r.ms.hands[me] = ['S1','H1','D1','C9','S9','H5','H6','H7','H8','H2','D12','C3','S4']; })""")
    a.wait_for_timeout(500)
    check(a.locator(".pk-pick [data-a=cpKind]").count() >= 3, "十三支：出現挑牌型的按鈕")
    a.click("[data-a=cpKind][data-v=house]"); a.wait_for_timeout(200)
    sel = sorted(a.evaluate("() => [...document.querySelectorAll('.pc.sel')].map(b => b.getAttribute('data-v'))"))
    check(len(sel) == 5 and sum(1 for c in sel if c[1:] == "1") == 3 and sum(1 for c in sel if c[1:] == "9") == 2, f"十三支：按「葫蘆」選出三條 A 加一對 9（{sel}）")
    a.click("[data-a=cpPut][data-v=tail]"); a.wait_for_timeout(200)
    check(a.locator(".cp-lane.edit").first.locator(".pc").count() == 5, "十三支：放到尾道")
    a.click("[data-a=cpKind][data-v=flush]"); a.wait_for_timeout(200)
    sel = a.evaluate("() => [...document.querySelectorAll('.pc.sel')].map(b => b.getAttribute('data-v'))")
    check(len(sel) == 5 and len(set(c[0] for c in sel)) == 1, f"十三支：按「同花」選出 5 張同花色（{sel}）")
    a.screenshot(path=SHOTS + "hs_chinese.png", full_page=True)
    a.close()

    # ── UNO ──
    urllib.request.urlopen(BASE + "/_reset")
    a = page(); b = page()
    a.evaluate("m => localStorage.setItem('mk_lastMode', m)", "uno"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
    b.fill("#name", "弟弟"); b.fill("#room", a.inner_text(".lobby-code").strip()); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000)
    wait_for(lambda: a.locator(".list-pl").count() == 2); a.click("[data-a=start]")
    a.wait_for_selector(".uno-hand", timeout=8000)
    sort_bar = a.locator(".hs-bar [data-a=hsSort][data-v^=uno]").count()
    check(sort_bar == 3, "UNO：有顏色／數字／能出的先排序")
    sort(a, "uno", "color")
    cols = a.evaluate("() => [...document.querySelectorAll('.uno-hand .uno-card')].map(b => [...b.classList].find(x => x.startsWith('c-')))")
    seen = []
    for c in cols:
        if not seen or seen[-1] != c: seen.append(c)
    check(len(seen) == len(set(seen)), f"UNO：按顏色排好（{seen}）")
    a.close(); b.close()
    br.close()

errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
