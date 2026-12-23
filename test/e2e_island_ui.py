"""禁制之島每個狀態的版面檢查和截圖：各種尺寸、2～4 位探險家。畫面資料都由正式引擎產生（只擺局面，不改規則）。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_island_ui.py 截圖資料夾
環境變數：BASE 測試站網址、SIZES=375x812,1280x800、STATES=act,swim（只跑這些開頭的狀態）、ROLES=4、NAME2=隊友的名字、DPR=2
檢查：左右不能捲、字至少 13px、按鈕至少 44px 高、區塊間隔至少 12px、文字和按鈕沒有被切掉或互相蓋住、手機每個狀態的主要按鈕在第一個畫面裡；最後列出手機每個狀態的頁面長度"""
import json, os, pathlib, sys, time, urllib.request
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/isui"); OUT.mkdir(parents=True, exist_ok=True)
SIZES = [tuple(map(int, s.split("x"))) for s in os.environ.get("SIZES", "375x812,390x844,412x915,1280x800,1440x900").split(",")]
ONLY = [x for x in os.environ.get("STATES", "").split(",") if x]; ROLES = [int(x) for x in os.environ.get("ROLES", "4").split(",")]; DPR = float(os.environ.get("DPR", "1")); NAME2 = os.environ.get("NAME2", "弟弟")
fails, errs, lens = [], [], {}
def check(c, label):
    if not c: print("✘ " + label, flush=True); fails.append(label)

# 擺局面：島照 FI_TILES 的順序排好；第 1、3 位探險家是我操作，第 2、4 位是隊友
HEAD = """const A = r.players[0].id, B = r.players[1].id, FI = M.island; r.clearTimer(); r.laters = []; r.status = 'playing'; ms.final = null; ms.win = null; r.endGameState = null;
  const K = 'landing moon sun whisper howl ember shadow coral tidal bronze copper gold iron silver bridge cliff forest dunes lagoon marsh observ phantom hollow tower'.split(' ');
  if (!ms.base) ms.base = JSON.parse(JSON.stringify(ms.tiles)); const by = {}; ms.base.forEach(t => { by[t.k] = t; }); const xy = ms.base.map(t => [t.x, t.y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const ORD = 'tower moon dunes landing marsh coral whisper bridge gold sun ember observ iron forest howl bronze cliff tidal copper shadow phantom silver lagoon hollow'.split(' ');
  ms.tiles = ORD.map((k, i) => ({ k, n: by[k].n, t: by[k].t, x: xy[i][0], y: xy[i][1], st: 'dry' })); const T = k => ORD.indexOf(k), st = (s, ...L) => L.forEach(k => { ms.tiles[T(k)].st = s; });
  let id = 0; const c = k => ({ id: 'q' + (id++) , k }), H = s => s.split(' ').filter(Boolean).map(c);
  const role = (i, rr, pos, h) => ({ i, r: rr, owner: i % 2 ? B : A, pos: T(pos), hand: H(h), flew: false });
  ms.roles = [role(0, x.r0 || 'pilot', 'sun', 'earth earth fire'), role(1, 'engineer', 'iron', 'wind wind ocean heli'), role(2, 'messenger', 'sun', 'ocean sand'), role(3, 'diver', 'cliff', 'fire fire fire wind earth')].slice(0, x.k);
  st('flood', 'ember', 'bronze', 'coral', 'whisper'); st('sunk', 'dunes', 'marsh', 'phantom'); ms.flooded = [T('ember'), T('marsh')]; ms.wave = null; ms.draw = null; ms.captured = { wind: true }; ms.water = 4; ms.turn = 0; ms.left = 3; ms.step = 'act'; ms.need = null; ms.queue = []; ms.turnNo = 4; ms.resume = null;
  ms.last = { text: '工程師 補強了「鋼鐵之門」和「赤紅森林」', seq: (ms.last ? ms.last.seq : 0) + 1 }; r.setTimer(214000, 'p_turn');
  const deck = (...k) => { ms.deck = H('earth wind fire ocean earth heli').concat(k.reverse().map(c)); }, flood = (...k) => { ms.floodDis = []; ms.flood = ['gold', 'copper', 'silver'].map(T).concat(k.reverse().map(T)); };
"""
def S(js): return HEAD + js
def T(k): return ".isx-t[data-k=%s]" % k
def go(*sel):
    def f(p):
        for s in sel: p.click(s); p.wait_for_timeout(60)
    return f
def seen(sel): return lambda p: p.wait_for_selector(sel, timeout=15000)
ACT = ["#isx-mode-move", "#isx-end", ".isx-ex.turn .isx-h", ".isx-gr"]
STATES = [
    # 名稱、擺局面、之後在畫面上做的事、手機第一個畫面裡一定要看得到的東西、從誰的畫面看（0 我、1 隊友）
    ("act-1輪到我", "", None, ACT, 0),
    ("act-2移動（飛行員可以飛）", "", go("#isx-mode-move"), [".isx-gr", "#isx-cancel"], 0),
    ("act-3移動（探險家斜走）", "ms.roles[0].r = 'explorer';", go("#isx-mode-move"), [".isx-gr", "#isx-cancel"], 0),
    ("act-4移動（潛水員穿過水）", "ms.roles[0].r = 'diver'; ms.roles[0].pos = T('observ'); ms.roles = ms.roles.slice(0, 3); st('sunk', 'ember'); st('flood', 'sun', 'gold');", go("#isx-mode-move"), [".isx-gr", "#isx-cancel"], 0),
    ("act-5補強（工程師選兩塊）", "ms.roles[0].r = 'engineer'; ms.roles[1].r = 'pilot'; st('flood', 'sun');", go("#isx-mode-shore", T("sun"), T("ember")), [".isx-gr", "#isx-shoreGo"], 0),
    ("act-6交寶物卡", "if (x.k === 2) ms.roles[1].pos = T('sun');", go("#isx-mode-give", ".isx-ex.turn .isx-c.k-earth >> nth=0"), [".isx-ex.turn .isx-c.on", "[data-a='x.giveTo']"] , 0),
    ("act-7信差交給遠方", "ms.roles[0].r = 'messenger'; if (ms.roles[2]) ms.roles[2].r = 'pilot';", go("#isx-mode-give", ".isx-ex.turn .isx-c.k-fire"), [".isx-ex.turn .isx-c.on", "[data-a='x.giveTo']"], 0),
    ("act-8不能交牌的原因", "ms.roles[0].pos = T('gold');", go("#isx-mode-give"), ["#isx-cancel"], 0),
    ("act-9可以取得寶物", "ms.roles[0].hand = H('earth earth earth earth heli');", None, ACT + ["#isx-capture"], 0),
    ("act-10領航員帶隊友", "ms.roles[0].r = 'navigator';", go("#isx-mode-nav", "#isx-navRole-1"), [".isx-gr", "#isx-cancel"], 0),
    ("act-11領航員的行動", "ms.roles[0].r = 'navigator'; ms.left = 1;", None, ACT + ["#isx-mode-nav"], 0),
    ("act-12直升機", "ms.roles[0].hand = H('earth earth fire heli');", go(".isx-ex.turn .isx-c.k-heli", "#isx-heliWho-0"), [".isx-gr", "#isx-heliWho-0", "#isx-cancel"], 0),
    ("act-13沙包", "ms.roles[0].hand = H('earth sand fire');", go(".isx-ex.turn .isx-c.k-sand"), [".isx-gr", "#isx-cancel"], 0),
    ("act-14全員可以離開", "ms.captured = { earth: true, wind: true, fire: true, ocean: true }; ms.roles.forEach(X => { X.pos = T('landing'); }); ms.roles[0].hand = H('earth heli');", None, [".isx-gr", "#isx-end", "[data-a='x.win']"], 0),
    ("act-15水位快到頂", "ms.water = 9; ms.captured = { earth: true, wind: true, fire: true }; st('sunk', 'ember', 'bronze', 'whisper', 'howl', 'tower', 'hollow');", None, ACT, 0),
    ("wait-1等別人的回合", "", None, [".isx-gr", ".isx-ex.turn .isx-h"], 1),
    ("wait-2等別人時用特殊卡", "ms.turn = 1; ms.roles[0].hand = H('heli earth sand');", None, [".isx-gr", ".isx-dk [data-a='x.special']"], 0),
    ("discard-1棄牌", "ms.step = 'discard'; ms.need = 0; ms.resume = 'flood'; ms.roles[0].hand = H('earth earth fire wind ocean heli'); r.setTimer(83000, 'p_discard');", None, [".isx-ex.turn .isx-h", "#isx-discard"], 0),
    ("discard-2選了直升機", "ms.step = 'discard'; ms.need = 0; ms.resume = 'flood'; ms.roles[0].hand = H('earth earth fire wind ocean heli sand'); r.setTimer(83000, 'p_discard');", go(".isx-ex.turn .isx-c.k-heli"), [".isx-ex.turn .isx-c.on", "#isx-discard", ".isx-dk [data-a='x.special']"], 0),
    ("discard-3等別人棄牌", "ms.step = 'discard'; ms.need = 1; ms.resume = 'act'; ms.roles[1].hand = H('earth earth fire wind ocean sand'); r.setTimer(83000, 'p_discard');", None, [".isx-gr"], 0),
    ("swim-1游泳", "ms.step = 'swim'; ms.need = 0; ms.queue = [0]; ms.roles[0].r = 'explorer'; st('sunk', 'sun'); ms.flooded = [T('sun'), T('gold')]; st('flood', 'gold'); r.setTimer(77000, 'p_swim');", None, [".isx-t.hot", ".isx-gr"], 0),
    ("swim-2等別人游泳", "ms.step = 'swim'; ms.need = 1; ms.queue = [1]; st('sunk', 'iron'); ms.flooded = [T('iron')]; r.setTimer(9000, 'p_swim');", None, [".isx-gr"], 0),
    ("play-0取得寶物", "ms.roles[0].hand = H('earth earth earth earth heli');", lambda p: (p.click("#isx-capture"), seen(".isx-gn")(p)), [".isx-fx", "#isx-skip", ".isx-gc"], 0),
    ("play-1抽寶物卡", "deck('ocean', 'heli'); flood('ember', 'gold', 'landing');", lambda p: (p.click("#isx-end"), seen(".isx-bc.isx-up >> nth=1")(p)), [".isx-fx", "#isx-skip"], 0),
    ("play-2水位上升", "deck('rise', 'heli'); flood('ember', 'gold', 'landing');", lambda p: (p.click("#isx-end"), seen(".isx-ri")(p)), [".isx-fx", "#isx-skip"], 0),
    ("play-3淹水", "deck('fire', 'heli'); flood('gold', 'ember', 'landing');", lambda p: (p.click("#isx-end"), seen(".isx-co.flood")(p)), [".isx-fc", "#isx-skip"], 0),
    ("play-4沉沒", "deck('fire', 'heli'); flood('ember', 'gold', 'landing');", lambda p: (p.click("#isx-end"), seen(".isx-co.sunk")(p)), [".isx-fc", "#isx-skip"], 0),
    ("play-5翻完", "deck('fire', 'wind'); flood('gold', 'ember', 'landing');", lambda p: (p.click("#isx-end"), p.click("#isx-skip"), p.wait_for_timeout(200)), [".isx-gr"], 0),
    ("sheet-1地塊正常", "", go(T("moon")), ["#isxdx"], 0),
    ("sheet-2地塊淹水有人", "ms.roles[0].pos = T('ember'); if (ms.roles[2]) ms.roles[2].pos = T('ember');", go(T("ember")), ["#isxdx"], 0),
    ("sheet-3地塊沉沒", "", go(T("marsh")), ["#isxdx"], 0),
    ("sheet-4水位和寶物", "", go("#isx-top"), ["#isxdx"], 0),
    ("sheet-5規則", "", go("#isx-rules"), ["#isxdx"], 0),
    ("sheet-6紀錄", "", go("#isx-log"), ["#isxdx"], 0),
    ("sheet-7選單", "", go("#isx-menu"), ["#isxdx"], 0),
    ("sheet-8離開", "", lambda p: p.evaluate("MK_VIEWS.island.click('sheet','leave')"), ["#isxdx"], 0),
    ("sheet-9結束本局", "", lambda p: p.evaluate("MK_VIEWS.island.click('sheet','abort')"), ["#isxdx"], 0),
    ("over-1成功逃離", "ms.captured = { earth: true, wind: true, fire: true, ocean: true }; ms.roles.forEach(X => { X.pos = T('landing'); }); FI.finish(r, true, '全員搭直升機離開了禁制之島');", None, ["#isxf-again", ".isx-er h2", ".isx-et"], 0),
    ("over-2降落場沉沒", "st('sunk', 'landing'); FI.finish(r, false, FI.checkLose(ms));", None, ["#isxf-again", ".isx-er h2", ".isx-wy"], 0),
    ("over-3神殿都沉沒", "st('sunk', 'ember', 'shadow'); FI.finish(r, false, FI.checkLose(ms));", None, [".isx-er h2", ".isx-wy"], 1),
    ("over-4水位到頂", "ms.water = 9; deck('rise', 'heli'); FI.endActions(r);", None, ["#isxf-again", ".isx-er h2", ".isx-wy"], 0),
    ("over-5無處可游", "ms.roles[0].pos = T('tower'); st('sunk', 'tower', 'moon', 'landing', 'dunes'); st('dry', 'landing'); ms.roles[0].r = 'engineer'; st('sunk', 'landing'); ms.queue = [0]; FI.nextSwim(r);", None, ["#isxf-again", ".isx-er h2", ".isx-wy"], 0),
    ("over-6查看島嶼", "st('sunk', 'landing'); FI.finish(r, false, FI.checkLose(ms));", go("#isx-sheet-isle"), ["#isxdx"], 0),
]
MEASURE = """(must) => { const W = innerWidth, H = innerHeight, de = document.documentElement, ly = document.querySelector('.isx-ly'), root = ly || document.querySelector('.isx-app'), o = {}, add = (k, v) => { (o[k] = o[k] || new Set()).add(v); };
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none'; }, name = e => (e.id || String(e.className).slice(0, 30) || e.tagName) + '「' + e.textContent.trim().slice(0, 12) + '」';
  if (de.scrollWidth > W) add('左右超出', de.scrollWidth);
  root.querySelectorAll('main, .isx-db, .isx-cr, .isx-cl').forEach(m => { if (m.scrollWidth > m.clientWidth + 1) add('左右超出', name(m) + m.scrollWidth + '>' + m.clientWidth); });
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('isx-ve')) return; const r = b.getBoundingClientRect(); if (r.height < 43.5) add('按鈕太矮', name(b) + Math.round(r.height)); if (r.width < 40) add('按鈕太窄', name(b) + Math.round(r.width)); if (r.right > W + 1 || r.left < -1) add('按鈕出界', name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e)) continue; const c = getComputedStyle(e), f = parseFloat(c.fontSize); if (f < 12.99) add('字太小', name(e) + f);
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) add('文字出界', name(e)); if (c.textOverflow === 'ellipsis') { if (e.scrollWidth > e.clientWidth + 1) add('名字縮短', name(e)); continue; }
    const box = e.closest('.isx-b, .isx-t, .isx-c, .isx-ex, .isx-ro, .isx-now, .isx-ck, .isx-top, .isx-pn, .isx-hd h1, .isx-hd nav button, .isx-et > span, .isx-wy, .isx-re li, .isx-fc'), q = box && box.getBoundingClientRect(); if (q && !e.closest('.isx-co') && (r.right > q.right + 1.5 || r.left < q.left - 1.5 || r.bottom > q.bottom + 2 || r.top < q.top - 3)) add('文字超出框', name(e) + '⊄' + String(box.className).slice(0, 24)); }
  const E1 = [...root.querySelectorAll('.isx-e1, .isx-w, .isx-t2, .isx-hd, .isx-en')].filter(vis); E1.forEach(x => { const k = [...x.children].filter(vis).map(e => [e, e.getBoundingClientRect()]).filter(q => getComputedStyle(q[0]).position !== 'absolute'); k.forEach((a, i) => k.forEach((b, j) => { if (j <= i) return; const w = Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left), h = Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top); if (w > 1 && h > 1) add('重疊', name(a[0]) + '×' + name(b[0])); })); });
  if (!ly) { const ph = root.classList.contains('ph'), sec = [...root.querySelectorAll(ph ? '.isx-main > *' : '.isx-cl > *, .isx-cc > *, .isx-cr > *')].filter(vis), R = sec.map(e => e.getBoundingClientRect());
    if (ph) for (let i = 1; i < R.length; i++) if (R[i].top - R[i - 1].bottom < 11.5) add('間隔不到12', name(sec[i]) + (R[i].top - R[i - 1].bottom).toFixed(1));
    sec.forEach((a, i) => sec.forEach((b, j) => { if (j <= i) return; const p = R[i], q = R[j], x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) add('重疊', name(a) + '×' + name(b)); }));
    const gr = root.querySelector('.isx-main > .isx-is .isx-gr, .isx-cc .isx-gr'); if (gr) { const q = gr.getBoundingClientRect(); if (q.left < 0 || q.right > W) add('島出界', Math.round(q.right)); if (!ph) { const c = root.querySelector('.isx-cc').getBoundingClientRect(); if (q.bottom > c.bottom + 1 || q.top < root.querySelector('.isx-now').getBoundingClientRect().bottom - 1) add('島出界', 'dk ' + Math.round(q.bottom) + '>' + Math.round(c.bottom)); } }
    root.querySelectorAll('.isx-pw').forEach(p => { const t = p.closest('.isx-t').getBoundingClientRect(); [...p.children].forEach(i => { const q = i.getBoundingClientRect(); if (q.left < t.left - 4 || q.right > t.right + 4 || q.top < t.top - 8) add('棋子出格', p.className + Math.round(q.top - t.top)); }); });
    if (!ph) root.querySelectorAll('.isx-cl, .isx-cr').forEach(c => { if (c.scrollHeight > c.clientHeight + 2) o.scroll = (o.scroll || 0) + c.scrollHeight - c.clientHeight; });
    const dock = root.querySelector('.isx-dk'), dt = dock && vis(dock) ? dock.getBoundingClientRect().top : H, mt = root.querySelector('.isx-main').getBoundingClientRect();
    must.forEach(q => { const e = [...root.querySelectorAll(q)].filter(vis)[0]; if (!e) return add('找不到', q); const r = e.getBoundingClientRect(), ind = dock && dock.contains(e); if (r.top < -1 || (ph && !ind && r.bottom > dt + 1) || r.bottom > H + 1) add('不在第一個畫面', q + ' ' + Math.round(r.bottom) + '>' + Math.round(ind ? H : dt)); });
    if (ph) { const m = root.querySelector('.isx-main'); o.len = Math.round(mt.top + m.scrollHeight + (dock ? dock.getBoundingClientRect().height : 0)); }
  } else must.forEach(q => { const e = root.querySelector(q); if (!e || e.getBoundingClientRect().bottom > H || e.getBoundingClientRect().top < 0) add('不在第一個畫面', q); });
  const b = ly && ly.querySelector('.isx-db'); if (b) { const r = b.getBoundingClientRect(); if (r.bottom > H + 1) add('面板超出', Math.round(r.bottom)); o.len = Math.round(b.scrollHeight); }
  const res = {}; Object.keys(o).forEach(k => { res[k] = o[k] instanceof Set ? [...o[k]] : o[k]; }); return res; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    urllib.request.urlopen(BASE + "/_reset")
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=DPR, reduced_motion="reduce").new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.set_default_timeout(5000); p.goto(BASE); return p
    a, b = page(), page(); a.evaluate("localStorage.setItem('mk_lastMode','island')")
    for p, av in ((a, "is-0"), (b, "is-5")): p.evaluate("a => localStorage.setItem('mk_av', a)", av); p.reload()  # 兩個人都選禁制之島的人物當頭像
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
    b.fill("#name", NAME2); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000); a.wait_for_timeout(600)
    a.click('[data-a=setRoles][data-v="4"]'); a.wait_for_timeout(400); a.click("[data-a=start]"); a.wait_for_selector(".isx-gr", timeout=9000); b.wait_for_selector(".isx-gr", timeout=9000)
    room = lambda js, x: a.evaluate("(x) => MK_TEST_ROOM((r, M) => { const ms = r.ms; " + js + " ; return ms.last.seq; })", x)
    for k in ROLES:
        for name, js, do, must, who in STATES:
            if ONLY and not any(name.startswith(q) for q in ONLY): continue
            p = (a, b)[who]
            for w, h in SIZES:
                tag = "%s %d位探險家 %dx%d" % (name, k, w, h); p.set_viewport_size({"width": w, "height": h})
                for body in (HEAD, S(js)): # 先回到基本局面，再擺這個狀態；終局提示和播放中的動畫都清掉，畫面才不會停在上一個狀態
                    for q in (a, b): q.evaluate("MK_END_UI.clear(); MK_VIEWS.island.reset()")
                    seq = room(body, {"k": k}); p.wait_for_function("(n) => { const P = MK_UI.S().party; return P && P.last.seq >= n; }", arg=seq, timeout=12000); p.wait_for_timeout(80)
                p.evaluate("MK_VIEWS.island.click('sheet','')")
                if name.startswith("over"): p.wait_for_selector(".isx-end", timeout=16000)
                try:
                    if do: do(p)
                except Exception as e: check(False, tag + "：操作失敗 " + str(e).split("\n")[0])
                if not name.startswith("play"): p.wait_for_timeout(100); p.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => 0))]).then(() => 1)")
                m = p.evaluate(MEASURE, must); ln, sc, sh = m.pop("len", None), m.pop("scroll", None), m.pop("名字縮短", None)
                if w < 1000 and ln: lens.setdefault(name, {})["%d位 %dx%d" % (k, w, h)] = ln
                if sc: print("・電腦版旁邊要捲 %dpx：%s" % (sc, tag))
                check(not m, tag + "：" + json.dumps(m, ensure_ascii=False)[:700]); p.mouse.move(1, 1); p.evaluate("document.getElementById('egBanner')?.remove()"); p.screenshot(path=str(OUT / (name + "_%d位_%dx%d.png" % (k, w, h))))
    br.close()
print("\n手機每個狀態的頁面長度（px）")
for n, d in lens.items(): print(n, "｜", "、".join("%s：%d" % (x, y) for x, y in d.items()))
errs = [e for e in errs if "favicon" not in e]
print("頁面錯誤：", errs[:5]); print("版面問題：%d 個" % len(fails)); sys.exit(1 if fails or errs else 0)
