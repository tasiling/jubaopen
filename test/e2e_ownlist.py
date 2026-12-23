"""瀏覽器整合測試：專屬歌單（自家音檔）出現在大廳、選了之後出題用的是網站上的音檔。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)

urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 390, "height": 844})
    # 原曲是先下載到手機裡再播（播放器看到的是 blob:），所以記的是下載的網址；真的有播才算
    ctx.add_init_script("window.__got=[];const _f=window.fetch;window.fetch=function(u){if(/\\.m4a/.test(String(u)))window.__got.push(String(u));return _f.apply(window,arguments)};Object.defineProperty(window,'__srcs',{get(){return (window.__plays||[]).length?window.__got.concat(window.__plays):[]}});window.__plays=[];")
    ctx.add_init_script("const _p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.__plays.push(this.currentSrc||this.src);return _p.apply(this,arguments)};")
    a = ctx.new_page()
    a.on("pageerror", lambda e: errs.append(str(e)))
    a.goto(BASE)
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.2)
        return False
    a.fill("#name", "全零"); a.evaluate("m => localStorage.setItem('mk_lastMode', m)", "quiz"); a.click("[data-a=create]")
    a.wait_for_selector(".lobby-code", timeout=8000)
    check(wait_for(lambda: a.locator("[data-a=setTheme][data-v=mermaid]").count() == 1, 10000), "大廳出現「專屬歌單」的真珠美人魚")
    btn = a.locator("[data-a=setTheme][data-v=mermaid]")
    n = len([l for l in open("data/own.txt", encoding="utf-8").read().splitlines() if l.count("|") >= 5 and not l.startswith("#")])
    check(f"（{n}）" in btn.inner_text(), "按鈕上寫著歌數（" + btn.inner_text() + "）")
    check("專屬歌單" in a.inner_text(".hl-set"), "有「專屬歌單」標題")
    btn.click(); a.wait_for_timeout(800)
    a.click("[data-a=setTheme][data-v=hot]"); a.wait_for_timeout(1200)
    check(a.locator("[data-a=setTheme][data-v=hot].on").count() == 0 and a.locator("[data-a=setTheme][data-v=mermaid].on").count() == 1, "只選真珠美人魚")
    ok = urllib.request.urlopen(BASE + "/own/mermaid/m01.m4a").status == 200
    check(ok, "網站上拿得到音檔")
    check("這局的歌：真珠美人魚" in a.inner_text("#app"), "只選專屬歌單時，不寫「華語的」")
    a.click("[data-a=start]")
    check(wait_for(lambda: any("own/mermaid/" in s for s in a.evaluate("window.__srcs")), 20000), "出題播放的是專屬歌單的音檔")
    import re as _re
    check(wait_for(lambda: any(_re.search(r"own/mermaid/m\d\d[bc]\.m4a", s) for s in a.evaluate("window.__srcs")), 60000), "每首有好幾段片段，出題時會播到開頭或後段（" + ", ".join(sorted(set(x.split("/")[-1] for x in a.evaluate("window.__srcs") if "own/" in x))) + "）")
    a.screenshot(path="/tmp/bigshots/own_quiz.png")
    check(not errs, "沒有 JS 錯誤" + (": " + "; ".join(errs[:3]) if errs else ""))
    br.close()
print("全部通過" if not fails else "失敗：" + "、".join(fails))
sys.exit(1 if fails else 0)
