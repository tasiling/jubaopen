"""璀璨寶石完整瀏覽器測試：拿寶石、選卡片、牌堆、查看保留、還寶石、別人的回合、貴族、最後一輪、排名、動畫開關、權限隔離、版面量測。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_splendor.py（可加分組名稱：flow info size a11y）
加 SHOTS=資料夾 會存截圖"""
import json, os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = os.environ.get("BASE", "http://localhost:8800"); SHOTS = os.environ.get("SHOTS", "")
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
only = sys.argv[1:]
def sec(k): return not only or k in only
NAMES = ["全零", "莉安", "妹妹", "老吳"]; LONG = ["超級無敵長名字的小琪姐姐", "安琪拉瓦倫丁女士本人喔", "WWWWWWWWWWWW", "小滿"]
SIZES = [(360, 640), (360, 740), (390, 664), (390, 844), (430, 932), (768, 1024), (1024, 768), (1280, 720), (1280, 800), (1366, 768), (1440, 900), (1920, 1080)]

# 固定局面：直接改房主那邊的房間狀態（90 張卡收回來重發，每張只出現一次），畫面資料仍由正式引擎產生
STATE = """(x) => MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id); r.clearTimer(); r.status = 'playing'; ms.final = null;
  const bots = ms.order.filter(i => !ids.includes(i)); ms.order = ids.concat(bots);
  let all = [1,2,3].flatMap(l => ms.deck[l].concat(ms.row[l].filter(Boolean))).concat(...ms.order.map(i => ms.P[i].cards.concat(ms.P[i].res))); all.sort((a,b) => a.id.slice(1) - b.id.slice(1)); all.forEach(c => delete c.blind);
  const take = f => { const i = all.findIndex(f); return i < 0 ? null : all.splice(i, 1)[0]; }, rows = {};
  [1,2,3].forEach(l => { rows[l] = x.row[l].map(d => take(c => c.lv === l && c.c === d[0] && c.pt === d[1] && (!d[2] || Object.keys(c.cost).length === d[2])) || take(c => c.lv === l)); });
  ms.order.forEach((id, i) => { const P = ms.P[id], o = x.own[i]; P.cards = []; P.res = []; P.nobles = [];
    (x.res[i] || []).forEach(d => { const t = take(c => c.lv === d[0] && c.c === d[1]) || take(c => c.lv === d[0]); if (!t) return; if (d[2]) t.blind = true; P.res.push(t); });
    'wugrk'.split('').forEach((c, k) => { for (let n = 0; n < o[k]; n++) { const t = take(z => z.c === c && z.lv === 1 && z.pt === 0) || take(z => z.c === c); if (t) P.cards.push(t); } });
    P.tok = Object.fromEntries('wugrky'.split('').map((c, k) => [c, x.tok[i][k]])); });
  ms.row = rows; [1,2,3].forEach(l => { ms.deck[l] = all.filter(c => c.lv === l); });
  const tot = { 2: 4, 3: 5, 4: 7 }[ms.order.length]; 'wugrky'.split('').forEach((c, k) => { ms.bank[c] = x.bank ? x.bank[k] : Math.max(0, (c === 'y' ? 5 : tot) - ms.order.reduce((n, i) => n + ms.P[i].tok[c], 0)); });
  const NB = [["珍珠夫人",{w:4,u:4}],["藍海總督",{u:4,g:4}],["森林侯爵",{g:4,r:4}],["紅寶石伯爵",{r:4,k:4}],["夜幕大公",{k:4,w:4}],["王室收藏家",{w:3,u:3,g:3}],["港口商會長",{u:3,g:3,r:3}],["翡翠公爵",{g:3,r:3,k:3}],["沙漠蘇丹",{r:3,k:3,w:3}],["金冠女王",{k:3,w:3,u:3}]].map((n, k) => ({ id: 'n' + k, n: n[0], need: n[1] }));
  ms.nobles = x.nob.slice(0, ms.order.length + 1).map(k => NB[k]);
  ms.k = x.turn || 0; ms.turn = ms.order[ms.k]; ms.turnNo = r.qIdx = x.rnd || 8; ms.step = x.step || 'act'; ms.lastRound = false; ms.last = { text: x.last || '測試局面', seq: (ms.last ? ms.last.seq : 0) + 1 }; r.setTimer(x.ms || 900000, 'p_turn'); })"""
BASIC = dict(own=[[1, 2, 2, 0, 1], [2, 1, 0, 2, 1], [0, 1, 1, 0, 2], [1, 0, 2, 0, 0]], tok=[[1, 2, 0, 1, 1, 1], [1, 1, 2, 1, 0, 1], [0, 2, 1, 1, 1, 0], [1, 0, 1, 1, 1, 1]], res=[[[2, "r"]], [[1, "u"], [2, "w", 1]], [[3, "g"]], [[2, "k", 1]]],
  row={3: [["w", 4], ["u", 3], ["g", 5], ["r", 4]], 2: [["w", 2], ["r", 1], ["u", 2], ["k", 3]], 1: [["w", 0, 4], ["g", 0, 4], ["k", 0, 4], ["u", 1]]}, nob=[0, 1, 5, 2, 9])
FULL = dict(BASIC, own=[[5, 4, 6, 4, 5], [4, 3, 4, 3, 5], [3, 3, 2, 4, 2], [2, 2, 2, 2, 2]], tok=[[3, 2, 2, 1, 1, 1], [2, 2, 1, 2, 2, 1], [1, 1, 2, 2, 2, 2], [1, 2, 2, 2, 2, 1]], res=[[[3, "g"], [2, "u"], [1, "k"]], [[1, "u"], [2, "w", 1], [3, "g"]], [[2, "k", 1], [2, "r"], [1, "w"]], [[1, "r"]]],
  row={3: [["w", 3, 4], ["u", 3, 4], ["g", 3, 4], ["r", 3, 4]], 2: [["w", 1, 3], ["r", 1, 3], ["u", 2, 3], ["k", 1, 3]], 1: [["w", 0, 4], ["g", 0, 4], ["k", 0, 4], ["u", 0, 4]]}, nob=[5, 6, 7, 8, 9], rnd=28, last="安琪拉瓦倫丁女士本人喔 保留 1 張第 3 級牌堆卡，取得 1 個黃金")

# 量版面：捲動、字級、文字超出或重疊、圖壓到字、按鈕大小
MEASURE = """() => { const out = [], W = innerWidth, H = innerHeight, lay = document.querySelector('.sx-layer'), app = lay || document.querySelector('.sx-app'), q = s => [...app.querySelectorAll(s)], box = e => e.getBoundingClientRect(), nm = e => (e.id || e.className) + ':' + e.textContent.slice(0, 12);
 if (document.documentElement.scrollWidth > W) out.push('橫向捲動'); if (!lay && (document.documentElement.scrollHeight > H + 1 || app.scrollHeight > app.clientHeight + 1)) out.push('捲動 ' + app.scrollHeight + '>' + H);
 const tn = [], w = document.createTreeWalker(app, NodeFilter.SHOW_TEXT), FREE = '.sx-nm,.sx-ev,strong', db = app.querySelector('.sx-db'), clip = db && box(db); while (w.nextNode()) if (w.currentNode.nodeValue.trim()) tn.push(w.currentNode);
 const R = tn.map(t => { const g = document.createRange(); g.selectNodeContents(t); const p = t.parentElement, f = parseFloat(getComputedStyle(p).fontSize), r = g.getBoundingClientRect(); if (r.width && f < 12.99) out.push('字太小 ' + f + ' ' + t.nodeValue); return { r, t: t.nodeValue, p, f }; }).filter(x => x.r.width && !(clip && (x.r.top < clip.top - 1 || x.r.bottom > clip.bottom + 1)));
 R.forEach(x => { if (!x.p.closest(FREE) && (x.r.left < -1 || x.r.right > W + 1 || x.r.bottom > H + 1)) out.push('文字超出畫面 ' + x.t); const c = x.p.closest('.sx-nb,.sx-cd,.sx-dk,button,.sx-me,.sx-pick,.sxrs,.sx-dt'), m = (x.r.top + x.r.bottom) / 2; if (c && !x.p.closest(FREE)) { const b = box(c); if (x.r.left < b.left - .6 || x.r.right > b.right + .6 || m - x.f * .42 < b.top - .5 || m + x.f * .42 > b.bottom + .5) out.push('文字超出框 ' + x.t + ' ' + nm(c)); } });
 const V = R.filter(x => x.r.height < x.f * 2.2).map(x => { const a = x.p.closest('.sx-nm,.sx-ev span,strong'), r = a ? box(a) : x.r, m = (r.top + r.bottom) / 2; return { l: a ? Math.max(r.left, x.r.left) : r.left, r: a ? Math.min(r.right, x.r.right) : r.right, t: m - x.f / 2, b: m + x.f / 2, s: x.t }; }), hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2;
 for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (hit(V[i], V[j])) out.push('文字重疊 ' + V[i].s + '×' + V[j].s);
 const B = e => { const b = box(e); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }; q('.sx-gm,.sx-tk').forEach(g => { const b = B(g); if (clip && b.b > clip.bottom) return; V.forEach(v => { if (hit(v, b)) out.push('圖壓到字 ' + v.s); }); });
 q('button:not(.sx-veil)').forEach(b => { const r = box(b); if (r.height < 43.5 || r.width < 43.5) out.push('按鈕太小 ' + nm(b) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
 return [...new Set(out)]; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    def until(f, ms=8000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.08)
        return False
    def game(n, bots=0, names=NAMES, size=(390, 664), **ctx):
        urllib.request.urlopen(BASE + "/_reset"); ps = []
        for nm in names[:n]:
            p = br.new_context(viewport={"width": size[0], "height": size[1]}, **ctx).new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE); p.evaluate("localStorage.setItem('mk_lastMode','splendor')"); p.fill("#name", nm)
            if not ps: p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000); code = p.inner_text(".lobby-code").strip()
            else: p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
            ps.append(p)
        a = ps[0]; until(lambda: a.locator(".list-pl").count() == n)
        if bots: a.click('[data-a=setBots][data-v="%d"]' % bots); a.wait_for_timeout(300)
        a.click("[data-a=start]")
        for p in ps: p.wait_for_selector(".sx-tbl", timeout=9000)
        return ps
    def put(a, st, **k): a.evaluate(STATE, json.loads(json.dumps(dict(st, **k)))); time.sleep(.45)
    def room(a, body): return a.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms, ids = r.players.map(p => p.id), P = ms.P[ids[0]]; " + body + " })")
    def size(p, s): p.set_viewport_size({"width": s[0], "height": s[1]}); p.wait_for_timeout(240)
    def shot(p, n):
        if SHOTS: os.makedirs(SHOTS, exist_ok=True); p.wait_for_timeout(350); p.screenshot(path=SHOTS + "/" + n + ".png")
    def close(ps): [p.context.close() for p in ps]
    txt = lambda p, s: p.locator(s).first.text_content().strip()

    if sec("endgame"):
        ps = game(2)
        a, b = ps
        room(a, """ms.order = ids; ms.turn = ids[0]; ms.k = 0;
            P.cards = [0,1,2].map(i => ({id:'test'+i,c:'w',pt:4}));
            ms.nobles = [{id:'n0',n:'珍珠夫人',need:{w:3}}];""")
        a.wait_for_selector("#egBar .eg-glow")
        check("還差 3 分" in a.inner_text("#egBar"), "12 分預警")
        room(a, "M.splendor.endTurn(r)")
        a.wait_for_selector(".sx-ann")
        check(not a.locator("#egBanner").count(), "先播放貴族來訪")
        a.wait_for_selector("#egBanner", timeout=7000)
        check(not a.locator(".sx-ann").count() and "莉安" in a.inner_text("#egBanner"), "獎勵收合後才提示待行動者")
        b.reload()
        b.wait_for_selector("#egBar")
        check("已完賽" in b.inner_text("#egBar") and "待行動" in b.inner_text("#egBar"), "重連還原兩種行動標記")
        b.wait_for_timeout(1900)
        check(not b.locator("#egBanner").count(), "重連不重播")
        room(a, "M.splendor.endTurn(r)")
        a.wait_for_selector(".sx-rank")
        check(not a.locator("#egBar").count(), "末位行動後結算")
        close(ps)
        ps = game(2)
        a, b = ps
        room(a, """ms.order = ids; ms.turn = ids[1]; ms.k = 1;
            ms.P[ids[1]].cards = [0,1,2].map(i => ({id:'test'+i,c:'w',pt:4}));
            ms.nobles = [{id:'n0',n:'珍珠夫人',need:{w:3}}];""")
        b.wait_for_selector("#egBar")
        room(a, "M.splendor.endTurn(r)")
        b.wait_for_selector(".sx-ann", timeout=4000)
        check(not b.locator(".sx-rank").count(), "末位直接達標仍保留獎勵畫面")
        b.wait_for_selector(".sx-rank", timeout=9000)
        close(ps)

    if sec("flow"):
        for tag, sz in (("手機", (390, 664)), ("電腦", (1280, 720))):
            ps = game(2, 1, size=sz); a, b = ps; put(a, BASIC, bank=[4, 3, 5, 4, 0, 4])
            check(txt(a, ".sx-turn strong") == "輪到你" and txt(b, ".sx-turn strong") == "輪到 全零", tag + "：看得到輪到誰")
            check(a.locator(".sx-mk .sx-cd.sx-can").count() >= 1 and ("可購買 %d 張" % room(a, "const v = M.splendor.view(r, ids[0]); return Object.keys(v.canBuy).length;")) in txt(a, ".sx-cb"), tag + "：買得起的卡片有金框，張數和遊戲資料一致")
            b.click("#sxg-w"); check(until(lambda: "尚未輪到你" in b.inner_text("body")) and not b.locator(".sx-picking").count(), tag + "：還沒輪到就點寶石，說明原因")
            # 拿寶石
            a.click("#sxb-take"); check(until(lambda: a.locator(".sx-cnt").count() == 1) and "選擇 3 種不同顏色" in txt(a, ".sx-msg"), tag + "：按「拿寶石」開始")
            a.click("#sxg-y"); check("黃金只能透過保留" in txt(a, ".sx-msg"), tag + "：點黃金，說明只能靠保留拿到")
            a.click("#sxg-k"); check("黑瑪瑙已取完" in txt(a, ".sx-msg"), tag + "：點拿完的顏色，說明原因")
            a.click("#sxg-u"); a.click("#sxg-u"); check("須有 4 個以上才能取得 2 個同色寶石" in txt(a, ".sx-msg") and "1/" in txt(a, ".sx-cnt"), tag + "：不到 4 個的那一堆，不能拿 2 個一樣的")
            a.click("#sxb-re"); a.click("#sxg-g"); a.click("#sxg-g"); check("2/2" in txt(a, ".sx-cnt") and a.locator("#sxb-go:not([disabled])").count() == 1, tag + "：同一種點兩次，拿 2 個")
            a.click("#sxg-w"); check("已選擇 2 個同色寶石" in txt(a, ".sx-msg"), tag + "：拿 2 個一樣的之後，不能再選別的")
            a.click("#sxg-g"); check("0/" in txt(a, ".sx-cnt"), tag + "：點已選的可以取消")
            for c in "wug": a.click("#sxg-" + c)
            check("3/3" in txt(a, ".sx-cnt") and txt(a, ".sx-hold").replace(" ", "") == "持有69／10", tag + "：顯示持有 6 → 9／10"); shot(a, tag + "_拿寶石")
            a.click("#sxg-r"); check("已選滿 3 個" in txt(a, ".sx-msg"), tag + "：選滿之後再點，說明原因")
            a.click("#sxb-go"); check(until(lambda: room(a, "return JSON.stringify(P.tok);") == '{"w":2,"u":3,"g":1,"r":1,"k":1,"y":1}') and until(lambda: "取得 鑽石、藍寶石、祖母綠" in txt(b, ".sx-ev")), tag + "：拿到寶石，別人看得到剛剛發生的事")
            check(until(lambda: txt(b, ".sx-turn strong") == "輪到你"), tag + "：換下一位")
            # 別人的回合
            put(a, BASIC, turn=2); room(a, "r.setTimer(900000, 'p_bot');"); check(until(lambda: "思考中" in txt(a, ".sx-turn") and not a.locator("[data-sx-end]").count()), tag + "：電腦玩家只寫思考中，不倒數"); check("🤖" not in a.inner_text(".sx-app") and a.locator(".sx-me, #sx-me").count() >= 1, tag + "：沒有機器人符號，我的資源照常顯示"); shot(a, tag + "_電腦思考中")
            # 選卡片：買得起
            put(a, BASIC); cid = room(a, "return ms.row[2][1].id;"); a.click("#sxc-" + cid); check(until(lambda: a.locator("#sxq-card").count() == 1), tag + "：點卡片打開浮層")
            want = room(a, "const p = M.splendor.payFor(P, ms.row[2][1]); return Object.keys(p).filter(c => p[c]).map(c => p[c]).join();")
            check(a.evaluate("[...document.querySelectorAll('#sxq-card .sx-pay .sx-chip .sx-n')].map(e => e.textContent).join()") == want, tag + "：要付的寶石和規則算的一樣（%s）" % want); shot(a, tag + "_買得起")
            a.click("#sxb-buy"); check(until(lambda: room(a, "return P.cards.some(c => c.id === '%s');" % cid)) and not a.locator(".sx-layer").count(), tag + "：買下卡片")
            # 買不起：差幾個要算進黃金
            put(a, BASIC); cid = room(a, "return ms.row[3][1].id;"); a.click("#sxc-" + cid); left = room(a, "return M.splendor.lack(P, ms.row[3][1]).total;")
            check(until(lambda: "還差 %d 個寶石" % left in a.inner_text(".sx-lack")) and "你的黃金可補 1 個" in a.inner_text(".sx-lack") and a.locator("#sxb-buy[disabled]").count() == 1, tag + "：買不起，寫出還差 %d 個（黃金已經算進去）" % left); shot(a, tag + "_買不起")
            a.click("#sxb-rsv"); check(until(lambda: room(a, "return P.res.length;") == 2 and room(a, "return P.tok.y;") == 2), tag + "：保留卡片並拿 1 個黃金")
            # 牌堆
            put(a, BASIC); a.click("#sxd-3"); check(until(lambda: a.locator("#sxq-deck").count() == 1), tag + "：點牌堆打開浮層"); a.click("#sxb-rsv"); check(until(lambda: room(a, "return P.res.length === 2 && P.res[1].blind === true;")), tag + "：保留牌堆最上面一張")
            hid = room(a, "return P.res[1].id;"); b.click("#sxb-riv" if tag == "手機" else "#sxr-0"); check(until(lambda: b.locator("#sxq-riv .sx-rc .sx-dk").count() >= 1) and hid not in b.evaluate("JSON.stringify(MK_UI.S().party.players)"), tag + "：別人從牌堆保留的卡只看得到牌背，資料也沒有內容"); shot(b, tag + "_其他玩家"); b.click("#sxdx")
            put(a, FULL); a.click("#sxd-3"); check(until(lambda: "已滿 3 張" in a.inner_text("#sxq-deck")) and a.locator("#sxb-rsv[disabled]").count() == 1, tag + "：保留滿 3 張，按鈕變灰並說明"); a.click("#sxdx")
            # 查看保留
            a.click("#sxb-res"); check(until(lambda: a.locator("#sxq-res .sx-rs1").count() == 3), tag + "：查看自己保留的 3 張"); shot(a, tag + "_查看保留"); v = a.locator("#sxq-res .sx-rs1 .sx-bt:not([disabled])").first; vid = v.get_attribute("data-v"); v.click(); check(until(lambda: room(a, "return P.cards.some(c => c.id === '%s') && P.res.length === 2;" % vid)), tag + "：從保留買下")
            # 還寶石
            put(a, dict(BASIC, tok=[[3, 3, 2, 1, 2, 1]] + BASIC["tok"][1:]), step="discard"); check(until(lambda: "寶石超過 10 個" in a.inner_text(".sx-app") and "還差 2 個" in txt(a, ".sx-msg")), tag + "：超過 10 個，寫明還差幾個")
            a.click("#sxb-w"); check("還差 1 個" in txt(a, ".sx-msg") and a.locator("#sxb-go[disabled]").count() == 1, tag + "：選了 1 個，還差 1 個"); shot(a, tag + "_還寶石"); a.click("#sxb-y"); a.click("#sxb-u"); check("已選滿" in txt(a, ".sx-msg"), tag + "：選滿之後再點，說明原因")
            a.click("#sxb-go"); check(until(lambda: room(a, "return JSON.stringify(P.tok);") == '{"w":2,"u":3,"g":2,"r":1,"k":2,"y":0}'), tag + "：還回去的是選的那兩個")
            # 貴族來訪、最後一輪
            put(a, dict(BASIC, own=[[4, 4, 0, 0, 0]] + BASIC["own"][1:], tok=[[0] * 6] + BASIC["tok"][1:]), bank=[4, 3, 5, 4, 3, 4]); check("條件達成" in txt(a, "#sxn-n0 .sx-lk") or "達成" in txt(a, "#sxn-n0 .sx-lk"), tag + "：條件湊齊的貴族寫達成")
            for c in "wug": a.click("#sxg-" + c)
            a.click("#sxb-go"); check(until(lambda: "珍珠夫人來訪" in a.inner_text(".sx-ann")) and until(lambda: "珍珠夫人來訪" in b.inner_text(".sx-ann")), tag + "：貴族來訪，兩邊都看得到"); shot(a, tag + "_貴族來訪")
            put(a, BASIC, bank=[4, 3, 5, 4, 3, 4]); time.sleep(3.6); room(a, "for (let i = 0; i < 3; i++) P.cards.push(...ms.deck[3].splice(0, 1)); P.cards.forEach(c => { if (c.lv === 3) c.pt = 5; }); P.tok = { w: 0, u: 0, g: 0, r: 0, k: 0, y: 0 };")
            for c in "wug": a.click("#sxg-" + c)
            a.click("#sxb-go"); check(until(lambda: "最後一輪" in a.inner_text("#egBanner")) and a.locator(".sx-fin").count() == 1, tag + "：有人到 15 分，提醒最後一輪"); shot(a, tag + "_最後一輪")
            room(a, "M.splendor.endGame(r);"); check(until(lambda: a.locator(".sx-rank li").count() == 3 and b.locator(".sx-rank li").count() == 3), tag + "：最後排名"); check(a.locator("#sxe-again").count() == 1 and b.locator("#sxe-again").count() == 0 and "等待房主選擇" in b.inner_text(".sx-end"), tag + "：只有房主有再玩一次"); shot(a, tag + "_排名")
            face = lambda p: p.evaluate("(() => { const o = {}; document.querySelectorAll('.sx-rank li').forEach(l => { o[l.querySelector('.sx-nm').textContent] = l.querySelector('.sxav img').getAttribute('src').split('?')[0]; }); return JSON.stringify(o, Object.keys(o).sort()); })()")
            f1 = face(a); check(f1 == face(b) and len(set(json.loads(f1).values())) == 3, tag + "：大家看到的頭像一樣，同一局不重複")
            a.click("#sxe-again"); check(until(lambda: a.locator(".sx-tbl").count() == 1 and b.locator(".sx-tbl").count() == 1, 9000), tag + "：再玩一次，回到牌桌")
            room(a, "M.splendor.endGame(r);"); until(lambda: a.locator(".sx-rank li").count() == 3); f2 = json.loads(face(a)); f1 = json.loads(f1); check(all(f1[n] == f2[n] for n in ("全零", "莉安")), tag + "：再玩一次，頭像還是同一張"); close(ps)

    if sec("info"):
        ps = game(2, 2); a, b = ps; put(a, BASIC)
        a.click("#sxb-menu"); check(until(lambda: all(x in a.inner_text("#sxq-menu") for x in ("房號", "遊戲規則", "音量", "對局紀錄", "電腦思考時間", "結束本局", "離開房間"))), "選單：該有的都在（房主）"); shot(a, "選單")
        b.click("#sxb-menu"); check(until(lambda: "離開房間" in b.inner_text("#sxq-menu")) and "結束本局" not in b.inner_text("#sxq-menu"), "選單：不是房主就沒有結束這一局"); b.click("#sxdx")
        for k, w in (("rules", "遊戲流程"), ("vol", "測試聲音"), ("log", "")): a.click("#sxm-" + k); check(until(lambda: a.locator("#sxq-" + k).count() == 1 and w in a.inner_text("#sxq-" + k)), "選單：打開" + {"rules": "規則", "vol": "音量", "log": "對局紀錄"}[k]); a.click("#sxdx"); a.click("#sxb-menu")
        a.click("[data-a=setPace][data-v=slow]"); check(until(lambda: room(a, "return r.settings.botPace;") == "slow"), "選單：可以改電腦思考時間"); a.click("#sxdx")
        a.click("#sxn-n5"); check(until(lambda: "王室收藏家" in a.inner_text("#sxq-noble") and "獲得 3 分" in a.inner_text("#sxq-noble")), "點貴族看說明和還差幾張"); a.click("#sxdx")
        lack = a.evaluate("[...document.querySelectorAll('.sx-nb .sx-lk .sx-n')].map(e => e.textContent).join()"); want = room(a, "const b = M.splendor.bonus(P); return ms.nobles.map(n => Object.keys(n.need).reduce((s, c) => s + Math.max(0, n.need[c] - b[c]), 0)).join();"); check(lack == want, "貴族的「差幾張」用我的折扣計算（%s）" % want)
        cost = a.evaluate("[...document.querySelectorAll('.sx-mk button.sx-cd')].map(e => e.id.slice(4) + ':' + [...e.querySelectorAll('.sx-co .sx-n')].map(n => n.textContent).join('')).join()"); want = room(a, "return [3, 2, 1].flatMap(l => ms.row[l]).map(c => c.id + ':' + 'wugrk'.split('').filter(k => c.cost[k]).map(k => c.cost[k]).join('')).join();"); check(cost == want, "十二張卡片的花費和遊戲資料一致")
        sc = a.evaluate("[0, 1, 2].map(r => [...document.querySelectorAll('.sx-mk button.sx-cd .sx-si')].slice(r * 4, r * 4 + 4).map(i => i.getAttribute('src').split('?')[0]))"); check(all(r[i] != r[i + 1] for r in sc for i in range(3)), "相鄰的卡片場景不一樣")
        b.goto(BASE); check(until(lambda: b.locator(".sx-tbl").count() == 1), "重新整理之後回到牌桌")
        a.click("#sxb-menu"); a.click("#sxm-abort"); a.click("[data-a=abortYes]"); check(until(lambda: a.locator(".lobby-code").count() == 1 and not a.evaluate("document.body.classList.contains('spx-on')")), "結束這一局，回等待室，樣式也收乾淨"); close(ps)

    if sec("a11y"):
        ps = game(2, 1, size=(1280, 720)); a, b = ps; put(a, BASIC, bank=[4, 4, 4, 4, 4, 4]); cid = room(a, "return ms.row[1][0].id;")
        a.focus("#sxc-" + cid); a.keyboard.press("Enter"); check(until(lambda: a.evaluate("document.activeElement.id") == "sxdt"), "鍵盤打開卡片，焦點移到浮層")
        for _ in range(8): a.keyboard.press("Tab")
        check(a.evaluate("!!document.activeElement.closest('.sx-dlg')"), "Tab 留在浮層裡"); a.keyboard.press("Escape"); check(until(lambda: not a.locator(".sx-layer").count() and a.evaluate("document.activeElement.id") == "sxc-" + cid), "Esc 關閉，焦點回到原本的卡片")
        a.evaluate("window.__fx = 0; new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.classList && n.classList.contains('sx-fx')) window.__fx++; }))).observe(document.body, { childList: true })")
        for c in "wug": a.click("#sxg-" + c)
        a.click("#sxb-go"); check(until(lambda: a.evaluate("window.__fx") == 1), "寶石飛到我的資源"); check(until(lambda: not a.locator(".sx-fx").count(), 3000), "動畫結束後清掉"); close(ps)
        ps = game(2, 1, reduced_motion="reduce"); a, b = ps; put(a, BASIC, bank=[4, 4, 4, 4, 4, 4]); a.evaluate("window.__fx = 0; new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.classList && n.classList.contains('sx-fx')) window.__fx++; }))).observe(document.body, { childList: true })")
        for c in "wug": a.click("#sxg-" + c)
        a.click("#sxb-go"); until(lambda: txt(a, ".sx-turn strong") != "輪到你"); time.sleep(.5); check(a.evaluate("window.__fx") == 0, "系統設定減少動態效果：沒有飛行動畫"); close(ps)
        # 共用樣式不能滲進來，這款的樣式也不能影響別人
        ps = game(1, 1); a = ps[0]; put(a, dict(BASIC, turn=0)); leak = a.evaluate("""() => { const els = [...document.querySelectorAll('.spx, .spx *')], out = []; const walk = rs => { for (const r of rs) { if (r.type === 4) { if (matchMedia(r.conditionText).matches) walk(r.cssRules); continue; } if (!r.selectorText || /spx/.test(r.selectorText) || !/\\./.test(r.selectorText)) continue; r.selectorText.split(',').forEach(t => { if (!/\\./.test(t)) return; try { if (els.some(e => e.matches(t.replace(/::?(before|after)/g, '')))) out.push(t.trim()); } catch (e) {} }); } }; for (const s of document.styleSheets) walk(s.cssRules); return out; }"""); check(not leak, "網站其他樣式沒有滲進這款遊戲" + (str(leak[:4]) if leak else ""))
        open_css = a.evaluate("""() => { const bad = []; const walk = rs => { for (const r of rs) { if (r.type === 4) { walk(r.cssRules); continue; } if (r.selectorText && /sx-|sxav|sxrs/.test(r.selectorText)) r.selectorText.split(',').forEach(t => { if (!/^\\s*(\\.spx|body\\.spx-on|\\.update-bar \\+ \\.spx)/.test(t)) bad.push(t); }); } }; for (const s of document.styleSheets) walk(s.cssRules); return bad; }"""); check(not open_css, "這款的樣式都限制在 .spx 裡"); close(ps)

    if sec("size"):
        for n in (2, 3, 4):
            ps = game(min(n, 3), n - min(n, 3), names=LONG); a = ps[0]
            for nm, st in (("一般", BASIC), ("滿載", FULL)):
                put(a, st)
                for s in SIZES:
                    size(a, s); bad = a.evaluate(MEASURE); check(not bad, "%d 個座位・%s・%d×%d 輪到我" % (n, nm, *s) + ("：" + "；".join(bad[:4]) if bad else ""))
            if n == 4:
                for s in SIZES:
                    size(a, s); put(a, BASIC)
                    def see(label):
                        a.wait_for_timeout(320); bad = a.evaluate(MEASURE); check(not bad, "%d×%d %s" % (*s, label) + ("：" + "；".join(bad[:4]) if bad else ""))
                    a.click("#sxg-w"); see("拿寶石"); a.keyboard.press("Escape")
                    a.click("#sxc-" + room(a, "return ms.row[3][1].id;")); see("買不起的卡片"); a.keyboard.press("Escape"); a.click("#sxb-res"); see("查看保留"); a.keyboard.press("Escape"); a.click("#sxb-menu"); see("選單"); a.keyboard.press("Escape")
                    a.click("#sxn-n5"); see("貴族"); a.keyboard.press("Escape"); a.click("#sxb-riv" if a.locator("#sxb-riv").count() else "#sxr-2"); see("其他玩家"); a.keyboard.press("Escape")
                    put(a, FULL, turn=1); see("別人的回合"); put(a, dict(FULL, tok=[[3, 3, 3, 3, 0, 1]] + FULL["tok"][1:]), step="discard"); see("還寶石"); put(a, FULL); a.click("#sxb-res"); see("保留 3 張"); a.keyboard.press("Escape")
                room(a, "M.splendor.endGame(r);")
                for s in SIZES: size(a, s); bad = [x for x in a.evaluate(MEASURE) if not x.startswith("捲動") or s[0] >= 1000 or s == (390, 664)]; check(not bad, "%d×%d 排名" % s + ("：" + "；".join(bad[:4]) if bad else ""))
            close(ps)
    br.close()

check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過"); sys.exit(1 if fails else 0)
