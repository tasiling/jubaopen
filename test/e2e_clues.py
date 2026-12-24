"""13道線索完整瀏覽器測試：2～6 人流程、權限隔離、重連、倒數、連點、版面量測。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_clues.py"""
import json, os, re, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
fails, errs, skipped = [], [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
NAMES = ["小琪", "安琪", "小林", "阿哲", "小雨", "阿凱"]
LONG = ["超級無敵長名字的小琪姐", "安琪拉・瓦倫丁女士本人", "小林", "阿哲", "小雨", "阿凱"]
DESK, PHONE = (1280, 720), (390, 664)
hall.CAST = ["cl-%d" % k for k in range(8)]  # 每個人都選13道線索的玩家人物：遊戲裡名字旁邊要是自己選的那一位

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=DESK):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.urls = []; p.on("request", lambda q: p.urls.append(q.url)); p.goto(BASE); return p
    def until(f, ms=8000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.1)
        return False
    def game(n, names=NAMES, glass=False):
        urllib.request.urlopen(BASE + "/_reset"); ps = [page() for _ in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','clues13')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip(); a.code = code
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        until(lambda: a.locator(".list-pl").count() == n)
        if glass: a.click("[data-a=setC13Acts][data-v=glass]"); time.sleep(.4)
        a.click("[data-a=start]")
        for p in ps: p.wait_for_selector(".cl-app.pick", timeout=9000)
        return ps, code
    def pick(ps):
        for p in ps:
            for t in "PLW": p.locator('.cl-deal [data-v^="%s"]' % t).first.click()
            p.click("#cls")
        for p in ps: p.wait_for_selector(".cl-note", state="attached", timeout=9000)
    def room(a, body, arg=None): return a.evaluate("(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id); " + body + " })", arg)
    def turn(ps): # 輪到誰
        for p in ps:
            if p.locator("#cla-ask:not([disabled])").count(): return p
    def wait_turn(ps): until(lambda: turn(ps) is not None); return turn(ps)
    def close(ps):
        for p in ps: p.context.close()
    def db(path): return json.loads(urllib.request.urlopen(BASE + path).read() or "null")
    def view(code, pid): # 資料庫裡實際下發給某位玩家的整份資料、以及其中的牌局部分
        v = db("/rooms/%s/view/%s.json" % (code, pid)); v = json.loads(v) if isinstance(v, str) else v or {}
        return v, v if "cases" in v else next((x for x in v.values() if isinstance(x, dict) and "cases" in x), None)
    def size(p, s): p.set_viewport_size({"width": s[0], "height": s[1]}); p.wait_for_timeout(250)
    # 版面量測：頁面不捲動、沒有超出畫面、觸控尺寸、字級
    MEASURE = """() => { const de = document.documentElement, W = innerWidth, H = innerHeight, vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('.sr-only'); };
      const root = document.querySelector('.cl-app'); const bt = [...root.querySelectorAll('button')].filter(vis), small = bt.filter(b => { const r = b.getBoundingClientRect(); return (r.height < 43.5 || r.width < 43.5) && !b.closest('.infs'); }).map(b => (b.id || b.className || b.textContent) + ' ' + b.getBoundingClientRect().width.toFixed(0) + 'x' + b.getBoundingClientRect().height.toFixed(0));
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const tiny = new Set(), clip = new Set(); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e) || e.closest('svg')) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) tiny.add(e.className + '|' + n.textContent.trim().slice(0, 12) + ' ' + f); const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); let ell = false; for (let q = e; q && q !== root; q = q.parentElement) { const c = getComputedStyle(q); if (c.textOverflow === 'ellipsis' && c.overflowX === 'hidden') { ell = q.getBoundingClientRect().right <= W + 1; break; } } if (!ell && (r.right > W + 1 || r.left < -1)) clip.add(n.textContent.trim().slice(0, 14)); }
      return { sx: Math.max(de.scrollWidth, document.body.scrollWidth) - W, sy: Math.max(de.scrollHeight, document.body.scrollHeight) - H, small, tiny: [...tiny], clip: [...clip] }; }"""
    CUT = "() => [...document.querySelectorAll('.cl-form .og.whs .opn > span, .cl-form .og:not(.whs) .opn > span:not(.mk), .cl-form .nn > span')].filter(e => e.scrollWidth > e.clientWidth + .5 || e.scrollHeight > e.clientHeight + 2).map(e => e.textContent)"
    TOP = "() => { const W = innerWidth, h = document.querySelector('.cl-top h1').getBoundingClientRect(), n = [...document.querySelectorAll('.cl-top nav > *')].map(e => e.getBoundingClientRect()); return n.length && n[0].left >= h.right && n.every(r => r.right <= W - 9 && r.width >= 43.5); }"
    def measure(p, label, scrolly=0):
        m = p.evaluate(MEASURE)
        check(m["sx"] <= 0 and m["sy"] <= scrolly and not m["clip"], label + "：頁面不捲動、沒有橫向溢出" + ("" if m["sx"] <= 0 and m["sy"] <= 0 and not m["clip"] else " " + json.dumps({k: m[k] for k in ("sx", "sy", "clip")}, ensure_ascii=False)))
        check(not m["small"], label + "：按鈕都有 44px" + ("" if not m["small"] else " " + str(m["small"][:6])))
        check(not m["tiny"], label + "：文字都有 13px" + ("" if not m["tiny"] else " " + str(m["tiny"][:6])))

    only = sys.argv[1:]
    def sec(k): return not only or k in only

    # ── 選起來之後字不能被切掉、標題列的六位數房號要完整 ──
    if sec("cut"):
        ps, code = game(6, ["全零", "小安", "小琪姐", "安琪拉", "阿哲", "四個字名"]); a = ps[0]; check(len(code) == 6, "房號是六位數")
        sizes = ((320, 568), (360, 640), (375, 667), (375, 812), (390, 844), (412, 915), (768, 1024), (1120, 680), (1280, 800), (1440, 900))
        for s in sizes: size(a, s); check(a.evaluate(TOP), "挑案件 %d×%d：標題列沒有被切掉，房號完整" % s)
        size(a, DESK); pick(ps); room(a, "ms.turn = ids[0]; r.clearTimer(); r.setTimer(600000, 'p_turn'); r.changed && r.changed(); return 1"); until(lambda: a.locator("#cla-ask:not([disabled])").count())
        for s in sizes:
            size(a, s); check(a.evaluate(TOP), "主畫面 %d×%d：標題列沒有被切掉，房號完整" % s); bad = []
            for f in ("ask", "accuse"):
                a.click("#cla-" + f); a.wait_for_timeout(100); check(a.evaluate(TOP), "%s %d×%d：標題列沒有被切掉，房號完整" % (f, *s))
                for step in (("",) if f == "ask" else "PLW"):
                    if step: a.click("#clt-" + step)
                    for i in range(a.locator(".cl-form .opn").count()):
                        b = a.locator(".cl-form .opn").nth(i)
                        if b.is_disabled(): continue
                        w0 = b.evaluate("e => e.getBoundingClientRect().width"); b.click(); on = a.locator(".cl-form .opn").nth(i); bad += a.evaluate(CUT)
                        if on.get_attribute("aria-checked") == "true" and abs(on.evaluate("e => e.getBoundingClientRect().width") - w0) > .6: bad.append("寬度變了")
                a.locator("#clx").click(); a.wait_for_timeout(80)
            check(not bad, "%d×%d：對象、顏色、分類、指控的每個選項選起來，字都完整 %s" % (*s, sorted(set(bad)) or ""))
        close(ps)

    # ── 2～6 人：從挑案件、問問題、看線人牌、猜錯到破案 ──
    for n in (2, 3, 4, 5, 6):
        if not sec("n%d" % n): continue
        ps, code = game(n); a = ps[0]; T = "%d人：" % n
        check(all(p.locator(".cl-deal .cl-card").count() == 5 for p in ps), T + "每人 5 張可以挑")
        check(a.locator("#cls[disabled]").count() == 1, T + "沒選滿三類不能交出")
        measure(a, T + "挑案件 1280×720")
        pick(ps)
        ids = room(a, "return ids"); cs = room(a, "return ms.case"); hd = room(a, "return ms.hand"); inf = room(a, "return ms.informant")
        check(len(inf) == {2: 8, 3: 6, 4: 4, 5: 2, 6: 0}[n], T + "線人牌 %d 張" % len(inf))
        # 權限：每位玩家收到的資料、畫面原始碼都不能有自己的案件、別人的手牌、沒看過的線人牌
        okv = okh = True
        for i, p in enumerate(ps):
            v, priv = view(code, ids[i])
            s = json.dumps(v, ensure_ascii=False)
            if priv is None: okv = False; print("  找不到視角", list(v)[:8]); continue
            if priv["cases"].get(ids[i]): okv = False
            allowed = set(priv.get("hand") or []) | {c for k, cc in (priv["cases"] or {}).items() for c in (cc or [])}
            hidden = (set(cs[ids[i]]) | {c for o in ids if o != ids[i] for c in hd[o]} | set(inf)) - allowed
            nolist = re.sub(r'"inPlay": ?\[[^\]]*\]', "", s)
            if any('"%s"' % c in nolist for c in hidden): okv = False; print("  洩漏", [c for c in hidden if '"%s"' % c in nolist])
            h = p.evaluate("document.querySelector('.cl-case').outerHTML")
            art = p.evaluate("() => { const K = window.MK_CLUES, o = {}; 'PLW'.split('').forEach(t => K.cards[t].forEach((c, i) => { o[t + i] = c; })); return o; }")
            if any("/" + art[c][2] + ".svg" in h or ">" + art[c][0] + "<" in h or " " + art[c][0] in h for c in hidden): okh = False
        check(all(not re.search(r"/rooms/\d{4,6}(/engine|\.json|/view\.json)", u) and not any("/view/" + o in u for o in ids if o != ids[i]) for i, p in enumerate(ps) if i for u in p.urls), T + "一般玩家的瀏覽器只讀自己的視角")
        check(okv, T + "下發的資料沒有自己的案件、別人的手牌、沒看過的線人牌"); check(okh, T + "案件區原始碼（圖檔、替代文字、標籤）沒有洩漏")
        check(a.locator(".cl-case .rw.me .cl-card.back, .cl-case .rw.me [aria-label*=尚未得知]").count() >= 3, T + "自己的案件是三張牌背")
        measure(a, T + "主畫面 1280×720")
        # 問問題
        t = wait_turn(ps); me = ids[ps.index(t)]
        t.click("#cla-ask"); check(t.locator("#cls[disabled]").count() == 1, T + "還沒選完不能送出")
        until(lambda: all(x[2] for x in hall.faces(t, ".cl-app .og.whs img.cl-av"))); fs = hall.faces(t, ".cl-app .og.whs img.cl-av")
        if n > 2: check(len(fs) == n - 1 and all(x[2] and x[1].startswith("cl-") for x in fs), T + "選擇對象：名字旁邊是各自選的頭像 " + str([x[:2] for x in fs]))
        if n > 2: t.locator("#clw-0").click()
        t.click("#clk-0")
        if n == 2: check(t.locator("#cls[disabled]").count() == 1, T + "沒選左邊或右邊手牌不能送出"); t.click("#clh-R")
        t.evaluate("() => { const b = document.querySelector('#cls'); b.click(); b.click(); b.click(); }")  # 連點三下
        check(until(lambda: all(p.locator(".cl-qa .q").count() == 1 for p in ps)), T + "所有人都看到同一題問答"); time.sleep(.5)
        fs = [hall.faces(p, ".cl-qa .q img.cl-av") for p in ps]; check(all(len(x) == 2 and x[0][1] != x[1][1] and all(y[2] and y[1].startswith("cl-") for y in x) for x in fs), T + "問答：問的人和被問的人，名字旁邊是各自選的頭像 " + str([x[:2] for x in fs[0]]))
        lg = room(a, "return ms.log"); check(len(lg) == 1, T + "連點只送出一題")
        exp = room(a, "const l = ms.log[0]; return M.clues13.seen(ms, l.to, l.side).filter(c => c.slice(1) === '0').length"); check(lg[0]["ans"] == exp, T + "答案正確（%d 張）" % exp)
        if n == 2: check(lg[0]["side"] == "R", T + "送出的是右邊那張手牌")
        check(t.locator(".cl-qa .q.me").count() == 1, T + "跟我有關的問答有底色")
        # 看線人牌
        t = wait_turn(ps); k = ps.index(t)
        if n < 6:
            t.click("#cla-inform"); t.click("#clp-1"); t.click("#cls"); check(until(lambda: t.locator(".cl-tip .cs.one .cl-card").count() == 1), T + "偷看後只在自己畫面顯示內容")
            others = [p for p in ps if p is not t]; nm = t.evaluate("c => window.MK_CLUES.get(c).art", inf[1]); time.sleep(.4)
            check(all(nm + ".svg" not in p.evaluate("(document.querySelector('.cl-tip') || {}).innerHTML || ''") + p.evaluate("document.querySelector('.infs').innerHTML") for p in others), T + "別人只知道他看了 B，看不到內容")
            kn = lambda p: view(code, ids[ps.index(p)])[1].get("known") or []
            check(len(kn(t)) == 1 and kn(t)[0]["card"] == inf[1] and all(not kn(p) for p in others), T + "線人牌內容只下發給看的人")
        else:
            check(a.locator("#cla-inform").count() == 0 and a.locator(".infs").count() == 0, T + "沒有線人牌，也不顯示按鈕"); t.click("#cla-ask"); t.locator("#clw-0").click(); t.click("#clg-M") if t.locator("#clg-M").count() else t.locator(".og.cat .opn").first.click(); t.click("#cls"); time.sleep(.5)
        # 猜錯：確認畫面、公開三張、不淘汰
        t = wait_turn(ps); k = ps.index(t); mine = cs[ids[k]]; t.click("#cla-accuse")
        pool = t.evaluate("() => [...document.querySelectorAll('[data-a=\"x.acc\"]')].length"); wrong = None
        for ty in "PLW":
            t.click("#clt-" + ty); opts = [x for x in t.eval_on_selector_all('[data-a="x.acc"]:not([disabled])', "e => e.map(x => x.dataset.v)")]; w = next((x for x in opts if x not in mine), opts[0]); t.click("#clc-" + w)
        t.click("#cls"); time.sleep(.3)
        check(t.locator(".cl-three .cl-card").count() == 3 and room(a, "return ms.wrong.length") == 0 and room(a, "return ms.turn") == ids[k], T + "第一次按指控只到確認畫面，沒有送出")
        t.evaluate("() => { const b = document.querySelector('#cls'); b.click(); b.click(); }")
        check(until(lambda: all(p.locator(".cl-tip.bad .cl-card").count() == 3 for p in ps)), T + "猜錯：所有人看到是誰、猜哪三張")
        check(room(a, "return ms.wrong.length") == 1 and a.locator(".cl-qa .wr button").count() == 1, T + "猜錯只記一次，列在指控錯誤")
        for _ in range(n - 1): # 輪一圈回到猜錯的人
            x = wait_turn(ps)
            if x is t: break
            room(a, "const id = ms.turn; M.clues13.act(r, id, 'ask', { to: ids.find(i => i !== id), q: 'F', side: 'L' }); r.changed && r.changed(); return true"); time.sleep(.35)
        check(until(lambda: turn(ps) is t), T + "猜錯的人沒有被淘汰，下一輪還能行動")
        # 破案
        t.click("#cla-accuse")
        for ty in "PLW": t.click("#clt-" + ty); t.click("#clc-" + next(c for c in mine if c[0] == ty))
        t.click("#cls"); t.click("#cls")
        check(until(lambda: all(p.locator(".cl-app.end .cl-res .cl-card").count() == 3 for p in ps)), T + "猜對：所有人看到破案畫面和三張案件")
        check(all(p.locator(".cl-case .rw [aria-label*=尚未得知]").count() == 0 for p in ps), T + "破案後公開所有人的案件")
        measure(a, T + "破案 1280×720"); check("你破案了" in t.inner_text(".cl-res"), T + "破案的人看到「你破案了」")
        close(ps)

    # ── 四人：八題、五種記號、重新整理、重連、換局、倒數、長名字 ──
    if sec("state"):
        ps, code = game(4, LONG); a = ps[0]; pick(ps); ids = room(a, "return ids")
        room(a, "const t = ['0', 'M', 'F', '3', 'I', 'O', 'C', 'R']; ms.log = t.map((q, i) => { const by = ids[i % 4], to = ids[(i + 1) % 4]; return { by, to, q, side: null, ans: M.clues13.seen(ms, to, null).filter(c => 0 || /^\\d$/.test(q) ? c[1] === q : true).length % 4 }; }); ms.log[0].ans = 0; ms.turn = ids[0]; r.clearTimer(); r.setTimer(60000, 'p_turn'); return true"); time.sleep(.6)
        check(a.locator(".cl-qa .q").count() == 8, "四人：八題問答都列出"); check("0" in a.locator(".cl-qa .q").last.inner_text(), "四人：0 張有顯示")
        free = a.eval_on_selector_all(".cl-note button:not(.out)", "e => e.map(x => x.dataset.v)")[:4]
        for c, k in zip(free[:3], (1, 2, 3)):
            for _ in range(k): a.click("#cln-" + c)
        kinds = [a.get_attribute("#cln-" + c, "class") for c in free[:4]]
        check(kinds == ["k-x", "k-q", "k-s", ""] and a.locator(".cl-note button.out").count() > 0, "筆記：排除、可疑、最可能、沒有記號、自動劃掉五種狀態都在")
        for _ in range(1): a.click("#cln-" + free[2])
        check(a.get_attribute("#cln-" + free[2], "class") == "", "筆記：第四下回到沒有記號"); [a.click("#cln-" + free[2]) for _ in range(3)]
        o = a.locator(".cl-note button.out").first; c0 = o.get_attribute("class"); o.click(); check(o.get_attribute("class") == c0 and "在" in o.get_attribute("aria-label"), "筆記：自動劃掉的不能改，而且有來源")
        check(ps[1].locator(".cl-note .k-x, .cl-note .k-q, .cl-note .k-s").count() == 0, "筆記：別人看不到我的記號"); check("k-" not in json.dumps(db("/rooms/%s.json" % code)) and "mk_c13" not in json.dumps(db("/rooms/%s.json" % code)), "筆記：沒有上傳")
        measure(a, "長名字 1280×720"); size(a, PHONE); [(a.click("#clv-" + t), a.wait_for_timeout(150), measure(a, "長名字 手機・" + t)) for t in ("note", "case", "qa")]; size(a, DESK)
        # 重新整理：非房主
        b = ps[1]; fb = b.eval_on_selector_all(".cl-note button:not(.out)", "e => e.map(x => x.dataset.v)")[0]; b.click("#cln-" + fb); b.reload(); b.wait_for_selector(".cl-note", timeout=15000) if b.locator(".cl-note").count() or until(lambda: b.locator(".cl-note").count() > 0, 12000) else None
        check(until(lambda: b.get_attribute("#cln-" + fb, "class") == "k-x", 6000), "重新整理：回到同一局，筆記還在"); check(b.locator(".cl-qa .q").count() == 8, "重新整理：問答紀錄還在")
        # 斷線再連
        b.context.set_offline(True); time.sleep(1.2); b.context.set_offline(False); room(a, "r.addLog('測試'); return true")
        ok = until(lambda: b.locator(".cl-qa .q").count() == 8, 6000); a.click("#cla-ask"); a.click("#clw-0"); a.click("#clk-2"); a.click("#cls"); check(until(lambda: b.locator(".cl-qa .q").count() == 9, 20000), "斷線再連：收得到之後的新問答")
        # 倒數歸零換人
        x = room(a, "r.clearTimer(); r.setTimer(1500, 'p_turn'); return ms.turn"); check(until(lambda: room(a, "return ms.turn") != x, 6000), "倒數歸零：自動換下一位"); t = wait_turn(ps); time.sleep(.5); check("時間到" in a.inner_text(".cl-status .ev"), "倒數歸零：最近事件寫出時間到")
        # 表單開著、倒數歸零：表單自動收起
        t.click("#cla-ask"); room(a, "r.clearTimer(); r.setTimer(900, 'p_turn'); return 1"); check(until(lambda: t.locator(".cl-form").count() == 0, 6000), "填到一半時間到：表單收起，不會卡住")
        # 長紀錄、篩選
        room(a, "for (let i = 0; i < 40; i++) ms.log.push({ by: ids[1 + i % 3], to: ids[1 + (i + 1) % 3], q: String(i % 7), side: null, ans: i % 3 }); r.clearTimer(); r.setTimer(60000, 'p_turn'); return 1"); until(lambda: a.locator(".cl-qa .q").count() == 49)
        check(a.locator(".cl-qa .q").count() == 49 and a.evaluate("() => { const l = document.querySelector('.cl-qa .lst'); return l.scrollHeight > l.clientHeight; }"), "長紀錄：只有問答列表自己捲動"); measure(a, "長紀錄 1280×720")
        a.click("#clf-ask"); n0 = room(a, "return ms.log.filter(x => x.by === ids[0]).length"); check(a.locator(".cl-qa .q").count() == n0 > 0 and all(t.startswith("我") for t in a.locator(".cl-qa .q .p").all_inner_texts()) and a.get_attribute("#clf-ask", "aria-pressed") == "true", "篩選：只看我問的（%d 題）" % n0); a.click("#clf-me"); n1 = a.locator(".cl-qa .q").count(); n2 = a.locator(".cl-qa .q.me").count(); check(n1 == n2 and 0 < n1 < 49, "篩選：跟我有關（%d 題）" % n1); a.click("#clf-who"); a.locator(".pop button").first.click(); check(0 < a.locator(".cl-qa .q").count() < 49, "篩選：指定玩家"); a.click("#clf-all")
        # 離線標示
        ps[3].context.close(); check(until(lambda: a.locator(".cl-case small", has_text="離線").count() + a.locator(".cl-case small", has_text="已離開").count() > 0, 45000), "有人斷線：案件列標示離線"); ps.pop()
        # 再玩一次：舊筆記不帶過去
        room(a, "const id = ms.turn; M.clues13.act(r, id, 'accuse', { cards: ms.case[id].slice() }); return 1"); a.wait_for_selector("#cle-again", timeout=9000); a.click("#cle-again")
        if until(lambda: a.locator(".cl-app.intro #cls, .cl-app.pick").count() > 0, 9000):
            if a.locator(".cl-app.intro").count(): a.locator("[data-a=introGo]").click()
            a.wait_for_selector(".cl-app.pick", timeout=15000); room(a, "r.clearTimer(); r.setTimer(300, 'p_pick'); return 1"); check(until(lambda: a.locator(".cl-note").count() == 1, 9000), "挑案件時間到：系統自動挑好並開始")
            check(a.locator(".cl-note .k-x, .cl-note .k-q, .cl-note .k-s").count() == 0 and a.locator(".cl-qa .q").count() == 0, "再玩一次：舊筆記和問答沒有帶過去")
        else: check(False, "再玩一次：沒有進入下一局")
        close(ps)

    # ── 放大鏡規則（可選）──
    if sec("glass"):
        ps, code = game(3, glass=True); a = ps[0]; pick(ps); t = wait_turn(ps); check(t.locator("#cla-pass").count() == 1 and a.locator(".cl-case .gl").count() == 3, "放大鏡規則：顯示每人的放大鏡和結束回合"); measure(t, "放大鏡 1280×720"); t.click("#cla-pass"); check(until(lambda: turn(ps) not in (None, t)), "放大鏡規則：結束回合換下一位"); close(ps)

    # ── 各種尺寸：四人八題＋六人 ──
    if sec("size"):
        for n in (4, 6):
            ps, code = game(n); a = ps[0]; pick(ps)
            room(a, "ms.log = ['0', 'M', 'F', '3', 'I', 'O', 'C', 'R'].map((q, i) => ({ by: ids[i % ids.length], to: ids[(i + 1) % ids.length], q, side: null, ans: i % 4 })); ms.turn = ids[0]; r.clearTimer(); r.setTimer(120000, 'p_turn'); return 1"); time.sleep(.6)
            for s in ((1280, 720), (1440, 900), (1120, 680), (1024, 768), (768, 1024), (390, 664), (360, 640)):
                size(a, s); L = "%d人 %d×%d" % (n, *s); phone = s[0] < 768
                if phone:
                    for t in ("note", "case", "qa"): a.click("#clv-" + t); a.wait_for_timeout(120); measure(a, L + "・" + t)
                else: measure(a, L)
                if s in ((1280, 720), (1440, 900)): check(a.evaluate("() => { const q = [...document.querySelectorAll('.cl-qa .q')], l = document.querySelector('.cl-qa .lst').getBoundingClientRect(); return q.length === 8 && q.every(e => e.getBoundingClientRect().bottom <= l.bottom + 1); }"), L + "：八題同時看得到"); check(a.evaluate("() => { const n = document.querySelector('.cl-note'); const m = document.querySelector('.cl-main').getBoundingClientRect(); return [...n.querySelectorAll('button')].every(b => b.getBoundingClientRect().bottom <= m.bottom); }"), L + "：筆記一次看完")
                if s == (1280, 720) and a.locator("#cla-ask").count():
                    a.click("#cla-ask"); a.wait_for_timeout(120); check(a.evaluate("() => { const s = document.querySelector('.cl-form .say').getBoundingClientRect(); return [...document.querySelectorAll('.cl-form .opn')].every(b => b.getBoundingClientRect().bottom <= s.top + 1); }"), L + "：問問題的選項沒有被預覽列蓋住"); a.locator("#clx").click(); a.wait_for_timeout(80)
                for f in ("ask", "inform", "accuse"):
                    if not a.locator("#cla-" + f).count(): continue
                    a.click("#cla-" + f); a.wait_for_timeout(120)
                    measure(a, L + "・" + {"ask": "問問題", "inform": "看線人牌", "accuse": "指控"}[f])
                    if f == "accuse":
                        for ty in "PLW": a.click("#clt-" + ty); a.locator('[data-a="x.acc"]:not([disabled])').first.click()
                        a.click("#cls"); a.wait_for_timeout(120); measure(a, L + "・確認指控")
                    a.locator("#clx").click(); a.wait_for_timeout(80)
                    if a.locator("#clx").count(): a.locator("#clx").click(); a.wait_for_timeout(80)
            close(ps)

    # ── 對比、鍵盤、減少動態 ──
    if sec("a11y"):
        ps, code = game(4); a = ps[0]; pick(ps); room(a, "ms.log = ['0', 'M'].map((q, i) => ({ by: ids[i], to: ids[i + 1], q, side: null, ans: i })); ms.turn = ids[0]; r.clearTimer(); r.setTimer(120000, 'p_turn'); return 1"); time.sleep(.6)
        CON = """() => { const L = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }, P = s => { const m = s.match(/[\\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; };
          const bg = e => { for (; e; e = e.parentElement) { const c = P(getComputedStyle(e).backgroundColor); if (c[3] > .95) return c; } return [255, 255, 255, 1]; }; const bad = []; const tw = document.createTreeWalker(document.querySelector('.cl-app'), NodeFilter.SHOW_TEXT); let n, k = 0;
          while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement, r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === 'hidden' || e.closest('svg,.sr-only')) continue; k++; const f = P(s.color), b = bg(e), al = f[3], c = f.map((v, i) => i < 3 ? v * al + b[i] * (1 - al) : 1), l1 = L(c), l2 = L(b), q = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700); if (q < (big ? 3 : 4.5)) bad.push(n.textContent.trim().slice(0, 10) + ' ' + q.toFixed(2) + ' ' + e.className); } return [k, bad]; }"""
        check(a.evaluate("() => { const g = e => getComputedStyle(e).backgroundColor, n = g(document.querySelector('.cl-app')); return n === 'rgb(8, 45, 56)' && g(document.body) === n && [...document.querySelectorAll('.cl-top,.cl-case,.cl-foot')].every(e => g(e) === n) && [...document.querySelectorAll('.cl-note,.cl-side,.cl-status')].every(e => g(e) === 'rgba(0, 0, 0, 0)'); }"), "整頁都是同一個深綠底")
        k, bad = a.evaluate(CON); check(not bad, "對比：桌面主畫面 %d 段文字都達標" % k + ("" if not bad else " " + str(bad[:8])))
        a.click("#cla-accuse"); k, bad = a.evaluate(CON); check(not bad, "對比：指控畫面 %d 段文字都達標" % k + ("" if not bad else " " + str(bad[:8]))); a.keyboard.press("Escape"); a.wait_for_timeout(150); check(a.locator(".cl-form").count() == 0 and a.evaluate("document.activeElement.id") == "cla-accuse", "鍵盤：Esc 關閉表單，焦點回到原本的按鈕")
        a.focus("#clb-rules"); a.keyboard.press("Enter"); a.wait_for_timeout(200); check(a.evaluate("!!document.activeElement.closest('[role=dialog]')"), "鍵盤：開規則時焦點在視窗裡"); a.keyboard.press("Escape"); a.wait_for_timeout(200); check(a.evaluate("document.activeElement.id") == "clb-rules", "鍵盤：關閉後焦點回到規則按鈕")
        a.keyboard.press("Tab"); a.wait_for_timeout(80); check(a.evaluate("() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; }"), "鍵盤：焦點框看得見")
        size(a, PHONE); a.focus("#clv-note"); a.keyboard.press("ArrowRight"); a.wait_for_timeout(150); check(a.get_attribute("#clv-case", "aria-selected") == "true", "鍵盤：左右鍵切換手機分頁"); k, bad = a.evaluate(CON); check(not bad, "對比：手機案件頁 %d 段文字都達標" % k + ("" if not bad else " " + str(bad[:8])))
        a.emulate_media(reduced_motion="reduce"); size(a, DESK); check(a.evaluate("() => [...document.querySelectorAll('.cl-app *')].every(e => { const s = getComputedStyle(e); return parseFloat(s.animationDuration) < .02 && s.transitionDuration.split(',').every(d => parseFloat(d) < .02) || s.animationName === 'none' && s.transitionDuration.split(',').every(d => parseFloat(d) < .02); })"), "減少動態：動畫都關掉")
        close(ps)

    real = [e for e in errs if not re.search(r"ERR_|net::|Failed to load", e)]
    check(not real, "沒有程式錯誤" + ("" if not real else " " + str(real[:4])))
    br.close()
print("\n%s" % ("全部通過" if not fails else "失敗 %d 項：\n- " % len(fails) + "\n- ".join(fails))); sys.exit(1 if fails else 0)
