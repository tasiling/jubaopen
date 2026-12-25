"""霧港宅邸・步驟提示瀏覽器測試：第一次玩的操作教學，以及「現在要做什麼」跟著進度改變。各自調查是新的整頁畫面（.myx），交換線索進行中也是整頁畫面（.myx.trd）。
先執行 bun test/fakefb.js 8800 /tmp/mk2dist（同其他 e2e），再 python3 test/e2e_myguide.py [截圖資料夾]"""
import json, os, re, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = os.environ.get("BASE", "http://localhost:8800")
SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
PHONE, SMALL, DESK = (390, 664), (360, 600), (1280, 720)
MEASURE = """() => { const W = innerWidth, de = document.documentElement, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const bt = [...document.querySelectorAll('.mys button, .myx button')].filter(vis).filter(b => !b.classList.contains('small')), small = bt.filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => b.textContent.trim() + b.getBoundingClientRect().width.toFixed(0) + 'x' + b.getBoundingClientRect().height.toFixed(0));
  const cut = bt.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim().slice(0, 12));
  const out = [...document.querySelectorAll('.mys *, .myx *')].filter(vis).filter(e => e.getBoundingClientRect().right > W + 1).length; const tiny = [...document.querySelectorAll('.mys *, .myx *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent.slice(0, 12));
  return { sx: Math.max(de.scrollWidth, document.body.scrollWidth) - W, out, small, tiny, cut }; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=PHONE):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); return p
    def until(f, ms=9000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.1)
        return False
    def shot(p, n, full=True):
        if SHOTS: p.wait_for_timeout(350); p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
    def measure(p, label):
        m = p.evaluate(MEASURE); good = m["sx"] <= 0 and not (m["out"] or m["small"] or m["tiny"] or m["cut"]); check(good, label + "：沒有橫向溢出、按鈕夠大、文字夠大也沒被切掉" + ("" if good else " " + json.dumps(m, ensure_ascii=False)))
    def lobby(sizes, mode, opts):
        urllib.request.urlopen(BASE + "/_reset"); names = ("全零", "弟弟", "妹妹"); ps = [page(s) for s in sizes]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','mystery')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=9000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=9000)
        until(lambda: a.locator(".list-pl").count() == len(ps)); a.click("[data-a=setMode][data-v=%s]" % mode); until(lambda: a.locator("[data-a=setMode][data-v=%s].on" % mode).count() > 0); a.wait_for_timeout(300)  # 等版面換好再點下一個選項
        for act, v in opts:
            q = '[data-a=%s][data-v="%s"]' % (act, v); until(lambda: a.locator(q).count() == 1); a.click(q); check(until(lambda: a.locator(q + ".on").count() == 1), "等待室可以選 %s＝%s" % (act, v))
        return ps, code
    def start(ps, sel):
        ps[0].click("[data-a=start]")
        for p in ps: p.wait_for_selector(sel, timeout=15000)
        if ".trd" in sel: hall.skip_prep(*ps)
        if SHOTS: ps[0].wait_for_timeout(4500)
    def R(p, js): return p.evaluate("() => window.MK_TEST_ROOM((r) => (%s))" % js)
    def accuse(p, t):
        p.locator('[data-a="x.ask"][data-v=accuse]').first.click()
        for k, v in (("who", t["culpritId"]), ("why", t["motiveId"]), ("what", t["weaponId"]), ("where", t["crimeRoomId"])): p.click('[data-a="x.sel"][data-v="%s:%s"]' % (k, v))
    toast_off = "() => { const e = document.getElementById('toast'); if (e) e.style.display = 'none'; }"
    def tab(p, t): p.click('[data-a="x.tab"][data-v=%s]' % t)

    def now(p): return p.inner_text(".myx .nw h2, .myx .tr h2, .mys .tb-now h2").strip()
    def say(p, t, label, ms=6000): check(until(lambda: t in now(p), ms), label + "：" + now(p))
    def framed(p): return p.evaluate("() => { const t = document.querySelector('.mys .my-tour, .myx .tr'), o = [...document.querySelectorAll('.mys *, .myx *')].filter(e => getComputedStyle(e).outlineStyle === 'solid' && parseFloat(getComputedStyle(e).outlineWidth) === 3)[0]; if (!t || !o) return null; const a = t.getBoundingClientRect(), b = o.getBoundingClientRect(); return { cls: o.className, top: b.top >= -1 && b.top < innerHeight - 60, clear: b.top >= a.bottom - 1 || b.bottom <= a.top + 1 || getComputedStyle(o).position === 'sticky', card: a.top >= -1 && a.bottom <= innerHeight }; }")
    def walk(p, label, wants):
        for i, w in enumerate(wants):
            p.wait_for_timeout(250); f = framed(p); check(bool(f) and w in f["cls"] and f["top"] and f["clear"] and f["card"], "%s 教學 %d／4：框出「%s」，卡片和它同時看得到 %s" % (label, i + 1, w, "" if f and f["top"] and f["clear"] and f["card"] else json.dumps(f))); measure(p, "%s 教學 %d" % (label, i + 1)); shot(p, "g_%s_%d" % (label, i + 1), False)
            p.locator('.my-tour .btn.primary, .myx .tr .b1').click()
        check(until(lambda: p.locator(".my-tour, .myx .tr").count() == 0), label + "：教學結束")

    # ── 各自調查：第一次玩 ──
    for size, scene in ((PHONE, "manor"), (SMALL, "train")):
        L = "各自" + str(size[0]); ps, code = lobby([size], "mystery", [("setCaseScene", scene), ("setCaseHelper", "1"), ("setCaseLv", "easy")]); a = ps[0]; check("1～8 人" in a.inner_text(".now .gtags") and "人也能玩" not in a.inner_text(".now"), L + "：等待室的人數寫成幾到幾：" + a.inner_text(".now .gtags")); start(ps, ".myx .of")
        check(a.locator(".myx .tr").count() == 1, L + "：第一次玩會出現教學"); walk(a, L, ["of-g", "tbs", "mp", "ac-go"])
        say(a, "請先取得 1 張線索", L + " 開始"); a.locator(".myx .of").first.click(); say(a, "再點選一次即可取得線索", L + " 選了一張"); a.locator(".myx .of.on").click(); say(a, "把新線索記到筆記", L + " 拿到第一張"); measure(a, L + " 提示列"); shot(a, "g_%s_note" % L, False)
        a.click(".myx .jp"); check(until(lambda: a.locator(".myx .nt .tbs").count() == 1 and a.locator(".myx .jp").count() == 0), L + "：捷徑開筆記：" + now(a)); R0 = [r["id"] for r in a.evaluate("() => window.MK_UI.S().party.rooms")]; P0 = a.evaluate("() => window.MK_UI.S().party.people.map(p => [p.id, p.m[0]])"); W0 = a.evaluate("() => window.MK_UI.S().party.weapons[0].id")
        a.click('[data-a="x.note"][data-v="p:%s%s"]' % (P0[0][0], R0[0])); say(a, "繼續整理筆記", L + " 記了一格"); a.click('[data-a="x.tab"][data-v=clue]'); say(a, "取得下一張線索", L + " 回到線索頁"); a.click('[data-a="x.tab"][data-v=file]'); say(a, "對照地圖和人物", L + " 檔案頁")
        a.reload(); a.wait_for_selector(".myx .nw", timeout=12000); check(a.locator(".myx .tr").count() == 0, L + "：看過就不再自動出現"); a.click('[data-a="x.tab"][data-v=note]')
        for k in ("r:" + R0[1], "w:" + W0, "m:" + P0[0][0] + P0[0][1], "h:none"): [a.click('[data-a="x.note"][data-v="%s"]' % k) for _ in range(2)]
        say(a, "可以提出指控", L + " 筆記每一項都標 ○"); a.click("#myb-acc"); say(a, "選擇兇手", L + " 指控第一項"); t = R(a, "r.ms.file.truth"); other = [p for p in P0 if p[0] != t["culpritId"]][0]
        for k, v, w in (("who", other[0], "選擇動機"), ("why", other[1], "選擇使用的物件"), ("what", W0, "選擇案發地點"), ("where", R0[0], "選擇共犯"), ("helper", "none", "確認下方的內容")): a.click('[data-a="x.sel"][data-v="%s:%s"]' % (k, v)); say(a, w, L + " 指控下一項")
        measure(a, L + " 指控"); shot(a, "g_%s_accuse" % L, False); a.click('[data-a="x.accuse"]'); say(a, "請重新檢查線索和筆記", L + " 指控錯誤"); a.evaluate(toast_off)
        a.click('[data-a="x.tab"][data-v=rule]'); a.click('[data-a="x.tour"]'); check(until(lambda: a.locator(".myx .tr").count() == 1), L + "：規則頁可以再看一次教學"); a.click('.myx .tr [data-v=end]'); check(a.locator(".myx .tr").count() == 0, L + "：可以跳過"); a.context.close()

    # ── 交換線索：兩個人，簡單與進階 ──
    for adv in (False, True):
        L = "交換" + ("進階" if adv else "簡單"); ps, code = lobby([PHONE, SMALL], "mytrade", [("setCaseTrade", "advanced" if adv else "simple"), ("setCaseLv", "normal")]); start(ps, ".trd .tr"); a, b = ps
        ids = [p[0] for p in R(a, "r.players.map(p => [p.id, p.name])")]; W = dict(zip(ids, ps)); st = lambda: R(a, "{ turn: r.ms.ex.turn, step: r.ms.ex.step, no: r.ms.ex.turnNo }")
        walk(a, L, ["seats", "actb", "tbs", "ac"]); b.click('.myx .tr [data-v=end]'); check(b.locator(".myx .tr").count() == 0, L + "：另一個人可以直接跳過")
        seen = set()
        for k in range(12):
            s = st(); T = W[s["turn"]]; O = [W[i] for i in ids if i != s["turn"]][0]
            if k == 0: check(until(lambda: T.locator(".trd .nw.st-go").count() == 1 and O.locator(".trd .nw.st-wait").count() == 1), L + "：輪到的人是米色紙卡，另一個人是暗色的「請稍候」"); say(T, "選擇 2 個詢問對象" if adv else "選擇 1 個詢問對象", L + " 輪到我"); say(O, "正在思考要詢問的內容", L + " 等別人"); check("可以利用時間" in O.inner_text(".trd .nw .sy p"), L + "：等待時提醒可以先做的事：" + O.inner_text(".trd .nw .sy p")); measure(T, L + " 詢問"); measure(O, L + " 等待"); shot(T, "g_%s_ask" % L, False); shot(O, "g_%s_wait" % L, False)
            until(lambda: T.locator('[data-a="x.about"]').count() >= 12); T.locator('[data-a="x.about"]').nth(k % 4).click()
            if adv: say(T, "再選擇 1 個對象", L + " 選了一個") if k == 0 else None; T.locator('[data-a="x.about"]').nth(4 + k % 8).click()
            say(T, "可以送出詢問", L + " 選好了") if k == 0 else None; T.click('[data-a="x.askgo"]'); until(lambda: st()["step"] == "offer")
            if until(lambda: O.locator('[data-a="x.offpick"]').count() > 0, 1200):
                if "offer" not in seen: seen.add("offer"); say(O, "是否提供線索與", L + " 回應"); measure(O, L + " 回應"); shot(O, "g_%s_offer" % L, False); say(T, "等待其他玩家決定", L + " 等回應"); O.locator('[data-a="x.offpick"]').first.click(); say(O, "可以提供", L + " 選好線索")
                else: O.locator('[data-a="x.offpick"]').first.click()
                O.click('[data-a="x.offgo"]'); until(lambda: st()["step"] == "choose")
                if "choose" not in seen:
                    seen.add("choose"); say(T, "選擇要支付給", L + " 選交換"); say(O, "正在選擇交換對象", L + " 等對方選"); measure(T, L + " 選擇"); shot(T, "g_%s_choose" % L, False)
                    for i in range(T.locator('[data-a="x.pay"]').count()):
                        if T.locator('[data-a="x.swapgo"]:not([disabled])').count(): break
                        T.locator('[data-a="x.pay"]').nth(i).click()
                    if T.locator('[data-a="x.swapgo"]:not([disabled])').count(): say(T, "可以交換", L + " 點數夠了"); T.click('[data-a="x.swapgo"]'); check(until(lambda: "你有新線索" in O.inner_text(".trd .nw .sy p") or "你有新線索" in T.inner_text(".trd .nw .sy p")), L + "：換到新線索會提醒記筆記")
                    else: T.click('[data-a="x.swapno"]')
                else: T.click('[data-a="x.swapno"]')
            elif "none" not in seen: seen.add("none"); say(O, "你手上沒有他需要的線索", L + " 沒有相關線索", 1500)
            until(lambda: st()["no"] > s["no"], 12000)
            if {"offer", "choose"} <= seen and k > 1: break
        check({"offer", "choose"} <= seen, L + "：每一步的提示都看過"); raw = urllib.request.urlopen(BASE + "/rooms/%s/view.json" % code).read().decode(); check("culpritId" not in raw, L + "：沒有多送答案")
        for x in ps: x.context.close()
    br.close()
check(not errs, "沒有程式錯誤" + (" " + str(errs[:3]) if errs else ""))
print("\n%s" % ("全部通過" if not fails else "失敗 %d 項：%s" % (len(fails), "；".join(fails)))); sys.exit(1 if fails else 0)
