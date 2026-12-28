"""把 kit.py、dice.py 算好的圖裁邊、轉成 webp，放進 src/omen/ui/風格/。骰子的每一格橫排成一條連續圖（omen.css 用 steps() 播放）。
用法：python3 tools/omen_ui/pack.py 風格代號 kit輸出資料夾 骰子輸出資料夾"""
import glob, pathlib, sys
import numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent.parent; sty, kit, dice = sys.argv[1:4]; OUT = ROOT / "src/omen/ui" / sty; OUT.mkdir(parents=True, exist_ok=True)
for f in sorted(pathlib.Path(kit).glob("*.png")):
    im = Image.open(f).convert("RGBA"); a = im.getchannel("A").point(lambda v: 255 if v > 24 else 0); bb = a.getbbox()
    if f.stem.startswith("frame"): bb = (9, 9, im.width - 9, im.height - 9)
    if f.stem.startswith("pass"): bb = (0, 0, im.width, im.height)
    im.crop(bb).save(OUT / (f.stem + ".webp"), quality=86, alpha_quality=90, method=6); print(f.stem, im.size, "→", bb)
for v in "012":
    for p in "ab":
        fs = sorted(glob.glob("%s/%s-%s%s-*.png" % (dice, sty, v, p)))
        if len(fs) < 14: continue
        def clean(m):  # 桌面的陰影會讓整格都有一點點透明的灰，貼上去看得到方框：扣掉邊緣那一圈的灰，再讓四邊淡出
            q = np.asarray(m.convert("RGBA")).astype(float); a = q[..., 3]; e = max(np.percentile(a[:5], 90), np.percentile(a[-5:], 90), np.percentile(a[:, :5], 90), np.percentile(a[:, -5:], 90)) + 3
            h, w = a.shape; y, x = np.mgrid[0:h, 0:w]; edge = np.clip(np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / 12, 0, 1); body = a > 200
            q[..., 3] = np.where(body, a, np.clip((a - e) * 255 / (255 - e), 0, 255) * edge); return Image.fromarray(q.round().astype(np.uint8), "RGBA")
        ims = [clean(Image.open(x)) for x in fs]; w, h = ims[0].size; o = Image.new("RGBA", (w * len(ims), h))
        for i, m in enumerate(ims): o.paste(m, (i * w, 0))
        o.save(OUT / ("d%s%s.webp" % (v, p)), quality=80, alpha_quality=80, method=6)
print(sty, sum(f.stat().st_size for f in OUT.glob("*.webp")) // 1024, "KB")
