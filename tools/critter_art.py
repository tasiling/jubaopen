"""德國心臟病的水果、蟑螂撲克的動物：一張白底拼圖（4 欄 3 列）去背、切成單張，輸出 src/neon/img/c-<名稱>.webp。
用法：python3 tools/critter_art.py <拼圖.png> [檢查圖.png]　　拼圖第二列第二格不用（蝸牛由 tools/snail_art.py 畫）"""
import sys, pathlib
import numpy as np, cv2
OUT = pathlib.Path(__file__).resolve().parent.parent / "src/neon/img"; SIZE = 240
NAMES = [["strawberry", "banana", "grape", "orange"], ["cockroach", None, "fly", "frog"], ["scorpion", "bug", "bat", "spider"]]
im = cv2.imread(sys.argv[1], cv2.IMREAD_COLOR); H, W = im.shape[:2]; mn = im.min(2)
# 背景：從四邊往內連通的近白色（連同腳下很淡的影子）
sat = im.max(2).astype(int) - mn; white = ((mn > 232) & (sat < 14)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(white, connectivity=4); bgid = lab[0, 0]; bg = lab == bgid
for i in range(1, n):  # 被腳或觸角圍起來的空白也是背景；反光、翅膀的亮面留著（比純白暗一點或很小）
    if i != bgid and st[i, 4] > 160 and mn[lab == i].mean() > 251: bg |= lab == i
fg = (~bg).astype(np.uint8); n, lab, st, ce = cv2.connectedComponentsWithStats(fg, connectivity=8)
# 邊緣半透明：離背景 2.5 像素內的點，用附近內側的顏色算透明度，再把白色扣掉
d = cv2.distanceTransform(fg, cv2.DIST_L2, 5); band = (d > 0) & (d < 2.6); inner = np.where(d >= 2.6, mn, 255).astype(np.uint8); ref = np.minimum(cv2.erode(inner, np.ones((7, 7), np.uint8)), cv2.erode(mn, np.ones((3, 3), np.uint8))).astype(np.float32)
a = np.where(fg > 0, 1.0, 0.0).astype(np.float32); est = np.clip((254 - mn.astype(np.float32)) / np.maximum(254 - ref, 40), 0, 1); a[band] = est[band]
C = im.astype(np.float32); al = np.maximum(a, .04)[..., None]; F = np.clip((C - 255 * (1 - al)) / al, 0, 255); out = np.dstack([F, a * 255]).astype(np.uint8)
sheet = []
for r, row in enumerate(NAMES):
    for c, name in enumerate(row):
        if not name: continue
        # 主體可能稍微超出格子：取中心落在這一格的所有連通塊
        ids = [i for i in range(1, n) if st[i, 4] > 12 and int(ce[i][0] // (W / 4)) == c and int(ce[i][1] // (H / 3)) == r]
        m = np.isin(lab, ids); ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        p = np.zeros((y1 - y0 + 6, x1 - x0 + 6, 4), np.uint8); mm = m[y0:y1, x0:x1]; p[3:-3, 3:-3] = out[y0:y1, x0:x1]; p[3:-3, 3:-3, 3][~mm] = 0; h, w = p.shape[:2]; f = SIZE / max(h, w)  # 照原本的比例存（蝙蝠是寬的），畫面上用 object-fit 放進格子
        k = p.astype(np.float32); k[..., :3] *= k[..., 3:] / 255; k = cv2.resize(k, (round(w * f), round(h * f)), interpolation=cv2.INTER_AREA); A = k[..., 3:]; k[..., :3] = np.where(A > 0, k[..., :3] * 255 / np.maximum(A, 1), 0); q = np.clip(k, 0, 255).astype(np.uint8)
        cv2.imwrite(str(OUT / f"c-{name}.webp"), q, [cv2.IMWRITE_WEBP_QUALITY, 88]); print(name, (w, h), (OUT / f"c-{name}.webp").stat().st_size); t, l = (SIZE - q.shape[0]) // 2, (SIZE - q.shape[1]) // 2; sheet.append(cv2.copyMakeBorder(q, t, SIZE - t - q.shape[0], l, SIZE - l - q.shape[1], cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)))
if len(sys.argv) > 2:
    def over(q, col): A = q[..., 3:] / 255.; return (q[..., :3] * A + np.array(col) * (1 - A)).astype(np.uint8)
    cv2.imwrite(sys.argv[2], np.vstack([np.hstack([over(q, c) for q in sheet[i:i + 6]] + [np.zeros((SIZE, SIZE, 3), np.uint8)] * (6 - len(sheet[i:i + 6]))) for c in ((60, 58, 12), (222, 240, 250)) for i in (0, 6)]))
