"""瀏覽器測試：風聲的選牌（好幾張識破、調虎離山時選要用哪一張）、管家的送客按鈕。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, pathlib, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
import fshelp
BASE = "http://localhost:8800"; SHOTS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/fs7shots"); SHOTS.mkdir(parents=True, exist_ok=True)
fails, errs = [], []
def check(ok, msg):
    print(("✔ " if ok else "✘ ") + msg, flush=True)
    if not ok: fails.append(msg)
def wait_for(fn, ms=6000):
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
    a.click('[data-a=setBots][data-v="3"]'); time.sleep(.5); a.click("[data-a=start]"); a.wait_for_selector('[data-a="x.ready"]')
    def J(js): return a.evaluate("()=>MK_TEST_ROOM((r,M)=>{const ms=r.ms,F=M.fengsheng,pa=r.players[0].id,pb=r.players[1].id,bots=ms.order.filter(p=>p!==pa&&p!==pb);let k=0;const D={lock:'zhi',skip:'wen',grab:'mi',back:'wen',peek:'mi',burn:'zhi',deny:'zhi',probe:'mi',rumor:'wen',aid:'wen',file:'wen',swap:'mi'},c=(f,col,m)=>({id:'t'+Date.now()%1e6+'_'+(k++),f,c:col,m:m||D[f]});" + js + "})")
    for p in (a, b): p.click('[data-a="x.ready"]')
    for p in (a, b): p.wait_for_selector('[data-a="x.seen"]'); p.click('[data-a="x.seen"]'); p.wait_for_selector(".fs-pick")
    fshelp.pick((a, b)); fshelp.close_intro((a, b)); time.sleep(.6)
    SET = "ms.react=null;ms.flow=null;ms.pend=null;ms.rumor=null;ms.look=null;ms.take=null;ms.order.forEach(p=>{ms.alive[p]=true;ms.intel[p]=[];ms.hand[p]=[c('probe','R')];ms.nerve[p]=0;if(p!==pa&&p!==pb)ms.char[p]='postman';});ms.open={};ms.st={};ms.char[pa]='nightingale';ms.char[pb]='nightingale';"
    HOLD = "r.clearTimer();r.setTimer(60000,'%s');"
    # 兩張顏色不同的識破：先問用哪一張
    J(SET + "F.startTurn(r,bots[0]);ms.hand[pa]=[c('deny','R'),c('lock','K'),c('deny','BK','mi')];ms.hand[bots[0]].push(c('lock','K'));F.useFunc(r,bots[0],'lock',{card:ms.hand[bots[0]][ms.hand[bots[0]].length-1].id,target:pb});ms.denySeq=-1;" + HOLD % "p_counter")
    check(wait_for(lambda: a.locator('[data-a="x.use"][data-v="deny"]').count() == 1 and a.locator('[data-a="x.denyQuick"]').count() == 0), "有兩張不同的識破：按鈕會先問要用哪一張")
    a.click('[data-a="x.use"][data-v="deny"]'); check(wait_for(lambda: a.locator(".fz-act .cpk").count() == 2) and "藍黑雙色" in a.inner_text(".fz-act"), "列出兩張識破的顏色讓我選")
    a.locator(".fz-act .cpk", has_text="藍黑雙色").click()
    check(wait_for(lambda: J("return ms.pend&&ms.pend.denies.length===1&&ms.hand[pa].some(x=>x.f==='deny'&&x.c==='R')&&!ms.hand[pa].some(x=>x.c==='BK')")), "用掉的是我選的藍黑那張，紅色那張留著")
    # 只有一張：直接打
    J(SET + "F.startTurn(r,bots[0]);ms.hand[pa]=[c('deny','R'),c('lock','K')];ms.hand[bots[0]].push(c('lock','K'));F.useFunc(r,bots[0],'lock',{card:ms.hand[bots[0]][ms.hand[bots[0]].length-1].id,target:pb});ms.denySeq=-1;" + HOLD % "p_counter")
    check(wait_for(lambda: a.locator('[data-a="x.denyQuick"]').count() == 1), "只有一張識破：一按就打出去")
    # 調虎離山也一樣
    J(SET + "F.startTurn(r,bots[0]);ms.hand[pa]=[c('skip','R','wen'),c('skip','RK','mi'),c('lock','B')];const z=c('lock','B','mi');ms.hand[bots[0]].push(z);F.send(r,bots[0],{card:z.id});ms.flow.at=pb;ms.flowSeq=-1;" + HOLD % "p_pass")
    a.wait_for_selector('[data-a="x.use"][data-v="skip"]'); a.click('[data-a="x.use"][data-v="skip"]'); check(wait_for(lambda: a.locator(".fz-act .cpk").count() == 2), "兩張調虎離山：列出來讓我選")
    a.locator(".fz-act .cpk", has_text="紅黑雙色").click(); check(wait_for(lambda: J("return ms.hand[pa].some(x=>x.f==='skip'&&x.c==='R')&&!ms.hand[pa].some(x=>x.c==='RK')")), "用掉的是我選的那張調虎離山")
    # 管家：送客放在接收旁邊
    J(SET + "ms.char[pa]='butler';const L=ms.order[(ms.order.indexOf(pa)+ms.order.length-1)%ms.order.length];F.startTurn(r,L);ms.nerve[pa]=2;ms.lockT=pa;const z=c('lock','B','mi');ms.hand[L].push(z);F.send(r,L,{card:z.id});ms.flowSeq=-1;" + HOLD % "p_pass")
    check(wait_for(lambda: a.locator('.fz-act [data-a="x.ultGo"]').count() == 1 and a.locator('.fz-act [data-a="x.accept"]').count() == 1), "管家被鎖定：「送客」就在「接收」旁邊")
    a.locator('.fz-act [data-a="x.ultGo"]').click(); a.click('[data-a="x.ultSend"]')
    check(wait_for(lambda: J("return ms.flow&&ms.flow.at===ms.flow.from&&ms.flow.from!==pa&&ms.hand[pa].length===2")), "送客：摸 1 張，情報退回傳出的人")
    a.screenshot(path=str(SHOTS / "butler.png"))
    br.close()
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過"); sys.exit(1 if fails else 0)
