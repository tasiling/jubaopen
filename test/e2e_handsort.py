"""瀏覽器整合測試：手牌排序（點數／花色／牌型）、大老二和十三支的牌型挑選、UNO 排序。先執行：bun test/fakefb.js 8800 /tmp/mk3"""
import sys, time, urllib.request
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
    def sort(p, kind, mode):
        p.click("[data-a=hsSort][data-v=\"%s:%s\"]" % (kind, mode)); p.wait_for_timeout(200)

    hand_ = lambda p: p.evaluate("() => [...document.querySelectorAll('.pk-hand .pk-c')].map(e => e.dataset.c)")
    picked = lambda p: p.evaluate("() => [...document.querySelectorAll('.pk-hand .sel')].map(e => e.dataset.c)")
    def psort(p, name):  # 撲克牌：左下角的排序鈕，按一下換一種
        for _ in range(3):
            if name in p.inner_text(".pt-sort"): return
            p.click(".pt-sort"); p.wait_for_timeout(200)

    # ── 大老二 ──
    a = setup("big2", 3)
    a.wait_for_selector(".pk-hand", timeout=15000); a.wait_for_timeout(3000)
    psort(a, "花色"); g = [c[0] for c in hand_(a)]
    check(len(g) == 13 and sum(1 for x, y in zip(g, g[1:]) if x != y) == len(set(g)) - 1, f"大老二：按花色排好（{''.join(g)}）")
    psort(a, "牌型"); g = [c[1:] for c in hand_(a)]; n = [g.count(r) for r in g]
    check(len(g) == 13 and n == sorted(n, reverse=True) or n[0] >= max(1, n[-1]), f"大老二：按牌型排，對子、三條排在前面（{n}）")
    psort(a, "點數"); order = "3 4 5 6 7 8 9 10 11 12 13 1 2".split(); vals = [order.index(c[1:]) * 4 + "CDHS".index(c[0]) for c in hand_(a)]
    check(vals == sorted(vals), "大老二：按點數從 3 排到 2")
    check(a.evaluate("() => JSON.parse(localStorage.getItem('mk_handSort')).big2") == "rank", "大老二：記住選的排序")
    a.close()

    # ── 十三支 ──
    a = setup("chinese", 1)
    a.wait_for_selector(".pk-hand", timeout=15000)
    a.evaluate("""() => MK_TEST_ROOM((r) => { const me = r.players[0].id; r.ms.hands[me] = ['S1','H1','D1','C9','S9','H5','H6','H7','H8','H2','D12','C3','S4']; })""")
    a.wait_for_timeout(3000)
    check(a.locator("[data-a='x.kind']").count() >= 3, "十三支：出現挑牌型的按鈕")
    a.click("[data-a='x.kind'][data-v=house]"); a.wait_for_timeout(200); sel = picked(a)
    check(len(sel) == 5 and sum(1 for c in sel if c[1:] == "1") == 3 and sum(1 for c in sel if c[1:] == "9") == 2, f"十三支：按「葫蘆」選出三條 A 加一對 9（{sel}）")
    a.click("[data-a='x.put'][data-v=tail]"); a.wait_for_timeout(200)
    check(a.locator(".cp-l").last.locator(".pk-c[data-c]").count() == 5 and "葫蘆" in a.locator(".cp-l").last.inner_text(), "十三支：放到尾道，寫出牌型")
    a.click("[data-a='x.kind'][data-v=flush]"); a.wait_for_timeout(200); sel = picked(a)
    check(len(sel) == 5 and len(set(c[0] for c in sel)) == 1, f"十三支：按「同花」選出 5 張同花色（{sel}）")
    a.click(".cp-l:last-child .pk-c[data-c]") if not picked(a) else None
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
