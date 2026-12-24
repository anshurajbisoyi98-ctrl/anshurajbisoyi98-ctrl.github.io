"""Path-traces the console in Blender. Layout comes from layout.json, which the page's CSS follows too.

    python tools/console/render.py wide off out.png --scale 1 --samples 96 --font name.ttf

States: off (controls at rest), on (keys pressed, switches over), lamp (at rest, key light moved right), cap (one fader cap).
Units: 1 Blender unit = 1 layout unit. The panel's face is z = 0. y is flipped, because the page counts down.
"""
import argparse
import json
import math
from pathlib import Path

import bpy
import bmesh  # after bpy, which provides it
from mathutils import Matrix, Vector
import uharfbuzz as hb
from shapely.affinity import scale, translate
from shapely.geometry import Polygon
from shapely.ops import unary_union

ap = argparse.ArgumentParser()
ap.add_argument("layout"); ap.add_argument("state"); ap.add_argument("out")
ap.add_argument("--scale", type=float, default=1); ap.add_argument("--samples", type=int, default=96)
ap.add_argument("--font", required=True)
args = ap.parse_args()
L = json.loads((Path(__file__).parent / "layout.json").read_text())[args.layout]
W, H = L["size"]
M = L["margin"]
ON = args.state == "on"
CAP = args.state == "cap"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
link = scene.collection.objects.link


# ---------- materials
def material(name, color, metallic=0.0, rough=0.5, grain=0.0, grain_scale=9.0, coat=0.0, spec=0.5, wear=0.0, spun=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.03
    geo = n.new("ShaderNodeNewGeometry")
    if grain:
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = grain_scale; t.inputs["Detail"].default_value = 3
        l.new(geo.outputs["Position"], t.inputs["Vector"])
        bump = n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = grain; bump.inputs["Distance"].default_value = 0.05
        l.new(t.outputs[0], bump.inputs["Height"]); l.new(bump.outputs[0], b.inputs["Normal"])
    if wear:  # broad smudges in the roughness, the way handled metal looks
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 0.05; t.inputs["Detail"].default_value = 6
        l.new(geo.outputs["Position"], t.inputs["Vector"])
        r = n.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = 0.3; r.inputs["From Max"].default_value = 0.7
        r.inputs["To Min"].default_value = rough - wear; r.inputs["To Max"].default_value = rough + wear
        l.new(t.outputs[0], r.inputs["Value"]); l.new(r.outputs[0], b.inputs["Roughness"])
    if spun:
        b.inputs["Anisotropic"].default_value = spun
        tan = n.new("ShaderNodeTangent"); tan.direction_type = "RADIAL"; tan.axis = "Z"
        l.new(tan.outputs[0], b.inputs["Tangent"])
    return m


ALU = material("aluminium", (0.60, 0.605, 0.595), 1, 0.44, wear=0.03)  # pack.py adds the blasted grain, which the denoiser would smear
ALU_CUT = material("cut aluminium", (0.86, 0.86, 0.85), 1, 0.25, spun=0.75)
STEEL = material("steel", (0.62, 0.62, 0.62), 1, 0.2)
INK = material("ink fill", (0.012, 0.013, 0.014), 0, 0.5)
BLACK = material("rubber", (0.022, 0.023, 0.024), 0, 0.52, grain=0.25, grain_scale=7)
GAP = material("inside", (0.006, 0.006, 0.006), 0, 0.8)
GLASS = material("display glass", (0.0045, 0.006, 0.0055), 0, 0.1, spec=0.05)
ORANGE = material("orange cap", (0.95, 0.10, 0.006), 0, 0.48, grain=0.12, grain_scale=8, spec=0.12)
PALE = material("pale cap", (0.74, 0.735, 0.70), 0, 0.48, grain=0.12, grain_scale=8, spec=0.2)
WHITE = material("white line", (0.85, 0.85, 0.82), 0, 0.5)


# ---------- shapes
def rounded(x, y, w, h, r, n=10):
    pts = []
    for cx, cy, a in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        pts += [(cx + r * math.cos(math.radians(a + 90 * i / n)), cy + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return pts


def circle(x, y, r, n=96):
    return [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def plate(name, outlines, z0, z1, bevel, mat, location=(0, 0, 0)):
    """A flat shape, holes included, between z0 and z1 with a real chamfer. The y axis is flipped here."""
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    for pts in outlines:
        s = c.splines.new("POLY"); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, (x, y) in zip(s.points, pts):
            p.co = (x, -y, 0, 1)
    c.extrude = (z1 - z0) / 2 - bevel
    c.bevel_depth, c.bevel_resolution, c.offset = bevel, 3, -bevel
    c.materials.append(mat)
    o = bpy.data.objects.new(name, c); link(o)
    o.location = (location[0], -location[1], location[2] + (z0 + z1) / 2)
    return o


def lettering(text, x, baseline, width):
    """The text's outlines, overlaps merged, as rings ready to be cut out of the face."""
    font = hb.Font(hb.Face(hb.Blob.from_file_path(args.font)))
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(font, buf)
    shape, pen_x = Polygon(), 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        rings, cur = [], []
        for op, c in glyph(font, info.codepoint):
            if op == "M":
                cur = [c[-1]]; rings.append(cur)
            elif op == "L":
                cur.append(c[-1])
            elif op in "QC":
                p = [cur[-1], *c]
                for k in range(1, 15):
                    q, t = p, k / 14
                    while len(q) > 1:
                        q = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(q, q[1:])]
                    cur.append(q[0])
        # Non-zero winding: counters run the other way round
        area2 = lambda r: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))
        solid = [r for r in rings if area2(r) < 0]; hollow = [r for r in rings if area2(r) > 0]
        g = unary_union([Polygon(r).buffer(0) for r in solid]).difference(unary_union([Polygon(r).buffer(0) for r in hollow]))
        shape = shape.union(translate(g, pen_x)); pen_x += pos.x_advance
    left, _, right, _ = shape.bounds
    k = width / (right - left)
    print(f"{text!r}: font size {font.face.upem * k:.2f}, left edge {left * k:.2f}")
    # Rounded by a hair, as a cutter would leave it
    shape = scale(translate(shape, -left), k, k, origin=(0, 0)).simplify(0.004).buffer(-0.06).buffer(0.12).buffer(-0.06).simplify(0.004)
    parts = shape.geoms if hasattr(shape, "geoms") else [shape]
    return [[(x + a, baseline - b) for a, b in ring.coords[:-1]] for g in parts for ring in (g.exterior, *g.interiors)]


def glyph(font, gid):
    out = []
    f = hb.DrawFuncs()
    f.set_move_to_func(lambda x, y, d: out.append(("M", [(x, y)])))
    f.set_line_to_func(lambda x, y, d: out.append(("L", [(x, y)])))
    f.set_quadratic_to_func(lambda a, b, x, y, d: out.append(("Q", [(a, b), (x, y)])))
    f.set_cubic_to_func(lambda a, b, c, e, x, y, d: out.append(("C", [(a, b), (c, e), (x, y)])))
    font.draw_glyph(gid, f)
    return out


# ---------- the object
kx, ky, kr = L["knob"]
dx, dy, dw, dh = L["display"]


def fader_cap(x, y):
    plate("cap", [rounded(-3.6, -5, 7.2, 10, 0.9)], 0.35, 4.2, 0.55, BLACK, location=(x, y, 0))
    plate("cap top", [rounded(-2.7, -4.2, 5.4, 8.4, 0.6)], 4.15, 4.5, 0.15, BLACK, location=(x, y, 0))
    plate("cap line", [rounded(-0.32, -4.2, 0.64, 8.4, 0.05)], 4.3, 4.56, 0.02, WHITE, location=(x, y, 0))


if CAP:
    fader_cap(0, 0)
else:
    holes = [rounded(dx, dy, dw, dh, 2.2), circle(kx, ky, kr + 1.1)]
    holes += [rounded(x - 0.45, y - 0.45, w + 0.9, h + 0.9, 1.9) for x, y, w, h in L["keys"]]
    holes += [rounded(x - 1, y - 0.9, w + 2, 1.8, 0.9) for x, y, w in L["faders"]]
    holes += [circle(x, y, 2.05) for x, y in L["screws"]]
    names = [outline for n in L["name"] for outline in lettering(*n)]
    plate("face", [rounded(0, 0, W, H, 4.5), *holes, *names], -1.6, 0, 0.16, ALU)
    plate("body", [rounded(0.02, 0.02, W - 0.04, H - 0.04, 4.5), *holes], -4.6, -1.66, 0.3, ALU)
    # Ink at the bottom of the engraving, only behind the letters
    for i, (_, x, base, width) in enumerate(L["name"]):
        plate("ink", [rounded(x - 2, base - 15, width + 4, 21, 0.5)], -1.4 - i / 50, -0.62 - i / 50, 0, INK)
    plate("inside", [rounded(1, 1, W - 2, H - 2, 4)], -4.7, -4.2, 0, GAP)

    # Display: gasket, then glass set below the face
    plate("gasket", [rounded(dx + .02, dy + .02, dw - .04, dh - .04, 2.2), rounded(dx + 1, dy + 1, dw - 2, dh - 2, 1.5)], -3, -0.75, 0.2, BLACK)
    plate("glass", [rounded(dx + 0.5, dy + 0.5, dw - 1, dh - 1, 1.6)], -3, -1.15, 0.05, GLASS)

    for x, y in L["screws"]:
        hexagon = [(0.95 * math.cos(math.radians(60 * i + 17 * x)), 0.95 * math.sin(math.radians(60 * i + 17 * x))) for i in range(6)]
        plate("screw", [circle(0, 0, 1.85), hexagon], -1.2, -0.08, 0.14, STEEL, location=(x, y, 0))
        plate("socket", [circle(0, 0, 1.6)], -1.6, -1.05, 0, GAP, location=(x, y, 0))

    # Selector: skirt, fluted grip, spun cap. Everything is the same at any angle, so the page only turns the pointer line.
    plate("skirt", [circle(0, 0, kr + 0.7)], -1, 0.9, 0.3, STEEL, location=(kx, ky, 0))
    flutes = 48
    grip = [((kr - 0.35 * (0.5 + 0.5 * math.cos(flutes * a))) * math.cos(a), (kr - 0.35 * (0.5 + 0.5 * math.cos(flutes * a))) * math.sin(a))
            for a in (2 * math.pi * i / (flutes * 12) for i in range(flutes * 12))]
    plate("grip", [grip], 0.8, 6, 0.5, BLACK, location=(kx, ky, 0))
    plate("collar", [circle(0, 0, kr - 1, 160)], 5.5, 6.12, 0.1, BLACK, location=(kx, ky, 0))  # a clean top over the fluted fill
    plate("spun", [circle(0, 0, kr - 2.7, 160)], 6, 6.7, 0.22, ALU_CUT, location=(kx, ky, 0))

    for (x, y, w, h), mat in zip(L["keys"], (ORANGE, PALE)):
        z = -1.15 if ON else 0
        plate("key", [rounded(x, y, w, h, 1.6)], -4.1 + z, 1.9 + z, 0.42, mat)
    for x, y in L["toggles"]:
        nut = [(3.7 * math.cos(math.radians(60 * i + 30)), 3.7 * math.sin(math.radians(60 * i + 30))) for i in range(6)]
        plate("nut", [nut], 0, 0.9, 0.18, STEEL, location=(x, y, 0))
        plate("bush", [circle(0, 0, 2.5)], 0.8, 1.7, 0.2, STEEL, location=(x, y, 0))
        plate("bore", [circle(0, 0, 1.8)], 1.5, 1.72, 0, GAP, location=(x, y, 0))
        lean = math.radians(34 if ON else -34)
        me = bpy.data.meshes.new("lever")
        bm = bmesh.new(); rings, prev = 24, None
        profile = [(0, 0.72), (3.4, 0.86), (6.0, 1.22), (6.7, 1.24), (7.2, 1.05), (7.5, 0.7), (7.62, 0.25), (7.63, 0.001)]
        for zz, r in profile:
            ring = [bm.verts.new((r * math.cos(2 * math.pi * i / rings), r * math.sin(2 * math.pi * i / rings), zz)) for i in range(rings)]
            if prev:
                for i in range(rings):
                    bm.faces.new((prev[i], prev[(i + 1) % rings], ring[(i + 1) % rings], ring[i]))
            prev = ring
        bm.to_mesh(me); bm.free()
        for f in me.polygons:
            f.use_smooth = True
        me.materials.append(STEEL)
        me.transform(Matrix.Scale(1.3, 4))
        o = bpy.data.objects.new("lever", me); link(o)
        sub = o.modifiers.new("s", "SUBSURF"); sub.levels = sub.render_levels = 2
        o.location, o.rotation_euler = (x, -y, 0.9), (0, lean, 0)

# The surface that only receives shadow
floor = bpy.data.meshes.new("floor")
floor.from_pydata([(-600, -600, 0), (600, -600, 0), (600, 600, 0), (-600, 600, 0)], [], [(0, 1, 2, 3)])
fo = bpy.data.objects.new("floor", floor); link(fo); fo.is_shadow_catcher = True
fo.location.z = 0 if CAP else -4.8
floor.materials.append(material("bench", (0.75, 0.75, 0.73), 0, 0.9))


# ---------- light: a warm softbox high on the left, a cool strip on the right, a long strip for the metal to reflect
cx, cy = (0, 0) if CAP else (W / 2, -H / 2)
span = 196
SHIFT = 0.75 if args.state == "lamp" else 0


def area(name, at, look, size, power, color):
    d = bpy.data.lights.new(name, "AREA"); d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", *size, power, color
    o = bpy.data.objects.new(name, d); link(o)
    o.location = Vector((cx + at[0] * span, cy + at[1] * span, at[2] * span))
    aim = Vector((cx + look[0] * span, cy + look[1] * span, 0)) - o.location
    o.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()


area("key", (-0.75 + SHIFT, 0.8, 0.85), (0, 0, 0), (70, 50), 5.2e5, (1, 0.93, 0.84))
area("fill", (1.2, -0.1, 0.8), (0.1, 0, 0), (30, 150), 1.1e5, (0.84, 0.92, 1))
area("sky", (-0.25 + SHIFT * 0.6, 0.35, 1.7), (0, 0, 0), (150, 60), 4.2e5, (1, 0.98, 0.95))
world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.95, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.25

# ---------- camera: straight on with a long lens, so flat things stay square and tall things show a little side
view = (22, 24) if CAP else (W + 2 * M, H + 2 * M)
cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam); link(co); scene.camera = co
dist = 900
co.location = (cx, cy, dist)
cam.clip_end = 3000
cam.sensor_fit = "HORIZONTAL"; cam.sensor_width = 36; cam.lens = 36 * dist / view[0]

px = (484 if CAP else L["px"]) * args.scale
r = scene.render
r.resolution_x, r.resolution_y = round(px), round(px * view[1] / view[0])
r.film_transparent = True
r.engine = "CYCLES"
if ON:  # only the keys and switches differ, so render just that side
    left = min(x for x, *_ in L["keys"] + L["toggles"]) - 8
    r.use_border, r.border_min_x = True, (left + M) / view[0]
c = scene.cycles
c.device, c.samples, c.use_denoising, c.denoiser = "CPU", args.samples, True, "OPENIMAGEDENOISE"
c.use_adaptive_sampling, c.adaptive_threshold = True, 0.02
c.max_bounces, c.glossy_bounces, c.diffuse_bounces = 6, 4, 3
c.filter_width = 1.2
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
r.filepath = str(Path(args.out).resolve())
bpy.ops.render.render(write_still=True)
