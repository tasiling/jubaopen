"""瀏覽器整合測試：演化論（手機畫面）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist
用法：python3 test/e2e_evolution.py [截圖資料夾]"""
import sys, time, pathlib, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/evshots"); SHOTS.mkdir(parents=True, exist_ok=True)
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def wait_for(fn, ms=9000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.15)
    return False

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 780}, device_scale_factor=2).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); return p
    def shot(p, name, full=True): p.add_style_tag(content="#banner,#turnTip{display:none!important}.stick-bar{position:static!important}" if full else "#banner{display:none!important}.stick-bar{position:sticky!important}"); p.wait_for_timeout(350); p.screenshot(path=str(SHOTS / (name + ".png")), full_page=full)
    def setup(n, bots=0, turns=False):
        urllib.request.urlopen(BASE + "/_reset")
        names = ("全零", "弟弟", "妹妹")[:n]; ps = [page() for _ in names]; a = ps[0]
        a.evaluate("() => localStorage.setItem('mk_lastMode', 'evolution')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == n)
        if bots: a.click('[data-a=setBots][data-v="%d"]' % bots); a.wait_for_timeout(400)
        if turns: a.click('[data-a=setEvPlay][data-v="turns"]'); a.wait_for_timeout(400)
        return ps
    head = lambda p: p.inner_text(".tb-say") if p.locator(".tb-say").count() else ""
    wide = lambda p: p.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    R = lambda p, js: p.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id; " + js + " })")

    # ── 大廳設定、三個人一起出牌 ──
    ps = setup(3); a, b, c = ps
    check(a.locator("[data-a=setEvPlay]").count() == 2, "大廳可以選一起出牌或輪流出牌"); check(a.locator("[data-a=setEvBot]").count() == 0, "沒加電腦時不顯示電腦的程度")
    a.click('[data-a=setBots][data-v="1"]'); check(wait_for(lambda: a.locator("[data-a=setEvBot]").count() == 2), "加電腦後可以選電腦的程度"); shot(a, "01_大廳")
    a.click('[data-a=setBots][data-v="0"]'); a.wait_for_timeout(300); a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".ev-hand .ev-card", timeout=9000)
    shot(a, "02_選食物卡"); check(wide(a) <= 0, "選食物卡：畫面沒有左右超出")
    a.locator(".ev-hand .ev-card").nth(0).click(); check(wait_for(lambda: "你已放入" in head(a)), "選好食物卡，寫出蓋了哪張")
    a.locator(".ev-hand .ev-card").nth(1).click(); a.wait_for_timeout(300); check(a.locator(".ev-hand .ev-card").count() == 3, "別人選好之前可以換一張")
    for p in (b, c): p.locator(".ev-hand .ev-card").first.click()
    for p in ps: check(wait_for(lambda: "強化物種" in head(p)), "三個人同時出牌")
    a.locator(".ev-hand .ev-card").first.click(); check(wait_for(lambda: a.locator(".mine .ev-sp.lit").count() == 1 and a.locator('[data-a="x.mode"]').count() == 4), "選手牌後：物種亮起來，寫出四種用法"); shot(a, "03_出牌")
    a.locator('[data-a="x.put"]').first.click(); check(wait_for(lambda: a.locator(".mine .ev-chip.hid").count() == 1), "蓋一張特性")
    a.locator(".ev-hand .ev-card").first.click(); a.click('[data-a="x.mode"][data-v="new"]'); a.locator('[data-a="x.newsp"]').last.click(); check(wait_for(lambda: a.locator(".mine .ev-sp").count() == 2), "變成一個新物種")
    b.wait_for_timeout(500); check(b.locator(".ev-others .ev-pl").first.locator(".ev-mini").count() == 1 and b.locator(".ev-others .ev-mini").count() == 2, "別人還看不到我的新物種")
    a.click('[data-a="x.reset"]'); check(wait_for(lambda: a.locator(".mine .ev-sp").count() == 1 and a.locator(".ev-hand .ev-card").count() == 3), "全部重來")
    a.locator(".mine .ev-chip").count(); a.click('[data-a="x.done"]'); check(wait_for(lambda: "等" in head(a) and "弟弟" in head(a)), "出完後寫出在等誰"); shot(a, "04_等別人")
    b.click('[data-a="x.done"]'); c.click('[data-a="x.done"]'); check(wait_for(lambda: "進食" in head(b) or "進食" in head(b)), "都好了就一起翻開、開始進食")
    for p in ps: p.close()

    # ── 擺好的場面：進食、獵捕、看說明 ──
    ps = setup(1, bots=2); a = ps[0]; a.click("[data-a=start]"); a.wait_for_selector(".ev-hand .ev-card", timeout=9000)
    SCENE = """const T = (t) => ({ id: 'x' + Math.random(), t, f: 1 }), o = ms.order.filter(x => x !== me); r.clearTimer();
      ms.P[me].sp = [{ id: 'm1', bs: 2, pop: 3, food: 1, fat: 0, traits: [T('foraging'), T('camo'), T('fat')], hidden: [] }, { id: 'm2', bs: 4, pop: 3, food: 0, fat: 0, traits: [T('carnivore'), T('intelligence')], hidden: [] }, { id: 'm3', bs: 1, pop: 2, food: 0, fat: 0, traits: [T('omnivore')], hidden: [] }];
      ms.P[me].hand = [T('hardy'), T('pack'), T('tail')]; ms.P[me].bag = 14;
      ms.P[o[0]].sp = [{ id: 'b1', bs: 2, pop: 3, food: 2, fat: 0, traits: [T('burrowing'), T('fertile')], hidden: [] }, { id: 'b2', bs: 3, pop: 2, food: 0, fat: 0, traits: [T('cooperation')], hidden: [] }];
      ms.P[o[1]].sp = [{ id: 'c1', bs: 1, pop: 2, food: 0, fat: 0, traits: [T('climbing'), T('venom')], hidden: [] }, { id: 'c2', bs: 2, pop: 4, food: 1, fat: 0, traits: [T('herding'), T('camo'), T('hardy')], hidden: [] }, { id: 'c3', bs: 4, pop: 1, food: 0, fat: 0, traits: [T('longneck')], hidden: [] }];
      ms.foodCards = [{ pid: me, f: 5 }, { pid: o[0], f: 3 }, { pid: o[1], f: -1 }];
      ms.step = 'feed'; ms.snap = null; ms.turn = me; ms.k = (ms.order.indexOf(me) - ms.first + ms.order.length) % ms.order.length; ms.hole = 6; ms.scrap = 1; ms.round = 3;"""
    R(a, SCENE); check(wait_for(lambda: a.locator('[data-a="x.hunter"]').count() == 1), "肉食動物有獵捕按鈕"); shot(a, "05_進食"); check(wide(a) <= 0, "進食：畫面沒有左右超出")
    check("不足以分配" in a.inner_text(".ev-hole"), "寫出植物夠不夠吃")
    a.click('[data-a="x.hunter"]'); check(wait_for(lambda: a.locator(".ev-sp.target").count() >= 2), "抓得到的亮起來"); shot(a, "06_獵捕")
    tags = a.inner_text(".ev-others"); check("體型不足" in tags, "抓不到的寫出原因"); check("棄置 1 張" in tags, "要丟牌的寫出張數")
    a.locator('.ev-sp.target[data-v$="|c1"]').click(position={"x": 60, "y": 55}); check(wait_for(lambda: "棄置 1 張" in head(a) and "攀爬" in head(a)), "要丟牌：最上面寫出丟幾張、繞過攀爬"); check(a.locator('[data-a="x.payGo"][disabled]').count() == 1, "還沒選牌不能確定")
    a.click('[data-a="x.payCancel"]'); a.locator('.ev-sp.target[data-v$="|b2"]').click(position={"x": 60, "y": 55}); check(wait_for(lambda: R(a, "return ms.P[me].sp[1].food;") == 3), "獵捕成功拿到 3 塊肉"); check(R(a, "return ms.scrap;") >= 1, "留下殘骸")
    a.locator('.mine .ev-chip[data-v="tr:camo"]').click(); check(wait_for(lambda: "體型 2 以下" in a.inner_text(".tb-dlg")), "點特性看說明"); shot(a, "07_特性說明", False)
    a.click('.tb-dlg [data-v="traits"]'); check(wait_for(lambda: a.locator(".tb-dlg h4").count() == 4), "特性一覽分四類"); shot(a, "08_特性一覽", False)
    a.click(".dh button"); check(wait_for(lambda: a.locator(".tb-dlg").count() == 0), "按「關閉」收起面板")
    R(a, SCENE); a.wait_for_timeout(300); a.click('[data-a="x.auto"]'); check(wait_for(lambda: R(a, "return ms.round;") == 4 or "選擇 1 張手牌" in head(a), 60000), "自動餵：自己把這回合吃完")
    check(wait_for(lambda: a.locator(".ev-rep p").count() == 3), "下回合一開始看得到上回合的結果"); shot(a, "09_上回合結果")
    # 有天敵的提醒
    R(a, """const T = (t) => ({ id: 'y' + Math.random(), t, f: 1 }), o = ms.order.filter(x => x !== me); r.clearTimer(); ms.P[o[0]].sp = [{ id: 'q1', bs: 4, pop: 2, food: 0, fat: 0, traits: [T('carnivore')], hidden: [] }];
      ms.P[me].sp = [{ id: 'q2', bs: 1, pop: 2, food: 0, fat: 0, traits: [], hidden: [] }, { id: 'q3', bs: 1, pop: 1, food: 0, fat: 0, traits: [T('camo')], hidden: [] }];""")
    check(wait_for(lambda: a.locator(".mine .ev-tag").count() == 1), "抓得到的物種才有天敵提醒"); shot(a, "10_天敵提醒")
    # 玩到結束
    R(a, "ms.lastRound = true; ms.nextLast = false; r.setTimer(200, 'p_food');"); wait_for(lambda: "強化物種" in head(a)); a.click('[data-a="x.done"]')
    t0 = time.time()
    while time.time() - t0 < 90 and a.locator(".ranklist").count() == 0:
        if a.locator('[data-a="x.auto"]').count() and "剩餘自動餵食" in a.inner_text(".tb-dock"): a.click('[data-a="x.auto"]')
        a.wait_for_timeout(400)
    check(a.locator(".rk-note").count() == 3 and "族群" in a.inner_text(".rk-note >> nth=0"), "結算寫出食物、族群、特性各幾分"); shot(a, "11_結算", False)
    for p in ps: p.close()

    # ── 輪流出牌 ──
    ps = setup(2, turns=True); a, b = ps; a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".ev-hand .ev-card", timeout=9000); p.locator(".ev-hand .ev-card").first.click()
    check(wait_for(lambda: ("強化物種" in head(a)) != ("強化物種" in head(b))), "輪流出牌：一次只有一個人"); t = a if "強化物種" in head(a) else b; o = b if t is a else a
    check(t.locator('[data-a="x.reset"]').count() == 0, "輪流出牌沒有全部重來"); t.click('[data-a="x.done"]'); check(wait_for(lambda: "強化物種" in head(o)), "換下一位")
    br.close()
print("頁面錯誤：", errs); print("失敗：", fails); sys.exit(1 if errs or fails else 0)
