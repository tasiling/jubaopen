"""瀏覽器測試：風聲的節奏。手上有牌能插手或識破的人，要按過才往下走；真人一下子就決定，也會等其他人確認。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, pathlib, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
import fshelp
BASE = "http://localhost:8800"; SHOTS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/fs5shots"); SHOTS.mkdir(parents=True, exist_ok=True)
fails, errs = [], []
def check(ok, msg):
    print(("✔ " if ok else "✘ ") + msg, flush=True)
    if not ok: fails.append(msg)
def wait_for(fn, ms=5000):
    t0 = time.time()
    while time.time() - t0 < ms / 1000:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.1)
    return False
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); urllib.request.urlopen(BASE + "/_reset")
    def page():
        p = br.new_context(viewport={"width": 390, "height": 664}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE); return p
    a, b = page(), page(); a.evaluate("localStorage.setItem('mk_lastMode','fengsheng')"); a.fill("#name", "全零"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code")
    b.fill("#name", "弟弟"); b.fill("#room", a.inner_text(".lobby-code").strip()); b.click("[data-a=join]"); b.wait_for_selector(".lobby-code"); time.sleep(.6)
    check(a.locator("[data-a=setFsPace]").count() == 2 and "慢慢來" in a.inner_text("[data-a=setFsPace].on"), "大廳可以選節奏，預設慢慢來")
    a.click("[data-a=setFsPace][data-v=fast]"); check(wait_for(lambda: "快一點" in a.inner_text("[data-a=setFsPace].on")), "可以改成快一點"); a.click("[data-a=setFsPace][data-v=slow]"); time.sleep(.4); a.screenshot(path=str(SHOTS / "0_大廳.png"), full_page=True)
    a.click('[data-a=setBots][data-v="1"]'); time.sleep(.5); a.click("[data-a=start]")
    fshelp.to_pick((a, b)); fshelp.pick((a, b)); fshelp.close_intro((a, b))
    def J(js, *_): return a.evaluate("()=>MK_TEST_ROOM((r,M)=>{const ms=r.ms,F=M.fengsheng,pa=r.players[0].id,pb=r.players[1].id,bot=ms.order.filter(p=>p!==pa&&p!==pb)[0];let k=0;const c=(f,col,m)=>({id:'t'+Date.now()%1e6+'_'+(k++),f,c:col,m});" + js + "})")
    SET = "ms.order=[pb,bot,pa];ms.order.forEach(p=>{ms.alive[p]=true;ms.intel[p]=[];ms.char[p]='postman';ms.hand[p]=[c('probe','R','mi')];ms.nerve[p]=0;ms.id[p]='G';ms.mission[p]='loner';});ms.open={};"
    left = lambda p: int(p.inner_text(".tb-clock b"))
    # 情報在電腦面前，我有截獲
    J(SET + "ms.hand[pa]=[c('grab','R','mi')];F.startTurn(r,pb);ms.hand[pb]=[c('probe','R','mi'),c('lock','B','mi')];ms.nerve[pb]=0;ms.nerve[pa]=0;F.send(r,pb,{card:ms.hand[pb][ms.hand[pb].length-1].id});")
    check(wait_for(lambda: a.locator('[data-a="x.letgo"]').count() == 2), "能插手時：有「不插手」和「整份不管」"); check(left(a) >= 17, "有 20 秒可以想（" + str(left(a)) + "）"); time.sleep(.5); a.screenshot(path=str(SHOTS / "1_可以插手.png"))
    time.sleep(5); check(J("return ms.flow&&ms.flow.at===bot;"), "5 秒後電腦還在等，沒有自己往下走")
    a.locator('[data-a="x.letgo"]').first.click(); check(wait_for(lambda: J("return !ms.flow||ms.flow.at!==bot;"), 12000), "按「不插手」後才繼續")
    # 電腦出鎖定，我有識破
    J(SET + "ms.hand[pa]=[c('deny','R','zhi')];F.startTurn(r,bot);ms.hand[bot]=[c('lock','K','zhi')];F.useFunc(r,bot,'lock',{card:ms.hand[bot][0].id,target:pa});")
    check(wait_for(lambda: a.locator('[data-a="x.nodeny"]').count() == 1), "能識破時：有「打出【識破】」和「不識破」"); time.sleep(.5); a.screenshot(path=str(SHOTS / "2_識破.png"))
    time.sleep(5); check(J("return ms.step;") == "counter", "5 秒後還在等我決定"); a.click('[data-a="x.nodeny"]'); check(wait_for(lambda: J("return ms.step!=='counter'&&ms.lockT===pa;"), 5000), "按「不識破」後馬上生效")
    # 弟弟馬上按接收，我有截獲
    J(SET + "ms.hand[pa]=[c('grab','R','mi')];F.startTurn(r,bot);ms.hand[bot]=[c('lock','B','zhi')];ms.nerve[pa]=ms.nerve[pb]=0;F.send(r,bot,{card:ms.hand[bot][0].id,target:pb});")
    b.wait_for_selector('[data-a="x.accept"]'); b.click('[data-a="x.accept"]')
    check(wait_for(lambda: "你決定接收" in b.inner_text(".tb-say") and b.locator('[data-a="x.decline"]').count() == 1 and b.locator('[data-a="x.accept"]').count() == 0), "弟弟按了接收：寫出在等大家確認，還可以改成不收"); time.sleep(.4); b.screenshot(path=str(SHOTS / "3_等大家確認.png"))
    check(wait_for(lambda: "已作出決定" in a.inner_text(".tb-say") and a.locator('[data-a="x.use"][data-v=grab]').count() == 1), "我還來得及截獲，也看得到他已經決定了"); a.screenshot(path=str(SHOTS / "4_他決定了.png"))
    a.click('[data-a="x.use"][data-v=grab]'); check(wait_for(lambda: J("return ms.step==='counter'&&ms.pend.f==='grab';")), "截獲成功打出")
    check(wait_for(lambda: J("return ms.intel[pa].length===1;"), 15000), "情報收到我面前"); check(wait_for(lambda: a.locator(".fs-take").count() == 1 and "你已接收" in a.inner_text(".fs-take")), "牌桌上寫出剛剛是誰收下、內容是什麼"); time.sleep(.5); a.screenshot(path=str(SHOTS / "5_剛剛的結果.png"))
    # 結束畫面：贏家、每個人的身分，房主能再玩一次、其他人等房主；圖片都載得到
    J("ms.id[pa]='R';ms.mission[pa]=null;ms.id[pb]='B';ms.mission[pb]=null;ms.alive[bot]=false;F.finish(r,[pa],'收到第 3 張紅色情報');")
    check(wait_for(lambda: "你獲勝" in a.inner_text(".fz-end h2") and "潛伏戰線獲勝" in b.inner_text(".fz-end h2")), "結束畫面：贏的人看到「你贏了」，其他人看到哪一方獲勝"); check(a.locator(".fz-end li").count() == 3 and a.locator(".fz-end li.win").count() == 1 and "死亡" in a.inner_text(".fz-end .rs"), "結束畫面：列出每個人的身分、獲勝和死亡"); time.sleep(.5); a.screenshot(path=str(SHOTS / "5_結束.png"))
    check(a.evaluate("[...document.images].filter(i=>/fs\\/img/.test(i.src)).every(i=>i.complete&&i.naturalWidth>0)"), "人像圖片都載入了")
    check(b.locator('[data-a="again"]').count() == 0 and "等待房主" in b.inner_text(".fz-again"), "不是房主：寫出等房主決定"); a.click('[data-a="again"]'); check(wait_for(lambda: a.locator(".fz-wait").count() > 0 and b.locator(".fz-wait").count() > 0, 8000), "房主按「再玩一次」，兩個人都回到等待區")
    fshelp.to_pick((a, b)); fshelp.pick((a, b)); check(wait_for(lambda: a.locator(".fs-seat").count() == 3) and a.locator(".fs-intro").count() == 0, "第二場不會再跳一次說明卡")
    br.close()
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過"); sys.exit(1 if fails else 0)
