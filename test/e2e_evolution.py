"""瀏覽器整合測試：演化論（新畫面 src/evolution/，手機畫面）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist
用法：python3 test/e2e_evolution.py [截圖資料夾]。每個狀態、每種尺寸的版面檢查在 test/e2e_evolution_ui.py"""
import json, os, sys, time, pathlib, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = os.environ.get("BASE", "http://localhost:8800")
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
    head = lambda p: p.inner_text(".evx-now") if p.locator(".evx-now").count() else ""
    def food(p, i=0): p.locator(".evx-hand .evx-card").nth(i).click(); p.click('[data-a="x.food"]') # 選一張、放入水源區
    wide = lambda p: p.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    R = lambda p, js: p.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id; " + js + " })")

    # ── 大廳設定、三個人一起出牌 ──
    ps = setup(3); a, b, c = ps
    check(a.locator("[data-a=setEvPlay]").count() == 2, "大廳可以選一起出牌或輪流出牌"); check(a.locator("[data-a=setEvBot]").count() == 0, "沒加電腦時不顯示電腦的程度")
    a.click('[data-a=setBots][data-v="1"]'); check(wait_for(lambda: a.locator("[data-a=setEvBot]").count() == 2), "加電腦後可以選電腦的程度"); shot(a, "01_大廳")
    a.click('[data-a=setBots][data-v="0"]'); a.wait_for_timeout(300); a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".evx-hand .evx-card", timeout=9000)
    shot(a, "02_選食物卡"); check(wide(a) <= 0, "選食物卡：畫面沒有左右超出")
    check(a.locator('[data-a="x.food"][disabled]').count() == 1, "選食物卡：還沒選牌時不能放入")
    food(a, 0); check(wait_for(lambda: "你已放入" in head(a)), "選好食物卡，寫出蓋了哪張"); check("弟弟" in head(a) and "妹妹" in head(a), "選食物：寫出還在等誰")
    m0 = a.evaluate("MK_UI.S().party.myFood.id"); food(a, 1); check(wait_for(lambda: a.evaluate("MK_UI.S().party.myFood.id") != m0) and a.locator(".evx-hand .evx-card").count() == 3, "別人選好之前可以換一張")
    check(a.locator(".evx-pond .evx-cds .ok").count() == 1 and wait_for(lambda: b.locator(".evx-pond .evx-cds .ok").count() == 1) and b.locator(".evx-pond .evx-cd em").count() == 0, "食物卡蓋著時，別人只看得到誰已經選好")
    secret = b.evaluate("() => { const P = MK_UI.S().party, o = P.order.filter(p => p !== MK_UI.S().me); return JSON.stringify(o.map(p => [P.players[p].hand, P.players[p].score, P.players[p].bag, P.foodCards])); }"); check(json.loads(secret) == [[3, None, None, None], [4, None, None, None]] or json.loads(secret) == [[4, None, None, None], [3, None, None, None]], "下發資料：別人的手牌只有張數，分數、食物、食物卡都沒有：" + secret)
    for p in (b, c): food(p)
    for p in ps: check(wait_for(lambda: "強化物種" in head(p)), "三個人同時出牌")
    check(b.evaluate("() => { const P = MK_UI.S().party; return P.order.filter(p => p !== MK_UI.S().me).every(p => P.players[p].hand === null); }"), "一起出牌：別人的手牌連張數都沒有下發")
    a.locator(".evx-hand .evx-card").first.click(); check(wait_for(lambda: a.locator(".evx-mine .evx-sp.lit").count() == 1 and a.locator('[data-a="x.mode"]').count() == 4), "選手牌後：物種亮起來，寫出四種用法"); shot(a, "03_出牌")
    a.locator('[data-a="x.put"]').first.click(); check(wait_for(lambda: a.locator(".evx-mine .evx-tr.hid").count() == 1), "蓋一張特性")
    a.locator(".evx-hand .evx-card").first.click(); a.click('[data-a="x.mode"][data-v="new"]'); check(a.locator('[data-a="x.newsp"]').count() == 2, "新物種要選放左邊或右邊"); a.locator('[data-a="x.newsp"]').last.click(); check(wait_for(lambda: a.locator(".evx-mine .evx-sp").count() == 2), "變成一個新物種")
    b.wait_for_timeout(500); check(b.locator(".evx-others .evx-pl").first.locator(".evx-mini").count() == 1 and b.locator(".evx-others .evx-mini").count() == 2, "別人還看不到我的新物種")
    a.click('[data-a="x.reset"]'); check(wait_for(lambda: a.locator(".evx-mine .evx-sp").count() == 1 and a.locator(".evx-hand .evx-card").count() == 3), "全部重來")
    a.locator(".evx-hand .evx-card").first.click(); a.click('[data-a="x.mode"][data-v="pop"]'); a.locator('[data-a="x.put"]').first.click(); wait_for(lambda: a.locator(".evx-hand .evx-card").count() == 2); a.click('[data-a="x.done"]'); check(wait_for(lambda: "等" in head(a) and "弟弟" in head(a)), "出完後寫出在等誰"); shot(a, "04_等別人")
    a.click('[data-a="x.undone"]'); check(wait_for(lambda: "強化物種" in head(a)), "出完後可以收回「結束出牌」"); a.click('[data-a="x.done"]'); wait_for(lambda: a.locator('[data-a="x.undone"]').count() == 1)
    a.click('[data-a="x.reset"]'); check(wait_for(lambda: a.locator(".evx-hand .evx-card").count() == 3 and "強化物種" in head(a)), "出完後也可以全部重來"); a.click('[data-a="x.done"]'); wait_for(lambda: a.locator('[data-a="x.undone"]').count() == 1)
    a.reload(); check(wait_for(lambda: a.locator('[data-a="x.undone"]').count() == 1 and "弟弟" in head(a)), "重新整理後回到同一個畫面")
    b.click('[data-a="x.done"]'); c.click('[data-a="x.done"]'); check(wait_for(lambda: "進食" in head(b) or "進食" in head(b)), "都好了就一起翻開、開始進食")
    for p in ps: p.close()

    # ── 擺好的場面：進食、獵捕、看說明 ──
    ps = setup(1, bots=2); a = ps[0]; a.click("[data-a=start]"); a.wait_for_selector(".evx-hand .evx-card", timeout=9000)
    SCENE = """const T = (t) => ({ id: 'x' + Math.random(), t, f: 1 }), o = ms.order.filter(x => x !== me); r.clearTimer();
      ms.P[me].sp = [{ id: 'm1', bs: 2, pop: 3, food: 1, fat: 0, traits: [T('foraging'), T('camo'), T('fat')], hidden: [] }, { id: 'm2', bs: 4, pop: 3, food: 0, fat: 0, traits: [T('carnivore'), T('intelligence')], hidden: [] }, { id: 'm3', bs: 1, pop: 2, food: 0, fat: 0, traits: [T('omnivore')], hidden: [] }];
      ms.P[me].hand = [T('hardy'), T('pack'), T('tail')]; ms.P[me].bag = 14;
      ms.P[o[0]].sp = [{ id: 'b1', bs: 2, pop: 3, food: 2, fat: 0, traits: [T('burrowing'), T('fertile')], hidden: [] }, { id: 'b2', bs: 3, pop: 2, food: 0, fat: 0, traits: [T('cooperation')], hidden: [] }];
      ms.P[o[1]].sp = [{ id: 'c1', bs: 1, pop: 2, food: 0, fat: 0, traits: [T('climbing'), T('venom')], hidden: [] }, { id: 'c2', bs: 2, pop: 4, food: 1, fat: 0, traits: [T('herding'), T('camo'), T('hardy')], hidden: [] }, { id: 'c3', bs: 4, pop: 1, food: 0, fat: 0, traits: [T('longneck')], hidden: [] }];
      ms.foodCards = [{ pid: me, f: 5 }, { pid: o[0], f: 3 }, { pid: o[1], f: -1 }];
      ms.step = 'feed'; ms.snap = null; ms.turn = me; ms.k = (ms.order.indexOf(me) - ms.first + ms.order.length) % ms.order.length; ms.hole = 6; ms.scrap = 1; ms.round = 3;"""
    R(a, SCENE); check(wait_for(lambda: a.locator('[data-a="x.hunter"]').count() == 1), "肉食動物有獵捕按鈕"); shot(a, "05_進食"); check(wide(a) <= 0, "進食：畫面沒有左右超出")
    check("不足以分配" in a.inner_text(".evx-pond"), "寫出植物夠不夠吃")
    a.click('[data-a="x.hunter"]'); check(wait_for(lambda: a.locator(".evx-sp.target").count() >= 2), "抓得到的亮起來"); shot(a, "06_獵捕")
    tags = a.inner_text(".evx-prey"); check("體型不足" in tags, "抓不到的寫出原因"); check("棄置 1 張" in tags, "要丟牌的寫出張數")
    a.locator('.evx-sp.target[data-v$="|c1"]').click(); check(wait_for(lambda: "棄置 1 張" in head(a) and "攀爬" in head(a)), "要丟牌：最上面寫出丟幾張、繞過攀爬"); check(a.locator('[data-a="x.payGo"][disabled]').count() == 1, "還沒選牌不能確定"); shot(a, "06b_棄牌獵捕")
    a.click('[data-a="x.payCancel"]'); a.locator('.evx-sp.target[data-v$="|b2"]').click(); check(wait_for(lambda: R(a, "return ms.P[me].sp[1].food;") == 3), "獵捕成功拿到 3 塊肉"); check(R(a, "return ms.scrap;") >= 1, "留下殘骸")
    a.locator('.evx-mine .evx-trs[data-v$="|m1"]').click(); check(wait_for(lambda: "體型 2 以下" in a.inner_text(".evx-dlg")), "點特性看說明"); shot(a, "07_特性說明", False)
    a.click("#evxdx"); a.click("#evx-rules"); a.click('.evx-dlg [data-v="traits"]'); check(wait_for(lambda: a.locator(".evx-dlg h4").count() == 4), "特性一覽分四類"); shot(a, "08_特性一覽", False)
    a.click("#evxdx"); check(wait_for(lambda: a.locator(".evx-dlg").count() == 0), "按「關閉」收起面板")
    # 特性的效果看得出來：搶食 +2、分食 +1、儲糧、長頸；智力換植物要選牌、可以取消
    R(a, SCENE + "ms.P[me].sp[0].food = 0; ms.P[me].sp[0].traits = [T('foraging'), T('cooperation')]; ms.last = { text: '-', seq: ms.last.seq + 1 };"); a.wait_for_timeout(400); a.click('[data-a="x.eat"][data-v="m1"]')
    check(wait_for(lambda: "搶食 +2" in a.inner_text(".evx-mine")) and "分食 +1" in a.inner_text(".evx-mine"), "搶食、分食的效果標在物種上"); shot(a, "05b_搶食分食")
    R(a, SCENE + "ms.P[me].sp[0].food = 3; ms.P[me].sp[1].traits = [T('longneck')]; ms.P[me].sp[1].pop = 4; ms.last = { text: '-', seq: ms.last.seq + 1 };"); a.wait_for_timeout(400); a.click('[data-a="x.eat"][data-v="m1"]'); check(wait_for(lambda: "儲糧 +2" in a.inner_text(".evx-mine")), "吃飽後存起來，標出儲糧 +2")
    R(a, SCENE + "ms.P[me].sp[2].traits = [T('intelligence')]; ms.last = { text: '-', seq: ms.last.seq + 1 };"); a.wait_for_timeout(400); a.click('[data-a="x.smart"]'); check("棄置 1 張手牌" in head(a) and a.locator('[data-a="x.smartGo"][disabled]').count() == 1, "智力換植物：要先選一張手牌"); a.click('[data-a="x.payCancel"]'); check("選擇物種進食" in head(a), "智力換植物：可以取消")
    a.click('[data-a="x.smart"]'); keep = a.locator(".evx-hand .evx-card").nth(1).get_attribute("data-v"); a.locator(".evx-hand .evx-card").nth(1).click(); a.click('[data-a="x.smartGo"]'); check(wait_for(lambda: R(a, "return ms.P[me].sp[2] && ms.P[me].sp[2].food;") == 2) and not R(a, "return ms.P[me].hand.some(c => c.id === '" + keep + "');"), "智力換植物：棄置選的那張，多取得 2 份")
    R(a, SCENE); a.wait_for_timeout(300); check("旺" in a.inner_text(".evx-others") or a.locator(".evx-others .evx-pl").count() == 2, "看得到其他玩家的物種"); a.click('[data-a="x.auto"]'); check(wait_for(lambda: R(a, "return ms.round;") == 4 or "選擇 1 張手牌" in head(a), 60000), "自動餵：自己把這回合吃完")
    check(wait_for(lambda: a.locator(".evx-dlg .evx-res .evx-rs").count() == 3), "回合結算：每個人的物種怎麼了"); check("族群" in a.inner_text(".evx-dlg .evx-res") and any(w in a.inner_text(".evx-dlg .evx-res") for w in ("吃飽", "挨餓")), "回合結算：寫出吃飽、挨餓、族群變化"); shot(a, "08b_回合結算", False); a.click(".evx-dlg .sticky button")
    check(wait_for(lambda: a.locator(".evx-rep .evx-bx p").count() == 3), "下回合一開始看得到上回合的結果"); shot(a, "09_上回合結果")
    check(a.evaluate("() => { const P = MK_UI.S().party, me = MK_UI.S().me; return P.report.every(r => r.pid === me ? r.ate != null : r.ate === null); }"), "下發資料：上回合的結果不含別人吃到幾份")
    # 有天敵的提醒
    R(a, """const T = (t) => ({ id: 'y' + Math.random(), t, f: 1 }), o = ms.order.filter(x => x !== me); r.clearTimer(); ms.P[o[0]].sp = [{ id: 'q1', bs: 4, pop: 2, food: 0, fat: 0, traits: [T('carnivore')], hidden: [] }];
      ms.P[me].sp = [{ id: 'q2', bs: 1, pop: 2, food: 0, fat: 0, traits: [], hidden: [] }, { id: 'q3', bs: 1, pop: 1, food: 0, fat: 0, traits: [T('camo')], hidden: [] }];""")
    check(wait_for(lambda: a.locator(".evx-mine .evx-tag").count() == 1), "抓得到的物種才有天敵提醒"); shot(a, "10_天敵提醒")
    # 玩到結束
    R(a, "ms.lastRound = true; ms.nextLast = false; r.setTimer(200, 'p_food');"); wait_for(lambda: "強化物種" in head(a)); a.click('[data-a="x.done"]'); settled = False
    t0 = time.time()
    while time.time() - t0 < 90 and a.locator(".evx-rank").count() == 0:
        if a.locator('[data-a="x.auto"]').count() and "剩餘自動餵食" in a.inner_text(".evx-dock"): a.click('[data-a="x.auto"]')
        settled = settled or a.locator(".evx-app.s-settling .evx-res").count() == 1
        a.wait_for_timeout(300)
    check(settled, "最後一回合先停在回合結算，再換到排名")
    check(a.locator(".evx-rank .evx-pt").count() == 3 and all(w in a.inner_text(".evx-rank .evx-pt >> nth=0") for w in ("食物", "族群", "特性")), "結算寫出食物、族群、特性各幾分")
    P = a.evaluate("() => { const P = MK_UI.S().party; return P.final.rank.map(r => r.score); }"); check([int(x.split("\n")[0].replace("分", "")) for x in a.locator(".evx-rank strong").all_inner_texts()] == P, "排名和總分照引擎的結算"); shot(a, "11_結算", False)
    for p in ps: p.close()

    # ── 輪流出牌 ──
    ps = setup(2, turns=True); a, b = ps; a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".evx-hand .evx-card", timeout=9000); food(p)
    check(wait_for(lambda: ("強化物種" in head(a)) != ("強化物種" in head(b))), "輪流出牌：一次只有一個人"); t = a if "強化物種" in head(a) else b; o = b if t is a else a
    check(t.locator('[data-a="x.reset"]').count() == 0, "輪流出牌沒有全部重來"); t.locator(".evx-hand .evx-card").first.click(); nm = t.inner_text(".evx-use h3").split("\n")[0].strip(); t.locator('[data-a="x.put"]').first.click()
    check(wait_for(lambda: o.locator(".evx-others .evx-mini i.q").count() == 1) and "蓋著" in o.inner_text(".evx-others .evx-mini"), "別人蓋上的特性只看到牌背")
    h = o.evaluate("() => document.querySelector('.evx-others').innerHTML"); d = o.evaluate("() => { const P = MK_UI.S().party, x = P.order.filter(p => p !== MK_UI.S().me)[0]; return JSON.stringify(P.players[x].sp[0].hidden); }"); check(nm not in h and "evolution/img/t-" not in h and d == '[{"id":"?","t":"?"}]', "蓋著的特性：HTML、圖檔名稱、下發資料都沒有是哪一張（" + d + "）")
    t.click('[data-a="x.done"]'); check(wait_for(lambda: "強化物種" in head(o)), "換下一位")
    br.close()
print("頁面錯誤：", errs); print("失敗：", fails); sys.exit(1 if errs or fails else 0)
