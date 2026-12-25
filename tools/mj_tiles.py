"""麻將牌的圖：牌面一整張（mj-f.webp）＋牌身（mj-b0～3 是平放在桌上、厚度朝四個方向；mj-h 是立著的手牌；mj-k 是蓋著的牌）。
牌面的字樣取自 https://github.com/samoheen/mahjong-tiles 的 taiwan 那一套（公眾領域 CC0），這裡重新上色、加上雕刻的陰影。
用法：python3 tools/mj_tiles.py <mahjong-tiles 資料夾>/taiwan/svg [預覽圖.png]"""
import re, subprocess, sys
from pathlib import Path
import cv2, numpy as np
SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "src/neon/img"
S = 4                       # 先畫 4 倍再縮小
CW, CH = 140, 196           # 牌面一格（5:7）
INK, BLUE, GREEN, RED = "#141830", "#173d9e", "#0b7a3c", "#c4161f"


def hx(c): return np.array([int(c[i:i + 2], 16) for i in (5, 3, 1)], np.float32)  # BGR
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def shift(a, dx, dy): return cv2.warpAffine(a, np.float32([[1, 0, dx], [0, 1, dy]]), (a.shape[1], a.shape[0]))


def raster(svg, w, h):
    p = subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), "-f", "png"], input=svg.encode(), capture_output=True, check=True).stdout
    return cv2.imdecode(np.frombuffer(p, np.uint8), cv2.IMREAD_UNCHANGED).astype(np.float32)


BOX = {}  # 每一組牌面實際用到的範圍：同一組一起放大，填滿牌面、大小又一致


def fit(svg, n):
    g = "m" if 8 <= n <= 16 else "p1" if n == 17 else "p" if n <= 25 and n > 17 else "s1" if n == 26 else "s" if 26 < n <= 34 else "f" if n >= 35 else "w" if n >= 4 else "z%d" % n
    if g not in BOX:
        rng = {"m": range(8, 17), "p": range(18, 26), "s": range(27, 35), "f": range(35, 43), "w": range(4, 8)}.get(g, [n]); bb = []
        for k in rng:
            a = raster(next(SRC.glob("%02d-*.svg" % k)).read_text(encoding="utf-8"), 300, 420)[..., 3] > 60; ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]; bb.append((xs[0], ys[0], xs[-1] + 1, ys[-1] + 1))
        bb = np.array(bb); BOX[g] = (max(150 - bb[:, 0].min(), bb[:, 2].max() - 150) * 2, max(210 - bb[:, 1].min(), bb[:, 3].max() - 210) * 2)
    w, h = BOX[g]; k = min(286 / w, 398 / h, {"p1": 1.12, "w": 1.3, "s1": 1.22}.get(g, 1.34))
    return re.sub(r'viewBox="[^"]*"', 'viewBox="%.1f %.1f %.1f %.1f"' % (150 - 150 / k, 210 - 210 / k, 300 / k, 420 / k), svg, count=1)


def face(name, red=False):
    f = next(SRC.glob(name)); svg = f.read_text(encoding="utf-8"); n = int(f.name[:2])
    dark = INK if n in range(4, 17) or n >= 35 else BLUE
    svg = svg.replace("#000000", RED if red else dark).replace("#2D4A2A", RED if red else GREEN).replace("#AE2120", RED)
    im = raster(fit(svg, n), CW * S, CH * S); a = im[..., 3] / 255; col = im[..., :3].copy()
    if red:  # 赤五：全部紅色，左下角加一個紅點
        yy, xx = np.mgrid[0:CH * S, 0:CW * S]; d = np.clip(7.5 * S - np.hypot(xx - (12 if n == 30 else 17) * S, yy - 182 * S), 0, 1); col = col * (1 - d[..., None]) + hx(RED) * d[..., None]; a = np.maximum(a, d)
    if n >= 35 or n in (17, 26):  # 花牌、一筒、一條：線條圍起來的地方填淡色，不要只有線稿
        k, lab, st, _ = cv2.connectedComponentsWithStats((a < .5).astype(np.uint8), connectivity=4)
        for i in range(1, k):
            if st[i, 4] < 60 or st[i, 4] > .3 * a.size or st[i, 0] == 0 or st[i, 1] == 0: continue
            m = (lab == i).astype(np.uint8); ring = (cv2.dilate(m, np.ones((9, 9), np.uint8)) > 0) & (a > .9)
            if ring.sum() < 20: continue
            c = col[ring].mean(0); isred = c[2] > c[1] + 30; isgreen = c[1] > c[2] + 25
            if not (isred or isgreen): continue
            t = hx("#ffb3b8" if isred else "#a9dcae"); mm = blur(m.astype(np.float32), 1.2)
            yy = np.linspace(.75, 1.12, CH * S)[:, None, None]; t = np.clip(t * yy, 0, 255)
            na = np.maximum(a, mm * .9); col = np.where((m > 0)[..., None], t, col); a = np.where(m > 0, na, a)
    ink = im[..., 3] / 255 if not red else a
    # 雕刻：光從左上來，字的左上內緣是暗的，右下外緣有一條亮邊
    inner = np.clip(blur(1 - shift(ink, 2.2 * S / 2, 3.2 * S / 2), S * .55), 0, 1) * ink
    col = col * (1 - .55 * inner[..., None])
    g = np.linspace(0, 1, CH * S)[:, None, None]; lit = np.clip(blur(1 - shift(ink, -1.6 * S / 2, -2.4 * S / 2), S * .5), 0, 1) * ink
    col = np.clip(col + 60 * lit[..., None] * .7, 0, 255)
    rim = np.clip(shift(ink, 1.0 * S, 1.3 * S) - ink, 0, 1); rim = blur(rim, S * .22) * (1 - ink) * (1 - np.clip(a - ink, 0, 1))
    A = a + rim * .95 * (1 - a); rgb = (col * a[..., None] + 255 * (rim * .95 * (1 - a))[..., None]) / np.maximum(A, 1e-3)[..., None]
    pm = np.dstack([rgb * A[..., None], A * 255]); pm = cv2.resize(pm, (CW, CH), interpolation=cv2.INTER_AREA); aa = pm[..., 3:4] / 255
    return np.dstack([np.clip(pm[..., :3] / np.maximum(aa, 1e-3), 0, 255), pm[..., 3]]).astype(np.uint8)


# ── 牌身：u 是一格單位，牌面 60×82、厚度 T ──
U, T = 16, 9.5


def sdf(w, h, x0, y0, x1, y1, r):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    qx, qy = np.abs(xx + .5 - cx) - (x1 - x0) / 2 + r, np.abs(yy + .5 - cy) - (y1 - y0) / 2 + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def body(fw, fh, top=False, back=False):
    """平放：厚度在下面；立著（top）：看得到牌的上緣。"""
    w, h = int(fw * U), int((fh + T) * U); t = T * U; fy = t if top else 0
    IV, BB = ("#fffdf5", "#f1e6cb"), ("#e6a94e", "#a8681f")
    f1, f2 = BB if back else IV
    outer = sdf(w, h, 0, 0, w, h, 8.5 * U); fc = sdf(w, h, 0, fy, w, fy + fh * U, 8 * U)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); v = np.clip((yy - fy) / (fh * U), 0, 1)[..., None]; e = np.clip(xx / w, 0, 1)[..., None]
    A = np.clip(.5 - outer / 2, 0, 1); F = np.clip(.5 - fc / 2, 0, 1)[..., None]
    # 側面：靠近牌面的那一半是牌面的材質，外側是牌背的材質
    s = np.clip((yy - fh * U) / t, 0, 1) if not top else np.clip((t - yy) / t, 0, 1)
    # 圓角的地方側面會跟著彎，分界線用「離牌面多遠」來算
    s = np.clip(np.maximum(s, 0), 0, 1)[..., None]
    near, far = (("#f7e9c4", "#c9b283") if not top else ("#fffef8", "#f0e3c2")), (("#d18f38", "#6f3e10") if not top else ("#f0bd68", "#c98a35"))
    if back: near, far = (("#c98631", "#7a4614"), ("#f4e8c8", "#b9a273")) if not top else (("#f0bd68", "#c98a35"), ("#fffef8", "#e6d6ae"))
    k = .46; a1 = np.clip(s / k, 0, 1); a2 = np.clip((s - k) / (1 - k), 0, 1); mix = np.clip((s - k) * 40 + .5, 0, 1)
    side = (hx(near[0]) * (1 - a1) + hx(near[1]) * a1) * (1 - mix) + (hx(far[0]) * (1 - a2) + hx(far[1]) * a2) * mix
    side = side + 46 * np.exp(-((s - k - .09) / .05) ** 2)  # 竹色那層上緣的反光
    side = side * (1 - .22 * np.abs(e * 2 - 1) ** 3)
    # 牌面
    face = hx(f1) * (1 - v) + hx(f2) * v
    gloss = np.exp(-(((xx / w - .26) / .5) ** 2 + (((yy - fy) / (fh * U) - .14) / .26) ** 2))[..., None]; face = face + (255 - face) * gloss * (.55 if not back else .28)
    d = -fc[..., None] / U  # 離牌面邊緣多遠（單位）
    nx = np.clip((xx / w - .5) * 2, -1, 1)[..., None]; ny = np.clip(((yy - fy) / (fh * U) - .5) * 2, -1, 1)[..., None]
    bevel = np.exp(-(d / 1.9) ** 2); lr = -(nx ** 5 * .5 + ny ** 7)  # 左、上緣亮，右、下緣暗
    face = face + np.where(lr > 0, (255 - face) * lr * bevel * .95, face * lr * bevel * (.24 if not back else .4))
    face = face * (1 - .10 * np.exp(-(np.abs(d - 2.6) / .7) ** 2))  # 倒角的一圈淡線
    if back:  # 牌背：淡淡的斜格紋和一圈邊線
        g1 = np.abs(((xx + yy - fy) / U) % 9 - 4.5) < .38; g2 = np.abs(((xx - yy + fy) / U) % 9 - 4.5) < .38
        m = blur(((g1 | g2)).astype(np.float32), 5)[..., None] * (d > 6.5); face = face * (1 - .16 * m)
        ring = np.exp(-((d - 5.6) / .45) ** 2); face = face * (1 - .3 * ring) + 255 * .22 * np.exp(-((d - 6.6) / .4) ** 2)
    rng = np.random.default_rng(3); n = blur(rng.normal(0, 1, (h, w)).astype(np.float32), 9); n = n / n.std(); face = face + n[..., None] * (.9 if not back else 3)
    ao = np.exp(-np.clip(fc, 0, None) / (1.0 * U))[..., None]; side = side * (1 - .20 * ao)
    rgb = np.clip(side * (1 - F) + face * F, 0, 255)
    edge = np.exp(-(outer / (.55 * U)) ** 2)[..., None]; rgb = rgb * (1 - .22 * edge)
    pm = np.dstack([rgb * A[..., None], A * 255]).astype(np.float32); z = 3.2 / U * 1.0; pm = cv2.resize(pm, (round(w * z), round(h * z)), interpolation=cv2.INTER_AREA); aa = pm[..., 3:4] / 255
    return np.dstack([np.clip(pm[..., :3] / np.maximum(aa, 1e-3), 0, 255), pm[..., 3]]).astype(np.uint8)


NAMES = ["%02d-*.svg" % n for n in [*range(8, 17), *range(17, 26), *range(26, 35), 4, 5, 6, 7, 1, 2, 3, *range(35, 41), 42, 41]]  # 萬、筒、條、東南西北白發中、春夏秋冬梅蘭竹菊
cells = [face(n) for n in NAMES] + [face("%02d-*.svg" % n, True) for n in (12, 21, 30)]
sheet = np.zeros((CH * 5, CW * 9, 4), np.uint8)
for i, c in enumerate(cells): sheet[i // 9 * CH:i // 9 * CH + CH, i % 9 * CW:i % 9 * CW + CW] = c
W = [cv2.IMWRITE_WEBP_QUALITY, 90]
cv2.imwrite(str(OUT / "mj-f.webp"), sheet, W)
flat, side = body(60, 82), body(82, 60)
R = {"mj-b0": flat, "mj-b1": np.rot90(side, -1), "mj-b2": np.rot90(flat, 2), "mj-b3": np.rot90(side, 1), "mj-h": body(60, 82, top=True), "mj-k": body(60, 82, back=True), "mj-kh": body(60, 82, top=True, back=True)}
for k, v in R.items(): cv2.imwrite(str(OUT / (k + ".webp")), np.ascontiguousarray(v), [cv2.IMWRITE_WEBP_QUALITY, 92])
print({f.name: f.stat().st_size for f in sorted(OUT.glob("mj-*.webp"))}, {k: v.shape for k, v in R.items()})
if len(sys.argv) > 2:
    bg = np.zeros((1240, 1500, 3), np.float32) + hx("#0f4d3b")
    def put(im, x, y, w, h):
        im = cv2.resize(im.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA); a = im[..., 3:] / 255; bg[y:y + h, x:x + w] = bg[y:y + h, x:x + w] * (1 - a) + im[..., :3] * a
    for i, c in enumerate(cells):
        x, y = 14 + i % 15 * 98, 14 + i // 15 * 160; put(R["mj-h"], x, y, 92, round(92 * (82 + T) / 60)); t = round(92 * T / 60); put(c, x + 7, y + t + 8, 78, 109)
    for j, (k, sz) in enumerate((("mj-b0", (92, 140)), ("mj-b1", (106, 126)), ("mj-b2", (92, 140)), ("mj-b3", (106, 126)), ("mj-k", (92, 140)), ("mj-kh", (92, 140)))): put(R[k], 20 + j * 130, 520, *sz)
    for i in range(20): c = cells[i * 2 % 45]; x, y = 20 + i * 36, 700; put(R["mj-b0"], x, y, 33, 50); put(c, x + 3, y + 3, 27, 38)
    for i in range(17): c = cells[i * 3 % 45]; x, y = 20 + i * 52, 790; put(R["mj-h"], x, y, 50, 76); put(c, x + 4, y + 12, 42, 59)
    cv2.imwrite(sys.argv[2], bg[:900])
