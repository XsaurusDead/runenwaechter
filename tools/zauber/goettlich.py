# Modelle der fünf göttlichen Zauber (Weltenbaum, Leviathan, Walküre mit Tor, Himmelsauge) als drittes Kit zauberwerk3.glb.
# Gleiche Werkzeuge, Stoffe und Maße wie modelle.py:   BPY=<Ordner mit bpy> ZIEL=<Ausgabeordner> python3 goettlich.py [Namen …]
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modelle import *
import modelle
KIT.clear()
hell = lambda a, b, p, n, k, up=0.12: max(0.0, min(1.0, a + (b - a) * k + up * n.z))

# ---------------------------------------------------------------- Weltenbaum: Stamm 9 m, Krone aus Blattkarten, einzelne Wurzel
def strang(w0, dreh, R, Z, k=1.0): return [V((math.sin(w0 + dreh * z / 9) * r * k, math.cos(w0 + dreh * z / 9) * r * k, z)) for r, z in zip(R, Z)]
AESTE = []
for i in range(9):
    a = i / 9 * tau + 0.35 * math.sin(i * 2.7); h = 5.2 + 0.42 * (i % 5); l = 3.0 + 0.9 * math.sin(i * 1.9 + 1); AESTE.append((a, h, l))
def astbahn(a, h, l):
    s, c = math.sin(a), math.cos(a); return [V((s * 0.25, c * 0.25, h - 0.8)), V((s * 0.75, c * 0.75, h + 0.10)), V((s * l * 0.42, c * l * 0.42, h + 0.95)), V((s * l * 0.74 + 0.3 * c, c * l * 0.74 - 0.3 * s, h + 1.65)), V((s * l, c * l, h + 2.55))]
@modell
def WeltStamm(g):
    t = Teil(); Z = (0, 0.5, 1.3, 2.6, 4.0, 5.4, 6.6, 7.8, 9.0)
    for i in range(8): w = i / 8 * tau; t.rohr(strang(w, 2.6, (1.10, 0.72, 0.52, 0.42, 0.40, 0.42, 0.40, 0.30, 0.12), Z), [0.52, 0.46, 0.38, 0.33, 0.30, 0.27, 0.22, 0.14, 0.05], 8)
    t.rohr([(0, 0, -0.1), (0, 0, 3), (0, 0, 6), (0, 0, 8.6)], [0.75, 0.50, 0.40, 0.10], 10)
    for i in range(9):   # Wurzelanläufe
        a = i / 9 * tau + 0.2 * math.sin(i * 3.1); s, c = math.sin(a), math.cos(a); l = 2.3 + 0.7 * math.sin(i * 2.3); t.rohr([(s * 0.7, c * 0.7, 1.15), (s * 1.15, c * 1.15, 0.52), (s * l * 0.72 + 0.25 * c, c * l * 0.72 - 0.25 * s, 0.24), (s * l, c * l, -0.12)], [0.34, 0.30, 0.20, 0.05], 8)
    for a, h, l in AESTE:
        P = astbahn(a, h, l); t.rohr(P, [0.24, 0.22, 0.16, 0.10, 0.03], 7); q = P[2]
        for v in (-1, 1): d = V((math.sin(a + v * 0.75), math.cos(a + v * 0.75), 0)); t.rohr([q, q + d * 0.7 + V((0, 0, 0.5)), q + d * 1.35 + V((0, 0, 1.25))], [0.11, 0.07, 0.015], 6)
    o = schmelze(t.netz(), 0.075 * (1.25 if g > 1 else 1), 1, lambda p, n: p + n * (0.055 * abs(math.sin(math.atan2(p.x, p.y) * 6 + p.z * 2.6 + 2 * N(p, 0.9))) + 0.05 * FBM((p.x * 2, p.y * 2, p.z * 0.7), 1, 4) - 0.02)); duenn(o, 9000 // g)
    def f(p, n, a): r = abs(math.sin(math.atan2(p.x, p.y) * 4 + p.z * 1.9 + 1.6 * N(p, 0.8))); ader = 1 - weich(0.0, 0.16, r); return min(1, 0.10 + 0.42 * a + 0.10 * n.z + 0.62 * ader * (0.35 + 0.65 * weich(9, 0, p.z)))
    return [male(o, f, 'ZW_Geist', schatten(o, weit=0.8))]
@modell
def WeltKrone(g):   # Laub in Wolken um die Astenden, Ursprung wie der Stamm
    b = bmesh.new(); rnd = random.Random(8); F1 = b.verts.layers.float_color.new('F'); C = []
    for a, h, l in AESTE: P = astbahn(a, h, l); C += [(P[4], 2.05), (P[3] + V((0, 0, 0.9)), 1.75)]
    C += [(V((0, 0, 10.4)), 2.6), (V((1.6, 1.0, 9.6)), 2.1), (V((-1.5, 1.3, 9.7)), 2.1), (V((0.1, -1.9, 9.6)), 2.1)]
    for i in range(1500 // g):
        c, r = C[i % len(C)]; z = rnd.uniform(-0.75, 1); a = rnd.uniform(0, tau); q = math.sqrt(1 - z * z); d = V((q * math.cos(a), q * math.sin(a), z)); k = rnd.random() ** 0.35; p = c + V((d.x * r, d.y * r, d.z * r * 0.72)) * k
        rot = (d + V((rnd.uniform(-0.7, 0.7), rnd.uniform(-0.7, 0.7), rnd.uniform(-0.1, 0.8)))).normalized().to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), rnd.uniform(0, tau)); s = rnd.uniform(0.48, 0.78) * (1.5 if g > 1 else 1)
        vs = [b.verts.new(p + rot @ V((x * s, y * s, zz * s))) for x, y, zz in ((0, -0.95, 0.12), (0.40, -0.15, -0.06), (0.26, 0.55, -0.12), (0, 1.05, -0.30), (-0.26, 0.55, -0.12), (-0.40, -0.15, -0.06), (0, 0.05, 0.14))]; h = max(0.12, min(1, (0.22 + 0.62 * k) * (0.72 + 0.30 * d.z) * rnd.uniform(0.7, 1.35)))
        for j, v in enumerate(vs): e = min(1, h * (1.25 if j == 6 else 0.9)); v[F1] = (e, e, e, 1)
        for x in range(6): b.faces.new((vs[x], vs[(x + 1) % 6], vs[6]))
    me = bpy.data.meshes.new('k'); b.to_mesh(me); b.free(); me.materials.append(STOFF['ZW_Geist']); me.color_attributes.active_color = me.color_attributes['F']; o = bpy.data.objects.new('k', me); SC.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return [o]
@modell
def Weltwurzel(g):   # bricht aus dem Boden und krümmt sich nach vorn (+y), Höhe 2, Ursprung am Boden
    t = Teil()
    for i in range(3): w = i / 3 * tau; t.rohr([(math.sin(w + z * 1.5) * r, math.cos(w + z * 1.5) * r + y, z) for z, y, r in ((-0.4, -0.35, 0.16), (0.4, -0.30, 0.13), (1.1, -0.05, 0.10), (1.7, 0.42, 0.06), (2.0, 1.00, 0.01))], [0.17, 0.15, 0.12, 0.08, 0.01], 7)
    for z, y, v in ((0.6, -0.25, 1), (1.0, -0.1, -1), (1.45, 0.2, 1)): t.rohr([(0.10 * v, y, z), (0.30 * v, y - 0.05, z + 0.12), (0.42 * v, y + 0.02, z + 0.34)], [0.06, 0.04, 0.006], 6)
    o = schmelze(t.netz(), 0.030, 1, lambda p, n: p + n * 0.016 * FBM((p.x * 6, p.y * 6, p.z * 2), 1, 4)); duenn(o, 1000 // g); return [geist(o, lambda p, n, a: hell(0.14, 0.62, p, n, a) + 0.4 * weich(1.2, 2.0, p.z))]

# ---------------------------------------------------------------- Leviathan: Kopf 1 m lang, Ursprung im Nacken; Glied der Länge 1 entlang y
@modell
def LevKopf(g):
    t = Teil(); t.rohr([(0, -0.10, 0.02), (0, 0.10, 0.05), (0, 0.34, 0.04), (0, 0.60, 0.0), (0, 0.84, -0.03), (0, 0.98, -0.05)], [(0.20, 0.17), (0.25, 0.18), (0.22, 0.13), (0.15, 0.085), (0.105, 0.06), (0.05, 0.03)], 14)
    for v in (-1, 1): t.rohr([(0.10 * v, 0.72, 0.03), (0.15 * v, 0.46, 0.13), (0.20 * v, 0.22, 0.19), (0.24 * v, -0.06, 0.24), (0.27 * v, -0.36, 0.34)], [0.02, 0.055, 0.06, 0.045, 0.004], 7); t.kugel((0.175 * v, 0.30, 0.075), (0.055, 0.07, 0.055)); t.rohr([(0.06 * v, 0.93, 0.0), (0.08 * v, 0.90, 0.045), (0.07 * v, 0.84, 0.05)], [0.02, 0.028, 0.012], 6)
    o = schmelze(t.netz(), 0.016, 1, lambda p, n: p + n * 0.007 * FBM(p, 11, 2)); duenn(o, 2800 // g); O = [geist(o, lambda p, n, a: hell(0.16, 0.60, p, n, a) - 0.12 * weich(0, -0.1, p.z), weit=0.25)]; z = Teil()
    for v in (-1, 1):
        for i in range(8): y = 0.30 + i * 0.085; x = (0.185 - i * 0.017) * v; l = 0.10 if i in (5, 6) else 0.055; z.kegel((x, y, -0.045), (x * 0.96, y + 0.018, -0.05 - l), 0.013, 0.0, 5)
    O.append(geist(z.netz(), lambda p, n, a: 1.0, ao=False)); K = Teil()   # Flossenkamm: drei Fächer je Seite und einer auf dem Scheitel
    for v in (-1, 1):
        for i, (a, l) in enumerate(((0.35, 0.62), (0.0, 0.55), (-0.45, 0.42))): m = M.Translation((0.20 * v, -0.02 - 0.02 * i, 0.02)) @ M.Rotation(v * (pi / 2 - a), 4, 'Y') @ M.Rotation(-0.75, 4, 'X'); K.platte([(-0.07, 0), (-0.10, l * 0.6), (-0.02, l), (0.02, l * 0.72), (0.09, l * 0.86), (0.07, 0)], 0.008, m)
    K.platte([(-0.10, -0.04), (0.0, 0.05), (0.42, 0.05), (0.30, 0.20), (0.10, 0.26), (-0.10, 0.36), (-0.34, 0.42), (-0.22, 0.20)], 0.010, M.Translation((0, -0.02, 0.16)) @ M.Rotation(pi / 2, 4, 'Z')); O.append(geist(K.netz(), lambda p, n, a: min(1, 0.30 + 1.0 * weich(0.15, 0.65, math.hypot(p.x, max(0, p.z - 0.1)))), ao=False)); A = Teil()
    for v in (-1, 1): A.kugel((0.205 * v, 0.325, 0.085), (0.026, 0.040, 0.026), 10, 7)
    O.append(geist(A.netz(), lambda p, n, a: 1.0, ao=False)); return O
@modell
def LevKiefer(g):   # Ursprung im Gelenk, zeigt nach vorn
    t = Teil(); t.rohr([(0, -0.04, -0.06), (0, 0.20, -0.10), (0, 0.45, -0.10), (0, 0.70, -0.08), (0, 0.84, -0.06)], [(0.17, 0.05), (0.18, 0.05), (0.13, 0.042), (0.09, 0.035), (0.03, 0.02)], 12); o = duenn(schmelze(t.netz(), 0.016, 1), 900 // g); z = Teil()
    for v in (-1, 1):
        for i in range(7): y = 0.28 + i * 0.085; x = (0.155 - i * 0.016) * v; l = 0.085 if i in (5, 6) else 0.045; z.kegel((x, y, -0.075), (x * 0.97, y + 0.012, -0.06 + l), 0.012, 0.0, 5)
        z.rohr([(0.05 * v, 0.72, -0.12), (0.10 * v, 0.70, -0.24), (0.16 * v, 0.58, -0.36), (0.18 * v, 0.40, -0.42)], [0.014, 0.012, 0.008, 0.002], 5)
    return [geist(o, lambda p, n, a: hell(0.18, 0.55, p, n, a)), geist(z.netz(), lambda p, n, a: 0.95, ao=False)]
@modell
def LevGlied(g):   # Leib: Schuppenringe, Rückenflosse, Bauchplatten, Leuchtpunkte an der Seite
    t = Teil(); n = 16; t.dreh([(0.40, -0.02), (0.50, 0.10), (0.485, 0.24), (0.50, 0.34), (0.485, 0.48), (0.50, 0.58), (0.48, 0.72), (0.49, 0.82), (0.44, 0.97), (0.36, 1.06)], n, lambda w, r, z: (r * (1 + 0.045 * math.cos(w * 8 + z * 13)), z)); o = t.netz()
    for v in o.data.vertices: x, y, z = v.co; v.co = (x, 0.5 - z, y * 0.92)
    o2 = male(o, lambda p, n, a: 0.20 + 0.34 * a + 0.20 * n.z + 0.10 * math.sin(p.y * 26) * weich(-0.2, 0.3, p.z), 'ZW_Geist', schatten(o, weit=0.2)); f = Teil(); f.platte([(-0.52, 0.0), (-0.30, 0.0), (0.0, 0.0), (0.34, 0.0), (0.52, 0.0), (0.30, 0.20), (0.02, 0.34), (-0.30, 0.52), (-0.66, 0.62), (-0.48, 0.30)], 0.012, M.Translation((0, 0, 0.42)) @ M.Rotation(pi / 2, 4, 'Z'))
    L = Teil(); [L.kugel((0.478 * v, y, 0.02), (0.03, 0.055, 0.045), 7, 5) for v in (-1, 1) for y in (-0.28, 0.05, 0.36)]
    return [o2, geist(f.netz(), lambda p, n, a: min(1, 0.25 + 1.2 * weich(0.42, 1.0, p.z)), ao=False), geist(L.netz(), lambda p, n, a: 1.0, ao=False)]
@modell
def LevFlosse(g):   # Schwanzfluke, Ursprung am Ansatz, nach hinten (-y)
    t = Teil(); t.rohr([(0, 0.05, 0), (0, -0.4, 0), (0, -0.8, 0)], [0.36, 0.20, 0.04], 10); f = Teil()
    for v in (-1, 1): f.platte([(0.02 * v, 0.10), (0.20 * v, 0.02), (0.62 * v, -0.34), (1.05 * v, -1.05), (0.98 * v, -1.35), (0.55 * v, -0.98), (0.10 * v, -0.86), (0.0, -0.5)], 0.03, M.Rotation(-pi / 2, 4, 'X') @ M.Scale(-1, 4, (0, 0, 1)) @ M.Scale(-1, 4, (0, 0, 1)))
    f.platte([(-0.30, 0.0), (0.30, 0.0), (-0.10, 0.45), (-0.70, 0.75), (-0.50, 0.2)], 0.02, M.Translation((0, -0.2, 0.12)) @ M.Rotation(pi / 2, 4, 'Z'))
    return [geist(t.netz(), lambda p, n, a: hell(0.2, 0.55, p, n, a)), geist(f.netz(), lambda p, n, a: min(1, 0.25 + 0.7 * weich(0.1, 1.2, math.hypot(p.x, p.y))), ao=False)]

# ---------------------------------------------------------------- Walküre: 1,9 m, fliegt mit dem Speer voran; Ursprung in der Brust
@modell
def Walkuere(g):
    t = Teil(); t.rohr([(0, 0, -0.02), (0, 0.03, 0.16), (0, 0.02, 0.28)], [(0.17, 0.12), (0.19, 0.14), (0.08, 0.08)], 12); t.rohr([(0, 0.01, 0.0), (0, 0.0, -0.18), (0, -0.02, -0.34)], [(0.16, 0.12), (0.115, 0.095), (0.17, 0.13)], 12)
    for v in (-1, 1): t.kugel((0.075 * v, 0.115, 0.13), (0.075, 0.06, 0.07)); t.rohr([(0.09 * v, -0.02, -0.34), (0.10 * v, 0.02 - 0.05 * v, -0.68), (0.085 * v, -0.12 - 0.05 * v, -1.02), (0.08 * v, -0.10 - 0.05 * v, -1.16)], [0.095, 0.068, 0.05, 0.03], 9)
    t.kugel((0, 0.03, 0.42), (0.085, 0.10, 0.115))   # Kopf
    t.rohr([(0.20, 0.0, 0.20), (0.32, 0.06, 0.02), (0.27, 0.30, -0.02)], [0.065, 0.05, 0.04], 8); t.rohr([(-0.20, 0.0, 0.20), (-0.33, 0.05, 0.02), (-0.20, 0.27, 0.04)], [0.065, 0.05, 0.04], 8)
    o = duenn(schmelze(t.netz(), 0.017, 2), 2600 // g); O = [geist(o, lambda p, n, a: hell(0.24, 0.66, p, n, a), weit=0.2)]; r = Teil()   # Rüstung, Helm mit Schwingen, Rock, Haar
    for v in (-1, 1):
        for i in range(3): r.kugel((0.215 * v + 0.018 * i * v, 0.0, 0.235 - 0.048 * i), (0.095 - 0.012 * i, 0.10 - 0.01 * i, 0.045), 10, 6)
        r.platte([(0.0, 0.0), (0.05, 0.10), (0.02, 0.26), (-0.10, 0.36), (-0.06, 0.24), (-0.14, 0.24), (-0.08, 0.14), (-0.14, 0.12), (-0.06, 0.02)], 0.012, M.Translation((0.088 * v, 0.02, 0.45)) @ M.Rotation(0.35 * v, 4, 'Y') @ M.Rotation(pi / 2, 4, 'Z')); r.rohr([(0.09 * v, 0.02, -0.72), (0.088 * v, 0.0, -0.80), (0.085 * v, -0.10, -1.0)], [0.075, 0.072, 0.055], 9)
    r.dreh([(0.001, 0.565), (0.05, 0.55), (0.095, 0.50), (0.112, 0.43), (0.114, 0.40)], 14); r.platte([(-0.02, 0.0), (0.02, 0.0), (0.012, -0.12), (-0.012, -0.12)], 0.01, M.Translation((0, 0.125, 0.45)))
    for i in range(12): a = i / 12 * tau; s, c = math.sin(a), math.cos(a); r.platte([(-0.05, 0), (0.05, 0), (0.075, -0.30), (0.0, -0.42 - 0.06 * (i % 2)), (-0.075, -0.30)], 0.008, M.Translation((s * 0.16, c * 0.125 - 0.02, -0.30)) @ M.Rotation(-a, 4, 'Z') @ M.Rotation(0.30, 4, 'X'))
    O.append(geist(r.netz(), lambda p, n, a: min(1, 0.46 + 0.30 * n.z + 0.30 * abs(n.y)), ao=False, glatt=True)); h = Teil()
    for i in range(7): x = (i - 3) * 0.032; h.rohr([(x, -0.07, 0.42), (x * 1.6, -0.17, 0.22), (x * 2.2, -0.24, -0.06), (x * 2.7 + 0.03 * math.sin(i * 2), -0.38, -0.38)], [0.030, 0.034, 0.026, 0.004], 6)
    O.append(geist(h.netz(), lambda p, n, a: 0.42 + 0.45 * weich(0.4, -0.4, p.z), ao=False)); s = Teil()   # Schild links mit Sonne
    m = M.Translation((-0.24, 0.36, 0.04)) @ M.Rotation(pi / 2, 4, 'X'); [s.b.verts.new(m @ V((0, 0, 0)))]; s.b.clear(); d = Teil(); d.dreh([(0.001, 0.060), (0.06, 0.055), (0.075, 0.03), (0.20, 0.02), (0.235, 0.035), (0.262, 0.012), (0.262, -0.01), (0.001, -0.02)], 20); sch = d.netz()
    for v in sch.data.vertices: x, y, z = v.co; v.co = (x - 0.22, z + 0.36, y + 0.04)
    O.append(geist(sch, lambda p, n, a: (lambda e, w: 0.95 if e < 0.075 or e > 0.215 else 0.34 + 0.5 * weich(0.6, 0.9, math.cos(w * 8)))(math.hypot(p.x + 0.22, p.z - 0.04), math.atan2(p.x + 0.22, p.z - 0.04)), ao=False)); L = Teil(); [L.kugel((0.034 * v, 0.122, 0.425), (0.012, 0.010, 0.008), 6, 4) for v in (-1, 1)]; O.append(geist(L.netz(), lambda p, n, a: 1.0, ao=False)); return O
def schwinge(g, v):   # Federflügel entlang ±x, Spannweite 1,9: Armknochen und drei Lagen Federn
    f = Teil(); rnd = random.Random(5)
    def arm(u): return V((v * (0.06 + 1.05 * u), -0.05 - 0.10 * math.sin(u * pi), 0.05 + 0.42 * math.sin(min(1, u * 1.25) * pi * 0.55) - 0.10 * weich(0.75, 1, u)))
    f.rohr([arm(i / 6) for i in range(7)], [0.055, 0.05, 0.045, 0.045, 0.038, 0.028, 0.012], 7)
    for lage, (n, l0, l1, b, y) in enumerate(((13, 0.55, 1.05, 0.062, -0.030), (12, 0.34, 0.60, 0.058, 0.0), (11, 0.20, 0.32, 0.052, 0.028))):
        for i in range(n):
            u = (i + 0.4) / n; P = arm(0.06 + 0.94 * u); l = l0 + (l1 - l0) * weich(0.1, 1.0, u); w = (-1.42 + 1.55 * u ** 1.5) ; d = V((v * math.cos(w), -0.10, math.sin(w))).normalized(); s = V((v * -math.sin(w), 0, math.cos(w))).normalized(); q = [(0.0, 0.0), (0.18, 0.8), (0.62, 1.0), (0.90, 0.66), (1.0, 0.0), (0.90, -0.66), (0.62, -1.0), (0.18, -0.8)]; off = V((0, y, 0)); c = f.b.verts.new(P + off + d * l * 0.45 + V((0, 0.012, 0))); R = [f.b.verts.new(P + off + d * l * x + s * b * (1 + 0.25 * u) * z) for x, z in q]
            for a, e in zip(R, R[1:] + R[:1]): f.b.faces.new((a, e, c))
    return [geist(f.netz(), lambda p, n, a: min(1, 0.36 + 0.48 * weich(0.2, 1.9, math.hypot(p.x, p.z)) + 0.16 * abs(n.z) + 1.6 * (p.y + 0.05)), ao=False)]
@modell
def WalkFluegelR(g): return schwinge(g, 1)
@modell
def WalkFluegelL(g): return schwinge(g, -1)
@modell
def Hallentor(g):   # Tor von Walhall: zwei Säulen, Bogen mit Sonnenkranz, Stufen; Breite 5, Höhe 6, Ursprung unten in der Mitte, Blick nach vorn (+y)
    t = Teil()
    for v in (-1, 1):
        x = 2.0 * v; t.kasten((x, 0, 0.18), (0.95, 0.95, 0.36), fase=0.05); t.kasten((x, 0, 0.45), (0.78, 0.78, 0.20), fase=0.05)
        P = [(0.27, 0.55), (0.31, 0.62), (0.26, 0.70), (0.25, 1.2), (0.24, 2.4), (0.225, 3.3), (0.29, 3.38), (0.24, 3.46), (0.34, 3.62), (0.36, 3.70)]; u = Teil(); u.dreh(P, 20 if g == 1 else 12, lambda w, r, z: (r * (1 + (0.05 * math.cos(w * 10) if 0.8 < z < 3.35 else 0)), z)); m = u.netz('s'); m.data.transform(M.Translation((x, 0, 0))); t.b.from_mesh(m.data); bpy.data.objects.remove(m); t.kasten((x, 0, 3.80), (0.86, 0.86, 0.20), fase=0.04)
        for i in range(6 if g == 1 else 0): a = i / 6 * tau; t.rohr([(x + 0.26 * math.cos(a + z * 1.4), 0.26 * math.sin(a + z * 1.4), 0.75 + z * 0.42) for z in range(0, 7)], [0.02] * 7, 5) if i % 3 == 0 else None
    n = 22
    for r, b, dy in ((2.0, 0.16, 0.42), (2.28, 0.09, 0.34), (1.76, 0.07, 0.30)): t.rohr([(math.cos(i / n * pi) * r, 0, 3.9 + math.sin(i / n * pi) * r * 0.92) for i in range(n + 1)], [(dy, b)] * (n + 1), 8)
    for i in range(3): t.kasten((0, 0.25 + 0.0 * i, 0.07 + 0.13 * i - 0.05), (3.4 - 0.3 * i, 1.9 - 0.45 * i, 0.13), fase=0.03)
    o = t.netz(); O = [geist(o, lambda p, n, a: hell(0.22, 0.62, p, n, a, 0.18), weit=0.35)]; k = Teil()
    for i in range(17):
        a = pi * (i + 0.5) / 17; l = 0.95 if i % 2 == 0 else 0.55; q = M.Translation((math.cos(a) * 2.32, 0, 3.9 + math.sin(a) * 2.32 * 0.92)) @ M.Rotation(pi / 2 - a, 4, 'Y'); k.platte([(-0.10, 0), (0.0, l), (0.10, 0), (0, -0.06)], 0.05, q)
    k.kugel((0, 0.0, 6.05), (0.34, 0.16, 0.34), 14, 9)
    for v in (-1, 1): k.platte([(0.0, 0.0), (0.45, 0.30), (1.05, 0.42), (0.85, 0.20), (1.0, 0.12), (0.72, 0.0), (0.8, -0.10), (0.35, -0.16)], 0.05, M.Translation((0.30 * v, 0.02, 6.02)) @ M.Scale(v, 4, (1, 0, 0)))
    O.append(geist(k.netz(), lambda p, n, a: 0.72 + 0.28 * abs(n.y), ao=False)); return O

# ---------------------------------------------------------------- Himmelsauge: Radius 1 in der xz-Ebene, Blick nach vorn (+y)
@modell
def AugeRahmen(g):   # Mandelrahmen aus zwei Lidern mit Strahlenkranz
    t = Teil(); n = 34; lid = lambda u, v, k=1.0: V((1.75 * math.cos(u * pi) * k, 0.10 * math.sin(u * pi), v * (0.98 * math.sin(u * pi) ** 0.85) * k))
    for v in (-1, 1):
        for k, r in ((1.0, 0.075), (1.10, 0.040), (1.17, 0.022)): t.rohr([lid(i / n, v, k) for i in range(n + 1)], [(r * (0.35 + 0.65 * math.sin(i / n * pi)) + 0.008, r) for i in range(n + 1)], 8 if g == 1 else 5)
        for i in range(15): u = (i + 1) / 16; p = lid(u, v, 1.22); d = V((p.x * 0.75, 0, p.z * 1.2)).normalized(); l = (0.62 if i % 2 else 0.36) * (0.6 + 0.4 * math.sin(u * pi)); s = V((-d.z, 0, d.x)); a = [t.b.verts.new(p + s * 0.055), t.b.verts.new(p + d * l), t.b.verts.new(p - s * 0.055), t.b.verts.new(p - d * 0.06)]; y1, y2 = t.b.verts.new(p + d * 0.12 + V((0, 0.05, 0))), t.b.verts.new(p + d * 0.12 - V((0, 0.05, 0))); [(t.b.faces.new((x, z, y1)), t.b.faces.new((z, x, y2))) for x, z in zip(a, a[1:] + a[:1])]
    for v in (-1, 1): t.rohr([(1.72 * v, 0, 0), (2.05 * v, 0, -0.05), (2.35 * v, 0, 0.10), (2.42 * v, 0, 0.32), (2.26 * v, 0, 0.36)], [0.07, 0.055, 0.04, 0.025, 0.006], 7)
    return [geist(t.netz(), lambda p, n, a: hell(0.42, 0.85, p, n, a, 0.1), weit=0.2)]
@modell
def AugeIris(g):   # Kranz aus Lamellen, Radius 0,36 bis 0,92
    t = Teil(); n = 36 if g == 1 else 20
    for i in range(n):
        a = i / n * tau; e = 0.30; P = [(0.36, 0.0), (0.60, 0.05), (0.92, 0.0 + e * 0.35), (0.90, 0.10 + e * 0.35), (0.62, 0.13)]; vs = [t.b.verts.new((r * math.sin(a + w), 0.10 * (r - 0.36) + (0.02 if j in (1, 4) else 0), r * math.cos(a + w))) for j, (r, w) in enumerate(P)]; t.b.faces.new(vs)
    o = Teil(); o.dreh([(0.90, -0.03), (0.97, 0.0), (0.93, 0.05), (0.89, 0.02)], 40 if g == 1 else 24); ring = o.netz()
    for v in ring.data.vertices: x, y, z = v.co; v.co = (x, z + 0.05, y)
    return [geist(t.netz(), lambda p, n, a: 0.30 + 0.70 * (1 - weich(0.36, 0.85, math.hypot(p.x, p.z))) + 0.12 * math.sin(math.atan2(p.x, p.z) * 18), ao=False, glatt=False), geist(ring, lambda p, n, a: 0.85, ao=False)]

if __name__ == '__main__':
    nur = [a for a in sys.argv[1:] if not a.startswith('-')]
    for g, anh in ((1, ''), (3, '_mobil')):
        for o in list(SC.objects): bpy.data.objects.remove(o)
        zahl = []
        for name, fn in KIT.items():
            if nur and name not in nur: continue
            T = vereint(fn(g)); e = bpy.data.objects.new('ZW_' + name, None); SC.collection.objects.link(e); n = 0
            for i, o in enumerate(T):
                o.name = o.data.name = f'ZW_{name}_{i}'; o.parent = e; me = o.data; me.calc_loop_triangles(); n += len(me.loop_triangles)
                if 'F' in me.color_attributes: me.color_attributes.active_color = me.color_attributes['F']; me.color_attributes.render_color_index = me.color_attributes.find('F')
            zahl.append(f'{name} {n}'); print(anh or 'pc', zahl[-1], flush=True)
        for x in SC.objects: x.select_set(True)
        d = os.path.join(ZIEL, f'zauberwerk3{anh}.glb'); bpy.ops.export_scene.gltf(filepath=d, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_texcoords=False, export_animations=False, export_vertex_color='ACTIVE'); print(anh or 'pc', os.path.getsize(d) // 1024, 'KB', flush=True)
