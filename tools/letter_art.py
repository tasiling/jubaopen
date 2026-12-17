"""情書插圖：把去背好的圖裁成網頁用的大小並壓縮。
用法：python3 tools/letter_art.py 去背資料夾（tools/letter_cut.py 的輸出） → src/letter/img/"""
import sys, os, pathlib
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1]; OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "letter" / "img"; OUT.mkdir(parents=True, exist_ok=True)
# 大圖：人物的水平中心、畫布寬（高是寬的 1.1 倍）；小頭像：左、上、邊長
BIG = {"guard": (372, 770), "priest": (354, 790), "baron": (340, 800), "maid": (308, 800), "prince": (388, 810), "king": (411, 880), "countess": (404, 850), "princess": (396, 830)}
HEAD = {"guard": (232, -6, 430), "priest": (140, -10, 410), "baron": (118, -8, 430), "maid": (78, -8, 430), "prince": (268, 36, 455), "king": (150, 22, 540), "countess": (240, 50, 500), "princess": (176, 6, 436)}


def box(im, x, y, w, h, size):
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); c.paste(im, (-x, -y)); return c.resize(size, Image.LANCZOS)


def save(im, name, q=80):
    f = OUT / (name + ".webp"); im.save(f, "WEBP", quality=q, alpha_quality=88, method=6); print(f"{f.name:16}{im.width}x{im.height}  {os.path.getsize(f) / 1024:.1f} KB")


for n, (cx, w) in BIG.items():
    im = Image.open(f"{SRC}/{n}.png"); h = round(w * 1.1)
    save(box(im, cx - w // 2, -8, w, h, (500, 550)), n, 78)
    x, y, s = HEAD[n]; save(box(im, x, y, s, s, (176, 176)), n + "-s", 80)
for n, w in (("envelope", 600), ("sheet", 517), ("seal", 200), ("shield", 120)):
    im = Image.open(f"{SRC}/{n}.png")
    if n == "envelope":  # 原圖是斜的，先轉正；要斜放的地方再用 CSS 轉
        im = im.rotate(-11.9, Image.BICUBIC, expand=True); im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 90 else 0).getbbox())
    save(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), n, 82)
# 玫瑰：從公主手上那朵裁下來（花、左邊三片葉子、一小段莖），不另外畫
im = Image.open(f"{SRC}/princess.png"); m = Image.new("L", im.size, 0)
ImageDraw.Draw(m).polygon([(70, 318), (281, 318), (281, 440), (232, 458), (186, 462), (163, 500), (70, 500)], fill=255)
r = Image.new("RGBA", im.size, (0, 0, 0, 0)); r.paste(im, (0, 0), m); k = cv2.connectedComponentsWithStats((np.array(r)[..., 3] > 30).astype(np.uint8)); n = 1 + k[2][1:, 4].argmax()
r.putalpha(Image.fromarray(np.where(cv2.dilate((k[1] == n).astype(np.uint8), np.ones((3, 3))) > 0, np.array(r)[..., 3], 0).astype(np.uint8))); r = r.crop(r.getchannel("A").getbbox()); save(r, "rose", 88)
