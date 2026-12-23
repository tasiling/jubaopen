"""瀏覽器測試：風聲、演化論的單頁畫面。真的一直玩，每一步都檢查：最上面有沒有寫要做什麼、能按的東西是不是都在畫面裡、有沒有超出螢幕。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist　　用法：python3 test/e2e_table.py [每場秒數]"""
import sys, time, random, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = "http://localhost:8800"; SEC = int(sys.argv[1]) if len(sys.argv) > 1 else 40
fails, errs = [], []
def check(ok, msg):
    print(("✔ " if ok else "✘ ") + msg, flush=True)
    if not ok: fails.append(msg)
LOOK = """() => { const q = s => document.querySelector(s), W = innerWidth, H = innerHeight, bad = [], box = q('.tbx'); if (!box) return null; if (q('.fz-end')) return null;
  const pre = q('.fz-wait, .fz-ident, .fz-pick'), vis0 = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= W + 1 && r.top >= -1 && r.bottom <= H + 1; };
  if (pre) { document.querySelectorAll('.fz .tbb, .fs-tab').forEach(b => { if (!vis0(b)) bad.push('開局按鈕看不到：' + b.textContent.slice(0, 12)); }); if (document.documentElement.scrollHeight > H + 1 || pre.scrollHeight > pre.clientHeight + 1) bad.push('開局頁超出螢幕'); return { bad, st: 'go', title: pre.className.split(' ')[0], tag: '開局', over: 0 }; }
  const now = q('.tb-now'), h2 = now && now.querySelector('h2'), dock = q('.tb-dock'), main = q('.tb-main'), st = now ? now.className.match(/st-(\\w+)/)[1] : '', lay = q('.tbx-layer');
  if (!h2 || h2.textContent.trim().length < 3) bad.push('沒寫要做什麼');
  if (/undefined|null|NaN|\\[object/.test(box.innerText)) bad.push('有奇怪的字：' + box.innerText.match(/.{0,12}(undefined|null|NaN|\\[object).{0,12}/)[0]);
  if (document.documentElement.scrollWidth > W || document.documentElement.scrollHeight > H + 1) bad.push('整頁超出螢幕');
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= W + 1 && r.top >= -1 && r.bottom <= H + 1; };
  dock.querySelectorAll('.tbb').forEach(b => { if (!vis(b)) bad.push('按鈕看不到：' + b.textContent.slice(0, 12)); });
  document.querySelectorAll('.tbx .tbb span, .tbx .tbb small, .fs-me .g, .fs-me u').forEach(b => { const r = b.getBoundingClientRect(), p = b.closest('.tbb, .fs-me').getBoundingClientRect(); if (r.right > p.right + 1 || r.left < p.left - 1) bad.push('字超出按鈕：' + b.textContent.slice(0, 12)); });
  if (main.clientHeight < 84) bad.push('牌桌只剩 ' + main.clientHeight);
  const can = [...document.querySelectorAll('.tb-dock [data-a]:not([disabled]), .tb-main .can, .tb-main .lit, .tb-main .tbb, .fs-pick')].filter(e => { const r = e.getBoundingClientRect(); return r.top < H - 4 && r.bottom > 4 && r.left < W - 4; });
  if (st === 'go' && !lay && !can.length) bad.push('輪到你卻沒有東西可以按');
  return { bad, st, title: h2 ? h2.textContent : '', tag: now.querySelector('.tb-st').textContent, over: main.scrollHeight - main.clientHeight }; }"""
def play(p):  # 隨便按一個現在能按的
    ok = p.evaluate("""() => { const pre = document.querySelector('.fz-wait .tbb:not([disabled]), .fz-ident .tbb, .fs-pick'); if (pre) { pre.click(); return 'pre'; } const L = [...document.querySelectorAll('.tbx-layer .tbb.go, .tbx-layer .dh button')].slice(0, 1); if (L.length) { L[0].click(); return 'layer'; }
      const st = (document.querySelector('.tb-now') || {}).className || ''; if (!/st-(go|may)/.test(st) || (/st-may/.test(st) && Math.random() < .7)) return '';
      const C = [...document.querySelectorAll('.tb-dock .tbb:not([disabled]), .tb-dock .fs-card[data-a], .tb-dock .ev-card[data-a], .tb-main .can, .tb-main .lit, .tb-main .tbb, .tb-main .fs-pick, .ev-seg button, .ev-slot')].filter(e => !/sheet|reset/.test(e.dataset.a) && !(e.dataset.a === 'x.cancel' && Math.random() < .6));
      if (!C.length) return ''; const e = C[Math.floor(Math.random() * C.length)]; e.click(); return e.dataset.a; }""")
    return ok
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for mode, bots, w, h, title in (("fengsheng", 3, 390, 664, "風聲 4 人"), ("fengsheng", 6, 360, 600, "風聲 7 人小手機"), ("fengsheng", 2, 1280, 720, "風聲 3 人筆電"), ("evolution", 2, 390, 664, "演化論 3 人"), ("evolution", 5, 360, 600, "演化論 6 人小手機")):
        urllib.request.urlopen(BASE + "/_reset")
        p = br.new_context(viewport={"width": w, "height": h}, has_touch=w < 700, is_mobile=w < 700).new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(BASE)
        p.evaluate("m => localStorage.setItem('mk_lastMode', m)", mode); p.fill("#name", "全零"); p.click("[data-a=create]"); p.wait_for_selector(".lobby-code")
        b = p.locator('[data-a=setBots][data-v="%d"]' % bots)
        if not b.count(): b = p.locator("[data-a=setBots]").last
        b.click(); p.wait_for_timeout(500); p.click("[data-a=start]"); p.wait_for_selector(".tbx", timeout=9000)
        bad, seen, n, acts, t0 = {}, {}, 0, {}, time.time()
        while time.time() - t0 < SEC:
            s = p.evaluate(LOOK)
            if not s:
                if p.locator("[data-a=again]").count(): p.click("[data-a=again]"); p.wait_for_timeout(800)
                p.wait_for_timeout(200); continue
            n += 1; seen[s["tag"] + "｜" + s["title"]] = max(s["over"], seen.get(s["tag"] + "｜" + s["title"], 0))
            for x in s["bad"]:
                if x not in bad: bad[x] = s["title"]; p.screenshot(path="/tmp/table_bad_%s_%d.png" % (mode, len(bad)))
            a = play(p); acts[a] = acts.get(a, 0) + 1; p.wait_for_timeout(120)
        check(not bad, title + "：看了 " + str(n) + " 個瞬間、" + str(len(seen)) + " 種狀況，每次都有寫要做什麼，能按的都在畫面裡" + ("：" + str(bad) if bad else ""))
        if "-v" in sys.argv: print("   ", acts); [print("   ", v, k) for k, v in sorted(seen.items(), key=lambda x: -x[1])[:14]]
        p.close()
    br.close()
check(not errs, "沒有 JS 錯誤" + ("：" + " | ".join(sorted(set(errs))[:5]) if errs else ""))
print("失敗：" + "、".join(fails) if fails else "全部通過"); sys.exit(1 if fails else 0)
