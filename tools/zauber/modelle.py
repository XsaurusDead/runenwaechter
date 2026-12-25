# Modelle der neuen Zauber (Geisterfuchs, Baumriese, Steinfaust, Schwerter, Riesengeist, Urdrache, Vulkan, Flammenrad …) als zweites Kit zauberwerk2.glb.
# Alles entsteht hier aus Grundformen: verschmelzen (Voxel), verformen (Rauschen), ausdünnen, Eckenfarben mit Umgebungsschatten. Keine Bilder.
#   BPY=<Ordner mit bpy> ZIEL=<Ausgabeordner> python3 modelle.py [Namen …]
# Stoffe: ZW_Geist (Helligkeit der Ecke steuert die Farbe der Farbwelt), ZW_Fest (Eckenfarbe, beleuchtet), ZW_Leucht2 (Eckenfarbe, glüht)
# Maße in Metern. Hier z nach oben, vorn = +y (im Spiel -z), rechts = +x.
import sys, os, math, random
sys.path.insert(0, os.environ.get('BPY', 'bl/lib'))
import bpy, bmesh
from mathutils import Vector as V, Matrix as M, noise, Quaternion
from mathutils.bvhtree import BVHTree
pi, tau = math.pi, math.tau
ZIEL = os.environ.get('ZIEL', '.'); os.makedirs(ZIEL, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
STOFF = {}
for n in ('ZW_Geist', 'ZW_Fest', 'ZW_Leucht2'):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.8; m.use_backface_culling = False
    a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'F'; m.node_tree.links.new(a.outputs[0], b.inputs['Base Color']); STOFF[n] = m

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
def mix(a, b, k): return tuple(x + (y - x) * k for x, y in zip(a, b))
def weich(a, b, x): q = max(0, min(1, (x - a) / (b - a))) if a != b else float(x > a); return q * q * (3 - 2 * q)
def N(p, s=1.0, seed=0.0): return noise.noise(V(p) * s + V((seed, seed * 1.7, seed * 0.6)))   # -1..1
def FBM(p, s=1.0, seed=0.0, o=4): return noise.fractal(V(p) * s + V((seed, seed * 1.7, seed * 0.6)), 1.0, 2.0, o)

class Teil:   # sammelt Grundformen in einem bmesh
    def __init__(s): s.b = bmesh.new()
    def rohr(s, P, R, n=10, zu=True, dreh=0.0):   # Schlauch entlang P mit Radien R (Zahl oder (rx, ry))
        P = [V(p) for p in P]; ringe = []; q0 = None
        for i, p in enumerate(P):
            t = ((P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()); q = t.to_track_quat('Z', 'Y') if q0 is None else (q0.rotation_difference(q0) and None)
            if q0 is not None: d = t0.rotation_difference(t); q = d @ q0
            q0, t0 = q, t; r = R[i] if isinstance(R, (list, tuple)) and not isinstance(R[0], str) else R; rx, ry = r if isinstance(r, tuple) else (r, r)
            ringe.append([s.b.verts.new(p + q @ V((math.cos(a / n * tau + dreh * i) * rx, math.sin(a / n * tau + dreh * i) * ry, 0))) for a in range(n)])
        for a, b in zip(ringe, ringe[1:]):
            for i in range(n): s.b.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        if zu: s.b.faces.new(list(reversed(ringe[0]))); s.b.faces.new(ringe[-1])
        return s
    def kugel(s, c, r, u=14, v=9, rot=None):
        r = r if isinstance(r, tuple) else (r, r, r); m = M.Translation(c) @ (rot.to_matrix().to_4x4() if rot else M()) @ M.Diagonal((*r, 1)); bmesh.ops.create_uvsphere(s.b, u_segments=u, v_segments=v, radius=1, matrix=m); return s
    def kasten(s, c, g, rot=None, fase=0.0):
        m = M.Translation(c) @ (rot.to_matrix().to_4x4() if rot else M()) @ M.Diagonal((*g, 1)); w = bmesh.ops.create_cube(s.b, size=1, matrix=m)['verts']
        if fase: bmesh.ops.bevel(s.b, geom=list({e for v in w for e in v.link_edges}), offset=fase, segments=2, affect='EDGES', profile=0.6)
        return s
    def kegel(s, a, b, ra, rb=0.0, n=8): return s.rohr([a, V(a).lerp(V(b), 0.5), b], [ra, (ra + rb) * 0.5, max(rb, 0.002)], n)
    def platte(s, U, dicke, m=None, mitte=None, kante=0.15):   # Umriss (x, z) als beidseitig gewölbte Klinge; mitte = Grat
        m = m or M(); c = mitte or V((sum(p[0] for p in U) / len(U), 0, sum(p[1] for p in U) / len(U))); n = len(U)
        v = [s.b.verts.new(m @ V((p[0], 0, p[1]))) for p in U]; G = mitte if isinstance(mitte, list) else None
        if G:   # Grat: Liste gleich langer Punkte (je Umrisspunkt einer)
            for y in (dicke, -dicke):
                g = {}; w = []
                for p in G:
                    k = (round(p[0], 4), round(p[1], 4)); g[k] = g.get(k) or s.b.verts.new(m @ V((p[0], y, p[1]))); w.append(g[k])
                for i in range(n):
                    j = (i + 1) % n; f = [v[i], v[j]] + ([w[j], w[i]] if w[i] is not w[j] else [w[i]])
                    try: s.b.faces.new(f if y > 0 else list(reversed(f)))
                    except ValueError: pass
        else:
            for y in (dicke, -dicke):
                w = s.b.verts.new(m @ V((c[0], y, c[2])))
                for i in range(n): f = (v[i], v[(i + 1) % n], w); s.b.faces.new(f if y > 0 else tuple(reversed(f)))
        return s
    def dreh(s, prof, n=24, fn=None):   # Drehkörper: prof = [(r, z)], fn(w, r, z) -> (r, z)
        R = []
        for r, z in prof: R.append([s.b.verts.new((lambda q: V((math.sin(i / n * tau) * q[0], math.cos(i / n * tau) * q[0], q[1])))(fn(i / n * tau, r, z) if fn else (r, z))) for i in range(n)])
        for a, b in zip(R, R[1:]):
            for i in range(n): s.b.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        return s
    def netz(s, name='t'):
        me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(s.b, faces=s.b.faces); s.b.to_mesh(me); s.b.free(); o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); return o

def anwenden(o, *mods):
    for typ, w in mods:
        m = o.modifiers.new('m', typ)
        for k, v in w.items(): setattr(m, k, v)
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); alt = o.data; o.data = me; bpy.data.meshes.remove(alt); return o
def schmelze(o, voxel, glatt=3, form=None): anwenden(o, ('REMESH', dict(mode='VOXEL', voxel_size=voxel, use_smooth_shade=True)), ('SMOOTH', dict(factor=0.5, iterations=glatt))); form and forme(o, form); return o
def forme(o, fn):   # fn(p, n) -> neuer Ort
    me = o.data; L = [(v.co.copy(), v.normal.copy()) for v in me.vertices]
    for v, (p, n) in zip(me.vertices, L): v.co = fn(p, n)
    me.update(); return o
def duenn(o, ziel):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    if n > ziel: anwenden(o, ('DECIMATE', dict(ratio=ziel / n, use_collapse_triangulate=True)))
    return o
def schatten(o, andere=(), n=28, weit=0.6):   # Umgebungsschatten je Ecke 0..1
    bm = bmesh.new(); bm.from_mesh(o.data)
    for a in andere: bm.from_mesh(a.data)
    bmesh.ops.triangulate(bm, faces=bm.faces); t = BVHTree.FromBMesh(bm); bm.free(); rnd = random.Random(3); R = []
    for i in range(n): z = (i + 0.5) / n; a = i * 2.399963; h = math.sqrt(1 - z * z); R.append(V((math.cos(a) * h, math.sin(a) * h, z)))
    out = []
    for v in o.data.vertices:
        q = v.normal.to_track_quat('Z', 'Y') if v.normal.length > 1e-5 else Quaternion(); p = v.co + v.normal * 0.004; f = 0
        for r in R: h = t.ray_cast(p, q @ r, weit); f += r.z * (0 if h[0] is None else 1 - h[3] / weit)
        out.append(max(0, 1 - 1.25 * f / sum(r.z for r in R)))
    return out
def male(o, fn, stoff, ao=None, glatt=True):   # fn(p, n, ao) -> Farbe (linear) oder Helligkeit
    me = o.data; me.materials.clear(); me.materials.append(STOFF[stoff]); ao = ao or [1] * len(me.vertices)
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    a = me.color_attributes.new('F', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices: c = fn(v.co, v.normal, ao[v.index]); c = (c, c, c) if isinstance(c, (int, float)) else c; a.data[v.index].color = (*[max(0, min(1, x)) for x in c], 1)
    for f in me.polygons: f.use_smooth = glatt
    return o

def vereint(T):   # Teile mit gleichem Stoff zu einem Netz (ein Zeichenaufruf weniger)
    G = {}
    for o in T: G.setdefault(o.data.materials[0].name, []).append(o)
    out = []
    for L in G.values():
        if len(L) > 1:
            b = bmesh.new()
            for o in L: b.from_mesh(o.data)
            me = bpy.data.meshes.new('v'); b.to_mesh(me); b.free(); me.materials.append(L[0].data.materials[0])
            for o in L: bpy.data.objects.remove(o)
            o = bpy.data.objects.new('v', me); SC.collection.objects.link(o); out.append(o)
        else: out.append(L[0])
    return out

KIT = {}
def modell(fn): KIT[fn.__name__] = fn; return fn

# ================================================================ Geister: Helligkeit 0..1 (0,35 dunkel … 1 glühend)
def geist(o, fn=None, ao=True, weit=0.4, glatt=True): A = schatten(o, weit=weit) if ao else None; return male(o, fn or (lambda p, n, a: 0.25 + 0.6 * a + 0.15 * n.z), 'ZW_Geist', A, glatt)
FELL = lambda p, n: p + n * (0.012 * FBM((p.x * 14, p.y * 5, p.z * 9), 1, 2))
@modell
def FuchsRumpf(g):
    t = Teil(); t.rohr([(0, -0.40, 0.40), (0, -0.28, 0.43), (0, -0.05, 0.41), (0, 0.16, 0.42), (0, 0.30, 0.46), (0, 0.40, 0.55), (0, 0.47, 0.64)], [0.06, (0.110, 0.122), (0.105, 0.115), (0.112, 0.132), (0.105, 0.130), (0.078, 0.092), (0.052, 0.058)], 16)
    for s in (-1, 1): t.kugel((0.065 * s, -0.27, 0.38), (0.062, 0.11, 0.12)); t.kugel((0.070 * s, 0.23, 0.39), (0.05, 0.085, 0.115))
    t.kugel((0, 0.36, 0.47), (0.085, 0.08, 0.11)); o = schmelze(t.netz(), 0.016, 4)
    def f(p, n):   # Fellzotteln an Brust und Rücken
        z = max(0, math.sin(p.y * 46 + 5 * N(p, 9)) * math.sin(p.x * 40 + p.z * 34)); k = weich(0.2, 0.42, p.y) * weich(0.2, -0.4, n.z) + 0.35; return p + n * (0.013 * z * k) + V((0, -0.016 * z * k, -0.008 * z * k))
    return [geist(duenn(forme(o, f), 2600 // g), lambda p, n, a: 0.30 + 0.45 * a + 0.25 * weich(0.1, -0.5, n.z) * weich(0.1, 0.4, p.y))]
@modell
def FuchsKopf(g):   # Ursprung im Nacken
    t = Teil(); t.kugel((0, 0.07, 0.04), (0.092, 0.105, 0.082)); t.rohr([(0, 0.10, 0.025), (0, 0.20, 0.0), (0, 0.285, -0.012)], [(0.062, 0.052), (0.034, 0.030), (0.016, 0.015)], 12); t.kugel((0, 0.292, -0.004), 0.017)
    for s in (-1, 1): t.kugel((0.062 * s, 0.075, 0.0), (0.048, 0.055, 0.045)); t.rohr([(0.050 * s, 0.035, 0.075), (0.062 * s, 0.028, 0.150), (0.072 * s, 0.018, 0.222)], [(0.054, 0.024), (0.040, 0.017), (0.006, 0.005)], 12); t.rohr([(0.070 * s, 0.06, -0.005), (0.100 * s, 0.015, -0.028), (0.112 * s, -0.035, -0.045)], [(0.045, 0.040), (0.030, 0.026), 0.004], 9)
    o = schmelze(t.netz(), 0.0095, 2); k = geist(duenn(o, 2200 // g), lambda p, n, a: 0.32 + 0.45 * a + 0.25 * weich(0.02, -0.03, p.z) + (0.0 if p.y < 0.28 else -0.3), weit=0.15); e = Teil()
    for s in (-1, 1): e.kugel((0.050 * s, 0.142, 0.052), (0.017, 0.014, 0.011), 10, 6, Quaternion((0, 1, 0), 0.5 * s))
    return [k, male(e.netz(), lambda p, n, a: 1.0, 'ZW_Geist')]
@modell
def FuchsSchweif(g):   # nach hinten, Ursprung am Ansatz
    P = [(0, 0.03, 0), (0, -0.08, -0.005), (0, -0.22, 0.0), (0, -0.40, 0.03), (0, -0.56, 0.08), (0, -0.70, 0.15), (0, -0.80, 0.22)]; t = Teil(); t.rohr(P, [0.028, 0.045, 0.085, 0.115, 0.105, 0.062, 0.006], 18); o = schmelze(t.netz(), 0.014, 3)
    def f(p, n): a = math.atan2(p.x, p.z - 0.1); z = abs(math.sin(a * 5 + p.y * 9)); return p + n * (0.030 * z * weich(-0.05, -0.3, p.y)) + V((0, -0.05 * z * weich(-0.2, -0.5, p.y), 0.012 * z))
    return [geist(duenn(forme(o, f), 1800 // g), lambda p, n, a: 0.28 + 0.4 * a + 0.55 * weich(-0.48, -0.66, p.y + 0.04 * N(p, 12)))]
def bein(P, R, pfote):
    t = Teil(); t.rohr(P, R, 12); x, y, z = P[-1]; t.kugel((x, y + 0.022, z + 0.006), (pfote, pfote * 1.5, pfote * 0.75)); return t
@modell
def FuchsBeinV(g): return [geist(duenn(schmelze(bein([(0, 0, 0.06), (0, -0.010, -0.06), (0, -0.035, -0.17), (0, 0.0, -0.27), (0, 0.012, -0.365)], [0.045, 0.045, 0.028, 0.021, 0.020], 0.026).netz(), 0.0095, 2), 700 // g), lambda p, n, a: 0.85 - 0.75 * weich(-0.13, -0.22, p.z) * 0.8, ao=False)]
@modell
def FuchsBeinH(g): return [geist(duenn(schmelze(bein([(0, 0.02, 0.06), (0, 0.045, -0.06), (0, 0.02, -0.15), (0, -0.075, -0.225), (0, -0.045, -0.30), (0, -0.020, -0.365)], [0.055, 0.055, 0.036, 0.024, 0.020, 0.019], 0.026).netz(), 0.0095, 2), 800 // g), lambda p, n, a: 0.85 - 0.75 * weich(-0.13, -0.24, p.z) * 0.8, ao=False)]

@modell
def Gespenst(g):   # Kapuze, Schultern und zerfetzter Umhang, rund 3 m hoch, schwebt; Schädel kommt aus dem ersten Kit
    n = 72 if g == 1 else 40; prof = [(0.10, 2.92), (0.24, 2.90), (0.345, 2.80), (0.40, 2.62), (0.385, 2.42), (0.36, 2.24), (0.50, 2.12), (0.74, 2.0), (0.80, 1.80), (0.74, 1.50), (0.70, 1.18), (0.74, 0.86), (0.84, 0.54), (0.98, 0.24), (1.12, 0.0)]
    def fn(w, r, z):
        f = weich(2.0, 0.8, z); r *= 1 + f * (0.16 * math.sin(w * 9 + 1.5 * math.sin(w * 2) + z * 1.2) + 0.07 * math.sin(w * 17 + z * 3)); r *= 1 + 0.10 * f * N((math.sin(w) * 2, math.cos(w) * 2, z), 1.4, 5)
        if z > 2.15: vorn = weich(0.55, 0.98, math.cos(w)) * weich(2.95, 2.78, z) * weich(2.2, 2.38, z); r *= 1 - 0.62 * vorn
        zack = 0.55 * abs(math.sin(w * 5.5 + 0.7)) + 0.30 * abs(math.sin(w * 11 + 2)) + 0.25 * N((math.sin(w) * 3, math.cos(w) * 3, 0), 2, 3); return r * (1.0 if z < 2.15 else 1.0), z - (zack - 0.3) * weich(0.7, 0.0, z)
    o = Teil().dreh(prof, n, fn).netz(); forme(o, lambda p, nn: V((p.x, p.y - 0.22 * weich(1.4, 0, p.z) ** 1 * (1.4 - p.z), p.z)))
    k = geist(o, lambda p, n, a: (0.10 if p.z > 2.25 and p.y > 0.05 and abs(p.x) < 0.2 and p.length > 0 and math.hypot(p.x, p.y) < 0.24 else 0.18 + 0.42 * a + 0.35 * weich(1.0, 0.0, p.z) * (0.5 + 0.5 * N(p, 3))), weit=0.35); return [k]
def knochenhand(t, m, s=1.0, links=1):
    for i, (a, l) in enumerate(((-0.42, 0.26), (-0.14, 0.33), (0.12, 0.34), (0.38, 0.29))):
        P = [V((0, 0, 0)), V((math.sin(a) * 0.12, 0.10, 0.02)), V((math.sin(a) * 0.20, 0.10 + l * 0.42, 0.045)), V((math.sin(a) * 0.23, 0.10 + l * 0.72, -0.01)), V((math.sin(a) * 0.23, 0.10 + l * 0.86, -0.10))]; t.rohr([m @ (p * s) for p in P], [0.030 * s, 0.028 * s, 0.020 * s, 0.017 * s, 0.003], 8)
    P = [V((0, 0, 0)), V((0.09 * links, 0.05, -0.01)), V((0.15 * links, 0.13, -0.04)), V((0.14 * links, 0.21, -0.09))]; t.rohr([m @ (p * s) for p in P], [0.030 * s, 0.026 * s, 0.018 * s, 0.003], 8)
@modell
def GespenstArm(g):   # rechter Arm, Ursprung Schulter, zeigt nach vorn; links gespiegelt gezeichnet
    t = Teil(); t.rohr([(0, -0.05, 0), (0.10, 0.25, -0.10), (0.14, 0.62, -0.10), (0.10, 1.02, -0.02)], [0.05, 0.045, 0.040, 0.032], 8); knochenhand(t, M.Translation((0.10, 1.02, -0.02)), 1.15, -1); a = geist(duenn(t.netz(), 1500 // g), lambda p, n, a: 0.75 + 0.25 * weich(1.0, 1.35, p.y), ao=False)
    n = 26 if g == 1 else 16; P = [(0.0, -0.08, 0.02), (0.10, 0.20, -0.09), (0.14, 0.55, -0.12), (0.12, 0.86, -0.10)]; b = Teil(); b.rohr(P, [0.17, 0.20, 0.27, 0.38], n, zu=False); o = b.netz()
    forme(o, lambda p, nn: p + V((0, (0.12 * math.sin(math.atan2(p.x - 0.12, p.z + 0.1) * 4) if p.y > 0.75 else 0), -0.42 * weich(0.3, 0.9, p.y) * weich(0.05, -0.5, p.z)))); anwenden(o, ('SUBSURF', dict(levels=1, render_levels=1))); return [a, geist(o, lambda p, n, a: 0.20 + 0.30 * a + 0.3 * weich(0.5, 0.95, p.y), weit=0.3)]

@modell
def Klinge(g):   # Schwert, Spitze nach vorn (+y), Ursprung am Heft, 1,25 m
    t = Teil(); U = [(-0.050, 0.10), (-0.046, 0.60), (-0.050, 0.86), (0, 1.08), (0.050, 0.86), (0.046, 0.60), (0.050, 0.10)]; G = [(0, 0.10), (0, 0.60), (0, 0.86), (0, 1.08), (0, 0.86), (0, 0.60), (0, 0.10)]; m = M.Rotation(-pi / 2, 4, 'X'); t.platte(U, 0.014, m, G)
    kl = male(t.netz(), lambda p, n, a: 1.0 if abs(p.x) > 0.03 or p.y > 1.0 else 0.35, 'ZW_Geist', glatt=False); h = Teil(); h.rohr([(-0.20, 0.13, 0), (-0.13, 0.085, 0), (0, 0.075, 0), (0.13, 0.085, 0), (0.20, 0.13, 0)], [0.006, 0.018, 0.026, 0.018, 0.006], 8); h.rohr([(0, 0.08, 0), (0, -0.02, 0), (0, -0.12, 0)], [0.016, 0.020, 0.016], 8); h.kugel((0, -0.145, 0), 0.030, 10, 7); h.kugel((0, 0.085, 0), (0.034, 0.030, 0.030), 8, 6)
    return [kl, male(h.netz(), lambda p, n, a: 0.45 + 0.3 * n.z, 'ZW_Geist')]
@modell
def Koenigsschwert(g):   # großes Prunkschwert, 1,6 m, Spitze +y
    m = M.Rotation(-pi / 2, 4, 'X'); t = Teil(); U = [(-0.085, 0.16), (-0.075, 0.34), (-0.105, 0.44), (-0.082, 0.52), (-0.078, 1.0), (-0.092, 1.22), (0, 1.52), (0.092, 1.22), (0.078, 1.0), (0.082, 0.52), (0.105, 0.44), (0.075, 0.34), (0.085, 0.16)]; G = [(0, q[1] if q[1] < 1.5 else 1.52) for q in U]; t.platte(U, 0.024, m, G); kl = male(t.netz(), lambda p, n, a: 1.0 if abs(p.x) > 0.05 or p.y > 1.4 else 0.30, 'ZW_Geist', glatt=False)
    r = Teil()   # Runenrinne in der Mitte
    for i in range(7): y = 0.34 + i * 0.12; r.kasten((0, y, 0), (0.012, 0.070, 0.062 - i * 0.003)); r.kasten((0.010 * (-1) ** i, y + 0.02, 0), (0.034, 0.012, 0.060 - i * 0.003))
    h = Teil()
    for s in (-1, 1):
        h.rohr([(0, 0.12, 0), (0.12 * s, 0.10, 0), (0.24 * s, 0.13, 0), (0.33 * s, 0.22, 0), (0.36 * s, 0.33, 0)], [0.036, 0.034, 0.028, 0.017, 0.003], 9)
        for q in range(3): h.rohr([(0.13 * s + 0.07 * q * s, 0.11 + 0.02 * q, 0), (0.17 * s + 0.07 * q * s, 0.03 + 0.03 * q, 0), (0.24 * s + 0.07 * q * s, -0.03 + 0.05 * q, 0)], [0.020, 0.013, 0.002], 7)
    h.rohr([(0, 0.12, 0), (0, -0.05, 0), (0, -0.24, 0)], [0.026, 0.032, 0.024], 10); h.kugel((0, 0.13, 0), (0.062, 0.062, 0.050), 12, 8); h.kugel((0, -0.29, 0), 0.050, 12, 8)
    for a in range(4): w = a / 4 * tau; h.rohr([(math.cos(w) * 0.03, -0.30, math.sin(w) * 0.03), (math.cos(w) * 0.065, -0.35, math.sin(w) * 0.065), (math.cos(w) * 0.03, -0.41, math.sin(w) * 0.03)], [0.014, 0.012, 0.002], 6)
    return [kl, male(r.netz(), lambda p, n, a: 1.0, 'ZW_Geist'), male(h.netz(), lambda p, n, a: 0.42 + 0.35 * n.z + (0.5 if (V(p) - V((0, 0.13, 0))).length < 0.058 else 0), 'ZW_Geist')]
@modell
def Speer(g):   # Donnerspeer, Spitze +y, 2,3 m, Ursprung in der Mitte
    t = Teil(); t.rohr([(0, -1.25, 0), (0, -0.9, 0), (0, 0.55, 0)], [0.004, 0.022, 0.026], 9)
    for i in range(9): y = -0.75 + i * 0.13; t.rohr([(0.034 * math.cos(i * 1.4), y, 0.034 * math.sin(i * 1.4)), (0.034 * math.cos(i * 1.4 + 1.4), y + 0.13, 0.034 * math.sin(i * 1.4 + 1.4))], 0.010, 6)
    m = M.Rotation(-pi / 2, 4, 'X'); sp = Teil(); U = [(-0.03, 0.50), (-0.13, 0.66), (-0.075, 0.72), (-0.115, 0.84), (0, 1.22), (0.115, 0.84), (0.075, 0.72), (0.13, 0.66), (0.03, 0.50)]; sp.platte(U, 0.022, m, [(0, q[1]) for q in U]); sp.platte(U, 0.022, M.Rotation(pi / 2, 4, 'Y') @ m, [(0, q[1]) for q in U])
    for s in (-1, 1): Z = [(0.03 * s, 0.50), (0.17 * s, 0.40), (0.12 * s, 0.48), (0.26 * s, 0.56), (0.15 * s, 0.56), (0.04 * s, 0.58)]; sp.platte(Z, 0.014, m)
    return [male(t.netz(), lambda p, n, a: 0.50 + 0.2 * n.z, 'ZW_Geist'), male(sp.netz(), lambda p, n, a: 1.0 if p.y > 0.9 or abs(p.x) + abs(p.z) > 0.08 else 0.55, 'ZW_Geist', glatt=False)]

@modell
def UrWirbel(g):   # Glied des Drachenleibs: Länge 1 entlang y, Rückendorn und Bauchplatten
    t = Teil(); t.rohr([(0, -0.62, 0), (0, -0.3, 0.01), (0, 0.1, 0.02), (0, 0.45, 0.0), (0, 0.62, 0)], [(0.30, 0.32), (0.40, 0.43), (0.43, 0.47), (0.38, 0.41), (0.30, 0.32)], 20); t.rohr([(0, 0.18, 0.40), (0, -0.05, 0.66), (0, -0.42, 0.98)], [(0.055, 0.20), (0.035, 0.13), (0.004, 0.01)], 8)
    for s in (-1, 1): t.rohr([(0.30 * s, 0.12, 0.26), (0.44 * s, -0.08, 0.38), (0.54 * s, -0.34, 0.50)], [(0.05, 0.10), (0.03, 0.06), 0.004], 7)
    o = schmelze(t.netz(), 0.035, 2)
    def f(p, n): r = weich(0.55, 0.40, math.hypot(p.x, p.z)); u = math.atan2(p.x, p.z); q = (p.y * 5.0 + 0.5 * (int((u + pi) * 3) % 2)) % 1; bauch = weich(-0.12, -0.3, p.z); return p + n * (0.030 * (1 - q) * r * (1 - bauch) + 0.026 * (1 - (p.y * 3.2) % 1) * bauch)
    return [geist(duenn(forme(o, f), 1500 // g), lambda p, n, a: 0.16 + 0.45 * a + 0.55 * weich(-0.15, -0.4, p.z) * (0.4 + 0.6 * ((p.y * 3.2) % 1)) + 0.35 * weich(0.6, 0.95, p.z), weit=0.25)]
def fluegel(g, s):   # Drachenschwinge entlang ±x, Spannweite 1,6; Finger als Rohre, Flughaut dazwischen
    F = [[(0, 0, 0), (0.42, 0.16, 0.06), (0.78, 0.20, 0.05), (1.62, 0.02, -0.03)], [(0, 0, 0), (0.42, 0.16, 0.06), (0.82, 0.05, 0.04), (1.42, -0.34, -0.03)], [(0, 0, 0), (0.42, 0.16, 0.06), (0.74, -0.08, 0.03), (1.10, -0.58, -0.03)], [(0, 0, 0), (0.42, 0.16, 0.06), (0.58, -0.16, 0.02), (0.72, -0.72, -0.02)], [(0, 0, 0), (0.20, 0.0, 0.03), (0.26, -0.30, 0.01), (0.30, -0.66, -0.01)], [(0, 0, 0), (0.03, -0.10, 0.01), (0.03, -0.28, 0), (0.02, -0.46, 0)]]
    def kurve(P, u):
        n = len(P) - 1; q = min(n - 1e-6, u * n); i = int(q); f = q - i; p = [V(P[max(0, min(n, i + k))]) for k in (-1, 0, 1, 2)]; return 0.5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f ** 3)
    sp = lambda p: V((p[0] * s, p[1], p[2])); t = Teil()
    for i, P in enumerate(F[:5]): t.rohr([sp(kurve(P, u / 9)) for u in range(10)], [0.050 * (1 - u / 9) ** 0.8 * (1 if i < 1 else 0.62) + 0.005 for u in range(10)], 7)
    t.rohr([sp((0.42, 0.16, 0.07)), sp((0.45, 0.25, 0.10)), sp((0.43, 0.33, 0.07))], [0.022, 0.014, 0.002], 6); k = male(t.netz(), lambda p, n, a: 0.40 + 0.45 * weich(0.8, 1.5, abs(p.x)), 'ZW_Geist'); b = bmesh.new(); L = 10 if g == 1 else 6; Q = 6 if g == 1 else 3
    for A, B in zip(F, F[1:]):
        R = []
        for i in range(L + 1):
            u = i / L; a, c = kurve(A, u), kurve(B, u); R.append([b.verts.new(sp(a.lerp(c, j / Q) + V((0, 0.16 * u * u * math.sin(j / Q * pi) * (c - a).length / 0.5, -0.05 * math.sin(j / Q * pi) * u)))) for j in range(Q + 1)])
        for x, y in zip(R, R[1:]):
            for j in range(Q):
                try: b.faces.new((x[j], x[j + 1], y[j + 1], y[j]) if s > 0 else (y[j], y[j + 1], x[j + 1], x[j]))
                except ValueError: pass
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.004); me = bpy.data.meshes.new('h'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('h', me); SC.collection.objects.link(o)
    return [k, male(o, lambda p, n, a: 0.12 + 0.30 * abs(N((p.x * 5, p.y * 5, 0), 1.6)) + 0.45 * weich(-0.35, -0.75, p.y - 0.25 * abs(p.x)), 'ZW_Geist')]
@modell
def UrFluegelR(g): return fluegel(g, 1)
@modell
def UrFluegelL(g): return fluegel(g, -1)
@modell
def UrSchwanz(g):   # Schwanzspitze: Klinge nach hinten
    t = Teil(); t.rohr([(0, 0.5, 0), (0, 0.1, 0), (0, -0.5, 0.02)], [0.30, 0.20, 0.07], 12); t.platte([(0, -0.35), (0.34, -0.62), (0.16, -0.80), (0, -1.45), (-0.16, -0.80), (-0.34, -0.62)], 0.06, M.Rotation(-pi / 2, 4, 'X')); return [geist(t.netz(), lambda p, n, a: 0.35 + 0.6 * weich(-0.5, -1.0, p.y), ao=False, glatt=False)]
@modell
def Mondball(g):   # Durchmesser 2, Krater und Meere
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=5 if g == 1 else 4, radius=1); me = bpy.data.meshes.new('m'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('m', me); SC.collection.objects.link(o); rnd = random.Random(8); K = []
    for i in range(46): z = rnd.uniform(-1, 1); a = rnd.uniform(0, tau); h = math.sqrt(1 - z * z); K.append((V((h * math.cos(a), h * math.sin(a), z)), rnd.uniform(0.06, 0.13) if i > 7 else rnd.uniform(0.18, 0.30)))
    def tief(p):
        h = 0
        for c, r in K:
            d = (p - c).length / r
            if d < 1.35: h += (-0.10 * (1 - (d / 0.9) ** 2) if d < 0.9 else 0.045 * math.sin((d - 0.9) / 0.45 * pi)) * r * 2.2
        return h
    def fn(p, n): q = p.normalized(); return q * (1 + tief(q) + 0.014 * FBM(q, 3, 1))
    forme(o, fn); return [male(o, lambda p, n, a: 0.62 + 4.5 * tief(p.normalized()) - 0.42 * weich(0.0, 0.35, FBM(p.normalized(), 1.5, 4)) + 0.16 * FBM(p.normalized(), 7, 2), 'ZW_Geist')]
@modell
def Abbild(g):   # Magier mit Kapuze, Ärmeln und erhobenem Stab, 1,75 m, Ursprung am Boden
    n = 44 if g == 1 else 26
    def fn(w, r, z): f = weich(1.1, 0.1, z); return r * (1 + f * (0.13 * math.sin(w * 8 + z * 2) + 0.05 * math.sin(w * 15))) * (1 - 0.30 * weich(0.6, 1, math.cos(w)) * weich(1.40, 1.50, z) * weich(1.76, 1.66, z)), z - 0.05 * f * math.sin(w * 5 + 1) * weich(0.2, 0, z)
    a = Teil().dreh([(0.40, 0.0), (0.355, 0.2), (0.29, 0.5), (0.235, 0.8), (0.215, 1.0), (0.235, 1.2), (0.245, 1.34), (0.16, 1.43), (0.155, 1.50), (0.175, 1.60), (0.155, 1.70), (0.08, 1.78), (0.01, 1.80)], n, fn).netz(); b = Teil()
    for s in (-1, 1): b.rohr([(0.20 * s, 0, 1.34), (0.33 * s, 0.05, 1.15), (0.30 * s, 0.27, 1.12), (0.24 * s, 0.44, 1.20)], [0.075, 0.085, 0.105, 0.14], 12); b.kugel((0.235 * s, 0.47, 1.215), 0.045, 9, 6)
    b.rohr([(0.235, 0.40, 1.18), (0.22, 0.62, 1.32), (0.20, 0.86, 1.46)], [0.014, 0.012, 0.006], 6); b.kugel((0, 0.07, 1.60), (0.085, 0.09, 0.11), 10, 8); e = Teil()
    for s in (-1, 1): e.kugel((0.035 * s, 0.158, 1.615), (0.016, 0.010, 0.010), 8, 5)
    e.kugel((0.20, 0.87, 1.47), 0.035, 8, 6); k = b.netz(); return [geist(a, lambda p, n, a: 0.20 + 0.45 * a + 0.3 * weich(0.4, 0, p.z), weit=0.25), male(k, lambda p, n, a: 0.10 if (V(p) - V((0, 0.07, 1.60))).length < 0.13 else 0.42 + 0.25 * n.z, 'ZW_Geist'), male(e.netz(), lambda p, n, a: 1.0, 'ZW_Geist')]
@modell
def Sanduhr(g):   # 1 m hoch, Ursprung in der Mitte
    n = 28 if g == 1 else 16; gl = Teil().dreh([(0.21, 0.40), (0.235, 0.32), (0.21, 0.20), (0.12, 0.09), (0.030, 0.0), (0.12, -0.09), (0.21, -0.20), (0.235, -0.32), (0.21, -0.40)], n).netz(); r = Teil()
    for z in (-1, 1): r.dreh([(0.001, 0.50 * z), (0.27, 0.50 * z), (0.30, 0.47 * z), (0.30, 0.42 * z), (0.25, 0.40 * z), (0.001, 0.40 * z)], n)
    for i in range(4): w = i / 4 * tau + 0.4; c, s = math.cos(w) * 0.265, math.sin(w) * 0.265; r.rohr([(c, s, -0.42), (c * 0.90, s * 0.90, -0.2), (c * 0.98, s * 0.98, 0), (c * 0.90, s * 0.90, 0.2), (c, s, 0.42)], [0.022, 0.014, 0.024, 0.014, 0.022], 8)
    sa = Teil().dreh([(0.001, 0.12), (0.17, 0.12), (0.10, 0.07), (0.018, 0.0), (0.012, -0.2), (0.012, -0.22), (0.10, -0.30), (0.19, -0.39), (0.001, -0.39)], n).netz(); return [male(gl, lambda p, n, a: 0.12, 'ZW_Geist'), male(r.netz(), lambda p, n, a: 0.55 + 0.3 * abs(n.z), 'ZW_Geist'), male(sa, lambda p, n, a: 1.0, 'ZW_Geist')]
@modell
def Eissarg(g):   # Kristall, Höhe 1, Fuß am Ursprung; mehrere Prismen ineinander
    t = Teil(); rnd = random.Random(5)
    def prisma(x, y, h, r, neig, w): q = Quaternion((math.cos(w), math.sin(w), 0), neig); t.rohr([V((x, y, 0)) + q @ V(p) for p in ((0, 0, -0.06), (0, 0, h * 0.80), (0, 0, h))], [r * 0.92, r, r * 0.12], 6)
    prisma(0, 0, 1.0, 0.36, 0.03, 0)
    for i in range(9): w = i / 9 * tau + rnd.uniform(-0.2, 0.2); d = rnd.uniform(0.27, 0.36); prisma(math.sin(w) * d, math.cos(w) * d, rnd.uniform(0.35, 0.72), rnd.uniform(0.09, 0.15), rnd.uniform(0.12, 0.34), pi - w + pi / 2 + pi / 2)
    return [male(t.netz(), lambda p, n, a: 0.30 + 0.45 * weich(0.3, 1.0, p.z) + 0.25 * N(p, 6), 'ZW_Geist', glatt=False)]

# ================================================================ Festes: Fels, Holz, Eisen
FELS = [lin('3a3633'), lin('6d6258'), lin('9a8b78')]
def fels(p, n, a, T=FELS, moos=None): k = 0.5 + 0.6 * FBM(p, 4.2, 3); c = mix(T[0], T[1], weich(0.1, 0.6, k)); c = mix(c, T[2], weich(0.6, 1.0, k) * 0.7); c = tuple(x * (0.30 + 0.80 * a) for x in c); return mix(c, moos, weich(0.45, 0.85, n.z + 0.35 * N(p, 6)) * 0.75) if moos else c
def kantig(p, n, s=0.05, w=3.2): c = noise.voronoi(p * w)[0]; return p + n * (s * (c[1] - c[0] - 0.35)) + n * 0.4 * s * FBM(p, 7, 1)
def brocken(t, c, g, rot=None, rund=0.30, seed=0.0, rau=0.05, u=3):   # Felsbrocken: gerundeter Quader mit Dellen und gebrochenen Kanten, jeder für sich
    w = bmesh.new(); bmesh.ops.create_cube(w, size=2); bmesh.ops.subdivide_edges(w, edges=w.edges, cuts=u, use_grid_fill=True); m = M.Translation(c) @ (rot.to_matrix().to_4x4() if rot else M()); k = min(g) * 0.5; neu = {}
    for v in w.verts:
        q = v.co; r = q.lerp(q.normalized() * 1.12, rund); s = V((r.x * g[0], r.y * g[1], r.z * g[2])) * 0.5; n = N(s * (0.55 / k), 1.0, seed) + 0.5 * N(s * (1.3 / k), 1.0, seed + 5); neu[v] = t.b.verts.new(m @ (s + r.normalized() * (n * rau * 2 * k)))
    for f in w.faces: t.b.faces.new([neu[v] for v in f.verts])
    w.free(); return t
GOLD = [lin('ff9a1c'), lin('ffd873')]
def rune(t, c, q, s, striche, br=0.16, dicke=0.05):   # eingelegtes Zeichen aus geraden Strichen in der xz-Ebene von q
    for x0, z0, x1, z1 in striche:
        a, b = V((x0, 0, z0)) * s, V((x1, 0, z1)) * s; d = b - a; t.kasten(V(c) + q @ ((a + b) * 0.5), (br * s, dicke, d.length + br * s * 0.6), q @ Quaternion((0, 1, 0), math.atan2(d.x, d.z)))
@modell
def Steinfaust(g):   # Golemfaust, Höhe 3 m, Finger nach vorn, Ursprung am Boden: Brocken mit Fugen, in denen es golden glüht
    u = 2 if g == 1 else 1; t = Teil(); L = Teil(); rnd = random.Random(6); br = lambda c, s, rot=None, rund=0.30, rau=0.05: brocken(t, c, s, rot, rund, rnd.uniform(0, 50), rau, u); qx = lambda a: Quaternion((1, 0, 0), a); qy = lambda a: Quaternion((0, 1, 0), a); qz = lambda a: Quaternion((0, 0, 1), a)
    for j, (z, r, n, h) in enumerate(((-0.10, 0.46, 6, 0.62), (0.42, 0.42, 6, 0.54), (0.90, 0.37, 5, 0.50), (1.32, 0.40, 6, 0.40))):   # Unterarm: Ringe aus Brocken, nach oben schlanker, am Handgelenk ein Wulst
        for i in range(n): w = (i + 0.5 * (j % 2)) / n * tau; b = tau * r / n; br((math.sin(w) * r, math.cos(w) * r * 0.92, z + rnd.uniform(-0.05, 0.05)), (b * 1.02, 0.36, h * rnd.uniform(0.92, 1.12)), qz(-w) @ qx(rnd.uniform(-0.12, 0.12)), 0.34, 0.07)
    arm = set(t.b.verts); br((0, -0.16, 2.08), (1.30, 0.56, 1.02), None, 0.24, 0.05); br((0, 0.12, 1.72), (1.05, 0.52, 0.42), None, 0.30)   # Handrücken und Ballen
    F = [(-0.505, 0.00, 0.94), (-0.170, 0.07, 1.0), (0.165, 0.05, 1.0), (0.490, -0.04, 0.90)]
    for x, h, k in F:   # vier Finger: Grundglied oben nach vorn, Mittelglied vorn herunter, Spitze eingerollt; Knöchel obenauf
        br((x, 0.08, 2.60 + h), (0.300, 0.62 * k, 0.33), qx(-0.10), 0.26); br((x, 0.50 * k, 2.29 + h), (0.300, 0.33, 0.60 * k), qx(0.10), 0.26); br((x, 0.38, 1.93 + h * 0.5), (0.285, 0.40, 0.26), qx(-0.20), 0.34); br((x, -0.27, 2.63 + h), (0.310, 0.34, 0.36), None, 0.62, 0.04)
        rune(L, (x, 0.50 * k + 0.158, 2.30 + h), qx(0.10), 0.135, [[(-0.6, -1, -0.6, 1), (-0.6, 0.9, 0.6, 0.1), (0.6, 0.1, -0.6, -0.5)], [(0, -1, 0, 1), (0, 1, 0.7, 0.3), (0, 0.3, 0.7, -0.4)], [(-0.6, -1, 0.6, 1), (0.6, -1, -0.6, 1)], [(-0.5, -1, -0.5, 1), (0.5, -1, 0.5, 1), (-0.5, 0.5, 0.5, -0.5)]][F.index((x, h, k))])
    br((-0.72, 0.10, 1.86), (0.36, 0.52, 0.66), qy(0.28) @ qz(0.2), 0.34); br((-0.50, 0.60, 1.80), (0.56, 0.33, 0.33), qy(-0.38) @ qz(-0.25), 0.32); br((-0.06, 0.75, 1.96), (0.50, 0.30, 0.29), qy(-0.20) @ qz(0.12), 0.40)   # Daumen liegt quer über den Fingern
    rune(L, (0, -0.462, 2.08), qz(pi), 0.36, [(0, -1, 0, 1), (0, 1, 0.75, 0.35), (0.75, 0.35, 0, -0.1), (0, 1, -0.75, 0.35), (-0.75, 0.35, 0, -0.1), (-0.55, -0.9, 0.55, -0.9)], 0.13)   # Siegel auf dem Handrücken
    for b, fest in ((t.b, arm), (L.b, ())):   # die Faust ist mächtiger als der Arm
        for v in b.verts:
            if v not in fest: v.co = V((v.co.x * 1.24, v.co.y * 1.24, 1.50 + (v.co.z - 1.50) * 1.24))
    o = t.netz(); A = schatten(o, weit=0.45); f = lambda p, n, a: fels(p, n, a ** 1.25, [lin('4f463e'), lin('96836c'), lin('d0bb98')], lin('6f9a3a') if p.z < 1.3 else None); male(o, f, 'ZW_Fest', A, False)
    L.rohr([(0, 0, -0.3), (0, 0, 0.6), (0, 0, 1.5)], [0.36, 0.32, 0.33], 10); L.kasten((0, 0.02, 2.40), (1.40, 0.76, 0.96)); L.kasten((0, 0.42, 2.42), (1.34, 0.32, 0.62))   # Glut im Inneren, scheint durch die Fugen
    return [o, male(L.netz(), lambda p, n, a: mix(*GOLD, weich(0.3, 2.6, p.z) * 0.6 + 0.4 * N(p, 3)), 'ZW_Leucht2', glatt=False)]
@modell
def Felsschild(g):   # Schildplatte der Steinhaut: gebrochenes Sechseck, 1 m hoch, Vorderseite mit goldenem Zeichen zeigt nach vorn und hinten
    u = 3 if g == 1 else 1; t = Teil(); L = Teil(); rnd = random.Random(12)
    for i in range(6): w = i / 6 * tau + 0.26; brocken(t, (math.sin(w) * 0.285, 0, math.cos(w) * 0.32), (0.36, 0.15 + 0.03 * (i % 2), 0.32), Quaternion((0, 1, 0), w), 0.22, rnd.uniform(0, 50), 0.07, u)
    brocken(t, (0, 0, 0), (0.42, 0.20, 0.46), None, 0.22, 3, 0.05, u); o = t.netz(); A = schatten(o, weit=0.2); male(o, lambda p, n, a: fels(p * 2.0, n, a ** 1.2, [lin('4f463e'), lin('96836c'), lin('d0bb98')]), 'ZW_Fest', A, False)
    for s in (1, -1): rune(L, (0, 0.104 * s, 0), Quaternion((0, 0, 1), 0 if s > 0 else pi), 0.15, [(0, -1, 0, 1), (0, 1, 0.8, 0.2), (0.8, 0.2, 0, -0.3), (-0.7, 0.4, 0, -0.3)], 0.17, 0.03)
    L.kasten((0, 0, 0), (0.62, 0.07, 0.68)); return [o, male(L.netz(), lambda p, n, a: mix(*GOLD, 0.5 + 0.5 * N(p, 5)), 'ZW_Leucht2', glatt=False)]
def dornen(seed, T):
    def bau(g):
        t = Teil(); rnd = random.Random(seed)
        for i in range(5): w = rnd.uniform(0, tau); d = 0 if i == 0 else rnd.uniform(0.12, 0.22); h = 1.0 if i == 0 else rnd.uniform(0.3, 0.6); x, y = math.sin(w) * d, math.cos(w) * d; k = 0.10 if i == 0 else 0.30; t.rohr([(x, y, -0.12), (x * 1.3 + k * 0.10, y * 1.3, h * 0.4), (x * 1.9 + k * 0.4, y * 1.9, h * 0.8), (x * 2.3 + k * 0.7, y * 2.3, h)], [0.17 if i == 0 else 0.10, 0.125 if i == 0 else 0.07, 0.05 if i == 0 else 0.03, 0.006], 7)
        o = schmelze(t.netz(), 0.02, 1, lambda p, n: kantig(p, n, 0.035, 6)); duenn(o, 900 // g); male(o, lambda p, n, a: fels(p, n, a * weich(-0.1, 0.35, p.z) + 0.15, moos=lin('5c8a30')), 'ZW_Fest', schatten(o, weit=0.2), False); return [o]
    return bau
KIT['Steindorn1'] = dornen(3, FELS); KIT['Steindorn2'] = dornen(11, FELS)
@modell
def Vulkan(g):   # Kegel mit Krater, Fuß 1,5 m Radius, 1,7 m hoch
    n = 84 if g == 1 else 44; prof = [(1.75, -0.12), (1.55, 0.05), (1.22, 0.35), (0.95, 0.72), (0.74, 1.10), (0.58, 1.42), (0.50, 1.60), (0.42, 1.66), (0.34, 1.58), (0.28, 1.36), (0.20, 1.22), (0.01, 1.20)]; P2 = []
    for a, b in zip(prof, prof[1:]): P2 += [tuple(x + (y - x) * i / 3 for x, y in zip(a, b)) for i in range(3)]
    o = Teil().dreh(P2 + [prof[-1]], n, lambda w, r, z: (r * (1 + 0.10 * math.sin(w * 5 + 1) * weich(1.4, 0, z) + 0.13 * N((math.sin(w) * 2, math.cos(w) * 2, z * 1.5), 1.6, 2)), z + 0.12 * N((math.sin(w) * 2, math.cos(w) * 2, 0), 2, 7) * weich(1.0, 1.6, z))).netz(); forme(o, lambda p, nn: kantig(p, nn, 0.07, 3.0))
    def lava(p): w = math.atan2(p.x, p.y); r = math.hypot(p.x, p.y); s = (w * 5 / tau + 0.35 * math.sin(p.z * 3 + 1.0) + 0.12 * math.sin(p.z * 9)) % 1; return max(weich(0.44, 0.34, r) * weich(1.0, 1.2, p.z), 1 - weich(0.030 + 0.03 * p.z, 0.11 + 0.03 * p.z, abs(s - 0.5)))
    def f(p, n, a): k = lava(p); c = fels(p, n, a, [lin('1c1614'), lin('3c2e28'), lin('5e463a')]); return mix(c, mix(lin('e83404'), lin('ffd060'), weich(0.6, 1.6, p.z) * 0.6 + 0.4 * weich(0.6, 1, k) + 0.3 * N(p, 5)), k)
    return [male(o, f, 'ZW_Leucht2', schatten(o, weit=0.5))]
@modell
def Rad(g):   # Flammenrad, Radius 1, Achse x
    n = 40 if g == 1 else 24; ei = [lin('2a2428'), lin('4a3e3c'), lin('80685a')]; m = M.Rotation(pi / 2, 4, 'Y'); t = Teil(); b = t.b
    def ring(ra, ri, br, k=n):
        R = []
        for i in range(k): w = i / k * tau; c, s = math.cos(w), math.sin(w); R.append([b.verts.new((x, c * r, s * r)) for x, r in ((-br, ri), (-br, ra), (br, ra), (br, ri))])
        for i in range(k):
            for j in range(4): b.faces.new((R[i][j], R[i][(j + 1) % 4], R[(i + 1) % k][(j + 1) % 4], R[(i + 1) % k][j]))
    ring(1.0, 0.84, 0.10); ring(0.26, 0.10, 0.17, n // 2)
    for i in range(8): w = i / 8 * tau; c, s = math.cos(w), math.sin(w); q = Quaternion((1, 0, 0), w); t.kasten((0, c * 0.55, s * 0.55), (0.10, 0.62, 0.085), q, 0.02); t.kasten((0, c * 0.92, s * 0.92), (0.26, 0.14, 0.12), q, 0.03)
    for i in range(16): w = (i + 0.5) / 16 * tau; c, s = math.cos(w), math.sin(w); c2, s2 = math.cos(w - 0.16), math.sin(w - 0.16); t.rohr([(0, c * 0.97, s * 0.97), (0, c * 1.08, s * 1.08), (0, c2 * 1.24, s2 * 1.24)], [(0.05, 0.05), (0.036, 0.036), 0.003], 5)
    o = male(t.netz(), lambda p, n, a: fels(p, n, 0.8, ei), 'ZW_Fest', glatt=False); l = Teil(); t = l; b = l.b; ring(0.845, 0.79, 0.055); ring(1.012, 0.99, 0.045)
    for i in range(16): w = i / 16 * tau; l.kasten((0, math.cos(w) * 0.93, math.sin(w) * 0.93), (0.215, 0.05, 0.03), Quaternion((1, 0, 0), w + 0.6 * (-1) ** i))
    for s in (-1, 1): l.kugel((0.17 * s, 0, 0), (0.05, 0.11, 0.11), 10, 7)
    return [o, male(l.netz(), lambda p, n, a: mix(lin('ff5a10'), lin('ffd870'), 0.5 + 0.5 * N(p, 3)), 'ZW_Leucht2')]
BORKE = [lin('2c1f16'), lin('5a4430'), lin('8a6f50')]; MOOS = lin('5f8c2e')
def borke(p, n): a = math.atan2(p.x, p.y); r = 0.030 * abs(math.sin(a * 7 + p.z * 2.2 + 2.5 * N(p, 1.6))) + 0.020 * FBM((p.x * 6, p.y * 6, p.z * 1.6), 1, 4); return p + n * r
@modell
def BaumRumpf(g):   # Leib mit Gesicht, Hüfte bei z = 0, Scheitel bei 2,1
    t = Teil(); rnd = random.Random(2)
    for i in range(7): w = i / 7 * tau; R = 0.34; P = [V((math.sin(w + q * 0.35) * R * k, math.cos(w + q * 0.35) * R * k * 0.82, z)) for q, (z, k) in enumerate(((-0.15, 1.05), (0.25, 0.92), (0.65, 1.0), (1.05, 1.25), (1.40, 1.25), (1.70, 0.85), (2.0, 0.60)))]; t.rohr(P, [0.20, 0.20, 0.21, 0.24, 0.24, 0.20, 0.10], 9)
    t.kugel((0, 0, 0.9), (0.40, 0.33, 0.95)); t.kugel((0, 0.16, 1.62), (0.27, 0.24, 0.30))
    for s in (-1, 1): t.kugel((0.52 * s, 0, 1.34), (0.26, 0.25, 0.25)); t.rohr([(0.04 * s, 0.42, 1.70), (0.16 * s, 0.40, 1.78), (0.27 * s, 0.30, 1.90)], [0.05, 0.065, 0.03], 7); t.rohr([(0.14 * s, 0.05, 1.95), (0.26 * s, 0.0, 2.25), (0.42 * s, 0.02, 2.50), (0.46 * s, 0.08, 2.72)], [0.08, 0.055, 0.035, 0.008], 7); t.rohr([(0.26 * s, 0.0, 2.25), (0.30 * s, 0.05, 2.48), (0.24 * s, 0.10, 2.66)], [0.04, 0.025, 0.006], 6)
    t.rohr([(0, 0.42, 1.66), (0, 0.50, 1.52), (0, 0.44, 1.44)], [0.045, 0.06, 0.035], 7)
    for i in range(6): x = -0.20 + i * 0.08; t.rohr([(x, 0.36, 1.42), (x * 1.1, 0.42, 1.18), (x * 0.8, 0.40, 0.92 + 0.1 * abs(x) * 5)], [0.055, 0.04, 0.006], 6)
    o = schmelze(t.netz(), 0.028, 1, borke); duenn(o, 6000 // g); male(o, lambda p, n, a: fels(p, n, a, BORKE, MOOS), 'ZW_Fest', schatten(o, weit=0.35)); e = Teil()
    for s in (-1, 1): e.kugel((0.115 * s, 0.385, 1.665), (0.050, 0.030, 0.032), 10, 7)
    return [o, male(e.netz(), lambda p, n, a: lin('d8ff60'), 'ZW_Leucht2')]
@modell
def BaumArm(g):   # hängt nach unten, Ursprung Schulter, Finger nach vorn; für links gespiegelt
    t = Teil(); t.rohr([(0, 0, 0.06), (0.06, 0.0, -0.35), (0.08, 0.02, -0.72), (0.04, 0.12, -1.10), (0.0, 0.20, -1.42)], [0.17, 0.15, 0.13, 0.17, 0.16], 10); t.rohr([(0.09, 0.02, -0.70), (0.22, -0.08, -0.60), (0.30, -0.16, -0.40)], [0.07, 0.04, 0.006], 7)
    for i, a in enumerate((-0.5, -0.16, 0.18, 0.52)): t.rohr([(a * 0.18, 0.22, -1.40), (a * 0.42, 0.30, -1.66), (a * 0.46, 0.42, -1.86), (a * 0.40, 0.54, -1.92)], [0.075, 0.058, 0.040, 0.008], 7)
    t.rohr([(-0.10, 0.16, -1.34), (-0.26, 0.30, -1.48), (-0.24, 0.46, -1.62)], [0.07, 0.05, 0.008], 7); o = schmelze(t.netz(), 0.024, 1, borke); duenn(o, 2200 // g); return [male(o, lambda p, n, a: fels(p, n, a, BORKE, MOOS), 'ZW_Fest', schatten(o, weit=0.25))]
@modell
def BaumBein(g):   # Ursprung Hüfte, Sohle bei z = -1,05
    t = Teil(); t.rohr([(0, 0, 0.15), (0.03, 0.03, -0.35), (0.02, 0.0, -0.72), (0, 0, -0.98)], [0.21, 0.20, 0.20, 0.25], 10)
    for i in range(6): w = i / 6 * tau + 0.4; t.rohr([(math.sin(w) * 0.12, math.cos(w) * 0.12, -0.82), (math.sin(w) * 0.32, math.cos(w) * 0.34 + 0.03, -0.96), (math.sin(w) * 0.50, math.cos(w) * 0.54 + 0.05, -1.04)], [0.10, 0.07, 0.01], 7)
    o = schmelze(t.netz(), 0.026, 1, borke); duenn(o, 1800 // g); return [male(o, lambda p, n, a: fels(p, n, a, BORKE, MOOS), 'ZW_Fest', schatten(o, weit=0.25))]
@modell
def BaumKrone(g):   # Laub um Kopf und Schultern, Ursprung wie BaumRumpf
    b = bmesh.new(); rnd = random.Random(4); C = [((0, -0.10, 2.42), 0.50), ((0.42, -0.05, 2.30), 0.36), ((-0.42, -0.05, 2.30), 0.36), ((0.12, -0.20, 2.78), 0.36), ((-0.26, -0.12, 2.70), 0.30), ((0.62, -0.12, 1.55), 0.24), ((-0.62, -0.12, 1.55), 0.24), ((0, -0.36, 1.95), 0.34)]; N1 = 620 // g; f1 = b.verts.layers.float_color.new('F')
    for i in range(N1):
        c, r = C[i % len(C)] if i % 3 else C[i // 3 % 5]; z = rnd.uniform(-1, 1); a = rnd.uniform(0, tau); h = math.sqrt(1 - z * z); d = V((h * math.cos(a), h * math.sin(a), z)); k = rnd.random() ** 0.4; p = V(c) + d * r * k; q = (d + V((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(-0.2, 0.7)))).normalized().to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), rnd.uniform(0, tau)); s = rnd.uniform(0.10, 0.17) * (1.35 if g > 1 else 1); vs = [b.verts.new(p + q @ V((x * s, y * s, zz * s))) for x, y, zz in ((0, -0.9, 0.1), (0.42, -0.1, -0.05), (0, 1.0, -0.25), (-0.42, -0.1, -0.05), (0, 0.0, 0.12))]; hell = (0.35 + 0.65 * k) * (0.72 + 0.28 * d.z); col = mix(lin('2f5a18'), lin('9fcc44'), max(0, min(1, hell * rnd.uniform(0.6, 1.15) - 0.1)))
        for v in vs: v[f1] = (*col, 1)
        for x, y in ((0, 1), (1, 2), (2, 3), (3, 0)): b.faces.new((vs[x], vs[y], vs[4]))
    me = bpy.data.meshes.new('k'); b.to_mesh(me); b.free(); me.materials.append(STOFF['ZW_Fest']); me.color_attributes.active_color = me.color_attributes['F']; o = bpy.data.objects.new('k', me); SC.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return [o]

if __name__ == '__main__':
    nur = [a for a in sys.argv[1:] if not a.startswith('-')]
    for g, anh in ((1, ''), (3, '_mobil')):
        for o in list(SC.objects): bpy.data.objects.remove(o)
        zahl = []
        for name, fn in KIT.items():
            if nur and name not in nur: continue
            T = fn(g); e = bpy.data.objects.new('ZW_' + name, None); SC.collection.objects.link(e); n = 0
            T = vereint(T)
            for i, o in enumerate(T):
                o.name = o.data.name = f'ZW_{name}_{i}'; o.parent = e; me = o.data; me.calc_loop_triangles(); n += len(me.loop_triangles)
                if 'F' in me.color_attributes: me.color_attributes.active_color = me.color_attributes['F']; me.color_attributes.render_color_index = me.color_attributes.find('F')
            zahl.append(f'{name} {n}')
        for x in SC.objects: x.select_set(True)
        d = os.path.join(ZIEL, f'zauberwerk2{anh}.glb'); bpy.ops.export_scene.gltf(filepath=d, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_texcoords=False, export_animations=False, export_vertex_color='ACTIVE'); print(anh or 'pc', os.path.getsize(d) // 1024, 'KB', ' · '.join(zahl), flush=True)
