# Die Objekte der Wiese (Ebene 1) außerhalb des Dorfs: Windmühle, Pilzhaus, Heißluftballon, Bienenkörbe, Vogelscheuche, Heu, Vogelhaus, Blumenwagen, Picknick, Kaninchenbau, Feenpilze, Sonnenblumen.
#   python3 wiese.py schau|zahl|back   NUR=WS_Name,…   MOBIL=1 = Fassung für die Brille   ZIEL=Ordner
# Maße, Ursprung und Kollision sind die der alten Stücke (assets/lebenswelt/w1.glb); im Spiel setzt v2/js/wiesenwerk.js sie zusammen und bewegt die Teile. Schauseite -y (im Spiel +z).
from wstoffe import *
RUNDUM = lambda R=((4, 1.7), (8, 1.7), (15, 1.8), (30, 3), (3, 5)): [V((math.cos(w) * r, math.sin(w) * r, z)) for r, z in R for w in (tau * (i + 0.3) / 12 for i in range(12))]
BL = ('bl_r', 'bl_p', 'bl_w'); BL2 = ('bl_l', 'bl_w', 'bl_g'); BL5 = ('bl_r', 'bl_p', 'bl_w', 'bl_l', 'bl_g')

# ================================================================ Windmühle: runder Fuß aus Bruchstein, darauf ein achteckiges Fachwerk, Umgang, drehbare Haube
H, R0, R1 = 6.3, 2.35, 1.62; fm = lambda z: R0 + (R1 - R0) * (max(0, z) / H) ** 0.85; KI = math.atan((R0 - R1) / H); ZU = 3.55; NEIG = math.radians(10); NABE = V((0, -2.30, 6.92))   # NEIG: die Welle steigt nach vorn an, so gehen die Flügel unten frei am Umgang vorbei
fein.stufe(1.0, 0.34); a = ANFANG('Windmuehle', 1, winkel=38, augen=RUNDUM(((5, 1.7), (9, 1.7), (16, 1.8), (30, 3), (5, 6), (7, 11))), weit=1.0); o = V((3.3, 0, 0)); VON = a
def loch(w, z, b, h):   # frei bleiben Tür, Fenster und die Stellen, an denen der Putz noch hält
    x = w * fm(z)
    if abs(x) - b < 0.90 and z - h < 2.62: return True
    if any(abs((w - ww + pi) % tau - pi) * fm(z) - b < 0.42 and abs(z - zz) - h < 0.62 for ww, zz in ((1.25, 2.15), (-1.25, 2.15), (3.0, 2.2))): return True
    return z > 1.05 and noise.noise(V((math.cos(w) * 2.2, math.sin(w) * 2.2, z * 0.9)) + o) + 0.13 * (z - 1.9) > 0.06
a.dreh([(fm(z), z) for z in (-0.2, 0.6, 1.4, 2.2, 3.0, ZU + 0.1)], 'putz_s', tauQ(48, 20)); kegelsteine(a, fm, 0.0, ZU - 0.12, KI, unten=0.3, loch=loch)
a.dreh(RU([(fm(ZU) - 0.02, ZU - 0.16), (fm(ZU) + 0.12, ZU - 0.12), (fm(ZU) + 0.16, ZU - 0.02), (fm(ZU) + 0.10, ZU + 0.06), (fm(ZU) - 0.3, ZU + 0.07)]), 'hau', tauQ(48, 20), hart=True)
# Tür mit Bogen aus Keilsteinen
a.lage = rund(0, fm(0.9) + 0.11, 0.0, KI); TP = bogenloch(0.60, 0.0, 1.75, 2.12); laibung(a, TP, -0.20, 0.06, 'hau'); keile(a, TP[1:-1], 0.24, -0.24, 0.05, n=9)
for s in (-1, 1):
    z = -0.05
    for i, h in enumerate((0.40, 0.33, 0.37, 0.32, 0.36)): w = 0.29 if i % 2 else 0.22; a.quader((w, 0.32, h - 0.012), 'hau', T(s * (0.60 + w / 2), -0.08, z), fase=0.028, rau=0.007, teil=tauQ(1, 0)); z += h + 0.004
for i in range(tauQ(6, 4)): n = tauQ(6, 4); b = 1.20 / n; x = -0.60 + b * (i + 0.5); zz = 1.75 + 0.37 * math.sqrt(max(0, 1 - (x / 0.60) ** 2)); Q_(a, x, -0.005, 0.0, b - 0.007, 0.05, zz - 0.004, 'laden_t', fase=0.008)
for z in (0.42, 1.50): a.leiste([(-0.56, z), (0.34, z)], [(-0.030, -0.030), (-0.024, -0.046), (0.024, -0.046), (0.030, -0.030)], 'eisen', glatt=False); schnecke(a, 0.40, -0.044, z, 0.07, 1, 'eisen', 0.013) if PC else None; [niete(a, x, -0.046, z, 0.013) for x in (-0.46, -0.24, 0.0, 0.22)]
fein.ringgriff(a, (0.40, -0.036, 0.98), 0.055, 'gold'); a.platte([(x * 1.6, z * 1.6) for x, z in HERZ[::tauQ(1, 2)]], 0, 0.008, 'glas', T(0, -0.030, 1.72, 0, pi / 2), fase=0)
a.lage = M.Identity(4); a.fels((2.0, 1.0, 0.34), 'hau', T(0.05, -fm(0) - 0.30, -0.18), rau=0.08, fein=tauQ(3, 1), schnitte=2); a.fels((1.5, 0.75, 0.30), 'hau', T(-0.02, -fm(0) - 0.16, -0.02), rau=0.06, fein=tauQ(3, 1), schnitte=2)
a.lage = rund(0, fm(2.75), 2.72, KI); a.platte([(x * 2.6, z * 2.6) for x, z in MOND], 0, 0.03, 'gold', T(-0.02, -0.06, 0.12, 0, pi / 2), fase=0.006); a.lage = M.Identity(4)   # goldener Mond über der Tür
# Fenster im Mauerwerk: rundbogig, mit Läden
for w, z in ((1.25, 1.72), (-1.25, 1.72), (3.0, 1.78)):
    a.lage = rund(w, fm(z + 0.4) + 0.05, z, KI); kleinfenster(a, 0, 0, 0.52, 0.82, y=-0.02, rund=True, farbe='laden_r'); Q_(a, 0, 0.03, -0.17, 0.92, 0.24, 0.11, 'hau', fase=0.022); a.lage = M.Identity(4)
    if abs(w) < 2: a.lage = rund(w, fm(z) + 0.02, z - 0.44, KI); kasten_ = blumen(a, -0.36, 0.36, -0.14, 0.24, 13, BL2, hoch=0.13, haengt=0.12); Q_(a, 0, -0.15, 0.04, 0.80, 0.20, 0.20, 'hell_q', fase=0.012); [Q_(a, s * 0.27, -0.11, -0.12, 0.07, 0.14, 0.17, 'fach', fase=0.012) for s in (-1, 1)]; a.lage = M.Identity(4)
# Achteckiges Fachwerk
A0, A1, Z0 = fm(ZU) - 0.08, R1 - 0.02, ZU + 0.07; KA = math.atan((A0 - A1) * math.cos(pi / 8) / (H - Z0)); hw = (H - Z0) / math.cos(KA); tb = math.tan(pi / 8)
for i in range(8):
    w = tau * i / 8; ap0, ap1 = A0 * math.cos(pi / 8), A1 * math.cos(pi / 8); a.lage = rund(w, ap0, Z0, KA); b0, b1 = ap0 * tb, ap1 * tb; bz = lambda z: b0 + (b1 - b0) * z / hw
    fen, tuer_ = i in (0, 3, 5), i == 2; P = [(-b0, 0, 0), (b0, 0, 0), (b1, 0, hw), (-b1, 0, hw)]; bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); a.nimm(bm, 'putz', None, 0.5)
    B_(a, -b0, 0.09, b0, 0.09, 0.18, -0.085, 0.03, 'fach_q'); B_(a, -b1, hw - 0.10, b1, hw - 0.10, 0.20, -0.085, 0.03, 'fach_q')
    if fen:
        kleinfenster(a, 0, 0.92, 0.46, 0.80, y=-0.02, farbe='laden_t'); B_(a, -bz(0.72), 0.72, bz(0.72), 0.72, 0.12, -0.07, 0.03, 'fach_q'); [B_(a, s * 0.10, 0.18, s * bz(0.4) * 0.78, 0.66, 0.10, -0.06, 0.03, 'fach') for s in (-1, 1)]
        a.lage = a.lage @ T(0, 0, 2.05); PC and a.platte([(x * 1.5, z * 1.5) for x, z in HERZ], 0, 0.012, 'laden_r', T(0, -0.010, 0.06, 0, pi / 2), fase=0.003)
    elif tuer_:   # Tür zum Umgang
        Q_(a, 0, -0.03, 0.12, 0.74, 0.07, 1.70, 'dunkel', fase=0); [Q_(a, -0.27 + 0.18 * k, -0.055, 0.12, 0.174, 0.045, 1.70, 'laden_t', fase=0.007) for k in range(4)]; [B_(a, s * 0.42, 0.10, s * 0.42, 1.90, 0.11, -0.10, 0.03, 'hell') for s in (-1, 1)]; B_(a, -0.54, 1.93, 0.54, 1.93, 0.14, -0.12, 0.03, 'hell_q'); [Q_(a, 0, -0.082, z, 0.66, 0.018, 0.06, 'eisen', fase=0.004) for z in (0.45, 1.40)]; niete(a, 0.26, -0.085, 0.95, 0.03, 'gold')
    else:
        k = 0.10 if i % 2 else -0.10; B_(a, -bz(0.3) * 0.86, 0.22, bz(hw) * 0.80, hw - 0.24, 0.12, -0.065, 0.03, 'fach', bogen=0.06); B_(a, bz(0.3) * 0.86, 0.22, -bz(hw) * 0.80, hw - 0.24, 0.12, -0.055, 0.03, 'fach', bogen=0.06); a.quader((0.24, 0.05, 0.24), 'fach_r', T(0, -0.062, hw * 0.485), fase=0.014, grav=dict(b=0.20, h=0.20, z=0.02))
    kr = math.atan((A0 - A1) / (H - Z0)); a.lage = rund(w + pi / 8, A0 - 0.02, Z0, kr); a.quader((0.21, 0.15, (H - Z0) / math.cos(kr) - 0.01), 'fach', T(0, 0.02, 0), fase=0.020); a.lage = M.Identity(4)
# Umgang: Dielen, Streben, Geländer mit Andreaskreuzen
RA = 2.62; n = tauQ(40, 20)
for k in range(n): w = tau * k / n; a.quader((tau * RA / n - 0.012, RA - fm(ZU) + 0.18, 0.05), 'diele_y', rund(w, (RA + fm(ZU) - 0.18) / 2, ZU + 0.085) @ T(0, 0, 0, 0, a.r.uniform(-0.01, 0.01)), fase=0.008, keil=(1, 1))
a.dreh([(RA - 0.10, ZU + 0.0), (RA - 0.03, ZU + 0.0), (RA - 0.03, ZU + 0.09), (RA - 0.10, ZU + 0.09)], 'fach', tauQ(48, 20), hart=True)
NP = 12
for k in range(NP):
    w = tau * (k + 0.5) / NP; a.lage = rund(w, 0, 0); r_ = RA - 0.075; Q_(a, 0, -r_, ZU + 0.10, 0.095, 0.095, 0.92, 'fach', fase=0.014); a.dreh([(0.0, 0.0), (0.050, 0.0), (0.040, 0.02), (0.058, 0.055), (0.030, 0.10), (0, 0.11)], 'gold' if k % 3 == 1 else 'hell', tauQ(12, 7), T(0, -r_, ZU + 1.02))
    zi = ZU - 1.02; a.rohr([(0, -(fm(zi) + 0.0), zi), (0, -(fm(zi) + 0.24), zi + 0.34), (0, -(RA - 0.35), ZU - 0.16), (0, -(RA - 0.10), ZU + 0.02)], [0.062, 0.058, 0.055, 0.05], 'fach', tauQ(8, 5), spitz=False); Q_(a, 0, -(fm(zi) + RA - 0.1) / 2, ZU - 0.02, 0.11, RA - fm(ZU) + 0.12, 0.12, 'fach', fase=0.012); a.quader((0.20, 0.22, 0.20), 'hau', T(0, -fm(zi) - 0.02, zi - 0.14), fase=0.03)
    w0, w1 = w, w + tau / NP; p = lambda w, z: V((math.sin(w) * r_, -math.cos(w) * r_, z)); a.lage = M.Identity(4)
    for z, d in ((ZU + 0.98, 0.036), (ZU + 0.30, 0.024)): a.rohr([p(w0 + (w1 - w0) * t, z) for t in tauQ((0, 0.25, 0.5, 0.75, 1), (0, 0.5, 1))], d, 'hell', tauQ(8, 5), spitz=False)
    if k % 2 == 0: [a.rohr([p(w0 + 0.03, z0), p((w0 + w1) / 2, (z0 + z1) / 2 + 0.0) * 1.0, p(w1 - 0.03, z1)], 0.022, 'hell', tauQ(6, 4), spitz=False) for z0, z1 in ((ZU + 0.32, ZU + 0.95), (ZU + 0.95, ZU + 0.32))]
    else: [a.rohr([p(w0 + (w1 - w0) * t, ZU + 0.12), p(w0 + (w1 - w0) * t, ZU + 0.97)], 0.018, 'hell', tauQ(6, 4), spitz=False) for t in tauQ((0.2, 0.4, 0.6, 0.8), (0.33, 0.67))]
# Blumenkästen und Laternen am Geländer
for w in (-0.79, 0.79, 2.36, -2.36): a.lage = rund(w, RA - 0.02, ZU + 0.44); Q_(a, 0, -0.10, 0, 0.92, 0.18, 0.17, 'laden_o', fase=0.012); blumen(a, -0.40, 0.40, -0.10, 0.17, 15, BL if w < 0 else BL2, hoch=0.16, haengt=0.16); a.lage = M.Identity(4)
# Haube: Kegeldach mit goldenem Rautenband, Traufe, Knauf
RD, HD = 2.10, 2.42; a.dreh([(R1 - 0.12, H - 0.04), (R1 + 0.06, H + 0.02), (RD - 0.05, H + 0.03), (RD + 0.02, H + 0.07)], 'diele', tauQ(40, 18), hart=True); [Q_(a, 0, -(R1 + RD) / 2 + 0.02, 0, 0.09, RD - R1 + 0.14, 0.11, 'fach', fase=0.012) for a.lage in [rund(tau * (k + 0.5) / tauQ(20, 12), 0, H - 0.09) for k in range(tauQ(20, 12))]]; a.lage = M.Identity(4)
a.dreh([(RD - 0.02, H + 0.03), (RD, H + 0.10), (RD * 0.70, H + 0.60), (RD * 0.40, H + 1.25), (0.05, H + HD)], 'schuppe', tauQ(40, 18), hart=True); kegeldach(a, RD, H + 0.05, HD, 'schuppe', muster=lambda i, j: 'ziegel_g' if j in (4, 10) and i % 2 == 0 or j in (5, 11) and i % 2 == 0 else None)
a.dreh([(0.0, 0.0), (0.16, -0.10), (0.19, -0.04), (0.09, 0.08), (0.06, 0.18), (0.13, 0.28), (0.155, 0.38), (0.11, 0.49), (0.035, 0.56), (0.022, 0.86), (0, 0.92)], 'gold', tauQ(20, 10), T(0, 0, H + HD - 0.02))
# Wellkopf: Giebelhäuschen in der Haube, aus dem die Flügelwelle kommt
WK = M.Translation(NABE) @ T(0, 0, 0, 0, -NEIG); a.lage = WK; Q_(a, 0, 1.32, -0.42, 0.92, 1.30, 0.84, 'hell', fase=0.02); [Q_(a, s * 0.44, 0.66, -0.46, 0.13, 0.13, 0.94, 'fach', fase=0.015) for s in (-1, 1)]; Q_(a, 0, 0.66, -0.50, 1.02, 0.13, 0.13, 'fach_q', fase=0.015); Q_(a, 0, 0.66, 0.36, 1.02, 0.13, 0.13, 'fach_q', fase=0.015); a.platte([(-0.46, 0), (0.46, 0), (0, 0.50)], 0, 0.04, 'hell', T(0, 0.70, 0.46, 0, pi / 2), fase=0); PC and a.quader((0.30, 0.04, 0.20), 'fach_f', T(0, 0.655, 0.52), fase=0.01, grav=dict(b=0.27, h=0.17, z=0.015))
a.dreh([(0.30, -0.06), (0.30, 0.06), (0.17, 0.08)], 'eisen', tauQ(20, 10), T(0, 0.62, 0, 0, pi / 2)); a.rohr([(0, 1.0, 0), (0, 0.02, 0)], 0.15, 'fach', tauQ(16, 9), spitz=False); [a.dreh([(0.158, -0.03), (0.166, -0.025), (0.166, 0.025), (0.158, 0.03)], 'eisen', tauQ(18, 9), T(0, y, 0, 0, pi / 2), hart=True) for y in (0.14, 0.44)]
for s in (-1, 1): N_ = V((s * 0.60, 0, -0.62)).normalized(); dachfeld(a, (0, 1.24, 1.05), (0, -1, 0), N_, 1.46, 0.92, 'schuppe', 0.9); bm = bmesh.new(); G_ = [V((0, 1.97, 1.045)), V((0, 0.51, 1.045))]; bm.faces.new([bm.verts.new(p) for p in (G_[0], G_[1], G_[1] + N_ * 0.90, G_[0] + N_ * 0.90)]); a.nimm(bm, 'diele', None, 0.5); a.rohr([V((0, 0.50, 1.04)), V((0, 0.50, 1.04)) + N_ * 0.95], 0.045, 'fach', tauQ(8, 4), spitz=False)
a.rohr([(0, 0.44, 1.08), (0, 2.0, 1.08)], 0.062, 'ziegel_g', tauQ(10, 6), spitz=False); a.dreh([(0, -0.03), (0.07, 0), (0.075, 0.05), (0.03, 0.10), (0, 0.16)], 'gold', tauQ(12, 7), T(0, 0.44, 1.08, 0, pi / 2)); a.lage = M.Identity(4)
# Steert (Balken zum Drehen der Haube) hinten, mit Kette am Geländer
[a.rohr([V((s * 0.75, 1.55, H + 0.10)), V((s * 0.10, 2.86, ZU + 0.55))], 0.055, 'fach', tauQ(8, 5), spitz=False) for s in (-1, 1)]; a.rohr([V((0, 1.4, H + 0.42)), V((0, 2.96, ZU + 0.28))], 0.075, 'fach', tauQ(10, 6), spitz=False); a.rohr([(-0.40, 2.90, ZU + 0.60), (0.40, 2.90, ZU + 0.60)], 0.032, 'hell', tauQ(8, 5), spitz=False)
# Sackaufzug über der Umgangstür
a.lage = rund(pi / 2, 0, 0); a.rohr([(0, -1.5, 6.02), (0, -2.52, 6.10)], 0.055, 'fach', tauQ(8, 5), spitz=False); a.dreh([(0.0, -0.04), (0.09, -0.04), (0.06, 0), (0.09, 0.04), (0, 0.04)], 'eisen', tauQ(14, 8), T(0, -2.42, 5.99, 0, 0, pi / 2)); a.rohr([(0, -2.51, 5.99), (0.0, -2.52, 5.4), (0.0, -2.50, 4.72)], 0.014, 'seil', tauQ(6, 4), spitz=False); a.rohr([(0, -2.50, 4.74), (0.05, -2.50, 4.68), (0.05, -2.50, 4.60), (0, -2.50, 4.57), (-0.045, -2.50, 4.61)], 0.013, 'eisen', 6) if PC else None; a.lage = M.Identity(4)
def mehlsack(a, L, h=0.62, mat='sack', offen=False, lager=False):
    a.lage = L; r = h * 0.40; f = lambda w: 1 + 0.05 * math.sin(4 * w + 0.6) + 0.035 * math.sin(7 * w); P = [(r * 0.78, 0), (r * 1.02, h * 0.08), (r * 1.08, h * 0.30), (r * 0.94, h * 0.58), (r * 0.60, h * 0.76), (r * 0.26, h * 0.83)]
    a.dreh(P + ([(r * 0.44, h * 0.93), (r * 0.40, h * 1.0), (0, h * 0.90)] if not offen else [(r * 0.62, h * 0.90), (r * 0.70, h * 0.93), (r * 0.60, h * 0.88)]), mat, tauQ(26, 12), kante=f)
    if offen: a.dreh([(r * 0.60, h * 0.84), (r * 0.40, h * 0.92), (0, h * 0.97)], 'sahne', tauQ(18, 9))
    else: seilring(a, r * 0.31, h * 0.835, 0.014, n=tauQ(16, 8)); PC and a.rohr([(r * 0.3, 0, h * 0.83), (r * 0.62, -0.02, h * 0.74), (r * 0.70, -0.05, h * 0.60)], 0.010, 'seil', 5)
    a.lage = M.Identity(4)
for x, y, z, rz, h, k in ((1.28, -2.26, 0, 0.3, 0.66, 0), (1.80, -1.98, 0, 1.4, 0.62, 0), (1.18, -2.72, 0, 2.2, 0.56, 1), (1.60, -2.18, 0.50, 2.6, 0.58, 0)): mehlsack(a, T(x, y, z, rz, -0.25 if z else a.r.uniform(-0.05, 0.05)), h, 'sack' if h != 0.62 else 'segel', offen=bool(k))
MS = T(-1.72, -2.02, 0.56, 0.78, 0) @ T(0, 0, 0, 0, pi / 2 - 0.20); a.dreh([(0.13, 0.10), (0.52, 0.10), (0.56, 0.07), (0.56, -0.07), (0.52, -0.10), (0.13, -0.10), (0.13, 0.10)], 'hau', tauQ(36, 16), MS, hart=True, rau=0.004); [a.quader((0.36, 0.020, 0.012), 'dunkel', MS @ T(0, 0, 0.098, tau * i / 10) @ T(0.33, 0.03 * (i % 2), 0, 0.35), fase=0) for i in range(tauQ(10, 5))]   # Mühlstein mit Schärfung
a.fels((0.4, 0.3, 0.25), 'stein', T(-1.45, -2.52, -0.05), fein=tauQ(3, 1)); a.rohr([(-1.10, -2.72, 0.02), (-0.98, -2.40, 0.86), (-0.93, -2.28, 1.30)], 0.020, 'hell', tauQ(7, 5), spitz=False); a.dreh([(0.03, 0.0), (0.13, 0.05), (0.09, 0.32), (0.035, 0.38)], 'rute', tauQ(14, 7), T(-1.115, -2.77, -0.03, 0.4, -0.36), kante=lambda w: 1 + 0.10 * math.cos(9 * w))   # Besen
stamm(a, (2.36, 1.1, 0.16), (2.36, -0.25, 0.16), 0.15); stamm(a, (2.64, 1.0, 0.14), (2.64, -0.30, 0.14), 0.135); stamm(a, (2.50, 1.05, 0.40), (2.50, -0.20, 0.40), 0.14)   # Holz am Fuß
for w, z, l in ((-2.1, 0.05, 3.2), (2.45, 0.05, 2.9), (-0.62, 0.1, 2.3)): p = rund(w, fm(0) + 0.05, z).translation; a.ranke(tuple(p), tauQ(0.115, 0.20), 'efeu', l * tauQ(1, 0.9), richt=(math.sin(w), -math.cos(w), 0), dicht=tauQ(26, 9), breit=0.20, zweige=3)
for i in range(tauQ(16, 7)): w = a.r.uniform(0.7, tau - 0.7); a.haube((a.r.uniform(0.22, 0.5), 0.20, 0.07), 'moos', T(*((rund(w, fm(0) + 0.10, a.r.uniform(-0.02, 0.05)).translation)), w))
# Flügelkreuz (Ursprung = Nabe, dreht sich um die geneigte Welle): Ruten, Gatter mit Verwindung, geblähte Segeltücher
fein.stufe(1.0, 0.42); a = ANFANG('Windmuehle_Fluegel', 2, augen=[V((x, y, z)) for y in (-3, -7, -14, -26, 5, 12) for x in (-6, -2, 2, 6) for z in (-5, 0, 3)], beidseitig=True)
a.dreh([(0, 0.34), (0.10, 0.33), (0.20, 0.24), (0.22, 0.14), (0.27, 0.12), (0.27, -0.12), (0.20, -0.14), (0, -0.14)], 'eisen', tauQ(20, 11), T(0, 0, 0, 0, pi / 2)); a.dreh([(0.12, 0.30), (0.13, 0.33), (0.09, 0.40), (0, 0.44)], 'gold', tauQ(18, 9), T(0, 0, 0, 0, pi / 2)); [niete(a, 0.235 * math.cos(tau * i / 8 + 0.2), -0.12, 0.235 * math.sin(tau * i / 8 + 0.2), 0.022, 'gold') for i in range(8)]
for k in range(4):
    a.lage = M.Rotation(k * pi / 2 + 0.35, 4, 'Y'); tw = lambda z: math.radians(17 - 15 * (z - 0.9) / 3.4); yy = 0.05 if k % 2 else -0.05
    a.leiste([(0, 0.0), (0, 2.2), (0, 4.36)], [(-0.075, yy + 0.065), (-0.075, yy - 0.065), (0.075, yy - 0.065), (0.075, yy + 0.065)], 'fach', glatt=False); pt = lambda x, z, d=0.0: V((x * math.cos(tw(z)), yy - 0.075 - d * math.cos(tw(z)) + x * math.sin(tw(z)), z)); X0, X1 = -0.22, 0.98; ns = tauQ(12, 7)
    for i in range(ns): z = 0.92 + 3.32 * i / (ns - 1); a.rohr([pt(X0, z), pt(X1, z)], 0.021, 'hell', tauQ(6, 4), spitz=False)
    for x in tauQ((X0 + 0.02, 0.30, 0.64, X1 - 0.02), (X0 + 0.02, X1 - 0.02)): a.rohr([pt(x, 0.88 + 3.40 * i / 4, 0.026) for i in range(5)], 0.016, 'hell', tauQ(6, 4), spitz=False)
    m = tauQ(6, 3); nf = 6   # Segel: sechs Bahnen, abwechselnd hell und rot, jede gebläht; unten ein Stück aufgetucht
    for j in range(nf):
        z0, z1 = 1.02 + 3.16 * j / nf, 1.02 + 3.16 * (j + 1) / nf
        flaeche(a, lambda u, v: tuple(pt(X0 + 0.05 + (X1 - X0 - 0.09) * u, z0 + (z1 - z0) * v, 0.05 + 0.15 * math.sin(pi * u) ** 0.8 * (0.55 + 0.45 * math.sin(pi * (j + v) / nf)) + 0.035 * math.sin(pi * v) * math.sin(pi * u))), fein.genau(tauQ(10, 4)), fein.genau(tauQ(5, 2)), 'segel_r' if j % 2 else 'segel', None, 0.5 + 0.02 * k)
    a.rohr([pt(X0 + 0.05 + (X1 - X0 - 0.09) * u, 4.20, 0.05 + 0.10 * math.sin(pi * u)) for u in (0, 0.25, 0.5, 0.75, 1)], 0.022, 'seil', tauQ(6, 4)); a.rohr([pt(X0 + 0.05 + (X1 - X0 - 0.09) * u, 1.00, 0.06 + 0.10 * math.sin(pi * u)) for u in (0, 0.25, 0.5, 0.75, 1)], [0.03, 0.055, 0.06, 0.055, 0.03], 'segel', tauQ(8, 5))
    if PC: [(a.rohr([pt(x, z, 0.0), pt(x, z, 0.075)], 0.012, 'seil', 5), a.rohr([pt(x - 0.03, z, 0.02), pt(x, z, 0.06), pt(x + 0.03, z, 0.02)], 0.010, 'seil', 5)) for x in (X0 + 0.04, X1 - 0.04) for z in (1.02, 1.55, 2.08, 2.60, 3.13, 3.66, 4.18)]
    a.dreh([(0.0, 0.0), (0.05, 0.0), (0.06, 0.05), (0.03, 0.10), (0, 0.11)], 'gold', tauQ(10, 6), T(0, yy, 4.36)); a.lage = M.Identity(4)
# Wetterfahne: Müllersack mit Ähre dreht sich auf dem Knauf (Ursprung unten an der Achse)
fein.stufe(1.0, 0.34); a = ANFANG('Windmuehle_Fahne', 3, beidseitig=True); a.dreh([(0.0, -0.10), (0.022, -0.10), (0.018, 0.40), (0, 0.44)], 'eisen', 8); a.rohr([(-0.50, 0, 0.04), (0.55, 0, 0.04)], 0.014, 'gold', 6); a.platte([(0.55, -0.02), (0.74, 0.04), (0.55, 0.10)], 0, 0.018, 'gold', T(0, 0.009, 0, 0, pi / 2), fase=0, unten=True)
a.platte([(-0.42, 0.06), (-0.30, 0.16), (-0.44, 0.34), (-0.24, 0.30), (-0.10, 0.17), (0.08, 0.18), (0.16, 0.36), (0.20, 0.46), (0.25, 0.42), (0.30, 0.45), (0.31, 0.38), (0.40, 0.33), (0.31, 0.29), (0.26, 0.16), (0.10, 0.06)][::-1][::-1], 0, 0.022, 'gold', T(0, 0.011, 0, 0, pi / 2), fase=0.004, unten=True)

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wiese2.py'), encoding='utf8').read()) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wiese2.py')) else None
import stoffe as _st, teilen; _back = _st.backe; _st.backe = lambda *a, **k: (teilen.folgen(BAUTEN), _back(*a, **k))[1]   # vor dem Backen: gleiche Stücke teilen sich ihren Bildplatz
teilen.FERN = [(r'WS_Ballon$', 0.42), (r'WS_Windmuehle$', 0.52), (r'WS_Windmuehle_Fl', 0.50), (r'WS_Pilzhaus$', 0.74), (r'WS_Blumenwagen', 0.92), (r'WS_Windmuehle_Fahne', 0.8), (r'WS_Heu', 0.85), (r'WS_Kaninchenbau', 0.85), (r'WS_Picknick', 1.45), (r'WS_(Hase|Vogelhaus)', 1.5), (r'WS_(Meise|Rotk)', 2.2), (r'WS_(Sonnenblume|Feenhut|Bienen|Vogelscheuche)', 1.2), (r'WS_(Pilzhaus_L|Strohhut|Ballon_W)', 1.2)]   # Bildschärfe je Stück: was man aus der Nähe sieht, bekommt mehr
fertig('WS', 'wiesenwerk', 2048 if Q else 4096)
