"""異變奇談在伺服器版（正式版）的測試：好幾個真人視窗加電腦玩家，用畫面上的按鈕從選角色打到結局；中途重新整理一次。
先啟動測試站（README 的「伺服器版」），再 BASE=http://localhost:8820 python3 test/server_omen.py [截圖資料夾]。
主程式的版面和各種劇本畫面由 test/e2e_omen.py 測（Firebase 版的測試站），這裡確認的是：規則不在網頁上、網頁需要的資料都在、連線打得完。"""
import os, sys, time, pathlib
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定的按鈕前先切過去
BASE = os.environ.get("BASE", "http://localhost:8820"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/omen-server"); OUT.mkdir(parents=True, exist_ok=True)
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
STATE = "() => { const S = window.MK_UI && MK_UI.S(), P = S && S.party; return S ? { st: S.status, me: S.me, step: P && P.step, actor: P && P.actor, pend: !!(P && P.pending), scn: P && P.scn && P.scn.id, res: !!(P && P.result), theme: S.omenTheme } : null; }"
with sync_playwright() as pw:
    br = pw.chromium.launch(); 
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("response", lambda r: errs.append(f"{r.status} {r.url}") if r.status >= 400 and BASE in r.url else None); p.goto(BASE + "/"); p.wait_for_selector("#name"); return p
    def st(p): return p.evaluate(STATE)
    def until(p, f, sec=20):
        t = time.time()
        while time.time() - t < sec:
            s = st(p)
            if s and f(s): return s
            time.sleep(.1)
        p.screenshot(path=str(OUT / "卡住.png")); raise Exception("等不到，目前：" + str(st(p)))
    for theme, humans, bots in [t for t in (("school", 2, 1), ("onsen", 2, 1), ("park", 3, 0), ("deep", 2, 1)) if not os.environ.get("ONLY") or t[0] in os.environ["ONLY"]]:
        names = ["全零", "弟弟", "妹妹"][:humans]; ps = [page() for _ in names]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','omen')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code"); code = a.inner_text(".lobby-code").strip()
        for p, n in zip(ps[1:], names[1:]): p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code")
        for p in ps: p.wait_for_function("window.MK_OMEN && MK_OMEN.packs.dream && window.MK_VIEWS && MK_VIEWS.omen", timeout=20000)
        if theme == "school":
            check(st(a)["theme"] == "school", "新房間預設是深夜校園")
            check(a.evaluate("!MK_OMEN.create && !MK_OMEN.apply && !MK_OMEN.bot && !Object.keys(MK_OMEN.PARTS).length && Object.values(MK_OMEN.scn).every(L => L.length === 50 && L.every(x => !x.parts && !x.win))"), "網頁上沒有規則和劇本設定，16 個主題各列得出 50 個劇本")
            a.click("[data-a=setOmenPick]"); a.wait_for_timeout(300); check(a.locator("[data-a=setOmenScn]").count() == 51 and "最後一個音" in a.inner_text("[data-a=setOmenScn][data-v=school-01]"), "指定劇本列得出名稱")
            a.click("[data-a=setOmenScn][data-v='']")
        else: a.click(f"[data-a=setOmenTheme][data-v={theme}]")
        until(a, lambda s: s["theme"] == theme); a.click(f"[data-a=setBots][data-v='{bots}']"); a.wait_for_timeout(400); a.click("[data-a=start]")
        for i, p in enumerate(ps):
            until(p, lambda s: s["step"] == "pick"); p.wait_for_selector(".omx-pr"); p.locator(".omx-pr:not(.taken)").nth(i).click(); p.locator(".omx-pd [data-a='x.do']").click(); p.wait_for_timeout(400)
        for p in ps: until(p, lambda s: s["step"] not in (None, "pick"), 40); p.wait_for_selector(".omx-sheet [data-a='x.seen']", timeout=15000)
        check(True, f"{theme}：{humans} 個人都選好角色、進到遊戲"); ps[1].screenshot(path=str(OUT / f"{theme}-1開場.png"))
        t0 = time.time(); n = 0; clicks = {}; seen = False; again = False; last = None
        while time.time() - t0 < 400:
            n += 1; s = st(a)
            if not s or s["st"] != "playing" or s["step"] == "over": break
            for p in ps:
                e = p.locator(".omx-sheet [data-a='x.seen']")
                if e.count():
                    if s["scn"] and not seen: seen = True; p.screenshot(path=str(OUT / f"{theme}-2轉折.png"))
                    try: e.first.click(timeout=1500)
                    except Exception: pass
            who = [p for p in ps if (st(p) or {}).get("me") == s["actor"]]
            if not who: time.sleep(.1); continue
            p = who[0]
            if s["actor"] != last: clicks = {}; last = s["actor"]
            clicks["n"] = clicks.get("n", 0) + 1
            if n > 40 and not again:
                again = True; p.reload(); p.wait_for_selector(".omx", timeout=20000); check((until(p, lambda x: x["st"] == "playing") or {}).get("me") == s["actor"], f"{theme}：重新整理後回到同一局"); continue
            new, go, do, end = p.locator(".omx-t.new"), p.locator(".omx-t.go"), p.locator(".omx-acts .omx-opts > [data-a='x.do']"), p.locator(".om-end [data-a='x.do']")
            L = p.locator(".omx-acts [data-a='x.do']").first if s["pend"] else end.last if clicks["n"] > 8 else do.first if do.count() and clicks["n"] <= 3 else new.first if new.count() else go.nth(n % go.count()) if go.count() and clicks["n"] < 6 else end.last
            try: L.click(timeout=2500)
            except Exception:
                if clicks["n"] > 30: p.screenshot(path=str(OUT / f"{theme}-卡住.png")); break
            time.sleep(.12)
        try: s = until(a, lambda x: x["step"] == "over" and x["res"], 25)
        except Exception as e: s = None; print(e)
        check(bool(s), f"{theme}：連線打完一局（{round(time.time() - t0)} 秒）"); check(seen, f"{theme}：這一局發生了轉折，每個人都看到劇本")
        a.wait_for_timeout(6000)
        for i, p in enumerate(ps): check(p.locator(".omx-ends > div").count() == humans + bots, f"{theme}：{names[i]} 看得到結局和每個人的個人結局")
        for i, p in enumerate(ps[1:]):
            r = p.evaluate("() => { const e = document.querySelector('.om-end.wait'), b = e && e.getBoundingClientRect(); return e ? [getComputedStyle(e).backgroundColor, Math.round(innerHeight - b.bottom), Math.round(b.width), document.documentElement.scrollWidth] : null; }")
            check(bool(r) and not r[0].endswith(", 0)") and r[1] == 0 and r[2] == 390 and r[3] <= 390, f"{theme}：{names[i + 1]} 結局底部的一列有底色、貼齊下緣 {r}")
        check(all("目前只有你知道" not in p.inner_text(".omx") for p in ps), f"{theme}：結局不再寫「目前只有你知道」")
        ps[-1].screenshot(path=str(OUT / f"{theme}-3結局.png"))
        for p in ps: p.context.close()
    check(not errs, "沒有頁面錯誤、沒有載不到的檔案" + ("" if not errs else " → " + "；".join(sorted(set(errs))[:5])))
print("\n全部通過" if not fails else "\n沒過：" + "、".join(fails)); sys.exit(1 if fails else 0)
