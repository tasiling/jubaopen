"""瀏覽器整合測試：風聲的膽量和絕招（從畫面上實際按）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, urllib.request
import fshelp
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = "http://localhost:8800"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def wait_for(fn, ms=8000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.2)
    return False

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def page():
        p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.goto(BASE); return p
    urllib.request.urlopen(BASE + "/_reset")
    a, b = page(), page()
    a.evaluate("m => localStorage.setItem('mk_lastMode', m)", "fengsheng"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
    b.fill("#name", "弟弟"); b.fill("#room", a.inner_text(".lobby-code").strip()); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code", timeout=8000)
    wait_for(lambda: a.locator(".list-pl").count() == 2)
    check(a.locator("[data-a=setFsBotLv]").count() == 0, "沒加電腦時不顯示電腦程度")
    a.click("[data-a=setBots][data-v=\"2\"]"); check(wait_for(lambda: a.locator("[data-a=setFsBotLv]").count() == 2), "加了電腦，可以選新手或高手")
    check("on" in a.get_attribute("[data-a=setFsBotLv][data-v=easy]", "class"), "預設是新手")
    a.click("[data-a=setFsBotLv][data-v=hard]"); check(wait_for(lambda: "會唬人" in a.inner_text("#app")), "選了高手，說明跟著改")
    time.sleep(.4); a.click("[data-a=start]")
    a.wait_for_selector(".fz-wait"); check("電腦程度：高手" in a.inner_text(".fz-wait"), "等待區寫出電腦是高手")
    fshelp.to_pick((a, b)); check(a.locator(".fz-pick .fs-sk.u").count() == 1 and "膽量" in a.inner_text(".fz-pick"), "挑角色時看得到絕招和要花的膽量"); fshelp.pick((a, b))
    for p in (a, b): p.wait_for_selector(".fs-intro", timeout=8000)
    check("絕招" in a.inner_text(".fs-intro") and "膽量" in a.inner_text(".fs-intro"), "開局說明有絕招和膽量")
    for p in (a, b): p.click("[data-a=\"x.introOk\"]")
    check(a.locator(".fs-seat .ch").filter(has_text="・").count() == 2, "兩個電腦名字旁邊有個性，真人沒有")
    a.locator(".fs-seat").filter(has_text="・").first.click(); check(wait_for(lambda: "電腦的個性" in a.inner_text(".fs-who")), "點電腦的座位，看得到個性說明"); a.click(".dh button")
    pa, pb = a.evaluate("() => MK_TEST_ROOM(r => [r.players[0].id, r.players[1].id])")
    # 我的回合：換成指定角色，大家的手牌和情報固定
    def turn(ch, nerve, js=""):
        a.evaluate("""([pa, pb, ch, nv]) => MK_TEST_ROOM((r, M) => { const ms = r.ms; let k = 0; const c = (f, col, m) => ({ id: ch + (k++), f, c: col, m });
          ms.order.forEach(p => { ms.alive[p] = true; ms.intel[p] = []; ms.char[p] = 'postman'; ms.nerve[p] = 0; ms.hand[p] = [c('peek', 'R', 'mi'), c('back', 'B', 'wen')]; ms.id[p] = 'G'; ms.mission[p] = 'hoard'; });
          ms.id[pa] = 'R'; ms.id[pb] = 'B'; ms.mission[pa] = ms.mission[pb] = null; ms.open = {}; ms.char[pa] = ch;
          """ + js + """
          M.fengsheng.startTurn(r, pa); ms.nerve[pa] = nv; r.clearTimer(); r.setTimer(60000, 'p_play'); })""", [pa, pb, ch, nerve])
        wait_for(lambda: "作為情報傳出" in a.inner_text(".tb-say") and a.evaluate("() => MK_TEST_ROOM(r => r.ms.turnNo)") > 0); time.sleep(.5)
    G = lambda js: a.evaluate("([pa, pb]) => MK_TEST_ROOM(r => { const ms = r.ms; return " + js + "; })", [pa, pb])
    ult, seat = "[data-a=\"x.ultGo\"]", lambda: a.locator(".fs-seat.can").filter(has_text="弟弟")

    turn("student", 1)
    a.click(".fs-me"); check(wait_for(lambda: a.locator(ult).count() == 0 and "還差 1" in a.inner_text(".fs-who")), "膽量不夠：沒有按鈕，點「技能」看得到還差多少"); a.click(".dh button")
    turn("student", 2); a.click(ult)
    check(G("ms.hand[pb].length") == 2, "按了絕招會先問一次，不會馬上發動")
    a.click("[data-a=\"x.cancel\"]"); check(G("ms.nerve[pa]") == 2, "取消不會扣膽量")
    a.click(ult); a.click("[data-a=\"x.ultSend\"]")
    check(wait_for(lambda: G("ms.hand[pb].length") == 1 and G("ms.nerve[pa]") == 0), "學生遊行：其他人棄 1 張，膽量扣掉")
    check(wait_for(lambda: b.locator(".fs-note.u").count() == 1 and "遊行" in b.inner_text(".fs-note.u")), "別人的畫面看得到用了什麼絕招")

    turn("reporter", 2); a.click(ult); seat().click(); check("弟弟" in a.inner_text(".tb-say"), "頭條：問要猜弟弟哪個身分")
    a.click("[data-a=\"x.ultFac\"][data-v=B]"); check(wait_for(lambda: G("ms.open[pb]") == 1 and "已公開" in b.inner_text(".fs-me")), "猜中：身分公開，弟弟自己也看得到「已公開」")
    check(wait_for(lambda: a.locator(".fs-seat .fid").count() == 1), "座位上直接寫出公開的身分")

    turn("priest", 2); a.click(ult); seat().click(); wait_for(lambda: G("(ms.secret && ms.secret[pa] || []).length") or True); time.sleep(.6); a.click(".fs-me"); check(wait_for(lambda: a.locator(".tb-dlg .fs-sec").count() == 1 and "軍情處" in a.locator(".tb-dlg .fs-sec").inner_html()), "神父懺悔：結果寫在自己的線索裡"); a.click(".dh button")
    check("查看 弟弟" not in b.inner_text("#app"), "別人看不到懺悔的結果")

    turn("shopkeeper", 3); a.click(ult); seat().click(); check(wait_for(lambda: a.locator("[data-a=\"x.lookTake\"]").count() == 2), "黑市商人盤點：看到弟弟的 2 張手牌")
    a.locator("[data-a=\"x.lookTake\"]").first.click(); check(wait_for(lambda: G("ms.hand[pb].length") == 1 and G("ms.step") == "play"), "挑一張拿走")

    turn("gardener", 3, "ms.intel[pb] = [c('lock', 'B', 'zhi'), c('grab', 'K', 'mi')];"); a.click(ult); check(a.locator("[data-a=\"x.ultIntel\"]").count() == 1, "花匠連根拔起：只能選紅藍情報")
    a.click("[data-a=\"x.ultIntel\"]"); check(wait_for(lambda: G("ms.intel[pb].length") == 1), "情報燒掉了")

    turn("chief", 3, "ms.hand[pa] = [c('lock', 'R', 'zhi'), c('grab', 'K', 'mi')]; ms.intel[pb] = [c('lock', 'K', 'zhi'), c('lock', 'K', 'zhi')];"); a.click(ult)
    a.locator(".fs-hand .fs-card.lit").first.click(); check(wait_for(lambda: a.locator(".fs-seat.can").count() == 2) and seat().count() == 0, "特務長栽贓：已經有 2 張假情報的人不能選")
    a.locator(".fs-seat.can").first.click(); check(wait_for(lambda: G("ms.order.filter(p => ms.intel[p].length === 1).length") == 1), "假情報放到別人面前")

    turn("driver", 2); a.click(ult); seat().click(); check(wait_for(lambda: "不能接收" in a.locator(".fs-seat").filter(has_text="弟弟").inner_text()), "飛車手拒載：座位上有標示")
    turn("nightingale", 2); a.click(ult); a.click("[data-a=\"x.ultSend\"]"); wait_for(lambda: G("ms.encore") is True)
    a.locator(".fs-hand .fs-card").first.click(); a.click("[data-a=\"x.sendGo\"]"); wait_for(lambda: G("!!ms.flow"))
    a.evaluate("() => MK_TEST_ROOM((r, M) => M.fengsheng.accept(r, r.ms.flow.at))"); check(wait_for(lambda: "作為情報傳出" in a.inner_text(".tb-say") and G("ms.encore") is False), "夜鶯安可：傳完還能再傳一份")

    # 情報在我面前、在別人面前
    def flow(ch, nerve, js, to_me):
        turn(ch, 0, js)
        a.evaluate("""([pa, pb, ch, nv, me]) => MK_TEST_ROOM((r, M) => { const ms = r.ms, F = M.fengsheng; F.startTurn(r, pb); ms.nerve[pa] = nv; ms.hand[pb].push({ id: 'zz', f: 'burn', c: 'K', m: 'zhi' });
          const o = ms.order.filter(p => p !== pa && p !== pb)[0]; F.send(r, pb, { card: 'zz', target: me ? pa : o }); ms.flowSeq = -1; r.clearTimer(); r.setTimer(60000, 'p_pass'); })""", [pa, pb, ch, nerve, to_me])
        wait_for(lambda: a.locator(".fs-flow").count() == 1); time.sleep(.5)
    flow("butler", 1, "", True); a.click(ult); a.click("[data-a=\"x.ultSend\"]"); check(wait_for(lambda: G("ms.flow && ms.flow.at === pb")), "管家送客：情報退給弟弟")
    check(wait_for(lambda: b.locator("[data-a=\"x.accept\"]").count() == 1 and b.locator("[data-a=\"x.decline\"]").count() == 0 and "必須接收" in b.inner_text(".tb-say")), "弟弟一定要收：沒有「不收」可以按")
    flow("pianist", 2, "", True); a.click(ult); a.locator(".fs-hand .fs-card.lit").first.click(); check(wait_for(lambda: G("ms.hand[pa].some(x => x.id === 'zz')")), "琴師變調：換下來的情報到手上")
    flow("captain", 2, "", False); a.click(ult); check(a.locator(".fs-seat.can").count() == 2 and a.locator(".tb-acts [data-a=\"x.tgt\"]").count() == 1, "船長改航：不能選傳出的人和原本的人"); a.locator(".tb-acts [data-a=\"x.tgt\"]").click(); check(wait_for(lambda: G("ms.flow && ms.flow.at === pa")), "情報移到自己面前")
    flow("decoder", 2, "", False); a.click(ult); a.click("[data-a=\"x.ultSend\"]"); check(wait_for(lambda: b.locator(".fs-flow em").count() == 1 and "已翻開" in a.inner_text(".fs-flow")), "譯電員破解：大家都看到內容")
    flow("dancer", 2, "", False); a.click(ult); a.click("[data-a=\"x.ultSend\"]"); check(wait_for(lambda: "必須接收" in a.inner_text(".fs-flow")), "舞女迷魂：一定要收")
    br.close()
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過")
sys.exit(1 if fails else 0)
