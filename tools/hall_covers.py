"""遊戲封面：12 張拼圖，每張四款（左上、右上、左下、右下），切成單張並輸出兩種大小。
src/hall/covers/<遊戲代號>.webp 給「現在要玩」的大圖，<遊戲代號>-s.webp 給遊戲櫃的卡片。用法：python3 tools/hall_covers.py <放 Cover_01.png 到 Cover_12.png 的資料夾>
單獨換一款封面：直接放同名的 .webp 和 -s.webp"""
import sys, pathlib
import numpy as np
from PIL import Image
SRC = pathlib.Path(sys.argv[1]); O = pathlib.Path(__file__).resolve().parent.parent / "src" / "hall" / "covers"; O.mkdir(parents=True, exist_ok=True)
ORDER = """kill relay keyword guess | quiz hum emoji fill | cards bingo timeline draw | telephone undercover justone dice | liarbar roach phantom uno | nimmt muffin halli evolution
| island pandemic big2 sevens | fishing chinese holdem blackjack | tenhalf mjtw mjjp abraca | clues13 mystery cheaty quacks | brew letter splendor azul | modernart boss masq fengsheng""".split("|")
def cut(a, axis):  # 找中間那條白色分隔線的位置
    m = a.min(2).mean(axis); n = len(m); c = [i for i in range(n // 2 - 20, n // 2 + 20) if m[i] > 200]; return (min(c) - 3, max(c) + 4) if c else (n // 2 - 3, n // 2 + 3)
t = 0
for k, row in enumerate(ORDER):
    im = Image.open(SRC / f"Cover_{k+1:02d}.png").convert("RGB"); a = np.array(im); x0, x1 = cut(a, 0); y0, y1 = cut(a, 1); W, H = im.size; names = row.split(); assert len(names) == 4
    for n, b in zip(names, ((3, 3, x0, y0), (x1, 3, W - 3, y0), (3, y1, x0, H - 3), (x1, y1, W - 3, H - 3))):
        c = im.crop(b); r = 1.5; w = min(c.width, round(c.height * r)); h = min(c.height, round(c.width / r)); c = c.crop(((c.width - w) // 2, (c.height - h) // 2, (c.width + w) // 2, (c.height + h) // 2))
        c.resize((750, 500), Image.LANCZOS).save(O / f"{n}.webp", quality=84, method=6); c.resize((456, 304), Image.LANCZOS).save(O / f"{n}-s.webp", quality=82, method=6); t += 1
    print(k + 1, (x0, x1, y0, y1), names)
f = list(O.glob("*.webp")); print(t, "款；大圖平均", sum(x.stat().st_size for x in f if not x.stem.endswith("-s")) // t // 1024, "KB，小圖平均", sum(x.stat().st_size for x in f if x.stem.endswith("-s")) // t // 1024, "KB")
