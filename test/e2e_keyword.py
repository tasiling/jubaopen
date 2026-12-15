# 關鍵字接唱：報歌名後查歌詞比對——真的唱這首歌才自動過關，並顯示是哪首歌；亂講話含關鍵字要交給投票
import time, urllib.request
from playwright.sync_api import sync_playwright
BASE = "http://localhost:8800"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
# 假的語音辨識：開始後回報 window.__say 的內容
FAKE = """
(() => {
  class FakeSR {
    constructor() { this.lang = ''; this.continuous = false; }
    start() { const me = this; setTimeout(() => { me.onstart && me.onstart(); me.onaudiostart && me.onaudiostart(); }, 30);
      let sent = false;
      this.iv = setInterval(() => { if (window.__say && !sent) { sent = true; me.onresult && me.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: window.__say }], { isFinal: true })] }); } }, 200); }
    stop() { clearInterval(this.iv); setTimeout(() => this.onend && this.onend(), 20); }
    abort() { clearInterval(this.iv); }
  }
  window.webkitSpeechRecognition = FakeSR; window.SpeechRecognition = FakeSR;
})();
"""
urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
    def page():
        ctx = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        ctx.add_init_script(FAKE)
        p = ctx.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE); return p
    def wait_for(fn, ms=10000):
        end = time.time() + ms / 1000
        while time.time() < end:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.15)
        return False
    a = page()
    a.evaluate("localStorage.setItem('mk_lastMode','keyword')"); a.reload()
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code")
    code = a.inner_text(".lobby-code").strip()
    b = page(); b.fill("#name", "弟弟"); b.fill("#room", code); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code")
    a.wait_for_timeout(600)
    a.click("[data-a=start]")
    a.wait_for_selector("[data-a=kwGrab]", timeout=10000)
    word = a.inner_text(".word-card b").strip()
    # 真的唱這首歌（假的歌詞庫：歌詞是「歌名的第一句歌詞、歌名的第二句歌詞」）
    title = word + "測試歌"
    a.click("[data-a=kwGrab]"); a.wait_for_selector("#kwTitle", timeout=5000)
    a.screenshot(path="/tmp/rshots/kw_title.png")
    a.fill("#kwTitle", title); a.click("[data-a=kwStart]")
    a.evaluate("t => window.__say = t", title + "的第一句歌詞" + title + "的第二句歌詞")
    a.wait_for_timeout(900); a.click("[data-a=kwStop]")
    check(wait_for(lambda: "唱出來了" in b.inner_text("#app")), "唱的內容對得上歌詞：自動過關")
    t = b.inner_text("#app")
    check("〈" + title + "〉" in t, "過關後大家看到是哪一首歌")
    b.screenshot(path="/tmp/rshots/kw_pass.png")
    # 下一題：亂講一句含關鍵字的話
    check(wait_for(lambda: a.locator("[data-a=kwGrab]").count() == 1, 15000), "進入下一題")
    word = a.inner_text(".word-card b").strip()
    a.click("[data-a=kwGrab]"); a.wait_for_selector("#kwTitle", timeout=5000)
    a.fill("#kwTitle", word + "測試歌"); a.click("[data-a=kwStart]")
    a.evaluate("t => window.__say = t", "我隨便說說" + word + "這個字就想要過關啦哈哈")
    a.wait_for_timeout(900); a.click("[data-a=kwStop]")
    check(wait_for(lambda: b.locator("[data-a=kwVote]").count() == 2), "亂講話含關鍵字：不會自動過關，交給投票")
    check("對不上" in b.inner_text("#app"), "投票時說明系統判斷的原因")
    b.screenshot(path="/tmp/rshots/kw_vote.png")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
