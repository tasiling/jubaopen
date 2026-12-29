"""異變奇談：把一個主題的產圖（全零給的圖，一張多格）切成遊戲用的圖。
用法：python3 tools/omen_cut.py 主題代號 圖片資料夾 [--only char] [--model 放大模型的資料夾]
  圖片檔名照產圖指令（例如 school-tile-1.png），每一格是哪個素材看 dev/omen-art/manifest.json。輸出到 src/omen/img/主題代號/：
  cover 封面、z-區域 背景、t-地點（大）、s-地點（地圖上的小圖）、e-事件、c-角色、f-角色小頭像、i-物品、o-關鍵物、back 還沒探索的地方、haunt 轉折、cardback 卡片背面
分格的圖一格只有四百多像素，手機上會糊，所以先放大兩倍再存。放大用 Real-ESRGAN 官方釋出的動畫模型（realesr-animevideov3-x2，pip install ncnn，
模型檔在 https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0 的 realesrgan-ncnn-vulkan 壓縮檔裡的 models/）；只會把線條變清楚，不會改內容。沒有模型就用一般放大。
地點圖最上面如果有一條空白的色帶（最早版的指令要求留的），會自動裁掉（只有深夜校園是這樣畫的）。角色小頭像的位置在 dev/omen-art/faces.json，換圖後要重新量。"""
import argparse, json, pathlib, sys
import numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(); ap.add_argument("theme"); ap.add_argument("src"); ap.add_argument("--only", default=""); ap.add_argument("--model", default="/tmp/up/m/models")
a = ap.parse_args(); SRC = pathlib.Path(a.src); OUT = ROOT / "src/omen/img" / a.theme; OUT.mkdir(parents=True, exist_ok=True)
MAN = json.loads((ROOT / "dev/omen-art/manifest.json").read_text(encoding="utf-8"))[a.theme]["sheets"]
FACE = json.loads((ROOT / "dev/omen-art/faces.json").read_text(encoding="utf-8")).get(a.theme, {})
NET = None
try:
    import ncnn
    m = pathlib.Path(a.model) / "realesr-animevideov3-x2"
    if m.with_suffix(".bin").exists():
        NET = ncnn.Net(); NET.opt.num_threads = 2; NET.load_param(str(m) + ".param"); NET.load_model(str(m) + ".bin")
except ImportError: pass
print("放大方式：", "Real-ESRGAN 動畫模型" if NET else "一般放大（找不到模型，圖會比較糊）")

def up2(im, tile=256, pad=12):
    if NET is None: return im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    s = np.asarray(im); H, W = s.shape[:2]; out = np.zeros((H * 2, W * 2, 3), np.uint8); p = np.pad(s, ((pad, pad), (pad, pad), (0, 0)), "edge")
    for y in range(0, H, tile):
        for x in range(0, W, tile):
            h, w = min(tile, H - y), min(tile, W - x); t = np.ascontiguousarray(p[y:y + h + 2 * pad, x:x + w + 2 * pad])
            mat = ncnn.Mat.from_pixels(t, ncnn.Mat.PixelType.PIXEL_RGB, t.shape[1], t.shape[0]); mat.substract_mean_normalize([], [1 / 255] * 3)
            ex = NET.create_extractor(); ex.input("data", mat); _, o = ex.extract("output")
            o = (np.clip(np.array(o).transpose(1, 2, 0), 0, 1) * 255 + 0.5).astype(np.uint8)
            out[y * 2:(y + h) * 2, x * 2:(x + w) * 2] = o[pad * 2:(pad + h) * 2, pad * 2:(pad + w) * 2]
    return Image.fromarray(out)
def lines(g, axis, n):  # 格子之間的深色間隔線：在等分的位置附近找最暗的一條，回傳每一格的起訖
    prof = g.mean(axis=axis); L = len(prof); cuts = [(0, 3)]
    for k in range(1, n):
        c = L * k / n; lo, hi = int(c - L * 0.02), int(c + L * 0.02); i = lo + int(prof[lo:hi].argmin()); th = prof[lo:hi].min() + 6; l = r = i
        while l > lo and prof[l - 1] < th: l -= 1
        while r < hi and prof[r + 1] < th: r += 1
        if r - l > L * 0.02: sys.exit("找不到乾淨的間隔線，請檢查這張圖的分格")
        cuts.append((l, r + 1))
    cuts.append((L - 3, L)); return [(cuts[i][1] + 2, cuts[i + 1][0] - 2) for i in range(n)]
BANDED = {"school"}  # 只有深夜校園是用要求留色帶的舊指令畫的；其他主題照整格切，不然天空、天花板會被當成色帶裁掉（遊樂園的摩天輪頂端就被切過）
def band(im):  # 上方的空白色帶有多高：沒有就回傳 0
    g = np.asarray(im.convert("L")).astype(float); H = g.shape[0]; edge = np.abs(np.diff(g, axis=0)).mean(axis=1); flat = np.abs(np.diff(g, axis=1)).mean(axis=1)
    y = 0
    while y < H * 0.24 and flat[y] < 1.35: y += 1
    if y < H * 0.05: return 0
    k = max(0, y - 6); return k + int(edge[k:y + 6].argmax()) + 3
def save(im, name, w, q, h=None):
    if im.width != w or h: im = im.resize((w, h or round(im.height * w / im.width)), Image.LANCZOS)
    im.save(OUT / (name + ".webp"), quality=q, method=6)
def square(im, fx, fy, s):  # 以臉為中心切正方形，超出去就往回推
    n = int(s * im.width); x = min(max(0, int(fx * im.width - n / 2)), im.width - n); y = min(max(0, int(fy * im.height - n / 2)), im.height - n); return im.crop((x, y, x + n, y + n))
done, bands = 0, []
for sh in MAN:
    kind = sh["file"].split("-")[1]
    if a.only and kind != a.only: continue
    f = next((p for p in SRC.glob(sh["file"] + ".*")), None)
    if not f: print("缺圖：", sh["file"]); continue
    im = Image.open(f).convert("RGB")
    if sh["cols"] * sh["rows"] == 1:
        c = sh["cells"][0]
        if c == "cover": save(im, "cover", min(im.width, 1500), 80)
        else: save(im, "z-" + c.split(".")[1], min(im.width, 1200), 72)
        done += 1; continue
    g = np.asarray(im.convert("L")).astype(float); X, Y = lines(g, 0, sh["cols"]), lines(g, 1, sh["rows"])
    for i, c in enumerate(sh["cells"]):
        x, y = X[i % sh["cols"]], Y[i // sh["cols"]]; cell = im.crop((x[0], y[0], x[1], y[1])); k, _, id = c.partition(".")
        if k == "tile":
            b = band(cell) if a.theme in BANDED else 0; bands.append((id, b)); cell = cell.crop((0, b, cell.width, cell.height)); big = up2(cell); save(big, "t-" + id, 800, 74); save(big, "s-" + id, 300, 76)
        elif k == "ev": save(up2(cell), "e-" + id, 840, 74)
        elif k in ("back", "haunt"): save(up2(cell), k, 900, 74)
        elif k == "ch": big = up2(cell); save(big, "c-" + id, 860, 78); save(square(big, *FACE.get(id, [0.5, 0.28, 0.54])), "f-" + id, 176, 84)
        elif k in ("item", "omen"): save(up2(cell), k[0] + "-" + id, 440, 78)
        elif k == "cardback":  # 只留卡片本身：找比底色亮的範圍
            q = np.asarray(cell.convert("L")).astype(float); on = q > np.median(q[:8]) + 45; r = np.where(on.sum(1) > 2)[0]; s = np.where(on.sum(0) > 2)[0]
            save(up2(cell.crop((s[0], r[0], s[-1] + 1, r[-1] + 1))), "cardback", 360, 78)
        done += 1
n = sum(p.stat().st_size for p in OUT.glob("*.webp")); print("切好 %d 個畫面，資料夾共 %d 個檔、%.1f MB" % (done, len(list(OUT.glob("*.webp"))), n / 1e6))
if bands: print("裁掉的空白色帶（像素）：", " ".join("%s %d" % b for b in bands))
