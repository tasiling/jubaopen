"""瀏覽器整合測試：風聲的開局說明、角色卡、最近發生的事、新的試探、技能按鈕。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
import fshelp
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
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
    a, b = page(), page()
    a.evaluate("m => localStorage.setItem('mk_lastMode', m)", "fengsheng"); a.fill("#name", "全零"); a.click("[data-a=create]")
    a.wait_for_selector(".lobby-code", timeout=8000)
    b.fill("#name", "弟弟"); b.fill("#room", a.inner_text(".lobby-code").strip()); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000)
    wait_for(lambda: a.locator(".list-pl").count() == 2)
    a.click("[data-a=setBots][data-v=\"2\"]"); a.wait_for_timeout(400); a.click("[data-a=start]")
    a.wait_for_selector(".fz-wait", timeout=8000); check(a.locator(".fs-pick").count() == 0 and a.locator(".fs-seat").count() == 0 and a.locator('[data-a="x.ready"]').count() == 1, "開局先到等待區，只有標題圖和準備按鈕")
    a.click('[data-a="x.ready"]'); check(wait_for(lambda: "等" in a.inner_text(".fz-wait") and a.locator('[data-a="x.ready"]:not([disabled])').count() == 0), "按了準備，寫出在等其他人"); check(a.locator(".fz-ident").count() == 0, "還有人沒準備好，不會先發身分")
    b.click('[data-a="x.ready"]'); check(wait_for(lambda: a.locator(".fz-ident").count() == 1 and b.locator(".fz-ident").count() == 1), "兩個人都準備好，一起進到身分頁")
    check("秘密身分" in a.inner_text(".fz-ident") or "祕密身分" in a.inner_text(".fz-ident"), "身分頁只講自己的身分和目標")
    for p in (a, b): p.click('[data-a="x.seen"]'); p.wait_for_selector(".fs-pick")
    check(a.locator(".fs-tab").count() == 2 and a.locator(".fz-pick .fs-sk").count() == 3 and any(k in a.inner_text(".fz-pick") for k in ("自動發動", "點選按鈕使用", "手牌當作", "傳情報時")), "挑角色時一次看一位，寫出技能、絕招和神秘人的任務")
    n0 = a.inner_text(".fz-ds strong"); a.locator(".fs-tab").nth(1).click(); check(wait_for(lambda: a.inner_text(".fz-ds strong") != n0 and a.inner_text(".fz-ds strong") in a.inner_text(".fs-pick")), "切到另一位，按鈕跟著換名字")
    # 座位固定成 弟弟、電腦、電腦、全零：弟弟傳的情報先到電腦面前，才輪得到全零的黑貓截獲
    a.evaluate("() => MK_TEST_ROOM((r) => { const ms = r.ms, pa = r.players[0].id, pb = r.players[1].id; ms.order = [pb].concat(ms.order.filter(p => p !== pa && p !== pb), [pa]); })")
    for p in (a, b): p.click(".fs-pick")
    check(wait_for(lambda: a.locator(".fs-intro").count() == 1, 6000), "第一次玩：開局顯示「每回合三步驟」")
    txt = a.inner_text(".fs-intro")
    check(all(k in txt for k in ("出牌", "傳情報", "接收", "假情報", "膽量")), "說明卡寫出三個步驟、假情報和膽量")
    a.screenshot(path=SHOTS + "fs2_intro.png")
    a.click("[data-a=\"x.introOk\"]"); b.click("[data-a=\"x.introOk\"]")
    check(wait_for(lambda: a.locator(".fs-intro").count() == 0), "按「知道了」關掉說明卡")
    me_a, me_b = a.evaluate("() => MK_TEST_ROOM((r) => r.players.map(p => p.id))")
    # 點別人的座位：角色卡
    a.locator(".fs-seat").filter(has_text="弟弟").first.click()
    check(wait_for(lambda: a.locator(".fs-who").count() == 1 and "絕招" in a.inner_text(".fs-who") and "「" in a.inner_text(".fs-who")), "點別人的座位，看得到他的角色技能")
    a.click(".dh button"); check(wait_for(lambda: a.locator(".fs-who").count() == 0), "按「關閉」收起面板")
    # 讓全零出牌：新的試探牌
    a.evaluate("""([pa, pb]) => MK_TEST_ROOM((r, M) => { const ms = r.ms; M.fengsheng.startTurn(r, pa); ms.id[pb] = 'G'; ms.char[pb] = 'shopkeeper';
      ms.hand[pa].push({ id: 'pz', f: 'probe', c: 'R', m: 'mi', pe: 'ddx' }); })""", [me_a, me_b])
    check(wait_for(lambda: "作為情報傳出" in a.inner_text(".tb-say")), "輪到全零")
    pz = a.locator(".fs-hand [data-v=pz]")
    check("抽紅" in pz.inner_text() and "棄" in pz.inner_text() and "神" in pz.inner_text(), "試探牌上寫著三個陣營各要摸還是棄")
    pz.click(); check("作為情報傳出" in a.inner_text(".fs-cp") and "打出【試探】" in a.inner_text(".fs-cp"), "點手牌：寫出這張能做的兩件事"); a.click("[data-a=\"x.play1\"][data-v=probe]")
    a.locator("button.fs-seat.can").filter(has_text="弟弟").click()
    check(wait_for(lambda: a.locator(".fz-mid .fs-fn").count() == 1, 4000), "打出的功能牌顯示牌面")
    check(wait_for(lambda: "所以他是" in a.inner_text("#app"), 26000), "試探結果直接寫出他可能是哪個陣營")
    check("神秘人" in a.inner_text(".fs-note"), "神秘人遇到「神秘人棄」就要棄牌，推得出來")
    check(wait_for(lambda: a.locator(".fs-feed p").count() >= 1), "牌桌下方有剛剛發生的事")
    a.click(".fz-top [data-v=menu]"); a.locator(".tb-dlg [data-v=log]").click(); check(wait_for(lambda: "試探" in a.inner_text(".tb-dlg")), "紀錄裡看得到誰出了什麼牌"); a.click(".dh button")
    a.screenshot(path=SHOTS + "fs2_play.png", full_page=True)
    # 技能按鈕：黑貓在別人傳情報時可以用黑牌截獲
    a.evaluate("""([pa, pb]) => MK_TEST_ROOM((r, M) => { const ms = r.ms; ms.char[pa] = 'blackcat'; ms.used[pa] = {};
      M.fengsheng.startTurn(r, pb); const card = { id: 'zz', f: 'lock', c: 'B', m: 'mi' }; ms.hand[pb].push(card);
      M.fengsheng.send(r, pb, { card: 'zz' }); ms.hand[pa] = [{ id: 'kk', f: 'deny', c: 'K', m: 'zhi' }, { id: 'rr', f: 'burn', c: 'R', m: 'zhi' }]; r.clearTimer(); })""", [me_a, me_b])
    check(wait_for(lambda: a.locator("[data-a=\"x.asMode\"][data-v=grab]").count() == 1), "黑貓：別人傳情報時出現「夜襲」技能按鈕")
    a.click("[data-a=\"x.asMode\"][data-v=grab]")
    check(wait_for(lambda: a.locator(".fs-hand .fs-card.lit").count() == 1 and a.locator(".fs-hand .fs-card.dim").count() == 1), "按技能後，能用的黑牌亮起來")
    a.locator(".fs-hand [data-v=kk]").click()
    check(wait_for(lambda: a.evaluate("() => MK_TEST_ROOM((r) => r.ms.pend && r.ms.pend.f)") == "grab", 4000), "黑牌當【截獲】打出")
    check(wait_for(lambda: "黑貓・夜襲" in a.inner_text("#app"), 4000), "紀錄寫出用了哪個角色的技能")
    a.close(); b.close()
    br.close()

errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
