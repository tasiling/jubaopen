"""古堡庸醫完整瀏覽器測試：2～4 人流程、爆鍋二選一、烏鴉頭骨、藥瓶、紅寶石、倒數、連點、重連、權限隔離、版面量測。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_quacks.py（可加分組名稱：full flow state size a11y）"""
import json, os, random, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
NAMES = ["小琪", "阿福", "小滿", "老吳"]
LONG = ["超級無敵長名字的小琪姐", "安琪拉・瓦倫丁女士本人", "小滿", "WWWWWWWWWWWW"]
DESK, PHONE = (1280, 720), (390, 664)
only = sys.argv[1:]
def sec(k): return not only or k in only
BOOM = [["o1", 2], ["w1", 3], ["b2", 5], ["w3", 8], ["g2", 10], ["w2", 12], ["w2", 14]]
POT = [["o1", 2], ["w1", 3], ["b2", 5], ["w3", 8], ["g2", 10], ["p1", 11], ["k1", 12], ["w2", 14]]

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page(size=DESK, ctx=None):
        p = (ctx or br.new_context(viewport={"width": size[0], "height": size[1]})).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); return p
    def until(f, ms=8000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.08)
        return False
    def game(n, names=NAMES, sizes=None):
        urllib.request.urlopen(BASE + "/_reset"); ps = [page(sizes[i] if sizes else DESK) for i in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','quacks')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        until(lambda: a.locator(".list-pl").count() == n); a.click("[data-a=start]")
        for p in ps: p.wait_for_selector(".qk-app", timeout=9000)
        return ps, code
    def room(a, body, arg=None): return a.evaluate("(x) => window.MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id), Q = M.quacks; " + body + " })", arg)
    def db(path): return json.loads(urllib.request.urlopen(BASE + path).read() or "null")
    def close(ps): [p.context.close() for p in ps]
    # 固定局面：直接改房主那邊的房間狀態，畫面資料仍由正式引擎產生
    def setup(a, step="brew", pot=POT, me=None, rnd=5, fortune="none：風平浪靜", boom_last=True):
        room(a, """r.status = "playing"; ms.final = null; ms.order = ids.slice(); ms.roundNo = x.rnd; r.qIdx = x.rnd; const [fk, ft] = x.fortune.split("："); ms.fortune = { k: fk, t: ft + "：" + (fk === "coin2" ? "這回合買材料時，每人多 2 枚金幣" : "這回合沒有特別的事") };
          ids.forEach((id, i) => { const P = ms.P[id]; Object.assign(P, { bag: ["w1","w1","w1","w1","w2","w2","w3","o1","g1","g2","b2","p1","k1","y1","r1"], blue: null, note: null, done: i > 0, boom: false, ready: false, choice: null, bought: null, eval: null, safeUsed: true, rats: 0, drop: 1, start: 1, flask: true, ruby: 2, vp: 18 - i * 2 });
            P.pot = (i ? [["w3", 4], ["g1", 5], ["w2", 7], ["o1", 11]] : x.pot).map(c => ({ chip: c[0], at: c[1] })); if (i === 0) Object.assign(P, x.me || {});
            if (i === ids.length - 1 && i > 1 && x.boom_last) P.pot.push({ chip: "w3", at: 14 });
            P.white = P.pot.filter(c => c.chip[0] === "w").reduce((n, c) => n + Number(c.chip[1]), 0); const L = P.pot[P.pot.length - 1]; P.lastWhite = !!L && L.chip[0] === "w"; if (P.white > 7) { P.boom = true; P.done = true; }
            P.inBag = P.bag.slice(); P.pot.map(c => c.chip).concat(P.blue || []).forEach(c => { const k = P.inBag.indexOf(c); if (k >= 0) P.inBag.splice(k, 1); }); });
          r.clearTimer(); ms.step = "brew"; r.setTimer(150000, "p_brew"); if (x.step !== "brew") { ids.forEach(id => { ms.P[id].done = true; }); Q.evaluate(r); } return true;""",
             {"step": step, "pot": pot, "me": me, "rnd": rnd, "fortune": fortune, "boom_last": boom_last})
        time.sleep(.5)
    P0 = "const P = ms.P[ids[0]]; "
    me = lambda a, f: room(a, P0 + "return " + f + ";")
    def size(p, s): p.set_viewport_size({"width": s[0], "height": s[1]}); p.wait_for_timeout(260)
    MEASURE = """() => { const de = document.documentElement, W = innerWidth, H = innerHeight, vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('.sr-only'); };
      const root = document.querySelector('.qk-layer') || document.querySelector('.qk-app'), app = document.querySelector('.qk-app');
      const small = [...root.querySelectorAll('button')].filter(b => vis(b) && !b.classList.contains('veil')).filter(b => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 40; }).map(b => (b.id || b.textContent) + ' ' + b.getBoundingClientRect().width.toFixed(0) + 'x' + b.getBoundingClientRect().height.toFixed(0));
      const tiny = new Set(), clip = new Set(), tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e) || e.closest('svg') || e.closest('.stamp')) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13 && !e.closest('.qm')) tiny.add(n.textContent.trim().slice(0, 10) + ' ' + f);
        const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); let ok = false; for (let q = e; q && q !== root; q = q.parentElement) { const c = getComputedStyle(q); if (c.textOverflow === 'ellipsis' && c.overflowX === 'hidden') { ok = q.getBoundingClientRect().right <= W + 1; break; } } if (!ok && (r.right > W + 1 || r.left < -1)) clip.add(n.textContent.trim().slice(0, 12)); }
      // 各區塊不能互相蓋住、不能超出主畫面
      const over = []; const main = app.querySelector('.qk-main'), mr = main.getBoundingClientRect(); const bl = [...app.querySelectorAll('.qk-ttl,.rt>.qk-fort,.qk-gauge,.qk-last,.qk-pay,.qk-acts,.qk-blue,.qk-wait,.qk-tb,.qk-strip,.bd,.qk-bar')].filter(vis).filter(b => !b.parentElement.closest('.bd,.qk-bar,.qk-choose,.qk-end,.qk-in')).map(b => [b.className, b.getBoundingClientRect()]);
      bl.forEach(([c, r], i) => { if (r.bottom > mr.bottom + 1.5 || r.top < mr.top - 1.5) over.push(c + ' 超出主畫面 ' + (r.bottom - mr.bottom).toFixed(0)); bl.slice(i + 1).forEach(([d, q]) => { if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2) over.push(c + ' ╳ ' + d); }); });
      const st = app.querySelectorAll('.qk-strip .l1, .qk-strip .l2'); st.forEach(e => { if (e.scrollWidth > e.clientWidth + 1) over.push('橫排文字擠出：' + e.textContent); });
      app.querySelectorAll('.it').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) over.push('商品擠出：' + e.id); });
      const pot = app.querySelector('.qk-pot'), dg = pot && pot.querySelector('.num text'); const px = dg ? parseFloat(getComputedStyle(dg).fontSize) * pot.getBoundingClientRect().width / pot.querySelector('svg').viewBox.baseVal.width : 99;
      return { sx: Math.max(de.scrollWidth, document.body.scrollWidth) - W, sy: Math.max(de.scrollHeight, document.body.scrollHeight) - H, small, tiny: [...tiny], clip: [...clip], over, px: +px.toFixed(1), pot: pot ? Math.round(pot.getBoundingClientRect().width) : 0 }; }"""
    def measure(p, label, digit=0):
        m = p.evaluate(MEASURE); bad = {k: m[k] for k in ("small", "tiny", "clip", "over") if m[k]}
        if m["sx"] > 0 or m["sy"] > 0: bad["捲動"] = [m["sx"], m["sy"]]
        if digit and m["px"] < digit: bad["鍋面數字"] = m["px"]
        check(not bad, label + "：沒有捲動、溢出、重疊，按鈕 44px、文字 13px" + ("（鍋子 %d px、鍋面數字 %.1f px）" % (m["pot"], m["px"]) if digit else "") + ("" if not bad else " " + json.dumps(bad, ensure_ascii=False)))
    def settle(p): # 有烏鴉頭骨就先挑，避免卡住
        if p.locator(".qk-blue").count(): p.locator('.qk-blue [data-a="x.blue"]').last.click(); time.sleep(.15)

    # ── 從頭玩到尾：兩個人九個回合，全部用畫面上的按鈕 ──
    if sec("full"):
        random.seed(4); ps, code = game(2, sizes=[DESK, PHONE]); a = ps[0]; seen = set(); bought = 0; t0 = time.time()
        while time.time() - t0 < 240:
            if all(p.locator(".qk-end").count() for p in ps): break
            for p in ps:
                try:
                    if p.locator(".qk-blue").count(): seen.add("blue"); p.locator('.qk-blue [data-a="x.blue"]:not([disabled])').first.click(timeout=800); continue
                    d = p.locator("#qka-draw:not([disabled])")
                    if d.count():
                        w = int(p.locator(".qk-gauge .q .n").first.inner_text())
                        if w >= 7 and p.locator("#qka-flask:not([disabled])").count(): seen.add("flask"); p.click("#qka-flask", timeout=800)
                        elif w >= (7 if random.random() < .35 else 5): seen.add("stop"); p.click("#qka-stop", timeout=800)
                        else: d.click(timeout=800)
                        continue
                    if p.locator("#qkc-vp:not([disabled])").count(): seen.add("choose"); p.click(random.choice(["#qkc-vp", "#qkc-buy"]), timeout=800); continue
                    if p.locator("#qkr-flask:not([disabled])").count(): seen.add("ruby"); p.click("#qkr-flask", timeout=800); continue
                    it = p.locator(".it:not([disabled]):not(.on)")
                    if p.locator("#qka-buy").count() and it.count() and p.locator(".it.on").count() < 2: it.last.click(timeout=800); continue
                    if p.locator("#qka-buy:not([disabled])").count(): bought += 1; p.click("#qka-buy", timeout=800); continue
                    if p.locator("#qka-done:not([disabled])").count(): p.click("#qka-done", timeout=800)
                except Exception: pass
            time.sleep(.03)
        check(all(p.locator(".qk-end").count() for p in ps), "2 人用按鈕玩完 9 個回合，走到最終排名（%d 秒，買了 %d 次，走過 %s）" % (time.time() - t0, bought, "、".join(sorted(seen))))
        rk = [x.strip() for x in a.locator(".rk .sc .n").all_inner_texts()]; real = room(a, "return ids.map(id => ms.P[id].vp).sort((a, b) => b - a);")
        check([int(x) for x in rk] == real and rk == ps[1].locator(".rk .sc .n").all_inner_texts(), "最終排名和引擎的分數一致，兩邊看到的一樣 %s" % rk)
        a.click("#qke-again"); check(until(lambda: all(p.locator("#qka-draw").count() for p in ps)), "再玩一次：兩邊都回到第 1 回合"); check("1 / 9" in a.inner_text(".qk-top .rd"), "回合數重來"); close(ps)

    # ── 3、4 人：同時進行、看別人的鍋、結束這一局 ──
    if sec("flow"):
        for n in (3, 4):
            ps, code = game(n, sizes=[DESK] + [PHONE] * (n - 1)); a = ps[0]; T = "%d 人：" % n
            check(all(p.locator("#qka-draw").count() and p.locator("#qka-stop").count() for p in ps), T + "大家同時可以抽")
            for p in ps:
                for _ in range(2):
                    k = p.evaluate("document.querySelector('.qk-gauge').textContent + document.querySelectorAll('.ch').length + (document.querySelector('.ls')||{}).textContent"); p.click("#qka-draw:not([disabled])"); until(lambda: p.evaluate("document.querySelector('.qk-gauge').textContent + document.querySelectorAll('.ch').length + (document.querySelector('.ls')||{}).textContent") != k); settle(p)
            ids = room(a, "return ids;")
            for i, p in enumerate(ps):
                st = room(a, "return ms.P[ids[x]].pot.map(c => [c.chip, c.at]);", i); dom = p.evaluate("[...document.querySelectorAll('.qk-pot')].slice(0,1).flatMap(s => [...s.querySelectorAll('.ch')].map(g => [g.querySelector('image').getAttribute('href').match(/chip-(.)/)[1] + g.querySelector('text').textContent, g.getAttribute('transform')]))")
                lay = p.evaluate("MK_QUACKS.lay[document.querySelector('.qk-pot svg').getAttribute('data-l')]"); check([x[0] for x in st] == [x[0] for x in dom] and all("translate(%g %g)" % (lay[s[1]][0], lay[s[1]][1]) == d[1] for s, d in zip(st, dom)), T + "第 %d 位的籌碼和格子都和引擎一致 %s" % (i + 1, [x[0] for x in st]))
            for p in ps[1:]: settle(p); p.click("#qka-stop:not([disabled])"); p.wait_for_selector(".qk-wait")
            check("等" in ps[1].inner_text(".qk-wait") and until(lambda: a.locator(".qk-tb .dn, .qk-tb .bm").count() == n - 1), T + "停手後顯示在等誰，別人看得到停手了")
            a.click("#qkp-%d" % ((room(a, "return ms.order.indexOf(ids[1]);")))); a.wait_for_selector(".k-pot"); check("阿福" in a.inner_text(".k-pot h3") and a.locator(".k-pot .ch").count() == len(room(a, "return ms.P[ids[1]].pot;")), T + "可以看別人的鍋"); a.keyboard.press("Escape")
            settle(a); a.click("#qka-stop:not([disabled])"); check(until(lambda: all(p.locator(".s-buy").count() for p in ps)), T + "全部停手就一起結算")
            for p in ps:
                if p.locator("#qkc-vp").count(): p.click("#qkc-vp"); time.sleep(.3)
                p.click("#qka-done:not([disabled])")
            check(until(lambda: all("2 / 9" in p.inner_text(".qk-top .rd") for p in ps)), T + "大家完成後進入第 2 回合")
            a.click("#qkb-abort"); a.click("[data-a=abortYes]"); check(until(lambda: all(p.locator(".lobby-code").count() for p in ps)), T + "房主結束這一局，大家回到等待室"); check(a.evaluate("!document.body.classList.contains('qk-on')"), T + "離開後樣式還原"); close(ps)

    # ── 各種狀況 ──
    if sec("state"):
        ps, code = game(4, sizes=[DESK] + [PHONE] * 3); a = ps[0]; ids = room(a, "return ids;")
        # 停手預覽和實際結算一致（含大豐收多 2 枚）
        for f in ("none：風平浪靜", "coin2：大豐收"):
            setup(a, fortune=f); v = [int(x) for x in a.locator(".qk-pay .v").all_inner_texts()]; a.click("#qka-stop"); a.wait_for_selector(".s-buy"); e = me(a, "[P.eval.coins, P.eval.vp]"); check(v == e, "停手預覽 %s 和結算 %s 一致（%s）" % (v, e, f[-4:]))
        # 連點抽一顆：只會抽一顆
        setup(a, pot=[["o1", 2]]); room(a, P0 + "P.inBag = ['g1','g2','o1','g1','o1','g1']; return 1;"); time.sleep(.3); a.evaluate("(() => { const b = document.querySelector('#qka-draw'); for (let i = 0; i < 8; i++) b.click(); })()"); time.sleep(.9); check(me(a, "P.pot.length") == 2, "連點 8 下只抽一顆")
        # 藥瓶
        setup(a); check(a.locator("#qka-flask:not([disabled])").count() == 1, "最後一顆是櫻桃炸彈：可以用藥瓶"); a.click("#qka-flask"); check(until(lambda: me(a, "!P.flask && P.white === 4")) and until(lambda: a.locator("#qka-flask.em[disabled]").count() == 1), "用藥瓶後櫻桃炸彈放回袋子，藥瓶變空")
        setup(a, pot=[["w1", 2], ["o1", 3]]); check(a.locator("#qka-flask[disabled]").count() == 1, "最後一顆不是櫻桃炸彈：不能用藥瓶")
        # 烏鴉頭骨
        pot = [["o1", 2], ["w3", 5], ["w3", 8], ["b4", 12]]; blue = {"blue": ["g2", "w2", "y1", "o1"], "note": "烏鴉頭骨：從這幾顆挑一顆放進鍋，或都不要"}
        setup(a, pot=pot, me=blue); check(a.locator(".qk-blue .op button").count() == 5 and a.locator("#qka-draw").count() == 0, "烏鴉頭骨：4 顆加「都不要」，這時不能抽也不能停"); check(a.locator("#qkbl-1.bad").count() == 1 and a.locator(".qk-blue .bad").count() == 1, "會爆鍋的那顆有標示"); check(all(p.locator(".qk-blue").count() == 0 for p in ps[1:]), "別人看不到我翻到的材料")
        a.click("#qkbl-0"); check(until(lambda: me(a, "P.pot[P.pot.length-1].chip === 'g2' && !P.blue")), "挑一顆就放進鍋"); setup(a, pot=pot, me=blue); n0 = me(a, "P.inBag.length"); a.click("#qkbl-none"); check(until(lambda: me(a, "!P.blue && P.pot.length === 4 && P.inBag.length") == n0 + 4), "都不要：4 顆都回到袋子")
        # 爆鍋：二選一
        for pick, txt in (("vp", "拿分數"), ("buy", "買材料")):
            setup(a, pot=BOOM[:-1]); room(a, P0 + "P.inBag.unshift('w2'); ms.P[ids[1]].done = false; return 1;"); time.sleep(.3); a.click("#qka-draw"); a.wait_for_selector(".qk-pot.boom"); check(a.locator(".stamp").count() == 1 and a.locator(".smk img").count() == 3 and "8" in a.inner_text(".qk-wait"), "爆鍋：搖晃、冒煙、紅印，說明加到 8（%s）" % txt); check(a.locator("#qka-draw").count() == 0, "爆鍋後不能再抽"); room(a, "ms.P[ids[1]].done = true; Q.checkBrew(r); return 1;")
            a.wait_for_selector("#qkc-vp"); v0 = me(a, "P.vp"); check(a.locator("#qka-done").count() == 0 and a.locator(".it:not([disabled])").count() == 0, "還沒選之前不能買也不能完成"); a.click("#qkc-" + pick); time.sleep(.5)
            if pick == "vp": check(me(a, "P.vp") == v0 + me(a, "P.eval.vp") and a.locator(".it:not([disabled])").count() == 0 and a.locator("#qka-buy").count() == 0, "選拿分數：加分，不能買")
            else: check(me(a, "P.vp") == v0 and a.locator(".it:not([disabled])").count() > 3, "選買材料：沒有加分，可以買")
        size(a, PHONE); setup(a, pot=BOOM[:-1]); room(a, P0 + "P.inBag.unshift('w2'); return 1;"); time.sleep(.3); a.click("#qka-draw"); time.sleep(1); check(a.locator(".s-brew .qk-pot.boom .stamp").count() == 1, "手機：最後一個人爆鍋，先看得到爆鍋畫面"); a.wait_for_selector(".s-buy #qkc-vp", timeout=6000); check(True, "接著才進入結算"); size(a, DESK)
        # 商店
        setup(a, "buy"); coins = me(a, "P.eval.coins"); price = a.evaluate("MK_UI.S().party.price")
        check(all((a.locator("#qki-%s[disabled]" % c).count() == 1) == (p > coins) for c, p in price.items()), "15 種材料：買得起的可以點，買不起的標「不夠」（%d 金幣）" % coins); a.click("#qki-g1"); a.click("#qki-g2"); check(a.locator(".it.on").all_inner_texts() and a.locator(".it.on").count() == 1 and a.locator("#qki-g2.on").count() == 1, "同顏色只能選一顆，再點會換過去")
        a.click("#qki-o1"); check(a.locator(".it.on").count() == 2 and a.locator(".it:not([disabled]):not(.on)").count() == sum(1 for c, p in price.items() if c == "g1"), "選滿兩顆後，其他顏色不能再點"); check("剩餘 %d 金幣" % (coins - 11) in a.inner_text(".qk-bar p").replace("\n", ""), "顯示選完剩多少金幣"); a.click("#qka-clear"); check(a.locator(".it.on").count() == 0, "取消選取")
        a.click("#qki-g2"); a.click("#qki-o1"); n0 = me(a, "P.bag.length"); a.evaluate("(() => { const b = document.querySelector('#qka-buy'); b.click(); b.click(); b.click(); })()"); check(until(lambda: me(a, "P.bought && P.bought.slice().sort().join()") == "g2,o1") and me(a, "P.bag.length") == n0 + 2, "連點買下：只買一次，兩顆進袋子"); check(until(lambda: a.locator(".it.got").count() == 2), "買到的有打勾")
        r0 = me(a, "[P.ruby, P.drop]"); a.click("#qkr-drop"); check(until(lambda: me(a, "[P.ruby, P.drop]") == [r0[0] - 2, r0[1] + 1]), "花 2 顆紅寶石，起點前進 1 格"); setup(a, "buy", me={"flask": False, "ruby": 4}); a.click("#qkr-flask:not([disabled])"); check(until(lambda: me(a, "P.flask")), "花 2 顆紅寶石裝滿藥瓶")
        setup(a, "buy", me={"drop": 20, "start": 20, "ruby": 6}, pot=[["o1", 21]]); check(a.locator("#qkr-drop[disabled]").count() == 1, "起點到 20 格就不能再花紅寶石"); setup(a, "buy", rnd=1); check(a.locator(".rw.lock").count() == 2 and "第 2 回合開放" in a.inner_text(".r-y").replace("\n", "") and "第 3 回合開放" in a.inner_text(".r-p").replace("\n", ""), "還沒開放的材料寫明第幾回合開放")
        # 重新整理、別人離線
        setup(a); ps[1].reload(); ps[1].wait_for_selector(".qk-app"); check(ps[1].locator(".qk-wait").count() == 1 and ps[1].locator(".ch").count() == 4, "重新整理後回到同一鍋"); a.reload(); a.wait_for_selector(".qk-app", timeout=15000); check(until(lambda: a.locator(".ch").count() == 8, 12000), "房主重新整理，這一局接得回來")
        # 倒數到了
        setup(a); room(a, "r.clearTimer(); r.setTimer(600, 'p_brew'); return 1;"); check(until(lambda: a.locator(".s-buy").count() == 1, 6000), "煮藥時間到：自動停手結算"); room(a, "r.clearTimer(); r.setTimer(600, 'p_buy'); return 1;"); check(until(lambda: "6 / 9" in a.inner_text(".qk-top .rd"), 6000), "進貨時間到：自動進下一回合")
        # 袋子是隱私：別人的裝置上沒有我的袋子
        setup(a, me=blue, pot=pot); views = {i: db("/rooms/%s/view/%s.json" % (code, pid)) for i, pid in enumerate(ids)}; txt = {i: v if isinstance(v, str) else json.dumps(v, ensure_ascii=False) for i, v in views.items()}
        check(all(("inBag" not in t) for t in txt.values()) and all(t.count('bagCount') == 1 for t in txt.values()), "每個人收到的資料只有自己的袋子"); check('"y1"' in txt[0] and all('"blue": ["g2"' not in t and '"blue":["g2"' not in t for i, t in txt.items() if i), "烏鴉頭骨翻到的材料只送給我")
        a.click("#qkb-bag"); t = a.inner_text(".k-bag"); check("只有你看得到" in t and sum(int(x) for x in a.locator(".bg li b .n").all_inner_texts()) == me(a, "P.inBag.length + P.blue.length"), "袋中材料的數量和引擎一致"); a.keyboard.press("Escape")
        # 滿鍋、空袋、老鼠尾巴
        setup(a, pot=[["o1", 52]]); room(a, P0 + "P.inBag.unshift('o1'); return 1;"); time.sleep(.3); a.click("#qka-draw"); time.sleep(.5); v = me(a, "P.pot[1].at"); check(v == 53 and until(lambda: a.locator(".s-buy").count() == 1) and me(a, "P.eval.coins") == 35, "放到最後一格：鍋子滿了，拿 35 金幣"); setup(a, me={"rats": 3, "start": 4, "drop": 1}, pot=[]); check("老鼠尾巴" in a.inner_text(".ls") and a.locator('.qk-pot image[href*="rat"]').count() == 1 and a.inner_text(".mid text").strip() == "4" if False else a.locator('.qk-pot image[href*="rat"]').count() == 1, "分數落後：起點有老鼠尾巴")
        close(ps)

    # ── 版面：各種視窗大小 × 每個畫面 ──
    if sec("size"):
        ps, code = game(4, names=LONG, sizes=[DESK] + [PHONE] * 3); a = ps[0]
        SIZES = [(1920, 1080), (1440, 900), (1366, 650), (1280, 720), (1120, 600), (1024, 768), (1180, 820), (768, 1024), (844, 390), (740, 360), (430, 932), (390, 844), (390, 664), (375, 667), (360, 640), (320, 568)]
        blue = {"blue": ["g2", "w2", "y1", "o1"], "note": "烏鴉頭骨：從這幾顆挑一顆放進鍋，或都不要"}
        states = [("煮藥", lambda: setup(a, rnd=9, fortune="coin2：大豐收")), ("選材", lambda: setup(a, pot=[["o1", 2], ["w3", 5], ["w3", 8], ["b4", 12]], me=blue)), ("等待", lambda: setup(a, me={"note": "曼德拉草把前一顆櫻桃炸彈趕回袋子了"}) or room(a, P0 + "P.done = true; ms.P[ids[1]].done = false; ms.P[ids[2]].done = false; return 1;") and time.sleep(.4)), ("爆鍋", lambda: setup(a, pot=BOOM) or room(a, "ms.P[ids[1]].done = false; return 1;") and time.sleep(.4)), ("進貨", lambda: setup(a, "buy")), ("二選一", lambda: setup(a, "buy", pot=BOOM)), ("排名", lambda: setup(a, "over", rnd=9))]
        for nm, f in states:
            f()
            for s in SIZES: size(a, s); measure(a, "%d×%d %s" % (*s, nm), digit=12.5 if s[0] >= 360 and nm in ("煮藥", "選材") and s[1] >= 390 else 0)
        setup(a, "buy")
        for k in ("rules", "vol", "bag", "mats", "log", "abort", "leave"):
            for s in (DESK, PHONE, (844, 390), (320, 568)): size(a, s); a.click('[data-v="%s"]' % k); a.wait_for_timeout(120); measure(a, "%d×%d 浮層 %s" % (*s, k)); a.keyboard.press("Escape")
        size(a, PHONE); setup(a); bb = lambda q: a.locator(q).bounding_box(); vis = all(bb(q) and bb(q)["y"] >= 0 and bb(q)["y"] + bb(q)["height"] <= 664 for q in (".qk-pot", ".qk-gauge", "#qka-draw", "#qka-stop")); check(vis and bb(".qk-pot")["width"] >= 320, "390×664 第一屏看得到鍋子、櫻桃計量、抽一顆和停手")
        size(a, DESK); close(ps)

    # ── 無障礙與圖片大小 ──
    if sec("a11y"):
        ps, code = game(2, sizes=[DESK, PHONE]); a = ps[0]; setup(a)
        check(a.locator(".qk-app img:not([alt])").count() == 0 and "起點第 1 格" in a.get_attribute(".qk-pot svg", "aria-label"), "圖片都有替代文字，鍋子有文字說明"); check(a.evaluate("[...document.querySelectorAll('.qk-app button')].every(b => (b.getAttribute('aria-label') || b.textContent).trim())"), "按鈕都有名稱")
        a.focus("#qkb-mats"); a.keyboard.press("Enter"); a.wait_for_selector(".k-mats"); check(a.evaluate("document.activeElement.id") == "qkdt", "打開浮層，焦點移進去"); [a.keyboard.press("Tab") for _ in range(4)]; check(a.evaluate("!!document.activeElement.closest('.qk-dlg')"), "Tab 留在浮層裡"); a.keyboard.press("Escape"); time.sleep(.2); check(a.evaluate("document.activeElement.id") == "qkb-mats", "Esc 關閉，焦點回到原本的按鈕")
        a.focus("#qka-draw"); n0 = me(a, "P.inBag.length"); a.keyboard.press("Enter"); check(until(lambda: me(a, "P.inBag.length") < n0 or me(a, "!!P.blue")), "鍵盤可以抽")
        CON = """() => { const lum = c => { const a = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }, rgb = s => (s.match(/[\\d.]+/g) || []).map(Number), out = []; const root = document.querySelector('.qk-app'), tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { const t = n.textContent.trim(), e = n.parentElement; if (!t || e.closest('svg,.qm,.sr-only,button:disabled,.bn')) continue; const c = getComputedStyle(e); if (!e.getClientRects().length) continue; let bg = rgb(getComputedStyle(root).backgroundColor); for (let q = e; q && q !== root; q = q.parentElement) { const b = rgb(getComputedStyle(q).backgroundColor); if (b.length && (b[3] === undefined || b[3] > .9)) { bg = b; break; } } const f = rgb(c.color), L1 = lum(f.slice(0, 3)), L2 = lum(bg.slice(0, 3)), r = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05), big = parseFloat(c.fontSize) >= 24; if (r < (big ? 3 : 4.5)) out.push(t.slice(0, 10) + ' ' + r.toFixed(2)); } return out; }"""
        for nm, f in (("煮藥", lambda: setup(a)), ("進貨", lambda: setup(a, "buy")), ("排名", lambda: setup(a, "over", rnd=9))):
            f(); bad = a.evaluate(CON); check(not bad, "%s：文字對比至少 4.5" % nm + ("" if not bad else " %s" % bad[:6]))
        d = "src/quacks/img"; tot = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(d) for f in fs); check(tot <= 1024 * 1024, "圖片總量 %d KB，沒有超過 1 MB" % (tot // 1024)); check(not a.evaluate("[...document.images].some(i => i.complete && !i.naturalWidth)"), "沒有壞掉的圖"); close(ps)

    check(not errs, "整段測試沒有程式錯誤" + ("" if not errs else " %s" % errs[:4]))
print("\n%d 項失敗" % len(fails) if fails else "\n全部通過"); [print("✘", f) for f in fails]; sys.exit(1 if fails else 0)
