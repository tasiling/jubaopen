"""瀏覽器整合測試：風聲 4 個位子可以選「2 紅對 2 藍」。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
import fshelp
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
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
    urllib.request.urlopen(BASE + "/_reset")
    a, b = page(), page()
    a.evaluate("m => localStorage.setItem('mk_lastMode', m)", "fengsheng"); a.fill("#name", "全零"); a.click("[data-a=create]")
    a.wait_for_selector(".lobby-code", timeout=8000)
    b.fill("#name", "弟弟"); b.fill("#room", a.inner_text(".lobby-code").strip()); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000)
    wait_for(lambda: a.locator(".list-pl").count() == 2)
    check(a.locator("[data-a=setFsSplit]").count() == 0, "2 個位子時不顯示陣營選項")
    a.click("[data-a=setBots][data-v=\"2\"]")
    check(wait_for(lambda: a.locator("[data-a=setFsSplit]").count() == 2), "4 個位子時出現陣營選項")
    a.click("[data-a=setFsSplit][data-v=teams]")
    check(wait_for(lambda: "2 紅對 2 藍" in b.inner_text("#app")), "其他人看得到房主選了 2 紅對 2 藍")
    a.click("[data-a=start]")
    for p in (a, b): p.wait_for_selector('[data-a="x.ready"]', timeout=8000)
    for p in (a, b): p.click('[data-a="x.ready"]')
    a.wait_for_selector(".fz-ident"); txt = a.inner_text(".fz-ident")
    check("2 人" in txt and "神秘人" not in txt, "身分頁寫隊友共 2 人")
    for p in (a, b): p.click('[data-a="x.seen"]'); p.click(".fs-pick")
    check(wait_for(lambda: a.locator(".fs-intro").count() == 1, 6000), "開局說明卡")
    a.click("[data-a=\"x.introOk\"]"); b.click("[data-a=\"x.introOk\"]")
    ids = a.evaluate("() => MK_TEST_ROOM((r) => r.ms.order.map(p => r.ms.id[p]).sort().join(''))")
    check(ids == "BBRR", "身分是 2 紅 2 藍（" + str(ids) + "）")
    me_a = a.evaluate("() => MK_TEST_ROOM((r) => r.players[0].id)")
    a.evaluate("""(pa) => MK_TEST_ROOM((r, M) => { M.fengsheng.startTurn(r, pa); r.ms.hand[pa].push({ id: 'pz', f: 'probe', c: 'R', m: 'mi', pe: 'dxx' }); })""", me_a)
    check(wait_for(lambda: "作為情報傳出" in a.inner_text(".tb-say")), "輪到全零")
    pz = a.locator(".fs-hand [data-v=pz]").inner_text()
    check("抽紅" in pz and "棄藍" in pz and "神" not in pz, "試探牌只寫紅方、藍方")
    a.screenshot(path="/tmp/bigshots/fs_teams.png")
    check(not errs, "沒有 JS 錯誤" + (": " + "; ".join(errs[:3]) if errs else ""))
    br.close()
print("全部通過" if not fails else "失敗：" + "、".join(fails))
sys.exit(1 if fails else 0)
