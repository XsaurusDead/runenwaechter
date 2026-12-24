"""Zwergenhalle (Ebene 3): Zwergenkönig auf seinem Kriegshammer und das Gesicht des Schmelzofens. Ursprung des Königs = Standfläche, des Ofens = Baustein."""
from statue import *
GRANIT = stein('#6b6c70', '#94959a', '#c2c2c4', f=1.2, rau=0.7, kante=0.7, patina='#33343a', saat=4); STAHL = stein('#565c66', '#838b97', '#b8c0ca', f=1.5, rau=0.4, kante=0.9, patina='#23262d', saat=8); BASALT = stein('#17191f', '#2a2d36', '#4a4e5a', f=1.6, rau=0.5, kante=0.7, patina='#08090c', saat=12)
MESSING = metall('#5a3410', '#c4842c', '#ffe09a', patina='#33240f'); PATINA = tuch('#0b3a34', '#1c7263', '#4fb59d', saat=17); KRI = kristall('#0b7a63', '#22c39c', '#c8fff0', glut='#2bffd0', kraft=0.30); BLICK = leucht('#49ffe6', '#123', 1.3)
def bartstoff(dunkel, mittel, hell, fr=1.0):   # Bart aus Stein: gekämmte Rillen entlang der Strähnen macht "fein" je Teil, hier nur Farbe
    return stein(dunkel, mittel, hell, f=1.7, rau=0.35, kante=0.95, patina='#3a3026', saat=22)
BART = bartstoff('#8d8375', '#b9ae9c', '#e8dfcd')

def straehne(s, L, k=0.02, zopf=0, dreh=1.0, dick=1.0):   # Bartsträhne; zopf > 0: geflochten (drei umeinander laufende Stränge)
    K = kurve(L, 6)
    if not zopf: s.kette(K, k=k); return
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K[:, :3], axis=0), axis=1))]; n = int(max(12, l[-1] / 0.035)); t = np.linspace(0, l[-1], n); Q = np.stack([np.interp(t, l, K[:, i]) for i in range(4)], 1); T = norm(np.gradient(Q[:, :3], axis=0)); A = norm(np.cross(T, [0, 0, 1.0])); B = np.cross(T, A)
    for j in range(3): w = TAU * j / 3 + t * zopf * dreh; o = A * (np.sin(w) * Q[:, 3] * 0.62)[:, None] + B * (np.sin(2 * w) * Q[:, 3] * 0.34)[:, None]; s.kette(np.c_[Q[:, :3] + o, Q[:, 3] * 0.52 * dick], k=0.008)

def koenig():
    T = []; neu = lambda *a, **k: (T.append(Teil(*a, **k)), T[-1])[1]; Z = 1.04
    # Stiefel mit Stahlkappe und Bundringen
    s = neu(STAHL, k=0.04, vox=0.015); s.kette([(0.42, 0.17, -0.10, 0.17), (0.44, 0.15, 0.22, 0.175), (0.46, 0.13, 0.48, 0.13)], sx=1.15); s.quader((0.44, 0.045, 0.18), (0.21, 0.05, 0.42), 0.03, (0, 5, 0)); s.kette([(0.42, 0.25, -0.04, 0.19), (0.42, 0.70, -0.02, 0.23), (0.42, 0.98, 0, 0.24)], k=0.05)
    s = neu(MESSING, k=0.01, vox=0.012); [s.dazu(umlauf(lambda y, r=r: r + 0 * y, y - h, y + h, 0.022, 1.0, (0.42, 0, -0.02))) for y, r, h in ((0.86, 0.255, 0.045), (0.36, 0.215, 0.022))]; s.dazu(lambda P: (lambda p: np.maximum(np.maximum(np.abs(ell(p, (0.215, 0.185, 0.215)) - 0.006) - 0.014, 0.05 - P[:, 1]), 0.02 - p[:, 2]))(lok(P, (0.455, 0.13, 0.40), rot(0, 5, 0)))); s.rahmen = ((0.1, 0.0, -0.35), (0.75, 1.0, 0.7)); [s.ei((0.42 + 0.262 * np.sin(w), 0.86, -0.02 + 0.262 * np.cos(w)), 0.021) for w in np.radians([-50, -10, 30, 70])]
    # Schuppenrock und Waffenrock mit Flechtband
    schuppe = lambda P: schuppen(np.arctan2(P[:, 0], P[:, 2]) * 7.0, P[:, 1] * 9.5, 0.020)
    s = neu(STAHL, k=0.03, vox=0.018, fein=schuppe, anteil=0.8); s.dazu(umlauf(lambda y: 0.86 - 0.20 * stufe(y, 0.75, 1.75), 0.74, 1.80, None, 0.72)); s.rahmen = ((0, 0.7, -0.7), (0.92, 1.85, 0.7))
    s = neu(MESSING, k=0.01, vox=0.013); s.dazu(umlauf(lambda y: 0.878 + 0 * y, 0.72, 0.80, 0.022, 0.72)); s.rahmen = ((0, 0.7, -0.7), (0.95, 0.85, 0.7))
    kn = [(0.0, 0.0, 0.13, 0.13), (0.13, 0.13, 0.0, 0.26), (0.0, 0.0, -0.13, 0.13), (-0.13, 0.13, 0.0, 0.26)]; kn = [(a, b + 0.24 * j + 0.55, c, d + 0.24 * j + 0.55) for j in range(4) for a, b, c, d in kn]; rm = lambda P: np.minimum(strecken(P[:, :2], kn) - 0.020, np.abs(np.abs(P[:, 0]) - 0.225) - 0.014)
    s = neu(bemalt(PATINA, rm, '#e6b659', 0.004, 0.006), k=0.01, vox=0.014); s.dazu(lambda P: np.maximum(np.maximum(np.abs(P[:, 2] - (0.655 - 0.10 * stufe(P[:, 1], 0.8, 1.8) - 0.55 * P[:, 0] ** 2 + 0.015 * np.sin(P[:, 0] * 26) * stufe(-P[:, 1], -1.4, -0.6))) * 0.8 - 0.020, np.abs(P[:, 0]) - 0.27), np.maximum(0.42 + 0.45 * np.abs(P[:, 0]) - P[:, 1], P[:, 1] - 1.74))); s.rahmen = ((0, 0.38, 0.4), (0.3, 1.78, 0.75))
    # Leib, Brustplatte, Gürtel mit Schnalle
    s = neu(STAHL, k=0.12, vox=0.018); s.kette([(0, 1.70, 0.0, 0.50), (0, 2.05, 0.02, 0.56), (0, 2.45, 0.02, 0.58), (0, 2.72, -0.04, 0.48)], sx=1.28, sy=0.92); s.kette([(0.40, 2.74, -0.02, 0.26), (0.78, 2.70, -0.02, 0.24)], k=0.15); s.ei((0.27, 2.42, 0.33), (0.30, 0.30, 0.20), (0, 16, -8), k=0.10); bau = s
    s = neu(MESSING, k=0.008, vox=0.012, anteil=1.2); s.dazu(auf(bau, [(0, 2.16, 0.24, 2.10), (0.24, 2.10, 0.52, 2.22), (0.52, 2.22, 0.70, 2.50), (0.70, 2.50, 0.76, 2.80), (0, 2.02, 0.26, 1.96), (0.26, 1.96, 0.58, 2.06)], 0.018, 0.022)); s.rahmen = ((0, 1.6, -0.2), (0.95, 2.95, 0.85)); [s.dazu(auf(bau, [(x, y, x + .001, y)], 0.026, 0.034)) for x, y in ((0.40, 2.155), (0.61, 2.37), (0.13, 2.13))]
    s.dazu(lambda P: np.maximum(np.maximum(np.abs(bau.f(P) - 0.03) - 0.030, np.abs(P[:, 1] - 1.74) - 0.095), -9 + 0 * P[:, 0]))
    s = neu(MESSING, k=0.012, vox=0.011, px=1.3); s.quader((0, 1.74, 0.60), (0.20, 0.17, 0.05), 0.03); s.dazu(praege([(0.02, 1.66, 0.12, 1.74), (0.12, 1.74, 0.02, 1.82), (0.10, 1.66, 0.16, 1.66), (0.10, 1.82, 0.16, 1.82)], 0.016, 0.60, 0.672)); s.dazu(lambda P: np.maximum(np.maximum(np.abs(np.abs(P[:, 0]) - 0.175) - 0.02, np.abs(P[:, 1] - 1.74) - 0.165), np.abs(P[:, 2] - 0.645) - 0.02)); s.dazu(lambda P: np.maximum(np.maximum(np.abs(np.abs(P[:, 1] - 1.74) - 0.148) - 0.018, np.abs(P[:, 0]) - 0.19), np.abs(P[:, 2] - 0.645) - 0.02))
    s = neu(KRI, vox=0.009, px=1.3, spiegel=False); s.dazu(kris((0, 1.74, 0.63), (0, 0, 1), 0.060, 0.07, 0.8, 6, 2, 0.04)); s.rahmen = ((-0.1, 1.64, 0.55), (0.1, 1.84, 0.75))
    # Schulterstücke: drei eckige Platten mit Messingrand und Dornen
    W = (0, 0, -20); C = lambda i: (1.00 + 0.045 * i, 2.80 - 0.135 * i, 0.0); R_ = rot(*W)
    def platte(i, dick, ab, bis): h = (0.36 - 0.015 * i, 0.36, 0.40 - 0.02 * i); return lambda P: (lambda p: np.maximum(np.maximum(np.abs(((np.abs(p[:, 0]) / h[0]) ** 3.4 + (np.abs(np.maximum(p[:, 1], 0)) / h[1]) ** 3.4 + (np.abs(p[:, 2]) / h[2]) ** 3.4 + 1e-9) ** (1 / 3.4) - 1) * 0.36 - dick, ab - p[:, 1]), p[:, 1] - bis))(lok(P, C(i), R_))
    s = neu(STAHL, k=0.012, vox=0.015, anteil=1.2); [s.dazu(platte(i, 0.022, (0.10, 0.02, -0.06)[i], 9), k=0.006) for i in range(3)]; s.rahmen = ((0.5, 2.3, -0.5), (1.55, 3.3, 0.5))
    s = neu(MESSING, k=0.008, vox=0.013, anteil=1.2); [s.dazu(platte(i, 0.034, (0.10, 0.02, -0.06)[i] - 0.02, (0.10, 0.02, -0.06)[i] + 0.030), k=0.004) for i in range(3)]; s.rahmen = ((0.5, 2.3, -0.5), (1.55, 3.45, 0.5)); s.kette([(*(V3(*C(0)) + R_ @ V3(x, 0.33, z)), r) for x, z, r in ((0, 0, 0.10),)] + [(*(V3(*C(0)) + R_ @ V3(0, 0.62, 0)), 0.012)], k=0.03); s.dazu(schale(tuple(V3(*C(0)) + R_ @ V3(0, 0.30, 0)), (0.15, 0.10, 0.15), 0.02, W, 0.02))
    # Arme mit Muskeln, Armschienen, Fäuste um den Hammerstiel
    s = neu(GRANIT, k=0.05, vox=0.016); s.kette([(1.08, 2.62, 0.0, 0.24), (1.20, 2.30, 0.08, 0.235), (1.18, 2.02, 0.22, 0.19)]); s.ei((1.24, 2.33, 0.17), (0.15, 0.22, 0.15), (-20, 0, -14)); s.kette([(1.18, 2.00, 0.24, 0.19), (0.94, 1.90, 0.58, 0.20), (0.62, 1.92, 0.84, 0.155), (0.34, 1.98, 0.99, 0.13)])
    a, b = V3(0.98, 1.91, 0.52), V3(0.52, 1.935, 0.89); ax = norm(b - a); lg = np.linalg.norm(b - a); q_ = lambda P: ((P - a) @ ax, np.linalg.norm(np.cross(P - a, ax), axis=1)); rr = lambda t: 0.245 - 0.055 * t / lg
    zick = lambda P: (lambda t, r: 0.010 * stufe(0.05 - np.abs((t / lg * 5) % 1.0 - 0.5 + 0.22 * np.sin(np.arctan2(P[:, 1] - 1.92, r) * 0)), 0, 0.06))(*q_(P))
    s = neu(MESSING, k=0.01, vox=0.013, fein=zick); s.dazu(lambda P: (lambda t, r: np.maximum(np.abs(r - rr(t)) - 0.018, np.abs(t - lg / 2) - lg / 2))(*q_(P))); [s.dazu(lambda P, t0=t0: (lambda t, r: np.maximum(np.abs(r - rr(t) - 0.012) - 0.026, np.abs(t - t0) - 0.030))(*q_(P))) for t0 in (0.03, lg / 2, lg - 0.03)]; s.rahmen = ((0.4, 1.62, 0.25), (1.25, 2.25, 1.15))
    s = neu(GRANIT, k=0.018, vox=0.0115, px=1.2, anteil=1.4); s.ei((0.235, 1.98, Z), (0.13, 0.175, 0.13), (0, -15, 8))
    for i in range(4): y = 2.115 - 0.088 * i; r = (0.044, 0.050, 0.049, 0.042)[i]; s.kette([(0.27, y + 0.01, Z + 0.07, r), (0.19, y, Z + 0.155, r * 1.05), (0.08, y - 0.006, Z + 0.158, r), (0.025, y - 0.010, Z + 0.115, r * 0.8)], k=0.014)
    s.kette([(0.25, 2.10, Z + 0.0, 0.055), (0.16, 2.205, Z + 0.02, 0.052), (0.06, 2.215, Z + 0.05, 0.042)], k=0.03)
    # Kriegshammer: Kopf mit Runen, Bändern, Schlagflächen
    wp = runenzeile('zot', 0.20, 0.235, (0, 0.34), False); rmaske = lambda P: np.where(P[:, 2] > Z + 0.30, strecken(P[:, :2], wp) - 0.0145, 0.05); wp = [(a_, b_, c_, d_) for a_, b_, c_, d_ in wp]
    s = neu(graviert(STAHL, rmaske, '#35ffd6', 1.4, 0.010, 0.004), k=0.02, vox=0.015, px=1.35, spiegel=False); s.quader((0, 0.34, Z), (0.56, 0.31, 0.335), 0.07); [s.quader((sx * 0.68, 0.34, Z), (0.13, 0.36, 0.385), 0.07, k=0.02) for sx in (-1, 1)]; [s.quader((sx * 0.80, 0.34, Z), (0.05, 0.27, 0.29), 0.05, k=0.03) for sx in (-1, 1)]
    s = neu(MESSING, k=0.012, vox=0.013); s.quader((0.49, 0.34, Z), (0.055, 0.345, 0.37), 0.03); [s.ei((0.49, 0.34 + dy, Z + 0.372), 0.030) for dy in (-0.24, 0, 0.24)]; [s.ei((0.49, 0.688, Z + dz), 0.030) for dz in (-0.2, 0, 0.2)]; s.quader((0, 0.67, Z), (0.16, 0.05, 0.16), 0.03); s.kette([(0, 0.68, Z, 0.13), (0, 0.90, Z, 0.085)]); [s.dazu(umlauf(lambda y, y0=y0: 0.105 - 1.1 * np.abs(y - y0), y0 - 0.05, y0 + 0.05, None, 1.0, (0, 0, Z))) for y0 in (1.05, 1.50, 1.78, 2.30)]; s.rahmen = ((0, 0.0, 0.6), (0.6, 2.4, 1.5))
    s = neu(BASALT, vox=0.013, fein=lambda P: 0.008 * np.abs(np.sin(P[:, 1] * 30 + np.arctan2(P[:, 0], P[:, 2] - Z)))); s.kette([(0, 0.70, Z, 0.075), (0, 2.34, Z, 0.075)])
    s = neu(KRI, vox=0.010, px=1.3, spiegel=False); s.dazu(kris((0, 2.34, Z), (0, 1, 0), 0.105, 0.30, 0.7, 6, 5, 0.03)); s.rahmen = ((-0.15, 2.28, Z - 0.15), (0.15, 2.7, Z + 0.15))
    # Umhang
    def mantel(P):
        y = P[:, 1]; t = np.clip((2.86 - y) / 2.8, 0, 1); a_ = 0.92 + 0.30 * t; b_ = 0.52 + 0.16 * t; w = np.arctan2(P[:, 0] / a_, -(P[:, 2] + 0.02) / b_); fa = 1 + (0.015 + 0.055 * t) * np.sin(w * 10 + 0.5 * np.sin(y * 2)); r = np.hypot(P[:, 0] / a_, (P[:, 2] + 0.02) / b_); return np.maximum(np.maximum(np.abs((r - fa) * b_ * 0.9) - 0.024, (np.abs(w) - 1.72) * 0.5), np.maximum(0.03 - y, y - 2.86))
    s = neu(bemalt(PATINA, lambda P: np.minimum(np.abs(P[:, 1] - 0.14) - 0.022, np.abs(P[:, 1] - 0.205) - 0.008), '#e6b659'), vox=0.02, px=0.7); s.dazu(mantel); s.rahmen = ((0, 0.0, -0.95), (1.4, 2.9, 0.4))
    # Kopf: Wangen, Nase, Brauen, Lider
    K = 3.42
    s = neu(GRANIT, k=0.05, vox=0.012, px=1.5, anteil=1.5); s.ei((0, K + 0.02, 0.0), (0.33, 0.36, 0.34)); s.ei((0, K - 0.16, 0.12), (0.27, 0.22, 0.25)); s.ei((0.17, K - 0.055, 0.265), (0.105, 0.080, 0.085), (0, 25, 10)); s.kette([(0, K + 0.075, 0.325, 0.045), (0, K - 0.03, 0.410, 0.062), (0, K - 0.085, 0.420, 0.078)], k=0.05); s.ei((0.066, K - 0.095, 0.375), (0.048, 0.042, 0.055), k=0.025)
    s.kette([(0.02, K + 0.115, 0.335, 0.045), (0.14, K + 0.135, 0.320, 0.050), (0.27, K + 0.085, 0.215, 0.040)], k=0.045); s.ei((0.140, K + 0.038, 0.335), (0.078, 0.040, 0.07), (0, 20, -10), k=0.02, op=1); s.kette([(0.075, K - 0.005, 0.318, 0.014), (0.15, K - 0.012, 0.308, 0.016), (0.215, K + 0.005, 0.262, 0.013)], k=0.02); s.ei((0.345, K - 0.02, 0.0), (0.05, 0.10, 0.07), (0, 20, 0), k=0.02)
    s = neu(BLICK, vox=0.010, px=0.9, anteil=0.7); s.ei((0.140, K + 0.036, 0.272), (0.066, 0.036, 0.045), (0, 20, -10))
    s = neu(BART, k=0.02, vox=0.012, px=1.2, anteil=1.0, fein=lambda P: 0.006 * np.sin(P[:, 0] * 90 + 40 * P[:, 1])); [s.kette([(0.02 + 0.045 * i, K + 0.135 + 0.012 * i, 0.375 - 0.012 * i, 0.028), (0.07 + 0.048 * i, K + 0.175 + 0.006 * i - 0.010 * i * i / 3, 0.365 - 0.030 * i, 0.030), (0.12 + 0.050 * i, K + 0.185 - 0.022 * i, 0.330 - 0.040 * i, 0.010)], k=0.014) for i in range(5)]
    # Bart: gekämmte Lagen, Schnurrbart, drei geflochtene Zöpfe mit Messinghülsen
    s = neu(BART, k=0.022, vox=0.0135, px=1.25, anteil=2.2)
    s.kette([(0, K - 0.20, 0.22, 0.15), (0, K - 0.45, 0.29, 0.155), (0, K - 0.75, 0.36, 0.12), (0, K - 1.0, 0.42, 0.06)], sx=1.35, sy=0.7, k=0.05)
    for lage, (n, y0, l, b0, z0) in enumerate(((7, -0.10, 0.62, 0.33, 0.20), (7, -0.20, 0.86, 0.29, 0.285), (6, -0.27, 1.02, 0.22, 0.345), (5, -0.30, 1.18, 0.15, 0.39))):
        for i in range(n):
            u = (i + 0.5 * (lage % 2)) / (n - 0.5); x = b0 * u + 0.012; e = 1 - 0.42 * u ** 1.5; w = 0.05 * np.sin(i * 2.1 + lage)
            straehne(s, [(x * 0.86, K + y0 + 0.10 * u, z0 - 0.17 * u ** 2, 0.030), (x * 1.18 + 0.02, K + y0 - l * e * 0.30, z0 + 0.12 - 0.12 * u ** 2, 0.045), (x * 1.10 + w, K + y0 - l * e * 0.66, z0 + 0.15 - 0.12 * u ** 2, 0.038), (x * 0.80 + 0.5 * w, K + y0 - l * e, z0 + 0.12 - 0.10 * u ** 2, 0.008)], 0.012)
    s.kamm(40, 0.005)
    s = neu(BART, k=0.014, vox=0.0115, px=1.35, anteil=1.5); [straehne(s, [(0.02 + 0.012 * j, K - 0.135 - 0.016 * j, 0.432 - 0.012 * j, 0.026), (0.13 + 0.01 * j, K - 0.150 - 0.030 * j, 0.420 - 0.008 * j, 0.040), (0.27, K - 0.235 - 0.036 * j, 0.350, 0.036), (0.355 + 0.012 * j, K - 0.40 - 0.02 * j, 0.320, 0.026), (0.40 + 0.02 * j, K - 0.56 + 0.05 * j, 0.350, 0.007)], 0.01) for j in range(3)]; bz = s
    straehne(s, [(0.24, K - 0.28, 0.33, 0.055), (0.34, K - 0.62, 0.45, 0.078), (0.37, K - 0.92, 0.52, 0.070), (0.36, K - 1.18, 0.56, 0.055)], zopf=26); s.kette([(0.36, K - 1.21, 0.565, 0.045), (0.365, K - 1.30, 0.575, 0.055), (0.36, K - 1.42, 0.575, 0.010)], k=0.02); s.kamm(46, 0.0045)
    s = neu(BART, k=0.014, vox=0.0115, px=1.35, spiegel=False, anteil=1.3); straehne(s, [(0, K - 0.50, 0.56, 0.085), (0, K - 0.80, 0.63, 0.100), (0, K - 0.98, 0.67, 0.090)], zopf=24); s.kamm(46, 0.0045)
    s = neu(MESSING, k=0.01, vox=0.011, px=1.2); [s.dazu(lambda P, c=V3(*c), a_=norm(V3(*a_)), r=r, h=h: (lambda t, q: np.minimum(np.maximum(np.abs(q - r) - 0.016, np.abs(t) - h), np.maximum(np.abs(q - r - 0.012) - 0.018, np.abs(np.abs(t) - h) - 0.014)))((P - c) @ a_, np.linalg.norm(np.cross(P - c, a_), axis=1))) for c, a_, r, h in (((0.362, K - 1.17, 0.558), (0, -1, 0.15), 0.062, 0.050), ((0, K - 0.455, 0.545), (0, -1, 0.3), 0.105, 0.055))]; s.rahmen = ((0, K - 1.35, 0.3), (0.5, K - 0.3, 0.8))
    # Krone: Reif mit Edelsteinen, Zacken, Hörner
    kr = lambda r, h: umlauf(lambda y: r + 0.10 * (y - K - 0.2), K + h[0], K + h[1], 0.024, 1.04)
    s = neu(MESSING, k=0.012, vox=0.012, px=1.3, anteil=1.5); s.dazu(kr(0.375, (0.17, 0.36))); s.dazu(kr(0.392, (0.165, 0.200))); s.dazu(kr(0.398, (0.335, 0.370))); s.rahmen = ((0, K + 0.1, -0.5), (0.5, K + 1.0, 0.5))
    for i in range(7): w = np.radians(i * 30.0); h = (0.40, 0.22, 0.28, 0.22, 0.28, 0.22, 0.34)[i]; b_ = 0.105 if i % 2 == 0 else 0.080; c = V3(np.sin(w) * 0.388, K + 0.33, np.cos(w) * 0.402); aus = V3(np.sin(w), 0, np.cos(w)); quer = V3(np.cos(w), 0, -np.sin(w)); s.dazu(lambda P, c=c, aus=aus, quer=quer, h=h, b_=b_: (lambda x, y, z: np.maximum(np.maximum(np.abs(z - 0.10 * y) - 0.026 + 0.012 * np.clip(y / h, 0, 1), (np.abs(x) - b_ * (1 - np.clip(y / h, 0, 1)) ** 0.8 * (1 + 0.35 * np.sin(np.clip(y / h, 0, 1) * 3.0))) * 0.8), np.maximum(-y, y - h)))((P - c) @ quer, P[:, 1] - c[1], (P - c) @ aus), k=0.008)
    s.ei((0, K + 0.36, 0), (0.355, 0.20, 0.365)); [s.kette([(np.sin(w) * 0.36, K + 0.36, np.cos(w) * 0.37, 0.022), (np.sin(w) * 0.25, K + 0.52, np.cos(w) * 0.26, 0.022), (0, K + 0.58, 0, 0.022)], k=0.02) for w in np.radians([0, 45, 90, 135, 180])]
    s = neu(KRI, k=0.004, vox=0.0095, px=1.2)
    for i, w in enumerate(np.radians([0, 30, 60, 90, 120, 150, 180])): r = 0.050 if i % 2 == 0 else 0.034; s.dazu(kris((np.sin(w) * 0.392, K + 0.268, np.cos(w) * 0.407), (np.sin(w), 0, np.cos(w)), r, 0.045, 0.7, 6 if i % 2 == 0 else 4, i, 0.03))
    s.rahmen = ((0, K + 0.2, -0.5), (0.5, K + 0.34, 0.5))
    Ho = kurve([(0.36, K + 0.22, 0.0, 0.115), (0.58, K + 0.20, 0.02, 0.120), (0.80, K + 0.30, 0.09, 0.105), (0.93, K + 0.54, 0.18, 0.080), (0.90, K + 0.82, 0.26, 0.050), (0.78, K + 1.02, 0.30, 0.012)], 6); lw = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Ho[:, :3], axis=0), axis=1))]
    def ringe(P): q = laengs(P, Ho); return 0.008 * (0.5 + 0.5 * np.sin(q * 62 + 0.8 * nz(P, 6, 3, 2))) * stufe(-q, -lw[-1] * 0.92, -lw[-1] * 0.5)
    s = neu(stein('#6d6050', '#b3a48a', '#f0e6cf', f=1.6, rau=0.3, kante=0.8, patina='#33291d', saat=31), k=0.03, vox=0.013, px=1.1, fein=ringe); s.kette(Ho)
    s = neu(MESSING, k=0.01, vox=0.012); s.dazu(lambda P: (lambda t, q: np.maximum(np.abs(q - 0.128) - 0.018, np.abs(t) - 0.055))((P - V3(0.46, K + 0.21, 0.005)) @ norm(V3(1, -0.02, 0.05)), np.linalg.norm(np.cross(P - V3(0.46, K + 0.21, 0.005), norm(V3(1, -0.02, 0.05))), axis=1))); s.rahmen = ((0.36, K, -0.2), (0.58, K + 0.42, 0.2)); s.kette([tuple(Ho[-5]), tuple(Ho[-3] * [1, 1, 1, 1.15]), tuple(Ho[-1] * [1, 1, 1, 1.1])]); return T

def ofen():   # Gesicht über dem Feuermund; Mundrahmen (|x| < 1,44, y 1,05–2,94, z bis 1,16), Glut und Gussstrahl gehören zum Baustein
    T = []; neu = lambda *a, **k: (T.append(Teil(*a, **k)), T[-1])[1]; hinten = lambda P: -0.01 - P[:, 2]
    def hitze(P): r = np.hypot(np.maximum(np.abs(P[:, 0]) - 1.2, 0), np.maximum(P[:, 1] - 2.75, 0)) + 0.9 * stufe(-np.hypot((P[:, 0] - 0.7) / 1.3, P[:, 1] - 3.95), -0.62, -0.30); w = P + 0.10 * nz(P, 2.2, 41, 2)[:, None]; z = zellen(w, 2.6, 43); return (z[:, 1] - z[:, 0]) * 0.18 - 0.012 + 0.050 * stufe(r, 0.25, 1.25)
    HAUT = graviert(stein('#5b5550', '#8d8780', '#c4beb4', f=0.8, rau=1.1, kante=0.75, patina='#2a2320', saat=51), hitze, '#ff7a22', 0.85, 0.020, 0.010, '#1a0f0a')
    s = neu(HAUT, k=0.14, vox=0.026, anteil=2.6, px=1.15); haut_ = s
    s.ei((0, 3.95, 0.10), (1.55, 1.55, 0.78)); s.ei((0, 4.65, 0.18), (1.30, 0.80, 0.72)); s.kette([(1.15, 3.55, 0.45, 0.45), (1.55, 2.70, 0.36, 0.42), (1.70, 1.80, 0.30, 0.36), (1.62, 1.40, 0.28, 0.26)]); s.ei((1.02, 3.52, 0.74), (0.46, 0.31, 0.34), (0, 20, 14), k=0.16)
    s.kette([(0.06, 4.19, 1.02, 0.16), (0.45, 4.31, 1.06, 0.20), (0.95, 4.50, 0.86, 0.20), (1.36, 4.50, 0.54, 0.14)], k=0.13); s.kette([(0, 4.42, 0.92, 0.13), (0, 4.02, 1.08, 0.150), (0, 3.62, 1.26, 0.200), (0, 3.36, 1.36, 0.255)], k=0.12); s.ei((0.235, 3.27, 1.18), (0.185, 0.150, 0.20), (0, 25, 0), k=0.06)
    s.kette([(0.10, 3.18, 1.45, 0.045), (0.17, 3.12, 1.28, 0.065)], k=0.05, op=1); s.ei((0.71, 3.95, 0.98), (0.37, 0.185, 0.36), (0, 14, -9), k=0.06, op=1)
    s.kette([(0.36, 3.90, 0.93, 0.050), (0.52, 4.00, 0.98, 0.066), (0.78, 4.11, 0.92, 0.070), (1.06, 4.06, 0.72, 0.050)], k=0.05); s.kette([(0.36, 3.86, 0.92, 0.040), (0.60, 3.77, 0.94, 0.050), (0.85, 3.80, 0.87, 0.050), (1.07, 3.98, 0.71, 0.040)], k=0.06)
    [s.kette(kurve([(0, y, 1.02 - 0.12 * i, 0.022), (0.35, y + 0.07, 1.02 - 0.13 * i, 0.030), (0.80, y + 0.03, 0.86 - 0.15 * i, 0.012)], 4), k=0.07, op=1) for i, y in enumerate((4.62, 4.77))]; [s.kette([(0.07 + 0.05 * i, 4.24 + 0.03 * i, 1.25, 0.014), (0.10 + 0.06 * i, 4.52, 1.20, 0.020)], k=0.05, op=1) for i in range(2)]; s.kette(kurve([(0.36, 3.42, 1.22, 0.02), (0.66, 3.24, 1.10, 0.035), (0.92, 3.06, 1.02, 0.02)], 4), k=0.08, op=1); s.dazu(hinten, 2, 0.01)
    # Augen: Glut mit dunkler Pupille, Blick zur Mitte der Halle
    def auge(q):
        P = q['P']; r = np.hypot((P[:, 0] - 0.68) / 1.0, P[:, 1] - 3.93); st = 0.5 + 0.5 * nz(np.c_[np.arctan2(P[:, 1] - 3.93, P[:, 0] - 0.68) * 5, r * 3, 0 * r], 1.6, 5, 2); heiss = stufe(-r, -0.30, -0.09); c = mischen(np.tile(lin('#ff5a10') * 0.55, (len(P), 1)), lin('#ffc04a') * 1.1, heiss * (0.55 + 0.45 * st)); c = c * (1 - stufe(-r, -0.095, -0.075))[:, None] * (0.45 + 0.55 * stufe(q['ao'], 0.1, 0.6))[:, None]; g_ = np.hypot(P[:, 0] - 0.63, P[:, 1] - 3.985); return np.tile(lin('#120604'), (len(P), 1)), lambda p: 0 * p[:, 0], c + lin('#fff0c0') * stufe(-g_, -0.035, -0.020)[:, None]
    s = neu(auge, vox=0.018, px=1.4); s.ei((0.70, 3.94, 0.60), (0.40, 0.27, 0.30), (0, 14, -9))
    # Zähne im Feuermund
    s = neu(stein('#7d7466', '#b8ad98', '#ece2cc', f=1.5, rau=0.5, kante=0.8, patina='#3a2416', saat=53), k=0.02, vox=0.018); [s.kette([(x, 2.78, 0.93, r), (x, 2.42, 0.97, r * 0.86), (x * 0.985, 2.42 - l, 0.985, 0.022)], sy=0.75, k=0.03) for x, r, l in ((0.165, 0.150, 0.14), (0.49, 0.145, 0.15), (0.79, 0.130, 0.30))]
    # Brauen, Haare und Bart in Strähnen
    HAAR = stein('#665b4b', '#978a75', '#d2c6ae', f=1.0, rau=0.35, kante=1.0, patina='#1f170f', saat=57, fuge=0.95)
    def liegt(L):   # Strähne auf die Stirn legen: jeder Punkt wandert auf die Haut und ragt mit 0,75 Radien heraus
        haut_.fertig(); K = kurve(L, 4); Q = K[:, :3].copy()
        for _ in range(3): Q = haut_.drauf(Q, 0.002, 8, 0.10)
        return [(*(q + haut_.grad(q[None], 0.004)[0] * r * 0.55), r) for q, r in zip(Q, K[:, 3])]
    s = neu(HAAR, k=0.03, vox=0.019, anteil=1.6, px=1.2)
    for lage in range(2):
        for i in range(8): x = 0.10 + 0.150 * i; y = 4.27 + 0.045 * i + 0.115 * lage; z = 1.35 - 0.07 * i; s.kette(liegt([(x, y, z, 0.050), (x + 0.13, y + 0.10 - 0.008 * i, z - 0.02, 0.066 - 0.002 * i), (x + 0.29, y + 0.135 - 0.018 * i, z - 0.08, 0.040), (x + 0.40, y + 0.10 - 0.024 * i, z - 0.14, 0.010)]))
    s.kamm(18, 0.012)
    s = neu(HAAR, k=0.035, vox=0.021, anteil=1.3); [straehne(s, [(1.20 + 0.10 * i, 4.75 - 0.10 * i, 0.60 - 0.10 * i, 0.10), (1.58 + 0.10 * i, 4.30 - 0.04 * i, 0.52 - 0.07 * i, 0.13), (1.72 + 0.12 * i, 3.55, 0.52 - 0.06 * i, 0.13), (1.82 + 0.13 * i, 2.75 + 0.10 * i, 0.60 - 0.09 * i, 0.12), (1.96 + 0.10 * i, 2.15 + 0.16 * i, 0.68 - 0.10 * i, 0.015)], 0.03) for i in range(4)]; s.dazu(hinten, 2, 0.01); s.kamm(12, 0.016)
    s = neu(HAAR, k=0.035, vox=0.021, anteil=2.4, px=1.1);
    for lage, (n, x0, dx, y0, z0, l) in enumerate(((5, 1.62, 0.17, 3.05, 0.42, 1.75), (4, 1.50, 0.18, 2.90, 0.62, 1.50), (3, 1.46, 0.16, 2.72, 0.80, 1.18))):
        for i in range(n): x = x0 + dx * i; w = 0.06 * np.sin(2.3 * i + lage); e = 1 - 0.10 * i; straehne(s, [(x - 0.06, y0 - 0.05 * i, z0 - 0.05 * i, 0.09), (x + 0.03 + w, y0 - 0.33 * l * e, z0 + 0.10 - 0.05 * i, 0.135), (x + 0.02 - w, y0 - 0.68 * l * e, z0 + 0.12 - 0.05 * i, 0.115), (x + 0.10 + w, y0 - l * e, z0 + 0.13 - 0.04 * i, 0.018)], 0.022)
    s.kamm(12, 0.016)
    s = neu(HAAR, k=0.012, vox=0.016, anteil=2.6, px=1.35)
    for j in range(6):   # Schnurrbart: sechs deutlich getrennte Strähnen, oben die langen
        u = j / 5; v = (j % 2) * 0.045; straehne(s, [(0.035 + 0.02 * u, 3.115 - 0.19 * u, 1.395 - 0.06 * u + v, 0.045), (0.34 + 0.02 * u, 3.17 - 0.27 * u, 1.42 - 0.05 * u + v, 0.074), (0.80 - 0.02 * u, 3.07 - 0.30 * u, 1.335 - 0.04 * u + v, 0.080), (1.24 - 0.04 * u, 2.76 - 0.27 * u, 1.19 - 0.02 * u + v, 0.066), (1.50 - 0.02 * u, 2.36 - 0.20 * u, 1.12 + v, 0.048), (1.78 - 0.16 * u, 2.10 - 0.14 * u, 1.10 + v, 0.010)], 0.012)
    s.kamm(24, 0.014)
    s = neu(HAAR, k=0.02, vox=0.017, anteil=1.0, px=1.2); straehne(s, [(1.60, 2.62, 0.92, 0.11), (1.72, 2.15, 1.03, 0.135), (1.76, 1.75, 1.05, 0.11)], zopf=15); s.kette([(1.76, 1.66, 1.05, 0.075), (1.765, 1.52, 1.06, 0.100), (1.76, 1.30, 1.06, 0.015)], k=0.03); s.kamm(26, 0.008)
    s = neu(MESSING, k=0.012, vox=0.016, px=1.1); s.dazu(lambda P: (lambda t, q: np.minimum(np.maximum(np.abs(q - 0.105) - 0.026, np.abs(t) - 0.085), np.maximum(np.abs(q - 0.125) - 0.030, np.abs(np.abs(t) - 0.080) - 0.022)))(P[:, 1] - 1.70, np.hypot(P[:, 0] - 1.76, P[:, 2] - 1.05))); s.rahmen = ((1.55, 1.5, 0.8), (2.0, 1.9, 1.3))
    # Krone
    ob = lambda r, y0, y1, d: umlauf(lambda y: r + 0.12 * (y - 5.0), y0, y1, d, 0.70, (0, 0, 0.06)); s = neu(MESSING, k=0.02, vox=0.019, anteil=1.4, px=1.1); s.dazu(ob(1.31, 4.84, 5.20, 0.045)); s.dazu(ob(1.345, 4.82, 4.90, 0.045)); s.dazu(ob(1.36, 5.14, 5.22, 0.045)); s.rahmen = ((0, 4.7, 0), (1.6, 5.95, 1.2))
    for i in range(5): w = np.radians(i * 19.0); h = (0.66, 0.34, 0.50, 0.32, 0.42)[i]; b_ = (0.27, 0.17, 0.22, 0.17, 0.20)[i]; c = V3(np.sin(w) * 1.335, 5.18, np.cos(w) * 0.70 * 1.335 + 0.06); aus = norm(V3(np.sin(w) * 0.7, 0, np.cos(w))); quer = V3(aus[2], 0, -aus[0]); s.dazu(lambda P, c=c, aus=aus, quer=quer, h=h, b_=b_: (lambda x, y, z: np.maximum(np.maximum(np.abs(z - 0.08 * y) - 0.045 + 0.02 * np.clip(y / h, 0, 1), (np.abs(x) - b_ * (1 - np.clip(y / h, 0, 1)) ** 0.8 * (1 + 0.35 * np.sin(np.clip(y / h, 0, 1) * 3))) * 0.8), np.maximum(-y, y - h)))((P - c) @ quer, P[:, 1] - c[1], (P - c) @ aus), k=0.012); s.ei(tuple(c + V3(0, h * 0.42, 0) + aus * 0.045), (0.05 if i % 2 == 0 else 0.03,) * 3)
    s.dazu(hinten, 2, 0.005)
    s = neu(kristall('#c43c0a', '#ff8a24', '#ffe6a0', glut='#ff8a28', kraft=0.55, saat=61), k=0.004, vox=0.014, px=1.2)
    for i in range(5): w = np.radians(i * 19.0); r = (0.115, 0.06, 0.085, 0.06, 0.075)[i]; aus = norm(V3(np.sin(w) * 0.7, 0, np.cos(w))); s.dazu(kris((np.sin(w) * 1.335, 5.02, np.cos(w) * 0.70 * 1.335 + 0.06), aus, r, 0.115, 0.7, 6 if i % 2 == 0 else 4, i, 0.05))
    s.rahmen = ((0, 4.85, 0), (1.6, 5.2, 1.3))
    # Hörner mit Wülsten und Messingfassung
    Ho = kurve([(1.45, 4.62, 0.42, 0.30), (1.84, 4.66, 0.56, 0.31), (2.18, 4.88, 0.78, 0.27), (2.38, 5.30, 1.00, 0.19), (2.28, 5.78, 1.14, 0.10), (2.08, 6.05, 1.18, 0.02)], 6); lw = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Ho[:, :3], axis=0), axis=1))]
    def ringe(P): q = laengs(P, Ho); return 0.020 * (0.5 + 0.5 * np.sin(q * 31 + 0.8 * nz(P, 3, 3, 2))) * stufe(-q, -lw[-1] * 0.95, -lw[-1] * 0.5) + 0.004 * nz(P, 14, 3, 2)
    s = neu(stein('#5b4d3c', '#a8977b', '#f0e4c8', f=0.9, rau=0.4, kante=0.8, patina='#2b2116', saat=59), k=0.05, vox=0.021, fein=ringe); s.kette(Ho)
    ax = norm(Ho[8, :3] - Ho[4, :3]); c0 = Ho[6, :3]; s = neu(MESSING, k=0.012, vox=0.019); s.dazu(lambda P: (lambda t, q: np.minimum(np.maximum(np.abs(q - 0.325) - 0.035, np.abs(t) - 0.12), np.maximum(np.abs(q - 0.35) - 0.04, np.abs(np.abs(t) - 0.115) - 0.03)))((P - c0) @ ax, np.linalg.norm(np.cross(P - c0, ax), axis=1))); s.rahmen = ((1.4, 4.2, 0.0), (2.3, 5.1, 1.05)); s.kette([tuple(Ho[-6]), tuple(Ho[-3] * [1, 1, 1, 1.12]), tuple(Ho[-1] * [1, 1, 1, 1.1])]); return T

if __name__ == '__main__':
    k, o = 'AR3_KoenigFigur', 'AR3_OfenFigur'; ausgeben(3, {k: koenig, o: ofen}, {k: ((0, 1.58, 0.62), 1.02), o: ((0, 0, 0), 1.0)}, {k: 20000, o: 20000}, {k: 8000, o: 8000}, {'koenig': [(k, (0, 2.2, 8.0), (0, 2.15, 0), 36), (k, (3.6, 2.8, 5.2), (0, 2.2, 0.1), 40)], 'koenignah': [(k, (0.5, 3.4, 3.3), (0, 3.25, 0.2), 32), (k, (0.7, 1.2, 4.0), (0, 1.1, 0.6), 36)], 'ofen': [(o, (0, 3.0, 9.5), (0, 3.5, 0), 34), (o, (4.5, 2.6, 7.0), (0, 3.4, 0.4), 38)]}, {k: 0.0, o: -5.0})
