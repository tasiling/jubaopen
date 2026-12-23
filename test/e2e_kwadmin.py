# 曲庫管理頁：在瀏覽器建立關鍵字接唱的歌詞索引，存進資料庫（kwidx），可以暫停、接著建
# 需要 /lrclibkw 假歌詞庫，見 test/run_kwadmin.sh
import json, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8801"
fails, errs = [], []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)
def db(path):
    return json.loads(urllib.request.urlopen(BASE + "/" + path + ".json").read() or "null")
urllib.request.urlopen(BASE + "/_reset")
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    p = br.new_context(viewport={"width": 420, "height": 900}).new_page(); p.set_default_timeout(15000)
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.on("dialog", lambda d: d.accept())
    p.goto(BASE + "/admin.html?kwmax=40")
    p.fill("#email", "admin@test.dev"); p.fill("#pw", "secret123"); p.click("#loginBtn")
    p.wait_for_selector("#kwCard", state="visible")
    p.wait_for_function("document.getElementById('kwStatus').textContent.length > 0")
    check("還沒有歌詞索引" in p.inner_text("#kwStatus"), "一開始顯示還沒有歌詞索引")
    p.click("#rulesBtn"); p.wait_for_timeout(200)
    check('"kwidx"' in p.inner_text("#rulesBox"), "資料庫規則裡有 kwidx")
    p.click("#rulesBtn")
    # 先建一部分再暫停
    p.click("#kwBuild")
    p.wait_for_function("/正在查歌詞/.test(document.getElementById('kwStatus').textContent)")
    time.sleep(0.6)
    p.click("#kwStop")
    p.wait_for_function("/已暫停/.test(document.getElementById('kwStatus').textContent)", timeout=30000)
    n1 = len(db("kwidx/work") or {})
    check(0 < n1 < 40 and db("kwidx/meta") is None, "暫停時已存了 %d 首的進度，還沒產生索引" % n1)
    p.reload(); p.wait_for_function("/繼續/.test(document.getElementById('kwStatus').textContent)")
    check("已經查過" in p.inner_text("#kwStatus"), "重新整理後看得到查過幾首")
    p.click("#kwBuild")
    p.wait_for_function("/建好了/.test(document.getElementById('kwMsg').textContent)", timeout=90000)
    meta = db("kwidx/meta")
    check(meta and meta["songs"] == 40 and meta["found"] == 40 and len(meta["files"]) > 50, "接著建完：40 首都找到歌詞，%d 個關鍵字" % (len(meta["files"]) if meta else 0))
    w = meta and db("kwidx/w/" + list(meta["files"].values())[0]["f"])
    check(isinstance(w, str) and len(json.loads(w)["s"]) == 40, "每個關鍵字的索引存成一段文字")
    try: p.wait_for_function("/目前的索引/.test(document.getElementById('kwStatus').textContent)", timeout=8000); ok = True
    except Exception: ok = False
    check(ok and "40 首裡找到 40 首" in p.inner_text("#kwStatus"), "狀態顯示目前的索引")
    # 全部重建
    p.click("#kwReset")
    p.wait_for_function("/建好了/.test(document.getElementById('kwMsg').textContent) && !document.getElementById('kwBuild').disabled", timeout=90000)
    meta2 = db("kwidx/meta")
    check(meta2 and meta2["built"] != meta["built"] and meta2["found"] == 40, "全部重建會重新產生索引")
    br.close()
errs = [e for e in errs if "favicon" not in e]
check(not errs, "沒有頁面錯誤" + ("：" + " | ".join(errs[:3]) if errs else ""))
print("\n失敗：" + str(len(fails)) if fails else "\n全部通過")
sys.exit(1 if fails else 0)
