"""瀏覽器整合測試：年代排排站的版面（中間、右邊那一欄的東西不能互相蓋住；時間軸很長、八個人也一樣）。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist；要留截圖就加一個資料夾：python3 test/e2e_timeline_ui.py 資料夾"""
import os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
PHONE = [(375, 667), (375, 812), (390, 844), (412, 915), (768, 1024)]
DESK = [(1024, 768), (1280, 720), (1280, 800), (1440, 900), (1920, 1080)]
errs, fails = [], []
def check(c, label, more=""):
    print(("✔ " if c else "✘ ") + label + ("" if c or not more else "：" + str(more)), flush=True)
    if not c: fails.append(label)
def wait_for(fn, ms=15000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.1)
    return False

# 找出互相蓋住的東西：同一欄裡的區塊兩兩比對（按鈕那一排固定在底部，另外檢查捲到底時不會蓋到最後一項）
LOOK = """() => {
  const R = (e) => e.getBoundingClientRect(), seen = (e) => e.getClientRects().length > 0, bad = [], tag = (e) => e.className || e.tagName;
  const over = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = R(list[i]), b = R(list[j]);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top), x = Math.min(a.right, b.right) - Math.max(a.left, b.left); if (x > 1 && y > 1) bad.push(tag(list[i]) + " × " + tag(list[j]) + " " + Math.round(y)); } };
  const mid = document.querySelector(".nx-mid"), log = document.querySelector(".nx-log"), desk = getComputedStyle(mid).overflowY === "auto", box = desk ? mid : document.scrollingElement;
  const parts = [...mid.querySelectorAll(".stage > *"), ...[...mid.children].filter((e) => !e.classList.contains("stage"))].filter(seen);
  over(parts.filter((e) => !e.classList.contains("acts") && !e.classList.contains("snd-fix"))); // 「無法載入這首歌」的提示本來就會停在最上面，不算
  if (seen(log)) over([...log.children].filter(seen));
  // 每個選項捲到看得到的地方，點下去要真的點到它（不能被小頭像或別的面板擋住）
  const blocked = [...mid.querySelectorAll("button:not([disabled])")].filter(seen).filter((b) => { b.scrollIntoView({ block: "center" }); const r = R(b), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(t && b.contains(t)); }).map((b) => b.textContent.trim().slice(0, 12));
  box.scrollTop = 1e6;
  const acts = parts.find((e) => e.classList.contains("acts")), last = parts.filter((e) => !e.classList.contains("acts")).pop();
  const hide = acts && last ? Math.round(R(last).bottom - R(acts).top) : 0;
  const inFrame = !desk || !last || R(last).bottom <= R(mid).bottom - 20 + 1;
  // 按鈕那一排的底色要和內容一樣寬，後面的選項才不會從兩側露出來
  const peek = acts ? Math.round(Math.max(0, ...parts.filter((e) => !e.classList.contains("snd-fix") && !e.classList.contains("tl-more")).map((e) => Math.max(R(acts).left - 4 - R(e).left, R(e).right - R(acts).right - 4)))) : 0;
  box.scrollTop = 0;
  const all = document.querySelector(".tl-all"), lg = log.querySelector(".log"), inside = (e) => e.scrollWidth <= e.clientWidth + 1;
  return { bad, blocked, peek, hide: acts && last && last !== acts && last.compareDocumentPosition(acts) & 4 ? Math.max(0, hide) : 0, inFrame, wide: Math.max(document.documentElement.scrollWidth - innerWidth, desk ? mid.scrollWidth - mid.clientWidth : 0), // 中間那一欄也不能左右捲
    board: seen(all) ? { rows: all.querySelectorAll(".tl-row").length, h: Math.round(R(all).height), log: Math.round(R(lg).height), bottom: Math.round(R(log).bottom - 20 - R(lg).bottom), fit: inside(all) } : null,
    more: [...document.querySelectorAll(".tl-more")].filter(seen).length, need: mid.scrollHeight - mid.clientHeight };
}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], ignore_default_args=["--hide-scrollbars"])  # 捲軸要照一般電腦那樣顯示出來
    def page():
        p = br.new_context(viewport={"width": 1280, "height": 800}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE); return p
    for names in (("全零", "弟弟"), ("全零", "弟弟", "妹妹", "名字很長的玩家啊", "小安", "小琪", "小林", "阿哲")):
        n = len(names); urllib.request.urlopen(BASE + "/_reset"); ps = [page() for _ in names]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode', 'timeline')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == n); a.click("[data-a=start]")
        for _ in range(60):
            if a.evaluate("MK_UI.S().status") == "playing": break
            for p in ps: p.evaluate("() => { if (MK_UI.S().status === 'intro') MK_UI.post({ t: 'introReady' }); }")
            time.sleep(.3)
        check(wait_for(lambda: a.evaluate("(MK_UI.S().party || {}).step") == "place"), "%d 人：開始排歌" % n)
        a.wait_for_timeout(3500)  # 開場的標題字幕要先收掉
        room = lambda js: a.evaluate("() => MK_TEST_ROOM((r, M) => { const ms = r.ms, T = M.timeline; %s; r.clearTimer(); r.setTimer(9e5, 'x'); return true; })" % js)
        ids = a.evaluate("() => MK_TEST_ROOM((r) => r.players.map((p) => p.id))"); act = a.evaluate("MK_UI.S().party.active"); who = {p.evaluate("MK_UI.S().me"): p for p in ps}
        me, oth = who[act], who[next(i for i in ids if i != act)]

        def look(p, nm):
            for w, h in PHONE + DESK:
                p.set_viewport_size({"width": w, "height": h}); p.wait_for_timeout(200); r = p.evaluate(LOOK); b = r["board"]; desk = (w, h) in DESK
                ok = not r["bad"] and not r["blocked"] and r["hide"] <= 1 and r["inFrame"] and r["wide"] <= 0 and r["peek"] <= 1
                ok = ok and (r["more"] == 0 and b and b["rows"] == n and b["fit"] and b["h"] >= 150 and b["log"] >= 90 and b["bottom"] >= -1 if desk else r["more"] == 1 and not b)
                check(ok, "%d 人・%s %d×%d：沒有東西互相蓋住，時間軸和紀錄都看得到" % (n, nm, w, h), r)
                if SHOTS: p.evaluate("() => { const t = document.getElementById('toast'); if (t) t.style.display = 'none'; }"); p.screenshot(path="%s/%d_%s_%dx%d.png" % (SHOTS, n, nm, w, h))
            p.set_viewport_size({"width": 1280, "height": 800}); p.wait_for_timeout(200)

        room("1"); look(me, "輪到我"); look(oth, "別人的回合")
        # 每個人都排了七首：畫面最長的時候
        room("""const s = r.songs.filter((x) => x.year > 1900 && x.id !== ms.cur.songId).sort((x, y) => (y.title + y.artist).length - (x.title + x.artist).length); let k = 0;
          r.players.forEach((p) => { ms.lines[p.id] = s.slice(k, k += 7).map((x) => ({ id: x.id, title: x.title, artist: x.artist, year: x.year, art: '' })).sort((x, y) => x.year - y.year); r.scores[p.id] = 7; })""")
        wait_for(lambda: me.locator("[data-a=tlPlace]").count() == 8); look(me, "七首・輪到我"); look(oth, "七首・別人的回合")
        me.wait_for_timeout(300)
        me.evaluate("() => { document.querySelector('.tl-all').scrollTop = 60; document.querySelector('.nx-mid').scrollTop = 90; }")
        me.locator("[data-a=tlPlace]").nth(3).click(); me.wait_for_timeout(200)
        check(me.evaluate("[document.querySelector('.tl-all').scrollTop, document.querySelector('.nx-mid').scrollTop].every((x) => x >= 40)"), "%d 人：選了位置，兩邊捲到的地方不會跳回最上面" % n)
        me.set_viewport_size({"width": 390, "height": 844}); me.locator(".tl-more summary").click(); me.wait_for_timeout(200)
        check(me.locator(".tl-more .tl-row:visible").count() == n, "%d 人・手機：點開看得到所有玩家的時間軸" % n); r = me.evaluate(LOOK); check(not r["bad"] and not r["blocked"] and r["wide"] <= 0, "%d 人・手機：點開後沒有東西互相蓋住" % n, r)
        if SHOTS: me.screenshot(path="%s/%d_手機點開.png" % (SHOTS, n), full_page=True)
        me.locator(".tl-more summary").click(); me.set_viewport_size({"width": 1280, "height": 800})
        me.click("[data-a=tlGo]"); wait_for(lambda: oth.locator("[data-a=tlSteal]").count() > 0); room("1"); look(oth, "搶奪"); look(me, "等待搶奪")
        room("T.reveal(r)"); wait_for(lambda: a.locator(".reveal-title").count() == 1); room("1"); look(oth, "公布")
        for p in ps: p.context.close()
    br.close()
check(not errs, "沒有程式錯誤", errs[:3])
print("\n%s" % ("全部通過" if not fails else "失敗 %d 項：" % len(fails) + "、".join(fails)))
sys.exit(1 if fails else 0)
