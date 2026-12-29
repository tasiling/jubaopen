"""異變奇談的瀏覽器測試：等待室設定、選角色、用畫面上的按鈕打完一整局、各種劇本零件在轉折後的畫面、手機版面量測、保密、截圖。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_omen.py 截圖資料夾 [分組名稱]
分組：roll 擲骰和通道、art 有圖的主題每一張圖都載得到、lobby 等待室設定、full 用按鈕打完一局（電腦玩家的等待時間縮短）、parts 每種劇本零件轉折後的畫面和版面量測、desk 電腦版、pick 選角色（一個真人加電腦、兩個真人）、secret 保密。都不寫就全部跑
版面量測（手機 390×844）：左右不能捲、字至少 13px、按鈕至少 44px 高"""
import re, os, sys, pathlib
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/omen-e2e"); OUT.mkdir(parents=True, exist_ok=True); only = sys.argv[2:]
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def sec(k): return not only or k in only

# 版面量測：回傳有問題的地方（板塊按鈕旁邊接出去的門不算文字，所以板塊量的是裡面的地名和記號）
MEASURE = """() => { const bad = [], vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('左右可以捲：' + document.documentElement.scrollWidth + ' > ' + innerWidth);
  document.querySelectorAll('.omx *').forEach(e => { if (!vis(e)) return;
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (own && parseFloat(getComputedStyle(e).fontSize) < 13 && !e.closest('.omx-zones button.me') ) bad.push('字太小 ' + getComputedStyle(e).fontSize + '：' + e.textContent.trim().slice(0, 12));
    if (e.matches('button') && e.getBoundingClientRect().height < 44) bad.push('按鈕太矮 ' + Math.round(e.getBoundingClientRect().height) + '：' + e.textContent.trim().slice(0, 12));
    if (e.matches('button:not(.omx-t), .omx-t > b, .omx-mk em, .omx-goal, .omx-feed > div, .om-pn, .om-txt') && e.scrollWidth > e.clientWidth + 2) bad.push('文字超出：' + e.textContent.trim().slice(0, 12)); });
  return bad; }"""
# 這一局是不是結束了：結算前會先跳「本局結束」的過場（#egBanner，之後是 #mkFin），那幾秒畫面上還是舊的局面，但已經不能按
ENDING = "!!document.querySelector('#egBanner, #mkFin.on') || MK_UI.S().status !== 'playing' || (MK_UI.S().party || {}).step === 'over'"
# 電腦玩家的等待時間縮短
FAST = "window.MK_TEST_ROOM(r => { if (r.timerKind === 'p_bot') { r.clearTimer(); r.setTimer(20, 'p_bot'); } return true; })"
# 讓電腦替所有人走到轉折發生、而且輪到房主（沒有等著決定的事）
TO_HAUNT = """() => window.MK_TEST_ROOM((r, M) => { const g = r.ms.g, OM = window.MK_OMEN, me = r.players[0].id; let n = 0;
  const who = () => g.pending ? g.pending.pid : g.order[g.turn], one = () => { const w = who(); OM.apply(g, w, OM.bot(g, w) || { a: 'end' }); };
  while (g.phase === 'explore' && n++ < 4000) one();
  n = 0; while (g.phase === 'haunt' && n++ < 400 && !(who() === me && !g.pending && g.P[me].alive && g.hr >= 2)) one();
  r.clearTimer(); if (g.phase !== 'over') r.setTimer(600000, 'p_turn'); return { phase: g.phase, scn: g.scn && g.scn.id, hr: g.hr, mine: who() === me }; })"""

with sync_playwright() as pw:
    br = pw.chromium.launch()
    def page(size=(390, 844), dpr=2):
        p = br.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr).new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); return p
    def room(theme="tomb", bots=2, scn=None, size=(390, 844), dpr=2):
        a = page(size, dpr); a.goto(BASE + "/"); a.wait_for_selector("#name", timeout=10000)
        a.evaluate("localStorage.setItem('mk_lastMode','omen')"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
        wait(a, "!!(window.MK_OMEN && MK_OMEN.packs.tomb && window.MK_VIEWS && MK_VIEWS.omen)")
        if a.evaluate("MK_UI.S().omenTheme") != theme: a.click(f"[data-a=setOmenTheme][data-v={theme}]"); wait(a, f"MK_UI.S().omenTheme === '{theme}'")
        if scn: a.click("[data-a=setOmenPick]"); a.click(f"[data-a=setOmenScn][data-v={scn}]"); wait(a, f"MK_UI.S().omenScn === '{scn}'")
        a.click(f"[data-a=setBots][data-v='{bots}']"); wait(a, f"MK_UI.S().bots === {bots}")
        return a
    def wait(a, expr, ms=20000):
        t = 0
        while t < ms:
            if a.evaluate("() => { try { return !!(" + expr + "); } catch (e) { return false; } }"): return
            a.wait_for_timeout(100); t += 100
        print("狀態：", a.evaluate("() => ({ mode: MK_UI.S() && MK_UI.S().mode, st: MK_UI.S() && MK_UI.S().status, packs: Object.keys((window.MK_OMEN || {}).packs || {}), views: Object.keys(window.MK_VIEWS || {}).join(' '), scripts: [...document.querySelectorAll('script[src]')].map(e => e.src.split('/').pop()) })"), errs[-3:])
        raise Exception("等不到：" + expr)
    def tap(a, loc):  # 按一下。按的那一刻別人剛好讓這一局結束（跳出「本局結束」的過場）就算了；其他按不到的情況印出那個位置最上面是什麼、存一張截圖
        try: loc.click(timeout=6000)
        except Exception:
            if a.evaluate(ENDING): return
            a.screenshot(path=str(OUT / "卡住.png"))
            print("卡住：", a.evaluate("() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return { hit: e && e.tagName + '.' + e.className, scroll: [scrollX, scrollY, innerWidth, innerHeight], html: document.documentElement.className }; }"), flush=True)
            raise
    # 開始之後先是選角色。pick=False 時停在選角色的畫面；預設幫房主選第一個還能選的角色，進到遊戲
    def start(a, pick=True):
        a.click("[data-a=start]"); wait(a, "MK_UI.S().party && MK_UI.S().party.kind === 'omen'"); a.wait_for_selector(".omx", timeout=8000)
        if pick:
            a.locator(".omx-pr:not(.taken)").first.click(); a.locator(".omx-pd [data-a='x.do']").click(); wait(a, "MK_UI.S().party.step !== 'pick'"); a.wait_for_selector(".omx-sheet [data-a='x.seen']", timeout=8000)
    def P(a): return a.evaluate("MK_UI.S().party")
    def shot(a, name, full=True): a.wait_for_timeout(250); a.screenshot(path=str(OUT / (name + ".png")), full_page=full)
    def measure(a, label):
        bad = a.evaluate(MEASURE); check(not bad, label + "：版面量測" + ("" if not bad else " → " + "；".join(bad[:6])))

    if sec("art"):
        # 有圖的主題（src/omen/img/主題）：包裡的每一個地點、角色、事件、物品都要有圖，而且載得到
        import json
        man = json.loads((pathlib.Path(__file__).resolve().parent.parent / "dev/omen-art/manifest.json").read_text(encoding="utf-8")); pre = {"tile": ["t-", "s-"], "ev": ["e-"], "ch": ["c-", "f-"], "item": ["i-"], "omen": ["o-"], "zone": ["z-"]}
        for d in sorted((pathlib.Path(__file__).resolve().parent.parent / "src/omen/img").iterdir()):
            want = [q + c.split(".")[1] if "." in c else c for sh in man[d.name]["sheets"] for c in sh["cells"] for q in pre.get(c.split(".")[0], [""])]
            a = page(); a.goto(BASE + "/"); a.wait_for_selector("#name", timeout=10000)
            bad = a.evaluate("([t, L]) => Promise.all(L.map(n => new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth > 100 ? null : n); i.onerror = () => ok(n); i.src = 'omen/img/' + t + '/' + n + '.webp'; }))).then(r => r.filter(Boolean))", [d.name, want])
            check(not bad and len(want) > 150, f"{d.name}：{len(want)} 張圖都載得到" + ("" if not bad else " → 缺 " + "、".join(bad[:8])))
            a.context.close()
        # 按鈕、圖塊框、通道、擲骰盤、骰子：四組畫風各一套，omen.css 用到的每一個檔案都要在
        css = (pathlib.Path(__file__).resolve().parent.parent / "src/omen/omen.css").read_text(encoding="utf-8"); U = sorted(set(re.findall(r"omen/ui/\w+/[\w-]+\.webp", css)))
        a = page(); a.goto(BASE + "/"); a.wait_for_selector("#name", timeout=10000)
        bad = a.evaluate("L => Promise.all(L.map(u => new Promise(ok => { const i = new Image(); i.onload = () => ok(null); i.onerror = () => ok(u); i.src = u; }))).then(r => r.filter(Boolean))", U)
        check(not bad and len(U) == 62, f"介面素材（四組，加深海研究站的金屬通道）共 {len(U)} 張都載得到" + ("" if not bad else " → 缺 " + "、".join(bad[:6]))); a.context.close()

    if sec("lobby"):
        a = room("tomb", 2)
        check(a.locator("[data-a=setOmenTheme]").count() == 16, "等待室列出十六個主題")
        shot(a, "lobby-1設定")
        a.click("[data-a=setOmenPick]"); a.wait_for_timeout(300)
        check(a.locator("[data-a=setOmenScn]").count() == 51, "指定劇本：列出 50 個劇本和「隨機」")
        shot(a, "lobby-2指定劇本")
        a.click("[data-a=setOmenTheme][data-v=studio]"); wait(a, "MK_UI.S().omenTheme === 'studio'"); a.wait_for_timeout(300)
        check(a.evaluate("MK_UI.S().omenScn") == "", "換主題後劇本回到隨機")
        a.click("[data-a=setOmenPick]"); a.wait_for_timeout(200)
        check(a.locator("[data-a=setOmenScn][data-v=studio-01]").count() == 1, "換主題後列出新主題的劇本")
        a.click("[data-a=setBots][data-v='0']"); a.wait_for_timeout(300)
        check(a.locator("[data-a=start]").is_disabled(), "只有 1 個位子時不能開始")
        a.context.close()

    br_ctx = []
    if sec("full"):
        for theme, n in (("school", 2), ("museum", 4)):
            a = room(theme, n); start(a)
            check(a.locator(".omx-sheet").count() == 1 and "私人目標" in a.inner_text(".omx-sheet"), theme + "：開局顯示角色和私人目標")
            shot(a, f"full-{theme}-1開場", full=False); measure(a, theme + " 開場")
            a.click("[data-a='x.seen']"); a.wait_for_timeout(200)
            shot(a, f"full-{theme}-2探索"); measure(a, theme + " 探索")
            pics = a.evaluate("[...document.querySelectorAll('.omx img')].map(i => i.complete && i.naturalWidth > 0)")
            check((len(pics) > 8 and all(pics)) if theme == "school" else len(pics) == 0, f"{theme}：" + (f"畫面上 {len(pics)} 張圖都載到了" if theme == "school" else "還沒有圖的主題不留破圖"))
            me = a.evaluate("MK_UI.S().me"); steps = 0; turn_clicks = 0; seen_haunt = False; got = set(); last_actor = None
            while steps < 2500:
                steps += 1
                S = a.evaluate("({ st: MK_UI.S().status, P: MK_UI.S().party })"); p = S["P"]
                if S["st"] != "playing" or not p or p["step"] == "over": break
                if a.evaluate(ENDING): wait(a, "MK_UI.S().status === 'ended'", 20000); break
                if a.locator(".omx-sheet [data-a='x.seen']").count():
                    if p.get("scn") and not seen_haunt:
                        seen_haunt = True; check("目標" in a.inner_text(".omx-sheet"), theme + "：轉折後顯示劇本和目標（" + p["scn"]["id"] + "）")
                        shot(a, f"full-{theme}-4轉折", full=False); measure(a, theme + " 轉折")
                    a.click(".omx-sheet [data-a='x.seen']"); a.wait_for_timeout(80); continue
                if p["actor"] != me: a.evaluate(FAST); a.wait_for_timeout(60); last_actor = p["actor"]; continue
                if last_actor != me: turn_clicks = 0; last_actor = me
                if p.get("pending"):
                    if "pending" not in got: got.add("pending"); shot(a, f"full-{theme}-3要做決定"); measure(a, theme + " 要做決定")
                    tap(a, a.locator(".omx-acts [data-a='x.do']").first)
                    a.wait_for_timeout(120); continue
                turn_clicks += 1
                new = a.locator(".omx-t.new"); go = a.locator(".omx-t.go"); do = a.locator(".omx-acts .omx-opts > [data-a='x.do']")
                if turn_clicks > 10: tap(a, a.locator(".om-end [data-a='x.do']").last)
                elif do.count() and turn_clicks <= 3:
                    if p.get("scn") and "haunt-act" not in got: got.add("haunt-act"); shot(a, f"full-{theme}-5對抗"); measure(a, theme + " 對抗")
                    tap(a, do.first)
                elif new.count(): tap(a, new.first)
                elif go.count(): tap(a, go.nth(steps % go.count()))
                elif a.locator("[data-a='x.via']").count() and turn_clicks < 3: a.locator("[data-a='x.via']").first.click()
                else: tap(a, a.locator(".om-end [data-a='x.do']").last)
                a.wait_for_timeout(120)
            a.wait_for_timeout(600)
            fin = a.evaluate("({ st: MK_UI.S().status, P: MK_UI.S().party })")
            check(fin["P"] and fin["P"]["step"] == "over" and fin["P"].get("result"), f"{theme}：用按鈕打完一局（{steps} 步）")
            check(seen_haunt, theme + "：這一局發生了轉折")
            shot(a, f"full-{theme}-6結局")
            check(a.locator(".omx-ends > div").count() == n + 1, theme + "：結局列出每個人的個人結局")
            measure(a, theme + " 結局")
            a.context.close()

    if sec("parts"):
        # 每種劇本零件挑一個劇本：指定劇本開局，電腦替所有人走到轉折後輪到房主，檢查畫面
        WANT = [("tomb", "task"), ("tomb", "hidden"), ("onsen", "search"), ("onsen", "monster"), ("park", "hold"), ("park", "seal"), ("deep", "supply"), ("inn", "vigil"), ("temple", "curfew"), ("realm", "tide"), ("museum", "alarm"), ("studio", "ratings"), ("abbey", "candle"), ("circus", "spot"), ("caravan", "drift"), ("yokai", "barter"), ("giant", "heave"), ("dream", "swap"), ("tomb", "escape"), ("school", "infect")]
        for theme, part in WANT:
            a = room(theme, 3)
            wait(a, f"MK_OMEN.packs['{theme}'] && (MK_OMEN.scn['{theme}'] || []).length === 50")
            sid = a.evaluate("""([t, p]) => { const L = MK_OMEN.scn[t].filter(x => x.seats[0] <= 4 && x.seats[1] >= 4 && x.parts.some(q => q.part === p)); return L.length ? L[0].id : null; }""", [theme, part])
            if not sid: check(False, f"{theme}：找不到用到 {part} 的四人劇本"); a.context.close(); continue
            a.click("[data-a=setOmenPick]"); a.click(f"[data-a=setOmenScn][data-v={sid}]"); wait(a, f"MK_UI.S().omenScn === '{sid}'")
            start(a); a.click("[data-a='x.seen']")
            r = a.evaluate(TO_HAUNT); a.wait_for_timeout(500)
            check(r["scn"] == sid, f"{theme} {part}：指定的劇本 {sid} 有用上（實際 {r['scn']}，{r['phase']} 第 {r['hr']} 輪）")
            if a.locator(".omx-sheet [data-a='x.seen']").count():
                shot(a, f"parts-{theme}-{part}-1轉折", full=False); a.click(".omx-sheet [data-a='x.seen']")
            p = P(a)
            if p["step"] == "over": shot(a, f"parts-{theme}-{part}-結局"); measure(a, f"{theme} {part} 結局"); a.context.close(); continue
            names = [x["part"] for x in p["scn"]["parts"]]
            check(part in names or part in ("hidden",), f"{theme} {part}：畫面資料裡有這個零件（{'、'.join(names)}）")
            check(a.locator(".omx-sc").count() == 1 and len(a.inner_text(".omx-sc")) > 30, f"{theme} {part}：顯示劇本的目標")
            shot(a, f"parts-{theme}-{part}-2對抗"); measure(a, f"{theme} {part} 對抗")
            a.context.close()

    if sec("desk"):
        # 電腦版（1280×800）：探索和轉折後各看一張
        a = room("inn", 4, size=(1280, 800), dpr=1); start(a); a.click("[data-a='x.seen']"); a.wait_for_timeout(300)
        shot(a, "desk-1探索", full=False); measure(a, "電腦版 探索")
        a.evaluate(TO_HAUNT); a.wait_for_timeout(500)
        if a.locator(".omx-sheet [data-a='x.seen']").count(): shot(a, "desk-2轉折", full=False); a.click(".omx-sheet [data-a='x.seen']")
        if P(a)["step"] != "over": shot(a, "desk-3對抗", full=False); measure(a, "電腦版 對抗")
        a.context.close()

    if sec("pick"):
        # 一個真人加電腦：選角色的比較表、屬性、選了之後用那個角色開局
        a = room("giant", 3); start(a, pick=False)
        n = a.evaluate("Object.keys(MK_OMEN.packs.giant.chars).length")
        check(P(a)["step"] == "pick" and a.locator(".omx-pr").count() == n, "開始之後先選角色，每個角色一列")
        check(a.locator(".omx-pr .omx-prs b").count() == n * 4 and a.locator(".omx-prh .omx-prs small").count() == 4, "比較表列出每個角色的四項屬性")
        st0 = a.evaluate("(() => { const C = MK_OMEN.packs.giant.chars; const k = Object.keys(C)[2]; return [k, C[k].n, C[k].st.m, C[k].st.s, C[k].st.k, C[k].st.w]; })()")
        nums = a.locator(".omx-pr").nth(2).locator(".omx-prs b").all_inner_texts()
        check([int(x) for x in nums] == st0[2:], "表上的屬性和角色資料一致")
        check(a.locator(".omx-pd").count() == 0, "還沒點角色時不展開介紹")
        measure(a, "選角色"); shot(a, "pick-1選角色")
        a.locator(".omx-pr").nth(2).click(); a.wait_for_selector(".omx-pd [data-a='x.do']")
        check(a.locator(".omx-pd").count() == 1 and len(a.locator(".omx-pd > p").inner_text()) > 10, "點一個角色：展開介紹和「選這個角色」")
        measure(a, "選角色（展開）"); shot(a, "pick-2展開介紹")
        a.locator(".omx-pd [data-a='x.do']").click(); wait(a, "MK_UI.S().party.step !== 'pick'")
        p = P(a); me = a.evaluate("MK_UI.S().me")
        check(p["P"][me]["ch"] == st0[0] and len(set(x["ch"] for x in p["P"].values())) == 4, "選了之後用那個角色開局，電腦玩家拿剩下的、不重複")
        a.wait_for_timeout(300); check(a.evaluate("window.scrollY") < 5, "遊戲開始時畫面回到最上面")
        a.context.close()
        # 兩個真人：別人選走的角色不能再選，可以改選，都選好才開始
        a = room("giant", 1); code = a.inner_text(".lobby-code").strip()
        b = page(); b.goto(BASE + "/"); b.wait_for_selector("#name", timeout=10000); b.fill("#name", "弟弟"); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000)
        wait(a, "MK_UI.S().players.length === 2"); start(a, pick=False); b.wait_for_selector(".omx-pr", timeout=15000)
        def choose(pg, i): pg.locator(".omx-pr").nth(i).click(); pg.locator(".omx-pd [data-a='x.do']").click()
        choose(a, 0); wait(b, "document.querySelectorAll('.omx-pr.taken').length === 1")
        b.locator(".omx-pr").nth(0).click(); b.wait_for_selector(".omx-pd")
        check(b.locator(".omx-pd [data-a='x.do']").count() == 0 and "全零" in b.locator(".omx-pr").nth(0).inner_text() and "全零" in b.locator(".omx-pd").inner_text(), "別人選走的角色：寫出是誰選的，沒有選的按鈕")
        check(a.locator(".omx-pr.mine").count() == 1 and P(a)["step"] == "pick", "自己選的那一列有標示，還有人沒選時不會開始")
        shot(b, "pick-3別人選走了"); shot(a, "pick-4自己選好了")
        choose(a, 1); wait(b, "document.querySelectorAll('.omx-pr.taken').length === 1 && document.querySelectorAll('.omx-pr')[1].classList.contains('taken')")
        check(b.locator(".omx-pd [data-a='x.do']").count() == 1, "改選之後，原本的角色放出來給別人選")
        b.locator(".omx-pd [data-a='x.do']").click(); wait(a, "MK_UI.S().party.step !== 'pick'"); wait(b, "MK_UI.S().party.step !== 'pick'")
        p = P(a); ks = a.evaluate("Object.keys(MK_OMEN.packs.giant.chars)")
        ida, idb = a.evaluate("MK_UI.S().me"), b.evaluate("MK_UI.S().me")
        check(p["P"][ida]["ch"] == ks[1] and p["P"][idb]["ch"] == ks[0] and len(set(x["ch"] for x in p["P"].values())) == 3, "兩個人都選好之後開局，各自拿到自己選的角色")
        a.context.close(); b.context.close()

    if sec("roll"):
        # 擲骰、選項、戰鬥、通道：直接在裁判那邊放進事件，看畫面有沒有照著畫
        for size, tag in (((390, 844), "手機"), ((1440, 900), "電腦")):
            a = room("school", 3, size=size, dpr=1); start(a); a.click("[data-a='x.seen']")
            put = lambda js: a.evaluate("""() => window.MK_TEST_ROOM((r, M) => { const g = r.ms.g, me = r.players[0].id, oth = g.order.find(x => x !== me), em = o => { o.seq = ++g.fseq; g.feed.push(o); }; r.clearTimer(); g.turn = g.order.indexOf(me); g.pending = null; em({ t: 'turn', pid: me }); """ + js + """; r.setTimer(600000, 'p_turn'); return 1; })""")
            put("em({ t: 'event', pid: me, id: 'melody' }); em({ t: 'roll', pid: me, stat: 'k', dice: [2, 0, 1, 2, 1], sum: 6, why: '', need: [5, 2] }); em({ t: 'stat', pid: me, stat: 'k', d: 1 })"); a.wait_for_selector(".om-tray"); a.wait_for_timeout(2200)
            check(a.evaluate("[...document.querySelectorAll('.om-die')].map(e => e.className.match(/v(\\d)/)[1]).join('')") == "20121" and a.inner_text(".om-sum b") == "6", f"{tag}：骰子的點數和合計照裁判給的畫")
            check(a.locator(".om-need .hit").inner_text() == "5 以上", f"{tag}：標出這次落在哪一段門檻")
            check(a.evaluate("[...document.querySelectorAll('.om-die')].every(e => { const s = getComputedStyle(e); return s.backgroundImage.includes('omen/ui/') && s.backgroundPosition.startsWith('100%') && e.getBoundingClientRect().right <= document.querySelector('.om-tray').getBoundingClientRect().right; })"), f"{tag}：骰子停在最後一格、沒有超出盤子")
            measure(a, tag + " 擲骰"); shot(a, f"roll-{tag}", False)
            put("em({ t: 'roll', pid: me, stat: 'm', dice: [2, 1], sum: 3, why: 'atk', need: [] }); em({ t: 'roll', pid: oth, stat: 'm', dice: [0], sum: 0, why: 'def', need: [] }); em({ t: 'fight', a: me, b: oth, am: 3, bm: 0 })"); a.wait_for_function("document.querySelectorAll('.om-tray').length === 2"); a.wait_for_timeout(1700)
            check("落敗" in a.inner_text(".om-stage"), f"{tag}：戰鬥畫出雙方的骰子和誰落敗"); shot(a, f"fight-{tag}", False)
            # 通道：兩邊都有出口的相鄰板塊中間剛好一條，沒有出口的地方不會有
            want = a.evaluate("""() => { const P = MK_UI.S().party, D = { E: [1, 0, 'W'], S: [0, 1, 'N'] }, z = P.tiles[P.P[MK_UI.S().me].pos].z, T = Object.values(P.tiles).filter(t => t.z === z); let n = 0;
                T.forEach(t => Object.keys(D).forEach(d => { const q = T.find(x => x.x === t.x + D[d][0] && x.y === t.y + D[d][1]); if (q && t.d.includes(d) && q.d.includes(D[d][2])) n++; })); return n; }""")
            got = a.evaluate("[...document.querySelectorAll('.om-ps:not(.stub)')].length - [...document.querySelectorAll('.omx-t.new')].length")
            check(want > 0 and got == want, f"{tag}：相通的板塊之間都有通道（{want} 條）" + ("" if got == want else f"，畫了 {got} 條"))
            a.context.close()

    if sec("secret"):
        a = room("tomb", 3)
        sid = a.evaluate("MK_OMEN.scn.tomb.filter(x => x.kind === 'hidden' && x.seats[0] <= 4 && x.seats[1] >= 4)[0].id")
        a.click("[data-a=setOmenPick]"); a.click(f"[data-a=setOmenScn][data-v={sid}]"); wait(a, f"MK_UI.S().omenScn === '{sid}'")
        start(a); a.click("[data-a='x.seen']"); a.evaluate(TO_HAUNT); a.wait_for_timeout(400)
        p = P(a); me = a.evaluate("MK_UI.S().me"); real = a.evaluate("window.MK_TEST_ROOM(r => r.ms.g.scn ? r.ms.g.scn.traitor : null)")
        if p["step"] != "over" and real and real != me and not a.evaluate("window.MK_TEST_ROOM(r => !!r.ms.g.scn.open)"):
            check(p["scn"]["traitor"] is None, "暗藏的背叛者：不是背叛者的人收不到他是誰")
            check(all(x["side"] is None for k, x in p["P"].items() if k != me), "暗藏的背叛者：收不到別人的陣營")
            check("T" not in p["scn"]["goals"], "暗藏的背叛者：收不到背叛者的目標")
        else: print("（這一局房主是背叛者、身分已公開或已經結束，保密檢查略過）")
        check(all(x.get("sec") is None for k, x in p["P"].items()) or p["step"] == "over", "遊戲結束前收不到任何人的私人目標（自己的另外放在 me 裡）")
        a.context.close()
    br.close()

if errs: print("頁面錯誤：", errs[:8])
print("\n" + ("全部通過" if not fails and not errs else "有 %d 項沒過、%d 個頁面錯誤" % (len(fails), len(errs))))
sys.exit(1 if fails or errs else 0)
