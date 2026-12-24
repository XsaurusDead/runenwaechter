# Arena der Ebene 3: die Halle der Zwergenkönige (Wächterhalle der Mine). Aufruf: python3 a3.py [schau|backe]
# 16 Wandstücke im Kreis (Rückseite bei r = 19,7), Pfeiler auf den Ecken, darüber eine Kassettenkuppel mit Rippen und Kronleuchter
from werk import *
import zeichen as Z, boden as B, numpy as np
WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'

# ---- Bilder: Runen, Flechtwerk, Wappen mit Hammer, Kassettenstern
def grav(name, b, h, fn, weich=1.2): q = Z.Blatt(b, h); fn(q); return bild(name, q.feld(weich))
def runensaeule(q): [Z.rune(q, [4, 0, 6, 9, 2, 7][i], 0.5, 0.10 + i * 0.16, 0.105, 0.11) for i in range(6)]
def flecht(q): Z.flechtband(q, 0.5, 0.50, 14, 0.016); [q.linie([(0, y), (1, y)], 0.007) for y in (0.08, 0.92)]
def zickzack(q):
    [q.linie([(0, y), (1, y)], 0.006) for y in (0.08, 0.92)]
    for i in range(10): x = i / 10; q.linie([(x, 0.80), (x + 0.03, 0.80), (x + 0.03, 0.34), (x + 0.075, 0.34), (x + 0.075, 0.62), (x + 0.052, 0.62)], 0.007); q.flaeche([(x + 0.088, 0.22), (x + 0.094, 0.30), (x + 0.088, 0.38), (x + 0.082, 0.30)])
def hammer(q, x, y, g, w, br=0.022):   # Kriegshammer, Kopf oben, um w gedreht
    s = q.b / q.h; P = lambda u, v: (x + (u * math.cos(w) - v * math.sin(w)) * g, y + s * (u * math.sin(w) + v * math.cos(w)) * g)
    q.linie([P(0, -0.35), P(0, 1.0)], br * 1.5); q.flaeche([P(-0.46, -0.78), P(0.46, -0.78), P(0.54, -0.60), P(0.54, -0.38), P(0.46, -0.24), P(-0.46, -0.24), P(-0.54, -0.38), P(-0.54, -0.60)]); q.linie([P(-0.10, 1.0), P(0.10, 1.0)], br * 1.6)
    q.linie([P(-0.24, -0.70), P(-0.24, -0.32)], br * 0.7, 0); q.linie([P(0.24, -0.70), P(0.24, -0.32)], br * 0.7, 0)
def wappen(q):
    q.kreis(0.5, 0.5, 0.45, 0.026); hammer(q, 0.5, 0.52, 0.32, 0.62); hammer(q, 0.5, 0.52, 0.32, -0.62); q.linie([(0.36, 0.26), (0.36, 0.14), (0.43, 0.20), (0.5, 0.10), (0.57, 0.20), (0.64, 0.14), (0.64, 0.26)], 0.02, zu=True)
def stern(q):
    for k in range(8): a = tau * k / 8; b_ = a + tau / 16; q.linie([(0.5 + 0.46 * math.cos(a), 0.5 + 0.46 * math.sin(a)), (0.5 + 0.19 * math.cos(b_), 0.5 + 0.19 * math.sin(b_)), (0.5 + 0.46 * math.cos(a + tau / 8), 0.5 + 0.46 * math.sin(a + tau / 8))], 0.028)
    q.kreis(0.5, 0.5, 0.115, 0.022)
G_RUNE, G_FLECHT, G_ZICK, G_WAPPEN, G_STERN = grav('runen', 256, 1536, runensaeule), grav('flecht', 1792, 256, flecht), grav('zick', 1792, 256, zickzack), grav('wappen', 1024, 1024, wappen), grav('stern', 512, 512, stern)

# ---- Stoffe: heller Granit, dunkler Basalt, Messing, Grünspan, Kristall, flüssiges Metall
STAUB = ('6a5c4c', '9a8a74', 0.10, 0.35); st = dict(stueck=0.24, kante=('e4ecf0', 0.55), fuge=('12141c', 0.8), belag=STAUB, fuss=('8a7a68', 0.8, 0.45), relief=0.6, tiefe=0.05)
GRA = [(0, '4a525e'), (0.35, '6c7684'), (0.7, '929ca8'), (1, 'bcc4ca')]; BAS = [(0, '14171e'), (0.4, '262b36'), (0.75, '3c4452'), (1, '5c6676')]
stoff('granit', GRA, 0.8, ader=('4c5664', 0.03, 0.4, 0.9), **st); stoff('wand', GRA, 0.8, ader=('4c5664', 0.03, 0.3, 0.8), **{**st, 'ziegel': (1.55, 0.74, 0.026, 0.45)})
bs = {**st, 'kante': ('9cacbe', 0.65), 'fuge': ('040508', 0.8)}
stoff('basalt', BAS, 1.0, **bs); stoff('nische', BAS, 1.0, **{**bs, 'verlauf': (6.0, 0.4, '0e3c44')}); stoff('nische_r', BAS, 1.0, **{**bs, 'verlauf': (6.0, 0.4, '4a1608')})
stoff('band', BAS, 1.0, **{**bs, 'gravur': dict(bild=G_FLECHT, farbe='e0a94c', tiefe=0.8, deck=0.95)}); stoff('zick', GRA, 0.8, **{**st, 'gravur': dict(bild=G_ZICK, farbe='2a303c', tiefe=0.9, deck=0.85)})
stoff('rune', BAS, 1.2, **{**bs, 'belag': None, 'gravur': dict(bild=G_RUNE, farbe='7cf4e0', tiefe=0.8, glut='38f0d4', deck=0.95)}); stoff('rune_a', BAS, 1.2, **{**bs, 'belag': None, 'gravur': dict(bild=G_RUNE, farbe='ffe0a0', tiefe=0.8, glut='ff9630', deck=0.95)})
stoff('wappen', BAS, 1.2, **{**bs, 'belag': None, 'gravur': dict(bild=G_WAPPEN, farbe='ffd78a', tiefe=0.8, glut='c86a1c', deck=0.95)}); stoff('wappen_t', BAS, 1.2, **{**bs, 'belag': None, 'gravur': dict(bild=G_WAPPEN, farbe='7cf4e0', tiefe=0.8, glut='38e8cc', deck=0.95)})
stoff('himmel', [(0, '0a2a34'), (0.5, '124a56'), (1, '1f7078')], 1.0, stueck=0.2, kante=('7ce0d8', 0.4), fuge=('02080a', 0.8), relief=0.4, tiefe=0.03, gravur=dict(bild=G_STERN, farbe='f0c468', tiefe=0.6, glut='a8701c', deck=0.95))
stoff('messing', [(0, '6a3c10'), (0.5, 'b87a28'), (1, 'eec05c')], 1.5, stueck=0.14, kante=('ffeeb0', 0.9), fuge=('1e0e04', 0.8), glanz=('ffe49a', 0.7, '4c280a'), relief=0.4, tiefe=0.03)
stoff('patina', [(0, '14403c'), (0.5, '2c7468'), (1, '62b0a0')], 1.6, stueck=0.18, kante=('e8c070', 0.85), fuge=('04100e', 0.8), relief=0.5, tiefe=0.03)
stoff('stahl', [(0, '3a4452'), (0.5, '7c8898'), (1, 'c4ced8')], 1.5, stueck=0.12, kante=('ffffff', 0.85), fuge=('0a0e16', 0.8), glanz=('eef6fc', 0.6, '262e3a'), relief=0.4, tiefe=0.03)
stoff('bart', [(0, '6c665e'), (0.5, 'a49c8e'), (1, 'd8d0c0')], 1.2, streck=(3.0, 3.0, 0.6), stueck=0.16, kante=('fffaf0', 0.7), fuge=('1c1814', 0.85), relief=0.7, tiefe=0.05); stoff('figur', [(0, '5a626c'), (0.4, '858f98'), (0.75, 'aab2b6'), (1, 'd2d6d4')], 0.9, **{**st, 'kante': ('ffffff', 0.7)})
kr = dict(stueck=0.3, kantenweite=0.05, relief=0.4, tiefe=0.05)
stoff('kristall', [(0, '0a7a78'), (0.4, '1cc0b0'), (0.75, '78f0dc'), (1, 'b4fff2')], 1.2, kante=('f0fffc', 0.95), fuge=('043c40', 0.5), glut=('0a7068', '48e8d0'), **kr); stoff('amethyst', [(0, '4a1c98'), (0.4, '8a44e0'), (0.75, 'c08cff'), (1, 'dcb8ff')], 1.2, kante=('fbf0ff', 0.95), fuge=('1c0848', 0.5), glut=('38128a', '9a58f0'), **kr)
stoff('glut', [(0, 'ff5a10'), (0.5, 'ffa030'), (1, 'fff0a0')], 1.1, stueck=0.1, kante=('fff8c0', 0.6), fuge=('a02000', 0.5), glut=('ff4a08', 'ffc850'), relief=0.5, tiefe=0.06); stoff('lampe', [(0, 'ffb850'), (1, 'fff0b8')], 2.0, glut=('ff9830', 'ffe098'), fuge=('301808', 0.4)); stoff('auge', [(0, '80fff0'), (1, 'ffffff')], 1.0, glut=('60f8e0', 'd8fff8'))
stoff('kohle', [(0, '14120f'), (0.5, '2c2826'), (1, '4c4642')], 3.0, stueck=0.2, kante=('ffb060', 0.4), fuge=('000000', 0.8), ader=('ff9a3c', 0.05, 0.9, 1.6, 'ff7a20')); stoff('fels', [(0, '3a322c'), (0.4, '5c5048'), (0.8, '807468'), (1, 'a89c8c')], 1.0, stueck=0.2, kante=('d8d0c0', 0.5), fuge=('0c0a08', 0.85), relief=0.8, tiefe=0.09); stoff('gold', [(0, 'a86a14'), (0.5, 'e8b038'), (1, 'ffe888')], 1.8, stueck=0.2, kante=('fffbd0', 0.9), fuge=('3a1c04', 0.7), glanz=('fff4b0', 0.7, '70440c'), glut=('140a00', '281600'))

# ---- Bauglieder
BREIT = 7.84; HOCH = 6.62; RB = 19.7; HW = pi / 16; EC = RB / math.cos(HW)
def eck(w, unten, kaempfer, oben, f): return [(-w, unten), (-w, kaempfer), (-w + f, oben), (w - f, oben), (w, kaempfer), (w, unten)]   # zwergischer Bogen: gerade mit abgeschrägten Schultern
def niete(a, P, r=0.055): [a.kristall(r, r * 0.8, 'messing', T(x, y, z, 0, pi / 2), 6, spitze=0.5, fuss=1.0) for x, y, z in P]
def sockel(a, l=-BREIT / 2, r=BREIT / 2, ganz=True):
    b, m = r - l, (l + r) / 2; a.quader((b, 1.15, 0.36), 'basalt', T(m, -0.575, -0.06), fase=0.08); a.quader((b, 0.92, 0.70), 'band', T(m, -0.46, 0.28), fase=0.03, grav=dict(b=BREIT, h=0.60, z=0.05)); a.quader((b, 1.02, 0.16), 'messing', T(m, -0.51, 0.96), fase=0.05); a.quader((b, 0.86, 0.12), 'granit', T(m, -0.43, 1.10), fase=0.04)
def krone(a):   # Kragsteine und Gesims: darauf steht die Kuppel
    for i in range(9): x = -BREIT / 2 + BREIT * (i + 0.5) / 9; a.quader((0.36, 0.72, 0.42), 'granit', T(x, -0.42, HOCH - 0.46), fase=0.06, keil=(1.0, 1.0)); a.quader((0.22, 0.12, 0.22), 'messing', T(x, -0.80, HOCH - 0.36), fase=0.04)
    a.quader((BREIT, 0.95, 0.22), 'basalt', T(0, -0.475, HOCH - 0.06), fase=0.05); a.quader((BREIT, 0.90, 0.36), 'zick', T(0, -0.45, HOCH + 0.16), fase=0.02, grav=dict(b=BREIT, h=0.34, z=0.01)); a.quader((BREIT, 1.12, 0.14), 'messing', T(0, -0.56, HOCH + 0.52), fase=0.05); a.quader((BREIT, 0.98, 0.16), 'granit', T(0, -0.49, HOCH + 0.64), fase=0.05)
def kristalle(a, l, mat='kristall'):
    for x, y, z, r, h, rx, ry in l: a.kristall(r, h, mat, T(x, y, z, a.r.random() * 6, rx, ry), 6, spitze=0.3)
def rahmen(a, bo, y=-0.42, breit=0.34, vor=0.24, mat='basalt', gold=True):   # kräftiger Rahmen um eine Öffnung
    a.leiste(bo, [(0.0, y + 0.35), (0.0, y - vor), (0.06, y - vor - 0.06), (breit - 0.06, y - vor - 0.06), (breit, y - vor), (breit, y + 0.1)], mat, glatt=False)
    if gold: a.leiste([(x, z) for x, z in bo], [(-0.02, y + 0.30), (-0.02, y - vor - 0.03), (0.09, y - vor - 0.11), (0.11, y - vor)], 'messing', glatt=False); a.leiste([(x, z) for x, z in bo], [(breit - 0.10, y - vor), (breit - 0.07, y - vor - 0.11), (breit + 0.03, y - vor - 0.03), (breit + 0.03, y + 0.1)], 'messing', glatt=False)
def laterne(a, x, y, z, s=1.0, mat='lampe'):   # sechseckiger Käfig aus Messing mit leuchtendem Kern
    L = T(x, y, z, 0, 0, 0, s); a.dreh([(0.20, 0.0), (0.23, 0.04), (0.20, 0.08)], 'messing', 6, L); a.dreh([(0.0, -0.12), (0.12, -0.02), (0.18, 0.02)], 'messing', 6, L); a.kristall(0.14, 0.52, mat, L @ T(0, 0, 0.06), 6, spitze=0.25, fuss=1.0); a.dreh([(0.22, 0.52), (0.25, 0.56), (0.10, 0.74), (0.0, 0.80)], 'messing', 6, L)
    [a.quader((0.03, 0.03, 0.48), 'messing', L @ T(math.cos(w) * 0.19, math.sin(w) * 0.19, 0.06), fase=0) for w in (tau * i / 6 for i in range(6))]
def zahnrad(a, x, y, z, r, n, mat='messing', dick=0.16): L = T(x, y, z, 0, pi / 2); a.dreh([(r, 0), (r, dick), (r * 0.72, dick + 0.02)], mat, n * 2, L, kante=lambda i: 1.0 if (i // 1) % 2 else 0.84); a.dreh([(r * 0.62, dick + 0.02), (r * 0.62, dick + 0.10), (r * 0.30, dick + 0.12), (r * 0.26, dick + 0.24), (0, dick + 0.24)], 'patina', 12, L)

# ---- Pfeiler auf den Ecken des Kreises
a = Bau('AR3_Pfeiler', 3, dichte=1.15, rueck=0.3)
a.quader((1.75, 1.55, 0.44), 'basalt', T(0, -0.77, -0.08), fase=0.10); a.quader((1.46, 1.32, 0.78), 'granit', T(0, -0.66, 0.34), fase=0.12); a.quader((1.58, 1.42, 0.16), 'messing', T(0, -0.71, 1.08), fase=0.05); a.quader((1.12, 1.10, 3.9), 'granit', T(0, -0.55, 1.22), fase=0.16)
a.quader((0.52, 0.16, 3.0), 'rune', T(0, -1.08, 1.66), fase=0.04, grav=dict(b=0.52, h=2.9, z=0.05)); [a.quader((0.10, 0.20, 3.2), 'messing', T(sx * 0.33, -1.07, 1.56), fase=0.03) for sx in (-1, 1)]; [a.quader((1.24, 1.20, 0.20), 'messing', T(0, -0.60, z), fase=0.05) for z in (1.32, 4.86)]; niete(a, [(sx * x, -1.20, z + 0.10) for z in (1.32, 4.86) for sx in (-1, 1) for x in (0.2, 0.46)])
for i, (b_, t, z) in enumerate(((1.24, 1.16, 5.06), (1.42, 1.36, 5.42), (1.62, 1.58, 5.78))): a.quader((b_, t, 0.40), 'granit' if i != 1 else 'basalt', T(0, -t / 2, z), fase=0.09)
a.quader((1.78, 1.76, 0.16), 'messing', T(0, -0.88, 6.18), fase=0.05); a.quader((1.60, 1.60, 0.62), 'basalt', T(0, -0.80, 6.32), fase=0.10); a.scheibe([(-0.42, 6.36), (0.42, 6.36), (0.42, 6.90), (-0.42, 6.90)], -1.605, 'wappen_t'); a.quader((1.74, 1.70, 0.22), 'granit', T(0, -0.85, 6.92), fase=0.06)
a.rohr(kurve([(0, -1.18, 4.98), (0, -1.72, 5.02), (0, -1.86, 4.80)], 4), 0.05, 'messing', 6); laterne(a, 0, -1.86, 3.94, 1.15)
# Rippe der Kuppel: vom Pfeiler bis zum Scheitelring
PH = [0.0, 0.20, 0.40, 0.58, 0.76, 0.92, 1.07, 1.22, 1.377]; kup = lambda p: (19.25 * math.cos(p), 7.12 + 5.3 * math.sin(p))
a = Bau('AR3_Rippe', 5, dichte=0.8, vorn=1); Q = [(EC - kup(p)[0] / math.cos(HW), kup(p)[1]) for p in PH]; LR = T(0, 0, 0, -pi / 2)
a.leiste(Q, [(0.12, -0.34), (-0.40, -0.34), (-0.52, -0.22), (-0.52, 0.22), (-0.40, 0.34), (0.12, 0.34)], 'granit', lage=LR, glatt=False); a.leiste(Q, [(-0.50, -0.13), (-0.64, -0.10), (-0.64, 0.10), (-0.50, 0.13)], 'messing', lage=LR, glatt=False)
for i in (1, 3, 5): p = (PH[i] + PH[i + 1]) / 2; r, z = kup(p); n = V((0, -math.cos(p) / 19.25, 0)) ; w = math.atan2(math.cos(p) / 19.25, math.sin(p) / 5.3); L = T(0, -(EC - r / math.cos(HW)), z) @ M.Rotation(pi - w, 4, 'X'); a.dreh([(0.34, 0.50), (0.34, 0.68), (0.24, 0.74)], 'messing', 8, L); a.kristall(0.19, 0.72, 'kristall', L @ T(0, 0, 0.60), 6, spitze=0.6)

# Kuppelstück zwischen zwei Rippen: Kassetten mit Goldstern
a = Bau('AR3_Kuppel', 7, dichte=0.62, vorn=1); KA = [0.0, 0.40, 0.70, 0.94, 1.14, 1.285, 1.377]
def kugelpunkt(u, p, auf=0.0): r, z = kup(p); h = r * math.tan(HW); nx = V((0, math.cos(p) / 19.25, math.sin(p) / 5.3)).normalized(); return V((u * h, -(RB - r), z)) + nx * auf   # u −1..1 quer; auf: nach außen versetzt
def flaeche(a, P, mat, uv=None, zu=None):
    b = bmesh.new(); l = b.loops.layers.uv.new('G'); f = b.faces.new([b.verts.new(p) for p in P])
    for k, q in enumerate(f.loops): q[l].uv = uv[k] if uv else (-1, -1)
    f.normal_update()
    if f.normal.dot(V((0, -RB, 4.0)) - f.calc_center_median()) < 0: f.normal_flip()   # Schauseite nach innen
    return a.nimm(b, mat, None, zu, glatt=False)
for j, (p0, p1) in enumerate(zip(KA, KA[1:])):
    def ecken(e, auf): d = e * (p1 - p0); f = 1 - 2 * e; return [kugelpunkt(-f, p0 + d, auf), kugelpunkt(f, p0 + d, auf), kugelpunkt(f, p1 - d, auf), kugelpunkt(-f, p1 - d, auf)]
    z = a.r.random(); E0, E1, E2, E3, E4 = ecken(0, 0), ecken(0.13, 0), ecken(0.13, 0.34), ecken(0.20, 0.34), ecken(0.20, 0.60)
    for A_, B_, mat in ((E0, E1, 'granit'), (E1, E2, 'basalt'), (E2, E3, 'messing'), (E3, E4, 'basalt')): [flaeche(a, [A_[(k + 1) % 4], A_[k], B_[k], B_[(k + 1) % 4]], mat, zu=z) for k in range(4)]
    b0, h_ = (E4[1] - E4[0]).length, (E4[3] - E4[0]).length; s = min(b0, h_ * 1.0); ux, uy = b0 / s / 2, h_ / s / 2; ub = (E4[2] - E4[3]).length / s / 2; flaeche(a, [E4[1], E4[0], E4[3], E4[2]], 'himmel', [(0.5 + ux, 0.5 - uy), (0.5 - ux, 0.5 - uy), (0.5 - ub, 0.5 + uy), (0.5 + ub, 0.5 + uy)], zu=z)
    if j < 5: c = (E4[0] + E4[1] + E4[2] + E4[3]) / 4; pm = (p0 + p1) / 2; w = math.atan2(math.cos(pm) / 19.25, math.sin(pm) / 5.3); L = M.Translation(c) @ M.Rotation(pi - w, 4, 'X'); a.dreh([(0.26, 0.0), (0.24, 0.12), (0.16, 0.18)], 'messing', 8, L); a.kristall(0.15, 0.46, 'kristall', L @ T(0, 0, 0.10), 6, spitze=0.7)

# Scheitel: Goldring, Laterne mit Sternen, Kronleuchter mit dem Herzkristall
a = Bau('AR3_Krone', 9, dichte=0.9, winkel=35); a.dreh([(4.55, 12.75), (4.5, 12.05), (4.25, 11.86), (3.9, 11.86), (3.72, 12.0), (3.66, 12.7)], 'granit', 32); a.dreh([(4.32, 11.87), (4.22, 11.78), (3.92, 11.78), (3.84, 11.87)], 'messing', 32); a.dreh([(3.7, 12.6), (3.5, 13.5), (2.6, 14.4), (1.2, 14.9), (0, 15.0)], 'himmel', 24, innen=True)
for i in range(16): w = tau * (i + 0.5) / 16; a.lage = T(math.cos(w) * 3.70, math.sin(w) * 3.70, 12.06, w - pi / 2); a.quader((0.9, 0.10, 0.5), 'rune_a' if i % 2 else 'basalt', None, fase=0.02, grav=dict(b=0.9, h=3.0, z=-0.9)); a.lage = M.Identity(4)
KZ = 9.6; a.rohr([(0, 0, 15.0), (0, 0, KZ + 1.9)], 0.09, 'messing', 6, spitz=False); [a.dreh([(0.13, z), (0.22, z + 0.10), (0.13, z + 0.20)], 'messing', 8) for z in (14.2, 13.2, 12.2, KZ + 1.9)]
a.dreh([(2.72, KZ - 0.05), (2.94, KZ - 0.02), (2.98, KZ + 0.16), (2.90, KZ + 0.34), (2.70, KZ + 0.30), (2.66, KZ + 0.12), (2.72, KZ - 0.05)], 'messing', 32); a.dreh([(1.40, KZ + 1.02), (1.56, KZ + 1.04), (1.58, KZ + 1.26), (1.42, KZ + 1.28), (1.40, KZ + 1.02)], 'messing', 20)
for i in range(8):
    w = tau * i / 8; c, s = math.cos(w), math.sin(w); a.rohr([(c * 2.82, s * 2.82, KZ + 0.3), (c * 1.50, s * 1.50, KZ + 1.15), (c * 0.12, s * 0.12, KZ + 2.1)], 0.045, 'messing', 5); laterne(a, c * 2.84, s * 2.84, KZ + 0.42, 1.0); a.kristall(0.15, 0.85, 'kristall', T(c * 2.84, s * 2.84, KZ - 0.04, 0, pi), 6, spitze=0.65)
    w += tau / 16; c, s = math.cos(w), math.sin(w); a.quader((0.5, 0.07, 0.42), 'basalt', T(c * 2.98, s * 2.98, KZ - 0.06, w + pi / 2), fase=0.03); a.kristall(0.10, 0.5, 'amethyst', T(c * 1.5, s * 1.5, KZ + 1.05, 0, pi), 6, spitze=0.65)
a.kristall(0.62, 1.9, 'kristall', T(0, 0, KZ + 0.15), 7, spitze=0.55, fuss=0.95); a.kristall(0.60, 2.3, 'kristall', T(0, 0, KZ + 0.17, 0, pi), 7, spitze=0.72, fuss=0.98); a.dreh([(0.60, KZ + 0.02), (0.72, KZ + 0.10), (0.72, KZ + 0.24), (0.60, KZ + 0.32)], 'messing', 14)
for i in range(7): w = tau * i / 7 + 0.3; c, s = math.cos(w), math.sin(w); l = 1.15 if i % 2 else 0.8; a.kristall(0.24, l, 'kristall' if i % 3 else 'amethyst', T(c * 0.62, s * 0.62, KZ + 0.2, 0, -s * 0.6, c * 0.6), 6, spitze=0.5); a.kristall(0.20, l, 'kristall', T(c * 0.55, s * 0.55, KZ + 0.1, 0, pi + s * 0.55, -c * 0.55), 6, spitze=0.6)

# ---- Zwergenkönig, 5,5 m hoch, auf seinen Kriegshammer gestützt
def koenig(a, L, s=1.0, saat=0):
    a.lage = L @ M.Scale(s, 4); Q = lambda gr, mat, *l, **k: a.quader(gr, mat, T(*l), **{'fase': 0.07, **k})
    for sx in (-1, 1): Q((0.56, 0.95, 0.30), 'stahl', sx * 0.42, -0.14, 0.0, keil=(0.9, 0.85)); Q((0.50, 0.62, 0.62), 'stahl', sx * 0.42, 0.02, 0.26); Q((0.58, 0.70, 0.12), 'messing', sx * 0.42, 0.0, 0.78, fase=0.04)
    Q((1.50, 0.92, 1.05), 'patina', 0, 0.06, 0.80, keil=(0.92, 0.95), fase=0.12); Q((0.62, 0.12, 1.10), 'band', 0, -0.44, 0.72, grav=dict(b=3.0, h=0.4, z=0.35)); [Q((0.34, 0.10, 0.85), 'figur', sx * 0.54, -0.44, 0.88, 0, 0.0, fase=0.04) for sx in (-1, 1)]
    Q((1.52, 1.0, 0.24), 'messing', 0, 0.04, 1.78, fase=0.06); Q((0.46, 0.16, 0.38), 'messing', 0, -0.50, 1.71); a.kristall(0.13, 0.12, 'kristall', T(0, -0.58, 1.90, 0, pi / 2), 6, spitze=0.8)
    Q((1.62, 1.05, 1.05), 'figur', 0, 0.05, 1.98, keil=(1.10, 0.95), fase=0.16); Q((1.30, 0.22, 0.75), 'stahl', 0, -0.46, 2.12, 0, -0.05, fase=0.08)
    for sx in (-1, 1):
        for i, (b_, z) in enumerate(((0.95, 0.0), (0.80, 0.20), (0.60, 0.38))): Q((b_, 1.02 - 0.12 * i, 0.24), 'stahl' if i != 1 else 'messing', sx * (1.08 - 0.05 * i), 0.02, 2.72 + z, 0, 0, sx * 0.30, fase=0.08)
        a.kristall(0.13, 0.42, 'messing', T(sx * 1.10, 0.0, 3.26, 0, 0, sx * 0.35), 4, spitze=0.8); a.rohr(kurve([(sx * 1.14, 0, 2.70), (sx * 1.30, -0.16, 2.16), (sx * 0.96, -0.66, 1.92), (sx * 0.30, -0.98, 2.04)], 4), lauf([0.27, 0.26, 0.23, 0.19], 13), 'figur', 8); a.dreh([(0.29, -0.24), (0.34, -0.18), (0.31, 0.18), (0.26, 0.24)], 'messing', 8, T(sx * 0.80, -0.78, 1.95, sx * -0.3, 0, sx * 1.35)); Q((0.32, 0.36, 0.30), 'stahl', sx * 0.19, -1.0, 1.88, fase=0.08)
    # Kriegshammer: Kopf am Boden, mit Runen
    Q((1.35, 0.66, 0.66), 'stahl', 0, -1.02, 0.0, fase=0.12); [Q((0.16, 0.76, 0.76), 'messing', sx * 0.40, -1.02, -0.05, fase=0.05) for sx in (-1, 1)]; Q((0.52, 0.06, 0.50), 'wappen_t', 0, -1.36, 0.08, fase=0.01, grav=dict(b=0.52, h=0.5, z=0)); a.rohr([(0, -1.02, 0.6), (0, -1.02, 2.40)], 0.09, 'basalt', 8, spitz=False); [a.dreh([(0.09, z), (0.14, z + 0.05), (0.09, z + 0.10)], 'messing', 8, T(0, -1.02, 0)) for z in (0.68, 1.2, 1.62)]; a.kristall(0.18, 0.44, 'kristall', T(0, -1.02, 2.30), 6, spitze=0.5)
    # Kopf, Bart, Krone
    Q((0.74, 0.74, 0.74), 'figur', 0, -0.06, 3.02, fase=0.14); Q((0.70, 0.20, 0.13), 'bart', 0, -0.44, 3.46, 0, 0.25, fase=0.05); a.kristall(0.13, 0.34, 'figur', T(0, -0.42, 3.20, 0, 0.35), 5, spitze=0.8); [Q((0.17, 0.08, 0.075), 'auge', sx * 0.19, -0.43, 3.385, 0, 0, sx * -0.12, fase=0.02) for sx in (-1, 1)]
    for i in range(9): t = i / 8 * 2 - 1; l = 1.75 - 0.75 * abs(t) ** 1.4; a.rohr(kurve([(t * 0.40, -0.36, 3.20), (t * 0.46, -0.62, 2.92), (t * 0.38, -0.72, 3.0 - l * 0.55), (t * 0.24, -0.66, 3.06 - l)], 3), lauf([0.10, 0.15, 0.14, 0.05], 10), 'bart', 6)
    for sx in (-1, 1): a.rohr(kurve([(sx * 0.05, -0.50, 3.20), (sx * 0.34, -0.60, 3.10), (sx * 0.58, -0.56, 2.80), (sx * 0.62, -0.58, 2.42)], 4), lauf([0.09, 0.12, 0.10, 0.07], 13), 'bart', 7); a.dreh([(0.10, -0.09), (0.13, 0), (0.10, 0.09)], 'messing', 8, T(sx * 0.62, -0.58, 2.48)); a.dreh([(0.13, -0.1), (0.17, 0), (0.13, 0.1)], 'messing', 8, T(sx * 0.16, -0.70, 1.92 + 0.05))
    a.dreh([(0.50, 3.52), (0.55, 3.58), (0.55, 3.78), (0.50, 3.84), (0.44, 3.98), (0.22, 4.16), (0, 4.20)], 'messing', 8, T(0, -0.05, 0, pi / 8)); [a.quader((0.17, 0.11, 0.42 if i % 2 == 0 else 0.28), 'messing', T(math.cos(w) * 0.50, -0.05 + math.sin(w) * 0.50, 3.76, w + pi / 2), fase=0.03, keil=(0.35, 0.8)) for i, w in enumerate(tau * k / 8 - pi / 2 for k in range(8))]; a.kristall(0.10, 0.10, 'kristall', T(0, -0.56, 3.68, 0, pi / 2), 6, spitze=0.8)
    [a.rohr(kurve([(sx * 0.46, -0.05, 3.62), (sx * 0.82, -0.08, 3.66), (sx * 1.02, -0.18, 3.92), (sx * 0.98, -0.30, 4.26)], 4), lauf([0.13, 0.12, 0.09, 0.02], 13), 'bart', 7) for sx in (-1, 1)]; a.quader((1.9, 0.12, 2.75), 'patina', T(0, 0.62, 0.15, 0, -0.03), fase=0.04, keil=(0.72, 1)); a.lage = M.Identity(4)
a = Bau('AR3_Koenig', 13, rueck=0.3); sockel(a); w = 2.05; a.wandloch(eck(w + 0.30, 1.0, 4.9, 6.12, 0.95), -BREIT / 2, BREIT / 2, 1.0, HOCH + 0.02, -0.42, 'wand'); a.scheibe(eck(w, 1.0, 4.8, 5.9, 0.9), 0.0, 'nische'); a.leiste(eck(w, 1.0, 4.8, 5.9, 0.9), [(0.0, 0.02), (0.0, -0.42), (0.02, -0.42), (0.02, 0.02)], 'basalt', glatt=False); rahmen(a, eck(w, 1.0, 4.8, 5.9, 0.9))
for i in range(5): t = i / 4 * 2 - 1; a.quader((0.10, 0.06, 3.3 - 0.6 * abs(t)), 'messing', T(t * 1.55, -0.03, 1.6), fase=0.02)
a.quader((2.9, 1.75, 0.34), 'basalt', T(0, -0.86, 0.98), fase=0.10); a.quader((2.5, 1.55, 0.30), 'zick', T(0, -0.80, 1.30), fase=0.05, grav=dict(b=4.2, h=0.28, z=0.01)); koenig(a, T(0, -0.62, 1.58), 1.02)
for sx in (-1, 1): a.quader((0.60, 0.22, 3.5), 'basalt', T(sx * 3.12, -0.50, 1.55), fase=0.06); a.quader((0.40, 0.12, 2.9), 'rune_a', T(sx * 3.12, -0.60, 1.85), fase=0.03, grav=dict(b=0.42, h=2.8, z=0.05)); a.quader((0.84, 0.5, 0.26), 'messing', T(sx * 3.12, -0.60, 1.24), fase=0.06); a.quader((0.84, 0.5, 0.26), 'messing', T(sx * 3.12, -0.60, 5.05), fase=0.06); kristalle(a, [(sx * 3.12, -0.62, 5.28, 0.14, 0.66, 0, 0), (sx * 2.94, -0.60, 5.28, 0.09, 0.4, 0, -0.35), (sx * 3.30, -0.60, 5.28, 0.09, 0.4, 0, 0.35)])
krone(a)

# ---- Schmelzofen: Zwergengesicht, aus dessen Mund flüssiges Metall fließt
a = Bau('AR3_Ofen', 17, rueck=0.3); sockel(a); a.wandloch(eck(2.75, 1.0, 5.0, 6.15, 1.0), -BREIT / 2, BREIT / 2, 1.0, HOCH + 0.02, -0.42, 'wand'); a.scheibe(eck(2.5, 1.0, 4.9, 5.95, 0.95), -0.02, 'nische_r'); rahmen(a, eck(2.45, 1.0, 4.9, 5.95, 0.95))
F = lambda gr, mat, *l, **k: a.quader(gr, mat, T(*l), **{'fase': 0.09, **k})
F((3.5, 0.7, 3.2), 'basalt', 0, -0.35, 2.35, keil=(0.82, 1), fase=0.20); a.scheibe(eck(1.22, 1.05, 1.95, 2.72, 0.55), -0.76, 'glut'); a.leiste(eck(1.12, 1.05, 1.95, 2.62, 0.50), [(0.0, -0.6), (0.0, -1.08), (0.16, -1.16), (0.32, -1.02), (0.32, -0.6)], 'messing', glatt=False)
[F((0.13, 0.12, 0.44), 'stahl', x, -0.98, 2.16, 0, 0, 0, keil=(1.5, 1), fase=0.03) for x in (-0.66, -0.33, 0, 0.33, 0.66)]
F((0.62, 0.62, 1.35), 'granit', 0, -0.92, 2.98, keil=(0.55, 0.45), fase=0.12); [F((0.36, 0.34, 0.30), 'granit', sx * 0.38, -0.86, 2.98, fase=0.09) for sx in (-1, 1)]
for sx in (-1, 1):
    F((1.35, 0.60, 0.42), 'granit', sx * 0.86, -0.80, 4.28, 0, 0.12, sx * -0.24, fase=0.12); F((0.66, 0.22, 0.26), 'glut', sx * 0.82, -0.70, 3.92, 0, 0, sx * -0.12, fase=0.04); F((0.86, 0.46, 0.46), 'granit', sx * 1.10, -0.72, 3.30, 0, 0.0, sx * 0.25, fase=0.13); a.rohr(kurve([(sx * 1.75, -0.30, 4.6), (sx * 2.18, -0.62, 4.85), (sx * 2.40, -0.85, 5.35), (sx * 2.18, -1.0, 5.9)], 5), lauf([0.34, 0.30, 0.20, 0.03], 16), 'bart', 8)
    for i in range(6): w = 0.15 + i * 0.27; r = 1.62; a.quader((0.40, 0.34 - 0.03 * i, 1.30 - 0.10 * i), 'bart', T(sx * (1.18 + 0.20 * i) if i < 3 else sx * (1.62 + 0.04 * i), -0.70 + 0.05 * i, 2.75 + 0.18 * i - (0.0 if i < 3 else 0.15), 0, pi, sx * -(0.10 + 0.13 * i)), fase=0.07, keil=(0.35, 0.6))
    a.rohr([(sx * 3.12, -0.62, 1.2), (sx * 3.12, -0.62, 5.7)], 0.27, 'patina', 12, spitz=False); [a.dreh([(0.29, z), (0.36, z + 0.05), (0.36, z + 0.17), (0.29, z + 0.22)], 'messing', 12, T(sx * 3.12, -0.62, 0)) for z in (1.2, 2.45, 3.7, 4.95)]; a.quader((0.16, 0.10, 0.80), 'glut', T(sx * 3.12, -0.86, 1.66), fase=0.02); a.quader((0.16, 0.10, 0.80), 'glut', T(sx * 3.12, -0.86, 2.88), fase=0.02)
F((2.1, 0.46, 0.34), 'messing', 0, -0.62, 4.78, fase=0.09); [a.quader((0.34, 0.34, 0.75 if i == 2 else 0.5), 'messing', T((i - 2) * 0.46, -0.62, 5.04), fase=0.05, keil=(0.3, 0.6)) for i in range(5)]; a.kristall(0.20, 0.16, 'glut', T(0, -0.84, 4.95, 0, pi / 2), 6, spitze=0.8)
# Gussstrahl und Trog
a.rohr(kurve([(0, -0.80, 1.22), (0, -1.12, 1.20), (0, -1.34, 0.98), (0, -1.40, 0.45)], 4), lauf([0.44, 0.40, 0.30, 0.34], 13), 'glut', 9, flach=0.45); a.quader((1.1, 0.62, 0.16), 'messing', T(0, -1.0, 1.02), fase=0.05)
a.dreh([(1.85, -0.1), (1.85, 0.34), (1.95, 0.44), (1.95, 0.56), (1.66, 0.58), (1.60, 0.42), (0, 0.42)], 'basalt', 10, T(0, -0.55, 0), bogen=(pi, tau), streck=0.72); a.dreh([(1.90, 0.42), (1.99, 0.48), (1.90, 0.54)], 'messing', 10, T(0, -0.55, 0), bogen=(pi, tau), streck=0.72); a.dreh([(1.64, 0.46), (0.9, 0.49), (0, 0.50)], 'glut', 14, T(0, -0.55, 0), bogen=(pi, tau), streck=0.70)
krone(a)

# ---- Kristallader: aufgebrochene Mauer, dahinter eine riesige Druse
a = Bau('AR3_Ader', 21, rueck=0.3); sockel(a); r = a.r; O = [(-2.7, 1.2), (-2.75, 2.2), (-2.45, 3.1), (-2.55, 3.9), (-2.0, 4.6), (-1.75, 5.2), (-1.0, 5.45), (-0.4, 5.95), (0.35, 5.70), (1.0, 5.80), (1.55, 5.15), (2.1, 4.85), (2.3, 4.0), (2.7, 3.3), (2.62, 2.2), (2.8, 1.2)]
OM = []; [OM.append((x if not OM else max(x, OM[-1][0]), z)) for x, z in O]; a.wandloch(OM, -BREIT / 2, BREIT / 2, 1.0, HOCH + 0.02, -0.42, 'wand'); a.scheibe(O, -0.02, 'nische'); a.leiste(OM, [(0.0, 0.0), (0.0, -0.42), (0.03, -0.42), (0.03, 0.0)], 'fels', glatt=False)
for i in range(26): t = i / 26 * (len(O) - 1); k = int(t); f = t - k; x, z = O[k][0] * (1 - f) + O[k + 1][0] * f, O[k][1] * (1 - f) + O[k + 1][1] * f; g = r.uniform(0.45, 0.85); (a.fels((g, g * 0.8, g * 0.85), 'fels', T(x, -0.42, z - g * 0.3, r.random() * 6), rau=0.2, fein=1) if i % 3 else a.quader((g * 1.1, 0.42, g * 0.6), 'granit', T(x, -0.44, z - 0.2, 0, 0, r.uniform(-0.35, 0.35)), fase=0.06))
for k in range(30):   # Druse: Kristalle wachsen vom Rand und vom Grund zur Mitte hin nach vorn
    w = r.uniform(-0.15, pi + 0.15); d = r.uniform(0.55, 1.0); x, z = math.cos(w) * 2.2 * d, 2.2 + math.sin(w) * 2.9 * d; l = r.uniform(0.7, 1.5); b_ = r.uniform(0.13, 0.27); ri = V((-math.cos(w) * 0.75, -1.05, -math.sin(w) * 0.65)); q = ri.to_track_quat('Z', 'Y').to_matrix().to_4x4(); a.kristall(b_, l, 'amethyst' if r.random() < 0.38 else 'kristall', M.Translation((x, 0.05, z)) @ q, 6, spitze=0.35)
kristalle(a, [(0, -0.35, 1.0, 0.52, 3.6, 0.16, 0.05), (-0.85, -0.40, 1.0, 0.38, 2.6, 0.2, -0.22), (0.80, -0.42, 1.0, 0.40, 2.9, 0.2, 0.20), (-1.6, -0.45, 1.0, 0.28, 1.7, 0.25, -0.38), (1.55, -0.45, 1.0, 0.27, 1.6, 0.28, 0.42), (0.35, -0.75, 1.0, 0.24, 1.5, 0.42, 0.1), (-1.2, -0.72, 1.0, 0.18, 1.0, 0.5, -0.2)]); kristalle(a, [(-0.40, -0.70, 1.0, 0.28, 1.9, 0.35, -0.08), (1.15, -0.70, 1.0, 0.22, 1.3, 0.42, 0.3), (-2.1, -0.55, 1.0, 0.2, 1.1, 0.3, -0.5)], 'amethyst')
for x, y, z, r_, h, rx, ry in ((-2.7, -1.0, -0.05, 0.26, 1.5, 0.15, -0.2), (-3.1, -0.95, -0.05, 0.18, 1.0, 0.2, -0.45), (-2.35, -1.2, -0.05, 0.15, 0.7, 0.4, 0.1), (2.6, -1.0, -0.05, 0.24, 1.3, 0.2, 0.2), (3.0, -1.0, -0.05, 0.16, 0.8, 0.25, 0.5)): a.kristall(r_, h, 'kristall', T(x, y, z, r.random() * 6, rx, ry), 6)
[a.fels((g, g * 0.8, g * 0.6), 'fels', T(x, y, 0.0, r.random() * 6), rau=0.2, fein=1) for x, y, g in ((-1.6, -1.25, 0.6), (0.9, -1.35, 0.8), (1.7, -1.2, 0.5), (-0.4, -1.3, 0.45))]
krone(a)

# ---- Tor im Süden: offener Durchgang in den Stollen, darüber gekreuzte Hämmer
def torwand(a, w, zk, zo, f, tief):   # Öffnung bis zum Boden
    bo = eck(w, -0.05, zk, zo, f); a.wandloch(eck(w + 0.30, -0.05, zk + 0.12, zo + 0.26, f + 0.05), -BREIT / 2, BREIT / 2, -0.05, HOCH + 0.02, -0.42, 'wand'); a.leiste(bo, [(0.0, -0.45), (0.32, -0.45), (0.32, tief), (0.0, tief)], 'basalt', glatt=False); rahmen(a, bo, breit=0.44, vor=0.34)
    for sx in (-1, 1): l = sorted((sx * (w + 0.52), sx * BREIT / 2)); sockel(a, *l)
    return bo
a = Bau('AR3_Tor', 25); bo = torwand(a, 2.02, 2.75, 3.62, 0.75, 2.6)
# Schauseite zum Stollen: Rahmen im Fels mit Messingkanten, Runensteinen und Schlussstein
a.leiste(bo, [(0.0, 2.2), (0.95, 2.2), (0.95, 2.55), (0.80, 2.70), (0.12, 2.70), (0.0, 2.58)], 'basalt', glatt=False); a.leiste(bo, [(-0.03, 2.3), (-0.03, 2.66), (0.10, 2.80), (0.20, 2.72), (0.20, 2.5)], 'messing', glatt=False); a.leiste(bo, [(0.62, 2.5), (0.62, 2.74), (0.70, 2.80), (0.78, 2.74), (0.78, 2.5)], 'messing', glatt=False)
for sx in (-1, 1): a.quader((0.36, 0.12, 2.2), 'rune', T(sx * 2.43, 2.74, 0.45, pi), fase=0.03, grav=dict(b=0.36, h=2.1, z=0.05)); laterne(a, sx * 1.78, 2.98, 2.62, 0.75)
a.quader((0.9, 0.34, 0.80), 'granit', T(0, 2.66, 3.44, pi), fase=0.08, keil=(1.2, 1));
a.wandloch(eck(2.86, -0.05, 3.10, 4.45, 1.15), -4.7, 4.7, -0.05, 5.8, -2.32, 'wand', T(0, 0, 0, pi))   # Mauer im Vorhof, reicht bis in den Fels
for sx in (-1, 1): a.quader((0.62, 0.26, 3.1), 'basalt', T(sx * 3.22, -0.52, 1.3), fase=0.06); a.quader((0.42, 0.12, 2.8), 'rune', T(sx * 3.22, -0.64, 1.45), fase=0.03, grav=dict(b=0.42, h=2.7, z=0.05)); a.quader((0.86, 0.5, 0.24), 'messing', T(sx * 3.22, -0.60, 4.4), fase=0.06)
a.quader((5.6, 0.62, 0.52), 'granit', T(0, -0.62, 4.02), fase=0.10); a.quader((5.2, 0.12, 0.34), 'band', T(0, -0.95, 4.11), fase=0.02, grav=dict(b=6.6, h=0.32, z=0.01)); a.quader((5.8, 0.72, 0.12), 'messing', T(0, -0.64, 4.54), fase=0.04)
a.dreh([(1.12, 0), (1.12, 0.22), (1.02, 0.30), (0.96, 0.24)], 'messing', 8, T(0, -0.40, 5.45, 0, pi / 2) @ T(0, 0, 0, pi / 8)); a.scheibe([(-0.92, 4.53), (0.92, 4.53), (0.92, 6.37), (-0.92, 6.37)], -0.60, 'wappen'); a.lage = M.Identity(4)
for sx in (-1, 1): a.quader((0.5, 0.44, 0.9), 'granit', T(sx * 1.75, -0.60, 4.64), fase=0.08); a.quader((0.36, 0.10, 0.22), 'auge', T(sx * 1.75, -0.83, 5.12), fase=0.02); a.quader((0.6, 0.5, 0.2), 'messing', T(sx * 1.75, -0.62, 5.48), fase=0.05); kristalle(a, [(sx * 2.7, -0.62, 4.62, 0.17, 1.0, 0.05, 0), (sx * 2.45, -0.62, 4.62, 0.11, 0.6, 0.05, sx * -0.35), (sx * 2.95, -0.62, 4.62, 0.11, 0.6, 0.05, sx * 0.35)])
krone(a)

# ---- Nordwand: gestaffelte Nische hinter dem Wüstentor, glüht rot
a = Bau('AR3_Nord', 27, rueck=0.4); w, zk, zo, f = 2.95, 4.2, 5.95, 1.35; bo = eck(w, -0.05, zk, zo, f); a.wandloch(eck(w + 0.28, -0.05, zk + 0.1, zo + 0.24, f + 0.05), -BREIT / 2, BREIT / 2, -0.05, HOCH + 0.02, -0.42, 'wand'); a.leiste(bo, [(0.0, -0.45), (0.28, -0.45), (0.28, 0.40), (0.0, 0.40)], 'basalt', glatt=False); rahmen(a, bo, breit=0.40, vor=0.34)
bi = eck(w - 0.42, -0.05, zk - 0.15, zo - 0.40, f - 0.1); a.wandloch(bi, -w - 0.1, w + 0.1, -0.05, zo + 0.15, 0.38, 'granit'); a.leiste(bi, [(0.0, 0.36), (0.0, 0.95), (0.03, 0.95), (0.03, 0.36)], 'basalt', glatt=False); a.leiste(bi, [(-0.02, 0.60), (-0.02, 0.30), (0.10, 0.26), (0.12, 0.40)], 'messing', glatt=False); a.scheibe(bi, 0.92, 'nische_r'); a.scheibe([(-1.5, 2.2), (1.5, 2.2), (1.5, 5.2), (-1.5, 5.2)], 0.88, 'wappen')
for sx in (-1, 1): sockel(a, *sorted((sx * (w + 0.42), sx * BREIT / 2))); a.quader((0.30, 0.12, 3.4), 'rune_a', T(sx * 3.60, -0.44, 1.5), fase=0.02, grav=dict(b=0.4, h=3.3, z=0.05))
krone(a)

# ---- Säule: Deckung im Kampf, trägt die Kuppel (Höhe 11,6)
a = Bau('AR3_Saeule', 31, dichte=1.1); Qd = lambda b_, z, h, mat, f=0.10, **k: a.quader((b_, b_, h), mat, T(0, 0, z), fase=f, **k)
Qd(2.70, -0.08, 0.40, 'basalt', 0.42); Qd(2.36, 0.30, 0.62, 'granit', 0.36); Qd(2.46, 0.90, 0.16, 'messing', 0.36); Qd(1.90, 1.04, 3.40, 'granit', 0.34); Qd(2.06, 4.40, 0.20, 'messing', 0.34); Qd(1.96, 4.58, 1.30, 'basalt', 0.32); Qd(2.06, 5.86, 0.20, 'messing', 0.34); Qd(1.80, 6.04, 2.40, 'granit', 0.32); Qd(1.96, 8.40, 0.18, 'messing', 0.34)
for i, (b_, z) in enumerate(((2.05, 8.56), (2.45, 8.98), (2.95, 9.44), (3.50, 9.94))): Qd(b_, z, 0.52, 'granit' if i % 2 == 0 else 'basalt', 0.22)
Qd(3.66, 10.44, 0.16, 'messing', 0.24); Qd(3.40, 10.58, 1.15, 'granit', 0.24)
for i in range(4):
    a.lage = T(0, 0, 0, i * pi / 2); a.quader((1.30, 0.08, 0.44), 'band', T(0, -1.18, 0.40), fase=0.02, grav=dict(b=2.6, h=0.42, z=0.01)); a.quader((0.66, 0.16, 2.95), 'rune', T(0, -0.95, 1.26), fase=0.04, grav=dict(b=0.62, h=2.85, z=0.05)); [a.quader((0.12, 0.20, 3.1), 'messing', T(sx * 0.42, -0.95, 1.18), fase=0.03) for sx in (-1, 1)]
    a.dreh([(0.56, 0), (0.56, 0.10), (0.46, 0.14)], 'messing', 8, T(0, -0.93, 5.23, 0, pi / 2) @ T(0, 0, 0, pi / 8)); a.scheibe([(-0.44, 4.79), (0.44, 4.79), (0.44, 5.67), (-0.44, 5.67)], -1.05, 'wappen'); a.quader((0.34, 0.10, 1.9), 'patina', T(0, -0.90, 6.26), fase=0.04); niete(a, [(sx * x, -1.03, z) for z in (4.50, 5.96) for sx in (-1, 1) for x in (0.18, 0.5)])
    a.rohr([(0, -1.30, 9.50), (0, -1.30, 8.72)], 0.03, 'messing', 5); laterne(a, 0, -1.30, 7.92, 1.1); a.lage = M.Identity(4)
for w, r_, h, n in ((0.6, 0.30, 2.0, 0.22), (1.1, 0.20, 1.3, 0.48), (0.2, 0.22, 1.45, 0.4), (3.7, 0.28, 1.7, 0.25), (4.2, 0.17, 1.0, 0.5), (3.3, 0.18, 1.05, 0.5)): a.kristall(r_, h, 'kristall', T(math.cos(w) * 1.42, math.sin(w) * 1.42, -0.05, 0, -math.sin(w) * n, math.cos(w) * n), 6)
for w in (0.65, 3.75): a.fels((1.1, 0.8, 0.5), 'fels', T(math.cos(w) * 1.55, math.sin(w) * 1.55, -0.08, w), rau=0.2, fein=1)

# ---- Kette vom Kapitell zum Kronleuchter (Länge 8,0, wird gestreckt)
a = Bau('AR3_Kette', 35, dichte=0.9, haengt=9.5); L_ = 8.0; ka = lambda x: 0.55 * ((x / (L_ / 2)) ** 2 - 1); n = 17
for i in range(n):
    x = L_ * ((i + 0.5) / n - 0.5); st_ = math.atan(0.55 * 2 * x / (L_ / 2) ** 2); a.lage = T(x, 0, ka(x), 0, (pi / 2 if i % 2 else 0), 0) if False else M.Translation((x, 0, ka(x))) @ M.Rotation(-st_, 4, 'Y') @ M.Rotation(pi / 2 if i % 2 else 0, 4, 'X')
    a.leiste([(math.cos(q) * 0.31 * (1.0 if abs(math.cos(q)) > 0.5 else 1.1), math.sin(q) * 0.17) for q in (tau * k / 8 + tau / 16 for k in range(8))][::-1], [(-0.045, -0.045), (0.045, -0.045), (0.045, 0.045), (-0.045, 0.045)], 'messing' if i % 4 == 0 else 'stahl', zu_=True); a.lage = M.Identity(4)

# ---- Feuerbecken, Amboss, Hort
a = Bau('AR3_Becken', 37, dichte=1.1); a.quader((1.35, 1.35, 0.26), 'basalt', T(0, 0, -0.06), fase=0.16); a.quader((0.86, 0.86, 0.62), 'granit', T(0, 0, 0.18), fase=0.18, keil=(0.72, 0.72)); a.quader((0.80, 0.80, 0.10), 'messing', T(0, 0, 0.78), fase=0.04); a.dreh([(0.44, 0.84), (0.86, 1.06), (1.06, 1.34), (1.10, 1.44), (1.02, 1.46), (0.90, 1.36), (0, 1.26)], 'messing', 8, T(0, 0, 0, pi / 8)); [a.quader((0.24, 0.10, 0.36), 'basalt', T(math.cos(w) * 0.98, math.sin(w) * 0.98, 1.05, w + pi / 2, 0.42), fase=0.03) for w in (tau * i / 8 for i in range(8))]
for i in range(8): w = a.r.random() * tau; d = a.r.random() * 0.5; a.fels((0.42, 0.36, 0.28), 'kohle', T(math.cos(w) * d, math.sin(w) * d, 1.26, w), rau=0.2, fein=1)
a = Bau('AR3_Amboss', 41, dichte=1.1); a.quader((1.25, 1.0, 0.62), 'granit', T(0, 0, -0.05), fase=0.14); a.quader((1.32, 1.06, 0.12), 'messing', T(0, 0, 0.36), fase=0.03); a.quader((0.72, 0.52, 0.22), 'stahl', T(0, 0, 0.56), fase=0.07); a.quader((0.46, 0.36, 0.26), 'stahl', T(0, 0, 0.76), fase=0.05); a.quader((1.15, 0.46, 0.28), 'stahl', T(-0.05, 0, 1.0), fase=0.06); a.kristall(0.20, 0.85, 'stahl', T(0.45, 0, 1.14, 0, 0, pi / 2), 8, spitze=0.85, fuss=1.0); a.quader((0.62, 0.16, 0.05), 'glut', T(-0.15, 0, 1.28, 0.2), fase=0.01)
a.lage = T(0.95, -0.55, 0.30, 0.6, 0, 0.35); a.rohr([(0, 0, -0.3), (0, 0, 0.95)], 0.045, 'basalt', 6, spitz=False); a.quader((0.56, 0.26, 0.28), 'stahl', T(0, 0, 0.90), fase=0.05); a.quader((0.12, 0.30, 0.32), 'messing', T(0, 0, 0.88), fase=0.03); a.lage = M.Identity(4)
for i in range(12): a.quader((0.36, 0.16, 0.12), 'gold', T(-1.15 + 0.20 * (i % 4) - 0.02 * (i // 4), -0.40 + 0.04 * (i % 2), 0.0 + 0.12 * (i // 4), pi / 2 + a.r.uniform(-0.12, 0.12)), fase=0.03, keil=(0.85, 0.7))

for b in BAUTEN: b.netz()
zaehle()
if WAS == 'schau':
    licht(2.4, ('c8c0b8', 0.9)); NUR = os.environ.get('NUR'); bogenfoto(f'{ZIEL}/a3_schau{os.environ.get("NR", "")}.jpg', NUR.split(',') if NUR else None, spalten=int(os.environ.get('SP', '3')), b=int(os.environ.get('B', '1500')), h=int(os.environ.get('H', '1000')))
else: K_ = int(os.environ.get('BILD', '4096')); B_ = backe('AR3', K_, rand=K_ // 512); ausgabe('AR3', B_, 'a3')   # PC 4096, Quest 2048 (ausgabe verkleinert)
