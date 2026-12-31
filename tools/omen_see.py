"""異變奇談：放一個主題的圖時，用來看圖的三個小工具（步驟見 dev/omen-build.md）。
  python3 tools/omen_see.py board 主題 圖片資料夾 輸出.jpg   定案的試畫板和收到的圖並排（地點、角色、物品、事件各兩格），看畫風像不像
  python3 tools/omen_see.py faces 主題 輸出.jpg             八位角色：框出小頭像現在切的位置，旁邊是切出來的樣子；不對就改 dev/omen-art/faces.json 再切一次
  python3 tools/omen_see.py shots 主題 輸出資料夾           在測試版（先跑 sh tools/omen_try.sh）玩一局，拍手機和電腦的畫面，另外拼成兩張總覽"""
import json, pathlib, sys
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parent.parent; ART = ROOT / "dev/omen-art"; BOARD = {"modern": "A1", "east": "B3", "west": "C1", "fancy": "D2"}
MAN = json.loads((ART / "manifest.json").read_text(encoding="utf-8"))
def grid(ims, cols, w, h, gap=12, bg="#1b1f27"):
    rows = -(-len(ims) // cols); W = Image.new("RGB", (cols * (w + gap) + gap, rows * (h + gap) + gap), bg)
    for k, im in enumerate(ims):
        im = im.convert("RGB"); r = min(w / im.width, h / im.height); im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS); W.paste(im, (gap + (k % cols) * (w + gap), gap + (k // cols) * (h + gap)))
    return W
def board(theme, src, out):
    b = Image.open(ART / "boards" / (BOARD[MAN[theme]["group"]] + ".png")).convert("RGB"); n = b.width // 2; got = []
    def cell(file, i):
        sh = next(s for s in MAN[theme]["sheets"] if s["file"] == file); f = next(pathlib.Path(src).rglob(file + ".*"), None)
        if not f: sys.exit("缺圖：" + file)
        im = Image.open(f).convert("RGB"); w, h = im.width / sh["cols"], im.height / sh["rows"]; x, y = i % sh["cols"], i // sh["cols"]; return im.crop((round(x * w), round(y * h), round((x + 1) * w), round((y + 1) * h)))
    for (x, y), a, c in (((0, 0), ("tile-1", 1), ("tile-4", 4)), ((1, 0), ("char-1", 0), ("char-2", 2)), ((0, 1), ("item-1", 4), ("item-3", 2)), ((1, 1), ("event-1", 1), ("event-3", 3))):
        got += [b.crop((x * n, y * n, (x + 1) * n, (y + 1) * n)), cell(theme + "-" + a[0], a[1]), cell(theme + "-" + c[0], c[1])]
    grid(got, 3, 460, 460).save(out, quality=88); print("左邊一欄是試畫板，右邊兩欄是收到的圖：", out)
def faces(theme, out):
    F = json.loads((ART / "faces.json").read_text(encoding="utf-8")).get(theme, {}); D = ROOT / "src/omen/img" / theme; ims = []
    for c in [c for s in MAN[theme]["sheets"] if "-char-" in s["file"] for c in s["cells"]]:
        id = c.split(".")[1]; im = Image.open(D / ("c-" + id + ".webp")).convert("RGB"); fx, fy, s = F.get(id, [0.5, 0.28, 0.54]); n = s * im.width
        x = min(max(0, fx * im.width - n / 2), im.width - n); y = min(max(0, fy * im.height - n / 2), im.height - n); d = ImageDraw.Draw(im); d.rectangle((x, y, x + n, y + n), outline="#ff3b30", width=5)
        for k in range(1, 10): d.line((im.width * k / 10, 0, im.width * k / 10, 10 if k != 5 else 24), fill="#fff", width=3); d.line((0, im.height * k / 10, 10 if k != 5 else 24, im.height * k / 10), fill="#fff", width=3)
        W = Image.new("RGB", (600, 400), "#1b1f27"); W.paste(im.resize((400, 400)), (0, 0)); W.paste(Image.open(D / ("f-" + id + ".webp")).convert("RGB").resize((176, 176)), (412, 0)); ImageDraw.Draw(W).text((416, 190), "%s  %s" % (id, "" if id in F else "(default)"), fill="#fff"); ims.append(W)
    grid(ims, 2, 600, 400).save(out, quality=88); print("每一位：左邊是整張和切的位置（邊上的刻度是一成一格），右邊是小頭像：", out)
def shots(theme, out):
    sys.path.insert(0, str(ROOT / "test")); from playwright.sync_api import sync_playwright; import hall
    O = pathlib.Path(out); O.mkdir(parents=True, exist_ok=True); FAST = "window.MK_TEST_ROOM(r => { if (r.timerKind === 'p_bot') { r.clearTimer(); r.setTimer(20, 'p_bot'); } return true; })"
    TO = """() => window.MK_TEST_ROOM((r, M) => { const g = r.ms.g, OM = window.MK_OMEN, me = r.players[0].id; let n = 0; const who = () => g.pending ? g.pending.pid : g.order[g.turn], one = () => { const w = who(); OM.apply(g, w, OM.bot(g, w) || { a: 'end' }); };
      while (g.phase === 'explore' && n++ < 4000) one(); n = 0; while (g.phase === 'haunt' && n++ < 400 && !(who() === me && !g.pending && g.P[me].alive && g.hr >= 2)) one(); r.clearTimer(); if (g.phase !== 'over') r.setTimer(600000, 'p_turn'); return 1; })"""
    END = """() => window.MK_TEST_ROOM((r, M) => { const g = r.ms.g, OM = window.MK_OMEN; let n = 0; while (g.phase !== 'over' && n++ < 6000) { const w = g.pending ? g.pending.pid : g.order[g.turn]; OM.apply(g, w, OM.bot(g, w) || { a: 'end' }); } M.omen.finish(r); return 1; })"""
    SHOW = "([t, id]) => window.MK_TEST_ROOM((r, M) => { const g = r.ms.g, me = r.players[0].id; r.clearTimer(); g.turn = g.order.indexOf(me); g.pending = null; for (const o of [{ t: 'turn', pid: me }, { t, pid: me, id }]) { o.seq = ++g.fseq; g.feed.push(o); } r.setTimer(600000, 'p_turn'); return 1; })"
    errs = []
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        for tag, vp, dpr in (("手機", {"width": 390, "height": 844}, 2), ("電腦", {"width": 1440, "height": 900}, 1)):
            a = br.new_context(viewport=vp, device_scale_factor=dpr).new_page(); a.on("pageerror", lambda e: errs.append(str(e))); a.on("response", lambda r: r.status >= 400 and errs.append("%d %s" % (r.status, r.url))); phone = tag == "手機"; mine = []
            def shot(n, full=False): a.wait_for_timeout(900); p = O / (tag + "-" + n + ".png"); a.screenshot(path=str(p), full_page=full and phone); mine.append(p)
            def close():
                while a.locator(".omx-sheet [data-a='x.seen']").count(): a.locator(".omx-sheet [data-a='x.seen']").first.click(); a.wait_for_timeout(400)
            a.goto("http://localhost:8800/"); a.wait_for_selector("#name"); a.evaluate("localStorage.setItem('mk_lastMode','omen')"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code"); a.wait_for_function("window.MK_OMEN && MK_OMEN.packs.dream && window.MK_VIEWS && MK_VIEWS.omen", timeout=20000)
            if a.evaluate("MK_UI.S().omenTheme") != theme: a.click(f"[data-a=setOmenTheme][data-v={theme}]"); a.wait_for_function(f"MK_UI.S().omenTheme === '{theme}'")
            a.click("[data-a=setBots][data-v='3']"); a.wait_for_function("MK_UI.S().bots === 3"); a.click("[data-a=start]"); a.wait_for_selector(".omx-pr", timeout=20000)
            shot("01選角色", True); a.locator(".omx-pr:not(.taken)").nth(3).click(); a.wait_for_timeout(300); a.locator(".omx-pd").first.evaluate("e => e.scrollIntoView({ block: 'center' })"); shot("02角色介紹"); a.locator(".omx-pd [data-a='x.do']").click(); a.wait_for_selector(".omx-sheet [data-a='x.seen']", timeout=20000); shot("03開場"); a.click("[data-a='x.seen']"); shot("04探索", True)
            K = a.evaluate("(th) => { const P = MK_OMEN.packs[th], f = k => Object.keys(P[k]); return { event: [f('events')[1], f('events')[14]], item: [f('items')[2]], omen: [f('omens')[1]] }; }", theme)
            for t, ids in K.items():
                for i, id in enumerate(ids): a.evaluate(SHOW, [t, id]); a.wait_for_timeout(1500); shot("05" + {"event": "事件", "item": "物品", "omen": "關鍵物"}[t] + (str(i + 1) if len(ids) > 1 else ""))
            a.evaluate(TO); a.wait_for_timeout(900)
            if a.locator(".omx-sheet [data-a='x.seen']").count(): shot("06轉折")
            close(); shot("07對抗", True)
            a.evaluate("(() => { const t = document.querySelector('.omx-t'); if (t) t.scrollIntoView({ block: 'center' }); })()"); shot("08地圖")
            bad = a.evaluate("[...document.images].filter(i => i.complete && !i.naturalWidth && i.src).map(i => i.src)"); errs += ["圖載不到 " + b for b in bad]
            a.evaluate(END); a.wait_for_selector(".om-endpg", timeout=9000); shot("09結局", True)
            grid([Image.open(p).crop((0, 0, vp["width"] * dpr, vp["height"] * dpr)) for p in mine], 4 if phone else 3, 390 if phone else 640, 844 if phone else 400).save(O / (tag + "-總覽.jpg"), quality=86); a.context.close()
        br.close()
    print("截圖在", O, "；頁面錯誤：", errs or "沒有"); sys.exit(1 if errs else 0)
cmd = {"board": (board, 3), "faces": (faces, 2), "shots": (shots, 2)}.get(sys.argv[1] if len(sys.argv) > 1 else "")
if not cmd or len(sys.argv) != 2 + cmd[1]: sys.exit(__doc__)
cmd[0](*sys.argv[2:])
