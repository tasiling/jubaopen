"""玩家自己上傳頭像（只有伺服器版有）：選照片、調整、進房間、換掉、刪除，再進每一款遊戲看照片有沒有顯示。
先照 README「伺服器版」啟動 test/serve.mjs，再執行：python3 test/e2e_photo.py [截圖資料夾]（需要 Pillow）"""
import io, os, sys, time, tempfile, pathlib
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
import hall
BASE = os.environ.get("BASE", "http://localhost:8820"); SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""; errs, fails, n_ok = [], [], [0]
T = pathlib.Path(tempfile.mkdtemp())
def check(c, label):
    if c: n_ok[0] += 1
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def until(fn, ms=9000):
    t = time.time()
    while time.time() - t < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(.1)
    return False
# 測試照片：四個角四種顏色，看得出裁切和方向對不對
def photo(name, w=1600, h=2000, face="#f2c9a0", **k):
    i = Image.new("RGB", (w, h), "#777"); d = ImageDraw.Draw(i)
    for x, y, c in ((0, 0, "#d02020"), (1, 0, "#20a040"), (0, 1, "#2040d0"), (1, 1, "#e0c020")): d.rectangle((x * w // 2, y * h // 2, (x + 1) * w // 2, (y + 1) * h // 2), fill=c)
    m = min(w, h); d.ellipse((w // 2 - m // 4, h // 2 - m // 4, w // 2 + m // 4, h // 2 + m // 4), fill=face); rot = k.pop("rot", 0)
    if rot: ex = Image.Exif(); ex[274] = 6; i = i.rotate(90, expand=True); k["exif"] = ex # 相機橫著存、用方向資訊標示要轉正
    i.save(T / name, **k); return str(T / name)
UP, SIDE, WIDE, PNG = photo("up.jpg"), photo("side.jpg", face="#a06040", rot=1), photo("wide.jpg", 2400, 1200, face="#ffffff"), photo("p.png", 700, 700, face="#303030")
Image.new("RGB", (20, 20)).save(T / "tiny.png"); (T / "bad.jpg").write_bytes(b"nope" * 200)
PIX = """async a => { const i = new Image(); i.src = MK_PHOTO.url(a); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 240; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const at = (p, q) => { const d = x.getImageData(p, q, 1, 1).data, m = Math.max(d[0], d[1], d[2]); return d[0] > 180 && d[1] > 150 ? 'Y' : d[0] === m ? 'R' : d[1] === m ? 'G' : 'B'; }; return [i.naturalWidth + 'x' + i.naturalHeight, at(8, 8) + at(231, 8) + at(8, 231) + at(231, 231)]; }"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page(size=(390, 844)):
        m = size[0] < 1000; p = br.new_context(viewport={"width": size[0], "height": size[1]}, has_touch=m, is_mobile=m).new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda x: errs.append("console: " + x.text) if x.type == "error" and "Failed to load resource" not in x.text else None); p.goto(BASE); p.wait_for_selector(".hl-home"); return p
    def mine(p):
        if not p.locator(".hl-pick").count(): p.click(".hl-chg" if p.locator(".hl-home").count() else ".list-pl.me"); p.wait_for_selector(".hl-pick")
        p.click('.hl-chips [data-v=mine]')
    def pick(p, f, sel=".hl-up"):
        with p.expect_file_chooser() as fc: p.click(sel)
        fc.value.set_files(f)
    def add(p, f, turns=0):
        mine(p); pick(p, f); p.wait_for_selector(".hl-photo"); p.wait_for_timeout(150)
        for _ in range(turns): p.click("[data-p=turn]")
        p.click("[data-p=ok]"); p.wait_for_selector(".hl-photo", state="detached"); return p.evaluate("JSON.parse(localStorage.mk_pics)[0].a")
    av = lambda p, nm: p.evaluate("n => (MK_UI.S().players.find(x => x.name === n) || {}).av", nm)
    seen = lambda p, code: p.evaluate("c => { const l = [...document.querySelectorAll('img')].filter(i => i.src.includes('/hall/av/u/') && i.src.includes(c)); return l.length > 0 && l.every(i => i.complete && i.naturalWidth === 240); }", code)

    # ── 首頁：選照片、調整 ──
    a = page(); a.click(".hl-chg"); chips = [x.inner_text().strip() for x in a.locator(".hl-chips button").all()]
    check(chips[:2] == ["全部", "我的照片"] and a.locator(".hl-avs [data-a='hl.avSel']").count() == 97, "選頭像：多了「我的照片」，原本 97 個頭像都在"); check(a.locator(".hl-up").count() == 1, "「全部」裡也有上傳照片")
    mine(a); check(a.locator(".hl-avs [data-a='hl.avSel']").count() == 0 and "只有同一間房的人看得到" in a.inner_text(".hl-note"), "我的照片：還沒有照片時，有上傳的按鈕和說明")
    pick(a, str(T / "bad.jpg")); check(until(lambda: "無法打開這個檔案" in a.inner_text("#toast")), "不是照片的檔案：說明原因"); check(a.locator(".hl-photo").count() == 0, "不會打開調整畫面")
    pick(a, str(T / "tiny.png")); check(until(lambda: "太小" in a.inner_text("#toast")), "太小的圖：請他換一張")
    pick(a, SIDE); a.wait_for_selector(".hl-photo"); check(a.evaluate("document.activeElement.className") == "hl-stage", "打開調整照片，焦點在照片上")
    a.click("[data-p=x]"); check(a.locator(".hl-photo").count() == 0 and a.locator(".hl-pick").count() == 1 and a.evaluate("!localStorage.mk_pics"), "按取消：回到選頭像，沒有留下照片")
    s1 = add(a, SIDE); check(a.evaluate(PIX, s1) == ["240x240", "RGBY"], "手機直拍的照片：自動轉正，裁成 240×240 %s" % a.evaluate(PIX, s1))
    check(a.locator(".hl-pick").count() == 0 and a.evaluate("localStorage.mk_av") == s1 and a.locator(".hl-mine .f").get_attribute("src").startswith("blob:"), "按「使用這張照片」：馬上換成頭像，首頁看得到")
    check(b"TestPhone" not in a.evaluate("atob(JSON.parse(localStorage.mk_pics)[0].d.split(',')[1])").encode("latin-1") and b"Exif" not in a.evaluate("atob(JSON.parse(localStorage.mk_pics)[0].d.split(',')[1])").encode("latin-1"), "存下來的小圖沒有原本照片的拍攝資料")
    s2 = add(a, WIDE, 1); check(a.evaluate(PIX, s2)[1] == "BRYG", "旋轉一次：向右轉九十度 %s" % a.evaluate(PIX, s2)[1])
    # 拖曳、兩指縮放、滑桿、換一張
    mine(a); pick(a, UP); a.wait_for_selector(".hl-photo"); a.wait_for_timeout(150); cd = a.context.new_cdp_session(a); b0 = a.locator(".hl-stage").bounding_box(); cx, cy = b0["x"] + b0["width"] / 2, b0["y"] + b0["height"] / 2
    z = lambda: int(a.locator(".hl-photo input[type=range]").input_value())
    def touch(frames):
        for i, f in enumerate(frames): cd.send("Input.dispatchTouchEvent", {"type": "touchStart" if i == 0 else "touchMove", "touchPoints": [{"x": x, "y": y, "id": k} for k, (x, y) in enumerate(f)]}); a.wait_for_timeout(16)
        cd.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); a.wait_for_timeout(60)
    touch([[(cx - 30 - k * 6, cy), (cx + 30 + k * 6, cy)] for k in range(10)]); z1 = z(); check(z1 > 200, "兩指張開：照片放大（%d）" % z1); check(a.evaluate("[innerWidth === Math.round(visualViewport.width), scrollY]") == [True, 0], "兩指縮放只動照片，網頁本身不會跟著放大")
    touch([[(cx - 100 + k * 7, cy), (cx + 100 - k * 7, cy)] for k in range(10)]); check(z() < z1, "兩指靠攏：照片縮小")
    a.locator(".hl-photo input[type=range]").evaluate("e => { e.value = 600; e.dispatchEvent(new Event('input', { bubbles: true })); }"); check(abs(z() - 600) <= 2, "滑桿調整大小")
    touch([[(cx + k * 14, cy + k * 14)] for k in range(20)]); touch([[(cx + k * 14, cy + k * 14)] for k in range(20)]); a.click("[data-p=ok]"); a.wait_for_selector(".hl-photo", state="detached"); s3 = a.evaluate("localStorage.mk_av"); check(a.evaluate(PIX, s3)[1] == "RRRR", "往右下拖到底：停在照片的左上角，不會拖出空白 %s" % a.evaluate(PIX, s3)[1])
    mine(a); pick(a, UP); a.wait_for_selector(".hl-photo"); pick(a, PNG, "[data-p=again]"); a.wait_for_timeout(400); a.click("[data-p=ok]"); a.wait_for_selector(".hl-photo", state="detached"); s4 = a.evaluate("localStorage.mk_av"); check(s4 not in (s1, s2, s3), "換一張：用的是後來選的那張")
    mine(a); check(a.locator(".hl-avs [data-a='hl.avSel']").count() == 4 and a.locator(".hl-avs .on").count() == 1, "我的照片：四張都留著，用過的可以直接再選")
    # 刪除
    check(a.locator("[data-a='hl.avDel']").inner_text().strip() == "刪除", "選到自己的照片：有刪除按鈕"); a.click("[data-a='hl.avDel']"); check("確定刪除" in a.inner_text("[data-a='hl.avDel']") and a.locator(".hl-avs [data-a='hl.avSel']").count() == 4, "刪除要再按一次確定")
    a.click(".hl-avs [data-v=%s]" % s4); check("確定" not in a.inner_text("[data-a='hl.avDel']"), "按別的地方：取消刪除"); a.click("[data-a='hl.avDel']"); a.click("[data-a='hl.avDel']"); check(a.locator(".hl-avs [data-a='hl.avSel']").count() == 3 and s4 not in a.evaluate("localStorage.mk_pics"), "刪除後，照片從這台裝置拿掉")
    a.click(".hl-avs [data-v=%s]" % s1); a.click("[data-a='hl.avUse']"); a.reload(); a.wait_for_selector(".hl-home"); check(a.evaluate("localStorage.mk_av") == s1 and until(lambda: a.evaluate("document.querySelector('.hl-mine .f').naturalWidth") == 240), "重新整理後，頭像還是那張照片")

    # ── 房間 ──
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code"); code = a.inner_text(".lobby-code").strip(); check(until(lambda: av(a, "全零") == s1 and seen(a, s1)), "帶著照片開房間")
    b = page((1280, 800)); t1 = add(b, UP); b.fill("#name", "弟弟"); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code"); check(until(lambda: seen(a, t1) and seen(b, t1) and seen(b, s1)), "弟弟帶著照片加入，兩個人都看得到對方的照片")
    c = page(); c.fill("#name", "妹妹"); c.fill("#room", code); c.click("[data-a=join]"); c.wait_for_selector(".lobby-code"); check(until(lambda: seen(c, s1) and seen(c, t1)), "後來加入的人也看得到大家的照片")
    d = page(); same = add(d, UP); d.fill("#name", "表弟"); d.fill("#room", code); d.click("[data-a=join]"); d.wait_for_selector(".lobby-code"); check(same == t1 and until(lambda: av(d, "表弟") and not av(d, "表弟").startswith("up-")), "和別人用同一張照片：先給內建頭像")
    d2 = add(d, WIDE); check(until(lambda: av(a, "表弟") == d2 and seen(a, d2)), "在房間裡上傳照片：馬上換上，大家看得到")
    c2 = add(c, PNG); check(until(lambda: av(a, "妹妹") == c2 and all(seen(p, c2) for p in (a, b, c, d))), "四個人都用照片，每支裝置都看得到")
    b.reload(); b.wait_for_selector(".lobby-code"); check(until(lambda: av(b, "弟弟") == t1 and seen(b, t1)), "重新整理：照片不變")
    a.click('.list-pl[data-id="%s"]' % a.evaluate("MK_UI.S().players.find(x => x.name === '表弟').id")); check(a.locator("[data-a='hl.avReset']").count() == 1, "房主點有照片的人：可以換成內建頭像"); a.click("[data-a='hl.avReset']"); check(until(lambda: not av(d, "表弟").startswith("up-") and "內建頭像" in d.inner_text("#toast")), "房主換掉後，本人會收到說明")
    mine(d); d.click(".hl-avs [data-v=%s]" % d2); d.click("[data-a='hl.avUse']"); check(until(lambda: av(a, "表弟") == d2 and seen(a, d2)), "選以前上傳過的照片：可以再用")
    b.click('.list-pl.me'); b.wait_for_selector(".hl-pick"); b.click(".hl-pick > .hl-x")
    # 遊戲開始時，正在調整照片的人不會被擋住
    mine(c); pick(c, UP); c.wait_for_selector(".hl-photo"); a.click("[data-a=lobbyTab][data-v=cards]"); a.click("[data-a=pickGame][data-v=uno]"); until(lambda: a.evaluate("MK_UI.S().mode") == "uno"); a.click("[data-a=start]"); check(until(lambda: c.evaluate("MK_UI.S().status") != "lobby" and c.locator(".hl-photo").count() == 0), "調整到一半遊戲開始：調整畫面自動關掉")
    # ── 每一款遊戲：每個人的照片都要載得到；畫面上有頭像的，四個人都是自己的照片 ──
    ps, want = (a, b, c, d), {}
    def over():
        a.evaluate("() => MK_UI.post({ t: 'abort' })"); return until(lambda: a.evaluate("MK_UI.S().status") == "lobby", 6000)
    check(a.evaluate("typeof MK_UI.post") == "function", "測試：可以送出動作"); until(lambda: a.evaluate("MK_UI.S().status") == "playing" or a.evaluate("() => { MK_UI.post({ t: 'introReady' }); return false; }")); ok = over(); check(ok, "結束後回到房間"); codes = [av(a, x) for x in ("全零", "弟弟", "妹妹", "表弟")]; check(all(x.startswith("up-") for x in codes), "玩完一局回到房間，四個人的照片都還在 %s" % codes)
    modes = a.evaluate("() => [...document.querySelectorAll('.hl-cats [data-v]')].map(b => b.dataset.v)"); names = {}
    for g in modes:
        a.click("[data-a=lobbyTab][data-v=%s]" % g); names.update({x.get_attribute("data-v"): x.locator("b").inner_text() for x in a.locator("[data-a=pickGame]").all()})
    check(len(names) == 48, "遊戲櫃：%d 款" % len(names)); bare = []
    STAT = "l => { const im = [...document.querySelectorAll('img')].filter(i => /hall\\/av\\/u\\//.test(i.getAttribute('src'))); return { bad: im.filter(i => !(i.complete && i.naturalWidth === 240)).length, who: l.filter(c => im.some(i => i.getAttribute('src').includes(c))).length, vis: im.filter(i => i.getClientRects().length).length }; }"
    for m, nm in names.items():
        a.evaluate("m => MK_UI.post({ t: 'settings', mode: m })", m)
        if not until(lambda: a.evaluate("MK_UI.S().mode") == m, 4000): check(False, nm + "：換不過去"); continue
        a.wait_for_timeout(120); a.evaluate("() => MK_UI.post({ t: 'start' })")
        if not until(lambda: a.evaluate("MK_UI.S().status") != "lobby", 12000): check(False, "%s：沒有開始（%s）" % (nm, a.inner_text("#toast"))); continue
        t = time.time()
        while time.time() - t < 20 and a.evaluate("MK_UI.S().status") == "intro":
            for p in ps: p.evaluate("() => { const S = MK_UI.S(); if (S.status === 'intro') MK_UI.post({ t: 'introReady' }); }")
            time.sleep(.35)
        until(lambda: all(p.evaluate(STAT, codes)["bad"] == 0 for p in ps) and any(p.evaluate(STAT, codes)["who"] >= 1 for p in ps), 5000); st = [p.evaluate(STAT, codes) for p in ps]
        broken = [p.evaluate("() => [...document.querySelectorAll('img')].filter(i => i.complete && !i.naturalWidth && i.getAttribute('src') && i.getClientRects().length).map(i => i.getAttribute('src').slice(-60))") for p in ps]; kept = [av(b, x) for x in ("全零", "弟弟", "妹妹", "表弟")] == codes
        top = max(s["who"] for s in st)
        if not top: bare.append(nm)
        check(kept and all(s["bad"] == 0 for s in st) and not any(any("av/u" in y for y in x) for x in broken), "%s：照片都載得到，畫面上有 %d 個人的照片" % (nm, top))
        if SHOTS: [p.screenshot(path="%s/g_%s_%d.png" % (SHOTS, m, i)) for i, p in enumerate((a, b))]
        if not over(): check(False, nm + "：回不到房間"); break
    print("開始時畫面上沒有玩家頭像的遊戲：", "、".join(bare) or "沒有")
    for p in ps: p.context.close()
    br.close()
errs = [e for e in errs if "ERR_" not in e]; check(not errs, "過程中沒有程式錯誤 %s" % errs[:4])
print("%d 項通過，失敗：%s" % (n_ok[0], fails or "沒有")); sys.exit(1 if fails else 0)
