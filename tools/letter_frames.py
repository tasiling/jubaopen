"""情書的外框、切角、按鈕底和花飾：全部是向量圖（SVG），產生 src/letter/frames.css。
花飾的線條描自使用者提供的信紙插圖，和插圖是同一種花紋。用法：python3 tools/letter_frames.py 去背資料夾"""
import sys, pathlib, urllib.parse
import numpy as np, cv2, potrace
from PIL import Image
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "letter" / "frames.css"; K = 6
im = Image.open(sys.argv[1] + "/sheet.png"); bg = Image.new("RGBA", im.size, (251, 240, 222, 255)); bg.alpha_composite(im)


def sil(box):  # 描邊圍起來的地方填滿，變成剪影
    g = np.array(bg.crop(box).convert("L").resize(((box[2] - box[0]) * K, (box[3] - box[1]) * K), Image.BICUBIC)).astype(np.float32)
    loc = cv2.GaussianBlur(cv2.dilate(g, np.ones((K * 5, K * 5))), (0, 0), K * 3)
    ln = cv2.morphologyEx(((loc - g) > 26).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3)))
    f = np.pad(ln, 1); h, w = f.shape; cv2.floodFill(f, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 2); s = (f[1:-1, 1:-1] != 2).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(s)
    for i in range(1, n):
        if st[i, 4] < 1400: s[lb == i] = 0
    return (cv2.GaussianBlur(s.astype(np.float32), (0, 0), 3.2) > .5).astype(np.uint8)


def path(s, ox=0, oy=0, d=0):
    o = ""; f = lambda p: f"{round(p.x / K - ox, d):g} {round(p.y / K - oy, d):g}"
    for c in potrace.Bitmap(s == 0).trace(turdsize=40, alphamax=1.2, opticurve=True, opttolerance=1.4):
        o += "M" + f(c.start_point) + "".join("L" + f(q.c) + "L" + f(q.end_point) if q.is_corner else "C" + f(q.c1) + " " + f(q.c2) + " " + f(q.end_point) for q in c.segments) + "Z"
    return o


S = sil((15, 15, 135, 135)); S[:, 692:] = 0; S[198:, 560:] = 0; S = np.triu(S); S |= S.T  # 沿對角線對稱
CORNER, FINE = path(S, 10, 9), path(S, 10, 9, 1)  # 108 × 108
A = S.copy(); n, lb, st, _ = cv2.connectedComponentsWithStats(A); k = lb[330 - 270 + 10, 330]; A = (lb == k).astype(np.uint8); x, y = st[k, 0] / K, st[k, 1] / K
ARM = path(A, x, y, 1); AW, AH = round(st[k, 2] / K, 1), round(st[k, 3] / K, 1)  # 一段捲葉，用在標題兩側
GOLD = '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfaa"/><stop offset=".45" stop-color="#b98647"/><stop offset=".6" stop-color="#e9c684"/><stop offset="1" stop-color="#a8743a"/></linearGradient>'


def uri(svg): return 'url("data:image/svg+xml,' + urllib.parse.quote(svg, safe=" =:/,;()'!*-_.~").replace("%22", "'") + '")'
def wrap(w, h, body, defs=""): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{body}</svg>'.replace('"', "'")
def scoop(W, H, o, r): a, b = W - o, H - o; return f"M{o + r} {o}H{a - r}A{r} {r} 0 0 0 {a} {o + r}V{b - r}A{r} {r} 0 0 0 {a - r} {b}H{o + r}A{r} {r} 0 0 0 {o} {b - r}V{o + r}A{r} {r} 0 0 0 {o + r} {o}Z"
def corners(W, H, o, s, col, op=1): return f'<g fill="{col}" opacity="{op}"><path id="c" d="{CORNER}" transform="translate({o} {o}) scale({s})"/><use href="#c" transform="translate({W}) scale(-1 1)"/><use href="#c" transform="translate(0 {H}) scale(1 -1)"/><use href="#c" transform="translate({W} {H}) scale(-1 -1)"/></g>'
def grad(i, a, b, c=None): return f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/>' + (f'<stop offset=".5" stop-color="{c}"/>' if c else "") + f'<stop offset="1" stop-color="{b}"/></linearGradient>'


F = {}
def panel(fill, line, inner, orn, op): return wrap(120, 120, f'<path d="{scoop(120, 120, 1.5, 9)}" fill="url(#f)" stroke="{line}" stroke-width="1.6"/><path d="{scoop(120, 120, 5, 8)}" fill="none" stroke="{inner}" stroke-width=".8" opacity=".55"/>' + corners(120, 120, 8, .21, orn, op), GOLD + grad("f", *fill))
F["panel"] = panel(("#42141f", "#2f0d17"), "url(#g)", "#d9ad6a", "#c99a58", .75)
F["pick"] = panel(("#4d1826", "#37101b"), "#ffe3a3", "#ffe3a3", "#f0cb85", 1)
F["on"] = panel(("#6a1d35", "#471224"), "#ff8db0", "#ffc2d3", "#ff9dbb", .95)
F["off"] = panel(("#33131c", "#2a0e16"), "#7d5a4b", "#7d5a4b", "#7d5a4b", .5)
def row(fill, line, inner): return wrap(60, 60, f'<path d="{scoop(60, 60, 1.5, 7)}" fill="url(#f)" stroke="{line}" stroke-width="1.5"/><path d="{scoop(60, 60, 4.5, 6)}" fill="none" stroke="{inner}" stroke-width=".8" opacity=".5"/>', GOLD + grad("f", *fill))  # 手機的玩家列比較矮，不放花飾
F["row"] = row(("#42141f", "#2f0d17"), "url(#g)", "#d9ad6a"); F["rowp"] = row(("#4d1826", "#37101b"), "#ffe3a3", "#ffe3a3"); F["rown"] = row(("#6a1d35", "#471224"), "#ff8db0", "#ffc2d3"); F["rowo"] = row(("#33131c", "#2a0e16"), "#7d5a4b", "#7d5a4b")
F["box"] = wrap(120, 120, '<rect x=".8" y=".8" width="118.4" height="118.4" rx="9" fill="#562033" fill-opacity=".55" stroke="#c96a84" stroke-width="1.4"/>' + corners(120, 120, 7, .22, "#c99a58", .8))
F["card"] = wrap(160, 160, f'<rect x="5" y="5" width="150" height="150" rx="7" fill="none" stroke="#b98a50" stroke-width="1"/><rect x="7.5" y="7.5" width="145" height="145" rx="5" fill="none" stroke="#b98a50" stroke-width=".6" opacity=".6"/>' + corners(160, 160, 9, .42, "#bd8f55", .85))
# 猜牌的小牌：左上角留給數字徽牌，其他三個角放花飾
F["deco"] = wrap(80, 80, '<rect x="1" y="1" width="78" height="78" rx="6.5" fill="none" stroke="#a8743a" stroke-width="1.6"/><rect x="4" y="4" width="72" height="72" rx="4" fill="none" stroke="#b98a50" stroke-width=".8" opacity=".8"/>' + f'<g fill="#b07f42"><path id="c" d="{CORNER}" transform="translate(74.5 5.5) scale(-.19 .19)"/><use href="#c" transform="translate(11.9 79.1) scale(.84 -.84)"/><use href="#c" transform="translate(68.1 79.1) scale(-.84 -.84)"/></g>')
# 數字徽牌：酒紅琺瑯、金邊，下緣收成一個小尖
def badge(a, b, rim, inn): return wrap(44, 56, f'<path d="M1.5 0H42.5V38C42.5 46 31 45 22 54.5C13 45 1.5 46 1.5 38Z" fill="url(#f)" stroke="{rim}" stroke-width="2.6"/><path d="M5.6 0V37.2C5.6 42.6 14.6 42 22 49.2C29.4 42 38.4 42.6 38.4 37.2V0" fill="none" stroke="{inn}" stroke-width="1" opacity=".75"/><path d="M22 40.2l2 2.6-2 2.6-2-2.6z" fill="{inn}"/>', GOLD + grad("f", a, b))
F["num"] = badge("#b52a56", "#6a1531", "url(#g)", "#f3cf92"); F["numo"] = badge("#6b5357", "#46343a", "#a98f6d", "#cbb08a")
def button(a, b, c, rim, inn): return wrap(120, 64, f'<path d="{scoop(120, 64, 1.5, 9)}" fill="{rim}"/><path d="{scoop(120, 64, 4.2, 8.4)}" fill="url(#f)" stroke="#5b1022" stroke-width=".8"/><path d="{scoop(120, 64, 7.4, 7.6)}" fill="none" stroke="{inn}" stroke-width="1" opacity=".8"/>', GOLD + grad("f", a, b, c))
F["btn"] = button("#b92755", "#96183f", "#ab204b", "url(#g)", "#ff9db9")
F["btnd"] = button("#4c2530", "#3b1a24", "#44202b", "#8a6a50", "#8a6a50")
F["tag"] = wrap(60, 40, f'<path d="{scoop(60, 40, 1, 5)}" fill="#341018" stroke="url(#g)" stroke-width="1.2"/>', GOLD)
F["tagr"] = wrap(60, 40, f'<path d="{scoop(60, 40, 1, 5)}" fill="#a91f4c" stroke="#ffb3c8" stroke-width="1.2"/>')
F["tago"] = wrap(60, 40, f'<path d="{scoop(60, 40, 1, 5)}" fill="#4a3b3b" stroke="#a08a7c" stroke-width="1.2"/>')
F["tagy"] = wrap(60, 40, f'<path d="{scoop(60, 40, 1, 5)}" fill="#5a3a12" stroke="#ffe3a3" stroke-width="1.2"/>')
F["back"] = wrap(90, 64, f'<rect x=".8" y=".8" width="88.4" height="62.4" rx="6" fill="#7c1f3a" stroke="url(#g)" stroke-width="1.6"/><rect x="5" y="5" width="80" height="54" rx="3" fill="none" stroke="#e0b878" stroke-width=".9"/>' + corners(90, 64, 6.5, .15, "#e0b878", .9), GOLD)
F["ava"] = wrap(40, 40, '<path d="M7.6 1.2H32.4L38.8 7.6V32.4L32.4 38.8H7.6L1.2 32.4V7.6Z" fill="none" stroke="url(#g)" stroke-width="2.4"/>', GOLD)  # 玩家頭像的切角金框
F["arm"] = wrap(AW, AH, f'<path d="{ARM}" fill="url(#g)"/>', GOLD)
F["vine"] = wrap(112, 108, f'<path d="{FINE}" fill="#742a40"/>')
css = "/* 情書的外框與花飾（向量）。由 tools/letter_frames.py 產生，不要手動改 */\n.ltx {\n" + "".join(f"  --f-{k}: {uri(v)};\n" for k, v in F.items()) + "}\n"
OUT.write_text(css, encoding="utf-8"); print(len(css), "bytes", {k: len(v) for k, v in F.items()}, AW, AH)
