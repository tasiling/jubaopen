"""遊戲內畫面的圖：從設計圖切出麥克風、唱片、鈴、牌背、寶物、島上的地、按鈕，另外畫瘟疫危機的世界地圖。
用法：python3 tools/neon_art.py <Game_UI 資料夾> <Scene_Studies 資料夾> <land-50m.json>（world-atlas 套件，公有領域的海岸線）"""
import sys, json, re, pathlib
import numpy as np, cv2
UI, SC, LAND = map(pathlib.Path, sys.argv[1:4])
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "src/neon/img"; OUT.mkdir(parents=True, exist_ok=True)
rd = lambda f: cv2.imread(str(f), cv2.IMREAD_COLOR)
def save(n, im, q=84): cv2.imwrite(str(OUT / (n + ".webp")), im, [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, im.shape, (OUT / (n + ".webp")).stat().st_size)
def rgba(im, a): return np.dstack([im, a.astype(np.uint8)])
def rounded(h, w, r, inset=0):
    S = 4; m = np.zeros((h * S, w * S), np.uint8); i = inset * S; R = r * S
    cv2.rectangle(m, (i + R, i), (w * S - i - R - 1, h * S - i - 1), 255, -1); cv2.rectangle(m, (i, i + R), (w * S - i - 1, h * S - i - R - 1), 255, -1)
    for x in (i + R, w * S - i - R - 1):
        for y in (i + R, h * S - i - R - 1): cv2.circle(m, (x, y), R, 255, -1)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
def cut(im, tol=16, seeds=None, feather=1.2):  # 去掉深綠底：從四邊往內淹
    h, w = im.shape[:2]; m = np.zeros((h + 2, w + 2), np.uint8); src = cv2.GaussianBlur(im, (3, 3), 0)
    for s in seeds or [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (0, h // 2), (w - 1, h // 2)]:
        if m[s[1] + 1, s[0] + 1] == 0: cv2.floodFill(src.copy(), m, s, 0, (tol,) * 3, (tol,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8))
    a = 255 - m[1:-1, 1:-1]; a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); a = cv2.erode(a, np.ones((2, 2), np.uint8))
    return rgba(im, cv2.GaussianBlur(a, (0, 0), feather))

# 麥克風：光暈往外淡掉
m = rd(UI / "02_Music/Music_01.png")[438:802, 742:1056]; h, w = m.shape[:2]
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.maximum(np.abs(xx - w / 2 + 4) / (w / 2 - 2), np.abs(yy - h / 2) / (h / 2 - 1)); lu = np.clip((m.max(2).astype(np.float32) - 44) / 46, 0, 1); a = np.clip((1 - d) / .22, 0, 1) * lu * 255
save("mic", rgba(m, a))
# 唱片
v = rd(UI / "06_Desktop/01_GuessSong.png")[114:474, 536:896]; S = 4; mk = np.zeros((360 * S, 360 * S), np.uint8); cv2.circle(mk, (int(179.5 * S), int(179.5 * S)), 175 * S, 255, -1); save("vinyl", rgba(v, cv2.resize(mk, (360, 360), interpolation=cv2.INTER_AREA)), 80)
# 鈴、鬆餅牌堆
p = rd(UI / "04_Tabletop/02_Pancakes_Fruit.png"); save("bell", cut(p[904:1254, 625:1000], 20)); save("deck", cut(p[378:662, 156:388], 20))
# 牌背
b = rd(UI / "03_Drawing_Party/04_Ghost.png"); k = b[377:671, 199:409]; save("back", rgba(k, rounded(k.shape[0], k.shape[1], 13, 1)), 86)
# 紙條：把字補掉
pp = b[376:556, 660:1146].copy(); g = cv2.cvtColor(pp, cv2.COLOR_BGR2GRAY); ink = np.zeros_like(g); ink[40:140, 40:450] = (g[40:140, 40:450] < 175) * 255
pp = cv2.inpaint(pp, cv2.dilate(ink, np.ones((7, 7), np.uint8)), 7, cv2.INPAINT_TELEA); save("paper", cut(pp, 26), 80)
# 寶物
t = rd(UI / "04_Tabletop/04_Island_Pandemic.png")
for n, (x0, x1) in {"earth": (112, 212), "wind": (240, 324), "fire": (358, 442), "ocean": (470, 552)}.items(): save("t-" + n, cut(t[254:322, x0:x1], 22, feather=.8), 88)
# 島上 24 塊地：只取畫面，名字由網頁寫
box = {"lagoon": (177, 420, 299, 538), "ember": (309, 420, 431, 538), "coral": (77, 546, 187, 655), "copper": (195, 546, 301, 655), "howl": (309, 546, 415, 655), "dunes": (423, 546, 528, 655),
       "bronze": (33, 667, 123, 771), "tower": (129, 667, 215, 771), "tidal": (222, 667, 303, 771), "whisper": (309, 667, 392, 771), "forest": (399, 667, 480, 771), "hollow": (487, 667, 567, 771),
       "phantom": (33, 782, 121, 886), "shadow": (129, 782, 214, 886), "bridge": (219, 782, 303, 886), "sun": (309, 782, 392, 886), "moon": (400, 782, 480, 886), "silver": (487, 782, 567, 886),
       "gold": (65, 897, 175, 1008), "iron": (182, 897, 297, 1008), "landing": (304, 897, 419, 1008), "observ": (427, 897, 538, 1008), "cliff": (151, 1019, 294, 1137)}
def tile(n):
    x0, y0, x1, y1 = box[n]; c = t[y0:y1, x0:x1].copy(); w = x1 - x0; H = y1 - y0
    if n == "bronze": c[:, :w // 2] = cv2.flip(c, 1)[:, :w // 2]
    if n == "iron": c[:56, :56] = cv2.flip(c, 1)[:56, :56]
    if n == "landing": gr = np.linspace(0, 1, 52)[:, None, None]; c[:52, :50] = (c[8, 60].astype(np.float32) * (1 - gr) + np.array([236, 226, 214], np.float32) * gr).astype(np.uint8)
    c = c[5:-5 if n == "cliff" else int(H * .74), 5:w - 5]; h, w = c.shape[:2]; s = min(h, w)
    return cv2.resize(c, (152, 132), interpolation=cv2.INTER_CUBIC) if n != "cliff" else cv2.resize(c[: int(w * 132 / 152)], (152, 132), interpolation=cv2.INTER_AREA)
TL = ["landing", "moon", "sun", "whisper", "howl", "ember", "shadow", "coral", "tidal", "bronze", "copper", "gold", "iron", "silver", "bridge", "cliff", "forest", "dunes", "lagoon", "marsh", "observ", "phantom", "hollow", "tower"]
sheet = np.zeros((132 * 4, 152 * 6, 3), np.uint8); rs = np.random.RandomState(5)
for i, n in enumerate(TL):
    if n == "marsh":  # 設計圖沒有迷霧沼澤：用潟湖加上霧
        c = tile("lagoon").astype(np.float32); gr = c.mean(2, keepdims=True); c = gr * .55 + c * .45; c *= np.array([.72, .86, .74]); f = cv2.resize(rs.rand(5, 4).astype(np.float32), (152, 132), interpolation=cv2.INTER_CUBIC); f = np.clip(f * .75 + np.linspace(0, .38, 132)[:, None] - .1, 0, .8)[..., None]
        c = (c * (1 - f) + np.array([186, 200, 186]) * f).astype(np.uint8)
    else: c = tile(n)
    sheet[i // 6 * 132:i // 6 * 132 + 132, i % 6 * 152:i % 6 * 152 + 152] = c
save("tiles", sheet, 82)
# 紅色方按鈕：兩端留著，中間換成沒有字的那一欄
r = rd(UI / "03_Drawing_Party/02_Undercover.png")[1110:1210, 31:575]; L, R = r[:, :110], r[:, -110:]; n = 60; mid = np.stack([(r[:, 150].astype(np.float32) * (1 - i / n) + r[:, -150].astype(np.float32) * (i / n)) for i in range(n)], 1).astype(np.uint8)
q = np.hstack([L, mid, R]); save("b-rect", cut(q, 14, feather=.8), 88)
# 遊戲面板：主介面的面板拿掉下面兩顆螺絲（那裡要放倒數）
pn = cv2.imread(str(ROOT / "src/hall/img/panel.webp"), cv2.IMREAD_UNCHANGED); H, W = pn.shape[:2]
for cx in (77, W - 78):
    m8 = np.zeros((H, W), np.uint8); cv2.circle(m8, (cx, H - 78), 23, 255, -1); fill = np.median(pn[H - 130:H - 108, cx - 10:cx + 10, :3].reshape(-1, 3), 0); al = cv2.GaussianBlur(m8, (0, 0), 1.6)[..., None] / 255.
    pn[..., :3] = (pn[..., :3] * (1 - al) + fill * al).astype(np.uint8)
cv2.imwrite(str(OUT / "panel.webp"), pn, [cv2.IMWRITE_WEBP_QUALITY, 86])
# 電腦版的背景：酒吧，模糊壓暗
s = cv2.resize(rd(SC / "Study_15.png")[45:300, 200:1390], (960, 600), interpolation=cv2.INTER_AREA); s = cv2.GaussianBlur(s, (0, 0), 16).astype(np.float32); yy, xx = np.mgrid[0:600, 0:960]; vg = np.clip(1.12 - (((xx - 480) / 620) ** 2 + ((yy - 270) / 430) ** 2) * .62, .3, 1)[..., None]
save("room", np.clip(s * .62 * vg, 0, 255).astype(np.uint8), 72)

# ── 瘟疫危機的世界地圖：海岸線照經緯度，再彎到遊戲城市的座標 ──
src = (ROOT / "src/pandemic.js").read_text(encoding="utf-8"); city = {k: (int(x), int(y)) for k, x, y in re.findall(r'(\w+): \["[^"]+", "[BYKR]", (\d+), (\d+)', src)}
geo = dict(sf=(-122, 38), chicago=(-88, 42), montreal=(-73, 45), newyork=(-74, 40), washington=(-77, 39), atlanta=(-84, 34), london=(0, 51), madrid=(-4, 40), paris=(2, 49), essen=(7, 51), milan=(9, 45), stpetersburg=(30, 60), la=(-118, 34), mexico=(-99, 19), miami=(-80, 26), bogota=(-74, 5), lima=(-77, -12), santiago=(-71, -33), buenosaires=(-58, -35), saopaulo=(-47, -23), lagos=(3, 6), kinshasa=(15, -4), johannesburg=(28, -26), khartoum=(32, 15), algiers=(3, 37), cairo=(31, 30), istanbul=(29, 41), moscow=(38, 56), baghdad=(44, 33), riyadh=(47, 25), tehran=(51, 36), karachi=(67, 25), delhi=(77, 29), mumbai=(73, 19), chennai=(80, 13), kolkata=(88, 23), beijing=(116, 40), seoul=(127, 37), tokyo=(140, 36), shanghai=(121, 31), hongkong=(114, 22), taipei=(121, 25), osaka=(135, 35), bangkok=(100, 14), manila=(121, 15), hcmc=(107, 11), jakarta=(107, -6), sydney=(151, -34))
ks = list(city); A = np.array([geo[k] for k in ks], float); B = np.array([city[k] for k in ks], float)
# 邊界的錨點，避免外圍被拉歪
ext = [((-168, 66), (-40, 40)), ((-168, 72), (-40, 10)), ((-100, 75), (150, 0)), ((-40, 78), (400, -30)), ((-52, 60), (395, 62)), ((20, 72), (640, 18)), ((60, 72), (800, 20)), ((100, 76), (960, 10)), ((140, 73), (1110, 20)), ((180, 68), (1235, 45)), ((160, 60), (1190, 85)), ((-70, -54), (255, 625)), ((20, -36), (600, 545)), ((178, -40), (1255, 545)), ((115, -34), (1000, 520)), ((130, -12), (1075, 445)), ((49, -19), (725, 470)), ((-35, -8), (445, 410)), ((51, 12), (745, 350)), ((-17, 15), (440, 320)), ((-22, 65), (430, 60)), ((-135, 58), (20, 85))]
A = np.vstack([A] + [np.array([e[0]], float) for e in ext]); B = np.vstack([B] + [np.array([e[1]], float) for e in ext])
def U(r2): return np.where(r2 > 0, r2 * np.log(r2 + 1e-9), 0)
SCL = 100.; X = A / SCL; n = len(X); K = U(((X[:, None] - X[None]) ** 2).sum(2)) + np.eye(n) * 6e-3; P = np.hstack([np.ones((n, 1)), X]); M = np.block([[K, P], [P.T, np.zeros((3, 3))]]); W = np.linalg.solve(M, np.vstack([B, np.zeros((3, 2))]))
def warp(ll): x = ll / SCL; return U(((x[:, None] - X[None]) ** 2).sum(2)) @ W[:n] + np.hstack([np.ones((len(x), 1)), x]) @ W[n:]
T = json.load(open(LAND)); sc, tr = T["transform"]["scale"], T["transform"]["translate"]; arcs = []
for a in T["arcs"]: c = np.cumsum(np.array(a, float), 0); arcs.append(c * sc + tr)
def ring(ids): return np.vstack([arcs[i][: -1] if i >= 0 else arcs[~i][::-1][:-1] for i in ids])
polys = [g for G in T["objects"]["land"]["geometries"] for g in (G["arcs"] if G["type"] == "MultiPolygon" else [G["arcs"]])]
Z = 2; W0, H0 = 1210 * Z, 560 * Z; mask = np.zeros((H0, W0), np.uint8)
for pg in polys:
    rr = ring(pg[0])
    if rr[:, 1].max() < -60: continue
    rs_ = [ring(q) for q in pg]
    for q in rs_: q[:, 0] = np.degrees(np.unwrap(np.radians(q[:, 0])))  # 跨過 180 度的（西伯利亞東端）接成連續的
    for sh in (0, 360, -360):
        if all(q[:, 0].max() + sh < -185 or q[:, 0].min() + sh > 200 for q in rs_): continue
        if sh and not (-215 < rs_[0][:, 0].mean() + sh < 215): continue
        cv2.fillPoly(mask, [(warp(q + [sh, 0]) * Z * 16).astype(np.int32) for q in rs_], 255, cv2.LINE_AA, 4)
def noise(seed, *oct):
    r = np.random.RandomState(seed); o = np.zeros((H0, W0), np.float32)
    for f, am in oct: o += cv2.resize(r.rand(int(H0 / f) + 2, int(W0 / f) + 2).astype(np.float32) - .5, (W0, H0), interpolation=cv2.INTER_CUBIC) * am
    return o
n1, n2 = noise(1, (220, 1), (90, .6), (34, .35), (12, .22)), noise(7, (160, .8), (50, .6), (18, .4), (7, .3)); y = np.linspace(0, 1, H0)[:, None]
dry = np.clip(np.exp(-((y - .5) / .12) ** 2) * .9 + n1 * .9, 0, 1); cold = np.clip((.16 - y) / .16, 0, 1)
col = lambda *c: np.array(c[::-1], np.float32)
land = col(38, 74, 46) * (1 - dry[..., None]) + col(122, 100, 58) * dry[..., None]; land = land * (1 - cold[..., None] * .55) + col(120, 134, 130) * cold[..., None] * .55
gx = cv2.Sobel(cv2.GaussianBlur(n2, (0, 0), 2), cv2.CV_32F, 1, 1, ksize=5); land = land * (1 + np.clip(gx * .05, -.35, .35))[..., None] + n2[..., None] * 12
ms = mask.astype(np.float32) / 255; near = cv2.GaussianBlur(ms, (0, 0), 16)
sea = col(6, 26, 48)[None, None] + near[..., None] * col(10, 40, 58) + n1[..., None] * 7 + (noise(3, (26, .5), (9, .4)))[..., None] * 5
edge = np.clip(cv2.GaussianBlur(ms, (0, 0), 1.6) - cv2.erode(ms, np.ones((3, 3))) * .98, 0, 1)
im = sea * (1 - ms[..., None]) + land * ms[..., None] * .86; im = im + edge[..., None] * col(110, 140, 110) * .55
save("map", np.clip(im, 0, 255).astype(np.uint8), 58)
