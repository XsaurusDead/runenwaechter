from dinge import *
FEU = lambda t: misch(misch('#ffe680', '#ff8a1e', stufe(t, 0.0, 0.5)), '#c81e1a', stufe(t, 0.45, 1.0))
def feder(l, b, s0=0.0, s1=1.0, n=7, woelb=0.12, spitz=1.0): m = blatt(l, b, '#ffffff', n, woelb, spitz); return m.farbe(lambda P, N, C: C * FEU(s0 + (s1 - s0) * np.clip(P[:, 1] / l, 0, 1)))
def vulkan(s, p, r, h, fels, saat=1, lava=True):
    """Kegel mit Krater und Lavarinnen"""
    x0, y0, z0 = p; pr = lambda v: r * (0.16 + 0.84 * (1 - v) ** 1.7)
    def fn(u, v): a = u * TAU; ra = pr(v) * (1 + 0.10 * np.sin(a * 5 + saat) * (1 - v) + 0.05 * np.sin(a * 11 + v * 7)); return np.stack([x0 + np.cos(a) * ra, y0 + v * h, z0 - np.sin(a) * ra * 0.7], -1)
    m = gitter(fn, nseg(56, 14), nseg(22, 6), '#ffffff'); m.F = m.F if (m.N[:, 2] * np.sign(m.P[:, 2] - z0)).mean() > 0 else m.F[:, ::-1]; m.N = normalen(m.P, m.F); s.dazu(m.farbe(lambda P, N, C: misch(fels, '#1c0f1c', stufe(rausch(P, 9, saat, 3), -0.2, 0.6))))
    if not lava: return
    s.dazu(kugel((pr(1.0) * 0.98, 0.022, pr(1.0) * 0.7), (x0, y0 + h, z0), '#ffd060', 14, 7), art=GLUT, a=0.3, b=0.15)
    for a0, br, bis, sw in ((-1.45, 0.026, -0.25, 1), (-1.95, 0.018, 0.30, 2), (-0.95, 0.016, 0.42, 3)):
        vv = np.linspace(1.0, bis, nseg(30, 9)); aa = a0 + 0.13 * np.sin(vv * 9 + sw) + 0.05 * np.sin(vv * 21 + sw); ra = pr(np.minimum(vv, 1)) * (1 + 0.10 * np.sin(-aa * 5 + saat) * (1 - vv)) + 0.012; w = br * (0.45 + 0.75 * (1 - vv)) * (1 if bis < 0 else np.sqrt(np.clip((vv - bis) / 0.12, 0, 1))) * (1 + 0.25 * np.sin(vv * 37 + sw)); L = np.stack([x0 + np.cos(aa) * ra, y0 + vv * h, z0 - np.sin(aa) * ra * 0.7 + 0.01], -1); T = np.stack([-np.sin(aa), 0 * aa, -np.cos(aa) * 0.7], -1)
        P = np.stack([L - T * w[:, None], L + T * w[:, None]], 1).reshape(-1, 3); i = np.arange(len(vv) - 1) * 2; F = np.concatenate([np.stack([i, i + 1, i + 2], 1), np.stack([i + 1, i + 3, i + 2], 1)]); n = Netz(P, F, '#f2500e', G=1.0); n.F = n.F if n.N[:, 2].mean() > 0 else n.F[:, ::-1]; n.N = np.tile(V(0, 0.4, 0.9), (len(P), 1)); s.dazu(n, art=FLUSS)

def phoenixnest():
    s = Szene('Phoenixnest', 'Das Phönixnest', '#3a0a0a', '#ff6a28', sonne=[-0.35, 0.60, 0.70], licht='#ffd9a0', schatten='#5a2448', himmel='#c0503c', nebel='#d8603c', dunst=0.50, rand=0.75, art=1, hell=1.08)
    s.himmel(lambda P: misch(misch('#ffbc58', '#d8482e', stufe(P[:, 1], -0.55, 0.05)), '#4a1440', stufe(P[:, 1], 0.05, 1.0)))
    vulkan(s, (0.34, -0.78, -1.55), 0.95, 1.02, '#5a3040', 2); vulkan(s, (-0.75, -0.80, -1.72), 0.75, 0.62, '#6a3848', 5, False)
    s.ort('Rauch', (0.34, 0.26, -1.55)); s.rauch('Rauch', '#7a4a5a', 18, 0.075, 0.75, 3); s.ort('Glut', (0.34, 0.25, -1.50)); s.funken('Glut', ['#ffd060', '#ff8a30'], 16, 0.013, 0.22, 4)
    # ---- Vorberge und Felsnadel mit glühenden Rissen
    m = gitter(lambda u, v: np.stack([(u - 0.5) * 3.4, -0.62 + 0.10 * np.sin(u * 13) + 0.05 * np.sin(u * 31 + 1) - 0.5 * v, -1.15 + 0.30 * v], -1), nseg(60, 16), 4, '#ffffff'); m.F = m.F if m.N[:, 2].mean() > 0 else m.F[:, ::-1]; m.N = normalen(m.P, m.F); s.dazu(m.farbe(lambda P, N, C: misch('#4a2436', '#2a1424', stufe(rausch(P, 12, 3, 2), -0.3, 0.5))))
    B = V(0.0, -0.335, -0.56); fels = lambda P, N, C: misch(misch('#5c3a40', '#341e2a', stufe(rausch(P, 14, 2, 3), -0.3, 0.5)), '#9a6a58', stufe(N[:, 1], 0.12, 0.6))
    def nadel(u, v): a = u * TAU; r = 0.215 + 0.115 * v ** 1.5; q = np.stack([np.cos(a) * r, -v * 0.62, -np.sin(a) * r * 0.9], -1); Q = np.stack([np.cos(a), -v * 2.4, np.sin(a)], -1); f = 1 + 0.17 * rausch(Q, 2.4, 5, 3) + 0.07 * np.abs(rausch(Q * (1, 2.2, 1), 6.0, 9, 2)) + 0.045 * np.sin(v * 21 + 2.5 * rausch(Q, 2.0, 3, 1)); q[..., 0] *= f; q[..., 2] *= f; return q + B
    n = gitter(nadel, nseg(72, 16), nseg(36, 8), '#ffffff', zu=True); n.F = n.F if (n.N * (n.P - B) * (1, 0, 1)).sum(1).mean() > 0 else n.F[:, ::-1]; n = Netz(n.P, n.F, '#ffffff'); s.dazu(n.farbe(fels))
    s.dazu(kugel((0.225, 0.040, 0.205), B + V(0, -0.004, 0), '#5c3a40', 26, 8).farbe(fels))
    r = np.random.default_rng(6)
    for i in range(7 if D.name == 'pc' else 5):   # Risse
        a = -1.55 + (i - 3) * 0.32 + r.uniform(-0.1, 0.1); pts = []; v = r.uniform(0.15, 0.4)
        for _ in range(6): q = nadel(np.array(a / TAU % 1), np.array(v)); d = (q - B) * (1, 0, 1); pts.append(B + (q - B) + d / np.linalg.norm(d) * 0.004); a += r.uniform(-0.15, 0.15); v += r.uniform(0.045, 0.095)
        s.dazu(rohr(linie(pts, 2), lambda t: 0.0080 * math.sin(math.pi * min(1, 0.12 + t * 0.88)), '#ff9a30', 4), art=GLUT, a=i * 0.14, b=0.35)
    # ---- Nest: geflochtene Zweige, dazwischen Goldfedern und Glut
    O = B + V(0, 0.055, 0); ringe = {'pc': 240, 'q': 64, 'qf': 20}[D.name]; L = []
    s.dazu(gitter(lambda u, v: np.stack([np.cos(u * TAU) * (0.205 + 0.050 * np.cos(v * TAU)), 0.046 * np.sin(v * TAU), -np.sin(u * TAU) * (0.205 + 0.050 * np.cos(v * TAU)) * 0.92], -1) + O, nseg(40, 14), nseg(10, 5), '#6a4028').farbe(lambda P, N, C: C * (0.6 + 0.6 * stufe(rausch(P, 60, 2, 2), -0.4, 0.5))[:, None]))
    for i in range(ringe):
        a = r.uniform(0, TAU); la = r.uniform(0.35, 0.75); ps = r.uniform(0, TAU); dy = r.uniform(-0.25, 0.25); q = []
        for k in range(5): b = a + la * (k / 4 - 0.5); w = ps + dy * (k - 2); R = 0.205 + 0.058 * math.cos(w) + r.uniform(-0.004, 0.004); q.append(O + V(math.cos(b) * R, 0.053 * math.sin(w) + r.uniform(-0.004, 0.004), -math.sin(b) * R * 0.92))
        q[0] += r.normal(size=3) * 0.012; q[-1] += r.normal(size=3) * 0.016; f = ['#8a5a34', '#6a4026', '#a87444', '#54301e'][i % 4]; g = r.uniform(0.0036, 0.0066) * (1.5 if D.name != 'pc' else 1); L.append(rohr(linie(q, 2 if D.name == 'pc' else 1), lambda t: g * (1 - 0.55 * abs(2 * t - 1) ** 3), f, 5, deckel=False))
    s.dazu(verbinde(L)); s.dazu(kugel((0.175, 0.030, 0.160), O + V(0, -0.012, 0), '#a8703c', 22, 7).farbe(lambda P, N, C: C * (0.7 + 0.5 * stufe(rausch(P, 70, 4, 2), -0.3, 0.4))[:, None]))
    for i in range(16 if D.name == 'pc' else 8):
        a = r.uniform(0, TAU); s.dazu(feder(r.uniform(0.07, 0.11), 0.024, 0.0, 0.9).dreh(r.uniform(-0.5, 0.3), 0, 0).dreh(0, -a + math.pi / 2 + r.uniform(-0.4, 0.4), 0).rueck(*(O + V(math.cos(a) * 0.235, 0.012, -math.sin(a) * 0.215))), art=WIND, a=r.random(), b=0.12)
    for i in range(9 if D.name != 'qf' else 4): a = -math.pi / 2 + r.uniform(-1.4, 1.4); s.dazu(kugel(r.uniform(0.004, 0.007), O + V(math.cos(a) * 0.255, r.uniform(-0.03, 0.02), -math.sin(a) * 0.235), '#ffa040', 6, 4), art=GLUT, a=r.random(), b=0.6)
    # ---- Eier: eins wackelt, durch die Risse leuchtet es
    def ei(P, N, C, c): d = P - c; w = np.sin(d[:, 1] * 95 + 3.0 * np.sin(np.arctan2(d[:, 0], d[:, 2]) * 4)); return misch(misch('#e04a24', '#ffb040', stufe(d[:, 1], -0.05, 0.06)), '#ffe49a', stufe(w, 0.55, 0.85) * 0.8)
    for n_, c, g, b in (('Ei', O + V(0.108, 0.058, 0.035), 1.0, [['k', 5.2, 0, 1, [[0, 0, 0, 0, 0, 0, 0, 1], [3.6, 0, 0, 0, 0, 0, 0, 1], [3.75, 0, 0, 0, 0, 0, 0.16, 1], [3.9, 0, 0, 0, 0, 0, -0.15, 1], [4.05, 0, 0, 0, 0.05, 0, 0.12, 1], [4.2, 0, 0, 0, 0, 0, -0.08, 1], [4.4, 0, 0, 0, 0, 0, 0, 1], [5.2, 0, 0, 0, 0, 0, 0, 1]]]]), ('Ei2', O + V(-0.110, 0.046, 0.045), 0.86, [])):
        t = 'Welt' if not b else s.teil(n_, c - V(0, 0.045, 0), b); e = dreh([(0.0, -0.058 * g)] + [(0.047 * g * math.sin(v) * (1 - 0.13 * -math.cos(v)), -0.058 * g * math.cos(v) * (1.0 if v < 1.57 else 1.18)) for v in np.linspace(0.2, math.pi - 0.15, 14)] + [(0.0, 0.0685 * g)], '#ffffff', 22, 0.6).rueck(*c).dreh(0, 0, 0); s.dazu(e.farbe(lambda P, N, C: ei(P, N, C, c)), t)
        if b:
            for k, (w0, y0) in enumerate(((0.10, 0.030), (0.55, 0.012), (-0.45, 0.018))):
                pts = []; w, y = w0, y0
                for j in range(5): rr = 0.0478 * math.sqrt(max(0.02, 1 - (y / 0.066) ** 2)); pts.append(c + V(math.sin(w) * rr, y, math.cos(w) * rr)); w += (-1) ** j * 0.16 + 0.05; y += 0.010 * (1 if k != 1 else -1)
                s.dazu(rohr(pts, 0.0022, '#fff0a0', 4), t, GLUT, 0.3 * k, 0.5)
    # ---- Küken
    K = O + V(-0.006, 0.030, -0.005); GE, OR, RO, HE = '#ffc848', '#ff8a2a', '#d8341e', '#fff0b8'; piep = lambda A, B: [['k', 9.0, 0, 1, [[0, *A], [2.0, *A], [2.12, *B], [2.30, *A], [2.42, *B], [2.62, *A], [6.0, *A], [6.1, *B], [6.25, *A], [6.35, *B], [6.5, *A], [6.6, *B], [6.85, *A], [9, *A]]]]
    s.teil('Leib', K, [['s', 1, 0.004, 0.55, 0], ['s', 5, 0.035, 0.27, 0.2]]); fl = lambda P: 0.0042 * rausch(P, 62, 7, 2)
    bauch = lambda P, N, C: misch(misch(OR, RO, stufe(-N[:, 2], -0.2, 0.7)), HE, stufe(P[:, 2] - K[2] - 0.045 - 0.6 * np.abs(P[:, 0] - K[0]) * 0.5 + 0.012 * rausch(P, 60, 3, 2), 0.0, 0.03))
    s.dazu(Knete(0.03).ei(K + V(0, 0.070, 0), (0.082, 0.078, 0.076), OR).ei(K + V(0, 0.045, 0.012), (0.088, 0.055, 0.080), OR).ei(K + V(0, 0.060, -0.07), (0.035, 0.022, 0.045), RO, 0.03, (0.5, 0, 0)).netz(0.0062, 5200, rauh=fl).farbe(bauch), 'Leib')
    for i, a in enumerate((-0.5, -0.17, 0.17, 0.5)): s.dazu(feder(0.115, 0.032, 0.2, 1.0).dreh(-0.85, a, 0).rueck(*(K + V(a * 0.04, 0.062, -0.085))), 'Leib', WIND, i * 0.2, 0.25)
    H = K + V(0.0, 0.172, 0.018); s.teil('Kopf', H - V(0, 0.035, 0.01), [['k', 12, 0.1, 1, [[0, 0, 0, 0, 0, 0, 0, 1], [1.6, 0, 0, 0, 0, 0, 0, 1], [2.0, 0, 0, 0, -0.12, 0.42, 0.10, 1], [4.4, 0, 0, 0, -0.12, 0.42, 0.10, 1], [4.8, 0, 0.004, 0, -0.25, -0.10, -0.16, 1], [6.9, 0, 0.004, 0, -0.25, -0.10, -0.16, 1], [7.3, 0, 0, 0, 0.12, -0.45, -0.05, 1], [9.6, 0, 0, 0, 0.12, -0.45, -0.05, 1], [10.1, 0, 0, 0, 0, 0, 0, 1], [12, 0, 0, 0, 0, 0, 0, 1]]], ['s', 5, 0.03, 0.55, 0.1]], 'Leib')
    kopf = lambda P, N, C: misch(misch(GE, OR, stufe(P[:, 1] - H[1], -0.01, 0.05)), HE, stufe(-(np.abs(np.abs(P[:, 0] - H[0]) - 0.030) + np.abs(P[:, 1] - H[1] + 0.004)) + 0.035, 0.0, 0.02) * (P[:, 2] > H[2] + 0.02))
    s.dazu(Knete(0.02).ei(H, (0.069, 0.062, 0.062), GE).ei(H + V(0.034, -0.018, 0.022), (0.030, 0.026, 0.028), GE).ei(H + V(-0.034, -0.018, 0.022), (0.030, 0.026, 0.028), GE).netz(0.0050, 4200, rauh=lambda P: 0.0030 * rausch(P, 75, 2, 2)).farbe(kopf), 'Kopf')
    for i, (a, l) in enumerate(((-0.55, 0.052), (-0.25, 0.074), (0.04, 0.092), (0.32, 0.072), (0.6, 0.048))): s.dazu(feder(l, 0.026, 0.05, 1.0).dreh(-0.35, 0, -a).rueck(*(H + V(a * 0.042, 0.052, -0.008))), 'Kopf', FAHNE, (0.25 + 0.12 * i), i * 0.17)
    # Augen: offen oder zu, blinzelt
    zu = [[0, 0, 0, 0, 0, 0, 0, 0.0], [3.3, 0, 0, 0, 0, 0, 0, 0.0], [3.31, 0, 0, 0, 0, 0, 0, 1], [3.45, 0, 0, 0, 0, 0, 0, 1], [3.46, 0, 0, 0, 0, 0, 0, 0.0], [4.7, 0, 0, 0, 0, 0, 0, 0.0]]; au = [[k[0], *k[1:7], 1.0 - k[7]] for k in zu]; s.teil('Auf', H + V(0, 0, 0.03), [['k', 4.7, 0, 0, au]], 'Kopf'); s.teil('Zu', H + V(0, 0, 0.03), [['k', 4.7, 0, 0, zu]], 'Kopf')
    for sx in (-1, 1):
        e = H + V(sx * 0.0290, 0.0035, 0.0545); s.dazu(kugel((0.0165, 0.0185, 0.0090), e, '#5a1c10', 18, 12, 1.0).um(e, 0, sx * 0.34, 0), 'Auf'); q = e + V(sx * 0.0012, -0.001, 0.0052); s.dazu(kugel((0.0100, 0.0125, 0.0052), q, '#140608', 14, 9, 1.0).um(q, 0, sx * 0.30, 0), 'Auf'); s.dazu(kugel(0.0040, e + V(-0.0045, 0.0075, 0.0095), '#ffffff', 8, 6), 'Auf', GLUT); s.dazu(kugel(0.0020, e + V(0.0050, -0.0055, 0.0098), '#ffd8a0', 6, 4), 'Auf', GLUT)
        s.dazu(rohr([H + V(sx * (0.029 + 0.0055 * i), 0.0025 - 0.0065 * math.cos(math.pi * i / 6), 0.0615 - abs(sx * i - 0) * 0.0009) for i in range(-3, 4)], 0.0018, '#6a2412', 5), 'Zu')
        s.dazu(kugel((0.0105, 0.0060, 0.0040), H + V(sx * 0.044, -0.0165, 0.0505), '#ff8a78', 9, 5), 'Kopf')
    for n_, y, ry, st in (('SchnabelO', -0.0085, [0, 0, 0, -0.10, 0, 0, 1], 1), ('SchnabelU', -0.0150, [0, 0, 0, 0.42, 0, 0, 1], -1)): p = H + V(0, y, 0.050); s.teil(n_, p, piep([0, 0, 0, 0, 0, 0, 1], ry), 'Kopf'); s.dazu(Knete(0.004).kap(p + V(0, 0, 0.004), p + V(0, -0.0055 if st > 0 else 0.0005, 0.0285 if st > 0 else 0.0225), 0.0105 if st > 0 else 0.0085, 0.0022, '#f0a020' if st > 0 else '#d07a18').netz(0.0022, 700, 0.6), n_)
    # Flügelchen flattern beim Piepsen
    for sx, n_ in ((-1, 'FluegelL'), (1, 'FluegelR')):
        p = K + V(sx * 0.074, 0.098, 0.006); s.teil(n_, p, piep([0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, sx * 1.05, 1]) + [['s', 5, sx * 0.05, 0.55, 0.3]], 'Leib'); s.dazu(kugel((0.017, 0.030, 0.026), p + V(sx * 0.004, -0.014, 0), OR, 12, 8), n_)
        for i in range(5): s.dazu(feder(0.058 + 0.010 * math.sin(i * 0.9), 0.021, 0.1, 0.95).dreh(0, sx * math.pi / 2, 0).dreh((i - 2) * 0.24, 0, 0).dreh(0, 0, math.pi - sx * 0.10).rueck(*(p + V(sx * (0.014 + 0.001 * i), -0.012, (i - 2) * -0.009))), n_)
    # ---- Altvogel zieht am Himmel seine Kreise
    s.teil('Alt', (0, 0.255, -0.98), [['o', 0.43, 0.045, 0.24, 0.072, 0.05, -0.32]]); A0 = V(0, 0.255, -0.98); gl = lambda m, t: s.dazu(m, t, GLUT, 0.2, 0.05)
    A = Netz.kopie; k = Knete(0.02).ei(A0, (0.028, 0.026, 0.062), '#ff8a28').kap(A0 + V(0, 0.008, 0.045), A0 + V(0, 0.034, 0.088), 0.017, 0.012, '#ffb040').ei(A0 + V(0, 0.040, 0.095), (0.015, 0.015, 0.018), '#ffd060').kap(A0 + V(0, 0.038, 0.110), A0 + V(0, 0.034, 0.126), 0.006, 0.0015, '#fff0b0', 0.004).ei(A0 + V(0, 0.0, -0.06), (0.015, 0.011, 0.04), '#d8341e'); gl(k.netz(0.0045, 1500).farbe(lambda P, N, C: C * (0.62 + 0.38 * stufe(N[:, 1], -0.6, 0.6))[:, None]), 'Alt')
    for i, a in enumerate((-0.30, -0.10, 0.10, 0.30)):
        l = 0.23 + 0.08 * (i in (1, 2)); m = feder(l, 0.050, 0.0, 0.85, 12, 0.05); m.C *= 1.9; m = m.dreh(-math.pi / 2, 0, (0.9, -0.9, 0.9, -0.9)[i]).dreh(0, a, 0).rueck(*(A0 + V(0, 0, -0.075))); s.dazu(m, 'Alt', FAHNE, np.clip((A0[2] - 0.075 - m.P[:, 2]) / l, 0, 1), i * 0.2)
    for i in range(3): gl(feder(0.034, 0.010, 0, 1).dreh(-0.9 + 0.3 * i, 0, 0).rueck(*(A0 + V(0, 0.050, 0.090 - 0.006 * i))), 'Alt')
    for sx, n1, n2 in ((-1, 'SchwingeL', 'HandL'), (1, 'SchwingeR', 'HandR')):
        p = A0 + V(sx * 0.018, 0.012, 0.012); s.teil(n1, p, [['s', 5, sx * 0.52, 1.05, 0], ['k', 1, 0, 0, [[0, 0, 0, 0, 0, 0, sx * 0.10, 1]]]], 'Alt'); p2 = p + V(sx * 0.115, 0, 0.012); s.teil(n2, p2, [['s', 5, sx * 0.48, 1.05, -0.17]], n1)
        lg = lambda m: m.dreh(-math.pi / 2, 0, 0)
        for i in range(7): t = i / 6; gl(lg(feder(0.085 + 0.02 * t, 0.034, 0.05, 0.95)).dreh(0, sx * -0.10 * t, 0).rueck(*(p + V(sx * (0.006 + 0.112 * t), -0.001 * i, 0.012 * t))), n1)
        for i in range(8): t = i / 7; gl(lg(feder(0.105 + 0.050 * t - 0.03 * t * t, 0.030, 0.1, 1.0)).dreh(0, sx * -(0.10 + 1.15 * t), 0).rueck(*(p2 + V(sx * (0.002 + 0.055 * t), -0.001 * i, 0.004 * t))), n2)
        gl(rohr(linie([p, p + V(sx * 0.055, 0.004, 0.018), p2], 3), 0.0095, '#ffb440', 7), n1); gl(rohr(linie([p2, p2 + V(sx * 0.035, 0.002, 0.008), p2 + V(sx * 0.068, 0, 0.002)], 3), lambda t: 0.0092 * (1 - 0.6 * t), '#ffcc58', 7), n2)
    for i, (x, y, z) in enumerate(((-0.25, -0.36, -0.40), (0.22, -0.40, -0.42), (0.0, -0.28, -0.66))): n_ = s.ort(f'Funken{i}', (x, y, z)); s.funken(n_, ['#ffd060', '#ff9030', '#ffe8a0'], 12, 0.0062, 0.26, 7 + i)
    return s
