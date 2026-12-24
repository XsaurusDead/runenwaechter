# Bausatz „Sammlung“ (SD_…): Drachenskelett und Ausstellungsstücke fürs Museum, persönliche Dinge für die vier Schlafzimmer.
# Schauseite nach -y, Ursprung unten in der Mitte (Hängendes: am Haken oder in der Körpermitte); _T färbt das Spiel ein. Rundes entsteht aus Knete (tools/bilder/welt.py).
from stoffe import *
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bilder')); import welt as W
for f in (eiche, eiche_q, schnitz, gold, eisen, stein, samt, stofft, papier, lampe, deckenstern, dunkel): f()
stoff('knochen', [(0, '8a7450'), (0.35, 'b8a078'), (0.7, 'd8c69c'), (1, 'f0e4c4')], 1.6, stueck=0.18, koerner=0.5, kante=('fff6dc', 0.55), kantenweite=0.02, fuge=('2c1c0c', 0.9), fugenweite=0.5, relief=0.8, tiefe=0.02, ader=('6a5230', 0.03, 0.4, 1.2))
stoff('horn', [(0, '2c2018'), (0.5, '5a4632'), (1, '94785a')], 2.2, stueck=0.1, kante=('d8bc94', 0.5), kantenweite=0.015, fuge=('0c0806', 0.8), relief=0.9, tiefe=0.015)
stoff('seele', [(0, '48f0ff'), (1, 'd0ffff')], 2.0, glut=('30d8ff', 'b8ffff'), fuge=('08303a', 0.3))
stoff('leder', [(0, '3a1c10'), (0.5, '6a3820'), (1, '92583a')], 3.0, stueck=0.2, kante=('e0b080', 0.5), fuge=('140804', 0.8), relief=0.6, tiefe=0.01)
PL = dict(stueck=0.05, koerner=0.9, kante=('ffffff', 0.16), kantenweite=0.03, fuge=('140c08', 0.75), fugenweite=0.5, relief=1.0, tiefe=0.012)   # Plüsch
for nm, a_, b_, c_ in (('pl_rot', '8a2018', 'c23c28', 'ea6a4a'), ('pl_creme', 'c8ac80', 'ecd8b0', 'fff4dc'), ('pl_fuchs', 'b04a14', 'e0742a', 'ffa050'), ('pl_weiss', 'c8c4c8', 'eae6ea', 'ffffff'), ('pl_grau', '746c86', '9c94ae', 'c4bcd4'), ('pl_blau', '26407e', '3f64b4', '6a90e0'), ('pl_gold', 'b07c20', 'e0a83a', 'ffd878'), ('pl_rosa', 'c06a80', 'e898ac', 'ffc4d0'), ('pl_braun', '3e2416', '64402a', '8a6040')): stoff(nm, [(0, a_), (0.5, b_), (1, c_)], 9.0, **PL)
stoff('knopf', [(0, '08080c'), (1, '20202a')], 4.0, stueck=0, kante=('b8c0d8', 0.8), kantenweite=0.004, fuge=('000000', 0.3), relief=0.05, tiefe=0.002, glanz=('ffffff', 0.7, '101018'))
stoff('glanzpunkt', [(0, 'ffffff'), (1, 'ffffff')], 1.0, stueck=0, kante=('ffffff', 0), fuge=('ffffff', 0.0), relief=0, tiefe=0, glut=('606060', '808080'))
stoff('pilz', [(0, '9a1c14'), (0.5, 'd0382a'), (1, 'f4684c')], 3.0, stueck=0.12, kante=('ffb090', 0.4), fuge=('300804', 0.7), relief=0.3, tiefe=0.008, glut=('501008', '802418'))
stoff('pilzweiss', [(0, 'ffe6b0'), (1, 'fff8e0')], 3.0, stueck=0.05, kante=('ffffff', 0.4), fuge=('6a4a28', 0.6), relief=0.2, tiefe=0.006, glut=('b07830', 'e0b060'))
stoff('mondlicht', [(0, 'f0dca0'), (0.5, 'fff0c4'), (1, 'fffbe8')], 3.0, koerner=0.6, stueck=0.05, kante=('ffffff', 0.3), fuge=('8a6a30', 0.5), relief=0.6, tiefe=0.012, glut=('c89840', 'ffe4a0'))
stoff('sternlicht', [(0, 'ffd45a'), (1, 'fff2b0')], 3.0, stueck=0.1, kante=('ffffff', 0.6), kantenweite=0.01, fuge=('6a4210', 0.5), relief=0.2, tiefe=0.004, glut=('d08a18', 'ffd870'))
stoff('eis', [(0, '4aa8e0'), (0.5, '9ae0ff'), (1, 'eafcff')], 2.4, stueck=0.4, kante=('ffffff', 0.9), kantenweite=0.012, fuge=('0a3a6a', 0.6), relief=0.3, tiefe=0.008, glut=('0c3a5c', '2a6a90'))
stoff('amethyst', [(0, '4a1a90'), (0.5, '8a48e0'), (1, 'dcb8ff')], 2.4, stueck=0.5, kante=('ffffff', 0.8), kantenweite=0.012, fuge=('180430', 0.6), relief=0.3, tiefe=0.008, glut=('2a0c58', '5a28a0'))
stoff('bernstein', [(0, 'a84a08'), (0.5, 'e88a1c'), (1, 'ffd070')], 2.0, stueck=0.2, kante=('fff0b0', 0.7), kantenweite=0.02, fuge=('3a1402', 0.6), relief=0.3, tiefe=0.01, glut=('4a1c04', '8a4a10'))
stoff('glutfeder', [(0, 'd83a08'), (0.5, 'ff8a1c'), (1, 'ffe070')], 5.0, streck=(3, 1, 1), stueck=0.35, kante=('fff4c0', 0.6), kantenweite=0.008, fuge=('4a0c02', 0.6), relief=0.6, tiefe=0.006, glut=('a02c04', 'f0901c'))
stoff('kaefer', [(0, '7a420a'), (0.5, 'c47c14'), (1, 'eeb034')], 2.4, stueck=0.15, kante=('ffe08a', 0.7), kantenweite=0.01, fuge=('2a1204', 0.8), relief=0.4, tiefe=0.008)
stoff('kohle', [(0, '14100e'), (0.6, '2c211c'), (1, '6a3018')], 5.0, stueck=0.5, kante=('ff8a30', 0.5), kantenweite=0.012, fuge=('ff5a10', 0.5), relief=0.9, tiefe=0.012, glut=('3a0a02', 'ff7a1c'))
stoff('fossil', [(0, '6a5c48'), (0.5, '9a8a6e'), (1, 'c8b894')], 2.0, stueck=0.1, koerner=0.6, kante=('f0e4c8', 0.5), fuge=('241a10', 0.85), relief=0.9, tiefe=0.02)
stoff('schuppe', [(0, 'a8a29a'), (0.5, 'd0cac2'), (1, 'f8f4ee')], 2.4, stueck=0.4, kante=('ffffff', 0.7), kantenweite=0.008, fuge=('201814', 0.9), fugenweite=0.4, relief=0.6, tiefe=0.01)
for i, (a_, b_) in enumerate((('5c1a1a', '9a3a30'), ('26375e', '46629a'), ('2f5230', '558a58'), ('4a3260', '7a5a9a'), ('8a6a3a', 'c09a58'), ('20242e', '444c60'))): stoff(f'buch{i}', [(0, a_), (1, b_)], 4.0, stueck=0.15, kante=('f0d8a0', 0.45), kantenweite=0.006, fuge=('080404', 0.7), relief=0.5, tiefe=0.006)
SCHARF.update(knopf=0.6, glanzpunkt=0.2, sternlicht=0.8)
q = lambda a, x0, x1, y0, y1, z0, z1, mat='eiche', fase=0.012, **k: a.quader((abs(x1 - x0), abs(y1 - y0), z1 - z0), mat, T((x0 + x1) / 2, (y0 + y1) / 2, z0), fase=fase, **k)
PAL = {}
def farbton(mat): return PAL.setdefault(mat, '#%02x%02x%02x' % (40 + 23 * (len(PAL) % 9), 30 + 61 * (len(PAL) % 4), 20 + 37 * (len(PAL) % 7)))   # Kennfarbe je Stoff, damit Knete ihre Teile wiederfindet
class Ton(W.Knete):   # Knete, deren „Farbe“ ein Stoffname ist
    def ei(s, c, r, mat, **k): return super().ei(c, r, farbton(mat), **k)
    def kap(s, a, b, ra, rb, mat, **k): return super().kap(a, b, ra, rb, farbton(mat), **k)
    def kette_(s, pts, rad, mat, **k): [s.kap(pts[i], pts[i + 1], rad[i], rad[i + 1], mat if isinstance(mat, str) else mat[i], **k) for i in range(len(pts) - 1)]; return s
def forme(a, K, ziel=1200, fein=0.008, lage=None, zu=None):   # Knete vernetzen; Dreiecke an den Farbgrenzen teilen, damit die Grenze glatt verläuft
    n = K.netz(fein=fein, ziel=ziel); F_ = np.array([e[4] for e in K.L if not e[6]]); L = [m for m in PAL if (np.abs(F_ - W.lin(PAL[m])).sum(1) < 1e-6).any()]; FK = np.array([W.lin(PAL[m]) for m in L]); art = lambda P: np.linalg.norm(K._w(P, True)[1][:, None] - FK[None], axis=-1).argmin(1)
    P, F = n.P, n.F; w = art(P); E_ = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); E_ = E_[w[E_[:, 0]] != w[E_[:, 1]]]; z = a.r.random() if zu is None else zu; mitte = {}
    if len(E_):
        A, B = P[E_[:, 0]].copy(), P[E_[:, 1]].copy()
        for _ in range(7): X = (A + B) / 2; g = art(X) == w[E_[:, 0]]; A = np.where(g[:, None], X, A); B = np.where(g[:, None], B, X)
        X = (A + B) / 2; X = P[E_[:, 0]] + (X - P[E_[:, 0]]) * 1.0; mitte = {(int(i), int(j)): len(P) + k for k, (i, j) in enumerate(E_)}; P = np.concatenate([P, X])
    G = [[] for _ in L]; mt = lambda i, j: mitte[(min(i, j), max(i, j))]
    for f in F.tolist():
        q_ = [int(w[i]) for i in f]
        if q_[0] == q_[1] == q_[2]: G[q_[0]].append(f); continue
        if len(set(q_)) == 3: P = np.concatenate([P, P[f].mean(0)[None]]); c = len(P) - 1; [G[q_[k]].extend([[f[k], mt(f[k], f[(k + 1) % 3]), c], [f[k], c, mt(f[k], f[k - 1])]]) for k in range(3)]; continue
        k = next(k for k in range(3) if q_[(k + 1) % 3] == q_[(k + 2) % 3]); i, j, l_ = f[k], f[(k + 1) % 3], f[(k + 2) % 3]; u, v = mt(i, j), mt(i, l_); G[q_[k]].append([i, u, v]); G[q_[(k + 1) % 3]] += [[u, j, l_], [u, l_, v]]
    for i, fl in enumerate(G):
        if not fl: continue
        ecken = sorted({e for f in fl for e in f}); neu = {e: j for j, e in enumerate(ecken)}; b = bmesh.new(); X = [b.verts.new(tuple(P[e])) for e in ecken]
        for f in fl:
            try: b.faces.new([X[neu[e]] for e in f])
            except ValueError: pass
        a.nimm(b, L[i], lage, z)
def bein(a, p, e, r, mat='knochen', n=7, k0=1.55, k1=1.45, mitte=0.62, bogen=(0, 0, 0)):   # Röhrenknochen mit Gelenkköpfen
    p, e, o = V(p), V(e), V(bogen); P = [p.lerp(e, t) + o * math.sin(pi * t) for t in (0, 0.05, 0.14, 0.3, 0.5, 0.7, 0.86, 0.95, 1)]; a.rohr(P, [r * k0 * 0.75, r * k0, r * 0.95, r * mitte * 1.05, r * mitte, r * mitte * 1.05, r * 0.92, r * k1, r * k1 * 0.75], mat, n)
def ausrichten(p, t, oben=(0, 0, 1)):   # Lage: örtliches z entlang t, örtliches x nach rechts, örtliches y nach unten
    z = V(t).normalized(); x = V(oben).cross(z); x = x.normalized() if x.length > 1e-4 else V((1, 0, 0)); y = z.cross(x); m = M.Identity(4); [m.__setitem__(i, (x[i], y[i], z[i], V(p)[i])) for i in range(3)]; return m
# ================================================================ Museum: Drachenskelett (Ursprung in der Körpermitte, hängt 4,7 m über dem Boden)
a = Bau('SD_Skelett', 3, haengt=4.7, dichte=0.42)
WS = kurve([(1.05, 3.95, -0.42), (0.55, 3.45, -0.34), (-0.10, 2.85, -0.20), (-0.36, 2.20, -0.06), (-0.12, 1.50, 0.06), (0, 0.85, 0.14), (0, 0.25, 0.20), (0, -0.40, 0.17), (0, -0.95, 0.18), (0.05, -1.45, 0.36), (0.07, -1.92, 0.62), (0.03, -2.35, 0.74), (0, -2.70, 0.66)], 24); LW = [0.0]
for p_, q_ in zip(WS, WS[1:]): LW.append(LW[-1] + (V(q_) - V(p_)).length)
def ws(l):
    i = max(0, min(len(LW) - 2, next((j for j, x in enumerate(LW) if x > l), len(LW)) - 1)); t = (l - LW[i]) / max(1e-6, LW[i + 1] - LW[i]); return V(WS[i]).lerp(V(WS[i + 1]), t), (V(WS[i + 1]) - V(WS[i])).normalized()
def dick(p): return float(np.interp(p.y, [-2.7, -1.2, -0.4, 0.9, 1.8, 3.0, 3.95], [0.052, 0.066, 0.092, 0.088, 0.060, 0.034, 0.014]))
l, WIRBEL = 0.02, []
while l < LW[-1] - 0.02:
    p, t = ws(l); r = dick(p); lg = r * 1.75 + 0.012; p, t = ws(min(LW[-1] - 1e-3, l + lg / 2)); L = ausrichten(p, t); WIRBEL.append((p, t, r, L)); fein = r > 0.03
    a.dreh([(0, -lg * 0.46), (r * 0.80, -lg * 0.46), (r, -lg * 0.36), (r * 0.66, 0), (r, lg * 0.36), (r * 0.80, lg * 0.46), (0, lg * 0.46)] if fein else [(0, -lg * 0.46), (r, -lg * 0.36), (r * 0.7, 0), (r, lg * 0.40), (0, lg * 0.46)], 'knochen', 8 if fein else 5, L)
    h = r * (2.7 if -0.6 < p.y < 1.2 else 1.9 if p.y < 1.2 else 1.7); a.quader((r * 0.34, r * 0.95, h), 'knochen', L @ T(0, 0, -r * 0.1, 0, pi / 2) @ T(0, 0, 0, 0, 0.42), fase=r * 0.12, keil=(0.5, 0.55))   # Dornfortsatz, nach hinten geneigt
    if fein: [a.rohr([L @ V((sx * r * 0.7, 0, 0)), L @ V((sx * r * 1.6, r * 0.05, -r * 0.35)), L @ V((sx * r * 2.1, r * 0.35, -r * 0.8))], [r * 0.30, r * 0.22, r * 0.12], 'knochen', 5) for sx in (-1, 1)]
    l += lg
for i, (p, t, r, L) in enumerate(w for w in WIRBEL if -0.72 < w[0].y < 0.92):   # Rippen
    u = (p.y + 0.72) / 1.64; b_, h_ = 0.20 + 0.26 * math.sin(pi * min(1, u * 0.72 + 0.20)), 0.30 + 0.36 * math.sin(pi * min(1, u * 0.74 + 0.22)); hi = 0.10 + 0.22 * u; offen = 0.0 if u < 0.62 else (u - 0.62) * 0.9
    for sx in (-1, 1): a.rohr(kurve([(p.x + sx * r * 0.7, p.y, p.z + 0.01), (p.x + sx * b_ * 0.62, p.y + hi * 0.10, p.z + 0.035), (p.x + sx * b_, p.y + hi * 0.45, p.z - h_ * 0.34), (p.x + sx * b_ * 0.86, p.y + hi * 0.82, p.z - h_ * 0.76), (p.x + sx * (b_ * 0.34 + offen * 0.5), p.y + hi, p.z - h_ * (1.0 - offen))], 3), [0.026, 0.024, 0.021, 0.018, 0.013], 'knochen', 6, flach=0.62)
a.rohr(kurve([(0, -0.86, -0.16), (0, -0.55, -0.36), (0, -0.10, -0.49), (0, 0.40, -0.46)], 4), [0.03, 0.055, 0.05, 0.02], 'knochen', 7, flach=1.4)   # Brustbein
for sx in (-1, 1):
    a.leiste([(0, 0), (0.05, 0.16), (0.02, 0.40), (-0.05, 0.62)], [(0.055, -0.012), (0.055, 0.012), (-0.055, 0.018), (-0.055, -0.018)], 'knochen', lage=T(sx * 0.17, -0.58, 0.02, sx * 1.35, 0.0) @ T(0, 0, 0, 0, -0.95))   # Schulterblatt
    a.leiste([(0, 0), (0.07, 0.14), (0.05, 0.36)], [(0.07, -0.016), (0.07, 0.016), (-0.07, 0.02), (-0.07, -0.02)], 'knochen', lage=T(sx * 0.15, 0.66, 0.10, sx * 1.4) @ T(0, 0, 0, 0, -1.25)); bein(a, (sx * 0.11, 0.98, 0.06), (sx * 0.09, 1.34, -0.22), 0.034)   # Becken
    bein(a, (sx * 0.20, 0.86, 0.02), (sx * 0.42, 1.34, -0.34), 0.058, bogen=(sx * 0.03, 0, 0.03)); bein(a, (sx * 0.42, 1.36, -0.36), (sx * 0.30, 1.98, -0.26), 0.045); bein(a, (sx * 0.47, 1.36, -0.34), (sx * 0.35, 1.96, -0.23), 0.020); bein(a, (sx * 0.31, 2.00, -0.27), (sx * 0.34, 2.30, -0.42), 0.038)   # Hinterbein, im Flug nach hinten gestreckt
    for k in (-1, 0, 1): e = V((sx * 0.35 + k * 0.10, 2.52, -0.50 - 0.02 * abs(k))); bein(a, (sx * 0.34 + k * 0.03, 2.31, -0.42), e, 0.021); a.rohr(kurve([e, e + V((k * 0.02, 0.08, 0.0)), e + V((k * 0.03, 0.13, -0.07))], 3), [0.022, 0.016, 0.003], 'horn', 5)
    bein(a, (sx * 0.20, -0.62, -0.10), (sx * 0.38, -0.30, -0.42), 0.046); bein(a, (sx * 0.38, -0.31, -0.43), (sx * 0.30, -0.78, -0.58), 0.036); bein(a, (sx * 0.415, -0.33, -0.41), (sx * 0.335, -0.78, -0.555), 0.017)   # Vorderbein, angezogen
    for k in (-1, 0, 1): e = V((sx * 0.29 + k * 0.085, -0.98, -0.70 - 0.01 * abs(k))); bein(a, (sx * 0.30 + k * 0.025, -0.80, -0.585), e, 0.018); a.rohr(kurve([e, e + V((k * 0.012, -0.05, -0.03)), e + V((k * 0.018, -0.06, -0.10))], 3), [0.019, 0.014, 0.003], 'horn', 5)
    # Flügel: Oberarm, Elle und Speiche, vier Finger, Daumenkralle
    s0, e0, h0 = V((sx * 0.24, -0.50, 0.24)), V((sx * 0.98, -0.02, 0.62)), V((sx * 1.86, -0.62, 0.86)); bein(a, s0, e0, 0.060, bogen=(0, 0, 0.04)); bein(a, e0, h0, 0.044, bogen=(0, 0.04, 0.03)); bein(a, e0 + V((sx * 0.02, 0.06, -0.02)), h0 + V((-sx * 0.02, 0.06, -0.03)), 0.024, bogen=(0, 0.08, 0.0))
    for (x, y, z), rr in (((3.42, 0.10, 0.60), 0.032), ((3.34, 1.12, 0.36), 0.030), ((2.62, 1.92, 0.10), 0.028), ((1.62, 2.06, -0.06), 0.026)):
        e = V((sx * x, y, z)); d = e - h0; o = V((sx * 0.10, -0.16, 0.10)) * (0.5 + 0.5 * rr / 0.032); S_ = [h0 + d * t_ + o * math.sin(pi * t_ ** 0.8) for t_ in (0, 0.40, 0.74, 1.0)]; [bein(a, S_[j], S_[j + 1], rr * (1 - 0.24 * j), k0=1.5, k1=1.35) for j in range(3)]; a.rohr([S_[3], S_[3] + d.normalized() * 0.10], [rr * 0.55, 0.003], 'horn', 5)
    a.rohr(kurve([h0, h0 + V((sx * 0.02, -0.12, 0.05)), h0 + V((sx * 0.03, -0.20, -0.02)), h0 + V((sx * 0.02, -0.20, -0.11))], 3), [0.036, 0.030, 0.020, 0.003], 'horn', 6)
sp = V(WS[0]); [a.quader((0.012, 0.15, 0.16), 'horn', ausrichten(sp, (0.9, 0.42, -0.1)) @ T(0, 0, -0.12, 0, 0, 0), fase=0.004, keil=(0.6, 0.1))]   # Schwanzspitze
a = Bau('SD_Ketten', 4, haengt=4.7, dichte=0.35)
for y, x in ((-0.35, 0.0), (0.85, 0.0), (-1.85, 0.07), (2.2, -0.36)):   # Schellen und Ketten zur Decke (1,55 m über der Körpermitte)
    p, t = min(((V(w[0]), w[1]) for w in WIRBEL), key=lambda w: abs(w[0].y - y)); r = dick(p); L = ausrichten(p, t); a.dreh([(r * 1.25, -0.018), (r * 1.42, -0.010), (r * 1.42, 0.010), (r * 1.25, 0.018)], 'eisen', 12, L); z0 = p.z + r * 1.3; n = max(3, round((1.56 - z0) / 0.062))
    for i in range(n): z = z0 + (1.56 - z0) * (i + 0.5) / n; a.rohr([(p.x + (0.013 * math.cos(w) if i % 2 else 0), p.y + (0 if i % 2 else 0.013 * math.cos(w)), z + 0.036 * math.sin(w)) for w in (tau * j / 6 for j in range(7))], 0.005, 'eisen', 4, spitz=False)
    a.dreh([(0.0, 1.50), (0.02, 1.52), (0.07, 1.55), (0.07, 1.58)], 'eisen', 10, T(p.x, p.y, 0))
a = Bau('SD_Schaedel', 5, haengt=5.35, dichte=0.8); K = Ton(0.05); kn = 'knochen'   # Ursprung am Halsansatz
K.ei((0, -0.13, 0.02), (0.150, 0.18, 0.115), kn); K.ei((0, -0.33, 0.01), (0.135, 0.20, 0.095), kn)
for s in (-1, 1): K.kap((s * 0.055, -0.34, -0.01), (s * 0.030, -0.80, -0.085), 0.085, 0.052, kn); K.kap((s * 0.095, -0.44, 0.045), (s * 0.150, -0.10, 0.105), 0.026, 0.042, kn, k=0.03); K.kap((s * 0.105, -0.52, -0.075), (s * 0.175, -0.06, -0.075), 0.026, 0.038, kn, k=0.03); K.kap((s * 0.175, -0.06, -0.075), (s * 0.13, 0.02, 0.05), 0.034, 0.04, kn, k=0.03)
K.ei((0, -0.80, -0.055), (0.075, 0.085, 0.048), kn); K.kap((0, -0.30, 0.095), (0, -0.72, -0.01), 0.018, 0.016, kn, k=0.04)
for s in (-1, 1): K.ei((s * 0.150, -0.285, 0.020), (0.082, 0.088, 0.056), kn, k=0.018, weg=True); K.ei((s * 0.050, -0.868, -0.045), (0.022, 0.030, 0.018), kn, k=0.012, weg=True); K.ei((s * 0.125, -0.53, -0.030), (0.040, 0.085, 0.024), kn, k=0.015, weg=True); K.ei((s * 0.175, -0.08, 0.02), (0.055, 0.052, 0.035), kn, k=0.015, weg=True)
K.ei((0, -0.44, -0.185), (0.075, 0.36, 0.085), kn, k=0.03, weg=True); forme(a, K, 3000, 0.010)
for s in (-1, 1):
    a.rohr(kurve([(s * 0.095, -0.03, 0.09), (s * 0.150, 0.09, 0.17), (s * 0.215, 0.27, 0.235), (s * 0.225, 0.47, 0.235), (s * 0.19, 0.62, 0.30)], 5), [0.047, 0.044, 0.034, 0.022, 0.004], 'horn', 9, riefen=0.05, dreh=0.25); a.rohr(kurve([(s * 0.165, -0.03, -0.03), (s * 0.225, 0.08, -0.03), (s * 0.255, 0.20, 0.01)], 4), [0.028, 0.020, 0.003], 'horn', 7); a.rohr(kurve([(s * 0.135, -0.20, 0.10), (s * 0.165, -0.12, 0.155), (s * 0.17, -0.02, 0.185)], 3), [0.022, 0.015, 0.003], 'horn', 6)
    for i in range(11): y = -0.24 - 0.056 * i; x = float(np.interp(-y, [0.24, 0.5, 0.82], [0.135, 0.098, 0.062])); h = 0.052 if i % 3 else 0.075; h = 0.105 if i == 9 else h; z = float(np.interp(-y, [0.24, 0.5, 0.82], [-0.075, -0.088, -0.118])); a.rohr([(s * x, y, z + 0.02), (s * x, y - 0.004, z - h * 0.55), (s * x * 0.95, y + 0.010, z - h)], [0.0135, 0.010, 0.002], 'pl_creme' if 0 else 'knochen', 5)
    a.dreh([(0, -0.032), (0.024, -0.021), (0.033, 0), (0.024, 0.021), (0, 0.032)], 'seele', 8, T(s * 0.105, -0.285, 0.024))
a = Bau('SD_Kiefer', 6, haengt=5.25, dichte=0.8); K = Ton(0.04)   # Unterkiefer, Ursprung im Gelenk (im Schädel bei 0, -0.05, -0.10)
for s in (-1, 1): K.kap((s * 0.155, 0, 0.0), (s * 0.115, -0.30, -0.050), 0.040, 0.034, kn); K.kap((s * 0.115, -0.30, -0.050), (s * 0.035, -0.74, -0.055), 0.034, 0.030, kn); K.kap((s * 0.155, 0.0, 0.0), (s * 0.150, -0.09, 0.055), 0.024, 0.016, kn)
K.ei((0, -0.75, -0.055), (0.058, 0.055, 0.030), kn); forme(a, K, 1300, 0.010)
for s in (-1, 1):
    for i in range(9): y = -0.24 - 0.062 * i; x = float(np.interp(-y, [0.24, 0.5, 0.78], [0.118, 0.082, 0.042])); h = 0.045 if i % 3 else 0.062; h = 0.088 if i == 8 else h; a.rohr([(s * x, y, -0.03), (s * x, y + 0.004, h * 0.5 - 0.01), (s * x * 0.96, y + 0.012, h)], [0.012, 0.009, 0.002], 'knochen', 5)
# ================================================================ Museum: Rundbank, Säulen und Ausstellungsstücke
a = Bau('SD_Rundbank', 7); a.dreh([(1.02, 0), (1.02, 0.05), (0.97, 0.07), (0.95, 0.30), (0.99, 0.33), (0.99, 0.385), (0.90, 0.385)], 'eiche', 28); a.dreh([(0.962, 0.10), (0.978, 0.12), (0.962, 0.14)], 'gold', 28); a.dreh([(0.40, 0.36), (0.97, 0.36), (1.00, 0.40), (0.985, 0.455), (0.92, 0.475), (0.40, 0.468)], 'samt', 28)
for i in range(14): w = tau * i / 14; a.dreh([(0.018, 0), (0.013, 0.007), (0, 0.009)], 'gold', 6, T(0.70 * math.cos(w), 0.70 * math.sin(w), 0.474))
a.dreh([(0.42, 0.36), (0.42, 0.56), (0.36, 0.80), (0.33, 0.955)], 'samt', 20); a.dreh([(0.35, 1.03), (0.335, 1.05), (0.31, 1.045), (0.27, 0.985), (0.16, 0.955), (0, 0.945)], 'eisen', 20); [a.fels((0.11, 0.10, 0.085), 'kohle', T(r_ * math.cos(i * 2.4), r_ * math.sin(i * 2.4), 0.975 - 0.012 * (r_ > 0.12), i * 1.7), 1, 0.25, i) for i, r_ in enumerate((0, 0.09, 0.10, 0.10, 0.17, 0.18, 0.18, 0.19, 0.18, 0.19, 0.18))]; a.dreh([(0.365, 0.95), (0.40, 0.985), (0.385, 1.04), (0.33, 1.06)], 'gold', 20)   # Rückenlehne mit Goldkranz, darin die Feuerschale
for i in range(8): w = tau * i / 8; a.rohr([(0.425 * math.cos(w), 0.425 * math.sin(w), 0.50), (0.372 * math.cos(w), 0.372 * math.sin(w), 0.80), (0.345 * math.cos(w), 0.345 * math.sin(w), 0.94)], 0.008, 'gold', 5)
a = Bau('SD_Saeule', 8); a.quader((0.50, 0.50, 0.09), 'stein', T(0, 0, 0), fase=0.02); a.dreh([(0.21, 0.09), (0.22, 0.12), (0.18, 0.16), (0.155, 0.19), (0.145, 0.50), (0.15, 0.78), (0.19, 0.84), (0.22, 0.86)], 'stein', 16, kante=lambda i: 1.0 if i % 2 else 0.93); [a.dreh([(r, z), (r + 0.018, z + 0.014), (r, z + 0.028)], 'gold', 16) for r, z in ((0.150, 0.20), (0.150, 0.775))]; a.quader((0.47, 0.47, 0.07), 'stein', T(0, 0, 0.86), fase=0.018); a.quader((0.36, 0.36, 0.085), 'samt', T(0, 0, 0.925), fase=0.04, seg=2)
for sx in (-1, 1):
    for sy in (-1, 1): a.dreh([(0.0, 0.0), (0.017, 0.012), (0.012, 0.03), (0.02, 0.05), (0, 0.065)], 'gold', 6, T(sx * 0.185, sy * 0.185, 0.935, 0, 0.0, 0))
q(a, -0.11, 0.11, -0.250, -0.232, 0.875, 0.915, 'gold', 0.004)
def eiform(u): return 0.128 * math.sin(pi * u) ** 0.86 * (1.0 - 0.20 * (u - 0.42)), 0.36 * u   # Umriss des Eis: Halbmesser, Höhe
a = Bau('SD_Drachenei_T', 9, haengt=1.0, dichte=1.3); a.dreh([eiform(i / 12) if 0 < i < 12 else (0, 0.36 * i / 12) for i in range(13)], 'schuppe', 18)
for j in range(12):
    u = 0.10 + 0.80 * j / 11; r, z = eiform(u); n = max(5, round(tau * r / 0.062)); r2, z2 = eiform(min(0.985, u + 0.02)); st = math.atan2(r - r2, z2 - z)
    for i in range(n): w = tau * (i + (j % 2) * 0.5) / n; g = 0.034 if r > 0.05 else 0.026; b = bmesh.new(); X = [b.verts.new(c) for c in ((0, -0.004, 0.62 * g), (0.9 * g, -0.003, 0.1 * g), (0, -0.013, -1.05 * g), (-0.9 * g, -0.003, 0.1 * g), (0, -0.0165, -0.10 * g))]; [b.faces.new((X[4], X[d], X[c])) for c, d in ((0, 1), (1, 2), (2, 3), (3, 0))]; a.nimm(b, 'schuppe', T(0, 0, z, w + pi / 2) @ T(0, -r, 0, 0, -st), glatt=False)
a = Bau('SD_Ammonit', 10, haengt=1.0); a.quader((0.26, 0.10, 0.03), 'dunkel', T(0, 0, 0), fase=0.01); a.rohr([(0, 0.0, 0.02), (0, 0.02, 0.06)], 0.01, 'eisen', 6); N_ = 104; SP = []   # Versteinerung aus dem Grasland
for i in range(N_): t_ = i / (N_ - 1); w = 2.9 * tau * t_; r = 0.016 + 0.125 * t_ ** 1.35; SP.append(((r * math.cos(w - 1.1), 0, 0.20 + r * math.sin(w - 1.1)), 0.008 + 0.047 * t_ ** 1.3))
a.rohr([p for p, _ in SP], [r * (1.0 if i % 3 else 1.13) for i, (_, r) in enumerate(SP)], 'fossil', 11, flach=0.8)
a = Bau('SD_Eisblume', 11, haengt=1.0)   # Blüte aus Eis
for k, (n, l_, w_, st) in enumerate(((7, 0.17, 0.052, 0.42), (6, 0.15, 0.046, 0.85), (5, 0.115, 0.036, 1.22))):
    for i in range(n): L = T(0, 0, 0.15, tau * (i + 0.5 * k) / n + 0.2 * k) @ T(0, -0.012, 0, 0, pi / 2 - st); b = bmesh.new(); X = [b.verts.new(c) for c in ((0, 0, 0), (w_, 0.012, l_ * 0.55), (0, 0.034, l_), (-w_, 0.012, l_ * 0.55), (0, -0.016, l_ * 0.5), (0, 0.022, l_ * 0.5))]; [b.faces.new(f) for f in ((X[0], X[1], X[4]), (X[1], X[2], X[4]), (X[2], X[3], X[4]), (X[3], X[0], X[4]), (X[1], X[0], X[5]), (X[2], X[1], X[5]), (X[3], X[2], X[5]), (X[0], X[3], X[5]))]; a.nimm(b, 'eis', L, glatt=False)
a.dreh([(0, 0.13), (0.022, 0.15), (0.026, 0.175), (0, 0.20)], 'sternlicht', 8); [a.kristall(0.020 + 0.010 * (i % 2), 0.09 + 0.05 * (i % 3), 'eis', T(0.055 * math.cos(tau * i / 7), 0.055 * math.sin(tau * i / 7), 0.0, 0, 0.35 * math.sin(tau * i / 7) * -1, 0.35 * math.cos(tau * i / 7)), 6) for i in range(7)]; a.rohr([(0, 0, 0), (0.008, 0, 0.08), (0, 0, 0.15)], 0.012, 'eis', 6)
a = Bau('SD_Druse', 12, haengt=1.0); a.fels((0.36, 0.26, 0.20), 'fossil', T(0, 0.01, 0.0), 2, 0.2, 5); r_ = random.Random(4)   # Amethystdruse
for i in range(26): w = r_.random() * tau; s_ = r_.random() ** 0.6; a.kristall(0.012 + 0.014 * r_.random(), 0.07 + 0.12 * (1 - s_) + 0.04 * r_.random(), 'amethyst', T(0.12 * s_ * math.cos(w), 0.075 * s_ * math.sin(w), 0.12 - 0.05 * s_, 0, -0.7 * s_ * math.sin(w), 0.7 * s_ * math.cos(w)), 6, spitze=0.4)
a = Bau('SD_Goldkaefer', 13, haengt=1.0); L0 = T(0, 0, 0.055, 0, 0.42); a.lage = L0; K = Ton(0.012)   # Skarabäus aus Gold mit Sonnenscheibe
K.ei((0, 0.05, 0.03), (0.078, 0.100, 0.052), 'kaefer'); K.ei((0, -0.055, 0.03), (0.070, 0.042, 0.042), 'kaefer', k=0.006); K.ei((0, -0.108, 0.025), (0.040, 0.030, 0.026), 'kaefer', k=0.006); forme(a, K, 1100, 0.006); a.rohr([(0, -0.02, 0.080), (0, 0.06, 0.087), (0, 0.145, 0.045)], 0.004, 'dunkel', 4)
for s in (-1, 1):
    a.rohr(kurve([(s * 0.05, -0.10, 0.03), (s * 0.075, -0.155, 0.045), (s * 0.045, -0.195, 0.075)], 3), [0.011, 0.010, 0.006], 'kaefer', 6); a.rohr(kurve([(s * 0.07, 0.01, 0.02), (s * 0.125, 0.0, 0.02), (s * 0.135, -0.05, 0.0)], 3), [0.009, 0.008, 0.004], 'kaefer', 5); a.rohr(kurve([(s * 0.07, 0.07, 0.02), (s * 0.125, 0.10, 0.02), (s * 0.135, 0.17, 0.0)], 3), [0.009, 0.008, 0.004], 'kaefer', 5)
a.lage = M.Identity(4); a.dreh([(0, -0.012), (0.045, -0.012), (0.052, 0), (0.045, 0.012), (0, 0.012)], 'bernstein', 18, T(0, -0.185, 0.205, 0, pi / 2 - 0.1)); a.dreh([(0.048, -0.014), (0.060, 0), (0.048, 0.014)], 'kaefer', 18, T(0, -0.185, 0.205, 0, pi / 2 - 0.1)); a.quader((0.24, 0.20, 0.03), 'dunkel', T(0, 0.03, 0), fase=0.01)
def feder(a, L, l, b_, mat):   # Feder: Kiel und schräge Fahnen
    a.rohr([L @ V((0, 0.012 * math.sin(pi * t_), l * t_)) for t_ in (0, 0.25, 0.5, 0.75, 1)], [0.005, 0.0045, 0.0035, 0.0025, 0.001], 'gold', 5)
    for s in (-1, 1):
        for i in range(13):
            t_ = 0.16 + 0.80 * i / 12; w_ = b_ * math.sin(pi * (0.10 + 0.86 * (t_ - 0.1))) ** 0.7; h = 0.058 * l / 0.42; y = 0.012 * math.sin(pi * t_); b = bmesh.new(); X = [b.verts.new(c) for c in ((0, y - 0.001, l * t_ - h * 0.35), (0, y - 0.001, l * t_ + h * 0.35), (s * w_, y + 0.022, l * t_ + h * 1.05), (s * w_ * 0.86, y + 0.022, l * t_ + h * 0.5))]; b.faces.new(X if s > 0 else X[::-1]); a.nimm(b, mat, L, glatt=False)
a = Bau('SD_Phoenixfeder', 14, haengt=1.0); a.dreh([(0.07, 0), (0.075, 0.012), (0.03, 0.03), (0.015, 0.05), (0.012, 0.075), (0.018, 0.085)], 'gold', 12); feder(a, T(0, 0, 0.075, 0.0, -0.06, 0.10), 0.42, 0.085, 'glutfeder')
# ================================================================ Schlafzimmer: Wandbord, Lichterkette, Hausschuhe
def buchreihe(a, x0, x1, y0, z, saat, liegt=False):
    r = random.Random(saat); x = x0
    while x < x1 - 0.02:
        w = r.uniform(0.022, 0.045); h = r.uniform(0.17, 0.235); t_ = r.uniform(0.13, 0.165); m = f'buch{r.randrange(6)}'; schief = 0.20 if r.random() < 0.10 and x + 0.08 < x1 else 0.0; L = T(x + w / 2 + (0.02 if schief else 0), y0, z, 0, 0, -schief)
        a.quader((w, t_, h), m, L @ T(0, -t_ / 2, 0), fase=0.004); a.quader((w - 0.008, 0.01, h - 0.012), 'papier', L @ T(0, -t_ - 0.0 + 0.004, 0.006), fase=0) if 0 else None; [a.quader((w + 0.002, 0.006, 0.006), 'gold', L @ T(0, -t_ - 0.0005, h * k), fase=0) for k in ((0.18, 0.78) if r.random() < 0.6 else (0.5,))]; x += w + 0.0015 + (0.045 if schief else 0)
def bord(n, saat, dinge):   # Wandbord 1,15 m mit geschnitzten Konsolen, Rückseite an der Wand (y = 0)
    a = Bau(n, saat, vorn=1, haengt=1.55); q(a, -0.58, 0.58, -0.21, 0, 0, 0.032, 'eiche_q', 0.010); q(a, -0.56, 0.56, -0.02, 0, -0.10, 0, 'eiche_q', 0.006); a.rohr([(-0.58, -0.212, 0.016), (0.58, -0.212, 0.016)], 0.007, 'gold', 5)
    for sx in (-1, 1): a.rohr(kurve([(sx * 0.42, -0.012, -0.19), (sx * 0.42, -0.05, -0.12), (sx * 0.42, -0.12, -0.075), (sx * 0.42, -0.18, -0.012)], 4), [0.018, 0.020, 0.018, 0.016], 'eiche', 7); a.dreh([(0, -0.02), (0.018, -0.008), (0.018, 0.008), (0, 0.02)], 'gold', 8, T(sx * 0.42, -0.014, -0.20))
    dinge(a); return a
def dinge_a(a): buchreihe(a, -0.55, -0.02, -0.02, 0.032, 5); a.dreh([(0.035, 0), (0.05, 0.02), (0.055, 0.06), (0.03, 0.10), (0.018, 0.12), (0.022, 0.135)], 'buch1', 10, T(0.10, -0.10, 0.032)); [a.rohr(kurve([(0.10, -0.10, 0.15), (0.10 + 0.05 * math.cos(w), -0.10 + 0.04 * math.sin(w), 0.22), (0.10 + 0.09 * math.cos(w), -0.10 + 0.06 * math.sin(w), 0.25)], 3), 0.003, 'buch2', 4) for w in (0.3, 1.9, 3.4, 5.0)]; [a.dreh([(0, 0), (0.016, 0.008), (0.012, 0.022), (0, 0.026)], 'sternlicht', 6, T(0.10 + 0.09 * math.cos(w), -0.10 + 0.06 * math.sin(w), 0.245)) for w in (0.3, 1.9, 3.4, 5.0)]; [a.quader((0.20, 0.14, 0.032), f'buch{m}', T(0.36, -0.105, 0.032 + 0.033 * i, 0.12 * (i - 1)), fase=0.004) for i, m in enumerate((3, 0, 4))]; a.dreh([(0.03, 0), (0.034, 0.008), (0.02, 0.014), (0.02, 0.07), (0, 0.072)], 'mondlicht', 9, T(0.36, -0.105, 0.133))
def dinge_b(a): buchreihe(a, 0.06, 0.55, -0.02, 0.032, 9); [a.kristall(rr, h, 'amethyst' if i % 2 else 'eis', T(-0.40 + x, -0.10, 0.03, 0, rx, ry), 6, spitze=0.35) for i, (x, rr, h, rx, ry) in enumerate(((0, 0.022, 0.15, 0, 0), (0.035, 0.016, 0.10, 0.1, 0.35), (-0.03, 0.017, 0.11, -0.1, -0.35), (0.01, 0.014, 0.08, 0.4, 0.1)))]; a.quader((0.17, 0.11, 0.07), 'leder', T(-0.17, -0.105, 0.032), fase=0.012); a.quader((0.176, 0.116, 0.018), 'leder', T(-0.17, -0.105, 0.098), fase=0.008); a.quader((0.024, 0.01, 0.03), 'gold', T(-0.17, -0.166, 0.075), fase=0.003); a.dreh([(0.012, 0), (0.014, 0.0), (0.014, 0.20), (0.012, 0.20)], 'papier', 8, T(-0.265, -0.10, 0.134, 0, 0, pi / 2)); a.dreh([(0, 0), (0.022, 0.008), (0.030, 0.026), (0.022, 0.044), (0, 0.052)], 'sternlicht', 10, T(-0.03, -0.08, 0.032))
bord('SD_Bord_A', 16, dinge_a); bord('SD_Bord_B', 17, dinge_b)
a = Bau('SD_Lichterkette', 18, vorn=1, haengt=2.5); SL = [(-1.15 + 2.30 * i / 36, -0.03 - 0.02 * abs(math.sin(pi * i / 12)), -0.22 * abs(math.sin(pi * i / 12)) ** 0.8) for i in range(37)]; a.rohr(SL, 0.0045, 'dunkel', 4, spitz=False)   # drei Bögen mit Glaslämpchen
for i in range(1, 36, 2): x, y, z = SL[i]; a.dreh([(0.007, 0), (0.009, -0.014), (0.009, -0.018)][::-1], 'gold', 6, T(x, y, z - 0.002)); a.dreh([(0, -0.072), (0.013, -0.058), (0.0175, -0.040), (0.008, -0.018)], ('lampe', 'sternlicht', 'mondlicht')[i % 3], 7, T(x, y, z))
for i in (0, 12, 24, 36): x, y, z = SL[i]; a.dreh([(0, -0.012), (0.014, -0.006), (0.014, 0.006), (0, 0.012)], 'gold', 7, T(x, -0.012, z, 0, pi / 2))
a = Bau('SD_Pantoffeln_T', 19)
for s in (-1, 1): L = T(s * 0.075, 0.01 * s, 0, s * -0.10); K = Ton(0.02); K.kap((0, 0.10, 0.030), (0, -0.05, 0.032), 0.042, 0.048, 'stofft'); K.ei((0, -0.065, 0.045), (0.050, 0.075, 0.046), 'stofft'); K.ei((0, 0.065, 0.088), (0.034, 0.092, 0.056), 'stofft', k=0.012, weg=True); forme(a, K, 520, 0.007, L); a.dreh([(0.016, -0.008), (0.022, 0), (0.016, 0.012), (0, 0.018)], 'stofft', 8, L @ T(0, -0.125, 0.085, 0, 0.6))
# ---------------- Lampen für den Schreibtisch, je Zimmer eine
a = Bau('SD_Lampe_Glut', 20, haengt=0.78); a.dreh([(0.075, 0), (0.08, 0.015), (0.045, 0.035), (0.055, 0.055), (0.075, 0.065)], 'eisen', 12); a.dreh([(0.0, 0.062), (0.05, 0.066), (0.066, 0.10), (0.062, 0.17), (0.036, 0.215), (0.0, 0.225)], 'lampe', 12); [a.rohr(kurve([(0.074 * math.cos(w), 0.074 * math.sin(w), 0.06), (0.078 * math.cos(w), 0.078 * math.sin(w), 0.13), (0.045 * math.cos(w), 0.045 * math.sin(w), 0.22), (0, 0, 0.245)], 3), 0.006, 'eisen', 5) for w in (tau * i / 5 for i in range(5))]; a.dreh([(0.022, 0.235), (0.026, 0.245), (0.010, 0.262), (0, 0.285)], 'eisen', 8); a.rohr([(0.03 * math.cos(w), 0, 0.30 + 0.03 * math.sin(w)) for w in (tau * i / 10 for i in range(11))], 0.004, 'eisen', 5, spitz=False)
def stern(a, L, r0, r1, d, mat, n=5):   # erhabener Stern
    b = bmesh.new(); R = [b.verts.new((r * math.sin(tau * i / (2 * n)), 0, r * math.cos(tau * i / (2 * n)))) for i, r in ((i, r0 if i % 2 == 0 else r1) for i in range(2 * n))]; v, h = b.verts.new((0, -d, 0)), b.verts.new((0, d, 0)); k = 2 * n; [(b.faces.new((R[i], R[(i + 1) % k], v)), b.faces.new((R[(i + 1) % k], R[i], h))) for i in range(k)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); a.nimm(b, mat, L, glatt=False)
a = Bau('SD_Lampe_Stern', 21, haengt=0.78); a.dreh([(0.07, 0), (0.075, 0.012), (0.025, 0.028), (0.012, 0.05), (0.012, 0.10)], 'gold', 12); stern(a, T(0, 0, 0.215), 0.135, 0.060, 0.050, 'sternlicht'); stern(a, T(0, 0, 0.215, 0.0, 0, 0) @ T(0, 0, 0, pi / 2), 0.085, 0.040, 0.030, 'sternlicht'); a.rohr(kurve([(0.03, 0, 0.03), (0.13, 0, 0.05), (0.155, 0, 0.14)], 4), 0.004, 'gold', 5); stern(a, T(0.155, 0, 0.165), 0.032, 0.014, 0.012, 'sternlicht')
a = Bau('SD_Lampe_Pilz', 22, haengt=0.78); a.dreh([(0.095, 0), (0.10, 0.015), (0.085, 0.03), (0, 0.045)], 'eiche', 12, rau=0.004)
for x, y, h, r, nx in ((-0.01, 0.0, 0.17, 0.085, 0.05), (0.062, -0.030, 0.085, 0.045, 0.25), (-0.062, -0.028, 0.065, 0.034, -0.25)):
    L = T(x, y, 0.025, 0, 0, nx); a.dreh([(r * 0.26, 0), (r * 0.20, h * 0.4), (r * 0.17, h)], 'pilzweiss', 9, L); a.dreh([(r * 0.18, h * 0.93), (r * 0.7, h * 0.90), (r, h * 0.93), (r * 0.97, h + r * 0.20), (r * 0.66, h + r * 0.55), (r * 0.30, h + r * 0.70), (0, h + r * 0.73)], 'pilz', 14, L)
    for i in range(7 if r > 0.06 else 4): w = 2.4 * i + x * 40; u = 0.30 + 0.12 * (i % 4); rr = r * 0.95 * math.sin(u * 1.75); zz = h + r * 0.73 * math.cos(u * 1.55) ** 0.8; a.dreh([(r * 0.11, -0.003), (r * 0.09, 0.004), (0, 0.006)], 'pilzweiss', 6, L @ T(rr * math.cos(w), rr * math.sin(w), zz - 0.001, w, 0, u * 1.35))
a = Bau('SD_Lampe_Mond', 23, haengt=0.78); a.dreh([(0.075, 0), (0.08, 0.012), (0.03, 0.028), (0.014, 0.05), (0.014, 0.09), (0.03, 0.10)], 'dunkel', 12); K = Ton(0.004); K.ei((0, 0, 0.205), (0.115, 0.042, 0.115), 'mondlicht'); K.ei((0.052, 0, 0.228), (0.088, 0.09, 0.088), 'mondlicht', k=0.004, weg=True); forme(a, K, 700, 0.006); a.rohr([(0.055, 0, 0.305), (0.055, 0, 0.245)], 0.002, 'gold', 4); stern(a, T(0.055, 0, 0.222), 0.028, 0.012, 0.010, 'sternlicht')
# ---------------- Mobiles über der Fensterbank: Ursprung am Deckenhaken
def mobile(n, saat, stueck):
    a = Bau(n, saat, haengt=3.6); r = 0.34; a.dreh([(0, -0.02), (0.03, -0.012), (0.03, 0.0)], 'gold', 8); a.rohr([(0, 0, 0), (0, 0, -0.42)], 0.0035, 'dunkel', 4); a.rohr([(r * math.cos(w), r * math.sin(w), -0.62) for w in (tau * i / 24 for i in range(25))], 0.010, 'eiche', 6, spitz=False); a.dreh([(0, -0.45), (0.02, -0.43), (0.016, -0.41), (0, -0.40)], 'gold', 8)
    for i in range(3): w = tau * i / 3; a.rohr([(0, 0, -0.42), (r * math.cos(w), r * math.sin(w), -0.62)], 0.003, 'dunkel', 4)
    for i in range(6): w = tau * (i + 0.5) / 6; l_ = (0.24, 0.40, 0.31)[i % 3]; x, y = r * math.cos(w), r * math.sin(w); a.rohr([(x, y, -0.62), (x, y, -0.62 - l_)], 0.002, 'dunkel', 4); stueck(a, i, T(x, y, -0.62 - l_ - 0.05, w + pi / 2))
    a.rohr([(0, 0, -0.42), (0, 0, -0.80)], 0.0025, 'dunkel', 4); stueck(a, 6, T(0, 0, -0.90)); return a
def himmel_(a, i, L): stern(a, L, 0.062, 0.027, 0.020, 'sternlicht') if i in (0, 2, 4) else a.dreh([(0.055 * math.sin(pi * j / 8), -0.055 * math.cos(pi * j / 8)) for j in range(9)], ('pl_blau', 'pl_rot', 'pl_gold')[i // 2], 12, L) if i < 6 else (a.dreh([(0.085 * math.sin(pi * j / 9), -0.085 * math.cos(pi * j / 9)) for j in range(10)], 'pl_gold', 14, L), a.dreh([(0.115, -0.003), (0.150, 0.0), (0.115, 0.003)], 'pl_creme', 20, L @ T(0, 0, 0, 0, 0.35)))
def wald_(a, i, L):   # Blätter und Falter, in der Mitte ein Zapfen
    if i == 6: a.dreh([(0, -0.07), (0.035, -0.05), (0.045, -0.01), (0.03, 0.04), (0, 0.06)], 'pl_braun', 10, L, kante=lambda k: 1.0 if k % 2 else 0.8); return
    m, g = (('pl_gold', 0.075), ('pl_rot', 0.055), ('buch2', 0.08))[i % 3]; P = [(0, -g), (g * 0.55, -g * 0.3), (g * 0.42, g * 0.35), (0, g), (-g * 0.42, g * 0.35), (-g * 0.55, -g * 0.3)]
    if i % 2: a.leiste(P[::-1], [(0, -0.004), (0, 0.004), (-g * 0.42, 0.002), (-g * 0.42, -0.002)], m, zu_=True, lage=L); a.scheibe(P, -0.003, m, L); a.scheibe(P, -0.003, m, L @ T(0, 0, 0, pi))
    else: [(a.scheibe([(0, -0.02), (s * 0.06, -0.055), (s * 0.075, -0.01), (s * 0.085, 0.045), (s * 0.03, 0.05), (0, 0.015)][::s], -0.002, m, L @ T(0, 0, 0, s * 0.5)), a.scheibe([(0, -0.02), (s * 0.06, -0.055), (s * 0.075, -0.01), (s * 0.085, 0.045), (s * 0.03, 0.05), (0, 0.015)][::s], -0.002, m, L @ T(0, 0, 0, s * 0.5) @ M.Scale(-1, 4, V((0, 1, 0))))) for s in (-1, 1)]; a.rohr([L @ V((0, 0, -0.04)), L @ V((0, 0, 0.045))], 0.006, 'pl_braun', 5)
def mond_(a, i, L):
    if i == 6 or i % 2: g = 1.0 if i == 6 else 0.62; K = Ton(0.004); K.ei((0, 0, 0), (0.09 * g, 0.030 * g, 0.09 * g), 'mondlicht'); K.ei((0.042 * g, 0, 0.018 * g), (0.068 * g, 0.07, 0.068 * g), 'mondlicht', k=0.003, weg=True); forme(a, K, 420 if i == 6 else 220, 0.0055, L)
    else: K = Ton(0.02); [K.ei((x, 0, z), r, 'pl_weiss') for x, z, r in ((0, 0.005, 0.036), (0.045, -0.008, 0.026), (-0.045, -0.008, 0.027))]; forme(a, K, 240, 0.007, L)
def drachen_(a, i, L):   # kleine Stoffdrachen im Kreisflug, in der Mitte die Sonne
    if i == 6: a.dreh([(0.06 * math.sin(pi * j / 8), -0.06 * math.cos(pi * j / 8)) for j in range(9)], 'pl_gold', 12, L); [a.rohr([L @ V((0.055 * math.cos(w), 0, 0.055 * math.sin(w))), L @ V((0.10 * math.cos(w), 0, 0.10 * math.sin(w)))], [0.013, 0.002], 'pl_gold', 5) for w in (tau * k / 10 for k in range(10))]; return
    m = ('pl_rot', 'pl_gold', 'pl_fuchs')[i % 3]; a.rohr([L @ V(p) for p in kurve([(0.085, 0, 0.02), (0.05, 0, 0.035), (0.02, 0, 0.0), (-0.03, 0, 0.0), (-0.08, 0, 0.02), (-0.115, 0, -0.005)], 3)], [0.012, 0.014, 0.020, 0.019, 0.010, 0.002], m, 6); a.dreh([(0, -0.02), (0.014, -0.010), (0.016, 0.004), (0, 0.02)], m, 7, L @ T(0.098, 0, 0.018, 0, 0, 1.4))
    for s in (-1, 1): P = [(0.012, 0.0), (0.03, 0.075), (-0.005, 0.10), (-0.018, 0.065), (-0.045, 0.078), (-0.045, 0.0)]; L2 = L @ T(0, 0, 0.012, 0, s * 0.75); a.scheibe(P, 0.0, 'pl_creme', L2); a.scheibe(P, 0.0, 'pl_creme', L2 @ T(0, 0.001, 0) @ M.Scale(-1, 4, V((0, 1, 0))))
mobile('SD_Mobile_Glut', 24, drachen_); mobile('SD_Mobile_Stern', 25, himmel_); mobile('SD_Mobile_Wald', 26, wald_); mobile('SD_Mobile_Mond', 27, mond_)
# ---------------- Plüschtiere, sitzend, Gesicht nach -y
def auge_(a, x, y, z, r, w=0.0): a.dreh([(r, 0), (r * 0.92, r * 0.35), (r * 0.6, r * 0.62), (0, r * 0.72)], 'knopf', 9, T(x, y, z, w, pi / 2)); a.dreh([(r * 0.26, 0), (0, r * 0.12)], 'glanzpunkt', 5, T(x + r * 0.28, y - r * 0.66, z + r * 0.34, w, pi / 2))
a = Bau('SD_Pluesch_Fuchs', 28, haengt=0.7); K = Ton(0.022); fu, we, br = 'pl_fuchs', 'pl_weiss', 'pl_braun'
K.ei((0, 0.0, 0.095), (0.080, 0.072, 0.098), fu); K.ei((0, -0.030, 0.090), (0.052, 0.052, 0.070), we, k=0.008); K.ei((0, -0.020, 0.245), (0.088, 0.078, 0.076), fu); K.ei((0, -0.095, 0.222), (0.034, 0.042, 0.028), we, k=0.016); [K.ei((s * 0.050, -0.062, 0.215), (0.034, 0.034, 0.030), we, k=0.010) for s in (-1, 1)]
for s in (-1, 1): K.kap((s * 0.052, -0.005, 0.292), (s * 0.070, 0.004, 0.362), 0.034, 0.008, fu, k=0.010); K.kap((s * 0.064, 0.0, 0.345), (s * 0.071, 0.004, 0.366), 0.011, 0.007, br, k=0.003); K.kap((s * 0.066, -0.020, 0.140), (s * 0.075, -0.080, 0.075), 0.026, 0.023, fu, k=0.012); K.ei((s * 0.075, -0.086, 0.066), (0.024, 0.024, 0.022), br, k=0.006); K.kap((s * 0.052, -0.030, 0.035), (s * 0.072, -0.105, 0.030), 0.034, 0.030, fu, k=0.014); K.ei((s * 0.075, -0.122, 0.030), (0.028, 0.020, 0.029), br, k=0.006)
K.kette_([(0.03, 0.06, 0.04), (0.10, 0.11, 0.045), (0.165, 0.08, 0.065), (0.185, 0.01, 0.075)], [0.028, 0.046, 0.044, 0.030], fu, k=0.014); K.ei((0.187, -0.018, 0.077), (0.026, 0.034, 0.026), we, k=0.010); forme(a, K, 2400, 0.0075); [auge_(a, s * 0.040, -0.090, 0.258, 0.0115, s * 0.35) for s in (-1, 1)]; a.dreh([(0, -0.010), (0.013, -0.004), (0.011, 0.006), (0, 0.010)], 'knopf', 8, T(0, -0.137, 0.229, 0, pi / 2 - 0.3)); a.rohr([(0.076 * math.cos(w), 0.066 * math.sin(w) - 0.008, 0.172 + 0.006 * math.sin(w)) for w in (tau * i / 16 for i in range(17))], 0.014, 'pl_blau', 6, spitz=False); a.quader((0.034, 0.014, 0.085), 'pl_blau', T(0.030, -0.082, 0.085, 0, 0.12, 0.2), fase=0.005)
a = Bau('SD_Pluesch_Eule', 29, haengt=0.7); K = Ton(0.020); bl, cr = 'pl_blau', 'pl_creme'
K.ei((0, 0.0, 0.110), (0.092, 0.080, 0.112), bl); K.ei((0, -0.028, 0.095), (0.064, 0.062, 0.080), cr, k=0.008); K.ei((0, -0.005, 0.222), (0.092, 0.080, 0.074), bl)
for s in (-1, 1): K.ei((s * 0.040, -0.058, 0.228), (0.042, 0.032, 0.042), 'pl_weiss', k=0.005); K.kap((s * 0.052, -0.010, 0.275), (s * 0.082, -0.016, 0.325), 0.022, 0.006, bl, k=0.012); K.kap((s * 0.090, 0.0, 0.165), (s * 0.108, 0.018, 0.060), 0.026, 0.014, 'pl_gold', k=0.012); K.ei((s * 0.040, -0.075, 0.014), (0.026, 0.034, 0.016), 'pl_gold', k=0.006)
forme(a, K, 2200, 0.0075); [auge_(a, s * 0.038, -0.0885, 0.230, 0.0185, s * 0.15) for s in (-1, 1)]; a.rohr([(0, -0.088, 0.212), (0, -0.104, 0.200), (0, -0.100, 0.184)], [0.012, 0.010, 0.002], 'pl_gold', 6)
[stern(a, T(x, y, z, 0, -0.1), 0.016, 0.007, 0.006, 'pl_gold') for x, y, z in ((0, -0.090, 0.120), (-0.032, -0.080, 0.085), (0.034, -0.080, 0.078))]
a = Bau('SD_Pluesch_Drache', 30, haengt=0.7); K = Ton(0.022); ro = 'pl_rot'
K.ei((0, 0.0, 0.100), (0.085, 0.076, 0.104), ro); K.ei((0, -0.030, 0.095), (0.058, 0.056, 0.078), cr, k=0.008); K.ei((0, -0.012, 0.250), (0.080, 0.075, 0.070), ro); K.ei((0, -0.082, 0.232), (0.052, 0.045, 0.040), ro, k=0.02)
for s in (-1, 1): K.kap((s * 0.030, 0.005, 0.305), (s * 0.052, 0.035, 0.355), 0.016, 0.007, cr, k=0.005); K.kap((s * 0.072, 0.0, 0.265), (s * 0.108, 0.018, 0.285), 0.020, 0.006, ro, k=0.010); K.kap((s * 0.070, -0.020, 0.150), (s * 0.082, -0.080, 0.095), 0.024, 0.022, ro, k=0.012); K.kap((s * 0.055, -0.030, 0.035), (s * 0.076, -0.115, 0.032), 0.036, 0.032, ro, k=0.014); K.ei((s * 0.078, -0.136, 0.034), (0.022, 0.012, 0.022), cr, k=0.004)
K.kette_([(0, 0.065, 0.045), (-0.06, 0.125, 0.035), (-0.14, 0.120, 0.035), (-0.190, 0.055, 0.045)], [0.040, 0.032, 0.022, 0.012], ro, k=0.012); K.ei((-0.198, 0.030, 0.050), (0.020, 0.030, 0.024), 'pl_gold', k=0.005)
for y, z, r in ((0.030, 0.318, 0.014), (0.062, 0.270, 0.014), (0.078, 0.200, 0.016), (0.080, 0.140, 0.016), (0.085, 0.085, 0.014)): K.kap((0, y - 0.012, z - 0.004), (0, y + 0.014, z + 0.012), r, 0.004, 'pl_gold', k=0.004)
forme(a, K, 2600, 0.0075); [auge_(a, s * 0.040, -0.074, 0.275, 0.0135, s * 0.45) for s in (-1, 1)]; [a.dreh([(0.005, 0), (0, 0.003)], 'knopf', 6, T(s * 0.018, -0.126, 0.243, 0, pi / 2)) for s in (-1, 1)]
for s in (-1, 1): P = [(0, 0), (0.075, 0.075), (0.120, 0.060), (0.098, 0.020), (0.105, -0.018), (0.062, -0.006), (0.045, -0.035), (0.015, -0.03)]; L = T(s * 0.035, 0.066, 0.165, 0 if s > 0 else pi, 0) @ T(0, 0, 0, 0.45 if s > 0 else -0.45); b = bmesh.new(); V_ = [[b.verts.new((x * 1.0, y, z * 1.0)) for x, z in P] for y in (-0.007, 0.007)]; b.faces.new(V_[0]); b.faces.new(V_[1][::-1]); [b.faces.new((V_[0][i], V_[1][i], V_[1][(i + 1) % 8], V_[0][(i + 1) % 8])) for i in range(8)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4]); a.nimm(b, 'pl_gold', L)
a = Bau('SD_Pluesch_Hase', 31, haengt=0.7); K = Ton(0.022); gr = 'pl_grau'
K.ei((0, 0.0, 0.095), (0.078, 0.072, 0.098), gr); K.ei((0, -0.030, 0.088), (0.052, 0.052, 0.070), we, k=0.008); K.ei((0, -0.015, 0.240), (0.078, 0.072, 0.072), gr); [K.ei((s * 0.017, -0.080, 0.222), (0.024, 0.020, 0.020), we, k=0.008) for s in (-1, 1)]
for s in (-1, 1): K.kette_([(s * 0.036, 0.0, 0.295), (s * 0.060, 0.010, 0.365), (s * 0.100, 0.006, 0.395), (s * 0.128, -0.010, 0.330)] if s < 0 else [(s * 0.036, 0.0, 0.295), (s * 0.050, 0.012, 0.375), (s * 0.062, 0.016, 0.440)], [0.022, 0.027, 0.026, 0.016] if s < 0 else [0.022, 0.028, 0.014], gr, k=0.010); K.kap((s * 0.064, -0.020, 0.142), (s * 0.076, -0.078, 0.080), 0.024, 0.023, gr, k=0.012); K.kap((s * 0.050, -0.030, 0.034), (s * 0.066, -0.118, 0.030), 0.034, 0.029, gr, k=0.014); K.ei((s * 0.067, -0.142, 0.032), (0.016, 0.008, 0.016), 'pl_rosa', k=0.003)
K.ei((0, 0.082, 0.055), (0.030, 0.028, 0.030), we, k=0.006); forme(a, K, 2400, 0.0075); [auge_(a, s * 0.036, -0.077, 0.255, 0.0125, s * 0.40) for s in (-1, 1)]; a.dreh([(0, -0.007), (0.009, -0.002), (0.007, 0.005), (0, 0.007)], 'pl_rosa', 7, T(0, -0.098, 0.233, 0, pi / 2)); K = Ton(0.003); K.ei((0, 0, 0), (0.030, 0.010, 0.030), 'mondlicht'); K.ei((0.014, 0, 0.006), (0.023, 0.03, 0.023), 'mondlicht', k=0.002, weg=True); forme(a, K, 160, 0.004, T(0, -0.092, 0.110))
# ================================================================ Ankleidespiegel: Holzrücken für die drei Flügel (Lage wie SM_Ankleidespiegel)
a = Bau('SD_Spiegelruecken', 32)
for i, w in ((0, 0.0), (-1, 0.55), (1, -0.55)):
    a.lage = M.Identity(4) if not i else T(i * 0.50, 0, 0, w) @ T(i * 0.36, 0, 0); b_ = 0.46 if not i else 0.34; bo = spitzbogen(b_, 0.16, 1.75, 2.35 if not i else 2.1, 7); bi = [(-x, z) for x, z in bo][::-1]; a.scheibe(bi, -0.045, 'eiche', T(0, 0, 0, pi)); a.quader((b_ * 2 - 0.02, 0.03, 0.09), 'eiche_q', T(0, 0.068, 0.62), fase=0.01); a.quader((b_ * 2 - 0.02, 0.03, 0.09), 'eiche_q', T(0, 0.068, 1.45), fase=0.01); a.quader((0.10, 0.026, 1.75), 'eiche', T(0, 0.064, 0.20), fase=0.01)
    if not i: a.quader((0.09, 0.07, 1.55), 'eiche', T(0, 0.30, 0.0, 0, 0.17), fase=0.012); a.quader((0.40, 0.10, 0.06), 'eiche_q', T(0, 0.30, 0.0), fase=0.012)
a.lage = M.Identity(4)
# ================================================================ Verzauberter Haushalt: Besen, Staubwedel, Kassenbuch mit Feder, Strickzeug, Ritterrüstungen
stoff('stroh', [(0, '8a5a1c'), (0.5, 'c8923c'), (1, 'f0cc78')], 3.0, streck=(6, 6, 0.6), stueck=0.35, kante=('fff0b8', 0.6), kantenweite=0.006, fuge=('2c1806', 0.9), relief=0.8, tiefe=0.01)
stoff('stahl', [(0, '424a5c'), (0.45, '7a859a'), (1, 'b4c0d2')], 2.0, stueck=0.12, kante=('f4faff', 0.85), kantenweite=0.012, fuge=('10131c', 0.85), fugenweite=0.5, relief=0.4, tiefe=0.01)
a = Bau('SD_Besen', 40, haengt=1.0)   # Ursprung am Boden unter den Borsten
a.rohr(kurve([(0, 0, 0.36), (0.012, 0.006, 0.70), (-0.010, 0.0, 1.05), (0.004, -0.004, 1.42)], 5), [0.0165, 0.0155, 0.0150, 0.0145], 'eiche', 8, rau=0.002); a.dreh([(0, 1.40), (0.020, 1.41), (0.021, 1.43), (0.012, 1.445), (0, 1.45)], 'gold', 10, T(0.004, -0.004, 0))
r_ = random.Random(3); a.dreh([(0.085, 0.03), (0.080, 0.14), (0.052, 0.30), (0.030, 0.40), (0, 0.44)], 'stroh', 12, streck=0.72)
for i in range(58): w = tau * i / 58 + r_.uniform(-0.05, 0.05); f_ = 0.72; u = r_.uniform(0.85, 1.12); a.rohr([(0.026 * math.cos(w), 0.026 * f_ * math.sin(w), 0.42), (0.056 * math.cos(w), 0.056 * f_ * math.sin(w), 0.28), (0.100 * u * math.cos(w + 0.06), 0.100 * u * f_ * math.sin(w + 0.06), 0.12), (0.118 * u * math.cos(w + 0.10), 0.118 * u * f_ * math.sin(w + 0.10), r_.uniform(0.0, 0.025))], [0.0060, 0.0085, 0.0085, 0.0035], 'stroh', 4, spitz=False)
for z, r in ((0.395, 0.036), (0.345, 0.047), (0.295, 0.060)): a.dreh([(r - 0.004, -0.014), (r + 0.004, -0.008), (r + 0.004, 0.008), (r - 0.004, 0.014)], 'leder', 12, T(0, 0, z), streck=0.74)
stern(a, T(0, -0.050, 0.345), 0.034, 0.015, 0.012, 'gold')
a = Bau('SD_Staubwedel', 41, haengt=1.4)   # Ursprung in der Griffmitte, Federn nach oben
a.dreh([(0, -0.20), (0.016, -0.195), (0.019, -0.17), (0.012, -0.14), (0.014, -0.05), (0.017, 0.03), (0.012, 0.09), (0.022, 0.11), (0.026, 0.13), (0, 0.15)], 'eiche', 9); a.dreh([(0.012, 0.085), (0.024, 0.095), (0.024, 0.11)], 'gold', 9)
for i in range(22): w = i * 2.39996; n_ = 0.12 + 1.15 * math.sqrt(i / 21); feder(a, T(0, 0, 0.115, w) @ T(0, 0, 0, 0, n_), 0.20 - 0.03 * (n_ > 1), 0.052, ('pl_blau', 'pl_creme', 'pl_rot')[i % 3])
def seite(x): return 0.022 + 0.034 * math.sin(pi * min(1, (x / 0.215)) ** 0.62) * (1 - 0.25 * x / 0.215)   # Wölbung einer Buchseite
a = Bau('SD_Kontobuch', 42, haengt=1.0); a.quader((0.47, 0.32, 0.018), 'buch0', T(0, 0, 0), fase=0.006); a.rohr([(0, -0.16, 0.010), (0, 0.16, 0.010)], 0.012, 'buch0', 6)
for s in (-1, 1):
    X_ = [0.215 * i / 9 for i in range(10)]; b = bmesh.new(); A_ = [[b.verts.new((s * x, y, seite(x))) for x in X_] for y in (-0.145, 0.145)]; U_ = [[b.verts.new((s * x, y, 0.016)) for x in X_] for y in (-0.145, 0.145)]
    for i in range(9): [b.faces.new(q if s > 0 else q[::-1]) for q in ((A_[0][i], A_[0][i + 1], A_[1][i + 1], A_[1][i]), (U_[0][i], U_[0][i + 1], A_[0][i + 1], A_[0][i]), (A_[1][i], A_[1][i + 1], U_[1][i + 1], U_[1][i]))]
    b.faces.new((U_[0][9], U_[1][9], A_[1][9], A_[0][9]) if s > 0 else (A_[0][9], A_[1][9], U_[1][9], U_[0][9])); a.nimm(b, 'papier', None)
    for j in range(11 if s < 0 else 7):
        y = 0.115 - 0.021 * j; x0, x1 = (0.025, 0.155 + 0.03 * r_.random()); b = bmesh.new(); L_ = [(b.verts.new((s * x, y - 0.0028, seite(x) + 0.0012)), b.verts.new((s * x, y + 0.0028, seite(x) + 0.0012))) for x in np.linspace(x0, x1, 7)]; [b.faces.new((L_[i][0], L_[i + 1][0], L_[i + 1][1], L_[i][1])[::s]) for i in range(6)]; a.nimm(b, 'dunkel', None)
a.dreh([(0.034, 0), (0.038, 0.008), (0.036, 0.045), (0.018, 0.058), (0.018, 0.068), (0.023, 0.072)], 'dunkel', 10, T(0.30, 0.06, 0)); a.dreh([(0.0, 0.060), (0.016, 0.0605)], 'knopf', 10, T(0.30, 0.06, 0)); a.dreh([(0.0385, 0.014), (0.0405, 0.020), (0.0380, 0.026)], 'gold', 10, T(0.30, 0.06, 0))
a = Bau('SD_Schreibfeder', 43, haengt=1.0); feder(a, T(0, 0, 0.012), 0.30, 0.040, 'pl_weiss'); a.rohr([(0, 0, 0.0), (0, 0, 0.03)], [0.0012, 0.005], 'eisen', 5)
a = Bau('SD_Schal', 44, haengt=1.0)   # hängt an den Nadeln (Ursprung oben)
def masche(z):   # Querschnitt des Schals: Rippen vorn und hinten, leicht wellig fallend
    br = 0.100 + 0.004 * math.sin(z * 19); y0 = 0.014 * math.sin(z * 13.0) + 0.006 * math.sin(z * 31); R_ = [(-br + 2 * br * k / 18, 0.0075 + 0.0035 * (k % 2)) for k in range(19)]; return [V((x, y0 - d, z)) for x, d in R_] + [V((x, y0 + d, z)) for x, d in R_[::-1]]
for i in range(11):
    b = bmesh.new(); X = [[b.verts.new(p) for p in masche(-0.058 * (i + k / 3))] for k in range(4)]; n_ = len(X[0]); [b.faces.new((A[(j + 1) % n_], A[j], B[j], B[(j + 1) % n_])[::-1]) for A, B in zip(X, X[1:]) for j in range(n_)]
    if i in (0, 10): b.faces.new(X[0] if i == 0 else X[-1][::-1])
    bmesh.ops.recalc_face_normals(b, faces=b.faces) if i in (0, 10) else None; a.nimm(b, 'pl_rot' if i % 2 else 'pl_creme', None)
for i in range(9): x = -0.088 + 0.022 * i; a.rohr([(x, 0.0, -0.635), (x + 0.004, 0.004, -0.67), (x - 0.003, 0.006, -0.705)], [0.007, 0.006, 0.004], 'pl_creme', 5); a.dreh([(0.0075, -0.005), (0.0115, 0), (0.0075, 0.005)], 'pl_rot', 7, T(x, 0, 0.004, 0, 0, pi / 2))
a = Bau('SD_Nadel', 45, haengt=1.0); a.rohr([(-0.15, 0, 0), (0.17, 0, 0), (0.20, 0, 0)], [0.0055, 0.0055, 0.001], 'eiche', 7); a.dreh([(0, -0.012), (0.011, -0.006), (0.011, 0.006), (0, 0.012)], 'gold', 8, T(-0.155, 0, 0, 0, 0, pi / 2))
a = Bau('SD_Wolle', 46); K = Ton(0.004); K.ei((0, 0, 0.078), (0.078, 0.078, 0.076), 'pl_rot'); forme(a, K, 420, 0.012)
for i in range(11): L_ = T(0, 0, 0.078, r_.uniform(0, tau), r_.uniform(0, pi), r_.uniform(0, pi)); a.rohr([L_ @ V((0.079 * math.cos(w), 0.079 * math.sin(w), 0.018 * ((i % 3) - 1))) for w in (tau * j / 14 for j in range(15))], 0.0042, 'pl_rot', 4, spitz=False, zu=r_.random())
a.rohr(kurve([(0.05, -0.05, 0.03), (0.12, -0.07, 0.004), (0.17, 0.0, 0.004), (0.24, 0.02, 0.004)], 4), 0.004, 'pl_rot', 4)
def ring_(a, r, z, L, streck=1.0, mat='gold', d=0.006): a.dreh([(r - d, z - d), (r + d * 0.8, z - d * 0.6), (r + d * 0.8, z + d * 0.6), (r - d, z + d)], mat, 14, L, streck=streck)
a = Bau('SD_Ruestung', 47); st = 'stahl'; a.quader((0.66, 0.54, 0.05), 'eiche', fase=0.012); a.quader((0.60, 0.48, 0.045), 'eiche', T(0, 0, 0.05), fase=0.012); a.quader((0.605, 0.485, 0.010), 'gold', T(0, 0, 0.058), fase=0.003)
for s in (-1, 1):
    L = T(s * 0.125, 0.01, 0, s * 0.10); K = Ton(0.012); K.kap((0, 0.045, 0.132), (0, -0.13, 0.118), 0.050, 0.036, st); K.kap((0, 0.02, 0.17), (0, -0.05, 0.13), 0.050, 0.044, st)
    a.lage = L; forme(a, K, 420, 0.009); [ring_(a, 0.052 - 0.004 * j, 0, T(0, -0.045 - 0.035 * j, 0.120, 0, pi / 2), mat=st, d=0.004) for j in range(3)]
    a.dreh([(0.056, 0.165), (0.066, 0.19), (0.072, 0.31), (0.060, 0.45)], st, 14); ring_(a, 0.060, 0.172, None); ring_(a, 0.063, 0.445, None); a.quader((0.012, 0.012, 0.24), st, T(0, -0.068, 0.19), fase=0.004)
    a.dreh([(0, -0.075), (0.045, -0.062), (0.074, -0.02), (0.074, 0.02), (0.045, 0.062), (0, 0.075)], st, 14, T(0, -0.012, 0.505)); a.dreh([(0.0, 0), (0.05, 0.004), (0.058, 0.016), (0.0, 0.026)], st, 10, T(s * 0.070, 0, 0.505, 0, 0, s * pi / 2)); a.dreh([(0, 0), (0.016, 0.003), (0, 0.012)], 'gold', 8, T(0, -0.084, 0.505, 0, pi / 2))
    a.dreh([(0.066, 0.545), (0.080, 0.60), (0.094, 0.76), (0.094, 0.86)], st, 14); ring_(a, 0.069, 0.552, None); a.lage = M.Identity(4)
a.dreh([(0.09, 0.70), (0.18, 0.80), (0.17, 0.95)], 'dunkel', 14, streck=0.75)
for j in range(4): z = 0.965 - 0.055 * j; r = 0.185 + 0.016 * j; a.dreh([(r - 0.012, z + 0.045), (r, z + 0.020), (r + 0.012, z - 0.020), (r + 0.004, z - 0.026)], st, 20, streck=0.76)
ring_(a, 0.186, 1.005, None, 0.76, 'leder', 0.012); a.quader((0.05, 0.014, 0.042), 'gold', T(0, -0.150, 0.985), fase=0.005)
a.quader((0.205, 0.010, 0.47), 'pl_blau', T(0, -0.196, 0.52, 0, 0.055), fase=0.003); [a.quader((0.012, 0.013, 0.47), 'gold', T(s * 0.096, -0.196, 0.52, 0, 0.055), fase=0.002) for s in (-1, 1)]; a.quader((0.205, 0.013, 0.012), 'gold', T(0, -0.196, 0.52, 0, 0.055), fase=0.002); stern(a, T(0, -0.212, 0.72, 0, 0.055), 0.058, 0.025, 0.010, 'gold')
a.dreh([(0.158, 1.00), (0.172, 1.05), (0.206, 1.18), (0.208, 1.29), (0.170, 1.39), (0.105, 1.445)], st, 22, streck=0.74, kante=lambda i: 1.0 + 0.07 * max(0, 1 - abs((i - 16.5) / 2.2))); ring_(a, 0.162, 1.012, None, 0.75); stern(a, T(0, -0.166, 1.245, 0, -0.04), 0.050, 0.021, 0.014, 'gold')
a.dreh([(0.112, 1.425), (0.102, 1.46), (0.106, 1.505)], st, 16, streck=0.92); ring_(a, 0.106, 1.505, None, 0.92)
for s in (-1, 1):
    for j, (dz, rr) in enumerate(((0.0, 0.098), (-0.045, 0.090), (-0.085, 0.080))): a.dreh([(rr, -0.012), (rr * 0.99, 0.02), (rr * 0.78, 0.062 if j == 0 else 0.030), (rr * (0.36 if j == 0 else 0.75), 0.090 if j == 0 else 0.034), (0, 0.098)][:5 if j == 0 else 4], st, 14, T(s * (0.232 + 0.010 * j), 0, 1.355 + dz, 0, 0, s * 0.32)); ring_(a, rr, -0.010, T(s * (0.232 + 0.010 * j), 0, 1.355 + dz, 0, 0, s * 0.32), d=0.004)
def arm_(a, S, E, H):   # Oberarm, Ellbogen, Unterarm, Handschuh
    S, E, H = V(S), V(E), V(H); L = ausrichten(S, E - S); l = (E - S).length; a.dreh([(0.052, 0.02), (0.060, l * 0.45), (0.050, l * 0.85)], st, 12, L); a.dreh([(0, -0.055), (0.050, -0.030), (0.060, 0), (0.050, 0.030), (0, 0.055)], st, 12, ausrichten(E, E - S)); L = ausrichten(E, H - E); l = (H - E).length; a.dreh([(0.044, 0.03), (0.054, l * 0.35), (0.046, l * 0.80), (0.060, l * 0.86), (0.064, l * 0.90)], st, 12, L); ring_(a, 0.062, l * 0.90, L, d=0.004)
    K = Ton(0.012); d = (H - E).normalized(); K.ei(tuple(H + d * 0.012), (0.044, 0.044, 0.042), 'leder'); [K.kap(tuple(H + V((dx, -0.030, dz * 0.022))), tuple(H + V((dx * 0.4, -0.052, dz * 0.022))), 0.0135, 0.012, 'leder') for dz in (-1.5, -0.5, 0.5, 1.5) for dx in (0.022,)]; forme(a, K, 380, 0.008)
arm_(a, (0.252, 0.0, 1.33), (0.318, 0.045, 1.095), (0.190, -0.130, 1.030))
a = Bau('SD_Ruestung_Arm', 48, haengt=1.0); arm_(a, (0, 0, 0), (-0.055, 0.035, -0.235), (-0.045, -0.170, -0.235))   # rechter Arm mit Hellebarde, Ursprung in der Schulter (Körper: -0.252, 0, 1.33)
SX, SY = -0.030, -0.205; a.rohr([(SX, SY, -1.235), (SX, SY, -0.40), (SX, SY, 0.30), (SX, SY, 0.80)], 0.0145, 'eiche', 8, spitz=False); a.dreh([(0.0, 0), (0.017, 0.004), (0.019, 0.05), (0.0145, 0.055)], 'gold', 9, T(SX, SY, -1.237)); a.dreh([(0.0, 0.0), (0.020, 0.0), (0.022, 0.16), (0.016, 0.20), (0.026, 0.215), (0.016, 0.24), (0.013, 0.30), (0.0, 0.46)], st, 6, T(SX, SY, 0.66), streck=0.6)
B_ = [(0.0, -0.075), (0.05, -0.055), (0.115, -0.125), (0.158, -0.055), (0.170, 0.0), (0.158, 0.055), (0.115, 0.125), (0.05, 0.055), (0.0, 0.075)]; a.platte(B_, -0.006, 0.006, st, T(SX, SY, 0.765, 0, pi / 2), fase=0.004, unten=True); a.platte([(0.0, 0.035), (-0.055, 0.022), (-0.120, -0.045), (-0.045, -0.018), (0.0, -0.035)], -0.006, 0.006, st, T(SX, SY, 0.765, 0, pi / 2), fase=0.003, unten=True)
for i in range(9): w = tau * i / 9; a.rohr([(SX + 0.016 * math.cos(w), SY + 0.016 * math.sin(w), 0.655), (SX + 0.034 * math.cos(w), SY + 0.034 * math.sin(w), 0.60), (SX + 0.030 * math.cos(w), SY + 0.030 * math.sin(w), 0.53)], [0.008, 0.011, 0.003], 'pl_rot', 5)
ring_(a, 0.017, 0.655, T(SX, SY, 0))
a = Bau('SD_Ruestung_Helm', 49, haengt=1.5); a.lage = M.Scale(1.18, 4)   # Ursprung am Hals (Körper: 0, 0, 1.49)
HS = 1.10; a.dreh([(0.100, 0.0), (0.106, 0.02), (0.114, 0.07), (0.118, 0.128)], st, 24, streck=HS); a.dreh([(0.1195, 0.126), (0.1195, 0.170)], 'knopf', 24, streck=HS); a.dreh([(0.119, 0.168), (0.118, 0.195), (0.102, 0.240), (0.070, 0.272), (0.030, 0.286), (0, 0.288)], st, 24, streck=HS); ring_(a, 0.106, 0.008, None, HS)
def schale(a, z0, z1, w1, r, mat='stahl', nz=6, nw=16):   # gewölbte Platte vor dem Gesicht: r(w, t) Halbmesser über Winkel und Höhe
    X = [[V((r(w, i / nz) * math.sin(w), -HS * r(w, i / nz) * math.cos(w), z0 + (z1 - z0) * i / nz)) for w in (w1 * (2 * j / nw - 1) for j in range(nw + 1))] for i in range(nz + 1)]; b = bmesh.new(); Y = [[b.verts.new(p) for p in z] for z in X]
    [b.faces.new((Y[i][j], Y[i][j + 1], Y[i + 1][j + 1], Y[i + 1][j])) for i in range(nz) for j in range(nw)]; a.nimm(b, mat, None)
    for z in (X[0], X[-1]): a.rohr(z, 0.0045, mat, 5)
    for k in (0, -1): a.rohr([z[k] for z in X], 0.0045, mat, 5)
    return X
bug = lambda w, t_: 0.121 + 0.070 * max(0, 1 - abs(w) / 1.15) ** 1.25 * math.sin(pi * (0.10 + 0.74 * t_)) + 0.004 * (1 - t_); schale(a, 0.018, 0.128, 1.62, bug, nw=20)
stirn = lambda w, t_: 0.124 - 0.010 * t_ ** 2 + 0.030 * max(0, 1 - abs(w) / 1.0) * (1 - t_) ** 1.6; X_ = schale(a, 0.170, 0.226, 1.62, stirn, nz=4); a.rohr(X_[0], 0.0065, 'gold', 6)
[a.dreh([(0, 0), (0.026, 0.004), (0.024, 0.014), (0.012, 0.022), (0, 0.024)], 'gold', 12, T(s * 0.122, -0.005, 0.146, 0, 0, s * pi / 2)) for s in (-1, 1)]; [a.dreh([(0, -0.013), (0.013, 0), (0, 0.013)], 'seele', 8, T(s * 0.040, -0.118, 0.149)) for s in (-1, 1)]
for s in (-1, 1):
    for z in range(2):
        for i in range(4): w = s * (0.30 + 0.17 * i); t_ = 0.34 + 0.22 * z; r = bug(w, t_) + 0.001; a.dreh([(0.0052, -0.002), (0.0, 0.0022)], 'knopf', 6, T(r * math.sin(w), -HS * r * math.cos(w), 0.018 + 0.110 * t_, w, pi / 2))
a.rohr([(0, HS * 0.122 * math.cos(w), 0.150 + 0.143 * math.sin(w)) for w in (pi * (0.0 + 0.80 * i / 12) for i in range(13))][::-1], 0.0085, 'gold', 6); a.dreh([(0.022, 0.0), (0.027, 0.012), (0.019, 0.034), (0.023, 0.040)], 'gold', 10, T(0, 0.030, 0.278))
for i in range(13): u = (i - 6) / 6; h = 0.10 * (1 - 0.35 * u * u) * (1 + 0.12 * r_.uniform(-1, 1)); a.rohr(kurve([(0.004 * u, 0.030, 0.310), (0.020 * u, 0.050, 0.345 + h * 0.45), (0.050 * u, 0.115, 0.345 + h * 0.60), (0.066 * u, 0.185, 0.300 + h * 0.30), (0.060 * u, 0.225, 0.215 - 0.03 * abs(u)), (0.050 * u, 0.235 + 0.02 * r_.random(), 0.150 + 0.05 * r_.random())], 3), [0.007, 0.018, 0.022, 0.020, 0.014, 0.003], 'pl_rot', 6, zu=0.25 + 0.5 * r_.random())
a.lage = M.Identity(4)
if __name__ == '__main__': fertig('SD', 'sd', 2048)
