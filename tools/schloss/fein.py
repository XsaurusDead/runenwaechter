# Feine Formen für die Schloss-Möbel: runde Profile, Polster mit Knopfheftung, Stoff mit Falten, Flechtwerk, Kordeln, Nieten, Perlstäbe.
# Setzt auf werk.py und stoffe.py auf und macht deren Grundformen rund: TOL ist die erlaubte Abweichung eines Kreises in Metern (kleiner = feiner).
from stoffe import *
from mathutils import Quaternion
# Zwei Feinheiten aus denselben Bauplänen: MOBIL=1 baut die Fassung für die Brille mit weniger Ecken (eigene Bildlage, keine Risse wie beim nachträglichen Ausdünnen).
noise.seed_set(11)   # noise_vector hängt sonst von der Uhrzeit ab, und kein Bau gliche dem anderen
TOL = float(os.environ.get('TOL', '0.0008')); M1 = M.Identity(4); MOBIL = bool(os.environ.get('MOBIL')); K = 1.0; TF = 1.0
def stufe(pc=1.0, mobil=0.5):   # Feinheit der folgenden Bausteine: Anteil der Unterteilungen; die erlaubte Abweichung der Kreise wächst im Quadrat
    global K, TF; K = mobil if MOBIL else pc; TF = 1 / K ** 2.6
def teil(n, mind=1): return max(mind, round(n * K))
def ecken(r, n=8, hoch=64): return max(max(4, round(n * (0.25 + 0.75 * K))), min(hoch, math.ceil(pi / math.acos(max(0.3, 1 - TOL * TF / max(r, 1e-4))))))   # moebel.py stellt fein.TOL für kleine Stücke um
_kurve = kurve
def kurve(P, n=6): return _kurve(P, teil(n))
def rundung(P, grenze=50, zu=False, dichte=13, ab=0.07):
    """Profil aus wenigen Punkten: sanfte Knicke werden Bögen, scharfe Ecken bleiben scharf und bekommen eine schmale Fase"""
    P = [V((p[0], p[1])) for p in P]; k = len(P)
    if k < 3: return [tuple(p) for p in P]
    def richt(a, b): d = b - a; return d.normalized() if d.length > 1e-9 else V((0, 0))
    S = []; W = []
    for i in range(k):
        if not zu and i in (0, k - 1): S.append(True); W.append(0); continue
        a, c = richt(P[i - 1], P[i]), richt(P[i], P[(i + 1) % k]); w = math.degrees(math.acos(max(-1, min(1, a.dot(c))))); S.append(w > grenze); W.append(w)
    A = []
    for i in range(k if zu else k - 1):
        p, q = P[i], P[(i + 1) % k]; l = (q - p).length; j = (i + 1) % k; ta = richt(P[i - 1], P[j]) if not S[i] else richt(p, q); tb = richt(p, P[(j + 1) % k]) if not S[j] else richt(p, q); w = (0 if S[i] else W[i] / 2) + (0 if S[j] else W[j] / 2); n = max(1, min(6, round(w * K / dichte)))
        d0 = min(l * ab, 0.006) if S[i] and W[i] > grenze else 0; d1 = min(l * ab, 0.006) if S[j] and W[j] > grenze else 0; X = []
        for t in ([k_ / n for k_ in range(n)] + [1]):
            t2, t3 = t * t, t ** 3; X.append(p * (2 * t3 - 3 * t2 + 1) + ta * l * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + tb * l * (t3 - t2))
        if d0: X[0] = p + richt(p, X[1]) * d0
        if d1: X[-1] = q + richt(q, X[-2]) * d1
        A += X if (d1 or (not zu and i == k - 2)) else X[:-1]
    B = []; [B.append(tuple(x)) for x in A if not B or (x - V(B[-1])).length > 1e-6]; return B
# ---- Eigene Abwicklung: Rohre, Drehkörper, Leisten und Flächen bekommen je ein zusammenhängendes Bildstück (die Automatik zerschnitte jedes Rohr in ein halbes Dutzend Streifen)
class Ecke(tuple):   # Punkt der Bildlage G, der zusätzlich seine Stelle in der eigenen Abwicklung (Meter) trägt
    ab = None
def abwicklung(b, F):
    """merkt sich je Flächenecke die Stelle in Metern; F(Fläche) -> [(u, v), …] in der Reihenfolge ihrer Ecken"""
    l = b.loops.layers.uv.get('AB') or b.loops.layers.uv.new('AB'); b.faces.ensure_lookup_table()
    for f in b.faces:
        w = F(f)
        if w:
            for o, (u, v) in zip(f.loops, w): o[l].uv = (u + 1000, v)
_quader, _nimm, _netz = Bau.quader, Bau.nimm, Bau.netz
def nimm(s, bm, mat, lage=None, zu=None, glatt=True):
    l = bm.loops.layers.uv.get('AB'); n0 = len(s.G); W = [[tuple(q[l].uv) if q[l].uv[0] > 500 else None for q in f.loops] for f in bm.faces] if l else None; um = (s.lage @ (lage if lage is not None else M1)).determinant() < 0; _nimm(s, bm, mat, lage, zu, glatt)
    if W:
        for i, w in enumerate(W):
            if w[0] is None: continue
            w = w[::-1] if um else w; g = []
            for p, x in zip(s.G[n0 + i], w): e = Ecke(p); e.ab = (x[0] - 1000, x[1]); g.append(e)
            s.G[n0 + i] = g
    return s
def netz(s):
    import numpy as np; o = _netz(s); me = o.data; l = me.uv_layers.new(name='AB'); W = np.array([(e.ab if getattr(e, 'ab', None) else (-9999.0, 0.0)) for g in s.G for e in g], np.float32); l.data.foreach_set('uv', W.ravel()); me.uv_layers.active = me.uv_layers['UVMap']; return o
Bau.nimm, Bau.netz = nimm, netz
def stueck(a, fn):   # alles, was fn baut, gilt als ein kleines Stück: gleiche Stücke teilen sich wenige Bildstellen (Perlen, Nieten, Kettenglieder)
    if a.blatt >= 0: fn(); return
    a.blatt = a.bn; a.bn += 1; fn(); a.blatt = -1
def laengen(X):   # mittlere Schrittweite zwischen den Spalten eines Punktgitters, aufsummiert
    n = len(X[0]); A = [0.0]
    for i in range(n - 1): A.append(A[-1] + max(1e-5, sum((r[i + 1] - r[i]).length for r in X) / len(X)))
    return A
def gitter(b, X, zu_u=False, zu_v=False, deckel=True):
    """Bildlage für ein Gitter X[Reihe][Spalte] aus Ecken; Flächen, die nicht zum Gitter gehören (Deckel), werden flach daneben gelegt"""
    P = [[v.co.copy() for v in r] + ([r[0].co.copy()] if zu_u else []) for r in X]; P = P + ([P[0]] if zu_v else []); U = laengen(P); W_ = laengen([list(c) for c in zip(*P)]); wo = {v: (j, i) for j, r in enumerate(X) for i, v in enumerate(r)}; nu, nv = len(X[0]), len(X); ab = [0.0]
    def F(f):
        K = [wo.get(v) for v in f.verts]
        if None in K or len({k[0] for k in K}) == 1:
            if None in K and len(K) == 3:   # Fächer der Spitze: hängt am Rand des Streifens
                R_ = [k for k in K if k]; is_ = [k[1] for k in R_]; I = [(nu if zu_u and k and k[1] == 0 and max(is_) > 1 else k[1]) if k else None for k in K]; j = R_[0][0]; m = sum(U[i] for i in I if i is not None) / 2; d = (f.verts[K.index(None)].co - P[j][min(is_)]).length; return [(U[i], W_[k[0]]) if k else (m, W_[j] + (-d if j == 0 else d)) for i, k in zip(I, K)]
            f.normal_update(); n = f.normal if f.normal.length > 0.1 else V((0, 0, 1)); q_ = n.to_track_quat('Z', 'Y').inverted(); Q = [q_ @ v.co for v in f.verts]; x0 = min(p.x for p in Q); y0 = min(p.y for p in Q); ab[0] += 50; return [(U[-1] + ab[0] + (p.x - x0), p.y - y0) for p in Q]   # Deckel: eigenes flaches Stück
        I = [k[1] for k in K]; J = [k[0] for k in K]
        if zu_u and max(I) == nu - 1 and min(I) == 0 and nu > 2: I = [nu if i == 0 else i for i in I]
        if zu_v and max(J) == nv - 1 and min(J) == 0 and nv > 2: J = [nv if j == 0 else j for j in J]
        return [(U[i], W_[j]) for i, j in zip(I, J)]
    abwicklung(b, F); return b
def dreh(s, profil, mat, n=None, lage=None, zu=None, kante=None, rau=0.0, bogen=None, streck=1.0, innen=False, hart=False, eckig=False):
    """wie werk.dreh, aber rund: Eckenzahl nach Größe (eckig=True behält n), kante(Winkel) -> Faktor"""
    p = list(profil) if hart else rundung(profil); p = [(max(0.0, r), z) for r, z in p]
    if K < 0.75:
        g = max(max(r for r, _ in p), 0.004); n = max(5, round(n * 0.62)) if n and eckig else n
        if len(p) > 3: p = [p[i] for i in duenner([(r, z, 0) for r, z in p], min(0.0035, g * 0.055))]
    m = n if eckig else ecken(max(r for r, _ in p), 8 if not kante else (n or 8)); return koerper_dreh(s, p, mat, m, lage, zu, kante, rau, bogen, streck, innen)
def koerper_dreh(s, p, mat, m=16, lage=None, zu=None, kante=None, rau=0.0, bogen=None, streck=1.0, innen=False):
    fluss = sum((r0 + r1) ** 2 * (z1 - z0) for (r0, z0), (r1, z1) in zip(p, p[1:]))
    if fluss < -1e-6 and not innen: p = p[::-1]
    if bogen: m = max(3, math.ceil(m * abs(bogen[1] - bogen[0]) / tau))
    b = bmesh.new(); a0, a1 = bogen or (0, tau); g = m + 1 if bogen else m; k = (lambda i: kante(tau * i / m)) if kante else (lambda i: 1); R = []; S = [0.0]; [S.append(S[-1] + math.hypot(r1 - r0, z1 - z0)) for (r0, z0), (r1, z1) in zip(p, p[1:])]; rm = max(r for r, _ in p); l = b.loops.layers.uv.new('AB')
    for r, z in p: R.append([b.verts.new((0, 0, z))] if r < 1e-4 else [b.verts.new((r * k(i) * math.cos(a0 + (a1 - a0) * i / m), r * k(i) * math.sin(a0 + (a1 - a0) * i / m) * streck, z)) for i in range(g)])
    for j, (A, B) in enumerate(zip(R, R[1:])):
        for i in range(m):
            h = (i + 1) % g; w = []; E = []
            for v, jj, ii in ((A[i % len(A)], j, i if len(A) > 1 else i + 0.5), (A[h % len(A)], j, i + 1), (B[h % len(B)], j + 1, i + 1 if len(B) > 1 else i + 0.5), (B[i % len(B)], j + 1, i)):
                if v not in w: w.append(v); E.append(((ii / m - 0.5) * abs(a1 - a0) * max(p[jj][0], 0.35 * rm), S[jj]))
            if len(w) > 2:
                w, E = (w[::-1], E[::-1]) if innen else (w, E); f = b.faces.new(w)
                for o, e in zip(f.loops, E): o[l].uv = (e[0] + 1000, e[1])
    if rau: s.knautsch(b, rau)
    return s.nimm(b, mat, lage, zu)
def duenner(P, tol, zu=False):   # Ecken einer Linie weglassen, die weniger als tol neben der Sehne liegen (Douglas-Peucker); gibt die Nummern der bleibenden Ecken
    P = [V(p).to_3d() for p in P]; n = len(P)
    if zu and n > 6: a = max(range(n), key=lambda i: (P[i] - P[0]).length); P = P + [P[0]]; L = [0, a, n]
    else: L = [0, n - 1]
    B = set(L); offen = list(zip(L, L[1:]))
    while offen:
        i, j = offen.pop()
        if j - i < 2: continue
        d = P[j] - P[i]; l2 = d.length_squared; w, k = max(((P[m] - P[i] - d * (max(0, min(1, (P[m] - P[i]).dot(d) / l2)) if l2 > 1e-12 else 0)).length, m) for m in range(i + 1, j))
        if w > tol: B.add(k); offen += [(i, k), (k, j)]
    return sorted(b for b in B if b < n)
def rohr(s, punkte, radien, mat, n=None, lage=None, zu=None, rau=0.0, f=1.3, spitz=True, riefen=0.0, dreh=0.0, flach=1.0):
    r = max(radien) if hasattr(radien, '__len__') else radien
    if K < 0.75:
        if r < 0.0024 and mat not in ('stahl',): return s   # haarfeine Drähte und Papierspiralen sieht man in der Brille nicht
        punkte = [V(p) for p in punkte]; R = lauf(list(radien), len(punkte)) if hasattr(radien, '__len__') and len(radien) != len(punkte) else list(radien) if hasattr(radien, '__len__') else [radien] * len(punkte); zu_ = len(punkte) > 8 and (punkte[0] - punkte[-1]).length < 1e-5; I = duenner(punkte[:-1] if zu_ else punkte, max(0.0012, r * 0.16), zu_)
        if zu_: I = I + [len(punkte) - 1]
        if not zu_ and len(I) < 3 and abs(max(R) - min(R)) > 0.15 * r: I = sorted({0, len(punkte) - 1, max(range(len(R)), key=lambda i: R[i])})
        punkte, radien = [punkte[i] for i in I], [R[i] for i in I]; n = min(n, 9) if n else n
    n = n or min(20, ecken(r, 6)); n = max(4 if r < 0.012 else 5, round(n * (0.3 + 0.7 * K))) if K < 1 else n; fang = []; alt = s.nimm; s.nimm = lambda b, *k: fang.append((b, k)); _ur_rohr(s, punkte, radien, mat, n, lage, zu, rau, f, spitz, riefen, dreh, flach); del s.nimm; b, k = fang[0]
    b.verts.ensure_lookup_table(); m = len(punkte); X = [[b.verts[j * n + i] for i in range(n)] for j in range(m)]; gitter(b, X, zu_u=True); return s.nimm(b, *k)
def quader(s, gr, mat, lage=None, fase=0.05, seg=None, teil=0, **k):
    f = min(fase, min(gr) * 0.4); f = 0 if f < 0.0135 * (1 - K) or K < 1 and min(gr) < 0.012 else f; seg = 1 if K < 0.75 else seg; return _quader(s, gr, mat, lage, fase=f, seg=seg or (3 if f > 0.018 else 2 if f > 0.006 else 1), teil=teil, **k)
def leiste(s, weg, profil, mat, zu_=False, lage=None, zu=None, glatt=True, deckel=True):
    if K < 0.75:
        if len(weg) > 8: weg = [weg[i] for i in duenner([(p[0], p[1], 0) for p in weg], 0.0022, zu_)]
        if len(profil) > 4: profil = [profil[i] for i in duenner([(p[0], p[1], 0) for p in profil], 0.0022 if max(max(p) for p in profil) - min(min(p) for p in profil) > 0.05 else 0.0012, True)]
        if len(profil) < 3: return s
    fang = []; s.nimm = lambda b, *k: fang.append((b, k)); _ur_leiste(s, weg, profil, mat, zu_, lage, zu, True, deckel); del s.nimm; b, k = fang[0]; b.verts.ensure_lookup_table(); m = len(profil); X = [[b.verts[j * m + i] for i in range(m)] for j in range(len(weg))]; gitter(b, X, zu_u=True, zu_v=zu_); return s.nimm(b, *k)
_ur_rohr, _ur_leiste = Bau.rohr, Bau.leiste; _dreh = koerper_dreh
Bau.dreh, Bau.rohr, Bau.quader, Bau.leiste = dreh, rohr, quader, leiste
def gesehen(s, T_, A, p, n, m, seite, genug, dicht=False):   # wie in werk.py, aber der Abstand zum Prüfpunkt richtet sich nach der Fläche: bei Perlen und dünnen Drähten lägen 4 mm schon jenseits der Rückwand
    z = 0; Q = [m] + [m.lerp(x, 0.62) for x in p]; n = n * seite; e = max(0.0002, min(0.004, 0.2 * min((a - b).length for a, b in zip(p, p[1:] + p[:1])))); e = max(e, s.hub_ if getattr(s, 'hub_', 0) > 0.0045 else 0)   # hub_: verwundene Vierecke, siehe verdeckt_weg
    if dicht: Q += [m.lerp(x, k) for x in p + [a.lerp(b, u) for a, b in zip(p, p[1:] + p[:1]) for u in (0.25, 0.5, 0.75)] for k in (0.3, 0.8, 0.93, 0.985)]
    for a in A:
        if (a - m).dot(n) <= 0.02 * (a - m).length: continue
        for q_ in Q:
            o = q_ + n * e; d = a - o; h = T_.ray_cast(o, d.normalized(), d.length)
            if h[0] is None: z += 1; break
        if z >= genug: break
    return z
Bau.gesehen = gesehen
def kreis(r, x=0, z=0, n=None): n = n or ecken(r, 16); return [(x + r * math.cos(tau * i / n), z + r * math.sin(tau * i / n)) for i in range(n)][::-1]
def q(a, x0, x1, y0, y1, z0, z1, mat='eiche', fase=0.012, **k): return a.quader((abs(x1 - x0), abs(y1 - y0), z1 - z0), mat, T((x0 + x1) / 2, (y0 + y1) / 2, z0), fase=fase, **k)
def bogenlinie(x0, x1, z, h, n=20): return [(x0 + (x1 - x0) * i / n, z + h * math.cos((2 * i / n - 1) * pi / 2)) for i in range(n + 1)]
def genau(n): return n / K   # so viele Unterteilungen sollen am Ende wirklich herauskommen (Falten brauchen ein Vielfaches ihrer Zahl, sonst werden sie zackig)
def flaeche(a, F, nu, nv, mat, lage=None, zu=None, ringu=False, ringv=False, um=False, uv=None, knick=None):
    """glatte Fläche aus einer Funktion F(u, v) -> (x, y, z), u und v von 0 bis 1; um dreht die Schauseite; knick(i, j): Feld (i, j) in Dreiecke teilen, wahr = Kante von (i, j) nach (i + 1, j + 1)"""
    nu, nv = (nu if nu < 3 else max(6 if ringu else 2, round(nu * K))), (nv if nv < 3 else max(6 if ringv else 2, round(nv * K))); b = bmesh.new(); mu, mv = (nu if ringu else nu + 1), (nv if ringv else nv + 1); X = [[b.verts.new(F(i / nu, j / nv)) for i in range(mu)] for j in range(mv)]; l = b.loops.layers.uv.new('G') if uv else None
    for j in range(nv):
        for i in range(nu):
            i1, j1 = (i + 1) % mu, (j + 1) % mv; w = [X[j][i], X[j][i1], X[j1][i1], X[j1][i]]
            if knick:
                for d in (((0, 1, 2), (0, 2, 3)) if knick(i, j) else ((0, 1, 3), (1, 2, 3))): b.faces.new([w[k] for k in (d[::-1] if um else d)])
                continue
            w = w[::-1] if um else w
            f = b.faces.new(w)
            if uv:
                U = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; U = U[::-1] if um else U
                for o, (iu, jv) in zip(f.loops, U): o[l].uv = uv(iu / nu, jv / nv)
    gitter(b, X, ringu, ringv); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); return a.nimm(b, mat, lage, a.r.random() if zu is None else zu)
def perlen(a, P, r, mat='gold', lage=None): [stueck(a, lambda: a.dreh([(0, -r), (r * 0.95, 0), (0, r)], mat, 5 if r > 0.006 else 4, (lage or M1) @ T(*p), hart=True, eckig=True)) for p in P] if K < 0.75 else [stueck(a, lambda: a.dreh([(0, -r), (r * 0.72, -r * 0.7), (r, 0), (r * 0.72, r * 0.7), (0, r)], mat, 6, (lage or M1) @ T(*p), hart=True, eckig=True)) for p in P]
def niete(a, p, r, mat='gold', lage=None, h=0.6, n=None):
    if K < 0.75: return stueck(a, lambda: a.dreh([(r, 0), (r * 0.62, r * h * 0.86), (0, r * h)], mat, 5 if r < 0.012 else 7, (lage or M1) @ T(*p) @ T(0, 0, 0, 0, pi / 2), hart=True, eckig=True))
    return stueck(a, lambda: a.dreh([(r, 0), (r * 0.86, r * h * 0.6), (r * 0.5, r * h * 0.92), (0, r * h)], mat, n or max(6, min(10, ecken(r))), (lage or M1) @ T(*p) @ T(0, 0, 0, 0, pi / 2), hart=True, eckig=True))   # schaut nach -y
def strecke(a, b, n): a, b = V(a), V(b); return [a.lerp(b, i / max(1, n - 1)) for i in range(n)]
def kordel(a, P, r, mat, lage=None, gang=0.045, spitz=False):   # gedrehtes Seil aus zwei Strängen
    if K < 0.75: P = [V(p) for p in P]; l = sum((y - x).length for x, y in zip(P, P[1:])); s = max(1, int(len(P) * 0.05 / max(l, 1e-6))); Q = P[:-1:s] + [P[-1]]; a.rohr(Q, r * 0.98, mat, 7, lage, 0.5, spitz=spitz); return
    P = [V(p) for p in P]; L = [0]; [L.append(L[-1] + (y - x).length) for x, y in zip(P, P[1:])]; n = max(len(P), math.ceil(L[-1] / (gang / 6))); Q = []
    for i in range(n + 1):
        s = L[-1] * i / n; j = max(0, min(len(P) - 2, next((k for k in range(len(L) - 1) if L[k + 1] >= s), len(P) - 2))); Q.append(P[j].lerp(P[j + 1], (s - L[j]) / max(1e-9, L[j + 1] - L[j])))
    for ph in (0, pi):
        R = []; nn = None
        for i, p in enumerate(Q):
            t = (Q[min(i + 1, n)] - Q[max(i - 1, 0)]).normalized(); nn = (t.orthogonal() if nn is None else nn - t * nn.dot(t)).normalized(); w = tau * L[-1] * i / n / gang + ph; R.append(p + (nn * math.cos(w) + t.cross(nn) * math.sin(w)) * r * 0.5)
        a.rohr(R, r * 0.62, mat, 6, lage, 0.5, spitz=spitz)
def quaste(a, p, l=0.10, mat='gold', lage=None):   # hängende Quaste an p
    L = (lage or M1) @ T(*p); a.dreh([(0, 0), (l * 0.14, -l * 0.05), (l * 0.19, -l * 0.16), (l * 0.12, -l * 0.27), (l * 0.15, -l * 0.31)], mat, 8, L); a.dreh([(l * 0.10, -l * 0.29), (l * 0.21, -l * 0.62), (l * 0.25, -l), (0, -l * 0.97)], mat, 14, L, kante=lambda w: 1 + 0.10 * math.cos(w * 7), hart=True)
def polster(a, b, t, h, mat='stofft', lage=None, eck=0.30, voll=0.42, keder=0.009, kedermat=None, knopf=(), n=14, falten=0.004, unten=True):
    """Kissen b × t × h, Ursprung unten in der Mitte: bauchig, gerundete Ecken, Naht mit Keder, Knöpfe [(u, v), …] mit Mulden"""
    o = a.r.uniform(0, 90)
    def rand(u, v): return u * math.sqrt(max(0, 1 - eck * v * v / 2)), v * math.sqrt(max(0, 1 - eck * u * u / 2))
    def F(seite):
        def f(s, w):
            u, v = math.sin((2 * s - 1) * pi / 2), math.sin((2 * w - 1) * pi / 2); d = (max(0, 1 - abs(u) ** 3.4) * max(0, 1 - abs(v) ** 3.4)) ** voll; x, y = rand(u, v); x, y = x * b / 2, y * t / 2
            z = d * h / 2; z -= sum(0.36 * h * math.exp(-((x - ku * b / 2) ** 2 + (y - kv * t / 2) ** 2) / (0.0016 + 0.012 * min(b, t))) for ku, kv in knopf) if seite > 0 else 0
            z += d * falten * noise.noise_vector(V((x * 7 + o, y * 7, seite))).z * 2; return (x, y, h / 2 + seite * z)
        return f
    flaeche(a, F(1), n, n, mat, lage, 0.5)
    if unten: flaeche(a, F(-1), max(4, n // 2), max(4, n // 2), mat, lage, 0.5, um=True)
    if keder:
        U = []; m = max(6, n)
        for (u0, v0), (u1, v1) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            for i in range(m): s = math.sin((i / m * 2 - 1) * pi / 2) / 2 + 0.5; x, y = rand(u0 + (u1 - u0) * s, v0 + (v1 - v0) * s); U.append((x * b / 2, y * t / 2, h / 2))
        a.rohr(U + [U[0]], keder, kedermat or mat, 6, lage, 0.62, spitz=False)
    for ku, kv in knopf: a.dreh([(0.016, -0.004), (0.017, 0.003), (0.010, 0.009), (0, 0.011)], kedermat or mat, 8, (lage or M1) @ T(ku * b / 2, kv * t / 2, h - 0.36 * h - 0.0 + 0.002))
def heftung(a, F, nu, nv, tief, mat, lage=None, fein=6, um=False, rand=True):
    """Knopfheftung (Rauten) auf einer Fläche F(u, v) -> (Punkt, Normale); nu × nv Rauten, Knöpfe an den Ecken"""
    def f(s, w):
        p, n = F(s, w); x, y = s * nu, w * nv; g = abs(math.sin(pi * (x + y) / 1.0 / 1)) if False else abs(math.sin(pi * (x + y) / 2)) * abs(math.sin(pi * (x - y) / 2)); r = min(1, min(s, 1 - s) * nu * 1.3, min(w, 1 - w) * nv * 1.3) if rand else 1; return V(p) + V(n) * tief * (g ** 0.42 * 0.75 + 0.25) * (0.35 + 0.65 * r ** 0.5)
    if K < 0.75: k = max(2, 2 * math.ceil(fein * K / 2)); flaeche(a, f, genau(nu * k), genau(nv * k), mat, lage, 0.5, um=um, knick=lambda i, j: (i // k + j // k) % 2 == 0)   # Netz liegt auf den Rauten: Mulden ohne Zacken
    else: flaeche(a, f, nu * fein, nv * fein, mat, lage, 0.5, um=um)
    for i in range(1, nu):
        for j in range(1, nv):
            if (i + j) % 2 == 0: p, n = F(i / nu, j / nv); p, n = V(p), V(n).normalized(); L = M.Translation(p + n * (tief * 0.18)) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4(); a.dreh([(0.013, -0.004), (0.014, 0.003), (0.008, 0.009), (0, 0.010)], mat, 8, lage @ L if lage else L)
def tuch(a, x0, x1, z0, z1, y=0.0, falten=6, tief=0.03, mat='stofft', lage=None, raff=0.0, hoehe=0.4, nz=12, saum=None, wild=0.35, je=6, bogen=0.0, zu=0.5):
    """hängender Stoff in der x/z-Ebene mit weichen, unregelmäßigen Falten; raff zieht ihn auf der Höhe „hoehe“ (0 oben, 1 unten) zusammen; saum = Farbe des Bandes unten; bogen = Zipfel am unteren Rand"""
    r = random.Random(a.r.random()); ph = [r.uniform(-1, 1) for _ in range(falten + 2)]; am = [r.uniform(1 - wild, 1 + wild) for _ in range(falten + 2)]; nu = falten * je if K >= 0.75 else genau(falten * 4)
    def f(u, w):
        x = u * falten; i = int(min(x, falten - 1e-6)); t = x - i; aa = am[i] * (1 - t) + am[i + 1] * t; p = wild * 0.6 * (ph[i] * (1 - t) + ph[i + 1] * t); k = 1 - raff * math.exp(-((w - hoehe) / 0.22) ** 2) if raff else 1.0; g = 0.55 + 0.45 * w
        wv = math.sin(tau * (x + p * (0.3 + 0.7 * w))) * aa; wv = math.copysign(abs(wv) ** 0.85, wv); zb = z1 + (z0 - z1) * w - (bogen * abs(math.sin(pi * x)) * w if bogen else 0)
        return (x0 + (x1 - x0) * u * k if raff >= 0 else x0, y + tief * wv * g * (1.25 if raff and k < 0.8 else 1), zb)
    flaeche(a, f, nu, nz, mat, lage, zu, um=True)
    if saum: flaeche(a, lambda u, w: (lambda p: (p[0], p[1] - 0.004, p[2]))(f(u, 0.93 + 0.07 * w)), nu, 1, saum, lage, zu, um=True)
    return f
def rad(a, r, lage, mat='eisen', speichen=6, dick=None, nabe=0.18, schwung=True):   # Speichenrad, Achse z
    d = dick or r * 0.09; _dreh(a, [(r - d + d * math.cos(w), d * math.sin(w)) for w in (tau * i / 8 for i in range(9))], mat, ecken(r, 20), lage, innen=True); a.dreh([(0, -d * 1.6), (r * nabe, -d * 1.4), (r * nabe, d * 1.4), (0, d * 1.6)], mat, 10, lage)
    for i in range(speichen): w = tau * i / speichen; a.rohr(kurve([(r * nabe * 0.8 * math.cos(w), r * nabe * 0.8 * math.sin(w), 0), (r * 0.55 * math.cos(w + (0.22 if schwung else 0)), r * 0.55 * math.sin(w + (0.22 if schwung else 0)), 0), ((r - d) * math.cos(w), (r - d) * math.sin(w), 0)], 4), [d * 0.62, d * 0.42, d * 0.62], mat, 6, lage)
def schnecke(a, x, y, z, r, sx=1, mat='gold', dick=0.02, gang=1.5, lage=None, tief=None):   # aufgerollte Volute in x/z mit Auge
    n = teil(26); P = [(x + sx * r * (1 - 0.86 * t) * math.cos(t * tau * gang), y, z + r * (1 - 0.86 * t) * math.sin(t * tau * gang)) for t in (i / n for i in range(n + 1))]; a.rohr(P, [dick * (1 - 0.5 * i / n) for i in range(n + 1)], mat, 8, lage, flach=1.0); niete(a, (P[-1][0], y - dick * 0.3, P[-1][2]), dick * 0.95, mat, lage, 0.9)
def blattwerk(a, p, l, b, mat, lage=None, biegung=0.5, lappen=3):   # Akanthusblatt: wächst an p nach oben (+z), schaut nach -y, Spitze rollt vor
    def f(u, w):
        s = 2 * u - 1; br = b / 2 * max(0.02, math.sin(pi * min(1, 0.12 + 0.88 * w) ** 0.78)) * (1 + 0.20 * math.sin(w * lappen * tau - 0.6)); w2 = biegung * w * w * 2.2; r = l / max(1e-3, 2.2 * biegung); y = -(1 - math.cos(w2)) * r * 0.5 if biegung else 0; z = l * (w - 0.18 * biegung * w ** 3)
        return (s * br, y - 0.10 * b * (1 - s * s) * (1 - 0.5 * w) + 0.05 * b * abs(math.sin(s * pi * 1.5)), z)
    flaeche(a, f, 8, 10, mat, (lage or M1) @ T(*p), a.r.random(), um=False)
def zahnschnitt(a, x0, x1, y, z, h=0.03, b=0.035, tief=0.025, mat='eiche'): n = max(2, round((x1 - x0) / (b * 1.9))); s = (x1 - x0) / n; [stueck(a, lambda: q(a, x0 + s * (i + 0.5) - b / 2, x0 + s * (i + 0.5) + b / 2, y - tief, y + 0.004, z, z + h, mat, 0.004)) for i in range(n)]
def medaille(a, x, y, z, r, mat='wappen', perl=True):   # Wappen im gewölbten Goldring mit Perlenkranz
    C = kreis(r, x, z, ecken(r, 24)); a.scheibe(C, y, mat); a.leiste(C, rundung([(0.010, y + 0.02), (0.012, y - 0.012), (0.004, y - 0.030), (-r * 0.12, y - 0.026), (-r * 0.17, y - 0.004), (-r * 0.17, y + 0.02)], 70, True, 24), 'gold', zu_=True)
    if perl: n = max(12, round(tau * r / 0.026)); perlen(a, [(x + (r + 0.012) * math.cos(tau * i / n), y - 0.010, z + (r + 0.012) * math.sin(tau * i / n)) for i in range(n)], 0.0075)
def feld(a, x0, x1, z0, z1, y, mat='schnitz', holz='eiche', br=0.05, vor=0.035, wulst='gold'):   # gerahmtes Füllungsfeld mit Karniesprofil und Goldstab
    b, h = x1 - x0, z1 - z0; x = (x0 + x1) / 2; P = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)][::-1]; a.leiste(P, [(0, y + 0.02), (0, y - vor * 0.55), (-br * 0.10, y - vor * 0.86), (-br * 0.24, y - vor), (-br * 0.42, y - vor * 0.96), (-br * 0.56, y - vor * 0.72), (-br * 0.72, y - vor * 0.62), (-br * 0.90, y - vor * 0.46), (-br, y - vor * 0.10), (-br, y + 0.02)], holz, zu_=True)
    if wulst: a.leiste([(x0 + br, z0 + br), (x1 - br, z0 + br), (x1 - br, z1 - br), (x0 + br, z1 - br)][::-1], [(0.005, y + 0.008), (0.006, y - 0.006), (0.002, y - 0.015), (-0.006, y - 0.016), (-0.012, y - 0.008), (-0.012, y + 0.008)], wulst, zu_=True)
    f = br + 0.05; bb, hh = b - 2 * f, h - 2 * f; g = min(bb, hh); a.quader((bb, 0.03, hh), mat, T(x, y - 0.006, z0 + f), fase=0.013, seg=3, grav=dict(b=g, h=g, z=(hh - g) / 2))
def bogenrahmen(a, bo, y=0.0, breit=0.2, vor=0.12, mat='stein', gold_=True, tief=0.12):   # Rahmen um eine Bogenöffnung mit Wulst, Kehle und Goldstab
    if K < 0.75: P = [(0.0, y + tief), (0.0, y - vor * 0.55), (0.03, y - vor), (breit * 0.55, y - vor), (breit * 0.72, y - vor * 0.62), (breit * 0.9, y - vor * 0.62), (breit, y - vor * 0.35), (breit, y + 0.02)]
    else: P = rundung([(0.0, y + tief), (0.0, y - vor * 0.50), (breit * 0.05, y - vor * 0.78), (breit * 0.13, y - vor * 0.98), (breit * 0.22, y - vor), (breit * 0.30, y - vor * 0.86), (breit * 0.38, y - vor * 0.84), (breit * 0.44, y - vor * 0.98), (breit * 0.55, y - vor), (breit * 0.70, y - vor * 0.70), (breit * 0.78, y - vor * 0.60), (breit * 0.90, y - vor * 0.62), (breit, y - vor * 0.35), (breit, y + 0.02)], 58, True, 22)
    a.leiste(bo, P, mat)
    if gold_: a.leiste(bo, rundung([(breit * 0.55, y - vor * 0.6), (breit * 0.55, y - vor - 0.006), (breit * 0.59, y - vor - 0.015), (breit * 0.65, y - vor - 0.010), (breit * 0.69, y - vor * 0.6)], 70, True, 24), 'gold')
def knauf(a, p, r=0.022, mat='gold', lage=None): return a.dreh([(r * 1.25, 0), (r * 1.2, r * 0.16), (r * 0.45, r * 0.30), (r * 0.42, r * 0.62), (r * 0.92, r * 0.95), (r, r * 1.35), (r * 0.62, r * 1.72), (0, r * 1.82)], mat, 10, (lage or M1) @ T(*p) @ T(0, 0, 0, 0, pi / 2))
def ringgriff(a, p, r=0.03, mat='gold', lage=None): L = (lage or M1) @ T(*p); niete(a, (0, 0, 0), r * 0.62, mat, L, 0.5, 12); a.leiste(kreis(r, 0, -r * 0.92, 18), [(0.0035, -0.016), (-0.0035, -0.016), (-0.0035, -0.009), (0.0035, -0.009)], mat, zu_=True, lage=L @ T(0, 0, 0, 0, 0.0))
def fuss(a, x, y, h=0.10, r=0.05, mat='gold'): a.dreh([(r * 0.62, 0), (r * 0.98, h * 0.16), (r, h * 0.36), (r * 0.72, h * 0.58), (r * 0.46, h * 0.66), (r * 0.62, h * 0.74), (r * 0.66, h * 0.84), (r * 0.52, h * 0.90), (r * 0.60, h)], mat, 12, T(x, y, 0))
def fuesse(a, b, t, h=0.10, r=0.06): [fuss(a, sx * b, sy * t, h, r) for sx in (-1, 1) for sy in (-1, 1)]
def tatze(a, w, r0, r1, h, mat='eiche', lage=None, dick=0.035):   # geschwungenes Tischbein mit Klaue, nach außen in Richtung w
    c, s = math.cos(w), math.sin(w); P = kurve([(r0 * c, r0 * s, h), (r0 * 1.35 * c + 0.0, r0 * 1.35 * s, h * 0.86), ((r0 + (r1 - r0) * 0.62) * c, (r0 + (r1 - r0) * 0.62) * s, h * 0.40), (r1 * 0.95 * c, r1 * 0.95 * s, h * 0.12), (r1 * 1.06 * c, r1 * 1.06 * s, dick * 0.7)], 5); a.rohr(P, [dick * 0.9, dick * 1.35, dick * 0.95, dick * 0.85, dick * 1.1], mat, 10, lage)
    for d in (-0.5, 0, 0.5): a.rohr(kurve([(r1 * c, r1 * s, dick * 0.95), ((r1 + dick * 1.3) * math.cos(w + d * 0.32), (r1 + dick * 1.3) * math.sin(w + d * 0.32), dick * 0.85), ((r1 + dick * 2.1) * math.cos(w + d * 0.42), (r1 + dick * 2.1) * math.sin(w + d * 0.42), 0.006)], 3), [dick * 0.55, dick * 0.46, dick * 0.10], 'gold', 6, lage)
def buch(a, b, t, h, mat, lage=None, seiten='papier', gold=True):   # liegendes Buch b × t × h, Rücken bei -x
    L = lage or M1; q_ = lambda x0, x1, y0, y1, z0, z1, m, f: a.quader((x1 - x0, y1 - y0, z1 - z0), m, L @ T((x0 + x1) / 2, (y0 + y1) / 2, z0), fase=f, seg=1); d = min(0.006, h * 0.12); q_(-b / 2, b / 2, -t / 2, t / 2, 0, d, mat, 0.002); q_(-b / 2, b / 2, -t / 2, t / 2, h - d, h, mat, 0.002); q_(-b / 2 + 0.006, b / 2 - 0.007, -t / 2 + 0.006, t / 2 - 0.006, d, h - d, seiten, 0)
    a.rohr([(-b / 2 + 0.002, -t / 2, h / 2), (-b / 2 + 0.002, t / 2, h / 2)], h * 0.52, mat, 10, L, flach=0.55, spitz=False)
    if gold: [a.rohr([(-b / 2 + 0.002, y - 0.004, h / 2), (-b / 2 + 0.002, y + 0.004, h / 2)], h * 0.55, 'gold', 10, L, flach=0.60, spitz=False) for y in (-t * 0.30, t * 0.30)]

# ---- Backen mit den eigenen Abwicklungen; sonst wie werk.backe
def backe(gruppe, kante=4096, rand=5, proben=(6, 2, 2), je=14):
    import numpy as np, collections; from bpy_extras.mesh_utils import mesh_linked_uv_islands
    glutkante = kante // 2; t0 = time.time(); O = [b.o for b in BAUTEN if b.o]; vl = bpy.context.view_layer
    for o in O: o.location = (0, 0, 0)
    bpy.ops.object.select_all(action='DESELECT'); eigen = {}
    for b in BAUTEN:
        o = b.o; o.select_set(True); vl.objects.active = o; me = o.data; W = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['AB'].data.foreach_get('uv', W); eigen[b.name] = W.reshape(-1, 2); me.uv_layers['UVMap'].active = True
        for q_ in me.polygons: q_.select = bool(eigen[b.name][q_.loop_start, 0] < -9000)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0.6, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); print(f'Automatik {time.time() - t0:.0f}s', flush=True); eff = 0; zahl = 0; vorbild, folgt, fremd = {}, [], []; rz = random.Random(5)
    def flaechen(a, me): return np.array([0.5 * sum(a[k][0] * a[k2][1] - a[k2][0] * a[k][1] for k, k2 in zip(r, r[1:] + r[:1])) for r in (list(range(p.loop_start, p.loop_start + p.loop_total)) for p in me.polygons)])
    for b in BAUTEN:   # alle Inseln auf Meter bringen, dann mit der gewünschten Schärfe strecken
        me = b.o.data; l = me.uv_layers['UVMap'].data; a = np.empty(len(l) * 2, np.float32); l.foreach_get('uv', a); a = a.reshape(-1, 2); E = eigen[b.name]; m = E[:, 0] > -9000; a[m] = E[m]; l.foreach_set('uv', a.ravel()); VZ = flaechen(a.tolist(), me); FL = np.abs(VZ); K = b.mehr.get('dichte', 1.0); d = me.attributes['dichte'].data; e0 = eff; bl = me.attributes['blatt'].data; g = {}
        for insel in mesh_linked_uv_islands(me):
            fl = [me.polygons[i].area for i in insel]; S = sum(fl) or 1e-9; k = K * sum(d[i].value * f for i, f in zip(insel, fl)) / S; k *= math.sqrt(S / max(1e-12, float(FL[insel].sum()))); ny = sum(me.polygons[i].normal.y * f for i, f in zip(insel, fl)) / S; k *= b.mehr.get('rueck', 1.0) if ny > 0.55 else 1; mitte = np.mean([a[me.polygons[i].loop_start] for i in insel], 0); k = np.array([-k if float(sum(VZ[i] for i in insel)) < 0 else k, k], np.float32); frei = bl[insel[0]].value < 0
            for i in insel: p = me.polygons[i]; a[p.loop_start:p.loop_start + p.loop_total] = (a[p.loop_start:p.loop_start + p.loop_total] - mitte) * k
            if frei: eff += float(FL[insel].sum()) * float(k[1]) ** 2; zahl += 1
        l.foreach_set('uv', a.ravel()); print(f'  {b.name:20s} {eff - e0:6.1f} m² gewichtet', flush=True); [g.setdefault(q_.value, []).append(i) for i, q_ in enumerate(bl) if q_.value >= 0]
        for nr, fl in g.items():
            if nr in b.mehr.get('folge', ()): fremd.append((b, fl, *b.mehr['folge'][nr])); continue   # Bildteilung nach Lage und Kachelware (tools/ebenen/dorf/teilen.py)
            art = (tuple(b.stoffe[me.polygons[i].material_index] for i in fl[::max(1, len(fl) // 4)]), tuple(me.polygons[i].loop_total for i in fl)); V_ = vorbild.setdefault(art, [])   # Fläche für Fläche gleich viele Ecken, sonst bliebe eine Ecke unverteilt und zöge einen Splitter quer durchs Bild
            if len(V_) < je: V_.append((b, fl)); zahl += 1
            else: folgt.append((b, fl, V_[rz.randrange(je)]))
    weg_ = collections.defaultdict(set); [weg_[b.name].update(fl) for b, fl, _ in folgt]; [weg_[z[0].name].update(z[1]) for z in fremd]
    for b in BAUTEN: [(setattr(q_, 'select', i not in weg_[b.name]), setattr(q_, 'hide', i in weg_[b.name])) for i, q_ in enumerate(b.o.data.polygons)]   # ausblenden: Abwählen allein reicht dem Packer nicht
    print(f'{zahl} Inseln, {len(folgt) + len(fremd)} geteilte Stücke, {time.time() - t0:.0f}s', flush=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=rand / kante, margin_method='FRACTION', rotate=True, scale=True, shape_method='CONCAVE' if os.environ.get('GENAU') else 'AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    for b in BAUTEN: b.o.data.polygons.foreach_set('hide', [False] * len(b.o.data.polygons)); b.o.data.vertices.foreach_set('hide', [False] * len(b.o.data.vertices)); b.o.data.edges.foreach_set('hide', [False] * len(b.o.data.edges))
    for b, fl, (c, fc) in folgt:
        u, w, P, Q = b.o.data.uv_layers['UVMap'].data, c.o.data.uv_layers['UVMap'].data, b.o.data.polygons, c.o.data.polygons
        for i, j in zip(fl, fc):
            for k in range(min(P[i].loop_total, Q[j].loop_total)): u[P[i].loop_start + k].uv = w[Q[j].loop_start + k].uv
    if fremd:
        uvs = {b.name: (lambda a, b=b: (b.o.data.uv_layers['UVMap'].data.foreach_get('uv', a), a.reshape(-1, 2))[1])(np.empty(len(b.o.data.loops) * 2, np.float32)) for b in BAUTEN}
        for b, _, c, von, nach in fremd: uvs[b.name][nach] = uvs[c.name][von]
        draussen = {n: a.copy() for n, a in uvs.items()}
        for b, _, c, von, nach in fremd: draussen[b.name][nach] += 4.0   # beim Backen neben dem Bild: nur die Vorbilder malen, sonst mischen sich die Stücke
        for b in BAUTEN: b.o.data.uv_layers['UVMap'].data.foreach_set('uv', draussen[b.name].ravel())
    b = BAUTEN[0]; me = b.o.data; a = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['UVMap'].data.foreach_get('uv', a); schaerfe = math.sqrt(np.abs(flaechen(a.reshape(-1, 2).tolist(), me)).sum() / sum(p.area for p in me.polygons)) * kante; print(f'Bildlage fertig {time.time() - t0:.0f}s, gewichtet {eff:.0f} m², {schaerfe:.0f} Bildpunkte je Meter ({b.name})', flush=True)
    for i, o in enumerate(O): o.location = (i * 60.0, 0, 0); o.data.uv_layers.remove(o.data.uv_layers['AB']); o.data.uv_layers['UVMap'].active = True
    ST = {s for b in BAUTEN for s in b.stoffe}; B = {}
    import hashlib; kenn = hashlib.sha1()   # Fingerabdruck von Netz und Bildlage: ein abgebrochener Lauf übernimmt mit WEITER=1 fertige Bilder nur bei genau gleicher Lage
    for b in BAUTEN: me = b.o.data; a = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['UVMap'].data.foreach_get('uv', a); kenn.update(a.tobytes()); a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); kenn.update(a.tobytes())
    kenn = f'{kenn.hexdigest()} {kante}'; print('Lage', kenn, flush=True)
    lage = {'namen': np.array(sorted(ST))}   # Stoff und Mitte jeder Fläche (Achsen wie im Kit), für glutrand.py
    for b in BAUTEN:
        me = b.o.data; me.calc_loop_triangles(); n_ = len(me.loop_triangles); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); ec = np.empty(n_ * 3, np.int32); me.loop_triangles.foreach_get('vertices', ec); mi = np.empty(n_, np.int32); me.loop_triangles.foreach_get('material_index', mi)
        co = co.reshape(-1, 3)[ec].reshape(-1, 3, 3); lage[b.name + '|ecken'] = np.stack([co[..., 0], co[..., 2], -co[..., 1]], -1); lage[b.name + '|stoff'] = np.array([int(np.searchsorted(lage['namen'], q)) for q in b.stoffe], np.int32)[mi]
    np.savez_compressed(f'{ZIEL}/{gruppe}_stoff.npz', **lage)
    if os.environ.get('NURLAGE'): sys.exit(0)
    for art, k, nr, typ, p in (('farbe', kante, 1, 'EMIT', proben[0]), ('relief', kante, 0, 'NORMAL', proben[1]), ('glut', glutkante, 2, 'EMIT', proben[2])):
        pf = f'{ZIEL}/{gruppe}_{art}.png'
        if os.environ.get('WEITER') and os.path.exists(pf) and os.path.exists(pf + '.lage') and open(pf + '.lage').read() == kenn: B[art] = im = bpy.data.images.load(pf); im.colorspace_settings.name = 'Non-Color' if art == 'relief' else 'sRGB'; print(f'{art} übernommen', flush=True); continue
        if os.path.exists(pf + '.lage'): os.remove(pf + '.lage')
        im = bpy.data.images.new(gruppe + '_' + art, k, k, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color' if art == 'relief' else 'sRGB'; B[art] = im
        for n in ST:
            m = STOFFE[n]; weg(m, nr); t = m.node_tree; q_ = t.nodes.get('backziel') or t.nodes.new('ShaderNodeTexImage'); q_.name = 'backziel'; q_.image = im; q_.select = True; t.nodes.active = q_
        SC.cycles.samples = p; SC.render.bake.margin = rand; SC.render.bake.margin_type = 'EXTEND'; SC.render.bake.use_clear = True; t1 = time.time()
        bpy.ops.object.bake(type=typ, margin=rand, use_clear=True, normal_space='TANGENT', uv_layer='UVMap'); im.filepath_raw = f'{ZIEL}/{gruppe}_{art}.png'; im.file_format = 'PNG'; im.save(); open(pf + '.lage', 'w').write(kenn); print(f'{art} gebacken {time.time() - t1:.0f}s', flush=True)
    for n in ST: weg(STOFFE[n], 0)
    if fremd: [b.o.data.uv_layers['UVMap'].data.foreach_set('uv', uvs[b.name].ravel()) for b in BAUTEN]
    for o in O: o.location = (0, 0, 0)
    return B
import stoffe as _st; _st.backe = backe
