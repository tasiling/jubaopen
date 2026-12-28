"""異變奇談介面素材的 Blender 共用工具：材質、燈光、算圖設定。
執行環境：python3 -m venv v && v/bin/pip install bpy pillow numpy（bpy 就是 Blender 的 Python 套件，不用另外裝 Blender）"""
import bpy, math, os
from mathutils import Vector

def reset(w, h, samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.preferences.addon_enable(module="cycles")
    s = bpy.context.scene; r = s.render
    r.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    r.film_transparent = True; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"
    W = bpy.data.worlds.new("w"); s.world = W; W.use_nodes = True
    return s

def world(col, k):
    b = bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = k

def hexc(h, a=1):  # 網頁色碼轉成線性色
    h = h.lstrip("#"); f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return (*[f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], a)

def mat(name, col, rough=.4, metal=0., coat=0., noise=0., scale=6., bump=0., sss=0., emit=None, ek=0., stretch=None, col2=None):
    """col 主色、col2 紋理的第二個顏色（沒有就用主色變暗）；noise 顏色斑駁的程度、bump 表面起伏、stretch 紋理拉長的方向（木紋、髮絲紋）"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; p = N["Principled BSDF"]
    p.inputs["Base Color"].default_value = hexc(col); p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal; p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = .18
    if sss: p.inputs["Subsurface Weight"].default_value = sss; p.inputs["Subsurface Radius"].default_value = (.4, .25, .15); p.inputs["Subsurface Scale"].default_value = .3
    if emit: p.inputs["Emission Color"].default_value = hexc(emit); p.inputs["Emission Strength"].default_value = ek
    if noise or bump:
        tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 8; nz.inputs["Roughness"].default_value = .62
        if stretch: mp.inputs["Scale"].default_value = stretch
        L.new(tc.outputs["Object"], mp.inputs["Vector"]); L.new(mp.outputs["Vector"], nz.inputs["Vector"])
        if noise:
            rp = N.new("ShaderNodeValToRGB"); c = hexc(col); d = hexc(col2) if col2 else tuple(x * (1 - noise) for x in c[:3]) + (1,)
            rp.color_ramp.elements[0].position = .32; rp.color_ramp.elements[1].position = .68; rp.color_ramp.elements[0].color = d; rp.color_ramp.elements[1].color = c
            L.new(nz.outputs["Fac"] if "Fac" in nz.outputs else nz.outputs[0], rp.inputs["Fac"]); L.new(rp.outputs["Color"], p.inputs["Base Color"])
        if bump:
            b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = .05; L.new(nz.outputs["Fac"] if "Fac" in nz.outputs else nz.outputs[0], b.inputs["Height"]); L.new(b.outputs["Normal"], p.inputs["Normal"])
    return m

def area(loc, target, size, power, col, sy=None):
    l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = power; l.color = hexc(col)[:3]
    if sy: l.shape = "RECTANGLE"; l.size_y = sy
    o = bpy.data.objects.new("a", l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o

def cam(loc, target, ortho):
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = ortho; o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o; return o

def shot(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

# 四組畫風的材質：骰子的本體和點、按鈕（主要、次要、警示）的面和邊、牆和地板
STYLE = {
    "modern": dict(die=("#efe3c8", .34, .35, "#cdb68e"), pip="#2a1a10", warm="#ffb868", cool="#7fb4ff"),
    "east": dict(die=("#e9dcc0", .4, .25, "#c4a878"), pip="#a3281c", warm="#ffc27a", cool="#ffdcae"),
    "west": dict(die=("#e4d6b4", .55, .05, "#b79f6d"), pip="#3b2c17", warm="#ffd9a0", cool="#e8e2cf"),
    "fancy": dict(die=("#fff1cf", .62, .0, "#ffe2ad"), pip="#8a4bb0", warm="#ffcf94", cool="#d9b8ff"),
}
