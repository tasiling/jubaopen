"""瀏覽器整合測試：四款新遊戲的特殊步驟（丟牌、預報、空運、獵捕、識破）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
import fshelp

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
    def setup(mode, n, bots=0, roles=0):
        urllib.request.urlopen(BASE + "/_reset")
        names = ("全零", "弟弟", "妹妹")[:n]
        ps = [page() for _ in names]
        a = ps[0]
        a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.fill("#name", names[0]); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]):
            p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == n)
        if bots: a.click("[data-a=setBots][data-v=\"%d\"]" % bots); a.wait_for_timeout(400)
        if roles: a.click("[data-a=setRoles][data-v=\"%d\"]" % roles); a.wait_for_timeout(400)
        a.click("[data-a=start]")
        return ps
    def head(p):
        for q in (".tb-say", ".stage .head"):
            if p.locator(q).count(): return p.inner_text(q)
        return ""
    def close(ps):
        for p in ps: p.close()

    # ── 禁制之島：手牌超過 5 張要丟牌 ──
    ps = setup("island", 1, roles=2); a = ps[0]
    a.wait_for_selector(".fi-island", timeout=8000)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, R = ms.roles[ms.turn];
      R.hand = ['earth','earth','wind','wind','fire','ocean'].map((k, i) => ({ id: 'z' + i, k }));
      ms.step = 'discard'; ms.need = R.i; ms.resume = 'flood'; })""")
    check(wait_for(lambda: "手牌超過 5 張" in head(a)), "禁制之島：手牌太多時提示丟牌")
    a.locator(".fi-role [data-a=\"x.discard\"]").first.click()
    check(wait_for(lambda: "手牌超過" not in head(a)), "禁制之島：丟掉一張後繼續")
    # 沙包：點手上的沙包，再點淹水的地
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms; ms.step = 'act'; ms.need = null; ms.roles[0].hand.push({ id: 'sb1', k: 'sand' }); })""")
    a.wait_for_timeout(300)
    nflood = a.locator(".fi-tile.st-flood").count()
    a.locator("[data-a=\"x.special\"][data-v$=\":sand\"]").first.click()
    check(wait_for(lambda: a.locator("button.fi-tile.hot").count() == nflood), "禁制之島：用沙包時，淹水的地都亮起來")
    a.locator("button.fi-tile.hot").first.click()
    check(wait_for(lambda: a.locator(".fi-tile.st-flood").count() == nflood - 1), "禁制之島：沙包補強了一塊地")
    close(ps)

    # ── 瘟疫危機：預報、空運 ──
    ps = setup("pandemic", 1, roles=2); a = ps[0]
    a.wait_for_selector(".pd-svg", timeout=8000)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, R = ms.roles[ms.turn];
      R.hand.push({ id: 'fc1', t: 'event', c: 'forecast' }, { id: 'al1', t: 'event', c: 'airlift' }); })""")
    a.wait_for_timeout(300)
    a.locator("[data-a=\"x.ev\"][data-v$=\":forecast\"]").first.click()
    check(wait_for(lambda: "預報" in head(a) and a.locator("[data-a=\"x.fc\"]").count() == 6), "瘟疫危機：預報顯示 6 張感染牌")
    for i in range(6): a.locator("[data-a=\"x.fc\"]").first.click(); a.wait_for_timeout(80)
    a.click("[data-a=\"x.fcGo\"]")
    check(wait_for(lambda: "還有 4 個行動" in head(a)), "瘟疫危機：排好預報後回到行動")
    a.locator("[data-a=\"x.ev\"][data-v$=\":airlift\"]").first.click()
    a.locator("[data-a=\"x.evRole\"]").nth(1).click()
    a.locator(".pd-c[data-v=tokyo]").click()
    a.click("[data-a=\"x.evGo\"]")
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.roles[1].pos)") == "tokyo"), "瘟疫危機：空運把隊友送到東京")
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, R = ms.roles[ms.turn];
      for (let i = 0; i < 6; i++) R.hand.push({ id: 'x' + i, t: 'city', c: 'paris' });
      ms.step = 'discard'; ms.need = R.i; ms.resume = 'act'; })""")
    check(wait_for(lambda: "手牌超過 7 張" in head(a)), "瘟疫危機：手牌太多時提示丟牌")
    while "手牌超過" in head(a):
        a.locator("[data-a=\"x.disc\"]").first.click(); a.wait_for_timeout(300)
    check("行動" in head(a), "瘟疫危機：丟完牌繼續行動")
    close(ps)

    # ── 演化論：肉食動物獵捕 ──
    ps = setup("evolution", 1, bots=1); a = ps[0]
    a.wait_for_selector(".ev-hand .ev-card", timeout=8000)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id, bot = ms.order.filter(x => x !== me)[0];
      r.clearTimer();
      ms.P[me].sp = [{ id: 'm1', bs: 3, pop: 2, food: 0, fat: 0, traits: [{ id: 'tc', t: 'carnivore', f: 0 }], hidden: [] }];
      ms.P[bot].sp = [{ id: 'b1', bs: 1, pop: 2, food: 0, fat: 0, traits: [], hidden: [] }];
      ms.step = 'feed'; ms.turn = me; ms.k = (ms.order.indexOf(me) - ms.first + ms.order.length) % ms.order.length; ms.hole = 0; })""")
    check(wait_for(lambda: a.locator("[data-a=\"x.hunter\"]").count() == 1), "演化論：肉食動物有獵捕按鈕")
    a.click("[data-a=\"x.hunter\"]")
    check(wait_for(lambda: a.locator(".ev-sp.target[data-a=\"x.hunt\"]").count() >= 1), "演化論：可以攻擊的物種亮起來")
    a.locator(".ev-sp.target[data-a=\"x.hunt\"]").first.click(position={"x": 60, "y": 45})
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].sp[0].food)") >= 1), "演化論：獵捕成功拿到肉")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_evolution_hunt.png", full_page=True)
    close(ps)

    # ── 演化論：智力丟牌繞過防禦 ──
    ps = setup("evolution", 1, bots=1); a = ps[0]
    a.wait_for_selector(".ev-hand .ev-card", timeout=8000)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id, bot = ms.order.filter(x => x !== me)[0];
      r.clearTimer();
      ms.P[me].sp = [{ id: 'm1', bs: 3, pop: 3, food: 0, fat: 0, traits: [{ id: 'tc', t: 'carnivore', f: 0 }, { id: 'ti', t: 'intelligence', f: 0 }], hidden: [] }];
      ms.P[me].hand = [{ id: 'k1', t: 'fat', f: 2 }, { id: 'k2', t: 'venom', f: 1 }];
      ms.P[bot].sp = [{ id: 'b1', bs: 2, pop: 2, food: 0, fat: 0, traits: [{ id: 'ts', t: 'shell', f: 0 }], hidden: [] }];
      ms.step = 'feed'; ms.turn = me; ms.k = (ms.order.indexOf(me) - ms.first + ms.order.length) % ms.order.length; ms.hole = 0; })""")
    check(wait_for(lambda: a.locator("[data-a=\"x.hunter\"]").count() == 1), "演化論：有智力的肉食動物可以獵捕")
    a.click("[data-a=\"x.hunter\"]")
    check(wait_for(lambda: "棄置 1 張" in a.inner_text(".ev-others")), "演化論：有硬殼的目標標出要丟幾張牌")
    a.locator(".ev-sp.target[data-a=\"x.hunt\"]").first.click(position={"x": 60, "y": 45})
    check(wait_for(lambda: "棄置 1 張" in head(a) and "硬殼" in head(a)), "演化論：最上面寫出要丟幾張、繞過硬殼")
    check(a.locator("[data-a=\"x.payGo\"][disabled]").count() == 1, "演化論：還沒選牌時不能確定")
    a.locator(".ev-hand [data-v=k2]").click()
    a.click("[data-a=\"x.payGo\"]")
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].sp[0].food)") == 2), "演化論：丟牌後獵捕成功，拿到 2 塊肉")
    check(a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].hand.map(c => c.id).join())") == "k1", "演化論：丟掉的是自己選的那張")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_evolution_smart.png", full_page=True)
    close(ps)

    # ── 風聲：試探、識破 ──
    ps = setup("fengsheng", 2, bots=1); a, b = ps
    fshelp.to_pick(ps); fshelp.pick(ps)
    a.wait_for_selector(".fs-seat", timeout=8000)
    for p in ps:
        if wait_for(lambda: p.locator("[data-a=\"x.introOk\"]").count() > 0, 4000): p.click("[data-a=\"x.introOk\"]")
    me_a = a.evaluate("() => MK_TEST_ROOM((r) => r.players[0].id)"); me_b = a.evaluate("() => MK_TEST_ROOM((r) => r.players[1].id)")
    a.evaluate("""([pa, pb]) => MK_TEST_ROOM((r, M) => { const ms = r.ms;
      M.fengsheng.startTurn(r, pa);
      ms.hand[pa].push({ id: 'pz', f: 'probe', c: 'R', m: 'mi', pe: 'dxx' });
      ms.hand[pb] = ms.hand[pb].filter((c) => c.f !== 'deny'); ms.hand[pb].push({ id: 'dz', f: 'deny', c: 'B', m: 'zhi' }); })  // 只有一張識破：直接打""", [me_a, me_b])
    check(wait_for(lambda: "作為情報傳出" in head(a)), "風聲：輪到全零")
    a.locator(".fs-hand [data-v=pz]").click()
    a.click("[data-a=\"x.play1\"][data-v=probe]")
    check(wait_for(lambda: a.locator("button.fs-seat.can").count() >= 1), "風聲：試探要選目標，座位會亮起來")
    a.locator("button.fs-seat.can").filter(has_text="弟弟").click()
    check(wait_for(lambda: b.locator("[data-a=\"x.denyQuick\"]").count() == 1, 4000), "風聲：弟弟看到可以打【識破】")
    b.click("[data-a=\"x.denyQuick\"]")
    check(wait_for(lambda: "已被識破" in head(a), 3000), "風聲：大家看到試探被識破")
    check(wait_for(lambda: "作為情報傳出" in head(a), 26000), "風聲：識破後回到出牌")
    a.locator(".fs-hand .fs-card").first.click()
    if a.locator("[data-a=\"x.sendGo\"]").count(): a.click("[data-a=\"x.sendGo\"]")
    else:
        a.click("[data-a=\"x.sendZhi\"]"); a.locator("button.fs-seat.can").first.click()
    check(wait_for(lambda: a.locator(".fs-flow").count() == 1), "風聲：傳出情報")
    close(ps)
    br.close()

errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
