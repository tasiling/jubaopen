"""現代藝術：把定案美術包切成網頁用的檔案，輸出到 src/modernart/img/。原始整張圖不放進專案，只放切好的 webp。
用法（只給要重切的那幾張就好，沒給的不會動）：
  python3 tools/ma_art.py --blue 藍汐畫作 --red 赤焰畫作 --gold 金砂畫作 --green 翠林畫作 --purple 紫霧畫作 \
        --artists1 畫家肖像一 --artists2 畫家肖像二 --players1 玩家人物一 --players2 玩家人物二 \
        --icons 拍賣圖示與物件 --borders 邊框十張的資料夾 --bg-desk 電腦版背景 --bg-phone 手機版背景 [--sheet 檢查圖.jpg]
畫作：每張 4×4，格子編號由左到右、由上到下是 1～16。某格畫壞了，改下面的 CELLS 換成備用格，再重切那位畫家就好，例如
  python3 tools/ma_art.py --red 赤焰畫作
需要 opencv-python、numpy、Pillow。"""
import argparse
import pathlib
import sys

import cv2
import numpy as np
from PIL import Image

# ── 每位畫家用哪幾格：第 1 個數字是編號 v = 0 的畫，依序往下（牌上的畫家 a、編號 v 對到這裡，見 src/modernart.js 的 makeDeck）──
# 張數要和遊戲的牌一樣：藍汐 12、赤焰 13、金砂 14、翠林 15、紫霧 16。沒寫到的格子是備用，不會打包
CELLS = {
    "blue":   (0, "藍汐", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),                 # 備用：13、14、15、16
    "red":    (1, "赤焰", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]),             # 備用：14、15、16
    "gold":   (2, "金砂", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),         # 備用：15、16
    "green":  (3, "翠林", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),     # 備用：16
    "purple": (4, "紫霧", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]),  # 沒有備用
}
COUNT = {"blue": 12, "red": 13, "gold": 14, "green": 15, "purple": 16}
# 每格往內裁幾個像素（以一格寬 256 換算）：翠林的畫布邊緣有白色碎點，多裁一點
INSET = {"blue": 3, "red": 3, "gold": 3, "green": 7, "purple": 3}

# ── 人像裁切表：頭像是圓形，寫中心 x、y 和邊長；半身像寫左、上、右、下（都是原圖的像素，原圖大小寫在前面，尺寸不同會照比例換算）──
FACES = {
    "artists1": ((1024, 1536), [("a0", (282, 222, 330), (0, 60, 512, 742)), ("a1", (775, 205, 316), (512, 40, 1024, 722)),
                                ("a2", (240, 1002, 356), (0, 812, 512, 1494)), ("a3", (838, 1002, 356), (512, 800, 1024, 1482))]),
    "artists2": ((1448, 1086), [("a4", (398, 292, 470), (0, 40, 716, 994)), ("host", (1098, 290, 470), (736, 40, 1448, 989))]),
    "players1": ((1024, 1536), [("p0", (272, 214, 344), (0, 20, 512, 702)), ("p1", (762, 214, 344), (512, 20, 1024, 702)),
                                ("p2", (262, 970, 356), (0, 772, 512, 1454)), ("p3", (806, 968, 356), (512, 774, 1024, 1456))]),
    "players2": ((1024, 1536), [("p4", (266, 212, 344), (0, 16, 512, 698)), ("p5", (770, 212, 356), (512, 24, 1024, 706)),
                                ("p6", (262, 966, 344), (0, 784, 512, 1466)), ("p7", (782, 966, 356), (512, 780, 1024, 1462))]),
}

# ── 圖示、物件：純洋紅底（#FF00FF），寫左、上、寬、高和輸出的寬度（原圖 1448×1086）──
ICONS = [("t-open", (36, 64, 300, 260), 132), ("t-once", (420, 70, 248, 246), 120), ("t-sealed", (764, 94, 282, 198), 132), ("t-fixed", (1142, 68, 252, 248), 120), ("t-double", (42, 412, 278, 242), 126),
         ("gavel", (378, 408, 330, 276), 240), ("cash", (742, 430, 330, 226), 200), ("bag", (1126, 386, 282, 308), 150),
         ("m-1", (16, 796, 332, 210), 300), ("m-2", (378, 796, 332, 210), 300), ("m-3", (740, 796, 332, 210), 300), ("cup", (1122, 756, 288, 290), 240)]

# ── 邊框十張（透明底，每張一樣東西）：檔名開頭、裁切範圍（左、上、右、下，原圖像素）、輸出時縮成幾倍 ──
# 每張圖的角落要留多少（border-image 的 slice）寫在 modernart.css 最上面的 --b-xxx，改了縮放倍數或範圍要一起改
BORDERS = [("btn", "01", (58, 83, 1478, 342), .55), ("btn-on", "01", (58, 387, 1478, 646), .55), ("btn-off", "01", (58, 691, 1478, 950), .55),
           ("btn2", "02", (42, 243, 1494, 497), .55), ("btn2-on", "02", (42, 560, 1494, 816), .55),
           ("panel", "03", (78, 87, 1459, 938), .75), ("title", "04", (72, 420, 1465, 602), .65), ("plate", "05", (111, 328, 1426, 695), .5), ("frame", "06", (61, 116, 963, 1420), .6)]

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "modernart" / "img"
done = []


def rd(p):
    im = cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_COLOR)
    if im is None:
        sys.exit("讀不到圖：" + p)
    return im


def save(name, im, q, aq=90):
    """im 是 BGR 或 BGRA"""
    f = OUT / (name + ".webp")
    Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGB)).save(f, "WEBP", quality=q, alpha_quality=aq, method=6)
    done.append((name, im, f.stat().st_size))


def lines(m, axis, n=4):
    """找出格子之間的白色細縫：整條 9 成以上是白的。回傳每一格的起點和終點"""
    L, frac = m.shape[1 - axis], (m > 225).mean(axis=axis)
    cut = []
    for i in range(n + 1):
        c, r = L * i // n, max(4, L // 50)
        hit = [j for j in range(max(0, c - r), min(L, c + r)) if frac[j] > .9]
        if not hit and 0 < i < n:
            sys.exit("找不到第 %d 條白縫" % i)
        cut.append((hit[0], hit[-1] + 1) if hit else ((0, 0) if i == 0 else (L, L)))
    return [(cut[i][1], cut[i + 1][0]) for i in range(n)]


def white_edge(c):
    """四邊還有沒有殘留的白線：最外面一條明顯比往內 6 像素的那條白"""
    m = c.min(2).astype(np.float32)
    pair = [(m[0], m[6]), (m[-1], m[-7]), (m[:, 0], m[:, 6]), (m[:, -1], m[:, -7])]
    return any((a > 232).mean() > .5 and a.mean() - b.mean() > 10 for a, b in pair)


def paintings(key, path):
    a, name, cells = CELLS[key]
    if len(cells) != COUNT[key] or len(set(cells)) != len(cells) or not all(1 <= c <= 16 for c in cells):
        sys.exit("%s 要剛好 %d 格、不能重複、編號 1～16" % (name, COUNT[key]))
    im = rd(path)
    m = im.min(2)
    xs, ys = lines(m, 0), lines(m, 1)
    for f in OUT.glob("w%d-*.webp" % a):
        f.unlink()
    for v, cell in enumerate(cells):
        r, c = divmod(cell - 1, 4)
        (x0, x1), (y0, y1) = xs[c], ys[r]
        d = max(2, round(INSET[key] * (x1 - x0) / 256))
        while white_edge(im[y0 + d:y1 - d, x0 + d:x1 - d]):
            d += 1
            if d > (x1 - x0) // 10:
                sys.exit("%s 第 %d 格的白邊裁不乾淨" % (name, cell))
        p = im[y0 + d:y1 - d, x0 + d:x1 - d]
        h, w = p.shape[:2]  # 裁成剛好 2:3
        if w * 3 > h * 2:
            t = h * 2 // 3
            p = p[:, (w - t) // 2:(w - t) // 2 + t]
        else:
            t = w * 3 // 2
            p = p[(h - t) // 2:(h - t) // 2 + t]
        big = cv2.resize(p, (480, 720), interpolation=cv2.INTER_LANCZOS4)
        if p.shape[1] < 440:  # 原圖比較小：放大後稍微銳化
            big = cv2.addWeighted(big, 1.45, cv2.GaussianBlur(big, (0, 0), 1.6), -.45, 0)
        save("w%d-%d" % (a, v), cv2.resize(p, (200, 300), interpolation=cv2.INTER_AREA), 74)
        save("w%d-%d-l" % (a, v), big, 74)
    print("%s：用第 %s 格，備用 %s；每格原圖約 %d×%d" % (name, "、".join(map(str, cells)), "、".join(str(i) for i in range(1, 17) if i not in cells) or "無", xs[1][1] - xs[1][0], ys[1][1] - ys[1][0]))


def people(key, path):
    (W, H), rows = FACES[key]
    im = rd(path)
    f = im.shape[1] / W
    for n, (cx, cy, s), (x0, y0, x1, y1) in rows:
        cx, cy, h = cx * f, cy * f, s * f / 2
        lo, hi = x0 * f, x1 * f
        cx = min(max(cx, lo + h), hi - h)  # 不要裁到隔壁的人
        save("c-" + n, cv2.resize(im[int(cy - h):int(cy + h), int(cx - h):int(cx + h)], (216, 216), interpolation=cv2.INTER_AREA), 78)
        b = im[int(y0 * f):int(y1 * f), int(lo):int(hi)]
        save("b-" + n, cv2.resize(b, (460, round(460 * b.shape[0] / b.shape[1])), interpolation=cv2.INTER_AREA), 76)


def unkey(c):
    """洋紅底去背：洋紅的成分有多少，透明度就扣多少，再把顏色還原（素材本身沒有洋紅色）"""
    c = c.astype(np.float32)
    b, g, r = c[..., 0], c[..., 1], c[..., 2]
    mg = np.clip((np.minimum(r, b) - g) / 252, 0, 1)
    al = np.clip((1 - mg - .06) / .88, 0, 1)
    k = np.array([255, 0, 255], np.float32)
    F = np.clip((c - (1 - al[..., None]) * k) / np.maximum(al, .05)[..., None], 0, 255)
    ex = np.clip(np.minimum(F[..., 0], F[..., 2]) - F[..., 1] - 6, 0, None)  # 邊緣和陰影裡殘留的紫紅
    F[..., 0] -= ex
    F[..., 2] -= ex
    o = np.dstack([F, al * 255]).round().astype(np.uint8)
    o[al < .03] = 0
    ys, xs = np.where(o[..., 3] > 20)
    return o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def pieces(path, table, W):
    im = rd(path)
    f = im.shape[1] / W
    for n, (x, y, w, h), tw in table:
        o = unkey(im[int(y * f):int((y + h) * f), int(x * f):int((x + w) * f)])
        if n == "bag":  # 原圖的錢袋右下角沾到一塊紫色：照亮度換回布料的棕色
            q = o[..., :3].astype(np.float32)
            k = cv2.GaussianBlur(np.clip((q[..., 0] - q[..., 1] + 14) / 12, 0, 1), (0, 0), 3)[..., None]
            lum = q @ np.array([.114, .587, .299], np.float32)
            o[..., :3] = np.clip(q * (1 - k) + (lum[..., None] * 1.12 + 6) * np.array([.72, .97, 1.2], np.float32) * k, 0, 255)
        s = tw / o.shape[1]
        pm = o.astype(np.float32)  # 先乘透明度再縮，邊緣才不會出現暗邊或亮邊
        pm[..., :3] *= pm[..., 3:] / 255
        pm = cv2.resize(pm, (tw, max(1, round(o.shape[0] * s))), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
        a = np.clip(pm[..., 3:], 0, 255)
        pm[..., :3] = np.where(a > 0, pm[..., :3] * 255 / np.maximum(a, 1), 0)
        save(n, np.clip(np.dstack([pm[..., :3], a]), 0, 255).round().astype(np.uint8), 84)


# ── 畫室背景：原圖偏暗，這裡重新打光（檯燈照亮牆、桌子和畫筆罐，窗外夜空提亮、加月亮），東西的位置都不動 ──
STUDIO = {  # 原圖大小、窗戶的範圍、月亮（x、y、半徑）、檯燈燈泡、右邊層架的暖光、地板從哪裡開始和左右範圍；k 是光暈大小
    "bg-desk": ((1672, 941), [(0, 0), (88, 0), (88, 665), (0, 690)], (53, 64, 17), (126, 535), [(1600, 300, 200, 330, .7), (1610, 780, 170, 170, .28)], (884, 300, 1488), 1),
    "bg-phone": ((941, 1672), [(0, 0), (41, 0), (41, 500), (0, 520)], (21, 78, 9), (70, 1322), [(915, 1180, 110, 200, .6)], (1584, 158, 850), .62),
}


def relight(path, key, lamp=True):
    (W, H), win, (mx, my, mr), (lx, ly), warm, (fy, f0, f1), k = STUDIO[key]
    a = cv2.resize(rd(path), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    glow = lambda cx, cy, rx, ry: np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2))
    bgr = lambda *c: np.array(c, np.float32)
    x = a ** .82
    lum = (x @ bgr(.114, .587, .299))[..., None]
    x = (lum + (x - lum) * 1.4) * bgr(1.08, .98, .93)  # 牆偏冷一點，襯托木頭和燈光
    w = np.zeros((H, W), np.float32)
    cv2.fillPoly(w, [np.array(win)], 1)
    w = cv2.GaussianBlur(w, (0, 0), 3 * k)
    sky = .35 + .65 * np.clip(1 - yy / (win[2][1] * .63), 0, 1)
    x *= 1 + (w * sky)[..., None] * bgr(1.2, .6, .15)
    q = np.clip((x - .13) * 1.28 + .10, 0, None)  # 窗框壓暗、玻璃外的東西更清楚
    x = x * (1 - w[..., None]) + q * w[..., None]
    d = np.sqrt((xx - mx) ** 2 + (yy - my) ** 2)
    disc = np.clip(mr - d + .5, 0, 1)[..., None]
    s = mr / 17
    face = 1 - .10 * glow(mx - 5 * s, my + 3 * s, 6 * s, 5 * s) - .08 * glow(mx + 6 * s, my - 5 * s, 4 * s, 4 * s)
    x += (np.exp(-(d / (46 * s)) ** 2) * .55 * w)[..., None] * bgr(.62, .55, .45)
    x = x * (1 - disc) + disc * bgr(.86, .95, 1) * face[..., None]
    if lamp:
        g = glow(lx, ly + 25 * k, 150 * k, 190 * k) + .55 * glow(lx + 24 * k, ly + 105 * k, 330 * k, 300 * k)
        x *= 1 + g[..., None] * bgr(.22, .46, .72)
    for cx, cy, rx, ry, v in warm:
        x *= 1 + (glow(cx, cy, rx, ry) * v)[..., None] * bgr(.25, .5, .7)
    floor = np.clip((yy - fy) / 6, 0, 1) * np.clip((xx - f0) / 40, 0, 1) * np.clip((f1 - xx) / 14, 0, 1)
    x *= 1 + floor[..., None] * bgr(.3, .45, .6)
    x = np.where(x > .82, .82 + (1 - np.exp(-(x - .82) / .18)) * .18, x)  # 最亮的地方收一下，不要一片死白
    return (np.clip(x, 0, 1) * 255).round().astype(np.uint8)


# 檯燈、畫筆和罐子的外形（背景原圖 1672×941 的座標，照著圖描的）
LAMP = [
    [(93, 434), (98, 430), (108, 428), (118, 429), (123, 433), (128, 457), (131, 461), (133, 467), (141, 468.5), (150, 473), (160, 481), (168, 490), (174, 500), (178, 509), (181.5, 515), (180, 519), (170, 524.5), (155, 530.5), (140, 535.5), (125, 539.5), (110, 543), (98, 544.7), (85, 544.5), (77, 542.5), (72.5, 539), (73, 534), (74.5, 525), (75, 515), (77, 503), (81, 492), (88, 482), (97, 473.5), (97, 469), (99, 464), (100, 458), (96, 441)],
    [(71, 456), (75, 463), (10, 503), (8, 496)], [(72, 470), (78, 465), (18, 512), (15, 507)],
    [(72, 449), (77, 446.5), (83, 448), (87, 452), (94, 446.5), (97, 456), (88, 461), (83, 466), (76, 466), (71, 461), (70, 455)],
]
WIRE = [(80.5, 447), (80, 437), (82, 426), (88, 416.5), (96, 412.5), (102, 416), (105.5, 424), (106, 429)]
JAR = [
    [(93, 620), (95, 619.5), (98, 626), (117, 677), (111, 678), (96, 634)],
    [(126, 601), (128, 599.3), (139, 599.3), (141, 602), (140, 621), (137, 622.5), (135, 643), (135, 648), (132, 678), (123, 678), (125, 647), (125, 642), (127, 622), (125, 619)],
    [(159, 598.5), (163, 597.3), (174, 602.5), (174.5, 606), (169, 620.5), (165, 622), (156, 646), (155, 651), (146, 679), (136, 679), (143, 650), (144, 645), (149, 620.5), (151, 618)],
    [(102, 678), (104, 675), (115, 676), (140, 676), (150, 674.5), (153, 677.5), (150, 682), (151, 689), (158, 696.5), (162, 704), (162.3, 745), (162, 757), (159, 766), (152, 770.5), (140, 772), (112, 772), (98, 769), (93, 762), (92, 745), (92, 712), (94, 703), (101, 695.5), (105, 688), (103.5, 682)],
]


def cutout(im, polys, box, k=2, wire=None):
    """照外形剪下來，邊緣平滑；box 是範圍（左、上、右、下），k 是放大倍數"""
    x0, y0, x1, y1 = box
    w, h = (x1 - x0) * k, (y1 - y0) * k
    m = np.zeros((h * 4, w * 4), np.uint8)
    q = lambda P: np.int32([[((x - x0 + .5) * k * 4), ((y - y0 + .5) * k * 4)] for x, y in P])
    for P in polys:
        cv2.fillPoly(m, [q(P)], 255, cv2.LINE_AA)
    if wire:
        cv2.polylines(m, [q(wire)], False, 255, int(1.9 * k * 4), cv2.LINE_AA)
    m = cv2.GaussianBlur(cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA), (0, 0), .8)
    c = cv2.resize(im[y0:y1, x0:x1], (w, h), interpolation=cv2.INTER_CUBIC)
    c = cv2.addWeighted(c, 1.45, cv2.GaussianBlur(c, (0, 0), 1.6), -.45, 0)
    return np.dstack([c, m])


def studio(path, folder):
    """電腦版背景（左邊只留窗戶，檯燈和畫筆罐另外剪下來，畫面上放在面板前面），和手機用的窗、牆、木檯面"""
    lit, dim = relight(path, "bg-desk"), relight(path, "bg-desk", False)
    save("bg-intro", cv2.resize(lit, (1600, 900), interpolation=cv2.INTER_AREA), 76)  # 電腦版開場：完整的畫室
    H, W = dim.shape[:2]
    # 把原本的檯燈、桌子、畫架從背景拿掉：窗戶上的燈臂用旁邊的顏色補，牆和柱子用上半段鏡射補
    m = np.zeros((H, W), np.uint8)
    for P in LAMP + [[(0, 495), (20, 505), (22, 530), (45, 700), (22, 700), (0, 540)]]:
        cv2.fillPoly(m, [np.int32(P)], 255)
    cv2.polylines(m, [np.int32(WIRE)], False, 255, 4)
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    bg = dim.copy()
    bg[:700, :110] = cv2.inpaint(dim[:700, :110], m[:700, :110], 5, cv2.INPAINT_TELEA)
    y = np.arange(300, 884)
    s = np.abs((y - 300) % 600 - 300)
    mix = np.clip((330 - np.arange(92, 330)) / 60, 0, 1)[None, :, None] * np.clip((y - 300) / 30, 0, 1)[:, None, None]  # 接縫慢慢淡過去
    bg[300:884, 92:330] = dim[300:884, 92:330] * (1 - mix) + dim[s][:, 92:330] * mix
    bg[690:884, :92] = cv2.resize(dim[60:254, 100:150], (92, 194))
    mix = np.clip((330 - np.arange(330)) / 40, 0, 1)[None, :, None]
    bg[880:, :330] = dim[880:, :330] * (1 - mix) + dim[880:, 660:330:-1] * mix
    save("bg-desk", cv2.resize(bg, (1920, 1080), interpolation=cv2.INTER_CUBIC), 88)
    c = bg[0:700, 0:250]
    h, w = c.shape[:2]
    al = np.clip((w - np.arange(w)) / 110, 0, 1)[None] * np.clip((h - np.arange(h)) / 160, 0, 1)[:, None]
    k = np.clip(np.clip((92 - np.arange(w)) / 8, 0, 1), 0, 1)[None, :, None]  # 手機沒有面板壓暗，窗框和牆自己暗一點，月亮和夜空維持亮度
    f = c.astype(np.float32) / 255
    c = np.clip((f * (.55 + .5 * np.clip(f.max(2, keepdims=True) * 1.5, 0, 1)) * k + f * .74 * (1 - k)) * 255, 0, 255).astype(np.uint8)
    save("bg-window", np.dstack([c, (al * 255).astype(np.uint8)]), 84)
    c = dim[20:860, 520:1140]
    save("bg-wall", (np.vstack([c, c[::-1]]) * .74).round().astype(np.uint8), 90)  # 上下鏡射接起來，往下重複時看不到接縫
    save("lamp", cutout(lit, LAMP, (45, 406, 185, 549), 2, WIRE), 86)
    # 畫筆罐：後面立一根沾了顏料的畫架木頭
    z = border(folder, "09")
    z[..., :3] *= .54  # 站在暗處
    still = np.zeros((430, 180, 4), np.float32)
    beam, post = z[1186:1244, 252:398], join([z[8:62, 482:542].transpose(1, 0, 2), z[330:690, 482:542].transpose(1, 0, 2)], 14).transpose(1, 0, 2)
    still[88:146, :110] = beam[:, :110]
    q = post[..., 3:] / 255
    still[:400, 80:140] = still[:400, 80:140] * (1 - q) + post * q
    a = rd(path)
    j = cutout(np.clip((np.power(cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA) / 255., .74) * [.92, 1.04, 1.16]) * 255, 0, 255).astype(np.uint8), JAR, (88, 594, 179, 775), 2).astype(np.float32)
    still[..., 3] /= 255
    paint(still, (84, 10, 138, 200), 4, 9, 3, .7)
    paint(still, (2, 92, 80, 142), 3, 9, 4, .7)
    jc = np.dstack([j[..., :3], j[..., 3] / 255])
    paint(jc, (16, 226, 146, 340), 13, 15, 5, .75)
    y0 = 430 - jc.shape[0]
    sh = cv2.GaussianBlur(jc[..., 3], (0, 0), 7)[..., None] * .5
    al = jc[..., 3:]
    R = still[y0:, 0:180]
    J = jc[:, :180]
    R[..., :3] = R[..., :3] * (1 - sh[:, :180]) * (1 - al[:, :180]) + J[..., :3] * al[:, :180]
    R[..., 3:] = np.maximum(R[..., 3:], al[:, :180])
    save("still", out(still), 86)


def paint(cv, box, n, size, seed=7, op=.92):
    """沾在上面的顏料：一筆一筆斜斜地抹，邊緣乾乾的"""
    rng = np.random.default_rng(seed)
    col = [(176, 104, 40), (44, 112, 214), (40, 52, 178), (206, 214, 222), (58, 164, 220), (108, 74, 58), (62, 92, 196), (150, 150, 146)]
    x0, y0, x1, y1 = box
    H, W = cv.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    inside = ((xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1)) * (cv[..., 3] > .9)
    for i in range(n):
        cx, cy, s, r = rng.uniform(x0, x1), rng.uniform(y0, y1), rng.uniform(.55, 1) * size, rng.uniform(-.5, .35)
        u = (xx - cx) * np.cos(r) + (yy - cy) * np.sin(r)
        v = -(xx - cx) * np.sin(r) + (yy - cy) * np.cos(r)
        hair = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=6, sigmaY=.9)
        hair /= hair.std() + 1e-6
        d = (u / (s * 1.9)) ** 2 + (v / (s * .72)) ** 2
        m = np.clip((1 - d + hair * .28) * 3, 0, 1) * np.clip(1.15 + hair * .55, 0, 1) * op * inside
        c = np.float32(col[int(rng.integers(len(col)))]) * rng.uniform(.85, 1.1)
        lit = 1 + .16 * np.clip(hair, -1.5, 1.5)
        cv[..., :3] = cv[..., :3] * (1 - m[..., None]) + np.clip(c * lit[..., None], 0, 255) * m[..., None]


def out(c):
    return np.dstack([np.clip(c[..., :3], 0, 255), np.clip(c[..., 3], 0, 1) * 255]).round().astype(np.uint8)


# ── 邊框：從十張新圖切出來 ──
def border(folder, n):
    """讀一張邊框圖：透明度拉滿（原圖最高只有 254）、淡淡的光暈和離物件太遠的碎點清掉"""
    im = cv2.imdecode(np.fromfile(next(pathlib.Path(folder).glob(n + "*.png")), np.uint8), cv2.IMREAD_UNCHANGED).astype(np.float32)
    a = im[..., 3]
    solid = cv2.dilate((a > 150).astype(np.uint8), np.ones((5, 5), np.uint8))
    im[..., 3] = np.clip((a - 14) / 232, 0, 1) * 255 * solid
    return im


def fit(o, s):
    """縮放：先乘透明度再縮，邊緣才不會出現暗邊或亮邊"""
    pm = o.astype(np.float32).copy()
    pm[..., :3] *= pm[..., 3:] / 255
    pm = cv2.resize(pm, (round(o.shape[1] * s), round(o.shape[0] * s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    a = np.clip(pm[..., 3:], 0, 255)
    pm[..., :3] = np.where(a > 0, pm[..., :3] * 255 / np.maximum(a, 1), 0)
    return np.clip(np.dstack([pm[..., :3], a]), 0, 255).round().astype(np.uint8)


def join(L, n=40):
    """把幾塊左右接起來，接縫用 n 個像素慢慢淡過去"""
    o = L[0].astype(np.float32)
    k = np.linspace(0, 1, n, dtype=np.float32)[None, :, None]
    for c in L[1:]:
        c = c.astype(np.float32)
        o = np.hstack([o[:, :-n], o[:, -n:] * (1 - k) + c[:, :n] * k, c[:, n:]])
    return o


def loop(c, n=60):
    """左右頭尾接起來看不出接縫，可以一直重複"""
    k = np.linspace(0, 1, n, dtype=np.float32)[None, :, None]
    c = c.astype(np.float32)
    return np.hstack([c[:, -n:] * (1 - k) + c[:, :n] * k, c[:, n:-n]])


def enamel(o, tint, k):
    """按鈕裡的藍色琺瑯換成別的顏色，金邊不動"""
    f = o.astype(np.float32)
    m = np.clip((f[..., 0] - f[..., 2] + 4) / 16, 0, 1)[..., None]
    f[..., :3] = f[..., :3] * (1 - m) + (f[..., :1] * k * np.array(tint, np.float32)) * m
    return f


def borders(folder):
    P = {}
    for name, n, (x0, y0, x1, y1), s in BORDERS:
        P[n] = P.get(n) if n in P else border(folder, n)
        P[name] = P[n][y0:y1, x0:x1]
        save(name, fit(P[name], s), 86)
    save("btn-red", fit(enamel(P["btn"], (.17, .15, .78), 1.02), .55), 86)  # 倒數用的紅色牌子
    save("field", fit(enamel(P["btn-on"], (.86, .78, .72), .34), .55), 86)  # 輸入價錢的格子
    g = P["plate"].copy()  # 選到的那張畫：名牌換成金色
    lum = g[..., :3] @ np.float32([.114, .587, .299])
    k = np.clip((lum - 88) / 40, 0, 1)[..., None]
    g[..., :3] = g[..., :3] * np.float32([.72, .98, 1.16]) * (1 - k) + np.clip(lum[..., None] * np.float32([.52, 1.0, 1.36]), 0, 255) * k
    save("plate-on", fit(g, .5), 86)
    # 行情板的木框：上下兩條邊接上左右相反的一段，重複起來比較看不出來；裡面用的直隔條也從它的左邊做
    b = border(folder, "07")[48:976, 43:1495]
    T, S = 97, .42
    h, w = b.shape[:2]
    mid = b[:, T:w - T].copy()
    mid[T:h - T, :, 3] = 0
    save("board", fit(np.hstack([b[:, :T], mid, mid[:, ::-1], b[:, w - T:]]), S), 86)
    half = b[T:h - T, 40:T]
    save("post", fit(np.hstack([half[:, ::-1], half]), S), 86)
    # 細邊框：裡面填一層半透明的深色，角落才不會有顏色跑出切角外面
    e = border(folder, "08")[65:960, 47:1490]
    h, w = e.shape[:2]
    for name, op in (("edge", .34), ("edge-in", .5)):
        f = np.zeros((h, w), np.uint8)
        cv2.fillPoly(f, [np.int32([(31, 4), (w - 32, 4), (w - 5, 31), (w - 5, h - 32), (w - 32, h - 5), (31, h - 5), (4, h - 32), (4, 31)])], 255, cv2.LINE_AA)
        al = e[..., 3] / 255
        fa = f.astype(np.float32) / 255 * op
        A = al + fa * (1 - al)
        c = (e[..., :3] * al[..., None] + np.float32([24, 20, 17]) * (fa * (1 - al))[..., None]) / np.maximum(A, 1e-4)[..., None]
        save(name, fit(np.dstack([c, A * 255]), .75), 84, 92)
    # 木檯面：去掉兩端，頭尾接起來
    save("table", fit(loop(border(folder, "10")[388:636, 66:1470]), 1)[..., :3], 82)
    # 畫架：上半（立柱縮短一點、夾子），下半（放畫的托盤和腳）。托盤後面那條邊只留左右兩端，中間會被畫擋住
    z = border(folder, "09")
    v = z[:, 376:648].transpose(1, 0, 2)
    save("easel-top", fit(join([v[:, 6:94], v[:, 134:256]], 12).transpose(1, 0, 2), .9), 86)
    y0, y1 = 880, 1184
    z[:904, 212:812, 3] = 0
    base = z[y0:y1, 150:874]
    save("easel-base", fit(base, .85), 86)
    g1, g2 = base[:, 160:316], base[:, 420:576]  # 腳和腳中間只有托盤的兩段，加長給兩幅畫一起拍賣時用
    save("easel-wide", fit(np.hstack([join([base[:, :316], g2[:, ::-1], g1], 30), join([base[:, 316:576], g1[:, ::-1], base[:, 420:]], 30)]), .85), 86)


def contact(path):
    """檢查圖：這次切出來的全部排在一起（洋紅底的零件放在綠色底上，看邊緣乾不乾淨）"""
    T, per = 170, 12
    show = [x for x in done if not x[0].endswith("-l")]
    sheet = np.full((((len(show) - 1) // per + 1) * (T + 22), per * T, 3), 60, np.uint8)
    for i, (n, im, _) in enumerate(show):
        s = min((T - 8) / im.shape[1], (T - 8) / im.shape[0])
        t = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if t.shape[2] == 4:
            a = t[..., 3:].astype(np.float32) / 255
            t = (t[..., :3] * a + np.array([90, 170, 90], np.float32) * (1 - a)).astype(np.uint8)
        y, x = (i // per) * (T + 22), (i % per) * T
        sheet[y + 4:y + 4 + t.shape[0], x + 4:x + 4 + t.shape[1]] = t
        cv2.putText(sheet, n, (x + 4, y + T + 14), cv2.FONT_HERSHEY_SIMPLEX, .45, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(path, sheet, [cv2.IMWRITE_JPEG_QUALITY, 90])


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    for k in list(CELLS) + list(FACES) + ["icons", "borders", "bg-desk", "bg-phone", "sheet"]:
        ap.add_argument("--" + k)
    A = {k.replace("_", "-"): v for k, v in vars(ap.parse_args()).items() if v}
    if not A:
        sys.exit(__doc__)
    OUT.mkdir(parents=True, exist_ok=True)
    for k in CELLS:
        if k in A:
            paintings(k, A[k])
    for k in FACES:
        if k in A:
            people(k, A[k])
    if "icons" in A:
        pieces(A["icons"], ICONS, 1448)
    if "borders" in A:
        borders(A["borders"])
    if "bg-desk" in A:
        studio(A["bg-desk"], A["borders"])
    if "bg-phone" in A:
        save("bg-phone", cv2.resize(relight(A["bg-phone"], "bg-phone"), (900, 1600), interpolation=cv2.INTER_AREA), 80)
    if "sheet" in A:
        contact(A["sheet"])
    art = sum(s for n, _, s in done if n[0] == "w" and n[1:2].isdigit())
    print("共 %d 個檔案 %d KB，其中畫作 %d KB（畫作出現在畫面上才載入）" % (len(done), sum(s for _, _, s in done) // 1024, art // 1024))
