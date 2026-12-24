"""魔女的佳釀：八位玩家人物（主介面頭像 br-0～br-7），從兩張 2 欄 2 列的人物圖切成網頁用的檔案，輸出到 src/brew/img/。
原始整張圖不放進專案，只放切好的 webp。
  f0～f7：正方形頭像（畫面上裁成圓形，臉在正中間、頭頂到下巴完整）
  p0～p7：3:4 的直式半身像（榮譽榜的大張牌框用，臉和手上的東西都要看得到）
都照原圖的大小輸出，不放大也不縮小。換圖只要改下面的裁切表再重跑；主介面的 240×240 頭像接著跑 python3 tools/hall_av.py。
用法：python3 tools/brew_faces.py 第一張 第二張 [--sheet 總覽.jpg]
需要 numpy、Pillow。"""
import argparse, hashlib, io, pathlib, re
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "brew" / "img"

# ═════ 裁切表 ═════
# 每張 1024×1536，2 欄 2 列，每一格 512×768，中間是白色格線。座標都以「那一格的左上角」起算，單位是原圖的像素
# 編號：(第幾張, 欄, 列, 頭像 (中心 x, 中心 y, 邊長), 半身像 (左, 上, 寬))；半身像的高 = 寬 × 4 ÷ 3，寬要是 3 的倍數
# 頭像畫面上是圓形：臉放在圓心附近；帽子、頭髮比臉寬很多時，圓框可以切到帽緣或髮梢的末端，不能切到主要部分
FACES = [
    (0, 0, 0, (250, 156, 300), (7, 6, 498)),    # br-0 女鍋匠：短捲髮、小鐵鎚、銅鍋
    (0, 1, 0, (292, 206, 400), (7, 6, 498)),    # br-1 男吟遊詩人：羽毛貝雷帽、魯特琴
    (0, 0, 1, (240, 197, 340), (7, 30, 498)),   # br-2 女抄寫員：黑色齊瀏海鮑伯頭、厚書
    (0, 1, 1, (280, 205, 380), (7, 60, 498)),   # br-3 男廚師：白色頭巾、大湯勺
    (1, 0, 0, (295, 216, 420), (7, 6, 498)),    # br-4 女養蜂人：網紗帽、蜂蜜罐
    (1, 1, 0, (292, 245, 400), (7, 6, 498)),    # br-5 男馴鴉人：深棕亂捲髮、肩上的烏鴉
    (1, 0, 1, (272, 166, 320), (7, 6, 498)),    # br-6 女劍士：髮髻、鎖子甲、藍綠色披風
    (1, 1, 1, (235, 225, 420), (7, 6, 498)),    # br-7 男雜耍藝人：淺金短髮、格紋上衣、三顆彩球
]
CELL = (512, 768)
INSET = 6  # 每一格往內縮幾個像素：格線旁邊有半白的過渡和插畫自己的黑邊，裁切範圍不能碰到
NAMES = ["女鍋匠", "男吟遊詩人", "女抄寫員", "男廚師", "女養蜂人", "男馴鴉人", "女劍士", "男雜耍藝人"]


def save(im, name):
    b = io.BytesIO(); im.save(b, "WEBP", quality=84, method=6)
    (OUT / (name + ".webp")).write_bytes(b.getvalue())
    print(f"{name:5}{im.width:>5}x{im.height:<5}{len(b.getvalue()) / 1024:7.1f} KB")
    return b.getvalue()


def edge_white(a):  # 四邊最外面兩排有沒有白線：很亮又不太有顏色的點超過一成
    px = np.concatenate([a[:2].reshape(-1, 3), a[-2:].reshape(-1, 3), a[:, :2].reshape(-1, 3), a[:, -2:].reshape(-1, 3)]).astype(int)
    return ((px.min(1) > 205) & (px.max(1) - px.min(1) < 28)).mean() > .1


def cut(sheet, col, row, box, name):
    x0, y0 = col * CELL[0], row * CELL[1]; x, y, w, h = box
    assert INSET <= x and INSET <= y and x + w <= CELL[0] - INSET and y + h <= CELL[1] - INSET, f"{name} 的範圍 {box} 超出這一格（要留 {INSET} 像素）"
    im = sheet.crop((x0 + x, y0 + y, x0 + x + w, y0 + y + h))
    assert not edge_white(np.asarray(im)), f"{name} 的邊緣有白線"
    return im


def overview(ims, path):  # 16 張拼成一張：上排頭像（圓形範圍畫上細線），下排半身像
    cw, gap = 250, 12; ph = cw * 4 // 3
    out = Image.new("RGB", (8 * cw + 9 * gap, cw + ph + 3 * gap + 2 * 26), (24, 18, 14)); d = ImageDraw.Draw(out)
    for k, (f, p) in enumerate(ims):
        x = gap + k * (cw + gap)
        out.paste(f.resize((cw, cw), Image.LANCZOS), (x, gap + 26)); d.ellipse((x, gap + 26, x + cw - 1, gap + 26 + cw - 1), outline=(242, 187, 85), width=2)
        out.paste(p.resize((cw, ph), Image.LANCZOS), (x, 2 * gap + cw + 52))
        d.text((x + 4, gap + 6), f"f{k}  br-{k}  {f.width}x{f.height}", fill=(246, 231, 191)); d.text((x + 4, 2 * gap + cw + 32), f"p{k}  {p.width}x{p.height}", fill=(246, 231, 191))
    out.save(path, quality=90); print("總覽：", path)


ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("sheet1"); ap.add_argument("sheet2"); ap.add_argument("--sheet", help="16 張拼成一張的總覽圖（不要放進專案）")
args = ap.parse_args()
sheets = [Image.open(p).convert("RGB") for p in (args.sheet1, args.sheet2)]
for s in sheets: assert s.size == (CELL[0] * 2, CELL[1] * 2), f"人物圖要是 {CELL[0] * 2}×{CELL[1] * 2}，這張是 {s.size}"
OUT.mkdir(parents=True, exist_ok=True); done, data = [], b""
for k, (s, col, row, (cx, cy, side), (px, py, pw)) in enumerate(FACES):
    f = cut(sheets[s], col, row, (cx - side // 2, cy - side // 2, side, side), f"f{k}（{NAMES[k]}）")
    assert pw % 3 == 0, f"p{k} 的寬要是 3 的倍數，高才會剛好是 3:4"
    p = cut(sheets[s], col, row, (px, py, pw, pw * 4 // 3), f"p{k}（{NAMES[k]}）")
    data += save(f, f"f{k}") + save(p, f"p{k}"); done.append((f, p))
# 圖片網址帶內容雜湊（assets.js 的 PV），換圖後瀏覽器不會讀到舊的
js = ROOT / "src" / "brew" / "assets.js"; t = js.read_text(encoding="utf-8")
t2 = re.sub(r'PV = "[0-9a-f]*"', 'PV = "' + hashlib.sha1(data).hexdigest()[:8] + '"', t, count=1)
if t2 != t: js.write_text(t2, encoding="utf-8"); print("已更新 src/brew/assets.js 的 PV")
if args.sheet: overview(done, args.sheet)
