import sys, re, csv, numpy as np, cv2
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from paths import PACK, WORK, REPO
from cut import *
from PIL import Image
P = PACK + ""
D1 = load(P + "01_電腦/古堡庸醫_抽材料煮藥_電腦版.png")
S, CX, CY = 1.42740027, 705.084, 670.233
# crop window in CSV units: x ±392, y ±357
X0, Y0 = CX - 392 * S, CY - 357 * S
W, H = int(round(784 * S)), int(round(714 * S))
x0, y0 = int(round(X0)), int(round(Y0))
crop = D1[y0:y0 + H, x0:x0 + W].copy()
cx, cy = CX - x0, CY - y0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)

# mask of everything drawn on the potion: cells, chips, the link line, florets, centre drop
m = np.zeros((H, W), np.uint8)
rows = [(float(a["x"]), float(a["y"])) for a in csv.DictReader(open(P + "05_鍋面元件/電腦_等距螺旋.csv"))]
for x, y in rows:
    cv2.circle(m, (int(cx + x * S), int(cy + y * S)), int(36 * S), 255, -1)
s = open(P + "05_鍋面元件/電腦_等距螺旋_連線.svg").read()
d = re.search(r'<path d="(M[^"]*)" stroke="#814316"', s).group(1)
pts = np.array([[float(v) for v in p.split(",")] for p in re.findall(r"-?[\d.]+,-?[\d.]+", d)])
poly = np.stack([cx + pts[:, 0] * S, cy + pts[:, 1] * S], 1).astype(np.int32)
cv2.polylines(m, [poly], False, 255, int(12 * S))
for tx, ty in re.findall(r'<g transform="translate\(([-\d.]+) ([-\d.]+)\)"><ellipse', s):
    cv2.circle(m, (int(cx + (float(tx) - 320) * S), int(cy + (float(ty) - 320) * S)), int(10 * S), 255, -1)
cv2.circle(m, (int(cx), int(cy)), int(30 * S), 255, -1)
m = cv2.dilate(m, np.ones((7, 7), np.uint8))
inside = r < 446
m[~inside] = 0

# low-frequency fill from the surrounding potion, then add the grain of the provided amber texture
k = 4
small = cv2.resize(crop, (W // k, H // k), interpolation=cv2.INTER_AREA).astype(np.uint8)
ms = cv2.resize(m, (W // k, H // k), interpolation=cv2.INTER_NEAREST)
fill = cv2.inpaint(small, ms, 12, cv2.INPAINT_TELEA)
fill = cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 3)
fill = cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC)
amb = load(P + "04_美術素材/琥珀藥水_紋理.png")
amb = cv2.resize(amb, (W, W))[(W - H) // 2:(W - H) // 2 + H]
grain = amb - cv2.GaussianBlur(amb, (0, 0), 6)
fill = fill + grain * 0.9
feather = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 3)
out = crop * (1 - feather[..., None]) + fill * feather[..., None]

# alpha: the round pot plus its two handles
a = np.clip((503.5 - r) / 1.6 + 0.5, 0, 1)
hand = key(crop, bg=(10, 24, 48), t0=20, t1=52, min_area=400)
side = (np.abs(yy - cy) < 150) & (r > 490) & (r < 566) & (np.abs(xx - cx) > 470)
a = np.maximum(a, np.where(side, hand, 0))
im = rgba(out, a)
im.save(WORK + "pot_full.png")
print(W, H, cx, cy)
