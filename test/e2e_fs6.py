"""瀏覽器測試：風聲的雙色牌、增援／機密文件／掉包、收下那一刻的絕招、跟著角色走的任務。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import sys, time, pathlib, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
import fshelp
BASE = "http://localhost:8800"; SHOTS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/fs6shots"); SHOTS.mkdir(parents=True, exist_ok=True)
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
    # 全零是神秘人、弟弟是紅方
    J("const g=ms.order.find(p=>ms.id[p]==='G');ms.id[g]=ms.id[pa];ms.id[pa]='G';if(ms.id[pb]!=='R'){const x=ms.order.find(p=>ms.id[p]==='R');ms.id[x]=ms.id[pb];ms.id[pb]='R';}ms.opts[pa]=['captain','dancer'];ms.opts[pb]=['tailor','doctor'];")
    for p in (a, b): p.click('[data-a="x.ready"]')
    a.wait_for_selector('[data-a="x.seen"]'); check("自己角色的任務" in a.inner_text(".fz-ident"), "神秘人的身分頁：寫出任務跟著角色走")
    for p in (a, b): p.wait_for_selector('[data-a="x.seen"]'); p.click('[data-a="x.seen"]'); p.wait_for_selector(".fs-pick")
    check("你的任務" in a.inner_text(".fs-sk.mis") and "改寫航線" in a.inner_text(".fs-sk.mis"), "選角色時：神秘人看得到這個角色的任務"); check("如果是神秘人" in b.inner_text(".fs-sk.mis"), "其他人看得到「如果是神秘人」要做什麼")
    a.click('[data-a="x.cand"][data-v="1"]'); check(wait_for(lambda: "裙下之臣" in a.inner_text(".fs-sk.mis")), "換一個角色，任務跟著換")
    check(a.evaluate("(()=>{const m=[...document.querySelectorAll('.fz-pick .fs-sk')].pop().getBoundingClientRect(),f=document.querySelector('.fs-pick').getBoundingClientRect();return m.bottom<=f.top+1})()"), "三個說明框都看得到，沒有被按鈕蓋住")
    fshelp.pick((a, b)); fshelp.close_intro((a, b)); time.sleep(.6)
    SET = "ms.react=null;ms.flow=null;ms.pend=null;ms.rumor=null;ms.look=null;ms.take=null;ms.order.forEach(p=>{ms.alive[p]=true;ms.intel[p]=[];ms.hand[p]=[c('probe','R')];ms.nerve[p]=0;if(p!==pa&&p!==pb)ms.char[p]='postman';});ms.open={};ms.st={};"
    # 雙色手牌、增援
    J(SET + "ms.id[pa]='R';ms.char[pa]='gardener';ms.intel[pa]=[c('burn','RB'),c('burn','RK')];F.startTurn(r,pa);ms.nerve[pa]=0;ms.hand[pa]=[c('lock','RK'),c('back','RB'),c('swap','BK'),c('aid','R')];")
    check(wait_for(lambda: a.locator(".fz-hand em.duo").count() == 3 and a.inner_text('.fs-seat.mine .fs-intel').split() == ["2", "1", "1"]) or print(a.locator(".fz-hand em.duo").count(), a.inner_text(".fs-seat.mine")), "雙色手牌左右兩種顏色；面前的雙色情報兩種顏色都算")
    check(a.evaluate("[...document.querySelectorAll('.fz-hand .fs-card')].every(e=>e.scrollWidth<=e.clientWidth+1)"), "牌面的字沒有超出去")
    a.locator('.fz-hand [data-a="x.card"]').nth(3).click(); a.locator('[data-a="x.play1"][data-v=aid]').click(); check(wait_for(lambda: J("return ms.step==='counter'&&ms.pend.f==='aid'")), "打得出增援"); J("r.fireTimer('p_counter')"); check(wait_for(lambda: J("return ms.hand[pa].length") == 5), "自己有 1 張假情報：增援摸 2 張")
    # 燒毀：雙色和純黑分開選
    J("ms.intel[bots[0]]=[c('burn','BK'),c('burn','K')];ms.hand[pa]=[c('burn','R'),c('back','RB')];"); time.sleep(.5)
    a.locator('.fz-hand [data-a="x.card"]').nth(0).click(); a.locator('[data-a="x.play1"][data-v=burn]').click(); check(wait_for(lambda: a.locator('[data-a="x.burnGo"]').count() == 3), "燒毀：純黑和雙色分開列，自己的也在裡面"); a.screenshot(path=str(SHOTS / "1_燒毀.png"))
    check(a.evaluate("(()=>{const e=document.querySelector('[data-a=\"x.cancel\"]').getBoundingClientRect();return e.right<=innerWidth+1&&e.left>=0})()"), "「取消」一直看得到")
    a.locator('[data-a="x.burnGo"]', has_text="藍黑").click(); check(wait_for(lambda: J("return ms.step==='counter'")), "選了雙色的那一張"); J("r.fireTimer('p_counter')"); check(J("return ms.intel[bots[0]].length===1&&ms.intel[bots[0]][0].c==='K'"), "藍黑雙色被燒掉")
    # 雙色情報在我面前
    J(SET + "ms.id[pa]='R';ms.char[pa]='gardener';ms.intel[pa]=[c('burn','R'),c('burn','R'),c('burn','K'),c('burn','K')];F.startTurn(r,pb);ms.hand[pb]=[c('back','RK'),c('back','R')];ms.hand[pa]=[c('swap','BK')];F.send(r,pb,{card:ms.hand[pb][0].id});ms.flow.at=pa;r.setTimer(30000,'p_pass');")
    check(wait_for(lambda: "就獲勝" in a.inner_text(".tb-say h2") and "接收即獲勝" in a.inner_text('[data-a="x.accept"]')), "第三張紅色同時也是第三張假情報：畫面寫「就獲勝」")
    J("ms.intel[pa].splice(0,1);"); time.sleep(.2); J("ms.last.seq++;"); check(wait_for(lambda: "會死亡" in a.inner_text(".tb-say h2")), "沒有湊滿紅色時：寫「會死亡」"); a.screenshot(path=str(SHOTS / "2_雙色在我面前.png"))
    # 掉包
    J("ms.flow.at=bots[1];F.timerFor(r,bots[1],'pass','p_pass');"); check(wait_for(lambda: a.locator('[data-a="x.use"][data-v=swap]').count() == 1), "情報在別人面前：可以掉包"); a.locator('[data-a="x.use"][data-v=swap]').click()
    check(wait_for(lambda: "掉包" in b.inner_text(".fz-mid")), "弟弟看得到有人掉包"); J("r.fireTimer('p_counter')"); check(wait_for(lambda: b.locator(".fz-mid em.duo .cB").count() == 1 and b.locator(".fz-mid em.duo .cK").count() == 1), "換成藍黑雙色，大家都看得到"); a.screenshot(path=str(SHOTS / "3_掉包之後.png"))
    # 收下的那一刻：花匠
    TAKE = lambda who, col: "F.startTurn(r,bots[0]);ms.nerve[%s]=NV;r.clearTimer();ms.flow={card:c('lock','%s'),from:bots[0],m:'zhi',to:%s,dir:1,at:%s,seen:{},hops:0,must:null};ms.step='pass';F.accept(r,%s);" % ("pa", col, who, who, who)
    J(SET + "ms.id[pa]='R';ms.id[pb]='B';ms.char[pa]='gardener';ms.char[pb]='postman';ms.intel[pb]=[c('burn','B')];" + TAKE("pb", "B").replace("NV", "2"))
    check(wait_for(lambda: "連根拔起" in a.inner_text(".tb-say h2") and a.locator('[data-a="x.noreact"]').count() == 1), "弟弟剛收下真情報：花匠被問要不要燒"); check("決定是否使用絕招" in b.inner_text(".tb-say"), "弟弟看得到在等誰"); a.screenshot(path=str(SHOTS / "4_花匠.png"))
    a.click('[data-a="x.ultGo"]'); check(wait_for(lambda: J("return ms.intel[pb].length===1&&ms.step!=='react'")), "按一下就燒掉，不用再選")
    J(SET + "ms.id[pa]='R';ms.id[pb]='B';ms.char[pa]='gardener';ms.char[pb]='postman';" + TAKE("pb", "B").replace("NV", "2")); a.wait_for_selector('[data-a="x.noreact"]'); a.click('[data-a="x.noreact"]'); check(wait_for(lambda: J("return ms.step!=='react'&&ms.intel[pb].length===1&&ms.nerve[pa]>=2")), "按「不用」：馬上繼續，膽量留著")
    # 特務長：選黑牌就好
    J(SET + "ms.id[pa]='R';ms.id[pb]='B';ms.char[pa]='chief';ms.char[pb]='postman';ms.hand[pa]=[c('peek','R'),c('lock','RK')];" + TAKE("pb", "B").replace("NV", "3")); a.wait_for_selector('[data-a="x.ultGo"]'); a.click('[data-a="x.ultGo"]'); check(wait_for(lambda: a.locator(".fz-hand .fs-card.lit").count() == 1), "特務長：只要選一張黑色手牌"); a.locator(".fz-hand .fs-card.lit").click(); check(wait_for(lambda: J("return F.count(ms,pb,'K')===1")), "栽贓成功")
    # 女伶：第三張假情報救自己
    J(SET + "ms.id[pa]='R';ms.char[pa]='actress';ms.char[pb]='postman';ms.intel[pa]=[c('burn','K'),c('burn','RK')];" + TAKE("pa", "K").replace("NV", "2")); check(wait_for(lambda: "第 3 張假情報" in a.inner_text(".tb-say h2") and "會死亡" in a.inner_text('[data-a="x.noreact"]')), "女伶收到第三張假情報：問要不要救自己"); a.screenshot(path=str(SHOTS / "5_女伶.png"))
    a.click('[data-a="x.ultGo"]'); check(wait_for(lambda: J("return ms.alive[pa]&&F.count(ms,pa,'K')===2")), "用卸妝活下來")
    # 任務進度、別人的資料
    J(SET + "ms.id[pa]='G';ms.char[pa]='dancer';ms.intel[pa]=[c('burn','RB'),c('burn','K')];F.startTurn(r,pb);"); check(wait_for(lambda: "連續被接收 0/" in a.inner_text(".fz-id .pg")), "身分列寫出任務進度"); check("連續被接收" not in b.inner_text(".fz-id"), "弟弟看不到我的進度")
    a.locator('[data-a="x.sheet"][data-v="me"]').first.click(); a.wait_for_selector(".fs-who .goal .or"); t = a.inner_text(".fs-who .goal"); check("兩者擇一即可" in t and "進度" in t and "目前 1 張" in t, "我的資料：任務和另一種贏法分開寫，各自寫出進度"); a.screenshot(path=str(SHOTS / "7_我的任務.png"))
    b.locator('[data-a="x.sheet"][data-v^="who:"]', has_text="全零").click(); b.wait_for_selector(".fs-who"); t = b.inner_text(".fs-who"); check("如果是神秘人" in t and "裙下之臣" in t and "進度" not in t, "點開我的座位：只寫「如果是神秘人」的任務，沒有洩漏進度"); check(b.locator(".fs-who .fs-il em").count() == 2, "有雙色情報時，一張一張列出來"); b.screenshot(path=str(SHOTS / "6_別人的資料.png"))
    br.close()
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(errs[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過"); sys.exit(1 if fails else 0)
