"""風聲：把標題圖整理成等待區用的標題圖，以及安靜的牌桌底圖，輸出到 src/fs/img/。
用法：python3 tools/fs_bg.py <手機標題圖> <電腦標題圖>
牌桌底圖：拿掉標誌和文字、中間壓暗壓平，只留兩側的紅光和藍光，人物和線路才看得清楚。"""
import pathlib
import sys

import cv2
import numpy as np

OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "fs" / "img"
Q = cv2.IMWRITE_WEBP_QUALITY
# 標題圖裡要抹掉的範圍（標誌、文字）、裁切、輸出大小、中間多寬保持安靜
MOBILE = ([(215, 195, 725, 470), (340, 440, 625, 740), (160, 680, 470, 995), (520, 685, 785, 995)], (0, 470, 961, 1300), (1170, 1010), .42)
DESKTOP = ([(95, 355, 485, 570), (455, 215, 890, 610), (870, 215, 1215, 600), (1215, 180, 1585, 605)], (0, 110, 1672, 911), (1600, 767), .5)


def quiet(im, boxes, crop, size, keep):
    h, w = im.shape[:2]
    m = np.zeros((h, w), np.uint8)
    for x0, y0, x1, y1 in boxes:
        cv2.rectangle(m, (x0, y0), (x1, y1), 255, -1)
    s = cv2.resize(im, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    f = cv2.inpaint(s, cv2.dilate(cv2.resize(m, (w // 4, h // 4)), np.ones((5, 5), np.uint8)), 9, cv2.INPAINT_TELEA)
    f = cv2.resize(cv2.GaussianBlur(f, (0, 0), 5), (w, h), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(m, (0, 0), 14)[..., None] / 255.
    x0, y0, x1, y1 = crop
    base = cv2.resize((im * (1 - a) + f * a)[y0:y1, x0:x1].astype(np.uint8), size, interpolation=cv2.INTER_AREA)
    W = size[0]
    blur, soft = cv2.GaussianBlur(base, (0, 0), W / 150), cv2.GaussianBlur(base, (0, 0), W / 50)
    x = np.abs(np.linspace(0, 1, W) - .5) * 2
    edge = np.clip((x - keep) / (1 - keep), 0, 1)[None, :, None] ** 1.2
    o = blur * .95 * edge + (soft * .6 + blur * .4) * .62 * (1 - edge)
    o = o * (1 - edge * .7) + (base * .35 + blur * .65) * edge * .7
    o = o * (.62 + .34 * edge) + np.array([26, 20, 15], np.float32) * (.38 - .34 * edge)
    return np.clip(o, 0, 255).astype(np.uint8)


for src, name, (boxes, crop, size, keep) in ((sys.argv[1], "m", MOBILE), (sys.argv[2], "pc", DESKTOP)):
    im = cv2.imdecode(np.fromfile(src, np.uint8), cv2.IMREAD_COLOR)
    cv2.imwrite(str(OUT / ("title-%s.webp" % name)), im, [Q, 80])
    cv2.imwrite(str(OUT / ("bg-%s.webp" % name)), quiet(im, boxes, crop, size, keep), [Q, 86])
