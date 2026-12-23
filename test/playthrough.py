"""三支手機像真人一樣從畫面上亂玩，找出：按了被擋住、按了沒反應、輪到你卻沒東西可按、重新整理回不來、左右超出、程式錯誤。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist
用法：python3 test/playthrough.py <埠> <輸出名> 玩法,玩法…（截圖在 /tmp/play/<輸出名>/）
環境變數：SEC 每款玩幾秒、SEED 亂數、LAT 模擬網路延遲毫秒、RELOAD 每輪重新整理的機率、FOLD=1 量按鈕大小和要捲多遠、SHOT=1 每個階段各截一張圖、DESK=1 改用三種電腦尺寸"""
import sys, time, json, os, random, re, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
PORT, OUTN, ONLY = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
LAT = int(os.environ.get("LAT", "0")); RELOAD = float(os.environ.get("RELOAD", "0"))
SLOW = """(() => { const f = window.fetch; window.fetch = function () { const a = arguments, me = this; return new Promise(r => setTimeout(r, %d + Math.random() * 60)).then(() => f.apply(me, a)); }; })()""" % LAT
BASE = "http://localhost:" + PORT; SEC = int(os.environ.get("SEC", "50")); OUT = "/tmp/play/" + OUTN + "/"; os.makedirs(OUT, exist_ok=True)
random.seed(int(os.environ.get("SEED", "11"))); urllib.request.urlopen(BASE + "/_reset")
issues = {}; folds = {}; SHOT = os.environ.get("SHOT"); seen = {}
def note(mode, kind, msg, ex=""):
    k = (mode, kind, msg); e = issues.setdefault(k, [0, ex]); e[0] += 1
INIT = r"""() => { if (window.__pl) return; const P = window.__pl = { toasts: [] };
 new MutationObserver(() => { const t = document.getElementById('toast'); if (t && t.style.display !== 'none' && t.innerText.trim()) P.toasts.push([Date.now(), t.innerText.trim()]); }).observe(document.getElementById('toast'), { childList: true, attributes: true, subtree: true });
 P.snap = () => document.getElementById('app').innerHTML.replace(/width: ?[\d.]+%/g, '').replace(/剩 \d+ 秒|剩 \d+ 分 \d+ 秒/g, '').replace(/data-(ends|total|start|left)[^ >]*/g, '');
 P.list = () => [...document.querySelectorAll('.nx-mid [data-a], .stage [data-a], .hand [data-a], .players [data-a]')].filter(b => !b.disabled && b.offsetParent && !/^(leave|abort|volToggle|rulesToggle|rulesJump|ansReplay|humReplay|replay|soundTest|soundHelp|playBlocked|noop|reloadApp|pdZoom)/.test(b.getAttribute('data-a')));
 P.click = async (i) => { const L = P.list(); if (!L.length) return null; const b = L[i % L.length]; const a = b.getAttribute('data-a'), v = b.getAttribute('data-v') || b.getAttribute('data-id') || '';
   b.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 30)); const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const ban = document.getElementById('banner');
   const covered = !(el && (el === b || b.contains(el) || el.closest('[data-a]') === b)) ? (el ? el.tagName + '.' + (el.className.baseVal !== undefined ? el.className.baseVal : el.className) : '畫面外') : '';
   const before = P.snap(), t0 = Date.now(); if (!b.isConnected) return { a, gone: 1 }; b.click(); let changed = false; while (Date.now() - t0 < 1500) { await new Promise(r => setTimeout(r, 50)); if (P.snap() !== before) { changed = true; break; } if (P.toasts.some(t => t[0] >= t0)) break; }
   await new Promise(r => setTimeout(r, 60)); return { a, v, label: (b.innerText || '').trim().slice(0, 18), covered, changed, w: Math.round(r.width), h: Math.round(r.height), toast: P.toasts.filter(t => t[0] >= t0).map(t => t[1])[0] || '' }; }; }"""
CHECK = r"""() => { const d = document.documentElement, o = d.scrollWidth - innerWidth; let who = ''; if (o > 1) for (const e of document.querySelectorAll('#app *')) { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1) { who = e.tagName + '.' + e.className; } }
 const st = document.querySelector('.stage'), t = st ? st.innerText : ''; const m = /[^\n]*(輪到你|換你)[^\n]*/.exec(t); const odd = /undefined|NaN|\[object/.exec(document.getElementById('app').innerText);
 const cut = new Set(); if (st) for (const e of st.querySelectorAll('svg, b, small, span, i')) { if (e.children.length && e.tagName !== 'svg') continue; if (e.ownerSVGElement || e.closest('.timer')) continue; const r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6) continue;
  for (let a = e.parentElement; a && a !== st; a = a.parentElement) { const c = getComputedStyle(a); if (/auto|scroll/.test(c.overflowX + c.overflowY)) break; if (!/hidden|clip/.test(c.overflowX + c.overflowY)) continue; if (c.textOverflow === 'ellipsis' || c.webkitLineClamp !== 'none') break;
   const q = a.getBoundingClientRect(), d = Math.max(q.top - r.top, r.bottom - q.bottom, q.left - r.left, r.right - q.right); if (d > 3) cut.add((a.className || a.tagName) + ' ⊃ ' + (e.className.baseVal !== undefined ? e.className.baseVal : e.className || e.tagName) + (e.tagName === 'svg' ? '' : '「' + e.textContent.slice(0, 8) + '」') + ' 切掉約 ' + Math.ceil(d / 4) * 4 + 'px'); break; } }
 return { cut: [...cut].slice(0, 5), over: o, who: String(who).slice(0, 60), mine: m ? m[0].slice(0, 30) : '', odd: odd ? odd[0] : '', n: document.querySelectorAll('.stage [data-a]:not([disabled]):not([data-a=noop]), .hand [data-a]:not([disabled])').length + document.querySelectorAll('.stage canvas').length, small: [...document.querySelectorAll('input[type=text], input:not([type]), textarea, select, input[type=number]')].filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => (e.id || e.className || e.tagName) + ' ' + getComputedStyle(e).fontSize) }; }"""
TXT = ["星空", "我愛你", "蘋果", "下雨", "圓圓的", "晚安", "Love", "很大"]
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=/tmp/melody.wav", "--autoplay-policy=no-user-gesture-required"])
    ps = []; cur = {"m": "?"}
    for n, W, H in [("全零", 1366, 768), ("弟弟", 1280, 720), ("妹妹", 1440, 900)] if os.environ.get("DESK") else [("全零", 390, 750), ("弟弟", 360, 620), ("妹妹", 412, 820)]:
        p = br.new_context(viewport={"width": W, "height": H}, has_touch=not os.environ.get("DESK"), reduced_motion="reduce").new_page(); p.set_default_timeout(6000)
        if LAT: p.add_init_script(SLOW)
        p.on("pageerror", lambda e: note(cur["m"], "程式錯誤", str(e)[:160])); p.on("console", lambda m: note(cur["m"], "console", m.text[:160]) if m.type == "error" and "Failed to load" not in m.text else None)
        p.goto(BASE); p.evaluate(INIT); p.fill("#name", n)
        if not ps: p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000); code = p.inner_text(".lobby-code").strip()
        else: p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        ps.append(p)
    a = ps[0]; time.sleep(1)
    tabs = a.evaluate("() => [...document.querySelectorAll('[data-a=lobbyTab]')].map(b => b.getAttribute('data-v'))"); where = {}
    for t in tabs:
        a.click("[data-a=lobbyTab][data-v=%s]" % t); time.sleep(.12)
        for g in a.evaluate("() => [...document.querySelectorAll('[data-a=pickGame]')].map(b => b.getAttribute('data-v'))"): where[g] = t
    where["kwchain"] = "sing"
    for g in ONLY:
        cur["m"] = g
        try:
            a.click("[data-a=lobbyTab][data-v=%s]" % where[g]); time.sleep(.1)
            if g == "kwchain": a.click("[data-a=pickGame][data-v=keyword]"); time.sleep(.3); a.locator("[data-a=setMode][data-v=kwchain]").first.click()
            else: a.click("[data-a=pickGame][data-v=%s]" % g)
            time.sleep(.4)
            if a.locator("[data-a=setQ]").count(): a.locator("[data-a=setQ]").first.click(); time.sleep(.2)
            if a.locator("[data-a=setBots]").count():
                b = a.locator("[data-a=setBots]"); b.nth(min(1, b.count() - 1)).click(); time.sleep(.3)
            if a.locator("[data-a=start][disabled]").count():
                if a.locator("[data-a=setBots]").count(): a.locator("[data-a=setBots]").last.click(); time.sleep(.3)
                if a.locator("[data-a=start][disabled]").count(): note(g, "不能開始", a.inner_text("[data-a=start]")); continue
            a.click("[data-a=start]"); t0 = time.time()
            while time.time() - t0 < 14 and a.locator(".lobby-code").count(): time.sleep(.1)
            if a.locator(".lobby-code").count(): note(g, "開不起來", a.inner_text("#toast")); continue
            time.sleep(2.8); t0 = time.time(); n = idle = fired = rel = 0; hist = []; stuck = {}
            while time.time() - t0 < SEC:
                st = a.evaluate("() => window.MK_TEST_ROOM(r => [r.status, (r.ms && r.ms.step) || (r.pending && r.pending.kind + '_' + r.pending.step) || r.stage, r.timerKind, r.timerEndsAt ? Math.round((r.timerEndsAt - r.now()) / 1000) : null])")
                if not st or st[0] != "playing": break
                acted = 0
                if SHOT:
                    k = (g, str(st[1]))
                    if seen.get(k, 0) < 2:
                        seen[k] = seen.get(k, 0) + 1
                        for pi, p in enumerate(ps[:2]): p.wait_for_timeout(350); p.screenshot(path="%s%s_%s_%d%d.png" % (OUT, g, re.sub(r"\W", "", str(st[1])), seen[k], pi))
                for pi, p in enumerate(ps):
                    c = p.evaluate(CHECK)
                    if c["over"] > 1: note(g, "畫面左右超出", "%d px" % c["over"], "%s %s" % (st[1], c["who"]))
                    if os.environ.get("FOLD") and st[1] not in ("pick",):
                        f = p.evaluate("""() => { const L = window.__pl ? window.__pl.list() : []; if (!L.length) return null; const r = L[0].getBoundingClientRect(); const sm = L.filter(b => { const q = b.getBoundingClientRect(); return q.height < 34 || q.width < 34; }).map(b => { const q = b.getBoundingClientRect(); return b.getAttribute('data-a') + ' ' + Math.round(q.width) + 'x' + Math.round(q.height); }); return { y: Math.round(r.top + scrollY), a: L[0].getAttribute('data-a'), last: Math.round(L[L.length-1].getBoundingClientRect().bottom + scrollY), sm: [...new Set(sm)].slice(0, 4) }; }""")
                        if f:
                            F = folds.setdefault(g, [0, "", 0]);
                            if f["y"] > F[0]: folds[g][0] = f["y"]; folds[g][1] = f["a"] + "@" + str(st[1])
                            folds[g][2] = max(F[2], f["last"])
                            for x in f["sm"]: note(g, "按鈕偏小(<34)", x)
                    for x in c["cut"]: note(g, "內容被切掉", x, st[1])
                    for x in c["small"]: note(g, "輸入框字太小(iPhone會放大)", x)
                    if c["odd"]: note(g, "畫面怪字", c["odd"], st[1])
                    if c["mine"] and not c["n"]: stuck[pi] = stuck.get(pi, 0) + 1
                    else: stuck[pi] = 0
                    if stuck[pi] == 3: note(g, "說輪到你卻沒東西可按", c["mine"], st[1])
                if RELOAD and random.random() < RELOAD:
                    pi = random.choice([1, 2, 1, 2, 0]); p = ps[pi]; p.reload(); t1 = time.time(); ok = False
                    while time.time() - t1 < 12:
                        if p.evaluate("() => !!document.querySelector('.stage, .lobby-code, .players')"): ok = True; break
                        time.sleep(.1)
                    p.evaluate(INIT); rel += 1
                    if not ok: note(g, "重新整理後回不來", ["房主", "玩家", "玩家"][pi], st[1])
                    if pi == 0: time.sleep(.5)
                    continue
                for pi, p in enumerate(ps):
                    for el in p.query_selector_all(".stage input[type=text], .stage input:not([type])"):
                        try:
                            if not el.input_value() or random.random() < .3: el.fill(random.choice(TXT) + (str(random.randint(1, 99)) if random.random() < .3 else ""))
                        except Exception: pass
                    r = p.evaluate("(i) => window.__pl.click(i)", random.randint(0, 999))
                    if not r: continue
                    acted += 1; n += 1
                    if r.get("gone"): continue
                    hist.append(r["a"]); tag = r["a"] + ("「" + r["label"].split("\n")[0] + "」" if r["label"] else "")
                    if r["covered"]: note(g, "按鈕被擋住", r["a"] + " ← " + r["covered"][:50], st[1])
                    if r["toast"]: note(g, "按了被拒絕", r["a"] + " → " + re.sub(r"\d+", "#", r["toast"])[:60], st[1] + " " + tag)
                    elif not r["changed"]: note(g, "按了沒反應", r["a"], st[1] + " " + tag)
                    if r["h"] < 26 or r["w"] < 26: note(g, "按鈕太小", "%s %dx%d" % (r["a"], r["w"], r["h"]), tag)
                if not acted:
                    idle += 1
                    if st[2] is None and not st[0] == "ended": note(g, "沒人能按也沒有倒數", str(st[1]))
                    if idle >= 2:
                        fired += 1; idle = 0
                        a.evaluate("() => window.MK_TEST_ROOM(r => { if (r.timerKind && r.status === 'playing') { const k = r.timerKind; r.clearTimer(); r.fireTimer(k); } })")
                    time.sleep(.15)
                else: idle = 0
            st = a.evaluate("() => window.MK_TEST_ROOM(r => [r.status, (r.ms && r.ms.step) || r.stage])")
            print("%-10s %s 點擊 %d 快轉 %d 重整 %d %s" % (g, "玩完" if st and st[0] == "ended" else "時間到(%s)" % st[1], n, fired, rel, ",".join(sorted(set(hist)))), flush=True)
            a.screenshot(path=OUT + g + ".png", full_page=True)
            if st and st[0] != "ended": a.evaluate("() => window.MK_TEST_ROOM((r, M) => { if (r.mode === 'telephone' && r.ms.step !== 'show') M.telephone.toShow(r); })"); a.evaluate("window.MK_TEST_END()")
            time.sleep(.6)
            for p in ps:
                if "undefined" in p.inner_text("#app") or "NaN" in p.inner_text("#app"): note(g, "結算畫面怪字", "undefined/NaN")
            a.locator("[data-a=restart]").first.click(timeout=15000); a.wait_for_selector(".lobby-code", timeout=8000); time.sleep(.2)
        except Exception as e:
            note(g, "測試中斷", str(e)[:200].replace("\n", " ")); print(g, "中斷", str(e)[:100].replace("\n", " "), flush=True)
            try: a.screenshot(path=OUT + g + "_err.png"); a.evaluate("window.MK_TEST_END()"); time.sleep(.5); a.locator("[data-a=restart]").first.click(timeout=15000); a.wait_for_selector(".lobby-code", timeout=8000)
            except Exception: pass
    br.close()
if folds: print("\n== 第一個按鈕最遠在幾 px／最後一個 =="); [print("%-10s %5d  %5d  %s" % (k, v[0], v[2], v[1])) for k, v in sorted(folds.items(), key=lambda x: -x[1][0])]
print("\n==== 問題 ====")
for k, v in sorted(issues.items(), key=lambda x: (x[0][1], x[0][0])): print("%-8s %-10s x%-3d %s  [%s]" % (k[1], k[0], v[0], k[2], v[1]))
