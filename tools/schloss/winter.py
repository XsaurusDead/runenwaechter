# Bausatz „Winter“ (WI_…): Festschmuck für die Wochen um die Wintersonnenwende. Das Spiel lädt ihn nur in dieser Zeit (v2/js/winterfest.js).
# Schauseite nach -y, Ursprung unten in der Mitte (Hängendes: am Haken); _T färbt das Spiel ein. extras.licht: Flammen und Lämpchen, die das Spiel leuchten lässt.
from stoffe import *
for f in (eiche, eiche_q, gold, stein, samt, dunkel, papier): f()
NADEL = dict(stueck=0.35, koerner=0.7, fuge=('04120c', 0.85), fugenweite=0.45, relief=0.8, tiefe=0.012)
stoff('tanne', [(0, '0f3324'), (0.5, '1d5638'), (1, '3a7d4c')], 3.0, kante=('8ec48a', 0.5), kantenweite=0.006, **NADEL)
stoff('tanne_g', [(0, '154330'), (0.5, '286a45'), (1, '4c9460')], 4.0, kante=('a4d49a', 0.5), kantenweite=0.004, **NADEL)
stoff('reif', [(0, '37785a'), (0.5, '5f9f80'), (1, 'b4dcc8')], 5.0, kante=('f0fff8', 0.75), kantenweite=0.006, **{**NADEL, 'fuge': ('1c4636', 0.7)}); stoff('innen', [(0, '081e16'), (1, '143c2a')], 4.0, stueck=0.1, fuge=('020a06', 0.9), relief=1.0, tiefe=0.02)
stoff('stamm', [(0, '2c1a10'), (0.5, '4c2e1c'), (1, '6e4a2e')], 2.6, streck=(2, 2, 0.4), stueck=0.2, kante=('a8805a', 0.4), fuge=('0c0604', 0.9), relief=1.0, tiefe=0.02)
KU = dict(stueck=0.12, kante=('ffffff', 0.35), kantenweite=0.006, fuge=('140408', 0.45), relief=0.1, tiefe=0.003)
for nm, a_, b_, c_, d_ in (('k_rot', '7c0c18', 'b81c28', 'e04838', '3a0410'), ('k_gold', 'a4681a', 'dc9e34', 'ffd878', '5a300a'), ('k_blau', '14307c', '2c5cc0', '6a9cf0', '08143c'), ('k_lila', '46187c', '7a3cc0', 'b888f0', '1c0838'), ('k_eis', '6aa8cc', 'a8d8f0', 'eafaff', '2a5a78')): stoff(nm, [(0, a_), (0.5, b_), (1, c_)], 3.0, glanz=('fff4e8', 0.55, d_), **KU)
stoff('schleife', [(0, '8a1420'), (0.5, 'b8242e'), (1, 'dc4a48')], 3.0, stueck=0.08, kante=('ffb0a0', 0.5), kantenweite=0.006, fuge=('2c0408', 0.8), relief=0.4, tiefe=0.008)
stoff('wachs', [(0, 'e8d4ac'), (1, 'fff6e0')], 3.0, stueck=0.05, kante=('ffffff', 0.4), fuge=('8a6a3a', 0.6), relief=0.2, tiefe=0.004, glut=('6a4a1c', 'a8803c'))
stoff('flamme', [(0, 'ffc040'), (1, 'fff4b0')], 2.0, stueck=0, kante=('ffffff', 0), fuge=('ffffff', 0), relief=0, tiefe=0, glut=('ffb030', 'fff0b0'))
stoff('sternlicht', [(0, 'ffd45a'), (1, 'fff2b0')], 3.0, stueck=0.1, kante=('ffffff', 0.6), kantenweite=0.01, fuge=('6a4210', 0.5), relief=0.2, tiefe=0.004, glut=('d08a18', 'ffd870'))
stoff('zuckerrot', [(0, 'b81820'), (1, 'e84040')], 3.0, stueck=0.05, kante=('ffc0b8', 0.5), fuge=('400408', 0.6), relief=0.15, tiefe=0.004); stoff('zuckerweiss', [(0, 'f0e4dc'), (1, 'ffffff')], 3.0, stueck=0.05, kante=('ffffff', 0.4), fuge=('9a7a70', 0.5), relief=0.15, tiefe=0.004)
PP = dict(stueck=0.06, kante=('ffffff', 0.35), kantenweite=0.005, fuge=('0c0608', 0.7), relief=0.25, tiefe=0.006)
stoff('pap_rot', [(0, '8c1822'), (0.5, 'b42c30'), (1, 'd45448')], 2.0, **PP); stoff('pap_blau', [(0, '1c2e66'), (0.5, '304c96'), (1, '5478c4')], 2.0, **PP); stoff('pap_gruen', [(0, '1c4c38'), (0.5, '2f6e4e'), (1, '569a70')], 2.0, **PP); stoff('pap_creme', [(0, 'c8b088'), (0.5, 'e6d2a8'), (1, 'faecc8')], 2.0, **PP); stoff('pap_lila', [(0, '3e2264'), (0.5, '603a92'), (1, '8c64c0')], 2.0, **PP)
WO = dict(stueck=0.05, koerner=0.9, kante=('ffffff', 0.25), kantenweite=0.012, fuge=('1a1410', 0.8), fugenweite=0.4, relief=1.0, tiefe=0.010)
stoff('wolle_t', [(0, 'a8a29a'), (0.5, 'ccc6be'), (1, 'ece8e2')], 6.0, streck=(1, 1, 3), **WO); stoff('pelz', [(0, 'd4d0d4'), (0.5, 'f0ecee'), (1, 'ffffff')], 5.0, **WO); stoff('muetze', [(0, '8a1620'), (0.5, 'b4262c'), (1, 'd84c44')], 4.0, **WO)
stoff('mauer', [(0, '5c6484'), (0.5, '8890b0'), (1, 'b8c0dc')], 6.0, stueck=0.2, kante=('f0f4ff', 0.6), kantenweite=0.003, fuge=('141830', 0.8), relief=0.4, tiefe=0.004); stoff('dach', [(0, '26305e'), (0.5, '3c4c90'), (1, '6478c0')], 6.0, stueck=0.2, kante=('c0d0ff', 0.6), kantenweite=0.003, fuge=('080c20', 0.8), relief=0.4, tiefe=0.004, belag=('d8e6f6', 'ffffff', 0.35, 0.4)); stoff('schnee', [(0, 'c8dcf0'), (1, 'ffffff')], 4.0, stueck=0.0, kante=('ffffff', 0.3), fuge=('6a8ab0', 0.6), relief=0.4, tiefe=0.006)
stoff('fensterlicht', [(0, 'ffc050'), (1, 'fff0a8')], 2.0, stueck=0, kante=('ffffff', 0), fuge=('ffffff', 0), relief=0, tiefe=0, glut=('ffa830', 'ffe898'))
SCHARF.update(flamme=0.3, k_rot=1.2, k_gold=1.2, k_blau=1.2, k_lila=1.2, k_eis=1.2)
r_ = random.Random(24)
def ausrichten(p, t, oben=(0, 0, 1)):   # Lage: örtliches z entlang t
    z = V(t).normalized(); x = V(oben).cross(z); x = x.normalized() if x.length > 1e-4 else V((1, 0, 0)); y = z.cross(x); m = M.Identity(4); [m.__setitem__(i, (x[i], y[i], z[i], V(p)[i])) for i in range(3)]; return m
def stern(a, L, r0, r1, d, mat, n=5):   # erhabener Stern in der x/z-Ebene
    b = bmesh.new(); R = [b.verts.new((r * math.sin(tau * i / (2 * n)), 0, r * math.cos(tau * i / (2 * n)))) for i, r in ((i, r0 if i % 2 == 0 else r1) for i in range(2 * n))]; v, h = b.verts.new((0, -d, 0)), b.verts.new((0, d, 0)); k = 2 * n; [(b.faces.new((R[i], R[(i + 1) % k], v)), b.faces.new((R[(i + 1) % k], R[i], h))) for i in range(k)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); a.nimm(b, mat, L, None, False)
def wedel(a, L, lang, breit, n, mat, haeng=0.18, zu=None, reif=2):   # Tannenwedel: gezahntes Blatt mit Grat, x nach außen, hängt durch und hebt die Spitze; die äußersten Nadeln sind bereift
    a.bn += 1; a.blatt = a.bn; H = lambda s: lang * (-haeng * s * (2 - s) * 0.9 + 0.16 * s ** 4); w = lambda s: breit * math.sin(pi * min(1.0, 0.16 + 0.84 * s)) ** 0.75 * 1.32 * (1 - s) ** 0.42 if s < 1 else 0; zu = a.r.random() if zu is None else zu
    for von, bis, m_ in ((0, n - reif, mat), (n - reif, n, 'reif')):
        if bis <= von: continue
        b = bmesh.new(); G = {i: b.verts.new((lang * i / n, 0, H(i / n))) for i in range(von, bis + 1)}
        for s_ in (-1, 1):
            K = {i: b.verts.new((lang * i / n, s_ * max(0.004, 0.46 * w(i / n)), H(i / n) - 0.18 * w(i / n))) if i < n else G[n] for i in range(von, bis + 1)}
            for i in range(von, bis):
                q = (i + 0.30) / n; Z = b.verts.new((lang * min(1.0, q + 0.70 / n) + 0.16 * w(q), s_ * w(q), H(q) - 0.45 * w(q) - 0.006))
                for f in ((G[i], K[i], Z), (G[i], Z, K[i + 1]), (G[i], K[i + 1], G[i + 1])):
                    if len(set(f)) == 3: b.faces.new(f if s_ < 0 else f[::-1])
        a.nimm(b, m_, L, zu)
    a.blatt = -1
def ast(a, w, z, lang, breit, mat='tanne', haeng=0.24, n=6, neben=True, neig=0.0):   # Ast: Hauptwedel und zwei Seitenwedel; gibt die Spitze zurück
    kipp = neig + a.r.gauss(0, 0.05); L = T(0, 0, z, w, a.r.gauss(0, 0.10), kipp); z_ = a.r.random(); wedel(a, L, lang, breit, n, mat, haeng, z_)
    if neben:
        for s in (-1, 1): p = lang * a.r.uniform(0.26, 0.36); wedel(a, L @ T(p, 0, -haeng * p * 1.5, s * a.r.uniform(0.42, 0.60), 0, 0.10), lang * a.r.uniform(0.52, 0.62), breit * 0.80, max(3, n - 2), mat, haeng * 0.7, z_)
    return L @ V((lang * 0.93, 0, lang * (-haeng * 0.9 + 0.12)))
def kugel(a, p, r, mat, n=10):   # Christbaumkugel, hängt mit dem Aufhänger an p
    x, y, z = p; a.dreh([(0, -r), (r * 0.52, -r * 0.85), (r * 0.88, -r * 0.47), (r, 0), (r * 0.88, r * 0.47), (r * 0.52, r * 0.85), (0, r)], mat, n, T(x, y, z - r * 1.35)); a.dreh([(r * 0.30, r * 0.88), (r * 0.28, r * 1.16), (0, r * 1.22)], 'k_gold', 6, T(x, y, z - r * 1.35))
def flaeschchen(a, p, mat, s=1.0):   # Zaubertrank am Baum
    x, y, z = p; L = T(x, y, z - 0.115 * s, 0, 0, 0, s); a.dreh([(0, 0), (0.030, 0.004), (0.036, 0.024), (0.026, 0.048), (0.012, 0.060), (0.012, 0.082), (0.017, 0.088)], mat, 8, L); a.dreh([(0.013, 0.086), (0.011, 0.106), (0, 0.108)], 'eiche', 6, L)
def zuckerstange(a, p, L=T(), s=1.0):
    x, y, z = p; P = [V((0, 0, -0.13)), V((0, 0, -0.10)), V((0, 0, -0.07)), V((0, 0, -0.04)), V((0, 0, -0.01)), V((0.008, 0, 0.018)), V((0.028, 0, 0.034)), V((0.050, 0, 0.026)), V((0.058, 0, 0.002))]
    for i in range(len(P) - 1): a.rohr([T(x, y, z) @ L @ (P[i] * s), T(x, y, z) @ L @ (P[i + 1] * s)], 0.0095 * s, 'zuckerrot' if i % 2 else 'zuckerweiss', 6, spitz=False)
def schleife(a, L, s=1.0, mat='schleife', baender=True):   # Schleife, Schauseite -y
    for q in (-1, 1): a.rohr([L @ (V(p) * s) for p in kurve([(0, 0, 0), (q * 0.055, -0.022, 0.050), (q * 0.125, -0.016, 0.048), (q * 0.140, -0.012, -0.004), (q * 0.095, -0.020, -0.034), (0, -0.004, 0)], 3)], [0.012 * s] + [0.026 * s] * 14 + [0.012 * s], mat, 5, spitz=False, flach=0.30)
    if baender:
        for q in (-1, 1): a.rohr([L @ (V(p) * s) for p in kurve([(0, 0, -0.01), (q * 0.040, -0.016, -0.075), (q * 0.052, -0.006, -0.150), (q * 0.078, -0.012, -0.215)], 3)], [0.012 * s, 0.022 * s, 0.024 * s, 0.026 * s], mat, 5, spitz=False, flach=0.22)
    a.dreh([(0, -0.024 * s), (0.022 * s, -0.012 * s), (0.026 * s, 0), (0.022 * s, 0.012 * s), (0, 0.024 * s)], mat, 8, L @ T(0, -0.014 * s, 0, 0, pi / 2))

# ================================================================ Der Baum: 3,5 m bis zur Spitze, darauf kommt der Stern
LICHT = []; Z0, Z1 = 0.92, 3.42; RA = lambda z: 1.10 * max(0, 1 - (z - Z0) / (Z1 - Z0)) ** 0.90 + 0.10
a = Bau('WI_Baum', 5, extras={'licht': LICHT}); a.dreh([(0.40, 0), (0.42, 0.03), (0.34, 0.08), (0.30, 0.22), (0.33, 0.30), (0.31, 0.33), (0.0, 0.33)], 'eiche', 14); [a.dreh([(r - 0.012, z - 0.016), (r + 0.008, z), (r - 0.012, z + 0.016)], 'gold', 14) for r, z in ((0.345, 0.10), (0.338, 0.285))]
a.dreh([(0.095, 0.30), (0.075, 0.6), (0.06, 1.6), (0.03, 2.9), (0.012, 3.44)], 'stamm', 9, rau=0.006); a.dreh([(0.0, 0.60), (0.46, 0.56), (0.33, 1.3), (0.17, 2.3), (0.03, 3.15)], 'innen', 10, rau=0.03)
SP = []; ETAGEN = 18
for e in range(ETAGEN):
    f = e / (ETAGEN - 1); z = Z0 + (Z1 - 0.12 - Z0) * f ** 0.94; R = RA(z); n = round(5.2 + 6.0 * R / 1.2); w0 = a.r.random() * tau
    for i in range(n): SP.append((ast(a, w0 + tau * (i + a.r.uniform(-0.16, 0.16)) / n, z + a.r.uniform(-0.05, 0.05), R * a.r.uniform(1.00, 1.14), 0.066 + 0.090 * R, 'tanne' if (i + e) % 3 else 'tanne_g', 0.14, 7 if R > 0.55 else 6 if R > 0.3 else 5, R > 0.22, 0.42 + 0.22 * f), e))
for i in range(5): wedel(a, T(0, 0, 3.30, tau * i / 5, 0, -1.05), 0.26, 0.055, 4, 'tanne_g', 0.05)
r_.shuffle(SP); K_ = ['k_rot', 'k_gold', 'k_blau', 'k_rot', 'k_lila', 'k_gold', 'k_eis']; n = 0
def frei(p, d): return all((V(p) - q).length > d for q in BELEGT)
BELEGT = []
for p, e in SP:   # Schmuck an die Astspitzen, mit Abstand
    if not frei(p, 0.20) or e > ETAGEN - 2: continue
    BELEGT.append(V(p)); k = n % 8; n += 1; q = V((p.x * 0.97, p.y * 0.97, p.z - 0.01))
    if k in (0, 2, 4): # Kerze auf dem Ast
        L = T(p.x * 0.93, p.y * 0.93, p.z + 0.012); a.dreh([(0, -0.012), (0.026, -0.004), (0.030, 0.008), (0.014, 0.010)], 'gold', 7, L); a.dreh([(0.011, 0.006), (0.010, 0.082), (0, 0.086)], 'wachs', 6, L); a.dreh([(0, 0.088), (0.0095, 0.102), (0.0065, 0.118), (0, 0.138)], 'flamme', 5, L); LICHT.append([round(p.x * 0.93, 3), round(p.y * 0.93, 3), round(p.z + 0.122, 3)])
    elif k == 5: flaeschchen(a, q, K_[n % 7], 1.15)
    elif k == 7: stern(a, T(q.x, q.y, q.z - 0.075, math.atan2(q.y, q.x) + pi / 2), 0.072, 0.030, 0.018, 'k_gold')
    else: kugel(a, q, r_.uniform(0.042, 0.060) * (1.12 - 0.03 * e), K_[(n * 3) % 7])
for i in range(7): f = (i + 0.5) / 7; z = 1.02 + 1.9 * f; w = 2.4 * i + 0.4; zuckerstange(a, (RA(z) * 0.90 * math.cos(w), RA(z) * 0.90 * math.sin(w), z - 0.36 * RA(z)), T(0, 0, 0, w), 1.25)
def spirale(t, aus=1.0): z = 1.00 + 2.25 * t; w = tau * 4.6 * t ** 0.86; q = (RA(z) * (0.80 + 0.030 * math.cos(w * 7)) + 0.01) * aus; return V((q * math.cos(w), q * math.sin(w), z - 0.42 * RA(z) + 0.02 - 0.025 * math.cos(w * 7)))
BD = [spirale(i / 150) for i in range(151)]; a.rohr(BD, [0.026] * 151, 'schleife', 4, spitz=False, flach=0.22)
[a.dreh([(0, -0.017), (0.015, -0.007), (0.015, 0.007), (0, 0.017)], 'k_gold', 6, T(*(spirale((i + 0.5) / 74, 1.05) + V((0, 0, -0.03))))) for i in range(74)]
# Decke um den Fuß
b = bmesh.new(); Q = []; n = 40
for j, (r, z) in enumerate(((0.30, 0.34), (0.52, 0.17), (0.74, 0.055), (0.92, 0.018), (0.98, 0.006))): Q.append([b.verts.new(((r + (0.030 * j / 4) * math.cos(9 * tau * i / n)) * math.cos(tau * i / n), (r + (0.030 * j / 4) * math.cos(9 * tau * i / n)) * math.sin(tau * i / n), z + 0.020 * (0 < j < 4) * math.cos(9 * tau * i / n) + 0.004)) for i in range(n)])
[b.faces.new((Q[j + 1][i], Q[j + 1][(i + 1) % n], Q[j][(i + 1) % n], Q[j][i])) for j in range(4) for i in range(n)]; a.nimm(b, 'schleife', None); a.rohr([V((v.x, v.y, 0.022)) for v in [V(((0.985 + 0.030 * math.cos(9 * tau * i / n)) * math.cos(tau * i / n), (0.985 + 0.030 * math.cos(9 * tau * i / n)) * math.sin(tau * i / n), 0)) for i in range(n + 1)]], 0.022, 'pelz', 5, spitz=False)
# ---- Stern für die Spitze: Ursprung an der Hülse, dreht sich im Spiel
a = Bau('WI_Baumstern', 6, haengt=3.46); a.dreh([(0.030, -0.09), (0.034, 0.0), (0.020, 0.04), (0.012, 0.06)], 'gold', 8); stern(a, T(0, 0, 0.21), 0.185, 0.078, 0.060, 'sternlicht'); stern(a, T(0, 0, 0.21, pi / 2), 0.130, 0.056, 0.044, 'sternlicht')
for i in range(8): w = tau * i / 8 + pi / 8; stern(a, T(0.150 * math.sin(w), 0, 0.21 + 0.150 * math.cos(w), 0, 0, w), 0.034, 0.010, 0.008, 'gold', 4)

# ================================================================ Girlande zwischen zwei Pfosten der Empore: 2,6 m breit, Ursprung an der Aufhängung links und rechts bei x = ±1,3, z = 0
GL = []; a = Bau('WI_Girlande', 7, haengt=5.9, extras={'licht': GL}); gb = lambda t: V((-1.30 + 2.60 * t, -0.02, -0.40 * (1 - (2 * t - 1) ** 2) ** 0.92))
a.rohr([gb(i / 24) for i in range(25)], 0.026, 'tanne', 5, spitz=False); N_ = 92
for i in range(N_):
    t_ = (i + 0.5) / N_; p = gb(t_); d = (gb(min(1, t_ + 0.02)) - gb(max(0, t_ - 0.02))).normalized(); s = 1 if t_ > 0.5 else -1; w = (i % 5) * tau / 5 + a.r.uniform(-0.4, 0.4); quer = V((0, -math.cos(w), math.sin(w))); t2 = (d * s * 0.75 + quer * 0.85).normalized(); x = t2; z_ = (V((0, 0, 1)) - x * x.z).normalized(); y = z_.cross(x); L = M.Identity(4); [L.__setitem__(k, (x[k], y[k], z_[k], p[k])) for k in range(3)]
    wedel(a, L, a.r.uniform(0.15, 0.21), 0.040, 3, 'tanne' if i % 3 else 'tanne_g', 0.10, None, 1)
for i in range(7): t_ = (i + 0.5) / 7; p = gb(t_); q = p + V((0, -0.085, -0.035)); a.dreh([(0, -0.030), (0.016, -0.018), (0.019, 0.0), (0.010, 0.022), (0, 0.026)], 'flamme', 6, T(*q)); a.dreh([(0.011, 0.020), (0.010, 0.040), (0, 0.044)], 'gold', 6, T(*q)); GL.append([round(q.x, 3), round(q.y, 3), round(q.z, 3)])
for i, m_ in enumerate(('k_rot', 'k_gold', 'k_blau', 'k_gold', 'k_rot', 'k_lila')): t_ = (i + 1) / 7; p = gb(t_); kugel(a, (p.x, p.y - 0.060, p.z - 0.05), 0.034 if i % 2 else 0.044, m_, 8)
schleife(a, T(-1.30, -0.11, 0.02), 1.3)

# ================================================================ Türkranz: Durchmesser 0,6 m, Ursprung in der Mitte, hinten bei y = 0
KL = []; a = Bau('WI_Kranz', 8, haengt=1.6, extras={'licht': KL}); a.dreh([(0.205, -0.03), (0.235, -0.04), (0.258, -0.02), (0.235, 0.0)], 'innen', 20, T(0, 0, 0, 0, pi / 2))
for i in range(60):
    w = tau * i / 60; o = (i % 3 - 1); p = V((0.232 * math.sin(w), -0.040 - 0.018 * (o == 0), 0.232 * math.cos(w))); tang = V((math.cos(w), 0, -math.sin(w))); rad = V((math.sin(w), 0, math.cos(w))); x = (tang * 0.85 + rad * o * 0.62 + V((0, -0.30, 0))).normalized(); z_ = V((0, -1, 0)); z_ = (z_ - x * z_.dot(x)).normalized(); y = z_.cross(x); L = M.Identity(4); [L.__setitem__(k, (x[k], y[k], z_[k], p[k])) for k in range(3)]; wedel(a, L, a.r.uniform(0.13, 0.17), 0.036, 3, 'tanne' if i % 3 else 'tanne_g', 0.10, None, 1)
for i, m_ in enumerate(('k_rot', 'k_gold', 'k_eis', 'k_gold', 'k_rot', 'k_gold')): w = tau * (i + 1) / 7 + pi; a.dreh([(0, -0.030), (0.022, -0.020), (0.030, 0), (0.022, 0.020), (0, 0.030)], m_, 8, T(0.235 * math.sin(w), -0.085, 0.235 * math.cos(w)))
schleife(a, T(0, -0.085, -0.235), 1.05)

# ================================================================ Strümpfe am Kamin: Ursprung am Haken, hängt nach unten, 0,45 m lang
a = Bau('WI_Strumpf_T', 9, haengt=1.7); a.rohr(kurve([(0, -0.050, -0.045), (0, -0.050, -0.16), (0.004, -0.050, -0.27), (0.030, -0.050, -0.345), (0.095, -0.050, -0.385), (0.165, -0.050, -0.375), (0.195, -0.050, -0.36)], 3), [0.080, 0.078, 0.076, 0.082, 0.074, 0.062, 0.030], 'wolle_t', 12, flach=0.62)
a = Bau('WI_Strumpf', 10, haengt=1.7); a.dreh([(0.0, -0.055), (0.088, -0.055), (0.098, -0.035), (0.098, 0.005), (0.086, 0.020), (0.060, 0.012), (0.0, 0.006)], 'pelz', 14, T(0, -0.050, -0.02), rau=0.004, streck=0.68); a.rohr(kurve([(-0.070, -0.02, -0.03), (-0.078, 0.0, 0.030), (-0.062, 0.02, 0.040), (-0.058, 0.0, -0.01)], 3), 0.006, 'gold', 5); zuckerstange(a, (0.030, -0.045, 0.075), T(0, 0, 0, 0.3, 0, 0.16), 1.3); stern(a, T(-0.015, -0.055, 0.050, 0.2, 0, -0.2), 0.062, 0.026, 0.014, 'k_gold')
kugel(a, (0.045, -0.105, 0.028), 0.022, 'k_rot', 7); stern(a, T(0.0, -0.101, -0.17), 0.040, 0.017, 0.012, 'k_gold')
a.rohr(kurve([(0.128, -0.050, -0.381), (0.165, -0.050, -0.375), (0.202, -0.050, -0.358)], 3), [0.071, 0.066, 0.034], 'pelz', 12, flach=0.64, spitz=False); a.dreh([(0, -0.075), (0.052, -0.058), (0.078, -0.010), (0.070, 0.036), (0, 0.040)], 'pelz', 12, T(0.004, -0.050, -0.330, 0, 0, 0.6), streck=0.70)

# ================================================================ Geschenke
def band(a, bx, by, h, br=0.045, mat='k_gold', dz=0.006): a.quader((br, by + 0.008, h + dz), mat, T(0, 0, 0), fase=0.003); a.quader((bx + 0.008, br, h + dz), mat, T(0, 0, 0), fase=0.003)
def knoten(a, z, s, mat, dreh=0.0):   # liegende Schleife auf dem Deckel
    for i in range(4): w = dreh + tau * i / 4 + pi / 4; a.rohr([V((math.cos(w) * r, math.sin(w) * r, z + h)) * 1 for r, h in ((0.0, 0.004), (0.055 * s, 0.050 * s), (0.110 * s, 0.045 * s), (0.105 * s, 0.012 * s), (0.02 * s, 0.006))], [0.012 * s, 0.024 * s, 0.026 * s, 0.024 * s, 0.012 * s], mat, 5, spitz=False, flach=0.30)
    a.dreh([(0, 0), (0.024 * s, 0.008), (0.024 * s, 0.030 * s), (0, 0.040 * s)], mat, 8, T(0, 0, z))
a = Bau('WI_Geschenk_A', 11); a.quader((0.44, 0.36, 0.27), 'pap_rot', T(0, 0, 0), fase=0.012); band(a, 0.44, 0.36, 0.27); knoten(a, 0.275, 1.25, 'k_gold')
for i in range(12): s = 1 if i < 6 else -1; k = i % 6; stern(a, T((-0.165, -0.10, 0.10, 0.165, -0.13, 0.13)[k], -s * 0.181, (0.20, 0.07, 0.19, 0.08, 0.13, 0.135)[k], 0 if s > 0 else pi), 0.026, 0.011, 0.004, 'k_gold')
a = Bau('WI_Geschenk_B', 12); a.quader((0.26, 0.26, 0.40), 'pap_gruen', T(0, 0, 0), fase=0.012); band(a, 0.26, 0.26, 0.40, 0.036, 'schleife'); knoten(a, 0.405, 1.05, 'schleife', 0.3); a.quader((0.30, 0.22, 0.13), 'pap_creme', T(0.30, -0.05, 0, 0.35), fase=0.010); a.lage = T(0.30, -0.05, 0, 0.35); band(a, 0.30, 0.22, 0.13, 0.030, 'k_blau'); knoten(a, 0.134, 0.8, 'k_blau'); a.lage = M.Identity(4)
a = Bau('WI_Geschenk_C', 13); a.dreh([(0, 0), (0.200, 0.0), (0.205, 0.012), (0.205, 0.22), (0.0, 0.225)], 'pap_blau', 22); a.dreh([(0.216, 0.165), (0.222, 0.172), (0.222, 0.245), (0.212, 0.258), (0.0, 0.262)], 'pap_lila', 22); a.dreh([(0.224, 0.176), (0.230, 0.186), (0.224, 0.196)], 'k_gold', 22); knoten(a, 0.262, 1.15, 'k_eis', 0.2)
for i in range(9): w = tau * i / 9; stern(a, T(0.2065 * math.sin(w), -0.2065 * math.cos(w), 0.085 + 0.035 * (i % 2), w), 0.030, 0.012, 0.004, 'k_eis', 6)
# Unverkennbar ein eingepackter Besen
a = Bau('WI_Geschenk_Besen', 14); a.lage = T(0, 0, 0.0, 0, 0, 0); a.rohr([V((0, 0.0, 0.42)), V((0, 0, 0.9)), V((0, 0, 1.52)), V((0, 0, 1.56))], [0.030, 0.026, 0.028, 0.012], 'pap_lila', 8, spitz=False, rau=0.004); a.dreh([(0.0, 0.0), (0.135, 0.01), (0.150, 0.10), (0.120, 0.28), (0.060, 0.40), (0.030, 0.46)], 'pap_lila', 12, rau=0.012)
for z, r in ((0.425, 0.058), (0.96, 0.036), (1.40, 0.036)): a.dreh([(r - 0.012, z - 0.018), (r, z), (r - 0.012, z + 0.018)], 'k_gold', 10)
schleife(a, T(0, -0.058, 0.43), 1.0, 'k_gold')
# Das Päckchen des Tages: Kiste und Deckel getrennt
a = Bau('WI_Paket', 15); a.quader((0.30, 0.30, 0.20), 'pap_blau', T(0, 0, 0), fase=0.010); a.quader((0.27, 0.27, 0.004), 'dunkel', T(0, 0, 0.198), fase=0.0); band(a, 0.30, 0.30, 0.196, 0.040, 'k_gold')
for i in range(4):
    for x, z in ((-0.095, 0.055), (0.090, 0.125)): stern(a, T(0, 0, 0, i * pi / 2) @ T(x, -0.151, z), 0.030, 0.012, 0.004, 'k_eis', 6)
a = Bau('WI_Paketdeckel', 16, haengt=1.6); a.quader((0.325, 0.325, 0.060), 'pap_blau', T(0, 0, 0), fase=0.010); band(a, 0.325, 0.325, 0.060, 0.040, 'k_gold'); knoten(a, 0.064, 1.30, 'k_gold')

# ================================================================ Schneekugel: das Schloss in klein. Die Glaskugel (Halbmesser 0,115 um z = 0,165) setzt das Spiel
a = Bau('WI_Schneekugel', 17, dichte=2.0); a.dreh([(0.0, 0), (0.115, 0.0), (0.120, 0.012), (0.105, 0.026), (0.092, 0.040), (0.098, 0.056), (0.090, 0.068), (0.078, 0.072)], 'eiche', 20); [a.dreh([(r - 0.004, z - 0.005), (r + 0.003, z), (r - 0.004, z + 0.005)], 'gold', 20) for r, z in ((0.1185, 0.014), (0.0985, 0.056))]; stern(a, T(0, -0.098, 0.036), 0.017, 0.007, 0.005, 'k_gold')
a.dreh([(0.0, 0.112), (0.040, 0.106), (0.074, 0.092), (0.086, 0.078), (0.080, 0.068)], 'schnee', 18, rau=0.002)
def turm(x, y, r, h, d, z=0.094): a.dreh([(r, 0), (r, h), (r * 1.18, h + 0.004), (r * 1.18, h + 0.012), (r, h + 0.012)], 'mauer', 9, T(x, y, z)); a.dreh([(r * 1.32, h + 0.010), (r * 0.62, h + d * 0.55), (0, h + d)], 'dach', 9, T(x, y, z)); a.quader((0.006, 0.004, 0.010), 'fensterlicht', T(x, y - r - 0.0004, z + h * 0.62), fase=0)
turm(0, 0.006, 0.024, 0.056, 0.052); turm(-0.032, 0.0, 0.012, 0.040, 0.034); turm(0.033, 0.002, 0.013, 0.048, 0.036); turm(0.016, 0.028, 0.010, 0.066, 0.030); turm(-0.018, 0.026, 0.011, 0.056, 0.032); a.quader((0.066, 0.020, 0.030), 'mauer', T(0, 0.0, 0.094), fase=0.001); a.quader((0.012, 0.006, 0.017), 'fensterlicht', T(0, -0.0205, 0.097), fase=0.001)
for x, y, s in ((-0.052, -0.022, 1.0), (0.054, -0.018, 0.9), (-0.030, -0.048, 0.7), (0.034, -0.044, 0.8), (0.058, 0.020, 0.8), (-0.054, 0.018, 0.9)): [a.dreh([(0.012 * s * k, z * s), (0, z * s + 0.017 * s)], 'tanne_g', 6, T(x, y, 0.088)) for k, z in ((1.0, 0.004), (0.8, 0.013), (0.55, 0.022))]

# ================================================================ Bäumchen im Topf für die Schlafzimmer und Läden: 0,62 m
BL = []; a = Bau('WI_Baeumchen', 18, extras={'licht': BL}); a.dreh([(0, 0), (0.070, 0.0), (0.082, 0.010), (0.096, 0.095), (0.102, 0.100), (0.100, 0.118), (0.086, 0.116), (0.0, 0.108)], 'samt', 14); a.dreh([(0.092, 0.060), (0.097, 0.068), (0.092, 0.076)], 'k_gold', 14); a.dreh([(0.018, 0.10), (0.010, 0.55)], 'stamm', 6); a.dreh([(0.0, 0.18), (0.070, 0.175), (0.040, 0.36), (0.006, 0.53)], 'innen', 9)
SB = []
for e in range(7):
    f = e / 6; z = 0.255 + 0.275 * f; R = 0.195 * (1 - f) ** 0.9 + 0.035; n = 10 - e; w0 = a.r.random() * tau
    for i in range(n): SB.append(ast(a, w0 + tau * i / n, z, R * a.r.uniform(0.94, 1.06), 0.026 + 0.13 * R, 'tanne' if (i + e) % 3 else 'tanne_g', 0.12, 4, False, 0.40 + 0.2 * f))
[wedel(a, T(0, 0, 0.52, tau * i / 4, 0, -1.0), 0.075, 0.018, 3, 'tanne_g', 0.05) for i in range(4)]
for i, p in enumerate(SB):
    if i % 3 == 0: kugel(a, (p.x, p.y, p.z), 0.0155, K_[i // 3 % 7], 7)
    elif i % 3 == 1: a.dreh([(0, -0.010), (0.008, 0), (0, 0.012)], 'flamme', 5, T(p.x * 0.95, p.y * 0.95, p.z + 0.012)); BL.append([round(p.x * 0.95, 3), round(p.y * 0.95, 3), round(p.z + 0.012, 3)])
stern(a, T(0, 0, 0.612), 0.046, 0.019, 0.014, 'sternlicht'); a.dreh([(0.006, 0.54), (0.005, 0.59)], 'gold', 6)

# ================================================================ Mütze: Ursprung in der Mitte des Pelzrands, innen 0,20 weit; Zipfel fällt nach +x
a = Bau('WI_Muetze', 19, haengt=1.2); a.dreh([(0.150, -0.045), (0.205, -0.050), (0.226, 0.0), (0.205, 0.050), (0.160, 0.052)], 'pelz', 18, rau=0.008); a.rohr(kurve([(0, 0, 0.02), (0.006, 0, 0.15), (0.050, 0, 0.27), (0.145, 0.0, 0.325), (0.245, 0, 0.270), (0.290, 0, 0.165)], 3), [0.195, 0.180, 0.140, 0.095, 0.060, 0.034], 'muetze', 14, spitz=False); a.dreh([(0, -0.062), (0.046, -0.042), (0.064, 0), (0.046, 0.042), (0, 0.062)], 'pelz', 10, T(0.298, 0, 0.125), rau=0.006)
print('Lichter: Baum', len(LICHT), 'Girlande', len(GL), 'Baeumchen', len(BL))
if __name__ == '__main__': fertig('WI', 'wi', 2048)
