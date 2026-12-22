"""風聲：把美術原圖整理成網頁用的檔案，輸出到 src/fs/img/ 和 src/fs/icons.js。
用法：python3 tools/fs_art.py <角色01> <角色02> <角色03> <功能牌04> <圖示透明底>
      python3 tools/fs_art.py --faces <角色01> <角色02> <角色03>   只換人像，功能牌、圖示都不動
      python3 tools/fs_art.py --more <第二批功能牌>
角色圖每張 3 欄 2 列，照實際尺寸平均切成 6 格；順序要和下面的 FACE 一樣。
人像：去掉紙張的黃色，變成和介面一樣的中性黑白；c-* 是座位用的頭像，p-* 是挑角色和資料用的大圖。"""
import json
import pathlib
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "fs" / "img"
S = sys.argv[1:6]
if not S:
    sys.exit(__doc__)


def rd(p, f=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(p, np.uint8), f)


# 座位頭像的中心和邊長，以一格 512 為單位（格子大小不同時照比例換算）。
# 2026-12-18 第三版角色圖量的：眼睛到下巴都要在圓形裡，帽子和頭飾可以切掉一部分
FACE = [
    [("nightingale", 300, 203, 378), ("pianist", 300, 263, 378), ("blackcat", 228, 255, 370),
     ("captain", 300, 223, 378), ("gardener", 290, 192, 330), ("tailor", 296, 205, 391)],
    [("postman", 162, 220, 324), ("driver", 280, 193, 345), ("shopkeeper", 222, 215, 386),
     ("reporter", 280, 273, 410), ("doctor", 255, 265, 418), ("dancer", 302, 258, 350)],
    [("butler", 310, 191, 383), ("student", 240, 202, 369), ("decoder", 300, 265, 356),
     ("priest", 312, 291, 410), ("chief", 268, 268, 420), ("actress", 305, 218, 378)],
]
INK = np.array([25, 22, 18], np.float32)  # BGR：墨色
PAPER = np.array([240, 242, 238], np.float32)  # 介面的白


def neutral(im):
    """只留明暗，再照介面的墨色和白色上色：紙張的黃色完全不見"""
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    lo, hi = np.percentile(g, 1), np.percentile(g, 88)
    t = np.clip((g - lo) / (hi - lo), 0, 1)[..., None]
    return (INK + (PAPER - INK) * t).astype(np.uint8)


def save(name, im, q):
    cv2.imwrite(str(OUT / name), im, [cv2.IMWRITE_WEBP_QUALITY, q])


def strays(cell):
    """隔壁格子越過格線的小碎片（衣角、髮簪尖）：碰到左右邊、離邊不到 12 像素、面積不大的才塗白，人物本身不動"""
    g = cv2.cvtColor(cell, cv2.COLOR_BGR2GRAY)
    n, lab, st, _ = cv2.connectedComponentsWithStats((g < 200).astype(np.uint8), 8)
    w = cell.shape[1]
    for j in range(1, n):
        x, y, bw, bh, a = st[j]
        if a < 1500 and bw <= 12 and (x == 0 or x + bw == w):
            m = cv2.dilate((lab == j).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
            cell[m] = PAPER.astype(np.uint8)
    return cell


def portraits(sheets):
    for sheet, chars in zip(sheets, FACE):
        im = neutral(rd(sheet))
        H, W = im.shape[:2]
        cw, ch = W / 3, H / 2
        for i, (k, cx, cy, side) in enumerate(chars):
            x0, y0 = int(round((i % 3) * cw)), int(round((i // 3) * ch))
            cell = im[y0:int(round(y0 + ch)), x0:int(round(x0 + cw))]
            n = min(cell.shape[:2])
            cell = cell[(cell.shape[0] - n) // 2:(cell.shape[0] - n) // 2 + n, (cell.shape[1] - n) // 2:(cell.shape[1] - n) // 2 + n]
            cell = strays(cell.copy())
            f = n / 512
            h = int(side * f / 2)
            cx, cy = int(np.clip(cx * f, h, n - h)), int(np.clip(cy * f, h, n - h))  # 超出格子就往內移，不補白邊
            save("c-%s.webp" % k, cv2.resize(cell[cy - h:cy + h, cx - h:cx + h], (216, 216), interpolation=cv2.INTER_AREA), 72)
            save("p-%s.webp" % k, cv2.resize(cell, (460, 460), interpolation=cv2.INTER_AREA), 66)


def func_art(a, name, out=None):
    """一格功能牌：裁掉黑邊、補成正方形，亮度變成透明度（白色圖案、透明底）"""
    ys, xs = np.where(a > .16)
    a = a[max(0, ys.min() - 6):ys.max() + 7, max(0, xs.min() - 6):xs.max() + 7]
    m = max(a.shape)
    sq = np.zeros((m, m), np.float32)
    oy, ox = (m - a.shape[0]) // 2, (m - a.shape[1]) // 2
    sq[oy:oy + a.shape[0], ox:ox + a.shape[1]] = a
    sq = cv2.resize(sq, (208, 208), interpolation=cv2.INTER_AREA)
    sq = np.clip((sq - .03) / .9, 0, 1) ** .72
    o = np.full((208, 208, 4), 255, np.uint8)
    o[..., 3] = (sq * 255).astype(np.uint8)
    Image.fromarray(o).save((out or OUT) / ("f-%s.webp" % name), quality=70, alpha_quality=72)


def functions():
    g = rd(S[3], cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    n = g.shape[0] / 3
    for i, k in enumerate("lock skip grab back peek burn deny probe rumor".split()):
        r, c = divmod(i, 3)
        func_art(g[int(r * n):int((r + 1) * n), int(c * n):int((c + 1) * n)], k)


def more(sheet):
    """第二批功能牌（2 欄 2 列）：增援、掉包、機密文件；秘密下達是備用的，先放在 dev/"""
    g = rd(sheet, cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    n = g.shape[0] / 2
    for i, k in enumerate("aid swap file order".split()):
        r, c = divmod(i, 2)
        func_art(g[int(r * n):int((r + 1) * n), int(c * n):int((c + 1) * n)], k, ROOT / "dev" if k == "order" else None)


# 圖示：6 欄 7 列，描成向量（圖示角度分明，用折線就夠）
NAMES = [l.split() for l in """R B G K idok warn
mi zhi wen take pass mail
target timer bolt plane deny next
cards eye folder vol book menu
power robot off skull ban locked
down arrow wave f-lock f-skip f-grab
f-back f-peek f-burn f-deny f-probe f-rumor""".split("\n")]


def icons():
    A = np.array(Image.open(S[4]).convert("RGBA"))[..., 3]
    H, W = A.shape
    ch, cw = H / 7, W / 6
    out = {}
    for r, row in enumerate(NAMES):
        for c, k in enumerate(row):
            m = (A[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)] > 127).astype(np.uint8)
            ys, xs = np.where(m)
            a = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            L = max(a.shape)
            a = cv2.copyMakeBorder(a, 2, 2, 2, 2, cv2.BORDER_CONSTANT)
            big = (cv2.resize(a * 255, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC) > 127).astype(np.uint8)
            cs, _ = cv2.findContours(big, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
            s = 240 / L / 2
            dx, dy = (240 - a.shape[1] * 240 / L) / 2, (240 - a.shape[0] * 240 / L) / 2
            d = ""
            for q in cs:
                if cv2.contourArea(q) * s * s < 22:
                    continue
                p = cv2.approxPolyDP(q, 1.1 / s, True)[:, 0]
                if len(p) < 3:
                    continue
                p = [(int(round(x * s + dx)), int(round(y * s + dy))) for x, y in p]
                d += "M%d %d" % p[0]
                px = p[0]
                for x in p[1:]:
                    d += "l%d %d" % (x[0] - px[0], x[1] - px[1])
                    px = x
                d += "z"
            out[k] = d.replace(" -", "-")
    js = "// 風聲的圖示（tools/fs_art.py 從美術原圖描成向量，240×240，單色）\nwindow.MK_FS_ICONS = " + json.dumps(out, separators=(",", ":")) + ";\n"
    (ROOT / "src" / "fs" / "icons.js").write_text(js, encoding="utf-8")
    print("圖示", len(js) // 1024, "KB", {k: len(v) for k, v in out.items()})


if S[0] == "--more":
    more(S[1])
elif S[0] == "--faces":
    portraits(sys.argv[2:5])
else:
    portraits(S[:3])
    functions()
    icons()
for p in "cpfb":
    f = list(OUT.glob(p + "*"))
    print(p, len(f), sum(x.stat().st_size for x in f) // 1024, "KB")
