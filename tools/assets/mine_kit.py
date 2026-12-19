# Bausatz der Kohlemine (Ebene 2), komplett per Skript in Blender gebaut:
# Gleis, Drehplatte, Lore mit Ladung, Kohlehaufen, Geröll, Felsbrocken, Grubenlampen, Kristalle, Portalbogen.
# Türstöcke, Verzug, Wegweiser und Spinnweben entstehen im Spiel (world2.js) mit den Holztexturen des Dorf-Pakets.
# Aufruf: python3 -I mine_kit.py -- ausgabe.glb
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix

OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
R = random.Random(2207)

def hexc(h):
    r, g, b = ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))
MATS = {}
def mat(name, color, emission=None, strength=1.0, rough=0.85, metal=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*hexc(color), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emission is not None:
        b.inputs['Emission Color'].default_value = (*hexc(emission), 1); b.inputs['Emission Strength'].default_value = strength
    MATS[name] = m; return m
HOLZ = lambda: mat('Mine_Holz', 0x6a4a2c)
EISEN = lambda: mat('Mine_Eisen', 0x4a4e58, rough=0.5, metal=0.6)
ROST = lambda: mat('Mine_Rost', 0x7a4630, rough=0.8, metal=0.3)
KOHLE = lambda: mat('Mine_Kohle', 0x17181e, rough=0.45)
KOHLE2 = lambda: mat('Mine_Kohleglanz', 0x2c3442, rough=0.3)
FELS = lambda: mat('Mine_Fels', 0x565962)
FELS2 = lambda: mat('Mine_Felsdunkel', 0x3c3e48)
LICHT = lambda: mat('Mine_Lampenlicht', 0xbfefff, emission=0x8fe4ff, strength=2.5)
GRUEN = lambda: mat('Mine_Lampengruen', 0xbfffd8, emission=0x6affa8, strength=2.5)
KRISTALL = lambda: mat('Mine_Kristall', 0x7af0e0, emission=0x38d8c0, strength=1.8, rough=0.3)
STEIN = lambda: mat('Mine_Portalstein', 0x464a58)
RUNE = lambda: mat('Mine_Rune', 0x9afff0, emission=0x4ae8d0, strength=2.5)

def finish(name, bm, mats, smooth=False):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = smooth
    bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def box(bm, c, s, mi=0, rot=None):
    """Quader um c mit Kantenlängen s (optional gedreht um Matrix rot)."""
    r = bmesh.ops.create_cube(bm, size=1.0)
    M = Matrix.Translation(c) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((*s, 1))
    bmesh.ops.transform(bm, matrix=M, verts=r['verts'])
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi
def cyl(bm, p0, p1, r0, r1, mi=0, seg=8, caps=True):
    """Kegelstumpf von p0 nach p1."""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    r = bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    M = Matrix.Translation((p0 + p1) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=M, verts=r['verts'])
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi
def rock(bm, c, s, mi=0, sub=1, rough=0.28, flat_bottom=None):
    """Kantiger Brocken: verformte Ikosphäre."""
    r = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    for v in r['verts']:
        k = 1 + (R.random() - 0.5) * 2 * rough
        v.co = Vector((v.co.x * s[0] * k, v.co.y * s[1] * k, v.co.z * s[2] * k))
        if flat_bottom is not None and v.co.z < flat_bottom: v.co.z = flat_bottom
        v.co += Vector(c)
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi

# ---------------------------------------------------------------- Gleis: 2,4 m, Spurweite 0,6 m, vier Schwellen. Längs = Y
def gleis():
    bm = bmesh.new()
    for x in (-0.3, 0.3):
        box(bm, (x, 0, 0.115), (0.05, 2.4, 0.07), 0)     # Schienenkopf
        box(bm, (x, 0, 0.085), (0.09, 2.4, 0.02), 0)     # Schienenfuß
    for i in range(4):
        y = -0.9 + i * 0.6
        box(bm, (0, y + (R.random() - 0.5) * 0.04, 0.04), (1.0, 0.16, 0.08), 1, Matrix.Rotation((R.random() - 0.5) * 0.08, 4, 'Z'))
        for x in (-0.3, 0.3): box(bm, (x, y, 0.09), (0.13, 0.07, 0.02), 2)   # Schienennägel/Platten
    finish('Gleis', bm, [EISEN(), HOLZ(), ROST()])
gleis()

# ---------------------------------------------------------------- Drehplatte für Streckenkreuze
def drehplatte():
    bm = bmesh.new()
    cyl(bm, (0, 0, 0.0), (0, 0, 0.06), 0.95, 0.95, 0, 20)
    cyl(bm, (0, 0, 0.06), (0, 0, 0.075), 0.2, 0.2, 2, 8)
    for a in (0, math.pi / 2):
        rot = Matrix.Rotation(a, 4, 'Z')
        for x in (-0.3, 0.3): box(bm, rot @ Vector((x, 0, 0.095)), (0.05, 1.8, 0.07), 1, rot)
    finish('Drehplatte', bm, [ROST(), EISEN(), EISEN()])
drehplatte()

# ---------------------------------------------------------------- Lore (Hunt): Kasten 1,3 × 0,8 m, Räder auf Spur 0,6 m
def lore():
    bm = bmesh.new()
    # Kasten als Trapezwanne: unten schmaler
    b0, b1, l0, l1, z0, z1 = 0.30, 0.42, 0.52, 0.66, 0.32, 0.98
    vb = [bm.verts.new((sx * b0, sy * l0, z0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    vt = [bm.verts.new((sx * b1, sy * l1, z1)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ib = [bm.verts.new((sx * (b0 - 0.03), sy * (l0 - 0.03), z0 + 0.04)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    it = [bm.verts.new((sx * (b1 - 0.035), sy * (l1 - 0.035), z1)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((vb[i], vb[j], vt[j], vt[i])).material_index = 0            # außen
        bm.faces.new((ib[j], ib[i], it[i], it[j])).material_index = 3            # innen
        bm.faces.new((vt[i], vt[j], it[j], it[i])).material_index = 1            # Rand
    bm.faces.new(list(reversed(vb))).material_index = 0
    bm.faces.new(ib).material_index = 3
    # Eisenbänder und Rahmen
    for z, k in ((0.5, 0.33), (0.82, 0.39)):
        box(bm, (0, 0, z), (2 * k + 0.05, 2 * (l0 + (l1 - l0) * (z - z0) / (z1 - z0)) + 0.05, 0.05), 1)
    box(bm, (0, 0, 0.27), (0.5, 1.2, 0.08), 1)
    for y in (-0.72, 0.72): box(bm, (0, y, 0.3), (0.12, 0.2, 0.06), 1)            # Kupplung
    # Achsen und Räder
    for y in (-0.36, 0.36):
        cyl(bm, (-0.36, y, 0.17), (0.36, y, 0.17), 0.03, 0.03, 1, 6)
        for x in (-0.3, 0.3):
            cyl(bm, (x - 0.035, y, 0.17), (x + 0.035, y, 0.17), 0.17, 0.17, 2, 10)
            cyl(bm, (x - 0.05, y, 0.17), (x + 0.05, y, 0.17), 0.06, 0.06, 1, 6)
    finish('Lore', bm, [mat('Mine_Lorenblech', 0x5a4a40, rough=0.7, metal=0.4), EISEN(), ROST(), mat('Mine_Loreninnen', 0x2a2422)])
    # Ladung: Kohlebrocken, die über den Rand schauen
    bm = bmesh.new()
    for i in range(9):
        rock(bm, ((R.random() - 0.5) * 0.5, (R.random() - 0.5) * 0.9, 0.93 + R.random() * 0.14), (0.16 + R.random() * 0.1,) * 3, 0 if i % 3 else 1, 1, 0.3)
    finish('Lore_Ladung', bm, [KOHLE(), KOHLE2()])
lore()

# ---------------------------------------------------------------- Kohlehaufen, Geröll (Einsturz), Felsbrocken
def haufen():
    bm = bmesh.new()
    for i in range(14):
        a, d = R.random() * 6.28, R.random() ** 0.7 * 0.75
        rock(bm, (math.cos(a) * d, math.sin(a) * d, 0.12 + (0.75 - d) * 0.5 * R.random()), (0.2 + R.random() * 0.16,) * 3, 0 if i % 4 else 1, 1, 0.3, 0.0)
    finish('Kohlehaufen', bm, [KOHLE(), KOHLE2()])
    # Einsturz: füllt einen 3,2–4 m breiten Gang, läuft nach vorne (−Y) flach aus
    bm = bmesh.new()
    for i in range(26):
        x = (R.random() - 0.5) * 4.2; y = -1.6 + R.random() * 3.2
        top = max(0.3, 3.3 * (0.35 + 0.65 * (y + 1.6) / 3.2)); z = R.random() ** 1.4 * top
        s = 0.42 + R.random() * 0.5
        rock(bm, (x, y, z), (s, s * (0.8 + R.random() * 0.4), s * (0.7 + R.random() * 0.4)), 0 if i % 3 else 1, 1, 0.3, 0.0)
    for i in range(3):   # gebrochene Stempel ragen heraus
        x = (R.random() - 0.5) * 2.6
        cyl(bm, (x, -1.2 + R.random(), 0.2), (x + (R.random() - 0.5) * 1.6, -0.2 + R.random(), 1.6 + R.random()), 0.11, 0.1, 2, 7)
    finish('Geroell', bm, [FELS(), FELS2(), HOLZ()])
    for n, s in (('Fels_1', (0.55, 0.45, 0.4)), ('Fels_2', (0.9, 0.7, 0.6)), ('Fels_3', (0.3, 0.26, 0.22))):
        bm = bmesh.new(); rock(bm, (0, 0, s[2] * 0.7), s, 0, 1, 0.3, 0.0); finish(n, bm, [FELS()])
    # Säulenfels für die Wächterhalle
    bm = bmesh.new()
    for i in range(5):
        z = i * 1.0; k = 1.0 - i * 0.09
        rock(bm, ((R.random() - 0.5) * 0.25, (R.random() - 0.5) * 0.25, z + 0.5), (0.95 * k, 0.9 * k, 0.75), i % 2, 1, 0.2, 0.0 if i == 0 else None)
    finish('Felssaeule', bm, [FELS(), FELS2()])
haufen()

# ---------------------------------------------------------------- Grubenlampe (hängt am Haken, Ursprung = Aufhängepunkt)
def lampe(name, licht):
    bm = bmesh.new()
    cyl(bm, (0, 0, 0), (0, 0, -0.16), 0.008, 0.008, 0, 5)                    # Haken/Kette
    cyl(bm, (0, 0, -0.16), (0, 0, -0.2), 0.03, 0.075, 0, 8)                   # Deckel
    cyl(bm, (0, 0, -0.2), (0, 0, -0.23), 0.08, 0.08, 0, 8)
    cyl(bm, (0, 0, -0.23), (0, 0, -0.42), 0.055, 0.055, 1, 8, False)          # Glas
    for i in range(4):
        a = i * math.pi / 2 + 0.4
        cyl(bm, (math.cos(a) * 0.07, math.sin(a) * 0.07, -0.23), (math.cos(a) * 0.07, math.sin(a) * 0.07, -0.42), 0.007, 0.007, 0, 4)
    cyl(bm, (0, 0, -0.42), (0, 0, -0.47), 0.085, 0.07, 0, 8)                  # Boden/Tank
    finish(name, bm, [mat('Mine_Messing', 0x8a7438, rough=0.5, metal=0.7), licht])
lampe('Grubenlampe', LICHT()); lampe('Grubenlampe_Gruen', GRUEN())

# ---------------------------------------------------------------- Kristalle (leuchten blaugrün)
def kristall():
    bm = bmesh.new()
    for i in range(6):
        a = R.random() * 6.28; d = 0.1 + R.random() * 0.35; h = 0.5 + R.random() * 0.9; r = 0.09 + R.random() * 0.08
        base = Vector((math.cos(a) * d, math.sin(a) * d, 0)); tip = base + Vector((math.cos(a) * h * 0.35, math.sin(a) * h * 0.35, h))
        cyl(bm, base, base.lerp(tip, 0.8), r, r * 0.85, 0, 6, False); cyl(bm, base.lerp(tip, 0.8), tip, r * 0.85, 0.0, 0, 6, False)
    for i in range(5): rock(bm, ((R.random() - 0.5) * 0.9, (R.random() - 0.5) * 0.9, 0.08), (0.22, 0.2, 0.14), 1, 1, 0.3, 0.0)
    finish('Kristall', bm, [KRISTALL(), FELS2()])
kristall()

# ---------------------------------------------------------------- Portalbogen: Steinring aus Keilsteinen, Runen an der Stirn. Öffnung zeigt nach −Y/+Y
def portal():
    bm = bmesh.new()
    n, RAD = 13, 2.2
    for i in range(n):
        a = math.pi * (-0.12 + 1.24 * i / (n - 1)); c = Vector((math.cos(a) * RAD, 0, math.sin(a) * RAD + 1.25))
        rot = Matrix.Rotation(-(a - math.pi / 2), 4, 'Y')
        box(bm, c, (1.02 + (i % 2) * 0.08, 0.7 + (i % 3) * 0.06, 0.62), 0, rot)
        box(bm, c + Vector((0, -0.37 - (i % 3) * 0.03, 0)), (0.3, 0.03, 0.34), 1, rot)   # Rune vorn
    for sx in (-1, 1):
        box(bm, (sx * 2.35, 0, 0.3), (1.3, 1.1, 0.6), 0); box(bm, (sx * 2.3, 0, 0.72), (1.05, 0.9, 0.3), 0)
    box(bm, (0, 0.2, 0.1), (5.4, 1.6, 0.2), 0)        # Schwelle
    finish('Portalbogen', bm, [STEIN(), RUNE()])
portal()

for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_cameras=False, export_lights=False)
tris = 0
for o in bpy.data.objects:
    o.data.calc_loop_triangles(); print(o.name.ljust(20), len(o.data.loop_triangles)); tris += len(o.data.loop_triangles)
print('DONE', OUT, tris, 'Dreiecke')
