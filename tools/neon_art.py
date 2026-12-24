"""遊戲內畫面的圖：從設計圖切出麥克風、唱片、鈴、牌背、寶物、島上的地、按鈕。
用法：python3 tools/neon_art.py <Game_UI 資料夾> <Scene_Studies 資料夾>"""
import sys, pathlib
import numpy as np, cv2
UI, SC = map(pathlib.Path, sys.argv[1:3])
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
