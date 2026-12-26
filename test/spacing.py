"""行距檢查：把每款遊戲各階段的畫面都量一遍，列出太擠的地方。標準寫在 src/index.html 最後面的「行距與上下間距」。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist
用法：python3 test/spacing.py <輸出名> [玩法,玩法…]（報告和截圖在 /tmp/spacing/<輸出名>/）
環境變數：PORT 測試站、W 手機寬度（預設 390）、STEPS 每款跑幾個階段、AUDIT=size_audit.js 改量太小的字和按鈕"""
import sys, time, json, os, random, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = "http://localhost:" + os.environ.get("PORT", "8800"); TAG = sys.argv[1]; ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 and sys.argv[2] else None
STEPS = int(os.environ.get("STEPS", "12")); W = int(os.environ.get("W", "390"))
OUT = "/tmp/spacing/" + TAG + "/"; os.makedirs(OUT, exist_ok=True)
AUDIT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.environ.get("AUDIT", "spacing_audit.js")), encoding="utf-8").read()  # AUDIT=size_audit.js 改量字和按鈕大小
urllib.request.urlopen(BASE + "/_reset"); random.seed(7)
found, errs = {}, []
def rec(p, where):
    try: res = p.evaluate(AUDIT)
    except Exception as e: errs.append(where + " " + str(e)[:80]); return
    for x in res:
        f = found.setdefault(x["k"], {"g": 99, "n": 0, "where": set(), "t": "", "fs": x["fs"]})
        f["n"] += 1; f["where"].add(where.split("/")[0])
        if x["g"] < f["g"]: f["g"] = x["g"]; f["t"] = x["t"]; f["at"] = where
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
    ps = []
    for _ in range(3):
        p = br.new_context(viewport={"width": W, "height": 844}, reduced_motion="reduce").new_page(); p.on("pageerror", lambda e: errs.append("頁面錯誤 " + str(e)[:150])); p.set_default_timeout(4000); p.goto(BASE); ps.append(p)
    a = ps[0]; rec(a, "首頁"); a.screenshot(path=OUT + "home.png", full_page=True)
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
    for p, n in zip(ps[1:], ["弟弟", "妹妹"]): p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
    time.sleep(.8)
    tabs = a.evaluate("() => [...document.querySelectorAll('[data-a=lobbyTab]:not([data-v=all])')].map(b => b.getAttribute('data-v'))"); games = []
    for t in tabs:
        a.click("[data-a=lobbyTab][data-v=%s]" % t); time.sleep(.15)
        games += [(g, t) for g in a.evaluate("() => [...document.querySelectorAll('[data-a=pickGame]')].map(b => b.getAttribute('data-v'))")]
    if "kwchain" not in [g for g, _ in games]: games.append(("kwchain", "sing"))
    for g, t in games:
        if ONLY and g not in ONLY: continue
        try:
            a.click("[data-a=lobbyTab][data-v=%s]" % t); time.sleep(.1)
            if g == "kwchain": a.click("[data-a=pickGame][data-v=keyword]"); time.sleep(.3); a.locator("[data-v=kwchain]").first.click()
            else: a.click("[data-a=pickGame][data-v=%s]" % g)
            time.sleep(.35)
            if a.locator("[data-a=setBots]").count(): a.locator("[data-a=setBots]").last.click(); time.sleep(.3)
            rec(a, g + "/等待室"); rec(ps[1], g + "/等待室2"); a.screenshot(path=OUT + g + "_0lobby.png", full_page=True)
            if a.locator("[data-a=start][disabled]").count(): errs.append(g + " 不能開始"); continue
            a.click("[data-a=start]"); t0 = time.time()
            if os.environ.get("INTRO"):
                a.wait_for_selector(".intro-card"); time.sleep(.3); rec(a, g + "/開場標題"); a.screenshot(path=OUT + g + "_1intro.png", full_page=True); a.click("[data-a=introGo]"); time.sleep(3.3)
            while time.time() - t0 < 12 and a.locator(".lobby-code").count(): time.sleep(.1)
            time.sleep(.5)
            for s in range(STEPS):
                st = a.evaluate("() => window.MK_TEST_ROOM(r => r.status + ':' + ((r.ms && r.ms.step) || (r.pending && r.pending.kind + '_' + r.pending.step) || r.stage))")
                for i, p in enumerate(ps[:2]): rec(p, g + "/" + str(st) + "/" + str(i))
                if s in (1, 4, 8): ps[0].screenshot(path=OUT + g + "_%d.png" % (s + 1), full_page=True); ps[1].screenshot(path=OUT + g + "_%db.png" % (s + 1), full_page=True)
                if str(st).startswith("ended"): ps[0].screenshot(path=OUT + g + "_9end.png"); break
                # 亂點幾下，讓各種面板都打開
                for p in ps:
                    for _ in range(2):
                        ids = p.evaluate("() => { const b = [...document.querySelectorAll('.stage [data-a], .card [data-a], .bw-screen [data-a]')].filter(x => !x.disabled && x.offsetParent && !/leave|abort|volToggle|rulesToggle|reloadApp|soundTest|kick|restart|again/.test(x.getAttribute('data-a'))); if (!b.length) return 0; b[Math.floor(Math.random() * b.length)].click(); return b.length; }")
                        if not ids: break
                        time.sleep(.06); rec(p, g + "/" + str(st) + "/點")
                time.sleep(.15)
                a.evaluate("() => window.MK_TEST_ROOM(r => { if (r.timerKind && r.status === 'playing') { const k = r.timerKind; r.clearTimer(); r.fireTimer(k); } else if (r.mode === 'kill' && r.status === 'playing') { const id = r.waitingFor(); if (id) { const p = r.player(id); p.connected = false; r.skipOffline(0); r.skipOffline(0); p.connected = true; } } })")
                time.sleep(.3)
            if not str(st).startswith("ended"):
                if g == "telephone": a.evaluate("() => window.MK_TEST_ROOM((r, M) => { if (r.ms.step !== 'show') M.telephone.toShow(r); })")  # 正常流程一定先播放才結束
                a.evaluate("window.MK_TEST_END()"); time.sleep(.5)
            rec(a, g + "/結算"); rec(ps[1], g + "/結算"); a.screenshot(path=OUT + g + "_9end.png")
            a.locator("[data-a=restart]").first.click(); a.wait_for_selector(".lobby-code", timeout=8000); time.sleep(.2)
        except Exception as e:
            errs.append(g + " " + str(e)[:160].replace("\n", " "))
            try: a.evaluate("window.MK_TEST_END()"); time.sleep(.5); a.locator("[data-a=restart]").first.click(); a.wait_for_selector(".lobby-code", timeout=8000)
            except Exception: pass
        print(g, end=" ", flush=True)
    br.close()
rows = sorted(found.items(), key=lambda kv: kv[1]["g"])
with open(OUT + "report.txt", "w") as f:
    for k, v in rows: f.write("%6.1f  fs%-4s x%-4d %s  「%s」 %s\n" % (v["g"], v["fs"], v["n"], k, v["t"], ",".join(sorted(v["where"]))[:60]))
print("\n項目", len(rows), "錯誤", errs[:12])
