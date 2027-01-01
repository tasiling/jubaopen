"""伺服器版：問題回報與遊戲回饋（src/report.js、server/feedback.js、src/admin-report.js），和手機畫圖時頁面不跟著滑（src/app.js 的 createPad）。
先啟動伺服器版的測試站（README 的「伺服器版」）：
  BASE=http://localhost:8820 python3 test/e2e_report.py [截圖資料夾]"""
import base64, json, os, sys, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8820"); SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""; HERE = os.path.dirname(os.path.abspath(__file__))
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def until(fn, sec=10):
    t0 = time.time()
    while time.time() - t0 < sec:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(.15)
    return False
def shot(p, name):
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); p.screenshot(path=os.path.join(SHOTS, name + ".png"))
def call(method, path, body=None, admin=False, origin=True, raw=False):
    h = {"content-type": "application/json"}
    if origin: h["origin"] = B
    if admin: h["authorization"] = "Bearer tok-admin"
    req = urllib.request.Request(B + path, data=None if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode()), headers=h, method=method)
    try:
        r = urllib.request.urlopen(req); d = r.read(); return r.status, (d if raw else json.loads(d or b"null")), r.headers
    except urllib.error.HTTPError as e:
        d = e.read()
        try: return e.code, json.loads(d or b"null"), e.headers
        except Exception: return e.code, d, e.headers
def wipe():
    for x in call("GET", "/api/feedback", admin=True)[1]["list"]: call("DELETE", "/api/feedback/" + x["id"], admin=True)
INK = "() => { const c = document.querySelector('.pad canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] < 200 || d[i + 1] < 200 || d[i + 2] < 200) n++; return n; }"
# 假的觸控事件：看畫板有沒有把預設動作（捲頁）取消掉
FAKE = "(k) => { const c = document.querySelector(k), t = new Touch({ identifier: 1, target: c, clientX: 100, clientY: 300 }); const e = new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }); c.dispatchEvent(e); return e.defaultPrevented; }"

wipe()
# ── 伺服器 ──
s, d, _ = call("POST", "/api/feedback", {"kind": "bug", "text": "測試", "ctx": {}}, origin=False); check(s == 403, "伺服器：不是從自己網站送來的不收")
s, d, _ = call("POST", "/api/feedback", {"kind": "bug", "text": " ", "ctx": {}}); check(s == 400 and "請寫下" in d["error"], "伺服器：沒有內容不收")
s, d, _ = call("POST", "/api/feedback", {"kind": "bug", "text": "圖是假的", "img": base64.b64encode(b"<script>alert(1)</script>" * 20).decode()}); check(s == 400 and "格式不對" in d["error"], "伺服器：附的不是圖片就不收")
s, d, _ = call("POST", "/api/feedback", {"kind": "怪東西", "game": "../../x", "gameName": "名" * 80, "name": "名" * 80, "text": "內\u0000容" + "長" * 3000, "ctx": {"where": "game", "mode": "telephone", "ua": "U" * 900, "secret": "不該留", "errs": ["e" * 500] * 9}})
check(s == 200 and d["ok"], "伺服器：一般的回報收下")
s, d, _ = call("GET", "/api/feedback"); check(s == 401, "伺服器：沒登入不能看回報")
s, d, _ = call("GET", "/api/feedback/count"); check(s == 401, "伺服器：沒登入也查不到有幾則")
s, d, _ = call("GET", "/api/feedback", admin=True); x = d["list"][0] if s == 200 and d["list"] else {}
check(len(d.get("list", [])) == 1 and d["open"] == 1 and x["kind"] == "bug" and x["game"] == "" and len(x["gameName"]) == 30 and len(x["name"]) == 20 and len(x["text"]) == 2000 and "\u0000" not in x["text"], "伺服器：種類、遊戲、名字、內容都照規定整理過")
check("secret" not in x["ctx"] and len(x["ctx"]["ua"]) == 260 and len(x["ctx"]["errs"]) == 5 and len(x["ctx"]["errs"][0]) == 220, "伺服器：背景資料只留認得的欄位，長度有上限")
s, d, _ = call("POST", "/api/feedback/" + x["id"], {"state": "done"}); check(s == 401, "伺服器：沒登入不能改狀態")
s, d, _ = call("DELETE", "/api/feedback/" + x["id"]); check(s == 401, "伺服器：沒登入不能刪")
s, d, _ = call("POST", "/api/feedback/" + x["id"], {"state": "done"}, admin=True); check(s == 200 and call("GET", "/api/feedback/count", admin=True)[1]["open"] == 0, "伺服器：管理員標成處理過，未處理的數量跟著變")
wipe(); check(call("GET", "/api/feedback", admin=True)[1]["list"] == [], "伺服器：管理員可以刪掉")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page(vp=(390, 844), touch=False):
        ctx = br.new_context(viewport={"width": vp[0], "height": vp[1]}, has_touch=touch, is_mobile=touch); p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(B); p.wait_for_selector("[data-a=create]"); return p
    # ── 首頁送一則問題回報（附截圖）──
    p = page()
    check(p.locator(".hl-links [data-a=report]").count() == 1 and p.locator(".hl-links [data-a='hl.dl']").count() == 1 and p.locator(".hl-links a[href='admin.html']").count() == 1, "首頁有「問題回報」，網路不好怎麼辦和曲庫管理都還在")
    p.click("[data-a=report]"); p.wait_for_selector(".rp .hl-dlg")
    fit = p.evaluate("() => { const d = document.querySelector('.rp .hl-dlg').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 1 && d.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }")
    gaps = p.evaluate("() => { const q = s => document.querySelector(s).getBoundingClientRect(); return [q('.rp-lab').top - q('.rp-seg').bottom, q('.rp-ta').top - q('.rp-sel').bottom, q('.rp-pic').top - q('.rp-ta').bottom, q('.rp-note').top - q('.rp-pic').bottom].map(Math.round); }")
    check(fit and min(gaps) >= 12, "手機版：對話框不超出畫面，每一區之間留 12px 以上的間隔 %s" % gaps); shot(p, "report-phone")
    check(p.evaluate("document.querySelector('#rpGame').value") == "" and p.locator("#rpGame optgroup").count() == 8, "在首頁打開：預設是整個網站，選單裡照遊戲櫃的八類列出每款遊戲")
    p.click("[data-rp=send]"); check(until(lambda: "請寫下發生了什麼事" in p.inner_text(".rp-err")) and p.locator(".rp .hl-dlg").count() == 1, "沒寫內容就送出：提醒要寫，對話框不關")
    p.fill("#rpText", "畫圖的時候畫面會一直上下滑動"); p.select_option("#rpGame", "telephone")
    p.set_input_files("#rpFile", os.path.join(HERE, "..", "src", "og.jpg")); check(until(lambda: p.locator(".rp-pic img").count() == 1), "附一張截圖：出現小圖和「拿掉」")
    p.click(".rp .hl-x"); p.click("[data-a=report]"); check(p.input_value("#rpText") == "畫圖的時候畫面會一直上下滑動" and p.locator(".rp-pic img").count() == 1 and p.input_value("#rpGame") == "telephone", "關掉再打開：寫到一半的內容、選的遊戲和截圖都還在")
    p.click("[data-rp=send]"); check(until(lambda: p.locator(".rp-done").count() == 1) and "收到了" in p.inner_text(".rp-done"), "送出後顯示「收到了，謝謝你」"); shot(p, "report-done")
    p.click(".rp .hl-df [data-rp=close]"); check(p.locator(".rp .hl-dlg").count() == 0 and not p.evaluate("document.body.classList.contains('rp-lock')"), "按完成關掉，頁面恢復可以捲動")
    L = call("GET", "/api/feedback", admin=True)[1]["list"]; x = L[0] if L else {}
    check(len(L) == 1 and x["kind"] == "bug" and x["game"] == "telephone" and x["gameName"] == "傳情畫意" and x["text"] == "畫圖的時候畫面會一直上下滑動" and x["img"] and x["state"] == "open", "伺服器收到：種類、遊戲、內容、有附截圖")
    c = x.get("ctx", {}); check(c.get("where") == "home" and c.get("screen", "").startswith("390x844") and "Chrome" in c.get("ua", "") and len(c.get("ver", "")) == 10, "一起送出的背景資料：在首頁、畫面大小、瀏覽器、網站版本 %s" % {k: c.get(k) for k in ("where", "screen", "ver")})
    s, img, h = call("GET", "/api/feedback/img/" + x["id"], admin=True, raw=True); check(s == 200 and img[:3] == b"\xff\xd8\xff" and len(img) <= 220000 and h.get("content-type") == "image/jpeg", "截圖在手機上縮小成 %d KB 的 JPEG，管理員才讀得到" % (len(img) // 1024))
    check(call("GET", "/api/feedback/img/" + x["id"], raw=True)[0] == 401, "沒登入讀不到截圖")
    # ── 等待室與遊戲中 ──
    p.evaluate("localStorage.setItem('mk_lastMode', 'splendor')"); p.reload(); p.wait_for_selector("[data-a=create]")
    p.fill("#name", "小明"); p.click("[data-a=create]"); p.wait_for_selector(".lobby-code")
    check(p.locator(".hl-leave [data-a=report]").count() == 1 and p.locator(".hl-leave [data-a=leave]").count() == 1, "等待室：「問題回報」在「離開房間」旁邊")
    p.evaluate("() => { const e = [...document.querySelectorAll('[data-a=setBots]')]; e[Math.min(2, e.length - 1)].click(); }"); time.sleep(.5)
    p.click("[data-a=start]"); p.wait_for_selector(".spx", timeout=25000); until(lambda: p.evaluate("MK_UI.S().status") == "playing", 30); time.sleep(1.5)
    p.click("[data-a='x.sheet'][data-v=menu]"); check(until(lambda: p.locator(".sx-menu [data-a=report]").count() == 1) and p.evaluate("() => { const r = document.querySelector('.sx-menu [data-a=report]'), l = document.querySelector('#sxm-leave'); return r.className === l.className && r.textContent.trim() === '問題回報' && r.nextElementSibling !== null; }"), "遊戲中（璀璨寶石）：選單裡多一顆「問題回報」，樣子和其他幾顆一樣")
    p.click(".sx-menu [data-a=report]"); p.wait_for_selector(".rp .hl-dlg"); check(p.input_value("#rpGame") == "splendor", "在遊戲中打開：預設選正在玩的那一款")
    p.click("[data-rp=kind][data-v=idea]"); p.fill("#rpText", "寶石的動畫很好看，希望可以看到別人保留了哪張牌"); time.sleep(2.2)  # 這段時間電腦玩家在出牌，遊戲畫面一直重畫
    check(p.input_value("#rpText") == "寶石的動畫很好看，希望可以看到別人保留了哪張牌" and p.locator("[data-rp=kind].on").get_attribute("data-v") == "idea", "遊戲畫面在更新時，寫到一半的字不會被洗掉")
    p.click("[data-rp=send]"); check(until(lambda: p.locator(".rp-done").count() == 1), "遊戲中送出遊戲回饋"); p.click(".rp .hl-df [data-rp=close]")
    L = call("GET", "/api/feedback", admin=True)[1]["list"]; x = L[0]; c = x["ctx"]
    check(len(L) == 2 and x["kind"] == "idea" and x["game"] == "splendor" and x["name"] == "小明" and c["where"] == "game" and c["mode"] == "splendor" and c["status"] == "playing" and len(c["room"]) == 6 and c["players"] == "1" and c["bots"] == "2", "遊戲中的回報帶著：名字、哪一款、房號、幾位玩家、幾個電腦")
    # ── 曲庫管理頁 ──
    a = page((390, 844)); a.goto(B + "/admin.html"); a.fill("#email", "admin@test.dev"); a.fill("#pw", "secret123"); a.click("#loginBtn")
    a.wait_for_selector("#fbCard .fb-item"); check(a.locator(".fb-item").count() == 2 and "2 則還沒處理" in a.inner_text("#fbCount"), "曲庫管理：登入後看到兩則還沒處理的回報")
    t = a.inner_text(".fb-item >> nth=0"); check("遊戲回饋" in t and "璀璨寶石" in t and "小明" in t and "希望可以看到別人保留了哪張牌" in t, "曲庫管理：每一則有種類、遊戲、時間、名字和內容")
    a.click(".fb-item >> nth=0 >> summary"); t = a.inner_text(".fb-item >> nth=0 >> .fb-more"); check("位置：遊戲中" in t and "1 位玩家加 2 個電腦" in t and "裝置：" in t and "網站版本：" in t, "曲庫管理：展開看得到當時的狀況")
    a.click(".fb-item >> nth=1 >> [data-fb=pic]"); check(until(lambda: a.evaluate("() => { const i = document.querySelector('.fb-pic img'); return !!i && i.complete && i.naturalWidth > 100; }")), "曲庫管理：按「看截圖」顯示玩家附的圖"); shot(a, "admin-report")
    a.click(".fb-item >> nth=0 >> [data-fb=state]"); check(until(lambda: a.locator(".fb-item").count() == 1 and "1 則還沒處理" in a.inner_text("#fbCount")), "曲庫管理：按「處理好了」就從還沒處理的清單移走")
    a.click("[data-fb=tab][data-v=done]"); check(a.locator(".fb-item").count() == 1 and "改回還沒處理" in a.inner_text(".fb-item"), "曲庫管理：「處理過」找得到，可以改回來")
    a.click("[data-fb=tab][data-v=open]"); a.once("dialog", lambda d: d.accept()); a.click(".fb-item [data-fb=del]"); check(until(lambda: a.locator(".fb-item").count() == 0) and "目前沒有還沒處理的回報" in a.inner_text("#fbList"), "曲庫管理：刪除要先確認，刪掉後清單是空的")
    # ── 登入過曲庫管理的裝置，首頁會看到還沒處理的有幾則 ──
    call("POST", "/api/feedback", {"kind": "bug", "text": "新的一則", "ctx": {}})
    a.goto(B); a.wait_for_selector("[data-a=create]"); check(until(lambda: a.locator(".hl-links a[href='admin.html'] .hl-badge").count() == 1 and a.inner_text(".hl-badge") == "1", 8), "登入過曲庫管理的裝置：首頁的「曲庫管理」旁邊標出 1 則還沒處理")
    check(p.locator(".hl-badge").count() == 0, "一般玩家的裝置不會看到這個數字")
    wipe()
    # ── 手機畫圖：頁面不跟著手指滑（傳情畫意，三支手機，畫面故意開矮一點讓頁面可以捲）──
    ps = [page((390, 600), touch=True) for _ in range(3)]; a = ps[0]
    a.evaluate("localStorage.setItem('mk_lastMode', 'telephone')"); a.reload(); a.wait_for_selector("[data-a=create]")
    a.fill("#name", "全零"); a.tap("[data-a=create]"); a.wait_for_selector(".lobby-code"); code = a.inner_text(".lobby-code").strip()
    for q, n in zip(ps[1:], ("弟弟", "妹妹")): q.fill("#name", n); q.fill("#room", code); q.tap("[data-a=join]"); q.wait_for_selector(".lobby-code")
    time.sleep(.6); a.evaluate("document.querySelector('[data-a=start]').click()")
    check(until(lambda: a.locator(".pad.draw canvas").count() == 1, 40), "傳情畫意：輪到畫圖，畫板進入畫圖模式")
    time.sleep(.8); a.evaluate("window.scrollTo(0, 40)"); time.sleep(.2); y0 = a.evaluate("scrollY"); can_scroll = a.evaluate("document.documentElement.scrollHeight > innerHeight + 60")
    box = a.locator(".pad canvas").bounding_box(); cdp = a.context.new_cdp_session(a)
    def swipe(x, ya, yb, n=14):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": ya}]})
        for i in range(1, n + 1): cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": ya + (yb - ya) * i / n}]}); time.sleep(.016)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); time.sleep(.35)
    ink0 = a.evaluate(INK); swipe(box["x"] + box["width"] / 2, box["y"] + box["height"] * .75, box["y"] + box["height"] * .2)
    check(can_scroll and a.evaluate(INK) > ink0 + 20 and a.evaluate("scrollY") == y0, "手指在畫板上往上畫一筆：線畫出來了，頁面沒有跟著捲")
    swipe(box["x"] - 4, box["y"] + box["height"] * .7, box["y"] + box["height"] * .2); check(a.evaluate("scrollY") == y0, "手指從畫板的邊框起筆：頁面也不捲")
    check(a.evaluate(FAKE, ".pad canvas") is True and a.evaluate(FAKE, ".pad") is True, "畫圖模式：畫板和邊框把觸控的預設動作取消掉（iPhone 靠這個擋住頁面滑動）")
    a.evaluate("document.querySelector('[data-a=tpDone]').click()"); check(until(lambda: a.locator(".pad canvas").count() == 1 and a.locator(".pad.draw").count() == 0, 8), "提交之後畫板變成只能看")
    check(a.evaluate(FAKE, ".pad canvas") is False, "只能看的時候不擋觸控，手指放在圖上還是可以捲頁面")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
