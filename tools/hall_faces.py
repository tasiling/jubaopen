"""主介面的玩家頭像：13道線索 cl-0～cl-7、眾說紛雲 my-0～my-7，直接從四張 2 欄 2 列的人物圖裁成 240×240 的方圖（畫面上再用 CSS 裁成圓形），
輸出 src/hall/av/<代號>.webp。只寫這 16 個檔案，其他頭像由 tools/hall_av.py 產生，不會動到。
原始整張圖不放進專案，只放切好的 webp。換圖只要改下面的裁切表再重跑，然後重建網站（圖片網址的 ?v= 由 build.py 算）。
用法：python3 tools/hall_faces.py 線索第一張 線索第二張 眾說紛雲第一張 眾說紛雲第二張 [--sheet 總覽.png]
需要 numpy、Pillow。"""
import argparse, io, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "hall" / "av"

# ═════ 裁切表 ═════
# 每張 1254×1254，2 欄 2 列，每一格 627×627，中間和四周是白色格線。座標以「那一格的左上角」起算，單位是原圖的像素
# 代號：(第幾張, 欄, 列, 圓心 x, 圓心 y, 半徑)；裁出來的正方形邊長 = 半徑 × 2
# 畫面上是圓形：臉放在圓心附近，頭頂到下巴要完整；帽子、頭髮比臉寬很多時，圓框可以切到帽緣或髮梢的末端，不能切到主要部分
FACES = {
    "cl-0": (0, 0, 0, 318, 283, 276),  # 女私家偵探：酒紅色寬帽、風衣
    "cl-1": (0, 1, 0, 301, 230, 222),  # 男電報員：綠色遮光帽、橘色捲髮、雀斑
    "cl-2": (0, 0, 1, 338, 242, 232),  # 女飛行員：飛行帽、護目鏡
    "cl-3": (0, 1, 1, 312, 232, 214),  # 男拳擊手：鼻梁貼布、高領毛衣
    "cl-4": (1, 0, 0, 345, 240, 234),  # 女化驗師：眼鏡、耳後的鉛筆
    "cl-5": (1, 1, 0, 290, 235, 228),  # 男爵士鼓手：油頭、小鬍子、耳後的鼓棒
    "cl-6": (1, 0, 1, 313, 256, 246),  # 女計程車司機：黑白格紋帽、金色捲髮
    "cl-7": (1, 1, 1, 342, 222, 214),  # 男大學生：黑色捲髮
    "my-0": (2, 0, 0, 320, 202, 192),  # 女偵探：淺金短髮、珍珠耳環
    "my-1": (2, 1, 0, 315, 227, 220),  # 男警探：紳士帽、鬍渣
    "my-2": (2, 0, 1, 318, 213, 206),  # 女電話接線生：耳機、黑長髮
    "my-3": (2, 1, 1, 313, 200, 193),  # 男鎖匠：深色捲髮
    "my-4": (3, 0, 0, 316, 228, 220),  # 女考古學者：磚紅色頭巾、捲髮辮
    "my-5": (3, 1, 0, 318, 210, 194),  # 男鐘錶匠：淺金色頭髮
    "my-6": (3, 0, 1, 316, 194, 186),  # 女機車信差：極短髮
    "my-7": (3, 1, 1, 346, 198, 190),  # 男密碼專家：後髻、鬍子
}
NAMES = ["女私家偵探", "男電報員", "女飛行員", "男拳擊手", "女化驗師", "男爵士鼓手", "女計程車司機", "男大學生",
         "女偵探", "男警探", "女電話接線生", "男鎖匠", "女考古學者", "男鐘錶匠", "女機車信差", "男密碼專家"]
CELL = 627
INSET = 6  # 每一格往內縮幾個像素：格線寬 2～3 像素，旁邊還有半白的過渡，裁切範圍不能碰到
SIZE = 240


def edge_white(a):  # 四邊最外面兩排有沒有白線：很亮又不太有顏色的點超過一成（衣服的米白色偏黃，不會算進來）
    return any(((e.min(-1) > 205) & (e.max(-1) - e.min(-1) < 28)).mean() > .1 for e in (a[:2], a[-2:], a[:, :2], a[:, -2:]))


def cut(sheets, key):
    s, col, row, cx, cy, r = FACES[key]; x, y = cx - r, cy - r
    assert min(x, y) >= INSET and max(x, y) + 2 * r <= CELL - INSET, f"{key} 的範圍超出這一格（要留 {INSET} 像素）：左 {x}、上 {y}、邊長 {2 * r}"
    im = sheets[s].crop((col * CELL + x, row * CELL + y, col * CELL + x + 2 * r, row * CELL + y + 2 * r))
    assert not edge_white(np.asarray(im).astype(int)), f"{key} 的邊緣有白線"
    assert 2 * r >= SIZE, f"{key} 裁得太小，會放大變糊"
    return im.resize((SIZE, SIZE), Image.LANCZOS)


def font(px):  # 總覽上的中文字：找得到字體才寫名稱，找不到就只寫代號
    for p in ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", "/System/Library/Fonts/PingFang.ttc"):
        if pathlib.Path(p).exists(): return ImageFont.truetype(p, px, index=3 if "Noto" in p else 0), True
    return ImageFont.load_default(px), False


def overview(paths, out):  # 16 張裁成圓形拼成一張（4 欄 4 列），讀的是存好的 webp，看到的就是玩家看到的
    gap, lab = 36, 46; f, zh = font(24); W = 4 * SIZE + 5 * gap; H = 4 * (SIZE + lab) + 5 * gap
    im = Image.new("RGB", (W, H), (38, 30, 26)); d = ImageDraw.Draw(im); m = Image.new("L", (SIZE * 4,) * 2, 0)
    ImageDraw.Draw(m).ellipse((0, 0, SIZE * 4 - 1, SIZE * 4 - 1), fill=255); m = m.resize((SIZE, SIZE), Image.LANCZOS)
    for k, p in enumerate(paths):
        x, y = gap + k % 4 * (SIZE + gap), gap + k // 4 * (SIZE + lab + gap)
        im.paste(Image.open(p).convert("RGB"), (x, y), m)
        d.text((x + SIZE / 2, y + SIZE + 28), (NAMES[k] + "　" if zh else "") + p.stem, font=f, fill=(246, 231, 191), anchor="mm")
    im.save(out); print("總覽：", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sheets", nargs=4, metavar="人物圖", help="13道線索第一張、第二張、眾說紛雲第一張、第二張"); ap.add_argument("--sheet", help="16 張裁成圓形的總覽圖（不要放進專案）")
    args = ap.parse_args(); sheets = [Image.open(p).convert("RGB") for p in args.sheets]; done = []
    for p, s in zip(args.sheets, sheets): assert s.size == (CELL * 2, CELL * 2), f"人物圖要是 {CELL * 2}×{CELL * 2}，{p} 是 {s.size}"
    for key in FACES:
        b = io.BytesIO(); cut(sheets, key).save(b, "WEBP", quality=86, method=6); (OUT / (key + ".webp")).write_bytes(b.getvalue()); done.append(OUT / (key + ".webp"))
        print(f"{key}  {len(b.getvalue()) / 1024:5.1f} KB")
    if args.sheet: overview(done, args.sheet)
