#!/usr/bin/env python3
"""把 src/ 組成可以直接放上 GitHub Pages 的 dist/。

用法：
  python3 build.py                          # config.js 留空白，之後手動填
  python3 build.py --url https://xxx.firebasedatabase.app --key AIza...
"""
import argparse, json, pathlib, re, shutil

ROOT = pathlib.Path(__file__).parent
SRC, DIST = ROOT / "src", ROOT / "dist"

ap = argparse.ArgumentParser()
ap.add_argument("--url", default="", help="Firebase Realtime Database 網址")
ap.add_argument("--key", default="", help="Firebase 網頁 API 金鑰")
ap.add_argument("--auth-base", default="", help="測試用：替換登入服務網址")
ap.add_argument("--token-base", default="", help="測試用：替換換發權杖網址")
ap.add_argument("--itunes-base", default="", help="測試用：替換 Apple 搜尋網址")
ap.add_argument("--deezer-base", default="", help="測試用：替換 Deezer 網址")
ap.add_argument("--preview-base", default="", help="測試用：替換內建歌單的試聽網址開頭")
ap.add_argument("--resolve-gap", type=int, default=0, help="測試用：查試聽的間隔毫秒")
ap.add_argument("--think", type=float, default=None, help="測試用：電腦玩家思考時間的倍數（測試站預設 0.5，正式站是 1）")
ap.add_argument("--intro", action="store_true", help="測試用：測試站也顯示開場標題（預設不顯示，測試才不用等）")
ap.add_argument("--lrclib-base", default="", help="測試用：替換歌詞庫網址")
ap.add_argument("--kwidx", default="", help="測試用：關鍵字歌詞索引的資料夾")
ap.add_argument("--server", action="store_true", help="裁判在 Cloudflare 伺服器上執行的版本（server/）：玩家頁改連伺服器，並產生 server/gen/rules.js")
ap.add_argument("--keep-rules", action="store_true", help="測試用：伺服器版的玩家頁照舊帶著遊戲規則和裁判程式（和瘦身後的版本比對用，不能拿來發布）")
ap.add_argument("--out", default=str(DIST))
args = ap.parse_args()
out = pathlib.Path(args.out)


# 有自己整頁畫面的遊戲：畫面程式和樣式各打包成 g/<名稱>.js，等待室選到那款才下載（app.js 的 packLoad）；首頁和其他遊戲不用等這些
# 鍵是 src 底下的檔案或資料夾；規則引擎（mystery/engine.js 等）留在主程式，房主和測試都要用
PACK_OF = {"brew": "brew", "clues": "clues", "quacks": "quacks", "letter": "letter", "masq": "masq", "cheaty": "cheaty", "abraca": "abraca", "table": "fs", "fs": "fs",
           "pk": "pk", "bar": "bar", "mystery/view.js": "mystery", "mystery/mystery.css": "mystery", "modernart": "modernart", "evolution": "evolution", "island": "island", "heist/view.js": "heist", "heist/heist.css": "heist", "pandemic": "pandemic", "splendor": "splendor", "azulx": "azulx", "omen": "omen"}
PACK_MODES = {**{m: ["pk"] for m in ("big2", "sevens", "fishing", "chinese", "holdem", "blackjack", "tenhalf")}, "dice": ["pk", "bar"], "liarbar": ["pk", "bar"], "brew": ["brew"], "clues13": ["clues"], "quacks": ["quacks"], "letter": ["splendor", "letter"], "masq": ["masq"], "cheaty": ["cheaty"], "abraca": ["abraca"], "fengsheng": ["fs"],
              "mystery": ["mystery"], "mytrade": ["mystery"], "modernart": ["modernart"], "evolution": ["evolution"], "island": ["island"], "heist": ["heist"], "pandemic": ["pandemic"], "splendor": ["splendor"], "azul": ["azulx"], "omen": ["omen"]}  # 情書的玩家頭像用璀璨寶石的 MK_FACES


def part(path):
    """讀一個原始檔；屬於某個遊戲包的話前後加記號，最後再切出去（中間的 @@…_V@@ 照常替換）"""
    text = (SRC / path).read_text(encoding="utf-8")
    pk = PACK_OF.get(path) or PACK_OF.get(path.split("/")[0]) if "/" in path else None
    if not pk or path.endswith(("mystery/engine.js", "mystery/mode.js", "omen/parts.js", "omen/bot.js", "omen/mode.js")):  # 異變奇談：規則零件和電腦玩家留在主程式，主題資料和畫面才放進遊戲包
        return text
    kind = "css" if path.endswith(".css") else "js"
    return "/*@@PK:%s:%s*/%s/*@@PKEND*/" % (pk, kind, text)


def scope(css, root):
    """樣式的每個選擇器前面加上 root（@media、@container 裡面也加、@keyframes 不動），免得和其他遊戲同名的 class 互相影響；已經從 html 開始寫的不動"""
    css, out, i = re.sub(r"/\*.*?\*/", "", css, flags=re.S), [], 0
    def one(sel):
        parts, dep, cur = [], 0, ""
        for c in sel:
            dep += (c in "([") - (c in ")]")
            if c == "," and not dep: parts.append(cur); cur = ""
            else: cur += c
        return ", ".join(p.strip() if p.strip().startswith("html") else root + " " + p.strip() for p in parts + [cur])
    while i < len(css):
        b, e = css.find("{", i), css.find("}", i)
        if e >= 0 and (b < 0 or e < b): out.append("}"); i = e + 1; continue  # @media 收尾
        if b < 0: break
        head = css[i:b].strip()
        if head.startswith(("@media", "@supports", "@container")): out.append(head + " {"); i = b + 1; continue
        d, j = 1, b + 1
        while d: d += (css[j] == "{") - (css[j] == "}"); j += 1
        out.append((head if head.startswith("@") else one(head)) + " " + css[b:j]); i = j
    return "\n".join(out) + "\n"


SLIM = {}  # 伺服器版：瘦身後的規則檔（檔名 → 內容），由下面的 slim() 填


def bundle(page, scripts):
    html = (SRC / page).read_text(encoding="utf-8")
    js = "\n;\n".join(SLIM[s] if s in SLIM else part(s) for s in scripts)
    js = re.sub(r"</(script)", r"<\\/\1", js, flags=re.I)
    assert html.count("/*@@SCRIPTS*/") == 1, page
    icons = hashlib.sha1(b"".join((SRC / f).read_bytes() for f in ("og.jpg", "icon-64.png", "icon-180.png"))).hexdigest()[:8]  # 圖換了網址就跟著變，聊天室才會重新抓縮圖
    return html.replace("/*@@SCRIPTS*/", "\n" + js + "\n").replace("@@ICON_V@@", icons)


# 異變奇談：每個主題三個檔（資料、劇本、文字）和畫面一起放在遊戲包 g/omen.js，選到這款才下載。加主題時 src/omen.js 的 OM.THEMES 也要加
OMEN_PACK = [f"omen/{t}{x}.js" for t in re.findall(r'\["(\w+)", "', re.search(r"OM\.THEMES = (.*?);", (SRC / "omen.js").read_text(encoding="utf-8"), re.S).group(1)) for x in ("", ".scn", ".text")] + ["omen/view.js"]

if out.exists():
    shutil.rmtree(out)
out.mkdir(parents=True)
common = ["net.js", "audio.js", "engine.js", "kwbuild.js"]
import base64, hashlib


def secure(html):
    """加上內容安全政策（CSP）：只有網站自己的程式能執行，別人塞進房間資料裡的 HTML 不會變成程式。
    內嵌的 <script> 用內容雜湊放行，所以一定要在 HTML 完全組好之後才呼叫；HTML 裡不能寫 onclick= 這類屬性。
    要連新的外部網站時，把網址加進下面的清單。"""
    base = lambda *u: " ".join(sorted({"/".join(x.split("/")[:3]) for x in u if x}))
    hashes = " ".join("'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode("utf-8")).digest()).decode() for s in re.findall(r"<script>(.*?)</script>", html, re.S))
    csp = "; ".join([
        "default-src 'none'",
        "script-src 'self' %s https://cdn.jsdelivr.net/npm/opencc-js@1.0.5/ https://itunes.apple.com https://api.deezer.com %s" % (hashes, base(args.itunes_base, args.deezer_base, args.lrclib_base)),
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        "font-src 'self' data:",
        "media-src 'self' data: blob: https: " + base(args.preview_base),
        "connect-src 'self' data: blob: https://lrclib.net https://itunes.apple.com https://*.itunes.apple.com https://*.mzstatic.com https://*.dzcdn.net https://identitytoolkit.googleapis.com https://securetoken.googleapis.com " + base(args.url, args.auth_base, args.token_base, args.lrclib_base, args.preview_base),
        "base-uri 'none'", "form-action 'none'", "object-src 'none'",
    ])
    if args.server:
        csp = csp.replace("connect-src 'self'", "connect-src 'self' " + ("ws: wss:" if "localhost" in args.url else "wss:"), 1)  # 和伺服器的即時連線（舊版 Safari 的 'self' 不含 wss）
    if "localhost" in args.url:
        csp = csp.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'", 1)  # 只有測試站：Playwright 的 wait_for_function 要用 eval
    csp = re.sub(r" +(;|$)", r"\1", csp)
    assert html.count('<meta charset="utf-8">') == 1
    return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<meta name="robots" content="noindex, nofollow">', 1)  # noindex：不要出現在搜尋結果


# 遊戲規則（不碰畫面的部分）＋房主程式：玩家頁和伺服器用同一份
RULES = ["net.js", "engine.js", "kwbuild.js", "endgame.js", "endgame-modes.js", "party.js", "cardgames.js", "mahjong.js", "tabletop.js", "island.js", "heist.js", "pandemic.js", "evolution.js", "fengsheng.js", "splendor.js", "azul.js", "modernart.js", "boss.js", "omen.js", "omen/parts.js", "omen/bot.js", "omen/mode.js"] + OMEN_PACK[:-1] + ["mystery/engine.js", "mystery/mode.js", "hall/avatars.js", "host.js"]


def server_rules():
    """伺服器用的規則：每間房各建立一份，變數不會互相影響。window、document 這些瀏覽器才有的東西由 server/room.js 給替代品"""
    js = "\n;\n".join(re.sub(r"/\*@@PK(END)?[^*]*\*/", "", part(s)) + {"hall/avatars.js": "\n;var MK_AV = window.MK_AV;", "kwbuild.js": "\n;var MKKwBuild = window.MKKwBuild;", "omen.js": "\n;var MK_OMEN = window.MK_OMEN;"}.get(s, "") for s in RULES)
    return ("// 由 build.py --server 產生，不要直接改；原始碼在 src/\n"
            "export default function makeRules(window, shim) {\n"
            "var require = undefined, fetch = shim.fetch, localStorage = shim.localStorage, document = undefined, navigator = undefined, module = undefined;\n"
            + js + "\n;\nmkJsonp = shim.jsonp;\nreturn { FB: FB, MKHost: MKHost, Room: Room, GameError: GameError, MK_AV: MK_AV, mkSplitArtists: mkSplitArtists };\n}\n")


if args.server:
    (ROOT / "server" / "gen").mkdir(parents=True, exist_ok=True)
    (ROOT / "server" / "gen" / "rules.js").write_text(server_rules(), encoding="utf-8")

_scripts = common + (["wsnet.js"] if args.server else []) + ["endgame.js", "endgame-modes.js", "endgame-ui.js", "party.js", "cardgames.js", "mahjong.js", "tabletop.js", "island.js", "heist.js", "pandemic.js", "evolution.js", "fengsheng.js", "splendor.js", "azul.js", "modernart.js", "boss.js", "omen.js", "omen/parts.js", "omen/bot.js", "omen/mode.js", "mystery/engine.js", "mystery/mode.js", "host.js", "icons.js", "brew/assets.js", "brew/kit.js", "brew/view.js", "clues/data.js", "clues/kit.js", "clues/view.js", "quacks/data.js", "quacks/view.js", "letter/view.js", "masq/art.js", "masq/view.js", "cheaty/view.js", "mystery/view.js", "logo.js", "mjtiles.js", "mjx.js", "bingofx.js", "rules.js", "hall/avatars.js", "hall/photo.js", "hall/view.js", "abraca/assets.js", "abraca/parts.js", "abraca/show.js", "abraca/fx.js", "abraca/view.js", "report.js", "app.js", "pk/view.js", "pk/fx.js", "bar/view.js", "bar/fx.js", "bidui.js", "modernart/view.js", "heist/view.js", "table/kit.js", "fs/icons.js", "fs/art.js", "fs/board.js", "fs/view.js", "evolution/view.js", "island/view.js", "pandemic/view.js", "splendor/view.js", "azulx/view.js"] + OMEN_PACK + ["flow.js"]
_admin = common + ["logo.js", "dbrules.js", "admin-report.js", "admin.js"]


def slim():
    """伺服器版的玩家頁不帶遊戲規則和裁判程式：裁判在伺服器上（server/gen/rules.js 是完整的一份），網頁只留畫面真的用到的小工具
    （牌型判斷、麻將聽牌提示、卡片名稱表、在手機上比對歌聲和幫忙查歌的部分）。別人把網頁存下來，拿不到能運作的遊戲。
    做法在 tools/shake.mjs：自動看畫面程式用到什麼，新增遊戲不用另外設定。網頁需要的東西如果被拿掉，瀏覽器測試會出錯。"""
    import subprocess, tempfile
    whole = {"net.js", "kwbuild.js", "endgame.js", "endgame-modes.js", "hall/avatars.js"} | set(OMEN_PACK)  # 這幾個不是規則，整份留著（異變奇談的主題包是名稱、卡片和文字；劇本另外處理，看下面）
    targets = [f for f in RULES if f not in whole]
    users = [f for f in dict.fromkeys(_scripts + _admin + ["index.html", "admin.html"]) if f not in targets]
    tmp = tempfile.mkdtemp(prefix="mkslim")
    try:
        r = subprocess.run(["node", str(ROOT / "tools" / "shake.mjs"), str(SRC), tmp, ",".join(targets), ",".join(users), "--drop=Room={ modes: {} }", "--only=MKHost:loadBank+searchArtistsAM;OM:=THEMES+pack+scenarios+rename+text"], capture_output=True, text=True)
    except FileNotFoundError:
        raise SystemExit("build.py --server 需要 node（用來把規則從玩家頁拿掉）")
    if r.returncode:
        raise SystemExit("把規則從玩家頁拿掉時出錯（tools/shake.mjs）。少了套件的話先執行：npm ci --prefix server\n" + r.stderr[-2000:])
    print(r.stdout.strip())
    for f in targets:
        SLIM[f] = (pathlib.Path(tmp) / f).read_text(encoding="utf-8")
    shutil.rmtree(tmp)
    import json
    for f in OMEN_PACK:  # 異變奇談的劇本：等待室只需要代號、故事線和人數；勝利條件、怪物、背叛者的能力留在伺服器，開局後由伺服器告訴該知道的人
        if f.endswith(".scn.js"):
            t, body = re.search(r'OM\.scenarios\("(\w+)", (\[.*\])\);', part(f), re.S).groups()
            SLIM[f] = '/*@@PK:omen:js*/MK_OMEN.scenarios("%s", %s);\n/*@@PKEND*/' % (t, json.dumps([{k: x[k] for k in ("id", "th", "seats")} for x in json.loads(re.sub(r",\s*\]$", "]", body))], ensure_ascii=False, separators=(",", ":")))


def slim_check(texts):
    """發布前再檢查一次：玩家頁裡不能出現任何一款遊戲的規則或裁判的主程式。出現就停止建置，正式網站會留在上一版"""
    bad = [k for k, pat in (("遊戲規則（Room.modes.xxx 裡有函式）", r"Room\.modes\.\w+ = [^;]{0,400}?function"), ("遊戲引擎（class Room）", r"\bclass Room\b"), ("裁判程式（MKHost 的主要部分）", r"MKHost\.prototype\.(handle|onActions|flush|makeRoom|init)\b"), ("案件引擎（MK_PME）", r"MK_PME\s*="), ("異變奇談的劇本設定", r'"arch":"\w+"'), ("異變奇談的規則", r"\bOM\.(create|apply|actions|view|haunt|bot|_)\s*=|\bPARTS\.\w+\s*="))
           if any(re.search(pat, t) for t in texts)]
    if bad:
        raise SystemExit("玩家頁裡還有不該出現的程式：" + "、".join(bad) + "（看 tools/shake.mjs 和 build.py 的 slim()）")


if args.server and not args.keep_rules:
    slim()
_index = bundle("index.html", _scripts)
_hlv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "av", "covers", "fonts") if (SRC / "hall" / d).exists() for f in sorted((SRC / "hall" / d).iterdir()))).hexdigest()[:8]  # 主介面（首頁、房間、遊戲櫃、選頭像）：樣式限制在 html.hall-on 和 .hl 裡；covers/ 放遊戲封面（檔名＝遊戲代號），還沒有封面的遊戲先用圖示
_index = _index.replace("</style>\n</head>", part("hall/hall.css") + part("report.css") + "</style>\n</head>", 1).replace("@@HALL_V@@", _hlv).replace("@@HALL_COVERS@@", " ".join(sorted(f.stem for f in (SRC / "hall" / "covers").glob("*.webp") if not f.stem.endswith("-s"))) if (SRC / "hall" / "covers").exists() else "")
_nxv = hashlib.sha1(b"".join(f.read_bytes() for f in sorted((SRC / "neon" / "img").iterdir()))).hexdigest()[:8]  # 遊戲中的共用外框與 32 款遊戲：樣式限制在 html.nx-on 和 .nx 裡；圖由 tools/neon_art.py 產生（按鈕和面板用主介面的 hall/img）
_index = _index.replace("</style>\n</head>", scope(part("neon/neon.css") + part("neon/mj.css"), "html.nx-on").replace("@@HALL_V@@", _hlv) + "</style>\n</head>", 1).replace("@@NEON_V@@", _nxv)
_pkv = hashlib.sha1(b"".join(f.read_bytes() for f in sorted((SRC / "pk" / "img").iterdir()))).hexdigest()[:8]  # 撲克牌系列：七款共用一張牌桌，選到時才下載；樣式同樣限制在 html.nx-on
_index = _index.replace("</style>\n</head>", "/*@@PK:pk:css*/" + scope((SRC / "pk" / "pk.css").read_text(encoding="utf-8"), "html.nx-on") + "/*@@PKEND*/</style>\n</head>", 1).replace("@@PK_V@@", _pkv).replace("@@NEON_V@@", _nxv).replace("@@HALL_V@@", _hlv)
_brv = hashlib.sha1(b"".join(f.read_bytes() for f in sorted((SRC / "bar" / "img").iterdir()))).hexdigest()[:8]  # 吹牛骰、騙子酒吧：用撲克牌的牌桌，加上自己的骰子、骰盅、彈巢、牌；圖由 tools/bar_art.py 產生
_index = _index.replace("</style>\n</head>", "/*@@PK:bar:css*/" + scope((SRC / "bar" / "bar.css").read_text(encoding="utf-8"), "html.nx-on") + "/*@@PKEND*/</style>\n</head>", 1).replace("@@BAR_V@@", _brv).replace("@@HALL_V@@", _hlv)
_index = _index.replace("</style>\n</head>", (SRC / "endgame.css").read_text(encoding="utf-8") + "</style>\n</head>", 1)
_index = _index.replace("</style>\n</head>", part("brew/brew.css") + "</style>\n</head>", 1)  # 魔女的佳釀：獨立樣式，限制在 .bw 裡
_index = _index.replace("</style>\n</head>", part("table/table.css") + "</style>\n</head>", 1)  # 風聲的面板和倒數：限制在 .tbx 裡
_fsv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "fs" / d).iterdir()))).hexdigest()[:8]  # 風聲：賽博龐克畫面，樣式限制在 .fz 和 body.fz-on 裡
_index = _index.replace("</style>\n</head>", part("fs/fs.css") + "</style>\n</head>", 1).replace("@@FS_V@@", _fsv)
_index = _index.replace("</style>\n</head>", part("clues/clues.css") + "</style>\n</head>", 1)  # 13道線索：獨立樣式，限制在 .clx 裡
_myv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "mystery" / d).iterdir()))).hexdigest()[:8]  # 霧港宅邸：新畫面限制在 .myx 裡（舊畫面 .mys）；圖片和字體帶內容雜湊
_index = _index.replace("</style>\n</head>", "/*@@PK:mystery:css*/" + scope((SRC / "table" / "table.css").read_text(encoding="utf-8"), ".mys") + "/*@@PKEND*/" + part("mystery/mystery.css") + "</style>\n</head>", 1).replace("@@MYSTERY_V@@", _myv)  # 交換線索的提示列沿用 table.css 的 .tb-now：那份樣式在風聲的遊戲包裡，這裡另外包一份，限制在 .mys 裡，不影響風聲
# 出包魔法師：獨立樣式，限制在 html.wz-on 裡；圖片和字體的網址帶內容雜湊，換圖後不會讀到舊的
_abv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "abraca" / d).iterdir()))).hexdigest()[:8]
_index = _index.replace("</style>\n</head>", part("abraca/abraca.css") + "</style>\n</head>", 1).replace("@@ABRACA_V@@", _abv)
_clv = hashlib.sha1(b"".join(f.read_bytes() for d in ("art", "fonts") for f in sorted((SRC / "clues" / d).iterdir()))).hexdigest()[:8]  # 13道線索的圖片和字體也帶內容雜湊
_index = _index.replace("@@CLUES_V@@", _clv)
_qkv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "quacks" / d).rglob("*")) if f.is_file())).hexdigest()[:8]  # 古堡庸醫：獨立樣式，限制在 .qkx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("quacks/quacks.css") + "</style>\n</head>", 1).replace("@@QUACKS_V@@", _qkv)
_spv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "splendor" / d).iterdir()))).hexdigest()[:8]  # 璀璨寶石：獨立樣式，限制在 .spx 裡；圖片和字體同樣帶內容雜湊，img/ 裡有哪些圖也寫進去（還沒放的圖會先畫空位）
_index = _index.replace("</style>\n</head>", part("splendor/splendor.css") + "</style>\n</head>", 1).replace("@@SPLENDOR_V@@", _spv).replace("@@SPLENDOR_ART@@", " ".join(sorted(f.stem for f in (SRC / "splendor" / "img").glob("*.webp"))))
_ltv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "letter" / d).iterdir()))).hexdigest()[:8]  # 情書：獨立樣式，限制在 .ltx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("letter/frames.css") + part("letter/letter.css") + "</style>\n</head>", 1).replace("@@LETTER_V@@", _ltv)
_mqv = hashlib.sha1(b"".join(f.read_bytes() for f in sorted((SRC / "masq" / "img").iterdir()))).hexdigest()[:8]  # 化妝舞會：獨立樣式，限制在 .mqx 裡；圖片帶內容雜湊（字體直接用情書的 letter/fonts）
_index = _index.replace("</style>\n</head>", "".join(re.findall(r"@font-face \{[^}]*\}\n", (SRC / "letter" / "letter.css").read_text(encoding="utf-8"))).join(["/*@@PK:masq:css*/", "/*@@PKEND*/"]).replace("@@LETTER_V@@", _ltv) + part("masq/masq.css") + "</style>\n</head>", 1).replace("@@MASQ_V@@", _mqv)
_cxv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "cheaty" / d).iterdir()))).hexdigest()[:8]  # 詐賭巫師：獨立樣式，限制在 .cmx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("cheaty/cheaty.css") + "</style>\n</head>", 1).replace("@@CHEATY_V@@", _cxv)
_mdv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "modernart" / d).iterdir()))).hexdigest()[:8]  # 現代藝術：獨立樣式，限制在 .mdx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("modernart/modernart.css") + "</style>\n</head>", 1).replace("@@MODERNART_V@@", _mdv)
_azv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "azulx" / d).iterdir()))).hexdigest()[:8]  # 花磚物語：獨立樣式，限制在 .azx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("azulx/azulx.css") + "</style>\n</head>", 1).replace("@@AZULX_V@@", _azv)
_evv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "evolution" / d).iterdir()))).hexdigest()[:8]  # 演化論：獨立樣式，限制在 .evx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("evolution/evolution.css") + "</style>\n</head>", 1).replace("@@EVOLUTION_V@@", _evv)
_isv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "island" / d).iterdir()))).hexdigest()[:8]  # 禁制之島：獨立樣式，限制在 .isx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("island/island.css") + "</style>\n</head>", 1).replace("@@ISLAND_V@@", _isv)
_hxv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "heist" / d).iterdir()))).hexdigest()[:8]  # 柯爾特快車：獨立樣式，限制在 .hsx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("heist/heist.css") + "</style>\n</head>", 1).replace("@@HEIST_V@@", _hxv)
_pdv = hashlib.sha1(b"".join(f.read_bytes() for d in ("img", "fonts") for f in sorted((SRC / "pandemic" / d).iterdir()))).hexdigest()[:8]  # 瘟疫危機：獨立樣式，限制在 .pdx 裡；圖片和字體同樣帶內容雜湊
_index = _index.replace("</style>\n</head>", part("pandemic/pandemic.css") + "</style>\n</head>", 1).replace("@@PANDEMIC_V@@", _pdv)
# 異變奇談：獨立樣式，限制在 .omx 裡。圖片一個主題一個資料夾（tools/omen_cut.py 切的），每個主題各帶自己的內容雜湊；還沒有圖的主題不在清單裡，畫面會改用底色
_omv = hashlib.sha1((SRC / "omen" / "fonts" / "serif-700.woff2").read_bytes()).hexdigest()[:8]
_omu = hashlib.sha1(b"".join(f.read_bytes() for f in sorted((SRC / "omen" / "ui").rglob("*.webp")))).hexdigest()[:8]  # 按鈕、圖塊框、通道、骰子（tools/omen_ui/）
_oma = " ".join(d.name + ":" + hashlib.sha1(b"".join(f.read_bytes() for f in sorted(d.iterdir()))).hexdigest()[:8] for d in sorted((SRC / "omen" / "img").iterdir()) if d.is_dir() and (d / "cover.webp").exists())
_index = _index.replace("</style>\n</head>", part("omen/omen.css") + "</style>\n</head>", 1).replace("@@OMEN_V@@", _omv).replace("@@OMEN_U@@", _omu).replace("@@OMEN_ART@@", _oma)
# 開場先載好的圖片和字體（src/flow.js）：網址要和畫面用的一字不差（含 ?v=），瀏覽器才會直接用載好的
_assets = {}
for _k, _subs, _v in (("clues", ("art", "fonts"), _clv), ("quacks", ("img", "fonts"), _qkv), ("splendor", ("img", "fonts"), _spv), ("letter", ("img", "fonts"), _ltv), ("fs", ("img", "fonts"), _fsv), ("mystery", ("img", "fonts"), _myv), ("cheaty", ("img", "fonts"), _cxv), ("masq", ("img",), _mqv), ("azulx", ("img", "fonts"), _azv), ("modernart", ("img", "fonts"), _mdv), ("evolution", ("img", "fonts"), _evv), ("island", ("img", "fonts"), _isv), ("heist", ("img", "fonts"), _hxv), ("pandemic", ("img", "fonts"), _pdv)):
    _assets[_k] = [_k + "/" + _d + "/" + f.relative_to(SRC / _k / _d).as_posix() + "?v=" + _v for _d in _subs for f in sorted((SRC / _k / _d).rglob("*")) if f.is_file()]  # 含子資料夾（古堡庸醫有）
_whole = {k: list(v) for k, v in _assets.items()}
_assets["modernart"] = [x for x in _assets["modernart"] if not re.search(r"/w\d-", x)]  # 現代藝術的 70 幅畫（w 開頭）不在開場載，出現在畫面上才載
_assets["island"] = [x for x in _assets["island"] if not re.search(r"/([lu]-|h\d)", x)]  # 禁制之島的大圖（地塊詳情 l-、結果畫面的半身像 u-、h）不在開場載，用到才載
_assets["pandemic"] = [x for x in _assets["pandemic"] if not re.search(r"/h\d", x)]  # 瘟疫危機八位人物的大圖（h）只有沒選頭像的人在結果畫面才用到
_assets["faces"] = [x for x in _assets["splendor"] if re.search(r"/(player|merchant)-\d+\.webp", x)]  # 玩家頭像：情書和璀璨寶石共用
# 「網路不好怎麼辦」（src/flow.js 的 stash）另外需要：開場不載、用到才載的圖（鍵的結尾加 +），和共用畫面的整個資料夾（主介面、玩家頭像、遊戲封面、遊戲中的外框、撲克牌、骰子）
for _k in ("modernart", "island", "pandemic"):
    _assets[_k + "+"] = [x for x in _whole[_k] if x not in set(_assets[_k])]
_assets["hall"] = ["hall/" + d + "/" + f.name + "?v=" + _hlv for d in ("img", "av", "covers", "fonts") if (SRC / "hall" / d).exists() for f in sorted((SRC / "hall" / d).iterdir()) if f.is_file()]
for _k, _v in (("neon", _nxv), ("pk", _pkv), ("bar", _brv)):
    _assets[_k] = [_k + "/img/" + f.name + "?v=" + _v for f in sorted((SRC / _k / "img").iterdir()) if f.is_file()]
_index = _index.replace("</head>", "<script>window.MK_ASSETS=" + json.dumps(_assets) + ";</script>\n</head>", 1)
# 每個資料夾的圖片和字體有多大（KB）：「網路不好怎麼辦」用來告訴玩家大概要下載多少
_kb = {d.name: round(sum(f.stat().st_size for f in d.rglob("*") if f.is_file() and f.suffix not in (".js", ".css", ".md", ".txt", ".json")) / 1024) for d in sorted(SRC.iterdir()) if d.is_dir()}
_index = _index.replace("</head>", "<script>window.MK_KB=" + json.dumps({k: v for k, v in _kb.items() if v}) + ";</script>\n</head>", 1)
# 把遊戲包切出去
_packs = {}
for _p, _k, _t in re.findall(r"/\*@@PK:(\w+):(\w+)\*/(.*?)/\*@@PKEND\*/", _index, re.S):
    _packs.setdefault(_p, {"css": [], "js": []})[_k].append(_t)
_index = re.sub(r"/\*@@PK:\w+:\w+\*/.*?/\*@@PKEND\*/", "", _index, flags=re.S)
(out / "g").mkdir()
_url = {}
for _p, _d in _packs.items():
    _t = "// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）\nMK_CSS(" + json.dumps(_p) + "," + json.dumps("\n".join(_d["css"]), ensure_ascii=False) + ");\n" + "\n;\n".join(_d["js"]) + "\n"
    (out / "g" / (_p + ".js")).write_text(_t, encoding="utf-8")
    _url[_p] = "g/" + _p + ".js?v=" + hashlib.sha1(_t.encode("utf-8")).hexdigest()[:8]
_index = _index.replace("</head>", "<script>window.MK_PACKS=" + json.dumps({m: [_url[p] for p in ps] for m, ps in PACK_MODES.items()}) + ";</script>\n</head>", 1)
# 版本號：網站更新後，開著的頁面會發現 version.txt 不一樣，提示重新整理
_ver = hashlib.sha1(_index.encode("utf-8")).hexdigest()[:10]
(out / "index.html").write_text(secure(_index.replace("</head>", '<script>window.MK_VERSION="' + _ver + '";</script>\n</head>', 1)), encoding="utf-8")
(out / "version.txt").write_text(_ver)
(out / "admin.html").write_text(secure(bundle("admin.html", _admin)), encoding="utf-8")
if SLIM:
    slim_check([(out / "index.html").read_text(encoding="utf-8"), (out / "admin.html").read_text(encoding="utf-8")] + [f.read_text(encoding="utf-8") for f in (out / "g").glob("*.js")])

cfg = {"firebaseUrl": args.url.rstrip("/"), "apiKey": args.key}
if args.server:
    cfg["server"] = True
for k, v in (("authBase", args.auth_base), ("tokenBase", args.token_base), ("itunesBase", args.itunes_base), ("deezerBase", args.deezer_base), ("previewBase", args.preview_base)):
    if v:
        cfg[k] = v if k == "previewBase" else v.rstrip("/")
if args.lrclib_base:
    cfg["lrclibBase"] = args.lrclib_base.rstrip("/")
    cfg["openccUrl"] = args.lrclib_base.rstrip("/") + "/no-opencc.js"
if args.think is not None:
    cfg["think"] = args.think
if args.intro:
    cfg["intro"] = True
if args.resolve_gap:
    cfg["resolveGapMs"] = args.resolve_gap
(out / "config.js").write_text(
    "// 部署前填入 Firebase 的資料庫網址與網頁 API 金鑰（這兩個值本來就是公開的，安全靠資料庫規則）\n"
    "window.MK_CONFIG = " + json.dumps(cfg, ensure_ascii=False, indent=2) + ";\n",
    encoding="utf-8",
)
(out / ".nojekyll").write_text("")
for f in ("og.jpg", "icon-64.png", "icon-180.png", "icon-512.png", "favicon.ico"):  # 分享網址的縮圖、網站小圖示與手機主畫面圖示（tools/share_art.py 產生）
    shutil.copy(SRC / f, out / f)
for f in ("apple-touch-icon.png", "apple-touch-icon-precomposed.png"):  # 有些瀏覽器和 App 不看網頁設定，固定抓這兩個檔名；抓不到就會一直用以前存的舊圖示
    shutil.copy(SRC / "icon-180.png", out / f)
for d in ("img", "fonts"):  # 魔女的佳釀的圖片與字體
    shutil.copytree(SRC / "brew" / d, out / "brew" / d)
    shutil.copytree(SRC / "abraca" / d, out / "abraca" / d)  # 出包魔法師
    shutil.copytree(SRC / "quacks" / d, out / "quacks" / d)  # 古堡庸醫
    shutil.copytree(SRC / "fs" / d, out / "fs" / d)  # 風聲
    shutil.copytree(SRC / "splendor" / d, out / "splendor" / d)  # 璀璨寶石
    shutil.copytree(SRC / "letter" / d, out / "letter" / d)  # 情書
    shutil.copytree(SRC / "mystery" / d, out / "mystery" / d)  # 霧港宅邸
    shutil.copytree(SRC / "cheaty" / d, out / "cheaty" / d)  # 詐賭巫師
    shutil.copytree(SRC / "modernart" / d, out / "modernart" / d)  # 現代藝術
    shutil.copytree(SRC / "azulx" / d, out / "azulx" / d)  # 花磚物語
    shutil.copytree(SRC / "evolution" / d, out / "evolution" / d)  # 演化論
    shutil.copytree(SRC / "island" / d, out / "island" / d)  # 禁制之島
    shutil.copytree(SRC / "heist" / d, out / "heist" / d)  # 柯爾特快車
    shutil.copytree(SRC / "pandemic" / d, out / "pandemic" / d)  # 瘟疫危機
    shutil.copytree(SRC / "omen" / d, out / "omen" / d)  # 異變奇談（每個主題一個資料夾）
shutil.copytree(SRC / "omen" / "ui", out / "omen" / "ui")  # 異變奇談的按鈕、圖塊框、通道、骰子（每組畫風一個資料夾）
for d in ("img", "av", "covers", "fonts"):  # 主介面、玩家頭像、遊戲封面
    if (SRC / "hall" / d).exists():
        shutil.copytree(SRC / "hall" / d, out / "hall" / d)
shutil.copytree(SRC / "pk" / "img", out / "pk" / "img")  # 撲克牌
shutil.copytree(SRC / "bar" / "img", out / "bar" / "img")  # 吹牛骰、騙子酒吧
shutil.copytree(SRC / "neon" / "img", out / "neon" / "img")  # 遊戲中的共用外框
shutil.copytree(SRC / "masq" / "img", out / "masq" / "img")  # 化妝舞會（字體用情書的）
for d in ("art", "fonts"):  # 13道線索的插畫與字體
    shutil.copytree(SRC / "clues" / d, out / "clues" / d)
kwidx = ROOT / "data" / "kwidx"  # 關鍵字接唱的歌詞索引（備用，用 tools/build_kw_index.js 產生）
if args.kwidx:
    kwidx = pathlib.Path(args.kwidx)
if kwidx.exists():
    shutil.copytree(kwidx, out / "kwidx")
if (ROOT / "data" / "own").exists():  # 專屬歌單的音檔（data/own.txt 列歌名）
    shutil.copytree(ROOT / "data" / "own", out / "own", ignore=shutil.ignore_patterns("*.txt", "*.json", "_*"))
shutil.copy(SRC / "sw.js", out / "sw.js")  # 把畫面存在裝置上的程式（只有伺服器版會啟用，src/flow.js）
(out / "moved.txt").write_text("jubaopen")  # 新網址的記號：舊網址查得到它就自動轉過去

# 內建歌單
import importlib.util
spec = importlib.util.spec_from_file_location("make_bank", ROOT / "data" / "make_bank.py")
mb = importlib.util.module_from_spec(spec); spec.loader.exec_module(mb)
bank, _ = mb.build()
(out / "bank.json").write_text(json.dumps(bank, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
if args.server:  # 伺服器直接帶著內建歌單，不用另外去讀網站的檔案（讀大檔案會讓空房間不能休息）
    (ROOT / "server" / "gen" / "bank.js").write_text("export default " + json.dumps(json.dumps(bank, ensure_ascii=False, separators=(",", ":")), ensure_ascii=False) + ";\n", encoding="utf-8")
for f in sorted(out.iterdir()):
    if f.is_file():
        print(f"{f.name:12} {f.stat().st_size:>8,} bytes")
