"""瀏覽器整合測試：七款撲克牌（兩人＋電腦），新牌桌：四邊座位、點牌、選牌型、滑動選牌、往上滑出牌、動畫和音效。先執行：bun test/fakefb.js 8800 /tmp/mk3"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)

# 每個玩家的座位在桌子的哪一邊（看頭像中心離哪一邊最近）
SIDES = """() => { const t = document.querySelector('.ptb').getBoundingClientRect(); return [...document.querySelectorAll('.pt-seat')].map(s => { const r = s.querySelector('.pf').getBoundingClientRect(), x = (r.left + r.width / 2 - t.left) / t.width, y = (r.top + r.height / 2 - t.top) / t.height; return [['左', x], ['右', 1 - x], ['上', y], ['下', 1 - y]].sort((a, b) => a[1] - b[1])[0][0]; }).join('') }"""
FIT = "() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1"
P = "() => MK_UI.S().party"

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 700}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); p.evaluate("() => { window.MK_MJLOG = []; }")
        return p
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.15)
        return False
    def setup(mode, n=2, bots=0, before=None):
        urllib.request.urlopen(BASE + "/_reset")
        names = ("全零", "弟弟", "妹妹")[:n]
        ps = [page() for _ in names]; a = ps[0]
        a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.fill("#name", names[0]); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]):
            p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == n)
        if before: before(ps)
        if bots: a.click(f"[data-a=setBots][data-v=\"{bots}\"]"); a.wait_for_timeout(400)
        a.click("[data-a=start]")
        for p in ps: p.wait_for_selector(".ptb", timeout=15000)
        a.wait_for_timeout(3200)  # 開場的遊戲名稱收起來、發牌
        return ps
    def close(ps):
        for p in ps: p.context.close()
    log = lambda p: p.evaluate("() => MK_MJLOG.map(x => x[1])")
    mine = lambda p: p.evaluate("() => { const S = MK_UI.S(); return S.party.turn === S.me; }")
    room = lambda a, js: a.evaluate("() => MK_TEST_ROOM(r => { const ms = r.ms, me = r.players[0].id, you = r.players[1] && r.players[1].id; " + js + " })")

    def force(a, js, ok):  # 擺好牌局；電腦玩家剛好在這時候出牌的話，再擺一次
        for _ in range(4):
            room(a, js)
            if wait_for(ok, 2500): return True
        return False

    # ── 大老二 ──
    def first(ps):
        a = ps[0]; check("麻將撲克" in a.inner_text(".hl-cats"), "遊戲櫃有撲克牌分類")
        check(a.locator("[data-a=start][disabled]").count() == 1 and "請加電腦玩家" in a.inner_text("[data-a=start]"), "大老二：2 人時要加電腦才能開始")
    ps = setup("big2", 2, 2, first); a, b = ps
    check(a.evaluate(SIDES) in ("下右上左", "下左上右"), "大老二：四個人坐在桌子的四邊 " + a.evaluate(SIDES)); check(all(p.evaluate(FIT) for p in ps), "大老二：手機不用捲動")
    check(a.locator(".pt-seat img[src*='bot-']").count() == 2, "大老二：電腦玩家是機器人頭像")
    room(a, "r.clearTimer(); ms.table=null; ms.trick=[]; ms.first=false; ms.turn=me; ms.lead=me; ms.hands[me]=['C3','D3','H5','S6','C7','D8','H9','S9','C11','D12','H13','S1','S2']; r.push&&r.push();")
    a.evaluate("() => MK_TEST_ROOM(r => r.sync ? r.sync() : 0)"); check(wait_for(lambda: mine(a) and a.locator(".pk-hand button.pk-c").count() == 13), "大老二：手牌 13 張，輪到自己")
    a.click(".pk-hand [data-v=C3]"); check("單張" in a.inner_text(".pt-go") and a.locator(".pk-hand .sel").count() == 1, "大老二：點一張，按鈕寫「單張」")
    a.click(".pk-hand [data-v=C3]"); a.click("[data-a='x.kind'][data-v=pair]"); one = a.evaluate("() => [...document.querySelectorAll('.pk-hand .sel')].map(e => e.dataset.v).join()"); a.click("[data-a='x.kind'][data-v=pair]"); two = a.evaluate("() => [...document.querySelectorAll('.pk-hand .sel')].map(e => e.dataset.v).join()")
    check(one == "C3,D3" and two == "H9,S9", f"大老二：按「一對」選好牌，再按換下一組（{one}→{two}）")
    a.click("[data-a='x.play']"); check(wait_for(lambda: a.locator(".pt-pile .now .pk-c").count() == 2 and "一對" in a.inner_text(".pt-lab")), "大老二：打出一對 9，桌上看得到牌型和誰出的")
    check(wait_for(lambda: "play" in log(a) and "play" in log(b), 3000), "大老二：兩邊都有出牌的音效")
    # 往上滑出牌
    room(a, "r.clearTimer(); ms.table=null; ms.trick=[]; ms.passed={}; ms.turn=me; ms.lead=me;"); a.wait_for_timeout(600); a.evaluate("() => MK_UI.render()")
    if wait_for(lambda: mine(a) and a.locator(".pk-hand [data-v=H5]").count(), 4000):
        r = a.locator(".pk-hand [data-v=H5]").bounding_box(); x, y = r["x"] + 12, r["y"] + 14; a.mouse.move(x, y); a.mouse.down(); [a.mouse.move(x, y - k * 14) for k in range(1, 9)]; a.mouse.up()
        check(wait_for(lambda: a.evaluate(P)["table"] and a.locator(".pk-hand [data-v=H5]").count() == 0, 4000), "大老二：手指往上滑，直接把牌打出去")
    # 橫滑選牌
    a.evaluate("() => { MK_VIEWS.big2.sel().length = 0; MK_UI.render(); }"); L = a.evaluate("() => [...document.querySelectorAll('.pk-hr:last-child .pk-c')].slice(0, 3).map(e => { const r = e.getBoundingClientRect(); return [r.left + 10, r.top + r.height * .7] })")
    a.mouse.move(*L[0]); a.mouse.down(); [a.mouse.move(L[0][0] + (L[2][0] - L[0][0]) * k / 12, L[0][1]) for k in range(1, 13)]; a.mouse.up(); check(wait_for(lambda: a.locator(".pk-hand .sel").count() == 3, 1500), "大老二：手指橫滑過去，經過的 3 張一起選起來")
    # 一局結束：大字、結果
    room(a, "r.clearTimer(); ms.table=null; ms.trick=[]; ms.passed={}; ms.turn=me; ms.lead=me; ms.hands[me]=['S2'];"); wait_for(lambda: mine(a) and a.locator(".pk-hand button.pk-c").count() == 1)
    a.click(".pk-hand button.pk-c"); a.click("[data-a='x.play']"); check(wait_for(lambda: a.locator(".pkhu img.wd").count() == 1 and b.locator(".pkhu").count() == 1, 4000), "大老二：出完牌時大家都看到「贏」的大字"); check(wait_for(lambda: a.locator(".pt-mid.end").count() == 1 and "最先出完" in a.inner_text(".pt-mid.end")), "大老二：接著看到這局的結果")
    close(ps)

    # ── 牌七 ──
    ps = setup("sevens", 2, 1); a, b = ps
    check(a.locator(".sv-r").count() == 4 and a.evaluate(FIT), "牌七：四排花色，不用捲動")
    check(force(a, "r.clearTimer(); ms.first=false; ms.rows={S:[7,7],H:null,D:null,C:null}; ms.hands[me]=['S8','H7','D1']; ms.turn=me; ms.step='play';", lambda: mine(a) and a.locator(".pk-hand .lit").count() == 2 and a.locator(".sv .can").count() == 2), "牌七：能接的手牌和桌上的位置都發亮")
    a.click(".pk-hand [data-v=S8]"); check(a.locator(".sv .tgt").count() == 1 and "黑桃 8" in a.inner_text(".pt-go"), "牌七：選牌後，桌上標出要放的位置"); a.click("[data-a='x.play']")
    check(wait_for(lambda: a.locator(".sv [data-c=S8]").count() == 1 and b.locator(".sv [data-c=S8]").count() == 1), "牌七：接上去了")
    check(force(a, "r.clearTimer(); ms.first=false; ms.rows={S:[7,8],H:null,D:null,C:null}; ms.hands[me]=['D1','C2']; ms.turn=me; ms.step='play';", lambda: mine(a) and "沒有可以接的牌" in a.inner_text(".pt-say")), "牌七：沒牌接時說明要蓋牌"); n = a.evaluate("() => MK_UI.S().party.coveredCount[MK_UI.S().me]")
    a.click(".pk-hand [data-v=D1]"); a.click("[data-a='x.play']"); check(wait_for(lambda: a.evaluate("() => MK_UI.S().party.coveredCount[MK_UI.S().me]") == n + 1) and wait_for(lambda: "cover" in log(a), 3000), "牌七：蓋牌，有音效"); close(ps)

    # ── 撿紅點 ──
    ps = setup("fishing"); a, b = ps
    check(all(p.locator(".pk-hand .pk-c").count() == 12 for p in ps) and a.locator(".sea .pk-c").count() == 4, "撿紅點：2 人每人 12 張，海底 4 張")
    check(force(a, "r.clearTimer(); ms.table=['H1','S4','D8','C13']; ms.hands[me]=['H9','C6','S5']; ms.turn=me; ms.step='play'; ms.flip=null;", lambda: mine(a) and a.locator(".pk-hand .eat").count() == 2 and "+30" in a.inner_text(".pk-hand [data-v=H9]")), "撿紅點：能吃的牌標「吃」和分數")
    a.click(".pk-hand [data-v=H9]"); check(a.locator(".sea .tgt").count() == 1 and a.locator(".pt-eq").count() == 1 and "+30" in a.inner_text(".pt-go"), "撿紅點：選牌後標出要吃的那一張，並寫幾分"); a.click("[data-a='x.play']")
    check(wait_for(lambda: a.evaluate("() => MK_UI.S().party.wonCount[MK_UI.S().me]") >= 2) and wait_for(lambda: "coin" in log(a), 4000), "撿紅點：吃到牌，有大分數的音效"); close(ps)

    # ── 十三支 ──
    ps = setup("chinese", 2, 1); a, b = ps
    check(a.locator(".pk-hand .pk-c").count() == 13 and a.locator(".cp-l").count() == 3, "十三支：13 張手牌和三道")
    a.click("[data-a='x.auto']"); check(wait_for(lambda: a.locator(".cp .pk-c[data-c]").count() == 13), "十三支：自動排牌，13 張都排好"); a.click("[data-a='x.ok']"); check(wait_for(lambda: "等待其他玩家" in a.inner_text(".pt-say")), "十三支：送出後等其他人")
    b.click("[data-a='x.auto']"); wait_for(lambda: b.locator("[data-a='x.ok']").count()); b.click("[data-a='x.ok']"); check(wait_for(lambda: a.locator(".rv .cp-b").count() == 3), "十三支：大家排好就亮牌")
    check(a.evaluate(FIT) and wait_for(lambda: a.evaluate("() => MK_MJLOG.filter(x => x[1] === 'flip').length") >= 3, 9000), "十三支：三道依序翻開")
    PH = "() => (document.querySelector('.rv') || {getAttribute(){}}).getAttribute('data-ph')"; big = "(i) => { const q = document.querySelector('.me .ln.l' + i), c = q.querySelector('.fl'); return q.getBoundingClientRect().width / (c.offsetWidth * 3.32); }"
    seen = []
    for v, i, n in (("1", 1, "中道"), ("2", 2, "尾道")):
        ok = wait_for(lambda: a.evaluate(PH) == v, 9000); time.sleep(0.6); seen.append(ok and a.evaluate(big, i) > 1.6 and a.evaluate(FIT))
    check(all(seen), "十三支：中道、尾道輪到的時候牌放大到 1.6 倍以上，不超出畫面")
    check(wait_for(lambda: a.evaluate("() => { const P = MK_UI.S().party, R = P.result, e = document.querySelector('.rv[data-ph=\"2\"]'); if (!e) return false; const n = [...e.querySelectorAll('.dt.k2 img')].filter((x) => x.offsetWidth).length, c = [...e.querySelectorAll('.cr.k2')].filter((x) => x.offsetWidth).length; return n + e.querySelectorAll('.sp').length === P.seats.length && c >= 1; }"), 4000), "十三支：每家牌下方寫出牌型，最大的戴皇冠")
    check(wait_for(lambda: a.evaluate(PH) == "e", 9000) and wait_for(lambda: a.evaluate("() => { const P = MK_UI.S().party; return P.step === 'reveal' && P.seats.every((id) => document.querySelector('.pt-seat[data-id=\"' + id + '\"] .pt-who small').textContent.trim() === P.score[id] + ' 分'); }"), 12000) and a.evaluate(FIT), "十三支：三道收回總覽，總分更新"); close(ps)

    # ── 十三支：全壘打（自己三條 A、葫蘆、鐵支，三家電腦都是散牌和順子）──
    ps = setup("chinese", 1, 3); a = ps[0]
    a.evaluate("""() => MK_TEST_ROOM((r, M) => {
      const ms = r.ms, me = r.players[0].id, others = ms.seats.filter((x) => x !== me), junk = others.map((id, k) => { const h = []; for (let rk = 2; rk <= 9; rk++) h.push(['S', 'H', 'D'][(rk + k) % 3] + rk); return h; });
      junk[0].push('C2', 'C5', 'C8', 'H10', 'C13'); junk[1].push('C3', 'C6', 'C9', 'D10', 'C12'); junk[2].push('C4', 'C7', 'C10', 'D12', 'C1');
      ms.hands[me] = ['S1', 'H1', 'D1', 'S13', 'H13', 'D13', 'S12', 'H12', 'S11', 'H11', 'D11', 'C11', 'S10']; others.forEach((id, k) => { ms.hands[id] = junk[k]; });
      ms.arr = {}; ms.suggest = {}; others.forEach((id) => M.chinese.later(r, 'cp_bot', { id: id, n: ms.round }));
    })""")
    wait_for(lambda: a.locator(".pk-hand [data-v=S1], .pk-hand [data-c=S1]").count() or a.evaluate("() => (MK_UI.S().party.hand || []).indexOf('S1') >= 0"))
    a.click("[data-a='x.auto']"); wait_for(lambda: a.locator(".cp .pk-c[data-c]").count() == 13); a.click("[data-a='x.ok']")
    check(wait_for(lambda: a.evaluate("() => { const R = MK_UI.S().party.result; return !!R && R.homerun === MK_UI.S().me; }"), 9000), "十三支：三家都被打槍，算全壘打")
    check(wait_for(lambda: "homer" in log(a), 18000) and wait_for(lambda: a.locator(".pkhu img.wd[src*='pw-homer']").count() == 1, 1500), "十三支：全壘打的大字出現時播全壘打專屬的音效")
    a.wait_for_timeout(2800); check("win" not in log(a) and not a.evaluate("() => MK_PK.err || ''"), "十三支：全壘打不會再疊一般的贏牌音效，音效沒有出錯"); close(ps)

    # ── 德州撲克 ──
    ps = setup("holdem", 2, 2); a, b = ps
    check(all(p.locator(".pk-two .pk-c").count() == 2 for p in ps) and a.locator(".pt-seat .hk").count() >= 1, "德州撲克：自己兩張底牌，別人蓋著")
    check(all("你目前的牌型" in p.inner_text(".hv") for p in ps), "德州撲克：寫出目前的牌型"); acted = raised = 0; t0 = time.time()
    while time.time() - t0 < 60 and a.locator(".bd .pk-c[data-c]").count() < 3:
        for p in ps:
            if not raised and p.locator("[data-a='x.open']").count():
                p.click("[data-a='x.open']"); p.click("[data-a='x.step'][data-v='1']"); v = p.inner_text("#hdTo"); p.click("[data-a='x.raise']"); raised = 1; check(wait_for(lambda: a.evaluate(P)["curBet"] >= int(v), 3000), f"德州撲克：拉到 {v} 加注"); break
            t = p.locator("[data-a='x.act'][data-v=check], [data-a='x.act'][data-v=call]")
            if t.count():
                try: t.first.click(timeout=800); acted += 1
                except Exception: pass
        time.sleep(0.3)
    check(acted >= 1 and wait_for(lambda: a.locator(".bd .pk-c[data-c]").count() >= 3, 10000), "德州撲克：跟注、過牌後翻牌"); check(wait_for(lambda: {"chips", "flip"} <= set(log(a)), 4000), "德州撲克：下注和翻牌都有音效"); close(ps)

    # ── 21 點 ──
    ps = setup("blackjack"); a, b = ps
    for p in ps: p.click("[data-a='x.bet'][data-v=\"50\"]")
    check(wait_for(lambda: a.locator(".bk-c .back").count() == 1), "21 點：下注後發牌，莊家一張暗牌"); check(a.locator(".hv .num").count() == 1, "21 點：自己的點數寫得很大")
    t0 = time.time()
    while time.time() - t0 < 25 and a.evaluate(P)["step"] != "settle":
        for p in ps:
            if p.locator("[data-a='x.act'][data-v=stand]").count():
                try: p.click("[data-a='x.act'][data-v=stand]", timeout=800)
                except Exception: pass
        time.sleep(0.25)
    check(a.evaluate(P)["step"] == "settle" and wait_for(lambda: a.locator(".pt-seat.me .dl").count() == 1), "21 點：大家停牌後結算，座位上寫輸贏"); close(ps)

    # ── 10 點半（輪流當莊） ──
    def rotate(ps): ps[0].click("[data-a=setBanker][data-v=rotate]"); check(wait_for(lambda: "輪流當莊" in ps[1].inner_text("#app")), "10 點半：改成輪流當莊")
    ps = setup("tenhalf", 2, 0, rotate); a, b = ps; bet = [p for p in ps if p.locator("[data-a='x.bet']").count()]
    check(len(bet) == 1, "10 點半：兩人時一人當莊、一人下注"); bet[0].click("[data-a='x.bet'][data-v=\"20\"]"); check(wait_for(lambda: any(p.locator("[data-a='x.act'], [data-a='x.hit']").count() for p in ps)), "10 點半：下注後要牌"); t0 = time.time()
    while time.time() - t0 < 25 and a.evaluate(P)["step"] != "settle":
        for p in ps:
            if p.locator("[data-a='x.act'][data-v=stand]").count():
                try: p.click("[data-a='x.act'][data-v=stand]", timeout=800)
                except Exception: pass
        time.sleep(0.25)
    check(a.evaluate(P)["step"] == "settle", "10 點半：莊家停牌後結算"); close(ps)

    # ── 電腦版：四邊座位 ──
    ps = setup("big2", 2, 2); a = ps[0]; a.set_viewport_size({"width": 1440, "height": 900}); a.wait_for_timeout(400)
    check(a.evaluate(SIDES) in ("下右上左", "下左上右") and a.evaluate(FIT) and a.locator(".players:visible").count() == 0, "電腦版大老二：座位在桌子四邊，不另外列玩家"); close(ps)
    br.close()
errs = [e for e in errs if "favicon" not in e]
print("頁面錯誤：", errs or "沒有"); print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
