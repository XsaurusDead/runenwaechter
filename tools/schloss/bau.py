# Bausatz „Räume“ (SB_…): Wände, Fenster, Türen, Decken und Böden der Schlosszimmer. Raster 2 m (Türwände auch 3 m), Höhe 4 m, Schauseite nach -y.
# Teile mit der Endung _T färbt das Spiel ein (Tapete, Polster). Aufruf: python3 bau.py [schau|backe]
from stoffe import *
for f in (eiche, eiche_q, schnitz, schnitz_h, fries, tapete, gold, eisen, stein, stein_f, stein_h, dunkel, deckenstern, wappen, ring, samt, stofft, boden_stoffe): f()
SCHARF.update(tapete=0.9, parkett=1.15, fliese=1.15, platten=1.0, eiche=0.9, eiche_q=0.9, wappen=1.3, ring=1.5)
H = 4.0; W0 = 1.25; W1 = 3.62   # Raumhöhe, Oberkante Täfelung, Unterkante Gesims
def taefel(a, x0, x1, felder=2):
    b = x1 - x0; x = (x0 + x1) / 2; a.quader((b, 0.05, 1.2), 'eiche', T(x, -0.025, 0), fase=0); a.quader((b, 0.10, 0.17), 'eiche_q', T(x, -0.05, 0), fase=0.025); a.quader((b, 0.075, 0.05), 'eiche_q', T(x, -0.0375, 1.12), fase=0.015); a.quader((b, 0.13, 0.055), 'eiche_q', T(x, -0.065, 1.185), fase=0.02)
    if felder: w = b / felder; [feld(a, x0 + i * w + 0.07, x0 + (i + 1) * w - 0.07, 0.24, 1.09, -0.05) for i in range(felder)]
a = Bau('SB_Sockel', 1, vorn=1); taefel(a, -1, 1)
a = Bau('SB_Tapete_T', 2, vorn=1); wandflaeche(a, -1, 1, W0 - 0.03, W1 + 0.05, 'tapete')
a = Bau('SB_Gesims', 3, vorn=1, haengt=0.0)
def gesims(a, b=2.0):
    a.quader((b, 0.05, 0.07), 'eiche_q', T(0, -0.025, 3.60), fase=0.015); a.quader((b, 0.035, 0.022), 'gold', T(0, -0.055, 3.645), fase=0.008); n = round(b / 0.2)
    for i in range(n): a.quader((0.10, 0.09, 0.09), 'eiche', T(-b / 2 + b * (i + 0.5) / n, -0.06, 3.70), fase=0.012)
    a.quader((b, 0.04, 0.13), 'eiche_q', T(0, -0.02, 3.67), fase=0); a.quader((b, 0.17, 0.05), 'eiche_q', T(0, -0.085, 3.79), fase=0.015); a.leiste([(-b / 2, 3.84), (b / 2, 3.84)], [(0.0, 0.0), (0.0, -0.17), (0.05, -0.19), (0.11, -0.27), (0.16, -0.29), (0.16, 0.0)], 'eiche_q', glatt=False)
gesims(a)
a = Bau('SB_Gesims3', 4, vorn=1); gesims(a, 3.0)
a = Bau('SB_Pfosten', 5, vorn=1)
a.quader((0.30, 0.15, 0.20), 'eiche', T(0, -0.075, 0), fase=0.025); a.quader((0.25, 0.12, 1.02), 'eiche', T(0, -0.06, 0.18), fase=0.02); a.quader((0.30, 0.16, 0.07), 'eiche_q', T(0, -0.08, 1.18), fase=0.02); a.quader((0.20, 0.09, 2.05), 'schnitz_h', T(0, -0.045, 1.24), fase=0.015, grav=dict(b=0.20, h=1.0, z=0.02)); a.G[-6:] = [[(u, v * 1.0) for u, v in g] for g in a.G[-6:]]
a.quader((0.26, 0.12, 0.05), 'gold', T(0, -0.06, 3.26), fase=0.015); a.quader((0.24, 0.13, 0.30), 'eiche', T(0, -0.065, 3.30), fase=0.02, keil=(1.15, 1.5)); [volute(a, sx * 0.085, -0.14, 3.42, 0.055, sx, dick=0.016) for sx in (-1, 1)]; a.quader((0.32, 0.22, 0.06), 'eiche_q', T(0, -0.11, 3.58), fase=0.02); a.leiste([(-0.16, 3.62), (0.16, 3.62)], [(0, 0), (0, -0.22), (0.17, -0.25), (0.22, -0.33), (0.38, -0.35), (0.38, 0)], 'eiche_q', glatt=False)
a = Bau('SB_Ecke', 6, vorn=1); a.lage = T(0, 0, 0, 0); a.quader((0.20, 0.20, 3.7), 'eiche', T(0.10, -0.10, 0), fase=0.03); a.quader((0.26, 0.26, 0.20), 'eiche', T(0.13, -0.13, 0), fase=0.03); a.quader((0.25, 0.25, 0.06), 'eiche_q', T(0.125, -0.125, 1.18), fase=0.02); a.quader((0.25, 0.25, 0.05), 'gold', T(0.125, -0.125, 3.3), fase=0.015)
# ---- Türwand 3 m: Steinrahmen mit Wappen, Öffnung 1,90 × 2,95 (Spitzbogen)
TW, TK, TS = 0.95, 2.0, 2.95; bo3 = spitzbogen(TW, 0, TK, TS, 9)
a = Bau('SB_Tuerwand3', 7, vorn=1)
for sx in (-1, 1): a.quader((0.30, 0.05, 1.2), 'eiche', T(sx * 1.36, -0.025, 0), fase=0); a.quader((0.30, 0.10, 0.17), 'eiche_q', T(sx * 1.36, -0.05, 0), fase=0.025); a.quader((0.30, 0.13, 0.055), 'eiche_q', T(sx * 1.36, -0.065, 1.185), fase=0.02); a.quader((0.36, 0.24, 0.30), 'stein', T(sx * 1.08, -0.10, 0), fase=0.04); a.quader((0.30, 0.20, 0.08), 'stein', T(sx * 1.08, -0.08, 1.95), fase=0.025)
bogenrahmen(a, bo3, 0.0, 0.26, 0.15); a.quader((0.34, 0.20, 0.40), 'stein', T(0, -0.10, 2.90), fase=0.04, keil=(1.25, 1.1)); a.scheibe([(0.20 * math.cos(tau * i / 20), 3.13 + 0.20 * math.sin(tau * i / 20)) for i in range(20)], -0.225, 'wappen'); a.leiste([(0.20 * math.cos(tau * i / 20), 3.13 + 0.20 * math.sin(tau * i / 20)) for i in range(20)], [(0, -0.19), (0, -0.245), (-0.03, -0.245), (-0.03, -0.19)], 'gold', zu_=True)
def tapete_bogen(a, bo, b): merk(a); a.wandloch(bo, -b, b, W0 - 0.03, W1 + 0.05, 0.0, 'tapete'); gbild(a)
a = Bau('SB_Tuerwand3_T', 8, vorn=1); tapete_bogen(a, [(x * 1.12, max(z, W0 - 0.03)) for x, z in spitzbogen(TW, W0 - 0.03, TK, TS + 0.08, 9)], 1.5)
# ---- Türwand 2 m: Holzrahmen, Öffnung 1,20 × 2,45
TW2, TK2, TS2 = 0.60, 1.80, 2.45; bo2 = spitzbogen(TW2, 0, TK2, TS2, 8)
a = Bau('SB_Tuerwand2', 9, vorn=1); taefel(a, 0.78, 1.0, 0); taefel(a, -1.0, -0.78, 0); bogenrahmen(a, bo2, 0.0, 0.20, 0.10, 'eiche'); [a.quader((0.26, 0.16, 0.24), 'eiche', T(sx * 0.70, -0.06, 0), fase=0.03) for sx in (-1, 1)]; [volute(a, sx * 0.13, -0.10, 2.72, 0.09, sx, dick=0.022) for sx in (-1, 1)]; a.kristall(0.06, 0.16, 'gold', T(0, -0.09, 2.70), 6, spitze=0.6)
a.quader((0.92, 0.05, 0.30), 'eiche', T(0, -0.025, 2.88), fase=0.02); a.leiste([(-0.46, 2.88), (0.46, 2.88), (0.46, 3.18), (-0.46, 3.18)][::-1], [(0.02, -0.02), (0.02, -0.075), (-0.035, -0.075), (-0.035, -0.02)], 'gold', zu_=True, glatt=False)   # Namensschild
a = Bau('SB_Tuerwand2_T', 10, vorn=1); tapete_bogen(a, [(x * 1.2, z) for x, z in spitzbogen(TW2, W0 - 0.03, TK2, TS2 + 0.08, 8)], 1.0)
# ---- Fenster 2 m (über der Täfelung) und großes Fenster 3 m mit Sitzbank
from bau_teile import masswerk
def fenster(a, w, z0, k, s, tief, mat='eiche', br=0.17):
    bo = spitzbogen(w, z0, k, s, 9); a.leiste(bo, [(0, tief), (0, 0.0), (0.04, 0.0), (0.04, tief)], 'stein', glatt=False); bogenrahmen(a, bo, 0.0, br, 0.09, mat); a.quader((2 * w + 0.5, tief + 0.14, 0.07), 'eiche_q', T(0, tief / 2 - 0.07, z0 - 0.06), fase=0.02); masswerk(a, w, z0, k, s, tief - 0.07, mat); a.leiste(bo, [(-0.045, tief - 0.10), (0, tief - 0.10), (0, tief - 0.02), (-0.045, tief - 0.02)], mat, glatt=False)
a = Bau('SB_Fenster2', 11, vorn=1); fenster(a, 0.62, 1.32, 2.45, 3.30, 0.26)
a = Bau('SB_Fenster2_T', 12, vorn=1); tapete_bogen(a, [(x * 1.12, z) for x, z in spitzbogen(0.62, 1.30, 2.45, 3.36, 9)], 1.0)
a = Bau('SB_Fenster3', 13, vorn=1); fenster(a, 1.12, 0.56, 2.30, 3.42, 0.55, br=0.20); [taefel(a, s0, s1, 0) for s0, s1 in ((-1.5, -1.30), (1.30, 1.5))]; a.quader((2.6, 0.06, 0.5), 'eiche', T(0, -0.03, 0), fase=0.02); [feld(a, x - 0.42, x + 0.42, 0.06, 0.46, -0.06, br=0.035) for x in (-0.86, 0, 0.86)]
a = Bau('SB_Fenster3_T', 14, vorn=1); tapete_bogen(a, [(x * 1.1, z) for x, z in spitzbogen(1.12, W0 - 0.03, 2.30, 3.50, 9)], 1.5)
a = Bau('SB_Fensterkissen_T', 15); a.quader((2.12, 0.46, 0.11), 'stofft', T(0, 0.22, 0.575), fase=0.045, seg=2); [a.quader((0.40, 0.15, 0.36), 'stofft', T(sx * 0.86, 0.30, 0.67, sx * 0.25, 0.25), fase=0.06, seg=2) for sx in (-1, 1)]
# ---- Decken (Ursprung oben, hängen nach unten)
a = Bau('SB_Decke', 16, haengt=4.0)
for sx in (-1, 1): a.quader((0.10, 2.0, 0.17), 'eiche', T(sx * 0.95, 0, -0.17), fase=0.0); a.quader((1.8, 0.10, 0.17), 'eiche_q', T(0, sx * 0.95, -0.17), fase=0.0)
a.leiste([(-0.90, -0.90), (0.90, -0.90), (0.90, 0.90), (-0.90, 0.90)][::-1], [(0.0, 0.17), (-0.03, 0.15), (-0.05, 0.10), (-0.09, 0.08), (-0.10, 0.0), (0.0, 0.0)], 'eiche_q', zu_=True, lage=T(0, 0, 0, 0, -pi / 2), glatt=False)
a.nimm((lambda b: b)((lambda b: (bmesh.ops.create_grid(b, x_segments=3, y_segments=3, size=0.82), b)[1])(bmesh.new())), 'deckenstern', T(0, 0, -0.01, 0, pi)); k = len(a.F) - 9
for i in range(k, len(a.F)): a.G[i] = [(a.P[j].x / 1.64 + 0.5, a.P[j].y / 1.64 + 0.5) for j in a.F[i]]
for sx in (-1, 1):
    for sy in (-1, 1): a.dreh([(0.085, 0.0), (0.075, -0.02), (0.04, -0.035), (0.0, -0.06)], 'gold', 8, T(sx * 0.955, sy * 0.955, -0.17))
a = Bau('SB_Balkendecke', 17, haengt=4.0)
for i in range(8): a.quader((0.246, 2.0, 0.04), 'eiche', T(-0.875 + i * 0.25, 0, -0.04), fase=0.008)
a.quader((0.18, 2.0, 0.24), 'eiche', T(0, 0, -0.27), fase=0.03); a.quader((2.0, 0.10, 0.12), 'eiche_q', T(0, -0.95, -0.15), fase=0.02); a.quader((2.0, 0.10, 0.12), 'eiche_q', T(0, 0.95, -0.15), fase=0.02)
# ---- Böden 2 × 2 m
for i, (n, m) in enumerate((('Parkett', 'parkett'), ('Fliesen', 'fliese'), ('Platten', 'platten'))): a = Bau('SB_' + n, 20 + i, dichte=1.1); boden(a, -1, 1, -1, 1, m, kachel=1.0 if m == 'fliese' else 2.0)
# ---- Schwelle und Laibung eines Durchgangs (1 m tief, wird gestreckt): von y = 0 nach +y
def laibung(a, bo, w): a.leiste(bo, [(0.0, 1.0), (0.0, 0.0), (0.03, 0.0), (0.03, 1.0)], 'stein', glatt=True, deckel=False); boden(a, -w, w, 0, 1, 'platten', 2, z=0.004)
a = Bau('SB_Laibung3', 24, augen=[(x, y, z) for x in (-0.6, 0, 0.6) for y in (-1, 0.1, 0.5, 0.9, 2) for z in (0.6, 1.5, 2.2)]); laibung(a, bo3, TW)
a = Bau('SB_Laibung2', 25, augen=[(x, y, z) for x in (-0.4, 0, 0.4) for y in (-1, 0.1, 0.5, 0.9, 2) for z in (0.6, 1.4, 1.9)]); laibung(a, bo2, TW2)
# ---- Türblätter: Angel bei x = 0, Dicke um y = 0, beide Seiten gleich
def halbbogen(w, k, s, n=8): return [(x + w, z) for x, z in spitzbogen(w, 0, k, s, n) if x <= 1e-6]
def tuerblatt(a, um, br, bretter, k, s, rune, griffx, bandz, ganz=False):
    from bisect import bisect
    P = [(x, z) for x, z in um]; top = lambda x: next((za + (zb - za) * (x - xa) / (xb - xa) for (xa, za), (xb, zb) in zip(P, P[1:]) if xb > xa + 1e-9 and xa - 1e-6 <= x <= xb + 1e-6), P[-1][1]); F = T(0, 0, 0, 0, pi / 2)
    for i in range(bretter):
        x0, x1 = br * i / bretter + 0.004, br * (i + 1) / bretter - 0.004; m = [x0 + (x1 - x0) * j / 3 for j in range(4)]; U = [(x0, 0.02), (x1, 0.02)] + [(x, top(x) - 0.012) for x in m[::-1]]; a.platte(U, -0.028, 0.028, 'eiche', F, fase=0.008); a.platte([(x, z) for x, z in U][::-1], 0.028, -0.028, 'eiche', F, fase=0.008)
    for sy in (-1, 1):
        L = T(0, 0, 0) if sy < 0 else T(br, 0, 0, pi); f = (lambda x: x) if sy < 0 else (lambda x: br - x)
        a.leiste([(f(x), z - (0.0 if z < 0.03 else 0.012)) for x, z in (P + ([(br, 0.02)] if not ganz else []))][::1 if sy < 0 else -1] if True else [], [(-0.075, -0.02), (-0.075, -0.045), (-0.05, -0.052), (-0.004, -0.052), (-0.004, -0.02)], 'eiche', lage=L, glatt=False)
        a.quader((br - 0.1, 0.03, 0.13), 'eiche_q', L @ T(br / 2, -0.035, 0.06), fase=0.012); a.quader((br - 0.1, 0.03, 0.10), 'eiche_q', L @ T(br / 2, -0.035, 1.02), fase=0.012)
        feld(a if sy < 0 else Spiegel(a, L), f(0.14) if sy < 0 else 0.14, br - 0.14, 0.24, 0.98, -0.028, br=0.03, vor=0.02)
        for z in bandz:   # Eisenbänder von der Angel her
            q = L @ (T(0, -0.048, z) if sy < 0 else T(br, -0.048, z) @ M.Diagonal((-1, 1, 1, 1))); l = br * 0.72; a.rohr([(0.0, 0, 0), (l * 0.5, 0, 0), (l, 0, 0)], [0.0125, 0.0115, 0.009], 'eisen', 5, q, flach=2.7); [a.rohr([(l * 0.62, 0, 0)] + [(l * 0.62 + 0.10 * math.cos(-pi / 2 + t) * 1.0, 0, sz * (0.085 + 0.085 * math.sin(-pi / 2 + t))) for t in (0.6, 1.4, 2.4, 3.4)], [0.0085, 0.008, 0.007, 0.006, 0.004], 'eisen', 4, q, flach=2.0) for sz in (-1, 1)]; [a.dreh([(0.018, 0), (0.012, 0.012), (0, 0.015)], 'eisen', 6, q @ T(x * l, -0.014, 0, 0, pi / 2)) for x in (0.12, 0.38, 0.86)]
        gx = griffx if sy < 0 else br - griffx; a.quader((0.09, 0.02, 0.26), 'gold', L @ T(gx, -0.055, 1.13), fase=0.008); a.rohr([(gx + 0.055 * math.sin(t), -0.085, 1.235 - 0.06 + 0.055 * math.cos(t)) for t in (tau * i / 12 for i in range(13))], 0.011, 'gold', 5, L); a.dreh([(0.024, 0), (0.02, 0.03), (0, 0.035)], 'gold', 8, L @ T(gx, -0.06, 1.235, 0, pi / 2))
        rx = rune if sy < 0 else br - rune; c = [(rx + 0.165 * math.cos(tau * i / 18), 1.60 + 0.165 * math.sin(tau * i / 18)) for i in range(18)]; a.scheibe(c, -0.052, 'ring', L); a.leiste(c, [(0.0, -0.02), (0.0, -0.066), (-0.026, -0.066), (-0.026, -0.02)], 'gold', zu_=True, lage=L)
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
