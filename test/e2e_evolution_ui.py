"""演化論每個狀態的版面檢查和截圖：各種尺寸、2～6 個位子、1～6 個物種。畫面資料都由正式引擎產生（只擺局面，不改規則）。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_evolution_ui.py 截圖資料夾
環境變數：BASE 測試站網址、SIZES=375x812,1280x800、STATES=food,play（只跑這些開頭的狀態）、SEATS=6、SP=3（我的物種數）、DPR=2
檢查：左右不能捲、字至少 13px、按鈕至少 44px 高、區塊間隔至少 12px、文字和按鈕沒有被切掉或互相蓋住、手機每個狀態的主要按鈕在第一個畫面裡；最後列出手機每個狀態的頁面長度"""
import json, os, pathlib, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/evui"); OUT.mkdir(parents=True, exist_ok=True)
SIZES = [tuple(map(int, s.split("x"))) for s in os.environ.get("SIZES", "375x812,390x844,412x915,1280x800,1440x900").split(",")]
ONLY = [x for x in os.environ.get("STATES", "").split(",") if x]; SEATS = [int(x) for x in os.environ.get("SEATS", "4").split(",")]; SPN = [int(x) for x in os.environ.get("SP", "3").split(",")]; DPR = float(os.environ.get("DPR", "1"))
fails, errs, lens = [], [], {}
def check(c, label):
    if not c: print("✘ " + label, flush=True); fails.append(label)

# 擺局面：me 是真人，o 是其他位子；k 是我有幾個物種
HEAD = """const T = (t, f) => ({ id: 'z' + Math.random().toString(36).slice(2, 8), t, f: f == null ? 3 : f }), me = r.players[0].id, o = ms.order.filter(x => x !== me); r.clearTimer(); r.laters = [];
  const sp = (id, bs, pop, food, fat, tr, h) => ({ id, bs, pop, food, fat, traits: tr.map(t => T(t)), hidden: (h || []).map(t => T(t)) });
  const MINE = [sp('m1', 2, 3, 0, 0, ['foraging', 'camo', 'fat']), sp('m2', 4, 3, 0, 0, ['carnivore', 'intelligence']), sp('m3', 1, 2, 0, 0, ['omnivore', 'sentinel']), sp('m4', 3, 6, 0, 2, ['fat', 'herding', 'longneck']), sp('m5', 1, 1, 0, 0, []), sp('m6', 2, 4, 0, 0, ['mimic', 'cooperation'])];
  const OTH = [[sp('a1', 2, 3, 0, 0, ['burrowing', 'fertile']), sp('a2', 3, 2, 0, 0, ['cooperation'])], [sp('b1', 1, 2, 0, 0, ['climbing', 'venom']), sp('b2', 2, 4, 0, 0, ['herding', 'camo', 'hardy']), sp('b3', 4, 1, 0, 0, ['longneck'])], [sp('c1', 5, 2, 0, 0, ['carnivore', 'pack', 'ambush'])], [sp('d1', 1, 1, 0, 0, ['tail']), sp('d2', 2, 2, 0, 0, ['shell', 'mimic'])], [sp('e1', 3, 3, 0, 0, ['fat', 'intelligence', 'foraging']), sp('e2', 1, 2, 0, 0, []), sp('e3', 2, 2, 0, 0, ['shell'])]];
  if (o.length === 1) OTH[0] = [OTH[1][0], OTH[2][0]]; // 兩個位子：對手有攀爬的物種和肉食動物，獵捕、天敵提醒才擺得出來
  ms.round = 4; ms.lastRound = false; ms.nextLast = false; ms.P[me].sp = MINE.slice(0, x.k); o.forEach((p, i) => { ms.P[p].sp = OTH[i]; ms.P[p].hand = [T('hardy'), T('tail'), T('fat'), T('camo')]; ms.P[p].food = null; ms.P[p].done = false; ms.P[p].auto = false; }); ms.P[me].food = null; ms.P[me].done = false; ms.P[me].auto = false; ms.P[me].bag = 14; ms.report = null;
  ms.P[me].hand = [T('sentinel', 3), T('longneck', 5), T('carnivore', -2), T('omnivore', 1), T('fertile', 2), T('hardy', 6)]; ms.hole = 2; ms.scrap = 0; ms.first = ms.order.indexOf(o[0]); ms.snap = null; ms.back = null; ms.foodCards = null; ms.turn = null; ms.last = { text: '第 4 回合：每位玩家蓋上 1 張食物卡', seq: (ms.last ? ms.last.seq : 0) + 1 };
  const REP = () => ms.order.map((p, i) => ({ pid: p, ate: 7 - i, hunt: i === 1 ? 2 : 0, hurt: i === 2 ? 1 : 0, starve: p === me ? 2 : i === 2 ? 1 : 0, dead: i === 2 ? 1 : 0, sp: p === me ? [{ id: 'm1', bs: 2, from: 3, to: 3, t: ['foraging', 'camo', 'fat'], why: 'full' }, { id: 'm2', bs: 4, from: 4, to: 2, t: ['carnivore', 'intelligence'], why: 'starve' }, { id: 'm3', bs: 1, from: 2, to: 3, t: ['fertile'], why: 'fertile' }, { id: 'm4', bs: 1, from: 2, to: 2, t: ['hardy'], why: 'hardy' }].slice(0, Math.max(2, x.k)) : i === 2 ? [{ id: 'q1', bs: 1, from: 1, to: 0, t: ['tail'], why: 'dead' }, { id: 'q2', bs: 1, from: 2, to: 2, t: [], why: 'full' }] : [{ id: 'q' + i, bs: 2, from: 2, to: 2, t: ['shell', 'mimic'], why: 'full' }] }));
  const play = (tog) => { ms.step = 'play'; ms.turns = !tog; if (tog) { ms.snap = {}; ms.back = {}; ms.order.forEach(p => { ms.P[p].trash = []; ms.snap[p] = JSON.parse(JSON.stringify(ms.P[p].sp)); ms.back[p] = JSON.stringify({ hand: ms.P[p].hand, sp: ms.P[p].sp }); }); } r.setTimer(118000, 'p_turn'); };
  const feed = (who, fresh) => { ms.step = 'feed'; ms.turn = who; ms.k = (ms.order.indexOf(who) - ms.first + ms.order.length) % ms.order.length; ms.hole = 6; ms.foodCards = ms.order.map((p, i) => ({ pid: p, f: [5, 3, -1, 4, 2, 6][i], t: 'fat' })); ms.last = { text: fresh ? '特性翻開。食物卡總和 +9，水源區有 6 個植物' : ms.names[o[0]] + ' 的物種吃了 2 個植物，分給鄰居 1 份（水源區剩 6）', seq: ms.last.seq + 1 }; r.setTimer(48000, 'p_turn'); };
  const eat = () => { ms.P[me].sp.forEach((s, i) => { s.food = [1, 0, 0, 6, 1, 2][i]; }); o.forEach(p => ms.P[p].sp.forEach((s, i) => { s.food = Math.min(s.pop, i); })); ms.scrap = 2; };
"""
def S(js): return HEAD + js
STATES = [
    # 名稱、擺局面、之後在畫面上做的事、手機第一個畫面裡一定要看得到的東西（selector）
    ("food-1選食物", "ms.step = 'food'; ms.P[o[0]].food = ms.P[o[0]].hand.pop(); r.setTimer(55000, 'p_food');", None, [".evx-hand .evx-card", "#evx-food"]),
    ("food-2選了一張牌", "ms.step = 'food'; ms.P[o[0]].food = ms.P[o[0]].hand.pop(); r.setTimer(55000, 'p_food');", lambda p: p.locator(".evx-hand .evx-card").nth(1).click(), [".evx-hand .evx-card", "#evx-food"]),
    ("food-3等別人選", "ms.step = 'food'; ms.P[me].food = ms.P[me].hand.shift(); ms.P[o[0]].food = ms.P[o[0]].hand.pop(); r.setTimer(41000, 'p_food');", None, [".evx-hand .evx-card"]),
    ("food-4回合結算", "ms.step = 'food'; ms.report = REP(); r.setTimer(55000, 'p_food');", lambda p: p.evaluate("MK_VIEWS.evolution.click('sheet','rep')"), ["#evxdx"]),
    ("food-5上回合結果", "ms.step = 'food'; ms.report = REP(); ms.lastRound = true; r.setTimer(55000, 'p_food');", None, [".evx-hand .evx-card", "#evx-food"]),
    ("play-1出牌", "play(true); ms.P[me].sp[0].hidden = [];", None, [".evx-hand .evx-card", "#evx-done"]),
    ("play-2選了一張牌", "play(true); if (x.k > 1) ms.P[me].sp[1].hidden = [T('tail')];", lambda p: p.locator(".evx-hand .evx-card").nth(4).click(), ["#evx-m-trait", "#evx-m-new", ".evx-mine .evx-sp.lit", "#evx-done"]),
    ("play-3新物種", "play(true);", lambda p: (p.locator(".evx-hand .evx-card").nth(0).click(), p.click("#evx-m-new")), ["#evx-new-left", "#evx-new-right"]),
    ("play-4替換特性", "play(true);", lambda p: (p.locator(".evx-hand .evx-card").nth(0).click(), p.click("#evx-sp-m1")), [".evx-mine .evx-tr.lit", "#evx-cancel"]),
    ("play-5天敵提醒", "play(true); ms.P[me].sp.forEach(s => { s.traits = s.traits.filter(t => t.t !== 'camo'); }); ms.snap[me] = null;", None, [".evx-mine .evx-sp.risk", "#evx-done"]),
    ("play-6出完等別人", "play(true); ms.P[me].hand.pop(); ms.P[me].sp[0].bs = 3; ms.P[me].done = true;", None, ["#evx-undone", "#evx-reset"]),
    ("play-7輪流出牌等別人", "play(false); ms.turn = o[0]; ms.P[o[0]].sp[0].hidden = [T('shell')];", None, [".evx-mine .evx-sp"]),
    ("feed-1翻開食物卡", "feed(me, true);", None, [".evx-mine .evx-b", "#evx-auto"]),
    ("feed-2輪到我進食", "feed(me); eat();", None, [".evx-mine .evx-b", "#evx-auto"]),
    ("feed-3獵捕", "feed(me); eat(); if (x.k < 2) ms.P[me].sp = [MINE[1]];", lambda p: p.click("#evx-hunter-m2"), [".evx-sp.target", "#evx-hunter-m2"]),
    ("feed-4棄牌獵捕", "feed(me); eat(); if (x.k < 2) ms.P[me].sp = [MINE[1]];", lambda p: (p.click("#evx-hunter-m2"), p.locator('.evx-sp.target[data-v$="|b1"]').click(), p.locator(".evx-hand .evx-card").nth(1).click()), [".evx-hand .evx-card", "#evx-payGo", "#evx-payCancel"]),
    ("feed-5智力取得植物", "feed(me); eat(); ms.hole = 1; ms.scrap = 0; ms.P[me].sp[0].traits = [T('intelligence'), T('tail')];", lambda p: p.click("#evx-smart-m1"), [".evx-hand .evx-card", "#evx-smartGo"]),
    ("feed-6別人進食", "feed(o[0]); eat(); ms.P[me].sp[0].food = 3; if (x.k > 1) { ms.P[me].sp[1].done = true; } if (x.k > 2) { ms.P[me].sp[2].food = 2; }", None, [".evx-mine .evx-sp"]),
    ("feed-7自動餵食", "feed(o[0]); eat(); ms.P[me].auto = true; if (x.k > 1) { ms.P[me].sp[1].done = true; ms.P[me].sp[1].sick = true; }", None, ["#evx-auto"]),
    ("feed-8沒有食物", "feed(me); eat(); ms.hole = 0; ms.scrap = 0; if (x.k < 3) ms.P[me].sp = [MINE[1], MINE[2]].slice(0, Math.max(1, x.k));", None, [".evx-mine .evx-b"]),
    ("sheet-1選單", "ms.step = 'food'; r.setTimer(55000, 'p_food');", lambda p: p.click("#evx-menu"), ["#evxdx"]),
    ("sheet-2規則", "ms.step = 'food'; r.setTimer(55000, 'p_food');", lambda p: p.click("#evx-rules"), ["#evxdx"]),
    ("sheet-3紀錄", "ms.step = 'food'; r.setTimer(55000, 'p_food');", lambda p: p.click("#evx-log"), ["#evxdx"]),
    ("sheet-4特性說明", "ms.step = 'food'; r.setTimer(55000, 'p_food');", lambda p: p.locator(".evx-mine .evx-tr").first.click(), ["#evxdx"]),
    ("sheet-5特性一覽", "ms.step = 'food'; r.setTimer(55000, 'p_food');", lambda p: p.evaluate("MK_VIEWS.evolution.click('sheet','traits')"), ["#evxdx"]),
    ("sheet-6查看手牌", "feed(me); eat();", lambda p: p.evaluate("MK_VIEWS.evolution.click('sheet','hand')"), ["#evxdx"]),
    ("sheet-7離開", "ms.step = 'food'; r.setTimer(55000, 'p_food');", lambda p: p.evaluate("MK_VIEWS.evolution.click('sheet','leave')"), ["#evxdx"]),
    ("over-1遊戲結束", "ms.step = 'end'; eat(); o.forEach((p, i) => { ms.P[p].bag = 16 - i * 3; }); ms.report = REP(); ms.lastRound = true; M.evolution.endGame(r);", None, [".evx-rank li", "#evxf-again"]),
    ("over-2看物種", "ms.step = 'end'; eat(); o.forEach((p, i) => { ms.P[p].bag = 16 - i * 3; }); ms.report = REP(); ms.lastRound = true; M.evolution.endGame(r);", lambda p: p.locator(".evx-rank .evx-bh").first.click(), ["#evxf-again"]),
]
MEASURE = """(must) => { const W = innerWidth, H = innerHeight, de = document.documentElement, ly = document.querySelector('.evx-ly'), root = ly || document.querySelector('.evx-app'), o = {}, add = (k, v) => { (o[k] = o[k] || new Set()).add(v); };
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none'; }, name = e => (e.id || String(e.className).slice(0, 30) || e.tagName) + '「' + e.textContent.trim().slice(0, 12) + '」';
  if (de.scrollWidth > W) add('左右超出', de.scrollWidth);
  root.querySelectorAll('main, .evx-db, .evx-md, .evx-ls').forEach(m => { if (m.scrollWidth > m.clientWidth + 1) add('左右超出', name(m) + m.scrollWidth + '>' + m.clientWidth); });
  const hs = e => e.closest('.evx-hand'); // 手牌可以左右滑
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('ve')) return; const r = b.getBoundingClientRect(); if (r.height < 43.5) add('按鈕太矮', name(b) + Math.round(r.height)); if (!hs(b) && (r.right > W + 1 || r.left < -1)) add('按鈕出界', name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e)) continue; const c = getComputedStyle(e), f = parseFloat(c.fontSize); if (f < 12.99) add('字太小', name(e) + f);
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (hs(e)) { const card = e.closest('.evx-card'), q = card && card.getBoundingClientRect(); if (q && !e.closest('small') && !e.closest('.f') && (r.right > q.right - 3 || r.left < q.left + 3)) add('手牌文字超出', name(e)); continue; }
    if (r.right > W + 1 || r.left < -1) add('文字出界', name(e)); if (c.textOverflow === 'ellipsis') { if (e.scrollWidth > e.clientWidth + 1) add('名字縮短', name(e)); continue; }
    const box = e.closest('.evx-b, .evx-tr, .evx-sp, .evx-pl, .evx-now, .evx-pond, .evx-ck, .evx-rail span, .evx-mini, .evx-seg button, .evx-rank li, .evx-res p, .evx-re li'), q = box && box.getBoundingClientRect(); if (q && (r.right > q.right + 1.5 || r.left < q.left - 1.5 || r.bottom > q.bottom + 2 || r.top < q.top - 3)) add('文字超出框', name(e) + '⊄' + String(box.className).slice(0, 24)); }
  if (!ly) { const ph = root.classList.contains('ph'), sec = [...root.querySelectorAll(ph ? '.evx-main > *' : '.evx-cl > *, .evx-cc > *, .evx-cr > *')].filter(vis), R = sec.map(e => e.getBoundingClientRect());
    if (ph) for (let i = 1; i < R.length; i++) if (R[i].top - R[i - 1].bottom < 11.5) add('間隔不到12', name(sec[i]) + (R[i].top - R[i - 1].bottom).toFixed(1));
    sec.forEach((a, i) => sec.forEach((b, j) => { if (j <= i) return; const p = R[i], q = R[j], x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) add('重疊', name(a) + '×' + name(b)); }));
    root.querySelectorAll('.evx-sp').forEach(s => { const k = [...s.children].filter(vis).map(e => e.getBoundingClientRect()), q = s.getBoundingClientRect(); k.forEach((r, i) => { if (i && r.top < k[i - 1].bottom - 1) add('物種卡內重疊', name(s)); if (r.bottom > q.bottom + 1) add('物種卡內超出', name(s)); }); });
    const dock = root.querySelector('.evx-dock'), dt = dock && vis(dock) ? dock.getBoundingClientRect().top : H, mt = root.querySelector('.evx-main').getBoundingClientRect();
    must.forEach(q => { const e = [...root.querySelectorAll(q)].filter(vis)[0]; if (!e) return add('找不到', q); const r = e.getBoundingClientRect(), ind = dock && dock.contains(e); if (r.top < -1 || (ph && !ind && r.bottom > dt + 1) || r.bottom > H + 1) add('不在第一個畫面', q + ' ' + Math.round(r.bottom) + '>' + Math.round(ind ? H : dt)); });
    if (ph) { const m = root.querySelector('.evx-main'), all = [...root.querySelectorAll('.evx-mine .evx-b, .evx-mine .evx-sp.lit, .evx-sp.target')].filter(vis), out = all.filter(e => e.getBoundingClientRect().bottom > dt + 1); o.len = Math.round(mt.top + m.scrollHeight + (dock ? dock.getBoundingClientRect().height : 0)); o.more = out.length; }
  } else must.forEach(q => { const e = root.querySelector(q); if (!e || e.getBoundingClientRect().bottom > H || e.getBoundingClientRect().top < 0) add('不在第一個畫面', q); });
  const b = ly && ly.querySelector('.evx-db'); if (b) { const r = b.getBoundingClientRect(); if (r.bottom > H + 1) add('面板超出', Math.round(r.bottom)); o.len = Math.round(b.scrollHeight); }
  const res = {}; Object.keys(o).forEach(k => { res[k] = o[k] instanceof Set ? [...o[k]] : o[k]; }); return res; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    for seats in SEATS:
        urllib.request.urlopen(BASE + "/_reset")
        p = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=DPR, reduced_motion="reduce").new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.set_default_timeout(4000); p.goto(BASE); p.evaluate("localStorage.setItem('mk_lastMode','evolution')"); p.fill("#name", "全零"); p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000)
        p.click('[data-a=setBots][data-v="%d"]' % (seats - 1)); p.wait_for_timeout(400); p.click("[data-a=start]"); p.wait_for_selector(".evx-hand .evx-card", timeout=9000)
        room = lambda js, x: p.evaluate("(x) => MK_TEST_ROOM((r, M) => { const ms = r.ms; " + js + " ; return true; })", x)
        for k in SPN:
            for name, js, do, must in STATES:
                if ONLY and not any(name.startswith(q) for q in ONLY): continue
                for w, h in SIZES:
                    tag = "%s %d位 %d物種 %dx%d" % (name, seats, k, w, h); p.set_viewport_size({"width": w, "height": h}); room("r.status = 'playing'; ms.final = null; r.endGameState = null;", None); p.evaluate("MK_END_UI.clear()")
                    p.evaluate("MK_VIEWS.evolution.reset()"); room(S(js), {"k": k}); p.wait_for_timeout(160)
                    p.evaluate("MK_VIEWS.evolution.click('sheet','')")
                    try:
                        if do: do(p)
                    except Exception as e: check(False, tag + "：操作失敗 " + str(e).split("\n")[0])
                    p.wait_for_timeout(120); p.wait_for_timeout(2300 if name.startswith('over') else 0); p.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => 0))]).then(() => 1)")
                    m = p.evaluate(MEASURE, must); ln, more, sh = m.pop("len", None), m.pop("more", 0), m.pop("名字縮短", None)
                    if w < 1000 and ln: lens.setdefault(name, {})["%d位%d物種 %dx%d" % (seats, k, w, h)] = (ln, more)
                    check(not m, tag + "：" + json.dumps(m, ensure_ascii=False)[:700]); p.mouse.move(1, 1); p.evaluate("document.getElementById('egBanner')?.remove()"); p.screenshot(path=str(OUT / (name + "_%d位_%d物種_%dx%d.png" % (seats, k, w, h))))
        p.context.close()
    br.close()
print("\n手機每個狀態的頁面長度（px；後面是第一個畫面外還有幾個可以按的物種）")
for n, d in lens.items(): print(n, "｜", "、".join("%s：%d%s" % (a, b[0], "（外 %d）" % b[1] if b[1] else "") for a, b in d.items()))
errs = [e for e in errs if "favicon" not in e]
print("頁面錯誤：", errs[:5]); print("版面問題：%d 個" % len(fails)); sys.exit(1 if fails or errs else 0)
