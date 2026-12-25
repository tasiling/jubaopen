"""瀏覽器整合測試：手機上順不順手（捲動、提示、灰掉的按鈕、點手牌回應、沒有贏家的結算）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
def wait_for(fn, ms=8000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.15)
    return False

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def setup(mode, n):
        urllib.request.urlopen(BASE + "/_reset")
        ps = []
        for nm in ("全零", "弟弟", "妹妹")[:n]:
            p = br.new_context(viewport={"width": 390, "height": 664}, has_touch=True, reduced_motion="reduce").new_page()
            p.on("pageerror", lambda e: errs.append(str(e)))
            p.goto(BASE)
            p.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); p.fill("#name", nm)
            if not ps: p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000); code = p.inner_text(".lobby-code").strip()
            else: p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
            ps.append(p)
        wait_for(lambda: ps[0].locator(".list-pl").count() == n)
        ps[0].evaluate("window.scrollTo(0, document.body.scrollHeight)")
        ps[0].click("[data-a=start]")
        wait_for(lambda: all(p.locator(".stage").count() for p in ps), 14000)
        return ps
    def close(ps):
        for p in ps: p.context.close()

    # ── 吹牛骰：選到的點數和數量一定是可以喊的 ──
    ps = setup("dice", 3)
    check(wait_for(lambda: ps[0].evaluate("scrollY") == 0), "開始遊戲後回到畫面最上面")
    who = lambda: [p for p in ps if p.locator("[data-a='x.bid']").count()]
    wait_for(lambda: len(who()) == 1)
    p = who()[0]
    check(p.locator("[data-a='x.q'][data-v='-1'][disabled]").count() == 1, "吹牛骰：第一個人不能低於最少數量")
    p.click("[data-a='x.f'][data-v='4']"); p.click("[data-a='x.bid']")
    check(wait_for(lambda: len(who()) == 1 and who()[0] is not p), "吹牛骰：喊完換下一位")
    q = who()[0]
    check(q.locator("[data-a='x.bid']:not([disabled])").count() == 1 and "3 個 5 點" in q.inner_text("[data-a='x.bid']"), "吹牛骰：預設就是可以喊的")
    q.click("[data-a='x.f'][data-v='2']")
    check(wait_for(lambda: "4 個 2 點" in q.inner_text("[data-a='x.bid']")), "吹牛骰：改選比較小的點數，數量自動加到夠大")
    check(q.locator("[data-a='x.q'][data-v='-1'][disabled]").count() == 1, "吹牛骰：不能再減少")
    q.click("[data-a='x.q'][data-v='1']")
    check(wait_for(lambda: "5 個 2 點" in q.inner_text("[data-a='x.bid']")), "吹牛骰：可以自己再加")
    close(ps)

    # ── 音樂殺：被指定時，直接點手上的「閃」就能出 ──
    ps = setup("kill", 2)
    a = ps[0]
    a.evaluate("""() => MK_TEST_ROOM((r) => { const me = r.current(), foe = r.players.find((x) => x !== me);
      me.hand = [{ id: "m1", type: "music" }, ...me.hand.slice(1)]; foe.hand = [{ id: "d1", type: "dodge" }, { id: "p1", type: "peach" }]; r.play(me.id, "m1", foe.id); })""")
    foe = lambda: [p for p in ps if p.locator(".hand [data-id=d1]").count()]
    wait_for(lambda: len(foe()) == 1 and foe()[0].locator("[data-a=act][data-v=dodge]").count() == 1)
    f = foe()[0]
    f.click(".hand [data-id=p1]"); time.sleep(.2)
    check("出閃" in f.inner_text("#toast"), "音樂殺：被指定時點別張牌，會說現在能做什麼")
    f.click(".hand [data-id=d1]")
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => !r.pending)")), "音樂殺：點手上的閃就躲過了")
    close(ps)

    # ── 能按的在畫面外時，浮出「輪到你了」（用蟑螂撲克、壓低螢幕來測；出包魔法師已經改成一頁放得完）──
    ps = setup("roach", 3)
    for p in ps: p.set_viewport_size({"width": 390, "height": 300})
    mine = lambda: [p for p in ps if p.locator("[data-a=ckCard]").count()]
    wait_for(lambda: len(mine()) == 1)
    p = mine()[0]
    p.evaluate("window.scrollTo(0, 0)")
    check(wait_for(lambda: p.locator("#turnTip").is_visible()) and "輪到你了" in p.inner_text("#turnTip"), "輪到你但按鈕在下面：浮出提示")
    check(all(not o.locator("#turnTip").is_visible() for o in ps if o is not p), "沒輪到的人不會看到提示")
    p.click("#turnTip")
    seen = "() => [...document.querySelectorAll('.stage [data-a]')].some(b => { const r = b.getBoundingClientRect(); return !b.disabled && r.top >= 0 && r.bottom <= innerHeight; })"
    check(wait_for(lambda: p.evaluate(seen)) and wait_for(lambda: not p.locator("#turnTip").is_visible()), "點提示就捲到可以按的地方，提示跟著消失")
    close(ps)

    # ── 出包魔法師：不用捲動就能施法；有人離開要看得到 ──
    ps = setup("abraca", 3)
    check(wait_for(lambda: sum(p.locator(".wz-sp.on").count() for p in ps) == 8), "出包魔法師：只有輪到的人能施法")
    check(all(p.evaluate("document.documentElement.scrollHeight <= innerHeight") and not p.locator("#turnTip").is_visible() for p in ps), "出包魔法師：一頁放得完，不用提示")
    ps[0].evaluate("() => { MK_TEST_ROOM((r) => { r.leaveMid(r.players[2].id); }); }")
    check(wait_for(lambda: ps[0].locator(".wz-p.offline .wz-off").inner_text() == "已離開"), "有人離開時，他那一列會標出來")
    close(ps)

    # ── 德國心臟病：鈴一直在畫面上 ──
    ps = setup("halli", 3)
    vis = "() => { const r = document.querySelector('.hg-bell').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }"
    check(all(p.evaluate(vis) for p in ps), "德國心臟病：不用捲動就按得到鈴")
    w = ps[0].evaluate("() => Math.round(document.querySelector('.hg-bell').getBoundingClientRect().width)")
    for _ in range(2):
        t = [p for p in ps if p.locator("[data-a=hgFlip]").count()]
        if t: t[0].click("[data-a=hgFlip]"); time.sleep(.5)
    check(abs(ps[0].evaluate("() => Math.round(document.querySelector('.hg-bell').getBoundingClientRect().width)") - w) <= 1, "德國心臟病：換人翻牌時鈴的大小不變")
    close(ps)

    # ── 德國心臟病：1～5 個水果都完整看得到，四人以上也一樣 ──
    for n in (2, 3):
        ps = setup("halli", n)
        bad = ps[0].evaluate("""(n) => { const out = []; document.querySelectorAll('.hg-table').forEach(t => { if (n === 3) t.classList.add('many'); });
          const c = document.querySelector('.hg-card'), svg = document.querySelector('.hg-card i svg');
          const src = svg ? svg.outerHTML : '<svg class="ic e" viewBox="0 0 24 24"></svg>';
          for (let k = 1; k <= 5; k++) { c.className = 'hg-card f0 n' + k; c.innerHTML = ('<i>' + src + '</i>').repeat(k); const b = c.getBoundingClientRect();
            c.querySelectorAll('svg').forEach(s => { const r = s.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom || r.left < b.left || r.right > b.right || r.width < 12) out.push(k + ':' + [r.top - b.top, b.bottom - r.bottom].map(Math.round)); }); } return out; }""", n)
        check(not bad, "德國心臟病：1～5 個水果都沒有被切掉（%s）" % ("一排四張" if n == 3 else "一般") + str(bad[:3] or ""))
        close(ps)

    # ── 花磚物語：磁磚旁邊一點也按得到；璀璨寶石：自己的資源固定在下面 ──
    ps = setup("azul", 3)
    wait_for(lambda: any(p.locator(".ax-fac .ax-tb").count() for p in ps), 14000)
    t = [p for p in ps if p.locator(".ax-fac .ax-tb").count()][0]
    hit = t.evaluate("""() => { const b = document.querySelector('.ax-fac .ax-tb'), r = b.getBoundingClientRect(); return document.elementFromPoint(r.left - 8, r.top - 8) === b && document.elementFromPoint(r.right - 2, r.bottom - 2) === b; }""")
    check(hit, "花磚物語：按在磁磚外側一點也算")
    close(ps)
    ps = setup("splendor", 3)
    names = ("全零", "弟弟", "妹妹")
    check(all(p.locator(".sx-me .sx-i").count() == 1 and p.evaluate("[...document.querySelectorAll('.sx-strip .sx-nm')].map(e => e.textContent).sort().join()") == ",".join(sorted(n for n in names if n != names[i])) for i, p in enumerate(ps)), "璀璨寶石：自己的資源固定在下面，上面一列是其他玩家")
    check(all(p.evaluate("document.documentElement.scrollHeight <= innerHeight && document.querySelector('.sx-app').scrollHeight <= innerHeight") for p in ps), "璀璨寶石：手機一頁放得下，不用捲動")
    close(ps)

    # ── 房主選電腦的思考時間：等待室、玩到一半都能改，下次開房間還記得 ──
    urllib.request.urlopen(BASE + "/_reset")
    ps = []
    for nm in ("全零", "弟弟"):
        p = br.new_context(viewport={"width": 390, "height": 700}, has_touch=True, reduced_motion="reduce").new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE); p.evaluate("localStorage.setItem('mk_lastMode', 'fengsheng')"); p.fill("#name", nm)
        if not ps: p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000); code = p.inner_text(".lobby-code").strip()
        else: p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        ps.append(p)
    a, b = ps
    wait_for(lambda: a.locator(".list-pl").count() == 2)
    a.click("[data-a=setBots][data-v='2']")
    check(wait_for(lambda: a.locator("[data-a=setPace]").count() == 4) and "5～8 秒" in a.inner_text("#app"), "風聲：等待室可以選電腦思考時間，並寫大約幾秒")
    a.click("[data-a=setPace][data-v=slow]")
    check(wait_for(lambda: "8～13 秒" in a.inner_text("#app")), "選「慢」，秒數跟著變")
    check(b.locator("[data-a=setPace]").count() == 0, "不是房主就沒有這個設定")
    a.click("[data-a=start]"); wait_for(lambda: all(p.locator(".tbx").count() for p in ps), 14000)
    for p in ps: p.click("[data-a=\"x.sheet\"][data-v=menu]")
    check(wait_for(lambda: a.locator(".pace-in [data-v=slow].on").count() == 1) and b.locator(".pace-in").count() == 0, "玩到一半房主也看得到，其他人沒有")
    a.evaluate("document.querySelector('.pace-in [data-v=deep]').click()")
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.settings.botPace)") == "deep"), "玩到一半可以改")
    a.evaluate("window.MK_TEST_END()"); wait_for(lambda: a.locator("[data-a=restart]").count()); a.locator("[data-a=restart]").first.click(); a.wait_for_selector(".lobby-code", timeout=8000)
    a.evaluate("() => { sessionStorage.clear(); for (const k of Object.keys(localStorage)) if (!/botPace|lastMode|name/i.test(k)) localStorage.removeItem(k); }"); a.goto(BASE); a.wait_for_selector("[data-a=create]", timeout=8000)
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.settings.botPace)") == "deep"), "下次開房間會記得上次選的")
    close(ps)

    # ── 幽靈筆跡：都沒人猜到，結算要寫沒有人獲勝；大字提示不蓋在結算上 ──
    ps = setup("phantom", 3)
    ps[0].evaluate("""() => MK_TEST_ROOM((r) => { r.clearTimer(); r.ms.final = { winners: [], unit: "", rank: [], none: "大家都沒猜到，答案是「蘑菇」" }; r.status = "ended"; r.winnerId = null;
      r.banner = { text: "測試大字", sub: "", seq: (r.banner ? r.banner.seq : 0) + 1 }; })""")
    ok = wait_for(lambda: all(p.locator("#app .overlay .big").count() for p in ps))
    t = ps[1].inner_text("#app .overlay")
    check(ok and "無人獲勝" in t and "蘑菇" in t and "獲勝" not in t.replace("無人獲勝", ""), "沒有贏家時，結算寫清楚")
    check(not ps[1].locator("#banner").is_visible(), "結算時不會再被大字蓋住")
    close(ps)
    br.close()

print("\n頁面錯誤：", errs if errs else "無")
check(not errs, "沒有 JavaScript 錯誤")
print("失敗 " + str(len(fails)) + " 項" if fails else "全部通過")
raise SystemExit(1 if fails or errs else 0)
