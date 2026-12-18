"""Write the web images for 古堡庸醫 into src/quacks/img (WebP)."""
import sys, os, shutil; sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__))); from paths import PACK, WORK, REPO
import numpy as np, cv2
from PIL import Image
M = WORK + "m/"; IMG = REPO + "src/quacks/img/"; P = PACK + ""
keep_old = {"boom.webp"}  # 之後用生圖換掉、又不在美術包裡的檔名寫在這裡，重跑才不會被刪掉（boom.webp：2026-12-18 另外生的實心爆鍋火焰，800×800）
for f in os.listdir(IMG):
    if f not in keep_old and os.path.isfile(IMG + f): os.remove(IMG + f)
shutil.rmtree(IMG + "portraits", ignore_errors=True); os.makedirs(IMG + "portraits")
def w(name, src=None, width=None, height=None, q=84):
    im = Image.open(M + (src or name) + ".png").convert("RGBA")
    if width or height:
        W, H = im.size
        width = width or round(W * height / H); height = height or round(H * width / W)
        im = im.resize((width, height), Image.LANCZOS)
    im.save(IMG + name + ".webp", "WEBP", quality=q, method=6, alpha_quality=88)
# pot (empty potion + rim + handles)
Image.open(WORK + "pot_full.png").save(IMG + "pot.webp", "WEBP", quality=80, method=6, alpha_quality=90)
for n in ("o", "g", "b", "r", "y", "p", "k"): w("chip-" + n, width=160, q=82)
for n in ("hare", "fox", "owl", "badger", "cat", "hedgehog"): w("portraits/" + n, width=220, q=80)
for n in ("banner-blue", "banner-red"): w(n, q=82)
w("ruby", width=96, q=90)
for n in ("book", "vine", "flourish", "flourish2", "eye", "fleur", "grass", "vbar", "dragon", "coins", "star", "orn-l", "orn-r", "flask", "stem", "rule", "sprig", "sprig2", "corner", "candle", "flame", "rope", "cherry", "ring", "spark", "bag", "hand", "dragon-fire"):
    w(n)
w("margin", q=80); w("margin-r", q=76); w("margin-rb", q=66)
# 美術包另外附的網頁補圖（櫻桃炸彈籌碼、空藥瓶、煙、老鼠、開場、最終排名）照原檔使用；爆鍋火焰已換成另外生的實心版（keep_old），美術包的中空火焰圈不再使用
for n in ("chip-w", "flask-empty", "smoke", "rat", "intro", "win"): shutil.copy(P + "src/quacks/img/%s.webp" % n, IMG + n + ".webp")
if "boom.webp" not in keep_old: Image.open(P + "06_高解析插圖/boom_1024.webp").convert("RGBA").resize((660, 660), Image.LANCZOS).save(IMG + "boom.webp", "WEBP", quality=62, method=6, alpha_quality=70)
# title cap frame (vector, from the pack)
shutil.copy(P + "03_標題/首字空框.svg", IMG + "cap.svg")
# seamless navy paper from the empty bottom of the atlas
A = np.array(Image.open(P + "04_美術素材/藥材籌碼_金幣_郎中肖像_旗幟原圖.png").convert("RGB")).astype(np.float32)
T = A[1000:1250, 300:800]; T = cv2.resize(T, (360, 180), interpolation=cv2.INTER_AREA)
h, wd = T.shape[:2]; yy, xx = np.mgrid[0:h, 0:wd].astype(np.float32)
wx = 1 - np.abs(xx / (wd - 1) * 2 - 1); wy = 1 - np.abs(yy / (h - 1) * 2 - 1); wt = np.minimum(wx, wy)[..., None]
R = np.roll(np.roll(T, wd // 2, 1), h // 2, 0)
S = T * wt + R * (1 - wt)
mean = S.reshape(-1, 3).mean(0); S = (S - mean) * 1.6 + np.array([11, 25, 48], np.float32)
Image.fromarray(np.clip(S, 0, 255).astype(np.uint8)).save(IMG + "paper.webp", "WEBP", quality=70, method=6)
fs = sorted(os.path.relpath(os.path.join(d, f), IMG) for d, _, ff in os.walk(IMG) for f in ff); tot = sum(os.path.getsize(IMG + f) for f in fs)
for f in fs: print("%-22s %6.1f KB %s" % (f, os.path.getsize(IMG + f) / 1024, Image.open(IMG + f).size if not f.endswith(".svg") else ""))
print("total %.0f KB" % (tot / 1024))
