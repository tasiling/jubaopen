"""Slice web assets for 古堡庸醫 from the approved art pack. Output: PNG masters in out/m/ (2x of the 1280×720 basis)."""
import sys, os; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from paths import PACK, WORK, REPO
from cut import *
import numpy as np, cv2
from PIL import Image
P = PACK + ""; O = WORK + "m/"; os.makedirs(O, exist_ok=True)
D1 = load(P + "01_電腦/古堡庸醫_抽材料煮藥_電腦版.png")
D2 = load(P + "01_電腦/古堡庸醫_結算與進貨_電腦版.png")
AT = load(P + "04_美術素材/藥材籌碼_金幣_郎中肖像_旗幟原圖.png")
NAVY = (10, 24, 48)
def drop_small(a, n):
    m = (a > 0.3).astype(np.uint8); k, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    bad = np.zeros(k, bool); bad[1:] = st[1:, cv2.CC_STAT_AREA] < n
    return np.where(bad[lab], 0, a)

def cut(src, box, name, t0=18, t1=50, largest=0, min_area=60, bg=NAVY, fill=True, post=None):
    x0, y0, x1, y1 = box
    c = src[y0:y1, x0:x1].copy()
    a = key(c, bg=bg, t0=t0, t1=t1, min_area=min_area, fill=fill)
    if post: a = post(c, a)
    if largest: a = keep_largest(a, largest)
    im = trim(rgba(c, a))
    im.save(O + name + ".png")
    return im

# ── page ornaments (desktop brew mockup) ──
cut(D1, (36, 12, 180, 104), "book", largest=1)
cut(D1, (640, 8, 1175, 104), "vine")
cut(D1, (1712, 128, 2002, 230), "flourish")
cut(D2, (1648, 128, 1900, 212), "flourish2")
cut(D1, (1312, 233, 1432, 299), "eye")
cut(D1, (1276, 246, 1320, 290), "fleur", largest=1)
cut(D1, (1278, 487, 1535, 525), "grass")
cut(D1, (1532, 318, 1570, 512), "vbar", largest=1)
cut(D1, (2174, 309, 2505, 525), "dragon")
cut(D1, (1418, 640, 1556, 728), "coins", largest=1)
cut(D1, (2118, 636, 2218, 726), "star", largest=1)
cut(D1, (1276, 636, 1415, 734), "orn-l")
cut(D1, (2350, 636, 2505, 734), "orn-r")
def _flask(c, a):
    yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
    d = np.sqrt(((c - np.array([40, 45, 45], np.float32)) ** 2).sum(-1))
    a2 = key(c, dist=d, t0=16, t1=44, min_area=200)
    top = yy < 16
    cork = (xx >= 21) & (xx <= 48)
    return np.where(top & ~cork, 0, a2)
cut(D1, (2150, 534, 2212, 616), "flask", largest=1, post=_flask)
cut(D1, (1540, 920, 1605, 1130), "stem")
cut(D1, (1288, 1212, 1556, 1242), "rule", largest=1)
cut(D1, (1555, 1348, 1845, 1418), "sprig")
cut(D1, (960, 1348, 1185, 1418), "sprig2")
# corners of the page frame
cut(D1, (2440, 13, 2528, 196), "corner", min_area=200, post=lambda c, a: drop_small(np.where((np.mgrid[0:c.shape[0], 0:c.shape[1]][1] < 40) & (np.mgrid[0:c.shape[0], 0:c.shape[1]][0] > 82), 0, a), 400))

# ── candle: body and flame apart so the flame can follow the burning edge ──
c = D1[118:240, 2168:2492].copy()
a = key(c, t0=18, t1=50, min_area=200)
yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
flame = (xx < 52) & (yy < 70)
rgba(c, np.where(flame, a, 0)).save(O + "t_flame.png")
trim(rgba(c, np.where(flame, a, 0))).save(O + "flame.png")
trim(rgba(c, np.where(flame, 0, a))).save(O + "candle.png")

# ── fuse: rope, one cherry, spark, empty ring ──
cut(D1, (1572, 382, 2082, 432), "rope", t0=16, t1=46)
cut(D1, (1574, 404, 1658, 504), "cherry", largest=1)
cut(D1, (2064, 350, 2166, 428), "spark", largest=1)
cut(D1, (2034, 434, 2113, 506), "ring", largest=0)

# ── 剛抽到 chip ring frame ──

# ── left margin: vines (top) and the rabbit corner (bottom) are separate, so the boom state can swap in the scorched rabbit ──
S, CX, CY = 1.42740027, 705.084, 670.233
def margin(src, y0, y1, name):
    x0, x1 = 26, 720
    c = src[y0:y1, x0:x1].copy()
    a = key(c, t0=18, t1=50, min_area=200)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    r = np.sqrt((xx - CX) ** 2 + (yy - CY) ** 2)
    a = np.where((r < 508) | ((np.abs(yy - CY) < 150) & (r < 568) & (xx < CX)) | (xx < 30), 0, a)
    rgba(c, a).save(O + name + ".png")  # not trimmed: the page places it by these exact offsets
margin(D1, 113, 680, "margin")
margin(D1, 680, 1328, "margin-r")
BM = load(P + "01_電腦/古堡庸醫_爆鍋_電腦版.png")
margin(BM, 680, 1328, "margin-rb")
# dragon breathing fire (boom)
def _fire(c, a):  # 去掉左下的引信火花和繩子，火焰左端淡出，接在最後一顆櫻桃後面才不會有硬邊
    yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
    a = np.where(((xx - 24) ** 2 + (yy - 152) ** 2 < 50 ** 2) | ((xx < 34) & (yy > 112)), 0, a)
    return drop_small(a * np.clip((xx - 2) / 30.0, 0, 1), 300)
cut(BM, (2086, 312, 2500, 524), "dragon-fire", t0=16, t1=46, fill=False, post=_fire)  # fill=False：龍尾圈住的深藍底也要去掉

# ── the six doctors: the pack's 160 px cut-outs give the shape, the 1536 px sheet gives the detail ──
SH = load(P + "04_美術素材/古堡庸醫_六位動物醫生.png")
for n in ("hare", "fox", "owl", "badger", "cat", "hedgehog"):
    t = np.array(Image.open(P + "src/quacks/img/portraits/%s.webp" % n).convert("RGBA")).astype(np.float32)
    best = None
    for sc in np.arange(0.334, 0.346, 0.0005):
        sm = cv2.resize(SH, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA); m = (t[..., 3] > 150).astype(np.float32)
        res = cv2.matchTemplate(sm, t[..., :3], cv2.TM_SQDIFF, mask=np.dstack([m] * 3)); v, _, loc, _ = cv2.minMaxLoc(res)
        if best is None or v < best[0]: best = (v, sc, loc)
    _, sc, (lx, ly) = best; X0, Y0, N = lx / sc, ly / sc, 160 / sc
    M = cv2.getAffineTransform(np.float32([[X0, Y0], [X0 + N, Y0], [X0, Y0 + N]]), np.float32([[0, 0], [480, 0], [0, 480]]))
    big = cv2.warpAffine(SH, M, (480, 480), flags=cv2.INTER_CUBIC)
    al = cv2.resize(t[..., 3], (480, 480), interpolation=cv2.INTER_CUBIC) / 255
    al = np.clip((al - 0.5) * 2.2 + 0.5, 0, 1); al = cv2.erode(al, np.ones((3, 3), np.uint8)); al = cv2.GaussianBlur(al, (0, 0), 0.8)
    os.makedirs(O + "portraits", exist_ok=True); rgba(big, al).save(O + "portraits/%s.png" % n)
    print(n, round(sc, 4), (round(X0), round(Y0)))

# ── atlas: chips, medallion portraits, banners ──
CH = {"o": (56, 14, 255, 252), "g": (346, 13, 251, 253), "b": (641, 14, 254, 253), "r": (938, 13, 255, 253), "y": (54, 275, 256, 259), "p": (343, 274, 256, 260), "k": (639, 274, 259, 262), "coin": (934, 275, 258, 260)}
for k, (x, y, w, h) in CH.items():
    cx, cy, R = x + w / 2, y + h / 2, min(w, h) / 2 - 0.5
    pad = 2; X0, Y0 = int(cx - R - pad), int(cy - R - pad); X1, Y1 = int(cx + R + pad + 1), int(cy + R + pad + 1)
    c = AT[Y0:Y1, X0:X1]
    a = circle_alpha(c.shape[0], c.shape[1], cx - X0, cy - Y0, R, 1.2)
    rgba(c, a).save(O + ("chip-" + k if len(k) == 1 else "medal-coin") + ".png")
for n, (x, y, w, h) in (("banner-blue", (20, 831, 593, 136)), ("banner-red", (638, 831, 595, 137))):
    c = AT[y - 4:y + h + 4, x - 4:x + w + 4]
    a = keep_largest(key(c, bg=(4, 19, 43), t0=12, t1=36, min_area=300))
    trim(rgba(c, a), 0).save(O + n + ".png")

# ── ruby (high-res original) ──
rb = Image.open(P + "04_美術素材/紅寶石_透明原圖.png").convert("RGBA")
rb.crop(rb.getbbox()).save(O + "ruby.png")

# ── button icons keyed off the banners ──
c = D1[755:880, 1418:1555]; blu = c[..., 2] - c[..., 0]
a = keep_largest(key(c, dist=np.maximum(0, 60 - blu), t0=8, t1=40, min_area=300)); trim(rgba(c, a)).save(O + "bag.png")
c = D1[760:880, 2030:2140]; red = c[..., 0] - c[..., 1]
a = keep_largest(key(c, dist=np.maximum(0, 100 - red), t0=12, t1=50, min_area=300)); trim(rgba(c, a)).save(O + "hand.png")
print("done")
