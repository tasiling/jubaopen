"""瀏覽器整合測試：你畫我猜、傳情畫意（三人連線，真的在畫布上畫）。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist
"""
import json, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []


def check(cond, label):
    print(("✔ " if cond else "✘ ") + label)
    if not cond:
        fails.append(label)


def db(path):
    return json.loads(urllib.request.urlopen(BASE + "/" + path + ".json").read() or "null")


INK = """() => { const c = document.querySelector('.pad canvas'); if (!c) return -1;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 16) if (d[i] < 200 || d[i+1] < 200 || d[i+2] < 200) n++; return n; }"""

urllib.request.urlopen(BASE + "/_reset")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])

    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}, has_touch=False).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE)
        return p

    def setup(mode, names):
        ps = [page() for _ in names]
        a = ps[0]
        a.fill("#name", names[0]); a.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); a.click("[data-a=create]")
        a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, n in zip(ps[1:], names[1:]):
            p.fill("#name", n); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        a.wait_for_timeout(800)
        return ps, code

    def scribble(p, shape=0):
        box = p.locator(".pad canvas").bounding_box()
        x0, y0, w, h = box["x"], box["y"], box["width"], box["height"]
        p.mouse.move(x0 + w * 0.2, y0 + h * (0.3 + 0.1 * shape))
        p.mouse.down()
        for i in range(20):
            p.mouse.move(x0 + w * (0.2 + 0.03 * i), y0 + h * (0.3 + 0.1 * shape + 0.015 * i), steps=2)
            p.wait_for_timeout(15)
        p.mouse.up()

    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn():
                    return True
            except Exception:
                pass
            time.sleep(0.25)
        return False

    # ───── 你畫我猜 ─────
    ps, code = setup("draw", ("全零", "弟弟", "妹妹"))
    a = ps[0]
    check("每人畫幾次" in a.inner_text(".hl-set") and "一般詞語" in a.inner_text(".hl-set"), "你畫我猜：等待室有次數和題目來源")
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".head", timeout=8000)
    a.wait_for_timeout(600)
    dr = [p for p in ps if "輪到你畫" in p.inner_text("#app")][0]
    gs = [p for p in ps if p is not dr]
    dr.locator("[data-a=drPick]").first.click()
    dr.wait_for_selector(".pad canvas", timeout=5000)
    word = dr.inner_text(".word-card b")
    check(word not in gs[0].inner_text("#app"), "你畫我猜：猜的人看不到題目")
    scribble(dr, 0); scribble(dr, 2)
    check(wait_for(lambda: gs[0].evaluate(INK) > 50), "你畫我猜：猜的人即時看到筆畫")
    before = gs[1].evaluate(INK)
    dr.click("[data-a=padUndo]")
    check(wait_for(lambda: gs[1].evaluate(INK) < before), "你畫我猜：復原後別人那邊也少一筆")
    def set_size(p, v):
        p.evaluate("v => { const r = document.getElementById('padSizeR'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }", v)
    def settle(p):
        last = -1
        for _ in range(20):
            n = p.evaluate(INK)
            if n == last: return n
            last = n; p.wait_for_timeout(250)
        return last
    dr.click("[data-a=padColor][data-v='#e53935']")
    i0 = settle(gs[0])
    set_size(dr, 4); scribble(dr, 1); i1 = settle(gs[0])
    set_size(dr, 50); scribble(dr, 3); i2 = settle(gs[0])
    check(dr.inner_text("#padSizeV") == "50", "你畫我猜：拖滑桿調整筆刷粗細")
    check(i2 - i1 > (i1 - i0) * 4, f"你畫我猜：粗筆刷畫出來比細筆刷粗很多（細 {i1 - i0}、粗 {i2 - i1}）")
    check(dr.locator(".pad-bar").bounding_box()["y"] >= dr.locator(".pad canvas").bounding_box()["y"] + dr.locator(".pad canvas").bounding_box()["height"], "你畫我猜：工具列在畫板下面，不會擋到畫板")
    dr.click("[data-a=padTool][data-v=eraser]")
    check(dr.get_attribute("#padSizeR", "max") == "160" and dr.input_value("#padSizeR") == "40", "你畫我猜：橡皮擦有自己的粗細")
    set_size(dr, 150); scribble(dr, 3); i3 = settle(gs[0])
    check(i2 - i3 > (i2 - i1) * 0.6, f"你畫我猜：大橡皮擦一次擦掉粗線（擦掉 {i2 - i3}）")
    dr.click("[data-a=padTool][data-v=pen]")
    check(dr.input_value("#padSizeR") == "50", "你畫我猜：切回筆刷，粗細還是剛剛調的")
    scribble(dr, 4)
    dr.screenshot(path=SHOTS + "d_drawer.png", full_page=True)
    # 打字打到一半，別人送出答案、畫的人繼續畫：輸入框不能被換掉
    gs[0].click("#drGuess"); gs[0].keyboard.type("打到一半", delay=30)
    gs[0].evaluate("() => { document.getElementById('drGuess').__mark = 1; }")
    gs[1].fill("#drGuess", "別人的答案"); gs[1].press("#drGuess", "Enter")
    check(wait_for(lambda: "別人的答案" in gs[0].inner_text(".feed")), "你畫我猜：別人的答案更新到畫面上")
    scribble(dr, 6)
    gs[0].wait_for_timeout(1500)
    kept = gs[0].evaluate("() => { const el = document.getElementById('drGuess'); return [!!(el && el.__mark), document.activeElement === el, el && el.value]; }")
    check(kept[0] and kept[1] and kept[2] == "打到一半", f"你畫我猜：畫面更新時輸入框和打到一半的字都還在（{kept}）")
    gs[0].keyboard.type("繼續", delay=30)
    check(gs[0].input_value("#drGuess") == "打到一半繼續", "你畫我猜：可以接著打字")
    gs[0].fill("#drGuess", "這不是答案"); gs[0].press("#drGuess", "Enter")
    check(wait_for(lambda: "這不是答案" in gs[1].inner_text(".feed")), "你畫我猜：猜錯的答案大家看得到")
    gs[0].fill("#drGuess", word); gs[0].click("[data-a=drGuess]")
    check(wait_for(lambda: "猜對了" in dr.inner_text(".feed")), "你畫我猜：猜對後大家看到")
    gs[1].screenshot(path=SHOTS + "d_guesser.png", full_page=True)
    gs[1].fill("#drGuess", word); gs[1].click("[data-a=drGuess]")
    check(wait_for(lambda: "答案" in a.inner_text(".word-card small")), "你畫我猜：全部猜對就公布答案")
    canvas_key = [k for k in (db(f"rooms/{code}/canvas") or {}).keys()]
    check(len(canvas_key) == 1, "你畫我猜：筆畫存在資料庫裡")
    check(wait_for(lambda: "選擇一個題目" in "".join(p.inner_text("#app") for p in ps), 10000), "你畫我猜：換下一位選題目")
    check(wait_for(lambda: not (db(f"rooms/{code}/canvas") or {}), 5000), "你畫我猜：上一張畫自動從資料庫刪掉")
    for p in ps: p.close()

    # ───── 傳情畫意 ─────
    ps, code = setup("telephone", ("全零", "弟弟", "妹妹"))
    a = ps[0]
    a.click("[data-a=start]")
    for p in ps: p.wait_for_selector(".pad canvas", timeout=8000)
    prompts = [p.inner_text(".word-card b") for p in ps]
    check(len(set(prompts)) == 3, f"傳情畫意：每人拿到不同的題目（{prompts}）")
    for i, p in enumerate(ps):
        scribble(p, i)
    ps[0].screenshot(path=SHOTS + "t_draw.png", full_page=True)
    for p in ps: p.click("[data-a=tpDone]")
    check(wait_for(lambda: all("這張圖畫的是什麼" in p.inner_text("#app") for p in ps)), "傳情畫意：大家畫好換猜字")
    check(wait_for(lambda: all(p.evaluate(INK) > 30 for p in ps)), "傳情畫意：看得到上一棒的圖")
    ps[1].screenshot(path=SHOTS + "t_guess.png", full_page=True)
    for i, p in enumerate(ps):
        p.fill("#tpText", f"我看到第{i}樣東西"); p.press("#tpText", "Enter")
    check(wait_for(lambda: all("依照這段文字畫" in p.inner_text("#app") for p in ps)), "傳情畫意：猜完換照文字畫")
    check("我看到第" in ps[0].inner_text(".word-card b"), "傳情畫意：看到上一棒寫的字")
    # 剩下四棒：畫、猜、畫、猜
    for r in range(4):
        if r % 2 == 0:
            for i, p in enumerate(ps): scribble(p, i)
            for p in ps: p.click("[data-a=tpDone]")
        else:
            wait_for(lambda: all(p.locator("#tpText").count() for p in ps))
            for i, p in enumerate(ps):
                p.fill("#tpText", f"第{r}棒答案{i}"); p.click("[data-a=tpText]")
        a.wait_for_timeout(1200)
    check(wait_for(lambda: "最初的題目" in a.inner_text("#app")), "傳情畫意：傳完進入播放")
    ps[1].click("[data-a=tpNext]")
    check(wait_for(lambda: a.evaluate(INK) > 30 and "畫的" in ps[2].inner_text("#app")), "傳情畫意：翻頁後大家一起看到第一張圖")
    a.screenshot(path=SHOTS + "t_show.png", full_page=True)
    for _ in range(3 * 7):
        if ps[0].locator("[data-a=tpNext]").count():
            try: ps[0].click("[data-a=tpNext]", timeout=1500)
            except Exception: break # 最後一頁翻完，正在等結算
            ps[0].wait_for_timeout(250)
    check(wait_for(lambda: "遊戲結束" in a.inner_text("#app")), "傳情畫意：全部看完結束")
    for p in ps: p.close()
    br.close()

real = [e for e in errs if "Failed to load resource" not in e]
print("頁面錯誤：", real[:10] if real else "沒有")
print("失敗：", fails if fails else "沒有")
sys.exit(1 if fails or real else 0)
