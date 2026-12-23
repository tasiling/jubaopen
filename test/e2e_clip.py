"""瀏覽器整合測試：原曲放不出來的各種情況，大家還是聽得到、不會錯過答題。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
errs, fails = [], []
CORS = {"access-control-allow-origin": "*"}
# 記下真的聽到幾秒；STRICT：模擬手機瀏覽器，沒點過畫面就不准出聲音
INIT = """(() => { const A = window.Audio; window.__aus = []; window.Audio = function (s) { const a = new A(s); window.__aus.push(a); return a; }; window.Audio.prototype = A.prototype;
 const pl = HTMLMediaElement.prototype.play; let g = !window.__strict; addEventListener('click', () => { g = true; }, true);
 HTMLMediaElement.prototype.play = function () { if (!g && !this.muted) return Promise.reject(new DOMException('x', 'NotAllowedError')); return pl.call(this); };
 window.__heard = 0; let last = null; setInterval(() => { const a = window.__aus[0]; if (!a) return; const t = a.currentTime; if (a.src && a.src.indexOf('data:') !== 0 && !a.paused && !a.muted && last !== null && t > last && t - last < .6) window.__heard += t - last; last = t; }, 100); })()"""
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
def wait_for(fn, ms=8000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.1)
    return False

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def setup(mode, route=None, slow=0, strict=False):
        urllib.request.urlopen(BASE + "/_reset"); ps = []
        for nm in ("全零", "弟弟"):
            p = br.new_context(viewport={"width": 390, "height": 700}, has_touch=True).new_page()
            p.on("pageerror", lambda e: errs.append(str(e)))
            p.add_init_script(("window.__strict = 1;" if strict else "") + INIT)
            if nm == "弟弟" and slow: p.add_init_script("(() => { const f = window.fetch; window.fetch = function (u) { const a = arguments; return String(u).indexOf('/preview/') > 0 ? new Promise(r => setTimeout(r, %d)).then(() => f.apply(window, a)) : f.apply(window, a); }; })()" % slow)
            if nm == "弟弟" and route: p.route("**/preview/**", route)
            p.goto(BASE); p.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); p.fill("#name", nm)
            if not ps: p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000); code = p.inner_text(".lobby-code").strip()
            else: p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
            ps.append(p)
        wait_for(lambda: ps[0].locator(".list-pl").count() == 2)
        ps[0].click("[data-a=start]")
        wait_for(lambda: all(p.locator(".stage").count() for p in ps), 14000)
        return ps
    room = lambda p, js: p.evaluate("() => MK_TEST_ROOM((r) => " + js + ")")
    def close(ps):
        for p in ps: p.context.close()

    # ── 網路很慢：等他載好才播，兩個人都聽到整段 ──
    ps = setup("bingo", slow=5000); a, b = ps
    check(wait_for(lambda: "弟弟" in a.inner_text(".timer-t") and "載入歌曲" in a.inner_text(".timer-t"), 6000), "有人網路慢：畫面寫在等誰把歌載好")
    check(wait_for(lambda: room(a, "r.ms.step") == "reveal", 32000) and all(p.evaluate("__heard") > 11 for p in ps), "有人網路慢：兩個人都聽到整段")
    a.evaluate("__heard = 0"); b.evaluate("__heard = 0"); t0 = time.time()
    check(wait_for(lambda: room(a, "r.ms.ci") == 1 and room(a, "r.ms.step") == "reveal", 24000) and b.evaluate("__heard") > 11 and time.time() - t0 < 22, "第二首先偷偷下載好了，不用再等")
    close(ps)

    # ── 網路斷一下：自動重試 ──
    n = [0]
    def flaky(r):
        n[0] += 1
        r.abort() if n[0] in (1, 2) else r.continue_()
    ps = setup("bingo", flaky); a, b = ps; sid = room(a, "r.ms.cur.id")
    check(wait_for(lambda: room(a, "r.ms.step") == "reveal", 30000) and b.evaluate("__heard") > 11 and room(a, "r.ms.cur.id") == sid, "下載失敗會自動重試，這首照樣聽得到")
    close(ps)

    # ── 歌檔不見：換一首，不算錯過 ──
    gone = {}
    def one(r):
        u = r.request.url.split("/preview/")[-1]; gone.setdefault("u", u)
        r.fulfill(status=404, body="", headers=CORS) if u == gone["u"] else r.continue_()
    ps = setup("bingo", one); a, b = ps
    check(wait_for(lambda: "換了一首，不算錯過" in b.inner_text(".stage"), 6000), "歌檔不見：換一首並說明不算錯過")
    check(wait_for(lambda: room(a, "r.ms.step") == "reveal", 30000) and all(p.evaluate("__heard") > 11 for p in ps), "換的那首兩個人都聽到整段")
    check(room(a, "Object.values(r.ms.cards).every(c => c.every(id => !r.deadSongs[id]))"), "放不出來的歌不會留在賓果卡上")
    close(ps)

    # ── 玩到一半重新整理：點一下就有聲音 ──
    ps = setup("bingo", strict=True); a, b = ps
    time.sleep(1); b.reload(); b.wait_for_selector(".bingo-card")
    check(wait_for(lambda: b.locator("[data-a=playBlocked]").count() == 1, 12000), "重新整理後瀏覽器擋住聲音：出現播放按鈕")
    b.click("[data-a=playBlocked]"); time.sleep(1.5)
    check(b.evaluate("__heard") > 0.7, "點播放就真的有聲音")
    check(wait_for(lambda: b.locator("[data-a=playBlocked]").count() == 0), "有聲音之後按鈕消失")
    # 沒聽到：大家一起再聽一次；還是不行就換一首
    b.click("[data-a=bgAgain]")
    check(wait_for(lambda: a.locator("[data-a=bgNoSound]").count() == 1) and room(a, "r.timerEndsAt - r.now()") > 13000, "按「沒聽到」：大家從頭再聽一次，倒數重新算")
    sid = room(a, "r.ms.cur.id"); b.click("[data-a=bgNoSound]")
    check(wait_for(lambda: room(a, "r.ms.cur.id") != sid), "還是沒聲音：換一首")
    close(ps)

    # ── 只有他的手機一直載不到：有重試按鈕，其他人照常玩 ──
    ps = setup("bingo", lambda r: r.fulfill(status=404, body="", headers=CORS)); a, b = ps
    check(wait_for(lambda: b.locator("[data-a=clipRetry]").count() == 1, 15000), "一直載不到的人看得到「再試一次」")
    check(wait_for(lambda: room(a, "r.ms.step") == "reveal", 30000) and a.evaluate("__heard") > 11, "其他人照常聽歌，不會一直換")
    close(ps)

    # ── 猜歌、接歌、年代排排站也一樣等大家載好 ──
    for mode, nm in (("guess", "猜歌"), ("relay", "接歌"), ("timeline", "年代排排站")):
        ps = setup(mode, slow=4500); a, b = ps
        check(wait_for(lambda: a.evaluate("__heard") > 2.5 and b.evaluate("__heard") > 2.5, 24000), nm + "：網路慢的人也聽得到")
        close(ps)
    br.close()

print("\n頁面錯誤：", errs if errs else "無")
check(not errs, "沒有 JavaScript 錯誤")
print("失敗 " + str(len(fails)) + " 項" if fails else "全部通過")
raise SystemExit(1 if fails or errs else 0)
