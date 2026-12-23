"""Deezer 的歌（dz:編號）在玩家的手機上會先換成新連結再播放。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import json, sys, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)

urllib.request.urlopen(BASE + "/_reset")
NOLINK = json.load(urllib.request.urlopen(BASE + "/bank.json"))  # 補充歌單當成還沒有 Apple 連結（實際上都查好了）
for _x in NOLINK["songs"]:
    if "q" in _x: _x.pop("p", None); _x.pop("r", None)
bank = NOLINK["songs"]
dy = [s for s in bank if s["c"] == "zh" and "dy" in s.get("g", "").split(",") and not s.get("p")]
for i, s in enumerate(dy):
    req = urllib.request.Request(BASE + "/previews/v4_" + s["k"] + ".json", data=json.dumps(json.dumps({"dz": str(700 + i), "a": ""})).encode(), method="PUT")
    urllib.request.urlopen(req)
print("預先放了", len(dy), "首 Deezer 的歌")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    reqs = {"a": [], "b": []}
    def page(tag):
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("request", lambda r: reqs[tag].append(r.url))
        p.route("**/bank.json*", lambda r: r.fulfill(json=NOLINK))
        p.goto(BASE)
        return p
    a, b = page("a"), page("b")
    a.fill("#name", "全零"); a.evaluate("localStorage.setItem(\'mk_lastMode\', \'guess\')"); a.click("[data-a=create]")
    a.wait_for_selector(".lobby-code", timeout=8000)
    code = a.inner_text(".lobby-code").strip()
    b.fill("#name", "弟弟"); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000)
    a.click("[data-a=setTheme][data-v=douyin]"); a.wait_for_timeout(500)
    a.click("[data-a=setTheme][data-v=hot]"); a.wait_for_timeout(1500)
    txt = a.inner_text("#app")
    check("抖音熱歌" in txt and "共 " in txt, "等待室：只選抖音熱歌")
    a.click("[data-a=start]")
    a.wait_for_selector(".opt", timeout=8000)
    rounds = 0
    for _ in range(3):
        a.wait_for_selector("button.opt[data-a=guess]", timeout=10000)
        a.wait_for_timeout(1500)
        for p in (a, b):
            if p.locator("button.opt[data-a=guess]").count(): p.locator("button.opt[data-a=guess]").first.click()
        rounds += 1
        a.wait_for_timeout(4500)
    for tag, p in (("a", a), ("b", b)):
        dzt = [u for u in reqs[tag] if "/deezer/track/" in u]
        pv = [u for u in reqs[tag] if "/preview/dz" in u]
        check(len(dzt) > 0 and len(pv) > 0, f"玩家 {tag}：Deezer 的歌先換連結再播放（{len(dzt)} 次換連結、{len(pv)} 次載入片段）")
    br.close()
print("頁面錯誤：", errs or "沒有")
sys.exit(1 if fails or errs else 0)
