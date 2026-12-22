"""花磚物語：從定案美術包切圖、去掉洋紅色背景、壓縮成 WebP，放進 src/azulx/img/。
用法：python3 tools/azulx_art.py 美術包資料夾        （需要 Pillow、numpy、opencv）
美術包裡要有 02_sprite_sheets/04_tiles_tokens_4x3.png、05_buttons_frames_3x3.png、08_objects_icons_4x3.png、
03_backgrounds/06_desktop_background_16x9.png、07_mobile_background_9x16.png。缺的檔案會跳過並列出來。
物件照實際邊界切（不是機械等分）；一般物件只在邊緣幾個像素內去背並還原顏色，光斑和發光外框整張用半透明去背。
輸出的尺寸固定，azulx.css 裡九宮格的切線就是照這裡的尺寸寫的，改尺寸要一起改。"""
import sys, pathlib, numpy as np, cv2
from PIL import Image

PACK = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "azulx" / "img"
BG = np.array([253.0, 3.0, 253.0])

# 每張素材表：欄、列、每一格（由左至右、由上至下）的 (檔名, 輸出時長邊的像素, 是否整張半透明去背)
SHEETS = {
    "02_sprite_sheets/04_tiles_tokens_4x3.png": (4, 3, [
        ("t0", 128, 0), ("t1", 128, 0), ("t2", 128, 0), ("t3", 128, 0),
        ("t4", 128, 0), ("mark", 128, 0), ("slot", 96, 0), ("floor", 96, 0),
        ("disc", 300, 0), ("wall", 96, 0), ("pip", 72, 0), ("medal", 260, 0)]),
    "02_sprite_sheets/05_buttons_frames_3x3.png": (3, 3, [
        ("btn-pri", 320, 0), ("btn-prs", 320, 0), ("btn-dis", 320, 0),
        ("btn-sec", 372, 0), ("fr-panel", 364, 0), ("fr-board", 372, 0),
        ("fr-cur", 376, 1), ("corner", 170, 0), ("divider", 374, 0)]),
    "02_sprite_sheets/08_objects_icons_4x3.png": (4, 3, [
        ("i-bag", 150, 0), ("i-lid", 170, 0), ("i-glass", 120, 0), ("i-menu", 104, 0),
        ("i-rules", 120, 0), ("i-score", 120, 0), ("i-vol", 120, 0), ("i-leave", 120, 0),
        ("wreath", 320, 0), ("flare-1", 110, 1), ("flare-2", 220, 1), ("flare-3", 300, 1)]),
    # 深色版（預設）
    "04_dark/11_dark_buttons_3x3.png": (3, 3, [
        ("d-pri", 360, 0), ("d-prs", 360, 0), ("d-dis", 360, 0),
        ("d-sec", 330, 0), ("d-chip", 330, 0), ("d-chipg", 330, 0),
        ("d-bar", 330, 0), ("d-tag", 180, 0), ("d-pill", 260, 0)]),
    "04_dark/12_dark_slots_3x2.png": (3, 2, [
        ("d-slot", 96, 0), ("d-floor", 96, 0), ("d-wall", 96, 0),
        ("d-disc", 300, 0), ("d-ctr", 420, 0), ("d-rowno", 200, 0)]),
    "04_dark/13_title_banner.png": (1, 1, [("d-title", 1100, 0)]),
    # 玩家徽記（八種，順序照產圖指令：百合、玫瑰、鳶尾、向日葵、蜻蜓、孔雀羽毛、蝴蝶、白鴿），view.js 的 EMB 用的就是 em-0 到 em-7
    "04_dark/15_emblems_4x2.png": (4, 2, [("em-%d" % i, 150, 0) for i in range(8)]),
}
BACKS = {"03_backgrounds/06_desktop_background_16x9.png": ("bg-desk", 1600, 66), "03_backgrounds/07_mobile_background_9x16.png": ("bg-phone", 780, 64),
         "03_backgrounds/09_desktop_background_dark_16x9.png": ("bg-desk-dark", 1600, 70), "03_backgrounds/10_mobile_background_dark_9x16.png": ("bg-phone-dark", 780, 68)}  # 深色版是預設


def key(rgb, soft):
    """洋紅去背：d 越大越像背景。回傳 RGBA（float）。"""
    a = rgb.astype(np.float32)
    d = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    if soft:
        # 發光和光斑：綠色只會來自物件本身，用它估透明度；完全沒有洋紅色調的地方算實心
        al = np.maximum(np.clip((a[..., 1] - 3) / 215.0, 0, 1), 1 - np.clip((d + 40) / 80.0, 0, 1))
    else:
        sure = (d > 140).astype(np.uint8)
        near = cv2.dilate(sure, np.ones((9, 9), np.uint8)) > 0  # 背景旁邊 4 個像素內才處理，裡面的粉紫色不動
        al = np.where(near, 1 - np.clip((d - 14) / 120.0, 0, 1), 1.0)
    al3 = np.clip(al, 1e-3, 1)[..., None]
    fg = np.clip((a - (1 - al3) * BG) / al3, 0, 255)  # 把混進來的洋紅色扣掉
    return np.dstack([fg, al * 255])


def boxes(rgb, cols, rows, softs):
    a = rgb.astype(np.int32); d = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; H, W = d.shape; out = {}
    for thr, want in ((150, 0), (215, 1)):
        m = (d < thr).astype(np.uint8)
        if want: m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))  # 背景的雜點不算
        n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
        for i in range(1, n):
            x, y, w, h, ar = st[i]
            if ar < 60: continue
            k = int(cen[i][1] * rows / H) * cols + int(cen[i][0] * cols / W)
            if softs[k] != want: continue
            if want and (w > W / cols * 1.25 or h > H / rows * 1.25): continue  # 跨格的不是物件
            b = out.get(k); out[k] = [x, y, x + w, y + h] if b is None else [min(b[0], x), min(b[1], y), max(b[2], x + w), max(b[3], y + h)]
    return out


def save(arr, name, long, q=86, wide=False):
    im = Image.fromarray(arr.astype(np.uint8), "RGBA" if arr.shape[2] == 4 else "RGB")
    s = long / (im.width if wide else max(im.size)); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    p = OUT / (name + ".webp"); im.save(p, "WEBP", quality=q, method=6, alpha_quality=92)
    return p, im.size


def main():
    if not PACK or not PACK.is_dir(): sys.exit(__doc__)
    OUT.mkdir(parents=True, exist_ok=True); total = 0; missing = []
    for rel, (cols, rows, items) in SHEETS.items():
        f = PACK / rel
        if not f.exists(): missing.append(rel); continue
        rgb = np.asarray(Image.open(f).convert("RGB")); bx = boxes(rgb, cols, rows, [x[2] for x in items])
        for k, (name, long, soft) in enumerate(items):
            if k not in bx: missing.append(rel + " 第 " + str(k + 1) + " 格"); continue
            x0, y0, x1, y1 = bx[k]; pad = 14 if soft else 2
            x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(rgb.shape[1], x1 + pad), min(rgb.shape[0], y1 + pad)
            p, size = save(key(rgb[y0:y1, x0:x1], soft), name, long); total += p.stat().st_size
            print(f"{p.name:16} {size[0]:>4}×{size[1]:<4} {p.stat().st_size / 1024:6.1f} KB   原圖 {x1 - x0}×{y1 - y0}")
    for rel, (name, long, q) in BACKS.items():
        f = PACK / rel
        if not f.exists(): missing.append(rel); continue
        p, size = save(np.asarray(Image.open(f).convert("RGB")), name, long, q, True); total += p.stat().st_size
        print(f"{p.name:16} {size[0]:>4}×{size[1]:<4} {p.stat().st_size / 1024:6.1f} KB")
    print(f"合計 {total / 1024:.0f} KB（上限 1536 KB）")
    if missing: print("缺少：" + "、".join(missing))
    if total > 1536 * 1024: sys.exit("圖片超過 1.5 MB")


main()
