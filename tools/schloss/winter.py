# Bausatz „Winter“ (WI_…): Festschmuck für die Wochen um die Wintersonnenwende. Das Spiel lädt ihn nur in dieser Zeit (v2/js/winterfest.js).
# Schauseite nach -y, Ursprung unten in der Mitte (Hängendes: am Haken); _T färbt das Spiel ein. extras.licht: Flammen und Lämpchen, die das Spiel leuchten lässt.
# Zwei Netze aus denselben Bauplänen: PC mit einzelnen Nadeln, MOBIL=1 mit gezahnten Wedeln für die Brille (siehe fein.py).
import fein
from fein import *
PC = NAH = not fein.MOBIL   # NAH: der ganze Lauf ist für den PC (auch wenn gerade ein Fernnetz entsteht)
FEINHEIT = dict(Schneekugel=(1.0, 0.5), Girlande=(0.8, 0.42), Baum=(0.8, 0.42), Baeumchen=(0.9, 0.42), Kranz=(0.9, 0.45))   # je Baustein (PC, Brille)
_bau_init = Bau.__init__
def bau_init(s, name, *a, **k): fein.TOL = 0.0005; fein.stufe(*FEINHEIT.get(name[3:].removesuffix('_fern'), (1.0, 0.5))); _bau_init(s, name, *a, **k)
Bau.__init__ = bau_init
AUFBAU = random.Random(1)   # Aufbau (Winkel und Längen der Äste): für nah und fern dieselbe Folge, damit Kerzen und Kugeln an derselben Stelle hängen
def nah_und_fern(bau, name):   # PC: dasselbe Stück ein zweites Mal aus Wedeln statt Nadeln (…_fern); das Spiel zeichnet es ab der ersten Fernstufe (v2/js/schloss.js)
    global PC
    licht = bau(name)
    if PC:
        PC, fein.MOBIL = False, True
        try: bau(name + '_fern')
        finally: PC, fein.MOBIL = True, False
    return licht
for f in (eiche, eiche_q, gold, stein, samt, dunkel, papier): f()
NADEL = dict(stueck=0.35, koerner=0.7, fuge=('04120c', 0.85), fugenweite=0.45, relief=0.8, tiefe=0.012)
stoff('tanne', [(0, '0f3324'), (0.5, '1d5638'), (1, '3a7d4c')], 3.0, kante=('8ec48a', 0.5), kantenweite=0.006, **NADEL)
stoff('tanne_g', [(0, '154330'), (0.5, '286a45'), (1, '4c9460')], 4.0, kante=('a4d49a', 0.5), kantenweite=0.004, **NADEL)
stoff('reif', [(0, '37785a'), (0.5, '5f9f80'), (1, 'b4dcc8')], 5.0, kante=('f0fff8', 0.75), kantenweite=0.006, **{**NADEL, 'fuge': ('1c4636', 0.7)}); stoff('innen', [(0, '081e16'), (1, '143c2a')], 4.0, stueck=0.1, fuge=('020a06', 0.9), relief=1.0, tiefe=0.02)
dunkler = lambda h: ''.join(f'{round(int(h[i:i + 2], 16) * 0.77):02x}' for i in (0, 2, 4))   # Fernnetz (PC): Wedel sind geschlossener als Nadeln und wirkten sonst heller als der nahe Baum
stoff('tanne_f', [(0, dunkler('0f3324')), (0.5, dunkler('1d5638')), (1, dunkler('3a7d4c'))], 3.0, kante=(dunkler('8ec48a'), 0.4), kantenweite=0.006, **NADEL); stoff('tanne_g_f', [(0, dunkler('154330')), (0.5, dunkler('286a45')), (1, dunkler('4c9460'))], 4.0, kante=(dunkler('a4d49a'), 0.4), kantenweite=0.004, **NADEL); stoff('reif_f', [(0, dunkler('37785a')), (0.5, dunkler('5f9f80')), (1, dunkler('b4dcc8'))], 5.0, kante=(dunkler('f0fff8'), 0.6), kantenweite=0.006, **{**NADEL, 'fuge': ('1c4636', 0.7)})
stoff('stamm', [(0, '2c1a10'), (0.5, '4c2e1c'), (1, '6e4a2e')], 2.6, streck=(2, 2, 0.4), stueck=0.2, kante=('a8805a', 0.4), fuge=('0c0604', 0.9), relief=1.0, tiefe=0.02)
KU = dict(stueck=0.12, kante=('ffffff', 0.35), kantenweite=0.006, fuge=('140408', 0.45), relief=0.1, tiefe=0.003)
for nm, a_, b_, c_, d_ in (('k_rot', '7c0c18', 'b81c28', 'e04838', '3a0410'), ('k_gold', 'a4681a', 'dc9e34', 'ffd878', '5a300a'), ('k_blau', '14307c', '2c5cc0', '6a9cf0', '08143c'), ('k_lila', '46187c', '7a3cc0', 'b888f0', '1c0838'), ('k_eis', '6aa8cc', 'a8d8f0', 'eafaff', '2a5a78')): stoff(nm, [(0, a_), (0.5, b_), (1, c_)], 3.0, glanz=('fff4e8', 0.55, d_), **KU)
stoff('schleife', [(0, '8a1420'), (0.5, 'b8242e'), (1, 'dc4a48')], 3.0, stueck=0.08, kante=('ffb0a0', 0.5), kantenweite=0.006, fuge=('2c0408', 0.8), relief=0.4, tiefe=0.008)
stoff('wachs', [(0, 'e8d4ac'), (1, 'fff6e0')], 3.0, stueck=0.05, kante=('ffffff', 0.4), fuge=('8a6a3a', 0.6), relief=0.2, tiefe=0.004, glut=('6a4a1c', 'a8803c'))
stoff('flamme', [(0, 'ffc040'), (1, 'fff4b0')], 2.0, stueck=0, kante=('ffffff', 0), fuge=('ffffff', 0), relief=0, tiefe=0, glut=('ffb030', 'fff0b0'))
stoff('sternlicht', [(0, 'ffd45a'), (1, 'fff2b0')], 3.0, stueck=0.1, kante=('ffffff', 0.6), kantenweite=0.01, fuge=('6a4210', 0.5), relief=0.2, tiefe=0.004, glut=('d08a18', 'ffd870'))
stoff('zuckerrot', [(0, 'b81820'), (1, 'e84040')], 3.0, stueck=0.05, kante=('ffc0b8', 0.5), fuge=('400408', 0.6), relief=0.15, tiefe=0.004); stoff('zuckerweiss', [(0, 'f0e4dc'), (1, 'ffffff')], 3.0, stueck=0.05, kante=('ffffff', 0.4), fuge=('9a7a70', 0.5), relief=0.15, tiefe=0.004)
PP = dict(stueck=0.06, kante=('ffffff', 0.35), kantenweite=0.005, fuge=('0c0608', 0.7), relief=0.25, tiefe=0.006)
stoff('pap_rot', [(0, '8c1822'), (0.5, 'b42c30'), (1, 'd45448')], 2.0, **PP); stoff('pap_blau', [(0, '1c2e66'), (0.5, '304c96'), (1, '5478c4')], 2.0, **PP); stoff('pap_gruen', [(0, '1c4c38'), (0.5, '2f6e4e'), (1, '569a70')], 2.0, **PP); stoff('pap_creme', [(0, 'c8b088'), (0.5, 'e6d2a8'), (1, 'faecc8')], 2.0, **PP); stoff('pap_lila', [(0, '3e2264'), (0.5, '603a92'), (1, '8c64c0')], 2.0, **PP)
WO = dict(stueck=0.05, koerner=0.9, kante=('ffffff', 0.25), kantenweite=0.012, fuge=('1a1410', 0.8), fugenweite=0.4, relief=1.0, tiefe=0.010)
stoff('wolle_t', [(0, 'a8a29a'), (0.5, 'ccc6be'), (1, 'ece8e2')], 6.0, streck=(1, 1, 3), **WO); stoff('pelz', [(0, 'd4d0d4'), (0.5, 'f0ecee'), (1, 'ffffff')], 5.0, **WO); stoff('muetze', [(0, '8a1620'), (0.5, 'b4262c'), (1, 'd84c44')], 4.0, **WO)
stoff('mauer', [(0, '5c6484'), (0.5, '8890b0'), (1, 'b8c0dc')], 6.0, stueck=0.2, kante=('f0f4ff', 0.6), kantenweite=0.003, fuge=('141830', 0.8), relief=0.4, tiefe=0.004); stoff('dach', [(0, '26305e'), (0.5, '3c4c90'), (1, '6478c0')], 6.0, stueck=0.2, kante=('c0d0ff', 0.6), kantenweite=0.003, fuge=('080c20', 0.8), relief=0.4, tiefe=0.004, belag=('d8e6f6', 'ffffff', 0.35, 0.4)); stoff('schnee', [(0, 'c8dcf0'), (1, 'ffffff')], 4.0, stueck=0.0, kante=('ffffff', 0.3), fuge=('6a8ab0', 0.6), relief=0.4, tiefe=0.006)
stoff('fensterlicht', [(0, 'ffc050'), (1, 'fff0a8')], 2.0, stueck=0, kante=('ffffff', 0), fuge=('ffffff', 0), relief=0, tiefe=0, glut=('ffa830', 'ffe898'))
SCHARF.update(flamme=0.3, k_rot=1.2, k_gold=1.2, k_blau=1.2, k_lila=1.2, k_eis=1.2)
r_ = random.Random(24)
def ausrichten(p, t, oben=(0, 0, 1)):   # Lage: örtliches z entlang t
    z = V(t).normalized(); x = V(oben).cross(z); x = x.normalized() if x.length > 1e-4 else V((1, 0, 0)); y = z.cross(x); m = M.Identity(4); [m.__setitem__(i, (x[i], y[i], z[i], V(p)[i])) for i in range(3)]; return m
stoff('lebkuchen', [(0, '6a3410'), (0.5, '94541e'), (1, 'bc7a34')], 5.0, stueck=0.10, koerner=0.8, kante=('f0c080', 0.4), kantenweite=0.006, fuge=('2a1004', 0.7), relief=0.6, tiefe=0.006)
stoff('zapfen', [(0, '3a2010'), (0.5, '6a4224'), (1, '9c6e42')], 4.0, stueck=0.3, kante=('e8d0b0', 0.6), kantenweite=0.006, fuge=('140804', 0.8), relief=0.6, tiefe=0.006)
kugel_ = lambda r, n=8: [(r * math.sin(pi * j / n), -r * math.cos(pi * j / n)) for j in range(n + 1)]
kd = koerper_dreh
def gn(n): return n if n < 3 else genau(n)   # genau n Unterteilungen (ein oder zwei bleiben, wie sie sind)
def flausch(p, f=38.0): return 0.55 * noise.noise(p * f) + 0.35 * noise.noise(p * f * 2.1 + V((3.1, 7.7, 1.3)))
def stern(a, L, r0, r1, d, mat, n=5, rand=None, dick=0.003):   # erhabener Stern in der x/z-Ebene, auf Wunsch mit Kante aus Golddraht
    b = bmesh.new(); W_ = lambda i: (r0 if i % 2 == 0 else r1); R = [b.verts.new((W_(i) * math.sin(tau * i / (2 * n)), 0, W_(i) * math.cos(tau * i / (2 * n)))) for i in range(2 * n)]; v, h = b.verts.new((0, -d, 0)), b.verts.new((0, d, 0)); k = 2 * n; [(b.faces.new((R[i], R[(i + 1) % k], v)), b.faces.new((R[(i + 1) % k], R[i], h))) for i in range(k)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); a.nimm(b, mat, L, None, False)
    if rand:
        P = [V((W_(i) * math.sin(tau * i / k), 0, W_(i) * math.cos(tau * i / k))) for i in range(k)]; [a.rohr([P[i], P[(i + 1) % k]], dick, rand, None, L, 0.6, spitz=False) for i in range(k)]; [a.dreh(kugel_(dick * 1.9, 6), rand, None, L @ M.Translation(P[i]), hart=True) for i in range(0, k, 2)]
# ---------------- Tanne: Triebe mit einzelnen Nadeln (PC) oder gezahnte Wedel (Brille)
def trieb(a, L, lang, n, nadel, mat, haeng=0.10, zu=None, reif=1, oben=True, dick=0.0030):   # Trieb entlang x, Nadeln links, rechts und oben, die letzten bereift
    a.bn += 1; a.blatt = a.bn; H = lambda s: lang * (-haeng * s * (2 - s) * 0.9 + 0.14 * s ** 4); zu = a.r.random() if zu is None else zu; C = lambda s: V((lang * s, 0, H(s)))
    for m_, von, bis in ((mat, 0, n - reif), ('reif', n - reif, n)):
        b = bmesh.new()
        if m_ == mat:   # Zweiglein, dreikantig
            R = [[b.verts.new(C(s) + V((0, dick * (1 - 0.6 * s) * math.cos(w), dick * (1 - 0.6 * s) * math.sin(w)))) for w in (pi / 2, pi / 2 + tau / 3, pi / 2 + 2 * tau / 3)] for s in (0, 0.5, 0.92)]; [b.faces.new((R[j][i], R[j + 1][i], R[j + 1][(i + 1) % 3], R[j][(i + 1) % 3])) for j in range(2) for i in range(3)]
        for i in range(von, bis):
            s = (i + 0.35) / n; c = C(s); g = nadel * (1.0 - 0.38 * s) * a.r.uniform(0.90, 1.08)
            for k in ((-1, 1, 0) if oben else (-1, 1)):
                vor = 0.60 + 0.25 * s; d = V((vor, k * math.sqrt(1 - vor * vor), 0.14)) if k else V((0.78, 0.16 * (i % 2 * 2 - 1), 0.62)); d.normalize(); q_ = d.cross(V((0, 0, 1)) if k else V((0, 1, 0))).normalized(); br = 0.185 * g; kipp_ = V((0, 0, 0.45 * br))
                A_, B_, SP = c - d * g * 0.06 + q_ * br + kipp_, c - d * g * 0.06 - q_ * br - kipp_, c + d * g + V((0, 0, -0.05 * g)); A_, B_ = (A_, B_) if (B_ - A_).cross(SP - A_).z > 0 else (B_, A_); b.faces.new([b.verts.new(x_) for x_ in (A_, B_, SP)])
        if m_ == 'reif':   # Endknospe
            c = C(0.90); d = V((1, 0, 0.12)).normalized(); g = nadel * 0.75; B0 = b.verts.new(c)
            for w in (0.4, 0.4 + tau / 3, 0.4 + 2 * tau / 3): e = b.verts.new(c + d * g * 0.9 + V((0, math.cos(w), math.sin(w))) * g * 0.34); f_ = b.verts.new(c + d * g * 0.4 + V((0, math.cos(w + 0.7), math.sin(w + 0.7))) * g * 0.17); b.faces.new((B0, f_, e))
        a.nimm(b, m_, L, zu)
    a.blatt = -1
def wedel(a, L, lang, breit, n, mat, haeng=0.18, zu=None, reif=1):   # Brille: gezahnter Wedel, ein Dreieck je Zahn und Seite
    a.bn += 1; a.blatt = a.bn; H = lambda s: lang * (-haeng * s * (2 - s) * 0.9 + 0.16 * s ** 4); w = lambda s: breit * math.sin(pi * min(1.0, 0.18 + 0.82 * s)) ** 0.75 * 1.25 * (1 - s) ** 0.40 if s < 1 else 0; zu = a.r.random() if zu is None else zu
    for von, bis, m_ in ((0, n - reif, mat + '_f' * NAH), (n - reif, n, 'reif' + '_f' * NAH)):
        b = bmesh.new(); G = {i: b.verts.new((lang * i / n, 0, H(i / n))) for i in range(von, bis + 1)}
        for s_ in (-1, 1):
            for i in range(von, bis): q_ = (i + 0.40) / n; Z = b.verts.new((lang * min(1.0, q_ + 0.62 / n) + 0.22 * w(q_), s_ * w(q_), H(q_) - 0.40 * w(q_) - 0.004)); f = (G[i], Z, G[i + 1]); b.faces.new(f if s_ < 0 else f[::-1])
        a.nimm(b, m_, L, zu)
    a.blatt = -1
def ast(a, w, z, lang, mat, haeng=0.14, neig=0.0, nadel=0.058, teilung=0.085, breit=None, n=6):   # Ast mit Seitentrieben; gibt die Spitze zurück
    kipp = neig + AUFBAU.gauss(0, 0.05); L = T(0, 0, z, w, AUFBAU.gauss(0, 0.10), kipp); zu = a.r.random(); H = lambda s: lang * (-haeng * s * (2 - s) * 0.9 + 0.16 * s ** 4); C = lambda s: V((lang * s, 0, H(s)))
    if not PC:
        wedel(a, L, lang, breit, n, mat, haeng, zu)
        if lang > 0.24:
            for s in (-1, 1): p = a.r.uniform(0.26, 0.36); wedel(a, L @ M.Translation(C(p)) @ T(0, 0, 0, s * a.r.uniform(0.42, 0.60), 0, 0.10), lang * a.r.uniform(0.52, 0.62), breit * 0.80, max(3, n - 2), mat, haeng * 0.7, zu)
        return L @ V((lang * 0.93, 0, lang * (-haeng * 0.9 + 0.12)))
    a.rohr([C(s) for s in (0, 0.25, 0.5, 0.75, 0.95)], [0.0135 * lang ** 0.5, 0.0115 * lang ** 0.5, 0.0095 * lang ** 0.5, 0.0065 * lang ** 0.5, 0.0030], 'stamm', 5, L, spitz=False); m = max(3, round(lang * 0.80 / teilung))
    for i in range(m):
        s = 0.17 + 0.76 * (i + 0.3) / m; g = lang * (0.40 * (1 - s) ** 0.75 + 0.10) + 0.03
        for k in (-1, 1): trieb(a, L @ M.Translation(C(s + 0.02 * k)) @ T(0, 0, 0, k * (0.95 - 0.35 * s + a.r.uniform(-0.08, 0.08)), k * -0.10, 0.10 + a.r.uniform(-0.08, 0.10)), g * a.r.uniform(0.88, 1.08), max(3, round(g / (nadel * 0.62))), nadel, mat if a.r.random() > 0.3 else 'tanne_g', 0.16, None, 1, True)
    trieb(a, L @ M.Translation(C(0.86)) @ T(0, 0, 0, 0, 0, 0.02), max(0.07, lang * 0.20), 6, nadel, 'tanne_g', 0.02, None, 2)
    return L @ V((lang * 0.93, 0, lang * (-haeng * 0.9 + 0.12)))
# ---------------- Baumschmuck
def kugel(a, p, r, mat, art=0):   # Christbaumkugel, hängt mit dem Aufhänger an p: glatt, gerippt, mit Perlenband oder als Tropfen
    x, y, z = p; L = T(x, y, z - r * 1.35, a.r.random() * tau); art = art if PC else 0; kl = r < 0.02
    m_ = 7 if kl else 10
    if art == 1: kd(a, [(max(0.0, r * math.sin(t_)), -r * 0.94 * math.cos(t_)) for t_ in (pi * j / m_ for j in range(m_ + 1))], mat, 24 if kl else 36, L, None, kante=lambda w: 1 - 0.075 * abs(math.cos(6 * w)) ** 5)
    elif art == 3: a.dreh([(0, -r * 1.75), (r * 0.10, -r * 1.45), (r * 0.30, -r * 1.05), (r * 0.72, -r * 0.58), (r * 0.97, -r * 0.12), (r * 0.96, r * 0.22), (r * 0.74, r * 0.68), (r * 0.36, r * 0.93), (0, r)], mat, None, L)
    else: a.dreh(kugel_(r, m_ if PC else 6), mat, None, L, hart=True)
    if art == 2: [a.dreh([(r * 0.985, z_ - r * 0.055), (r * 1.035, z_), (r * 0.985, z_ + r * 0.055)], 'k_gold', None, L) for z_ in (-r * 0.02,)]; None if kl else [a.dreh(kugel_(r * 0.060, 4), 'k_gold', 5, L @ T(r * 0.93 * math.cos(tau * i / 12), r * 0.93 * math.sin(tau * i / 12), s_ * r * 0.34), hart=True, eckig=True) for i in range(12) for s_ in (-1, 1)]
    if art == 3: a.dreh([(r * 0.955, -r * 0.02), (r * 1.01, r * 0.05), (r * 0.955, r * 0.12)], 'k_gold', None, L)
    if PC: kd(a, [(r * 0.33, r * 0.86), (r * 0.31, r * 1.06), (r * 0.27, r * 1.15), (0, r * 1.20)], 'k_gold', 9 if kl else 16, L, None, kante=lambda w: 1 + 0.07 * math.cos(8 * w)); kl or a.rohr([L @ V((r * 0.15 * math.cos(w), 0, r * 1.30 + r * 0.15 * math.sin(w))) for w in (tau * j / 8 for j in range(9))], r * 0.035, 'k_gold', 4, spitz=False)
    else: a.dreh([(r * 0.30, r * 0.86), (r * 0.28, r * 1.16), (0, r * 1.22)], 'k_gold', 5, L, hart=True, eckig=True)
def flaeschchen(a, p, mat, s=1.0):   # Zaubertrank am Baum
    x, y, z = p; L = T(x, y, z - 0.115 * s, 0, 0, 0, s); a.dreh([(0, 0), (0.030, 0.004), (0.036, 0.024), (0.026, 0.048), (0.012, 0.060), (0.012, 0.082), (0.017, 0.088)], mat, None, L); a.dreh([(0.013, 0.084), (0.0115, 0.104), (0.009, 0.108), (0, 0.109)], 'lebkuchen', None, L); a.dreh([(0.0125, 0.063), (0.0150, 0.066), (0.0125, 0.069)], 'k_gold', None, L); stern(a, L @ T(0, -0.0350, 0.024), 0.0125, 0.0055, 0.0035, 'k_gold') if PC else None
def bunt_(a, P, r, nr, dreh_=0.35, L=M1):   # Zuckerstange: rote und weiße Streifen laufen schräg um den Stab
    P = [V(p) for p in P]; n = len(P) - 1; TG = [(P[min(n, i + 1)] - P[max(0, i - 1)]).normalized() for i in range(n + 1)]; Y = V((0, 1, 0)); LN = [0.0]; [LN.append(LN[-1] + (q_ - p).length) for p, q_ in zip(P, P[1:])]
    def f(k):
        def g(u, v): i = min(n - 1, int(v * n)); t = v * n - i; p = P[i].lerp(P[i + 1], t); tg = TG[i].lerp(TG[i + 1], t).normalized(); q_ = Y.cross(tg).normalized(); w = tau * ((k + u) / nr) + (LN[i] + (LN[i + 1] - LN[i]) * t) * dreh_ / r; rr = r * min(1, 0.35 + min(v, 1 - v) * n * 0.9); return tuple(p + (q_ * math.cos(w) + Y * math.sin(w)) * rr)
        return g
    [flaeche(a, f(k), gn(3 if PC else 2), gn(n * (2 if PC else 1)), 'zuckerrot' if k % 2 else 'zuckerweiss', L, 0.5) for k in range(nr)]
def zuckerstange(a, p, L=T(), s=1.0, nah=False):
    x, y, z = p; P = [(0, 0, -0.13), (0, 0, -0.095), (0, 0, -0.06), (0, 0, -0.025), (0, 0, 0.0), (0.008, 0, 0.020), (0.026, 0, 0.033), (0.046, 0, 0.026), (0.056, 0, 0.004)]; P = kurve(P, 2.4 / fein.K) if PC else kurve(P[:1] + P[2:3] + P[4:], 2) if nah else P; bunt_(a, [V(q_) * s for q_ in P], 0.0095 * s, 6 if PC or nah else 4, 0.42, T(x, y, z) @ L)
def strohstern(a, L, r):   # gebundener Strohstern
    for k in range(4 if PC else 3): w = pi * k / (4 if PC else 3); d = V((math.sin(w), 0, math.cos(w))); [a.rohr([d * -r + V((0, o, 0)), V((0, o * 1.8, 0)), d * r + V((0, o, 0))], [r * 0.030, r * 0.055, r * 0.030], 'k_gold', 4, L, spitz=False) for o in ((-0.0015, 0.0015) if False else (0.0,))]
    if PC: [a.rohr([V((math.sin(w + o) * r * 0.62, 0, math.cos(w + o) * r * 0.62)), V((math.sin(w) * r * 0.90, 0, math.cos(w) * r * 0.90))], r * 0.022, 'k_gold', 4, L, spitz=False) for w in (tau * k / 8 for k in range(8)) for o in (-pi / 8, pi / 8)]
    a.dreh(kugel_(r * 0.13, 6), 'schleife', None, L, hart=True)
HERZ = [(0.0625 * 16 * math.sin(t) ** 3, 0.0625 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in (tau * i / 28 for i in range(28))]
def lebkuchenherz(a, L, r):   # Lebkuchenherz mit Zuckerguss
    H_ = [(x * r, y * r) for x, y in HERZ[::1 if PC else 3]][::-1]; L2 = L @ T(0, 0, 0, 0, pi / 2); a.platte(H_, -0.006, 0.012, 'lebkuchen', L2, fase=0.003 if PC else 0.0, unten=True); P = [V((x * r * 0.80, y * r * 0.80 + r * 0.02, 0.0065)) for x, y in HERZ[::1 if PC else 4]]; [a.rohr([L2 @ V((p.x, p.y, s_ * p.z)) for p in P + P[:1]], 0.0026, 'zuckerweiss', 5, spitz=False) for s_ in ((1, -1) if PC else (1,))]; stern(a, L @ T(0, -0.0065, 0.03 * r), r * 0.34, r * 0.15, 0.003, 'zuckerrot') if PC else None
def zapfen(a, L, l, r):   # Tannenzapfen, hängt an L nach unten
    eif = lambda u: (r * max(0.0, math.sin(pi * (0.06 + 0.92 * u))) ** 0.72 * (1.12 - 0.30 * u), -l * u); a.dreh([(0, 0)] + [(eif(j / 7)[0] * 0.80, eif(j / 7)[1]) for j in range(1, 7)] + [(0, -l)], 'zapfen', None, L, hart=True); m = 7 if PC else 4
    for j in range(m):
        u = 0.10 + 0.80 * j / (m - 1); rr, z = eif(u); n = max(5, round(tau * rr / (0.0155 if PC else 0.024))); g = 0.0125 if PC else 0.0175
        for k in range(n):
            Q_ = L @ T(0, 0, z, tau * (k + 0.5 * (j % 2)) / n) @ T(0, -rr * 0.86, 0, 0, -0.75 + 0.35 * u)
            def f(u_, v_, g=g): s = 2 * u_ - 1; b_ = g * 0.86 * max(0.0, math.sin(pi * (0.22 + 0.78 * v_))) ** 0.6; return (s * b_, -0.0010 - 0.40 * g * v_ * (1 - 0.5 * s * s), g * (0.5 - 1.55 * v_))
            stueck(a, lambda: flaeche(a, f, gn(2), gn(2), 'zapfen', Q_, 0.25 + 0.5 * a.r.random(), um=True))
def beeren(a, p, r, n=3, L=M1): [a.dreh(kugel_(r * a.r.uniform(0.9, 1.1), 8 if PC else 5), 'k_rot', None, L @ T(p[0] + 1.15 * r * math.cos(tau * i / n + 0.4), p[1] - 0.4 * r * (i % 2), p[2] + 1.15 * r * math.sin(tau * i / n + 0.4)), hart=True) for i in range(n)]
def kerze(a, L, h=0.082, r=0.0115):   # Kerze im Messingteller, mit Klemme, Wachstropfen und Docht
    kd(a, [(0, -0.012), (0.016, -0.009), (0.029, -0.002), (0.0325, 0.007), (0.0290, 0.0065), (0.0145, 0.003), (0.0145, 0.012), (0.0122, 0.0125)], 'gold', 16 if PC else 7, L, None, kante=(lambda w: 1 + 0.05 * math.cos(8 * w)) if PC else None); a.dreh([(r, 0.004), (r * 0.97, h * 0.6), (r * 1.02, h - 0.004), (r * 0.80, h), (r * 0.35, h - 0.003), (0, h - 0.004)], 'wachs', None, L)
    if PC: [a.rohr([L @ V((r * 0.98 * math.cos(w), r * 0.98 * math.sin(w), h - 0.003)), L @ V((r * 1.08 * math.cos(w), r * 1.08 * math.sin(w), h - l_ * 0.5)), L @ V((r * 1.06 * math.cos(w), r * 1.06 * math.sin(w), h - l_))], [0.0018, 0.0022, 0.0034], 'wachs', 6) for w, l_ in ((0.5, 0.030), (2.3, 0.019), (4.4, 0.038))]; a.rohr([L @ V((0, 0, h - 0.004)), L @ V((0.001, 0, h + 0.010))], 0.0011, 'dunkel', 4)
    a.dreh([(0, h + 0.002), (0.0062, h + 0.009), (0.0096, h + 0.019), (0.0080, h + 0.031), (0.0040, h + 0.044), (0, h + 0.056)], 'flamme', None if PC else 5, L); return h + 0.040
# ---------------- Bänder und Schleifen aus Stoff
def schleife(a, L, s=1.0, mat='schleife', baender=True):   # Schleife, Schauseite -y: zwei Schlaufen, zwei gezackte Enden, Knoten mit Falten
    nu = gn(6 if PC else 2)
    for q_ in (-1, 1):
        def sl(u, v, q_=q_): k = 2 * u - 1; g = max(0.0, math.sin(pi * v)); h = 0.011 + 0.040 * g ** 0.8; eng = (1 - g) ** 2; return (q_ * (0.150 * g ** 0.72 + 0.010 * k * g), -0.013 - 0.036 * math.sin(2 * pi * v) * (1 - 0.25 * k * k) - (0.005 * math.cos(3 * pi * k) * eng if PC else 0), 0.030 * g + k * h)
        flaeche(a, lambda u, v: tuple(V(sl(u, v)) * s), nu, gn(18 if PC else 6), mat, L, 0.45, um=q_ > 0)
        if baender:
            def en(u, v, q_=q_): k = 2 * u - 1; b_ = 0.010 + 0.019 * v ** 0.7; z = -0.010 - 0.215 * v; x = q_ * (0.012 + 0.070 * v ** 0.8); y = -0.012 - 0.010 * math.sin(5.5 * v + q_) * v + (0.004 * math.cos(3 * pi * k) * (1 - v) if PC else 0); return (x + k * b_, y, z - q_ * k * b_ * 0.34 - 0.024 * (abs(k) - 0.6) * v ** 8)
            flaeche(a, lambda u, v: tuple(V(en(u, v)) * s), nu, gn(12 if PC else 4), mat, L, 0.40)
    kd(a, [(0, -0.026 * s), (0.013 * s, -0.022 * s), (0.021 * s, -0.010 * s), (0.023 * s, 0), (0.021 * s, 0.010 * s), (0.013 * s, 0.022 * s), (0, 0.026 * s)], mat, 30 if PC else 6, L @ T(0, -0.018 * s, 0, 0, 0), 0.5, kante=(lambda w: 1 - 0.07 * abs(math.sin(5 * w)) ** 0.7) if PC else None)
def knoten(a, z, s, mat, dreh=0.0):   # Rosette aus Bandschlaufen auf dem Deckel
    for n, R, H, o in (((7, 0.118, 0.052, 0.0), (6, 0.090, 0.078, 0.5), (4, 0.052, 0.094, 0.2)) if PC else ((5, 0.115, 0.056, 0.0), (3, 0.070, 0.085, 0.4))):
        for i in range(n):
            w = dreh + tau * (i + o) / n; d, t_ = V((math.cos(w), math.sin(w), 0)), V((-math.sin(w), math.cos(w), 0))
            def f(u, v, d=d, t_=t_): k = 2 * u - 1; g = max(0.0, math.sin(pi * v)); return tuple(d * (R * s * g ** 0.8 + 0.004) + t_ * (k * s * (0.007 + 0.017 * g ** 0.7)) + V((0, 0, z + 0.003 + H * s * (0.08 + 0.92 * v ** 1.25) * (0.35 + 0.65 * g ** 0.4) - 0.006 * s * k * k * g)))
            flaeche(a, f, gn(4 if PC else 1), gn(12 if PC else 5), mat, None, 0.35 + 0.3 * a.r.random(), um=False)
    a.dreh(kugel_(0.015 * s, 8), mat, None, T(0, 0, z + 0.052 * s), hart=True)
def band(a, bx, by, h, br=0.045, mat='k_gold', dz=0.006):   # Geschenkband mit gewebten Kanten
    for gx, gy in ((br, by + 0.008), (bx + 0.008, br)): a.quader((gx, gy, h + dz), mat, T(0, 0, 0), fase=0.003)
    if PC:
        for s_ in (-1, 1): a.quader((br * 0.13, by + 0.0105, h + dz + 0.0014), mat, T(s_ * br * 0.40, 0, 0), fase=0.001); a.quader((bx + 0.0105, br * 0.13, h + dz + 0.0014), mat, T(0, s_ * br * 0.40, 0), fase=0.001)
def faltung(a, b, h, L, mat):   # gefaltetes Papier an der Stirnseite (Schauseite -y, Breite b, Höhe h)
    if PC: [a.platte([(-b / 2 * 0.985, s_ * h * 0.485), (0, s_ * h * 0.06), (b / 2 * 0.985, s_ * h * 0.485)][::s_ * -1 or 1], 0.0, 0.0022, mat, L @ T(0, 0, h / 2, 0, pi / 2), fase=0.0008) for s_ in (-1, 1)]
def anhaenger(a, L, s=1.0):   # Namensschild am Faden
    if PC: a.platte([(-0.040 * s, -0.020 * s), (0.030 * s, -0.020 * s), (0.042 * s, -0.008 * s), (0.042 * s, 0.008 * s), (0.030 * s, 0.020 * s), (-0.040 * s, 0.020 * s)], 0.0, 0.0018, 'pap_creme', L, fase=0.0006); a.rohr([L @ V((0.036 * s, 0, 0.002)), L @ V((0.055 * s, 0.006, 0.010)), L @ V((0.075 * s, 0.012, 0.004))], 0.0011, 'k_gold', 4); [a.rohr([L @ V((-0.030 * s, y * s, 0.0024)), L @ V(((0.012 + 0.010 * k) * s, y * s, 0.0024))], 0.0009, 'dunkel', 4) for k, y in enumerate((-0.007, 0.001, 0.009))]
# ---------------- Pelz
def pelzring(a, L, rx, ry, dick, hoch=1.0, wild=0.30, nu=88, nv=16):   # Ring aus krausem Pelz um die z-Achse
    nu, nv = (nu, nv) if PC else (26, 7); wild = wild if PC else 0.10
    def f(u, v): w, p = tau * u, tau * v; n_ = V((math.cos(w) * math.cos(p), math.sin(w) * math.cos(p), hoch * math.sin(p))); c = V((rx * math.cos(w), ry * math.sin(w), 0)); return tuple(c + n_ * dick * (1 + wild * flausch(c + n_ * dick)))
    flaeche(a, f, gn(nu), gn(nv), 'pelz', L, 0.6, ringu=True, ringv=True)
def pelzball(a, L, r, wild=0.30): flaeche(a, lambda u, v: (lambda n_: tuple(n_ * r * (1 + (wild if PC else 0.08) * flausch(n_ * r))))(V((math.sin(pi * v) * math.cos(tau * u), math.sin(pi * v) * math.sin(tau * u), -math.cos(pi * v)))), gn(36 if PC else 9), gn(22 if PC else 6), 'pelz', L, 0.6, ringu=True)

# ================================================================ Der Baum: 3,5 m bis zur Spitze, darauf kommt der Stern
Z0, Z1 = 0.92, 3.42; RA = lambda z: 1.10 * max(0, 1 - (z - Z0) / (Z1 - Z0)) ** 0.90 + 0.10
import numpy as np
K_ = ['k_rot', 'k_gold', 'k_blau', 'k_rot', 'k_lila', 'k_gold', 'k_eis']
def baum(name):
    LICHT = []; AUFBAU.seed(5); r_.seed(24); a = Bau(name, 5, **({'extras': {'licht': LICHT}} if name == 'WI_Baum' else {'dichte': 0.5})); a.dreh([(0.40, 0), (0.42, 0.03), (0.34, 0.08), (0.30, 0.22), (0.33, 0.30), (0.31, 0.33), (0.0, 0.33)], 'eiche'); [a.dreh([(r - 0.012, z - 0.016), (r + 0.008, z), (r - 0.012, z + 0.016)], 'gold') for r, z in ((0.345, 0.10), (0.338, 0.285))]
    a.dreh([(0.095, 0.30), (0.075, 0.6), (0.06, 1.6), (0.03, 2.9), (0.012, 3.44)], 'stamm', None, rau=0.006); a.dreh([(0.0, 0.62), (0.40, 0.60), (0.28, 1.3), (0.14, 2.3), (0.02, 3.10)], 'innen', None, rau=0.03)
    SP = []; ETAGEN = 18
    for e in range(ETAGEN):
        f = e / (ETAGEN - 1); z = Z0 + (Z1 - 0.12 - Z0) * f ** 0.94; R = RA(z); n = round((4.4 if fein.MOBIL and not NAH else 4.6) + (4.6 if fein.MOBIL and not NAH else 5.4) * R / 1.2); w0 = AUFBAU.random() * tau
        for i in range(n): SP.append((ast(a, w0 + tau * (i + AUFBAU.uniform(-0.16, 0.16)) / n, z + AUFBAU.uniform(-0.05, 0.05), R * AUFBAU.uniform(1.00, 1.14), 'tanne' if (i + e) % 3 else 'tanne_g', 0.14, 0.42 + 0.22 * f, 0.074, 0.110, 0.070 + 0.095 * R, 6 if R > 0.55 else 5 if R > 0.3 else 4), e))
    for i in range(6 if PC else 5): trieb(a, T(0, 0, 3.29 + 0.012 * i, tau * i / 6, 0, -1.02), 0.24, 7, 0.056, 'tanne_g', 0.05) if PC else wedel(a, T(0, 0, 3.30, tau * i / 5, 0, -1.05), 0.26, 0.055, 4, 'tanne_g', 0.05)
    r_.shuffle(SP); n = 0
    def frei(p, d): return all((V(p) - q_).length > d for q_ in BELEGT)
    BELEGT = []
    for p, e in SP:   # Schmuck an die Astspitzen, mit Abstand
        if not frei(p, 0.20) or e > ETAGEN - 2: continue
        BELEGT.append(V(p)); k = n % 8; n += 1; q_ = V((p.x * 0.97, p.y * 0.97, p.z - 0.01)); w = math.atan2(q_.y, q_.x) + pi / 2
        if k in (0, 2, 4): h_ = kerze(a, T(p.x * 0.93, p.y * 0.93, p.z + 0.012)); LICHT.append([round(p.x * 0.93, 3), round(p.y * 0.93, 3), round(p.z + 0.012 + h_ - 0.012, 3)])
        elif k == 5: flaeschchen(a, q_, K_[n % 7], 1.15)
        elif k == 7: (strohstern(a, T(q_.x, q_.y, q_.z - 0.075, w), 0.080) if n % 3 else lebkuchenherz(a, T(q_.x, q_.y, q_.z - 0.075, w), 0.062)) if n % 2 or True else None
        else: kugel(a, q_, r_.uniform(0.042, 0.060) * (1.12 - 0.03 * e), K_[(n * 3) % 7], (n // 2) % 4)
    for i in range(7): f = (i + 0.5) / 7; z = 1.02 + 1.9 * f; w = 2.4 * i + 0.4; zuckerstange(a, (RA(z) * 0.90 * math.cos(w), RA(z) * 0.90 * math.sin(w), z - 0.36 * RA(z)), T(0, 0, 0, w), 1.25)
    def spirale(t, aus=1.0): z = 1.00 + 2.25 * t; w = tau * 4.6 * t ** 0.86; q_ = (RA(z) * (0.80 + 0.030 * math.cos(w * 7)) + 0.01) * aus; return V((q_ * math.cos(w), q_ * math.sin(w), z - 0.42 * RA(z) + 0.02 - 0.025 * math.cos(w * 7)))
    NB = 320 if PC else 120
    for u0, u1, m_, d_ in (((-1.0, -0.80, 'k_gold', 1.004), (-0.80, 0.80, 'schleife', 1.0), (0.80, 1.0, 'k_gold', 1.004)) if PC else ((-1.0, 1.0, 'schleife', 1.0),)):   # Band mit Goldkante, schwingt von Ast zu Ast
        flaeche(a, lambda u, v: (lambda p, k: (p.x * (1 + 0.010 * math.cos(3 * k)), p.y * (1 + 0.010 * math.cos(3 * k)), p.z + 0.028 * k))(spirale(v, d_), u0 + (u1 - u0) * u), gn(4 if PC and m_ == 'schleife' else 1), gn(NB), m_, None, 0.45)
    [a.dreh(kugel_(0.0145 if PC else 0.017, 5 if PC else 3), 'k_gold', 8 if PC else 5, T(*(spirale((i + 0.5) / (112 if PC else 60), 1.05) + V((0, 0, -0.034)))), hart=True, eckig=True) for i in range(112 if PC else 60)]
    # Decke um den Fuß: Samt in Falten, Pelzsaum, Goldsterne
    def decke(u, v): w = tau * u; r = 0.30 + 0.68 * v; f = math.cos(9 * w); z = float(np.interp(v, [0, 0.32, 0.64, 0.90, 1.0], [0.34, 0.17, 0.060, 0.022, 0.012])); r += 0.030 * v * f; return (r * math.cos(w), r * math.sin(w), z + 0.022 * math.sin(pi * v) * f + 0.004)
    flaeche(a, decke, gn(108 if PC else 36), gn(14 if PC else 4), 'schleife', None, 0.4, ringu=True, um=True)
    flaeche(a, lambda u, v: (lambda c, p, w: (lambda n_: tuple(c + n_ * 0.026 * (1 + (0.32 if PC else 0.08) * flausch(c + n_ * 0.026, 30))))(V((math.cos(w) * math.cos(p), math.sin(w) * math.cos(p), math.sin(p)))))(V(decke(u, 1.0)) + V((0, 0, 0.008)), tau * v, tau * u), gn(180 if PC else 36), gn(12 if PC else 5), 'pelz', None, 0.6, ringu=True, ringv=True)
    if PC: [stern(a, (lambda p, e_: ausrichten(p, e_))(V(decke(i / 18 + 0.02, 0.72 if i % 2 else 0.46)) + V((0, 0, 0.004)), V(decke(i / 18 + 0.02, (0.72 if i % 2 else 0.46) + 0.05)) - V(decke(i / 18 + 0.02, 0.72 if i % 2 else 0.46))), 0.034, 0.015, 0.006, 'k_gold') for i in range(18)]
    return LICHT
LICHT = nah_und_fern(baum, 'WI_Baum')
# ---- Stern für die Spitze: Ursprung an der Hülse, dreht sich im Spiel
a = Bau('WI_Baumstern', 6, haengt=3.46); a.dreh([(0.030, -0.09), (0.036, -0.082), (0.031, -0.070), (0.034, -0.01), (0.040, 0.0), (0.034, 0.010), (0.020, 0.04), (0.012, 0.06)], 'gold'); stern(a, T(0, 0, 0.21), 0.185, 0.078, 0.060, 'sternlicht', 5, 'gold' if PC else None, 0.0036); stern(a, T(0, 0, 0.21, pi / 2), 0.130, 0.056, 0.044, 'sternlicht', 5, 'gold' if PC else None, 0.0030)
for i in range(8): w = tau * i / 8 + pi / 8; stern(a, T(0.150 * math.sin(w), 0, 0.21 + 0.150 * math.cos(w), 0, 0, w), 0.034, 0.010, 0.008, 'gold', 4)
if PC: a.rohr([(0.150 * math.sin(w), 0, 0.21 + 0.150 * math.cos(w)) for w in (tau * i / 64 for i in range(65))], 0.0026, 'gold', 6, spitz=False); perlen(a, [(0.037 * math.cos(tau * i / 12), 0.037 * math.sin(tau * i / 12), -0.040) for i in range(12)], 0.0045, 'k_rot')

# ================================================================ Girlande zwischen zwei Pfosten der Empore: 2,6 m breit, Ursprung an der Aufhängung links und rechts bei x = ±1,3, z = 0
def rahmen(x, z_, p): x = V(x).normalized(); z_ = V(z_); z_ = (z_ - x * z_.dot(x)).normalized(); y = z_.cross(x); L = M.Identity(4); [L.__setitem__(k, (x[k], y[k], z_[k], p[k])) for k in range(3)]; return L
def girlande(name):
    GL = []; a = Bau(name, 7, haengt=5.9, **({'extras': {'licht': GL}} if name == 'WI_Girlande' else {'dichte': 0.5})); gb = lambda t: V((-1.30 + 2.60 * t, -0.02, -0.40 * (1 - (2 * t - 1) ** 2) ** 0.92))
    a.rohr([gb(i / 24) for i in range(25)][::1 if PC else 2], 0.024 if PC else 0.013, 'innen', 6 if PC else 3, spitz=False); N_ = 104 if PC else 84
    for i in range(N_):
        t_ = (i + 0.5) / N_; p = gb(t_); d = (gb(min(1, t_ + 0.02)) - gb(max(0, t_ - 0.02))).normalized(); s = 1 if t_ > 0.5 else -1; w = (i % 5) * tau / 5 + a.r.uniform(-0.4, 0.4); quer = V((0, -math.cos(w), math.sin(w))); L = rahmen(d * s * 0.75 + quer * 0.85, (0, 0, 1), p)
        if PC: trieb(a, L, a.r.uniform(0.15, 0.21), 6, 0.058, 'tanne' if i % 3 else 'tanne_g', 0.10)
        else: wedel(a, L, a.r.uniform(0.15, 0.21), 0.050, 4, 'tanne' if i % 3 else 'tanne_g', 0.10)
    for i in range(7):   # Lämpchen in Tropfenform
        t_ = (i + 0.5) / 7; p = gb(t_); q_ = p + V((0, -0.085, -0.035)); a.dreh([(0, -0.031), (0.009, -0.027), (0.016, -0.016), (0.019, 0.0), (0.015, 0.014), (0.010, 0.022)], 'flamme', None if PC else 6, T(*q_)); a.dreh([(0.0115, 0.019), (0.0125, 0.024), (0.0115, 0.036), (0.006, 0.043), (0, 0.044)], 'gold', None if PC else 5, T(*q_)); GL.append([round(q_.x, 3), round(q_.y, 3), round(q_.z, 3)])
    for i, m_ in enumerate(('k_rot', 'k_gold', 'k_blau', 'k_gold', 'k_rot', 'k_lila')): t_ = (i + 1) / 7; p = gb(t_); kugel(a, (p.x, p.y - 0.060, p.z - 0.05), 0.034 if i % 2 else 0.044, m_, (1, 0, 2, 3, 1, 2)[i])
    for t_ in (0.10, 0.36, 0.64, 0.90): p = gb(t_); [zapfen(a, T(p.x + s * 0.030, p.y - 0.075, p.z - 0.01, 0, 0, s * 0.35), 0.080, 0.024) for s in ((-1, 1) if PC and 0.2 < t_ < 0.8 else (1,) if PC else ())]; beeren(a, (p.x, p.y - 0.092, p.z + 0.012), 0.0115) if PC or 0.2 < t_ < 0.8 else None
    schleife(a, T(-1.30, -0.11, 0.02), 1.3)
    return GL
GL = nah_und_fern(girlande, 'WI_Girlande')

# ================================================================ Türkranz: Durchmesser 0,6 m, Ursprung in der Mitte, hinten bei y = 0
KL = []; a = Bau('WI_Kranz', 8, haengt=1.6, extras={'licht': KL}); a.dreh([(0.212, -0.024), (0.235, -0.034), (0.254, -0.018), (0.235, 0.0)], 'innen', None, T(0, 0, 0, 0, pi / 2)); N_ = 118 if PC else 48
for i in range(N_):
    w = tau * i / N_; o = (i % 3 - 1); p = V((0.232 * math.sin(w), -0.040 - 0.018 * (o == 0), 0.232 * math.cos(w))); tang = V((math.cos(w), 0, -math.sin(w))); rad = V((math.sin(w), 0, math.cos(w))); L = rahmen(tang * 0.85 + rad * o * 0.62 + V((0, -0.30, 0)), (0, -1, 0), p)
    if PC: trieb(a, L, a.r.uniform(0.12, 0.155), 6, 0.046, 'tanne' if i % 3 else 'tanne_g', 0.10, dick=0.0024)
    else: wedel(a, L, a.r.uniform(0.13, 0.17), 0.040, 4, 'tanne' if i % 3 else 'tanne_g', 0.10)
def kranzkugel(p, r, mat, art):   # liegt im Kranz, Aufhänger nach hinten
    if PC and art == 1: kd(a, [(max(0.0, r * math.sin(t_)), -r * 0.94 * math.cos(t_)) for t_ in (pi * j / 12 for j in range(13))], mat, 48, T(*p, 0, pi / 2 - 0.5), None, kante=lambda w: 1 - 0.075 * abs(math.cos(6 * w)) ** 5)
    else: a.dreh(kugel_(r, 12 if PC else 6), mat, None, T(*p), hart=True)
for i, m_ in enumerate(('k_rot', 'k_gold', 'k_eis', 'k_gold', 'k_rot', 'k_gold')): w = tau * (i + 1) / 7 + pi; kranzkugel((0.235 * math.sin(w), -0.085, 0.235 * math.cos(w)), 0.030, m_, i % 2)
for i in range(7):
    w = tau * (i + 0.5) / 7 + pi; p = (0.232 * math.sin(w), -0.094, 0.232 * math.cos(w))
    if i in (0, 6): continue
    if i % 2: [zapfen(a, T(p[0], p[1] + 0.004, p[2], 0, -0.9, w + pi / 2 + s * 0.5) , 0.060, 0.019) for s in ((-1, 1) if PC else (1,))]
    beeren(a, p, 0.0100, 5 if PC else 3)
if PC: a.rohr([(( 0.236 + 0.040 * math.sin(7 * w)) * math.sin(w), -0.082 - 0.012 * math.cos(7 * w), (0.236 + 0.040 * math.sin(7 * w)) * math.cos(w)) for w in (tau * i / 140 for i in range(141))], 0.0034, 'k_gold', 6, spitz=False)   # Goldschnur
schleife(a, T(0, -0.085, -0.235), 1.05)

# ================================================================ Strümpfe am Kamin: Ursprung am Haken, hängt nach unten, 0,45 m lang. Gestrickt mit Rippen und Zopfmuster
SW = [V(p) for p in fein._kurve([(0, -0.050, -0.030), (0, -0.050, -0.16), (0.004, -0.050, -0.27), (0.030, -0.050, -0.345), (0.095, -0.050, -0.385), (0.165, -0.050, -0.375), (0.212, -0.050, -0.355)], 14)]; SL = [0.0]; [SL.append(SL[-1] + (q_ - p).length) for p, q_ in zip(SW, SW[1:])]
SR = lambda v: float(np.interp(v, [0, 0.25, 0.48, 0.62, 0.76, 0.88, 0.95, 0.985, 1.0], [0.080, 0.078, 0.076, 0.083, 0.076, 0.066, 0.050, 0.028, 0.0]))
def bein_(w, v, mehr=0.0):   # Punkt auf dem Strumpf: w um das Bein (0 = vorn an der Zehenseite, -pi/2 = Schauseite), v vom Bund zur Spitze
    l = v * SL[-1]; i = max(0, min(len(SW) - 2, next((k for k in range(len(SL) - 1) if SL[k + 1] >= l), len(SW) - 2))); t = (l - SL[i]) / max(1e-9, SL[i + 1] - SL[i]); c = SW[i].lerp(SW[i + 1], t); tg = lambda k: (SW[min(len(SW) - 1, k + 2)] - SW[max(0, k - 2)]).normalized(); d = tg(i).lerp(tg(i + 1), t).normalized(); n_ = V((0, 1, 0)).cross(d).normalized(); r = SR(v) + (mehr if v < 0.999 else 0); return c - n_ * (math.cos(w) * r) + V((0, math.sin(w) * r * 0.62, 0))
rip = (lambda w, v: 0.0042 * (abs(math.sin(16 * w)) ** 0.6 - 0.6) * min(1, (1 - v) * 7)) if PC else (lambda w, v: 0.0085 * (abs(math.sin(8 * w)) ** 0.7 - 0.75) * min(1, (1 - v) * 5) * min(1, 0.25 + v * 6))
a = Bau('WI_Strumpf_T', 9, haengt=1.7); flaeche(a, lambda u, v: tuple(bein_(tau * u, 0.90 * v, rip(tau * u, 0.90 * v))), gn(192 if PC else 64), gn(26 if PC else 15), 'wolle_t', None, 0.5, ringu=True, um=True)
if not PC: [a.rohr([bein_(-pi / 2 + 0.22 * math.sin(26 * v + ph), v, 0.0050 + 0.0030 * math.cos(2 * (26 * v + ph))) for v in (0.13 + 0.42 * i / 26 for i in range(27))], 0.0085, 'wolle_t', 5, spitz=False) for ph in (0, pi)]
if PC:   # Zopf auf der Schauseite, daneben Perlmuster
    for ph in (0, tau / 3, 2 * tau / 3): a.rohr([bein_(-pi / 2 + 0.20 * math.sin(26 * v + ph), v, 0.0042 + 0.0034 * math.cos(2 * (26 * v + ph))) for v in (0.13 + 0.42 * i / 60 for i in range(61))], 0.0062, 'wolle_t', 8, spitz=False)
    for s in (-1, 1): a.rohr([bein_(-pi / 2 + s * 0.40, v, 0.0038) for v in (0.13 + 0.42 * i / 24 for i in range(25))], 0.0040, 'wolle_t', 6, spitz=False)
a = Bau('WI_Strumpf', 10, haengt=1.7); pelzring(a, T(0, -0.050, -0.018), 0.074, 0.046, 0.024, 1.35, 0.30, 84, 16); kd(a, [(0.082, -0.004), (0.070, 0.008), (0, 0.004)], 'innen', 20 if PC else 10, T(0, -0.050, -0.010), 0.3, streck=0.62)
flaeche(a, lambda u, v: tuple(bein_(tau * u, 0.835 + 0.165 * v, (0.0040 if PC else 0.0052) * (1 - max(0, v - 0.8) * 5))), gn(56 if PC else 20), gn(12 if PC else 5), 'pelz', None, 0.5, ringu=True)   # Spitze
flaeche(a, lambda u, v: (lambda x, y: tuple(bein_(pi + x * 1.35 * math.sqrt(max(0, 1 - 0.86 * y * y)), 0.605 + 0.135 * y, 0.0040 if PC else 0.0036 + 0.0034 * min(1, 5 * (1 - abs(x))) * min(1, 4 * (1 - abs(y))))))(2 * u - 1, 2 * v - 1), gn(24 if PC else 12), gn(12 if PC else 7), 'pelz', None, 0.5, um=False)   # Ferse
if not PC: a.rohr([bein_(tau * i / 20, 0.837, 0.0046) for i in range(21)], 0.0052, 'pelz', 4, spitz=False)
if not PC: fq = lambda x, y: bein_(pi + x * 1.35 * math.sqrt(max(0, 1 - 0.86 * y * y)), 0.605 + 0.135 * y, 0.0036); a.rohr([fq(-1, -1 + i / 3) for i in range(6)] + [fq(-1 + i / 2, 1) for i in range(4)] + [fq(1, 1 - i / 3) for i in range(6)] + [fq(1 - i / 2, -1) for i in range(5)], 0.0046, 'pelz', 4, spitz=False)
if PC:   # Kordel auf den Nähten von Spitze und Ferse, umhäkelter Bund
    fe = lambda x, y: bein_(pi + x * 1.35 * math.sqrt(max(0, 1 - 0.86 * y * y)), 0.605 + 0.135 * y, 0.0020); a.rohr([bein_(tau * i / 60, 0.836, 0.0030) for i in range(61)], 0.0036, 'pelz', 7, spitz=False)
    a.rohr([fe(-1, -1 + i / 10) for i in range(20)] + [fe(-1 + i / 6, 1) for i in range(12)] + [fe(1, 1 - i / 10) for i in range(20)] + [fe(1 - i / 6, -1) for i in range(13)], 0.0032, 'pelz', 7, spitz=False)
a.rohr(kurve([(-0.070, -0.02, -0.03), (-0.080, 0.0, 0.030), (-0.066, 0.02, 0.046), (-0.054, 0.0, -0.01)], 5), 0.0060, 'k_gold', None, flach=0.45); zuckerstange(a, (0.030, -0.045, 0.085), T(0, 0, 0, 0.3, 0, 0.16), 1.3, True); stern(a, T(-0.018, -0.052, 0.058, 0.2, 0, -0.2), 0.060, 0.026, 0.014, 'k_gold', 5, 'gold' if PC else None, 0.0022)
kugel(a, (0.046, -0.100, 0.046), 0.022, 'k_rot', 0); schleife(a, T(-0.036, -0.124, -0.012, -0.25), 0.34, 'k_gold') if PC else None; stern(a, T(0.0, -0.106, -0.300), 0.026, 0.011, 0.007, 'k_gold') if False else None

# ================================================================ Geschenke
a = Bau('WI_Geschenk_A', 11); a.quader((0.44, 0.36, 0.27), 'pap_rot', T(0, 0, 0), fase=0.012); band(a, 0.44, 0.36, 0.27); knoten(a, 0.275, 1.25, 'k_gold'); [faltung(a, 0.36, 0.27, T(s * 0.2195, 0, 0, s * pi / 2), 'pap_rot') for s in (-1, 1)]; anhaenger(a, T(0.115, -0.120, 0.285, 0.7, 0.05), 1.1)
for s in (1, -1):   # Goldsterne, groß und klein, wie gedruckt über das Papier verteilt
    for x, z, r in ((-0.165, 0.200, 0.026), (-0.100, 0.070, 0.026), (0.100, 0.190, 0.026), (0.165, 0.080, 0.026), (-0.130, 0.130, 0.018), (0.130, 0.135, 0.018)) + (((-0.055, 0.215, 0.012), (0.060, 0.050, 0.012), (-0.190, 0.045, 0.012), (0.185, 0.220, 0.012), (-0.060, 0.140, 0.010), (0.062, 0.125, 0.010)) if PC else ()): stern(a, T(x, -s * 0.181, z, 0 if s > 0 else pi, 0, r * 30), r, r * 0.42, 0.004, 'k_gold')
a = Bau('WI_Geschenk_B', 12); a.quader((0.26, 0.26, 0.40), 'pap_gruen', T(0, 0, 0), fase=0.012); band(a, 0.26, 0.26, 0.40, 0.036, 'schleife'); knoten(a, 0.405, 1.05, 'schleife', 0.3); anhaenger(a, T(0.055, -0.085, 0.413, 1.0, 0.05), 0.9)
if PC: [a.rohr([(-0.118 + 0.236 * i / 12 if abs(-0.118 + 0.236 * i / 12) > 0 else 0, -0.1306, 0.060 + z + 0.012 * (i % 2)) for i in range(13)], 0.0022, 'k_gold', 5, L, spitz=False) for z in (0.0, 0.10, 0.20, 0.30) for L in (T(0, 0, 0, k * pi / 2) for k in range(4))]   # Zickzackborten
a.lage = T(0.30, -0.05, 0, 0.35); a.quader((0.30, 0.22, 0.13), 'pap_creme', T(0, 0, 0), fase=0.010); band(a, 0.30, 0.22, 0.13, 0.030, 'k_blau'); knoten(a, 0.134, 0.8, 'k_blau'); [faltung(a, 0.22, 0.13, T(s * 0.1495, 0, 0, s * pi / 2), 'pap_creme') for s in (-1, 1)]
if PC: [a.dreh([(0.0085, 0), (0.0080, 0.0014), (0, 0.0020)], 'k_rot' if (i + k) % 2 else 'k_blau', 10, T(-0.125 + 0.050 * i, -0.1100, 0.030 + 0.035 * k, 0, pi / 2)) for i in range(6) for k in range(3) if abs(-0.125 + 0.050 * i) > 0.022]   # Tupfen
a.lage = M.Identity(4)
a = Bau('WI_Geschenk_C', 13); a.dreh([(0, 0), (0.200, 0.0), (0.205, 0.012), (0.205, 0.22), (0.0, 0.225)], 'pap_blau'); a.dreh([(0.216, 0.165), (0.222, 0.172), (0.222, 0.245), (0.212, 0.258), (0.0, 0.262)], 'pap_lila'); a.dreh([(0.2215, 0.176), (0.230, 0.186), (0.2215, 0.196)], 'k_gold'); knoten(a, 0.262, 1.15, 'k_eis', 0.2)
perlen(a, [(0.2235 * math.cos(tau * i / 40), 0.2235 * math.sin(tau * i / 40), 0.226) for i in range(40)], 0.0052, 'k_gold') if PC else None; a.rohr([(0.2065 * math.cos(w), 0.2065 * math.sin(w), 0.030 + 0.010 * math.cos(12 * w)) for w in (tau * i / 96 for i in range(97))], 0.0034, 'k_gold', 6, spitz=False) if PC else None
for i in range(9): w = tau * i / 9; stern(a, T(0.2065 * math.sin(w), -0.2065 * math.cos(w), 0.085 + 0.035 * (i % 2), w), 0.030, 0.012, 0.004, 'k_eis', 6)
if PC: [stern(a, T(0.2060 * math.sin(w), -0.2060 * math.cos(w), 0.118 - 0.035 * (i % 2), w), 0.013, 0.005, 0.003, 'k_eis', 6) for i, w in enumerate(tau * (i + 0.5) / 9 for i in range(9))]
# Unverkennbar ein eingepackter Besen
a = Bau('WI_Geschenk_Besen', 14); kn_ = (lambda k: (lambda w: 1 + 0.030 * math.sin(k * w + 1) + 0.018 * math.sin((2 * k + 1) * w))) if PC else (lambda k: None); kd(a, [(0.030, 0.42), (0.028, 0.60), (0.026, 0.90), (0.026, 1.20), (0.028, 1.52), (0.024, 1.55), (0.012, 1.565), (0, 1.57)], 'pap_lila', 32 if PC else 7, None, 0.5, kante=kn_(5))
kd(a, rundung([(0.0, 0.0), (0.135, 0.01), (0.150, 0.10), (0.120, 0.28), (0.060, 0.40), (0.030, 0.46)]) if PC else [(0.0, 0.0), (0.135, 0.01), (0.150, 0.10), (0.120, 0.28), (0.060, 0.40), (0.030, 0.46)], 'pap_lila', 60 if PC else 12, None, 0.5, kante=kn_(6))
for z, r in ((0.425, 0.054), (0.96, 0.033), (1.40, 0.033)): a.dreh([(r - 0.010, z - 0.018), (r, z - 0.012), (r + 0.002, z), (r, z + 0.012), (r - 0.010, z + 0.018)], 'k_gold')
if PC: a.rohr([(0.0315 * math.cos(w), 0.0315 * math.sin(w), 0.47 + 1.04 * w / (tau * 7)) for w in (tau * 7 * i / 168 for i in range(169))], 0.0042, 'k_gold', 6, spitz=False, flach=0.5); [stern(a, T(0.140 * math.sin(w) * k, -0.140 * math.cos(w) * k, z, w), 0.022, 0.009, 0.010, 'k_gold') for w, z, k in ((0.5, 0.17, 0.98), (-0.6, 0.12, 1.02), (0.0, 0.24, 0.92), (2.6, 0.15, 1.0), (3.7, 0.20, 0.96), (1.6, 0.13, 1.02), (4.8, 0.22, 0.95))]
schleife(a, T(0, -0.054, 0.43), 1.0, 'k_gold')
# Das Päckchen des Tages: Kiste und Deckel getrennt
a = Bau('WI_Paket', 15)
a.platte([(-0.1455, -0.1455), (0.1455, -0.1455), (0.1455, 0.1455), (-0.1455, 0.1455)], 0.003, 0.012, 'pap_blau')
for i in range(4):   # offene Kiste: vier Wände mit umgeschlagener Kante, Band je Seite
    L = T(0, 0, 0, i * pi / 2); a.quader((0.282 if i % 2 else 0.30, 0.009, 0.20), 'pap_blau', L @ T(0, -0.1455, 0), fase=0.0012); a.quader((0.040, 0.0045, 0.199), 'k_gold', L @ T(0, -0.1520, 0), fase=0.0015); a.quader((0.040, 0.013, 0.0030), 'k_gold', L @ T(0, -0.1470, 0.1985), fase=0.001)
    if PC: [a.quader((0.005, 0.0060, 0.1995), 'k_gold', L @ T(s * 0.016, -0.1523, 0), fase=0.001) for s in (-1, 1)]
def krepp(u, v): x, y = (2 * u - 1) * 0.143, (2 * v - 1) * 0.143; rand = 1 - max(abs(2 * u - 1), abs(2 * v - 1)); g = noise.noise(V((x * 26, y * 26, 0.7))); return (x, y, 0.128 + (0.030 * abs(g) ** 0.7 + 0.020 * abs(noise.noise(V((x * 48 + 3, y * 48, 1.9)))) if PC else 0.024 * abs(g) + 0.008) * min(1, rand * 5 + 0.25) + 0.014 * (1 - rand))
flaeche(a, krepp, gn(34 if PC else 8), gn(34 if PC else 8), 'pap_creme', None, 0.6, um=False)   # Seidenpapier
for x, y, r, m_ in ((-0.052, 0.030, 0.034, 'k_rot'), (0.046, 0.048, 0.030, 'k_gold'), (0.020, -0.056, 0.032, 'k_eis')): a.dreh(kugel_(r, 14 if PC else 6), m_, None, T(x, y, 0.146), hart=True)
zuckerstange(a, (-0.070, -0.048, 0.166), T(0, 0, 0, 0.5, 1.25, 0.2), 0.85, True); stern(a, T(0.088, -0.022, 0.156, 0.4, -0.9), 0.036, 0.016, 0.009, 'k_gold')
for i in range(4):
    for x, z, r in ((-0.095, 0.055, 0.030), (0.090, 0.110, 0.030)) + (((-0.060, 0.120, 0.014), (0.060, 0.045, 0.014), (-0.125, 0.110, 0.010), (0.122, 0.055, 0.010)) if PC else ()): stern(a, T(0, 0, 0, i * pi / 2) @ T(x, -0.151, z), r, r * 0.4, 0.004, 'k_eis', 6)
a = Bau('WI_Paketdeckel', 16, haengt=1.6); a.quader((0.325, 0.325, 0.060), 'pap_blau', T(0, 0, 0), fase=0.010); band(a, 0.325, 0.325, 0.060, 0.040, 'k_gold'); knoten(a, 0.064, 1.30, 'k_gold')

# ================================================================ Schneekugel: das Schloss in klein. Die Glaskugel (Halbmesser 0,115 um z = 0,165) setzt das Spiel
a = Bau('WI_Schneekugel', 17, dichte=2.0); fein.TOL = 0.00018; a.dreh([(0.0, 0), (0.115, 0.0), (0.120, 0.012), (0.105, 0.026), (0.092, 0.040), (0.098, 0.056), (0.090, 0.068), (0.078, 0.072)], 'eiche', None if PC else 32, eckig=not PC); [a.dreh([(r - 0.004, z - 0.005), (r + 0.003, z), (r - 0.004, z + 0.005)], 'gold', None if PC else 32, eckig=not PC) for r, z in ((0.1185, 0.014), (0.0985, 0.056))]; stern(a, T(0, -0.098, 0.036), 0.017, 0.007, 0.005, 'k_gold', 5, 'gold' if PC else None, 0.0010)
if PC: perlen(a, [(0.0885 * math.cos(tau * i / 44), 0.0885 * math.sin(tau * i / 44), 0.0690) for i in range(44)], 0.0026); [stern(a, T(0.0965 * math.sin(w), -0.0965 * math.cos(w), 0.036, w, -0.2), 0.0085, 0.0036, 0.003, 'gold') for w in (tau * i / 12 for i in range(1, 12))]; [a.dreh([(0.012, 0), (0.011, -0.006), (0.006, -0.009)], 'gold', None, T(0.095 * math.cos(w), 0.095 * math.sin(w), 0.004)) for w in (pi / 4 + pi / 2 * i for i in range(4))]
SH = lambda x, y: 0.112 - 4.6 * (x * x + y * y) + (0.0022 * noise.noise(V((x * 42, y * 42, 0.3))) if PC else 0)   # verschneiter Hügel
flaeche(a, lambda u, v: (lambda r, w: (r * math.cos(w), r * math.sin(w), SH(r * math.cos(w), r * math.sin(w)) if v < 0.98 else 0.066))(0.0875 * min(1, v / 0.97), tau * u), gn(48 if PC else 14), gn(16 if PC else 4), 'schnee', None, 0.5, ringu=True, um=False)
def turm(x, y, r, h, d, z=0.094):
    L = T(x, y, z); a.dreh([(r * 1.08, 0), (r * 1.02, h * 0.10), (r, h * 0.14), (r, h * 0.94), (r * 1.18, h + 0.002), (r * 1.18, h + 0.010), (r, h + 0.010)], 'mauer', None, L); P_ = [(r * 1.36, h + 0.008), (r * 1.02, h + d * 0.24), (r * 0.62, h + d * 0.55), (r * 0.26, h + d * 0.83), (0, h + d)]; a.dreh(P_, 'dach', None, L)
    if PC:
        [a.quader((r * 0.26, r * 0.20, 0.0040), 'mauer', L @ T(0, 0, 0, w) @ T(0, -r * 1.10, h + 0.0095), fase=0.0004) for w in (tau * i / 9 for i in range(9))]; kd(a, [(r * 1.40, h + 0.0085), (r * 1.41, h + 0.0110), (r * 1.10, h + d * 0.24), (r * 0.98, h + d * 0.30), (r * 0.92, h + d * 0.285)], 'schnee', 36, L, 0.5, kante=lambda w: 1 + 0.05 * math.sin(5 * w + x * 300) * 0.6); a.dreh([(r * 0.34, h + d * 0.76), (r * 0.20, h + d * 0.92), (0, h + d + 0.0022)], 'schnee', None, L)
        a.rohr([L @ V((0, 0, h + d - 0.002)), L @ V((0, 0, h + d + 0.011))], 0.0006, 'gold', 4); b = bmesh.new(); X = [b.verts.new(p) for p in ((0.0003, 0, h + d + 0.0105), (0.0090, 0.001, h + d + 0.0085), (0.0003, 0, h + d + 0.0060))]; b.faces.new(X); a.nimm(b, 'k_rot', L, 0.5)
    F_ = ((0, 0.62), (0.9, 0.44), (-0.9, 0.44), (0.45, 0.80)) if PC else ((0, 0.62),)
    for w, k in F_: a.quader((0.0050, 0.003, 0.0085), 'fensterlicht', L @ T(0, 0, 0, w) @ T(0, -r - 0.0002, h * k), fase=0); (a.quader((0.0072, 0.0026, 0.0014), 'schnee', L @ T(0, 0, 0, w) @ T(0, -r - 0.0010, h * k - 0.0012), fase=0.0003), a.dreh([(0.0036, 0), (0.0034, 0.0022), (0, 0.0026)], 'mauer', 10, L @ T(0, 0, 0, w) @ T(0, -r + 0.0010, h * k + 0.0088, 0, pi / 2))) if PC else None
turm(0, 0.006, 0.024, 0.056, 0.052); turm(-0.032, 0.0, 0.012, 0.040, 0.034); turm(0.033, 0.002, 0.013, 0.048, 0.036); turm(0.016, 0.028, 0.010, 0.066, 0.030); turm(-0.018, 0.026, 0.011, 0.056, 0.032); a.quader((0.066, 0.020, 0.030), 'mauer', T(0, 0.0, 0.094), fase=0.001); a.quader((0.012, 0.006, 0.013), 'fensterlicht', T(0, -0.0205, 0.097), fase=0.001); a.dreh([(0.006, -0.003), (0.006, 0.003), (0, 0.003)], 'fensterlicht', None, T(0, -0.0205, 0.110, 0, pi / 2))
if PC:
    [a.quader((0.0046, 0.0050, 0.0046), 'mauer', T(-0.030 + 0.0100 * i, -0.0085, 0.1235), fase=0.0004) for i in range(7)]; a.quader((0.066, 0.0030, 0.0016), 'schnee', T(0, -0.0100, 0.1232), fase=0.0006); a.leiste([(0.0074 * math.cos(w), 0.1100 + 0.0074 * math.sin(w)) for w in (pi * i / 12 for i in range(13))], [(0.0012, -0.0245), (0.0012, -0.0200), (-0.0012, -0.0200), (-0.0012, -0.0245)], 'gold')
    [a.dreh([(0.0024, 0), (0.0022, 0.0012), (0, 0.0014)], 'mauer', 7, T(0.0030 * math.sin(i * 1.7), -0.029 - 0.0062 * i, SH(0, -0.029 - 0.0062 * i) + 0.0002)) for i in range(7)]   # Trittsteine zum Tor
    L = T(-0.017, -0.056, SH(-0.017, -0.056) - 0.0012, 0.35); [a.dreh(kugel_(r, 12), 'schnee', None, L @ T(0, 0, z), hart=True) for r, z in ((0.0078, 0.0068), (0.0057, 0.0178), (0.0041, 0.0262))]; a.rohr([L @ V((0, -0.0036, 0.0264)), L @ V((0, -0.0098, 0.0258))], [0.0011, 0.0002], 'k_gold', 6); [a.dreh(kugel_(0.00062, 5), 'dunkel', 6, L @ T(x, y, z), hart=True) for x, y, z in ((-0.0015, -0.0037, 0.0278), (0.0015, -0.0037, 0.0278), (0, -0.0056, 0.0196), (0, -0.0057, 0.0170))]
    a.dreh([(0.0058, 0.0292), (0.0058, 0.0299), (0.0036, 0.0302), (0.0034, 0.0350), (0, 0.0352)], 'dunkel', None, L); a.rohr([L @ V((0.0046 * math.cos(w), 0.0046 * math.sin(w), 0.0226)) for w in (tau * i / 16 for i in range(17))], 0.0013, 'k_rot', 6, spitz=False); [a.rohr([L @ V((s * 0.0050, 0, 0.0190)), L @ V((s * 0.0105, -0.0010, 0.0225)), L @ V((s * 0.0125, -0.0015, 0.0255))], [0.0007, 0.0006, 0.0003], 'stamm', 4) for s in (-1, 1)]   # Schneemann
    L = T(0.020, -0.050, SH(0.020, -0.050)); a.rohr([L @ V((0, 0, -0.002)), L @ V((0, 0, 0.022))], 0.0008, 'dunkel', 5); a.dreh([(0.0016, 0.0215), (0.0026, 0.0225), (0.0028, 0.0270), (0.0018, 0.0280)], 'flamme', 8, L); a.dreh([(0.0036, 0.0278), (0.0030, 0.0290), (0, 0.0315)], 'schnee', 8, L)   # Laterne
for x, y, s in ((-0.052, -0.022, 1.0), (0.054, -0.018, 0.9), (-0.036, -0.046, 0.7), (0.040, -0.040, 0.8), (0.058, 0.020, 0.8), (-0.054, 0.018, 0.9)) + (((-0.030, 0.052, 1.0), (0.034, 0.050, 0.9), (0.002, 0.060, 1.1), (-0.066, 0.0, 0.7)) if PC else ()):   # Tannen mit Schneehauben
    L = T(x, y, SH(x, y) - 0.003, x * 90); a.dreh([(0.0018 * s, 0), (0.0016 * s, 0.008 * s)], 'stamm', 6, L)
    for k, z in (((1.0, 0.005), (0.84, 0.0115), (0.64, 0.0180), (0.42, 0.0245)) if PC else ((1.0, 0.004), (0.8, 0.013), (0.55, 0.022))):
        kd(a, [(0.0125 * s * k, z * s), (0.0070 * s * k, z * s + 0.0050 * s), (0, z * s + 0.0145 * s)] if PC else [(0.012 * s * k, z * s), (0, z * s + 0.017 * s)], 'tanne_g', 28 if PC else 6, L, None, kante=(lambda w: 1 - 0.16 * abs(math.sin(3.5 * w))) if PC else None)
        if PC: kd(a, [(0.0094 * s * k, z * s + 0.0040 * s), (0.0064 * s * k, z * s + 0.0066 * s), (0, z * s + 0.0154 * s)], 'schnee', 28, L, None, kante=lambda w: 1 - 0.20 * abs(math.sin(3.5 * w + 0.3)))

# ================================================================ Bäumchen im Topf für die Schlafzimmer und Läden: 0,62 m
def baeumchen(name):
    BL = []; AUFBAU.seed(18); a = Bau(name, 18, **({'extras': {'licht': BL}} if name == 'WI_Baeumchen' else {'dichte': 0.5})); a.dreh([(0, 0), (0.070, 0.0), (0.082, 0.010), (0.096, 0.095), (0.102, 0.100), (0.100, 0.118), (0.086, 0.116), (0.0, 0.108)], 'samt'); a.dreh([(0.0900, 0.058), (0.0985, 0.068), (0.0920, 0.078)], 'k_gold'); a.dreh([(0.018, 0.10), (0.010, 0.55)], 'stamm', 6); a.dreh([(0.0, 0.18), (0.055, 0.175), (0.032, 0.36), (0.005, 0.53)], 'innen', 9)
    if PC: perlen(a, [(0.1015 * math.cos(tau * i / 34), 0.1015 * math.sin(tau * i / 34), 0.109) for i in range(34)], 0.0040, 'k_gold'); schleife(a, T(0, -0.100, 0.070), 0.42, 'k_gold')
    SB = []
    for e in range(7):
        f = e / 6; z = 0.255 + 0.275 * f; R = 0.195 * (1 - f) ** 0.9 + 0.035; n = (9 if fein.MOBIL and not NAH else 10) - e; w0 = AUFBAU.random() * tau
        for i in range(n): SB.append(ast(a, w0 + tau * i / n, z, R * AUFBAU.uniform(0.94, 1.06), 'tanne' if (i + e) % 3 else 'tanne_g', 0.12, 0.40 + 0.2 * f, 0.0260, 0.042, 0.028 + 0.14 * R, 5 if e < 3 else 4))
    [(trieb(a, T(0, 0, 0.52, tau * i / 5, 0, -1.0), 0.070, 6, 0.019, 'tanne_g', 0.05, dick=0.0014) if PC else wedel(a, T(0, 0, 0.52, tau * i / 5, 0, -1.0), 0.075, 0.018, 3, 'tanne_g', 0.05)) for i in range(5 if PC else 4)]
    for i, p in enumerate(SB):
        if i % 3 == 0: kugel(a, (p.x, p.y, p.z), 0.0155, K_[i // 3 % 7], (i // 3) % 4)
        elif i % 3 == 1: a.dreh([(0, -0.010), (0.0060, -0.006), (0.008, 0), (0.0060, 0.006), (0, 0.012)], 'flamme', None if PC else 5, T(p.x * 0.95, p.y * 0.95, p.z + 0.012)); BL.append([round(p.x * 0.95, 3), round(p.y * 0.95, 3), round(p.z + 0.012, 3)])
    stern(a, T(0, 0, 0.612), 0.046, 0.019, 0.014, 'sternlicht', 5, 'gold' if PC else None, 0.0014); a.dreh([(0.006, 0.54), (0.005, 0.59)], 'gold', 6)
    return BL
BL = nah_und_fern(baeumchen, 'WI_Baeumchen')

# ================================================================ Mütze: Ursprung in der Mitte des Pelzrands, innen 0,20 weit; Zipfel fällt nach +x
a = Bau('WI_Muetze', 19, haengt=1.2); pelzring(a, T(), 0.192, 0.192, 0.038, 1.35, 0.30, 120, 20)
MW = [V(p) for p in fein._kurve([(0, 0, 0.01), (0.006, 0, 0.15), (0.050, 0, 0.27), (0.145, 0.0, 0.325), (0.245, 0, 0.270), (0.290, 0, 0.165)], 12)]
def filz(u, v):   # Filz mit Falten an der Innenseite des Knicks
    x = v * (len(MW) - 1); i = min(len(MW) - 2, int(x)); c = MW[i].lerp(MW[i + 1], x - i); d = (MW[min(len(MW) - 1, i + 2)] - MW[max(0, i - 1)]).normalized(); n_ = V((0, 1, 0)).cross(d).normalized(); w = tau * u; r = float(np.interp(v, [0, 0.2, 0.4, 0.6, 0.8, 1.0], [0.195, 0.180, 0.140, 0.095, 0.060, 0.032])); inn = max(0, math.cos(w)) ** 2; r *= 1 + (0.055 * math.sin(v * 44) * inn * math.exp(-((v - 0.50) / 0.20) ** 2) + 0.020 * math.sin(3 * w + 9 * v) if PC else 0); return tuple(c + n_ * math.cos(w) * r + V((0, math.sin(w) * r, 0)))
flaeche(a, filz, gn(56 if PC else 14), gn(52 if PC else 12), 'muetze', None, 0.5, ringu=True); pelzball(a, T(0.298, 0, 0.125), 0.064)
if PC: [stern(a, (lambda p, q_, o: ausrichten(p + (p - o).normalized() * 0.002, q_ - p, p - o))(V(filz(u, v)), V(filz(u, v + 0.03)), MW[int(v * (len(MW) - 1))]) @ T(0, 0, 0), 0.024, 0.010, 0.006, 'k_gold') for u, v in ((0.70, 0.20), (0.82, 0.32), (0.62, 0.34), (0.75, 0.46), (0.30, 0.22), (0.20, 0.34), (0.38, 0.36))]
print('Lichter: Baum', len(LICHT), 'Girlande', len(GL), 'Baeumchen', len(BL))
if __name__ == '__main__': fertig('WI', 'wi', 4096 if PC else 2048)
