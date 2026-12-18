"""Slicing helpers for the 古堡庸醫 art pack: key out the navy background, keep the art."""
import numpy as np, cv2
from PIL import Image

def load(p):
    return np.array(Image.open(p).convert("RGB")).astype(np.float32)

def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def key(rgb, bg=(10, 24, 48), t0=18, t1=48, fill=True, min_area=40, dist=None):
    """rgb: HxWx3 float. Returns alpha 0..1. Background = pixels close to bg that touch the crop border."""
    if dist is None:
        d = np.sqrt(((rgb - np.array(bg, np.float32)) ** 2).sum(-1))
    else:
        d = dist
    soft = smooth(d, t0, t1)
    if not fill:
        a = soft
    else:
        bgm = (d < t1).astype(np.uint8)
        n, lab = cv2.connectedComponents(bgm, connectivity=4)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        outside = np.isin(lab, list(edge)) & (bgm > 0)
        a = np.where(outside, soft, 1.0)
    if min_area:
        m = (a > 0.5).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
        small = np.zeros(n, bool); small[1:] = st[1:, cv2.CC_STAT_AREA] < min_area
        a = np.where(small[lab], 0, a)
    return a.astype(np.float32)

def keep_largest(a, k=1):
    m = (a > 0.4).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    if n <= 1: return a
    order = np.argsort(-st[1:, cv2.CC_STAT_AREA])[:k] + 1
    keep = np.isin(lab, order)
    keep = cv2.dilate(keep.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    return np.where(keep, a, 0)

def rgba(rgb, a):
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")

def trim(im, pad=2):
    bb = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bb: return im
    l, t, r, b = bb
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))

def save(im, path, w=None, h=None, q=86):
    if w or h:
        W, H = im.size
        if w and not h: h = round(H * w / W)
        if h and not w: w = round(W * h / H)
        im = im.resize((w, h), Image.LANCZOS)
    im.save(path, "WEBP", quality=q, method=6, alpha_quality=90)
    return im.size

def circle_alpha(h, w, cx, cy, r, soft=1.5):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    return np.clip((r - d) / soft + 0.5, 0, 1)
