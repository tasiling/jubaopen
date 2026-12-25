"""吹牛骰、騙子酒吧的圖（src/bar/img/）：骰子、骰盅、彈巢（bar_art/ray.c 立體算圖）、騙子酒吧的牌（自己畫的向量圖）、木桌、大字。
字型：角標 Roboto Slab（OFL，npm 的 @fontsource/roboto-slab）、大字 Yuji Boku（OFL，@fontsource/yuji-boku）。
用法：python3 tools/bar_art.py <@fontsource/yuji-boku 解開的資料夾> <@fontsource/roboto-slab 解開的資料夾> [只做哪些：dice,cup,cyl,cards,wood,words]"""
import math, subprocess, sys, tempfile
from pathlib import Path
import cv2, numpy as np
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
import mj_words as W
HERE = Path(__file__).resolve().parent; OUT = HERE.parent / "src/bar/img"; OUT.mkdir(parents=True, exist_ok=True); W.OUT = OUT
SLAB = TTFont(sys.argv[2] + "/files/roboto-slab-latin-800-normal.woff2"); GS, CM = SLAB.getGlyphSet(), SLAB.getBestCmap()
ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else ["dice", "cup", "cyl", "cards", "wood", "words"]
TMP = Path(tempfile.mkdtemp())


def webp(name, im, q): cv2.imwrite(str(OUT / name), im, [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, im.shape[1], im.shape[0], (OUT / name).stat().st_size)


def ray(obj, w, h, a1, a2=0, yaw=0, el=60, zoom=1):
    exe = TMP / "ray"
    if not exe.exists(): subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-fopenmp", str(HERE / "bar_art/ray.c"), "-lm", "-o", str(exe)], check=True)
    o = TMP / "o.rgba"; subprocess.run([str(exe), obj, str(w), str(h), str(a1), str(a2), str(o), str(yaw), str(el), str(zoom)], check=True)
    return np.fromfile(o, np.uint8).reshape(h, w, 4)[..., [2, 1, 0, 3]].copy()


def raster(svg, w, h):
    p = subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), "-f", "png"], input=svg.encode(), capture_output=True, check=True).stdout
    return cv2.imdecode(np.frombuffer(p, np.uint8), cv2.IMREAD_UNCHANGED)


if "dice" in ONLY:  # 6 欄是點數；前三列是轉不同角度的立體骰子（排成一排才不會每顆一樣）、第四列是正上方看的（小顆、按鈕用）
    webp("dice.webp", np.vstack([np.hstack([ray("die", 144, 144, v, 0, y, 60) for v in range(1, 7)]) for y in (-15, 8, 23)] + [np.hstack([ray("die", 144, 144, v, 1, 0, 82, 1.12) for v in range(1, 7)])]), 88)
if "cup" in ONLY: webp("cup.webp", ray("cup", 232, 252, 0, 0, 0, 24, 1.0), 88)
if "cyl" in ONLY: webp("cyl.webp", np.hstack([ray("cyl", 208, 208, k, 0, 0, 90) for k in range(7)]), 86)


# ═════════ 騙子酒吧的牌 ═════════
def glyph(ch, x, y, h):  # 角標：左上角在 (x, y)、高 h
    g = GS[CM[ord(ch)]]; b = BoundsPen(GS); g.draw(b); x0, y0, x1, y1 = b.bounds; k = h / (y1 - y0); p = SVGPathPen(GS); g.draw(TransformPen(p, (k, 0, 0, -k, x - x0 * k, y + y1 * k))); return p.getCommands(), (x1 - x0) * k


CR = '<path d="M-52 34 L-60 -22 L-34 2 L-24 -40 L0 -6 L24 -40 L34 2 L60 -22 L52 34Z" fill="url(#g)" stroke="{k}" stroke-width="4" stroke-linejoin="round"/>'
CROWN = (CR + '<path d="M-44 24 L-49 -4 L-31 12 L-22 -20 L0 10 L22 -20 L31 12 L49 -4 L44 24Z" fill="{c}" opacity=".85"/><rect x="-55" y="28" width="110" height="19" rx="6" fill="url(#g)" stroke="{k}" stroke-width="4"/>'
         + "".join('<circle cx="%d" cy="%d" r="%s" fill="url(#g)" stroke="{k}" stroke-width="3.5"/>' % p for p in ((-60, -26, 7), (-24, -45, 7), (24, -45, 7), (60, -26, 7)))
         + "".join('<ellipse cx="%d" cy="37.5" rx="6" ry="5" fill="%s" stroke="{k}" stroke-width="2"/>' % p for p in ((-36, "#e23b3b"), (0, "#4aa5ff"), (36, "#e23b3b"))) + '<path d="M0 -36 L9 -20 L0 -4 L-9 -20Z" fill="#fff6d8" stroke="{k}" stroke-width="3"/>')
def rose():  # 玫瑰：一圈圈往裡面轉的花瓣
    s = '<path d="M-46 30 C-74 26 -78 46 -62 58 C-48 62 -34 52 -28 40Z M46 30 C74 26 78 46 62 58 C48 62 34 52 28 40Z" fill="#2f6b46" stroke="{k}" stroke-width="3.5"/><path d="M-60 52 L-34 38 M60 52 L34 38" stroke="{k}" stroke-width="2.4"/>'
    for r, n, off, c in ((44, 5, .2, "#a3142f"), (31, 5, .85, "#c42643"), (19, 4, .3, "#dc4560")):
        for i in range(n):
            a = off + i * 2 * math.pi / n; x, y = math.cos(a) * r * .52, math.sin(a) * r * .52
            s += '<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" transform="rotate(%.0f %.1f %.1f)" fill="%s" stroke="{k}" stroke-width="3"/>' % (x, y, r * .60, r * .74, math.degrees(a), x, y, c)
    return s + '<path d="M-9 2 C-9 -10 9 -10 9 1 C9 10 -4 10 -4 3 C-4 -2 4 -2 4 2" fill="#ef6f84" stroke="{k}" stroke-width="3" stroke-linecap="round"/>'
SPADE = ('<path d="M0 -62 C-14 -34 -58 -14 -58 20 C-58 46 -24 50 -10 28 C-10 46 -18 56 -28 62 L28 62 C18 56 10 46 10 28 C24 50 58 46 58 20 C58 -14 14 -34 0 -62Z" fill="{c}" stroke="{k}" stroke-width="4"/>'
         '<path d="M0 -44 C-12 -22 -45 -6 -45 18 C-45 34 -22 36 -8 14 M0 -44 C12 -22 45 -6 45 18 C45 34 22 36 8 14" fill="none" stroke="url(#g)" stroke-width="3.6" stroke-linecap="round"/>'
         '<path d="M0 -24 L7 -5 L27 -4 L11 8 L17 27 L0 16 L-17 27 L-11 8 L-27 -4 L-7 -5Z" fill="url(#g)" stroke="{k}" stroke-width="2.6" stroke-linejoin="round"/>')
JEST = ('<path d="M-42 26 C-50 -10 -74 -14 -80 8 C-84 -34 -46 -52 -22 -22 C-20 -50 -8 -64 6 -70 C4 -52 14 -36 22 -22 C46 -52 84 -34 80 8 C74 -14 50 -10 42 26Z" fill="#7a2bb0" stroke="{k}" stroke-width="4" stroke-linejoin="round"/>'
        '<path d="M-42 26 C-50 -10 -74 -14 -80 8 C-84 -34 -46 -52 -22 -22 C-12 -10 -14 8 -14 26Z" fill="#d9a12e" stroke="{k}" stroke-width="4" stroke-linejoin="round"/><path d="M42 26 C50 -10 74 -14 80 8 C84 -34 46 -52 22 -22 C12 -10 14 8 14 26Z" fill="#c42643" stroke="{k}" stroke-width="4" stroke-linejoin="round"/>'
        + "".join('<circle cx="%d" cy="%d" r="9" fill="url(#g)" stroke="{k}" stroke-width="3.5"/><path d="M%d %d h9" stroke="{k}" stroke-width="2.4"/>' % (x, y, x - 4.5, y + 2) for x, y in ((-80, 14), (7, -72), (80, 14)))
        + '<path d="M-48 24 L-36 46 L-24 28 L-12 48 L0 28 L12 48 L24 28 L36 46 L48 24 C30 14 -30 14 -48 24Z" fill="#fff3cf" stroke="{k}" stroke-width="4" stroke-linejoin="round"/>')
DEVIL = ('<path d="M-50 -18 C-78 -28 -80 -58 -62 -74 C-62 -52 -46 -44 -28 -44 C-12 -52 12 -52 28 -44 C46 -44 62 -52 62 -74 C80 -58 78 -28 50 -18 C54 18 34 50 0 66 C-34 50 -54 18 -50 -18Z" fill="url(#d)" stroke="#ffb04a" stroke-width="3.6" stroke-linejoin="round"/>'
         '<path d="M-38 -10 C-24 -14 -12 -6 -8 4 C-22 10 -34 4 -38 -10Z M38 -10 C24 -14 12 -6 8 4 C22 10 34 4 38 -10Z" fill="#ffe27a"/><path d="M-26 24 C-10 34 10 34 26 24 C20 44 -20 44 -26 24Z" fill="#1c0205" stroke="#ffb04a" stroke-width="2.6"/><path d="M-15 29 l4 8 l5 -7 M15 29 l-4 8 l-5 -7" fill="#fff3cf"/>')
MASK = '<path d="M0 -8 C-18 -28 -58 -30 -78 -14 C-76 16 -56 34 -34 32 C-18 30 -10 14 0 14 C10 14 18 30 34 32 C56 34 76 16 78 -14 C58 -30 18 -28 0 -8Z M-56 0 C-46 -12 -28 -10 -18 4 C-30 14 -48 14 -56 0Z M56 0 C46 -12 28 -10 18 4 C30 14 48 14 56 0Z" fill="url(#g)" fill-rule="evenodd" stroke="#3a1106" stroke-width="3" stroke-linejoin="round"/>'
DEF = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#f0b740"/><stop offset="1" stop-color="#a8660f"/></linearGradient><linearGradient id="p" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#efdcb4"/></linearGradient><radialGradient id="k" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#6b0f12"/><stop offset=".55" stop-color="#2c0507"/><stop offset="1" stop-color="#110203"/></radialGradient><radialGradient id="b" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#8d2418"/><stop offset=".6" stop-color="#561009"/><stop offset="1" stop-color="#2d0604"/></radialGradient><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a2c"/><stop offset="1" stop-color="#8a0a10"/></linearGradient></defs>'
def burst(c, op, n=36, r0=30, r1=88): return '<g fill="%s" opacity="%s">' % (c, op) + "".join('<path d="M%.1f %.1f L%.1f %.1f L%.1f %.1fZ"/>' % (r0 * math.cos(a), r0 * math.sin(a), r1 * math.cos(a - .045), r1 * math.sin(a - .045) * 1.12, r1 * math.cos(a + .045), r1 * math.sin(a + .045) * 1.12) for a in (i * 2 * math.pi / n for i in range(n))) + "</g>"


def card(ch, em, ink, soft, devil=False, word=None):
    d, w = glyph(ch, 0, 0, 50); fr = "#ffb04a" if devil else ink; h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 322">' + DEF
    h += '<rect x="1" y="1" width="222" height="320" rx="20" fill="%s"/><rect x="1.75" y="1.75" width="220.5" height="318.5" rx="19.5" fill="none" stroke="%s" stroke-width="1.5"/>' % (("url(#k)", "#7a2a14") if devil else ("url(#p)", "#b99a5e"))
    h += '<rect x="9" y="9" width="206" height="304" rx="13" fill="none" stroke="%s" stroke-width="2.4" opacity=".8"/>' % fr
    h += '<g transform="translate(112 161)"><ellipse rx="86" ry="96" fill="%s" opacity="%s"/>%s<ellipse rx="86" ry="96" fill="none" stroke="%s" stroke-width="2" opacity=".55"/></g>' % (soft, ".5" if devil else ".55", burst(fr, ".20" if devil else ".13"), fr)
    h += '<g transform="translate(112 %d) scale(%s)">%s</g>' % (163 if ch != "A" else 161, .8 if ch == "J" else 1.06, em.replace("{c}", soft if ch == "K" and not devil else ink).replace("{k}", "#2a1206"))
    if ch != "J":
        for t in ('translate(18 20)', 'translate(206 302) rotate(180)'): h += '<path transform="%s" d="%s" fill="%s"/>' % (t, d, "#ffce6a" if devil else ink)
    else:  # 鬼牌：角上直排 JOKER
        for t in ('translate(19 20)', 'translate(205 302) rotate(180)'):
            y = 0
            for c in "JOKER": dd, ww = glyph(c, 0, 0, 19); h += '<path transform="%s translate(%.1f %d)" d="%s" fill="%s"/>' % (t, (18 - ww) / 2, y, dd, ink); y += 23.5
    return raster(h + "</svg>", 896, 1288)


def back():
    h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 322">' + DEF + '<rect x="1" y="1" width="222" height="320" rx="20" fill="#f4e6c6"/><rect x="1.75" y="1.75" width="220.5" height="318.5" rx="19.5" fill="none" stroke="#b99a5e" stroke-width="1.5"/><clipPath id="q"><rect x="10" y="10" width="204" height="302" rx="12"/></clipPath><rect x="10" y="10" width="204" height="302" rx="12" fill="url(#b)"/><g clip-path="url(#q)" stroke="#e6a54a" stroke-width="1.5" opacity=".62">'
    for i in range(-14, 24): h += '<path d="M%d 0 l322 322 M%d 0 l-322 322"/>' % (i * 22, i * 22)
    h += '</g><g clip-path="url(#q)" fill="#f2c069" opacity=".85">' + "".join('<circle cx="%d" cy="%d" r="2.3"/>' % (x * 11, y * 11) for x in range(21) for y in range(30) if (x + y) % 2 == 0) + "</g>"
    h += '<rect x="17" y="17" width="190" height="288" rx="8" fill="none" stroke="url(#g)" stroke-width="3"/><g transform="translate(112 161)"><path d="M0 -96 L74 0 L0 96 L-74 0Z" fill="#3a0805" stroke="url(#g)" stroke-width="4"/><path d="M0 -82 L63 0 L0 82 L-63 0Z" fill="none" stroke="#e6a54a" stroke-width="1.5"/><g transform="scale(.62) translate(0 -2)">' + MASK + '</g><path d="M0 -58 l5 12 l12 5 l-12 5 l-5 12 l-5 -12 l-12 -5 l12 -5Z M0 34 l5 12 l12 5 l-12 5 l-5 12 l-5 -12 l-12 -5 l12 -5Z" fill="url(#g)" transform="translate(0 -2) scale(.8)"/></g>'
    return raster(h + "</svg>", 896, 1288)


if "cards" in ONLY:  # 8 欄：K Q A 鬼 惡魔K 惡魔Q 惡魔A 牌背
    INK = dict(K=("#17356f", "#a9c0ea"), Q=("#8f1230", "#f0bcc4"), A=("#1d2027", "#c9c4b8"), J=("#4d1a7c", "#d9bdf0"))
    L = [card("K", CROWN, *INK["K"]), card("Q", rose(), *INK["Q"]), card("A", SPADE, *INK["A"]), card("J", JEST, *INK["J"])] + [card(c, DEVIL, "#ffce6a", "#a3141a", True) for c in "KQA"] + [back()]
    webp("card.webp", np.hstack([cv2.resize(i, (224, 322), interpolation=cv2.INTER_AREA) for i in L]), 88)

if "wood" in ONLY:  # 酒吧的木桌：五片木板、木紋、舊刮痕、杯印
    H, Wd = 760, 1000; rng = np.random.default_rng(7); yy, xx = np.mgrid[0:H, 0:Wd].astype(np.float32); im = np.zeros((H, Wd, 3), np.float32); edge = np.linspace(0, Wd, 7).astype(int)
    def nz(sx, sy, seed): r = np.random.default_rng(seed).standard_normal((H, Wd)).astype(np.float32); r = cv2.GaussianBlur(r, (0, 0), sx, sigmaY=sy); return (r - r.mean()) / r.std()
    fine, mid, big = nz(.8, 34, 1), nz(5, 90, 2), nz(60, 160, 3); warp = nz(46, 70, 4) * 16
    for i in range(6):
        a, b = edge[i], edge[i + 1]; base = np.array([22, 40, 74], np.float32) * rng.uniform(.82, 1.12); x = xx[:, a:b] + rng.uniform(0, 900) + warp[:, a:b]
        ring = np.sin(x * .115 + 2.2 * np.sin(yy[:, a:b] * .006 + i * 1.7) + big[:, a:b]) ; t = 1 + .11 * ring + .10 * fine[:, a:b] + .10 * mid[:, a:b]
        im[:, a:b] = base * t[..., None]; im[:, a:a + 2] *= .30; im[:, a + 2:a + 4] *= 1.35
    for _ in range(70):
        x, y, l, an = rng.uniform(0, Wd), rng.uniform(0, H), rng.uniform(14, 90), rng.uniform(-.6, .6) + 1.57; m = np.zeros((H, Wd), np.uint8); cv2.line(m, (int(x), int(y)), (int(x + l * math.cos(an)), int(y + l * math.sin(an))), 255, 1, cv2.LINE_AA); im = im * (1 + (m[..., None] / 255.) * rng.uniform(-.35, .4))
    for cx, cy, r in ((212, 176, 58), (806, 566, 64), (842, 592, 52)):
        d = np.hypot(xx - cx, yy - cy); a = np.exp(-((d - r) / 2.6) ** 2) * (.5 + .5 * np.clip(nz(9, 9, int(cx)), -1, 1)); im *= (1 - .38 * a)[..., None]
    webp("wood.webp", np.clip(im * 1.02, 0, 255).astype(np.uint8), 62)

if "words" in ONLY:
    cv2.imwrite(str(OUT / "bt.webp"), np.hstack([W.save("", W.disc(t, "#c4161f", True), 176, 176) for t in ("開", "騙子")]), [cv2.IMWRITE_WEBP_QUALITY, 90])  # 圓形按鈕，和麻將的吃碰胡同一種
    RED, GRN, BLU, PUR, AMB, GRY = ("#a30d0d", "#ff4a2a"), ("#0e6b3b", "#35d07f"), ("#164a9c", "#4aa0ff"), ("#5b1a9e", "#b06bff"), ("#8a4207", "#ffae3d"), ("#2f3d4a", "#7fa0b8")
    _p = W.path
    def path(ch, x, y, w, h, keep=True): return _p("石", x, y + h * .06, w * .42, h * .88, False) + _p("平", x + w * .40, y + h * .02, w * .60, h * .96, False) if ch == "砰" else _p(ch, x, y, w, h, keep)  # 字型裡沒有「砰」
    W.path = path
    for k, (t, c) in {"open": ("開", RED), "bluff": ("吹牛", RED), "real": ("真的", GRN), "liar": ("騙子", RED), "lie": ("假話", RED), "true": ("真話", GRN), "devil": ("惡魔", PUR), "bang": ("砰", AMB), "blank": ("空包", GRY), "out": ("出局", GRY)}.items():
        d, (w, h) = W.word(t, *c); z = 340 / h; W.save("w-%s.webp" % k, d, round(w * z), round(h * z), 84); print(k, (OUT / ("w-%s.webp" % k)).stat().st_size, end=" ")
    print()
