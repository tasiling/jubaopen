"""房主用 iPhone 查歌：Apple 會把 /search 轉去「音樂」App，要改用 //search；兩種都不通時提醒、可以重新查詢；選到的歌優先查。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import json, pathlib, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = pathlib.Path("/tmp/rshots"); SHOTS.mkdir(exist_ok=True)
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/15.9.0"
fails, errs = [], []
NOLINK = json.load(urllib.request.urlopen(BASE + "/bank.json"))
for _x in NOLINK["songs"]:
    if "q" in _x: _x.pop("p", None); _x.pop("r", None)
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
def get(path): return json.load(urllib.request.urlopen(BASE + path))
def wait_for(fn, ms=10000):
    end = time.time() + ms / 1000
    while time.time() < end:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.15)
    return False

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def room(apple):
        get("/_reset"); get("/_apple?mode=" + apple)
        a = br.new_context(viewport={"width": 390, "height": 700}, device_scale_factor=2, has_touch=True, is_mobile=True, user_agent=IPHONE).new_page()
        a.on("pageerror", lambda e: errs.append(str(e)))
        a.route("**/bank.json*", lambda r: r.fulfill(json=NOLINK))  # 補充歌單當成還沒有連結（實際上都查好了，見 README「查歌」）
        a.goto(BASE); a.evaluate("localStorage.setItem('mk_lastMode','bingo')")
        a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code")
        a.click("[data-a=setPickBy][data-v=artist]"); a.wait_for_selector("#arQ")
        a.fill("#arQ", "薛之謙"); a.click(".ar-results [data-v='薛之謙']")
        return a
    lib = lambda p: p.evaluate("MK_UI.S().lib")

    # Apple 正常（但會把 iPhone 的 /search 轉走）
    a = room("ok")
    check(wait_for(lambda: lib(a)["amState"].get("薛之謙", {}).get("st") == "ok"), "iPhone 當房主：查得到歌手的歌")
    check(wait_for(lambda: lib(a)["count"] >= 30, 3000), "一次補進來很多首，不用一首一首等（%s 首）" % lib(a)["count"])
    bank = NOLINK["songs"]
    want = ["v4_" + x["k"] for x in bank if x["a"] == "薛之謙" and x["t"] in ("蘇黎世的從前", "你過得好嗎", "深深愛過你", "伏筆", "情書", "媚人") and not x.get("p")]
    saved = get("/previews.json") or {}
    got = sum(1 for k in want if "/preview/" in str(saved.get(k)))
    check(want and got == len(want), "整批查到的歌直接補給歌單裡還沒有試聽的歌，並存起來（%d／%d）" % (got, len(want)))
    n0 = lib(a)["pending"]; time.sleep(4); n1 = lib(a)["pending"]
    check(n1 < n0, "選到的歌優先查（待查 %d → %d）" % (n0, n1))
    check("Apple Music 連不上" not in a.inner_text("body"), "沒有連不上的提醒")
    a.click("[data-a=start]")
    check(wait_for(lambda: a.evaluate("MK_UI.S().status") == "playing", 30000), "音樂賓果開得起來")
    a.context.close()

    # Apple 完全不通：提醒、說明歌數不夠、可以重新查詢
    a = room("down")
    check(wait_for(lambda: "Apple Music 連不上" in a.inner_text(".ar-pick")), "Apple 不通：有提醒")
    check(a.locator(".ar-pick [data-a=arRetry]").count() == 1, "提醒旁邊有「重新查詢」")
    check(wait_for(lambda: "音樂賓果至少需要 20 首歌，目前 6 首" in a.inner_text("body")), "歌數不夠時先說明")
    a.locator(".ar-pick").scroll_into_view_if_needed(); time.sleep(.3); a.screenshot(path=str(SHOTS / "ap_down1.png"))
    a.locator("[data-a=start]").scroll_into_view_if_needed(); time.sleep(.3); a.screenshot(path=str(SHOTS / "ap_down2.png"))
    s0 = get("/_stats").get("am", 0); time.sleep(3)
    check(get("/_stats").get("am", 0) - s0 == 0, "停查期間不再一直敲 Apple")
    get("/_apple?mode=ok")
    a.locator(".ar-pick [data-a=arRetry]").click()
    check(wait_for(lambda: lib(a)["amState"].get("薛之謙", {}).get("st") == "ok" and lib(a)["count"] >= 30), "Apple 恢復後按「重新查詢」就查得到")
    check(wait_for(lambda: "連不上" not in a.inner_text("body") and "連線失敗" not in a.inner_text("body")), "提醒跟著消失")
    a.locator(".ar-pick").scroll_into_view_if_needed(); time.sleep(.3); a.screenshot(path=str(SHOTS / "ap_ok.png"))
    br.close()
get("/_apple?mode=ok")
print("頁面錯誤：", errs or "沒有"); print("失敗：", fails or "沒有")
sys.exit(1 if fails or errs else 0)
