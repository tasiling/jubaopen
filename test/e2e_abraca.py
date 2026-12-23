"""瀏覽器整合測試：出包魔法師的剪紙版畫面。
先建測試站並啟動假的 Firebase（見 README），再執行：python3 test/e2e_abraca.py [截圖資料夾]"""
import os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
hall.CAST = ["ab-%d" % i for i in range(7)]  # 每位玩家選一個出包魔法師的角色，才看得到表情

BASE = os.environ.get("BASE", "http://localhost:8800")
SHOTS = sys.argv[1] if len(sys.argv) > 1 else "/tmp/abraca/"
os.makedirs(SHOTS, exist_ok=True)
NAMES = ["玩家 A", "玩家 B", "玩家 C", "玩家 D", "玩家 E"]
LONG = ["超級無敵長的玩家名字十二", "Wwwmmm Wwwmm", "Christopher", "表哥", "小全零"]
SIZES = [(390, 664), (393, 659), (360, 640), (375, 667), (390, 844), (430, 932), (768, 1024), (1280, 720), (1440, 900)]
errs, fails = [], []

# 固定的牌局：照座位順序，玩家 A 先施法
REF = """ms.order=ids.slice();ms.turn=ids[0];ms.step='turn';ms.chain=0;ms.casts=0;ms.result=null;ms.roll=null;
var S=[[1,4,6,7,8],[5,7,7,7,8],[2,3,3,6,8],[5,6,6,7,8],[4,5,7,8,8]];ids.forEach(function(id,i){ms.stones[id]=S[i].slice();ms.life[id]=6;ms.pts[id]=0;ms.owls[id]=[];});
ms.secret=[2,3,4,5];ms.pile=ms.pile.slice();for(var u=1;u<=8;u++)ms.used[u]=0;ms.last={text:'第 1 輪開始，起始玩家為 '+r.players[0].name,seq:(ms.last?ms.last.seq:0)+1};r.setTimer(45000,'p_turn');return 1;"""
# 量版面：有沒有超出、字太小、文字互相重疊、按鈕點得到的高度
AUDIT = """(()=>{const out=[],W=innerWidth,H=innerHeight,de=document.documentElement,vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
if(de.scrollWidth>W)out.push('水平捲軸 '+de.scrollWidth);if(de.scrollHeight>H)out.push('要上下捲動 '+(de.scrollHeight-H)+'px');
document.querySelectorAll('.wz *').forEach(e=>{if(!vis(e)||e.closest('.brand-mini'))return;const r=e.getBoundingClientRect();
if((r.right>W+.5||r.left<-1.5)&&!e.closest('.wz-bar'))out.push('超出邊界 '+e.className);if(!e.children.length&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<13)out.push('字太小 '+e.textContent.slice(0,8));
if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible')out.push('被裁掉 '+e.className);});
const T=[...document.querySelectorAll('.wz-nm b,.wz-tag,.wz-hp,.wz-rack .wz-st,.wz-pt,.wz-eye,.wz-gain,.wz-t strong,.wz-sec-t,.wz-stop,.wz-ev span,.wz-tx b,.wz-cnt,.wz-bh h2,.wz-fx,.wz-my,.wz-lg,.wz-head h1,.wz-rule,.wz-round,.wz-info span,.wz-how,.wz-res li')].filter(vis);
for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){if(T[i].contains(T[j])||T[j].contains(T[i]))continue;const a=T[i].getBoundingClientRect(),b=T[j].getBoundingClientRect();
if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2.5)out.push('重疊 '+T[i].textContent.slice(0,6)+'×'+T[j].textContent.slice(0,6));}
document.querySelectorAll('.wz-p').forEach(p=>{if(p.querySelector('.wz-av').getAnimations().length)return;const i=p.querySelector('.wz-avi').getBoundingClientRect(),n=p.querySelector('.wz-nm b').getBoundingClientRect();if(i.right>n.left+1.5&&i.top<n.bottom)out.push('角色蓋到名字 '+(i.right-n.left).toFixed(1)+' '+p.id.slice(-3));});
document.querySelectorAll('.wz button:not(:disabled)').forEach(b=>{const r=b.getBoundingClientRect(),x=r.left+r.width/2;let n=0;for(let y=Math.max(0,r.top-25);y<Math.min(H,r.bottom+25);y++){const e=document.elementFromPoint(x,y);if(e&&e.closest('button')===b)n++;}if(n<43.5)out.push('觸控高度 '+n+' '+b.textContent.slice(0,6));});
return [...new Set(out)];})()"""


def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)


with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])

    def page(size=(390, 664), reduced=False, ctx=None):
        c = ctx or br.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=2, has_touch=True, reduced_motion="reduce" if reduced else "no-preference")
        p = c.new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        p.on("response", lambda r: errs.append("缺檔 " + r.url) if "/abraca/" in r.url and r.status >= 400 else None)
        p.goto(BASE)
        return p

    def wait(fn, ms=8000):
        t = time.time()
        while time.time() - t < ms / 1000:
            try:
                if fn(): return True
            except Exception: pass
            time.sleep(.1)
        return False

    def room(n, names=NAMES, reduced=False):
        urllib.request.urlopen(BASE + "/_reset")
        ps = [page(reduced=reduced) for _ in range(n)]; a = ps[0]
        a.evaluate("localStorage.setItem('mk_lastMode','abraca')"); a.fill("#name", names[0]); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=8000)
        code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], names[1:]):
            p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        wait(lambda: a.locator(".list-pl").count() == n); a.click("[data-a=start]")
        for p in ps: p.wait_for_selector(".wz", timeout=10000)
        return ps

    def setr(p, js):
        r = p.evaluate("(b)=>window.MK_TEST_ROOM(function(r,M){var ms=r.ms,ids=r.players.map(function(p){return p.id});return (new Function('r','M','ms','ids',b))(r,M,ms,ids);})", js)
        time.sleep(.4); return r

    def close(ps):
        for p in ps: p.context.close()

    tx = lambda p, s: p.locator(s).first.inner_text()
    racks = lambda p, i: p.locator(".wz-p").nth(i).locator(".wz-rack .wz-st b").all_inner_texts()

    # ── 各人數、各尺寸、一般與長名字：量版面 ──
    for n in (2, 3, 4, 5):
        for names, lab in ((NAMES, ""), (LONG, "長名字")):
            ps = room(n, names); p = ps[0]; setr(p, REF); p.wait_for_timeout(2600); bad = []
            for w, h in SIZES:
                p.set_viewport_size({"width": w, "height": h})
                for st, js in (("自己的回合", REF), ("施法成功", "M.abraca.act(r,ids[0],'cast',{n:6});ms.owls[ids[0]]=[3,7,8,8];return 1"), ("別人的回合", "M.abraca.act(r,ids[0],'stop',{});return 1"), ("一輪結束", "ms.turn=ids[0];ms.casts=0;ms.chain=0;ms.life[ids[1]]=1;ms.stones[ids[0]]=[6,7,8];M.abraca.act(r,ids[0],'cast',{n:6});return 1")):
                    setr(p, js); p.wait_for_timeout(900 if st == "一輪結束" else 0); bad += [f"{w}x{h} {st}：{x}" for x in p.evaluate(AUDIT)]
                p.evaluate("MK_ABRACA_FX.reset()"); setr(p, REF)  # 還在演的動畫先收掉（打中時畫面會震動 1～2px），再量下一種尺寸
            check(not bad, f"版面：{n} 人{lab}，{len(SIZES)} 種尺寸 × 4 種狀態都放得下" + ("　" + "；".join(bad[:6]) if bad else ""))
            p.set_viewport_size({"width": 390, "height": 664}); p.wait_for_timeout(700); p.screenshot(path=f"{SHOTS}{n}p{'_long' if lab else ''}.png"); close(ps)

    # 上方的呼吸空間：標題、資訊列、回合列、事件文字、玩家列之間不能貼在一起（390×664 是 iPhone Safari 看得到的大小）
    GAP = """(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),r=document.createRange();r.selectNodeContents(document.querySelector('.wz-ev span'));const b=q('.wz-bar'),l=q('.wz-rule'),i=q('.wz-info'),t=q('.wz-turn'),e=r.getBoundingClientRect(),p=q('.wz-ps');return [l.top-b.bottom,i.top-l.bottom,t.top-i.bottom,e.top-t.bottom,p.top-e.bottom].map(x=>Math.round(x*10)/10)})()"""
    ps = room(5); p = ps[0]; setr(p, REF); p.wait_for_timeout(2600)
    for w, h in ((390, 664), (375, 667), (390, 844), (430, 932)):
        p.set_viewport_size({"width": w, "height": h}); p.wait_for_timeout(350); g = p.evaluate(GAP); check(min(g) >= 7, f"上方間距 {w}×{h}：都有 7px 以上 {g}")
    over = []
    for w in (360, 375, 390, 393, 402, 430):
        for h in list(range(640, 700, 5)) + [659, 664, 720, 760, 852]:
            p.set_viewport_size({"width": w, "height": h}); o = p.evaluate("document.documentElement.scrollHeight-innerHeight")
            if o > 0: over.append((w, h, o))
    check(not over, f"五人局：各種手機高度都不用捲動 {over[:5]}"); close(ps)

    # ── 四人局：照真的操作玩 ──
    ps = room(4); a, b, c, d = ps; setr(a, REF); a.wait_for_timeout(2700)
    check([x.strip() for x in a.locator(".wz-nm b").all_inner_texts()] == NAMES[:4] and [x.strip() for x in c.locator(".wz-nm b").all_inner_texts()] == ["玩家 C", "玩家 D", "玩家 A", "玩家 B"], "自己排第一列，其他人照輪流順序")
    check(a.locator(".wz-p").nth(1).locator(".wz-tag").inner_text() == "左鄰" and a.locator(".wz-p").nth(3).locator(".wz-tag").inner_text() == "右鄰" and a.locator(".wz-p").nth(2).locator(".wz-tag").count() == 0, "左鄰＝下一位、右鄰＝上一位")
    check(racks(a, 0) == ["?"] * 5 and racks(a, 1) == list("57778") and racks(b, 3) == list("14678"), "自己的石頭是問號，別人的看得到")
    leak = a.evaluate("(()=>{const v=document.getElementById('wz-p-'+MK_UI.S().me).outerHTML;return {dom:/0[1-8]-(dragon|ghost|dream|owl|lightning|blizzard|fireball|potion)/.test(v)||/aria-label=\"[1-8] 號/.test(v),data:MK_UI.S().party.racks[MK_UI.S().me]}})()")
    check(not leak["dom"] and leak["data"] == [0] * 5, "自己的石頭號碼沒有出現在網頁原始碼或資料裡")
    check([x.replace(" ", "") for x in a.locator(".wz-cnt").all_inner_texts()] == ["1/0/1", "2/0/1", "3/0/1", "4/0/4", "5/0/3", "6/0/3", "7/0/3", "8/0/5"], "共計／已用／看不到的數量和設計圖相同")
    avs = [x.get_attribute("src") for x in a.locator(".wz-avi").all()]
    check(b.locator(".wz-sp.on").count() == 0 and "輪到 玩家 A" in tx(b, ".wz-t strong"), "別人的回合：看得到資訊、不能施法"); check(b.evaluate("[...document.querySelectorAll('.wz-sp')].filter(e=>getComputedStyle(e).opacity==='1'&&e.getBoundingClientRect().height>=44).length") == 8, "別人的回合：八張咒語卡都看得到")
    b.evaluate("document.querySelector('.wz-sp').click()"); time.sleep(.4)
    check(a.evaluate("MK_UI.S().party.casts") == 0, "別人的回合點咒語沒有作用")
    a.screenshot(path=SHOTS + "turn_mine.png"); b.screenshot(path=SHOTS + "turn_other.png")
    a.click("[data-a='x.sheet'][data-v=spells]"); check(a.locator(".wz-sheet .wz-spl li").count() == 8 and a.evaluate("MK_UI.S().party.casts") == 0, "看咒語效果不會施法"); a.screenshot(path=SHOTS + "sheet_spells.png"); a.click(".wz-sheet [data-a='x.close']")
    a.click("[data-a=rulesToggle]"); check("勝利條件" in tx(a, ".wz-sheet"), "規則打得開"); a.screenshot(path=SHOTS + "sheet_rules.png"); a.click(".wz-sheet [data-a=rulesToggle]")
    a.click("[data-a=volToggle]"); check(a.locator("#volRange").count() == 1, "音量打得開"); a.click(".wz-sheet [data-a=volToggle]")

    setr(a, "ms.stones[ids[0]]=[4,5,6,7,8];return 1"); a.click(".wz-sp[data-v='5']"); a.wait_for_timeout(420); a.screenshot(path=SHOTS + "cast_flying.png")
    check(wait(lambda: "閃電暴風雨" in tx(c, ".wz-ev") and "成功" in tx(c, ".wz-ev")), "施法成功：大家都看到結果")
    a.wait_for_timeout(1700)
    life = lambda p, i: p.locator(".wz-p").nth(i).locator(".wz-hp .on").count()
    check([life(a, i) for i in range(4)] == [6, 5, 6, 5], "左右鄰各少一顆愛心")
    check("-".join(avs[0].split("/")[-1].split("-")[:2]) + "-success" in a.locator(".wz-avi").first.get_attribute("src"), "施法成功：同一個角色換成成功表情")
    check(a.locator(".wz-sp.lock").count() == 4 and a.locator(".wz-sp.on").count() == 4 and "5 號以上" in tx(a, ".wz-t strong"), "比 5 小的咒語鎖住")
    check("5" in tx(b, ".wz-chain"), "別人看得到目前喊到幾號"); a.screenshot(path=SHOTS + "cast_ok.png"); b.screenshot(path=SHOTS + "cast_ok_other.png")
    a.click(".wz-sp[data-v='6']"); check(wait(lambda: life(a, 1) == 4), "繼續施法：暴風雪打左鄰")
    check(a.locator(".wz-cnt").nth(4).inner_text().replace(" ", "") == "5/1/2", "已用數量即時更新")
    a.click("[data-a='x.stop']"); check(wait(lambda: "輪到你" in tx(b, ".wz-t strong")), "收手：換下一位")
    check(racks(a, 0) == ["?"] * 5, "收手後補回 5 顆")

    setr(a, "ms.stones[ids[1]]=[5,7,7,7,8];return 1"); b.click(".wz-sp[data-v='6']"); b.wait_for_timeout(230); b.screenshot(path=SHOTS + "fail_boom.png")
    check(wait(lambda: "出包了" in tx(a, ".wz-ev")), "出包：大家看到")
    check("-fail" in b.locator(".wz-avi").first.get_attribute("src") and "輪到 玩家 C" in tx(b, ".wz-t strong"), "出包：炸黑表情、換下一位"); b.wait_for_timeout(1500); b.screenshot(path=SHOTS + "fail.png")

    # 貓頭鷹：自己看得到號碼，別人只看到數量
    setr(a, "ms.stones[ids[2]]=[4,5,6,7,8];ms.secret=[3,7];return 1"); c.click(".wz-sp[data-v='4']"); check(wait(lambda: c.locator(".wz-my .wz-sec b").all_inner_texts() == ["3"]), "貓頭鷹：自己看得到偷看的秘密石")
    check(a.locator(".wz-my").count() == 0 and a.evaluate("MK_UI.S().party.myOwls.length") == 0 and a.locator(".wz-p").nth(2).locator(".wz-eye b").inner_text() == "1", "貓頭鷹：別人只看到數量"); c.screenshot(path=SHOTS + "owl.png")

    # 重新整理、斷線重連
    before = (a.locator(".wz-ps").inner_text(), avs); a.reload(); a.wait_for_selector(".wz-p", timeout=15000); wait(lambda: a.locator(".wz-p").count() == 4)
    check([x.get_attribute("src").split("-")[1] for x in a.locator(".wz-avi").all()] == [x.split("-")[1] for x in avs], "重新整理後角色不變")
    b.context.set_offline(True); b.wait_for_timeout(600); b.context.set_offline(False); b.reload(); b.wait_for_selector(".wz-p", timeout=15000); check("輪到" in tx(b, ".wz-t strong"), "斷線重連後回到牌局")

    # 骰子、倒下、結算、下一輪
    setr(a, REF); setr(a, "ms.pts[ids[0]]=2;ms.life[ids[2]]=1;return 1"); a.click(".wz-sp[data-v='1']"); check(wait(lambda: a.locator(".wz-res").count() == 1), "古代巨龍打倒人：進入結算"); a.wait_for_timeout(350); a.screenshot(path=SHOTS + "dice.png")
    roll = a.evaluate("MK_UI.S().party.roll"); check(roll in (1, 2, 3) and f"dice-{roll}" in a.locator(".wz-how .wz-die img").get_attribute("src"), "骰子圖和點數一致")
    check("-down" in a.locator(".wz-avi").nth(2).get_attribute("src") and racks(a, 0) == list("4678"), "倒下表情、翻開自己的石頭"); check(wait(lambda: tx(a, ".wz-gain") == "+3" and tx(a, ".wz-pt").replace(" ", "") == "5/8"), "當輪得分與累積分數"); a.wait_for_timeout(1300); a.screenshot(path=SHOTS + "round_end.png"); c.screenshot(path=SHOTS + "round_end_down.png")
    check(wait(lambda: "第 2 輪" in tx(a, ".wz-round").replace("\n", " "), 14000), "時間到自動進下一輪")

    # 結束這一局的確認、離開的確認
    a.click("[data-a=abort]"); check("結束本局" in tx(a, ".wz-sheet.ask"), "結束這一局要先確認"); a.screenshot(path=SHOTS + "ask.png"); a.click(".wz-sheet [data-a=leaveNo]"); check(b.locator("[data-a=abort]").count() == 0, "只有房主看得到結束這一局"); b.click("[data-a=leave]"); check("離開房間？" in tx(b, ".wz-sheet.ask"), "離開房間要先確認"); b.click(".wz-sheet [data-a=leaveNo]")
    a.click("[data-a='x.sheet'][data-v=log]"); check(a.locator(".wz-log div").count() > 3, "對局紀錄打得開"); a.screenshot(path=SHOTS + "sheet_log.png"); a.click(".wz-sheet [data-a='x.close']")

    # 遊戲結束
    setr(a, REF); setr(a, "ms.pts[ids[0]]=6;ms.pts[ids[3]]=4;ms.life[ids[1]]=1;return 1"); a.click(".wz-sp[data-v='6']"); check(wait(lambda: a.locator(".wz-end").count() == 1 and b.locator(".wz-end").count() == 1), "先到 8 分：遊戲結束")
    check(tx(a, ".wz-wn") == "玩家 A" and [x.strip() for x in a.locator(".wz-rank li span").all_inner_texts()] == ["玩家 A", "玩家 D", "玩家 C", "玩家 B"], "獲勝者與排名"); check(b.locator("[data-a=again]").count() == 0 and a.locator("[data-a=again]").count() == 1, "再玩一次只有房主能按"); a.wait_for_timeout(4200); a.screenshot(path=SHOTS + "game_over.png")
    a.click("[data-a=again]"); check(wait(lambda: a.locator(".wz-end").count() == 0 and a.locator(".wz-p").count() == 4), "再玩一次")
    a.click("[data-a=abort]"); a.click("[data-a=abortYes]"); check(wait(lambda: a.locator(".lobby-code").count() == 1) and not a.evaluate("document.documentElement.classList.contains('wz-on')") and a.evaluate("getComputedStyle(document.body,'::before').display") != "none", "回到等待室：遊戲廳恢復原本樣式")
    close(ps)

    # ── 被打中、得分的演出，亮版／暗版 ──
    ps = room(4); a, b, c, d = ps; setr(a, REF); a.wait_for_timeout(2600); src = lambda p, i: p.locator(".wz-p").nth(i).locator(".wz-avi").get_attribute("src")
    seen = """(sel)=>{window.__seen={};const t=()=>{document.querySelectorAll(sel).forEach(e=>{const k=e.className+'|'+e.textContent.replace(/\\s/g,'');window.__seen[k]=1});requestAnimationFrame(t)};t()}"""
    for p in ps: p.evaluate(seen, ".wz-show")
    setr(a, "ms.stones[ids[0]]=[4,5,6,7,8];return 1"); a.click(".wz-sp[data-v='6']")
    check(wait(lambda: b.locator(".wz-show.hit").count() == 1) and "-hit" in b.locator(".wz-hero .b").get_attribute("src"), "被打中：自己的手機出現紙帶和被打中的角色")
    check("玩家 A 的暴風雪" in b.locator(".wz-say em").inner_text() and b.locator(".wz-hh .lf").count() == 1 and b.locator(".wz-hh > b").inner_text() == "−1", "寫出是誰的哪個咒語、少幾點")
    check(b.evaluate("(()=>{const r=document.querySelector('.wz-show').getBoundingClientRect(),q=document.querySelector('.wz-ps').getBoundingClientRect(),e=document.elementFromPoint(195,90);return r.bottom<=q.top+4&&!e.closest('.wz-show')})()"), "紙帶不蓋到玩家列、也不擋點擊")
    check(wait(lambda: "-hit-s" in src(b, 0)) and wait(lambda: "-hit-s" in src(c, 3)), "每支手機的玩家列都換成被打中的表情"); c.screenshot(path=SHOTS + "hit_other.png"); b.screenshot(path=SHOTS + "hit_me.png")
    check(wait(lambda: b.locator(".wz-show").count() == 0, 3500) and wait(lambda: "-idle" in src(b, 0) and "-idle" in src(c, 3)), "演完自動收起，表情恢復")
    check(not any("hit" in k for p in (a, c, d) for k in p.evaluate("Object.keys(window.__seen)")), "別人被打：不會擋住我的畫面")
    setr(a, REF); setr(a, "ms.pts[ids[0]]=2;ms.pts[ids[2]]=1;ms.life[ids[1]]=1;return 1"); pt = lambda p, i: p.locator(".wz-pt b").nth(i).inner_text(); a.click(".wz-sp[data-v='6']"); check(wait(lambda: a.locator(".wz-res").count() == 1) and pt(a, 0) == "2" and "later" in a.locator(".wz-res li strong").first.get_attribute("class"), "得分：先停在加分前的分數")
    check(wait(lambda: a.locator(".wz-show.pts").count() == 1) and "+3" in a.locator(".wz-plus").inner_text().replace("\n", "") and a.locator(".wz-say em").inner_text() == "打倒 玩家 B！", "得分的人：出現 +3 和原因")
    check(wait(lambda: b.locator(".wz-show.hit").count() == 1 or any("倒下了" in k for k in b.evaluate("Object.keys(window.__seen)"))), "被打倒的人：寫「倒下了！」")
    vals = []; t = time.time()
    while time.time() - t < 4:
        v = pt(a, 0)
        if not vals or vals[-1] != v: vals.append(v)
        time.sleep(.03)
    check(vals[-1] == "5" and len(vals) >= 3 and vals == sorted(vals), f"分數一分一分往上跳 {vals}"); check([len(x.locator(".wz-star i.on").all()) for x in a.locator(".wz-res li").all()] == [5, 0, 2, 1] and a.locator(".wz-star i").count() == 32 and tx(a, ".wz-star em") == "還差 3 分", "分數條：星星數量正確、寫出還差幾分")
    check([pt(p, 0) for p in (b, c, d)] == ["0", "2", "1"] and a.locator(".wz .later").count() == 0 and any("pts" in k and "+1" in k for k in c.evaluate("Object.keys(window.__seen)")) and not any("pts" in k for k in b.evaluate("Object.keys(window.__seen)")), "其他人：有得分才有得分畫面，最後分數正確"); a.screenshot(path=SHOTS + "score.png")
    bg = lambda p: p.evaluate("getComputedStyle(document.body).backgroundColor"); theme = lambda p: p.evaluate("document.querySelector('meta[name=theme-color]').content"); NAVY = "rgb(18, 27, 51)"; edges = lambda p: [x.get_attribute("src").split("?")[0].endswith("-w.webp") for x in p.locator(".wz-avi").all()]
    check(all(bg(p) == NAVY for p in ps) and theme(a) == "#0B1122" and a.evaluate("localStorage.getItem('mk_wz_dark')") is None, "沒選過的人：預設就是深藍暗版"); check(all(all(edges(p)) for p in ps), "暗版：每個角色都有白邊紙框")
    a.click("[data-wz=night]"); a.wait_for_timeout(500); check(bg(a) != NAVY and bg(b) == NAVY and theme(a) == "#103D3D", "換成亮版：只換自己的手機，最上面的顏色一起換"); check(not any(edges(a)) and all(edges(b)), "亮版：用沒有白邊的角色"); a.screenshot(path=SHOTS + "light.png")
    a.reload(); a.wait_for_selector(".wz-p", timeout=15000); check(bg(a) != NAVY, "選過亮版的人：重新整理後還是亮版")
    a.click("[data-wz=night]"); a.wait_for_timeout(300); a.reload(); a.wait_for_selector(".wz-p", timeout=15000); check(bg(a) == NAVY, "換回暗版：重新整理後記得")
    # 暗版的文字對比：一般文字 4.5 以上，大字 3 以上
    CON = """(()=>{const L=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]},P=s=>{const m=s.match(/[\\d.]+/g).map(Number);return m.length<4?[...m,1]:m},bad=[];
      document.querySelectorAll('.wz *,.wz-ov *').forEach(e=>{if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.closest('.wz-st,.wz-sec,.brand-mini,.lock,.later'))return;const s=getComputedStyle(e),r=e.getBoundingClientRect();if(!r.width)return;let bg=[18,27,51],st=[],q=e;while(q&&q!==document.documentElement){const c=P(getComputedStyle(q).backgroundColor);if(c[3]>0)st.push(c);q=q.parentElement}
      st.reverse().forEach(c=>{bg=bg.map((x,i)=>x*(1-c[3])+c[i]*c[3])});const f=P(s.color),fg=bg.map((x,i)=>x*(1-f[3])+f[i]*f[3]),a=L(fg),b=L(bg),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(k<(parseFloat(s.fontSize)>=18.5?3:4.5))bad.push(e.className+' '+e.textContent.trim().slice(0,8)+' '+k.toFixed(2))});return [...new Set(bad)]})()"""
    low = a.evaluate(CON); setr(a, REF); a.wait_for_timeout(2700); low += a.evaluate(CON); a.screenshot(path=SHOTS + "dark_turn.png"); a.click("[data-a='x.sheet'][data-v=spells]"); a.wait_for_timeout(300); low += a.evaluate(CON); a.screenshot(path=SHOTS + "dark_sheet.png"); a.click(".wz-sheet [data-a='x.close']"); check(not low, f"暗版：文字都看得清楚 {low[:6]}")
    a.click("[data-a=abort]"); a.click("[data-a=abortYes]"); check(wait(lambda: a.locator(".lobby-code").count() == 1) and bg(a) == bg(b), "暗版：回到等待室不影響遊戲廳"); close(ps)

    # ── 攻擊動畫：施法的人、被打的人、旁邊的人 ──
    TRACE = """()=>{const o=window.__tr=[],t0=performance.now();const t=()=>{const s=document.querySelector('.wz-show'),a=document.querySelectorAll('.wz-p .wz-avi');o.push({t:Math.round(performance.now()-t0),show:s?s.className:'',say:s?(s.querySelector('.wz-say')||s).textContent:'',av:[...a].map(e=>(e.src.match(/-(idle|success|fail|down|hit|cast)/)||[])[1]),id:[...a].map(e=>e.closest('.wz-p').id),fly:document.querySelectorAll('.wz-sht').length,smk:document.querySelectorAll('.wz-smk').length,hp:[...document.querySelectorAll('.wz-p')].map(e=>e.querySelectorAll('.wz-hp .on').length)});if(performance.now()-t0<6000)requestAnimationFrame(t)};t()}"""
    ps = room(4); a, b, c, d = ps; setr(a, REF); a.wait_for_timeout(2600); setr(a, "ms.stones[ids[0]]=[4,5,6,7,8];return 1")
    for p in ps: p.evaluate(TRACE)
    a.click(".wz-sp[data-v='5']"); a.wait_for_timeout(300); a.screenshot(path=SHOTS + "cast_me.png"); check(a.evaluate("document.elementFromPoint(195,90).closest('.wz-show')===null"), "攻擊動畫：紙帶不擋點擊"); a.wait_for_timeout(4200)
    ta, tb, tc = (p.evaluate("window.__tr") for p in (a, b, c)); has = lambda tr, f: any(f(x) for x in tr)
    check(has(ta, lambda x: "cast" in x["show"]) and has(ta, lambda x: "閃電暴風雨" in x["say"] and "打中 玩家 B、玩家 D！" in x["say"]), "施法的人：紙帶寫出咒語和打中誰")
    check(has(tb, lambda x: "hit" in x["show"]) and not has(tb, lambda x: "cast" in x["show"]), "被打的人：只出現被打中"); check(not has(tc, lambda x: x["show"]), "旁邊的人：沒有紙帶擋住畫面")
    for lab, tr, me_i, tgt in (("施法的人", ta, 0, (1, 3)), ("被打的人", tb, 3, (0, 2)), ("旁邊的人", tc, 2, (1, 3))):
        av = [x["av"][me_i] for x in tr if len(x["av"]) == 4]; first = lambda m: next((i for i, q in enumerate(av) if q == m), -1)
        hit = next((i for i, x in enumerate(tr) if len(x["av"]) == 4 and all(x["av"][q] == "hit" for q in tgt)), -1)
        check(0 <= first("cast") < first("success") <= hit and has(tr, lambda x: x["fly"] >= 8) and has(tr, lambda x: x["smk"] == 2), f"{lab}看到：揮魔杖 → 咒語飛向兩個目標 → 兩個人一起被打中")
    check(a.locator(".wz-sht").count() == 0 and a.locator(".wz-show").count() == 0 and not a.evaluate("document.documentElement.classList.contains('wz-busy')"), "演完沒有殘留的圖")
    setr(a, "ms.stones[ids[0]]=[4,5,6,7,8];ms.chain=0;return 1"); [p.evaluate(TRACE) for p in ps]; a.click(".wz-sp[data-v='8']"); a.wait_for_timeout(3000); ta = a.evaluate("window.__tr"); check(has(ta, lambda x: "魔法藥水" in x["say"] and "施放成功！" in x["say"]) and not has(ta, lambda x: x["fly"]), "沒有打到人的咒語：寫施放成功、不會飛出去")
    close(ps)

    # 減少動態效果：不播飛行動畫，結果照樣更新
    ps = room(2, reduced=True); a, b = ps; setr(a, REF); check(a.locator(".wz-p").nth(1).locator(".wz-tag").inner_text() == "左右鄰", "兩人局：對手同時是左鄰和右鄰")
    a.click(".wz-sp[data-v='6']"); check(wait(lambda: a.locator(".wz-p").nth(1).locator(".wz-hp .on").count() == 5) and a.locator(".wz-fxl").count() == 0, "減少動態效果：沒有動畫、血量照樣更新"); close(ps)
    br.close()
print("頁面錯誤", errs[:5]); check(not errs, "沒有頁面錯誤、沒有缺圖")
print("\n" + ("全部通過" if not fails else f"失敗 {len(fails)} 項：" + "、".join(fails)))
sys.exit(1 if fails else 0)
