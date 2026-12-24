"""Werkzeug für die Bilderwelten des Schlosses: kleine Schaukästen hinter einem Rahmen, ein Netz je Bild (gelesen von v2/js/zauberbilder.js).
Maße in Metern, Bildmitte im Ursprung, Betrachter vor +z, die Welt liegt bei z < 0. Farben als Hex (sRGB), gerechnet wird linear.
Jede Szene wird je Fassung neu gebaut (D.f = Feinheit): pc nah, q (Quest nah, PC fern), qf (Quest fern)."""
import json, math, os, struct
import numpy as np
TAU = 2 * math.pi
FEST, GLUT, FLUSS, FAHNE, RAUCH, FUNKE, FENSTER, WIND, LINIE, STERN, GOLD, KRISTALL, STAUB, HIMMEL, LACK, MAUER, SCHINDEL, HOLZ = range(18)
class D: f = 1.0; name = 'pc'
V = lambda *a: np.array(a, float)
def lin(h):
    if not isinstance(h, str): return np.asarray(h, float)
    c = np.array([int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def nseg(n, m=3): return max(m, int(round(n * (0.35 + 0.65 * D.f) if D.f < 1 else n)))
def stufe(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def misch(a, b, t): return lin(a) * (1 - np.asarray(t)[..., None]) + lin(b) * np.asarray(t)[..., None]
def rot(x=0, y=0, z=0):
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def rausch(P, f=1.0, saat=0, okt=3):
    """glattes Rauschen, etwa -1 bis 1"""
    r = np.random.default_rng(saat); o = np.zeros(P.shape[:-1]); g = 1.0; s = 0.0
    for _ in range(okt):
        A = r.normal(size=(6, 3)); A *= f / np.linalg.norm(A, axis=1, keepdims=True); ph = r.uniform(0, TAU, 6); q = P @ A.T + ph; o += g * np.sin(q + 1.2 * np.sin(q[..., ::-1] * 0.8 + ph)).mean(-1); s += g; g *= 0.5; f *= 2.1
    return o / s * 1.8

class Netz:
    def __init__(s, P, F, C, N=None, G=0.0):
        s.P = np.asarray(P, float).reshape(-1, 3); s.F = np.asarray(F, int).reshape(-1, 3); n = len(s.P); s.C = np.broadcast_to(lin(C), (n, 3)).copy(); s.G = np.broadcast_to(np.asarray(G, float), n).copy(); s.N = normalen(s.P, s.F) if N is None else np.asarray(N, float).copy()
    def kopie(s): return Netz(s.P.copy(), s.F.copy(), s.C.copy(), s.N.copy(), s.G.copy())
    def dreh(s, x=0, y=0, z=0): R = rot(x, y, z); s.P = s.P @ R.T; s.N = s.N @ R.T; return s
    def um(s, p, x=0, y=0, z=0): return s.rueck(*(-V(*p))).dreh(x, y, z).rueck(*p)
    def rueck(s, x=0, y=0, z=0): s.P = s.P + V(x, y, z); return s
    def gross(s, x, y=None, z=None):
        k = V(x, x if y is None else y, x if z is None else z); s.P = s.P * k; s.N = s.N / k; s.N /= np.maximum(np.linalg.norm(s.N, axis=1, keepdims=True), 1e-9)
        if np.prod(k) < 0: s.F = s.F[:, ::-1]
        return s
    def farbe(s, fn): s.C = np.clip(fn(s.P, s.N, s.C), 0, 4); return s
    def koerner(s, st=0.12, f=40, saat=1): s.C = s.C * (1 + st * rausch(s.P, f, saat, 2)[:, None]); return s
    def glanz(s, g): s.G[:] = g; return s
    def __add__(s, o): return verbinde([s, o])
def verbinde(L):
    L = [m for m in L if m is not None and len(m.F)]; o = np.cumsum([0] + [len(m.P) for m in L]); return Netz(np.concatenate([m.P for m in L]), np.concatenate([m.F + k for m, k in zip(L, o)]), np.concatenate([m.C for m in L]), np.concatenate([m.N for m in L]), np.concatenate([m.G for m in L]))
def normalen(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def kantig(m):
    """jede Fläche mit eigenen Ecken"""
    P = m.P[m.F].reshape(-1, 3); F = np.arange(len(P)).reshape(-1, 3); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); C = np.repeat(m.C[m.F].mean(1), 3, 0); return Netz(P, F, C, np.repeat(n, 3, 0), np.repeat(m.G[m.F].mean(1), 3))

# ---------------------------------------------------------------- Grundformen
def gitter(fn, nu, nv, farbe='#ffffff', G=0.0, zu=False):
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); P = np.asarray(fn(u, v), float).reshape(-1, 3); i = np.arange(nu)[:, None] * (nv + 1) + np.arange(nv)[None]; i = i.ravel(); F = np.concatenate([np.stack([i, i + nv + 1, i + 1], 1), np.stack([i + 1, i + nv + 1, i + nv + 2], 1)])
    N = normalen(P, F)
    if zu: a, b = N[:nv + 1].copy(), N[-(nv + 1):].copy(); q = a + b; q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9); N[:nv + 1] = N[-(nv + 1):] = q
    return Netz(P, F, farbe(P, N) if callable(farbe) else farbe, N, G)
def kugel(r, c=(0, 0, 0), farbe='#ffffff', n=16, m=10, G=0.0):
    r = np.broadcast_to(np.asarray(r, float), 3); q = gitter(lambda u, v: np.stack([np.cos(u * TAU) * np.sin(v * math.pi), np.cos(v * math.pi), np.sin(u * TAU) * np.sin(v * math.pi)], -1), nseg(n, 5), nseg(m, 3), farbe, G)
    q.N = q.P.copy(); q.F = q.F; k = np.einsum('ij,ij->i', np.cross(q.P[q.F[:, 1]] - q.P[q.F[:, 0]], q.P[q.F[:, 2]] - q.P[q.F[:, 0]]), q.P[q.F].mean(1)).sum(); q.F = q.F if k > 0 else q.F[:, ::-1]; return q.gross(*r).rueck(*c)
def dreh(prof, farbe='#ffffff', n=16, G=0.0, a0=0.0, a1=TAU):
    """Drehkörper um y; prof: [(Radius, Höhe)] von unten nach oben"""
    prof = np.asarray(prof, float); t = np.linspace(0, len(prof) - 1, len(prof)); n = nseg(n, 5); P = []; zu = a1 - a0 > TAU - 1e-6
    m = gitter(lambda u, v: np.stack([np.cos(a0 + u * (a1 - a0)) * np.interp(v * (len(prof) - 1), t, prof[:, 0]), np.interp(v * (len(prof) - 1), t, prof[:, 1]), -np.sin(a0 + u * (a1 - a0)) * np.interp(v * (len(prof) - 1), t, prof[:, 0])], -1), n, len(prof) - 1, farbe, G, zu)
    return m
def linie(pts, n=8):
    """weiche Kurve durch die Punkte (Catmull-Rom)"""
    p = np.asarray(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(o + [p[-1]])
def rohr(pts, r, farbe='#ffffff', n=8, G=0.0, deckel=True, flach=1.0):
    """Schlauch entlang der Punkte; r: Zahl oder Funktion(0…1)"""
    p = np.asarray(pts, float); k = len(p); T = np.gradient(p, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); n = nseg(n, 4); a = np.linspace(0, TAU, n + 1); h = V(0, 1, 0) if abs(T[0][1]) < 0.9 else V(1, 0, 0); P = []; R = [r(t) if callable(r) else r for t in np.linspace(0, 1, k)]; B = np.cross(T[0], h); B /= np.linalg.norm(B)
    for i in range(k): B = B - T[i] * (B @ T[i]); B /= max(np.linalg.norm(B), 1e-9); Q = np.cross(T[i], B); P.append(p[i] + R[i] * (np.cos(a)[:, None] * B + np.sin(a)[:, None] * Q * flach))
    P = np.concatenate(P); i = (np.arange(k - 1)[:, None] * (n + 1) + np.arange(n)[None]).ravel(); F = np.concatenate([np.stack([i, i + 1, i + n + 1], 1), np.stack([i + 1, i + n + 2, i + n + 1], 1)]); N = normalen(P, F); N = N.reshape(k, n + 1, 3); q = N[:, 0] + N[:, -1]; q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9); N[:, 0] = N[:, -1] = q; N = N.reshape(-1, 3)
    if deckel:
        for e, s in ((0, -1), (k - 1, 1)):
            if R[e] < 1e-4: continue
            o = len(P); P = np.vstack([P, p[e] + T[e] * s * R[e] * 0.35]); N = np.vstack([N, T[e] * s]); j = e * (n + 1) + np.arange(n); F = np.vstack([F, np.stack([j + 1, j, np.full(n, o)], 1) if s < 0 else np.stack([j, j + 1, np.full(n, o)], 1)])
    return Netz(P, F, farbe, N, G)
def kasten(g, c=(0, 0, 0), farbe='#ffffff', fase=0.0, G=0.0):
    x, y, z = np.asarray(g, float) / 2; f = min(fase, x * 0.9, y * 0.9, z * 0.9); P, F = [], []
    if f <= 0 or D.f < 0.5: f = 0
    for ax in range(3):
        for s in (1, -1):
            u, v = [(1, 2), (2, 0), (0, 1)][ax]; h = [x, y, z]; q = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): e = [0, 0, 0]; e[ax] = s * h[ax]; e[u] = a * (h[u] - f); e[v] = b * (h[v] - f); q.append(e)
            o = len(P); P += q; F += [[o, o + 1, o + 2], [o, o + 2, o + 3]] if s > 0 else [[o, o + 2, o + 1], [o, o + 3, o + 2]]
    m = Netz(P, F, farbe, None, G)
    if f:   # Fasen: Quader aus der konvexen Hülle
        from scipy.spatial import ConvexHull
        Q = np.array(P); H = ConvexHull(Q); F = H.simplices.copy(); n = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); w = np.einsum('ij,ij->i', n, H.equations[:, :3]) < 0; F[w] = F[w][:, ::-1]; m = kantig(Netz(Q, F, farbe, None, G))
    else: m = kantig(m)
    return m.rueck(*c)
def karo(r, farbe, h=1.5): P = V(0, 0, 0) + np.array([[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r], [0, r * h, 0], [0, -r * h, 0]]); return Netz(P, [[1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4], [0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]], farbe, P / np.linalg.norm(P, axis=1, keepdims=True))
def blatt(l, b, farbe, n=6, woelb=0.15, spitz=1.0, dick=0.0012, m=4):
    """Feder oder Blatt entlang +y, Schauseite +z, beidseitig"""
    n, m = nseg(n, 3), max(2, nseg(m, 2)); w = lambda v: np.sin(np.clip(v, 0, 1) ** (0.75 * spitz) * math.pi) ** 0.8 * (1 - 0.15 * v) + 0.06 * (1 - v)
    q = gitter(lambda u, v: np.stack([(u - 0.5) * b * w(v), v * l, woelb * b * (1 - (2 * u - 1) ** 2) * w(v)], -1), m, n, farbe); q.F = q.F if q.N[:, 2].mean() > 0 else q.F[:, ::-1]; q.N = q.N if q.N[:, 2].mean() > 0 else -q.N; r = q.kopie(); r.P -= r.N * dick; r.N = -r.N; r.F = r.F[:, ::-1]; r.C *= 0.8; return q + r
def flach(poly, farbe, z=0.0):
    """ebenes Vieleck, Schauseite +z"""
    Q = np.asarray(poly, float); I = list(range(len(Q))); fl = sum(Q[i][0] * Q[(i + 1) % len(Q)][1] - Q[(i + 1) % len(Q)][0] * Q[i][1] for i in I); I = I if fl > 0 else I[::-1]; F = []; kz = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    while len(I) > 3:
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if kz(Q[a], Q[b], Q[c]) <= 1e-14: continue
            if any(kz(Q[a], Q[b], Q[p]) > 0 and kz(Q[b], Q[c], Q[p]) > 0 and kz(Q[c], Q[a], Q[p]) > 0 for p in I if p not in (a, b, c)): continue
            F.append([a, b, c]); I.pop(k); break
        else: break
    F.append(I[:3]); return Netz(np.c_[Q, np.full(len(Q), z)], F, farbe, np.tile([0, 0, 1.0], (len(Q), 1)))

# ---------------------------------------------------------------- Knete: weich verschmolzene Eier und Kapseln
class Knete:
    def __init__(s, k=0.02): s.k = k; s.L = []
    def ei(s, c, r, farbe='#ffffff', k=None, dreh=(0, 0, 0), weg=False): s.L.append(('e', V(*c), np.broadcast_to(np.asarray(r, float), 3), rot(*dreh), lin(farbe), s.k if k is None else k, weg)); return s
    def kap(s, a, b, ra, rb=None, farbe='#ffffff', k=None, weg=False): s.L.append(('k', V(*a), V(*b), (ra, ra if rb is None else rb), lin(farbe), s.k if k is None else k, weg)); return s
    def kette(s, pts, rad, farbe='#ffffff', k=None):
        for i in range(len(pts) - 1): s.kap(pts[i], pts[i + 1], rad[i], rad[i + 1], farbe if isinstance(farbe, str) else farbe[i], k)
        return s
    def _w(s, P, farbe=False):
        d = C = None
        for e in s.L:
            if e[0] == 'e': q = (P - e[1]) @ e[3]; k0 = np.linalg.norm(q / e[2], axis=-1); k1 = np.linalg.norm(q / e[2] ** 2, axis=-1); x = k0 * (k0 - 1) / np.maximum(k1, 1e-9)
            else: a, b, (ra, rb) = e[1], e[2], e[3]; ab = b - a; t = np.clip(((P - a) @ ab) / max(ab @ ab, 1e-12), 0, 1); x = np.linalg.norm(P - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
            k = max(e[5], 1e-5)
            if d is None: d = x; C = np.broadcast_to(e[4], P.shape).copy(); continue
            if e[6]: h = np.clip(0.5 - 0.5 * (d + x) / k, 0, 1); d = d * (1 - h) - x * h + k * h * (1 - h); hh = np.clip((h - 0.5) * 2 + 0.5, 0, 1)[..., None]; C = C * (1 - hh) + e[4] * hh; continue
            h = np.clip(0.5 + 0.5 * (d - x) / k, 0, 1); d = d * (1 - h) + x * h - k * h * (1 - h); hh = np.clip((h - 0.5) * 2.2 + 0.5, 0, 1)[..., None]; C = C * (1 - hh) + e[4] * hh
        return (d, C) if farbe else d
    def netz(s, fein=0.006, ziel=6000, G=0.0, rauh=None):
        from skimage.measure import marching_cubes; import fast_simplification as fs
        lo = np.min([e[1] - e[2].max() if e[0] == 'e' else np.minimum(e[1], e[2]) - max(e[3]) for e in s.L if not e[6]], 0) - 3 * fein - s.k; hi = np.max([e[1] + e[2].max() if e[0] == 'e' else np.maximum(e[1], e[2]) + max(e[3]) for e in s.L if not e[6]], 0) + 3 * fein + s.k
        g = [np.arange(a, b + fein, fein) for a, b in zip(lo, hi)]; X = np.stack(np.meshgrid(*g, indexing='ij'), -1); d = np.concatenate([s._w(X[i:i + 8]) for i in range(0, len(X), 8)]); W = (lambda P: s._w(P)) if rauh is None else (lambda P: s._w(P) + rauh(P)); d = d if rauh is None else d + rauh(X)
        P, F, _, _ = marching_cubes(d, 0.0); P = P * fein + lo; F = F[:, ::-1].astype(int); vol = np.einsum('ij,ij->i', P[F[:, 0]], np.cross(P[F[:, 1]], P[F[:, 2]])).sum(); F = F if vol > 0 else F[:, ::-1]; z = max(60, int(ziel * {'pc': 1.0, 'q': 0.17, 'qf': 0.055}[D.name]))
        if z < len(F): mi, sk = P.mean(0), 1 / np.ptp(P, axis=0).max(); Q, H = fs.simplify(((P - mi) * sk).astype(np.float32), F.astype(np.int32), target_count=z, agg=4); P = Q.astype(float) / sk + mi; F = np.asarray(H, int)
        e = fein * 0.7; N = np.stack([W(P + V(*(e * (np.arange(3) == i)))) - W(P - V(*(e * (np.arange(3) == i)))) for i in range(3)], -1); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); return Netz(P, F, s._w(P, True)[1], N, G)

# ---------------------------------------------------------------- Szene
class Szene:
    def __init__(s, name, titel, lack='#2a0d17', stein='#e6465a', **licht):
        s.name, s.titel, s.lack, s.stein, s.w, s.h, s.tiefe = name, titel, lack, stein, 0.85, 1.10, 1.9; s.St = []; s.T = [dict(n='Welt', e=-1, p=[0, 0, 0], b=[])]; s.licht = dict(sonne=[0.5, 0.7, 0.6], licht='#fff0d8', schatten='#3a4668', himmel='#6a86b0', nebel='#a8c4dc', dunst=0.25, rand=0.3, art=1, hell=1.0) | licht
    def nr(s, n): return next(i for i, t in enumerate(s.T) if t['n'] == n)
    def teil(s, n, p=(0, 0, 0), b=(), e='Welt'): s.T.append(dict(n=n, e=s.nr(e), p=[round(float(x), 4) for x in p], b=[list(x) for x in b])); assert len(s.T) <= 34; return n
    def ort(s, n, p, e='Welt'): return s.teil(n, (0, 0, 0), [['k', 1, 0, 0, [[0, *[round(float(x), 4) for x in p], 0, 0, 0, 1]]]], e)   # fester Platz für Rauch und Funken, deren Netz im Ursprung liegt
    def halt(s, n, p, r=(0, 0, 0), b=(), e='Welt', g=1.0):
        """Teil, dessen Netze um den eigenen Ursprung gebaut sind: Platz p, Drehung r, Größe g, dazu weitere Bewegungen"""
        return s.teil(n, (0, 0, 0), [['k', 1, 0, 0, [[0, *[round(float(x), 4) for x in (*p, *r)], g]]], *b], e)
    def dazu(s, m, teil='Welt', art=FEST, a=0.0, b=0.0, ab='pc q qf'):
        if D.name not in ab.split() or m is None or not len(m.F): return
        n = len(m.P); s.St.append(dict(m=m, t=s.nr(teil), a=art, x=np.broadcast_to(np.asarray(a, float), n) * 255, y=np.broadcast_to(np.asarray(b, float), n) * 255))
    def rauch(s, teil, farbe, n=9, r=0.03, hoch=0.35, saat=1):
        r_ = np.random.default_rng(saat); n = nseg(n * (1 if D.name == 'pc' else 0.75), 4)
        for i in range(n):
            q = [kugel(r * 0.72, (0, 0, 0), farbe, 9, 6)] + [kugel(r * r_.uniform(0.42, 0.66), r_.normal(size=3) * r * (0.5, 0.42, 0.4), farbe, 8, 5) for _ in range(nseg(4, 1))]; s.dazu(verbinde(q), teil, RAUCH, (i + 0.5) / n, hoch / 1.2)
    def funken(s, teil, farben, n=14, r=0.004, hoch=0.12, saat=2):
        r_ = np.random.default_rng(saat)
        for i in range(nseg(n, 4)): s.dazu(karo(r * r_.uniform(0.6, 1.2), farben[i % len(farben)]), teil, FUNKE, r_.random(), hoch)
    def himmel(s, farbe):
        s.dazu(gitter(lambda u, v: np.stack([-np.cos(u * math.pi) * np.cos((v - 0.4) * math.pi / 2) * 2.6, np.sin((v - 0.4) * math.pi / 2) * 2.0, 0.05 - np.sin(u * math.pi) * np.cos((v - 0.4) * math.pi / 2) * 1.9], -1), {'pc': 36, 'q': 22, 'qf': 16}[D.name], {'pc': 36, 'q': 30, 'qf': 24}[D.name], lambda P, N: farbe(P)), art=HIMMEL)
    def lagen(s, t=0.0):
        """Matrix je Teil zur Zeit t, gleiche Rechnung wie stelle() in zauberbilder.js; ganz kleine Teile (gerade ausgeblendet) in voller Größe"""
        L = []
        for e in s.T:
            o = np.array([0, 0, 0, 0, 0, 0, 1.0])
            for b in e['b']:
                if b[0] == 's': o[b[1]] += b[2] * math.sin(TAU * (b[3] * t + b[4]))
                elif b[0] == 'd': o[3 + b[1]] += b[2] * t
                elif b[0] == 'o': a = TAU * (b[4] * t + b[5]); g = np.sign(b[4]); o[0] += math.cos(a) * b[1]; o[1] += math.sin(a * 2 + 1) * b[2]; o[2] += math.sin(a) * b[3]; o[4] += math.atan2(-math.sin(a) * b[1] * g, math.cos(a) * b[3] * g); o[5] += b[6]
                elif b[0] == 'k':
                    K = b[4]; f = (t / b[1] + b[2]) % 1 * b[1]; j = max(i for i in range(len(K)) if K[i][0] <= f + 1e-9); A, B = np.array(K[j][1:], float), np.array(K[min(j + 1, len(K) - 1)][1:], float); w = 0 if j == len(K) - 1 else (f - K[j][0]) / max(1e-6, K[j + 1][0] - K[j][0]); q = A * (1 - w) + B * w; o[:6] += q[:6]; o[6] *= q[6]
            k = o[6] if o[6] > 0.05 else 1.0; M = np.eye(4); M[:3, :3] = rot(*o[3:6]) * k; M[:3, 3] = V(*e['p']) + o[:3] - M[:3, :3] @ V(*e['p']); L.append(L[e['e']] @ M if e['e'] >= 0 else M)
        return L
    # Umgebungsschatten, Rahmen dazu, zusammensetzen
    def fertig(s, rahmen):
        from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
        L = s.St; o = np.cumsum([0] + [len(x['m'].P) for x in L]); P = np.concatenate([x['m'].P for x in L]); N = np.concatenate([x['m'].N for x in L]); C = np.concatenate([x['m'].C for x in L]); G = np.concatenate([x['m'].G for x in L]); F = np.concatenate([x['m'].F + k for x, k in zip(L, o)]); art = np.concatenate([np.full(len(x['m'].P), x['a']) for x in L]); teil = np.concatenate([np.full(len(x['m'].P), x['t']) for x in L]); X = np.concatenate([x['x'] for x in L]); Y = np.concatenate([x['y'] for x in L])
        LA = s.lagen(); PW = np.empty_like(P); NW = np.empty_like(N)
        for i, M in enumerate(LA): w = teil == i; PW[w] = P[w] @ M[:3, :3].T + M[:3, 3]; NW[w] = N[w] @ M[:3, :3].T
        NW /= np.maximum(np.linalg.norm(NW, axis=1, keepdims=True), 1e-9); leucht = np.isin(art, (GLUT, FENSTER, STERN, LINIE, RAUCH, FUNKE, HIMMEL)); fest = ~np.isin(art[F[:, 0]], (RAUCH, FUNKE, HIMMEL)); sc = rs.EmbreeScene(); TriangleMesh(sc, PW[F[fest]].astype(np.float32)); r = np.random.default_rng(3); n = {'pc': 36, 'q': 36, 'qf': 20}[D.name]; hell = np.zeros(len(P))
        for _ in range(n):
            d = r.normal(size=(len(P), 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d + NW * 1.02; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); t = sc.run((PW + NW * 2e-3).astype(np.float32), d.astype(np.float32), query='DISTANCE'); hell += np.clip(t / 0.16, 0, 1)
        ao = np.where(leucht, 1.0, 0.36 + 0.64 * (hell / n)); C = np.clip(C * ao[:, None], 0, 1); # Reihenfolge: Himmel, dann Stück für Stück von hinten nach vorn (auf große Entfernung reicht die Tiefe nicht, dann gilt sie); Ecken in der Folge ihres ersten Auftretens
        of = np.cumsum([0] + [len(x['m'].F) for x in L]); tief = [-100.0 if x['a'] == HIMMEL else PW[o[i]:o[i + 1], 2].min() for i, x in enumerate(L)]; F = np.concatenate([F[of[i]:of[i + 1]] for i in np.argsort(tief, kind='stable')]); u, erst, inv = np.unique(F.ravel(), return_index=True, return_inverse=True); ordn = np.argsort(erst); neu = np.empty_like(ordn); neu[ordn] = np.arange(len(ordn)); u = u[ordn]; F = neu[inv].reshape(-1, 3); P, N, C, G, teil, art, X, Y = (z[u] for z in (P, N, C, G, teil, art, X, Y))
        R = json.load(open(f'{rahmen}/rahmen_{D.name}.json')); k = len(P); rp, rn, rf, rt, ri = (np.array(R[a], float).reshape(-1, b) for a, b in (('P', 3), ('N', 3), ('F', 4), ('T', 4), ('I', 3))); ri = ri.astype(int); T = np.stack([teil, art, X, Y], 1)
        # Rahmen: alte Schrift weg, Lack und Steine in der Farbe des Zimmers, eigener Name auf das Schild
        wort = (rt[:, 1] == LACK) & (rf[:, 3] == 0); ri = ri[~wort[ri[:, 0]]]; u, inv = np.unique(ri, return_inverse=True); rp, rn, rf, rt, ri = rp[u], rn[u], rf[u], rt[u], inv.reshape(-1, 3)
        rf[rt[:, 1] == LACK, :3] = np.round(np.sqrt(lin(s.lack)) * 255); st = rt[:, 1] == KRISTALL; h = rf[st, :3].max(1, keepdims=True) / 255; rf[st, :3] = np.round(np.clip(np.sqrt(lin(s.stein)) * h, 0, 1) * 255)
        if D.name != 'qf': m = schrift(s.titel, 0.0235, 0.215).rueck(0, -0.6205, 0.0641); o2 = len(rp); q = len(m.P); rp = np.vstack([rp, m.P]); rn = np.vstack([rn, m.N]); rf = np.vstack([rf, np.tile([52, 27, 13, 0], (q, 1))]); rt = np.vstack([rt, np.tile([0, LACK, 0, 0], (q, 1))]); ri = np.vstack([ri, m.F + o2])
        return dict(P=np.vstack([P, rp]), N=np.vstack([N, rn]), Q=np.vstack([np.round(np.sqrt(np.clip(np.c_[C, G ** 2], 0, 1)) * 255), rf]), T=np.vstack([np.round(T), rt]), F=np.vstack([F, ri + k]))

def schrift(text, hoehe, breite):
    """Schriftzug aus den Umrissen einer freien Schrift (Liberation Serif Bold, SIL OFL), Mitte im Ursprung, Schauseite +z"""
    from fontTools.ttLib import TTFont; from fontTools.pens.recordingPen import DecomposingRecordingPen; import mapbox_earcut as ec
    f = TTFont('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'); G, cm, x, L = f.getGlyphSet(), f.getBestCmap(), 0, []; st = 4 if D.name == 'pc' else 2
    fl = lambda r: 0.5 * float(np.sum(r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1]))
    for z in text:
        n = cm[ord(z)]; p = DecomposingRecordingPen(G); G[n].draw(p); R, r = [], []
        for op, a in p.value:
            if op == 'moveTo': r = [a[0]]
            elif op == 'lineTo': r.append(a[0])
            elif op == 'qCurveTo':
                P = list(a)
                for i in range(len(P) - 1): c = V(*P[i]); e = V(*P[i + 1]) if i == len(P) - 2 else (c + V(*P[i + 1])) / 2; b = V(*r[-1]); r += [tuple((1 - t) ** 2 * b + 2 * t * (1 - t) * c + t * t * e) for t in np.linspace(0, 1, st + 1)[1:]]
            elif op in ('closePath', 'endPath'): R.append(np.array(r[:-1] if r[0] == r[-1] else r, float))
        aus = [r for r in R if fl(r) < 0]; loch = [r for r in R if fl(r) >= 0]   # TrueType: außen im Uhrzeigersinn
        for a in aus:
            innen = [h for h in loch if a[:, 0].min() < h[0, 0] < a[:, 0].max() and a[:, 1].min() < h[0, 1] < a[:, 1].max()]; Q = np.vstack([a] + innen); F = ec.triangulate_float64(Q, np.cumsum([len(a)] + [len(h) for h in innen]).astype(np.uint32)).reshape(-1, 3).astype(int)
            w = np.cross(np.c_[Q[F[:, 1]] - Q[F[:, 0]], np.zeros(len(F))], np.c_[Q[F[:, 2]] - Q[F[:, 0]], np.zeros(len(F))])[:, 2] < 0; F[w] = F[w][:, ::-1]; L.append(Netz(np.c_[Q + V(x, 0), np.zeros(len(Q))], F, '#3a1c08', np.tile([0, 0, 1.0], (len(Q), 1))))
        x += f['hmtx'][n][0]
    m = verbinde(L); k = min(hoehe / 1409, breite / x); m.P = (m.P - V(x / 2, 640, 0)) * k; return m

# ---------------------------------------------------------------- GLB: ein Netz je Bild, nahe und ferne Dreiecke hintereinander (Lage 16 Bit, Maßstab 4 m)
class Glb:
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version='2.0', generator='Runenwaechter Bilderwelten'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[dict(name='ZB')], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    def acc(s, A, typ, ziel, norm=False, nutz=None):
        A = np.ascontiguousarray(A); s.b += b'\0' * (-len(s.b) % 4); v = dict(buffer=0, byteOffset=len(s.b), byteLength=A.nbytes, target=ziel)
        if nutz: v['byteStride'] = A.strides[0]
        s.b += A.tobytes(); s.j['bufferViews'].append(v); a = dict(bufferView=len(s.j['bufferViews']) - 1, componentType={'u1': 5121, 'i1': 5120, 'u2': 5123, 'i2': 5122, 'u4': 5125}[A.dtype.str[1:]], count=len(A), type=typ)
        if norm: a['normalized'] = True
        if nutz and norm and A.dtype == np.int16: a['min'] = A.min(0).tolist()[:nutz]; a['max'] = A.max(0).tolist()[:nutz]
        s.j['accessors'].append(a); return len(s.j['accessors']) - 1
    def bild(s, sz, nah, fern):
        n = len(nah['P']); X = {k: np.concatenate([nah[k], fern[k]]) for k in 'PNQT'}; F = np.concatenate([nah['F'], fern['F'] + n]); P = np.zeros((len(X['P']), 4), np.int16); P[:, :3] = np.round(np.clip(X['P'] / 4, -1, 1) * 32767); N = np.zeros((len(P), 4), np.int8); N[:, :3] = np.round(X['N'] * 127)
        a = dict(POSITION=s.acc(P, 'VEC3', 34962, True, 3), NORMAL=s.acc(N, 'VEC3', 34962, True, 3), _ZBF=s.acc(np.clip(X['Q'], 0, 255).astype(np.uint8), 'VEC4', 34962, True), _ZBT=s.acc(np.clip(X['T'], 0, 255).astype(np.uint8), 'VEC4', 34962)); li = {k: ([round(float(c), 4) for c in lin(v)] if isinstance(v, str) else v) for k, v in sz.licht.items()}
        s.j['meshes'].append(dict(name=sz.name, primitives=[dict(attributes=a, indices=s.acc(F.ravel().astype(np.uint16 if len(P) < 65535 else np.uint32), 'SCALAR', 34963), material=0)])); s.j['nodes'].append(dict(name='ZB_' + sz.name, mesh=len(s.j['meshes']) - 1, extras=dict(w=sz.w, h=sz.h, tiefe=sz.tiefe, nah=len(nah['F']) * 3, licht=li, teile=sz.T))); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)
    def schreib(s, pfad):
        s.b += b'\0' * (-len(s.b) % 4); s.j['buffers'] = [dict(byteLength=len(s.b))]; j = json.dumps(s.j, ensure_ascii=False, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); t = pfad + '.neu'
        with open(t, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s.b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s.b), 0x004E4942) + s.b)
        os.replace(t, pfad)
