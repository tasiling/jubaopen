"""用 Safari 同核心的瀏覽器（WebKitGTK）當房主，逐款開局 → 選單 → 結束本局 → 結束，確認視窗看得到、按得到、會回到房間。
Chrome 測不出 Safari 專有的版面問題（2026-12 的「結束本局？」視窗在 iPhone 上被壓成空白）。
安裝：apt-get install webkit2gtk-driver xvfb、pip install selenium playwright；先開 Xvfb :77
執行：DISPLAY=:77 WEBKIT_DISABLE_COMPOSITING_MODE=1 WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS=1 python3 test/webkit_end.py http://localhost:8820/ [玩法,玩法] [截圖資料夾]"""
import sys, time, collections
from playwright.sync_api import sync_playwright
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service
def drv(w=390,h=844):
    o=Options(); o.binary_location="/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser"; o.add_argument("--automation")
    d=webdriver.WebKitGTK(options=o, service=Service("/usr/bin/WebKitWebDriver"))
    d.set_window_size(w,h); time.sleep(.5)
    iw,ih=d.execute_script("return [innerWidth,innerHeight]"); d.set_window_size(w+(w-iw),h+(h-ih)); time.sleep(.4)
    return d
B=sys.argv[1]; ONLY=sys.argv[2].split(",") if len(sys.argv)>2 and sys.argv[2] else None; SHOT=sys.argv[3] if len(sys.argv)>3 else ""
HIT="""const vis=e=>{const r=e.getBoundingClientRect();if(r.width<8||r.height<8)return false;const x=r.left+r.width/2,y=r.top+r.height/2;const t=document.elementFromPoint(x,y);return !!t&&(e.contains(t)||t.contains(e))};"""
def js(d,s,*a): return d.execute_script(HIT+s,*a)
def tap(d,cond,wait=4):
    t=time.time()
    while time.time()-t<wait:
        e=js(d,"const L=[...document.querySelectorAll('button,[data-a]')].filter(e=>!e.disabled&&vis(e)&&("+cond+"));return L[0]||null")
        if e:
            try: e.click(); return True
            except Exception as x: err=str(x)[:60]
        time.sleep(.15)
    return False
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); ps=[br.new_context(viewport={"width":390,"height":844}).new_page() for _ in range(2)]
    d=drv(); d.get(B); time.sleep(1); modes=ONLY or js(d,"return Object.keys(Room.modes).concat(['kill','relay','guess'])"); good=[]; bad=[]
    for m in modes:
        try:
            for p in ps: p.goto(B); p.evaluate("localStorage.removeItem('mk2_session');localStorage.removeItem('mk_left')")
            js(d,"localStorage.removeItem('mk2_session');localStorage.removeItem('mk_left');localStorage.setItem('mk_lastMode',arguments[0])",m); d.get(B); time.sleep(.5)
            js(d,"const n=document.querySelector('#name');n.value='全零';n.dispatchEvent(new Event('input',{bubbles:true}))"); tap(d,"e.dataset.a==='create'")
            t=time.time(); code=""
            while time.time()-t<8 and not code: code=js(d,"const e=document.querySelector('.lobby-code');return e?e.textContent.trim():''"); time.sleep(.1)
            for p,n in zip(ps,("弟弟","妹妹")): p.goto(B); p.fill("#name",n); p.fill("#room",code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code",timeout=8000)
            time.sleep(.4); js(d,"const e=[...document.querySelectorAll('[data-a=setBots]')];if(e.length)e[Math.min(2,e.length-1)].click()"); time.sleep(.3)
            tap(d,"e.dataset.a==='start'"); t=time.time()
            while time.time()-t<20:
                s=js(d,"return MK_UI.S().status")
                if s=="intro": js(d,"const e=document.querySelector('[data-a=introGo]');if(e)e.click()")
                if s=="playing": break
                time.sleep(.3)
            time.sleep(1.2); why=""
            if s!="playing": why="沒開局:"+str(s)
            else:
                AB="e.dataset.a==='abort'||(e.dataset.v==='abort')||(/結束本局/.test(e.textContent)&&e.tagName==='BUTTON')"
                tap(d,"e.tagName==='BUTTON'&&/^開始遊戲$/.test(e.textContent.trim())",1.5); js(d,"const b=[...document.querySelectorAll('[data-a=abort]')][0];if(b)b.scrollIntoView({block:'center'})"); time.sleep(2.5)
                if not tap(d,AB,.5):
                    if not tap(d,"(e.dataset.a==='nxMenu'||/menu/i.test((e.dataset.v||\"\")+(e.dataset.a||\"\")+e.id+e.className)||/選單|設定/.test((e.getAttribute('aria-label')||\"\")+e.textContent))",5): why="找不到選單"; SHOT and d.save_screenshot(SHOT+"/nomenu-"+m+".png")
                    elif not tap(d,AB,3): why="選單裡按不到結束本局"
                if not why:
                    time.sleep(.5)
                    if SHOT: d.save_screenshot(SHOT+"/"+m+".png")
                    if not tap(d,"e.dataset.a==='abortYes'",2.5): why="確認視窗裡按不到結束"
                    else:
                        t=time.time()
                        while time.time()-t<4 and js(d,"return MK_UI.S().status")!="lobby": time.sleep(.1)
                        if js(d,"return MK_UI.S().status")!="lobby": why="按了沒有回到房間"
            (bad if why else good).append(m+(":"+why if why else ""))
        except Exception as e: bad.append(m+":"+str(e).split("\n")[0][:90])
    print("可以結束",len(good),"/",len(modes)); print("\n".join(bad)); d.quit()
sys.exit(1 if bad else 0)
