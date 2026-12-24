"""德國心臟病的反應速度：鈴和「翻開」在手指碰到的瞬間就算（不等放開）、同一下不會算兩次、
有人按鈴其他人馬上看到、選單裡看得到連線延遲（伺服器版）。
先執行：python3 build.py …（同其他 e2e）並啟動測試站，再 python3 test/e2e_halli_fast.py [截圖資料夾]"""
import os, sys, time
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8800"); SHOTS = (sys.argv[1].rstrip("/") + "/") if len(sys.argv) > 1 else ""
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def wait_for(f, ms=4000):
    t = time.time()
    while time.time() - t < ms / 1000:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(0.03)
    return False
# 數每一頁送出幾次翻牌、按鈴（Firebase 版走 fetch，伺服器版走 WebSocket）
HOOK = """(() => { window.__n = { flip: 0, ring: 0 }; const hit = (s) => { s = String(s || ''); if (s.includes('"a":"flip"')) __n.flip++; if (s.includes('"a":"ring"')) __n.ring++; };
  const S = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { hit(d); return S.call(this, d); };
  const F = window.fetch; window.fetch = function (u, o) { if (o && o.method === 'POST') hit(o.body); return F.apply(this, arguments); }; })()"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"]); ps = []
    for i in range(3):
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page(); p.add_init_script(HOOK); p.on("pageerror", lambda e: errs.append(str(e)[:160])); ps.append(p)
    a = ps[0]; a.goto(BASE); a.evaluate("localStorage.setItem('mk_lastMode', 'halli')"); a.goto(BASE)
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
    for p, n in zip(ps[1:], ("弟弟", "妹妹")): p.goto(BASE); p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
    time.sleep(0.5); a.click("[data-a=start]"); t = time.time()
    while time.time() - t < 20:
        s = a.evaluate("MK_UI.S().status")
        if s == "intro": a.evaluate("() => { const e = document.querySelector('[data-a=introGo]'); if (e) e.click(); }")
        if s == "playing": break
        time.sleep(0.3)
    for p in ps: p.wait_for_selector(".hg-table", timeout=8000)
    wait_for(lambda: all(p.evaluate("getComputedStyle(document.getElementById('banner')).display === 'none' || !document.getElementById('banner').offsetHeight") for p in ps), 6000)  # 開場的大字收起來再開始
    seq = lambda p=a: p.evaluate("MK_UI.S().party.seq")
    step = lambda p=a: p.evaluate("MK_UI.S().party.step")
    def center(p, sel):
        b = p.locator(sel).bounding_box(); return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
    # 翻開：只按下、還沒放開就翻了；放開時不會再算一次
    wait_for(lambda: any(p.locator("[data-a=hgFlip]:not([disabled])").count() for p in ps), 6000)
    f = [p for p in ps if p.locator("[data-a=hgFlip]:not([disabled])").count()][0]; s0 = seq(f); x, y = center(f, "[data-a=hgFlip]")
    f.mouse.move(x, y); f.mouse.down()
    check(wait_for(lambda: seq(f) == s0 + 1, 1500), "手指碰到「翻開」就翻牌，不用等放開")
    f.mouse.up(); time.sleep(0.5)
    check(f.evaluate("__n.flip") == 1, "放開手指時不會再送一次（共送出 %d 次）" % f.evaluate("__n.flip"))
    # 按下的瞬間自己的牌就抬起來（伺服器還沒回覆之前）
    wait_for(lambda: any(p.locator("[data-a=hgFlip]:not([disabled])").count() for p in ps), 6000)
    g = [p for p in ps if p.locator("[data-a=hgFlip]:not([disabled])").count()][0]
    r = g.evaluate("""() => { const b = document.querySelector('[data-a=hgFlip]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, button: 0 }));
      return [!!document.querySelector('.hg-seat.going'), document.querySelector('.btn.primary').disabled]; }""")
    check(r == [True, True], "按下的瞬間：自己的牌抬起來、按鈕先鎖住，表示已經按到")
    if SHOTS: g.screenshot(path=SHOTS + "hgf_going.png")
    check(wait_for(lambda: g.locator(".hg-seat.going").count() == 0, 3000), "新的牌到了：牌放回原位")
    # 鍵盤（沒有手指碰觸）一樣能翻牌
    wait_for(lambda: any(p.locator("[data-a=hgFlip]:not([disabled])").count() for p in ps), 6000)
    k = [p for p in ps if p.locator("[data-a=hgFlip]:not([disabled])").count()][0]; s1 = seq(k); n1 = k.evaluate("__n.flip")
    k.evaluate("document.querySelector('[data-a=hgFlip]').click()")
    check(wait_for(lambda: seq(k) == s1 + 1, 1500) and k.evaluate("__n.flip") == n1 + 1, "用鍵盤或輔助工具按「翻開」也正常")
    # 按鈴：碰到就算；其他人馬上看到是誰按的，結果稍後公布
    wait_for(lambda: step() == "play", 4000)
    b = ps[1]; x, y = center(b, "[data-a=hgRing]"); t0 = time.time()
    b.mouse.move(x, y); b.mouse.down()
    check(b.locator(".hg-bell.rang").count() == 1 and b.evaluate("__n.ring") == 1, "手指碰到鈴就算按鈴，不用等放開")
    check(wait_for(lambda: "弟弟 按鈴" in a.inner_text("#app") and "弟弟 按鈴" in ps[2].inner_text("#app"), 600), "有人按鈴：其他人馬上看到是誰按的（%d 毫秒內）" % ((time.time() - t0) * 1000))
    check(step() == "play" and a.locator(".hg-bell.hit:not([disabled])").count() == 1, "結果還沒公布，其他人還可以按")
    if SHOTS: a.screenshot(path=SHOTS + "hgf_cue.png")
    b.mouse.up(); time.sleep(0.2)
    check(b.evaluate("__n.ring") == 1, "放開手指時不會再按一次鈴")
    check(wait_for(lambda: "收取" in a.inner_text("#app") or "按錯" in a.inner_text("#app"), 3000), "接著公布結果（共 %d 毫秒）" % ((time.time() - t0) * 1000))
    check(wait_for(lambda: step() == "play", 5000), "結算完繼續")
    # 選單：伺服器版看得到連線延遲
    if a.evaluate("!!(window.MK_CONFIG && MK_CONFIG.server)"):
        a.click("[data-a=nxMenu]")
        check(wait_for(lambda: __import__("re").search(r"連線延遲約 \d\.\d\d 秒", a.inner_text(".nx-sheet")) is not None, 3000), "選單裡顯示連線延遲：" + a.inner_text(".nx-room").replace("\n", "／"))
        if SHOTS: a.screenshot(path=SHOTS + "hgf_menu.png")
    check(not errs, "沒有 JS 錯誤 " + str(errs[:3]))
    print("失敗：", fails or "沒有"); sys.exit(1 if fails else 0)
