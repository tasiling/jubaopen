"""禁制之島的插圖：從美術圖切圖、去背、壓縮到 src/island/img/。換圖只要改下面的裁切表，或只重跑那一張。
用法：python3 tools/island_art.py [--tiles1 地塊一] [--tiles2 地塊二] [--roles 探險家] [--items 寶物和卡片] [--buttons 按鈕和框]
        [--bg-desk 電腦版背景] [--bg-phone 手機版背景] [--faces1 玩家人物一] [--faces2 玩家人物二]
  給哪幾張就重做哪幾張，其他檔案不動（卡片正面要用到按鈕和框那張的大理石，所以 --items 和 --buttons 一起給）。物件、按鈕兩張是純洋紅底（#FF00FF）。設計圖只當版面參考，不要從上面裁素材。
輸出：t-地塊 島上用的小圖、l-地塊 點開看的大圖；r-探險家 圓形頭像、u-探險家 半身像、p-探險家 棋子（照 FI_ROLES 的代表色上色）；
      i-寶物 去背的寶物、k-牌 卡片正面、back-t／back-f 牌背、gauge 水位計、water 淹水的水面；
      b- 有石獸的大按鈕（九宮格）、a- 小按鈕（九宮格，邊框用程式畫、大理石取自原圖）、panel 有火盆的外框、frame 小外框、tag 標籤、clock 倒數框、act 行動點數、gem 只有中間寶石的行動點數；
      stone／paper 深色和米色的大理石底紋；f0～f7 玩家圓形頭像、h0～h7 半身像；bg-desk、bg-phone 背景。
需要 opencv-python、numpy、Pillow。"""
import argparse, io, pathlib, re
import cv2, numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "island" / "img"

# ═════ 裁切表 ═════（座標都是原圖的像素；原圖尺寸不同時照 SIZE 換算）
SIZE = {"tiles1": (1448, 1086), "tiles2": (1448, 1086), "roles": (1536, 1024), "items": (1536, 1024), "buttons": (1536, 1024), "faces1": (1024, 1536), "faces2": (1024, 1536), "bg-phone": (1024, 1536), "bg-desk": (1672, 941)}
# 地塊：每欄、每列的左上角和邊長（白色格線不要），順序和 src/island.js 的 FI_TILES 一樣
TILE_X, TILE_Y, TILE_S = (5, 367, 729, 1090), (4, 366, 728), 354
TILES = {"tiles1": "landing moon sun whisper howl ember shadow coral tidal bronze copper gold".split(),
         "tiles2": "iron silver bridge cliff forest dunes lagoon marsh observ phantom hollow tower".split()}
# 探險家：3 欄 2 列，順序和 FI_ROLES 一樣；每一格 512，後面是圓形頭像的中心、邊長
ROLES = [("pilot", 284, 172, 330), ("engineer", 272, 158, 312), ("explorer", 288, 172, 340), ("diver", 246, 158, 300), ("navigator", 250, 156, 306), ("messenger", 282, 160, 316)]
# 玩家人物：2 欄 2 列，每一格 512×768，後面是圓形頭像的中心、邊長
FACES = {"faces1": [(258, 236, 408), (280, 236, 372), (262, 192, 336), (262, 206, 376)], "faces2": [(268, 200, 390), (268, 182, 350), (268, 196, 368), (276, 196, 372)]}
# 寶物和卡片：名稱、範圍（x, y, 寬, 高）、輸出寬度
ITEMS = [("i-earth", (59, 26, 267, 278), 190), ("i-wind", (426, 15, 292, 288), 190), ("i-fire", (817, 15, 281, 288), 190), ("i-ocean", (1203, 15, 281, 289), 190),
         ("back-t", (1204, 347, 280, 286), 220), ("back-f", (78, 682, 228, 316), 200), ("gauge", (824, 663, 261, 342), 261)]
CARDS = [("k-heli", (44, 340, 295, 299)), ("k-sand", (428, 341, 296, 298)), ("k-rise", (812, 340, 296, 299))]
PAWN = (474, 688, 203, 301)
WATER = (1194, 694, 298, 290)
# 寶物卡：外框取自直升機卡（右下角的回紋、上下的寶石），底色是大理石加上這件寶物的顏色
TRE = {"earth": (46, 150, 84), "wind": (150, 176, 160), "fire": (205, 74, 34), "ocean": (38, 116, 206)}
# 按鈕和框：名稱、範圍、輸出寬度（九宮格照原圖大小，不縮）
BTN = (81, 122, 350, 127); STEP = (512, 320)  # 第一顆按鈕的範圍，和每一欄、每一列的間隔
BUTTONS = [("go", 0, 0), ("on", 1, 0), ("off", 2, 0), ("sub", 0, 1), ("warn", 1, 1)]
MARBLE = (147, 183, 214, 46)  # 第一顆按鈕中間的大理石
PANEL = (1114, 419, 334, 174); KEY = (1115, 551, 45, 41)  # 有火盆的外框；左下角的回紋（小外框的四個角）
FRAMES = [("tag", (111, 797, 291, 81)), ("clock", (598, 789, 341, 96)), ("act", (1171, 762, 218, 149))]
GEM = (1280, 834, 45)  # 行動點數中間的寶石：中心、半徑

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
for k in SIZE: ap.add_argument("--" + k)
args = {k.replace("_", "-"): v for k, v in vars(ap.parse_args()).items() if v}
OUT.mkdir(parents=True, exist_ok=True)


def save(a, name, q=80, aq=92, w=None, h=None):
    im = Image.fromarray(a) if isinstance(a, np.ndarray) else a
    if w or h:
        s = w / im.width if w else h / im.height
        im = im.resize((w or max(1, round(im.width * s)), h or max(1, round(im.height * s))), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, alpha_quality=aq, method=6)
    (OUT / (name + ".webp")).write_bytes(b.getvalue()); print(f"{name:16}{im.width:>5}x{im.height:<5}{len(b.getvalue()) / 1024:7.1f} KB")


def load(k):
    a = cv2.cvtColor(cv2.imread(args[k]), cv2.COLOR_BGR2RGB); W, H = SIZE[k]
    return a if a.shape[1] == W and a.shape[0] == H else cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA if a.shape[1] > W else cv2.INTER_CUBIC)


# ── 洋紅底去背：照距離算透明度，再把邊上的洋紅拿掉（和 tools/evolution_art.py 同一套） ──
K = np.array([255, 0, 255], np.float32)
def key(a, lo=96, hi=190):
    a = a.astype(np.float32); bl = cv2.GaussianBlur(a, (3, 3), 0); d = np.sqrt(((bl - K) ** 2).sum(2))
    n, lb = cv2.connectedComponents((d < hi).astype(np.uint8), connectivity=8); hit = np.unique(lb[d < lo]); zone = np.isin(lb, hit[hit > 0])
    al = np.ones(d.shape, np.float32); al[zone] = np.clip((d[zone] - lo) / (hi - lo), 0, 1)
    mg = np.minimum(bl[..., 0], bl[..., 2]) - bl[..., 1]
    near = cv2.dilate((al < .5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    al[near & (mg > 60)] = 0
    # 影子和洋紅混在一起的地方（寶石下面的紫色影子）也拿掉：從已經透明的地方往裡面找
    for _ in range(10):
        e = cv2.dilate((al < .5).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; g = e & (al > 0) & (mg > 34)
        if not g.any(): break
        al[g] = 0
    near = cv2.dilate((al < .5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    fa = np.maximum(al, 1e-3)[..., None]; F = np.clip((a - (1 - fa) * K) / fa, 0, 255)
    ex = np.maximum(0, np.minimum(F[..., 0], F[..., 2]) - F[..., 1]); F[..., 0] -= ex * near * .8; F[..., 2] -= ex * near * .95
    out = np.dstack([np.clip(F, 0, 255), al * 255]).round().astype(np.uint8); out[al < .03] = 0
    n, lb, st, _ = cv2.connectedComponentsWithStats((out[..., 3] > 30).astype(np.uint8), connectivity=8)
    for j in range(1, n):
        if st[j][4] < 30: out[lb == j] = 0
    return out


def trim(o): ys, xs = np.where(o[..., 3] > 30); return o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def piece(src, box, m=6): x, y, w, h = box; return trim(key(src[max(0, y - m):y + h + m, max(0, x - m):x + w + m]))


def tiles(k):
    S = load(k)
    for i, n in enumerate(TILES[k]):
        x, y = TILE_X[i % 4], TILE_Y[i // 4]; c = S[y:y + TILE_S, x:x + TILE_S]
        save(c, "t-" + n, 80, w=224); save(c, "l-" + n, 74)


def circle(c, cx, cy, s, name, q=78):
    h, w = c.shape[:2]; r = s // 2; cx, cy = int(np.clip(cx, r, w - r)), int(np.clip(cy, r, h - r)); save(c[cy - r:cy + r, cx - r:cx + r], name, q, w=216, h=216)


def roles():
    S = load("roles")
    for i, (n, cx, cy, s) in enumerate(ROLES):
        c = S[(i // 3) * 512:(i // 3) * 512 + 512, (i % 3) * 512:(i % 3) * 512 + 512]; circle(c, cx, cy, s, "r-" + n); save(c, "u-" + n, 74, w=460)


def faces(k, i0):
    S = load(k)
    for i, (cx, cy, s) in enumerate(FACES[k]):
        c = S[(i // 2) * 768:(i // 2) * 768 + 768, (i % 2) * 512:(i % 2) * 512 + 512]; circle(c, cx, cy, s, f"f{i0 + i}"); save(c[:564], f"h{i0 + i}", 72, w=460)


# ── 棋子：把藍綠色的大理石換成探險家的代表色，金色的部分不動 ──
def pawns(S):
    a = piece(S, PAWN); colors = dict(re.findall(r'(\w+): \{ n: "[^"]+", d: .*? c: "#(\w{6})"', (ROOT / "src" / "island.js").read_text("utf-8")))
    h = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV); m = ((h[..., 0] > 62) & (h[..., 0] < 125) & (h[..., 1] > 38)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); m = cv2.GaussianBlur(m.astype(np.float32), (3, 3), 0)[..., None]
    g = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32); t = np.clip(g / 150, 0, 1)
    for n, c in colors.items():
        c = np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32); T = t[..., None]
        ramp = np.where(T < .55, c * .16 + (c - c * .16) * (T / .55), c + (np.array([255, 255, 255], np.float32) - c) * ((T - .55) / .45) * .8)
        o = a.copy(); o[..., :3] = np.clip(a[..., :3] * (1 - m) + ramp * m, 0, 255); save(o, "p-" + n, 84, h=170)


# ── 大理石底紋：左右、上下鏡射，接起來沒有縫 ──
def marble(S, col, row, up=2):
    x, y, w, h = MARBLE; c = S[y + row * STEP[1]:y + row * STEP[1] + h, x + col * STEP[0]:x + col * STEP[0] + w]; return cv2.resize(c, None, fx=up, fy=up, interpolation=cv2.INTER_LANCZOS4)
def mirror(c): c = np.hstack([c, c[:, ::-1]]); return np.vstack([c, c[::-1]])


def cards(S, M):
    for n, b in CARDS: save(piece(S, b), n, 80, w=240)
    a = piece(S, CARDS[0][1]); h, w = a.shape[:2]; k = np.zeros((h, w), np.uint8)
    # 外框：左邊那一條乾淨的金邊轉四個方向，角落用右下角的回紋翻轉
    E = 13; strip = a[110:200, :E].copy(); ring = np.zeros_like(a)
    side = cv2.resize(strip, (E, h), interpolation=cv2.INTER_LINEAR); ring[:, :E] = side; ring[:, w - E:] = side[:, ::-1]
    top = np.rot90(cv2.resize(strip, (E, w), interpolation=cv2.INTER_LINEAR), 3); ring[:E] = np.where(ring[:E, :, 3:] > 0, ring[:E], top); ring[:E, E:w - E] = top[:, E:w - E]; ring[h - E:, E:w - E] = top[::-1][:, E:w - E]
    C = 50; P = np.array([(C, 0), (C - 13, 0), (C - 31, 17), (C - 31, 26), (C - 49, 26), (C - 49, 43), (0, 43), (0, C), (C, C)], np.int32); q = np.zeros((C, C), np.uint8); cv2.fillPoly(q, [P], 1)
    corner = a[h - C:, w - C:].copy(); corner[q == 0] = 0; box = np.zeros((C, C), bool); box[C - E:] = box[:, C - E:] = True
    for fy, fx in ((0, 0), (0, 1), (1, 0), (1, 1)):
        c, z = corner, box | (q > 0)
        if not fy: c, z = c[::-1], z[::-1]
        if not fx: c, z = c[:, ::-1], z[:, ::-1]
        ys, xs = slice(h - C, h) if fy else slice(0, C), slice(w - C, w) if fx else slice(0, C); r = ring[ys, xs]; r[z] = c[z]; ring[ys, xs] = r
    gem = piece(S, CARDS[0][1]); cx = w // 2
    for y0 in (0, h - 41):
        d = np.zeros((41, 42), np.uint8); cv2.fillPoly(d, [np.array([(21, 0), (41, 20), (21, 40), (0, 20)])], 1); g = gem[y0:y0 + 41, cx - 21:cx + 21]; r = ring[y0:y0 + 41, cx - 21:cx + 21]; r[d > 0] = g[d > 0]
    save(ring, "ring", 84)
    body = np.zeros((h, w), np.uint8); cv2.fillPoly(body, [np.array([(16, 6), (w - 17, 6), (w - 7, 16), (w - 7, h - 17), (w - 17, h - 7), (16, h - 7), (6, h - 17), (6, 16)])], 1)
    yy, xx = np.mgrid[0:h, 0:w]; glow = np.exp(-(((xx - w / 2) / (w * .34)) ** 2 + ((yy - h / 2) / (h * .34)) ** 2))[..., None]
    m = cv2.resize(M, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)
    for n, b, _ in ITEMS[:4]:
        c = np.array(TRE[n[2:]], np.float32); lum = m.mean(2, keepdims=True) / 90; bg = np.clip(c * .3 * lum + 4, 0, 255) * (1 - glow * .75) + np.clip(c * .85 + 60, 0, 255) * glow * .75
        o = np.dstack([bg, body * 255.]).astype(np.uint8); im = Image.fromarray(o); t = Image.fromarray(piece(S, b)); s = 196 / max(t.size); t = t.resize((round(t.width * s), round(t.height * s)), Image.LANCZOS)
        im.alpha_composite(t, ((w - t.width) // 2, (h - t.height) // 2)); im.alpha_composite(Image.fromarray(ring)); save(im, "k-" + n[2:], 80, w=240)


def items(M):
    S = load("items")
    for n, b, w in ITEMS: save(piece(S, b), n, 82, w=w)
    x, y, w, h = WATER; save(S[y:y + h, x:x + w], "water", 72, w=240)
    pawns(S); cards(S, M)


# ── 小按鈕：切角的金邊用程式畫（原圖的石獸和寶石縮到手機按鈕上太擠），中間的大理石取自原圖 ──
def octagon(w, h, c, d): return np.array([(c, d), (w - c, d), (w - d, c), (w - d, h - c), (w - c, h - d), (c, h - d), (d, h - c), (d, c)], np.float32)
def small(S, name, col, row, dim):
    w, h, z = 330, 150, 4; c0 = 34; W, H = w * z, h * z; out = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W), np.uint8)
    def lay(d, fill):
        m = np.zeros((H, W), np.uint8); c = c0 + d * .42; cv2.fillPoly(m, [np.round(octagon(w, h, c, d) * z).astype(np.int32)], 1); out[m > 0] = (fill[m > 0] if isinstance(fill, np.ndarray) and fill.ndim == 3 else fill); return m
    g = np.linspace(0, 1, H)[:, None, None]; stops = np.array([(255, 233, 160), (236, 176, 66), (190, 126, 38), (120, 74, 20)], np.float32); t = g * 3; i = np.clip(t.astype(int), 0, 2)[..., 0]; gold = (stops[i] * (1 - (t - i[..., None])) + stops[i + 1] * (t - i[..., None])).astype(np.float32); gold = np.broadcast_to(gold, (H, W, 3))
    if name == "off": gold = gold.mean(2, keepdims=True) * np.array([.86, .82, .72], np.float32)
    al = lay(0, np.array((26, 15, 6), np.float32)) * 255; lay(3, np.ascontiguousarray(gold)); lay(11, np.array((22, 16, 8), np.float32)); lay(14, np.ascontiguousarray(gold[::-1] * .8)); lay(17, np.array((8, 20, 15), np.float32))
    M = cv2.resize(marble(S, col, row, 1)[:, 56:157], (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) * dim; yy = np.linspace(1.12, .82, H)[:, None, None]; lay(19, np.clip(M * yy, 0, 255).astype(np.float32))
    o = np.dstack([out, al]).astype(np.uint8); p = o.astype(np.float32); p[..., :3] *= p[..., 3:] / 255; p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA); p[..., :3] /= np.maximum(p[..., 3:] / 255, 1e-3); save(np.clip(p, 0, 255).astype(np.uint8), "a-" + name, 86)


def buttons(S):
    for n, c, r in BUTTONS:
        save(piece(S, (BTN[0] + c * STEP[0], BTN[1] + r * STEP[1], BTN[2], BTN[3]), 4), "b-" + n, 86); small(S, n, c, r, {"go": .74, "on": 1.05, "off": .62, "sub": 1, "warn": .9}[n])
    for n, b in FRAMES: save(piece(S, b), n, 86, w=140 if n == "act" else None)
    r = GEM[2]; n = 2 * r + 1; g = key(S[GEM[1] - r:GEM[1] + r + 1, GEM[0] - r:GEM[0] + r + 1]); d = np.zeros((n, n), np.uint8); cv2.fillPoly(d, [np.array([(r, 0), (n - 1, r), (r, n - 1), (0, r)])], 1, cv2.LINE_AA); g[d == 0] = 0; save(g, "gem", 86, w=66)
    p = piece(S, PANEL); h, w = p.shape[:2]; p[118:h - 13, 39:w - 39] = 0; p[14:h - 13, 47:w - 47] = 0; t = p[9:21, 60:w - 60]; p[h - 16:, 48:w - 48] = 0; p[h - 14:h - 2, 48:w - 48] = cv2.resize(t, (w - 96, 12)); save(p, "panel", 86)  # 內側的葉子拿掉，中間才能拉長
    # 小外框：四個角用左下角的回紋翻轉，四邊用上緣的金線
    x, y, kw, kh = KEY; k = key(S[y - 4:y + kh + 4, x - 4:x + kw + 4])[4:4 + kh, 4:4 + kw]; q = np.zeros((kh, kw), np.uint8); cv2.fillPoly(q, [np.array([(0, 0), (22, 0), (22, 9), (33, 9), (33, 16), (kw, 16), (kw, kh), (0, kh)])], 1); k[q == 0] = 0; n = 160; f = np.zeros((n, n, 4), np.uint8)
    g = p[9:20, w // 2 - 30:w // 2 + 30]; g = g[g[..., 3].mean(1) > 200]; t = g.shape[0]; bar = cv2.resize(g, (n, t), interpolation=cv2.INTER_LINEAR); o = 5
    f[o:o + t] = bar; f[n - o - t:n - o] = bar[::-1]; f[:, o:o + t] = np.where(f[:, o:o + t, 3:] > 0, f[:, o:o + t], np.rot90(bar, 1)); f[:, n - o - t:n - o] = np.where(f[:, n - o - t:n - o, 3:] > 0, f[:, n - o - t:n - o], np.rot90(bar, 3))
    for fy in (0, 1):
        for fx in (0, 1):
            q = k if fy else k[::-1]; q = q[:, ::-1] if fx else q; ys, xs = slice(n - kh, n) if fy else slice(0, kh), slice(n - kw, n) if fx else slice(0, kw); r = f[ys, xs]; r[q[..., 3] > 0] = q[q[..., 3] > 0]; f[ys, xs] = r
    save(f, "frame", 88)
    d = mirror(marble(S, 0, 0)[10:-10]).astype(np.float32); save(np.clip(d * np.array([.5, .36, .42]), 0, 255).astype(np.uint8), "stone", 70); save(mirror(marble(S, 0, 1)), "paper", 74)


B = load("buttons") if "buttons" in args else None
for k in ("tiles1", "tiles2"):
    if k in args: tiles(k)
if "roles" in args: roles()
if "faces1" in args: faces("faces1", 0)
if "faces2" in args: faces("faces2", 4)
if B is not None: buttons(B)
if "items" in args: items(mirror(marble(B, 1, 0)))
if "bg-desk" in args: save(load("bg-desk"), "bg-desk", 68, w=1600)
if "bg-phone" in args: save(load("bg-phone"), "bg-phone", 66, w=900)
print(f"共 {sum(f.stat().st_size for f in OUT.glob('*.webp')) / 1024:.0f} KB")
