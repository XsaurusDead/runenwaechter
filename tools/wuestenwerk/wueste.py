# Fundstücke der Wüste (Ebene 4): Kakteen, Drachenbaum, Wüstenblüten, Steppenroller, gestrandetes Schiff, versunkene Steinhand, Windspiel, Teeplatz, Töpferei.
#   python3 wueste.py schau|zahl|back   NUR=WK_Name,…   MOBIL=1 = Fassung für die Brille   ZIEL=Ordner
# Maße, Ursprung und Kollision sind die der alten Stücke (assets/lebenswelt/w4.glb); im Spiel setzt v2/js/wuestenwerk.js sie zusammen und bewegt die Teile. Schauseite -y (im Spiel +z).
from wuestoffe import *
RU2 = lambda R: [V((math.cos(w) * r, math.sin(w) * r, z)) for r, z in R for w in (tau * (i + 0.3) / 12 for i in range(12))]

# ================================================================ Riesenkaktus (Saguaro): Stamm und drei Arme, Rippen mit Dornenpolstern, Blütenkranz auf jeder Kuppe
fein.stufe(1.0, 0.5); a = ANFANG('Saguaro', 1, winkel=60, augen=RU2(((2, 1.7), (4, 1.7), (9, 1.8), (20, 3), (3, 4.5))), weit=0.5)
H = [([(0, -.15, 0), (.02, 1.6, .01), (0, 3.5, 0)], .33, 15), ([(.24, 1.36, .04), (.62, 1.36, .10), (.86, 1.58, .13), (.90, 2.10, .13), (.90, 2.75, .13)], .195, 12), ([(-.24, 1.75, -.02), (-.60, 1.75, -.06), (-.80, 1.96, -.08), (-.84, 2.4, -.08), (-.84, 2.95, -.08)], .185, 12), ([(-.09, 1.05, .24), (-.19, 1.04, .56), (-.24, 1.22, .74), (-.24, 1.80, .78)], .150, 10)]
for i, (P, r, n) in enumerate(H):
    P = kurve([g_(*p) for p in P], tauQ(6, 4)); f, L, r1 = rippenkoerper(a, P, r, n, 0.20, 'kakt', dorn=0.060 if i else 0.080, je=4, fuss=0.90 if i == 0 else 1.0); top, x, y, d = f(L); m = tauQ((8, 5, 5, 4)[i], (5, 3, 3, 2)[i])
    for k in range(m): w = k * 2.4 + i; t = 0.55 + 0.30 * (k % 3) / 2; q = x * math.cos(w) + y * math.sin(w); n_ = (q * math.sin(t) + d * math.cos(t)).normalized(); kbluete(a, top + n_ * r1 * 0.93, (n_ + d * 0.3).normalized(), (0.115 if i == 0 else 0.092) * tauQ(1, 1.15), ('kb_w', 'kb_p')[(k + i) % 2], 10)
    for k in range(tauQ(5, 0)): w = k * 2.1 + i * 2; a.dreh([(0, 0), (0.022, 0.012), (0.030, 0.04), (0.018, 0.075), (0.024, 0.09), (0, 0.085)], 'frucht', 9, M.Translation(top + (x * math.cos(w) + y * math.sin(w)) * r1 * 0.62 + d * r1 * 0.66) @ (x * math.cos(w) + y * math.sin(w) + d).to_track_quat('Z', 'Y').to_matrix().to_4x4())
# Spechthöhle, aus der eine kleine Eule schaut
L = T(0.03, -0.325, 2.55); a.dreh([(0.125, -0.02), (0.118, 0.018), (0.092, 0.022), (0.084, -0.01)], 'drinde', tauQ(22, 11), L @ T(0, 0, 0, 0, pi / 2), hart=True, kante=(lambda w: 1 + 0.03 * math.sin(5 * w) + 0.02 * math.sin(7 * w))); a.dreh([(0.088, -0.004), (0, -0.004)], 'dunkel', tauQ(18, 9), L @ T(0, 0, 0, 0, pi / 2))
K = L @ T(0, 0.028, -0.012); kugel(a, 0.068, 'hasenfell', K, tauQ(16, 8), (1, 0.6, 1), tauQ(9, 5)); [(kugel(a, 0.030, 'hell_fell', K @ T(s * 0.027, -0.030, 0.012), tauQ(12, 7), (1, 0.5, 1), tauQ(6, 4)), kugel(a, 0.0185, 'staub', K @ T(s * 0.027, -0.043, 0.012), tauQ(12, 7), (1, 0.4, 1), tauQ(6, 4)), kugel(a, 0.0105, 'auge', K @ T(s * 0.026, -0.0505, 0.012), 8, (1, 0.4, 1), 5)) for s in (-1, 1)]; a.dreh([(0.010, 0), (0.007, 0.010), (0, 0.018)], 'schnabel', 6, K @ T(0, -0.046, -0.004, 0, 2.2), hart=True)
wehe(a, 0.3, 0.95, 0.14, 3); steine_(a, [(.55, .06, .35, .13), (-.42, .05, .48, .10), (.22, .05, -.55, .11), (.72, .03, .20, .06)])
# Kolibri (Ursprung in der Mitte), schwirrt um die Krone
fein.stufe(1.0, 0.8); a = ANFANG('Kolibri', 2, beidseitig=True); B = T(0, 0, 0, 0, -0.35); a.dreh([(0, -0.075), (0.014, -0.066), (0.030, -0.022), (0.032, 0.018), (0.020, 0.052), (0, 0.064)], 'perl_t', tauQ(14, 7), B @ T(0, 0, 0, 0, pi / 2)); kugel(a, 0.027, 'perl_t', T(0, -0.066, 0.034), tauQ(12, 7), (1, 1.1, 1), tauQ(7, 4)); kugel(a, 0.022, 'feder_r', T(0, -0.062, 0.016), tauQ(10, 6), (1, 1.1, 0.9), tauQ(6, 4)); a.rohr([(0, -0.09, 0.036), (0, -0.155, 0.030)], [0.0042, 0.0018], 'eisen', 5); [kugel(a, 0.0055, 'auge', T(s * 0.0225, -0.078, 0.040), 6, (1, 1, 1), 4) for s in (-1, 1)]
for k in (-2, -1, 0, 1, 2): a.platte([(-0.006, 0), (0.006, 0), (0.011, 0.075 - 0.008 * abs(k)), (0, 0.085 - 0.008 * abs(k)), (-0.011, 0.075 - 0.008 * abs(k))], 0, 0.002, 'perl_b', T(k * 0.004, 0.055, -0.022, -k * 0.20, -0.45), fase=0, unten=True)
for s in (-1, 1): [a.platte([(0, -0.008), (s * 0.052, -0.022 + 0.01 * k), (s * (0.118 - 0.02 * k), -0.004 + 0.022 * k), (s * 0.055, 0.014 + 0.012 * k), (0, 0.012)][::s], 0, 0.0016, ('feder_t', 'feder_w')[k], T(s * 0.018, -0.012, 0.026 - 0.002 * k, 0, 0, -s * 0.42), fase=0, unten=True) for k in (0, 1)]

# ================================================================ Kugelkakteen: goldene Dornen, Wollscheitel; die Blütenkränze öffnen und schließen sich
fein.stufe(1.0, 0.5); a = ANFANG('Kugelkakteen', 11, winkel=60, augen=RU2(((1.6, 1.6), (3, 1.7), (8, 1.8), (18, 3))), weit=0.4); wehe(a, 0.4, 0.92, 0.13, 5, 1.08); steine_(a, [(.56, .05, .30, .10), (-.52, .05, .30, .085), (.06, .04, .62, .075), (.62, .04, -.42, .07)])
KU = ((0, 0, .34, .62, 'kakt', 17), (.46, -.16, .22, .38, 'kakt_b', 13), (-.42, .10, .25, .42, 'kakt', 14), (.20, .40, .15, .24, 'kakt_b', 11), (-.20, -.42, .19, .32, 'kakt', 12), (-.26, .46, .11, .17, 'kakt', 9))
for i, (x, z, r, h, mat, n) in enumerate(KU):
    PR = [(r * q, h * t) for q, t in ((.55, -.02), (.90, .16), (1.0, .42), (.93, .68), (.66, .89), (.30, .975), (.10, .985))]; S0 = [0.0]; [S0.append(S0[-1] + math.dist(p, q)) for p, q in zip(PR, PR[1:])]; Lg = S0[-1]; CR = rundung(PR, 40, False, 16); S1 = [0.0]; [S1.append(S1[-1] + math.dist(p, q)) for p, q in zip(CR, CR[1:])]; Lg = S1[-1]; prof = lambda t: (float(np.interp(t * Lg, S1, [p[0] for p in CR])), float(np.interp(t * Lg, S1, [p[1] for p in CR])))
    je = tauQ(5, 2); kb = lambda u, t: 1 - 0.20 * math.sin(pi * min(1, 0.12 + t * 0.88)) ** 0.5 * (0.5 + 0.5 * math.cos(tau * u * n)) ** 0.75; ab = max(0.05, r * 0.24)
    F = lambda u, t: (lambda q: (x + q[0] * kb(u, t) * math.cos(tau * u), -z + q[0] * kb(u, t) * math.sin(tau * u), q[1]))(prof(t)); flaeche(a, F, fein.genau(n * je), fein.genau(tauQ(18, 7 if i < 3 else 5)), mat, None, 0.5, ringu=True, uv=lambda u, t: (u * n, t * Lg / ab))
    a.dreh([(r * 0.20, h * 0.972), (r * 0.12, h * 1.0), (0, h * 1.01)], 'wolle', tauQ(14, 7), T(x, -z, 0), hart=True)
    if PC: dornen(a, [(V(F((k + 0.5) / n, (j + 0.5) * ab / Lg)), V((math.cos(tau * (k + 0.5) / n), math.sin(tau * (k + 0.5) / n), (prof(min(1, (j + 0.5) * ab / Lg))[1] / h - 0.42) * 1.9))) for j in range(1, int(Lg / ab)) for k in range(n)], r * 0.27, 0.0036, 4, 0.9)
    else: dornen(a, [(V(F((k + 0.5) / n, (j + 0.5) / 4)), V((math.cos(tau * (k + 0.5) / n), math.sin(tau * (k + 0.5) / n), ((j + 0.5) / 4 - 0.42) * 1.9))) for j in range(1, 4) for k in range(j % 2, n, 2)], r * 0.26, 0.007, 1, 0.6)
for nr, (r, h, c) in {'A': (.34, .62, 'kb_o'), 'B': (.22, .38, 'kb_p'), 'C': (.25, .42, 'kb_g')}.items():   # Blütenkranz, Ursprung oben auf der Kugel
    fein.stufe(1.0, 0.6); a = ANFANG('Kugelkranz_' + nr, 12, beidseitig=True); nb = tauQ(8, 5); [kbluete(a, (math.cos(w) * r * .36, math.sin(w) * r * .36, -h * .05), (math.cos(w) * .75, math.sin(w) * .75, 1), r * .30, c, 9, 2, 0.95) for w in (tau * j / nb for j in range(nb))]; PC and [kbluete(a, (math.cos(w) * r * .17, math.sin(w) * r * .17, -h * .02), (math.cos(w) * .3, math.sin(w) * .3, 1), r * .20, c, 8, 1, 0.55) for w in (tau * (j + .5) / 4 for j in range(4))]

# ================================================================ Feigenkaktus: fleischige Scheiben im Rautenmuster, reife Feigen, gelbe Blüten
fein.stufe(1.0, 0.5); a = ANFANG('Feigenkaktus', 21, winkel=60, augen=RU2(((2, 1.6), (4, 1.7), (9, 1.8), (20, 3))), weit=0.4); wehe(a, 0.4, 0.98, 0.12, 8); steine_(a, [(.60, .06, .36, .12), (-.66, .05, .34, .10), (.1, .04, -.62, .08)])
def scheibe(p, r, nn, u, dick):   # Fuß p, wächst nach u, Fläche zeigt nach nn; gibt Rand(Winkel) -> (Ort, Richtung) zurück
    u = V(u).normalized(); nn = V(nn); nn = (nn - u * nn.dot(u)).normalized(); s = u.cross(nn); R = M((( s.x, nn.x, u.x, p[0]), (s.y, nn.y, u.y, p[1]), (s.z, nn.z, u.z, p[2]), (0, 0, 0, 1))); ph = a.r.uniform(0, 6); o = a.r.uniform(0, 1)
    def F(U, v): th = pi * min(1, max(0, v)); q = max(0.0, math.sin(th)) ** 0.62; w = tau * U; zz = math.sin(w); br = 0.80 * (1 + 0.17 * zz) * (1 + 0.025 * math.sin(3 * w + ph)); return (q * math.cos(w) * r * br, math.copysign(abs(math.cos(th)) ** 1.0, math.cos(th)) * dick * (1 - 0.25 * q * zz) + 0.10 * r * (q * zz) ** 2 * math.sin(ph), r * (1 + 1.05 * q * zz))
    flaeche(a, F, fein.genau(tauQ(22, 12)), fein.genau(tauQ(9, 5)), 'feige', R, None, ringu=True, uv=lambda U, v: (lambda q: (q[0] / 0.15 + o, q[2] / 0.15 + o * 2 + (0.5 if v > 0.5 else 0)))(F(U, v)))
    if PC:
        D = []
        for f in (-1, 1):
            for i in range(15): w = i * 2.39996 + ph; q = math.sqrt((i + 0.5) / 15) * 0.93; U = (w / tau) % 1; v = math.asin(min(1, q ** (1 / 0.62))) / pi; v = v if f > 0 else 1 - v; D.append((R @ V(F(U, v)), (R.to_3x3() @ V((0.25 * math.cos(w), f, 0.25 * math.sin(w) + 0.2))).normalized()))
        dornen(a, D, 0.055, 0.0030, 3, 0.8)
    else: dornen(a, [(R @ V(F((w / tau) % 1, 0.5)), (R.to_3x3() @ V((math.cos(w), 0, math.sin(w)))).normalized()) for w in (0.3, 1.2, 2.0, 2.9)], 0.06, 0.006, 1, 0.3)
    return lambda w: (R @ V((math.sin(w) * r * .80, 0, r + math.cos(w) * r * 1.02)), (R.to_3x3() @ V((math.sin(w), 0, math.cos(w)))).normalized()), r, nn
SR = [scheibe(g_(*p) - V((0, 0, 0.03)), r, g_(*n_), g_(*u), r * 0.165) for p, r, n_, u in (((0, 0, 0), .34, (.2, 0, 1), (.05, 1, 0)), ((.34, .02, -.10), .28, (-.4, 0, 1), (.5, 1, -.1)), ((-.36, .02, .06), .30, (.5, 0, 1), (-.5, 1, .05)))]
for st in range(3):
    neu = []
    for i, (rand_, r, nn) in enumerate(SR):
        for w in ((-.62, .55) if st < tauQ(2, 1) else (-.1,)):
            p, d = rand_(w + a.r.uniform(-.15, .15)); rr = r * a.r.uniform(.68, .84); n2 = nn + V((a.r.gauss(0, .5), a.r.gauss(0, .5), 0)); neu.append(scheibe(p - d * rr * 0.10, rr, n2, d + V((0, 0, .5)), rr * 0.17))
    SR = neu[:tauQ(12, 6)] if st < 2 else neu
    if st == 1 and Q: break
for i, (rand_, r, nn) in enumerate(SR):
    for j, w in enumerate((-.75, -.25, .25, .8)[:tauQ(4, 3)]):
        p, d = rand_(w)
        if (i + j) % 4 == 3: kbluete(a, p - d * 0.01, d, .085 * tauQ(1, 1.15), 'kb_g', 9)
        else: a.dreh([(0.012, -0.01), (0.026, 0.012), (0.037, 0.045), (0.034, 0.075), (0.024, 0.090), (0.020, 0.084), (0, 0.080)], 'frucht', tauQ(12, 7), M.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), hart=Q)

# ================================================================ Drachenbaum: dicker, gegabelter Stamm; der Schirm aus Schwertblättern (eigener Baustein) wiegt sich
fein.stufe(1.0, 0.5); a = ANFANG('Drachenbaum', 31, winkel=60, augen=RU2(((2.5, 1.7), (5, 1.7), (10, 1.8), (24, 3), (1.2, 1.6))), weit=0.6)
def ast(P, R, n, ringe=0.030, wurzel=0.0, sam=0):   # Ast mit Blattnarben-Ringen und flachen Riefen
    L, f = bahn(kurve(P, tauQ(6, 3))); nv = tauQ(max(6, round(L / 0.085)), max(2, round(L / 0.42)))
    def F(u, v): s = L * v; p, x, y, d = f(s); w = tau * u; r = R[0] + (R[1] - R[0]) * v ** 0.8; r *= 1 + (ringe * math.cos(tau * nv * v / 2.0) if PC else 0) + 0.045 * math.sin(5 * w + 3 * math.sin(s * 2) + sam) + 0.03 * math.sin(9 * w - s * 3) + wurzel * math.exp(-s / 0.22) * (0.55 + 0.45 * math.cos(7 * w)); return tuple(p + (x * math.cos(w) + y * math.sin(w)) * r)
    flaeche(a, F, fein.genau(n), fein.genau(nv), 'drinde', None, 0.5, ringu=True); return f(L)[0]
ast([g_(0, -.2, 0), g_(.05, .5, .03), g_(.03, 1.0, .03), g_(-.01, 1.55, .02)], (.36, .34), tauQ(36, 12), wurzel=0.55); EN = []
for i in range(5):
    w = tau * i / 5 + .3; b, e = V((0, 0, 1.36)), g_(math.cos(w) * .95, 2.45, math.sin(w) * .95); ast([b, (b + e) / 2 + V((0, 0, -.12)), e], (.20, .115), tauQ(20, 7), sam=i)
    for j, dw in enumerate((-.42, .42)): e2 = e + g_(math.cos(w + dw) * .62, .72 - .10 * j, math.sin(w + dw) * .62); ast([e - (e - b).normalized() * 0.05, (e + e2) / 2 + V((0, 0, -.05)), e2], (.118, .070), tauQ(14, 5), sam=i + j * 3); EN.append(e2)
e = g_(.02, 3.30, 0); ast([V((0, 0, 1.4)), g_(.02, 2.4, .02), e], (.19, .09), tauQ(18, 7)); EN.append(e)
for q in ((.34, .05, .20), (-.30, .08, -.22)): e2 = e + g_(*q); ast([e - V((0, 0, .45)), (e + e2) / 2 - V((0, 0, .14)), e2], (.075, .055), tauQ(12, 5)); EN.append(e2)
qh = g_(math.cos(.3) * .80, 2.22, math.sin(.3) * .80); seilring(a, 0.17, 0, 0.011, 'seil', M.Translation(g_(math.cos(.3) * .80, 2.17, math.sin(.3) * .80)) @ T(0, 0, 0, -0.3, 0, 0.75), 16); wehe(a, 0.5, 1.15, 0.16, 9); steine_(a, [(.74, .08, .44, .15), (-.66, .07, .56, .13), (-.54, .06, -.66, .11), (.50, .04, -.72, .07)])
fein.stufe(1.0, 0.5); a = ANFANG('Drachenbaum_Krone', 32, beidseitig=True, augen=RU2(((3, 1.6), (6, 1.7), (12, 1.8), (26, 4), (8, 7), (0.9, 1.6))), weit=0.4)
for i, p in enumerate(EN):   # Blattschopf: Schwertblätter in einer Halbkugel, die äußeren hängen über
    n = tauQ(46, 18); kugel(a, 0.105, 'drinde', T(*p), tauQ(10, 6), (1, 1, 1.2), tauQ(6, 4))
    for k in range(n):
        t = (k + 0.5) / n; w = k * 2.39996 + i; el = math.asin(max(-0.20, min(0.985, -0.18 + 1.16 * t))); l = a.r.uniform(0.66, 0.82) * (1.06 - 0.25 * t); br = tauQ(0.036, 0.070); hang = 0.30 * (1 - t) + 0.05
        def blatt_():
            d = V((math.cos(w) * math.cos(el), math.sin(w) * math.cos(el), math.sin(el))); q = V((-math.sin(w), math.cos(w), 0)); o = q.cross(d); o = o if o.z > 0 else -o; q = d.cross(o); b = bmesh.new(); X = []
            for s, bb in tauQ(((0.0, 0.75), (0.30, 1.0), (0.65, 0.72), (1.0, 0.0)), ((0.0, 0.9), (0.45, 1.0), (1.0, 0.0))): m = V(p) + d * (0.05 + l * s) - V((0, 0, hang * l * s * s)); X.append([b.verts.new(m - q * br * bb + o * br * 0.35 * bb), b.verts.new(m), b.verts.new(m + q * br * bb + o * br * 0.35 * bb)] if bb else [b.verts.new(m)])
            for A, C in zip(X, X[1:]): [b.faces.new((A[j], A[j + 1], C[j + 1], C[j]) if len(C) > 1 else (A[j], A[j + 1], C[0])) for j in (0, 1)]
            a.nimm(b, 'dblatt')
        stueck(a, blatt_)
    if i % 2 and i < 11:   # Fruchtstand: hängende Rispe roter Beeren
        for k in range(tauQ(18, 5)): w = k * 2.4; q = V(p) + V((math.cos(w) * .13, math.sin(w) * .13, -.05 - .022 * (k % 6))); stueck(a, lambda: kugel(a, tauQ(.024, .038), ('frucht', 'orange')[k % 3 == 0], T(*q), tauQ(9, 6), (1, 1, 1), tauQ(6, 4)))
fein.stufe(1.0, 0.6); a = ANFANG('Laterne', 33); lampe_o(a, 0.62)

# ================================================================ Wüstenblüten: Mohn, Astern und Gräser nach dem Regen (wiegen sich als Ganzes)
fein.stufe(1.0, 0.6); a = ANFANG('Bluetenteppich', 41, beidseitig=True, augen=RU2(((1.2, 1.6), (2.5, 1.7), (6, 1.8), (14, 3))), weit=0.2); n = tauQ(34, 14)
for i in range(n):
    w = i * 2.39996; r = .78 * math.sqrt((i + .4) / n); x, y = math.cos(w) * r, math.sin(w) * r; h = a.r.uniform(.14, .34); d = V((a.r.gauss(0, .28), a.r.gauss(0, .28), 1)).normalized(); K = V((x + d.x * h * .4, y + d.y * h * .4, h)); c = ('kb_o', 'kb_p', 'kb_g', 'kb_l', 'kb_w')[(i * 3 + i // 5) % 5]
    a.rohr(kurve([(x, y, -.03), ((x + K.x) / 2 + d.x * .02, (y + K.y) / 2, h * .5), K], tauQ(3, 1)), tauQ(.0055, .009), 'wstengel', tauQ(6, 3), spitz=False); art = i % 3; kbluete(a, K, d, .085 * a.r.uniform(.8, 1.2) * tauQ(1, 1.25), c, (12, 6, 8)[art], (2, 1, 2)[art], (1.05, 0.80, 0.95)[art], breit=(0.26, 0.62, 0.42)[art])
    for k in range(tauQ(3, 1)): q = V((x, y, 0)).lerp(K, 0.15 + 0.2 * k); a.laub([(q, V((math.cos(k * 2.2 + i), math.sin(k * 2.2 + i), 0.9)))], tauQ(.055, .10), 'wstengel', 1, 0.004)
m = tauQ(110, 26); halme(a, [((.86 * math.sqrt((k + .5) / m) * math.cos(k * 2.4 + 1), .86 * math.sqrt((k + .5) / m) * math.sin(k * 2.4 + 1), -.02), (a.r.gauss(0, .35), a.r.gauss(0, .35), 1)) for k in range(m)], .22, tauQ(.0055, .011), 'wgras', 3, 0.35); steine_(a, [(.62, .03, .35, .06), (-.55, .03, -.42, .07), (-.2, .02, .6, .04)])

# ================================================================ Steppenroller: Knäuel aus dünnen, verzweigten Ranken
fein.stufe(1.0, 0.6); a = ANFANG('Steppenroller', 51, winkel=70, augen=RU2(((1, 1), (2, 1.6), (5, 1.7), (12, 2))), weit=0.2); R = .42; rn = lambda: V([a.r.gauss(0, 1) for _ in range(3)]).normalized()
for i in range(tauQ(86, 34)):
    x = rn(); y = x.cross(rn()).normalized(); w0 = a.r.uniform(0, tau); l = a.r.uniform(1.6, 3.4); rr = R * a.r.uniform(.62, 1.03); m = tauQ(11, 6); P = [V((0, 0, R)) + (x * math.cos(w0 + l * t) + y * math.sin(w0 + l * t)) * rr * (1 + .09 * math.sin(t * 7 + i)) + rn() * 0.012 for t in (k / m for k in range(m + 1))]; ra = tauQ(.0078, .0115) * a.r.uniform(0.7, 1.35)
    def zug(): a.rohr(P, [ra * (1.15 - .75 * k / m) for k in range(m + 1)], 'dorr', tauQ(4, 3), spitz=False)
    stueck(a, zug)
    for k in range(3, m, tauQ(2, 4)): p = P[k]; o = (p - V((0, 0, R))).normalized(); stueck(a, lambda: a.rohr([p, p + (o * 0.8 + rn() * 0.8).normalized() * a.r.uniform(.04, .10)], [ra * 0.55, ra * 0.25], 'dorr', 3))

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wueste2.py'), encoding='utf8').read())
import stoffe as _st, teilen; _back = _st.backe; _st.backe = lambda *a, **k: (teilen.folgen(BAUTEN), _back(*a, **k))[1]   # vor dem Backen: gleiche Stücke teilen sich ihren Bildplatz
teilen.FERN = [(r'WK_Wuestenschiff$', 0.60), (r'WK_Riesenhand$', 0.95), (r'WK_Sonnenstein', 0.7), (r'WK_Saguaro', 0.95), (r'WK_Drachenbaum$', 0.85), (r'WK_Drachenbaum_K', 0.9), (r'WK_(Kugel|Feigen|Blueten)', 1.15), (r'WK_Teeplatz$', 1.1), (r'WK_Segel', 0.7), (r'WK_(Kolibri|Laterne|Reif|Klang|Perlen|Splitter|Windrad)', 1.7), (r'WK_(Topf|Moewe)', 1.5)]
if sys.argv[1:] == ['sand']:   # Ecken der Sandhügel je Baustein (Spielkoordinaten) für sandton.py: Sie nehmen im Spiel die Bodenfarbe der Stimmung an
    import json; aus = {}
    for b in BAUTEN:
        b.netz(); me = b.o.data; nr = [i for i, s in enumerate(b.stoffe) if s == 'sandh']; E = {v for q in me.polygons if q.material_index in nr for v in q.vertices}
        if E: aus[b.name] = [[round(c, 5) for c in (me.vertices[v].co.x, me.vertices[v].co.z, -me.vertices[v].co.y)] for v in sorted(E)]
    json.dump(aus, open(f'{ZIEL}/sand.json', 'w')); print({k: len(v) for k, v in aus.items()})
else: fertig('WK', 'wuestenwerk', 2048 if Q else 4096)
