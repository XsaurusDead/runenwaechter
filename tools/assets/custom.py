# Eigene Modelle für Runenwächter 2, komplett per Skript in Blender gebaut.
# Aufruf: python3 -I custom.py -- ausgabe.glb
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix

OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, emission=None, strength=1.0, rough=0.8, metal=0.0, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emission:
        b.inputs['Emission Color'].default_value = (*emission, 1)
        b.inputs['Emission Strength'].default_value = strength
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    return m

def hexc(h):
    r, g, b = ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))

def lathe(bm, profile, segs, mat_index, close_top=True, close_bottom=True, twist=0.0):
    """Rotationskörper um die Z-Achse. profile: Liste (radius, z)."""
    rings = []
    for i, (r, z) in enumerate(profile):
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs + twist * i
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        rings.append(ring)
    faces = []
    for i in range(len(rings) - 1):
        for s in range(segs):
            a, b = rings[i][s], rings[i][(s + 1) % segs]
            c, d = rings[i + 1][(s + 1) % segs], rings[i + 1][s]
            f = bm.faces.new((a, b, c, d)); f.material_index = mat_index; f.smooth = True; faces.append(f)
    if close_bottom:
        f = bm.faces.new(list(reversed(rings[0]))); f.material_index = mat_index
    if close_top:
        f = bm.faces.new(rings[-1]); f.material_index = mat_index
    return faces

def finish(name, bm, mats, matrix=None):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if matrix is not None:
        me.transform(matrix)
    return ob

def gem(bm, center, r, h, mat_index, sides=6):
    top = bm.verts.new((center[0], center[1], center[2] + h))
    bot = bm.verts.new((center[0], center[1], center[2] - h * 0.6))
    ring = [bm.verts.new((center[0] + math.cos(2 * math.pi * i / sides) * r, center[1] + math.sin(2 * math.pi * i / sides) * r, center[2])) for i in range(sides)]
    for i in range(sides):
        a, b = ring[i], ring[(i + 1) % sides]
        f = bm.faces.new((a, b, top)); f.material_index = mat_index
        f = bm.faces.new((b, a, bot)); f.material_index = mat_index

def torus(bm, center, R, r, mat_index, seg=16, tube=6):
    rings = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ring = []
        for j in range(tube):
            b = 2 * math.pi * j / tube
            ring.append(bm.verts.new((center[0] + math.cos(a) * (R + math.cos(b) * r), center[1] + math.sin(a) * (R + math.cos(b) * r), center[2] + math.sin(b) * r)))
        rings.append(ring)
    for i in range(seg):
        for j in range(tube):
            f = bm.faces.new((rings[i][j], rings[(i + 1) % seg][j], rings[(i + 1) % seg][(j + 1) % tube], rings[i][(j + 1) % tube]))
            f.material_index = mat_index; f.smooth = True

# Blender: Z oben, Y vorne. glTF/three.js: Y oben, -Z vorne.  Blender (x, y, z) -> three (x, z, -y)
TO_FORWARD = Matrix.Rotation(-math.pi / 2, 4, 'X')  # Blender +Z -> Blender +Y (= three -Z, vom Körper weg)

# ---------------------------------------------------------------- Zauberstäbe
def wand(name, wood, accent, crystal, style=0, wood_metal=0.0, feature=None):
    bm = bmesh.new()
    mats = [mat(name + '_Holz', hexc(wood), rough=0.75 if not wood_metal else 0.3, metal=wood_metal), mat(name + '_Metall', hexc(accent), rough=0.35, metal=0.9), mat(name + '_Kristall', hexc(crystal), emission=hexc(crystal), strength=3.0, rough=0.2)]
    # Griff mit Knauf (z von -0.09 bis 0.30)
    prof = [(0.0, -0.092), (0.010, -0.090), (0.0135, -0.082), (0.012, -0.072), (0.0095, -0.066), (0.0125, -0.058), (0.014, -0.03), (0.0135, 0.0), (0.0115, 0.03), (0.0125, 0.036), (0.0105, 0.042)]
    lathe(bm, prof, 12, 0, close_top=False)
    # Schaft, leicht gedreht und verjüngt
    n = 14
    def wob(i):
        if style == 1: return 0.0012 * math.sin(i * 1.9)
        if style == 3: return 0.0026 * max(0.0, math.sin(i * 1.35)) ** 3      # Knochen: Gelenkknoten
        if style == 4: return 0.0016 * math.sin(i * 2.6) + 0.001               # Horn: Rillen
        return 0
    shaft = [(0.0105 - 0.0058 * (i / n) + wob(i), 0.042 + 0.238 * (i / n)) for i in range(n + 1)]
    lathe(bm, shaft, 8 if style != 2 else 6, 0, close_bottom=False, twist={2: 0.0, 3: 0.05, 4: 0.55}.get(style, 0.22))
    if feature == 'ringe':   # drei zusätzliche Zierringe am Schaft
        for z in (0.09, 0.15, 0.21): torus(bm, (0, 0, z), 0.0105 - 0.0058 * ((z - 0.042) / 0.238) + 0.0012, 0.0016, 1, 12, 5)
    if feature == 'feder':   # Feder am Griff (flach, zwei Seiten)
        base = Vector((0.013, 0, 0.03)); tipv = Vector((0.05, 0, -0.075)); side = Vector((0, 0.013, 0))
        mid = (base + tipv) * 0.5 + Vector((0.012, 0, 0))
        vs = [bm.verts.new(base), bm.verts.new(mid + side), bm.verts.new(tipv), bm.verts.new(mid - side)]
        f = bm.faces.new(vs); f.material_index = 2
        f = bm.faces.new([bm.verts.new(v.co + Vector((0.0005, 0, 0.0005))) for v in reversed(vs)]); f.material_index = 2
    if feature == 'stern':   # Sternenkranz: kleine Kristalle um die Fassung
        for k in range(5):
            a = 2 * math.pi * k / 5 + 0.3
            gem(bm, (math.cos(a) * 0.019, math.sin(a) * 0.019, 0.285), 0.0032, 0.008, 2, 4)
    if feature == 'dornen':  # Hornspitzen unterhalb der Fassung
        for k in range(4):
            a = 2 * math.pi * k / 4 + 0.4
            c = Vector((math.cos(a), math.sin(a), 0))
            b0 = c * 0.007 + Vector((0, 0, 0.235)); t = c * 0.022 + Vector((0, 0, 0.262)); s2 = Vector((-c.y, c.x, 0)) * 0.003
            v = [bm.verts.new(b0 + s2), bm.verts.new(b0 - s2), bm.verts.new(b0 + Vector((0, 0, 0.008))), bm.verts.new(t)]
            for idx in ((0, 1, 3), (1, 2, 3), (2, 0, 3), (1, 0, 2)):
                f = bm.faces.new([v[i] for i in idx]); f.material_index = 1
    # Metallringe
    for z in (-0.062, 0.039): torus(bm, (0, 0, z), 0.0128, 0.0026, 1, 14, 6)
    # Fassung und Kristall an der Spitze
    for k in range(3):
        a = 2 * math.pi * k / 3
        p0 = Vector((math.cos(a) * 0.0052, math.sin(a) * 0.0052, 0.268)); p1 = Vector((math.cos(a) * 0.0105, math.sin(a) * 0.0105, 0.292)); p2 = Vector((math.cos(a) * 0.006, math.sin(a) * 0.006, 0.312))
        for q0, q1 in ((p0, p1), (p1, p2)):
            d = (q1 - q0); side = Vector((-math.sin(a), math.cos(a), 0)) * 0.0018; out = Vector((math.cos(a), math.sin(a), 0)) * 0.0016
            vs = [bm.verts.new(q0 - side + out), bm.verts.new(q0 + side + out), bm.verts.new(q1 + side + out), bm.verts.new(q1 - side + out), bm.verts.new(q0 - side - out), bm.verts.new(q0 + side - out), bm.verts.new(q1 + side - out), bm.verts.new(q1 - side - out)]
            for idx in ((0, 1, 2, 3), (5, 4, 7, 6), (1, 5, 6, 2), (4, 0, 3, 7)):
                f = bm.faces.new([vs[i] for i in idx]); f.material_index = 1
    gem(bm, (0, 0, 0.296), 0.0085, 0.022, 2, 6)
    return finish(name, bm, mats, TO_FORWARD)

wand('Stab_Lehrling', 0x5a3a24, 0xc9a227, 0xb48cff, 0)
wand('Stab_Wurzelholz', 0x3a2a1c, 0x8a8f98, 0x6aff9a, 1)
wand('Stab_Elfenbein', 0xe8dcc0, 0xd8b040, 0x7ad8ff, 2)
wand('Stab_Knochen', 0xd8d0b8, 0x5a5048, 0xff4a3a, 3)
wand('Stab_Drachenhorn', 0x3a1414, 0x1c1c22, 0xff8a20, 4, feature='dornen')
wand('Stab_Gold', 0xe8b830, 0xfff0a0, 0xfff2c0, 0, wood_metal=0.95, feature='ringe')
wand('Stab_Urholz', 0x4a4a2a, 0x3a6a2a, 0x9aff5a, 1, feature='ringe')
wand('Stab_Sternenholz', 0x1c2248, 0xc8d0e8, 0xd8e8ff, 2, feature='stern')
wand('Stab_Falkenfeder', 0x9a7a4a, 0x7a5a30, 0xffc04a, 0, feature='feder')

# ---------------------------------------------------------------- Heiltrank mit Korken
def potion():
    bm = bmesh.new()
    mats = [mat('Trank_Glas', hexc(0xbfe8ff), rough=0.15, alpha=0.38), mat('Trank_Inhalt', hexc(0xe0263c), emission=hexc(0xff3048), strength=1.6, rough=0.3), mat('Trank_Band', hexc(0x6a4a2a), rough=0.9), mat('Trank_Etikett', hexc(0xe8dcb8), rough=0.9)]
    # Flüssigkeit (innen)
    liquid = [(0.0, 0.006), (0.030, 0.010), (0.041, 0.026), (0.043, 0.042), (0.038, 0.058), (0.026, 0.068), (0.0, 0.068)]
    lathe(bm, liquid, 14, 1, close_top=False, close_bottom=False)
    # Glas
    glass = [(0.0, 0.0), (0.030, 0.002), (0.045, 0.020), (0.048, 0.042), (0.042, 0.064), (0.026, 0.080), (0.0165, 0.090), (0.0155, 0.118), (0.0195, 0.124), (0.0195, 0.130), (0.0125, 0.130)]
    lathe(bm, glass, 14, 0, close_top=False, close_bottom=False)
    # Lederband am Hals und Etikett
    torus(bm, (0, 0, 0.094), 0.0175, 0.0032, 2, 14, 6)
    lab = [(0.0488, 0.030), (0.0492, 0.050)]
    for s in range(-2, 2):
        a0, a1 = s * 0.23, (s + 1) * 0.23
        v = [bm.verts.new((math.sin(a) * r, -math.cos(a) * r, z)) for (r, z) in lab for a in (a0, a1)]
        f = bm.faces.new((v[0], v[1], v[3], v[2])); f.material_index = 3
    ob = finish('Trank', bm, mats)
    bm = bmesh.new()
    cork = [(0.0, 0.112), (0.0118, 0.112), (0.0128, 0.126), (0.0158, 0.132), (0.0168, 0.150), (0.0148, 0.156), (0.0, 0.156)]
    lathe(bm, cork, 10, 0, close_top=False, close_bottom=False)
    finish('Trank_Korken', bm, [mat('Trank_Kork', hexc(0xb08850), rough=0.95)])
potion()

# ---------------------------------------------------------------- Armschiene für die linke Hand (trägt die Anzeige)
def bracer():
    bm = bmesh.new()
    mats = [mat('Schiene_Leder', hexc(0x4a2f1c), rough=0.85), mat('Schiene_Metall', hexc(0xc9a227), rough=0.35, metal=0.9), mat('Schiene_Feld', hexc(0x0c0a14), rough=0.6)]
    # Halbschale über dem Handrücken, entlang Y (Unterarm), Rücken zeigt nach +Z
    L, segs = 0.13, 12
    for (r0, r1, mi, z0) in ((0.040, 0.046, 0, 0.0),):
        rows = []
        for i in range(segs + 1):
            a = math.pi * (0.08 + 0.84 * i / segs)
            rows.append([bm.verts.new((math.cos(a) * rr * 1.25, y, math.sin(a) * rr * 0.72)) for rr in (r0, r1) for y in (-L / 2, L / 2)])
        for i in range(segs):
            a, b = rows[i], rows[i + 1]
            for idx in ((2, 3, 3 + 4, 2 + 4), (1, 0, 0 + 4, 1 + 4), (0, 2, 2 + 4, 0 + 4), (3, 1, 1 + 4, 3 + 4)):
                vs = [(a + b)[k] for k in idx]
                f = bm.faces.new(vs); f.material_index = mi; f.smooth = True
    # Metallkanten
    for y in (-L / 2, L / 2):
        for i in range(segs):
            a0 = math.pi * (0.08 + 0.84 * i / segs); a1 = math.pi * (0.08 + 0.84 * (i + 1) / segs)
            vs = []
            for a in (a0, a1):
                for rr in (0.0385, 0.0478):
                    for dy in (-0.004, 0.004):
                        vs.append(bm.verts.new((math.cos(a) * rr * 1.25, y + dy, math.sin(a) * rr * 0.72)))
            for idx in ((2, 3, 7, 6), (1, 0, 4, 5), (0, 2, 6, 4), (3, 1, 5, 7)):
                f = bm.faces.new([vs[k] for k in idx]); f.material_index = 1
    # Dunkles Feld auf dem Rücken, auf dem die Balken leuchten
    v = [bm.verts.new((x, y, 0.0336)) for x, y in ((-0.030, -0.052), (0.030, -0.052), (0.030, 0.052), (-0.030, 0.052))]
    f = bm.faces.new(v); f.material_index = 2
    for (x, y) in ((-0.036, -0.056), (0.036, -0.056), (0.036, 0.056), (-0.036, 0.056)):
        gem(bm, (x * 0.95, y, 0.0315), 0.004, 0.004, 1, 5)
    finish('Armschiene', bm, mats)
bracer()

# ---------------------------------------------------------------- Schriftrolle mit Siegel (Zauber-Beute)
def scroll():
    bm = bmesh.new()
    mats = [mat('Rolle_Papier', hexc(0xe6d9b0), rough=0.9), mat('Rolle_Holz', hexc(0x5a3a24), rough=0.8), mat('Rolle_Siegel', hexc(0xffffff), emission=hexc(0xffffff), strength=2.0)]
    prof = [(0.0, -0.11), (0.024, -0.11), (0.026, -0.06), (0.025, 0.0), (0.026, 0.06), (0.024, 0.11), (0.0, 0.11)]
    lathe(bm, prof, 12, 0, close_top=False, close_bottom=False)
    for z0 in (-0.145, 0.11):
        lathe(bm, [(0.0, z0), (0.012, z0), (0.016, z0 + 0.012), (0.012, z0 + 0.035), (0.0, z0 + 0.035)], 8, 1, close_top=False, close_bottom=False)
    torus(bm, (0, 0, 0), 0.0265, 0.005, 2, 14, 6)
    gem(bm, (0.031, 0, 0), 0.012, 0.012, 2, 6)
    finish('Zauberrolle', bm, mats, Matrix.Rotation(math.pi / 2, 4, 'Y'))
scroll()

# ---------------------------------------------------------------- Laternenpfahl
def lantern_post():
    bm = bmesh.new()
    mats = [mat('Pfahl_Holz', hexc(0x4a3524), rough=0.9), mat('Pfahl_Eisen', hexc(0x2a2a30), rough=0.5, metal=0.8), mat('Pfahl_Stein', hexc(0x8a8378), rough=0.95), mat('Pfahl_Licht', hexc(0xffd08a), emission=hexc(0xffb050), strength=6.0)]
    lathe(bm, [(0.0, 0.0), (0.30, 0.0), (0.27, 0.22), (0.15, 0.28), (0.0, 0.28)], 8, 2, close_top=False, close_bottom=False)
    lathe(bm, [(0.10, 0.26), (0.085, 1.2), (0.075, 2.4), (0.07, 3.15), (0.09, 3.2), (0.0, 3.25)], 8, 0, close_top=False, close_bottom=False, twist=0.05)
    def box(a, b, w, mi):
        a, b = Vector(a), Vector(b); d = (b - a).normalized()
        up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))
        s1 = d.cross(up).normalized() * w; s2 = d.cross(s1).normalized() * w
        vs = [bm.verts.new(p + x * s1 + y * s2) for p in (a, b) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for idx in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)):
            f = bm.faces.new([vs[i] for i in idx]); f.material_index = mi
    box((0, 0, 2.95), (0.95, 0, 2.95), 0.04, 0)
    box((0.05, 0, 2.45), (0.55, 0, 2.93), 0.03, 0)
    box((0.82, 0, 2.93), (0.82, 0, 2.70), 0.008, 1)
    # Laterne: Rahmen, Dach, Lichtkern
    cx, cz = 0.82, 2.50
    for sx in (-1, 1):
        for sy in (-1, 1):
            box((cx + sx * 0.085, sy * 0.085, cz - 0.16), (cx + sx * 0.085, sy * 0.085, cz + 0.13), 0.010, 1)
    box((cx - 0.10, 0, cz - 0.17), (cx + 0.10, 0, cz - 0.17), 0.012, 1); box((cx, -0.10, cz - 0.17), (cx, 0.10, cz - 0.17), 0.012, 1)
    top = bm.verts.new((cx, 0, cz + 0.25))
    ring = [bm.verts.new((cx + sx * 0.12, sy * 0.12, cz + 0.13)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        f = bm.faces.new((ring[i], ring[(i + 1) % 4], top)); f.material_index = 1
    f = bm.faces.new(list(reversed(ring))); f.material_index = 1
    lathe(bm, [(0.0, cz - 0.13), (0.055, cz - 0.11), (0.06, cz), (0.04, cz + 0.08), (0.0, cz + 0.10)], 8, 3, close_top=False, close_bottom=False)
    for v in bm.verts:
        pass
    ob = finish('Laternenpfahl', bm, mats)
    # Lichtkern wurde um die Z-Achse gebaut; an die Laterne verschieben
    me = ob.data
    for p in me.polygons:
        if p.material_index == 3:
            for vi in p.vertices: me.vertices[vi].select = True
    moved = set()
    for p in me.polygons:
        if p.material_index == 3:
            for vi in p.vertices:
                if vi not in moved:
                    me.vertices[vi].co.x += cx; moved.add(vi)
lantern_post()

for o in bpy.data.objects:
    if o.type == 'MESH':
        for p in o.data.polygons:
            pass

# ---------------------------------------------------------------- Schatztruhe mit eigenem Deckel (klappt im Spiel auf)
# Blender: x = Breite, y = Tiefe (Vorderseite bei -y), z = hoch. Der Deckel hat seinen Ursprung am Scharnier.
def chest():
    W, D, H, T = 0.45, 0.28, 0.40, 0.028      # halbe Breite, halbe Tiefe, Höhe des Korpus, Wandstärke
    def mats():
        return [mat('Truhe_Holz', hexc(0x7a4a26), rough=0.85), mat('Truhe_Eisen', hexc(0x2e2e36), rough=0.45, metal=0.85),
                mat('Truhe_Gold', hexc(0xffc83a), emission=hexc(0xffb020), strength=1.4, rough=0.3, metal=0.9), mat('Truhe_Innen', hexc(0x3a2414), rough=0.95)]
    def quad(bm, uvl, pts, mi, grain=None):
        vs = [bm.verts.new(p) for p in pts]; f = bm.faces.new(vs); f.material_index = mi
        if grain is not None:   # Holzmaserung: u läuft die lange Kante entlang, v füllt einen Streifen der Holztextur
            a, b, c, d = [Vector(p) for p in pts]; lu = (b - a).length; r0 = grain
            for loop, (u, v) in zip(f.loops, ((r0, 0.04), (r0 + lu * 0.9, 0.04), (r0 + lu * 0.9, 0.26), (r0, 0.26))): loop[uvl].uv = (u, v)
        return f
    def boxq(bm, uvl, x0, x1, y0, y1, z0, z1, mi, grain=None):
        g = (lambda: None) if grain is None else None
        n = 0
        for pts in (((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), ((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)),
                    ((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)), ((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)),
                    ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), ((x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0))):
            quad(bm, uvl, pts, mi, None if grain is None else grain + n * 0.37); n += 1
    # ---- Korpus: Bretterwände (je drei Bretter mit Fuge), Boden, Innenraum, Eisenbänder, Füße, Schlossblech
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    z0 = 0.05
    for k in range(3):   # drei Bretter übereinander, leicht versetzt
        a, b = z0 + k * (H - z0) / 3 + 0.004, z0 + (k + 1) * (H - z0) / 3 - 0.004; o = 0.004 * (k % 2)
        boxq(bm, uvl, -W - o, W + o, -D - o, -D + T, a, b, 0, 0.1 + k * 0.3)       # vorn
        boxq(bm, uvl, -W - o, W + o, D - T, D + o, a, b, 0, 0.5 + k * 0.3)         # hinten
        boxq(bm, uvl, -W - o, -W + T, -D + T, D - T, a, b, 0, 0.2 + k * 0.3)       # links
        boxq(bm, uvl, W - T, W + o, -D + T, D - T, a, b, 0, 0.7 + k * 0.3)         # rechts
    boxq(bm, uvl, -W, W, -D, D, z0 - 0.02, z0 + 0.012, 0, 0.9)                     # Boden
    quad(bm, uvl, ((-W + T, -D + T, z0 + 0.013), (W - T, -D + T, z0 + 0.013), (W - T, D - T, z0 + 0.013), (-W + T, D - T, z0 + 0.013)), 3)
    for sx in (-1, 1):
        for sy in (-1, 1): boxq(bm, uvl, sx * W - 0.05 * (sx > 0) - 0.0, sx * W + 0.05 * (sx < 0), sy * D - 0.05 * (sy > 0), sy * D + 0.05 * (sy < 0), 0.0, z0 - 0.02, 1)
    for x in (-0.27, 0.27):   # Eisenbänder um den Korpus
        boxq(bm, uvl, x - 0.03, x + 0.03, -D - 0.012, -D, z0, H, 1); boxq(bm, uvl, x - 0.03, x + 0.03, D, D + 0.012, z0, H, 1)
        for z in (0.12, 0.22, 0.32): boxq(bm, uvl, x - 0.012, x + 0.012, -D - 0.022, -D - 0.012, z - 0.012, z + 0.012, 2)   # Nieten
    for sx in (-1, 1):        # Eckbeschläge
        boxq(bm, uvl, sx * W - 0.012 * (sx < 0) - 0.07 * (sx > 0), sx * W + 0.012 * (sx > 0) + 0.07 * (sx < 0), -D - 0.012, -D, H - 0.09, H, 1)
        boxq(bm, uvl, sx * W - 0.012 * (sx < 0), sx * W + 0.012 * (sx > 0), -D - 0.012, -D + 0.07, H - 0.09, H, 1)
    boxq(bm, uvl, -0.07, 0.07, -D - 0.02, -D, H - 0.16, H - 0.02, 1)                # Schlossblech
    boxq(bm, uvl, -0.018, 0.018, -D - 0.028, -D - 0.02, H - 0.12, H - 0.07, 2)      # Schlüsselloch (golden)
    # Goldschatz im Inneren: flacher Hügel und ein paar Münzen
    n0 = len(bm.verts)
    lathe(bm, [(0.0, 0.30), (0.12, 0.285), (0.24, 0.24), (0.33, 0.16), (0.36, 0.08)], 12, 2, close_top=False, close_bottom=False)
    bm.verts.ensure_lookup_table()
    for v in list(bm.verts)[n0:]: v.co.y *= 0.62; v.co.x *= 1.08   # Hügel an den Korpus anpassen
    for (cx, cy, cz, tilt) in ((0.12, -0.06, 0.305, 0.3), (-0.15, 0.04, 0.29, -0.4), (0.02, 0.1, 0.31, 0.2), (-0.05, -0.1, 0.3, 0.5), (0.22, 0.08, 0.26, -0.2)):
        ring = [Vector((cx + math.cos(2 * math.pi * i / 8) * 0.035, cy + math.sin(2 * math.pi * i / 8) * 0.035, cz + math.cos(2 * math.pi * i / 8) * 0.035 * math.sin(tilt))) for i in range(8)]
        f = bm.faces.new([bm.verts.new(p) for p in ring]); f.material_index = 2
    ob = finish('Truhe_Korpus', bm, mats())
    # ---- Deckel: gewölbt aus Leisten, Stirnbretter, Bänder, Überfalle. Ursprung = Scharnier (hinten oben am Korpus)
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    N, R = 7, 0.20
    def arc(i, r):   # Punkt des Bogens: y von -D (vorn) bis +D (hinten), z nach oben; relativ zum Scharnier bei (y = D, z = 0)
        a = math.pi * i / N; return (-math.cos(a) * D - D, math.sin(a) * r)
    for i in range(N):
        (y0, za), (y1, zb) = arc(i, R), arc(i + 1, R); (y0i, zai), (y1i, zbi) = arc(i, R - T), arc(i + 1, R - T)
        g = 0.15 + i * 0.41
        quad(bm, uvl, ((-W - 0.006, y0, za + 0.004), (W + 0.006, y0, za + 0.004), (W + 0.006, y1, zb + 0.004), (-W - 0.006, y1, zb + 0.004)), 0, g)        # außen
        quad(bm, uvl, ((-W + T, y1i, zbi), (W - T, y1i, zbi), (W - T, y0i, zai), (-W + T, y0i, zai)), 3)                                                    # innen
        for sx in (-1, 1):   # Stirnseiten als Fächer
            x = sx * (W + 0.006); pts = ((x, y0, za + 0.004), (x, y1, zb + 0.004), (x, -D, 0.0)) if sx < 0 else ((x, y1, zb + 0.004), (x, y0, za + 0.004), (x, -D, 0.0))
            f = bm.faces.new([bm.verts.new(p) for p in pts]); f.material_index = 0
            for loop, uv in zip(f.loops, ((0.1, 0.05), (0.3, 0.05), (0.2, 0.25))): loop[uvl].uv = uv
        for x in (-0.27, 0.27):   # Bänder über den Deckel
            quad(bm, uvl, ((x - 0.03, y0, za + 0.016), (x + 0.03, y0, za + 0.016), (x + 0.03, y1, zb + 0.016), (x - 0.03, y1, zb + 0.016)), 1)
            for sx in (-1, 1): quad(bm, uvl, ((x + sx * 0.03, y0, za + 0.004), (x + sx * 0.03, y0, za + 0.016), (x + sx * 0.03, y1, zb + 0.016), (x + sx * 0.03, y1, zb + 0.004)) if sx > 0 else ((x + sx * 0.03, y0, za + 0.016), (x + sx * 0.03, y0, za + 0.004), (x + sx * 0.03, y1, zb + 0.004), (x + sx * 0.03, y1, zb + 0.016)), 1)
    boxq(bm, uvl, -0.04, 0.04, -2 * D - 0.022, -2 * D - 0.004, -0.07, 0.05, 1)      # Überfalle vorn
    boxq(bm, uvl, -0.022, 0.022, -2 * D - 0.03, -2 * D - 0.022, -0.05, -0.01, 2)
    lid = finish('Truhe_Deckel', bm, mats())
    lid.location = (0, D, H)
chest()

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_materials='EXPORT', export_cameras=False, export_lights=False)
import os
print('DONE', OUT, os.path.getsize(OUT) // 1024, 'KB', [o.name for o in bpy.data.objects])
