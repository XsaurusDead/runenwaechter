# Ferne Bauten der Schwarzen Festung (Kit b5f), eingelesen von b5.py. Ursprung: Lavaspiegel (z = 0), Schauseite nach -y. Man sieht sie nur aus 25 m und mehr.
def ffenster(a, L, b, h, glas='fenster', vor=6):   # einfaches Fenster für die Ferne
    with a.gleich(('ffen', b, h, glas), vor): bo = spitzbogen(b / 2, 0, h * 0.7, h, 3); a.scheibe(bo, -0.03, glas, L); a.leiste(bo, [(0, 0.05), (0, -0.2), (0.22, -0.2), (0.22, 0.05)], 'obsidian', lage=L)
def fturm(a, art, r0, r1, z0, z1, n=10, lage=None, hoch=3.0): k = (r1 - r0) / (z1 - z0); mantel(a, art, lambda z: r0 + (z - z0) * k, z0, z1, 'fernstein', n, hoch, 1, 1, vor=4, lage=lage)
def fkranz(a, art, r, z, lage=None, n=14, h=0.8, aus=0.6): ringprofil(a, art, [(r - 0.05, z), (r + aus, z + h * 0.45), (r + aus, z + h * 0.8), (r - 0.1, z + h)], 'obsidian', n, lage); ringprofil(a, art + 'g', [(r + aus, z + h * 0.48), (r + aus + 0.10, z + h * 0.5), (r + aus + 0.10, z + h * 0.72), (r + aus, z + h * 0.74)], 'gold', n, lage)
def fkrone(a, r, z, n, h, d, lage=None, w0=0.0, ein=0.7, spitze='gluthorn'): hornkrone(a, r, z, n, h, d, 'horn', spitze, lage, w0, 0.35, ein, art=('fk', round(h, 1), round(r, 1)))
def fdach(a, art, r, z, h, lage=None, mat='dachrot', n=12, rippen=6): schuppendach(a, art, r, z, h, mat, n, lage, p=1.7, ueber=r * 0.22, rippen=rippen, reihen=max(4, round(h / 1.6)))
def lavaguss(a, L, b, h, vor=1):   # Lava, die aus einem Maul in den See stürzt
    P = kurve([(0, 0.4, 0), (0, -0.5, -0.05), (0, -1.0, -0.8), (0, -1.15, -h * 0.5), (0, -1.2, -h)], 3); gitter(a, [[tuple(V((x * b / 2 * (1 + 0.35 * i / len(P)), 0, 0)) + V(p)) for x in (-1, 0, 1)] for i, p in enumerate(P)][::-1], [[(k, i) for k in range(3)] for i in range(len(P))], 'lava', L)
def flammenschale(a, L, s): a.dreh([(0.4 * s, 0), (0.5 * s, 0.3 * s), (1.3 * s, 1.1 * s), (1.5 * s, 1.6 * s), (1.2 * s, 1.6 * s)], 'eisen', 10, L); a.dreh([(1.25 * s, 1.4 * s), (0.6 * s, 1.7 * s), (0, 1.8 * s)], 'lava', 10, L)
# Nadelturm: schlank, 27 m, Balkon, Hörnerkranz, spitzes Schuppendach
def turm_a():
    a = Bau('B5_TurmA', 71, fern=1); fturm(a, 'tafuss', 4.3, 3.2, -1, 3.0); fturm(a, 'taschaft', 3.0, 2.2, 3.0, 15.0); fkranz(a, 'tak0', 3.0, 2.8); fkranz(a, 'tak1', 2.2, 14.4, h=1.3, aus=1.0); fturm(a, 'taober', 2.7, 2.6, 15.6, 19.2); fkranz(a, 'tak2', 2.6, 19.0); fkrone(a, 3.1, 15.6, 8, 2.4, 0.3, w0=pi / 8); fdach(a, 'tad', 2.6, 19.6, 8.0)
    for i in range(5): w = tau * i / 5 - pi / 2; ffenster(a, T(cos(w) * 2.66, sin(w) * 2.66, 16.4, w + pi / 2), 0.7, 2.0); ffenster(a, T(cos(w) * 2.62, sin(w) * 2.62, 8.6, w + pi / 2), 0.5, 1.9)
    for z in (5.2, 11.6): ffenster(a, T(0, -(3.0 - (z - 3) * 0.0667) - 0.02, z), 0.55, 2.0)
    banner(a, 1.9, 5.2, T(0, -3.35, 14.2)); return a
# Wehrturm: gedrungen, 15 m, Lava stürzt aus einem Drachenmaul, oben eine Feuerschale
def turm_b():
    a = Bau('B5_TurmB', 72, fern=1); fturm(a, 'tbfuss', 6.2, 4.9, -1, 3.2, 12); fturm(a, 'tbschaft', 4.7, 4.1, 3.2, 11.0, 12); fkranz(a, 'tbk0', 4.7, 3.0, n=16); fkranz(a, 'tbk1', 4.1, 10.6, n=16, h=1.3, aus=0.9); fturm(a, 'tbober', 4.7, 4.7, 11.8, 13.4, 12); a.dreh([(4.7, 13.4), (4.3, 13.4), (4.3, 12.4), (0, 12.4)], 'fernglatt', 12); fkrone(a, 4.5, 13.3, 10, 3.2, 0.42); flammenschale(a, T(0, 0, 12.3), 1.4)
    drachenmaske(a, T(0, -4.75, 7.6), 1.75); lavaguss(a, T(0, -5.3, 5.6), 1.5, 5.8)
    for i in range(4): w = -pi / 2 + (0.75, 1.5, -0.75, -1.5)[i]; ffenster(a, T(cos(w) * 4.45, sin(w) * 4.45, 6.6, w + pi / 2), 0.8, 2.4)
    for s in (-1, 1): L = T(s * 4.0, -1.6, 0); a.dreh([(0, 7.0), (0.9, 8.2), (1.4, 9.4)], 'obsidian', 9, L); fturm(a, 'tberk', 1.4, 1.4, 9.4, 14.0, 9, L, 2.4); fkranz(a, 'tbek', 1.4, 13.8, L, 10, 0.6, 0.35); fdach(a, 'tbed', 1.45, 14.3, 4.4, L, rippen=0, n=10); ffenster(a, L @ T(0, -1.42, 11.0), 0.5, 1.5)
    return a
# Turmruine: oben zerborsten, innen glüht es
def turm_c():
    a = Bau('B5_TurmC', 73, fern=1); fturm(a, 'tcfuss', 5.2, 3.9, -1, 3.0, 11); fkranz(a, 'tck', 3.8, 2.8); H = [5, 4, 3, 2, 2, 3, 4, 5, 5, 4, 5]; n = 11
    for i in range(n):
        for j in range(H[i]):
            W = [tau * (i + k) / n for k in (0, 1)]; z0, z1 = 3.0 + j * 2.3, 3.0 + (j + 1) * 2.3 + (a.r.uniform(-1.1, 0.5) if j == H[i] - 1 else 0)
            with a.gleich('tcfeld', 5): gitter(a, [[(cos(w) * 3.7, sin(w) * 3.7, z) for w in W] for z in (z0, z1)], [[(k * 2.1 + i * 2.1, z) for k in (0, 1)] for z in (z0, z1)], 'fernstein')
            gitter(a, [[(cos(w) * 3.0, sin(w) * 3.0, z) for w in W[::-1]] for z in (z0, z1)], [[(k * 2.1, z) for k in (0, 1)] for z in (z0, z1)], 'schlund' if j < 3 else 'fernstein')
            if j == H[i] - 1: gitter(a, [[(cos(w) * 3.7, sin(w) * 3.7, z1) for w in W], [(cos(w) * 3.0, sin(w) * 3.0, z1) for w in W]], [[(0, 0), (1, 0)], [(0, 1), (1, 1)]], 'fernglatt')
            if j == H[i] - 1 and i % 2 == 0: w = W[0] + 0.28; a.fels((1.5, 1.2, 1.3), 'fernglatt', T(cos(w) * 3.4, sin(w) * 3.4, z1 - 0.5, w), fein=2, rau=0.2, schnitte=6)
    a.dreh([(3.1, 7.2), (1.6, 7.8), (0, 8.0)], 'lava', 11)
    for i in range(6): w = -pi / 2 + 0.9 * (i - 2.5); a.fels((2.2, 1.8, 1.6), 'fernglatt', T(cos(w) * 5.4, sin(w) * 5.4, -0.3, i), fein=2, rau=0.22, schnitte=6)
    [horn(a, [(cos(w) * 3.6, sin(w) * 3.6, z), (cos(w) * 4.6, sin(w) * 4.6, z + 0.8), (cos(w) * 4.7, sin(w) * 4.7, z + 2.4)], 0.4, 0.03, 'horn', 6, 3, art='tchorn') for w, z in ((0.3, 12.5), (2.3, 12.0), (-0.6, 12.8))]; [balken(a, (cos(w) * 3.2, sin(w) * 3.2, 9.0), (cos(w) * 1.0 + 0.6, sin(w) * 1.0, 11.6), (0.4, 0.4), 'kohlholz') for w in (0.5, 2.6)]; return a
# Viadukt der Ringmauer: 30 m, vier Spitzbögen, Wehrgang mit Hörnern, Banner an den Pfeilern
def viadukt():
    a = Bau('B5_Viadukt', 74, fern=1); L_, n, B = 30.0, 4, 2.6; w = L_ / n; H = 9.0
    for i in range(n):
        x = -L_ / 2 + w * (i + .5)
        with a.gleich('vbogen', 1):
            bo = spitzbogen(w / 2 - 0.95, -1, 3.4, 7.0, 5)
            for y, d in ((-B / 2, 0), (B / 2, pi)): a.wandloch(bo, -w / 2, w / 2, -1, H, -B / 2, 'fernglatt', T(x, 0, 0, d))
            a.leiste(bo, [(0.0, B / 2), (0.0, -B / 2), (0.08, -B / 2), (0.08, B / 2)], 'fernglatt', lage=T(x, 0, 0)); a.leiste(bo, [(0.0, -B / 2 + 0.05), (0.0, -B / 2 - 0.22), (0.4, -B / 2 - 0.22), (0.4, -B / 2 + 0.05)], 'obsidian', lage=T(x, 0, 0))
        a.kristall(0.4, 1.0, 'fenster', T(x, -B / 2 - 0.1, 7.35), 6, spitze=0.4)
    for i in range(n + 1): x = -L_ / 2 + w * i; a.quader((1.5, B + 1.1, 7.8), 'fernglatt', T(x, 0, -1), fase=0.12, keil=(0.8, 0.85)); horn(a, [(x, -B / 2 - 0.2, 6.6), (x, -B / 2 - 1.3, 7.4), (x, -B / 2 - 1.6, 8.8), (x, -B / 2 - 0.9, 10.4)], 0.42, 0.04, 'horn', 7, 4, None, 'gluthorn', art='vhorn', vor=2)
    a.quader((L_, B + 0.7, 0.5), 'obsidian', T(0, 0, H - 0.1), fase=0.08); a.quader((L_, B + 0.8, 0.12), 'gold', T(0, 0, H + 0.08), fase=0.02); m = 20
    for i in range(m):
        with a.gleich('vzinne', 3): [a.quader((0.85, 0.4, 1.1), 'fernglatt', T(-L_ / 2 + L_ * (i + .5) / m, s * (B / 2 + 0.05), H + 0.4), fase=0.08, keil=(0.6, 0.7)) for s in (-1, 1)]
    return a
# Zitadelle: gestufter Bau 26 × 12 m mit Glutportal, Flankentürmen, Hauptturm von 33 m und zwei steinernen Drachenschwingen
def zitadelle():
    a = Bau('B5_Zitadelle', 75, fern=1); F = -6.0
    def stufe(b, l, z0, z1, y=0, art='zi'): quaderbau(a, art, b, l, z0, z1, 'fernstein', T(0, y, 0), feld=3.2, vor=5); a.quader((b + 0.9, l + 0.9, 0.55), 'obsidian', T(0, y, z1), fase=0.1); a.quader((b + 1.05, l + 1.05, 0.16), 'gold', T(0, y, z1 + 0.2), fase=0.03); return z1 + 0.55
    z1 = stufe(27, 12, -1, 6.5); z2 = stufe(19, 10, z1, 14.0, 0.6, 'zi2'); z3 = stufe(11, 8, z2, 19.5, 1.0, 'zi3')
    # Portal: Glut hinter einem tiefen Spitzbogen, Lava läuft über eine Rampe in den See, darüber der Drachenkopf
    for k, (w, h, y) in enumerate(((3.6, 11.0, 1.2), (3.1, 10.2, 0.7), (2.6, 9.4, 0.2))): bo = spitzbogen(w, 0.6, h * 0.55, h, 7); a.leiste(bo, [(0, 0.2), (0, -y), (0.55, -y), (0.55, 0.2)], ('obsidian', 'fernglatt', 'gold')[k], lage=T(0, F - 0.1, 0))
    a.scheibe(spitzbogen(2.65, 0.6, 5.2, 9.4, 7), F - 0.14, 'lava'); fallgitter(a, 5.0, 3.2, T(0, F - 0.45, 0), 5.6); gitter(a, [[(x * (2.4 + 0.6 * i), F - 0.2 - 1.6 * i, 0.75 - 0.35 * i * i * 0.5) for x in (-1, 0, 1)] for i in range(4)], [[(k, i) for k in range(3)] for i in range(4)], 'lava')
    drachenmaske(a, T(0, F - 1.6, 12.4), 2.7); [a.quader((1.1, 2.4, 3.4), 'fernglatt', T(s * 4.6, F - 1.1, -1), fase=0.12) for s in (-1, 1)]; [flammenschale(a, T(s * 4.6, F - 1.1, 2.4), 0.75) for s in (-1, 1)]
    for s in (-1, 1):
        banner(a, 2.6, 7.2, T(s * 8.1, F + 0.9, 13.4) if False else T(s * 7.4, F - 0.35, 6.2) @ M.Diagonal((0.62, 1, 0.72, 1))); [ffenster(a, T(s * x, F - 0.02, 1.8), 0.95, 3.0) for x in (10.0,)]; [ffenster(a, T(s * x, F + 1.58, 8.3), 1.1, 3.8) for x in (4.6, 7.0)]; [ffenster(a, T(s * x, -2.02, 15.3), 0.9, 3.0) for x in (2.2, 4.1)]
        # Flankentürme vorn und hinten
        L = T(s * 13.0, -4.2, 0); fturm(a, 'zfa', 4.0, 3.2, -1, 15.0, 10, L); fkranz(a, 'zfk', 3.2, 14.6, L, 14, 1.2, 0.9); fturm(a, 'zfo', 3.6, 3.5, 15.6, 18.4, 10, L); fkrone(a, 3.6, 18.0, 8, 3.2, 0.38, L, pi / 8); fdach(a, 'zfd', 3.0, 18.2, 8.6, L); [ffenster(a, L @ T(cos(w) * 3.56, sin(w) * 3.56, 16.0, w + pi / 2), 0.7, 1.9) for w in (-pi / 2, -pi / 2 - 0.9, -pi / 2 + 0.9)]; [ffenster(a, L @ T(0, -3.9 + z * 0.05, z), 0.65, 2.4) for z in (4.0,)]; banner(a, 2.2, 5.6, L @ T(0, -4.3, 13.6) @ M.Diagonal((0.85, 1, 0.75, 1)))
        L = T(s * 8.2, 2.8, 0); fturm(a, 'zga', 2.6, 2.2, 7, 21.0, 9, L); fkranz(a, 'zgk', 2.2, 20.6, L, 12, 0.9, 0.6); fturm(a, 'zgo', 2.4, 2.4, 21.4, 23.6, 9, L, 2.2); fdach(a, 'zgd', 2.4, 23.4, 7.2, L, rippen=0); [ffenster(a, L @ T(cos(w) * 2.42, sin(w) * 2.42, 21.7, w + pi / 2), 0.55, 1.5) for w in (-pi / 2, -pi / 2 - s * 0.9)]
        # Drachenschwinge: Arm, vier Fingerstrahlen, Häute dazwischen
        A = V((s * 3.4, 4.2, 18.0)); E = V((s * 10.5, 4.6, 29.5)); M_ = V((s * 17.0, 4.0, 33.6)); H = V((s * 22.5, 3.2, 35.2)); horn(a, [tuple(A), (s * 6.6, 4.6, 24.0), tuple(E)], 0.95, 0.62, 'obsidian', 8, 5, art='schwinge0', ringe=False); horn(a, [tuple(E), (s * 14.0, 4.4, 32.4), tuple(M_), tuple(H), (s * 24.5, 2.6, 37.4)], 0.62, 0.06, 'obsidian', 7, 4, art='schwinge1', ringe=False); horn(a, [tuple(E), (s * 10.0, 4.2, 31.2), (s * 9.0, 3.6, 33.0)], 0.42, 0.03, 'horn', 6, 3, None, 'gluthorn', art='daumen')
        FI = [(H, V((s * 27.5, 2.2, 25.5))), (M_, V((s * 24.0, 2.8, 17.5))), (V((s * 13.6, 4.4, 31.8)), V((s * 18.5, 3.4, 13.0))), (E, V((s * 12.6, 3.8, 11.5))), (V((s * 7.4, 4.6, 25.0)), V((s * 7.0, 4.2, 14.6)))]; K = []
        for p, q in FI: m = p.lerp(q, 0.42) + V((s * 1.7, -1.0, 1.3)); k = kurve([tuple(p), tuple(m), tuple(q)], 6); K.append(k); a.rohr(k, [0.34 * (1 - i / len(k)) + 0.05 for i in range(len(k))], 'horn', 6); horn(a, [tuple(q), tuple(q + V((s * 0.5, -0.2, -1.0))), tuple(q + V((s * 0.3, -0.5, -1.9)))], 0.16, 0.02, 'horn', 5, 3, art='kralle5', ringe=False)
        for u, v in zip(K, K[1:]):   # Haut: zwischen den Strahlen nach hinten gewölbt, unten im Bogen ausgeschnitten
            n = len(u) - 1; P = [[u[i].lerp(v[i], k / 4) + V((0, 0.9 * math.sin(pi * k / 4) * min(1, i / 3), 2.3 * math.sin(pi * k / 4) * (i / n) ** 2)) for k in range(5)] for i in range(n + 1)]; G = [[(k / 4, i / n) for k in range(5)] for i in range(n + 1)]; zz = a.r.random(); [gitter(a, *([[p_ + V((0, 0.07 * q, 0)) for p_ in z_][::s * -q] for z_ in P], [g_[::s * -q] for g_ in G]), 'haut', zu=zz) for q in (-1, 1)]
    # Hauptturm
    fturm(a, 'zha', 3.4, 2.7, 19.8, 25.0, 11, T(0, 1.0, 0)); fkranz(a, 'zhk', 2.7, 24.6, T(0, 1.0, 0), 14, 1.2, 1.0); fkrone(a, 3.3, 25.2, 8, 4.4, 0.42, T(0, 1.0, 0), pi / 8, 0.8); fdach(a, 'zhd', 2.5, 25.6, 7.6, T(0, 1.0, 0)); [ffenster(a, T(cos(w) * 3.12, 1 + sin(w) * 3.12, 21.0, w + pi / 2), 0.9, 2.6) for w in (-pi / 2, -pi / 2 - 0.8, -pi / 2 + 0.8)]
    for x in range(9):   # Hörnerzinnen der unteren Stufen
        u = -11.6 + 2.9 * x
        if abs(u) > 4: horn(a, [(u, F + 0.1, 6.8), (u, F - 0.7, 7.6), (u, F - 0.6, 8.8), (u, F + 0.1, 9.8)], 0.32, 0.03, 'horn', 6, 3, art='zhorn', vor=4, ringe=False)
        u = -7.6 + 1.9 * x
        if abs(u) > 3.2: horn(a, [(u, -4.3, 14.3), (u, -4.9, 15.0), (u, -4.8, 16.0), (u, -4.3, 16.8)], 0.26, 0.03, 'horn', 6, 3, art='zhorn2', vor=4, ringe=False)
    return a
FERN = dict(Zitadelle=zitadelle, TurmA=turm_a, TurmB=turm_b, TurmC=turm_c, Viadukt=viadukt)
