# Arena der Ebene 1: der Ahnenhain (Lager des Waldriesen). Aufruf: python3 a1.py [schau|backe]
from werk import *
import zeichen as Z, numpy as np
R = 18.5; WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'

# ---- Gravuren
def grav(name, b, h, fn): q = Z.Blatt(b, h); fn(q); return bild(name, q.feld(1.2))
def pfeiler(q):   # hoher Pfeiler: Spirale oben, Runensäule, Flechtband unten
    Z.triskele(q, 0.5, 0.155, 0.36, 0.045); q.linie([(0.1, 0.30), (0.9, 0.30)], 0.03); q.linie([(0.1, 0.80), (0.9, 0.80)], 0.03)
    for i in range(4): Z.rune(q, [1, 5, 9, 3][i], 0.5, 0.37 + i * 0.122, 0.092, 0.05)
    [Z.flechtband(q, 0.875, 0.075, 4, 0.05, x0=0.1, x1=0.9)]
def stele(q): Z.triskele(q, 0.5, 0.27, 0.42, 0.05); [Z.rune(q, n, 0.5, 0.60 + i * 0.145, 0.115, 0.055) for i, n in enumerate((2, 8, 10))]; q.linie([(0.12, 0.05), (0.88, 0.05), (0.88, 0.97), (0.12, 0.97)], 0.022, zu=True)
def stein2(q): [q.linie(Z.spirale(x, y, r, 2.6, a, s, seite=q.b / q.h), 0.045) for x, y, r, a, s in ((0.34, 0.2, 0.26, 0, 1), (0.68, 0.36, 0.24, 2, -1), (0.38, 0.56, 0.28, 1, 1))]; [Z.rune(q, n, 0.28 + 0.22 * i, 0.84, 0.1, 0.045) for i, n in enumerate((0, 7, 11))]
def sturz(q): Z.flechtband(q, 0.5, 0.5, 12, 0.02, x0=0.04, x1=0.96); q.linie([(0.02, 0.1), (0.98, 0.1)], 0.008); q.linie([(0.02, 0.9), (0.98, 0.9)], 0.008)
G1, G2, G3, G4 = grav('pfeiler', 512, 1536, pfeiler), grav('stele', 512, 1100, stele), grav('stein2', 512, 1100, stein2), grav('sturz', 1536, 256, sturz)

# ---- Stoffe
STEIN = [(0.0, '4a5048'), (0.35, '737a6c'), (0.65, '98a08c'), (1.0, 'bcc0a6')]; MOOS = ('2f4d16', '8fae3a', 0.40, 0.5); st = dict(stueck=0.35, kante=('e6e4c8', 0.6), fuge=('141d12', 0.85), belag=MOOS, fuss=('4a5a2c', 0.9, 0.7), relief=0.75, tiefe=0.07)
stoff('fels', STEIN, 0.9, **st); stoff('mauer', [(0, '4c4a40'), (0.4, '7c7763'), (0.7, '9d977c'), (1, 'beb594')], 1.1, **{**st, 'stueck': 0.6, 'ton': 0.04})
for n, g, c in (('grav_pfeiler', G1, 'a8ff5a'), ('grav_stele', G2, 'b8ff62'), ('grav_stein', G3, 'a8ff5a'), ('grav_sturz', G4, None)): stoff(n, STEIN, 0.9, **{**st, 'gravur': dict(bild=g, farbe='d8ff9a' if c else '2c3424', tiefe=0.9, glut=c, deck=0.8)})
stoff('rinde', [(0, '2c1d12'), (0.4, '55402a'), (0.7, '7d6241'), (1, 'a38859')], 1.0, streck=(1.6, 1.6, 0.32), stueck=0.1, kante=('c9ab72', 0.55), kantenweite=0.06, fuge=('100a05', 0.9), belag=('35521a', '86a838', 0.30, 0.4), relief=1.0, tiefe=0.12, ader=('1a0f08', 0.05, 0.85, 1.5))
stoff('hohl', [(0, '120c06'), (0.5, '2e2010'), (1, '4c3a1c')], 1.0, streck=(1.5, 1.5, 0.35), stueck=0.1, kante=('9ad050', 0.4), fuge=('0a1405', 0.7), relief=1.0, tiefe=0.12, ader=('b8f060', 0.045, 0.95, 1.1, '8ed040'), verlauf=(1.4, -0.1, '5a8a24')); stoff('kern', [(0, '2a5a10'), (1, 'c8ff70')], 2.0, glut=('3f8a14', 'e4ff9a'), fuge=('0a1405', 0.6)); stoff('holz', [(0, '3a2616'), (0.5, '6f4d2c'), (1, 'a47a48')], 2.0, streck=(1, 1, 0.25), stueck=0.4, kante=('d8b27a', 0.6), belag=None)
stoff('bronze', [(0, '5a3d14'), (0.5, '9a6f28'), (1, 'd2a548')], 2.0, stueck=0.1, kante=('ffe9a0', 0.8), glanz=('ffd878', 0.6, '3a2408'), ader=('3f7a62', 0.09, 0.5, 1.1), relief=0.35); stoff('strick', [(0, '6a4e28'), (1, 'c8a25e')], 6.0, stueck=0.2); stoff('eisen', [(0, '22211f'), (1, '5a5650')], 3.0, kante=('b8b0a0', 0.7))
stoff('blatt', [(0, '2c5a18'), (0.5, '4f8424'), (1, '9ac23e')], 3.0, stueck=1.1, kante=('d8f088', 0.3), relief=0.2); stoff('efeu', [(0, '1f4a1c'), (0.5, '3a7028'), (1, '78a83a')], 3.0, stueck=1.1, kante=('c8e078', 0.4), relief=0.2)
stoff('farn', [(0, '2f5f1c'), (0.5, '5a9028'), (1, 'a6cc48')], 3.0, stueck=0.9, kante=('d8f088', 0.3), relief=0.2); stoff('moos', [(0, '3a5c1c'), (0.5, '5f8a28'), (1, 'a0be4c')], 5.0, stueck=0.2, kante=('d8f088', 0.2), relief=1.2, tiefe=0.05); stoff('licht', [(0, 'ffc860'), (1, 'fff0b0')], 3.0, glut=('ffb040', 'fff2b8'), fuge=('a04a08', 0.3)); stoff('knochen', [(0, 'a08a62'), (1, 'e8dcb8')], 2.0, stueck=0.3, kante=('ffffff', 0.5), fuge=('3a2a14', 0.8)); stoff('tuch', [(0, '1f4a2a'), (0.5, '2f6a3a'), (1, '4a8a4a')], 3.0, stueck=0.1, kante=('a8d088', 0.3)); stoff('pilz', [(0, 'a8481c'), (1, 'f0a050')], 4.0, stueck=0.7, kante=('ffe0a0', 0.5))

# ---- gemeinsame Teile
def block(b, br, t, h, lage, mat='fels', rau=0.10, teil=3, grav=None): return b.quader((br, t, h), mat, lage, fase=0.09, rau=rau, teil=teil, keil=(0.88, 0.86), grav=grav)
def mauer(b, x0, x1, h, tief=0.95, stufe=None):   # Bruchsteinmauer in Lagen, oben unregelmäßig
    z = 0; k = 0
    while z < h:
        lh = b.r.uniform(0.40, 0.56); x = x0 - (0.3 if k % 2 else 0)
        while x < x1 - 0.12:
            w = b.r.uniform(0.62, 1.2); a, e = max(x, x0), min(x + w, x1); grenze = (stufe((a + e) / 2) if stufe else h)
            if e - a > 0.18 and z + lh * 0.6 < grenze: b.quader((e - a - 0.03, tief * b.r.uniform(0.82, 1.06) * (1 - 0.05 * k), lh - 0.02), 'mauer', T((a + e) / 2, b.r.uniform(-0.05, 0.05), z - (0.12 if z == 0 else 0), b.r.uniform(-0.03, 0.03), 0, b.r.uniform(-0.02, 0.02)), fase=0.07, rau=0.035, seg=2)
            x += w
        z += lh; k += 1
def moosballen(b, l): [b.farn((p[0], p[1], p[2] - 0.08), g * 0.95, 'farn', 8) for p, g in l]   # Farne auf den Kronen
def efeu(b, x, z0, l, m=1, **k): [b.ranke((x + b.r.gauss(0, 0.12) * i, 0, z0), 0.145, 'efeu', l * (1 - 0.25 * i), **{'dicht': 17, **k}) for i in range(m)]

BREIT = 7.75   # Breite eines Mauerstücks im Ring
# Trilith: zwei Pfeiler mit Gravur, Deckstein, dazwischen Bruchsteinmauer
a = Bau('AR1_Trilith', 3, rueck=0.4, dichte=1.25); mauer(a, -BREIT / 2, -2.75, 2.3, stufe=lambda x: 2.35 - 0.5 * math.sin(x * 2.2)); mauer(a, 2.75, BREIT / 2, 2.1, stufe=lambda x: 1.9 + 0.5 * math.sin(x * 1.7)); mauer(a, -1.5, 1.5, 1.95, 0.8, stufe=lambda x: 1.95 - 0.35 * abs(math.sin(x * 2.3)))
for sx in (-1, 1): block(a, 1.42, 1.2, 5.0, T(sx * 2.12, 0, -0.15, 0, 0.0, -sx * 0.012), 'grav_pfeiler', grav=dict(b=0.95, h=3.3, z=1.2)); a.fels((1.1, 0.9, 0.6), 'fels', T(sx * 2.7, -0.62, -0.05, sx), rau=0.3); a.fels((0.7, 0.6, 0.4), 'fels', T(sx * 1.35, -0.6, -0.05, sx * 2))
block(a, 6.3, 1.35, 1.15, T(0, 0, 4.8, 0.015, 0, 0.012), 'grav_sturz', rau=0.12, teil=3, grav=dict(b=5.0, h=0.8, z=0.16)); block(a, 1.5, 1.0, 0.55, T(-0.5, 0.05, 5.88, 0.2), rau=0.1, teil=2)
moosballen(a, [((-2.2, -0.2, 5.95), 0.8), ((1.8, 0.1, 5.9), 0.9), ((0.5, -0.3, 5.93), 0.5), ((-3.4, -0.1, 2.2), 0.6), ((3.3, 0, 1.9), 0.5), ((0.2, -0.1, 1.8), 0.6)]); efeu(a, -2.65, 0.3, 5.2, 2); efeu(a, 3.1, 0.2, 2.2); efeu(a, 0.6, 0.2, 1.8); efeu(a, 1.4, 5.7, 2.0, auf=-1.0)

# Bruch: ein Pfeiler abgebrochen, der Deckstein lehnt herab
a = Bau('AR1_Bruch', 5, rueck=0.4, dichte=1.2); mauer(a, -BREIT / 2, BREIT / 2, 2.2, stufe=lambda x: 1.75 + 0.55 * math.sin(x * 1.3 + 1)); block(a, 1.45, 1.25, 4.5, T(2.2, 0, -0.15, 0.03, 0, 0.03), 'grav_pfeiler', grav=dict(b=0.95, h=3.1, z=1.1))
block(a, 1.4, 1.2, 2.5, T(-2.2, 0, -0.15, -0.05, 0, -0.02), 'grav_pfeiler', rau=0.14, grav=dict(b=0.95, h=3.3, z=0.35)); block(a, 1.0, 0.95, 0.8, T(-2.05, 0.05, 2.2, 0.4, 0.2, 0.3), rau=0.18)
block(a, 5.3, 1.1, 1.05, T(-0.1, -0.35, 2.05, 0.05, 0.0, 0.43), rau=0.13); a.fels((1.5, 1.2, 1.0), 'fels', T(-3.1, -0.9, -0.1, 1)); a.fels((1.0, 0.9, 0.7), 'fels', T(-1.7, -1.1, -0.1, 2)); a.fels((0.6, 0.5, 0.45), 'fels', T(-0.9, -1.2, -0.05, 3)); a.fels((0.9, 0.7, 0.6), 'fels', T(3.2, -0.8, -0.05, 4))
moosballen(a, [((-2.1, 0, 2.9), 0.8), ((2.2, 0, 4.3), 0.8), ((0.3, -0.3, 2.95), 0.8), ((-1.2, -0.4, 2.5), 0.6), ((3.4, 0, 1.6), 0.6)]); efeu(a, 2.75, 0.3, 4.4, 2); efeu(a, -2.7, 0.3, 2.4); efeu(a, 0.3, 1.0, 1.8)

# Nische für ein Standbild (Hirsch, Fuchs): Rückwand, Bogen aus Keilsteinen, Sockel
a = Bau('AR1_Nische', 7, rueck=0.3, dichte=0.85); mauer(a, -BREIT / 2, -2.3, 2.6, stufe=lambda x: 2.5 + 0.3 * math.sin(x * 3)); mauer(a, 2.3, BREIT / 2, 2.6, stufe=lambda x: 2.5 + 0.3 * math.sin(x * 2)); a.lage = T(0, 0.55, 0); mauer(a, -1.75, 1.75, 5.2, 0.6, stufe=lambda x: 5.4 - 0.35 * x * x); a.quader((3.6, 0.3, 4.9), 'fels', T(0, 0.05, -0.1), fase=0.02, teil=0); a.lage = M.Identity(4)
for sx in (-1, 1):
    for i in range(5): a.quader((1.15 - 0.03 * i, 1.35 - 0.04 * i, 0.68), 'fels', T(sx * 2.08, 0, -0.1 + i * 0.7, a.r.uniform(-0.04, 0.04)), fase=0.08, rau=0.03, seg=2)
    a.quader((1.45, 1.6, 0.34), 'fels', T(sx * 2.08, 0, 3.4), fase=0.08, rau=0.02, seg=2)
for i in range(9):
    w = pi * (i + 0.5) / 9; k = 1.18 if i == 4 else 1.0; a.quader((0.98 * k, 1.35 * k, 0.74), 'fels', T(math.cos(w) * 2.05, 0, 3.74 + math.sin(w) * 2.05) @ M.Rotation(-(w - pi / 2), 4, 'Y') @ T(0, 0, -0.37), fase=0.07, rau=0.03, seg=2, keil=(1.12, 1))
a.quader((3.0, 2.5, 0.34), 'fels', T(0, -0.55, -0.02), fase=0.09, rau=0.03, seg=2); a.quader((2.45, 2.0, 0.42), 'grav_sturz', T(0, -0.45, 0.30), fase=0.08, rau=0.02, seg=2, grav=dict(b=2.1, h=0.3, z=0.06, uv=(0, 0, 0.55, 1)))
moosballen(a, [((-1.2, 0, 5.4), 0.8), ((1.3, 0, 5.4), 0.7), ((0, 0, 6.15), 0.8), ((-3.2, 0, 2.5), 0.6), ((3.3, 0, 2.5), 0.6)]); efeu(a, 2.5, 0.2, 5.4, 2); efeu(a, -1.9, 5.6, 2.6, 2, auf=-1.0); efeu(a, -3.2, 0.2, 2.6)

# Runenstele: Deckung im Ring
a = Bau('AR1_Stele', 11, dichte=1.5); a.dreh([(1.55, -0.1), (1.5, 0.12), (1.36, 0.2), (0, 0.2)], 'fels', 11, rau=0.05); [a.quader((0.75, 0.42, 0.3), 'mauer', T(math.cos(w) * 1.12, math.sin(w) * 1.12, 0.12, w + pi / 2), fase=0.06, rau=0.03, seg=2) for w in (tau * i / 9 + 0.2 for i in range(9))]
block(a, 1.6, 1.0, 3.6, T(0, 0, 0.1), 'grav_stele', rau=0.10, teil=4, grav=dict(b=1.15, h=2.45, z=0.6, hinten=True))
moosballen(a, [((0.2, 0, 3.62), 0.75), ((-0.4, 0.1, 3.58), 0.5), ((1.1, 0.4, 0.2), 0.4), ((-1.0, -0.6, 0.2), 0.45)]); efeu(a, 0.62, 0.3, 3.2); efeu(a, -0.55, 0.3, 1.5)

# Feuerschale auf Steinfuß, drei Bärentatzen aus Bronze
a = Bau('AR1_Schale', 13, dichte=1.3, extras={'punkte': {'feuer': [0, 0, 1.30]}}); a.dreh([(0.95, -0.05), (0.92, 0.18), (0.72, 0.26), (0.58, 0.3), (0.5, 0.62), (0.56, 0.72), (0.62, 0.76), (0, 0.76)], 'fels', 12, rau=0.03)
a.dreh([(0.32, 0.74), (0.62, 0.84), (0.92, 1.05), (1.06, 1.3), (1.12, 1.33), (1.08, 1.37), (0.96, 1.3), (0.75, 1.18), (0, 1.12)], 'bronze', 20); [a.rohr(kurve([(math.cos(w) * 0.55, math.sin(w) * 0.55, 0.74), (math.cos(w) * 1.05, math.sin(w) * 1.05, 0.85), (math.cos(w) * 1.24, math.sin(w) * 1.24, 1.25), (math.cos(w) * 1.12, math.sin(w) * 1.12, 1.62)], 4), lauf([0.1, 0.085, 0.06, 0.02], 13), 'bronze', 6) for w in (tau * i / 3 + 0.5 for i in range(3))]
for i in range(9): w = a.r.random() * tau; d = a.r.random() * 0.6; a.rohr([(math.cos(w) * d - 0.4, math.sin(w) * d, 1.24), (math.cos(w) * d + 0.4, math.sin(w) * d + 0.2, 1.33)], 0.075, 'holz', 5)
for w in (0.9, 2.6, 4.4): a.fels((0.5, 0.4, 0.35), 'mauer', T(math.cos(w) * 1.05, math.sin(w) * 1.05, -0.05, w))

# Tor: zwei geneigte Monolithe, oben von Wurzeln umschlungen, Masken und Laternen
a = Bau('AR1_Tor', 17, dichte=0.85, extras={'punkte': {'licht': [[-3.0, -0.75, 3.1], [3.0, -0.75, 3.1]]}})
for sx in (-1, 1):
    block(a, 1.9, 1.5, 5.9, T(sx * 4.35, 0, -0.2, sx * 0.05, 0, -sx * 0.05), 'grav_pfeiler', rau=0.16, teil=4, grav=dict(b=1.25, h=4.0, z=1.0, hinten=True)); a.fels((2.2, 1.8, 1.4), 'fels', T(sx * 5.5, 0.3, -0.2, sx)); a.fels((1.3, 1.2, 0.8), 'fels', T(sx * 3.4, 0.5, -0.1, sx * 2)); a.fels((1.0, 0.8, 0.6), 'fels', T(sx * 5.2, -1.0, -0.1, sx * 3))
    W = kurve([(sx * 5.4, 0.7, -0.4), (sx * 5.5, -0.2, 1.4), (sx * 4.6, -0.95, 2.9), (sx * 3.5, -0.2, 4.4), (sx * 3.7, 0.75, 5.6), (sx * 2.6, 0.2, 6.9), (sx * 0.9, -0.15, 7.45), (-sx * 0.9, 0.15, 7.5), (-sx * 2.5, 0.35, 6.9)], 5); a.rohr(W, lauf([0.52, 0.46, 0.4, 0.37, 0.34, 0.33, 0.28, 0.2, 0.08], len(W)), 'rinde', 9, rau=0.10, riefen=0.10, dreh=0.12)
    W = kurve([(sx * 3.2, 0.9, -0.3), (sx * 3.45, 0.85, 1.8), (sx * 4.9, 0.95, 3.4), (sx * 5.2, 0.1, 4.8), (sx * 4.2, -0.65, 5.9), (sx * 2.4, -0.4, 7.2), (sx * 0.4, 0.3, 7.15), (-sx * 1.4, -0.3, 7.7)], 5); a.rohr(W, lauf([0.34, 0.3, 0.27, 0.26, 0.24, 0.2, 0.16, 0.06], len(W)), 'rinde', 7, rau=0.08, riefen=0.1, dreh=0.2)
    for z in (0,): lx = sx * 3.0; a.rohr([(lx, -0.75, 3.62), (lx, -0.4, 6.75)], 0.018, 'strick', 4, spitz=False); a.dreh([(0.0, 3.62), (0.16, 3.5), (0.21, 3.42), (0.19, 3.38)], 'bronze', 8, T(lx, -0.75, 0)); a.dreh([(0.15, 2.86), (0.19, 3.0), (0.19, 3.3), (0.16, 3.4)], 'licht', 8, T(lx, -0.75, 0)); a.dreh([(0, 2.76), (0.2, 2.82), (0.21, 2.88), (0.16, 2.9)], 'bronze', 8, T(lx, -0.75, 0)); [a.rohr([(lx + 0.195 * math.cos(w), -0.75 + 0.195 * math.sin(w), 2.86), (lx + 0.195 * math.cos(w), -0.75 + 0.195 * math.sin(w), 3.42)], 0.018, 'bronze', 4, spitz=False) for w in (tau * i / 4 + 0.4 for i in range(4))]
# Geweihmaske über der Mitte
a.fels((0.95, 0.75, 1.25), 'knochen', T(0, -0.45, 6.65), fein=3, rau=0.12, schnitte=3); a.fels((0.55, 0.6, 0.75), 'knochen', T(0, -0.62, 6.25), fein=2, rau=0.1, schnitte=3); [a.fels((0.24, 0.16, 0.26), 'eisen', T(sx * 0.21, -0.80, 7.02), fein=2, rau=0.1, schnitte=0) for sx in (-1, 1)]
for sx in (-1, 1):
    G = kurve([(sx * 0.25, -0.4, 7.4), (sx * 0.9, -0.5, 8.0), (sx * 1.35, -0.45, 8.9), (sx * 1.15, -0.55, 9.7)], 5); a.rohr(G, lauf([0.12, 0.105, 0.08, 0.02], len(G)), 'knochen', 6); [a.rohr(kurve([p, q, r], 3), lauf([0.075, 0.055, 0.012], 7), 'knochen', 5) for p, q, r in (((sx * 0.95, -0.5, 8.05), (sx * 1.7, -0.6, 8.25), (sx * 2.0, -0.7, 8.8)), ((sx * 1.3, -0.45, 8.75), (sx * 2.0, -0.5, 9.0), (sx * 2.15, -0.55, 9.5)), ((sx * 0.85, -0.5, 7.95), (sx * 0.75, -0.95, 8.4), (sx * 0.85, -1.1, 8.85)))]
moosballen(a, [((-4.1, 0, 5.75), 1.0), ((4.1, 0.1, 5.75), 1.0), ((-1.6, 0, 7.7), 0.5), ((1.7, 0, 7.6), 0.5)]); efeu(a, -4.9, 0.4, 5.4, 2); efeu(a, 5.0, 0.4, 5.2, 2); a.laub([((x, a.r.gauss(-0.1, 0.25), 7.35 - 0.09 * x * x - a.r.random() ** 2 * 1.1), (a.r.gauss(0, 0.5), a.r.choice((-1, 1)), 0.2)) for x in (a.r.uniform(-3, 3) for _ in range(110))], 0.19, 'efeu', 1, 0.05)

# Ahneneiche: hohler Riesenstamm (Öffnung nach -y), Äste, Wurzeln, glühendes Herz in der Höhle. Ursprung = Stammmitte
a = Bau('AR1_Ahnenbaum', 23, winkel=60); B = []
def stamm():
    n, H = 40, 15; b = bmesh.new(); Rg = []; o = V((3, 7, 1)); zs = [-0.5, 0.0, 0.5, 1.1, 1.8, 2.6, 3.5, 4.4, 5.3, 6.4, 7.6, 9.0, 10.2, 11.2, 12.0]
    for z in zs:
        t = max(0, z) / 12; r = 2.35 + 2.1 * math.exp(-max(0, z) / 1.1) - 0.45 * t - 1.15 * max(0, t - 0.7) / 0.3; R1 = []
        for i in range(n):
            w = tau * i / n; rf = 1 + 0.13 * math.exp(-max(0, z) / 2.2) * (math.cos(w * 7 + 0.7) + 0.6 * math.cos(w * 4 + 2)) + 0.05 * math.cos(w * 11 + z * 0.5) + 0.07 * noise.noise(V((math.cos(w) * 2, math.sin(w) * 2, z * 0.35)) + o)
            x, y = math.cos(w) * r * rf + 0.35 * math.sin(z * 0.25), math.sin(w) * r * rf + 0.02 * z * z * 0.6
            if y < 0:   # Höhle: vorn eindrücken, Spitzbogen von 2,5 m Breite und 3,9 m Höhe
                hb = 1.35 * math.sqrt(max(0, 1 - (max(0, z) / 4.3) ** 2.2)); k = 1 - min(1, max(0, (abs(x) - hb * 0.82) / 0.42)); k = k * k * (3 - 2 * k) if z < 4.3 else 0; y = y * (1 - k) + (0.75) * k; x = x * (1 - 0.18 * k)
            R1.append(b.verts.new((x, y, z)))
        Rg.append(R1)
    for A, C in zip(Rg, Rg[1:]):
        for i in range(n): b.faces.new((A[i], A[(i + 1) % n], C[(i + 1) % n], C[i]))
    c = b.verts.new((0.35 * math.sin(3), 1.9, 12.8)); [b.faces.new((Rg[-1][i], Rg[-1][(i + 1) % n], c)) for i in range(n)]; a.nimm(b, 'rinde', zu=0.4)
a.fein = 0.6; stamm(); a.fein = 0.75
# Rahmenwurzeln um den Höhleneingang
for sx in (-1, 1): W = kurve([(sx * 3.1, -3.4, -0.25), (sx * 2.1, -2.75, 0.5), (sx * 1.65, -2.35, 1.9), (sx * 1.45, -2.2, 3.1), (sx * 0.75, -2.15, 4.15), (-sx * 0.4, -2.2, 4.75), (-sx * 1.4, -2.0, 5.6)], 5); a.rohr(W, lauf([0.42, 0.42, 0.36, 0.33, 0.3, 0.24, 0.08], len(W)), 'rinde', 9, rau=0.07, riefen=0.12, dreh=0.1, zu=0.4)
# Höhle: Rückwand glüht, davor ein Kristallherz auf Wurzeln
a.dreh([(1.2, -0.05), (1.15, 1.5), (0.95, 2.7), (0.4, 3.6), (0, 3.75)], 'hohl', 14, T(0, -0.75, 0), bogen=(0.0, pi), streck=0.9, innen=True)
for i in range(7): w = -pi / 2 + (i - 3) * 0.42; a.rohr(kurve([(math.cos(w) * 1.25, math.sin(w) * 0.9 - 0.5, -0.1), (math.cos(w) * 0.6, math.sin(w) * 0.5 - 0.5, 0.45), (math.cos(w) * 0.32, math.sin(w) * 0.25 - 0.5, 1.15), (math.cos(w) * 0.5, math.sin(w) * 0.4 - 0.5, 1.75)], 3), lauf([0.17, 0.13, 0.09, 0.02], 10), 'rinde', 6, zu=0.6)
[a.kristall(r, h, 'kern', T(x, -0.5 + y, 1.0, 0, rx, ry), 6) for r, h, x, y, rx, ry in ((0.30, 1.15, 0, 0, 0, 0), (0.17, 0.75, 0.22, 0.02, 0, 0.38), (0.16, 0.7, -0.22, 0.0, 0, -0.4), (0.13, 0.55, 0.05, -0.2, 0.45, 0.1))]
# Äste: Hauptäste mit je zwei Zweigen; an den Enden kommt im Spiel das Laub
def ast(p0, p1, p2, p3, r0, tief=0):
    W = kurve([p0, p1, p2, p3], 5); a.rohr(W, lauf([r0, r0 * 0.78, r0 * 0.52, r0 * 0.16], len(W)), 'rinde', 10 if tief == 0 else 6, rau=0.06 if tief == 0 else 0.03, riefen=0.10, dreh=0.1, zu=0.4)
    d = V(p3) - V(p1)
    if tief < 1:
        for s, t in ((1, 0.45), (-1, 0.62), (1, 0.8)): k = int(t * (len(W) - 1)); q = W[k]; n = d.normalized(); sd = V((-n.y, n.x, 0)).normalized() * s; e = q + n * d.length * 0.34 + sd * d.length * 0.38 + V((0, 0, d.length * 0.16)); ast(q, q + (e - q) * 0.35 + V((0, 0, 0.35)), q + (e - q) * 0.7 + V((0, 0, 0.3)), e, r0 * 0.36, 1); B.append((e, 0.85))
    B.append((V(p3), 1.0 if tief == 0 else 0))
a.fein = 0.3
for i, (w, l, z, h) in enumerate(((-2.75, 9.5, 8.2, 5.0), (-0.42, 9.5, 8.4, 4.8), (0.55, 8.5, 9.6, 6.6), (1.75, 8.0, 10.0, 7.2), (2.75, 8.8, 9.4, 6.0), (-1.75, 7.5, 9.9, 6.4), (4.05, 5.5, 11.5, 8.2))):
    c, sn = math.cos(w), math.sin(w); f = lambda t, k: (c * (1.7 + l * t) + 0.3, sn * (1.7 + l * t) + 0.6, z + h * k); ast((c * 0.9 + 0.3, sn * 0.9 + 0.8, z - 0.8), f(0.22, 0.32), f(0.6, 0.62), f(1.0, 0.95), 0.92 if i < 5 else 0.75)
# Wurzeln: Bögen nach außen, vorn flach auslaufend
a.fein = 0.42
for i, (w, l, h) in enumerate(((-2.35, 6.0, 0.75), (-0.8, 6.0, 0.75), (-0.2, 7.5, 1.6), (0.45, 6.5, 1.3), (1.2, 5.5, 1.0), (1.95, 5.5, 1.1), (2.65, 6.5, 1.5), (3.35, 7.5, 1.6))):
    c, s_ = math.cos(w), math.sin(w); k = 0.9 * (-1) ** i; W = kurve([(c * 2.2, s_ * 2.2, 1.9), (c * 3.6 - s_ * k * 0.2, s_ * 3.6 + c * k * 0.2, 0.7 + h * 0.5), (c * (2.4 + l * 0.45) - s_ * k * 0.7, s_ * (2.4 + l * 0.45) + c * k * 0.7, h), (c * (2.4 + l * 0.75) - s_ * k, s_ * (2.4 + l * 0.75) + c * k, 0.25), (c * (2.4 + l) - s_ * k * 0.6, s_ * (2.4 + l) + c * k * 0.6, -0.5)], 5); a.rohr(W, lauf([0.85, 0.62, 0.45, 0.33, 0.14], len(W)), 'rinde', 9, rau=0.08, riefen=0.12, dreh=0.1, zu=0.4)
# Pilze (Baumschwämme) und Moos am Stamm
a.fein = 0.8
for w, z, g in ((-0.55, 2.2, 0.5), (-0.5, 2.75, 0.4), (-0.62, 3.2, 0.32), (-2.6, 3.6, 0.5), (-2.55, 4.2, 0.4), (-0.4, 5.6, 0.45), (-2.7, 1.5, 0.35)): r = 2.35 + 2.1 * math.exp(-z / 1.1); a.dreh([(0.1, 0), (g, 0.06), (g * 0.96, 0.15), (g * 0.5, 0.26), (0, 0.28)], 'pilz', 12, T(math.cos(w) * r * 0.98 + 0.2, math.sin(w) * r * 0.98, z, 0, 0.1))
efeu(a, 2.2, 0.8, 6.5, 2, dicht=12); efeu(a, -2.0, 2.2, 6.0, 2, dicht=12)
a.mehr['extras'] = {'punkte': {'laub': [[round(p.x, 2), round(p.z, 2), round(-p.y, 2), k] for p, k in B if k], 'licht': [[0, 1.6, 1.4]]}}

# Girlande mit Laternen: 7,4 m weit, hängt 1,1 m durch
a = Bau('AR1_Girlande', 29, dichte=1.2, haengt=5.35); W = [(x, 0, -1.15 * (1 - (x / 3.7) ** 2)) for x in (3.7 * (i / 9 - 1) for i in range(19))]; a.rohr(W, 0.022, 'strick', 4, spitz=False)
for k, i in enumerate((2, 5, 9, 13, 16)):
    x, _, z = W[i]; z -= 0.12 + 0.08 * (k % 2); a.dreh([(0, z + 0.03), (0.10, z - 0.03), (0.15, z - 0.12), (0.13, z - 0.14)], 'bronze', 7, T(x, 0, 0)); a.dreh([(0.09, z - 0.42), (0.13, z - 0.33), (0.13, z - 0.2), (0.10, z - 0.13)], 'licht', 7, T(x, 0, 0)); a.dreh([(0, z - 0.5), (0.11, z - 0.44), (0.12, z - 0.41)], 'bronze', 7, T(x, 0, 0))
a.laub([((p[0], 0, p[2]), (a.r.gauss(0, 1), a.r.gauss(0, 1), -0.6)) for p in W for _ in range(3)], 0.15, 'efeu', 1, 0.05)

# Wurzelthron: Sitz des Waldriesen aus verwachsenen Wurzeln, mit Fell und Schädeln
a = Bau('AR1_Thron', 31, dichte=0.9); a.dreh([(1.9, -0.05), (1.85, 0.14), (1.72, 0.2), (0, 0.2)], 'fels', 14, rau=0.03)
for sx in (-1, 1):
    for k, (y, o, r) in enumerate(((0.75, 4.2, 0.24), (0.55, 3.3, 0.2), (0.95, 3.6, 0.2))): W = kurve([(sx * (1.45 - 0.2 * k), 1.2 - 0.2 * k, 0), (sx * (1.15 - 0.22 * k), 0.75, 1.1), (sx * (0.95 - 0.26 * k), y, 2.2), (sx * (1.25 - 0.4 * k), y + 0.1, o * 0.8), (sx * (1.0 - 0.1 * k), y - 0.1, o)], 4); a.rohr(W, lauf([r * 1.3, r * 1.1, r, r * 0.7, 0.03], len(W)), 'rinde', 7, rau=0.05, riefen=0.1, dreh=0.2)
    W = kurve([(sx * 1.35, -1.25, 0), (sx * 1.2, -1.15, 0.9), (sx * 1.15, -0.4, 1.25), (sx * 1.1, 0.6, 1.3)], 4); a.rohr(W, lauf([0.24, 0.2, 0.18, 0.16], len(W)), 'rinde', 7, rau=0.04, riefen=0.1); a.fels((0.42, 0.5, 0.42), 'knochen', T(sx * 1.18, -1.2, 0.98), fein=2, rau=0.12, schnitte=2)
[a.rohr(kurve([(-1.15, y, 0.62), (-0.5, y - 0.05, 0.75 + 0.04 * k), (0.5, y + 0.05, 0.72), (1.15, y, 0.64)], 3), 0.17, 'rinde', 7, rau=0.03, riefen=0.08) for k, y in enumerate((-0.95, -0.62, -0.3, 0.02, 0.34))]; a.quader((1.85, 1.35, 0.6), 'rinde', T(0, -0.2, 0.12), fase=0.12, rau=0.05, teil=2, keil=(1.05, 1.05)); a.fels((1.7, 1.35, 0.4), 'moos', T(0, -0.3, 0.80), fein=3, rau=0.12, schnitte=0); [a.farn((sx * 1.5, y, 0.12), 0.55, 'farn', 8) for sx, y in ((-1, 0.2), (1, 0.5), (-1, -1.6))]; a.quader((1.7, 0.3, 2.1), 'grav_stele', T(0, 0.72, 0.6, 0, -0.1), fase=0.1, rau=0.05, teil=2, keil=(0.8, 0.8), grav=dict(b=1.25, h=1.35, z=0.6, uv=(0, 0.45, 1, 1))); [a.rohr(kurve([(x, -1.0, 0.7), (x * 1.1, -1.12, 0.45), (x * 1.3, -1.25, 0.12)], 3), 0.12, 'rinde', 6, rau=0.02) for x in (-0.7, -0.35, 0.0, 0.35, 0.7)]

for b in BAUTEN: b.netz()
zaehle()
if WAS == 'schau': licht(3.2); bogenfoto(f'{ZIEL}/a1_schau.jpg', os.environ.get('NUR', '').split(',') if os.environ.get('NUR') else None, b=int(os.environ.get('B', 1500)), h=int(os.environ.get('H', 950)), proben=24)
else: K_ = int(os.environ.get('BILD', '4096')); B_ = backe('AR1', K_, rand=K_ // 512); ausgabe('AR1', B_, 'a1')   # PC 4096, Quest 2048 (ausgabe verkleinert)
