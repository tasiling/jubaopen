"""霧港宅邸的插圖：從美術包的原始大圖裁切、去背、壓縮成 src/mystery/img/ 裡的 webp。
用法：python3 tools/mystery_art.py 美術包資料夾 [--preview 預覽資料夾]
美術包裡可以有（缺的檔案就跳過，只處理有的）：
  霧港宅邸、夜行列車：05_宅邸人物.png、06_列車人物.png（2×2，藍灰底）、07_宅邸房間與列車車廂.png（3×3）、08_八件物件.png（4×2，洋紅底）、09_宅邸與夜行列車背景.png（上下兩張）
  郵輪謎案、靜僻孤島：10_孤島人物.png（2×2，藍灰底：律師、女畫家、燈塔看守人、管家）、11_退役上校.png（單人，藍灰底）、
    12_郵輪與孤島場所.png（4×3：船首甲板、宴會廳、牌室、船尾甲板／散步甲板、山莊、碼頭、燈塔／海蝕洞、舊禮拜堂、郵輪外觀、孤島外觀）、
    13_九件物件.png（3×3，洋紅底：望遠鏡、香檳瓶、六分儀／撲克牌、油燈、船槳／漂流瓶、古地圖、銅鑰匙）、14_郵輪與孤島背景.png（上下兩張）、15_郵輪人物.png（2×2，藍灰底：船長、富孀、魔術師、茶商）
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

def key_flat(rgb, bg, hard, soft, hole_min=400, mesh=None):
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
    if mesh:  # 網紗之類鏤空很細的地方（x0, y0, x1, y1）：網眼裡透出的底色不和邊緣相連，範圍內接近底色的一律去掉
        x0, y0, x1, y1 = mesh; box = np.zeros_like(outside); box[y0:y1, x0:x1] = True
        outside = outside | (box & (d < soft))
    alpha = np.where(outside, np.clip((d - hard) / (soft - hard), 0, 1), 1.0)
    # 底色圍住、但沒碰到邊緣的小洞（例如手臂和身體之間）：夠大、夠接近底色才挖掉
    holes = ((d < hard) & ~outside).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(holes, 8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > hole_min: alpha[lab == i] = 0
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
def has(name): return (SRC / name).exists()
for sheet, ids in (("05_宅邸人物.png", ("A", "B", "C", "D")), ("06_列車人物.png", ("P1", "P2", "P3", "P4"))):
    if not has(sheet): continue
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
s = load("07_宅邸房間與列車車廂.png") if has("07_宅邸房間與列車車廂.png") else None
for i, rid in enumerate(ROOMS if s is not None else []):
    x0, y0 = (4, 515, 1027)[i % 3], (4, 344, 684)[i // 3]
    save(resize(s[y0:y0 + 334, x0:x0 + 505].copy(), 360), "room-" + rid, 64)

# 物件：4×2，洋紅底
def object_icon(cell, oid, hole_min=400):
    rgba = key_flat(cell, (249, 3, 249), 90, 170, hole_min)
    t = trim(rgba, 4); side = max(t.shape[:2]); sq = np.zeros((side, side, 4), np.uint8)
    sq[(side - t.shape[0]) // 2:(side - t.shape[0]) // 2 + t.shape[0], (side - t.shape[1]) // 2:(side - t.shape[1]) // 2 + t.shape[1]] = t
    save(cv2.resize(sq, (192, 192), interpolation=cv2.INTER_AREA), "obj-" + oid, 78, True)
OBJS = ["O1", "O2", "O3", "O4", "Q1", "Q2", "Q3", "Q4"]  # 羅盤、燭台、紙鎮、手杖／懷錶、雨傘、圍巾、鋼筆
s = load("08_八件物件.png") if has("08_八件物件.png") else None
for i, oid in enumerate(OBJS if s is not None else []):
    x0, y0 = (2, 446, 890, 1333)[i % 4], (3, 446)[i // 4]
    object_icon(s[y0:y0 + 438, x0:x0 + 438], oid)

# 背景：上面宅邸、下面夜行列車
s = load("09_宅邸與夜行列車背景.png") if has("09_宅邸與夜行列車背景.png") else None
for name, (y0, y1) in (("manor", (0, 469)), ("train", (472, 941))) if s is not None else ():
    save(resize(s[y0:y1].copy(), 1400), "bg-" + name, 58)

# ── 郵輪謎案、靜僻孤島 ──
MESH = {"K2": (300, 30, 400, 230)}  # 富孀帽子的網紗（格子裡的範圍）
def person(cell, pid, head):
    """一格人物：藍灰底去背，存大圖和方形小頭像（head＝格子裡的 x、y、邊長）"""
    bg = np.median(np.concatenate([cell[2:10].reshape(-1, 3), cell[:, 2:6].reshape(-1, 3)]), axis=0)
    rgba = key_flat(cell, bg, 26, 52, mesh=MESH.get(pid))
    hx, hy, hs = head
    save(resize(rgba[hy:hy + hs, hx:hx + hs], 160), "who-" + pid + "-s", 80, True)
    save(resize(trim(rgba), 400), "who-" + pid, 74, True)
HEAD2 = {  # 同上：小頭像在格子裡的範圍
    "K1": (130, 40, 300), "K2": (110, 30, 300), "K3": (100, 0, 300), "K4": (80, 5, 300),
    "N1": (150, 40, 300), "N2": (180, 20, 300), "N3": (80, 45, 300), "N4": (75, 5, 300), "N5": (190, 0, 600),
}
for sheet, ids in (("15_郵輪人物.png", ("K1", "K2", "K3", "K4")), ("10_孤島人物.png", ("N1", "N2", "N3", "N4"))):
    if not has(sheet): continue
    s = load(sheet)
    for i, pid in enumerate(ids):
        x0, y0 = (0, 512)[i % 2], (0, 768)[i // 2]
        person(s[y0:y0 + 768, x0:x0 + 512], pid, HEAD2[pid])
if has("11_退役上校.png"): person(load("11_退役上校.png"), "N5", HEAD2["N5"])

# 場所：4×3，每格約 442×294，格線在 x＝443、886、1330，y＝295、591；最後兩格（郵輪、孤島外觀）是開房選場景用的小圖
PLACES = ["C1", "C2", "C3", "C4", "C5", "I1", "I2", "I3", "I4", "I5"]
s = load("12_郵輪與孤島場所.png") if has("12_郵輪與孤島場所.png") else None
for i, rid in enumerate((PLACES + ["scene-cruise", "scene-island"]) if s is not None else []):  # 最後兩格是場景小圖，用在開房選場景
    x0, y0 = (1, 444, 888, 1331)[i % 4], (1, 296, 592)[i // 4]
    save(resize(s[y0 + 1:y0 + 293, x0:x0 + 442].copy(), 360), rid if rid.startswith("scene-") else "room-" + rid, 64)

OBJS2 = ["V1", "V2", "V3", "V4", "Y1", "Y2", "Y3", "Y4", "Y5"]  # 望遠鏡、香檳瓶、六分儀／撲克牌、油燈、船槳／漂流瓶、古地圖、銅鑰匙
s = load("13_九件物件.png") if has("13_九件物件.png") else None
for i, oid in enumerate(OBJS2 if s is not None else []):
    x0, y0 = (i % 3) * 418, (i // 3) * 418
    object_icon(s[y0 + 3:y0 + 415, x0 + 3:x0 + 415], oid, 0)  # 洋紅不會是物件本身的顏色：鏤空處（油燈、六分儀、鑰匙）再小也挖掉

s = load("14_郵輪與孤島背景.png") if has("14_郵輪與孤島背景.png") else None
for name, (y0, y1) in (("cruise", (0, 468)), ("island", (472, 941))) if s is not None else ():
    save(resize(s[y0:y1].copy(), 1400), "bg-" + name, 58)
