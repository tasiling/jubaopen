"""花磚物語：2、3、4 個位子各玩一整局（1 位真人點畫面，其他是電腦）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist
檢查：輪到自己時不用捲動、不能放的行寫出原因、每一輪的結算分數和遊戲資料一致、最後的排名和分數一致、沒有 JS 錯誤。
電腦的回合直接叫 M.azul.botTurn 代拿，不等思考時間，整局跑得比較快。"""
import sys, time, re, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/tmp/rshots/"; __import__("os").makedirs(SHOTS, exist_ok=True)
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def num(t):
    m = re.findall(r"[−+-]?\d+", t.replace("−", "-"))  # 取最後一個數字：合計那一行前面可能有「總分不會低於 0」
    return int(m[-1]) if m else 0

BOT = """() => MK_TEST_ROOM((r, M) => { const ms = r.ms; if (r.status === 'playing' && ms.step === 'pick' && String(ms.turn).startsWith('bot')) { r.clearTimer(); M.azul.botTurn(r, ms.turn); } })"""
ME = "() => MK_TEST_ROOM((r) => { const id = r.players[0].id; return { score: r.ms.P[id].score, status: r.status, round: r.ms.round, scores: r.ms.order.map(p => r.ms.P[p].score) }; })"

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for seats, vp in ((2, (390, 664)), (3, (1280, 720)), (4, (360, 740))):
        urllib.request.urlopen(BASE + "/_reset")
        p = br.new_context(viewport={"width": vp[0], "height": vp[1]}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE)
        p.evaluate("m => localStorage.setItem('mk_lastMode', m)", "azul"); p.fill("#name", "全零"); p.click("[data-a=create]")
        p.wait_for_selector(".lobby-code", timeout=8000)
        p.click('[data-a=setBots][data-v="%d"]' % (seats - 1)); p.wait_for_timeout(400)
        p.click("[data-a=start]")
        p.wait_for_selector(".ax-app", timeout=10000)
        tag = "花磚物語 %d 個位子（%d×%d）：" % (seats, vp[0], vp[1])
        check(p.locator(".ax-fac").count() == {2: 5, 3: 7, 4: 9}[seats], tag + "工坊數量對")
        check(p.locator(".ax-op").count() == seats - 1, tag + "看得到其他 %d 位玩家" % (seats - 1))
        turns = sums = scroll_bad = why_bad = sum_bad = sum_scroll = eg_sums = 0
        t0 = time.time(); ended = False; shot_turn = shot_sum = False
        while time.time() - t0 < 300:
            st = p.evaluate(ME)
            if st["status"] == "ended":
                ended = True; break
            if p.locator("#axs-next").count():  # 這一輪結束
                sums += 1
                vals = [num(x) for x in p.locator("#axs-tot dd").all_inner_texts()]
                sc = [num(x) for x in p.locator(".ax-sscore .ax-chip").all_inner_texts()]
                clamp = p.locator(".ax-clamp").count() > 0
                ok = len(vals) == 3 and (vals[0] + vals[1] == vals[2] or clamp) and len(sc) == 3 and sc[1] - sc[0] == vals[2] and sc[1] == st["score"]
                if not ok: sum_bad += 1; print("  結算對不上：", vals, sc, st["score"])
                if p.evaluate("document.body.classList.contains('eg-active')"): eg_sums += 1  # 上方有終局預警條時也要放得下
                if p.evaluate("document.scrollingElement.scrollHeight > innerHeight + 1"): sum_scroll += 1
                if not shot_sum: p.wait_for_timeout(2500); p.screenshot(path=SHOTS + "azul_sum_%d.png" % seats); shot_sum = True
                p.click("#axs-next"); p.wait_for_timeout(150); continue
            if p.locator(".ax-turn.ax-mine").count() and p.locator(".ax-tb").count():
                turns += 1
                if p.evaluate("document.scrollingElement.scrollHeight > innerHeight + 1"): scroll_bad += 1
                p.locator(".ax-tb").first.click(); p.wait_for_timeout(120)
                if p.locator(".ax-me .ax-ln.ax-no").count() != p.locator(".ax-me .ax-ln.ax-no .ax-why").count(): why_bad += 1
                if not shot_turn and seats == 4: p.screenshot(path=SHOTS + "azul_turn_%d.png" % seats); shot_turn = True
                ok = p.locator(".ax-me .ax-ln.ax-ok")
                if ok.count(): ok.last.click()
                else: p.click("#axb-floor")
                p.wait_for_timeout(250); continue
            p.evaluate(BOT); p.wait_for_timeout(150)
        check(ended, tag + "整局玩完（%d 輪，自己拿了 %d 次）" % (st["round"], turns))
        check(turns > 0 and scroll_bad == 0, tag + "輪到自己時都不用捲動（%d 次裡有 %d 次要捲）" % (turns, scroll_bad))
        check(why_bad == 0, tag + "不能放的行都寫出原因")
        check(sums >= 1 and sum_bad == 0, tag + "每一輪的結算分數和遊戲資料一致（%d 輪）" % sums)
        check(sum_scroll == 0, tag + "這一輪結束的畫面不用捲動（%d 輪裡有 %d 輪要捲，其中 %d 輪上方有終局預警條）" % (sums, sum_scroll, eg_sums))
        check(p.locator(".ax-rank li").count() == seats or (p.wait_for_timeout(6000) or p.locator(".ax-rank li").count() == seats), tag + "結束畫面的排名有 %d 位" % seats)
        shown = sorted(num(x) for x in p.locator(".ax-rank .ax-sc").all_inner_texts())
        check(shown == sorted(p.evaluate(ME)["scores"]), tag + "排名上的分數和遊戲資料一致")
        check(p.locator("#axe-again").count() == 1 and p.locator("#axe-room").count() == 1, tag + "房主看得到「再玩一次」和「回到房間」")
        p.screenshot(path=SHOTS + "azul_end_%d.png" % seats, full_page=True)
        if seats == 2:
            p.click("#axe-again")
            check(p.wait_for_selector(".ax-facs", timeout=10000) is not None and p.locator(".ax-sum, .ax-end").count() == 0, tag + "再玩一次會開新的一局")
        p.context.close()
    br.close()

errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
