"""報牌聲和音效在手機上要出得來。iPhone 的規則：語音第一次要在「手指放開」（touchend／pointerup／click）的當下念，按下去（pointerdown）不算，不算的時候不出聲也不報錯；取消之後馬上念也會被吃掉。
用假的語音照這些規則跑一局麻將，看有沒有報牌。先執行：bun test/fakefb.js 8800 /tmp/mk3"""
import sys, urllib.request, json
from playwright.sync_api import sync_playwright
BASE = "http://localhost:8800"; bad, errs = [], []
def check(c, t):
    print(("✔ " if c else "✘ ") + t)
    if not c: bad.append(t)
FAKE = """(() => {
  let live = false, open = false, cut = -1e9, cur = null; const L = window.__voice = { said: [], refused: 0, lost: 0, paused: 0 };
  const on = e => { if (e.type === 'pointerup' && e.pointerType === 'mouse') return; if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return; live = true; setTimeout(() => { live = false; }, 0); };
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(k => window.addEventListener(k, on, true));
  window.SpeechSynthesisUtterance = function (t) { this.text = t; this.volume = 1; this.lang = ''; };
  const S = { speaking: false, pending: false, paused: false, onvoiceschanged: null, addEventListener() {}, removeEventListener() {}, resume() { S.paused = false; }, pause() { S.paused = true; },
    getVoices: () => [{ name: 'Eddy', lang: 'zh-TW', localService: true }, { name: '美佳', lang: 'zh-TW', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }],
    cancel() { if (S.speaking || S.pending) cut = performance.now(); clearTimeout(S.t); clearTimeout(S.e); S.speaking = S.pending = false; cur = null; },
    speak(u) { if (!open && !live) { L.refused++; return; } open = true; if (performance.now() - cut < 20) { L.lost++; return; } S.pending = true; cur = u;
      S.t = setTimeout(() => { S.pending = false; S.speaking = true; if (u.volume > 0) L.said.push([u.text, u.voice && u.voice.name]); u.onstart && u.onstart({}); S.e = setTimeout(() => { S.speaking = false; u.onend && u.onend({}); }, 260); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: S, configurable: true });
})();"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])  # 不加「免點擊就能播放」的參數，才跟真的手機一樣
    for name, touch in (("手機（觸控）", True), ("電腦（滑鼠）", False)):
        urllib.request.urlopen(BASE + "/_reset")
        c = br.new_context(viewport={"width": 390, "height": 844} if touch else {"width": 1280, "height": 800}, has_touch=touch, is_mobile=touch); c.add_init_script(FAKE); p = c.new_page(); p.set_default_timeout(9000); p.on("pageerror", lambda e: errs.append(str(e)))
        hit = (lambda q: p.tap(q)) if touch else (lambda q: p.click(q))
        p.goto(BASE); p.fill("#name", "全零"); hit("[data-a=create]"); p.wait_for_selector(".lobby-code")
        if touch: hit(".hl-nav [data-v=shelf]")
        hit("[data-a=lobbyTab][data-v=poker]"); hit("[data-a=pickGame][data-v=mjtw]"); p.wait_for_timeout(500)
        p.evaluate("() => { const b = [...document.querySelectorAll('[data-a=setBots]')]; b.length && b[b.length - 1].click(); }"); p.wait_for_timeout(300)
        if touch: hit(".hl-nav [data-v=room]")
        p.wait_for_timeout(300); hit("[data-a=start]:visible"); p.wait_for_timeout(1500)
        check(p.evaluate("() => window.MK_SOUND.ctx().state") == "running", name + "：點過畫面後音效已經解鎖")
        said = []
        for _ in range(60):  # 電腦玩家打牌會報牌；輪到自己就隨便打一張
            p.wait_for_timeout(500); said = p.evaluate("() => window.__voice.said")
            if len(said) >= 4: break
            p.evaluate("() => { const q = s => document.querySelector(s); const b = q('[data-a=introGo],[data-a=introReady]') || q('[data-a=mjPass]') || [...document.querySelectorAll('.mj-acts button, .mj-bar button')].find(x => /^過/.test(x.innerText.trim())); if (b) return b.click(); const t = [...document.querySelectorAll('.mj-hand.mine button.mj:not([disabled])')].pop(); if (t) { t.click(); setTimeout(() => { const y = [...document.querySelectorAll('.mj-hand.mine button.mj:not([disabled])')].pop(); y && y.click(); }, 120); } }")
        v = p.evaluate("() => window.__voice"); check(len(said) >= 4, "%s：有報牌 %s（被擋 %d、被吃掉 %d）" % (name, json.dumps([x[0] for x in said[:6]], ensure_ascii=False), v["refused"], v["lost"]))
        check(v["lost"] == 0, name + "：前一句沒念完就換下一句，也不會被吃掉")
        # 連著念三句（前一句沒念完就換）：最後一句一定要念出來
        p.wait_for_timeout(1200); n = p.evaluate("() => { const n = window.__voice.said.length; window.MK_FX.say('一萬', 1); setTimeout(() => window.MK_FX.say('二筒', 2), 60); setTimeout(() => window.MK_FX.say('碰', 3, true), 120); return n; }"); p.wait_for_timeout(700)
        w = p.evaluate("() => window.__voice"); check(["碰"] == [x[0] for x in w["said"][n:]][-1:] and w["lost"] == 0, name + "：連續報牌，最後一句有念完 " + json.dumps([x[0] for x in w["said"][n:]], ensure_ascii=False))
        # 切到別的 App 再回來：下一次點畫面會重新解鎖，不會從此沒聲音
        p.evaluate("() => document.dispatchEvent(new Event('visibilitychange'))"); n = p.evaluate("() => window.__voice.said.length"); hit(".nx-top [data-a=nxMenu], [data-a=nxMenu]"); p.wait_for_timeout(500)
        note = p.evaluate("() => (document.querySelector('.vo-note') || {}).innerText || ''"); check("東風" in note, name + "：選單有試播說明「%s」" % note)
        hit("[data-a=mjVoice][data-v='1']"); p.wait_for_timeout(900); check("東風" in [x[0] for x in p.evaluate("() => window.__voice.said")[n:]], name + "：點「開」會試播東風")
        p.screenshot(path="/tmp/wd/voice_%s.png" % ("m" if touch else "d"))
        if touch: check(all(x[1] == "美佳" for x in said), "手機固定用一般的台灣中文語音 " + str({x[1] for x in said}))
        c.close()
    # 沒有語音的瀏覽器（Android 的 LINE 內建瀏覽器）：不出錯，選單要說明
    urllib.request.urlopen(BASE + "/_reset"); c = br.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); c.add_init_script("delete window.speechSynthesis; Object.defineProperty(window, 'speechSynthesis', { value: undefined }); window.SpeechSynthesisUtterance = undefined;"); p = c.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(BASE); r = p.evaluate("() => { window.MK_FX.say('一萬', 0); window.MK_MJX.voice(true); return window.MK_MJX.voiceNote(); }"); check("Safari" in r and "不支援" in r, "沒有語音的瀏覽器：" + r); c.close()
    check(not errs, "沒有頁面錯誤 " + json.dumps(errs, ensure_ascii=False)); br.close()
print("\n全部通過 ✅" if not bad else "\n%d 項沒過 ❌" % len(bad)); sys.exit(1 if bad else 0)
