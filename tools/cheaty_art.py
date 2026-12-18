"""詐賭巫師的插圖：把美術包的原始檔切成單張、去背、縮小、壓成 webp，放進 src/cheaty/img/。
用法：python3 tools/cheaty_art.py 美術包資料夾
美術包裡要有：04_鬥士一.png、05_鬥士二.png（四格，淺藍底）、06_鬥士三.png（左右兩格）、07_裁判一.png、08_裁判二.png（四格）、09_法術圖示和物件.png（四欄五列，洋紅底）、10_擂台場景.png
另外補的（有就切，沒有就跳過）：11_玩家一.png、12_玩家二.png（玩家頭像，四格淺藍底）、13_獎盃.png（單張，洋紅底）
換單張圖：同檔名覆蓋 src/cheaty/img/ 裡的檔案就好（鬥士 f-0～f-9 照 tabletop.js 的 CM_FIGHTERS 順序、裁判 j-0～j-7 照 CM_JUDGES、法術 s-代號 照 CM_SPELLS、玩家頭像 p-0～p-7 照座位順序輪流用）"""
import sys, os, pathlib
import numpy as np, cv2
from PIL import Image

SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "cheaty" / "img"; OUT.mkdir(parents=True, exist_ok=True)

# 每張原始檔怎麼切：（檔名, 欄數, 列數, 每一格的名字）
SHEETS = [
    ("04_鬥士一.png", 2, 2, ["f-0", "f-1", "f-2", "f-3"]),  # 史萊姆、哥布林、骷髏兵、幽靈
    ("05_鬥士二.png", 2, 2, ["f-4", "f-5", "f-6", "f-7"]),  # 狼人、石像鬼、半獸人、巨魔
    ("06_鬥士三.png", 2, 1, ["f-8", "f-9"]),  # 獨眼巨人、紅龍
    ("07_裁判一.png", 2, 2, ["j-0", "j-1", "j-2", "j-3"]),  # 慈祥老奶奶、風紀委員長、一般裁判、正直騎士
    ("08_裁判二.png", 2, 2, ["j-4", "j-5", "j-6", "j-7"]),  # 貪財商人、嚴肅學者、修道院長、喝醉的矮人
    ("11_玩家一.png", 2, 2, ["p-0", "p-1", "p-2", "p-3"]),  # 紅髮小巫師、丸子頭小魔女、高帽魔術師、占卜師
    ("12_玩家二.png", 2, 2, ["p-4", "p-5", "p-6", "p-7"]),  # 賭場老千、白鬍子老巫師、貴婦魔女、壯漢巫師
    ("13_獎盃.png", 1, 1, ["t-trophy"]),  # 最後排名的獎盃
    ("09_法術圖示和物件.png", 4, 5, ["s-b0", "s-b2", "s-b3", "s-b4", "s-b5", "s-c2", "s-c3", "s-c4", "s-c5", "s-fb", "s-fc", "s-d1", "s-d2", "s-sg", "s-sd", "s-sw", "o-back", "o-coin", "o-coins", "o-chip"]),
]
# 輸出尺寸（放進這個方框、保持比例）與品質
SIZE = {"f": (340, 340, 80), "j": (260, 260, 80), "p": (220, 220, 80), "t": (300, 300, 80), "s": (128, 128, 82), "o": (128, 128, 82)}


def key(cell):
    """格子邊緣的顏色當底色；和底色相連的區域、以及被黑線圍住但顏色和底色一樣的空洞都去掉；邊緣用顏色差反推半透明，去掉沾到的底色"""
    a = cell.astype(np.float32); h, w = a.shape[:2]
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    d = np.sqrt(((cv2.GaussianBlur(a, (3, 3), 0) - bg) ** 2).sum(2))
    near = (d < 62).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
    bgm = np.zeros((h, w), bool)
    border = set(lb[0]) | set(lb[-1]) | set(lb[:, 0]) | set(lb[:, -1])
    for k in range(1, n):
        if k in border or (st[k, 4] > 60 and np.median(d[lb == k]) < 26): bgm |= lb == k  # 空洞：夠大、而且幾乎就是底色
    keep = (~bgm).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(keep, connectivity=8)
    for k in range(1, n):
        if st[k, 4] < 120: keep[lb == k] = 0  # 底色上的小雜點
    # 半透明：在主體邊緣 2px 內，依和底色的距離決定透明度
    inner = cv2.erode(keep, np.ones((3, 3), np.uint8), iterations=1)
    band = (keep > 0) & (inner == 0)
    al = keep.astype(np.float32)
    soft = np.clip((d - 20) / 110, 0, 1)
    al[band] = soft[band]
    al = cv2.GaussianBlur(al, (3, 3), 0) * (cv2.dilate(keep, np.ones((3, 3), np.uint8)) > 0)
    # 反推前景顏色：P = a·F + (1−a)·B
    A = np.maximum(al, 1e-3)[..., None]
    fg = np.clip((a - (1 - A) * bg) / A, 0, 255)
    fg = np.where(al[..., None] > .98, a, fg)
    return np.dstack([fg, al * 255]).round().astype(np.uint8)


def trim(rgba, pad=4):
    ys, xs = np.where(rgba[..., 3] > 10)
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + pad + 1), max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + pad + 1)
    return rgba[y0:y1, x0:x1]


def save(im, name, q):
    f = OUT / (name + ".webp"); im.save(f, "WEBP", quality=q, alpha_quality=85, method=6)
    print(f"{f.name:14}{im.width}x{im.height}  {os.path.getsize(f) / 1024:5.1f} KB")


for fn, cols, rows, names in SHEETS:
    if not (SRC / fn).exists() and fn[:2] in ("11", "12", "13"): print("沒有", fn, "，跳過"); continue
    src = np.array(Image.open(SRC / fn).convert("RGB"))
    H, W = src.shape[:2]; cw, ch = W / cols, H / rows
    for i, nm in enumerate(names):
        c, r = i % cols, i // cols
        x0, x1, y0, y1 = int(c * cw) + 8, int((c + 1) * cw) - 8, int(r * ch) + 8, int((r + 1) * ch) - 8  # 避開格子之間的白線
        im = Image.fromarray(trim(key(src[y0:y1, x0:x1])), "RGBA")
        bw, bh, q = SIZE[nm[0]]
        k = min(bw / im.width, bh / im.height, 1)
        save(im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), nm, q)

# 擂台場景：不去背，縮成 1600 寬
sc = Image.open(SRC / "10_擂台場景.png").convert("RGB")
save(sc.resize((1600, round(sc.height * 1600 / sc.width)), Image.LANCZOS), "arena", 70)
tot = sum(f.stat().st_size for f in OUT.iterdir())
print(f"合計 {tot / 1024:.0f} KB")
