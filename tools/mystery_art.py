"""霧港宅邸的插圖：從美術包的原始大圖裁切、去背、壓縮成 src/mystery/img/ 裡的 webp。
用法：python3 tools/mystery_art.py 美術包資料夾 [--preview 預覽資料夾]
美術包裡要有：05_宅邸人物.png、06_列車人物.png（2×2，藍灰底）、07_宅邸房間與列車車廂.png（3×3）、08_八件物件.png（4×2，洋紅底）、09_宅邸與夜行列車背景.png（上下兩張）
檔名只用人物、房間、物件的代號（和推理案件引擎的世界包一致），和案件答案無關。換圖時同檔名覆蓋即可"""
import sys, pathlib, argparse
import numpy as np, cv2
from PIL import Image

ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("--preview", default=""); a = ap.parse_args()
SRC = pathlib.Path(a.src); OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "mystery" / "img"; OUT.mkdir(parents=True, exist_ok=True)
PRE = pathlib.Path(a.preview) if a.preview else None
if PRE: PRE.mkdir(parents=True, exist_ok=True)

def load(name): return np.asarray(Image.open(SRC / name).convert("RGB"))
def save(img, name, q, alpha=False):
    im = Image.fromarray(img, "RGBA" if alpha else "RGB")
    p = OUT / (name + ".webp"); im.save(p, "WEBP", quality=q, method=6, alpha_quality=80 if alpha else 100)
    print(f"{p.name:16} {im.size[0]}x{im.size[1]} {p.stat().st_size // 1024} KB")
    if PRE and alpha:  # 去背檢查用：放在暗色和亮色底上
        for nm, col in (("d", (24, 26, 30)), ("l", (240, 228, 205))):
            bg = Image.new("RGBA", im.size, col + (255,)); bg.alpha_composite(im); bg.convert("RGB").save(PRE / f"{name}-{nm}.png")

def key_flat(rgb, bg, hard, soft):
    """平塗底色去背：只去掉和邊緣相連、顏色接近底色的部分；人物身上的同色不會被挖掉。邊緣留一段漸層，再去掉底色的色偏"""
    d = np.sqrt(((rgb.astype(np.float32) - np.array(bg, np.float32)) ** 2).sum(axis=2))
    near = (d < soft).astype(np.uint8)
    h, w = near.shape; mask = np.zeros((h + 2, w + 2), np.uint8); reach = near.copy()
    for x in range(w):
        for y in (0, h - 1):
            if reach[y, x] == 1: cv2.floodFill(reach, mask, (x, y), 2)
    for y in range(h):
        for x in (0, w - 1):
            if reach[y, x] == 1: cv2.floodFill(reach, mask, (x, y), 2)
    outside = reach == 2
    alpha = np.where(outside, np.clip((d - hard) / (soft - hard), 0, 1), 1.0)
    # 底色圍住、但沒碰到邊緣的小洞（例如手臂和身體之間）：夠大、夠接近底色才挖掉
    holes = ((d < hard) & ~outside).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(holes, 8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 400: alpha[lab == i] = 0
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (3, 3), 0) * (alpha > 0)
    # 去色偏：半透明的邊緣把底色減掉
    a3 = np.clip(alpha, 1e-3, 1)[..., None]
    fg = (rgb.astype(np.float32) - (1 - a3) * np.array(bg, np.float32)) / a3
    fg = np.where(alpha[..., None] > 0.98, rgb.astype(np.float32), np.clip(fg, 0, 255))
    return np.dstack([fg.astype(np.uint8), (alpha * 255).astype(np.uint8)])

def trim(rgba, pad=2):
    ys, xs = np.where(rgba[..., 3] > 8)
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + 1 + pad), max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + 1 + pad)
    return rgba[y0:y1, x0:x1]
def resize(img, w):
    h = round(img.shape[0] * w / img.shape[1]); return cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)

# 人物：2×2，每格約 508×762。全身照（胸像）給大圖，頭部附近裁一張方形小頭像
HEAD = {  # 小頭像的範圍（在原始格子裡的 x、y、邊長），對準臉；格子寬 507，x＋邊長不能超過
    "A": (100, 40, 300), "B": (140, 10, 300), "C": (130, 20, 300), "D": (150, 110, 300),
    "P1": (130, 80, 300), "P2": (160, 40, 300), "P3": (120, 80, 300), "P4": (150, 20, 300),
}
for sheet, ids in (("05_宅邸人物.png", ("A", "B", "C", "D")), ("06_列車人物.png", ("P1", "P2", "P3", "P4"))):
    s = load(sheet)
    for i, pid in enumerate(ids):
        x0, y0 = (3, 514)[i % 2], (3, 769)[i // 2]
        cell = s[y0:y0 + 762, x0:x0 + 507]
        bg = np.median(np.concatenate([cell[2:10].reshape(-1, 3), cell[:, 2:6].reshape(-1, 3)]), axis=0)
        rgba = key_flat(cell, bg, 26, 52)
        hx, hy, hs = HEAD[pid]
        save(resize(rgba[hy:hy + hs, hx:hx + hs], 160), "who-" + pid + "-s", 80, True)
        save(resize(trim(rgba), 400), "who-" + pid, 74, True)

# 房間與車廂：3×3，順序和美術包一致
ROOMS = ["L", "H", "S", "G", "T1", "T2", "T3", "T4", "T5"]
s = load("07_宅邸房間與列車車廂.png")
for i, rid in enumerate(ROOMS):
    x0, y0 = (4, 515, 1027)[i % 3], (4, 344, 684)[i // 3]
    save(resize(s[y0:y0 + 334, x0:x0 + 505].copy(), 360), "room-" + rid, 64)

# 物件：4×2，洋紅底
OBJS = ["O1", "O2", "O3", "O4", "Q1", "Q2", "Q3", "Q4"]  # 羅盤、燭台、紙鎮、手杖／懷錶、雨傘、圍巾、鋼筆
s = load("08_八件物件.png")
for i, oid in enumerate(OBJS):
    x0, y0 = (2, 446, 890, 1333)[i % 4], (3, 446)[i // 4]
    cell = s[y0:y0 + 438, x0:x0 + 438]
    rgba = key_flat(cell, (249, 3, 249), 90, 170)
    t = trim(rgba, 4); side = max(t.shape[:2]); sq = np.zeros((side, side, 4), np.uint8)
    sq[(side - t.shape[0]) // 2:(side - t.shape[0]) // 2 + t.shape[0], (side - t.shape[1]) // 2:(side - t.shape[1]) // 2 + t.shape[1]] = t
    save(cv2.resize(sq, (192, 192), interpolation=cv2.INTER_AREA), "obj-" + oid, 78, True)

# 背景：上面宅邸、下面夜行列車
s = load("09_宅邸與夜行列車背景.png")
for name, (y0, y1) in (("manor", (0, 469)), ("train", (472, 941))):
    save(resize(s[y0:y1].copy(), 1400), "bg-" + name, 58)
