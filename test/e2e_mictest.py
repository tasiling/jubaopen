# 麥克風測試：iPhone 回報 service-not-allowed 時，顯示技術細節，並能「只測語音辨識」找出卡在哪裡
import time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = "http://localhost:8800"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
# 假的語音辨識：scenario 決定行為
FAKE = """
(() => {
  const S = () => localStorage.getItem('fakeSR') || 'conflict';
  class FakeSR {
    constructor() { this.lang = ''; this.continuous = false; this.interimResults = false; }
    start() {
      const sc = S(), me = this, gum = !!window.__gum;
      setTimeout(() => {
        me.onstart && me.onstart();
        const fail = sc === 'conflict' ? gum : sc === 'zhfail' ? /^zh/.test(me.lang) : (sc === 'allfail' || sc === 'tcc');
        if (fail) { me.onerror && me.onerror({ error: 'service-not-allowed', message: sc === 'tcc' ? 'Speech recognition service permission check has failed' : 'Speech recognition service is not available' }); me.onend && me.onend(); return; }
        me.onaudiostart && me.onaudiostart();
        setTimeout(() => {
          me.onresult && me.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: /^zh/.test(me.lang) ? '今天天氣很好' : 'hello there' }], { isFinal: true })] });
          if (!me.continuous) { me.onend && me.onend(); }
        }, 300);
      }, 50);
    }
    stop() { setTimeout(() => this.onend && this.onend(), 20); }
    abort() {}
  }
  window.webkitSpeechRecognition = FakeSR; window.SpeechRecognition = FakeSR;
  const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = (c) => { window.__gum = true; return g(c).then(s => { s.getTracks().forEach(t => { const st = t.stop.bind(t); t.stop = () => { window.__gum = false; st(); }; }); return s; }); };
  Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
  Object.defineProperty(navigator, 'language', { get: () => 'en-AU' });
})();
"""
urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
    def run(scenario, shot=None):
        ctx = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        ctx.add_init_script(FAKE)
        p = ctx.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE); p.evaluate("s => localStorage.setItem('fakeSR', s)", scenario); p.reload()
        p.fill("#name", "全零"); p.click("[data-a=create]"); p.wait_for_selector(".lobby-code")
        p.evaluate("document.querySelector('details.mic').open = true")
        p.click("[data-a=micTest]")
        p.wait_for_selector("[data-a=micTest]", timeout=15000)
        return p
    # 同時錄旋律時才失敗
    p = run("conflict")
    t = p.inner_text("details.mic")
    check("不能用" in t and "技術細節：service-not-allowed" in t and "Speech recognition service is not available" in t and "iOS 18.1" in t, "失敗時顯示錯誤代碼、訊息、iOS 版本")
    check("螢幕使用時間" in t, "service-not-allowed 的建議包含螢幕使用時間")
    p.click("[data-a=sttTest]")
    check(p.wait_for_selector("[data-a=sttTest]", timeout=15000) is not None and "單獨測語音辨識可以用" in p.inner_text("details.mic") and "今天天氣很好" in p.inner_text("details.mic"), "只測語音辨識：可以用 → 指出是同時錄旋律造成")
    p.locator("details.mic").screenshot(path="/tmp/rshots/mic_conflict.png")
    # 中文不行、英文可以
    p = run("zhfail")
    p.click("[data-a=sttTest]"); p.wait_for_selector("[data-a=sttTest]", timeout=20000)
    t = p.inner_text("details.mic")
    check("中文辨識不能用，但手機預設語言（en-AU）可以" in t and "聽寫語言" in t, "中文不行、預設語言可以 → 建議加中文聽寫語言")
    # 全部不行
    p = run("allfail")
    p.click("[data-a=sttTest]"); p.wait_for_selector("[data-a=sttTest]", timeout=20000)
    t = p.inner_text("details.mic")
    check("中文和手機預設語言（en-AU）都不能用" in t and t.count("service-not-allowed") >= 3, "都不行 → 顯示兩種語言的錯誤細節")
    p.locator("details.mic").screenshot(path="/tmp/rshots/mic_allfail.png")
    # Safari 的語音辨識權限被拒（iPhone 實測的訊息）
    p = run("tcc")
    t = p.inner_text("details.mic")
    check("不准 Safari 使用語音辨識" in t and "隱私權與安全性 → 語音辨識" in t and "螢幕使用時間" in t, "權限檢查失敗 → 指到隱私權的語音辨識設定")
    p.locator("details.mic").screenshot(path="/tmp/rshots/mic_tcc.png")
    # 正常
    p = run("ok")
    t = p.inner_text("details.mic")
    check("可以使用，聽到" in t and "只測語音辨識" not in t, "能用時不顯示額外測試")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("失敗：", fails or "沒有")
