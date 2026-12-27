"""主介面的玩家頭像：把各款遊戲給玩家用的頭像，裁成同一種 240×240 的方圖（畫面上再用 CSS 裁成圓形）。
透明背景的補上底色；人物的頭落在圓心附近。輸出 src/hall/av/<代號>.webp
用法：python3 tools/hall_av.py（各款遊戲換了頭像，或新增一組頭像時重跑；清單同時寫在 src/hall/avatars.js 的 GROUPS）"""
import pathlib
from PIL import Image, ImageDraw, ImageFilter
R = pathlib.Path(__file__).resolve().parent.parent / "src"; O = R / "hall" / "av"; O.mkdir(parents=True, exist_ok=True)
S = 240

def ground(a, b):  # 中間亮、外圍暗的底色
    g = Image.new("RGB", (S, S), b); m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).ellipse((20, 6, S - 20, S - 34), fill=255)
    g.paste(Image.new("RGB", (S, S), a), (0, 0), m.filter(ImageFilter.GaussianBlur(46))); return g.convert("RGBA")

def head(i, top=0.0, h=1.0, cx=0.5):  # 從上緣 top 開始取高度比例 h 的正方形
    s = round(i.height * h); x = round(i.width * cx - s / 2); y = round(i.height * top)
    c = Image.new("RGBA", (s, s), (0, 0, 0, 0)); c.paste(i, (-x, -y)); return c

def save(n, i, bg=None, pad=0):
    i = i.convert("RGBA").resize((S - 2 * pad,) * 2, Image.LANCZOS); g = ground(*bg) if bg else Image.new("RGBA", (S, S), (0, 0, 0, 255))
    g.alpha_composite(i, (pad, pad)); g.convert("RGB").save(O / (n + ".webp"), quality=86, method=6)

def bb(i): return i.crop(i.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
op = lambda p: Image.open(R / p).convert("RGBA")

AB = [("#ffe9b0", "#e2a33c"), ("#e6dcff", "#8b74c9"), ("#d8f0ff", "#5a9fc4"), ("#ffd9c4", "#d77a4e"), ("#d9f3d4", "#6aa860"), ("#ffd3df", "#cf6d8d"), ("#cdf3ec", "#4fa79a")]
for k in range(7):
    i = bb(op(f"abraca/img/avatar-0{k+1}-idle.webp")); save(f"ab-{k}", head(i, *[(0, .62), (0, .62), (0, .62), (0, .6), (0, .62), (0, .62), (0, .62)][k]), AB[k], 6)
for k in range(8): i = bb(op(f"cheaty/img/p-{k}.webp")); save(f"cm-{k}", head(i, 0, .8), ("#f6e3b4", "#a9762c"), 8)
for k in range(8): save(f"mq-{k}", op(f"masq/img/g-{k}.webp"))
for k in range(8): save(f"ma-{k}", op(f"modernart/img/c-p{k}.webp"))
for n in ("badger", "cat", "fox", "hare", "hedgehog", "owl"): i = op(f"quacks/img/portraits/{n}.webp"); save(f"qk-{n}", i, ("#e8d6a8", "#6d5426"))
for k in range(8): save(f"sp-{k}", op(f"splendor/img/player-{k}.webp"), ("#d9c29a", "#5e4526"))
for k in range(4): save(f"sm-{k}", op(f"splendor/img/merchant-{k}.webp"), ("#d9c29a", "#5e4526"))
for k in range(8): save(f"ev-{k}", op(f"evolution/img/f{k}.webp"))
for k in range(8): save(f"is-{k}", op(f"island/img/f{k}.webp"))
for k in range(8): save(f"hx-{k}", op(f"heist/img/av-{k}.webp"))
for k in range(8): save(f"br-{k}", op(f"brew/img/f{k}.webp"))  # 魔女的佳釀的八位玩家人物（tools/brew_faces.py 切的）
for k in range(8):
    i = bb(op(f"azulx/img/em-{k}.webp")); h = max(i.size); c = Image.new("RGBA", (h, h), (0, 0, 0, 0)); c.paste(i, ((h - i.width) // 2, (h - i.height) // 2)); save(f"az-{k}", c, ("#3a6070", "#10212c"), 14)
print(len(list(O.glob("*.webp"))), "個，共", sum(f.stat().st_size for f in O.glob("*.webp")) // 1024, "KB")
