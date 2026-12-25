"""麻將的大字（吃碰槓聽胡…，mjw-*.webp）和圓形按鈕（mj-bt.webp）。
字型：Yuji Boku（SIL OFL 1.1，npm 的 @fontsource/yuji-boku），缺的「碰」用「石」和「並」拼。
用法：python3 tools/mj_words.py <@fontsource/yuji-boku 解開的資料夾> [預覽圖.png]"""
import glob, subprocess, sys
from pathlib import Path
import cv2, numpy as np
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
FILES, OUT, _t = sorted(glob.glob(sys.argv[1] + "/files/*.woff2")), Path(__file__).resolve().parent.parent / "src/neon/img", {}


def hx(c): return np.array([int(c[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def shift(a, dx, dy): return cv2.warpAffine(a, np.float32([[1, 0, dx], [0, 1, dy]]), (a.shape[1], a.shape[0]))
def fat(a, r): k = int(r * 2 + 1) | 1; return cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))


def path(ch, x, y, w, h, keep=True):
    for f in FILES:
        t = _t.setdefault(f, TTFont(f)); m = t.getBestCmap()
        if ord(ch) not in m: continue
        gs = t.getGlyphSet(); g = gs[m[ord(ch)]]; b = BoundsPen(gs); g.draw(b); x0, y0, x1, y1 = b.bounds; sx, sy = w / (x1 - x0), h / (y1 - y0)
        if keep: sx = sy = min(sx, sy); x += (w - (x1 - x0) * sx) / 2; y += (h - (y1 - y0) * sy) / 2
        p = SVGPathPen(gs); g.draw(TransformPen(p, (sx, 0, 0, -sy, x - x0 * sx, y + y1 * sy))); return p.getCommands()
    assert ch == "碰", ch
    return path("石", x, y + h * .05, w * .45, h * .9, False) + path("並", x + w * .42, y + h * .02, w * .58, h * .96, False)


def mask(boxes, W, H):  # [(字, x, y, w, h)]
    s = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d"><path fill="#fff" d="%s"/></svg>' % (W, H, "".join(path(*b) for b in boxes))
    im = cv2.imdecode(np.frombuffer(subprocess.run(["rsvg-convert", "-f", "png"], input=s.encode(), capture_output=True, check=True).stdout, np.uint8), cv2.IMREAD_UNCHANGED); return im[..., 3].astype(np.float32) / 255


def over(dst, col, a):  # dst 是預乘的 BGRA
    a = a[..., None]; c = np.broadcast_to(col, dst.shape[:2] + (3,)).astype(np.float32); dst[..., :3] = dst[..., :3] * (1 - a) + c * a; dst[..., 3:] = dst[..., 3:] * (1 - a) + 255 * a


def save(name, d, w, h, q=88):
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_AREA); a = d[..., 3:] / 255; o = np.dstack([np.clip(d[..., :3] / np.maximum(a, 1e-3), 0, 255), np.clip(d[..., 3], 0, 255)]).astype(np.uint8)
    if name: cv2.imwrite(str(OUT / name), o, [cv2.IMWRITE_WEBP_QUALITY, q])
    return o


def word(txt, tone, glow):
    """金屬質感的立體大字：深色厚邊 → 金邊 → 奶油金字面"""
    n = len(txt); H, W = 880, 880 + (n - 1) * 610; pad = 150
    m = mask([(c, pad + i * 610 + (i * 6), pad + (18 if i % 2 else 0), 580, 580) for i, c in enumerate(txt)], W, H); m = np.clip(blur(fat(m, 7), 2), 0, 1); m = np.clip((m - .5) * 5 + .5, 0, 1)
    d = np.zeros((H, W, 4), np.float32); yy = np.linspace(0, 1, H)[:, None, None]
    gl = blur(fat(m, 34), 34); over(d, hx(glow), np.clip(gl * .75, 0, 1))
    o2 = np.clip(blur(fat(m, 34), 3), 0, 1); deep = np.maximum(o2, np.maximum.reduce([shift(o2, 0, k * 6) for k in range(1, 6)])); over(d, hx("#1a0705"), deep * .98)  # 往下拉長，像有厚度
    over(d, hx(tone) * (1.25 - .75 * yy), o2)
    o1 = np.clip(blur(fat(m, 13), 1.6), 0, 1); over(d, hx("#7a3b06"), o1); o1b = np.clip(blur(fat(m, 9), 1.6), 0, 1); g = np.clip((yy - .16) / .68, 0, 1); over(d, hx("#ffe9a6") * (1 - g) + hx("#b8690f") * g, o1b)
    top, mid, low = hx("#fffdf0"), hx("#ffd76c"), hx("#e8921c"); f = np.where(g < .5, top * (1 - g * 2) + mid * g * 2, mid * (2 - g * 2) + low * (g * 2 - 1))
    dist = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5); hgt = blur(np.minimum(dist, 20) / 20, 3); gx, gy = cv2.Sobel(hgt, cv2.CV_32F, 1, 0, ksize=5), cv2.Sobel(hgt, cv2.CV_32F, 0, 1, ksize=5)
    li = np.clip((gx + gy * 1.6) * .55, -1, 1)[..., None]; f = np.where(li > 0, f + (255 - f) * li * .95, f * (1 + li * .32)); over(d, np.clip(f, 0, 255), m)

    return d, (W, H)


def disc(txt, color, gold=False):
    """象牙圓牌＋刻字；gold 是胡牌用的金底紅字"""
    H = 880; yy, xx = np.mgrid[0:H, 0:H].astype(np.float32); c = H / 2; r = np.hypot(xx - c, yy - c); d = np.zeros((H, H, 4), np.float32); a = lambda q: np.clip(q - r, 0, 1)
    over(d, hx("#000000"), np.clip(1 - (np.hypot(xx - c, yy - c - 26) - 330) / 90, 0, 1) * .55)
    v = np.clip((yy - 40) / 800, 0, 1)[..., None]; over(d, hx("#fff0bd") * (1 - v) + hx("#7a430c") * v, a(400)); over(d, hx("#6b3508") * (1 - v) + hx("#ffe19a") * v, a(372)); over(d, hx("#4a2407"), a(352))
    f1, f2 = ("#fff2b8", "#f0a526") if gold else ("#fffef8", "#ecdcb8"); f = hx(f1) * (1 - v) + hx(f2) * v; gl = np.exp(-(((xx - c + 60) / 250) ** 2 + ((yy - 210) / 110) ** 2))[..., None]; f = f + (255 - f) * gl * .8
    edge = np.exp(-((344 - r) / 16) ** 2)[..., None]; f = f * (1 - .28 * edge * np.clip(.5 + (yy - c)[..., None] / 500, 0, 1)); over(d, f, a(344))
    n = len(txt); bx = [(txt, 196, 190, 488, 500)] if n == 1 else [(ch, 136 + i * 314, 262, 294, 356) for i, ch in enumerate(txt)]
    m = np.clip(blur(fat(mask(bx, H, H), 6 if n == 1 else 5), 1.6), 0, 1); m = np.clip((m - .5) * 4 + .5, 0, 1); over(d, hx("#ffffff"), np.clip(shift(m, 5, 8) - m, 0, 1) * .95)
    inn = np.clip(blur(1 - shift(m, 9, 13), 5), 0, 1) * m; over(d, hx(color), m); over(d, hx("#120406"), inn * .5); return d


WORDS = {"chi": ("吃", "#0e6b3b", "#35d07f"), "pon": ("碰", "#164a9c", "#4aa0ff"), "kan": ("槓", "#8a4207", "#ffae3d"), "ting": ("聽", "#8a0f3c", "#ff5c8f"), "hu": ("胡", "#a30d0d", "#ff4a2a"), "tsumo": ("自摸", "#a30d0d", "#ff4a2a"), "riichi": ("立直", "#8a0f3c", "#ff5c8f"), "draw": ("流局", "#2f3d4a", "#7fa0b8"), "hua": ("補花", "#8c1c5b", "#ff84c4")}
BT = [("吃", "#0b7a3c"), ("碰", "#173d9e"), ("槓", "#a85207"), ("聽", "#a5123f"), ("胡", "#c4161f"), ("自摸", "#c4161f"), ("立直", "#a5123f"), ("過", "#4a4338")]
if __name__ == "__main__":
    prev = []
    for k, (t, c1, c2) in WORDS.items(): d, (w, h) = word(t, c1, c2); z = 400 / h; prev.append(save("mjw-%s.webp" % k, d, round(w * z), 400))
    row = [save("", disc(t, c, t in ("胡", "自摸")), 180, 180) for t, c in BT]; cv2.imwrite(str(OUT / "mj-bt.webp"), np.hstack(row), [cv2.IMWRITE_WEBP_QUALITY, 90])
    print({f.name: f.stat().st_size for f in sorted(OUT.glob("mjw-*.webp"))}, (OUT / "mj-bt.webp").stat().st_size)
    if len(sys.argv) > 2:
        bg = np.zeros((1260, 1700, 3), np.float32) + hx("#0f4d3b"); x, y = 10, 10
        for im in prev + row:
            h, w = im.shape[:2]; k = 300 / h if h == 400 else 1; im = cv2.resize(im, (int(w * k), int(h * k)), interpolation=cv2.INTER_AREA); h, w = im.shape[:2]
            if x + w > 1690: x, y = 10, y + 310
            a = im[..., 3:].astype(np.float32) / 255; bg[y:y + h, x:x + w] = bg[y:y + h, x:x + w] * (1 - a) + im[..., :3] * a; x += w + 10
        cv2.imwrite(sys.argv[2], bg)
