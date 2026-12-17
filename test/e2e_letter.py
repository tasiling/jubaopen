"""情書的瀏覽器測試：2～4 人從頭玩到最後排名、八種牌各出一次、秘密、保密、這輪結束、開場、每種寬度的版面量測。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_letter.py 截圖資料夾 [分組名稱]
分組：shot 截圖、size 輪到我的尺寸、views 其他畫面的尺寸、look 各種情況各一張、states、flow 八種牌、secret 秘密與保密、full 整局。都不寫就全部跑
開場另外測：測試站用 --intro 建置、開在 8802，再加分組名稱 intro"""
import io, json, os, sys, time, pathlib, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/letter"); OUT.mkdir(parents=True, exist_ok=True); only = sys.argv[2:]
fails, errs = [], []
NAMES = ["全零", "莉安", "奧斯卡", "艾琳"]; LONG = ["超級無敵長名字的小琪姐", "安琪拉・瓦倫丁女士本人", "WWWWWWWWWWWW", "小滿"]
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def sec(k): return not only or k in only

# 量測：捲動、字級、按鈕高度、對比、互相蓋住、文字被切掉
MEASURE = """() => { const W = innerWidth, H = innerHeight, de = document.documentElement, root = document.querySelector('.lt-ly') || document.querySelector('.lt-app');
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && c.opacity !== '0'; };
  const name = e => (e.id || e.className || e.tagName) + '「' + e.textContent.trim().slice(0, 12) + '」', o = { scroll: [], small: [], tiny: [], clip: [], over: [] };
  if (de.scrollHeight > H + 1 || de.scrollWidth > W + 1) o.scroll.push(de.scrollWidth + 'x' + de.scrollHeight);
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('ve')) return; const r = b.getBoundingClientRect(); if (r.height < 43.5) o.small.push(name(b) + r.height.toFixed(0)); if (r.bottom > H + 1 || r.right > W + 1 || r.left < -1) o.clip.push('出界 ' + name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e) || e.closest('[style*="display: none"]')) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12.99) o.tiny.push(name(e) + f);
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1 || r.bottom > H + 1) o.clip.push('文字出界 ' + name(e));
    for (let p = e; p && p !== root; p = p.parentElement) { const c = getComputedStyle(p); if (c.overflow === 'hidden' && !p.matches('.nm, .ev span, .lt-now')) { const q = p.getBoundingClientRect(); if ((r.bottom > q.bottom + 1.5 || r.right > q.right + 1.5 || r.left < q.left - 1.5) && !e.closest('.rb')) { o.clip.push('被切 ' + name(e)); break; } } } }
  const bl = [...root.querySelectorAll('.hd, .sts > *, .ev, .es, .es .fc, .es .dkg, .ex, .tt:not(.sd .tt), .ac, .me, .sb, .lt-hc, .gone, .sc, .ft, .go, .rt2, .le1, .et, .sr, .why, .rc, .ro2 li, .ft2, .rks li, .rks + *, .lk1, .wt1, main.im > *, .if, .le h3, .le .k, .lc, .le .re, .pg, .mt')].filter(vis); bl.forEach((a, i) => bl.slice(i + 1).forEach(b => { if (a.contains(b) || b.contains(a)) return; const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 5 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3) o.over.push(name(a) + ' ╳ ' + name(b)); }));
  root.querySelectorAll('.gc').forEach(g => { const a = g.querySelector('strong').getBoundingClientRect(), r = g.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(g.querySelector('strong')); if (rg.getBoundingClientRect().width > r.width - 2) o.clip.push('猜牌名稱太寬'); });
  root.querySelectorAll('.st').forEach(s => { const k = [...s.querySelectorAll('.lt-av,.nm,.sl,.tgs,.ms')].filter(vis).map(e => [e.className, e.getBoundingClientRect()]); k.forEach(([c, r], i) => k.slice(i + 1).forEach(([d, q]) => { if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1.5) o.over.push('玩家 ' + c + ' ╳ ' + d); })); });
  const lt = root.querySelector('.ls2 p'), ee = root.querySelector('.et .ee'); const lr = lt && document.createRange(); if (lr) lr.selectNodeContents(lt); if (lt && ee && lr.getBoundingClientRect().bottom > ee.getBoundingClientRect().top + 4) o.over.push('信上的字被信封蓋住'); root.querySelectorAll('.ro2 li, .rks li, .sr, .wh').forEach(e => { if (e.scrollWidth > e.clientWidth + 2) o.over.push('擠出 ' + name(e)); });
  o.hand = [...root.querySelectorAll('.lt-hc')].map(e => { const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }).join(' '); Object.keys(o).forEach(k => { if (Array.isArray(o[k])) { o[k] = [...new Set(o[k])]; if (!o[k].length) delete o[k]; } }); return o; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=(1280, 720), dpr=1):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr).new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); return p
    def until(f, ms=8000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.08)
        return False
    def game(n, names=NAMES, dpr=1, goal=4):
        urllib.request.urlopen(BASE + "/_reset"); ps = [page(dpr=dpr if i == 0 else 1) for i in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','letter')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        until(lambda: a.locator(".list-pl").count() == n); a.click('[data-a=setQ][data-v="%d"]' % goal); a.wait_for_timeout(400); a.click("[data-a=start]")
        until(lambda: all(p.locator(".lt-app").count() for p in ps)); return ps
    def room(a, body, arg=None): return a.evaluate("(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id), L = M.letter; " + body + " })", arg)
    # 固定局面：改房主那邊的房間狀態，畫面資料仍由正式引擎產生
    def setup(a, hand=(1, 7), played=((3,), (1, 4), (2,), (8,)), others=(5, 5), safe=(1,), out=(3,), tokens=(2, 2, 1, 0), last=("莉安 出了侍女，受到保護", 4), deck=6, rnd=4, face=(), left=32.6):
        room(a, """ms.order = ids.slice(); ms.round = x.rnd; ms.turn = ids[0]; ms.step = "play"; ms.out = {}; ms.safe = {}; ms.hands = {}; ms.secret = {}; ms.roundWin = null; ms.faceUp = x.face;
          ids.forEach((id, i) => { ms.played[id] = (x.played[i] || []).slice(); ms.tokens[id] = x.tokens[i]; if (x.out.includes(i)) ms.out[id] = true; if (x.safe.includes(i)) ms.safe[id] = true; ms.hands[id] = i ? (ms.out[id] ? [] : [x.others[i % 2]]) : x.hand.slice(); });
          ms.deck = [1, 1, 2, 3, 6, 4, 5, 1, 1].slice(0, x.deck); ms.burn = 1; ms.last = x.last ? { text: x.last[0], card: x.last[1], by: ids[1] } : null; r.clearTimer(); r.setTimer(x.left * 1000, "p_turn"); return true;""",
             dict(hand=hand, played=played, others=others, safe=safe, out=out, tokens=tokens, last=last, deck=deck, rnd=rnd, face=face, left=left)); a.wait_for_selector(".lt-app", timeout=6000); a.wait_for_timeout(350)
    def size(p, s): p.set_viewport_size({"width": s[0], "height": s[1]}); p.wait_for_timeout(260)
    def measure(p, label):
        p.evaluate("Promise.race([new Promise(r => setTimeout(r, 900)), Promise.all(document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().endTime < 5000).map(a => a.finished.catch(() => 0)))]).then(() => 1)") # 動畫結束再量，最多等 0.9 秒
        m = p.evaluate(MEASURE); h = m.pop("hand", ""); check(not m, label + "（手牌 " + h + "）" + (json.dumps(m, ensure_ascii=False) if m else ""))
    def guard(a, seat=2, g=5): # 點衛兵 → 點玩家 → 猜
        if not a.locator("#lth-0.on").count(): a.click("#lth-0")
        if not a.locator("#lts-%d.on" % seat).count(): a.click("#lts-%d" % seat)
        if g and not a.locator("#ltg-%d.on" % g).count(): a.click("#ltg-%d" % g)
    fresh = lambda a: a.evaluate("window.MK_VIEWS.letter.reset(), window.MK_UI.render()")
    ready = lambda a: a.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => 0))]).then(() => 1)")

    if sec("shot"): # 給人看的截圖：四個人、正在打出衛兵猜牌
        ps = game(4, dpr=2); a = ps[0]
        for nm, s in (("desk", (1280, 720)), ("phone", (390, 664))):
            size(a, s); setup(a); fresh(a); ready(a); a.screenshot(path=str(OUT / f"{nm}-1-pick.png")); guard(a); a.mouse.move(2, 2); a.wait_for_timeout(350); a.screenshot(path=str(OUT / f"{nm}-2-guess.png")); measure(a, nm + " 猜牌")
        [p.context.close() for p in ps]
    # 文字對比：把字藏起來拍底圖，再和字的顏色逐一比
    def contrast(p, label):
        items = p.evaluate("""() => { const root = document.querySelector('.lt-ly') || document.querySelector('.lt-app'), o = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement, c = getComputedStyle(e), rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 2 || c.visibility === 'hidden' || e.closest('.rb, .bt1')) continue; let op = 1; for (let q = e; q; q = q.parentElement) op *= +getComputedStyle(q).opacity; o.push([n.textContent.trim().slice(0, 12), c.color.match(/[\\d.]+/g).slice(0, 3).map(Number), op, r.left, (r.top + r.bottom) / 2 - parseFloat(c.fontSize) * .45, r.right, (r.top + r.bottom) / 2 + parseFloat(c.fontSize) * .45]); } return o; }""")
        p.add_style_tag(content=".ltx, .ltx * { color: transparent !important; } .ltx .li { visibility: hidden; }"); p.wait_for_timeout(250); im = Image.open(io.BytesIO(p.screenshot())).convert("RGB"); p.evaluate("document.head.querySelector('style:last-of-type') && [...document.querySelectorAll('style')].filter(s => s.textContent.includes('color: transparent !important; } .ltx .li')).forEach(s => s.remove())"); k = im.width / p.viewport_size["width"]
        lum = lambda c: sum(w * ((v / 255 / 12.92) if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4) for w, v in zip((.2126, .7152, .0722), c)); bad = []; low = 99
        for t, c, op, x0, y0, x1, y1 in items:
            if x1 * k < 1 or y1 * k < 1 or x0 * k > im.width - 1 or y0 * k > im.height - 1: continue
            b = im.crop((max(0, int(x0 * k)), max(0, int(y0 * k)), min(im.width, int(x1 * k) + 1), min(im.height, int(y1 * k) + 1))).resize((24, 8), Image.BOX); rs = []
            for px in [b.getpixel((i, j)) for i in range(24) for j in range(8)]:
                f = [op * a + (1 - op) * q for a, q in zip(c, px)]; a, q = sorted((lum(f), lum(px)), reverse=True); rs.append((a + .05) / (q + .05))
            r = sorted(rs)[len(rs) // 5]; low = min(low, r)
            if r < 4.5: bad.append("%s %.1f" % (t, r))
        check(not bad, label + "：文字對比最低 %.1f" % low + (" " + json.dumps(bad, ensure_ascii=False) if bad else ""))
    SIZES = [(360, 640), (390, 664), (390, 844), (768, 1024), (1024, 768), (1280, 720), (1440, 900), (1920, 1080)]
    if sec("size"): # 每種寬度 × 2、3、4 人 × 選牌前／猜牌中，名字很長、打過很多張
        for n in (2, 3, 4):
            ps = game(n, names=LONG); a = ps[0]; many = {2: ((3, 1, 4, 2), (1, 4, 1, 2, 5, 3, 1, 1)), 3: ((3, 4), (1, 4, 2, 1), (2, 1, 5, 3)), 4: ((3, 1), (1, 4, 1), (2, 5, 1), (4, 1, 3, 8))}[n]
            for s in SIZES:
                size(a, s); setup(a, played=many, safe=() if n == 2 else (1,), out=(3,) if n == 4 else (), face=(1, 3, 6) if n == 2 else (), last=(LONG[0] + " 出了衛兵，猜 " + LONG[1] + " 是伯爵夫人，沒猜中", 1), deck=2); fresh(a); ready(a)
                measure(a, "%d 人 %dx%d 選牌" % (n, *s)); guard(a, seat=1 if n == 2 else 2); a.mouse.move(1, 1); a.wait_for_timeout(250); measure(a, "%d 人 %dx%d 猜牌" % (n, *s))
                if s in ((360, 640), (1280, 720), (1024, 768)): contrast(a, "%d 人 %dx%d" % (n, *s))
                a.screenshot(path=str(OUT / ("z%d-%d.png" % (n, s[0] * 10000 + s[1]))))
            [p.context.close() for p in ps]
    # 讓某個人出牌（由正式引擎處理），其他人的畫面自然收到結果
    def act(a, who, card, target=None, guess=0): room(a, "L.act(r, ids[x.who], 'play', { card: x.card, target: x.target == null ? '' : ids[x.target], guess: x.guess });", dict(who=who, card=card, target=target, guess=guess)); a.wait_for_timeout(350)
    def turn(a, who, hands, **kw): # 輪到 who；hands 是每個人的手牌
        setup(a, **kw); room(a, "ms.turn = ids[x.who]; ids.forEach((id, i) => { ms.hands[id] = x.hands[i].slice(); }); r.clearTimer(); r.setTimer(32600, 'p_turn');", dict(who=who, hands=hands)); a.wait_for_timeout(300)
    if sec("look"): # 別人的回合、信、這輪結束、排名：各拍一張
        ps = game(4, dpr=1); a, b = ps[0], ps[1]
        V = (("desk", (1280, 720)), ("phone", (390, 664)))
        def snap(p, nm, wait=1900):
            p.wait_for_timeout(wait)
            for d, s in V: size(p, s); ready(p); p.wait_for_timeout(1900); measure(p, d + " " + nm); p.screenshot(path=str(OUT / f"{d}-{nm}.png"))
        none = dict(safe=(), out=(), played=((3,), (1,), (2,), (4,)), tokens=(2, 2, 1, 0))
        turn(a, 1, [[7], [2, 5], [6], [3]], **none); fresh(a); snap(a, "wait", 100)
        act(a, 1, 2, 0); snap(b, "letter-priest"); snap(a, "wait-peek", 100)
        turn(a, 1, [[7], [3, 5], [6], [3]], **none); act(a, 1, 3, 0); snap(a, "letter-baron", 100); a.click("#ltb-ok"); snap(a, "wait-after", 100)
        turn(a, 2, [[7], [3], [6, 5], [3]], **none); act(a, 2, 6, 0); snap(a, "wait-king", 100)
        turn(a, 2, [[7], [3], [1, 5], [3]], **none); act(a, 2, 1, 0, 7); snap(a, "wait-out", 100)
        turn(a, 0, [[4, 7], [1], [6], [3]], **{**none, "out": (1, 3), "deck": 0}); act(a, 0, 4); snap(a, "round-2", 100)
        turn(a, 0, [[4, 6], [6], [2], [3]], **{**none, "deck": 0, "tokens": (1, 2, 1, 0), "played": ((1,), (5,), (2,), (4,))}); act(a, 0, 4); snap(a, "round-4", 100)
        turn(a, 0, [[1, 7], [1], [6], []], **{**none, "out": (1, 3)}); act(a, 0, 1, 2, 6); snap(a, "round-1", 100)
        turn(a, 0, [[4, 7], [1], [6], [3]], **{**none, "tokens": (3, 2, 1, 0), "out": (1, 3), "deck": 0}); act(a, 0, 4); snap(a, "end-last", 100)
        if a.locator("#ltb-rank").count(): a.click("#ltb-rank")
        snap(a, "rank", 100); b.wait_for_timeout(200); size(b, (390, 664)); b.wait_for_timeout(7500); b.screenshot(path=str(OUT / "phone-rank-guest.png"))
        [p.context.close() for p in ps]
    if "intro" in only: # 開場：測試站要用 --intro 建置，另外開在 8802
        BASE = "http://localhost:8802"; urllib.request.urlopen(BASE + "/_reset")
        for n in (4, 2, 3):
            urllib.request.urlopen(BASE + "/_reset"); ps = [page() for _ in range(n)]; a = ps[0]; a.evaluate("localStorage.setItem('mk_lastMode','letter')"); a.fill("#name", NAMES[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
            for p, nm in zip(ps[1:], NAMES[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
            until(lambda: a.locator(".list-pl").count() == n); a.wait_for_timeout(300); a.click("[data-a=start]"); check(until(lambda: all(p.locator(".lt-app.in").count() for p in ps)), "%d 人：開場是情書自己的畫面" % n)
            room(a, "r.clearTimer(); r.setTimer(60000, 'intro');"); check("只靠一張手牌，把情書送到公主手上！" in a.inner_text(".lt-app"), "開場有一句介紹")
            for p in ps[1:3]: p.click("#ltn-go")
            check(until(lambda: a.locator(".rd1 .ok").count() == min(2, n - 1)), "看得到誰準備好了"); check(ps[1].locator("#ltn-go[disabled]").count() == 1 and "等大家準備好" in ps[1].inner_text("#ltn-go"), "按過之後按鈕鎖住，寫等大家準備好")
            for s in SIZES: size(a, s); ready(a); a.wait_for_timeout(900); measure(a, "開場 %d 人 %dx%d" % (n, *s)); a.screenshot(path=str(OUT / ("intro%d-%d.png" % (n, s[0]))))
            if n == 4: size(a, (1280, 720)); contrast(a, "開場")
            for p in ps: p.locator("#ltn-go:not([disabled])").count() and p.click("#ltn-go")
            check(until(lambda: all(p.locator(".lt-app .sts").count() for p in ps), 6000), "大家都準備好，提早開始"); [p.context.close() for p in ps]
        BASE = os.environ.get("BASE", "http://localhost:8800")
    if sec("views"): # 其他畫面：每種寬度、2～4 人、名字很長
        for n in (2, 3, 4):
            ps = game(n, names=LONG); a = ps[0]; none = dict(safe=(), out=(), face=(1, 3, 6) if n == 2 else (), tokens=(2, 1, 2, 0)); many = ((3, 1, 4), (1, 4, 1, 2, 5) if n == 2 else (1, 4), (2, 1), (4, 1)); hs = [[7], [3], [6], [2]]; alive = [[4, 7], [6], [2], [3]][:n]
            for s in SIZES:
                size(a, s); k = "%d 人 %dx%d " % (n, *s)
                if n == 2: turn(a, 1, [[7], [5, 2]], played=many, **none); act(a, 1, 5, 1); measure(a, k + "別人出完牌"); turn(a, 1, [[7], [1, 3]], played=many, **none); fresh(a); measure(a, k + "別人的回合")
                else: turn(a, 2, [hs[0], hs[1], [6, 5], hs[3]][:n], played=many, **none); act(a, 2, 6, 0); fresh(a); measure(a, k + "別人的回合（交換手牌）"); turn(a, 2, [hs[0], hs[1], [1, 5], hs[3]][:n], played=many, **none); act(a, 2, 1, 0, 7); measure(a, k + "我出局觀看"); a.screenshot(path=str(OUT / ("w%d-%d.png" % (n, s[0] * 10000 + s[1]))))
                turn(a, 1, [hs[0], [3, 7], hs[2], [2]][:n], played=many, **none); act(a, 1, 3, 0); check(a.locator(".le").count() == 1, k + "比大小的信打開了"); measure(a, k + "信"); a.click("#ltb-ok")
                if s in ((360, 640), (1280, 720)): contrast(a, k + "別人的回合")
                turn(a, 0, alive, played=many, **{**none, "deck": 0}); act(a, 0, 4); measure(a, k + "這輪結束，大家都還在")
                if s in ((360, 640), (1280, 720)): contrast(a, k + "這輪結束")
                turn(a, 0, [[4, 6], [6], [2], [3]][:n], played=((1,), (5,), (2,), (4,)), **{**none, "deck": 0}); act(a, 0, 4); measure(a, k + "這輪結束，兩個人同時拿到")
                if n > 2: turn(a, 0, [[1, 7], [1], [6], []][:n], played=many, **{**none, "out": (1, 3)}); act(a, 0, 1, 2, 6); measure(a, k + "這輪結束，只剩我")
                a.screenshot(path=str(OUT / ("v%d-%d.png" % (n, s[0] * 10000 + s[1]))))
            turn(a, 0, alive, played=many, **{**none, "deck": 0, "tokens": (3, 3, 1, 0)}); act(a, 0, 4); a.click("#ltb-rank")
            for s in SIZES:
                size(a, s); measure(a, "%d 人 %dx%d 最後排名" % (n, *s)); a.screenshot(path=str(OUT / ("k%d-%d.png" % (n, s[0] * 10000 + s[1]))))
                if s in ((360, 640), (1280, 720)): contrast(a, "%d 人 %dx%d 最後排名" % (n, *s))
            [p.context.close() for p in ps]
    if sec("secret"): # 秘密要留得住、換輪才清；別人的手牌不能出現在任何地方
        ps = game(3); a, b, c = ps; size(b, (390, 664)); none = dict(safe=(), out=(), played=((3,), (1,), (2,)), tokens=(0, 1, 0))
        turn(a, 0, [[2, 4], [8], [5]], **none); fresh(a); a.click("#lth-0"); a.click("#lts-1"); a.click("#ltb-go")
        check(until(lambda: a.locator(".le").count() == 1) and "莉安的手牌" in a.inner_text(".le") and "公主" in a.inner_text(".le"), "神父：信上寫莉安的手牌是公主"); check(b.locator(".le").count() == 0 and c.locator(".le").count() == 0, "別人看不到這封信")
        pa = c.evaluate("JSON.stringify(window.MK_UI.S().party)"); check('"hand":[5]' in pa and '"secret":null' in pa and "burn" not in pa and '"hands"' not in pa and '"deck":' not in pa, "旁觀的人收到的資料沒有別人的手牌、牌堆順序、最底下那張牌")
        act(a, 1, 1, 2, 3) if False else (room(a, "ms.hands[ids[1]] = [8, 4];"), act(a, 1, 4)); check(a.evaluate("window.MK_UI.S().party.secret") is None and a.locator(".le").count() == 1 and "公主" in a.inner_text(".le"), "下一個人出牌後，資料裡已經沒有秘密，但是信還留著")
        a.click("#ltb-ok"); check(a.locator(".le").count() == 0 and a.locator("#ltb-sec").count() == 1, "按「知道了」收起來，可以再看一次"); a.click("#ltb-sec"); check("公主" in a.inner_text(".le"), "再打開，內容一樣"); a.keyboard.press("Escape"); check(a.locator(".le").count() == 0, "Esc 也可以收起來")
        LEAK = """() => { const P = window.MK_UI.S().party, me = window.MK_UI.S().me, q = s => [...document.querySelectorAll(s)], bad = [];
          const seats = q('.sts .st'), ids = P.order.filter(i => i !== me); seats.forEach((e, k) => { const v = [...e.querySelectorAll('.mc b')].map(x => +x.textContent).join(), w = (P.played[ids[k]] || []).join(); if (v !== w) bad.push('玩家區的牌不等於打過的牌'); });
          if (q('img').some(i => i.alt)) bad.push('圖片有替代文字'); const NM = { guard: 1, priest: 2, baron: 3, maid: 4, prince: 5, king: 6, countess: 7, princess: 8 };
          q('.es img, .ev img').forEach(i => { const n = NM[(i.src.match(/img\\/(\\w+?)(-s)?\\.webp/) || [])[1]]; if (n && n !== P.last.card) bad.push('中間出現不是剛打出的牌'); });
          q('.hs img').forEach(i => { const n = NM[(i.src.match(/img\\/(\\w+?)(-s)?\\.webp/) || [])[1]]; if (P.hand.indexOf(n) < 0) bad.push('手牌區出現不是我的牌'); }); if (q('.lt-app [hidden], .lt-app input[type=hidden]').length) bad.push('有隱藏欄位'); return [...new Set(bad)]; }"""
        room(a, "ms.hands[ids[2]] = [6, 1]; ms.hands[ids[0]] = [7]; delete ms.safe[ids[0]];"); a.wait_for_timeout(200); act(a, 2, 6, 0)
        for p, w in ((a, "我"), (b, "旁觀的莉安"), (c, "奧斯卡")): m = p.evaluate(LEAK); check(not m, w + "的畫面沒有洩漏手牌" + str(m or ""))
        check(b.locator(".sw i").count() == 2 and b.locator(".sw img").count() == 0 and "國王" in b.inner_text(".es") and "伯爵夫人" not in b.inner_text(".es"), "交換手牌的動畫只有牌背，旁觀的人看不到牌面")
        check(until(lambda: a.evaluate("window.MK_UI.S().party.hand.join()") .startswith("1")), "換到的手牌只有自己看得到")
        rd = a.evaluate("window.MK_UI.S().party.round"); room(a, "ms.deck = []; ms.turn = ids[0]; ms.hands = {}; ids.forEach((id, i) => { ms.hands[id] = [i + 2]; }); ms.hands[ids[0]].push(4); L.act(r, ids[0], 'play', { card: 4 });"); check(until(lambda: a.locator(".lt-app.re").count() == 1), "牌堆抽完：進入這輪結束"); check(a.locator(".fl").count() == 3 and "手牌數字最大" in a.inner_text(".why"), "剩下的手牌翻開，寫出原因")
        room(a, "r.clearTimer(); L.timer(r, 'p_next');"); check(until(lambda: a.evaluate("window.MK_UI.S().party.round") == rd + 1 and a.locator(".sts").count() == 1) and a.locator("#ltb-sec").count() == 0, "新的一輪：秘密清掉")
        # 打開信的時候不會影響別人；自己的回合時信上有倒數
        turn(a, 1, [[7], [3, 5], [4]], **none); act(a, 1, 3, 0); check(a.locator(".le").count() == 1 and b.locator(".le").count() == 1, "男爵：比的兩個人都看到信"); check(c.locator(".le").count() == 0 and "比較小" in c.inner_text(".lt-app"), "旁觀的人只知道誰比較小"); [p.context.close() for p in ps]
        ctx = br.new_context(viewport={"width": 390, "height": 664}, reduced_motion="reduce"); p = ctx.new_page(); p.goto(BASE); p.evaluate("document.body.insertAdjacentHTML('beforeend', '<div class=\\'ltx\\'><span class=\\'fl\\' id=\\'zz\\'></span></div>')"); check(p.evaluate("getComputedStyle(document.getElementById('zz')).animationName") == "none", "系統設定減少動態效果時，動畫會關掉"); ctx.close()
    if sec("full"): # 從頭玩到最後：全部用畫面上的按鈕，2、3、4 個人各一局
        import random
        for n in (2, 3, 4):
            random.seed(n); ps = game(n, goal=2); a = ps[0]; [size(p, (390, 664)) for p in ps[1:]]; used = set(); ends = 0; leak = []; t0 = time.time(); S = lambda p: p.evaluate("(() => { const s = window.MK_UI.S(); return { st: s.status, step: s.party && s.party.step, turn: s.party && s.party.turn, me: s.me, hand: s.party && s.party.hand, deck: s.party && s.party.deckCount, round: s.party && s.party.round }; })()")
            check(n != 2 or a.locator(".fu .mc").count() == 3, "%d 人：開始" % n + ("，看得到移除的三張牌" if n == 2 else ""))
            while time.time() - t0 < 220:
                s = S(a)
                if s["st"] == "ended": break
                if s["step"] == "roundEnd":
                    ok = until(lambda: all(p.locator(".lt-app.re").count() for p in ps), 3000); ends += 1
                    if not ok: leak.append("沒有進入這輪結束")
                    room(a, "if (ms.step === 'roundEnd' && r.status === 'playing') { r.clearTimer(); L.timer(r, 'p_next'); }"); a.wait_for_timeout(250); continue
                for p in ps:
                    if p.locator("#ltb-ok").count(): p.click("#ltb-ok")
                p = next((q for q in ps if S(q)["me"] == s["turn"]), None)
                if not p or S(p)["turn"] != S(p)["me"] or not p.locator("#lth-0").count(): a.wait_for_timeout(80); continue
                try:
                    cs = p.locator(".lt-hc:not([disabled])"); vals = [int(x) for x in p.locator(".lt-hc:not([disabled]) .hn b").all_inner_texts()]; i = vals.index(min(vals, key=lambda v: (v == 8, random.random()))); v = vals[i]
                    if not p.locator(".lt-hc.on").count() or v != 7: cs.nth(i).click(timeout=1500)
                    tg = p.locator('button[data-a="x.target"]')
                    if tg.count(): tg.nth(random.randrange(tg.count())).click(timeout=1500)
                    if p.locator(".gc").count(): p.locator(".gc").nth(random.randrange(7)).click(timeout=1500)
                    p.click("#ltb-go", timeout=1500); used.add(v)
                except Exception as e: leak.append("按不下去：" + str(e).split("\n")[0][:80])
                d = (s["round"], s["deck"], s["turn"]); until(lambda: (lambda z: (z["round"], z["deck"], z["turn"]) != d or z["step"] != "play" or z["st"] != "playing")(S(a)), 4000); a.wait_for_timeout(60)
            check(S(a)["st"] == "ended" and not leak, "%d 人：從頭玩到最後（%d 輪，用過的牌 %s，%.0f 秒）%s" % (n, ends + 1, sorted(used), time.time() - t0, leak or ""))
            check(all(p.locator("#ltb-rank").count() for p in ps), "%d 人：先停在最後一輪的結果" % n); a.click("#ltb-rank"); check(a.locator(".rks li").count() == n and "2/2" in a.inner_text(".rks .fst"), "%d 人：最後排名，第一名 2 個信物" % n); check(a.locator("[data-a=again]").count() == 1 and until(lambda: ps[1].locator(".lt-app.rk").count() == 1, 9000) and ps[1].locator("[data-a=again]").count() == 0 and "等房主決定" in ps[1].inner_text(".lt-app"), "房主可以再玩一次，其他人看到等房主決定")
            a.click("#ltb-last"); check(a.locator(".lt-app.re").count() == 1, "可以再看最後一輪的結果"); a.click("#ltb-rank"); a.click("[data-a=again]"); check(until(lambda: all(p.locator(".sts").count() for p in ps)) and S(a)["round"] == 1 and "0/2" in a.inner_text(".me"), "再玩一次：重新開始，信物歸零"); [p.context.close() for p in ps]
    if sec("flow"): # 八種牌各出一次，全部從畫面上按；再確認鎖住、取消、重複按
        ps = game(4); a = ps[0]; T = lambda f: room(a, "return " + f + ";")
        PLAYS = [(1, 2, 5, "打出衛兵，猜奧斯卡是王子", "ms.out[ids[2]]"), (2, 2, 0, "打出神父，偷看奧斯卡的手牌", "!!ms.secret[ids[0]]"), (3, 2, 0, "打出男爵，和奧斯卡比大小", "!!ms.secret[ids[2]]"), (4, 0, 0, "打出侍女，保護自己", "ms.safe[ids[0]]"), (5, 2, 0, "打出王子，讓奧斯卡重抽", "ms.played[ids[2]].slice(-1)[0] === 5"), (6, 2, 0, "打出國王，和奧斯卡交換手牌", "ms.hands[ids[0]][0] === 5"), (7, 0, 0, "打出伯爵夫人", "ms.last.card === 7"), (8, 0, 0, "打出公主，立刻出局", "ms.out[ids[0]]")]
        for i, (c, t, g, label, ok) in enumerate(PLAYS):
            size(a, (390, 664) if i % 2 else (1280, 720)); setup(a, hand=(c, 2 if c != 2 else 4)); fresh(a); miss = a.inner_text("#ltb-go"); a.click("#lth-0"); w1 = a.inner_text("#ltb-go")
            if t: a.click("#lts-2"); w2 = a.inner_text("#ltb-go")
            if g: check("再猜" in w2 and a.locator("#ltb-go[disabled]").count() == 1, "衛兵：還沒猜時按鈕鎖住，寫「%s」" % w2); a.click("#ltg-%d" % g)
            txt = a.inner_text("#ltb-go").replace("\n", ""); check(miss == "先選一張手牌" and (not t or w1 == "再選一位玩家") and txt == label, "按鈕文字：" + txt); a.click("#ltb-go")
            check(until(lambda: T("ms.last && ms.last.card === %d && ms.last.by === ids[0] && (%s)" % (c, ok))), label + " → 遊戲收到，結果正確")
        size(a, (390, 664)); setup(a, hand=(6, 7)); fresh(a); check(a.locator("#lth-0[disabled]").count() == 1 and "不能出這張" in a.inner_text("#lth-0"), "伯爵夫人和國王：國王鎖住並寫出原因")
        setup(a, hand=(5, 1)); fresh(a); a.click("#lth-0"); a.click("#lts-me"); check("讓自己重抽" in a.inner_text("#ltb-go"), "王子可以選自己"); check(a.locator("button#lts-1").count() == 0 and "受保護" in a.locator(".st").first.inner_text(), "受保護的人不能點，寫明「受保護」")
        setup(a, hand=(1, 3), safe=(1, 2)); fresh(a); a.click("#lth-0"); check("不會有效果" in a.inner_text(".lt-app") and a.locator("#ltb-go[disabled]").count() == 0 and a.locator(".gc").count() == 0, "大家都受保護：寫明沒有效果，仍可打出")
        a.click("#ltb-list"); check(a.locator(".lt-ly .lt tbody tr").count() == 8, "手機可以打開牌張一覽"); measure(a, "手機牌張一覽"); a.screenshot(path=str(OUT / "phone-list.png")); a.keyboard.press("Escape")
        a.click("#ltb-menu"); measure(a, "手機選單"); a.screenshot(path=str(OUT / "phone-menu.png")); a.keyboard.press("Escape"); check(a.locator(".lt-ly").count() == 0, "Esc 關閉浮層")
        [p.context.close() for p in ps]
    if sec("states"): # 輪到我的其他情況，檢查用
        ps = game(4, dpr=1); a = ps[0]
        CASES = {"lock": (dict(hand=(5, 7)), None), "princess": (dict(hand=(8, 3)), "#lth-0"), "nobody": (dict(hand=(3, 1), safe=(1, 2)), "#lth-0"), "prince": (dict(hand=(5, 4), last=("奧斯卡 出了衛兵，猜 全零 是伯爵夫人，沒猜中", 1)), "#lth-0")}
        for nm, s in (("desk", (1280, 720)), ("phone", (390, 664))):
            size(a, s)
            for c, (kw, tap) in CASES.items():
                setup(a, **kw); fresh(a); ready(a)
                if tap: a.click(tap); a.wait_for_timeout(350)
                measure(a, nm + " " + c); a.screenshot(path=str(OUT / f"{nm}-s-{c}.png"))
        [p.context.close() for p in ps]
    br.close()
print("頁面錯誤：", errs or "沒有"); print("失敗：", fails or "沒有"); sys.exit(1 if fails or errs else 0)
