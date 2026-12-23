"""化妝舞會的瀏覽器測試（新畫面 src/masq/）：輪到我的截圖、各種尺寸和人數的版面量測、交換和宣告的操作、保密。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_masq.py 截圖資料夾 [分組名稱]
分組：shot 給人看的截圖（6 人、輪到我）、size 尺寸和人數、phase 各階段的版面、act 交換和宣告、game 3、5、8 人一整局（GAMES=3,5,8）、secret 保密。都不寫就全部跑
尺寸可以用環境變數 SIZES=360x640,1280x720、人數 COUNTS=3,6 縮小範圍"""
import io, json, os, re, sys, time, pathlib, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/masq"); OUT.mkdir(parents=True, exist_ok=True); only = sys.argv[2:]
fails, errs = [], []
NAMES = ["全零", "阿福", "小琪", "老吳", "小滿", "小陳", "莉安", "奧斯卡"]
SIZES = [tuple(map(int, s.split("x"))) for s in os.environ.get("SIZES", "360x640,390x664,390x844,768x1024,1024x768,1280x720,1440x900,1920x1080").split(",")]
COUNTS = [int(x) for x in os.environ.get("COUNTS", "3,5,6,8").split(",")]
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def sec(k): return not only or k in only

# 量測：捲動、字級、按鈕高度、文字超出畫面或被切掉、區塊互相蓋住
MEASURE = """() => { const W = innerWidth, H = innerHeight, de = document.documentElement, root = document.querySelector('.mx-ly') || document.querySelector('.mx-app'), o = { scroll: [], small: [], tiny: [], clip: [], over: [] };
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const name = e => (e.id || e.className || e.tagName) + '「' + e.textContent.trim().slice(0, 10) + '」';
  if (de.scrollHeight > H + 1 || de.scrollWidth > W + 1) o.scroll.push(de.scrollWidth + 'x' + de.scrollHeight);
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('ve')) return; const r = b.getBoundingClientRect(); if (r.height < 43.5) o.small.push(name(b) + r.height.toFixed(0)); if (r.bottom > H + 1 || r.right > W + 1 || r.left < -1 || r.top < -1) o.clip.push('出界 ' + name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e)) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12.99) o.tiny.push(name(e) + f);
    if (e.closest('.mx-ev, .nm, .mx-now span')) continue; /* 刻意用刪節號的地方 */ const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1) o.clip.push('文字出界 ' + name(e)); }
  if (!document.querySelector('.mx-ly')) { const bl = [...root.querySelectorAll('.mx-hd > *, .mx-st > *, .bx > .mx-seat, .bx > .mx-ct, .bx > .mx-court, .bx > .mx-mid, .bx > .mx-stg, .bx > .mx-ev, .mx-bt > *, .mx-sd')].filter(vis);
    bl.forEach((a, i) => bl.slice(i + 1).forEach(b => { if (a.contains(b) || b.contains(a)) return; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) o.over.push(name(a) + '×' + name(b)); }));
    root.querySelectorAll('.mx-seat').forEach(s => { const r = s.getBoundingClientRect(); s.querySelectorAll('.nm, .mx-cn, .mx-av, .cw > .mx-cd').forEach(e => { if (!vis(e)) return; const q = e.getBoundingClientRect(); if (q.right > r.right + 1 || q.left < r.left - 1 || q.bottom > r.bottom + 1) o.clip.push('超出玩家框 ' + name(e)); }); }); }
  Object.keys(o).forEach(k => { o[k] = [...new Set(o[k])]; if (!o[k].length) delete o[k]; }); return o; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=(1280, 720), dpr=1):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr, reduced_motion="reduce").new_page() # 量版面時不要有動畫（交換、金幣飛過去）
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
    def game(n, dpr=1, size=(1280, 720)):
        urllib.request.urlopen(BASE + "/_reset"); ps = [page(size, dpr) if i == 0 else page((390, 664)) for i in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','masq')"); a.fill("#name", NAMES[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], NAMES[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        until(lambda: a.locator(".list-pl").count() == n); a.click("[data-a=start]")
        until(lambda: a.evaluate("!!(MK_UI.S().party && MK_UI.S().party.step)")); return ps
    def room(a, body, arg=None): return a.evaluate("(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id), Q = M.masq; " + body + " })", arg)
    # 固定局面：輪到房主、第 9 回合、金幣和法院照設計圖；畫面資料仍由正式引擎產生
    def setup(a, rnd=9, coins=(9, 10, 5, 8, 7, 3, 6, 4), court=12, memo="king", fresh=True, turn=0, left=32.6, last="阿福 將自己和小琪的面具拿到桌下，交換（或假裝交換）", said=()):
        room(a, """r.clearTimer(); ms.opening = false; ms.claim = null; ms.reveal = null; ms.ask = null; ms.queue = []; ms.fines = []; ms.court = x.court;
          const me = MK_UI.S().me, o = ms.order, i = o.indexOf(me); o.forEach((id, k) => { ms.coins[id] = x.coins[(k - i + o.length) % o.length]; });
          ms.memo[me] = { mask: x.memo, fresh: x.fresh }; ms.turn = o[(i + x.turn) % o.length]; ms.turnNo = x.rnd - 1; Q.beginTurn(r); r.clearTimer(); r.setTimer(x.left * 1000, 'p_turn');
          x.said.forEach(c => r.addLog(c[0] + "：「我是" + c[1] + "！」")); if (x.last) r.addLog(x.last);
          ms.last = x.last ? { text: x.last, seq: (ms.last ? ms.last.seq : 0) + 1 } : null; Q.score(r); return true;""", dict(rnd=rnd, coins=list(coins), court=court, memo=memo, fresh=fresh, turn=turn, left=left, last=last, said=[list(c) for c in said]))
        a.wait_for_selector(".mx-app", timeout=6000); until(lambda: a.evaluate("MK_UI.S().party.step === 'turn' && !MK_UI.S().party.open && !document.querySelector('.mx-app.p-opening')")); a.wait_for_timeout(300)
    def size(p, s): p.set_viewport_size({"width": s[0], "height": s[1]}); p.wait_for_timeout(260)
    ready = lambda a: a.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => 0))]).then(() => 1)")
    def measure(p, label):
        m = p.evaluate(MEASURE); check(not m, label + ("：" + json.dumps(m, ensure_ascii=False)[:600] if m else ""))
        if m and os.environ.get("DUMP"): print(p.evaluate("[...document.querySelectorAll('.bx > *')].map(e => { const r = e.getBoundingClientRect(); return e.className.slice(0, 20) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); }).join('\\n')")); p.screenshot(path=str(OUT / "dump.png"))

    # 文字對比：把字藏起來拍底圖，再和字的顏色逐一比（和情書的做法一樣）
    def contrast(p, label):
        items = p.evaluate("""() => { const root = document.querySelector('.mx-ly') || document.querySelector('.mx-app'), o = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement, c = getComputedStyle(e), rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 2 || c.visibility === 'hidden' || c.display === 'none') continue; let op = 1; for (let q = e; q; q = q.parentElement) op *= +getComputedStyle(q).opacity; o.push([n.textContent.trim().slice(0, 12), c.color.match(/[\\d.]+/g).slice(0, 3).map(Number), op, r.left, (r.top + r.bottom) / 2 - parseFloat(c.fontSize) * .45, r.right, (r.top + r.bottom) / 2 + parseFloat(c.fontSize) * .45]); } return o; }""")
        p.add_style_tag(content=".mqx, .mqx * { color: transparent !important; text-shadow: none !important; } .mqx .li, .mqx .mx-dl svg { visibility: hidden; }"); p.wait_for_timeout(250); im = Image.open(io.BytesIO(p.screenshot())).convert("RGB"); p.evaluate("[...document.querySelectorAll('style')].filter(s => s.textContent.includes('color: transparent !important; text-shadow')).forEach(s => s.remove())"); k = im.width / p.viewport_size["width"]
        lum = lambda c: sum(w * ((v / 255 / 12.92) if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4) for w, v in zip((.2126, .7152, .0722), c)); bad = []; low = 99
        for t, c, op, x0, y0, x1, y1 in items:
            if x1 * k < 1 or y1 * k < 1 or x0 * k > im.width - 1 or y0 * k > im.height - 1: continue
            b = im.crop((max(0, int(x0 * k)), max(0, int(y0 * k)), min(im.width, int(x1 * k) + 1), min(im.height, int(y1 * k) + 1))).resize((24, 8), Image.BOX); rs = []
            for px in [b.getpixel((i, j)) for i in range(24) for j in range(8)]:
                f = [op * a + (1 - op) * q for a, q in zip(c, px)]; a, q = sorted((lum(f), lum(px)), reverse=True); rs.append((a + .05) / (q + .05))
            r = sorted(rs)[len(rs) // 5]; low = min(low, r)
            if r < 4.5: bad.append("%s %.1f" % (t, r))
        check(not bad, label + "：文字對比最低 %.1f" % low + (" " + json.dumps(bad, ensure_ascii=False) if bad else ""))

    if sec("shot"): # 給人看的截圖：六個人、輪到我
        ps = game(6, dpr=2); a = ps[0]
        for nm, s in (("desk", (1280, 720)), ("phone", (390, 664))):
            size(a, s); setup(a, said=[("小滿", "皇后")], last="老吳 偷看了自己的面具"); ready(a); a.mouse.move(2, 2); a.screenshot(path=str(OUT / f"{nm}-turn.png")); measure(a, nm + " 輪到我（6 人）"); contrast(a, nm + " 輪到我")
            setup(a, rnd=3, memo="queen", fresh=False, court=0, coins=(9, 10, 5, 12, 8, 1, 6, 4), last="小琪 將自己和阿福的面具拿到桌下，交換（或假裝交換）"); ready(a); a.screenshot(path=str(OUT / f"{nm}-turn-locked.png")); measure(a, nm + " 前 4 回合（6 人）"); contrast(a, nm + " 前 4 回合")
            a.click("#mxb-swap"); a.locator(".mx-seat.can").nth(1).click(); a.mouse.move(2, 2); a.wait_for_timeout(250); a.screenshot(path=str(OUT / f"{nm}-swap.png")); measure(a, nm + " 選好交換對象"); contrast(a, nm + " 選好交換對象")
        [p.context.close() for p in ps]

    if sec("size"):
        for n in COUNTS:
            ps = game(n); a = ps[0]
            for s in SIZES:
                size(a, s); setup(a); measure(a, "%d 人・%d×%d 輪到我" % (n, *s))
                a.click("#mxb-swap"); a.wait_for_timeout(200); measure(a, "%d 人・%d×%d 選交換對象" % (n, *s)); a.keyboard.press("Escape"); a.wait_for_timeout(150)
                setup(a, turn=1); measure(a, "%d 人・%d×%d 別人的回合" % (n, *s))
            [p.context.close() for p in ps]

    if sec("act"):
        ps = game(5); a = ps[0]; size(a, (390, 664)); setup(a)
        a.click("#mxb-swap"); check(a.locator(".mx-seat.can").count() == 4 and a.locator("button.mx-mc").count() == 1, "交換：其他 4 人和中間 1 張可以點")
        check(a.locator("#mxb-real[disabled]").count() == 1, "交換：還沒選對象時，按鈕不能按")
        a.locator(".mx-seat.can").first.click(); t = a.inner_text("#mxb-real").replace("\n", ""); check("交換面具（真的交換）" in t and a.inner_text("#mxb-fake").endswith("（假裝交換）"), "交換：按鈕寫清楚和誰、真的換或假裝換：" + t)
        before = room(a, "return JSON.stringify(ms.card);"); a.click("#mxb-fake")
        check(until(lambda: room(a, "return ms.turnNo;") == 10), "交換：送出後換下一個人"); check(room(a, "return JSON.stringify(ms.card);") == before, "假裝換：面具沒有變")
        setup(a); a.click("#mxb-claim"); a.wait_for_selector(".mx-dg.cl"); check(a.locator(".mx-op").count() == len(room(a, "return ms.setKeys.filter((k, i, l) => l.indexOf(k) === i);")), "宣告：列出這場的面具")
        a.click(".mx-op >> nth=0"); t = a.inner_text("#mxb-ann"); k = room(a, "return ms.setKeys[0];"); check(t.startswith("我要宣告：我是") and room(a, "return Q.constructor && 1;") is not None, "宣告：送出前寫出宣告內容：" + t)
        setup(a, said=[(NAMES[2], "皇后")], last=""); check("說自己是皇后" in a.inner_text(".mx-tb"), "宣告過的人標出「說自己是皇后」")
        setup(a, said=[(NAMES[2], "皇后")], last=NAMES[1] + " 將自己和" + NAMES[2] + "的面具拿到桌下，交換（或假裝交換）"); check("說自己是皇后" not in a.inner_text(".mx-tb"), "之後被換過面具，「說自己是…」就拿掉")
        setup(a, rnd=3); check(a.locator("#mxb-look[disabled]").count() == 1 and a.locator("#mxb-claim[disabled]").count() == 1 and "前 4 個回合只能交換" in a.inner_text("#mxb-look") and "前 4 個回合只能交換" in a.inner_text("#mxb-claim"), "前 4 回合：偷看和宣告鎖住，按鈕上寫出原因")
        [p.context.close() for p in ps]

    # 各階段的局面（直接改房主的遊戲狀態，畫面資料仍由正式引擎產生）：開場、有人宣告（輪到我決定）、翻開、使用能力、最後排名
    BASE_JS = "r.clearTimer(); ms.claim = null; ms.reveal = null; ms.ask = null; ms.queue = []; ms.fines = []; ms.court = 12; const me = MK_UI.S().me, o = ms.order, i = o.indexOf(me), at = k => o[(i + k) % o.length], cs = [9, 10, 5, 8, 12, 3, 6, 4]; o.forEach((id, k) => { ms.coins[id] = cs[(k - i + o.length) % o.length]; }); ms.memo[me] = { mask: 'king', fresh: true }; ms.turnNo = 8; ms.opening = false; const by = at(o.length >= 4 ? 2 : 1), obj = at(o.length >= 4 ? 1 : 2);"
    PHASES = {
        "開場": "ms.turnNo = 0; ms.opening = true; ms.step = 'opening'; r.setTimer(8000, 'p_open');",
        "有人宣告": "ms.card[by] = 'king'; ms.card[obj] = 'queen'; ms.claim = { mask: 'king', by: by, claimers: [obj], qi: 0, queue: [] }; for (let k = 1; k < o.length; k++) ms.claim.queue.push(o[(o.indexOf(by) + k) % o.length]); ms.claim.qi = ms.claim.queue.indexOf(me); ms.step = 'claim'; r.addLog(r.players.find(p => p.id === obj).name + '：「不，我才是國王！」'); r.setTimer(12000, 'p_claim');",
        "翻開面具": "ms.card[by] = 'king'; ms.card[obj] = 'queen'; ms.claim = { mask: 'king', by: by, claimers: [obj], qi: 9, queue: [] }; ms.reveal = { mask: 'king', cards: { [by]: 'king', [obj]: 'queen' }, truth: [by], liars: [obj] }; ms.step = 'reveal'; r.setTimer(4500, 'p_reveal');",
        "間諜偷看後": "const ot = o.filter(x => x !== me); ms.step = 'ask'; ms.ask = { pid: me, kind: 'spy', mask: 'spy', choices: ot.concat(ms.center), target: ot[0], seen: { mine: ms.card[me], theirs: ms.card[ot[0]] } }; r.setTimer(20000, 'p_ask');",
        "弄臣選人": "const ot = o.filter(x => x !== me); ms.step = 'ask'; ms.ask = { pid: me, kind: 'fool', mask: 'fool', choices: ot }; r.setTimer(20000, 'p_ask');",
        "別人用能力": "ms.step = 'ask'; ms.ask = { pid: by, kind: 'witch', mask: 'witch', choices: o.filter(x => x !== by) }; r.setTimer(20000, 'p_ask');",
    }
    def phase(a, k): room(a, BASE_JS + PHASES[k] + " return 1;"); a.wait_for_timeout(250)

    if sec("phase"): # 每個階段在各種尺寸和人數下：不用捲動、字不小於 13px、按鈕夠高、框不互相蓋住
        for n in COUNTS:
            ps = game(n); a = ps[0]
            for s in SIZES:
                size(a, s)
                for k in PHASES:
                    phase(a, k)
                    if k == "弄臣選人": a.locator(".mx-seat.can").nth(0).click(); a.locator(".mx-seat.can").nth(1).click(); a.wait_for_timeout(150)
                    measure(a, "%d 人・%d×%d %s" % (n, *s, k))
            room(a, BASE_JS + "ms.step = 'turn'; ms.turn = at(1); ms.coins[at(2)] = 13; Q.checkEnd(r); return 1;")
            until(lambda: a.locator(".mx-end").count() > 0, 15000)
            for s in SIZES:
                size(a, s); m = a.evaluate(MEASURE); m.pop("scroll", None) # 最後排名人多時可以捲動
                check(not m, "%d 人・%d×%d 最後排名" % (n, *s) + ("：" + json.dumps(m, ensure_ascii=False)[:400] if m else ""))
            [p.context.close() for p in ps]

    if sec("game"): # 3、5、8 人一整局：真假交換、宣告、有人反對、每一種能力、審判官問話、最後排名和再玩一次
        for n in [int(x) for x in os.environ.get("GAMES", "3,5,8").split(",")]:
            ps = game(n); a = ps[0]; me = {p: p.evaluate("MK_UI.S().me") for p in ps}; by = {v: k for k, v in me.items()}; host = me[a]
            st = lambda js: room(a, js)
            ncen = st("return ms.center.length;")
            check(until(lambda: a.locator(".mx-app.p-opening").count() > 0), "%d 人：開場是新畫面" % n)
            check(a.locator(".mx-tb .fc").count() == n + ncen and all(p.locator(".mx-tb .fc").count() == n + ncen for p in ps), "%d 人：開場全部翻開（%d 人＋中間 %d 張）" % (n, n, ncen))
            left = st("return Math.round((r.timerEndsAt - r.now()) / 1000);"); check(7 <= left <= 9, "%d 人：開場倒數 9 秒（%s）" % (n, left))
            st("r.clearTimer(); Q.timer(r, 'p_open'); return 1;")
            check(until(lambda: all(p.locator(".mx-app.p-turn").count() and not p.locator(".fc").count() for p in ps)), "%d 人：時間到面具全部蓋起來" % n)
            # 真的換、假裝換：大家看到的句子和畫面一樣
            texts = []
            for real in (True, False):
                t = by[st("return ms.turn;")]; t.wait_for_selector("#mxb-swap"); t.click("#mxb-swap"); t.locator(".mx-seat.can").first.click()
                tgt = t.locator(".mx-seat.sel").get_attribute("data-id"); c0 = st("return JSON.stringify(ms.card);"); seq = st("return ms.last ? ms.last.seq : 0;")
                t.click("#mxb-real" if real else "#mxb-fake"); until(lambda: st("return ms.last ? ms.last.seq : 0;") != seq)
                c1 = json.loads(st("return JSON.stringify(ms.card);")); c0 = json.loads(c0)
                check((c1[me[t]] == c0[tgt] and c1[tgt] == c0[me[t]]) if real else c1 == c0, "%d 人：%s，面具%s" % (n, "真的換" if real else "假裝換", "交換了" if real else "沒有變"))
                o = [p for p in ps if p is not t][-1]; until(lambda: "交換（或假裝交換）" in o.inner_text(".mx-ev"))
                tx = o.inner_text(".mx-ev")
                for nm in sorted(NAMES[:n] + ["我"], key=len, reverse=True): tx = tx.replace(nm, "某人")
                texts.append(re.sub(r"中間第 ?\d ?張", "某人", tx))
            check(texts[0] == texts[1], "%d 人：真的換和假裝換，別人看到的一模一樣" % n)
            # 宣告（輪到房主，指定面具；別人依序決定）
            def claim(mask, yes=(), coins=None, court=None):
                room(a, "r.clearTimer(); ms.claim = null; ms.reveal = null; ms.ask = null; ms.queue = []; ms.fines = []; ms.shown = {}; const me = MK_UI.S().me; ms.card[me] = x.m; if (ms.setKeys.indexOf(x.m) < 0) ms.setKeys = ms.setKeys.concat([x.m]); if (x.c) ms.order.forEach((id, k) => { ms.coins[id] = x.c[k]; }); if (x.ct !== null) ms.court = x.ct; ms.turn = me; ms.turnNo = 8; Q.beginTurn(r); return 1;", dict(m=mask, c=coins, ct=court))
                a.wait_for_selector("#mxb-claim:not([disabled])"); a.click("#mxb-claim"); a.click(".mx-op[data-v=%s]" % mask); a.click("#mxb-ann")
                until(lambda: st("return ms.step;") != "turn", 6000)
                for _ in range(n + 2):
                    cur = st("return ms.step === 'claim' ? ms.claim.queue[ms.claim.qi] : null;")
                    if not cur: break
                    p = by[cur]; p.wait_for_selector("#mxb-no", timeout=6000); p.click("#mxb-yes" if cur in yes else "#mxb-no")
                    until(lambda: st("return ms.step === 'claim' ? ms.claim.queue[ms.claim.qi] : null;") != cur, 5000)
            coins = lambda: json.loads(st("return JSON.stringify(ms.coins);"))
            others = [i for i in st("return ms.order;") if i != host]
            # 沒人反對：國王拿 3 金幣
            claim("king", coins=[5] * n, court=0); check(until(lambda: coins()[host] == 8), "%d 人：沒人反對，國王拿 3 金幣" % n)
            # 有人反對：大家翻開，說真話的用能力、說謊的付 1 金幣給法院
            st("ms.card[x] = 'queen'; return 1;".replace("x", json.dumps(others[0]))); claim("king", yes=(others[0],), coins=[5] * n, court=0)
            o = [p for p in ps if me[p] not in (host, others[0])][0] if n > 2 else a
            ok = until(lambda: o.locator(".mx-app.p-reveal").count() > 0); check(ok, "%d 人：有人反對就翻開面具" % n + ("" if ok else "：" + st("return JSON.stringify([ms.step, ms.claim, ms.last && ms.last.text]);")))
            check(o.locator(".mx-stg.tru .fc").count() == 1 and o.locator('.mx-seat.lie[data-slot="%s"] .fc' % others[0]).count() == 1 and o.locator(".sl2").count() == 2, "%d 人：翻開時說真話是金框加勾、說謊是虛線框加叉" % n)
            check("真的是國王" in o.inner_text(".mx-bt") and "說謊" in o.inner_text(".mx-bt"), "%d 人：下方寫出翻開的結果" % n)
            st("r.clearTimer(); Q.timer(r, 'p_reveal'); return 1;")
            check(until(lambda: coins()[host] == 8 and coins()[others[0]] == 4 and st("return ms.court;") == 1), "%d 人：國王拿 3 金幣、說謊的人付 1 金幣給法院" % n)
            check(until(lambda: all(p.locator(".fc").count() == 0 and not p.evaluate("MK_UI.S().party.reveal") for p in ps)), "%d 人：翻開結束後，大家的面具又看不到了" % n)
            # 面具翻開給大家看過的人，輪到他時只能交換
            st("r.clearTimer(); ms.turn = x; ms.turnNo = 8; Q.beginTurn(r); return 1;".replace("x", json.dumps(others[0]))); op = by[others[0]]
            check(until(lambda: op.locator("#mxb-look[disabled]").count() and op.locator("#mxb-claim[disabled]").count() and "身分已公開" in op.inner_text("#mxb-look")), "%d 人：翻開過面具的人，輪到他時只能交換，按鈕寫出原因" % n)
            op.click("#mxb-swap"); op.locator(".mx-seat.can").first.click(); op.click("#mxb-fake"); until(lambda: st("return ms.turn;") != others[0])
            # 不需要選擇的能力
            for mk, cs, ct, want in (("queen", [5] * n, 0, 7), ("judge", [5] * n, 6, 11), ("widow", [4] * n, 0, 10), ("peasant", [5] * n, 0, 6), ("thief", [5] * n, 0, 7 if n > 2 else 6)):
                claim(mk, coins=cs, court=ct); ok = until(lambda: coins()[host] == want); check(ok, "%d 人：%s 的能力（%d 金幣）" % (n, mk, want) + ("" if ok else "：" + st("return JSON.stringify([ms.step, ms.coins[MK_UI.S().me], ms.court, ms.last && ms.last.text, r.status]);")))
            # 主教：最有錢的有兩位時自己選
            cs = [5] * n; oi = st("return ms.order;"); cs[oi.index(others[0])] = 9; cs[oi.index(others[-1])] = 9
            claim("bishop", coins=cs, court=0); a.wait_for_selector(".mx-app.p-ask")
            check(a.locator(".mx-seat.can").count() == 2, "%d 人：主教只能點最有錢的兩位" % n)
            a.locator('.mx-seat.can[data-slot="%s"]' % others[-1]).click(); check(a.inner_text("#mxb-ok").startswith("從") and "搶奪 2 枚金幣" in a.inner_text("#mxb-ok"), "%d 人：主教的按鈕寫清楚：%s" % (n, a.inner_text("#mxb-ok")))
            a.click("#mxb-ok"); check(until(lambda: coins()[host] == 7 and coins()[others[-1]] == 7), "%d 人：主教拿走 2 金幣" % n)
            # 女巫：選一個人交換全部金幣
            cs = [3] * n; cs[oi.index(others[0])] = 11; claim("witch", coins=cs, court=0); a.wait_for_selector(".mx-app.p-ask")
            a.locator('.mx-seat.can[data-slot="%s"]' % others[0]).click(); check("交換全部金幣" in a.inner_text("#mxb-ok"), "%d 人：女巫的按鈕寫清楚" % n)
            a.click("#mxb-ok"); check(until(lambda: coins()[host] == 11 and coins()[others[0]] == 3), "%d 人：女巫交換全部金幣" % n)
            # 間諜：偷看自己和另一張，只有間諜看得到；再決定要不要換
            claim("spy", coins=[5] * n, court=0); a.wait_for_selector(".mx-app.p-ask"); tg = others[-1]
            a.locator('.mx-seat.can[data-slot="%s"]' % tg).click(); a.click("#mxb-ok"); a.wait_for_selector("#mxb-real")
            c0 = json.loads(st("return JSON.stringify(ms.card);"))
            check(a.locator(".mx-tb .fc").count() == 2 and "你看到" in a.inner_text(".mx-bt"), "%d 人：間諜看到自己和對方的面具" % n)
            check(all(p.locator(".fc").count() == 0 and p.evaluate("JSON.stringify(MK_UI.S().party.myAsk)") == "null" and '"seen"' not in p.evaluate("JSON.stringify(MK_UI.S().party)") for p in ps if p is not a), "%d 人：只有間諜看得到偷看的面具" % n)
            a.click("#mxb-real"); check(until(lambda: json.loads(st("return JSON.stringify(ms.card);"))[host] == c0[tg]), "%d 人：間諜決定真的換" % n)
            # 弄臣：拿 1 金幣，選兩個人交換（或假裝交換）
            if n >= 3:
                claim("fool", coins=[5] * n, court=0); a.wait_for_selector(".mx-app.p-ask"); a.locator(".mx-seat.can").nth(0).click(); a.locator(".mx-seat.can").nth(1).click()
                t2 = a.inner_text("#mxb-fake").replace("\n", ""); c0 = st("return JSON.stringify(ms.card);"); a.click("#mxb-fake")
                check(until(lambda: st("return ms.step;") == "turn") and st("return JSON.stringify(ms.card);") == c0 and coins()[host] == 6 and "（假裝交換）" in t2, "%d 人：弄臣選兩個人假裝換（%s）" % (n, t2))
            # 審判官：選一個人說出自己的面具，說錯付 4 金幣
            claim("inquisitor", coins=[5] * n, court=0); a.wait_for_selector(".mx-app.p-ask"); tg = others[0]; tp = by[tg]
            a.locator('.mx-seat.can[data-slot="%s"]' % tg).click(); a.click("#mxb-ok")
            tp.wait_for_selector("#mxb-conf"); tp.click("#mxb-conf"); real = st("return ms.card[x];".replace("x", json.dumps(tg)))
            wrong = [k for k in st("return ms.setKeys;") if k != real][0]; tp.click(".mx-op[data-v=%s]" % wrong); check(tp.inner_text("#mxb-say").startswith("我要說：我是"), "%d 人：被問的人從清單選自己的面具" % n); tp.click("#mxb-say")
            check(until(lambda: coins()[host] == 9 and coins()[tg] == 1), "%d 人：說錯的人付 4 金幣給審判官" % n)
            # 騙子：10 金幣以上直接獲勝 → 最後排名、再玩一次，頭像不變
            av = lambda p: {li.get_attribute("data-slot"): li.locator(".mx-av img").get_attribute("src") for li in p.locator("[data-slot]").all() if li.locator(".mx-av img").count()}
            before = av(a)
            claim("cheat", coins=[10 if i == host else 5 for i in oi], court=0)
            check(until(lambda: all(p.locator(".mx-end").count() for p in ps), 20000), "%d 人：遊戲結束後大家看到最後排名" % n)
            check(a.locator(".rks li").count() == n and a.locator("#mxf-again").count() == 1 and ps[1].locator("#mxf-again").count() == 0, "%d 人：排名列出 %d 人，只有房主能再玩一次" % (n, n))
            after = av(a); check(all(after.get(k) == v for k, v in before.items() if k in after), "%d 人：排名的頭像和遊戲中同一位" % n)
            a.click("#mxf-again"); check(until(lambda: a.locator(".mx-app.p-opening").count() > 0, 12000), "%d 人：再玩一次" % n)
            again = av(a); check(all(again.get(k) == v for k, v in before.items() if k in again), "%d 人：再玩一次還是同一位賓客" % n)
            ps[1].reload(); ps[1].wait_for_selector(".mx-app", timeout=10000); r1 = av(ps[1]); a1 = av(a)
            check(all(a1.get(k) == v for k, v in r1.items() if k in a1) and len(set(again.values())) == len(again), "%d 人：重新整理後頭像不變，同一局沒有重複" % n)
            [p.context.close() for p in ps]

    if sec("secret"):
        ps = game(6); a = ps[0]; setup(a)
        html = a.evaluate("document.body.innerHTML.replace(/<script[\\s\\S]*?<\\/script>/g, '')"); art = json.loads(a.evaluate("JSON.stringify(window.MQ_ART)")) # 畫面上的 HTML（不含程式）
        shown = [k for k, v in art.items() if v["f"] in html]
        check(not shown, "保密：輪到我時，畫面上沒有任何人的面具大圖" + (str(shown) if shown else ""))
        a.click("#mxb-list") if a.locator("#mxb-list").count() else None
        mine = room(a, "return ms.memo[MK_UI.S().me].mask;"); tb = a.inner_html(".mx-tb") + a.inner_html(".mx-bt"); heads = [k for k, v in art.items() if v["h"] in tb and k != mine] # 「這場的面具與能力」本來就是公開的
        check(not heads, "保密：桌上和下方只有「我最後看到的自己」的頭像" + (str(heads) if heads else ""))
        store = a.evaluate("JSON.stringify([Object.keys(localStorage), Object.keys(sessionStorage)])"); check("mask" not in store and "masq" not in store.replace("mk_lastMode", ""), "保密：沒有寫進瀏覽器的記錄：" + store)
        [p.context.close() for p in ps]
    br.close()

check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
