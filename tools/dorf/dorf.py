# Dorf der Ebene 1: Baukasten für fünf verschiedene Häuser (Zusammenbau im Spiel: v2/js/dorf.js).
#   python3 dorf.py schau|zahl|back   NUR=Name,…   MOBIL=1 = Fassung für die Brille   ZIEL=Ordner
# F_ Fachwerk mit Putz · K_ Fachwerk mit Backstein (Hof) · S_ Bruchstein · B_ Blockhaus · D_ Dach · alles im 2-m-Raster, Schauseite -y (im Spiel +z)
from dorfstoffe import *
for n, r in (('tuch_r', ('8c1a26', 'd8485a')), ('tuch_t', ('1c6474', '58b0b8')), ('tuch_w', ('d8ccb0', 'fbf4e4'))): stoff(n, [(0, r[0]), (1, r[1])], 2.4, stueck=0.06, kante=('ffffff', 0.25), fuge=('241a1e', 0.75), relief=0.5, tiefe=0.01)
FZ0, FZ1, FB = 1.08, 2.18, 0.43   # Fensteröffnung: Unterkante, Oberkante, halbe Breite
ANFANG = lambda n, saat, **k: Bau('NH_' + n, saat, **k)
# Blenden für die Sichtprüfung: was im fertigen Haus Nachbarwand, Decke und Sockel schließen (Wandhohlraum), zählt dort als zu
def wandblenden(): r = lambda x0, x1, y0, y1, z0, z1: [(x0, y0, z0), (x1, y1, z0), (x1, y1, z1), (x0, y0, z1)]; return [r(s, s, 0, WD, -0.25, WH) for s in (-1, 1)] + [r(s, s * 1.5, y, y, -0.25, WH) for s in (-1, 1) for y in (0.0, WD)] + [[(-1.5, 0, z), (1.5, 0, z), (1.5, WD, z), (-1.5, WD, z)] for z in (-0.01, WH)]
def giebelblenden(d, n=24): X = [d.xe * (2 * i / n - 1) for i in range(n + 1)]; return [[(a, 0, d.z(a) - 0.09), (b, 0, d.z(b) - 0.09), (b, WD, d.z(b) - 0.09), (a, WD, d.z(a) - 0.09)] for a, b in zip(X, X[1:])] + [[(-d.xe, 0, WH - 0.03), (d.xe, 0, WH - 0.03), (d.xe, WD, WH - 0.03), (-d.xe, WD, WH - 0.03)]]

# ================================================================ Innenseite der Wände
def innen(a, loch=None, tuer=False, holz=True, vorhang='tuch_r'):
    y = WD; wand(a, 'putz_i', loch=loch, innen=True)
    frei = (lambda x: abs(x) < 0.80) if tuer else (lambda x: False)
    if holz:   # Vertäfelung bis zur Fensterbank
        n = tauQ(10, 5)
        for i in range(n):
            x = -1 + 2 * (i + 0.5) / n
            if not frei(x): Q_(a, x, y + 0.004, 0.10, 2 / n - 0.008, 0.016, 0.76, 'hell', fase=0.004)
        for s in ((-1, 1),) if not tuer else ((-1, -0.80), (0.80, 1)): m, b = (s[0] + s[1]) / 2, s[1] - s[0]; Q_(a, m, y + 0.010, 0.02, b, 0.030, 0.11, 'fach_q', fase=0.006); Q_(a, m, y + 0.012, 0.85, b, 0.036, 0.06, 'fach_q', fase=0.010)
    Q_(a, -1, y + 0.012, 0.0, 0.17, 0.050, 3.05, 'fach', fase=0.012); Q_(a, 0, y + 0.010, 2.60, 2.0, 0.045, 0.14, 'fach_q', fase=0.012)
    if loch and not tuer:   # Rahmen, Sprossen, Bank, Vorhang; die Scheiben mit Aussicht setzt das Spiel davor
        x0, z0, x1, z1 = -FB, FZ0, FB, FZ1; [Q_(a, s * (FB - 0.005), y + 0.018, z0 - 0.02, 0.115, 0.056, z1 - z0 + 0.04, 'hell', fase=0.010) for s in (-1, 1)]; Q_(a, 0, y + 0.016, z0 - 0.01, 0.80, 0.050, 0.075, 'hell_q', fase=0.010); Q_(a, 0, y + 0.020, z1 - 0.03, 1.06, 0.062, 0.10, 'hell_q', fase=0.012); Q_(a, 0, y + 0.050, z0 - 0.055, 1.12, 0.130, 0.055, 'hell_q', fase=0.014)
        Q_(a, 0, y + 0.024, z0, 0.045, 0.030, z1 - z0, 'hell', fase=0.006); Q_(a, 0, y + 0.024, 1.70, 0.80, 0.028, 0.045, 'hell_q', fase=0.006)
        if vorhang:
            a.rohr([(-0.66, y + 0.085, 2.30), (0.66, y + 0.085, 2.30)], 0.012, 'eisen', 7)
            for s in (-1, 1): a.dreh([(0, -0.03), (0.022, -0.015), (0.022, 0.01), (0, 0.03)], 'gold', 10, T(s * 0.68, y + 0.085, 2.30, 0, 0, pi / 2)); stoffbahn(a, s * 0.56, y + 0.085, 1.02, 2.29, 0.24, vorhang, s)
def stoffbahn(a, x, y, z0, z1, br, mat, s=1, raff=0.55):   # Vorhangschal, auf Fensterhöhe zusammengebunden
    nu, nv = tauQ((24, 14), (8, 5)); b = bmesh.new(); X = []
    for j in range(nv + 1):
        v = j / nv; z = z1 + (z0 - z1) * v; e = 1 - raff * math.exp(-((v - 0.62) / 0.16) ** 2); X.append([b.verts.new((x + (u / nu - 0.5) * br * e + s * 0.05 * (1 - e), y + 0.020 * math.sin(u / nu * tau * 3.5) * (0.35 + 0.65 * v) * e, z)) for u in range(nu + 1)])
    for j in range(nv):
        for u in range(nu): b.faces.new((X[j][u], X[j + 1][u], X[j + 1][u + 1], X[j][u + 1]))
    gitter(b, X); a.nimm(b, mat, None); a.rohr([(x + s * 0.05 * raff - 0.07, y, z1 + (z0 - z1) * 0.62), (x + s * 0.05 * raff, y - 0.02, z1 + (z0 - z1) * 0.63), (x + s * 0.05 * raff + 0.07, y, z1 + (z0 - z1) * 0.62)], 0.012, 'gold', 6)

# ================================================================ Fenster außen
def gitterstaebe(a, x0, z0, x1, z1, y, t=0.155):   # Bleiruten: Rauten im Feld
    if Q: return
    for s in (-1, 1):
        k = -20
        while k < 20:   # Gerade x + s·z = k·t + Mitte
            c = k * t; P = []; k += 1
            for x in (x0, x1):
                z = (c - (x - x0)) * s + (z0 if s > 0 else z1)
                if z0 - 1e-6 <= z <= z1 + 1e-6: P.append((x, z))
            for z in (z0, z1):
                x = x0 + c - s * (z - (z0 if s > 0 else z1))
                if x0 + 1e-6 < x < x1 - 1e-6: P.append((x, z))
            if len(P) > 1 and math.dist(P[0], P[1]) > 0.03: a.leiste([P[0], P[1]], [(-0.0045, y), (-0.0045, y - 0.007), (0.0045, y - 0.007), (0.0045, y)], 'blei', glatt=False, deckel=False)
def scheiben(a, x0, z0, x1, z1, y, mat='glas', kreuz=True, holz='hell'):
    a.tafel(x1 - x0, z1 - z0, mat, T((x0 + x1) / 2, y, z0), teil=1); xm, zm = (x0 + x1) / 2, z0 + (z1 - z0) * 0.58
    for A in ((x0, z0, xm, zm), (xm, z0, x1, zm), (x0, zm, xm, z1), (xm, zm, x1, z1)) if kreuz else ((x0, z0, x1, z1),): gitterstaebe(a, *A, y - 0.001)
    if kreuz: B_(a, xm, z0, xm, z1, 0.050, y - 0.045, y, holz, f=0.012); B_(a, x0, zm, x1, zm, 0.050, y - 0.040, y, holz + '_q' if holz == 'hell' else holz, f=0.012)
HERZ = [(0.0, -0.075)] + [(0.068 * math.sin(t) ** 3 * 1.0, 0.016 + 0.0045 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in (pi - pi * i / 10 for i in range(1, 20))][:19]
MOND = [(0.055 * math.cos(w), 0.055 * math.sin(w)) for w in (0.9 + 4.48 * i / 14 for i in range(15))] + [(0.026 + 0.045 * math.cos(w), 0.0 + 0.045 * math.sin(w)) for w in (5.03 - 3.78 * i / 12 for i in range(1, 12))]
def laden(a, x, y, z, br, h, mat, s, form=HERZ, auf=0.20):
    """Fensterladen, Angel bei x; s = Seite (-1 links, 1 rechts); steht um den Winkel auf vor der Wand"""
    a.lage = T(x, y, z, -s * auf); n = tauQ(4, 2); w = br / n; z1 = 0.06 if h > 0.8 else 0.03
    for i in range(n): Q_(a, s * (w * (i + 0.5)), 0, 0, w - 0.006, 0.030, h - (0.012 if i % 2 else 0), mat, fase=0.006)
    for q in (0.17, 0.80): Q_(a, s * br / 2, -0.023, h * q - 0.035, br - 0.03, 0.022, 0.07, mat, fase=0.007)
    if PC:
        a.leiste([(s * 0.04, h * 0.17 + 0.03), (s * (br - 0.04), h * 0.80 - 0.03)], [(-0.032, -0.012), (-0.032, -0.030), (0.032, -0.030), (0.032, -0.012)], mat, glatt=False)
        for q in (0.17, 0.80):
            a.leiste([(s * -0.02, h * q), (s * br * 0.72, h * q)], [(-0.013, -0.030), (-0.013, -0.039), (0.013, -0.039), (0.013, -0.030)], 'eisen', glatt=False); a.dreh([(0.017, -0.04), (0.017, 0.04)], 'eisen', 8, T(0, -0.026, h * q)); a.dreh([(0, -0.012), (0.026, -0.004), (0.026, 0.004), (0, 0.012)], 'eisen', 10, T(s * br * 0.74, -0.034, h * q, 0, pi / 2)); [niete(a, s * br * k, -0.039, h * q, 0.008) for k in (0.2, 0.45)]
    F = form if form is not HERZ else HERZ; a.platte([(s * br / 2 + x_, z_) for x_, z_ in (F if PC else F[::2])], 0.0, 0.004, 'dunkel', T(0, -0.0165, h * 0.50, 0, pi / 2), fase=0); a.lage = M.Identity(4)
def kasten(a, z, mat, arten, br=1.06, y=-0.08, n=20, saat=0):   # Blumenkasten auf zwei Knaggen
    t, h = 0.23, 0.20; Q_(a, 0, y - t + 0.012, z, br, 0.026, h, mat, fase=0.008); [Q_(a, s * (br / 2 - 0.013), y - t / 2, z, 0.026, t, h, mat, fase=0.008) for s in (-1, 1)]; Q_(a, 0, y - t / 2, z, br, t, 0.025, mat, fase=0); a.tafel(br - 0.05, t - 0.03, 'erde', T(0, y - 0.004, z + h - 0.035) @ M.Rotation(-pi / 2, 4, 'X') @ T(0, 0, -t + 0.03) @ M.Rotation(0, 4, 'X')) if False else a.quader((br - 0.05, t - 0.03, 0.02), 'erde', T(0, y - t / 2, z + h - 0.055), fase=0)
    Q_(a, 0, y - t + 0.002, z + h - 0.035, br + 0.03, 0.034, 0.035, 'hell_q', fase=0.010); PC and Q_(a, 0, y - t + 0.004, z + 0.012, br + 0.02, 0.030, 0.026, 'hell_q', fase=0.008)
    for s in (-1, 1): a.leiste([(0, 0), (0.17, 0.20)], [(-0.03, -0.03), (-0.03, 0.03), (0.03, 0.03), (0.03, -0.03)], 'fach', lage=T(s * 0.34, y, z - 0.20, -pi / 2), glatt=False); Q_(a, s * 0.34, y - 0.018, z - 0.24, 0.07, 0.036, 0.24, 'fach', fase=0.008)
    blumen(a, -br / 2 + 0.05, br / 2 - 0.05, y - t * 0.45, z + h - 0.02, n, arten)
def fenster(a, farbe=None, box=None, arten=('bl_r', 'bl_p', 'bl_w'), form=HERZ, holz='hell', haube=True, y=0.0, auf=0.20):
    y0 = y - 0.115; laibung(a, [(-FB, FZ0), (-FB, FZ1), (FB, FZ1), (FB, FZ0), (-FB, FZ0)], y - 0.10, y + 0.02, holz); scheiben(a, -FB + 0.02, FZ0 + 0.02, FB - 0.02, FZ1 - 0.02, y - 0.030, holz=holz)
    for s in (-1, 1): B_(a, s * (FB + 0.03), FZ0 - 0.04, s * (FB + 0.03), FZ1 + 0.03, 0.095, y0, y + 0.02, holz)
    B_(a, -FB - 0.12, FZ1 + 0.055, FB + 0.12, FZ1 + 0.055, 0.115, y0 - 0.02, y + 0.02, holz + '_q' if holz == 'hell' else holz); a.quader((2 * FB + 0.30, 0.215, 0.07), holz + '_q' if holz == 'hell' else holz, T(0, y - 0.075, FZ0 - 0.10), fase=0.016)
    if haube:   # geschnitzte Verdachung mit Sonne
        a.leiste([(-FB - 0.17, FZ1 + 0.115), (0, FZ1 + 0.235), (FB + 0.17, FZ1 + 0.115)], RU([(0.0, y - 0.02), (0.0, y0 - 0.03), (0.022, y0 - 0.06), (0.045, y0 - 0.06), (0.055, y - 0.02)]), 'fach_q'); P = [(-FB - 0.13, FZ1 + 0.11), (FB + 0.13, FZ1 + 0.11), (0, FZ1 + 0.235)]; a.platte(P, 0, 0.055, 'hell_q', T(0, y - 0.01, 0, 0, pi / 2), fase=0)
        if PC: a.dreh([(0.036, 0), (0.030, 0.012), (0, 0.018)], 'gold', 14, T(0, y - 0.063, FZ1 + 0.155, 0, pi / 2)); [a.rohr([(0.042 * math.cos(w), y - 0.066, FZ1 + 0.155 + 0.042 * math.sin(w)), (0.075 * math.cos(w), y - 0.066, FZ1 + 0.155 + 0.075 * math.sin(w))], [0.007, 0.003], 'gold', 5) for w in (pi * (i + 0.5) / 7 for i in range(7))]
    if farbe: [laden(a, s * (FB + 0.085), y - 0.085, FZ0 - 0.02, 0.355, FZ1 - FZ0 + 0.05, farbe, s, form, auf) for s in (-1, 1)]
    if box: kasten(a, FZ0 - 0.32, farbe or 'laden_o', arten, y=y - 0.10)

# ================================================================ Fachwerk
def fachwand(a, art, fuellung='putz', farbe=None, box=False, arten=('bl_r', 'bl_p', 'bl_w'), form=HERZ, vorhang='tuch_r'):
    tuer = art == 'tuer'; fen = art == 'fenster'; ST = -0.075
    TP = [(-0.62, 0.0), (-0.62, 2.06), (-0.52, 2.18), (-0.30, 2.28), (0, 2.32), (0.30, 2.28), (0.52, 2.18), (0.62, 2.06), (0.62, 0.0)]
    loch = TP if tuer else (-FB, FZ0, FB, FZ1) if fen else None; wand(a, fuellung, loch=loch); innen(a, loch, tuer, vorhang=vorhang)
    if fen: a.tafel(2 * FB, FZ1 - FZ0, 'dunkel', T(0, WD - 0.006, FZ0, pi))
    for x0, x1 in (((-1, 1),) if not tuer else ((-1, -0.80), (0.80, 1))): steine(a, x0, x1, 0.0, 0.50, tief=0.20, vor=0.10, unten=0.25, lage=(0.20, 0.28)); B_(a, x0, 0.575, x1, 0.575, 0.17, -0.115, 0.03, 'fach_q')
    B_(a, -1, 0.64, -1, 2.98, 0.19, ST - 0.01); B_(a, -1, 2.62, 1, 2.62, 0.14, ST); a.quader((2.0, 0.14, 0.21), 'fach_z', T(0, -0.035, 2.92), fase=0.014, grav=dict(b=2.0, h=0.145, z=0.032))
    [pflock(a, -1 + u, z_, ST - 0.010) for u, z_ in ((-0.03, 2.64), (0.03, 2.59), (0.03, 0.72), (-0.03, 0.80))]
    if tuer:
        a.leiste(TP, RU([(0.0, WD + 0.06), (0.0, -0.105), (0.018, -0.130), (0.050, -0.130), (0.062, -0.150), (0.135, -0.150), (0.150, -0.130), (0.185, -0.125), (0.185, WD + 0.06)]), 'fach')
        for s in (-1, 1):   # Rosetten und Kapitelle am Türstock
            a.quader((0.20, 0.05, 0.20), 'fach_r', T(s * 0.715, -0.145, 1.92), fase=0.012, grav=dict(b=0.165, h=0.165, z=0.018)); a.quader((0.20, 0.05, 0.20), 'fach_r', T(s * 0.715, -0.145, 1.02), fase=0.012, grav=dict(b=0.165, h=0.165, z=0.018)); a.quader((0.24, 0.10, 0.30), 'hau', T(s * 0.715, -0.12, -0.06), fase=0.025, rau=0.006); B_(a, s * 0.96, 0.66, s * 0.96, 2.55, 0.08, -0.05)
        a.quader((0.34, 0.06, 0.26), 'fach_f', T(0, -0.150, 2.36), fase=0.016, grav=dict(b=0.30, h=0.20, z=0.03))
        a.quader((1.50, 0.56, 0.12), 'hau', T(0, -0.06, -0.075), fase=0.03, rau=0.006, teil=tauQ(1, 0)); a.quader((1.78, 0.46, 0.12), 'hau', T(0.02, -0.42, -0.19), fase=0.035, rau=0.008, teil=tauQ(1, 0))
    elif fen:
        fenster(a, farbe, box, arten, form); [B_(a, s * 0.80, 0.66, s * 0.80, 1.0, 0.11, ST) for s in (-1, 1)] if not box else None; B_(a, -0.905, 2.36, -0.64, 2.56, 0.10, ST + 0.01, bogen=0.02); B_(a, 0.905, 2.36, 0.64, 2.56, 0.10, ST + 0.01, bogen=-0.02)
    elif art == 'kreuz':
        B_(a, -0.90, 0.70, 0.90, 2.54, 0.14, ST, bogen=0.10, n=8); B_(a, -0.90, 2.54, 0.90, 0.70, 0.14, ST + 0.012, bogen=0.10, n=8); a.quader((0.27, 0.05, 0.27), 'fach_r', T(0, ST - 0.004, 1.62) @ M.Rotation(pi / 4, 4, 'Y') @ T(0, 0, -0.135), fase=0.014, grav=dict(b=0.225, h=0.225, z=0.022)); [pflock(a, x, z, ST - 0.002) for x, z in ((-0.8, 0.80), (0.8, 0.80), (-0.8, 2.44), (0.8, 2.44))]
    elif art == 'mann':
        B_(a, 0, 0.66, 0, 2.56, 0.16, ST); B_(a, -0.905, 1.60, 0.905, 1.60, 0.13, ST + 0.008); [(B_(a, s * 0.86, 0.68, s * 0.06, 1.50, 0.13, ST + 0.012, bogen=-s * 0.13, n=8), B_(a, s * 0.10, 1.70, s * 0.84, 2.54, 0.12, ST + 0.012, bogen=s * 0.10, n=8)) for s in (-1, 1)]; a.quader((0.24, 0.05, 0.24), 'fach_r', T(0, ST - 0.006, 1.48), fase=0.014, grav=dict(b=0.20, h=0.20, z=0.02)); [pflock(a, x, z, ST - 0.002) for x, z in ((-0.03, 0.74), (0.03, 2.48), (-0.7, 1.6), (0.7, 1.6))]
    elif art == 'raute':
        B_(a, -0.905, 1.52, 0.905, 1.52, 0.13, ST); B_(a, 0, 1.58, 0, 2.56, 0.13, ST + 0.006)
        for x in (-0.46, 0.46): [B_(a, x + s * 0.40, 1.06, x, 1.06 + t * 0.40, 0.095, ST + 0.012) for s in (-1, 1) for t in (-1, 1)]
        B_(a, 0, 0.66, 0, 1.46, 0.12, ST + 0.004); k = 0   # abgeplatzter Putz: Ziegel schauen hervor
        for j in range(8):
            z = 1.80 + j * 0.080
            for i in range(-2, 6):
                x = 0.14 + i * 0.215 + (j % 2) * 0.105; r_ = ((x - 0.52) / 0.36) ** 2 + ((z - 2.08) / 0.28) ** 2
                if r_ < 1 + a.r.uniform(-0.25, 0.1) and x > 0.08 and x < 0.88: Q_(a, x, 0.006, z, 0.200, 0.05, 0.068, 'backstein', fase=0.010)
        efeu(a, -0.72, 0.12, tauQ(2.7, 2.4)); efeu(a, -0.30, 0.10, 1.4)
def efeu(a, x, z0, l, **k): a.ranke((x, 0, z0), tauQ(0.115, 0.19), 'efeu', l, **{'dicht': tauQ(26, 9), 'breit': 0.17, 'zweige': 3, **k})
def fachmodul(n, art, saat, **k): fein.stufe(1.0, 0.34); a = ANFANG(n, saat, winkel=36, blenden=wandblenden(), weit=1.5); fachwand(a, art, **k); return a

fachmodul('F_Tuer', 'tuer', 3)
fachmodul('F_Fenster_T', 'fenster', 5, farbe='laden_t', box=True); fachmodul('F_Fenster_R', 'fenster', 6, farbe='laden_r', box=True, arten=('bl_g', 'bl_w', 'bl_l'), form=MOND, vorhang='tuch_t')
fachmodul('F_Seite_T', 'fenster', 7, farbe='laden_t'); fachmodul('F_Seite_R', 'fenster', 8, farbe='laden_r', form=MOND, vorhang='tuch_t')
fachmodul('F_Kreuz', 'kreuz', 9); fachmodul('F_Mann', 'mann', 10); fachmodul('F_Raute', 'raute', 11)
# Hof: Gefache mit Backstein, grüne Läden, Mais und Gerät an der Wand
fachmodul('K_Tuer', 'tuer', 13, fuellung='klinker'); fachmodul('K_Fenster', 'fenster', 14, fuellung='klinker', farbe='laden_g', box=True, arten=('bl_g', 'bl_r', 'bl_g'), vorhang='tuch_w'); fachmodul('K_Seite', 'fenster', 15, fuellung='klinker', farbe='laden_g', vorhang='tuch_w'); a = fachmodul('K_Mann', 'mann', 16, fuellung='klinker')
a = fachmodul('K_Kreuz', 'leer', 17, fuellung='klinker'); ST = -0.075; [B_(a, x, 0.66, x, 2.56, 0.13, ST) for x in (-0.33, 0.33)]; B_(a, -0.905, 1.62, 0.905, 1.62, 0.13, ST + 0.008); B_(a, -0.86, 0.68, -0.38, 1.54, 0.11, ST + 0.012, bogen=0.06); B_(a, 0.86, 0.68, 0.38, 1.54, 0.11, ST + 0.012, bogen=-0.06)
for i in range(4):   # Fischgrät im mittleren Gefach
    for j in range(9 if PC else 0): a.quader((0.176, 0.05, 0.057), 'backstein', T(-0.20 + i * 0.133, -0.002, 0.75 + j * 0.094 + (i % 2) * 0.0) @ M.Rotation((1 if i % 2 else -1) * pi / 4, 4, 'Y') @ T(0, 0, -0.028), fase=0.008)
for x, n_ in ((-0.66, 5), (0.66, 4)):   # Maiskolben an der Schnur
    a.rohr([(x, -0.10, 2.52), (x, -0.105, 1.80)], 0.007, 'seil', 5)
    for i in range(tauQ(n_ * 2, n_)): w = 2.4 * i; a.dreh([(0.0, -0.15), (0.020, -0.13), (0.028, -0.06), (0.026, 0.0), (0.012, 0.03)], 'bl_g', 9, T(x + 0.034 * math.cos(w), -0.110 - 0.022 * abs(math.sin(w)), 2.42 - 0.62 * i / tauQ(n_ * 2, n_), 0, 0.12 * math.sin(w), 0.3 * math.cos(w)), kante=(lambda t: 1 + 0.10 * math.cos(9 * t)) if PC else None); PC and a.laub([(V((x + 0.03 * math.cos(w), -0.11, 2.44 - 0.62 * i / (n_ * 2))), V((math.cos(w), -1, 0.4)))], 0.09, 'blatt', 1, 0.004)

# ================================================================ Ecken und Gebälk
def ecke(n, art, saat):
    fein.stufe(1.0, 0.34); a = ANFANG(n, saat)
    if art == 'fach':
        for z, h, d in ((-0.25, 0.50, 0.29), (0.25, 0.30, 0.26)): a.quader((d, d, h), 'hau', T(d / 2 - 0.13, 0.13 - d / 2, z), fase=0.035, rau=0.008, teil=tauQ(1, 0))
        a.quader((0.27, 0.27, 2.50), 'fach', T(-0.035, 0.035, 0.52), fase=0.030)
        for rz in (0, pi / 2):   # Knaggen unter Traufe und Ortgang, Rosetten
            a.lage = T(0, 0, 0, rz); s = 1; ym = -0.10; a.quader((0.19, 0.03, 0.19), 'fach_r', T(-0.035 if rz == 0 else 0.035, -0.105, 1.66), fase=0.010, grav=dict(b=0.16, h=0.16, z=0.015)); a.leiste([(0.0, 2.02), (0.06, 2.10), (0.12, 2.34), (0.30, 2.62), (0.44, 2.80)], RU([(-0.075, -0.05), (-0.075, 0.05), (0.075, 0.05), (0.075, -0.05)]), 'hell', lage=T(-0.035 if rz == 0 else 0.035, -0.09, 0, -pi / 2), glatt=False); a.dreh([(0, -0.055), (0.06, -0.05), (0.06, 0.05), (0, 0.055)], 'fach', 14, T(-0.035 if rz == 0 else 0.035, -0.12, 2.06, 0, 0, pi / 2)); a.lage = M.Identity(4)
        Q_(a, -0.09, WD + 0.0, 0, 0.0001, 0.0001, 0.01, 'dunkel') if False else None
    elif art == 'stein':
        z = -0.25; k = 0
        while z < 3.0: h = a.r.uniform(0.26, 0.36); h = min(h, 3.08 - z); l, t = (0.52, 0.205) if k % 2 else (0.205, 0.52); a.quader((l, t, h - 0.012), 'hau', T(0.085 - l / 2, -0.085 + t / 2, z), fase=0.032, rau=0.010, teil=tauQ(1, 0)); z += h; k += 1
    else:   # Blockhaus: überkreuzte Balkenköpfe
        for i in range(12):
            z = 0.13 + 0.26 * i; l = 0.26 + a.r.uniform(-0.04, 0.05); r_ = 0.128 + a.r.uniform(-0.006, 0.008)
            stamm(a, (-0.16, 0.07, z), (l, 0.07, z + a.r.uniform(-0.01, 0.01)), r_, enden=(0, 1)); stamm(a, (-0.07, 0.16, z), (-0.07, -l, z), r_, enden=(0, 1))
        a.quader((0.50, 0.50, 0.40), 'stein', T(0.0, 0.0, -0.32), fase=0.06, rau=0.03, teil=tauQ(2, 0))
    return a
def stamm(a, p, q, r, enden=(1, 1), mat='stamm', n=None):   # Rundholz mit Hirnholz an den Enden
    p, q = V(p), V(q); d = (q - p).normalized(); n = n or tauQ(14, 7); k = tauQ(5, 1); R = [r * (1 + 0.035 * a.r.uniform(-1, 1)) for _ in range(k + 1)]; a.rohr([p.lerp(q, i / k) + V((0, 0, 0.006 * a.r.uniform(-1, 1) if 0 < i < k else 0)) for i in range(k + 1)], R, mat, n, spitz=False)
    for e, c, v, rr in ((enden[0], p, -d, R[0]), (enden[1], q, d, R[-1])):
        if e: L = M.Translation(c) @ v.to_track_quat('-Y', 'Z').to_matrix().to_4x4(); a.scheibe([(rr * 0.99 * math.cos(tau * i / n), rr * 0.99 * math.sin(tau * i / n)) for i in range(n)], -0.004, 'hirn', L)
ecke('F_Ecke', 'fach', 21); ecke('S_Ecke', 'stein', 22); ecke('B_Ecke', 'block', 23)

# ================================================================ Bruchstein
def bogenloch(w, z0, zk, zs, n=None): n = n or tauQ(10, 5); return [(-w, z0)] + [(-w * math.cos(pi * i / n), zk + (zs - zk) * math.sin(pi * i / n)) for i in range(n + 1)] + [(w, z0)]
def keile(a, P, br, y0, y1, mat='hau', n=9, fuge=0.012, schluss=0.05):   # Keilsteine um einen Bogen P (Mittelstück), P von links nach rechts
    L = [0.0]; [L.append(L[-1] + math.dist(p, q)) for p, q in zip(P, P[1:])]; f = lambda s: next((P[i][0] + (P[i + 1][0] - P[i][0]) * (s - L[i]) / (L[i + 1] - L[i]), P[i][1] + (P[i + 1][1] - P[i][1]) * (s - L[i]) / (L[i + 1] - L[i])) for i in range(len(P) - 1) if s <= L[i + 1] + 1e-9)
    for i in range(n):
        s0, s1 = L[-1] * i / n, L[-1] * (i + 1) / n; p, q = f(s0), f(min(s1, L[-1])); d = V((q[0] - p[0], q[1] - p[1])).normalized(); nn = V((-d.y, d.x)); c = i == n // 2; b_ = br + (schluss if c else a.r.uniform(-0.02, 0.02)); f2 = fuge / 2; A = [V(p) + d * f2, V(q) - d * f2, V(q) + nn * b_ - d * (f2 - 0.0) + d * 0.02, V(p) + nn * b_ + d * f2 - d * 0.02]; a.platte([tuple(v) for v in A], -y1, -y0 + (0.02 if c else a.r.uniform(-0.008, 0.008)), mat, T(0, 0, 0, 0, pi / 2), fase=0.02, rau=0.006)
def steinwand(a, art, vorhang='tuch_t', saat=1, ruine=False):
    tuer, fen = art == 'tuer', art == 'fenster'; o = V((saat * 7.3, 0, 0)); TP = bogenloch(0.62, 0.0, 1.98, 2.36); FP = bogenloch(FB, FZ0, 1.86, FZ1 + 0.04); loch = TP if tuer else FP if fen else None; wand(a, 'putz_s', loch=loch)
    if not ruine: innen(a, TP if tuer else (-FB, FZ0, FB, FZ1) if fen else None, tuer, vorhang=vorhang)
    def zu(x, z, w, h):   # hier kein Stein: Öffnung samt Keilsteinen, und oben löst sich das Mauerwerk im Putz auf
        if tuer and abs(x) - w < 0.86 and z - h < 2.58: return True
        if fen and abs(x) - w < FB + 0.17 and FZ0 - 0.16 < z + h and z - h < FZ1 + 0.24: return True
        return z > 0.9 and noise.noise(V((x * 0.9, z * 0.75, 0)) + o) + 0.10 * (z - 1.7) > 0.10
    steine(a, -1, 1, 0, 2.86, tief=0.135, vor=0.045, unten=0.25, loch=zu, lage=(0.17, 0.27), breite=(0.22, 0.48)); a.quader((2.0, 0.15, 0.21), 'fach_z', T(0, -0.03, 2.92), fase=0.014, grav=dict(b=2.0, h=0.145, z=0.032))
    if ruine:   # Ruine: innen Bruchstein, der durch den Putzrest kommt, statt Vertäfelung und Balken
        wand(a, 'putz_s', loch=loch, innen=True); a.lage = T(0, WD, 0, pi); steine(a, -1, 1, 0, 3.10, tief=0.10, vor=0.04, lage=(0.19, 0.29), breite=(0.24, 0.50), loch=lambda x, z, w, h: (tuer and abs(x) - w < 0.72 and z - h < 2.46) or (z > 0.75 and noise.noise(V((x * 0.8, z * 0.7, 3.0)) + o) > 0.16)); a.lage = M.Identity(4)
    if tuer:
        laibung(a, TP, -0.02, WD, 'hau'); keile(a, TP[1:-1], 0.22, -0.13, 0.03, n=9)
        for s in (-1, 1):
            z = -0.05
            for i, h in enumerate((0.42, 0.34, 0.40, 0.36, 0.40)): w = 0.26 if i % 2 else 0.20; a.quader((w, 0.20, h - 0.012), 'hau', T(s * (0.62 + w / 2), -0.03, z), fase=0.026, rau=0.007, teil=tauQ(1, 0)); z += h + 0.022
        a.leiste(TP, [(0.0, WD + 0.04), (0.0, WD - 0.04), (0.07, WD - 0.04), (0.07, WD + 0.04)], 'hell', glatt=False); a.quader((1.50, 0.56, 0.12), 'hau', T(0, -0.06, -0.075), fase=0.03, rau=0.006, teil=tauQ(1, 0)); a.fels((1.7, 0.70, 0.30), 'stein', T(0.05, -0.46, -0.24), rau=0.08, fein=tauQ(3, 1), schnitte=2)
        a.platte([(x * 1.5, z * 1.5) for x, z in MOND], 0, 0.02, 'gold', T(0, -0.150, 2.475, 0, pi / 2), fase=0.004)
    elif fen:
        a.tafel(2 * FB, FZ1 - FZ0, 'dunkel', T(0, WD - 0.006, FZ0, pi)); laibung(a, FP, -0.05, 0.05, 'hau'); keile(a, FP[1:-1], 0.17, -0.10, 0.03, n=7); [a.quader((0.17 if i % 2 else 0.22, 0.17, 0.255), 'hau', T(s * (FB + (0.085 if i % 2 else 0.11)), -0.015, FZ0 + 0.0 + i * 0.262), fase=0.022, rau=0.006, teil=tauQ(1, 0)) for s in (-1, 1) for i in range(3)]; a.quader((1.36, 0.28, 0.13), 'hau', T(0, -0.04, FZ0 - 0.14), fase=0.025, rau=0.006)
        b = [(x * 0.97, z) for x, z in FP]; a.scheibe(b, 0.02, 'glas'); n0 = tauQ(1, 0); xx = lambda z: FB if z <= 1.86 else FB * math.sqrt(max(0, 1 - ((z - 1.86) / (FZ1 + 0.04 - 1.86)) ** 2)); gitterstaebe(a, -FB, FZ0, 0, 1.72, 0.019); gitterstaebe(a, 0, FZ0, FB, 1.72, 0.019)
        a.leiste(FP, [(-0.055, 0.03), (-0.055, -0.02), (0.0, -0.02), (0.0, 0.03)], 'hell', glatt=False); B_(a, 0, FZ0, 0, FZ1 + 0.03, 0.05, -0.025, 0.02, 'hell'); B_(a, -FB, 1.72, FB, 1.72, 0.05, -0.022, 0.02, 'hell_q'); [a.rohr([(0, 0.0, 1.72), (s * 0.19, 0.0, 1.93), (s * 0.30, 0.0, 2.06)], 0.014, 'hell', 5) for s in (-1, 1)]
        kasten(a, FZ0 - 0.36, 'laden_o', ('bl_l', 'bl_w', 'bl_p'), br=1.0, y=-0.12)
    else:
        efeu(a, a.r.uniform(-0.5, 0.5), 0.1, tauQ(3.0, 2.6), kurven=0.7); saat % 2 and efeu(a, -0.7, 0.1, 1.8)
        if saat % 2:   # Kräuterbündel und kleines Bord
            Q_(a, 0.42, -0.13, 1.44, 0.72, 0.20, 0.035, 'hell_q', fase=0.008); [a.leiste([(0, 0), (0.13, 0.15)], [(-0.02, -0.02), (-0.02, 0.02), (0.02, 0.02), (0.02, -0.02)], 'fach', lage=T(0.42 + s * 0.26, -0.04, 1.29, -pi / 2), glatt=False) for s in (-1, 1)]
            for i, (x, r_) in enumerate(((0.18, 0.055), (0.40, 0.068), (0.64, 0.05))): a.dreh([(0, 0), (r_ * 0.7, 0), (r_, r_ * 1.5), (r_ * 1.12, r_ * 1.55), (r_ * 1.12, r_ * 1.8), (r_ * 0.9, r_ * 1.8), (r_ * 0.85, r_ * 1.5), (0, r_ * 1.5)], 'backstein', 14, T(x, -0.13, 1.475)); a.laub([(V((x + a.r.uniform(-0.05, 0.05), -0.13 + a.r.uniform(-0.05, 0.03), 1.475 + r_ * 1.8 + a.r.uniform(0, 0.10))), V((a.r.uniform(-1, 1), -1, 0.8))) for _ in range(tauQ(14, 5))], tauQ(0.07, 0.11), 'blatt', 1, 0.01); [bluete(a, (x + a.r.uniform(-0.06, 0.06), -0.16 + a.r.uniform(-0.03, 0.03), 1.50 + r_ * 1.8 + a.r.uniform(0, 0.10)), (0, -1, 0.5), 0.035, ('bl_l', 'bl_w', 'bl_g')[i]) for _ in range(tauQ(5, 2))]
def steinmodul(n, art, saat, **k): fein.stufe(1.0, 0.34); a = ANFANG(n, saat, blenden=wandblenden(), weit=1.5); steinwand(a, art, saat=saat, **k); return a
steinmodul('S_Tuer', 'tuer', 31); steinmodul('S_Fenster', 'fenster', 32); steinmodul('S_Feld_1', 'feld', 33); steinmodul('S_Feld_2', 'feld', 34); steinmodul('S_Ruine_1', 'feld', 36, ruine=True); steinmodul('S_Ruine_2', 'feld', 38, ruine=True); steinmodul('S_Ruine_Tuer', 'tuer', 39, ruine=True)

# ================================================================ Blockhaus
def blockwand(a, art, vorhang='tuch_r'):
    tuer, fen = art == 'tuer', art == 'fenster'; w = 0.74 if tuer else FB + 0.09; z0, z1 = (0, 2.36) if tuer else (FZ0 - 0.06, FZ1 + 0.06); loch = [(-0.62, 0), (-0.62, 2.28), (0.62, 2.28), (0.62, 0)] if tuer else (-FB, FZ0, FB, FZ1) if fen else None
    wand(a, 'moos', y=0.035, loch=loch); wand(a, 'putz_s', innen=True, loch=loch)
    for i in range(12):
        z = 0.13 + 0.26 * i; r_ = 0.134 + a.r.uniform(-0.007, 0.007); S_ = [(-1.0, 1.0)]
        if (tuer or fen) and z + 0.10 > z0 and z - 0.10 < z1: S_ = [(-1.0, -w), (w, 1.0)]
        for p, q in S_: stamm(a, (p, 0.07, z), (q, 0.07, z), r_, enden=(0, 0))
    steine(a, -1, 1, -0.02, 0.10, tief=0.30, vor=0.13, unten=0.23, lage=(0.12, 0.13)) if not tuer else None
    if fen:
        laibung(a, [(-FB, FZ0), (-FB, FZ1), (FB, FZ1), (FB, FZ0), (-FB, FZ0)], -0.10, 0.02, 'hell'); scheiben(a, -FB + 0.01, FZ0 + 0.01, FB - 0.01, FZ1 - 0.01, -0.02); a.tafel(2 * FB, FZ1 - FZ0, 'dunkel', T(0, WD + 0.0, FZ0, pi))
        for y0, y1 in ((-0.135, 0.05), (0.09, 0.235)):
            [B_(a, s * (FB + 0.055), FZ0 - 0.10, s * (FB + 0.055), FZ1 + 0.10, 0.13, y0, y1, 'hell') for s in (-1, 1)] if y0 < 0 else [Q_(a, s * (FB + 0.05), 0.175, FZ0 - 0.06, 0.12, 0.13, FZ1 - FZ0 + 0.12, 'hell') for s in (-1, 1)]
        for z in (FZ0 - 0.07, FZ1 + 0.07): stamm(a, (-0.70, -0.06, z), (0.70, -0.06, z), 0.075); Q_(a, 0, 0.175, z - 0.06, 1.16, 0.14, 0.12, 'hell_q')
        Q_(a, 0, WD + 0.03, FZ0, 0.045, 0.030, FZ1 - FZ0, 'hell', fase=0.006); Q_(a, 0, WD + 0.03, 1.70, 0.80, 0.028, 0.045, 'hell_q', fase=0.006); [laden(a, s * (FB + 0.12), -0.12, FZ0 - 0.02, 0.36, FZ1 - FZ0 + 0.05, 'laden_o', s, HERZ, 0.16) for s in (-1, 1)]; kasten(a, FZ0 - 0.40, 'stamm', ('bl_r', 'bl_w', 'bl_g'), y=-0.10)
    if tuer:
        for s in (-1, 1): stamm(a, (s * 0.72, -0.06, -0.10), (s * 0.72, -0.06, 2.46), 0.105, enden=(0, 1)); Q_(a, s * 0.68, 0.10, 0, 0.13, 0.26, 2.32, 'hell')
        stamm(a, (-1.0, -0.075, 2.44), (1.0, -0.075, 2.44), 0.115); Q_(a, 0, 0.10, 2.28, 1.48, 0.26, 0.14, 'hell_q'); a.fels((1.7, 0.85, 0.34), 'stein', T(0.0, -0.36, -0.20), rau=0.06, fein=tauQ(3, 1), schnitte=2); a.quader((1.28, 0.34, 0.10), 'hell_q', T(0, 0.04, -0.06), fase=0.02)
        geweih(a, 0, -0.16, 2.72, 0.95)
def geweih(a, x, y, z, s):   # Hirschgeweih auf Schild
    a.platte([(0.10 * s * math.cos(w) * (1 if math.sin(w) > 0 else 0.8), 0.15 * s * math.sin(w)) for w in (tau * i / 12 for i in range(12))], 0, 0.035, 'fach', T(x, y + 0.03, z, 0, pi / 2), fase=0.010)
    a.dreh([(0, -0.05), (0.05, -0.035), (0.058, 0.0), (0.045, 0.05), (0, 0.075)], 'horn', 10, T(x, y - 0.02, z, 0, 0.3), streck=0.9)
    for q in (-1, 1):
        H = kurve([(x + q * 0.03 * s, y - 0.03, z + 0.05 * s), (x + q * 0.14 * s, y - 0.10, z + 0.12 * s), (x + q * 0.30 * s, y - 0.14, z + 0.24 * s), (x + q * 0.34 * s, y - 0.12, z + 0.42 * s), (x + q * 0.26 * s, y - 0.10, z + 0.56 * s)], 5); a.rohr(H, [0.024 * s, 0.021 * s, 0.017 * s, 0.012 * s, 0.005 * s], 'horn', 8)
        for t, dx, dz in ((0.22, 0.02, 0.17), (0.50, 0.14, 0.12), (0.72, 0.13, 0.14)): p = H[int(t * (len(H) - 1))]; a.rohr([p, p + V((q * dx * 0.5 * s, -0.05, dz * 0.6 * s)), p + V((q * dx * s, -0.05, dz * s))], [0.015 * s, 0.011 * s, 0.004 * s], 'horn', 6)
def blockmodul(n, art, saat): fein.stufe(1.0, 0.34); a = ANFANG(n, saat, blenden=wandblenden(), weit=1.5); blockwand(a, art); return a
blockmodul('B_Tuer', 'tuer', 41); blockmodul('B_Fenster', 'fenster', 42); blockmodul('B_Feld', 'feld', 43); a = blockmodul('B_Geraet', 'feld', 44)
for i, (x, n_) in enumerate(((-0.55, 0), (0.15, 1), (0.66, 2))):   # Schneeschuh, Säge, Seil an der Wand
    if n_ == 0:
        for q in (-0.11, 0.13): P = [(x + q + 0.10 * math.sin(t) * (1 if math.cos(t) > 0 else 0.55), -0.085 - 0.02, 1.62 + 0.36 * math.cos(t)) for t in (tau * k / 20 for k in range(21))]; a.rohr(P, 0.012, 'hell', 6, spitz=False); [a.rohr([(x + q - 0.085, -0.105, z), (x + q + 0.085, -0.105, z)], 0.006, 'seil', 4) for z in (1.44, 1.56, 1.68, 1.80)]; PC and [a.rohr([(x + q - 0.05 + 0.05 * k, -0.106, 1.40), (x + q - 0.05 + 0.05 * k, -0.106, 1.90)], 0.004, 'seil', 4) for k in range(3)]
    if n_ == 1: a.platte([(-0.30, 0), (0.30, 0.02), (0.31, 0.10), (-0.30, 0.13)], 0, 0.006, 'eisen', T(x, -0.075, 1.75, 0, pi / 2), fase=0); [a.dreh([(0.016, 0), (0.020, 0.06), (0.016, 0.13)], 'fach', 8, T(x + s * 0.31, -0.085, 1.74)) for s in (-1, 1)]
    if n_ == 2: [a.rohr([(x + (0.11 + 0.012 * k) * math.cos(t), -0.085 - 0.016 * k, 1.60 + (0.14 + 0.012 * k) * math.sin(t)) for t in (tau * j / 16 for j in range(17))], 0.013, 'seil', 6, spitz=False) for k in range(tauQ(3, 2))]; a.rohr([(x, -0.06, 1.77), (x, -0.16, 1.75), (x, -0.17, 1.79)], 0.012, 'eisen', 6)

# ================================================================ Dächer
class Dachform:   # geschweifte Dachlinie vom First (0, H) zur Traufe (W + UE, 2.98); s = Weg am Hang entlang
    UE = 0.62
    def __init__(d, W, H, ye=2.98):
        d.W, d.H, d.xe = W, H, W + d.UE; d.z = lambda x: H - (H - ye) * (1.45 * abs(x) / d.xe - 0.45 * (x / d.xe) ** 2); P = [(d.xe * i / 80, d.z(d.xe * i / 80)) for i in range(81)]; d.S = [0.0]; [d.S.append(d.S[-1] + math.dist(p, q)) for p, q in zip(P, P[1:])]; d.P, d.L = P, d.S[-1]
    def ort(d, s):   # Punkt, Richtung hangab, Normale (alles in Bausteinlage: Hang fällt nach -y)
        i = max(0, min(79, next((k for k in range(80) if d.S[k + 1] >= s), 79))); t = (s - d.S[i]) / (d.S[i + 1] - d.S[i]); (x0, z0), (x1, z1) = d.P[i], d.P[i + 1]; l = d.S[i + 1] - d.S[i]; dx, dz = (x1 - x0) / l, (z1 - z0) / l; return V((0, -(x0 + (x1 - x0) * t), z0 + (z1 - z0) * t)), V((0, -dx, dz)), V((0, dz, dx))
    def lage(d, s, u=0.0, n=0.0, auf=False):   # auf=True: rechte Hand (x, hangauf, Normale), sonst (x, hangab, Normale)
        p, D, N = d.ort(s); p = p + N * n + V((u, 0, 0)); D = -D if auf else D; return M(((1, D.x, N.x, p.x), (0, D.y, N.y, p.y), (0, D.z, N.z, p.z), (0, 0, 0, 1)))
class Ebene:   # ebenes Dachfeld: Ursprung oben, Richtung hangab
    def __init__(e, p, X, D): e.p, e.X, e.D = V(p), V(X).normalized(), V(D).normalized(); e.N = e.D.cross(e.X); e.N = e.N if e.N.z > 0 else -e.N
    def lage(e, s, u=0.0, n=0.0, auf=False): p = e.p + e.D * s + e.X * u + e.N * n; D = -e.D if auf else e.D; return M(((e.X.x, D.x, e.N.x, p.x), (e.X.y, D.y, e.N.y, p.y), (e.X.z, D.z, e.N.z, p.z), (0, 0, 0, 1)))
DA6, DA4 = Dachform(3.0, 7.0), Dachform(2.0, 6.1)
def bahn(a, d, s0, s1, n, x0, x1, n0, n1, mat, seiten='uoesv', zu=None):   # Kasten, der dem Hang folgt: u Unterseite, o Oberseite, e Enden, s Seite x0, v Seite x1
    b = bmesh.new(); R = []
    for i in range(n + 1): L = d.lage(s0 + (s1 - s0) * i / n); R.append([b.verts.new(L @ V((x, 0, h))) for x, h in ((x0, n0), (x1, n0), (x1, n1), (x0, n1))])
    for A, B in zip(R, R[1:]):
        for k, c in enumerate('uvos'):
            if c in seiten: b.faces.new((A[k], B[k], B[(k + 1) % 4], A[(k + 1) % 4]))
    if 'e' in seiten: b.faces.new(R[0]); b.faces.new(R[-1][::-1])
    a.nimm(b, mat, None, zu)
def stein_(a, L, w, l, h, hub, form, mat, zu=None):   # ein Ziegel: liegt oben (v = 0) auf, unten (v = l) um hub angehoben; form = Unterkante [(u/w, v/l), …] von links nach rechts
    b = bmesh.new(); o = [b.verts.new((-w / 2, 0, 0.002)), b.verts.new((w / 2, 0, 0.002))]; E = [b.verts.new((u * w, v * l, h + hub * v + (0.10 * w * (0.25 - u * u) if PC and form[0][1] > 0.7 else 0))) for u, v in form]; F = [b.verts.new((u * w * 0.985, v * l - 0.003, hub * v - 0.004)) for u, v in form]; b.faces.new([o[0], o[1]] + E[::-1])
    for i in range(len(form) - 1): b.faces.new((E[i], E[i + 1], F[i + 1], F[i]))
    if PC: b.faces.new((o[0], E[0], F[0])); b.faces.new((o[1], F[-1], E[-1]))
    a.nimm(b, mat, L, zu, glatt=False)
RUND = tauQ([(-0.5, 0.72), (-0.40, 0.88), (-0.18, 0.985), (0.18, 0.985), (0.40, 0.88), (0.5, 0.72)], [(-0.5, 0.78), (-0.22, 1.0), (0.22, 1.0), (0.5, 0.78)]); SPITZ = tauQ([(-0.5, 0.60), (-0.34, 0.82), (0, 1.0), (0.34, 0.82), (0.5, 0.60)], [(-0.5, 0.62), (0, 1.0), (0.5, 0.62)]); GERADE = [(-0.5, 0.985), (0.5, 1.0)]
ARTEN = dict(ziegel_r=(0.225, 0.215, RUND, 0.020), ziegel_g=(0.225, 0.215, RUND, 0.020), schuppe=(0.20, 0.200, SPITZ, 0.016), schindel=(0.31, 0.24, GERADE, 0.024))   # Reihenabstand, Breite, Unterkante, Dicke
def decke(a, d, L, bereich, mat, muster=None, s0=0.03, n0=0.0, fein_=1.0):
    """Ziegelreihen auf einem Hang d der Länge L; bereich(s) -> (u0, u1)"""
    st, w, form, h = ARTEN[mat]; k = tauQ(1.0, 1.75) * fein_; st, w = st * k, w * k; n = max(1, round((L - s0) / st)); st = (L - s0) / n
    for j in range(n - 1, -1, -1):
        s = s0 + j * st; l = min(st * 1.32, s - 0 + st); u0, u1 = bereich(s + st * 0.5); m = max(1, round((u1 - u0) / w)); b = (u1 - u0) / m; v = 0.5 * b if j % 2 else 0.0; x = u0
        if mat == 'schindel':
            while x < u1 - 0.02:
                w_ = min(a.r.uniform(0.13, 0.30) * k, u1 - x); w_ = u1 - x if u1 - x - w_ < 0.07 else w_; q = a.r.uniform(-0.03, 0.03); stein_(a, d.lage(s + st - l, x + w_ / 2, n0) @ M.Rotation(a.r.gauss(0, 0.012), 4, 'Z'), w_ - 0.008, l + q, h, 0.030 + a.r.uniform(-0.006, 0.014), [(-0.5, 1 + a.r.uniform(-0.03, 0.02)), (0.5, 1 + a.r.uniform(-0.03, 0.02))], mat); x += w_
            continue
        for i in range(m + (1 if j % 2 else 0)):
            c, e = u0 + i * b - v, u0 + (i + 1) * b - v; c, e = max(c, u0), min(e, u1)
            if e - c < 0.03: continue
            mt = (muster(i, j) if muster else None) or mat; f = form if e - c > 0.75 * b else GERADE
            stein_(a, d.lage(s + st - l, (c + e) / 2, n0) @ M.Rotation(a.r.gauss(0, 0.010), 4, 'Z'), e - c - 0.004, l + a.r.uniform(-0.006, 0.006), h, 0.026 + a.r.uniform(-0.003, 0.006), f, mt)
def reetfeld(a, d, x0, x1, rand=None):   # Reetpolster: Lagen mit Stufen, dicke runde Traufe; rand = -1/1: Ortgang links/rechts gerundet
    nu = tauQ(14, 4) if abs(x1 - x0) > 1 else tauQ(6, 2); La = 7; je = tauQ(3, 1); PF = []   # Querschnitt (s, n)
    for j in range(La):
        for i in range(je): t = (j + i / je) / La; PF.append((0.02 + (d.L + 0.02) * t, 0.27 - 0.034 * (i / je if je > 1 else 0) + (0.012 if i == 0 else 0)))
        if PC: PF.append((0.02 + (d.L + 0.02) * (j + 0.985) / La, 0.236))
    PF += [(d.L + 0.05, 0.245), (d.L + 0.075, 0.20), (d.L + 0.03, 0.06), (d.L - 0.03, -0.03), (d.L - 0.12, -0.075)] if PC else [(d.L + 0.06, 0.23), (d.L - 0.02, -0.03), (d.L - 0.12, -0.075)]; b = bmesh.new(); X = []; o = V((a.r.random() * 40, 0, 0))
    for s, n in PF:
        L = d.lage(max(0, min(d.L, s))); r = []
        for i in range(nu + 1):
            u = x0 + (x1 - x0) * i / nu; e = 0.0
            if rand: q = (x1 - u if rand > 0 else u - x0) / 0.20; e = 1 - math.sqrt(max(0, 1 - max(0, 1 - q) ** 2))
            m = n + 0.020 * noise.noise(V((u * 2.6, s * 1.5, 0)) + o) * (0 if abs(u - x0) < 1e-6 or abs(u - x1) < 1e-6 else 1) if n > 0 else n; m = m if n <= 0 else m * (1 - 0.72 * e) ; r.append(b.verts.new(L @ V((u, s - max(0, min(d.L, s)), m))))
        X.append(r)
    for A, B in zip(X, X[1:]): [b.faces.new((A[i], A[i + 1], B[i + 1], B[i])) for i in range(nu)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); b.faces.ensure_lookup_table(); b.normal_update()
    if b.faces[0].normal.z < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    gitter(b, X); a.nimm(b, 'reet', None, 0.55)
    if rand:   # Seite schließen
        x = x1 if rand > 0 else x0; b = bmesh.new(); O = [b.verts.new(d.lage(max(0, min(d.L, s))) @ V((x, s - max(0, min(d.L, s)), n * 0.28 if n > 0 else n))) for s, n in PF]; U = [b.verts.new(d.lage(min(d.L - 0.12, max(0, s))) @ V((x, 0, -0.075))) for s, n in PF]
        for i in range(len(PF) - 1):
            f = [O[i], O[i + 1], U[i + 1], U[i]]; f = f if rand > 0 else f[::-1]
            if (f[0].co - f[1].co).length > 1e-5 and (f[2].co - f[3].co).length > 1e-5: b.faces.new(f)
        a.nimm(b, 'reet', None, 0.55)
    if PC:   # Halme an den Lagen und an der Traufe
        for j in range(1, La + 1):
            for _ in range(int(26 * abs(x1 - x0))):
                u = a.r.uniform(x0 + 0.02, x1 - 0.02); s = 0.02 + (d.L + 0.02) * j / La; L = d.lage(min(d.L, s)); g = a.r.uniform(0.05, 0.11); q = a.r.uniform(-0.02, 0.02); h = (0.245 if j < La else a.r.uniform(0.10, 0.24)) * (1 - 0.6 * max(0, 1 - ((x1 - u) if (rand or 0) > 0 else (u - x0)) / 0.2) ** 2 if rand else 1); b = bmesh.new(); z = max(0, s - d.L); b.faces.new([b.verts.new(L @ V(p)) for p in ((u - 0.006, z - 0.05, h), (u + 0.006, z - 0.05, h), (u + q, z + g, h - 0.012 - 0.25 * g))]); a.blatt = a.bn = a.bn + 1; a.nimm(b, 'reet', None, a.r.uniform(0.35, 0.95)); a.blatt = -1
def dachhaut(a, d, art, x0, x1, rand=None):   # Eindeckung samt Schalung, Sparren und Traufe
    n = tauQ(9, 4); m = tauQ(13, 1)
    for i in range(m): bahn(a, d, d.L * i / m + (0.004 if m > 1 else 0), d.L * (i + 1) / m, 1 if m > 1 else n, x0, x1, -0.100 - a.r.uniform(0, 0.006) * (m > 1), -0.075, 'diele', 'u')
    for u in ((x0 + (x1 - x0) * 0.25, x0 + (x1 - x0) * 0.75) if x1 - x0 > 1 else ()): bahn(a, d, 0.05, d.L - 0.05, tauQ(6, 3), u - 0.055, u + 0.055, -0.225, -0.10, 'fach', 'usve')
    if art == 'reet': reetfeld(a, d, x0, x1, rand)
    else:
        mus = None
        if art == 'schuppe': mus = lambda i, j: 'ziegel_g' if j % 9 == 4 and i % 2 == 0 or (j % 9 in (3, 5) and i % 4 == (0 if j % 9 == 3 else 2)) else None
        bahn(a, d, d.L - 0.035, d.L, 1, x0, x1, -0.145, 0.0, 'fach_q', 'uoe'); decke(a, d, d.L + 0.055, lambda s: (x0, x1), art, mus)
    if art == 'schindel': bewuchs(a, d, x0, x1, tauQ(9, 4) if x1 - x0 > 1 else tauQ(3, 1), True)
    elif art in ('ziegel_r', 'ziegel_g', 'schuppe'): bewuchs(a, d, x0, x1, tauQ(3, 1) if x1 - x0 > 1 else 1, False)
def bewuchs(a, d, x0, x1, n, stark):   # Moospolster, Grasbüschel, Pilze
    for i in range(n):
        s = d.L * (a.r.uniform(0.25, 0.95) if stark else a.r.uniform(0.70, 0.96)); g = a.r.uniform(0.16, 0.42) if stark else a.r.uniform(0.10, 0.20); u = a.r.uniform(x0 + g / 2, x1 - g / 2) if x1 - x0 > g else (x0 + x1) / 2; L = d.lage(s, u, 0.030, True); a.haube((g, g * a.r.uniform(0.6, 1.1), 0.05 + 0.10 * g), 'moos', L)
        if stark and i % 2 == 0: a.laub([(L @ V((a.r.uniform(-0.06, 0.06), a.r.uniform(-0.05, 0.05), 0.06)), V((a.r.uniform(-1, 1), -1, 0.8))) for _ in range(tauQ(7, 3))], tauQ(0.10, 0.15), 'blatt', 1, 0.01)
        if stark and i % 3 == 1:
            for k in range(tauQ(3, 2)): p = L @ V((0.10 * k - 0.1, 0.05 * (k % 2), 0.05)); r_ = 0.028 + 0.012 * (k % 2); a.dreh([(r_ * 0.35, -0.03), (r_ * 0.30, 0.045)], 'bl_w', 7, M.Translation(p)); a.dreh([(r_ * 0.3, 0.040), (r_, 0.040), (r_ * 0.8, 0.065), (0, 0.082)], 'laden_r', 9, M.Translation(p))
def dachstueck(kurz, d, art, saat):
    fein.stufe(1.0, 0.34); u_ = (0.0, -3.5, 1.9)
    AU = [V((math.cos(w) * r_, math.sin(w) * r_ - 2.0, z)) for r_, z in ((5, 1.7), (9, 1.8), (16, 2.0), (28, 6.0)) for w in (-pi / 2 + (i - 4) * 0.36 for i in range(9))] + [V((x, y, z)) for x in (-1.6, 0, 1.6) for y in (-0.3, -1.3, -2.4) for z in (1.2, 1.9)] + [V((x, -d.W - 1.0, 1.4)) for x in (-2, 0, 2)]
    a = ANFANG(f'D_{kurz}', saat, augen=AU, winkel=36); dachhaut(a, d, art, -1.0, 1.0)
    for n, s in (('L', -1), ('R', 1)):
        a = ANFANG(f'D_{kurz}_{n}', saat + s, augen=AU + [V((s * 4, y, z)) for y in (0, -2, -4, 2, 6) for z in (1.3, 2)] + [V((s * 9, y, 1.7)) for y in (0, -4, 5)], winkel=36); x0, x1 = (-0.62, 0) if s < 0 else (0, 0.62); dachhaut(a, d, art, x0, x1, s); e = x1 if s > 0 else x0; o, i = (e - 0.055, e) if s > 0 else (e, e + 0.055)
        # Ortgang: Windbrett mit Deckleiste, unten eingerollt; Pfettenköpfe
        oben = -0.02 if art == 'reet' else 0.045; bahn(a, d, 0.0, d.L + 0.04, tauQ(14, 5), o, i, -0.26, oben, 'wind'); art == 'reet' or bahn(a, d, 0.0, d.L + 0.07, tauQ(14, 5), o - 0.025, i + 0.025, oben, oben + 0.032, 'wind')
        L = d.lage(d.L + 0.02, (o + i) / 2, -0.13); p = L.translation; a.dreh([(0, -0.045), (0.115, -0.045), (0.13, -0.03), (0.13, 0.03), (0.115, 0.045), (0, 0.045)], 'hell', 20, M.Translation(p) @ T(0, 0, 0, 0, 0, pi / 2)); PC and [a.dreh([(0, 0.0), (0.05, 0.0), (0.05, 0.012), (0, 0.024)], 'gold', 12, M.Translation(p + V((q * 0.044, 0, 0))) @ T(0, 0, 0, 0, 0, q * pi / 2)) for q in (-1, 1)]
        for y, z in ((d.W - 0.03, d.z(d.W - 0.03) - 0.34), (d.W * 0.5, d.z(d.W * 0.5) - 0.42)):
            l = 0.52; Q_(a, s * l / 2, -y, z, l, 0.15, 0.18, 'fach_q', fase=0.018); a.dreh([(0, -0.075), (0.055, -0.075), (0.055, 0.075), (0, 0.075)], 'fach', 12, T(s * l, -y, z + 0.055, 0, pi / 2)); y > 2 * d.W / 3 or not PC or a.leiste([(0, z - 0.42), (0.36, z - 0.02)], [(-0.045, -0.045), (-0.045, 0.045), (0.045, 0.045), (0.045, -0.045)], 'fach', lage=T(0, -y, 0, 0 if s > 0 else pi), glatt=False)
def first(kurz, d, art, saat, ende=None):
    """Firststück: 2 m lang; ende = Firstende (0 bis 0.62 m) mit Zier"""
    fein.stufe(1.0, 0.34); a = ANFANG(f'First_{kurz}' + ('_E' if ende else ''), saat, augen=[V((math.cos(w) * r_, math.sin(w) * r_, z)) for r_, z in ((6, 1.7), (10, 1.8), (18, 2.0), (30, 6)) for w in (tau * i / 12 for i in range(12))]); x0, x1 = (0.0, 0.64) if ende else (-1.0, 1.0); H = d.H; l = x1 - x0; g = 0.5 * (math.pi - 2 * math.atan2(1.45 * (H - 2.98), d.xe))   # g: halber Winkel am First
    if art == 'reet':   # Heidefirst: Wulst mit gekreuzten Haselstecken
        n = tauQ(10, 4) if not ende else tauQ(5, 2); m = tauQ(9, 5); X = []; b = bmesh.new()
        for i in range(n + 1):
            u = x0 + l * i / n; k = 1 - (0.30 * max(0, (u - x1 + 0.2) / 0.2) ** 2 if ende else 0); X.append([b.verts.new((u, 0.50 * k * math.sin(w) * (1 + 0.25 * abs(math.sin(w))), H + 0.40 * k * math.cos(w) - 0.02 - 0.34 * abs(math.sin(w)) ** 2 + 0.012 * math.sin(u * 9 + w * 3) * (0 < i < n))) for w in (-1.62 + 3.24 * j / m for j in range(m + 1))])
        for A, B in zip(X, X[1:]): [b.faces.new((A[j], B[j], B[j + 1], A[j + 1])) for j in range(m)]
        if ende: b.faces.new(X[-1])
        gitter(b, X); a.nimm(b, 'reet', None, 0.55); f = lambda u, w: (u, 0.52 * math.sin(w) * (1 + 0.25 * abs(math.sin(w))), H + 0.41 * math.cos(w) - 0.02 - 0.34 * abs(math.sin(w)) ** 2 + 0.012)
        for s in (-1, 1):
            for w in (0.55, 1.25): a.rohr([f(u, s * w) for u in (x0, (x0 + x1) / 2, x1 - (0.12 if ende else 0))], 0.012, 'hell', 5)
            for i in range(tauQ(5, 3) if not ende else 1): u = x0 + 0.4 * i + 0.02; [a.rohr([f(u + (0.36 if q else 0) * t + (0 if q else 0.36 * (1 - t)), s * (0.55 + 0.70 * t)) for t in (0, 0.5, 1)], 0.010, 'hell', 4) for q in (0, 1)]
    elif art == 'schindel':
        for s in (-1, 1): a.lage = T(0, 0, H + 0.075, 0, s * (pi / 2 - g)); Q_(a, (x0 + x1) / 2, -s * 0.115, -0.02, l, 0.25, 0.034, 'schindel', fase=0.008, teil=0); a.lage = M.Identity(4)
        for i in range(tauQ(5, 3) if not ende else 1): u = a.r.uniform(x0 + 0.15, x1 - 0.15); a.haube((a.r.uniform(0.25, 0.5), 0.22, 0.09), 'moos', T(u, 0, H + 0.075)); a.laub([(V((u + a.r.uniform(-0.1, 0.1), a.r.uniform(-0.04, 0.04), H + 0.13)), V((a.r.uniform(-1, 1), -1, 0.6))) for _ in range(tauQ(6, 3))], tauQ(0.11, 0.16), 'blatt', 1, 0.01)
    else:
        n = max(2, round(l / tauQ(0.30, 0.50))); q = l / n
        for i in range(n): u = x0 + q * i; a.dreh([(0.150, 0), (0.150, q * 0.80), (0.172, q * 0.86), (0.172, q * 1.02), (0.158, q * 1.03)], art, tauQ(16, 8), T(u, 0, H + 0.005, 0, 0, pi / 2) @ M.Rotation(pi / 2, 4, 'Z'), bogen=(-0.08, pi + 0.08) if False else (pi / 2 - 1.75, pi / 2 + 1.75), hart=True)
    a.lage = M.Identity(4)
    if ende:   # Firstpfette mit Zier
        Q_(a, 0.22, 0, H - 0.50, 0.44, 0.16, 0.20, 'fach_q', fase=0.018)
        o = 0.02 if art == 'reet' else 0.10; xs = 0.30; zs = d.z(xs); P = [(-xs, zs + o - 0.02), (-xs - 0.02, zs - 0.24), (0, H - 0.62), (xs + 0.02, zs - 0.24), (xs, zs + o - 0.02), (0, H + o)]; a.platte(P, 0, 0.05, 'wind', T(0.585, 0, 0, pi / 2, pi / 2), fase=0.010, unten=True); a.dreh([(0, 0), (0.075, 0.0), (0.075, 0.012), (0.05, 0.026), (0, 0.030)], 'gold', 16, T(0.633, 0, H - 0.24, pi / 2, pi / 2))   # Firstbrett schließt die Windbretter
        if art == 'reet':   # gekreuzte Pferdeköpfe
            for s in (-1, 1): K_ = [(-0.10, -0.55), (0.10, -0.55), (0.10, 0.08), (0.13, 0.27), (0.20, 0.32), (0.34, 0.20), (0.42, 0.17), (0.49, 0.21), (0.50, 0.29), (0.44, 0.37), (0.33, 0.50), (0.25, 0.62), (0.23, 0.80), (0.15, 0.70), (0.04, 0.64), (-0.06, 0.48), (-0.12, 0.22)]; a.platte([(s * x, z) for x, z in K_][::s], 0, 0.045, 'hell', T(0.60 + 0.024 * s, 0, H - 0.02, pi / 2, pi / 2) @ M.Rotation(-s * 0.42, 4, 'Z'), fase=0.012, unten=True)
        else:
            z = H + (0.14 if art != 'schindel' else 0.08); m = 'gold' if art != 'schindel' else 'hell'; a.dreh([(0.0, 0.0), (0.085, 0.0), (0.085, 0.035), (0.045, 0.075), (0.040, 0.13), (0.080, 0.18), (0.095, 0.24), (0.075, 0.31), (0.035, 0.36), (0.045, 0.40), (0.030, 0.46), (0.012, 0.62), (0, 0.70)], m, 18, T(0.54, 0, z))
for k, d, art, saat in (('Rot', DA6, 'ziegel_r', 51), ('Gold', DA6, 'ziegel_g', 54), ('Schuppe', DA6, 'schuppe', 57), ('Reet', DA6, 'reet', 60), ('Schindel', DA4, 'schindel', 63)): dachstueck(k, d, art, saat); first(k, d, art, saat + 100); first(k, d, art, saat + 200, True)

# ================================================================ Giebel (sitzen auf der Wand bei WH, Schauseite -y)
def dreiecksfeld(a, d, mat, z0, y, innen=False, tief=0.10, n=None):
    n = n or tauQ(16, 8); b = bmesh.new(); X = [-d.W + 2 * d.W * i / n for i in range(n + 1)]; k = 5; R = [[b.verts.new((x, y, z0 + (max(d.z(x) - tief, z0 + 0.001) - z0) * j / k)) for j in range(k + 1)] for x in X]
    for A, B in zip(R, R[1:]): [b.faces.new((A[j], B[j], B[j + 1], A[j + 1]) if not innen else (A[j], A[j + 1], B[j + 1], B[j])) for j in range(k)]
    a.nimm(b, mat, None, 0.5)
def xbei(d, z):   # halbe Breite unter der Dachlinie in Höhe z
    lo, hi = 0.0, d.xe
    for _ in range(40): m = (lo + hi) / 2; lo, hi = (m, hi) if d.z(m) > z else (lo, m)
    return lo
def ortbalken(a, d, y0=-0.10, br=0.17, mat='fach_q', y1=0.03, u=0.12):   # Sparren vor der Giebelwand
    n = tauQ(7, 4)
    P = [(d.W * i / n * 1.02, d.z(d.W * abs(i) / n * 1.02) - u - br / 2) for i in range(-n, n + 1)]; a.leiste(P, [(-br / 2, y1), (-br / 2, y0 + 0.014), (-br / 2 + 0.014, y0), (br / 2 - 0.014, y0), (br / 2, y0 + 0.014), (br / 2, y1)], mat, glatt=False)
def koepfe(a, d, z=3.13, h=0.14, vor=0.15):   # Balkenköpfe unter der Schwelle
    n = int(d.W * 2 / 0.5)
    for i in range(n): Q_(a, -d.W + 0.25 + i * 0.5, 0.0 - vor / 2, z, 0.13, vor, h, 'hell', fase=0.014)
    B_(a, -d.W, z + h + 0.085, d.W, z + h + 0.085, 0.17, -vor + 0.02, 0.03, 'fach_q', f=0.02); a.quader((2 * d.W, 0.03, h), 'dunkel', T(0, 0.0, z), fase=0)
def kleinfenster(a, x, z0, br, h, y=-0.02, rund=False, farbe=None, holz='hell', kreuz=True):   # Fensterchen im Giebel
    w = br / 2
    if rund:
        P = bogenloch(w, z0, z0 + h - w * 0.8, z0 + h); a.scheibe([(p * 0.98 + x, q) for p, q in P], y - 0.02, 'glas'); PC and gitterstaebe(a, x - w, z0, x + w, z0 + h - w * 0.8, y - 0.022, 0.12); a.leiste([(p + x, q) for p, q in P], [(-0.02, y + 0.03), (-0.02, y - 0.08), (0.07, y - 0.08), (0.07, y + 0.03)], holz, glatt=False)
        B_(a, x, z0, x, z0 + h, 0.04, y - 0.055, y - 0.02, holz)
    else:
        scheiben(a, x - w, z0, x + w, z0 + h, y - 0.02, kreuz=kreuz); [B_(a, x + s * (w + 0.03), z0 - 0.03, x + s * (w + 0.03), z0 + h + 0.03, 0.075, y - 0.09, y + 0.02, holz) for s in (-1, 1)]; B_(a, x - w - 0.09, z0 + h + 0.045, x + w + 0.09, z0 + h + 0.045, 0.09, y - 0.105, y + 0.02, holz + '_q')
    Q_(a, x, y - 0.06, z0 - 0.075, br + 0.22, 0.16, 0.055, holz + '_q', fase=0.012)
    if farbe: [laden(a, x + s * (w + 0.07), y - 0.07, z0 - 0.01, br * 0.5, h + 0.02, farbe, s, HERZ, 0.22) for s in (-1, 1)]
def innengiebel(a, d, mat='putz_i'):
    dreiecksfeld(a, d, mat, WH - 0.10, WD, True); k = 4.72 if d.H > 6.5 else 4.35; x = xbei(d, k + 0.1) - 0.1; a.lage = T(0, 0, 0, pi); B_(a, -x, k, x, k, 0.16, -WD - 0.07, -WD, 'fach_q'); [B_(a, s * x * 0.45, WH, s * x * 0.45, k, 0.14, -WD - 0.06, -WD, 'fach') for s in (-1, 1)]; a.lage = M.Identity(4)
def giebel(n, d, art, saat, fuell='putz', farbe='laden_t'):
    fein.stufe(1.0, 0.34); a = ANFANG('Giebel_' + n, saat, winkel=36, blenden=giebelblenden(d), weit=1.5); innengiebel(a, d); ST = -0.075; W = d.W
    if art != 'block': dreiecksfeld(a, d, fuell, WH, 0.0); koepfe(a, d); ortbalken(a, d)
    o = 3.44; k = 4.86; xk = xbei(d, k + 0.02) - 0.12
    if art == 'erker':
        B_(a, -xk, k, xk, k, 0.15, ST - 0.012, mat='fach_q')
        for s in (-1, 1):
            B_(a, s * 1.02, o, s * 1.02, k, 0.15, ST); B_(a, s * 1.80, o, s * 1.80, d.z(1.80) - 0.24, 0.14, ST); B_(a, s * 1.12, o + 0.04, s * 1.74, 4.46, 0.11, ST + 0.012, bogen=s * 0.07); B_(a, s * 1.88, o + 0.03, s * 2.24, d.z(2.24) - 0.26, 0.10, ST + 0.012); B_(a, s * 0.50, k + 0.05, s * 0.50, d.z(0.5) - 0.24, 0.13, ST); PC and [pflock(a, s * x, z, ST - 0.002) for x, z in ((1.02, 3.52), (1.02, 4.78), (1.80, 3.52))]
        t = 0.46; b = 0.72; z0, z1 = 3.42, 4.92; Q_(a, 0, -t / 2, z0, 2 * b, t, 0.10, 'fach_q', fase=0.016); [(a.leiste([(0.0, z0 - 0.46), (0.05, z0 - 0.40), (0.12, z0 - 0.22), (0.26, z0 - 0.07), (0.42, z0 - 0.005)], RU([(-0.06, -0.055), (-0.06, 0.055), (0.06, 0.055), (0.06, -0.055)]), 'hell', lage=T(s * 0.50, -0.02, 0, -pi / 2), glatt=False)) for s in (-1, 1)]   # Erker auf Konsolen
        a.quader((2 * b - 0.06, 0.05, 0.36), 'fach_f', T(0, -t + 0.03, z0 + 0.10), fase=0.012, grav=dict(b=0.62, h=0.33, z=0.015)); [a.quader((0.04, t, 0.36), fuell, T(s * (b - 0.04), -t / 2, z0 + 0.10), fase=0) for s in (-1, 1)]; [Q_(a, s * (b - 0.05), -t + 0.05, z0 + 0.08, 0.11, 0.11, z1 - z0 - 0.08, 'fach', fase=0.014) for s in (-1, 0, 1)] if False else [Q_(a, s * (b - 0.05), -t + 0.05, z0 + 0.08, 0.11, 0.11, z1 - z0 - 0.08, 'fach', fase=0.014) for s in (-1, 1)]
        zf0, zf1 = z0 + 0.53, z1 - 0.10; Q_(a, 0, -t + 0.03, zf0 - 0.09, 2 * b + 0.10, 0.18, 0.06, 'hell_q', fase=0.014); a.tafel(2 * b - 0.18, zf1 - zf0, 'glas', T(0, -t + 0.05, zf0)); [B_(a, x, zf0, x, zf1, 0.045, -t + 0.005, -t + 0.05, 'hell') for x in (-0.22, 0.22)]; B_(a, -b + 0.1, zf0 + 0.56, b - 0.1, zf0 + 0.56, 0.045, -t + 0.01, -t + 0.05, 'hell_q'); PC and [gitterstaebe(a, x0, z_0, x1, z_1, -t + 0.049, 0.14) for x0, x1 in ((-b + 0.1, -0.24), (-0.20, 0.20), (0.24, b - 0.1)) for z_0, z_1 in ((zf0, zf0 + 0.54), (zf0 + 0.58, zf1))]
        for s in (-1, 1): a.tafel(t - 0.12, zf1 - zf0, 'glas', T(s * (b - 0.06), -t / 2 + 0.02, zf0, s * pi / 2)); a.lage = T(s * (b - 0.06), -t / 2 + 0.02, 0, s * pi / 2); B_(a, 0, zf0, 0, zf1, 0.04, -0.03, 0, 'hell'); B_(a, -t / 2 + 0.06, zf0 + 0.56, t / 2 - 0.06, zf0 + 0.56, 0.04, -0.03, 0, 'hell_q'); PC and gitterstaebe(a, -t / 2 + 0.06, zf0, t / 2 - 0.06, zf1, -0.001, 0.14); a.lage = M.Identity(4)
        Q_(a, 0, -t / 2, z1 - 0.10, 2 * b + 0.06, t + 0.06, 0.12, 'fach_q', fase=0.016); top = 5.62; ue = 0.13; mt = 'ziegel_r' if 'laden_t' == farbe else 'ziegel_g'; E1 = Ebene((0, -0.02, top), (1, 0, 0), (0, -(t + ue - 0.0), z1 - 0.02 - top)); L1 = math.hypot(t + ue, top - z1 + 0.02); decke(a, E1, L1, lambda s: (-(b + ue) * s / L1 - 0.02, (b + ue) * s / L1 + 0.02), mt, fein_=0.85)
        for s in (-1, 1): D = V((s * (b + ue), 0, z1 - 0.02 - top)); E2 = Ebene((0, -0.02, top), (0, 1, 0), D); L2 = D.length; decke(a, E2, L2, lambda q: (-(t + ue) * q / L2, 0.02), mt, fein_=0.85); a.rohr([(0, -0.03, top + 0.02), (s * (b + ue) * 1.02, -(t + ue) - 0.02, z1 + 0.0)], 0.032, mt, 7, spitz=False)
        a.dreh([(0, 0), (0.05, 0), (0.05, 0.03), (0.028, 0.06), (0.05, 0.12), (0.035, 0.18), (0.012, 0.22), (0, 0.32)], 'gold', 14, T(0, -0.05, top)); blumen(a, -b + 0.08, b - 0.08, -t - 0.09, zf0 - 0.02, 16, ('bl_r', 'bl_w') if farbe == 'laden_t' else ('bl_g', 'bl_l'), hoch=0.13, haengt=0.12)
    elif art == 'fenster2':
        B_(a, -xk, k, xk, k, 0.15, ST - 0.012, mat='fach_q'); B_(a, 0, o, 0, d.z(0) - 0.28, 0.16, ST)
        for s in (-1, 1):
            kleinfenster(a, s * 0.62, 3.66, 0.56, 0.78, farbe=None); B_(a, s * 1.18, o, s * 1.18, k, 0.14, ST); B_(a, s * 1.26, k - 0.06, s * 2.10, o + 0.03, 0.12, ST + 0.012, bogen=s * 0.06); B_(a, s * 0.08, k + 0.10, s * 0.72, d.z(0.72) - 0.30, 0.11, ST + 0.012, bogen=-s * 0.05); B_(a, s * 1.95, o, s * 1.95, d.z(1.95) - 0.26, 0.12, ST + 0.004)
        a.quader((0.30, 0.05, 0.30), 'fach_r', T(0, ST - 0.022, k - 0.15), fase=0.014, grav=dict(b=0.25, h=0.25, z=0.025))
    elif art == 'luke':
        B_(a, -xk, k, xk, k, 0.15, ST - 0.012, mat='fach_q'); w = 0.52; z0 = o + 0.02
        for s in (-1, 1): B_(a, s * (w + 0.06), o, s * (w + 0.06), k, 0.15, ST - 0.004); B_(a, s * 1.42, o, s * 1.42, d.z(1.42) - 0.24, 0.13, ST); B_(a, s * 0.68, o + 0.04, s * 1.34, k - 0.08, 0.11, ST + 0.012); B_(a, s * 1.34, o + 0.04, s * 0.68, k - 0.08, 0.11, ST + 0.014); B_(a, s * 1.50, 4.30, s * 2.24, o + 0.03, 0.11, ST + 0.012, bogen=s * 0.05); B_(a, s * 0.36, k + 0.05, s * 0.36, d.z(0.36) - 0.24, 0.12, ST)
        a.quader((2 * w, 0.02, k - z0), 'dunkel', T(0, 0.0, z0), fase=0)   # offene Luke mit Heu, ein Flügel steht offen
        a.lage = T(0, -0.05, 0); HE = [(V((a.r.uniform(-w + 0.05, w - 0.05), a.r.uniform(-0.12, 0.05), z0 + 0.28 * a.r.random() ** 0.7)), V((a.r.uniform(-1, 1), -1.0, a.r.uniform(-0.4, 1)))) for _ in range(tauQ(90, 22))]; a.haube((2 * w - 0.04, 0.34, 0.34), 'reet', T(0, 0.02, z0 - 0.04)); a.laub(HE, tauQ(0.10, 0.16), 'reet', 1, 0.004); a.lage = M.Identity(4)
        for s in (-1, 1): a.lage = T(s * w, -0.09, z0, s * -1.95 if s > 0 else 1.75); laden(a, 0, 0, 0, w - 0.01, k - z0 - 0.10, farbe, -s, HERZ, 0.0) if False else None; a.lage = M.Identity(4); laden(a, s * (w + 0.0), -0.10, z0 + 0.02, w - 0.02, k - z0 - 0.12, farbe, s, HERZ, 0.35)
        z = k + 0.44; Q_(a, 0, -0.36, z, 0.16, 0.95, 0.18, 'fach', fase=0.02); a.leiste([(0.04, z - 0.36), (0.42, z)], [(-0.05, -0.05), (-0.05, 0.05), (0.05, 0.05), (0.05, -0.05)], 'fach', lage=T(0, 0, 0, -pi / 2), glatt=False)   # Kranbalken mit Rolle
        a.dreh([(0.05, -0.03), (0.09, -0.035), (0.075, 0), (0.09, 0.035), (0.05, 0.03)], 'hell', 16, T(0, -0.72, z - 0.10, 0, 0, pi / 2)); a.rohr([(0, -0.72, z + 0.02), (0, -0.72, z - 0.13)], 0.014, 'eisen', 6); a.rohr([(0, -0.80, z - 0.10), (0.0, -0.80, 4.16)], 0.012, 'seil', 6); a.rohr([(0, -0.64, z - 0.10), (0.03, -0.45, 4.6), (0.06, -0.12, z0 + 0.9)], 0.012, 'seil', 6)
        a.dreh([(0, -0.30), (0.15, -0.28), (0.21, -0.10), (0.20, 0.10), (0.12, 0.20), (0.06, 0.24), (0.09, 0.30), (0, 0.31)], 'seil', 14, T(0, -0.80, 3.88), rau=0.0); [a.rohr([(0.215 * math.cos(w_), -0.80 + 0.215 * math.sin(w_), 3.86 + q) for w_ in (tau * i / 12 for i in range(13))], 0.010, 'fach', 4, spitz=False) for q in (-0.06, 0.10)]
        a.dreh([(0, 0), (0.12, 0), (0.12, 0.02), (0, 0.02)], 'dunkel', 16, T(0, -0.004, d.H - 0.98, 0, pi / 2)); a.leiste([(0.13 * math.cos(w_), d.H - 0.98 + 0.13 * math.sin(w_)) for w_ in (tau * i / 16 for i in range(17))], [(-0.02, 0.0), (-0.02, -0.05), (0.02, -0.05), (0.02, 0.0)], 'hell', glatt=False)   # Eulenloch
    elif art == 'raute':
        B_(a, -xk, k, xk, k, 0.15, ST - 0.012, mat='fach_q'); [B_(a, x, o, x, k, 0.14, ST) for x in (-1.05, 0, 1.05)]; [B_(a, s * 1.95, o, s * 1.95, d.z(1.95) - 0.26, 0.12, ST) for s in (-1, 1)]
        for x in (-0.525, 0.525): z = (o + k) / 2; [B_(a, x + s * 0.44, z, x, z + t * 0.62, 0.10, ST + 0.012) for s in (-1, 1) for t in (-1, 1)]; a.quader((0.22, 0.04, 0.22), 'fach_r', T(x, ST + 0.03, z - 0.11), fase=0.012, grav=dict(b=0.18, h=0.18, z=0.02))
        kleinfenster(a, 0, k + 0.24, 0.42, 0.50, rund=True); [B_(a, s * 1.13, k - 0.05, s * 1.87, o + 0.04, 0.11, ST + 0.012, bogen=s * 0.05) for s in (-1, 1)]
    elif art == 'stern':
        g = 0.74; zm = 4.38; R = 0.50   # Rautenfachwerk, in der Mitte das Sternfenster
        for q in (-1, 1):
            for i in range(-7, 8):   # Gerade x = c + q·(z - o)·0.72
                c = i * g; P = [(c + q * (z - o) * 0.72, z) for z in (o + (d.H - o) * j / 60 for j in range(61))]; P = [(x, z) for x, z in P if abs(x) < W - 0.02 and z < d.z(x) - 0.26]; G = []
                for p in P:
                    drin = math.hypot(p[0], p[1] - zm) < R + 0.10
                    if drin or not G or (G[-1] and math.dist(G[-1][-1], p) > 0.2): G.append([])
                    if not drin: G[-1].append(p)
                [B_(a, *z_[0], *z_[-1], 0.105, ST + (0.012 if q > 0 else 0.0), mat='fach') for z_ in G if len(z_) > 4]
        a.scheibe([(R * math.cos(w), zm + R * math.sin(w)) for w in (tau * i / tauQ(32, 16) for i in range(tauQ(32, 16)))], -0.03, 'buntglas'); keile(a, [(-(R + 0.0) * math.cos(tau * i / 32), zm + (R + 0.0) * math.sin(tau * i / 32)) for i in range(33)], 0.17, -0.14, 0.02, n=16, schluss=0.0)
        S_ = [((R * 0.99 if i % 2 == 0 else R * 0.36) * math.sin(pi * i / 8), zm + (R * 0.99 if i % 2 == 0 else R * 0.36) * math.cos(pi * i / 8)) for i in range(16)]; a.scheibe([(x * 0.93, zm + (z - zm) * 0.93) for x, z in S_], -0.042, 'glas') if False else None; [a.nimm(stern_dreieck(zm, S_[i], S_[(i + 1) % 16]), 'glas', None, 0.7) for i in range(16)]; a.leiste(S_ + S_[:1], [(-0.014, -0.03), (-0.014, -0.075), (0.014, -0.075), (0.014, -0.03)], 'gold', glatt=False); PC and [a.rohr([(0.03 * math.cos(w), -0.055, zm + 0.03 * math.sin(w)), (R * math.cos(w), -0.05, zm + R * math.sin(w))], 0.009, 'gold', 5) for w in (tau * i / 8 for i in range(8))]; a.dreh([(0.075, 0), (0.06, 0.025), (0, 0.04)], 'gold', 16, T(0, -0.045, zm, 0, pi / 2))
    else:   # Blockhaus: senkrechte Bretter, unten ausgeschnitten
        n_ = tauQ(20, 12); b = 2 * W / n_; dreiecksfeld(a, d, 'dunkel', WH - 0.05, 0.04)
        for i in range(n_):
            x = -W + b * (i + 0.5); h0, h1 = d.z(x - b / 2) - 0.10, d.z(x + b / 2) - 0.10; z0 = 2.99; P = [(-b / 2 + 0.004, z0 + 0.07), (0, z0), (b / 2 - 0.004, z0 + 0.07), (b / 2 - 0.004, h1), (-b / 2 + 0.004, h0)]
            if min(h0, h1) - z0 > 0.12: a.platte(P, 0, 0.035 + a.r.uniform(-0.006, 0.006), 'stamm_z', T(x, 0.0, 0, 0, pi / 2), fase=0.007 if PC else 0)
        stamm(a, (-xbei(d, 4.62) + 0.05, -0.05, 4.52), (xbei(d, 4.62) - 0.05, -0.05, 4.52), 0.075); ortbalken(a, d, br=0.15); kleinfenster(a, 0, 3.52, 0.62, 0.72, y=-0.04, farbe='laden_o'); geweih(a, 0, -0.11, 4.72, 0.8)
        for s in (-1, 1): P = [(s * 0.62, 3.20), (s * 0.95, 4.28), (s * 0.98, 4.42), (s * 0.94, 4.52)]; a.leiste(P, [(-0.035, -0.05), (-0.035, -0.066), (0.035, -0.066), (0.035, -0.05)], 'laden_r', glatt=False)   # alte Skier
    return a
def stern_dreieck(zm, p, q): b = bmesh.new(); b.faces.new((b.verts.new((0, -0.075, zm)), b.verts.new((q[0], -0.036, q[1])), b.verts.new((p[0], -0.036, p[1])))[::1]); b.normal_update(); [bmesh.ops.reverse_faces(b, faces=b.faces) for f in list(b.faces)[:1] if f.normal.y > 0]; return b
giebel('F_1', DA6, 'erker', 71); giebel('F_2', DA6, 'fenster2', 72); giebel('G_1', DA6, 'erker', 73, farbe='laden_r'); giebel('K_1', DA6, 'luke', 74, fuell='klinker', farbe='laden_g'); giebel('K_2', DA6, 'raute', 75, fuell='klinker'); giebel('S', DA6, 'stern', 76, fuell='putz_s'); giebel('B', DA4, 'block', 77)

# ================================================================ Gauben (Lage wie die Dachstücke: Hang fällt nach -y)
def gaube(kurz, art, saat, farbe):
    fein.stufe(1.0, 0.34); d = DA6; a = ANFANG('Gaube_' + kurz, saat, augen=[V((x, y, z)) for x in (-9, -4, 0, 4, 9) for y, z in ((-7, 1.7), (-14, 1.8), (-26, 5))] + [V((x, -3.5, 5)) for x in (-3, 3)]); yf = 2.12; b = 0.60; zb = d.z(yf) - 0.04; zt = 5.06; top = 5.74; ue = 0.20; vor = 0.22
    Q_(a, 0, -yf + 0.03, zb - 0.10, 2 * b, 0.10, zt - zb + 0.10, 'putz', fase=0); P = [(-b, zt), (b, zt), (0, top - 0.10)]; a.platte(P, 0, 0.05, 'fach', T(0, -yf + 0.03, 0, 0, pi / 2), fase=0)
    for s in (-1, 1):   # Wangen, Pfosten
        Q_(a, s * (b - 0.05), -yf + 0.0, zb - 0.06, 0.13, 0.15, zt - zb + 0.10, 'fach', fase=0.016); yb = xbei(d, zt) - 0.1; bm = bmesh.new(); V_ = [bm.verts.new((s * b, y, z)) for y, z in ((-yf, zb - 0.06), (-yf, zt + 0.05), (-yb, zt + 0.05))]; bm.faces.new(V_ if s < 0 else V_[::-1]); bm.normal_update(); [bmesh.ops.reverse_faces(bm, faces=bm.faces) for f in list(bm.faces)[:1] if f.normal.x * s < 0]; a.nimm(bm, 'putz', None, 0.4); a.leiste([(-yf + 0.02, zt - 0.02), (-yb, zt - 0.02)], [(-0.06, 0.0), (-0.06, 0.04), (0.06, 0.04), (0.06, 0.0)], 'fach', lage=T(s * b - (0.02 if s > 0 else -0.02), 0, 0, pi / 2) @ T(0, 0, 0), glatt=False) if False else Q_(a, s * (b + 0.01), -(yf + yb) / 2, zt - 0.08, 0.05, yf - yb, 0.12, 'fach', fase=0.008)
    w = 0.33; z0, z1 = zb + 0.24, zt - 0.10; a.tafel(2 * w, z1 - z0, 'glas', T(0, -yf - 0.030, z0)); B_(a, 0, z0, 0, z1, 0.045, -yf - 0.075, -yf - 0.03, 'hell'); B_(a, -w, z0 + 0.42, w, z0 + 0.42, 0.045, -yf - 0.07, -yf - 0.03, 'hell_q'); PC and [gitterstaebe(a, x0, z0, x1, z1, -yf - 0.031, 0.13) for x0, x1 in ((-w, -0.02), (0.02, w))]; Q_(a, 0, -yf - 0.06, z0 - 0.075, 2 * w + 0.30, 0.17, 0.06, 'hell_q', fase=0.014); Q_(a, 0, -yf - 0.02, z1, 2 * b + 0.06, 0.12, 0.13, 'hell_q', fase=0.012); [B_(a, s * (w + 0.035), z0, s * (w + 0.035), z1, 0.075, -yf - 0.085, -yf, 'hell') for s in (-1, 1)]
    a.quader((0.30, 0.03, 0.17), 'fach_f', T(0, -yf - 0.035, zt + 0.10), fase=0.008, grav=dict(b=0.26, h=0.15, z=0.01)); blumen(a, -w - 0.02, w + 0.02, -yf - 0.10, z0 - 0.03, 9, ('bl_w', 'bl_p') if art != 'schuppe' else ('bl_w', 'bl_l'), hoch=0.12, haengt=0.07)
    for s in (-1, 1):
        D = V((s * (b + ue), 0, zt - 0.06 - top)); L = D.length; E = Ebene((0, 0, top), (0, 1, 0), D); fv = -(yf + vor); decke(a, E, L, lambda q: (fv, -max(0.02, xbei(d, top + (zt - 0.06 - top) * q / L + 0.02) - 0.02)), art, fein_=0.9)
        bahn(a, E, 0, L + 0.02, 1, fv - 0.015, fv + 0.035, -0.13, 0.05, 'wind'); bahn(a, E, 0, L, 1, fv, -xbei(d, zt), -0.03, -0.01, 'diele', 'u')
    a.platte([(-0.20, top - 0.17), (0, top - 0.36), (0.20, top - 0.17), (0, top + 0.07)], 0, 0.035, 'wind', T(0, -(yf + vor) - 0.005, 0, 0, pi / 2), fase=0.008, unten=True)
    n = tauQ(5, 3); l = yf + vor - xbei(d, top); [a.dreh([(0.115, 0), (0.115, l / n * 0.82), (0.132, l / n * 0.88), (0.132, l / n * 1.02), (0.12, l / n * 1.03)], art, tauQ(12, 7), T(0, -(yf + vor) + l / n * i, top - 0.02, 0, -pi / 2), bogen=(-pi / 2 - 1.75 + pi, -pi / 2 + 1.75 + pi), hart=True) for i in range(n)]; a.dreh([(0, 0), (0.055, 0), (0.055, 0.02), (0.03, 0.05), (0.055, 0.12), (0.03, 0.19), (0, 0.30)], 'gold', 12, T(0, -(yf + vor) + 0.10, top + 0.10))
gaube('Rot', 'ziegel_r', 81, 'laden_t'); gaube('Gold', 'ziegel_g', 82, 'laden_r'); gaube('Schuppe', 'schuppe', 83, 'laden_o')
def augengaube(saat):   # geschwungene Reetgaube: der Hang wölbt sich über einem halbrunden Fenster auf
    fein.stufe(1.0, 0.34); d = DA6; a = ANFANG('Gaube_Reet', saat, augen=[V((x, y, z)) for x in (-9, -4, 0, 4, 9) for y, z in ((-7, 1.7), (-14, 1.8), (-26, 5))]); yf = 2.10; B = 1.35; nu, nt = tauQ(28, 12), tauQ(8, 3); basis = d.z(yf); hoch = lambda u: 1.02 * math.cos(pi * u / (2 * B)) ** 2; dach = lambda y: d.z(y) + 0.27 * 1.35; za = lambda u: basis + 0.30 + hoch(u); b = bmesh.new(); X = []
    for i in range(nu + 1):
        u = -B + 2 * B * i / nu; zf = za(u); lo, hi = 0.0, yf + 0.25
        for _ in range(30): m = (lo + hi) / 2; lo, hi = (m, hi) if dach(m) > zf + 0.10 * (yf - m) else (lo, m)
        yb = lo; r = [b.verts.new((u * 0.985, -(yf + 0.02), max(zf - 0.26, basis - 0.05))), b.verts.new((u, -(yf + 0.16), max(zf - 0.22, basis)))]
        for j in range(nt + 1): t = j / nt; y = (yf + 0.20) * (1 - t) + min(yb, yf + 0.19) * t; r.append(b.verts.new((u, -y, max(zf + 0.10 * (yf - y), dach(y) - 0.10 * (t < 1)) - (0.05 if j == nt else 0) + (0.012 * noise.noise(V((u * 3, y * 3, 5))) if 0 < j < nt else 0))))
        X.append(r)
    for A, C in zip(X, X[1:]): [b.faces.new((A[j], C[j], C[j + 1], A[j + 1])) for j in range(nt + 2)]
    b.normal_update(); f = max(b.faces, key=lambda q: q.calc_center_median().z); f.normal.z < 0 and bmesh.ops.reverse_faces(b, faces=b.faces); gitter(b, X); a.nimm(b, 'reet', None, 0.55)
    if PC:
        for _ in range(90): u = a.r.uniform(-B * 0.92, B * 0.92); z = za(u) - a.r.uniform(0.02, 0.2); g = a.r.uniform(0.05, 0.10); bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((u - 0.006, -(yf + 0.18), z), (u + a.r.uniform(-0.02, 0.02), -(yf + 0.18) - g, z - g * 0.5), (u + 0.006, -(yf + 0.18), z))]); a.blatt = a.bn = a.bn + 1; a.nimm(bm, 'reet', None, 0.55); a.blatt = -1
    w = 0.52; z0 = basis + 0.10; P = bogenloch(w, z0, z0 + 0.18, z0 + 0.66); n = tauQ(20, 10); FL = [(-B * 0.86 + 1.72 * B * i / n, max(za(-B * 0.86 + 1.72 * B * i / n) - 0.20, basis - 0.02)) for i in range(n + 1)]; bm = bmesh.new(); O = [(bm.verts.new((x, -yf, basis - 0.25)), bm.verts.new((x, -yf, z))) for x, z in FL]; [bm.faces.new((p[0], q[0], q[1], p[1])) for p, q in zip(O, O[1:])]; a.nimm(bm, 'klinker', None, 0.5)
    a.scheibe([(x * 0.98, z) for x, z in P], -yf - 0.03, 'glas'); a.leiste(P, [(-0.01, -yf + 0.01), (-0.01, -yf - 0.09), (0.08, -yf - 0.09), (0.08, -yf + 0.01)], 'hell', glatt=False); B_(a, 0, z0, 0, z0 + 0.66, 0.045, -yf - 0.075, -yf - 0.03, 'hell'); [B_(a, s * 0.26, z0, s * 0.26, z0 + 0.58, 0.035, -yf - 0.07, -yf - 0.03, 'hell') for s in (-1, 1)]; B_(a, -w, z0 + 0.30, w, z0 + 0.30, 0.04, -yf - 0.07, -yf - 0.03, 'hell_q'); Q_(a, 0, -yf - 0.06, z0 - 0.09, 2 * w + 0.30, 0.18, 0.07, 'hell_q', fase=0.016); blumen(a, -w, w, -yf - 0.11, z0 - 0.03, 10, ('bl_r', 'bl_w'), hoch=0.10, haengt=0.06)
augengaube(84)

# ================================================================ Eckturm (Ursprung Hausecke am Boden, Kragsteine ab 2.35 m)
def kegeldach(a, r, z0, h, art, n=None, muster=None):   # geschweiftes Kegeldach aus Ziegelringen
    st, w, form, dick = ARTEN[art]; k = tauQ(0.92, 1.6); m = max(4, round(h * 1.12 / (st * k))); pr = lambda t: r * (1 - t) ** 1.28 + 0.045
    for j in range(m):
        t0, t1 = j / m, min(1.0, (j + 1.34) / m); r0, r1 = pr(t0), pr(t1); zz0, zz1 = z0 + h * t0, z0 + h * t1; c = max(tauQ(7, 5), round(tau * r0 / (w * k)));
        for i in range(c):
            W_ = tau * (i + (0.5 if j % 2 else 0)) / c; g = tau / c * r0 * 1.02; l = math.hypot(r0 - r1, zz1 - zz0); X_ = V((-math.sin(W_), math.cos(W_), 0)); D = (V((math.cos(W_) * r0, math.sin(W_) * r0, zz0)) - V((math.cos(W_) * r1, math.sin(W_) * r1, zz1))).normalized(); N_ = X_.cross(D); N_ = N_ if N_.z > 0 else -N_; p = V((math.cos(W_) * r1, math.sin(W_) * r1, zz1)); X_ = D.cross(N_) if True else X_; L = M(((X_.x, D.x, N_.x, p.x), (X_.y, D.y, N_.y, p.y), (X_.z, D.z, N_.z, p.z), (0, 0, 0, 1)))
            mt = (muster(i, j) if muster else None) or art; b = bmesh.new(); q = max(0.12, r1 / max(r0, 1e-3)); o = [b.verts.new((-g * q / 2, 0, 0.0)), b.verts.new((g * q / 2, 0, 0.0))]; E = [b.verts.new((u * g, v * l, dick + 0.022 * v)) for u, v in form]; F = [b.verts.new((u * g * 0.98, v * l - 0.003, 0.018 * v - 0.004)) for u, v in form]; f0 = b.faces.new([o[0], o[1]] + E[::-1]); [b.faces.new((E[i_], E[i_ + 1], F[i_ + 1], F[i_])) for i_ in range(len(form) - 1)]; b.normal_update(); f0.normal.z < 0 and bmesh.ops.reverse_faces(b, faces=b.faces); a.nimm(b, mt, L, None, glatt=False)
def eckturm(saat):
    fein.stufe(1.0, 0.34); a = ANFANG('Eckturm', saat, augen=[V((math.cos(w) * r_, math.sin(w) * r_, z)) for r_, z in ((5, 1.7), (9, 1.8), (18, 2.0), (30, 7)) for w in (-pi / 2 + (i - 4) * 0.36 for i in range(9))], winkel=36); R = 0.92; n = tauQ(28, 14)
    a.dreh(RU([(0.0, 2.10), (0.10, 2.12), (0.16, 2.20), (0.14, 2.28), (0.30, 2.40), (0.42, 2.52), (0.42, 2.60), (0.62, 2.72), (0.74, 2.84), (0.74, 2.93), (0.92, 3.04), (1.02, 3.14), (1.02, 3.26), (R, 3.30)]) if PC else [(0, 2.10), (0.16, 2.18), (0.42, 2.56), (0.74, 2.90), (1.02, 3.16), (1.02, 3.26), (R, 3.30)], 'hau', n); a.dreh([(R, 3.28), (R, 5.52)], 'putz_s', n); [a.dreh([(0.0, -0.05), (0.075, -0.03), (0.09, 0.03), (0.03, 0.10), (0, 0.10)], 'gold', 14, T(0, 0, 2.06)) for _ in (0,)]
    for z, h in ((3.30, 0.15), (5.40, 0.18)): a.dreh([(R + 0.01, z), (R + 0.07, z + 0.015), (R + 0.07, z + h - 0.015), (R + 0.01, z + h)], 'fach', n, hart=True)
    W6 = [-pi / 2 + pi / 3 * i for i in range(6)]; W6 = [-pi / 4 + tau * i / 7 for i in range(7)]
    for i, w in enumerate(W6):   # Pfosten und Bogenfenster rundum
        a.lage = T(0, 0, 0, w + pi / 2 + pi / 7) @ T(0, -R, 0); B_(a, 0, 3.45, 0, 5.40, 0.14, -0.055, 0.06, 'fach'); a.lage = T(0, 0, 0, w + pi / 2) @ T(0, -R + 0.02, 0)
        if i in (0, 1, 6, 2, 5): kleinfenster(a, 0, 4.02, 0.40, 0.98, y=-0.03, rund=True); a.quader((0.40, 0.045, 0.24), 'fach_f', T(0, -0.02, 3.62), fase=0.010, grav=dict(b=0.35, h=0.21, z=0.015))
        a.lage = M.Identity(4)
    for i in range(tauQ(21, 14)): w = tau * i / tauQ(21, 14); a.lage = T(0, 0, 0, w + pi / 2) @ T(0, -R, 0); Q_(a, 0, -0.13, 5.44, 0.085, 0.30, 0.12, 'hell', fase=0.012); a.lage = M.Identity(4)
    a.dreh([(R - 0.02, 5.60), (R + 0.30, 5.52), (R + 0.36, 5.56)], 'diele', n); a.dreh([(R + 0.34, 5.52), (R + 0.36, 5.60), (0.75, 6.3), (0.40, 7.2), (0.06, 8.6)], 'schuppe', n); kegeldach(a, R + 0.40, 5.52, 3.05, 'schuppe', muster=lambda i, j: 'ziegel_g' if j in (3, 9) and i % 2 == 0 or j in (4, 10) and i % 2 == 0 else None)
    a.dreh([(0.0, 8.42), (0.09, 8.42), (0.12, 8.50), (0.06, 8.58), (0.045, 8.66), (0.12, 8.76), (0.145, 8.86), (0.11, 8.97), (0.035, 9.04), (0.022, 9.35), (0, 9.60)], 'gold', 20)
    efeu(a, 0, 0, 0.1) if False else None
    for i in range(tauQ(9, 5)): w = -pi / 4 + a.r.uniform(-1.5, 1.5); a.haube((0.24, 0.10, 0.05), 'moos', T((R + 0.08) * math.cos(w), (R + 0.08) * math.sin(w), 3.25, w + pi / 2))
eckturm(85)
# Wetterfahne auf dem Eckturm: dreht sich im Spiel mit dem Wind (Ursprung = Achse unten)
fein.stufe(1.0, 0.34); a = ANFANG('Wetterfahne', 86, beidseitig=True); a.dreh([(0.0, 0.0), (0.018, 0.0), (0.014, 0.42), (0, 0.44)], 'eisen', 8); a.rohr([(-0.34, 0, 0.10), (0.40, 0, 0.10)], 0.010, 'gold', 6); a.platte([(0.40, 0.045), (0.54, 0.10), (0.40, 0.155)], 0, 0.012, 'gold', T(0, 0.006, 0, 0, pi / 2), fase=0); a.platte([(-0.34, 0.10), (-0.46, 0.18), (-0.38, 0.10), (-0.46, 0.02)], 0, 0.012, 'gold', T(0, 0.006, 0, 0, pi / 2), fase=0)
a.platte([(-0.05, 0.13), (0.06, 0.13), (0.13, 0.20), (0.17, 0.30), (0.16, 0.40), (0.22, 0.405), (0.165, 0.44), (0.17, 0.50), (0.13, 0.47), (0.11, 0.53), (0.08, 0.48), (0.05, 0.40), (0.0, 0.32), (-0.08, 0.31), (-0.15, 0.38), (-0.17, 0.52), (-0.26, 0.56), (-0.33, 0.48), (-0.31, 0.36), (-0.25, 0.24), (-0.16, 0.16)], 0, 0.016, 'gold', T(0, 0.008, 0, 0, pi / 2), fase=0.004, unten=True)

# ================================================================ Kamine (Ursprung am Boden unter dem Schornstein, beginnen bei 3.9 m im Haus)
def kamin(n, saat, mat, oben, stein=False):
    fein.stufe(1.0, 0.34); a = ANFANG(n, saat, augen=[V((math.cos(w) * r_, math.sin(w) * r_, z)) for r_, z in ((6, 1.7), (12, 1.8), (24, 4), (4, 6)) for w in (tau * i / 10 for i in range(10))])
    if stein:
        z = 3.9; k = 0
        while z < oben - 0.05:
            h = min(a.r.uniform(0.20, 0.28) * tauQ(1, 1.5), oben - z)
            for i in range(4): l = 0.42 if (i + k) % 2 else 0.30; a.lage = T(0, 0, 0, i * pi / 2); a.quader((l, 0.24, h - 0.010), 'stein', T(0.36 - l / 2 if (i + k) % 2 else -0.36 + l / 2 + 0.0, -0.24, z), fase=0.035, rau=0.012); a.quader((0.72 - l - 0.01, 0.20, h - 0.010), 'stein', T(-0.36 + (0.72 - l) / 2 if (i + k) % 2 else 0.36 - (0.72 - l) / 2, -0.25, z), fase=0.035, rau=0.012) if (0.72 - l) > 0.2 else None; a.lage = M.Identity(4)
            z += h; k += 1
        a.quader((0.56, 0.56, oben - 3.9), 'dunkel', T(0, 0, 3.9), fase=0)
    else:
        a.quader((0.60, 0.60, oben - 3.9), 'klinker', T(0, 0, 3.9), fase=0.006); [a.quader((0.09, 0.09, oben - 4.4), 'klinker', T(x * 0.29, y * 0.29, 4.4), fase=0.008) for x in (-1, 1) for y in (-1, 1)]
        for i in range(tauQ(10, 4)): w = int(a.r.random() * 4); a.lage = T(0, 0, 0, w * pi / 2); Q_(a, a.r.uniform(-0.17, 0.17), -0.30, 4.6 + (oben - 4.9) * a.r.random(), 0.20, 0.05, 0.065, 'backstein', fase=0.010); a.lage = M.Identity(4)
    for b, z, h, mt in ((0.78, 0.0, 0.10, mat), (0.90, 0.10, 0.11, mat), (0.80, 0.21, 0.09, 'hau')): a.quader((b, b, h), mt, T(0, 0, oben + z), fase=0.018, rau=0.004)
    for x in (-0.17, 0.17): a.dreh([(0.0, 0.0), (0.12, 0.0), (0.125, 0.04), (0.098, 0.09), (0.092, 0.30), (0.118, 0.34), (0.118, 0.40), (0.085, 0.40), (0.080, 0.16), (0, 0.16)], 'backstein' if not stein else 'ziegel_g', 16, T(x, 0, oben + 0.29))
    for i in range(3): a.haube((0.2, 0.16, 0.05), 'moos', T(a.r.uniform(-0.3, 0.3), a.r.uniform(-0.3, 0.3), oben + 0.20))
kamin('Kamin_F', 91, 'backstein', 7.35); kamin('Kamin_S', 92, 'hau', 7.55, True)

# ================================================================ Vordach über der Haustür (sitzt an der Türwand, Raster wie sie)
def vordach(kurz, art, saat):
    fein.stufe(1.0, 0.34); a = ANFANG('Vordach_' + kurz, saat, winkel=36); b, t, z1, z0 = 0.98, 0.98, 3.30, 2.70
    for s in (-1, 1):   # geschnitzte Kopfbänder
        x = s * 0.86; Q_(a, x, -0.12, 1.86, 0.13, 0.12, 0.98, 'fach', fase=0.018); a.leiste([(0.12, 1.96), (0.20, 2.05), (0.30, 2.28), (0.52, 2.50), (0.78, 2.62)], RU([(-0.065, -0.05), (-0.065, 0.05), (0.065, 0.05), (0.065, -0.05)]), 'hell', lage=T(x, 0, 0, -pi / 2), glatt=False); Q_(a, x, -0.48, z0 - 0.09, 0.12, 0.86, 0.13, 'fach', fase=0.016); a.dreh([(0, -0.07), (0.07, -0.065), (0.07, 0.065), (0, 0.07)], 'fach', 14, T(x, -0.92, z0 - 0.03, 0, 0, pi / 2)); a.dreh([(0.0, 0), (0.05, 0.0), (0.035, -0.06), (0.045, -0.10), (0, -0.14)][::-1], 'gold', 12, T(x, -0.12, 1.86))
    Q_(a, 0, -0.86, z0 + 0.02, 2 * b + 0.04, 0.11, 0.11, 'fach_q', fase=0.016); a.quader((2 * b - 0.16, 0.035, 0.10), 'fach_z', T(0, -0.93, z0 + 0.03), fase=0.008, grav=dict(b=1.8, h=0.09, z=0.005)); E = Ebene((0, -0.02, z1), (1, 0, 0), (0, -(t + 0.06), z0 + 0.10 - z1)); L = math.hypot(t + 0.06, z1 - z0 - 0.10)
    bahn(a, E, 0, L, 1, -b, b, -0.045, -0.02, 'diele', 'uose'); [bahn(a, E, 0, L + 0.03, tauQ(3, 1), s * b - 0.03, s * b + 0.03, -0.11, 0.055, 'wind') for s in (-1, 1)]
    if art == 'reet':
        class R(Ebene): pass
        q = R((0, 0.0, z1 + 0.02), (1, 0, 0), (0, -(t + 0.04), z0 + 0.10 - z1)); q.L = L; q.lage = E.lage; reetfeld(a, q, -b - 0.06, b + 0.06)
        for s in (-1, 1): bm = bmesh.new(); V_ = [bm.verts.new(E.lage(s_) @ V((s * (b + 0.06), 0, n_))) for s_, n_ in ((0, -0.07), (0, 0.27), (L * 0.6, 0.25), (L, 0.24), (L + 0.0, -0.06))]; f = bm.faces.new(V_); bm.normal_update(); f.normal.x * s < 0 and bmesh.ops.reverse_faces(bm, faces=bm.faces); a.nimm(bm, 'reet', None, 0.55)
    else: decke(a, E, L + 0.05, lambda s: (-b, b), art, (lambda i, j: 'ziegel_g' if j % 2 and i % 3 == 0 else None) if art == 'schuppe' else None, fein_=0.92); [a.haube((0.22, 0.14, 0.05), 'moos', E.lage(L * a.r.uniform(0.5, 0.9), a.r.uniform(-0.8, 0.8), 0.03, True)) for _ in range(tauQ(4, 2))]
for k, art, s in (('Rot', 'ziegel_r', 93), ('Gold', 'ziegel_g', 94), ('Reet', 'reet', 96), ('Schindel', 'schindel', 97)): vordach(k, art, s)

# ================================================================ Türblätter (Ursprung = Angel unten, Blatt nach +x), innen und außen gearbeitet
def tuerblatt(n, saat, mat, bogen, schmuck):
    fein.stufe(1.0, 0.34); a = ANFANG('Tuer_' + n, saat); w = 1.20; k = tauQ(6, 4); b = w / k; h = lambda x: 2.27 if not bogen else (1.96 + 0.36 * math.sqrt(max(0, 1 - ((x - 0.6) / 0.62) ** 2)) if bogen == 1 else 2.02 + 0.27 * math.sqrt(max(0, 1 - ((x - 0.6) / 0.64) ** 4)))
    for i in range(k): x0, x1 = b * i + 0.003, b * (i + 1) - 0.003; P = [(x0, 0.02), (x1, 0.02)] + [(x0 + (x1 - x0) * t, h(x0 + (x1 - x0) * t)) for t in ((1, 0.5, 0) if bogen else (1, 0))]; a.platte(P, -0.025, 0.025, mat, T(0, 0, 0, 0, pi / 2), fase=0.007 if PC else 0, unten=True)
    for s in (-1, 1):
        a.lage = T(0, 0, 0) if s < 0 else T(w, 0, 0, pi); sp = (lambda x: x) if s < 0 else (lambda x: w - x)
        for z in (0.30, 1.72):   # Bänder mit geschmiedeten Enden
            Q_(a, w / 2, -0.036, z - 0.055, w - 0.03, 0.026, 0.11, mat, fase=0.008); e = -1 if s < 0 else 1; x0 = sp(0.0); r_ = 1 if s < 0 else -1; a.leiste([(x0 + r_ * 0.02, z), (x0 + r_ * 0.78, z)], [(-0.020, -0.045), (-0.020, -0.056), (0.020, -0.056), (0.020, -0.045)], 'eisen', glatt=False)
            for q in (-1, 1): a.rohr([(x0 + r_ * 0.70, -0.052, z), (x0 + r_ * 0.84, -0.054, z + q * 0.05), (x0 + r_ * 0.93, -0.054, z + q * 0.11), (x0 + r_ * 0.86, -0.054, z + q * 0.14), (x0 + r_ * 0.82, -0.054, z + q * 0.10)], [0.012, 0.011, 0.010, 0.008, 0.004], 'eisen', 6)
            [niete(a, x0 + r_ * x, -0.056, z, 0.013) for x in (0.10, 0.28, 0.46, 0.64)]
        x = sp(1.08); a.dreh([(0, 0), (0.045, 0), (0.045, 0.010), (0.02, 0.020), (0, 0.022)], 'gold', 14, T(x, -0.026, 1.04, 0, pi / 2)); a.rohr([(x + 0.052 * math.cos(w_), -0.052 - 0.012 * (1 - math.sin(w_)), 0.985 + 0.055 * math.sin(w_)) for w_ in (tau * i / tauQ(16, 8) for i in range(tauQ(17, 9)))], 0.009, 'gold', 7, spitz=False)
        if schmuck == 'fenster':
            z0 = 1.90 if False else 1.10; a.scheibe([(0.6 + 0.19 * math.cos(w_), 1.36 + 0.24 * math.sin(w_)) for w_ in (tau * i / tauQ(20, 12) for i in range(tauQ(20, 12)))], -0.032, 'glas'); a.leiste([(0.6 + 0.20 * math.cos(-w_), 1.36 + 0.25 * math.sin(-w_)) for w_ in (tau * i / tauQ(20, 12) for i in range(tauQ(21, 13)))], [(-0.03, -0.02), (-0.03, -0.058), (0.03, -0.058), (0.03, -0.02)], 'fach', glatt=False); [a.rohr([(0.6 + 0.19 * x_, -0.040, 1.36 - 0.24 * z_), (0.6 - 0.19 * x_, -0.040, 1.36 + 0.24 * z_)], 0.007, 'blei', 5) for x_, z_ in ((0.7, 0.7), (-0.7, 0.7))]
        if schmuck == 'stern' and s < 0: a.platte([(0.6 + (0.20 if i % 2 == 0 else 0.085) * math.sin(pi * i / 5), 1.36 + (0.20 if i % 2 == 0 else 0.085) * math.cos(pi * i / 5)) for i in range(10)][::-1], 0, 0.018, 'gold', T(0, -0.024, 0, 0, pi / 2), fase=0.005)
        if schmuck == 'kranz' and s < 0:
            Rk = 0.21; K_ = [(V((0.6 + (Rk + 0.035 * math.cos(v)) * math.cos(u), -0.060 - 0.035 * math.sin(v), 1.36 + (Rk + 0.035 * math.cos(v)) * math.sin(u))), V((math.cos(u) * math.cos(v) - math.sin(u) * 0.7, -0.9 * math.sin(v) - 0.3, math.sin(u) * math.cos(v) + math.cos(u) * 0.7))) for u, v in ((a.r.uniform(0, tau), a.r.uniform(0, pi)) for _ in range(tauQ(110, 30)))]; a.laub(K_, tauQ(0.085, 0.13), 'efeu', 1, 0.004); a.rohr([(0.6 + Rk * math.cos(u), -0.045, 1.36 + Rk * math.sin(u)) for u in (tau * i / 16 for i in range(17))], 0.022, 'moos', 6, spitz=False); [bluete(a, (0.6 + Rk * math.cos(u), -0.115, 1.36 + Rk * math.sin(u)), (0, -1, 0.1), 0.045, ('bl_r', 'bl_w', 'bl_g')[i % 3]) for i, u in enumerate(tau * i / tauQ(11, 6) for i in range(tauQ(11, 6)))]
        a.lage = M.Identity(4)
    return a
tuerblatt('F', 98, 'laden_t', 2, 'fenster'); tuerblatt('G', 99, 'laden_r', 2, 'kranz'); tuerblatt('S', 100, 'laden_o', 1, 'stern'); tuerblatt('K', 101, 'laden_g', 2, 'kranz'); tuerblatt('B', 102, 'hell', 0, 'fenster')

# ================================================================ Laterne (hängt, schwingt im Spiel) und Arm; Boden, Deckenbalken, Holzstoß
fein.stufe(1.0, 0.34); a = ANFANG('Laternenarm', 103); a.quader((0.13, 0.03, 0.34), 'eisen', T(0, -0.012, -0.20), fase=0.010); a.leiste([(0.0, 0.08), (0.52, 0.10)], [(-0.016, -0.013), (-0.016, 0.013), (0.016, 0.013), (0.016, -0.013)], 'eisen', lage=T(0, 0, 0, -pi / 2), glatt=False); a.rohr(kurve([(0, -0.02, -0.14), (0, -0.22, -0.10), (0, -0.40, 0.02), (0, -0.44, 0.08), (0, -0.36, 0.06), (0, -0.33, 0.0), (0, -0.38, -0.03)], 4), 0.011, 'eisen', 7); a.rohr([(0, -0.52, 0.10), (0, -0.57, 0.12), (0, -0.60, 0.16), (0, -0.57, 0.20), (0, -0.54, 0.17)], [0.012, 0.011, 0.010, 0.008, 0.004], 'eisen', 6); a.dreh([(0, 0), (0.03, 0), (0.03, 0.012), (0, 0.022)], 'gold', 12, T(0, -0.027, 0.08, 0, pi / 2))
a = ANFANG('Laterne', 104); a.rohr([(0.028 * math.cos(t), 0, -0.03 + 0.030 * math.sin(t)) for t in (tau * i / 12 for i in range(13))], 0.007, 'eisen', 6, spitz=False); a.dreh([(0, -0.06), (0.018, -0.06), (0.022, -0.08), (0.05, -0.10), (0.07, -0.13), (0.145, -0.175), (0.15, -0.195), (0.115, -0.20), (0, -0.20)][::-1], 'eisen', 6, eckig=True); a.dreh([(0.0, -0.475), (0.085, -0.475), (0.10, -0.465), (0.10, -0.445), (0, -0.445)], 'eisen', 6, eckig=True); a.dreh([(0.075, -0.445), (0.105, -0.20)], 'glas', 6, eckig=True); [a.rohr([(0.080 * math.cos(w), 0.080 * math.sin(w), -0.45), (0.110 * math.cos(w), 0.110 * math.sin(w), -0.195)], 0.0085, 'eisen', 5, spitz=False) for w in (tau * i / 6 for i in range(6))]; a.dreh([(0, -0.52), (0.018, -0.505), (0.022, -0.49), (0, -0.475)], 'gold', 10)
a = ANFANG('Boden', 105); n = 7
for i in range(n): b = 2 / n; [Q_(a, -1 + b * (i + 0.5), y0 + l / 2, -0.03, b - 0.008, l - 0.008, 0.05 + a.r.uniform(-0.003, 0.0), 'diele_y', fase=0.006) for y0, l in (((-1, 2.0),) if i % 3 == 0 else ((-1, 0.7), (-0.3, 1.3)) if i % 3 == 1 else ((-1, 1.4), (0.4, 0.6)))]
[niete(a, 0, 0, 0) for _ in ()]
for n, l in (('6', 6.0), ('4', 4.0)):   # Deckenbalken über die Breite, mit Kopfbändern
    a = ANFANG('Balken_' + n, 106); Q_(a, 0, 0, 2.98, l - 0.05, 0.19, 0.22, 'fach_q', fase=0.025); [a.leiste([(s * (l / 2 - 0.09), 2.42), (s * (l / 2 - 0.62), 3.0)][::s], [(-0.055, -0.05), (-0.055, 0.05), (0.055, 0.05), (0.055, -0.05)], 'fach', glatt=False) for s in (-1, 1)]; a.quader((0.26, 0.205, 0.17), 'fach_r', T(0, 0, 3.005), fase=0.010, grav=dict(b=0.16, h=0.16, z=0.005, hinten=True))
a = ANFANG('Holzstoss', 107, winkel=36); fein.stufe(1.0, 0.34); [Q_(a, s * 0.86, -0.15, -0.2, 0.07, 0.07, 1.42, 'fach', fase=0.01) for s in (-1, 1)]; Q_(a, 0, -0.15, 0.02, 1.8, 0.24, 0.06, 'fach_q', fase=0.01)
z = 0.15; k = 0
while z < 1.10:
    x = -0.76 + (0.06 if k % 2 else 0); r_ = tauQ(0.062, 0.085)
    while x < 0.80: q = r_ * a.r.uniform(0.82, 1.12); stamm(a, (x, -0.30 + a.r.uniform(-0.02, 0.02), z), (x, -0.01, z), q, enden=(1, 0), n=tauQ(9, 6)); x += 2 * r_ * 1.02
    z += r_ * 1.78; k += 1
E = Ebene((0, 0.0, 1.36), (1, 0, 0), (0, -0.44, -0.16)); bahn(a, E, 0, 0.46, 1, -1.0, 1.0, -0.03, 0.0, 'diele'); decke(a, E, 0.49, lambda s: (-1.0, 1.0), 'schindel', fein_=0.8); [a.haube((0.3, 0.2, 0.06), 'moos', E.lage(0.25, x, 0.03, True)) for x in (-0.6, 0.35)]
# ================================================================ Wachtürme und Turmruine (4 x 4 m im gleichen Raster): unten Bruchstein (S_), oben Fachwerk (F_), dazu diese Teile
def pyramide(a, d, n0, mat, n):   # dunkler Kern unter den Ziegeln, vier Hänge auf Gehrung
    b = bmesh.new(); R = []
    for i in range(n + 1): p = d.lage(d.L * i / n, 0, n0).translation; w = max(0.004, abs(p.y)); R.append([b.verts.new((x * w, y * w, p.z)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for A, B in zip(R, R[1:]): [b.faces.new((A[k], B[k], B[(k + 1) % 4], A[(k + 1) % 4])) for k in range(4)]
    a.nimm(b, mat, None, 0.5)
# Kragkranz: eine Turmseite (Ursprung Wandmitte außen, Höhe Zwischendecke); links um die Ecke herum, rechts stößt die nächste Seite an
fein.stufe(1.0, 0.34); a = ANFANG('T_Kranz', 120, augen=[V((x, -y, z)) for x in (-5, -2, 0, 2, 5) for y, z in ((2.2, -1.5), (5, -1.4), (12, -1.2), (24, 1.0))], winkel=36, blenden=[[(-3, 0.02, -1.2), (3, 0.02, -1.2), (3, 0.02, 1.2), (-3, 0.02, 1.2)]], weit=0.8)
for i in range(6):   # Kragsteine in drei Stufen
    x = -1.85 + 3.7 * i / 5
    for b, t, z, h in ((0.19, 0.15, -0.66, 0.17), (0.215, 0.25, -0.49, 0.16), (0.24, 0.35, -0.33, 0.14)): a.quader((b, t + 0.06, h - 0.008), 'hau', T(x, 0.06 - (t + 0.06) / 2, z), fase=0.030, rau=0.007, teil=tauQ(1, 0))
xl, xr = -2.36, 1.995; xm, lx = (xl + xr) / 2, xr - xl
Q_(a, xm, -0.165, -0.20, lx, 0.39, 0.20, 'fach_q', fase=0.022); Q_(a, xm, -0.165, 0.44, lx, 0.41, 0.09, 'fach_q', fase=0.018)
for i in range(5):   # Brüstung: geschnitzte Felder zwischen Pfosten
    b = lx / 5; x = xl + b * (i + 0.5); a.quader((b - 0.02, 0.05, 0.44), 'fach_f' if i % 2 == 0 else 'fach', T(x, -0.265, 0.0), fase=0.008, **(dict(grav=dict(b=0.62, h=0.36, z=0.04)) if i % 2 == 0 else {})); Q_(a, xl + b * (i + 1) - (0.045 if i == 4 else 0), -0.295, 0.0, 0.095, 0.07, 0.44, 'hell', fase=0.012); [pflock(a, xl + b * (i + 1) - (0.045 if i == 4 else 0), z, y=-0.332) for z in (0.09, 0.35)]
    i % 2 and a.platte([(x * 1.7, z * 1.7) for x, z in (MOND if i == 1 else HERZ)], 0, 0.014, 'gold', T(x, -0.291, 0.235, 0, pi / 2), fase=0.003)
[a.haube((a.r.uniform(0.16, 0.34), 0.16, 0.05), 'moos', T(xl + 0.5 + 1.05 * i + a.r.uniform(-0.2, 0.2), -0.29, 0.52)) for i in range(4)]; a.laub([(V((xl + 0.5 + 1.05 * i + a.r.uniform(-0.2, 0.2), -0.36, 0.50 - 0.05 * k)), V((0, -1, -0.2))) for i in (0, 1, 3) for k in range(tauQ(7, 3))], tauQ(0.075, 0.12), 'efeu', 1, 0.02)
# Helmdach: geschweifte Pyramide über 4 x 4 m (Ursprung Turmmitte auf der Wandkrone), innen Dielendecke mit Balken
HE = Dachform(2.0, 4.70, ye=-0.10)
def helm(kurz, art, saat, muster=None):
    fein.stufe(1.0, 0.34); d = HE; a = ANFANG('T_Helm_' + kurz, saat, winkel=36, augen=[V((math.cos(w) * r_, math.sin(w) * r_, z)) for r_, z in ((3.4, -4.6), (6, -4.5), (11, -4.4), (20, -3.0), (34, 2.5)) for w in (tau * i / 12 for i in range(12))] + [V((x, y, -1.5)) for x in (-1, 0, 1) for y in (-1, 1)]); w_ = lambda s: max(0.05, abs(d.ort(min(s, d.L))[0].y)); pyramide(a, d, -0.035, art, tauQ(12, 5))
    for k in range(4):
        a.lage = T(0, 0, 0, k * pi / 2); decke(a, d, d.L + 0.055, lambda s: (-w_(s), w_(s)), art, muster)
        xe = d.xe; Q_(a, -0.05, -xe + 0.045, -0.27, 2 * xe - 0.10, 0.05, 0.20, 'fach_q', fase=0.012); [Q_(a, -0.33, -1.975 - 0.305 * (j + 0.5), -0.10, 2 * xe - 0.72, 0.30, 0.03, 'diele', fase=0.0) for j in (0, 1)]
        for i in range(6): Q_(a, -1.9 + 0.76 * i, -2.27, -0.21, 0.10, 0.56, 0.11, 'hell', fase=0.012)
        bewuchs(a, d, -1.6, 1.6, tauQ(3, 2), False)
    a.lage = M.Identity(4)
    for k in range(4):   # Gratziegel, unten eine goldene Kugel
        W_ = pi / 4 + k * pi / 2; n = tauQ(17, 9); e = lambda s: (lambda p: V((math.cos(W_) * abs(p.y) * 1.4142, math.sin(W_) * abs(p.y) * 1.4142, p.z + 0.055)))(d.lage(s, 0, 0).translation)
        for i in range(n): s0 = 0.10 + (d.L - 0.08) * i / n; s1 = s0 + (d.L - 0.08) / n * 1.10; a.rohr([e(s0), e(min(s1, d.L + 0.02))], [0.082, 0.108], art, tauQ(10, 6), spitz=False)
        a.dreh([(0, -0.085), (0.05, -0.07), (0.085, -0.02), (0.085, 0.03), (0.05, 0.075), (0, 0.09)], 'gold', tauQ(14, 8), M.Translation(e(d.L) + V((math.cos(W_) * 0.05, math.sin(W_) * 0.05, 0.01))))
    a.dreh([(0.0, 4.50), (0.20, 4.42), (0.23, 4.47), (0.13, 4.62), (0.075, 4.80), (0.06, 4.92), (0.13, 5.02), (0.16, 5.13), (0.12, 5.25), (0.04, 5.33), (0.024, 5.62), (0, 5.84)], 'gold', tauQ(20, 12))
    for i in range(13): b = 3.9 / 13; Q_(a, -1.95 + b * (i + 0.5), 0, 0.0, b - 0.006, 3.9, 0.03, 'diele_y', fase=0.0)
    for y in (-0.95, 0.95): Q_(a, 0, y, -0.20, 3.95, 0.17, 0.20, 'fach_q', fase=0.022)
    Q_(a, 0, 0, -0.18, 0.17, 1.75, 0.18, 'fach', fase=0.020)
helm('Rot', 'ziegel_r', 121); helm('Schuppe', 'schuppe', 122, lambda i, j: 'ziegel_g' if j % 8 == 4 and i % 2 == 0 or (j % 8 in (3, 5) and i % 4 == (0 if j % 8 == 3 else 2)) else None)
# Banner: hängt an einer Stange, Saum bewegt sich im Wind (Ursprung Stange an der Wand)
def banner(n, saat, mat, zeichen):
    fein.stufe(1.0, 0.34); a = ANFANG(n, saat, beidseitig=True); nz = tauQ(18, 9); X = [-0.36, -0.30, -0.2, -0.1, 0, 0.1, 0.2, 0.30, 0.36] if PC else [-0.36, -0.30, -0.12, 0.12, 0.30, 0.36]
    zz = lambda x, t: -0.03 - t * (1.62 + 0.30 * (abs(x) / 0.36)); yy = lambda x, t: -0.17 + 0.022 * math.sin(x * 13 + 0.6) * (0.35 + t) + 0.014 * math.sin(t * 7)
    for q, m in ((range(1, len(X) - 2), mat), ((0, len(X) - 2), 'gold')):
        b = bmesh.new()
        for i in q: G = [[b.verts.new((x, yy(x, j / nz), zz(x, j / nz))) for x in (X[i], X[i + 1])] for j in range(nz + 1)]; [b.faces.new((A[0], B[0], B[1], A[1])) for A, B in zip(G, G[1:])]
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.0005); a.nimm(b, m, None, 0.5)
    a.platte([(x * 3.6, z * 3.6) for x, z in zeichen], 0, 0.010, 'gold', T(0, -0.196, -0.78, 0, pi / 2), fase=0.0, unten=True); a.leiste([(-0.36, -1.955), (0, -1.66), (0.36, -1.955)], [(-0.02, -0.185), (-0.02, -0.160), (0.02, -0.160), (0.02, -0.185)], 'gold', glatt=False)
    a.rohr([(-0.46, -0.17, 0), (0.46, -0.17, 0)], 0.018, 'fach', 8, spitz=False); [a.dreh([(0, -0.04), (0.035, -0.02), (0.035, 0.02), (0, 0.045)], 'gold', 10, T(s * 0.47, -0.17, 0, 0, 0, s * pi / 2)) for s in (-1, 1)]; [a.rohr([(s * 0.30, 0.02, 0.05), (s * 0.30, -0.12, 0.06), (s * 0.30, -0.19, 0.03), (s * 0.30, -0.18, -0.02), (s * 0.30, -0.14, -0.015)], 0.011, 'eisen', 6) for s in (-1, 1)]
banner('T_Banner_R', 123, 'tuch_r', MOND); banner('T_Banner_T', 124, 'tuch_t', HERZ)
# Ruinenkrone: drittes Stockwerk der Turmruine, eingestürzt (Ursprung Turmmitte auf der Mauer darunter)
fein.stufe(1.0, 0.34); a = ANFANG('T_Ruine', 125, winkel=40, augen=[V((math.cos(w) * r_, math.sin(w) * r_, z)) for r_, z in ((4.5, -4.6), (9, -4.4), (18, -3), (34, 3)) for w in (tau * i / 12 for i in range(12))]); oben = lambda x, y: max(0.20, 1.45 + 1.35 * math.cos(math.atan2(y, x) - 2.45) + 0.55 * noise.noise(V((x * 1.1, y * 1.1, 4.0))))
KR = []
for k in range(4):
    L_ = T(0, 0, 0, k * pi / 2); a.lage = L_; z = 0.0; j = 0
    while z < 3.0:
        h = a.r.uniform(0.27, 0.37) * tauQ(1, 1.25); x = -2.06 + (0.0 if j % 2 else -0.0); erst = True
        while x < 1.72:
            w = a.r.uniform(0.34, 0.60) * tauQ(1, 1.25); e = min(1.72, x + w); e = 1.72 if 1.72 - e < 0.20 else e; m_ = L_ @ V(((x + e) / 2, -1.90, 0)); t = oben(m_.x, m_.y)
            if z + h * 0.45 < t: a.quader((e - x + 0.012, 0.33, h + 0.012), 'hau' if a.r.random() < 0.16 else 'stein', T((x + e) / 2, -1.905 + a.r.uniform(-0.03, 0.03), z, a.r.uniform(-0.03, 0.03) * (z + h > t - 0.4) * 3, a.r.uniform(-0.02, 0.02), a.r.uniform(-0.02, 0.02)), fase=0.036, rau=0.016, teil=tauQ(1, 0), f=2.6); z + h * 1.45 >= t and KR.append(tuple(L_ @ V(((x + e) / 2, -1.905, z + h))))
            x = e
        z += h; j += 1
a.lage = M.Identity(4)
for i, p in enumerate(KR):   # Moos und Halme auf der Bruchkante
    if i % 3 == 0: a.haube((a.r.uniform(0.26, 0.42), 0.26, 0.07), 'moos', T(*p, a.r.random() * 3))
    if i % 4 == 1: a.laub([(V(p) + V((a.r.uniform(-0.1, 0.1), a.r.uniform(-0.1, 0.1), 0.03)), V((a.r.uniform(-1, 1), -1, 0.8))) for _ in range(tauQ(7, 3))], tauQ(0.10, 0.16), 'blatt', 1, 0.01)
for p, q, r_ in (((-1.75, 1.75, 2.1), (0.65, -0.35, 3.05), 0.10), ((-1.75, 0.4, 2.2), (0.15, -0.9, 2.55), 0.09), ((-1.78, -1.0, 1.2), (1.6, -1.55, 0.45), 0.10), ((-0.6, 1.78, 2.3), (0.9, 0.2, 1.2), 0.085)): stamm(a, p, q, r_, enden=(1, 1), n=tauQ(12, 7))   # Reste des Dachstuhls
for i in range(tauQ(9, 5)): w = tau * i / tauQ(9, 5); a.rohr([(-1.72 + 0.30 * math.cos(w + t) * (1 + 0.1 * math.sin(3 * t + i)), 1.72 + 0.30 * math.sin(w + t), 2.72 + 0.03 * (i % 3) + 0.03 * math.sin(t * 2 + i)) for t in (0, 0.5, 1.0, 1.5, 2.0)], 0.020, 'hell', 5)   # Krähennest auf der höchsten Ecke
for s, r_, l in (((-0.8, -2.0, 0.1), (0, -1, 0), 2.6), ((2.0, 0.6, 0.1), (1, 0, 0), 1.2), ((-2.0, 0.3, 0.1), (-1, 0, 0), 3.2), ((-0.9, 2.0, 0.1), (0, 1, 0), 2.8)): a.ranke(s, tauQ(0.115, 0.19), 'efeu', l, richt=r_, dicht=tauQ(24, 8), breit=0.20, zweige=3)
import stoffe as _st, teilen; _back = _st.backe; _st.backe = lambda *a, **k: (teilen.folgen(BAUTEN), _back(*a, **k))[1]   # vor dem Backen: gleiche Stücke teilen sich ihren Bildplatz
fertig('NH', 'dorf', 2048 if Q else 4096)
