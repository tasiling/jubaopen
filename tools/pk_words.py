"""撲克牌的大字（順子、鐵支、打槍、全下…，pw-*.webp）：和麻將的大字同一套做法（mj_words.py）。
用法：python3 tools/pk_words.py <@fontsource/yuji-boku 解開的資料夾> [預覽圖.png]"""
import sys
from pathlib import Path
import cv2, numpy as np
import mj_words as W
W.OUT = Path(__file__).resolve().parent.parent / "src/pk/img"
RED, GRN, BLU, PUR, AMB, PNK, GRY = ("#a30d0d", "#ff4a2a"), ("#0e6b3b", "#35d07f"), ("#164a9c", "#4aa0ff"), ("#5b1a9e", "#b06bff"), ("#8a4207", "#ffae3d"), ("#8a0f3c", "#ff5c8f"), ("#2f3d4a", "#7fa0b8")
WORDS = {"pair": ("一對", GRN), "twopair": ("兩對", GRN), "trips": ("三條", GRN), "straight": ("順子", GRN), "flush": ("同花", BLU), "house": ("葫蘆", BLU), "quads": ("鐵支", RED), "sflush": ("同花順", PUR),
         "win": ("贏", RED), "last": ("剩一張", PNK), "cover": ("蓋牌", GRY), "gun": ("打槍", RED), "homer": ("全壘打", AMB), "dragon": ("一條龍", PUR), "flush3": ("三同花", BLU), "straight3": ("三順子", GRN), "pairs6": ("六對半", AMB),
         "allin": ("全下", RED), "bj": ("黑傑克", PUR), "bust": ("爆牌", GRY), "half": ("十點半", AMB), "five": ("五小", BLU), "face5": ("人五小", PUR)}
prev = []
for k, (t, c) in WORDS.items():
    d, (w, h) = W.word(t, *c); z = (360 if len(t) < 3 else 320) / h; prev.append(W.save("pw-%s.webp" % k, d, round(w * z), round(h * z), 86))
print({f.name: f.stat().st_size for f in sorted(W.OUT.glob("pw-*.webp"))})
if len(sys.argv) > 2:
    bg = np.zeros((1960, 1700, 3), np.float32) + W.hx("#0f4d3b"); x, y = 10, 10
    for im in prev:
        h, w = im.shape[:2]; k = 190 / h; im = cv2.resize(im, (int(w * k), 190), interpolation=cv2.INTER_AREA); h, w = im.shape[:2]
        if x + w > 1690: x, y = 10, y + 196
        a = im[..., 3:].astype(np.float32) / 255; bg[y:y + h, x:x + w] = bg[y:y + h, x:x + w] * (1 - a) + im[..., :3] * a; x += w + 8
    cv2.imwrite(sys.argv[2], bg[:y + 200])
