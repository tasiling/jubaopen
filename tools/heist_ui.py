"""柯爾特快車的介面素材：從 16 張介面美術圖切圖、去背、壓縮到 src/heist/img/（檔名都用 u- 開頭）。
用法：python3 tools/heist_ui.py 介面美術包資料夾 [--sheet 總覽.jpg]
  美術包的檔名開頭是兩位數編號：01～06 是設計稿（不切，建置時對照用），07～16 是素材。
輸出：u-logo 標題字；u-wood、u-paper、u-yellow、u-black 四種面板（拉長拉寬用）；u-poster 懸賞單、u-ticket 車票；
      u-btn-red、u-btn-wood、u-btn-arrow 和各自的 -on（按下）；u-ribbon、u-sign、u-round、u-burst、u-stamp、u-knot；u-rope 是從繩結旁邊裁下來、可以左右重複的一段麻繩；
      u-desert 火車現場的全景；u-car-bag、u-car-coach、u-car-loco 看得到內部的車廂，u-car-bag-s、u-car-coach-s 是手機用的短車廂；u-card、u-bullet、u-roundcard 牌框；
      u-t-std、u-t-tunnel、u-t-speed、u-t-back 回合類型圖示，u-deck、u-hat、u-wait、u-miss；u-tex-paper、u-tex-wood 可重複拼接的底紋。
去背：素材圖是洋紅底，紅和藍都比綠高出很多的地方算背景；邊緣收一圈，再把邊上殘留的洋紅色壓掉。
需要 opencv-python、numpy、Pillow。"""
import argparse, pathlib, sys
import cv2, numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "heist" / "img"
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("src"); ap.add_argument("--sheet")
args = ap.parse_args()
FILES = {f.name[:2]: f for f in sorted(pathlib.Path(args.src).glob("*.png"))}
OUT.mkdir(parents=True, exist_ok=True)
made = []


def load(n):
    if n not in FILES: sys.exit("找不到編號 %s 的圖" % n)
    return cv2.imread(str(FILES[n]), cv2.IMREAD_COLOR)


SKIP = {"u-black", "u-wood", "u-btn-arrow", "u-btn-arrow-on", "u-sign", "u-round", "u-stamp", "u-knot", "u-roundcard", "u-deck", "u-wait", "u-miss"}  # 畫面沒用到的不輸出


def save(name, im, w=None, h=None, q=78):
    ih, iw = im.shape[:2]; s = min(1.0, (w / iw) if w else 1.0, (h / ih) if h else 1.0)
    if name in SKIP: return max(1, round(iw * s)), max(1, round(ih * s))
    if s < 1: im = cv2.resize(im, (max(1, round(iw * s)), max(1, round(ih * s))), interpolation=cv2.INTER_AREA)
    mode = cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGB
    Image.fromarray(cv2.cvtColor(im, mode)).save(OUT / (name + ".webp"), quality=q, method=4)
    made.append(name); return im.shape[1], im.shape[0]


def key(im):
    """洋紅底去背，回傳 BGRA"""
    b, g, r = [im[:, :, i].astype(int) for i in range(3)]
    bg = (r - g > 70) & (b - g > 70) & (r > 140) & (b > 140)
    a = np.where(bg, 0, 255).astype(np.uint8)
    a = cv2.erode(a, np.ones((3, 3), np.uint8))
    edge = cv2.dilate(255 - a, np.ones((7, 7), np.uint8)) > 0      # 靠近背景的一圈
    spill = edge & (r - g > 25) & (b - g > 25)                    # 邊上殘留的洋紅
    out = im.copy(); out[:, :, 2] = np.where(spill, np.minimum(r, g + 12), r); out[:, :, 0] = np.where(spill, np.minimum(b, g + 12), b)
    return np.dstack([out, cv2.GaussianBlur(a, (0, 0), 0.7)])


def trim(rgba, pad=3):
    ys, xs = np.where(rgba[:, :, 3] > 16)
    return rgba[max(0, ys.min() - pad):ys.max() + pad + 1, max(0, xs.min() - pad):xs.max() + pad + 1]


def pieces(rgba, n, rows=1):
    """把一張圖上的 n 個素材分開，順序是由上到下、由左到右"""
    fg = (rgba[:, :, 3] > 16).astype(np.uint8)
    k, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate(fg, np.ones((11, 11), np.uint8)), connectivity=8)
    comps = sorted(range(1, k), key=lambda i: -st[i, 4])
    if len(comps) < n: sys.exit("素材分不開：預期 %d 個，只找到 %d 個" % (n, len(comps)))
    core, rest = comps[:n], comps[n:]; H = rgba.shape[0]
    core.sort(key=lambda i: (int(cen[i][1] * rows / H), cen[i][0])); own = {i: [i] for i in core}
    for r in rest:
        if st[r, 4] >= 40: own[min(core, key=lambda c: abs(cen[c][0] - cen[r][0]) + abs(cen[c][1] - cen[r][1]))].append(r)
    out = []
    for c in core:
        one = rgba.copy(); one[:, :, 3] = np.where(np.isin(lab, own[c]), one[:, :, 3], 0); out.append(trim(one))
    return out


size = {}
size["logo"] = save("u-logo", trim(key(load("07"))), w=680)
for name, p in zip(["u-wood", "u-paper", "u-yellow", "u-black"], pieces(key(load("08")), 4, rows=2)): size[name] = save(name, p, w=520)
for name, p in zip(["u-poster", "u-ticket"], pieces(key(load("09")), 2)): size[name] = save(name, p, w=640, h=620)
for name, p in zip(["u-btn-red", "u-btn-red-on", "u-btn-wood", "u-btn-wood-on", "u-btn-arrow", "u-btn-arrow-on"], pieces(key(load("10")), 6, rows=3)): size[name] = save(name, p, w=420)
badges = pieces(key(load("11")), 6, rows=2)
for name, p in zip(["u-ribbon", "u-sign", "u-round", "u-burst", "u-stamp", "u-knot"], badges): size[name] = save(name, p, w=360)
knot = badges[5]; kh, kw = knot.shape[:2]            # 繩結左邊那一段沒有結，裁下來當可以左右重複的麻繩
size["u-rope"] = save("u-rope", knot[:, int(kw * 0.08):int(kw * 0.34)], h=40)
size["u-desert"] = save("u-desert", load("12"), w=1120, q=56)
cars = pieces(key(load("13")), 3)
for name, p in zip(["u-car-bag", "u-car-coach", "u-car-loco"], cars): size[name] = save(name, p, h=260)
# 手機用的短車廂：把中間重複的那一段（行李車廂兩根欄杆柱的寬度、客車兩扇窗的寬度）拿掉再接起來，車廂才不會太長
# 車身和車輪分開裁：車身照欄杆柱、窗柱的位置裁，車輪那一層改在兩組輪子中間的空檔裁，輪子才不會被切到
def shorten(p, a0, a1, split):
    h, w = p.shape[:2]; y = round(h * split); c0, c1 = round(w * a0), round(w * a1); cut = c1 - c0
    band = (p[round(h * 0.9):round(h * 0.97), :, 3] > 16).any(axis=0); mid = w // 2
    g0 = mid - int(np.argmax(band[:mid][::-1])); g1 = mid + int(np.argmax(band[mid:]))     # 中間沒有輪子的空檔
    l0 = max(0, min(w - cut, (g0 + g1 - cut) // 2))
    return np.vstack([np.hstack([p[:y, :c0], p[:y, c1:]]), np.hstack([p[y:, :l0], p[y:, l0 + cut:]])])


for name, p, a0, a1, split in (("u-car-bag-s", cars[0], 0.40, 0.64, 0.79), ("u-car-coach-s", cars[1], 0.31, 0.585, 0.80)):
    size[name] = save(name, shorten(p, a0, a1, split), h=260)
for name, p in zip(["u-card", "u-bullet", "u-roundcard"], pieces(key(load("14")), 3)): size[name] = save(name, p, w=420, h=460)
for name, p in zip(["u-t-std", "u-t-tunnel", "u-t-speed", "u-t-back", "u-deck", "u-hat", "u-wait", "u-miss"], pieces(key(load("15")), 8, rows=2)): size[name] = save(name, p, w=180)
tex = load("16"); th, tw = tex.shape[:2]
save("u-tex-paper", tex[:, :tw // 2], w=512, q=62); save("u-tex-wood", tex[:, tw // 2:], w=512, q=62)

for k, v in size.items(): print("%-16s %4d x %d" % (k, v[0], v[1]))
total = sum(f.stat().st_size for f in OUT.glob("*.webp"))
print("做好 %d 張，資料夾共 %d 張、%.2f MB" % (len(made), len(list(OUT.glob("*.webp"))), total / 1e6))

if args.sheet:
    names = sorted(made); cell = 240; cols = 8; rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (60, 90, 70))
    for j, nm in enumerate(names):
        im = Image.open(OUT / (nm + ".webp")).convert("RGBA"); im.thumbnail((cell - 14, cell - 14))
        sheet.paste(im, ((j % cols) * cell + (cell - im.width) // 2, (j // cols) * cell + (cell - im.height) // 2), im)
    sheet.save(args.sheet, quality=88)
