"""柯爾特快車的插圖：從 28 張美術圖切圖、去背、壓縮到 src/heist/img/。
用法：python3 tools/heist_art.py 美術包資料夾 [--only 02,03] [--sheet 總覽.jpg]
  美術包的檔名開頭是兩位數編號（01～28），順序見下面的表；--only 只重做指定編號的圖。
輸出：full-<盜匪> 全身站姿（選盜匪、結果畫面用）；<盜匪>-<姿勢> 去背的動作圖（盜匪 owl、dandy、swallow、iron、mane、prof；姿勢 run、climb、rob、shoot、punch、call、hit、punched、miss）；
      law-walk、law-kick、law-shoot 警長；p-<盜匪>、p-law、p-anon 半身肖像；bg-coach、bg-roof、bg-cab、bg-engroof 場景（要另外給 --scenes 場景底圖資料夾）；
      i- 物件；a- 行動卡插圖；fx- 漫畫效果框；back 卡背；封面另外存到 src/hall/covers/heist(.webp|-s.webp)；玩家頭像另外存到 src/heist/av/（不會放上網站）。
去背：白底的圖把接近純白（三色都 ≥ 244）、面積 120 以上的區塊全部變透明（含梯子、手臂圍起來的空隙）；人物身上的白是米色，不受影響。
      一張圖上有幾個人物是照外形自動分開的：大塊是人物，旁邊飛起來的帽子、動作線歸給最近的人物。
需要 opencv-python、numpy、Pillow。"""
import argparse, pathlib, sys
import cv2, numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "heist" / "img"
WHO = ["owl", "dandy", "swallow", "iron", "mane", "prof"]
ACT = ["run", "climb", "rob", "shoot", "punch", "call"]      # 行動圖：3 欄 2 列
REACT = ["hit", "punched", "miss"]                            # 反應圖：3 欄 1 列
SPRITE_H = 340   # 動作圖最高幾像素（原圖一格約 500）

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("src"); ap.add_argument("--only", default=""); ap.add_argument("--sheet"); ap.add_argument("--scenes", help="場景底圖的資料夾（01_Coach、02_Roof、03_Cab、04_Boiler）")
args = ap.parse_args()
SRC = pathlib.Path(args.src); ONLY = [x for x in args.only.split(",") if x]
FILES = {f.name[:2]: f for f in sorted(SRC.glob("*.png"))}
OUT.mkdir(parents=True, exist_ok=True)
made = []


def want(n): return n in FILES and (not ONLY or n in ONLY)
def load(n): return cv2.imread(str(FILES[n]), cv2.IMREAD_COLOR)


SKIP = {"fx-puff", "fx-stars", "p-law", "p-anon", "law-kick"}  # 畫面沒用到的不輸出（玩家進遊戲時整個資料夾都會先載入，多一張就多等一下）


def save(name, im, w=None, h=None, q=76):
    """im 是 BGR 或 BGRA；w、h 是輸出的最大寬、高（只縮不放）"""
    if name in SKIP: return
    ih, iw = im.shape[:2]; s = min(1.0, (w / iw) if w else 1.0, (h / ih) if h else 1.0)
    if s < 1: im = cv2.resize(im, (max(1, round(iw * s)), max(1, round(ih * s))), interpolation=cv2.INTER_AREA)
    mode = cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGB
    Image.fromarray(cv2.cvtColor(im, mode)).save(OUT / (name + ".webp"), quality=q, method=4)
    made.append(name)


def alpha(im):
    """白底去背，回傳 BGRA"""
    near = (im.min(axis=2) >= 244).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
    bg = np.isin(lab, [i for i in range(1, n) if st[i, 4] >= 120])
    a = np.where(bg, 0, 255).astype(np.uint8)
    a = cv2.erode(a, np.ones((3, 3), np.uint8))          # 收掉一圈白邊
    a = cv2.GaussianBlur(a, (0, 0), 0.7)
    return np.dstack([im, a])


def trim(rgba, pad=4):
    ys, xs = np.where(rgba[:, :, 3] > 16)
    if not len(xs): return rgba
    x0, x1, y0, y1 = max(0, xs.min() - pad), xs.max() + pad + 1, max(0, ys.min() - pad), ys.max() + pad + 1
    return rgba[y0:y1, x0:x1]


def figures(rgba, n, rows=1):
    """把一張圖上的 n 個人物分開：回傳 n 張 BGRA，順序是由上到下、由左到右"""
    fg = (rgba[:, :, 3] > 16).astype(np.uint8)
    k, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate(fg, np.ones((7, 7), np.uint8)), connectivity=8)
    comps = sorted(range(1, k), key=lambda i: -st[i, 4])
    core, rest = comps[:n], comps[n:]
    if len(core) < n or st[core[-1], 4] < st[core[0], 4] * 0.12:
        sys.exit("人物分不開：預期 %d 個，請檢查圖上的人物有沒有互相碰到" % n)
    H = rgba.shape[0]
    core.sort(key=lambda i: (int(cen[i][1] * rows / H), cen[i][0]))
    own = {i: [i] for i in core}

    def gap(a, b):  # 兩個外框之間的距離
        ax, ay, aw, ah = st[a, :4]; bx, by, bw, bh = st[b, :4]
        dx = max(0, max(ax, bx) - min(ax + aw, bx + bw)); dy = max(0, max(ay, by) - min(ay + ah, by + bh))
        return (dx * dx + dy * dy) ** 0.5
    for r in rest:
        if st[r, 4] < 30: continue
        own[min(core, key=lambda c: gap(r, c))].append(r)
    out = []
    for c in core:
        m = np.isin(lab, own[c]); one = rgba.copy(); one[:, :, 3] = np.where(m, one[:, :, 3], 0)
        out.append(trim(one))
    return out


def cells(rgba, cols, rows):
    """照格子分：每一塊歸給中心點所在的那一格（線條、星星這種本來就分散的圖用這個）"""
    fg = (rgba[:, :, 3] > 16).astype(np.uint8); k, lab, st, cen = cv2.connectedComponentsWithStats(fg, connectivity=8)
    H, W = fg.shape; where = {}
    for i in range(1, k):
        if st[i, 4] >= 12: where.setdefault((min(rows - 1, int(cen[i][1] * rows / H)), min(cols - 1, int(cen[i][0] * cols / W))), []).append(i)
    out = []
    for key in sorted(where):
        big = max(where[key], key=lambda i: st[i, 4]); bx, by, bw, bh = st[big, :4]; total = sum(st[i, 4] for i in where[key])

        def far(i):  # 離最大那一塊很遠的小碎片，是隔壁格子掉過來的
            x, y, w, h = st[i, :4]; dx = max(0, max(x, bx) - min(x + w, bx + bw)); dy = max(0, max(y, by) - min(y + h, by + bh))
            return st[i, 4] < total * 0.02 and (dx * dx + dy * dy) ** 0.5 > 30
        where[key] = [i for i in where[key] if not far(i)]
        one = rgba.copy(); one[:, :, 3] = np.where(np.isin(lab, where[key]), one[:, :, 3], 0); out.append(trim(one))
    return out


def grid(im, cols, rows, inset=5):
    h, w = im.shape[:2]; cw, ch = w / cols, h / rows
    return [im[round(r * ch) + inset:round((r + 1) * ch) - inset, round(c * cw) + inset:round((c + 1) * cw) - inset] for r in range(rows) for c in range(cols)]


def picture(im, inset=7):
    """場景圖：去掉四周和下方的紙邊，只留圖畫本身（紙邊整列顏色幾乎一樣，圖畫的明暗變化大）"""
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    h, w = g.shape  # 只看中間六成，圖卡的外緣才不會被算成明暗變化

    def run(v):  # 最長的連續一段
        best, a = (0, 0), None
        for i, t in enumerate(list(v) + [False]):
            if t and a is None: a = i
            if not t and a is not None:
                if i - a > best[1] - best[0]: best = (a, i)
                a = None
        return best
    r0, r1 = run(g[:, w // 5:w * 4 // 5].std(axis=1) > 26)
    cols = np.where(g[r0 + (r1 - r0) // 5:r1 - (r1 - r0) // 5].std(axis=0) > 36)[0]; c0, c1 = cols.min(), cols.max()  # 圖裡會有整條同色的柱子，左右只取最外側
    return im[r0 + inset:r1 - inset, c0 + inset:c1 - inset]


# ── 六位盜匪：每位兩張（行動、反應）──
for i, who in enumerate(WHO):
    a, r = "%02d" % (2 + i * 2), "%02d" % (3 + i * 2)
    if want(a):
        for pose, fig in zip(ACT, figures(alpha(load(a)), 6, rows=2)): save(who + "-" + pose, fig, h=SPRITE_H, q=60)
    if want(r):
        for pose, fig in zip(REACT, figures(alpha(load(r)), 3)): save(who + "-" + pose, fig, h=SPRITE_H, q=60)
if want("01"):  # 定裝圖：六位站姿互相碰在一起，從每兩位之間人物最少的那一直行切開
    L = alpha(load("01")); lw = L.shape[1]; col = (L[:, :, 3] > 16).sum(axis=0); cuts = [0]
    for k in range(1, 6): c = round(lw * k / 6); cuts.append(c - 45 + int(np.argmin(col[c - 45:c + 45])))
    cuts.append(lw)
    for who, x0, x1 in zip(WHO, cuts, cuts[1:]):
        one = L[:, x0:x1].copy(); k, lab, st, _ = cv2.connectedComponentsWithStats((one[:, :, 3] > 16).astype(np.uint8), connectivity=8); big = max(range(1, k), key=lambda i: st[i, 4])
        for i in range(1, k):  # 切線上被切進來的隔壁人物的一小塊（衣角、槍管）拿掉
            if i != big and (st[i, 0] <= 8 or st[i, 0] + st[i, 2] >= one.shape[1] - 8) and st[i, 4] < st[big, 4] * 0.25: one[:, :, 3][lab == i] = 0
        save("full-" + who, trim(one), h=460, q=74)
if want("14"):
    for pose, fig in zip(["walk", "kick", "shoot"], figures(alpha(load("14")), 3)): save("law-" + pose, fig, h=SPRITE_H, q=60)
if want("15"):
    for name, cell in zip(["p-" + w for w in WHO] + ["p-law", "p-anon"], grid(load("15"), 4, 2)): save(name, cell, w=200)
# 場景底圖：正側面的舞台式底圖（地面線在圖高 86% 左右，人物站在線上）。美術包裡 16～19 那四張有透視的風景圖和側面人物搭不起來，已經不用
if args.scenes:
    for f, name in (("01_Coach", "bg-coach"), ("02_Roof", "bg-roof"), ("03_Cab", "bg-cab"), ("04_Boiler", "bg-engroof")):
        hit = sorted(pathlib.Path(args.scenes).glob(f + "*"))
        if not hit: print("  找不到", f); continue
        im = cv2.imread(str(hit[0]), cv2.IMREAD_COLOR); h, w = im.shape[:2]; m = round(w * .012)  # 四邊各裁掉 1.2%：紙邊和圓角
        save(name, im[m:h - m, m:w - m], w=840, q=56)
# 編號 20～22 的火車側視圖沒有用到：火車現場改用介面美術包裡看得到內部的車廂（tools/heist_ui.py 的 u-car-*）
if want("23"):
    for name, fig in zip(["i-purse", "i-gem", "i-case", "i-bullet", "i-star", "i-medal"], figures(alpha(load("23")), 6, rows=2)): save(name, fig, w=128)
if want("24"):
    for name, cell in zip(["a-move", "a-floor", "a-rob", "a-shoot", "a-punch", "a-law"], grid(load("24"), 3, 2, inset=10)): save(name, cell, w=240)
if want("25"): save("back", load("25"), w=280, q=72)
if want("26"):
    for name, fig in zip(["fx-burst", "fx-puff", "fx-talk", "fx-speed", "fx-dust", "fx-stars"], cells(alpha(load("26")), 3, 2)): save(name, fig, w=360, q=72)
if want("27"):  # 主介面的封面（和其他遊戲一樣不放字）：大圖給「現在要玩」，小圖給遊戲櫃的卡片
    from PIL import Image
    cv = load("27"); H, W = cv.shape[:2]; cw = int(W * .953); ch = cw * 2 // 3; x0 = (W - cw) // 2; pic = Image.fromarray(cv2.cvtColor(cv[H - ch:H, x0:x0 + cw], cv2.COLOR_BGR2RGB))
    for name, size in (("heist", (750, 500)), ("heist-s", (456, 304))): pic.resize(size, Image.LANCZOS).save(ROOT / "src" / "hall" / "covers" / (name + ".webp"), quality=80, method=4); print("  封面", name, size)
if want("28"):
    for j, cell in enumerate(grid(load("28"), 4, 2, inset=7)): (ROOT / "src" / "heist" / "av").mkdir(exist_ok=True); Image.fromarray(cv2.cvtColor(cv2.resize(cell, (240, 240), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)).save(ROOT / "src" / "heist" / "av" / ("av-%d.webp" % j), quality=86, method=4)  # 頭像的原圖不放進 img/（遊戲裡用不到），tools/hall_av.py 從這裡做成主介面的頭像

size = sum(f.stat().st_size for f in OUT.glob("*.webp"))
print("做好 %d 張，資料夾共 %d 張、%.2f MB" % (len(made), len(list(OUT.glob("*.webp"))), size / 1e6))

if args.sheet:  # 總覽：去背的圖放在深色格子上，檢查邊緣
    names = sorted(f.stem for f in OUT.glob("*.webp")); cell = 220; cols = 10; rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (58, 66, 92))
    for j, nm in enumerate(names):
        im = Image.open(OUT / (nm + ".webp")).convert("RGBA"); im.thumbnail((cell - 12, cell - 12))
        sheet.paste(im, ((j % cols) * cell + (cell - im.width) // 2, (j // cols) * cell + (cell - im.height) // 2), im)
    sheet.save(args.sheet, quality=88)
