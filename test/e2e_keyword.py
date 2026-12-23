# 關鍵字接唱：不用打歌名，直接唱；系統用歌詞索引認出是哪首歌才自動過關，亂講話含關鍵字要交給投票
# 需要：關鍵字歌詞索引（tools/build_kw_index.js 用假的歌詞庫建）、/lrclibkw 假歌詞庫，見 test/run_keyword.sh
import json, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8801"
DIST = sys.argv[2] if len(sys.argv) > 2 else "/tmp/mk2kw"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
FAKE = """
(() => {
  class FakeSR {
    constructor() { this.lang = ''; this.continuous = false; }
    start() { const me = this; let sent = false; setTimeout(() => { me.onstart && me.onstart(); me.onaudiostart && me.onaudiostart(); }, 30);
      this.iv = setInterval(() => { if (window.__say && !sent) { sent = true; me.onresult && me.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: window.__say }], { isFinal: true })] }); } }, 200); }
    stop() { clearInterval(this.iv); setTimeout(() => this.onend && this.onend(), 20); }
    abort() { clearInterval(this.iv); }
  }
  window.webkitSpeechRecognition = FakeSR; window.SpeechRecognition = FakeSR;
})();
"""
bank = json.load(open(DIST + "/bank.json", encoding="utf-8"))["songs"]
song = [s for s in bank if (s.get("c") or "zh") in ("zh", "tw", "yue") and "score" not in (s.get("g") or "")][5]
T = song["t"]
if "keep" not in sys.argv: urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
    def page():
        ctx = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        ctx.add_init_script(FAKE)
        p = ctx.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE); return p
    def wait_for(fn, ms=12000):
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
    a.wait_for_timeout(3200)  # 等開場標題消失
    word = a.inner_text(".word-card b").strip()
    a.click("[data-a=kwGrab]"); a.wait_for_selector("[data-a=kwStart]", timeout=5000)
    check(a.locator("#kwTitle").count() == 0, "搶到後不用打歌名，直接按開始唱")
    a.screenshot(path="/tmp/rshots/kw2_sing.png")
    a.click("[data-a=kwStart]")
    a.evaluate("t => window.__say = t", T + "的第一句歌詞" + word + T + "的最後一句")
    a.wait_for_timeout(900); a.click("[data-a=kwStop]")
    check(wait_for(lambda: "唱出來了" in b.inner_text("#app")), "唱的是歌單裡的歌：系統認出來，自動過關")
    check("〈" + T + "〉" in b.inner_text("#app"), "大家看到認出來的是哪首歌（〈" + T + "〉）")
    b.screenshot(path="/tmp/rshots/kw2_pass.png")
    check(wait_for(lambda: a.locator("[data-a=kwGrab]").count() == 1, 15000), "進入下一題")
    word = a.inner_text(".word-card b").strip()
    a.click("[data-a=kwGrab]"); a.wait_for_selector("[data-a=kwStart]", timeout=5000)
    a.click("[data-a=kwStart]")
    a.evaluate("t => window.__say = t", "我隨便說說" + word + "這個字就想要過關啦哈哈")
    a.wait_for_timeout(900); a.click("[data-a=kwStop]")
    check(wait_for(lambda: b.locator("[data-a=kwVote]").count() == 2), "亂講話含關鍵字：認不出歌，不會自動過關，交給投票")
    check("無法辨識" in b.inner_text("#app"), "投票時說明系統認不出是哪首歌")
    b.screenshot(path="/tmp/rshots/kw2_vote.png")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
