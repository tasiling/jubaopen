"""瀏覽器整合測試：畫面上不應該再出現 emoji（表情符號猜歌的提示、撲克牌花色除外）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request, json
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
SCAN = """() => {
  const re = /\\p{Extended_Pictographic}/u, ok = new Set(["♠","♥","♦","♣","✓","↔","™","©","®","⊘","⇄","↻","↺","→","○","↑","↓","←"]);
  const out = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const el = n.parentElement;
    if (!el || el.closest(".emoji-clue,.ke,script,style,#mk-icon-sprite")) continue;
    if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") continue;
    for (const ch of n.textContent) if (re.test(ch) && !ok.has(ch)) out.add(ch);
  }
  return [...out].join("");
}"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2).new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE)
        return p
    def wait_for(fn, ms=8000):
        t0 = time.time()
        while time.time() - t0 < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(0.2)
        return False
    urllib.request.urlopen(BASE + "/_reset")
    ps = [page() for _ in range(3)]
    a = ps[0]
    check(a.evaluate(SCAN) == "", "首頁沒有 emoji：" + a.evaluate(SCAN))
    a.screenshot(path=SHOTS + "emo_home.png")
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
    code = a.inner_text(".lobby-code").strip()
    for p, nm in zip(ps[1:], ["弟弟", "妹妹"]):
        p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
    wait_for(lambda: a.locator(".list-pl").count() == 3)
    modes = a.evaluate("() => [...document.querySelectorAll('[data-a=lobbyTab]:not([data-v=all])')].map(b => b.getAttribute('data-v'))")
    left = {}
    for tab in modes:
        a.click("[data-a=lobbyTab][data-v=%s]" % tab); a.wait_for_timeout(150)
        games = a.evaluate("() => [...document.querySelectorAll('[data-a=pickGame]')].map(b => b.getAttribute('data-v'))")
        for gname in games:
            a.click("[data-a=pickGame][data-v=%s]" % gname); a.wait_for_timeout(120)
            if a.locator("[data-a=setBots]").count(): a.locator("[data-a=setBots]").last.click(); a.wait_for_timeout(100)
            r = a.evaluate(SCAN)
            if r: left["等待室/" + gname] = r
    check(not left, "等待室（每款遊戲的說明和設定）沒有 emoji：" + json.dumps(left, ensure_ascii=False))
    a.click("[data-a=lobbyTab][data-v=poker]"); a.click("[data-a=pickGame][data-v=holdem]"); a.wait_for_timeout(300)
    a.screenshot(path=SHOTS + "emo_lobby.png", full_page=True)
    # 開始幾款遊戲，掃描遊戲畫面
    left = {}
    allg = []
    for tab in modes:
        a.click("[data-a=lobbyTab][data-v=%s]" % tab); a.wait_for_timeout(120)
        allg += [(g, tab) for g in a.evaluate("() => [...document.querySelectorAll('[data-a=pickGame]')].map(b => b.getAttribute('data-v'))")]
    started = 0
    only = [x for x in sys.argv[1].split(",") if x] if len(sys.argv) > 1 else None
    skip = sys.argv[2].split(",") if len(sys.argv) > 2 else []
    for gname, tab in allg:
        if (only and gname not in only) or gname in skip: continue
        try:
            a.click("[data-a=lobbyTab][data-v=%s]" % tab); a.wait_for_timeout(100)
            a.click("[data-a=pickGame][data-v=%s]" % gname); a.wait_for_timeout(200)
            if a.locator("[data-a=setBots]").count(): a.locator("[data-a=setBots]").last.click(); a.wait_for_timeout(150)
            if a.locator("[data-a=start][disabled]").count(): continue
            a.click("[data-a=start]"); time.sleep(2.2); print("  ..." + gname, flush=True)
            started += 1
            for i, p in enumerate(ps):
                r = p.evaluate(SCAN)
                if r: left[gname + "/" + str(i)] = r
            if gname in ("liarbar", "roach", "letter", "nimmt", "undercover", "bingo"): ps[0].screenshot(path=SHOTS + "emo_" + gname + ".png", full_page=True)
            a.evaluate("window.MK_TEST_END && window.MK_TEST_END()"); time.sleep(0.8)
            r = a.evaluate(SCAN)
            if r: left[gname + "/結算"] = r
            a.click("[data-a=restart]"); a.wait_for_selector(".lobby-code", timeout=8000)
        except Exception as e:
            left[gname + "/錯誤"] = str(e)[:80]
            try:
                a.evaluate("window.MK_TEST_END && window.MK_TEST_END()"); time.sleep(0.8); a.click("[data-a=restart]"); a.wait_for_selector(".lobby-code", timeout=8000)
            except Exception: pass
    print("  開始過 %d 款遊戲" % started)
    check(not left, "遊戲畫面沒有 emoji：" + json.dumps(left, ensure_ascii=False))
    errs2 = [e for e in errs if "favicon" not in e]
    check(not errs2, "沒有頁面錯誤" + ("：" + " | ".join(errs2[:3]) if errs2 else ""))
    br.close()
print("\n失敗：" + str(len(fails)) if fails else "\n全部通過")
sys.exit(1 if fails else 0)
