"""詐賭巫師的瀏覽器測試：施法畫面（輪到我、別人的回合）在各種尺寸和 3～6 人的版面、保密、截圖。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_cheaty.py 截圖資料夾 [分組名稱]
分組：shot 給人看的截圖（4 人，電腦 1280×720、手機 390×664）、size 每種寬度 × 3～6 人 × 各種狀態的量測、secret 保密。都不寫就全部跑"""
import io, json, os, sys, time, pathlib, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/cheaty"); OUT.mkdir(parents=True, exist_ok=True); only = sys.argv[2:]
fails, errs = [], []
BASE_NOW = [BASE]
NAMES = ["全零", "阿喵", "阿福", "小白", "阿德", "米米"]; LONG = ["超級無敵長名字的小琪姐", "安琪拉・瓦倫丁女士本人", "WWWWWWWWWWWW", "小滿", "Bartholomew", "大大大大大大"]
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def sec(k): return not only or k in only

# 固定局面：改房主那邊的房間狀態，畫面資料仍由正式引擎（Room.modes.cheaty.view）產生
FIX = """(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id), me = ids[0];
  const used = new Set(); const id = k => { for (let i = 0; i < ms.cards.length; i++) if (ms.cards[i] === k && !used.has(i)) { used.add(i); return i; } throw new Error('no ' + k); };
  ms.order = ids.slice(); ms.roundNo = 2; r.qIdx = 2; ms.step = 'cast'; ms.judge = x.judge; ms.fighters = x.fighters; ms.turn = ids[x.turn]; ms.first = me; ms.result = null;
  ms.coins = {}; ids.forEach((p, i) => ms.coins[p] = [10, 12, 9, 8, 7, 11][i]);
  ms.bets = {}; ids.forEach((p, i) => ms.bets[p] = i ? [i % 5] : x.bet);
  ms.passed = {}; x.passed.forEach(i => { if (ids[i]) ms.passed[ids[i]] = true; });
  ms.known = {}; ids.forEach(p => ms.known[p] = {});
  const a = ids[1], b = ids[2], c = ids[3] || ids[1];
  const mine = id('b4'), seen = id('c3');
  ms.on = [[{ c: id('c2'), by: a, up: false }], [{ c: mine, by: me, up: false }, { c: id('b2'), by: b, up: false }], [{ c: id('d2'), by: c, up: true }], [{ c: seen, by: b, up: false }, { c: id('b0'), by: a, up: false }], [{ c: id('c4'), by: a, up: false }, { c: id('b5'), by: c, up: false }, { c: id('d1'), by: b, up: true }]];
  if (x.heavy) ms.on[4] = ms.on[4].concat([{ c: id('b3'), by: me, up: false }, { c: id('sg'), by: a, up: true }, { c: id('c2'), by: b, up: false }, { c: id('b2'), by: c, up: false }]);
  ms.known[me][seen] = true; ms.on.forEach(l => l.forEach(s => { ms.known[s.by][s.c] = true; }));
  ms.hand = {}; ms.hand[me] = x.hand.map(id); ids.slice(1).forEach((p, i) => ms.hand[p] = ['b2', 'b3', 'c2', 'c3', 'd1'].slice(0, 5 - i % 3).map(id));
  const all = new Set(); Object.values(ms.hand).forEach(h => h.forEach(i => all.add(i))); ms.on.forEach(l => l.forEach(s => all.add(s.c)));
  ms.deck = ms.cards.map((k, i) => i).filter(i => !all.has(i)); ms.discard = [];
  ms.last = { text: r.players[1].name + ' 在 ' + ['史萊姆', '哥布林', '骷髏兵', '幽靈', '狼人', '石像鬼', '半獸人', '巨魔', '獨眼巨人', '紅龍'][x.fighters[4]] + ' 身上蓋了一張法術', seq: 41 };
  r.clearTimer(); r.setTimer(x.left * 1000, 'p_turn'); return true; })"""
HAND8 = ("b0", "b2", "b3", "c3", "d2", "fb", "sd", "sw")
# 押注：第 x.round 輪剛開始，x.done 這幾個人已經押好
FIX_BET = """(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id);
  ms.order = ids.slice(); ms.roundNo = x.round; r.qIdx = x.round; ms.step = 'bet'; ms.judge = x.judge; ms.fighters = x.fighters; ms.on = [[], [], [], [], []]; ms.result = null; ms.passed = {};
  ms.coins = {}; ids.forEach((p, i) => ms.coins[p] = [10, 12, 9, 8, 7, 11][i]); ms.bets = {}; x.done.forEach(i => { if (ids[i]) ms.bets[ids[i]] = [i % 5]; });
  ms.last = { text: '第 ' + x.round + ' 輪：裁判是「' + ['慈祥老奶奶', '風紀委員長', '一般裁判', '正直騎士', '貪財商人', '嚴肅學者', '修道院長', '喝醉的矮人'][x.judge] + '」，大家先偷偷押注', seq: 50 + x.round };
  r.clearTimer(); r.setTimer(x.left * 1000, 'p_bet'); return true; })"""
# 結算：x.rows 每隻鬥士身上的法術（k、誰施的），x.act 每隻的判決；x.end 時是最後一輪（遊戲結束）
FIX_SHOW = """(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id), T = window.MK_TT, J = T.CM_JUDGES[x.judge];
  ms.order = ids.slice(); ms.roundNo = x.round; r.qIdx = x.round; ms.judge = x.judge; ms.fighters = x.fighters; ms.on = [[], [], [], [], []]; ms.passed = {};
  const rows = x.rows.map((l, f) => { const F = T.CM_FIGHTERS[x.fighters[f]], sp = l.map(([k, w]) => ({ k, by: ids[w] || ids[0], up: true })), m = sp.reduce((t, s) => t + T.CM_SPELLS[s.k].m, 0), act = x.act[f] || null; let keep = act === 'dispel' ? [] : sp, g = keep.some(s => T.CM_SPELLS[s.k].guard), p = F.p; keep.forEach(s => { let v = T.CM_SPELLS[s.k].v || 0; if (F.ab === 'undead') v = -v; if (g && v < 0) v = 0; p += v; }); return { f, mana: m, spells: sp, act, power: p }; });
  let best = null; rows.forEach(r2 => { if (r2.act === 'eject') return; if (best === null || r2.power > rows[best].power) best = r2.f; });
  const bets = {}, gain = {}; ms.coins = {}; ids.forEach((p, i) => { bets[p] = i ? [(i * 2 - 1) % 5] : x.bet; const b = bets[p], pr = T.CM_FIGHTERS[x.fighters[best]].prize; gain[p] = best !== null && b.indexOf(best) >= 0 ? (b.length === 1 ? pr * 2 : b.length === 2 ? pr : Math.ceil(pr / 2)) : 0; ms.coins[p] = [10, 12, 9, 8, 7, 11][i] + gain[p]; });
  ms.bets = bets; ms.result = { rows, lim: x.lim || J.lim, j: x.j || J.j, winner: best, gain, bets };
  ms.last = { text: (best === null ? '所有鬥士都被判出場' : T.CM_FIGHTERS[x.fighters[best]].n + ' 贏了！'), seq: 70 + x.round };
  r.clearTimer();
  if (x.end) { const rank = ids.slice().sort((a, b) => ms.coins[b] - ms.coins[a]); ms.final = { winners: [r.players.find(p => p.id === rank[0]).name], unit: '金幣', rank: rank.map(id => ({ name: r.players.find(p => p.id === id).name, score: ms.coins[id] })) }; r.status = 'ended'; ms.step = 'over'; }
  else { ms.step = 'show'; r.setTimer(12000, 'p_next'); }
  return true; })"""
SHOW_ROWS = [[["c2", 1]], [["b4", 0], ["b2", 2]], [["d2", 3]], [["c3", 2], ["b0", 1]], [["c4", 1], ["b5", 3], ["d1", 2], ["sg", 1], ["b3", 0]]]

# 量測：捲動、字級、按鈕高度、出界、被切掉、互相蓋住、五隻鬥士都看得到
MEASURE = """() => { const W = innerWidth, H = innerHeight, de = document.documentElement, root = document.querySelector('.cxl') || document.querySelector('.cxj') || document.querySelector('.cxa');
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && c.opacity !== '0'; };
  const name = e => (e.id || e.className || e.tagName) + '「' + e.textContent.trim().slice(0, 12) + '」', o = { scroll: [], small: [], tiny: [], clip: [], over: [] };
  if (de.scrollHeight > H + 1 || de.scrollWidth > W + 1) o.scroll.push(de.scrollWidth + 'x' + de.scrollHeight);
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('ve')) return; const r = b.getBoundingClientRect(); if (r.height < 43.5) o.small.push(name(b) + r.height.toFixed(0)); if (r.bottom > H + 1 || r.right > W + 1 || r.left < -1 || r.top < -1) o.clip.push('出界 ' + name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e)) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12.99) o.tiny.push(name(e) + f);
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if ((r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1) && !e.closest('.on1, .et, .ph span')) o.clip.push('文字出界 ' + name(e));
    for (let p = e; p && p !== root; p = p.parentElement) { const c = getComputedStyle(p); if (c.overflow === 'hidden' && !p.matches('.on1, .et, .ph span')) { const q = p.getBoundingClientRect(); if (r.bottom > q.bottom + 1.5 || r.right > q.right + 1.5 || r.left < q.left - 1.5) { o.clip.push('被切 ' + name(e)); break; } } }
    const box = e.closest('.np, .hcd, .op, .jd, .ht, .ev, .go, .bt2, .tg'); if (box && !e.closest('.on1, .et')) { const q = box.getBoundingClientRect(); if (r.right > q.right + 1.5 || r.left < q.left - 1.5) o.clip.push('擠出框 ' + name(e)); } }
  const bl = [...root.querySelectorAll('.hd, .jd, .op, .ev, .np, .sps > .sc, .sps > .sh, .zb > .sc, .ht, .hcd, .go, .bt2, .me')].filter(vis); bl.forEach((a, i) => bl.slice(i + 1).forEach(b => { if (a.contains(b) || b.contains(a)) return; const sa = a.closest('.sps'); if (sa && sa === b.closest('.sps') && root.classList.contains('ph')) return; /* 手機版法術多時小牌刻意疊在一起 */ const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3) o.over.push(name(a) + ' ╳ ' + name(b)); }));
  root.querySelectorAll('.np').forEach(s => { const k = [...s.querySelectorAll('.fn, .pv, .pz, .mn, .ab')].filter(vis).map(e => [e.className, e.getBoundingClientRect()]); k.forEach(([c, r], i) => k.slice(i + 1).forEach(([d, q]) => { if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1.5) o.over.push('名牌 ' + c + ' ╳ ' + d); })); });
  o.art = [...root.querySelectorAll('.fa > img')].map(e => Math.round(e.getBoundingClientRect().height)); if (!root.querySelector('.fs')) o.art = [99, 99, 99, 99, 99]; const sa = o.art.slice().sort((x, y) => x - y); if (o.art.length !== 5 || sa[0] < 32 || sa[1] < 44) o.over.push('鬥士太小 ' + o.art.join(',')); /* 一隻身上法術特別多時，牠自己可以小一點 */
  Object.keys(o).forEach(k => { if (Array.isArray(o[k]) && k !== 'art') { o[k] = [...new Set(o[k])]; if (!o[k].length) delete o[k]; } }); return o; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=(1280, 720), dpr=1):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr).new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE_NOW[0]); return p
    def until(f, ms=8000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.08)
        return False
    def game(n, names=NAMES, dpr=1):
        urllib.request.urlopen(BASE + "/_reset"); ps = [page(dpr=dpr if i == 0 else 1) for i in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','cheaty')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        until(lambda: a.locator(".list-pl").count() == n); a.click("[data-a=start]")
        until(lambda: a.locator(".cxa.s-bet").count() > 0, 10000); return ps
    # 測試把同一局從「結束」直接改回進行中：結束過場（src/endgame-ui.js）會擋住同一局變回進行中的資料，先清掉它記住的狀態
    UNEND = "window.MK_END_UI && MK_END_UI.clear()"
    def fix(a, judge=3, fighters=(0, 1, 2, 3, 4), bet=(0, 1), hand=HAND8, turn=0, passed=(3,), heavy=False, left=28.4):
        a.evaluate(UNEND); a.evaluate(FIX, dict(judge=judge, fighters=list(fighters), bet=list(bet), hand=list(hand), turn=turn, passed=list(passed), heavy=heavy, left=left)); a.wait_for_selector(".cxa", timeout=6000)
        a.evaluate("window.MK_VIEWS.cheaty.reset(), window.MK_UI.render()"); a.wait_for_timeout(200)
    ready = lambda a: a.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => 0))]).then(() => 1)")
    def size(p, s): p.set_viewport_size({"width": s[0], "height": s[1]}); p.wait_for_timeout(300)
    def card(a, k): a.locator(".hd2 button.hcd", has=a.locator(f"img[src*='s-{k}.']")).first.click(); a.wait_for_timeout(120)
    def settle(a): a.mouse.move(1, 1); a.evaluate("Promise.race([new Promise(r => setTimeout(r, 900)), Promise.all(document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().endTime < 5000).map(a => a.finished.catch(() => 0)))]).then(() => 1)")
    def measure(p, label):
        settle(p); m = p.evaluate(MEASURE); art = m.pop("art", []); check(not m, label + "（鬥士 " + ",".join(map(str, art)) + "）" + (json.dumps(m, ensure_ascii=False) if m else ""))
    def contrast(p, label):
        if os.environ.get("CXDBG"): p.evaluate("window.CXDBG = 1")
        items = p.evaluate("""() => { const root = document.querySelector('.cxa'), o = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement, c = getComputedStyle(e), rg = document.createRange(); rg.selectNodeContents(n); let r = rg.getBoundingClientRect(); const cl = e.closest('.on1, .et, .ph span'); if (cl) { const q = cl.getBoundingClientRect(); r = { left: Math.max(r.left, q.left), right: Math.min(r.right, q.right), top: r.top, bottom: r.bottom, width: Math.min(r.right, q.right) - Math.max(r.left, q.left) }; } /* 名字太長會以「…」收尾，只量看得到的部分 */ if (r.width < 2 || c.visibility === 'hidden') continue; let op = 1; for (let q = e; q; q = q.parentElement) op *= +getComputedStyle(q).opacity; if (op < 0.05) continue; /* 已經淡出、看不到的字 */ o.push([n.textContent.trim().slice(0, 12) + (window.CXDBG ? '@' + (e.closest('[id]') || e).id + '.' + e.className + ':' + Math.round(r.left) + ',' + Math.round(r.top) : ''), c.color.match(/[\\d.]+/g).slice(0, 3).map(Number), op, r.left, (r.top + r.bottom) / 2 - parseFloat(c.fontSize) * .45, r.right, (r.top + r.bottom) / 2 + parseFloat(c.fontSize) * .45]); } return o; }""")
        st = p.add_style_tag(content=".cmx, .cmx * { color: transparent !important; text-shadow: none !important; } .cmx .ci { visibility: hidden; }"); p.wait_for_timeout(250); im = Image.open(io.BytesIO(p.screenshot())).convert("RGB"); st.evaluate("e => e.remove()"); k = im.width / p.viewport_size["width"]
        lum = lambda c: sum(w * ((v / 255 / 12.92) if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4) for w, v in zip((.2126, .7152, .0722), c)); bad = []; low = 99
        for t, c, op, x0, y0, x1, y1 in items:
            if x1 * k < 1 or y1 * k < 1 or x0 * k > im.width - 1 or y0 * k > im.height - 1: continue
            b = im.crop((max(0, int(x0 * k)), max(0, int(y0 * k)), min(im.width, int(x1 * k) + 1), min(im.height, int(y1 * k) + 1))).resize((24, 8), Image.BOX); rs = []
            for px in [b.getpixel((i, j)) for i in range(24) for j in range(8)]:
                f = [op * a + (1 - op) * q for a, q in zip(c, px)]; a, q = sorted((lum(f), lum(px)), reverse=True); rs.append((a + .05) / (q + .05))
            r = sorted(rs)[len(rs) // 5]; low = min(low, r)
            if r < 4.5: bad.append("%s %.1f" % (t, r))
        if bad: p.screenshot(path=str(OUT / ("contrast-%d.png" % (len(list(OUT.glob("contrast-*.png"))) + 1)))) # 失敗時留一張截圖（設 CXDBG=1 會在訊息裡附上元素位置）
        check(not bad, label + "：文字對比最低 %.1f" % low + (" " + json.dumps(bad, ensure_ascii=False) if bad else ""))

    if sec("shot"): # 給人看的截圖：4 個人，輪到我施法
        ps = game(4, dpr=2); a = ps[0]
        for nm, s in (("desk", (1280, 720)), ("phone", (390, 664))):
            size(a, s); fix(a); ready(a); settle(a); a.screenshot(path=str(OUT / f"{nm}-1-start.png"))
            card(a, "d2"); settle(a); a.screenshot(path=str(OUT / f"{nm}-2-pick.png")); measure(a, nm + " 選了冰箭")
            card(a, "c3"); a.click("#cmxf-4"); settle(a); a.screenshot(path=str(OUT / f"{nm}-3-target.png")); measure(a, nm + " 詛咒對準狼人")
        [p.context.close() for p in ps]

    SIZES0 = [(360, 640), (390, 664), (390, 844), (768, 1024), (1024, 768), (1280, 720), (1440, 900), (1920, 1080)]
    def fix_bet(a, judge=3, fighters=(0, 1, 2, 3, 4), done=(1, 3), round=2, left=38.4, intro=False):
        a.evaluate(UNEND); a.evaluate(FIX_BET, dict(judge=judge, fighters=list(fighters), done=list(done), round=round, left=left)); a.wait_for_selector(".cxa.s-bet", timeout=6000)
        a.evaluate("window.MK_VIEWS.cheaty.reset(), window.MK_UI.render()"); a.wait_for_timeout(200)
        if not intro and a.locator("#cmxb-jok").count(): a.click("#cmxb-jok"); a.wait_for_timeout(150)
    def fix_show(a, judge=3, act=(None, None, None, None, "eject"), end=False, round=2, bet=(0, 1), lim=None, j=None):
        a.evaluate(UNEND); a.evaluate(FIX_SHOW, dict(judge=judge, fighters=[0, 1, 2, 3, 4], rows=SHOW_ROWS, act=list(act), end=end, round=3 if end else round, bet=list(bet), lim=lim, j=j)); a.wait_for_selector(".cxa.s-show", timeout=6000)
    def done_anim(a): a.wait_for_timeout(8600)
    if sec("shot2"): # 給人看的截圖：押注、裁判介紹、結算、最後排名（4 人）
        ps = game(4, dpr=2); a = ps[0]
        for nm, s in (("desk", (1280, 720)), ("phone", (390, 664))):
            size(a, s); fix_bet(a, intro=True); ready(a); settle(a); a.screenshot(path=str(OUT / f"{nm}-6-judge.png")); measure(a, nm + " 裁判介紹")
            a.click("#cmxb-jok"); settle(a); a.screenshot(path=str(OUT / f"{nm}-7-bet.png")); measure(a, nm + " 押注前")
            a.click("#cmxf-0"); a.click("#cmxf-1"); settle(a); a.screenshot(path=str(OUT / f"{nm}-8-bet-pick.png")); measure(a, nm + " 選了兩隻")
            a.click("#cmxb-go"); a.wait_for_selector("text=已押注，等待其他玩家", timeout=5000); settle(a); a.screenshot(path=str(OUT / f"{nm}-9-bet-wait.png")); measure(a, nm + " 押好了")
            fix_show(a); ready(a); a.wait_for_timeout(2600); a.screenshot(path=str(OUT / f"{nm}-10-show-mid.png"))
            done_anim(a); a.screenshot(path=str(OUT / f"{nm}-11-show.png")); measure(a, nm + " 結算")
            fix_show(a, judge=2, act=(None, None, None, None, "dispel"), round=1); ready(a); done_anim(a); a.screenshot(path=str(OUT / f"{nm}-12-show-dispel.png")); measure(a, nm + " 結算（驅散）")
            fix_show(a, end=True); ready(a); done_anim(a); a.screenshot(path=str(OUT / f"{nm}-13-final.png")); measure(a, nm + " 最後一輪")
            a.click("#cmxb-rank"); settle(a); a.wait_for_timeout(900); a.screenshot(path=str(OUT / f"{nm}-14-rank.png")); measure(a, nm + " 最後排名")
            av = a.evaluate("() => [...document.querySelectorAll('.rks .pav img')].map(i => i.getAttribute('src').split('/').pop().split('.')[0])"); check(len(av) == 4 and len(set(av)) == 4, nm + " 每個人的頭像都不一樣 " + ",".join(av))
            [p.context.close() for p in ps[1:]]; ps = [a] + [None] * 0
            if nm == "desk": [p.context.close() for p in ps]; ps = game(4, dpr=2); a = ps[0]
        [p.context.close() for p in ps]

    if sec("intro"): # 開場：測試站要用 --intro 建置，開在 8802（python3 build.py … --intro --out /tmp/mk2intro；bun test/fakefb.js 8802 /tmp/mk2intro）
        BASE_NOW[0] = BASE2 = os.environ.get("INTRO_BASE", "http://localhost:8802")
        for n in (4, 3, 6):
            urllib.request.urlopen(BASE2 + "/_reset"); ps = [page(dpr=2 if (i == 0 and n == 4) else 1) for i in range(n)]; a = ps[0]
            a.evaluate("localStorage.setItem('mk_lastMode','cheaty')"); a.fill("#name", NAMES[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
            for p, nm in zip(ps[1:], NAMES[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
            until(lambda: a.locator(".list-pl").count() == n); a.wait_for_timeout(300); a.click("[data-a=start]")
            check(until(lambda: all(p.locator(".cxa.in").count() for p in ps)), "%d 人：開場是詐賭巫師自己的畫面" % n)
            a.evaluate("window.MK_TEST_ROOM((r) => { r.clearTimer(); r.setTimer(60000, 'intro'); return true; })")
            check("押注鬥士，再暗中施放法術協助牠獲勝，同時避免被裁判察覺。" in a.inner_text(".cxa"), "開場有一句介紹")
            for p in ps[1:3]: p.click("#cmxn-go")
            check(until(lambda: a.locator(".rd1 .ok").count() == 2), "看得到誰準備好了"); check(ps[1].locator("#cmxn-go[disabled]").count() == 1 and "等待其他玩家" in ps[1].inner_text("#cmxn-go"), "按過之後按鈕鎖住，寫等大家準備好")
            for sz in SIZES0: size(a, sz); ready(a); a.wait_for_timeout(700); measure(a, "開場 %d 人 %dx%d" % (n, *sz))
            if n == 4:
                for nm, sz in (("desk", (1280, 720)), ("phone", (390, 664))): size(a, sz); ready(a); a.wait_for_timeout(700); a.screenshot(path=str(OUT / f"{nm}-0-intro.png"))
                size(a, (1280, 720)); contrast(a, "開場")
            for p in ps: p.locator("#cmxn-go:not([disabled])").count() and p.click("#cmxn-go")
            check(until(lambda: all(p.locator(".cxj #cmxb-jok").count() for p in ps), 8000), "大家都準備好就開始，第一輪先介紹裁判")
            check(until(lambda: a.locator(".cxj").count() == 0, 9000), "裁判介紹幾秒後自己關掉"); check(a.locator(".cxa.s-bet button.fx").count() == 5, "接著押注，五隻鬥士都可以點")
            [p.context.close() for p in ps]
        BASE_NOW[0] = BASE

    # ── 一整局（3、4、6 人）：押注（含時間到隨機押）、施法、偵測、驅散、魔力湧泉、被禁止的法術、結算、最後排名、再玩一次 ──
    def who(ps, sel): return next((p for p in ps if p.locator(sel).count()), None)
    def jok(ps):
        for p in ps:
            if p.locator("#cmxb-jok").count(): p.click("#cmxb-jok")
    def P_(p): return p.evaluate("MK_UI.S().party")
    def col(p, f): return p.evaluate("(f) => document.querySelector('#cmxf-' + f).closest('.fw').outerHTML", f)
    def turn_page(ps): until(lambda: who(ps, "#cmxb-pass:not([disabled])") is not None, 9000); return who(ps, "#cmxb-pass:not([disabled])")
    def go(p): p.click("#cmxb-go"); p.wait_for_timeout(500)
    def give(a, kinds, t=None): # 把指定的牌塞進輪到的人手上；給了 t（輪到的人的頁面）就等那個頁面收到新手牌，免得選到一半被新資料洗掉
        cnt = lambda: {k: sum(1 for h in (P_(t)["hand"] or []) if h["k"] == k) for k in kinds}
        b0 = cnt() if t is not None else None
        give0(a, kinds)
        if t is not None: until(lambda: all(v >= b0[k] + kinds.count(k) for k, v in cnt().items())); t.wait_for_timeout(250)
    def give0(a, kinds):
        a.evaluate("""(ks) => window.MK_TEST_ROOM((r) => { const ms = r.ms, busy = new Set(); Object.values(ms.hand).forEach(h => h.forEach(c => busy.add(c))); ms.on.forEach(l => l.forEach(x => busy.add(x.c)));
          ks.forEach(k => { let i = ms.cards.findIndex((x, j) => x === k && !busy.has(j));
            if (i < 0) { const id = ms.order.find(id => id !== ms.turn && ms.hand[id].some(c => ms.cards[c] === k)); if (!id) throw new Error('沒有 ' + k); i = ms.hand[id].find(c => ms.cards[c] === k); ms.hand[id] = ms.hand[id].filter(c => c !== i); ms.hand[id].push(ms.deck.shift()); } /* 都在別人手上：借一張，補一張牌堆的給他 */
            busy.add(i); ms.deck = ms.deck.filter(c => c !== i); ms.discard = ms.discard.filter(c => c !== i); ms.hand[ms.turn].push(i); }); return true; })""", kinds)
        a.wait_for_timeout(400)
    def full_game(n, sz):
        ps = game(n); a = ps[0]
        for p in ps: size(p, sz)
        names = [p.evaluate("MK_UI.S().me") for p in ps]
        for rnd in (1, 2, 3):
            check(until(lambda: all(p.locator(".cxa.s-bet").count() for p in ps), 15000), "%d 人第 %d 輪：大家都看到押注畫面" % (n, rnd))
            if rnd == 1:
                a.evaluate("window.MK_TEST_ROOM((r) => { r.ms.judge = 3; return true; })")  # 正直騎士：禁止禁忌法術
                check(until(lambda: all(p.locator(".cxj").count() for p in ps), 4000), "第一輪先介紹裁判")
            jok(ps)
            check(until(lambda: all(p.locator(".cxa.s-bet button.fx").count() == 5 for p in ps)), "押注時五隻鬥士都可以點")
            for k, p in enumerate(ps[:-1] if rnd == 1 else ps):
                picks = [k % 5] if k % 3 == 0 else [k % 5, (k + 2) % 5] if k % 3 == 1 else [0, 2, 4]
                for f in picks: p.click("#cmxf-%d" % f)
                if k == 0: check(until(lambda: ("押中" + P_(p)["fighters"][picks[0]]["n"]) in p.inner_text(".ht") or "押中可得" in p.inner_text(".ht")), "選了之後寫出押中能拿多少")
                go(p)
                if k == 0: check(until(lambda: "已押注" in p.inner_text("#cmxb-go")) and p.locator(".cxa.s-bet button.fx").count() == 0, "押好就不能改，按鈕寫已押好")
            if rnd == 1:
                check(until(lambda: "已押注" in a.inner_text(".ops") or a.locator(".ops .bdn").count() > 0), "看得到誰已經押好")
                a.evaluate("window.MK_TEST_ROOM((r) => { r.clearTimer(); r.setTimer(300, 'p_bet'); return true; })")  # 最後一個人沒押：時間到
            check(until(lambda: all(p.locator(".cxa.s-cast").count() for p in ps), 8000), "%d 人第 %d 輪：押完開始施法" % (n, rnd))
            if rnd == 1:
                lastBet = P_(ps[-1])["myBet"]; check(lastBet and len(lastBet) == 1, "時間到還沒押的人，被隨機押 1 隻")
                t = turn_page(ps); give(a, ["b2", "fb"], t)
                check(until(lambda: t.locator(".hd2 div.hcd.ban img[src*='s-fb.']").count() >= 1 and t.locator(".hd2 button.hcd img[src*='s-fb.']").count() == 0), "被裁判禁止的法術不能施放（變灰、寫裁判禁用）")
                # 附魔：蓋在鬥士身上
                card(t, "b2"); fb = t.locator(".cxa button.fx[data-a='x.f']").first; f1 = int(fb.get_attribute("data-v")); fb.click()
                check("蓋在" in t.inner_text("#cmxb-go"), "主要按鈕寫出會發生什麼（把力量祝福蓋在…身上）"); go(t); A = t
                check(until(lambda: "s-b2." in col(A, f1) and "bme" in col(A, f1)), "自己蓋的牌看得到，標著「我」")
                others = [p for p in ps if p is not A]
                check(until(lambda: all("s-b2." not in col(p, f1) and 'class="sh"' in col(p, f1) for p in others)), "別人只看到一張牌背")
                # 直接法術：翻開放（幽靈不能選）
                t = turn_page(ps); give(a, ["d2"], t); card(t, "d2")
                ghost = [i for i, F in enumerate(P_(t)["fighters"]) if F["n"] == "幽靈"]
                if ghost: check(until(lambda: t.locator("#cmxf-%d" % ghost[0]).evaluate("e => e.tagName") != "BUTTON" and "不受直接法術" in t.inner_text("#cmxf-%d" % ghost[0])), "幽靈不能選，寫出原因")
                fb = t.locator(".cxa button.fx[data-a='x.f']").first; f2 = int(fb.get_attribute("data-v")); fb.click(); go(t); B = t
                check(until(lambda: all("s-d2." in col(p, f2) for p in ps)), "翻開的直接法術大家都看得到")
                # 偵測：丟一張牌（被禁止的也可以），偷看那隻鬥士
                t = turn_page(ps)
                if t is A: t.click("#cmxb-pass"); t.click("#cmxb-pass"); t.wait_for_timeout(400); t = turn_page(ps)  # 輪回 A 了（3 人局），A 先跳過
                give(a, ["fb"], t); t.click("#cmxb-dt"); check(until(lambda: t.locator(".hd2 button.hcd img[src*='s-fb.']").count() >= 1), "偵測時被禁止的牌可以丟")
                card(t, "fb"); t.click("#cmxf-%d" % f1)
                check(until(lambda: "查看" in t.inner_text("#cmxb-go")), "偵測的按鈕寫出丟哪張、偷看哪隻"); go(t); C = t
                check(until(lambda: "s-b2." in col(C, f1) and "bey" in col(C, f1)), "偵測看到的牌只有自己看得到（有眼睛記號）")
                check(all("bey" not in col(p, f1) for p in ps if p is not C), "其他人看不到偵測的結果")
                t.wait_for_timeout(300)
                # 驅散：選翻開的法術丟掉
                t = turn_page(ps); give(a, ["sd"], t); card(t, "sd"); check(until(lambda: t.locator("button.zb").count() >= 1), "驅散時翻開的法術亮起來可以選"); t.locator("button.zb").first.click()
                check(until(lambda: "驅散" in t.inner_text("#cmxb-go")), "驅散的按鈕寫出驅散哪隻身上的哪張"); go(t)
                check(until(lambda: all("s-d2." not in col(p, f2) for p in ps)), "驅散後那張翻開的法術不見了")
                # 魔力湧泉：直接用，抽 2 張
                t = turn_page(ps); give(a, ["sw"], t); me = t.evaluate("MK_UI.S().me"); h0 = P_(t)["counts"][me]; card(t, "sw"); check(until(lambda: "魔力湧泉" in t.inner_text("#cmxb-go")), "魔力湧泉直接按使用"); go(t)
                check(until(lambda: P_(t)["counts"][me] == h0 + 1), "魔力湧泉：丟 1 張、抽 2 張")
            else:
                t = turn_page(ps); card(t, t.evaluate("(() => { const h = MK_UI.S().party.hand.filter(x => x.ok && MK_UI.S().party.spells[x.k].t === 'enchant'); return h.length ? h[0].k : MK_UI.S().party.hand[0].k; })()"))
                if t.locator(".cxa button.fx[data-a='x.f']").count(): t.locator(".cxa button.fx[data-a='x.f']").first.click(); go(t)
            for _ in range(30):  # 大家不再施法（要按兩次）
                t = who(ps, "#cmxb-pass:not([disabled])")
                if not t: break
                t.click("#cmxb-pass"); t.click("#cmxb-pass"); t.wait_for_timeout(250)
            last = rnd == 3
            check(until(lambda: all(p.locator(".cxa.s-show").count() for p in ps), 9000), "%d 人第 %d 輪：大家都停手就結算" % (n, rnd))
            R = P_(a)["result"]
            check(a.locator(".cxa .sc.rv").count() == sum(len(r["spells"]) for r in R["rows"]) and a.locator(".rsl .rp").count() == n, "結算翻開所有法術，列出每個人押了什麼、拿多少")
            a.wait_for_timeout(8800)
            if R["winner"] is not None: check(a.locator("#cmxf-%d.wn" % R["winner"]).count() == 1 and a.locator(".sm.wn").count() == 1, "標出獲勝的鬥士")
            check(all(("判出場" in a.inner_text("#cmxf-%d" % r["f"])) == (r["act"] == "eject") for r in R["rows"]), "判出場的鬥士有標記")
            if rnd == 1: measure(a, "%d 人 %dx%d 結算" % (n, *sz)); a.screenshot(path=str(OUT / ("g%d-show.png" % n)))
            if not last: a.evaluate("window.MK_TEST_ROOM((r) => { r.clearTimer(); r.setTimer(200, 'p_next'); return true; })")
        check(until(lambda: all(p.locator("#cmxb-rank, .cxa.rk").count() for p in ps), 6000), "%d 人：最後一輪結算後可以看排名" % n)
        check(until(lambda: a.locator(".cxa.rk").count() == 1, 12000), "最後一輪的開牌看完，自動換成最後排名")
        coins = P_(a)["coins"]; li = a.locator(".rks li")
        check(li.count() == n and all(int(li.nth(k).locator(".cn b").inner_text()) >= int(li.nth(k + 1).locator(".cn b").inner_text()) for k in range(n - 1)), "排名照金幣多少排")
        measure(a, "%d 人 %dx%d 最後排名" % (n, *sz)); a.screenshot(path=str(OUT / ("g%d-rank.png" % n)))
        a.click("#cmxb-last"); check(a.locator(".cxa.s-show").count() == 1, "可以回去看最後一輪的結果"); a.click("#cmxb-rank")
        check(ps[1].locator("#cmxf-again").count() == 0 and "等待房主選擇" in ps[1].inner_text(".cxa"), "不是房主的人等房主決定")
        a.click("#cmxf-again"); check(until(lambda: all(p.locator(".cxa.s-bet").count() for p in ps), 10000), "再玩一次：重新開始押注")
        [p.context.close() for p in ps]
    if sec("game"):
        for n, sz in [g for g in ((3, (1280, 720)), (4, (390, 664)), (6, (1024, 768))) if not os.environ.get("GAMES") or str(g[0]) in os.environ["GAMES"].split(",")]: full_game(n, sz)

    SIZES = [(360, 640), (390, 664), (390, 844), (768, 1024), (1024, 768), (1280, 720), (1440, 900), (1920, 1080)]
    if os.environ.get("SIZES"): SIZES = [tuple(map(int, x.split("x"))) for x in os.environ["SIZES"].split(",")]
    COUNTS = [int(x) for x in os.environ.get("COUNTS", "3,4,5,6").split(",")]
    def states(a, n, s): # 同一個尺寸：選牌前、選牌後、選好目標、偵測、驅散、別人的回合
        tag = "%d 人 %dx%d" % (n, *s)
        fix(a, heavy=n >= 5); ready(a); measure(a, tag + " 選牌前")
        card(a, "d2"); measure(a, tag + " 選了冰箭"); a.click("#cmxf-4"); measure(a, tag + " 冰箭對準狼人")
        a.click("#cmxb-dt"); card(a, "fb"); a.click("#cmxf-0"); measure(a, tag + " 偵測")
        a.click("#cmxb-dt"); card(a, "sd"); a.locator("button.zb").first.click(); measure(a, tag + " 驅散")
        if s in ((360, 640), (1280, 720), (1024, 768)): contrast(a, tag)
        a.screenshot(path=str(OUT / ("z%d-%d.png" % (n, s[0] * 10000 + s[1]))))
        fix(a, turn=1, heavy=n >= 5); measure(a, tag + " 別人的回合")
        fix_bet(a, intro=True); measure(a, tag + " 裁判介紹"); a.click("#cmxb-jok"); measure(a, tag + " 押注前")
        for f in (0, 2, 4): a.click("#cmxf-%d" % f)
        measure(a, tag + " 押三隻"); a.click("#cmxb-go"); a.wait_for_timeout(400); measure(a, tag + " 押好了")
        if s in ((360, 640), (1280, 720)): contrast(a, tag + " 押注")
        fix_show(a); done_anim(a); measure(a, tag + " 結算")
        if s in ((360, 640), (1280, 720)): contrast(a, tag + " 結算")
        fix_show(a, end=True); done_anim(a); measure(a, tag + " 最後一輪"); a.click("#cmxb-rank"); a.wait_for_timeout(900); measure(a, tag + " 最後排名")
        if s in ((360, 640), (1280, 720)): contrast(a, tag + " 最後排名")
        a.evaluate("window.MK_TEST_ROOM((r) => { r.status = 'playing'; return true; })")
    if sec("size"):
        for n in COUNTS:
            ps = game(n, names=LONG); a = ps[0]
            for s in SIZES: size(a, s); states(a, n, s)
            [p.context.close() for p in ps]

    if sec("secret"): # 別人蓋的法術不能出現在畫面、圖片檔名、替代文字或隱藏欄位裡
        ps = game(4); a, b = ps[0], ps[1]; fix(a); b.wait_for_selector(".cxa", timeout=6000); b.wait_for_timeout(400)
        for p, who in ((a, "我"), (b, "阿喵")):
            html = p.evaluate("document.querySelector('.cxa').outerHTML")
            hidden = p.evaluate("MK_UI.S().party.fighters.map(F => F.spells.filter(x => !x.k).length).reduce((a, b) => a + b, 0)")
            known = p.evaluate("MK_UI.S().party.fighters.map(F => F.spells.filter(x => x.k).map(x => x.k)).flat()")
            imgs = set(__import__("re").findall(r"s-(\w\w)\.webp", html))
            check(imgs <= set(known) | set(x["k"] for x in p.evaluate("MK_UI.S().party.hand")), who + "：畫面上的法術圖只有看得到的牌和自己的手牌")
            check(html.count('class="sh"') == sum(1 for x in p.evaluate("MK_UI.S().party.fighters") if any(not s["k"] for s in x["spells"])), who + "：看不到的牌只畫牌背（" + str(hidden) + " 張）")
        check("s-c2.webp" not in a.evaluate("document.querySelector('#cmxf-0').closest('.fw').outerHTML"), "我看不到阿喵在史萊姆身上蓋的虛弱")
        check("s-b4.webp" not in b.evaluate("document.querySelector('#cmxf-1').closest('.fw').outerHTML"), "阿喵看不到我在哥布林身上蓋的巨人之力")
        check("s-c3.webp" in a.evaluate("document.querySelector('#cmxf-3').closest('.fw').outerHTML") and "s-c3.webp" not in b.evaluate("document.querySelector('#cmxf-3').closest('.fw').outerHTML"), "偵測看到的詛咒只有我看得到")
        [p.context.close() for p in ps]

    br.close()
print("\n" + ("全部通過" if not fails else "失敗 %d 項：\n" % len(fails) + "\n".join(fails)))
if errs: print("頁面錯誤：", errs[:8])
sys.exit(1 if fails or errs else 0)
