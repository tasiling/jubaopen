"""每一款遊戲都開一間三人房、按開始，確認三個人都進到遊戲，而且沒有頁面錯誤、沒有被內容安全政策擋掉的東西。
伺服器版改了規則檔、打包方式或拿掉規則的工具（tools/shake.mjs）之後一定要跑：玩家頁少了畫面需要的東西，這裡會出現頁面錯誤。
先啟動測試站（README 的「伺服器版」），再 BASE=http://localhost:8820 python3 test/server_allmodes.py [玩法,玩法]"""
import os, sys, time, collections
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8820")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    V = collections.Counter(); E = collections.Counter(); ps = []
    for _ in range(3):
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.add_init_script("document.addEventListener('securitypolicyviolation', e => { (window.__v = window.__v || []).push(e.violatedDirective + ' ' + e.blockedURI); })")
        p.on("pageerror", lambda e: E.update([str(e)[:120]])); p.goto(B); ps.append(p)
    a = ps[0]; modes = sys.argv[1].split(",") if len(sys.argv) > 1 and sys.argv[1] else a.evaluate("MK_UI.modes()"); ok = []; bad = []
    for m in modes:
        try:
            for p in ps: p.evaluate("m => { localStorage.removeItem('mk2_session'); localStorage.removeItem('mk_left'); localStorage.setItem('mk_lastMode', m); }", m); p.goto(B)
            a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
            for p, n in zip(ps[1:], ("弟弟", "妹妹")): p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
            time.sleep(.5); a.evaluate("() => { const e = [...document.querySelectorAll('[data-a=setBots]')]; if (e.length) e[Math.min(2, e.length - 1)].click(); }"); time.sleep(.3)
            a.click("[data-a=start]", timeout=6000); t0 = time.time()
            while time.time() - t0 < 8 and a.locator(".hl-room").count(): time.sleep(.15)
            time.sleep(3)
            r = [p.evaluate("[MK_UI.S().status, MK_UI.S().players.length, MK_UI.S().mode]") for p in ps]
            (ok if all(x[0] in ("playing", "ended") and x[2] == m for x in r) else bad).append(m if r[0][0] != "lobby" else m + ":" + a.inner_text("#toast")[:30])
            for p in ps:
                for v in p.evaluate("(window.__v || []).splice(0)"): V[(m, v)] += 1
        except Exception as e: bad.append(m + ":" + str(e)[:80].replace("\n", " "))
    print("三個人都進到遊戲", len(ok), "/", len(modes), "沒過", bad, "被擋", dict(V), "頁面錯誤", dict(E))
    sys.exit(1 if bad or V or E else 0)
