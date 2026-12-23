"""主介面（首頁、房間、遊戲櫃）的介面素材：從美術包的 Lobby/Assets 去背、裁切、補好面板，輸出 src/hall/img。
用法：python3 tools/hall_art.py <Lobby/Assets 資料夾>。邊框類的圖在 src/hall/hall.css 用 border-image 拉長，切的位置（slice）跟著這裡的縮放倍數走。"""
import sys, pathlib
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
SRC = pathlib.Path(sys.argv[1]); R = pathlib.Path(__file__).resolve().parent.parent / "src" / "hall"; O = R / "img"; O.mkdir(parents=True, exist_ok=True)
op = lambda n: Image.open(SRC / n).convert("RGBA")

def clean(i):  # 去掉背景殘留的淡淡雜點，邊緣保留柔化
    a = np.array(i).astype(float); keep = nd.binary_dilation(a[..., 3] > 128, iterations=3)
    a[..., 3] = np.clip((a[..., 3] - 20) / 230, 0, 1) * 255 * keep; return Image.fromarray(a.astype(np.uint8))
def trim(i): return i.crop(i.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
def parts(i, m=2000):  # 同一張圖裡的各個零件，由上到下、由左到右
    l, n = nd.label(np.array(i)[..., 3] > 128); r = []
    for k, s in enumerate(nd.find_objects(l)):
        if (l[s] == k + 1).sum() > m: r.append((s[1].start - 3, s[0].start - 3, s[1].stop + 3, s[0].stop + 3))
    return [i.crop((max(b[0], 0), max(b[1], 0), b[2], b[3])) for b in sorted(r, key=lambda q: (q[1] // 300, q[0]))]
def save(n, i, k=1.0, q=88):
    i = i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS) if k != 1 else i
    i.save(O / (n + ".webp"), quality=q, method=6, alpha_quality=95); print(n, i.size, (O / (n + ".webp")).stat().st_size // 1024, "KB")

save("logo", trim(clean(op("01_Logo_Large.png"))), .74)
m = clean(op("02_Logo_Small.png")); save("mini", trim(m), .5)
a = np.array(m); l, n = nd.label(a[..., 3] > 128); k = int(np.argmax(nd.sum(a[..., 3] > 128, l, range(1, n + 1)))) + 1  # 小圖示只留元寶和撲克牌
a[..., 3] = np.where(nd.binary_dilation(l == k, iterations=3), a[..., 3], 0); save("icon", trim(Image.fromarray(a)), .36)
save("sign", trim(clean(op("03_Sign.png"))), .5)

# 面板：原圖中間有去背破掉的洞，補成均勻的底色
p = op("06_Panel.png"); a = np.array(p).astype(float); f = np.array([3, 42, 46.])
m = Image.new("L", p.size, 0); ImageDraw.Draw(m).rounded_rectangle((185, 290, 1263, 793), 30, fill=255); m = np.array(m.filter(ImageFilter.GaussianBlur(9))).astype(float)[..., None] / 255
al = a[..., 3:4] / 255; full = nd.binary_fill_holes(a[..., 3] > 128); inn = nd.binary_erosion(full, iterations=8)[..., None]
rgb = np.where(inn, a[..., :3] * al + f * (1 - al), a[..., :3]); rgb = rgb * (1 - m) + f * m
A = np.where(inn[..., 0], 255, np.clip((a[..., 3] - 20) / 230, 0, 1) * 255 * nd.binary_dilation(full, iterations=2))
pn = trim(Image.fromarray(np.dstack([rgb, A]).astype(np.uint8))); save("panel", pn, .75)
for n, i in zip(("b-red", "b-cream", "b-amber", "b-round"), parts(clean(op("07_Buttons_Amber.png")))): save(n, i, .62)
for n, i in zip(("f-tab", "f-cream", "f-dark", "f-card"), parts(clean(op("08_Frames.png")))): save(n, i, .62)
for n, i in zip(("clip", "ring", "crown", "bubble", "minus", "grip"), parts(clean(op("09_Parts.png")))): save(n, i, {"ring": .75, "clip": .4, "crown": .4, "minus": .36}.get(n, .5))

# 電腦玩家：八個機器人，拿掉外圈（畫面上和玩家用同一種頭像框）
k = 0
for n in ("10_Robots_A.png", "11_Robots_B.png"):
    for i in parts(clean(op(n))):
        s = min(i.size); c = i.crop(((i.width - s) // 2, (i.height - s) // 2, (i.width + s) // 2, (i.height + s) // 2)); e = round(s * .075); c = c.crop((e, e, s - e, s - e)).resize((240, 240), Image.LANCZOS)
        g = Image.new("RGBA", (240, 240), (6, 40, 40, 255)); g.alpha_composite(c); g.convert("RGB").save(R / "av" / f"bot-{k}.webp", quality=86, method=6); k += 1

# 街景：手機版整張用；電腦版把左右兩側的大招牌換回沒有招牌的街景，招牌另外切成單張（src/hall/hall.css 排在標誌周圍）
op("04_Street_Mobile.png").convert("RGB").save(O / "bg-m.webp", quality=82, method=6)
d = cv2.imread(str(SRC / "05_Street_Desktop.png")); prev = SRC.parent.parent / "Archive" / "Previous" / "02_Street_Desktop.png"; o = cv2.imread(str(prev))
w = np.zeros(d.shape[:2], np.float32); w[:, :440] = 1; w = cv2.GaussianBlur(w, (0, 0), 22)[..., None]
Image.fromarray(np.clip(d * (1 - w) + o * w, 0, 255).astype(np.uint8)[..., ::-1]).save(O / "bg-d.webp", quality=84, method=6)
L = lambda P: [(x / 4 + 195, y / 4 + 60) for x, y in P]; Q = lambda P: [((x - 680) / 4 + 1325, y / 4 + 75) for x, y in P]
E = lambda cx, cy, rx, ry: [(cx + rx * np.cos(t), cy + ry * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 160, endpoint=False)]
SG = dict(mic=L([(90, 180), (107, 122), (152, 82), (240, 57), (400, 40), (468, 52), (522, 97), (550, 170), (550, 570), (528, 628), (478, 672), (420, 688), (280, 712), (212, 710), (142, 678), (102, 625), (90, 570)]),
    spade=L([(140, 830), (167, 792), (225, 763), (520, 774), (573, 802), (606, 860), (608, 1160), (583, 1203), (533, 1230), (210, 1233), (167, 1203), (140, 1150)]), palette=L(E(323, 1546, 279, 265)),
    music=Q([(840, 180), (862, 132), (920, 95), (1230, 45), (1290, 48), (1333, 82), (1356, 140), (1356, 470), (1333, 528), (1283, 563), (940, 603), (887, 588), (852, 543), (840, 480)]),
    dice=Q([(1020, 630), (1238, 717), (1276, 772), (1280, 1010), (1260, 1058), (1060, 1156), (1020, 1163), (970, 1153), (792, 1058), (767, 1010), (767, 800), (792, 752)]), crown=Q(E(1058, 1475, 334, 279)))
for n, P in SG.items():  # 之後換成單獨畫的高解析度招牌時，直接換掉 s-*.webp
    P = np.array(P); x0, y0 = np.floor(P.min(0)).astype(int) - 3; x1, y1 = np.ceil(P.max(0)).astype(int) + 3; K = 4
    c = cv2.resize(d[y0:y1, x0:x1], None, fx=K, fy=K, interpolation=cv2.INTER_LANCZOS4); c = cv2.addWeighted(c, 1.6, cv2.GaussianBlur(c, (0, 0), 1.8), -.6, 0)
    m = np.zeros(c.shape[:2], np.uint8); cv2.fillPoly(m, [np.round((P - [x0, y0]) * K).astype(np.int32)], 255, cv2.LINE_AA)
    save("s-" + n, Image.fromarray(np.dstack([c[..., ::-1], cv2.GaussianBlur(m, (0, 0), 1.2)])), .62)
print("合計", sum(f.stat().st_size for f in O.glob("*.webp")) // 1024, "KB")
