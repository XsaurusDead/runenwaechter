from dinge import *
def ein_wal(s, N, p, r, g, b, farben, saat=1, insel=False, takt=0.11):
    """Wal, Kopf nach -x, um den eigenen Ursprung gebaut (Länge etwa 1,0). N: Anfang der Teilnamen"""
    RU, SE, BA = farben; T = lambda n: N + n; s.halt(N, p, r, b, g=g); fein = 0.0085 if insel else 0.012; q = 1.0 if insel else 0.42
    def haut(P, NN, C):
        t = stufe(P[:, 1] - 0.10 * np.clip(P[:, 0] - 0.1, 0, 1) - 0.02 * rausch(P, 16, saat, 2), -0.055, -0.015); c = misch(BA, SE, t); c = misch(c, RU, stufe(P[:, 1], 0.01, 0.10)); rille = (1 - t) * stufe(np.sin(P[:, 2] * 210 + P[:, 1] * 60), 0.3, 0.9) * (P[:, 0] < 0.12); c = c * (1 - 0.45 * rille)[:, None]
        fl = stufe(rausch(P, 34, saat + 3, 2), 0.42, 0.6) * t; return c * (1 + 0.55 * fl)[:, None]
    k = Knete(0.05).ei((-0.215, 0.0, 0), (0.205, 0.128, 0.130), SE).ei((0.0, 0.004, 0), (0.250, 0.140, 0.140), SE).kap((0.10, 0.006, 0), (0.27, 0.018, 0), 0.105, 0.066, SE).ei((-0.245, -0.048, 0), (0.160, 0.088, 0.118), SE, 0.04); s.dazu(k.netz(fein, 8000 * q).farbe(haut).glanz(0.45), N)
    s.teil(T('Schwanz'), (0.235, 0.016, 0), [['s', 5, 0.10, takt, 0]], N); s.dazu(Knete(0.03).kap((0.215, 0.015, 0), (0.41, 0.032, 0), 0.0700, 0.030, SE).kap((0.21, 0.015, 0), (0.25, 0.017, 0), 0.071, 0.0665, SE).netz(fein, 2200 * q).farbe(haut).glanz(0.45), T('Schwanz'))
    s.teil(T('Fluke'), (0.40, 0.032, 0), [['s', 5, 0.24, takt, -0.13]], T('Schwanz')); f = Knete(0.022).kap((0.385, 0.031, 0), (0.445, 0.034, 0), 0.0305, 0.018, SE)
    for sg in (-1, 1): f.kap((0.445, 0.034, 0), (0.520, 0.040, sg * 0.085), 0.0165, 0.013, RU).kap((0.520, 0.040, sg * 0.085), (0.545, 0.045, sg * 0.165), 0.0125, 0.004, RU).kap((0.480, 0.036, sg * 0.04), (0.555, 0.040, sg * 0.055), 0.012, 0.007, RU)
    s.dazu(f.netz(fein * 0.72, 3200 * q).farbe(lambda P, NN, C: misch(SE, RU, stufe(P[:, 0], 0.40, 0.47))).glanz(0.45), T('Fluke'))
    for sg, n in ((1, 'FlosseN'), (-1, 'FlosseF')):
        a = V(-0.135, -0.066, sg * 0.098); s.teil(T(n), a, [['s', 3, sg * 0.26, takt * 0.8, 0.2], ['s', 4, 0.10, takt * 0.8, 0.45]], N); m = Knete(0.02).kap(a - V(0.02, 0, sg * 0.02), a + V(0.03, -0.022, sg * 0.055), 0.030, 0.024, SE).kap(a + V(0.03, -0.022, sg * 0.055), a + V(0.115, -0.050, sg * 0.150), 0.0235, 0.007, RU); s.dazu(m.netz(fein * 0.8, 1500 * q).gross(1, 1, 1).farbe(lambda P, NN, C: misch(C, BA, stufe(-NN[:, 1], 0.3, 0.8) * 0.7)).glanz(0.45), T(n))
    if insel or D.name == 'pc': s.dazu(Knete(0.02).kap((0.075, 0.128, 0), (0.125, 0.150, 0), 0.020, 0.006, RU).netz(fein * 0.7, 500 * q).glanz(0.4), N)
    # Maul und Auge auf beiden Seiten
    for sg in (-1, 1):
        L = []
        for u in np.linspace(0, 1, 9): x = -0.404 + 0.251 * u; y = -0.030 - 0.020 * math.sin(u * math.pi * 0.9) + 0.020 * max(0, u - 0.8) * 5; L.append((x, y))
        # auf die Haut setzen: außen starten und bis zur Oberfläche gehen
        pts = []
        for x, y in L:
            z = 0.16; W = k._w
            for _ in range(40):
                d = float(W(V(x, y, sg * z)[None])[0])
                if d < 0.001: break
                z -= max(d * 0.8, 0.0008)
                if z < 0: z = 0; break
            pts.append((x, y, sg * (z + 0.001)))
        s.dazu(rohr(linie(pts, 3), 0.0034, '#14203c', 5), N)
        x, y = -0.150, -0.006; z = 0.16
        for _ in range(40):
            d = float(k._w(V(x, y, sg * z)[None])[0])
            if d < 0.001: break
            z -= max(d * 0.8, 0.0008)
        e = V(x, y, sg * z); s.dazu(kugel((0.021, 0.018, 0.008), e, RU, 12, 8, 0.4).farbe(lambda P, NN, C: C * 0.7), N); s.dazu(kugel((0.0125, 0.0125, 0.0100), e + V(0, 0, sg * 0.003), '#0c0c18', 12, 8, 1.0), N); s.dazu(kugel(0.0030, e + V(-0.004, 0.0045, sg * 0.0125), '#ffffff', 6, 4), N, GLUT)
        # Sternbild auf der Flanke
        if sg > 0:
            r_ = np.random.default_rng(saat); S = [(-0.06, 0.055), (-0.015, 0.015), (0.045, 0.040), (0.095, 0.005), (0.150, 0.035), (0.045, -0.018), (0.20, 0.020)]; A = []
            for x, y in S:
                z = 0.16
                for _ in range(40):
                    d = float(k._w(V(x, y, z)[None])[0])
                    if d < 0.001: break
                    z -= max(d * 0.8, 0.0008)
                A.append(V(x, y, z + 0.003))
            for i, a in enumerate(A): s.dazu(karo(0.0085 if i % 3 == 0 else 0.0062, '#fff2b8', 1.2).rueck(*a), N, STERN, i * 0.13, 0)
            if D.name != 'qf':
                for i, j in ((0, 1), (1, 2), (2, 3), (3, 4), (1, 5), (5, 3), (4, 6)): m = (A[i] + A[j]) / 2; s.dazu(rohr([A[i], m + V(0, 0, 0.004), A[j]], 0.0013, '#a8d8ff', 4, deckel=False), N, STERN, 0.05 * i, 0)

def sternenwal():
    s = Szene('Sternenwal', 'Der Sternenwal', '#0c2054', '#5a9cff', sonne=[0.35, 0.75, 0.55], licht='#d4e6ff', schatten='#1c2c74', himmel='#3a6ad0', nebel='#4a6cc0', dunst=0.42, rand=0.65, art=1, hell=1.12)
    s.himmel(lambda P: misch(misch('#58b0d8', '#1c3c9c', stufe(P[:, 1], -0.62, -0.05)), '#060a30', stufe(P[:, 1], 0.0, 1.15)))
    s.dazu(vollmond(0.20, (0.44, 0.53, -1.62)), art=GLUT, a=0.1, b=0.02)
    ein_wal(s, 'Wal', (0.02, 0.060, -0.72), (0.05, 0.42, -0.10), 0.92, [['s', 1, 0.030, 0.055, 0], ['s', 5, 0.030, 0.055, 0.22], ['s', 0, 0.025, 0.031, 0.1]], ('#1e4a9c', '#3f7fd0', '#dcecff'), 2, True, 0.11)
    ein_wal(s, 'Kalb', (0.235, -0.235, -0.36), (0.02, 0.55, -0.16), 0.33, [['s', 1, 0.022, 0.11, 0.3], ['s', 5, 0.09, 0.11, 0.55], ['s', 0, 0.045, 0.043, 0.6]], ('#4a6cc8', '#7aa8ec', '#f0f6ff'), 5, False, 0.26)
    # ---- Insel auf dem Rücken: Wiese, Leuchtturm, Haus, Bäume
    I = V(-0.035, 0.128, 0); wiese = lambda P, N, C: misch(misch('#7a6a5c', '#4a4a5e', stufe(rausch(P, 40, 3, 2), -0.2, 0.4)), misch('#4e9a4a', '#86c25a', stufe(rausch(P, 30, 6, 2), -0.3, 0.5)), stufe(N[:, 1], 0.35, 0.7))
    k = Knete(0.02).ei(I, (0.118, 0.026, 0.072), '#5aa84a').ei(I + V(-0.05, 0.010, 0.0), (0.050, 0.026, 0.044), '#5aa84a').ei(I + V(0.066, 0.003, 0.012), (0.038, 0.020, 0.036), '#5aa84a'); s.dazu(k.netz(0.0055, 2600, rauh=lambda P: 0.0032 * rausch(P, 60, 4, 2)).farbe(wiese), 'Wal')
    L = I + V(-0.056, 0.030, 0.0); streif = lambda P, N: np.where((np.floor((P[:, 1] - L[1]) / 0.024) % 2 == 0)[:, None], lin('#e04a44'), lin('#fff4e8'))
    prof = [(0.0235 - 0.0075 * t, L[1] + 0.120 * t) for t in np.linspace(0, 1, 16)]; s.dazu(dreh(prof, streif, 16).rueck(L[0], 0, L[2]), 'Wal')
    h = L[1] + 0.120; s.dazu(dreh([(0.016, h - 0.002), (0.0225, h), (0.0225, h + 0.004), (0.012, h + 0.0045)], '#3c4468', 14).rueck(L[0], 0, L[2]), 'Wal'); s.dazu(dreh([(0.0100, h + 0.004), (0.0112, h + 0.012), (0.0100, h + 0.0215)], '#ffe890', 12).rueck(L[0], 0, L[2]), 'Wal', GLUT, 0.3, 0.12); s.dazu(dreh([(0.0165, h + 0.021), (0.010, h + 0.030), (0.0022, h + 0.036), (0.0014, h + 0.048), (0.0, h + 0.049)], '#d8443e', 12).rueck(L[0], 0, L[2]), 'Wal')
    s.teil('Licht', (L[0], h + 0.012, L[2]), [['d', 1, 1.25]], 'Wal')   # umlaufendes Leuchtfeuer: zwei flache Lichtkeile
    for sg in (-1, 1): s.dazu(Netz([(0, 0, 0), (sg * 0.105, 0.0125, 0), (sg * 0.105, -0.0125, 0), (sg * 0.105, 0, 0.0125), (sg * 0.105, 0, -0.0125)], [[0, 1, 3], [0, 3, 2], [0, 2, 4], [0, 4, 1], [0, 3, 1], [0, 2, 3], [0, 4, 2], [0, 1, 4]], '#fff2b0').farbe(lambda P, N, C: misch('#fff6c8', '#6f8fd8', stufe(np.abs(P[:, 0]), 0.0, 0.105))).rueck(L[0], h + 0.012, L[2]), 'Licht', GLUT, 0.2, 0)
    haus(s, *(I + V(0.018, 0.020, 0.018)), 0.044, 0.028, 0.036, '#a8483c', '#f0dcb8', 1.0, 0.35, 4, 'Wal', fenster=((-.24, .5), (.24, .5)))
    for x, z, g, f in ((0.062, 0.004, 0.056, '#3c8a50'), (0.082, 0.026, 0.040, '#58a850'), (0.050, -0.028, 0.050, '#2f7a4a'), (-0.012, -0.030, 0.045, '#3c8a50')): s.dazu(tanne(*(I + V(x, 0.014, z)), g, f, int(g * 1e4)), 'Wal')
    s.halt('Atem', (-0.235, 0.150, 0), e='Wal'); s.funken('Atem', ['#fff6c0', '#a8e0ff', '#ffffff', '#ffd0f0'], 20, 0.0072, 0.17, 5)
    # ---- Wolkenmeer in drei Lagen und ein Boot
    for i, (y, z, b, per, ph, f, u) in enumerate(((-0.43, -1.55, 0.62, 260, 0.2, '#86b4e6', '#3458ae'), (-0.50, -1.20, 0.52, 200, 0.7, '#a8d0f4', '#4470c4'), (-0.585, -0.80, 0.42, 150, 0.4, '#cce4fc', '#5a84d4'), (-0.645, -0.42, 0.34, 120, 0.55, '#eef6ff', '#7098e2'))):
        W = 2.2; m = wolkenzug(W, b, f, u, 30 + i, 5 + i // 2, 4200)
        for h_ in (0, 1):   # zwei gleiche Hälften laufen nahtlos hintereinander her
            n_ = f'Meer{i}{h_}'; s.teil(n_, (0, 0, 0), [['k', per, (ph + 0.5 * h_) % 1, 0, [[0, -W, 0, 0, 0, 0, 0, 1], [per, W, 0, 0, 0, 0, 0, 1]]]]); s.dazu(m.kopie().rueck(0, y, z), n_)
    s.dazu(gitter(lambda u, v: np.stack([(u - 0.5) * 4.0, -0.80 + v * 0.36, -0.10 - v * 1.6], -1), 10, 5, lambda P, N: misch('#7ea4e6', '#4a72c6', stufe(-P[:, 2], 0.3, 1.5))))
    s.halt('Boot', (-0.235, -0.415, -0.62), (0, 0.5, 0), [['s', 1, 0.014, 0.16, 0], ['s', 5, 0.10, 0.13, 0.2], ['s', 3, 0.05, 0.11, 0.5], ['s', 0, 0.05, 0.022, 0]], g=1.15)
    k = Knete(0.012).ei((0, 0, 0), (0.062, 0.030, 0.026), '#a8683c').ei((0, 0.024, 0), (0.056, 0.022, 0.0195), '#6a3c20', 0.004, weg=True); s.dazu(k.netz(0.0032, 1500), 'Boot', HOLZ); s.dazu(rohr([(0.004, -0.004, 0), (0.004, 0.120, 0)], 0.0024, '#6a4024', 6), 'Boot')
    seg = gitter(lambda u, v: np.stack([0.007 + (1 - v) * u * 0.052, 0.022 + v * 0.090, 0.016 * np.sin(u * math.pi) * (1 - v)], -1), 7, 7, '#fff0d8'); s.dazu(seg + Netz(seg.P - V(0, 0, 0.001), seg.F[:, ::-1], seg.C * 0.85, -seg.N), 'Boot'); s.dazu(flach([(-0.002, 0.032), (-0.002, 0.108), (-0.036, 0.030)], '#e8584c') + Netz([(-0.002, 0.032, -0.001), (-0.002, 0.108, -0.001), (-0.036, 0.030, -0.001)], [[0, 1, 2]], '#c04840', [(0, 0, -1)] * 3), 'Boot')
    s.dazu(kugel(0.0085, (-0.052, 0.040, 0), '#ffd070', 9, 6), 'Boot', GLUT, 0.6, 0.4); s.dazu(rohr([(-0.052, 0.014, 0), (-0.052, 0.034, 0)], 0.0016, '#4a2c1c', 4), 'Boot')
    s.teil('Schnuppe', (0, 0, 0), [['k', 11, 0.3, 0, [[0, -0.9, 0.95, -1.55, 0, 0, 0, 0], [0.08, -0.8, 0.90, -1.55, 0, 0, 0, 1], [0.8, 0.30, 0.42, -1.55, 0, 0, 0, 0.7], [0.95, 0.45, 0.35, -1.55, 0, 0, 0, 0], [11, 0.45, 0.35, -1.55, 0, 0, 0, 0]]]]); s.dazu(rohr([(0, 0, 0), (-0.26, 0.115, 0)], lambda t: 0.006 * (1 - t), '#e0f4ff', 5), 'Schnuppe', GLUT)
    return s
