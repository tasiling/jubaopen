"""柯爾特快車的瀏覽器測試：選盜匪、謀劃（出牌、改抽、夜鴞蓋牌）、行動（畫格、需要選擇）、回合結束、遊戲結束，手機和電腦各看一次。畫面資料都由正式引擎產生（只擺局面，不改規則）。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_heist.py [截圖資料夾]
檢查：沒有程式錯誤、圖片都載得到、左右不能捲、字至少 13px、按鈕至少 44px 高；手機的主要按鈕在第一個畫面裡"""
import json, os, pathlib, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/hxui"); OUT.mkdir(parents=True, exist_ok=True)
SIZES = {"手機": (390, 844), "小手機": (360, 640), "電腦": (1280, 800), "筆電": (1440, 760), "大螢幕": (1920, 950)}; PHONES = ("手機", "小手機"); DPR = float(os.environ.get("DPR", "2"))
fails, errs = [], []
EDGE = {"x": 12, "y": 70}  # 手牌是疊開的，要點每張牌露出來的左邊
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
MEASURE = """() => { const r = [], d = document.documentElement; if (d.scrollWidth > d.clientWidth + 1) r.push('左右會捲 ' + d.scrollWidth + '>' + d.clientWidth);
  document.querySelectorAll('.hsx img').forEach(i => { if (i.complete && !i.naturalWidth) r.push('圖片載不到 ' + i.src.split('/').pop().split('?')[0]); });
  document.querySelectorAll('.hsx button').forEach(x => { const b = x.getBoundingClientRect(); if (b.width && b.height < 43.5) r.push('按鈕太矮 ' + x.className + ' ' + Math.round(b.height)); });
  document.querySelectorAll('.hsx *').forEach(x => { if (!x.children.length && x.textContent.trim() && x.getBoundingClientRect().width) { const f = parseFloat(getComputedStyle(x).fontSize); if (f < 12.9) r.push('字太小 ' + x.className + ' ' + f); } });
  if (document.querySelector('.hx-app.dk')) { // 電腦版：一個畫面看完，沒有東西被切掉
    if (d.scrollHeight > innerHeight + 1) r.push('整頁會上下捲 ' + d.scrollHeight + '>' + innerHeight);
    document.querySelectorAll('.hx-app > *, .hx-main > *, .hx-side > *, .hx-stage > *, .hx-acts .hx-btn, .hx-char, .hx-rank li').forEach(x => { const b = x.getBoundingClientRect(); if (b.height && b.bottom > innerHeight + 1) r.push('超出畫面下緣 ' + x.className + ' ' + Math.round(b.bottom)); });
    document.querySelectorAll('.hx-side, .hx-main').forEach(x => { if (x.scrollHeight > x.clientHeight + 2) r.push('欄位放不下 ' + x.className + ' ' + x.scrollHeight + '>' + x.clientHeight); });
    const big = document.querySelector('.hx-pn.big .hx-art'); if (big && big.getBoundingClientRect().height < 200) r.push('大畫格太小 ' + Math.round(big.getBoundingClientRect().height));
  }
  return r; }"""
# 擺局面：四個座位（我、弟弟、兩個電腦），固定盜匪和位置
SET = """(x) => MK_TEST_ROOM((r, M) => { const ms = r.ms, H = M.heist, ids = r.players.map(p => p.id), bots = ms.order.filter(i => !ids.includes(i)); r.clearTimer(); r.status = 'playing'; ms.final = null;
  ms.order = ids.concat(bots); const [A, B, C, D] = ms.order; ms.sel = {}; ['owl', 'iron', 'swallow', 'mane'].forEach((w, i) => { ms.sel[ms.order[i]] = w; });
  if (x.step === 'pick') { ms.step = 'pick'; ms.round = 0; ms.sel = {}; if (x.taken) ms.sel[B] = 'iron'; if (x.mine) ms.sel[A] = 'owl'; r.setTimer(40000, 'p_pick'); return; }
  ms.round = 1; H.begin(r); r.clearTimer(); ms.round = 2; ms.first = 1; ms.card = ms.cards[1] = { n: '穿越峽谷', t: ['std', 'tunnel', 'std', 'std'], ev: 'arm' };
  const put = (p, c, roof) => { ms.B[p].car = c; ms.B[p].roof = !!roof; }; put(A, 1, true); put(B, 2, true); put(C, 2, false); put(D, 0, false); ms.marshal = 4;
  ms.train[0].in = [{k:'purse',v:300}]; ms.train[1].in = [{k:'purse',v:250},{k:'purse',v:400},{k:'gem',v:500}]; ms.train[2].in = [{k:'purse',v:250},{k:'purse',v:350},{k:'purse',v:450}]; ms.train[2].roof = [{k:'purse',v:500}]; ms.train[3].in = [{k:'purse',v:300},{k:'gem',v:500}];
  ms.B[A].loot = [{k:'purse',v:250},{k:'gem',v:500}]; ms.B[B].loot = [{k:'purse',v:250},{k:'purse',v:400},{k:'purse',v:300}]; ms.B[A].bullets = 5; ms.B[D].bullets = 4; ms.B[B].hits = 1;
  const mk = (p, list) => list.map((a, j) => ({ id: p + '-t' + j, a })); ms.order.forEach(p => { ms.B[p].hand = mk(p, ['move', 'floor', 'rob', 'shoot', 'punch', 'law']); ms.B[p].deck = mk(p, ['move', 'floor', 'rob', 'shoot']).map(c => ({ id: c.id + 'd', a: c.a })); ms.B[p].disc = []; ms.B[p].played = 0; });
  ms.B[A].hand.push({ id: 'xb', a: 'bullet' });
  const n = 4; ms.seq = []; ms.card.t.forEach((t, ti) => { for (let k = 0; k < n; k++) ms.seq.push({ p: ms.order[(ms.first + k) % n], t: ti }); });
  ms.stack = []; ms.done = 0; ms.page = []; ms.ask = null; ms.si = 0; ms.step = 'plan';
  const play = (p, a, down) => ms.stack.push({ by: p, a, card: { id: p + '-s' + ms.stack.length, a }, down: !!down });
  if (x.step === 'plan') { play(B, 'move'); play(C, 'floor'); play(D, 'rob'); ms.si = 3; if (x.other) { play(A, 'shoot'); ms.si = 4; } if (x.first) { ms.stack = []; ms.si = 0; ms.first = 0; ms.seq = ms.seq.map((s, i) => ({ p: ms.order[i % n], t: s.t })); } r.setTimer(45000, 'p_plan'); return; }
  [[C, 'floor'], [B, 'move'], [D, 'rob'], [A, 'floor'], [C, 'punch'], [A, 'shoot'], [B, 'punch'], [D, 'law'], [A, 'move'], [C, 'rob']].forEach(q => play(q[0], q[1])); ms.si = ms.seq.length; ms.step = 'steal';
  put(C, 2, true); put(A, 1, false); put(B, 0, true);
  const stepTo = k => { while (ms.done < k && ms.step === 'steal') { H.next(r); r.clearTimer(); while (ms.step === 'ask') { H.answer(r, ms.ask.opts[0].v); r.clearTimer(); } } };  // 一張牌可能連問好幾次（打誰、掉什麼、打到哪）
  stepTo(x.done || 0);
  if (x.ask) { H.next(r); r.clearTimer(); if (ms.step !== 'ask') throw new Error('這一步不需要選擇：' + JSON.stringify(ms.page[ms.page.length - 1])); r.setTimer(30000, 'p_ask'); return; }
  if (x.step === 'event') { ms.done = ms.stack.length; H.endRound(r); r.clearTimer(); r.setTimer(60000, 'p_round'); return; }
  if (x.step === 'over') { ms.round = 5; ms.B[C].loot = [{k:'case',v:1000},{k:'purse',v:450}]; ms.B[D].bullets = 2; H.endGame(r); return; }
  r.setTimer(60000, 'p_next');
})"""
STATES = [  # 名稱、局面、之後在畫面上做的事、手機第一個畫面裡一定要看得到的東西
    ("選盜匪-1還沒選", {"step": "pick", "taken": 1}, None, [".hx-ribbon"]),
    ("選盜匪-2點了夜鴞", {"step": "pick", "taken": 1}, lambda p: p.click(".hx-char[data-v=owl]"), [".hx-char.on"]),
    ("選盜匪-3已選好", {"step": "pick", "taken": 1, "mine": 1}, None, [".hx-stamp"]),
    ("謀劃-1輪到我", {"step": "plan"}, None, [".hx-pile", ".hx-mine .hx-btn.red"]),
    ("謀劃-2選了一張牌", {"step": "plan"}, lambda p: p.click(".hx-hand .hx-card >> nth=3", position=EDGE), [".hx-pile", ".hx-mine .hx-btn.red"]),
    ("謀劃-3夜鴞第一次出牌", {"step": "plan", "first": 1}, lambda p: p.click(".hx-hand .hx-card >> nth=0", position=EDGE), [".hx-pile", ".hx-mine .hx-btn.red"]),
    ("謀劃-4等別人出牌", {"step": "plan", "other": 1}, None, [".hx-pile"]),
    ("行動-1還沒開始", {"done": 0}, None, [".hx-train"]),
    ("行動-2開槍", {"done": 6}, None, [".hx-pn.big .hx-art"]),
    ("行動-3拳擊", {"done": 7}, None, [".hx-pn.big .hx-art"]),
    ("行動-4輪到我選擇", {"done": 8, "ask": 1}, None, [".hx-ask .hx-opt"]),
    ("回合結束", {"step": "event"}, None, [".hx-pn.big .hx-art"]),
    ("遊戲結束", {"step": "over"}, None, [".hx-ribbon", ".hx-hero"]),
]
ONLY = [x for x in os.environ.get("STATES", "").split(",") if x]
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    def until(f, ms=8000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.08)
        return False
    urllib.request.urlopen(BASE + "/_reset"); ps = []
    for nm in ["全零", "弟弟"]:
        p = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=DPR).new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); p.evaluate("localStorage.setItem('mk_lastMode','heist')"); p.fill("#name", nm)
        if nm == "全零": p.evaluate("localStorage.setItem('hx_cards','1')")  # 全零這台看過「牌的功能」了；弟弟那台是第一次，進謀劃階段要自動打開
        if not ps: p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000); code = p.inner_text(".lobby-code").strip()
        else: p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        ps.append(p)
    a, b = ps; until(lambda: a.locator(".list-pl").count() == 2)
    a.screenshot(path=str(OUT / "00-房間.png"))
    a.click('[data-a=setBots][data-v="2"]'); a.wait_for_timeout(300); a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".hx-app", timeout=15000)
    check(a.locator(".hx-char").count() == 6, "開始後先選盜匪，六位都在")
    # 實際玩一段：選盜匪、出一張牌、改抽三張
    a.click(".hx-char[data-v=owl]"); a.click("[data-a='x.pick']"); b.click(".hx-char[data-v=iron]"); b.click("[data-a='x.pick']")
    check(until(lambda: a.locator(".hx-hand .hx-card").count() >= 6 and b.locator(".hx-hand .hx-card").count() >= 6), "兩人選好後進入謀劃階段，各有手牌")
    check(b.locator(".hx-dlg").count() == 1 and "牌的功能" in b.inner_text(".hx-dlg h2") and b.locator(".hx-cl li").count() == 7 and a.locator(".hx-dlg").count() == 0, "第一次進謀劃階段會打開「牌的功能」（六種行動牌加子彈卡），看過的那台不會再開")
    b.screenshot(path=str(OUT / "03-牌的功能.png")); b.click(".hx-dlg .hx-btn.red"); check(b.locator(".hx-dlg").count() == 0 and b.evaluate("localStorage.getItem('hx_cards')") == "1", "按「知道了」關掉，之後不再自動打開")
    a.click(".hx-hand .hx-card >> nth=0", position=EDGE); check(a.locator(".hx-pickd b").count() == 1 and len(a.inner_text(".hx-pickd")) > 10 and "你在" in a.inner_text(".hx-myline"), "點一張牌會顯示它的功能；畫面上有自己的位置和這回合出過的牌"); a.click(".hx-hand .hx-card >> nth=0", position=EDGE)
    def turn(): return a.evaluate("() => MK_UI.S().party.turn"), a.evaluate("() => MK_UI.S().me"), b.evaluate("() => MK_UI.S().me")
    def mine(p): return p.evaluate("() => MK_UI.S().party.myTurn")
    ok = until(lambda: mine(a) or mine(b), 20000); me = a if mine(a) else b
    n0 = me.evaluate("() => MK_UI.S().party.stack.total"); me.click(".hx-hand .hx-card:not(.dead) >> nth=0", position=EDGE); me.click("[data-a='x.play']")
    check(ok and until(lambda: me.evaluate("() => MK_UI.S().party.stack.total") == n0 + 1), "輪到的人選一張牌、按「打出這張牌」，桌上多一張")
    ok = until(lambda: mine(a) or mine(b), 30000); me = a if mine(a) else b; h0 = me.locator(".hx-hand .hx-card").count(); me.click("[data-a='x.draw']")
    check(ok and until(lambda: me.locator(".hx-hand .hx-card").count() == h0 + 3), "改抽三張牌，手牌多三張")
    a.click("[data-a='x.sheet'][data-v=menu]"); check(a.locator(".hx-dlg").count() == 1 and "房號" in a.inner_text(".hx-dlg"), "選單打得開，看得到房號"); a.screenshot(path=str(OUT / "01-選單.png"))
    a.click(".hx-dlg [data-v=rules]"); check("盜匪的能力" in a.inner_text(".hx-dlg") and a.locator(".hx-wl li").count() == 6, "規則裡列出六位盜匪的能力"); a.screenshot(path=str(OUT / "02-規則.png")); a.click(".hx-x")
    # 另一位玩家看不到我的手牌和選項
    a.set_viewport_size({"width": 390, "height": 844}); a.evaluate(SET, {"done": 8, "ask": 1}); a.wait_for_timeout(400)
    check(b.locator(".hx-ask").count() == 0 and "等待" in b.inner_text(".hx-scenebox .hx-sub"), "別人的畫面沒有選項，只顯示在等誰")
    a.click(".hx-ask .hx-opt >> nth=0"); check(until(lambda: a.locator(".hx-ask").count() == 0), "按下選項後繼續")
    # 每個狀態、每種尺寸：量版面、截圖
    for name, st, do, first in STATES:
        if ONLY and not any(name.startswith(o) for o in ONLY): continue
        for sn, (w, h) in SIZES.items():
            a.set_viewport_size({"width": w, "height": h}); a.evaluate(SET, st); a.wait_for_timeout(450)
            if do: do(a); a.wait_for_timeout(250)
            bad = a.evaluate(MEASURE); check(not bad, name + "（" + sn + "）版面" + ("：" + "；".join(bad[:4]) if bad else ""))
            if sn in PHONES:
                for sel in first:
                    box = a.locator(sel).first.bounding_box(); check(bool(box) and box["y"] < h, name + "（" + sn + "）第一個畫面看得到 " + sel)
            if sn in ("手機", "電腦", "大螢幕"): a.screenshot(path=str(OUT / (name + "-" + sn + ".png")), full_page=not (sn == "手機" and name.startswith("謀劃") and st.get("other") is None))  # 手機輪到自己時出牌按鈕固定在畫面下方，整頁截圖會把它畫在中間，所以只截第一個畫面
    # 用電腦代打把整局玩完
    a.set_viewport_size({"width": 390, "height": 844}); a.evaluate(SET, {"done": 2}); a.wait_for_timeout(400)
    a.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms; let g = 0; while (ms.step !== 'over' && g++ < 4000) { r.clearTimer(); const H = M.heist; if (ms.step === 'plan') H.botPlan(r, ms.seq[ms.si].p); else if (ms.step === 'ask') H.botAnswer(r); else if (ms.step === 'steal') H.next(r); else if (ms.step === 'event') H.timer(r, 'p_round'); } r.clearTimer(); })")
    check(until(lambda: a.locator(".hx-rank li").count() == 4 and b.locator(".hx-rank li").count() == 4, 15000), "整局玩完，兩人都看到排名")
    for p in ps: p.context.close()
    br.close()
print("程式錯誤：", errs[:5] if errs else "無")
print("未通過 %d 項" % len(fails) if fails or errs else "全部通過")
sys.exit(1 if fails or errs else 0)
