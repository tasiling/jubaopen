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
        for q in (".tb-say", ".evx-now", ".isx-now", ".stage .head"):
            if p.locator(q).count(): return p.inner_text(q)
        return ""
    def close(ps):
        for p in ps: p.close()

    # ── 禁制之島：手牌超過 5 張要丟牌 ──
    ps = setup("island", 1, roles=2); a = ps[0]
    a.wait_for_selector(".isx-gr", timeout=8000)
    def skip(p):
        if wait_for(lambda: p.locator("[data-a=\"x.skip\"]").count() == 1, 3000): p.click("[data-a=\"x.skip\"]")
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, R = ms.roles[ms.turn];
      R.hand = ['earth','earth','wind','wind','fire','ocean'].map((k, i) => ({ id: 'z' + i, k }));
      ms.step = 'discard'; ms.need = R.i; ms.resume = 'flood'; })""")
    check(wait_for(lambda: "手牌超過 5 張" in head(a)), "禁制之島：手牌太多時提示丟牌")
    check(a.locator("[data-a=\"x.discard\"][disabled]").count() == 1, "禁制之島：還沒選牌時不能棄置")
    a.locator(".isx-ex.turn [data-a=\"x.pick\"]").first.click(); a.click("[data-a=\"x.discard\"]")
    check(wait_for(lambda: "手牌超過" not in head(a)), "禁制之島：丟掉一張後繼續")
    skip(a)
    # 沙包：點手上的沙包，再點淹水的地
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms; ms.step = 'act'; ms.need = null; ms.queue = []; ms.roles[0].hand = [{ id: 'sb1', k: 'sand' }]; })""")
    check(wait_for(lambda: a.locator("[data-a=\"x.special\"][data-v$=\":sand\"]").count() >= 1), "禁制之島：手上的沙包可以用")
    nflood = a.locator(".isx-t.st-flood").count()
    a.locator("[data-a=\"x.special\"][data-v$=\":sand\"]").first.click()
    check(wait_for(lambda: a.locator("button.isx-t.hot").count() == nflood), "禁制之島：用沙包時，淹水的地都亮起來")
    a.locator("button.isx-t.hot").first.click()
    check(wait_for(lambda: a.locator(".isx-t.st-flood").count() == nflood - 1), "禁制之島：沙包補強了一塊地")

    # ── 禁制之島：每位探險家的能力、特殊卡、淹水、游泳、勝敗、重新整理 ──
    # 島照 FI_TILES 的順序排好（下面用到的座標都是這個排法）：
    #         降落場 月          y0
    #     日 細語 呼嘯 餘燼      y1
    # 陰影 珊瑚 潮汐 青銅 紅銅 黃金  y2
    # 鋼鐵 白銀 橋 懸崖 森林 沙丘    y3
    #     潟湖 沼澤 天文 幻影    y4
    #         暮色 瞭望          y5
    K = "landing moon sun whisper howl ember shadow coral tidal bronze copper gold iron silver bridge cliff forest dunes lagoon marsh observ phantom hollow tower".split()
    ISLE = """const K = '%s'.split(' '), T = k => K.indexOf(k), by = {}; ms.tiles.forEach(t => { by[t.k] = t; });
      const xy = ms.tiles.map(t => [t.x, t.y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); ms.tiles = K.map((k, i) => ({ k, n: by[k].n, t: by[k].t, x: xy[i][0], y: xy[i][1], st: 'dry' }));
      const st = (s, ...L) => L.forEach(k => { ms.tiles[T(k)].st = s; }), me = r.players[0].id; let n = 0; const H = s => s.split(' ').filter(Boolean).map(k => ({ id: 'e' + (window.__n = (window.__n || 0) + 1), k }));
      const set = (...L) => { ms.roles = L.map((x, i) => ({ i, r: x[0], owner: x[3] || me, pos: T(x[1]), hand: H(x[2] || ''), flew: false })); };
      ms.flood = K.map((k, i) => i); ms.floodDis = []; ms.flooded = []; ms.wave = null; ms.draw = null; ms.deck = H('earth wind fire ocean earth wind'); ms.discard = []; ms.captured = {}; ms.water = 2; ms.turn = 0; ms.left = 3; ms.step = 'act'; ms.need = null; ms.queue = []; ms.resume = null; r.setTimer(240000, 'p_turn');
      const deck = (...k) => { ms.deck = H('earth wind ocean').concat(H(k.reverse().join(' '))); }, flood = (...k) => { ms.floodDis = []; ms.flood = [T('gold'), T('copper'), T('silver')].concat(k.reverse().map(T)); };
    """ % " ".join(K)
    def lay(js, p=None):
        p = p or a
        p.evaluate("() => MK_VIEWS.island.reset()"); p.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms; " + ISLE + js + " })"); p.wait_for_timeout(250)
    def hot(p=None): return sorted((p or a).evaluate("() => [...document.querySelectorAll('.isx-t.hot')].map(t => t.dataset.k)"))
    def ms(js, p=None): return (p or a).evaluate("() => MK_TEST_ROOM((r) => { const ms = r.ms, k = R => ms.tiles[R.pos].k; return " + js + "; })")
    def same(L, s): return sorted(L) == sorted(s.split())
    def tile(k, p=None): (p or a).click(".isx-t[data-k=%s]" % k)
    def mode(k): a.click("[data-a=\"x.mode\"][data-v=%s]" % k); a.wait_for_timeout(80)
    # 移動
    lay("set(['messenger', 'cliff'], ['engineer', 'moon']);"); mode("move")
    check(same(hot(), "bronze bridge forest observ"), "禁制之島：一般角色只能走上下左右（%s）" % hot())
    lay("set(['explorer', 'cliff'], ['engineer', 'moon']);"); mode("move")
    check(same(hot(), "bronze bridge forest observ tidal copper marsh phantom"), "禁制之島：探險家可以斜走")
    tile("phantom"); check(wait_for(lambda: ms("k(ms.roles[0]) + ms.left") == "phantom2"), "禁制之島：探險家斜走一格，用 1 個行動")
    lay("set(['pilot', 'cliff'], ['engineer', 'moon']);"); check("本回合還能飛行一次" in a.inner_text(".isx-ex.turn"), "禁制之島：寫出飛行員這回合還沒飛過"); mode("move")
    check(len(hot()) == 23, "禁制之島：飛行員可以飛到任何地方"); tile("tower")
    check(wait_for(lambda: ms("k(ms.roles[0]) + ms.left + ms.roles[0].flew") == "tower2true"), "禁制之島：飛行員飛到瞭望塔")
    check(wait_for(lambda: "本回合已飛行" in a.inner_text(".isx-ex.turn")), "禁制之島：寫出飛行員這回合飛過了"); mode("move")
    check(same(hot(), "hollow observ"), "禁制之島：飛過之後只能走旁邊（%s）" % hot())
    lay("set(['diver', 'iron'], ['engineer', 'moon']); st('sunk', 'silver'); st('flood', 'bridge');"); mode("move")
    check(same(hot(), "shadow bridge coral lagoon tidal marsh cliff"), "禁制之島：潛水員可以穿過淹水和沉沒的地（%s）" % hot()); tile("cliff")
    check(wait_for(lambda: ms("k(ms.roles[0]) + ms.left") == "cliff2"), "禁制之島：潛水員一個行動游到懸崖")
    lay("set(['navigator', 'moon'], ['engineer', 'cliff'], ['diver', 'iron']);"); mode("nav"); a.click("[data-a=\"x.navRole\"][data-v=\"1\"]"); a.wait_for_timeout(100)
    check(same(hot(), "bronze bridge forest observ howl tidal copper silver marsh dunes phantom tower"), "禁制之島：領航員帶隊友，2 格以內的地亮起來（%s）" % hot()); tile("silver")
    check(wait_for(lambda: ms("k(ms.roles[1]) + ms.left") == "silver2"), "禁制之島：領航員帶工程師走 2 格")
    # 補強
    lay("set(['messenger', 'cliff'], ['engineer', 'moon']); st('flood', 'cliff', 'bridge', 'phantom', 'landing');"); mode("shore")
    check(same(hot(), "cliff bridge"), "禁制之島：可以補強腳下和旁邊淹水的地"); tile("bridge")
    check(wait_for(lambda: ms("ms.tiles[14].st + ms.left") == "dry2"), "禁制之島：補強一塊，用 1 個行動")
    lay("set(['engineer', 'cliff'], ['diver', 'moon']); st('flood', 'cliff', 'bridge', 'forest');"); mode("shore"); tile("cliff"); tile("bridge"); a.wait_for_timeout(80)
    check(a.locator(".isx-t.pick").count() == 2, "禁制之島：工程師可以選兩塊"); a.click("[data-a=\"x.shoreGo\"]")
    check(wait_for(lambda: ms("[ms.tiles[15].st, ms.tiles[14].st, ms.tiles[16].st, ms.left].join()") == "dry,dry,flood,2"), "禁制之島：工程師一個行動補強兩塊")
    lay("set(['explorer', 'cliff'], ['diver', 'moon']); st('flood', 'phantom');"); mode("shore"); check(same(hot(), "phantom"), "禁制之島：探險家可以斜著補強")
    # 交寶物卡
    lay("set(['engineer', 'cliff', 'earth heli'], ['diver', 'cliff'], ['pilot', 'moon']);"); mode("give"); a.locator(".isx-ex.turn [data-a=\"x.pick\"]").first.click(); a.wait_for_timeout(80)
    check(a.locator(".isx-ex.turn [data-a=\"x.pick\"]").count() == 1 and a.locator("[data-a=\"x.giveTo\"]").count() == 1, "禁制之島：只能交寶物卡、只能交給同一塊地上的隊友"); a.click("[data-a=\"x.giveTo\"]")
    check(wait_for(lambda: ms("ms.roles[1].hand.map(c => c.k).join() + ms.roles[0].hand.length + ms.left") == "earth12"), "禁制之島：寶物卡交給隊友")
    lay("set(['messenger', 'cliff', 'fire'], ['diver', 'iron'], ['pilot', 'moon']);"); mode("give"); a.locator(".isx-ex.turn [data-a=\"x.pick\"]").first.click(); a.wait_for_timeout(80)
    check(a.locator("[data-a=\"x.giveTo\"]").count() == 2, "禁制之島：信差可以交給任何位置的隊友"); a.click("[data-a=\"x.giveTo\"][data-v=\"2\"]")
    check(wait_for(lambda: ms("ms.roles[2].hand.map(c => c.k).join()") == "fire"), "禁制之島：信差把卡交給遠方的隊友")
    lay("set(['engineer', 'cliff', 'earth'], ['diver', 'moon']);"); mode("give"); check("須與隊友站在同一塊地上才能交牌" in head(a), "禁制之島：不能交牌時寫出原因")
    # 取得寶物
    lay("set(['engineer', 'moon', 'earth earth earth'], ['diver', 'cliff']);"); a.click("#isx-mode-capture", force=True); check(wait_for(lambda: "須持有 4 張「大地之石」卡" in a.inner_text("#toast")), "禁制之島：不能取得寶物時寫出原因")
    lay("set(['engineer', 'moon', 'earth earth earth earth'], ['diver', 'cliff']);"); a.click("[data-a=\"x.capture\"]")
    check(wait_for(lambda: a.locator(".isx-trs .got").count() == 1 and ms("ms.roles[0].hand.length + ':' + ms.left") == "0:2"), "禁制之島：在月之神殿交出 4 張，取得大地之石")
    check(a.locator(".isx-gn").count() == 1 and "大地之石" in a.inner_text(".isx-gn") and a.locator(".isx-gc i").count() == 4 and "取得了「大地之石」" in head(a) and "已取得 1／4 件寶物" in head(a), "禁制之島：取得寶物時，畫面放大寶物和交出的 4 張卡"); a.click("[data-a=\"x.skip\"]")
    check(wait_for(lambda: a.locator(".isx-gn").count() == 0 and "還有 2 個行動" in head(a)), "禁制之島：看完或跳過後繼續行動")
    check(a.locator(".isx-tb.got").count() == 2, "禁制之島：取得後，兩座神殿的寶物圖示變暗")
    # 直升機
    lay("set(['engineer', 'cliff', 'heli'], ['diver', 'cliff'], ['pilot', 'moon']);"); a.locator("[data-a=\"x.special\"][data-v$=\":heli\"]").first.click(); a.click("[data-a=\"x.heliWho\"][data-v=\"0\"]"); a.wait_for_timeout(80)
    check(a.locator("[data-a=\"x.heliWho\"][data-v=\"2\"][disabled]").count() == 1, "禁制之島：不在同一塊地上的人不能一起載"); a.click("[data-a=\"x.heliWho\"][data-v=\"1\"]"); a.wait_for_timeout(80)
    check(len(hot()) == 23, "禁制之島：直升機可以降落在任何地方"); tile("tower")
    check(wait_for(lambda: ms("[k(ms.roles[0]), k(ms.roles[1]), k(ms.roles[2]), ms.left, ms.roles[0].hand.length].join()") == "tower,tower,moon,3,0"), "禁制之島：直升機載兩個人，不算行動")
    # 抽卡、水位上升、淹水、沉沒
    lay("set(['engineer', 'cliff'], ['diver', 'moon']); st('flood', 'bridge'); deck('rise', 'fire'); flood('bridge', 'forest', 'iron');"); a.click("[data-a=\"x.end\"]")
    a.wait_for_selector(".isx-fx.k-draw", timeout=5000); check(a.locator(".isx-bc").count() == 2, "禁制之島：抽 2 張寶物卡，一張一張翻開")
    a.wait_for_selector(".isx-ri", timeout=6000); check(a.inner_text(".isx-ri p").split() == ["2", "3"], "禁制之島：抽到水位上升，水位 2 → 3")
    a.wait_for_selector(".isx-fc", timeout=6000)
    seq = []; t0 = time.time()
    while time.time() - t0 < 6 and len(seq) < 3:
        x = a.evaluate("() => { const e = document.querySelector('.isx-t.fx'), t = k => document.querySelector('.isx-t[data-k=' + k + ']').className.match(/st-(\\w+)/)[1]; return e ? [e.dataset.k, e.querySelector('.isx-co').textContent, ['bridge', 'forest', 'iron'].map(t).join()] : null; }")
        if x and (not seq or seq[-1] != x): seq.append(x)
        time.sleep(.05)
    check(seq == [["bridge", "沉沒", "sunk,dry,dry"], ["forest", "淹水", "sunk,flood,dry"], ["iron", "淹水", "sunk,flood,flood"]], "禁制之島：淹水卡一張一張翻開，地塊依序沉沒、淹水（%s）" % seq)
    check(wait_for(lambda: a.locator("[data-a=\"x.skip\"]").count() == 0 and "潛水員" in head(a)), "禁制之島：翻完自動輪到下一個角色")
    check(a.locator(".isx-t.just").count() == 3 and "最近淹水的地" in a.inner_text(".isx-rc"), "禁制之島：標出剛淹水和剛沉沒的地")
    check(a.locator(".isx-t[data-k=bridge] .isx-ti").count() == 0, "禁制之島：沉沒的地消失，只剩海面")
    # 腳下沉沒要游泳
    lay("set(['engineer', 'cliff'], ['messenger', 'bridge']); st('flood', 'bridge'); deck('wind', 'fire'); flood('bridge', 'iron');"); a.click("[data-a=\"x.end\"]"); skip(a)
    check(wait_for(lambda: "請點選一塊地游過去" in head(a)) and same(hot(), "tidal silver cliff marsh"), "禁制之島：腳下的地沉沒，旁邊的地亮起來（%s）" % hot())
    sec = int(a.inner_text(".isx-ck b")); check(80 <= sec <= 90, "禁制之島：游泳倒數 90 秒（%d）" % sec)
    a.reload(); check(wait_for(lambda: "請點選一塊地游過去" in head(a) and a.locator(".isx-t.hot").count() == 4, 15000), "禁制之島：游泳時重新整理，回到同一個畫面"); tile("marsh")
    check(wait_for(lambda: ms("k(ms.roles[1]) + ms.step") == "marshact"), "禁制之島：游到迷霧沼澤，遊戲繼續")
    # 重新整理：行動中、棄牌中
    lay("set(['engineer', 'cliff', 'earth'], ['diver', 'moon']); ms.left = 2;"); a.reload(); check(wait_for(lambda: "還有 2 個行動" in head(a) and a.locator("[data-a=\"x.end\"]").count() == 1, 15000), "禁制之島：行動中重新整理，回到同一個畫面")
    sec = int(a.inner_text(".isx-ck b")); check(200 < sec <= 240, "禁制之島：行動倒數 240 秒（%d）" % sec)
    lay("set(['engineer', 'cliff', 'earth wind fire ocean'], ['diver', 'moon']); deck('heli', 'wind'); flood('forest', 'iron');"); a.click("[data-a=\"x.end\"]"); skip(a)
    check(wait_for(lambda: "手牌超過 5 張" in head(a)), "禁制之島：抽到第 6 張要棄牌"); sec = int(a.inner_text(".isx-ck b")); check(80 <= sec <= 90, "禁制之島：棄牌倒數 90 秒（%d）" % sec)
    a.reload(); check(wait_for(lambda: "手牌超過 5 張" in head(a) and a.locator(".isx-ex.turn [data-a=\"x.pick\"]").count() == 6, 15000), "禁制之島：棄牌中重新整理，回到同一個畫面")
    a.click(".isx-ex.turn .isx-c.k-heli"); a.locator("[data-a=\"x.special\"]").last.click(); a.click("[data-a=\"x.heliWho\"][data-v=\"0\"]"); a.click(".isx-ex.turn .isx-c.k-fire"); a.wait_for_timeout(80)
    check(a.locator("button.isx-t.hot").count() == 0 and "棄置「火之水晶」" in a.inner_text("[data-a=\"x.discard\"]"), "禁制之島：選了直升機又改點別張牌，回到棄牌，不會送出錯的牌")
    a.click(".isx-ex.turn .isx-c.k-heli"); a.locator("[data-a=\"x.special\"]").last.click(); a.click("[data-a=\"x.heliWho\"][data-v=\"0\"]"); a.wait_for_timeout(80); tile("tower"); skip(a)
    check(wait_for(lambda: ms("k(ms.roles[0]) + ms.roles[0].hand.length + ms.step") == "tower5act"), "禁制之島：棄牌時改用直升機，手牌剩 5 張，遊戲繼續")
    # 勝利
    lay("set(['engineer', 'landing', 'heli'], ['diver', 'landing']); ms.captured = { earth: true, wind: true, fire: true };"); check(a.locator("[data-a=\"x.win\"]").count() == 0, "禁制之島：還沒拿到全部寶物，沒有離開的按鈕")
    lay("set(['engineer', 'landing', 'heli'], ['diver', 'landing']); ms.captured = { earth: true, wind: true, fire: true, ocean: true };"); a.click("[data-a=\"x.win\"]")
    check(wait_for(lambda: a.locator(".isx-end.win").count() == 1, 15000) and "成功逃離" in a.inner_text(".isx-er") and a.locator(".isx-et .got").count() == 4, "禁制之島：四件寶物、全員在降落場、用直升機，勝利")
    a.reload(); check(wait_for(lambda: a.locator(".isx-end.win").count() == 1, 15000), "禁制之島：結束後重新整理，還是結果畫面")
    # 各種失敗
    for js, why, label in (("deck('fire', 'wind'); st('flood', 'landing'); flood('landing', 'iron');", "愚人降落場沉沒", "降落場沉沒"),
                           ("deck('fire', 'wind'); st('sunk', 'ember'); st('flood', 'shadow'); flood('shadow', 'iron');", "「火之水晶」的兩座神殿都已沉沒", "兩座神殿都沉沒"),
                           ("ms.water = 9; deck('rise', 'wind');", "水位漲到頂點", "水位到骷髏"),
                           ("deck('fire', 'wind'); st('sunk', 'bronze', 'bridge', 'observ'); st('flood', 'cliff', 'forest'); flood('cliff', 'forest');", "沒有可游往的地方", "無處可游")):
        a.click("[data-a=again]"); a.wait_for_selector(".isx-gr", timeout=15000)
        lay("set(['engineer', 'cliff'], ['diver', 'moon']); " + js); a.click("[data-a=\"x.end\"]")
        check(wait_for(lambda: a.locator(".isx-end.lose").count() == 1, 25000) and why in a.inner_text(".isx-wy") and "探險失敗" in a.inner_text(".isx-er"), "禁制之島：%s就失敗，寫出原因" % label)
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_island_lose.png")
    close(ps)

    # ── 禁制之島：兩個人玩（別人的回合、特殊卡、保密、頭像） ──
    ps = setup("island", 2, roles=4); a, b = ps
    for p in ps: p.wait_for_selector(".isx-gr", timeout=8000)
    fa, fb = [p.evaluate("() => { const o = {}; document.querySelectorAll('.isx-ow').forEach(e => { const n = e.querySelector('b').textContent; o[n] = e.querySelector('.isx-f').dataset.face; }); return o; }") for p in ps]
    check(fa["你"] == fb["全零"] and fa["弟弟"] == fb["你"] and fa["你"] != fa["弟弟"], "禁制之島：兩邊看到同一個人是同一張臉，不重複（%s %s）" % (fa, fb))
    a.evaluate("() => MK_VIEWS.island.reset()")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms; " + ISLE + " const B = r.players[1].id; set(['engineer', 'cliff', 'earth'], ['diver', 'moon', 'sand', B], ['pilot', 'gold', 'fire'], ['messenger', 'cliff', 'heli', B]); st('flood', 'cliff', 'iron'); })")
    check(wait_for(lambda: "輪到 全零 的工程師" in head(b)) and b.locator("[data-a=\"x.mode\"]").count() == 0, "禁制之島：隊友看到輪到誰，沒有行動按鈕")
    check(b.locator(".isx-ex .isx-c, .isx-ro .isx-mi img").count() > 0 and a.evaluate("MK_UI.S().party.roles[1].hand.length") == 1, "禁制之島：大家看得到所有角色的手牌")
    b.locator(".isx-dk [data-a=\"x.special\"][data-v$=\":sand\"]").click(); b.wait_for_timeout(80); check(same(hot(b), "cliff iron"), "禁制之島：別人的回合也能用沙包"); tile("iron", b)
    check(wait_for(lambda: ms("ms.tiles[12].st + ms.left") == "dry3"), "禁制之島：別人的回合用沙包補強，不算行動")
    b.locator(".isx-dk [data-a=\"x.special\"][data-v$=\":heli\"]").click(); a.click("[data-a=\"x.mode\"][data-v=shore]"); a.wait_for_timeout(100); tile("cliff"); a.click("[data-a=\"x.shoreGo\"]"); wait_for(lambda: ms("ms.left") == 2)
    check(wait_for(lambda: b.locator("[data-a=\"x.heliWho\"]").count() == 4), "禁制之島：選直升機的時候隊友行動了，選到一半的不會被清掉")
    b.click("[data-a=\"x.heliWho\"][data-v=\"3\"]"); b.wait_for_timeout(80); tile("tower", b); check(wait_for(lambda: ms("k(ms.roles[3])") == "tower"), "禁制之島：別人的回合也能用直升機")
    leak = b.evaluate("() => { const P = MK_UI.S().party, s = JSON.stringify(MK_UI.S()); return [Object.keys(P).filter(k => /deck|flood|discard|pile/i.test(k)).join(), typeof P.deckN, typeof P.floodN, /\"(deck|flood|floodDis|discard)\":\\[/.test(s.replace('\"deck\":[]', ''))]; }")
    check(leak == ["deckN,floodN,flooded", "number", "number", False], "禁制之島：兩個牌堆只收到張數，沒有順序（%s）" % leak)
    html = b.evaluate("() => document.getElementById('app').innerHTML"); check(all(x not in html for x in ("floodDis", "\"deck\"")), "禁制之島：畫面的 HTML 裡沒有牌堆內容")
    b.reload(); check(wait_for(lambda: "輪到 全零 的工程師" in head(b), 15000), "禁制之島：等別人時重新整理，回到同一個畫面")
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
    a.wait_for_selector(".evx-hand .evx-card", timeout=8000)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id, bot = ms.order.filter(x => x !== me)[0];
      r.clearTimer();
      ms.P[me].sp = [{ id: 'm1', bs: 3, pop: 2, food: 0, fat: 0, traits: [{ id: 'tc', t: 'carnivore', f: 0 }], hidden: [] }];
      ms.P[bot].sp = [{ id: 'b1', bs: 1, pop: 2, food: 0, fat: 0, traits: [], hidden: [] }];
      ms.step = 'feed'; ms.turn = me; ms.k = (ms.order.indexOf(me) - ms.first + ms.order.length) % ms.order.length; ms.hole = 0; })""")
    check(wait_for(lambda: a.locator("[data-a=\"x.hunter\"]").count() == 1), "演化論：肉食動物有獵捕按鈕")
    a.click("[data-a=\"x.hunter\"]")
    check(wait_for(lambda: a.locator(".evx-sp.target[data-a=\"x.hunt\"]").count() >= 1), "演化論：可以攻擊的物種亮起來")
    a.locator(".evx-sp.target[data-a=\"x.hunt\"]").first.click()
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.P[r.players[0].id].sp[0].food)") >= 1), "演化論：獵捕成功拿到肉")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_evolution_hunt.png", full_page=True)
    close(ps)

    # ── 演化論：智力丟牌繞過防禦 ──
    ps = setup("evolution", 1, bots=1); a = ps[0]
    a.wait_for_selector(".evx-hand .evx-card", timeout=8000)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id, bot = ms.order.filter(x => x !== me)[0];
      r.clearTimer();
      ms.P[me].sp = [{ id: 'm1', bs: 3, pop: 3, food: 0, fat: 0, traits: [{ id: 'tc', t: 'carnivore', f: 0 }, { id: 'ti', t: 'intelligence', f: 0 }], hidden: [] }];
      ms.P[me].hand = [{ id: 'k1', t: 'fat', f: 2 }, { id: 'k2', t: 'venom', f: 1 }];
      ms.P[bot].sp = [{ id: 'b1', bs: 2, pop: 2, food: 0, fat: 0, traits: [{ id: 'ts', t: 'shell', f: 0 }], hidden: [] }];
      ms.step = 'feed'; ms.turn = me; ms.k = (ms.order.indexOf(me) - ms.first + ms.order.length) % ms.order.length; ms.hole = 0; })""")
    check(wait_for(lambda: a.locator("[data-a=\"x.hunter\"]").count() == 1), "演化論：有智力的肉食動物可以獵捕")
    a.click("[data-a=\"x.hunter\"]")
    check(wait_for(lambda: "棄置 1 張" in a.inner_text(".evx-prey")), "演化論：有硬殼的目標標出要丟幾張牌")
    a.locator(".evx-sp.target[data-a=\"x.hunt\"]").first.click()
    check(wait_for(lambda: "棄置 1 張" in head(a) and "硬殼" in head(a)), "演化論：最上面寫出要丟幾張、繞過硬殼")
    check(a.locator("[data-a=\"x.payGo\"][disabled]").count() == 1, "演化論：還沒選牌時不能確定")
    a.locator(".evx-hand [data-v=k2]").click()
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
