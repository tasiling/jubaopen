"""古堡庸醫：落後補助的幸運草，輸出 src/quacks/img/clover.webp。用法：python3 tools/clover_art.py"""
import math, pathlib
import numpy as np, cv2, cairocffi as cairo
OUT = pathlib.Path(__file__).resolve().parent.parent / "src/quacks/img/clover.webp"; S = 480
sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); c = cairo.Context(sf); hx = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND); cx, cy = 240, 208
def stem(w, col): c.set_source_rgb(*hx(col)); c.set_line_width(w); c.move_to(cx, cy); c.curve_to(cx + 14, cy + 110, cx + 40, cy + 170, cx + 96, cy + 236); c.stroke()
stem(44, "#12341a"); stem(24, "#4f9a3a"); c.translate(-5, -3); stem(7, "#b9e07a"); c.translate(5, 3)
def leaf(a):
    c.save(); c.translate(cx, cy); c.rotate(a)
    def shape(): c.move_to(0, -8); c.curve_to(-40, -46, -112, -70, -100, -142); c.curve_to(-92, -190, -30, -196, 0, -146); c.curve_to(30, -196, 92, -190, 100, -142); c.curve_to(112, -70, 40, -46, 0, -8); c.close_path()
    shape(); c.set_source_rgb(*hx("#12341a")); c.set_line_width(24); c.stroke()
    lx, ly = math.cos(-a) * -46 - math.sin(-a) * -60, math.sin(-a) * -46 + math.cos(-a) * -60  # 光固定從左上方來
    g = cairo.RadialGradient(lx, ly - 104, 6, 0, -104, 132)
    for t, h in ((0, "#dcf59a"), (.28, "#8fd158"), (.66, "#3f9a3c"), (1, "#1c5a2a")): g.add_color_stop_rgb(t, *hx(h))
    shape(); c.set_source(g); c.fill()
    c.set_source_rgba(*hx("#e9ffc0"), .75); c.set_line_width(6); c.move_to(0, -20); c.line_to(0, -122); c.stroke(); c.set_line_width(4)
    for s in (-1, 1):
        for y in (-52, -84): c.move_to(0, y); c.curve_to(s * 14, y - 16, s * 34, y - 26, s * 54, y - 32); c.stroke()
    c.restore()
for k in range(4): leaf(math.pi / 4 + k * math.pi / 2)
im = np.frombuffer(sf.get_data(), np.uint8).reshape(S, S, 4).copy(); ys, xs = np.where(im[..., 3] > 8); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = im.shape[:2]; s = max(h, w); q = np.zeros((s, s, 4), np.uint8); q[(s - h) // 2:(s - h) // 2 + h, (s - w) // 2:(s - w) // 2 + w] = im
q = cv2.resize(q, (160, 160), interpolation=cv2.INTER_AREA).astype(np.float32); a = q[..., 3:]; q[..., :3] = np.where(a > 0, q[..., :3] * 255 / np.maximum(a, 1), 0); cv2.imwrite(str(OUT), np.clip(q, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90]); print(OUT.stat().st_size)
