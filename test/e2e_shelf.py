# 遊戲櫃：八個分類、「全部」、兩個篩選（現在的人數能玩、合作遊戲）。先照 README 啟動 fakefb.js（8800），再執行：python3 test/e2e_shelf.py
import json, sys, time, urllib.request
from playwright.sync_api import sync_playwright
BASE = "http://localhost:8800"; bad = []
WANT = {"sing": "音樂殺 接歌 關鍵字接唱 哼唱猜歌", "listen": "猜歌 年代排排站 歌卡比大小 Emoji猜歌 音樂快問快答 歌詞填空 音樂賓果", "draw": "你畫我猜 傳情畫意 一字提示 幽靈筆跡", "talk": "吹牛骰 騙子酒吧 蟑螂撲克 化妝舞會 誰是臥底 風聲",
        "solve": "13道線索 眾說紛雲 出包魔法師", "quick": "UNO 德國心臟病 誰是牛頭王 吸爆鬆餅 情書", "board": "璀璨寶石 花磚物語 演化論 現代藝術 我是大老闆 古堡庸醫 魔女的佳釀 詐賭巫師 柯爾特快車 禁制之島 瘟疫危機 異變奇談", "poker": "台灣麻將 日本麻將 大老二 牌七 撿紅點 十三支 德州撲克 21點 10點半"}
NAMES = ["全部", "開口唱", "聽歌猜歌", "畫圖猜詞", "吹牛臥底", "推理解謎", "輕鬆快玩", "策略桌遊", "麻將撲克"]
def check(ok, t): print(("  ✔ " if ok else "  ✘ ") + t); bad.append(t) if not ok else None
def until(f, s=6):
    t = time.time()
    while time.time() - t < s:
        if f(): return True
        time.sleep(.08)
    return False
CARDS = "() => [...document.querySelectorAll('.gcard')].map(e => [e.querySelector('b').innerText.replace(/\\s/g, ''), e.querySelector('small').innerText])"
TABS = "() => [...document.querySelectorAll('.hl-cats button')].map(e => [e.dataset.v, e.querySelector('span').firstChild.textContent, +e.querySelector('small').innerText, e.classList.contains('on')])"
urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); errs = []
    def page(w=390, h=844): p = br.new_context(viewport={"width": w, "height": h}).new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE); return p
    a = page(); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code"); code = a.inner_text(".lobby-code").strip(); a.click(".hl-nav [data-v=shelf]")
    tab = lambda v: a.click("[data-a=lobbyTab][data-v=%s]" % v); flt = lambda v: a.click("[data-a='hl.flt'][data-v=%s]" % v); names = lambda: [x[0] for x in a.evaluate(CARDS)]
    T = a.evaluate(TABS); check([t[1] for t in T] == NAMES, "分類的名稱和順序：" + "、".join(t[1] for t in T)); seen = []
    for v, want in WANT.items(): tab(v); got = names(); seen += got; check(got == want.split(" "), "%s：%s" % (dict((t[0], t[1]) for t in T)[v], "、".join(got)))
    tab("all"); check(sorted(names()) == sorted(seen) and len(set(seen)) == T[0][2] == sum(t[2] for t in T[1:]), "全部：%d 款，每款剛好在一個分類" % len(seen))
    rng = lambda s: (1, 99) if "1 人也能玩" in s else (int(s.split(" ")[0]), 99) if "人以上" in s else tuple(int(x) for x in s.split(" ")[0].split("～"))
    for n in (1, 2, 5):
        while a.locator(".list-pl").count() < n: p = page(); p.fill("#name", "玩家%d" % a.locator(".list-pl").count()); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code"); k = a.locator(".list-pl").count(); until(lambda: a.locator(".list-pl").count() >= k)
        until(lambda: "%d 人" % n in a.inner_text(".hl-flt"))
        if n == 1: flt("fit")
        c = a.evaluate(CARDS); r = [rng(x[1]) for x in c]; check(until(lambda: "%d 人" % n in a.inner_text(".hl-flt")) and 0 < len(c) < 48 and all(l <= n <= h for l, h in r) and a.evaluate(TABS)[0][2] == len(c), "%d 人時只留能玩的：%d 款，分類旁的數字跟著變" % (n, len(c)))
    a.fill("#gq", "寶石"); check(until(lambda: names() == ["璀璨寶石"]), "搜尋不受篩選影響：5 個人也找得到璀璨寶石"); tab("listen"); check(a.input_value("#gq") == "" and len(names()) == 7, "點分類就清掉搜尋")
    flt("fit"); flt("coop"); check([t for t in a.evaluate(TABS) if t[3]][0][0] == "all" and sorted(names()) == sorted(["一字提示", "禁制之島", "瘟疫危機"]), "合作遊戲：這一類沒有就直接看全部，共三款 " + "、".join(names()))
    tab("poker"); check(a.locator(".hl-none").count() == 1 and "沒有合作遊戲" in a.inner_text(".hl-none"), "分類裡沒有符合的：說清楚 " + a.inner_text(".hl-none")); flt("coop"); check(len(names()) == 9, "關掉篩選就恢復")
    flt("fit"); a.click("[data-a=pickGame][data-v=holdem]"); check(until(lambda: "德州撲克" in a.inner_text(".now-name") if a.locator(".hl-nav [data-v=room]").count() == 0 else a.locator(".gcard.on[data-v=holdem]").count() == 1), "篩選時一樣可以換遊戲"); check(a.locator(".hl-flt .on").count() == 1, "換遊戲後篩選還在")
    for w, h in ((320, 640), (360, 740), (375, 812), (390, 844), (430, 932), (844, 390), (1024, 768), (1100, 800), (1200, 800), (1280, 720), (1440, 900), (1920, 1080)):
        a.set_viewport_size({"width": w, "height": h}); a.wait_for_timeout(120); a.click(".hl-nav [data-v=shelf]") if a.locator(".hl-nav [data-v=shelf]").is_visible() else None; a.wait_for_timeout(80)
        r = a.evaluate("() => { const P = document.querySelector('.hl-shelf').getBoundingClientRect(), o = []; document.querySelectorAll('.hl-cats button, .hl-flt button').forEach(e => { const b = e.getBoundingClientRect(); if (b.left < P.left + 8 || b.right > P.right - 8 || (!e.closest('.hl-cats') && e.scrollWidth > e.clientWidth + 1) || b.height < 44) o.push(e.innerText.replace(/\\s+/g, ' ')); }); document.querySelectorAll('.hl-cats button').forEach(e => { const b = e.getBoundingClientRect(), n = document.createRange(); n.selectNode(e.querySelector('span').firstChild); const N = n.getBoundingClientRect(), S = e.querySelector('small').getBoundingClientRect(), I = e.querySelector('i').getBoundingClientRect(); const hit = (x, y) => x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 2 && x.bottom > y.top + 2; if (Math.min(N.left, S.left) < b.left + 5 || Math.max(N.right, S.right) > b.right - 5 || hit(N, S) || hit(N, I) || I.width < 36) o.push('分類文字貼到框或圖示：' + e.innerText.replace(/\\s+/g, ' ') + ' ' + [N.left - b.left, b.right - Math.max(N.right, S.right)].map(Math.round)); }); const c = document.querySelector('.lobby-code'), v = document.querySelector('.hl-volb'); if (c && v) { const x = document.createRange(); x.selectNodeContents(c); const g = x.getBoundingClientRect(), y = v.getBoundingClientRect(); if (g.width && y.width && g.right > y.left && g.left < y.right && g.bottom > y.top && g.top < y.bottom) o.push('房號被音量鈕蓋住'); } if (document.documentElement.scrollWidth > innerWidth) o.push('整頁超出'); return o; }")
        check(not r, "%d×%d：分類和篩選都在面板裡、字沒有被切到 %s" % (w, h, r or ""))
    k = a.evaluate("async () => { const i = [...document.querySelectorAll('.hl-cats i')], u = getComputedStyle(i[0]).backgroundImage.slice(5, -2), m = new Image(); m.src = u; await m.decode(); return [m.naturalWidth / m.naturalHeight * 3 / 4, new Set(i.map(e => getComputedStyle(e).backgroundPositionX)).size, i.length]; }")
    check(round(k[0]) == 9 and k[1] == 9 and k[2] == 9, "九個分類各有自己的圖示 %s" % k)
    h = urllib.request.urlopen(BASE + "/").read().decode(); import re; og = re.search(r'property="og:image" content="([^"]+)"', h).group(1); head = h[:h.index("<style")] if "<style" in h else h[:9000]
    check(og.startswith("https://jubaopen.joytrove.workers.dev/og.jpg?v=") and "@@" not in og and 'og:title' in head and 'property="og:url"' not in h, "分享縮圖：網址完整、寫在網頁最前面 " + og)
    for f in ("og.jpg", "icon-64.png", "icon-180.png", "icon-512.png", "favicon.ico", "apple-touch-icon.png", "apple-touch-icon-precomposed.png"): r = urllib.request.urlopen(BASE + "/" + f); b = r.read(); check(r.status == 200 and len(b) > 3000, "%s 載得到（%d KB）" % (f, len(b) // 1024))
    check(not errs, "沒有頁面錯誤 " + json.dumps(errs, ensure_ascii=False)); br.close()
print("\n全部通過 ✅" if not bad else "\n%d 項沒過 ❌" % len(bad)); sys.exit(1 if bad else 0)
