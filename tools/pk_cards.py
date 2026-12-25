"""撲克牌的圖：pc-f.webp（完整牌面，13 欄 × 4 列，欄是 A～K、列是 ♠♥♦♣）、pc-m.webp（小牌面：只有大的點數和花色，牌很小或只露出左邊時用）、pc-b.webp（牌背）、pk-chip.webp（籌碼）。
宮廷人物和花色的形狀取自維基共享資源 English pattern playing cards（Dmitry Fomin，CC0 公眾領域），這裡改色、換成大角標。
角標字型 Roboto Slab（OFL，npm 的 @fontsource/roboto-slab）。
用法：python3 tools/pk_cards.py <English_pattern_*.svg 的資料夾> <@fontsource/roboto-slab 解開的資料夾> [預覽圖.png]"""
import subprocess, sys
from pathlib import Path
import cv2, numpy as np
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
SRC, ROOT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
OUT, NEON = ROOT / "src/pk/img", ROOT / "src/neon/img"
FT = TTFont(sys.argv[2] + "/files/roboto-slab-latin-800-normal.woff2"); GS, CM = FT.getGlyphSet(), FT.getBestCmap()
CW, CH, S = 220, 318, 3               # 一張牌的大小；先畫 3 倍再縮小
W, H, U = CW * S, CH * S, CW * S / 360  # U：原圖一單位（原圖寬 360）
SUIT = ["spades", "hearts", "diamonds", "clubs"]; RANK = ["A", *"23456789", "10", "J", "Q", "K"]
INK, RED = ("#2b3050", "#0c0e1c"), ("#e5222f", "#a30b18")


def hx(c): return np.array([int(c[i:i + 2], 16) for i in (5, 3, 1)], np.float32)  # BGR
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def fat(a, r): k = int(r * 2 + 1) | 1; return cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
def shift(a, dx, dy): return cv2.warpAffine(a, np.float32([[1, 0, dx], [0, 1, dy]]), (a.shape[1], a.shape[0]))


def raster(svg, w, h):
    p = subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), "-f", "png"], input=svg.encode(), capture_output=True, check=True).stdout
    return cv2.imdecode(np.frombuffer(p, np.uint8), cv2.IMREAD_UNCHANGED).astype(np.float32)


def suit_mask(s):
    """花色的形狀：A 那張正中央的圖，放很大再裁下來"""
    im = raster((SRC / f"English_pattern_ace_of_{s}.svg").read_text(encoding="utf-8"), 3600, 5400)[2100:3300, 1200:2400]
    m = 1 - im[..., 1] / 255 if s in ("hearts", "diamonds") else 1 - im[..., :3].mean(2) / 255
    m = np.clip(m / m.max(), 0, 1); ys, xs = np.where(m > .5); return m[ys.min() - 2:ys.max() + 3, xs.min() - 2:xs.max() + 3]


SM = {s: suit_mask(s) for s in SUIT}
CAP = BoundsPen(GS); GS[CM[ord("H")]].draw(CAP); CAP = CAP.bounds[3]


def rank_mask(r, w, h):
    """點數：高度固定，太寬就壓窄（10 特別擠）"""
    d, x, k = "", 0, 1000 / CAP
    for ch in r:
        g = GS[CM[ord(ch)]]; b = BoundsPen(GS); g.draw(b); b = b.bounds; p = SVGPathPen(GS); g.draw(TransformPen(p, (k, 0, 0, -k, x - b[0] * k, 1000))); d += p.getCommands(); x += (b[2] - b[0]) * k + 44
    x -= 44; ww = min(w, h * x / 1000); lo = 0 if r != "Q" else 215
    im = raster('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -14 %.1f %d" preserveAspectRatio="none"><path d="%s"/></svg>' % (x, 1028 + lo, d), max(1, round(ww)), round(h * (1.028 + lo / 1000)))
    return im[..., 3] / 255


def put(dst, mask, cx, cy, col, rot=False, w=None, h=None, gold=False):
    """把一個形狀蓋上去：由上到下有深淺，左上亮、右下暗，看起來像印得很厚的油墨"""
    if w: h = h or w * mask.shape[0] / mask.shape[1]; mask = cv2.resize(mask, (max(1, round(w)), max(1, round(h))), interpolation=cv2.INTER_AREA)
    mh, mw = mask.shape; y, x = round(cy - mh / 2), round(cx - mw / 2); v = np.linspace(0, 1, mh)[:, None, None]; c = hx(col[0]) * (1 - v) + hx(col[1]) * v
    c = np.broadcast_to(c, (mh, mw, 3)).copy(); e = np.clip(mask - shift(mask, 1.6 * mw / 60, 2.2 * mw / 60), 0, 1)[..., None]; c = c + (255 - c) * blur(e[..., 0], mw / 70 + .6)[..., None] * .42
    if gold:
        d = cv2.distanceTransform((mask > .5).astype(np.uint8), cv2.DIST_L2, 5); q = mw * .062; ln = np.exp(-((d - q) / (mw * .008 + .6)) ** 2)[..., None]; c = c * (1 - ln) + hx("#f3c35a") * ln
    if rot: mask, c = mask[::-1, ::-1], c[::-1, ::-1]
    a = mask[..., None]; dst[y:y + mh, x:x + mw] = dst[y:y + mh, x:x + mw] * (1 - a) + np.clip(c, 0, 255) * a


def plate(w, h, r):
    """牌身：象牙白的紙，邊緣稍微暗"""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); qx, qy = np.abs(xx + .5 - w / 2) - w / 2 + r, np.abs(yy + .5 - h / 2) - h / 2 + r
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r; a = np.clip(.5 - d, 0, 1)
    v = (yy / h)[..., None]; c = hx("#fffefa") * (1 - v) + hx("#f6eedd") * v; u = w / 220; e = np.exp(-(d / (1.5 * u)) ** 2)[..., None]; c = c * (1 - e * .3) + hx("#8d7a55") * e * .3
    return c, a


def index(dst, r, s, col, rot=False):
    m, x0 = rank_mask(r, 80 * U, 98 * U), 55 * U; q = 98 * U
    def one(mask, cx, cy, **k):
        if rot: cx, cy = W - cx, H - cy
        w = k.get("w", mask.shape[1]); h = w * mask.shape[0] / mask.shape[1]; mk = cv2.resize(mask, (round(w), round(h)), interpolation=cv2.INTER_AREA) if "w" in k else mask
        big = np.zeros(dst.shape[:2], np.float32); y, x = round(cy - mk.shape[0] / 2), round(cx - mk.shape[1] / 2); big[y:y + mk.shape[0], x:x + mk.shape[1]] = mk[::-1, ::-1] if rot else mk
        halo = np.clip(blur(fat(big, 7 * U), 1.2) * 1.2, 0, 1)[..., None]; dst[:] = dst * (1 - halo) + hx("#fffdf6") * halo; put(dst, mk, cx, cy, col, rot)
    sw = {"diamonds": 48, "hearts": 56}.get(s, 56) * U; sh = sw * SM[s].shape[0] / SM[s].shape[1]
    one(m, x0, 21 * U + m.shape[0] / 2 - (0 if r != "Q" else 0)); one(SM[s], x0, 21 * U + q + (13 if r != "Q" else 23) * U + sh / 2, w=sw)


ROW = {4: (74, 199, 324, 449), 3: (74, 261, 449)}; L, C, R = 158, 226, 294
PIPS = {2: [(C, 74), (C, 449)], 3: [(C, 74), (C, 261), (C, 449)], 4: [(x, y) for x in (L, R) for y in (74, 449)], 5: [(x, y) for x in (L, R) for y in (74, 449)] + [(C, 261)], 6: [(x, y) for x in (L, R) for y in ROW[3]],
        7: [(x, y) for x in (L, R) for y in ROW[3]] + [(C, 167)], 8: [(x, y) for x in (L, R) for y in ROW[3]] + [(C, 167), (C, 355)], 9: [(x, y) for x in (L, R) for y in ROW[4]] + [(C, 261)], 10: [(x, y) for x in (L, R) for y in ROW[4]] + [(C, 136), (C, 387)]}


def court(r, s):
    """宮廷人物：換成金、酒紅、藏青，拿掉原本的角標和花色"""
    t = (SRC / f"English_pattern_{dict(J='jack', Q='queen', K='king')[r]}_of_{s}.svg").read_text(encoding="utf-8")
    im = raster(t, W, round(W * 1.5)); im = im[..., :3] * (im[..., 3:] / 255) + 255 * (1 - im[..., 3:] / 255); hh = im.shape[0]
    for a in (im, im[::-1, ::-1]):  # 左上、右下兩個角
        a[:round(153 * U), :round(56 * U)] = 255
        m = (a.min(2) < 200).astype(np.uint8); m[:round(26 * U)] = 0; k, lab = cv2.connectedComponents(m, connectivity=8); i = lab[round(90 * U), round(90 * U)]; assert i, (r, s)
        a[cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = 255
    y = (hh - H) // 2; im = im[y:y + H]; v = np.linspace(0, 1, H)[:, None, None]; tri = np.abs(v * 2 - 1)
    # 每個像素是「黃、紅、藍、黑、白」五種顏色混出來的（邊緣有反鋸齒），解出比例再換成新的顏色
    old = np.stack([hx(c) for c in ("#ffff55", "#ff5555", "#5555aa", "#000000", "#ffffff")]); d = ((im[..., None, :] - old) ** 2).sum(-1); w = np.exp(-d / 900); w /= w.sum(-1, keepdims=True) + 1e-9
    gold = hx("#ffd66b") * tri + hx("#d8932b") * (1 - tri); red = hx("#d8232f") * tri + hx("#a3101d") * (1 - tri); blue = hx("#2c4a94") * tri + hx("#1b2f6b") * (1 - tri)
    new = w[..., 0:1] * gold + w[..., 1:2] * red + w[..., 2:3] * blue + w[..., 3:4] * hx("#17182b") + w[..., 4:5] * hx("#fffdf6"); return new.astype(np.float32)


def small(im, a, w, h):
    pm = cv2.resize(np.dstack([im * a[..., None], a * 255]).astype(np.float32), (w, h), interpolation=cv2.INTER_AREA); q = pm[..., 3:] / 255
    return np.dstack([np.clip(pm[..., :3] / np.maximum(q, 1e-3), 0, 255), pm[..., 3]]).astype(np.uint8)


def face(r, s):
    c, a = plate(W, H, 21 * S); col = RED if s in ("hearts", "diamonds") else INK; n = RANK.index(r) + 1
    if n > 10: k = court(r, s); g = c / hx("#fffdf6"); c = k * np.clip(g, 0, 1.02); index(c, r, s, col); index(c, r, s, col, True)
    else:
        if n == 1: put(c, SM[s], 206 * U, 292 * U, col, w={"diamonds": 176, "hearts": 206}.get(s, 200) * U, gold=True)
        else:
            for x, y in PIPS[n]: put(c, SM[s], x * U, y * U, col, y > 262, w=(62 if n < 9 else 56) * U * (.86 if s == "diamonds" else 1))
        index(c, r, s, col)
    return small(c, a, CW, CH)


MW, MH = 110, 159
def mini(r, s):
    k = 4; w, h, u = MW * k, MH * k, k; c, a = plate(w, h, 12 * k); col = RED if s in ("hearts", "diamonds") else INK
    m = rank_mask(r, 47 * u, 61 * u); put(c, m, 30 * u, 9 * u + m.shape[0] / 2, col); q = {"diamonds": 27, "hearts": 32}.get(s, 32); hh = q * SM[s].shape[0] / SM[s].shape[1]
    put(c, SM[s], 27 * u, (79 + (5 if r == "Q" else 0) + hh / 2) * u, col, w=q * u); Q = {"diamonds": 45, "hearts": 53}.get(s, 52); hh = Q * SM[s].shape[0] / SM[s].shape[1]; put(c, SM[s], (MW - 6 - Q / 2) * u, (MH - 8 - hh / 2) * u, col, w=Q * u)
    return small(c, a, MW, MH)


def chip(c1, c2):
    """籌碼：稍微斜看，有厚度；疊起來用的是同一張圖往上移"""
    w, h, t = 480, 380, 62; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.zeros((h, w, 4), np.float32); cx, ry, rx = w / 2, 146, 226; top = 154
    def ell(cy, k=1.0): return np.hypot((xx - cx) / (rx * k), (yy - cy) / (ry * k))
    def over(col, m): m = np.clip(m, 0, 1)[..., None]; d[..., :3] = d[..., :3] * (1 - m) + np.broadcast_to(col, d[..., :3].shape) * m; d[..., 3:] = np.maximum(d[..., 3:], m * 255)
    aa = lambda q: np.clip((1 - q) * 110 + .5, 0, 1); body = np.maximum.reduce([aa(ell(top + i)) for i in range(0, t + 1, 6)]); ang = np.arctan2((yy - top) / ry, (xx - cx) / rx); seg = (np.sin(ang * 8 + .4) > .45).astype(np.float32); seg = blur(seg, 1.4)
    sx = np.clip((xx - cx) / rx, -1, 1); sang = np.arccos(sx); sseg = blur((np.sin(sang * 8 + .4 + np.pi) > .45).astype(np.float32), 1.4)[..., None]; sh = (.95 - .45 * np.abs(sx) ** 2)[..., None]; side = (hx(c2) * (1 - sseg) + hx("#efe3c6") * sseg) * sh; over(side, body)
    v = np.clip((yy - top + ry) / (2 * ry), 0, 1)[..., None]; g = hx(c1) * (1 - v * .45) + hx(c2) * v * .45; f = g * (1 - seg[..., None]) + hx("#fff8e6") * seg[..., None]; over(f, aa(ell(top)))
    q = ell(top); over(hx(c2) * .8, aa(q / .8)); over(hx("#ffe7ac"), aa(q / .755)); over(hx(c1) * (1.12 - .3 * v), aa(q / .715)); ln = np.exp(-((q - .56) / .018) ** 2); over(hx("#ffe7ac"), ln * .85)
    st = np.zeros((h, w), np.uint8); pts = [(cx + np.cos(-np.pi / 2 + i * np.pi / 5) * rx * (.42 if i % 2 == 0 else .17), top + np.sin(-np.pi / 2 + i * np.pi / 5) * ry * (.42 if i % 2 == 0 else .17)) for i in range(10)]; cv2.fillPoly(st, [np.round(np.array(pts) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); over(hx("#ffe7ac"), st / 255.)
    rim = np.exp(-((q - .985) / .012) ** 2) * (yy < top); over(hx("#ffffff"), rim * .55); a = d[..., 3] / 255; return small(d[..., :3], a, 96, 76)


OUT.mkdir(parents=True, exist_ok=True)
F = [[face(r, s) for r in RANK] for s in SUIT]; M = [[mini(r, s) for r in RANK] for s in SUIT]
q = lambda n: [cv2.IMWRITE_WEBP_QUALITY, n]
gut = lambda g: np.vstack([np.hstack([cv2.copyMakeBorder(c, 2, 2, 2, 2, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)) for c in x]) for x in g])  # 每張四周留 2px 透明，縮放時才不會露出隔壁那張的邊
cv2.imwrite(str(OUT / "pc-f.webp"), gut(F), q(86)); cv2.imwrite(str(OUT / "pc-m.webp"), gut(M), q(90))
b = cv2.imread(str(NEON / "back.webp"), cv2.IMREAD_UNCHANGED); cv2.imwrite(str(OUT / "pc-b.webp"), cv2.resize(b, (210, 304), interpolation=cv2.INTER_CUBIC), q(90))
CHIPS = [chip(*c) for c in (("#e63a33", "#8d1010"), ("#2f66c9", "#12306f"), ("#2a9d5c", "#0d4f2b"), ("#8a4fcf", "#3f1a74"), ("#3a3f4d", "#0d0f18"))]; cv2.imwrite(str(OUT / "pk-chip.webp"), np.hstack(CHIPS), q(92))
print({f.name: f.stat().st_size for f in sorted(OUT.glob("p[ck]-*.webp"))})
if len(sys.argv) > 3:
    bg = np.zeros((1010, 1560, 3), np.float32) + hx("#0f4d3b")
    def on(im, x, y, w, h):
        im = cv2.resize(im.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA); a = im[..., 3:] / 255; bg[y:y + h, x:x + w] = bg[y:y + h, x:x + w] * (1 - a) + im[..., :3] * a
    for i, (r, s) in enumerate(((0, 0), (12, 0), (11, 1), (10, 2), (10, 3), (6, 1), (9, 3))): on(F[s][r], 10 + i * 222, 10, 214, 309)
    for i in range(7): on(F[i % 4][(i * 2 + 1) % 13], 10 + i * 96, 340, 124, 179)
    for i in range(7): on(F[i % 4][(i * 2 + 7) % 13], 10 + i * 96, 430, 124, 179)
    for i in range(13): on(M[i % 4][i], 740 + i * 62, 340, 60, 87)
    for i in range(13): on(M[(i + 1) % 4][i], 740 + i * 30, 440, 60, 87)
    for i, c in enumerate(CHIPS):
        for j in range(4): on(c, 1190 + i * 72, 500 - j * 9, 64, 51)
    for i in range(13): on(F[i % 4][i], 10 + i * 118, 640, 112, 162)
    for i in range(13): on(F[(i + 2) % 4][i], 10 + i * 118, 812, 112, 162)
    cv2.imwrite(sys.argv[3], bg)
