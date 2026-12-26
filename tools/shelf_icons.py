"""遊戲櫃分類按鈕的圖示：一張透明底的八格圖（4 欄 2 列）加上標誌裡的元寶，切成 src/hall/img/cats.webp（橫排九格，順序同 src/hall/view.js 的 CAT_ICONS）。
用法：python3 tools/shelf_icons.py <八格圖.png> [檢查圖.png]"""
import sys
from pathlib import Path
import cv2, numpy as np
IMG = Path(__file__).resolve().parent.parent / "src/hall/img"; CW, CH = 192, 144  # 一格的大小：畫面上最大 64×48，三倍螢幕剛好


def cut(im, m):  # 取出一個圖示（預乘透明度），四周留兩個像素
    y, x = np.where(m > 0); y0, y1, x0, x1 = y.min(), y.max() + 1, x.min(), x.max() + 1
    p = im[y0:y1, x0:x1].astype(np.float32); p[..., 3] *= m[y0:y1, x0:x1]; p[..., :3] *= p[..., 3:] / 255; return cv2.copyMakeBorder(p, 2, 2, 2, 2, cv2.BORDER_CONSTANT)


def cell(p):  # 放進一格：先讓每個圖示看起來一樣大（面積相近），再確定不超出格子
    h, w = p.shape[:2]; k = min((CW - 4) / w, (CH - 4) / h, 142 / (w * h) ** .5); q = cv2.resize(p, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA)
    c = np.zeros((CH, CW, 4), np.float32); y, x = (CH - q.shape[0]) // 2, (CW - q.shape[1]) // 2; c[y:y + q.shape[0], x:x + q.shape[1]] = q; return c


im = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED); H, W = im.shape[:2]; assert im.shape[2] == 4, "要透明底的 PNG"
a = im[..., 3].astype(np.float32); im = im.copy(); im[..., 3] = np.clip((a - 8) * 255 / (248 - 8), 0, 255).astype(np.uint8)  # 去掉背景裡幾乎看不見的雜點，實心的地方補到完全不透明
n, lab, st, ce = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8), connectivity=8); big = [i for i in range(1, n) if st[i, 4] > 60]
own = {i: int(ce[i][1] // (H / 2)) * 4 + int(ce[i][0] // (W / 4)) for i in big}  # 每一塊屬於哪一格（閃電和鈴鐺是分開的塊）
dist = np.stack([cv2.distanceTransform((~np.isin(lab, [i for i in big if own[i] == k])).astype(np.uint8), cv2.DIST_L2, 5) for k in range(8)]); near = dist.argmin(0); d = dist.min(0)
icons = [cut(im, ((near == k) & (d < 5)).astype(np.float32)) for k in range(8)]
gold = cv2.imread(str(IMG / "icon.webp"), cv2.IMREAD_UNCHANGED); icons.insert(0, cut(gold, np.ones(gold.shape[:2], np.float32)))  # 「全部」用標誌的元寶
s = np.hstack([cell(p) for p in icons]); A = s[..., 3:]; out = np.dstack([np.where(A > 0, s[..., :3] * 255 / np.maximum(A, 1), 0), A]); out = np.clip(out + .5, 0, 255).astype(np.uint8)
cv2.imwrite(str(IMG / "cats.webp"), out, [cv2.IMWRITE_WEBP_QUALITY, 88]); print(out.shape, (IMG / "cats.webp").stat().st_size)
if len(sys.argv) > 2: cv2.imwrite(sys.argv[2], (s[..., :3] + np.array([45, 41, 4]) * (1 - A / 255)).astype(np.uint8))
