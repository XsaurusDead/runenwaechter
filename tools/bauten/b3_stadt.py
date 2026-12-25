# Zweite Bildgruppe der Bergmannsstadt (b3d), wird von b3.py ausgeführt: Förderturm mit Seilrad, Pochwerk mit Wasserrad, Erzspeicher, Königstor mit Wächtern, Säule, Laterne, Stand, Kran, Felswohnungen
stoff('wasser', [(0, '0c5c74'), (0.4, '1c94a8'), (0.75, '64d4dc'), (1, 'd8fffc')], 1.2, streck=(3.0, 3.0, 0.35), stueck=0.05, kante=('f0fffe', 0.3), fuge=('083c50', 0.4), glut=('0a4a5c', '2c98a4'), relief=0.35, tiefe=0.03)
stoff('statue', [(0, '4c555e'), (0.35, '6f7a84'), (0.7, '98a4ac'), (1, 'c8d2d6')], 0.9, stueck=0.10, kante=('e8f2f6', 0.65), kantenweite=0.06, fuge=('10141c', 0.75), fugenweite=0.5, relief=0.6, tiefe=0.05, belag=STAUB)
def lerp(p, q, t): return tuple(x + (y - x) * t for x, y in zip(p, q))
def feuerschale(a, L, s=1.0):
    with a.gleich(('schale', s), 1):
        a.dreh([(0.42 * s, 0), (0.46 * s, 0.1 * s), (0.2 * s, 0.24 * s), (0.15 * s, 0.6 * s), (0.24 * s, 0.72 * s), (0.62 * s, 0.98 * s), (0.70 * s, 1.18 * s), (0.62 * s, 1.18 * s), (0.5 * s, 1.02 * s), (0.0, 0.98 * s)], 'messing', 12, L); [a.kristall(0.09 * s, 0.34 * s, 'messing', L @ T(cos(w) * 0.68 * s, sin(w) * 0.68 * s, 1.1 * s, w, 0, 0.2), 4) for w in (tau * i / 6 for i in range(6))]
        for i in range(12): w = i * 2.4; q = 0.40 * s * (i / 12) ** 0.5; a.fels((0.27 * s, 0.27 * s, 0.2 * s), 'glut' if i % 3 else 'kohle', L @ T(cos(w) * q, sin(w) * q, 1.06 * s, i), fein=1, rau=0.2, schnitte=4)

# ---- Förderturm: Schacht mit Korb, Bock aus Balken, Dach über dem Seilrad (eigenes Teil, Nabe bei SEILRAD), Schrägstützen und Windenhaus auf der +x-Seite
SEILRAD = (1.06, 0.0, 9.65)
def foerderturm():
    a = Bau('B3_Foerderturm', 21, fern=1); H = 8.2; F = lambda sx, sy, z: lerp((sx * 2.55, sy * 2.25, 0.6), (sx * 1.45, sy * 1.15, H), (z - 0.6) / (H - 0.6))
    mantel(a, 'fring', 1.62, 0, 0.9, 'bruch', 12, 0.9); ringprofil(a, 'fkappe', [(1.62, 0.84), (1.76, 0.86), (1.76, 1.04), (1.30, 1.06), (1.28, 0.9)], 'granit', 12); a.dreh([(1.3, 0.05), (1.3, 1.0)], 'dunkel', 12, innen=True); a.ring(0, 1.32, 'kohle', 12, z=0.08)
    for sx in (-1, 1):
        for sy in (-1, 1):
            with a.gleich('ffuss', 2): L = T(sx * 2.6, sy * 2.3, 0); a.quader((0.98, 0.98, 0.34), 'basalt', L, fase=0.07); a.quader((0.72, 0.72, 0.36), 'granit', L @ T(0, 0, 0.32), fase=0.06)
            balken(a, F(sx, sy, 0.6), F(sx, sy, H), (0.36, 0.36), 'holz', vor=4); [a.quader((0.46, 0.46, 0.16), 'eisen', T(*F(sx, sy, z)), fase=0.02) for z in (0.75, 3.0, 5.6)]
    ST = (3.1, 5.7, H)
    for i, z in enumerate(ST):
        for sy in (-1, 1): balken(a, F(-1.12, sy, z), F(1.12, sy, z), (0.26, 0.26), 'holz')
        for sx in (-1, 1): balken(a, F(sx, -1.12, z), F(sx, 1.12, z), (0.26, 0.26), 'holz')
    for z0, z1 in ((3.1, 5.7), (5.7, H)):
        for sy in (-1, 1): balken(a, F(-1, sy * 1.02, z0), F(1, sy * 1.02, z1), (0.16, 0.12), 'holz'); balken(a, F(1, sy * 1.04, z0), F(-1, sy * 1.04, z1), (0.16, 0.12), 'holz')
        for sx in (-1, 1): balken(a, F(sx * 1.02, -1, z0), F(sx * 1.02, 1, z1), (0.12, 0.16), 'holz'); balken(a, F(sx * 1.04, 1, z0), F(sx * 1.04, -1, z1), (0.12, 0.16), 'holz')
    for sy in (-1, 1): [balken(a, F(sx, sy, 2.0), lerp(F(sx, sy, 3.05), F(-sx, sy, 3.05), 0.26), (0.16, 0.16), 'holz') for sx in (-1, 1)]
    # Korb mit Seil
    with a.gleich('korb', 1):
        a.quader((1.7, 1.5, 0.12), 'brett', T(0, 0, 1.3), fase=0.02); a.quader((1.75, 1.55, 0.16), 'eisen', T(0, 0, 3.35), fase=0.03); [a.quader((0.1, 0.1, 2.05), 'eisen', T(sx * 0.8, sy * 0.7, 1.35), fase=0.02) for sx in (-1, 1) for sy in (-1, 1)]; [a.quader((1.6, 0.06, 0.07), 'messing', T(0, sy * 0.72, z), fase=0.01) for sy in (-1, 1) for z in (1.75, 2.2)]; [a.quader((0.06, 1.4, 0.07), 'messing', T(sx * 0.82, 0, z), fase=0.01) for sx in (-1, 1) for z in (1.75, 2.2)]
        [balken(a, (sx * 0.75, 0, 3.45), (0, 0, 4.1), (0.08, 0.08), 'eisen') for sx in (-1, 1)]; ampel(a, T(0, 0, 3.35), 0.7, kette=0.1)
    a.rohr([(-0.04, 0, 4.05), (-0.04, 0, SEILRAD[2])], 0.035, 'eisen', 5)
    # Bühne mit Geländer, Lagerböcke, Kupferdach
    a.quader((4.1, 3.4, 0.2), 'brett', T(0.35, 0, H + 0.1), fase=0.03); [a.quader((4.2, 0.24, 0.24), 'holzx', T(0.35, sy * 1.6, H - 0.08), fase=0.03) for sy in (-1, 1)]; E = [(-1.6, -1.6), (2.3, -1.6), (2.3, 1.6), (-1.6, 1.6)]
    for p, q in zip(E, E[1:] + E[:1]): gelaender(a, (*p, H + 0.3), (*q, H + 0.3), 0.85, 'holz', 9, 'stab')
    for sy in (-1, 1):
        with a.gleich('lager', 1): L = T(SEILRAD[0], sy * 0.42, H + 0.3); a.quader((0.34, 0.24, SEILRAD[2] - H - 0.3), 'holz', L, fase=0.03); a.quader((0.44, 0.3, 0.3), 'messing', T(SEILRAD[0], sy * 0.42, SEILRAD[2] - 0.12), fase=0.05); [balken(a, (SEILRAD[0] + d * 0.95, sy * 0.42, H + 0.3), (SEILRAD[0] + d * 0.1, sy * 0.42, SEILRAD[2] - 0.35), (0.18, 0.16), 'holz') for d in (-1, 1)]
    for x, y in E: a.quader((0.2, 0.2, 2.75), 'holz', T(x, y, H + 0.3), fase=0.03); [balken(a, (x, y, H + 2.4), (x + (0.6 if x < 0 else -0.6), y, H + 3.0), (0.12, 0.12), 'holz')]
    a.quader((4.4, 3.7, 0.18), 'holz', T(0.35, 0, H + 2.98), fase=0.03); walm(a, 'fdach', 5.3, 4.6, 1.3, 0.6, H + 3.1, H + 4.35, 'kupfer', lage=T(0.35, 0, 0)); a.quader((1.35, 0.65, 0.22), 'messing', T(0.35, 0, H + 4.3), fase=0.05); a.kristall(0.2, 0.75, 'kristall', T(0.35, 0, H + 4.5), 6, spitze=0.5); [ampel(a, T(x, y * 1.02, H + 2.95), 0.85, kette=0.25) for x, y in E]
    # Schrägstützen, Seil zum Windenhaus
    for sy in (-1, 1): balken(a, (1.7, sy * 1.15, H - 0.1), (5.0, sy * 1.35, 0.3), (0.34, 0.34), 'holz'); a.quader((0.8, 0.8, 0.45), 'basalt', T(5.05, sy * 1.35, 0), fase=0.07)
    for t in (0.35, 0.68): balken(a, lerp((1.7, -1.3, H - 0.1), (5.0, -1.5, 0.3), t), lerp((1.7, 1.3, H - 0.1), (5.0, 1.5, 0.3), t), (0.18, 0.18), 'holzy')
    a.rohr([(SEILRAD[0] + 0.62, 0, SEILRAD[2] + 0.9), (6.35, 0, 3.35)], 0.035, 'eisen', 5)
    W_ = T(7.0, 0, 0); b, l = 3.0, 3.8; [wand(a, 'fw', w, 2.7, 'quader', W_ @ L, 1.9, 5) for L, w in ((T(0, -l / 2, 0), b), (T(0, l / 2, 0, pi), b), (T(b / 2, 0, 0, pi / 2), l), (T(-b / 2, 0, 0, -pi / 2), l))]; a.quader((b + 0.3, l + 0.3, 0.45), 'bruch', W_, fase=0.05); a.quader((b + 0.2, l + 0.2, 0.18), 'basalt', W_ @ T(0, 0, 2.62), fase=0.04)
    for sx in (-1, 1):
        for sy in (-1, 1): a.quader((0.42, 0.42, 2.7), 'granit', W_ @ T(sx * (b / 2 - 0.1), sy * (l / 2 - 0.1), 0), fase=0.05)
    walm(a, 'fdach2', b + 1.0, l + 1.0, 0.9, 1.6, 2.8, 4.3, 'kupfer', lage=W_); a.quader((0.95, 1.65, 0.16), 'messing', W_ @ T(0, 0, 4.26), fase=0.04); fenster(a, 'ff', 0.8, 1.1, W_ @ T(0.55, -l / 2 - 0.02, 1.1), 'glasw', 'granit', 'messing', **ZF); tuer(a, 0.9, 1.9, W_ @ T(-0.65, -l / 2 - 0.02, 0.3), 'tuerbraun', 'granit', 'granit', 'glasw', bogen='zwerg', stufen=1, schnee=None); [fenster(a, 'ff', 0.8, 1.1, W_ @ T(b / 2 + 0.02, y, 1.1, pi / 2), 'glasw', 'granit', 'messing', **ZF) for y in (-0.9, 0.9)]; esse(a, 7.8, 1.2, 3.0, 5.4, 0.6)
    haufen(a, -3.1, -1.3, 1.5, 1.8, 0.7, 'erz', 18, 0.4); fass(a, 3.2, -1.6, s=0.9); return a
def seilrad():
    a = Bau('B3_Seilrad', 22, fern=1); L = T(0, 0, 0, 0, pi / 2); a.dreh([(0.96, -0.11), (1.12, -0.13), (1.14, -0.08), (1.05, 0.0), (1.14, 0.08), (1.12, 0.13), (0.96, 0.11), (0.96, -0.11)], 'eisen', 24, L); a.dreh([(0, -0.3), (0.12, -0.3), (0.2, -0.2), (0.2, 0.2), (0.12, 0.3), (0, 0.3)], 'messing', 12, L)
    for i in range(6): w = tau * i / 6; balken(a, (cos(w) * 0.15, 0, sin(w) * 0.15), (cos(w) * 0.99, 0, sin(w) * 0.99), (0.10, 0.13), 'messing'); a.fels((0.16, 0.2, 0.16), 'eisen', T(cos(w) * 0.92, 0, sin(w) * 0.92 - 0.07), fein=1, rau=0, schnitte=0)
    return a

# ---- Pochwerk: fünf Stempel unter dem Dach, Gerinne auf Böcken; das Wasserrad (eigenes Teil) dreht bei RAD, seine Achse liegt in x
RAD = (4.25, 0.2, 2.55)
def pochwerk():
    a = Bau('B3_Pochwerk', 23, fern=1); b, l = 6.2, 4.6; Q = T(0, 0, 0, pi / 2); a.quader((b + 0.5, l + 0.5, 0.42), 'basaltq', fase=0.05)
    for sx in (-1, 1):
        for y in (-l / 2 + 0.25, l / 2 - 0.3): L = T(sx * (b / 2 - 0.25), y, 0.4); a.quader((0.7, 0.7, 0.5), 'granit', L, fase=0.06); balken(a, L @ V((0, 0, 0.5)), L @ V((0, 0, 3.75)), (0.38, 0.38), 'holz'); balken(a, L @ V((-sx * 0.05, 0, 2.7)), L @ V((-sx * 0.95, 0, 3.6)), (0.18, 0.18), 'holz')
    wand(a, 'phw', b - 0.6, 3.5, 'bruch', T(0, l / 2 - 0.1, 0.4, pi), 1.9, 5); wand(a, 'phw', b - 0.6, 3.5, 'bruch', T(0, l / 2 - 0.5, 0.4), 1.9, 5); [balken(a, (-b / 2 - 0.35, y, 4.2), (b / 2 + 0.35, y, 4.2), (0.36, 0.34), 'holzx') for y in (-l / 2 + 0.25, l / 2 - 0.3)]; [balken(a, (x, -l / 2 - 0.3, 4.45), (x, l / 2 + 0.3, 4.45), (0.24, 0.24), 'holzy') for x in (-b / 2 + 0.2, 0, b / 2 - 0.2)]
    for sx in (-1, 1): L = T(sx * (b / 2 - 0.1), 0, 0, sx * pi / 2); wand(a, 'phg', l + 0.1, 0.05, 'brett', L, 2.2, 2, z0=4.5, giebel=2.0)
    satteldach(a, 'pdach', l, b, 4.55, 2.1, 'schiefer', (0.7, 0.55), bord='holz', lage=Q, unter='brett', durch=0.08); firstbrett(a, l, b, 4.55, 2.1, 0.55, lage=Q, s=0.8)
    # Stempel, Nockenwelle, Trog
    for i in range(5):
        x = -1.6 + i * 0.8; h = (0.0, 0.35, 0.12, 0.5, 0.2)[i]
        with a.gleich('stempel', 3): L = T(x, -1.0, 1.28 + h); a.quader((0.36, 0.36, 0.5), 'eisen', L, fase=0.04); a.quader((0.24, 0.24, 2.5), 'holz', L @ T(0, 0, 0.45), fase=0.03); a.quader((0.34, 0.5, 0.14), 'messing', L @ T(0, 0.1, 1.35), fase=0.02)
    for z in (2.2, 3.7): [a.quader((4.5, 0.12, 0.26), 'holzx', T(0, -1.0 + d * 0.22, z), fase=0.02) for d in (-1, 1)]
    for x in (-2.15, 2.15): a.quader((0.3, 0.55, 3.8), 'holz', T(x, -1.0, 0.4), fase=0.04)
    a.quader((4.6, 1.0, 0.62), 'granit', T(0, -1.05, 0.4), fase=0.06); a.quader((4.1, 0.6, 0.06), 'wasser', T(0, -1.05, 0.98), fase=0); [a.fels((0.22, 0.22, 0.2), 'erz', T(-1.8 + i * 0.33, -1.05 + 0.18 * (-1) ** i, 0.99, i), fein=1, rau=0.2, schnitte=4) for i in range(12)]; a.tafel(4.2, 0.4, 'band', T(0, -1.565, 0.5))
    a.rohr([(-2.3, -0.35, 2.55), (RAD[0] + 0.7, -0.35, 2.55)], 0.17, 'holzx', 10, spitz=False); [balken(a, (-1.6 + i * 0.8, -0.35, 2.55), (-1.6 + i * 0.8 , -0.35 + 0.45 * cos(i * 1.3), 2.55 + 0.45 * sin(i * 1.3)), (0.14, 0.14), 'eisen') for i in range(5)]
    [ampel(a, T(x, -l / 2 + 0.25, 4.05), 0.95, kette=0.2) for x in (-1.5, 1.5)]
    # Radgrube und Gerinne
    X = RAD[0]; 
    for sx in (-1, 1): a.quader((0.34, 5.6, 0.75), 'bruch', T(X + sx * 0.82, 0.2, 0), fase=0.05); a.quader((0.42, 5.7, 0.12), 'granit', T(X + sx * 0.82, 0.2, 0.72), fase=0.03)
    a.quader((1.4, 5.5, 0.06), 'wasser', T(X, 0.2, 0.42), fase=0); a.quader((1.9, 0.3, 0.6), 'bruch', T(X, -2.55, 0), fase=0.05); a.quader((0.5, 0.55, 2.35), 'granit', T(X + 0.98, -0.35, 0), fase=0.06); a.quader((0.6, 0.65, 0.24), 'messing', T(X + 0.98, -0.35, 2.43), fase=0.04)
    zr = RAD[2] + 2.45; [a.quader((d, 5.2, h), 'brett', T(X + x, 3.0, z), fase=0.02) for d, h, x, z in ((1.0, 0.1, 0, zr), (0.09, 0.42, -0.5, zr), (0.09, 0.42, 0.5, zr))]; a.quader((0.92, 5.3, 0.05), 'wasser', T(X, 2.95, zr + 0.24), fase=0)
    for y in (2.9, 5.0):
        for sx in (-1, 1): balken(a, (X + sx * 0.85, y, 0), (X + sx * 0.42, y, zr - 0.05), (0.2, 0.2), 'holz'); balken(a, (X + sx * 0.75, y, 1.1), (X - sx * 0.5, y, zr - 0.7), (0.11, 0.12), 'holz')
        a.quader((1.5, 0.24, 0.2), 'holzx', T(X, y, zr - 0.2), fase=0.03)
    P = [[(X + x, 0.42 - 0.30 * t - 0.02 * abs(x), zr + 0.27 - 0.75 * t * t) for x in (-0.44, -0.15, 0.15, 0.44)] for t in (1.0, 0.75, 0.5, 0.25, 0.0)]; gitter(a, P, [[(i * 0.3, j * 0.25) for i in range(4)] for j in range(5)], 'wasser'); return a
def wasserrad():
    a = Bau('B3_Wasserrad', 24, fern=1); R = 2.3; L = T(0, 0, 0, 0, pi / 2); n = 16
    for sy in (-1, 1): a.dreh([(R - 0.34, sy * 0.40 - 0.05), (R, sy * 0.40 - 0.05), (R, sy * 0.40 + 0.05), (R - 0.34, sy * 0.40 + 0.05), (R - 0.34, sy * 0.40 - 0.05)], 'holz', 32, L); a.dreh([(R - 0.02, sy * 0.40 - 0.065), (R + 0.03, sy * 0.40 - 0.065), (R + 0.03, sy * 0.40 + 0.065), (R - 0.02, sy * 0.40 + 0.065), (R - 0.02, sy * 0.40 - 0.065)], 'eisen', 32, L)
    a.dreh([(R - 0.33, -0.38), (R - 0.33, 0.38)], 'brett', 32, L); a.dreh([(R - 0.34, -0.38), (R - 0.34, 0.38)], 'brett', 32, L, innen=True)
    for i in range(n):
        w = tau * i / n
        with a.gleich('schaufel', 3): a.quader((0.40, 0.76, 0.06), 'brett', M.Rotation(-w, 4, 'Y') @ T(R - 0.14, 0, 0, 0, 0, -0.55), fase=0.015)
    for i in range(6):
        w = tau * i / 6
        for sy in (-1, 1): balken(a, (cos(w) * 0.2, sy * 0.40, sin(w) * 0.2), (cos(w) * (R - 0.2), sy * 0.40, sin(w) * (R - 0.2)), (0.16, 0.13), 'holz')
    a.dreh([(0, -0.95), (0.17, -0.95), (0.17, -0.52), (0.36, -0.50), (0.36, 0.50), (0.17, 0.52), (0.17, 0.95), (0, 0.95)], 'holzy', 12, L); [a.dreh([(0.355, z - 0.07), (0.40, z - 0.05), (0.40, z + 0.05), (0.355, z + 0.07)], 'messing', 12, L) for z in (-0.36, 0.36)]; return a

# ---- Erzspeicher: Bunker auf Pfeilern, Schurre nach vorn, darunter Platz für eine Lore
def speicher():
    a = Bau('B3_Speicher', 25, fern=1); q = 1.75
    for sx in (-1, 1):
        for sy in (-1, 1):
            with a.gleich('sppf', 2): L = T(sx * q, sy * 1.6, 0); a.quader((1.0, 1.0, 0.5), 'basalt', L, fase=0.07); a.quader((0.74, 0.74, 1.8), 'quader', L @ T(0, 0, 0.5), fase=0.06); a.quader((0.96, 0.96, 0.26), 'basalt', L @ T(0, 0, 2.25), fase=0.06)
    [a.quader((4.7, 0.36, 0.36), 'holzx', T(0, y, 2.5), fase=0.04) for y in (-1.6, 0, 1.6)]; [a.quader((0.32, 4.4, 0.3), 'holzy', T(x, 0, 2.86), fase=0.04) for x in (-1.75, 0, 1.75)]; B, D, z0, z1 = 4.1, 3.8, 3.14, 5.9
    for L, w in ((T(0, -D / 2, 0), B), (T(0, D / 2, 0, pi), B), (T(B / 2, 0, 0, pi / 2), D), (T(-B / 2, 0, 0, -pi / 2), D)):
        n = 7; h = (z1 - z0) / n
        for i in range(n):
            with a.gleich(('bohle', w), 6): a.quader((w + 0.1, 0.12, h - 0.02), 'holzx' if w == B else 'holzy', L @ T(0, 0, z0 + i * h) if w == B else L @ T(0, 0, z0 + i * h), fase=0.02) if w == B else a.quader((0.12, w + 0.1, h - 0.02), 'holzy', L @ T(0, 0, z0 + i * h, -pi / 2), fase=0.02)
        for x in (-w / 2 + 0.1, 0, w / 2 - 0.1):
            if w == B and x == 0 and L.translation.y < 0: continue
            a.quader((0.26, 0.24, z1 - z0 + 0.3), 'holz', L @ T(x, -0.14, z0 - 0.1), fase=0.03)
        [a.quader((w + 0.5, 0.06, 0.16), 'eisen', L @ T(0, -0.28, z), fase=0.01) for z in (z0 + 0.45, z1 - 0.5)]
    a.quader((B - 0.1, D - 0.1, 0.2), 'erz', T(0, 0, z1 - 0.55), fase=0)
    for i in range(46): u, v = a.r.uniform(-1, 1), a.r.uniform(-1, 1); k = 1 - max(abs(u), abs(v)); g = a.r.uniform(0.35, 0.62); a.fels((g, g * a.r.uniform(0.8, 1.2), g), 'erz', T(u * (B / 2 - 0.35), v * (D / 2 - 0.35), z1 - 0.5 + 1.0 * k - g * 0.2, a.r.random() * 6), fein=1, rau=0.25, schnitte=5)
    [a.kristall(a.r.uniform(0.08, 0.15), a.r.uniform(0.35, 0.7), 'kristall' if i % 2 else 'amethyst', T(a.r.uniform(-1.2, 1.2), a.r.uniform(-1.1, 1.1), z1 + 0.35, i, a.r.gauss(0, 0.3), a.r.gauss(0, 0.3)), 6) for i in range(7)]
    # Schurre mit Schieber
    S_ = T(0, -D / 2 - 0.1, z0 + 0.25, 0, 0.72); a.quader((1.2, 1.7, 0.10), 'eisen', S_ @ T(0, -0.85, 0), fase=0.02); [a.quader((0.10, 1.7, 0.42), 'brett', S_ @ T(sx * 0.6, -0.85, 0), fase=0.02) for sx in (-1, 1)]; [a.fels((0.3, 0.3, 0.26), 'erz', S_ @ T(0.3 * (-1) ** i * (i % 3) / 2, -0.25 - i * 0.2, 0.12, i), fein=1, rau=0.25, schnitte=4) for i in range(6)]; a.quader((1.35, 0.1, 1.1), 'messing', T(0, -D / 2 - 0.2, z0 + 0.6), fase=0.03); a.tafel(1.1, 0.5, 'reihe', T(0, -D / 2 - 0.255, z0 + 0.95), uv=(0, 0, .3, 1)); a.rohr([(-0.4, -D / 2 - 0.24, z0 + 1.7), (0.4, -D / 2 - 0.24, z0 + 1.7)], 0.05, 'eisen', 6)
    # Leiter, Laterne, Schüttgut
    for x in (-0.28, 0.28): balken(a, (B / 2 + 1.0, x + 0.6, 0), (B / 2 + 0.28, x + 0.6, z1 + 0.6), (0.09, 0.11), 'holz')
    [balken(a, lerp((B / 2 + 1.0, 0.32, 0), (B / 2 + 0.28, 0.32, z1 + 0.6), t), lerp((B / 2 + 1.0, 0.88, 0), (B / 2 + 0.28, 0.88, z1 + 0.6), t), (0.07, 0.07), 'holz') for t in (i / 16 for i in range(1, 16))]
    [ampel(a, T(x, -1.85, 2.5), 0.95, kette=0.15) for x in (-1.2, 1.2)]; haufen(a, -2.9, -0.6, 1.4, 2.0, 0.6, 'erz', 18, 0.38); return a

# ---- Wächter: Zwergenkönig aus Stein, stützt sich auf den Hammer. Ursprung auf der Sohle, 4,4 m hoch bei s = 1
def waechter(a, L, s=1.0, spiegel=1):
    P = lambda x, y, z: L @ V((x * spiegel * s, y * s, z * s)); X = lambda x, y, z, rz=0, rx=0, ry=0: L @ T(x * spiegel * s, y * s, z * s, rz * spiegel, rx, ry * spiegel); q = lambda gr, m, l, **k: a.quader(tuple(v * s for v in gr), m, l, fase=k.pop('fase', 0.05) * s, **k); d = lambda pr, m, l, n=12, **k: a.dreh([(r * s, z * s) for r, z in pr], m, n, l, **k); st = 'statue'
    with a.gleich('waechter', 1):
        for sx in (-1, 1): q((0.62, 0.98, 0.42), st, X(sx * 0.46, -0.12, 0), fase=0.12); q((0.66, 0.24, 0.16), 'messing', X(sx * 0.46, -0.52, 0.04), fase=0.05); d([(0.33, 0.3), (0.30, 0.5), (0.36, 0.95), (0.34, 1.1)], st, X(sx * 0.44, 0.06, 0), 10); d([(0.36, 0.62), (0.41, 0.66), (0.41, 0.76), (0.36, 0.80)], 'messing', X(sx * 0.44, 0.06, 0), 10)
        for i in range(8): w = tau * (i + 0.5) / 8; q((0.70, 0.13, 0.95), st, X(0.80 * cos(w), 0.62 * sin(w), 0.82, w + pi / 2, -0.10), fase=0.04, keil=(0.82, 1)); q((0.60, 0.05, 0.10), 'messing', X(0.86 * cos(w), 0.68 * sin(w), 0.90, w + pi / 2), fase=0.02)
        d([(0.80, 1.5), (0.84, 1.78), (0.98, 2.3), (1.0, 2.7), (0.80, 3.0), (0.4, 3.12), (0, 3.14)], st, X(0, 0, 0), 14, streck=0.80); d([(0.82, 1.58), (0.92, 1.62), (0.92, 1.88), (0.84, 1.92)], 'messing', X(0, 0, 0), 14, streck=0.82); a.scheibe([(0.26 * s * cos(tau * i / 14), 0.26 * s * sin(tau * i / 14)) for i in range(14)], -0.79 * s, 'wappen', X(0, 0, 1.75)); d([(0.27, 0), (0.33, 0.0), (0.33, 0.05), (0.27, 0.05), (0.27, 0)], 'messing', X(0, -0.76, 1.75, 0, pi / 2), 14)
        for sx in (-1, 1):   # Schulter, Arm, Faust auf dem Hammergriff
            a.lage = X(sx * 1.02, 0.0, 2.52, 0, 0, sx * 0.35); [d([(0.60 - 0.09 * i, 0.0 + i * 0.13), (0.56 - 0.10 * i, 0.16 + i * 0.13), (0.34 - 0.08 * i, 0.30 + i * 0.13), (0, 0.36 + i * 0.12)], st if i % 2 == 0 else 'messing', T(0, 0, 0), 12) for i in range(3)]; a.lage = M.Identity(4)
            E_ = [(sx * 1.10, -0.02, 2.62), (sx * 1.24, -0.18, 2.12), (sx * 1.02, -0.62, 1.94), (sx * 0.42, -1.02, 2.12)]; a.rohr([P(*p) for p in kurve(E_, 5)], [0.30 * s, 0.29 * s, 0.25 * s, 0.22 * s, 0.24 * s], st, 10); d([(0.25, -0.16), (0.31, -0.12), (0.30, 0.14), (0.25, 0.16)], 'messing', X(sx * 0.80, -0.80, 1.98, sx * -0.55, 0, pi / 2 * 0.86), 10); q((0.42, 0.40, 0.34), st, X(sx * 0.20, -1.10, 2.10 + 0.06 * sx, sx * 0.2), fase=0.10); [q((0.09, 0.14, 0.30), st, X(sx * (0.06 + 0.10 * i), -1.31, 2.12 + 0.06 * sx), fase=0.04) for i in range(3)]
        H_ = X(0, -1.10, 0); a.rohr([P(0, -1.10, 0.5), P(0, -1.10, 2.55)], 0.10 * s, 'holz', 8); d([(0.12, 2.5), (0.18, 2.54), (0.18, 2.7), (0.10, 2.78), (0, 2.8)], 'messing', H_, 10); q((1.42, 0.62, 0.62), 'basalt', H_ @ T(0, 0, 0.02), fase=0.10); [q((0.20, 0.72, 0.72), 'messing', H_ @ T(sx * 0.56 * s, 0, -0.02 * s), fase=0.07) for sx in (-1, 1)]; a.tafel(0.8 * s, 0.36 * s, 'reihe', H_ @ T(0, -0.315 * s, 0.14 * s), uv=(0.0, 0, 0.4, 1))
        # Kopf, Bart, Helm
        d([(0.42, 3.0), (0.50, 3.2), (0.52, 3.5), (0.44, 3.78), (0.2, 3.9), (0, 3.92)], st, X(0, -0.12, 0), 12); q((0.20, 0.26, 0.30), st, X(0, -0.66, 3.28), fase=0.06, keil=(0.6, 0.5)); q((0.78, 0.16, 0.12), st, X(0, -0.58, 3.56), fase=0.04); [a.kristall(0.075 * s, 0.10 * s, 'kristall', X(sx * 0.20, -0.60, 3.45), 6) for sx in (-1, 1)]
        for i, (w, l, x, r_) in enumerate(((0.30, 1.35, 0.0, 0), (0.26, 1.15, 0.26, 0.10), (0.26, 1.15, -0.26, -0.10), (0.22, 0.90, 0.46, 0.20), (0.22, 0.90, -0.46, -0.20))): a.quader((w * s, 0.24 * s, l * s), st, X(x, -0.56 + abs(x) * 0.35 - 0.02 * i, 3.30, 0, pi - 0.14, 0) @ T(0, 0, 0, 0, 0, r_), fase=0.06 * s, keil=(0.55, 0.6)); d([(0.10, -0.08), (0.15, -0.05), (0.15, 0.05), (0.10, 0.08)], 'messing', X(x * 1.35, -0.82 + abs(x) * 0.25, 3.30 - l * 0.80), 8)
        [a.quader((0.46 * s, 0.20 * s, 0.17 * s), st, X(sx * 0.20, -0.68, 3.14, sx * -0.25, 0, sx * 0.32), fase=0.06 * s, keil=(0.9, 0.7)) for sx in (-1, 1)]; d([(0.57, 3.55), (0.63, 3.60), (0.63, 3.76), (0.57, 3.80)], 'messing', X(0, -0.12, 0), 14); d([(0.585, 3.70), (0.56, 3.95), (0.42, 4.2), (0.20, 4.36), (0, 4.40)], st, X(0, -0.12, 0), 14); [a.rohr([P(0.60 * cos(w), -0.12 + 0.60 * sin(w), 3.75), P(0.45 * cos(w), -0.12 + 0.45 * sin(w), 4.17), P(0, -0.12, 4.42)], 0.045 * s, 'messing', 5) for w in (-pi / 2, 0, pi / 2, pi)]; q((0.13, 0.10, 0.42), 'messing', X(0, -0.76, 3.36), fase=0.03); a.kristall(0.13 * s, 0.5 * s, 'kristall', X(0, -0.12, 4.38), 6, spitze=0.5)
        for sx in (-1, 1): a.rohr([P(*p) for p in kurve([(sx * 0.56, -0.12, 3.72), (sx * 0.95, -0.14, 3.80), (sx * 1.12, -0.2, 4.18), (sx * 1.02, -0.26, 4.58)], 4)], [0.15 * s, 0.13 * s, 0.09 * s, 0.02 * s], 'messing', 8)
        gitter(a, [[P(sx * 0.95 * (1 - 0.0 * j), 0.48 + 0.10 * j + 0.06 * cos(sx * 9), 2.85 - 0.44 * j) for sx in (1, 0.6, 0.2, -0.2, -0.6, -1)][::spiegel] for j in range(6, -1, -1)], [[(i * 0.35, j * 0.4) for i in range(6)] for j in range(7)], 'stoffrot')

# ---- Königstor: Schauwand vor dem Stollen (Öffnung 4,3 × 3,5 m), Pfeiler mit Runen, Gebälk mit Wappen, zwei Wächter mit Feuerschalen. Tiefe: y −1,9 (Wächter) bis +1,3
TORLOCH = (2.15, 3.5)
def tor():
    a = Bau('B3_Tor', 26, fern=1); w, h = TORLOCH; B_ = zwergbogen(w, h); yv, yh = -0.55, 1.3
    a.wandloch(B_, -3.2, 3.2, 0, 6.3, yv, 'basaltq'); W = [B_[i] for i in range(len(B_))]; s_ = [0.0]; [s_.append(s_[-1] + math.dist(p, q)) for p, q in zip(W, W[1:])]; gitter(a, [[(x, y, z) for (x, z) in W] for y in (yv, yh)], [[(u, y) for u in s_] for y in (yv, yh)], 'quader', glatt=False)
    a.leiste(B_, [(0.0, yv - 0.16), (0.36, yv - 0.16), (0.42, yv + 0.04), (0.0, yv + 0.04)], 'granit'); a.leiste([(x * 1.17, z * 1.07) for x, z in B_], [(0.06, yv - 0.22), (0.16, yv - 0.22), (0.16, yv + 0.04), (0.06, yv + 0.04)], 'messing'); [a.quader((0.62, 0.34, 0.5), 'basalt', T(sx * (w + 0.22), yv - 0.12, 0), fase=0.05) for sx in (-1, 1)]
    S_ = T(0, yv - 0.26, h + 0.02); a.quader((0.95, 0.5, 1.0), 'granit', S_ @ T(0, 0.1, 0), fase=0.07, keil=(1.25, 1)); a.kristall(0.17, 0.5, 'kristall', S_ @ T(0, -0.12, 0.32), 6, spitze=0.4); a.tafel(3.6, 0.52, 'reihe', T(-0.0, yv - 0.02, h + 1.14))
    a.quader((3.9, 0.12, 0.09), 'messing', T(0, yv - 0.03, h + 1.02), fase=0.02); a.quader((3.9, 0.12, 0.09), 'messing', T(0, yv - 0.03, h + 1.70), fase=0.02)
    for sx in (-1, 1):   # Pfeiler
        L = T(sx * 3.25, yv - 0.1, 0); a.quader((1.5, 1.6, 0.6), 'basalt', L, fase=0.09); a.quader((1.28, 1.38, 0.3), 'granit', L @ T(0, 0, 0.6), fase=0.07); a.quader((1.06, 1.16, 4.35), 'granit', L @ T(0, 0, 0.9), fase=0.09); a.tafel(0.56, 3.35, 'rune', L @ T(0, -0.592, 1.35)); [a.quader((1.16, 1.26, 0.14), 'messing', L @ T(0, 0, z), fase=0.04) for z in (1.0, 4.95)]
        [a.leiste([(sx2 * 0.36, 1.27), (sx2 * 0.36, 4.78)], [(0.03, -0.62), (-0.03, -0.62), (-0.03, -0.56), (0.03, -0.56)], 'messing', lage=L) for sx2 in (-1, 1)]; a.quader((1.3, 1.4, 0.34), 'basalt', L @ T(0, 0, 5.2), fase=0.08); a.quader((1.55, 1.65, 0.36), 'granit', L @ T(0, 0, 5.52), fase=0.10)
        # Nische hinter dem Wächter
        N_ = T(sx * 5.55, 0.1, 0); wand(a, 'tnw', 3.4, 5.9, 'basaltq', N_, 1.7, 6); wand(a, 'tns', 1.3, 5.9, 'quader', T(sx * 7.2, 0.7, 0, sx * pi / 2), 1.3, 4); a.quader((3.7, 1.5, 0.4), 'granit', T(sx * 5.5, 0.55, 5.7), fase=0.08); a.quader((0.75, 0.75, 6.4), 'granit', T(sx * 7.0, 0.05, 0), fase=0.08); a.quader((0.95, 0.95, 0.5), 'basalt', T(sx * 7.0, 0.05, 0), fase=0.08); a.quader((0.98, 0.98, 0.4), 'basalt', T(sx * 7.0, 0.05, 6.1), fase=0.08); a.kristall(0.24, 0.95, 'kristall', T(sx * 7.0, 0.05, 6.45), 6, spitze=0.45); a.leiste([(x * 0.52 + sx * 5.4, z * 1.36) for x, z in zwergbogen(2.3, 3.6)], [(0.0, -0.06), (0.24, -0.06), (0.28, 0.12), (0.0, 0.12)], 'granit')
        a.quader((2.5, 2.3, 0.35), 'basalt', T(sx * 5.4, -1.05, 0), fase=0.08); a.quader((2.2, 2.0, 0.5), 'granit', T(sx * 5.4, -1.05, 0.33), fase=0.08); a.quader((2.32, 2.12, 0.13), 'messing', T(sx * 5.4, -1.05, 0.80), fase=0.04); waechter(a, T(sx * 5.4, -0.85, 0.92, sx * -0.16), 1.0, sx); a.tafel(1.9, 0.36, 'reihe', T(sx * 5.4, -2.062, 0.40), uv=(0.5, 0, 1, 1)); feuerschale(a, T(sx * 3.55, -2.05, 0), 1.0)
    # Gebälk, Staffelgiebel, Wappen
    a.quader((8.4, 2.0, 0.5), 'basalt', T(0, 0.25, 5.88), fase=0.09); a.quader((8.0, 1.8, 0.75), 'granit', T(0, 0.25, 6.38), fase=0.05); a.tafel(7.4, 0.62, 'band', T(0, -0.665, 6.44)); a.quader((8.7, 2.1, 0.34), 'basalt', T(0, 0.25, 7.12), fase=0.10); a.quader((8.8, 2.2, 0.09), 'messing', T(0, 0.25, 7.45), fase=0.03)
    [a.quader((0.34, 0.26, 0.24), 'granit', T(-3.9 + i * 0.6, -0.86, 6.88), fase=0.04) for i in range(14)]
    for i, (b, z0) in enumerate(((6.9, 7.5), (5.5, 8.15), (3.9, 8.8), (2.2, 9.45))):
        a.quader((b, 1.35 - i * 0.12, 0.7), 'basaltq', T(0, 0.35, z0), fase=0.05); [a.quader((0.5, 1.5 - i * 0.12, 0.14), 'granit', T(sx * (b / 2 - 0.2), 0.35, z0 + 0.68), fase=0.04) for sx in (-1, 1)]; [a.kristall(0.13, 0.45, 'kristall', T(sx * (b / 2 - 0.2), 0.35, z0 + 0.8), 6, spitze=0.5) for sx in (-1, 1)]
    q = [(1.15 * cos(tau * i / 28), 1.15 * sin(tau * i / 28)) for i in range(28)]; a.dreh([(1.45, 0), (1.45, 0.42), (1.18, 0.5), (1.12, 0.38), (1.12, 0)], 'messing', 28, T(0, -0.05, 8.55, 0, pi / 2)); a.scheibe(q, -0.45, 'wappen', T(0, 0, 8.55)); [a.kristall(0.09, 0.3, 'kristall', T(cos(k) * 1.5, -0.3, 8.55 + sin(k) * 1.5, 0, 0, -k + pi / 2), 5) for k in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]; a.kristall(0.3, 1.2, 'kristall', T(0, 0.35, 10.1), 6, spitze=0.5); return a

# ---- Säule der Kuppelhöhle, 12 m
def saeule():
    a = Bau('B3_Saeule', 27, fern=1); L8 = M.Rotation(pi / 8, 4, 'Z'); q = cos(pi / 8); a.quader((3.0, 3.0, 0.4), 'basalt', fase=0.08); a.quader((2.6, 2.6, 0.55), 'granit', T(0, 0, 0.4), fase=0.08); mantel(a, 'szf', lambda z: 1.32 - 0.12 * min(1, (z - 0.95) / 0.7), 0.95, 1.7, 'basaltq', 8, 0.75, 1, lage=L8); mantel(a, 'szs', 1.08, 1.7, 10.4, 'quader', 8, 2.17, 1, lage=L8)
    [ringprofil(a, ('szb', z), [(1.04, z - 0.04), (1.24, z), (1.24, z + 0.26), (1.04, z + 0.3)], m_, 8, L8) for z, m_ in ((1.62, 'messing'), (4.75, 'basalt'), (5.25, 'messing'), (9.0, 'basalt'))]
    for i in range(4):
        L = T(0, 0, 0, i * pi / 2); a.tafel(0.52, 2.45, 'rune', L @ T(0, -1.08 * q - 0.012, 2.1)); [a.leiste([(sx * 0.33, 2.05), (sx * 0.33, 4.6)], [(0.03, -1.05), (-0.03, -1.05), (-0.03, -0.98), (0.03, -0.98)], 'messing', lage=L) for sx in (-1, 1)]
        balken(a, L @ V((0, -0.95, 4.95)), L @ V((0, -1.55, 5.1)), (0.14, 0.14), 'messing'); ampel(a, L @ T(0, -1.5, 5.06), 1.05, kette=0.12)
        with a.gleich('kapitell', 2): a.quader((0.8, 0.7, 1.5), 'granit', L @ T(0, -1.1, 9.4, 0, 0.0) @ M.Shear('XY', 4, (0, 0)), fase=0.07, keil=(1.5, 1.9)); a.quader((0.5, 0.2, 0.9), 'messing', L @ T(0, -1.72, 10.1, 0, 0.22), fase=0.05)
    a.quader((3.3, 3.3, 0.5), 'basalt', T(0, 0, 10.85), fase=0.10); a.quader((3.6, 3.6, 0.16), 'messing', T(0, 0, 11.3), fase=0.04); a.quader((3.9, 3.9, 0.7), 'granit', T(0, 0, 11.44), fase=0.12); return a

# ---- Kleines: Straßenlaterne, Marktstand, Kran
def lampe():
    a = Bau('B3_Lampe', 28, fern=1); a.quader((0.62, 0.62, 0.26), 'basalt', fase=0.05); a.quader((0.44, 0.44, 0.26), 'granit', T(0, 0, 0.26), fase=0.05); a.dreh([(0.17, 0.5), (0.13, 0.62), (0.075, 0.75), (0.065, 1.7), (0.10, 1.76), (0.10, 1.86), (0.06, 1.92), (0.055, 2.75), (0.09, 2.80), (0.09, 2.9), (0.05, 2.95), (0.05, 3.1), (0, 3.12)], 'eisen', 8); a.kristall(0.09, 0.36, 'kristall', T(0, 0, 3.08), 6, spitze=0.5)
    for sx in (-1, 1): a.rohr([(sx * x, 0, z) for x, z in kurve([(0.04, 2.5), (0.25, 2.62), (0.42, 2.82), (0.56, 2.80)], 4)], 0.028, 'messing', 5); a.rohr([(sx * x, 0, z) for x, z in ((0.05, 2.86), (0.56, 2.83))], 0.022, 'messing', 5); ampel(a, T(sx * 0.56, 0, 2.82), 0.92, kette=0.08)
    return a
def stand():
    a = Bau('B3_Stand', 29, fern=1); [a.quader((0.13, 0.13, 2.7 if y < 0 else 2.35), 'holz', T(sx * 1.45, y, 0), fase=0.02) for sx in (-1, 1) for y in (-0.6, 0.75)]; a.quader((2.9, 1.0, 0.09), 'holzx', T(0, -0.25, 0.92), fase=0.02); a.quader((2.8, 0.1, 0.8), 'brett', T(0, -0.68, 0.12), fase=0.02); [a.quader((0.1, 0.9, 0.85), 'brett', T(sx * 1.38, -0.25, 0.08), fase=0.02) for sx in (-1, 1)]; a.quader((2.8, 0.45, 0.07), 'holzx', T(0, 0.62, 1.55), fase=0.02)
    for i in range(9): x0 = -1.65 + 3.3 * i / 9; m_ = 'stoffrot' if i % 2 else 'stoffhell'; P = [[(x0 + u * 3.3 / 9, y, z) for u in (0, 1)] for y, z in ((-1.05, 2.42), (-0.55, 2.68), (0.1, 2.66), (0.95, 2.36))]; gitter(a, P, [[(u * 0.36, j * 0.6) for u in (0, 1)] for j in range(4)], m_); gitter(a, [p[::-1] for p in P], [[(u * 0.36, j * 0.6) for u in (0, 1)] for j in range(4)], m_, T(0, 0, -0.02)); a.scheibe([(x0, 2.42), (x0 + 0.183, 2.20), (x0 + 0.3667, 2.42)], -1.055, m_); a.scheibe([(x0, 2.42), (x0 + 0.183, 2.20), (x0 + 0.3667, 2.42)], 1.045, m_, T(0, 0, 0, pi) @ T(-3.3 * (2 * i + 1 - 9) / 9 * 1.0, 0, 0))
    for i in range(3): L = T(-1.0 + i * 0.95, -0.28, 1.0); a.quader((0.8, 0.62, 0.16), 'brett', L, fase=0.02); [a.kristall(a.r.uniform(0.05, 0.10), a.r.uniform(0.16, 0.36), ('kristall', 'amethyst', 'glut')[i], L @ T(a.r.uniform(-0.3, 0.3), a.r.uniform(-0.2, 0.2), 0.12, k, a.r.gauss(0, 0.25), a.r.gauss(0, 0.25)), 6) for k in range(7)]
    [a.dreh([(0.10, 0), (0.13, 0.05), (0.13, 0.22), (0.06, 0.3), (0.06, 0.36), (0, 0.36)], 'messing' if i % 2 else 'glask', 8, T(-1.1 + i * 0.44, 0.62, 1.62)) for i in range(6)]; ampel(a, T(0, -0.95, 2.48), 0.8, kette=0.06); fass(a, 1.95, 0.35, s=0.85); a.quader((0.7, 0.7, 0.6), 'brett', T(-1.95, 0.2, 0, 0.3), fase=0.03); haufen(a, -1.95, 0.2, 0.5, 0.5, 0.3, 'erz', 0, 0.2); pilze(a, 1.9, -0.5, 0, 4, 0.9); return a
def kran():
    a = Bau('B3_Kran', 30, fern=1); a.dreh([(1.05, 0), (1.05, 0.3), (0.85, 0.36), (0.85, 0.6), (0.0, 0.62)], 'granit', 12); a.dreh([(0.86, 0.42), (0.92, 0.44), (0.92, 0.54), (0.86, 0.56)], 'messing', 12); balken(a, (0, 0, 0.5), (0, 0, 5.6), (0.42, 0.42), 'holz'); [a.quader((0.5, 0.5, 0.14), 'eisen', T(0, 0, z), fase=0.02) for z in (0.8, 3.0, 5.2)]; balken(a, (0.9, 0, 4.4), (-3.4, 0, 5.9), (0.28, 0.30), 'holz'); balken(a, (0, 0, 2.6), (-2.0, 0, 5.3), (0.2, 0.2), 'holz'); [balken(a, (cos(w) * 0.75, sin(w) * 0.75, 0.6), (0, 0, 1.9), (0.16, 0.16), 'holz') for w in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]
    a.dreh([(0.0, -0.14), (0.26, -0.14), (0.20, 0.0), (0.26, 0.14), (0, 0.14)], 'messing', 12, T(-3.3, 0, 5.75, 0, pi / 2)); a.rohr([(-3.5, 0, 5.78), (-3.5, 0, 2.9)], 0.028, 'eisen', 5); a.rohr([(-3.2, 0, 5.98), (0.95, 0, 4.7), (0.62, 0, 1.6)], 0.026, 'eisen', 5); a.dreh([(0, -0.35), (0.2, -0.35), (0.2, 0.35), (0, 0.35)], 'holzx', 10, T(0.62, 0, 1.45, 0, pi / 2)); [a.rohr([(-3.5, 0, 2.9), (-3.5 + sx * 0.42, sy * 0.42, 2.2)], 0.018, 'eisen', 4) for sx in (-1, 1) for sy in (-1, 1)]
    a.quader((1.0, 1.0, 0.85), 'brett', T(-3.5, 0, 1.36), fase=0.03); [a.quader((1.06, 0.14, 0.89), 'eisen', T(-3.5, y, 1.34), fase=0.02) for y in (-0.34, 0.34)]; [a.kristall(0.13, 0.42, 'kristall' if i % 2 else 'amethyst', T(-3.5 + a.r.uniform(-0.3, 0.3), a.r.uniform(-0.3, 0.3), 2.12, i, a.r.gauss(0, 0.3), a.r.gauss(0, 0.3)), 6) for i in range(6)]; a.quader((1.1, 1.0, 0.7), 'basalt', T(1.0, 0, 3.9), fase=0.08); ampel(a, T(-2.2, 0, 5.3), 0.9, kette=0.1); return a

# ---- Wohnungen im Fels: Stollenhaus mit Balkon (A) und schmales Turmhaus mit Erker (B). Rückseite offen, die Ränder laufen nach hinten in die Höhlenwand
def felsfront(a, b, h, saat, flach, nx=20, nz=30, tief=2.2):
    """Felsfläche mit eingeebneten Feldern flach = [(x0, z0, x1, z1), …]; außen läuft sie nach hinten weg"""
    o = V((saat * 7.3, 0, 0)); P, G = [], []
    def y(x, z):
        n = noise.noise(V((x * 0.42, z * 0.42, 0)) + o) * 0.9 + noise.noise(V((x * 1.3, z * 1.1, 4)) + o) * 0.38 + noise.noise(V((x * 3.1, z * 2.7, 9)) + o) * 0.14; r = max(abs(x) / (b / 2), (z / h) ** 1.4); v = -0.55 + n * 0.9 + tief * max(0, (r - 0.62) / 0.38) ** 1.7
        for x0, z0, x1, z1 in flach: d = max(x0 - x, x - x1, z0 - z, z - z1); k = min(1, max(0, d / 0.55)); v = v * k * k * (3 - 2 * k) + 0.0 * (1 - k)
        return v
    for j in range(nz + 1): z = h * j / nz; P.append([(-b / 2 + b * i / nx, y(-b / 2 + b * i / nx, z), z) for i in range(nx + 1)]); G.append([(-b / 2 + b * i / nx, z) for i in range(nx + 1)])
    for j0 in range(0, nz, 6):
        for i0 in range(0, nx, 5):
            with a.gleich(('felsfront', j0, i0), 1): gitter(a, [z[i0:i0 + 6] for z in P[j0:j0 + 7]], [z[i0:i0 + 6] for z in G[j0:j0 + 7]], 'fels', zu=0.5)
    return y
def fels_a():
    a = Bau('B3_FelsA', 31, fern=1); F = [(-1.0, 0, 1.0, 3.0), (-3.0, 0.8, -1.2, 2.9), (1.2, 0.8, 3.0, 2.9), (-2.9, 3.5, 2.9, 6.6), (-1.3, 7.1, 1.3, 9.0)]; Y_ = felsfront(a, 8.0, 10.8, 1.0, F); V0 = -0.03
    tuer(a, 1.2, 2.15, T(0, V0, 0.36), 'tuerrot', 'granit', 'granit', 'glasw', bogen='zwerg', stufen=2, schnee=None, lampe='lampe'); [fenster(a, 'faa', 1.05, 1.3, T(x, V0, 1.15), 'glasw', 'granit', 'messing', **ZF) for x in (-2.1, 2.1)]
    a.quader((6.4, 1.35, 0.26), 'granit', T(0, -0.55, 3.35), fase=0.06); a.tafel(5.8, 0.2, 'band', T(0, -1.235, 3.38)); [a.quader((0.36, 0.9, 0.62), 'basalt', T(x, -0.42, 2.78), fase=0.06, keil=(1, 1.35)) for x in (-2.9, -1.35, 1.35, 2.9)]
    for p, q in (((-3.05, -1.1), (3.05, -1.1)), ((-3.02, -0.92), (-3.02, -0.1)), ((3.02, -0.92), (3.02, -0.1))): gelaender(a, (*p, 3.6), (*q, 3.6), 0.9, 'holz', 14 if p[1] == q[1] else 3, 'brett')
    tuer(a, 0.95, 2.0, T(0, V0, 3.62), 'tuerbraun', 'holz', 'holz', 'glasw', bogen='zwerg', stufen=0, schnee=None); [fenster(a, 'faa', 1.05, 1.3, T(x, V0, 4.45), 'glasw', 'granit', 'messing', **ZF) for x in (-1.95, 1.95)]; a.quader((2.9, 1.0, 0.13), 'holz', T(0, -0.4, 6.35), fase=0.03); a.platte([(-1.7, 0), (1.7, 0), (1.4, 1.0), (-1.4, 1.0)], 0, 0.1, 'kupfer', T(0, -1.02, 6.42, 0, 0.40), fase=0.02); [balken(a, (sx * 1.3, -0.02, 5.6), (sx * 1.3, -0.85, 6.36), (0.13, 0.13), 'holz') for sx in (-1, 1)]
    fenster(a, 'faa', 1.05, 1.3, T(0, V0, 7.35), 'glask', 'granit', 'messing', **ZF); a.tafel(1.7, 0.24, 'reihe', T(0, V0 - 0.02, 8.95), uv=(0, 0, .6, 1)); [ampel(a, T(x, -0.95, 3.35), 0.9, kette=0.14) for x in (-2.2, 2.2)]; [a.rohr([(x, 0.0, 6.0), (x, -0.45, 6.1)], 0.03, 'eisen', 5) for x in (-2.9, 2.9)]; [ampel(a, T(x, -0.42, 6.1), 0.8, kette=0.1) for x in (-2.9, 2.9)]
    pilze(a, 3.0, -0.9, 0, 5, 1.1); fass(a, -2.9, -0.75, s=0.9); [a.kristall(a.r.uniform(0.10, 0.2), a.r.uniform(0.5, 1.1), 'kristall', T(x, Y_(x, z) + 0.12, z, i, 0.9, w), 6) for i, (x, z, w) in enumerate(((2.9, 7.4, 0.5), (3.15, 7.75, 0.3), (2.7, 7.9, 0.1), (-2.9, 9.3, -0.4), (-2.6, 9.6, -0.1), (-3.3, 2.0, -0.4)))]; a.rohr([(-2.85, -1.0, 4.62), (-1.6, -1.08, 4.42), (0, -1.1, 4.36), (1.6, -1.08, 4.42), (2.85, -1.0, 4.62)], 0.012, 'eisen', 4) if False else None; return a
def fels_b():
    a = Bau('B3_FelsB', 32, fern=1); F = [(-0.9, 0, 0.9, 2.9), (-1.6, 3.2, 1.6, 6.5), (-1.3, 7.1, 1.3, 9.2)]; Y_ = felsfront(a, 6.2, 10.6, 2.0, F, 15, 30); V0 = -0.03; tuer(a, 1.1, 2.1, T(0, V0, 0.36), 'tuergruen', 'basalt', 'granit', 'glasw', bogen='zwerg', stufen=2, schnee=None, lampe='lampe')
    # Erker auf Kragsteinen mit Kupferhaube
    E_ = T(0, -0.05, 0); [a.quader((0.32, 0.95, 0.5), 'granit', E_ @ T(x, -0.42, 2.85), fase=0.06, keil=(1, 1.3)) for x in (-1.0, 0, 1.0)]; a.quader((2.7, 1.25, 0.26), 'basalt', E_ @ T(0, -0.52, 3.32), fase=0.06); U = [(-1.25, 0.0), (-1.25, -0.6), (-0.62, -1.08), (0.62, -1.08), (1.25, -0.6), (1.25, 0.0)]
    for i, (p, q) in enumerate(zip(U, U[1:])):
        m_ = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); w = math.dist(p, q); L = E_ @ T(m_[0], m_[1], 3.56, math.atan2(q[1] - p[1], q[0] - p[0])); wand(a, ('ew', round(w, 2)), w, 2.5, 'putz', L, 1.3, 2, 2); balken(a, (p[0], p[1] - 0.05, 3.56), (p[0], p[1] - 0.05, 6.1), (0.17, 0.17), 'holz')
        if i in (1, 2, 3): fenster(a, ('few', i == 2), 0.5 if i != 2 else 0.8, 1.35, L @ T(0, -0.02, 0.65), 'glasw', 'holz', 'holz', bogen='zwerg', bank='holz', tief=0.07, br=0.08)
    balken(a, (U[-1][0], U[-1][1] - 0.05, 3.56), (U[-1][0], U[-1][1] - 0.05, 6.1), (0.17, 0.17), 'holz'); a.quader((2.75, 1.3, 0.14), 'holz', E_ @ T(0, -0.5, 6.02), fase=0.03)
    for i in range(6):
        k0, k1 = 1.18 * (1 - i / 6) ** 0.8 + 0.05, 1.18 * (1 - (i + 1) / 6) ** 0.8 + 0.05; z0, z1 = 6.14 + 0.26 * i, 6.14 + 0.26 * (i + 1); K = [(x * k0, y * k0 * 1.05) for x, y in U]; K2 = [(x * k1, y * k1 * 1.05) for x, y in U]; gitter(a, [[(*p, z0) for p in K], [(*p, z1) for p in K2]], [[(j * 0.8, z) for j in range(6)] for z in (z0, z1)], 'kupfer', E_, glatt=False)
    a.kristall(0.10, 0.5, 'messing', E_ @ T(0, -0.05, 7.68), 6, spitze=0.6); fenster(a, 'fab', 1.0, 1.25, T(0, V0, 8.1), 'glask', 'granit', 'messing', **ZF); [ampel(a, T(x, -0.95, 3.32), 0.85, kette=0.12) for x in (-1.05, 1.05)]; pilze(a, -1.9, -1.0, 0, 6, 1.2); [a.kristall(a.r.uniform(0.10, 0.2), a.r.uniform(0.5, 1.0), 'amethyst', T(x, Y_(x, z) + 0.12, z, i, 0.9, w), 6) for i, (x, z, w) in enumerate(((-2.2, 7.0, -0.4), (-2.4, 7.4, -0.2), (-2.0, 7.5, 0.0), (2.3, 3.2, 0.4), (2.5, 3.5, 0.2)))]; [a.quader((0.7 - 0.1 * i, 0.7, 0.55), 'brett', T(1.8, -0.95, 0.55 * i, 0.3 * i), fase=0.03) for i in range(2)]; return a
STADT = [('Foerderturm', foerderturm), ('Seilrad', seilrad), ('Pochwerk', pochwerk), ('Wasserrad', wasserrad), ('Speicher', speicher), ('Tor', tor), ('Saeule', saeule), ('Lampe', lampe), ('Stand', stand), ('Kran', kran), ('FelsA', fels_a), ('FelsB', fels_b)]
