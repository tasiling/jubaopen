"""分享網址時的縮圖（og.jpg）和網站圖示（icon-64.png、icon-180.png、icon-512.png、favicon.ico），用主介面的街景、招牌和標誌組成。
用法：python3 tools/share_art.py <NeonArcade_All.zip 解開的資料夾>（需要 Lobby/Assets 裡的 01_Logo_Large.png、02_Logo_Small.png）"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
SRC = Path(__file__).resolve().parent.parent / "src"; HALL = SRC / "hall" / "img"; ART = Path(sys.argv[1]) / "Lobby" / "Assets"


def load(f):  # 預乘的 BGRA float
    i = cv2.imread(str(f), cv2.IMREAD_UNCHANGED).astype(np.float32); i[..., :3] *= i[..., 3:] / 255; return i


def fit(i, w): h = round(i.shape[0] * w / i.shape[1]); return cv2.resize(i, (round(w), h), interpolation=cv2.INTER_AREA if w < i.shape[1] else cv2.INTER_CUBIC)
def trim(i): y, x = np.where(i[..., 3] > 12); return i[y.min():y.max() + 1, x.min():x.max() + 1]


def put(d, i, cx, cy, glow=0, shade=0):  # 貼上（中心對齊），可以加光暈（同色）和影子
    h, w = i.shape[:2]; layer = np.zeros(d.shape[:2] + (4,), np.float32); x, y = round(cx - w / 2), round(cy - h / 2); x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, d.shape[1]), min(y + h, d.shape[0])
    layer[y0:y1, x0:x1] = i[y0 - y:y1 - y, x0 - x:x1 - x]
    if shade: s = cv2.GaussianBlur(np.roll(layer[..., 3], 8, 0), (0, 0), 14)[..., None] / 255 * shade; d *= 1 - s
    if glow: d += cv2.GaussianBlur(layer[..., :3], (0, 0), 22) * glow
    d *= 1 - layer[..., 3:] / 255; d += layer[..., :3]; np.clip(d, 0, 255, d)


def share():  # 1200×630；標誌放中間，被裁成正方形時店名也在
    W, H = 1200, 630; k = 2; W, H = W * k, H * k; bg = cv2.imread(str(HALL / "bg-d.webp")).astype(np.float32); s = W / bg.shape[1]; bg = cv2.resize(bg, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC); y = round((bg.shape[0] - H) * .32); d = bg[y:y + H].copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); m = np.clip((xx / W - .46) / .08, 0, 1)[..., None]; d = d * (1 - m) + d[:, ::-1] * m  # 右半邊用左半邊的鏡像：原圖右邊已經有招牌，會和下面貼上的重複
    d *= (1 - .55 * np.exp(-(((xx - W / 2) / (W * .33)) ** 2 + ((yy - H * .52) / (H * .5)) ** 2)))[..., None]; d *= (.80 + .20 * (1 - np.clip((yy / H - .72) / .28, 0, 1)))[..., None]
    for n, x, y, w in (("s-mic", 132, 150, 150), ("s-spade", 104, 350, 142), ("s-palette", 158, 520, 142), ("s-music", 1072, 146, 154), ("s-dice", 1098, 348, 146), ("s-crown", 1046, 524, 176)): put(d, fit(load(HALL / (n + ".webp")), w * k), x * k, y * k, .55, .7)
    put(d, fit(trim(load(ART / "01_Logo_Large.png")), 790 * k), W / 2, H * .5, .5, .9)
    d = cv2.resize(np.clip(d, 0, 255).astype(np.uint8), (1200, 630), interpolation=cv2.INTER_AREA); Image.fromarray(d[..., ::-1]).save(SRC / "og.jpg", quality=84, optimize=True, subsampling=1)


def mark():  # 標誌裡的元寶和兩張牌（去掉旁邊的麥克風、骰子、音符）
    i = load(ART / "02_Logo_Small.png"); n, l, st, _ = cv2.connectedComponentsWithStats((i[..., 3] > 40).astype(np.uint8), connectivity=8); q = 1 + int(np.argmax(st[1:, 4])); m = cv2.dilate((l == q).astype(np.uint8), np.ones((5, 5), np.uint8)); return trim(i * m[..., None])


def icons():
    S = 1024; yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); r = np.clip(np.hypot(xx - S / 2, yy - S * .46) / 700, 0, 1)[..., None]
    d = np.float32([74, 62, 10]) * (1 - r) + np.float32([26, 16, 3]) * r; d += np.float32([20, 110, 215]) * (np.exp(-(((xx - S / 2) / 340) ** 2 + ((yy - S * .60) / 250) ** 2)) * .50)[..., None]  # 面板的深青色，元寶後面一團暖光
    def ring(inset, rad, col, r):  # 一圈霓虹燈管
        qx, qy = np.abs(xx - S / 2) - (S / 2 - inset - rad), np.abs(yy - S / 2) - (S / 2 - inset - rad); a = np.abs(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - rad); c = np.float32(col)
        d[:] += c * (np.exp(-a / 26) * .55)[..., None]; b = np.clip(r - a + .5, 0, 1)[..., None]; d[:] = d * (1 - b) + c * b; b = np.clip(r * .45 - a + .5, 0, 1)[..., None] * .92; d[:] = d * (1 - b) + np.float32([236, 240, 255]) * b
    ring(62, 170, (58, 40, 255), 13); ring(102, 134, (66, 154, 217), 7); np.clip(d, 0, 255, d); g = mark(); put(d, fit(g, 740), S / 2, S * .495, .22, .8); d = d.astype(np.uint8)
    for n in (180, 512): Image.fromarray(cv2.resize(d, (n, n), interpolation=cv2.INTER_AREA)[..., ::-1]).save(SRC / f"icon-{n}.png")
    h, w = g.shape[:2]; s = max(h, w); q = np.zeros((s, s, 4), np.float32); q[(s - h) // 2:(s - h) // 2 + h, (s - w) // 2:(s - w) // 2 + w] = g; sq = q
    def small(n): q = cv2.resize(sq, (n, n), interpolation=cv2.INTER_AREA); q[..., :3] /= np.maximum(q[..., 3:] / 255, 1e-3); return Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)[..., [2, 1, 0, 3]])
    small(64).save(SRC / "icon-64.png")  # 分頁上的小圖示：透明底
    small(48).save(SRC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[small(16), small(32)])  # 不看網頁設定、固定抓 /favicon.ico 的瀏覽器和 App 用


share(); icons()
for f in ("og.jpg", "icon-64.png", "icon-180.png", "icon-512.png", "favicon.ico"): print(f, (SRC / f).stat().st_size)
