"""蟑螂撲克的蝸牛：和拼圖同一種光澤彩繪（光從左上方來）。殼是沿著對數螺線掃出來的管子，身體和觸角是沿著曲線掃出來的管子，逐點算高度和受光。
輸出 src/neon/img/c-snail.webp。用法：python3 tools/snail_art.py [檢查圖.png]"""
import sys, math, pathlib
import numpy as np, cv2
OUT = pathlib.Path(__file__).resolve().parent.parent / "src/neon/img"; S = 760; rng = np.random.default_rng(5)
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32) / 255  # BGR
Z = np.full((S, S), -1e9, np.float32); NX = np.zeros((S, S), np.float32); NY = NX.copy(); T = NX.copy(); V = NX.copy(); M = np.zeros((S, S), np.uint8)
def ball(x, y, r, z0, t, m):  # 把一顆球放進高度圖；T 記沿著管子的位置，V 記離管子中心多遠，M 是材質
    x0, x1, y0, y1 = max(0, int(x - r)), min(S, int(x + r) + 2), max(0, int(y - r)), min(S, int(y + r) + 2)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); dx, dy = (xx - x) / r, (yy - y) / r; q = 1 - dx * dx - dy * dy; ok = q > 0; z = np.where(ok, z0 + r * np.sqrt(np.maximum(q, 0)), -1e9)
    s = (slice(y0, y1), slice(x0, x1)); u = z > Z[s]
    for A, v in ((Z, z), (NX, dx), (NY, dy), (T, np.full_like(z, t)), (V, np.sqrt(dx * dx + dy * dy)), (M, np.full(z.shape, m, np.uint8))): A[s][u] = v[u]
def curve(P, n):
    Q = [P[0]] + P + [P[-1]]; o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = map(np.array, (Q[i - 1], Q[i], Q[i + 1], Q[i + 2]))
        for j in range(n): t = j / n; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [np.array(P[-1])]
def tube(P, n, z0, m):
    C = curve(P, n)
    for i, (x, y, r) in enumerate(C): ball(x, y, max(r, 1), z0, i / len(C), m)
# 遠側觸角 → 身體 → 近側觸角
tube([(584, 418, 12), (596, 346, 9), (610, 286, 8)], 60, -60, 1); ball(612, 276, 16, -60, 0, 3)
tube([(96, 640, 6), (150, 622, 28), (230, 604, 48), (340, 596, 60), (450, 586, 66), (548, 546, 66), (606, 480, 59), (638, 440, 52)], 90, 0, 1)
tube([(640, 420, 16), (668, 346, 11), (690, 268, 9)], 70, 45, 1); ball(694, 254, 21, 52, 0, 3)
tube([(664, 486, 12), (690, 502, 9), (708, 512, 7)], 30, 30, 1)
# 殼：往內捲，內圈比外圈高
cx, cy, R0, TURN, b = 306, 338, 262, 3.3, .152; A0 = .72; N = 3000
for i in range(N):
    t = i / N; th = t * TURN * 2 * math.pi; ro = R0 * math.exp(-b * th); ri = ro * math.exp(-b * 2 * math.pi); r = (ro - ri) / 2 * 1.2; d = ro - r; a = A0 - th
    ball(cx + math.cos(a) * d, cy + math.sin(a) * d, max(r, 1.5), 60 + (1 - ro / R0) * 46, th, 2)
mask = Z > -1e8
def noise(s, k=0): n = cv2.GaussianBlur(np.random.default_rng(k).normal(0, 1, (S, S)).astype(np.float32), (0, 0), s); return n / n.std()
# 表面起伏：皮膚的顆粒、殼的生長線
bump = np.zeros((S, S), np.float32); skin = M == 1; shell = M == 2
bump[skin] = (np.clip(noise(4.6, 1), -.4, 1.8) * 1.45)[skin]; bump[shell] = (.55 * np.sin(T * 60))[shell]
gx, gy = cv2.Sobel(bump, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(bump, cv2.CV_32F, 0, 1, ksize=3) / 8; ed = cv2.erode((skin | shell).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; gx[~ed] = 0; gy[~ed] = 0
nz = np.sqrt(np.maximum(1 - NX ** 2 - NY ** 2, 0)); nx, ny, nz = NX - gx * nz, NY - gy * nz, np.maximum(nz, .02); L = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2); nx, ny, nz = nx / L, ny / L, nz / L
l = np.array([-.50, -.62, .60]); l /= np.linalg.norm(l); h = l + np.array([0, 0, 1]); h /= np.linalg.norm(h)
dif = np.clip((nx * l[0] + ny * l[1] + nz * l[2] + .25) / 1.25, 0, 1); spe = np.clip(nx * h[0] + ny * h[1] + nz * h[2], 0, 1); bounce = np.clip(nx * .5 + ny * .6, 0, 1) * (1 - nz)
# 顏色
sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def ramp(d, stops): o = np.zeros((S, S, 3), np.float32); [np.copyto(o[..., k], np.interp(d, [s[0] for s in stops], [hx(s[1])[k] for s in stops])) for k in range(3)]; return o
rose = ramp(dif, ((0, "#3c0618"), (.3, "#8a1238"), (.62, "#c92a55"), (.86, "#ee6582"), (1, "#ffb0b8"))); cream = ramp(dif, ((0, "#5e3a1c"), (.3, "#b98448"), (.62, "#efc986"), (.86, "#fbe8bd"), (1, "#fffaea")))
band = sm(.70, .84, .5 + .5 * np.sin(T * 6.6 - 1.5)); flesh = ramp(dif, ((0, "#3a1f10"), (.3, "#8c5a30"), (.62, "#cf9250"), (.86, "#f0c283"), (1, "#ffe7bd"))); eye = ramp(dif, ((0, "#050303"), (.6, "#1d1512"), (1, "#5d4a3c")))
col = np.where(shell[..., None], rose * (1 - band[..., None]) + cream * band[..., None], np.where(skin[..., None], flesh, eye))
col *= (1 + .05 * np.where(shell, np.sin(T * 60 + 1), 0) + .06 * np.clip(noise(1.3, 2), -2, 2) * (skin | shell))[..., None]
col += (np.where(shell, .85 * spe ** 60 + .22 * spe ** 14, np.where(skin, .30 * spe ** 30 + .10 * spe ** 9, 1.0 * spe ** 50)))[..., None] * np.array([.94, .98, 1.]) + (bounce * .10)[..., None] * hx("#ffca8a")
# 殼壓在身體上的影子、圈與圈之間的縫
sh = cv2.GaussianBlur(np.roll(np.roll(shell.astype(np.float32), 16, 0), 8, 1), (0, 0), 13); col[skin] *= (1 - .55 * sh[skin])[:, None]
zs = cv2.GaussianBlur(np.where(mask, Z, 0), (0, 0), 7); occ = np.clip((zs - np.where(mask, Z, 0)) / 34, 0, 1); col *= (1 - .55 * occ * shell)[..., None]
# 嘴、輪廓線
cv2.ellipse(col, (628, 474), (34, 34), 0, 25, 80, tuple(map(float, hx("#5a3a22"))), 5, cv2.LINE_AA)
d = cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 5); seam = cv2.GaussianBlur(((cv2.morphologyEx(M, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0) & mask).astype(np.float32), (0, 0), 1.6)
dark = np.clip(np.clip(1 - d / 5, 0, 1) * .8 + seam * 1.1, 0, .9)[..., None]; col = col * (1 - dark) + hx("#2e100c") * dark
A = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), .9); near = cv2.dilate(np.where(mask[..., None], col, 0).astype(np.float32), np.ones((5, 5), np.uint8)); col = np.where(mask[..., None], col, near * .5); rgb = np.clip(col, 0, 1) * 255
ys, xs = np.where(A > .03); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; h, w = y1 - y0, x1 - x0; q = np.zeros((h + 8, w + 8, 4), np.float32); q[4:-4, 4:-4] = np.dstack([rgb * A[..., None], A * 255])[y0:y1, x0:x1]
k = 240 / max(q.shape[:2]); q = cv2.resize(q, (round(q.shape[1] * k), round(q.shape[0] * k)), interpolation=cv2.INTER_AREA); a = q[..., 3:]; q[..., :3] = np.where(a > 0, q[..., :3] * 255 / np.maximum(a, 1), 0); q = np.clip(q, 0, 255).astype(np.uint8)
cv2.imwrite(str(OUT / "c-snail.webp"), q, [cv2.IMWRITE_WEBP_QUALITY, 90]); print((w, h), (OUT / "c-snail.webp").stat().st_size)
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], (q[..., :3] * (q[..., 3:] / 255.) + np.array((222, 240, 250)) * (1 - q[..., 3:] / 255.)).astype(np.uint8))
