# Dritte Gruppe der Bergmannsstadt (b3e): Straße und Fels. Pflasterstreifen neben dem Gleis, runder Platz um die Drehscheibe, verschlossener Seitenstollen,
# Felskanzel mit Kristallen, Laufsteg an der Wand, große Druse. Rückseiten offen: die Stücke stecken mit y > 0 in der Höhlenwand
def pflaster():
    a = Bau('B3_Pflaster', 41, fern=1); y = -2.0; k = 0
    while y < 1.98:
        t = min(a.r.uniform(0.42, 0.66), 2.0 - y); t = t if 2.0 - y - t > 0.3 else 2.0 - y; x = -1.0; n = 0
        while x < 0.98:
            b = a.r.uniform(0.42, 0.86); b = b if 1.0 - x - b > 0.32 else 1.0 - x; aus = a.r.uniform(-0.10, 0.10) if x + b > 0.98 else 0
            if not (x + b > 0.98 and k % 4 == 2): a.quader((b + aus - 0.03, t - 0.03, 0.16), ('basalt', 'granit', 'basalt', 'bruch')[(k * 3 + n) % 4], T(x + (b + aus) / 2, y + t / 2, -0.115 + a.r.uniform(-0.012, 0.014), a.r.gauss(0, 0.012), a.r.gauss(0, 0.008), a.r.gauss(0, 0.008)), fase=0.025, rau=0.012)
            x += b; n += 1
        y += t; k += 1
    return a
def platz():
    a = Bau('B3_Platz', 42, fern=1); R = (1.12, 1.72, 2.42, 3.2, 3.95)
    for i, (r0, r1) in enumerate(zip(R, R[1:])):
        n = round(tau * r1 / (0.72 if i else 0.6)); w0 = a.r.random()
        for j in range(n):
            w, d = w0 + tau * j / n, tau / n * 0.955; m = (r0 + r1) / 2; x, y = m * cos(w), m * sin(w)
            if y > 0 and abs(x) < 0.82 or x > 0 and abs(y) < 0.82 or i == 3 and a.r.random() < 0.22: continue   # frei für die Gleise nach Norden und Osten
            q = 0.985; P = [(r0 / q * cos(w - d / 2), r0 / q * sin(w - d / 2)), (r1 * q * cos(w - d / 2), r1 * q * sin(w - d / 2)), (r1 * q * cos(w), r1 * q * sin(w)), (r1 * q * cos(w + d / 2), r1 * q * sin(w + d / 2)), (r0 / q * cos(w + d / 2), r0 / q * sin(w + d / 2))]
            a.platte(P, -0.1, 0.045 + a.r.uniform(-0.012, 0.012), ('granit', 'basalt', 'bruch', 'basalt')[(i * 2 + j) % 4] if i != 1 else 'granit' if j % 2 else 'basalt', T(0, 0, 0), fase=0.025)
    for w in (tau * 5 / 8, tau * 7 / 8, tau * 3 / 8): a.platte([(0.17 * cos(tau * i / 8), 0.17 * sin(tau * i / 8)) for i in range(8)], 0.03, 0.075, 'messing', T(2.42 * cos(w), 2.42 * sin(w), 0), fase=0.02)
    return a
def rahmenholz(a, w, h, y, s=0.42):
    for sx in (-1, 1): balken(a, (sx * (w + 0.12), y, 0), (sx * w, y, h), (s, s), 'holz'); a.quader((s + 0.2, s + 0.2, 0.3), 'basalt', T(sx * (w + 0.12), y, 0), fase=0.05); a.quader((s + 0.08, s + 0.08, 0.14), 'eisen', T(sx * (w + 0.03), y, h * 0.62), fase=0.02)
    balken(a, (-w - 0.5, y, h + 0.12), (w + 0.5, y, h + 0.12), (s, s + 0.06), 'holzx'); [balken(a, (sx * w, y, h - 0.95), (sx * (w - 0.85), y, h - 0.02), (0.22, 0.2), 'holz') for sx in (-1, 1)]
def brocken(a, l, mat='fels'): [a.fels((b, t, h), mat, T(x, y, z, d, n1, n2), fein=3, rau=0.32, schnitte=8) for x, y, z, b, t, h, d, n1, n2 in l]
def stollen():
    a = Bau('B3_Stollen', 43, fern=1); w, h = 1.45, 2.9; rahmenholz(a, w, h, -0.75); rahmenholz(a, w + 0.1, h + 0.05, 0.35, 0.34)
    a.quader((2 * w + 0.3, 0.1, h + 0.1), 'dunkel', T(0, 0.55, 0), fase=0); [a.quader((0.12, 1.3, h), 'fels', T(sx * (w + 0.1), 0.0, 0), fase=0.02) for sx in (-1, 1)]; [a.quader((0.36, 1.5, 0.08), 'brett', T(-w + 0.2 + i * 0.42, -0.2, h + 0.02), fase=0.01) for i in range(8)]
    # Gittertür mit Schloss, dahinter funkelt es
    for i in range(7): a.rohr([(-w + 0.22 + i * 0.41, -0.35, 0.05), (-w + 0.22 + i * 0.41, -0.35, h - 0.1)], 0.035, 'eisen', 6)
    [a.quader((2 * w - 0.05, 0.09, 0.12), 'eisen', T(0, -0.35, z), fase=0.02) for z in (0.25, 1.45, 2.5)]; a.quader((0.42, 0.16, 0.46), 'messing', T(0.0, -0.42, 1.28), fase=0.04); a.quader((0.1, 0.03, 0.18), 'dunkel', T(0.0, -0.505, 1.4), fase=0)
    [a.kristall(a.r.uniform(0.10, 0.2), a.r.uniform(0.5, 1.3), 'amethyst' if i % 3 else 'kristall', T(a.r.uniform(-1.1, 1.1), a.r.uniform(-0.05, 0.4), -0.05, i, a.r.gauss(0, 0.3), a.r.gauss(0, 0.3)), 6) for i in range(14)]
    [a.kristall(a.r.uniform(0.08, 0.14), a.r.uniform(0.3, 0.8), 'kristall', T(a.r.uniform(-1.1, 1.1), 0.35, h - 0.1, i, pi + a.r.gauss(0, 0.3), a.r.gauss(0, 0.3)), 6) for i in range(6)]
    # Warntafel, Laterne, Fels ringsum
    a.quader((1.5, 0.09, 0.52), 'brett', T(0, -1.0, h - 0.1, 0, 0, 0.05), fase=0.02); a.tafel(1.3, 0.34, 'reihe', T(0, -1.05, h - 0.01, 0, 0, 0.05), uv=(0, 0, 0.45, 1)); [ampel(a, T(sx * (w + 0.36), -1.0, h + 0.05), 1.0, kette=0.12) for sx in (-1, 1)]
    brocken(a, [(-2.6, -0.1, -0.4, 1.9, 2.0, 3.0, 0.3, 0, 0.12), (2.7, 0.0, -0.4, 2.0, 2.1, 3.4, 1.4, 0, -0.1), (-1.9, 0.4, 2.7, 2.6, 2.2, 1.9, 0.8, 0.1, 0.2), (1.8, 0.3, 2.9, 2.7, 2.2, 1.8, 2.2, 0, -0.2), (0.0, 0.5, 3.4, 3.2, 2.2, 1.7, 0.2, 0, 0), (-3.4, 0.5, -0.4, 1.6, 1.8, 2.0, 2.0, 0, 0), (3.5, 0.5, -0.4, 1.6, 1.8, 2.2, 0.9, 0, 0)])
    haufen(a, 2.35, -1.35, 1.3, 1.0, 0.55, 'erz', 14, 0.34); pilze(a, -2.4, -1.25, 0, 5, 1.1); return a
def kanzel():
    a = Bau('B3_Kanzel', 44, fern=1)
    brocken(a, [(0, 0.3, -0.6, 4.6, 3.4, 4.2, 0.2, 0, 0), (-1.7, 0.2, -0.5, 2.6, 2.8, 5.6, 0.9, 0.05, 0.08), (1.5, 0.5, -0.4, 3.0, 2.8, 6.6, 1.7, 0.05, -0.08), (0.2, 0.8, 3.0, 3.6, 2.6, 4.6, 2.4, 0.06, 0), (-2.9, 0.6, -0.4, 1.9, 2.0, 2.6, 0.5, 0, 0.1), (3.1, 0.6, -0.4, 1.9, 2.0, 3.0, 1.2, 0, -0.1), (0.6, -1.2, -0.5, 2.2, 1.6, 1.7, 2.9, 0, 0), (-1.2, -1.3, -0.5, 1.5, 1.4, 1.1, 0.4, 0, 0)])
    for x, y, z, r, h, rx, ry, m in ((-0.35, -1.35, 0.9, 0.30, 2.3, 0.30, -0.10, 'kristall'), (0.15, -1.55, 0.7, 0.20, 1.6, 0.55, 0.25, 'kristall'), (-0.85, -1.45, 0.6, 0.18, 1.35, 0.45, -0.45, 'kristall'), (0.55, -1.3, 1.0, 0.15, 1.1, 0.35, 0.6, 'kristall'), (-0.1, -1.75, 0.5, 0.13, 0.9, 0.8, 0.0, 'kristall'), (1.7, -0.9, 3.6, 0.20, 1.5, 0.45, 0.45, 'amethyst'), (1.35, -0.95, 3.5, 0.14, 1.0, 0.65, 0.1, 'amethyst'), (2.05, -0.75, 3.4, 0.12, 0.85, 0.4, 0.8, 'amethyst'), (-1.9, -1.1, 4.0, 0.16, 1.1, 0.5, -0.4, 'kristall'), (-1.6, -1.2, 3.9, 0.11, 0.75, 0.8, 0.1, 'kristall')): a.kristall(r, h, m, T(x, y, z, a.r.random() * 6, rx, ry), 6, spitze=0.35)
    pilze(a, 1.6, -1.5, 0.0, 6, 1.5); pilze(a, -2.4, -1.35, 0.0, 5, 1.2); pilze(a, 0.7, -1.7, 1.05, 3, 0.8); return a
def steg():
    a = Bau('B3_Steg', 45, fern=1); z = 3.6; X = (-3.7, -1.25, 1.25, 3.7)
    for x in X: balken(a, (x, -1.75, 0), (x, -1.75, z + 1.15), (0.26, 0.26), 'holz'); a.quader((0.46, 0.46, 0.22), 'basalt', T(x, -1.75, 0), fase=0.04); balken(a, (x, -1.95, z - 0.12), (x, 0.9, z - 0.12), (0.24, 0.24), 'holzy'); balken(a, (x, -1.72, z - 1.2), (x, -0.55, z - 0.2), (0.16, 0.16), 'holz')
    for sx, x0, x1 in ((1, X[0], X[1]), (-1, X[2], X[3])): balken(a, (x0, -1.75, 0.5), (x1, -1.75, z - 0.5), (0.14, 0.12), 'holz'); balken(a, (x1, -1.77, 0.5), (x0, -1.77, z - 0.5), (0.14, 0.12), 'holz')
    [a.quader((8.0 / 13 - 0.02, 2.6, 0.09), 'holzy', T(-4.0 + 8.0 * (i + 0.5) / 13, -0.6, z + a.r.uniform(-0.01, 0.012), a.r.gauss(0, 0.01)), fase=0.015) for i in range(13)]; gelaender(a, (X[0], -1.75, z + 0.08), (X[3], -1.75, z + 0.08), 0.95, 'holz', 22, 'stab')
    # Leiter, Haspel mit Eimer, Kisten, Laternen
    for x in (-0.26, 0.26): balken(a, (4.55 + x, -2.0, 0), (4.35 + x, -1.35, z + 1.0), (0.08, 0.1), 'holz')
    [balken(a, lerp((4.29, -2.0, 0), (4.09, -1.35, z + 1.0), t), lerp((4.81, -2.0, 0), (4.61, -1.35, z + 1.0), t), (0.06, 0.06), 'holzx') for t in (i / 12 for i in range(1, 12))]
    [balken(a, (sx * 0.5 - 2.5, -0.9, z + 0.08), (sx * 0.5 - 2.5, -1.3, z + 1.7), (0.12, 0.12), 'holz') for sx in (-1, 1)]; a.dreh([(0, -0.62), (0.14, -0.62), (0.14, 0.62), (0, 0.62)], 'holzx', 10, T(-2.5, -1.28, z + 1.6, 0, 0, pi / 2)); a.dreh([(0.14, -0.3), (0.19, -0.3), (0.19, 0.3), (0.14, 0.3)], 'holz', 10, T(-2.5, -1.28, z + 1.6, 0, 0, pi / 2)); a.rohr([(-2.5, -1.95, z + 1.75), (-2.5, -2.1, z + 1.5), (-2.5, -2.1, 1.3)], 0.022, 'eisen', 5); a.dreh([(0.16, 0), (0.22, 0.36), (0.19, 0.36), (0.13, 0.04), (0, 0.04)], 'holz', 10, T(-2.5, -2.1, 0.92))
    for x, y, g in ((0.4, -0.2, 0.75), (1.2, 0.05, 0.6), (0.75, -0.1, 0.5)): a.quader((g, g, g * 0.85), 'brett', T(x, y, z + 0.08 + (0.64 if g == 0.5 else 0), a.r.uniform(-0.3, 0.3)), fase=0.02)
    fass(a, 2.4, -0.2, z + 0.08); haufen(a, 3.3, 0.0, 1.0, 0.9, 0.5, 'erz', 12, 0.3); [ampel(a, T(x, -1.95, z - 0.2), 1.0, kette=0.18) for x in X[1:3]]; [ampel(a, T(x, -1.9, z + 1.1), 0.9, kette=0.1) for x in (X[0], X[3])]
    a.quader((1.15, 0.12, 2.2), 'dunkel', T(-0.6, 0.72, z + 0.08), fase=0); [a.quader((0.26, 0.3, 2.35), 'holz', T(-0.6 + sx * 0.7, 0.6, z + 0.08), fase=0.03) for sx in (-1, 1)]; a.quader((1.9, 0.34, 0.28), 'holzx', T(-0.6, 0.58, z + 2.4), fase=0.04); return a
def druse():
    a = Bau('B3_Druse', 46, fern=1); r = 1.55
    for i in range(11): w = tau * i / 11 + 0.1; q = a.r.uniform(0.95, 1.35); a.fels((q, 1.5, q * 1.05), 'fels', T(r * 1.12 * cos(w), 0.35, r * 1.12 * sin(w) - q * 0.5, 0, 0, 0), fein=2, rau=0.3, schnitte=6)
    a.scheibe([(r * 1.1 * cos(tau * i / 14), r * 1.1 * sin(tau * i / 14)) for i in range(14)], 0.35, 'dunkel')
    for i in range(40):
        w = i * 2.4; d = r * 0.98 * ((i + 0.4) / 40) ** 0.5; k = 1 - d / r; g = a.r.uniform(0.75, 1.2); a.kristall((0.10 + 0.15 * k) * g, (0.65 + 1.75 * k) * g, 'amethyst' if (i * 7) % 5 < 3 else 'kristall', T(d * cos(w), 0.42, d * sin(w), 0, 0, 0) @ M.Rotation(pi / 2 + 0.55 * (1 - k) * sin(w), 4, 'X') @ M.Rotation(0.55 * (1 - k) * cos(w), 4, 'Y') @ M.Rotation(w, 4, 'Z'), 6, spitze=0.35)
    return a
RAND = [('Pflaster', pflaster), ('Platz', platz), ('Stollen', stollen), ('Kanzel', kanzel), ('Steg', steg), ('Druse', druse)]
