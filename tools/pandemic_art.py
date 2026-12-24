"""瘟疫危機的插圖：從美術圖切圖、去背、壓縮到 src/pandemic/img/。換圖只要改下面的裁切表，或只重跑那一張。
用法：python3 tools/pandemic_art.py [--map 世界地圖] [--roles1 角色一] [--roles2 角色二] [--pieces 疾病和物件] [--events 事件卡插圖]
        [--frames 卡片外框和牌背] [--buttons 按鈕和框] [--bg-desk 電腦版背景] [--bg-phone 手機版背景] [--faces1 玩家人物一] [--faces2 玩家人物二]
  給哪幾張就重做哪幾張，其他檔案不動。物件、外框、按鈕三張是純洋紅底（#FF00FF）。設計圖只當版面參考，不要從上面裁素材。
輸出：map 世界地圖、coast.svg 海岸線（向量，放大也清楚）；c-角色 圓形頭像、b-角色 半身像；q- 疾病方塊、v- 解藥瓶、station 研究站、pawn-角色 棋子、boom 爆發標記、rate 感染率標記；
      e- 事件插圖（e-epi 是流行病）；k- 卡片外框、back-p／back-i 牌背；b-go／b-on／b-off／b-sub／b-warn 按鈕、panel／tag／clock／pips 框；bg-desk、bg-phone 背景；f0～f7 玩家圓形頭像、h0～h7 半身像。
城市座標（src/pandemic.js 的 PD_CITY）是這張地圖的位置：寬 1600、高 881。換地圖或改 VIEW、LAT 之後座標要跟著重新對。
需要 opencv、numpy、scipy、Pillow。"""
import argparse, io, pathlib
import cv2, numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "pandemic" / "img"

# ═════ 裁切表 ═════（座標都是原圖的像素；原圖尺寸不同時照 SIZE 換算）
SIZE = {"map": (1942, 809), "roles1": (1024, 1536), "roles2": (1536, 1024), "pieces": (1536, 1024), "events": (1536, 1024), "frames": (1536, 1024), "buttons": (1536, 1024),
        "bg-desk": (1672, 941), "bg-phone": (1024, 1536), "faces1": (1024, 1536), "faces2": (1024, 1536)}
# 世界地圖：左右各裁掉沒有城市的海；高緯度照一般世界地圖的投影拉高，歐洲、東亞的城市才不會擠在一起
VIEW = dict(x=(130, 1880), lat=(74, -54), w=2400, unit=1600)  # 橫向取原圖哪一段、緯度範圍、輸出寬度、PD_CITY 座標的寬度
LAT = [(83, 8), (71, 75), (60, 128), (51, 190), (47.5, 215), (43, 250), (36, 288), (25.1, 335), (22.9, 350), (14.7, 400), (8.1, 437), (1.35, 476), (-5.8, 512), (-10.7, 545), (-34.8, 672), (-39, 708), (-56, 790)]  # 緯度在原圖上的高度
SEA = (20, 380, 300, 420)  # 一塊乾淨的海（x0, y0, x1, y1），用來認出海的顏色
# 角色：順序和 src/pandemic.js 的 PD_ROLES 一樣。格子範圍（x0, y0, x1, y1）、圓形頭像的中心和邊長、半身像從格子多高的地方開始
ROLES = {
    "roles1": [("planner", (28, 36, 508, 762), (262, 190, 300), 18), ("dispatcher", (519, 36, 996, 762), (806, 212, 330), 22), ("medic", (28, 773, 508, 1508), (292, 960, 350), 18), ("ops", (519, 773, 996, 1508), (786, 930, 316), 16)],
    "roles2": [("quarantine", (0, 0, 506, 1024), (272, 256, 416), 30), ("researcher", (509, 0, 1020, 1024), (760, 250, 400), 20), ("scientist", (1023, 0, 1536, 1024), (1262, 290, 410), 60)],
}
FACES = {
    "faces1": [((0, 0, 511, 767), (267, 196, 336)), ((513, 0, 1024, 767), (776, 204, 352)), ((0, 769, 511, 1536), (268, 958, 356)), ((513, 769, 1024, 1536), (800, 986, 380))],
    "faces2": [((0, 0, 511, 767), (240, 184, 356)), ((513, 0, 1024, 767), (800, 196, 366)), ((0, 769, 511, 1536), (240, 950, 356)), ((513, 769, 1024, 1536), (806, 956, 380))],
}
# 物件：4 欄 3 列。名稱、輸出寬度
PIECES = [("q-B", 96), ("q-Y", 96), ("q-K", 96), ("q-R", 96), ("v-B", 150), ("v-Y", 150), ("v-K", 150), ("v-R", 150), ("station", 190), ("pawn", 78), ("boom", 200), ("rate", 200)]
# 棋子照 PD_ROLES 的角色顏色上色
PAWN = dict(planner="#2fd4c4", dispatcher="#ff7ad9", medic="#ff9a3d", ops="#38d97a", quarantine="#1f8a5a", researcher="#a86b3c", scientist="#f4f4f8")
# 事件卡插圖：3 欄 2 列，順序和 PD_EVENTS 一樣，最後一張是流行病
EVENTS = ["airlift", "forecast", "grant", "quiet", "resilient", "epi"]
# 卡片外框和牌背：4 欄 2 列（中間挖空，九宮格的切線寫在 pandemic.css）
FRAMES = ["k-B", "k-Y", "k-K", "k-R", "k-ev", "k-epi", "back-p", "back-i"]
# 按鈕和框：3 欄 3 列。名稱、輸出寬度
BUTTONS = [("b-go", 300), ("b-on", 300), ("b-off", 300), ("b-sub", 300), ("b-warn", 300), ("panel", 420), ("tag", 280), ("clock", 300), ("pips", 300)]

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


# ── 世界地圖 ──
def merc(d): return np.degrees(np.log(np.tan(np.pi / 4 + np.radians(d) / 2)))
def imerc(m): return np.degrees(2 * np.arctan(np.exp(np.radians(m))) - np.pi / 2)


def world():
    src = load("map"); (x0, x1), (n, s), W = VIEW["x"], VIEW["lat"], VIEW["w"]
    lat = np.array([a for a, _ in LAT][::-1], float); f = PchipInterpolator(lat, [b for _, b in LAT][::-1]); per = (x1 - x0) / 5.45 / W
    H = int(round((merc(n) - merc(s)) / per)); ys = f(imerc(merc(n) - (np.arange(H) + .5) * per)).astype(np.float32); xs = (x0 + (np.arange(W) + .5) * (x1 - x0) / W).astype(np.float32)
    clean = cv2.bilateralFilter(src, 5, 14, 2)  # 先去掉原圖的壓縮格紋，再放大、加回細節
    a = cv2.remap(clean, *np.meshgrid(xs, ys), cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.addWeighted(a, 1.55, cv2.GaussianBlur(a, (0, 0), 1.6), -.55, 0)
    a = cv2.LUT(a, np.clip(255 * (np.arange(256) / 255) ** .86 * 1.06, 0, 255).astype(np.uint8))  # 稍微提亮，暗色介面上才看得清楚陸地
    save(a, "map", 58)
    # 海岸線：認出海的顏色，把陸地的邊描成向量
    g = src.astype(int); sea = np.median(g[SEA[1]:SEA[3], SEA[0]:SEA[2]].reshape(-1, 3), 0); d = np.abs(g - sea).max(2)
    water = cv2.morphologyEx((d < 15).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); cnt, lb, st, _ = cv2.connectedComponentsWithStats(water, connectivity=4)
    keep = np.zeros(cnt, bool); big = 1 + st[1:, 4].argmax(); keep[big] = True
    for x, y in ((1085, 245), (1172, 262), (1130, 355), (1180, 340), (470, 150)): keep[lb[y, x]] = lb[y, x] > 0  # 黑海、裏海、紅海、波斯灣、哈德遜灣
    land = 255 - cv2.GaussianBlur((keep[lb] & (lb > 0)).astype(np.uint8) * 255, (0, 0), .8); up = cv2.resize(land, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    cs, _ = cv2.findContours((up > 127).astype(np.uint8), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); U = VIEW["unit"]; inv = PchipInterpolator(ys.astype(float), np.arange(H) * U / W); path = ""
    for c in cs:
        if cv2.contourArea(c) < 120: continue
        p = cv2.approxPolyDP(c, 1.1, True)[:, 0].astype(float) / 3; X = (p[:, 0] - x0) * U / (x1 - x0); Y = inv(np.clip(p[:, 1], ys[0], ys[-1])); q = np.round(np.c_[X, Y] * 2).astype(int); last = q[0]; path += "M%d %d" % tuple(last)
        for t in q[1:]:
            if (t != last).any(): path += "l%d %d" % tuple(t - last); last = t
        path += "z"
    h = round(H * U / W); svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {U} {h}"><path transform="scale(.5)" d="{path.replace(" -", "-")}" fill="none" stroke="#e9c98a" stroke-opacity=".5" stroke-width="1.3" stroke-linejoin="round"/></svg>'
    (OUT / "coast.svg").write_text(svg); print(f"coast.svg       {U}x{h} {len(svg) / 1024:7.1f} KB")


# ── 洋紅底去背：照距離算透明度，再把邊上的洋紅拿掉 ──
K = np.array([255, 0, 255], np.float32)
def key(a, lo=96, hi=190, glass=False, one=False):
    a = a.astype(np.float32); bl = cv2.GaussianBlur(a, (3, 3), 0); d = np.sqrt(((bl - K) ** 2).sum(2))
    n, lb = cv2.connectedComponents((d < hi).astype(np.uint8), connectivity=8); hit = np.unique(lb[d < lo]); zone = np.isin(lb, hit[hit > 0])
    al = np.ones(d.shape, np.float32); al[zone] = np.clip((d[zone] - lo) / (hi - lo), 0, 1)
    mg = np.minimum(bl[..., 0], bl[..., 2]) - bl[..., 1]
    near = cv2.dilate((al < .5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    al[near & (mg > 60)] = 0  # 邊上還偏洋紅的像素直接拿掉
    fa = np.maximum(al, 1e-3)[..., None]; F = np.clip((a - (1 - fa) * K) / fa, 0, 255)
    ex = np.maximum(0, np.minimum(F[..., 0], F[..., 2]) - F[..., 1]); w = np.ones_like(ex) if glass else near.astype(np.float32); F[..., 0] -= ex * w * .85; F[..., 2] -= ex * w * .95
    out = np.dstack([np.clip(F, 0, 255), al * 255]).round().astype(np.uint8); out[al < .03] = 0
    n, lb, st, _ = cv2.connectedComponentsWithStats((out[..., 3] > 30).astype(np.uint8), connectivity=8)  # 零星的小點
    for j in range(1, n):
        if st[j][4] < 40 or (one and st[j][4] < st[1:, 4].max()): out[lb == j] = 0  # one：只留最大的一塊（隔壁格子越過格線的邊不要）
    ys, xs = np.where(out[..., 3] > 30); return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def grid(k, cols, rows, i, **kw):
    a = load(k); h, w = a.shape[:2]; c, r = i % cols, i // cols
    return key(a[round(r * h / rows):round((r + 1) * h / rows), round(c * w / cols):round((c + 1) * w / cols)], **kw)


def pieces():
    for i, (n, w) in enumerate(PIECES):
        a = grid("pieces", 4, 3, i, glass=n[0] == "v", one=True)
        if n == "q-K": a[..., :3] = np.clip(a[..., :3].astype(np.float32) * 1.25 + 34, 0, 255)  # 黑色方塊放在深色地圖上，要亮一點才看得出來
        if n != "pawn": save(a, n, 84, w=w); continue
        g = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV)[..., 2].astype(np.float32) / 255; sat = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV)[..., 1].astype(np.float32) / 255
        for role, hx in PAWN.items():
            c = np.array([int(hx[j:j + 2], 16) for j in (1, 3, 5)], np.float32); gl = np.clip((.72 - sat) / .72, 0, 1)[..., None] * (g[..., None] > .8)  # 保留原圖的明暗和反光
            t = c * np.clip(g[..., None] * 1.04, 0, 1) ** 1.25; o = a.copy(); o[..., :3] = np.clip(t * (1 - gl) + 255 * gl, 0, 255); save(o, "pawn-" + role, 86, w=w)


def events():
    a = load("events"); w, h = 512, 512
    for i, n in enumerate(EVENTS): save(a[(i // 3) * h + 6:(i // 3 + 1) * h - 6, (i % 3) * w + 6:(i % 3 + 1) * w - 6], "e-" + n, 74, w=380)


def frames():
    for i, n in enumerate(FRAMES): save(grid("frames", 4, 2, i), n, 80, w=236)


def buttons():
    for i, (n, w) in enumerate(BUTTONS): save(grid("buttons", 3, 3, i), n, 84, w=w)


def bust(a, box, at, name, top):  # c-／f 圓形頭像、b-／h 半身像（保留原本的背景）
    x0, y0, x1, y1 = box; cx, cy, s = at; r = s // 2; cx, cy = int(np.clip(cx, x0 + r, x1 - r)), int(np.clip(cy, y0 + r, y1 - r))
    save(a[cy - r:cy + r, cx - r:cx + r], name[0], 78, w=216, h=216); w = x1 - x0; hh = min(y1 - y0 - top, round(w * 1.24)); save(a[y0 + top:y0 + top + hh, x0:x1], name[1], 72, w=460)


for k in ("roles1", "roles2"):
    if k in args:
        A = load(k)
        for n, box, at, top in ROLES[k]: bust(A, box, at, ("c-" + n, "b-" + n), top)
for j, k in enumerate(("faces1", "faces2")):
    if k in args:
        A = load(k)
        for i, (box, at) in enumerate(FACES[k]): bust(A, box, at, (f"f{j * 4 + i}", f"h{j * 4 + i}"), 0)
if "map" in args: world()
if "pieces" in args: pieces()
if "events" in args: events()
if "frames" in args: frames()
if "buttons" in args: buttons()
if "bg-desk" in args: save(load("bg-desk"), "bg-desk", 66, w=1600)
if "bg-phone" in args: save(load("bg-phone"), "bg-phone", 64, w=860)
print(f"共 {sum(f.stat().st_size for f in OUT.iterdir()) / 1024:.0f} KB")
