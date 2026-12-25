# Stoffe und Grundformen für die Häuser der Ebene 1 (dorf.py): Fachwerk, Bruchstein, Blockhaus, Ziegel, Schindeln, Reet, Fenster, Läden, Blumen.
# Wand steht in x/z, Schauseite nach -y (im Spiel +z), Außenfläche bei y = 0, Innenfläche bei y = WD. Raster 2 m, Wandhöhe WH.
import sys, os; sys.path.insert(0, os.environ.get('SCHLOSS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'schloss'))
from fein import *
import fein
Q = fein.MOBIL; PC = not Q; WH, WD = 3.12, 0.14; tauQ = lambda p, q: q if Q else p   # tauQ(PC, Brille)
RU = (lambda P, zu=True: rundung(P, 60, zu, 24)) if PC else (lambda P, zu=True: P)

# ---- Bilder: Jahresringe, Schnitzwerk, Sonne, Mond, Stern
def ringe(q): [q.kreis(0.5 + 0.012 * math.sin(i), 0.5 + 0.01 * math.cos(i * 2), 0.055 * i + 0.02, 0.014) for i in range(1, 9)]; [q.linie([(0.5, 0.5), (0.5 + 0.44 * math.cos(w), 0.5 + 0.44 * math.sin(w))], 0.010) for w in (0.4, 2.3, 4.4)]
def zopf(q): Z.flechtband(q, 0.5, 0.52, 10, 0.05, x0=0.0, x1=1.0); q.linie([(0, 0.08), (1, 0.08)], 0.03); q.linie([(0, 0.92), (1, 0.92)], 0.03)
def rosette(q):
    q.kreis(0.5, 0.5, 0.46, 0.03)
    for i in range(6): w = tau * i / 6; q.linie([(0.5 + 0.40 * t * math.cos(w + 0.42 * math.sin(pi * t)), 0.5 + 0.40 * t * math.sin(w + 0.42 * math.sin(pi * t))) for t in (k / 8 for k in range(9))], 0.022); q.linie([(0.5 + 0.40 * t * math.cos(w - 0.42 * math.sin(pi * t)), 0.5 + 0.40 * t * math.sin(w - 0.42 * math.sin(pi * t))) for t in (k / 8 for k in range(9))], 0.022)
def faecher(q):   # Fächerrosette, halbrund, wie an alten Fachwerkschwellen
    for r in (0.92, 0.80, 0.24): q.linie([(0.5 + 0.5 * r * math.cos(pi * t), 0.95 - r * 0.88 * math.sin(pi * t)) for t in (k / 24 for k in range(25))], 0.03)
    for i in range(9): w = pi * (i + 0.5) / 9; q.linie([(0.5 + 0.13 * math.cos(w), 0.95 - 0.22 * math.sin(w)), (0.5 + 0.39 * math.cos(w), 0.95 - 0.68 * math.sin(w))], 0.035)
G_RING, G_ZOPF, G_ROS, G_FAE = grav('ringe', 256, 256, ringe), grav('zopf', 1024, 128, zopf), grav('rosette', 256, 256, rosette), grav('faecher', 512, 288, faecher)

# ---- Stoffe
HO = [(0, '3a1f10'), (0.4, '6a3c1f'), (0.75, '925a2e'), (1, 'b67c44')]; hz = dict(stueck=0.30, koerner=0.35, kante=('e8b878', 0.6), kantenweite=0.02, fuge=('140904', 0.85), fugenweite=0.30, relief=0.55, tiefe=0.02, ader=('241007', 0.05, 0.6, 1.4))
hell = [(0, '7a4a24'), (0.4, 'a56e3a'), (0.75, 'c8935a'), (1, 'e2b880')]; L_ = (2.2, 2.2, 0.28); LQ = (0.28, 2.2, 2.2)
stoff('fach', HO, 1.5, streck=L_, **hz); stoff('fach_q', HO, 1.5, streck=LQ, **hz); stoff('hell', hell, 1.5, streck=L_, **hz); stoff('hell_q', hell, 1.5, streck=LQ, **hz); stoff('diele', [(0, '5a3218'), (0.4, '8a5228'), (0.75, 'ae713c'), (1, 'c88e54')], 1.5, streck=(0.26, 2.6, 2.6), **{**hz, 'stueck': 0.40}); stoff('diele_y', [(0, '6a4020'), (0.4, '965c30'), (0.75, 'b87c48'), (1, 'd09a62')], 1.5, streck=(2.6, 0.26, 2.6), **{**hz, 'stueck': 0.40}); stoff('wind', hell, 1.5, streck=(2.2, 0.55, 0.45), **hz)
stoff('fach_z', HO, 1.5, streck=LQ, **{**hz, 'gravur': dict(bild=G_ZOPF, farbe='e8b46a', tiefe=0.8, deck=0.75)}); stoff('fach_r', HO, 1.5, streck=L_, **{**hz, 'gravur': dict(bild=G_ROS, farbe='f0c078', tiefe=0.8, deck=0.8)}); stoff('fach_f', HO, 1.5, streck=LQ, **{**hz, 'gravur': dict(bild=G_FAE, farbe='f0c078', tiefe=0.8, deck=0.8)})
stoff('stamm', [(0, '4a2c18'), (0.4, '7c4d2a'), (0.75, 'a87040'), (1, 'cc9862')], 1.2, streck=(0.22, 1.8, 1.8), **{**hz, 'stueck': 0.4, 'ader': ('2a140a', 0.045, 0.75, 1.2)}); stoff('stamm_z', [(0, '4a2c18'), (0.4, '7c4d2a'), (0.75, 'a87040'), (1, 'cc9862')], 1.2, streck=(1.8, 1.8, 0.22), **{**hz, 'stueck': 0.4, 'ader': ('2a140a', 0.045, 0.75, 1.2)}); stoff('hirn', hell, 1.5, stueck=0.3, kante=('f4d8a8', 0.6), fuge=('241206', 0.7), relief=0.4, tiefe=0.015, gravur=dict(bild=G_RING, farbe='7a4a22', tiefe=0.6, deck=0.7))
pz = dict(stueck=0.10, koerner=0.55, kante=('fff8e4', 0.35), kantenweite=0.04, fuge=('5a4326', 0.75), fugenweite=0.42, relief=0.55, tiefe=0.03, fuss=('b0a070', 1.05, 0.55)); stoff('putz', [(0, 'd4bc90'), (0.45, 'ecdab4'), (1, 'faf0d8')], 0.9, ader=('b89a6a', 0.012, 0.55, 0.7), **pz)
stoff('putz_i', [(0, 'd8c094'), (0.45, 'ecd8ae'), (1, 'f8ebcc')], 0.9, **{**pz, 'relief': 0.35, 'fuss': None}); stoff('putz_s', [(0, 'c8b48c'), (0.45, 'e0cca4'), (1, 'f2e4c4')], 0.9, **{**pz, 'belag': ('4c6a20', '8fae3a', 0.10, 0.3)})
MO = ('3c5a18', '8aa838', 0.26, 0.45); st = dict(stueck=0.58, ton=0.05, kante=('f4ecd4', 0.55), kantenweite=0.035, fuge=('2a2418', 0.85), fugenweite=0.35, relief=0.75, tiefe=0.05); stoff('stein', [(0, '786c56'), (0.35, '9c8e72'), (0.7, 'bcac8a'), (1, 'd8c8a2')], 1.3, belag=MO, fuss=('5c6636', 0.45, 0.7), **st); stoff('hau', [(0, '9a8c70'), (0.4, 'b8a888'), (0.75, 'd2c4a2'), (1, 'e8dcc0')], 1.3, belag=(MO[0], MO[1], 0.12, 0.35), **{**st, 'stueck': 0.4})
stoff('klinker', [(0, '8a3c24'), (0.4, 'ac5432'), (0.75, 'c87048'), (1, 'de9464')], 1.4, stueck=0.1, kante=('f0c09a', 0.3), fuge=('cdb890', 0.9), relief=0.7, tiefe=0.03, ziegel=(0.23, 0.082, 0.010, 0.75)); stoff('backstein', [(0, '8a3c24'), (0.4, 'ac5432'), (0.75, 'c87048'), (1, 'de9464')], 1.8, stueck=0.8, ton=0.03, kante=('f4c8a4', 0.5), fuge=('3c2416', 0.85), relief=0.6, tiefe=0.03)
def lack(n, r, k='c89860'): stoff(n, r, 1.6, streck=L_, stueck=0.28, koerner=0.3, kante=(k, 0.75), kantenweite=0.016, fuge=('0c0a08', 0.8), fugenweite=0.25, relief=0.5, tiefe=0.018, ader=(r[0][1], 0.04, 0.4, 1.5))
lack('laden_t', [(0, '14606e'), (0.5, '22889a'), (1, '4ab4be')]); lack('laden_r', [(0, '8c2418'), (0.5, 'b83a26'), (1, 'd8644a')]); lack('laden_g', [(0, '3a5a1e'), (0.5, '58802c'), (1, '86ab4c')]); lack('laden_o', [(0, 'b85a16'), (0.5, 'dc7c28'), (1, 'f2a050')])
zg = dict(stueck=0.46, ton=0.022, koerner=0.4, kantenweite=0.016, fugenweite=0.16, relief=0.5, tiefe=0.02); stoff('ziegel_r', [(0, '8e2f1a'), (0.4, 'b8452a'), (0.75, 'd8643e'), (1, 'ee8c60')], 1.7, kante=('ffc49c', 0.55), fuge=('260a04', 0.9), belag=('56681e', 'a2b040', 0.05, 0.35), **zg); stoff('ziegel_g', [(0, '9a5c14'), (0.4, 'c4821e'), (0.75, 'e2a636'), (1, 'f6cc66')], 1.7, kante=('ffeab0', 0.55), fuge=('2c1604', 0.9), belag=('5a6c20', 'a8b444', 0.05, 0.35), **zg)
stoff('schuppe', [(0, '175064'), (0.4, '25788a'), (0.75, '3f9fa6'), (1, '78c8c0')], 1.7, kante=('c8f4e8', 0.6), fuge=('041820', 0.9), belag=('4c6a20', '94b03e', 0.05, 0.35), **{**zg, 'stueck': 0.60, 'ton': 0.05}); stoff('schindel', [(0, '5a4030'), (0.4, '80604a'), (0.75, 'a4836a'), (1, 'c4a68a')], 1.6, streck=(3.0, 0.32, 0.32), kante=('e8d0b0', 0.55), fuge=('140c06', 0.9), belag=('3c5e16', '92b23a', 0.20, 0.5), ader=('2c1c10', 0.04, 0.5, 1.6), **zg)
stoff('reet', [(0, '8e6a2c'), (0.4, 'c09644'), (0.75, 'e2bc66'), (1, 'f8dc94')], 2.0, streck=(4.5, 0.5, 0.5), stueck=0.35, koerner=0.6, kante=('fae6a8', 0.5), kantenweite=0.02, fuge=('241604', 0.85), fugenweite=0.25, relief=1.0, tiefe=0.05, belag=('5a701e', '9cb03c', 0.06, 0.3), ader=('5a3e14', 0.05, 0.7, 2.6))
stoff('moos', [(0, '34541a'), (0.5, '5c8428'), (1, 'a0be4a')], 5.0, stueck=0.3, kante=('d8f088', 0.25), relief=1.2, tiefe=0.05); stoff('gold', [(0, '8a5a16'), (0.5, 'cc9630'), (1, 'f4d070')], 1.6, stueck=0.12, kante=('fff4c0', 0.85), kantenweite=0.02, fuge=('2a1606', 0.8), relief=0.3, glanz=('ffe9a0', 0.6, '5a3208')); stoff('eisen', [(0, '26262c'), (0.5, '44444e'), (1, '70707c')], 2.2, stueck=0.2, kante=('c8ccd8', 0.7), kantenweite=0.012, fuge=('060608', 0.8), relief=0.4)
stoff('seil', [(0, '8a6a38'), (1, 'd8b878')], 6.0, stueck=0.2, relief=0.6); stoff('horn', [(0, '8a6a48'), (0.5, 'b89a70'), (1, 'e8d8b4')], 2.4, streck=(1, 1, 0.4), kante=('fff4dc', 0.6), fuge=('2a1808', 0.8), relief=0.5); stoff('fell', [(0, '5a3820'), (1, '94683c')], 3.0, stueck=0.1, relief=1.0)
stoff('glas', [(0, 'ffb440'), (0.5, 'ffd070'), (1, 'fff0b4')], 1.6, stueck=0.5, glut=('ff9c30', 'ffe49a'), fuge=('7a3a08', 0.55), fugenweite=0.10, relief=0.3); stoff('buntglas', [(0, '3a7ae0'), (0.5, '58b8e8'), (1, 'b0ecf4')], 1.6, stueck=0.9, ton=0.55, glut=('3c70d8', '9ae0f0'), fuge=('101840', 0.5), fugenweite=0.10, relief=0.3); stoff('blei', [(0, '30323a'), (1, '5c606c')], 2.0, kante=('b8c0d0', 0.6), relief=0.2)
stoff('dunkel', [(0, '120a06'), (1, '22140c')], 1.0, relief=0.1); stoff('erde', [(0, '2e1c10'), (1, '5a3c22')], 4.0, relief=1.0)
stoff('blatt', [(0, '2f6a1c'), (0.5, '549428'), (1, '9ccc44')], 3.0, stueck=1.1, kante=('dcf490', 0.35), relief=0.2); stoff('efeu', [(0, '1f4f1c'), (0.5, '3a782a'), (1, '7ab03c')], 3.0, stueck=1.1, kante=('ccec80', 0.4), relief=0.2)
for n, r in (('bl_r', ('c01c28', 'f0504a')), ('bl_w', ('f0e8e8', 'ffffff')), ('bl_g', ('f0a818', 'ffe060')), ('bl_l', ('8a4ac8', 'c890f0')), ('bl_p', ('e05a94', 'ffa8c8'))): stoff(n, [(0, r[0]), (1, r[1])], 3.0, stueck=0.8, kante=('ffffff', 0.3), relief=0.15)
SCHARF.update(glas=1.5, buntglas=1.8, fach_z=1.25, fach_r=1.4, fach_f=1.3, putz=0.75, putz_i=0.62, putz_s=0.75, dunkel=0.2, erde=0.5, reet=0.9)

# ---- Grundformen
def B_(a, x0, z0, x1, z1, w=0.16, y0=-0.06, y1=0.03, mat=None, bogen=0.0, f=0.014, zu=None, n=6):
    """Balken in der Wandebene von (x0, z0) nach (x1, z1): w breit, vorn bei y0; bogen = Durchhang quer zur Achse (krumm gewachsenes Holz)"""
    mat = mat or ('fach' if abs(z1 - z0) >= abs(x1 - x0) else 'fach_q'); l = math.hypot(x1 - x0, z1 - z0); nx, nz = -(z1 - z0) / l, (x1 - x0) / l; k = n if bogen else 1; k = max(2, k // 2) if Q and bogen else k
    P = [(x0 + (x1 - x0) * t + nx * bogen * math.sin(pi * t), z0 + (z1 - z0) * t + nz * bogen * math.sin(pi * t)) for t in (i / k for i in range(k + 1))]; h = w / 2
    if Q: f = min(f, 0.012)
    a.leiste(P, [(-h, y1), (-h, y0 + f), (-h + f, y0), (h - f, y0), (h, y0 + f), (h, y1)], mat, glatt=False, zu=zu)
def Q_(a, x, y, z, bx, by, h, mat, rz=0, rx=0, ry=0, fase=0.012, **k): return a.quader((bx, by, h), mat, T(x, y, z, rz, rx, ry), fase=fase, **k)   # Quader, Ursprung unten Mitte
def pflock(a, x, z, y=-0.062, r=0.013):   # Holznagel im Zapfen
    if PC: stueck(a, lambda: a.dreh([(r, 0), (r * 0.92, 0.012), (0, 0.016)], 'hell', 7, T(x, y + 0.002, z, a.r.uniform(-0.3, 0.3), pi / 2), eckig=True))
def niete(a, x, y, z, r=0.012, mat='eisen'):
    if PC: stueck(a, lambda: a.dreh([(r, 0), (r * 0.7, r * 0.55), (0, r * 0.75)], mat, 7, T(x, y, z, 0, pi / 2), eckig=True))
def steine(a, x0, x1, z0, z1, y=0.0, tief=0.16, mat='stein', lage=(0.20, 0.30), breite=(0.26, 0.52), rau=0.014, loch=None, vor=0.05, unten=0.0):
    """Bruchsteinlagen auf der Wandfläche: rundlich behauene Steine, die y = vor vor die Wand treten; loch(x, z) -> True: dort kein Stein"""
    z = z0; k = 0; br = tauQ(1.0, 1.35)
    while z < z1 - 0.02:
        h = min(a.r.uniform(*lage) * br, z1 - z)
        if z1 - z - h < lage[0] * 0.6: h = z1 - z
        x = x0 - (a.r.uniform(0.05, 0.2) if k % 2 else 0)
        while x < x1 - 0.01:
            w = a.r.uniform(*breite) * br; p, q = max(x, x0), min(x + w, x1)
            if x1 - q < breite[0] * 0.5: q = x1
            if q - p > 0.05 and not (loch and loch((p + q) / 2, z + h / 2, (q - p) / 2, h / 2)):
                v = vor + a.r.uniform(-0.02, 0.025); u = unten if k == 0 else 0; g = (q - p - 0.012, tief, h + u - 0.012)
                a.quader(g, mat, T((p + q) / 2, y - v + tief / 2, z - u, 0, a.r.uniform(-0.03, 0.03), a.r.uniform(-0.02, 0.02)), fase=tauQ(0.035, 0.03), rau=rau, teil=tauQ(1, 0), seg=tauQ(2, 1), f=2.6)
            x += w
            if q == x1: break
        z += h; k += 1
def wand(a, mat, x0=-1, x1=1, z0=0.0, z1=WH, y=0.0, loch=None, n=None, innen=False):   # Wandfläche, loch = (x0, z0, x1, z1) oder Bogen
    lg = T(0, 0, 0, pi) if innen else None; yy = -WD if innen else y
    if loch is None: b = bmesh.new(); n = n or 3; X = [[b.verts.new((x0 + (x1 - x0) * i / n, yy, z0 + (z1 - z0) * j / 4)) for i in range(n + 1)] for j in range(5)]; [b.faces.new((X[j][i], X[j][i + 1], X[j + 1][i + 1], X[j + 1][i])) for j in range(4) for i in range(n)]; return a.nimm(b, mat, lg, 0.5)
    P = loch if len(loch) != 4 or isinstance(loch[0], tuple) else [(loch[0], loch[1]), (loch[0], loch[3]), (loch[2], loch[3]), (loch[2], loch[1])]
    if innen: P = [(-x, z) for x, z in P[::-1]]
    a.wandloch(P, -x1 if innen else x0, -x0 if innen else x1, z0, z1, yy, mat, lg)
def laibung(a, P, y0, y1, mat):   # Leibung einer Öffnung P (links unten über oben nach rechts unten), schaut in die Öffnung
    b = bmesh.new(); A = [(b.verts.new((x, y0, z)), b.verts.new((x, y1, z))) for x, z in P]
    for (p, q), (r, s) in zip(A, A[1:]): b.faces.new((p, r, s, q))
    a.nimm(b, mat, None, 0.4)
def bluete(a, p, nrm, r, mat):   # fünf Blütenblätter als flacher Stern, dazu der helle Punkt in der Mitte
    n = 10 if PC else 5; b = bmesh.new(); c = b.verts.new((0, 0, r * 0.12)); R = [b.verts.new((r * (1 if i % 2 or Q else 0.42) * math.cos(tau * i / n), r * (1 if i % 2 or Q else 0.42) * math.sin(tau * i / n), r * 0.30 * (1 if i % 2 or Q else 0.2))) for i in range(n)]; [b.faces.new((c, R[i], R[(i + 1) % n])) for i in range(n)]
    a.blatt = a.bn = a.bn + 1; a.nimm(b, mat, M.Translation(V(p)) @ V(nrm).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ M.Rotation(a.r.uniform(0, 6), 4, 'Z')); a.blatt = -1
def blumen(a, x0, x1, y, z, n, arten=('bl_r', 'bl_p', 'bl_w'), hoch=0.20, haengt=0.10, gr=0.045):
    """Blumenkastenfüllung: Laub und Blüten, die vorn über den Rand hängen"""
    L = []; m = tauQ(n * 3, n)
    for i in range(m): x = a.r.uniform(x0, x1); h = a.r.uniform(-haengt, hoch * 0.75); v = a.r.uniform(-0.12, 0.04) if h > 0 else a.r.uniform(-0.17, -0.12); L.append((V((x, y + v, z + h)), V((a.r.uniform(-0.6, 0.6), -1, a.r.uniform(-0.1, 0.9)))))
    a.laub(L, tauQ(0.075, 0.12), 'blatt', 1, 0.012)
    for i in range(tauQ(n, n // 2)): x = a.r.uniform(x0, x1); h = a.r.uniform(-haengt * 0.7, hoch); v = a.r.uniform(-0.15, 0.03) if h > 0.04 else -0.175; bluete(a, (x, y + v, z + h), (a.r.uniform(-0.5, 0.5), -1, a.r.uniform(0, 0.9)), gr * tauQ(1, 1.35) * a.r.uniform(0.8, 1.2), arten[int(a.r.random() * len(arten))])
