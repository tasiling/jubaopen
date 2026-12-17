"""風聲：把美術原圖整理成網頁用的檔案，輸出到 src/fs/img/ 和 src/fs/icons.js。
用法：python3 tools/fs_art.py <角色01> <角色02> <角色03> <功能牌04> <圖示透明底>
      python3 tools/fs_art.py --more <第二批功能牌>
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


def rd(p, f=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(p, np.uint8), f)


# 每格 512：角色、頭像的中心和邊長
FACE = [
    [("nightingale", 262, 212, 372), ("pianist", 288, 214, 384), ("blackcat", 256, 232, 392),
     ("captain", 272, 208, 384), ("gardener", 268, 200, 376), ("tailor", 294, 196, 384)],
    [("postman", 286, 192, 372), ("driver", 292, 200, 392), ("shopkeeper", 262, 204, 396),
     ("reporter", 282, 206, 388), ("doctor", 270, 204, 388), ("dancer", 282, 222, 396)],
    [("butler", 276, 192, 376), ("student", 284, 192, 376), ("decoder", 274, 208, 400),
     ("priest", 296, 228, 396), ("chief", 270, 226, 404), ("actress", 270, 216, 392)],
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


def portraits():
    for sheet, chars in zip(S[:3], FACE):
        im = neutral(rd(sheet))
        for i, (k, cx, cy, side) in enumerate(chars):
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            cell = im[y0 + 5:y0 + 507, x0 + 5:x0 + 507]
            h = side // 2
            cx, cy = int(np.clip(cx - 5, h, 502 - h)), int(np.clip(cy - 5, h, 502 - h))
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
else:
    portraits()
    functions()
    icons()
for p in "cpfb":
    f = list(OUT.glob(p + "*"))
    print(p, len(f), sum(x.stat().st_size for x in f) // 1024, "KB")
