"""化妝舞會的插圖：從定案美術包切圖、去背、壓縮到 src/masq/img/，並產生 src/masq/art.js（面具人物的檔名對照）。
用法：python3 tools/masq_art.py --icons 物件和圖示 --cards 卡片和標籤 --frames 按鈕和外框 --bg-desk 電腦版背景 --bg-phone 手機版背景 \
        --masks1 面具人物一 --masks2 面具人物二 --masks3 面具人物三 --guests1 玩家頭像一 --guests2 玩家頭像二
  物件、卡片、按鈕三張是純洋紅底（#FF00FF），面具人物三張是平塗粉紅底（各四格），玩家頭像兩張各四位、保留背景色。
  面具人物一：騙子、審判官、寡婦、農夫；二：小偷、女巫、間諜、弄臣；三：國王、皇后、法官、主教（左上、右上、左下、右下）。
  玩家頭像一：粉紅、紫、深藍、金；二：橄欖綠、青綠、酒紅、綠（八位依這個順序是 g-0～g-7）。
需要 opencv-python、numpy、Pillow、pymatting。不要從設計圖上裁素材，設計圖只當版面參考。
面具人物的檔名用圖片內容的雜湊（m-、h- 開頭），看不出是哪個角色；對照表寫在 art.js，畫面開局時十二張一起下載。"""
import argparse, hashlib, io, os, pathlib, sys
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from letter_cut import cut  # 粉紅底人物的去背（和情書同一套做法）

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "masq" / "img"
ap = argparse.ArgumentParser()
for k in ("icons", "cards", "frames", "bg-desk", "bg-phone", "masks1", "masks2", "masks3", "guests1", "guests2"): ap.add_argument("--" + k, required=True)
args = {k.replace("_", "-"): v for k, v in vars(ap.parse_args()).items()}
OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.glob("*.webp"): f.unlink()
total = 0


def save(im, name, q=80, aq=90):
    global total
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, alpha_quality=aq, method=6); data = b.getvalue()
    if name.endswith("#"): name = name[:-1] + hashlib.sha1(data).hexdigest()[:10]
    (OUT / (name + ".webp")).write_bytes(data); total += len(data)
    print(f"{name:16}{im.width:>5}x{im.height:<5}{len(data) / 1024:7.1f} KB"); return name


def rgb(f): return cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB)


# ── 洋紅底去背：和底色連在一起的偏洋紅區域照距離算透明度，再把洋紅光暈拿掉（光暈改由樣式畫）──
K = np.array([255, 0, 255], np.float32)
def key(a, lo=70, hi=165, strip=True, pink=False):
    a = a.astype(np.float32); bl = cv2.GaussianBlur(a, (3, 3), 0); d = np.sqrt(((bl - K) ** 2).sum(2))
    n, lb = cv2.connectedComponents((d < hi).astype(np.uint8), connectivity=8)
    hit = np.unique(lb[d < lo]); zone = np.isin(lb, hit[hit > 0])
    al = np.ones(d.shape, np.float32); al[zone] = np.clip((d[zone] - lo) / (hi - lo), 0, 1); al = al ** 1.3 * (al > 0)
    if strip:
        mg = np.minimum(bl[..., 0], bl[..., 2]) - bl[..., 1]
        al[zone & (mg > 28)] = 0
        al = cv2.GaussianBlur(al, (3, 3), 0) * (al > 0)
    if pink:  # 金框外圍、夾在花飾和框之間的淡粉紅光暈（金色的藍一定比綠少；紫色按鈕不能用）
        mg = np.minimum(bl[..., 0], bl[..., 2]) - bl[..., 1]; al[(mg > 45) & (bl[..., 0] > 190) & (bl[..., 2] > 140)] = 0
        al[(bl[..., 0] > bl[..., 1] + 50) & (bl[..., 2] > bl[..., 1] + 12) & (bl[..., 0] > 170)] = 0
    fa = np.maximum(al, 1e-3)[..., None]; F = np.clip((a - (1 - fa) * K) / fa, 0, 255)
    ex = np.minimum(F[..., 0], F[..., 2]) - F[..., 1]; m = zone & (al < .92) & (ex > 0); k = np.clip((.92 - al) / .5, 0, 1) * .85
    F[..., 0][m] -= ex[m] * k[m] * .6; F[..., 2][m] -= ex[m] * k[m]
    out = np.dstack([np.clip(F, 0, 255), al * 255]).round().astype(np.uint8); out[al < .02] = 0
    ys, xs = np.where(out[..., 3] > 12); return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def piece(src, box, **kw):
    x, y, w, h = box; m = 14
    return Image.fromarray(key(src[max(0, y - m):y + h + m, max(0, x - m):x + w + m], **kw), "RGBA")


def fit(im, w=None, h=None):
    s = (w / im.width) if w else (h / im.height); return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def decrest(im, top, x0, x1, ref, depth, bottom=None, bdepth=0):
    """把上（下）緣的花飾拿掉，留下可以九宮格伸縮的框；花飾另外存成一張，疊在框的正中間"""
    A = np.array(im); body = A.copy()
    body[:top] = 0; body[top:top + depth, x0:x1] = A[top:top + depth, ref:ref + 1]
    crest = A[:top + 12, x0:x1].copy(); ramp = np.clip((top + 12 - np.arange(top + 12)) / 14, 0, 1); crest[..., 3] = (crest[..., 3] * ramp[:, None]).astype(np.uint8)
    if bottom is not None:
        body[bottom + 1:] = 0; body[bottom - bdepth:bottom + 1, x0:x1] = A[bottom - bdepth:bottom + 1, ref:ref + 1]
    ys, xs = np.where(body[..., 3] > 12); body = body[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    ys, xs = np.where(crest[..., 3] > 12); crest = crest[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return Image.fromarray(body, "RGBA"), Image.fromarray(crest, "RGBA")


# ── 背景 ──
save(Image.open(args["bg-desk"]).convert("RGB").resize((1920, 1080), Image.LANCZOS), "bg-desk", 70)
save(Image.open(args["bg-phone"]).convert("RGB").resize((780, 1387), Image.LANCZOS), "bg-phone", 70)

# ── 物件和圖示 ──
S = rgb(args["icons"])
for n, b, w, kw in (("coin", (148, 116, 327, 330), 72, {}), ("coins", (709, 145, 449, 295), 170, {}), ("court", (1354, 75, 413, 415), 230, {}), ("court0", (1978, 75, 413, 415), 230, {}),
                    ("i-swap", (141, 668, 342, 336), 96, {}), ("i-peek", (729, 694, 411, 299), 112, {}), ("i-claim", (1383, 653, 355, 372), 96, {}), ("i-menu", (2016, 669, 337, 332), 96, {}),
                    ("candle", (230, 1177, 163, 423), 70, {"strip": False}), ("i-alert", (733, 1188, 402, 393), 96, {}), ("crown", (1357, 1188, 407, 370), 170, {}), ("logo", (1951, 1154, 467, 455), 200, {"strip": False})):
    save(fit(piece(S, b, **kw), w), n, 82)

# ── 卡片和標籤 ──
S = rgb(args["cards"])
for n, b, w in (("back", (30, 121, 564, 757), 240), ("front", (654, 121, 564, 757), 240), ("seal-ok", (1317, 247, 486, 521), 150), ("seal-no", (1941, 247, 486, 521), 150),
                ("corner", (1346, 1100, 438, 444), 150), ("plate", (27, 1235, 570, 151), 420), ("divider", (1900, 1234, 567, 154), 360)):
    save(fit(piece(S, b), w), n, 82)
rb, rc = decrest(piece(S, (654, 1157, 562, 283), pink=True), 91, 150, 386, 60, 10, bottom=199, bdepth=8)
save(fit(rb, 420), "ribbon", 82); save(fit(rc, round(rc.width * 420 / rb.width)), "ribbon-crest", 82)

# ── 按鈕和外框（九宮格）──
S = rgb(args["frames"])
for n, b in (("btn", (92, 141, 710, 273)), ("btn-on", (893, 141, 710, 273)), ("btn-off", (1694, 141, 710, 273)), ("label", (92, 486, 709, 259)), ("panel", (892, 567, 711, 518))):
    save(fit(piece(S, b, pink=n[0] != "b"), 420), n, 84)
save(fit(piece(S, (108, 818, 678, 766), pink=True), 360), "side", 80)
fb, fc = decrest(piece(S, (1684, 467, 731, 629), pink=True), 96, 82, 612, 70, 34)
save(fit(fb, 420), "frame-on", 84); save(fit(fc, round(fc.width * 420 / fb.width)), "frame-crest", 84)
tb, tc = decrest(piece(S, (862, 1156, 773, 433), pink=True), 112, 120, 628, 70, 12)
save(fit(tc, round(tc.width * 420 / tb.width)), "title-crest", 84)

# ── 面具人物：粉紅底去背；大圖放在牌面上，小頭像給「這場的面具與能力」和「我的記憶」──
G = {"A": (3, 822, 3, 1238), "B": (842, 1661, 3, 1238), "C": (3, 822, 1258, 2493), "D": (842, 1661, 1258, 2493)}
g = {"A": (2, 412, 2, 620), "B": (420, 830, 2, 620), "C": (2, 412, 628, 1246), "D": (420, 830, 628, 1246)}
HEAD = {"cheat": (215, 160, 210), "inquisitor": (232, 158, 230), "widow": (250, 165, 220), "peasant": (232, 165, 240), "thief": (242, 195, 220), "witch": (243, 200, 250),
        "spy": (245, 165, 210), "fool": (245, 195, 250), "king": (235, 180, 250), "queen": (230, 185, 230), "judge": (242, 185, 240), "bishop": (250, 200, 250)}  # 在 464×700 的圖上：臉的中心 x、y、邊長
ART = {}
for f, cells, names in ((args["masks1"], G, ("cheat", "inquisitor", "widow", "peasant")), (args["masks2"], G, ("thief", "witch", "spy", "fool")), (args["masks3"], g, ("king", "queen", "judge", "bishop"))):
    src = rgb(f)
    for k, n in zip("ABCD", names):
        x0, x1, y0, y1 = cells[k]; c = src[y0:y1, x0:x1]; c = cv2.resize(c, (464, 700), interpolation=cv2.INTER_AREA if c.shape[0] > 700 else cv2.INTER_CUBIC)
        im = Image.fromarray(cut(c.copy(), 11, 9, 300), "RGBA")
        cx, cy, s = HEAD[n]; hd = Image.new("RGBA", (s, s)); hd.paste(im, (s // 2 - cx, s // 2 - cy))
        ART[n] = {"f": save(im.resize((300, 452), Image.LANCZOS), "m-#", 78, 85), "h": save(hd.resize((120, 120), Image.LANCZOS), "h-#", 80, 88)}

# ── 玩家頭像：保留各自的背景色 ──
i = 0
for f, cells in ((args["guests1"], ((40, 40, 966), (1045, 40, 966), (40, 1045, 966), (1045, 1045, 966))), (args["guests2"], ((4, 4, 1006), (1038, 4, 1006), (4, 1038, 1006), (1038, 1038, 1006)))):
    src = Image.open(f).convert("RGB")
    for x, y, s in cells: save(src.crop((x, y, x + s, y + s)).resize((240, 240), Image.LANCZOS), "g-%d" % i, 82); i += 1

js = "// 由 tools/masq_art.py 產生，不要手動改。面具人物的圖檔名稱用內容雜湊，看不出是誰；f 是牌面大圖、h 是小頭像\nwindow.MQ_ART = {\n" + "".join('  %s: { f: "%s", h: "%s" },\n' % (k, v["f"], v["h"]) for k, v in ART.items()) + "};\n"
(ROOT / "src" / "masq" / "art.js").write_text(js, encoding="utf-8")
print(f"共 {total / 1024:.0f} KB")
