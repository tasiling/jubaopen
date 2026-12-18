"""情書插圖去背：把原始檔（一張四格，粉紅底或洋紅底）切成單張的透明圖。
用法：python3 tools/letter_cut.py 人物一.png 人物二.png 物件.png 輸出資料夾
人物一：王子、國王、伯爵夫人、公主；人物二：衛兵、神父、男爵、侍女；物件：信封、信紙、蠟封、小盾牌
豪華版：python3 tools/letter_cut.py --premium 人物三 人物四 人物五 小丑信物 粉紅信封 玫瑰四格 輸出資料夾"""
import sys, os
import numpy as np, cv2
from pymatting import estimate_alpha_cf, estimate_foreground_ml

PEOPLE1 = {"prince": (2, 825, 2, 1242), "king": (839, 1662, 2, 1242), "countess": (2, 825, 1255, 2494), "princess": (839, 1662, 1255, 2494)}
PEOPLE2 = {"guard": (28, 819, 28, 1235), "priest": (845, 1636, 28, 1235), "baron": (28, 819, 1261, 2468), "maid": (845, 1636, 1261, 2468)}
THINGS = {"envelope": (3, 1240, 3, 824), "sheet": (1256, 2493, 3, 824), "seal": (3, 1240, 840, 1661), "shield": (1256, 2493, 840, 1661)}

# 身體和手臂、頭髮、提燈之間的空洞：粉紅色衣服和底色太像，不能自動找，逐一標出位置
HOLES = {"prince": [(155, 543), (658, 932), (715, 1160)], "king": [(460, 206), (350, 209), (531, 219), (290, 234)], "countess": [(232, 756), (618, 913), (309, 987)],
         "princess": [(305, 426), (576, 445), (591, 499), (158, 604), (182, 651), (253, 968), (549, 981)], "guard": [(240, 484), (247, 567)], "maid": [(539, 827), (234, 871)]}


def cut(a, tol, hole, hole_area, band=3, seeds=None):
    h, w = a.shape[:2]
    lab = cv2.cvtColor(a.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    edge = np.concatenate([lab[:60].reshape(-1, 3), lab[: h // 2, :12].reshape(-1, 3), lab[: h // 2, -12:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    d = np.sqrt(((cv2.GaussianBlur(lab, (3, 3), 0) - bg) ** 2).sum(2))
    near = (d < tol).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
    outer = np.zeros((h, w), bool)
    for k in set(lb[0]) | set(lb[: h * 3 // 4, 0]) | set(lb[: h * 3 // 4, -1]):
        if k and st[k, 4] > 400: outer |= lb == k
    n, lb, st, _ = cv2.connectedComponentsWithStats(((d < hole) & ~outer).astype(np.uint8), connectivity=4)
    if seeds is None:
        for k in range(1, n):
            if st[k, 4] > hole_area and d[lb == k].mean() < hole * .62: outer |= lb == k
    else:
        for x, y in seeds:
            if lb[y, x]: outer |= lb == lb[y, x]
    keep = (~outer).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(keep, connectivity=8)
    for k in range(1, n):
        if st[k, 4] < 900: keep[lb == k] = 0  # 底色上的小雜點
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (band * 2 + 1,) * 2)
    tri = np.full((h, w), .5); tri[cv2.erode(keep, k3) > 0] = 1; tri[cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))) == 0] = 0
    img = a.astype(np.float64) / 255
    al = estimate_alpha_cf(img, tri)
    al = np.clip((al - .06) / .88, 0, 1)
    fg = estimate_foreground_ml(img, al)
    return np.dstack([np.clip(fg, 0, 1) * 255, al * 255]).round().astype(np.uint8)


# 豪華版：人物三（小丑、刺客、女衛兵、樞機主教）、人物四（男爵夫人、追隨者、伯爵、警官）是四格；人物五（太后、主教）是左右兩格
PEOPLE3 = {"jester": (3, 824, 3, 1240), "assassin": (840, 1661, 3, 1240), "guard2": (3, 824, 1256, 2493), "cardinal": (840, 1661, 1256, 2493)}
PEOPLE4 = {"baroness": (3, 824, 3, 1240), "sycophant": (840, 1661, 3, 1240), "count": (3, 824, 1256, 2493), "constable": (840, 1661, 1256, 2493)}
PEOPLE5 = {"dowager": (3, 1238, 3, 1661), "bishop": (1258, 2493, 3, 1661)}
# 小丑信物（洋紅底）、粉紅信封（綠底）、玫瑰四格（藍底）
THINGS2 = {"jesterseal": {"all": None}, "envpink": {"all": None}, "roses": {"rose-big": (3, 617, 3, 409), "rose-bud": (630, 1245, 3, 409), "rose-corner": (3, 617, 422, 829), "rose-row": (630, 1245, 422, 829)}}


def run(f, parts, tol, hole, area, out, seeds=None):
    src = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB)
    for name, b in parts.items():
        x0, x1, y0, y1 = b if b else (0, src.shape[1], 0, src.shape[0])
        r = cut(src[y0:y1, x0:x1].copy(), tol, hole, area, seeds=None if seeds is None else seeds.get(name, []))
        ys, xs = np.where(r[..., 3] > 20); r = r[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        cv2.imwrite(f"{out}/{name}.png", cv2.cvtColor(r, cv2.COLOR_RGBA2BGRA)); print(name, r.shape[1], r.shape[0], flush=True)


if __name__ == "__main__" and sys.argv[1] == "--premium": # python3 tools/letter_cut.py --premium 人物三 人物四 人物五 小丑信物 信封 玫瑰 輸出資料夾
    a = sys.argv[2:]; out = a[6]; os.makedirs(out, exist_ok=True)
    for f, parts in ((a[0], PEOPLE3), (a[1], PEOPLE4), (a[2], PEOPLE5)): run(f, parts, 11, 9, 300, out)
    run(a[3], {"jesterseal": None}, 40, 30, 200, out); run(a[4], {"envpink": None}, 40, 30, 200, out); run(a[5], THINGS2["roses"], 40, 30, 200, out)
elif __name__ == "__main__":
    out = sys.argv[4]; os.makedirs(out, exist_ok=True)
    for f, parts, tol, hole, area in ((sys.argv[1], PEOPLE1, 11, 9, 0), (sys.argv[2], PEOPLE2, 11, 9, 0), (sys.argv[3], THINGS, 40, 30, 200)):
        src = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB)
        for name, (x0, x1, y0, y1) in parts.items():
            r = cut(src[y0:y1, x0:x1].copy(), tol, hole, area, seeds=None if parts is THINGS else HOLES.get(name, []))
            ys, xs = np.where(r[..., 3] > 20); r = r[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            cv2.imwrite(f"{out}/{name}.png", cv2.cvtColor(r, cv2.COLOR_RGBA2BGRA)); print(name, r.shape[1], r.shape[0], flush=True)
