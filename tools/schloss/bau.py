# Bausatz „Räume“ (SB_…): Wände, Fenster, Türen, Decken und Böden der Schlosszimmer. Raster 2 m (Türwände auch 3 m), Höhe 4 m, Schauseite nach -y.
# Teile mit der Endung _T färbt das Spiel ein (Tapete, Polster). Aufruf: python3 bau.py [schau|backe]
import fein
from fein import *
FEINHEIT = dict(Pfosten=(0.8, 0.42), Gesims=(0.76, 0.42), Gesims3=(0.76, 0.42), Sockel=(0.76, 0.42), Decke=(0.62, 0.32), Fluegel=(0.85, 0.45), Blatt=(0.85, 0.45), Fenster3=(0.9, 0.5))   # Feinheit je Baustein (PC, Brille)
_bau_init = Bau.__init__
def bau_init(s, name, *a, **k): fein.stufe(*FEINHEIT.get(name[3:], (0.8, 0.45))); _bau_init(s, name, *a, **k)
Bau.__init__ = bau_init; PC = not fein.MOBIL; RU = (lambda P, zu=True: rundung(P, 60, zu, 24)) if PC else (lambda P, zu=True: P)
for f in (eiche, eiche_q, schnitz, schnitz_h, fries, tapete, gold, eisen, stein, stein_f, stein_h, dunkel, deckenstern, wappen, ring, samt, stofft, boden_stoffe): f()
SCHARF.update(tapete=0.9, parkett=1.15, fliese=1.15, platten=1.0, eiche=0.9, eiche_q=0.9, wappen=1.3, ring=1.5)
H = 4.0; W0 = 1.25; W1 = 3.62   # Raumhöhe, Oberkante Täfelung, Unterkante Gesims
def taefel(a, x0, x1, felder=2):
    b = x1 - x0; x = (x0 + x1) / 2; a.quader((b, 0.05, 1.2), 'eiche', T(x, -0.025, 0), fase=0); a.leiste([(x0, 0), (x1, 0)], RU([(0, 0), (0, -0.100), (0.125, -0.100), (0.140, -0.090), (0.150, -0.094), (0.168, -0.078), (0.185, -0.062), (0.185, 0)]), 'eiche_q'); a.leiste([(x0, 0), (x1, 0)], RU([(1.115, 0), (1.115, -0.060), (1.130, -0.078), (1.146, -0.070), (1.160, -0.062), (1.178, -0.070), (1.190, -0.108), (1.205, -0.130), (1.225, -0.134), (1.240, -0.120), (1.242, 0)]), 'eiche_q')
    if felder: w = b / felder; [feld(a, x0 + i * w + 0.07, x0 + (i + 1) * w - 0.07, 0.24, 1.09, -0.05) for i in range(felder)]
a = Bau('SB_Sockel', 1, vorn=1); taefel(a, -1, 1)
a = Bau('SB_Tapete_T', 2, vorn=1); wandflaeche(a, -1, 1, W0 - 0.03, W1 + 0.05, 'tapete')
a = Bau('SB_Gesims', 3, vorn=1, haengt=0.0)
def gesims(a, b=2.0):
    a.leiste([(-b / 2, 0), (b / 2, 0)], RU([(3.595, 0), (3.595, -0.040), (3.610, -0.056), (3.628, -0.052), (3.645, -0.050), (3.645, 0)]), 'eiche_q'); a.leiste([(-b / 2, 0), (b / 2, 0)], RU([(3.643, 0), (3.643, -0.060), (3.650, -0.070), (3.662, -0.070), (3.669, -0.060), (3.669, 0)]), 'gold'); n = round(b / 0.2)
    for i in range(n):
        x = -b / 2 + b * (i + 0.5) / n
        if PC: stueck(a, lambda: a.leiste([(x - 0.045, 0), (x + 0.045, 0)], RU([(3.692, -0.015), (3.692, -0.050), (3.706, -0.062), (3.722, -0.058), (3.745, -0.078), (3.770, -0.112), (3.792, -0.118), (3.792, -0.015)]), 'eiche')); stueck(a, lambda: niete(a, (x, -0.060, 3.712), 0.013, 'gold', None, 0.7, 8))
        else: a.quader((0.09, 0.09, 0.09), 'eiche', T(x, -0.06, 3.70), fase=0)
    a.quader((b, 0.04, 0.13), 'eiche_q', T(0, -0.02, 3.67), fase=0); a.leiste([(-b / 2, 0), (b / 2, 0)], RU([(3.79, 0.0), (3.79, -0.150), (3.802, -0.168), (3.822, -0.168), (3.836, -0.158), (3.850, -0.172), (3.890, -0.192), (3.930, -0.232), (3.952, -0.268), (3.965, -0.272), (3.975, -0.286), (4.0, -0.290), (4.0, 0.0)]), 'eiche_q')
gesims(a)
a = Bau('SB_Gesims3', 4, vorn=1); gesims(a, 3.0)
a = Bau('SB_Pfosten', 5, vorn=1)
a.quader((0.30, 0.15, 0.20), 'eiche', T(0, -0.075, 0), fase=0.025); a.quader((0.25, 0.12, 1.02), 'eiche', T(0, -0.06, 0.18), fase=0.02); a.quader((0.30, 0.16, 0.07), 'eiche_q', T(0, -0.08, 1.18), fase=0.02); a.quader((0.20, 0.09, 2.05), 'schnitz_h', T(0, -0.045, 1.24), fase=0.015, grav=dict(b=0.20, h=1.0, z=0.02)); a.G[-6:] = [[(u, v * 1.0) for u, v in g] for g in a.G[-6:]]
a.quader((0.26, 0.12, 0.05), 'gold', T(0, -0.06, 3.26), fase=0.015); a.quader((0.24, 0.13, 0.30), 'eiche', T(0, -0.065, 3.30), fase=0.02, keil=(1.15, 1.5)); [schnecke(a, sx * 0.092, -0.148, 3.500, 0.058, sx, 'gold', 0.015, 1.5) for sx in (-1, 1)]; blattwerk(a, (0, -0.128, 3.315), 0.20, 0.13, 'gold', None, 0.30); PC and [blattwerk(a, (0, 0, 0), 0.15, 0.075, 'gold', T(sx * 0.075, -0.125, 3.315, 0, 0, sx * 0.42), 0.25) for sx in (-1, 1)]; a.quader((0.32, 0.22, 0.06), 'eiche_q', T(0, -0.11, 3.58), fase=0.02); a.leiste([(-0.16, 3.62), (0.16, 3.62)], RU([(0, 0), (0, -0.215), (0.018, -0.232), (0.036, -0.224), (0.16, -0.250), (0.195, -0.278), (0.22, -0.320), (0.235, -0.328), (0.30, -0.345), (0.38, -0.35), (0.38, 0)]), 'eiche_q')
if PC:   # Halbstäbe seitlich am Schaft und ein Schildchen mit Raute
    for sx in (-1, 1): a.dreh([(0.0, 0.215), (0.013, 0.228), (0.013, 1.165), (0.0, 1.178)], 'eiche_q', 8, T(sx * 0.100, -0.116, 0)); a.dreh([(0.0, 1.27), (0.011, 1.283), (0.011, 3.235), (0.0, 3.248)], 'gold', 8, T(sx * 0.098, -0.086, 0))
    feld(a, -0.082, 0.082, 0.30, 1.08, -0.118, mat='eiche', holz='eiche_q', br=0.020, vor=0.012)
a = Bau('SB_Ecke', 6, vorn=1); a.lage = T(0, 0, 0, 0); a.quader((0.20, 0.20, 3.7), 'eiche', T(0.10, -0.10, 0), fase=0.03); a.quader((0.26, 0.26, 0.20), 'eiche', T(0.13, -0.13, 0), fase=0.03); a.quader((0.25, 0.25, 0.06), 'eiche_q', T(0.125, -0.125, 1.18), fase=0.02); a.quader((0.25, 0.25, 0.05), 'gold', T(0.125, -0.125, 3.3), fase=0.015)
# ---- Türwand 3 m: Steinrahmen mit Wappen, Öffnung 1,90 × 2,95 (Spitzbogen)
TW, TK, TS = 0.95, 2.0, 2.95; bo3 = spitzbogen(TW, 0, TK, TS, 16 if PC else 9)
a = Bau('SB_Tuerwand3', 7, vorn=1)
for sx in (-1, 1): a.quader((0.30, 0.05, 1.2), 'eiche', T(sx * 1.36, -0.025, 0), fase=0); a.quader((0.30, 0.10, 0.17), 'eiche_q', T(sx * 1.36, -0.05, 0), fase=0.025); a.quader((0.30, 0.13, 0.055), 'eiche_q', T(sx * 1.36, -0.065, 1.185), fase=0.02); a.quader((0.36, 0.24, 0.30), 'stein', T(sx * 1.08, -0.10, 0), fase=0.04); a.quader((0.30, 0.20, 0.08), 'stein', T(sx * 1.08, -0.08, 1.95), fase=0.025)
bogenrahmen(a, bo3, 0.0, 0.26, 0.15); a.quader((0.34, 0.20, 0.40), 'stein', T(0, -0.10, 2.90), fase=0.04, keil=(1.25, 1.1)); a.scheibe(kreis(0.20, 0, 3.13, 40 if PC else 18), -0.225, 'wappen'); a.leiste(kreis(0.20, 0, 3.13, 40 if PC else 18), RU([(0.010, -0.19), (0.012, -0.228), (0.002, -0.250), (-0.016, -0.252), (-0.030, -0.238), (-0.030, -0.19)]), 'gold', zu_=True); PC and perlen(a, [(0.222 * math.cos(tau * i / 34), -0.215, 3.13 + 0.222 * math.sin(tau * i / 34)) for i in range(34)], 0.010)
for sx in (-1, 1): schnecke(a, sx * 0.315, -0.150, 3.075, 0.100, sx, 'gold', 0.021, 1.6); blattwerk(a, (0, 0, 0), 0.32, 0.13, 'gold', T(sx * 0.36, -0.135, 3.09, 0, 0, sx * 1.30), 0.30); blattwerk(a, (0, -0.205, 0.045), 0.23, 0.22, 'stein', T(sx * 1.08, 0, 0), 0.25) if PC else None
def tapete_bogen(a, bo, b): merk(a); a.wandloch(bo, -b, b, W0 - 0.03, W1 + 0.05, 0.0, 'tapete'); gbild(a)
a = Bau('SB_Tuerwand3_T', 8, vorn=1); tapete_bogen(a, [(x * 1.12, max(z, W0 - 0.03)) for x, z in spitzbogen(TW, W0 - 0.03, TK, TS + 0.08, 9)], 1.5)
# ---- Türwand 2 m: Holzrahmen, Öffnung 1,20 × 2,45
TW2, TK2, TS2 = 0.60, 1.80, 2.45; bo2 = spitzbogen(TW2, 0, TK2, TS2, 14 if PC else 8)
a = Bau('SB_Tuerwand2', 9, vorn=1); taefel(a, 0.78, 1.0, 0); taefel(a, -1.0, -0.78, 0); bogenrahmen(a, bo2, 0.0, 0.20, 0.10, 'eiche'); [a.quader((0.26, 0.16, 0.24), 'eiche', T(sx * 0.70, -0.06, 0), fase=0.03) for sx in (-1, 1)]; [(schnecke(a, sx * 0.15, -0.095, 2.72, 0.085, sx, 'gold', 0.018, 1.6), blattwerk(a, (0, 0, 0), 0.26, 0.10, 'gold', T(sx * 0.19, -0.085, 2.72, 0, 0, sx * 1.35), 0.3)) for sx in (-1, 1)]; blattwerk(a, (0, -0.090, 2.665), 0.20, 0.13, 'gold', None, 0.4)
a.quader((0.92, 0.05, 0.30), 'eiche', T(0, -0.025, 2.88), fase=0.02); a.leiste([(-0.46, 2.88), (0.46, 2.88), (0.46, 3.18), (-0.46, 3.18)][::-1], RU([(0.02, -0.02), (0.022, -0.062), (0.010, -0.080), (-0.008, -0.082), (-0.022, -0.070), (-0.034, -0.068), (-0.036, -0.02)]), 'gold', zu_=True)   # Namensschild
a = Bau('SB_Tuerwand2_T', 10, vorn=1); tapete_bogen(a, [(x * 1.2, z) for x, z in spitzbogen(TW2, W0 - 0.03, TK2, TS2 + 0.08, 8)], 1.0)
# ---- Fenster 2 m (über der Täfelung) und großes Fenster 3 m mit Sitzbank
from bau_teile import masswerk
def fenster(a, w, z0, k, s, tief, mat='eiche', br=0.17):
    bo = spitzbogen(w, z0, k, s, 16 if PC else 9); a.leiste(bo, [(0.004, tief), (0.004, 0.10), (0.04, 0.10), (0.04, tief)], 'stein', glatt=False); bogenrahmen(a, bo, 0.0, br, 0.09, mat); a.quader((2 * w + 0.5, tief + 0.14, 0.07), 'eiche_q', T(0, tief / 2 - 0.07, z0 - 0.06), fase=0.02); masswerk(a, w, z0, k, s, tief - 0.07, mat); a.leiste(bo, [(-0.045, tief - 0.10), (0, tief - 0.10), (0, tief - 0.02), (-0.045, tief - 0.02)], mat, glatt=False)
a = Bau('SB_Fenster2', 11, vorn=1); fenster(a, 0.62, 1.32, 2.45, 3.30, 0.26)
a = Bau('SB_Fenster2_T', 12, vorn=1); tapete_bogen(a, [(x * 1.12, z) for x, z in spitzbogen(0.62, 1.30, 2.45, 3.36, 9)], 1.0)
a = Bau('SB_Fenster3', 13, vorn=1); fenster(a, 1.12, 0.56, 2.30, 3.42, 0.55, br=0.20); [taefel(a, s0, s1, 0) for s0, s1 in ((-1.5, -1.30), (1.30, 1.5))]; a.quader((2.6, 0.06, 0.5), 'eiche', T(0, -0.03, 0), fase=0.02); [feld(a, x - 0.42, x + 0.42, 0.06, 0.46, -0.06, br=0.035) for x in (-0.86, 0, 0.86)]
a = Bau('SB_Fenster3_T', 14, vorn=1); tapete_bogen(a, [(x * 1.1, z) for x, z in spitzbogen(1.12, W0 - 0.03, 2.30, 3.50, 9)], 1.5)
a = Bau('SB_Fensterkissen_T', 15); [polster(a, 0.70, 0.46, 0.12, 'stofft', T(x, 0.22, 0.575), kedermat='stofft', knopf=((0.35, 0), (-0.35, 0)) if PC else (), n=16) for x in (-0.705, 0, 0.705)]; [polster(a, 0.42, 0.40, 0.13, 'stofft', T(sx * 0.84, 0.325, 0.70) @ T(0, 0, 0, sx * 0.25) @ T(0, 0.02, 0.17, 0, pi / 2 - 0.30) @ T(0, 0, -0.065), kedermat='stofft', n=14) for sx in (-1, 1)]
# ---- Decken (Ursprung oben, hängen nach unten)
a = Bau('SB_Decke', 16, haengt=4.0)
for sx in (-1, 1): a.quader((0.10, 2.0, 0.17), 'eiche', T(sx * 0.95, 0, -0.17), fase=0.0); a.quader((1.8, 0.10, 0.17), 'eiche_q', T(0, sx * 0.95, -0.17), fase=0.0)
a.leiste([(-0.90, -0.90), (0.90, -0.90), (0.90, 0.90), (-0.90, 0.90)][::-1], RU([(0.0, 0.17), (-0.022, 0.166), (-0.036, 0.142), (-0.040, 0.120), (-0.052, 0.112), (-0.060, 0.088), (-0.085, 0.066), (-0.098, 0.030), (-0.10, 0.0), (0.0, 0.0)]), 'eiche_q', zu_=True, lage=T(0, 0, 0, 0, -pi / 2)); PC and a.leiste([(-0.80, -0.80), (0.80, -0.80), (0.80, 0.80), (-0.80, 0.80)][::-1], RU([(0.012, 0.0), (0.012, 0.022), (0.004, 0.032), (-0.006, 0.030), (-0.012, 0.018), (-0.012, 0.0)]), 'gold', zu_=True, lage=T(0, 0, 0, 0, -pi / 2))
a.nimm((lambda b: b)((lambda b: (bmesh.ops.create_grid(b, x_segments=3, y_segments=3, size=0.82), b)[1])(bmesh.new())), 'deckenstern', T(0, 0, -0.01, 0, pi)); k = len(a.F) - 9
for i in range(k, len(a.F)): a.G[i] = [(a.P[j].x / 1.64 + 0.5, a.P[j].y / 1.64 + 0.5) for j in a.F[i]]
for sx in (-1, 1):
    for sy in (-1, 1): a.dreh([(0.090, 0.0), (0.086, -0.014), (0.070, -0.020), (0.060, -0.017), (0.050, -0.022), (0.046, -0.036), (0.026, -0.052), (0.016, -0.054), (0.014, -0.066), (0.0, -0.074)] if PC else [(0.085, 0.0), (0.04, -0.035), (0.0, -0.06)], 'gold', 12, T(sx * 0.955, sy * 0.955, -0.17), kante=(lambda w: 1 - 0.13 * (0.5 + 0.5 * math.cos(w * 8))) if PC else None)
a = Bau('SB_Balkendecke', 17, haengt=4.0)
for i in range(8): a.quader((0.246, 2.0, 0.04), 'eiche', T(-0.875 + i * 0.25, 0, -0.04), fase=0.008)
a.quader((0.18, 2.0, 0.24), 'eiche', T(0, 0, -0.27), fase=0.022); PC and [a.rohr([(sx * 0.091, -0.86, -0.205), (sx * 0.091, 0.86, -0.205)], 0.008, 'gold', 6) for sx in (-1, 1)]; PC and [stueck(a, lambda: niete(a, (0, 0, 0), 0.030, 'eisen', T(sx * 0.094, sy * 0.95, -0.15, sx * pi / 2), 0.6, 8)) for sx in (-1, 1) for sy in (-1, 1)]; a.quader((2.0, 0.10, 0.12), 'eiche_q', T(0, -0.95, -0.15), fase=0.02); a.quader((2.0, 0.10, 0.12), 'eiche_q', T(0, 0.95, -0.15), fase=0.02)
# ---- Böden 2 × 2 m
for i, (n, m) in enumerate((('Parkett', 'parkett'), ('Fliesen', 'fliese'), ('Platten', 'platten'))): a = Bau('SB_' + n, 20 + i, dichte=1.1); boden(a, -1, 1, -1, 1, m, kachel=1.0 if m == 'fliese' else 2.0)
# ---- Schwelle und Laibung eines Durchgangs (1 m tief, wird gestreckt): von y = 0 nach +y
def laibung(a, bo, w):   # liegt 6 mm hinter dem Steinrahmen (sonst flimmern die deckungsgleichen Flächen); die Schwelle greift an beiden Enden unter die Böden
    a.leiste(bo, [(0.006, 1.0), (0.006, 0.0), (0.03, 0.0), (0.03, 1.0)], 'stein', glatt=True, deckel=False); boden(a, -w - 0.006, w + 0.006, -0.03, 1.03, 'platten', 2, z=0.004); a.quader((2 * w + 0.012, 1.06, 0.03), 'stein', T(0, 0.5, -0.0275), fase=0)
a = Bau('SB_Laibung3', 24, augen=[(x, y, z) for x in (-0.6, 0, 0.6) for y in (-1, 0.1, 0.5, 0.9, 2) for z in (0.6, 1.5, 2.2)]); laibung(a, bo3, TW)
a = Bau('SB_Laibung2', 25, augen=[(x, y, z) for x in (-0.4, 0, 0.4) for y in (-1, 0.1, 0.5, 0.9, 2) for z in (0.6, 1.4, 1.9)]); laibung(a, bo2, TW2)
# ---- Türblätter: Angel bei x = 0, Dicke um y = 0, beide Seiten gleich
def halbbogen(w, k, s, n=16 if PC else 8): return [(x + w, z) for x, z in spitzbogen(w, 0, k, s, n) if x <= 1e-6]
def tuerblatt(a, um, br, bretter, k, s, rune, griffx, bandz, ganz=False):
    from bisect import bisect
    P = [(x, z) for x, z in um]; top = lambda x: next((za + (zb - za) * (x - xa) / (xb - xa) for (xa, za), (xb, zb) in zip(P, P[1:]) if xb > xa + 1e-9 and xa - 1e-6 <= x <= xb + 1e-6), P[-1][1]); F = T(0, 0, 0, 0, pi / 2)
    for i in range(bretter):
        x0, x1 = br * i / bretter + 0.004, br * (i + 1) / bretter - 0.004; m = [x0 + (x1 - x0) * j / 3 for j in range(4)]; U = [(x0, 0.02), (x1, 0.02)] + [(x, top(x) - 0.012) for x in m[::-1]]; a.platte(U, -0.028, 0.028, 'eiche', F, fase=0.008); a.platte([(x, z) for x, z in U][::-1], 0.028, -0.028, 'eiche', F, fase=0.008)
    for sy in (-1, 1):
        L = T(0, 0, 0) if sy < 0 else T(br, 0, 0, pi); f = (lambda x: x) if sy < 0 else (lambda x: br - x)
        a.leiste([(f(x), z - (0.0 if z < 0.03 else 0.012)) for x, z in (P + ([(br, 0.02)] if not ganz else []))][::1 if sy < 0 else -1] if True else [], RU([(-0.075, -0.02), (-0.076, -0.040), (-0.062, -0.050), (-0.050, -0.045), (-0.040, -0.054), (-0.012, -0.056), (-0.004, -0.046), (-0.004, -0.02)]), 'eiche', lage=L)
        a.quader((br - 0.1, 0.03, 0.13), 'eiche_q', L @ T(br / 2, -0.035, 0.06), fase=0.012); a.quader((br - 0.1, 0.03, 0.10), 'eiche_q', L @ T(br / 2, -0.035, 1.02), fase=0.012)
        feld(a if sy < 0 else Spiegel(a, L), f(0.14) if sy < 0 else 0.14, br - 0.14, 0.24, 0.98, -0.028, br=0.03, vor=0.02)
        for z in bandz:   # Eisenbänder von der Angel her
            q = L @ (T(0, -0.048, z) if sy < 0 else T(br, -0.048, z) @ M.Diagonal((-1, 1, 1, 1))); l = br * 0.72; so = 0.30 if ganz else 0.62; a.rohr([(0.0, 0, 0), (l * 0.5, 0, 0), (l, 0, 0)], [0.0125, 0.0115, 0.009], 'eisen', 5, q, flach=2.7); [a.rohr([(l * so, 0, 0)] + [(l * so + 0.10 * math.cos(-pi / 2 + t) * 1.0, 0, sz * (0.085 + 0.085 * math.sin(-pi / 2 + t))) for t in ((0.35, 0.7, 1.1, 1.5, 1.9, 2.3, 2.7, 3.1, 3.5, 3.9) if PC else (0.6, 1.4, 2.4, 3.4))], [0.0085 - 0.0045 * j_ / (10 if PC else 4) for j_ in range(11 if PC else 5)], 'eisen', 6, q, flach=2.0) for sz in (-1, 1)]; [a.dreh([(0.018, 0), (0.016, 0.007), (0.009, 0.014), (0, 0.016)], 'eisen', 9, q @ T(x * l, -0.014, 0, 0, pi / 2)) for x in ((0.08, 0.27, 0.46, 0.66, 0.88) if PC else (0.12, 0.38, 0.86))]
        gx = griffx if sy < 0 else br - griffx; a.quader((0.09, 0.02, 0.26), 'gold', L @ T(gx, -0.055, 1.13), fase=0.008); a.rohr([(gx + 0.055 * math.sin(t), -0.085, 1.235 - 0.06 + 0.055 * math.cos(t)) for t in (tau * i / (28 if PC else 12) for i in range(29 if PC else 13))], [0.0085 + 0.0045 * (0.5 - 0.5 * math.cos(tau * i / (28 if PC else 12))) for i in range(29 if PC else 13)], 'gold', 8, L); PC and [niete(a, (gx + dx, -0.065, 1.13 + dz), 0.010, 'gold', L, 0.7, 8) for dx in (-0.033, 0.033) for dz in (0.012, 0.248)]; a.dreh([(0.028, 0), (0.030, 0.006), (0.022, 0.012), (0.022, 0.026), (0.016, 0.034), (0, 0.037)], 'gold', 12, L @ T(gx, -0.06, 1.235, 0, pi / 2))
        rx = rune if sy < 0 else br - rune; c = kreis(0.165, rx, 1.60, 40 if PC else 18)[::-1]; a.scheibe(c, -0.052, 'ring', L); a.leiste(c[::-1], RU([(0.010, -0.02), (0.012, -0.052), (0.002, -0.068), (-0.014, -0.070), (-0.026, -0.060), (-0.026, -0.02)]), 'gold', zu_=True, lage=L); PC and perlen(a, [(rx + 0.187 * math.cos(tau * i / 32), -0.050, 1.60 + 0.187 * math.sin(tau * i / 32)) for i in range(32)], 0.0085, 'gold', L)
class Spiegel:   # Baustein mit vorgeschalteter Lage
    def __init__(s, a, L): s.a, s.L = a, L
    def leiste(s, w, p, m, **k): return s.a.leiste(w, p, m, lage=s.L, **k)
    def quader(s, g, m, l, **k): return s.a.quader(g, m, s.L @ l, **k)
a = Bau('SB_Fluegel', 26, dichte=1.15); tuerblatt(a, halbbogen(0.945, TK, TS), 0.94, 5, TK, TS, 0.47, 0.84, (0.62, 2.05))
a = Bau('SB_Blatt', 27, dichte=1.15); tuerblatt(a, [(x + 0.595, z) for x, z in spitzbogen(0.595, 0, TK2, TS2, 8)], 1.19, 6, TK2, TS2, 0.595, 1.08, (0.55, 1.88), True)
def schauraum():
    def wand(l):
        for x, t in ((-4.5, 'w'), (-2.5, 'f'), (0, 't3'), (2.5, 't2'), (4.5, 'w')):
            L = l @ T(x, 0, 0)
            if t in 'wf': stelle('SB_Sockel', L)
            stelle('SB_Gesims3' if t == 't3' else 'SB_Gesims', L); [stelle('SB_Pfosten', l @ T(x + q, 0, 0)) for q in ((1.5,) if t == 't3' else (1.0,))]
            for n in {'w': ('SB_Tapete_T',), 'f': ('SB_Fenster2', 'SB_Fenster2_T'), 't3': ('SB_Tuerwand3', 'SB_Tuerwand3_T'), 't2': ('SB_Tuerwand2', 'SB_Tuerwand2_T')}[t]: stelle(n, L)
        stelle('SB_Fluegel', l @ T(-0.945, 0.04, 0, -0.9)); stelle('SB_Fluegel', l @ T(0.945, 0.04, 0, 0) @ M.Diagonal((-1, 1, 1, 1))); stelle('SB_Blatt', l @ T(1.905, 0.04, 0, 0)); stelle('SB_Laibung3', l)
    wand(T()); L = T(-5.5, -5, 0, pi / 2)
    for x in (-4, -2): stelle('SB_Sockel', L @ T(-x - 1 - 5 + 5, 0, 0)); stelle('SB_Tapete_T', L @ T(-x - 1, 0, 0)); stelle('SB_Gesims', L @ T(-x - 1, 0, 0))
    for i in range(5):
        for j in range(4): stelle(('SB_Parkett', 'SB_Fliesen', 'SB_Platten')[min(2, i // 2)], T(-4.4 + 2 * i, -1 - 2 * j, 0)); stelle('SB_Decke' if i < 3 else 'SB_Balkendecke', T(-4.4 + 2 * i, -1 - 2 * j, H))
    stelle('SB_Fenster3', T(5.5, -3, 0, -pi / 2)); stelle('SB_Fenster3_T', T(5.5, -3, 0, -pi / 2)); stelle('SB_Fensterkissen_T', T(5.5, -3, 0, -pi / 2))
if __name__ == '__main__': fertig('SB', 'sb', probe_=lambda: (probe('sb_probe.jpg', schauraum, (0.5, -7.4, 1.75), (0, 0, 1.9)), foto(ZIEL + '/sb_probe2.jpg', (-1.5, -2.6, 1.7), (1.4, 0, 1.6), 1000, 640, 6, 30)))
