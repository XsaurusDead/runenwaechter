# Stoffe und Formen für die Fundstücke des Frostschlosses (firn.py). Setzt auf die Stoffe der Mine auf (tools/grubenwerk/grubenstoffe.py).
import sys, os; sys.path.insert(0, os.environ.get('GRUBE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'grubenwerk'))
from grubenstoffe import *
ANFANG = lambda n, saat, **k: Bau('FN_' + n, saat, **k)

# ---- Bilder
def strickbild(c0, c1, n=256):   # glatt rechts gestrickt: zwei Maschen breit, zwei hoch
    y, x = np.mgrid[0:n, 0:n] / n; X, Y = (x * 2) % 1, (y * 2) % 1; d = np.abs(X - 0.5); q = ((Y + d * 0.9) % 1); m = np.sin(pi * np.clip(q, 0, 1)) ** 0.7 * np.sin(pi * np.clip(d * 2, 0.02, 0.98)) ** 0.6; f = 0.5 + 0.5 * np.sin((q * 5 + d * 9) * tau); t = np.clip(m * 0.9 + 0.12 * f, 0, 1); return rampe_([(0, c0), (0.35, c0), (1, c1)], t), m
def schuppenbild(L, bauch, n=512, k=14):   # Fischhaut: u längs, v vom Bauch zum Rücken
    y, x = np.mgrid[0:n, 0:n] / n; v = 1 - y; Y = y * k; r = np.floor(Y); X = x * k * 1.6 + 0.5 * (r % 2); dx, dy = (X % 1) - 0.5, (Y % 1); s = np.clip(1.15 - np.hypot(dx * 1.7, dy), 0, 1); t = np.clip(v + 0.5 * (s - 0.5), 0, 1); F = rampe_(L, t); b = glatt01((0.40 - v) / 0.18)[..., None]; F = F * (1 - b) + farb(bauch) * (0.88 + 0.12 * s[..., None]) * b; return np.clip(F, 0, 1), 0.5 * s
def nadelbild(n=512, h=512):   # Tannenzweig: v vom Ast zur Spitze, u quer; Nadeln schräg nach außen
    y, x = np.mgrid[0:h, 0:n]; v, u = 1 - y / h, x / n; d = np.abs(u - 0.5) * 2; s = 0.5 + 0.5 * np.cos(tau * (v * 40 - d * 9.0 + 0.15 * (rausch2(h, n, 9, 9, 2) - 0.5) * 6)); w = rausch2(h, n, 5, 5, 4); t = np.clip(0.18 + 0.22 * s * (0.4 + 1.2 * rausch2(h, n, 7, 14, 6)) + 0.26 * d + 0.50 * (w - 0.5) + 0.16 * v, 0, 1); F = rampe_([(0, '082c2c'), (0.35, '145048'), (0.65, '2c8468'), (0.88, '70bc94'), (1, 'c8f0dc')], t); a = glatt01((0.07 - d) / 0.05)[..., None]; return F * (1 - a) + farb('5c4434') * a, 0.8 * s
def geschenkbild(grund, zier, art, n=256):   # Geschenkpapier: Punkte, Sterne oder Streifen
    y, x = np.mgrid[0:n, 0:n] / n; F = np.ones((n, n, 3)) * farb(grund) * (0.92 + 0.14 * rausch2(n, n, 5, 5, 3)[..., None]); m = np.zeros((n, n))
    for cx, cy in ((0.25, 0.25), (0.75, 0.75)):
        dx, dy = x - cx, y - cy; r, w = np.hypot(dx, dy), np.arctan2(dy, dx); m = np.maximum(m, glatt01((0.13 - r) / 0.015) if art == 0 else glatt01((0.11 + 0.055 * np.cos(w * 5) - r) / 0.015) if art == 1 else 0 * r)
    if art == 2: m = glatt01((np.abs(((x + y) * 3) % 1 - 0.5) - 0.26) / 0.03)
    return np.clip(F * (1 - m[..., None]) + farb(zier) * m[..., None], 0, 1), 0.2 * m

# ---- Stoffe
SN = dict(koerner=0.35, kante=('ffffff', 0.5), kantenweite=0.03, fuge=('3c64a8', 0.72), fugenweite=0.40, relief=0.55, tiefe=0.04); stoff('schnee', [(0, 'b4cdec'), (0.35, 'd8e8f8'), (0.7, 'f0f7ff'), (1, 'ffffff')], 1.4, stueck=0.0, streck=(1, 1, 1.4), **SN); stoff('firn', [(0, '9cbce0'), (0.35, 'c4daf0'), (0.7, 'e6f2fc'), (1, 'ffffff')], 1.6, stueck=0.20, **{**SN, 'fuge': ('2c5498', 0.82), 'fugenweite': 0.20, 'kantenweite': 0.022, 'relief': 0.8})
stoff('eisst', [(0, '6c8cb4'), (0.4, '98b8d8'), (0.75, 'c0d8ee'), (1, 'eef8ff')], 1.2, stueck=0.2, kante=('f4fcff', 0.6), kantenweite=0.022, fuge=('24406c', 0.80), fugenweite=0.24, relief=0.9, tiefe=0.03, ader=('5878a4', 0.02, 0.45, 1.3)); stoff('skulptur', [(0, '5ca8dc'), (0.35, '9cd4f4'), (0.7, 'd4f2ff'), (1, 'ffffff')], 1.6, stueck=0.12, streck=(1, 1, 0.6), kante=('ffffff', 0.85), kantenweite=0.014, fuge=('1c5ca4', 0.72), fugenweite=0.16, relief=0.35, tiefe=0.012, ader=('ffffff', 0.02, 0.45, 1.5), glut=('0c2c44', '3c8cb4')); stoff('eisrinde', [(0, '2c78b4'), (0.4, '64b8e4'), (0.75, 'acdff8'), (1, 'f0fcff')], 1.6, streck=(3.0, 3.0, 0.6), stueck=0.12, kante=('ffffff', 0.8), kantenweite=0.018, fuge=('10386c', 0.85), fugenweite=0.28, relief=0.9, tiefe=0.03, ader=('dcf8ff', 0.03, 0.55, 1.3), glut=('08243c', '2c74a0'))
bildg('kr_e', kristallbild('2464a4', '58b4e4', 'b0ebff', 'ffffff', '082844', '48a8dc', 7), kante=('ffffff', 0.7), kantenweite=0.012, fuge=('0c2c5c', 0.55), fugenweite=0.18)
stoff('warm', [(0, 'f0a058'), (0.5, 'ffc884'), (1, 'ffeec8')], 1.6, relief=0.2, kante=('ffffff', 0), fuge=('c05818', 0.35), fugenweite=0.3, glut=('c86c20', 'ffc470')); stoff('birne', [(0, 'ffcc50'), (1, 'fff4c4')], 4.0, relief=0.0, stueck=0.3, kante=('ffffff', 0), fuge=('ffa030', 0.2), glut=('ffa830', 'ffe090'))
stoff('pelz', [(0, '6c4830'), (0.4, '9c7050'), (0.75, 'c89c74'), (1, 'f4dcb8')], 5.0, streck=(4.0, 4.0, 0.5), stueck=0.1, kante=('fff0d4', 0.5), kantenweite=0.02, fuge=('201008', 0.85), fugenweite=0.2, relief=1.6, tiefe=0.03, ader=('4c2c1c', 0.06, 0.5, 2.5)); stoff('pelz_w', [(0, 'a8a4a8'), (0.5, 'dcd8d8'), (1, 'ffffff')], 6.0, streck=(3.0, 3.0, 0.6), kante=('ffffff', 0.5), kantenweite=0.02, fuge=('504858', 0.8), fugenweite=0.12, relief=1.6, tiefe=0.025)
bildstoff('strick_r', strickbild('8c1420', 'f05448'), kante=('ffd0c4', 0.2), fuge=('30040c', 0.8), fugenweite=0.12, relief=0.8); bildstoff('strick_w', strickbild('c0a890', 'fffaf0'), kante=('ffffff', 0.2), fuge=('4c3828', 0.75), fugenweite=0.12, relief=0.8); bildstoff('strick_b', strickbild('1c3c84', '6ca0ec'), kante=('d0e4ff', 0.2), fuge=('081430', 0.8), fugenweite=0.12, relief=0.8)
FI_ = dict(kante=('ffffff', 0.35), kantenweite=0.008, fuge=('081428', 0.7), fugenweite=0.06, relief=0.5); bildstoff('fisch_b', schuppenbild([(0, '8cc8e8'), (0.5, '3c8cc8'), (1, '1c4c94')], 'f4fcff'), **FI_); bildstoff('fisch_o', schuppenbild([(0, 'f8c088'), (0.5, 'ec7c44'), (1, 'a83c28')], 'fff4e0'), **FI_)
stoff('tannen_k', [(0, '062422'), (1, '14483e')], 3.0, relief=1.0, fuge=('020c0c', 0.8), fugenweite=0.3); bildstoff('nadel', nadelbild(), 0.8, kante=('e0ffec', 0.25), kantenweite=0.012, fuge=('041814', 0.80), fugenweite=0.30, relief=0.9)
for n, g, z, q in (('gp_r', 'c42838', 'ffe4a0', 1), ('gp_b', '2c5cc0', 'ffffff', 0), ('gp_g', '1c8c6c', 'ffd860', 2), ('gp_y', 'f0b430', 'c42838', 0), ('gp_l', '7c48c4', 'f8d8ff', 1)): bildstoff(n, geschenkbild(g, z, q), kante=('ffffff', 0.45), kantenweite=0.010, fuge=('100818', 0.7), fugenweite=0.10, relief=0.2)
for n, r in (('kg_r', ('8c0c1c', 'e43040', 'ff9c90')), ('kg_g', ('a86410', 'f4b834', 'fff0a4')), ('kg_b', ('103c94', '3c80e4', 'b4d8ff')), ('kg_l', ('501c94', '9c54e0', 'e4c4ff')), ('kg_w', ('8ca4c4', 'dcecfc', 'ffffff'))): stoff(n, [(0, r[0]), (0.5, r[1]), (1, r[2])], 2.0, stueck=0.1, kante=('ffffff', 0.5), kantenweite=0.008, fuge=('08040c', 0.6), fugenweite=0.06, glanz=('ffffff', 0.75, r[0]), relief=0.05)
stoff('filz', [(0, '141c3c'), (0.5, '28386c'), (1, '5068a4')], 5.0, stueck=0.08, kante=('a8bce8', 0.45), kantenweite=0.012, fuge=('04060c', 0.85), fugenweite=0.15, relief=0.8, tiefe=0.01); stoff('karotte', [(0, 'c4480c'), (0.5, 'f07c20'), (1, 'ffb45c')], 2.5, streck=(5.0, 1.0, 5.0), stueck=0.1, kante=('ffdca8', 0.4), fuge=('4c1400', 0.8), fugenweite=0.10, relief=0.7, tiefe=0.008, ader=('a83c08', 0.05, 0.5, 2.0)); stoff('besen', [(0, '7c5420'), (0.5, 'c49444'), (1, 'f0d08c')], 5.0, streck=(4.0, 4.0, 0.5), stueck=0.6, kante=('fff0c0', 0.4), fuge=('241004', 0.85), fugenweite=0.1, relief=0.9)
ml = dict(streck=(2.2, 2.2, 0.28), stueck=0.16, koerner=0.45, kante=('d8a870', 0.75), kantenweite=0.020, fuge=('100804', 0.90), fugenweite=0.22, relief=0.95, tiefe=0.025); stoff('tm_h', [(0, '6c4028'), (0.45, 'a8704a'), (0.8, 'd09c70'), (1, 'f0cca0')], 1.3, ader=('34180c', 0.035, 0.6, 1.4), **ml); stoff('tm_d', [(0, '34201c'), (0.5, '5c3c30'), (1, '8c6450')], 1.3, ader=('180c08', 0.035, 0.5, 1.4), **ml)
for n, r in (('tm_r', ('80181c', 'bc3430', 'e47058')), ('tm_b', ('143c84', '2c6cc0', '74acec')), ('tm_t', ('0c5c5c', '1c948c', '70d0bc')), ('tm_w', ('b8a888', 'ecdcbc', 'fffaec')), ('tm_g', ('a86c10', 'eca82c', 'ffe07c'))): stoff(n, [(0, r[0]), (0.5, r[1]), (1, r[2])], 1.6, ader=('3c2418', 0.03, 0.40, 1.6), **ml)
stoff('gblatt_', [(0, '1c6444'), (0.5, '449c60'), (1, 'a4dc94')], 3.0, stueck=0.4, kante=('e8ffd8', 0.4), kantenweite=0.006, fuge=('04200c', 0.8), fugenweite=0.08, relief=0.4); stoff('gloeck', [(0, 'c4dcf4'), (0.4, 'f0f8ff'), (1, 'ffffff')], 5.0, stueck=0.2, kante=('ffffff', 0.4), kantenweite=0.006, fuge=('4c7cb8', 0.65), fugenweite=0.07, relief=0.3); stoff('gloeck_g', [(0, '6cc884'), (1, 'e0ffe4')], 5.0, stueck=0.3, fuge=('2c7c48', 0.6), fugenweite=0.05, relief=0.3)
for n, r, g in (('tr_g', ('1cc890', '7cffcc', 'f0fff8'), ('0c7c54', '50f0ac')), ('tr_c', ('1ca8d8', '80ecff', 'f0ffff'), ('085c84', '48d0f0')), ('tr_l', ('7c44d8', 'c090ff', 'f8ecff'), ('40189c', 'a068f0')), ('tr_p', ('d84498', 'ff98dc', 'fff0fa'), ('901858', 'f060b4'))): stoff(n, [(0, r[0]), (0.5, r[1]), (1, r[2])], 4.0, stueck=0.4, kante=('ffffff', 0.9), kantenweite=0.007, fuge=('100828', 0.45), fugenweite=0.05, relief=0.05, glut=g)
SCHARF.update(schnee=0.45, firn=0.6, eisst=0.7, skulptur=1.0, eisrinde=0.8, kr_e=0.9, warm=0.3, birne=0.3, pelz=0.7, pelz_w=0.6, strick_r=1.0, strick_w=1.0, strick_b=1.0, fisch_b=1.2, fisch_o=1.2, nadel=0.62, filz=0.8, karotte=1.0, besen=0.6, tm_h=0.75, tm_d=0.7, tm_r=0.75, tm_b=0.75, tm_t=0.75, tm_w=0.75, tm_g=0.8, gblatt_=0.8, gloeck=1.0)

# ---- Formen
def stange(a, P, r, mat, n=None, k=4): return a.rohr(kurve([g_(*p) for p in P], tauQ(k, 2)) if len(P) > 2 else [g_(*p) for p in P], r, mat, n or tauQ(9, 5), zu=a.r.uniform(0.35, 0.62), spitz=False)   # wie in grubenstoffe.py, aber alle Pfosten eines Stücks aus ähnlichem Holz
def ball(a, r, mat='schnee', L=None, sy=0.94, rau=0.05, fein_=None, saat=0):   # gerollte Schneekugel: weiche Dellen, unten eingedrückt
    L = L or M1; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=fein_ or tauQ(4, 2), radius=1.0); o = V((saat * 7.3, saat * 3.1, 1.7))
    for v in b.verts: d = v.co.normalized(); q = r * (1 + rau * noise.noise(d * 1.7 + o) + rau * 0.6 * noise.noise(d * 4.3 + o)); v.co = V((d.x * q, d.y * q, max(d.z * q * sy, -r * sy * 0.90)))
    return a.nimm(b, mat, L)
def polsterschnee(a, rx, ry, h, L=None, saat=0, mat='schnee', n=None, tief=0.03, wulst=0.55):   # Schneehaube auf einer Fläche: runder, überhängender Rand
    def F(u, v): w = tau * u; k = 1 + 0.07 * math.sin(3 * w + saat) + 0.05 * math.sin(5 * w + 2 * saat); q = 1 - v; e = q ** wulst if q < 1 else 1.0; z = h * (1 - q ** 3.2) ** 0.62 * (1 + 0.25 * noise.noise(V((e * math.cos(w) * 1.6 + saat, e * math.sin(w) * 1.6, 2)))) - tief * (q > 0.985); return (rx * e * k * math.cos(w), ry * e * k * math.sin(w), z)
    flaeche(a, F, fein.genau(n or tauQ(30, 12)), fein.genau(tauQ(9, 3)), mat, L, 0.5, ringu=True)
def zapfen_(a, p, l, r, mat='kr_e'):   # Eiszapfen von p (Spielkoordinaten oder Vektor hier) nach unten
    p = V(p); n = tauQ(7, 4); a.dreh([(0, -l), (r * 0.20, -l * 0.80), (r * 0.42, -l * 0.52), (r * 0.62, -l * 0.30), (r, 0), (r * 0.6, r * 0.5)], 'skulptur' if mat == 'kr_e' else mat, n, M.Translation(p) @ T(0, 0, 0, a.r.uniform(0, 6), a.r.uniform(-0.04, 0.04)))
def tanne_ast(a, L, l, b, mat='nadel', schnee=False, finger=7):
    """hängender Tannenzweig entlang +y von L: gewölbtes Dach aus Seitentrieben, Spitzen leicht nach oben"""
    H = lambda t: 0.10 * l * math.sin(pi * t * 0.9) - 0.30 * l * t * t + 0.10 * l * max(0, t - 0.72) ** 1.2 * 3; B_ = lambda t: b * (0.20 + 0.80 * math.sin(pi * min(1, t * 1.15 + 0.05)) ** 0.7) * (1 - 0.65 * t ** 2.5)
    if Q:
        k = 4; bm = bmesh.new(); uvl = bm.loops.layers.uv.new('G'); mi = [bm.verts.new((0, l * t, H(t) + 0.02)) for t in (0.0, 0.35, 0.70, 1.0)]; T4 = (0.0, 0.35, 0.70, 1.0)
        for s in (-1, 1):
            au = [bm.verts.new((s * B_(t) * 1.05, l * (t + 0.10) - 0.02, H(t) - 0.34 * B_(t))) for t in (0.10, 0.30, 0.50, 0.72)]; ein = [bm.verts.new((s * B_(t) * 0.55, l * (t + 0.02), H(t) - 0.12 * B_(t))) for t in (0.20, 0.42, 0.62)]
            P = [(mi[0], .5, 0), (au[0], .5 + s * .5, .2), (ein[0], .5 + s * .3, .25), (au[1], .5 + s * .5, .42), (ein[1], .5 + s * .3, .45), (au[2], .5 + s * .5, .62), (ein[2], .5 + s * .3, .68), (au[3], .5 + s * .5, .86), (mi[3], .5, 1), (mi[2], .5, .70), (mi[1], .5, .35)]; X = {i: p for i, p in enumerate(P)}
            for f in ((0, 1, 2), (0, 2, 10), (2, 3, 4), (10, 2, 4), (4, 5, 6), (10, 4, 9), (9, 4, 6), (6, 7, 8), (9, 6, 8)): fl = bm.faces.new([X[i][0] for i in (f if s > 0 else f[::-1])]); [setattr(o[uvl], 'uv', X[i][1:]) for o, i in zip(fl.loops, f if s > 0 else f[::-1])]
        a.nimm(bm, mat, L)
    else:
        def trieb(p, d, up, l_, br): # flacher, gewölbter Seitentrieb mit Mittelgrat
            x = d.cross(up).normalized(); b2 = bmesh.new(); uvl = b2.loops.layers.uv.new('G'); R = [[(b2.verts.new(p + d * l_ * t + x * s_ * br * q + up * (0.24 * br * (1 - abs(s_)) - 0.18 * l_ * t * t)), (0.5 + 0.5 * s_, t)) for s_ in (-1, 0, 1)] for t, q in ((0, 0.45), (0.45, 1.0), (0.8, 0.62), (1.0, 0.06))]
            for A, C in zip(R, R[1:]):
                for k in (0, 1): F_ = (A[k], A[k + 1], C[k + 1], C[k]); fl = b2.faces.new([v for v, _ in F_]); [setattr(o[uvl], 'uv', u) for o, (_, u) in zip(fl.loops, F_)]
            a.nimm(b2, mat, L)
        for i in range(finger):
            t = 0.06 + 0.86 * i / (finger - 1)
            for s in (-1, 1): stueck(a, lambda: trieb(V((0, l * t, H(t))), V((s * (1.0 - 0.45 * t), 0.75 + 0.5 * t, -0.28)).normalized(), V((0, 0.1, 1)).normalized(), B_(t) * a.r.uniform(1.05, 1.30), 0.115 * l * a.r.uniform(0.9, 1.15)))
        stueck(a, lambda: trieb(V((0, l * 0.80, H(0.80))), V((0, 1, 0.02)).normalized(), V((0, 0, 1)), l * 0.27, 0.085 * l)); a.rohr([L @ V((0, l * t, H(t) - 0.008)) for t in (0, 0.3, 0.6, 0.9)], [0.022, 0.016, 0.011, 0.005], 'gholz_y', 5, spitz=False)
    if schnee:
        def F(u, v): X = (u - 0.5) * 2; t = 0.12 + tauQ(0.72, 0.62) * v; e = (1 - (2 * v - 1) ** 4) ** 0.5; bb = B_(t) * tauQ(0.62, 0.50) * e; return (X * bb, l * t, H(t) + 0.030 + 0.055 * (1 - X ** 4) * e - 0.18 * abs(X) * bb)
        flaeche(a, F, fein.genau(tauQ(7, 4)), fein.genau(tauQ(9, 4)), 'schnee', L, None)
def ast_(a, P, r0, r1, mat='gholz_z', n=None): P = kurve([V(g_(*p)) for p in P], tauQ(4, 2)); a.rohr(P, list(np.linspace(r0, r1, len(P))), mat, n or tauQ(8, 4), spitz=False); return P
def fischlein(a, l, mat='fisch_b', L=None):   # Fisch, hängt mit dem Maul am Ursprung nach unten
    L = L or M1; r = lambda t: l * 0.17 * math.sin(pi * min(1, t * 1.02 + 0.03)) ** 0.75 * (1 - 0.35 * t); flaeche(a, lambda u, v: (r(v) * 1.25 * math.cos(tau * u), r(v) * 0.62 * math.sin(tau * u), -l * 0.80 * v), fein.genau(tauQ(14, 7)), fein.genau(tauQ(11, 5)), mat, L, None, ringu=True, uv=lambda u, v: (v * 0.9, 0.5 + 0.48 * math.cos(tau * u)))
    for U in ([(-0.02, -0.76), (0.02, -0.76), (0.13, -1.0), (0.0, -0.93), (-0.13, -1.0)], [(0.17, -0.20), (0.17, -0.48), (0.27, -0.50), (0.25, -0.30)], [(-0.15, -0.44), (-0.18, -0.34), (-0.26, -0.50)]): a.platte([(x * l, z * l) for x, z in U], -0.004, 0.004, mat, L @ T(0, 0, 0, 0, pi / 2), fase=0, unten=True)
    [(kugel(a, 0.026 * l, 'kreide', L @ T(0.03 * l, s * 0.062 * l, -0.115 * l), tauQ(9, 5), (1, 0.6, 1), tauQ(5, 3)), kugel(a, 0.014 * l, 'auge', L @ T(0.03 * l, s * 0.076 * l, -0.115 * l), 6, (1, 0.6, 1), 4)) for s in (-1, 1)]
def handschuh(a, L, s=1.0, seite=1, mat='strick_r'):   # Fausthandschuh, Hand zeigt nach +z von L
    flaeche(a, lambda u, v: (lambda q: (q * 1.15 * math.cos(tau * u) * s, q * 0.62 * math.sin(tau * u) * s, (0.05 + 0.15 * v) * s))(0.060 * (1 - v ** 5) ** 0.5 * (0.85 + 0.25 * math.sin(pi * v)) + 1e-3), fein.genau(tauQ(16, 7)), fein.genau(tauQ(9, 4)), mat, L, None, ringu=True, uv=lambda u, v: (u * 6, v * 5)); kugel(a, 0.026 * s, mat, L @ T(seite * 0.066 * s, 0, 0.115 * s, 0, 0, seite * 0.5), tauQ(10, 6), (0.8, 0.8, 1.7), tauQ(6, 4))
    a.dreh([(0.040 * s, 0.02 * s), (0.052 * s, 0.022 * s), (0.055 * s, 0.040 * s), (0.052 * s, 0.060 * s), (0.042 * s, 0.062 * s)], 'strick_w', tauQ(14, 7), L, hart=True)
def schleife(a, L, s, mat='gold'):   # Geschenkschleife
    for q in (-1, 1): P = [V((0, 0, 0)), V((q * 0.35, 0, 0.42)), V((q * 0.75, 0, 0.40)), V((q * 0.72, 0, 0.10)), V((0, 0, 0))]; a.rohr([L @ (p * s) for p in kurve(P, tauQ(5, 2))], 0.085 * s, mat, tauQ(6, 4), spitz=False, flach=0.45)
    kugel(a, 0.12 * s, mat, L @ T(0, 0, 0.05 * s), tauQ(9, 6), (1, 1, 0.8), tauQ(6, 4))
def paket(a, x, z, b, h, c, mat, band='gold', dreh=0.0):
    L = T(x, -z, 0.0, dreh); a.quader((b, b * 0.85, h * 0.90), mat, L, fase=0.012); a.quader((b * 1.07, b * 0.92, h * 0.20), mat, L @ T(0, 0, h * 0.82), fase=0.012); a.quader((b * 0.15, b * 0.935, h * 1.035), band, L @ T(0, 0, 0.0), fase=0.004); a.quader((b * 1.085, b * 0.13, h * 1.035), band, L @ T(0, 0, 0.0), fase=0.004); schleife(a, L @ T(0, 0, h * 1.03, 0.6), b * 0.42, band)
