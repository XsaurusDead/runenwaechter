# Stoffe und Formen für die Objekte der Wiese (wiese.py). Setzt auf die Dorf-Stoffe auf; einzelne Bauteile (Fensterläden, Kegeldach, Kleinfenster) kommen aus dorf.py.
import sys, os, ast; _D = os.environ.get('DORF') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dorf'); sys.path.insert(0, _D)
from dorfstoffe import *
import fein
def aus_dorf(*namen):   # nur diese Funktionen und Werte aus dorf.py holen, ohne das Dorf zu bauen
    L = ast.parse(open(os.path.join(_D, 'dorf.py'), encoding='utf8').read()).body; k = [n for n in L if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and n.name in namen or isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id in namen for z in n.targets for t in ast.walk(z))]
    exec(compile(ast.Module(k, []), 'dorf.py', 'exec'), globals())
aus_dorf('gitterstaebe', 'scheiben', 'HERZ', 'MOND', 'laden', 'bogenloch', 'keile', 'kleinfenster', 'stamm', 'Ebene', 'stein_', 'RUND', 'SPITZ', 'GERADE', 'ARTEN', 'kegeldach', 'efeu')
ANFANG = lambda n, saat, **k: Bau('WS_' + n, saat, **k)

# ---- Bilder: Karotuch, Jute, Sonne auf dem Ballon
def karo(n=768, f=6):   # rot-weißes Leinenkaro, Fäden sichtbar; ein Rapport je f Felder
    y, x = np.mgrid[0:n, 0:n] / n; a, b = (np.floor(x * f * 2) % 2), (np.floor(y * f * 2) % 2); r, w = np.array((0.74, 0.12, 0.10)), np.array((0.97, 0.94, 0.86)); m = (a + b)[..., None] / 2; F = w * (1 - m) + r * m; q = 0.5 + 0.5 * np.sin(x * n * 0.9) * np.sin(y * n * 0.9)
    F = F * (0.90 + 0.10 * rausch2(n, n, 24, 24, 3)[..., None]) * (0.94 + 0.06 * q[..., None]); H = 0.5 + 0.5 * np.sin((x + y) * n * 0.45) * np.sign(np.sin(x * n * 0.45) + 1e-3); return np.clip(F, 0, 1), H
def flecht(n=512):   # Korbgeflecht: Ruten über und unter den Staken
    y, x = np.mgrid[0:n, 0:n] / n; R, S_ = 16, 8; j = np.floor(y * R); v = y * R - j; u = x * S_ + 0.5 * (j % 2); h = np.sin(pi * v) ** 0.6 * (0.45 + 0.55 * np.abs(np.sin(pi * u))); g = rausch2(n, n, 96, 8, 5); c0, c1 = np.array((0.46, 0.27, 0.12)), np.array((0.90, 0.68, 0.38)); t = np.clip(h * 0.8 + g * 0.35 - 0.12, 0, 1)[..., None]; return c0 * (1 - t) + c1 * t, h

# ---- Stoffe
T_ = dict(stueck=0.06, kante=('ffffff', 0.25), fuge=('241a1e', 0.75), relief=0.5, tiefe=0.010)
for n, r in (('segel', ('cdbb92', 'e8dab4', 'fbf3da')), ('segel_r', ('94301f', 'c04c34', 'dc7456')), ('hemd', ('7c2018', 'ac3626', 'cc5a42')), ('hose', ('27436a', '3e6390', '6489b4')), ('flick', ('9a7420', 'cc9c34', 'eac468')), ('schal', ('166070', '2a8e9c', '5cb8bc')), ('sack', ('8c6c40', 'b8945c', 'd8b880'))): stoff(n, [(0, r[0]), (0.5, r[1]), (1, r[2])], 2.6, koerner=0.6 if n == 'sack' else 0.35, **T_)
for n, r in (('se_r', ('9c1c18', 'c8302a', 'e65a4a')), ('se_c', ('dcc898', 'f2e4c0', 'fff8e4')), ('se_t', ('10606e', '1f8c98', '50b8b8')), ('se_g', ('c07c14', 'e2a42a', 'f8cc62')), ('se_b', ('141c46', '22306c', '3c50a0'))): stoff(n, [(0, r[0]), (0.5, r[1]), (1, r[2])], 0.7, streck=(1.6, 1.6, 0.35), stueck=0.05, koerner=0.25, kante=('fff4d8', 0.30), kantenweite=0.05, fuge=('1c1018', 0.70), fugenweite=0.45, relief=0.4, tiefe=0.02)
hu = dict(stueck=0.14, ton=0.02, koerner=0.25, kante=('ffe8d0', 0.30), kantenweite=0.05, fugenweite=0.30, relief=0.35, tiefe=0.02)
stoff('hut_r', [(0, '9a1c12'), (0.45, 'cc3020'), (1, 'ee5c3c')], 1.6, fuge=('2a0606', 0.8), **hu); stoff('hut_o', [(0, 'b05c18'), (0.5, 'dc8a30'), (1, 'f6b858')], 2.2, fuge=('2e1204', 0.8), **hu)
hl = {**hu, 'relief': 0.25}; stoff('hut_b', [(0, '1c3aa0'), (0.5, '3560d8'), (1, '6c9cf8')], 1.8, fuge=('08103c', 0.8), glut=('0c1c60', '1c4cb0'), **hl); stoff('hut_v', [(0, '5422a4'), (0.5, '8242d8'), (1, 'b884f8')], 1.8, fuge=('1c0838', 0.8), glut=('2a0c60', '5a24a8'), **hl); stoff('hut_a', [(0, '0c7c88'), (0.5, '20a8ac'), (1, '70dcd0')], 1.8, fuge=('042c34', 0.8), glut=('083c48', '14787c'), **hl)
stoff('stiel', [(0, 'cdb084'), (0.45, 'ecd9b4'), (1, 'fff4dc')], 1.4, streck=(3.0, 3.0, 0.30), stueck=0.08, kante=('fff8e8', 0.35), fuge=('5a3c1c', 0.75), fugenweite=0.35, relief=0.6, tiefe=0.02, ader=('b08c58', 0.03, 0.45, 1.3), fuss=('b89c60', 0.45, 0.6)); stoff('lamelle', [(0, 'c09a68'), (1, 'fbe8c8')], 2.0, stueck=0.10, fuge=('4c2c12', 0.85), fugenweite=0.22, relief=0.3)
stoff('tupf', [(0, 'e8d8b8'), (1, 'fffaf0')], 3.0, stueck=0.06, fuge=('4c1c10', 0.7), fugenweite=0.12, relief=0.4); stoff('leucht', [(0, '8cf0e4'), (1, 'e8fffa')], 3.0, stueck=0.1, fuge=('104858', 0.4), fugenweite=0.10, relief=0.3, glut=('3cd8c8', 'b8fff0')); stoff('fstiel', [(0, '8c9ab0'), (0.5, 'c4d0dc'), (1, 'f0f8fc')], 1.6, streck=(3, 3, 0.3), fuge=('1c2840', 0.75), relief=0.5, glut=('0a2030', '1c4450'))
F_, H_ = karo(); stoff('karo', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0.1), fuge=('241410', 0.75), fugenweite=0.2, relief=0.35, tiefe=0.004, gemaelde=dict(farbe=buntbild('f_karo', F_), hoehe=bild('h_karo', H_), tiefe=0.6, rand='REPEAT'))
F_, H_ = flecht(); stoff('korb', EI, 1.0, stueck=0, koerner=0, kante=('fff0cc', 0.3), kantenweite=0.01, fuge=('1c0c04', 0.85), fugenweite=0.12, relief=0.9, tiefe=0.012, gemaelde=dict(farbe=buntbild('f_korb', F_), hoehe=bild('h_korb', H_), tiefe=1.2, rand='REPEAT'))
stoff('rute', [(0, '6c4218'), (0.45, 'a87434'), (0.8, 'd4a45c'), (1, 'f0cc8c')], 3.0, stueck=0.5, kante=('ffecc0', 0.5), kantenweite=0.006, fuge=('1a0c04', 0.9), fugenweite=0.10, relief=0.4, tiefe=0.006)
sr = dict(koerner=0.6, kante=('fff0bc', 0.45), kantenweite=0.012, relief=0.9, tiefe=0.03); stoff('stroh', [(0, '9c6c24'), (0.4, 'cc983c'), (0.75, 'e8be60'), (1, 'fadc92')], 2.6, streck=(1.0, 1.0, 3.2), stueck=0.12, fuge=('281404', 0.9), fugenweite=0.10, ader=('5a3410', 0.05, 0.6, 2.4), **sr); stoff('heu', [(0, 'a4741e'), (0.4, 'd2a038'), (0.75, 'ecc45c'), (1, 'fbe49a')], 2.2, streck=(3.4, 3.4, 0.5), stueck=0.10, fuge=('2c1c04', 0.85), fugenweite=0.35, ader=('644610', 0.05, 0.65, 2.0), **sr); stoff('halm', [(0, 'a87c28'), (0.5, 'd8b04c'), (1, 'f8e49c')], 3.0, stueck=0.9, kante=('fff4c8', 0.3), fuge=('3c2408', 0.6), relief=0.2)
stoff('kuerbis', [(0, 'b44e10'), (0.45, 'e07c1e'), (1, 'f8ac48')], 1.8, streck=(1, 1, 0.5), stueck=0.05, kante=('ffd890', 0.4), kantenweite=0.03, fuge=('3c1404', 0.85), fugenweite=0.22, relief=0.4, tiefe=0.015); stoff('kglut', [(0, 'ff9020'), (1, 'ffe080')], 2.0, stueck=0, fuge=('a03804', 0.6), fugenweite=0.10, relief=0.1, glut=('ff8c1c', 'ffd868'))
stoff('wiese', [(0, '2c5814'), (0.4, '4a8420'), (0.75, '70ac34'), (1, 'a4cc54')], 3.4, stueck=0, koerner=0.9, kante=('d4ec84', 0.2), fuge=('122404', 0.8), fugenweite=0.35, relief=1.3, tiefe=0.05, ader=('2a4c10', 0.05, 0.5, 3.0)); stoff('erde_h', [(0, '4c2c16'), (0.5, '7c5028'), (1, 'a87a48')], 3.0, stueck=0.3, koerner=0.7, kante=('d8b080', 0.3), fuge=('140a04', 0.85), relief=1.1, tiefe=0.04)
stoff('hasenfell', [(0, '6c4626'), (0.5, 'a0744a'), (1, 'd0a878')], 5.0, streck=(1, 1, 0.4), stueck=0.05, koerner=0.7, kante=('f0d8b0', 0.35), fuge=('2a1408', 0.75), fugenweite=0.10, relief=0.9, tiefe=0.012); stoff('hell_fell', [(0, 'd8c4a4'), (1, 'fff8e8')], 5.0, koerner=0.6, fuge=('6c4c2c', 0.6), fugenweite=0.06, relief=0.8); stoff('rosa', [(0, 'd07878'), (1, 'f8b8b0')], 4.0, fuge=('4c1c1c', 0.5), fugenweite=0.05, relief=0.2); stoff('auge', [(0, '0a0606'), (1, '1c1210')], 2.0, stueck=0, relief=0.0, kante=('ffffff', 0)); stoff('glanzpunkt', [(0, 'f0f4ff'), (1, 'ffffff')], 2.0, stueck=0, relief=0.0, kante=('ffffff', 0), fuge=('ffffff', 0))
stoff('sb_g', [(0, 'e08c08'), (0.5, 'f8b820'), (1, 'ffe860')], 3.0, streck=(1, 1, 1), stueck=0.35, kante=('fff4a0', 0.45), kantenweite=0.02, fuge=('7a3400', 0.8), fugenweite=0.16, relief=0.4); stoff('sb_o', [(0, 'c05008'), (0.5, 'e8801c'), (1, 'ffb848')], 3.0, stueck=0.35, kante=('ffdc90', 0.45), kantenweite=0.02, fuge=('5c1c00', 0.8), fugenweite=0.16, relief=0.4); stoff('kern', [(0, '1c0e06'), (0.5, '3c2410'), (1, '74481c')], 6.0, stueck=0.5, kante=('d89c48', 0.7), kantenweite=0.006, fuge=('080402', 0.9), fugenweite=0.04, relief=0.6, tiefe=0.01); stoff('kern_g', [(0, '8c6c14'), (1, 'd0b03c')], 6.0, stueck=0.5, kante=('f4e88c', 0.6), kantenweite=0.006, fuge=('241804', 0.9), fugenweite=0.04, relief=0.6)
stoff('stengel', [(0, '3c6c1c'), (0.5, '66982e'), (1, '9cc454')], 3.0, streck=(3, 3, 0.4), stueck=0.1, kante=('d8f0a0', 0.4), fuge=('142804', 0.75), fugenweite=0.10, relief=0.6, tiefe=0.01); stoff('sblatt', [(0, '2c6818'), (0.5, '4c9026'), (1, '88bc40')], 2.4, stueck=0.4, kante=('d4f090', 0.45), kantenweite=0.015, fuge=('10280a', 0.75), fugenweite=0.14, relief=0.5, tiefe=0.01, ader=('a8d068', 0.02, 0.35, 1.2))
stoff('leder', [(0, '4a2410'), (0.5, '7c4420'), (1, 'b07444')], 2.4, stueck=0.1, kante=('e8b880', 0.55), kantenweite=0.012, fuge=('180804', 0.8), fugenweite=0.10, relief=0.5, tiefe=0.01); stoff('brot', [(0, 'a0581c'), (0.5, 'cc8838'), (1, 'f0c078')], 4.0, stueck=0.1, kante=('ffe8b8', 0.4), fuge=('401c04', 0.8), fugenweite=0.08, relief=0.7, tiefe=0.01); stoff('kaese', [(0, 'e8a820'), (1, 'ffdc60')], 4.0, stueck=0.05, kante=('fff4b0', 0.5), fuge=('7c4400', 0.8), fugenweite=0.06, relief=0.3); stoff('apfel', [(0, 'a01c14'), (0.55, 'd03c24'), (1, 'f4b83c')], 2.6, streck=(1, 1, 0.5), stueck=0.3, kante=('ffe0b0', 0.3), fuge=('2c0804', 0.8), fugenweite=0.08, relief=0.2); stoff('glasur', [(0, '1c6c80'), (0.5, '3c9cac'), (1, '88d0d0')], 3.0, stueck=0.15, kante=('e8fff8', 0.7), kantenweite=0.008, fuge=('082830', 0.8), fugenweite=0.08, relief=0.2); stoff('sahne', [(0, 'e4d4b4'), (1, 'fff8ea')], 3.0, stueck=0.1, kante=('ffffff', 0.4), fuge=('54402c', 0.7), fugenweite=0.08, relief=0.3); stoff('tee', [(0, '7a3a10'), (1, 'a8602a')], 3.0, relief=0.1, stueck=0); stoff('honig', [(0, 'c06c08'), (0.5, 'e89c1c'), (1, 'ffd050')], 3.0, stueck=0.1, kante=('fff0a0', 0.7), kantenweite=0.02, fuge=('5c2400', 0.7), fugenweite=0.08, relief=0.15, glut=('3c1800', '7c4000')); stoff('flasche', [(0, '14402a'), (1, '2c7448')], 3.0, stueck=0, kante=('b8f0c8', 0.8), kantenweite=0.01, fuge=('041008', 0.8), relief=0.1); stoff('papier', [(0, 'e0cca0'), (1, 'fff6dc')], 3.0, fuge=('4c3818', 0.7), fugenweite=0.05, relief=0.3)
stoff('rabe', [(0, '0c0e18'), (0.5, '1c2234'), (1, '3c4a6c')], 4.0, streck=(1, 1, 0.5), stueck=0.15, kante=('8ca0d0', 0.5), kantenweite=0.012, fuge=('020204', 0.9), fugenweite=0.08, relief=0.7, tiefe=0.01); stoff('schnabel', [(0, 'b87414'), (1, 'f0b440')], 4.0, kante=('ffecb0', 0.5), fuge=('3c1c00', 0.7), fugenweite=0.04, relief=0.3); stoff('meise_b', [(0, '2458a0'), (1, '64a4e0')], 5.0, stueck=0.1, kante=('d0ecff', 0.4), fuge=('081c3c', 0.8), fugenweite=0.05, relief=0.7, tiefe=0.008); stoff('meise_g', [(0, 'd0a020'), (1, 'fce878')], 5.0, stueck=0.1, kante=('fffad0', 0.3), fuge=('6c4400', 0.7), fugenweite=0.05, relief=0.7, tiefe=0.008); stoff('kupfer', [(0, '7a3c1c'), (0.5, 'b8683a'), (1, 'e8a474')], 2.0, stueck=0.1, kante=('ffdcb8', 0.8), kantenweite=0.015, fuge=('200c04', 0.8), relief=0.3, glanz=('ffd0a0', 0.5, '3c1408'), belag=('2c7460', '64b09c', 0.10, 0.2))
SCHARF.update(karo=1.6, korb=1.3, leucht=0.8, wiese=0.8, se_r=0.62, se_c=0.62, se_t=0.62, se_g=0.62, se_b=0.72, auge=0.7, glanzpunkt=0.4, halm=0.8, dunkel=0.2, heu=0.9, stiel=0.9)

# ---- Formen
def rund(w, r, z, kipp=0.0): return T(0, 0, 0, w) @ T(0, -r, z, 0, -kipp)   # Wandstück auf einer runden Mauer: w = 0 vorn, nach rechts wachsend; kipp = Neigung der Wand nach innen
def kegelsteine(a, f, z0, z1, kipp=0.0, tief=0.22, mat='stein', lage=(0.20, 0.29), breite=(0.28, 0.52), vor=0.05, loch=None, unten=0.0, fase=0.034):
    """Bruchsteinlagen rund um den Turm: f(z) = Halbmesser der Wand, loch(w, z, halbe Breite, halbe Höhe) -> dort kein Stein"""
    z = z0; k = 0; br = tauQ(1.0, 1.45)
    while z < z1 - 0.02:
        h = min(a.r.uniform(*lage) * br, z1 - z); h = z1 - z if z1 - z - h < lage[0] * 0.6 else h; R = f(z + h / 2); w = a.r.uniform(0, 0.3); ende = w + tau; u = unten if k == 0 else 0
        while w < ende - 1e-3:
            d = a.r.uniform(*breite) * br / R; d = ende - w if ende - w - d < breite[0] * 0.6 / R else d; m = (w + d / 2 + pi) % tau - pi
            if not (loch and loch(m, z + h / 2, d * R / 2, h / 2)): a.quader((d * R - 0.012, tief, h + u - 0.012), mat, rund(m, R + vor - tief / 2 + a.r.uniform(-0.02, 0.025), z - u, kipp) @ T(0, 0, 0, a.r.uniform(-0.03, 0.03), 0, a.r.uniform(-0.02, 0.02)), fase=fase, rau=0.014, teil=tauQ(1, 0), seg=tauQ(2, 1), f=2.6)
            w += d
        z += h; k += 1
def halme(a, P, l, b, mat='halm', je=2, knick=0.35, flach=0.0):
    """Strohhalme: P = [(Punkt, Richtung), …]; l, b = Länge und Breite; knick = wie weit die Spitze nach unten hängt. Jeder Halm ist ein kleines gefaltetes Blatt"""
    for p, d in P:
        d = V(d).normalized(); L = l * a.r.uniform(0.65, 1.3); B = b * a.r.uniform(0.7, 1.3); q = d.cross(V((a.r.gauss(0, 1), a.r.gauss(0, 1), 0.3 + flach))).normalized(); bm = bmesh.new(); X = []; k = je if PC else 1
        for i in range(k + 1):
            t = i / k; m = V(p) + d * L * t + V((0, 0, -knick * L * t * t)); X.append([bm.verts.new(m - q * B * (1 - 0.75 * t)), bm.verts.new(m + q * B * (1 - 0.75 * t))])
        a.bn += 1; a.blatt = a.bn; [bm.faces.new((A[0], A[1], C[1], C[0])) for A, C in zip(X, X[1:])]; a.nimm(bm, mat, None); a.blatt = -1
def seilring(a, r, z, d, mat='seil', lage=None, n=None, wackel=0.0): n = n or tauQ(40, 16); a.rohr([(r * math.cos(tau * i / n) * (1 + wackel * math.sin(5 * tau * i / n)), r * math.sin(tau * i / n) * (1 + wackel * math.sin(5 * tau * i / n)), z + wackel * r * math.sin(3 * tau * i / n)) for i in range(n + 1)], d, mat, 7, lage, spitz=False)
def dachfeld(a, p, X, D, b, l, art, k=1.0, muster=None, dick=1.0):
    """Schindeln oder Ziegel auf einem ebenen Feld: p = Mitte der Firstkante, X = längs, D = hangab, b × l = Größe"""
    e = Ebene(p, X, D); st, w, form, h = ARTEN[art]; k *= tauQ(1.0, 1.5); st, w = st * k, w * k; n = max(1, round(l / st)); st = l / n; m = max(1, round(b / w)); bb = b / m
    for j in range(n - 1, -1, -1):
        for i in range(m + j % 2):
            c, d = -b / 2 + (i - 0.5 * (j % 2)) * bb, -b / 2 + (i + 1 - 0.5 * (j % 2)) * bb; c, d = max(c, -b / 2), min(d, b / 2)
            if d - c < 0.012: continue
            s0 = max(0.0, (j - 0.3) * st); stein_(a, e.lage(s0, (c + d) / 2, 0.0) @ M.Rotation(a.r.gauss(0, 0.012), 4, 'Z'), d - c - 0.05 * bb, (j + 1) * st - s0, h * k * dick, 0.028 * k * a.r.uniform(0.8, 1.4), form if d - c > 0.75 * bb else GERADE, (muster(i, j) if muster else None) or art)
    return e

def kugel(a, r, mat, lage, n=None, s=(1, 1, 1), k=None):   # Ellipsoid
    m = k or tauQ(9, 5); a.dreh([(r * math.sin(pi * i / m), -r * math.cos(pi * i / m)) for i in range(m + 1)], mat, n or tauQ(16, 8), lage @ M.Diagonal((*s, 1)), hart=True, eckig=True)
def pilz(a, x, y, h, r, mat='hut_r', saat=0, neig=0.12, punkte=9, stiel='stiel', tupf='tupf', gills=True):
    """kleiner Pilz mit Hut, Lamellen, Ring und Tupfen"""
    L = T(x, y, 0, a.r.uniform(0, 6), a.r.uniform(-neig, neig), a.r.uniform(-neig, neig)); n = tauQ(26, 11); a.dreh([(r * 0.34, -0.03), (r * 0.36, h * 0.10), (r * 0.24, h * 0.40), (r * 0.20, h * 0.80), (r * 0.22, h * 0.95)], stiel, tauQ(14, 7), L)
    if PC: a.dreh([(r * 0.21, h * 0.74), (r * 0.38, h * 0.66), (r * 0.36, h * 0.63), (r * 0.20, h * 0.68)], stiel, 14, L, kante=lambda w: 1 + 0.08 * math.cos(7 * w))
    H = [(r, h * 0.86 - r * 0.06), (r * 1.02, h * 0.86), (r * 0.93, h * 0.86 + r * 0.25), (r * 0.66, h * 0.86 + r * 0.50), (r * 0.30, h * 0.86 + r * 0.63), (0, h * 0.86 + r * 0.66)]; a.dreh(H, mat, n, L); a.dreh([(r * 0.18, h * 0.86 + r * 0.10), (r * 0.6, h * 0.86 + r * 0.02), (r, h * 0.86 - r * 0.06)], 'lamelle', n, L, innen=True)
    if PC and gills: [a.quader((r * 0.80, r * 0.018, r * 0.09), 'lamelle', L @ T(0, 0, h * 0.86 - r * 0.075, tau * i / 18) @ T(r * 0.56, 0, 0, 0, 0, 0.06), fase=0) for i in range(18)]
    hz = lambda q: float(np.interp(q, [0, 0.30, 0.66, 0.93, 1.0], [0.66, 0.63, 0.50, 0.25, 0.02])) * r + h * 0.86
    for i in range(tauQ(punkte, max(3, punkte // 2))):
        q = (0.12, 0.42, 0.68, 0.86)[i % 4] + a.r.uniform(-0.05, 0.05); w = i * 2.4 + a.r.uniform(-0.2, 0.2); s = (hz(q - 0.05) - hz(q + 0.05)) / (0.1 * r); g = r * a.r.uniform(0.09, 0.15) * (1.15 - 0.4 * q); tupfen(a, L @ T(0, 0, 0, w) @ T(q * r, 0, hz(q), 0, 0, math.atan(s)), g, tupf)
def tupfen(a, L, g, mat='tupf'):   # unregelmäßiger, gewölbter Fleck
    n = tauQ(12, 9 if g > 0.09 else 6); ph = a.r.uniform(0, 6); f = lambda w: 1 + 0.13 * math.sin(2 * w + ph) + 0.08 * math.sin(3 * w + 2 * ph); a.dreh([(g * 1.04, -g * 0.10), (g, g * 0.12), (g * 0.62, g * 0.27), (0, g * 0.32)] if PC else [(g, -g * 0.06), (g * 0.7, g * 0.22), (0, g * 0.28)], mat, n, L, kante=f, hart=True, eckig=True)
def vogel(a, L, r, leib, bauch, fluegel=None, kopf=None, blick=0.0, schwanz=1.0):
    """kleiner Vogel (schaut nach -y): Leib, Kopf mit Augen und Schnabel, angelegte Flügel, Schwanz, Füße; r = Halbmesser des Leibs"""
    fluegel, kopf = fluegel or leib, kopf or leib; a.lage = L; ko = [(0, -1.0), (0.55, -0.90), (0.95, -0.45), (1.0, 0.1), (0.72, 0.72), (0.35, 1.10), (0, 1.25)]; B = T(0, 0, r * 1.05, 0, -0.55) @ M.Diagonal((1, 1.0, 1, 1)); a.dreh([(p * r, q * r) for p, q in ko], leib, tauQ(18, 9), B)
    a.dreh([(p * r * 1.012, q * r * 1.012) for p, q in rundung(ko, 40, False, 9) if q <= -0.18] , bauch, tauQ(18, 9), B, hart=True); K = T(0, -r * 0.62, r * 2.0, blick); kugel(a, r * 0.72, kopf, K, tauQ(16, 9)); [kugel(a, r * 0.40, bauch, K @ T(s * r * 0.30, -r * 0.34, -r * 0.10), 10, (1, 0.9, 0.9), 5) for s in (-1, 1)] if PC else None
    a.dreh([(r * 0.20, 0), (r * 0.14, r * 0.28), (0, r * 0.62)], 'schnabel', tauQ(9, 5), K @ T(0, -r * 0.62, -r * 0.02, 0, pi / 2 + 0.1), hart=True); [kugel(a, r * 0.145, 'auge', K @ T(s * r * 0.40, -r * 0.55, r * 0.14), tauQ(10, 6), (0.8, 0.8, 1), tauQ(6, 4)) for s in (-1, 1)]; PC and [kugel(a, r * 0.05, 'glanzpunkt', K @ T(s * r * 0.44, -r * 0.665, r * 0.21), 6, (1, 1, 1), 4) for s in (-1, 1)]
    rb = lambda z: float(np.interp(z, [q for _, q in ko], [p for p, _ in ko]))   # Flügel: zwei Lagen Federn, die am Leib anliegen
    for s in (-1, 1):
        for k, (z0, z1, b, vor) in enumerate(((-0.50, 1.30, 0.62, 0.07), (-0.58, 0.55, 0.68, 0.13))[:tauQ(2, 1)]):
            def F(u, v): z = z0 + (z1 - z0) * v; w = (u - 0.5) * 2 * b * (math.sin(pi * (0.20 + 0.80 * v)) ** 0.7 if v < 1 else 0.05) + 0.22 - 0.40 * v; q = (max(0.24, rb(min(1.2, z))) + vor + 0.05 * (1 - (2 * u - 1) ** 2)) * r; zz = z + (0.10 * abs(math.sin(u * 3 * pi)) * v if PC else 0); return (s * q * math.cos(w), -q * math.sin(w), zz * r)
            flaeche(a, F, fein.genau(tauQ(9, 4)), fein.genau(tauQ(8, 4)), fluegel, B, None, um=s < 0); flaeche(a, lambda u, v: tuple(V(F(u, v)) * 1.0 - V((s * 0.05 * r * math.cos(0.5), 0, 0))), fein.genau(tauQ(5, 2)), fein.genau(tauQ(5, 2)), fluegel, B, None, um=s > 0)
    [a.platte([(-0.12 * r, 0), (0.12 * r, 0), (0.16 * r, 1.3 * r * schwanz), (0, 1.42 * r * schwanz), (-0.16 * r, 1.3 * r * schwanz)], 0, r * 0.07, fluegel, T(k * r * 0.10, r * 0.75, r * 0.72, -k * 0.16, 0.12 + 0.03 * abs(k)), fase=0, unten=True) for k in tauQ((-1, 0, 1), (0,))]
    if PC: [(a.rohr([(s * r * 0.32, -r * 0.1, r * 0.35), (s * r * 0.34, -r * 0.18, 0.0)], r * 0.06, 'schnabel', 5), [a.rohr([(s * r * 0.34, -r * 0.18, 0.004), (s * r * (0.34 + 0.16 * k), -r * 0.55, 0.002)], r * 0.045, 'schnabel', 4) for k in (-1, 0, 1)]) for s in (-1, 1)]
    a.lage = M.Identity(4)

_flaeche = fein.flaeche
def flaeche(a, F, nu, nv, *r, **k):   # Kommazahlen kommen aus fein.genau(): so viele Unterteilungen sollen es am Ende wirklich sein, auch eine oder zwei
    def z(n):
        if not isinstance(n, float): return n
        m = max(1, round(n * fein.K)); return m if m < 3 else max(3.0, m / fein.K)
    return _flaeche(a, F, z(nu), z(nv), *r, **k)
