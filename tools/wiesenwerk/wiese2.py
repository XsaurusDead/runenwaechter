# ================================================================ Pilzhaus der Wichtel: bauchiger Stiel mit Ring und Lamellen, runde Tür, Fensterchen, Gaube im Hut
fp = lambda z: 0.98 + 0.20 * math.exp(-((z - 0.10) / 0.40) ** 2) - 0.10 * math.sin(pi * min(1, max(0, z) / 2.0)) ** 1.0
fein.stufe(1.0, 0.36); a = ANFANG('Pilzhaus', 11, winkel=36, augen=RUNDUM(((2.6, 1.6), (4.5, 1.7), (8, 1.7), (14, 2.2), (3.4, 0.6))), weit=0.6)
vorn_ = lambda w, z: 0.17 * math.exp(-((z - 0.10) / 0.40) ** 2) * max(0, min(1, (-math.sin(w) - 0.72) / 0.18)); wob = lambda w, z: 1 + 0.018 * math.sin(3 * w + 2.0 * z) + 0.012 * math.sin(7 * w - 1.5 * z)
flaeche(a, lambda u, v: (lambda z, w: (math.cos(w) * (fp(z) - vorn_(w, z)) * wob(w, z), math.sin(w) * (fp(z) - vorn_(w, z)) * wob(w, z), z))(-0.12 + 2.30 * v, tau * u), 64, 24, 'stiel', ringu=True)
# Hut: leicht verbeult, Krempe rollt ein; Lamellen als echte Blätter
kh = lambda t: V((1.80 * math.sin(pi / 2 * min(1, t * 1.06)) ** 0.92, 0)) if False else None
KP = [(0, 3.32), (0.36, 3.29), (0.74, 3.16), (1.10, 2.92), (1.40, 2.60), (1.62, 2.26), (1.71, 2.02), (1.66, 1.90), (1.52, 1.90)]; hoch = lambda r: float(np.interp(r, [p[0] for p in KP[:7]], [p[1] for p in KP[:7]])); beul = lambda w, r: 1 + 0.022 * math.sin(3 * w + 1) * min(1, r) + 0.012 * math.sin(5 * w + 2) * min(1, r)
KR = rundung(KP, 80, False, 9); hn = len(KR) - 1
flaeche(a, lambda u, v: (lambda i, w: (lambda p, q, t: (lambda r, z: (math.cos(w) * r * beul(w, r), math.sin(w) * r * beul(w, r), z + 0.03 * math.sin(2 * w + 0.7) * min(1, r)))(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))(KR[min(hn - 1, int(i))], KR[min(hn, int(i) + 1)], i - min(hn - 1, int(i))))((1 - v) * hn, tau * u), 72, fein.genau(hn if PC else 9), 'hut_r', ringu=True)
flaeche(a, lambda u, v: (lambda w, r: (math.cos(w) * r * beul(w, r), math.sin(w) * r * beul(w, r), 2.12 - 0.21 * v ** 1.6 + 0.03 * math.sin(2 * w + 0.7) * min(1, r)))(tau * u, 0.86 + 0.67 * v), 60, 4, 'lamelle', ringu=True)
if PC:
    for i in range(72): w = tau * i / 72; b = bmesh.new(); A = [(0.88, 2.13), (1.20, 2.09), (1.53, 1.93), (1.50, 1.90), (1.20, 1.98), (0.90, 2.04)]; k = i % 2; A = A if not k else [(1.18, 2.09), (1.36, 2.02), (1.54, 1.93), (1.51, 1.90), (1.34, 1.94), (1.20, 2.02)]; b.faces.new([b.verts.new((math.cos(w) * r * beul(w, r), math.sin(w) * r * beul(w, r), z + 0.03 * math.sin(2 * w + 0.7))) for r, z in A]); a.bn += 1; a.blatt = a.bn; a.nimm(b, 'lamelle', None, None, glatt=False); a.blatt = -1
flaeche(a, lambda u, v: (lambda w, r, z: (math.cos(w) * r, math.sin(w) * r, z))(tau * u, 0.90 + 0.26 * v + 0.030 * math.sin(16 * tau * u) * v, 1.90 - 0.16 * v + 0.022 * math.sin(16 * tau * u + 1) * v), fein.genau(tauQ(96, 32)), 3, 'stiel', ringu=True)   # Ring (Manschette) am Stiel
g_ = [(0.10, 0.4), (0.44, 1.6), (0.50, 3.4), (0.52, 5.3), (0.92, 0.75), (0.90, 2.55), (0.98, 4.1), (0.86, 5.75), (1.24, 0.15), (1.30, 1.45), (1.22, 2.05), (1.28, 3.35), (1.30, 4.65), (1.26, 5.25), (1.53, 0.65), (1.55, 1.05), (1.52, 2.60), (1.56, 3.75), (1.54, 4.30), (1.55, 5.95), (0.74, 4.75), (1.02, 3.05), (1.40, 4.05)]
for i, (r, w) in enumerate(g_ if PC else g_[:16]):
    if abs((w - pi * 1.5 + pi) % tau - pi) < 0.33 and r > 0.7: continue   # dort sitzt die Gaube
    s = (hoch(r - 0.05) - hoch(r + 0.05)) / 0.1; tupfen(a, T(0, 0, 0.03 * math.sin(2 * w + 0.7) * min(1, r), w) @ T(r * beul(w, r), 0, hoch(r) - 0.004, 0, 0, math.atan(s)), (0.12, 0.17, 0.10, 0.145)[i % 4])
# Runde Tür mit Türstock, Bändern, Guckloch
z0 = 0.68; a.lage = rund(0, fp(z0) + 0.055, 0.0, -0.02); OV = lambda b, h, n=tauQ(36, 16): [(b * math.cos(tau * i / n), z0 + h * math.sin(tau * i / n)) for i in range(n)][::-1]; laibung(a, OV(0.49, 0.62) + OV(0.49, 0.62)[:1], -0.10, 0.10, 'hell')
for i in range(tauQ(6, 4)): n = tauQ(6, 4); b = 0.98 / n; x = -0.49 + b * (i + 0.5); hh = 0.62 * math.sqrt(max(0.02, 1 - (max(0, abs(x) - b * 0.3) / 0.49) ** 2)); Q_(a, x, 0.0, z0 - hh, b - 0.007, 0.05, 2 * hh, 'laden_t', fase=0.008)
a.leiste(OV(0.49, 0.62), RU([(0.0, 0.10), (0.0, -0.10), (0.02, -0.13), (0.075, -0.14), (0.125, -0.11), (0.135, 0.02), (0.135, 0.10)]), 'hell', zu_=True)
for i in range(tauQ(14, 8)): w = tau * (i + 0.5) / tauQ(14, 8); PC and niete(a, 0.56 * math.cos(w), -0.139, z0 + 0.69 * math.sin(w), 0.013, 'gold')
for z in (0.36, 0.98): a.leiste([(-0.40, z), (0.18, z)], [(-0.026, -0.026), (-0.020, -0.040), (0.020, -0.040), (0.026, -0.026)], 'eisen', glatt=False); [niete(a, x, -0.040, z, 0.011) for x in (-0.33, -0.12, 0.08)]; PC and schnecke(a, 0.225, -0.036, z, 0.05, 1, 'eisen', 0.010)
a.scheibe([(0.105 * math.cos(tau * i / 16), 0.80 + 0.105 * math.sin(tau * i / 16)) for i in range(16)], -0.030, 'glas'); a.leiste([(0.105 * math.cos(tau * i / tauQ(20, 10)), 0.80 + 0.105 * math.sin(tau * i / tauQ(20, 10))) for i in range(tauQ(20, 10))][::-1], [(-0.004, -0.02), (-0.004, -0.046), (0.03, -0.046), (0.03, -0.02)], 'gold', zu_=True); B_(a, 0, 0.70, 0, 0.90, 0.014, -0.044, -0.03, 'gold'); B_(a, -0.10, 0.80, 0.10, 0.80, 0.014, -0.044, -0.03, 'gold'); knauf(a, (0.33, -0.026, 0.62), 0.030); a.lage = M.Identity(4)
# Trittsteine und Schwelle
a.fels((1.25, 0.62, 0.24), 'hau', T(0.02, -fp(0) - 0.16, -0.10), rau=0.08, fein=tauQ(3, 1), schnitte=2); a.fels((0.95, 0.42, 0.22), 'hau', T(-0.02, -fp(0) - 0.07, 0.0), rau=0.08, fein=tauQ(3, 1), schnitte=2)
for x, y, g in ((0.12, -1.78, 0.42), (-0.16, -2.18, 0.36)): a.fels((g * 1.3, g, 0.14), 'stein', T(x, y, -0.075, a.r.uniform(0, 3)), rau=0.10, fein=tauQ(3, 1), schnitte=1)
# runde Fenster
def rundfenster(a, r, holz='hell', kasten=False):
    n = tauQ(24, 12); K_ = [(r * math.cos(tau * i / n), r * math.sin(tau * i / n)) for i in range(n)][::-1]; a.scheibe([(x * 0.99, z * 0.99) for x, z in K_], -0.012, 'glas'); a.leiste(K_, RU([(-0.012, 0.08), (-0.012, -0.045), (0.010, -0.070), (0.045, -0.072), (0.065, -0.045), (0.070, 0.08)]), holz, zu_=True); B_(a, 0, -r, 0, r, 0.030, -0.042, -0.01, holz); B_(a, -r, 0, r, 0, 0.030, -0.040, -0.01, holz + '_q' if holz == 'hell' else holz)
    if PC: gitterstaebe(a, -r * 0.70, -r * 0.70, r * 0.70, r * 0.70, -0.013, 0.10); [niete(a, (r + 0.03) * math.cos(tau * (i + 0.5) / 8), -0.072, (r + 0.03) * math.sin(tau * (i + 0.5) / 8), 0.010, 'gold') for i in range(8)]
    if kasten: Q_(a, 0, -0.11, -r - 0.24, 0.62, 0.17, 0.15, 'laden_o', fase=0.012); [Q_(a, s * 0.20, -0.05, -r - 0.36, 0.05, 0.10, 0.14, 'fach', fase=0.010) for s in (-1, 1)]; blumen(a, -0.26, 0.26, -0.11, -r - 0.10, 13, kasten, hoch=0.12, haengt=0.10, gr=0.038)
for w, z, k in ((1.08, 1.12, BL2), (-1.02, 1.08, BL), (2.55, 1.06, None), (-2.42, 1.12, None)): a.lage = rund(w, fp(z) + 0.02, z, 0.0); rundfenster(a, 0.23, kasten=k); a.lage = M.Identity(4)
# Gaube im Hut: Rundfenster unter einem Pilzdächlein
a.lage = T(0, -1.37, 2.74, 0, 0.0); a.dreh([(0.29, -0.02), (0.30, 0.10), (0.27, 0.70)], 'stiel', tauQ(24, 11), T(0, 0.0, 0, 0, -pi / 2)); a.lage = a.lage @ T(0, -0.02, 0); rundfenster(a, 0.20)
flaeche(a, lambda u, v: (lambda w: (math.sin(w) * (0.43 - 0.03 * v), -0.24 + 0.80 * v, 0.02 + math.cos(w) * (0.41 - 0.02 * v) + 0.02))((u - 0.5) * pi * 1.12), 18, 6, 'hut_r', um=True); flaeche(a, lambda u, v: (lambda w: (math.sin(w) * 0.375, -0.225 + 0.30 * v, 0.03 + math.cos(w) * 0.355))((u - 0.5) * pi * 1.12), 18, 1, 'lamelle'); a.rohr([(math.sin(w) * 0.402, -0.235, 0.035 + math.cos(w) * 0.383) for w in ((i / 14 - 0.5) * pi * 1.12 for i in range(15))], 0.036, 'hut_r', tauQ(8, 5), spitz=True)
for w, y, g in ((-0.6, -0.05, 0.055), (0.15, -0.10, 0.07), (0.8, 0.02, 0.05)): tupfen(a, T(math.sin(w) * 0.43, y, 0.04 + math.cos(w) * 0.41, 0, 0, w), g)
a.lage = M.Identity(4)
# krummer Schornstein aus Bruchstein mit Kupferhaube
SP = kurve([(-0.66, 0.30, 2.55), (-0.74, 0.35, 2.98), (-0.68, 0.33, 3.30), (-0.83, 0.41, 3.62)], 6); m = len(SP); ns = tauQ(9, 6)
for j in range(ns):
    t = (j + 0.5) / ns * (m - 1); i = min(m - 2, int(t)); p = SP[i].lerp(SP[i + 1], t - i); d = (SP[i + 1] - SP[i]).normalized(); q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); k = tauQ(6, 5)
    for c in range(k): w = tau * (c + 0.5 * (j % 2)) / k; a.quader((0.185 * tauQ(1, 1.15), 0.13, 1.16 / ns - 0.008), 'stein' if (j + c) % 4 else 'backstein', M.Translation(p) @ q @ T(0, 0, 0, w) @ T(0, -0.115, -0.58 / ns), fase=0.022, rau=0.008, teil=tauQ(1, 0))
a.lage = T(-0.835, 0.415, 3.64, 0.3, -0.10, -0.12); a.dreh([(0.10, -0.03), (0.215, -0.02), (0.225, 0.03), (0.15, 0.06), (0.14, 0.05)], 'hau', tauQ(18, 9)); [a.rohr([(0.11 * math.cos(w), 0.11 * math.sin(w), 0.03), (0.11 * math.cos(w), 0.11 * math.sin(w), 0.16)], 0.014, 'eisen', 5, spitz=False) for w in (0.3, 1.87, 3.44, 5.01)]; a.dreh([(0.0, 0.33), (0.03, 0.31), (0.07, 0.25), (0.21, 0.165), (0.225, 0.145), (0.12, 0.155), (0, 0.17)], 'kupfer', tauQ(20, 10)); a.lage = M.Identity(4)
# Laternenarm neben der Tür (die Laterne selbst pendelt: Pilzhaus_Laterne)
a.rohr(kurve([(0.60, -0.76, 1.62), (0.70, -0.86, 1.86), (0.82, -0.92, 1.88), (0.86, -0.92, 1.76)], 6), 0.018, 'eisen', tauQ(8, 5)); PC and schnecke(a, 0.70, -0.86, 1.72, 0.055, 1, 'eisen', 0.011)
# Efeu, Moos, Briefkasten, Zaun, Bänkchen, kleine Pilze, Beet
for w, l in ((2.0, 1.25), (-1.75, 1.25), (0.62, 1.0)): a.ranke(tuple(rund(w, fp(0) + 0.05, 0.06).translation), tauQ(0.075, 0.13), 'efeu', l, richt=(math.sin(w), -math.cos(w), 0), dicht=tauQ(30, 10), breit=0.12, zweige=2)
for i in range(tauQ(12, 6)): w = a.r.uniform(0.6, tau - 0.6); a.haube((a.r.uniform(0.2, 0.42), 0.18, 0.06), 'moos', T(*rund(w, fp(0) + 0.08, 0.0).translation, w))
a.haube((0.42, 0.30, 0.05), 'moos', T(0.55, 0.85, 3.02, 1.0, 0, 0.42)); a.haube((0.30, 0.22, 0.05), 'moos', T(-0.95, 0.35, 2.98, 2.8, 0, 0.55))
Q_(a, 1.18, -1.62, -0.1, 0.075, 0.075, 0.86, 'fach', fase=0.012, rz=0.2); a.lage = T(1.18, -1.62, 0.74, 0.35); Q_(a, 0, 0, 0, 0.24, 0.36, 0.13, 'laden_t', fase=0.012); a.dreh([(0.0, -0.185), (0.122, -0.185), (0.122, 0.185), (0, 0.185)], 'laden_t', tauQ(20, 10), T(0, 0, 0.13, 0, pi / 2), hart=True, bogen=None); Q_(a, 0, -0.186, 0.10, 0.15, 0.012, 0.028, 'gold', fase=0.003); a.platte([(x * 0.7, z * 0.7) for x, z in HERZ[::tauQ(1, 2)]], 0, 0.006, 'laden_r', T(0, -0.186, 0.17, 0, pi / 2), fase=0); Q_(a, 0.135, 0.04, 0.10, 0.012, 0.03, 0.20, 'laden_r', fase=0.003); Q_(a, 0.135, 0.0, 0.25, 0.012, 0.11, 0.07, 'laden_r', fase=0.003); a.lage = M.Identity(4)
for k in range(11):   # Lattenzaun hinten links
    w = pi + 0.55 - k * 0.155; a.lage = rund(w, 1.80, 0); h = 0.42 + 0.05 * (k % 3); a.platte([(-0.055, -0.08), (0.055, -0.08), (0.055, h - 0.05), (0, h), (-0.055, h - 0.05)], 0, 0.028, ('hell', 'laden_o', 'hell')[k % 3] if False else 'hell', T(a.r.uniform(-0.01, 0.01), 0, 0, 0, pi / 2, a.r.uniform(-0.05, 0.05)), fase=0.006); a.lage = M.Identity(4)
for z in (0.12, 0.29): a.rohr([rund(pi + 0.62 - k * 0.155 * 1.03, 1.775, z).translation for k in range(0, 12, tauQ(1, 3))], 0.019, 'fach', tauQ(7, 4), spitz=False)
for x, y, h, r, c in ((-1.42, -0.72, 0.44, 0.22, 'hut_o'), (-1.66, -0.32, 0.29, 0.155, 'hut_o'), (-1.22, -1.10, 0.22, 0.12, 'hut_r'), (1.52, -0.52, 0.38, 0.19, 'hut_r'), (1.30, -0.92, 0.24, 0.13, 'hut_o'), (1.45, 0.75, 0.34, 0.17, 'hut_o'), (-1.0, 1.42, 0.50, 0.25, 'hut_r'), (0.25, 1.48, 0.26, 0.14, 'hut_o')): pilz(a, x, y, h, r, c)
for w0, w1, n in ((0.42, 1.05, 16), (-1.15, -0.45, 18)):   # Blumen am Fuß
    for i in range(tauQ(n * 2, n // 2)): w = a.r.uniform(w0, w1); p = rund(w, fp(0) + a.r.uniform(0.10, 0.36), a.r.uniform(0.02, 0.13)).translation; a.laub([(p, V((math.sin(w), -math.cos(w), 0.7)))], tauQ(0.085, 0.15), 'blatt', 1, 0.01)
    for i in range(tauQ(n, n // 3)): w = a.r.uniform(w0, w1); p = rund(w, fp(0) + a.r.uniform(0.14, 0.40), a.r.uniform(0.10, 0.24)).translation; bluete(a, p, (math.sin(w), -math.cos(w), 0.8), 0.045 * tauQ(1, 1.4) * a.r.uniform(0.8, 1.2), BL5[int(a.r.random() * 5)])
# Laterne am Pilzhaus (Ursprung = Haken)
def laterne(a, s=1.0):
    n = tauQ(8, 6); a.dreh([(0.0, -0.30 * s), (0.095 * s, -0.30 * s), (0.115 * s, -0.285 * s), (0.115 * s, -0.265 * s), (0.08 * s, -0.255 * s)], 'eisen', n, eckig=True, hart=True); a.dreh([(0.13 * s, -0.115 * s), (0.135 * s, -0.10 * s), (0.055 * s, -0.045 * s), (0.02 * s, -0.035 * s), (0.0, -0.03 * s)], 'eisen', n, eckig=True, hart=True); a.dreh([(0.075 * s, -0.255 * s), (0.092 * s, -0.115 * s)], 'glas', n, eckig=True, hart=True)
    for i in range(n if PC else 3): w = tau * i / (n if PC else 3); a.rohr([(0.088 * s * math.cos(w), 0.088 * s * math.sin(w), -0.265 * s), (0.103 * s * math.cos(w), 0.103 * s * math.sin(w), -0.11 * s)], 0.009 * s, 'eisen', 5, spitz=False)
    a.rohr([(0.024 * s * math.sin(t), 0, -0.018 * s + 0.024 * s * math.cos(t)) for t in (tau * i / 10 for i in range(11))], 0.006 * s, 'eisen', 5, spitz=False); a.dreh([(0, -0.335 * s), (0.02 * s, -0.32 * s), (0.012 * s, -0.30 * s)], 'gold', tauQ(9, 5))
fein.stufe(1.0, 0.36); a = ANFANG('Pilzhaus_Laterne', 12); laterne(a, 1.05)

# ================================================================ Heißluftballon: zwölf Seidenbahnen zwischen Tauen, Sternenband, Sonnengesicht, geflochtener Korb
KV = [(0.80, 2.72), (1.06, 3.05), (1.52, 3.70), (2.12, 4.45), (2.72, 5.30), (3.12, 6.20), (3.27, 7.05), (3.18, 7.90), (2.80, 8.70), (2.15, 9.33), (1.30, 9.73), (0.55, 9.90), (0.24, 9.93)]; fein.stufe(1.0, 0.40); a = ANFANG('Ballon', 21, winkel=40, augen=RUNDUM(((3.2, 1.7), (6, 1.7), (12, 1.8), (30, 3), (60, 8), (1.2, 1.6))), weit=0.5); VB = kurve([(r, 0, z) for r, z in KV], tauQ(5, 4)); NB = 12
SB = [0.0]; [SB.append(SB[-1] + (q - p).length) for p, q in zip(VB, VB[1:])]
def huelle(t):   # Halbmesser und Höhe an der Stelle t (0 Mund, 1 Scheitel)
    s = t * SB[-1]; i = next((i for i in range(len(SB) - 1) if SB[i + 1] >= s - 1e-9), len(SB) - 2); q = (s - SB[i]) / (SB[i + 1] - SB[i]); p = VB[i].lerp(VB[i + 1], q); return p.x, p.z
tz = lambda z: next(i / 400 for i in range(401) if huelle(i / 400)[1] >= z or i == 400)
def bauch(w, t, vor=0.0):   # Punkt auf der Hülle: zwischen den Tauen gebläht
    r, z = huelle(t); k = abs(math.sin(w * NB / 2)); r = r * (1 - 0.050 * (1 - k ** 0.62)) + vor; return (math.sin(w) * r, -math.cos(w) * r, z)
B0, B1 = tz(6.42), tz(7.36); ZO = [(0.0, B0, tauQ(24, 11)), (B0, B1, tauQ(6, 4)), (B1, 1.0, tauQ(18, 9))]
for i in range(NB):
    w0, w1 = tau * i / NB, tau * (i + 1) / NB; c = ('se_r', 'se_c', 'se_t', 'se_c', 'se_g', 'se_c')[i % 6]
    for j, (t0, t1, nv) in enumerate(ZO): flaeche(a, lambda u, v: bauch(w0 + (w1 - w0) * u, t0 + (t1 - t0) * v), fein.genau(tauQ(10, 5)), fein.genau(nv), 'se_b' if j == 1 else c, None, 0.5)
    a.rohr([V(bauch(w0, t, 0.012)) for t in (k / tauQ(44, 18) for k in range(tauQ(45, 19)))], 0.024, 'seil', tauQ(6, 4), spitz=False)
for t, d in ((B0, 0.045), (B1, 0.045)):   # goldene Borten mit Zackenfransen
    P = [V(bauch(tau * k / tauQ(96, 48), t, 0.02)) for k in range(tauQ(97, 49))]; a.rohr(P, d, 'gold', tauQ(8, 5), spitz=False)
zb = tauQ(72, 24)
for k in range(zb): w = tau * (k + 0.5) / zb; b = tau / zb * 0.46; bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in (bauch(w - b, B0 + 0.002, 0.035), bauch(w, B0 - 0.030, 0.045), bauch(w + b, B0 + 0.002, 0.035))][::1]); a.bn += 1; a.blatt = a.bn; a.nimm(bm, 'se_g', None, None); a.blatt = -1
STERN = lambda r, q=0.42, n=5: [(r * (1 if i % 2 == 0 else q) * math.sin(tau * i / (2 * n)), r * (1 if i % 2 == 0 else q) * math.cos(tau * i / (2 * n))) for i in range(2 * n)][::-1]
def auf(w, t, vor=0.0):   # Rahmen auf der Hülle: x quer, z entlang der Bahn, -y nach außen
    p = V(bauch(w, t, vor)); X = (V(bauch(w + 0.02, t)) - V(bauch(w - 0.02, t))).normalized(); Z_ = (V(bauch(w, min(1, t + 0.02))) - V(bauch(w, t - 0.02))).normalized(); Y = Z_.cross(X).normalized(); Z_ = X.cross(Y); return M(((X.x, Y.x, Z_.x, p.x), (X.y, Y.y, Z_.y, p.y), (X.z, Y.z, Z_.z, p.z), (0, 0, 0, 1)))
BM = (B0 + B1) / 2
for i in range(NB):
    w = tau * (i + 0.5) / NB
    if i % 3 == 0 and False: continue
    a.platte(STERN(0.27 if i % 2 else 0.20), 0, 0.045, 'gold', auf(w, BM, -0.012) @ T(0, 0, 0, 0, pi / 2), fase=0.016)
    if PC: [a.platte(STERN(0.07), 0, 0.022, 'gold', auf(w + dx, BM + dz, -0.004) @ T(0, 0, 0, a.r.uniform(0, 1) * 0, pi / 2), fase=0.006) for dx, dz in ((-0.15, 0.028), (0.16, -0.026), (0.14, 0.032), (-0.16, -0.030))]
for k in range(6):   # Sonnen und Monde auf den hellen Bahnen, aufgestickt in Gold
    w = tau * (2 * k + 1.5) / NB; L = auf(w, tz(5.45), 0.004) @ T(0, 0, 0, 0, pi / 2)
    if k % 2 == 0:
        n = 16; a.platte([(0.20 * math.cos(tau * i / tauQ(24, 12)), 0.20 * math.sin(tau * i / tauQ(24, 12))) for i in range(tauQ(24, 12))], 0, 0.030, 'gold', L, fase=0.010)
        for i in range(n): u = tau * i / n; r_ = 0.42 if i % 2 == 0 else 0.33; b = 0.052 if i % 2 == 0 else 0.036; a.platte([(0.225, -b), (r_, 0), (0.225, b)], 0, 0.022, 'gold' if i % 2 == 0 else 'se_g', L @ T(0, 0, 0, u), fase=0.006 if PC else 0)
        if PC: [a.dreh([(0.022, 0), (0.016, 0.010), (0, 0.014)], 'se_b', 10, L @ T(s * 0.07, 0.045, 0.028)) for s in (-1, 1)]; a.rohr([(0.095 * math.sin(t), -0.02 - 0.075 * math.cos(t), 0.034) for t in (-1.1 + 2.2 * i / 8 for i in range(9))], 0.010, 'se_b', 5, L)
    else: a.platte([(x * 6.2, z * 6.2) for x, z in MOND[::tauQ(1, 2)]], 0, 0.030, 'gold', L, fase=0.010 if PC else 0); a.platte(STERN(0.10), 0, 0.026, 'se_g', L @ T(0.13, 0.05, 0), fase=0.006 if PC else 0)
# Kronenring und Wimpel oben
a.dreh([(0.40, 9.90), (0.42, 9.95), (0.30, 9.99), (0.12, 10.02), (0, 10.03)], 'gold', tauQ(24, 12)); seilring(a, 0.30, 9.99, 0.03, 'seil'); a.dreh([(0.12, 10.02), (0.05, 10.06), (0.09, 10.14), (0.04, 10.24), (0, 10.36)], 'gold', tauQ(16, 8))
# Mund mit Ring und Schürze, innen dunkel
a.dreh([(0.74, 2.64), (0.80, 2.60), (0.86, 2.66), (0.84, 2.74), (0.76, 2.72)], 'gold', tauQ(40, 18), hart=False); flaeche(a, lambda u, v: (lambda w, r: (math.sin(w) * r, -math.cos(w) * r, 2.70 + 1.9 * v))(tau * u, 0.76 + 1.15 * v ** 1.15), 24, 2, 'se_g', ringu=True, um=True); a.dreh([(0, 4.62), (2.0, 4.60)], 'dunkel', tauQ(24, 12), innen=True, hart=True)
flaeche(a, lambda u, v: (lambda w: (math.sin(w) * (0.86 + 0.05 * v), -math.cos(w) * (0.86 + 0.05 * v), 2.70 - (0.10 + 0.13 * abs(math.sin(w * 8))) * v))(tau * u), fein.genau(tauQ(96, 48)), 2, 'se_r', ringu=True, um=True)
# Korb: Staken und Ruten, die wirklich darüber und darunter laufen
RK_ = lambda z: 0.60 + 0.12 * (z / 0.92) + 0.03 * math.sin(pi * z / 0.92); ST_ = 22; nr = tauQ(15, 7); ns = tauQ(66, 22)
if PC:
    for j in range(nr): z = 0.07 + 0.80 * j / (nr - 1); a.rohr([((RK_(z) + 0.016 * math.cos(ST_ / 2 * w + pi * j)) * math.sin(w), -(RK_(z) + 0.016 * math.cos(ST_ / 2 * w + pi * j)) * math.cos(w), z) for w in (tau * k / ns for k in range(ns + 1))], 0.031, 'rute', 6, spitz=False)
    for k in range(ST_): w = tau * k / ST_; a.rohr([((RK_(z) + 0.004) * math.sin(w), -(RK_(z) + 0.004) * math.cos(w), z) for z in (0.02, 0.3, 0.6, 0.90)], 0.020, 'rute', 6, spitz=False)
else: flaeche(a, lambda u, v: (lambda w, z: (RK_(z) * math.sin(w), -RK_(z) * math.cos(w), z))(tau * u, 0.03 + 0.87 * v), fein.genau(20), fein.genau(2), 'korb', ringu=True, uv=lambda u, v: (u * 6, v * 1.1))
flaeche(a, lambda u, v: (lambda w, z: ((RK_(z) - 0.045) * math.sin(w), -(RK_(z) - 0.045) * math.cos(w), z))(tau * u, 0.06 + 0.84 * v), 24, 1, 'korb', ringu=True, um=True, uv=lambda u, v: (u * 6, v * 1.1)); a.dreh([(0, 0.065), (0.60, 0.065)], 'diele', tauQ(24, 12), hart=True); seilring(a, RK_(0) + 0.01, 0.035, 0.040, 'rute')
a.rohr([(0.735 * math.sin(w), -0.735 * math.cos(w), 0.93) for w in (tau * k / tauQ(40, 18) for k in range(tauQ(41, 19)))], 0.062, 'leder', tauQ(10, 6), spitz=False)
if PC: [a.rohr([(0.735 * math.sin(w) + 0.069 * math.sin(w) * math.cos(t), -0.735 * math.cos(w) - 0.069 * math.cos(w) * math.cos(t), 0.93 + 0.069 * math.sin(t)) for t in (tau * q / 8 for q in range(9))], 0.008, 'seil', 4, spitz=False) for w in (tau * (k + 0.5) / 24 for k in range(24))]
for k in range(8):   # Taue vom Korb zum Mundring, mit Kauschen
    w = tau * (k + 0.5) / 8; p, q = V((0.735 * math.sin(w), -0.735 * math.cos(w), 0.88)), V((0.82 * math.sin(w), -0.82 * math.cos(w), 2.66)); a.rohr([p, p.lerp(q, 0.5), q], 0.019, 'seil', tauQ(7, 4), spitz=False); PC and [a.dreh([(0.034, -0.03), (0.040, 0.0), (0.034, 0.03)], 'leder', 9, M.Translation(p.lerp(q, t))) for t in (0.10, 0.93)]
for k in range(4):   # Stangen mit Lederhülle, dazwischen der Brennerrahmen
    w = tau * k / 4 + pi / 4; a.rohr([(0.70 * math.sin(w), -0.70 * math.cos(w), 0.95), (0.42 * math.sin(w), -0.42 * math.cos(w), 1.78)], 0.026, 'leder', tauQ(8, 5), spitz=False)
seilring(a, 0.42, 1.78, 0.022, 'eisen', n=tauQ(28, 14)); [a.rohr([(0.42 * math.cos(w), 0.42 * math.sin(w), 1.78), (-0.42 * math.cos(w), -0.42 * math.sin(w), 1.78)], 0.016, 'eisen', tauQ(7, 4), spitz=False) for w in (0.4, 0.4 + pi / 2)]
a.dreh([(0, 1.62), (0.05, 1.62), (0.12, 1.68), (0.15, 1.76), (0.15, 1.86), (0.12, 1.88), (0.10, 1.80), (0, 1.79)], 'kupfer', tauQ(22, 11)); [a.rohr([(0.10 * math.cos(w), 0.10 * math.sin(w), 1.80), (0.135 * math.cos(w), 0.135 * math.sin(w), 1.86), (0.06 * math.cos(w), 0.06 * math.sin(w), 1.93)], 0.010, 'gold', 5) for w in (tau * i / 5 for i in range(5))] if PC else None
a.lage = T(0.30, 0.26, 0.07); a.dreh([(0.13, 0), (0.14, 0.03), (0.14, 0.52), (0.10, 0.58), (0.03, 0.61), (0.03, 0.66), (0, 0.66)], 'kupfer', tauQ(18, 9)); a.lage = M.Identity(4); a.rohr([(0.30, 0.26, 0.72), (0.26, 0.24, 1.1), (0.10, 0.12, 1.45), (0, 0, 1.64)], 0.013, 'eisen', 6)   # Kupferflasche mit Schlauch
for k in range(5):   # Sandsäcke
    w = tau * k / 5 + 0.35; mehlsack(a, T(0.90 * math.sin(w), -0.90 * math.cos(w), 0.34, w), 0.36, 'sack'); a.rohr([(0.90 * math.sin(w), -0.90 * math.cos(w), 0.64), (0.86 * math.sin(w), -0.86 * math.cos(w), 0.80), (0.79 * math.sin(w), -0.79 * math.cos(w), 0.92)], 0.012, 'seil', tauQ(6, 4))
nb = 10
for k in range(nb):   # Girlande aus Tuch am Korbrand
    w0, w1 = tau * k / nb, tau * (k + 1) / nb; flaeche(a, lambda u, v: (lambda w, d: (math.sin(w) * (0.80 + 0.012 * math.sin(v * 9 + k)), -math.cos(w) * (0.80 + 0.012 * math.sin(v * 9 + k)), 0.90 - d * v - 0.02))(w0 + (w1 - w0) * u, 0.02 + 0.17 * math.sin(pi * u)), fein.genau(tauQ(8, 4)), 3, ('se_r', 'se_g', 'se_t')[k % 3], None, 0.5, um=False); PC and a.dreh([(0, -0.03), (0.032, 0), (0, 0.03)], 'gold', 9, T(0.80 * math.sin(w0), -0.80 * math.cos(w0), 0.885))
# Fernrohr, Deckenrolle, Tritt, Ankerpflock mit Tau
a.rohr([(-0.40, -0.52, 1.02), (-0.52, -0.80, 1.14)], 0.034, 'gold', tauQ(12, 7), spitz=False); a.rohr([(-0.52, -0.80, 1.14), (-0.62, -1.03, 1.24)], 0.044, 'leder', tauQ(12, 7), spitz=False); a.dreh([(0.052, -0.02), (0.054, 0.02), (0.040, 0.02)], 'gold', tauQ(14, 7), M.Translation((-0.62, -1.03, 1.24)) @ V((-0.10, -0.23, 0.10)).to_track_quat('Z', 'Y').to_matrix().to_4x4()); a.rohr([(-0.50, -0.545, 0.95), (-0.50, -0.76, 1.12)], 0.013, 'eisen', 5)
a.quader((0.62, 0.30, 0.05), 'diele', T(0.05, -1.02, 0.22), fase=0.012); [a.quader((0.05, 0.26, 0.24), 'fach', T(0.05 + s * 0.25, -1.02, 0), fase=0.010) for s in (-1, 1)]; a.quader((0.60, 0.05, 0.10), 'fach_q', T(0.05, -0.93, 0.09), fase=0.008)
a.rohr([(1.95, -0.95, -0.12), (2.02, -1.00, 0.34)], 0.045, 'fach', tauQ(9, 5)); a.rohr(kurve([(0.64, -0.34, 0.86), (1.15, -0.60, 0.38), (1.62, -0.82, 0.20), (2.00, -0.985, 0.24)], 5), 0.017, 'seil', tauQ(7, 4)); PC and [seilring(a, 0.058, 0, 0.015, 'seil', T(2.00, -0.985, 0.235 + 0.028 * k, 0, 0.0, 0.15), 14) for k in range(3)]
a.lage = T(-0.86, -0.62, 0.05); a.lage = M.Identity(4)
# Wimpel am Mundring (Tuch, Ursprung = Aufhängung; vier Stück, im Spiel gedreht)
fein.stufe(1.0, 0.5); a = ANFANG('Ballon_Wimpel', 22, beidseitig=True); flaeche(a, lambda u, v: ((u - 0.5) * 0.36 * (1 - 0.985 * v), 0.02 * math.sin(6 * v + u * 2), -0.64 * v), fein.genau(tauQ(6, 2)), fein.genau(tauQ(10, 5)), 'se_r', None, 0.5, um=True); a.rohr([(-0.19, 0, 0), (0.19, 0, 0)], 0.014, 'gold', tauQ(6, 4)); a.dreh([(0, -0.05), (0.03, -0.01), (0, 0.03)], 'gold', tauQ(9, 5), T(0, 0.0, -0.65)); a.platte(STERN(0.075), 0, 0.006, 'se_g', T(0, 0.008, -0.17, 0, pi / 2), fase=0, unten=True)

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wiese3.py'), encoding='utf8').read()) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wiese3.py')) else None
