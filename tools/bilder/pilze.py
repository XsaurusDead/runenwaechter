from dinge import *
def pilz(s, p, h, r, hut, punkte, saat, tuer=0.0, fenster=(), rauch=None, neig=0.0, lampe=True, name=''):
    """Pilzhaus: bauchiger Stiel, Hut mit Tupfen und Lamellen, runde Tür, Fenster, Schornstein. p = Fußpunkt, h = Höhe bis zum Hutrand, r = Hutradius"""
    q = np.random.default_rng(saat); O = V(*p); R = rot(0, 0, neig); setze = lambda m: m.dreh(0, 0, neig).rueck(*O); st = r * 0.46
    prof = [(st * (1.0 + 0.10 * math.sin(v * 5) + 0.24 * (1 - v) ** 3 + 0.10 * math.sin(v * math.pi)), v * h) for v in np.linspace(0, 1.06, 14)]; rad = lambda y: np.interp(y, [b for _, b in prof], [a for a, _ in prof])
    s.dazu(setze(dreh(prof, '#ffffff', 30).farbe(lambda P, N, C: misch('#f4e4c8', '#c8a888', stufe(rausch(P * (1, 0.25, 1), 26 / r * 0.2, saat, 3), -0.1, 0.6)) * (0.72 + 0.28 * stufe(P[:, 1] / h, 0.0, 0.25))[:, None])))
    hh = r * 0.86; kr = lambda v: (r * math.cos(v * math.pi / 2) ** 0.72 * (1 + 0.05 * math.sin(v * 7)), h + hh * math.sin(v * math.pi / 2)); pr = [kr(v) for v in np.linspace(0, 1, 14)]; well = lambda P: 1 + 0.035 * np.sin(np.arctan2(P[:, 2], P[:, 0]) * 5 + saat) * np.clip(1 - (P[:, 1] - h) / hh, 0, 1)
    def form(m): w = well(m.P)[:, None]; m.P = m.P * np.where([True, False, True], w, 1.0); return m
    s.dazu(setze(form(dreh([(r * 0.96, h - r * 0.045), (r * 1.01, h - r * 0.02)] + pr, '#ffffff', 40, 0.35).farbe(lambda P, N, C: misch(hut[1], hut[0], stufe((P[:, 1] - h) / hh + 0.10 * rausch(P, 7 / r, saat, 2), 0.05, 0.85))))))
    s.dazu(setze(form(dreh([(st * 0.9, h + r * 0.10), (r * 0.6, h + r * 0.03), (r * 0.96, h - r * 0.045)][::-1], '#ffffff', 72, a0=0).farbe(lambda P, N, C: C * lin('#f0d4b4') * (0.62 + 0.38 * np.sin(np.arctan2(P[:, 2], P[:, 0]) * 36))[:, None]))))
    n = 0
    for i in range(punkte):   # Tupfen
        a = i * 2.399 + saat; v = 0.12 + 0.80 * ((i + 0.5) / punkte) ** 0.8; R1, Y1 = kr(v); R2, Y2 = kr(min(0.999, v + 0.02)); t = V(R2 - R1, Y2 - Y1); t /= np.linalg.norm(t); no = V(math.cos(a) * t[1], -t[0], -math.sin(a) * t[1])
        if no[2] < -0.45: continue
        c = V(math.cos(a) * R1, Y1, -math.sin(a) * R1); g = r * q.uniform(0.06, 0.135) * (1 - 0.2 * v); m = kugel((g, g * 0.32, g), (0, 0, 0), '#fff4e0', 12, 6); y = no; x = np.cross(y, V(0, 0, 1)); x /= np.linalg.norm(x); m2 = np.stack([x, y, np.cross(x, y)], 1); m.P = m.P @ m2.T + c; m.N = m.N @ m2.T; s.dazu(setze(form(m)))
    auf = lambda a, y, ab=0.0: (V(math.sin(a) * (rad(y) + ab), y, math.cos(a) * (rad(y) + ab)), a)
    # Tür mit Bogen, Rahmen, Klinke, Trittstein
    b, hd = st * 0.36, h * 0.42; c, a = auf(tuer, 0.0, -st * 0.10); dr = lambda m: setze(m.dreh(0, a, 0).rueck(*c)); bog = lambda b, h_: [(-b, 0), (b, 0)] + [(b * math.cos(w), h_ - b + b * 1.05 * math.sin(w)) for w in np.linspace(0, math.pi, nseg(12, 5))]
    def platte_(poly, z0, z1, f): k = np.array(poly); m = flach(k, f, z1); n_ = len(k); i = np.arange(n_); j = (i + 1) % n_; P = np.vstack([np.c_[k, np.full(n_, z0)], np.c_[k, np.full(n_, z1)]]); return m + kantig(Netz(P, np.concatenate([np.stack([i, j, j + n_], 1), np.stack([i, j + n_, i + n_], 1)]), f))
    s.dazu(dr(platte_(bog(b * 1.24, hd * 1.10), 0, st * 0.20, '#7a5236')), art=FEST); s.dazu(dr(platte_(bog(b, hd), 0, st * 0.225, '#b0662c')), art=HOLZ); s.dazu(dr(kugel(b * 0.12, (b * 0.62, hd * 0.46, st * 0.25), '#ffd060', 8, 5, 0.9)))
    s.dazu(dr(kugel((b * 0.26, b * 0.26, b * 0.10), (0, hd * 0.70, st * 0.225), '#ffd878', 12, 6)), art=FENSTER, a=q.random(), b=0); s.dazu(setze(kugel((b * 1.5, h * 0.030, b * 0.95), auf(tuer, 0.0, b * 0.8)[0] + V(0, 0.002, 0), '#9a948c', 12, 6)))
    for fa, fy, fg in fenster:
        c2, a2 = auf(fa, fy * h, -st * 0.045); fz = lambda m: setze(m.dreh(0, a2, 0).rueck(*c2)); g = st * fg; w = np.linspace(0, TAU, nseg(18, 8) + 1)
        s.dazu(fz(rohr(np.stack([np.cos(w) * g, np.sin(w) * g, 0 * w + st * 0.06], 1), g * 0.20, '#7a5236', 6, deckel=False))); s.dazu(fz(kugel((g, g, g * 0.22), (0, 0, st * 0.045), '#ffcf66', 16, 6)), art=FENSTER, a=q.random(), b=0)
        if D.name != 'qf': s.dazu(fz(kasten((g * 0.14, g * 2, g * 0.10), (0, 0, st * 0.045 + g * 0.24), '#6a4428') + kasten((g * 2, g * 0.14, g * 0.10), (0, 0, st * 0.045 + g * 0.24), '#6a4428')))
        if D.name == 'pc':   # Blumenkasten
            s.dazu(fz(kasten((g * 2.2, g * 0.42, g * 0.55), (0, -g * 1.32, st * 0.06 + g * 0.30), '#8a5a34')), art=HOLZ)
            for i in range(7): s.dazu(fz(kugel(g * 0.21, ((i / 6 - 0.5) * g * 1.9, -g * (0.98 + 0.10 * (i % 2)), st * 0.06 + g * (0.32 + 0.12 * (i % 3 - 1))), ['#ff7aa8', '#ffd860', '#ffffff', '#b880ff'][(i + saat) % 4] if i % 2 else '#4a9a48', 7, 5)))
    if rauch:
        a = rauch; R1, Y1 = kr(0.48); c = V(math.sin(a) * R1 * 0.95, Y1 - r * 0.05, math.cos(a) * R1 * 0.95); s.dazu(setze(dreh([(r * 0.075, 0), (r * 0.075, r * 0.40), (r * 0.105, r * 0.40), (r * 0.105, r * 0.46), (0.0, r * 0.45)], '#8a7a78', 12).rueck(*c)), art=MAUER); o = R @ (c + V(0, r * 0.48, 0)) + O; s.ort('Rauch' + name, o); s.rauch('Rauch' + name, '#b8d0c8', 13, r * 0.14, r * 1.9, saat)
    if lampe: a = tuer + 0.62; c = R @ auf(a, h * 0.50, st * 0.16)[0] + O; s.dazu(rohr([c + V(0, 0.012, -st * 0.2), c + V(0, 0.016, 0)], 0.0022, '#5a4030', 5)); s.dazu(kugel((0.0095, 0.0125, 0.0095), c, '#ffe080', 10, 7), art=GLUT, a=q.random(), b=0.30); s.dazu(dreh([(0.0115, 0.009), (0.0, 0.018)], '#5a4030', 8).rueck(*c))

def farn(p, g, farbe, saat):
    r = np.random.default_rng(saat); L = []
    for i in range(7 if D.name == 'pc' else 5):
        a = i / 7 * TAU + r.uniform(-0.3, 0.3); n = 7 if D.name == 'pc' else 4; k = r.uniform(0.7, 1.1) * g
        w = np.linspace(0, 1, n + 1); P = np.stack([np.zeros(n + 1), np.sin(w * 1.9) * k * 0.62, w * k], 1)
        for j in range(n):
            br = k * 0.17 * math.sin((j + 1) / (n + 0.6) * math.pi) ** 0.7 + 0.002
            for sg in (-1, 1): c = P[j]; e = (P[j] + P[j + 1]) / 2 + V(sg * br, -br * 0.12, 0); L.append(Netz([c, P[j + 1], e, c - V(0, 0.0008, 0), P[j + 1] - V(0, 0.0008, 0), e - V(0, 0.0008, 0)], [[0, 1, 2], [5, 4, 3]] if sg < 0 else [[0, 2, 1], [3, 4, 5]], lin(farbe) * (0.55 + 0.6 * (j + 1) / n)).dreh(0, a, 0))
    m = verbinde(L); m.N = m.N * 0.35 + V(0, 0.75, 0.35); m.N /= np.linalg.norm(m.N, axis=1, keepdims=True); return m.rueck(*p)

def pilzdorf():
    s = Szene('Pilzdorf', 'Das Pilzdorf', '#0c2e18', '#58d878', sonne=[-0.45, 0.70, 0.55], licht='#f4f2c0', schatten='#1c4a5c', himmel='#3c9a90', nebel='#4a9c94', dunst=0.55, rand=0.60, art=2, hell=1.12)
    s.himmel(lambda P: misch(misch('#7ad0a0', '#2c7a7c', stufe(P[:, 1], -0.45, 0.15)), '#0c2c3c', stufe(P[:, 1], 0.1, 1.0)))
    r = np.random.default_rng(4); boden = lambda x, z: -0.405 + 0.075 * np.sin(x * 3.1 + 0.6) * np.cos(z * 2.2) + 0.02 * np.sin(x * 9 + z * 7) + np.clip(-z - 0.55, 0, 2) * 0.17 - np.clip(z + 0.42, 0, 1) * 0.24
    weg = lambda z: 0.045 + 0.13 * np.sin(-z * 4.6 + 0.4); bach = lambda z: 0.345 + 0.10 * np.sin(-z * 3.4) - np.clip(z + 0.5, 0, 1) * 0.10
    def gel(u, v): x = (u - 0.5) * 3.2; z = -0.10 - v * 1.55; y = boden(x, z) - 0.055 * np.exp(-((x - bach(z)) / 0.060) ** 2); return np.stack([x, y, z], -1)
    def wiese(P, N): d = np.abs(P[:, 0] - weg(P[:, 2])) / 0.050; c = misch('#3f8c3c', '#8cc24a', stufe(rausch(P, 8, 2, 3), -0.4, 0.5)); c = misch('#c8a870', c, stufe(d + 0.25 * rausch(P, 40, 3, 2), 0.7, 1.2)); return misch('#6a5a44', c, stufe(np.abs(P[:, 0] - bach(P[:, 2])) / 0.075, 0.55, 1.0))
    NG, MG = {'pc': (110, 54), 'q': (46, 24), 'qf': (24, 12)}[D.name]; m = gitter(gel, NG, MG, wiese); m.F = m.F if m.N[:, 1].mean() > 0 else m.F[:, ::-1]; m.N = m.N if m.N[:, 1].mean() > 0 else -m.N; s.dazu(m)
    xx = np.linspace(-1.6, 1.6, NG + 1); K = np.stack([xx, boden(xx, -0.10 + 0 * xx) - 0.055 * np.exp(-((xx - bach(-0.10)) / 0.060) ** 2), -0.10 + 0 * xx], -1); L = [K + V(0, 0.001, -0.012), K + V(0, -0.012, 0.004), K * (1, 0, 1) + V(0, -0.62, 0), K * (1, 0, 1) + V(0, -1.05, -0.02)]   # vorn: angeschnittener Waldboden
    n_ = len(xx); i = np.arange(n_ - 1); F = np.concatenate([np.stack([i + n_ * k, i + n_ * k + n_, i + n_ * k + 1], 1) for k in range(3)] + [np.stack([i + n_ * k + 1, i + n_ * k + n_, i + n_ * k + n_ + 1], 1) for k in range(3)]); e = Netz(np.concatenate(L), F, '#ffffff'); e.F = e.F if e.N[:, 2].mean() > 0 else e.F[:, ::-1]; e = Netz(e.P, e.F, '#ffffff'); s.dazu(e.farbe(lambda P, N, C: misch('#4a3424', '#5f9a3c', np.concatenate([np.ones(n_ * 2), np.zeros(n_ * 2)])) * (0.8 + 0.35 * rausch(P, 30, 4, 2))[:, None]))
    z = np.linspace(-0.10, -1.62, nseg(34, 12)); w = 0.050; P = np.stack([np.stack([bach(z) - w, boden(bach(z), z) - 0.030, z], -1), np.stack([bach(z) + w, boden(bach(z), z) - 0.030, z], -1)], 1).reshape(-1, 3); i = np.arange(len(z) - 1) * 2; W = Netz(P, np.concatenate([np.stack([i, i + 1, i + 2], 1), np.stack([i + 1, i + 3, i + 2], 1)]), '#2c8aa0', np.tile(V(0, 1, 0), (len(P), 1)), 0.6); s.dazu(W, art=FLUSS, b=0)
    xb, yb = float(bach(-0.10)), float(boden(np.array(bach(-0.10)), -0.10)) - 0.030; fall = gitter(lambda u, v: np.stack([xb + (u - 0.5) * 2 * w, yb - 0.75 * v ** 1.6, -0.098 + 0.020 * np.sqrt(v)], -1), 3, nseg(14, 5), '#3c9ab0', 0.6); fall.F = fall.F if fall.N[:, 2].mean() > 0 else fall.F[:, ::-1]; fall.N = np.tile(V(0, 0.35, 0.93), (len(fall.P), 1)); s.dazu(fall, art=FLUSS, b=0)
    # Steg
    zb = -0.60; xb = bach(zb); yb = float(boden(xb, zb)); q = lambda t: V(xb + (t - 0.5) * 0.20, yb + 0.010 + 0.034 * math.sin(t * math.pi), zb)
    for i in range(9): t = (i + 0.5) / 9; e = q(t); s.dazu(kasten((0.0195, 0.007, 0.082), (0, 0, 0), ['#a8703c', '#8f5c30', '#b88048'][i % 3], 0.001).dreh(0, 0, math.cos(t * math.pi) * 0.42).rueck(*e))
    for dz in (-0.038, 0.038):
        s.dazu(rohr([q(t) + V(0, 0.040, dz) for t in np.linspace(0, 1, 7)], 0.0034, '#7a4c2a', 5))
        for t in (0.02, 0.5, 0.98): s.dazu(rohr([q(t) + V(0, -0.012, dz), q(t) + V(0, 0.047, dz)], 0.0038, '#6a4024', 5))
    # ---- alte Bäume und Laubdach
    for i, (x, zt, d) in enumerate(((-0.98, -1.25, 0.13), (-0.50, -1.48, 0.10), (0.74, -1.38, 0.12), (1.15, -1.10, 0.13), (0.16, -1.52, 0.080), (-1.35, -1.15, 0.12))):
        pts = linie([(x, -0.6, zt), (x + 0.02, 0.0, zt), (x + r.uniform(-0.06, 0.06), 0.55, zt), (x + r.uniform(-0.14, 0.14), 1.25, zt)], 4); s.dazu(rohr(pts, lambda t: d * (0.62 + 0.55 * (1 - t) ** 5), '#ffffff', 16).farbe(lambda P, N, C: misch('#4a3a38', '#2c2c34', stufe(rausch(P * (1, 0.12, 1), 30, i, 2), -0.3, 0.4)) * (0.8 + 0.3 * stufe(-P[:, 1], -0.2, 0.5))[:, None]))
    def laub(g, f0, f1, sa):
        m = kugel(1.0, (0, 0, 0), '#ffffff', *{'pc': (24, 14), 'q': (17, 11), 'qf': (13, 9)}[D.name]); P0 = m.P.copy(); m.P = P0 * (1 + 0.16 * rausch(P0, 4.5, sa, 2) + 0.10 * np.abs(rausch(P0, 13, sa + 1, 2)))[:, None] * (g, g * 0.62, g * 0.72); N = normalen(m.P, m.F); m.N = N if (N * P0).sum() > 0 else -N
        return m.farbe(lambda P, N, C: misch(f0, f1, stufe(N[:, 1] + 0.75 * rausch(P0, 9, sa, 2), -0.7, 0.9)))
    for i in range({'pc': 34, 'q': 15, 'qf': 8}[D.name]):
        x = r.uniform(-1.0, 1.0); zt = r.uniform(-1.45, -0.35); g = r.uniform(0.10, 0.18) * (0.6 + 0.55 * -zt) * (1 if D.name == 'pc' else 1.25); y = 0.62 + 0.30 * -zt - 0.22 * (abs(x) / (0.45 + 0.5 * -zt)) ** 1.5 + r.uniform(-0.02, 0.05); s.dazu(laub(g, '#134434', ['#5cae4c', '#7cc04c', '#3f9858'][i % 3], i).rueck(x, y, zt), art=WIND, a=r.random(), b=0.30)
    for i in range({'pc': 9, 'q': 5, 'qf': 0}[D.name]):   # Ranken mit Leuchtblüten
        x = r.uniform(-0.55, 0.55); zt = r.uniform(-0.75, -0.28); y1 = 0.62; l = r.uniform(0.16, 0.34) * (0.6 + abs(x)); s.dazu(rohr(linie([(x, y1, zt), (x + 0.012, y1 - l * 0.5, zt), (x - 0.006, y1 - l, zt)], 4), 0.0026, '#3c7a44', 4), art=WIND, a=i * 0.1, b=0.3); s.dazu(dreh([(0.0, 0.0), (0.0085, -0.004), (0.0120, -0.018), (0.0135, -0.022)][::-1], '#c8a0ff', 9).rueck(x - 0.006, y1 - l, zt), art=GLUT, a=r.random(), b=0.2)
    # ---- drei Häuser
    bd = lambda x, z_: (x, float(boden(np.array(x), np.array(z_))) - 0.012, z_)
    pilz(s, bd(-0.205, -0.86), 0.345, 0.255, ('#ff5a3c', '#b81c28'), 26, 3, 0.25, ((-0.52, 0.62, 0.17), (0.98, 0.60, 0.17), (0.25, 0.78, 0.13)), -0.6, 0.03, name='A')
    pilz(s, bd(0.205, -1.16), 0.250, 0.175, ('#ffb03c', '#d8602c'), 18, 5, -0.30, ((0.55, 0.62, 0.20),), 0.7, -0.05, name='B')
    pilz(s, bd(-0.335, -0.42), 0.150, 0.110, ('#8a6af0', '#4a3ac0'), 14, 8, 0.55, ((-0.25, 0.60, 0.22),), None, 0.04)
    # ---- Leuchtpilze, Farne, Blumen, Steine
    for i in range({'pc': 30, 'q': 16, 'qf': 7}[D.name]):
        zt = r.uniform(-1.1, -0.24); x = r.uniform(-0.62, 0.62) * (0.6 + -zt * 0.6)
        if abs(x - weg(zt)) < 0.07 or abs(x - bach(zt)) < 0.075: x = bach(zt) + 0.10 + r.uniform(0, 0.10)
        if math.hypot(x + 0.205, zt + 0.86) < 0.16 or math.hypot(x - 0.205, zt + 1.16) < 0.12 or math.hypot(x + 0.335, zt + 0.42) < 0.08: continue
        y = float(boden(np.array(x), np.array(zt))); g = r.uniform(0.012, 0.026); f = ['#6af0e0', '#58c8ff', '#b0ff9a'][i % 3]; s.dazu(rohr([(x, y - 0.004, zt), (x + g * 0.15, y + g * 1.3, zt)], g * 0.16, '#d0f0e0', 5)); s.dazu(dreh([(g * 0.95, 0), (g, g * 0.10), (g * 0.8, g * 0.55), (g * 0.35, g * 0.85), (0, g * 0.92)], f, 11).rueck(x + g * 0.15, y + g * 1.25, zt), art=GLUT, a=r.random(), b=0.12)
    for i, (x, zt, g) in enumerate(((-0.46, -0.30, 0.095), (0.44, -0.33, 0.105), (0.16, -0.24, 0.070), (-0.50, -0.70, 0.10), (0.56, -0.80, 0.12), (0.02, -1.02, 0.08), (-0.12, -0.25, 0.060))): s.dazu(None if D.name == 'qf' and i % 2 else farn((x, float(boden(np.array(x), np.array(zt))) - 0.004, zt), g, ['#7cd058', '#58b860', '#a0dc58'][i % 3], i), art=WIND, a=i * 0.13, b=0.16)
    for i in range({'pc': 46, 'q': 20, 'qf': 0}[D.name]):
        zt = r.uniform(-0.75, -0.20); x = r.uniform(-0.55, 0.52)
        if abs(x - weg(zt)) < 0.06 or abs(x - bach(zt)) < 0.075: continue
        y = float(boden(np.array(x), np.array(zt))); s.dazu(rohr([(x, y - 0.003, zt), (x, y + 0.017, zt)], 0.0010, '#4a9a40', 4, deckel=False)); s.dazu(kugel((0.0052, 0.0036, 0.0052), (x, y + 0.019, zt), ['#ffffff', '#ffe060', '#ff9ac0', '#c0a0ff'][i % 4], 7, 4))
    # ---- Schnecke mit Laterne auf dem Haus, kriecht den Weg entlang
    ys = float(boden(np.array(0.05), np.array(-0.335))) + 0.004; s.teil('Schnecke', (0, 0, 0), [['k', 80, 0.44, 0, [[0, -0.62, ys, -0.335, 0, 0, 0, 1], [80, 0.62, ys, -0.335, 0, 0, 0, 1]]], ['s', 1, 0.0015, 0.8, 0]])
    k = Knete(0.010).kette([(-0.058, 0.004, 0), (-0.030, 0.009, 0), (0.018, 0.0115, 0), (0.042, 0.018, 0), (0.052, 0.034, 0)], [0.0035, 0.0095, 0.0125, 0.0120, 0.0125], '#e8c890'); s.dazu(k.netz(0.0030, 1300, 0.5), 'Schnecke')
    sp = []; C0 = V(-0.008, 0.044, 0)
    for i in range(46 if D.name == 'pc' else 24): t = i / (45 if D.name == 'pc' else 23); a = t * TAU * 2.4 + 2.6; R_ = 0.0265 * (1 - t) ** 0.9 + 0.0015; sp.append(C0 + V(math.cos(a) * R_, math.sin(a) * R_, 0.0065 * t * 2.2))
    s.dazu(rohr(sp, lambda t: 0.0145 * (1 - t) ** 0.8 + 0.0012, '#ffffff', 10, 0.5).farbe(lambda P, N, C: misch('#d86a4a', '#f8c878', stufe(np.sin(np.arctan2(P[:, 1] - C0[1], P[:, 0] - C0[0]) * 9), -0.2, 0.7))), 'Schnecke'); s.dazu(kugel((0.030, 0.030, 0.0125), C0, '#b85a40', 18, 9, 0.4), 'Schnecke')
    s.teil('Fuehler', (0.054, 0.044, 0), [['s', 5, 0.14, 0.23, 0], ['s', 3, 0.10, 0.17, 0.3]], 'Schnecke')
    for sg in (-1, 1): s.dazu(rohr(linie([(0.054, 0.040, sg * 0.005), (0.062, 0.056, sg * 0.009), (0.070, 0.068, sg * 0.012)], 3), 0.0017, '#e8c890', 5), 'Fuehler'); s.dazu(kugel(0.0040, (0.070, 0.069, sg * 0.012), '#2a1a14', 8, 6, 1.0), 'Fuehler')
    s.dazu(rohr([(-0.010, 0.082, 0), (-0.010, 0.094, 0)], 0.0014, '#6a4a30', 4), 'Schnecke'); s.dazu(kugel((0.0082, 0.0100, 0.0082), (-0.010, 0.101, 0), '#ffd870', 10, 7), 'Schnecke', GLUT, 0.4, 0.3); s.dazu(dreh([(0.0100, 0.109), (0.0, 0.117)], '#6a4a30', 8).rueck(-0.010, 0, 0), 'Schnecke')
    # ---- Frosch auf dem Stein im Bach, die Kehle pumpt
    zf = -0.375; F0 = V(bach(zf) - 0.005, float(boden(np.array(bach(zf)), np.array(zf))) - 0.022, zf); s.dazu(kugel((0.040, 0.020, 0.032), F0, '#8a9088', 12, 7).koerner(0.2, 60)); G = F0 + V(0, 0.020, 0.002)
    k = Knete(0.008).ei(G + V(0, 0.016, 0), (0.022, 0.017, 0.022), '#5ab83c').ei(G + V(0, 0.030, 0.010), (0.019, 0.012, 0.016), '#6ac848').ei(G + V(0.020, 0.008, -0.002), (0.009, 0.009, 0.016), '#4aa034').ei(G + V(-0.020, 0.008, -0.002), (0.009, 0.009, 0.016), '#4aa034').ei(G + V(0.011, 0.042, 0.012), 0.0068, '#6ac848', 0.004).ei(G + V(-0.011, 0.042, 0.012), 0.0068, '#6ac848', 0.004).kap(G + V(0.012, 0.012, 0.018), G + V(0.015, 0.001, 0.024), 0.0045, 0.004, '#5ab83c', 0.004).kap(G + V(-0.012, 0.012, 0.018), G + V(-0.015, 0.001, 0.024), 0.0045, 0.004, '#5ab83c', 0.004); s.dazu(k.netz(0.0024, 1500, 0.5))
    for sg in (-1, 1): s.dazu(kugel(0.0052, G + V(sg * 0.0122, 0.0435, 0.0155), '#ffd040', 9, 6, 0.9)); s.dazu(kugel((0.0034, 0.0026, 0.0020), G + V(sg * 0.0128, 0.0438, 0.0198), '#101010', 7, 5, 1.0))
    s.teil('Kehle', G + V(0, 0.020, 0.014), [['k', 7, 0, 1, [[0, 0, 0, 0, 0, 0, 0, 0.55], [3.0, 0, 0, 0, 0, 0, 0, 0.55], [3.25, 0, 0, 0, 0, 0, 0, 1.2], [3.6, 0, 0, 0, 0, 0, 0, 0.55], [3.9, 0, 0, 0, 0, 0, 0, 1.25], [4.3, 0, 0, 0, 0, 0, 0, 0.55], [7, 0, 0, 0, 0, 0, 0, 0.55]]]]); s.dazu(kugel((0.0145, 0.0105, 0.0115), G + V(0, 0.020, 0.016), '#e8f0b0', 12, 8, 0.4), 'Kehle')
    # ---- Glühwürmchen
    for i in range(8): x, y, zt = r.uniform(-0.36, 0.36), r.uniform(-0.28, 0.22), r.uniform(-0.75, -0.24); n = s.halt(f'Wurm{i}', (x, y, zt), b=[['o', r.uniform(0.06, 0.14), r.uniform(0.03, 0.07), r.uniform(0.04, 0.10), r.choice([-1, 1]) * r.uniform(0.05, 0.10), r.random(), 0]]); s.dazu(kugel(0.0058, (0, 0, 0), '#f0ff90', 7, 5), n, GLUT, i * 0.12, 0.95)
    return s
