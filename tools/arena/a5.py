# Arena der Ebene 5: die Krone der Drachen. Aufruf: python3 a5.py [schau|backe]
# Runde Plattform (Radius 30 m) über dem Lavasee. Aus dem See wachsen zehn Riesenklauen (Krone), zwischen ihnen hängen Ketten; im Norden liegt der Schädel
# des Ersten Drachen, dahinter ein zerbrochenes Kolosseum. Ursprung: Boden der Plattform (z = 0), Schauseite nach -y, der Lavaspiegel liegt bei z = -2,6.
from werk import *
import zeichen as Z, numpy as np
WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'
LAVA = -2.6

# ---- Bilder
def runenreihe(b, h, n, saat): q = Z.Blatt(b, h); r = random.Random(saat); L = r.sample(range(12), 12); [Z.rune(q, L[i % 12], (i + 0.5) / n, 0.5, 0.72, 0.105 * h / b) for i in range(n)]; return q.feld(1.0)
def runensaeule(b, h, n, saat): q = Z.Blatt(b, h); r = random.Random(saat); L = r.sample(range(12), 12); [Z.rune(q, L[i % 12], 0.5, (i + 0.5) / n, 0.66 / n, 0.10) for i in range(n)]; return q.feld(1.0)
G_REIHE, G_SAEULE = bild('reihe', runenreihe(2048, 256, 12, 3)), bild('saeule', runensaeule(256, 1536, 7, 8))
def spiegel(l): return l + [(1 - x, y) for x, y in l[::-1]]
def drachenwappen(q):   # Drachenkopf von vorn mit Hörnern, darunter Flammen
    H = [(0.44, 0.40), (0.33, 0.33), (0.22, 0.20), (0.20, 0.06), (0.28, 0.17), (0.40, 0.25), (0.47, 0.30)]
    for s in (0, 1): f = (lambda l: [(1 - x, y) for x, y in l]) if s else (lambda l: l); q.flaeche(f(H)); q.flaeche(f([(0.36, 0.42), (0.20, 0.40), (0.08, 0.30), (0.16, 0.45), (0.34, 0.50)])); q.flaeche(f([(0.38, 0.52), (0.24, 0.56), (0.15, 0.52), (0.24, 0.62), (0.40, 0.60)]))
    q.flaeche(spiegel([(0.50, 0.28), (0.42, 0.34), (0.35, 0.44), (0.38, 0.56), (0.42, 0.68), (0.45, 0.80), (0.50, 0.84)]));
    for s in (0, 1): f = (lambda l: [(1 - x, y) for x, y in l]) if s else (lambda l: l); q.flaeche(f([(0.385, 0.47), (0.47, 0.53), (0.455, 0.56), (0.40, 0.53)]), 0); q.flaeche(f([(0.455, 0.735), (0.475, 0.70), (0.48, 0.75)]), 0)
    q.linie([(0.5, 0.36), (0.5, 0.62)], 0.012, 0)
q_ = Z.Blatt(1024); drachenwappen(q_); G_WAPPEN = bild('wappen', q_.feld(1.0))
def fahne():   # Banner: rot mit goldener Borte, Drachenwappen, unten Flammen
    b, h = 768, 1792; g = Z.Blatt(b, h); y0 = 0.22; s = b / h
    k = Z.Blatt(768); drachenwappen(k); K = k.feld(0.8); M_ = np.zeros((h, b), np.float32); M_[330:330 + 768, :] = K
    g.linie([(0.055, 0.0), (0.055, 0.86), (0.5, 0.985), (0.945, 0.86), (0.945, 0.0)], 0.030); g.linie([(0.11, 0.0), (0.11, 0.845), (0.5, 0.955), (0.89, 0.845), (0.89, 0.0)], 0.010); g.linie([(0.0, 0.05), (1.0, 0.05)], 0.05); [Z.rune(g, i * 5 + 1, 0.17 + i * 0.165, 0.115, 0.055, 0.016) for i in range(5)]
    for i in range(7): x = 0.20 + 0.10 * i; o = 0.68 + 0.05 * abs(i - 3) / 3; g.flaeche([(x - 0.045, 0.83), (x - 0.03, o + 0.06), (x + 0.012, o), (x + 0.028, o + 0.07), (x + 0.045, 0.83)])
    G_ = np.clip(g.feld(0.8) + M_, 0, 1)[..., None]; y, x = np.mgrid[0:h, 0:b]; f = 0.72 + 0.20 * np.sin(x / b * 27 + 0.8 * np.sin(y / h * 5)) + 0.08 * np.random.default_rng(1).random((h, b)); rot = np.array([0.58, 0.045, 0.05]) * f[..., None] * (1.05 - 0.45 * (y / h)[..., None]); gold = np.array([0.92, 0.62, 0.20]) * (0.75 + 0.3 * f[..., None]); return rot * (1 - G_) + gold * G_
M_FAHNE = buntbild('fahne', np.clip(fahne(), 0, 1))
def schuppenbild(b=1024, h=512, nx=12, ny=5):   # Reihen von Drachenschuppen: Höhe und Farbe
    y, x = np.mgrid[0:h, 0:b].astype(np.float32); u, v = x / b * nx, y / h * ny; H_ = np.zeros((h, b), np.float32); Z_ = np.zeros((h, b), np.float32); R_ = np.random.default_rng(4).random((ny + 4, nx + 4))
    for j in range(-2, ny + 1):
        a = u + 0.5 * (j % 2); i = np.floor(a); du = a - i - 0.5; t = (v - j) / 1.7; w = 0.5 * np.sqrt(np.clip(1 - np.clip((t - 0.45) / 0.55, 0, 1) ** 2.1, 0, 1)); d = np.maximum(np.abs(du) - w, t - 1); k = np.clip(1 - (d + 0.02) / 0.03, 0, 1) * (t > 0) * (t < 1.02); q = 0.25 + 0.75 * np.clip(t, 0, 1) - 0.9 * np.abs(du) ** 2 * 1.4; H_ = H_ * (1 - k) + q * k; Z_ = Z_ * (1 - k) + R_[(j + 2) % (ny + 4), (i.astype(int)) % nx] * k
    return H_, Z_
S_H, S_Z = schuppenbild(); G_SCHUPPE = bild('schuppe', S_H)
def schuppenfarbe(dunkel, hell, rand):
    d, h_, r_ = [np.array([int(q[i:i + 2], 16) / 255 for i in (0, 2, 4)]) for q in (dunkel, hell, rand)]; k = np.clip(S_H * 1.05, 0, 1)[..., None]; F_ = d * (1 - k) + h_ * k; F_ = F_ * (0.72 + 0.56 * S_Z[..., None]); g = np.clip((S_H - 0.86) / 0.1, 0, 1)[..., None]; return np.clip(F_ * (1 - g * 0.55) + r_ * g * 0.55, 0, 1)
M_SCHUPPE_R = buntbild('schuppenrot', schuppenfarbe('2a0a0c', '9c2c20', 'f4b454')); M_SCHUPPE = buntbild('schuppenfarbe', schuppenfarbe('1c1420', '64506e', 'd89a50'))

# ---- Stoffe
BASALT = [(0, '1b1822'), (0.4, '332d3c'), (0.75, '514858'), (1, '776a78')]; ASCHE = ('5a4c4a', '86726a', 0.10, 0.4); GLUTR = [(0, 'ff5a10'), (0.5, 'ff8a24'), (1, 'ffd070')]
st = dict(stueck=0.24, kante=('dcc4c4', 0.55), fuge=('050308', 0.8), belag=ASCHE, relief=0.65, tiefe=0.06)
stoff('basalt', BASALT, 0.8, **st); stoff('glutbasalt', BASALT, 0.7, **{**st, 'belag': None, 'ader': ('ffb050', 0.020, 0.95, 0.75, 'ff6a14')}); stoff('quader', BASALT, 0.8, **{**st, 'ziegel': (1.30, 0.66, 0.026, 0.55)})
stoff('unten', [(0, '241a20'), (0.5, '3c2c30'), (1, '5c4444')], 0.7, stueck=0.2, kante=('ff9a50', 0.55), fuge=('080204', 0.8), verlauf=(-1.2, -3.0, 'a03812'), relief=0.7, tiefe=0.07, ader=('ff9a40', 0.018, 0.8, 0.8, 'e84c0c'))   # Sockel im See: zum Lavaspiegel hin glühend
stoff('obsidian', [(0, '0c0a12'), (0.5, '1d1828'), (0.85, '342a46'), (1, '55466e')], 1.0, stueck=0.16, kante=('b8a0d8', 0.65), fuge=('000002', 0.8), glanz=('6c5a90', 0.45, '050409'), relief=0.35, tiefe=0.03)
stoff('gold', [(0, '7c4810'), (0.5, 'c48a28'), (1, 'f8cc64')], 1.5, stueck=0.18, kante=('fff0b8', 0.9), fuge=('200c02', 0.8), glanz=('ffe49c', 0.75, '562c08'), relief=0.4, tiefe=0.03); stoff('granat', [(0, '3c0408'), (0.5, '861018'), (1, 'd03828')], 1.6, stueck=0.2, kante=('ffb09c', 0.55), fuge=('0c0002', 0.75), relief=0.4, tiefe=0.03)
stoff('knochen', [(0, '6e5236'), (0.3, 'a07c54'), (0.65, 'd0ae7c'), (1, 'f0dcb0')], 0.42, streck=(1, 1, 1), stueck=0.10, koerner=0.5, kante=('fff4d4', 0.6), fuge=('1c0c06', 0.85), fugenweite=1.3, ader=('5a3820', 0.016, 0.55, 0.8), relief=0.9, tiefe=0.12, belag=None); stoff('glutknochen', [(0, '5a3c28'), (0.4, '98704a'), (1, 'd8b480')], 0.42, stueck=0.10, kante=('fff0cc', 0.6), fuge=('1c0804', 0.85), fugenweite=1.2, ader=('ffb050', 0.022, 0.95, 0.55, 'ff6010'), relief=0.9, tiefe=0.12)
stoff('zahn', [(0, '9a7448'), (0.4, 'd4b482'), (0.8, 'f2e0b8'), (1, 'fff6dc')], 0.7, streck=(1.6, 1.6, 0.35), stueck=0.08, kante=('ffffff', 0.6), fuge=('241008', 0.85), ader=('7a5430', 0.014, 0.5, 0.9), relief=0.6, tiefe=0.05)
stoff('horn', [(0, '140e14'), (0.35, '2c2028'), (0.7, '4c383c'), (1, '7c5c50')], 0.5, streck=(1, 1, 0.5), stueck=0.10, kante=('e8b088', 0.5), fuge=('040204', 0.85), fugenweite=1.2, relief=0.9, tiefe=0.12, belag=('4c403e', '74625a', 0.02, 0.3)); stoff('gluthorn', [(0, '2c1210'), (0.35, '5c2414'), (0.7, 'b04a18'), (1, 'ff9a40')], 0.5, stueck=0.08, kante=('ffd090', 0.6), fuge=('100402', 0.7), ader=('ffc060', 0.03, 1.0, 0.8, 'ff7418'), glut=('401004', 'a83408'), relief=0.8, tiefe=0.08)
stoff('schuppe', BASALT, 0.8, stueck=0.10, kante=('d8a070', 0.35), fuge=('030106', 0.8), gemaelde=dict(farbe=M_SCHUPPE, deck=1.0, hoehe=G_SCHUPPE, tiefe=1.6, rand='REPEAT'), relief=0.8, tiefe=0.07); stoff('schuppenrot', BASALT, 0.8, stueck=0.10, kante=('f8c078', 0.35), fuge=('0c0204', 0.8), gemaelde=dict(farbe=M_SCHUPPE_R, deck=1.0, hoehe=G_SCHUPPE, tiefe=1.6, rand='REPEAT'), relief=0.8, tiefe=0.07)
gl_ = dict(farbe='ffc070', tiefe=0.9, glut='ff6e18', deck=0.95); stoff('runen', [(0, '0c0a12'), (0.5, '1d1828'), (1, '3c3050')], 1.0, kante=('b8a0d8', 0.5), fuge=('000002', 0.8), relief=0.35, tiefe=0.03, gravur=dict(bild=G_REIHE, **gl_)); stoff('runen_h', [(0, '0c0a12'), (0.5, '1d1828'), (1, '3c3050')], 1.0, kante=('b8a0d8', 0.5), fuge=('000002', 0.8), relief=0.35, tiefe=0.03, gravur=dict(bild=G_SAEULE, **gl_))
stoff('zahnrune', [(0, '9a7448'), (0.4, 'd4b482'), (0.8, 'f2e0b8'), (1, 'fff6dc')], 0.7, streck=(1.6, 1.6, 0.35), kante=('ffffff', 0.6), fuge=('241008', 0.85), relief=0.6, tiefe=0.05, gravur=dict(bild=G_SAEULE, farbe='ff6a18', tiefe=1.1, glut='ffa030', deck=1.0)); stoff('wappen', [(0, '3c0408'), (0.5, '7c0e16'), (1, 'b42820')], 1.2, kante=('ffb09c', 0.4), fuge=('0c0002', 0.75), relief=0.4, tiefe=0.03, gravur=dict(bild=G_WAPPEN, farbe='f4c050', tiefe=-0.8, glut='6a3004', deck=0.97))
stoff('fahne', [(0, '5c0408'), (1, 'a01018')], 1.0, kante=('ff9080', 0.1), fuge=('100002', 0.6), relief=0.3, tiefe=0.03, gemaelde=dict(farbe=M_FAHNE, deck=0.97)); stoff('eisen', [(0, '17141a'), (0.5, '342e36'), (1, '665a5c')], 1.6, stueck=0.25, kante=('f0b888', 0.8), fuge=('020102', 0.8), glanz=('94807c', 0.5, '0a0608'), relief=0.5, tiefe=0.03)
stoff('auge', [(0, 'ffb020'), (1, 'fff0a0')], 1.2, glut=('ff8c10', 'ffe070')); stoff('pupille', [(0, '1c0400'), (1, '3c0c00')], 1.0); stoff('lava', GLUTR, 0.9, stueck=0.04, kante=('fff0b0', 0.4), fuge=('a02c04', 0.4), glut=('ff4a08', 'ffc050'), relief=0.7, tiefe=0.08); stoff('kohle', [(0, '14100f'), (0.5, '2c2624'), (1, '4c4240')], 3.0, stueck=0.2, kante=('ffb060', 0.4), fuge=('000000', 0.8), ader=('ff9a3c', 0.05, 0.9, 1.6, 'ff7a1c'), relief=0.8, tiefe=0.05)
stoff('schlund', [(0, '3c0c04'), (0.5, '7c1c06'), (1, 'd84c10')], 0.6, fuge=('140200', 0.6), fugenweite=1.2, glut=('3c0a02', 'a82c06'), ader=('ffb050', 0.03, 1.0, 0.7, 'ff7a1c'), relief=0.8, tiefe=0.1); stoff('fenster', [(0, 'ff7a18'), (1, 'ffd070')], 1.0, glut=('e85408', 'ffb038'))

# ---- Bauglieder
def loft(a, ringe, mat, lage=None, zu=None, deckel=(True, True), rau=0.0, f=0.8, zu_=True, glatt=True, uv=None):   # Ringe gleicher Punktzahl zu einer Haut verbinden
    b = bmesh.new(); l = b.loops.layers.uv.new('G') if uv else None; R = [[b.verts.new(p) for p in r] for r in ringe]; m = len(R[0]); K = len(R)
    for i, (A, B) in enumerate(zip(R, R[1:])):
        for j in range(m if zu_ else m - 1):
            q = b.faces.new((A[j], A[(j + 1) % m], B[(j + 1) % m], B[j]))
            if uv: [setattr(c[l], 'uv', w) for c, w in zip(q.loops, ((uv[0] * j / m, uv[1] * i / (K - 1)), (uv[0] * (j + 1) / m, uv[1] * i / (K - 1)), (uv[0] * (j + 1) / m, uv[1] * (i + 1) / (K - 1)), (uv[0] * j / m, uv[1] * (i + 1) / (K - 1))))]
    if zu_ and deckel[0]: b.faces.new(R[0][::-1])
    if zu_ and deckel[1]: b.faces.new(R[-1])
    if rau: a.knautsch(b, rau, f)
    b.normal_update(); return a.nimm(b, mat, lage, zu, glatt)
def horn(a, P, r0, r1, mat, n=9, teil=6, lage=None, ringe=0, spitze=None, exp=0.8, wulst=0.05, zu=None):   # gebogenes Horn mit Wachstumsringen; spitze = Stoff für das letzte Fünftel
    K = kurve(P, teil); k = len(K); R = [r0 + (r1 - r0) * (i / (k - 1)) ** exp for i in range(k)]
    if ringe: R = [r * (1 + wulst * (1 if (i % 2) else -0.4) * (1 - i / k)) for i, r in enumerate(R)]
    s = int(k * 0.80) if spitze else k
    a.rohr(K[:s + (1 if spitze else 0)], R[:s + (1 if spitze else 0)], mat, n, lage, zu)
    if spitze: a.rohr(K[s - 1:], [q * 1.02 for q in R[s - 1:]], spitze, n, lage, zu)
    return K
def reif(a, K, t, r, h, mat, n=16, lage=None, zier=0):   # goldener Reif um eine Kurve K an der Stelle t (0..1)
    i = max(1, min(len(K) - 2, int(t * (len(K) - 1)))); d = (K[i + 1] - K[i - 1]).normalized(); L = (lage or M.Identity(4)) @ M.Translation(K[i]) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    a.dreh([(r, -h / 2), (r * 1.09, -h * 0.40), (r * 1.06, -h * 0.18), (r * 1.06, h * 0.18), (r * 1.09, h * 0.40), (r, h / 2)], mat, n, L); [a.kristall(h * 0.20, h * 0.16, 'granat' if j % 2 else 'auge', L @ M.Rotation(tau * j / zier, 4, 'Z') @ T(r * 1.05, 0, 0, 0, 0, pi / 2), 6, spitze=0.5) for j in range(zier)]; return L
def glied(a, L, g=1.0, mat='eisen', d=0.13, n=5):   # ein Kettenglied (Langrund) in x, Breite in y
    P = [(math.cos(w) * 0.26 + (0.24 if math.cos(w) > 0.01 else -0.24), math.sin(w) * 0.26, 0) for w in (tau * i / 10 + tau / 20 for i in range(10))]; b = bmesh.new(); R = []
    for i, p in enumerate(P):
        t = (V(P[(i + 1) % 10]) - V(P[i - 1])).normalized(); q = V((0, 0, 1)); s = t.cross(q); R.append([b.verts.new(V(p) + (s * math.cos(w) + q * math.sin(w)) * d) for w in (tau * j / n for j in range(n))])
    for i in range(10): A, B = R[i], R[(i + 1) % 10]; [b.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j])) for j in range(n)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); a.nimm(b, mat, L @ M.Scale(g, 4))
def kettenzug(a, A, B, durch, g=1.0, mat='eisen', d=0.13, seiten=5):   # Kette mit Durchhang von A nach B
    A, B = V(A), V(B); n = max(3, round(((B - A).length + durch * durch * 2.67 / (B - A).length) / (0.74 * g))); P = [A.lerp(B, i / n) - V((0, 0, durch * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
    for i in range(n): m = (P[i] + P[i + 1]) / 2; t = (P[i + 1] - P[i]).normalized(); q = t.to_track_quat('X', 'Z').to_matrix().to_4x4(); glied(a, M.Translation(m) @ q @ M.Rotation(pi / 2 * (i % 2) + 0.2, 4, 'X'), g, mat, d, seiten)
    return P
def kralle(a, L, h, r, mat='gold', beug=0.55, n=6): return a.rohr(kurve([(0, 0, 0), (0, -r * 0.55, h * 0.42), (0, -r * 0.35, h * 0.78), (0, r * beug, h)], 3), [r * 0.42, r * 0.40, r * 0.26, r * 0.05], mat, n, L)
def flammenplatte(b, h, n=4): return [(b * 0.5 * math.sin(pi * t ** 0.62) ** 0.85 * (1 - 0.35 * t) * s, h * t) for s, T_ in ((1, [i / n for i in range(n + 1)]), (-1, [i / n for i in range(n - 1, 0, -1)])) for t in T_][1:] + [(0, 0)]

# ---- Rand: Brüstung (24 Teile zu 15°), links steht je ein Pfosten. Der Boden reicht bis Radius 30,3 = y 0; Außenseite bis unter den Lavaspiegel
WR = 2 * 30.45 * math.tan(pi / 24)
def rand(name, saat, voll=True):
    a = Bau(name, saat, dichte=1.0, rueck=0.75); b = WR
    a.quader((b + 0.1, 1.15, 0.30), 'basalt', T(0, 0.55, -0.12), fase=0.06); a.quader((b, 0.62, 0.78), 'schuppe', T(0, 0.66, 0.14), fase=0.02, grav=dict(b=b, h=0.78, z=0.0, uv=(0, 0, 1, 0.4), hinten=True)); a.quader((b, 0.80, 0.12), 'gold', T(0, 0.66, 0.90), fase=0.03); a.quader((b, 0.96, 0.20), 'obsidian', T(0, 0.66, 1.00), fase=0.06); a.quader((b, 0.05, 0.09), 'gold', T(0, 0.33, 0.16), fase=0.01)
    for i in range(4 if voll else 3):   # Stacheln auf der Brüstung, nach außen geneigt
        x = -b / 2 + b * (i + 1) / (5 if voll else 4); h = a.r.uniform(0.75, 1.05) * (1.25 if i in (1, 2) else 1); horn(a, [(x, 0.62, 1.15), (x + a.r.uniform(-0.05, 0.05), 0.78, 1.15 + h * 0.55), (x, 1.12, 1.15 + h)], 0.17, 0.02, 'horn', 7, 3, spitze='gold'); a.dreh([(0.20, 1.17), (0.23, 1.22), (0.19, 1.29)], 'gold', 10, T(x, 0.62, 0))
    # Außenseite: Pfeiler aus Basalt bis in den See, dazwischen glühender Fels
    a.quader((b, 0.55, 2.95), 'unten', T(0, 0.62, -3.05), fase=0.0)
    for i in range(7): x = -b / 2 + b * (i + 0.5) / 7; h = a.r.uniform(1.9, 2.8); a.quader((b / 7 * 1.02, 0.5 + a.r.uniform(-0.12, 0.22), h), 'unten', T(x, 0.98, -3.1), fase=0.10, rau=0.03)
    # Pfosten am linken Ende: Drachenkralle hält eine glühende Kugel
    L = T(-b / 2, 0.66, 0); a.quader((1.12, 1.25, 3.2), 'unten', L @ T(0, 0.10, -3.1), fase=0.12); a.quader((1.10, 1.10, 1.18), 'obsidian', L @ T(0, 0, 0), fase=0.10); a.quader((0.40, 1.16, 0.72), 'runen_h', L @ T(0, 0, 0.20), fase=0.02, grav=dict(b=0.40, h=2.4, z=-0.9, hinten=True)); a.quader((1.24, 1.24, 0.14), 'gold', L @ T(0, 0, 1.14), fase=0.04); a.quader((1.24, 1.24, 0.12), 'gold', L @ T(0, 0, 0.02), fase=0.03)
    a.dreh([(0.46, 1.27), (0.50, 1.36), (0.34, 1.50), (0.30, 1.62)], 'obsidian', 12, L); a.dreh([(0.05, -0.50), (0.27, -0.42), (0.44, -0.24), (0.50, 0.0), (0.44, 0.24), (0.27, 0.42), (0.05, 0.50)], 'fenster', 14, L @ T(0, 0, 2.10))
    for w in (tau * i / 4 + pi / 4 for i in range(4)): a.rohr(kurve([(0, -0.26, 1.50), (0, -0.60, 1.86), (0, -0.58, 2.32), (0, -0.26, 2.80)], 3), [0.10, 0.10, 0.075, 0.015], 'gold', 7, L @ T(0, 0, 0, w))   # vier schlanke Krallen halten die Kugel, das Licht bleibt sichtbar
    return a
rand('AR5_Rand', 3)
a = Bau('AR5_Schwelle', 4, dichte=1.0, rueck=0.75); a.quader((WR + 0.1, 1.25, 0.34), 'basalt', T(0, 0.55, -0.12), fase=0.06); a.quader((WR, 0.42, 0.10), 'gold', T(0, 0.62, 0.20), fase=0.03); a.quader((WR, 0.55, 2.95), 'unten', T(0, 0.62, -3.05), fase=0.0)   # niedrige Kante vor dem Schädel
for i in range(7): x = -WR / 2 + WR * (i + 0.5) / 7; a.quader((WR / 7 * 1.02, 0.5 + a.r.uniform(-0.12, 0.22), a.r.uniform(1.9, 2.8)), 'unten', T(x, 0.98, -3.1), fase=0.10, rau=0.03); a.kristall(0.16, 0.14, 'auge' if i % 2 else 'granat', T(x, 0.62, 0.28), 8, spitze=0.6)
[(a.quader((1.10, 1.25, 1.2), 'obsidian', T(s * WR / 2, 0.66, -0.1), fase=0.10), a.quader((1.24, 1.36, 0.14), 'gold', T(s * WR / 2, 0.66, 1.08), fase=0.04)) for s in (-1, 1)]

# ---- Tor: zwei Pylonen mit gekreuzten Hörnern, dazwischen das Drachenwappen; Durchgang ±2,75 m
a = Bau('AR5_Tor', 5, dichte=1.05, rueck=0.8)
for s in (-1, 1):
    X = s * 3.55; a.quader((1.95, 2.1, 3.6), 'unten', T(X, 0.7, -3.1), fase=0.15); a.quader((1.70, 1.80, 0.55), 'basalt', T(X, 0.62, -0.05), fase=0.08); a.quader((1.78, 1.88, 0.12), 'gold', T(X, 0.62, 0.48), fase=0.03); a.quader((1.36, 1.46, 3.7), 'obsidian', T(X, 0.62, 0.58), fase=0.14, keil=(0.86, 0.86)); a.quader((0.62, 1.50, 3.1), 'runen_h', T(X, 0.62, 0.80), fase=0.03, keil=(0.95, 0.87), grav=dict(b=0.62, h=3.1, z=0.0, hinten=True))
    a.quader((1.44, 1.54, 0.16), 'gold', T(X, 0.62, 4.20), fase=0.04); a.quader((1.60, 1.70, 0.34), 'obsidian', T(X, 0.62, 4.34), fase=0.10); a.quader((1.72, 1.82, 0.12), 'gold', T(X, 0.62, 4.66), fase=0.03)
    K = horn(a, [(X, 0.62, 4.6), (X + s * 0.75, 0.62, 6.1), (X + s * 0.25, 0.62, 7.8), (X - s * 1.7, 0.62, 9.0), (X - s * 3.35, 0.62, 9.15)], 0.62, 0.07, 'horn', 11, 5, ringe=1, spitze='gluthorn'); [reif(a, K, t, r, 0.30, 'gold', 14, zier=z) for t, r, z in ((0.05, 0.62, 6), (0.40, 0.45, 0), (0.62, 0.33, 0))]
    horn(a, [(X + s * 0.45, 0.62, 4.6), (X + s * 1.35, 0.62, 5.3), (X + s * 1.65, 0.62, 6.5)], 0.32, 0.03, 'horn', 8, 4, spitze='gold'); horn(a, [(X, -0.15, 4.5), (X, -0.80, 5.0), (X - s * 0.1, -0.95, 5.8)], 0.24, 0.02, 'horn', 7, 4, spitze='gold')
    # Drachenkopf als Wasserspeier an der Innenseite
    [kralle(a, T(X - s * 0.62 + s * i * 0.5, -0.05, 0.30, 0, pi * 0.62), 0.75, 0.40, 'gold', 0.5) for i in (0, 1, 2)]
# Kette quer über den Durchgang mit dem Wappenschild
P = kettenzug(a, (-2.95, 0.62, 5.0), (2.95, 0.62, 5.0), 0.55, 0.62, 'eisen', 0.12)
a.quader((2.30, 0.30, 2.30), 'gold', T(0, 0.62, 5.75) @ M.Rotation(pi / 4, 4, 'Y') @ T(0, 0, -1.15), fase=0.06); a.quader((2.02, 0.40, 2.02), 'obsidian', T(0, 0.62, 5.75) @ M.Rotation(pi / 4, 4, 'Y') @ T(0, 0, -1.01), fase=0.05); [a.tafel(1.72, 1.72, 'wappen', T(0, 0.62 + s * 0.215, 4.89, 0 if s < 0 else pi)) for s in (-1, 1)]; [a.kristall(0.16, 0.22, 'auge', T(x, 0.40, z, 0, pi / 2), 6) for x, z in ((-1.22, 5.75), (1.22, 5.75), (0, 6.97), (0, 4.53))]; kettenzug(a, (0, 0.62, 7.0), (0, 0.62, 9.0), 0.0, 0.62, 'eisen', 0.12)

# ---- Feuerschale: drei Drachenbeine tragen ein Becken, Klauen fassen den Rand
a = Bau('AR5_Schale', 7, dichte=1.15); a.dreh([(0.70, -0.05), (0.74, 0.08), (0.66, 0.22), (0.30, 0.28)], 'basalt', 12); a.dreh([(0.60, 0.20), (0.64, 0.25), (0.58, 0.30)], 'gold', 14); a.dreh([(0.26, 0.24), (0.17, 0.50), (0.15, 0.80), (0.24, 1.02)], 'obsidian', 10)
a.dreh([(0.22, 0.92), (0.52, 1.02), (0.84, 1.26), (0.98, 1.52), (0.90, 1.54), (0.72, 1.40), (0.0, 1.34)], 'obsidian', 16); a.dreh([(0.95, 1.46), (1.03, 1.52), (0.99, 1.60), (0.88, 1.58)], 'gold', 16); a.dreh([(0.60, 1.03), (0.66, 1.08), (0.72, 1.12), (0.66, 1.14)], 'gold', 14)
for i in range(3): L = T(0, 0, 0, tau * i / 3 + pi / 6); a.rohr(kurve([(0.62, 0, 0.12), (0.78, 0, 0.42), (0.46, 0, 0.78), (0.62, 0, 1.10), (0.98, 0, 1.36)], 3), [0.13, 0.15, 0.11, 0.12, 0.08], 'gold', 7, L); kralle(a, L @ T(0.98, 0, 1.30, -pi / 2), 0.62, 0.32, 'gold', 0.9); [a.rohr([(0.62, y * 0.4, 0.14), (0.86, y, 0.07), (1.00, y * 1.15, 0.0)], [0.08, 0.06, 0.02], 'gold', 6, L) for y in (-0.16, 0, 0.16)]
for i in range(9): w = a.r.random() * tau; d = a.r.random() * 0.52; a.fels((0.42, 0.36, 0.28), 'kohle', T(math.cos(w) * d, math.sin(w) * d, 1.33, w), rau=0.2, fein=1)

# ---- Drachenzahn: Deckung auf den Rundschilden (Radius 1,5 am Boden, 5,4 m hoch)
a = Bau('AR5_Zahn', 9, dichte=1.05); a.dreh([(1.62, -0.05), (1.66, 0.10), (1.52, 0.34), (1.30, 0.42)], 'obsidian', 20); a.dreh([(1.52, 0.30), (1.58, 0.36), (1.50, 0.44), (1.30, 0.46)], 'gold', 20)
K = kurve([(0, 0.20, 0.30), (0, 0.16, 1.5), (0, 0.02, 2.9), (0, -0.40, 4.3), (0, -1.10, 5.5)], 5); RZ = [1.22 * (1 - (i / (len(K) - 1)) ** 1.7) + 0.05 for i in range(len(K))]; b_ = bmesh.new(); l_ = b_.loops.layers.uv.new('G'); NZ = 24; ZR = []   # Runen vorn und hinten auf dem Zahn
for i, p in enumerate(K): t = (K[min(i + 1, len(K) - 1)] - K[max(i - 1, 0)]).normalized(); q = V((1, 0, 0)); h = q.cross(t).normalized(); ZR.append([b_.verts.new(p + (q * math.sin(w) - h * -math.cos(w) * 0.88) * RZ[i] * (1 + 0.025 * math.cos(w * 5))) for w in (tau * (j + 0.5) / NZ for j in range(NZ))])
for i in range(len(K) - 1):
    for j in range(NZ):
        f = b_.faces.new((ZR[i][j], ZR[i][(j + 1) % NZ], ZR[i + 1][(j + 1) % NZ], ZR[i + 1][j])); m = ((j + 1.0) / NZ + 0.25) % 0.5 - 0.25; [setattr(q[l_], 'uv', (0.5 + (m + d / NZ) / 0.13, (i + e - 4) / 12)) for q, (d, e) in zip(f.loops, ((-0.5, 0), (0.5, 0), (0.5, 1), (-0.5, 1)))]
bmesh.ops.recalc_face_normals(b_, faces=b_.faces); a.nimm(b_, 'zahnrune', zu=0.5)
for t, h in ((0.10, 0.34), (0.64, 0.20)): i = int(t * (len(K) - 1)); reif(a, K, t, RZ[i] * 1.03, h, 'gold', 20, zier=8 if t < 0.3 else 0)
for i in range(6): w = tau * i / 6 + pi / 6; kralle(a, T(math.cos(w) * 1.42, math.sin(w) * 1.42, 0.30, w - pi / 2 + pi), 1.75, 0.62, 'gold', 0.42, 8); a.dreh([(0.24, 0.30), (0.30, 0.36), (0.22, 0.46)], 'obsidian', 8, T(math.cos(w) * 1.42, math.sin(w) * 1.42, 0))

# ---- Riesenklaue der Krone: steht im See (Ursprung = Fußpunkt), neigt sich nach -y über die Arena; 17 m hoch
a = Bau('AR5_Kralle', 11, dichte=0.62, rueck=0.8); KP = [(0, 0.4, -3.4), (0, 1.0, 0.5), (0, 1.15, 5.0), (0, 0.1, 9.6), (0, -2.4, 13.6), (0, -5.6, 16.4)]; K = kurve(KP, 6); k = len(K); RK = [1.72 * (1 - 0.93 * (i / (k - 1)) ** 1.35) * (1 + 0.045 * (1 if i % 2 else -0.6)) for i in range(k)]
s_ = int(k * 0.80); a.rohr(K[:s_ + 1], RK[:s_ + 1], 'horn', 16, flach=0.80, riefen=0.05); a.rohr(K[s_:], [r * 1.02 for r in RK[s_:]], 'gluthorn', 12, flach=0.80)
for t, h, z in ((0.30, 0.75, 10), (0.52, 0.42, 0), (0.70, 0.34, 0)): i = int(t * (k - 1)); reif(a, K, t, RK[i] * 1.04, h, 'gold', 18, zier=z)
i = int(0.41 * (k - 1)); L = M.Translation(K[i]) @ (K[i + 1] - K[i - 1]).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4(); a.dreh([(RK[i] * 1.03, -0.78), (RK[i] * 1.07, -0.6), (RK[i] * 1.07, 0.6), (RK[i] * 1.03, 0.78)], 'obsidian', 18, L); [a.quader((0.62, 0.10, 1.05), 'runen_h', L @ M.Rotation(tau * j / 8, 4, 'Z') @ T(0, -RK[i] * 1.07, -0.52), fase=0.02, grav=dict(b=0.62, h=2.45, z=-0.35 * (j % 3))) for j in range(8)]
for j in range(9): w = tau * j / 9 + 0.2; r = a.r.uniform(1.7, 2.3); a.fels((1.7, 1.5, a.r.uniform(1.4, 2.6)), 'unten', T(math.cos(w) * r, 0.7 + math.sin(w) * r, -3.6, w), fein=2)
for j, (t, l) in enumerate(((0.36, 1.5), (0.47, 1.35), (0.58, 1.15), (0.67, 0.95), (0.76, 0.7))): i = int(t * (k - 1)); p = K[i]; r = RK[i]; horn(a, [(p.x, p.y + r * 0.75, p.z), (p.x, p.y + r + l * 0.55, p.z + l * 0.35), (p.x, p.y + r + l * 0.95, p.z + l * 1.0)], r * 0.34, 0.03, 'horn', 7, 3, spitze='gold')

# ---- Kette von Klaue zu Klaue (30° auseinander, Fußpunkt auf Radius 35): hängt durch, in der Mitte ein Feuerkorb. Ursprung: Mitte der Sehne, z = 0 Boden
def kette(name, saat, spann, hoch, durch):
    a = Bau(name, saat, dichte=0.95); kettenzug(a, (-spann / 2, 0, hoch), (spann / 2, 0, hoch), durch, 1.45, 'eisen', 0.125, 5); return a
def korb(name, saat):   # Feuerkorb, Ursprung = Aufhängung
    a = Bau(name, saat, dichte=1.0, haengt=9.05); m = V((0, 0, 0)); L = M.Identity(4); kettenzug(a, m, m - V((0, 0, 1.3)), 0.0, 0.8, 'eisen', 0.12)
    z = -1.5; a.dreh([(0.0, z - 0.1), (0.30, z - 0.05), (0.85, z - 0.55), (0.78, z - 0.68), (0.2, z - 0.35)], 'gold', 12, L); a.dreh([(0.86, z - 2.10), (0.94, z - 2.0), (0.86, z - 1.88), (0.66, z - 1.95), (0.0, z - 2.02)], 'obsidian', 12, L); a.dreh([(0.0, z - 2.75), (0.34, z - 2.55), (0.72, z - 2.18), (0.82, z - 2.06)], 'gold', 12, L); [a.rohr(kurve([(0.80, 0, z - 0.60), (1.02, 0, z - 1.25), (0.84, 0, z - 1.95)], 3), 0.055, 'eisen', 5, L @ M.Rotation(tau * i / 8, 4, 'Z'), spitz=False) for i in range(8)]
    a.dreh([(0.05, z - 1.98), (0.52, z - 1.78), (0.58, z - 1.42), (0.34, z - 1.0), (0.05, z - 0.72)], 'lava', 10, L, rau=0.10); horn(a, [(m.x, m.y, m.z + z - 2.6), (m.x, m.y, m.z + z - 3.1), (m.x, m.y, m.z + z - 3.7)], 0.18, 0.02, 'gold', 7, 2); return a
kette('AR5_Kette', 13, 16.4, 11.2, 2.1); korb('AR5_Korb', 14)

# ---- Pylon mit Feuerbecken und Drachenwächter mit offenen Schwingen (stehen im See am Rand, Ursprung = Boden der Plattform)
def pylon(a, h, b=2.5):
    a.quader((b * 1.5, b * 1.5, 1.6), 'unten', T(0, 0, -3.2), fase=0.2); a.quader((b, b, h + 1.7), 'quader', T(0, 0, -1.8), fase=0.12, keil=(0.88, 0.88)); a.quader((b * 1.06, b * 1.06, 0.20), 'gold', T(0, 0, 0.3), fase=0.05)
    a.quader((b * 0.98, b * 0.98, 0.34), 'obsidian', T(0, 0, h - 0.30), fase=0.08); a.quader((b * 1.08, b * 1.08, 0.18), 'gold', T(0, 0, h), fase=0.05); a.quader((b * 1.02, b * 1.02, 0.30), 'obsidian', T(0, 0, h + 0.16), fase=0.08)
a = Bau('AR5_Pylon', 15, dichte=0.95, rueck=0.7); pylon(a, 3.4); a.quader((1.75, 0.24, 1.75), 'gold', T(0, -1.12, 1.03), fase=0.04); a.tafel(1.5, 1.5, 'wappen', T(0, -1.25, 1.15))
a.dreh([(0.55, 3.86), (0.70, 4.0), (0.42, 4.3), (0.55, 4.55), (1.25, 4.9), (1.75, 5.45), (1.62, 5.5), (1.2, 5.2), (0, 5.1)], 'obsidian', 18); a.dreh([(1.70, 5.36), (1.84, 5.46), (1.76, 5.58), (1.58, 5.52)], 'gold', 18); [kralle(a, T(0, 0, 4.45, tau * i / 8) @ T(0, -1.18, 0), 1.75, 0.85, 'gold', 0.20, 7) for i in range(8)]
for i in range(12): w = a.r.random() * tau; d = a.r.random() * 0.95; a.fels((0.75, 0.62, 0.46), 'kohle', T(math.cos(w) * d, math.sin(w) * d, 5.08, w), rau=0.2, fein=1)

a = Bau('AR5_Waechter', 17, dichte=1.0, rueck=0.7); pylon(a, 1.3, 2.9); a.quader((2.0, 0.16, 0.50), 'runen', T(0, -1.36, 0.46), fase=0.02, grav=dict(b=4.0, h=0.50, z=0.0))
Z0 = 1.76   # Drache hockt: Leib, Brust, Hals, Kopf, Beine, Schwanz, Schwingen
def leib(P, B, mat='schuppenrot', n=14, uv=(1.0, 2.4), bauch='gold'):   # Leib als Loft entlang P mit Halbachsen B = (breit, hoch)
    K = kurve(P, 4); m = len(K); bb = lauf([q[0] for q in B], m); hh = lauf([q[1] for q in B], m); R = []
    for i, p in enumerate(K): t = (K[min(i + 1, m - 1)] - K[max(i - 1, 0)]).normalized(); q = V((1, 0, 0)); s = q.cross(t).normalized(); R.append([p + q * math.cos(w) * bb[i] + s * math.sin(w) * hh[i] for w in (tau * j / n for j in range(n))])
    loft(a, [r[::-1] for r in R], mat, uv=uv); return K, bb, hh
K, bb, hh = leib([(0, 1.0, Z0 + 0.7), (0, 0.55, Z0 + 1.25), (0, -0.15, Z0 + 2.2), (0, -0.45, Z0 + 3.1), (0, -0.15, Z0 + 4.1), (0, -0.55, Z0 + 5.0), (0, -1.05, Z0 + 5.35)], [(0.50, 0.55), (0.95, 0.95), (1.02, 0.95), (0.72, 0.74), (0.42, 0.46), (0.34, 0.38), (0.30, 0.34)])
for i in range(1, len(K) - 2, 2): t = (K[i + 1] - K[i - 1]).normalized(); s = V((1, 0, 0)).cross(t).normalized(); p = K[i] - s * hh[i] * 0.93 if (V((1, 0, 0)).cross(t)).y > 0 else K[i] + s * hh[i] * 0.93; L = M.Translation(p) @ (-s if (V((1, 0, 0)).cross(t)).y > 0 else s).to_track_quat('Z', 'Y').to_matrix().to_4x4(); a.quader((bb[i] * 1.25, 0.46, 0.14), 'gold', L, fase=0.05)   # Bauchplatten
for i in range(2, len(K) - 1, 2): t = (K[i + 1] - K[i - 1]).normalized(); s = V((1, 0, 0)).cross(t).normalized(); s = s if s.y > 0 else -s; p = K[i] + s * hh[i] * 0.85; q = 0.30 + 0.30 * math.sin(pi * i / len(K)); horn(a, [p, p + s * q * 0.7 + t * 0.05, p + s * q * 1.25 - t * q * 0.7], q * 0.36, 0.02, 'horn', 6, 2, spitze='gold')
def kopf(a, L, g=1.0):   # Drachenkopf, Schnauze nach -y, Ursprung im Nacken; Länge etwa 1,6
    a.lage = L @ M.Scale(g, 4)
    def ri(y, b, o, u, n=12, e=0.8): return [(b * abs(math.cos(w)) ** e * (1 if math.cos(w) >= 0 else -1), y, (o if math.sin(w) >= 0 else u) * abs(math.sin(w)) ** e) for w in (tau * j / n for j in range(n))]
    loft(a, [ri(*q) for q in ((0.15, 0.24, 0.22, 0.20), (-0.15, 0.36, 0.32, 0.16), (-0.45, 0.40, 0.34, 0.10), (-0.75, 0.30, 0.24, 0.08), (-1.10, 0.23, 0.17, 0.08), (-1.38, 0.21, 0.17, 0.08), (-1.52, 0.13, 0.08, 0.05))], 'schuppenrot', uv=(0.6, 0.6)); loft(a, [[(x, y, z - 0.20) for x, y, z in ri(*q)] for q in ((0.05, 0.22, 0.05, 0.18), (-0.40, 0.30, 0.02, 0.16), (-0.80, 0.22, -0.04, 0.12), (-1.15, 0.17, -0.10, 0.10), (-1.36, 0.10, -0.12, 0.05))], 'schuppenrot', T(0, 0.05, -0.02, 0, 0.16), uv=(0.6, 0.6))
    for s in (-1, 1):
        a.kristall(0.085, 0.06, 'auge', T(s * 0.33, -0.58, 0.20, s * 1.1, pi / 2), 8, spitze=0.6); a.rohr(kurve([(s * 0.16, -0.92, 0.27), (s * 0.34, -0.62, 0.33), (s * 0.40, -0.20, 0.36)], 3), [0.05, 0.08, 0.09], 'gold', 6)
        horn(a, [(s * 0.24, -0.05, 0.26), (s * 0.42, 0.45, 0.52), (s * 0.52, 0.85, 1.05), (s * 0.36, 0.95, 1.55)], 0.125, 0.015, 'horn', 8, 4, ringe=1, spitze='gold'); horn(a, [(s * 0.34, -0.05, 0.02), (s * 0.60, 0.30, 0.0), (s * 0.74, 0.62, 0.20)], 0.09, 0.01, 'horn', 6, 3, spitze='gold'); [horn(a, [(s * x, y, 0.0), (s * (x + 0.02), y - 0.02, -0.10), (s * x * 0.95, y + 0.02, -0.20)], 0.034, 0.006, 'zahn', 5, 2) for x, y in ((0.17, -1.36), (0.20, -1.16), (0.22, -0.96), (0.25, -0.78))]
    a.lage = M.Identity(4)
kopf(a, T(0, -1.02, Z0 + 5.42, 0, 0.32), 1.35)
for s in (-1, 1):
    a.rohr(kurve([(s * 0.75, 0.55, Z0 + 1.15), (s * 1.15, -0.15, Z0 + 1.25), (s * 1.02, 0.35, Z0 + 0.55), (s * 1.00, -0.10, Z0 + 0.16)], 4), [0.55, 0.52, 0.28, 0.20], 'granat', 9); [kralle(a, T(s * 1.0 + x, -0.22, Z0 + 0.14, x * 1.2, pi * 0.42), 0.62, 0.34, 'gold', 0.5) for x in (-0.24, 0, 0.24)]   # Hinterbeine
    a.rohr(kurve([(s * 0.72, -0.30, Z0 + 2.75), (s * 0.95, -0.72, Z0 + 2.0), (s * 0.72, -0.86, Z0 + 1.0), (s * 0.62, -1.05, Z0 + 0.22)], 4), [0.34, 0.27, 0.19, 0.17], 'granat', 8); [kralle(a, T(s * 0.62 + x, -1.12, Z0 + 0.16, x * 1.2, pi * 0.42), 0.50, 0.28, 'gold', 0.5) for x in (-0.19, 0, 0.19)]
    # Schwinge: Arm, vier Finger, Häute dazwischen
    S0 = V((s * 0.60, 0.35, Z0 + 3.0)); HA = V((s * 1.85, 0.95, Z0 + 4.9)); FI = [V((s * 2.7, 0.75, Z0 + 7.4)), V((s * 4.2, 0.95, Z0 + 6.3)), V((s * 4.7, 1.15, Z0 + 4.4)), V((s * 4.0, 1.25, Z0 + 2.6)), V((s * 2.2, 1.0, Z0 + 1.7))]
    a.rohr(kurve([S0, S0.lerp(HA, 0.5) + V((s * 0.2, 0.25, 0.15)), HA], 3), [0.24, 0.20, 0.17], 'gold', 7); kralle(a, M.Translation(HA) @ T(0, 0, 0.1, 0, -0.4), 0.75, 0.36, 'gold', 0.5); FK = []
    for j, e in enumerate(FI): m = HA.lerp(e, 0.5) + V((s * 0.10, 0.28, 0.34 - 0.10 * j)); K2 = kurve([HA, m, e], 4); FK.append(K2); a.rohr(K2, [0.115, 0.085, 0.02], 'gold', 6)
    FK.append(kurve([HA, HA.lerp(S0, 0.5) + V((s * 0.15, 0.3, -0.2)), V((s * 0.55, 0.75, Z0 + 1.9))], 4))
    for A_, B_ in zip(FK, FK[1:]):   # Haut: zwischen den Fingern eingezogen, von beiden Seiten sichtbar
        nq = len(A_); G_ = [[A_[i].lerp(B_[i], v) + (HA - A_[i].lerp(B_[i], v)) * 0.20 * math.sin(pi * v) * (i / (nq - 1)) ** 2 + V((0, 0.16 * math.sin(pi * v) * i / (nq - 1), 0)) for v in (0, 0.25, 0.5, 0.75, 1)] for i in range(1, nq)]
        for flip in (0, 1):
            b_ = bmesh.new(); X = [[b_.verts.new(p + V((0, 0.02 * (1 if flip else -1), 0))) for p in r] for r in G_]
            for i in range(len(X) - 1): [b_.faces.new((X[i][j], X[i][j + 1], X[i + 1][j + 1], X[i + 1][j])) for j in range(4)]
            b_.normal_update(); n_ = sum((f.normal for f in b_.faces), V());
            if (n_.y > 0) != bool(flip): bmesh.ops.reverse_faces(b_, faces=b_.faces)
            a.nimm(b_, 'granat', zu=0.4)
a.rohr(kurve([(0, 1.05, Z0 + 0.75), (0.75, 1.45, Z0 + 0.35), (1.55, 0.75, Z0 + 0.05), (1.65, -0.55, Z0 - 0.45), (1.55, -0.9, Z0 - 1.5)], 5), [0.42, 0.34, 0.25, 0.15, 0.04], 'granat', 8)

# ---- Rand eines Lavabeckens (Radius 2): Kranz aus Schuppen und Krallen
a = Bau('AR5_Becken', 19, dichte=1.2); a.dreh([(2.02, 0.02), (2.05, 0.13), (2.16, 0.17), (2.34, 0.14), (2.42, 0.03)], 'gold', 40, innen=False); a.dreh([(1.86, -0.04), (1.90, 0.10), (2.06, 0.12)], 'schlund', 40)
for i in range(20): w = tau * i / 20; gross_ = i % 5 == 0; a.platte([(-0.30, 0.0), (0.30, 0.0), (0.33, 0.16), (0.18, 0.38), (0, 0.50), (-0.18, 0.38), (-0.33, 0.16)], 0.02, 0.11, 'obsidian' if not gross_ else 'granat', T(math.cos(w) * 2.30, math.sin(w) * 2.30, 0, w - pi / 2, -0.12), fase=0.04)
for i in range(4): w = tau * i / 4 + pi / 4; a.rohr(kurve([(math.cos(w) * q, math.sin(w) * q, z) for q, z in ((2.62, 0.02), (2.42, 0.26), (2.14, 0.30), (1.84, 0.10))], 3), [0.10, 0.14, 0.12, 0.03], 'gold', 7)

# ---- Zerbrochenes Kolosseum hinter der Krone: zweigeschossige Bogenreihen mit Bannern und Glutlicht. Ursprung: Vorderkante auf Radius 46, z = 0 Boden der Plattform
def arkade(name, saat, B_, H1, H2, bruch):   # bruch(x) = Höhe der Abbruchkante des oberen Geschosses
    a = Bau(name, saat, dichte=0.62, rueck=0.2); n = 3; w = B_ / n; a.quader((B_ + 0.8, 3.6, 2.2), 'unten', T(0, 1.4, -3.4), fase=0.3); a.quader((B_ + 0.5, 3.2, 0.9), 'quader', T(0, 1.4, -1.4), fase=0.12); a.quader((B_ + 0.6, 3.4, 0.24), 'gold', T(0, 1.4, -0.55), fase=0.05)
    for i in range(n):
        x = -B_ / 2 + w * (i + 0.5); Lb = T(x, 0, 0); hw = w / 2 - 0.85; BO = rundbogen(hw, -0.35, H1 - hw - 1.1, 10); a.wandloch(BO, -w / 2, w / 2, -0.35, H1, 0.0, 'quader', Lb); a.leiste(BO, [(-0.02, -0.02), (0.34, -0.16), (0.42, -0.02), (0.42, 0.10), (-0.02, 0.10)], 'obsidian', lage=Lb); a.leiste(BO, [(-0.62, 0.9), (-0.02, -0.02), (0.02, 0.9)], 'basalt', lage=Lb); a.scheibe([(-hw - 0.2, -0.4), (hw + 0.2, -0.4), (hw + 0.2, H1 - 1.0), (-hw - 0.2, H1 - 1.0)], 1.25, 'schlund', Lb)
        a.quader((0.5, 0.5, 0.62), 'gold', T(x, -0.12, H1 - 1.32), fase=0.08, keil=(1.35, 1)); a.kristall(0.20, 0.18, 'auge', T(x, -0.38, H1 - 0.98, 0, pi / 2), 6)
        ho = [bruch(x - w / 2), bruch(x), bruch(x + w / 2)]; z0 = H1 + 0.75
        if min(ho) > 0.75: hw2 = w / 2 - 1.05; BO = rundbogen(hw2, z0, z0 + H2 * 0.42, 8); a.wandloch(BO, -w / 2, w / 2, z0, lambda q, x=x: z0 + H2 * max(0.80, bruch(x + q)), 0.25, 'quader', Lb); a.leiste(BO, [(-0.02, -0.02), (0.26, -0.14), (0.34, -0.02), (0.34, 0.10), (-0.02, 0.10)], 'obsidian', lage=T(x, 0.25, 0)); a.leiste(BO, [(-0.5, 0.8), (-0.02, -0.02), (0.02, 0.8)], 'basalt', lage=T(x, 0.25, 0)); a.scheibe([(-hw2 - 0.2, z0), (hw2 + 0.2, z0), (hw2 + 0.2, z0 + H2 * 0.42 + hw2 + 0.1), (-hw2 - 0.2, z0 + H2 * 0.42 + hw2 + 0.1)], 1.2, 'fenster' if (i + saat) % 2 else 'schlund', Lb)
        else:   # Mauerstumpf
            for q in range(5): xx = x - w / 2 + w * (q + 0.5) / 5; h = max(0.4, H2 * bruch(xx) * a.r.uniform(0.75, 1.1)); a.quader((w / 5 * 1.02, 1.0, h), 'quader', T(xx, 0.75, z0), fase=0.10, rau=0.05)
    for i in range(n + 1):   # Halbsäulen als Rippen, oben Hörner
        x = -B_ / 2 + w * i; a.quader((1.15, 1.0, 0.8), 'obsidian', T(x, -0.2, -0.38), fase=0.08); a.quader((0.92, 0.82, H1 - 0.75), 'basalt', T(x, -0.16, 0.4), fase=0.16, seg=2); a.quader((1.15, 1.0, 0.45), 'obsidian', T(x, -0.2, H1 - 0.45), fase=0.10); a.quader((1.2, 1.05, 0.12), 'gold', T(x, -0.2, H1 - 0.55), fase=0.03)
        h = H2 * bruch(x)
        if h > H2 * 0.75: a.quader((0.8, 0.8, h * 0.86), 'basalt', T(x, 0.10, H1 + 0.75), fase=0.14, seg=2); horn(a, [(x, 0.2, H1 + 0.7 + h * 0.84), (x, 0.7, H1 + 0.9 + h * 1.02), (x, 0.1, H1 + 0.9 + h * 1.32)], 0.46, 0.04, 'horn', 8, 3, spitze='gluthorn')
    a.quader((B_ + 0.5, 1.5, 0.30), 'obsidian', T(0, 0.45, H1), fase=0.07); a.quader((B_ + 0.6, 1.62, 0.12), 'gold', T(0, 0.45, H1 + 0.30), fase=0.03); a.quader((B_ + 0.5, 1.45, 0.34), 'runen', T(0, 0.45, H1 + 0.42), fase=0.03, grav=dict(b=B_ + 0.6, h=0.36, z=0.0))
    return a, w
def banner(a, x, y, z, b, h): a.rohr([(x - b * 0.62, y - 0.10, z), (x + b * 0.62, y - 0.10, z)], 0.075, 'gold', 6); U = [(-0.5, 1.0), (0.5, 1.0), (0.5, 0.14), (0.0, 0.0), (-0.5, 0.14)]; a.scheibe([(u * b, v * h) for u, v in U][::-1], 0, 'fahne', T(x, y - 0.22, z - h), uv=(-b / 2, 0, b / 2, h)); [a.kristall(0.13, 0.26, 'gold', T(x + s * b * 0.64, y - 0.10, z, 0, 0, s * pi / 2), 6) for s in (-1, 1)]
a, w = arkade('AR5_Rang1', 21, 14.4, 7.2, 5.6, lambda x: 1.0 if x < 1.0 else max(0.12, 1.0 - (x - 1.0) * 0.17 + 0.10 * math.sin(x * 2.3))); [banner(a, -7.2 + w * i, -0.66, 6.2, 1.7, 4.0) for i in (1, 2)]
a, w = arkade('AR5_Rang2', 22, 14.4, 7.2, 5.6, lambda x: max(0.12, 0.98 - abs(x + 4.6) * 0.03 if x < -2.6 else (0.24 + 0.10 * math.sin(x * 1.9) if x < 2.2 else 0.97))); [banner(a, -7.2 + w * i, -0.66, 6.2, 1.7, 4.0) for i in (0, 3)]

# ---- Schädel des Ersten Drachen (Ursprung: Boden der Plattform am Rand, Schnauze zeigt nach -y): 13 m breit, Hörner bis 21 m
a = Bau('AR5_Schaedel', 25, dichte=0.80, rueck=0.45); SY = 5.2
def ring_(y, b, zo, zu_, zm, eo=0.75, eu=0.6, n=28, flach=0.0):   # Querschnitt: halbe Breite b, Scheitel zo, Unterkante zu_, breiteste Stelle zm
    L = []
    for j in range(n): w = tau * j / n; c, s = math.cos(w), math.sin(w); e = eo if s >= 0 else eu; L.append((b * abs(c) ** e * (1 if c >= 0 else -1), y, zm + ((zo - zm) if s >= 0 else (zm - zu_)) * abs(s) ** e * (1 if s >= 0 else -1)))
    return L[::-1]
def sk(y): return y + SY   # Schädel nach hinten setzen: Schnauzenspitze bei y = -4,8 + SY
OBEN = [(-5.9, 0.75, 4.9, 3.9, 4.3), (-5.6, 1.35, 5.7, 3.6, 4.4), (-4.9, 1.95, 6.35, 3.5, 4.5), (-3.9, 2.10, 6.35, 3.55, 4.6), (-2.7, 2.05, 6.25, 3.7, 4.7), (-1.4, 2.45, 6.8, 3.8, 4.9), (0.4, 3.55, 8.1, 3.9, 5.3), (2.0, 4.50, 9.3, 4.0, 6.0), (3.8, 5.00, 10.2, 4.0, 6.6), (5.8, 4.70, 10.5, 3.8, 6.8), (7.8, 3.80, 9.8, 3.6, 6.4), (9.2, 2.40, 8.2, 3.8, 6.0)]
loft(a, [ring_(sk(y), b, o, u, m) for y, b, o, u, m in OBEN], 'knochen', rau=0.16, f=0.55); NS, FS = len(a.P), len(a.F)
# Augenhöhlen: dunkler Trichter, Wulst, glühendes Auge mit Schlitz
for s in (-1, 1):
    C_ = V((s * 3.40, sk(1.15), 6.55)); D_ = V((s * 0.60, -0.78, 0.10)).normalized(); Q = D_.to_track_quat('Z', 'Y').to_matrix().to_4x4(); L = M.Translation(C_) @ Q @ M.Rotation(s * 0.42, 4, 'Z') @ M.Scale(0.94, 4)
    a.rohr([L @ V((1.42 * math.cos(w), 1.12 * math.sin(w) + 0.14 * math.cos(2 * w), 0.30 + 0.10 * math.sin(3 * w))) for w in (tau * i / 18 for i in range(19))], [0.40 + 0.12 * math.sin(tau * i / 18 + 0.6) for i in range(19)], 'knochen', 8, spitz=False); a.dreh([(1.40, 0.42), (1.15, 0.12), (0.86, 0.02)], 'pupille', 18, L @ M.Diagonal((1, 0.80, 1, 1)), innen=True); a.dreh([(0.95, 0.06), (0.86, 0.26), (0.52, 0.44), (0.0, 0.52)], 'auge', 16, L @ M.Diagonal((1.12, 0.86, 1, 1))); a.dreh([(0.15, 0.30), (0.13, 0.46), (0.0, 0.58)], 'pupille', 8, L @ M.Diagonal((1.0, 4.6, 1, 1)))
    # Brauenwulst mit Stacheln, Jochbogen, Nasenrücken
    BR_ = kurve([(s * 0.85, sk(-2.0), 6.65), (s * 2.1, sk(-0.75), 7.05), (s * 3.75, sk(0.15), 8.05), (s * 5.2, sk(1.9), 9.2), (s * 6.1, sk(4.4), 10.3)], 4); a.rohr(BR_, [0.26, 0.56, 0.80, 0.72, 0.12], 'knochen', 9, rau=0.05); [horn(a, [BR_[i], BR_[i] + V((s * 0.25, -0.1, 0.9)) * q, BR_[i] + V((s * 0.45, 0.75, 1.75)) * q], 0.34 * q, 0.03, 'horn', 7, 3) for i, q in ((5, 0.8), (9, 1.05), (13, 1.2))]
    a.rohr(kurve([(s * 2.6, sk(-1.0), 4.5), (s * 4.3, sk(0.9), 4.7), (s * 5.4, sk(3.4), 5.0), (s * 5.3, sk(6.0), 5.4)], 5), [0.42, 0.62, 0.72, 0.50], 'knochen', 9, rau=0.06); [horn(a, [(s * x, sk(y), z), (s * (x + 1.0 * q), sk(y + 0.7 * q), z - 0.1), (s * (x + 1.7 * q), sk(y + 1.9 * q), z + 0.5 * q)], 0.42 * q, 0.03, 'horn', 7, 3) for x, y, z, q in ((4.8, 1.6, 4.9, 0.8), (5.5, 3.3, 5.0, 1.15), (5.4, 5.2, 5.3, 1.5))]
    # Nüstern
    N_ = M.Translation((s * 1.10, sk(-5.34), 5.12)) @ V((s * 0.52, -0.80, 0.22)).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4(); N_ = N_ @ M.Rotation(s * 0.62, 4, 'Z'); a.dreh([(0.0, -0.02), (0.40, 0.0), (0.62, 0.02)], 'pupille', 14, N_ @ M.Diagonal((1.0, 0.34, 1, 1))); a.rohr([N_ @ V((0.64 * math.cos(w), 0.25 * math.sin(w) + 0.07 * math.cos(w), 0.10 + 0.12 * math.sin(w))) for w in (tau * i / 16 for i in range(17))], [0.13 + 0.09 * max(0, math.sin(tau * i / 16)) for i in range(17)], 'knochen', 7, spitz=False)   # dunkle, schräg stehende Schlitze
    # Große Hörner mit Goldreifen, kleine dahinter
    K = horn(a, [(s * 2.6, sk(5.0), 9.4), (s * 4.6, sk(7.2), 11.6), (s * 7.6, sk(8.0), 14.2), (s * 9.4, sk(6.4), 17.6), (s * 8.6, sk(3.6), 20.6)], 1.45, 0.10, 'horn', 14, 6, ringe=1, spitze='gluthorn', exp=0.9, wulst=0.07); [reif(a, K, t, 1.45 + (0.10 - 1.45) * t ** 0.9 + 0.06, h, 'gold', 18, zier=z) for t, h, z in ((0.12, 0.70, 10), (0.36, 0.40, 0), (0.58, 0.32, 0))]
    horn(a, [(s * 3.7, sk(5.6), 7.9), (s * 5.9, sk(7.4), 8.6), (s * 8.2, sk(7.6), 10.0), (s * 9.6, sk(6.2), 12.0)], 0.85, 0.05, 'horn', 10, 5, ringe=1, spitze='gold'); horn(a, [(s * 1.0, sk(5.8), 10.2), (s * 1.5, sk(8.0), 11.6), (s * 1.7, sk(9.2), 13.8)], 0.62, 0.04, 'horn', 8, 4, ringe=1, spitze='gold')
    # Zähne oben und unten
    for i, (y, x, l, r) in enumerate(((-5.15, 1.15, 1.7, 0.26), (-4.6, 1.85, 2.5, 0.36), (-3.7, 2.25, 1.5, 0.27), (-2.9, 2.32, 1.9, 0.30), (-2.1, 2.36, 1.3, 0.25), (-1.3, 2.50, 1.5, 0.26), (-0.5, 2.75, 1.1, 0.23), (0.3, 3.05, 0.9, 0.21))): horn(a, [(s * x, sk(y), 4.15), (s * (x + 0.10), sk(y - 0.12), 4.0 - l * 0.55), (s * (x - 0.05), sk(y + 0.18), 4.0 - l)], r, 0.03, 'zahn', 8, 3)
    for i, (y, x, l, r) in enumerate(((-4.7, 1.0, 1.7, 0.28), (-4.0, 1.65, 1.1, 0.24), (-3.2, 1.95, 1.4, 0.26), (-2.4, 2.1, 1.0, 0.22), (-1.6, 2.3, 1.2, 0.22), (-0.7, 2.6, 0.9, 0.20))): horn(a, [(s * x, sk(y), 0.95 + 0.07 * (y + 5)), (s * (x + 0.10), sk(y - 0.10), 1.0 + l * 0.55 + 0.07 * (y + 5)), (s * (x - 0.02), sk(y + 0.12), 1.0 + l + 0.07 * (y + 5))], r, 0.03, 'zahn', 8, 3)
    # Unterkiefer: je ein Ast, vorn zusammengewachsen
    a.rohr(kurve([(s * 0.35, sk(-5.1), 0.55), (s * 1.5, sk(-4.3), 0.60), (s * 2.3, sk(-2.2), 0.72), (s * 3.2, sk(0.4), 1.1), (s * 4.5, sk(3.4), 2.4), (s * 4.7, sk(5.4), 4.4)], 5), [0.52, 0.66, 0.70, 0.80, 0.90, 0.60], 'knochen', 11, rau=0.07); [horn(a, [(s * x, sk(y), z), (s * (x + 0.8), sk(y + 0.3), z - 0.35), (s * (x + 1.4), sk(y + 1.2), z - 0.2)], 0.34, 0.03, 'horn', 7, 3) for x, y, z in ((2.5, -1.6, 0.6), (3.6, 0.9, 1.1), (4.7, 3.2, 2.2))]
# Rachen: glühende Höhle, Lavastrom über den Kiefer in den See
loft(a, [[(b * math.cos(w), sk(y), zm + h * math.sin(w)) for w in (tau * j / 16 for j in range(16))] for y, b, zm, h in ((-3.6, 1.9, 2.5, 1.75), (-1.0, 2.35, 2.7, 1.8), (2.0, 2.7, 3.0, 1.7), (4.5, 1.7, 3.2, 1.1))], 'schlund', deckel=(False, True), zu=0.5)
FL = [(sk(3.5), 1.7, 1.9), (sk(0.0), 1.75, 1.7), (sk(-3.0), 1.35, 1.35), (sk(-4.9), 0.95, 1.15), (sk(-5.75), 1.0, 0.85), (sk(-6.1), 1.15, -0.2), (sk(-6.25), 1.3, -2.8)]; b_ = bmesh.new(); X = [[b_.verts.new((b * (j / 4 - 1), y - 0.10 * math.sin(pi * j / 8), z + 0.18 * math.sin(pi * j / 8))) for j in range(9)] for y, b, z in FL]
for A_, B2 in zip(X, X[1:]): [b_.faces.new((A_[j], B2[j], B2[j + 1], A_[j + 1])) for j in range(8)]
b_.normal_update(); a.nimm(b_, 'lava', zu=0.5)
# Stirnschmuck: goldene Krone mit Rubin, Risse im Schädel glühen
a.lage = T(0, sk(0.55), 8.75, 0, 0.62); a.platte([(-0.95, -0.9), (0.95, -0.9), (1.45, 0.5), (0.75, 1.0), (0.0, 2.6), (-0.75, 1.0), (-1.45, 0.5)], -0.4, 0.22, 'gold', T(0, 0, 0), fase=0.10); a.platte([(-0.68, -0.68), (0.68, -0.68), (1.08, 0.42), (0.55, 0.78), (0.0, 1.95), (-0.55, 0.78), (-1.08, 0.42)], 0.1, 0.32, 'obsidian', T(0, 0, 0), fase=0.06); a.kristall(0.52, 0.42, 'auge', T(0, 0.10, 0.28), 8, spitze=0.6); a.dreh([(0.52, 0.28), (0.62, 0.36), (0.50, 0.44)], 'gold', 14, T(0, 0.10, 0)); a.lage = M.Identity(4)
[horn(a, [(0, sk(y), z), (0, sk(y + 0.5), z + 1.0 * q), (0, sk(y + 1.5 * q), z + 1.9 * q)], 0.36 * q, 0.03, 'horn', 7, 3) for y, z, q in ((-5.35, 5.8, 0.95), (3.4, 9.9, 1.3), (5.6, 10.3, 1.5), (7.6, 9.8, 1.4))]
# Knochenplatten auf Schnauze und Stirn, Reihe auf dem Nasenrücken
def auf(x, y):   # Punkt und Normale auf dem Oberschädel
    from mathutils.bvhtree import BVHTree
    global _b
    if '_b' not in globals(): _b = BVHTree.FromPolygons(a.P[:NS], a.F[:FS])
    h = _b.ray_cast(V((x, y, 16)), V((0, 0, -1))); return h[0], h[1]
def schild(x, y, b, l, mat, hoch=0.16, w=0.0):
    p, n = auf(x, sk(y)); q = n.to_track_quat('Z', 'Y').to_matrix().to_4x4(); a.platte([(0, -l * 0.55), (b * 0.42, -l * 0.30), (b * 0.5, l * 0.10), (b * 0.26, l * 0.45), (-b * 0.26, l * 0.45), (-b * 0.5, l * 0.10), (-b * 0.42, -l * 0.30)], -0.25, hoch, mat, M.Translation(p) @ q @ M.Rotation(w, 4, 'Z'), fase=0.07)
for i, y in enumerate((-4.9, -4.15, -3.4, -2.65, -1.9, -1.1)): schild(0, y, 0.95 + 0.07 * i, 0.95, 'horn' if i % 2 == 0 else 'knochen', 0.24)
for s in (-1, 1):
    for i, y in enumerate((-4.6, -3.8, -3.0, -2.2, -1.4)): schild(s * (0.95 + 0.03 * i), y, 0.72, 0.86, 'knochen', 0.15, s * -0.25)
    for x, y, b in ((1.75, 1.5, 1.2), (2.9, 2.6, 1.3), (1.9, 2.9, 1.25), (0.75, 2.2, 1.1), (3.6, 4.1, 1.3), (2.7, 4.2, 1.2), (0.9, 3.6, 1.2), (1.6, 4.6, 1.3)): schild(s * x, y, b, b * 1.1, 'knochen', 0.17, s * -0.5)
# Kopf neigen: vom Boden der Arena aus sieht man Stirn und Augen
NEIG = M.Translation((0, 0, 0.8)) @ M.Rotation(math.radians(13), 4, 'X') @ M.Translation((0, 0, -0.8)); a.P[:] = [NEIG @ V(p) for p in a.P]
# Fels, auf dem der Schädel ruht: links und rechts Basaltstufen mit Gebeinen
for s in (-1, 1):
    for i in range(9): x = s * a.r.uniform(3.4, 8.6); y = a.r.uniform(1.0, 9.5); a.fels((a.r.uniform(2.4, 3.8), a.r.uniform(2.2, 3.4), a.r.uniform(2.4, 4.2)), 'unten' if i % 3 else 'glutbasalt', T(x, y, -3.4, a.r.random() * 6), fein=2)
    [a.quader((1.1, 1.1, h + 3.0), 'basalt', T(s * x, y, -3.0, 0.3 * i), fase=0.12, rau=0.04) for i, (x, y, h) in enumerate(((3.6, -0.3, -0.5), (4.7, 0.2, 0.2), (5.6, 1.2, -0.2), (6.4, 0.4, -0.9), (7.2, 2.0, 0.5), (8.1, 3.4, -0.3)))]

for b in BAUTEN: b.netz()
zaehle()
if WAS == 'schau':
    licht(2.2, ('b89a98', 0.9)); NUR = os.environ.get('NUR'); bogenfoto(f'{ZIEL}/a5_schau{os.environ.get("NR", "")}.jpg', NUR.split(',') if NUR else None, spalten=int(os.environ.get('SP', '3')), b=int(os.environ.get('B', '1500')), h=int(os.environ.get('H', '1000')))
else: K_ = int(os.environ.get('BILD', '4096')); B_ = backe('AR5', K_, rand=K_ // 512); ausgabe('AR5', B_, 'a5')   # PC 4096, Quest 2048 (ausgabe verkleinert)
