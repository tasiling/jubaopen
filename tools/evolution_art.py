"""演化論的插圖：從美術圖切圖、去背、壓縮到 src/evolution/img/。換圖只要改下面的裁切表，或只重跑那一張。
用法：python3 tools/evolution_art.py [--traits1 特性插圖一] [--traits2 特性插圖二] [--icons 物件和圖示] [--frames 卡片外框和牌背]
        [--buttons 按鈕和框] [--bg-desk 電腦版背景] [--bg-phone 手機版背景] [--faces1 玩家人物一] [--faces2 玩家人物二]
  給哪幾張就重做哪幾張，其他檔案不動。物件、外框、按鈕三張是純洋紅底（#FF00FF）。設計圖只當版面參考，不要從上面裁素材。
輸出：t-特性.webp 手牌和卡片用、l-特性.webp 特性說明用；i- 圖示；c- 卡片外框、back 牌背、sp 物種卡外框；b- 按鈕、panel／tag／clock／rail 框；
      f0～f7 圓形頭像、h0～h7 半身像；bg-desk、bg-phone 背景、pond 水源區。
需要 opencv-contrib-python（去掉插圖上的字要用 xphoto）、numpy、Pillow。"""
import argparse, io, pathlib
import cv2, numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "evolution" / "img"

# ═════ 裁切表 ═════（座標都是原圖的像素；原圖尺寸不同時照 SIZE 換算）
SIZE = {"traits1": (1248, 832), "traits2": (1248, 832), "icons": (1248, 832), "frames": (1248, 832), "buttons": (1248, 832), "faces1": (832, 1248), "faces2": (832, 1248), "bg-phone": (832, 1248), "bg-desk": (1344, 756)}
# 特性插圖：每欄、每列的範圍，順序和 src/evolution.js 的 EV_TRAITS 一樣；box 是圖上寫著名稱的那個角（要去掉的字）
TRAITS = {
    "traits1": dict(cols=[(12, 306), (321, 616), (631, 927), (942, 1235)], rows=[(12, 272), (285, 546), (560, 820)], box="top",
                    names="carnivore ambush pack shell climbing burrowing camo herding sentinel mimic tail venom".split()),
    "traits2": dict(cols=[(3, 308), (317, 619), (629, 931), (941, 1245)], rows=[(2, 412), (420, 830)], box="bottom",
                    names="foraging longneck fat cooperation omnivore intelligence fertile hardy".split()),
}
# 手牌和卡片用的小圖（寬高比 1.14）：在那一格裡從多高的地方開始取，0 是最上面、1 是最下面；沒寫的置中
TOP = dict(foraging=.62, longneck=.2, fat=.3, cooperation=.62, omnivore=.42, intelligence=.55, fertile=.72, hardy=.92)
# 去掉字之後還不自然的地方，再補一次（那一格裡的 x0, x1, y0, y1）
AGAIN = dict(burrowing=(3, 45, 3, 51))
# 圖示：名稱、範圍（x, y, 寬, 高）、輸出寬度
ICONS = [("plant", (64, 51, 187, 165), 110), ("meat", (369, 51, 197, 165), 110), ("fat", (727, 81, 106, 108), 72), ("bs", (1009, 51, 165, 164), 84),
         ("pop", (83, 334, 145, 154), 84), ("atk", (392, 328, 152, 167), 84), ("def", (707, 328, 145, 167), 84), ("eat", (1015, 335, 153, 153), 84),
         ("grow", (74, 610, 164, 154), 84), ("pool", (340, 606, 254, 164), 220), ("egg", (691, 603, 177, 165), 110), ("first", (1005, 611, 173, 151), 90)]
# 卡片外框、牌背（中間挖空，九宮格）
FRAMES = [("c-atk", (78, 37, 259, 343)), ("c-def", (495, 36, 258, 344)), ("c-eat", (910, 36, 260, 344)), ("c-grow", (78, 452, 259, 344)), ("back", (495, 453, 258, 343))]
SPECIES = (868, 494, 344, 260)  # 物種卡外框：只留最外圈的木框和青苔，裡面的格子由程式排（手機放不下原圖的格子）
RING = (12, 20, 15, 20)  # 木框的上、右、下、左寬度
# 按鈕和框（九宮格）：名稱、範圍、輸出寬度
BUTTONS = [("b-go", (36, 78, 344, 128), 300), ("b-on", (452, 78, 344, 128), 300), ("b-off", (868, 78, 344, 128), 300), ("b-sub", (36, 354, 344, 124), 300), ("b-hunt", (450, 353, 348, 128), 300),
           ("panel", (866, 312, 348, 213), 348), ("tag", (72, 640, 274, 76), 260), ("clock", (476, 636, 296, 84), 280), ("rail", (864, 642, 352, 71), 340)]
# 玩家人物：四格的範圍，和每一格裡圓形頭像的中心、邊長
FACES = {
    "faces1": dict(cols=[(0, 411), (421, 831)], rows=[(0, 619), (629, 1247)], at=[(207, 262, 352), (208, 222, 304), (212, 240, 316), (203, 238, 330)]),
    "faces2": dict(cols=[(12, 408), (423, 820)], rows=[(12, 617), (631, 1236)], at=[(200, 212, 300), (200, 226, 344), (202, 232, 336), (202, 226, 320)]),
}
PHONE = (167, 127, 665, 1121)  # 手機版背景：去掉外圍的白邊
POND = (150, 470, 1194, 742)  # 水源區：從電腦版背景取水池那一段（x0, y0, x1, y1）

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


# ── 特性插圖：把圖上寫的名稱去掉（名稱由程式寫），再切成兩種大小 ──
def fill(c, m):
    lab = cv2.cvtColor(c, cv2.COLOR_RGB2Lab); d = np.zeros_like(c)
    cv2.xphoto.inpaint(lab, (1 - m) * 255, d, cv2.xphoto.INPAINT_SHIFTMAP)
    return np.where(m[..., None] > 0, cv2.cvtColor(d, cv2.COLOR_Lab2RGB), c)


def traits(k):
    T, src = TRAITS[k], load(k)
    for i, n in enumerate(T["names"]):
        (x0, x1), (y0, y1) = T["cols"][i % 4], T["rows"][i // 4]; c = src[y0:y1, x0:x1].copy(); h, w = c.shape[:2]
        m = np.zeros((h, w), np.uint8); box = (slice(0, 56), slice(4, 122)) if T["box"] == "top" else (slice(h - 46, h), slice(4, 76))
        m[box] = c[box].min(2) > 205; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
        cv2.setRNGSeed(1); c = fill(c, cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))))
        if n in AGAIN:
            a = AGAIN[n]; m = np.zeros((h, w), np.uint8); m[a[2]:a[3], a[0]:a[1]] = 1; c = fill(c, m)
        ch = min(h, round(w / 1.14)); cw = min(w, round(ch * 1.14)); t = round((h - ch) * TOP.get(n, .5)); l = (w - cw) // 2
        save(c[t:t + ch, l:l + cw], "t-" + n, 82, w=274, h=240)
        save(c, "l-" + n, 74, w=460)


# ── 洋紅底去背：照距離算透明度，再把邊上的洋紅拿掉 ──
K = np.array([255, 0, 255], np.float32)
def key(a, lo=96, hi=190):
    a = a.astype(np.float32); bl = cv2.GaussianBlur(a, (3, 3), 0); d = np.sqrt(((bl - K) ** 2).sum(2))
    n, lb = cv2.connectedComponents((d < hi).astype(np.uint8), connectivity=8); hit = np.unique(lb[d < lo]); zone = np.isin(lb, hit[hit > 0])
    al = np.ones(d.shape, np.float32); al[zone] = np.clip((d[zone] - lo) / (hi - lo), 0, 1)
    mg = np.minimum(bl[..., 0], bl[..., 2]) - bl[..., 1]
    near = cv2.dilate((al < .5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    al[near & (mg > 60)] = 0  # 邊上還偏洋紅的像素直接拿掉
    fa = np.maximum(al, 1e-3)[..., None]; F = np.clip((a - (1 - fa) * K) / fa, 0, 255)
    ex = np.maximum(0, np.minimum(F[..., 0], F[..., 2]) - F[..., 1]); F[..., 0] -= ex * near * .8; F[..., 2] -= ex * near * .95
    out = np.dstack([np.clip(F, 0, 255), al * 255]).round().astype(np.uint8); out[al < .03] = 0
    n, lb, st, _ = cv2.connectedComponentsWithStats((out[..., 3] > 30).astype(np.uint8), connectivity=8)  # 零星的小點
    for j in range(1, n):
        if st[j][4] < 30: out[lb == j] = 0
    ys, xs = np.where(out[..., 3] > 30); return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def piece(src, box, m=6):
    x, y, w, h = box; return key(src[max(0, y - m):y + h + m, max(0, x - m):x + w + m])


def icons():
    S = load("icons")
    for n, b, w in ICONS:
        save(piece(S, b, 2), "i-" + n, 84, w=w)


def frames():
    S = load("frames")
    for n, b in FRAMES: save(piece(S, b), n, 80)
    a = piece(S, SPECIES); h, w = a.shape[:2]; t, r, bt, l = RING; g = a.astype(int); moss = (g[..., 1] > g[..., 0] + 6) & (g[..., 1] > 60) & (g[..., 1] > g[..., 2] + 20)
    keep = np.zeros((h, w), bool); keep[:t] = keep[h - bt:] = True; keep[:, :l] = keep[:, w - r:] = True
    # 上緣垂下來的青苔留著，格子的綠邊不要
    for x0, x1 in ((30, 110), (238, 312)): keep[t:t + 3, x0:x1] |= moss[t:t + 3, x0:x1]
    edge = a[h - bt, w // 2].copy(); edge[:3] = (58, 32, 20)
    for y in range(t, h - bt):  # 左右內側換成同一段乾淨的邊
        a[y, l - 9:l] = a[92, l - 9:l]; a[y, w - r:w - r + 9] = a[92, w - r:w - r + 9]
    a[~keep] = 0; a[t - 1, l:w - r][~moss[t - 1, l:w - r]] = edge
    save(a, "sp", 82)


def buttons():
    S = load("buttons")
    for n, b, w in BUTTONS: save(piece(S, b), n, 84, w=w)


def faces(k, i0):
    T, src = FACES[k], load(k)
    for i in range(4):
        (x0, x1), (y0, y1) = T["cols"][i % 2], T["rows"][i // 2]; c = src[y0:y1, x0:x1]; h, w = c.shape[:2]; cx, cy, s = T["at"][i]; r = s // 2
        cx, cy = int(np.clip(cx, r, w - r)), int(np.clip(cy, r, h - r)); save(c[cy - r:cy + r, cx - r:cx + r], f"f{i0 + i}", 78, w=216, h=216)
        hh = round(w * 1.1); top = int(np.clip(cy - hh * .46, 0, h - hh)); save(c[top:top + hh, :], f"h{i0 + i}", 72, w=460)


for k in ("traits1", "traits2"):
    if k in args: traits(k)
if "icons" in args: icons()
if "frames" in args: frames()
if "buttons" in args: buttons()
if "faces1" in args: faces("faces1", 0)
if "faces2" in args: faces("faces2", 4)
if "bg-desk" in args:
    a = load("bg-desk"); save(a, "bg-desk", 66, w=1600); save(a[POND[1]:POND[3], POND[0]:POND[2]], "pond", 68, w=1000)
if "bg-phone" in args:
    x0, y0, x1, y1 = PHONE; save(load("bg-phone")[y0:y1, x0:x1], "bg-phone", 64, w=780)
print(f"共 {sum(f.stat().st_size for f in OUT.glob('*.webp')) / 1024:.0f} KB")
