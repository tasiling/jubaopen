"""伺服器版：把畫面存在裝置上（src/sw.js）和「網路不好怎麼辦」（src/flow.js 的 stash、src/hall/view.js 的對話框）。
先啟動伺服器版的測試站（README 的「伺服器版」）。要檢查「存好之後不再向伺服器要圖」，啟動測試站時加 ASSET_LOG=/tmp/assets.log，這裡也帶同一個環境變數：
  ASSET_LOG=/tmp/assets.log BASE=http://localhost:8820 python3 test/e2e_offline.py [測試站的資料夾，預設 /tmp/sv] [截圖資料夾]"""
import os, sys, time
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8820"); LOG = os.environ.get("ASSET_LOG", ""); DIST = sys.argv[1] if len(sys.argv) > 1 else "/tmp/sv"; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def until(fn, sec=10):
    t0 = time.time()
    while time.time() - t0 < sec:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(.15)
    return False
def asked(): return [l.split(" ", 1)[1] for l in open(LOG).read().split("\n") if l] if LOG and os.path.exists(LOG) else []
def shot(p, name):
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); p.screenshot(path=os.path.join(SHOTS, name + ".png"))
STATE = "c => MK_FLOW.stash.state(c).s"
ART = "() => caches.open('jb-art-1').then(c => c.keys()).then(k => k.map(x => x.url))"
orig = open(DIST + "/version.txt").read()
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = br.new_context(viewport={"width": 390, "height": 844})
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(B); p.wait_for_selector("[data-a=create]")
        check(until(lambda: p.evaluate("() => !!navigator.serviceWorker.controller")), "第一次打開網站，存畫面的程式就接手")
        check(until(lambda: len(p.evaluate("() => caches.open('jb-page-1').then(c => c.keys()).then(k => k.map(x => x.url))")) == 2), "第一次打開就把首頁和設定存起來")
        check(p.locator(".hl-links [data-a='hl.dl']").count() == 1 and p.locator(".hl-links a[href='admin.html']").count() == 1, "首頁有「網路不好怎麼辦」，曲庫管理還在")
        check("下載" not in p.inner_text("#app"), "首頁沒有「下載」字樣，不會讓人以為要先下載才能玩")
        p.click("[data-a='hl.dl']"); p.wait_for_selector(".hl-dl")
        rows = p.evaluate("() => [...document.querySelectorAll('.hl-dll li')].map(li => [li.querySelector('b').textContent, li.querySelector('small').textContent, !!li.querySelector('[data-a=\"hl.dlGet\"]')])")
        check(len(rows) == 8 and rows[0][0] == "麻將撲克" and rows[-1][0] == "開口唱" and all(r[2] for r in rows) and all("款" in r[1] and "MB" in r[1] for r in rows), "對話框列出八類，麻將撲克排最前面，每一類寫出幾款和大小")
        fit = p.evaluate("() => { const d = document.querySelector('.hl-dl').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 1 && d.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }")
        gaps = p.evaluate("() => { const L = [...document.querySelectorAll('.hl-dll li')].map(x => x.getBoundingClientRect()); return L.slice(1).map((r, i) => Math.round(r.top - L[i].bottom)); }")
        check(fit and min(gaps) >= 8, "手機版：對話框不超出畫面，每一列之間留 8px 以上的間隔 %s" % gaps[:3]); shot(p, "dl-phone")
        # 下載麻將撲克
        p.click(".hl-dll [data-a='hl.dlGet'][data-v=poker]")
        check(until(lambda: p.evaluate(STATE, "poker") == "ok", 90), "按下載：麻將撲克存好")
        check(until(lambda: p.locator(".hl-dll li").first.locator(".hl-dls.ok").count() == 1) and "已存好" in p.inner_text(".hl-dll li >> nth=0"), "存好的那一類顯示「已存好」，不再有下載按鈕"); shot(p, "dl-done")
        urls = p.evaluate(ART); need = [x.split("?")[0] for x in p.evaluate("() => (MK_ASSETS.pk || []).concat(MK_ASSETS.hall, MK_ASSETS.neon, MK_PACKS.chinese, MK_PACKS.mjtw || [])")]
        missing = [n for n in need if not any(("/" + n) in u for u in urls)]
        check(len(urls) > 200 and not missing, "撲克牌、主介面、頭像、封面、共用外框和畫面程式都在裝置上（%d 個檔案）%s" % (len(urls), missing[:3]))
        check(p.evaluate("() => JSON.parse(localStorage.mk_stash).poker.v === MK_VERSION"), "記下存的是哪一版")
        p.click(".hl-dl .hl-df .hl-red"); check(p.locator(".hl-dl").count() == 0, "按完成關掉對話框")
        # 沒有網路：重新整理還打得開
        ctx.set_offline(True); p.reload()
        check(until(lambda: p.evaluate("() => { const l = document.querySelector('.hl-logo'); return !!l && l.complete && l.naturalWidth > 0 && !!document.querySelector('[data-a=create]'); }"), 12), "沒有網路時重新整理：首頁和圖片照樣出來（等不到連線就用存好的那一份）"); shot(p, "offline-home")
        ctx.set_offline(False); errs[:] = [e for e in errs if "Failed to fetch" not in e]
        # 存好之後開十三支：圖不再向伺服器要
        p.reload(); p.wait_for_selector("[data-a=create]"); time.sleep(1.2)
        if LOG: open(LOG, "w").close()
        p.evaluate("() => { window.MK_MJLOG = []; localStorage.setItem('mk_lastMode', 'chinese'); }")
        p.fill("#name", "全零"); p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000)
        p.click(".hl-opt [data-a='hl.set']"); p.click("[data-a=setBots][data-v='3']"); time.sleep(.4); p.click(".hl-set .hl-df .hl-red")
        p.click("[data-a=start]"); p.wait_for_selector(".ptb", timeout=20000); time.sleep(3.2)
        if LOG:
            got = [u for u in asked() if u.endswith((".webp", ".woff2", ".js")) and u != "/sw.js" and u != "/config.js"]
            check(not got, "先存好的遊戲，從開房到發牌沒有再向伺服器要圖片、字體或畫面程式 %s" % got[:5])
        else: print("（沒有設定 ASSET_LOG，跳過「不再向伺服器要圖」的檢查）")
        check(p.evaluate("() => [...document.querySelectorAll('.pk-hand .pk-c')].length") == 13, "十三支照常發牌")
        # 網站更新：先把新的首頁存好再重新整理，回來還在同一間房
        code = p.evaluate("() => MK_UI.S().code")
        open(DIST + "/version.txt", "w").write("abcdef1234")
        p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        check(p.wait_for_selector(".update-bar", timeout=6000) is not None, "網站更新後出現「有新版本」提示")
        open(DIST + "/version.txt", "w").write(orig)
        with p.expect_navigation(timeout=30000): p.click("[data-a=reloadApp]")  # 先把新的首頁存好才重新整理，不是按下去馬上換頁
        p.wait_for_selector(".ptb", timeout=15000)
        check(p.evaluate("() => MK_UI.S().code") == code and p.locator(".update-bar").count() == 0, "按更新後重新整理，還在同一間房")
        # 還沒存過的另一類：狀態是還沒存；存過的那一類在網站換版後會標成要更新
        p.evaluate("() => { const r = JSON.parse(localStorage.mk_stash); r.poker.v = 'old'; localStorage.mk_stash = JSON.stringify(r); }")
        check(p.evaluate(STATE, "poker") == "old" and p.evaluate(STATE, "board") == "none", "存的版本和網站不一樣時標成「網站更新過」")
        # 回到首頁：之前存過的類別會自己把換過的檔案補齊（打開網站九秒後，在首頁或等待室才做）
        p.evaluate("() => { localStorage.removeItem('mk2_session'); }"); p.goto(B); p.wait_for_selector("[data-a=create]")
        check(until(lambda: p.evaluate(STATE, "poker") == "ok", 25), "網站換版後再打開，存過的那一類自己補齊")
        br.close()
finally:
    open(DIST + "/version.txt", "w").write(orig)
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
