"""按鈕、圖塊的框、圖塊之間的通道、擲骰盤：在 Blender 裡做成有厚度的物件再算成圖。
按鈕、框、盤子是九宮格圖（四個角固定、中間拉長），通道是整張貼。1 個單位＝畫面上 20px，算圖用三倍大小。
用法：v/bin/python tools/omen_ui/kit.py 風格代號 輸出資料夾 [只算哪幾個，例如 btn-pri,frame]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(__file__))
from common import *
STY, OUT = sys.argv[1], sys.argv[2]; ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else None; os.makedirs(OUT, exist_ok=True)
U = 60
K = {
    # corner 角的形狀：scoop 內凹圓角、notch 委角、cut 切角、round 圓角。rim 邊、pri/sec/warn 按鈕的面（主色、紋理第二色）、wall 圖塊的框、floor 通道地板、tray 擲骰盤底布
    "modern": dict(corner="scoop", r=.46, rim=("#c99a5b", .3, 1., "#8a6233"), pri=("#eab05c", "#d99a47"), sec=("#172c45", "#122439"), warn=("#672222", "#571b1c"), rim2=("#6f6450", .38, 1., "#4d4538"), wall=("#3b4a5e", .42, .55, "#28364a"), floor=("#c08a52", "#8c5c30"), tray=("#17324a", "#0f2438"), rough=.34, coat=.6),
    "east": dict(corner="notch", r=.4, rim=("#c8953f", .34, 1., "#8f6220"), pri=("#d99a3c", "#b87726"), sec=("#432917", "#371f11"), warn=("#8c2a1c", "#7a2217"), rim2=("#7a5a2c", .42, 1., "#5a401d"), wall=("#5a2f1e", .4, .0, "#40200f"), floor=("#a87c4c", "#7d5830"), tray=("#4a1f18", "#35140f"), rough=.42, coat=.4),
    "west": dict(corner="cut", r=.42, rim=("#b49a5a", .45, .9, "#7d6a38"), pri=("#d8bd7c", "#b99a58"), sec=("#474029", "#3b3522"), warn=("#743027", "#652820"), rim2=("#7f7148", .5, .9, "#5e5333"), wall=("#6b5a3c", .6, .0, "#4a3d27"), floor=("#a8946a", "#7f6d49"), tray=("#3d4a38", "#2b3628"), rough=.6, coat=.05),
    "fancy": dict(corner="round", r=.85, rim=("#fff0d2", .7, .0, "#f4d9b0"), pri=("#f6c667", "#eeb048"), sec=("#6a4a8a", "#5f427d"), warn=("#c4584f", "#b84e46"), rim2=("#fff0d2", .7, .0, "#f4d9b0"), wall=("#8a68a8", .7, .0, "#755593"), floor=("#f0cf98", "#e0b778"), tray=("#5b4078", "#4b3366"), rough=.7, coat=.0),
}
K["deep"] = dict(K["modern"], floor=("#7f96a8", "#617a8c"), grate="#b4c6d3")  # 深海研究站：通道改成鋼板加防滑條，其他沿用現代懸疑組（只算 pass-h,pass-v）
K = K[STY]; STYLE.setdefault("deep", STYLE["modern"])
CLAY = STY == "fancy"; WARM, COOL = STYLE[STY]["warm"], STYLE[STY]["cool"]

def outline(w, h, r, kind, n=10):  # 逆時針的外框點
    pts = []
    for cx, cy, a0 in ((1, -1, 270), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        x, y = cx * w / 2, cy * h / 2
        if kind == "round": o = (x - cx * r, y - cy * r); pts += [(o[0] + r * math.cos(math.radians(a0 + 90 * i / n)), o[1] + r * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
        elif kind == "scoop": pts += [(x + r * math.cos(math.radians(a0 - 90 - 90 * i / n)), y + r * math.sin(math.radians(a0 - 90 - 90 * i / n))) for i in range(n + 1)]
        else:
            A, B = (x - cx * r, y), (x, y - cy * r)
            if cx * cy < 0: A, B = A, B
            else: A, B = B, A
            pts += [A, B] if kind == "cut" else [A, (x - cx * r, y - cy * r * .5) if A[1] == y else (x - cx * r * .5, y - cy * r), (x - cx * r * .5, y - cy * r * .5), (x - cx * r * .5, y - cy * r) if A[1] == y else (x - cx * r, y - cy * r * .5), B]
    return pts

def slab(pts, z0, z1, m, bev=.06, seg=4, name="s"):
    me = bpy.data.meshes.new(name); n = len(pts); V = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
    me.from_pydata(V, [], [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(40); b.harden_normals = False
    smooth(o); e = o.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = math.radians(35); return o

def cut(o, pts, z0, z1, m=None):  # 從 o 上面挖掉一塊
    c = slab(pts, z0, z1, m or o.data.materials[0], 0); c.hide_render = True; k = o.modifiers.new("c", "BOOLEAN"); k.object = c; k.operation = "DIFFERENCE"; k.solver = "EXACT"; k.material_mode = "TRANSFER"
    o.modifiers.move(len(o.modifiers) - 1, 0); return c

def wire(pts, z, r, m):
    cu = bpy.data.curves.new("w", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4; s = cu.splines.new("POLY"); s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for p, (x, y) in zip(s.points, pts): p.co = (x, y, z, 1)
    o = bpy.data.objects.new("w", cu); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o

def rimmat(k="rim"): c, rough, metal, d = K[k]; return mat("rim", c, rough, metal, noise=.3, col2=d, scale=3, bump=.35 if CLAY else .05)
def face(c, name="face"): return mat(name, c[0], K["rough"], coat=K["coat"], noise=.4, col2=c[1], scale=2.2, bump=.35 if CLAY else .08, stretch=(.25, 1.4, 1) if not CLAY else None)
def lights(w, tilt=True):
    world(hexc(COOL)[:3], .35); area((w * .1, 5, 5.5), (0, 0, 0), w * 1.1, 260 + 26 * w, "#ffffff", 2.4); area((w * .55, -3.5, 5), (w * .2, 0, 0), 3, 210, WARM); area((-w * .6, 1, 4), (-w * .2, 0, 0), 3, 120, COOL); area((0, -6, .6), (0, -1, 0), w, 90, WARM, 1)  # 最後一盞照按鈕的側面

def want(n): return not ONLY or n in ONLY
def rect(w, h, x=0, y=0): return [(x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2), (x - w / 2, y - h / 2)]

W, H = 9, 3
for kind in ("pri", "sec", "warn"):
    if not want("btn-" + kind): continue
    reset(int((W + .4) * U), int((H + .5) * U), 64); el = math.radians(76); cam((0, -20 * math.cos(el) - .1, 20 * math.sin(el)), (0, -.1, 0), W + .4); lights(W)
    C, r = K["corner"], K["r"]
    if CLAY:  # 黏土：一整塊鼓起來的，沒有金屬邊
        slab(outline(W, H, r, C, 16), -.5, .28, face(K[kind]), .3, 8)
    else:
        rm = rimmat("rim2" if kind == "sec" else "rim"); b = slab(outline(W, H, r, C), -.42, .2, rm, .07); g = .17
        cut(b, outline(W - g * 2, H - g * 2, r, C), .06, 1, face(K[kind], "in"))
        slab(outline(W - g * 2 - .05, H - g * 2 - .05, r, C), -.3, .15, face(K[kind]), .05)
        wire(outline(W - .78, H - .78, r * .9, C), .155, .022 if kind != "pri" else .02, rimmat() if kind != "pri" else mat("ln", K["pri"][1], .4, .6))
    shot(OUT + "/btn-%s.png" % kind)

# 圖塊的框：中間鏤空，框的影子落在圖上。frame 一般、frame-on 自己所在（邊的金屬）、frame-go 可以走（翠綠琺瑯）
for nm in ("frame", "frame-on", "frame-go"):
    if not want(nm): continue
    F = 6; reset(int((F + .3) * U), int((F + .3) * U), 64); cam((0, 0, 20), (0, 0, 0), F + .3); world(hexc(COOL)[:3], .4); area((-2.5, 4, 5), (0, 0, 0), 4, 330, "#ffffff"); area((4, -4, 4), (0, 0, 0), 3, 160, WARM)
    c, rough, metal, d = K["wall"]
    m = mat("wall", c, rough, metal, noise=.4, col2=d, scale=2.5, bump=.4 if CLAY else .12) if nm == "frame" else mat("on", "#ffc45e" if CLAY else "#e2ab5c", .3 if not CLAY else .7, 0 if CLAY else 1, noise=.3, col2="#f2ae42" if CLAY else "#a8742f", scale=3, bump=.35 if CLAY else .05) if nm == "frame-on" else mat("go", "#6fd3a0", .35 if not CLAY else .7, coat=0 if CLAY else .6, noise=.3, col2="#46a877", scale=3, bump=.35 if CLAY else .05)
    o = slab(outline(F, F, .34, "round"), -.1, .3, m, .1, 5); cut(o, outline(F - .8, F - .8, .16, "round"), -1, 1)
    if not CLAY: wire(outline(F - .8, F - .8, .16, "round"), .24, .035, rimmat())
    bpy.ops.mesh.primitive_plane_add(size=F - .82, location=(0, 0, -.1)); bpy.context.object.is_shadow_catcher = True
    shot(OUT + "/%s.png" % nm)

for nm, (L, B) in {"pass-h": (2.0, 2.3), "pass-v": (2.3, 2.0)}.items():  # 通道：地板、兩側的牆、兩端的門框
    if not want(nm): continue
    reset(int(L * U), int(B * U), 64); cam((0, 0, 20), (0, 0, 0), max(L, B)); world(hexc(COOL)[:3], .35); area((-1.5, 2.5, 4), (0, 0, 0), 2, 90, "#ffffff"); area((.6, -.6, 3.2), (0, 0, 0), 1.2, 95, WARM)
    hz = nm == "pass-h"; ln, wd = (L, B) if hz else (B, L); P = lambda w, h, x=0, y=0: rect(w, h, x, y) if hz else rect(h, w, y, x)
    fm = mat("floor", K["floor"][0], .5, coat=.15, noise=.5, col2=K["floor"][1], scale=3.5, bump=.2, stretch=(.5, 5, 1) if hz else (5, .5, 1))
    n = 4; pw = (wd - .5) / n
    if K.get("grate"):  # 金屬通道：一整塊鋼板，上面一排橫向的防滑條，兩側各一條接縫
        slab(P(ln + .2, wd - .5), -.3, -.2, mat("plate", K["floor"][0], .42, .85, noise=.35, col2=K["floor"][1], scale=3, bump=.05), .02, 2); gm = mat("bar", K["grate"], .34, 1., noise=.2, col2=K["floor"][0], scale=4, bump=.03); q = 8
        for i in range(q): slab(P(.1, wd - .95, -ln / 2 + (i + .5) * ln / q), -.24, -.13, gm, .035, 3)
    else:
      for i in range(n): slab(P(ln + .2, pw - .03, 0, -(wd - .5) / 2 + pw * (i + .5)), -.3, -.16, fm, .02, 2)
    c, rough, metal, d = K["wall"]; wm = mat("wall", c, rough, metal, noise=.4, col2=d, scale=2.5, bump=.4 if CLAY else .12); rm = rimmat() if not CLAY else wm
    for s in (-1, 1):
        slab(P(ln + .2, .26, 0, s * (wd / 2 - .14)), -.3, .22, wm, .06)
        for e in (-1, 1): slab(P(.3, .44, e * (ln / 2 - .16), s * (wd / 2 - .22)), -.3, .42, rm, .06)
    shot(OUT + "/%s.png" % nm)

if want("tray"):  # 擲骰盤：木框或金屬框圍著一塊絨布
    w, h = 9, 4.4; reset(int((w + .3) * U), int((h + .3) * U), 64); cam((0, 0, 20), (0, 0, 0), w + .3); world(hexc(COOL)[:3], .35); area((0, 4, 5), (0, 0, 0), 7, 420, "#ffffff", 2.5); area((4, -3, 4), (1, 0, 0), 3, 230, WARM)
    c, rough, metal, d = K["wall"]; o = slab(outline(w, h, K["r"] * .9, K["corner"]), -.1, .42, mat("wall", c, rough, metal, noise=.4, col2=d, scale=2.5, bump=.12), .1, 5); cut(o, outline(w - .72, h - .72, K["r"] * .9, K["corner"]), .02, 1)
    if not CLAY: wire(outline(w - .7, h - .7, K["r"] * .9, K["corner"]), .36, .035, rimmat())
    slab(outline(w - .74, h - .74, K["r"] * .9, K["corner"]), -.05, .04, mat("felt", K["tray"][0], .95, noise=.35, col2=K["tray"][1], scale=9, bump=.5), 0)
    shot(OUT + "/tray.png")
print("done")
