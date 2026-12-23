"""出包魔法師：角色分配（開場、遊戲中、結算、再玩一次是不是同一位；男女平均）。測試站要用 --intro 建置，用 sh test/run_abraca_roles.sh 執行"""
import os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
hall.CAST = ["ab-%d" % i for i in range(7)]  # 每位玩家選一個出包魔法師的角色，才看得到表情

BASE = os.environ.get("BASE", "http://localhost:8800")
SHOTS = sys.argv[1] if len(sys.argv) > 1 else "/tmp/abraca/"
os.makedirs(SHOTS, exist_ok=True)
NAMES = ["玩家 A", "玩家 B", "玩家 C", "玩家 D", "玩家 E"]
errs, fails = [], []

# 固定的牌局：照座位順序，玩家 A 先施法
REF = """ms.order=ids.slice();ms.turn=ids[0];ms.step='turn';ms.chain=0;ms.casts=0;ms.result=null;ms.roll=null;
var S=[[1,4,6,7,8],[5,7,7,7,8],[2,3,3,6,8],[5,6,6,7,8],[4,5,7,8,8]];ids.forEach(function(id,i){ms.stones[id]=S[i].slice();ms.life[id]=6;ms.pts[id]=0;ms.owls[id]=[];});
ms.secret=[2,3,4,5];ms.pile=ms.pile.slice();for(var u=1;u<=8;u++)ms.used[u]=0;ms.last={text:'第 1 輪開始，起始玩家為 '+r.players[0].name,seq:(ms.last?ms.last.seq:0)+1};r.setTimer(45000,'p_turn');return 1;"""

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

    # 角色分配：每支手機看到的一樣，從開場到下一輪、再玩一次都是同一位；男女人數平均
    ps = room(5); a = ps[0]; num = lambda x: x.split("avatar-")[1][:2]
    cast = lambda p: dict(zip([x.split("\n")[0].strip() for x in p.locator(".wz-rd li").all_inner_texts()], [num(x.get_attribute("src")) for x in p.locator(".wz-cast .wz-avi").all()]))
    rows = lambda p: dict(zip([x.strip() for x in p.locator(".wz-nm b").all_inner_texts()], [num(x.get_attribute("src")) for x in p.locator(".wz-p .wz-avi").all()]))
    start = cast(a); a.wait_for_timeout(500); a.screenshot(path=SHOTS + "intro.png")
    check(len(set(start.values())) == 5 and all(cast(p) == start for p in ps), "開場：五個人五個不同角色，每支手機看到的一樣")
    a.click("[data-a=introGo]"); wait(lambda: all(p.locator(".wz-p").count() == 5 for p in ps)); check(all(rows(p) == start for p in ps), "開始玩：每個人和開場是同一個角色")
    setr(a, REF); setr(a, "ms.pts[ids[0]]=6;ms.life[ids[1]]=1;return 1"); a.click(".wz-sp[data-v='6']"); wait(lambda: a.locator(".wz-end").count() == 1)
    check(num(a.locator(".wz-win .wz-avi").first.get_attribute("src")) == start["玩家 A"] and dict(zip([x.strip() for x in a.locator(".wz-rank li span").all_inner_texts()], [num(x.get_attribute("src")) for x in a.locator(".wz-rank .wz-avi").all()])) == start, "結算：獲勝者和排名也是同一個角色")
    a.click("[data-a=again]"); wait(lambda: a.locator(".wz-end").count() == 0 and a.locator(".wz-p").count() == 5); check(rows(a) == start, "再玩一次：角色不變")
    bal = a.evaluate("""(()=>{const A=MK_ABRACA_ASSETS;let bad=0;const seen={},big={f:0,m:0};for(let i=0;i<3000;i++){const L=A.lineup('R'+i.toString(36)+'x');if(new Set(L).size!==A.roles.length)bad++;
      for(let n=2;n<=5;n++){const f=L.slice(0,n).filter(x=>A.roles[x].g==='f').length;if(Math.abs(n-2*f)>1)bad++;if(n===5||n===3)big[f>n/2?'f':'m']++;}L.slice(0,4).forEach(x=>seen[x]=(seen[x]||0)+1);}return {bad,seen,big}})()""")
    print("　　3000 個房間統計", bal); check(bal["bad"] == 0 and len(bal["seen"]) == 7 and min(bal["seen"].values()) > 900 and min(bal["big"].values()) > 2500, "3000 個房間：2–5 人男女最多差一位，七個角色都會輪到"); close(ps)
    br.close()
print("頁面錯誤", errs[:5]); check(not errs, "沒有頁面錯誤、沒有缺圖")
print("\n" + ("全部通過" if not fails else f"失敗 {len(fails)} 項：" + "、".join(fails)))
sys.exit(1 if fails else 0)
