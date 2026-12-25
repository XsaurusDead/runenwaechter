# Stoffe und Formen für die Fundstücke der Wüste (wueste.py). Setzt auf die Stoffe der Wiese auf (tools/wiesenwerk/wstoffe.py).
import sys, os; sys.path.insert(0, os.environ.get('WIESE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'wiesenwerk'))
from wstoffe import *
import wstoffe as _w, numpy as np
from mathutils import Quaternion
niete = fein.niete
ANFANG = lambda n, saat, **k: Bau('WK_' + n, saat, **k)
g_ = lambda x, y, z: V((x, -z, y))   # Spielkoordinaten (y hoch, z nach vorn) -> hier
glatt01 = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
farb = lambda h: np.array(hexrgb(h), float) / 255
def rampe_(L, t):   # Farben [(Stelle, Farbe), …] über das Feld t
    s = [p for p, _ in L]; C = np.array([farb(c) for _, c in L]); return np.stack([np.interp(t, s, C[:, k]) for k in range(3)], -1)

# ---- Bilder
def rippenbild(L, n=256, h=256):   # eine Rippe breit, ein Dornenpolster hoch: dunkle Furche, heller Kamm, in der Mitte das Polster mit Stern aus Dornen
    y, x = np.mgrid[0:h, 0:n] / n; k = 0.5 - 0.5 * np.cos(tau * x); r = rausch2(h, n, 4, 4, 3); st = rausch2(h, n, 40, 3, 5); F = rampe_(L, np.clip(k * 0.86 + 0.16 * (r - 0.5) + 0.12 * (st - 0.5), 0, 1)); H = 0.35 * k + 0.15 * st
    d = np.hypot(x - 0.5, y - 0.5); w = np.arctan2(y - 0.5, x - 0.5); m = glatt01((0.085 - d) / 0.03); dorn = glatt01((0.030 * (1 - d / 0.40) - np.abs(np.sin(w * 4 + 0.35)) * d * 0.25) / 0.010) * (d < 0.38); schatten = glatt01((0.17 - d) / 0.12)
    F = F * (1 - 0.42 * schatten[..., None]); F = F * (1 - m[..., None]) + farb('d8b47c') * m[..., None]; F = F * (1 - dorn[..., None]) + farb('fff0c4') * dorn[..., None]; return np.clip(F, 0, 1), H + 0.4 * m + 0.6 * dorn
def scheibenbild(n=256):   # Feigenkaktus: Polster im Rautenmuster, zwei je Kachel
    y, x = np.mgrid[0:n, 0:n] / n; r = rausch2(n, n, 3, 3, 7); f = rausch2(n, n, 24, 24, 8); F = rampe_([(0, '2f7a48'), (0.5, '5aa052'), (1, '94c868')], np.clip(0.5 + 0.7 * (r - 0.5) + 0.25 * (f - 0.5), 0, 1)); H = 0.2 * f
    for cx, cy in ((0.25, 0.25), (0.75, 0.75)):
        dx, dy = x - cx, y - cy; d = np.hypot(dx, dy); w = np.arctan2(dy, dx); m = glatt01((0.045 - d) / 0.02); s = glatt01((0.13 - d) / 0.10); q = glatt01((0.016 * (1 - d / 0.19) - np.abs(np.sin(w * 2.5 + 0.6)) * d * 0.2) / 0.006) * (d < 0.18); F = F * (1 - 0.35 * s[..., None]); F = F * (1 - m[..., None]) + farb('b08848') * m[..., None]; F = F * (1 - q[..., None]) + farb('fff2cc') * q[..., None]; H = H + 0.4 * m + 0.6 * q
    return np.clip(F, 0, 1), H
def blattbild(L, n=128, adern=5):   # Blütenblatt: vom Grund zur Spitze, feine Adern
    y, x = np.mgrid[0:n, 0:n] / n; t = 1 - y; a = np.abs(np.sin((x - 0.5) * pi * adern / (0.35 + 0.65 * t))); return np.clip(rampe_(L, np.clip(t + 0.05 * (rausch2(n, n, 6, 6, 2) - 0.5), 0, 1)) * (0.90 + 0.10 * a[..., None]), 0, 1), 0.3 * a
def krugbild(grund, zier, zier2, n=512):   # Bemalung eines Kruges: v = Höhe; Bänder, Zickzack, Punkte, Wellen
    y, x = np.mgrid[0:n, 0:n] / n; v = 1 - y; F = np.ones((n, n, 1)) * farb(grund) * (0.88 + 0.22 * rausch2(n, n, 6, 12, 3)[..., None]); H = np.zeros((n, n)) + 0.1 * rausch2(n, n, 2, 60, 4)
    def leg(m, c, h=0.3): nonlocal F, H; m = glatt01(m); q = m * (0.80 + 0.35 * rausch2(n, n, 30, 30, 9)); q = np.clip(q, 0, 1); F = F * (1 - q[..., None]) + farb(c) * q[..., None]; H = H + h * m
    band = lambda a, b: (np.minimum(v - a, b - v)) / 0.004 + 0.5
    z = lambda f, a: a * np.abs(((x * f) % 1) * 2 - 1)
    leg(band(0.36, 0.72), zier); leg(band(0.375, 0.39), grund); leg(band(0.69, 0.705), grund); leg((0.010 - np.abs(v - 0.43 - z(8, 0.085))) / 0.004, zier2); leg((0.010 - np.abs(v - 0.575 - z(8, 0.085))) / 0.004, zier2)
    dx, dy = ((x * 8 + 0.5) % 1 - 0.5) / 8, v - 0.547; leg((0.017 - np.hypot(dx * 1.6, dy)) / 0.004, grund); leg((0.008 - np.abs(v - 0.79 - 0.018 * np.sin(x * tau * 8))) / 0.004, zier2); leg(band(0.83, 0.845), zier); leg(band(0.20, 0.215), zier2); leg(band(0.17, 0.18), zier); return np.clip(F, 0, 1), H
def knuepfteppich(n=1024, h=796):   # Perserteppich: Randborte, Rautenband, Mittelstern mit Ranken; ganze Fläche ein Bild
    y, x = np.mgrid[0:h, 0:n]; X, Y = x / n * 2.7, y / h * 2.1; ra = np.minimum(np.minimum(X, 2.7 - X), np.minimum(Y, 2.1 - Y)); rot, blau, tk, gold_, cr, dkl = (farb(c) for c in ('a8202c', '1c2c64', '1f8c8c', 'e0a840', 'f2e2bc', '4c0e1c')); F = np.ones((h, n, 3)) * rot; px = 2.7 / n
    def leg(m, c): nonlocal F; q = np.clip(m, 0, 1)[..., None]; F = F * (1 - q) + c * q
    k = lambda d: d / px * 0.7 + 0.5
    lauf_ = np.where((np.minimum(X, 2.7 - X) < np.minimum(Y, 2.1 - Y)), Y, X)
    leg(k(0.34 - ra), blau); leg(k(0.012 - np.abs(ra - 0.34)), gold_); leg(k(0.045 - ra), dkl); leg(k(0.010 - np.abs(ra - 0.055)), gold_); q = (lauf_ / 0.15) % 1 - 0.5; leg(k(0.060 - (np.abs(q * 0.15) + np.abs(ra - 0.195))), cr); leg(k(0.040 - (np.abs(q * 0.15) + np.abs(ra - 0.195))), rot); leg(k(0.018 - (np.abs(q * 0.15) + np.abs(ra - 0.195))), gold_)
    q2 = ((lauf_ / 0.075) % 1 - 0.5) * 0.075; leg(k(0.013 - np.hypot(q2, ra - 0.095)), tk); leg(k(0.013 - np.hypot(q2, ra - 0.295)), tk); mx, my = X - 1.35, Y - 1.05; R, W = np.hypot(mx * 0.86, my), np.arctan2(my, mx * 0.86)
    for r0, c, f, a in ((0.66, blau, 8, 0.07), (0.62, gold_, 8, 0.07), (0.60, tk, 8, 0.07), (0.44, gold_, 16, 0.03), (0.42, cr, 16, 0.03), (0.30, rot, 8, 0.05), (0.18, gold_, 8, 0.03), (0.15, blau, 8, 0.03), (0.06, gold_, 1, 0)): leg(k(r0 + a * np.cos(W * f) - R), c)
    for i in range(8): w = tau * (i + 0.5) / 8; leg(k(0.045 - np.hypot(mx * 0.86 - 0.52 * math.cos(w), my - 0.52 * math.sin(w))), gold_); leg(k(0.024 - np.hypot(mx * 0.86 - 0.52 * math.cos(w), my - 0.52 * math.sin(w))), rot)
    for sx in (-1, 1):
        for sy in (-1, 1): ex, ey = mx - sx * 0.86, my - sy * 0.58; r = np.hypot(ex, ey); w = np.arctan2(ey, ex); leg(k(0.17 + 0.04 * np.cos(w * 6) - r), gold_); leg(k(0.145 + 0.035 * np.cos(w * 6) - r), blau); leg(k(0.06 + 0.02 * np.cos(w * 6) - r), cr)
    kn = 0.90 + 0.10 * np.sin(x * pi / 2.0) * np.sin(y * pi / 2.0); F = F * kn[..., None] * (0.88 + 0.2 * rausch2(h, n, 90, 10, 5)[..., None]); return np.clip(F, 0, 1), 0.5 + 0.5 * np.sin(y * pi / 2.0)
def mosaikbild(n=512):   # runde Tischplatte: Stern aus Kacheln
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1; R, W = np.hypot(x, y), np.arctan2(y, x); F = np.ones((n, n, 3)) * farb('f2e4c0'); f = lambda d: np.clip(d * n / 2 + 0.5, 0, 1)[..., None]
    for r0, a, m, c in ((0.97, 0, 1, '1f3a7c'), (0.90, 0, 1, 'f2e4c0'), (0.86, 0.05, 12, '1f8c98'), (0.70, 0.10, 8, 'e0a840'), (0.62, 0.10, 8, 'b83426'), (0.44, 0.10, 8, 'f2e4c0'), (0.34, 0.08, 8, '1f3a7c'), (0.15, 0.03, 8, 'e0a840')): q = f(r0 + a * (2 * np.abs(((W * m / tau) % 1) * 2 - 1) - 1) - R); F = F * (1 - q) + farb(c) * q
    fu = np.minimum(np.abs(((R * 9) % 1) - 0.5), 9); fuge_ = np.clip((np.abs(((R * 9) % 1) - 0.0) - 0.05) * 12, 0, 1) * np.clip((np.abs(((W * 24 / tau) % 1) - 0.0) * np.maximum(R, 0.15) - 0.02) * 30, 0, 1); return np.clip(F * (0.72 + 0.28 * fuge_[..., None]), 0, 1), fuge_
def friesbild(n=1024, h=128):   # Armreif der Hand: Lapis mit goldenen Zeichen
    q = Z.Blatt(n, h); [q.linie([(0, t), (1, t)], 0.05) for t in (0.10, 0.90)]; [Z.rune(q, (i * 3 + 1) % 12, (i + 0.5) / 14, 0.5, 0.058, 0.011, 0) for i in range(14)]; return q.feld(1.2)

# ---- Stoffe
KB = dict(stueck=0.10, koerner=0.2, kante=('f0ffd0', 0.16), fuge=('06180c', 0.80), fugenweite=0.30, relief=0.7, tiefe=0.012)
def bildstoff(n, FH, tiefe=0.6, **k): F, H = FH; stoff(n, EI, 1.0, **{**dict(stueck=0, koerner=0, kante=('ffffff', 0.1), fuge=('181008', 0.75), fugenweite=0.25, relief=0.5, tiefe=0.008), **k}, gemaelde=dict(farbe=buntbild('f_' + n, F), hoehe=bild('h_' + n, H), tiefe=tiefe, rand='REPEAT'))
bildstoff('kakt', rippenbild([(0, '0e3c2a'), (0.35, '1f6a40'), (0.75, '559c4c'), (1, '96c866')]), **{k: v for k, v in KB.items() if k not in ('stueck', 'koerner')}); bildstoff('kakt_b', rippenbild([(0, '123f40'), (0.35, '2a7468'), (0.75, '66ac94'), (1, 'aadcc0')]), fuge=('061818', 0.8), relief=0.7); bildstoff('feige', scheibenbild(), fuge=('082010', 0.8), relief=0.6)
for n, L in (('kb_w', [(0, 'e8c84c'), (0.3, 'fff2cc'), (1, 'ffffff')]), ('kb_p', [(0, 'fff0a0'), (0.28, 'e8589c'), (0.8, 'd0246c'), (1, 'f07cb0')]), ('kb_o', [(0, 'ffe070'), (0.35, 'f8902c'), (1, 'e4501c')]), ('kb_g', [(0, 'd87c10'), (0.3, 'f8bc28'), (1, 'fff08c')]), ('kb_l', [(0, 'fff4c0'), (0.3, 'a884ec'), (1, '6c50d0')])): bildstoff(n, blattbild(L), fuge=('3c1008', 0.55), fugenweite=0.08, relief=0.3, tiefe=0.004)
stoff('staub', [(0, 'e8a020'), (1, 'ffe878')], 6.0, stueck=0.2, fuge=('6c3400', 0.7), fugenweite=0.05, relief=0.8); stoff('dorn', [(0, 'e8c47c'), (1, 'fff4d0')], 4.0, stueck=0.2, relief=0.1); stoff('wolle', [(0, 'c8a868'), (1, 'f8ecc4')], 8.0, relief=1.2, tiefe=0.01, fuge=('5c4018', 0.7), fugenweite=0.06)
stoff('frucht', [(0, '9c1438'), (0.5, 'd42c44'), (1, 'f87458')], 3.0, stueck=0.5, ton=0.05, kante=('ffd0b0', 0.4), fuge=('38040c', 0.7), fugenweite=0.08, relief=0.3)
stoff('sandh', [(0, 'c09058'), (0.5, 'd8aa70'), (1, 'ecc68c')], 2.4, stueck=0.0, koerner=0.5, streck=(1, 1, 2.0), kante=('fff0cc', 0.10), fuge=('5c3414', 0.70), fugenweite=0.35, relief=0.5, tiefe=0.03)
SD = ('d0a068', 'e8c088', 0.16, 0.3); stoff('sandst', [(0, 'a4683c'), (0.4, 'c88c56'), (0.75, 'e0ac74'), (1, 'f4d09c')], 1.2, stueck=0.25, streck=(1, 1, 2.6), kante=('fff0cc', 0.5), kantenweite=0.03, fuge=('3c1c0c', 0.85), fugenweite=0.35, relief=0.9, tiefe=0.04, belag=SD, ader=('7c4828', 0.03, 0.45, 1.4))
stoff('handst', [(0, 'a8764a'), (0.4, 'cc9a68'), (0.75, 'e4ba86'), (1, 'f8dcac')], 0.9, stueck=0.0, streck=(1, 1, 1.6), kante=('fff4d8', 0.45), kantenweite=0.04, fuge=('40200e', 0.85), fugenweite=0.5, relief=1.0, tiefe=0.05, belag=('d4a870', 'ecc890', 0.12, 0.3), ader=('7c4c2c', 0.012, 0.45, 0.8))
RO = dict(stueck=0.20, koerner=0.45, kante=('f8dcb0', 0.45), kantenweite=0.02, fuge=('1c0c06', 0.85), fugenweite=0.25, relief=1.0, tiefe=0.035); stoff('drinde', [(0, '6c4428'), (0.45, 'a4744c'), (0.8, 'cc9c70'), (1, 'e8c69c')], 1.6, streck=(3.2, 3.2, 0.8), ader=('3c2010', 0.05, 0.7, 1.4), **RO)
stoff('dblatt', [(0, '1c5c44'), (0.4, '3c8c58'), (0.75, '7cb868'), (1, 'cce694')], 1.6, streck=(1, 1, 1), stueck=0.7, kante=('f0ffc0', 0.45), kantenweite=0.012, fuge=('08201c', 0.8), fugenweite=0.30, relief=0.4, tiefe=0.008); stoff('wgras', [(0, '5c7a3c'), (0.5, 'a4b458'), (1, 'ecdc90')], 3.0, stueck=0.9, relief=0.2); stoff('wstengel', [(0, '3c7a3c'), (1, '9ac860')], 3.0, relief=0.3)
stoff('dorr', [(0, '7c5428'), (0.45, 'b48848'), (0.8, 'dcb670'), (1, 'f4dca0')], 3.0, streck=(1, 1, 1), stueck=0.8, kante=('fff0c8', 0.4), kantenweite=0.006, fuge=('241004', 0.9), fugenweite=0.16, relief=0.7, tiefe=0.006)
ZH = [(0, '542c18'), (0.4, '8a5230'), (0.75, 'b47c4c'), (1, 'd8a878')]; sz = dict(stueck=0.45, koerner=0.45, kante=('f4d4a0', 0.55), kantenweite=0.02, fuge=('140804', 0.88), fugenweite=0.28, relief=0.8, tiefe=0.022, ader=('2c1408', 0.035, 0.45, 1.5)); stoff('schiff', ZH, 1.4, streck=(0.24, 2.4, 2.4), **sz); stoff('schiff_z', ZH, 1.4, streck=(2.4, 2.4, 0.24), **sz); stoff('schiff_y', ZH, 1.4, streck=(2.4, 0.24, 2.4), **sz)
fl_ = lambda n, r: stoff(n, r, 1.4, streck=(0.24, 2.4, 2.4), stueck=0.25, koerner=0.5, kante=('c89860', 0.8), kantenweite=0.03, fuge=('140804', 0.85), fugenweite=0.25, relief=0.8, tiefe=0.022, ader=('8a5a34', 0.03, 0.35, 1.6)); fl_('plank_r', [(0, '7c2018'), (0.5, 'b03c28'), (1, 'd46848')]); fl_('plank_t', [(0, '12545c'), (0.5, '24848c'), (1, '5cb4b0')]); fl_('plank_c', [(0, 'c0a070'), (0.5, 'e4cc9c'), (1, 'f8ecc8')])
stoff('ton', [(0, 'a04c28'), (0.5, 'cc7444'), (1, 'eca070')], 2.4, stueck=0.10, streck=(0.6, 0.6, 4.0), kante=('ffd0a8', 0.45), kantenweite=0.012, fuge=('3c1408', 0.8), fugenweite=0.15, relief=0.5, tiefe=0.008); stoff('tonnass', [(0, '6c3420'), (0.5, '94502c'), (1, 'bc7448')], 2.4, stueck=0.05, streck=(0.5, 0.5, 5.0), kante=('f0b890', 0.5), kantenweite=0.02, fuge=('280c04', 0.8), fugenweite=0.15, relief=0.5, tiefe=0.008)
bildstoff('krug_t', krugbild('cc7444', 'f0dcb0', '7c2c18'), kante=('ffd8b0', 0.35)); bildstoff('krug_b', krugbild('1e3c84', 'f0dcac', 'e0a63c'), kante=('b8ccff', 0.35)); bildstoff('krug_k', krugbild('1c8a88', 'f4e6c0', 'b8402c'), kante=('d0fff0', 0.35)); bildstoff('krug_r', krugbild('b43428', 'f4deb0', '1e3c74'), kante=('ffd0b8', 0.35))
F_, H_ = knuepfteppich(); stoff('teppich', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0.1), fuge=('180808', 0.7), fugenweite=0.15, relief=0.35, tiefe=0.004, gemaelde=dict(farbe=buntbild('f_tep', F_), hoehe=bild('h_tep', H_), tiefe=0.5, rand='EXTEND')); F_, H_ = mosaikbild(); stoff('mosaik', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0.2), fuge=('241008', 0.75), fugenweite=0.15, relief=0.4, tiefe=0.004, gemaelde=dict(farbe=buntbild('f_mos', F_), hoehe=bild('h_mos', H_), tiefe=0.6, rand='EXTEND'))
stoff('fries', [(0, '142050'), (0.5, '20347c'), (1, '3c58b0')], 1.6, kante=('a8c0ff', 0.4), fuge=('04081c', 0.8), relief=0.5, tiefe=0.012, gravur=dict(bild=bild('g_fries', friesbild()), farbe='f4c85c', tiefe=-0.8, deck=0.95))
stoff('sonne', [(0, 'ff8c1c'), (0.5, 'ffb83c'), (1, 'fff0a0')], 1.6, stueck=0.4, kante=('fffbe0', 0.7), kantenweite=0.03, relief=0.2, fuge=('b04808', 0.3), glut=('ff7c14', 'ffd468')); stoff('scherbe', [(0, 'ffa42c'), (1, 'ffe48c')], 3.0, stueck=0.6, kante=('ffffff', 0.7), kantenweite=0.008, relief=0.1, glut=('e07818', 'ffc858')); stoff('blutrot', [(0, 'a01428'), (1, 'f0604c')], 3.0, kante=('ffd8d0', 0.7), kantenweite=0.008, relief=0.1, glut=('480810', '8c2418')); stoff('tee_', [(0, '8c3c10'), (1, 'd08030')], 3.0, relief=0.1, glut=('401804', '5c2408')); stoff('wasser', [(0, '1c7c90'), (1, '8ce0dc')], 2.0, relief=0.3, glut=('082c34', '1c5c60'))
for n, r in (('perl_t', ('10706c', '58ccc0')), ('perl_b', ('1c2c7c', '6484e0')), ('perl_r', ('a02420', 'f07858')), ('feder_t', ('14706c', '6cd4c4')), ('feder_r', ('a83020', 'f4946c')), ('feder_w', ('d8c8a4', 'fffbf0'))): stoff(n, [(0, r[0]), (1, r[1])], 4.0, stueck=0.3, kante=('ffffff', 0.45), kantenweite=0.006, fuge=('10080c', 0.7), fugenweite=0.04, relief=0.25)
stoff('dattel', [(0, '3c1408'), (1, '8c4420')], 5.0, stueck=0.5, kante=('e8a070', 0.4), kantenweite=0.006, fuge=('100402', 0.8), fugenweite=0.04, relief=0.8); stoff('orange', [(0, 'd8640c'), (1, 'ffa838')], 6.0, stueck=0.2, fuge=('501c00', 0.7), fugenweite=0.05, relief=0.6); stoff('moewe', [(0, 'd8dce4'), (1, 'ffffff')], 4.0, kante=('ffffff', 0.4), fuge=('485060', 0.7), fugenweite=0.06, relief=0.4); stoff('mfl', [(0, '707c90'), (1, 'b4c0d0')], 4.0, kante=('ffffff', 0.4), fuge=('283040', 0.7), fugenweite=0.06, relief=0.5)
SCHARF.update(kakt=1.0, kakt_b=1.0, feige=0.9, dorn=0.25, sandh=0.35, sandst=0.7, handst=0.8, teppich=1.7, mosaik=1.8, fries=1.5, schiff=0.62, schiff_y=0.5, schiff_z=0.7, plank_r=0.62, plank_t=0.62, plank_c=0.62, wgras=0.6, dorr=0.55, staub=0.5, tee_=0.6, drinde=0.7)

# ---- Formen
def bahn(P):   # Rahmen ohne Verdrehung entlang der Linie P: Funktion s (0 … Länge) -> (Ort, quer, quer2, Richtung)
    P = [V(p) for p in P]; S_ = [0.0]; [S_.append(S_[-1] + (q - p).length) for p, q in zip(P, P[1:])]; D = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]; x = V((1, 0, 0)); x = (x - D[0] * x.dot(D[0])); x = x.normalized() if x.length > 0.1 else D[0].orthogonal().normalized(); X = [x]
    for d0, d1 in zip(D, D[1:]): x = d0.rotation_difference(d1) @ x; x = (x - d1 * x.dot(d1)).normalized(); X.append(x)
    def f(s):
        j = max(0, min(len(P) - 2, next((k for k in range(len(S_) - 1) if S_[k + 1] >= s), len(P) - 2))); t = max(0.0, min(1.0, (s - S_[j]) / max(1e-9, S_[j + 1] - S_[j]))); d = D[j].lerp(D[j + 1], t).normalized(); x = X[j].lerp(X[j + 1], t); x = (x - d * x.dot(d)).normalized(); return P[j].lerp(P[j + 1], t), x, d.cross(x), d
    return S_[-1], f
def dornen(a, L, l, r=0.0035, je=3, breit=0.7):   # Dornenbüschel an den Punkten [(Ort, Normale)]: schlanke dreikantige Spitzen, gleiche Büschel teilen sich ihr Bild
    for p, n in L:
        def bau():
            b = bmesh.new(); n_ = V(n).normalized(); q = n_.orthogonal().normalized(); o = a.r.uniform(0, 6)
            for k in range(je):
                w = o + tau * k / je; d = (n_ + (Quaternion(n_, w) @ q) * breit * (0.4 if k == 0 else 1) * a.r.uniform(0.7, 1.2)).normalized(); e = d.orthogonal().normalized(); f = d.cross(e); B = [b.verts.new(V(p) + (e * math.cos(t) + f * math.sin(t)) * r) for t in (0, tau / 3, 2 * tau / 3)]; s = b.verts.new(V(p) + d * l * a.r.uniform(0.75, 1.2)); [b.faces.new((B[i], B[(i + 1) % 3], s)) for i in range(3)]
            a.nimm(b, 'dorn')
        stueck(a, bau)
def rippenkoerper(a, P, r, n, tief, mat, kuppel=True, abst=0.12, je=4, zeilen=None, fuss=0.86, dorn=0.0, bis=1.0, wellig=0.03):
    """gerippte Säule entlang P mit runder Kuppe; r = Halbmesser (Zahl oder Funktion der Länge 0 … 1); gibt Bahn, Länge und Halbmesser zurück"""
    L, f = bahn(P); R = r if callable(r) else (lambda t: r); r1 = R(1.0); G_ = L + (r1 * pi / 2 if kuppel else 0); je = tauQ(je, 2); zk = tauQ(7, 3) if kuppel else 0; zl = zeilen or tauQ(max(4, round(L / 0.16)), max(2, round(L / (0.42 if r1 > 0.25 else 0.20)))); nv = zl + zk; kerbe = lambda u: 1 - tief * (0.5 + 0.5 * math.cos(tau * u * n)) ** 0.75
    def F(u, v):
        j = v * nv
        if j <= zl: s = L * j / zl; p, x, y, d = f(s); q = R(s / L) * (1 + wellig * math.sin(s * 9 + n)) * min(1, fuss + (1 - fuss) * s / (0.6 * r1))
        else: t = (j - zl) / zk * pi / 2; p, x, y, d = f(L); q = max(1e-3, r1 * math.cos(t)); p = p + d * r1 * math.sin(t) * 0.95
        w = tau * u; k = kerbe(u) if j <= zl else 1 - (1 - kerbe(u)) * (0.3 + 0.7 * math.cos((j - zl) / zk * pi / 2)); return tuple(p + (x * math.cos(w) + y * math.sin(w)) * q * k)
    def uv(u, v): j = v * nv; s = L * j / zl if j <= zl else L + r1 * (j - zl) / zk * pi / 2; return (u * n, s / abst)
    flaeche(a, F, fein.genau(n * je), fein.genau(nv), mat, None, 0.5, ringu=True, uv=uv)
    if dorn and PC:
        Lp = []; m = int(G_ * bis / abst)
        for j in range(1, m):
            for i in range(n):
                u, v = (i + 0.5) / n, (j + 0.5) * abst; jv = v / L * zl if v <= L else zl + (v - L) / (r1 * pi / 2) * zk
                if jv / nv > 0.985: continue
                p = V(F(u, jv / nv)); o = f(min(v, L))[0] - (V((0, 0, 0)) if v <= L else V((0, 0, 0))); d = (p - o).normalized(); Lp.append((p - d * 0.004, d))
        dornen(a, Lp, dorn, 0.0040, 3)
    return f, L, r1
def kbluete(a, p, d, r, mat, n=9, ringe=2, offen=1.0, mitte='staub', breit=0.42):
    """Kaktusblüte: Kränze aus spitz gerundeten Blättern um ein Büschel Staubfäden; schaut in Richtung d"""
    L = M.Translation(V(p)) @ V(d).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ M.Rotation(a.r.uniform(0, 6), 4, 'Z'); ringe = tauQ(ringe, 1); n = tauQ(n, max(6, n - 1))
    for q in range(ringe):
        for i in range(n):
            w = tau * (i + 0.5 * q) / n + a.r.uniform(-0.06, 0.06); l = r * (1 - 0.22 * q) * a.r.uniform(0.92, 1.08); auf_ = offen * (1.0 - 0.32 * q); W = L @ M.Rotation(w, 4, 'Z')
            def blatt_():
                T_ = tauQ((0.0, 0.35, 0.72, 1.0), (0.0, 0.55, 1.0)); BR = tauQ((0.30, 0.90, 0.92, 0.10), (0.35, 1.0, 0.08)); b = bmesh.new(); uvl = b.loops.layers.uv.new('G'); X = []
                for t, br in zip(T_, BR): x = l * (0.10 + 0.90 * math.sin(auf_ * t * 1.25) / max(0.3, math.sin(auf_ * 1.25)) * min(1, auf_)); z = l * (0.62 * t - 0.42 * auf_ * t * t + 0.10); y = l * breit * br; X.append([(b.verts.new((x, -y, z + 0.10 * y)), (0.0, t)), (b.verts.new((x, 0, z - 0.12 * y)), (0.5, t)), (b.verts.new((x, y, z + 0.10 * y)), (1.0, t))])
                for A, C in zip(X, X[1:]):
                    for k in (0, 1): F_ = (A[k], C[k], C[k + 1], A[k + 1]); fl = b.faces.new([v for v, _ in F_]); [setattr(o[uvl], 'uv', u) for o, (_, u) in zip(fl.loops, F_)]
                a.nimm(b, mat, W)
            stueck(a, blatt_)
    stueck(a, lambda: a.dreh([(r * 0.10, r * 0.02), (r * 0.24, r * 0.16), (r * 0.17, r * 0.26), (0, r * 0.29)], mitte, tauQ(9, 6), L, hart=True, eckig=True))
def wehe(a, r0, r1, h, saat=0, streck=1.0, x=0.0, y=0.0, tiefe=0.16, dreh=0.0):   # flacher Sandhügel, dessen Rand unter dem Boden ausläuft
    c, s = math.cos(dreh), math.sin(dreh)
    def F(u, v): w = tau * u; k = 1 + 0.10 * math.sin(3 * w + saat) + 0.06 * math.sin(5 * w + 2 * saat); q = v ** 0.8; X, Y = r1 * streck * q * k * math.cos(w), r1 * q * k * math.sin(w); z = h * (1 - q ** 1.5) ** 1.4 * (1 + 0.08 * math.sin(X * 9 + saat)) - tiefe * q ** 3 + 0.02 * (1 - q); return (x + X * c - Y * s, y + X * s + Y * c, z)
    flaeche(a, F, fein.genau(tauQ(36, 18)), fein.genau(tauQ(8, 5)), 'sandh', None, 0.5, ringu=True)
def steine_(a, L, mat='sandst'):   # vom Sand rund geschliffene Brocken [(x, z, y, Größe) in Spielkoordinaten]
    for x, y, z, g in L: a.fels((g * a.r.uniform(1.5, 2.1), g * a.r.uniform(1.2, 1.7), g * a.r.uniform(0.9, 1.3)), mat, T(x, -z, y - g * 0.55, a.r.uniform(0, 6), a.r.uniform(-0.2, 0.2), a.r.uniform(-0.2, 0.2)), rau=0.10, fein=tauQ(3, 2 if g > 0.13 else 1), schnitte=3)
KP = [(0.0, 0.0), (0.42, 0.0), (0.46, 0.02), (0.60, 0.10), (0.94, 0.34), (1.0, 0.52), (0.86, 0.72), (0.48, 0.86), (0.40, 0.92), (0.44, 0.97), (0.54, 1.0)]
AM = [(0.0, 0.0), (0.20, 0.0), (0.22, 0.03), (0.42, 0.16), (0.88, 0.48), (1.0, 0.64), (0.84, 0.77), (0.38, 0.86), (0.32, 0.93), (0.42, 0.97), (0.46, 1.0)]
NAPF = [(0.0, 0.0), (0.40, 0.0), (0.42, 0.10), (0.85, 0.55), (1.0, 0.95), (1.02, 1.0)]
def krug(a, L, r, h, mat='krug_t', form=KP, henkel=True, rep=1, n=None, hoehlung=True, hmat=None):
    """gedrehter Krug mit umlaufender Bemalung (Bild: v = Höhe), Hals offen, zwei Henkel"""
    p = rundung([(q * r, z * h) for q, z in form], 60, False, tauQ(18, 6)) if PC else [(q * r, z * h) for q, z in form]; p = [(max(1e-3, q), z) for q, z in p]; n = n or tauQ(max(20, min(40, round(150 * r))), max(8, min(14, round(60 * r)))); m = len(p) - 1
    flaeche(a, lambda u, v: (lambda q, z: (q * math.cos(tau * u), q * math.sin(tau * u), z))(*p[min(m, round(v * m))]), fein.genau(n), fein.genau(m), mat, L, 0.5, ringu=True, uv=lambda u, v: (u * rep, p[min(m, round(v * m))][1] / h * 0.985 + 0.005))
    if hoehlung: rr = form[-1][0] * r; a.dreh([(rr, h), (rr * 0.88, h * 1.005), (form[-3][0] * r * 0.82, h * 0.88)], hmat or 'ton', tauQ(18, 8), L, innen=True); a.dreh([(form[-3][0] * r * 0.84, h * 0.885), (0, h * 0.88)], 'dunkel', tauQ(12, 7), L)
    if henkel:
        hz = [q for q in form if q[1] >= 0.80]; r0 = form[-3][0] * r; r1 = max(q for q, _ in form) * r
        for s in (-1, 1): a.rohr(kurve([L.inverted() @ (L @ V(q)) for q in ((s * r0 * 0.96, 0, h * 0.94), (s * (r0 + 0.42 * r), 0, h * 0.97), (s * (r0 + 0.52 * r), 0, h * 0.86), (s * r1 * 0.80, 0, h * 0.735))], tauQ(4, 2)), r * 0.075, hmat or mat.replace('krug_t', 'ton').replace('krug_b', 'gold').replace('krug_k', 'gold').replace('krug_r', 'ton'), tauQ(8, 5), L, spitz=False)
def lampe_o(a, s=1.0, L=None):
    """orientalische Laterne, hängt an ihrem Ursprung: durchbrochene Messinghaube, bauchiges Glas, Quaste"""
    L = L or M1; n = tauQ(12, 8); D_ = lambda P, m, k=None, **kw: a.dreh([(r * s, z * s) for r, z in P], m, k or n, L, **kw); a.rohr([L @ V((0.028 * s * math.sin(t), 0, -0.03 * s + 0.028 * s * math.cos(t))) for t in (tau * i / 10 for i in range(11))], 0.007 * s, 'gold', 5, spitz=False)
    D_([(0.155, -0.31), (0.160, -0.29), (0.150, -0.275), (0.11, -0.20), (0.055, -0.13), (0.035, -0.10), (0.045, -0.085), (0.02, -0.06), (0, -0.055)], 'gold', tauQ(24, 10)); D_([(0.105, -0.56), (0.150, -0.44), (0.140, -0.31)], 'glas', tauQ(24, 10)); D_([(0, -0.70), (0.02, -0.68), (0.035, -0.64), (0.06, -0.615), (0.115, -0.59), (0.125, -0.565), (0.11, -0.55)], 'gold', tauQ(24, 10))
    for i in range(tauQ(8, 6)): w = tau * i / tauQ(8, 6); a.rohr([L @ (V((r * math.cos(w), r * math.sin(w), z)) * s) for r, z in ((0.112, -0.565), (0.156, -0.44), (0.150, -0.30))], 0.008 * s, 'gold', tauQ(6, 4), spitz=False)
    quaste(a, (0, 0, -0.69 * s), 0.16 * s, 'se_r', L) if PC else D_([(0.012, -0.70), (0.035, -0.84), (0, -0.85)], 'se_r', 5)
def pfosten(a, x, z, h, r=0.055, mat='schiff_z', band='se_b', oben=True, y0=-0.05):   # runder Pfahl mit Stoffbändern und goldenem Knauf; Spielkoordinaten
    n = tauQ(16, 8); a.dreh([(r * 1.12, y0), (r * 1.05, h * 0.3), (r * 0.98, h * 0.7), (r * 0.92, h)], mat, n, T(x, -z, 0, a.r.uniform(0, 3)), hart=True, kante=(lambda w: 1 + 0.035 * math.sin(w * 3 + 1)) if PC else None)
    for t in (0.12, 0.90): a.dreh([(r * 1.04, h * t - 0.055), (r * 1.22, h * t - 0.045), (r * 1.24, h * t), (r * 1.22, h * t + 0.045), (r * 1.02, h * t + 0.055)], band, n, T(x, -z, 0), hart=True); PC and [seilring(a, r * 1.24, h * t + dz, 0.007, 'gold', T(x, -z, 0), 18) for dz in (-0.03, 0.03)]
    if oben: a.dreh([(r * 0.9, 0), (r * 1.30, 0.012), (r * 1.30, 0.03), (r * 0.7, 0.045), (r * 1.25, 0.09), (r * 1.05, 0.14), (r * 0.35, 0.17), (0, 0.20)], 'gold', tauQ(16, 8), T(x, -z, h))
