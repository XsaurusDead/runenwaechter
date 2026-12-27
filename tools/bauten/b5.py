# Bauten der Ebene 5: die Schwarze Festung im Lavasee. Aufruf: GRUPPE=b5 python3 b5.py [schau|backe]   (NUR=Tor,Schmiede · SICHT='[[von, nach]]')
#   b5   nah: Torhaus, Kettenbrücken, Kolossschmiede mit Fallhammer, Zahnrad und Gießkran, Seelenkerker mit Brunnen und Galgen, Wachhaus, Wächterstatue, Laterne, Bodenmedaillon
#   b5f  fern: Zitadelle, drei Türme, Viadukt der Ringmauer (b5_fern.py)
# Ursprung der nahen Stücke: Boden der Insel (z = 0), der Lavaspiegel liegt dort bei z = -4,6 (Torhaus -5,2). Ferne Stücke stehen auf dem Lavaspiegel (z = 0).
from hausteile import *
import zeichen as Z, numpy as np
WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'; NUR = set((os.environ.get('NUR') or '').split(',')) - {''}; GRUPPE = os.environ.get('GRUPPE', 'b5')
def will(n): return not NUR or n in NUR

# ---- Bilder
def reihe(b, h, n, saat): q = Z.Blatt(b, h); r = random.Random(saat); L = r.sample(range(12), 12); [Z.rune(q, L[i % 12], (i + 0.5) / n, 0.5, 0.72, 0.105 * h / b) for i in range(n)]; return q.feld(1.0)
def saeule(b, h, n, saat): q = Z.Blatt(b, h); r = random.Random(saat); L = r.sample(range(12), 12); [Z.rune(q, L[i % 12], 0.5, (i + 0.5) / n, 0.66 / n, 0.10) for i in range(n)]; return q.feld(1.0)
def spiegel(l): return l + [(1 - x, y) for x, y in l[::-1]]
def drachenwappen(q):   # Drachenkopf von vorn mit Hörnern (wie in der Arena, a5.py)
    H = [(0.44, 0.40), (0.33, 0.33), (0.22, 0.20), (0.20, 0.06), (0.28, 0.17), (0.40, 0.25), (0.47, 0.30)]
    for s in (0, 1): f = (lambda l: [(1 - x, y) for x, y in l]) if s else (lambda l: l); q.flaeche(f(H)); q.flaeche(f([(0.36, 0.42), (0.20, 0.40), (0.08, 0.30), (0.16, 0.45), (0.34, 0.50)])); q.flaeche(f([(0.38, 0.52), (0.24, 0.56), (0.15, 0.52), (0.24, 0.62), (0.40, 0.60)]))
    q.flaeche(spiegel([(0.50, 0.28), (0.42, 0.34), (0.35, 0.44), (0.38, 0.56), (0.42, 0.68), (0.45, 0.80), (0.50, 0.84)]))
    for s in (0, 1): f = (lambda l: [(1 - x, y) for x, y in l]) if s else (lambda l: l); q.flaeche(f([(0.385, 0.47), (0.47, 0.53), (0.455, 0.56), (0.40, 0.53)]), 0); q.flaeche(f([(0.455, 0.735), (0.475, 0.70), (0.48, 0.75)]), 0)
    q.linie([(0.5, 0.36), (0.5, 0.62)], 0.012, 0)
def hammerzeichen(q): q.kreis(.5, .5, .46, .03); q.flaeche([(.24, .24), (.76, .24), (.80, .32), (.80, .44), (.74, .50), (.26, .50), (.20, .44), (.20, .32)]); q.linie([(.5, .48), (.5, .84)], .07); q.linie([(.40, .84), (.60, .84)], .05)
def auge(q): q.kreis(.5, .5, .46, .03); q.linie([(.16, .5), (.33, .34), (.5, .29), (.67, .34), (.84, .5), (.67, .66), (.5, .71), (.33, .66)], .03, zu=True); q.flaeche([(.5, .33), (.56, .5), (.5, .67), (.44, .5)]); [q.linie([(x, .80), (x, .90)], .025) for x in (.36, .5, .64)]
def bildvon(n, fn, k=768): q = Z.Blatt(k); fn(q); return bild(n, q.feld(1.0))
G_REIHE, G_SAEULE, G_WAPPEN, G_HAMMER, G_AUGE = bild('reihe', reihe(2048, 256, 12, 3)), bild('saeule', saeule(256, 1536, 7, 8)), bildvon('wappen', drachenwappen, 1024), bildvon('hammer', hammerzeichen), bildvon('auge5', auge)
def rad5(q):   # Bodenmedaillon: Ringe, Runenkranz, Drachenkopf in der Mitte
    [q.kreis(.5, .5, r_, .008) for r_ in (.485, .465, .37, .355, .20)]
    for i in range(16): w = tau * i / 16; Z.rune(q, (i * 5) % 12, .5 + cos(w) * .417, .5 + sin(w) * .417, .066, .06)
    for i in range(8): w = tau * (i + .5) / 8; P = lambda r_, d: (.5 + cos(w + d) * r_, .5 + sin(w + d) * r_); q.linie([P(.20, 0), P(.27, .16), P(.355, 0), P(.27, -.16)], .007, zu=True)
q_ = Z.Blatt(1536); rad5(q_); k_ = Z.Blatt(560); drachenwappen(k_); F_ = q_.feld(1.0).copy(); F_[488:1048, 488:1048] = np.maximum(F_[488:1048, 488:1048], k_.feld(0.8)); G_RAD = bild('rad5', F_)
def fahne5(rot, gold, zeichen, name):
    b, h = 512, 1280; g = Z.Blatt(b, h); k = Z.Blatt(512); zeichen(k); K = k.feld(0.8); M_ = np.zeros((h, b), np.float32); M_[250:762, :] = K
    g.linie([(0.055, 0.0), (0.055, 0.86), (0.5, 0.985), (0.945, 0.86), (0.945, 0.0)], 0.034); g.linie([(0.12, 0.0), (0.12, 0.845), (0.5, 0.95), (0.88, 0.845), (0.88, 0.0)], 0.012); g.linie([(0.0, 0.05), (1.0, 0.05)], 0.05); [Z.rune(g, i * 5 + 1, 0.17 + i * 0.165, 0.115, 0.055, 0.016) for i in range(5)]
    for i in range(7): x = 0.20 + 0.10 * i; o = 0.68 + 0.05 * abs(i - 3) / 3; g.flaeche([(x - 0.045, 0.83), (x - 0.03, o + 0.06), (x + 0.012, o), (x + 0.028, o + 0.07), (x + 0.045, 0.83)])
    G_ = np.clip(g.feld(0.8) + M_, 0, 1)[..., None]; y, x = np.mgrid[0:h, 0:b]; f = 0.72 + 0.20 * np.sin(x / b * 27 + 0.8 * np.sin(y / h * 5)) + 0.08 * np.random.default_rng(1).random((h, b)); r_ = np.array(rot) * f[..., None] * (1.05 - 0.45 * (y / h)[..., None]); g_ = np.array(gold) * (0.75 + 0.3 * f[..., None]); return buntbild(name, np.clip(r_ * (1 - G_) + g_ * G_, 0, 1))
M_FAHNE, M_FAHNEV = fahne5([0.60, 0.045, 0.05], [0.94, 0.64, 0.22], drachenwappen, 'fahne5'), fahne5([0.20, 0.07, 0.42], [0.82, 0.70, 1.0], auge, 'fahnev')
def schuppenbild(b=1024, h=512, nx=12, ny=5):   # Reihen von Drachenschuppen (a5.py)
    y, x = np.mgrid[0:h, 0:b].astype(np.float32); u, v = x / b * nx, y / h * ny; H_ = np.zeros((h, b), np.float32); Z_ = np.zeros((h, b), np.float32); R_ = np.random.default_rng(4).random((ny + 4, nx + 4))
    for j in range(-2, ny + 1):
        a = u + 0.5 * (j % 2); i = np.floor(a); du = a - i - 0.5; t = (v - j) / 1.7; w = 0.5 * np.sqrt(np.clip(1 - np.clip((t - 0.45) / 0.55, 0, 1) ** 2.1, 0, 1)); d = np.maximum(np.abs(du) - w, t - 1); k = np.clip(1 - (d + 0.02) / 0.03, 0, 1) * (t > 0) * (t < 1.02); q = 0.25 + 0.75 * np.clip(t, 0, 1) - 0.9 * np.abs(du) ** 2 * 1.4; H_ = H_ * (1 - k) + q * k; Z_ = Z_ * (1 - k) + R_[(j + 2) % (ny + 4), (i.astype(int)) % nx] * k
    return H_, Z_
S_H, S_Z = schuppenbild(); G_SCHUPPE = bild('schuppe', S_H[::-1])
def schuppenfarbe(dunkel, hell, rand):
    d, h_, r_ = [np.array([int(q[i:i + 2], 16) / 255 for i in (0, 2, 4)]) for q in (dunkel, hell, rand)]; k = np.clip(S_H * 1.05, 0, 1)[..., None]; F_ = d * (1 - k) + h_ * k; F_ = F_ * (0.72 + 0.56 * S_Z[..., None]); g = np.clip((S_H - 0.86) / 0.1, 0, 1)[..., None]; return np.clip(F_ * (1 - g * 0.55) + r_ * g * 0.55, 0, 1)[::-1]
M_ROT, M_VIO = buntbild('dachrot', schuppenfarbe('38080a', 'b8342a', 'ffb458')), buntbild('dachvio', schuppenfarbe('180a34', '583a9c', 'c8a0ff'))

# ---- Stoffe (Tonwerte wie die Arena)
BASALT = [(0, '1f1b26'), (0.4, '383143'), (0.75, '584e62'), (1, '80728a')]; ASCHE = ('5a4c4a', '86726a', 0.10, 0.4); GLUTR = [(0, 'ff5a10'), (0.5, 'ff8a24'), (1, 'ffd070')]; OBS = [(0, '0f0c16'), (0.5, '241d32'), (0.85, '3e3254'), (1, '62507c')]
st = dict(stueck=0.20, kante=('dcc4c4', 0.55), fuge=('050308', 0.8), belag=ASCHE, relief=0.65, tiefe=0.06)
stoff('basalt', BASALT, 0.8, **st); stoff('quader', BASALT, 0.8, **{**st, 'ziegel': (1.10, 0.54, 0.024, 0.55, 'G')}); stoff('quaderx', BASALT, 0.8, **{**st, 'ziegel': (1.10, 0.54, 0.024, 0.55)}); stoff('sockel', [(0, '241a20'), (0.5, '40302f'), (1, '644a48')], 0.8, **{**st, 'belag': None, 'kante': ('ff9a50', 0.5), 'verlauf': (-2.2, -5.4, 'b04014'), 'ziegel': (1.30, 0.66, 0.03, 0.55, 'G'), 'ader': ('ff9a40', 0.012, 0.6, 0.8, 'e84c0c')})
stoff('fernstein', BASALT, 0.6, **{**st, 'belag': None, 'verlauf': (3.4, -0.4, 'c04a16'), 'ziegel': (1.60, 0.80, 0.03, 0.55, 'G')}); stoff('fernglatt', BASALT, 0.6, **{**st, 'belag': None, 'verlauf': (3.4, -0.4, 'c04a16')})
stoff('obsidian', OBS, 1.0, stueck=0.16, kante=('b8a0d8', 0.65), fuge=('000002', 0.8), glanz=('6c5a90', 0.45, '07050c'), relief=0.35, tiefe=0.03)
stoff('gold', [(0, '7c4810'), (0.5, 'c48a28'), (1, 'f8cc64')], 1.5, stueck=0.18, kante=('fff0b8', 0.9), fuge=('200c02', 0.8), glanz=('ffe49c', 0.75, '562c08'), relief=0.4, tiefe=0.03); stoff('granat', [(0, '3c0408'), (0.5, '861018'), (1, 'd03828')], 1.6, stueck=0.2, kante=('ffb09c', 0.55), fuge=('0c0002', 0.75), relief=0.4, tiefe=0.03)
stoff('knochen', [(0, '6e5236'), (0.3, 'a07c54'), (0.65, 'd0ae7c'), (1, 'f0dcb0')], 0.6, stueck=0.10, koerner=0.5, kante=('fff4d4', 0.6), fuge=('1c0c06', 0.85), fugenweite=0.8, ader=('5a3820', 0.016, 0.55, 0.8), relief=0.8, tiefe=0.08)
stoff('haut', [(0, '1a0206'), (0.45, '560a10'), (0.8, '9a1c16'), (1, 'd0482c')], 0.28, streck=(1, 1, 0.35), stueck=0.05, kante=('ff9c60', 0.5), fuge=('120004', 0.6), ader=('ff9a50', 0.022, 0.55, 0.35, 'ff5410'), relief=0.7, tiefe=0.08); stoff('horn', [(0, '181118'), (0.35, '32262e'), (0.7, '544044'), (1, '88685a')], 0.7, streck=(1, 1, 0.5), stueck=0.10, kante=('e8b088', 0.5), fuge=('040204', 0.85), fugenweite=0.9, relief=0.9, tiefe=0.09); stoff('gluthorn', [(0, '2c1210'), (0.35, '5c2414'), (0.7, 'b04a18'), (1, 'ff9a40')], 0.5, stueck=0.08, kante=('ffd090', 0.6), fuge=('100402', 0.7), ader=('ffc060', 0.03, 1.0, 0.8, 'ff7418'), glut=('501404', 'c04008'), relief=0.8, tiefe=0.08)
for n_, M_, kf in (('dachrot', M_ROT, 'f8c078'), ('dachvio', M_VIO, 'd8b8ff')): stoff(n_, BASALT, 0.8, stueck=0.12, kante=(kf, 0.35), fuge=('0c0204', 0.8), gemaelde=dict(farbe=M_, deck=1.0, hoehe=G_SCHUPPE, tiefe=1.6, rand='REPEAT'), relief=0.8, tiefe=0.07)
gl_ = dict(farbe='ffc070', tiefe=0.9, glut='ff6e18', deck=0.95); gv = dict(farbe='d8b8ff', tiefe=0.9, glut='7c40f0', deck=0.95); ob = dict(kante=('b8a0d8', 0.5), fuge=('000002', 0.8), relief=0.35, tiefe=0.03)
stoff('runen', OBS, 1.0, gravur=dict(bild=G_REIHE, **gl_), **ob); stoff('runen_h', OBS, 1.0, gravur=dict(bild=G_SAEULE, **gl_), **ob); stoff('runen_v', OBS, 1.0, gravur=dict(bild=G_REIHE, **gv), **ob); stoff('wappen', [(0, '3c0408'), (0.5, '7c0e16'), (1, 'b42820')], 1.2, kante=('ffb09c', 0.4), fuge=('0c0002', 0.75), relief=0.4, tiefe=0.03, gravur=dict(bild=G_WAPPEN, farbe='f4c050', tiefe=-0.8, glut='7a3a04', deck=0.97))
stoff('hammerbild', OBS, 1.2, gravur=dict(bild=G_HAMMER, **gl_), **ob); stoff('augenbild', OBS, 1.2, gravur=dict(bild=G_AUGE, **gv), **ob); stoff('medaillon', [(0, '1c1822'), (0.5, '35303e'), (1, '5c5264')], 0.8, stueck=0.1, kante=('d8c0c8', 0.4), fuge=('050308', 0.7), relief=0.5, tiefe=0.04, gravur=dict(bild=G_RAD, farbe='ffb860', tiefe=0.9, glut='f0560c', deck=0.95))
for n_, M_ in (('fahne', M_FAHNE), ('fahnev', M_FAHNEV)): stoff(n_, [(0, '5c0408'), (1, 'a01018')], 1.0, stueck=0, kante=('ff9080', 0.1), fuge=('100002', 0.6), relief=0.3, tiefe=0.03, gemaelde=dict(farbe=M_, deck=0.97))
stoff('eisen', [(0, '1b171e'), (0.5, '3c343e'), (1, '766a6c')], 1.6, stueck=0.22, kante=('f0b888', 0.8), fuge=('020102', 0.8), glanz=('94807c', 0.5, '0a0608'), relief=0.5, tiefe=0.03); stoff('stahl', [(0, '3a3a44'), (0.5, '6c6e7c'), (1, 'b4b8c4')], 1.2, stueck=0.12, kante=('ffffff', 0.8), fuge=('08080c', 0.8), glanz=('dfe6f4', 0.6, '1a1a22'), relief=0.4, tiefe=0.03)
hz_ = dict(stueck=0.28, kante=('d09468', 0.45), fuge=('0c0604', 0.8), fugenweite=0.3, relief=0.7, tiefe=0.05); stoff('kohlholz', [(0, '1c1210'), (0.4, '3a2620'), (0.75, '5e4032'), (1, '86604a')], 1.6, streck=(3.2, 3.2, 0.5), **hz_); stoff('kohlholzx', [(0, '1c1210'), (0.4, '3a2620'), (0.75, '5e4032'), (1, '86604a')], 1.6, streck=(0.5, 3.2, 3.2), **hz_)
stoff('lava', GLUTR, 0.9, stueck=0.04, kante=('fff0b0', 0.4), fuge=('a02c04', 0.4), glut=('ff4a08', 'ffc050'), relief=0.7, tiefe=0.08); stoff('schlund', [(0, '3c0c04'), (0.5, '7c1c06'), (1, 'd84c10')], 0.6, fuge=('140200', 0.6), fugenweite=1.2, glut=('4c0e02', 'c03808'), ader=('ffb050', 0.03, 1.0, 0.7, 'ff7a1c'), relief=0.8, tiefe=0.1)
stoff('fenster', [(0, 'ff7a18'), (1, 'ffd070')], 1.0, glut=('f05c08', 'ffbc40')); stoff('seele', [(0, '6a30e0'), (0.5, 'a070ff'), (1, 'e8d8ff')], 1.0, glut=('5a20e0', 'c8a0ff'), relief=0.3, tiefe=0.03); stoff('kohle', [(0, '14100f'), (0.5, '2c2624'), (1, '4c4240')], 3.0, stueck=0.2, kante=('ffb060', 0.4), fuge=('000000', 0.8), ader=('ff9a3c', 0.05, 0.9, 1.6, 'ff7a1c'), relief=0.8, tiefe=0.05)

# ---- Bauglieder
def horn(a, P, r0, r1, mat='horn', n=8, teil=5, lage=None, spitze=None, exp=0.8, wulst=0.05, ringe=True, art=None, vor=4):
    K = kurve(P, teil); k = len(K); R = [r0 + (r1 - r0) * (i / (k - 1)) ** exp for i in range(k)]
    if ringe: R = [r * (1 + wulst * (1 if (i % 2) else -0.4) * (1 - i / k)) for i, r in enumerate(R)]
    s = int(k * 0.72) if spitze else k
    with a.gleich(art or ('horn', mat, round(r0, 2), len(P)), vor):
        a.rohr(K[:s + (1 if spitze else 0)], R[:s + (1 if spitze else 0)], mat, n, lage)
        if spitze: a.rohr(K[s - 1:], [q * 1.02 for q in R[s - 1:]], spitze, n, lage)
def hornkrone(a, r, z, n, h, d=0.3, mat='horn', spitze=None, lage=None, w0=0.0, aus=0.35, ein=0.45, art=None):   # Hörner rundum, erst nach außen, dann nach innen gebogen
    for i in range(n): w = w0 + tau * i / n; L = (lage or M.Identity(4)) @ M.Rotation(w, 4, 'Z'); horn(a, [(r, 0, z - 0.2), (r + aus * h * 0.5, 0, z + h * 0.22), (r + aus * h * 0.52, 0, z + h * 0.6), (r + (aus - ein) * h * 0.5, 0, z + h)], d, 0.02, mat, 7, 4, L, spitze, art=art or ('krone', r, h, d), vor=4)
def kette(a, p, q, durch=0.3, mat='eisen', d=0.05, g=0.30, vor=2):   # Kette aus Ringgliedern von p nach q
    p, q = V(p), V(q); l = (q - p).length; n = max(2, round(l / (g * 0.72)))
    for i in range(n):
        f = lambda t: p.lerp(q, t) - V((0, 0, durch * 4 * t * (1 - t))); A, B = f(i / n), f((i + 1) / n); m = (A + B) / 2; L = M.Translation(m) @ (B - A).to_track_quat('X', 'Z').to_matrix().to_4x4() @ M.Rotation((i % 2) * pi / 2, 4, 'X')
        with a.gleich(('glied', mat, g), vor): a.rohr([(cos(w) * g * 0.5, sin(w) * g * 0.28, 0) for w in [tau * k / 8 for k in range(9)]], d, mat, 4, L, spitz=False)
def banner(a, b, h, L, mat='fahne', vor=1):
    with a.gleich(('banner', mat, b, h), vor):
        a.rohr([(-b / 2 - 0.16, 0, 0), (b / 2 + 0.16, 0, 0)], 0.055, 'gold', 6, L); [a.kristall(0.10, 0.26, 'granat', L @ T(s * (b / 2 + 0.16), 0, 0, 0, 0, s * pi / 2), 6) for s in (-1, 1)]; n = 7
        P = [[(-b / 2 + b * i / 4, -0.06 - 0.05 * h / 3 * math.sin(j * 0.95 + i * 0.8) * (j / n), -h * (j / n) * (1.0 if i % 4 == 2 else 0.985 - 0.10 * abs(i - 2) / 2 * (j == n))) for i in range(5)] for j in range(n + 1)][::-1]; G = [[(i / 4, j / n) for i in range(5)] for j in range(n + 1)]; gitter(a, P, G, mat, L); gitter(a, [z_[::-1] for z_ in P], [z_[::-1] for z_ in G], mat, L)
def schlitz(a, L, h=1.5, b=0.34, glas='fenster', rahmen='obsidian', vor=2):   # schmales Spitzbogenfenster
    with a.gleich(('schlitz', h, b, glas, rahmen), vor): bo = spitzbogen(b / 2, 0, h * 0.7, h, 4); a.scheibe(bo, -0.02, glas, L); a.leiste(bo, [(-0.02, 0.0), (-0.02, -0.12), (0.10, -0.17), (0.17, -0.10), (0.17, 0.04)], rahmen, lage=L); a.quader((b + 0.5, 0.26, 0.13), rahmen, L @ T(0, -0.05, -0.13), fase=0.03)
def grossfenster(a, L, b=1.5, h=2.8, glas='fenster', rahmen='obsidian', vor=2):   # Maßwerk mit Mittelstab
    with a.gleich(('gfen', b, h, glas), vor):
        bo = spitzbogen(b / 2, 0, h * 0.62, h, 6); a.scheibe(bo, -0.02, glas, L); a.leiste(bo, [(-0.02, 0.02), (-0.02, -0.16), (0.12, -0.24), (0.24, -0.14), (0.24, 0.04)], rahmen, lage=L); a.quader((0.10, 0.12, h * 0.94), rahmen, L @ T(0, -0.07, 0), fase=0.02)
        for s in (-1, 1): a.leiste(spitzbogen(b * 0.22, 0, h * 0.42, h * 0.60, 4), [(-0.01, 0.0), (-0.01, -0.10), (0.05, -0.10), (0.05, 0.0)], rahmen, lage=L @ T(s * b / 4, 0, 0))
        a.quader((b + 0.8, 0.40, 0.18), rahmen, L @ T(0, -0.10, -0.18), fase=0.04)
def turm5(a, art, r0, r1, z0, z1, mat='quader', n=12, lage=None, hoch=1.62, vor=4): k = (r1 - r0) / (z1 - z0); mantel(a, art, lambda z: r0 + (z - z0) * k, z0, z1, mat, n, hoch, 2, 2, vor=vor, lage=lage)
def gesims(a, art, r, z, n=16, lage=None, h=0.4, aus=0.22, mat='obsidian', gold=True):
    ringprofil(a, art, [(r - 0.02, z), (r + aus * 0.6, z + h * 0.15), (r + aus, z + h * 0.4), (r + aus, z + h * 0.8), (r - 0.05, z + h)], mat, n, lage)
    if gold: ringprofil(a, art + 'g', [(r + aus - 0.02, z + h * 0.45), (r + aus + 0.05, z + h * 0.5), (r + aus + 0.05, z + h * 0.66), (r + aus - 0.02, z + h * 0.7)], 'gold', n, lage)
def runenring(a, art, r, z, h, n=8, lage=None, mat='runen'):   # Runenband um einen Turm
    for i in range(n):
        W = [tau * (i + k / 2) / n for k in range(3)]
        with a.gleich((art, r, h), 1): gitter(a, [[(cos(w) * r, sin(w) * r, z + v * h) for w in W] for v in (0, 1)], [[(k / 2, v) for k in range(3)] for v in (0, 1)], mat, lage)
    ringprofil(a, art + 'o', [(r - 0.05, z + h), (r + 0.10, z + h + 0.04), (r + 0.10, z + h + 0.16), (r - 0.08, z + h + 0.2)], 'gold', 16, lage); ringprofil(a, art + 'u', [(r - 0.08, z - 0.2), (r + 0.10, z - 0.16), (r + 0.10, z - 0.04), (r - 0.05, z)], 'gold', 16, lage)
def schuppendach(a, art, r, z, h, mat='dachrot', n=14, lage=None, p=1.5, ueber=0.45, rippen=7, spitz=True, reihen=None):
    dach(a, art, r, z, h, mat, n, reihen or max(5, round(h / 0.8)), p=p, ueber=ueber, lage=lage, unter='kohlholz', stufe=0.08)
    for i in range(rippen): w = tau * i / rippen; R = lambda t: 0.05 + (r + ueber - 0.05) * (1 - t) ** p; horn(a, [(R(0) + 0.35, 0, z - 0.05), (R(0.08) + 0.12, 0, z + h * 0.08), (R(0.3) + 0.08, 0, z + h * 0.3), (R(0.6) + 0.07, 0, z + h * 0.6), (R(0.95) + 0.05, 0, z + h * 0.95)], 0.13, 0.04, 'horn', 5, 3, (lage or M.Identity(4)) @ M.Rotation(w, 4, 'Z'), art=(art, 'rippe'), vor=2, ringe=False, exp=0.6)
    if spitz: spitze(a, z + h - 0.15, max(0.6, r * 0.32), 'gold', lage, kugel='granat')
def feuerkorb(a, L, s=1.0):
    with a.gleich(('korb', s), 1): a.dreh([(0.10 * s, 0), (0.20 * s, 0.06 * s), (0.12 * s, 0.22 * s), (0.42 * s, 0.42 * s), (0.62 * s, 0.72 * s), (0.70 * s, 0.80 * s), (0.58 * s, 0.80 * s), (0.36 * s, 0.56 * s)], 'eisen', 10, L); a.dreh([(0.56 * s, 0.72 * s), (0.28 * s, 0.88 * s), (0, 0.92 * s)], 'kohle', 10, L); [horn(a, [(0.52 * s, 0, 0.62 * s), (0.80 * s, 0, 0.80 * s), (0.82 * s, 0, 1.15 * s), (0.66 * s, 0, 1.40 * s)], 0.07 * s, 0.01, 'gold', 5, 3, L @ M.Rotation(tau * i / 6, 4, 'Z'), art=('korbdorn', s), vor=2, ringe=False) for i in range(6)]
def quaderbau(a, art, b, l, z0, z1, mat='quader', lage=None, seiten=(0, 1, 2, 3), feld=2.1, vor=4):
    L0 = lage or M.Identity(4)
    for k in seiten: w = (b, l, b, l)[k]; d = (l, b, l, b)[k] / 2; wand(a, art, w, z1 - z0, mat, L0 @ M.Rotation(k * pi / 2, 4, 'Z') @ T(0, -d, 0), feld, vor, z0=z0)
def eckpfeiler(a, b, l, z0, z1, d=0.5, mat='obsidian', lage=None, h=1.1):
    n = max(1, round((z1 - z0) / h)); hh = (z1 - z0) / n
    for sx in (-1, 1):
        for sy in (-1, 1):
            for i in range(n):
                with a.gleich(('eckpf', d, round(hh, 2)), 3): q = d * (1.0 if i % 2 else 1.14); a.quader((q, q, hh - 0.02), mat, (lage or M.Identity(4)) @ T(sx * b / 2, sy * l / 2, z0 + i * hh), fase=0.05)
def fallgitter(a, b, h, L, unten=0.0, mat='eisen'):
    n = max(3, round(b / 0.42)); [a.quader((0.09, 0.09, h), mat, L @ T(-b / 2 + b * (i + .5) / n, 0, unten), fase=0.02) for i in range(n)]; [a.quader((b, 0.07, 0.10), mat, L @ T(0, 0, unten + h * q), fase=0.02) for q in (0.12, 0.42, 0.72, 0.95)]; [a.kristall(0.075, 0.3, mat, L @ T(-b / 2 + b * (i + .5) / n, 0, unten, 0, pi), 4) for i in range(n)]
def drachenmaske(a, L, s=1.0, mat='obsidian'):   # Drachenkopf aus Stein, schaut nach -y; Ursprung Mitte der Stirn
    P = lambda *p: tuple(q * s for q in p)
    a.platte([P(x, y) for x, y in ((-0.9, 0.55), (-1.05, 0.1), (-0.72, -0.55), (-0.42, -1.25), (0.42, -1.25), (0.72, -0.55), (1.05, 0.1), (0.9, 0.55), (0.35, 0.85), (-0.35, 0.85))], 0, 0.55 * s, mat, L @ T(0, 0.1, 0, 0, pi / 2), fase=0.14 * s, rau=0.02); a.platte([P(x, y) for x, y in ((-0.34, 0.5), (-0.46, -0.3), (-0.34, -1.2), (0.34, -1.2), (0.46, -0.3), (0.34, 0.5))], 0, 0.5 * s, mat, L @ T(0, -0.4 * s, 0, 0, pi / 2), fase=0.12 * s, rau=0.02)
    for q in (-1, 1):
        a.kristall(0.17 * s, 0.14 * s, 'fenster', L @ T(q * 0.56 * s, -0.52 * s, -0.02 * s, 0, pi / 2), 6); a.quader((0.62 * s, 0.3 * s, 0.18 * s), mat, L @ T(q * 0.55 * s, -0.56 * s, 0.16 * s, 0, 0, q * 0.35), fase=0.06 * s); a.kristall(0.07 * s, 0.1 * s, 'schlund', L @ T(q * 0.17 * s, -0.9 * s, -0.95 * s, 0, pi / 2), 5)
        horn(a, [P(q * 0.7, -0.1, 0.45), P(q * 1.35, 0.05, 0.75), P(q * 1.75, -0.1, 1.45), P(q * 1.55, -0.35, 2.2)], 0.26 * s, 0.03, 'horn', 7, 4, L, art=('mh', s), vor=2); horn(a, [P(q * 0.95, -0.1, -0.1), P(q * 1.4, -0.1, -0.15), P(q * 1.6, -0.3, 0.2)], 0.15 * s, 0.02, 'horn', 6, 3, L, art=('mh2', s), vor=2, ringe=False)
        for i in range(3): a.kristall(0.075 * s, 0.34 * s, 'knochen', L @ T(q * (0.14 + 0.13 * i) * s, -0.72 * s + i * 0.12 * s, -1.2 * s, 0, pi), 5, spitze=0.5)

# ---- Torhaus am Ausgang des Gangs: zwei Türme aus dem Lavasee, Spitzbogen mit Drachenmaske, hochgezogenes Fallgitter. Durchfahrt 5,2 m breit
def tor():
    a = Bau('B5_Tor', 51, fern=1); R = 2.35; X = 5.15
    for s in (-1, 1):
        L = T(s * X, 0, 0); turm5(a, 'tfuss', R + 0.75, R + 0.12, -5.6, 0.2, 'sockel', 12, L); gesims(a, 'tg0', R + 0.12, 0.1, 16, L); turm5(a, 'tschaft', R + 0.08, R - 0.12, 0.45, 8.4, 'quader', 12, L); runenring(a, 'trune', R + 0.02, 6.1, 0.55, 8, L)
        kranz(a, 'tkrag', R + 0.12, 7.9, 12, (0.36, 0.7, 0.62), 'obsidian', L); ringprofil(a, 'tplatte', [(R - 0.1, 8.45), (R + 0.55, 8.5), (R + 0.6, 8.8), (R + 0.45, 8.95), (R - 0.4, 8.95)], 'obsidian', 16, L); mantel(a, 'tober', R + 0.36, 8.9, 10.6, 'quader', 12, 1.7, lage=L); gesims(a, 'tg2', R + 0.36, 10.5, 16, L); hornkrone(a, R + 0.32, 10.8, 8, 2.2, 0.27, 'horn', 'gluthorn', L, w0=pi / 8, aus=0.3, ein=0.6); schuppendach(a, 'tdach', R - 0.3, 10.8, 5.6, 'dachrot', 14, L, p=1.6, ueber=0.35, rippen=0)
        for w in (-pi / 2 - s * 0.55, -pi / 2 + s * 0.6): schlitz(a, L @ T(cos(w) * (R + 0.02), sin(w) * (R + 0.02), 2.9, w + pi / 2), 1.7); schlitz(a, L @ T(cos(w) * (R + 0.38), sin(w) * (R + 0.38), 9.2, w + pi / 2), 1.1, 0.3)
        banner(a, 1.25, 3.4, L @ T(-s * 0.25, -R - 0.16, 5.95)); feuerkorb(a, T(s * 3.15, -1.75, 0.0) @ T(0, 0, 0.72), 0.85); a.quader((0.9, 0.9, 0.4), 'obsidian', T(s * 3.15, -1.75, 0), fase=0.06); a.dreh([(0.34, 0.38), (0.26, 0.5), (0.22, 0.75)], 'eisen', 8, T(s * 3.15, -1.75, 0))
    # Bogen: Leibung, Stirn, Aufbau mit Zinnenhörnern
    W = 2.6; bo = spitzbogen(W, 0, 3.7, 6.1, 7)
    for y, f in ((-1.1, False), (1.1, True)): a.wandloch(bo, -X, X, 0, 8.6, y, 'quaderx', T(0, 0, 0)) if not f else a.wandloch(bo, -X, X, 0, 8.6, -y, 'quaderx', T(0, 0, 0, pi))
    a.leiste(bo, [(0.0, 1.12), (0.0, -1.12), (0.07, -1.12), (0.07, 1.12)], 'basalt'); a.leiste(bo, [(-0.04, -1.0), (-0.04, -1.32), (0.20, -1.42), (0.44, -1.32), (0.44, -1.0)], 'obsidian'); a.leiste(bo, [(0.46, -1.08), (0.46, -1.24), (0.56, -1.24), (0.56, -1.08)], 'gold')
    a.quader((2 * X - 2 * R + 1.4, 2.6, 0.4), 'obsidian', T(0, 0, 8.6), fase=0.07); 
    for i in range(5): horn(a, [(-2.2 + 1.1 * i, -0.9, 8.9), (-2.2 + 1.1 * i, -1.35, 9.4), (-2.2 + 1.1 * i, -1.25, 10.1), (-2.2 + 1.1 * i, -0.8, 10.7 + (0.7 if i == 2 else 0))], 0.22, 0.02, 'horn', 7, 4, None, 'gluthorn', art='torhorn')
    drachenmaske(a, T(0, -1.55, 7.55), 1.12); fallgitter(a, 5.0, 2.4, T(0, 0.35, 0), 3.95); [kette(a, (s * 1.9, 0.35, 8.5), (s * 1.9, 0.35, 6.3), 0.0) for s in (-1, 1)]; [kette(a, (s * 3.0, -1.5, 8.7), (s * 0.9, -2.0, 6.9), 0.35) for s in (-1, 1)]
    for s in (-1, 1): a.quader((0.5, 0.5, 3.6), 'obsidian', T(s * 2.86, -1.3, 0), fase=0.07); a.quader((0.36, 0.06, 2.2), 'runen_h', T(s * 2.86, -1.57, 0.7), fase=0, grav=None); a.quader((0.7, 0.7, 0.3), 'gold', T(s * 2.86, -1.3, 3.6), fase=0.05)
    return a
# ---- Kettenbrücke der Länge l (Lauffläche z = 0 an den Enden, Durchhang dh), Achse x. Pylone an den Enden, Tragketten, Hängeketten, Bohlen
def bruecke5(name, saat, l, dh):
    a = Bau(name, saat, fern=1); n = round(l / 0.46); f = lambda t: -dh * 4 * t * (1 - t); br = 3.0; H = 3.5
    for i in range(n):   # Bohlen
        t0, t1 = i / n, (i + 1) / n; x = l * ((t0 + t1) / 2 - .5); z = f((t0 + t1) / 2); nei = math.atan2(f(t1) - f(t0), l / n)
        with a.gleich('bohle', 9): a.quader((l / n - 0.05, br + a.r.uniform(-0.08, 0.14), 0.13), 'kohlholz' if i % 5 else 'eisen', T(x, 0, z - 0.13, 0, 0, -nei + a.r.gauss(0, 0.008)), fase=0.025, rau=0.012)
    for s in (-1, 1):
        y = s * (br / 2 - 0.02); K = [(l * (i / 14 - .5), y * 0.8, f(i / 14) - 0.24) for i in range(15)]; a.rohr(K, 0.09, 'eisen', 5); yk = s * (br / 2 + 0.16); hk = lambda t: 0.75 + (H - 0.75) * (2 * t - 1) ** 2
        m = round(l / 0.42)   # Tragkette
        for i in range(m):
            P_ = lambda t: V((l * (t - .5), yk, f(t) + hk(t))); A, B = P_(i / m), P_((i + 1) / m); L = M.Translation((A + B) / 2) @ (B - A).to_track_quat('X', 'Z').to_matrix().to_4x4() @ M.Rotation((i % 2) * pi / 2, 4, 'X'); g = (B - A).length * 1.36
            with a.gleich('tragglied', 3): a.rohr([(cos(w) * g * 0.5, sin(w) * g * 0.27, 0) for w in [tau * k / 8 for k in range(9)]], 0.055, 'eisen', 4, L, spitz=False)
        q = max(3, round(l / 1.35))
        for i in range(1, q): t = i / q; a.rohr([(l * (t - .5), yk, f(t) + hk(t)), (l * (t - .5), yk, f(t) - 0.05)], 0.03, 'eisen', 4); a.quader((0.16, 0.34, 0.2), 'gold', T(l * (t - .5), yk - s * 0.06, f(t) - 0.12), fase=0.03)
        a.rohr([(l * (i / 14 - .5), yk, f(i / 14) + 0.72) for i in range(15)], 0.035, 'eisen', 4)
        for e in (-1, 1):   # Pylone aus Horn und Obsidian
            with a.gleich('pylon', 1):
                L = T(e * (l / 2 + 0.05), s * (br / 2 + 0.42), 0); a.quader((0.85, 0.85, 0.42), 'obsidian', L, fase=0.07); a.quader((0.60, 0.60, 2.3), 'basalt', L @ T(0, 0, 0.42), fase=0.07, keil=(0.82, 0.82)); a.quader((0.72, 0.72, 0.26), 'gold', L @ T(0, 0, 2.0), fase=0.05); a.quader((0.66, 0.66, 0.8), 'obsidian', L @ T(0, 0, 2.7), fase=0.08); a.kristall(0.16, 0.5, 'fenster', L @ T(0, 0, 3.75), 6, spitze=0.4)
                [horn(a, [(cos(w) * 0.30, sin(w) * 0.30, 3.35), (cos(w) * 0.52, sin(w) * 0.52, 3.7), (cos(w) * 0.42, sin(w) * 0.42, 4.2), (cos(w) * 0.12, sin(w) * 0.12, 4.65)], 0.10, 0.012, 'horn', 5, 3, L, 'gluthorn', art='pylonhorn', ringe=False) for w in (pi / 4 + k * pi / 2 for k in range(4))]
    return a
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'b5_inseln.py')).read())
if GRUPPE == 'b5f': exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'b5_fern.py')).read())

if __name__ == '__main__':
    NAH = dict(Tor=tor, BrueckeA=lambda: bruecke5('B5_BrueckeA', 52, 9.3, 0.40), BrueckeB=lambda: bruecke5('B5_BrueckeB', 53, 15.4, 0.95), Schmiede=schmiede5, Hammerwerk=hammerwerk, Hammer=hammer5, Zahnrad=zahnrad, Kran=kran5, Tiegel=tiegel, Kerker=kerker, Brunnen=seelenbrunnen, Galgen=galgen, Wachhaus=wachhaus, Statue=statue5, Laterne=laterne5, Medaillon=medaillon)
    for n, f in (FERN if GRUPPE == 'b5f' else NAH).items():
        if will(n): f()
    fertig(GRUPPE, WAS, kante=4096, glutkante=2048)
