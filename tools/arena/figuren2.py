"""Eisritter der Frostarena (Ebene 2), steht in der Ritternische. Ursprung = Standfläche auf dem Sockel."""
from statue import *
STAHL = belegt(stein('#62748f', '#8c9fbd', '#b9cae2', f=1.5, rau=0.40, kante=0.8, patina='#26314a', fuge=0.8), '#e6f1ff', 0.74)
GOLD = metall('#4a2f0c', '#b07f2a', '#ffdf8c', patina='#2c2413'); SAMT = tuch('#0a0f3c', '#1b2a86', '#4b66d8'); LEDER = tuch('#10142c', '#232a50', '#4a5590', faden=90); PELZ = pelz('#6f7f9c', '#c3d0e4', '#ffffff', f=0.8, hoch=0.006)
EIS = kristall('#1c5fae', '#4fb4ea', '#d9f6ff', glut='#49c4ff', kraft=0.32); BLICK = leucht('#7fe6ff', '#123', 1.35)
Z = 0.80   # Ebene des Schwerts

def ritter():
    T = []; neu = lambda *a, **k: (T.append(Teil(*a, **k)), T[-1])[1]
    # Beine: Schuhe aus Schienen, Beinröhren mit Grat, Kniebuckel
    lam = lambda P: 0.006 * np.abs(np.sin(P[:, 2] * 34)) * stufe(P[:, 2], 0.05, 0.14)
    s = neu(STAHL, k=0.03, vox=0.014, fein=lam); s.kette([(0.27, 0.12, -0.14, 0.115), (0.29, 0.10, 0.12, 0.115), (0.32, 0.075, 0.36, 0.085), (0.335, 0.055, 0.52, 0.03)], sy=0.9); s.quader((0.30, 0.02, 0.14), (0.13, 0.03, 0.36), 0.02, (0, 6, 0))
    s = neu(STAHL, k=0.025, vox=0.014); s.kette([(0.265, 0.16, -0.05, 0.105), (0.27, 0.42, -0.07, 0.170), (0.265, 0.80, -0.02, 0.135)]); s.kette([(0.275, 0.18, 0.060, 0.012), (0.275, 0.46, 0.112, 0.014), (0.27, 0.78, 0.120, 0.012)], k=0.05)
    s.dazu(schale((0.265, 0.20, -0.02), (0.165, 0.10, 0.165), 0.012, (0, 0, 0), -0.04, 0.05), k=0.01)
    s = neu(STAHL, k=0.02, vox=0.014); s.ei((0.265, 0.94, 0.045), (0.155, 0.155, 0.150)); s.kette([(0.265, 1.06, 0.10, 0.012), (0.265, 0.94, 0.200, 0.016), (0.265, 0.82, 0.11, 0.012)], k=0.05); s.dazu(schale((0.40, 0.94, 0.0), (0.05, 0.13, 0.13), 0.016), k=0.03)
    s = neu(STAHL, k=0.03, vox=0.016); s.kette([(0.26, 1.02, 0.0, 0.150), (0.24, 1.36, 0.02, 0.200), (0.19, 1.72, 0.0, 0.20)]); s.kette([(0.29, 1.08, 0.140, 0.012), (0.28, 1.40, 0.215, 0.014), (0.22, 1.7, 0.19, 0.012)], k=0.05)
    # Bauchreifen (Schoß aus vier Ringen) und Gürtel
    ring = lambda y: 0.36 + 0.36 * np.clip((1.98 - y) / 0.6, 0, 1) - 0.036 * (((1.98 - y) / 0.115) % 1.0)
    s = neu(STAHL, k=0.02, vox=0.014); s.dazu(umlauf(ring, 1.52, 1.98, 0.016, 0.80)); s.rahmen = ((0, 1.5, -0.62), (0.75, 2.0, 0.62))
    s = neu(GOLD, k=0.012, vox=0.012); s.dazu(umlauf(lambda y: 0.392 - 1.2 * np.abs(y - 1.985) ** 1.0 * 0.35, 1.93, 2.04, 0.02, 0.80)); s.dazu(umlauf(lambda y: 0.628 + 0 * y, 1.505, 1.545, 0.02, 0.80)); s.rahmen = ((0, 1.48, -0.62), (0.78, 2.06, 0.62)); s.quader((0, 1.985, 0.335), (0.105, 0.085, 0.025), 0.02); s.kette([(0.105, 1.985, 0.33, 0.02), (0.17, 1.985, 0.32, 0.012)])
    s = neu(STAHL, k=0.01, vox=0.012); hb = lambda P: 0.52 + 0.10 * np.clip((1.56 - P[:, 1]) / 0.4, 0, 1)
    s.dazu(lambda P: (lambda x, y, r: np.maximum(np.maximum(np.abs(r - hb(P) - 0.018 * (((1.56 - y) / 0.13) % 1.0)) * 0.8 - 0.014, np.abs(x - 0.40) - 0.135 + 0.10 * np.clip(1.32 - y, 0, 1)), np.maximum(y - 1.56, 1.16 + 0.5 * np.abs(x - 0.40) - y)))(P[:, 0], P[:, 1], np.where(P[:, 2] > -0.1, np.hypot(P[:, 0], P[:, 2] / 0.85), 0))); s.rahmen = ((0.2, 1.1, 0.0), (0.6, 1.6, 0.65))
    # Brustpanzer: Taille, Brustkorb, Mittelgrat, umlaufende Zierkante
    s = neu(STAHL, k=0.10, vox=0.016); s.kette([(0, 1.98, 0.0, 0.29), (0, 2.18, 0.0, 0.30), (0, 2.50, 0.02, 0.375), (0, 2.74, -0.01, 0.33)], sx=1.20, sy=0.86); s.ei((0.17, 2.50, 0.19), (0.21, 0.23, 0.15), (0, 14, -8), k=0.09); s.kette([(0, 2.78, 0.26, 0.02), (0, 2.50, 0.385, 0.03), (0, 2.05, 0.27, 0.02)], k=0.09); s.kette([(0.30, 2.74, 0, 0.18), (0.56, 2.70, -0.02, 0.16)], k=0.12)
    brust = s; L = [(0, 2.20, 0.17, 2.27), (0.17, 2.27, 0.32, 2.43), (0.32, 2.43, 0.40, 2.62), (0, 2.13, 0.20, 2.185), (0.20, 2.185, 0.40, 2.36), (0, 2.75, 0.14, 2.70), (0.14, 2.70, 0.30, 2.74)]
    s = neu(GOLD, k=0.006, vox=0.010, anteil=1.4, px=1.2); s.dazu(auf(brust, L, 0.013, 0.016)); s.dazu(lambda P: (lambda f, r: np.maximum(np.maximum(np.abs(r - 0.178) - 0.016, f - 0.024), np.maximum(-f - 0.02, -P[:, 2])))(brust.f(P), np.hypot(P[:, 0], P[:, 1] - 2.47))); s.rahmen = ((0, 2.05, 0.0), (0.5, 2.8, 0.5)); [s.dazu(auf(brust, [(x, y, x + .001, y)], 0.018, 0.024)) for x, y in ((0.36, 2.52), (0.25, 2.35), (0.10, 2.235))]
    fb = flocke(0.145, (0, 2.47)); s = neu(bemalt(bemalt(tuch('#0b1560', '#1f3bb0', '#5b86ff', faden=40), lambda P: np.abs(strecken(P[:, :2], fb) - 0.0135) - 0.0025, '#3a240a', stark=0.8), lambda P: strecken(P[:, :2], fb) - 0.0125, '#ffd77a', 0.003, 0.006), vox=0.011, px=1.6); s.dazu(lambda P: (lambda f, r: np.maximum(np.maximum(r - 0.17, f - 0.012), np.maximum(-f - 0.02, -P[:, 2])))(brust.f(P), np.hypot(P[:, 0], P[:, 1] - 2.47))); s.rahmen = ((0, 2.25, 0.0), (0.2, 2.7, 0.5))
    s = neu(EIS, vox=0.008, px=1.4, spiegel=False); s.dazu(kris((0, 2.47, 0.385), (0, 0.1, 1), 0.050, 0.050, 0.8, 6, 3, 0.05)); s.rahmen = ((-0.08, 2.38, 0.32), (0.08, 2.56, 0.47))
    # Kettenhemd-Hals, Halsberge
    s = neu(STAHL, k=0.02, vox=0.014, fein=lambda P: 0.004 * np.sin(P[:, 1] * 130) * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 46)); s.dazu(umlauf(lambda y: 0.185 + 0.55 * np.clip(3.10 - y, 0, 1) ** 1.6 * 1.3, 2.80, 3.18, None, 1.0, (0, 0, 0.0))); s.rahmen = ((0, 2.78, -0.4), (0.42, 3.2, 0.4))
    # Pelzkragen
    K0 = [(0, 2.80, 0.27, 0.070), (0.22, 2.86, 0.25, 0.085), (0.42, 2.92, 0.12, 0.100), (0.48, 2.95, -0.08, 0.110), (0.33, 2.98, -0.23, 0.110), (0, 2.99, -0.28, 0.110)]
    s = neu(PELZ, k=0.04, vox=0.0125, anteil=1.7, px=1.1); s.kette(kurve(K0, 4)); bueschel(s, K0, lambda p, d: d @ V3(p[0], 0.15, p[2] * 1.2) > -0.12, 190, 0.17, 0.034, 3, 0.016, 0.75)
    # Schulterstücke: vier Schienen übereinander, Goldränder, Eiszacken
    W = (0, 0, -26); C = lambda i: (0.70 + 0.050 * i, 2.76 - 0.080 * i, 0.0); Rr = lambda i: (0.300 - 0.012 * i, 0.250, 0.320 - 0.014 * i)
    s = neu(STAHL, k=0.012, vox=0.013, anteil=1.2)
    for i in range(4): s.dazu(schale(C(i), Rr(i), 0.015, W, (0.045, -0.02, -0.05, -0.10)[i], (9, 0.11, 0.09, 0.06)[i]), k=0.006)
    s.rahmen = ((0.3, 2.2, -0.4), (1.2, 3.1, 0.4))
    s = neu(GOLD, k=0.008, vox=0.011, anteil=1.3)
    for i in range(4): a = (0.045, -0.02, -0.05, -0.10)[i]; s.dazu(schale(C(i), Rr(i), 0.023, W, a - 0.012, a + 0.014), k=0.004)
    s.rahmen = ((0.3, 2.2, -0.4), (1.2, 3.1, 0.4)); [s.ei(tuple(V3(*C(0)) + rot(*W) @ (V3(np.sin(w) * 0.29, 0.085, np.cos(w) * 0.31))), 0.016) for w in np.radians([20, 55, 90, 125])]
    s = neu(EIS, k=0.008, vox=0.011, px=1.2)
    for i, (x, y, z, dx, dz, r, l) in enumerate(((0.72, 2.95, 0.02, 0.42, 0.05, 0.062, 0.42), (0.86, 2.88, 0.10, 0.85, 0.35, 0.046, 0.30), (0.84, 2.90, -0.12, 0.75, -0.35, 0.050, 0.34), (0.60, 2.96, 0.10, 0.05, 0.30, 0.040, 0.24), (0.95, 2.78, 0.0, 1.5, 0.0, 0.040, 0.24), (0.62, 2.97, -0.10, 0.12, -0.25, 0.042, 0.28))): s.dazu(kris((x, y, z), (dx, 1, dz), r, l, 0.55, 6, i, 0.06))
    s.rahmen = ((0.4, 2.65, -0.45), (1.35, 3.5, 0.45))
    # Arme: Oberarmröhre, Ellenbogenkachel, Unterarmröhre, Stulpe, Handschuh
    s = neu(STAHL, k=0.02, vox=0.014); s.kette([(0.78, 2.64, 0.0, 0.140), (0.885, 2.26, 0.12, 0.125)]); s.kette([(0.86, 2.10, 0.27, 0.100), (0.62, 1.99, 0.52, 0.122), (0.42, 2.00, 0.68, 0.100)]); [s.dazu((lambda a, b, q: lambda P: np.maximum(np.linalg.norm(np.cross(P - a, b), axis=1) - q, np.abs((P - a) @ b) - 0.014))(V3(*a), norm(V3(0.105, -0.38, 0.12)), q), k=0.012) for a, q in (((0.808, 2.54, 0.032), 0.150), ((0.84, 2.42, 0.07), 0.146))]
    s = neu(STAHL, k=0.03, vox=0.012); s.ei((0.905, 2.14, 0.21), (0.135, 0.145, 0.150)); s.kette([(0.93, 2.13, 0.10, 0.02), (1.075, 2.12, 0.19, 0.012)], k=0.09); s.dazu(schale((1.0, 2.15, 0.23), (0.05, 0.155, 0.165), 0.012, (0, -18, 0)), k=0.02)
    s = neu(GOLD, k=0.01, vox=0.010); achse = norm(V3(-0.20, 0.01, 0.16)); [s.dazu((lambda a, q, h: lambda P: np.maximum(np.abs(np.linalg.norm(np.cross(P - a, achse), axis=1) - q) - 0.013, np.abs((P - a) @ achse) - h))(V3(*a), q, h)) for a, q, h in (((0.50, 1.995, 0.625), 0.135, 0.020), ((0.70, 2.02, 0.44), 0.118, 0.016))]; s.rahmen = ((0.3, 1.8, 0.2), (0.9, 2.25, 0.9))
    s = neu(STAHL, k=0.02, vox=0.011); s.dazu(lambda P: (lambda t, r: np.maximum(np.abs(r - (0.098 + 0.24 * np.clip(-t, 0, 0.2))) - 0.014, np.abs(t + 0.08) - 0.095))((P - V3(0.36, 2.02, 0.735)) @ achse, np.linalg.norm(np.cross(P - V3(0.36, 2.02, 0.735), achse), axis=1))); s.rahmen = ((0.2, 1.8, 0.45), (0.7, 2.25, 0.95)); s.kette([(0.40, 2.01, 0.70, 0.085), (0.28, 2.05, 0.77, 0.075)])
    s.ei((0.185, 2.10, Z + 0.005), (0.080, 0.125, 0.085), (0, -20, 12)); s.quader((0.215, 2.115, Z + 0.062), (0.060, 0.095, 0.020), 0.015, (0, 40, 8), k=0.012)
    s = neu(STAHL, k=0.010, vox=0.0085, anteil=1.5, px=1.25)
    for i in range(4): y = 2.195 - 0.062 * i; r = (0.031, 0.034, 0.033, 0.029)[i]; s.kette([(0.190, y + 0.004, Z + 0.065, r), (0.125, y, Z + 0.118, r * 1.02), (0.052, y - 0.004, Z + 0.112, r * 0.95), (0.022, y - 0.006, Z + 0.075, r * 0.8)], k=0.012); s.dazu((lambda y, r: lambda P: np.maximum(np.linalg.norm(P - V3(0.150, y, Z + 0.108), axis=1) - r * 1.32, -(P[:, 2] - Z - 0.09)))(y, r), k=0.006)
    s.kette([(0.16, 2.20, Z + 0.02, 0.036), (0.10, 2.262, Z + 0.035, 0.034), (0.045, 2.268, Z + 0.05, 0.028)], k=0.02)
    # Schwert: Klinge mit Hohlkehle und Runen, Parierstange, Griff, Knauf
    breit = lambda y: 0.118 + 0.022 * stufe(y, 0.4, 1.7) - 0.115 * np.clip((0.30 - y) / 0.26, 0, 1) ** 1.3
    def klinge(P): x, z = np.abs(P[:, 0]), np.abs(P[:, 2] - Z); b = breit(P[:, 1]); d = (x / b * 0.040 + z - 0.040) * 0.75; hk = 0.012 * stufe(-x, -0.050, -0.030) * stufe(P[:, 1], 0.34, 0.40) * stufe(-P[:, 1], -1.72, -1.66); return np.maximum(np.maximum(d, z - 0.028 + hk), np.maximum(0.035 - P[:, 1], P[:, 1] - 1.80))
    zeile = runenzeile('hkuaga', 0.115, 0.185, (0, 1.10)); rm = lambda P: np.where(np.abs(P[:, 2] - Z) > 0.006, strecken(P[:, :2], zeile) - 0.0085, 0.05)
    s = neu(graviert(metall('#33415a', '#8fa6c6', '#f2f8ff', patina='#223049', beule=0.4), rm, '#52d2ff', 1.5, 0.005, 0.003), vox=0.010, px=1.7, anteil=0.8); s.dazu(klinge); s.rahmen = ((0, 0.0, Z - 0.06), (0.16, 1.82, Z + 0.06))
    s = neu(GOLD, k=0.03, vox=0.010, px=1.2); s.quader((0, 1.80, Z), (0.075, 0.075, 0.062), 0.025); s.kette(kurve([(0.04, 1.80, Z, 0.050), (0.20, 1.785, Z, 0.038), (0.34, 1.81, Z, 0.036), (0.43, 1.88, Z, 0.034), (0.44, 1.95, Z, 0.024), (0.40, 1.965, Z, 0.018)], 4)); s.ei((0.385, 1.945, Z), 0.026); s.ei((0, 2.36, Z), (0.078, 0.080, 0.070)); s.dazu(lambda P: np.maximum(np.abs(np.hypot(P[:, 0], P[:, 2] - Z) - 0.060) - 0.016, np.abs(P[:, 1] - 2.29) - 0.016)); s.kette([(0, 1.76, Z, 0.05), (0, 1.62, Z, 0.012)], sy=1.0)
    s = neu(EIS, vox=0.007, px=1.4, spiegel=False, anteil=8); s.dazu(lambda P: ell(P - V3(0, 1.80, Z + 0.056), (0.052, 0.052, 0.034))); s.rahmen = ((-0.08, 1.72, Z), (0.08, 1.88, Z + 0.12))
    s = neu(EIS, vox=0.008, px=1.4, spiegel=False); s.dazu(kris((0, 2.40, Z), (0, 1, 0), 0.060, 0.17, 0.7, 6, 8, 0.03)); s.rahmen = ((-0.08, 2.34, Z - 0.08), (0.08, 2.6, Z + 0.08))
    s = neu(LEDER, vox=0.010, fein=lambda P: 0.006 * np.abs(np.sin(P[:, 1] * 52 + np.arctan2(P[:, 0], P[:, 2] - Z)))); s.kette([(0, 1.84, Z, 0.045), (0, 2.07, Z, 0.052), (0, 2.30, Z, 0.045)])
    # Waffenrock mit Schneeflocke, Umhang mit Falten
    falte = lambda P: 0.030 * np.sin(np.abs(P[:, 0]) * 30 + 0.9) * stufe(-P[:, 1], -1.9, -0.9); vz = lambda P: 0.36 + 0.20 * np.clip((1.95 - P[:, 1]) / 0.5, 0, 1) - 0.02 * np.clip(1.4 - P[:, 1], 0, 2) - 0.9 * np.abs(P[:, 0]) ** 2 + falte(P)
    fl = flocke(0.17, (0, 1.02)); rock = lambda P: np.maximum(strecken(np.c_[np.abs(P[:, 0]), P[:, 1]], fl) - 0.010, 0); kante = lambda P: np.minimum(np.abs(np.abs(P[:, 0]) - 0.225) - 0.010, np.abs(P[:, 1] - 0.50 - 0.35 * np.abs(P[:, 0])) - 0.012)
    s = neu(bemalt(SAMT, lambda P: np.minimum(strecken(P[:, :2], fl) - 0.011, kante(P)), '#e2b85a'), vox=0.013, k=0.01); s.dazu(lambda P: np.maximum(np.maximum(np.abs(P[:, 2] - vz(P)) * 0.75 - 0.016, np.abs(P[:, 0]) - 0.255), np.maximum(0.44 + 0.35 * np.abs(P[:, 0]) - P[:, 1], P[:, 1] - 1.93))); s.rahmen = ((0, 0.4, 0.2), (0.28, 1.96, 0.7))
    def mantel(P):
        y = P[:, 1]; t = np.clip((2.92 - y) / 2.9, 0, 1); a = 0.60 + 0.50 * t ** 0.8; b = 0.36 + 0.24 * t; w = np.arctan2(P[:, 0] / a, -(P[:, 2] + 0.05) / b); fa = 1 + (0.018 + 0.075 * t) * np.sin(w * 11 + 0.6 * np.sin(y * 2.2)) + 0.03 * t * np.sin(w * 23 + 1.0); r = np.hypot(P[:, 0] / a, (P[:, 2] + 0.05) / b); d = (r - fa) * np.minimum(a, b) * 0.8; auf = np.abs(w) - (1.72 + 0.12 * np.sin(y * 3.1)); return np.maximum(np.maximum(np.abs(d) - 0.020, auf * 0.45), np.maximum(0.02 + 0.03 * np.sin(w * 11) - y, y - 2.92))
    saum = lambda P: np.minimum(np.abs(P[:, 1] - 0.115) - 0.018, np.abs(P[:, 1] - 0.165) - 0.006)
    s = neu(bemalt(SAMT, saum, '#e2b85a'), vox=0.018, anteil=1.3, px=0.75); s.dazu(mantel); s.rahmen = ((0, 0.0, -0.78), (1.25, 2.95, 0.35))
    # Kopf: Haube, Gesichtsplatte mit Grat, Sehschlitz, Atemlöcher, Nackenschirm
    K = 3.34
    s = neu(STAHL, k=0.05, vox=0.011, px=1.5, anteil=1.5); s.ei((0, K + 0.06, -0.015), (0.205, 0.245, 0.235)); s.kette([(0, K - 0.02, 0.05, 0.165), (0, K - 0.15, 0.075, 0.120)], sx=0.98, k=0.05); s.kette([(0, K + 0.14, 0.205, 0.012), (0, K + 0.02, 0.268, 0.014), (0, K - 0.10, 0.245, 0.014), (0, K - 0.20, 0.165, 0.012)], k=0.09); s.kette([(0.02, K - 0.20, 0.13, 0.06), (0.12, K - 0.16, 0.04, 0.06), (0.17, K - 0.10, -0.08, 0.06)], k=0.05)
    s.dazu(umlauf(lambda y: 0.205 + 0.34 * np.clip(K - 0.12 - y, 0, 1), K - 0.24, K - 0.10, 0.012, 1.05, (0, 0, -0.05)), k=0.02); s.kette([(0.026, K + 0.034, 0.36, 0.0125), (0.110, K + 0.056, 0.30, 0.0165), (0.195, K + 0.090, 0.17, 0.010)], k=0.006, op=1)
    [s.quader((0.050 + 0.030 * j, K - 0.075 + 0.012 * j, 0.24), (0.0065, 0.042 - 0.006 * j, 0.09), 0.004, (0, 25, 0), k=0.004, op=1) for j in range(4)]
    s = neu(BLICK, vox=0.010, px=0.8, anteil=0.6); s.kette([(0.022, K + 0.040, 0.212, 0.022), (0.110, K + 0.062, 0.178, 0.026), (0.165, K + 0.080, 0.095, 0.020)])
    s = neu(GOLD, k=0.010, vox=0.0095, px=1.3, anteil=1.4); s.kette([(0.012, K + 0.075, 0.262, 0.011), (0.105, K + 0.100, 0.220, 0.011), (0.190, K + 0.120, 0.105, 0.010), (0.215, K + 0.10, 0.0, 0.010)]); s.kette([(0.0, K + 0.075, 0.268, 0.013), (0.0, K - 0.06, 0.278, 0.010), (0.0, K - 0.17, 0.205, 0.006)])
    # Krone: Reif mit Lilien und Eisspitzen
    s.dazu(umlauf(lambda y: 0.232 + 0.10 * (y - K - 0.17), K + 0.135, K + 0.205, 0.015, 1.08, (0, 0, -0.015)))
    for i in range(7): w = np.radians(i * 30.0); h = 0.15 if i % 2 == 0 else 0.095; c = V3(np.sin(w) * 0.240, K + 0.20, np.cos(w) * 0.262 - 0.015); a = norm(V3(np.sin(w) * 0.26, 1, np.cos(w) * 0.26)); s.kette([(*c, 0.020), (*(c + a * h * 0.55), 0.024), (*(c + a * h), 0.005)], k=0.008, seite=tuple(V3(np.cos(w), 0, -np.sin(w))), sx=1.25, sy=0.55); s.ei(tuple(c - a * 0.035 + V3(np.sin(w), 0, np.cos(w)) * 0.014), 0.013)
    s.rahmen = ((0, K - 0.2, -0.33), (0.33, K + 0.4, 0.33))
    s = neu(EIS, k=0.006, vox=0.0105, px=1.2)
    for i in range(7): w = np.radians(i * 30.0); g = (0.44, 0.25, 0.34, 0.22, 0.30, 0.22, 0.34)[i]; s.dazu(kris((np.sin(w) * 0.205, K + 0.17, np.cos(w) * 0.225 - 0.015), (np.sin(w) * 0.30, 1, np.cos(w) * 0.30), 0.036 + 0.018 * (i % 2 == 0), g, 0.42, 6, 20 + i, 0.05))
    s.rahmen = ((0, K + 0.1, -0.42), (0.42, K + 0.72, 0.42)); return T

if __name__ == '__main__':
    r = 'AR2_RitterFigur'; ausgeben(2, {r: ritter}, {r: ((0, 1.60, 0.62), 1.0)}, {r: 17000}, {r: 7000}, {'ganz': [(r, (0, 2.0, 7.4), (0, 1.95, 0), 36), (r, (3.2, 2.6, 4.6), (0, 2.1, 0.1), 40)], 'nah': [(r, (0.5, 3.1, 2.9), (0, 2.9, 0), 32), (r, (0.9, 1.9, 2.6), (0.1, 1.9, 0.5), 38)]})
