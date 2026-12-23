"""現代藝術的瀏覽器測試（新畫面 src/modernart/）：每個狀態的截圖和版面量測、保密。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_modernart.py 截圖資料夾 [分組名稱]
分組：size 每個狀態 × 五種尺寸的截圖和版面量測、act 從畫面上按的操作、secret 保密（下發的資料和頁面內容）、lazy 畫作出現才載入和載入失敗。都不寫就全部跑
另有 sheet 浮層；intro 開場標題要另外用 --intro 建置、開在別的埠，再用 BASE=http://localhost:8802 python3 test/e2e_modernart.py 截圖資料夾 intro
尺寸用環境變數 SIZES=375x812,1280x800、狀態用 STATES=play,open 縮小範圍；整局玩完的測試在 e2e_newgames.py"""
import json, os, re, sys, time, pathlib, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/ma"); OUT.mkdir(parents=True, exist_ok=True); only = sys.argv[2:]
SIZES = [tuple(map(int, s.split("x"))) for s in os.environ.get("SIZES", "375x812,390x844,412x915,1280x800,1440x900").split(",")]
STATES = [s for s in os.environ.get("STATES", "").split(",") if s]
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def sec(k): return not only or k in only

# 量測：左右捲動、字級、按鈕高度、文字被切掉或超出畫面、區塊互相蓋住、區塊間隔
MEASURE = """() => { const W = innerWidth, H = innerHeight, de = document.documentElement, ly = document.querySelector('.mdx-ly'), root = ly || document.querySelector('.mdx-app'), ph = document.querySelector('.mdx-app').classList.contains('ph'), end = document.querySelector('.mdx-app').classList.contains('en'), o = { scroll: [], small: [], tiny: [], clip: [], over: [], gap: [], cover: [], pseudo: [] };
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && c.opacity !== '0' && !e.matches('.mdx-dc'); }; /* mdx-dc 是檯燈和畫筆罐，本來就疊在別的東西前面 */
  const name = e => (e.id || String(e.className).slice(0, 24) || e.tagName) + '「' + e.textContent.trim().slice(0, 12) + '」';
  const scr = e => { for (let p = e.parentElement; p && p !== root.parentElement; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX + getComputedStyle(p).overflowY)) return p; return null; };
  if (de.scrollWidth > W + 1) o.scroll.push('左右 ' + de.scrollWidth); if (!ph && !end && de.scrollHeight > H + 1) o.scroll.push('上下 ' + de.scrollHeight);
  root.querySelectorAll('button, label.fd').forEach(b => { if (!vis(b) || b.classList.contains('ve')) return; const r = b.getBoundingClientRect(); if ((r.height < 43.5 || r.width < 43.5) && !b.closest('.mdx-mini')) o.small.push(name(b) + r.width.toFixed(0) + 'x' + r.height.toFixed(0)); if (!scr(b) && (r.right > W + 1 || r.left < -1 || (!ph && !end && r.bottom > H + 1))) o.clip.push('出界 ' + name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e) || e.closest('.mdx-pic')) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12.99) o.tiny.push(name(e) + f);
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (!scr(e) && (r.right > W + 1 || r.left < -1 || (!ph && !end && r.bottom > H + 1))) o.clip.push('字出界 ' + name(e));
    if (e.closest('.nm, .dk .st.cp .mdx-ho')) continue; /* 名字、矮視窗的拍賣官刻意用刪節號 */
    for (let p = e; p && p !== root; p = p.parentElement) { const c = getComputedStyle(p); if (/auto|scroll/.test(c.overflowX + c.overflowY)) break; const q = p.getBoundingClientRect(); if ((/hidden|clip/.test(c.overflowX) && (r.right > q.right + 1.5 || r.left < q.left - 1.5)) || (/hidden|clip/.test(c.overflowY) && (r.bottom > q.bottom + 7 || r.top < q.top - 7))) { o.clip.push('被切 ' + name(e)); break; } if (p.matches('button, .mdx-pt, .mdx-ck, .mdx-rd, .mdx-ar, .mdx-pl, .mdx-in, .mdx-ho p, li, .pn, .mdx-you') && (r.right > q.right + 1 || r.left < q.left - 1 || r.bottom > q.bottom + 7 || r.top < q.top - 7)) { o.clip.push('超出框 ' + name(e) + ' 在 ' + String(p.className).slice(0, 14)); break; } } }
  if (!ly) { const kids = [...root.children].filter(e => vis(e) && !e.classList.contains('mdx-bar')).flatMap(e => e.matches('main') || (ph && e.matches('.mdx-hd, .mdx-st')) ? [...e.children].filter(vis) : [e]), rs = kids.map(e => e.getBoundingClientRect());
    rs.forEach((a, i) => rs.slice(i + 1).forEach((b, j) => { const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (x > 1 && y > 1) o.over.push(name(kids[i]) + '×' + name(kids[i + 1 + j])); }));
    if (ph) { const v = kids.map((e, i) => [rs[i], e]).filter(x => !x[1].closest('.mdx-hd, .mdx-st') || x[1].classList.contains('mdx-rd')).sort((a, b) => a[0].top - b[0].top); for (let i = 1; i < v.length; i++) { const g = v[i][0].top - v[i - 1][0].bottom; if (g < 11.5 && !v[i][1].classList.contains('mdx-rd') && !v[i][1].classList.contains('mdx-st')) o.gap.push(name(v[i][1]) + g.toFixed(0)); } }
    const st = root.querySelector('.mdx-sg.st'); if (st) { const ks = [...st.children].filter(vis), q = st.getBoundingClientRect(); ks.forEach((a, i) => { const p = a.getBoundingClientRect(); if (p.bottom > q.bottom + 1 || p.right > q.right + 1) o.over.push('拍賣區裝不下 ' + name(a) + (p.bottom - q.bottom).toFixed(0)); ks.slice(i + 1).forEach(b => { const r = b.getBoundingClientRect(), x = Math.min(p.right, r.right) - Math.max(p.left, r.left), y = Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top); if (x > 1 && y > 1) o.over.push('拍賣區 ' + name(a) + '×' + name(b)); }); }); }
    root.querySelectorAll('.mdx-in, .mdx-ac, .mdx-hi').forEach(a => { const k = [...a.children].filter(vis).map(e => [e, e.getBoundingClientRect()]); k.forEach((x, i) => k.slice(i + 1).forEach(y => { const w = Math.min(x[1].right, y[1].right) - Math.max(x[1].left, y[1].left), h = Math.min(x[1].bottom, y[1].bottom) - Math.max(x[1].top, y[1].top); if (w > 1 && h > 1) o.over.push('疊在一起 ' + name(x[0]) + '×' + name(y[0])); })); }); root.querySelectorAll('.mdx-in').forEach(a => { const s = a.scrollHeight - a.clientHeight; if (s > 2) o.over.push('說明裝不下 ' + s); }); }
  /* 按鈕中間那一點點下去要點得到它自己（已經捲到操作列底下的不算） */
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('ve')) return; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > W || y > H) return; for (let p = scr(b); p && p !== root; p = scr(p)) { const q = p.getBoundingClientRect(); if (x < q.left || x > q.right || y < q.top || y > q.bottom) return; }
    const h = document.elementFromPoint(x, y); if (!h || b.contains(h) || h.contains(b) && h !== root && !h.matches('.mdx-bar')) return; const bar = h.closest('.mdx-bar'), q = bar && bar.getBoundingClientRect(); if (bar && !bar.contains(b) && y > q.top - 12 && y < q.bottom) return; o.cover.push('按鈕被擋住 ' + name(b) + ' ← ' + name(h)); });
  /* 木紋、光暈這類裝飾不能跑出自己的位置蓋住整頁 */
  root.querySelectorAll('.mdx-bar').forEach(b => { const h = b.getBoundingClientRect().height, c = parseFloat(getComputedStyle(b, '::before').height); if (c > h + 30) o.pseudo.push('操作列的木紋 ' + c + ' 比操作列 ' + h + ' 高'); });
  Object.keys(o).forEach(k => { o[k] = [...new Set(o[k])]; if (!o[k].length) delete o[k]; }); return o; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=(390, 844), dpr=1, motion="reduce"):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr, reduced_motion=motion, has_touch=size[0] < 1200).new_page()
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
    def game(names, bots, size=(390, 844), dpr=1, motion="reduce", keep=False):
        """第一位是房主；keep：不關開局說明卡、不停掉倒數"""
        urllib.request.urlopen(BASE + "/_reset"); ps = [page(size if i == 0 else (390, 844), dpr if i == 0 else 1, motion) for i in range(len(names))]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','modernart')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        if bots: a.click('[data-a=setBots][data-v="%d"]' % bots); a.wait_for_timeout(300)
        until(lambda: a.locator(".list-pl").count() >= len(names)); a.click("[data-a=start]"); a.wait_for_selector(".mdx-app", timeout=9000)
        if not keep:
            room(a, "r.clearTimer(); r.laters.length = 0; return 1;")
            for p in ps: p.wait_for_selector("#mdxg-ok", timeout=6000); p.click("#mdxg-ok")
        return ps
    def room(a, body, arg=None): return a.evaluate("(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id, Q = M.modernart; " + body + " })", arg)
    # 固定局面：座位、手牌、行情、買到的畫照設計圖擺；畫面資料仍由正式引擎產生
    BASEUP = """r.clearTimer(); r.laters.length = 0; r.later = () => {}; const D = (a, v) => { const T = [['open','open','open','once','once','sealed','sealed','sealed','fixed','fixed','double','double'], ['open','open','open','once','once','once','sealed','sealed','sealed','fixed','fixed','double','double'], ['open','open','open','once','once','once','sealed','sealed','sealed','fixed','fixed','fixed','double','double'], ['open','open','open','open','once','once','once','sealed','sealed','sealed','fixed','fixed','fixed','double','double'], ['open','open','open','open','once','once','once','sealed','sealed','sealed','fixed','fixed','fixed','double','double','double']]; return { id: 'k' + a + '_' + v, a: a, v: v, t: T[a][v] }; };
      const o = ms.order, n = o.length, i0 = o.indexOf(me), P = k => o[(i0 + k + n) % n]; ms.round = x.round || 2; r.qIdx = ms.round; ms.auc = null; ms.dbl = null; ms.result = null; ms.lastScore = null; ms.final = null; r.status = 'playing';
      ms.vals = x.vals || [[30,0,0,0],[20,0,0,0],[0,0,0,0],[0,0,0,0],[10,0,0,0]]; ms.cnt = x.cnt || [3,2,1,3,2]; o.forEach(p => { ms.money[p] = 100; ms.bought[p] = []; });
      ms.money[me] = x.money == null ? 87 : x.money; ms.hand[me] = (x.hand || [[0,0],[0,5],[1,3],[1,9],[2,6],[3,0],[3,10],[4,7],[4,13]]).map(c => D(c[0], c[1])); for (let k = 1; k < n; k++) ms.hand[P(k)] = [[0,1],[1,1],[2,1],[3,1],[4,1],[3,5],[4,5]].slice(0, 7 - k % 3).map(c => D(c[0], c[1]));
      ms.bought[P(1)] = [D(3,2)]; ms.bought[P(2)] = [D(1,5), D(4,0)]; ms.bought[me] = x.mine === false ? [] : [D(0,9)]; if (n > 4) ms.bought[P(4)] = [D(0,2), D(3,4), D(4,4)];
      const play = k => { ms.k = o.indexOf(P(k)); ms.turn = P(k); ms.step = 'play'; Q.turnTimer(r); };
      const put = (k, c, add) => { play(k); ms.hand[P(k)].unshift(c); Q.act(r, P(k), 'play', { id: c.id }); };
      """
    ST = {
        "play": ("輪到我：還沒選畫", "ms.last = { text: '第 2 回合開始：每人多取得 4 幅畫', seq: 900 }; play(0);"),
        "play_sel": ("輪到我：選好一幅", "ms.last = { text: '第 2 回合開始：每人多取得 4 幅畫', seq: 900 }; play(0);", ".mdx-card.can"),
        "play_fifth": ("輪到我：選的是第五幅", "ms.cnt = [4,2,1,3,2]; play(0);", ".mdx-card.can"),
        "wait": ("等別人拿畫出來", "ms.last = { text: '第 2 回合開始：每人多取得 4 幅畫', seq: 900 }; play(1);"),
        "deal": ("成交結果，等下一位", "put(1, D(3,8)); Q.act(r, P(2), 'bid', { amt: 14 }); Q.act(r, me, 'bid', { amt: 18 }); Q.settle(r, me, 18); r.clearTimer(); r.setTimer(4000, 't_bot');"),
        "deal_sealed": ("暗標揭曉和成交結果", "put(1, D(1,7)); o.forEach((p, k) => { if (ms.auc) Q.act(r, p, 'bid', { amt: [12, 0, 21, 9, 15][k] }); });"),
        "deal_free": ("沒有人出價，免費拿走", "put(1, D(2,1)); o.forEach(p => { if (ms.auc) Q.act(r, p, 'pass'); });"),
        "open": ("公開喊價：別人的畫，還沒有人出價", "put(1, D(0,2));"),
        "open_high": ("公開喊價：有人出價", "put(1, D(0,2)); Q.act(r, P(2), 'bid', { amt: 24 });"),
        "open_mine": ("公開喊價：我是最高價", "put(1, D(0,2)); Q.act(r, P(2), 'bid', { amt: 24 }); Q.act(r, me, 'bid', { amt: 27 }); Q.act(r, P(2), 'pass');"),
        "open_pass": ("公開喊價：我不跟了，賣的是我的畫", "put(0, D(4,0)); Q.act(r, P(2), 'bid', { amt: 24 }); Q.act(r, me, 'pass');"),
        "once": ("輪流出價：輪到我", "put(-1, D(2,4)); r.clearTimer(); r.setTimer(25000, 'a_q');"),
        "once_mid": ("輪流出價：等別人", "put(-1, D(2,4)); Q.act(r, me, 'bid', { amt: 13 });"),
        "once_last": ("輪流出價：我是拍賣人，最後決定", "put(0, D(2,4)); for (let k = 1; k < n; k++) Q.act(r, P(k), k === 2 ? 'bid' : 'pass', { amt: 16 }); r.clearTimer(); r.setTimer(25000, 'a_q');"),
        "sealed": ("暗標：出價前", "put(1, D(1,6)); Q.act(r, P(2), 'bid', { amt: 19 });"),
        "sealed_done": ("暗標：出價後", "put(1, D(1,6)); Q.act(r, P(2), 'bid', { amt: 19 }); Q.act(r, me, 'bid', { amt: 22 });"),
        "fixset": ("定價：我開價中", "put(0, D(3,11)); r.clearTimer(); r.setTimer(30000, 'a_fixset');"),
        "fixset_wait": ("定價：等拍賣人開價", "put(1, D(3,11)); r.clearTimer(); r.setTimer(30000, 'a_fixset');"),
        "fixbuy": ("定價：問我買不買", "put(-1, D(3,11)); Q.act(r, P(-1), 'price', { amt: 28 }); r.clearTimer(); r.setTimer(20000, 'a_q');"),
        "fixbuy_wait": ("定價：別人決定買不買", "put(1, D(3,11)); Q.act(r, P(1), 'price', { amt: 28 });"),
        "dbl": ("雙拍：我決定加不加", "put(0, D(3,13)); r.clearTimer(); r.setTimer(30000, 'a_dbl');"),
        "dbl_sel": ("雙拍：選好要加的畫", "put(0, D(3,13)); r.clearTimer(); r.setTimer(30000, 'a_dbl');", ".mdx-card.can"),
        "dbl_other": ("雙拍：別人沒加，問到我", "put(-1, D(4,14)); Q.act(r, P(-1), 'noadd'); r.clearTimer(); r.setTimer(30000, 'a_dbl');"),
        "dbl_none": ("雙拍：我沒有可以加的畫", "ms.hand[me] = ms.hand[me].filter(c => c.a !== 2); put(-1, D(2,13)); Q.act(r, P(-1), 'noadd'); r.clearTimer(); r.setTimer(30000, 'a_dbl');"),
        "dbl_wait": ("雙拍：等別人決定", "put(1, D(0,10));"),
        "dbl_open": ("雙拍：兩幅一起公開喊價", "ms.cnt = [2,2,1,2,2]; put(1, D(0,10)); const c = D(0,1); ms.hand[P(1)].push(c); Q.act(r, P(1), 'add', { id: c.id }); Q.act(r, P(2), 'bid', { amt: 31 });"),
        "dbl_sealed": ("雙拍：兩幅一起暗標", "ms.cnt = [2,2,1,2,2]; put(1, D(1,12)); const c = D(1,8); ms.hand[P(1)].push(c); Q.act(r, P(1), 'add', { id: c.id });"),
        "score": ("回合結算", "ms.bought[me].push(D(1,4)); ms.cnt = [4,3,1,3,2]; put(1, D(0,6)); r.clearTimer(); r.setTimer(12000, 'r_next');"),
        "many": ("手上 20 幅畫", "ms.hand[me] = [[0,0],[0,1],[0,2],[0,3],[1,0],[1,1],[1,2],[1,3],[2,0],[2,1],[2,2],[2,3],[3,0],[3,1],[3,2],[3,3],[4,0],[4,1],[4,2],[4,3]].map(c => D(c[0], c[1])); play(0);", ".mdx-card.can"),
        "end": ("遊戲結束", "ms.round = 4; r.qIdx = 4; ms.vals = [[30,20,30,0],[20,0,10,0],[0,30,0,0],[0,10,20,0],[10,0,0,0]]; ms.money[me] = 214; ms.money[P(1)] = 188; ms.money[P(2)] = 240; ms.bought[me].push(D(1,4)); ms.cnt = [4,3,1,3,2]; put(1, D(0,6));"),
    }
    def put(a, st, extra=None):
        t = ST[st]
        room(a, BASEUP + t[1] + " return 1;", dict(extra or {}))
        a.wait_for_timeout(260)
        if len(t) > 2:
            if a.locator(t[2]).first.get_attribute("aria-pressed") != "true": a.locator(t[2]).first.click() # 上一個狀態選的是同一張就不用再點
            a.wait_for_selector(".mdx-card.sel"); a.wait_for_timeout(160)
    def shot(a, name, full=False): a.screenshot(path=str(OUT / (name + ".png")), full_page=full)
    def settle(a): # 等這一頁的圖都載好
        a.evaluate("() => new Promise(ok => { const t = Date.now(); (function f() { const L = [...document.querySelectorAll('.mdx img[src]')]; if (L.every(i => i.complete) || Date.now() - t > 4000) ok(); else setTimeout(f, 50); })(); })")

    if sec("size"):
        for bots, names, rnd in ((3, STATES or list(ST), 2), (3, [s for s in ("play_sel", "open_high", "once_last", "sealed", "dbl_sealed", "fixbuy", "fixset", "score", "deal_sealed") if not STATES or s in STATES], 3), (4, [s for s in ("open_high", "sealed", "score", "wait", "deal_sealed", "end") if not STATES or s in STATES], 2)):
            for size in SIZES:
                a = game(["全零"], bots, size)[0]; tag = "%dx%d" % size
                for st in names:
                    put(a, st, {"round": rnd}); a.evaluate("scrollTo(0, 0)")
                    if rnd == 3: check(until(lambda: a.locator("#egBar").count() == 1 and a.locator("#egBanner").count() == 0, 9000), "上方的提示條出現") if st == names[0] else a.wait_for_timeout(400)
                    if st == "end": until(lambda: a.locator(".mdx-app.en").count() == 1, 9000)
                    settle(a); a.wait_for_timeout(120); m = a.evaluate(MEASURE); nm = "%s_%s%s" % (tag, st, "_r3" if rnd == 3 else "" if bots == 3 else "_5p")
                    shot(a, nm); check(not m, "%s %s（%d 人、第 %d 回合）%s" % (tag, ST[st][0], bots + 1, rnd, "" if not m else " " + json.dumps(m, ensure_ascii=False)))
                    if size[0] < 1200 and size[1] > 500 and st not in ("end", "score", "play", "play_sel", "play_fifth", "many", "wait"): # 拍賣進行中：拍賣區整塊都在第一個畫面裡，不被操作列蓋住
                        q = a.evaluate("() => { const b = document.querySelector('.mdx-bar'), k = [...document.querySelectorAll(innerHeight > 760 ? '.mdx-sg.st' : '.st .mdx-ty, .st .mdx-hi, .st .mdx-ck.bg, .st .mdx-sold, .st .wn')]; return [Math.max(...k.map(e => e.getBoundingClientRect().bottom)), b ? b.getBoundingClientRect().top : innerHeight]; }")
                        check(q[0] <= q[1] + 1, "%s %s：%s（到 %d，操作列從 %d 開始）" % (nm, ST[st][0], "拍賣區在第一個畫面裡看得到全部" if size[1] > 760 else "價錢和倒數在第一個畫面裡", q[0], q[1]))
                a.context.close()

    # 浮層：開局說明、選單、規則、畫家、玩家、對局紀錄、放大的畫
    if sec("sheet"):
        for size in SIZES:
            tag = "%dx%d" % size; urllib.request.urlopen(BASE + "/_reset"); a = game(["全零"], 3, size, keep=True)[0]; room(a, "r.clearTimer(); r.laters.length = 0; return 1;")
            a.wait_for_selector("#mdxg-ok"); settle(a); a.wait_for_timeout(200); m = a.evaluate(MEASURE); shot(a, tag + "_guide"); check(not m, tag + " 開局說明卡" + ("" if not m else " " + json.dumps(m, ensure_ascii=False)))
            check(a.locator(".mdx-ly ol li").count() == 5 and a.locator(".mdx-ly .gh img").get_attribute("src").startswith("modernart/img/b-host"), tag + " 說明卡：五個步驟、拍賣官在旁邊")
            a.click("#mdxg-ok"); check(until(lambda: a.locator(".mdx-ly").count() == 0), tag + " 按「知道了」關掉"); put(a, "wait")
            def sheet(k, name):
                a.evaluate("k => MK_VIEWS.modernart.click('sheet', k)", k); a.wait_for_selector(".mdx-ly .mdx-dg"); settle(a); a.wait_for_timeout(150); m = a.evaluate(MEASURE); shot(a, tag + "_sheet_" + re.sub(r"\W", "", k)); check(not m, tag + " 浮層：" + name + ("" if not m else " " + json.dumps(m, ensure_ascii=False)))
            for k, name in (("menu", "選單"), ("rules", "遊戲規則"), ("vol", "音量"), ("log", "對局紀錄"), ("artist:0", "畫家半身像"), ("players", "每個人買到的畫"), ("abort", "結束本局"), ("leave", "離開房間")): sheet(k, name)
            a.keyboard.press("Escape"); check(until(lambda: a.locator(".mdx-ly").count() == 0), tag + " Esc 關閉浮層")
            a.locator(".mdx-card").first.click(); a.wait_for_selector(".zb"); settle(a); a.wait_for_timeout(200); m = a.evaluate(MEASURE); shot(a, tag + "_zoom"); check(not m and a.locator(".zb img[src*='-l.webp']").count() == 1, tag + " 點畫放大，用大圖" + ("" if not m else " " + json.dumps(m, ensure_ascii=False)))
            a.locator("#mdxz-x").click(); check(until(lambda: a.locator(".mdx-ly").count() == 0), tag + " 關閉放大的畫"); a.context.close()

    act = lambda a, act, d=None, who="me": room(a, "Q.act(r, x.w === 'me' ? me : ms.order[(ms.order.indexOf(me) + x.w + ms.order.length) % ms.order.length], x.a, x.d || {}); return 1;", dict(a=act, d=d, w=who))
    M = lambda a: room(a, "return { step: ms.step, turn: ms.turn, me: me, money: ms.money, hand: ms.hand[me].length, auc: ms.auc && { type: ms.auc.type, high: ms.auc.high, seller: ms.auc.seller, price: ms.auc.price, qi: ms.auc.qi, bids: ms.auc.bids, passed: ms.auc.passed, n: ms.auc.cards.length }, dbl: ms.dbl && ms.dbl.who, res: ms.result, bought: ms.bought };")
    # 從畫面上按：每一種操作都真的送到引擎
    if sec("act"):
        a = game(["全零"], 3)[0]
        put(a, "play"); check(a.locator("#mdxb-play").count() == 0, "還沒選畫：沒有「拍賣這幅」")
        a.locator(".mdx-card.can").nth(1).click(); check(until(lambda: a.locator("#mdxb-play").count() == 1 and a.locator(".mdx-card.sel").count() == 1), "選一幅：畫放大、出現「拍賣這幅」")
        a.click("#mdxb-unsel"); check(until(lambda: a.locator(".mdx-card.sel").count() == 0 and a.locator("#mdxb-play").count() == 0), "再想想：取消選擇")
        a.locator(".mdx-card.can").first.click(); a.click("#mdxb-play"); check(until(lambda: M(a)["auc"] and M(a)["auc"]["type"] == "open"), "拍賣這幅：開始公開喊價")
        a.wait_for_selector("#mdxb-bid"); put(a, "open_high"); v = lambda: a.input_value("#mdxAmt")
        check(until(lambda: v() == "25" and "喊 25 萬" in a.inner_text("#mdxb-bid")), "出價框從最高價加 1 開始")
        check(a.locator("#mdxqm1").is_disabled(), "不能低於最高價加 1")
        for b in ("1", "5", "10"): a.click("#mdxq" + b)
        a.click("#mdxqm1"); check(until(lambda: v() == "40" and "喊 40 萬" in a.inner_text("#mdxb-bid")), "＋1、＋5、＋10、−1")
        a.fill("#mdxAmt", "500"); check(until(lambda: a.locator("#mdxb-bid").is_disabled() and "你的金錢不足" in a.inner_text(".mdx-bar")), "自己輸入超過自己的錢：按鈕不能按、寫出原因")
        a.fill("#mdxAmt", "33"); check(until(lambda: "喊 33 萬" in a.inner_text("#mdxb-bid") and a.locator("#mdxb-bid").is_enabled()), "自己輸入 33")
        act(a, "bid", {"amt": 28}, 1); a.wait_for_timeout(300); check(v() == "33", "別人喊 28：我打好的 33 還在"); act(a, "bid", {"amt": 35}, 2); a.wait_for_timeout(300); a.locator("h1, .mdx-hd").first.click(); check(until(lambda: v() == "36"), "別人喊 35：換成 36（" + v() + "）")
        a.click("#mdxb-bid"); check(until(lambda: (M(a)["auc"] or {}).get("high") == {"by": M(a)["me"], "amt": 36}), "喊價送出"); check(until(lambda: a.locator(".mdx-bar").count() == 0 and "你目前出價最高" in a.inner_text(".mdx-in")), "我是最高價：操作列收起來")
        act(a, "bid", {"amt": 50}, 1); a.wait_for_selector("#mdxb-pass"); a.click("#mdxb-pass"); check(until(lambda: M(a)["auc"]["passed"].get(M(a)["me"]) == 1 and "你本輪暫不出價" in a.inner_text(".mdx-bar") and a.locator("#mdxb-bid").count() == 1), "不跟了：還可以再加價")
        put(a, "once"); a.click("#mdxb-bid"); check(until(lambda: M(a)["auc"]["high"]["amt"] == 10 and M(a)["auc"]["qi"] == 1), "輪流出價：出 10 萬"); check(until(lambda: a.locator(".mdx-bar").count() == 0), "輪流出價：出完就等別人")
        put(a, "once"); a.click("#mdxb-pass"); check(until(lambda: M(a)["auc"]["qi"] == 1), "輪流出價：不出價")
        put(a, "sealed"); a.fill("#mdxAmt", "0"); check(until(lambda: a.inner_text("#mdxb-sealed").strip() == "不出價"), "暗標：0 就是不出價"); a.fill("#mdxAmt", "22"); a.wait_for_timeout(150); a.click("#mdxb-sealed"); check(until(lambda: M(a)["auc"]["bids"].get(M(a)["me"]) == 22 and "你出價 22 萬" in a.inner_text(".mdx-in")), "暗標：秘密出價 22 萬")
        a.reload(); check(until(lambda: "你出價 22 萬" in a.inner_text(".mdx-in") and a.locator(".mdx-bar").count() == 0, 15000), "重新整理：回到暗標出價後的畫面")
        if a.locator("#mdxg-ok").count(): a.click("#mdxg-ok")
        put(a, "fixset"); a.fill("#mdxAmt", "30"); a.wait_for_timeout(150); a.click("#mdxb-price"); check(until(lambda: M(a)["auc"]["price"] == 30 and M(a)["step"] == "auc"), "定價：開價 30 萬")
        put(a, "fixbuy"); m0 = M(a)["money"][M(a)["me"]]; a.click("#mdxb-buy"); check(until(lambda: M(a)["money"][M(a)["me"]] == m0 - 28), "定價：用 28 萬買下")
        put(a, "fixbuy"); a.click("#mdxb-pass"); check(until(lambda: M(a)["auc"]["qi"] == 1), "定價：不買")
        put(a, "fixbuy", {"money": 20}); check(a.locator("#mdxb-buy").is_disabled() and "你的金錢不足" in a.inner_text(".mdx-bar"), "定價：錢不夠不能買、寫出原因")
        put(a, "dbl"); a.locator(".mdx-card.can").first.click(); check(until(lambda: "第五幅" in a.inner_text(".mdx-in")), "雙拍：要加的是第五幅時先提醒")
        put(a, "wait"); put(a, "dbl", {"cnt": [2, 2, 1, 1, 2]}); check(a.locator("#mdxb-add").is_disabled() and a.locator(".mdx-card.can").count() == 2, "雙拍：只有同一位畫家、不是雙拍的畫可以加"); a.locator(".mdx-card.can").first.click(); a.wait_for_timeout(150); a.click("#mdxb-add"); check(until(lambda: M(a)["step"] == "fixset" and M(a)["auc"]["n"] == 2), "雙拍：加上去，兩幅一起用第二幅的方式拍賣")
        put(a, "wait"); a.evaluate("document.querySelector('.mdx-hs').scrollTo(9999, 0)"); put(a, "dbl"); check(a.evaluate("document.querySelector('.mdx-card.can').getBoundingClientRect().left >= 0"), "雙拍：可以加的畫排在最前面，手牌滑回開頭")
        put(a, "dbl"); a.click("#mdxb-noadd"); check(until(lambda: M(a)["dbl"] and M(a)["dbl"] != M(a)["me"]), "雙拍：不加，往下問")
        for st, sel, txt in (("wait", ".mdx-in.ce", ""), ("dbl_wait", ".mdx-in", "雙拍"), ("fixbuy_wait", ".mdx-in", "定價"), ("score", ".mdx-po", ""), ("play", ".mdx-hs", ""), ("deal", ".mdx-sold", "成交")):
            put(a, st); a.reload(); check(until(lambda: a.locator(sel).count() == 1 and txt in a.inner_text(sel), 15000), "重新整理：回到「%s」" % ST[st][0])
            if a.locator("#mdxg-ok").count(): a.click("#mdxg-ok")
        put(a, "score"); check(until(lambda: "本回合的第五幅畫" in a.inner_text(".mdx-sg.lf .mdx-ho")), "回合結算：寫出回合結束的原因")
        put(a, "end"); check(until(lambda: a.locator(".mdx-sc .mdx-po").count() == 1 and a.locator(".mdx-app.en").count() == 0, 3000), "最後一回合：先停在第 4 回合結算"); check(until(lambda: a.locator(".mdx-app.en .mdx-rk li").count() == 4, 9000), "接著換到最後排名，公開所有人的錢")
        a.reload(); check(until(lambda: a.locator(".mdx-app.en .mdx-rk li").count() == 4, 15000), "重新整理：回到遊戲結束"); a.click("#mdxf-again"); check(until(lambda: a.locator("#mdxg-ok").count() == 1 and room(a, "return r.status;") == "playing", 15000), "再玩一次：新的一局，說明卡再出現"); a.context.close()
        # 成交時畫飛到買家那邊（沒有設定減少動態效果時才有）
        for motion, size in (("no-preference", (1280, 800)), ("no-preference", (390, 844)), ("reduce", (1280, 800))):
            a = game(["全零"], 3, size, motion=motion)[0]; put(a, "open_high"); a.wait_for_timeout(500); a.evaluate("() => { window.__f = null; new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(n => { if (n.className === 'mdx-fly') window.__f = n.getAnimations()[0].effect.getKeyframes().map(k => k.transform); }))).observe(document.body, { childList: true }); }")
            room(a, "r.clearTimer(); Q.settle(r, ms.auc.high.by, ms.auc.high.amt); r.clearTimer(); return 1;"); ok = until(lambda: a.evaluate("window.__f"), 2500)
            if motion == "reduce": check(not ok and a.locator(".mdx-sold").count() == 1, "減少動態效果：直接顯示成交，畫不飛")
            else:
                check(ok, "%dx%d 成交：畫飛到買家的頭像" % size); a.wait_for_timeout(1500); shot(a, "%dx%d_fly" % size); check(until(lambda: a.locator(".mdx-fly").count() == 0, 4000), "飛完就拿掉")
            a.context.close()
        a = game(["全零"], 3)[0]; put(a, "open", {"round": 2}); room(a, "const o = ms.order; ms.k = o.indexOf(me) ? o.indexOf(me) - 1 : o.length - 1; ms.auc.seller = o[ms.k]; Q.act(r, o[(ms.k + 2) % o.length], 'bid', { amt: 9 }); r.clearTimer(); Q.settle(r, o[(ms.k + 2) % o.length], 9); return 1;")
        check(until(lambda: a.locator(".mdx-sold").count() == 1 and a.locator(".mdx-card.can").count() > 0, 2500), "接著輪到我：先看到成交結果，這時手牌已經可以選"); check(until(lambda: a.locator(".mdx-sold").count() == 0 and a.locator(".mdx-in.ce").count() == 1, 5000), "3 秒後換成選畫"); a.context.close()

    # 保密：下發的資料、頁面內容、瀏覽器紀錄
    if sec("secret"):
        ps = game(["全零", "小琪"], 2); a, b = ps; logs = []; b.on("console", lambda m: logs.append(m.text)); put(a, "sealed", {"money": 87}); b.wait_for_timeout(400)
        truth = room(a, "const q = r.players[1].id; ms.auc.bids = {}; ms.money[me] = 7373; ms.order.forEach((p, i) => { if (p !== me && p !== q) ms.money[p] = 6100 + i; }); Q.act(r, me, 'bid', { amt: 4242 }); r.log.length; return { me: me, q: q, hands: ms.hand, money: ms.money, deck: ms.deck.map(c => c.id) };")
        b.wait_for_timeout(600); code = a.evaluate("MK_UI.S().code"); raw = urllib.request.urlopen(BASE + "/rooms/%s/view/%s.json" % (code, truth["q"])).read().decode(); view = json.loads(json.loads(raw)); P = view["party"]
        html = b.evaluate("document.documentElement.outerHTML.replace(/<script[\\s\\S]*?<\\/script>/g, '')"); store = b.evaluate("JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)])")
        others = [c["id"] for p, h in truth["hands"].items() if p != truth["q"] for c in h]; mine = [c["id"] for c in truth["hands"][truth["q"]]]
        ids = set(re.findall(r'"id":"(k\d_\d+)"', json.dumps(view, separators=(",", ":")))); public = {c["id"] for x in P["players"].values() for c in x["bought"]} | {c["id"] for c in P["auc"]["cards"]}
        check(ids <= set(mine) | public, "下發資料裡的牌只有自己的手牌、公開的畫")
        check(all(set(x) == {"name", "bot", "n", "bought", "money"} for x in P["players"].values()) and P["players"][truth["me"]]["n"] == len(truth["hands"][truth["me"]]), "別人的手牌只下發張數")
        check(all(x["money"] is None for p, x in P["players"].items() if p != truth["q"]) and "7373" not in raw and not re.search(r"610\d", raw), "結束前只下發自己的錢")
        check(P["auc"]["sent"] == [truth["me"]] and "bids" not in P["auc"] and P["auc"]["myBid"] is None and "4242" not in raw, "暗標公開前只下發誰已出價，沒有金額")
        check(isinstance(P["deckN"], int) and "deck" not in P and not any('"%s"' % i in raw for i in truth["deck"]), "牌堆只下發剩幾張")
        check(not any(s in html for s in ["4242", "7373"]) and not re.search(r"610\d 萬|>610\d", html) and not any(i in html for i in others if i not in mine and i not in public), "頁面裡（含替代文字、隱藏欄位）沒有別人的手牌、錢、暗標")
        check(not any(s in store + " ".join(logs) for s in ["4242", "7373"]) and not any('"%s"' % i in store + " ".join(logs) for i in others), "瀏覽器的儲存空間和主控台紀錄都沒有")
        for p in ps: p.context.close()

    # 畫作：出現在畫面上才載入；載不到時顯示代表色和名字
    if sec("lazy"):
        urllib.request.urlopen(BASE + "/_reset"); a = page((390, 844)); got = []; a.on("request", lambda q: got.append(q.url) if "/modernart/img/w" in q.url else None)
        a.evaluate("localStorage.setItem('mk_lastMode','modernart')"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code"); a.wait_for_timeout(3200); check(not got, "等待室先載圖時，不載任何畫作")
        a.click('[data-a=setBots][data-v="2"]'); a.wait_for_timeout(300); a.click("[data-a=start]"); a.wait_for_selector("#mdxg-ok"); room(a, "r.clearTimer(); r.laters.length = 0; return 1;"); a.click("#mdxg-ok"); put(a, "many"); a.wait_for_timeout(600); n1 = len(set(got)); check(0 < n1 < 10, "手上 20 幅：只載畫面上看得到的（%d 個檔案）" % n1)
        a.evaluate("document.querySelector('.mdx-hs').scrollTo(9999, 0)"); a.wait_for_timeout(600); check(len(set(got)) > n1, "滑到後面才載後面的（%d 個檔案）" % len(set(got))); a.context.close()
        a = br.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce").new_page(); a.route("**/modernart/img/w*", lambda rt: rt.abort()); urllib.request.urlopen(BASE + "/_reset"); a.goto(BASE); a.evaluate("localStorage.setItem('mk_lastMode','modernart')"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code"); a.click('[data-a=setBots][data-v="2"]'); a.wait_for_timeout(300); a.click("[data-a=start]"); a.wait_for_selector("#mdxg-ok"); room(a, "r.clearTimer(); r.laters.length = 0; return 1;"); a.click("#mdxg-ok"); put(a, "play_sel"); a.evaluate("scrollTo(0, 0)"); a.wait_for_timeout(900); shot(a, "390x844_noimg")
        check(a.evaluate("[...document.querySelectorAll('.mdx-ea .mdx-pic > b, .mdx-card .mdx-pic > b')].filter(b => b.nextElementSibling.getAttribute('src')).every(b => b.getClientRects().length && getComputedStyle(b).display !== 'none' && b.nextElementSibling.className === 'bad') && getComputedStyle(document.querySelector('.mdx-ea .mdx-pic')).backgroundColor === 'rgb(61, 139, 255)'"), "畫載不到：顯示畫家的代表色和名字"); a.context.close()

    if "intro" in only: # 開場標題（要用 --intro 建置的測試站）
        for size in SIZES:
            urllib.request.urlopen(BASE + "/_reset"); tag = "%dx%d" % size; a = page(size); b = page((390, 844)); a.evaluate("localStorage.setItem('mk_lastMode','modernart')"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
            b.fill("#name", "小琪"); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code"); a.click('[data-a=setBots][data-v="2"]'); a.wait_for_timeout(300); a.click("[data-a=start]"); a.wait_for_selector(".mdx-app.in", timeout=8000); b.wait_for_selector(".mdx-app.in", timeout=8000); settle(a); a.wait_for_timeout(300)
            b.click("#mdxn-go"); a.wait_for_timeout(500); m = a.evaluate(MEASURE); shot(a, tag + "_intro"); check(not m and a.locator(".mdx-re .ok").count() == 1, tag + " 開場標題：看得到誰準備好了" + ("" if not m else " " + json.dumps(m, ensure_ascii=False)))
            a.click("#mdxn-go"); check(until(lambda: a.locator(".mdx-app.in").count() == 0 and a.locator("#mdxg-ok").count() == 1, 12000), tag + " 大家都準備好就開始"); a.context.close(); b.context.close()

    check(not errs, "沒有 JS 錯誤" + (": " + "; ".join(errs[:3]) if errs else ""))
    br.close()
print("失敗：", "、".join(fails) if fails else "沒有")
sys.exit(1 if fails else 0)
