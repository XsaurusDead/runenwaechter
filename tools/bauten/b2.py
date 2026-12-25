# Bauten der Ebene 2: Frostschloss (Bergfried, Türme, Mauer, Torhaus), Bergdorf, Wachturm und Fels am Burgberg. Aufruf: python3 b2.py [schau|backe] [Namen …]
from bauglieder import *
import zeichen as Z
WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'; NUR = set((os.environ.get('NUR') or '').split(',')) - {''}
def will(*n): return not NUR or bool(NUR & set(n))
def grav(name, b, h, fn, w=1.2): q = Z.Blatt(b, h); fn(q); return bild(name, q.feld(w))
def flocke(q, x, y, r, br, arme=6, a0=-pi / 2, zweige=((0.35, 0.26), (0.58, 0.30), (0.80, 0.18)), w=255):
    s = q.b / q.h; P = lambda a, d: (x + cos(a) * d, y + s * sin(a) * d)
    for k in range(arme):
        a = a0 + tau * k / arme; q.linie([P(a, 0), P(a, r)], br, w)
        for d, l in zweige:
            for e in (-1, 1): q.linie([P(a, d * r), (x + cos(a) * d * r + cos(a + e * pi / 3) * l * r, y + s * (sin(a) * d * r + sin(a + e * pi / 3) * l * r))], br * 0.8, w)
    return q
def glasbild(name, warm):   # Bleiglas: Rauten, unten heller; Farbe und Glut
    import numpy as np
    b, h = 256, 512; u, v = np.meshgrid((np.arange(b) + .5) / b, (np.arange(h) + .5) / h); x, y = u * 4, v * 8; r = np.minimum(np.abs((x + y) % 1 - .5), np.abs((x - y) % 1 - .5)); blei = np.clip((0.5 - np.maximum(np.abs((x + y) % 1 - .5), np.abs((x - y) % 1 - .5))) / 0.06, 0, 1); nr = np.sin(np.floor(x + y) * 12.9 + np.floor(x - y) * 78.2) * 43758.5 % 1
    A, B_ = [np.array(c) for c in (((1.0, .62, .20), (1.0, .88, .52)) if warm else ((.16, .50, .95), (.62, .95, 1.0)))]; k = np.clip(0.25 + 0.6 * v + 0.35 * (nr - .5), 0, 1)[..., None]; C = A * (1 - k) + B_ * k; F_ = C * (0.55 + 0.45 * blei[..., None]) * blei[..., None] + np.array((.10, .10, .14)) * (1 - blei[..., None]); return buntbild(name, np.clip(F_, 0, 1)), buntbild(name + '_g', np.clip(C * blei[..., None] * (0.55 + 0.45 * v)[..., None], 0, 1))
G1, G2 = glasbild('glasw', True), glasbild('glask', False)
def rosette(q): [q.kreis(.5, .5, r, .02) for r in (.47, .30, .12)]; flocke(q, .5, .5, .45, .03); [q.kreis(.5 + .385 * cos(tau * i / 12), .5 + .385 * sin(tau * i / 12), .07, .014) for i in range(12)]
def wappenbild():
    import numpy as np, boden as B
    b, h = 384, 1024; u, v = np.meshgrid((np.arange(b) + .5) / b, (np.arange(h) + .5) / h); C = B.mix(B.lin('16307c') * np.ones((h, b, 3)), B.lin('2a1a78'), B.ss(.2, 1., v)) * (0.82 + 0.3 * B.fbm(u * 50, v * 8, 3, 1))[..., None]
    q = Z.Blatt(b, h); flocke(q, .5, .30, .36, .035); [flocke(q, .5, y, .13, .02) for y in (.58, .74)]; C = B.mix(C, B.lin('e8f4ff'), q.feld(1)); q = Z.Blatt(b, h); [q.linie([(x, 0), (x, 1)], .035) for x in (.07, .93)]; q.linie([(.07, .02), (.93, .02)], .03); return buntbild('wappen', B.mix(C, B.lin('f0c860'), q.feld(1)))

# ---- Stoffe: Schloss
SCHNEE = ('b8cce6', 'ffffff', 0.27, 0.45); EISK = ('ffffff', 0.5)
st = dict(stueck=0.12, kante=EISK, fuge=('1c2c50', 0.55), fugenweite=0.28, belag=SCHNEE, relief=0.55, tiefe=0.05)
MAR = [(0, '6f80a0'), (0.35, '93a6c2'), (0.7, 'bccadd'), (1, 'e2eaf4')]
stoff('quader', MAR, 0.8, **{**st, 'ziegel': (1.15, 0.52, 0.02, 0.42, 'G')}); stoff('marmor', MAR, 0.8, ader=('7488ac', 0.03, 0.4, 0.9), **st)
LAP = [(0, '0b1a4a'), (0.4, '16358a'), (0.75, '2754b8'), (1, '5688dc')]
stoff('schiefer', LAP, 1.4, stueck=0.10, kante=('9cc4ff', 0.55), fuge=('050a24', 0.6), fugenweite=0.2, relief=0.6, tiefe=0.05, belag=('b8cce6', 'ffffff', 0.10, 0.4), ziegel=(0.36, 0.31, 0.014, 0.6, 'G'))
stoff('lapis', LAP, 1.4, stueck=0.15, kante=('9cc4ff', 0.6), fuge=('050a24', 0.7), fugenweite=0.3, ader=('e8c46a', 0.012, 0.75, 1.3), relief=0.35, tiefe=0.03, belag=('b8cce6', 'ffffff', 0.16, 0.4))
stoff('gold', [(0, '7a4c14'), (0.5, 'c88e2c'), (1, 'f2cc66')], 1.5, stueck=0.1, kante=('fff2b8', 0.9), fuge=('2a1606', 0.6), fugenweite=0.25, glanz=('ffe9a0', 0.75, '5c360e'), relief=0.35, tiefe=0.03, belag=('b8cce6', 'ffffff', 0.05, 0.4))
EIS = [(0, '1a60ac'), (0.35, '3a98dc'), (0.7, '86d0f6'), (1, 'e4fbff')]; ei = dict(stueck=0.3, kante=('ffffff', 0.95), kantenweite=0.05, fuge=('0c3c80', 0.45), relief=0.45, tiefe=0.06, belag=('cfe0f4', 'ffffff', 0.10, 0.35))
stoff('eis', EIS, 1.2, glut=('03101e', '0e4668'), **ei); stoff('eisglut', [(0, '3aa8e8'), (0.5, '8ce4ff'), (1, 'f4ffff')], 1.4, glut=('1c86b8', '8cecff'), **{**ei, 'belag': None})
stoff('schnee', [(0, 'c4d6ec'), (0.5, 'e6effa'), (1, 'ffffff')], 1.0, stueck=0.05, kante=('ffffff', 0.3), fuge=('7c9ccc', 0.45), relief=0.5, tiefe=0.05)
for n, G in (('glasw', G1), ('glask', G2)): stoff(n, MAR, 1.0, stueck=0, relief=0.3, tiefe=0.02, gemaelde=dict(farbe=G[0], glut=G[1]), fuge=('0a1030', 0.5), fugenweite=0.2)
stoff('tuch', [(0, '10245c'), (1, '2c4cae')], 1.0, stueck=0, relief=0.5, tiefe=0.04, gemaelde=dict(farbe=wappenbild()), fuge=('060a20', 0.5), fugenweite=0.2)
stoff('rose', LAP, 1.4, stueck=0, relief=0.35, tiefe=0.03, gravur=dict(bild=grav('rosette', 768, 768, rosette), farbe='bff2ff', tiefe=0.7, glut='4cc8ff', deck=0.95)); stoff('fahne', [(0, '8c1420'), (0.5, 'c02830'), (1, 'e85848')], 1.0, stueck=0.1, relief=0.5, tiefe=0.04)
# ---- Stoffe: Dorf und Fels
HOLZ = [(0, '3a2416'), (0.4, '5e3c22'), (0.75, '8a5c34'), (1, 'b4844e')]; hz_ = dict(stueck=0.35, kante=('e0b880', 0.45), fuge=('140a06', 0.7), fugenweite=0.3, relief=0.7, tiefe=0.05, belag=('b8cce6', 'ffffff', 0.18, 0.4))
stoff('holz', HOLZ, 1.6, streck=(3.2, 3.2, 0.5), **hz_); stoff('stamm', HOLZ, 1.4, streck=(0.7, 2.6, 2.6), **hz_); stoff('hirn', [(0, '7a5230'), (0.5, 'b08450'), (1, 'e0bc84')], 5.0, stueck=0.2, kante=('f0d8a8', 0.4), fuge=('2a160a', 0.7), fugenweite=0.2, relief=0.4, tiefe=0.03)
stoff('blau', [(0, '1c3c6c'), (0.5, '2f68a4'), (1, '6aa6d8')], 1.8, stueck=0.25, kante=('cfe6ff', 0.5), fuge=('0a1428', 0.7), fugenweite=0.2, relief=0.5, tiefe=0.03, belag=('b8cce6', 'ffffff', 0.08, 0.3)); stoff('rot', [(0, '6c1c1c'), (0.5, 'a4342c'), (1, 'd86a4c')], 1.8, stueck=0.25, kante=('ffd8c0', 0.5), fuge=('280808', 0.7), fugenweite=0.2, relief=0.5, tiefe=0.03, belag=('b8cce6', 'ffffff', 0.08, 0.3))
stoff('putz', [(0, 'c4b494'), (0.5, 'e2d4b4'), (1, 'f6ecd4')], 1.2, stueck=0.10, kante=('ffffff', 0.25), fuge=('5c4a34', 0.6), fugenweite=0.35, relief=0.5, tiefe=0.03, belag=('b8cce6', 'ffffff', 0.06, 0.4))
stoff('stein', [(0, '4a5262'), (0.4, '6c7688'), (0.75, '929cac'), (1, 'bcc4d0')], 1.3, stueck=0.5, kante=('e8eef8', 0.55), fuge=('12161f', 0.75), fugenweite=0.3, relief=0.7, tiefe=0.06, belag=('b8cce6', 'ffffff', 0.24, 0.4)); stoff('schindel', [(0, '34281f'), (0.45, '584434'), (0.8, '7c624a'), (1, '9c8264')], 1.6, stueck=0.4, kante=('d8c4a4', 0.5), fuge=('100a06', 0.7), fugenweite=0.2, relief=0.6, tiefe=0.05, belag=('b8cce6', 'ffffff', 0.22, 0.4), ziegel=(0.30, 0.42, 0.016, 0.5, 'G'))
stoff('fels', [(0, '3c4656'), (0.4, '5a6678'), (0.75, '7e8a9c'), (1, 'a8b2c2')], 0.55, stueck=0.3, kante=('dfe8f4', 0.5), kantenweite=0.10, fuge=('10151f', 0.75), fugenweite=1.2, relief=0.9, tiefe=0.16, belag=('b8cce6', 'ffffff', 0.34, 0.4)); stoff('eisen', [(0, '20232c'), (0.5, '3c424e'), (1, '6c7482')], 2.0, stueck=0.1, kante=('c0ccdc', 0.7), fuge=('06080c', 0.7), fugenweite=0.2, relief=0.4, tiefe=0.03); stoff('laterne', [(0, 'ffc860'), (1, 'fff0b8')], 2.0, glut=('ffa040', 'ffe098'), fuge=('301808', 0.4))

# ================================================================ Turmglieder
def zinnen(a, r, z, n, g=1.0, lage=None):   # Wehrgang: Kragsteine, Boden, Brüstung, Zinnen mit Schneekappe
    kranz(a, 'krag', r + 0.10 * g, z - 0.62 * g, n * 2, (0.26 * g, 0.62 * g, 0.62 * g), 'marmor', lage)
    ringprofil(a, 'gang', [(r - 0.1, z - 0.02), (r + 0.46 * g, z - 0.02), (r + 0.52 * g, z + 0.06), (r + 0.52 * g, z + 0.24), (r + 0.44 * g, z + 0.28), (r + 0.44 * g, z + 0.85 * g), (r + 0.16 * g, z + 0.85 * g), (r + 0.16 * g, z + 0.2)], 'marmor', n, lage); ringprofil(a, 'gangg', [(r + 0.45 * g, z + 0.36), (r + 0.49 * g, z + 0.40), (r + 0.49 * g, z + 0.50), (r + 0.45 * g, z + 0.54)], 'gold', n, lage)
    kranz(a, 'zinne', r + 0.30 * g, z + 0.83 * g, n, (0.62 * g, 0.34 * g, 0.66 * g), 'marmor', lage, kopf=lambda L: (a.quader((0.72 * g, 0.44 * g, 0.12 * g), 'lapis', L @ T(0, 0, 0.66 * g), fase=0.03), a.haube((0.70 * g, 0.42 * g, 0.16 * g), 'schnee', L @ T(0, 0, 0.77 * g))))
def rundfenster(a, art, r, z, n, b, h, glas='glasw', lage=None, w0=-pi / 2, nur=None, rahmen='marmor'):
    for i in range(n):
        if nur and i not in nur: continue
        w = w0 + tau * i / n; fenster(a, art, b, h, (lage or M.Identity(4)) @ T(cos(w) * r, sin(w) * r, z, w + pi / 2), glas, rahmen, 'gold', schnee='schnee')
def fahne(a, z, g=1.0, lage=None, w=0.4):
    L = (lage or M.Identity(4)) @ M.Rotation(w, 4, 'Z'); X = [i / 7 for i in range(8)]; a.dreh([(0.035 * g, z), (0.03 * g, z + 2.4 * g), (0, z + 2.5 * g)], 'gold', 6, lage); P = [[(0.03 + x * 1.5 * g, 0.10 * g * sin(x * 7) * x, z + (1.45 + 0.12 * sin(x * 5)) * g + k * (0.85 - 0.45 * x) * g) for x in X] for k in (0, 0.5, 1)]; gitter(a, P, [[(x, k) for x in X] for k in (0, .5, 1)], 'fahne', L)
def banner(a, lage, b=1.3, h=4.0):
    with a.gleich(('banner', b, h), 1): P = [[(-b / 2 + b * i / 4, -0.10 - 0.05 * sin(i * 1.6 + j * 0.8), h * (1 - j / 8) - (0.35 * (1 - abs(i / 2 - 1)) if j == 8 else 0)) for i in range(5)] for j in range(8, -1, -1)]; gitter(a, P, [[(i / 4, 1 - j / 8) for i in range(5)] for j in range(8, -1, -1)], 'tuch', lage); a.rohr([(-b / 2 - 0.12, -0.1, h + 0.03), (b / 2 + 0.12, -0.1, h + 0.03)], 0.045, 'gold', 6, lage)
def eisgruppe(a, L, s=1.0, n=7, mat='eis'):
    for i in range(n): w = a.r.uniform(0, tau); d = a.r.uniform(0, 0.8) * s * (i > 0); h = (2.6 if i == 0 else a.r.uniform(0.9, 2.0)) * s; a.kristall(h * 0.16, h, 'eisglut' if i % 4 == 1 else mat, L @ T(cos(w) * d, sin(w) * d, -0.2 * s, w, a.r.gauss(0, 0.22), a.r.gauss(0, 0.22)), 6, spitze=0.45)
def turmfuss(a, r, n, h=2.08, lage=None):   # schräger Sockel mit Wulst
    mantel(a, 'fuss', lambda z: r + 0.55 * max(0, 1 - z / h) ** 1.4 + 0.05, 0, h, 'quader', n, h, lage=lage, nv=3); ringprofil(a, 'wulst', [(r + 0.02, h - 0.06), (r + 0.16, h + 0.0), (r + 0.20, h + 0.12), (r + 0.14, h + 0.24), (r, h + 0.30)], 'marmor', n, lage)

# Turm A: rund, Wehrgang mit Zinnen, darüber schmaleres Obergeschoss mit Glockendach
def turm_a():
    a = Bau('B2_TurmA', 11, fern=1, naht=0.0015); r = 2.35; n = 12; turmfuss(a, r, n); mantel(a, 'ta', r, 2.08, 12.48, 'quader', n); ringprofil(a, 'band', [(r, 7.1), (r + 0.12, 7.16), (r + 0.12, 7.46), (r, 7.52)], 'lapis', n); ringprofil(a, 'bandg', [(r + 0.10, 7.02), (r + 0.16, 7.06), (r + 0.16, 7.14), (r + 0.1, 7.18)], 'gold', n); ringprofil(a, 'bandg', [(r + 0.10, 7.44), (r + 0.16, 7.48), (r + 0.16, 7.56), (r + 0.1, 7.6)], 'gold', n)
    rundfenster(a, 'fa', r, 8.6, 6, 0.75, 1.9); rundfenster(a, 'fa2', r, 4.0, 3, 0.6, 1.4, w0=-pi / 2 + 0.35); zinnen(a, r, 12.5, n); r2 = 1.85; mantel(a, 'ta2', r2, 12.6, 16.76, 'quader', n); rundfenster(a, 'fa', r2, 14.0, 6, 0.75, 1.9, w0=-pi / 2 + pi / 6)
    kranz(a, 'zahn', r2 + 0.12, 16.4, 24, (0.2, 0.3, 0.32), 'marmor'); ringprofil(a, 'kranzg', [(r2, 16.7), (r2 + 0.3, 16.74), (r2 + 0.34, 16.84), (r2 + 0.2, 16.92)], 'gold', n); dach(a, 'da', r2, 16.9, 7.4, 'schiefer', 16, 12, p=1.22, ueber=0.75, nu=1, rippen=('gold', 8, 0.05)); schneekranz(a, r2 + 0.55, 17.05, dick=0.17, saat=1.3); zapfenring(a, r2 + 0.72, 16.92, 16, 'eis', (0.25, 0.9)); spitze(a, 24.1, 1.0, 'gold', kugel='eisglut'); banner(a, T(0, -r - 0.05, 2.75, 0), 1.25, 3.9) if False else None
    schneekranz(a, r + 0.30, 2.5, dick=0.12, saat=4.1); return a
# Turm B: achteckig, offene Laterne mit Eiskristall obenauf
def turm_b():
    a = Bau('B2_TurmB', 12, fern=1); r = 2.45; n = 8; w0 = pi / 8; turmfuss(a, r, n, lage=M.Rotation(w0, 4, 'Z')); L8 = M.Rotation(w0, 4, 'Z'); mantel(a, 'tb', r, 2.08, 10.4, 'quader', n, nu=1, lage=L8)
    for i in range(8): w = w0 + tau * i / 8; a.rohr([(cos(w) * (r + 0.02), sin(w) * (r + 0.02), 2.2), (cos(w) * (r + 0.02), sin(w) * (r + 0.02), 10.6)], 0.17, 'marmor', 6, spitz=False)
    q = r * cos(pi / 8); rundfenster(a, 'fb', q, 6.2, 4, 0.8, 2.2); rundfenster(a, 'fb2', q, 3.4, 4, 0.55, 1.2, w0=-pi / 4); zinnen(a, r, 10.6, n * 2, 0.92)
    r2 = 1.75; ringprofil(a, 'podest', [(r2 + 0.35, 10.8), (r2 + 0.35, 11.5), (r2 + 0.2, 11.6), (0.2, 11.62)], 'marmor', n, L8)   # Laterne: acht Säulen, Spitzbogen, Kristall in der Mitte
    for i in range(8):
        w = w0 + tau * i / 8
        with a.gleich('laternsaeule', 2): a.dreh([(0.26, 11.5), (0.26, 11.66), (0.15, 11.76), (0.14, 14.1), (0.24, 14.3), (0.28, 14.5)], 'marmor', 8, T(cos(w) * r2, sin(w) * r2, 0))
        w += pi / 8; q2 = r2 * cos(pi / 8); s = 2 * r2 * sin(pi / 8)
        with a.gleich('laternbogen', 2): a.leiste(spitzbogen(s / 2 - 0.12, 13.6, 13.7, 14.55, 5), [(0.0, -0.10), (0.16, -0.10), (0.16, 0.10), (0.0, 0.10)], 'gold', lage=T(cos(w) * q2, sin(w) * q2, 0, w + pi / 2)); a.quader((s, 0.3, 0.5), 'marmor', T(cos(w) * q2, sin(w) * q2, 14.45, w + pi / 2), fase=0.03)
    eisgruppe(a, T(0, 0, 11.7), 0.95, 6, 'eisglut'); ringprofil(a, 'kranzb', [(r2 - 0.1, 14.9), (r2 + 0.35, 14.92), (r2 + 0.42, 15.05), (r2 + 0.3, 15.15)], 'gold', n, L8); dach(a, 'db', r2 + 0.05, 15.1, 6.2, 'schiefer', 8, 10, p=1.35, ueber=0.75, lage=L8, rippen=('gold', 8, 0.055)); schneekranz(a, r2 + 0.5, 15.25, dick=0.15, saat=2.2, n=16); zapfenring(a, r2 + 0.7, 15.1, 14, 'eis', (0.25, 0.8)); spitze(a, 21.1, 1.0, 'gold', flocke='eisglut'); return a
# Turm C: schlank, zweistufig, mit Erkertürmchen
def turm_c():
    a = Bau('B2_TurmC', 13, fern=1, naht=0.0015); r = 1.55; n = 10; turmfuss(a, r, n); mantel(a, 'tc', r, 2.08, 14.56, 'quader', n); rundfenster(a, 'fc', r, 9.6, 5, 0.6, 1.6); rundfenster(a, 'fc', r, 5.0, 5, 0.6, 1.6, w0=-pi / 2 + pi / 5)
    ringprofil(a, 'cc', [(r, 11.6), (r + 0.12, 11.66), (r + 0.12, 11.9), (r, 11.96)], 'lapis', n); mantel(a, 'tc2', lambda z: r + 0.5 * min(1, max(0, (z - 13.4) / 0.9)), 13.4, 14.4, 'marmor', n, 1.0); r2 = r + 0.5; mantel(a, 'tc3', r2, 14.4, 17.0, 'quader', n, 2.6); rundfenster(a, 'fc2', r2, 15.0, 5, 0.65, 1.45, 'glasw'); kranz(a, 'zahnc', r2 + 0.1, 16.7, 20, (0.2, 0.28, 0.28), 'marmor'); ringprofil(a, 'kranzc', [(r2, 16.96), (r2 + 0.26, 17.0), (r2 + 0.3, 17.1), (r2 + 0.2, 17.16)], 'gold', n)
    dach(a, 'dc', r2, 17.1, 8.2, 'schiefer', 14, 13, p=1.18, ueber=0.6, rippen=('gold', 7, 0.045)); schneekranz(a, r2 + 0.45, 17.25, dick=0.15, saat=6.0); zapfenring(a, r2 + 0.56, 17.12, 14, 'eis', (0.25, 0.8)); spitze(a, 25.1, 0.9, 'gold')
    L = T(cos(-pi / 2 + 0.9) * (r + 0.55), sin(-pi / 2 + 0.9) * (r + 0.55), 0); mantel(a, 'ek0', lambda z: 0.12 + 0.62 * min(1, max(0.0, (z - 8.0) / 1.2)) ** 0.6, 8.0, 9.2, 'marmor', 8, 1.2, 1, 3, lage=L); mantel(a, 'ek', 0.74, 9.2, 11.8, 'quader', 8, 2.6, 1, lage=L); fenster(a, 'fek', 0.42, 1.1, L @ T(cos(-pi / 2 + 0.9) * 0.70, sin(-pi / 2 + 0.9) * 0.70, 10.0, 0.9), 'glasw', 'marmor', 'gold'); dach(a, 'dek', 0.74, 11.8, 3.2, 'schiefer', 8, 7, p=1.25, ueber=0.28, lage=L, rippen=('gold', 4, 0.03)); spitze(a, 14.9, 0.5, 'gold', L); schneekranz(a, 0.95, 11.9, dick=0.09, lage=L, n=12, saat=3); return a
# Ringmauer: 7,75 m breit, außen Anzug, Strebepfeiler, Wehrgang auf Bögen, Wappenbanner
def mauer(name, saat, art):
    a = Bau(name, saat, fern=1); B_ = 7.75; H = 7.3; yb = -0.95
    for j in range(3):   # untere Zone mit Anzug
        for i in range(4):
            x0 = -B_ / 2 + B_ * i / 4; z0, z1 = j * 0.7, (j + 1) * 0.7; Y = lambda z: yb - 0.42 * max(0, 1 - z / 2.1) ** 1.3
            with a.gleich(('mf', j), 4): gitter(a, [[(x0 + B_ / 8 * k, Y(z), z) for k in range(3)] for z in (z0, z1)], [[(i * B_ / 4 + B_ / 8 * k + 30, z) for k in range(3)] for z in (z0, z1)], 'quader')
    wand(a, 'mw', B_, 4.16, 'quader', T(0, yb, 0), 2.1, 8, z0=2.1); wand(a, 'mi', B_, 6.24, 'quader', T(0, 0.95, 0, pi), 2.1, 8); a.quader((B_, 0.22, 0.20), 'marmor', T(0, yb - 0.06, 2.0), fase=0.05)
    for x in (-B_ / 2 + 0.02, 0, B_ / 2 - 0.02) if art == 0 else (-B_ / 2 + 0.02, B_ / 2 - 0.02):   # Streben
        with a.gleich('strebe', 2): a.quader((0.85, 1.15, 3.2), 'marmor', T(x, yb - 0.30, 0), fase=0.06, keil=(0.92, 0.72)); a.quader((0.72, 0.62, 1.9), 'marmor', T(x, yb - 0.14, 3.2), fase=0.05, keil=(0.9, 0.7)); a.quader((0.95, 0.95, 0.16), 'lapis', T(x, yb - 0.25, 3.16), fase=0.03); a.haube((0.85, 0.75, 0.2), 'schnee', T(x, yb - 0.38, 3.3))
    m = 10
    for i in range(m):   # Bogenfries unter dem Wehrgang
        x = -B_ / 2 + B_ * (i + 0.5) / m
        with a.gleich('fries', 3): a.quader((0.24, 0.55, 0.55), 'marmor', T(x - B_ / m / 2, yb - 0.24, 5.62), fase=0.04, keil=(1, 0.95)); a.leiste(rundbogen(B_ / m / 2 - 0.10, 6.0, 6.02, 6), [(0, 0.1), (0, -0.42), (0.16, -0.42), (0.16, 0.1)], 'marmor', lage=T(x, yb, 0)) if False else a.quader((B_ / m - 0.2, 0.42, 0.22), 'marmor', T(x, yb - 0.2, 6.06), fase=0.03)
    a.quader((B_, 2.6, 0.26), 'marmor', T(0, -0.18, 6.26), fase=0.05); a.quader((B_, 0.12, 0.10), 'gold', T(0, yb - 0.55, 6.50), fase=0.02)
    for y, h in ((yb - 0.36, 0.85), (0.90, 0.6)): a.quader((B_, 0.34, h), 'marmor', T(0, y, 6.52), fase=0.03)
    n = 7
    for i in range(n):
        with a.gleich('mzinne', 5): x = -B_ / 2 + B_ * (i + 0.5) / n; a.quader((0.66, 0.40, 0.78), 'marmor', T(x, yb - 0.36, 7.36), fase=0.04); a.quader((0.78, 0.52, 0.13), 'lapis', T(x, yb - 0.36, 8.12), fase=0.03); a.haube((0.76, 0.50, 0.20), 'schnee', T(x, yb - 0.36, 8.23))
    a.haube((B_ - 0.05, 1.5, 0.16), 'schnee', T(0, 0.0, 6.5)); a.zapfen((-B_ / 2 + 0.2, yb - 0.62, 6.3), (B_ / 2 - 0.2, yb - 0.62, 6.3), 15, 'eis', (0.2, 0.85), 0.055)
    if art == 0: [banner(a, T(sx * B_ / 4, yb - 0.02, 2.55), 1.2, 2.9) for sx in (-1, 1)]
    else: fenster(a, 'mfen', 1.0, 2.0, T(-1.3, yb, 3.0), 'glasw', 'marmor', 'gold', schnee='schnee'); fenster(a, 'mfen', 1.0, 2.0, T(1.3, yb, 3.0), 'glasw', 'marmor', 'gold', schnee='schnee'); eisgruppe(a, T(-3.0, yb - 0.5, 0), 0.62, 5)
    return a
# Torhaus: zwei Rundtürme, Spitzbogentor (4 m breit), Galerie, Giebel mit Eisrose
def tor():
    a = Bau('B2_Tor', 21, fern=1, naht=0.0015); w, zk, zt = 2.12, 2.9, 5.55; bo = spitzbogen(w, 0, zk, zt, 10); yv, yh = -1.35, 1.35; HO = 10.4
    for y, dr in ((yv, 0), (yh, pi)): a.wandloch(spitzbogen(w + 0.36, 0, zk, zt + 0.42, 10), -3.7, 3.7, 0, HO, 0, 'quaderw', T(0, y, 0, dr)); [a.leiste(spitzbogen(w + e, 0, zk, zt + e * 1.2, 10), [(0, 0.2), (0, -t), (0.13, -t - 0.06), (0.15, 0.2)], m_, lage=T(0, y, 0, dr)) for e, t, m_ in ((0.34, 0.16, 'marmor'), (0.18, 0.06, 'gold'), (0.02, -0.04, 'marmor'))]
    b = [(x, z) for x, z in bo]; gitter(a, [[(x, yv, z) for x, z in b], [(x, 0, z) for x, z in b], [(x, yh, z) for x, z in b]], [[(i * 0.6, y) for i in range(len(b))] for y in (0, 1.35, 2.7)], 'quader')   # Laibung
    a.scheibe([(1.25 * cos(tau * i / 20), 7.75 + 1.25 * sin(tau * i / 20)) for i in range(20)], yv - 0.05, 'rose'); a.leiste([(1.25 * cos(-tau * i / 20), 7.75 + 1.25 * sin(-tau * i / 20)) for i in range(20)], [(0, 0), (0, -0.2), (0.16, -0.24), (0.2, 0)], 'gold', True, T(0, yv, 0)); [fenster(a, 'tf', 0.55, 1.7, T(sx * 2.05, yv, 6.7), 'glasw', 'marmor', 'gold', schnee='schnee') for sx in (-1, 1)]; [fenster(a, 'tf', 0.55, 1.7, T(x, yh, 6.7, pi), 'glasw', 'marmor', 'gold') for x in (-1.6, 0, 1.6)]
    a.quader((7.0, 3.3, 0.28), 'marmor', T(0, 0, 9.3), fase=0.05); a.quader((7.0, 3.4, 0.1), 'gold', T(0, 0, 9.58), fase=0.02); [a.quader((0.26, 0.5, 0.5), 'marmor', T(-3.0 + 0.6 * i, yv - 0.16, 8.86), fase=0.04) for i in range(11)]
    [a.quader((0.56, 0.36, 0.8), 'marmor', T(-2.9 + 0.97 * i, y, 10.35), fase=0.04) for i in range(7) for y in (yv - 0.12, yh + 0.12)]; [a.haube((0.56, 0.38, 0.18), 'schnee', T(-2.9 + 0.97 * i, y, 11.14)) for i in range(7) for y in (yv - 0.12, yh + 0.12)]; a.haube((6.4, 2.2, 0.24), 'schnee', T(0, 0, 10.36))
    G_ = [(-2.6, 10.3), (0, 14.4), (2.6, 10.3)]; a.scheibe(G_, -0.5, 'marmor'); a.scheibe([(x, z) for x, z in G_], -0.5, 'marmor', T(0, 0, 0, pi)); a.leiste(G_, [(-0.02, -0.8), (-0.02, 0.8), (0.30, 0.8), (0.30, -0.8)], 'marmor'); a.leiste([(x * 0.98, z - 0.02) for x, z in G_], [(0.24, -0.86), (0.24, 0.86), (0.36, 0.86), (0.36, -0.86)], 'gold'); fenster(a, 'gf', 1.0, 2.3, T(0, -0.52, 10.75), 'glask', 'gold', 'gold'); a.kristall(0.30, 1.9, 'eisglut', T(0, 0, 14.6), 6, spitze=0.6); [a.kristall(0.14, 0.9, 'eis', T(sx * t * 2.6, -0.3, 14.7 - t * 4.1, 0, 0, sx * 0.25), 5) for sx in (-1, 1) for t in (0.3, 0.6)]
    for sx in (-1, 1):   # Tortürme
        L = T(sx * 4.75, -0.35, 0); r = 1.75; turmfuss(a, r, 12, lage=L); mantel(a, 'tt', r, 2.08, 12.48, 'quader', 12, lage=L); banner(a, L @ T(0, -r - 0.02, 3.1), 1.35, 4.6); rundfenster(a, 'ttf', r, 9.0, 4, 0.7, 1.8, lage=L); ringprofil(a, 'ttb', [(r, 8.2), (r + 0.12, 8.26), (r + 0.12, 8.52), (r, 8.58)], 'lapis', 12, L); zinnen(a, r, 12.5, 12, 0.85, L); mantel(a, 'tt2', 1.3, 12.6, 15.2, 'quader', 12, 2.6, lage=L); rundfenster(a, 'ttf2', 1.3, 13.4, 4, 0.55, 1.3, lage=L, w0=-pi / 4); dach(a, 'dt', 1.3, 15.2, 6.6, 'schiefer', 12, 11, p=1.25, ueber=0.6, lage=L, rippen=('gold', 6, 0.05)); ringprofil(a, 'ttg', [(1.3, 14.9), (1.6, 15.0), (1.66, 15.12), (1.5, 15.2)], 'gold', 12, L); schneekranz(a, 1.75, 15.32, dick=0.15, lage=L, saat=sx * 3, n=16); zapfenring(a, 1.86, 15.18, 12, 'eis', (0.2, 0.7), lage=L); spitze(a, 21.6, 0.95, 'gold', L, kugel='eisglut')
    return a
stoff('quaderw', MAR, 0.8, **{**st, 'ziegel': (1.15, 0.52, 0.02, 0.42)})

# Bergfried: Palas mit Strebepfeilern, achteckiger Mittelturm (47 m), vier Ecktürme, Bogenbrücken, Erker, Eis
def bergfried():
    a = Bau('B2_Bergfried', 31, fern=1, naht=0.0015); I = M.Identity(4); BX, BY, H = 13.6, 8.6, 12.48
    for L, b in ((T(0, -BY / 2, 0), BX), (T(0, BY / 2, 0, pi), BX), (T(BX / 2, 0, 0, pi / 2), BY), (T(-BX / 2, 0, 0, -pi / 2), BY)): wand(a, 'pw', b, H, 'quader', L, 2.1, 8)
    for z in (4.4, 9.0): a.quader((BX + 0.3, BY + 0.3, 0.26), 'marmor', T(0, 0, z), fase=0.05); a.quader((BX + 0.38, BY + 0.38, 0.09), 'gold', T(0, 0, z + 0.26), fase=0.02)
    for sx in (-1, 1): fenster(a, 'pf', 1.35, 3.4, T(sx * 4.1, -BY / 2, 5.0), 'glask', 'marmor', 'gold', schnee='schnee'); fenster(a, 'pf2', 0.9, 2.2, T(sx * 4.1, -BY / 2, 9.8), 'glasw', 'marmor', 'gold', schnee='schnee'); [fenster(a, 'pf2', 0.9, 2.2, T(sx * BX / 2, y, z, sx * pi / 2), 'glasw', 'marmor', 'gold', schnee='schnee') for y in (-2, 0, 2) for z in (5.4, 9.8)]
    for x in (-2.4, 2.4):
        with a.gleich('pstrebe', 2): a.quader((0.8, 1.5, 6.2), 'marmor', T(x, -BY / 2 - 0.6, 0), fase=0.07, keil=(0.95, 0.65)); a.quader((0.66, 0.85, 4.6), 'marmor', T(x, -BY / 2 - 0.3, 6.2), fase=0.06, keil=(0.95, 0.7)); a.quader((0.95, 1.3, 0.2), 'lapis', T(x, -BY / 2 - 0.5, 6.15), fase=0.04); a.kristall(0.24, 1.7, 'eis', T(x, -BY / 2 - 0.35, 10.7), 6, spitze=0.6); a.haube((0.8, 0.9, 0.26), 'schnee', T(x, -BY / 2 - 0.62, 6.34))
    # Schaugiebel mit Rosenfenster
    G_ = [(-2.35, 10.4), (0, 16.6), (2.35, 10.4)]; a.scheibe([(-2.3, 0), (2.3, 0), (2.3, 10.6), (0, 16.4), (-2.3, 10.6)], -BY / 2 - 0.35, 'quaderw'); a.leiste(G_, [(-0.05, -BY / 2 - 0.7), (-0.05, -BY / 2 + 1.0), (0.32, -BY / 2 + 1.0), (0.32, -BY / 2 - 0.7)], 'marmor'); a.leiste(G_, [(0.26, -BY / 2 - 0.78), (0.26, -BY / 2 + 1.0), (0.38, -BY / 2 + 1.0), (0.38, -BY / 2 - 0.78)], 'gold'); a.scheibe([(1.6 * cos(tau * i / 28), 9.4 + 1.6 * sin(tau * i / 28)) for i in range(28)], -BY / 2 - 0.42, 'rose'); a.leiste([(1.6 * cos(-tau * i / 28), 9.4 + 1.6 * sin(-tau * i / 28)) for i in range(28)], [(0, 0), (0, -0.26), (0.2, -0.30), (0.26, 0)], 'gold', True, T(0, -BY / 2 - 0.36, 0)); fenster(a, 'pt', 1.9, 5.0, T(0, -BY / 2 - 0.38, 1.4), 'glask', 'gold', 'gold', tief=0.2, br=0.2); a.kristall(0.34, 2.2, 'eisglut', T(0, -BY / 2, 16.8), 6, spitze=0.6)
    a.quader((BX + 0.9, BY + 0.9, 0.34), 'marmor', T(0, 0, H - 0.2), fase=0.06); a.quader((BX + 0.98, BY + 0.98, 0.1), 'gold', T(0, 0, H + 0.14), fase=0.02)
    for (x0, y0, x1, y1) in ((-BX / 2, -BY / 2, BX / 2, -BY / 2), (-BX / 2, BY / 2, BX / 2, BY / 2), (-BX / 2, -BY / 2, -BX / 2, BY / 2), (BX / 2, -BY / 2, BX / 2, BY / 2)):
        l = math.hypot(x1 - x0, y1 - y0); m = round(l / 1.1); w = math.atan2(y1 - y0, x1 - x0)
        for i in range(m):
            with a.gleich('pzinne', 5): L = T(x0 + (x1 - x0) * (i + .5) / m, y0 + (y1 - y0) * (i + .5) / m, H + 0.2, w); a.quader((0.66, 0.4, 1.1), 'marmor', L, fase=0.04); a.haube((0.66, 0.42, 0.2), 'schnee', L @ T(0, 0, 1.08))
    a.haube((BX - 0.6, BY - 0.6, 0.3), 'schnee', T(0, 0, H + 0.2))
    # Mittelturm
    r = 3.5; L8 = M.Rotation(pi / 8, 4, 'Z'); Lm = T(0, 0.6, 0); mantel(a, 'mt', r, 12.48, 27.04, 'quader', 8, nu=1, lage=Lm @ L8)
    for i in range(8): w = pi / 8 + tau * i / 8; a.rohr([(cos(w) * r, sin(w) * r + 0.6, 12.5), (cos(w) * r, sin(w) * r + 0.6, 27.2)], 0.24, 'marmor', 6, spitz=False)
    q = r * cos(pi / 8); rundfenster(a, 'mf1', q, 16.2, 4, 1.15, 3.6, 'glask', Lm); rundfenster(a, 'mf2', q, 22.2, 8, 0.95, 2.8, 'glasw', Lm); [ringprofil(a, 'mb', [(r + 0.02, z), (r + 0.18, z + 0.08), (r + 0.18, z + 0.42), (r + 0.02, z + 0.5)], m_, 8, Lm @ L8) for z, m_ in ((20.8, 'lapis'), (26.0, 'lapis'))]; ringprofil(a, 'mbg', [(r + 0.1, 20.66), (r + 0.24, 20.7), (r + 0.24, 20.82), (r + 0.1, 20.86)], 'gold', 8, Lm @ L8); zinnen(a, r + 0.12, 27.2, 16, 1.15, Lm)
    r2 = 2.6; mantel(a, 'mt2', r2, 27.3, 31.46, 'quader', 8, nu=1, lage=Lm @ L8); rundfenster(a, 'mf3', r2 * cos(pi / 8), 28.6, 8, 0.75, 2.1, 'glasw', Lm); kranz(a, 'mz', r2 + 0.16, 31.1, 24, (0.26, 0.36, 0.36), 'marmor', Lm); ringprofil(a, 'mk', [(r2, 31.44), (r2 + 0.42, 31.5), (r2 + 0.48, 31.66), (r2 + 0.3, 31.76)], 'gold', 16, Lm); dach(a, 'dm', r2, 31.7, 13.2, 'schiefer', 16, 20, p=1.2, ueber=0.95, lage=Lm, rippen=('gold', 8, 0.08)); schneekranz(a, r2 + 0.7, 31.95, dick=0.24, lage=Lm, saat=8.1, n=28); zapfenring(a, r2 + 0.92, 31.72, 22, 'eis', (0.4, 1.5), 0.08, Lm); spitze(a, 44.6, 1.5, 'gold', Lm, flocke='eisglut')
    for i, w in enumerate((-pi / 2 + pi / 4, -pi / 2 - pi / 4, pi / 2)):   # vier Gauben am Dach
        L = Lm @ T(cos(w) * 1.95, sin(w) * 1.95, 34.2, w + pi / 2)
        with a.gleich('gaube', 1): a.quader((0.95, 1.5, 1.5), 'marmor', L @ T(0, 0.4, 0), fase=0.03); a.scheibe([(-0.3, 0.3), (0.3, 0.3), (0.3, 1.0), (0, 1.4), (-0.3, 1.0)], -0.37, 'glasw', L); a.platte([(-0.75, 0), (0.75, 0), (0, 1.5)], -0.95, 0.65, 'schiefer', L @ T(0, 0, 1.35) @ M.Rotation(pi / 2, 4, 'X') @ T(0, 0, 0.0), fase=0.02); a.kristall(0.07, 0.6, 'gold', L @ T(0, -0.55, 2.75), 5)
    # Ecktürme
    for (x, y, r, z1, hd, w0) in ((-6.3, -3.3, 1.75, 18.72, 8.0, 0), (6.3, -3.3, 1.75, 20.8, 8.4, 0.3), (-6.0, 3.6, 2.05, 24.96, 9.6, 0), (6.0, 3.6, 1.9, 22.88, 9.0, 0.2)):
        L = T(x, y, 0); turmfuss(a, r, 12, lage=L); mantel(a, 'et', r, 2.08, z1, 'quader', 12, lage=L); [rundfenster(a, 'ef', r, z, 3, 0.65, 1.7, lage=L, w0=-pi / 2 + w0 + k) for z, k in ((6.4, 0), (11.4, 0.5), (z1 - 3.6, 0.2))]; zinnen(a, r, z1, 12, 0.85, L); r3 = r - 0.42; mantel(a, 'et2', r3, z1 + 0.1, z1 + 2.7, 'quader', 12, 2.6, lage=L); rundfenster(a, 'ef2', r3, z1 + 0.9, 4, 0.5, 1.3, lage=L); ringprofil(a, 'eg', [(r3, z1 + 2.5), (r3 + 0.28, z1 + 2.56), (r3 + 0.32, z1 + 2.68), (r3 + 0.2, z1 + 2.76)], 'gold', 12, L); dach(a, 'de', r3, z1 + 2.72, hd, 'schiefer', 12, 13, p=1.2, ueber=0.6, lage=L, rippen=('gold', 6, 0.05)); schneekranz(a, r3 + 0.42, z1 + 2.85, dick=0.17, lage=L, saat=x + y, n=18); zapfenring(a, r3 + 0.56, z1 + 2.72, 12, 'eis', (0.3, 1.0), lage=L); spitze(a, z1 + 2.6 + hd, 1.0, 'gold', L, kugel='eisglut')
    for x, y, z, xm in ((-6.0, 3.6, 21.0, -2.8), (6.0, 3.6, 19.0, 2.8)): bruecke(a, 'br', (x * 0.72, 0.6 + (y - 0.6) * 0.72, z), (x * 0.5, 0.6 + (y - 0.6) * 0.45, z + 0.1), 1.5, 'marmor', 1.1) if False else None
    bruecke(a, 'br', (-5.1, -2.6, 16.6), (-2.3, -0.9, 18.2), 1.3, 'marmor', 0.9); bruecke(a, 'br', (5.1, -2.6, 18.4), (2.3, -0.9, 19.4), 1.3, 'marmor', 0.9)
    for w, z in ((-pi / 2 + 0.78, 21.6), (-pi / 2 - 0.78, 23.6)):   # Erkertürmchen am Mittelturm
        L = Lm @ T(cos(w) * (r + 0.2), sin(w) * (r + 0.2), z); mantel(a, 'mk0', lambda h: 0.15 + 0.85 * min(1, max(0.0, h / 1.7)) ** 0.6, 0, 1.7, 'marmor', 8, 1.7, 1, 3, lage=L); mantel(a, 'mk1', 1.0, 1.7, 5.0, 'quader', 8, 3.3, 1, lage=L); [fenster(a, 'mkf', 0.5, 1.4, L @ T(cos(w + e) * 0.94, sin(w + e) * 0.94, 2.7, w + e + pi / 2), 'glasw', 'marmor', 'gold') for e in (-0.785, 0, 0.785)]; dach(a, 'mkd', 1.0, 5.0, 4.8, 'schiefer', 8, 9, p=1.25, ueber=0.38, lage=L, rippen=('gold', 4, 0.04)); schneekranz(a, 1.28, 5.12, dick=0.12, lage=L, n=12, saat=w); zapfenring(a, 1.32, 5.0, 8, 'eis', (0.2, 0.7), lage=L); spitze(a, 9.7, 0.7, 'gold', L)
    for L, s in ((T(-3.9, -1.9, 12.6), 1.5), (T(4.3, -2.2, 12.6), 1.2), (T(-3.2, 3.0, 12.5), 2.2), (T(3.6, 3.2, 12.5), 1.9)): eisgruppe(a, L, s, 8)
    [banner(a, T(sx * 4.1, -BY / 2 - 0.05, 0.7), 1.5, 3.4) for sx in (-1, 1)]; return a
GRUPPE = os.environ.get('GRUPPE', 'b2')   # b2: Schloss, b2d: Dorf und Fels (eigene Bildlage)
if GRUPPE == 'b2':
    for n, f in (('TurmA', turm_a), ('TurmB', turm_b), ('TurmC', turm_c), ('MauerA', lambda: mauer('B2_MauerA', 14, 0)), ('MauerB', lambda: mauer('B2_MauerB', 15, 1)), ('Tor', tor), ('Bergfried', bergfried)):
        if will(n): f()
else: exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'b2_dorf.py')).read())
fertig(GRUPPE, WAS)
