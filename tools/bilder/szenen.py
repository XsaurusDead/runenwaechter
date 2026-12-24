"""Die Bilderwelten der vier Schlafzimmer."""
from dinge import *
from wal import sternenwal
from phoenix import phoenixnest
from pilze import pilzdorf

def mondkatze():
    s = Szene('Mondkatze', 'Die Katze im Mond', '#2a1850', '#a070f0', sonne=[0.45, 0.55, 0.70], licht='#ffe9c4', schatten='#3c3478', himmel='#6a58b8', nebel='#7a4a9a', dunst=0.45, rand=0.5, art=1, hell=1.12)
    s.himmel(lambda P: misch(misch('#c4709e', '#4a2c86', stufe(P[:, 1], -0.55, 0.25)), '#140b3c', stufe(P[:, 1], 0.15, 1.2)))
    # ---- Mondsichel an einer Sternenkette
    M = (-0.03, 0.02, -0.52); s.teil('Mond', (M[0], 0.62, M[2]), [['s', 5, 0.030, 0.085, 0], ['s', 4, 0.05, 0.05, 0.3]])
    k = Knete(0.012).ei((0, 0, 0), (0.300, 0.300, 0.085), '#ffe6a0'); k.ei((0.105, 0.125, 0), (0.238, 0.238, 0.30), '#ffd070', 0.016, weg=True)
    for x, y, r in ((-0.21, -0.02, 0.030), (-0.16, -0.17, 0.040), (-0.03, -0.235, 0.026), (-0.235, 0.09, 0.018), (0.10, -0.235, 0.020), (-0.115, -0.085, 0.016)): k.ei((x, y, 0.085 * (1 - (x * x + y * y) / 0.09) ** 0.5 + r * 0.55), r, '#e0b060', 0.008, weg=True)
    m = k.netz(0.0062, 9000, 0.35).koerner(0.10, 26, 4).rueck(*M); s.dazu(m, 'Mond')
    oben = m.P[m.P[:, 1].argmax()]; s.dazu(rohr([oben - V(0.004, 0.012, 0), (oben[0], 0.95, oben[2])], 0.0022, '#e8c878', 5, 0.7), 'Mond')
    for i, y in enumerate((0.395, 0.47, 0.545, 0.62)): s.dazu(stern5(0.016 + 0.004 * (i % 2), '#ffe08a').rueck(oben[0], y, oben[2] + 0.004), 'Mond', GLUT, 0.1 * i, 0.15)
    # ---- Katze: rot getigert, zusammengerollt auf der Innenseite der Sichel
    K = V(M[0] + 0.095, M[1] - 0.062, M[2] + 0.004); FE, HE, DU = '#e08a3c', '#ffe8cc', '#a04e1c'
    def tiger(P, N, C):
        q = P - K; w = np.sin(q[:, 0] * 95 + 9 * q[:, 2] / 0.05 * 0.25 + rausch(P, 30, 5, 2) * 1.2); f = stufe(w, 0.35, 0.8) * stufe(N[:, 1], -0.35, 0.25) * (C[:, 1] < 0.5); return C * (1 - 0.72 * f)[:, None] + lin(DU) * (0.72 * f)[:, None]
    s.teil('Leib', K, [['s', 6, 0.018, 0.21, 0]], 'Mond'); k = Knete(0.022)
    k.ei(K + V(0.005, 0.048, 0), (0.098, 0.056, 0.060), FE).ei(K + V(0.070, 0.042, 0.004), (0.056, 0.058, 0.062), FE).ei(K + V(-0.068, 0.046, 0.012), (0.046, 0.046, 0.048), FE).ei(K + V(-0.075, 0.032, 0.038), (0.032, 0.034, 0.022), HE, 0.014)
    k.kap(K + V(0.060, 0.020, 0.055), K + V(0.012, 0.010, 0.066), 0.020, 0.015, FE, 0.012).ei(K + V(0.000, 0.008, 0.067), (0.017, 0.012, 0.013), HE, 0.008)
    for dx, zz in ((-0.092, 0.040), (-0.062, 0.050)): k.kap(K + V(dx + 0.02, 0.022, zz - 0.01), K + V(dx - 0.012, -0.012, zz + 0.012), 0.0145, 0.012, FE, 0.010).kap(K + V(dx - 0.012, -0.012, zz + 0.012), K + V(dx - 0.014, -0.046, zz + 0.016), 0.012, 0.0125, HE, 0.008)
    s.dazu(k.netz(0.0040, 7500).farbe(tiger).koerner(0.10, 160, 2), 'Leib')
    a = K + V(0.112, 0.034, 0.012); b = a + V(0.040, -0.050, 0.030); s.teil('Schwanz', a, [['s', 5, 0.16, 0.16, 0], ['s', 3, 0.10, 0.11, 0.3]], 'Leib'); s.teil('Spitze', b + V(0.008, -0.075, 0.006), [['s', 5, 0.42, 0.16, -0.14]], 'Schwanz')
    ring = lambda P, N, C: C * (1 - 0.6 * stufe(np.sin(P[:, 1] * 210), 0.3, 0.7))[:, None] + lin(DU) * (0.6 * stufe(np.sin(P[:, 1] * 210), 0.3, 0.7))[:, None]
    s.dazu(rohr(linie([a + V(-0.02, 0.0, 0), a + V(0.022, -0.012, 0.012), b, b + V(0.010, -0.045, 0.006), b + V(0.008, -0.080, 0.006)], 6), lambda t: 0.0155 - 0.002 * t, FE, 12).farbe(ring), 'Schwanz')
    c = b + V(0.008, -0.075, 0.006); s.dazu(rohr(linie([c + V(0, 0.006, 0), c + V(-0.002, -0.030, 0), c + V(-0.020, -0.060, 0.002), c + V(-0.046, -0.068, 0.004)], 6), lambda t: 0.0135 * (1 - 0.35 * t ** 3), FE, 12).farbe(lambda P, N, C: misch('#e08a3c', '#fff0dc', stufe(c[0] - 0.012 - P[:, 0], 0.0, 0.02))), 'Spitze')
    # Kopf: schläft auf den Pfoten; ab und zu hebt sie ihn und schaut heraus
    H = K + V(-0.108, 0.052, 0.034); wach = lambda A, B, p=24: [['k', p, 0, 1, [[0, *A], [13.0, *A], [14.2, *B], [19.2, *B], [20.8, *A], [p, *A]]]]
    s.teil('Kopf', H + V(0.03, -0.012, -0.01), wach([0, 0, 0, 0.22, -0.16, 0.10, 1], [0.0, 0.026, 0.006, -0.06, -0.20, -0.03, 1]) + [['s', 1, 0.0010, 0.21, 0.1]], 'Leib'); k = Knete(0.012)
    k.ei(H, (0.048, 0.042, 0.042), FE).ei(H + V(-0.004, -0.014, 0.030), (0.024, 0.017, 0.020), HE, 0.012).ei(H + V(-0.004, -0.028, 0.014), (0.026, 0.016, 0.024), HE, 0.012)
    for sx in (-1, 1): k.ei(H + V(sx * 0.024 - 0.002, -0.010, 0.022), (0.018, 0.014, 0.014), HE, 0.010)
    def gesicht(P, N, C): q = P - H; f = stufe(np.sin(q[:, 0] * 230), 0.2, 0.8) * stufe(q[:, 1], 0.010, 0.022) * (C[:, 1] < 0.55); return C * (1 - 0.7 * f)[:, None] + lin(DU) * (0.7 * f)[:, None]
    s.dazu(k.netz(0.0028, 5200).farbe(gesicht), 'Kopf')
    for sx in (-1, 1):
        o = H + V(sx * 0.029, 0.030, 0.0); n = 'Ohr' + 'RL'[sx > 0]; s.teil(n, o, [['k', 7.3 + sx, 0.2, 1, [[0, 0, 0, 0, 0, 0, 0, 1], [3.0, 0, 0, 0, 0, 0, 0, 1], [3.10, 0, 0, 0, 0.2, 0, sx * -0.28, 1], [3.25, 0, 0, 0, 0, 0, 0, 1], [3.36, 0, 0, 0, 0.15, 0, sx * -0.2, 1], [3.6, 0, 0, 0, 0, 0, 0, 1], [7.3 + sx, 0, 0, 0, 0, 0, 0, 1]]]], 'Kopf')
        e = Knete(0.006).kap(o + V(sx * -0.002, -0.006, 0), o + V(sx * 0.013, 0.030, -0.002), 0.0165, 0.0035, FE).ei(o + V(sx * 0.005, 0.010, 0.013), (0.0085, 0.017, 0.009), '#f0a898', 0.004, weg=True); s.dazu(e.netz(0.0021, 900), n)
        s.dazu(rohr([H + V(sx * (0.012 + 0.0045 * i) - 0.002, -0.0005 - 0.0042 * math.sin(math.pi * i / 4), 0.0405 - 0.0012 * i * i * 0.5) for i in range(5)], 0.0014, '#4a2010', 5), 'Zu' if 'Zu' in [t['n'] for t in s.T] else s.teil('Zu', H, wach([0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0.0]), 'Kopf'))
    s.teil('Auf', H + V(0, 0, 0.02), wach([0, 0, 0, 0, 0, 0, 0.0], [0, 0, 0, 0, 0, 0, 1]), 'Kopf')
    for sx in (-1, 1): e = H + V(sx * 0.0195 - 0.002, 0.004, 0.0335); s.dazu(kugel((0.0098, 0.0098, 0.0060), e, '#a8e050', 14, 9, 0.9), 'Auf'); s.dazu(kugel((0.0030, 0.0082, 0.0030), e + V(0, 0, 0.0040), '#10100c', 8, 6, 1.0), 'Auf'); s.dazu(kugel(0.0016, e + V(-0.003, 0.0035, 0.0062), '#ffffff', 6, 4), 'Auf', GLUT)
    s.dazu(kugel((0.0052, 0.0036, 0.0036), H + V(-0.004, -0.0065, 0.0500), '#e07a78', 9, 6, 0.6), 'Kopf')
    if D.name != 'qf':
        for sx in (-1, 1):
            for i in range(3): s.dazu(rohr(linie([H + V(sx * 0.016 - 0.004, -0.014 - 0.003 * i, 0.043), H + V(sx * 0.040, -0.010 - 0.006 * i, 0.050), H + V(sx * 0.062, -0.014 - 0.010 * i, 0.044)], 3), lambda t: 0.0006 * (1 - 0.7 * t), '#fff6e8', 4), 'Kopf')
        s.dazu(rohr(linie([H + V(-0.026, -0.030, 0.026), H + V(0.0, -0.040, 0.030), H + V(0.030, -0.034, 0.016)], 4), 0.0040, '#5a3ac0', 7, 0.4), 'Kopf')
    s.dazu(kugel(0.0075, H + V(-0.002, -0.046, 0.032), '#ffd060', 10, 7, 0.95), 'Kopf')
    # ---- Sterne an Fäden
    r = np.random.default_rng(5)
    for i, (x, y, z, g) in enumerate(((-0.335, 0.26, -0.36, 0.036), (0.315, 0.36, -0.30, 0.042), (0.225, 0.15, -0.78, 0.030), (-0.21, 0.44, -0.72, 0.028), (0.40, -0.02, -0.55, 0.026), (-0.42, 0.02, -0.66, 0.030))):
        n = f'Stern{chr(65 + i)}'; s.teil(n, (x, 0.95, z), [['s', 5, 0.03 + 0.01 * (i % 3), 0.09 + 0.013 * i, i * 0.17], ['s', 4, 0.8, 0.045 + 0.006 * i, i * 0.31]]); s.dazu(rohr([(x, 1.0, z), (x, y + g * 0.9, z)], 0.0011, '#d8c8f0', 4), n); s.dazu(stern5(g, ['#ffdc80', '#ffeec0', '#f8b8d8'][i % 3], G=0.75).rueck(x, y, z), n)
    # ---- Wolken und die Stadt darunter
    for i, (x, y, z, b, per, ph) in enumerate(((0.10, -0.20, -1.15, 0.62, 160, 0.45), (-0.35, 0.10, -1.45, 0.75, 210, 0.62), (0.30, -0.30, -0.80, 0.42, 130, 0.30))):
        s.teil(f'Wolke{i}', (0, y, z), [['k', per, ph, 0, [[0, -1.5, 0, 0, 0, 0, 0, 1], [per, 1.5, 0, 0, 0, 0, 0, 1]]]]); s.dazu(wolke(b, b * 0.24, b * 0.3, ['#b890d0', '#9a78c4', '#d0a0cc'][i], 3 + i, 12, '#f0a0b0').rueck(0, y, z), f'Wolke{i}')
    huegel = lambda y0, z, f, sa: gitter(lambda u, v: np.stack([(u - 0.5) * 4.2, y0 + 0.13 * np.sin(u * 9 + sa) * np.sin(u * 4.1 + sa * 2) + 0.02 * np.sin(u * 31 + sa) - v * 1.2, z + v * 0.5], -1), {'pc': 60, 'q': 34, 'qf': 20}[D.name], 3, f)
    for y0, z, f, sa in ((-0.36, -1.7, '#6a3f92', 1.0), (-0.47, -1.45, '#54357f', 2.2)):
        m = huegel(y0, z, f, sa); m.F = m.F if m.N[:, 2].mean() > 0 else m.F[:, ::-1]; m.N = m.N if m.N[:, 2].mean() > 0 else -m.N; s.dazu(m)
    DA, WA = ['#8a3a4a', '#4a4a86', '#9a5a3a', '#5a3a6a'], ['#d8b490', '#c89a94', '#b8a0c0', '#dcc4a0']
    n = 0
    for z, y, b0, ab in ((-1.12, -0.50, 0.135, 0.150), (-0.80, -0.60, 0.150, 0.172), (-0.46, -0.695, 0.160, 0.190)):
        x = -0.70 + (n % 3) * 0.05 + z * 0.25
        while x < 0.72 - z * 0.25:
            b = b0 * r.uniform(0.8, 1.15); h = b * r.uniform(0.85, 1.35); haus(s, x, y - 0.02, z + r.uniform(-0.05, 0.05), b, h + 0.02, b * 0.95, DA[n % 4], WA[(n * 3) % 4], 0.72, r.uniform(-0.35, 0.35), 20 + n, schorn=n % 2 == 0, fenster=((-.24, .62), (.24, .62)) if n % 3 else ((-.24, .3), (.24, .3), (-.24, .72), (.24, .72), (0, 1.12)), fach=n % 5 in (1, 3)); n += 1; x += ab * r.uniform(0.92, 1.15)
    s.dazu(gitter(lambda u, v: np.stack([(u - 0.5) * 3.2, -0.80 + v * 0.39, -0.12 - v * 1.3], -1), 14, 4, lambda P, N: misch('#5a3f6a', '#3a2858', stufe(-P[:, 2], 0.2, 1.2))))   # Gassen zwischen den Häusern
    # Kirchturm mit Uhr
    x, y, z = 0.27, -0.60, -0.98; s.dazu(kasten((0.10, 0.34, 0.10), (x, y + 0.17, z), '#cdb0a8'), art=MAUER); s.dazu(kantig(dreh([(0.085, y + 0.34), (0.045, y + 0.42), (0.0, y + 0.60)], '#46467e', 4).rueck(x, 0, z)), art=SCHINDEL); s.dazu(kugel(0.030, (x, y + 0.265, z + 0.040), '#ffe6a0', 18, 10).gross(1, 1, 1), art=GLUT, a=0.2); s.dazu(rohr([(x, y + 0.265, z + 0.072), (x, y + 0.287, z + 0.072)], 0.0018, '#3a2030', 4)); s.dazu(rohr([(x, y + 0.265, z + 0.072), (x + 0.013, y + 0.258, z + 0.072)], 0.0018, '#3a2030', 4))
    s.ort('Rauch', (-0.215, -0.40, -0.80)); s.rauch('Rauch', '#c8a8d8', 16, 0.030, 0.36); s.ort('Rauch2', (0.12, -0.36, -1.12)); s.rauch('Rauch2', '#b898d0', 13, 0.026, 0.30, 4)
    # Himmelslaternen steigen aus der Stadt
    for i, (x, z, per, ph) in enumerate(((-0.30, -0.95, 46, 0.1), (0.42, -1.2, 58, 0.45), (0.05, -1.35, 52, 0.75), (-0.12, -0.75, 64, 0.60))):
        n = f'Laterne{i}'; s.teil(n, (x, -0.5, z), [['k', per, ph, 0, [[0, 0, 0, 0, 0, 0, 0, 0], [2, 0, 0.04, 0, 0, 0.2, 0, 1], [per * 0.5, 0.10, 0.75, 0, 0, 1.4, 0.05, 1], [per - 3, -0.04, 1.6, 0, 0, 2.6, -0.05, 0.9], [per, -0.04, 1.7, 0, 0, 2.7, 0, 0]]]]); s.dazu(dreh([(0.012, -0.5), (0.020, -0.49), (0.023, -0.462), (0.012, -0.444), (0.0, -0.442)], '#ff9a4a', 9).farbe(lambda P, N, C: misch('#ffe0a0', '#f07038', stufe(P[:, 1], -0.5, -0.45))).rueck(x, 0, z), n, GLUT, 0.13 * i, 0.5)
    s.teil('Schnuppe', (0, 0, 0), [['k', 13, 0.2, 0, [[0, 0.8, 0.75, -1.3, 0, 0, 0, 0], [0.08, 0.72, 0.72, -1.3, 0, 0, 0, 1], [0.9, -0.35, 0.36, -1.3, 0, 0, 0, 0.7], [1.05, -0.5, 0.30, -1.3, 0, 0, 0, 0], [13, -0.5, 0.30, -1.3, 0, 0, 0, 0]]]]); s.dazu(rohr([(0, 0, 0), (0.24, 0.078, 0)], lambda t: 0.0058 * (1 - t), '#fff4d0', 5), 'Schnuppe', GLUT)
    return s
ALLE = dict(Mondkatze=mondkatze, Sternenwal=sternenwal, Phoenixnest=phoenixnest, Pilzdorf=pilzdorf)
