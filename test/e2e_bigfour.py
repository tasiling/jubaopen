"""瀏覽器整合測試：禁制之島、瘟疫危機、演化論、風聲。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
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
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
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
        names = ("全零", "弟弟", "妹妹", "表哥")[:n]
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
    def close(ps):
        for p in ps: p.close()
    def head(p):
        for q in (".tb-say", ".evx-now", ".isx-now", ".pdx-now", ".stage .head"):
            if p.locator(q).count(): return p.inner_text(q)
        return ""

    # ── 禁制之島 ──
    ps = setup("island", 1, roles=3); a = ps[0]
    a.wait_for_selector(".isx-gr", timeout=8000)
    check(a.locator(".isx-t").count() == 24, "禁制之島：島上有 24 塊地")
    check(a.locator(".isx-ex").count() + a.locator(".isx-ro").count() == 3, "禁制之島：一個人可以操作 3 個角色")
    check(a.locator(".isx-t.st-flood").count() == 6, "禁制之島：開局有 6 塊地淹水")
    rows = a.evaluate("() => { const n = {}; document.querySelectorAll('.isx-t').forEach(t => { const y = Math.round(t.getBoundingClientRect().top); n[y] = (n[y] || 0) + 1; }); return Object.keys(n).map(Number).sort((x, y) => x - y).map(y => n[y]).join(); }")
    check(rows == "2,4,6,6,4,2", "禁制之島：島排成菱形，每列 2、4、6、6、4、2 塊（%s）" % rows)
    check(a.locator(".isx-t.tr .isx-tb").count() == 8, "禁制之島：八座神殿標出供奉的寶物")
    a.click("[data-a=\"x.mode\"][data-v=move]")
    check(wait_for(lambda: a.locator("button.isx-t.hot").count() > 0), "禁制之島：按移動後，走得到的地會亮起來")
    a.locator("button.isx-t.hot").first.click()
    check(wait_for(lambda: "還有 2 個行動" in head(a)), "禁制之島：移動後剩 2 個行動")
    if a.locator("[data-a=\"x.mode\"][data-v=shore]").count():
        a.click("[data-a=\"x.mode\"][data-v=shore]")
        if a.locator("button.isx-t.hot").count():
            a.locator("button.isx-t.hot").first.click()
            if a.locator("[data-a=\"x.shoreGo\"]").count(): a.click("[data-a=\"x.shoreGo\"]")
            check(wait_for(lambda: "還有 1 個行動" in head(a)), "禁制之島：補強淹水的地")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_island.png", full_page=True)
    first = a.inner_text(".isx-ex.turn .isx-e1 strong")
    a.click("[data-a=\"x.end\"]")
    check(wait_for(lambda: a.locator("[data-a=\"x.skip\"]").count() == 1), "禁制之島：結束行動後一張一張翻開，可以跳過")
    if a.locator("[data-a=\"x.skip\"]").count(): a.click("[data-a=\"x.skip\"]")
    a.wait_for_timeout(500)
    for _ in range(3): # 剛好有人腳下的地沉沒：先游走，才會輪到下一個角色
        if "游過去" in head(a) and a.locator("button.isx-t.hot").count(): print("（這次有人要游泳）"); a.locator("button.isx-t.hot").first.click(); a.wait_for_timeout(600)
    check(wait_for(lambda: a.locator(".isx-ex.turn .isx-e1 strong").count() and a.inner_text(".isx-ex.turn .isx-e1 strong") != first, 6000), "禁制之島：結束行動後輪到下一個角色")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { M.island.finish(r, true, '全員搭直升機離開了禁制之島！'); })")
    check(wait_for(lambda: "成功逃離" in a.inner_text("body") and a.locator(".isx-end.win").count() == 1, 12000), "禁制之島：勝利畫面")  # 終局提示要播大約 7 秒
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_island_end.png")
    close(ps)

    # ── 瘟疫危機 ──（特殊步驟在 e2e_bigfour2.py，每個狀態的版面在 e2e_pandemic_ui.py）
    ps = setup("pandemic", 2, roles=2); a, b = ps
    for p in ps: p.wait_for_selector(".pdx-map", timeout=8000)
    check(a.locator(".pdx-c").count() == 48, "瘟疫危機：地圖上有 48 座城市")
    check(a.locator(".pdx-role").count() == 2, "瘟疫危機：兩個角色")
    face = lambda p: p.evaluate("() => { const o = {}; document.querySelectorAll('.pdx-role').forEach(e => { o[e.dataset.r] = e.querySelector('.pdx-own [data-face]').dataset.face; }); return JSON.stringify(Object.entries(o).sort()); }")
    check(face(a) == face(b) and len(set(x[1] for x in __import__("json").loads(face(a)))) == 2, "瘟疫危機：兩支手機上同一位玩家是同一張臉，兩個人不重複")
    own = "() => { const P = MK_UI.S().party, av = {}; MK_UI.S().players.forEach(q => { av[q.id] = '@' + q.av; }); return [...document.querySelectorAll('.pdx-role')].every(e => { const f = e.querySelector('.pdx-own [data-face]'), i = f.querySelector('img'); return f.dataset.face === av[P.roles[e.dataset.role].owner] && MK_AV.ok(f.dataset.face.slice(1)) && i.complete && i.naturalWidth === 240; }); }"
    check(wait_for(lambda: a.evaluate(own) and b.evaluate(own)), "瘟疫危機：玩家的臉是自己在主介面選的頭像，圖片有載到")
    a.evaluate("() => MK_TEST_ROOM(r => { window.__av = r.players[1].av; r.players[1].av = ''; })")
    check(wait_for(lambda: sorted(x[1][0] == "@" for x in __import__("json").loads(face(b))) == [False, True] and face(a) == face(b)), "瘟疫危機：沒有頭像資料的人，從八位人物裡分配，兩支手機一樣")
    a.evaluate("() => MK_TEST_ROOM(r => { r.players[1].av = window.__av; })"); check(wait_for(lambda: a.evaluate(own) and b.evaluate(own)), "瘟疫危機：頭像資料回來後，恢復自選頭像")
    t = a if "輪到你的" in head(a) else b
    o = b if t is a else a
    check("輪到你的" in head(t), "瘟疫危機：有一個人輪到行動")
    check(t.evaluate("() => Number(document.querySelector('.pdx-ck b').textContent)") > 280, "瘟疫危機：看得到行動的倒數（300 秒）")
    t.wait_for_timeout(300)
    dot = lambda p, q: p.mouse.click(*p.evaluate("q => { const m = document.getElementById('pdx-map').getBoundingClientRect(), z = document.querySelector('.pdx-zm').getBoundingClientRect(); const L = [...document.querySelectorAll(q)].map(e => e.querySelector('.pdx-d').getBoundingClientRect()).map(r => [r.left + r.width / 2, r.top + r.height / 2]).filter(c => c[0] > m.left + 6 && c[0] < m.right - 6 && c[1] > m.top + 6 && c[1] < m.bottom - 6 && !(c[0] > z.left && c[1] > z.top)); return L[0]; }", q))
    dot(t, ".pdx-c.hot")
    check(wait_for(lambda: t.locator("[data-a=\"x.go\"]").count() > 0), "瘟疫危機：點亮起來的城市會出現移動方式")
    btns = t.locator("[data-a=\"x.go\"][data-v^=drive]")
    (btns.first if btns.count() else t.locator("[data-a=\"x.go\"]").first).click()
    check(wait_for(lambda: "還有 3 個行動" in head(t)), "瘟疫危機：移動後剩 3 個行動")
    check(wait_for(lambda: "剩 3 個行動" in head(o)), "瘟疫危機：隊友看到剩幾個行動")
    check(t.evaluate("() => document.querySelector('.pdx-pw.on').dataset.pos") == o.evaluate("() => MK_UI.S().party.roles[MK_UI.S().party.turn].pos"), "瘟疫危機：棋子移到新的城市")
    if t.locator("#pdx-treat:not([disabled])").count():
        t.click("#pdx-treat")
        if wait_for(lambda: t.locator(".pdx-tr [data-a=\"x.treat\"]").count() > 0, 600): t.locator(".pdx-tr [data-a=\"x.treat\"]").first.click()
        check(wait_for(lambda: "還有 2 個行動" in head(t)), "瘟疫危機：治療方塊")
    o.wait_for_timeout(500); dot(o, ".pdx-c.me")
    check(wait_for(lambda: o.locator(".pdx-pa.city").count() == 1 and "研究站" in o.inner_text(".pdx-pa.city")), "瘟疫危機：隊友點城市可以看詳情")
    check(o.locator(".pdx-pa [data-a=\"x.go\"]").count() == 0, "瘟疫危機：不是自己的回合時沒有移動按鈕")
    o.click("#pdx-unsel")
    t.wait_for_timeout(300); t.screenshot(path=SHOTS + "big_pandemic.png", full_page=True)
    k0 = t.evaluate("() => parseFloat(document.getElementById('pdx-world').style.getPropertyValue('--k'))")
    t.click("[data-a=\"x.zoom\"]"); t.wait_for_timeout(300); t.screenshot(path=SHOTS + "big_pandemic_all.png")
    check(t.evaluate("() => { const m = document.getElementById('pdx-map').getBoundingClientRect(); return [...document.querySelectorAll('.pdx-d')].every(e => { const r = e.getBoundingClientRect(); return r.left >= m.left && r.right <= m.right && r.top >= m.top && r.bottom <= m.bottom; }); }") and t.evaluate("() => parseFloat(document.getElementById('pdx-world').style.getPropertyValue('--k'))") < k0, "瘟疫危機：查看全圖時 48 座城市都在畫面裡")
    # 斷線重連：重新整理後回到同一個狀態（非房主、房主各一次）
    h0 = head(o); o.reload()
    check(wait_for(lambda: o.locator(".pdx-map").count() == 1 and head(o) == h0, 12000), "瘟疫危機：隊友重新整理後回到同一個畫面")
    h1 = head(a); a.reload()
    check(wait_for(lambda: a.locator(".pdx-map").count() == 1 and head(a) == h1, 15000), "瘟疫危機：房主重新整理後回到同一個畫面")
    # 結束行動：兩支手機都播放抽牌、感染，播完或按「繼續」後換下一位
    a.evaluate("() => MK_TEST_ROOM((r) => { const m = r.ms, e = m.pdeck.slice(-2).map((c, i) => c.t === 'epi' ? m.pdeck.length - 2 + i : -1).filter(i => i >= 0); e.forEach(i => { const j = m.pdeck.findIndex(c => c.t !== 'epi'); [m.pdeck[i], m.pdeck[j]] = [m.pdeck[j], m.pdeck[i]]; }); })")
    t.click("[data-a=\"x.end\"]")
    check(wait_for(lambda: t.locator(".pdx-pa[data-step=draw]").count() == 1 and t.locator(".pdx-dr .pdx-card").count() == 2, 6000), "瘟疫危機：結束行動後播放抽到的 2 張牌")
    check(wait_for(lambda: o.locator(".pdx-pa[data-step=inf] .pdx-ic1").count() >= 2, 9000), "瘟疫危機：接著一座一座感染城市，隊友也看得到")
    for p in ps:
        if p.locator("#pdx-skip").count(): p.click("#pdx-skip")
    check(wait_for(lambda: "輪到你的" in head(o) or "手牌超過" in head(t) or "棄" in head(o), 6000), "瘟疫危機：結束行動後抽牌、感染，換下一位")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { M.pandemic.finish(r, false, '爆發太多次，疫情失控了…'); })")
    check(wait_for(lambda: all("疫情失控" in p.inner_text(".pdx-end h1") and "爆發太多次" in p.inner_text(".pdx-why") for p in ps), 9000), "瘟疫危機：失敗畫面，寫出原因")
    b.reload()
    check(wait_for(lambda: "疫情失控" in b.inner_text(".pdx-end h1"), 12000), "瘟疫危機：結束後重新整理還是失敗畫面")
    check(b.locator("[data-a=again]").count() == 0 and "等待房主" in b.inner_text(".pdx-dock"), "瘟疫危機：只有房主能再玩一局")
    f0 = face(a) if a.locator(".pdx-role").count() else ""
    a.click("[data-a=again]")
    check(wait_for(lambda: all(p.locator(".pdx-map").count() == 1 for p in ps) and a.locator(".pdx-end").count() == 0, 12000), "瘟疫危機：再玩一局")
    a.evaluate("() => MK_TEST_ROOM((r, M) => { r.ms.cured = { B: 1, Y: 1, K: 2, R: 1 }; M.pandemic.finish(r, true, '四種解藥已全部研發完成，人類得救'); })")
    check(wait_for(lambda: all("拯救世界" in p.inner_text(".pdx-end h1") for p in ps), 9000), "瘟疫危機：勝利畫面")
    close(ps)

    # ── 演化論 ──
    ps = setup("evolution", 1, bots=2); a = ps[0]
    a.wait_for_selector(".evx-hand .evx-card", timeout=8000)
    check(a.locator(".evx-pl").count() + a.locator(".evx-mine").count() == 3, "演化論：自己加 2 位電腦，共 3 個板子")
    n0 = a.locator(".evx-hand .evx-card").count()
    a.locator(".evx-hand .evx-card").first.click(); a.click("[data-a=\"x.food\"]")
    check(wait_for(lambda: a.locator(".evx-hand .evx-card").count() == n0 - 1), "演化論：選好食物卡")
    check("出牌" in a.inner_text(".evx-rail .on") or "選食物" in a.inner_text(".evx-rail .on"), "演化論：最上面標出現在走到哪一步")
    check(wait_for(lambda: a.locator("[data-a=\"x.done\"]").count() > 0, 15000), "演化論：輪到自己出牌")
    a.locator(".evx-hand .evx-card").first.click()
    check(wait_for(lambda: a.locator("[data-a=\"x.put\"]").count() > 0), "演化論：選手牌後物種亮起來")
    a.click("[data-a=\"x.mode\"][data-v=bs]"); a.locator("[data-a=\"x.put\"]").first.click()
    check(wait_for(lambda: a.locator(".evx-mine .evx-bs b").first.inner_text() == "2"), "演化論：體型 +1")
    a.locator(".evx-hand .evx-card").first.click()
    a.locator("[data-a=\"x.put\"]").first.click()
    check(wait_for(lambda: a.locator(".evx-mine .evx-tr.hid").count() == 1), "演化論：蓋一張特性（只有自己看得到）")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_evolution.png", full_page=True)
    a.click("[data-a=\"x.done\"]")
    check(wait_for(lambda: "進食" in a.inner_text(".evx-rail .on") or "放入水源區" in head(a), 20000), "演化論：出牌結束後進入進食")
    if wait_for(lambda: a.locator("[data-a=\"x.eat\"]").count() > 0, 15000):
        a.locator("[data-a=\"x.eat\"]").first.click()
        check(wait_for(lambda: a.locator(".evx-mine .evx-pp i.on").count() >= 1), "演化論：物種吃到植物")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_evolution_feed.png", full_page=True)
    close(ps)

    # ── 風聲 ──
    ps = setup("fengsheng", 2, bots=3); a, b = ps
    a.wait_for_selector(".fz-wait", timeout=8000); a.wait_for_timeout(400); a.screenshot(path=SHOTS + "big_fs_wait.png"); fshelp.to_pick(ps)
    check(a.locator(".fs-tab").count() == 2, "風聲：從 2 個角色裡挑 1 個")
    a.screenshot(path=SHOTS + "big_fs_pick.png", full_page=True)
    fshelp.pick(ps)
    check(wait_for(lambda: a.locator(".fs-seat").count() == 5, 8000), "風聲：大家挑完，5 個座位圍成一圈")
    check(wait_for(lambda: a.locator(".fs-intro").count() == 1, 5000), "風聲：開局顯示「每回合三步驟」")
    for p in ps:
        if p.locator("[data-a=\"x.introOk\"]").count(): p.click("[data-a=\"x.introOk\"]")
    sent = accepted = 0
    t0 = time.time()
    while time.time() - t0 < 100 and not (sent and accepted):
        for p in ps:
            try:
                if p.locator("[data-a=\"x.accept\"]").count():
                    p.click("[data-a=\"x.accept\"]"); accepted += 1; p.wait_for_timeout(300); continue
                for q in ("letgo", "nodeny"): # 能插手的人要按過才往下走
                    if p.locator("[data-a=\"x." + q + "\"]").count(): p.locator("[data-a=\"x." + q + "\"]").first.click(); p.wait_for_timeout(200)
                if "作為情報傳出" in head(p) and p.locator(".fs-hand .fs-card").count():
                    p.locator(".fs-hand .fs-card").first.click(); p.wait_for_timeout(150)
                    if p.locator("[data-a=\"x.sendGo\"]").count(): p.click("[data-a=\"x.sendGo\"]")
                    elif p.locator("[data-a=\"x.sendZhi\"]").count():
                        p.click("[data-a=\"x.sendZhi\"]"); p.wait_for_timeout(150); p.locator("button.fs-seat.can").first.click()
                    sent += 1; p.wait_for_timeout(300)
            except Exception as e:
                pass
        time.sleep(0.3)
    check(sent > 0, "風聲：輪到自己時可以傳出情報")
    check(accepted > 0, "風聲：情報傳到面前時可以接收")
    check(wait_for(lambda: sum(a.locator(".fs-intel i").count() for _ in [0]) > 0, 5000), "風聲：收到的情報顯示在座位上")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_fs.png", full_page=True)
    a.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms; M.fengsheng.finish(r, ms.order.filter(p => ms.id[p] === 'R'), '測試：潛伏戰線獲勝！'); })")
    check(wait_for(lambda: "潛伏戰線獲勝" in a.inner_text("body"), 12000), "風聲：結束畫面顯示獲勝陣營")
    a.wait_for_timeout(300); a.screenshot(path=SHOTS + "big_fs_end.png")
    close(ps)
    br.close()

errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
