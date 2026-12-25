"""音樂賓果的換歌卡（道具牌）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import re, sys, time, urllib.request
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
        p = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2).new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE); return p
    a = page()
    a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code")
    a.click("[data-a=lobbyTab][data-v=listen]"); a.click("[data-a=pickGame][data-v=bingo]"); a.wait_for_timeout(300)
    check(a.locator("[data-a=setBgSwaps]").count() == 4 and "on" in (a.get_attribute("[data-a=setBgSwaps][data-v='2']", "class") or ""), "等待室：換歌卡設定，預設每人 2 張")
    a.click("[data-a=setBgSwaps][data-v='1']"); a.wait_for_timeout(400)
    check("on" in (a.get_attribute("[data-a=setBgSwaps][data-v='1']", "class") or ""), "等待室：可以改成每人 1 張")
    a.click("[data-a=start]"); a.wait_for_selector(".bingo-card", timeout=15000); a.wait_for_timeout(500)
    check(a.locator(".bg-item:visible").count() == 1 and "× 1" in a.inner_text(".nx-mid .bg-item") and a.locator(".nx-mid .bg-item [data-a=bgSwapMode]").is_disabled(), "遊戲中：道具欄顯示換歌卡 ×1，還沒有錯過的歌時不能用")
    # 讓第一首就是我卡上第 0 格的歌，然後快轉到公布
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, me = r.players[0].id, c0 = ms.cards[me][0];
        ms.calls = [c0].concat(ms.calls.filter(x => x !== c0)); ms.ci = -1; M.bingo.next(r); M.bingo.timer(r, 'p_call'); })""")
    a.wait_for_timeout(900)
    check(a.locator(".bingo-cell.missed").count() == 1 and "錯過" in a.inner_text(".bingo-cell >> nth=0"), "公布後，沒圈到的那格標成「錯過」")
    title0 = a.inner_text(".bingo-cell >> nth=0 >> .t")
    a.click(".nx-mid .bg-item [data-a=bgSwapMode]"); a.wait_for_timeout(300)
    check(a.locator(".bingo-card.swapping").count() == 1 and a.locator("[data-a=bgSwap]").count() == 1, "按「使用」後只有錯過的格子可以點")
    a.screenshot(path="/tmp/rshots/bingo_swap.png")
    a.click("[data-a=bgSwap]"); a.wait_for_timeout(900)
    title1 = a.inner_text(".bingo-cell >> nth=0 >> .t")
    check(title1 != title0 and a.locator(".bingo-cell.fresh").count() == 1 and "新歌" in a.inner_text(".bingo-cell >> nth=0"), "換成新歌：〈%s〉→〈%s〉" % (title0, title1))
    check("× 0" in a.inner_text(".nx-mid .bg-item") and "用完了" in a.inner_text(".nx-mid .bg-item") and "換歌卡 0" in a.inner_text(".nx-mid .uno-seats"), "換歌卡剩 0 張，大家看得到")
    a.screenshot(path="/tmp/rshots/bingo_after.png")
    a.click("[data-a=rulesToggle]") if a.locator("[data-a=rulesToggle]").count() else None
    a.wait_for_timeout(300)
    check(a.locator("#rules, .rules-card").count() == 0 or "換歌卡" in a.inner_text("body"), "規則裡有寫換歌卡")
    # 有人賓果：這首歌照常播完、公布歌名，才公布贏家；播歌的時候格子的位置不能動
    urllib.request.urlopen(BASE + "/_reset").read(); ps = []
    for n in ("全零", "弟弟", "妹妹"):
        p = br.new_context(viewport={"width": 375, "height": 667}).new_page(); p.route(re.compile(r"^https://[^/]*(itunes\.apple|mzstatic|dzcdn)"), lambda r: r.fulfill(path="/tmp/mk_preview.m4a", content_type="audio/mp4", headers={"access-control-allow-origin": "*"})); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE); p.evaluate("localStorage.setItem('mk_lastMode', 'bingo')"); p.fill("#name", n)
        if not ps: p.click("[data-a=create]"); p.wait_for_selector(".lobby-code"); code = p.inner_text(".lobby-code").strip()
        else: p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code")
        ps.append(p)
    a, b, c = ps; a.wait_for_timeout(1500); a.click("[data-a=start]"); a.wait_for_selector(".bingo-card", timeout=30000)
    a.evaluate("""() => MK_TEST_ROOM((r, M) => { const ms = r.ms, P = r.players.map(p => p.id), card = ms.cards[P[0]].slice(); ms.need = 2;
        [[0, 1, 2, 4, 5, 6, 7], [0, 1, 2, 4, 5, 6, 7], [0, 1]].forEach((l, i) => { ms.cards[P[i]] = card.slice(); ms.marks[P[i]] = {}; ms.locks[P[i]] = {}; l.forEach(k => ms.marks[P[i]][k] = true); });
        ms.tense = M.bingo.tension(r); ms.calls = [card[3]].concat(ms.calls.filter(x => x !== card[3])); ms.ci = -1; M.bingo.next(r); })""")
    [p.wait_for_selector("#egBar", timeout=9000) for p in ps]; a.wait_for_timeout(1500); top = lambda: [p.evaluate("Math.round(document.querySelector('.bingo-card').getBoundingClientRect().top)") for p in ps]; t0 = top()
    b.click(".bingo-cell >> nth=3"); a.wait_for_timeout(1200)
    check(all("弟弟 賓果！" in p.inner_text(".px .head") for p in ps) and c.evaluate("MK_UI.S().status") == "playing", "有人連成兩條線：大家看到「弟弟 賓果！」，歌繼續播")
    check("還可以繼續圈選" in c.inner_text(".px") and "還可以繼續圈選" not in b.inner_text(".px") and top() == t0, "還沒賓果的人可以繼續圈選，格子的位置沒有跳動（%s → %s）" % (t0, top()))
    a.click(".bingo-cell >> nth=3"); a.wait_for_timeout(1200); check(c.locator(".bgx-chip").count() >= 1 and "賓果！連成 2 條線" in c.inner_text("#bgFx"), "其他人收到「賓果！連成 2 條線」的通知"); check("全零、弟弟 賓果！" in c.inner_text(".px .head") and top() == t0, "同一首歌第二個人也賓果")
    check(c.locator(".nx-mid [data-a=bgSwapMode][disabled]").count() == 1, "已經有人賓果：換歌卡不能再用")
    a.evaluate("() => MK_TEST_ROOM(r => r.setTimer(50, 'p_call'))"); a.wait_for_timeout(1500); check("剛剛是" in c.inner_text(".px .head") and "賓果！" in c.inner_text(".bg-sound") and c.evaluate("MK_UI.S().status") == "playing", "歌播完先公布歌名")
    c.wait_for_selector(".bgx-fin", timeout=9000); c.wait_for_timeout(1700); t = c.inner_text(".bgx-fin"); check("全零、弟弟" in t and "連成 2 條線，一起獲勝" in t and c.locator(".bgx-fin .wn .fc").count() == 2, "接著大家看到「賓果」收尾，兩位贏家都在上面"); c.screenshot(path="/tmp/rshots/bingo_fin.png")
    c.wait_for_selector(".overlay:has(.ov-in)", timeout=15000); c.wait_for_timeout(500); t = c.inner_text(".overlay:has(.ov-in)"); check("一起獲勝" in t and "2 條線" in t and "圈 8 格" in t, "再公布贏家，列出連線數和圈選的格數")
    c.screenshot(path="/tmp/rshots/bingo_end.png")
    br.close()
errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有頁面錯誤" + ("：" + " | ".join(errs[:3]) if errs else ""))
print("\n失敗：" + str(len(fails)) if fails else "\n全部通過")
sys.exit(1 if fails else 0)
