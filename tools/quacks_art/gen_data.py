"""Generate src/quacks/data.js from the pack's pot components (positions, link line, florets, cell frames)."""
import re, csv, json, sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import PACK, WORK, REPO
P = PACK + "05_鍋面元件/"; OUT = REPO + "src/quacks/data.js"
def r1(v): s = ("%.1f" % v).rstrip("0").rstrip("."); return "0" if s in ("-0", "") else s
def nums(s, nd=1):
    return re.sub(r"-?\d+\.\d+", lambda m: (("%." + str(nd) + "f") % float(m.group())).rstrip("0").rstrip(".").replace("-0", "0") if float(m.group()) != 0 or True else "0", s)
LAST = 53
lay, link, flo = {}, {}, {}
for k, name in (("d", "電腦_等距螺旋"), ("p", "手機_花瓣迴旋")):
    pts = [(float(a["x"]), float(a["y"])) for a in csv.DictReader(open(P + name + ".csv"))]
    lay[k] = [[0, 0]] + [[float(r1(x)), float(r1(y))] for x, y in pts[:LAST]]
    s = open(P + name + "_連線.svg").read()
    d = re.search(r'<path d="(M[^"]*)" stroke="#814316"', s).group(1)
    poly = np.array([[float(v) for v in q.split(",")] for q in re.findall(r"-?[\d.]+,-?[\d.]+", d)])
    end = int(np.argmin(((poly - np.array(pts[LAST - 1])) ** 2).sum(1)))
    poly = poly[:end + 1]
    ap = cv2.approxPolyDP((poly * 100).astype(np.int32).reshape(-1, 1, 2), 12, False).reshape(-1, 2) / 100.0
    link[k] = "M" + " ".join(r1(x) + " " + r1(y) for x, y in ap)
    fl = [(float(a), float(b)) for a, b in re.findall(r'<g transform="translate\(([-\d.]+) ([-\d.]+)\)"><ellipse', s)]
    out = []
    Q = np.array(pts)
    for x, y in fl:  # keep florets that sit between two kept cells (drop the one leading to the unused slot 54)
        f = np.array([x, y]); seg = np.sqrt(((Q[:-1] - f) ** 2).sum(1)) + np.sqrt(((Q[1:] - f) ** 2).sum(1)) - np.sqrt(((Q[1:] - Q[:-1]) ** 2).sum(1))
        if int(np.argmin(seg)) + 1 >= LAST: continue
        if [r1(x), r1(y)] not in out: out.append([r1(x), r1(y)])
    flo[k] = [[float(a), float(b)] for a, b in out]
    print(k, "link pts", len(ap), "florets", len(flo[k]))

def inner(fn):
    s = open(P + fn + ".svg").read()
    g = re.search(r'<g transform="translate\(33 33\)">(.*)</g></svg>', s, re.S).group(1)
    return nums(g, 2)
defs = {"qc4": "四瓣花窗", "qc8": "八瓣花窗", "qc10": "十瓣花窗", "qcr": "尖角花窗", "qce": "終點星形", "qcn": "結算方框"}
parts = []
for i, (k, f) in enumerate(defs.items()):
    g = inner(f)
    # the frame outline repeats four times: define it once and reuse
    ds = re.findall(r'<path d="([^"]+)"', g)
    big = max(set(ds), key=lambda x: (ds.count(x), len(x)))
    if ds.count(big) > 1:
        pid = k + "s"; first = True
        def sub(m):
            return '<use href="#%s"' % pid
        g = g.replace('<path d="%s"' % big, '<use href="#%s"' % pid)
        parts.append('<path id="%s" d="%s"/>' % (pid, big))
    parts.append('<g id="%s">%s</g>' % (k, g))
fl = '<g id="qkf">' + "".join('<ellipse transform="rotate(%d)" cy="-4" rx="2.2" ry="3.6"/>' % a for a in (0, 72, 144, 216, 288)) + '<circle r="2" fill="#ffdc74" stroke="#834619" stroke-width=".6"/></g>'
drop = '<g id="qkd"><circle r="24" fill="#fff0c6" stroke="#bb8137" stroke-width="1.5"/><path d="M0 -19 Q-3 -11 -11 -2 A13 13 0 1 0 11 -2 Q3 -11 0 -19Z" fill="#87bce0" stroke="#1e4269" stroke-width="2"/><path d="M-7 0Q-12 8 -4 11" fill="none" stroke="#fff" stroke-width="3"/></g>'
parts.append('<g id="qkfl" fill="#436c9a" stroke="#163552" stroke-width=".8">' + fl[len('<g id="qkf">'):-4] + "</g>")
parts.append(drop)
DEFS = "".join(parts)
js = """// 古堡庸醫：鍋面資料。由 tools/quacks_art/run.py 從定案美術包（05_鍋面元件）產生，不要手動改
// lay：每一格的位置，d 電腦（等距螺旋）、p 手機（花瓣迴旋）。第 0 格是起點（鍋心的水滴），1～53 照 CSV 的格號。座標原點在鍋心，單位和 img/pot.webp 一致（鍋緣半徑 352）
// link：連線，fl：連線上的小藍花，defs：格框（四瓣、八瓣、十瓣、尖角＝紅寶石格、星形＝最後一格、方框＝結算格）、小藍花、水滴
(function () {
  window.MK_QUACKS = {
    lay: %s,
    link: %s,
    fl: %s,
    defs: %s,
    cols: ["o", "g", "b", "r", "y", "p", "k"],
    // 商店裡的短說明（完整說明用遊戲引擎給的 P.desc，在「材料說明」看）
    brief: {
      o: "沒有特別效果，最便宜", g: "煮完時是最後兩顆之一，得 1 顆紅寶石", b: "照點數再看幾顆，可挑一顆下鍋", r: "鍋裡有南瓜多走 1 格，3 顆以上走 2 格",
      y: "前一顆是櫻桃炸彈，就放回袋子", p: "煮完時每顆 1 分，越多越好", k: "比鄰座多，煮完時水滴前進",
    },
  };
})();
""" % (json.dumps(lay, separators=(",", ":")), json.dumps(link, ensure_ascii=False), json.dumps(flo, separators=(",", ":")), json.dumps(DEFS))
open(OUT, "w", encoding="utf-8").write(js)
print("data.js", len(js) // 1024, "KB")
