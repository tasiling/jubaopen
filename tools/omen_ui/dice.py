"""骰子：三種點數（空一圈＝0、一點＝1、兩點＝2），每種兩套滾動的動作，輸出成橫排的連續圖（最後一格是停下來的樣子）。
用法：v/bin/python tools/omen_ui/dice.py 風格代號 輸出資料夾 [--final 只算停下來那一格]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(__file__))
from common import *
from mathutils import Matrix, Quaternion
STY, OUT = sys.argv[1], sys.argv[2]; FINAL = "--final" in sys.argv; os.makedirs(OUT, exist_ok=True); S = STYLE[STY]; N = 14; PX = 168
CLAY = STY == "fancy"

def cutter(prims):
    objs = []
    for kind, face, x, y, r in prims:
        n = {"z": (0, 0, 1), "x": (1, 0, 0), "y": (0, 1, 0)}[face[1]]; sg = 1 if face[0] == "+" else -1; n = Vector(n) * sg
        q = Vector((0, 0, 1)).rotation_difference(n); pos = q @ Vector((x, y, 1.0))
        if kind == "dot": bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=40, ring_count=20, location=pos + n * r * .42)
        else: bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.105, major_segments=64, minor_segments=16, location=pos, rotation=q.to_euler())
        o = bpy.context.object; smooth(o); objs.append(o)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); return bpy.context.object

def die(v):
    a, b = [x for x in (2, 1, 0) if x != v]; pr = []
    for f, val in (("+z", v), ("-z", v), ("+x", a), ("-x", a), ("+y", b), ("-y", b)):
        if val == 1: pr.append(("dot", f, 0, 0, .33))
        elif val == 2: pr += [("dot", f, -.42, -.42, .27), ("dot", f, .42, .42, .27)]
        else: pr.append(("ring", f, 0, 0, .4))
    bpy.ops.mesh.primitive_cube_add(size=2); d = bpy.context.object
    m = d.modifiers.new("b", "BEVEL"); m.width = .5 if CLAY else .3; m.segments = 10; bpy.ops.object.modifier_apply(modifier="b")
    base, rough, coat, dark = S["die"]; d.data.materials.append(mat("body", base, rough, coat=coat, noise=.3, col2=dark, scale=1.6, bump=.25 if CLAY else .06, sss=.15))
    c = cutter(pr); c.data.materials.append(mat("pip", S["pip"], .5, coat=.2))
    k = d.modifiers.new("c", "BOOLEAN"); k.object = c; k.operation = "DIFFERENCE"; k.solver = "EXACT"; k.material_mode = "TRANSFER"
    bpy.context.view_layer.objects.active = d; bpy.ops.object.modifier_apply(modifier="c"); bpy.data.objects.remove(c)
    smooth(d); w = d.modifiers.new("e", "EDGE_SPLIT"); w.split_angle = math.radians(38); d.rotation_mode = "QUATERNION"; return d

for v in (0, 1, 2):
    for path in ("a", "b"):
        reset(PX, PX, 28); world(hexc("#24344a")[:3] if STY == "modern" else hexc("#5a4c40")[:3], .9)
        el = math.radians(71); cam((0, -9 * math.cos(el), 9 * math.sin(el)), (0, 0, .08), 3.9)
        area((3.2, -1.5, 5), (0, 0, 0), 2.6, 420, S["warm"]); area((-4, -2.5, 3), (0, 0, 0), 3, 150, S["cool"]); area((-1, 4, 4), (0, 0, 0), 3, 120, "#ffffff")
        d = die(v)
        bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, -1)); g = bpy.context.object; g.is_shadow_catcher = True
        yaw = math.radians(17 if path == "a" else -21); sg = 1 if path == "a" else -1; turns = 2 if path == "a" else 1.5
        end = Quaternion((0, 0, 1), yaw); ax = Vector((.35 * sg, 1, .18)).normalized()
        for i in ([N - 1] if FINAL else range(N)):
            t = i / (N - 1); k = 1 - (1 - t) ** 2.2; left = (1 - k) * turns * 2 * math.pi
            d.rotation_quaternion = Quaternion(ax, -left) @ end
            # 彈兩下再停：離桌面的高度；轉到角朝下時要抬高，才不會插進桌面
            hop = abs(math.cos(t * math.pi * 2.5)) * (1 - t) ** 1.5 * 1.1 if t < 1 else 0
            low = min((d.rotation_quaternion @ Vector((x, y, z))).z for x in (-.86, .86) for y in (-.86, .86) for z in (-.86, .86)) - .14
            d.location = (0, 0, hop + max(0, -1 - low))
            shot("%s/%s-%d%s-%02d.png" % (OUT, STY, v, path, i))
print("done")
