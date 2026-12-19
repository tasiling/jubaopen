"""化妝舞會的瀏覽器測試（新畫面 src/masq/）：輪到我的截圖、各種尺寸和人數的版面量測、交換和宣告的操作、保密。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_masq.py 截圖資料夾 [分組名稱]
分組：shot 給人看的截圖（6 人、輪到我）、size 尺寸和人數、act 交換和宣告、secret 保密。都不寫就全部跑
尺寸可以用環境變數 SIZES=360x640,1280x720、人數 COUNTS=3,6 縮小範圍"""
import io, json, os, sys, time, pathlib, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright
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
MEASURE = """() => { const W = innerWidth, H = innerHeight, de = document.documentElement, root = document.querySelector('.mq-ly') || document.querySelector('.mq-app'), o = { scroll: [], small: [], tiny: [], clip: [], over: [] };
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const name = e => (e.id || e.className || e.tagName) + '「' + e.textContent.trim().slice(0, 10) + '」';
  if (de.scrollHeight > H + 1 || de.scrollWidth > W + 1) o.scroll.push(de.scrollWidth + 'x' + de.scrollHeight);
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('ve')) return; const r = b.getBoundingClientRect(); if (r.height < 43.5) o.small.push(name(b) + r.height.toFixed(0)); if (r.bottom > H + 1 || r.right > W + 1 || r.left < -1 || r.top < -1) o.clip.push('出界 ' + name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e)) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12.99) o.tiny.push(name(e) + f);
    if (e.closest('.mq-ev, .nm, .mq-now span')) continue; /* 刻意用刪節號的地方 */ const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1) o.clip.push('文字出界 ' + name(e)); }
  if (!document.querySelector('.mq-ly')) { const bl = [...root.querySelectorAll('.mq-hd > *, .mq-st > *, .mq-tb > .mq-seat, .mq-tb > .mq-ct, .mq-mr > *, .mq-bt > *, .mq-sd')].filter(vis);
    bl.forEach((a, i) => bl.slice(i + 1).forEach(b => { if (a.contains(b) || b.contains(a)) return; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) o.over.push(name(a) + '×' + name(b)); }));
    root.querySelectorAll('.mq-seat').forEach(s => { const r = s.getBoundingClientRect(); s.querySelectorAll('.nm, .mq-cn, .mq-av, .mq-cd').forEach(e => { if (!vis(e)) return; const q = e.getBoundingClientRect(); if (q.right > r.right + 1 || q.left < r.left - 1 || q.bottom > r.bottom + 1) o.clip.push('超出玩家框 ' + name(e)); }); }); }
  Object.keys(o).forEach(k => { o[k] = [...new Set(o[k])]; if (!o[k].length) delete o[k]; }); return o; }"""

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
    def game(n, dpr=1, size=(1280, 720)):
        urllib.request.urlopen(BASE + "/_reset"); ps = [page(size, dpr) if i == 0 else page((390, 664)) for i in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','masq')"); a.fill("#name", NAMES[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], NAMES[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        until(lambda: a.locator(".list-pl").count() == n); a.click("[data-a=start]")
        until(lambda: a.evaluate("!!(MK_UI.S().party && MK_UI.S().party.step)")); return ps
    def room(a, body, arg=None): return a.evaluate("(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id), Q = M.masq; " + body + " })", arg)
    # 固定局面：輪到房主、第 9 回合、金幣和法院照設計圖；畫面資料仍由正式引擎產生
    def setup(a, rnd=9, coins=(9, 10, 5, 8, 7, 3, 6, 4), court=12, memo="king", fresh=True, turn=0, left=32.6, last="阿福 拿了自己和小琪的面具到桌子底下，交換（或假裝交換）", said=()):
        room(a, """r.clearTimer(); ms.opening = false; ms.claim = null; ms.reveal = null; ms.ask = null; ms.queue = []; ms.fines = []; ms.court = x.court;
          const me = MK_UI.S().me, o = ms.order, i = o.indexOf(me); o.forEach((id, k) => { ms.coins[id] = x.coins[(k - i + o.length) % o.length]; });
          ms.memo[me] = { mask: x.memo, fresh: x.fresh }; ms.turn = o[(i + x.turn) % o.length]; ms.turnNo = x.rnd - 1; Q.beginTurn(r); r.clearTimer(); r.setTimer(x.left * 1000, 'p_turn');
          x.said.forEach(c => r.addLog(c[0] + "：「我是" + c[1] + "！」")); if (x.last) r.addLog(x.last);
          ms.last = x.last ? { text: x.last, seq: (ms.last ? ms.last.seq : 0) + 1 } : null; Q.score(r); return true;""", dict(rnd=rnd, coins=list(coins), court=court, memo=memo, fresh=fresh, turn=turn, left=left, last=last, said=[list(c) for c in said]))
        a.wait_for_selector(".mq-app", timeout=6000); a.wait_for_timeout(300)
    def size(p, s): p.set_viewport_size({"width": s[0], "height": s[1]}); p.wait_for_timeout(260)
    ready = lambda a: a.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => 0))]).then(() => 1)")
    def measure(p, label):
        m = p.evaluate(MEASURE); check(not m, label + ("：" + json.dumps(m, ensure_ascii=False)[:600] if m else ""))

    # 文字對比：把字藏起來拍底圖，再和字的顏色逐一比（和情書的做法一樣）
    def contrast(p, label):
        items = p.evaluate("""() => { const root = document.querySelector('.mq-ly') || document.querySelector('.mq-app'), o = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement, c = getComputedStyle(e), rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 2 || c.visibility === 'hidden' || c.display === 'none') continue; let op = 1; for (let q = e; q; q = q.parentElement) op *= +getComputedStyle(q).opacity; o.push([n.textContent.trim().slice(0, 12), c.color.match(/[\\d.]+/g).slice(0, 3).map(Number), op, r.left, (r.top + r.bottom) / 2 - parseFloat(c.fontSize) * .45, r.right, (r.top + r.bottom) / 2 + parseFloat(c.fontSize) * .45]); } return o; }""")
        p.add_style_tag(content=".mqx, .mqx * { color: transparent !important; text-shadow: none !important; } .mqx .li, .mqx .mq-dl svg { visibility: hidden; }"); p.wait_for_timeout(250); im = Image.open(io.BytesIO(p.screenshot())).convert("RGB"); p.evaluate("[...document.querySelectorAll('style')].filter(s => s.textContent.includes('color: transparent !important; text-shadow')).forEach(s => s.remove())"); k = im.width / p.viewport_size["width"]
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
            setup(a, rnd=3, memo="queen", fresh=False, court=0, coins=(9, 10, 5, 12, 8, 1, 6, 4), last="小琪 拿了自己和阿福的面具到桌子底下，交換（或假裝交換）"); ready(a); a.screenshot(path=str(OUT / f"{nm}-turn-locked.png")); measure(a, nm + " 前 4 回合（6 人）"); contrast(a, nm + " 前 4 回合")
            a.click("#mqb-swap"); a.locator(".mq-seat.can").nth(1).click(); a.mouse.move(2, 2); a.wait_for_timeout(250); a.screenshot(path=str(OUT / f"{nm}-swap.png")); measure(a, nm + " 選好交換對象"); contrast(a, nm + " 選好交換對象")
        [p.context.close() for p in ps]

    if sec("size"):
        for n in COUNTS:
            ps = game(n); a = ps[0]
            for s in SIZES:
                size(a, s); setup(a); measure(a, "%d 人・%d×%d 輪到我" % (n, *s))
                a.click("#mqb-swap"); a.wait_for_timeout(200); measure(a, "%d 人・%d×%d 選交換對象" % (n, *s)); a.keyboard.press("Escape"); a.wait_for_timeout(150)
                setup(a, turn=1); measure(a, "%d 人・%d×%d 別人的回合" % (n, *s))
            [p.context.close() for p in ps]

    if sec("act"):
        ps = game(5); a = ps[0]; size(a, (390, 664)); setup(a)
        a.click("#mqb-swap"); check(a.locator(".mq-seat.can").count() == 4 and a.locator("button.mq-mc").count() == 1, "交換：其他 4 人和中間 1 張可以點")
        check(a.locator("#mqb-real[disabled]").count() == 1, "交換：還沒選對象時，按鈕不能按")
        a.locator(".mq-seat.can").first.click(); t = a.inner_text("#mqb-real").replace("\n", ""); check("交換面具（真的換）" in t and a.inner_text("#mqb-fake").endswith("（假裝換）"), "交換：按鈕寫清楚和誰、真的換或假裝換：" + t)
        before = room(a, "return JSON.stringify(ms.card);"); a.click("#mqb-fake")
        check(until(lambda: room(a, "return ms.turnNo;") == 10), "交換：送出後換下一個人"); check(room(a, "return JSON.stringify(ms.card);") == before, "假裝換：面具沒有變")
        setup(a); a.click("#mqb-claim"); a.wait_for_selector(".mq-dg.cl"); check(a.locator(".mq-op").count() == len(room(a, "return ms.setKeys.filter((k, i, l) => l.indexOf(k) === i);")), "宣告：列出這場的面具")
        a.click(".mq-op >> nth=0"); t = a.inner_text("#mqb-ann"); k = room(a, "return ms.setKeys[0];"); check(t.startswith("我要宣告：我是") and room(a, "return Q.constructor && 1;") is not None, "宣告：送出前寫出宣告內容：" + t)
        setup(a, said=[(NAMES[2], "皇后")], last=""); check("說自己是皇后" in a.inner_text(".mq-tb"), "宣告過的人標出「說自己是皇后」")
        setup(a, said=[(NAMES[2], "皇后")], last=NAMES[1] + " 拿了自己和" + NAMES[2] + "的面具到桌子底下，交換（或假裝交換）"); check("說自己是皇后" not in a.inner_text(".mq-tb"), "之後被換過面具，「說自己是…」就拿掉")
        setup(a, rnd=3); check(a.locator("#mqb-look[disabled]").count() == 1 and a.locator("#mqb-claim[disabled]").count() == 1 and "前 4 個回合只能交換" in a.inner_text("#mqb-look") and "前 4 個回合只能交換" in a.inner_text("#mqb-claim"), "前 4 回合：偷看和宣告鎖住，按鈕上寫出原因")
        [p.context.close() for p in ps]

    if sec("secret"):
        ps = game(6); a = ps[0]; setup(a)
        html = a.evaluate("document.body.innerHTML.replace(/<script[\\s\\S]*?<\\/script>/g, '')"); art = json.loads(a.evaluate("JSON.stringify(window.MQ_ART)")) # 畫面上的 HTML（不含程式）
        shown = [k for k, v in art.items() if v["f"] in html]
        check(not shown, "保密：輪到我時，畫面上沒有任何人的面具大圖" + (str(shown) if shown else ""))
        a.click("#mqb-list") if a.locator("#mqb-list").count() else None
        mine = room(a, "return ms.memo[MK_UI.S().me].mask;"); tb = a.inner_html(".mq-tb") + a.inner_html(".mq-bt"); heads = [k for k, v in art.items() if v["h"] in tb and k != mine] # 「這場的面具與能力」本來就是公開的
        check(not heads, "保密：桌上和下方只有「我最後看到的自己」的頭像" + (str(heads) if heads else ""))
        store = a.evaluate("JSON.stringify([Object.keys(localStorage), Object.keys(sessionStorage)])"); check("mask" not in store and "masq" not in store.replace("mk_lastMode", ""), "保密：沒有寫進瀏覽器的記錄：" + store)
        [p.context.close() for p in ps]
    br.close()

check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
