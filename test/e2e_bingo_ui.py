"""瀏覽器整合測試：音樂賓果的版面和連線畫面（連成線的格子、差一格、光束和大字、別人連線的通知、「賓果」收尾、結算寫幾條線）。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist；要留截圖就加一個資料夾：python3 test/e2e_bingo_ui.py 資料夾"""
import os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
PHONE = [(375, 667), (375, 812), (390, 844), (412, 915), (768, 1024)]
DESK = [(1024, 768), (1280, 720), (1280, 800), (1440, 900), (1920, 1080)]
LONG = ["是不是這樣的夜晚你才會這樣的想起我", "We Are Never Ever Getting Back Together", "羞答答的玫瑰靜悄悄地開", "I Hate Myself Sometimes", "九百九十九朵玫瑰", "刻在我心底的名字", "想自由", "Super Star"]
errs, fails = [], []
def check(c, label, more=""):
    print(("✔ " if c else "✘ ") + label + ("" if c or not more else "：" + str(more)), flush=True)
    if not c: fails.append(label)
def wait_for(fn, ms=9000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.05)
    return False

LOOK = """() => {
  const R = (e) => e.getBoundingClientRect(), seen = (e) => e && e.getClientRects().length > 0, mid = document.querySelector(".nx-mid"), log = document.querySelector(".nx-log"), desk = getComputedStyle(mid).overflowY === "auto", bad = [];
  const cells = [...document.querySelectorAll(".bingo-cell")], hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5;
  const linesOf = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; };
  cells.forEach((c, i) => { const t = c.querySelector(".t"), a = c.querySelector(".a"), k = c.querySelector(".ck, .bg-tag"), b = R(c), fs = parseFloat(getComputedStyle(t).fontSize);
    if (t.scrollHeight > t.clientHeight + 2) bad.push(i + " 歌名被切掉 " + t.textContent);
    if (t.scrollWidth > t.clientWidth + 1) bad.push(i + " 歌名太寬 " + t.textContent);
    if (R(a).bottom > b.bottom - 1 || R(t).top < b.top + 1) bad.push(i + " 字超出格子");
    // 字的上下有空白，用字面高度算有沒有碰到勾勾或標籤
    if (k) linesOf(t).forEach((r) => { const pad = (r.height - fs) / 2, box = { left: r.left, right: r.right, top: r.top + Math.max(0, pad), bottom: r.bottom - Math.max(0, pad) }; if (hit(box, R(k))) bad.push(i + " " + (k.textContent || "勾勾") + "蓋到歌名 " + t.textContent); }); });
  const card = R(document.querySelector(".bingo-card")), px = R(mid.querySelector(".stage > .px")); if (px.bottom > card.top + 1) bad.push("標題區和賓果卡重疊");
  const side = [...document.querySelectorAll(".bg-item")].filter(seen).length, mini = [...document.querySelectorAll(".players .bg-mini")].filter(seen);
  const pl = document.querySelector(".nx-main > .players"), fs = (q) => cells.filter((c) => c.matches(q)).map((c) => parseFloat(getComputedStyle(c.querySelector(".t")).fontSize));
  return { bad, desk, side, mini: mini.length, miniOver: mini.some((m) => { const p = m.closest(".pl"), n = p.querySelector(".nm"); const r = document.createRange(); r.selectNodeContents(n); return hit(R(m), R(p.querySelector(".pv"))) || R(n).right > R(m).left + 1; }),
    wide: Math.max(document.documentElement.scrollWidth - innerWidth, desk ? mid.scrollWidth - mid.clientWidth : 0), min: Math.min(...fs(".bingo-cell")), short: Math.min(...fs(":not(.m):not(.l)")), m: Math.min(...fs(".m")), art: Math.min(...cells.map((c) => parseFloat(getComputedStyle(c.querySelector(".a")).fontSize))), need: mid.scrollHeight - mid.clientHeight, plNeed: pl.scrollHeight - pl.clientHeight, cardH: Math.round(card.height), cell: Math.round(R(cells[0]).height) };
}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], ignore_default_args=["--hide-scrollbars"])  # 捲軸要照一般電腦那樣顯示出來
    def page(w=1280, h=800):
        p = br.new_context(viewport={"width": w, "height": h}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.goto(BASE); return p
    def start(names, need):
        urllib.request.urlopen(BASE + "/_reset"); ps = [page() for _ in names]; a = ps[0]; n = len(names)
        a.evaluate("localStorage.setItem('mk_lastMode', 'bingo')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait_for(lambda: a.locator(".list-pl").count() == n); a.evaluate("(n) => MK_UI.post({ t: 'settings', questions: n })", need); time.sleep(.4); a.click("[data-a=start]")
        for _ in range(60):
            if a.evaluate("MK_UI.S().status") == "playing": break
            for p in ps: p.evaluate("() => { if (MK_UI.S().status === 'intro') MK_UI.post({ t: 'introReady' }); }")
            time.sleep(.3)
        wait_for(lambda: a.locator(".bingo-card").count() == 1); a.wait_for_timeout(3500)  # 開場的標題字幕要先收掉
        return ps
    # 擺好局面：nm 這個人圈了哪幾格、現在放的是他的第幾格（不放聲音，免得等歌曲載入）
    def put(a, nm, marks, cell, js=""):
        a.evaluate("""([nm, marks, cell, js]) => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players.find((p) => p.name === nm).id; ms.marks[me] = {}; marks.forEach((i) => { ms.marks[me][i] = true; }); r.scores[me] = M.bingo.lines(ms.marks[me]) * 100 + marks.length; ms.locks[me] = {};
          const c = ms.cards[me][cell]; ms.calls = ms.calls.filter((x) => x !== c); ms.calls.splice(ms.ci, 0, c); ms.cur = { id: c, clip: null }; ms.step = 'listen'; ms.swapped = null; new Function('r', 'ms', 'me', js)(r, ms, me); r.clearTimer(); r.setTimer(9e5, 'x'); })""", [nm, marks, cell, js]); time.sleep(.5)
    def play_out(a):  # 歌播完 → 公布歌名 → 結束
        a.evaluate("() => MK_TEST_ROOM(r => r.setTimer(30, 'p_call'))"); ok = wait_for(lambda: "剛剛是" in a.inner_text(".stage .head") and a.evaluate("MK_UI.S().status") == "playing"); a.wait_for_timeout(300); a.evaluate("() => MK_TEST_ROOM(r => r.setTimer(30, 'p_next'))"); return ok
    hideToast = "() => { const t = document.getElementById('toast'); if (t) t.style.display = 'none'; }"
    def look(p, nm, n, sizes=PHONE + DESK):
        for w, h in sizes:
            p.set_viewport_size({"width": w, "height": h}); p.wait_for_timeout(250); r = p.evaluate(LOOK); desk = (w, h) in DESK
            ok = not r["bad"] and r["wide"] <= 0 and r["side"] == 1 and (r["mini"] == n and not r["miniOver"] if desk else r["mini"] == 0)
            check(ok, "%s %d×%d：歌名沒有被切掉或蓋住，版面沒有重疊" % (nm, w, h), r)
            if desk: check(r["min"] >= 18 and r["short"] >= 22 and r["m"] >= 20 and r["art"] >= 15, "%s %d×%d：字比原本（歌名 18、歌手 15）大" % (nm, w, h), r)
            if desk and h >= 800 and "長歌名" not in nm and "快圈滿" not in nm: check(r["need"] <= 1 and r["plNeed"] <= 1, "%s %d×%d：不用捲動就看得到整張卡" % (nm, w, h), r)
            if SHOTS: p.evaluate(hideToast); p.screenshot(path="%s/%s_%dx%d.png" % (SHOTS, nm, w, h))
        p.set_viewport_size({"width": 1280, "height": 800}); p.wait_for_timeout(200)

    # ── 四個人，先連成兩條線獲勝 ──
    ps = start(("全零", "弟弟", "妹妹", "小安"), 2); a, b = ps[0], ps[1]
    put(a, "弟弟", [4, 5, 6, 10], 7); put(a, "全零", [0, 1, 2, 5, 10], 3)
    check(a.locator(".bingo-cell.win").count() == 0 and a.locator(".bl").count() == 0 and a.locator(".bg-lamps .on").count() == 0, "還沒連線：沒有紅色的格子，燈都沒亮")
    near = a.evaluate("[...document.querySelectorAll('.bingo-cell')].map((c, i) => c.classList.contains('near') ? i : -1).filter((i) => i >= 0)")
    check(near == [3, 15] and "差一格" in a.locator(".bingo-cell").nth(3).inner_text(), "只差一格就連線的兩格標出「差一格」", near)
    look(a, "差一格", 4)
    for p in ps: p.evaluate("window.MK_BGLOG = []")
    a.locator(".bingo-cell").nth(3).click()
    check(wait_for(lambda: a.locator(".bgx-beam").count() == 1), "連成一條線：光束掃過去")
    if SHOTS: a.wait_for_timeout(200); a.screenshot(path=SHOTS + "/連線_光束.png")
    check(wait_for(lambda: a.locator(".bgx-sign").count() == 1 and "還差 1 條線" in a.inner_text(".bgx-sign") and a.evaluate("document.querySelector('.bgx-sign img').naturalWidth") > 0), "大字「連線」：還差 1 條線")
    if SHOTS: a.wait_for_timeout(650); a.screenshot(path=SHOTS + "/連線_大字.png")
    check(a.locator(".bingo-cell.win").count() == 4 and a.locator(".bl.h").count() == 1 and a.locator(".bg-lamps .on").count() == 1, "連成的四格變紅、有金線串起來、亮一盞燈")
    check(wait_for(lambda: b.locator(".bgx-chip").count() == 1 and "全零" in b.inner_text(".bgx-chip") and "連成 1 條線" in b.inner_text(".bgx-chip")), "其他玩家看到「全零 連成 1 條線」")
    if SHOTS: b.wait_for_timeout(350); b.screenshot(path=SHOTS + "/別人連線.png")
    check(b.locator(".bgx-sign").count() == 0 and "1 線" in b.locator(".players .pl").nth(0 if b.locator(".players .pl .fc").nth(0).get_attribute("title") == "全零" else 1).inner_text(), "別人的畫面不跳大字，左邊寫 1 線")
    check(wait_for(lambda: a.locator("#bgFx > *").count() == 0, 5000), "特效播完會收掉"); look(a, "連成一條", 4)
    a.reload(); wait_for(lambda: a.locator(".bingo-card").count() == 1); a.wait_for_timeout(500)
    check(a.locator("#bgFx > *").count() == 0 and a.locator(".bingo-cell.win").count() == 4, "重新整理：線還在，不會再播一次特效")
    wait_for(lambda: a.evaluate("!!MK_TEST_ROOM(() => true)"), 15000)
    put(a, "全零", [0, 1, 2, 3, 5, 10, 12, 9], 15, "ms.locks[me][8] = ms.ci + 3;"); look(a, "一條線加鎖住", 4, [(390, 844), (1280, 800)])
    # 最後一格：先看到連線，再跳「賓果」，最後才是結算
    for p in ps: p.evaluate("window.MK_BGLOG = []")
    a.locator(".bingo-cell").nth(15).click()
    check(wait_for(lambda: a.locator(".bingo-cell.win").count() == 7 and a.locator("svg.bl").count() == 1 and a.locator(".overlay:has(.ov-in)").count() == 0), "贏的那一格圈起來、斜線連起來，還沒跳到結算")
    if SHOTS: a.wait_for_timeout(250); a.screenshot(path=SHOTS + "/賓果_光束.png")
    check(wait_for(lambda: a.locator(".bgx-sign").count() == 1 and "播完就公布結果" in a.inner_text(".bgx-sign") and "bgw-bingo" in a.locator(".bgx-sign img").get_attribute("src")) and a.evaluate("MK_UI.S().status") == "playing", "歌還在播：自己看到大字「賓果」，遊戲還沒結束")
    if SHOTS: a.wait_for_timeout(350); a.screenshot(path=SHOTS + "/賓果_歌還在播.png")
    check("賓果！" in b.inner_text(".stage .head") and "還可以繼續圈選" in b.inner_text(".stage .desc"), "其他人看到誰賓果，還可以繼續圈選")
    look(a, "賓果歌還在播", 4, [(375, 667), (390, 844), (1280, 800)]); check(play_out(a), "歌播完先公布歌名")
    check(wait_for(lambda: all(p.locator(".bgx-fin").count() == 1 and p.evaluate("document.querySelector('.bgx-fin .sg').naturalWidth") > 0 and "全零" in p.inner_text(".bgx-fin") and "連成 2 條線" in p.inner_text(".bgx-fin") for p in ps)), "每個人都看到「賓果」、誰贏、連成幾條線")
    check(a.locator("#egBanner").count() == 0, "不會再疊一張「本局結束」")
    if SHOTS: a.wait_for_timeout(1900); a.screenshot(path=SHOTS + "/賓果_電腦.png"); b.screenshot(path=SHOTS + "/賓果_別人.png")
    check(wait_for(lambda: a.locator(".overlay:has(.ov-in)").count() == 1 and a.locator(".bgx-fin").count() == 0), "收尾播完換成結算")
    t = a.inner_text(".overlay:has(.ov-in)"); check("2 條線" in t and "圈 9 格" in t and " 分" not in t, "結算寫連成幾條線、圈幾格", t)
    for w, h in ((1280, 800), (1280, 720), (1440, 900)): a.set_viewport_size({"width": w, "height": h}); a.wait_for_timeout(200); n = a.evaluate("(() => { const o = document.querySelector('.overlay:has(.ov-in)'); return Math.max(o.scrollHeight - o.clientHeight, document.documentElement.scrollHeight - innerHeight); })()"); check(n <= 0, "結算 %d×%d：不用捲動" % (w, h), n)
    a.set_viewport_size({"width": 1280, "height": 800}); a.wait_for_timeout(200)
    if SHOTS: a.screenshot(path=SHOTS + "/結算_電腦.png"); a.set_viewport_size({"width": 390, "height": 844}); a.wait_for_timeout(300); a.screenshot(path=SHOTS + "/結算_手機.png")
    for p in ps: p.context.close()

    # ── 八個人、歌名很長、一次連成兩條、整張圈滿 ──
    ps = start(("全零", "弟弟", "妹妹", "名字很長的玩家啊", "小安", "小琪", "小林", "阿哲"), 10); a, b = ps[0], ps[1]
    longs = "const T = %s; ms.cards[me].forEach((id, i) => { r.songs.find((x) => x.id === id).title = T[i %% T.length]; });" % str(LONG).replace("'", '"').replace('Don"t', "Don't")
    put(a, "全零", [1, 2, 3, 4, 8, 12], 0, longs + "ms.locks[me][9] = ms.ci + 3;"); look(a, "八人長歌名", 8)
    check(a.locator(".bingo-cell.near").count() == 0, "整張圈滿才贏：不標差一格"); check("已圈 6 / 16 格" in a.inner_text(".stage .desc"), "標題寫已經圈了幾格")
    for p in ps: p.evaluate("window.MK_BGLOG = []")
    a.locator(".bingo-cell").nth(0).click(); check(wait_for(lambda: a.locator(".bgx-beam").count() == 2), "一格同時完成兩條線：兩道光束")
    check(wait_for(lambda: a.locator(".bgx-sign").count() == 1 and "已圈 7 / 16 格" in a.inner_text(".bgx-sign")), "大字下面寫已圈 7 / 16 格"); wait_for(lambda: a.locator("#bgFx > *").count() == 0, 5000)
    put(a, "全零", list(range(15)), 15); wait_for(lambda: a.locator("#bgFx > *").count() == 0, 9000); look(a, "快圈滿", 8, [(375, 812), (1280, 800)]); a.locator(".bingo-cell").nth(15).click(); a.wait_for_timeout(700); play_out(a)
    check(wait_for(lambda: b.locator(".bgx-fin").count() == 1 and "整張卡圈滿" in b.inner_text(".bgx-fin")), "整張圈滿：收尾寫「整張卡圈滿」")
    check(wait_for(lambda: a.locator(".overlay:has(.ov-in)").count() == 1) and "10 條線" in a.inner_text(".overlay:has(.ov-in)"), "結算寫 10 條線")
    for p in ps: p.context.close()

    # ── 手機、減少動態效果 ──
    ps = start(("全零", "弟弟"), 1); a, b = ps; a.set_viewport_size({"width": 390, "height": 844}); b.context.close()
    put(a, "全零", [3, 6, 9], 12); a.locator(".bingo-cell").nth(12).click(); a.wait_for_timeout(700); play_out(a); check(wait_for(lambda: a.locator(".bgx-fin").count() == 1), "手機：連成一條就賓果")
    a.wait_for_timeout(2600); r = a.evaluate("() => { const k = document.querySelector('.bgx-fin .in').getBoundingClientRect(); return [k.left >= 0, k.right <= innerWidth, k.top >= 0, k.bottom <= innerHeight]; }"); check(all(r), "手機：「賓果」整塊都在畫面裡", r)
    if SHOTS: a.screenshot(path=SHOTS + "/賓果_手機.png")
    a.context.close()
    br.close()
check(not errs, "沒有程式錯誤", errs[:3])
print("\n%s" % ("全部通過" if not fails else "失敗 %d 項：" % len(fails) + "、".join(fails)))
sys.exit(1 if fails else 0)
