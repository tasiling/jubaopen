# 指定歌手：搜尋、熱門、隨機、移除，開始後只出這些歌手的歌
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = "http://localhost:8800"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE); return p
    def wait_for(fn, ms=8000):
        end = time.time() + ms / 1000
        while time.time() < end:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.15)
        return False
    a = page()
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code")
    code = a.inner_text(".lobby-code").strip()
    b = page(); b.fill("#name", "弟弟"); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code")
    a.click("[data-a=lobbyTab][data-v=listen]"); a.click("[data-a=pickGame][data-v=quiz]")
    check(wait_for(lambda: a.locator("[data-a=setPickBy][data-v=artist]").count() == 1), "選歌方式：有「指定歌手」")
    # 剛換遊戲、畫面還在捲動時按會按空：等一下再按
    time.sleep(0.8); a.click("[data-a=setPickBy][data-v=artist]")
    check(wait_for(lambda: a.locator(".ar-list .ar-chip").count() >= 10), "顯示熱門歌手")
    check("還沒選歌手" in a.inner_text(".hl-set"), "還沒選時有提示")
    a.locator(".ar-pick").screenshot(path="/tmp/rshots/ar_empty.png")
    a.click("#arQ"); a.keyboard.type("五月")
    check(wait_for(lambda: a.locator(".ar-results [data-v='五月天']").count() == 1), "搜尋「五月」找到五月天")
    a.locator(".ar-pick").screenshot(path="/tmp/rshots/ar_search.png")
    a.click(".ar-results [data-v='五月天']")
    check(wait_for(lambda: a.locator(".ar-chosen [data-v='五月天']").count() == 1), "五月天加進已選")
    check(a.input_value("#arQ") == "" and a.locator(".ar-results").count() == 0, "加完清空搜尋")
    # Apple Music 補抓
    check(wait_for(lambda: "從 Apple Music 多補了" in a.inner_text(".ar-pick"), 15000), "五月天：從 Apple Music 補抓更多歌")
    n5 = int(a.inner_text(".ar-chosen [data-v='五月天'] small").replace("首", "").strip() or 0)
    check(n5 >= 50, "五月天的歌數加上補抓的（%d 首）" % n5)
    check(a.evaluate("!!localStorage.getItem('mk_am_五月天')"), "補抓結果存在這台裝置")
    a.click("#arQ"); a.keyboard.type("冷門歌手")
    check(wait_for(lambda: "歌單裡找不到" in a.inner_text(".ar-results")), "歌單裡沒有的歌手：顯示找不到")
    a.click("[data-a=arAMQ]")
    check(wait_for(lambda: a.locator(".ar-results .ar-chip.am[data-v='冷門歌手樂團']").count() == 1), "到 Apple Music 找到歌手")
    a.locator(".ar-pick").screenshot(path="/tmp/rshots/ar_am.png")
    a.click(".ar-results [data-v='冷門歌手樂團']")
    check(wait_for(lambda: a.locator(".ar-chosen [data-v='冷門歌手樂團']").count() == 1), "Apple Music 的歌手加進已選")
    check(wait_for(lambda: a.inner_text(".ar-chosen [data-v='冷門歌手樂團'] small").strip() == "26 首", 15000), "濾掉現場版、伴奏、太短、別人的歌，同一首不重複：26 首")
    a.click(".ar-chosen [data-v='冷門歌手樂團']")
    a.locator(".ar-pick").screenshot(path="/tmp/rshots/ar_am_done.png")
    a.fill("#arQ", "taylor")
    check(wait_for(lambda: a.locator(".ar-results [data-v='Taylor Swift']").count() == 1), "英文不分大小寫：taylor 找到 Taylor Swift")
    a.fill("#arQ", "")
    a.click("[data-a=arLang][data-v=kr]")
    check(wait_for(lambda: a.locator(".ar-list [data-v=BTS]").count() == 1), "切到韓語看到 BTS")
    a.click(".ar-list [data-v=BTS]")
    a.click("[data-a=arLang][data-v=zh]"); a.click("[data-a=arRandom]")
    check(wait_for(lambda: a.locator(".ar-chosen .ar-chip").count() == 5), "隨機抽 3 位，加上原本 2 位共 5 位")
    check(wait_for(lambda: "五月天" in b.inner_text(".hl-info")), "其他玩家看得到選了哪些歌手")
    a.locator(".ar-pick").screenshot(path="/tmp/rshots/ar_chosen.png")
    chosen = a.evaluate("() => [...document.querySelectorAll('.ar-chosen .ar-chip')].map(x => x.getAttribute('data-v'))")
    a.click(".ar-chosen [data-v=BTS]")
    check(wait_for(lambda: a.locator(".ar-chosen [data-v=BTS]").count() == 0), "點已選的歌手可以移除")
    chosen = [x for x in chosen if x != "BTS"]
    check(wait_for(lambda: "共" in a.inner_text(".hl-info")), "顯示這些歌手共幾首")
    a.click("[data-a=setPickBy][data-v=theme]")
    check(wait_for(lambda: a.locator("[data-a=setTheme]").count() > 3 and a.locator(".ar-pick").count() == 0), "切回依主題：主題選項回來")
    a.click("[data-a=setPickBy][data-v=artist]")
    check(wait_for(lambda: a.locator(".ar-chosen .ar-chip").count() == len(chosen)), "切回指定歌手：剛剛選的還在")
    a.click("[data-a=start]")
    check(wait_for(lambda: len(a.evaluate("window.MK_DEBUG().host.songArtists") or []) > 0, 15000), "開始遊戲")
    arts = a.evaluate("window.MK_DEBUG().host.songArtists") or []
    ok = all(any(c in x.split("、") for c in chosen) for x in arts)
    check(len(arts) >= 5 and ok, "這局只出已選歌手的歌（%d 首）" % len(arts))
    sl = a.evaluate("window.MK_DEBUG().host.songList") or []
    am = [x for x in sl if "的歌" in x]
    check(len(am) >= 20 and not any("Live" in x or "伴奏" in x for x in am), "這局有 Apple Music 補抓的歌，而且沒有現場版、伴奏")
    check(any(x.startswith("五月天|五月天的歌3|1999") for x in sl), "同一首歌的年份取最早的")
    check(sum(1 for x in sl if x.split("|")[1] == "倔強") <= 1, "歌單已經有的歌不重複")
    # 新房間：上次選的歌手會記住
    a.evaluate("window.MK_TEST_END && window.MK_TEST_END()"); time.sleep(1)
    c = page(); c.fill("#name", "妹妹"); c.click("[data-a=create]"); c.wait_for_selector(".lobby-code")
    c.evaluate("localStorage.setItem('mk_artists', '周杰倫|S.H.E')")
    c.click("[data-a=lobbyTab][data-v=listen]"); c.click("[data-a=pickGame][data-v=quiz]")
    c.click("[data-a=setDemo][data-v='0']"); time.sleep(0.4)
    c.click("[data-a=setPickBy][data-v=artist]")
    ok2 = wait_for(lambda: c.locator(".ar-chosen .ar-chip").count() == 2)
    if not ok2: print(c.inner_text(".hl-info")[:400]); c.screenshot(path="/tmp/rshots/ar_dbg.png")
    check(ok2, "切到指定歌手時，帶入上次選的歌手")
    for n in ["周杰倫", "S.H.E"]:
        c.click(".ar-chosen [data-v='%s']" % n); time.sleep(0.3)
    c.click("[data-a=setPickBy][data-v=theme]")
    # 連不上 Apple Music：提醒先只用歌單裡的歌
    c.evaluate("localStorage.setItem('mk_artists', '連不上|周杰倫')")
    c.click("[data-a=setPickBy][data-v=artist]")
    check(wait_for(lambda: "Apple Music 連不上" in c.inner_text(".ar-pick"), 15000), "Apple Music 連不上時有提醒")
    c.click("[data-a=setPickBy][data-v=theme]")
    c.evaluate("localStorage.removeItem('mk_artists')")
    c.click("[data-a=setPickBy][data-v=artist]")
    for n in ["連不上", "周杰倫"]:
        c.click(".ar-chosen [data-v='%s']" % n); time.sleep(0.3)
    c.click("[data-a=start]")
    check(wait_for(lambda: "請先選至少一位歌手" in c.inner_text("body")), "沒選歌手就開始：提醒先選歌手")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
