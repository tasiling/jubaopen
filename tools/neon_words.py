"""桌上的特效大字（麻將 mjw-*、撲克牌 pw-*、吹牛骰和騙子酒吧 w-*、音樂賓果 bgw-*）和圓形按鈕（mj-bt、bar/img/bt）：奶油金的亮面字＋沿著字形走的彩色燈管，沒有底板，縫隙和字洞是透空的。
字型：Kaisei Decol 700（SIL OFL 1.1，npm 的 @fontsource/kaisei-decol）；缺的「碰」「砰」用同一套字型的「研」左邊加「並」「平」拼。
用法：python3 tools/neon_words.py <@fontsource/kaisei-decol 解開的資料夾> [預覽圖.png]"""
import glob, subprocess, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
SRC = Path(__file__).resolve().parent.parent / "src"; H, WIDE = 960, {1: 1, 2: 1.69, 3: 2.39}  # 圖的寬高比例，和 pk/fx.js 的 WIDE 一致
GAP, TUBE, EDGE, DEEP = 25, 7.8, 11, 17  # 燈管離字多遠、燈管半徑、筆畫旁的深色邊、往下的厚度（960 高的圖）
TONE = {"red": "#ff2458", "blue": "#2a9bff", "violet": "#b84dff", "green": "#4fc81e", "amber": "#ff9d1e", "pink": "#ff4fae", "gray": "#8fb4d8"}
MJ = {"chi": ("吃", "green"), "pon": ("碰", "blue"), "kan": ("槓", "amber"), "ting": ("聽", "violet"), "hu": ("胡", "red"), "tsumo": ("自摸", "red"), "riichi": ("立直", "violet"), "draw": ("流局", "gray"), "hua": ("補花", "pink")}
PK = {"head": ("頭道", "amber"), "mid": ("中道", "amber"), "tail": ("尾道", "amber"), "high": ("散牌", "gray"), "pair": ("一對", "green"), "twopair": ("兩對", "green"), "trips": ("三條", "green"), "straight": ("順子", "green"), "flush": ("同花", "blue"), "house": ("葫蘆", "blue"), "quads": ("鐵支", "amber"), "sflush": ("同花順", "violet"), "win": ("贏", "amber"), "last": ("剩一張", "pink"), "cover": ("蓋牌", "gray"), "gun": ("打槍", "red"), "homer": ("全壘打", "amber"), "dragon": ("一條龍", "violet"), "flush3": ("三同花", "blue"), "straight3": ("三順子", "green"), "pairs6": ("六對半", "amber"), "allin": ("全下", "red"), "bj": ("黑傑克", "violet"), "bust": ("爆牌", "blue"), "half": ("十點半", "amber"), "five": ("五小", "blue"), "face5": ("人五小", "violet")}
BAR = {"open": ("開", "red"), "bluff": ("吹牛", "red"), "real": ("真的", "green"), "liar": ("騙子", "red"), "lie": ("假話", "red"), "true": ("真話", "green"), "devil": ("惡魔", "violet"), "bang": ("砰", "red"), "blank": ("空包", "gray"), "out": ("出局", "gray")}
BINGO = {"line": ("連線", "amber"), "bingo": ("賓果", "red")}
BIG = {"hu", "tsumo", "win", "homer", "bingo"}  # 佔滿畫面的字，圖做大一點
DISC = [("吃", "#2f7d12"), ("碰", "#173d9e"), ("槓", "#a85207"), ("聽", "#6d1fb0"), ("胡", "#c4161f"), ("自摸", "#c4161f"), ("立直", "#6d1fb0"), ("過", "#4a4338")]
FONTS, MADE = [], {}


def hx(c): return np.array([int(c[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
def shift(a, dx, dy): return cv2.warpAffine(a, np.float32([[1, 0, dx], [0, 1, dy]]), (a.shape[1], a.shape[0]))
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def at(d, t, aa=.9): return np.clip((d - t) / aa + .5, 0, 1)  # 距離圖 → 有反鋸齒的範圍
def fat(a, r): k = int(r * 2 + 1) | 1; return cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
def dist(m): return cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)


def blur(a, s):
    if s <= 12: return cv2.GaussianBlur(a, (0, 0), s)
    z = cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(z, (0, 0), s / 4), (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR)


def ramp(t, stops):
    c = np.stack([hx(s[1]) for s in stops]); return np.dstack([np.interp(t, [s[0] for s in stops], c[:, i]) for i in range(3)]).astype(np.float32)


def over(d, col, a):  # d 是預乘的 BGRA
    a = np.asarray(a, np.float32)[..., None]; d[..., :3] = d[..., :3] * (1 - a) + np.broadcast_to(col, d.shape[:2] + (3,)) * a; d[..., 3:] = d[..., 3:] * (1 - a) + 255 * a


def add(d, col, a): a = np.asarray(a, np.float32)[..., None]; d[..., :3] = np.minimum(d[..., :3] + col * a, 255); d[..., 3:] = np.maximum(d[..., 3:], np.minimum(255 * a, 255))


def grad(d, s):
    d = blur(d, s); gx, gy = cv2.Sobel(d, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(d, cv2.CV_32F, 0, 1, ksize=3) / 8; n = np.maximum(np.hypot(gx, gy), .35); return gx / n, gy / n


def contours(c):
    for gs, cm in FONTS:
        if ord(c) not in cm: continue
        q = DecomposingRecordingPen(gs); gs[cm[ord(c)]].draw(q); r, cur = [], []
        for op in q.value:
            cur.append(op)
            if op[0] in ("closePath", "endPath"): r.append(cur); cur = []
        return r


def box(cs): p = [p for c in cs for _, a in c for p in a if p]; x, y = [q[0] for q in p], [q[1] for q in p]; return min(x), min(y), max(x), max(y)


def glyph(c):
    if c in MADE: return MADE[c]
    g = contours(c)
    if g is None:  # 缺的字：左邊取「研」的石旁，右邊用完整的字縮窄
        left = contours("研"); a = box(left); w = a[2] - a[0]; stone = [k for k in left if box([k])[2] < a[0] + w * .52]; r = contours({"碰": "並", "砰": "平"}[c]); b, x0 = box(r), box(stone)[2] + w * .015
        sx, sy = (a[2] + w * .03 - x0) / (b[2] - b[0]), (a[3] - a[1]) / (b[3] - b[1]); g = stone + [[(o, tuple(((p[0] - b[0]) * sx + x0, (p[1] - b[1]) * sy + a[1]) if p else p for p in ar)) for o, ar in k] for k in r]
    MADE[c] = g; return g


def svg(cs, kx, ky, x, y):
    f, s = lambda p: "%.2f %.2f" % (p[0] * kx + x, -p[1] * ky + y), []
    for c in cs:
        for o, a in c:
            if o in ("moveTo", "lineTo"): s.append(o[0].upper() + f(a[0]))
            elif o == "curveTo": s.append("C" + " ".join(f(p) for p in a))
            elif o == "qCurveTo":
                for i in range(len(a) - 1): q, r = a[i], a[i + 1]; s.append("Q%s %s" % (f(q), f(r if i == len(a) - 2 else ((q[0] + r[0]) / 2, (q[1] + r[1]) / 2))))
            else: s.append("Z")
    return "".join(s)


def raster(p, w, h):
    s = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d"><path fill="#fff" d="%s"/></svg>' % (w, h, p)
    return cv2.imdecode(np.frombuffer(subprocess.run(["rsvg-convert", "-f", "png"], input=s.encode(), capture_output=True, check=True).stdout, np.uint8), cv2.IMREAD_UNCHANGED)[..., 3]


def shape(txt, W):
    """兩倍大的字（稍微往右上斜）→ 距離圖：正的在筆畫裡"""
    g = [glyph(c) for c in txt]; b = [box(k) for k in g]; gap, pad = 34 * (len(txt) > 1), 112; y0, y1, w = min(k[1] for k in b), max(k[3] for k in b), sum(k[2] - k[0] for k in b)
    ky, kx = 680 / (y1 - y0), (W - 2 * pad - gap * (len(txt) - 1)) / w; k = min(kx, ky); ky, kx = min(ky, k * 1.12), min(kx, k * 1.06); x, y, p = (W - w * kx - gap * (len(txt) - 1)) / 2, 468 + (y0 + y1) / 2 * ky, ""
    for cs, q in zip(g, b): p += svg(cs, kx * 2, ky * 2, (x - q[0] * kx) * 2, y * 2); x += (q[2] - q[0]) * kx + gap
    M = cv2.getPerspectiveTransform(np.float32([(0, 0), (W, 0), (W, H), (0, H)]) * 2, np.float32([(W * .02, H * .045), (W, -H * .03), (W * .98, H * .985), (0, H * .965)]) * 2)
    m = (cv2.warpPerspective(raster(p, W * 2, H * 2), M, (W * 2, H * 2), flags=cv2.INTER_LINEAR) > 127).astype(np.uint8); a = cv2.GaussianBlur(dist(m) - dist(1 - m), (0, 0), 2.4); return cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA) / 2


def outside(m): n, l = cv2.connectedComponents(m.astype(np.uint8), connectivity=4); return np.isin(l, list(set(np.r_[l[0], l[-1], l[:, 0], l[:, -1]].tolist()) - {0}))


def tube(d):
    """燈管的距離圖：0 是管子的中線，正的在字這邊；凹進去的尖角填圓"""
    close = 24; p = GAP + close + 40; e = -dist(cv2.copyMakeBorder((d <= 0).astype(np.uint8), p, p, p, p, cv2.BORDER_CONSTANT, value=1)); o = outside(e < -(GAP + close)); o = outside(cv2.GaussianBlur(dist(~o) - dist(o), (0, 0), 3) - close < 0)
    return cv2.GaussianBlur(dist(~o) - dist(o), (0, 0), 2.4)[p:-p, p:-p]


def word(txt, tone):
    W = int(H * WIDE[len(txt)]); D = np.zeros((H, W, 4), np.float32); c = hx(TONE[tone]); d = shape(txt, W); b = at(d, 0); t = tube(d); base = t + 15
    n, l, st, _ = cv2.connectedComponentsWithStats(((d < -EDGE) & (t > GAP + 3)).astype(np.uint8), connectivity=4); hole = np.isin(l, [q for q in range(1, n) if st[q, 4] >= 1300 and dist(l == q).max() >= 8])  # 透空的縫隙和字洞；太小的不開，免得變成碎點
    o = at(base, 0) * (1 - np.clip(cv2.GaussianBlur(dist(hole) - dist(~hole), (0, 0), 1.2) / .9 + .5, 0, 1)); inside = blur((base > 0).astype(np.float32), 5); side = o.copy()
    over(D, c, np.clip(blur(at(base, -10), 40), 0, 1) * .78 * (1 - .93 * inside))  # 外面的光；字裡面幾乎不加，縫隙才不會像還有底色
    for q in range(1, DEEP + 1): side = np.maximum(side, shift(o, q * .2, q))
    over(D, hx("#000000"), np.clip(blur(shift(side, 4, 11), 8), 0, 1) * .5 * (1 - .85 * inside)); over(D, hx("#07020c"), side); over(D, hx("#170824"), o)
    a = np.abs(t); body = np.clip((TUBE - a) / .9 + .5, 0, 1); add(D, c, np.clip(blur(body, 14), 0, 1) * o * .55); add(D, c, np.clip(blur(body, 5), 0, 1) * o * .45); q = np.clip(1 - a / TUBE, 0, 1)
    over(D, c * .86, body); over(D, c * .5 + 255 * .5, ss(.16, .5, q)); over(D, hx("#fff7f0"), ss(.42, .80, q) * .97)  # 管身 → 白亮的芯
    f = b.copy()
    for k in range(1, 11): f = np.maximum(f, shift(b, k * .3, k))
    over(D, hx("#12040a"), at(d, -6)); over(D, hx("#4a2508"), f); r = np.where((d > 0).any(1))[0]; v = np.clip((np.arange(H, dtype=np.float32)[:, None] - r[0]) / (r[-1] - r[0]), 0, 1) * np.ones((1, W), np.float32)
    over(D, ramp(v, [(0, "#fffef6"), (.45, "#fff0b8"), (.78, "#ffcf5a"), (1, "#ffab2e")]), b)  # 字面：奶油到琥珀金，上緣亮、下緣暗
    gx, gy = grad(np.minimum(d, 14), 2); li = np.clip(gy * .9 + gx * .35, -1, 1); e = np.clip(1 - d / 8, 0, 1); over(D, hx("#ffffff"), b * ss(.1, .9, li) * e * .95); over(D, hx("#d06a10"), b * ss(.1, .9, -li) * e * .55)
    y, x = [np.minimum(np.arange(k), np.arange(k)[::-1]).astype(np.float32) for k in (H, W)]; return D * (ss(0, 52, y)[:, None] * ss(0, 52, x)[None])[..., None]  # 光暈到圖邊淡到全透明


def disc(txt, color, gold=False):
    """象牙圓牌＋刻字；gold 是胡牌用的金底紅字"""
    S = 880; yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); c = S / 2; r = np.hypot(xx - c, yy - c); d = np.zeros((S, S, 4), np.float32); a = lambda q: np.clip(q - r, 0, 1)
    over(d, hx("#000000"), np.clip(1 - (np.hypot(xx - c, yy - c - 26) - 330) / 90, 0, 1) * .55)
    v = np.clip((yy - 40) / 800, 0, 1)[..., None]; over(d, hx("#fff0bd") * (1 - v) + hx("#7a430c") * v, a(400)); over(d, hx("#6b3508") * (1 - v) + hx("#ffe19a") * v, a(372)); over(d, hx("#4a2407"), a(352))
    f1, f2 = ("#fff2b8", "#f0a526") if gold else ("#fffef8", "#ecdcb8"); f = hx(f1) * (1 - v) + hx(f2) * v; gl = np.exp(-(((xx - c + 60) / 250) ** 2 + ((yy - 210) / 110) ** 2))[..., None]; f = f + (255 - f) * gl * .8
    edge = np.exp(-((344 - r) / 16) ** 2)[..., None]; f = f * (1 - .28 * edge * np.clip(.5 + (yy - c)[..., None] / 500, 0, 1)); over(d, f, a(344))
    one = len(txt) == 1; p, w, h = "", 464 if one else 298, 474; k = min(min(w / (b[2] - b[0]), h / (b[3] - b[1])) for b in (box(glyph(ch)) for ch in txt))
    for i, ch in enumerate(txt):
        x, ky, b = 208 if one else 134 + i * 314, k if one else k * 1.3, box(glyph(ch)); p += svg(glyph(ch), k, ky, x + w / 2 - (b[0] + b[2]) / 2 * k, 440 + (b[1] + b[3]) / 2 * ky)
    m = np.clip(blur(fat(raster(p, S, S).astype(np.float32) / 255, 8 if one else 3), 1.6), 0, 1); m = np.clip((m - .5) * 4 + .5, 0, 1); over(d, hx("#ffffff"), np.clip(shift(m, 5, 8) - m, 0, 1) * .95)
    inn = np.clip(blur(1 - shift(m, 9, 13), 5), 0, 1) * m; over(d, hx(color), m); over(d, hx("#120406"), inn * .5); return d


def webp(f, im, q=80):  # alpha_quality：光暈的透明度也壓縮，檔案小一半，看不出差別
    Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA)).save(f, "WEBP", quality=q, alpha_quality=72, method=6); return f.stat().st_size


def small(d, h):
    d = cv2.resize(d, (round(d.shape[1] * h / d.shape[0]), h), interpolation=cv2.INTER_AREA); a = d[..., 3:] / 255; return np.dstack([np.clip(d[..., :3] / np.maximum(a, 1e-3), 0, 255), np.clip(d[..., 3], 0, 255)]).astype(np.uint8)


if __name__ == "__main__":
    for f in sorted(glob.glob(sys.argv[1] + "/files/*700-normal.woff2")): t = TTFont(f); FONTS.append((t.getGlyphSet(), t.getBestCmap()))
    prev, total, only = [], 0, next((a[7:] for a in sys.argv if a.startswith("--only=")), "")  # --only=bgw- 只重做這一組
    for folder, pre, words in () if "--disc" in sys.argv else (("neon/img", "mjw-", MJ), ("pk/img", "pw-", PK), ("bar/img", "w-", BAR), ("neon/img", "bgw-", BINGO)):
        if only and pre != only: continue
        for k, (t, tone) in words.items():
            im = small(word(t, tone), 600 if k in BIG else 400 if len(t) < 3 else 360); f = SRC / folder / (pre + k + ".webp"); z = webp(f, im); total += z; prev.append(im); print(f.name, im.shape[1], im.shape[0], z)
    if only: sys.exit()
    row = [small(disc(t, c, t in ("胡", "自摸")), 180) for t, c in DISC]; cv2.imwrite(str(SRC / "neon/img/mj-bt.webp"), np.hstack(row), [cv2.IMWRITE_WEBP_QUALITY, 90])
    two = [small(disc(t, "#c4161f", True), 176) for t in ("開", "騙子")]; cv2.imwrite(str(SRC / "bar/img/bt.webp"), np.hstack(two), [cv2.IMWRITE_WEBP_QUALITY, 90]); print("大字合計", total)
    if len(sys.argv) > 2 and prev:
        rows, cur, x = [], [], 0
        for im in prev + row + two:
            h = 230 if im.shape[0] > 200 else 150; im = cv2.resize(im, (round(im.shape[1] * h / im.shape[0]), h), interpolation=cv2.INTER_AREA)
            if x + im.shape[1] > 1500: rows.append(cur); cur, x = [], 0
            cur.append(im); x += im.shape[1]
        rows.append(cur); bg = np.zeros((sum(max(i.shape[0] for i in r) + 6 for r in rows), 1500, 3), np.float32) + hx("#125640"); y = 3
        for r in rows:
            gap = (1500 - sum(i.shape[1] for i in r)) / (len(r) + 1); x = gap
            for i in r: a = i[..., 3:].astype(np.float32) / 255; X = int(x); bg[y:y + i.shape[0], X:X + i.shape[1]] = bg[y:y + i.shape[0], X:X + i.shape[1]] * (1 - a) + i[..., :3] * a; x += i.shape[1] + gap
            y += max(i.shape[0] for i in r) + 6
        cv2.imwrite(sys.argv[2], bg)
