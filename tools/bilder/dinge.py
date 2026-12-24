"""Kleine Dinge, die in mehreren Bilderwelten vorkommen."""
from welt import *
def stern5(r, farbe, dick=0.35, G=0.6):
    """fünfzackiger Stern mit Grat, beide Seiten"""
    p = [(math.sin(TAU * i / 10) * (r if i % 2 == 0 else r * 0.45), math.cos(TAU * i / 10) * (r if i % 2 == 0 else r * 0.45), 0) for i in range(10)] + [(0, 0, r * dick), (0, 0, -r * dick)]; F = []
    for i in range(10): j = (i + 1) % 10; F += [[j, i, 10], [i, j, 11]]
    return kantig(Netz(p, F, farbe, None, G))
def wolke(b, h, t, farbe, saat=1, n=9, unten=None):
    r = np.random.default_rng(saat); L = []
    for i in range(nseg(n, 5)):
        x = r.uniform(-1, 1); k = (1 - x * x) ** 0.5; q = r.uniform(0.55, 1.0) * (0.45 + 0.55 * k); L.append(kugel((b * 0.30 * q, h * 0.62 * q, t * 0.6 * q), (x * b * 0.42, h * (0.18 * k + r.uniform(-0.06, 0.12)), r.uniform(-0.3, 0.3) * t), farbe, 14, 9))
    m = verbinde(L); u = lin(unten or farbe); return m.farbe(lambda P, N, C: C * (0.62 + 0.38 * stufe(N[:, 1], -0.7, 0.6))[:, None] + u * 0.18 * (1 - stufe(N[:, 1], -0.7, 0.4))[:, None])
def haus(s, x, y, z, b, h, t, dach, wand, wach, ry=0.0, saat=1, teil='Welt', schorn=True, fenster=((-.25, .35), (.25, .35), (-.25, .72), (.25, .72)), steil=0.85, licht='#ffc860', fach=False):
    """Häuschen mit Satteldach, Giebel nach vorn; y = Boden"""
    r = np.random.default_rng(saat); O = V(x, y, z); setze = lambda m: m.dreh(0, ry, 0).rueck(*O); g = b * steil * 0.5
    art = FEST if fach else MAUER; s.dazu(setze(kasten((b, h, t), (0, h / 2, 0), wand, 0.0)), teil, art); s.dazu(setze(Netz([(-b / 2, h, t / 2), (b / 2, h, t / 2), (0, h + g, t / 2), (-b / 2, h, -t / 2), (b / 2, h, -t / 2), (0, h + g, -t / 2)], [[0, 1, 2], [4, 3, 5]], wand, [(0, 0, 1)] * 3 + [(0, 0, -1)] * 3)), teil, art)
    if fach and D.name != 'qf':
        z0, q = t / 2 + 0.0015, b * 0.055; B = [((-b / 2 + q / 2, 0), (-b / 2 + q / 2, h)), ((b / 2 - q / 2, 0), (b / 2 - q / 2, h)), ((-b / 2, h), (b / 2, h)), ((-b / 2, h * 0.52), (b / 2, h * 0.52)), ((-b / 2, h), (0, h + g * 0.98)), ((b / 2, h), (0, h + g * 0.98)), ((0, h), (0, h + g * 0.95)), ((-b * 0.46, h * 0.05), (-b * 0.06, h * 0.50)), ((b * 0.46, h * 0.05), (b * 0.06, h * 0.50))][:9 if D.name == 'pc' else 7]
        for p0, p1 in B: d = V(*p1) - V(*p0); s.dazu(setze(kasten((q, math.hypot(*d), 0.004), (0, 0, 0), '#4a2c1e').dreh(0, 0, -math.atan2(d[0], d[1])).rueck((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z0)), teil)
    for sx in (-1, 1):
        w = math.atan2(g, b / 2); l = math.hypot(b / 2, g) + b * 0.10; m = kasten((l, b * 0.07, t + b * 0.16), (0, 0, 0), dach, 0.0).dreh(0, 0, -sx * w).rueck(sx * b * 0.27, h + g * 0.5 + b * 0.005, 0); s.dazu(setze(m), teil, SCHINDEL)
    if schorn: s.dazu(setze(kasten((b * 0.15, g * 1.0, b * 0.15), (b * 0.24, h + g * 0.85, -t * 0.1), '#7a5a5a')), teil, MAUER)
    for i, (fx, fy) in enumerate(fenster):
        fb, fh = b * 0.17, b * 0.23
        if D.name != 'qf': s.dazu(setze(kasten((fb * 1.35, fh * 1.25, 0.004), (fx * b, fy * h, t / 2 + 0.001), '#5a3a2a')), teil, FEST)
        an = r.random() < wach; s.dazu(setze(kasten((fb, fh, 0.005), (fx * b, fy * h, t / 2 + 0.003), licht if an else '#3a4470')), teil, FENSTER if an else FEST, r.random(), 0)
        if D.name == 'pc': s.dazu(setze(kasten((fb * 0.12, fh, 0.006), (fx * b, fy * h, t / 2 + 0.0045), '#4a2e22') + kasten((fb, fh * 0.1, 0.006), (fx * b, fy * h, t / 2 + 0.0045), '#4a2e22')), teil, FEST)
def tanne(x, y, z, h, farbe, saat=1):
    r = np.random.default_rng(saat); L = [dreh([(h * 0.03, 0), (h * 0.02, h * 0.3)], '#4a3226', 6)]
    for i in range(4): k = 1 - i / 4.6; L.append(dreh([(h * 0.24 * k, h * (0.14 + i * 0.2)), (h * 0.13 * k, h * (0.24 + i * 0.2)), (0.0, h * (0.42 + i * 0.2))], farbe, 9))
    return verbinde(L).dreh(0, r.random() * 6, 0).rueck(x, y, z)
def wolkenzug(W, b, farbe, unten, saat=1, n=5, ziel=3600, hoch=1.0):
    """zusammenhängende Wolkenbank der Länge W um den Ursprung, weich verschmolzen, mit Blumenkohl-Kuppen"""
    r = np.random.default_rng(saat); k = Knete(b * 0.10); B = []
    for i in range(n * 2 + 1): x = -W / 2 + W * i / (n * 2); k.ei((x, -b * 0.10, 0), (W / n * 0.42, b * 0.13, b * 0.24), farbe)
    for i in range(n):
        x = (i + 0.5) / n * W - W / 2 + r.uniform(-0.1, 0.1) * W / n; g = b * r.uniform(0.75, 1.15)
        for _ in range(5): u = r.uniform(-1, 1); q = g * r.uniform(0.12, 0.20) * (1.15 - 0.5 * abs(u)); k.ei((x + u * g * 0.34, (0.02 + 0.15 * (1 - u * u)) * g * hoch, r.uniform(-0.14, 0.14) * g), (q * 1.1, q, q), farbe)
    m = k.netz(b * 0.028, ziel, rauh=lambda P: b * 0.016 * rausch(P, 17 / b, saat, 2)); fa, un = lin(farbe), lin(unten)
    return m.farbe(lambda P, N, C: un + (fa - un) * stufe(N[:, 1] + P[:, 1] / b * 1.6, -0.55, 0.85)[:, None])
def vollmond(r, p, hell='#fff6da', dunkel='#dcc89a', saat=3):
    """Mondscheibe mit Meeren und Kratern"""
    q = np.random.default_rng(saat); K = [(q.normal(size=3) * (1, 1, 0) + (0, 0, 1.2), q.uniform(0.10, 0.34)) for _ in range(13)]; K = [(c / np.linalg.norm(c), w) for c, w in K]
    def f(P, N, C):
        d = (P - V(*p)) / r; o = 0.45 * stufe(rausch(d, 3.2, saat, 3), 0.0, 0.5)
        for c, w in K: a = np.arccos(np.clip(d @ c, -1, 1)) / w; o = np.maximum(o, 0.75 * (1 - stufe(a, 0.75, 1.0))); o = o - 0.5 * np.exp(-((a - 1.06) / 0.12) ** 2)
        return misch(hell, dunkel, np.clip(o, 0, 1))
    return kugel(r, p, hell, 64, 36).farbe(f)
