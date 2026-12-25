# Bauten der Ebene 3: die Bergmannsstadt am Eingang der Mine. Zwergenhäuser, Schenke, Schmiede, Förderturm, Pochwerk mit Wasserrad, Erzspeicher, Königstor, Wohnungen im Fels.
# Aufruf: python3 b3.py [schau|backe]   (NUR=HausA,Tor · SICHT='[[von, nach]]')
from hausteile import *
import zeichen as Z, numpy as np
WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'; NUR = set((os.environ.get('NUR') or '').split(',')) - {''}
def will(n): return not NUR or n in NUR
def grav(name, b, h, fn, w=1.2): q = Z.Blatt(b, h); fn(q); return bild(name, q.feld(w))
def flecht(q): Z.flechtband(q, 0.5, 0.50, 14, 0.016); [q.linie([(0, y), (1, y)], 0.007) for y in (0.08, 0.92)]
def runen(q): [Z.rune(q, [4, 0, 6, 9, 2, 7][i], 0.5, 0.10 + i * 0.16, 0.105, 0.11) for i in range(6)]
def runenreihe(q): [Z.rune(q, [3, 8, 1, 5, 9, 0, 6, 2, 7, 4][i], 0.05 + i * 0.1, 0.5, 0.74, 0.016) for i in range(10)]
def hammer(q, x, y, g, w, br=0.022):
    s = q.b / q.h; P = lambda u, v: (x + (u * cos(w) - v * sin(w)) * g, y + s * (u * sin(w) + v * cos(w)) * g)
    q.linie([P(0, -0.35), P(0, 1.0)], br * 1.5); q.flaeche([P(-0.46, -0.78), P(0.46, -0.78), P(0.54, -0.60), P(0.54, -0.38), P(0.46, -0.24), P(-0.46, -0.24), P(-0.54, -0.38), P(-0.54, -0.60)]); q.linie([P(-0.10, 1.0), P(0.10, 1.0)], br * 1.6)
def wappen(q): q.kreis(0.5, 0.5, 0.45, 0.026); hammer(q, 0.5, 0.52, 0.32, 0.62); hammer(q, 0.5, 0.52, 0.32, -0.62); q.linie([(0.36, 0.26), (0.36, 0.14), (0.43, 0.20), (0.5, 0.10), (0.57, 0.20), (0.64, 0.14), (0.64, 0.26)], 0.02, zu=True)
def krug(q): q.kreis(.5, .5, .46, .03); q.linie([(.33, .36), (.36, .76), (.62, .76), (.65, .36)], .035, zu=True); q.linie([(.64, .44), (.78, .46), (.76, .62), (.63, .66)], .03); [q.kreis(x, y, .055, .03) for x, y in ((.38, .32), (.49, .28), (.60, .32))]; [q.linie([(x, .46), (x + .005, .66)], .02) for x in (.44, .54)]
G_FLECHT, G_RUNE, G_REIHE, G_WAPPEN, G_KRUG = grav('flecht', 1792, 256, flecht), grav('runen', 256, 1536, runen), grav('reihe', 1792, 192, runenreihe), grav('wappen', 1024, 1024, wappen), grav('krug', 512, 512, krug)
F1 = fensterbild('glasw', (1.0, .60, .18), (1.0, .86, .48)); F2 = fensterbild('glask', (.10, .80, .70), (.62, 1.0, .92))

# ---- Stoffe
STAUB = ('5c5044', '8a7c68', 0.12, 0.35); FUSS = ('7a6a58', 0.8, 0.45); st = dict(stueck=0.14, kante=('dce4ea', 0.5), fuge=('14161e', 0.65), fugenweite=0.28, belag=STAUB, relief=0.6, tiefe=0.05)
GRA = [(0, '59616c'), (0.35, '7c8590'), (0.7, 'a0a8b0'), (1, 'c8cdd0')]; BAS = [(0, '181c24'), (0.4, '2c323e'), (0.75, '444c5a'), (1, '66707e')]; HOLZ = [(0, '3a2416'), (0.4, '60401f'), (0.75, '8e6236'), (1, 'b88a52')]
stoff('quader', GRA, 0.8, **{**st, 'ziegel': (1.05, 0.52, 0.022, 0.42, 'G')}); stoff('granit', GRA, 0.8, ader=('5c6674', 0.03, 0.4, 0.9), **st)
bs = {**st, 'kante': ('9cacbe', 0.6), 'fuge': ('05060a', 0.7)}; stoff('basalt', BAS, 1.0, **bs); stoff('basaltq', BAS, 1.0, **{**bs, 'ziegel': (0.92, 0.46, 0.02, 0.4, 'G')})
stoff('bruch', [(0, '4c4640'), (0.4, '6e665c'), (0.75, '948a7c'), (1, 'bcb2a2')], 1.3, stueck=0.1, kante=('ece4d4', 0.5), fuge=('1a1612', 0.7), fugenweite=0.3, relief=0.7, tiefe=0.06, belag=STAUB, ziegel=(0.62, 0.34, 0.03, 0.6, 'G'))
stoff('fels', [(0, '3a302a'), (0.4, '5e5046'), (0.75, '84725f'), (1, 'ac9a82')], 0.6, stueck=0.3, kante=('d8d0c4', 0.5), kantenweite=0.08, fuge=('0e0c0c', 0.75), fugenweite=1.0, relief=0.9, tiefe=0.14)
hz_ = dict(stueck=0.30, kante=('e4bc84', 0.45), fuge=('140a06', 0.7), fugenweite=0.3, relief=0.7, tiefe=0.05, belag=('6c5a44', '94805f', 0.08, 0.4)); stoff('holz', HOLZ, 1.6, streck=(3.2, 3.2, 0.5), **hz_); stoff('holzx', HOLZ, 1.6, streck=(0.5, 3.2, 3.2), **hz_); stoff('holzy', HOLZ, 1.6, streck=(3.2, 0.5, 3.2), **hz_)
br_ = {**hz_, 'stueck': 0.15}; stoff('brett', HOLZ, 1.6, streck=(3.2, 3.2, 0.5), **{**br_, 'ziegel': (0.26, 6.0, 0.013, 0.5, 'G')}); stoff('dunkel', [(0, '1e140e'), (0.5, '40291a'), (1, '6c4c34')], 1.6, streck=(3.2, 3.2, 0.5), **br_)
stoff('putz', [(0, 'b89e70'), (0.5, 'd8c090'), (1, 'f0dcb0')], 1.2, stueck=0.10, kante=('fff4dc', 0.25), fuge=('4c3820', 0.6), fugenweite=0.35, relief=0.5, tiefe=0.03, belag=STAUB)
stoff('schiefer', [(0, '1c2a30'), (0.4, '2e444c'), (0.75, '4c6a72'), (1, '7c9aa0')], 1.4, stueck=0.10, kante=('c0e0e4', 0.5), fuge=('060c10', 0.65), fugenweite=0.2, relief=0.65, tiefe=0.05, belag=STAUB, ziegel=(0.40, 0.31, 0.014, 0.6, 'G'))
stoff('kupfer', [(0, '185048'), (0.4, '2f8272'), (0.75, '62b8a2'), (1, 'a4e4d0')], 1.4, stueck=0.10, kante=('e8c48c', 0.6), fuge=('07201c', 0.65), fugenweite=0.2, relief=0.55, tiefe=0.04, ziegel=(0.44, 0.31, 0.014, 0.35, 'G')); stoff('patina', [(0, '184842'), (0.5, '327c6e'), (1, '6cbcaa')], 1.6, stueck=0.18, kante=('e8c070', 0.85), fuge=('04100e', 0.8), relief=0.5, tiefe=0.03)
stoff('messing', [(0, '6a3c10'), (0.5, 'b87a28'), (1, 'eec05c')], 1.5, stueck=0.1, kante=('ffeeb0', 0.9), fuge=('1e0e04', 0.7), fugenweite=0.3, glanz=('ffe49a', 0.7, '4c280a'), relief=0.4, tiefe=0.03); stoff('eisen', [(0, '22252c'), (0.5, '444a54'), (1, '7a828e')], 2.0, stueck=0.1, kante=('ccd6e0', 0.7), fuge=('06080c', 0.7), fugenweite=0.2, ader=('8c4c24', 0.05, 0.5, 1.4), relief=0.4, tiefe=0.03)
stoff('band', BAS, 1.0, **{**bs, 'belag': None, 'gravur': dict(bild=G_FLECHT, farbe='e8b254', tiefe=0.8, deck=0.95)}); stoff('rune', BAS, 1.2, **{**bs, 'belag': None, 'gravur': dict(bild=G_RUNE, farbe='7cf4e0', tiefe=0.8, glut='38f0d4', deck=0.95)}); stoff('reihe', BAS, 1.0, **{**bs, 'belag': None, 'gravur': dict(bild=G_REIHE, farbe='7cf4e0', tiefe=0.8, glut='38f0d4', deck=0.95)})
stoff('wappen', BAS, 1.2, **{**bs, 'belag': None, 'gravur': dict(bild=G_WAPPEN, farbe='ffd78a', tiefe=0.8, glut='d8781c', deck=0.95)}); stoff('schild', [(0, '4a2c16'), (0.5, '7c5230'), (1, 'a87c4c')], 1.6, stueck=0.1, relief=0.5, tiefe=0.03, gravur=dict(bild=G_KRUG, farbe='ffd98c', tiefe=0.7, deck=0.95))
for n, G in (('glasw', F1), ('glask', F2)): stoff(n, GRA, 1.0, stueck=0, relief=0.3, tiefe=0.02, gemaelde=dict(farbe=G[0], glut=G[1]), fuge=('0a1030', 0.5), fugenweite=0.2)
for n, f in (('tuerrot', ('7c241c', 'c85a3c')), ('tuergruen', ('14493c', '3c9880')), ('tuerbraun', ('4a2c16', 'a06e3c'))): stoff(n, HOLZ, 1.6, stueck=0, relief=0.5, tiefe=0.03, gemaelde=dict(farbe=tuerblatt(n, *f)), fuge=('100804', 0.6), fugenweite=0.2)
kr = dict(stueck=0.3, kantenweite=0.05, relief=0.4, tiefe=0.05); stoff('kristall', [(0, '0a7a78'), (0.4, '1cc0b0'), (0.75, '78f0dc'), (1, 'b4fff2')], 1.2, kante=('f0fffc', 0.95), fuge=('043c40', 0.5), glut=('0a7068', '48e8d0'), **kr); stoff('amethyst', [(0, '4a1c98'), (0.4, '8a44e0'), (0.75, 'c08cff'), (1, 'dcb8ff')], 1.2, kante=('fbf0ff', 0.95), fuge=('1c0848', 0.5), glut=('38128a', '9a58f0'), **kr)
stoff('glut', [(0, 'ff5a10'), (0.5, 'ffa030'), (1, 'fff0a0')], 1.1, stueck=0.1, kante=('fff8c0', 0.6), fuge=('a02000', 0.5), glut=('ff4a08', 'ffc850'), relief=0.5, tiefe=0.06); stoff('lampe', [(0, 'ffb850'), (1, 'fff0b8')], 2.0, glut=('ff9830', 'ffe098'), fuge=('301808', 0.4))
stoff('erz', [(0, '2c2826'), (0.5, '4c4640'), (1, '7c7468')], 2.2, stueck=0.2, kante=('e8dcc4', 0.5), fuge=('080606', 0.8), ader=('f0b040', 0.06, 0.9, 1.6), relief=0.8, tiefe=0.06); stoff('kohle', [(0, '14120f'), (0.5, '2c2826'), (1, '4c4642')], 3.0, stueck=0.2, kante=('a0a4a8', 0.4), fuge=('000000', 0.8), relief=0.8, tiefe=0.06)
stoff('stoffrot', [(0, '7c1c1c'), (0.5, 'b43a30'), (1, 'e07858')], 1.6, stueck=0.1, kante=('ffd8c0', 0.4), fuge=('280808', 0.6), fugenweite=0.2, relief=0.5, tiefe=0.03); stoff('stoffhell', [(0, 'c0a880'), (0.5, 'e4d0a4'), (1, 'faeccc')], 1.6, stueck=0.1, kante=('ffffff', 0.3), fuge=('4c3820', 0.6), fugenweite=0.2, relief=0.5, tiefe=0.03)
stoff('laub', [(0, '1c5444'), (0.5, '349078'), (1, '7ce0bc')], 2.0, stueck=0.3, kante=('d8fff0', 0.4), fuge=('04140c', 0.7), fugenweite=0.15, relief=0.6, tiefe=0.04, glut=('0c3c30', '2a9c80'))

# ---- Bauglieder
ZF = dict(bogen='zwerg', bank='granit', tief=0.12, br=0.13)
def sockel(a, b, l, h=0.9, mat='bruch', aus=0.12, kappe='granit'):
    for L, w in ((T(0, -l / 2 - aus, 0), b + 2 * aus), (T(0, l / 2 + aus, 0, pi), b + 2 * aus), (T(b / 2 + aus, 0, 0, pi / 2), l + 2 * aus), (T(-b / 2 - aus, 0, 0, -pi / 2), l + 2 * aus)): wand(a, 'sockel', w, h, mat, L, 1.6, 6, 1)
    a.quader((b + 2 * aus + 0.12, l + 2 * aus + 0.12, 0.14), kappe, T(0, 0, h - 0.06), fase=0.04)
def ecken(a, b, l, z0, z1, mat='granit', d=0.46, h=0.52):   # Eckquader im Wechsel
    n = max(1, round((z1 - z0) / h)); hh = (z1 - z0) / n
    for sx in (-1, 1):
        for sy in (-1, 1):
            for i in range(n):
                with a.gleich(('ecke', mat, d), 6): q = (d * 1.35, d * 0.85) if (i % 2) ^ (sx * sy > 0) else (d * 0.85, d * 1.35); a.quader((q[0], q[1], hh - 0.02), mat, T(sx * (b / 2 - q[0] / 2 + 0.07), sy * (l / 2 - q[1] / 2 + 0.07), z0 + i * hh), fase=0.04)
def waende(a, art, b, l, z0, z1, mat, vor=6, giebel=None, feld=2.1, quer=False):   # vier Wände; giebel über den Schmalseiten (y) oder quer (x)
    for L, w, g in ((T(0, -l / 2, 0), b, not quer), (T(0, l / 2, 0, pi), b, not quer), (T(b / 2, 0, 0, pi / 2), l, quer), (T(-b / 2, 0, 0, -pi / 2), l, quer)): wand(a, art, w, z1 - z0, mat, L, feld, vor, z0=z0, giebel=giebel if g else None)
def esse(a, x, y, z0, z1, d=0.9, mat='bruch', glut=True):   # Kamin mit Kupferhaube
    for i in range(max(1, round((z1 - z0) / 0.36))):
        with a.gleich('esselage', 6): a.quader((d * (1 + 0.05 * (i % 2)), d * (1.05 - 0.05 * (i % 2)), 0.37), 'granit', T(x, y, z0 + 0.36 * i, (i % 4) * pi / 2), fase=0.04, rau=0.02)
    a.quader((d * 1.3, d * 1.3, 0.16), 'basalt', T(x, y, z1), fase=0.04); [a.quader((0.12, 0.12, 0.42), 'messing', T(x + sx * d * 0.45, y + sy * d * 0.45, z1 + 0.16), fase=0.02) for sx in (-1, 1) for sy in (-1, 1)]; a.dreh([(d * 0.95, z1 + 0.56), (d * 0.92, z1 + 0.64), (d * 0.5, z1 + 0.92), (d * 0.16, z1 + 1.35), (0, z1 + 1.42)], 'patina', 8, T(x, y, 0, pi / 8))
    if glut: a.quader((d * 0.7, d * 0.7, 0.05), 'glut', T(x, y, z1 + 0.16), fase=0)
def firstbrett(a, b, l, z, h, ueber, mat='messing', lage=None, s=1.0):   # Firstzier: Hammerkopf an beiden Enden
    for yy in (-1, 1):
        L = (lage or M.Identity(4)) @ T(0, yy * (l / 2 + ueber - 0.1), z + h)
        with a.gleich(('first', s), 1): a.quader((0.16 * s, 0.16 * s, 0.9 * s), mat, L @ T(0, 0, -0.1), fase=0.03); a.quader((0.72 * s, 0.26 * s, 0.30 * s), mat, L @ T(0, 0, 0.62 * s), fase=0.07); a.kristall(0.10 * s, 0.3 * s, 'kristall', L @ T(0, 0, 0.90 * s), 6)
def ampel(a, L, s=1.0, glut='lampe', kette=0.4):   # hängende Laterne, Aufhängung im Ursprung
    with a.gleich(('ampel', s, glut), 1):
        a.rohr([(0, 0, 0), (0, 0, -kette)], 0.018, 'eisen', 4, L); a.dreh([(0.0, -kette + 0.02), (0.07 * s, -kette - 0.02 * s), (0.24 * s, -kette - 0.20 * s), (0.22 * s, -kette - 0.24 * s)], 'messing', 6, L); a.kristall(0.14 * s, 0.38 * s, glut, L @ T(0, 0, -kette - 0.62 * s), 6, spitze=0.2, fuss=1.0); a.dreh([(0.0, -kette - 0.76 * s), (0.10 * s, -kette - 0.70 * s), (0.21 * s, -kette - 0.62 * s), (0.17 * s, -kette - 0.60 * s)], 'messing', 6, L); [a.quader((0.03 * s, 0.03 * s, 0.42 * s), 'messing', L @ T(cos(w) * 0.185 * s, sin(w) * 0.185 * s, -kette - 0.63 * s), fase=0) for w in (tau * i / 6 for i in range(6))]
def pilze(a, x, y, z, n=5, s=1.0, mat='laub'):
    for i in range(n): w = a.r.uniform(0, tau); d = a.r.uniform(0.0, 0.32) * s; h = a.r.uniform(0.14, 0.42) * s; q = h * 0.55; L = T(x + cos(w) * d, y + sin(w) * d, z, w, a.r.gauss(0, 0.12), a.r.gauss(0, 0.12)); a.dreh([(q * 0.22, 0), (q * 0.16, h * 0.6), (q * 0.2, h)], 'stoffhell', 5, L); a.dreh([(q, h * 0.86), (q * 0.92, h * 1.05), (q * 0.5, h * 1.35), (0, h * 1.42)], mat, 7, L)
def haufen(a, x, y, b, l, h, mat, n=26, g=0.42):   # Schüttung
    if n: a.fels((b * 0.95, l * 0.95, h * 1.15), mat, T(x, y, -0.12 * h, a.r.random()), fein=3, rau=0.3, schnitte=3)
    for i in range(n): u, v = a.r.gauss(0, 0.30), a.r.gauss(0, 0.30); k = max(0, 1 - 1.5 * math.hypot(u, v)); q = g * a.r.uniform(0.7, 1.25); a.fels((q, q * a.r.uniform(0.8, 1.2), q), mat, T(x + u * b, y + v * l, max(0.0, h * k - q * 0.4), a.r.random() * 6), fein=1, rau=0.25, schnitte=5)
def fass(a, x, y, z=0, s=1.0, liegt=False):
    L = T(x, y, z + (0.36 * s if liegt else 0), 0, 0, pi / 2 if liegt else 0)
    with a.gleich(('fass', s), 2): a.dreh([(0.27 * s, 0), (0.33 * s, 0.22 * s), (0.36 * s, 0.45 * s), (0.33 * s, 0.68 * s), (0.27 * s, 0.9 * s), (0.24 * s, 0.86 * s), (0.0, 0.86 * s)], 'holz', 12, L); [a.dreh([(r_ * s, z_ * s), ((r_ + 0.025) * s, (z_ + 0.01) * s), ((r_ + 0.025) * s, (z_ + 0.07) * s), (r_ * s, (z_ + 0.08) * s)], 'eisen', 12, L) for r_, z_ in ((0.30, 0.10), (0.335, 0.30), (0.335, 0.56), (0.30, 0.74))]

# Haus A: rundes Knappenhaus, Steintrommel mit Kupferkegel, Erker und Esse
def haus_a():
    a = Bau('B3_HausA', 11, fern=1); r = 2.7; n = 12; mantel(a, 'afuss', lambda z: r + 0.35 * max(0, 1 - z / 0.9) ** 1.3, 0, 0.9, 'bruch', n, 0.9, nv=2); mantel(a, 'arund', r, 0.9, 3.4, 'quader', n, 2.5); ringprofil(a, 'aband', [(r, 3.3), (r + 0.16, 3.36), (r + 0.16, 3.66), (r, 3.72)], 'basalt', n); ringprofil(a, 'abandg', [(r + 0.12, 3.24), (r + 0.2, 3.28), (r + 0.2, 3.36), (r + 0.12, 3.4)], 'messing', n)
    r2 = r + 0.28; kranz(a, 'akrag', r + 0.12, 3.42, 18, (0.22, 0.5, 0.36), 'holz'); mantel(a, 'aober', r2, 3.7, 5.2, 'putz', n, 1.5); [balken(a, (cos(w) * (r2 + 0.01), sin(w) * (r2 + 0.01), 3.7), (cos(w) * (r2 + 0.01), sin(w) * (r2 + 0.01), 5.25), (0.2, 0.18), 'holz') for w in (tau * i / 12 for i in range(12))]; ringprofil(a, 'ariegel', [(r2 - 0.02, 3.66), (r2 + 0.13, 3.68), (r2 + 0.13, 3.88), (r2 - 0.02, 3.9)], 'holz', n)
    dach(a, 'adach', r2, 5.15, 4.3, 'kupfer', 18, 11, p=1.32, ueber=0.75, rippen=('messing', 6, 0.05), unter='brett'); spitze(a, 9.25, 0.75, 'messing', kugel='kristall'); esse(a, 1.55, 1.1, 5.6, 8.4, 0.72)
    P = lambda w, q=0.0: T(cos(w) * (r + q), sin(w) * (r + q), 0, w + pi / 2); V_ = -pi / 2
    tuer(a, 1.15, 2.05, P(V_, -0.02) @ T(0, 0, 0.36), 'tuerrot', 'granit', 'granit', 'glasw', bogen='zwerg', stufen=2, schnee=None, lampe='lampe'); a.quader((2.3, 1.0, 0.16), 'holz', P(V_, 0.4) @ T(0, 0, 2.86), fase=0.03); a.platte([(-1.35, 0), (1.35, 0), (1.1, 0.9), (-1.1, 0.9)], 0, 0.1, 'kupfer', P(V_, 0.95) @ T(0, 0, 2.98, 0, 0.42), fase=0.02); [balken(a, P(V_, 0.02) @ V((x, 0, 2.3)), P(V_, 0.85) @ V((x, 0, 2.9)), (0.12, 0.12), 'holz') for x in (-1.0, 1.0)]
    for w in (V_ + 0.95, V_ - 0.95, 0.35, pi - 0.35, pi / 2): fenster(a, 'fa', 0.85, 1.15, P(w, -0.02) @ T(0, 0, 1.4), 'glasw', 'granit', 'messing', **ZF)
    for i in range(6): w = V_ + tau * i / 6 + 0.0; fenster(a, 'fa2', 0.66, 0.9, T(cos(w) * r2 * cos(pi / 12), sin(w) * r2 * cos(pi / 12), 4.05, w + pi / 2), 'glasw', 'holz', 'holz', bogen='eck', bank='holz', tief=0.08, br=0.08) if i % 1 == 0 else None
    fass(a, -2.4, -2.5); fass(a, -2.95, -1.9, s=0.85); pilze(a, 2.5, -2.4, 0, 6, 1.2); a.quader((0.9, 0.9, 0.7), 'brett', T(2.75, -1.5, 0, 0.3), fase=0.03); return a
# Haus B: Schenke „Zum Goldklumpen“ mit Laubengang, Fachwerk und steilem Dach
def haus_b():
    a = Bau('B3_HausB', 12, fern=1); b, l = 8.6, 6.0; z1, z2 = 3.0, 5.7; sockel(a, b, l, 0.6); waende(a, 'bw', b, l, 0.6, z1, 'quader', feld=2.15); ecken(a, b, l, 0.6, z1)
    b2, l2 = b + 0.9, l + 0.9; [a.quader((0.2, 0.75, 0.26), 'holz', T(-b / 2 + 0.3 + (b - 0.6) * i / 8, sy * (l / 2 + 0.2), z1 - 0.3), fase=0.04) for i in range(9) for sy in (-1, 1)]; a.quader((b2 + 0.1, l2 + 0.1, 0.24), 'holzx', T(0, 0, z1 - 0.06), fase=0.04); Q = T(0, 0, 0, pi / 2)
    for L, w, f, s_, fr in ((T(0, -l2 / 2, 0), b2, 7, (0, 6), (1, 3, 5)), (T(0, l2 / 2, 0, pi), b2, 7, (0, 6), (1, 3, 5)), (T(b2 / 2, 0, 0, pi / 2), l2, 5, (0, 4), (1, 3)), (T(-b2 / 2, 0, 0, -pi / 2), l2, 5, (0, 4), (1, 3))): wand(a, 'bp', w, z2 - z1 - 0.15, 'putz', L, 2.3, 6, z0=z1 + 0.15, giebel=3.9 if w == l2 else None); fachwerk(a, w, z1 + 0.15, z2, L, 'holz', f, streben=s_, frei=fr)
    for sx in (-1, 1): L = T(sx * b2 / 2, 0, 0, sx * pi / 2); geruest(a, L, [(-2.4, z2 + 1.15, 2.4, z2 + 1.15), (-1.35, z2 + 2.3, 1.35, z2 + 2.3), (0, z2 + 1.15, 0, z2 + 3.7), (-3.2, z2, -0.1, z2 + 3.55), (3.2, z2, 0.1, z2 + 3.55), (-1.6, z2, -1.6, z2 + 1.15), (1.6, z2, 1.6, z2 + 1.15)], (0.2, 0.14), 'holz'); fenster(a, 'bg', 1.0, 1.25, L @ T(0, -0.02, z2 + 0.02), 'glasw', 'holz', 'holz', bogen='zwerg', bank='holz', tief=0.08, br=0.09)
    satteldach(a, 'bdach', l2, b2, z2, 3.9, 'schiefer', (0.75, 0.6), bord='holz', lage=Q, unter='brett', durch=0.10); firstbrett(a, l2, b2, z2, 3.9, 0.6, lage=Q)
    for x in (-2.3, 2.3):   # Gauben
        L = T(x, -l2 / 2 + 0.75, z2 + 0.55); wand(a, 'gaub', 1.5, 1.1, 'putz', L, 1.5, 2, 1, giebel=0.95); [wand(a, 'gaubs', 1.6, 1.1, 'putz', L @ T(sx * 0.75, 0.8, 0, sx * pi / 2), 1.6, 4, 1) for sx in (-1, 1)]; satteldach(a, 'gdach', 1.5, 2.3, 1.1, 0.95, 'schiefer', (0.3, 0.25), reihen=4, bord='holz', lage=L @ T(0, 1.0, 0), unter='brett'); fenster(a, 'fga', 0.75, 0.95, L @ T(0, -0.02, 0.2), 'glasw', 'holz', 'holz', bogen='zwerg', bank='holz', tief=0.07, br=0.08)
    # Laubengang mit Steinpfosten davor, darauf Balkon
    yb = -l / 2 - 1.9
    for x in (-4.0, -1.35, 1.35, 4.0):
        with a.gleich('bpfosten', 2): a.quader((0.56, 0.56, 0.5), 'basalt', T(x, yb, 0), fase=0.06); a.quader((0.40, 0.40, 1.85), 'granit', T(x, yb, 0.5), fase=0.07); a.quader((0.62, 0.62, 0.26), 'basalt', T(x, yb, 2.35), fase=0.06); a.quader((0.46, 0.46, 0.08), 'messing', T(x, yb, 2.61), fase=0.02)
    a.quader((8.9, 0.34, 0.32), 'holzx', T(0, yb, 2.68), fase=0.05); a.quader((8.9, 2.0, 0.14), 'brett', T(0, yb + 0.85, 2.98), fase=0.02); gelaender(a, (-4.35, yb - 0.05, 3.12), (4.35, yb - 0.05, 3.12), 0.95, 'holz', 26, 'brett'); [gelaender(a, (sx * 4.35, yb - 0.05, 3.12), (sx * 4.35, -l2 / 2, 3.12), 0.95, 'holz', 5, 'brett') for sx in (-1, 1)]
    [ampel(a, T(x, yb + 0.1, 2.68), 0.95, kette=0.16) for x in (-2.68, 2.68)]; a.platte([(-1.7, 0), (1.7, 0), (1.7, 0.3), (-1.7, 0.3)], 0, 0.05, 'holzx', T(0, yb - 0.2, 2.66, 0, pi / 2), fase=0.02)
    tuer(a, 1.5, 2.2, T(0, -l / 2 - 0.02, 0.36), 'tuergruen', 'granit', 'granit', 'glasw', bogen='zwerg', stufen=2, schnee=None); [fenster(a, 'fb', 1.15, 1.35, T(x, -l / 2 - 0.02, 1.05), 'glasw', 'granit', 'messing', **ZF) for x in (-3.0, -1.75, 1.75, 3.0)]; tuer(a, 0.95, 1.95, T(0, -l2 / 2 - 0.02, z1 + 0.14), 'tuergruen', 'holz', 'holz', 'glasw', stufen=0, schnee=None)
    for sy, d in ((-1, 0), (1, pi)): [fenster(a, 'fb2', 0.86, 1.3, T(x, sy * l2 / 2 - (0.02 if sy < 0 else -0.02), z1 + 0.8, d), 'glasw', 'holz', 'holz', bogen='eck', bank='holz', tief=0.08, br=0.08, laden='stoffrot') for x in (-2.72, 2.72)]
    for sx in (-1, 1): L = T(sx * b / 2, 0, 0, sx * pi / 2); [fenster(a, 'fb', 1.15, 1.35, L @ T(y, -0.02, 1.05), 'glasw', 'granit', 'messing', **ZF) for y in (-1.6, 1.6)]; L = T(sx * b2 / 2, 0, 0, sx * pi / 2); [fenster(a, 'fb2', 0.86, 1.3, L @ T(y, -0.02, z1 + 0.8), 'glasw', 'holz', 'holz', bogen='eck', bank='holz', tief=0.08, br=0.08) for y in (-1.38, 1.38)]
    esse(a, 2.9, 1.5, 6.6, 10.2, 0.9); L = T(4.35, yb - 0.1, 0); a.rohr([(4.35, yb - 0.1, 2.9), (4.35, yb - 1.3, 2.9)], 0.05, 'eisen', 6); [a.rohr([(4.35, yb - q, 2.88), (4.35, yb - q, 2.62)], 0.02, 'eisen', 4) for q in (0.45, 1.1)]; [a.scheibe([(0.52 * cos(tau * i / 20), 2.1 + 0.52 * sin(tau * i / 20)) for i in range(20)], -0.045, 'schild', T(4.35, yb - 0.78, 0, w), uv=(-0.52, 1.58, 0.52, 2.62)) for w in (pi / 2, -pi / 2)]; a.leiste([(0.52 * cos(-tau * i / 20), 2.1 + 0.52 * sin(-tau * i / 20)) for i in range(20)], [(0, -0.05), (0, 0.05), (0.07, 0.05), (0.07, -0.05)], 'messing', True, T(4.35, yb - 0.78, 0, pi / 2))
    for x, y, li in ((-3.6, yb + 0.7, False), (-3.0, yb + 0.55, False), (3.5, yb + 0.7, True)): fass(a, x, y, liegt=li)
    for x in (-2.0, 2.0): a.quader((1.5, 0.36, 0.08), 'holzx', T(x, -l / 2 - 0.45, 0.42), fase=0.02); [a.quader((0.12, 0.3, 0.42), 'holz', T(x + s * 0.55, -l / 2 - 0.45, 0), fase=0.02) for s in (-1, 1)]
    return a
# Haus C: Doppelhaus mit Staffelgiebel, unten Laden mit Markise
def haus_c():
    a = Bau('B3_HausC', 13, fern=1); b, l = 5.0, 5.6; z2 = 5.4; H = 3.4; sockel(a, b, l, 0.6, 'basaltq'); waende(a, 'cw', b, l, 0.6, z2, 'quader', giebel=H * 0.96); ecken(a, b, l, 0.6, z2, 'basalt'); a.quader((b + 0.24, l + 0.24, 0.2), 'basalt', T(0, 0, 3.0), fase=0.05); a.quader((b + 0.3, l + 0.3, 0.07), 'messing', T(0, 0, 3.2), fase=0.02)
    satteldach(a, 'cdach', b, l - 0.7, z2, H, 'schiefer', (0.35, 0.0), bord='basalt', unter='brett')
    for sy in (-1, 1):   # Staffelgiebel
        for i in range(6):
            x = b / 2 * (1 - i / 5.5); zz = z2 + H * (i / 5.5); 
            for sx in ((-1, 1) if i < 5 else (1,)):
                with a.gleich('staffel', 6): L = T(sx * (x - 0.02) if i < 5 else 0, sy * (l / 2 - 0.14), zz - 0.35); a.quader((0.62, 0.52, 0.95), 'granit', L, fase=0.05); a.quader((0.72, 0.62, 0.12), 'basalt', L @ T(0, 0, 0.95), fase=0.03)
        a.kristall(0.16, 0.8, 'kristall', T(0, sy * (l / 2 - 0.14), z2 + H * 0.91 + 0.72), 6, spitze=0.5)
    F = T(0, -l / 2 - 0.02, 0); tuer(a, 1.1, 2.1, F @ T(-1.35, 0, 0.36), 'tuerbraun', 'basalt', 'granit', 'glasw', bogen='zwerg', stufen=2, schnee=None); fenster(a, 'fc', 1.9, 1.5, F @ T(1.0, 0, 0.95), 'glasw', 'basalt', 'messing', **ZF); [fenster(a, 'fc2', 0.95, 1.5, F @ T(x, 0, 3.6), 'glasw', 'basalt', 'messing', **ZF) for x in (-1.3, 1.3)]; fenster(a, 'fc3', 1.1, 1.5, F @ T(0, 0, 5.7), 'glask', 'basalt', 'messing', **ZF)
    for i in range(8): x0 = -0.35 + 2.7 * i / 8; a.platte([(x0, 0), (x0 + 0.3375, 0), (x0 + 0.3375, 1.25), (x0, 1.25)], 0, 0.045, 'stoffrot' if i % 2 else 'stoffhell', F @ T(0, 0, 2.95, 0, -pi + 0.38) @ M.Diagonal((1, 1, 1, 1)), fase=0)
    for x in (-0.3, 2.3): a.rohr([F @ V((x, -1.15, 2.5)), F @ V((x, 0, 2.35))], 0.025, 'eisen', 5)
    L = F @ T(1.0, -0.85, 0); a.quader((2.4, 0.8, 0.8), 'brett', L, fase=0.03); a.quader((2.55, 0.95, 0.08), 'holzx', L @ T(0, 0, 0.8), fase=0.02); [a.kristall(a.r.uniform(0.05, 0.10), a.r.uniform(0.16, 0.42), 'kristall' if i % 2 else 'amethyst', L @ T(-1.05 + i * 0.23, a.r.uniform(-0.25, 0.25), 0.87, i, a.r.gauss(0, 0.15), 0), 6) for i in range(10)]; laterne(a, F @ T(-0.55, 0, 2.55), 'lampe', 'messing', s=1.3)
    for sx in (-1, 1): L = T(sx * (b / 2 + 0.02), 0, 0, sx * pi / 2); [fenster(a, 'fc2', 0.95, 1.5, L @ T(y, 0, z), 'glasw', 'basalt', 'messing', **ZF) for y in (-1.4, 1.4) for z in (1.0, 3.6)]
    L = T(0, l / 2 + 0.02, 0, pi); [fenster(a, 'fc2', 0.95, 1.5, L @ T(x, 0, z), 'glasw', 'basalt', 'messing', **ZF) for x in (-1.3, 1.3) for z in (1.0, 3.6)]; esse(a, -1.2, 1.2, 6.6, 9.4, 0.7); return a
# Schmiede: offene Halle auf vier Steinpfeilern, große Esse mit Glut, Amboss, Blasebalg, Löschbecken
def schmiede():
    a = Bau('B3_Schmiede', 14, fern=1); b, l = 7.2, 6.0; z1 = 3.5
    for sx in (-1, 1):
        for y in (-l / 2, 0.2):
            with a.gleich('spfeiler', 2): L = T(sx * b / 2, y, 0); a.quader((0.95, 0.95, 0.6), 'basalt', L, fase=0.08); a.quader((0.66, 0.66, 2.1), 'granit', L @ T(0, 0, 0.6), fase=0.09); a.quader((0.74, 0.74, 0.2), 'messing', L @ T(0, 0, 1.5), fase=0.04); a.quader((1.0, 1.0, 0.3), 'basalt', L @ T(0, 0, 2.7), fase=0.08); a.quader((0.8, 0.8, 0.4), 'granit', L @ T(0, 0, 3.0), fase=0.06)
        balken(a, (sx * b / 2, -l / 2 - 0.5, z1 + 0.1), (sx * b / 2, l / 2 + 0.3, z1 + 0.1), (0.36, 0.36), 'holz'); [balken(a, (sx * b / 2, y, 2.75), (sx * (b / 2 - 0.95), y, z1 + 0.05), (0.2, 0.2), 'holz') for y in (-l / 2, 0.2)]
        wand(a, 'smw', 3.0, z1, 'bruch', T(sx * (b / 2 - 0.1), l / 2 - 1.4, 0, sx * pi / 2), 1.5, 6); wand(a, 'smw', 3.0, z1, 'bruch', T(sx * (b / 2 - 0.5), l / 2 - 1.4, 0, -sx * pi / 2), 1.5, 6); a.quader((0.5, 0.2, z1), 'granit', T(sx * (b / 2 - 0.3), l / 2 - 2.95, 0), fase=0.04)
    wand(a, 'smr', b, z1, 'bruch', T(0, l / 2, 0, pi), 2.3, 6, giebel=3.2); wand(a, 'smr', b, z1, 'bruch', T(0, l / 2 - 0.4, 0), 2.3, 6, giebel=3.2)
    for y in (-l / 2, 0.2): balken(a, (-b / 2 - 0.4, y, z1 + 0.35), (b / 2 + 0.4, y, z1 + 0.35), (0.34, 0.34), 'holzx'); balken(a, (0, y, z1 + 0.4), (0, y, z1 + 3.25), (0.26, 0.26), 'holz'); [balken(a, (sx * 2.0, y, z1 + 0.45), (sx * 0.1, y, z1 + 2.2), (0.2, 0.2), 'holz') for sx in (-1, 1)]
    satteldach(a, 'sdach', b, l, z1 + 0.2, 3.2, 'schiefer', (0.9, 0.7), bord='holz', unter='brett', durch=0.12); firstbrett(a, b, l, z1 + 0.2, 3.2, 0.7, s=1.15)
    # Esse
    E_ = T(0, l / 2 - 1.35, 0); a.quader((3.0, 1.7, 0.95), 'basaltq', E_, fase=0.05); a.quader((3.2, 1.9, 0.16), 'granit', E_ @ T(0, 0, 0.95), fase=0.05); a.quader((1.9, 1.0, 0.12), 'glut', E_ @ T(0, -0.1, 1.06), fase=0.02); haufen_ = [a.fels((0.3, 0.3, 0.24), 'glut' if i % 3 else 'kohle', E_ @ T(a.r.uniform(-0.85, 0.85), -0.1 + a.r.uniform(-0.4, 0.4), 1.12, i), fein=1, rau=0.25, schnitte=4) for i in range(16)]
    a.scheibe([(-0.7, 0.12), (-0.7, 0.55), (-0.4, 0.8), (0.4, 0.8), (0.7, 0.55), (0.7, 0.12)], -0.87, 'glut', E_)
    for i in range(4): k = 1 - i * 0.2; a.quader((2.9 * k + 0.3, 1.5 * k + 0.25, 0.42), 'patina' if i % 2 == 0 else 'messing', E_ @ T(0, 0.1 * i, 2.35 + i * 0.4), fase=0.05, keil=(0.82, 0.82))
    [a.quader((0.24, 0.24, 1.35), 'basalt', E_ @ T(sx * 1.35, -0.6, 1.1), fase=0.04) for sx in (-1, 1)]; esse(a, 0, l / 2 - 1.0, 3.9, 8.6, 1.15)
    # Blasebalg, Amboss, Löschbecken, Werkbank
    L = T(2.25, l / 2 - 1.5, 0.75, 0.3); [a.platte([(-0.45, 0), (-0.32, 0.9), (0, 1.15), (0.32, 0.9), (0.45, 0), (0, -0.25)], z, z + 0.07, 'holz', L @ T(0, 0, 0, 0, t), fase=0.02) for z, t in ((0, 0), (0.12, 0.35))]; a.dreh([(0.34, 0.05), (0.40, 0.16), (0.30, 0.24), (0.34, 0.36), (0.22, 0.42)], 'stoffrot', 8, L @ T(0, 0.3, 0, 0, 0.17)); [a.quader((0.12, 0.12, 0.78), 'holz', T(2.25 + x, l / 2 - 1.5 + y, 0), fase=0.02) for x in (-0.3, 0.3) for y in (0, 0.7)]
    A_ = T(0.0, -0.5, 0); a.quader((0.8, 0.7, 0.55), 'holz', A_, fase=0.06); [a.quader((0.86, 0.76, 0.07), 'eisen', A_ @ T(0, 0, z), fase=0.02) for z in (0.10, 0.40)]; a.quader((0.5, 0.36, 0.16), 'eisen', A_ @ T(0, 0, 0.55), fase=0.03); a.quader((0.3, 0.22, 0.2), 'eisen', A_ @ T(0, 0, 0.7), fase=0.03); a.quader((0.9, 0.32, 0.2), 'eisen', A_ @ T(0, 0, 0.88), fase=0.04); a.rohr([(-0.45, -0.5, 0.99), (-0.85, -0.5, 1.02)], [0.12, 0.02], 'eisen', 7); a.quader((0.5, 0.10, 0.05), 'glut', A_ @ T(0.12, 0, 1.08), fase=0.01)
    a.quader((0.16, 0.16, 0.34), 'eisen', A_ @ T(0.62, -0.3, 0.05, 0.4, 0, pi / 2), fase=0.03); a.rohr([A_ @ V((0.62, -0.3, 0.12)), A_ @ V((0.75, -1.1, 0.1))], 0.03, 'holz', 5); T_ = T(-2.35, -1.2, 0); a.quader((1.5, 0.8, 0.75), 'basalt', T_, fase=0.06); a.quader((1.2, 0.5, 0.03), 'glask', T_ @ T(0, 0, 0.745), fase=0)
    W_ = T(-2.7, 1.6, 0); a.quader((0.9, 2.0, 0.09), 'holzy', W_ @ T(0, 0, 0.85), fase=0.02); [a.quader((0.1, 0.1, 0.85), 'holz', W_ @ T(x, y, 0), fase=0.02) for x in (-0.35, 0.35) for y in (-0.85, 0.85)]; [a.quader((0.10, 0.04, 1.0), 'eisen', T(-b / 2 + 0.58, 0.95 + i * 0.32, 1.75), fase=0.01) for i in range(6)]; [a.quader((0.10, 0.22, 0.14), 'messing' if i % 2 else 'eisen', T(-b / 2 + 0.6, 0.95 + i * 0.32, 2.7), fase=0.02) for i in range(6)]
    [ampel(a, T(x, -l / 2, z1 + 0.2), 1.0, kette=0.3) for x in (-1.7, 1.7)]; haufen(a, 2.6, -1.4, 1.3, 1.2, 0.6, 'kohle', 22, 0.34); return a
GRUPPE = os.environ.get('GRUPPE', 'b3')   # b3: Häuser, b3d: Werke, Tor und Fels, b3e: Straße und Höhlenwand (eigene Bildlagen)
if GRUPPE == 'b3': LISTE = [('HausA', haus_a), ('HausB', haus_b), ('HausC', haus_c), ('Schmiede', schmiede)]
else:
    for d_ in ('b3_stadt.py', 'b3_rand.py'): exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), d_)).read())
    LISTE = RAND if GRUPPE == 'b3e' else STADT
[f() for n, f in LISTE if will(n)]
fertig(GRUPPE, WAS)
