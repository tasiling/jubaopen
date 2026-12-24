"""結算頁的頒獎台：金、銀、銅三種圓柱（上蓋、柱身、底座），和一對桂冠葉（奶油金，帶深色描邊）。
圓柱給 border-image 用：上 104、下 58 像素是固定的蓋子和底座，中間拉長。輸出 src/neon/img/pod-*.webp、laurel.webp。用法：python3 tools/podium_art.py [檢查圖.png]"""
import sys, math, pathlib
import numpy as np, cv2, cairocffi as cairo
OUT = pathlib.Path(__file__).resolve().parent.parent / "src/neon/img"; W, H = 480, 420
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
# 金屬色階（暗 → 亮）
PAL = {"gold": ("#2c1602", "#8a5108", "#d9962a", "#ffd76a", "#fff7cf"), "silver": ("#15171a", "#55595e", "#a2a6aa", "#dfe2e4", "#ffffff"), "bronze": ("#200d04", "#6c3414", "#b9683a", "#f0ae7f", "#ffeadb")}
yy, xx = np.mgrid[0:H * 2, 0:W * 2].astype(np.float32) / 2
def ramp(v, p):
    o = np.zeros(v.shape + (3,), np.float32); c = [hx(h) for h in PAL[p]]; t = (0, .28, .55, .82, 1)
    for k in range(3): o[..., k] = np.interp(v, t, [q[k] for q in c])
    return o
def sheen(u):  # 圓柱的反光：u 是 -1..1；左側一道寬亮光、中間暗、右側細反光、兩邊最暗
    g = lambda m, s: np.exp(-((u - m) / s) ** 2)
    return np.clip(.40 + .50 * g(-.46, .20) + .16 * g(-.62, .06) + .20 * g(.10, .26) + .34 * g(.66, .11) - .55 * np.abs(u) ** 6 - .10 * g(-.12, .10) - .12 * g(.42, .10), 0, 1)
def band(out, a, cx, cy0, cy1, rx, ry, v, p):  # 一段圓柱側面：上下邊都是同一個橢圓弧
    u = (xx - cx) / rx; ok = np.abs(u) <= 1; arc = ry * np.sqrt(np.maximum(1 - u * u, 0)); d = np.minimum(yy - (cy0 + arc), (cy1 + arc) - yy); m = np.clip(d * 2 + .5, 0, 1) * np.clip((1 - np.abs(u)) * rx * 2, 0, 1) * ok
    col = ramp(np.clip(v(u, (yy - cy0 - arc) / max(cy1 - cy0, 1)), 0, 1), p); out[:] = out * (1 - m[..., None]) + col * m[..., None]; a[:] = np.maximum(a, m)
def disc(out, a, cx, cy, rx, ry, col):
    r = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2); m = np.clip((1 - r) * ry * 2 + .5, 0, 1); out[:] = out * (1 - m[..., None]) + col(r, (xx - cx) / rx, (yy - cy) / ry) * m[..., None]; a[:] = np.maximum(a, m)
sheet = []
brush = cv2.GaussianBlur(np.random.default_rng(4).normal(0, 1, (1, W * 2)).astype(np.float32), (0, 0), 1.2); brush = np.repeat(brush / brush.std(), H * 2, 0)  # 直向的拉絲
for p in PAL:
    o = np.zeros((H * 2, W * 2, 3), np.float32); a = np.zeros((H * 2, W * 2), np.float32); cx = W / 2
    body = lambda u, t: sheen(u) * (1.06 - .34 * t) + brush * .010
    lip = lambda u, t: sheen(u) * 1.12 + .10 - .42 * np.abs(t - .38) ** 1.3
    band(o, a, cx, H - 62, H - 28, 236, 26, lambda u, t: sheen(u) * (.98 - .5 * t) + .02, p)      # 底座下層
    band(o, a, cx, H - 76, H - 58, 228, 25, lip, p)                                                # 底座上緣
    band(o, a, cx, 74, H - 74, 214, 24, body, p)                                                   # 柱身
    sh = np.clip(1 - (yy - 80 - 24 * np.sqrt(np.maximum(1 - ((xx - cx) / 214) ** 2, 0))) / 26, 0, 1) * (yy > 74) * (np.abs(xx - cx) < 214); o *= (1 - .55 * sh ** 1.6)[..., None]  # 蓋子壓在柱身上的影子
    band(o, a, cx, 40, 72, 236, 26, lip, p)                                                        # 上蓋側面
    band(o, a, cx, 52, 56, 236, 26, lambda u, t: sheen(u) * .35, p)                                # 蓋子上的溝
    disc(o, a, cx, 40, 236, 26, lambda r, u, v: ramp(np.clip(.62 + .34 * np.exp(-((u + .25) / .55) ** 2) - .22 * v + .30 * np.exp(-((r - .97) / .035) ** 2) - .25 * np.exp(-((r - .88) / .03) ** 2), 0, 1), p))  # 蓋面：外圈亮、內圈一道溝
    glow = np.exp(-(((xx - cx) / 130) ** 2 + ((yy - 38) / 15) ** 2)); o = o + (glow * (70 if p == "gold" else 34))[..., None]
    im = np.dstack([np.clip(o, 0, 255) * a[..., None], a * 255]); im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); A = im[..., 3:]; im[..., :3] = np.where(A > 0, im[..., :3] * 255 / np.maximum(A, 1), 0); im = np.clip(im, 0, 255).astype(np.uint8)
    cv2.imwrite(str(OUT / f"pod-{p}.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 88]); print(p, (OUT / f"pod-{p}.webp").stat().st_size); sheet.append(im)
# 桂冠：左右各一枝，每枝七對葉子，越往上越小
S = 2; LW, LH = 420, 300; sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, LW * S, LH * S); c = cairo.Context(sf); c.scale(S, S); c.set_source_rgb(1, 1, 1); c.set_line_cap(cairo.LINE_CAP_ROUND)
def leaf(x, y, ang, n, w):
    c.save(); c.translate(x, y); c.rotate(ang); c.move_to(0, 0); c.curve_to(n * .25, -w, n * .7, -w * .9, n, 0); c.curve_to(n * .7, w * .55, n * .25, w * .6, 0, 0); c.fill(); c.restore()
for s in (-1, 1):
    c.save(); c.translate(LW / 2, 0); c.scale(s, 1); P = [(62 + 92 * math.sin(t), 276 - 206 * (1 - math.cos(t)) / 1.62) for t in np.linspace(0, 2.24, 60)]
    c.set_line_width(5); c.move_to(*P[0]); [c.line_to(*q) for q in P]; c.stroke()
    for i in range(8):
        k = 5 + i * 7; x, y = P[k]; dx, dy = P[min(k + 1, 59)][0] - P[k - 1][0], P[min(k + 1, 59)][1] - P[k - 1][1]; g = math.atan2(dy, dx); n = 52 - i * 2.6
        leaf(x, y, g + .72, n, 13); leaf(x, y, g - .72, n * .94, 13)
    leaf(*P[-1], math.atan2(P[-1][1] - P[-3][1], P[-1][0] - P[-3][0]), 40, 11); c.restore()
im = np.frombuffer(sf.get_data(), np.uint8).reshape(LH * S, LW * S, 4).copy(); al = cv2.resize(im[..., 3], (LW, LH), interpolation=cv2.INTER_AREA); al = al.astype(np.float32) / 255
dk = np.clip(np.maximum(cv2.GaussianBlur(cv2.dilate(al, np.ones((5, 5), np.uint8)), (0, 0), 1.6), .8 * cv2.GaussianBlur(np.vstack([np.zeros((7, LW), np.float32), al[:-7]]), (0, 0), 4)) * .8, 0, 1)  # 葉子外圍一圈深色和下方的影子，在亮的金屬上才看得清楚
hi = np.clip(al - np.vstack([np.zeros((3, LW), np.float32), al[:-3]]), 0, 1); g = np.linspace(0, 1, LH)[:, None, None]; col = hx("#fffbe6") * (1 - g) + hx("#f0d596") * g; col = np.clip(col + hi[..., None] * 60, 0, 255); A = al + dk * (1 - al); rgb = (col * al[..., None] + hx("#2a1604") * (dk * (1 - al))[..., None]) / np.maximum(A, 1e-3)[..., None]
la = np.dstack([np.clip(rgb, 0, 255), A * 255]).astype(np.uint8); cv2.imwrite(str(OUT / "laurel.webp"), la, [cv2.IMWRITE_WEBP_QUALITY, 90]); print("laurel", (OUT / "laurel.webp").stat().st_size)
if len(sys.argv) > 1:
    bg = np.array((38, 34, 4), np.float32); ov = lambda q: (q[..., :3] * (q[..., 3:] / 255.) + bg * (1 - q[..., 3:] / 255.)).astype(np.uint8)
    L = [ov(q) for q in sheet] + [cv2.copyMakeBorder(ov(la), 0, H - LH, 0, 0, cv2.BORDER_CONSTANT, value=(38, 34, 4))]; cv2.imwrite(sys.argv[1], np.hstack(L))
