"""歌詞填空：從畫面開一局玩到完。歌詞庫很慢、很多歌沒有歌詞、有人連不上時，十題都要玩得完，中間不能停在「正在準備歌詞」。
先執行：bun test/fakefb.js 8800 /tmp/mk2dist（建置時加 --lrclib-base http://localhost:8800/lrclib）
伺服器版：BASE=http://localhost:8820 python3 test/e2e_fill.py（serve.mjs 的第四個參數給 {"lrclibBase":"http://localhost:8820/lrclib"}）"""
import json, os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

BASE = os.environ.get("BASE", "http://localhost:8800"); SERVER = "8800" not in BASE and "8806" not in BASE
SHOTS = "/home/claude/musickill2/shots/"
errs, fails = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label, flush=True)
    if not c: fails.append(label)
def lrc(**k): urllib.request.urlopen(urllib.request.Request(BASE + "/_lrc", data=json.dumps(k).encode(), method="POST")).read()
def stat(): return json.loads(urllib.request.urlopen(BASE + "/_lrcstat").read())
STATE = "() => MK_TEST_ROOM(r => ({ step: r.ms && r.ms.step, done: r.ms ? r.ms.done : 0, want: r.ms ? r.ms.want : 0, status: r.status, log: r.log.length ? r.log[r.log.length - 1].text : '', nos: r.songs.filter(s => s.lyricsNo).length, bad: r.songs.filter(s => s.lyricsBad).length }))"
SKIP = "() => MK_TEST_ROOM(r => { if (r.ms.step === 'answer' || r.ms.step === 'reveal') r.setTimer(30, r.timerKind); })"

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    def play(title, n=2, sec=3.0, shot=None, mid=None, **k):
        """玩一局，每題停 sec 秒。回傳：最後的狀態、開場以外最久停在準備畫面幾秒、查詢統計"""
        urllib.request.urlopen(BASE + "/_reset").read(); lrc(**k); ps = []
        for i in range(n):
            p = br.new_context(viewport={"width": 390, "height": 844}).new_page()
            p.on("pageerror", lambda e: errs.append(str(e)) if "mkhp" not in str(e) else None);  # mkhp：試聽查詢太晚回來。測試站全部共用一個網址，瀏覽器同時只能連六條，歌詞查詢慢的時候會擠到它
            p.goto(BASE); ps.append(p)
        a = ps[0]; a.fill("#name", "全零"); a.evaluate("localStorage.setItem('mk_lastMode', 'fill')"); a.click("[data-a=create]"); a.wait_for_selector(".lobby-code", timeout=9000); code = a.inner_text(".lobby-code").strip()
        for p, nm in zip(ps[1:], ("弟弟", "妹妹")): p.fill("#name", nm); p.fill("#room", code); p.click("[data-a=join]"); p.wait_for_selector(".lobby-code", timeout=8000)
        a.wait_for_timeout(1500); a.click("[data-a=start]"); t0 = at = time.time(); s = {}; wait0 = worst = 0; last = None; took = False
        while time.time() - t0 < 200:
            s = a.evaluate(STATE); key = (s["step"], s["done"]); now = time.time()
            if key != last: last, at = key, now
            if s["status"] == "ended": break
            if s["step"] == "loading":
                if s["done"]: worst = max(worst, now - at)
                else: wait0 = now - t0
                if shot and not took and now - at > 0.6: a.screenshot(path=SHOTS + shot); took = True
            elif now - at > sec / 2: a.evaluate(SKIP); at = now
            if mid and s["done"] == 3: mid(ps); mid = None
            time.sleep(0.2)
        q = stat(); print("  ［%s］第 %d 題結束：%s｜第一題等 %.1f 秒，中間最久等 %.1f 秒｜看過 %d 首，沒歌詞 %d、連不上 %d｜%s" % (title, s["done"], s["log"], wait0, worst, s["want"], s["nos"], s["bad"], json.dumps(q)), flush=True)
        for p in ps: p.context.close()
        return s, worst, q

    s, w, q = play("都查得到", slow=300, lanes=6)
    check(s["done"] == 10 and w < 2, "每首都有歌詞：十題玩完"); check(max(q["peak"].values()) <= 2, "每台裝置一次只查一個")
    s, w, q = play("一半的歌沒有歌詞", slow=600, lanes=6, miss=5)
    check(s["done"] == 10 and w < 4, "一半的歌沒有歌詞：換別首補上，十題玩完")
    s, w, q = play("七成的歌沒有歌詞", slow=400, lanes=6, miss=7)
    check(s["done"] == 10, "七成的歌沒有歌詞：十題照樣玩完")
    s, w, q = play("一開始連不上", slow=300, lanes=6, fail=10)
    check(s["done"] == 10, "前十次查詢都失敗：等一下重查，十題玩完")
    s, w, q = play("歌詞庫很慢", slow=3000, lanes=6, miss=3, n=3, sec=8)
    check(s["done"] == 10 and w < 8, "每次查詢要三秒：十題玩完")
    s, w, q = play("和真的歌詞庫一樣的流量限制", slow=400, lanes=6, miss=3, rate=60, burst=8, n=3, sec=6)
    check(s["done"] == 10 and w < 6, "有流量限制（一分鐘 60 次）：十題玩完，中間不用久等"); check(q["early"] <= 4 and q["r429"] <= 10, "被擋下來時照它說的時間等，不會一直重查（被擋 %d 次，提早重查 %d 次）" % (q["r429"], q["early"]))
    s, w, q = play("全部連不上", shot="fill_down.png", down="all")
    check(s["done"] == 0 and "連不上" in s["log"], "歌詞庫整個連不上：說明原因並結束，不會一直停著")
    if SERVER:
        s, w, q = play("伺服器的查詢次數用完", slow=400, lanes=6, miss=3, cap=6)
        check(s["done"] == 10 and q["n"]["device"] > 10, "伺服器不能再查：玩家的裝置幫忙查，十題玩完")
        s, w, q = play("玩家的裝置都連不上", slow=400, lanes=6, miss=3, down="device")
        check(s["done"] == 10 and q["n"]["server"] > 10, "玩家的裝置連不上：伺服器自己查，十題玩完")
        restart = lambda ps: urllib.request.urlopen(urllib.request.Request(BASE + "/_test/evict?room=" + ps[0].evaluate("MK_UI.S().code"), data=b"", method="POST")).read()
        s, w, q = play("玩到一半伺服器重新啟動", slow=400, lanes=6, miss=3, mid=restart)
        check(s["done"] == 10, "玩到一半伺服器重新啟動：歌詞重新查，十題玩完")
    br.close()
print("頁面錯誤：", errs or "沒有")
print("全部通過" if not fails and not errs else "失敗：" + "、".join(fails))
sys.exit(1 if fails or errs else 0)
