# Bauten der beiden Festungsinseln (Kit b5), eingelesen von b5.py: Schmiede, Fallhammer, Zahnrad, Kran, Kerkerturm, Seelenbrunnen, Galgen, Wachhaus, Statue, Laterne, Medaillon
def kaefig(a, L, r=0.55, h=1.25, seele='seele', vor=1):   # Käfig, Aufhängung im Ursprung, hängt nach unten
    with a.gleich(('kaefig', r, h), vor):
        a.rohr([(cos(w) * 0.09, 0, 0.0 + sin(w) * 0.12) for w in [tau * k / 8 for k in range(9)]], 0.025, 'eisen', 4, L, spitz=False); a.dreh([(0.0, -0.10), (r * 0.35, -0.16), (r * 1.08, -0.42), (r * 1.12, -0.50), (r * 0.98, -0.50)], 'eisen', 10, L); a.dreh([(r * 0.98, -0.44 - h), (r * 1.14, -0.44 - h), (r * 1.10, -0.56 - h), (r * 0.4, -0.72 - h), (0, -0.95 - h)], 'eisen', 10, L)
        for i in range(8): w = tau * i / 8; a.rohr([(cos(w) * r, sin(w) * r, -0.46), (cos(w) * r * 1.14, sin(w) * r * 1.14, -0.46 - h * 0.5), (cos(w) * r, sin(w) * r, -0.46 - h)], 0.032, 'eisen', 4, L)
        ringprofil(a, ('kg', r), [(r * 1.10, -0.52 - h * 0.5), (r * 1.18, -0.50 - h * 0.5), (r * 1.18, -0.42 - h * 0.5), (r * 1.10, -0.40 - h * 0.5)], 'gold', 10, L)
        if seele: a.kristall(r * 0.42, h * 0.72, seele, L @ T(0, 0, -0.40 - h), 6, spitze=0.4)
def waffenstaender(a, L):
    with a.gleich('staender', 1):
        [a.quader((0.12, 0.5, 1.35), 'kohlholz', L @ T(x, 0, 0), fase=0.02, keil=(1, 0.4)) for x in (-0.95, 0.95)]; [a.quader((2.0, 0.09, 0.1), 'kohlholzx', L @ T(0, -0.1, z), fase=0.02) for z in (0.45, 1.1)]
        for i in range(5): x = -0.72 + 0.36 * i; Q = L @ T(x, -0.2, 0.05, 0, -0.10); a.platte([(-0.06, 0.25), (0.06, 0.25), (0.075, 1.35), (0, 1.62), (-0.075, 1.35)], -0.012, 0.012, 'stahl', Q @ M.Rotation(pi / 2, 4, 'X'), fase=0.004) if i % 2 else (a.rohr([(0, 0, 0), (0, 0, 1.6)], 0.028, 'kohlholz', 5, Q), a.platte([(0, 1.15), (0.26, 1.05), (0.32, 1.35), (0.26, 1.62), (0, 1.52)], -0.02, 0.02, 'stahl', Q @ M.Rotation(pi / 2, 4, 'X'), fase=0.006))
# Kolossschmiede: Halle 10 × 6,5 m, vorn ein Drachenmaul als Hochofen, zwei Hornkamine
def schmiede5():
    a = Bau('B5_Schmiede', 54, fern=1); b, l, h = 10.0, 6.5, 5.0; F = -l / 2; W = 1.95
    quaderbau(a, 'sgrund', b + 0.7, l + 0.7, -5.0, 0.0, 'sockel'); a.quader((b + 1.0, l + 1.0, 0.3), 'obsidian', T(0, 0, 0), fase=0.06); quaderbau(a, 'swand', b, l, 0.3, h, 'quader', seiten=(1, 2, 3)); eckpfeiler(a, b, l, 0.3, h, 0.85)
    bo = spitzbogen(W, 0.3, 2.5, 4.3, 7); a.wandloch(bo, -b / 2, b / 2, 0.3, h, F, 'quaderx'); a.leiste(bo, [(0.0, 1.6), (0.0, -0.05), (0.07, -0.05), (0.07, 1.6)], 'schlund'); a.leiste(bo, [(-0.05, 0.05), (-0.05, -0.35), (0.22, -0.48), (0.52, -0.32), (0.52, 0.03)], 'obsidian'); a.leiste(bo, [(0.54, 0.0), (0.54, -0.16), (0.66, -0.16), (0.66, 0.0)], 'gold')
    a.scheibe(spitzbogen(W + 0.3, 0.3, 2.5, 4.5, 6), F + 1.55, 'schlund'); a.quader((2 * W, 1.9, 0.34), 'lava', T(0, F + 0.75, 0.3), fase=0); a.quader((2 * W + 1.0, 0.45, 0.62), 'obsidian', T(0, F - 0.22, 0.05), fase=0.07); [a.rohr(kurve([(x, F + 1.45, 3.9), (x + 0.05, F + 1.35, 2.6), (x - 0.03, F + 1.2, 1.2), (x, F + 1.0, 0.55)], 4), [0.16, 0.2, 0.22, 0.3], 'lava', 7) for x in (-0.75, 0.1, 0.85)]
    for i in range(7):   # Zähne
        x = -1.5 + 0.5 * i; zz = 4.15 - 1.55 * (abs(x) / W) ** 1.7; a.kristall(0.15, 0.62 if i % 2 else 0.9, 'knochen', T(x, F - 0.12, zz, 0, pi), 5, spitze=0.7)
        if i not in (3,): a.kristall(0.15, 0.5 if i % 2 else 0.72, 'knochen', T(x, F - 0.2, 0.62), 5, spitze=0.7)
    drachenmaske(a, T(0, F - 0.35, 5.75), 1.25)
    satteldach(a, 'schdach', b, l, h, 4.4, 'dachrot', (0.8, 0.55), bord='obsidian', unter='kohlholz', durch=0.10, dick=0.16)
    for y, d in ((F, 0), (-F, pi)): wand(a, 'sgieb', b, 0.02, 'quader', T(0, y, 0, d), 2.0, 4, 1, z0=h - 0.02, giebel=4.3)
    a.scheibe([(1.05 * cos(tau * i / 20), 7.45 + 1.05 * sin(tau * i / 20)) for i in range(20)][::1], F - 0.06, 'hammerbild', uv=(-1.05, 6.4, 1.05, 8.5)) if False else None
    for sx in (-1, 1):   # First- und Traufhörner
        horn(a, [(0, sx * (l / 2 + 0.3), h + 4.2), (0, sx * (l / 2 + 0.8), h + 5.0), (0, sx * (l / 2 + 0.6), h + 6.0), (0, sx * (l / 2 + 0.05), h + 6.7)], 0.28, 0.02, 'horn', 7, 4, None, 'gluthorn', art='firsthorn')
        for i in range(4): y = F + 0.4 + (l - 0.8) * i / 3; horn(a, [(sx * 5.4, y, h - 0.75), (sx * 6.1, y, h - 0.7), (sx * 6.5, y, h - 0.1), (sx * 6.35, y, h + 0.6)], 0.19, 0.02, 'horn', 6, 3, None, art='traufhorn')
        [horn(a, [(0, y - 0.15, h + 4.35), (0, y, h + 4.75), (0, y + 0.25, h + 5.0)], 0.13, 0.015, 'horn', 5, 3, art='kammhorn', ringe=False) for y in ([-2.3, -1.4, -0.5] if sx < 0 else [0.4, 1.3, 2.2])]
        L = T(sx * 3.35, F - 0.02, 0); schlitz(a, L @ T(0, 0, 1.7), 1.9, 0.5); banner(a, 1.0, 2.5, T(sx * 4.35 - sx * 0.05, F - 0.62, 4.45)) if False else None; feuerkorb(a, T(sx * 3.35, F - 0.95, 0.55), 0.75); a.quader((0.8, 0.8, 0.55), 'obsidian', T(sx * 3.35, F - 0.95, 0), fase=0.06)
        for y in (-1.5, 1.3): grossfenster(a, T(sx * (b / 2 + 0.02), y, 1.3, sx * pi / 2), 1.3, 2.6)
        C = T(sx * 3.5, 1.7, 0); turm5(a, 'kamin', 1.25, 0.92, h + 0.4, 11.8, 'quader', 10, C, 1.6); gesims(a, 'kg', 0.92, 11.6, 12, C); runenring(a, 'krune', 1.05, 8.9, 0.42, 6, C); a.dreh([(0.95, 12.0), (0.72, 11.9), (0.68, 11.4), (0, 11.4)], 'lava', 12, C); hornkrone(a, 0.95, 12.0, 6, 2.1, 0.22, 'horn', 'gluthorn', C, w0=0.3, aus=0.35, ein=0.7, art='kaminkrone')
    grossfenster(a, T(0, -F + 0.02, 1.4, pi), 1.5, 2.8); [grossfenster(a, T(x, -F + 0.02, 1.4, pi), 1.3, 2.6) for x in (-3.0, 3.0)]
    waffenstaender(a, T(5.9, -1.9, 0, pi / 2 + 0.1)); 
    for i in range(6): a.fels((0.5, 0.45, 0.4), 'kohle', T(-5.9 + a.r.uniform(-0.35, 0.35), -2.6 + 0.35 * i, a.r.uniform(-0.1, 0.12), i), fein=1, rau=0.25, schnitte=4)
    return a
# Fallhammer: Joch über einem Riesenamboss; der Hammerkopf (B5_Hammer) fährt zwischen z = 1,2 und 3,1
def hammerwerk():
    a = Bau('B5_Hammerwerk', 55, fern=1); a.quader((4.4, 2.6, 0.24), 'obsidian', T(0, 0, 0), fase=0.06)
    a.quader((1.7, 1.25, 0.4), 'basalt', T(0, 0, 0.24), fase=0.08); a.quader((1.1, 0.8, 0.3), 'eisen', T(0, 0, 0.62), fase=0.08); a.quader((1.9, 1.05, 0.34), 'stahl', T(0, 0, 0.88), fase=0.09); horn(a, [(0.85, 0, 1.05), (1.25, 0, 1.08), (1.65, 0, 1.12)], 0.17, 0.03, 'stahl', 8, 4, ringe=False, art='ambosshorn'); a.quader((0.9, 0.5, 0.10), 'lava', T(-0.1, 0, 1.2), fase=0.03)
    for s in (-1, 1):
        with a.gleich('joch', 1):
            L = T(s * 1.72, 0, 0); a.quader((0.95, 1.5, 0.9), 'quaderx', L @ T(0, 0, 0.2), fase=0.08); a.quader((0.66, 0.95, 4.6), 'obsidian', L @ T(0, 0, 1.0), fase=0.09, keil=(0.86, 0.86)); a.quader((0.82, 1.1, 0.22), 'gold', L @ T(0, 0, 2.2), fase=0.05); a.quader((0.82, 1.1, 0.22), 'gold', L @ T(0, 0, 4.4), fase=0.05); a.quader((0.14, 0.26, 4.3), 'stahl', T(s * 1.20, 0, 1.1), fase=0.03)
            [a.quader((0.34, 0.05, 1.7), 'runen_h', L @ T(0, y, 2.55), fase=0) for y in (-0.47,)]; horn(a, [(s * 1.85, 0, 5.7), (s * 2.5, 0, 6.1), (s * 2.7, 0, 7.0), (s * 2.2, 0, 7.8)], 0.30, 0.02, 'horn', 7, 4, None, 'gluthorn', art='jochhorn')
    a.quader((4.6, 1.25, 0.75), 'obsidian', T(0, 0, 5.4), fase=0.12); a.quader((4.75, 1.35, 0.14), 'gold', T(0, 0, 5.62), fase=0.04); drachenmaske(a, T(0, -0.6, 5.95), 0.62); [kette(a, (s * 1.0, 0.35, 5.5), (s * 1.62, 0.55, 3.0), 0.25) for s in (-1, 1)]
    return a
def hammer5():
    a = Bau('B5_Hammer', 56, fern=1); a.quader((1.35, 1.05, 0.95), 'eisen', T(0, 0, 0), fase=0.11); a.quader((1.05, 0.85, 0.14), 'stahl', T(0, 0, -0.10), fase=0.04); [a.quader((1.45, 1.15, 0.14), 'gold', T(0, 0, z), fase=0.04) for z in (0.12, 0.70)]
    for y, d in ((-0.535, 0), (0.535, pi)): a.scheibe([(0.33 * cos(tau * i / 14), 0.48 + 0.33 * sin(tau * i / 14)) for i in range(14)], 0, 'hammerbild', T(0, y, 0, d), uv=(-0.33, 0.15, 0.33, 0.81))
    a.quader((0.42, 0.42, 3.4), 'eisen', T(0, 0, 0.92), fase=0.05); [a.quader((0.50, 0.50, 0.14), 'gold', T(0, 0, 1.3 + 0.7 * i), fase=0.03) for i in range(4)]; return a
def zahnrad():   # Achse y, Halbmesser 1,9
    a = Bau('B5_Zahnrad', 57, fern=1); R = 1.55; n = 14; a.leiste([(R * cos(tau * i / 28), R * sin(tau * i / 28)) for i in range(28)], [(0.0, -0.16), (0.0, 0.16), (-0.30, 0.16), (-0.30, -0.16)], 'eisen', True)
    for i in range(n): L = M.Rotation(tau * i / n, 4, 'Y'); a.quader((0.36, 0.30, 0.42), 'eisen', L @ T(0, 0, R + 0.24), fase=0.05, keil=(0.7, 0.9))
    for i in range(6): L = M.Rotation(tau * i / 6, 4, 'Y'); a.quader((0.24, 0.18, R - 0.35), 'obsidian', L @ T(0, 0, 0.25), fase=0.04); a.quader((0.30, 0.24, 0.12), 'gold', L @ T(0, 0, 0.8), fase=0.03)
    a.dreh([(0.0, -0.30), (0.20, -0.28), (0.36, -0.20), (0.40, 0.0), (0.36, 0.20), (0.20, 0.28), (0, 0.30)], 'gold', 12, M.Rotation(pi / 2, 4, 'X')); [a.kristall(0.13, 0.14, 'fenster', T(0, s * 0.27, 0, 0, -s * -pi / 2 if s > 0 else pi / 2), 6) for s in (-1, 1)]; return a
def kran5():   # Ausleger reicht bis (0, -3,6, 5,4)
    a = Bau('B5_Kran', 58, fern=1); a.quader((1.7, 1.7, 0.5), 'obsidian', T(0, 0, 0), fase=0.08); a.quader((1.1, 1.1, 0.6), 'basalt', T(0, 0, 0.5), fase=0.08); balken(a, (0, 0.1, 1.0), (0, -0.05, 5.6), (0.46, 0.46), 'kohlholz'); [balken(a, (s * 0.62, 0.62, 0.5), (s * 0.12, 0.05, 3.4), (0.22, 0.22), 'kohlholz') for s in (-1, 1)]
    balken(a, (0, 1.5, 5.3), (0, -3.9, 5.75), (0.36, 0.40), 'kohlholz'); balken(a, (0, 0, 3.6), (0, -2.2, 5.5), (0.24, 0.26), 'kohlholz'); a.quader((0.62, 0.62, 0.3), 'gold', T(0, 0, 5.0), fase=0.05); a.quader((0.85, 0.9, 0.8), 'eisen', T(0, 1.35, 4.35), fase=0.08); a.rohr([(0, 1.35, 5.3), (0, 1.35, 5.0)], 0.06, 'eisen', 5)
    a.dreh([(0.06, -0.12), (0.30, -0.10), (0.24, 0), (0.30, 0.10), (0.06, 0.12)], 'eisen', 12, T(0, -3.6, 5.62, 0, 0, pi / 2)); a.dreh([(0.10, -0.32), (0.26, -0.30), (0.20, 0), (0.26, 0.30), (0.10, 0.32)], 'eisen', 10, T(0, 0.42, 2.1, 0, 0, pi / 2)); kette(a, (0, 0.4, 2.3), (0, -0.1, 5.8), 0.0); kette(a, (0, -0.1, 5.85), (0, -3.6, 5.95), 0.06); horn(a, [(0, -3.9, 5.75), (0, -4.4, 6.0), (0, -4.6, 6.6)], 0.2, 0.02, 'horn', 6, 3, art='kranhorn'); return a
def tiegel():   # hängt am Ursprung
    a = Bau('B5_Tiegel', 59, fern=1); kette(a, (0, 0, 0), (0, 0, -1.0), 0.0); a.rohr(kurve([(-0.72, 0, -1.75), (-0.66, 0, -1.25), (0, 0, -0.98), (0.66, 0, -1.25), (0.72, 0, -1.75)], 4), 0.05, 'eisen', 5); a.dreh([(0, -2.75), (0.42, -2.70), (0.62, -2.45), (0.72, -1.9), (0.80, -1.72), (0.80, -1.60), (0.66, -1.62), (0.62, -1.78)], 'eisen', 14); a.dreh([(0.66, -1.76), (0.3, -1.70), (0, -1.70)], 'lava', 14); ringprofil(a, 'tr', [(0.70, -2.15), (0.76, -2.13), (0.76, -2.01), (0.72, -1.99)], 'gold', 14)
    a.rohr([(0.72, 0, -1.7), (0.82, 0, -1.9), (0.80, 0.03, -2.4), (0.70, 0.02, -2.75)], [0.09, 0.1, 0.07, 0.02], 'lava', 6); return a
# Seelenkerker: runder Turm mit Käfigkranz, oben offene Laterne mit dem Seelenstein
def kerker():
    a = Bau('B5_Kerker', 60, fern=1); R = 3.0; turm5(a, 'kfuss', R + 1.0, R + 0.35, -5.0, 0.3, 'sockel', 14); gesims(a, 'kg0', R + 0.35, 0.2, 18); turm5(a, 'kschaft', R + 0.25, R - 0.25, 0.6, 9.4, 'quader', 14); runenring(a, 'krv', R + 0.02, 4.55, 0.6, 9, mat='runen_v'); gesims(a, 'kg1', R - 0.22, 9.2, 18, h=0.5, aus=0.45)
    # Eingang: Stufen, Fallgitter, Auge darüber
    L = T(0, -R - 0.18, 0.3); bo = spitzbogen(1.0, 0, 1.75, 3.0, 6); a.scheibe(bo, 0.05, 'seele', L); fallgitter(a, 2.0, 3.0, L @ T(0, -0.02, 0)); a.leiste(bo, [(-0.05, 0.6), (-0.05, -0.30), (0.20, -0.42), (0.48, -0.26), (0.48, 0.6)], 'obsidian', lage=L); a.leiste(bo, [(0.50, 0.3), (0.50, -0.14), (0.60, -0.14), (0.60, 0.3)], 'gold', lage=L); [a.quader((2.6 + 0.5 * i, 0.5 + 0.4 * i, 0.16), 'obsidian', L @ T(0, -0.45 - 0.2 * i, -0.14 - 0.16 * i), fase=0.03) for i in range(2)]
    a.scheibe([(0.72 * cos(tau * i / 18), 3.95 + 0.72 * sin(tau * i / 18)) for i in range(18)], -0.52, 'augenbild', L, uv=(-0.72, 3.23, 0.72, 4.67)); a.leiste([(0.72 * cos(tau * i / 18), 3.95 + 0.72 * sin(tau * i / 18)) for i in range(18)], [(0, 0.5), (0, -0.62), (0.14, -0.62), (0.14, 0.5)], 'obsidian', True, L)
    for i in range(7): w = -pi / 2 + tau * (i + 1) / 8; grossfenster(a, T(cos(w) * (R + 0.18), sin(w) * (R + 0.18), 1.5, w + pi / 2), 0.95, 2.2, 'seele'); schlitz(a, T(cos(w + 0.35) * (R - 0.08), sin(w + 0.35) * (R - 0.08), 6.6, w + 0.35 + pi / 2), 1.5, 0.36, 'seele')
    schlitz(a, T(0, -R + 0.02, 6.2, 0), 1.9, 0.6, 'seele')
    for i in range(8):   # Ausleger mit Käfigen im Wechsel mit Dornen
        w = -pi / 2 + tau * (i + .5) / 8; Q = M.Rotation(w, 4, 'Z')
        horn(a, [(R - 0.3, 0, 8.3), (R + 0.6, 0, 8.6), (R + 1.35, 0, 8.6), (R + 1.8, 0, 8.25)], 0.22, 0.05, 'horn', 6, 3, Q, art='ausleger')
        kette(a, Q @ V((R + 1.5, 0, 8.45)), Q @ V((R + 1.5, 0, 7.5 - 0.7 * (i % 2))), 0.0); kaefig(a, Q @ T(R + 1.5, 0, 7.45 - 0.7 * (i % 2)))
    # Laterne: acht Hornrippen um den Stein, darüber die Haube
    a.dreh([(R + 0.1, 9.7), (R - 0.4, 9.75), (1.3, 9.9), (1.1, 10.3), (0.6, 10.45), (0, 10.45)], 'obsidian', 16); a.kristall(0.85, 3.1, 'seele', T(0, 0, 10.4), 8, spitze=0.45); [a.kristall(0.3, 1.3, 'seele', T(cos(w) * 0.95, sin(w) * 0.95, 10.1, w, 0, 0.35), 6, spitze=0.5) for w in (0.4, 1.7, 2.9, 4.1, 5.4)]
    hornkrone(a, R - 0.1, 9.8, 8, 4.4, 0.34, 'horn', None, aus=0.16, ein=0.62, art='laternenrippe'); ringprofil(a, 'lr', [(1.75, 13.6), (2.15, 13.65), (2.2, 13.95), (1.8, 14.05)], 'obsidian', 16); schuppendach(a, 'kdach', 1.7, 13.9, 5.2, 'dachvio', 14, p=1.7, ueber=0.6, rippen=7)
    # Seitenerker mit eigenem Dach
    for s in (-1, 1): E_ = T(s * 2.55, 1.1, 0); a.dreh([(0, 3.4), (0.5, 3.9), (1.1, 5.0), (1.15, 5.3)], 'obsidian', 10, E_); mantel(a, 'erker', 1.1, 5.2, 8.6, 'quader', 10, 1.7, lage=E_); gesims(a, 'eg', 1.08, 8.4, 12, E_, h=0.3, aus=0.16); schuppendach(a, 'edach', 1.05, 8.6, 3.4, 'dachvio', 10, E_, rippen=0); [schlitz(a, E_ @ T(cos(w) * 1.1, sin(w) * 1.1, 6.2, w + pi / 2), 1.2, 0.28, 'seele') for w in ((0.0, 1.2) if s > 0 else (pi, pi - 1.2))]
    return a
def seelenbrunnen():
    a = Bau('B5_Brunnen', 61, fern=1); a.dreh([(1.95, 0), (1.95, 0.16), (1.72, 0.20), (1.62, 0.26), (1.55, 0.78), (1.74, 0.86), (1.74, 1.02), (1.40, 1.04), (1.32, 0.86), (1.32, 0.80)], 'obsidian', 8); a.dreh([(1.34, 0.84), (0.7, 0.88), (0, 0.90)], 'seele', 16)
    for i in range(8):
        w = tau * (i + .5) / 8; L = T(cos(w) * 1.50, sin(w) * 1.50, 0.30, w + pi / 2)
        with a.gleich('bmaske', 2): a.fels((0.34, 0.22, 0.42), 'knochen', L @ T(0, -0.02, 0.0), fein=2, rau=0.10, schnitte=3); [a.kristall(0.05, 0.05, 'seele', L @ T(s * 0.075, -0.115, 0.25, 0, pi / 2), 5) for s in (-1, 1)]
    for i in range(4): w = tau * i / 4 + pi / 4; Q = M.Rotation(w, 4, 'Z'); horn(a, [(1.72, 0, 0.0), (2.0, 0, 1.0), (1.85, 0, 2.2), (1.05, 0, 3.2), (0.42, 0, 3.45)], 0.24, 0.04, 'horn', 7, 4, Q, art='brunnenhorn'); a.dreh([(0.29, -0.09), (0.32, 0), (0.29, 0.09)], 'gold', 10, Q @ T(1.99, 0, 1.1, 0, 0, 0.0)); kette(a, Q @ V((0.5, 0, 3.4)), Q @ V((0.18, 0, 2.75)), 0.0, g=0.2, d=0.035)
    a.kristall(0.30, 1.1, 'seele', T(0, 0, 1.95), 6, spitze=0.45); a.dreh([(0.20, 2.72), (0.30, 2.76), (0.26, 2.92), (0.1, 3.02), (0, 3.02)], 'gold', 8); return a
def galgen():
    a = Bau('B5_Galgen', 62, fern=1); a.quader((1.3, 1.3, 0.35), 'obsidian', T(0, 0, 0), fase=0.06); balken(a, (0, 0, 0.3), (0, 0, 4.0), (0.32, 0.32), 'kohlholz'); balken(a, (0, 0.5, 3.8), (0, -1.9, 3.9), (0.26, 0.28), 'kohlholz'); balken(a, (0, 0, 2.8), (0, -0.95, 3.8), (0.18, 0.2), 'kohlholz'); a.quader((0.46, 0.46, 0.2), 'eisen', T(0, 0, 3.55), fase=0.04); kette(a, (0, -1.6, 3.8), (0, -1.6, 3.2), 0.0); kaefig(a, T(0, -1.6, 3.15), 0.5, 1.15); horn(a, [(0, -1.8, 3.95), (0, -2.2, 4.1), (0, -2.3, 4.5)], 0.13, 0.015, 'horn', 5, 3, art='galgenhorn', ringe=False); a.fels((0.32, 0.36, 0.3), 'knochen', T(0.45, -0.35, 0.33, 0.6), fein=2, rau=0.12, schnitte=3); return a
# Wachhaus: Steinfuß, vorkragendes Obergeschoss, steiles Schuppendach mit Hörnern
def wachhaus():
    a = Bau('B5_Wachhaus', 63, fern=1); b, l = 4.0, 3.6; z1, z2 = 2.7, 4.9; quaderbau(a, 'wgrund', b + 0.5, l + 0.5, -5.0, 0, 'sockel'); a.quader((b + 0.7, l + 0.7, 0.24), 'obsidian', T(0, 0, 0), fase=0.05); quaderbau(a, 'wunten', b, l, 0.24, z1, 'quader', feld=1.8); eckpfeiler(a, b, l, 0.24, z1, 0.5, h=0.8)
    b2, l2 = b + 0.8, l + 0.8; a.quader((b2 + 0.1, l2 + 0.1, 0.24), 'kohlholzx', T(0, 0, z1 - 0.06), fase=0.04); quaderbau(a, 'woben', b2, l2, z1 + 0.15, z2, 'quader', feld=1.8)
    for k, w in ((0, b2), (1, l2), (2, b2), (3, l2)): L = M.Rotation(k * pi / 2, 4, 'Z') @ T(0, -(l2, b2, l2, b2)[k] / 2, 0); fachwerk(a, w, z1 + 0.15, z2, L, 'kohlholz', 4, (0.22, 0.16), streben=(0, 3), frei=(1, 2)); [schlitz(a, L @ T(s * 0.62, -0.02, z1 + 0.65), 1.1, 0.42, rahmen='kohlholz') for s in (-1, 1)]; [horn(a, [(s * (w / 2 - 0.4), 0.3, z1 - 0.75), (s * (w / 2 - 0.4), -0.05, z1 - 0.65), (s * (w / 2 - 0.4), -0.18, z1 - 0.1)], 0.13, 0.08, 'horn', 6, 3, L, art='konsole', ringe=False) for s in (-1, 1)]
    satteldach(a, 'wdach', b2, l2, z2, 3.6, 'dachrot', (0.55, 0.45), bord='obsidian', unter='kohlholz', dick=0.13)
    for y, d in ((-l2 / 2, 0), (l2 / 2, pi)): wand(a, 'wgieb', b2, 0.02, 'quader', T(0, y, 0, d), 1.8, 4, 1, z0=z2 - 0.02, giebel=3.5); schlitz(a, T(0, y * 1.01, z2 + 0.6, d), 1.2, 0.4)
    for s in (-1, 1): horn(a, [(0, s * (l2 / 2 + 0.3), z2 + 3.4), (0, s * (l2 / 2 + 0.7), z2 + 4.0), (0, s * (l2 / 2 + 0.45), z2 + 4.8)], 0.2, 0.02, 'horn', 6, 3, None, 'gluthorn', art='whorn'); [grossfenster(a, T(s * (b / 2 + 0.02), 0, 0.8, s * pi / 2), 0.9, 1.5)]
    L = T(0, -l / 2 - 0.02, 0.24); bo = spitzbogen(0.6, 0, 1.3, 2.15, 5); a.scheibe(bo, -0.02, 'kohlholz', L); a.leiste(bo, [(-0.02, 0), (-0.02, -0.18), (0.12, -0.24), (0.26, -0.14), (0.26, 0)], 'obsidian', lage=L); [a.quader((1.05, 0.05, 0.1), 'gold', L @ T(0, -0.05, z), fase=0.015) for z in (0.45, 1.25)]; a.quader((1.7, 0.7, 0.14), 'obsidian', L @ T(0, -0.4, -0.16), fase=0.03); banner(a, 0.8, 1.7, T(1.45, -l2 / 2 - 0.12, z1 + 1.9)); feuerkorb(a, T(-1.6, -l / 2 - 0.75, 0.0), 0.55); return a
# Wächter der Festung: Ritter mit Hörnerhelm, die Hände auf dem Schwert; 4,9 m
def statue5():
    a = Bau('B5_Statue', 64, fern=1); a.quader((1.75, 1.75, 0.3), 'obsidian', T(0, 0, 0), fase=0.06); a.quader((1.35, 1.35, 0.62), 'quaderx', T(0, 0, 0.3), fase=0.06); a.quader((1.55, 1.55, 0.16), 'gold', T(0, 0, 0.92), fase=0.04); a.quader((1.1, 0.05, 0.36), 'runen', T(0, -0.69, 0.42), fase=0); Q = T(0, 0, 1.06)
    a.dreh([(0.62, 0), (0.60, 0.2), (0.50, 1.0), (0.42, 1.5), (0.36, 1.62)], 'obsidian', 12, Q, streck=0.8); [a.quader((0.30, 0.42, 0.24), 'eisen', Q @ T(s * 0.24, -0.34, 0), fase=0.07) for s in (-1, 1)]; [a.platte([(-0.16, 0), (0.16, 0), (0.22, 0.75), (0.05, 1.1), (-0.12, 1.0)], 0, 0.09, 'eisen', Q @ T(s * 0.28, -0.40, 0.5, 0, pi / 2 - 0.12), fase=0.03) for s in (-1, 1)]
    a.dreh([(0.42, 1.52), (0.46, 1.58), (0.46, 1.70), (0.42, 1.76)], 'gold', 12, Q, streck=0.8); a.dreh([(0.38, 1.66), (0.50, 2.0), (0.60, 2.45), (0.52, 2.75), (0.24, 2.92), (0.20, 3.0)], 'eisen', 12, Q, streck=0.72); a.scheibe([(0.24 * cos(tau * i / 12), 2.3 + 0.24 * sin(tau * i / 12)) for i in range(12)], -0.43, 'wappen', Q, uv=(-0.24, 2.06, 0.24, 2.54))
    a.platte([(-0.55, 2.75), (0.55, 2.75), (0.80, 1.4), (0.72, 0.05), (0.2, -0.05), (-0.2, 0.08), (-0.72, 0.0), (-0.80, 1.4)], 0, 0.10, 'granat', Q @ T(0, 0.55, 0, 0, pi / 2 - 0.05), fase=0.03)
    for s in (-1, 1):
        a.dreh([(0, 0.32), (0.22, 0.28), (0.36, 0.12), (0.38, -0.04), (0.30, -0.10)], 'eisen', 10, Q @ T(s * 0.72, -0.02, 2.58, 0, 0, s * 0.35)); a.dreh([(0.36, 0.0), (0.40, 0.03), (0.36, 0.07)], 'gold', 10, Q @ T(s * 0.73, -0.02, 2.55, 0, 0, s * 0.35)); [horn(a, [(s * 0.75, -0.02 + y, 2.78), (s * 0.98, y, 3.0), (s * 1.0, y, 3.32)], 0.08, 0.01, 'horn', 5, 3, Q, art='schulterdorn', ringe=False) for y in (-0.14, 0.14)]
        a.rohr([(s * 0.78, -0.05, 2.5), (s * 0.80, -0.30, 1.98), (s * 0.36, -0.62, 1.72), (s * 0.07, -0.70, 1.70)], [0.17, 0.15, 0.12, 0.12], 'eisen', 7, Q)
        horn(a, [(s * 0.16, 0, 3.42), (s * 0.42, 0, 3.52), (s * 0.55, -0.05, 3.85), (s * 0.40, -0.12, 4.2)], 0.10, 0.012, 'horn', 6, 4, Q, art='helmhorn'); a.quader((0.10, 0.04, 0.035), 'fenster', Q @ T(s * 0.085, -0.245, 3.22, 0, 0, -s * 0.3), fase=0.005)
    a.dreh([(0.15, 2.92), (0.24, 3.0), (0.25, 3.25), (0.20, 3.46), (0.08, 3.56), (0, 3.58)], 'eisen', 10, Q); a.quader((0.05, 0.10, 0.5), 'gold', Q @ T(0, -0.22, 3.02), fase=0.015)
    a.platte([(-0.13, 1.35), (0.13, 1.35), (0.11, 0.18), (0, 0.0), (-0.11, 0.18)], -0.03, 0.03, 'stahl', Q @ T(0, -0.70, 0.0, 0, pi / 2), fase=0.02); a.quader((0.72, 0.10, 0.12), 'gold', Q @ T(0, -0.70, 1.36), fase=0.03); a.rohr([(0, -0.70, 1.45), (0, -0.70, 1.95)], 0.045, 'granat', 6, Q); a.kristall(0.09, 0.16, 'fenster', Q @ T(0, -0.70, 1.93), 6); return a
def laterne5():
    a = Bau('B5_Laterne', 65, fern=1); a.quader((0.62, 0.62, 0.28), 'obsidian', T(0, 0, 0), fase=0.06); a.quader((0.30, 0.30, 1.7), 'basalt', T(0, 0, 0.28), fase=0.05, keil=(0.7, 0.7)); a.quader((0.36, 0.36, 0.12), 'gold', T(0, 0, 1.0), fase=0.03); a.dreh([(0.12, 1.96), (0.26, 2.02), (0.30, 2.14), (0.18, 2.2), (0, 2.2)], 'obsidian', 8); a.kristall(0.17, 0.62, 'fenster', T(0, 0, 2.18), 6, spitze=0.4)
    [horn(a, [(0.20, 0, 2.05), (0.40, 0, 2.30), (0.36, 0, 2.72), (0.10, 0, 3.02)], 0.065, 0.01, 'horn', 5, 3, M.Rotation(tau * i / 4 + pi / 4, 4, 'Z'), art='lathorn', ringe=False) for i in range(4)]; return a
def medaillon():   # Bodenbild, 8,8 m
    a = Bau('B5_Medaillon', 66, fern=1); r = 4.4; n = 32; b = bmesh.new(); l = b.loops.layers.uv.new('G'); K = [0, 1.3, 2.6, 3.5, r]
    for j in range(4):
        for i in range(n):
            P = [(K[j], i), (K[j + 1], i), (K[j + 1], i + 1), (K[j], i + 1)]; P = P[:3] if j == 0 else P; f = b.faces.new([b.verts.new((q * cos(tau * k / n), q * sin(tau * k / n), 0.035)) for q, k in P])
            for c in f.loops: c[l].uv = (0.5 + c.vert.co.x / r / 2, 0.5 + c.vert.co.y / r / 2)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); a.nimm(b, 'medaillon', None, 0.5, False); ringprofil(a, 'mrand', [(r + 0.34, -0.02), (r + 0.30, 0.05), (r + 0.02, 0.06), (r - 0.02, 0.03)], 'obsidian', 32); return a
