# Gemeinsame Hausteile: Fachwerk, Blockwände, Türen, Kamine, Geländer, Walmdächer. Stoffnamen gibt der Aufrufer an.
from bauglieder import *
def fensterbild(name, unten, oben, teile=(4, 8), rahmen=(.10, .10, .14)):
    """Bleiglas mit Rauten, unten heller: gibt (Farbe, Glut) zurück"""
    import numpy as np
    b, h = 256, 512; u, v = np.meshgrid((np.arange(b) + .5) / b, (np.arange(h) + .5) / h); x, y = u * teile[0], v * teile[1]; k0 = np.maximum(np.abs((x + y) % 1 - .5), np.abs((x - y) % 1 - .5)); blei = np.clip((0.5 - k0) / 0.06, 0, 1)[..., None]; nr = np.sin(np.floor(x + y) * 12.9 + np.floor(x - y) * 78.2) * 43758.5 % 1
    k = np.clip(0.25 + 0.6 * v + 0.35 * (nr - .5), 0, 1)[..., None]; C = np.array(oben) * (1 - k) + np.array(unten) * k; F_ = C * (0.55 + 0.45 * blei) * blei + np.array(rahmen) * (1 - blei); return buntbild(name, np.clip(F_, 0, 1)), buntbild(name + '_g', np.clip(C * blei * (0.45 + 0.75 * v[..., None]), 0, 1))
def tuerblatt(name, dunkel, hell):
    """senkrechte Bohlen in zwei Tönen"""
    import numpy as np, boden as B
    b, h = 192, 384; u, v = np.meshgrid((np.arange(b) + .5) / b, (np.arange(h) + .5) / h); C = B.mix(B.lin(dunkel) * np.ones((h, b, 3)), B.lin(hell), B.fbm(u * 26, v * 3, 4, 5)); q = (u * 5) % 1; return buntbild(name, np.clip(C * (1.0 - 0.6 * np.clip(1 - np.minimum(q, 1 - q) / 0.07, 0, 1))[..., None], 0, 1))
def blockwand(a, x0, x1, y, z0, z1, r, mat, hirn, quer=False, ueber=0.32, lage=None):
    """Rundholzwand längs x bei y (quer: längs y bei x = y); die Lagen kreuzen sich an den Ecken"""
    n = max(1, round((z1 - z0) / (1.72 * r))); h = (z1 - z0) / n
    for i in range(n):
        z = z0 + h * (i + (1.0 if quer else 0.5)); u = ueber * a.r.uniform(0.75, 1.15)
        if z > z1 + 0.02: z = z1
        p, q = (V((x0 - u, y, z)), V((x1 + u, y, z))); p, q = (V((y, x0 - u, z)), V((y, x1 + u, z))) if quer else (p, q); L = lage or M.Identity(4); stamm(a, L @ p, L @ q, r, mat, hirn, 7, 8)
def geruest(a, L, linien, d, mat):
    """Balken auf einer Wandfläche: linien = [(x0, z0, x1, z1), …] im Raum der Wand (schaut nach -y)"""
    for x0, z0, x1, z1 in linien: balken(a, L @ V((x0, -d[1] * 0.30, z0)), L @ V((x1, -d[1] * 0.30, z1)), d, mat)
def fachwerk(a, b, z0, z1, L, mat, felder=4, d=(0.20, 0.16), streben=(0, -1), riegel=0.52, frei=()):
    """Fachwerk vor einer Wand der Breite b; streben: Felder mit Schrägbalken; frei: Felder ohne Riegel (dort sitzen Fenster)"""
    X = [-b / 2 + d[0] / 2 + (b - d[0]) * i / felder for i in range(felder + 1)]; G_ = [(x, z0, x, z1) for x in X] + [(-b / 2, z0 + 0.09, b / 2, z0 + 0.09), (-b / 2, z1 - 0.09, b / 2, z1 - 0.09)]
    for i in range(felder):
        if i not in frei: G_.append((X[i], z0 + (z1 - z0) * riegel, X[i + 1], z0 + (z1 - z0) * riegel))
    for k in streben: k %= felder; e = k < felder / 2; G_.append((X[k] if e else X[k + 1], z0 + 0.1, X[k + 1] if e else X[k], z1 - 0.12))
    geruest(a, L, G_, d, mat)
def tuer(a, b, h, L, blatt, rahmen, stufe, glas=None, eisen='eisen', schnee='schnee', bogen=False, stufen=2, vor=2, lampe=None):
    """Haustür mit Rahmen, Bändern, Fensterchen, Stufen und Lampe; Ursprung Schwelle Mitte"""
    w = b / 2; bo = zwergbogen(w, h) if bogen == 'zwerg' else rundbogen(w, 0, h - w, 10) if bogen else [(-w, 0), (-w, h), (w, h), (w, 0)]
    with a.gleich(('tuer', blatt, b, h, bogen), vor):
        a.scheibe(bo, -0.04, blatt, L); a.leiste(bo, [(-0.02, 0.0), (-0.02, -0.16), (0.07, -0.20), (0.15, -0.16), (0.15, 0.0)], rahmen, lage=L)
        for z in (h * 0.22, h * 0.68): a.quader((b * 0.80, 0.04, 0.09), eisen, L @ T(-b * 0.08, -0.06, z), fase=0.012); a.kristall(0.07, 0.04, eisen, L @ T(b * 0.34, -0.05, z + 0.045, 0, pi / 2), 6)
        a.ring(0.045, 0.085, eisen, 10, L @ T(b * 0.34, -0.09, h * 0.46, 0, pi / 2)); [a.quader((0.028, 0.03, h * (0.9 if not bogen else 0.8)), rahmen, L @ T(-w + b * k / 4, -0.045, 0.02), fase=0.008) for k in (1, 2, 3)]
        if glas: a.scheibe([(-0.17, h * 0.56), (0.17, h * 0.56), (0.17, h * 0.79), (-0.17, h * 0.79)], -0.085, glas, L); a.leiste([(-0.17, h * 0.56), (-0.17, h * 0.79), (0.17, h * 0.79), (0.17, h * 0.56)], [(0, -0.06), (0, -0.10), (0.05, -0.10), (0.05, -0.06)], rahmen, True, L)
    for i in range(stufen): a.quader((b + 0.5 + 0.36 * i, 0.42 + 0.34 * i, 0.17), stufe, L @ T(0, -(0.42 + 0.34 * i) / 2 + 0.02, -0.17 * (i + 1)), fase=0.03, rau=0.015)
    if schnee: a.haube((b + 0.4, 0.28, 0.13), schnee, L @ T(0, -0.12, h + (0.15 if not bogen else 0.15)))
    if lampe: laterne(a, L @ T(w + 0.42, -0.02, h * 0.80), lampe, rahmen if rahmen == 'gold' else eisen)
def laterne(a, L, glut, metall, arm=0.30, s=1.0):
    """Wandlaterne an einem Arm"""
    with a.gleich(('laterne', metall, s), 1): a.rohr(kurve([(0, 0, 0.16 * s), (0, -arm * 0.6 * s, 0.24 * s), (0, -arm * s, 0.16 * s), (0, -arm * s, 0.08 * s)], 3), 0.02 * s, metall, 5, L); a.quader((0.20 * s, 0.20 * s, 0.05 * s), metall, L @ T(0, -arm * s, 0.05 * s), fase=0.015, keil=(0.5, 0.5)); a.quader((0.14 * s, 0.14 * s, 0.24 * s), glut, L @ T(0, -arm * s, -0.19 * s), fase=0.015); [a.quader((0.022 * s, 0.022 * s, 0.24 * s), metall, L @ T(x * 0.08 * s, -arm * s + y * 0.08 * s, -0.19 * s), fase=0) for x in (-1, 1) for y in (-1, 1)]; a.quader((0.19 * s, 0.19 * s, 0.04 * s), metall, L @ T(0, -arm * s, -0.23 * s), fase=0.01)
def kamin(a, x, y, z0, z1, mat, schnee='schnee', d=0.72):
    for i in range(max(1, round((z1 - z0) / 0.36))):
        with a.gleich('kaminlage', 6): a.quader((d * (1 + 0.05 * (i % 2)), d * (1.05 - 0.05 * (i % 2)), 0.37), mat, T(x, y, z0 + 0.36 * i, (i % 4) * pi / 2), fase=0.035, rau=0.02)
    a.quader((d * 1.3, d * 1.3, 0.14), mat, T(x, y, z1), fase=0.03); a.haube((d * 1.25, d * 1.25, 0.22), schnee, T(x, y, z1 + 0.13)); a.dreh([(0.20, 0.0), (0.17, 0.42), (0.21, 0.44), (0.21, 0.52)], mat, 9, T(x, y, z1 + 0.12))
def gelaender(a, p, q, h, mat, n=None, form='stab', d=0.09):
    """Geländer von p nach q mit Pfosten, Handlauf und Stäben"""
    p, q = V(p), V(q); v = q - p; l = v.length; w = math.atan2(v.y, v.x); n = n or max(2, round(l / 0.22)); L = M.Translation(p) @ M.Rotation(w, 4, 'Z')
    a.quader((l, d, d * 0.8), mat, L @ T(l / 2, 0, h - d * 0.4), fase=0.02); a.quader((l, d * 0.8, d * 0.7), mat, L @ T(l / 2, 0, 0.12), fase=0.015)
    for i in range(1, n):
        with a.gleich(('stab', mat, h, form), 3):
            if form == 'stab': a.quader((0.055, 0.045, h - 0.16), mat, L @ T(l * i / n, 0, 0.14), fase=0.012)
            else: a.platte([(-0.04, 0), (0.04, 0), (0.07, 0.2), (0.03, 0.34), (0.08, 0.5), (0.04, h - 0.18), (-0.04, h - 0.18), (-0.08, 0.5), (-0.03, 0.34), (-0.07, 0.2)], -0.02, 0.02, mat, L @ T(l * i / n, 0, 0.14, 0, pi / 2), fase=0.005)
    for t in (0, 1):
        with a.gleich(('gpfosten', mat, h), 3): a.quader((d * 1.5, d * 1.5, h + 0.14), mat, L @ T(l * t, 0, 0), fase=0.025)
def walm(a, art, b0, l0, b1, l1, z0, z1, mat, reihen=None, dick=0.06, lage=None, vor=3, ueber=None):
    """umlaufendes Walmdach: Rechteck b0 × l0 unten, b1 × l1 oben (auch spitz zulaufend)"""
    L0 = lage or M.Identity(4); J = reihen or max(3, round(math.hypot((b0 - b1) / 2, z1 - z0) / 0.40))
    for k in range(4):
        e0, e1, t0, t1 = (b0, b1, l0, l1) if k % 2 == 0 else (l0, l1, b0, b1); L = L0 @ M.Rotation(k * pi / 2, 4, 'Z')
        for j in range(J):
            u, v = j / J, (j + 1) / J; ea, eb = e0 + (e1 - e0) * u, e0 + (e1 - e0) * v; ya, yb = -(t0 + (t1 - t0) * u) / 2, -(t0 + (t1 - t0) * v) / 2; za, zb = z0 + (z1 - z0) * u, z0 + (z1 - z0) * v; n = max(2, round(ea / 1.0)) + 1
            with a.gleich((art, k % 2, j), vor): gitter(a, [[(-ea / 2 + ea * i / (n - 1), ya + dick * 0.6, za - dick) for i in range(n)], [(-ea / 2 + ea * i / (n - 1), ya - dick * 0.4, za) for i in range(n)], [(-eb / 2 + eb * i / (n - 1), yb, zb) for i in range(n)]], [[(-ea / 2 + ea * i / (n - 1) + 40, j * 0.42 + q) for i in range(n)] for q in (0, 0.03, 0.45)], mat, L)
def schneewalm(a, b0, l0, b1, l1, z0, z1, dick=0.22, mat='schnee', lage=None, saat=0.0, unten=0.10, teil=0.45):
    """runde Schneedecke auf einem Walmdach: ein geschlossener Kranz aus vier Seiten"""
    J = max(4, round(math.hypot((b0 - b1) / 2, z1 - z0) / teil)); n = max(5, round(max(b0, l0) / teil)); P = []
    for j in range(J + 1):
        u = unten + (1 - unten) * j / J; Z_ = []
        for k in range(4):
            for i in range(n):
                t = i / n; w = 0.10 * noise.noise(V((k * 3.1 + t * 4 + saat, saat, 0.3))) * (1 - j / J); uu = max(0.0, u + w * 0.8); b = b0 + (b1 - b0) * uu; l = l0 + (l1 - l0) * uu; z = z0 + (z1 - z0) * uu; ecke = 1 - 0.18 * (abs(2 * t - 1) ** 6)
                x, y = [(-b / 2 + b * t, -l / 2), (b / 2, -l / 2 + l * t), (b / 2 - b * t, l / 2), (-b / 2, l / 2 - l * t)][k]; o = 0.0 if j == 0 else dick * min(1, j / 1.4) * ecke * (0.8 + 0.5 * noise.noise(V((x * 0.7 + saat, y * 0.7, z)))); nn = V((x / max(b, 0.1), y / max(l, 0.1), 0.9)).normalized(); Z_.append((x + nn.x * o, y + nn.y * o, z + nn.z * o + 0.02))
        P.append(Z_ + [Z_[0]])
    gitter(a, P, [[(0, 0)] * len(P[0])] * len(P), mat, lage)
def drachenkopf(a, L, s, mat):
    """geschnitzter Firstdrache einer Stabkirche"""
    K = kurve([(0, 0.2, -0.25), (0, -0.25, 0.10), (0, -0.55, 0.55), (0, -0.62, 1.0), (0, -0.92, 1.28), (0, -1.30, 1.22)], 3); a.rohr([V(p) * s for p in K], lauf([0.13 * s, 0.12 * s, 0.11 * s, 0.12 * s, 0.13 * s, 0.05 * s], len(K)), mat, 6, L, flach=0.75); a.rohr([V(p) * s for p in kurve([(0, -0.88, 1.18), (0, -1.10, 1.02), (0, -1.28, 1.00)], 2)], 0.045 * s, mat, 5, L); a.rohr([V(p) * s for p in kurve([(0, -0.72, 1.32), (0, -0.55, 1.62), (0, -0.72, 1.86)], 3)], [0.06 * s, 0.045 * s, 0.01 * s], mat, 5, L)
def traufzapfen(a, b, l, z, h, ueber, lang=(0.15, 0.7), dick=0.05, lage=None, dichte=3.2, seiten=(-1, 1)):
    """Eiszapfen genau unter den Traufkanten eines Satteldachs (gleiche Maße wie satteldach)"""
    s = math.hypot(b / 2, h); x = (s + ueber[0]) * (b / 2) / s; zz = z + h - (s + ueber[0]) * h / s; y = l / 2 + ueber[1]; L = lage or M.Identity(4)
    for sx in seiten: a.zapfen(tuple(L @ V((sx * (x - 0.03), -y + 0.05, zz + 0.02))), tuple(L @ V((sx * (x - 0.03), y - 0.05, zz + 0.02))), round(2 * y * dichte), 'eis', lang, dick)
