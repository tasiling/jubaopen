"""瀏覽器整合測試：新主介面（首頁、選頭像、房間三頁、遊戲設定、玩家選單、複製邀請）和玩家頭像帶進遊戲。先執行：bun test/fakefb.js 8800 /tmp/mk3"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"; errs, fails = [], []
FACES8 = (("brew", "魔女的佳釀", "br"), ("clues13", "13道線索", "cl"), ("mystery", "眾說紛雲", "my"))  # 各有八位玩家人物的分類：代號、名稱、頭像代號的開頭
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
def until(fn, ms=9000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(.15)
    return False
urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page(av=None, size=(390, 844), url=""):
        c = br.new_context(viewport={"width": size[0], "height": size[1]}, permissions=["clipboard-read", "clipboard-write"]); p = c.new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE + url)
        if av: p.evaluate("a => localStorage.setItem('mk_av', a)", av); p.reload()
        p.wait_for_selector(".hl-home"); return p
    av = lambda p, n: p.locator('.list-pl:has(.nm:text-is("%s")) .hl-av img' % n).get_attribute("src").split("/")[-1].split(".")[0]
    # 首頁和選頭像
    a = page()
    check(a.evaluate("MK_AV.ok(localStorage.mk_av)"), "第一次來就有一個隨機頭像，而且記住了")
    a.click(".hl-chg"); check(a.locator(".hl-avs button[data-a='hl.avSel']").count() == 105, "選頭像：105 個玩家頭像")  # 伺服器版另外多一個「上傳照片」的按鈕和「我的照片」分類
    check(a.locator(".hl-chips button:not([data-v=mine])").count() == 14, "選頭像：全部加上十三款遊戲的分類")
    # 分類列最後面三款：手機上左右滑得到；點下去各只有八位人物
    check(a.evaluate("() => { const c = document.querySelector('.hl-chips'); return [...c.children].slice(-3).map(b => b.dataset.v).join() === 'brew,clues13,mystery' && c.scrollWidth > c.clientWidth; }"), "分類：魔女的佳釀、13道線索、眾說紛雲在分類列最後面，分類列可以左右滑")
    for g, nm, pre in FACES8:
        chip = a.locator('.hl-chips [data-v=%s]' % g); check(chip.inner_text().strip() == nm, "分類的名稱：" + nm)
        a.evaluate("g => { const c = document.querySelector('.hl-chips'), b = c.querySelector('[data-v=' + g + ']'); c.scrollLeft = b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2; }", g); a.wait_for_timeout(150)
        check(a.evaluate("g => { const c = document.querySelector('.hl-chips').getBoundingClientRect(), b = document.querySelector('.hl-chips [data-v=' + g + ']').getBoundingClientRect(); return b.left >= c.left - 1 && b.right <= c.right + 1; }", g), "分類：滑過去，%s整顆按鈕都看得到" % nm)
        chip.click(); got = [x.get_attribute("data-v") for x in a.locator(".hl-avs button").all()]
        check(got == ["%s-%d" % (pre, k) for k in range(8)] and all("hall/av/%s-" % pre in x.get_attribute("src") for x in a.locator(".hl-avs img").all()), "分類：%s只顯示八位人物 %s" % (nm, got))
        check(until(lambda: a.evaluate("() => [...document.querySelectorAll('.hl-avs img')].every(i => i.complete && i.naturalWidth === 240 && i.naturalHeight === 240)")), "分類：%s八位人物的頭像都載得到（240×240）" % nm)
    a.click('.hl-chips [data-v=all]')
    a.click('.hl-chips [data-v=quacks]'); check(a.locator(".hl-avs button").count() == 6, "分類：古堡庸醫六個")
    a.click('.hl-avs [data-v=qk-owl]'); check("qk-owl" in a.locator(".hl-big .f").get_attribute("src"), "點一下先放大看"); a.click(".hl-pf .hl-red")
    check(a.locator(".hl-pick").count() == 0 and "qk-owl" in a.locator(".hl-mine .f").get_attribute("src") and a.evaluate("localStorage.mk_av") == "qk-owl", "使用這個頭像：首頁換掉，下次打開還在")
    a.click(".hl-chg"); a.click('.hl-avs [data-v=ab-2]'); a.click(".hl-pick > .hl-x"); check("qk-owl" in a.locator(".hl-mine .f").get_attribute("src"), "按關閉就不換")
    a.fill("#name", "全零"); a.click(".hl-chg"); a.click(".hl-pick > .hl-x"); check(a.input_value("#name") == "全零", "開關選頭像，打好的暱稱還在")
    # 房間
    a.click("[data-a=create]"); a.wait_for_selector(".lobby-code"); code = a.inner_text(".lobby-code").strip()
    check(av(a, "全零") == "qk-owl", "開房後帶著選好的頭像")
    a.click(".hl-inv"); check(until(lambda: "?room=" + code in a.evaluate("navigator.clipboard.readText()")), "複製邀請：有房號和網址")
    b = page("qk-owl", url="/?room=" + code); check("加入房間 " + code in b.inner_text(".hl-door .hl-red"), "點邀請網址：直接顯示加入這一間")
    b.fill("#name", "弟弟"); b.click(".hl-door .hl-red"); b.wait_for_selector(".lobby-code")
    until(lambda: a.locator(".list-pl").count() == 2); bv = av(b, "弟弟")
    check(bv != "qk-owl" and bv.startswith("qk-"), "同一個頭像已經有人用：先換成同一款遊戲的另一個（%s）" % bv)
    check(until(lambda: "已經選了你原本的頭像" in b.inner_text("#toast"), 4000), "並告訴他為什麼換了"); check("room=" not in b.url, "加入後網址不再帶房號")
    b.click(".list-pl.me"); b.wait_for_selector(".hl-pick"); no = b.locator('.hl-avs [data-v=qk-owl]'); check(no.is_disabled() and "全零" in no.inner_text(), "選頭像：別人選走的不能選，寫著誰選的")
    b.click('.hl-avs [data-v=mq-6]'); b.click(".hl-pf .hl-red"); check(until(lambda: av(a, "弟弟") == "mq-6" and av(b, "弟弟") == "mq-6"), "房間裡換頭像，大家都看得到")
    c = page("sp-3"); c.fill("#name", "妹妹"); c.fill("#room", code); c.click("[data-a=join]"); c.wait_for_selector(".lobby-code")
    # 遊戲櫃：搜尋、許願
    b.click('.hl-nav [data-v=shelf]'); b.fill("#gq", "情"); check(until(lambda: b.locator(".gcard").count() == 2) and "情書" in b.inner_text(".games") and "傳情畫意" in b.inner_text(".games"), "搜尋「情」：跨分類找到情書、傳情畫意")
    b.fill("#gq", "沒有這款"); check(until(lambda: "沒有名稱包含" in b.inner_text(".games")), "搜尋不到時有說明")
    b.click("[data-a=lobbyTab][data-v=board]"); check(b.input_value("#gq") == "" and b.locator(".gcard").count() == 12, "按分類就清掉搜尋"); b.click("[data-a=pickGame][data-v=splendor]")
    check(until(lambda: "想玩璀璨寶石" in a.inner_text(".hl-slots")), "弟弟許願，房主在他的頭像下面看得到")
    a.click('.list-pl:has(.nm:text-is("弟弟"))'); a.wait_for_selector(".hl-menu"); check("想玩「璀璨寶石」" in a.inner_text(".hl-menu") and a.locator(".hl-menu [data-a=kick]").count() == 1, "點玩家：小選單有他想玩的遊戲和移除")
    a.click(".hl-menu .hl-red"); check(until(lambda: "璀璨寶石" in c.inner_text(".now-name")) and a.locator(".hl-menu").count() == 0, "換成這款：大家一起換成璀璨寶石")
    b.click('.hl-nav [data-v=room]'); b.click('.list-pl:has(.nm:text-is("妹妹"))', timeout=1500, no_wait_after=True) if b.locator('button.list-pl:has(.nm:text-is("妹妹"))').count() else None; check(b.locator(".hl-menu").count() == 0, "不是房主，沒有移除別人的選單")
    a.click('.hl-nav [data-v=rules]'); check(a.locator(".rules-card .steps li").first.is_visible() and not a.locator(".hl-lm").is_visible(), "規則：獨立一頁"); a.click('.hl-nav [data-v=room]')
    # 設定
    a.click("[data-a='hl.set']"); a.click("[data-a=setBots][data-v='1']"); check(until(lambda: "電腦玩家 1 位" in b.inner_text(".setting-sum")) and until(lambda: a.locator(".hl-bot").count() == 1), "遊戲設定：加一位電腦，座位上出現機器人"); a.click(".hl-df .hl-red"); check(not a.locator(".hl-set").is_visible(), "完成：關掉設定")
    # 重新整理還是同一個頭像
    c.evaluate("localStorage.setItem('mk_av','az-0')"); c.reload(); c.wait_for_selector(".lobby-code"); check(av(c, "妹妹") == "sp-3", "重新整理回到房間，頭像不變")
    # 帶進遊戲
    a.click("[data-a=start]"); a.wait_for_selector(".spx", timeout=12000); a.wait_for_timeout(900)
    ims = a.evaluate("() => [...document.querySelectorAll('.sxav img')].map(i => i.getAttribute('src'))"); check(any("av/qk-owl" in x for x in ims) and any("av/mq-6" in x for x in ims) and any("player-3" in x for x in ims), "璀璨寶石：三個人都是自己選的頭像（自己遊戲的用原圖）")
    bot = [x for x in ims if "splendor/img" in x and "player-3" not in x]; check(len(bot) >= 1, "電腦玩家用沒有人選的璀璨寶石頭像")
    a.evaluate("window.MK_TEST_END()"); until(lambda: a.locator("[data-a=restart]").count()); a.locator("[data-a=restart]").first.click(); a.wait_for_selector(".lobby-code"); check(av(a, "弟弟") == "mq-6" and a.locator(".hl-room.t-room").count() == 1, "返回房間：頭像還在，回到房間那一頁")
    a.click("[data-a=lobbyTab][data-v=poker]"); a.click("[data-a=pickGame][data-v=big2]"); a.wait_for_timeout(400); a.click("[data-a=start]"); a.wait_for_selector(".pt-seat"); seats = a.evaluate("() => [...document.querySelectorAll('.pt-seat .fc img')].map(i => i.getAttribute('src').split('/').pop().split('.')[0]).sort()")
    check(set(["qk-owl", "mq-6", "sp-3"]) <= set(seats) and any(x.startswith("bot-") for x in seats), "大老二：座位上是自己的頭像，電腦玩家是機器人 " + str(seats))
    a.evaluate("window.MK_TEST_END()"); until(lambda: a.locator("[data-a=restart]").count()); a.locator("[data-a=restart]").first.click(); a.wait_for_selector(".lobby-code")
    # 房主離開：新房主接手，頭像都還在
    a.click("[data-a=leave]"); check(until(lambda: b.locator(".list-pl").count() == 2 and (b.locator("[data-a=start]").count() or c.locator("[data-a=start]").count()), 15000) and av(b, "妹妹") == "sp-3" and av(c, "弟弟") == "mq-6", "房主離開後換人當房主，頭像都還在")
    check(a.locator(".hl-home").count() == 1, "離開房間回到首頁")
    # 移除玩家
    h, g = (b, c) if b.locator("[data-a=start]").count() else (c, b); h.click(".list-pl:not(.me)"); h.click(".hl-menu [data-a=kick]"); check(until(lambda: g.locator(".hl-home").count() == 1) and h.locator(".list-pl").count() == 1, "移除玩家：他回到首頁")
    d = page(url="/?room=0001"); d.fill("#name", "路人"); d.click(".hl-door .hl-red"); check(until(lambda: "找不到這個房間" in d.inner_text("#toast")) and until(lambda: d.locator("#room").is_visible()), "邀請的房間不在了：說明原因，並可以改填房號")
    # 魔女的佳釀、13道線索、眾說紛雲的八位人物：選好進房間，大家看得到、重新整理不變；兩個人選同一位，後來的人換成另一位
    for p in (a, b, c, d): p.close()
    for g, nm, pre in FACES8:
        one = pre + "-5"; x = page(); x.click(".hl-chg"); x.click('.hl-chips [data-v=%s]' % g); x.click('.hl-avs [data-v=%s]' % one); x.click(".hl-pf .hl-red")
        check(x.evaluate("localStorage.mk_av") == one and one in x.locator(".hl-mine .f").get_attribute("src"), "選了%s的頭像（%s），首頁換掉" % (nm, one))
        x.fill("#name", "鴉"); x.click("[data-a=create]"); x.wait_for_selector(".lobby-code"); code = x.inner_text(".lobby-code").strip()
        y = page(one); y.fill("#name", "蜂"); y.fill("#room", code); y.click("[data-a=join]"); y.wait_for_selector(".lobby-code")
        check(until(lambda: x.locator(".list-pl").count() == 2), "第二個人加入")
        yv = av(y, "蜂"); check(av(x, "鴉") == one and av(y, "鴉") == one, "選了 %s 進房間，大家都看得到" % one)
        check(yv != one and yv.startswith(pre + "-") and until(lambda: av(x, "蜂") == yv), "兩個人選同一個 %s：後來的人換成%s的另一位（%s），大家看到的一樣" % (one, nm, yv))
        x.reload(); x.wait_for_selector(".lobby-code"); check(until(lambda: av(x, "鴉") == one and av(x, "蜂") == yv), "重新整理後，兩個人的%s頭像都不變" % nm)
        y.reload(); y.wait_for_selector(".lobby-code"); check(until(lambda: av(y, "蜂") == yv and av(y, "鴉") == one), "後來的人重新整理，頭像也不變")
        for p in (x, y): p.close()
    # 八個人：手機放得下，全部頭像都不同
    ps = [page("ab-0") for _ in range(8)]; ps[0].fill("#name", "玩家1"); ps[0].click("[data-a=create]"); ps[0].wait_for_selector(".lobby-code"); code = ps[0].inner_text(".lobby-code").strip()
    for i, p in enumerate(ps[1:]): p.fill("#name", ["WWWWWWWWWWWW", "十二個字的暱稱看看會不會", "玩家4", "玩家5", "玩家6", "玩家7", "玩家8"][i]); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code")
    until(lambda: ps[0].locator(".list-pl").count() == 8); av8 = ps[0].evaluate("() => MK_UI.S().players.map(p => p.av)"); check(len(set(av8)) == 8, "八個人都想要同一個頭像：分到八個不同的 " + str(av8))
    OVER = "() => { const W = innerWidth, o = []; document.querySelectorAll('.hall *').forEach(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.width && c.visibility !== 'hidden' && !e.closest('.hl-chips,.hl-signs,svg,.sr-only') && (r.right > W + 1 || r.left < -1)) o.push(e.className + ' ' + Math.round(r.left) + '~' + Math.round(r.right)); }); return [document.documentElement.scrollWidth > W + 1, o.slice(0, 5)]; }"
    SMALL = "() => [...document.querySelectorAll('.hall button, .hl a')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.width < 43.5 || r.height < 43.5) && !e.closest('.shut'); }).map(e => (e.className || e.dataset.a) + ' ' + Math.round(e.getBoundingClientRect().width) + '×' + Math.round(e.getBoundingClientRect().height)).slice(0, 6)"
    TINY = "() => { const o = new Set(), w = document.createTreeWalker(document.querySelector('.hall'), 4); let n; while ((n = w.nextNode())) { const e = n.parentElement; if (n.textContent.trim() && e.getClientRects().length && !e.closest('.sr-only,svg') && parseFloat(getComputedStyle(e).fontSize) < 13) o.add(n.textContent.trim().slice(0, 12) + ' ' + getComputedStyle(e).fontSize); } return [...o].slice(0, 6); }"
    p = ps[0]
    for w, h0 in ((390, 844), (375, 667), (360, 640), (320, 568), (412, 915), (768, 1024), (1000, 600), (1280, 720), (1440, 900), (1920, 1080)):
        p.set_viewport_size({"width": w, "height": h0}); bad = []
        for t in ("room", "shelf", "rules", "set", "av"):
            if t in ("room", "shelf", "rules"):
                if w < 1000: p.click('.hl-nav [data-v=%s]' % t)
                elif t == "rules": p.click(".hl-m [data-a=rulesJump]")
            else: p.evaluate("a => { const b = document.createElement('button'); b.dataset.a = a; document.body.appendChild(b); b.click(); b.remove(); }", "hl." + t)
            p.wait_for_timeout(120); r = p.evaluate(OVER); s = p.evaluate(SMALL); y = p.evaluate(TINY)
            if r[0] or r[1] or s or y: bad.append((t, r, s, y))
            if t in ("set", "av"): p.evaluate("() => { const e = document.querySelector('.hl-set:not(.shut) .hl-x, .hl-pick > .hl-x'); if (e) e.click(); }")
            if t == "rules" and w >= 1000: p.click(".hl-rules .hl-x")
        if w < 1000: p.click('.hl-nav [data-v=room]')
        check(not bad, "%d×%d：沒有超出畫面、按鈕夠大、字至少 13px %s" % (w, h0, bad or ""))
    br.close()
print("頁面錯誤：", errs or "沒有"); print("失敗：", fails or "沒有"); sys.exit(1 if fails or errs else 0)
