# Bausatz „Karte“ (KA_…): Ständer und Wandrahmen der Schlosskarte (v2/js/schlosskarte.js). Schauseite nach -y; die Karte (1,5 × 0,903 m) liegt in der Ebene y = 0 und wird vom Spiel gezeichnet.
# KA_Staender: Ursprung auf dem Boden, Kartenmitte in 1,55 m Höhe. KA_Rahmen: Ursprung in der Kartenmitte. KA_Nadel: Kompassnadel, dreht das Spiel um ihre Mitte.
import fein
from fein import *
PC = not fein.MOBIL
FEINHEIT = dict(Staender=(0.85, 0.45), Rahmen=(0.85, 0.45), Nadel=(1.0, 0.6))
_bau_init = Bau.__init__
def bau_init(s, name, *a, **k): fein.TOL = 0.0006; fein.stufe(*FEINHEIT[name[3:]]); _bau_init(s, name, *a, **k)
Bau.__init__ = bau_init
for f in (eiche, eiche_q, schnitz, gold, eisen, samt, papier, dunkel, wappen): f()
stoff('emailblau', [(0, '122a68'), (0.5, '1e4496'), (1, '3a6cc8')], 3.0, stueck=0.1, kante=('a0c0ff', 0.4), kantenweite=0.006, fuge=('040a20', 0.7), relief=0.3, tiefe=0.004)
stoff('emailrot', [(0, '7c0c18'), (0.5, 'b81c28'), (1, 'e04838')], 3.0, stueck=0.1, kante=('ffc0b0', 0.4), kantenweite=0.006, fuge=('240408', 0.7), relief=0.3, tiefe=0.004)
stoff('elfenbein', [(0, 'c0a478'), (0.5, 'e4d0a8'), (1, 'fff4d8')], 3.0, stueck=0.1, kante=('ffffff', 0.4), kantenweite=0.006, fuge=('4a3418', 0.6), relief=0.3, tiefe=0.004)
BX, HZ, Z0, KRONE = 0.75, 0.75 * 1300 / 2160, 1.55, 0.162   # halbe Karte, Höhe der Mitte im Ständer, Kompass über der Oberkante der Karte
def rechteck(b, h): return [(-b, -h), (b, -h), (b, h), (-b, h)][::-1]
def stern(a, L, r0, r1, d, mat, n=4, mat2=None):   # erhabener Stern; mit mat2 zweifarbig wie eine Windrose
    k = 2 * n; W_ = lambda i: r0 if i % 2 == 0 else r1; P = [V((W_(i) * math.sin(tau * i / k), 0, W_(i) * math.cos(tau * i / k))) for i in range(k)]
    for m_, teil_ in ((mat, 0), (mat2 or mat, 1)):
        b = bmesh.new()
        for i in range(k):
            if i % 2 != teil_: continue
            b.faces.new([b.verts.new(p) for p in (P[(i + 1) % k], P[i], V((0, -d, 0)))])
        a.nimm(b, m_, L, None, False)
def rahmen(a, lage):   # a.lage gilt für alles, was folgt; L ist die Lage darin
    a.lage = lage; L = M.Identity(4)
    a.leiste(rechteck(BX, HZ), rundung([(0.004, 0.024), (0.004, -0.014), (0.014, -0.022), (0.022, -0.036), (0.036, -0.043), (0.050, -0.038), (0.058, -0.027), (0.068, -0.025), (0.076, -0.033), (0.086, -0.031), (0.092, -0.018), (0.092, 0.024)], 58, True, 22), 'eiche', zu_=True)
    a.leiste(rechteck(BX, HZ), [(-0.012, 0.004), (-0.012, -0.008), (-0.007, -0.017), (0.002, -0.021), (0.010, -0.017), (0.012, -0.008), (0.012, 0.004)], 'gold', zu_=True)
    a.leiste(rechteck(BX + 0.063, HZ + 0.063), [(-0.006, -0.020), (-0.005, -0.030), (0.0, -0.034), (0.005, -0.030), (0.006, -0.020)], 'gold', zu_=True)
    if PC:   # Perlen in der Kehle
        S = 0.030; b_, h_ = BX + 0.063, HZ + 0.063; nx, nz = round(2 * b_ / S), round(2 * h_ / S)
        perlen(a, [(-b_ + 2 * b_ * i / nx, -0.034, s * h_) for i in range(3, nx - 2) for s in (-1, 1)] + [(s * b_, -0.034, -h_ + 2 * h_ * i / nz) for i in range(3, nz - 2) for s in (-1, 1)], 0.0062)
    for sx in (-1, 1):
        for sz in (-1, 1):   # Ecken: Rosette mit zwei Akanthusblättern und Voluten
            x, z = sx * (BX + 0.046), sz * (HZ + 0.046); medaille(a, x, -0.040, z, 0.036, 'emailblau', PC); stern(a, L @ T(x, -0.042, z), 0.030, 0.010, 0.010, 'gold', 4)
            blattwerk(a, (0, 0, 0), 0.150, 0.066, 'gold', L @ T(x - sx * 0.040, -0.044, z) @ M.Rotation(-sx * pi / 2, 4, 'Y'), 0.35)
            blattwerk(a, (0, 0, 0), 0.130, 0.060, 'gold', L @ T(x, -0.044, z - sz * 0.040) @ M.Rotation(pi if sz > 0 else 0, 4, 'Y'), 0.35)
    # Bekrönung: Kompass zwischen Voluten
    zk = HZ + KRONE
    a.scheibe(kreis(0.082, 0, zk, 40), -0.014, 'elfenbein'); a.leiste(kreis(0.082, 0, zk, 48), rundung([(0.016, 0.022), (0.020, -0.010), (0.014, -0.030), (0.004, -0.036), (-0.006, -0.030), (-0.010, -0.014), (-0.010, 0.004)], 70, True, 24), 'gold', zu_=True)
    a.scheibe(kreis(0.090, 0, zk, 40)[::-1], 0.022, 'eiche'); stern(a, L @ T(0, -0.0145, zk) @ M.Rotation(pi / 4, 4, 'Y'), 0.052, 0.014, 0.005, 'gold', 4); stern(a, L @ T(0, -0.0150, zk), 0.068, 0.015, 0.008, 'emailblau', 4, 'gold')
    if PC: perlen(a, [(0.101 * math.cos(tau * i / 36), -0.026, zk + 0.101 * math.sin(tau * i / 36)) for i in range(36)], 0.0058)
    for i in range(4): w = tau * i / 4; c, s = math.cos(w), math.sin(w); a.dreh([(0.013, 0), (0.014, 0.010), (0.008, 0.018), (0.012, 0.026), (0.0085, 0.036), (0, 0.044)], 'gold', 10, L @ T(0.096 * c, -0.012, zk + 0.096 * s) @ M.Rotation(pi / 2 - w, 4, 'Y')) if i != 3 else None
    for sx in (-1, 1):
        a.rohr(kurve([(sx * 0.44, -0.016, HZ + 0.092), (sx * 0.34, -0.018, HZ + 0.104), (sx * 0.24, -0.020, HZ + 0.142), (sx * 0.16, -0.020, HZ + 0.150), (sx * 0.095, -0.016, HZ + 0.116)], 7), [0.008, 0.013, 0.016, 0.014, 0.010], 'gold', 10); schnecke(a, sx * 0.455, -0.016, HZ + 0.118, 0.030, sx, 'gold', 0.0095, 1.4); schnecke(a, sx * 0.215, -0.020, HZ + 0.180, 0.030, -sx, 'gold', 0.0095, 1.4)
        blattwerk(a, (0, 0, 0), 0.115, 0.060, 'gold', L @ T(sx * 0.300, -0.022, HZ + 0.108) @ M.Rotation(sx * 0.55, 4, 'Y'), 0.5)
    a.lage = M.Identity(4)

# ================================================================ Wandrahmen (Flur des Schlafturms)
a = Bau('KA_Rahmen', 3, haengt=1.7); rahmen(a, M.Identity(4))
for sx in (-1, 1): a.rohr(kurve([(sx * 0.70, -0.030, -HZ - 0.090), (sx * 0.70, -0.034, -HZ - 0.120)], 2), [0.004, 0.004], 'samt', 6); quaste(a, (sx * 0.70, -0.034, -HZ - 0.118), 0.11, 'samt')
a.leiste([(-0.60, -HZ - 0.092), (0.60, -HZ - 0.092)], [(0.0, 0.020), (0.0, -0.022), (-0.010, -0.026), (-0.020, -0.016), (-0.020, 0.020)], 'eiche_q'); medaille(a, 0, -0.026, -HZ - 0.102, 0.040, 'emailrot', PC); stern(a, T(0, -0.028, -HZ - 0.102), 0.033, 0.011, 0.010, 'gold', 4)
for sx in (-1, 1): schnecke(a, sx * 0.105, -0.022, -HZ - 0.112, 0.026, -sx, 'gold', 0.008, 1.4); blattwerk(a, (0, 0, 0), 0.120, 0.054, 'gold', T(sx * 0.13, -0.024, -HZ - 0.112) @ M.Rotation(sx * pi / 2, 4, 'Y'), 0.35)

# ================================================================ Ständer (Bibliothek, neben dem Globus): man geht auch dahinter vorbei
a = Bau('KA_Staender', 4); L = T(0, 0, Z0); rahmen(a, L); PX = BX + 0.142
a.quader((2 * BX + 0.120, 0.016, 2 * HZ + 0.120), 'eiche_q', T(0, 0.026, Z0 - HZ - 0.060), fase=0.005)   # Rückwand mit drei Füllungen
a.lage = T(0, 0.052, Z0, pi)
for i in range(3): x = (i - 1) * 0.520; feld(a, x - 0.250, x + 0.250, -HZ - 0.030, HZ + 0.030, 0.0, 'schnitz', 'eiche', 0.045, 0.026)
a.lage = M.Identity(4)
for sx in (-1, 1):   # gedrechselte Pfosten auf je drei Klauen
    x = sx * PX; a.dreh([(0.030, 0.150), (0.044, 0.160), (0.052, 0.185), (0.050, 0.225), (0.036, 0.250), (0.030, 0.275), (0.034, 0.330), (0.042, 0.400), (0.043, 0.460), (0.034, 0.540), (0.027, 0.580), (0.027, 0.620)], 'eiche', 24, T(x, 0, 0))
    a.dreh([(0.027, 0.615), (0.037, 0.622), (0.041, 0.636), (0.037, 0.650), (0.027, 0.657)], 'gold', 24, T(x, 0, 0)); a.dreh([(0.026, 0.655), (0.031, 0.760), (0.033, 0.900), (0.030, 1.020), (0.025, 1.060)], 'eiche', 24, T(x, 0, 0), kante=(lambda w: 1 - 0.07 * abs(math.cos(w * 6))) if PC else None)
    a.dreh([(0.025, 1.055), (0.036, 1.062), (0.040, 1.076), (0.036, 1.090), (0.025, 1.097)], 'gold', 24, T(x, 0, 0)); a.dreh([(0.025, 1.095), (0.029, 1.200), (0.030, 1.550), (0.029, 1.900), (0.025, 1.990)], 'eiche', 24, T(x, 0, 0))
    a.dreh([(0.025, 1.985), (0.038, 1.992), (0.042, 2.006), (0.036, 2.020), (0.026, 2.028), (0.024, 2.046), (0.034, 2.060), (0.046, 2.082), (0.050, 2.108), (0.044, 2.134), (0.028, 2.150), (0.018, 2.158), (0.016, 2.170), (0.021, 2.180), (0.014, 2.196), (0.006, 2.222), (0, 2.246)], 'gold', 24, T(x, 0, 0))
    a.dreh([(0.0505, 2.098), (0.0535, 2.108), (0.0505, 2.118)], 'emailblau', 24, T(x, 0, 0), hart=True); a.dreh([(0.040, 0.146), (0.056, 0.152), (0.058, 0.164), (0.046, 0.172)], 'gold', 24, T(x, 0, 0)); a.dreh([(0, 0.105), (0.020, 0.110), (0.034, 0.128), (0.036, 0.150)], 'gold', 20, T(x, 0, 0))
    for w in (pi / 2, -pi / 2, 0 if sx > 0 else pi): tatze(a, w, 0.036, 0.205, 0.205, 'eiche', T(x, 0, 0), 0.026)
    for z in (Z0 - 0.33, Z0 + 0.33): a.dreh([(0.021, 0), (0.023, 0.006), (0.014, 0.012), (0.012, 0.030), (0.018, 0.040), (0.018, 0.052)], 'gold', 14, T(sx * (PX - 0.026), 0, z, 0, 0, -sx * pi / 2)); a.dreh([(0.031, -0.014), (0.036, -0.007), (0.036, 0.007), (0.031, 0.014)], 'gold', 20, T(x, 0, z))
    a.rohr(kurve([(sx * (PX + 0.030), -0.004, 1.985), (sx * (PX + 0.052), -0.010, 1.950), (sx * (PX + 0.050), -0.012, 1.905)], 4), [0.0045, 0.0045, 0.0045], 'samt', 6); quaste(a, (sx * (PX + 0.050), -0.012, 1.905), 0.13, 'samt')
# Steg zwischen den Pfosten: gedrechselt, in der Mitte ein Wappen zwischen Voluten
a.dreh([(0.018, -PX + 0.03), (0.024, -0.74), (0.026, -0.60), (0.020, -0.40), (0.026, -0.24), (0.020, -0.12), (0.020, 0.12), (0.026, 0.24), (0.020, 0.40), (0.026, 0.60), (0.024, 0.74), (0.018, PX - 0.03)], 'eiche_q', 18, T(0, 0, 0.440, 0, 0, pi / 2))
for x in (-0.60, -0.24, 0.24, 0.60): a.dreh([(0.022, -0.012), (0.032, -0.006), (0.034, 0), (0.032, 0.006), (0.022, 0.012)], 'gold', 18, T(x, 0, 0.440, 0, 0, pi / 2))
for q_ in (0, pi):   # vorn und hinten gleich
    a.lage = T(0, 0, 0, q_); medaille(a, 0, -0.026, 0.440, 0.066, 'wappen', PC)
    for sx in (-1, 1): schnecke(a, sx * 0.140, -0.012, 0.478, 0.036, -sx, 'gold', 0.0105, 1.5); schnecke(a, sx * 0.140, -0.012, 0.402, 0.030, -sx, 'gold', 0.0095, 1.5)
a.lage = M.Identity(4)
for sz, l in ((1, 0.13), (-1, 0.10)): [blattwerk(a, (0, 0, 0), l, 0.075, 'gold', T(0, 0, 0.440 + sz * 0.070, q_) @ M.Rotation(0 if sz > 0 else pi, 4, 'Y'), 0.45) for q_ in (0, pi)]
# Ablage unter der Karte: zwei Schriftrollen mit Band und ein kleiner Zirkel
zb = Z0 - HZ - 0.118; a.quader((1.36, 0.150, 0.022), 'eiche_q', T(0, -0.070, zb), fase=0.007); a.rohr([(-0.675, -0.146, zb + 0.026), (0.675, -0.146, zb + 0.026)], [0.007, 0.007], 'gold', 8)
for sx in (-1, 1): a.rohr(kurve([(sx * 0.56, -0.132, zb + 0.002), (sx * 0.56, -0.100, zb - 0.050), (sx * 0.56, -0.040, zb - 0.075), (sx * 0.56, 0.006, zb - 0.062)], 5), [0.009, 0.012, 0.011, 0.008], 'gold', 8)
for x, y, l, r, dw, bn in ((-0.40, -0.060, 0.36, 0.021, 0.04, 'emailrot'), (-0.36, -0.104, 0.30, 0.017, -0.05, 'emailblau')):
    R = T(x, y, zb + 0.022 + r, dw, 0, pi / 2); a.dreh([(0, -l / 2 + 0.012), (r * 0.45, -l / 2 + 0.010), (r * 0.55, -l / 2 + 0.002), (r * 0.8, -l / 2 + 0.006), (r * 0.98, -l / 2), (r, -l / 2 + 0.004), (r * 0.97, 0), (r, l / 2 - 0.004), (r * 0.98, l / 2), (r * 0.8, l / 2 - 0.006), (r * 0.55, l / 2 - 0.002), (r * 0.45, l / 2 - 0.010), (0, l / 2 - 0.012)], 'papier', 18, R); a.dreh([(r * 0.95, -0.010), (r + 0.003, -0.009), (r + 0.003, 0.009), (r * 0.95, 0.010)], bn, 18, R); niete(a, (0, 0, 0), 0.010, bn, R @ T(0, -r - 0.002, 0), 0.8, 10)
Q = T(0.36, -0.080, zb + 0.026, 0.35); a.dreh([(0.048, 0), (0.052, 0.004), (0.052, 0.016), (0.046, 0.022), (0.040, 0.022), (0.038, 0.014), (0, 0.014)], 'gold', 28, Q); stern(a, Q @ T(0, 0, 0.0145) @ M.Rotation(-pi / 2, 4, 'X'), 0.034, 0.008, 0.004, 'emailblau', 4, 'elfenbein')
P0 = V((0.52, -0.080, zb + 0.110)); a.dreh([(0, -0.010), (0.009, -0.006), (0.011, 0), (0.009, 0.008), (0.004, 0.014), (0.004, 0.026), (0, 0.030)], 'gold', 12, T(*P0)); [a.rohr([tuple(P0 + V((0, 0, -0.004))), (0.52 + s * 0.050, -0.080 + s * 0.012, zb + 0.026)], [0.0048, 0.0018], 'gold', 7) for s in (-1, 1)]

# ================================================================ Kompassnadel: Mitte im Ursprung, Spitze nach oben
a = Bau('KA_Nadel', 5, haengt=2.2)
for s, m_ in ((1, 'emailrot'), (-1, 'eisen')):
    b = bmesh.new(); sp, l_, r_, v_ = b.verts.new((0, -0.002, s * 0.070)), b.verts.new((-0.0095, 0, 0)), b.verts.new((0.0095, 0, 0)), b.verts.new((0, -0.006, 0)); [b.faces.new(f if s > 0 else f[::-1]) for f in ((l_, v_, sp), (v_, r_, sp))]; a.nimm(b, m_, None, None, False)
a.dreh([(0.0125, 0), (0.0130, 0.004), (0.0085, 0.009), (0, 0.011)], 'gold', 14, T(0, 0, 0, 0, pi / 2))
def probe_():
    def szene(): stelle('KA_Staender', -1.05, 0, 0.25); stelle('KA_Staender', 1.15, 0.2, pi + 0.35); stelle('KA_Rahmen', 0, 2.2, 0, 1.9); stelle('KA_Nadel', -1.05, -0.1, 0.25, Z0 + HZ + KRONE)
    probe('ka_probe.jpg', szene, (0.0, -4.6, 1.75), (0, 0, 1.25), 1500, 900, 24, 34)
if __name__ == '__main__': fertig('KA', 'ka', 2048 if PC else 1024, probe_=probe_)
