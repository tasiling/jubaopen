"""情書插圖：把去背好的圖裁成網頁用的大小並壓縮。
用法：python3 tools/letter_art.py 去背資料夾（tools/letter_cut.py 的輸出） → src/letter/img/
豪華版的新圖：python3 tools/letter_art.py 豪華版去背資料夾 玫瑰花園原圖（資料夾裡有 jester.png 時只處理新圖）"""
import sys, os, pathlib
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1]; OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "letter" / "img"; OUT.mkdir(parents=True, exist_ok=True)
# 大圖：人物的水平中心、畫布寬（高是寬的 1.1 倍）；小頭像：左、上、邊長
BIG = {"guard": (372, 770), "priest": (354, 790), "baron": (340, 800), "maid": (308, 800), "prince": (388, 810), "king": (411, 880), "countess": (404, 850), "princess": (396, 830)}
HEAD = {"guard": (232, -6, 430), "priest": (140, -10, 410), "baron": (118, -8, 430), "maid": (78, -8, 430), "prince": (268, 36, 455), "king": (150, 22, 540), "countess": (240, 50, 500), "princess": (176, 6, 436)}


FULL, QF, HEADS, QH = (440, 484), 70, (150, 150), 74 # 人物大圖、小頭像的尺寸和品質（18 個角色加起來約 630 KB）


def box(im, x, y, w, h, size):
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); c.paste(im, (-x, -y)); return c.resize(size, Image.LANCZOS)


def save(im, name, q=80):
    f = OUT / (name + ".webp"); im.save(f, "WEBP", quality=q, alpha_quality=88, method=6); print(f"{f.name:16}{im.width}x{im.height}  {os.path.getsize(f) / 1024:.1f} KB")


# 豪華版新角色（tools/letter_cut.py --premium 的輸出）：人物的水平中心、畫布寬；小頭像以臉為中心（臉的 x、y、邊長）
BIG2 = {"jester": (378, 800), "assassin": (390, 820), "guard2": (352, 800), "cardinal": (390, 820), "baroness": (372, 800), "sycophant": (300, 800), "count": (360, 800), "constable": (370, 800), "dowager": (560, 1150), "bishop": (565, 1180)}
FACE2 = {"jester": (405, 270, 440), "assassin": (372, 250, 430), "guard2": (330, 240, 430), "cardinal": (372, 200, 430), "baroness": (380, 235, 430), "sycophant": (215, 190, 430), "count": (364, 200, 430), "constable": (339, 240, 430), "dowager": (586, 340, 620), "bishop": (560, 320, 620)}
def despill(im, k): # 去掉邊緣沾到的底色：藍底壓藍、綠底壓綠、洋紅底壓藍（金色本來就是藍最少）
    a = np.array(im.convert("RGBA")).astype(np.int16); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if k == "blue": a[..., 2] = np.minimum(b, np.maximum(r, g))
    if k == "green": a[..., 1] = np.minimum(g, np.maximum(r, b))
    if k == "magenta": a[..., 2] = np.minimum(b, g); a[..., 0] = np.minimum(r, np.maximum(g + 60, b))
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


if os.path.exists(f"{SRC}/jester.png"): # python3 tools/letter_art.py 豪華版去背資料夾 [玫瑰花園原圖]
    for n, (cx, w) in BIG2.items():
        im = Image.open(f"{SRC}/{n}.png"); h = round(w * 1.1)
        save(box(im, cx - w // 2, -8, w, h, FULL), n, QF)
        fx, fy, s = FACE2[n]; save(box(im, fx - s // 2, fy - round(s * .52), s, s, HEADS), n + "-s", QH)
    im = despill(Image.open(f"{SRC}/jesterseal.png"), "magenta"); save(im.resize((200, round(im.height * 200 / im.width)), Image.LANCZOS), "seal-jester", 82)
    # 粉紅信封拆成兩層：後面整個信封，前面只有下半的口袋（左右兩片和底下那片，V 字開口以下），信紙夾在中間
    im = despill(Image.open(f"{SRC}/envpink.png"), "green"); W, H = im.size; m = Image.new("L", (W * 4, H * 4), 0)
    ImageDraw.Draw(m).polygon([(v[0] * 4, v[1] * 4) for v in ((0, 288), (215, 443), (350, 443), (W, 288), (W, H), (0, H))], fill=255); m = m.resize((W, H), Image.LANCZOS)
    front = im.copy(); front.putalpha(Image.fromarray((np.array(im.getchannel("A")).astype(np.uint16) * np.array(m) // 255).astype(np.uint8)))
    size = (360, round(H * 360 / W)); save(im.resize(size, Image.LANCZOS), "envpink-back", 76); save(front.resize(size, Image.LANCZOS), "envpink-front", 76)
    for n, w in (("rose-big", 240), ("rose-bud", 150), ("rose-corner", 280), ("rose-row", 400)):
        im = despill(Image.open(f"{SRC}/{n}.png"), "blue"); save(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), n, 78)
    if len(sys.argv) > 2: g = Image.open(sys.argv[2]).convert("RGB").resize((1200, 675), Image.LANCZOS); g.save(OUT / "garden.webp", "WEBP", quality=62, method=6); print("garden.webp", g.size, round(os.path.getsize(OUT / "garden.webp") / 1024, 1), "KB")
    sys.exit()
for n, (cx, w) in BIG.items():
    im = Image.open(f"{SRC}/{n}.png"); h = round(w * 1.1)
    save(box(im, cx - w // 2, -8, w, h, FULL), n, QF)
    x, y, s = HEAD[n]; save(box(im, x, y, s, s, HEADS), n + "-s", QH)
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
