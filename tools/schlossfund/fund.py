# Bausatz „Fundstücke des Schlosses“ (FS_…): Harfe, Standuhr, Grammophon (hier), Teeservice, Aquarium, Alraunen, Schaukelstuhl, Blumenampel (fund2.py).
#   python3 fund.py schau|zahl|back   NUR=FS_Name,…   MOBIL=1 = Fassung für die Brille   ZIEL=Ordner
# Maße, Ursprung und Drehpunkte sind die der alten Stücke (assets/lebenswelt/w0.glb); im Spiel setzt v2/js/schlossfund.js sie zusammen und bewegt die Teile. Schauseite -y (im Spiel +z).
import sys, os; sys.path.insert(0, os.environ.get('GLUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'glutwerk'))
from glutstoffe import *
ANFANG = lambda n, saat, **k: Bau('FS_' + n, saat, **k)
_st0 = fein.stufe; fein.stufe = lambda pc=1.0, mobil=0.5: _st0(pc, min(1.0, mobil * 1.4)); _tq = tauQ; tauQ = lambda p, q: q + round((p - q) * .75) if Q and type(q) is int and type(p) is int and q > 1 else _tq(p, q)   # die Schlossräume haben auf der Brille viel Luft (höchstens 200k Dreiecke): feiner als in den Ebenen
RX = pi / 2; RUND = lambda x, z, y=0.0: T(x, y, z, 0, RX)   # Ebene x/y -> x/z, schaut nach vorn (-y)

import stoffe as _st
for f in ('eiche', 'eiche_q', 'schnitz', 'samt', 'papier'): getattr(_st, f)()

# ---- Bilder
def striche(x, y, S_, b): return np.max([glatt01((b - np.abs(np.hypot(x - x0 - (x1 - x0) * np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / max(1e-9, (x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1), y - y0 - (y1 - y0) * np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / max(1e-9, (x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)))) / (b * 0.5)) for x0, y0, x1, y1 in S_], axis=0)
def feld_(n): y, x = np.mgrid[0:n, 0:n]; return (x + 0.5) / n * 2 - 1, 1 - (y + 0.5) / n * 2
def leg_(F, m, c): m = np.clip(m, 0, 1)[..., None]; return F * (1 - m) + farb(c) * m
def sternform(x, y, r, n=5, w0=0.0, t=0.42): w = np.arctan2(x, y) + w0; k = np.abs(((w * n / tau) % 1) * 2 - 1); return glatt01((r * (t + (1 - t) * k ** 1.7) - np.hypot(x, y)) / (0.10 * r) + 0.5)
def zifferbild(n=1024):   # Emaille mit römischen Ziffern, Minutenring, Strahlenkranz
    x, y = feld_(n); r, w = np.hypot(x, y), np.arctan2(x, y); F = rampe_([(0, 'fffaec'), (0.7, 'fbeccb'), (1, 'd8b684')], np.clip(r ** 2.2 + 0.25 * (rausch2(n, n, 5, 5, 3) - 0.5), 0, 1)); F = leg_(F, glatt01((0.012 - np.abs(r - 0.95)) / 0.006), 'b07a20'); F = leg_(F, glatt01((0.006 - np.abs(r - 0.865)) / 0.004), '2a2450')
    m = np.abs(((w * 60 / tau + 0.5) % 1) - 0.5) * tau / 60 * r; f5 = np.abs(((w * 12 / tau + 0.5) % 1) - 0.5) * tau / 12 * r; F = leg_(F, glatt01((0.005 - m) / 0.004) * (r > 0.865) * (r < 0.915), '2a2450'); F = leg_(F, glatt01((0.013 - f5) / 0.005) * (r > 0.865) * (r < 0.930), '8c1c30')
    F = leg_(F, glatt01((0.02 + 0.10 * np.abs(((w * 24 / tau) % 1) * 2 - 1) - np.abs(r - 0.46) * 1.0) / 0.01) * (r > 0.42), 'e8b850'); F = leg_(F, glatt01((0.008 - np.abs(r - 0.42)) / 0.004), 'a86c18')
    for i, z in enumerate(('XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI')):
        a = tau * i / 12; X = x * math.cos(a) - y * math.sin(a); Y = x * math.sin(a) + y * math.cos(a) - 0.725; b = {'I': 0.045, 'V': 0.085, 'X': 0.085}; p = -sum(b[c] for c in z) / 2; duenn, dick = [], []
        for c in z:
            q = p + b[c] / 2; h = 0.082; d = 0.030
            if c == 'I': dick.append((q, -h, q, h))
            elif c == 'V': dick.append((q - d, h, q, -h)); duenn.append((q + d, h, q, -h))
            else: dick.append((q - d, h, q + d, -h)); duenn.append((q + d, h, q - d, -h))
            p += b[c]
        duenn += [(-sum(b[c] for c in z) / 2 + 0.004, s * h, sum(b[c] for c in z) / 2 - 0.004, s * h) for s in (-1, 1)]; nah = (np.abs(X) < 0.22) & (np.abs(Y) < 0.13); F = leg_(F, np.where(nah, np.maximum(striche(X, Y, dick, 0.013), striche(X, Y, duenn, 0.006)), 0), '221a48')
    return np.clip(F, 0, 1), 0.2 * r
def mondbild(n=512):   # Nachthimmel mit Mond, Sternen und Wölkchen; dazu leuchtet er
    x, y = feld_(n); r = np.hypot(x, y); F = rampe_([(0, '3c58c8'), (0.6, '1c2c84'), (1, '0c1448')], np.clip(r + 0.4 * (rausch2(n, n, 4, 4, 3) - 0.5), 0, 1)); G = np.zeros((n, n, 3)); q = np.random.default_rng(4)
    for i in range(46): w, d = q.uniform(0, tau), 0.93 * q.uniform(0.1, 1) ** 0.5; s = sternform(x - d * math.cos(w), y - d * math.sin(w), q.uniform(0.012, 0.045), 4, 0, 0.25); F = leg_(F, s, 'fff2b8'); G = np.maximum(G, s[..., None] * farb('ffd870'))
    m = glatt01((0.27 - np.hypot(x - 0.52, y)) / 0.02); F = leg_(F, m, 'ffeeb4'); F = leg_(F, m * glatt01((0.06 - np.hypot(x - 0.44, y - 0.08)) / 0.03), 'e8c878'); F = leg_(F, m * glatt01((0.045 - np.hypot(x - 0.62, y + 0.07)) / 0.03), 'e8c878'); G = np.maximum(G, m[..., None] * farb('d8a840')); s = glatt01((0.24 - np.hypot(x + 0.5, y)) / 0.015) * (1 - glatt01((0.22 - np.hypot(x + 0.40, y - 0.02)) / 0.015)); F = leg_(F, s, 'ffe08c'); G = np.maximum(G, s[..., None] * farb('c89030'))
    return np.clip(F, 0, 1), G * 0.75, 0.2 * m
def plattenbild(n=1024):   # Schallplatte: Rillen, Glanzkeile, Etikett mit Stern
    x, y = feld_(n); r, w = np.hypot(x, y), np.arctan2(y, x); gl = np.clip(np.cos(2 * w + 0.6), 0, 1) ** 6; ri = 0.5 + 0.5 * np.sin(r * tau * 46); pause = np.min([np.abs(r - q) for q in (0.44, 0.58, 0.73, 0.88)], axis=0) < 0.008; F = rampe_([(0, '0c0914'), (0.5, '2c2540'), (1, '8c7cb8')], np.clip(0.12 + 0.22 * ri * (~pause) + 0.45 * gl * (0.6 + 0.4 * ri), 0, 1)); H = ri * (~pause) * (r > 0.36)
    F = leg_(F, glatt01((0.35 - r) / 0.006), 'c02c48'); F = leg_(F, glatt01((0.010 - np.abs(r - 0.325)) / 0.005), 'ffd478'); F = leg_(F, glatt01((0.005 - np.abs(r - 0.215)) / 0.004), 'ffd478'); F = leg_(F, sternform(x, y, 0.17, 5), 'ffd478')
    k = np.abs(((w * 26 / tau) % 1) - 0.5); F = leg_(F, glatt01((0.018 - np.abs(r - 0.27)) / 0.004) * (k < 0.30) * (np.abs(((w * 3 / tau) % 1) - 0.5) < 0.40), 'ffe8b0'); return np.clip(F, 0, 1), H
def trichterbild(innen, n=1024, h=512, k=9):   # Blütentrichter: u rundum (k Blätter), v vom Grund zum Rand
    y, x = np.mgrid[0:h, 0:n]; v, u = 1 - y / h, x / n; t = np.abs(((u * k) % 1) * 2 - 1); L = [(0, '2c0c4c'), (0.35, '7c2488'), (0.62, 'd84c90'), (0.84, 'ffa890'), (1, 'ffecc0')] if innen else [(0, 'c88c28'), (0.16, 'e8b848'), (0.24, '6c1c58'), (0.6, 'a42c70'), (0.88, 'e06888'), (1, 'ffc8a0')]
    ad = sum(glatt01((0.010 - np.abs(t - 0.14 - 0.17 * i * (0.35 + 0.65 * v))) / 0.012) for i in range(5)) * glatt01((v - 0.28) / 0.2); F = rampe_(L, np.clip(v + 0.10 * (1 - t) * v + 0.10 * (rausch2(h, n, 6, 30, 3) - 0.5), 0, 1)); F = leg_(F, 0.45 * np.clip(ad, 0, 1), 'fff0c8' if innen else 'ffd070'); F = leg_(F, glatt01((0.030 - np.minimum(t, 1)) / 0.02) * (v > 0.25), 'f0c050' if not innen else '8c2c70')
    if not innen: F = leg_(F, glatt01((0.35 * (1 - np.abs(t - 0.5) * 2) - np.abs(v - 0.44) * 4) / 0.03) * 0.9, 'f0c050')
    return np.clip(F, 0, 1), np.clip(ad, 0, 1) * 0.5
def sternwand(n=512):   # Rückwand der Uhr: Nachtblau mit goldenen Sternen und Ranken
    y, x = np.mgrid[0:n, 0:n] / n; F = rampe_([(0, '141c48'), (1, '2c3c84')], np.clip(rausch2(n, n, 5, 9, 4), 0, 1)); H = np.zeros((n, n))
    for i in range(6):
        for j in range(12): cx, cy = (i + 0.5 * (j % 2) + 0.25) / 6, (j + 0.5) / 12; s = sternform((x - cx) * 1.0, (y - cy) * 2.6, 0.045 if (i + j) % 3 else 0.075, 5 if (i + j) % 3 else 6); F = leg_(F, s, 'f0c45c'); H = np.maximum(H, s)
    return F, H
def porzellanbild(farbe, dunkel_, n=1024):   # Porzellan, v = Höhe: Blütenranke zwischen Goldbändern
    y, x = np.mgrid[0:n, 0:n] / n; v = 1 - y; F = np.ones((n, n, 1)) * farb('fbf8f4') * (0.97 + 0.05 * rausch2(n, n, 4, 4, 2)[..., None]); band = lambda a, b: glatt01((b - np.abs(v - a)) / 0.004); W = 0.5 + 0.085 * np.sin(x * tau * 4); F = leg_(F, glatt01((0.010 - np.abs(v - W)) / 0.004) * 0.9, '3c8c5c')
    for i in range(8):   # Blätter und Blüten auf der Ranke
        cx = (i + 0.5) / 8; hoch = 0.5 + 0.085 * math.sin(cx * tau * 4)
        for s in (-1, 1): X = ((x - cx - s * 0.036 + 0.5) % 1 - 0.5) * 1.0; Y = v - hoch - s * 0.055; P_, Q_ = X * 0.75 + Y * 0.66 * s, -X * 0.66 * s + Y * 0.75; F = leg_(F, glatt01((1 - np.hypot(P_ / 0.036, Q_ / 0.014)) / 0.2), '4ca068')
    for i in range(4):
        for cx, cy, r in (((i + 0.25) / 4, 0.585, 0.082), ((i + 0.75) / 4, 0.415, 0.066)):
            X, Y = ((x - cx + 0.5) % 1 - 0.5), v - cy; w = np.arctan2(Y, X); d = np.hypot(X, Y); bl = r * (0.72 + 0.28 * np.abs(np.cos(w * 2.5))); F = leg_(F, glatt01((bl - d) / 0.006), farbe); F = leg_(F, glatt01((bl * 0.62 - d) / 0.02) * 0.6, dunkel_); F = leg_(F, glatt01((0.006 - np.abs(np.sin(w * 2.5)) * d * 0.4) / 0.004) * (d < bl) * (d > 0.02) * 0.5, dunkel_); F = leg_(F, glatt01((r * 0.24 - d) / 0.005), 'ffd850')
    for a, b in ((0.955, 0.030), (0.865, 0.007), (0.055, 0.028), (0.140, 0.007)): F = leg_(F, band(a, b), 'e0ac3c')
    k = np.abs(((x * 24) % 1) * 2 - 1); F = leg_(F, glatt01((0.020 * (1 - k) - np.abs(v - 0.905) * 0.9) / 0.004), farbe); F = leg_(F, glatt01((0.020 * (1 - k) - np.abs(v - 0.100) * 0.9) / 0.004), farbe); return np.clip(F, 0, 1), 0.15 * band(0.955, 0.03)
KI_ = dict(kante=('ffffff', 0.35), kantenweite=0.005, fuge=('4c2c1c', 0.6), fugenweite=0.08, relief=0.25)
bildstoff('ziffer', zifferbild(), 0.1, kante=('ffffff', 0.1), fuge=('5c3c18', 0.6), fugenweite=0.03, relief=0.2); bildg('mondsch', mondbild(), 0.2, kante=('ffffff', 0), fuge=('04082c', 0.6), fugenweite=0.02, relief=0.2); bildstoff('vinyl', plattenbild(), 0.35, kante=('ffffff', 0), fuge=('04020a', 0.5), fugenweite=0.03, relief=0.5)
bildstoff('kelch_i', trichterbild(True), 0.4, kante=('fff4d8', 0.35), kantenweite=0.006, fuge=('1c0430', 0.7), fugenweite=0.16, relief=0.4); bildstoff('kelch_a', trichterbild(False), 0.4, kante=('ffe8b0', 0.45), kantenweite=0.008, fuge=('1c0420', 0.7), fugenweite=0.10, relief=0.5); bildstoff('sternw', sternwand(), 0.4, kante=('ffffff', 0), fuge=('04061c', 0.8), fugenweite=0.20, relief=0.4)
for n_, f_, d_ in (('porz_b', '4c78d8', '1c3890'), ('porz_r', 'e86088', 'a81c4c'), ('porz_v', '9468dc', '4c2494')): bildstoff(n_, porzellanbild(f_, d_), 0.2, **KI_)
stoff('porz', [(0, 'f4ece0'), (1, 'ffffff')], 2.0, stueck=0.04, kante=('ffffff', 0.4), kantenweite=0.004, fuge=('5c3c28', 0.6), fugenweite=0.05, relief=0.1)
stoff('perlmutt', [(0, 'c8b8dc'), (0.35, 'f8e8f0'), (0.65, 'd8f0ec'), (1, 'fff8e8')], 7.0, stueck=0.3, kante=('ffffff', 0.6), kantenweite=0.005, fuge=('30203c', 0.7), fugenweite=0.04, relief=0.1)
stoff('saite', [(0, 'e8c060'), (1, 'fff0b0')], 2.0, stueck=0.1, kante=('ffffff', 0), fuge=('805010', 0.3), relief=0.0, glut=('5c3c08', '8c6018')); stoff('saite_b', [(0, '60d8f8'), (1, 'd0fcff')], 2.0, stueck=0.1, kante=('ffffff', 0), fuge=('1060a0', 0.2), relief=0.0, glut=('30a8d8', '80f0ff'))
for n_, a_, b_ in (('note_t', '30d8d0', 'c0fff4'), ('note_l', 'a858f8', 'ecc8ff'), ('note_g', 'f0a830', 'fff0b0')): stoff(n_, [(0, a_), (1, b_)], 6.0, stueck=0.1, kante=('ffffff', 0.4), kantenweite=0.004, fuge=(a_, 0.2), fugenweite=0.03, relief=0.0, glut=(a_, b_))
stoff('nuss_d', [(0, '2c120a'), (0.45, '58281a'), (0.8, '84442a'), (1, 'b0683c')], 1.6, streck=(2.4, 2.4, 0.26), stueck=0.25, koerner=0.35, kante=('e8a468', 0.6), kantenweite=0.012, fuge=('0c0402', 0.88), fugenweite=0.24, relief=0.4, tiefe=0.012, ader=('200c06', 0.05, 0.55, 1.5)); stoff('nuss_q', [(0, '2c120a'), (0.45, '58281a'), (0.8, '84442a'), (1, 'b0683c')], 1.6, streck=(0.26, 2.4, 2.4), stueck=0.25, koerner=0.35, kante=('e8a468', 0.6), kantenweite=0.012, fuge=('0c0402', 0.88), fugenweite=0.24, relief=0.4, tiefe=0.012, ader=('200c06', 0.05, 0.55, 1.5))
stoff('nuss_h', [(0, '6c3818'), (0.45, 'a4602c'), (0.8, 'cc8c4c'), (1, 'e8b878')], 1.6, streck=(2.4, 2.4, 0.26), stueck=0.25, koerner=0.35, kante=('ffd8a0', 0.6), kantenweite=0.010, fuge=('240c04', 0.85), fugenweite=0.22, relief=0.4, tiefe=0.012, ader=('4c2410', 0.04, 0.5, 1.5)); stoff('blaustahl', [(0, '141848'), (0.5, '28348c'), (1, '6c80dc')], 3.0, stueck=0.1, kante=('c0d0ff', 0.7), kantenweite=0.004, fuge=('02040c', 0.7), fugenweite=0.03, relief=0.1)
SCHARF.update(ziffer=1.5, mondsch=1.6, vinyl=1.35, kelch_i=0.9, kelch_a=0.8, sternw=0.7, porz_b=2.0, porz_r=2.0, porz_v=2.0, porz=1.2, perlmutt=1.4, nuss_d=0.8, nuss_q=0.8, nuss_h=0.8, saite=0.5, saite_b=0.5)

# ---- Formen
def bildscheibe(a, r, mat, L, n=None, k=1): flaeche(a, lambda u, v: (r * (1 - v) * math.cos(tau * u), r * (1 - v) * math.sin(tau * u), 0), fein.genau(n or tauQ(56, 20)), k, mat, L, 0.5, ringu=True, uv=lambda u, v: (0.5 + 0.4985 * (1 - v) * math.cos(tau * u), 0.5 + 0.4985 * (1 - v) * math.sin(tau * u)))   # runde Scheibe mit Bild, schaut nach +z von L
def drehbild(a, p, mat, L=None, n=None, rep=1, kante=None, zu=0.5):   # gedrehter Körper mit umlaufendem Bild (v = Weglänge längs des Profils)
    l = [0.0]; [l.append(l[-1] + math.hypot(b[0] - c[0], b[1] - c[1])) for b, c in zip(p, p[1:])]; m = len(p) - 1; k = kante or (lambda w: 1)
    flaeche(a, lambda u, v: (lambda i: (p[i][0] * k(tau * u) * math.cos(tau * u), p[i][0] * k(tau * u) * math.sin(tau * u), p[i][1]))(min(m, round(v * m))), fein.genau(n or tauQ(36, 14)), fein.genau(m), mat, L, zu, ringu=True, uv=lambda u, v: (u * rep, 0.004 + 0.992 * l[min(m, round(v * m))] / l[-1]))
def gesims(a, b, t, z, prof, mat, L=None, offen=False, deckel=False):   # Leiste rund um einen Kasten b × t auf der Höhe z: prof = [(Vorsprung, Höhe), …] von unten nach oben; offen = ohne Rückseite; deckel = oben zu
    P = rundung(prof, 58, False, 10) if PC and len(prof) > 2 else prof; bm = bmesh.new(); E = [(b / 2, t / 2), (-b / 2, t / 2), (-b / 2, -t / 2), (b / 2, -t / 2)]; S_ = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for i in range(4):
        if offen and i == 0: continue
        j = (i + 1) % 4; X = [(bm.verts.new((E[i][0] + S_[i][0] * d, E[i][1] + S_[i][1] * d, z + h)), bm.verts.new((E[j][0] + S_[j][0] * d, E[j][1] + S_[j][1] * d, z + h))) for d, h in P]; [bm.faces.new((A[0], A[1], B_[1], B_[0])) for A, B_ in zip(X, X[1:])]
    if deckel: d, h = P[-1]; bm.faces.new([bm.verts.new((E[i][0] + S_[i][0] * d, E[i][1] + S_[i][1] * d, z + h)) for i in range(4)])
    a.nimm(bm, mat, L)
KEHLE = lambda b, h: [(0, 0), (b * 0.25, h * 0.04), (b * 0.42, h * 0.22), (b * 0.50, h * 0.42), (b * 0.78, h * 0.55), (b, h * 0.66), (b, h * 0.92), (b * 0.86, h), (-0.01, h)] if PC else [(0, 0), (b * 0.45, h * 0.30), (b, h * 0.62), (b, h), (-0.01, h)]
def pl(a, P, d, mat, L=None, fase=0.0, unten=False):   # flaches Stück aus dem Umriss [(x, z), …], schaut nach vorn, d dick
    s = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1])); a.platte(P if s > 0 else P[::-1], 0, d, mat, (L or M1) @ T(0, 0, 0, 0, RX), fase=fase if PC else 0, unten=unten)
def kasten(a, gr, mat, L=None, **k): a.quader(gr, mat, (L or M1) @ T(0, 0, -gr[2] / 2), **k)   # Quader um seine Mitte
def feldchen(a, x0, x1, z0, z1, y, mat, holz, br, vor, rand=.012, zu=.5):   # kleines Füllungsfeld: Rahmen vor der Fläche y, darin ein gewölbter Spiegel (feld() ist für große Wände gemacht)
    P = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)][::-1]; pr = [(0, y + .004), (0, y - vor * .55), (-br * .10, y - vor * .86), (-br * .28, y - vor), (-br * .50, y - vor * .92), (-br * .66, y - vor * .62), (-br * .88, y - vor * .46), (-br, y - vor * .10), (-br, y + .004)] if PC else [(0, y + .004), (0, y - vor * .8), (-br * .4, y - vor), (-br, y - vor * .2), (-br, y + .004)]
    a.leiste(P, pr, holz, zu_=True); b, h = x1 - x0 - 2 * (br + rand), z1 - z0 - 2 * (br + rand); g = min(b, h); d = vor * .8; a.quader((b, d * 2, h), mat, T((x0 + x1) / 2, y, z0 + br + rand), fase=min(d * .9, .010), seg=3, grav=dict(b=g, h=g, z=(h - g) / 2), zu=zu)
def medaillon(a, x, y, z, r, mat):   # wie medaille(), in der Stärke zum Halbmesser passend
    L = RUND(x, z, y); a.dreh([(r, 0), (0, .0004)], mat, tauQ(32, 12), L); a.dreh([(r * .90, 0), (r * .93, r * .16), (r * 1.02, r * .26), (r * 1.13, r * .20), (r * 1.20, r * .06), (r * 1.20, -r * .1)][::-1], 'gold', tauQ(36, 14), L); PC and perlen(a, [(x + r * 1.27 * math.cos(tau * i / 24), y - r * .03, z + r * 1.27 * math.sin(tau * i / 24)) for i in range(24)], r * .095)
def mondsichel(a, L, r, d, mat='gold', hinten=True):   # Sichel mit Grat, offen nach rechts; L in der Ebene x/z, d = Höhe des Grats
    a0, c = .72, .40; e = (math.cos(a0) - c, math.sin(a0)); ri = math.hypot(*e); b0 = math.atan2(e[1], e[0]); au = lambda u: a0 + (tau - 2 * a0) * u; in_ = lambda u: b0 + (tau - 2 * b0) * u
    for q in ((-1, 1) if hinten else (-1,)):
        def F(u, v): x0, z0, x1, z1 = math.cos(au(u)), math.sin(au(u)), c + ri * math.cos(in_(u)), ri * math.sin(in_(u)); br = math.hypot(x1 - x0, z1 - z0); return (r * (x0 + (x1 - x0) * v), q * d * (1 - abs(2 * v - 1) ** 1.6) * min(1, br * 2.2) + q * .0008, r * (z0 + (z1 - z0) * v))
        flaeche(a, F, fein.genau(tauQ(26, 11)), fein.genau(tauQ(6, 2)), mat, L, .5, um=q > 0)
def sternchen(a, L, r, d, mat='gold', n=5, t=0.42):   # erhabener Stern
    k = 2 * n; b = bmesh.new(); m = b.verts.new((0, -d, 0)); R = [b.verts.new(((r if i % 2 == 0 else r * t) * math.sin(tau * i / k), 0, (r if i % 2 == 0 else r * t) * math.cos(tau * i / k))) for i in range(k)]; [b.faces.new((R[(i + 1) % k], R[i], m)) for i in range(k)]; a.nimm(b, mat, L, None, False)
def note(a, mat, art=1, s=1.0):   # Achtelnote, Doppelnote, Notenschlüssel; schwebt im Raum, Mitte im Ursprung
    if art == 3:
        P = [(0.012, -0.004), (0.004, 0.010), (-0.012, 0.008), (-0.018, -0.008), (-0.008, -0.024), (0.012, -0.024), (0.024, -0.006), (0.016, 0.020), (-0.006, 0.040), (-0.004, 0.066), (0.010, 0.074), (0.012, 0.056), (0.004, 0.020), (-0.004, -0.030), (-0.006, -0.054), (-0.018, -0.060), (-0.024, -0.050)]; Q_ = kurve([(x * s, 0, z * s) for x, z in P], tauQ(4, 2)); a.rohr(Q_, [0.0030 * s, 0.0042 * s, 0.0046 * s, 0.0036 * s, 0.0044 * s, 0.0036 * s, 0.0046 * s, 0.0034 * s, 0.0040 * s, 0.0030 * s], mat, tauQ(8, 5)); kugel(a, 0.0075 * s, mat, T(-0.022 * s, 0, -0.050 * s), tauQ(9, 6), (1, 0.8, 1), tauQ(6, 4)); return
    K_ = [(-0.018, -0.032)] if art == 1 else [(-0.032, -0.034), (0.020, -0.026)]
    for x, z in K_: kugel(a, 0.0155 * s, mat, T(x * s, 0, z * s, 0, 0, -0.42), tauQ(14, 8), (1.25, 0.72, 0.86), tauQ(9, 5)); a.rohr([((x + 0.0165) * s, 0, (z + 0.004) * s), ((x + 0.0165) * s, 0, (z + 0.078) * s)], 0.0029 * s, mat, tauQ(7, 4), spitz=False)
    if art == 1: x, z = K_[0]; Q_ = kurve([((x + 0.0165) * s, 0, (z + 0.076) * s), ((x + 0.030) * s, 0, (z + 0.056) * s), ((x + 0.046) * s, 0, (z + 0.040) * s), ((x + 0.040) * s, 0, (z + 0.018) * s)], tauQ(5, 2)); a.rohr(Q_, [0.0075 * s, 0.0070 * s, 0.0045 * s, 0.0012 * s], mat, tauQ(7, 4), flach=0.55)
    else: (x, z), (x1, z1) = K_; a.leiste([((x + 0.014) * s, (z + 0.077) * s), ((x1 + 0.019) * s, (z1 + 0.077) * s)], [(0.006 * s, -0.004 * s), (-0.006 * s, -0.004 * s), (-0.006 * s, 0.004 * s), (0.006 * s, 0.004 * s)], mat)
def saeulchen(a, x, y, z0, z1, r, mat='gold', L=None, wulst=True):   # gekehlte Ecksäule mit Fuß und Kapitell
    h = z1 - z0; a.dreh([(r * 1.45, z0), (r * 1.5, z0 + r * 0.5), (r * 1.15, z0 + r * 0.8), (r * 1.25, z0 + r * 1.2), (r, z0 + r * 1.7)], mat, tauQ(18, 8), (L or M1) @ T(x, y, 0)); a.dreh([(r, z0 + r * 1.6), (r * 0.98, z0 + h * 0.4), (r * 0.90, z1 - r * 1.9)], mat, tauQ(24, 8), (L or M1) @ T(x, y, 0), kante=(lambda w: 1 - 0.13 * abs(math.cos(w * 4))) if PC else None); a.dreh([(r * 0.90, z1 - r * 2.0), (r * 1.25, z1 - r * 1.6), (r * 1.0, z1 - r * 1.2), (r * 1.55, z1 - r * 0.5), (r * 1.55, z1)], mat, tauQ(18, 8), (L or M1) @ T(x, y, 0))
def tatzen(a, B, r, h, l, mat='gold'): [tatze(a, w, r, h, l, mat, T(x, y, 0), r * 0.75) for x, y, w in B]

# ================================================================ Harfe: geflügelte Säule, geschwungener Hals, Schallkörper mit Goldrosetten; die Saiten schwingen
KH = [V((-.16, 0, .115)), V((.02, 0, .50)), V((.20, 0, .90)), V((.36, 0, 1.24))]; HH = [V((.375, 0, 1.235)), V((.30, 0, 1.37)), V((.16, 0, 1.385)), V((.0, 0, 1.345)), V((-.16, 0, 1.43)), V((-.295, 0, 1.585))]
import fein as _f
def auf(P, x):   # Höhe der Linie P an der Stelle x
    Q_ = _f._kurve(P, 8); return next((p.lerp(q, (x - p.x) / (q.x - p.x)).z for p, q in zip(Q_, Q_[1:]) if min(p.x, q.x) <= x <= max(p.x, q.x) and abs(q.x - p.x) > 1e-9), Q_[0].z)
NS = tauQ(24, 15); SAITEN = [(-.125 + .435 * (i + .5) / NS) for i in range(NS)]; REGE = (-0.105, -0.032, 0.041, 0.114, 0.187, 0.26)   # Plätze der schwingenden Saiten, in PC- und Brillenfassung gleich
def saite(a, x, mat, d=.0023, L=None): p = V((x, 0, auf(KH, x) + .045)); e = V((x - .012, 0, auf(HH, x - .012) - .012)); L = L or M1; a.rohr([L @ p, L @ e], d if PC else .0027, mat, tauQ(6, 4), spitz=False); return (p + e) / 2
fein.stufe(1.0, 0.62); a = ANFANG('Harfe', 1, winkel=48); FU = -.09
gesims(a, .47, .255, .030, [(.0, 0), (.040, .004), (.045, .014), (.045, .032), (.030, .042), (.018, .054), (0, .058)] if PC else [(.02, 0), (.045, .012), (.045, .036), (0, .058)], 'nuss_q', T(FU, 0, 0)); kasten(a, (.47, .255, .10), 'nuss_h', T(FU, 0, .055), fase=.008); gesims(a, .47, .255, .125, [(.0, 0), (.012, .006), (.016, .016), (.010, .028), (-.01, .032)] if PC else [(0, 0), (.016, .014), (-.01, .032)], 'gold', T(FU, 0, 0)); kasten(a, (.47, .255, .046), 'nuss_q', T(FU, 0, .133), fase=.004)
for q_ in (0, pi): a.lage = T(FU, 0, 0, q_) @ T(0, -.128, 0); feldchen(a, -.215, .215, .066, .122, 0, 'nuss_d', 'gold', .009, .007, .006); a.lage = M.Identity(4)
tatzen(a, [(FU + sx * .235, sy * .115, math.atan2(sy, sx)) for sx in (-1, 1) for sy in (-1, 1)], .024, .045, .070)
# Schallkörper: hinten rund, vorn die flache Decke mit Saitenleiste
KL = _f._kurve(KH, tauQ(6, 3)); rk = lambda t: .080 - .030 * t
def schnitt(t, w, vor=0.0): i = min(len(KL) - 2, int(t * (len(KL) - 1))); f = t * (len(KL) - 1) - i; p = KL[i].lerp(KL[i + 1], f); d = (KL[i + 1] - KL[i]).normalized(); n = V((-d.z, 0, d.x)); r = rk(t) + vor; c, s = math.cos(w), math.sin(w); return p + n * (r * c * (.42 if c > 0 else 1.0)) + V((0, 1, 0)) * (r * s)
flaeche(a, lambda u, v: schnitt(v, tau * u), fein.genau(tauQ(30, 12)), fein.genau(tauQ(16, 6)), 'nuss_h', None, .4, ringu=True)
b_ = lambda t, q, h=0.0: (lambda i: (lambda d, p: p + V((-d.z, 0, d.x)) * (rk(t) * .42 + h) + V((0, 1, 0)) * q)((KL[i + 1] - KL[i]).normalized(), KL[i].lerp(KL[i + 1], t * (len(KL) - 1) - i)))(min(len(KL) - 2, int(t * (len(KL) - 1))))
for s in (-1, 1): a.rohr([b_(t, s * (rk(t) * .80), -.004) for t in (i / tauQ(12, 5) for i in range(tauQ(13, 6)))], .0050, 'gold', tauQ(8, 4), spitz=False)
flaeche(a, lambda u, v: b_(.03 + .95 * v, (.5 - u) * .022, .010 * (1 - (2 * u - 1) ** 4)), fein.genau(tauQ(6, 2)), fein.genau(tauQ(12, 4)), 'eiche', None, .5, um=True)
for s in (-1, 1):   # Rosetten an den Seiten
    for t in tauQ((.14, .34, .54, .74, .92), (.2, .55, .88)): p = schnitt(t, s * pi / 2 * 1.02, .001); L = T(p.x, p.y, p.z, 0 if s < 0 else pi); r = .034 - .014 * t; niete(a, (0, 0, 0), r * .42, 'ed_a', L @ T(0, -.004, 0), .7, 10); [blattwerk(a, (0, 0, 0), r, r * .62, 'gold', L @ M.Rotation(tau * i / 6 + .3, 4, 'Y') @ T(0, -.001, r * .25), .35) for i in range(6)] if PC else sternchen(a, L, r * 1.3, .010, 'gold', 6)
a.dreh([(.052, -.028), (.058, -.010), (.050, .012), (.030, .026), (0, .030)], 'gold', tauQ(24, 10), T(.372, 0, 1.248, 0, 0, .42))
# Säule mit Kehlen, Blattkranz und Flügeln
SX = -.30; a.dreh([(.050, .150), (.054, .162), (.044, .176), (.048, .192), (.040, .206), (.034, .216)], 'gold', tauQ(28, 11), T(SX, 0, 0)); [blattwerk(a, (0, -.030, 0), .115, .046, 'gold', T(SX, 0, .205, tau * i / 7), .45) for i in range(tauQ(7, 4))]
a.dreh([(.033, .210), (.036, .420), (.034, .760), (.029, 1.100), (.026, 1.360)], 'perlmutt', tauQ(48, 12), T(SX, 0, 0), kante=(lambda w: 1 - .10 * abs(math.cos(w * 6)) ** .7) if PC else None); [a.dreh([(.031, z - .012), (.043, z - .006), (.046, z), (.043, z + .006), (.031, z + .012)], 'gold', tauQ(26, 10), T(SX, 0, 0)) for z in (.60, 1.02)]
if PC: a.rohr([(SX + .0385 * math.cos(w), .0385 * math.sin(w), .24 + .33 * w / (tau * 1.5)) for w in (tau * 1.5 * i / 40 for i in range(41))], .0042, 'gold', 7); [blattwerk(a, (0, 0, 0), .040, .024, 'gold', T(SX + .040 * math.cos(w), .040 * math.sin(w), .24 + .33 * w / (tau * 1.5), w + pi / 2 + .0) @ T(0, -.002, 0), .5) for w in (.9 + 1.55 * i for i in range(6))]
a.dreh([(.027, 1.345), (.040, 1.356), (.034, 1.372), (.030, 1.390), (.038, 1.440), (.056, 1.492), (.060, 1.505), (.052, 1.520), (.034, 1.532)], 'gold', tauQ(28, 11), T(SX, 0, 0)); [blattwerk(a, (0, -.030, 0), .115, .048, 'gold', T(SX, 0, 1.385, tau * i / 7), .75) for i in range(tauQ(7, 4))]
for s in (-1, 1):   # Flügel: Federn fächern nach links oben auf
    for i in range(tauQ(8, 5)): t = i / tauQ(7, 4); w = -1.95 + 1.62 * t; l = .125 + .115 * math.sin(pi * (.22 + .60 * t)); a.lage = T(SX - .012, s * .034, 1.462) @ M.Rotation(w, 4, 'Y'); flaeche(a, lambda u, v: ((u - .5) * .040 * math.sin(pi * min(1, .10 + .90 * (1 - v ** 2.2) ** .9)) * (.55 + .45 * min(1, v * 4)), s * (.006 + .030 * v - .010 * (2 * u - 1) ** 2 - .0035 * i * v), l * v), fein.genau(tauQ(6, 2)), fein.genau(tauQ(9, 4)), 'feder_w', None, .4 + .06 * (i % 3), um=False, uv=lambda u, v: (u, .02 + .96 * v)); a.lage = M.Identity(4)
# Hals: S-Schwung mit Wirbeln
HL = _f._kurve(HH, tauQ(7, 3)); nh = len(HL) - 1
def hals(u, v): i = min(nh - 1, int(v * nh)); f = v * nh - i; p = HL[i].lerp(HL[i + 1], f); d = (HL[min(nh, i + 1)] - HL[max(0, i - 1 if f < .5 else i)]).normalized(); n = V((-d.z, 0, d.x)); w = tau * u; r = .047 - .010 * math.sin(pi * v); c, s = math.cos(w), math.sin(w); k = (abs(c) ** 4 + abs(s) ** 4) ** -.25; return p + n * (r * c * k) + V((0, 1, 0)) * (r * .62 * s * k)
flaeche(a, hals, fein.genau(tauQ(24, 8)), fein.genau(nh), 'nuss_h', None, .4, ringu=True, um=True)
for s in (-1, 1): a.rohr([(hals(0, v) + hals(.5, v)) / 2 + V((0, s * .031, .010)) for v in (.04 + .90 * i / tauQ(16, 6) for i in range(tauQ(17, 7)))], .0045, 'gold', tauQ(7, 4), spitz=False)
for i, x in enumerate(SAITEN[::1] if PC else SAITEN[::2]): z = auf(HH, x - .012); a.dreh([(.0062, -.041), (.0062, .036), (.0078, .038), (.0078, .043), (0, .045)], 'gold', tauQ(9, 5), T(x - .012, 0, z - .004, 0, RX), hart=True, eckig=True); PC and kasten(a, (.004, .016, .013), 'gstahl', T(x - .012, -.050, z - .004, 0, 0, a.r.uniform(-.6, .6)), fase=.0015)
for s in (-1, 1): schnecke(a, -.325, s * .018, 1.655, .072, -1, 'gold', .0165, 1.6); niete(a, (-.325 - .0, -.030, 1.655), .020, 'ed_a', T(0, 0, 0) if s < 0 else T(-.65, 0, 0, pi), .8, 14)
a.rohr(kurve([(-.285, 0, 1.560), (-.262, 0, 1.600), (-.250, 0, 1.650)], 4), [.034, .026, .012], 'gold', tauQ(14, 7)); mondsichel(a, T(-.110, 0, 1.560, 0, 0, .35), .088, .013, 'gold'); a.rohr([(-.115, 0, 1.40), (-.112, 0, 1.478)], [.010, .006], 'gold', tauQ(9, 5)); PC and [sternchen(a, T(-.082, -.004 * s, 1.562, 0 if s > 0 else pi), .026, .008, 'ed_a', 5) for s in (-1, 1)]
for i, x in enumerate(SAITEN):
    if min(abs(x - q) for q in REGE) > .0088: saite(a, x, 'saite_b' if i % 7 == 3 else 'saite')
SAITENORT = []
for i, x in enumerate(REGE):
    fein.stufe(1.0, 1.0); a = ANFANG(f'Saite_{i + 1}', 2 + i, haengt=1.0); p = (V((x, 0, auf(KH, x) + .045)) + V((x - .012, 0, auf(HH, x - .012) - .012))) / 2; saite(a, x, 'saite_b' if i % 3 == 1 else 'saite', .0025, T(-p.x, 0, -p.z)); SAITENORT.append((round(p.x, 4), round(p.z, 4)))
print('Saiten', SAITENORT)
for i, (m_, n_) in enumerate((('note_t', 1), ('note_l', 2), ('note_g', 3))): fein.stufe(1.0, .8); a = ANFANG(f'Note_{i + 1}', 10 + i, haengt=1.2); note(a, m_, n_, 1.05 if n_ < 3 else 1.0)

# ================================================================ Standuhr: gekehlte Säulen, offener Kasten mit Sternenwand, Eulengesicht, Schwanenhals mit Mond
fein.stufe(1.0, 0.62); a = ANFANG('Standuhr', 20, winkel=48)
tatzen(a, [(sx * .255, sy * .150, math.atan2(sy, sx)) for sx in (-1, 1) for sy in (-1, 1)], .030, .050, .080)
gesims(a, .54, .32, .030, [(.036, 0), (.044, .008), (.044, .040), (.030, .052), (.022, .070), (.006, .082), (0, .100)] if PC else [(.04, 0), (.044, .040), (0, .100)], 'nuss_q'); kasten(a, (.54, .32, .40), 'nuss_d', T(0, 0, .280), fase=.006); gesims(a, .54, .32, .470, KEHLE(.034, .046), 'nuss_q', deckel=True)
a.lage = T(0, -.160, 0); feldchen(a, -.225, .225, .150, .450, 0, 'schnitz', 'gold', .022, .014); a.lage = T(0, 0, 0, pi / 2) @ T(0, -.270, 0); feldchen(a, -.125, .125, .150, .450, 0, 'nuss_h', 'nuss_d', .020, .012); a.lage = T(0, 0, 0, -pi / 2) @ T(0, -.270, 0); feldchen(a, -.125, .125, .150, .450, 0, 'nuss_h', 'nuss_d', .020, .012); a.lage = M.Identity(4)
medaillon(a, 0, -.173, .300, .062, 'sternw'); mondsichel(a, T(.004, -.1738, .300, 0, 0, .3), .038, .009, hinten=False); [saeulchen(a, sx * .262, -.152, .118, .470, .017) for sx in (-1, 1)]
# Kasten: Seiten mit Rautengitter, vorn offen
kasten(a, (.40, .018, 1.00), 'nuss_d', T(0, .128, 1.00), fase=0); flaeche(a, lambda u, v: ((u - .5) * .36, .118, .505 + .99 * v), 1, 1, 'sternw', None, .5, uv=lambda u, v: (u * .9, v * 1.25))
for s in (-1, 1):
    kasten(a, (.036, .262, 1.00), 'nuss_d', T(s * .200, .006, 1.00), fase=.004); a.lage = T(0, 0, 0, s * pi / 2) @ T(0, -.218, 0); feldchen(a, -.105 - s * .006, .105 - s * .006, .56, .98, 0, 'schnitz', 'nuss_h', .018, .012); feldchen(a, -.105 - s * .006, .105 - s * .006, 1.02, 1.44, 0, 'schnitz', 'nuss_h', .018, .012); a.lage = M.Identity(4); saeulchen(a, s * .206, -.134, .508, 1.492, .021); [a.dreh([(.020, z - .010), (.030, z - .004), (.030, z + .004), (.020, z + .010)], 'gold', tauQ(20, 8), T(s * .206, -.134, 0)) for z in tauQ((.84, 1.0, 1.16), (1.0,))]
    kasten(a, (.012, .012, .97), 'gold', T(s * .176, -.118, 1.0), fase=.003)
# Eulengesicht unter dem Kranz
OW = [(-.172, .118), (.172, .118), (.172, .040), (.120, -.020), (.060, -.052), (0, -.066), (-.060, -.052), (-.120, -.020), (-.172, .040)]; pl(a, [(x, z + 1.390) for x, z in OW], .020, 'nuss_h', T(0, -.110, 0), .005, True)
for s in (-1, 1):
    for j, (r_, n_) in enumerate(((.082, 13), (.064, 10)) if PC else ((.080, 7),)): [blattwerk(a, (0, 0, 0), .040 - .006 * j, .026, ('nuss_d', 'nuss_h')[j], T(s * .046 + (r_ - .034) * math.sin(w) * 1.0, -.131 - .004 * j, 1.435 + (r_ - .034) * math.cos(w)) @ M.Rotation(w, 4, 'Y'), .5) for w in (tau * i / n_ + .2 for i in range(n_))]
    a.dreh([(.043, 0), (.044, .006), (.038, .013), (.032, .012), (.030, .006)], 'gold', tauQ(32, 14), T(s * .046, -.132, 1.435, 0, RX)); kugel(a, .031, 'kreide', T(s * .046, -.136, 1.435), tauQ(22, 10), (1, .42, 1), tauQ(12, 6)); blattwerk(a, (0, 0, 0), .098, .030, 'nuss_d', T(s * .012, -.146, 1.470) @ M.Rotation(s * 1.15, 4, 'Y'), .6)
a.dreh([(0, .020), (.013, .012), (.015, 0), (.010, -.020), (0, -.042)], 'gold', tauQ(14, 7), T(0, -.146, 1.425), streck=.8)
# Haube
gesims(a, .42, .265, 1.478, [(0, 0), (.012, .010), (.040, .030), (.070, .044), (.090, .050), (.090, .074), (.075, .080), (-.01, .080)] if PC else [(0, 0), (.09, .046), (.09, .074), (-.01, .08)], 'nuss_q', deckel=True); kasten(a, (.54, .30, .56), 'nuss_d', T(0, .005, 1.832), fase=.006)
z0 = -.158; kasten(a, (.46, .016, .46), 'eiche', T(0, z0 + .012, 1.830), fase=.003); a.leiste([(-.236, -.236 + 1.83), (.236, -.236 + 1.83), (.236, .236 + 1.83), (-.236, .236 + 1.83)][::-1], [(.012, z0 + .014), (.012, z0 - .004), (.004, z0 - .012), (-.006, z0 - .010), (-.012, z0), (-.012, z0 + .014)], 'gold', zu_=True)
bildscheibe(a, .216, 'ziffer', RUND(0, 1.83, z0 - .012), tauQ(72, 28)); a.dreh([(.212, 0), (.214, .014), (.222, .021), (.232, .017), (.236, .006), (.236, -.014)][::-1], 'gold', tauQ(72, 28), RUND(0, 1.83, z0 - .008)); PC and perlen(a, [(.226 * math.sin(tau * i / 60), z0 - .028, 1.83 + .226 * math.cos(tau * i / 60)) for i in range(60)], .0046)
for sx in (-1, 1):
    for sz in (-1, 1): L = T(sx * .222, z0 - .001, 1.83 + sz * .222) @ M.Rotation(-sx * (pi / 4 if sz < 0 else 3 * pi / 4), 4, 'Y'); [blattwerk(a, (0, 0, 0), l, .040, 'gold', L @ M.Rotation(w, 4, 'Y'), .4) for w, l in tauQ(((0, .072), (.62, .066), (-.62, .066)), ((0, .072),))]; niete(a, (0, -.002, .010), .013, 'ed_l', L, .7, 10)
for s in (-1, 1): saeulchen(a, s * .266, -.140, 1.558, 2.096, .019); a.lage = T(0, 0, 0, s * pi / 2) @ T(0, -.270, 0); feldchen(a, -.115 - s * .005, .115 - s * .005, 1.60, 2.06, 0, 'schnitz', 'nuss_h', .022, .012); a.lage = M.Identity(4)
gesims(a, .55, .31, 2.092, KEHLE(.044, .056), 'nuss_q', deckel=True)
# Schwanenhals mit Voluten, dazwischen der Mond auf einem Sockel
for s in (-1, 1):
    P = [(s * x, z) for x, z in ((.300, 2.146), (.300, 2.172), (.235, 2.190), (.165, 2.222), (.112, 2.268), (.080, 2.306), (.055, 2.300), (.060, 2.262), (.070, 2.225), (.058, 2.190), (.052, 2.146))]; P = [(p.x, p.z) for p in _f._kurve([V((x, 0, z)) for x, z in P[1:9]], 4)] if PC else P[1:9]; P = [(s * .300, 2.146)] + P + [(s * .052, 2.146)]; pl(a, P, .250, 'nuss_d', T(0, .125, 0), .004, True)
    a.rohr([(x, -.128, z + .004) for x, z in P[1:-3 if PC else -2]], .0085, 'gold', tauQ(9, 5), spitz=False); schnecke(a, s * .083, -.130, 2.268, .030, -s, 'gold', .0095, 1.4); [blattwerk(a, (0, 0, 0), l, .036, 'gold', T(x, -.128, z) @ M.Rotation(-s * w, 4, 'Y'), .4) for x, z, w, l in ((s * .262, 2.150, -.95, .115), (s * .150, 2.150, -.1, .062))]
    a.dreh([(.026, 2.146), (.028, 2.156), (.016, 2.166), (.013, 2.180), (.024, 2.200), (.027, 2.216), (.018, 2.234), (.008, 2.244), (.010, 2.254), (.004, 2.272), (0, 2.286)], 'gold', tauQ(18, 8), T(s * .285, -.120, 0)); a.dreh([(.022, 2.146), (.024, 2.156), (.013, 2.170), (.022, 2.200), (.014, 2.232), (0, 2.262)], 'gold', tauQ(16, 7), T(s * .285, .125, 0))
kasten(a, (.090, .230, .110), 'nuss_h', T(0, .0, 2.200), fase=.006); a.dreh([(.040, 2.250), (.046, 2.258), (.030, 2.270), (.016, 2.284), (.012, 2.300), (.018, 2.312), (.010, 2.322)], 'gold', tauQ(20, 9), T(0, -.020, 0)); mondsichel(a, T(.004, -.020, 2.385, 0, 0, .30), .072, .012); kugel(a, .024, 'ed_a', T(.034, -.020, 2.383), tauQ(18, 9), k=tauQ(11, 6)); medaillon(a, 0, -.1155, 2.200, .031, 'sternw')
niete(a, (0, z0 - .054, 1.83), .013, 'gold', None, .8, 12)
fein.stufe(1.0, .8); a = ANFANG('Mondscheibe', 21, haengt=1.8, vorn=True); bildscheibe(a, .086, 'mondsch', T(0, 0, 0, 0, RX) @ T(0, 0, .0), tauQ(40, 18)); a.dreh([(.084, -.004), (.085, .003), (.090, .004), (.091, -.004)][::-1], 'gold', tauQ(40, 18), T(0, 0, 0, 0, RX))
def zeiger(a, l, b):   # gebläuter Zeiger mit Ring und Mondspitze
    pl(a, [(-.0050, -.030), (.0050, -.030), (.0062, l * .60), (-.0062, l * .60)], .0045, 'blaustahl', None, .001); a.dreh([(b * .52, 0), (b * .52, .005), (b, .005), (b, 0)], 'blaustahl', tauQ(24, 11), RUND(0, l * .60 + b * .85), hart=True); pl(a, [(-.009, l * .60 + b * 1.75), (0, l * .60 + b * 1.60), (.009, l * .60 + b * 1.75), (.0035, l * .86), (0, l), (-.0035, l * .86)], .0045, 'blaustahl', None, .001); a.dreh([(.013, 0), (.013, .006), (.008, .008)], 'gold', tauQ(18, 9), RUND(0, 0)); pl(a, [(-.010, -.040), (.010, -.040), (.004, -.024), (-.004, -.024)], .0045, 'blaustahl', None, .001)
fein.stufe(1.0, .8); a = ANFANG('Zeiger_gross', 22, haengt=1.8, vorn=True); zeiger(a, .172, .017); a = ANFANG('Zeiger_klein', 23, haengt=1.8, vorn=True); zeiger(a, .118, .021)
fein.stufe(1.0, .7); a = ANFANG('Pendel', 24, haengt=1.4, vorn=True); a.rohr([(0, 0, .0), (0, 0, -.635)], .0058, 'gold', tauQ(9, 5), spitz=False); [a.rohr([(s * .016, 0, -.10), (s * .016, 0, -.585)], .0038, 'gstahl', tauQ(7, 4), spitz=False) for s in (-1, 1)]; [kasten(a, (.050, .010, .012), 'gold', T(0, 0, z), fase=.002) for z in (-.10, -.34, -.585)]
a.dreh([(0, .016), (.040, .014), (.076, .007), (.088, 0), (.076, -.007), (.040, -.014), (0, -.016)][::-1], 'gold', tauQ(48, 20), RUND(0, -.70)); a.dreh([(.080, .003), (.086, .008), (.092, .003), (.092, -.003), (.086, -.008), (.080, -.003)][::-1], 'gold', tauQ(48, 20), RUND(0, -.70)); bildscheibe(a, .058, 'mondsch', RUND(0, -.70, -.0150), tauQ(32, 14)); a.dreh([(.056, .013), (.058, .019), (.064, .017), (.066, .010)][::-1], 'gold', tauQ(36, 14), RUND(0, -.70)); niete(a, (0, -.006, -.800), .011, 'gold', None, .8, 10)
fein.stufe(1.0, .7); a = ANFANG('Uhrgewicht', 25, haengt=1.2); kettenglieder(a, (0, 0, .265), .27, .0062, .0017) if PC else a.rohr([(0, 0, .265), (0, 0, 0)], .0030, 'gold', 4, spitz=False); a.dreh([(0, -.166), (.007, -.162), (.012, -.150), (.020, -.146), (.024, -.138), (.024, -.128), (.0215, -.124), (.0215, -.016), (.024, -.012), (.024, -.002), (.014, .006), (.006, .012), (0, .014)], 'gold', tauQ(26, 11)); [a.dreh([(.0214, z - .003), (.0236, z), (.0214, z + .003)], 'ed_l', tauQ(24, 10)) for z in tauQ((-.045, -.095), (-.07,))]
fein.stufe(1.0, .8); a = ANFANG('Eulenaugen', 26, haengt=1.45, vorn=True); [(kugel(a, .0165, 'ed_g', T(s * .046, -.004, 0), tauQ(16, 8), (1, .30, 1), tauQ(8, 5)), kugel(a, .0095, 'auge', T(s * .046, -.0070, 0), tauQ(14, 7), (1, .35, 1), tauQ(7, 4)), kugel(a, .0028, 'kreide', T(s * .046 + .0035, -.0106, .004), 6, (1, .4, 1), 4)) for s in (-1, 1)]

# ================================================================ Grammophon: Kasten mit Schnitzfeldern, Blütentrichter, Platte mit Rillen
fein.stufe(1.0, 0.65); a = ANFANG('Grammophon', 30, winkel=48)
gesims(a, .36, .36, .012, [(.024, 0), (.031, .006), (.031, .022), (.020, .030), (.010, .036), (0, .044)] if PC else [(.03, 0), (.031, .020), (0, .044)], 'nuss_q'); kasten(a, (.36, .36, .125), 'nuss_d', T(0, 0, .098), fase=.005); gesims(a, .36, .36, .148, [(0, 0), (.010, .004), (.022, .016), (.028, .022), (.028, .034), (.022, .040), (-.01, .040)] if PC else [(0, 0), (.028, .020), (.028, .036), (-.01, .040)], 'nuss_q', deckel=True)
tatzen(a, [(sx * .180, sy * .180, math.atan2(sy, sx)) for sx in (-1, 1) for sy in (-1, 1)], .018, .030, .045)
for i in range(4): a.lage = T(0, 0, 0, i * pi / 2) @ T(0, -.180, 0); feldchen(a, -.150, .150, .060, .142, 0, 'schnitz', 'gold', .010, .008); medaillon(a, 0, -.0068, .101, .027, 'sternw'); sternchen(a, T(0, -.0072, .101), .019, .006, 'gold', 5); a.lage = M.Identity(4); saeulchen(a, .172 * (1 if i in (0, 1) else -1), .172 * (1 if i in (1, 2) else -1), .056, .150, .010)
a.dreh([(.178, .186), (.182, .190), (.180, .196), (.172, .197), (.168, .191), (0, .190)], 'gold', tauQ(56, 22), T(-.01, -.02, 0)); a.dreh([(.020, .188), (.021, .240), (.026, .244), (.026, .258), (.016, .264), (0, .265)], 'gold', tauQ(18, 9), T(.14, .14, 0)); kasten(a, (.030, .012, .012), 'gold', T(.165, -.165, .196), fase=.002); kugel(a, .009, 'ed_a', T(.165, -.165, .204), tauQ(12, 7), k=6)
a.rohr(kurve([(.14, .150, .188), (.152, .168, .30), (.115, .172, .44), (.045, .140, .535), (-.02, .10, .54)], tauQ(7, 3)), [.015, .0165, .019, .022, .025], 'gold', tauQ(16, 7), spitz=False); a.dreh([(.028, .184), (.030, .190), (.024, .198), (.020, .212), (.015, .220)], 'gold', tauQ(20, 9), T(.14, .150, 0)); [a.dreh([(r_, -.008), (r_ + .006, -.004), (r_ + .006, .004), (r_, .008)], 'gold', tauQ(20, 8), M.Translation(V(p)) @ V(d).to_track_quat('Z', 'Y').to_matrix().to_4x4()) for p, d, r_ in (((.151, .167, .30), (.0, .1, 1), .0165), ((.112, .171, .445), (-.45, -.15, .8), .0185))]
a.dreh([(.012, 0), (.015, .004), (.012, .010)], 'gold', tauQ(14, 7), T(.182, -.05, .10, 0, 0, pi / 2))
fein.stufe(1.0, .8); a = ANFANG('Schallplatte', 31, haengt=.9); bildscheibe(a, .1680, 'vinyl', T(0, 0, .0045), tauQ(72, 30)); a.dreh([(.150, -.004), (.168, -.002), (.170, .0015), (.168, .0045)], 'dunkel', tauQ(72, 30)); a.dreh([(.0065, .003), (.0065, .010), (.004, .014), (0, .015)], 'gold', tauQ(12, 7))
fein.stufe(1.0, .60); a = ANFANG('Trichter', 32, beidseitig=False, haengt=.6); D_ = V((-.42, -.80, .46)).normalized(); L = D_.to_track_quat('Z', 'Y').to_matrix().to_4x4(); nb = 9
pr = _f._kurve([V((r, 0, z)) for r, z in ((.022, 0), (.031, .07), (.052, .15), (.098, .225), (.172, .280), (.232, .300), (.262, .288))], tauQ(3, 1)); mt = len(pr) - 1
def horn_(u, v, dick=0.0): p = pr[min(mt, round(v * mt))]; w = tau * u; t = p.z / .30; q = min(1, (p.x / .262)) ** 2.2; k = 1 + .105 * (abs(math.cos(nb * w / 2)) ** .8 * 1.35 - .8) * q; return ((p.x - dick) * k * math.cos(w), (p.x - dick) * k * math.sin(w), p.z + dick * .8 - .020 * q * abs(math.cos(nb * w / 2)))
nu_ = tauQ(108, 36); flaeche(a, lambda u, v: horn_(u, v), fein.genau(nu_), fein.genau(mt), 'kelch_a', L, .5, ringu=True, uv=lambda u, v: (u, .004 + .992 * v)); flaeche(a, lambda u, v: horn_(u, v, .0035), fein.genau(nu_), fein.genau(mt), 'kelch_i', L, .5, ringu=True, um=True, uv=lambda u, v: (u, .004 + .992 * v))
a.rohr([horn_(i / nu_, 1, .0018) for i in range(nu_ + 1)], .0040, 'gold', tauQ(7, 4), L, spitz=False); a.dreh([(.022, -.010), (.030, -.006), (.032, .004), (.026, .014), (.030, .022), (.026, .030)], 'gold', tauQ(20, 9), L); PC and [a.rohr([horn_((i + .5) / nb, v / 10, -.0008) for v in range(2, 11)], .0028, 'gold', 6, L) for i in range(nb)]
fein.stufe(1.0, .7); a = ANFANG('Tonarm', 33, haengt=.9); a.rohr(kurve([(0, 0, 0), (-.010, -.12, .017), (-.055, -.215, .010), (-.070, -.232, -.023)], tauQ(6, 3)), [.0085, .0070, .0070, .0060], 'gold', tauQ(12, 6), spitz=False); a.dreh([(0, -.013), (.017, -.011), (.020, -.004), (.020, .006), (.016, .011), (0, .013)], 'gold', tauQ(24, 10), T(-.070, -.234, -.023, 0, 0, pi / 2)); bildscheibe(a, .013, 'perlmutt', T(-.0835, -.234, -.023, 0, 0, -pi / 2), tauQ(20, 9)); a.rohr([(-.070, -.238, -.040), (-.072, -.241, -.047)], .0015, 'gstahl', 5) if PC else None; kugel(a, .017, 'gold', M1, tauQ(18, 8), k=tauQ(10, 6)); a.dreh([(.013, 0), (.016, .004), (.016, .030), (.010, .036), (0, .037)], 'gold', tauQ(16, 8), T(0, .0, 0, 0, -RX))
fein.stufe(1.0, .7); a = ANFANG('Kurbel', 34, haengt=.9); a.rohr(kurve([(-.012, 0, 0), (.036, 0, 0), (.046, 0, .010), (.046, 0, .052), (.054, 0, .060), (.092, 0, .060)], tauQ(4, 2)), .0062, 'gold', tauQ(10, 6), spitz=False); a.dreh([(.007, .060), (.012, .064), (.015, .076), (.012, .092), (.015, .108), (.011, .120), (0, .122)], 'nuss_h', tauQ(18, 8), T(0, 0, .060, 0, 0, pi / 2)); a.dreh([(.0095, -.004), (.0105, 0), (.0095, .004)], 'gold', tauQ(14, 7), T(.012, 0, 0, 0, 0, pi / 2))

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fund2.py'), encoding='utf8').read())
import teilen; _back = _st.backe; _st.backe = lambda *a, **k: (teilen.folgen(BAUTEN), _back(*a, **k))[1]   # vor dem Backen: gleiche Stücke teilen sich ihren Bildplatz
teilen.FERN = [(r'FS_(Teetasse|Teekanne|Note_|Mondscheibe|Eulenaugen|Schallplatte|Fisch_)', 1.35), (r'FS_(Zeiger|Pendel|Uhrgewicht|Trichter|Tonarm|Kurbel|Teeservice|Strick|Nadel)', 1.15), (r'FS_', 1.0)]
# Zusammenbau wie im Spiel für ein Probebild: P=Harfe,Standuhr,… python3 fund.py probe
G_ = lambda x=0, y=0, z=0, rot=0, s=1: T(x, -z, y, rot, 0, 0, s)
BAU = dict(Harfe=[('Harfe',)] + [(f'Saite_{i + 1}', x, z, 0) for i, (x, z) in enumerate(SAITENORT)] + [('Note_1', -.02, 1.02, .16), ('Note_2', .16, 1.30, .14), ('Note_3', -.2, 1.35, .1), ('Note_1', .06, 1.66, .08)],
    Standuhr=[('Standuhr',), ('Mondscheibe', 0, 1.83, .172), ('Zeiger_gross', 0, 1.83, .192), ('Zeiger_klein', 0, 1.83, .186), ('Pendel', 0, 1.47, .03), ('Uhrgewicht', -.115, 1.12, -.03), ('Uhrgewicht', .115, 1.2, -.03), ('Eulenaugen', 0, 1.435, .149)],
    Grammophon=[('Grammophon',), ('Schallplatte', -.01, .196, .02), ('Trichter', -.02, .54, -.10), ('Tonarm', .14, .262, -.14), ('Kurbel', .195, .10, .05), ('Note_2', -.22, .86, .24), ('Note_1', -.34, 1.02, .34), ('Note_3', -.1, 1.06, .30)], **BAU2)
def probe_():
    W_ = os.environ.get('P', 'Harfe').split(','); b = {n: 1.2 for n in BAU}; n = len(W_); wi = float(os.environ.get('W', '0.35')); ab = float(os.environ.get('AB', '3.2')); hz = float(os.environ.get('HZ', '1.0')); br = float(os.environ.get('BR', '1.3'))
    def szene():
        for i, w in enumerate(W_):
            for t in BAU[w]: stelle('FS_' + t[0], T((i - (n - 1) / 2) * br, 0, 0, wi) @ G_(*t[1:]))
    probe(os.environ.get('BILD_', 'probe.jpg'), szene, (0, -ab, hz + ab * .16), (0, 0, hz), int(os.environ.get('B', '1500')), int(os.environ.get('H', '1000')), 24, float(os.environ.get('MM', '40')))
if sys.argv[1:] == ['probe']: _w = {'FS_' + t[0] for w in os.environ.get('P', 'Harfe').split(',') for t in BAU[w]}; BAUTEN[:] = [b for b in BAUTEN if b.name in _w]
if __name__ == '__main__': fertig('FS', 'fs', 2048 if Q else 4096, probe_=probe_)
